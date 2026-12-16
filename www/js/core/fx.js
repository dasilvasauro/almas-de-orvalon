/* Almas de Orvalon — efeitos de partículas sob demanda (zero custo em repouso; arenas sem partículas ambientes) */
(function (root) {
  const G = root.G;
  const F = G.fx = { parts: [], amb: [], mode: null, sprites: {}, _raf: 0, MAX: 140 };
  F.init = function () {
    F.cv = document.getElementById('fxc'); F.cx = F.cv.getContext('2d');
    F.bg = document.getElementById('bgfx'); F.bx = F.bg ? F.bg.getContext('2d') : null;
    const rs = F.resize = () => {
      const d = Math.min([1, 1.15, 1.4, 1.75][G.gfxLevel ? G.gfxLevel() : 1], root.devicePixelRatio || 1);
      if (F.cv) { F.cv.width = innerWidth * d; F.cv.height = innerHeight * d; F.cv.style.width = innerWidth + 'px'; F.cv.style.height = innerHeight + 'px'; }
      if (F.bg) { F.bg.width = 1; F.bg.height = 1; F.bg.style.display = 'none'; }
      F.d = d;
    };
    addEventListener('resize', rs); rs();
  };
  F.kick = function () {
    if (!F._raf && F.cx) F._raf = requestAnimationFrame(F.loop);
  };
  F.quality = () => [0.28, 0.55, 0.85, 1.15][G.gfxLevel ? G.gfxLevel() : 1] * (innerWidth < 600 ? 0.78 : 1);
  F.sprite = (c) => {
    if (F.sprites[c]) return F.sprites[c];
    const s = document.createElement('canvas'); s.width = s.height = 48; const x = s.getContext('2d');
    const g = x.createRadialGradient(24, 24, 0, 24, 24, 24); g.addColorStop(0, c); g.addColorStop(0.3, c); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 48, 48); return (F.sprites[c] = s);
  };
  // Partículas ambientes das arenas foram removidas (terrenos detalhados + reflexos no chão)
  F.ambient = function () {
    F.mode = null; F.amb = [];
    if (F.bx && F.bg) F.bx.clearRect(0, 0, F.bg.width, F.bg.height);
  };
  F.burst = function (x, y, o) {
    if (root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    o = o || {}; const n = Math.min(48, Math.round((o.n || 18) * F.quality()));
    if (n <= 0) return;
    for (let i = 0; i < n; i++) {
      let ang = o.ang != null ? o.ang + (Math.random() - 0.5) * (o.spread || 1) : Math.random() * 6.283;
      const sp = (o.spd || 3) * (0.3 + Math.random());
      let px = x, py = y, vx = Math.cos(ang) * sp, vy = Math.sin(ang) * sp - (o.up || 0);
      if (o.orbit) { const R = o.orbit * (0.6 + Math.random() * 0.6); px = x + Math.cos(ang) * R; py = y + Math.sin(ang) * R; vx = -Math.sin(ang) * sp; vy = Math.cos(ang) * sp; }
      F.parts.push({ x: px, y: py, vx, vy, ox: o.orbit ? x : null, oy: y, g: o.grav == null ? 0.12 : o.grav, r: (o.size || 2.5) * (0.5 + Math.random()), life: 0, max: (o.life || 48) * (0.6 + Math.random() * 0.6), c: Array.isArray(o.color) ? o.color[Math.floor(Math.random() * o.color.length)] : (o.color || '#fff'), drag: o.drag || 0.98, glow: o.glow !== false, sq: o.sq });
    }
    if (F.parts.length > F.MAX) F.parts.splice(0, F.parts.length - F.MAX);
    F.kick();
  };
  F.at = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  F.blood = (x, y) => F.burst(x, y, { n: 26, color: ['#8e0f1c', '#b3192a', '#5c0710'], spd: 4.8, grav: 0.34, size: 2.8, life: 44, glow: false, sq: true });
  F.splat = (x, y) => { F.burst(x, y, { n: 40, color: ['#a01020', '#6e0812', '#c8202f'], spd: 7.2, grav: 0.4, size: 3.4, life: 50, glow: false, sq: true }); F.burst(x, y, { n: 8, color: ['#5c0710', '#8e0f1c'], spd: 3, grav: 0.5, size: 5.2, life: 64, glow: false, sq: true }); };
  F.sparks = (x, y, c) => F.burst(x, y, { n: 24, color: c || ['#ffd27a', '#fff'], spd: 5.8, grav: 0.18, size: 1.8, life: 28 });
  F.heal = (x, y) => F.burst(x, y, { n: 18, color: ['#9cff9c', '#e8ffd0', '#6fe3d6'], spd: 1.2, grav: -0.05, up: 1.2, size: 2.4, life: 54 });
  F.soul = (x, y, c) => F.burst(x, y, { n: 34, color: c || ['#cfe9ff', '#6fe3d6', '#ffffff'], spd: 1.5, grav: -0.08, up: 1.6, size: 3, life: 80, drag: 0.985 });
  F.ring = (x, y, c) => F.burst(x, y, { n: 28, color: c || ['#fff1b0'], spd: 5, grav: 0, size: 2, life: 26, drag: 0.92 });
  F.spiral = (x, y, c) => F.burst(x, y, { n: 26, color: c || ['#c98bff', '#fff'], spd: 2.6, grav: 0, size: 2.2, life: 48, orbit: 44, drag: 0.985 });
  F.celebrate = (x, y, colors) => {
    const pal = colors || ['#fff3cf', '#f2d68d', '#ff9a4d', '#ffffff'];
    F.ring(x, y, [pal[0], pal[1]]);
    F.burst(x, y, { n: 46, color: pal, spd: 6.5, grav: 0.08, up: 2.2, size: 3.2, life: 78, drag: 0.975 });
  };
  F.loop = function () {
    F._raf = 0;
    if (!F.cx) return;
    const d = F.d || 1;
    const cx = F.cx;
    cx.setTransform(d, 0, 0, d, 0, 0);
    cx.clearRect(0, 0, innerWidth, innerHeight);
    if (!F.parts.length) return;
    let w = 0;
    for (let i = 0; i < F.parts.length; i++) {
      const p = F.parts[i];
      p.life++;
      if (p.life >= p.max) continue;
      F.parts[w++] = p;
      if (p.ox != null) { const dx = p.x - p.ox, dy = p.y - p.oy; p.vx += -dy * 0.0035 - dx * 0.0025; p.vy += dx * 0.0035 - dy * 0.0025; }
      p.vx *= p.drag; p.vy = p.vy * p.drag + p.g; p.x += p.vx; p.y += p.vy;
      const a = Math.max(0, 1 - p.life / p.max);
      if (p.glow) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a * 0.58; const s = p.r * 3.1; cx.drawImage(F.sprite(p.c), p.x - s, p.y - s, s * 2, s * 2); cx.globalCompositeOperation = 'source-over'; }
      cx.globalAlpha = a; cx.fillStyle = p.c; cx.beginPath();
      if (p.sq) cx.ellipse(p.x, p.y, p.r * 1.4, p.r * 0.8, Math.atan2(p.vy, p.vx), 0, 6.283); else cx.arc(p.x, p.y, p.r, 0, 6.283);
      cx.fill();
    }
    F.parts.length = w;
    cx.globalAlpha = 1;
    if (F.parts.length || w === 0) {
      if (F.parts.length) F._raf = requestAnimationFrame(F.loop);
      else F._raf = requestAnimationFrame(() => { F._raf = 0; cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight); });
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
