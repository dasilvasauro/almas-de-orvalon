/* Almas de Orvalon — efeitos de partículas sob demanda (2 passagens GPU + tipos de sangue/óleo + energização por carga) */
(function (root) {
  const G = root.G;
  const F = G.fx = { parts: [], amb: [], actors: [], mode: null, sprites: {}, _raf: 0, MAX: 120 };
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
    F.prewarmCombat();
  };
  F.prewarmCombat = function () {
    const cols = ['#fff', '#ffffff', '#ffe08a', '#ff5a1f', '#ff9a3c', '#4ab8ff', '#9fd2ff', '#c98bff', '#5aa84a', '#e8c25a', '#ff38c8', '#b51ce6', '#68e8ff', '#9e1020', '#c8202f', '#5c0710', '#0b0c10', '#1d2028'];
    cols.forEach((c) => F.sprite(c));
    F.skullSprite();
  };
  // Sprite pré-decodificado do crânio macabro pintado (fx_skull.webp — fiel à arte da Morthis, Rainha dos Crânios)
  F.skullSprite = function () {
    if (F._skullImg && F._skullImg.complete && F._skullImg.naturalWidth > 0) return F._skullImg;
    if (!F._skullImg) {
      const im = new Image();
      im.src = G.uiUrl ? G.uiUrl('fx_skull') : 'assets/ui/fx_skull.webp';
      if (im.decode) im.decode().catch(() => { });
      F._skullImg = im;
    }
    if (F._skull) return F._skull;
    // fallback imediato caso a imagem ainda esteja decodificando no primeiro milissegundo
    const s = document.createElement('canvas'); s.width = s.height = 96;
    const x = s.getContext('2d');
    const g = x.createRadialGradient(48, 48, 4, 48, 48, 44);
    g.addColorStop(0, '#f2eadc'); g.addColorStop(0.45, '#ff38c8'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 96, 96);
    return (F._skull = s);
  };
  // Tempestade de Crânios em Canvas2D a 60fps: nuvem glacial/magenta + crânios sombrios com rastros magenta-violeta (cores de h2_19.webp)
  F.skullStorm = function (bx, by, count, scale) {
    count = count || 8;
    scale = scale || 1;
    const skImg = F.skullSprite();
    const totalMs = Math.round(780 * scale);
    const cloudY = Math.max(48, by - 148);
    // Nuvem/vórtice glacial-ciano e violeta escuro acima do alvo
    F.actors.push({
      t0: performance.now(), dur: Math.round(820 * scale),
      draw(cx, p) {
        const a = p < 0.2 ? p / 0.2 : p > 0.78 ? (1 - p) / 0.22 : 1;
        cx.save();
        cx.translate(bx, cloudY);
        const sc = 0.55 + p * 0.65;
        cx.scale(sc * 1.45, sc * 0.58);
        const g1 = cx.createRadialGradient(0, 0, 8, 0, 0, 82);
        g1.addColorStop(0, `rgba(104, 232, 255, ${(0.55 * a).toFixed(3)})`);
        g1.addColorStop(0.45, `rgba(180, 28, 224, ${(0.48 * a).toFixed(3)})`);
        g1.addColorStop(0.78, `rgba(22, 6, 36, ${(0.72 * a).toFixed(3)})`);
        g1.addColorStop(1, 'rgba(0,0,0,0)');
        cx.fillStyle = g1;
        cx.beginPath(); cx.arc(0, 0, 82, 0, 6.283); cx.fill();
        cx.restore();
      }
    });
    for (let k = 0; k < count; k++) {
      const delay = Math.round(k * 52 * scale);
      const sx = bx + (Math.random() - 0.5) * 145;
      const sy = Math.max(14, cloudY - 22 + (Math.random() - 0.5) * 32);
      const tx = bx + (Math.random() - 0.5) * 52;
      const ty = by + (Math.random() - 0.5) * 38;
      const cpx = (sx + tx) / 2 + (sx < bx ? -38 : 38);
      const cpy = (sy + ty) / 2 - 14;
      const fdur = Math.round((300 + Math.random() * 110) * scale);
      const sz = 44 + Math.random() * 18;
      const rot0 = (Math.random() - 0.5) * 0.55;
      let hitDone = false;
      F.actors.push({
        t0: performance.now() + delay, dur: fdur,
        draw(cx, p) {
          if (p < 0) return;
          const e = p * p; // aceleração de queda feroz
          const inv = 1 - e;
          const x = inv * inv * sx + 2 * inv * e * cpx + e * e * tx;
          const y = inv * inv * sy + 2 * inv * e * cpy + e * e * ty;
          // Rastro curvo magenta-violeta (igual aos cometas da arte h2_19.webp!)
          const ePrev = Math.max(0, e - 0.34);
          const ip = 1 - ePrev;
          const px = ip * ip * sx + 2 * ip * ePrev * cpx + ePrev * ePrev * tx;
          const py = ip * ip * sy + 2 * ip * ePrev * cpy + ePrev * ePrev * ty;
          const a = p < 0.14 ? p / 0.14 : p > 0.86 ? (1 - p) / 0.14 : 1;
          cx.save();
          const tg = cx.createLinearGradient(px, py, x, y);
          tg.addColorStop(0, 'rgba(140, 20, 210, 0)');
          tg.addColorStop(0.55, `rgba(255, 48, 200, ${(0.58 * a).toFixed(3)})`);
          tg.addColorStop(1, `rgba(128, 240, 255, ${(0.82 * a).toFixed(3)})`);
          cx.strokeStyle = tg;
          cx.lineWidth = sz * 0.34;
          cx.lineCap = 'round';
          cx.beginPath(); cx.moveTo(px, py); cx.lineTo(x, y); cx.stroke();
          // Crânio sombrio rotacionando na ponta do cometa
          cx.translate(x, y);
          cx.rotate(rot0 * (1 - e));
          const curS = sz * (0.68 + e * 0.56);
          cx.globalAlpha = a;
          cx.drawImage(skImg, -curS / 2, -curS / 2, curS, curS);
          cx.restore();
          if (!hitDone && p >= 0.82) {
            hitDone = true;
            F.burst(tx, ty, { n: 6, color: ['#ff38c8', '#b51ce6', '#68e8ff', '#ebe2d2'], spd: 3.4, grav: 0.08, size: 2.1, life: 22, streak: true });
          }
        }
      });
    }
    F.kick();
    return G.sleep(totalMs);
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
      F.parts.push({ x: px, y: py, vx, vy, ox: o.orbit ? x : null, oy: y, g: o.grav == null ? 0.12 : o.grav, r: (o.size || 2.5) * (0.5 + Math.random()), life: 0, max: (o.life || 44) * (0.6 + Math.random() * 0.6), c: Array.isArray(o.color) ? o.color[Math.floor(Math.random() * o.color.length)] : (o.color || '#fff'), drag: o.drag || 0.98, glow: o.glow !== false, sq: o.sq, streak: o.streak });
    }
    if (F.parts.length > F.MAX) F.parts.splice(0, F.parts.length - F.MAX);
    F.kick();
  };
  // Emite partículas distribuídas ao longo das 4 bordas de um retângulo (carta/token)
  F.edgeBurst = function (rect, o) {
    if (!rect || (root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    o = o || {}; const n = Math.min(44, Math.round((o.n || 24) * F.quality()));
    if (n <= 0) return;
    const perim = 2 * (rect.width + rect.height);
    for (let i = 0; i < n; i++) {
      let d = (i / n + Math.random() * (0.6 / n)) * perim;
      let px, py, nx = 0, ny = 0;
      if (d < rect.width) { px = rect.left + d; py = rect.top; ny = -1; }
      else if (d < rect.width + rect.height) { px = rect.right; py = rect.top + (d - rect.width); nx = 1; }
      else if (d < 2 * rect.width + rect.height) { px = rect.right - (d - rect.width - rect.height); py = rect.bottom; ny = 1; }
      else { px = rect.left; py = rect.bottom - (d - 2 * rect.width - rect.height); nx = -1; }
      const out = (o.out || 1.8) * (0.4 + Math.random() * 0.9);
      const tang = (o.tang || 0) * (0.5 + Math.random() * 0.8);
      const vx = nx * out - ny * tang + (Math.random() - 0.5) * (o.jit || 0.8);
      const vy = ny * out + nx * tang - (o.up || 0) + (Math.random() - 0.5) * (o.jit || 0.8);
      F.parts.push({ x: px, y: py, vx, vy, ox: null, oy: py, g: o.grav == null ? 0.04 : o.grav, r: (o.size || 2.1) * (0.5 + Math.random() * 0.9), life: 0, max: (o.life || 34) * (0.6 + Math.random() * 0.6), c: Array.isArray(o.color) ? o.color[Math.floor(Math.random() * o.color.length)] : (o.color || '#fff'), drag: o.drag || 0.95, glow: o.glow !== false, sq: o.sq, streak: o.streak });
    }
    if (F.parts.length > F.MAX) F.parts.splice(0, F.parts.length - F.MAX);
    F.kick();
  };
  F.at = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  // Sangue / óleo / fluidos com splatter altamente particuloso (névoa fina + gotas velozes + filetes direcionais)
  F.blood = (x, y, kind, dir) => {
    const pal = (G.BLOOD_PAL && G.BLOOD_PAL[kind || 'red']) || { p: ['#8e0f1c', '#b3192a', '#5c0710'], s: ['#5c0710', '#8e0f1c'] };
    const isGlow = ['magma', 'ectoplasm', 'energy', 'gold', 'frost'].includes(kind);
    const heavy = kind === 'oil' || kind === 'stone';
    const ang = dir != null ? dir : (Math.random() * 6.283);
    // Jato direcional de gotículas finas e filetes
    F.burst(x, y, { n: 22, color: pal.p, ang, spread: 1.55, spd: heavy ? 5.2 : 6.6, grav: heavy ? 0.44 : 0.34, size: heavy ? 2.1 : 1.7, life: 34, drag: 0.96, glow: isGlow, streak: true });
    // Spray radial de partículas pequenas (splatter particuloso)
    F.burst(x, y, { n: 20, color: pal.s || pal.p, spd: heavy ? 3.8 : 4.6, grav: heavy ? 0.48 : 0.38, size: heavy ? 2.5 : 2.1, life: 42, drag: 0.95, glow: false, sq: true });
    if (kind === 'oil') F.burst(x, y, { n: 12, color: ['#ffd27a', '#ff9a3c', '#ffffff'], spd: 6.4, grav: 0.22, size: 1.5, life: 22, glow: true, streak: true });
  };
  F.splat = (x, y, kind, dir) => {
    const pal = (G.BLOOD_PAL && G.BLOOD_PAL[kind || 'red']) || { p: ['#a01020', '#6e0812', '#c8202f'], s: ['#5c0710', '#8e0f1c'] };
    const isGlow = ['magma', 'ectoplasm', 'energy', 'gold', 'frost'].includes(kind);
    const heavy = kind === 'oil' || kind === 'stone';
    const ang = dir != null ? dir : (Math.random() * 6.283);
    // Chuva densa de micro-gotas + filetes rápidos de alto impacto
    F.burst(x, y, { n: 30, color: pal.p, ang, spread: 2.1, spd: heavy ? 7.2 : 8.8, grav: heavy ? 0.48 : 0.38, size: heavy ? 2.4 : 1.9, life: 40, drag: 0.955, glow: isGlow, streak: true });
    F.burst(x, y, { n: 22, color: pal.s || pal.p, spd: heavy ? 4.4 : 5.4, grav: heavy ? 0.52 : 0.42, size: heavy ? 3.1 : 2.5, life: 48, drag: 0.94, glow: false, sq: true });
    if (kind === 'oil') F.burst(x, y, { n: 16, color: ['#ffd27a', '#ff7a2b', '#ffffff'], spd: 7.4, grav: 0.24, size: 1.7, life: 25, glow: true, streak: true });
  };
  // partículas sincronizadas em 2 ondas (Ato 1: Ignição na origem -> Ato 3: Convergência no extremo oposto)
  F.energize = (x, y, aff, rect, dur) => {
    const r = rect || { left: x - 48, top: y - 64, right: x + 48, bottom: y + 64, width: 96, height: 128 };
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const pts = {
      ign: [[cx, r.bottom], [cx, r.top], ['#c42608', '#ff5a14', '#ffb84d', '#3a1008']],
      ene: [[r.left + 6, r.top + 6], [r.right - 6, r.bottom - 6], ['#1d78d8', '#68d4ff', '#e4f8ff', '#163866']],
      occ: [[cx, r.bottom], [cx, r.top], ['#5c1c94', '#9a4fd6', '#d8a6ff', '#1c082c']],
      sac: [[cx, r.top], [cx, r.bottom], ['#b88928', '#e6c15c', '#fff0b8', '#42300e']],
      pri: [[cx, r.bottom], [cx, r.top], ['#266e2c', '#4ea844', '#a8e878', '#142e16']],
      neu: [[r.left, cy], [r.right, cy], ['#6c788a', '#b8c4d4', '#e8eff7', '#2c323d']]
    }[aff] || [[r.left, cy], [r.right, cy], ['#6c788a', '#b8c4d4', '#e8eff7', '#2c323d']];
    const [[ix, iy], [ex, ey], pal] = pts;
    const isUp = aff === 'ign' || aff === 'pri' || aff === 'occ';
    // Onda 1 (Começo): explosão concentrada no ponto de ignição
    F.burst(ix, iy, { n: 16, color: pal, spd: 3.4, up: isUp ? 1.8 : 0.3, grav: isUp ? -0.07 : 0.04, size: 2.3, life: 28, drag: 0.94, streak: true });
    // Onda 2 (Meio -> Fim): rastro nas bordas + estalo de selamento na convergência
    const tSeal = Math.round((dur || 760) * 0.62);
    setTimeout(() => {
      F.edgeBurst(r, { n: 16, color: pal, out: 1.6, tang: 1.4, up: isUp ? 1.0 : 0, grav: isUp ? -0.04 : 0.03, size: 2.0, life: 24, drag: 0.93, streak: aff === 'ene' || aff === 'ign' });
      F.burst(ex, ey, { n: 20, color: [pal[2], pal[1], pal[0]], spd: 4.2, grav: 0.02, size: 2.2, life: 26, drag: 0.91, streak: true });
    }, tSeal);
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
    if (!F.parts.length && !F.actors.length) return;
    if (F.actors.length) {
      const nowT = performance.now();
      let aw = 0;
      for (let i = 0; i < F.actors.length; i++) {
        const ac = F.actors[i];
        const p = (nowT - ac.t0) / ac.dur;
        if (p >= 1) continue;
        F.actors[aw++] = ac;
        if (p >= 0) ac.draw(cx, p);
      }
      F.actors.length = aw;
    }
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
      if (p.streak) {
        const sp = Math.hypot(p.vx, p.vy);
        cx.ellipse(p.x, p.y, Math.max(p.r * 1.3, Math.min(p.r * 3.8, sp * 1.15)), p.r * 0.62, Math.atan2(p.vy, p.vx), 0, 6.283);
      } else if (p.sq) cx.ellipse(p.x, p.y, p.r * 1.45, p.r * 0.78, Math.atan2(p.vy, p.vx), 0, 6.283);
      else cx.arc(p.x, p.y, p.r, 0, 6.283);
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
    if (F.parts.length || F.actors.length) {
      F._raf = requestAnimationFrame(F.loop);
    } else {
      F._raf = requestAnimationFrame(() => { F._raf = 0; cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight); });
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
