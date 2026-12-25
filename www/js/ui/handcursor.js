/* Almas de Orvalon — Cursor Mão 3D Articulada Realista
   Silhueta anatômica unificada (sem segmentos desconexos), sombreamento volumétrico 3D
   com textura orgânica (pele + unhas + dobras, escamas + garras, metal escovado + placas),
   ancoragem real no canto inferior direito da carta ao segurar, aura vermelha suave de ataque
   e 3 tamanhos + 12 skins personalizáveis no Perfil. */
(function (root) {
  const G = root.G = root.G || {};
  const L = (pt, en) => ({ pt, en });

  const SKINS = G.HAND_SKINS = [
    // Humanos
    { id: 'fair', group: 'human', name: L('Pele Marfim', 'Ivory Skin'), base: '#efd0bc', hi: '#fff2e8', sh: '#ae765e', sss: '#d97664', nail: '#f9dcd2', lunula: '#fff5ef', cuff: '#241832', cuffTrim: '#c8a14c' },
    { id: 'peach', group: 'human', name: L('Pele Pêssego', 'Peach Skin'), base: '#e2ad87', hi: '#fadcc4', sh: '#965e3e', sss: '#c86446', nail: '#f2ccb8', lunula: '#fce9de', cuff: '#241832', cuffTrim: '#c8a14c' },
    { id: 'tan', group: 'human', name: L('Pele Dourada', 'Golden Tan'), base: '#c48b5f', hi: '#e6b388', sh: '#744628', sss: '#a64d2f', nail: '#dcb294', lunula: '#f0d4be', cuff: '#241832', cuffTrim: '#c8a14c' },
    { id: 'brown', group: 'human', name: L('Pele Morena', 'Warm Brown'), base: '#8d5737', hi: '#b8805a', sh: '#4a2613', sss: '#78321b', nail: '#b48265', lunula: '#d4ac94', cuff: '#241832', cuffTrim: '#c8a14c' },
    { id: 'dark', group: 'human', name: L('Pele Ébano', 'Deep Ebony'), base: '#593522', hi: '#855940', sh: '#261209', sss: '#502113', nail: '#845843', lunula: '#a9806c', cuff: '#241832', cuffTrim: '#c8a14c' },
    // Criaturas
    { id: 'creature_gray', group: 'creature', creature: true, name: L('Criatura Cinza', 'Ash Creature'), base: '#7d8693', hi: '#bbc4d2', sh: '#343943', sss: '#494e5e', nail: '#181a22', cuff: '#1e1926', cuffTrim: '#7a8392' },
    { id: 'creature_green', group: 'creature', creature: true, name: L('Criatura Verde', 'Marsh Creature'), base: '#4f8e41', hi: '#8cd076', sh: '#1e4217', sss: '#326422', nail: '#172112', cuff: '#1b2418', cuffTrim: '#72b65a' },
    { id: 'creature_blue', group: 'creature', creature: true, name: L('Criatura Azul', 'Frost Creature'), base: '#3f7cbe', hi: '#8ecaf8', sh: '#15335a', sss: '#265892', nail: '#dff4ff', cuff: '#132034', cuffTrim: '#6dc6fd' },
    { id: 'creature_red', group: 'creature', creature: true, name: L('Criatura Vermelha', 'Abyss Creature'), base: '#ae2d23', hi: '#ec6852', sh: '#4b0d09', sss: '#881710', nail: '#1a0606', cuff: '#290f13', cuffTrim: '#e65836' },
    // Armaduras (manoplas limpas sem símbolos no dorso)
    { id: 'armor_steel', group: 'armor', armor: true, name: L('Armadura de Aço', 'Steel Gauntlet'), base: '#6c788a', hi: '#cbd7e8', sh: '#232a36', sss: '#445064', nail: '#b8c6db', cuff: '#171b23', cuffTrim: '#acbcd2' },
    { id: 'armor_gold', group: 'armor', armor: true, name: L('Armadura Dourada', 'Gilded Gauntlet'), base: '#b48428', hi: '#fae088', sh: '#492d07', sss: '#8a5c12', nail: '#f7cf5c', cuff: '#241809', cuffTrim: '#eec452' },
    { id: 'armor_obsidian', group: 'armor', armor: true, name: L('Armadura Obsidiana', 'Obsidian Gauntlet'), base: '#2f253f', hi: '#7a689e', sh: '#0c0715', sss: '#481f46', nail: '#e63956', cuff: '#110917', cuffTrim: '#e63956' }
  ];

  const SIZES = G.HAND_SIZES = [
    { id: 'sm', name: L('Pequeno', 'Small'), scale: 0.56 },
    { id: 'md', name: L('Médio', 'Medium'), scale: 0.72 },
    { id: 'lg', name: L('Grande', 'Large'), scale: 0.90 }
  ];

  const SKIN_MAP = {};
  SKINS.forEach((s) => { SKIN_MAP[s.id] = s; });
  const SIZE_MAP = {};
  SIZES.forEach((s) => { SIZE_MAP[s.id] = s; });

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

  function getSkin(id) {
    if (id && SKIN_MAP[id]) return SKIN_MAP[id];
    const saved = G.Prog && G.Prog.d && G.Prog.d.settings && G.Prog.d.settings.handSkin;
    return SKIN_MAP[saved] || SKIN_MAP.peach;
  }
  function getSize(id) {
    if (id && SIZE_MAP[id]) return SIZE_MAP[id];
    const saved = G.Prog && G.Prog.d && G.Prog.d.settings && G.Prog.d.settings.handSize;
    return SIZE_MAP[saved] || SIZE_MAP.md;
  }

  // ---------- Texturas Procedurais Cacheadas ----------
  const TEX_CACHE = {};
  function getSkinPattern(ctx, group) {
    if (TEX_CACHE[group]) return TEX_CACHE[group];
    const c = document.createElement('canvas');
    c.width = 56; c.height = 56;
    const g = c.getContext('2d');
    if (group === 'human') {
      // Micro-textura sutil da pele (poros + variação orgânica)
      for (let i = 0; i < 280; i++) {
        const x = (i * 31.3) % 56;
        const y = (i * 19.7 + Math.sin(i * 0.9) * 11 + 56) % 56;
        g.fillStyle = (i % 3) ? 'rgba(92,42,24,0.048)' : 'rgba(255,244,234,0.048)';
        g.beginPath();
        g.arc(x, y, 0.65 + (i % 3) * 0.4, 0, Math.PI * 2);
        g.fill();
      }
      g.strokeStyle = 'rgba(105,52,32,0.036)';
      g.lineWidth = 0.55;
      for (let y = 3; y < 56; y += 7) {
        g.beginPath();
        g.moveTo(0, y);
        g.quadraticCurveTo(28, y + ((y % 14) ? 1.4 : -1.4), 56, y);
        g.stroke();
      }
    } else if (group === 'creature') {
      // Escamas orgânicas de criatura
      g.strokeStyle = 'rgba(8,12,16,0.16)';
      g.lineWidth = 0.85;
      for (let row = 0; row < 11; row++) {
        for (let col = 0; col < 10; col++) {
          const x = col * 7.5 + (row % 2) * 3.75;
          const y = row * 5.8;
          g.fillStyle = ((row + col) % 3 === 0) ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.055)';
          g.beginPath();
          g.arc(x, y, 4.8, 0.14 * Math.PI, 0.86 * Math.PI);
          g.fill();
          g.stroke();
        }
      }
    } else {
      // Metal escovado fino (sem padrão pesado)
      for (let y = 0; y < 56; y += 1.6) {
        g.strokeStyle = (y % 3.2 < 1.6) ? 'rgba(255,255,255,0.065)' : 'rgba(6,8,14,0.08)';
        g.lineWidth = 0.65;
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(56, y + 4);
        g.stroke();
      }
    }
    const pat = ctx.createPattern(c, 'repeat');
    TEX_CACHE[group] = pat;
    return pat;
  }

  // ---------- Helpers de Pintura Anatômica Unificada ----------
  function makeSkinGrad(ctx, x0, y0, x1, y1, skin) {
    const baseRgb = hexToRgb(skin.base);
    const hiRgb = hexToRgb(skin.hi);
    const shRgb = hexToRgb(skin.sh);
    const sssRgb = hexToRgb(skin.sss);
    const isArmor = !!skin.armor;
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0.00, rgbStr(mixRgb(baseRgb, hiRgb, isArmor ? 0.82 : 0.45)));
    g.addColorStop(0.28, rgbStr(mixRgb(baseRgb, hiRgb, isArmor ? 0.25 : 0.12)));
    g.addColorStop(0.62, rgbStr(isArmor ? mixRgb(baseRgb, shRgb, 0.40) : mixRgb(baseRgb, sssRgb, 0.26)));
    g.addColorStop(0.90, rgbStr(mixRgb(baseRgb, shRgb, isArmor ? 0.86 : 0.72)));
    g.addColorStop(1.00, rgbStr(mixRgb(shRgb, hiRgb, isArmor ? 0.48 : 0.22)));
    return g;
  }

  function fillTexturedShape(ctx, skin, grad, outlineAlpha) {
    const shRgb = hexToRgb(skin.sh);
    const pat = getSkinPattern(ctx, skin.group);
    ctx.fillStyle = grad;
    ctx.fill();
    if (pat) {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = pat;
      ctx.fill();
      ctx.restore();
    }
    if (outlineAlpha > 0) {
      ctx.strokeStyle = skin.armor ? `rgba(10,12,20,${(outlineAlpha * 1.35).toFixed(2)})` : rgbStr(shRgb, outlineAlpha);
      ctx.lineWidth = skin.armor ? 1.15 : 0.95;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  function drawNail(ctx, x, y, w, h, ang, skin) {
    const shRgb = hexToRgb(skin.sh);
    if (skin.group === 'human') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      // Leito ungueal suave
      ctx.fillStyle = rgbStr(shRgb, 0.26);
      ctx.beginPath();
      ctx.roundRect(-w * 0.56, -h * 0.50, w * 1.12, h * 1.04, w * 0.46);
      ctx.fill();
      // Lâmina da unha
      const ng = ctx.createLinearGradient(0, h * 0.5, 0, -h * 0.5);
      ng.addColorStop(0, skin.lunula || '#fff5ef');
      ng.addColorStop(0.32, skin.nail);
      ng.addColorStop(1, rgbStr(mixRgb(hexToRgb(skin.nail), shRgb, 0.16)));
      ctx.fillStyle = ng;
      ctx.beginPath();
      ctx.roundRect(-w * 0.5, -h * 0.52, w, h, [w * 0.48, w * 0.48, w * 0.34, w * 0.34]);
      ctx.fill();
      // Lúnula
      ctx.fillStyle = 'rgba(255,252,248,0.52)';
      ctx.beginPath();
      ctx.arc(0, h * 0.34, w * 0.30, Math.PI, Math.PI * 2);
      ctx.fill();
      // Brilho especular
      ctx.fillStyle = 'rgba(255,255,255,0.48)';
      ctx.beginPath();
      ctx.ellipse(-w * 0.15, -h * 0.08, w * 0.14, h * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (skin.creature) {
      // Garra curva orgânica emergindo da ponta do dedo
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      const cg = ctx.createLinearGradient(-w * 0.5, h * 0.3, w * 0.5, -h * 1.7);
      cg.addColorStop(0, skin.sh);
      cg.addColorStop(0.45, skin.nail);
      cg.addColorStop(1, '#ffffff');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(-w * 0.52, h * 0.28);
      ctx.quadraticCurveTo(-w * 0.44, -h * 0.85, w * 0.12, -h * 1.65);
      ctx.quadraticCurveTo(w * 0.46, -h * 0.62, w * 0.52, h * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.42)';
      ctx.lineWidth = 0.7;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawCrease(ctx, x0, y0, cx, cy, x1, y1, skin, alpha) {
    const shRgb = hexToRgb(skin.sh);
    ctx.save();
    ctx.strokeStyle = skin.armor ? `rgba(12,14,22,${(alpha * 1.5).toFixed(2)})` : rgbStr(shRgb, alpha);
    ctx.lineWidth = skin.armor ? 1.05 : 0.85;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();
    ctx.restore();
  }

  function drawCuff(ctx, x, y, w, h, ang, skin) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    // Manga / base da manopla
    const cg = ctx.createLinearGradient(-w * 0.5, 0, w * 0.5, 0);
    cg.addColorStop(0.0, skin.cuffTrim);
    cg.addColorStop(0.18, skin.cuff);
    cg.addColorStop(0.76, '#0b0713');
    cg.addColorStop(1.0, skin.cuff);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(-w * 0.46, 0);
    ctx.lineTo(w * 0.46, 0);
    ctx.lineTo(w * 0.54, h);
    ctx.quadraticCurveTo(0, h + 4.5, -w * 0.54, h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 1.0;
    ctx.stroke();

    // Friso metálico elegante no punho
    const tg = ctx.createLinearGradient(-w * 0.5, 0, w * 0.5, 0);
    tg.addColorStop(0.0, '#fff3cc');
    tg.addColorStop(0.32, skin.cuffTrim);
    tg.addColorStop(0.80, skin.sh);
    tg.addColorStop(1.0, skin.cuffTrim);
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.roundRect(-w * 0.48, -3.5, w * 0.96, 5.8, 1.8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.restore();
  }

  // ---------- POSE 1: APONTAR (Silhueta Anatômica Unificada!) ----------
  function drawPointHand(ctx, skin, clickAmt) {
    const shRgb = hexToRgb(skin.sh);
    const hiRgb = hexToRgb(skin.hi);
    const dip = clickAmt * 3.2;

    // 1. Punho (atrás da base da palma)
    drawCuff(ctx, 5, 29, 27, 17, -0.14, skin);

    // 2. SILHUETA UNIFICADA: Pulso -> Eminência tenar + Polegar -> Membrana -> Indicador -> Dorso da palma -> Lado hipotenar!
    // (TUDO numa única forma contínua — ZERO osso do dedão sobreposto, ZERO corte entre dedo e palma!)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-8.5, 28);                                  // base esquerda do pulso
    ctx.bezierCurveTo(-15.5, 22, -21.5, 13, -24.5, 4.5);   // curva suave da eminência tenar
    ctx.bezierCurveTo(-27.2, -2.5, -24.8, -8.5, -20.0, -7.2); // ponta natural do polegar repousando ao lado
    ctx.bezierCurveTo(-16.6, -6.2, -14.8, -1.5, -13.0, -3.5); // membrana orgânica polegar-indicador (purlicue)
    ctx.bezierCurveTo(-12.2, -12, -14.2, -25, -15.6 + dip * 0.4, -40.5 + dip); // borda esquerda do indicador
    ctx.bezierCurveTo(-16.0 + dip * 0.4, -45.8 + dip, -9.2 + dip * 0.4, -46.8 + dip, -8.2 + dip * 0.4, -41.2 + dip); // ponta arredondada do indicador
    ctx.bezierCurveTo(-6.2, -27, -4.4, -17, -2.8, -12.5);  // borda direita do indicador descendo para a palma
    ctx.bezierCurveTo(4.0, -14.8, 12.8, -13.2, 18.2, -8.4); // arco dos nós (médio, anelar, dedinho)
    ctx.bezierCurveTo(22.5, -4.4, 23.0, 6.2, 20.4, 15.8);  // lateral direita da palma (hipotenar)
    ctx.bezierCurveTo(18.8, 21.8, 15.8, 25.5, 13.8, 27.5); // base direita do pulso
    ctx.closePath();

    const grad = makeSkinGrad(ctx, -26, -24, 24, 18, skin);
    fillTexturedShape(ctx, skin, grad, 0.45);

    // Detalhes anatômicos internos (clipados dentro da silhueta unificada — perfeitamente integrados!)
    ctx.save();
    ctx.clip();

    // Sombra suave de profundidade no lado direito e sob os dedos dobrados
    const shadeG = ctx.createRadialGradient(8, -4, 3, 12, 2, 26);
    shadeG.addColorStop(0, rgbStr(shRgb, 0.24));
    shadeG.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shadeG;
    ctx.fillRect(-32, -52, 64, 86);

    // Luz suave no dorso da mão e ao longo do indicador
    const hiG = ctx.createLinearGradient(-16, -42, 4, 12);
    hiG.addColorStop(0, rgbStr(hiRgb, skin.armor ? 0.42 : 0.26));
    hiG.addColorStop(0.5, rgbStr(hiRgb, 0.08));
    hiG.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hiG;
    ctx.fillRect(-30, -50, 56, 80);

    // Dobra orgânica suave da base do polegar (apenas um vinco delicado, nunca um osso cortado!)
    drawCrease(ctx, -12.5, -2.0, -10.0, 6.5, -13.5, 14.5, skin, 0.24);

    // Dobras finas nas articulações do indicador
    drawCrease(ctx, -14.2 + dip * 0.2, -26.5 + dip * 0.5, -11.4 + dip * 0.2, -25.6 + dip * 0.5, -7.8 + dip * 0.2, -26.8 + dip * 0.5, skin, 0.28);
    drawCrease(ctx, -13.4 + dip * 0.1, -16.5 + dip * 0.2, -10.2 + dip * 0.1, -15.5 + dip * 0.2, -6.4 + dip * 0.1, -16.8 + dip * 0.2, skin, 0.24);

    if (skin.group === 'human') {
      // Tendões dorsais sutis indo do pulso até os nós
      ctx.strokeStyle = rgbStr(shRgb, 0.12);
      ctx.lineWidth = 1.4;
      [[0, 22, -8, -11], [4, 22, 1, -11], [8, 22, 9, -9]].forEach(([x0, y0, x1, y1]) => {
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      });
    } else if (skin.armor) {
      // Linhas limpas de placas articuladas da manopla (SEM símbolo!)
      drawCrease(ctx, -10, 4, 4, 1, 19, 6, skin, 0.55);
      drawCrease(ctx, -8, 15, 5, 13, 17, 17, skin, 0.50);
    }
    ctx.restore();

    // 3. Três dedos dobrados anatomicamente juntos (médio, anelar, dedinho) formando um bloco coeso!
    // Desenhados de trás para frente com sombreamento natural e sem espaçamento estranho
    const curled = [
      // dedinho (menor, bem encostado ao anelar!)
      { x: 16.5, y: -3.2, rx: 4.5, ry: 7.4, rot: 0.16 },
      // anelar
      { x: 10.6, y: -6.2, rx: 5.0, ry: 8.8, rot: 0.08 },
      // médio (mais próximo do indicador)
      { x: 3.4, y: -7.8, rx: 5.4, ry: 9.6, rot: -0.02 }
    ];
    for (let i = 0; i < curled.length; i++) {
      const f = curled[i];
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.beginPath();
      ctx.roundRect(-f.rx, -f.ry, f.rx * 2, f.ry * 2, f.rx * 0.92);
      const fg = makeSkinGrad(ctx, -f.rx, -f.ry * 0.8, f.rx, f.ry * 0.9, skin);
      fillTexturedShape(ctx, skin, fg, 0.38);
      // Dobra sutil do nó dobrado
      drawCrease(ctx, -f.rx * 0.65, -f.ry * 0.15, 0, -f.ry * 0.02, f.rx * 0.65, -f.ry * 0.15, skin, 0.24);
      // Relevo de luz no topo do nó
      ctx.fillStyle = rgbStr(hiRgb, skin.armor ? 0.42 : 0.24);
      ctx.beginPath();
      ctx.ellipse(-f.rx * 0.18, -f.ry * 0.52, f.rx * 0.45, f.ry * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 4. Unha realista (ou garra) na ponta do indicador e ponta visível do polegar!
    drawNail(ctx, -12.0 + dip * 0.4, -40.8 + dip, 4.4, 5.8, -0.14, skin);
    drawNail(ctx, -22.2, -5.2, 4.0, 5.0, -0.62, skin);

    ctx.restore();
  }

  // ---------- POSE 2: SEGURAR CARTA (Canto Inferior Direito da Carta Real!) ----------
  function drawHoldHand(ctx, skin, showSampleCard) {
    const shRgb = hexToRgb(skin.sh);
    const hiRgb = hexToRgb(skin.hi);

    // 1. Se for na prévia do Perfil, mostra uma carta real à esquerda/acima para ilustrar a pegada no canto inferior direito!
    // No jogo real (showSampleCard = false), NÃO desenha carta falsa — a mão segura a PRÓPRIA carta do jogo no canto inferior direito!
    if (showSampleCard) {
      ctx.save();
      // Pontinhas sutis dos dedos de apoio atrás do canto direito da carta
      ctx.fillStyle = rgbStr(mixRgb(hexToRgb(skin.base), shRgb, 0.45));
      ctx.beginPath();
      ctx.ellipse(9, -18, 4.2, 5.2, 0.2, 0, Math.PI * 2);
      ctx.ellipse(10.5, -8, 4.0, 5.0, 0.2, 0, Math.PI * 2);
      ctx.fill();

      // Carta de Orvalon posicionada de forma que a mão segure exatamente o CANTO INFERIOR DIREITO!
      ctx.translate(-14, -14);
      ctx.rotate(-0.10);
      const cw = 40, ch = 56;
      ctx.shadowColor = 'rgba(0,0,0,0.48)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetX = 3;
      ctx.shadowOffsetY = 4;
      const bg = ctx.createLinearGradient(-cw * 0.5, -ch * 0.5, cw * 0.5, ch * 0.5);
      bg.addColorStop(0, '#2a1c42');
      bg.addColorStop(0.55, '#170f28');
      bg.addColorStop(1, '#0d0718');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(-cw * 0.5, -ch * 0.5, cw, ch, 4);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#d9b25f';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Moldura interna da carta
      ctx.fillStyle = '#261542';
      ctx.beginPath();
      ctx.roundRect(-cw * 0.39, -ch * 0.41, cw * 0.78, ch * 0.46, 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(232,196,112,0.5)';
      ctx.lineWidth = 0.75;
      ctx.stroke();
      // Linhas de texto na parte inferior
      ctx.fillStyle = 'rgba(240,224,190,0.38)';
      ctx.fillRect(-cw * 0.36, ch * 0.14, cw * 0.72, 2.2);
      ctx.fillStyle = 'rgba(240,224,190,0.22)';
      ctx.fillRect(-cw * 0.36, ch * 0.23, cw * 0.55, 1.8);
      ctx.fillRect(-cw * 0.36, ch * 0.31, cw * 0.42, 1.8);
      ctx.restore();
    }

    // 2. Punho vindo de baixo-direita (como a mão real segurando o canto inferior direito da carta!)
    drawCuff(ctx, 18, 27, 24, 15, -0.34, skin);

    // 3. Sombra suave de contato que o polegar projeta NA FRENTE da carta!
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.44)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetX = -3;
    ctx.shadowOffsetY = 3.5;

    // 4. SILHUETA UNIFICADA DA PEGADA NO CANTO INFERIOR DIREITO:
    // O polegar + eminência tenar abraçam a frente do canto inferior direito da carta como uma peça orgânica única,
    // enquanto o restante da mão (palma e 4 dedos) permanece oculto atrás da carta!
    ctx.beginPath();
    ctx.moveTo(4.5, 29);                                   // base inferior conectada ao punho
    ctx.bezierCurveTo(-1.5, 22, -7.5, 14.5, -13.2, 8.2);   // borda inferior do polegar apoiando sobre a carta
    ctx.bezierCurveTo(-17.8, 3.2, -13.2, -3.5, -7.4, -0.2); // ponta arredondada do polegar sobre a frente da carta
    ctx.bezierCurveTo(-1.2, 3.2, 4.5, 6.2, 9.8, 7.6);      // borda superior do polegar curvando para a lateral da carta
    ctx.bezierCurveTo(15.0, 9.0, 19.6, 13.5, 22.8, 20.8);  // curva lateral da mão envolvendo a borda direita da carta
    ctx.bezierCurveTo(24.0, 23.6, 23.8, 25.5, 23.0, 26.8); // entrada limpa no punho
    ctx.closePath();

    const grad = makeSkinGrad(ctx, -14, -2, 22, 24, skin);
    fillTexturedShape(ctx, skin, grad, 0.45);
    ctx.shadowColor = 'transparent';

    // Detalhes anatômicos suaves do polegar (dobra da falange + brilho natural)
    ctx.save();
    ctx.clip();
    drawCrease(ctx, -5.2, 1.2, -5.8, 5.5, -7.8, 9.8, skin, 0.28);
    drawCrease(ctx, 4.2, 7.5, 3.0, 13.2, 0.8, 18.2, skin, 0.20);
    const hiG = ctx.createRadialGradient(-4, 4, 1, -2, 6, 16);
    hiG.addColorStop(0, rgbStr(hiRgb, skin.armor ? 0.38 : 0.22));
    hiG.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hiG;
    ctx.fillRect(-22, -10, 50, 46);
    ctx.restore();

    // Unha realista do polegar (ou garra) pressionando a frente da carta!
    drawNail(ctx, -11.4, 3.4, 4.8, 6.4, -0.92, skin);
    ctx.restore();
  }

  // ---------- POSE 3: AGUARDAR TURNO (Dedos batendo na mesa sequencialmente!) ----------
  function drawWaitHand(ctx, skin, t) {
    const shRgb = hexToRgb(skin.sh);
    const hiRgb = hexToRgb(skin.hi);

    // Indicador preciso da ponta do cursor (hotspot exato em (-14, -24) para facilitar cliques enquanto aguarda o turno!)
    ctx.save();
    const hx = -14, hy = -24;
    const hp = 0.85 + 0.15 * Math.sin(t * 5.0);
    const hg = ctx.createRadialGradient(hx, hy, 0.5, hx, hy, 8.5 * hp);
    hg.addColorStop(0, 'rgba(255, 240, 185, 0.92)');
    hg.addColorStop(0.45, 'rgba(225, 178, 78, 0.40)');
    hg.addColorStop(1, 'rgba(225, 178, 78, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(hx, hy, 8.5 * hp, 0, Math.PI * 2);
    ctx.fill();
    // Ponta nítida estilo cursor dourado de Orvalon apontando exatamente para o ponto de clique
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + 7.5, hy + 5.2);
    ctx.lineTo(hx + 3.6, hy + 5.8);
    ctx.lineTo(hx + 2.2, hy + 9.4);
    ctx.closePath();
    ctx.fillStyle = '#fff3c4';
    ctx.fill();
    ctx.strokeStyle = 'rgba(42, 24, 12, 0.85)';
    ctx.lineWidth = 1.05;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();

    // Sombra macia da mão repousada sobre a mesa
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(2, 19, 28, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Calcula o levantamento sequencial de cada dedo (dedinho -> anelar -> médio -> indicador)
    const lifts = [0, 0, 0, 0];
    const ripples = [];
    const tipX = [-12.5, -2.5, 7.5, 16.0];
    for (let i = 0; i < 4; i++) {
      const slot = 3 - i;
      const cyc = ((t * 1.45 - slot * 0.16) % 1 + 1) % 1;
      const l = cyc < 0.28 ? Math.sin((cyc / 0.28) * Math.PI * 0.5)
        : cyc < 0.48 ? Math.cos(((cyc - 0.28) / 0.20) * Math.PI * 0.5) : 0;
      lifts[i] = l;
      if (cyc >= 0.46 && cyc < 0.68) {
        ripples.push({ x: tipX[i], y: 12 + (i === 3 ? 2 : 0), rk: (cyc - 0.46) / 0.22 });
      }
    }

    // Ondinhas douradas sutis quando cada dedo toca a mesa
    ripples.forEach((rp) => {
      ctx.strokeStyle = `rgba(242,214,141,${((1 - rp.rk) * 0.52).toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, 3 + rp.rk * 9, 1.5 + rp.rk * 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    });

    // 1. Punho repousado atrás
    drawCuff(ctx, 1, 25, 29, 14, 0, skin);

    // 2. Silhueta unificada da palma arqueada + polegar repousado à esquerda
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-13.5, 22);
    ctx.bezierCurveTo(-22.5, 18, -28.0, 9.5, -24.5, 3.0); // polegar descansando na mesa à esquerda
    ctx.bezierCurveTo(-22.0, -1.5, -17.5, 0.5, -15.5, 3.2);
    ctx.bezierCurveTo(-14.8, -5.5, -9.0, -11.5, 0.5, -12.0); // dorso arqueado
    ctx.bezierCurveTo(10.5, -12.4, 18.0, -6.5, 19.5, 3.5);
    ctx.bezierCurveTo(21.0, 12.0, 17.5, 19.5, 14.5, 22.0);
    ctx.closePath();
    const pg = makeSkinGrad(ctx, -24, -14, 22, 22, skin);
    fillTexturedShape(ctx, skin, pg, 0.42);
    drawNail(ctx, -23.2, 5.8, 3.8, 4.6, -0.82, skin);
    ctx.restore();

    // 3. Os 4 dedos arqueados tocando a mesa (cada um com elevação suave e sombra própria!)
    const fSpecs = [
      { bx: -11.2, by: -5.2, tx: -13.5, ty: 10.5, w: 4.3, lift: lifts[0] }, // indicador
      { bx: -3.0, by: -6.8, tx: -3.2, ty: 12.2, w: 4.5, lift: lifts[1] },   // médio
      { bx: 5.5, by: -5.6, tx: 6.8, ty: 11.4, w: 4.2, lift: lifts[2] },     // anelar
      { bx: 13.0, by: -2.8, tx: 15.2, ty: 9.2, w: 3.6, lift: lifts[3] }     // dedinho
    ];
    for (let i = 0; i < fSpecs.length; i++) {
      const f = fSpecs[i];
      const ty = f.ty - f.lift * 12.5;
      const archY = lerp(f.by, ty, 0.42) - 5.5 - f.lift * 5.0;
      const archX = lerp(f.bx, f.tx, 0.5);
      // Sombra do dedo na mesa
      ctx.fillStyle = `rgba(0,0,0,${(0.24 * (1 - f.lift * 0.6)).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(f.tx, f.ty + 2, f.w * (1.1 + f.lift * 0.3), f.w * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();

      // Dedo contínuo arqueado (sem quebras entre falanges!)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(f.bx - f.w, f.by);
      ctx.quadraticCurveTo(archX - f.w * 0.92, archY, f.tx - f.w * 0.78, ty);
      ctx.arc(f.tx, ty, f.w * 0.78, Math.PI, 0, true);
      ctx.quadraticCurveTo(archX + f.w * 0.92, archY, f.bx + f.w, f.by);
      ctx.closePath();
      const fg = makeSkinGrad(ctx, f.bx - f.w, archY, f.tx + f.w, ty, skin);
      fillTexturedShape(ctx, skin, fg, 0.38);
      drawCrease(ctx, archX - f.w * 0.6, archY + 3, archX, archY + 4.2, archX + f.w * 0.6, archY + 3, skin, 0.24);
      // Unha na ponta do dedo
      drawNail(ctx, f.tx, ty - 1.2, f.w * 1.02, f.w * 1.22, Math.PI, skin);
      ctx.restore();
    }
  }

  // ---------- POSE 4: ATACAR / UTILIZAR CARTA (Aura VERMELHA suave, SEM símbolos!) ----------
  function drawAttackHand(ctx, skin, t) {
    const shRgb = hexToRgb(skin.sh);
    const hiRgb = hexToRgb(skin.hi);
    const pulse = 0.92 + 0.08 * Math.sin(t * 6.0);

    // 1. Aura VERMELHA suave e atmosférica APENAS atrás da mão (sem anéis, sem pontos, sem símbolos!)
    ctx.save();
    const rad = 52 * pulse;
    const gA = ctx.createRadialGradient(0, -4, 4, 0, -4, rad);
    gA.addColorStop(0.00, 'rgba(255, 62, 48, 0.46)');
    gA.addColorStop(0.38, 'rgba(220, 28, 28, 0.28)');
    gA.addColorStop(0.72, 'rgba(145, 10, 20, 0.12)');
    gA.addColorStop(1.00, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gA;
    ctx.beginPath();
    ctx.arc(0, -4, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Rim-light vermelho suave na silhueta da mão
    ctx.save();
    ctx.shadowColor = 'rgba(255, 58, 44, 0.56)';
    ctx.shadowBlur = 11;

    // 2. Punho
    drawCuff(ctx, 2, 28, 27, 16, -0.08, skin);

    // 3. Silhueta unificada tensa (mão em garra/canalização pronta para golpear!)
    ctx.beginPath();
    ctx.moveTo(-10.5, 26);
    ctx.bezierCurveTo(-18.5, 19, -24.5, 10.5, -26.5, 0.5);   // polegar tenso aberto à esquerda
    ctx.bezierCurveTo(-27.8, -5.5, -22.2, -9.8, -18.2, -5.2);
    ctx.bezierCurveTo(-15.5, -2.0, -14.2, 2.5, -13.0, -3.0);  // membrana orgânica
    ctx.bezierCurveTo(-12.5, -12.0, -7.2, -16.5, 1.5, -16.8); // dorso tenso
    ctx.bezierCurveTo(11.5, -17.0, 19.5, -10.5, 20.5, 2.0);
    ctx.bezierCurveTo(21.5, 12.5, 17.5, 21.5, 14.0, 26.0);
    ctx.closePath();
    const pg = makeSkinGrad(ctx, -26, -18, 22, 22, skin);
    fillTexturedShape(ctx, skin, pg, 0.45);
    ctx.shadowColor = 'transparent';

    ctx.save();
    ctx.clip();
    // Tendões tensionados no dorso
    if (skin.group === 'human') {
      ctx.strokeStyle = rgbStr(shRgb, 0.16);
      ctx.lineWidth = 1.5;
      [[-2, 22, -10, -13], [2, 22, -1, -15], [6, 22, 8, -13], [10, 22, 15, -9]].forEach(([x0, y0, x1, y1]) => {
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      });
    } else if (skin.armor) {
      // Placas limpas da manopla (SEM símbolo/losango!)
      drawCrease(ctx, -11, 4, 3, 1, 18, 5, skin, 0.55);
      drawCrease(ctx, -9, 15, 4, 13, 16, 16, skin, 0.50);
    }
    ctx.restore();

    drawNail(ctx, -23.6, -4.4, 4.2, 5.2, -0.58, skin);

    // 4. Quatro dedos curvados em pose ofensiva/garra (tensão + unhas/garras apontando para o alvo)
    const atkF = [
      { bx: -11.5, by: -10.5, tx: -16.8, ty: -28.0, w: 4.2, rot: -0.22 },
      { bx: -3.2, by: -12.8, tx: -4.2, ty: -32.2, w: 4.4, rot: -0.04 },
      { bx: 5.5, by: -11.8, tx: 7.4, ty: -29.6, w: 4.1, rot: 0.12 },
      { bx: 13.0, by: -8.2, tx: 16.5, ty: -22.5, w: 3.5, rot: 0.24 }
    ];
    for (let i = 0; i < atkF.length; i++) {
      const f = atkF[i];
      const mx = lerp(f.bx, f.tx, 0.54) + (i - 1.5) * 1.0;
      const my = lerp(f.by, f.ty, 0.54) - 2.2;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(f.bx - f.w, f.by + 2);
      ctx.quadraticCurveTo(mx - f.w * 0.9, my, f.tx - f.w * 0.72, f.ty);
      ctx.arc(f.tx, f.ty, f.w * 0.72, Math.PI, 0, false);
      ctx.quadraticCurveTo(mx + f.w * 0.9, my, f.bx + f.w, f.by + 2);
      ctx.closePath();
      const fg = makeSkinGrad(ctx, f.bx - f.w, f.ty, f.bx + f.w, f.by, skin);
      fillTexturedShape(ctx, skin, fg, 0.42);
      drawCrease(ctx, mx - f.w * 0.62, my, mx, my + 1.4, mx + f.w * 0.62, my, skin, 0.26);
      drawNail(ctx, f.tx, f.ty + 1.0, f.w * 0.96, f.w * 1.25, f.rot, skin);
      ctx.restore();
    }
    ctx.restore();
  }

  // ---------- Renderizador Unificado ----------
  function renderHand(ctx, W, H, state, now) {
    ctx.clearRect(0, 0, W, H);
    const skin = getSkin(state.skinId);
    const t = now * 0.001;
    const scale = (state.scale || 1.0) * (W / 128);
    const cx = W * 0.5 + (state.offX || 0) * scale;
    const cy = H * 0.5 + (state.offY || 0) * scale;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(state.tilt || 0);
    ctx.scale(scale, scale);

    const pose = state.pose || 'point';
    if (pose === 'hold') {
      drawHoldHand(ctx, skin, !!state.showHoldCard);
    } else if (pose === 'wait') {
      drawWaitHand(ctx, skin, t);
    } else if (pose === 'attack') {
      drawAttackHand(ctx, skin, t);
    } else {
      drawPointHand(ctx, skin, state.clickAmt || 0);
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
    holdAnchor: null, // { x, y } canto inferior direito da carta 3D sendo arrastada!
    state: {
      pose: 'point',
      tilt: 0,
      offX: 0, offY: 0,
      clickAmt: 0,
      scale: 0.72,
      skinId: null,
      showHoldCard: false
    },
    triggerAttack(ms) {
      this.attackPulseUntil = performance.now() + (ms || 750);
    },
    setSkin(id) {
      if (SKIN_MAP[id]) this.state.skinId = id;
    },
    setSize(id) {
      if (SIZE_MAP[id]) this.state.scale = SIZE_MAP[id].scale;
    },
    setHoldAnchor(x, y) {
      this.holdAnchor = (x != null && y != null) ? { x, y } : null;
    },
    renderPreview(canvas, skinId, poseName, fakeNow) {
      const ctx = canvas.getContext('2d');
      const pose = poseName || 'point';
      renderHand(ctx, canvas.width, canvas.height, {
        pose,
        tilt: 0,
        offX: pose === 'hold' ? 6 : 0,
        offY: pose === 'point' ? 4 : pose === 'hold' ? 4 : 2,
        clickAmt: 0,
        scale: 1.08,
        skinId,
        showHoldCard: pose === 'hold'
      }, fakeNow != null ? fakeNow : performance.now());
    },
    detectPose() {
      const b = document.body;
      const now = performance.now();
      if (now < this.attackPulseUntil || b.classList.contains('cur-attack') || b.classList.contains('cur-target')) return 'attack';
      if (b.classList.contains('cur-hold') || document.querySelector('.dragging, .drag-ghost')) return 'hold';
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

      const sz = 128;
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
        this.vx = clamp((e.clientX - lastX) * 0.32, -16, 16);
        this.vy = clamp((e.clientY - lastY) * 0.32, -16, 16);
        lastX = this.mx = e.clientX;
        lastY = this.my = e.clientY;
        if (!this.visible) { this.visible = true; cv.style.opacity = '1'; }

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

      window.addEventListener('pointerup', () => {
        this.down = false;
        this.holdAnchor = null;
      }, { passive: true });
      document.addEventListener('mouseleave', () => { this.visible = false; cv.style.opacity = '0'; });

      const loop = (now) => {
        if (this.visible) {
          const poseKey = this.detectPose();
          const S = this.state;
          const sc = getSize().scale;
          S.scale = lerp(S.scale, sc, 0.25);
          S.pose = poseKey;
          this.vx *= 0.80; this.vy *= 0.80;
          const wobble = poseKey === 'attack' ? Math.sin(now * 0.028) * 0.03 : 0;
          S.tilt = lerp(S.tilt, clamp(this.vx * 0.012, -0.18, 0.18) + wobble, 0.22);
          S.clickAmt = lerp(S.clickAmt, this.down && poseKey === 'point' ? 1 : 0, 0.36);
          S.showHoldCard = false;
          S.skinId = null;

          // Posicionamento preciso do cursor!
          // - Em 'point': ponta do indicador exatamente no hotspot (this.mx, this.my)!
          // - Em 'hold': transporta a mão para o CANTO INFERIOR DIREITO da carta real sendo segurada!
          let tx, ty;
          if (poseKey === 'hold') {
            let ax = this.mx + 26 * sc, ay = this.my + 36 * sc;
            // 2D: usa a posição real do canto inferior direito do .drag-ghost!
            const ghost = document.querySelector('.drag-ghost');
            if (ghost) {
              const r = ghost.getBoundingClientRect();
              if (r.width > 10 && r.height > 10) {
                ax = r.right - 6;
                ay = r.bottom - 10;
              }
            } else if (this.holdAnchor) {
              // 3D: usa a projeção em tela do canto inferior direito da carta 3D!
              ax = this.holdAnchor.x;
              ay = this.holdAnchor.y;
            }
            tx = ax - sz * 0.5;
            ty = ay - sz * 0.5;
          } else if (poseKey === 'wait') {
            // Alinha o ponto de clique exatamente na ponta do indicador dourado (-14 * sc, -24 * sc)
            tx = this.mx - (sz * 0.5 - 14 * sc);
            ty = this.my - (sz * 0.5 - 24 * sc);
          } else {
            // Ponta do indicador fica em (-12 * sc, -42 * sc) relativo ao centro do canvas
            tx = this.mx - (sz * 0.5 - 12 * sc);
            ty = this.my - (sz * 0.5 - 42 * sc);
          }
          cv.style.transform = `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0)`;
          renderHand(ctx, sz, sz, S, now);
        }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
