/* Almas de Orvalon — versão desktop (Linux/Windows/macOS) via Electron */
const { app, BrowserWindow, Menu, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const https = require('https');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

function prefsPath() { return path.join(app.getPath('userData'), 'window-prefs.json'); }
function readPrefs() {
  try { return JSON.parse(fs.readFileSync(prefsPath(), 'utf8')) || {}; } catch (e) { return {}; }
}
function writePrefs(p) {
  try { fs.writeFileSync(prefsPath(), JSON.stringify(p)); } catch (e) { }
}

let mainWin = null;
function createWindow() {
  const prefs = readPrefs();
  const win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 960, minHeight: 640, backgroundColor: '#100a15', title: 'Almas de Orvalon',
    fullscreen: !!prefs.fullscreen,
    icon: path.join(__dirname, '..', 'resources', 'icons', process.platform === 'win32' ? 'icon.ico' : '512x512.png'), autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, preload: path.join(__dirname, 'preload.js') }
  });
  mainWin = win;
  Menu.setApplicationMenu(null);
  // o jogo é 100% local: bloqueia janelas novas e navegação para fora dos arquivos do app
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) e.preventDefault(); });
  win.loadFile(path.join(__dirname, '..', 'www', 'index.html'));
  win.on('enter-full-screen', () => win.webContents.send('fs:changed', true));
  win.on('leave-full-screen', () => win.webContents.send('fs:changed', false));
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
}

ipcMain.handle('fs:get', () => !!(mainWin && mainWin.isFullScreen()));
ipcMain.handle('fs:set', (_, on) => { if (mainWin) mainWin.setFullScreen(!!on); return !!(mainWin && mainWin.isFullScreen()); });
ipcMain.handle('fs:startSet', (_, on) => { const p = readPrefs(); p.fullscreen = !!on; writePrefs(p); return p.fullscreen; });
ipcMain.handle('app:openExternal', (_, url) => {
  if (typeof url === 'string' && /^https:\/\//i.test(url)) return shell.openExternal(url);
  return false;
});
ipcMain.handle('app:quit', () => { app.quit(); });
ipcMain.handle('upd:env', () => ({
  isAppImage: !!process.env.APPIMAGE,
  platform: process.platform,
  version: app.getVersion()
}));

function downloadFile(url, dest, onProgress, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 8) return reject(new Error('Too many redirects'));
    const client = url.startsWith('https:') ? https : http;
    const req = client.get(url, { headers: { 'User-Agent': 'AlmasDeOrvalon-Updater' } }, (res) => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
        res.resume();
        const nextUrl = new URL(res.headers.location, url).toString();
        return downloadFile(nextUrl, dest, onProgress, redirects + 1).then(resolve, reject);
      }
      if (res.statusCode < 200 || res.statusCode >= 300) {
        res.resume();
        return reject(new Error('HTTP ' + res.statusCode));
      }
      const total = parseInt(res.headers['content-length'] || '0', 10) || 0;
      let loaded = 0; let lastPct = -1;
      const out = fs.createWriteStream(dest);
      res.on('data', (chunk) => {
        loaded += chunk.length;
        const pct = total > 0 ? Math.min(100, Math.floor((loaded * 100) / total)) : -1;
        if (pct !== lastPct) { lastPct = pct; onProgress({ pct, loaded, total }); }
      });
      res.pipe(out);
      out.on('finish', () => out.close(() => resolve(dest)));
      out.on('error', (err) => { try { fs.unlinkSync(dest); } catch (e) { } reject(err); });
    });
    req.on('error', reject);
  });
}

ipcMain.handle('upd:install', async (_, opts) => {
  const url = opts && opts.url;
  const fileName = (opts && opts.fileName ? path.basename(opts.fileName) : 'almas-de-orvalon-update');
  if (!url || !/^https:\/\//i.test(url)) throw new Error('Invalid update URL');
  const sendProg = (d) => { if (mainWin && !mainWin.isDestroyed()) mainWin.webContents.send('upd:progress', d); };
  const appImg = process.env.APPIMAGE;
  if (appImg && /\.AppImage$/i.test(fileName)) {
    const tmp = appImg + '.new';
    await downloadFile(url, tmp, sendProg);
    fs.chmodSync(tmp, 0o755);
    fs.renameSync(tmp, appImg);
    setTimeout(() => { app.relaunch({ execPath: appImg }); app.exit(0); }, 400);
    return { relaunching: true };
  }
  const dest = path.join(app.getPath('downloads'), fileName);
  await downloadFile(url, dest, sendProg);
  await shell.openPath(dest);
  return { downloaded: dest };
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
