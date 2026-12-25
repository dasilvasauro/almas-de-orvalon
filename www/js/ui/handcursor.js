/* Almas de Orvalon — Cursor Mão 3D Articulada Realista
   Renderização 3D volumétrica com textura procedural (pele natural + unhas + dobras,
   escamas + garras para criaturas, metal escovado + rebites para armaduras),
   4 poses (apontar, segurar carta com polegar à frente e mão atrás, aguardar turno
   tamborilando na mesa, atacar com aura suave) e 12 skins personalizáveis. */
(function (root) {
  const G = root.G = root.G || {};
  const L = (pt, en) => ({ pt, en });

  const SKINS = G.HAND_SKINS = [
    // Humanos (com tom de subsuperfície quente sss e unhas naturais)
    { id: 'fair', group: 'human', name: L('Pele Marfim', 'Ivory Skin'), base: '#eed0bc', hi: '#fff1e6', sh: '#b27a62', sss: '#d97866', nail: '#f9dcd2', lunula: '#fff4ee', cuff: '#2a1c38', cuffTrim: '#c9a24e' },
    { id: 'peach', group: 'human', name: L('Pele Pêssego', 'Peach Skin'), base: '#e2ae88', hi: '#f9dbc2', sh: '#9a6242', sss: '#c96548', nail: '#f2ccb8', lunula: '#fce8dc', cuff: '#2a1c38', cuffTrim: '#c9a24e' },
    { id: 'tan', group: 'human', name: L('Pele Dourada', 'Golden Tan'), base: '#c58c60', hi: '#e6b48a', sh: '#78492a', sss: '#a84e30', nail: '#ddb396', lunula: '#f0d4be', cuff: '#2a1c38', cuffTrim: '#c9a24e' },
    { id: 'brown', group: 'human', name: L('Pele Morena', 'Warm Brown'), base: '#8e5838', hi: '#ba825c', sh: '#4d2814', sss: '#7a331c', nail: '#b68366', lunula: '#d4ac94', cuff: '#2a1c38', cuffTrim: '#c9a24e' },
    { id: 'dark', group: 'human', name: L('Pele Ébano', 'Deep Ebony'), base: '#5a3623', hi: '#875b42', sh: '#28130a', sss: '#522214', nail: '#855944', lunula: '#a9806c', cuff: '#2a1c38', cuffTrim: '#c9a24e' },
    // Criaturas (escamas/veias + garras curvas escuras/gélidas)
    { id: 'creature_gray', group: 'creature', creature: true, name: L('Criatura Cinza', 'Ash Creature'), base: '#7e8794', hi: '#bcc4d2', sh: '#363b45', sss: '#4b5060', nail: '#181a22', cuff: '#221c2a', cuffTrim: '#7c8594' },
    { id: 'creature_green', group: 'creature', creature: true, name: L('Criatura Verde', 'Marsh Creature'), base: '#509042', hi: '#8ed278', sh: '#1f4418', sss: '#346624', nail: '#182212', cuff: '#1e281a', cuffTrim: '#74b85c' },
    { id: 'creature_blue', group: 'creature', creature: true, name: L('Criatura Azul', 'Frost Creature'), base: '#407ec0', hi: '#90ccfa', sh: '#16355c', sss: '#285a94', nail: '#dff4ff', cuff: '#142238', cuffTrim: '#6fc8ff' },
    { id: 'creature_red', group: 'creature', creature: true, name: L('Criatura Vermelha', 'Abyss Creature'), base: '#b02e24', hi: '#ee6a54', sh: '#4d0e0a', sss: '#8a1810', nail: '#1a0606', cuff: '#2c1014', cuffTrim: '#e85a38' },
    // Armaduras (manoplas articuladas com placas chanfradas, rebites e metal escovado)
    { id: 'armor_steel', group: 'armor', armor: true, name: L('Armadura de Aço', 'Steel Gauntlet'), base: '#6e7a8c', hi: '#cdd9ea', sh: '#252c38', sss: '#465266', nail: '#b8c6db', cuff: '#181c24', cuffTrim: '#aebed4' },
    { id: 'armor_gold', group: 'armor', armor: true, name: L('Armadura Dourada', 'Gilded Gauntlet'), base: '#b6862a', hi: '#fae28c', sh: '#4b2f08', sss: '#8c5e14', nail: '#f7cf5c', cuff: '#261a0a', cuffTrim: '#f0c654' },
    { id: 'armor_obsidian', group: 'armor', armor: true, name: L('Armadura Obsidiana', 'Obsidian Gauntlet'), base: '#302640', hi: '#7c6aa0', sh: '#0d0816', sss: '#4a2048', nail: '#e63956', cuff: '#120a18', cuffTrim: '#e63956' }
  ];

  const SKIN_MAP = {};
  SKINS.forEach((s) => { SKIN_MAP[s.id] = s; });

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  function hexToRgb(hex) {
    const n = parseInt(String(hex || '#cccccc').replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbStr(c, a) {
    const r = clamp(Math.round(c[0]), 0, 255);
    const g = clamp(Math.round(c[1]), 0, 255);
    const b = clamp(Math.round(c[2]), 0, 255);
    return a == null ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${a})`;
  }
  function mixRgb(a, b, t) {
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  }

  // ---------- Texturas Procedurais (cacheadas em CanvasPattern) ----------
  const TEX_CACHE = {};
  function getSkinPattern(ctx, group) {
    if (TEX_CACHE[group]) return TEX_CACHE[group];
    const c = document.createElement('canvas');
    c.width = 48; c.height = 48;
    const g = c.getContext('2d');
    if (group === 'human') {
      // Micro-textura orgânica de pele (poros sutis + variação quente)
      for (let i = 0; i < 240; i++) {
        const x = (i * 29.7) % 48;
        const y = (i * 17.3 + Math.sin(i) * 9 + 48) % 48;
        const dark = i % 3 !== 0;
        g.fillStyle = dark ? 'rgba(90,42,24,0.055)' : 'rgba(255,244,232,0.055)';
        g.beginPath();
        g.arc(x, y, 0.7 + (i % 3) * 0.45, 0, Math.PI * 2);
        g.fill();
      }
      // Linhas sutis da derme
      g.strokeStyle = 'rgba(110,55,35,0.04)';
      g.lineWidth = 0.6;
      for (let y = 3; y < 48; y += 6) {
        g.beginPath();
        g.moveTo(0, y);
        g.quadraticCurveTo(24, y + ((y % 12) ? 1.5 : -1.5), 48, y);
        g.stroke();
      }
    } else if (group === 'creature') {
      // Escamas orgânicas e manchas sutis de criatura
      g.strokeStyle = 'rgba(10,14,18,0.16)';
      g.lineWidth = 0.85;
      const r = 5.5;
      for (let row = 0; row < 10; row++) {
        for (let col = 0; col < 10; col++) {
          const x = col * 8 + (row % 2) * 4;
          const y = row * 6;
          g.fillStyle = ((row + col) % 3 === 0) ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
          g.beginPath();
          g.arc(x, y, r, 0.15 * Math.PI, 0.85 * Math.PI);
          g.fill();
          g.stroke();
        }
      }
    } else {
      // Metal escovado fino para armaduras
      for (let y = 0; y < 48; y += 1.5) {
        g.strokeStyle = (y % 3 < 1.5) ? 'rgba(255,255,255,0.07)' : 'rgba(8,10,18,0.09)';
        g.lineWidth = 0.7;
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(48, y + 3);
        g.stroke();
      }
    }
    const pat = ctx.createPattern(c, 'repeat');
    TEX_CACHE[group] = pat;
    return pat;
  }

  function getSkin(id) {
    if (id && SKIN_MAP[id]) return SKIN_MAP[id];
    const saved = G.Prog && G.Prog.d && G.Prog.d.settings && G.Prog.d.settings.handSkin;
    return SKIN_MAP[saved] || SKIN_MAP.peach;
  }

  // ---------- Poses Anatômicas 3D ----------
  // Cada dedo: [curl0, curl1, curl2, splay, lift]
  const POSES = {
    point: {
      rot: [0.28, -0.18, -0.26],
      off: [16, 20],
      f: [
        [0.64, 0.48, 0.34, 0.16, 0.14],   // polegar dobrado junto à palma
        [0.02, 0.03, 0.02, -0.05, 0.0],   // indicador estendido apontando
        [1.16, 1.06, 0.72, 0.01, 0.0],    // médio dobrado
        [1.24, 1.12, 0.78, 0.05, 0.0],    // anelar dobrado
        [1.30, 1.16, 0.82, 0.07, 0.0]     // dedinho recolhido naturalmente ao lado do anelar!
      ]
    },
    hold: {
      rot: [0.18, -0.12, -0.18],
      off: [10, 14],
      f: [
        [0.24, 0.20, 0.16, -0.10, 0.16],  // polegar firme na frente da carta
        [0.14, 0.22, 0.20, -0.10, -0.08], // indicador apoiando atrás da carta
        [0.18, 0.26, 0.24, -0.01, -0.10], // médio apoiando atrás
        [0.26, 0.34, 0.30, 0.06, -0.10],  // anelar apoiando atrás
        [0.36, 0.42, 0.34, 0.10, -0.10]   // dedinho recolhido atrás
      ]
    },
    wait: {
      rot: [0.98, -0.14, -0.04],
      off: [18, 24],
      f: [
        [0.34, 0.26, 0.18, -0.34, 0.0],
        [0.22, 0.38, 0.34, -0.12, 0.0],
        [0.20, 0.36, 0.32, 0.0, 0.0],
        [0.22, 0.38, 0.34, 0.10, 0.0],
        [0.26, 0.42, 0.36, 0.16, 0.0]
      ]
    },
    attack: {
      rot: [0.42, -0.24, -0.18],
      off: [15, 19],
      f: [
        [0.44, 0.52, 0.54, -0.42, 0.08],
        [0.32, 0.64, 0.70, -0.18, 0.04],
        [0.36, 0.70, 0.74, -0.01, 0.02],
        [0.42, 0.74, 0.78, 0.12, 0.0],
        [0.48, 0.78, 0.80, 0.20, -0.02]
      ]
    }
  };

  // Proporções anatômicas naturais (dedinho mais próximo e proporcional ao anelar)
  const FINGER_META = [
    { bx: -14.2, by: 6.4, bz: 3.4, lens: [11.0, 9.2, 7.6], rad: [5.4, 4.6, 3.8], thumb: true },
    { bx: -9.8, by: -14.0, bz: 1.4, lens: [14.6, 11.0, 8.6], rad: [4.5, 3.8, 3.2] },
    { bx: -2.2, by: -15.6, bz: 1.8, lens: [15.8, 11.6, 9.0], rad: [4.6, 3.9, 3.3] },
    { bx: 5.2, by: -14.4, bz: 1.2, lens: [14.2, 10.4, 8.2], rad: [4.3, 3.6, 3.0] },
    { bx: 11.4, by: -11.6, bz: 0.3, lens: [10.6, 8.2, 6.6], rad: [3.6, 3.0, 2.5] }
  ];

  function rotVec(x, y, z, rx, ry, rz) {
    const y1 = y * Math.cos(rx) - z * Math.sin(rx);
    const z1 = y * Math.sin(rx) + z * Math.cos(rx);
    const x2 = x * Math.cos(ry) + z1 * Math.sin(ry);
    const z2 = -x * Math.sin(ry) + z1 * Math.cos(ry);
    const x3 = x2 * Math.cos(rz) - y1 * Math.sin(rz);
    const y3 = x2 * Math.sin(rz) + y1 * Math.cos(rz);
    return [x3, y3, z2];
  }

  function proj(v, cx, cy, scale) {
    const fov = 270;
    const d = fov / (fov - v[2]);
    return [cx + v[0] * d * scale, cy + v[1] * d * scale, v[2], d * scale];
  }

  // ---------- Desenho Volumétrico 3D de Falange / Segmento com Textura ----------
  function drawOrganicSegment(ctx, p0, p1, r0, r1, skin, opts) {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
    const len = Math.hypot(dx, dy);
    if (len < 0.3) return;
    const nx = -dy / len, ny = dx / len;
    const ang = Math.atan2(dy, dx);

    const baseRgb = hexToRgb(skin.base);
    const hiRgb = hexToRgb(skin.hi);
    const shRgb = hexToRgb(skin.sh);
    const sssRgb = hexToRgb(skin.sss);
    const pat = getSkinPattern(ctx, skin.group);
    const isArmor = !!skin.armor;
    const isTip = !!(opts && opts.isTip);
    const depthShade = clamp((opts && opts.zAvg != null ? opts.zAvg : 0) / 36, -0.3, 0.25);

    // Gradiente cilíndrico 3D transversal (luz vindo da esquerda-superior + subsuperfície quente!)
    const gx0 = (p0[0] + p1[0]) * 0.5 - nx * (r0 + r1) * 0.65;
    const gy0 = (p0[1] + p1[1]) * 0.5 - ny * (r0 + r1) * 0.65;
    const gx1 = (p0[0] + p1[0]) * 0.5 + nx * (r0 + r1) * 0.65;
    const gy1 = (p0[1] + p1[1]) * 0.5 + ny * (r0 + r1) * 0.65;
    const grad = ctx.createLinearGradient(gx0, gy0, gx1, gy1);

    const cHi = mixRgb(baseRgb, hiRgb, isArmor ? 0.85 : clamp(0.46 + depthShade * 0.3, 0.2, 0.72));
    const cMid = mixRgb(baseRgb, hiRgb, clamp(0.10 + depthShade * 0.2, 0, 0.3));
    const cSss = isArmor ? mixRgb(baseRgb, shRgb, 0.45) : mixRgb(baseRgb, sssRgb, 0.36);
    const cSh = mixRgb(baseRgb, shRgb, isArmor ? 0.88 : 0.78);
    const cRim = mixRgb(shRgb, hiRgb, isArmor ? 0.55 : 0.26);

    grad.addColorStop(0.0, rgbStr(cHi));
    grad.addColorStop(0.28, rgbStr(cMid));
    grad.addColorStop(0.64, rgbStr(cSss));
    grad.addColorStop(0.88, rgbStr(cSh));
    grad.addColorStop(1.0, rgbStr(cRim));

    ctx.save();
    ctx.beginPath();
    if (isArmor) {
      // Placa chanfrada metálica articulada
      ctx.moveTo(p0[0] + nx * r0, p0[1] + ny * r0);
      ctx.lineTo(p1[0] + nx * r1, p1[1] + ny * r1);
      if (isTip) {
        const tipX = p1[0] + Math.cos(ang) * r1 * 0.95;
        const tipY = p1[1] + Math.sin(ang) * r1 * 0.95;
        ctx.lineTo(tipX, tipY);
      }
      ctx.lineTo(p1[0] - nx * r1, p1[1] - ny * r1);
      ctx.lineTo(p0[0] - nx * r0, p0[1] - ny * r0);
      ctx.closePath();
    } else {
      // Silhueta anatômica orgânica com extremidades suaves
      ctx.moveTo(p0[0] + nx * r0, p0[1] + ny * r0);
      ctx.lineTo(p1[0] + nx * r1, p1[1] + ny * r1);
      ctx.arc(p1[0], p1[1], r1, ang + Math.PI * 0.5, ang - Math.PI * 0.5, true);
      ctx.lineTo(p0[0] - nx * r0, p0[1] - ny * r0);
      ctx.arc(p0[0], p0[1], r0, ang - Math.PI * 0.5, ang + Math.PI * 0.5, true);
      ctx.closePath();
    }

    ctx.fillStyle = grad;
    ctx.fill();

    // Aplica textura procedural (poros / escamas / metal escovado) dentro da silhueta
    if (pat) {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = pat;
      ctx.fill();

      // Brilho especular longitudinal suave (mais forte em armadura)
      ctx.strokeStyle = isArmor ? 'rgba(255,255,255,0.42)' : 'rgba(255,248,238,0.16)';
      ctx.lineWidth = (r0 + r1) * (isArmor ? 0.16 : 0.14);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p0[0] - nx * r0 * 0.36, p0[1] - ny * r0 * 0.36);
      ctx.lineTo(p1[0] - nx * r1 * 0.36, p1[1] - ny * r1 * 0.36);
      ctx.stroke();

      // Dobras sutis da pele nas juntas (humanos) ou friso + rebite (armadura)
      if (skin.group === 'human' && !isTip) {
        ctx.strokeStyle = rgbStr(shRgb, 0.30);
        ctx.lineWidth = Math.max(0.7, r1 * 0.16);
        for (let k = -1; k <= 1; k += 2) {
          const tPos = 0.86 + k * 0.08;
          const cxJ = lerp(p0[0], p1[0], tPos), cyJ = lerp(p0[1], p1[1], tPos);
          ctx.beginPath();
          ctx.moveTo(cxJ - nx * r1 * 0.58, cyJ - ny * r1 * 0.58);
          ctx.quadraticCurveTo(cxJ + Math.cos(ang) * r1 * 0.18, cyJ + Math.sin(ang) * r1 * 0.18, cxJ + nx * r1 * 0.58, cyJ + ny * r1 * 0.58);
          ctx.stroke();
        }
      } else if (isArmor) {
        // Friso da placa articulada e rebite metálico
        ctx.strokeStyle = 'rgba(10,12,20,0.52)';
        ctx.lineWidth = Math.max(0.8, r1 * 0.18);
        ctx.beginPath();
        ctx.moveTo(p0[0] - nx * r0, p0[1] - ny * r0);
        ctx.lineTo(p0[0] + nx * r0, p0[1] + ny * r0);
        ctx.stroke();
        ctx.fillStyle = skin.cuffTrim;
        ctx.beginPath();
        ctx.arc(lerp(p0[0], p1[0], 0.22), lerp(p0[1], p1[1], 0.22), Math.max(0.9, r0 * 0.18), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Contorno suave (nunca duro demais na pele, definido na armadura)
    ctx.strokeStyle = isArmor ? 'rgba(14,16,24,0.65)' : rgbStr(shRgb, 0.38);
    ctx.lineWidth = isArmor ? 0.95 : 0.7;
    ctx.stroke();

    // Unha realista (humanos) ou garra curva afiada (criaturas) na ponta da falange distal!
    if (isTip && opts && opts.showNail) {
      if (skin.group === 'human') {
        const nailLen = Math.max(r1 * 1.18, len * 0.46);
        const nailWid = r1 * 0.68;
        const ncx = p1[0] - Math.cos(ang) * nailLen * 0.26;
        const ncy = p1[1] - Math.sin(ang) * nailLen * 0.26;
        ctx.save();
        ctx.translate(ncx, ncy);
        ctx.rotate(ang);
        // Sombra sutil do leito ungueal
        ctx.fillStyle = rgbStr(shRgb, 0.32);
        ctx.beginPath();
        ctx.ellipse(-nailLen * 0.06, 0, nailLen * 0.58, nailWid * 0.94, 0, 0, Math.PI * 2);
        ctx.fill();
        // Lâmina da unha
        const ng = ctx.createLinearGradient(-nailLen * 0.5, -nailWid, nailLen * 0.5, nailWid);
        ng.addColorStop(0, skin.lunula || '#fff4ee');
        ng.addColorStop(0.32, skin.nail);
        ng.addColorStop(1, rgbStr(mixRgb(hexToRgb(skin.nail), shRgb, 0.22)));
        ctx.fillStyle = ng;
        ctx.beginPath();
        ctx.roundRect(-nailLen * 0.52, -nailWid * 0.82, nailLen * 1.04, nailWid * 1.64, [nailWid * 0.55, nailWid * 0.78, nailWid * 0.78, nailWid * 0.55]);
        ctx.fill();
        // Lúnula (meia-lua pálida na cutícula)
        ctx.fillStyle = 'rgba(255,250,245,0.48)';
        ctx.beginPath();
        ctx.arc(-nailLen * 0.34, 0, nailWid * 0.42, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.fill();
        // Brilho especular na curva da unha
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.ellipse(nailLen * 0.04, -nailWid * 0.26, nailLen * 0.32, nailWid * 0.16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (skin.creature) {
        const clawLen = r1 * (opts.isThumb ? 2.1 : 2.6);
        ctx.save();
        ctx.translate(p1[0], p1[1]);
        ctx.rotate(ang);
        const cg = ctx.createLinearGradient(0, -r1 * 0.6, clawLen, r1 * 0.6);
        cg.addColorStop(0, skin.sh);
        cg.addColorStop(0.45, skin.nail);
        cg.addColorStop(1, '#ffffff');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.moveTo(-r1 * 0.2, -r1 * 0.56);
        ctx.quadraticCurveTo(clawLen * 0.58, -r1 * 0.48, clawLen, r1 * 0.18);
        ctx.quadraticCurveTo(clawLen * 0.42, r1 * 0.52, -r1 * 0.2, r1 * 0.56);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.lineWidth = 0.65;
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // ---------- Desenho da Palma Esculpida + Pulso / Manopla ----------
  function drawWristAndPalm(ctx, R, cx, cy, scale, skin) {
    const baseRgb = hexToRgb(skin.base);
    const hiRgb = hexToRgb(skin.hi);
    const shRgb = hexToRgb(skin.sh);
    const sssRgb = hexToRgb(skin.sss);
    const pat = getSkinPattern(ctx, skin.group);
    const isArmor = !!skin.armor;

    // 1. Pulso / Punho da manga ou manopla
    const wTL = proj(R([-10.5, 13.5, -1.0]), cx, cy, scale);
    const wTR = proj(R([10.5, 13.5, -1.4]), cx, cy, scale);
    const wML = proj(R([-11.6, 18.2, -2.0]), cx, cy, scale);
    const wMR = proj(R([11.8, 18.2, -2.4]), cx, cy, scale);
    const wBL = proj(R([-13.2, 32.5, -5.8]), cx, cy, scale);
    const wBR = proj(R([14.2, 32.5, -6.4]), cx, cy, scale);

    ctx.save();
    // Manga / punho
    const cg = ctx.createLinearGradient(wML[0], wML[1], wMR[0], wMR[1]);
    cg.addColorStop(0, skin.cuffTrim);
    cg.addColorStop(0.18, skin.cuff);
    cg.addColorStop(0.75, '#0c0814');
    cg.addColorStop(1, skin.cuff);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(wML[0], wML[1]);
    ctx.lineTo(wMR[0], wMR[1]);
    ctx.lineTo(wBR[0], wBR[1]);
    ctx.quadraticCurveTo((wBL[0] + wBR[0]) * 0.5, (wBL[1] + wBR[1]) * 0.5 + 3.5 * scale, wBL[0], wBL[1]);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 0.9 * scale;
    ctx.stroke();

    // Friso dourado/metálico no punho
    const tg = ctx.createLinearGradient(wTL[0], wTL[1], wTR[0], wTR[1]);
    tg.addColorStop(0, '#fff4cf');
    tg.addColorStop(0.32, skin.cuffTrim);
    tg.addColorStop(0.82, skin.sh);
    tg.addColorStop(1, skin.cuffTrim);
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(wTL[0], wTL[1]);
    ctx.lineTo(wTR[0], wTR[1]);
    ctx.lineTo(wMR[0], wMR[1]);
    ctx.lineTo(wML[0], wML[1]);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 0.8 * scale;
    ctx.stroke();
    ctx.restore();

    // 2. Palma 3D esculpida (contorno orgânico suave sem facetas quebradas!)
    const pPts = [
      [-12.8, 12.2, 2.2],  // base polegar
      [-16.4, 4.6, 3.8],   // eminência tenar
      [-13.0, -11.4, 2.6], // lateral indicador
      [-9.8, -14.8, 2.8],  // nó indicador
      [-2.2, -16.4, 3.2],  // nó médio
      [5.4, -15.2, 2.4],   // nó anelar
      [11.8, -11.8, 1.4],  // nó dedinho
      [13.6, -2.5, 1.0],   // lateral hipotenar
      [11.0, 12.6, 1.4],   // base pulso direita
      [-2.0, 14.8, 2.0]    // base pulso centro
    ].map((v) => proj(R(v), cx, cy, scale));

    const pLight = proj(R([-7, -5, 6]), cx, cy, scale);
    const pDark = proj(R([13, 9, -2]), cx, cy, scale);
    const pGrad = ctx.createRadialGradient(pLight[0], pLight[1], 2 * scale, pLight[0] + 6 * scale, pLight[1] + 5 * scale, 32 * scale);
    pGrad.addColorStop(0.0, rgbStr(mixRgb(baseRgb, hiRgb, isArmor ? 0.78 : 0.44)));
    pGrad.addColorStop(0.42, rgbStr(baseRgb));
    pGrad.addColorStop(0.76, rgbStr(isArmor ? mixRgb(baseRgb, shRgb, 0.48) : mixRgb(baseRgb, sssRgb, 0.34)));
    pGrad.addColorStop(1.0, rgbStr(mixRgb(baseRgb, shRgb, isArmor ? 0.86 : 0.72)));

    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < pPts.length; i++) {
      const a = pPts[i], b = pPts[(i + 1) % pPts.length];
      const mx = (a[0] + b[0]) * 0.5, my = (a[1] + b[1]) * 0.5;
      if (i === 0) ctx.moveTo(mx, my);
      else ctx.quadraticCurveTo(a[0], a[1], mx, my);
    }
    ctx.quadraticCurveTo(pPts[0][0], pPts[0][1], (pPts[0][0] + pPts[1][0]) * 0.5, (pPts[0][1] + pPts[1][1]) * 0.5);
    ctx.closePath();
    ctx.fillStyle = pGrad;
    ctx.fill();

    // Textura + detalhes anatômicos no dorso da mão (dentro do clip da palma)
    ctx.save();
    ctx.clip();
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fill();
    }
    // Sombreamento sutil de volume na borda direita
    const edgeSh = ctx.createLinearGradient(pLight[0], pLight[1], pDark[0], pDark[1]);
    edgeSh.addColorStop(0, 'rgba(255,255,255,0)');
    edgeSh.addColorStop(0.72, 'rgba(0,0,0,0)');
    edgeSh.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = edgeSh;
    ctx.fillRect(cx - 50 * scale, cy - 50 * scale, 100 * scale, 100 * scale);

    if (skin.group === 'human') {
      // Tendões dorsais suaves e relevos naturais dos nós dos dedos
      const wristC = proj(R([0, 12, 2.6]), cx, cy, scale);
      for (let fi = 1; fi <= 4; fi++) {
        const fm = FINGER_META[fi];
        const kn = proj(R([fm.bx, fm.by + 1.4, fm.bz + 2.2]), cx, cy, scale);
        // Sombra suave do tendão
        ctx.strokeStyle = rgbStr(shRgb, 0.14);
        ctx.lineWidth = 1.6 * scale;
        ctx.beginPath();
        ctx.moveTo(wristC[0], wristC[1]);
        ctx.lineTo(kn[0], kn[1]);
        ctx.stroke();
        // Relevo de luz no nó do dedo (knuckle)
        const kg = ctx.createRadialGradient(kn[0] - 0.8 * scale, kn[1] - 0.8 * scale, 0.4 * scale, kn[0], kn[1], 4.2 * scale);
        kg.addColorStop(0, rgbStr(hiRgb, 0.34));
        kg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = kg;
        ctx.beginPath();
        ctx.arc(kn[0], kn[1], 4.2 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (skin.creature) {
      // Veias/cristas orgânicas de criatura + relevos escuros nos nós
      const wristC = proj(R([0, 11, 2.4]), cx, cy, scale);
      for (let fi = 1; fi <= 4; fi++) {
        const fm = FINGER_META[fi];
        const kn = proj(R([fm.bx, fm.by + 1.5, fm.bz + 2.2]), cx, cy, scale);
        ctx.strokeStyle = rgbStr(shRgb, 0.34);
        ctx.lineWidth = 1.5 * scale;
        ctx.beginPath();
        ctx.moveTo(wristC[0], wristC[1]);
        ctx.quadraticCurveTo((wristC[0] + kn[0]) * 0.5 + (fi - 2.5) * 2 * scale, (wristC[1] + kn[1]) * 0.5, kn[0], kn[1]);
        ctx.stroke();
      }
    } else if (isArmor) {
      // Placa chanfrada dorsal com brasão metálico e 4 rebites
      const pk = [
        proj(R([0, -10.5, 4.2]), cx, cy, scale),
        proj(R([8.8, -1.5, 3.6]), cx, cy, scale),
        proj(R([0, 7.8, 3.8]), cx, cy, scale),
        proj(R([-8.8, -1.5, 3.8]), cx, cy, scale)
      ];
      const pg = ctx.createLinearGradient(pk[3][0], pk[0][1], pk[1][0], pk[2][1]);
      pg.addColorStop(0, skin.hi);
      pg.addColorStop(0.45, skin.cuffTrim);
      pg.addColorStop(1, skin.sh);
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.moveTo(pk[0][0], pk[0][1]);
      ctx.lineTo(pk[1][0], pk[1][1]);
      ctx.lineTo(pk[2][0], pk[2][1]);
      ctx.lineTo(pk[3][0], pk[3][1]);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(10,12,20,0.62)';
      ctx.lineWidth = 0.9 * scale;
      ctx.stroke();
      // Rebites nos nós
      for (let fi = 1; fi <= 4; fi++) {
        const fm = FINGER_META[fi];
        const kn = proj(R([fm.bx, fm.by + 1.2, fm.bz + 2.6]), cx, cy, scale);
        ctx.fillStyle = skin.hi;
        ctx.beginPath();
        ctx.arc(kn[0], kn[1], 1.7 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    ctx.strokeStyle = isArmor ? 'rgba(12,14,22,0.68)' : rgbStr(shRgb, 0.42);
    ctx.lineWidth = (isArmor ? 1.0 : 0.8) * scale;
    ctx.stroke();
    ctx.restore();
  }

  // ---------- Desenho da Carta Realista na Pose "Segurar Carta" ----------
  function drawHeldCard(ctx, cx, cy, scale, maskOnly) {
    ctx.save();
    // Carta posicionada sob o polegar: palma e 4 dedos ficam OCULTOS atrás dela, e o polegar segura na FRENTE!
    ctx.translate(cx - 10 * scale, cy - 12 * scale);
    ctx.rotate(-0.10);
    const cw = 38 * scale, ch = 54 * scale, rad = 4.0 * scale;

    if (maskOnly) {
      // No jogo real, oculta a palma e dedos de trás atrás da área da carta que o jogador está arrastando!
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.roundRect(-cw * 0.5, -ch * 0.5, cw, ch, rad);
      ctx.fill();
      ctx.restore();
      return;
    }

    // Na prévia, desenha uma carta de Orvalon detalhada entre os dedos de trás e o polegar da frente!
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 10 * scale;
    ctx.shadowOffsetX = 3 * scale;
    ctx.shadowOffsetY = 4 * scale;

    const bg = ctx.createLinearGradient(-cw * 0.5, -ch * 0.5, cw * 0.5, ch * 0.5);
    bg.addColorStop(0, '#2a1c3f');
    bg.addColorStop(0.5, '#191029');
    bg.addColorStop(1, '#0e0818');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(-cw * 0.5, -ch * 0.5, cw, ch, rad);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // Borda dourada da carta
    ctx.strokeStyle = '#d9b25f';
    ctx.lineWidth = 1.4 * scale;
    ctx.stroke();

    // Moldura interna + arte estilizada (runa dourada brilhante)
    const artW = cw * 0.78, artH = ch * 0.48;
    const ag = ctx.createRadialGradient(0, -ch * 0.14, 1 * scale, 0, -ch * 0.14, artW * 0.7);
    ag.addColorStop(0, '#6a3fa8');
    ag.addColorStop(0.6, '#2b184a');
    ag.addColorStop(1, '#120a22');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.roundRect(-artW * 0.5, -ch * 0.40, artW, artH, 2 * scale);
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,196,112,0.55)';
    ctx.lineWidth = 0.8 * scale;
    ctx.stroke();

    // Losango central luminoso da carta
    ctx.fillStyle = '#f4d37e';
    ctx.beginPath();
    ctx.moveTo(0, -ch * 0.28);
    ctx.lineTo(cw * 0.14, -ch * 0.16);
    ctx.lineTo(0, -ch * 0.04);
    ctx.lineTo(-cw * 0.14, -ch * 0.16);
    ctx.closePath();
    ctx.fill();

    // Linhas simulando texto de ataque na parte inferior da carta
    ctx.fillStyle = 'rgba(240,224,190,0.42)';
    ctx.fillRect(-artW * 0.45, ch * 0.16, artW * 0.9, 2.2 * scale);
    ctx.fillStyle = 'rgba(240,224,190,0.26)';
    ctx.fillRect(-artW * 0.45, ch * 0.25, artW * 0.68, 1.8 * scale);
    ctx.fillRect(-artW * 0.45, ch * 0.33, artW * 0.52, 1.8 * scale);

    ctx.restore();
  }

  // ---------- Renderização Completa da Mão 3D ----------
  function renderHand3D(ctx, W, H, state, now) {
    ctx.clearRect(0, 0, W, H);
    const skin = getSkin(state.skinId);
    const t = now * 0.001;
    const scale = (state.scale || 1.0) * (W / 140);
    const cx = W * 0.5 + (state.offX || 0) * scale;
    const cy = H * 0.5 + (state.offY || 0) * scale;
    const holdW = state.holdWeight || 0;
    const waitW = state.waitWeight || 0;
    const atkW = state.attackGlow || 0;

    // 1. Aura de ataque SUAVE e atmosférica APENAS atrás da mão (sem desenhos/anéis por cima!)
    if (atkW > 0.02) {
      ctx.save();
      const pulse = 0.92 + 0.08 * Math.sin(t * 5.2);
      const rad = 52 * scale * pulse;
      const gA = ctx.createRadialGradient(cx, cy - 4 * scale, 4 * scale, cx, cy - 4 * scale, rad);
      gA.addColorStop(0.0, `rgba(255, 198, 110, ${(0.38 * atkW).toFixed(3)})`);
      gA.addColorStop(0.38, `rgba(238, 92, 46, ${(0.24 * atkW).toFixed(3)})`);
      gA.addColorStop(0.72, `rgba(164, 56, 224, ${(0.11 * atkW).toFixed(3)})`);
      gA.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gA;
      ctx.beginPath();
      ctx.arc(cx, cy - 4 * scale, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Sombra suave projetada (mais evidente no modo wait sobre a mesa)
    if (holdW < 0.5) {
      ctx.save();
      ctx.fillStyle = `rgba(0, 0, 0, ${(0.20 + 0.16 * waitW).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(cx + 3 * scale, cy + (15 + waitW * 4) * scale, (22 + waitW * 5) * scale, (10 + waitW * 3) * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const rx = state.rx, ry = state.ry, rz = state.rz;
    const R = (v) => rotVec(v[0], v[1], v[2], rx, ry, rz);

    // 3. Calcula a cinemática 3D dos 5 dedos
    const fingerSegs = []; // segmentos de cada dedo
    const thumbSegs = [];
    const ripples = [];

    for (let fi = 0; fi < 5; fi++) {
      const fm = FINGER_META[fi];
      const fp = state.f[fi];
      let c0 = fp[0], c1 = fp[1], c2 = fp[2], sp = fp[3], lift = fp[4];

      // Animação sequencial dos dedos batendo na mesa ao aguardar o turno!
      if (waitW > 0.05 && fi >= 1) {
        const slot = 4 - fi;
        const cyc = ((t * 1.45 - slot * 0.16) % 1 + 1) % 1;
        const tapLift = cyc < 0.28 ? Math.sin((cyc / 0.28) * Math.PI * 0.5)
          : cyc < 0.48 ? Math.cos(((cyc - 0.28) / 0.20) * Math.PI * 0.5) : 0;
        const amp = tapLift * waitW;
        c0 -= amp * 0.52;
        c1 -= amp * 0.24;
        lift += amp * 0.25;
        if (cyc >= 0.46 && cyc < 0.68) {
          const rk = (cyc - 0.46) / 0.22;
          const tp = proj(R([fm.bx + sp * 14, fm.by - 20, fm.bz - 8]), cx, cy, scale);
          ripples.push({ x: tp[0], y: tp[1] + 5 * scale, rk });
        }
      }

      if (fi === 1 && state.clickAmt > 0.01) {
        c0 += state.clickAmt * 0.26;
        c1 += state.clickAmt * 0.18;
      }

      let x = fm.bx, y = fm.by, z = fm.bz;
      // No modo segurar carta, o polegar nasce na borda direita da carta e repousa sobre a face FRONTAL dela!
      if (fm.thumb && holdW > 0.05) {
        x = lerp(x, 9.5, holdW);
        y = lerp(y, 8.5, holdW);
        z += holdW * 7.5;
      }
      const pts3 = [[x, y, z]];
      let pitch = 0;
      const curls = [c0, c1, c2];
      for (let seg = 0; seg < 3; seg++) {
        pitch += curls[seg];
        const Lseg = fm.lens[seg];
        let dx, dy, dz;
        if (fm.thumb) {
          if (holdW > 0.45) {
            // Polegar curvando da borda direita para o centro-esquerdo da frente da carta (sem sair da carta!)
            dx = -Lseg * (0.62 - seg * 0.06);
            dy = -Lseg * (0.48 + seg * 0.04);
            dz = Lseg * (0.14 - seg * 0.08);
          } else {
            dx = -Math.cos(sp) * Lseg * 0.56 + Math.sin(pitch) * Lseg * 0.44;
            dy = -Lseg * 0.72 * Math.cos(pitch * 0.66);
            dz = (Math.sin(pitch) * 0.68 + lift) * Lseg;
          }
        } else {
          // Quando o dedo dobra, o splay converge suavemente para o centro da palma (corrige o dedinho!)
          const effSp = sp * Math.cos(clamp(pitch * 0.55, 0, 1.35));
          dx = Math.sin(effSp) * Lseg;
          dy = -Math.cos(pitch) * Math.cos(effSp) * Lseg;
          dz = (-Math.sin(pitch) + lift) * Lseg;
        }
        x += dx; y += dy; z += dz;
        pts3.push([x, y, z]);
      }

      const rPts = pts3.map(R);
      const p2 = rPts.map((v) => proj(v, cx, cy, scale));
      const targetArr = (fm.thumb && holdW > 0.45) ? thumbSegs : fingerSegs;
      for (let seg = 0; seg < 3; seg++) {
        const rA = fm.rad[seg] * p2[seg][3];
        const rB = (seg < 2 ? fm.rad[seg + 1] : fm.rad[2] * 0.84) * p2[seg + 1][3];
        const zAvg = (rPts[seg][2] + rPts[seg + 1][2]) * 0.5;
        // Mostra unha quando a falange distal está com o dorso visível (não totalmente dobrada para trás)
        const showNail = seg === 2 && (fm.thumb ? (holdW > 0.45 || pitch < 1.55) : pitch < 1.55);
        targetArr.push({
          p0: p2[seg], p1: p2[seg + 1], r0: rA, r1: rB, zAvg,
          isTip: seg === 2, showNail, isThumb: !!fm.thumb
        });
      }
    }

    // Ondas sutis de toque na mesa (sob a mão)
    ripples.forEach((rp) => {
      ctx.strokeStyle = `rgba(242,214,141,${((1 - rp.rk) * 0.52 * waitW).toFixed(3)})`;
      ctx.lineWidth = 1.2 * scale;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, (3 + rp.rk * 9) * scale, (1.5 + rp.rk * 4.5) * scale, 0, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Rim-glow bem suave no contorno da mão durante ataque
    ctx.save();
    if (atkW > 0.05) {
      ctx.shadowColor = `rgba(255, 168, 86, ${(0.52 * atkW).toFixed(3)})`;
      ctx.shadowBlur = 11 * scale * atkW;
    }

    if (holdW > 0.45) {
      // === MODO SEGURAR CARTA REALISTA ===
      // Camada 1 (ATRÁS da carta): dedos de apoio + palma + pulso
      fingerSegs.sort((a, b) => a.zAvg - b.zAvg);
      for (let i = 0; i < fingerSegs.length; i++) {
        const s = fingerSegs[i];
        drawOrganicSegment(ctx, s.p0, s.p1, s.r0, s.r1, skin, s);
      }
      drawWristAndPalm(ctx, R, cx, cy, scale, skin);

      // Camada 2 (CARTA): na prévia desenha a carta real; no jogo mascara a parte oculta atrás da carta arrastada!
      ctx.shadowColor = 'transparent';
      drawHeldCard(ctx, cx, cy, scale, !state.showHoldCard);

      // Camada 3 (NA FRENTE da carta): sombra de contato do polegar + polegar pressionando a frente da carta!
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.42)';
      ctx.shadowBlur = 5 * scale;
      ctx.shadowOffsetX = -2.5 * scale;
      ctx.shadowOffsetY = 3.5 * scale;
      for (let i = 0; i < thumbSegs.length; i++) {
        const s = thumbSegs[i];
        drawOrganicSegment(ctx, s.p0, s.p1, s.r0, s.r1, skin, s);
      }
      ctx.restore();
    } else {
      // === MODOS NORMAIS (apontar, aguardar turno, atacar) ===
      // Separa segmentos atrás e à frente da palma pelo Z médio
      const backSegs = fingerSegs.filter((s) => s.zAvg < 1.2).sort((a, b) => a.zAvg - b.zAvg);
      const frontSegs = fingerSegs.filter((s) => s.zAvg >= 1.2).sort((a, b) => a.zAvg - b.zAvg);

      for (let i = 0; i < backSegs.length; i++) {
        const s = backSegs[i];
        drawOrganicSegment(ctx, s.p0, s.p1, s.r0, s.r1, skin, s);
      }
      drawWristAndPalm(ctx, R, cx, cy, scale, skin);
      for (let i = 0; i < frontSegs.length; i++) {
        const s = frontSegs[i];
        drawOrganicSegment(ctx, s.p0, s.p1, s.r0, s.r1, skin, s);
      }
    }
    ctx.restore();
  }

  // ---------- Controlador Global do Cursor Mão 3D ----------
  const HC = G.HandCursor = {
    active: false,
    canvas: null,
    ctx: null,
    mx: -200, my: -200,
    vx: 0, vy: 0,
    visible: false,
    down: false,
    attackPulseUntil: 0,
    state: {
      rx: POSES.point.rot[0], ry: POSES.point.rot[1], rz: POSES.point.rot[2],
      offX: POSES.point.off[0], offY: POSES.point.off[1],
      f: POSES.point.f.map((a) => a.slice()),
      waitWeight: 0, holdWeight: 0, attackGlow: 0, clickAmt: 0,
      scale: 0.92, skinId: null, showHoldCard: false
    },
    triggerAttack(ms) {
      this.attackPulseUntil = performance.now() + (ms || 750);
    },
    setSkin(id) {
      if (SKIN_MAP[id]) this.state.skinId = id;
    },
    renderPreview(canvas, skinId, poseName, fakeNow) {
      const ctx = canvas.getContext('2d');
      const p = POSES[poseName || 'point'] || POSES.point;
      const isHold = poseName === 'hold';
      renderHand3D(ctx, canvas.width, canvas.height, {
        rx: p.rot[0], ry: p.rot[1], rz: p.rot[2],
        offX: isHold ? 11 : 2, offY: isHold ? 8 : 6,
        f: p.f.map((a) => a.slice()),
        waitWeight: poseName === 'wait' ? 1 : 0,
        holdWeight: isHold ? 1 : 0,
        showHoldCard: isHold,
        attackGlow: poseName === 'attack' ? 1 : 0,
        clickAmt: 0, scale: 1.15, skinId
      }, fakeNow != null ? fakeNow : performance.now());
    },
    detectPose() {
      const b = document.body;
      const now = performance.now();
      if (now < this.attackPulseUntil || b.classList.contains('cur-attack') || b.classList.contains('cur-target')) return 'attack';
      if (b.classList.contains('cur-hold') || document.querySelector('.dragging')) return 'hold';
      if (b.classList.contains('cur-wait')) return 'wait';
      return 'point';
    },
    install() {
      if (this.active) return;
      if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
      this.active = true;

      let st = document.getElementById('hand-cursor-css');
      if (!st) {
        st = document.createElement('style');
        st.id = 'hand-cursor-css';
        st.textContent = 'body.hand-cursor-on,body.hand-cursor-on *{cursor:none!important}';
        document.head.appendChild(st);
      }
      document.body.classList.add('hand-cursor-on');

      const sz = 148;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cv = document.createElement('canvas');
      cv.id = 'hand-cursor-cv';
      cv.width = sz * dpr;
      cv.height = sz * dpr;
      Object.assign(cv.style, {
        position: 'fixed', left: '0', top: '0', width: sz + 'px', height: sz + 'px',
        pointerEvents: 'none', zIndex: '99999', willChange: 'transform',
        transform: 'translate3d(-300px,-300px,0)', opacity: '0', transition: 'opacity .15s'
      });
      document.body.appendChild(cv);
      const ctx = cv.getContext('2d');
      ctx.scale(dpr, dpr);
      this.canvas = cv;
      this.ctx = ctx;

      let lastX = -200, lastY = -200;
      window.addEventListener('pointermove', (e) => {
        if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        this.vx = clamp((e.clientX - lastX) * 0.35, -18, 18);
        this.vy = clamp((e.clientY - lastY) * 0.35, -18, 18);
        lastX = this.mx = e.clientX;
        lastY = this.my = e.clientY;
        if (!this.visible) { this.visible = true; cv.style.opacity = '1'; }
        cv.style.transform = `translate3d(${(this.mx - sz * 0.44).toFixed(1)}px,${(this.my - sz * 0.30).toFixed(1)}px,0)`;

        const tgt = e.target;
        const isAtkHover = !!(tgt && tgt.closest && tgt.closest('.atkbtn, .tok.pick, [data-action="attack"]'));
        document.body.classList.toggle('cur-attack', isAtkHover);
      }, { passive: true });

      window.addEventListener('pointerdown', (e) => {
        if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        this.down = true;
        const tgt = e.target;
        if (tgt && tgt.closest && tgt.closest('.atkbtn, [data-action="attack"]')) this.triggerAttack(800);
      }, { passive: true });

      window.addEventListener('pointerup', () => { this.down = false; }, { passive: true });
      document.addEventListener('mouseleave', () => { this.visible = false; cv.style.opacity = '0'; });

      const loop = (now) => {
        if (this.visible) {
          const poseKey = this.detectPose();
          const tgt = POSES[poseKey] || POSES.point;
          const S = this.state;
          const sp = 0.22;
          this.vx *= 0.82; this.vy *= 0.82;
          const wobble = poseKey === 'attack' ? Math.sin(now * 0.030) * 0.035 : 0;
          S.rx = lerp(S.rx, tgt.rot[0] + this.vy * 0.012, sp);
          S.ry = lerp(S.ry, tgt.rot[1] + this.vx * 0.015, sp);
          S.rz = lerp(S.rz, tgt.rot[2] + this.vx * 0.01 + wobble, sp);
          S.offX = lerp(S.offX, tgt.off[0], sp);
          S.offY = lerp(S.offY, tgt.off[1], sp);
          for (let i = 0; i < 5; i++) {
            for (let j = 0; j < 5; j++) S.f[i][j] = lerp(S.f[i][j], tgt.f[i][j], sp);
          }
          S.waitWeight = lerp(S.waitWeight, poseKey === 'wait' ? 1 : 0, 0.16);
          S.holdWeight = lerp(S.holdWeight, poseKey === 'hold' ? 1 : 0, 0.22);
          S.attackGlow = lerp(S.attackGlow, poseKey === 'attack' ? 1 : 0, 0.18);
          S.clickAmt = lerp(S.clickAmt, this.down && poseKey === 'point' ? 1 : 0, 0.35);
          S.showHoldCard = false;
          S.skinId = null;
          renderHand3D(ctx, sz, sz, S, now);
        }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
