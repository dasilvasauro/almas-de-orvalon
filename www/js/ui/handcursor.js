/* Almas de Orvalon — Cursor Mão 3D Esculpida (SDF Raymarched PBR)
   Utiliza sprite sheets 3D esculpidas com sombreamento PBR (sombras suaves, AO,
   subsuperfície quente, poros/escamas/metal escovado, unhas e garras 3D reais),
   4 poses (apontar, segurar canto inferior direito da carta, aguardar turno
   tamborilando na mesa em 4 quadros com indicador dourado de ponta, atacar com aura
   vermelha suave), 3 tamanhos e 12 skins personalizáveis no Perfil. */
(function (root) {
  const G = root.G = root.G || {};
  const L = (pt, en) => ({ pt, en });

  const SKINS = G.HAND_SKINS = [
    // Humanos
    { id: 'fair', group: 'human', name: L('Pele Marfim', 'Ivory Skin') },
    { id: 'peach', group: 'human', name: L('Pele Pêssego', 'Peach Skin') },
    { id: 'tan', group: 'human', name: L('Pele Dourada', 'Golden Tan') },
    { id: 'brown', group: 'human', name: L('Pele Morena', 'Warm Brown') },
    { id: 'dark', group: 'human', name: L('Pele Ébano', 'Deep Ebony') },
    // Criaturas
    { id: 'creature_gray', group: 'creature', creature: true, name: L('Criatura Cinza', 'Ash Creature') },
    { id: 'creature_green', group: 'creature', creature: true, name: L('Criatura Verde', 'Marsh Creature') },
    { id: 'creature_blue', group: 'creature', creature: true, name: L('Criatura Azul', 'Frost Creature') },
    { id: 'creature_red', group: 'creature', creature: true, name: L('Criatura Vermelha', 'Abyss Creature') },
    // Armaduras
    { id: 'armor_steel', group: 'armor', armor: true, name: L('Armadura de Aço', 'Steel Gauntlet') },
    { id: 'armor_gold', group: 'armor', armor: true, name: L('Armadura Dourada', 'Gilded Gauntlet') },
    { id: 'armor_obsidian', group: 'armor', armor: true, name: L('Armadura Obsidiana', 'Obsidian Gauntlet') }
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

  // ---------- Cache de Sprite Sheets 3D (7 quadros de 160x160 por skin) ----------
  // Quadros: 0=point, 1=hold, 2=attack, 3=wait0, 4=wait1, 5=wait2, 6=wait3
  const FW = 160, FH = 160;
  const IMG_CACHE = {};
  let baseUrl = 'assets/cursor/';

  function getSheet(skinId, onReady) {
    const id = (skinId && SKIN_MAP[skinId]) ? skinId : 'peach';
    let entry = IMG_CACHE[id];
    if (!entry) {
      const img = new Image();
      entry = IMG_CACHE[id] = { img, loaded: false, cbs: [] };
      img.onload = () => {
        entry.loaded = true;
        const cbs = entry.cbs.splice(0);
        cbs.forEach((fn) => { try { fn(); } catch (e) {} });
      };
      img.src = baseUrl + id + '.png';
    }
    if (onReady) {
      if (entry.loaded) onReady();
      else entry.cbs.push(onReady);
    }
    return entry;
  }

  function drawSampleCard(ctx, cx, cy, scale) {
    ctx.save();
    // Carta posicionada de modo que o polegar 3D segure exatamente o CANTO INFERIOR DIREITO!
    ctx.translate(cx - 18 * scale, cy - 18 * scale);
    ctx.rotate(-0.10);
    const cw = 48 * scale, ch = 66 * scale;
    ctx.shadowColor = 'rgba(0,0,0,0.48)';
    ctx.shadowBlur = 10 * scale;
    ctx.shadowOffsetX = 3 * scale;
    ctx.shadowOffsetY = 4 * scale;
    const bg = ctx.createLinearGradient(-cw * 0.5, -ch * 0.5, cw * 0.5, ch * 0.5);
    bg.addColorStop(0, '#2a1c42');
    bg.addColorStop(0.55, '#170f28');
    bg.addColorStop(1, '#0d0718');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(-cw * 0.5, -ch * 0.5, cw, ch, 4.5 * scale);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#d9b25f';
    ctx.lineWidth = 1.5 * scale;
    ctx.stroke();

    ctx.fillStyle = '#261542';
    ctx.beginPath();
    ctx.roundRect(-cw * 0.39, -ch * 0.41, cw * 0.78, ch * 0.46, 2.2 * scale);
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,196,112,0.52)';
    ctx.lineWidth = 0.8 * scale;
    ctx.stroke();

    ctx.fillStyle = 'rgba(240,224,190,0.38)';
    ctx.fillRect(-cw * 0.36, ch * 0.14, cw * 0.72, 2.4 * scale);
    ctx.fillStyle = 'rgba(240,224,190,0.22)';
    ctx.fillRect(-cw * 0.36, ch * 0.23, cw * 0.55, 2.0 * scale);
    ctx.fillRect(-cw * 0.36, ch * 0.31, cw * 0.42, 2.0 * scale);
    ctx.restore();
  }

  function drawWaitHotspot(ctx, hx, hy, scale, t) {
    ctx.save();
    const hp = 0.88 + 0.12 * Math.sin(t * 5.0);
    const hg = ctx.createRadialGradient(hx, hy, 0.5 * scale, hx, hy, 9.5 * scale * hp);
    hg.addColorStop(0, 'rgba(255, 240, 185, 0.92)');
    hg.addColorStop(0.45, 'rgba(225, 178, 78, 0.38)');
    hg.addColorStop(1, 'rgba(225, 178, 78, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(hx, hy, 9.5 * scale * hp, 0, Math.PI * 2);
    ctx.fill();

    // Seta dourada nítida marcando a posição exata de clique durante o turno do oponente
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + 8.5 * scale, hy + 5.8 * scale);
    ctx.lineTo(hx + 4.1 * scale, hy + 6.4 * scale);
    ctx.lineTo(hx + 2.5 * scale, hy + 10.6 * scale);
    ctx.closePath();
    ctx.fillStyle = '#fff3c4';
    ctx.fill();
    ctx.strokeStyle = 'rgba(42, 24, 12, 0.88)';
    ctx.lineWidth = 1.15 * scale;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }

  // ---------- Renderizador Principal ----------
  function renderHand(ctx, W, H, state, now) {
    ctx.clearRect(0, 0, W, H);
    const skin = getSkin(state.skinId);
    const entry = getSheet(skin.id);
    if (!entry.loaded) return;

    const t = now * 0.001;
    const pose = state.pose || 'point';
    const scale = (state.scale || 1.0) * (W / 128);
    const cx = W * 0.5 + (state.offX || 0) * scale;
    const cy = H * 0.5 + (state.offY || 0) * scale;

    // 1. Aura VERMELHA suave atrás da mão na pose de ataque (SEM símbolos/anéis por cima!)
    if (pose === 'attack') {
      ctx.save();
      const pulse = 0.92 + 0.08 * Math.sin(t * 6.0);
      const rad = 54 * scale * pulse;
      const gA = ctx.createRadialGradient(cx, cy - 2 * scale, 4 * scale, cx, cy - 2 * scale, rad);
      gA.addColorStop(0.00, 'rgba(255, 58, 44, 0.50)');
      gA.addColorStop(0.38, 'rgba(220, 26, 26, 0.30)');
      gA.addColorStop(0.72, 'rgba(140, 10, 20, 0.12)');
      gA.addColorStop(1.00, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gA;
      ctx.beginPath();
      ctx.arc(cx, cy - 2 * scale, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Na prévia de segurar carta, desenha uma carta real sob o polegar no canto inferior direito!
    if (pose === 'hold' && state.showHoldCard) {
      drawSampleCard(ctx, cx, cy, scale);
    }

    // 3. Sombra sutil sob a mão em wait + ondinha dourada de toque na mesa
    if (pose === 'wait') {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(cx + 2 * scale, cy + 20 * scale, 26 * scale, 10 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 4. Seleciona o quadro exato da sprite sheet 3D
    let frameIdx = 0;
    if (pose === 'hold') frameIdx = 1;
    else if (pose === 'attack') frameIdx = 2;
    else if (pose === 'wait') {
      // Alterna suavemente pelos 4 quadros de tamborilar dedos (dedinho -> anelar -> médio -> indicador)!
      frameIdx = 3 + (Math.floor(t * 4.2) % 4);
    }

    const drawSz = 114 * scale;
    const dipY = (pose === 'point' ? (state.clickAmt || 0) * 3.5 * scale : 0);

    ctx.save();
    ctx.translate(cx, cy + dipY);
    ctx.rotate(state.tilt || 0);
    if (pose === 'attack') {
      ctx.shadowColor = 'rgba(255, 52, 38, 0.56)';
      ctx.shadowBlur = 10 * scale;
    } else if (pose === 'hold') {
      // Sombra de contato realista que o polegar projeta sobre a carta!
      ctx.shadowColor = 'rgba(0, 0, 0, 0.46)';
      ctx.shadowBlur = 7 * scale;
      ctx.shadowOffsetX = -3 * scale;
      ctx.shadowOffsetY = 3.5 * scale;
    } else {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.34)';
      ctx.shadowBlur = 5 * scale;
      ctx.shadowOffsetX = 2 * scale;
      ctx.shadowOffsetY = 3 * scale;
    }
    ctx.drawImage(entry.img, frameIdx * FW, 0, FW, FH, -drawSz * 0.5, -drawSz * 0.5, drawSz, drawSz);
    ctx.restore();

    // 5. Indicador dourado da ponta do cursor durante o modo Aguardar Turno!
    if (pose === 'wait') {
      drawWaitHotspot(ctx, cx - 22 * scale, cy - 30 * scale, scale, t);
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
    holdAnchor: null,
    state: {
      pose: 'point',
      tilt: 0,
      offX: 0, offY: 0,
      clickAmt: 0,
      scale: 0.72,
      skinId: null,
      showHoldCard: false
    },
    setAssetBase(url) { baseUrl = url; },
    triggerAttack(ms) {
      this.attackPulseUntil = performance.now() + (ms || 750);
    },
    setSkin(id) {
      if (SKIN_MAP[id]) { this.state.skinId = id; getSheet(id); }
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
      const drawNow = () => {
        renderHand(ctx, canvas.width, canvas.height, {
          pose,
          tilt: 0,
          offX: pose === 'hold' ? 10 : 0,
          offY: pose === 'hold' ? 10 : 2,
          clickAmt: 0,
          scale: 1.06,
          skinId,
          showHoldCard: pose === 'hold'
        }, fakeNow != null ? fakeNow : performance.now());
      };
      getSheet(skinId || getSkin().id, drawNow);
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
      getSheet(getSkin().id);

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
          S.tilt = lerp(S.tilt, clamp(this.vx * 0.011, -0.16, 0.16) + wobble, 0.22);
          S.clickAmt = lerp(S.clickAmt, this.down && poseKey === 'point' ? 1 : 0, 0.36);
          S.showHoldCard = false;
          S.skinId = null;

          let tx, ty;
          if (poseKey === 'hold') {
            // Ancora exatamente no canto inferior direito da carta real sendo arrastada!
            let ax = this.mx + 24 * sc, ay = this.my + 34 * sc;
            const ghost = document.querySelector('.drag-ghost');
            if (ghost) {
              const r = ghost.getBoundingClientRect();
              if (r.width > 10 && r.height > 10) {
                ax = r.right - 4;
                ay = r.bottom - 6;
              }
            } else if (this.holdAnchor) {
              ax = this.holdAnchor.x;
              ay = this.holdAnchor.y;
            }
            tx = ax - sz * 0.5;
            ty = ay - sz * 0.5;
          } else if (poseKey === 'wait') {
            // Ponta dourada exata em (-22 * sc, -30 * sc)
            tx = this.mx - (sz * 0.5 - 22 * sc);
            ty = this.my - (sz * 0.5 - 30 * sc);
          } else {
            // Ponta do indicador 3D em (-18 * sc, -42 * sc)
            tx = this.mx - (sz * 0.5 - 18 * sc);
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
