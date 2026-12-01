/* Almas de Orvalon — sincronização de saves na nuvem via GitHub Gist privado (sem Firebase / sem Google) */
(function (root) {
  const G = root.G;
  const CFG_KEY = 'orvalon_sync_v1';
  const SAVE_KEY = 'orvalon_save_v1';
  const GIST_FILE = 'almas-de-orvalon-save.json';
  const GIST_DESC = 'Almas de Orvalon — Save Sync';
  const TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=gist&description=Almas+de+Orvalon+Sync';

  let pushTimer = null;
  let busy = false;

  const S = G.Sync = {
    TOKEN_URL,
    cfg() { return G.store.get(CFG_KEY, null) || {}; },
    saveCfg(c) { G.store.set(CFG_KEY, c); },
    isConnected() { const c = S.cfg(); return !!(c.token && c.gistId); },
    status() { return Object.assign({ connected: S.isConnected(), busy }, S.cfg()); },
    async api(method, path, token, body) {
      const headers = {
        Accept: 'application/vnd.github+json',
        Authorization: 'Bearer ' + token,
        'X-GitHub-Api-Version': '2022-11-28'
      };
      if (body != null) headers['Content-Type'] = 'application/json';
      const res = await fetch('https://api.github.com' + path, {
        method,
        headers,
        body: body != null ? JSON.stringify(body) : undefined,
        cache: 'no-store'
      });
      if (!res.ok) {
        let msg = 'HTTP ' + res.status;
        try { const j = await res.json(); if (j && j.message) msg = j.message; } catch (e) { }
        const err = new Error(msg);
        err.status = res.status;
        throw err;
      }
      return res.json();
    },
    serializeLocal() {
      const d = G.Prog.d;
      if (!d.updatedAt) d.updatedAt = Date.now();
      return JSON.stringify(d);
    },
    async findExistingGist(token) {
      const list = await S.api('GET', '/gists?per_page=100', token);
      if (!Array.isArray(list)) return null;
      return list.find((g) => g && g.files && g.files[GIST_FILE]) || null;
    },
    async connect(rawToken) {
      const token = String(rawToken || '').trim();
      if (!token) throw new Error('empty_token');
      busy = true;
      try {
        const user = await S.api('GET', '/user', token);
        let gist = await S.findExistingGist(token);
        let created = false;
        if (!gist) {
          gist = await S.api('POST', '/gists', token, {
            description: GIST_DESC,
            public: false,
            files: { [GIST_FILE]: { content: S.serializeLocal() } }
          });
          created = true;
        }
        S.saveCfg({ token, gistId: gist.id, user: user.login || '', auto: true, lastSync: Date.now() });
        if (created) return { user: user.login, action: 'created' };
        const r = await S._syncNow('auto');
        return Object.assign({ user: user.login }, r);
      } finally {
        busy = false;
      }
    },
    disconnect() {
      if (pushTimer) { clearTimeout(pushTimer); pushTimer = null; }
      G.store.del(CFG_KEY);
    },
    setAuto(on) {
      const c = S.cfg(); c.auto = !!on; S.saveCfg(c);
    },
    async readRemote(cfg) {
      const gist = await S.api('GET', '/gists/' + cfg.gistId, cfg.token);
      const f = gist && gist.files && gist.files[GIST_FILE];
      if (!f) return null;
      let raw = f.content;
      if (f.truncated && f.raw_url) {
        const r = await fetch(f.raw_url, { cache: 'no-store' });
        raw = await r.text();
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.collection || !parsed.decks) return null;
      return parsed;
    },
    async writeRemote(cfg) {
      await S.api('PATCH', '/gists/' + cfg.gistId, cfg.token, {
        files: { [GIST_FILE]: { content: S.serializeLocal() } }
      });
    },
    applyRemote(remote) {
      G.store.set(SAVE_KEY, remote);
      G.Prog.load();
      if (G.Prog.d.lang) { G.lang = G.Prog.d.lang; if (typeof document !== 'undefined') document.documentElement.lang = G.lang === 'pt' ? 'pt-BR' : 'en'; }
    },
    async _syncNow(mode) {
      const cfg = S.cfg();
      if (!cfg.token || !cfg.gistId) throw new Error('not_connected');
      const local = G.Prog.d;
      const localTs = local.updatedAt || 0;
      if (mode === 'push') {
        local.updatedAt = Date.now();
        G.store.set(SAVE_KEY, local);
        await S.writeRemote(cfg);
        cfg.lastSync = Date.now(); S.saveCfg(cfg);
        return { action: 'pushed', updatedAt: local.updatedAt };
      }
      const remote = await S.readRemote(cfg);
      if (!remote) {
        await S.writeRemote(cfg);
        cfg.lastSync = Date.now(); S.saveCfg(cfg);
        return { action: 'pushed', updatedAt: localTs };
      }
      const remoteTs = remote.updatedAt || 0;
      const localFresh = !local.onboarded && (!local.stats || !local.stats.matches);
      const remoteHasData = !!remote.onboarded;
      if (mode === 'pull' || (localFresh && remoteHasData) || remoteTs > localTs) {
        S.applyRemote(remote);
        cfg.lastSync = Date.now(); S.saveCfg(cfg);
        return { action: 'pulled', updatedAt: remoteTs };
      }
      if (localTs > remoteTs) {
        await S.writeRemote(cfg);
        cfg.lastSync = Date.now(); S.saveCfg(cfg);
        return { action: 'pushed', updatedAt: localTs };
      }
      cfg.lastSync = Date.now(); S.saveCfg(cfg);
      return { action: 'uptodate', updatedAt: localTs };
    },
    async sync(mode) {
      if (busy) return { action: 'busy' };
      busy = true;
      try { return await S._syncNow(mode || 'auto'); }
      finally { busy = false; }
    },
    schedulePush() {
      const cfg = S.cfg();
      if (!cfg.token || !cfg.gistId || !cfg.auto) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      if (pushTimer) clearTimeout(pushTimer);
      pushTimer = setTimeout(() => {
        pushTimer = null;
        if (busy) return;
        S.sync('push').catch(() => { });
      }, 4000);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
