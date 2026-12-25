/* Almas de Orvalon — Cursor Mão 3D Poligonal Articulada
   Malha 3D real com faces poligonais iluminadas (difusa + especular + rim light),
   4 poses (apontar, segurar carta, aguardar turno tamborilando na mesa, atacar com aura)
   e 12 skins personalizáveis (humanos, criaturas com garras e manoplas de armadura). */
(function (root) {
  const G = root.G = root.G || {};
  const L = (pt, en) => ({ pt, en });

  const SKINS = G.HAND_SKINS = [
    // Humanos
    { id: 'fair', group: 'human', name: L('Pele Marfim', 'Ivory Skin'), base: '#f3d2bc', hi: '#fff3ea', sh: '#b57e63', nail: '#ffe8dc', cuff: '#2a1c38', cuffTrim: '#c9a24e' },
    { id: 'peach', group: 'human', name: L('Pele Pêssego', 'Peach Skin'), base: '#e5b18b', hi: '#fde2cc', sh: '#9b6440', nail: '#f5d4be', cuff: '#2a1c38', cuffTrim: '#c9a24e' },
    { id: 'tan', group: 'human', name: L('Pele Dourada', 'Golden Tan'), base: '#c78e61', hi: '#ebb88e', sh: '#7a4a2a', nail: '#deb696', cuff: '#2a1c38', cuffTrim: '#c9a24e' },
    { id: 'brown', group: 'human', name: L('Pele Morena', 'Warm Brown'), base: '#925b39', hi: '#c2865e', sh: '#502a15', nail: '#b07e5e', cuff: '#2a1c38', cuffTrim: '#c9a24e' },
    { id: 'dark', group: 'human', name: L('Pele Ébano', 'Deep Ebony'), base: '#5a3622', hi: '#8d5f45', sh: '#261209', nail: '#784e38', cuff: '#2a1c38', cuffTrim: '#c9a24e' },
    // Criaturas (com garras curvas!)
    { id: 'creature_gray', group: 'creature', creature: true, name: L('Criatura Cinza', 'Ash Creature'), base: '#848c98', hi: '#c8d0dc', sh: '#383d46', nail: '#181a22', cuff: '#221c2a', cuffTrim: '#7c8594' },
    { id: 'creature_green', group: 'creature', creature: true, name: L('Criatura Verde', 'Marsh Creature'), base: '#549644', hi: '#98dc80', sh: '#204618', nail: '#1a2414', cuff: '#1e281a', cuffTrim: '#74b85c' },
    { id: 'creature_blue', group: 'creature', creature: true, name: L('Criatura Azul', 'Frost Creature'), base: '#4482c4', hi: '#9cd8ff', sh: '#16355e', nail: '#e2f6ff', cuff: '#142238', cuffTrim: '#6fc8ff' },
    { id: 'creature_red', group: 'creature', creature: true, name: L('Criatura Vermelha', 'Abyss Creature'), base: '#b63026', hi: '#f46f5a', sh: '#500e0a', nail: '#1a0606', cuff: '#2c1014', cuffTrim: '#e85a38' },
    // Armaduras (manoplas metálicas facetadas com especular realista!)
    { id: 'armor_steel', group: 'armor', armor: true, name: L('Armadura de Aço', 'Steel Gauntlet'), base: '#6b778a', hi: '#d6e2f2', sh: '#202632', nail: '#b8c6db', cuff: '#181c24', cuffTrim: '#a8b8d0' },
    { id: 'armor_gold', group: 'armor', armor: true, name: L('Armadura Dourada', 'Gilded Gauntlet'), base: '#b8882a', hi: '#ffe999', sh: '#4a2e06', nail: '#ffd966', cuff: '#261a0a', cuffTrim: '#f2c95c' },
    { id: 'armor_obsidian', group: 'armor', armor: true, name: L('Armadura Obsidiana', 'Obsidian Gauntlet'), base: '#2c243a', hi: '#78669c', sh: '#0c0814', nail: '#e63956', cuff: '#120a18', cuffTrim: '#e63956' }
  ];

  const SKIN_MAP = {};
  SKINS.forEach((s) => { SKIN_MAP[s.id] = s; });

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  function hexToRgb(hex) {
    const n = parseInt(String(hex || '#cccccc').replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function shadeRgb(baseRgb, shRgb, hiRgb, diff, spec, rim, isArmor) {
    // Interpola sombra -> base -> luz + especular Phong + rim light
    let r, g, b;
    if (diff < 0.5) {
      const k = diff * 2;
      r = lerp(shRgb[0], baseRgb[0], k);
      g = lerp(shRgb[1], baseRgb[1], k);
      b = lerp(shRgb[2], baseRgb[2], k);
    } else {
      const k = (diff - 0.5) * 2;
      r = lerp(baseRgb[0], hiRgb[0], k * (isArmor ? 0.78 : 0.42));
      g = lerp(baseRgb[1], hiRgb[1], k * (isArmor ? 0.78 : 0.42));
      b = lerp(baseRgb[2], hiRgb[2], k * (isArmor ? 0.78 : 0.42));
    }
    const sp = spec * (isArmor ? 95 : 18);
    const rm = rim * (isArmor ? 32 : 14);
    r = clamp(Math.round(r + sp + rm), 0, 255);
    g = clamp(Math.round(g + sp + rm * 0.92), 0, 255);
    b = clamp(Math.round(b + sp * 0.96 + rm * 1.05), 0, 255);
    return `rgb(${r},${g},${b})`;
  }

  function getSkin(id) {
    if (id && SKIN_MAP[id]) return SKIN_MAP[id];
    const saved = G.Prog && G.Prog.d && G.Prog.d.settings && G.Prog.d.settings.handSkin;
    return SKIN_MAP[saved] || SKIN_MAP.peach;
  }

  // ---------- Poses Anatômicas 3D ----------
  const POSES = {
    point: {
      rot: [0.32, -0.22, -0.28],
      off: [18, 22],
      f: [
        [0.72, 0.56, 0.40, 0.14, 0.16],  // polegar dobrado naturalmente junto à palma
        [0.02, 0.03, 0.02, -0.04, 0.0],  // indicador estendido apontando
        [1.18, 1.08, 0.72, 0.04, 0.0],
        [1.28, 1.15, 0.78, 0.14, 0.0],
        [1.36, 1.18, 0.82, 0.24, 0.0]
      ]
    },
    hold: {
      rot: [0.56, -0.20, -0.10],
      off: [12, 16],
      f: [
        [0.48, 0.42, 0.34, -0.20, 0.14],
        [0.42, 0.50, 0.46, -0.12, -0.06],
        [0.46, 0.54, 0.48, 0.03, -0.08],
        [0.56, 0.62, 0.54, 0.16, -0.10],
        [0.66, 0.70, 0.58, 0.28, -0.12]
      ]
    },
    wait: {
      rot: [1.02, -0.14, -0.04],
      off: [18, 24],
      f: [
        [0.32, 0.24, 0.18, -0.50, 0.0],
        [0.24, 0.40, 0.36, -0.14, 0.0],
        [0.22, 0.38, 0.34, 0.02, 0.0],
        [0.24, 0.40, 0.36, 0.16, 0.0],
        [0.28, 0.44, 0.38, 0.28, 0.0]
      ]
    },
    attack: {
      rot: [0.46, -0.28, -0.20],
      off: [16, 20],
      f: [
        [0.46, 0.56, 0.60, -0.58, 0.08],
        [0.34, 0.68, 0.74, -0.24, 0.04],
        [0.38, 0.74, 0.78, -0.02, 0.02],
        [0.44, 0.78, 0.80, 0.18, 0.0],
        [0.52, 0.82, 0.84, 0.36, -0.02]
      ]
    }
  };

  const FINGER_META = [
    { bx: -15.0, by: 6.2, bz: 3.6, lens: [11.2, 9.4, 7.6], rad: [5.5, 4.6, 3.7], thumb: true },
    { bx: -10.2, by: -14.2, bz: 1.4, lens: [14.6, 11.2, 8.8], rad: [4.6, 3.9, 3.2] },
    { bx: -2.0, by: -16.0, bz: 1.8, lens: [15.6, 11.8, 9.2], rad: [4.7, 4.0, 3.3] },
    { bx: 6.0, by: -14.5, bz: 1.1, lens: [14.2, 10.6, 8.4], rad: [4.4, 3.7, 3.0] },
    { bx: 13.2, by: -11.2, bz: 0.0, lens: [11.2, 8.6, 7.0], rad: [3.8, 3.2, 2.6] }
  ];

  // Vetor de luz 3D normalizado (superior-esquerda-frontal)
  const LDIR = (() => { const x = -0.52, y = -0.58, z = 0.62, m = Math.hypot(x, y, z); return [x / m, y / m, z / m]; })();
  const HDIR = (() => { const x = LDIR[0], y = LDIR[1], z = LDIR[2] + 1, m = Math.hypot(x, y, z); return [x / m, y / m, z / m]; })();

  function rotVec(x, y, z, rx, ry, rz) {
    let y1 = y * Math.cos(rx) - z * Math.sin(rx);
    let z1 = y * Math.sin(rx) + z * Math.cos(rx);
    let x2 = x * Math.cos(ry) + z1 * Math.sin(ry);
    let z2 = -x * Math.sin(ry) + z1 * Math.cos(ry);
    let x3 = x2 * Math.cos(rz) - y1 * Math.sin(rz);
    let y3 = x2 * Math.sin(rz) + y1 * Math.cos(rz);
    return [x3, y3, z2];
  }

  function proj(v, cx, cy, scale) {
    const fov = 265;
    const d = fov / (fov - v[2]);
    return [cx + v[0] * d * scale, cy + v[1] * d * scale, v[2], d * scale];
  }

  function norm3(a) {
    const m = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / m, a[1] / m, a[2] / m];
  }
  function cross3(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }
  function sub3(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

  // Gera faces poligonais 3D de um tubo/falange cônica entre vA e vB com N lados!
  function pushTubeMesh(tris, vA, vB, rA, rB, sides, mat, flatScaleZ) {
    const dir = norm3(sub3(vB, vA));
    const up = Math.abs(dir[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const u = norm3(cross3(dir, up));
    const v = norm3(cross3(dir, u));
    const sz = flatScaleZ || 1;
    const ringA = [], ringB = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a) * sz;
      ringA.push([
        vA[0] + (u[0] * ca + v[0] * sa) * rA,
        vA[1] + (u[1] * ca + v[1] * sa) * rA,
        vA[2] + (u[2] * ca + v[2] * sa) * rA
      ]);
      ringB.push([
        vB[0] + (u[0] * ca + v[0] * sa) * rB,
        vB[1] + (u[1] * ca + v[1] * sa) * rB,
        vB[2] + (u[2] * ca + v[2] * sa) * rB
      ]);
    }
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      tris.push({ pts: [ringA[i], ringA[j], ringB[j], ringB[i]], mat });
    }
    // Tampa arredondada na extremidade vB (ponta do dedo ou articulação)
    if (mat.capEnd) {
      const tip = [vB[0] + dir[0] * rB * 0.72, vB[1] + dir[1] * rB * 0.72, vB[2] + dir[2] * rB * 0.72];
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        tris.push({ pts: [ringB[i], ringB[j], tip], mat });
      }
    }
  }

  // Gera esfera poligonal (nó do dedo / articulação realista)
  function pushJointMesh(tris, c, rad, mat) {
    const segs = 7;
    const top = [c[0], c[1] - rad, c[2]];
    const bot = [c[0], c[1] + rad, c[2]];
    const mid = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      mid.push([c[0] + Math.cos(a) * rad, c[1], c[2] + Math.sin(a) * rad]);
    }
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      tris.push({ pts: [top, mid[j], mid[i]], mat });
      tris.push({ pts: [mid[i], mid[j], bot], mat });
    }
  }

  // Gera garra 3D afiada poligonal para criaturas!
  function pushClawMesh(tris, vTip, dir, rad, len, mat) {
    const up = Math.abs(dir[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const u = norm3(cross3(dir, up));
    const v = norm3(cross3(dir, u));
    const base = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const ca = Math.cos(a), sa = Math.sin(a);
      base.push([
        vTip[0] + (u[0] * ca + v[0] * sa) * rad * 0.62,
        vTip[1] + (u[1] * ca + v[1] * sa) * rad * 0.62,
        vTip[2] + (u[2] * ca + v[2] * sa) * rad * 0.62
      ]);
    }
    const apex = [vTip[0] + dir[0] * len, vTip[1] + dir[1] * len, vTip[2] + dir[2] * len - 2.2];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      tris.push({ pts: [base[i], base[j], apex], mat });
    }
  }

  function renderHand3D(ctx, W, H, state, now) {
    ctx.clearRect(0, 0, W, H);
    const skin = getSkin(state.skinId);
    const t = now * 0.001;
    const scale = (state.scale || 1.0) * (W / 140);
    const cx = W * 0.5 + (state.offX || 0) * scale;
    const cy = H * 0.5 + (state.offY || 0) * scale;

    const mainMat = { base: hexToRgb(skin.base), sh: hexToRgb(skin.sh), hi: hexToRgb(skin.hi), armor: !!skin.armor, capEnd: true };
    const cuffMat = { base: hexToRgb(skin.cuff), sh: [10, 6, 16], hi: hexToRgb(skin.cuffTrim), armor: true, capEnd: false };
    const trimMat = { base: hexToRgb(skin.cuffTrim), sh: hexToRgb(skin.sh), hi: [255, 250, 224], armor: true, capEnd: false };
    const clawMat = { base: hexToRgb(skin.nail), sh: [8, 6, 10], hi: [230, 235, 245], armor: true, capEnd: false };

    // 1. Aura de ataque luminosa em volta da mão!
    if (state.attackGlow > 0.02) {
      const ag = state.attackGlow;
      ctx.save();
      const pulse = 0.86 + 0.14 * Math.sin(t * 9.5);
      const rad = 52 * scale * pulse;
      const gA = ctx.createRadialGradient(cx, cy - 6 * scale, 6 * scale, cx, cy - 6 * scale, rad);
      gA.addColorStop(0, `rgba(255, 230, 145, ${(0.58 * ag).toFixed(3)})`);
      gA.addColorStop(0.42, `rgba(255, 86, 36, ${(0.44 * ag).toFixed(3)})`);
      gA.addColorStop(0.76, `rgba(185, 58, 255, ${(0.24 * ag).toFixed(3)})`);
      gA.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gA;
      ctx.beginPath(); ctx.arc(cx, cy - 6 * scale, rad, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = `rgba(255, 218, 120, ${(0.76 * ag).toFixed(3)})`;
      ctx.lineWidth = 2.0 * scale;
      ctx.setLineDash([8 * scale, 5 * scale]);
      ctx.beginPath();
      ctx.arc(cx, cy - 6 * scale, 33 * scale * pulse, t * 3.6, t * 3.6 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 8; i++) {
        const a = t * 4.4 + (i / 8) * Math.PI * 2;
        const sr = (28 + Math.sin(t * 7 + i) * 6) * scale;
        const sx = cx + Math.cos(a) * sr, sy = cy - 6 * scale + Math.sin(a) * sr * 0.82;
        ctx.fillStyle = i % 2 ? `rgba(255,246,190,${(0.92 * ag).toFixed(2)})` : `rgba(255,104,48,${(0.88 * ag).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(sx, sy, (2.2 + (i % 2)) * scale, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // 2. Sombra macia projetada sob a mão (mais forte no modo wait sobre a mesa!)
    const waitW = state.waitWeight || 0;
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${(0.22 + 0.16 * waitW).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(cx + 4 * scale, cy + (15 + waitW * 4) * scale, (24 + waitW * 5) * scale, (11 + waitW * 3) * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const rx = state.rx, ry = state.ry, rz = state.rz;
    const R = (v) => rotVec(v[0], v[1], v[2], rx, ry, rz);
    const tris = [];

    // 3. Malha 3D do Pulso / Manopla (2 anéis poligonais + friso metálico)
    const wTop = R([0, 14, -1.5]), wMid = R([1, 18.5, -2.5]), wBot = R([2.5, 33, -6.5]);
    pushTubeMesh(tris, wTop, wMid, 12.2, 13.0, 8, trimMat, 0.72);
    pushTubeMesh(tris, wMid, wBot, 13.0, 14.4, 8, cuffMat, 0.74);

    // 4. Malha 3D Esculpida da Palma (dorso arqueado + laterais + eminência tenar do polegar!)
    const palmFront = [
      [-14.2, 9.5, 4.2], [-13.6, -12.2, 4.6], [-2.2, -16.2, 5.4], [10.6, -13.2, 4.6], [15.2, -6.8, 3.6], [12.8, 12.2, 3.2], [-4.2, 14.8, 3.6]
    ].map(R);
    const palmBack = [
      [-14.2, 9.5, -4.6], [-13.6, -12.2, -4.2], [-2.2, -16.2, -3.8], [10.6, -13.2, -4.2], [15.2, -6.8, -4.6], [12.8, 12.2, -4.8], [-4.2, 14.8, -4.8]
    ].map(R);
    const palmCenterF = R([-0.5, -1.5, 6.8]);
    const palmCenterB = R([-0.5, -1.5, -6.0]);
    for (let i = 0; i < palmFront.length; i++) {
      const j = (i + 1) % palmFront.length;
      tris.push({ pts: [palmCenterF, palmFront[i], palmFront[j]], mat: mainMat });
      tris.push({ pts: [palmCenterB, palmBack[j], palmBack[i]], mat: mainMat });
      tris.push({ pts: [palmFront[i], palmBack[i], palmBack[j], palmFront[j]], mat: mainMat });
    }
    // Eminência tenar (músculo base do polegar em 3D)
    pushTubeMesh(tris, R([-6, 10, 1.5]), R([-14.8, 5.5, 3.4]), 6.8, 5.8, 7, mainMat, 0.85);
    // Placa chanfrada dourada/metálica no dorso das armaduras
    if (skin.armor) {
      const pk = [R([0, -9, 6.9]), R([8.5, -1, 6.4]), R([0, 7.5, 6.6]), R([-8.5, -1, 6.4])];
      const pkC = R([0, -1, 8.2]);
      for (let i = 0; i < 4; i++) tris.push({ pts: [pkC, pk[i], pk[(i + 1) % 4]], mat: trimMat });
    }

    // 5. Malha 3D dos 5 Dedos (3 falanges poligonais + nós articulados + garras/unhas)
    const ripples = [];
    for (let fi = 0; fi < 5; fi++) {
      const fm = FINGER_META[fi];
      const fp = state.f[fi];
      let c0 = fp[0], c1 = fp[1], c2 = fp[2], sp = fp[3], lift = fp[4];

      // Animação sequencial de dedos batendo na mesa ao aguardar turno!
      if (waitW > 0.05 && fi >= 1) {
        const slot = 4 - fi;
        const cyc = ((t * 1.45 - slot * 0.16) % 1 + 1) % 1;
        const tapLift = cyc < 0.28 ? Math.sin((cyc / 0.28) * Math.PI * 0.5)
          : cyc < 0.48 ? Math.cos(((cyc - 0.28) / 0.20) * Math.PI * 0.5) : 0;
        const amp = tapLift * waitW;
        c0 -= amp * 0.54;
        c1 -= amp * 0.24;
        lift += amp * 0.26;
        if (cyc >= 0.46 && cyc < 0.68) {
          const rk = (cyc - 0.46) / 0.22;
          const tp = proj(R([fm.bx + sp * 16, fm.by - 22, fm.bz - 8]), cx, cy, scale);
          ripples.push({ x: tp[0], y: tp[1] + 5 * scale, rk });
        }
      }

      if (fi === 1 && state.clickAmt > 0.01) {
        c0 += state.clickAmt * 0.26;
        c1 += state.clickAmt * 0.18;
      }

      let x = fm.bx, y = fm.by, z = fm.bz;
      const pts = [[x, y, z]];
      let pitch = 0;
      const curls = [c0, c1, c2];
      for (let seg = 0; seg < 3; seg++) {
        pitch += curls[seg];
        const Lseg = fm.lens[seg];
        let dx, dy, dz;
        if (fm.thumb) {
          dx = -Math.cos(sp) * Lseg * 0.72 + Math.sin(pitch) * Lseg * 0.45;
          dy = -Lseg * 0.68 * Math.cos(pitch * 0.7);
          dz = (Math.sin(pitch) * 0.7 + lift) * Lseg;
        } else {
          dx = Math.sin(sp) * Lseg;
          dy = -Math.cos(pitch) * Math.cos(sp) * Lseg;
          dz = (-Math.sin(pitch) + lift) * Lseg;
        }
        x += dx; y += dy; z += dz;
        pts.push([x, y, z]);
      }
      const rPts = pts.map(R);
      // Nó base do dedo (knuckle)
      pushJointMesh(tris, rPts[0], fm.rad[0] * 1.06, skin.armor ? trimMat : mainMat);
      for (let seg = 0; seg < 3; seg++) {
        const rA = fm.rad[seg], rB = seg < 2 ? fm.rad[seg + 1] : fm.rad[2] * 0.82;
        const segMat = Object.assign({}, mainMat, { capEnd: seg === 2 });
        pushTubeMesh(tris, rPts[seg], rPts[seg + 1], rA, rB, skin.armor ? 6 : 8, segMat, 0.9);
        if (seg < 2) pushJointMesh(tris, rPts[seg + 1], rB * 1.04, skin.armor ? trimMat : mainMat);
      }
      if (skin.creature) {
        const tipDir = norm3(sub3(rPts[3], rPts[2]));
        pushClawMesh(tris, rPts[3], tipDir, fm.rad[2], fm.thumb ? 7.5 : 9.6, clawMat);
      }
    }

    // Ondas de toque na mesa (sob a mão)
    ripples.forEach((rp) => {
      ctx.strokeStyle = `rgba(242,214,141,${((1 - rp.rk) * 0.56 * waitW).toFixed(3)})`;
      ctx.lineWidth = 1.3 * scale;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, (3 + rp.rk * 10) * scale, (1.5 + rp.rk * 5) * scale, 0, 0, Math.PI * 2);
      ctx.stroke();
    });

    // 6. Projeção, backface culling + iluminação 3D Phong por polígono + Z-sort!
    const rendered = [];
    for (let i = 0; i < tris.length; i++) {
      const tr = tris[i];
      const ps = tr.pts;
      const e1 = sub3(ps[1], ps[0]), e2 = sub3(ps[2], ps[0]);
      const n = norm3(cross3(e1, e2));
      // Backface culling suave (mantém faces viradas para a câmera z > -0.15)
      const zFace = n[2];
      if (zFace < -0.18) continue;
      const p2d = ps.map((v) => proj(v, cx, cy, scale));
      let zAvg = 0;
      for (let k = 0; k < ps.length; k++) zAvg += ps[k][2];
      zAvg /= ps.length;

      const ndotl = clamp(dot3(n, LDIR) * 0.5 + 0.5, 0, 1);
      const spec = Math.pow(clamp(dot3(n, HDIR), 0, 1), tr.mat.armor ? 14 : 6);
      const rim = Math.pow(clamp(1 - Math.abs(zFace), 0, 1), 2.2);
      const fill = shadeRgb(tr.mat.base, tr.mat.sh, tr.mat.hi, ndotl, spec, rim, tr.mat.armor);
      rendered.push({ z: zAvg, p2d, fill, armor: tr.mat.armor });
    }
    rendered.sort((a, b) => a.z - b.z);

    for (let i = 0; i < rendered.length; i++) {
      const r = rendered[i];
      ctx.beginPath();
      for (let k = 0; k < r.p2d.length; k++) {
        if (k === 0) ctx.moveTo(r.p2d[k][0], r.p2d[k][1]);
        else ctx.lineTo(r.p2d[k][0], r.p2d[k][1]);
      }
      ctx.closePath();
      ctx.fillStyle = r.fill;
      ctx.fill();
      ctx.strokeStyle = r.armor ? 'rgba(12,14,22,0.38)' : r.fill;
      ctx.lineWidth = r.armor ? 0.65 : 0.45;
      ctx.stroke();
    }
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
      waitWeight: 0, attackGlow: 0, clickAmt: 0, scale: 0.92, skinId: null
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
      renderHand3D(ctx, canvas.width, canvas.height, {
        rx: p.rot[0], ry: p.rot[1], rz: p.rot[2],
        offX: 2, offY: 6,
        f: p.f.map((a) => a.slice()),
        waitWeight: poseName === 'wait' ? 1 : 0,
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
          const wobble = poseKey === 'attack' ? Math.sin(now * 0.032) * 0.04 : 0;
          S.rx = lerp(S.rx, tgt.rot[0] + this.vy * 0.012, sp);
          S.ry = lerp(S.ry, tgt.rot[1] + this.vx * 0.015, sp);
          S.rz = lerp(S.rz, tgt.rot[2] + this.vx * 0.01 + wobble, sp);
          S.offX = lerp(S.offX, tgt.off[0], sp);
          S.offY = lerp(S.offY, tgt.off[1], sp);
          for (let i = 0; i < 5; i++) {
            for (let j = 0; j < 5; j++) S.f[i][j] = lerp(S.f[i][j], tgt.f[i][j], sp);
          }
          S.waitWeight = lerp(S.waitWeight, poseKey === 'wait' ? 1 : 0, 0.16);
          S.attackGlow = lerp(S.attackGlow, poseKey === 'attack' ? 1 : 0, 0.18);
          S.clickAmt = lerp(S.clickAmt, this.down && poseKey === 'point' ? 1 : 0, 0.35);
          S.skinId = null;
          renderHand3D(ctx, sz, sz, S, now);
        }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
