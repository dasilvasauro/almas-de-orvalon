/* Almas de Orvalon — utilitários */
(function (root) {
  const G = root.G = root.G || {};

  // RNG determinístico (mulberry32)
  G.rng = function (seed) {
    let a = (seed >>> 0) || 1;
    const r = function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.int = (n) => Math.floor(r() * n);
    r.pick = (arr) => arr[Math.floor(r() * arr.length)];
    r.shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
    r.range = (a, b) => a + r() * (b - a);
    return r;
  };
  G.hash = function (str) {
    let h = 2166136261 >>> 0;
    str = String(str);
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };
  G.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  G.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  G.sum = (arr, f) => arr.reduce((s, x) => s + (f ? f(x) : x), 0);
  G.shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const m = (v) => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f); return '#' + ((1 << 24) + (m(r) << 16) + (m(g) << 8) + m(b)).toString(16).slice(1); };
  G.uniq = (arr) => Array.from(new Set(arr));
  G.todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  G.dayIndex = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

  // Construtor de DOM compacto: el('div.cls#id', {attrs}, children...)
  G.el = function (sel, attrs, ...kids) {
    const m = sel.match(/^([a-z0-9]+)?((?:[.#][\w-]+)*)$/i);
    const node = document.createElement((m && m[1]) || 'div');
    if (m && m[2]) {
      m[2].replace(/([.#])([\w-]+)/g, (_, t, n) => { if (t === '.') node.classList.add(n); else node.id = n; });
    }
    if (attrs && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
    if (attrs) {
      for (const k in attrs) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k === 'style' && typeof v === 'object') { for (const sk in v) { if (sk.startsWith('--')) node.style.setProperty(sk, v[sk]); else node.style[sk] = v[sk]; } }
        else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
        else if (k === 'html') node.innerHTML = v;
        else if (k === 'text') node.textContent = v;
        else if (k === 'dataset') Object.assign(node.dataset, v);
        else node.setAttribute(k, v === true ? '' : v);
      }
    }
    const add = (c) => {
      if (c == null || c === false) return;
      if (Array.isArray(c)) c.forEach(add);
      else if (c instanceof Node) node.appendChild(c);
      else node.appendChild(document.createTextNode(String(c)));
    };
    kids.forEach(add);
    return node;
  };
  G.fill = (n, ...k) => { n.replaceChildren(...k.flat(9).filter((x) => x != null && x !== false && x !== '')); return n; };
  G.$ = (s, r) => (r || document).querySelector(s);
  G.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  // Armazenamento seguro
  G.store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { } }
  };

  G.fmt = (n) => Number(n).toLocaleString(G.lang === 'en' ? 'en-US' : 'pt-BR');

  // Detecção de Android (Capacitor / WebView) e preferência de sangue (gore)
  G.isAndroid = () => typeof window !== 'undefined' && (
    (window.Capacitor && (typeof window.Capacitor.getPlatform === 'function' ? window.Capacitor.getPlatform() === 'android' : !!window.Capacitor)) ||
    (/Android/i.test(navigator.userAgent || '') && !window.orvalonDesktop)
  );
  G.goreOn = () => !(G.Prog && G.Prog.d && G.Prog.d.settings && G.Prog.d.settings.gore === false);

  // Tela cheia (funciona em navegador, PWA e desktop Electron — oculto no Android)
  G.fullscreen = (function () {
    let deskState = false;
    const listeners = [];
    const desk = () => (typeof window !== 'undefined' && window.orvalonDesktop) || null;
    const is = () => (desk() ? deskState : !!(typeof document !== 'undefined' && (document.fullscreenElement || document.webkitFullscreenElement)));
    const notify = () => {
      const on = is();
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('is-fs', on);
        document.querySelectorAll('[data-fsbtn]').forEach((b) => {
          if (G.ICON) b.innerHTML = on ? G.ICON.fsExit : G.ICON.fs;
          if (G.t) b.setAttribute('aria-label', G.t(on ? 'set.fullscreenExit' : 'set.fullscreenEnter'));
          if (G.t) b.title = G.t(on ? 'set.fullscreenExit' : 'set.fullscreenEnter');
        });
      }
      if (G.fx && G.fx.resize) setTimeout(() => G.fx.resize(), 60);
      if (G.Duel && G.Duel.current && G.Duel.current.fanHand) setTimeout(() => G.Duel.current.fanHand(), 80);
      listeners.forEach((fn) => { try { fn(on); } catch (e) { } });
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('fullscreenchange', notify);
      document.addEventListener('webkitfullscreenchange', notify);
      if (desk()) {
        desk().isFullscreen().then((v) => { deskState = !!v; notify(); }).catch(() => { });
        desk().onFullscreenChange((v) => { deskState = !!v; notify(); });
      }
    }
    return {
      is,
      supported() {
        if (G.isAndroid()) return false;
        if (desk()) return true;
        return typeof document !== 'undefined' && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled || document.documentElement.requestFullscreen);
      },
      async set(on) {
        try {
          if (desk()) { deskState = !!(await desk().setFullscreen(!!on)); notify(); return deskState; }
          if (typeof document === 'undefined') return false;
          if (on && !is()) {
            const r = document.documentElement;
            if (r.requestFullscreen) await r.requestFullscreen();
            else if (r.webkitRequestFullscreen) await r.webkitRequestFullscreen();
          } else if (!on && is()) {
            if (document.exitFullscreen) await document.exitFullscreen();
            else if (document.webkitExitFullscreen) await document.webkitExitFullscreen();
          }
        } catch (e) { }
        notify();
        return is();
      },
      toggle() { return this.set(!is()); },
      syncStartup(on) { if (desk() && desk().setStartFullscreen) desk().setStartFullscreen(!!on).catch(() => { }); },
      onChange(fn) { listeners.push(fn); }
    };
  })();
})(typeof window !== 'undefined' ? window : globalThis);
