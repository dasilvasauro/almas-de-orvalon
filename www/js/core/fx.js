/* Almas de Orvalon — efeitos de partículas sob demanda (2 passagens GPU + tipos de sangue/óleo + energização por carga) */
(function (root) {
  const G = root.G;
  const F = G.fx = { parts: [], amb: [], mode: null, sprites: {}, _raf: 0, MAX: 120 };
  F.init = function () {
    F.cv = document.getElementById('fxc'); F.cx = F.cv.getContext('2d', { alpha: true, desynchronized: true }) || F.cv.getContext('2d');
    F.bg = document.getElementById('bgfx'); F.bx = F.bg ? F.bg.getContext('2d') : null;
    const rs = F.resize = () => {
      const lv = G.gfxLevel ? G.gfxLevel() : 1;
      const d = Math.min([0.75, 1, 1.25, 1.5][lv] || 1, root.devicePixelRatio || 1);
      F.MAX = lv <= 0 ? 60 : lv === 1 ? 96 : 136;
      if (F.cv) { F.cv.width = Math.round(innerWidth * d); F.cv.height = Math.round(innerHeight * d); F.cv.style.width = innerWidth + 'px'; F.cv.style.height = innerHeight + 'px'; }
      if (F.bg) { F.bg.width = 1; F.bg.height = 1; F.bg.style.display = 'none'; }
      F.d = d;
    };
    addEventListener('resize', rs); rs();
    // pré-aquece sprites mais usados para evitar criação de canvas durante o primeiro ataque
    ['#fff', '#ffffff', '#ffe08a', '#ff5a1f', '#ff9a3c', '#4ab8ff', '#9fd2ff', '#c98bff', '#5aa84a', '#e8c25a'].forEach((c) => F.sprite(c));
  };
  F.kick = function () {
    if (!F._raf && F.cx) F._raf = requestAnimationFrame(F.loop);
  };
  F.quality = () => [0.24, 0.44, 0.78, 1.05][G.gfxLevel ? G.gfxLevel() : 1] * (innerWidth < 600 ? 0.78 : 1);
  F.sprite = (c) => {
    if (F.sprites[c]) return F.sprites[c];
    const s = document.createElement('canvas'); s.width = s.height = 36; const x = s.getContext('2d');
    const g = x.createRadialGradient(18, 18, 0, 18, 18, 18); g.addColorStop(0, c); g.addColorStop(0.32, c); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 36, 36); return (F.sprites[c] = s);
  };
  // Partículas ambientes das arenas foram removidas (terrenos detalhados + reflexos no chão)
  F.ambient = function () {
    F.mode = null; F.amb = [];
    if (F.bx && F.bg) F.bx.clearRect(0, 0, F.bg.width, F.bg.height);
  };
  F.burst = function (x, y, o) {
    if (root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    o = o || {}; const n = Math.min(40, Math.round((o.n || 16) * F.quality()));
    if (n <= 0) return;
    for (let i = 0; i < n; i++) {
      let ang = o.ang != null ? o.ang + (Math.random() - 0.5) * (o.spread || 1) : Math.random() * 6.283;
      const sp = (o.spd || 3) * (0.3 + Math.random());
      let px = x, py = y, vx = Math.cos(ang) * sp, vy = Math.sin(ang) * sp - (o.up || 0);
      if (o.orbit) { const R = o.orbit * (0.6 + Math.random() * 0.6); px = x + Math.cos(ang) * R; py = y + Math.sin(ang) * R; vx = -Math.sin(ang) * sp; vy = Math.cos(ang) * sp; }
      F.parts.push({ x: px, y: py, vx, vy, ox: o.orbit ? x : null, oy: y, g: o.grav == null ? 0.12 : o.grav, r: (o.size || 2.5) * (0.5 + Math.random()), life: 0, max: (o.life || 44) * (0.6 + Math.random() * 0.6), c: Array.isArray(o.color) ? o.color[Math.floor(Math.random() * o.color.length)] : (o.color || '#fff'), drag: o.drag || 0.98, glow: o.glow !== false, sq: o.sq });
    }
    if (F.parts.length > F.MAX) F.parts.splice(0, F.parts.length - F.MAX);
    F.kick();
  };
  F.at = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  F.blood = (x, y, kind) => {
    const pal = (G.BLOOD_PAL && G.BLOOD_PAL[kind || 'red']) || { p: ['#8e0f1c', '#b3192a', '#5c0710'] };
    const isGlow = ['magma', 'ectoplasm', 'energy', 'gold', 'frost'].includes(kind);
    const heavy = kind === 'oil' || kind === 'stone';
    F.burst(x, y, { n: 22, color: pal.p, spd: heavy ? 4.2 : 4.8, grav: heavy ? 0.42 : 0.32, size: heavy ? 3.2 : 2.7, life: 40, glow: isGlow, sq: true });
    if (kind === 'oil') F.burst(x, y, { n: 8, color: ['#ffd27a', '#ff9a3c', '#ffffff'], spd: 5.2, grav: 0.2, size: 1.6, life: 22, glow: true });
  };
  F.splat = (x, y, kind) => {
    const pal = (G.BLOOD_PAL && G.BLOOD_PAL[kind || 'red']) || { p: ['#a01020', '#6e0812', '#c8202f'], s: ['#5c0710', '#8e0f1c'] };
    const isGlow = ['magma', 'ectoplasm', 'energy', 'gold', 'frost'].includes(kind);
    const heavy = kind === 'oil' || kind === 'stone';
    F.burst(x, y, { n: 32, color: pal.p, spd: heavy ? 6.0 : 7.0, grav: heavy ? 0.46 : 0.38, size: heavy ? 3.8 : 3.2, life: 46, glow: isGlow, sq: true });
    F.burst(x, y, { n: 8, color: pal.s || pal.p, spd: 2.8, grav: 0.5, size: 4.8, life: 56, glow: false, sq: true });
    if (kind === 'oil') F.burst(x, y, { n: 12, color: ['#ffd27a', '#ff7a2b', '#ffffff'], spd: 6.2, grav: 0.22, size: 1.8, life: 26, glow: true });
  };
  // partículas específicas por tipo de Carga ao energizar uma criatura
  F.energize = (x, y, aff) => {
    switch (aff) {
      case 'ign':
        F.burst(x, y + 18, { n: 24, color: ['#ff5a1f', '#ff9a3c', '#ffe08a'], spd: 2.6, up: 2.6, grav: -0.08, size: 2.6, life: 42 });
        break;
      case 'sac':
        F.burst(x, y, { n: 22, color: ['#fff7d6', '#f2d68d', '#ffffff'], spd: 3.4, up: 1.0, grav: -0.05, size: 2.4, life: 46, drag: 0.96 });
        break;
      case 'occ':
        F.burst(x, y, { n: 24, color: ['#9a4fd6', '#d8a6ff', '#4b1670'], spd: 2.5, grav: 0, size: 2.4, life: 46, orbit: 34, drag: 0.98 });
        break;
      case 'ene':
        F.burst(x, y, { n: 26, color: ['#4ab8ff', '#bff0ff', '#ffffff'], spd: 6.2, grav: 0.04, size: 1.9, life: 24, drag: 0.93 });
        break;
      case 'pri':
        F.burst(x, y + 10, { n: 22, color: ['#5aa84a', '#b6f08a', '#e8ffd0'], spd: 2.2, up: 1.5, grav: -0.05, size: 2.5, life: 46, orbit: 28 });
        break;
      default: // neu
        F.burst(x, y, { n: 22, color: ['#ffffff', '#dfe6f0', '#a9b6c8'], spd: 4.4, grav: 0, size: 2.1, life: 32, drag: 0.92 });
        break;
    }
  };
  F.sparks = (x, y, c) => F.burst(x, y, { n: 20, color: c || ['#ffd27a', '#fff'], spd: 5.5, grav: 0.18, size: 1.8, life: 26 });
  F.heal = (x, y) => F.burst(x, y, { n: 18, color: ['#9cff9c', '#e8ffd0', '#6fe3d6'], spd: 1.2, grav: -0.05, up: 1.2, size: 2.4, life: 50 });
  F.soul = (x, y, c) => F.burst(x, y, { n: 30, color: c || ['#cfe9ff', '#6fe3d6', '#ffffff'], spd: 1.5, grav: -0.08, up: 1.6, size: 2.8, life: 74, drag: 0.985 });
  F.ring = (x, y, c) => F.burst(x, y, { n: 22, color: c || ['#fff1b0'], spd: 4.8, grav: 0, size: 2, life: 24, drag: 0.92 });
  F.spiral = (x, y, c) => F.burst(x, y, { n: 22, color: c || ['#c98bff', '#fff'], spd: 2.5, grav: 0, size: 2.2, life: 44, orbit: 40, drag: 0.985 });
  F.celebrate = (x, y, colors) => {
    const pal = colors || ['#fff3cf', '#f2d68d', '#ff9a4d', '#ffffff'];
    F.ring(x, y, [pal[0], pal[1]]);
    F.burst(x, y, { n: 40, color: pal, spd: 6.2, grav: 0.08, up: 2.2, size: 3.1, life: 74, drag: 0.975 });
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
    const glowList = [];
    cx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < F.parts.length; i++) {
      const p = F.parts[i];
      p.life++;
      if (p.life >= p.max) continue;
      F.parts[w++] = p;
      if (p.ox != null) { const dx = p.x - p.ox, dy = p.y - p.oy; p.vx += -dy * 0.0035 - dx * 0.0025; p.vy += dx * 0.0035 - dy * 0.0025; }
      p.vx *= p.drag; p.vy = p.vy * p.drag + p.g; p.x += p.vx; p.y += p.vy;
      const a = Math.max(0, 1 - p.life / p.max);
      if (p.glow) glowList.push(p, a);
      cx.globalAlpha = a; cx.fillStyle = p.c; cx.beginPath();
      if (p.sq) cx.ellipse(p.x, p.y, p.r * 1.4, p.r * 0.8, Math.atan2(p.vy, p.vx), 0, 6.283); else cx.arc(p.x, p.y, p.r, 0, 6.283);
      cx.fill();
    }
    F.parts.length = w;
    if (glowList.length) {
      cx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < glowList.length; i += 2) {
        const p = glowList[i], a = glowList[i + 1];
        cx.globalAlpha = a * 0.56;
        const s = p.r * 3.0;
        cx.drawImage(F.sprite(p.c), p.x - s, p.y - s, s * 2, s * 2);
      }
      cx.globalCompositeOperation = 'source-over';
    }
    cx.globalAlpha = 1;
    if (F.parts.length) {
      F._raf = requestAnimationFrame(F.loop);
    } else {
      F._raf = requestAnimationFrame(() => { F._raf = 0; cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight); });
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
