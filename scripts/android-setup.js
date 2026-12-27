/* Cria o projeto Android (Capacitor), trava em retrato e sincroniza os arquivos web. Uso: npm run android:setup */
const { execSync } = require('child_process'); const fs = require('fs');
const run = (c) => execSync(c, { stdio: 'inherit' });
if (!fs.existsSync('android')) run('npx cap add android');
const mf = 'android/app/src/main/AndroidManifest.xml';
if (fs.existsSync(mf)) {
  let s = fs.readFileSync(mf, 'utf8');
  if (!s.includes('android:screenOrientation') && process.env.ORVALON_FREE_ORIENTATION !== '1') s = s.replace('<activity', '<activity android:screenOrientation="portrait"');
  if (!s.includes('android.permission.INTERNET')) s = s.replace('</manifest>', '    <uses-permission android:name="android.permission.INTERNET" />\n</manifest>');
  if (!s.includes('REQUEST_INSTALL_PACKAGES')) s = s.replace('</manifest>', '    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n</manifest>');
  fs.writeFileSync(mf, s);
}
// MainActivity + AppUpdaterPlugin: ignora tamanho de fonte do sistema, força camada de hardware e registra atualizador nativo de APK
const pkgDir = 'android/app/src/main/java/com/orvalon/almas';
if (fs.existsSync(pkgDir)) {
  fs.writeFileSync(pkgDir + '/AppUpdaterPlugin.java', `package com.orvalon.almas;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    @PluginMethod
    public void getAppVersion(PluginCall call) {
        try {
            Context ctx = getContext();
            android.content.pm.PackageInfo info = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0);
            JSObject res = new JSObject();
            res.put("version", info.versionName != null ? info.versionName : "0.0.0");
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                res.put("code", info.getLongVersionCode());
            } else {
                res.put("code", info.versionCode);
            }
            call.resolve(res);
        } catch (Exception e) {
            call.reject("Could not read app version: " + e.getMessage());
        }
    }

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        final String downloadUrl = call.getString("url");
        if (downloadUrl == null || downloadUrl.isEmpty()) {
            call.reject("Missing APK download URL");
            return;
        }

        final Context ctx = getContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !ctx.getPackageManager().canRequestPackageInstalls()) {
            Intent permIntent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + ctx.getPackageName()));
            permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(permIntent);
            JSObject res = new JSObject();
            res.put("needsPermission", true);
            call.resolve(res);
            return;
        }

        executor.execute(() -> {
            HttpURLConnection conn = null;
            try {
                String currentUrl = downloadUrl;
                int redirects = 0;
                while (redirects++ < 8) {
                    conn = (HttpURLConnection) new URL(currentUrl).openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(20000);
                    conn.setReadTimeout(30000);
                    conn.setRequestProperty("User-Agent", "AlmasDeOrvalon-Updater");
                    int code = conn.getResponseCode();
                    if (code == HttpURLConnection.HTTP_MOVED_PERM || code == HttpURLConnection.HTTP_MOVED_TEMP
                            || code == HttpURLConnection.HTTP_SEE_OTHER || code == 307 || code == 308) {
                        String loc = conn.getHeaderField("Location");
                        conn.disconnect();
                        if (loc == null) throw new Exception("Redirect without Location");
                        currentUrl = new URL(new URL(currentUrl), loc).toString();
                        continue;
                    }
                    if (code < 200 || code >= 300) throw new Exception("HTTP " + code);
                    break;
                }

                long total = conn.getContentLengthLong();
                File apkFile = new File(ctx.getCacheDir(), "almas-de-orvalon-update.apk");
                if (apkFile.exists()) apkFile.delete();

                try (InputStream in = conn.getInputStream(); FileOutputStream out = new FileOutputStream(apkFile)) {
                    byte[] buf = new byte[16384];
                    long loaded = 0;
                    int lastPct = -1;
                    int n;
                    while ((n = in.read(buf)) != -1) {
                        out.write(buf, 0, n);
                        loaded += n;
                        int pct = total > 0 ? (int) Math.min(100, (loaded * 100L) / total) : -1;
                        if (pct != lastPct) {
                            lastPct = pct;
                            JSObject ev = new JSObject();
                            ev.put("pct", pct);
                            ev.put("loaded", loaded);
                            ev.put("total", total);
                            notifyListeners("progress", ev);
                        }
                    }
                    out.flush();
                }

                // Valida integridade básica do APK baixado (tamanho + assinatura ZIP "PK\\x03\\x04")
                if (apkFile.length() < 100000L) {
                    apkFile.delete();
                    throw new Exception("Downloaded APK is too small (" + apkFile.length() + " bytes)");
                }
                try (java.io.FileInputStream fis = new java.io.FileInputStream(apkFile)) {
                    byte[] magic = new byte[4];
                    if (fis.read(magic) != 4 || magic[0] != 0x50 || magic[1] != 0x4B || magic[2] != 0x03 || magic[3] != 0x04) {
                        apkFile.delete();
                        throw new Exception("Downloaded file is not a valid APK");
                    }
                }

                Uri apkUri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", apkFile);
                Intent installIntent = new Intent(Intent.ACTION_VIEW);
                installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
                installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(installIntent);

                JSObject res = new JSObject();
                res.put("installed", true);
                call.resolve(res);
            } catch (Exception e) {
                call.reject("Download/install failed: " + e.getMessage());
            } finally {
                if (conn != null) conn.disconnect();
            }
        });
    }
}
`);
  fs.writeFileSync(pkgDir + '/MainActivity.java', `package com.orvalon.almas;

import android.os.Bundle;
import android.view.View;
import android.webkit.WebSettings;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    registerPlugin(AppUpdaterPlugin.class);
    super.onCreate(savedInstanceState);
    WebSettings s = this.bridge.getWebView().getSettings();
    s.setTextZoom(100);
    s.setUseWideViewPort(true);
    s.setLoadWithOverviewMode(true);
    this.bridge.getWebView().setLayerType(View.LAYER_TYPE_HARDWARE, null);
  }
}
`);
}
if (fs.existsSync(mf)) { let s2 = fs.readFileSync(mf, 'utf8'); if (!s2.includes('android:hardwareAccelerated')) s2 = s2.replace('<application', '<application android:hardwareAccelerated="true"'); fs.writeFileSync(mf, s2); }
// versão do APK segue o package.json (1.4.0 -> versionCode 10400) + chave debug fixa explícita no Gradle
const gr = 'android/app/build.gradle';
const ksSrc = 'resources/android/debug.keystore';
const ksDst = 'android/app/debug.keystore';
if (fs.existsSync(ksSrc) && fs.existsSync('android/app')) {
  fs.copyFileSync(ksSrc, ksDst);
}
if (fs.existsSync(gr)) {
  const v = require('../package.json').version;
  const [a, b, c] = v.split('.').map(Number);
  const upPath = 'www/js/core/updater.js';
  if (fs.existsSync(upPath)) {
    let up = fs.readFileSync(upPath, 'utf8');
    const nextUp = up.replace(/G\.VERSION\s*=\s*'[^']*';/, "G.VERSION = '" + v + "';");
    if (nextUp !== up) fs.writeFileSync(upPath, nextUp);
  }
  let g = fs.readFileSync(gr, 'utf8');
  g = g.replace(/versionCode\s+\d+/, 'versionCode ' + (a * 10000 + b * 100 + c)).replace(/versionName\s+"[^"]*"/, 'versionName "' + v + '"');
  // Garante que o AGP 8+ SEMPRE assine assembleDebug com a chave fixa do repositório (evita erro de compatibilidade ao atualizar in-app)
  if (fs.existsSync(ksDst) && !g.includes("storeFile file('debug.keystore')")) {
    const signBlock = `    signingConfigs {\n        debug {\n            storeFile file('debug.keystore')\n            storePassword 'android'\n            keyAlias 'androiddebugkey'\n            keyPassword 'android'\n        }\n    }\n    buildTypes {\n        debug {\n            signingConfig signingConfigs.debug\n        }`;
    g = g.replace(/buildTypes\s*\{/, signBlock);
  }
  fs.writeFileSync(gr, g);
}
// Garante que FileProvider exponha cache-path para o instalador in-app
const fpXml = 'android/app/src/main/res/xml/file_paths.xml';
if (fs.existsSync(fpXml)) {
  let fx = fs.readFileSync(fpXml, 'utf8');
  if (!fx.includes('cache-path')) {
    fx = fx.replace('</paths>', '    <cache-path name="updates" path="." />\n</paths>');
    fs.writeFileSync(fpXml, fx);
  }
}
run('npx cap sync android');
console.log('\nPronto. Abra no Android Studio com: npm run android:open  — ou gere o APK com: npm run android:apk');
