/* Almas de Orvalon — atualizador in-game (Android APK, Linux AppImage/DEB e PWA) */
(function (root) {
  const G = root.G;
  G.VERSION = '1.20.0';
  G.REPO = 'dasilvasauro/almas-de-orvalon';
  G.UPDATE_CHANNEL = 'mobile';

  G.openExternal = function (url) {
    if (!url) return;
    if (typeof window !== 'undefined' && window.orvalonDesktop && window.orvalonDesktop.openExternal) {
      window.orvalonDesktop.openExternal(url);
      return;
    }
    if (typeof window !== 'undefined') window.open(url, '_blank', 'noopener,noreferrer');
  };

  function parseVer(s) {
    return String(s || '0').replace(/^v/i, '').split('-')[0].split('.').map((n) => parseInt(n, 10) || 0);
  }
  function cmpVer(a, b) {
    const pa = parseVer(a), pb = parseVer(b);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const d = (pa[i] || 0) - (pb[i] || 0);
      if (d !== 0) return d;
    }
    return 0;
  }

  const U = G.Updater = {
    last: null,
    checking: false,
    cmpVer,
    platform() {
      if (typeof window === 'undefined') return 'pwa';
      if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) return 'android';
      if (window.orvalonDesktop) return 'desktop';
      return 'pwa';
    },
    async currentVersion() {
      if (typeof window !== 'undefined' && window.orvalonDesktop && window.orvalonDesktop.getEnv) {
        try { const env = await window.orvalonDesktop.getEnv(); if (env && env.version) return env.version; } catch (e) { }
      }
      if (typeof window !== 'undefined' && U.platform() === 'android') {
        const plug = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AppUpdater;
        if (plug && plug.getAppVersion) {
          try { const res = await plug.getAppVersion(); if (res && res.version) return String(res.version); } catch (e) { }
        }
      }
      return G.VERSION;
    },
    pickAsset(assets, plat, env) {
      if (!Array.isArray(assets) || !assets.length) return null;
      const find = (re) => assets.find((a) => re.test(a.name || '') && a.browser_download_url);
      let a = null;
      if (plat === 'android') a = find(/\.apk$/i);
      else if (plat === 'desktop') {
        if (env && env.isAppImage) a = find(/\.AppImage$/i) || find(/\.deb$/i);
        else a = find(/\.deb$/i) || find(/\.AppImage$/i);
      }
      return a ? { name: a.name, url: a.browser_download_url, size: a.size || 0 } : null;
    },
    async checkPWA() {
      if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return false;
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (!reg) return false;
        await reg.update();
        if (reg.waiting || reg.installing) return true;
      } catch (e) { }
      return false;
    },
    async check() {
      if (U.checking) return U.last;
      U.checking = true;
      try {
        const plat = U.platform();
        const current = await U.currentVersion();
        let env = null;
        if (plat === 'desktop' && window.orvalonDesktop.getEnv) {
          try { env = await window.orvalonDesktop.getEnv(); } catch (e) { }
        }
        const swWaiting = plat === 'pwa' ? await U.checkPWA() : false;
        let rel = null;
        let err = null;
        try {
          // Canal Mobile/Web isolado: ignora completamente pré-releases e tags da branch desktop3d!
          const res = await fetch(`https://api.github.com/repos/${G.REPO}/releases?per_page=15`, {
            headers: { Accept: 'application/vnd.github+json' },
            cache: 'no-store'
          });
          if (res.status === 404) {
            err = 'no_release';
          } else if (!res.ok) {
            err = 'http_' + res.status;
          } else {
            const list = await res.json();
            if (Array.isArray(list)) {
              rel = list.find((r) => !r.draft && !r.prerelease && !/desktop/i.test(r.tag_name || '') && (plat === 'pwa' || !!U.pickAsset(r.assets, plat, env))) || null;
              if (!rel) err = 'no_release';
            }
          }
        } catch (e) {
          err = 'offline';
        }
        const remoteVer = rel && rel.tag_name ? String(rel.tag_name).replace(/^v/i, '') : null;
        const asset = rel ? U.pickAsset(rel.assets, plat, env) : null;
        const newerRel = !!(remoteVer && cmpVer(remoteVer, current) > 0 && (plat === 'pwa' || !!asset));
        const info = {
          plat, env, current,
          version: remoteVer || current,
          available: newerRel || swWaiting,
          newerRel, swWaiting,
          notes: (rel && rel.body) || '',
          url: (rel && rel.html_url) || `https://github.com/${G.REPO}/releases`,
          asset, err,
          checkedAt: Date.now()
        };
        U.last = info;
        return info;
      } finally {
        U.checking = false;
      }
    },
    async install(info, onProgress) {
      info = info || U.last;
      const plat = U.platform();
      if (plat === 'android') {
        const plug = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AppUpdater;
        if (plug && info && info.asset) {
          let sub = null;
          try {
            if (onProgress && plug.addListener) sub = await plug.addListener('progress', (d) => onProgress(d));
            return await plug.downloadAndInstall({ url: info.asset.url, fileName: info.asset.name });
          } finally {
            if (sub && sub.remove) sub.remove();
          }
        }
        G.openExternal((info && info.asset && info.asset.url) || (info && info.url));
        return { external: true };
      }
      if (plat === 'desktop') {
        const desk = window.orvalonDesktop;
        if (desk && desk.downloadAndInstall && info && info.asset) {
          const off = onProgress && desk.onUpdateProgress ? desk.onUpdateProgress(onProgress) : null;
          try {
            return await desk.downloadAndInstall({ url: info.asset.url, fileName: info.asset.name });
          } finally {
            if (off) off();
          }
        }
        G.openExternal((info && info.asset && info.asset.url) || (info && info.url));
        return { external: true };
      }
      // PWA: limpa cache antigo e recarrega com a nova versão
      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg) await reg.update();
        }
        if ('caches' in window) {
          const ks = await caches.keys();
          await Promise.all(ks.filter((k) => k.startsWith('orvalon-')).map((k) => caches.delete(k)));
        }
      } catch (e) { }
      setTimeout(() => location.reload(), 200);
      return { reloaded: true };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
