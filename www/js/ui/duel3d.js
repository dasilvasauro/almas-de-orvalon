/* Almas de Orvalon — Tabuleiro 3D Desktop (WebGL / Three.js)
   Substitui integralmente o tabuleiro 2D na versão Desktop: cartas 3D com espessura,
   baralhos/descartes/almas empilhados, câmera inclinada legível com vinheta atmosférica,
   voo e virada 3D de cartas, moeda metálica 3D, VFX 3D texturizados e pulverização 3D no nocaute. */
(function (root) {
  const G = root.G;
  const el = G.el;
  const t = (k, p) => G.t(k, p);
  const CC = { poison: '#39ff14', burn: '#ff5a1f', trance: '#7c9bff', stun: '#ffe033', madness: '#d946ef' };
  const AFF_DARK = { ign: '#691b0a', sac: '#6e4b0e', occ: '#3b1463', ene: '#11356e', pri: '#184a16', neu: '#323945' };
  const AFF_PARCH = { ign: '#f5ded0', sac: '#f7ecc9', occ: '#eadcf7', ene: '#dceafb', pri: '#dff2da', neu: '#e8ebef' };
  const D = G.Duel = {};
  const HEAT_QUADS = [
    'M20 20 L20 4.6 A15.4 15.4 0 0 1 35.4 20 Z',
    'M20 20 L35.4 20 A15.4 15.4 0 0 1 20 35.4 Z',
    'M20 20 L20 35.4 A15.4 15.4 0 0 1 4.6 20 Z',
    'M20 20 L4.6 20 A15.4 15.4 0 0 1 20 4.6 Z'
  ];
  function heatClockEl(heat, maxH, extraCls) {
    const m = Math.max(1, maxH || 4);
    const h = Math.max(0, Math.min(m, heat || 0));
    const crit = h >= m - 1, hot = h > 0;
    const fill = crit ? '#ff2a1f' : '#d91c1c';
    const rim = crit ? '#ff5e40' : (hot ? '#e88b48' : '#c9a24e');
    const ang = (h / m) * 360;
    let wedges = '';
    for (let i = 0; i < 4; i++) {
      const filled = h >= ((i + 1) * m) / 4;
      wedges += `<path d="${HEAT_QUADS[i]}" fill="${filled ? fill : 'rgba(255,255,255,0.06)'}"/>`;
    }
    const svg = `<svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true">`
      + `<circle cx="20" cy="20" r="18" fill="#17080c" stroke="${rim}" stroke-width="2.4"/>`
      + wedges
      + `<line x1="20" y1="4.4" x2="20" y2="35.6" stroke="rgba(16,6,10,0.92)" stroke-width="1.8"/>`
      + `<line x1="4.4" y1="20" x2="35.6" y2="20" stroke="rgba(16,6,10,0.92)" stroke-width="1.8"/>`
      + `<line x1="20" y1="2.4" x2="20" y2="5.4" stroke="#f5dfa0" stroke-width="1.8" stroke-linecap="round"/>`
      + `<line x1="34.6" y1="20" x2="37.6" y2="20" stroke="#f5dfa0" stroke-width="1.8" stroke-linecap="round"/>`
      + `<line x1="20" y1="34.6" x2="20" y2="37.6" stroke="#f5dfa0" stroke-width="1.8" stroke-linecap="round"/>`
      + `<line x1="2.4" y1="20" x2="5.4" y2="20" stroke="#f5dfa0" stroke-width="1.8" stroke-linecap="round"/>`
      + `<g transform="rotate(${ang} 20 20)">`
      + `<line x1="20" y1="20" x2="20" y2="7.5" stroke="#18070a" stroke-width="3.4" stroke-linecap="round"/>`
      + `<line x1="20" y1="20" x2="20" y2="7.5" stroke="#fff3cf" stroke-width="1.8" stroke-linecap="round"/>`
      + `</g>`
      + `<circle cx="20" cy="20" r="2.8" fill="#f2d68d" stroke="#18070a" stroke-width="1.2"/>`
      + `</svg>`;
    const s = el('span.heat-clock' + (crit ? '.crit' : hot ? '.hot' : '') + (extraCls || ''), {
      title: t('d.heatTitle', { h, m }),
      dataset: { heat: h, max: m }
    });
    s.innerHTML = svg;
    return s;
  }
  function drawHeatClock(ctx, cx, cy, r, heat, maxH) {
    const m = Math.max(1, maxH || 4);
    const h = Math.max(0, Math.min(m, heat || 0));
    const crit = h >= m - 1, hot = h > 0;
    ctx.save();
    // Sombra / aura luminosa atrás do relógio
    ctx.shadowColor = crit ? 'rgba(255,36,20,0.95)' : (hot ? 'rgba(255,70,30,0.7)' : 'rgba(0,0,0,0.85)');
    ctx.shadowBlur = crit ? 18 : 10;
    ctx.fillStyle = '#17080c';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;

    // 4 quartos do relógio preenchidos em vermelho no sentido horário a partir das 12h
    const wr = r * 0.86;
    for (let i = 0; i < 4; i++) {
      const a0 = -Math.PI / 2 + i * (Math.PI / 2);
      const a1 = a0 + Math.PI / 2;
      const filled = h >= ((i + 1) * m) / 4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, wr, a0, a1);
      ctx.closePath();
      if (filled) {
        const rg = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, wr);
        rg.addColorStop(0, crit ? '#ff5436' : '#f23026');
        rg.addColorStop(1, crit ? '#cc1010' : '#a80c12');
        ctx.fillStyle = rg;
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.07)';
      }
      ctx.fill();
    }

    // Linhas divisórias dos 4 quartos
    ctx.strokeStyle = 'rgba(16,6,10,0.92)';
    ctx.lineWidth = Math.max(2, r * 0.09);
    ctx.beginPath();
    ctx.moveTo(cx, cy - wr); ctx.lineTo(cx, cy + wr);
    ctx.moveTo(cx - wr, cy); ctx.lineTo(cx + wr, cy);
    ctx.stroke();

    // Aro metálico externo
    ctx.strokeStyle = crit ? '#ff5e40' : (hot ? '#e88b48' : '#c9a24e');
    ctx.lineWidth = Math.max(2.5, r * 0.12);
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();

    // Marcações de 12h, 3h, 6h, 9h
    ctx.strokeStyle = '#f5dfa0';
    ctx.lineWidth = Math.max(2, r * 0.09);
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const ang = -Math.PI / 2 + i * (Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * (r * 0.72), cy + Math.sin(ang) * (r * 0.72));
      ctx.lineTo(cx + Math.cos(ang) * (r * 0.94), cy + Math.sin(ang) * (r * 0.94));
      ctx.stroke();
    }

    // Ponteiro do relógio apontando para o quarto atual
    const handAng = -Math.PI / 2 + (h / m) * Math.PI * 2;
    const hx = cx + Math.cos(handAng) * (r * 0.64);
    const hy = cy + Math.sin(handAng) * (r * 0.64);
    ctx.strokeStyle = '#18070a'; ctx.lineWidth = Math.max(4, r * 0.17);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = Math.max(2.2, r * 0.09);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(hx, hy); ctx.stroke();

    // Pino central dourado
    ctx.fillStyle = '#f2d68d'; ctx.strokeStyle = '#18070a'; ctx.lineWidth = Math.max(1.5, r * 0.06);
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  class Human {
    constructor(v) { this.v = v; this.kind = 'human'; }
    main(g, p) { this.v.onHumanTurn(p); return g.waitTurnEnd(); }
    ask(g, req) { return this.v.ask(req); }
  }

  G.logText = function (e, g) {
    const a = e.a; const nm = (p) => (g.P[p] ? g.P[p].name : ''); const cn = (id) => (id && G.CARDS[id] ? G.cardName(id) : '');
    const P = { name: nm(a.p), card: cn(a.id), to: cn(a.to), from: cn(a.from), n: a.n, v: a.v };
    switch (e.k) {
      case 'draw': case 'setupDone': return '';
      case 'ability': P.ab = G.L(a.name); break;
      case 'attack': P.atk = G.L(G.CARDS[a.id].attacks[a.i].name); break;
      case 'dmg': return t('log.dmg', P) + (a.weak ? ' ' + t('log.weak') : '') + (a.res ? ' ' + t('log.res') : '');
      case 'cond': case 'condEnd': P.cond = G.L(G.COND[a.k]); break;
      case 'coin': P.r = a.heads ? t('sun') : t('moon'); break;
      case 'win': return a.p == null ? t('log.draw') : t('log.win', { name: nm(a.p) });
      case 'lose': P.r = t('reason.' + a.reason); break;
      case 'overheatTick': P.h = a.h; P.max = a.max; break;
      case 'dice': P.v = a.v; break;
      case 'smiteHit': P.v = a.v; P.roll = a.roll; break;
      case 'banish': P.turns = a.turns; break;
      case 'rune': {
        const rn = G.RUNES && G.RUNES[a.id];
        const det = a.detail && G.trRuneDetail ? G.trRuneDetail(a.detail) : (a.detail || '');
        return '✦ ' + nm(a.p) + ' · ' + (rn ? G.L(rn.name) : a.id) + (det ? ' (' + det + ')' : '');
      }
    }
    return t('log.' + e.k, P);
  };

  // ==================== CONSTANTES DO TABULEIRO 3D ====================
  const CW = 2.02, CH = 2.82, CT = 0.062;       // carta padrão 3D (largura, altura, espessura)
  const AW = 2.38, AH = 3.32, AT = 0.072;       // carta Ativa 3D (destaque central)
  const TABLE_Y = 0;

  // Coordenadas 3D precisas dos slots (slot 0 = jogador embaixo z>0, slot 1 = oponente em cima z<0)
  const SLOTS = {
    active: (sl) => ({ x: 0, y: 0.06, z: sl === 0 ? 2.15 : -2.25 }),
    bench: (sl, i) => ({ x: -3.55 + i * 2.37, y: 0.05, z: sl === 0 ? 5.38 : -5.45 }),
    trap: (sl) => ({ x: -3.45, y: 0.05, z: sl === 0 ? 2.15 : -2.25 }),
    cont: (sl, i) => ({ x: -5.78 - i * 0.48, y: 0.05 + i * 0.03, z: sl === 0 ? 2.15 + i * 0.14 : -2.25 - i * 0.14 }),
    god: (sl) => ({ x: 3.45, y: 0.05, z: sl === 0 ? 2.15 : -2.25 }),
    deck: (sl) => ({ x: sl === 0 ? 6.95 : -6.95, y: 0.04, z: sl === 0 ? 4.35 : -4.45 }),
    discard: (sl) => ({ x: sl === 0 ? 6.95 : -6.95, y: 0.04, z: sl === 0 ? 1.15 : -1.25 }),
    prize: (sl) => ({ x: sl === 0 ? -6.95 : 6.95, y: 0.04, z: sl === 0 ? 4.55 : -4.65 })
  };

  const KIND_COLORS = {
    creature: ['#3a2b46', '#d8b468'],
    charge: ['#1f2d42', '#70c4ff'],
    relic: ['#442138', '#e66c9e'],
    effect: ['#1d3b3c', '#6fe3d6'],
    action: ['#1d2c4f', '#66a3ff'],
    trap: ['#4a162a', '#ff4a8d'],
    god: ['#473517', '#ffe08a'],
    marker: ['#303642', '#d4deea']
  };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(k) { return 1 - Math.pow(1 - k, 3); }
  function easeInOutQuad(k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }
  function hexToInt(h) {
    if (typeof h === 'number') return h;
    if (!h) return 0xd8b468;
    const s = String(h).replace('#', '');
    if (s.length === 3) return parseInt(s[0] + s[0] + s[1] + s[1] + s[2] + s[2], 16) || 0xd8b468;
    return parseInt(s.slice(0, 6), 16) || 0xd8b468;
  }

  // ==================== GERADOR DE TEXTURAS HD (CANVAS -> THREE.TEXTURE) ====================
  class TexFactory {
    constructor(renderer) {
      this.maxAniso = renderer ? Math.min(16, renderer.capabilities.getMaxAnisotropy()) : 8;
      this.imgCache = new Map();
      this.backTex = null;
      this.sideStackTex = null;
      this.glowTex = null;
      this.ringTex = null;
      this.auraTex = null;
      this.fieldAuraTex = null;
      this.hexShieldTex = null;
      this.sonarTex = null;
      this.skullTex = null;
      this.coinSunTex = null;
      this.coinMoonTex = null;
      this.cardCache = new Map();     // cardId -> tex
      this.liveCache = new Map();     // uid -> { canvas, ctx, tex, sig }
      this.relicCache = new Map();    // cardId -> tex (medalhão circular HD!)
    }
    loadImg(url) {
      if (this.imgCache.has(url)) return this.imgCache.get(url);
      const rec = { img: null, ready: false, cbs: [] };
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => { rec.img = im; rec.ready = true; rec.cbs.forEach((f) => f(im)); rec.cbs = []; };
      im.onerror = () => { rec.ready = true; rec.cbs = []; };
      im.src = url;
      this.imgCache.set(url, rec);
      return rec;
    }
    makeTex(canvas, isSRGB) {
      const tx = new THREE.CanvasTexture(canvas);
      tx.anisotropy = this.maxAniso;
      tx.minFilter = THREE.LinearMipmapLinearFilter;
      tx.magFilter = THREE.LinearFilter;
      if (isSRGB !== false && THREE.sRGBEncoding) tx.encoding = THREE.sRGBEncoding;
      tx.needsUpdate = true;
      return tx;
    }
    getBackTex() {
      if (this.backTex) return this.backTex;
      const c = document.createElement('canvas'); c.width = 384; c.height = 538;
      const x = c.getContext('2d');
      const g = x.createRadialGradient(192, 269, 24, 192, 269, 310);
      g.addColorStop(0, '#2c1740'); g.addColorStop(0.55, '#170d24'); g.addColorStop(1, '#0b0611');
      x.fillStyle = g; x.fillRect(0, 0, 384, 538);
      // Moldura dupla dourada ornamentada
      x.strokeStyle = '#c9a050'; x.lineWidth = 8; x.strokeRect(14, 14, 356, 510);
      x.strokeStyle = 'rgba(242,214,141,.5)'; x.lineWidth = 2; x.strokeRect(26, 26, 332, 486);
      // Filigrana geométrica central
      x.save(); x.translate(192, 269);
      for (let i = 0; i < 8; i++) {
        x.rotate(Math.PI / 4);
        x.strokeStyle = 'rgba(214,174,98,.25)'; x.lineWidth = 2;
        x.beginPath(); x.moveTo(0, -145); x.lineTo(28, -90); x.lineTo(0, -52); x.lineTo(-28, -90); x.closePath(); x.stroke();
      }
      // Halo e emblema central
      const cg = x.createRadialGradient(0, 0, 8, 0, 0, 108);
      cg.addColorStop(0, 'rgba(255,220,130,.55)'); cg.addColorStop(0.45, 'rgba(154,79,214,.32)'); cg.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = cg; x.beginPath(); x.arc(0, 0, 108, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#f2d68d'; x.lineWidth = 3.5;
      x.beginPath(); x.arc(0, 0, 74, 0, Math.PI * 2); x.stroke();
      x.strokeStyle = 'rgba(242,214,141,.6)'; x.lineWidth = 1.6;
      x.beginPath(); x.arc(0, 0, 62, 0, Math.PI * 2); x.stroke();
      // Losango central
      x.fillStyle = '#f2d68d';
      x.beginPath(); x.moveTo(0, -42); x.lineTo(28, 0); x.lineTo(0, 42); x.lineTo(-28, 0); x.closePath(); x.fill();
      x.fillStyle = '#1b0f2a';
      x.beginPath(); x.moveTo(0, -24); x.lineTo(15, 0); x.lineTo(0, 24); x.lineTo(-15, 0); x.closePath(); x.fill();
      x.fillStyle = '#ffe59c';
      x.beginPath(); x.arc(0, 0, 7, 0, Math.PI * 2); x.fill();
      x.restore();
      // Cantos ornamentais
      [[34, 34], [350, 34], [34, 504], [350, 504]].forEach(([cx, cy]) => {
        x.fillStyle = '#d4ae62'; x.beginPath(); x.arc(cx, cy, 6, 0, Math.PI * 2); x.fill();
      });
      this.backTex = this.makeTex(c);
      return this.backTex;
    }
    getStackSideTex() {
      if (this.sideStackTex) return this.sideStackTex;
      const c = document.createElement('canvas'); c.width = 64; c.height = 256;
      const x = c.getContext('2d');
      x.fillStyle = '#241b2e'; x.fillRect(0, 0, 64, 256);
      for (let y = 0; y < 256; y += 6) {
        x.fillStyle = y % 12 === 0 ? '#d8c59e' : '#8a7358';
        x.fillRect(0, y, 64, 2);
        x.fillStyle = '#160e1f';
        x.fillRect(0, y + 3, 64, 2);
      }
      const tx = this.makeTex(c);
      tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
      this.sideStackTex = tx;
      return tx;
    }
    getGlowTex() {
      if (this.glowTex) return this.glowTex;
      const c = document.createElement('canvas'); c.width = 128; c.height = 128;
      const x = c.getContext('2d');
      const g = x.createRadialGradient(64, 64, 2, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.28, 'rgba(255,255,255,0.65)');
      g.addColorStop(0.62, 'rgba(255,255,255,0.16)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      this.glowTex = this.makeTex(c, false);
      return this.glowTex;
    }
    getRingTex() {
      if (this.ringTex) return this.ringTex;
      const c = document.createElement('canvas'); c.width = 256; c.height = 256;
      const x = c.getContext('2d');
      x.clearRect(0, 0, 256, 256);
      const g = x.createRadialGradient(128, 128, 72, 128, 128, 124);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.55, 'rgba(255,255,255,0.22)');
      g.addColorStop(0.76, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.88, 'rgba(255,255,255,0.35)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 256, 256);
      // Runas gravadas no anel
      x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 2;
      x.beginPath(); x.arc(128, 128, 96, 0, Math.PI * 2); x.stroke();
      x.setLineDash([7, 7]);
      x.beginPath(); x.arc(128, 128, 86, 0, Math.PI * 2); x.stroke();
      this.ringTex = this.makeTex(c, false);
      return this.ringTex;
    }
    // Mandalas / sigilos detalhados desenhados em Canvas 256x256 para Cargas, Runas e Condições 3D
    getSigilTex(kind) {
      this._sigils = this._sigils || {};
      if (this._sigils[kind]) return this._sigils[kind];
      const c = document.createElement('canvas'); c.width = 256; c.height = 256;
      const x = c.getContext('2d');
      x.clearRect(0, 0, 256, 256);
      const cx = 128, cy = 128;
      // Halo difuso de base
      const bg = x.createRadialGradient(cx, cy, 18, cx, cy, 124);
      bg.addColorStop(0, 'rgba(255,255,255,0.22)');
      bg.addColorStop(0.68, 'rgba(255,255,255,0.12)');
      bg.addColorStop(0.86, 'rgba(255,255,255,0.52)');
      bg.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = bg; x.fillRect(0, 0, 256, 256);

      x.strokeStyle = '#ffffff'; x.fillStyle = '#ffffff';
      // Duplo anel externo com traços rúnicos
      x.lineWidth = 3.2; x.beginPath(); x.arc(cx, cy, 112, 0, Math.PI * 2); x.stroke();
      x.lineWidth = 1.6; x.setLineDash([8, 6]); x.beginPath(); x.arc(cx, cy, 100, 0, Math.PI * 2); x.stroke();
      x.setLineDash([]);

      // Glifos orbitais no anel
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const rx = cx + Math.cos(a) * 106, ry = cy + Math.sin(a) * 106;
        x.save(); x.translate(rx, ry); x.rotate(a + Math.PI / 2);
        x.lineWidth = 1.8;
        x.beginPath(); x.moveTo(-4, -3); x.lineTo(0, -6); x.lineTo(4, -3); x.moveTo(0, -6); x.lineTo(0, 5); x.stroke();
        x.restore();
      }

      if (kind === 'ign' || kind === 'burn') {
        // Estrela de 8 línguas de fogo serrilhadas
        x.lineWidth = 2.6; x.beginPath();
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          const r = i % 2 === 0 ? 96 : 52;
          const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
          if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
        }
        x.closePath(); x.stroke();
      } else if (kind === 'ene' || kind === 'stun') {
        // Raios elétricos ramificados + hexágono de alta voltagem
        x.lineWidth = 2.5;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          x.beginPath();
          x.moveTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26);
          x.lineTo(cx + Math.cos(a + 0.14) * 62, cy + Math.sin(a + 0.14) * 62);
          x.lineTo(cx + Math.cos(a - 0.12) * 84, cy + Math.sin(a - 0.12) * 84);
          x.lineTo(cx + Math.cos(a) * 106, cy + Math.sin(a) * 106);
          x.stroke();
        }
        x.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const px = cx + Math.cos(a) * 76, py = cy + Math.sin(a) * 76;
          if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
        }
        x.closePath(); x.stroke();
      } else if (kind === 'occ' || kind === 'madness') {
        // Pentagrama arcano + lua crescente
        x.lineWidth = 2.4; x.beginPath();
        for (let i = 0; i <= 5; i++) {
          const a = ((i * 2) % 5) / 5 * Math.PI * 2 - Math.PI / 2;
          const px = cx + Math.cos(a) * 92, py = cy + Math.sin(a) * 92;
          if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
        }
        x.stroke();
        x.beginPath(); x.arc(cx, cy, 44, 0, Math.PI * 2); x.stroke();
      } else if (kind === 'sac') {
        // Rosácea de catedral com 12 raios solares
        x.lineWidth = 2.2;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          x.beginPath(); x.moveTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24); x.lineTo(cx + Math.cos(a) * 98, cy + Math.sin(a) * 98); x.stroke();
        }
        x.beginPath(); x.arc(cx, cy, 64, 0, Math.PI * 2); x.stroke();
      } else if (kind === 'pri') {
        // Espiral orgânica de raízes e espinhos
        x.lineWidth = 2.4;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          x.beginPath();
          x.moveTo(cx, cy);
          x.quadraticCurveTo(cx + Math.cos(a + 0.5) * 58, cy + Math.sin(a + 0.5) * 58, cx + Math.cos(a) * 96, cy + Math.sin(a) * 96);
          x.stroke();
        }
      } else if (kind === 'poison') {
        // Círculo tóxico borbulhante com gotas ácidas e símbolo de perigo biológico
        x.lineWidth = 3;
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
          x.beginPath(); x.arc(cx + Math.cos(a) * 42, cy + Math.sin(a) * 42, 34, 0, Math.PI * 2); x.stroke();
        }
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 + 0.2;
          const r = 68 + (i % 2) * 22;
          x.beginPath(); x.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 5 + (i % 3) * 3, 0, Math.PI * 2); x.fill();
        }
      } else if (kind === 'rune') {
        // Mandala da Roda dos Cinco (estrela de 5 pontas + anéis arcanos)
        x.lineWidth = 3;
        x.beginPath(); x.arc(cx, cy, 78, 0, Math.PI * 2); x.stroke();
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
          const px = cx + Math.cos(a) * 78, py = cy + Math.sin(a) * 78;
          x.beginPath(); x.arc(px, py, 12, 0, Math.PI * 2); x.fill();
          const b = ((i + 2) % 5) / 5 * Math.PI * 2 - Math.PI / 2;
          x.beginPath(); x.moveTo(px, py); x.lineTo(cx + Math.cos(b) * 78, cy + Math.sin(b) * 78); x.stroke();
        }
      } else {
        // Neutra / Transe: bússola arcana de 4 pontas + anéis concêntricos
        x.lineWidth = 2.6;
        x.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const r = i % 2 === 0 ? 96 : 36;
          if (i === 0) x.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
          else x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        }
        x.closePath(); x.stroke();
      }
      const tx = this.makeTex(c, false);
      this._sigils[kind] = tx;
      return tx;
    }
    getAuraTex() {
      if (this.auraTex) return this.auraTex;
      const c = document.createElement('canvas'); c.width = 256; c.height = 356;
      const x = c.getContext('2d');
      x.clearRect(0, 0, 256, 356);
      // Halo suave com bordas esfumaçadas em torno da carta (sem retângulo sólido!)
      for (let i = 10; i >= 1; i--) {
        const pad = 4 + i * 3.2;
        x.strokeStyle = `rgba(255,255,255,${(0.11 * (11 - i) / 10).toFixed(3)})`;
        x.lineWidth = i * 4.5;
        this.roundRect(x, pad, pad, 256 - pad * 2, 356 - pad * 2, 22);
        x.stroke();
      }
      this.auraTex = this.makeTex(c, false);
      return this.auraTex;
    }
    getFieldAuraTex() {
      if (this.fieldAuraTex) return this.fieldAuraTex;
      const c = document.createElement('canvas'); c.width = 512; c.height = 512;
      const x = c.getContext('2d');
      x.clearRect(0, 0, 512, 512);
      const g = x.createRadialGradient(256, 256, 18, 256, 256, 252);
      g.addColorStop(0, 'rgba(255,255,255,0.92)');
      g.addColorStop(0.35, 'rgba(255,255,255,0.58)');
      g.addColorStop(0.68, 'rgba(255,255,255,0.18)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 512, 512);
      // Anéis rúnicos sutis dentro da aura de campo
      x.strokeStyle = 'rgba(255,255,255,0.34)'; x.lineWidth = 3;
      x.beginPath(); x.arc(256, 256, 146, 0, Math.PI * 2); x.stroke();
      x.setLineDash([12, 12]);
      x.beginPath(); x.arc(256, 256, 178, 0, Math.PI * 2); x.stroke();
      this.fieldAuraTex = this.makeTex(c, false);
      return this.fieldAuraTex;
    }
    // Textura suave de feixe volumétrico de Ascensão (fade vertical 0 -> pico -> 0 longo, sem bordas rígidas!)
    getBeamTex() {
      if (this.beamTex) return this.beamTex;
      const W = 256, H = 512;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d');
      x.clearRect(0, 0, W, H);
      // Gradiente vertical suave: base difusa -> núcleo intenso -> topo evanescente
      const vg = x.createLinearGradient(0, H, 0, 0);
      vg.addColorStop(0.0, 'rgba(255,255,255,0.0)');
      vg.addColorStop(0.08, 'rgba(255,255,255,0.88)');
      vg.addColorStop(0.24, 'rgba(255,255,255,0.72)');
      vg.addColorStop(0.52, 'rgba(255,255,255,0.34)');
      vg.addColorStop(0.78, 'rgba(255,255,255,0.10)');
      vg.addColorStop(1.0, 'rgba(255,255,255,0.0)');
      x.fillStyle = vg;
      x.fillRect(0, 0, W, H);
      // Raios verticais sutis orgânicos
      x.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < 14; i++) {
        const px = (i + 0.5) * (W / 14);
        const rw = 8 + (i % 3) * 6;
        const rg = x.createLinearGradient(px - rw, 0, px + rw, 0);
        rg.addColorStop(0, 'rgba(255,255,255,0)');
        rg.addColorStop(0.5, i % 2 === 0 ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.32)');
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = rg;
        x.fillRect(px - rw, 0, rw * 2, H);
      }
      x.globalCompositeOperation = 'source-over';
      this.beamTex = this.makeTex(c, false);
      this.beamTex.wrapS = THREE.RepeatWrapping;
      this.beamTex.wrapT = THREE.ClampToEdgeWrapping;
      return this.beamTex;
    }
    // Textura suave de névoa/fog mística para envolver a carta durante a Ascensão
    getFogTex() {
      if (this.fogTex) return this.fogTex;
      const c = document.createElement('canvas'); c.width = 256; c.height = 256;
      const x = c.getContext('2d');
      x.clearRect(0, 0, 256, 256);
      const puffs = [[128, 128, 108, 0.52], [92, 118, 72, 0.34], [164, 124, 68, 0.32], [126, 152, 64, 0.28], [134, 96, 58, 0.25]];
      puffs.forEach(([px, py, r, a]) => {
        const g = x.createRadialGradient(px, py, 4, px, py, r);
        g.addColorStop(0, `rgba(255,255,255,${a})`);
        g.addColorStop(0.55, `rgba(255,255,255,${(a * 0.42).toFixed(3)})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g;
        x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
      });
      this.fogTex = this.makeTex(c, false);
      return this.fogTex;
    }
    // Textura lisa e precisa de barreira energética hexagonal (Guarda / Égide / Proteção) alinhada à carta
    getHexShieldTex() {
      if (this.hexShieldTex) return this.hexShieldTex;
      const W = 512, H = 716;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d');
      x.clearRect(0, 0, W, H);
      // Clip arredondado alinhado perfeitamente ao formato da carta
      x.save();
      this.roundRect(x, 12, 12, W - 24, H - 24, 34);
      x.clip();
      // Gradiente Fresnel suave: luminoso nas bordas e quase transparente no centro (preserva leitura da carta!)
      const rg = x.createRadialGradient(W / 2, H / 2, 110, W / 2, H / 2, 390);
      rg.addColorStop(0, 'rgba(255,255,255,0.03)');
      rg.addColorStop(0.55, 'rgba(255,255,255,0.12)');
      rg.addColorStop(0.84, 'rgba(255,255,255,0.44)');
      rg.addColorStop(1, 'rgba(255,255,255,0.88)');
      x.fillStyle = rg;
      x.fillRect(0, 0, W, H);
      // Grade hexagonal limpa e fina (colmeia energética) mais visível perto das bordas
      const R = 28, dx = R * 1.5, dy = R * Math.sqrt(3);
      x.lineWidth = 2.2;
      for (let col = -1; col * dx < W + R; col++) {
        for (let row = -1; row * dy < H + R; row++) {
          const cx = col * dx;
          const cy = row * dy + (col % 2 ? dy / 2 : 0);
          const dist = Math.hypot((cx - W / 2) / (W * 0.5), (cy - H / 2) / (H * 0.5));
          const alpha = clamp((dist - 0.35) * 0.72, 0.05, 0.62);
          x.strokeStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
          x.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (Math.PI / 3) * k;
            const px = cx + Math.cos(a) * (R - 1.5), py = cy + Math.sin(a) * (R - 1.5);
            if (k === 0) x.moveTo(px, py); else x.lineTo(px, py);
          }
          x.closePath(); x.stroke();
        }
      }
      x.restore();
      // Moldura dupla energética de acabamento fino nas bordas da barreira
      x.strokeStyle = 'rgba(255,255,255,0.92)'; x.lineWidth = 6;
      this.roundRect(x, 12, 12, W - 24, H - 24, 34); x.stroke();
      x.strokeStyle = 'rgba(255,255,255,0.42)'; x.lineWidth = 14;
      this.roundRect(x, 12, 12, W - 24, H - 24, 34); x.stroke();
      // Cantoneiras luminosas de precisão nos 4 cantos
      x.strokeStyle = '#ffffff'; x.lineWidth = 8; x.lineCap = 'round';
      const L = 44, p = 18;
      [[p, p, 1, 1], [W - p, p, -1, 1], [p, H - p, 1, -1], [W - p, H - p, -1, -1]].forEach(([bx, by, sx, sy]) => {
        x.beginPath(); x.moveTo(bx + sx * L, by); x.lineTo(bx, by); x.lineTo(bx, by + sy * L); x.stroke();
      });
      this.hexShieldTex = this.makeTex(c, false);
      return this.hexShieldTex;
    }
    // Textura limpa de pulso sonar circular (indicador contínuo de Armadilha armada!)
    getSonarTex() {
      if (this.sonarTex) return this.sonarTex;
      const c = document.createElement('canvas'); c.width = 256; c.height = 256;
      const x = c.getContext('2d');
      x.clearRect(0, 0, 256, 256);
      const g = x.createRadialGradient(128, 128, 84, 128, 128, 124);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.52, 'rgba(255,255,255,0.08)');
      g.addColorStop(0.84, 'rgba(255,255,255,0.88)');
      g.addColorStop(0.93, 'rgba(255,255,255,1)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 256, 256);
      x.strokeStyle = 'rgba(255,255,255,0.95)'; x.lineWidth = 3;
      x.beginPath(); x.arc(128, 128, 114, 0, Math.PI * 2); x.stroke();
      this.sonarTex = this.makeTex(c, false);
      return this.sonarTex;
    }
    getRelicBadgeTex(relicCardId) {
      if (this.relicCache.has(relicCardId)) return this.relicCache.get(relicCardId);
      const c = document.createElement('canvas'); c.width = 256; c.height = 256;
      const x = c.getContext('2d');
      const card = G.CARDS[relicCardId];
      const paint = (im) => {
        x.clearRect(0, 0, 256, 256);
        x.save();
        x.beginPath(); x.arc(128, 128, 110, 0, Math.PI * 2); x.clip();
        x.fillStyle = '#240f2c'; x.fillRect(0, 0, 256, 256);
        if (im) {
          const iw = im.naturalWidth || 1, ih = im.naturalHeight || 1;
          const sc = Math.max(220 / iw, 220 / ih);
          x.drawImage(im, 128 - (iw * sc) / 2, 128 - (ih * sc) / 2, iw * sc, ih * sc);
        }
        // Brilho vítreo sutil no topo do medalhão
        const gl = x.createLinearGradient(0, 18, 0, 140);
        gl.addColorStop(0, 'rgba(255,255,255,0.35)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = gl; x.fillRect(0, 18, 256, 120);
        x.restore();
        // Moldura dourada-carmesim ornamental
        const rg = x.createLinearGradient(16, 16, 240, 240);
        rg.addColorStop(0, '#fff2b2'); rg.addColorStop(0.5, '#ff7ec0'); rg.addColorStop(1, '#d89b3c');
        x.strokeStyle = rg; x.lineWidth = 14;
        x.beginPath(); x.arc(128, 128, 112, 0, Math.PI * 2); x.stroke();
        x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = 3;
        x.beginPath(); x.arc(128, 128, 102, 0, Math.PI * 2); x.stroke();
      };
      const rec = card ? this.loadImg(G.artUrl(card.art)) : null;
      paint(rec && rec.img);
      const tex = this.makeTex(c);
      if (rec && !rec.ready) {
        rec.cbs.push((im) => { paint(im); tex.needsUpdate = true; });
      }
      this.relicCache.set(relicCardId, tex);
      return tex;
    }
    getUiTex(name) {
      const k = '_ui_' + name;
      if (this[k]) return this[k];
      const loader = new THREE.TextureLoader();
      const tx = loader.load(G.uiUrl(name));
      tx.anisotropy = this.maxAniso;
      if (THREE.sRGBEncoding) tx.encoding = THREE.sRGBEncoding;
      this[k] = tx;
      return tx;
    }
    // Pinta a face da carta em alta definição (512x716) — 100% UNIFORME com a Collection (Full-Art em Épicas & Lendárias com fade + painéis translúcidos; subtítulo, badges, ctype, cfoot e cset completos)!
    drawCardFace(ctx, W, H, cardId, live) {
      const c = G.CARDS[cardId];
      if (!c) return;
      const A = G.AFF[c.aff] || G.AFF.neu;
      const kc = KIND_COLORS[c.kind] || KIND_COLORS.creature;
      const isBoardTok = !!(live && c.kind === 'creature');
      const isLeg = !!(c.legend || c.rarity === 'L');
      const isFullArt = (isLeg || c.rarity === 'E') && c.kind !== 'charge';
      const ac = c.aff ? A.color : kc[1];
      const ac2 = c.aff ? (AFF_DARK[c.aff] || '#323945') : kc[0];

      // 1. Moldura externa rica na cor da Afinidade (ou tipo) — sem bordas pretas!
      const frameG = ctx.createLinearGradient(0, 0, W, H);
      if (isLeg) {
        frameG.addColorStop(0, '#ffd978');
        frameG.addColorStop(0.42, ac);
        frameG.addColorStop(1, ac2);
      } else if (c.rarity === 'E') {
        frameG.addColorStop(0, '#d8b4fe');
        frameG.addColorStop(0.45, ac);
        frameG.addColorStop(1, ac2);
      } else if (c.kind === 'creature') {
        frameG.addColorStop(0, ac);
        frameG.addColorStop(1, ac2);
      } else {
        frameG.addColorStop(0, kc[1]);
        frameG.addColorStop(1, kc[0]);
      }
      ctx.fillStyle = frameG;
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = isLeg ? 'rgba(255,240,180,0.9)' : (c.rarity === 'E' ? 'rgba(216,180,254,0.8)' : 'rgba(255,255,255,0.34)');
      ctx.lineWidth = isLeg ? 4 : 3;
      ctx.strokeRect(3, 3, W - 6, H - 6);

      // 2. Painel interno (.cin) — Full-Art nas Épicas e Lendárias, pergaminho/afinidade nas demais!
      const pad = isFullArt ? 10 : 14;
      const inX = pad, inY = pad, inW = W - pad * 2, inH = H - pad * 2;
      const url = G.artUrl(c.art);
      const rec = this.loadImg(url);

      ctx.save();
      this.roundRect(ctx, inX, inY, inW, inH, 12);
      ctx.clip();

      if (isFullArt) {
        // Camada 1: fundo ambiente com blur preenchendo 100% da carta (sem cortar a arte!)
        ctx.fillStyle = '#0c0712';
        ctx.fillRect(inX, inY, inW, inH);
        if (rec.img) {
          const iw = rec.img.naturalWidth || 1, ih = rec.img.naturalHeight || 1;
          ctx.save();
          ctx.filter = 'blur(16px) saturate(1.28) brightness(0.72)';
          const scB = Math.max((inW + 36) / iw, (inH + 36) / ih);
          const bw = iw * scB, bh = ih * scB;
          ctx.drawImage(rec.img, inX + (inW - bw) / 2, inY + (inH - bh) * 0.45, bw, bh);
          ctx.restore();

          // Camada 2: arte nítida sem corte lateral excessivo, com máscara suave no topo e na base!
          const heroY = Math.round(inY + inH * 0.04);
          const heroH = Math.round(inH * 0.71);
          const scH = Math.max(inW / iw, heroH / ih);
          const dw = iw * scH, dh = ih * scH;
          const tmp = this._faTmp || (this._faTmp = document.createElement('canvas'));
          if (tmp.width !== inW || tmp.height !== heroH) { tmp.width = inW; tmp.height = heroH; }
          const tctx = tmp.getContext('2d');
          tctx.clearRect(0, 0, inW, heroH);
          tctx.globalCompositeOperation = 'source-over';
          tctx.drawImage(rec.img, (inW - dw) / 2, (heroH - dh) * 0.22, dw, dh);
          tctx.globalCompositeOperation = 'destination-in';
          const mg = tctx.createLinearGradient(0, 0, 0, heroH);
          mg.addColorStop(0.00, 'rgba(0,0,0,0)');
          mg.addColorStop(0.10, 'rgba(0,0,0,1)');
          mg.addColorStop(0.76, 'rgba(0,0,0,1)');
          mg.addColorStop(1.00, 'rgba(0,0,0,0)');
          tctx.fillStyle = mg;
          tctx.fillRect(0, 0, inW, heroH);
          tctx.globalCompositeOperation = 'source-over';
          ctx.drawImage(tmp, inX, heroY);
        }
        // Camada 3: vinheta sutil para legibilidade do título e texto
        const fg = ctx.createLinearGradient(0, inY, 0, inY + inH);
        fg.addColorStop(0, 'rgba(10,6,18,0.56)');
        fg.addColorStop(0.17, 'rgba(10,6,18,0.04)');
        fg.addColorStop(0.52, 'rgba(10,6,18,0.02)');
        fg.addColorStop(0.72, 'rgba(10,6,18,0.58)');
        fg.addColorStop(1, 'rgba(8,5,14,0.86)');
        ctx.fillStyle = fg;
        ctx.fillRect(inX, inY, inW, inH);
      } else {
        const inG = ctx.createLinearGradient(0, inY, 0, inY + inH);
        if (c.kind === 'charge') { inG.addColorStop(0, '#2a2234'); inG.addColorStop(1, '#120d1a'); }
        else if (c.kind === 'effect') { inG.addColorStop(0, '#e4f3ee'); inG.addColorStop(1, '#bcdcd1'); }
        else if (c.kind === 'relic') { inG.addColorStop(0, '#f3e3e7'); inG.addColorStop(1, '#d7b5c0'); }
        else if (c.kind === 'god') { inG.addColorStop(0, '#fff9e0'); inG.addColorStop(0.55, '#f2da8f'); inG.addColorStop(1, '#c9a24e'); }
        else if (c.kind === 'action') { inG.addColorStop(0, '#e8eefb'); inG.addColorStop(1, '#b9c9eb'); }
        else if (c.kind === 'marker') { inG.addColorStop(0, '#eceef2'); inG.addColorStop(1, '#c3c8d0'); }
        else if (c.kind === 'trap') { inG.addColorStop(0, '#f4dce6'); inG.addColorStop(1, '#d4a6ba'); }
        else {
          const tint = AFF_PARCH[c.aff] || '#f4e9cd';
          inG.addColorStop(0, tint); inG.addColorStop(0.45, '#f0e2c0'); inG.addColorStop(1, tint);
        }
        ctx.fillStyle = inG;
        ctx.fillRect(inX, inY, inW, inH);
      }

      // 3. Faixa de Cabeçalho na cor da afinidade (idêntica à Collection!)
      const hasSub = !!(c.sub && !isBoardTok);
      const headH = hasSub ? 74 : 60;
      const hg = ctx.createLinearGradient(inX, inY, inX, inY + headH + 14);
      if (c.kind === 'creature' || c.kind === 'charge') {
        hg.addColorStop(0, ac);
        hg.addColorStop(0.68, isFullArt ? 'rgba(14,8,24,0.68)' : ac2);
        hg.addColorStop(1, 'rgba(0,0,0,0)');
      } else {
        hg.addColorStop(0, isFullArt ? 'rgba(14,8,24,0.75)' : 'rgba(0,0,0,0.08)');
        hg.addColorStop(1, 'rgba(0,0,0,0)');
      }
      ctx.fillStyle = hg;
      ctx.fillRect(inX, inY, inW, headH + 14);
      ctx.restore();

      // Borda do painel interno
      this.roundRect(ctx, inX, inY, inW, inH, 12);
      ctx.strokeStyle = isLeg ? '#ffe08a' : (c.rarity === 'E' ? '#d8b4fe' : ac);
      ctx.lineWidth = isLeg ? 3.5 : 3;
      ctx.stroke();

      const borderCol = isLeg ? '#ffd978' : (c.rarity === 'E' ? '#d8b4fe' : ac);

      // Nome grande e nítido (ajusta fonte antes de truncar)
      const lightHead = c.kind === 'creature' || c.kind === 'charge' || isFullArt;
      ctx.fillStyle = lightHead ? (isLeg ? '#fff6d0' : '#fffaf0') : '#1d140c';
      ctx.textBaseline = 'middle';
      const nm = G.L(c.name) || cardId;
      const maxNameW = c.kind === 'creature' ? W - 206 : W - 96;
      let nmSize = 30;
      ctx.font = `700 ${nmSize}px "Grenze Gotisch", Georgia, serif`;
      while (nmSize > 20 && ctx.measureText(nm).width > maxNameW) { nmSize -= 2; ctx.font = `700 ${nmSize}px "Grenze Gotisch", Georgia, serif`; }
      let drawNm = nm;
      while (drawNm.length > 4 && ctx.measureText(drawNm).width > maxNameW) drawNm = drawNm.slice(0, -1);
      if (drawNm !== nm) drawNm = drawNm.trim() + '…';
      if (lightHead) { ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 4; }
      ctx.fillText(drawNm, inX + 14, inY + 28);
      if (hasSub) {
        ctx.font = 'italic 600 16px "Alegreya Sans", sans-serif';
        ctx.fillStyle = lightHead ? 'rgba(255,245,220,0.88)' : '#4b3a28';
        ctx.fillText(G.L(c.sub), inX + 14, inY + 54);
      }
      ctx.shadowBlur = 0;

      // Orbe de afinidade no canto superior direito
      if (c.aff && G.AFF[c.aff]) {
        const ox = W - inX - 26, oy = inY + 29;
        const og = ctx.createRadialGradient(ox - 4, oy - 4, 2, ox, oy, 17);
        og.addColorStop(0, '#ffffff'); og.addColorStop(0.45, A.glow || A.color); og.addColorStop(1, A.color);
        ctx.fillStyle = og;
        ctx.beginPath(); ctx.arc(ox, oy, 16, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.2; ctx.stroke();
      }
      // PV no topo
      if (c.kind === 'creature') {
        const maxHp = live ? live.maxHp : c.hp;
        const leftHp = live ? live.leftHp : c.hp;
        ctx.fillStyle = leftHp < maxHp * 0.35 ? '#ffb0b0' : '#ffffff';
        ctx.font = '700 26px "Alegreya Sans", sans-serif';
        ctx.textAlign = 'right';
        ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 4;
        ctx.fillText('PV ' + (live ? leftHp : maxHp), W - inX - 50, inY + 30);
        ctx.shadowBlur = 0; ctx.textAlign = 'left';
      }

      // 4. Janela da Arte (em Full-Art ela fica aberta mostrando a arte de fundo!)
      const isAtk3Card = c.kind === 'creature' && (c.attacks || []).length >= 3;
      let bodyDense = 0;
      if (c.kind === 'creature' && !isBoardTok) {
        let sc = (c.attacks || []).length * 44;
        if (c.ab) sc += 34 + (G.abilityText(c.ab, G.lang) || '').length * 0.72;
        (c.attacks || []).forEach((a) => { sc += (G.attackText(a, G.lang) || '').length * 0.68; });
        bodyDense = (isAtk3Card || sc > 205) ? 2 : (sc > 142 ? 1 : 0);
      }
      const artX = inX + 10;
      const artY = inY + headH + 2;
      const artW = inW - 20;
      const artH = isBoardTok
        ? (isAtk3Card ? 336 : 360)
        : (c.kind === 'creature'
          ? (bodyDense === 2 ? 222 : bodyDense === 1 ? 250 : 278)
          : 318);

      if (!isFullArt) {
        ctx.fillStyle = '#0c0712';
        ctx.fillRect(artX, artY, artW, artH);
        if (rec.img) {
          const iw = rec.img.naturalWidth || 1, ih = rec.img.naturalHeight || 1;
          const sc = Math.max(artW / iw, artH / ih);
          const dw = iw * sc, dh = ih * sc;
          ctx.save();
          ctx.beginPath(); ctx.rect(artX, artY, artW, artH); ctx.clip();
          ctx.drawImage(rec.img, artX + (artW - dw) / 2, artY + (artH - dh) / 2, dw, dh);
          const vg = ctx.createLinearGradient(0, artY + artH - 54, 0, artY + artH);
          vg.addColorStop(0, 'rgba(10,6,16,0)'); vg.addColorStop(1, 'rgba(10,6,16,0.68)');
          ctx.fillStyle = vg; ctx.fillRect(artX, artY + artH - 54, artW, 54);
          ctx.restore();
        }
        ctx.strokeStyle = ac; ctx.lineWidth = 3.5;
        ctx.strokeRect(artX, artY, artW, artH);
      }

      // Badges idênticos à Collection (Desperta/Ascendida à esquerda, Lenda à direita, Variante embaixo à direita)
      const stageTxt = c.kind === 'creature' ? (c.stage ? t('stage.asc') : t('stage.basic')).toUpperCase() : String(G.kindLabel ? G.kindLabel(c) : c.kind).toUpperCase();
      ctx.font = '700 16px "Alegreya Sans", sans-serif';
      const sw = ctx.measureText(stageTxt).width + 18;
      ctx.fillStyle = 'rgba(12,7,20,0.82)';
      this.roundRect(ctx, artX + 6, artY + 6, sw, 25, 6); ctx.fill();
      ctx.strokeStyle = 'rgba(255,220,150,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#f6e7c0'; ctx.fillText(stageTxt, artX + 15, artY + 19);

      if (c.legend) {
        const lt = t('legend').toUpperCase();
        const lw = ctx.measureText(lt).width + 18;
        const lg = ctx.createLinearGradient(artX + artW - lw - 6, artY + 6, artX + artW - 6, artY + 6);
        lg.addColorStop(0, '#ff9a4d'); lg.addColorStop(0.5, '#ffd36e'); lg.addColorStop(1, '#b98aff');
        ctx.fillStyle = lg;
        this.roundRect(ctx, artX + artW - lw - 6, artY + 6, lw, 25, 6); ctx.fill();
        ctx.fillStyle = '#1d1005'; ctx.fillText(lt, artX + artW - lw + 3, artY + 19);
      }
      if (c.variantOf) {
        const vt = t('variant').toUpperCase();
        const vw = ctx.measureText(vt).width + 18;
        const vg2 = ctx.createLinearGradient(artX + artW - vw - 6, artY + artH - 31, artX + artW - 6, artY + artH - 31);
        vg2.addColorStop(0, '#5fc9c0'); vg2.addColorStop(1, '#c6f3ff');
        ctx.fillStyle = vg2;
        this.roundRect(ctx, artX + artW - vw - 6, artY + artH - 31, vw, 25, 6); ctx.fill();
        ctx.fillStyle = '#062320'; ctx.fillText(vt, artX + artW - vw + 3, artY + artH - 18);
      }

      // Relógio de Superaquecimento (Timmy)
      if (isBoardTok && live && live.maxHeat > 0) {
        drawHeatClock(ctx, artX + artW - 56, artY + 56, 46, live.heat || 0, live.maxHeat);
      }

      // 5. Corpo da Carta (100% uniforme com Collection — translúcido escuro em Full-Art, pergaminho nas demais!)
      let cy = artY + artH + 8;
      if (isBoardTok) {
        const pct = clamp(live.leftHp / Math.max(1, live.maxHp), 0, 1);
        const bx = inX + 12, bw = inW - 24, bh = 36;
        ctx.fillStyle = isFullArt ? 'rgba(10,6,18,0.82)' : '#241710';
        this.roundRect(ctx, bx, cy, bw, bh, 11); ctx.fill();
        ctx.strokeStyle = borderCol; ctx.lineWidth = 2.4; ctx.stroke();

        const fillW = Math.max(0, (bw - 4) * pct);
        if (fillW > 2) {
          const hpG = ctx.createLinearGradient(0, cy, 0, cy + bh);
          if (pct < 0.25) { hpG.addColorStop(0, '#ff8e8e'); hpG.addColorStop(0.5, '#d92828'); hpG.addColorStop(1, '#7a0f18'); }
          else if (pct < 0.52) { hpG.addColorStop(0, '#ffe48a'); hpG.addColorStop(0.5, '#e09822'); hpG.addColorStop(1, '#854e0b'); }
          else { hpG.addColorStop(0, '#8ff5a6'); hpG.addColorStop(0.48, '#2cb85a'); hpG.addColorStop(1, '#156634'); }
          ctx.fillStyle = hpG;
          this.roundRect(ctx, bx + 2, cy + 2, fillW, bh - 4, 9); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          this.roundRect(ctx, bx + 4, cy + 4, Math.max(0, fillW - 4), (bh - 8) * 0.42, 6); ctx.fill();
        }
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 23px "Alegreya Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 5;
        ctx.fillText(live.leftHp + ' / ' + live.maxHp, W / 2, cy + bh / 2 + 1);
        ctx.shadowBlur = 0; ctx.textAlign = 'left';
        cy += bh + 12;

        const atts = live.att || [];
        if (atts.length) {
          const step = Math.min(34, (W - 60) / Math.max(1, atts.length));
          const sx = W / 2 - ((atts.length - 1) * step) / 2;
          atts.forEach((aff, idx) => {
            const ca = G.AFF[aff] || G.AFF.neu;
            const px = sx + idx * step, py = cy + 13;
            const rg = ctx.createRadialGradient(px - 3, py - 3, 2, px, py, 14);
            rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.45, ca.glow || ca.color); rg.addColorStop(1, ca.color);
            ctx.fillStyle = rg;
            ctx.beginPath(); ctx.arc(px, py, 13, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = 'rgba(24,14,8,0.75)'; ctx.lineWidth = 2.2; ctx.stroke();
          });
          cy += 34;
        }

        const badges = live.badges || [];
        if (badges.length) {
          let bx2 = inX + 12;
          ctx.font = '700 18px "Alegreya Sans", sans-serif';
          badges.slice(0, 5).forEach((b) => {
            const bw2 = ctx.measureText(b.txt).width + 18;
            if (bx2 + bw2 > W - inX - 10) return;
            ctx.fillStyle = 'rgba(18,10,28,0.92)';
            this.roundRect(ctx, bx2, cy, bw2, 26, 7); ctx.fill();
            ctx.strokeStyle = b.col || '#d8b468'; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = b.col || '#f5e8cc';
            ctx.fillText(b.txt, bx2 + 9, cy + 14);
            bx2 += bw2 + 7;
          });
          cy += 32;
        }

        const isAtk3 = (c.attacks || []).length >= 3;
        const rowH = isAtk3 ? 32 : 38, rowStep = isAtk3 ? 36 : 43;
        (c.attacks || []).slice(0, 3).forEach((atk) => {
          if (cy > H - inY - 20) return;
          ctx.fillStyle = isFullArt ? 'rgba(10,6,18,0.76)' : 'rgba(255,250,235,0.58)';
          this.roundRect(ctx, inX + 12, cy, inW - 24, rowH, 8); ctx.fill();
          ctx.strokeStyle = borderCol; ctx.lineWidth = 1.6; ctx.stroke();
          ctx.fillStyle = isFullArt ? '#fff8e8' : '#1e130c';
          ctx.font = (isAtk3 ? '700 19px' : '700 21px') + ' "Alegreya Sans", sans-serif';
          ctx.fillText(G.L(atk.name), inX + 24, cy + rowH * 0.54);
          if (atk.dmg) {
            const hasPlus = atk.fx && atk.fx.some((f) => ['perCharge', 'perDmg', 'perBench', 'tag', 'vsCond', 'vsDamaged', 'vsRace', 'coinPlus', 'twinShot', 'roulette', 'vengeance', 'perHeat', 'coins'].includes(f.t));
            ctx.textAlign = 'right';
            ctx.fillStyle = isFullArt ? '#ffd978' : '#7c1420';
            ctx.font = (isAtk3 ? '700 21px' : '700 24px') + ' "Alegreya Sans", sans-serif';
            ctx.fillText(String(atk.dmg) + (hasPlus ? '+' : ''), W - inX - 24, cy + rowH * 0.54);
            ctx.textAlign = 'left';
          } else if (atk.fx && atk.fx.some((f) => f.t === 'coolDown')) {
            ctx.textAlign = 'right';
            ctx.fillStyle = isFullArt ? '#9fe8ff' : '#0e5a8a';
            ctx.font = '700 19px "Alegreya Sans", sans-serif';
            ctx.fillText('❄️ 0/' + ((c.ab && c.ab.max) || 4), W - inX - 24, cy + rowH * 0.54);
            ctx.textAlign = 'left';
          }
          cy += rowStep;
        });
      } else {
        // Barra .ctype idêntica à Collection (Tipo · Afinidade à esquerda, Região à direita)
        const regTxt = c.region && G.REGIONS[c.region] ? G.L(G.REGIONS[c.region].name).toUpperCase() : '';
        ctx.fillStyle = isFullArt ? 'rgba(12,7,20,0.72)' : 'rgba(0,0,0,0.08)';
        this.roundRect(ctx, inX + 10, cy, inW - 20, 24, 6); ctx.fill();
        if (isFullArt) { ctx.strokeStyle = borderCol; ctx.lineWidth = 1.2; ctx.stroke(); }
        ctx.fillStyle = isFullArt ? '#f2e6cc' : '#2b1c10';
        ctx.font = '700 14px "Alegreya Sans", sans-serif';
        const leftType = (G.kindLabel ? G.kindLabel(c) : '') + (c.kind === 'creature' ? ' · ' + G.L(A) : '');
        ctx.fillText(leftType.toUpperCase(), inX + 18, cy + 13);
        if (regTxt) { ctx.textAlign = 'right'; ctx.fillText(regTxt, W - inX - 18, cy + 13); ctx.textAlign = 'left'; }
        cy += 30;

        // Painel translúcido escuro fosco para Full-Art (mantém texto 100% legível sobre a arte)
        const footReserve = c.kind === 'creature' ? 46 : 24;
        const bodyH = Math.max(60, H - inY - footReserve - cy);
        if (isFullArt) {
          ctx.fillStyle = 'rgba(10,6,18,0.74)';
          this.roundRect(ctx, inX + 10, cy, inW - 20, bodyH, 8); ctx.fill();
          ctx.strokeStyle = 'rgba(255,230,170,0.28)'; ctx.lineWidth = 1.4; ctx.stroke();
        }

        let ty = cy + (bodyDense === 2 ? 12 : 15);
        if (c.kind === 'creature') {
          const abFs = bodyDense === 2 ? 14.5 : (bodyDense === 1 ? 16.5 : 18);
          const abLh = bodyDense === 2 ? 16.5 : (bodyDense === 1 ? 18.5 : 20.5);
          const anFs = bodyDense === 2 ? 16.5 : (bodyDense === 1 ? 18.5 : 20.5);
          const adFs = bodyDense === 2 ? 18.5 : (bodyDense === 1 ? 20.5 : 22.5);
          const atFs = bodyDense === 2 ? 13.5 : (bodyDense === 1 ? 15 : 16.5);
          const atLh = bodyDense === 2 ? 15 : (bodyDense === 1 ? 17 : 18.5);
          const atkStep = bodyDense === 2 ? 18 : (bodyDense === 1 ? 20 : 23);
          const orbR = bodyDense === 2 ? 6 : 7;
          const orbGap = bodyDense === 2 ? 14 : 17;
          if (c.ab) {
            const abStart = ty - 8;
            ctx.fillStyle = isFullArt ? '#ffe08a' : '#6e1420';
            ctx.font = `700 ${abFs}px "Alegreya Sans", sans-serif`;
            const abEnd = this.wrapText(ctx, t('gift') + ': ' + G.L(c.ab.name) + ' — ' + G.abilityText(c.ab, G.lang), inX + 26, ty, inW - 44, abLh, bodyDense === 2 ? 2 : 3);
            ctx.fillStyle = isFullArt ? borderCol : ac;
            ctx.fillRect(inX + 16, abStart, 4, Math.max(18, abEnd - abStart - 2));
            ty = abEnd + (bodyDense === 2 ? 4 : 6);
          }
          (c.attacks || []).forEach((atk) => {
            if (ty > cy + bodyH - 10) return;
            let ox = inX + 22;
            (atk.cost || []).forEach((ca) => {
              const aa = G.AFF[ca] || G.AFF.neu;
              ctx.fillStyle = aa.color;
              ctx.beginPath(); ctx.arc(ox, ty, orbR, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.2; ctx.stroke();
              ox += orbGap;
            });
            ctx.fillStyle = isFullArt ? '#fff8e8' : '#1b110c';
            ctx.font = `700 ${anFs}px "Alegreya Sans", sans-serif`;
            ctx.fillText(G.L(atk.name), ox + 5, ty + 1);
            let dmgStr = atk.dmg ? String(atk.dmg) : '';
            if (atk.fx && atk.fx.some((f) => f.t === 'coins')) dmgStr = atk.dmg ? atk.dmg + '+' : atk.fx.find((f) => f.t === 'coins').v + '×';
            else if (atk.fx && atk.dmg && atk.fx.some((f) => ['perCharge', 'perDmg', 'perBench', 'tag', 'vsCond', 'vsDamaged', 'vsRace', 'coinPlus', 'twinShot', 'roulette', 'vengeance', 'perHeat'].includes(f.t))) dmgStr += '+';
            if (dmgStr) {
              ctx.textAlign = 'right'; ctx.fillStyle = isFullArt ? '#ffd978' : '#7d2018';
              ctx.font = `700 ${adFs}px "Alegreya Sans", sans-serif`;
              ctx.fillText(dmgStr, W - inX - 18, ty + 1);
              ctx.textAlign = 'left';
            }
            ty += atkStep;
            const desc = G.attackText ? G.attackText(atk, G.lang) : '';
            if (desc && ty < cy + bodyH - 8) {
              ctx.fillStyle = isFullArt ? '#e8dcc6' : '#3b2b1c'; ctx.font = `500 ${atFs}px "Alegreya Sans", sans-serif`;
              ty = this.wrapText(ctx, desc, inX + 18, ty, inW - 36, atLh, 2) + (bodyDense === 2 ? 3 : 5);
            } else {
              ty += (bodyDense === 2 ? 4 : 7);
            }
          });
          // Rodapé .cfoot (Fraqueza | Resistência | Recuo) idêntico à Collection
          const fy = H - inY - 38;
          ctx.fillStyle = isFullArt ? 'rgba(10,6,18,0.68)' : 'rgba(60,40,20,0.08)';
          this.roundRect(ctx, inX + 10, fy, inW - 20, 20, 4); ctx.fill();
          ctx.fillStyle = isFullArt ? '#dfd0b4' : '#4b3a28';
          ctx.font = '700 12px "Alegreya Sans", sans-serif';
          const wkId = G.weakOf ? G.weakOf(c) : (G.WEAK && G.WEAK[c.aff]);
          const wk = wkId ? G.L(G.AFF[wkId]) + ' +30' : '—';
          const rs = c.res && G.AFF[c.res] ? G.L(G.AFF[c.res]) + ' −20' : '—';
          ctx.fillText(t('weak').toUpperCase() + ' ' + wk, inX + 16, fy + 11);
          ctx.textAlign = 'center'; ctx.fillText(t('resist').toUpperCase() + ' ' + rs, W / 2, fy + 11);
          ctx.textAlign = 'right'; ctx.fillText(t('retreat').toUpperCase() + ' ' + (c.ret || 0), W - inX - 16, fy + 11);
          ctx.textAlign = 'left';
        } else {
          const desc = G.cardText ? G.cardText(c, G.lang) : G.L(c.text || c.flavor || '');
          ctx.fillStyle = (c.kind === 'charge' || isFullArt) ? '#f0e4cc' : '#1d140c';
          ctx.font = '600 21px "Alegreya Sans", sans-serif';
          this.wrapText(ctx, desc, inX + 20, ty + 6, inW - 40, 26, 7);
        }
        // Linha .cset (Raridade + número X/Total) idêntica à Collection
        const sy = H - inY - 12;
        ctx.fillStyle = isFullArt ? '#cbbba0' : '#6c5a43';
        ctx.font = '700 11px "Alegreya Sans", sans-serif';
        ctx.fillText('◆ ' + G.L(G.RARITY[c.rarity]).toUpperCase(), inX + 14, sy);
        ctx.textAlign = 'right';
        ctx.fillText((G.CARD_ORDER.indexOf(cardId) + 1) + '/' + G.CARD_ORDER.length, W - inX - 14, sy);
        ctx.textAlign = 'left';
      }
    }
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
    wrapText(ctx, text, x, y, maxW, lh, maxLines) {
      const words = String(text || '').split(/\s+/);
      let line = '', lines = 0;
      for (let i = 0; i < words.length; i++) {
        const test = line ? line + ' ' + words[i] : words[i];
        if (ctx.measureText(test).width > maxW && line) {
          ctx.fillText(line, x, y);
          y += lh; lines++;
          if (lines >= maxLines - 1) {
            let rest = words.slice(i).join(' ');
            while (rest.length > 4 && ctx.measureText(rest + '…').width > maxW) rest = rest.slice(0, -1);
            ctx.fillText(rest + (words.length > i + 1 ? '…' : ''), x, y);
            return y + lh;
          }
          line = words[i];
        } else line = test;
      }
      if (line) { ctx.fillText(line, x, y); y += lh; }
      return y;
    }
    getStaticCardTex(cardId) {
      if (this.cardCache.has(cardId)) return this.cardCache.get(cardId);
      const canvas = document.createElement('canvas'); canvas.width = 768; canvas.height = 1074;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      const paint = () => { ctx.setTransform(1.5, 0, 0, 1.5, 0, 0); this.drawCardFace(ctx, 512, 716, cardId, null); };
      paint();
      const tex = this.makeTex(canvas);
      const c = G.CARDS[cardId];
      if (c) {
        const rec = this.loadImg(G.artUrl(c.art));
        if (!rec.ready) {
          rec.cbs.push(() => { paint(); tex.needsUpdate = true; });
        }
      }
      this.cardCache.set(cardId, tex);
      return tex;
    }
    getLiveCardTex(uid, cardId, live) {
      const sig = live
        ? `${cardId}|${live.leftHp}/${live.maxHp}|${(live.att || []).join(',')}|${(live.badges || []).map((b) => b.txt).join(',')}|h:${live.heat || 0}/${live.maxHeat || 0}`
        : `static:${cardId}`;
      let rec = this.liveCache.get(uid);
      if (rec && rec.sig === sig) return rec.tex;
      if (!rec) {
        const canvas = document.createElement('canvas'); canvas.width = 768; canvas.height = 1074;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        const tex = this.makeTex(canvas);
        rec = { canvas, ctx, tex, sig: '' };
        this.liveCache.set(uid, rec);
      }
      rec.sig = sig;
      rec.ctx.setTransform(1.5, 0, 0, 1.5, 0, 0);
      this.drawCardFace(rec.ctx, 512, 716, cardId, live);
      rec.tex.needsUpdate = true;
      const c = G.CARDS[cardId];
      if (c) {
        const imgRec = this.loadImg(G.artUrl(c.art));
        if (!imgRec.ready) {
          imgRec.cbs.push(() => {
            if (this.liveCache.get(uid) === rec) {
              rec.ctx.setTransform(1.5, 0, 0, 1.5, 0, 0);
              this.drawCardFace(rec.ctx, 512, 716, cardId, live);
              rec.tex.needsUpdate = true;
            }
          });
        }
      }
      return rec.tex;
    }
    dispose() {
      this.cardCache.forEach((tx) => tx.dispose());
      this.liveCache.forEach((r) => r.tex.dispose());
      this.relicCache.forEach((tx) => tx.dispose());
      [this.backTex, this.sideStackTex, this.glowTex, this.ringTex, this.auraTex, this.fieldAuraTex, this.hexShieldTex, this.sonarTex, this._ui_fx_skull, this._ui_coin_sun, this._ui_coin_moon].forEach((tx) => tx && tx.dispose());
      this.cardCache.clear();
      this.liveCache.clear();
      this.relicCache.clear();
    }
  }

  // ==================== ENTIDADE CARTA 3D ====================
  class Card3D {
    constructor(scene, texFac, uid, cardId, opts) {
      this.scene = scene;
      this.texFac = texFac;
      this.uid = uid;
      this.cardId = cardId;
      this.isActive = !!(opts && opts.active);
      this.faceDown = !!(opts && opts.faceDown);
      this.zone = (opts && opts.zone) || 'board';
      this.owner = (opts && opts.owner) || 0;
      this.isPlayable = false;
      this.isPick = false;
      this.isHint = false;
      this.hovered = false;
      this.dragging = false;

      const c = G.CARDS[cardId] || {};
      const A = G.AFF[c.aff] || G.AFF.neu;
      this.isLegend = !!(c.legend || c.rarity === 'L');
      const edgeCol = this.isLegend ? 0xffd978 : hexToInt(c.kind === 'creature' ? A.color : ((KIND_COLORS[c.kind] || [0, A.color])[1] || A.color));

      const initTex = texFac.getStaticCardTex(cardId);
      this.edgeMat = new THREE.MeshStandardMaterial({
        color: edgeCol, metalness: 0.65, roughness: 0.34, fog: false,
        emissive: new THREE.Color(edgeCol), emissiveIntensity: 0.12
      });
      // Material nítido fosco-acetinado nas faces das cartas: zero estouro de branco, letras 100% legíveis!
      this.frontMat = new THREE.MeshStandardMaterial({
        map: initTex, roughness: 0.92, metalness: 0.0, fog: false
      });
      this.backMat = new THREE.MeshStandardMaterial({
        map: texFac.getBackTex(), roughness: 0.78, metalness: 0.08, fog: false
      });

      const w = this.isActive ? AW : CW, h = this.isActive ? AH : CH, th = this.isActive ? AT : CT;
      this.geo = new THREE.BoxGeometry(w, th, h);
      // Faces de BoxGeometry: +X, -X, +Y (frente!), -Y (verso!), +Z, -Z
      this.mesh = new THREE.Mesh(this.geo, [this.edgeMat, this.edgeMat, this.frontMat, this.backMat, this.edgeMat, this.edgeMat]);
      this.mesh.castShadow = true;
      this.mesh.receiveShadow = true;
      this.mesh.userData = { card3d: this, uid };

      // Moldura luminosa suave com bordas esfumaçadas (sem retângulo chapado!)
      const auraGeo = new THREE.PlaneGeometry(w + 0.62, h + 0.68);
      auraGeo.rotateX(-Math.PI / 2);
      this.auraMat = new THREE.MeshBasicMaterial({
        map: texFac.getAuraTex(), color: 0xffd978, transparent: true, opacity: 0, side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false
      });
      this.auraMesh = new THREE.Mesh(auraGeo, this.auraMat);
      this.auraMesh.position.y = -th * 0.55;
      this.mesh.add(this.auraMesh);

      // Medalhão 3D brilhante de Relíquia (com arte real + hover de detalhes!)
      this.relicGroup = null;
      this.relicMesh = null;
      this.relicGlow = null;
      this.relicHovered = false;
      this.relicCardId = null;

      // Efeitos luminosos 3D persistentes de Condições & Status (Veneno, Queimadura, Guarda, Força, Transe, Atordoado...)
      this.statusGroup = new THREE.Group();
      this.mesh.add(this.statusGroup);
      this.statusSig = '';
      this.statusParts = [];
      // Etiqueta flutuante 3D legível de longe (Weak / Expose / Guarda / Condições múltiplas)
      this.badgeSprite = null;
      this.badgeTex = null;
      this.badgeSig = '';
      // Camada 2D translúcida de respingos sutis sobre a carta em golpes fortes
      this.cardBloodMesh = null;

      // Transform alvo + animação suave com arco parabólico 3D
      this.targetPos = new THREE.Vector3();
      this.targetRot = new THREE.Euler(0, 0, 0, 'YXZ');
      this.targetScale = new THREE.Vector3(1, 1, 1);
      this.anim = null;
      this.shakeAmt = 0;
      this.shakeUntil = 0;
      this.lungeOffset = new THREE.Vector3();
      this.pulseUntil = 0;
      this.pulseColor = new THREE.Color(0xffd978);

      this.mesh.rotation.order = 'YXZ';
      // Brilho cortante percorrendo a borda das cartas Lendárias de tempos em tempos!
      if (this.isLegend) {
        const gTex = texFac.getGlowTex();
        const headMat = new THREE.SpriteMaterial({
          map: gTex, color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
        });
        const tailMat = new THREE.SpriteMaterial({
          map: gTex, color: 0xffd978, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
        });
        const headSp = new THREE.Sprite(headMat); headSp.scale.set(0.46, 0.46, 1);
        const tailSp = new THREE.Sprite(tailMat); tailSp.scale.set(0.68, 0.68, 1);
        this.mesh.add(headSp); this.mesh.add(tailSp);
        this.legendGlint = { headSp, headMat, tailSp, tailMat, phase: Math.random() * 3800 };
      }
      scene.add(this.mesh);
    }
    setSize(active) {
      if (this.isActive === !!active) return;
      this.isActive = !!active;
      const w = this.isActive ? AW : CW, h = this.isActive ? AH : CH, th = this.isActive ? AT : CT;
      this.geo.dispose();
      this.geo = new THREE.BoxGeometry(w, th, h);
      this.mesh.geometry = this.geo;
      this.auraMesh.geometry.dispose();
      const ag = new THREE.PlaneGeometry(w + 0.62, h + 0.68);
      ag.rotateX(-Math.PI / 2);
      this.auraMesh.geometry = ag;
      this.auraMesh.position.y = -th * 0.55;
      if (this.relicGroup) this.relicGroup.position.set(w * 0.34, th * 0.5 + 0.08, -h * 0.04);
    }
    setTexture(tex) {
      if (this.frontMat.map !== tex) {
        this.frontMat.map = tex;
        this.frontMat.needsUpdate = true;
      }
    }
    setRelic(relicUid, relicCardId) {
      if (this.relicCardId === (relicCardId || null)) return;
      this.clearRelic();
      if (!relicCardId) return;
      this.relicCardId = relicCardId;
      const w = this.isActive ? AW : CW, h = this.isActive ? AH : CH, th = this.isActive ? AT : CT;
      const grp = new THREE.Group();
      grp.position.set(w * 0.34, th * 0.5 + 0.08, -h * 0.04);

      // Halo luminoso pulsante ao redor da arte da Relíquia
      const glowMat = new THREE.SpriteMaterial({
        map: this.texFac.getGlowTex(), color: 0xff8ad4,
        transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
      });
      const glowSp = new THREE.Sprite(glowMat);
      glowSp.scale.set(1.48, 1.48, 1);
      glowSp.position.y = 0.01;
      grp.add(glowSp);

      // Anel rúnico brilhante giratório
      const rGeo = new THREE.PlaneGeometry(1.16, 1.16); rGeo.rotateX(-Math.PI / 2);
      const rMat = new THREE.MeshBasicMaterial({
        map: this.texFac.getRingTex(), color: 0xffe08a,
        transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
      });
      const rMesh = new THREE.Mesh(rGeo, rMat);
      rMesh.position.y = 0.015;
      grp.add(rMesh);

      // Medalhão 3D com a arte real da Relíquia (clicável e com hover!)
      const mGeo = new THREE.CircleGeometry(0.45, 32); mGeo.rotateX(-Math.PI / 2);
      const mMat = new THREE.MeshBasicMaterial({
        map: this.texFac.getRelicBadgeTex(relicCardId), transparent: true, fog: false
      });
      const mMesh = new THREE.Mesh(mGeo, mMat);
      mMesh.position.y = 0.035;
      mMesh.userData = { isRelicBadge: true, relicUid, relicCardId, hostUid: this.uid, card3d: this };
      grp.add(mMesh);

      this.mesh.add(grp);
      this.relicGroup = grp;
      this.relicMesh = mMesh;
      this.relicGlow = glowSp;
      this.relicRing = rMesh;
    }
    clearRelic() {
      if (!this.relicGroup) return;
      this.mesh.remove(this.relicGroup);
      this.relicGroup.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
      this.relicGroup = null; this.relicMesh = null; this.relicGlow = null; this.relicRing = null;
      this.relicCardId = null; this.relicHovered = false;
    }
    setStatuses(keys) {
      const list = (keys || []).slice().sort();
      const sig = list.join(',');
      if (this.statusSig === sig) return;
      this.clearStatuses();
      this.statusSig = sig;
      if (!list.length) return;

      const w = this.isActive ? AW : CW, h = this.isActive ? AH : CH;
      const gTex = this.texFac.getGlowTex();
      const rTex = this.texFac.getRingTex();
      const addSprite = (col, sc) => {
        const mat = new THREE.SpriteMaterial({ map: gTex, color: col, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
        const sp = new THREE.Sprite(mat); sp.scale.set(sc, sc, 1);
        this.statusGroup.add(sp);
        return { sp, mat };
      };
      const addRing = (col, rx, rz, y) => {
        const geo = new THREE.PlaneGeometry(rx, rz); geo.rotateX(-Math.PI / 2);
        const mat = new THREE.MeshBasicMaterial({ map: rTex, color: col, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
        const m = new THREE.Mesh(geo, mat); m.position.y = y;
        this.statusGroup.add(m);
        return { m, geo, mat };
      };

      const has = (k) => list.includes(k);

      // 1. VENENO: muito mais verde e nocivo — duplo anel ácido + bolhas 3D venenosas + névoa tóxica verde-neon
      if (has('poison')) {
        const ring = addRing(0x39ff14, w + 0.68, h + 0.68, 0.04);
        const ring2 = addRing(0x16a34a, w + 0.36, h + 0.36, 0.055);
        const wisps = [];
        for (let i = 0; i < 12; i++) wisps.push({ ...addSprite(i % 3 === 0 ? 0x39ff14 : (i % 3 === 1 ? 0xa3ff00 : 0x16a34a), 0.56), ph: i * 0.52, ang: (i / 12) * Math.PI * 2 });
        const bubbles = [];
        const bGeo = new THREE.SphereGeometry(0.11, 10, 10);
        for (let i = 0; i < 7; i++) {
          const bMat = new THREE.MeshBasicMaterial({ color: i % 2 ? 0x39ff14 : 0xa3ff00, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
          const bm = new THREE.Mesh(bGeo, bMat);
          this.statusGroup.add(bm);
          bubbles.push({ m: bm, geo: bGeo, mat: bMat, ph: i * 0.73, ox: (Math.random() - 0.5) * w * 0.72, oz: (Math.random() - 0.5) * h * 0.72 });
        }
        this.statusParts.push({ kind: 'poison', ring, ring2, wisps, bubbles, w, h });
      }
      // 2. QUEIMADURA: chamas alaranjado-rubras intensas + brasas subindo pelas bordas
      if (has('burn')) {
        const ring = addRing(0xff4500, w + 0.62, h + 0.62, 0.05);
        const wisps = [];
        for (let i = 0; i < 14; i++) wisps.push({ ...addSprite(i % 3 === 0 ? 0xff2a00 : (i % 3 === 1 ? 0xff7a18 : 0xffe066), 0.54), ph: i * 0.45, side: i % 2 ? 1 : -1, zf: ((i % 7) / 6 - 0.5) * h * 0.88 });
        this.statusParts.push({ kind: 'burn', ring, wisps, w, h });
      }
      // 3. TRANSE: 3 anéis hipnóticos azul-violeta contra-rotativos flutuando
      if (has('trance')) {
        const r1 = addRing(0x7c9bff, w * 1.2, w * 1.2, 0.22);
        const r2 = addRing(0xc4b5fd, w * 0.88, w * 0.88, 0.50);
        const r3 = addRing(0x4f46e5, w * 0.58, w * 0.58, 0.76);
        this.statusParts.push({ kind: 'trance', r1, r2, r3 });
      }
      // 4. ATORDOADO: halo elétrico dourado + faíscas rápidas orbitando no topo
      if (has('stun')) {
        const ring = addRing(0xffe033, w * 0.96, w * 0.96, 0.56);
        const stars = [];
        for (let i = 0; i < 8; i++) stars.push({ ...addSprite(i % 2 ? 0xffe033 : 0xffffff, 0.42), ph: (i / 8) * Math.PI * 2 });
        this.statusParts.push({ kind: 'stun', ring, stars, w, h });
      }
      // 5. LOUCURA: duplo vórtice errático magenta-roxo pulsante
      if (has('madness')) {
        const ring = addRing(0xd946ef, w + 0.68, h + 0.68, 0.08);
        const ring2 = addRing(0x7e22ce, w * 0.85, h * 0.85, 0.28);
        const wisps = [];
        for (let i = 0; i < 10; i++) wisps.push({ ...addSprite(i % 2 ? 0xe040ff : 0xff2c88, 0.48), ph: i * 0.68 });
        this.statusParts.push({ kind: 'madness', ring, ring2, wisps, w, h });
      }
      // 6. FORÇA / ATAQUE+: aura flamejante rubro-dourada nas laterais (sem cobrir o rosto da carta!)
      if (has('force') || has('atk')) {
        const ring = addRing(0xff5a22, w + 0.72, h + 0.72, 0.04);
        ring.mat.opacity = 0.42;
        const wisps = [];
        for (let i = 0; i < 6; i++) wisps.push({ ...addSprite(i % 2 ? 0xff4c24 : 0xffcf58, 0.36), ph: i * 1.04, ang: (i / 6) * Math.PI * 2 });
        this.statusParts.push({ kind: 'force', ring, wisps, w, h });
      }
      // 7. GUARDA / ÉGIDE / PROTEÇÃO: barreira energética lisa com padrão hexagonal perfeitamente alinhada às bordas da carta!
      if (has('guard') || has('aegis') || has('ward')) {
        const shieldCol = has('aegis') ? 0xffdc78 : 0x52dcff;
        const sw = w + 0.24, sh = h + 0.24;
        // Cúpula retangular suave (paraboloide gentil perfeitamente centrado sobre os 4 cantos da carta, zero wireframe!)
        const domeGeo = new THREE.PlaneGeometry(sw, sh, 16, 20);
        domeGeo.rotateX(-Math.PI / 2);
        const posA = domeGeo.attributes.position;
        for (let vi = 0; vi < posA.count; vi++) {
          const nx = posA.getX(vi) / (sw * 0.5);
          const nz = posA.getZ(vi) / (sh * 0.5);
          const arch = Math.max(0, (1 - nx * nx) * (1 - nz * nz));
          posA.setY(vi, 0.08 + arch * 0.34);
        }
        domeGeo.computeVertexNormals();
        const domeMat = new THREE.MeshBasicMaterial({
          map: this.texFac.getHexShieldTex(), color: shieldCol,
          transparent: true, opacity: 0.62, side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending, depthWrite: false, fog: false
        });
        const dome = new THREE.Mesh(domeGeo, domeMat);
        dome.position.set(0, 0, 0);
        this.statusGroup.add(dome);
        // Base luminosa retangular alinhada na pedra exatamente sob a carta
        const baseGeo = new THREE.PlaneGeometry(sw + 0.32, sh + 0.32); baseGeo.rotateX(-Math.PI / 2);
        const baseMat = new THREE.MeshBasicMaterial({
          map: this.texFac.getAuraTex(), color: shieldCol,
          transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
        });
        const baseM = new THREE.Mesh(baseGeo, baseMat);
        baseM.position.set(0, 0.01, 0);
        this.statusGroup.add(baseM);
        this.statusParts.push({ kind: 'guard', dome, domeGeo, domeMat, ring: { m: baseM, geo: baseGeo, mat: baseMat } });
      }
      // 8. SELADO / SEM RECUO / EXAUSTO: anel carmesim travado no perímetro
      if (has('noRetreat') || has('noAtk')) {
        const ring = addRing(0xff3e64, w + 0.42, h + 0.42, 0.09);
        this.statusParts.push({ kind: 'seal', ring });
      }
      // 9. ENFRAQUECIDO / EXPOSTO: motas pálidas descendentes de vulnerabilidade
      if (has('feeble') || has('expose')) {
        const wisps = [];
        for (let i = 0; i < 6; i++) wisps.push({ ...addSprite(has('expose') ? 0xff6688 : 0xa5b4ff, 0.36), ph: i * 1.05, ang: (i / 6) * Math.PI * 2 });
        this.statusParts.push({ kind: 'debuff', wisps, w, h });
      }
    }
    clearStatuses() {
      this.statusParts.forEach((p) => {
        if (p.ring) { this.statusGroup.remove(p.ring.m); p.ring.geo.dispose(); p.ring.mat.dispose(); }
        if (p.r1) { this.statusGroup.remove(p.r1.m); p.r1.geo.dispose(); p.r1.mat.dispose(); }
        if (p.r2) { this.statusGroup.remove(p.r2.m); p.r2.geo.dispose(); p.r2.mat.dispose(); }
        if (p.dome) { this.statusGroup.remove(p.dome); p.domeGeo.dispose(); p.domeMat.dispose(); }
        (p.wisps || p.stars || []).forEach((w) => { this.statusGroup.remove(w.sp); w.mat.dispose(); });
        (p.bubbles || []).forEach((b) => { this.statusGroup.remove(b.m); b.mat.dispose(); });
        if (p.bubbles && p.bubbles[0]) p.bubbles[0].geo.dispose();
        if (p.ring2) { this.statusGroup.remove(p.ring2.m); p.ring2.geo.dispose(); p.ring2.mat.dispose(); }
        if (p.r3) { this.statusGroup.remove(p.r3.m); p.r3.geo.dispose(); p.r3.mat.dispose(); }
      });
      this.statusParts = [];
      this.statusSig = '';
    }
    setStatusBadges(badges) {
      const list = (badges || []).slice(0, 6);
      const sig = list.map((b) => (b.ico || '') + b.txt + (b.col || '')).join('|');
      if (this.badgeSig === sig) return;
      this.badgeSig = sig;
      if (this.badgeSprite) {
        this.mesh.remove(this.badgeSprite);
        this.badgeSprite.material.dispose();
        this.badgeSprite = null;
      }
      if (this.badgeTex) { this.badgeTex.dispose(); this.badgeTex = null; }
      if (!list.length) return;

      const W = 768, H = list.length > 3 ? 176 : 96;
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, W, H);
      ctx.font = '800 34px "Alegreya Sans", sans-serif';
      ctx.textBaseline = 'middle';
      const rows = list.length > 3 ? [list.slice(0, 3), list.slice(3, 6)] : [list];
      const padX = 22, gap = 14, pillH = 66, rowGap = 16;
      const startY = (H - (rows.length * pillH + (rows.length - 1) * rowGap)) / 2;

      rows.forEach((row, rIdx) => {
        const items = row.map((b) => {
          const label = ((b.ico ? b.ico + ' ' : '') + b.txt).trim();
          const w = Math.min(242, Math.max(118, ctx.measureText(label).width + padX * 2));
          return { b, label, w };
        });
        const totalW = items.reduce((s, it) => s + it.w, 0) + gap * (items.length - 1);
        let x = (W - totalW) / 2;
        const y = startY + rIdx * (pillH + rowGap);
        items.forEach(({ b, label, w }) => {
          ctx.save();
          ctx.fillStyle = b.bg || 'rgba(18,12,28,0.95)';
          const r = pillH / 2;
          ctx.beginPath();
          ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y);
          ctx.quadraticCurveTo(x + w, y, x + w, y + r);
          ctx.quadraticCurveTo(x + w, y + pillH, x + w - r, y + pillH);
          ctx.lineTo(x + r, y + pillH);
          ctx.quadraticCurveTo(x, y + pillH, x, y + r);
          ctx.quadraticCurveTo(x, y, x + r, y);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = b.col || '#ffd978';
          ctx.lineWidth = 5;
          ctx.stroke();
          ctx.fillStyle = b.col || '#fff5dc';
          ctx.textAlign = 'center';
          ctx.fillText(label, x + w / 2, y + pillH / 2 + 1, w - 24);
          ctx.restore();
          x += w + gap;
        });
      });

      const tex = new THREE.CanvasTexture(cv);
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false });
      const sp = new THREE.Sprite(mat);
      const sw = this.isActive ? 3.25 : 2.75;
      const sh = sw * (H / W);
      sp.scale.set(sw, sh, 1);
      sp.position.set(0, this.isActive ? 1.15 : 0.92, -(this.isActive ? AH : CH) * 0.42);
      sp.renderOrder = 35;
      this.mesh.add(sp);
      this.badgeSprite = sp;
      this.badgeTex = tex;
    }
    updateStatuses(now) {
      const tt = now * 0.001;
      for (let i = 0; i < this.statusParts.length; i++) {
        const p = this.statusParts[i];
        if (p.kind === 'poison') {
          p.ring.m.rotation.y = tt * 0.85;
          p.ring.mat.opacity = 0.52 + 0.32 * Math.sin(tt * 3.6);
          if (p.ring2) { p.ring2.m.rotation.y = -tt * 1.25; p.ring2.mat.opacity = 0.42 + 0.25 * Math.cos(tt * 4.2); }
          p.wisps.forEach((w) => {
            const c = (tt * 0.72 + w.ph) % 1;
            const rad = 0.65 + Math.sin(c * Math.PI) * 0.38;
            w.sp.position.set(Math.cos(w.ang + tt * 1.1) * p.w * 0.44 * rad, 0.08 + c * 1.45, Math.sin(w.ang + tt * 1.1) * p.h * 0.44 * rad);
            const sc = 0.42 + Math.sin(c * Math.PI) * 0.36;
            w.sp.scale.set(sc, sc, 1);
            w.mat.opacity = Math.sin(c * Math.PI) * 0.92;
          });
          (p.bubbles || []).forEach((b) => {
            const c = (tt * 0.88 + b.ph) % 1;
            b.m.position.set(b.ox + Math.sin(tt * 4 + b.ph) * 0.08, 0.08 + c * 1.18, b.oz);
            const sc = c < 0.85 ? (0.45 + c * 1.05) : Math.max(0.05, (1 - c) * 9);
            b.m.scale.setScalar(sc);
            b.mat.opacity = Math.sin(c * Math.PI) * 0.86;
          });
        } else if (p.kind === 'burn') {
          p.ring.mat.opacity = 0.55 + 0.32 * Math.sin(tt * 10.5);
          p.wisps.forEach((w) => {
            const c = (tt * 1.4 + w.ph) % 1;
            w.sp.position.set(w.side * (p.w * 0.48 + Math.sin(tt * 12 + w.ph) * 0.1), 0.08 + c * 1.55, w.zf);
            const sc = (1 - c * 0.58) * 0.62;
            w.sp.scale.set(sc, sc * 1.35, 1);
            w.mat.opacity = Math.sin(c * Math.PI) * 0.96;
          });
        } else if (p.kind === 'trance') {
          p.r1.m.rotation.y = tt * 1.15;
          p.r2.m.rotation.y = -tt * 1.75;
          p.r1.m.position.y = 0.22 + Math.sin(tt * 2.2) * 0.09;
          p.r2.m.position.y = 0.50 + Math.cos(tt * 2.6) * 0.10;
          p.r1.mat.opacity = 0.58 + 0.24 * Math.sin(tt * 2.5);
          p.r2.mat.opacity = 0.52 + 0.26 * Math.cos(tt * 3.0);
          if (p.r3) { p.r3.m.rotation.y = tt * 2.3; p.r3.m.position.y = 0.78 + Math.sin(tt * 3.1) * 0.08; p.r3.mat.opacity = 0.45 + 0.25 * Math.sin(tt * 3.5); }
        } else if (p.kind === 'stun') {
          if (p.ring) { p.ring.m.rotation.y = tt * 5.2; p.ring.mat.opacity = 0.35 + 0.35 * Math.abs(Math.sin(tt * 14)); }
          p.stars.forEach((s) => {
            const a = s.ph + tt * 4.4;
            s.sp.position.set(Math.cos(a) * p.w * 0.44, 0.62 + Math.sin(a * 2) * 0.16, -p.h * 0.20 + Math.sin(a) * 0.46);
            const sc = 0.38 + 0.18 * Math.sin(tt * 14 + s.ph);
            s.sp.scale.set(sc, sc, 1);
          });
        } else if (p.kind === 'madness') {
          p.ring.m.rotation.y = -tt * 2.4;
          p.ring.mat.opacity = 0.48 + 0.38 * Math.abs(Math.sin(tt * 5.5));
          if (p.ring2) { p.ring2.m.rotation.y = tt * 3.2; p.ring2.mat.opacity = 0.38 + 0.3 * Math.abs(Math.cos(tt * 6.2)); }
          p.wisps.forEach((w) => {
            const a = w.ph + tt * 3.0;
            w.sp.position.set(Math.cos(a * 1.7) * p.w * 0.50, 0.20 + Math.abs(Math.sin(tt * 4.5 + w.ph)) * 0.95, Math.sin(a * 1.3) * p.h * 0.46);
          });
        } else if (p.kind === 'force') {
          p.ring.m.rotation.y = tt * 1.1;
          p.ring.mat.opacity = 0.28 + 0.18 * Math.sin(tt * 4.0);
          p.wisps.forEach((w) => {
            const c = (tt * 1.0 + w.ph) % 1;
            w.sp.position.set(Math.cos(w.ang) * p.w * 0.54, 0.1 + c * 1.35, Math.sin(w.ang) * p.h * 0.52);
            w.mat.opacity = Math.sin(c * Math.PI) * 0.68;
          });
        } else if (p.kind === 'guard') {
          const pulse = 0.5 + 0.5 * Math.sin(tt * 2.6);
          p.dome.position.y = 0.02 + pulse * 0.04;
          p.domeMat.opacity = 0.52 + pulse * 0.2;
          p.ring.mat.opacity = 0.3 + pulse * 0.18;
        } else if (p.kind === 'seal') {
          p.ring.mat.opacity = 0.45 + 0.28 * Math.sin(tt * 4.5);
        } else if (p.kind === 'debuff') {
          p.wisps.forEach((w) => {
            const c = (tt * 0.8 + w.ph) % 1;
            w.sp.position.set(Math.cos(w.ang) * p.w * 0.4, lerp(1.1, 0.08, c), Math.sin(w.ang) * p.h * 0.4);
            w.mat.opacity = Math.sin(c * Math.PI) * 0.78;
          });
        }
      }
      // Pulso brilhante do medalhão da Relíquia
      if (this.relicGroup) {
        const pulse = 0.5 + 0.5 * Math.sin(tt * 3.8);
        const sc = this.relicHovered ? 1.32 : (1.0 + pulse * 0.07);
        this.relicGroup.scale.setScalar(lerp(this.relicGroup.scale.x, sc, 0.24));
        if (this.relicGlow) {
          const gs = (this.relicHovered ? 1.85 : 1.35) + pulse * 0.28;
          this.relicGlow.scale.set(gs, gs, 1);
          this.relicGlow.material.opacity = this.relicHovered ? 0.98 : (0.58 + pulse * 0.3);
        }
        if (this.relicRing) this.relicRing.rotation.y = tt * 1.4;
      }
    }
    snapTo(pos, rot, scale) {
      this.targetPos.copy(pos);
      this.targetRot.copy(rot);
      if (scale) this.targetScale.copy(scale);
      this.mesh.position.copy(pos);
      this.mesh.rotation.copy(rot);
      this.mesh.scale.copy(this.targetScale);
      this.anim = null;
    }
    flyTo(pos, rot, scale, dur, arcH) {
      const moved = this.targetPos.distanceTo(pos) > 0.03
        || Math.abs(this.targetRot.x - rot.x) > 0.02
        || Math.abs(this.targetRot.y - rot.y) > 0.02
        || Math.abs(this.targetRot.z - rot.z) > 0.02
        || (scale && this.targetScale.distanceTo(scale) > 0.02);
      this.targetPos.copy(pos);
      this.targetRot.copy(rot);
      if (scale) this.targetScale.copy(scale);
      if (!moved && !this.anim) return;
      this.anim = {
        fromPos: this.mesh.position.clone(),
        fromRot: this.mesh.rotation.clone(),
        fromScale: this.mesh.scale.clone(),
        t0: performance.now(),
        dur: Math.max(120, dur || 360),
        arcH: arcH != null ? arcH : (this.mesh.position.distanceTo(pos) > 1.8 ? 1.85 : 0.35)
      };
    }
    update(now) {
      if (this.dragging) return;
      let px, py, pz, rx, ry, rz, sx, sy, sz;
      if (this.anim) {
        const k = clamp((now - this.anim.t0) / this.anim.dur, 0, 1);
        const e = easeOutCubic(k);
        px = lerp(this.anim.fromPos.x, this.targetPos.x, e);
        py = lerp(this.anim.fromPos.y, this.targetPos.y, e) + Math.sin(k * Math.PI) * this.anim.arcH;
        pz = lerp(this.anim.fromPos.z, this.targetPos.z, e);
        rx = lerp(this.anim.fromRot.x, this.targetRot.x, e);
        ry = lerp(this.anim.fromRot.y, this.targetRot.y, e);
        rz = lerp(this.anim.fromRot.z, this.targetRot.z, e);
        sx = lerp(this.anim.fromScale.x, this.targetScale.x, e);
        sy = lerp(this.anim.fromScale.y, this.targetScale.y, e);
        sz = lerp(this.anim.fromScale.z, this.targetScale.z, e);
        if (k >= 1) this.anim = null;
      } else {
        // Suavização contínua (hover lift + flutuação leve de cartas jogáveis)
        const hoverY = this.hovered ? (this.zone === 'hand' ? 1.05 : 0.36) : 0;
        const hoverZ = this.hovered && this.zone === 'hand' ? -0.68 : 0;
        const hoverScale = this.hovered ? (this.zone === 'hand' ? 1.22 : 1.06) : 1.0;
        const floatY = (this.zone === 'hand' && this.isPlayable && !this.hovered) ? (0.14 + Math.sin(now * 0.004 + this.targetPos.x) * 0.06) : 0;
        const tx = this.targetPos.x;
        const ty = this.targetPos.y + hoverY + floatY;
        const tz = this.targetPos.z + hoverZ;
        const trx = this.hovered && this.zone === 'hand' ? 0.86 : this.targetRot.x;
        const try_ = this.hovered && this.zone === 'hand' ? 0 : this.targetRot.y;
        const trz = this.hovered && this.zone === 'hand' ? 0 : this.targetRot.z;
        const k = 0.22;
        px = lerp(this.mesh.position.x, tx, k);
        py = lerp(this.mesh.position.y, ty, k);
        pz = lerp(this.mesh.position.z, tz, k);
        rx = lerp(this.mesh.rotation.x, trx, k);
        ry = lerp(this.mesh.rotation.y, try_, k);
        rz = lerp(this.mesh.rotation.z, trz, k);
        sx = lerp(this.mesh.scale.x, this.targetScale.x * hoverScale, k);
        sy = lerp(this.mesh.scale.y, this.targetScale.y * hoverScale, k);
        sz = lerp(this.mesh.scale.z, this.targetScale.z * hoverScale, k);
      }
      // Tremor de impacto + investida corpo-a-corpo
      if (now < this.shakeUntil) {
        const amp = this.shakeAmt * ((this.shakeUntil - now) / 340);
        px += (Math.random() - 0.5) * amp;
        pz += (Math.random() - 0.5) * amp;
        ry += (Math.random() - 0.5) * amp * 0.4;
      }
      this.mesh.position.set(px + this.lungeOffset.x, py + this.lungeOffset.y, pz + this.lungeOffset.z);
      this.mesh.rotation.set(rx, ry, rz);
      this.mesh.scale.set(sx, sy, sz);

      // Aura luminosa (alvo, mentor hint, jogável, pulso divino/carga)
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.0065);
      if (now < this.pulseUntil) {
        this.auraMat.color.copy(this.pulseColor);
        this.auraMat.opacity = 0.75 * ((this.pulseUntil - now) / 760);
        this.edgeMat.emissive.copy(this.pulseColor);
        this.edgeMat.emissiveIntensity = 0.85 * ((this.pulseUntil - now) / 760);
      } else if (this.isPick) {
        this.auraMat.color.setHex(0x63f5ff);
        this.auraMat.opacity = 0.42 + pulse * 0.34;
        this.edgeMat.emissive.setHex(0x63f5ff);
        this.edgeMat.emissiveIntensity = 0.45 + pulse * 0.35;
      } else if (this.isHint) {
        this.auraMat.color.setHex(0x8cff70);
        this.auraMat.opacity = 0.38 + pulse * 0.32;
        this.edgeMat.emissive.setHex(0x8cff70);
        this.edgeMat.emissiveIntensity = 0.4 + pulse * 0.3;
      } else if (this.isPlayable || this.hovered) {
        this.auraMat.color.setHex(0xffd978);
        this.auraMat.opacity = this.hovered ? 0.58 : (0.22 + pulse * 0.22);
        this.edgeMat.emissive.setHex(0xd8b468);
        this.edgeMat.emissiveIntensity = this.hovered ? 0.55 : 0.24;
      } else {
        this.auraMat.opacity = 0;
        this.edgeMat.emissiveIntensity = 0.14;
      }
      // Brilho cortante percorrendo o perímetro da borda das cartas Lendárias periodicamente
      if (this.legendGlint && !this.faceDown) {
        const cyc = ((now + this.legendGlint.phase) % 3800) / 3800;
        if (cyc < 0.78) {
          const p = cyc / 0.78;
          const fade = p < 0.1 ? p / 0.1 : (p > 0.88 ? (1 - p) / 0.12 : 1);
          const w = (this.isActive ? AW : CW) * 0.5;
          const h = (this.isActive ? AH : CH) * 0.5;
          const yTop = (this.isActive ? AT : CT) * 0.5 + 0.025;
          const ptOnBorder = (u) => {
            const uu = ((u % 1) + 1) % 1;
            const perim = 4 * (w + h);
            let d = uu * perim;
            if (d < 2 * w) return [lerp(-w, w, d / (2 * w)), -h];
            d -= 2 * w;
            if (d < 2 * h) return [w, lerp(-h, h, d / (2 * h))];
            d -= 2 * h;
            if (d < 2 * w) return [lerp(w, -w, d / (2 * w)), h];
            d -= 2 * w;
            return [-w, lerp(h, -h, d / (2 * h))];
          };
          const [hx, hz] = ptOnBorder(p);
          const [tx, tz] = ptOnBorder(p - 0.032);
          this.legendGlint.headSp.position.set(hx, yTop, hz);
          this.legendGlint.tailSp.position.set(tx, yTop, tz);
          this.legendGlint.headMat.opacity = 0.96 * fade;
          this.legendGlint.tailMat.opacity = 0.68 * fade;
        } else {
          this.legendGlint.headMat.opacity = 0;
          this.legendGlint.tailMat.opacity = 0;
        }
      }
      this.updateStatuses(now);
    }
    // Marca 2D fina e translúcida de sangue/óleo sobre a face da carta (proporcional ao dano, nunca opaca!)
    addCardBlood(dmg, kind) {
      if ((G.goreOn && !G.goreOn()) || (dmg || 0) < 30) return;
      kind = kind || 'red';
      const isOil = kind === 'oil';
      const pal = (G.BLOOD_PAL && G.BLOOD_PAL[kind]) || G.BLOOD_PAL.red;
      const c1 = isOil ? 'rgba(10,12,18,0.68)' : (kind === 'red' ? 'rgba(118,8,18,0.66)' : (pal.decal && pal.decal[0]) || pal.p[0]);
      const c2 = isOil ? 'rgba(22,26,38,0.52)' : (kind === 'red' ? 'rgba(72,4,10,0.5)' : (pal.decal && pal.decal[1]) || pal.p[1]);
      if (!this.cardBloodMesh) {
        const w = this.isActive ? AW : CW, h = this.isActive ? AH : CH, th = this.isActive ? AT : CT;
        const cv = document.createElement('canvas'); cv.width = 256; cv.height = 356;
        const tx = this.texFac.makeTex(cv);
        const geo = new THREE.PlaneGeometry(w * 0.96, h * 0.96); geo.rotateX(-Math.PI / 2);
        const mat = new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: 0.42, depthWrite: false, fog: false });
        const m = new THREE.Mesh(geo, mat);
        m.position.y = th * 0.5 + 0.005;
        this.mesh.add(m);
        this.cardBloodMesh = { m, geo, mat, tx, cv, ctx: cv.getContext('2d') };
      }
      const x = this.cardBloodMesh.ctx;
      const lvl = clamp(dmg / 100, 0.3, 1.3);
      const ox = 52 + Math.random() * 152, oy = 68 + Math.random() * 185;
      const drops = Math.round(10 + lvl * 18);
      for (let i = 0; i < drops; i++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = Math.pow(Math.random(), 0.7) * (32 + lvl * 42);
        const cx = ox + Math.cos(ang) * dist, cy = oy + Math.sin(ang) * dist;
        const r = 1.2 + Math.random() * (2.6 + lvl * 1.8);
        x.save(); x.translate(cx, cy); x.rotate(ang);
        x.fillStyle = i % 2 ? c2 : c1;
        x.beginPath();
        if (i % 3 === 0) x.ellipse(0, 0, r * 2.5, r * 0.48, 0, 0, Math.PI * 2);
        else x.arc(0, 0, r, 0, Math.PI * 2);
        x.fill(); x.restore();
      }
      this.cardBloodMesh.mat.opacity = clamp(0.24 + lvl * 0.18, 0.24, 0.44);
      this.cardBloodMesh.tx.needsUpdate = true;
    }
    clearCardBlood() {
      if (!this.cardBloodMesh) return;
      this.mesh.remove(this.cardBloodMesh.m);
      this.cardBloodMesh.geo.dispose();
      this.cardBloodMesh.tx.dispose();
      this.cardBloodMesh.mat.dispose();
      this.cardBloodMesh = null;
    }
    dispose() {
      this.clearRelic();
      this.clearStatuses();
      this.clearCardBlood();
      this.scene.remove(this.mesh);
      this.geo.dispose();
      this.edgeMat.dispose();
      this.frontMat.dispose();
      this.backMat.dispose();
      this.auraMesh.geometry.dispose();
      this.auraMat.dispose();
    }
  }

  // ==================== PILHA 3D EMPILHADA (DECK / DESCARTE / ALMAS) ====================
  class Stack3D {
    constructor(scene, texFac, kind, player, pos) {
      this.scene = scene;
      this.texFac = texFac;
      this.kind = kind;
      this.player = player;
      this.group = new THREE.Group();
      this.group.position.set(pos.x, pos.y, pos.z);
      this.count = 0;

      // Base gravada na pedra
      const baseGeo = new THREE.PlaneGeometry(CW + 0.28, CH + 0.28);
      baseGeo.rotateX(-Math.PI / 2);
      const baseMat = new THREE.MeshBasicMaterial({
        color: kind === 'prize' ? 0xd4a44a : kind === 'discard' ? 0x9b4f82 : 0x6f589e,
        transparent: true, opacity: 0.22, depthWrite: false
      });
      this.baseMesh = new THREE.Mesh(baseGeo, baseMat);
      this.baseMesh.position.y = 0.015;
      this.group.add(this.baseMesh);

      // Bloco físico empilhado (altura muda dinamicamente com count!)
      this.sideMat = new THREE.MeshStandardMaterial({
        map: texFac.getStackSideTex(), roughness: 0.62, metalness: 0.14, fog: false
      });
      this.topMat = new THREE.MeshStandardMaterial({
        map: texFac.getBackTex(), roughness: 0.56, metalness: 0.12, fog: false
      });
      this.stackGeo = new THREE.BoxGeometry(CW, 1, CH);
      this.stackMesh = new THREE.Mesh(this.stackGeo, [this.sideMat, this.sideMat, this.topMat, this.sideMat, this.sideMat, this.sideMat]);
      this.stackMesh.castShadow = true;
      this.stackMesh.receiveShadow = true;
      this.stackMesh.userData = { pileKind: kind, pilePlayer: player };
      this.group.add(this.stackMesh);

      // Para Pilha de Almas (Prizes): 4 cartas 3D empilhadas levemente escalonadas para visual físico real
      this.prizeCards = [];
      if (kind === 'prize') {
        this.stackMesh.visible = false;
        const pGeo = new THREE.BoxGeometry(CW * 0.92, CT, CH * 0.92);
        const edgeM = new THREE.MeshStandardMaterial({ color: 0xe2be6c, metalness: 0.8, roughness: 0.25 });
        const topM = new THREE.MeshStandardMaterial({ map: texFac.getBackTex(), roughness: 0.42, metalness: 0.2 });
        for (let i = 0; i < 6; i++) {
          const m = new THREE.Mesh(pGeo, [edgeM, edgeM, topM, topM, edgeM, edgeM]);
          m.castShadow = true; m.receiveShadow = true;
          m.position.set((i % 2 ? 0.08 : -0.08), 0.05 + i * 0.085, (i - 1.5) * 0.16);
          m.rotation.y = (i - 1.5) * 0.06;
          m.userData = { pileKind: kind, pilePlayer: player };
          this.group.add(m);
          this.prizeCards.push(m);
        }
        this._pGeo = pGeo; this._pEdge = edgeM; this._pTop = topM;
      }
      scene.add(this.group);
    }
    setState(count, topCardId) {
      this.count = count;
      if (this.kind === 'prize') {
        this.prizeCards.forEach((m, i) => { m.visible = i < count; });
        return;
      }
      if (count <= 0) {
        this.stackMesh.visible = false;
        return;
      }
      this.stackMesh.visible = true;
      const h = clamp(0.06 + count * 0.032, 0.06, 1.38);
      this.stackMesh.scale.y = h;
      this.stackMesh.position.y = h / 2 + 0.02;
      this.sideMat.map.repeat.set(1, Math.max(1, h * 3.2));
      if (this.kind === 'discard' && topCardId) {
        const tx = this.texFac.getStaticCardTex(topCardId);
        if (this.topMat.map !== tx) { this.topMat.map = tx; this.topMat.needsUpdate = true; }
      } else {
        const bx = this.texFac.getBackTex();
        if (this.topMat.map !== bx) { this.topMat.map = bx; this.topMat.needsUpdate = true; }
      }
    }
    topWorldPos() {
      const p = this.group.position.clone();
      p.y += this.kind === 'prize' ? (0.1 + this.count * 0.085) : clamp(0.1 + this.count * 0.032, 0.1, 1.45);
      return p;
    }
    dispose() {
      this.scene.remove(this.group);
      this.baseMesh.geometry.dispose(); this.baseMesh.material.dispose();
      this.stackGeo.dispose(); this.sideMat.dispose(); this.topMat.dispose();
      if (this._pGeo) { this._pGeo.dispose(); this._pEdge.dispose(); this._pTop.dispose(); }
    }
  }

  // ==================== MOTOR DE EFEITOS 3D (VFX / PULVERIZAÇÃO / MOEDA) ====================
  class Fx3D {
    constructor(scene, texFac) {
      this.scene = scene;
      this.texFac = texFac;
      this.actors = [];
      this.decals = [];
      this.lights = [];
    }
    add(actor) { this.actors.push(actor); }
    update(now, dt) {
      for (let i = this.actors.length - 1; i >= 0; i--) {
        const alive = this.actors[i].update(now, dt);
        if (!alive) {
          this.actors[i].dispose();
          this.actors.splice(i, 1);
        }
      }
      for (let i = this.lights.length - 1; i >= 0; i--) {
        const L = this.lights[i];
        const k = clamp((now - L.t0) / L.dur, 0, 1);
        L.light.intensity = L.peak * Math.sin(k * Math.PI);
        if (k >= 1) { this.scene.remove(L.light); this.lights.splice(i, 1); }
      }
      for (let i = this.decals.length - 1; i >= 0; i--) {
        const dc = this.decals[i];
        if (!isFinite(dc.life)) continue; // Marcas permanentes de sangue/óleo no chão permanecem até o fim da partida!
        const age = now - dc.t0;
        if (age > dc.life) {
          this.scene.remove(dc.mesh);
          if (dc.dispose) dc.dispose();
          this.decals.splice(i, 1);
        } else if (age > dc.life - 1800) {
          const f = clamp((dc.life - age) / 1800, 0, 1);
          if (dc.mats) dc.mats.forEach((m) => { m.opacity = dc.baseOp * f; });
        }
      }
    }
    flashLight(pos, color, peak, dist, dur) {
      const l = new THREE.PointLight(hexToInt(color), 0.01, dist || 10, 1.6);
      l.position.set(pos.x, Math.max(1.2, pos.y + 1.5), pos.z);
      this.scene.add(l);
      this.lights.push({ light: l, peak: peak || 4.5, t0: performance.now(), dur: dur || 650 });
    }
    // Anel luminoso 3D no plano da arena (impactos, magias, armadilhas, domínios)
    ring(pos, color, r0, r1, dur) {
      const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
      const mat = new THREE.MeshBasicMaterial({
        map: this.texFac.getRingTex(), color: hexToInt(color),
        transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      });
      const m = new THREE.Mesh(geo, mat);
      m.position.set(pos.x, 0.1, pos.z);
      this.scene.add(m);
      const t0 = performance.now();
      this.add({
        update: (now) => {
          const k = clamp((now - t0) / (dur || 540), 0, 1);
          const s = lerp(r0 || 1.1, r1 || 5.2, easeOutCubic(k));
          m.scale.set(s, 1, s);
          m.rotation.y = k * 1.4;
          mat.opacity = (1 - k) * 0.92;
          return k < 1;
        },
        dispose: () => { this.scene.remove(m); geo.dispose(); mat.dispose(); }
      });
    }
    // Partículas 3D luminosas / faíscas / sangue 3D com gravidade e quique na mesa!
    burst(pos, opts) {
      opts = opts || {};
      const n = opts.n || 28;
      const cols = (opts.colors || ['#ffd978', '#ffffff']).map(hexToInt);
      const positions = new Float32Array(n * 3);
      const colors = new Float32Array(n * 3);
      const vels = [];
      const tmpC = new THREE.Color();
      for (let i = 0; i < n; i++) {
        positions[i * 3] = pos.x + (Math.random() - 0.5) * (opts.spread || 0.5);
        positions[i * 3 + 1] = Math.max(0.15, pos.y + (Math.random() - 0.5) * 0.4);
        positions[i * 3 + 2] = pos.z + (Math.random() - 0.5) * (opts.spread || 0.5);
        const ang = Math.random() * Math.PI * 2;
        const sp = (opts.spd || 4.5) * (0.35 + Math.random() * 0.85);
        vels.push(new THREE.Vector3(Math.cos(ang) * sp, (opts.up != null ? opts.up : 2.8) + Math.random() * 2.8, Math.sin(ang) * sp));
        tmpC.setHex(cols[i % cols.length]);
        colors[i * 3] = tmpC.r; colors[i * 3 + 1] = tmpC.g; colors[i * 3 + 2] = tmpC.b;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const mat = new THREE.PointsMaterial({
        size: opts.size || 0.42, map: this.texFac.getGlowTex(), vertexColors: true,
        transparent: true, opacity: 0.96, depthWrite: false,
        blending: opts.additive === false ? THREE.NormalBlending : THREE.AdditiveBlending
      });
      const pts = new THREE.Points(geo, mat);
      this.scene.add(pts);
      const t0 = performance.now(), dur = opts.dur || 680, grav = opts.grav != null ? opts.grav : -9.8;
      this.add({
        update: (now, dt) => {
          const k = clamp((now - t0) / dur, 0, 1);
          const arr = geo.attributes.position.array;
          for (let i = 0; i < n; i++) {
            const v = vels[i];
            v.y += grav * dt;
            arr[i * 3] += v.x * dt;
            arr[i * 3 + 1] += v.y * dt;
            arr[i * 3 + 2] += v.z * dt;
            if (arr[i * 3 + 1] < 0.08 && opts.bounce) {
              arr[i * 3 + 1] = 0.08;
              v.y = Math.abs(v.y) * 0.35;
              v.x *= 0.65; v.z *= 0.65;
            }
          }
          geo.attributes.position.needsUpdate = true;
          mat.opacity = (1 - k * k) * 0.96;
          return k < 1;
        },
        dispose: () => { this.scene.remove(pts); geo.dispose(); mat.dispose(); }
      });
    }
    // SPLATTER DE IMPACTO EM 3D FINO E REALISTA (proporcional ao dano! Apenas o respingo aéreo do impacto é 3D)
    bloodSplash3D(pos, dmg, kind) {
      if (G.goreOn && !G.goreOn()) return;
      kind = kind || 'red';
      const val = typeof dmg === 'boolean' ? (dmg ? 90 : 35) : Math.max(10, Number(dmg) || 30);
      const lvl = clamp(val / 90, 0.22, 1.55);
      const isOil = kind === 'oil';
      const pal = (G.BLOOD_PAL && G.BLOOD_PAL[kind]) || G.BLOOD_PAL.red;
      const cMain = isOil ? 0x0a0b0f : (kind === 'red' ? 0x6c060e : hexToInt(pal.p[0] || '#6c060e'));
      const cDark = isOil ? 0x161923 : (kind === 'red' ? 0x380206 : hexToInt(pal.p[2] || pal.p[1] || '#380206'));
      // Quantidade, velocidade e alcance proporcionais ao dano do ataque (gotículas finas e esguias!)
      const n = Math.round(12 + lvl * 30);
      const geo = new THREE.SphereGeometry(0.032, 6, 5);
      const mat1 = new THREE.MeshStandardMaterial({
        color: cMain, roughness: isOil ? 0.08 : 0.16, metalness: isOil ? 0.45 : 0.08,
        transparent: true, opacity: 0.94, fog: false
      });
      const mat2 = new THREE.MeshStandardMaterial({
        color: cDark, roughness: isOil ? 0.1 : 0.2, metalness: isOil ? 0.36 : 0.06,
        transparent: true, opacity: 0.92, fog: false
      });
      const grp = new THREE.Group();
      this.scene.add(grp);
      const drops = [];
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(geo, i % 3 === 0 ? mat2 : mat1);
        const fine = 0.45 + Math.random() * (0.52 + lvl * 0.26);
        const streak = 1.6 + Math.random() * 1.9;
        m.scale.set(fine * 0.62, fine * 0.62, fine * streak);
        m.position.set(pos.x + (Math.random() - 0.5) * 0.42, 0.36 + Math.random() * 0.42, pos.z + (Math.random() - 0.5) * 0.42);
        const ang = Math.random() * Math.PI * 2;
        const sp = (1.35 + lvl * 1.8) + Math.random() * (1.8 + lvl * 2.1);
        const vel = new THREE.Vector3(Math.cos(ang) * sp, 1.55 + Math.random() * (1.8 + lvl * 2.1), Math.sin(ang) * sp);
        grp.add(m);
        drops.push({ m, vel, landed: false });
      }
      const t0 = performance.now(), dur = Math.round(460 + lvl * 260);
      this.add({
        update: (now, dt) => {
          const k = clamp((now - t0) / dur, 0, 1);
          for (let i = 0; i < drops.length; i++) {
            const d = drops[i];
            if (!d.landed) {
              d.vel.y -= 14.5 * dt;
              d.m.position.addScaledVector(d.vel, dt);
              const dir = d.m.position.clone().add(d.vel);
              d.m.lookAt(dir);
              if (d.m.position.y <= 0.025) {
                d.landed = true;
                d.m.visible = false; // Ao tocar a pedra, a marca 2D permanente no chão assume!
              }
            }
          }
          if (k > 0.62) {
            const op = clamp((1 - k) / 0.38, 0, 1) * 0.94;
            mat1.opacity = op; mat2.opacity = op;
          }
          return k < 1;
        },
        dispose: () => { this.scene.remove(grp); geo.dispose(); mat1.dispose(); mat2.dispose(); }
      });
    }
    // MARCA 2D PERMANENTE DE SANGUE / ÓLEO NO CHÃO (SEMPRE EMBAIXO DA CARTA, PROPORCIONAL AO DANO, PERMANECE NA ARENA!)
    groundBlood(pos, dmg, kind) {
      if (G.goreOn && !G.goreOn()) return;
      kind = kind || 'red';
      const val = typeof dmg === 'boolean' ? (dmg ? 90 : 35) : Math.max(10, Number(dmg) || 30);
      const lvl = clamp(val / 90, 0.22, 1.55);
      // 1) Dispara o spray fino 3D do impacto no ar
      this.bloodSplash3D(pos, val, kind);

      // 2) Pinta a marca 2D detalhada e fina no chão da arena (SEMPRE abaixo das cartas: y = 0.010!)
      const isOil = kind === 'oil';
      const pal = (G.BLOOD_PAL && G.BLOOD_PAL[kind]) || G.BLOOD_PAL.red;
      const c1 = isOil ? 'rgba(9,11,16,0.90)' : (kind === 'red' ? 'rgba(94,7,15,0.86)' : ((pal.decal && pal.decal[0]) || pal.p[0]));
      const c2 = isOil ? 'rgba(18,22,32,0.78)' : (kind === 'red' ? 'rgba(54,3,8,0.82)' : ((pal.decal && pal.decal[1]) || pal.p[1]));
      const c3 = isOil ? 'rgba(34,40,56,0.55)' : (kind === 'red' ? 'rgba(136,12,22,0.72)' : (pal.p[2] || pal.p[0]));

      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
      const x = cv.getContext('2d');
      // Pequenas manchas irregulares centrais (orgânicas e finas, sem bolotas redondas artificiais!)
      const coreN = Math.round(3 + lvl * 5);
      for (let i = 0; i < coreN; i++) {
        const cx = 256 + (Math.random() - 0.5) * (36 + lvl * 54);
        const cy = 256 + (Math.random() - 0.5) * (36 + lvl * 54);
        const rx = (8 + Math.random() * 14) * (0.65 + lvl * 0.45);
        const ry = rx * (0.45 + Math.random() * 0.55);
        x.save(); x.translate(cx, cy); x.rotate(Math.random() * Math.PI);
        x.fillStyle = i % 2 ? c2 : c1;
        x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); x.fill();
        x.restore();
      }
      // Filetes finos radiais + dezenas de micro-gotículas realistas proporcionais ao dano
      const dropN = Math.round(22 + lvl * 44);
      for (let i = 0; i < dropN; i++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 24 + Math.pow(Math.random(), 0.72) * (95 + lvl * 115);
        const cx = 256 + Math.cos(ang) * dist;
        const cy = 256 + Math.sin(ang) * dist;
        const isStreak = i % 3 === 0;
        const r = (i < 10 ? 3.2 : 1.1) + Math.random() * (i < 10 ? 4.4 : 2.6);
        x.save(); x.translate(cx, cy); x.rotate(ang);
        x.fillStyle = i % 4 === 0 ? c3 : i % 2 === 0 ? c1 : c2;
        x.beginPath();
        if (isStreak) x.ellipse(0, 0, r * (2.6 + Math.random() * 1.8), r * 0.36, 0, 0, Math.PI * 2);
        else x.arc(0, 0, r, 0, Math.PI * 2);
        x.fill();
        x.restore();
      }
      const tx = this.texFac.makeTex(cv);
      const sz = clamp(1.45 + lvl * 2.15 + Math.random() * 0.45, 1.4, 4.6);
      const geo = new THREE.PlaneGeometry(sz, sz); geo.rotateX(-Math.PI / 2);
      const mat = new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: isOil ? 0.92 : 0.88, depthWrite: false, fog: false });
      const m = new THREE.Mesh(geo, mat);
      // y = 0.010..0.022 -> SEMPRE abaixo da base das cartas (y = 0.05..0.06)!
      m.position.set(pos.x + (Math.random() - 0.5) * 0.35, 0.010 + (this.decals.length % 30) * 0.0004, pos.z + (Math.random() - 0.5) * 0.35);
      m.rotation.y = Math.random() * Math.PI * 2;
      this.scene.add(m);
      const disp = () => { geo.dispose(); tx.dispose(); mat.dispose(); };
      this.decals.push({ mesh: m, mats: [mat], dispose: disp, t0: performance.now(), life: Infinity, baseOp: mat.opacity });
      if (this.decals.length > 48) {
        const old = this.decals.shift();
        this.scene.remove(old.mesh);
        old.dispose();
      }
    }
    // Projeta mandala/sigilo detalhado girando no chão da arena com luz refletindo no cenário!
    sigil(pos, kind, color, r0, r1, dur, rotSpd) {
      dur = dur || 820;
      const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
      const mat = new THREE.MeshBasicMaterial({
        map: this.texFac.getSigilTex(kind), color: hexToInt(color),
        transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false
      });
      const m = new THREE.Mesh(geo, mat);
      m.position.set(pos.x, 0.045, pos.z);
      this.scene.add(m);
      this.flashLight(new THREE.Vector3(pos.x, 1.35, pos.z), color, 6.8, 14, dur);
      const t0 = performance.now();
      this.add({
        update: (now) => {
          const k = clamp((now - t0) / dur, 0, 1);
          const sc = lerp(r0 || 1.2, r1 || 4.8, easeOutCubic(k));
          m.scale.set(sc, 1, sc);
          m.rotation.y = (rotSpd || 2.0) * k * Math.PI;
          mat.opacity = k < 0.15 ? (k / 0.15) * 0.95 : (1 - (k - 0.15) / 0.85) * 0.95;
          return k < 1;
        },
        dispose: () => { this.scene.remove(m); geo.dispose(); mat.dispose(); }
      });
    }
    // Animação 3D detalhada de inserção de Carga em 3 atos (multi-camada com sigilo no cenário + luz refletida + 3 tubos concêntricos + partículas contínuas):
    // Ato 1: ignição no ponto de entrada da afinidade + recuo tátil 3D da carta
    // Ato 2: dois fluxos elementais opostos percorrem dinamicamente toda a moldura 3D (com forma temática por afinidade)
    // Ato 3: convergência explosiva no extremo oposto + selamento luminoso na borda
    chargeSpiral(pos, aff, dur, c3) {
      aff = aff || 'neu';
      dur = dur || 760;
      const A = G.AFF[aff] || G.AFF.neu;
      const c1 = hexToInt(A.color), c2 = hexToInt(A.glow || '#ffffff');
      const hw = ((c3 && c3.isActive) ? AW : CW) * 0.52;
      const hh = ((c3 && c3.isActive) ? AH : CH) * 0.52;
      const yBase = pos.y + ((c3 && c3.isActive) ? AT : CT) * 0.5 + 0.08;

      // Trilhas normalizadas [-1..1, -1..1] fiéis às trilhas do mobile para cada afinidade
      const PATHS = {
        ign: {
          s1: [[0, 1], [-0.65, 1], [-1.05, 0.72], [-0.95, 0.35], [-1.08, -0.05], [-0.92, -0.48], [-0.78, -0.92], [0, -1]],
          s2: [[0, 1], [0.65, 1], [1.05, 0.72], [0.95, 0.35], [1.08, -0.05], [0.92, -0.48], [0.78, -0.92], [0, -1]]
        },
        ene: {
          s1: [[-0.95, -0.95], [-0.35, -1.08], [0.15, -0.9], [0.75, -1.06], [1.02, -0.6], [0.88, -0.15], [1.08, 0.35], [0.92, 0.8], [0.95, 0.95]],
          s2: [[-0.95, -0.95], [-1.08, -0.42], [-0.88, 0.05], [-1.06, 0.52], [-0.85, 0.96], [-0.28, 1.08], [0.32, 0.9], [0.78, 1.05], [0.95, 0.95]]
        },
        occ: {
          s1: [[0, 1], [-0.62, 1.05], [-1.02, 0.7], [-0.86, 0.24], [-1.06, -0.22], [-0.88, -0.68], [-0.45, -1.02], [0, -1]],
          s2: [[0, 1], [0.62, 1.05], [1.02, 0.7], [0.86, 0.24], [1.06, -0.22], [0.88, -0.68], [0.45, -1.02], [0, -1]]
        },
        sac: {
          s1: [[0, -1], [-0.82, -1], [-1, -0.82], [-1, 0.82], [-0.82, 1], [0, 1]],
          s2: [[0, -1], [0.82, -1], [1, -0.82], [1, 0.82], [0.82, 1], [0, 1]]
        },
        pri: {
          s1: [[0, 1], [-0.75, 0.96], [-1.06, 0.56], [-0.9, 0.12], [-1.08, -0.32], [-0.88, -0.78], [0, -1]],
          s2: [[0, 1], [0.75, 0.96], [1.06, 0.56], [0.9, 0.12], [1.08, -0.32], [0.88, -0.78], [0, -1]]
        },
        neu: {
          s1: [[-1, 0], [-1, -0.85], [-0.85, -1], [0.85, -1], [1, -0.85], [1, 0]],
          s2: [[-1, 0], [-1, 0.85], [-0.85, 1], [0.85, 1], [1, 0.85], [1, 0]]
        }
      };
      const def = PATHS[aff] || PATHS.neu;
      const toVecs = (pts) => pts.map(([nx, nz]) => new THREE.Vector3(pos.x + nx * hw, yBase, pos.z + nz * hh));
      const cA = new THREE.CatmullRomCurve3(toVecs(def.s1));
      const cB = new THREE.CatmullRomCurve3(toVecs(def.s2));
      const ignPt = cA.getPoint(0);
      const sealPt = cA.getPoint(1);

      const group = new THREE.Group();
      const gTex = this.texFac.getGlowTex();
      const mkRibbon = (curve, col, radius) => {
        const geo = new THREE.TubeGeometry(curve, 36, radius, 6, false);
        const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
        const m = new THREE.Mesh(geo, mat);
        geo.setDrawRange(0, 0);
        group.add(m);
        return { m, geo, mat, maxIdx: geo.index ? geo.index.count : 0 };
      };
      const r1Aura = mkRibbon(cA, c2, 0.115);
      const r2Aura = mkRibbon(cB, c2, 0.115);
      const r1Outer = mkRibbon(cA, c1, 0.068);
      const r2Outer = mkRibbon(cB, c1, 0.068);
      const r1Core = mkRibbon(cA, 0xffffff, 0.028);
      const r2Core = mkRibbon(cB, 0xffffff, 0.028);

      const mkHead = (col, sc) => {
        const mat = new THREE.SpriteMaterial({ map: gTex, color: col, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
        const sp = new THREE.Sprite(mat); sp.scale.set(sc, sc, 1); group.add(sp);
        return { sp, mat };
      };
      const h1 = mkHead(c2, 0.88), h2 = mkHead(c2, 0.88);
      const ignSp = mkHead(c2, 1.3); ignSp.sp.position.copy(ignPt);
      const sealSp = mkHead(0xffffff, 1.55); sealSp.sp.position.copy(sealPt); sealSp.mat.opacity = 0;

      // Luz dinâmica móvel que reflete o brilho da carga no tabuleiro e nas cartas vizinhas!
      const moveLight = new THREE.PointLight(c2, 7.2, 14, 1.6);
      moveLight.position.set(ignPt.x, 1.4, ignPt.z);
      group.add(moveLight);

      this.scene.add(group);
      // Camada de cenário: mandala elemental detalhada girando sob a carta!
      this.sigil(pos, aff, A.glow || A.color, 1.1, 4.9, dur + 180, aff === 'ene' ? 3.4 : 1.9);
      // Ato 1: Ignição na entrada + pulso luminoso
      this.burst(ignPt, { n: 22, colors: [A.color, A.glow, '#ffffff'], spd: 3.6, up: 2.2, dur: Math.round(dur * 0.48) });

      const t0 = performance.now();
      let sealed = false, lastSpark = 0;
      this.add({
        update: (now) => {
          const k = clamp((now - t0) / dur, 0, 1);
          // Ato 1: flash de ignição
          ignSp.mat.opacity = k < 0.28 ? Math.sin((k / 0.28) * Math.PI) : 0;
          ignSp.sp.scale.setScalar(0.65 + k * 2.0);

          // Recuo tátil 3D na carta (como o scale3d do mobile!)
          if (c3 && !c3.dragging && !c3.anim) {
            const sc = k < 0.16 ? lerp(1, 0.94, k / 0.16)
              : k < 0.68 ? lerp(0.94, 1.07, (k - 0.16) / 0.52)
                : lerp(1.07, 1.0, (k - 0.68) / 0.32);
            c3.mesh.scale.set(sc, sc, sc);
          }

          // Ato 2: dois fluxos multi-camada percorrendo as duas metades da borda 3D
          const pFlow = clamp((k - 0.08) / 0.60, 0, 1);
          const fadeOut = k > 0.72 ? clamp(1 - (k - 0.72) / 0.28, 0, 1) : 1;
          [r1Aura, r2Aura].forEach((r) => { r.geo.setDrawRange(0, Math.floor(r.maxIdx * pFlow)); r.mat.opacity = 0.34 * fadeOut; });
          [r1Outer, r2Outer, r1Core, r2Core].forEach((r) => {
            r.geo.setDrawRange(0, Math.floor(r.maxIdx * pFlow));
            r.mat.opacity = 0.95 * fadeOut;
          });
          const pos1 = cA.getPoint(pFlow), pos2 = cB.getPoint(pFlow);
          h1.sp.position.copy(pos1); h2.sp.position.copy(pos2);
          h1.mat.opacity = h2.mat.opacity = pFlow > 0 && pFlow < 1 ? 0.98 : 0.45 * fadeOut;
          // Move a luz dinâmica acompanhando a frente dos fluxos para refletir no cenário!
          moveLight.position.set((pos1.x + pos2.x) * 0.5, 1.25 + Math.sin(k * Math.PI) * 0.7, (pos1.z + pos2.z) * 0.5);
          moveLight.intensity = 7.5 * fadeOut;
          if (pFlow > 0.05 && pFlow < 0.95 && now - lastSpark > 55) {
            lastSpark = now;
            this.burst(pos1, { n: 3, colors: ['#ffffff', A.glow, A.color], spd: 1.6, up: 1.1, dur: 260 });
            this.burst(pos2, { n: 3, colors: ['#ffffff', A.glow, A.color], spd: 1.6, up: 1.1, dur: 260 });
          }

          // Ato 3: Convergência explosiva no extremo oposto
          if (k >= 0.66 && !sealed) {
            sealed = true;
            this.ring(sealPt, A.glow, 0.4, 4.2, Math.round(dur * 0.52));
            this.ring(sealPt, '#ffffff', 0.2, 2.8, Math.round(dur * 0.40));
            this.flashLight(sealPt, A.glow, 8.5, 15.0, Math.round(dur * 0.48));
            this.burst(sealPt, { n: 30, colors: ['#ffffff', A.glow, A.color], spd: 4.5, up: 3.0, dur: Math.round(dur * 0.52) });
          }
          if (k >= 0.66) {
            const sk = (k - 0.66) / 0.34;
            sealSp.mat.opacity = Math.sin(sk * Math.PI);
            sealSp.sp.scale.setScalar(0.9 + sk * 1.9);
          }
          return k < 1;
        },
        dispose: () => {
          this.scene.remove(group);
          [r1Aura, r2Aura, r1Outer, r2Outer, r1Core, r2Core].forEach((r) => { r.geo.dispose(); r.mat.dispose(); });
          [h1, h2, ignSp, sealSp].forEach((h) => h.mat.dispose());
          if (c3 && !c3.dragging) c3.mesh.scale.copy(c3.targetScale);
        }
      });
    }
    // Coluna volumétrica suave de luz 3D + névoa mística (Ascensão / Invocação de Deus)
    pillar(pos, color, dur) {
      const D = dur || 1050;
      const tex = this.texFac.getBeamTex();
      const fogTex = this.texFac.getFogTex();
      const gTex = this.texFac.getGlowTex();
      const colInt = hexToInt(color);
      const group = new THREE.Group();
      group.position.set(pos.x, 0.04, pos.z);

      // Feixe externo largo e sedoso (sem bordas rígidas)
      const gOuter = new THREE.CylinderGeometry(1.75, 2.25, 11.5, 32, 1, true);
      const mOuter = new THREE.MeshBasicMaterial({
        map: tex, color: colInt, transparent: true, opacity: 0, side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false
      });
      const outer = new THREE.Mesh(gOuter, mOuter);
      outer.position.y = 5.4;
      group.add(outer);

      // Núcleo interno fino e luminoso
      const gInner = new THREE.CylinderGeometry(0.65, 1.05, 10.5, 24, 1, true);
      const mInner = new THREE.MeshBasicMaterial({
        map: tex, color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false
      });
      const inner = new THREE.Mesh(gInner, mInner);
      inner.position.y = 4.9;
      group.add(inner);

      // Névoa mística (fog) abraçando a carta e se dissipando suavemente para cima/fora
      const fogs = [];
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2;
        const rad = 0.55 + (i % 3) * 0.42;
        const fMat = new THREE.SpriteMaterial({
          map: fogTex, color: i % 3 === 0 ? 0xffffff : colInt, transparent: true, opacity: 0,
          blending: THREE.AdditiveBlending, depthWrite: false, fog: false
        });
        const sp = new THREE.Sprite(fMat);
        sp.position.set(Math.cos(ang) * rad, 0.22 + (i % 3) * 0.14, Math.sin(ang) * rad);
        sp.scale.set(1.8, 1.4, 1);
        group.add(sp);
        fogs.push({ sp, mat: fMat, ang, rad, spd: 0.45 + (i % 3) * 0.22, lift: 1.0 + (i % 4) * 0.45, s0: 1.45 + (i % 3) * 0.4 });
      }

      // Base brilhante difusa sobre a carta
      const baseMat = new THREE.SpriteMaterial({
        map: gTex, color: colInt, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false
      });
      const baseSp = new THREE.Sprite(baseMat);
      baseSp.position.y = 0.35;
      baseSp.scale.set(4.2, 4.2, 1);
      group.add(baseSp);

      this.scene.add(group);
      this.flashLight(pos, color, 6.2, 12, D);
      this.ring(pos, color, 0.9, 5.4, D);
      const t0 = performance.now();
      this.add({
        update: (now) => {
          const k = clamp((now - t0) / D, 0, 1);
          // Curva suave: fade-in rápido (0..0.22), sustentação macia, fade-out longo e sedoso
          const fade = k < 0.22 ? Math.sin((k / 0.22) * Math.PI * 0.5) : Math.pow(1 - (k - 0.22) / 0.78, 1.65);
          const scXZ = 0.55 + fade * 0.58;
          outer.scale.set(scXZ * 1.08, 1, scXZ * 1.08);
          inner.scale.set(0.4 + fade * 0.72, 1, 0.4 + fade * 0.72);
          outer.rotation.y += 0.018;
          inner.rotation.y -= 0.028;
          mOuter.opacity = fade * 0.52;
          mInner.opacity = fade * 0.36;
          baseMat.opacity = fade * 0.55;
          baseSp.scale.setScalar(3.4 + k * 2.2);
          fogs.forEach((f) => {
            const drift = k * 1.15 * f.spd;
            const rr = f.rad + drift * 0.95;
            f.sp.position.set(Math.cos(f.ang + k * 0.5) * rr, 0.2 + k * f.lift, Math.sin(f.ang + k * 0.5) * rr);
            const sc = f.s0 + k * 1.9;
            f.sp.scale.set(sc, sc * 0.78, 1);
            f.mat.opacity = Math.sin(clamp(k * 1.08, 0, 1) * Math.PI) * 0.42;
          });
          return k < 1;
        },
        dispose: () => {
          this.scene.remove(group);
          gOuter.dispose(); mOuter.dispose();
          gInner.dispose(); mInner.dispose();
          baseMat.dispose();
          fogs.forEach((f) => f.mat.dispose());
        }
      });
    }
    // MOEDA METÁLICA 3D BRILHANTE (Sol / Lua grande, clara, com glow 3D, arremessada no centro da arena e tocando o chão!)
    coinFlip(heads, dur) {
      return new Promise((resolve) => {
        const sunTex = this.texFac.getUiTex('coin_sun');
        const moonTex = this.texFac.getUiTex('coin_moon');
        const glowCol = heads ? 0xffd86a : 0xbad6ff;
        const glowHex = heads ? '#ffd86a' : '#bad6ff';

        const rimMat = new THREE.MeshStandardMaterial({
          color: 0xf2ca6b, metalness: 0.88, roughness: 0.22,
          emissive: 0x6b4a10, emissiveIntensity: 0.35, fog: false
        });
        const topMat = new THREE.MeshStandardMaterial({
          map: sunTex, emissive: 0xffffff, emissiveMap: sunTex, emissiveIntensity: 0.16,
          metalness: 0.28, roughness: 0.46, fog: false
        });
        const botMat = new THREE.MeshStandardMaterial({
          map: moonTex, emissive: 0xffffff, emissiveMap: moonTex, emissiveIntensity: 0.16,
          metalness: 0.28, roughness: 0.46, fog: false
        });
        const thick = 0.22;
        const geo = new THREE.CylinderGeometry(1.52, 1.52, thick, 56);
        const coin = new THREE.Mesh(geo, [rimMat, topMat, botMat]);
        coin.castShadow = true;
        coin.receiveShadow = true;

        // Halo de glow brilhante acoplado à moeda
        const haloMat = new THREE.SpriteMaterial({
          map: this.texFac.getGlowTex(), color: glowCol,
          transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
        });
        const halo = new THREE.Sprite(haloMat);
        halo.scale.set(4.6, 4.6, 1);

        // Disco de brilho/contato no chão da arena (mostra a distância real da moeda até o solo!)
        const floorGeo = new THREE.PlaneGeometry(3.8, 3.8); floorGeo.rotateX(-Math.PI / 2);
        const floorMat = new THREE.MeshBasicMaterial({
          map: this.texFac.getRingTex(), color: glowCol,
          transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
        });
        const floorGlow = new THREE.Mesh(floorGeo, floorMat);
        floorGlow.position.set(0, 0.025, 0.05);

        // Luz 3D quente iluminando o centro da arena conforme a moeda cai e toca a pedra
        const light = new THREE.PointLight(glowCol, 4.5, 11, 1.5);

        const group = new THREE.Group();
        group.add(coin, halo, floorGlow, light);
        this.scene.add(group);

        const disposeAll = () => {
          this.scene.remove(group);
          geo.dispose(); rimMat.dispose(); topMat.dispose(); botMat.dispose();
          haloMat.dispose(); floorGeo.dispose(); floorMat.dispose();
        };

        const t0 = performance.now();
        const total = dur || 1350;
        const land1 = 0.68;       // 1º toque real no chão da arena
        const land2 = 0.86;       // 2º mini-quique elástico no chão
        const floorY = thick * 0.5 + 0.015; // Exatamente tocando o chão da arena!
        const targetRotX = heads ? Math.PI * 10 : Math.PI * 11;
        let hit1 = false, hit2 = false;

        this.add({
          update: (now) => {
            const k = clamp((now - t0) / total, 0, 1);
            let y = floorY, z = 0.05;
            if (k < land1) {
              const p = k / land1;
              // Lançada do lado do jogador em direção ao centro da arena!
              z = lerp(2.6, 0.05, easeOutCubic(p));
              y = floorY + Math.sin(p * Math.PI) * 6.5;
              coin.rotation.x = targetRotX * easeOutCubic(p);
              coin.rotation.z = Math.sin(p * Math.PI * 3) * 0.14 * (1 - p);
              coin.rotation.y = Math.PI;
            } else if (k < land2) {
              if (!hit1) {
                hit1 = true;
                this.ring(new THREE.Vector3(0, 0.04, 0.05), glowHex, 1.4, 5.8, 600);
                this.burst(new THREE.Vector3(0, 0.2, 0.05), { n: 28, colors: [glowHex, '#ffffff'], spd: 4.8, up: 3.0, dur: 540 });
                this.flashLight(new THREE.Vector3(0, 1.2, 0.05), glowHex, 6.2, 12, 600);
                G.audio.play('hit');
              }
              const b = (k - land1) / (land2 - land1);
              y = floorY + Math.sin(b * Math.PI) * 0.92;
              coin.rotation.x = targetRotX + Math.sin(b * Math.PI) * 0.24;
              coin.rotation.z = Math.sin(b * Math.PI) * 0.08;
              coin.rotation.y = Math.PI;
            } else {
              if (!hit2) {
                hit2 = true;
                G.audio.play('coin');
                this.ring(new THREE.Vector3(0, 0.04, 0.05), glowHex, 1.5, 4.2, 460);
              }
              const b2 = (k - land2) / (1 - land2);
              y = floorY + Math.sin(b2 * Math.PI) * 0.24 * (1 - b2);
              // Assenta perfeitamente plana tocando o chão da arena, voltada de frente para o jogador!
              coin.rotation.x = targetRotX;
              coin.rotation.z = 0;
              coin.rotation.y = Math.PI;
            }
            coin.position.set(0, y, z);
            // Halo atrás/em volta da moeda (sem lavar o relevo da face!)
            halo.position.set(0, Math.max(0.03, y - 0.14), z - 0.12);
            const hNorm = clamp(1 - (y - floorY) / 6.5, 0, 1);
            const pulse = 0.5 + 0.5 * Math.sin(now * 0.01);
            halo.scale.setScalar(4.0 + hNorm * 1.15 + pulse * 0.35);
            haloMat.opacity = 0.48 + hNorm * 0.28 + pulse * 0.1;
            floorGlow.position.set(0, 0.025, z);
            floorGlow.scale.setScalar(0.55 + hNorm * 0.65);
            floorGlow.rotation.y = now * 0.002;
            floorMat.opacity = 0.18 + hNorm * 0.68;
            light.position.set(0, y + 1.35, z);
            light.intensity = 1.5 + hNorm * 1.5;

            if (k >= 1) {
              // Mantém um pulsar suave de glow enquanto a moeda repousa no chão para leitura
              resolve({ coin, group, dispose: disposeAll });
              return false;
            }
            return true;
          },
          dispose: () => { /* View faz dispose após pausa de leitura */ }
        });
      });
    }
    // TEMPESTADE DE CRÂNIOS 3D (crânios sombrios pintados fx_skull.webp caindo de vórtice magenta/ciano em 3D!)
    skullStorm(targetPos, dur) {
      const skullTex = this.texFac.getUiTex('fx_skull');
      const group = new THREE.Group();
      this.scene.add(group);
      // Vórtice tempestuoso posicionado bem enquadrado acima do alvo
      const vGeo = new THREE.PlaneGeometry(6.2, 6.2); vGeo.rotateX(-Math.PI / 2);
      const vMat = new THREE.MeshBasicMaterial({
        map: this.texFac.getRingTex(), color: 0xd832f5,
        transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false
      });
      const vMesh = new THREE.Mesh(vGeo, vMat);
      vMesh.position.set(targetPos.x, 3.85, targetPos.z);
      group.add(vMesh);
      const vGeo2 = new THREE.PlaneGeometry(4.8, 4.8); vGeo2.rotateX(-Math.PI / 2);
      const vMat2 = new THREE.MeshBasicMaterial({
        map: this.texFac.getGlowTex(), color: 0x62ebff,
        transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false
      });
      const vMesh2 = new THREE.Mesh(vGeo2, vMat2);
      vMesh2.position.set(targetPos.x, 3.95, targetPos.z);
      group.add(vMesh2);

      // 10 crânios sombrios 3D (sprites pintados fx_skull.webp grandes e nítidos mergulhando em espiral!)
      const skulls = [];
      const count = 10;
      for (let i = 0; i < count; i++) {
        const sm = new THREE.SpriteMaterial({ map: skullTex, transparent: true, opacity: 0, depthWrite: false });
        const sp = new THREE.Sprite(sm);
        const ang = (i / count) * Math.PI * 2 + Math.random() * 0.45;
        const rad = 1.0 + Math.random() * 1.8;
        sp.position.set(targetPos.x + Math.cos(ang) * rad, 4.1 + Math.random() * 1.1, targetPos.z + Math.sin(ang) * rad);
        const sc = 1.55 + Math.random() * 0.65;
        sp.scale.set(sc, sc, 1);
        group.add(sp);
        skulls.push({
          sp, sm, delay: i * 0.048, ang, rad, hit: false,
          sx: sp.position.x, sy: sp.position.y, sz: sp.position.z,
          tx: targetPos.x + (Math.random() - 0.5) * 1.6,
          tz: targetPos.z + (Math.random() - 0.5) * 1.6
        });
      }
      this.flashLight(new THREE.Vector3(targetPos.x, 3.8, targetPos.z), '#ff38c8', 7.2, 14, dur);
      const t0 = performance.now();
      return new Promise((resolve) => {
        this.add({
          update: (now) => {
            const k = clamp((now - t0) / dur, 0, 1);
            vMesh.rotation.y = k * 5.2;
            const vs = k < 0.2 ? k / 0.2 : (k > 0.8 ? (1 - k) / 0.2 : 1);
            vMesh.scale.setScalar(0.4 + vs * 0.9);
            vMat.opacity = vs * 0.85;
            vMat2.opacity = vs * 0.52;
            skulls.forEach((s) => {
              const p = clamp((k - s.delay) / 0.44, 0, 1);
              if (p <= 0) { s.sm.opacity = 0; return; }
              const e = p * p;
              const swirl = (1 - p) * 0.9;
              s.sp.position.set(
                lerp(s.sx, s.tx, e) + Math.cos(s.ang + p * 4) * swirl,
                lerp(s.sy, 0.35, e),
                lerp(s.sz, s.tz, e) + Math.sin(s.ang + p * 4) * swirl
              );
              s.sm.opacity = p < 0.15 ? p / 0.15 : (p > 0.85 ? (1 - p) / 0.15 : 1);
              if (p >= 0.88 && !s.hit) {
                s.hit = true;
                this.burst(new THREE.Vector3(s.tx, 0.4, s.tz), { n: 10, colors: ['#ff38c8', '#9b22e8', '#68e8ff'], spd: 3.6, up: 2.2, dur: 420 });
              }
            });
            if (k >= 1) { resolve(); return false; }
            return true;
          },
          dispose: () => {
            this.scene.remove(group);
            vGeo.dispose(); vMat.dispose(); vGeo2.dispose(); vMat2.dispose();
            skulls.forEach((s) => s.sm.dispose());
          }
        });
      });
    }
    // METEORO / ERUPÇÃO 3D (rocha magmática incandescente caindo do céu com onda sísmica)
    meteor(targetPos, color, glow, dur) {
      const geo = new THREE.IcosahedronGeometry(0.95, 1);
      const posAttr = geo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i), vy = posAttr.getY(i), vz = posAttr.getZ(i);
        const f = 0.82 + Math.sin(vx * 7 + vy * 5) * 0.22;
        posAttr.setXYZ(i, vx * f, vy * f, vz * f);
      }
      geo.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({
        color: 0x261614, emissive: hexToInt(color), emissiveIntensity: 1.4, roughness: 0.75, metalness: 0.2
      });
      const m = new THREE.Mesh(geo, mat);
      const start = new THREE.Vector3(targetPos.x + 3.2, 9.2, targetPos.z - 2.2);
      m.position.copy(start);
      m.castShadow = true;
      this.scene.add(m);
      const t0 = performance.now();
      return new Promise((resolve) => {
        this.add({
          update: (now) => {
            const k = clamp((now - t0) / dur, 0, 1);
            const e = k * k;
            m.position.lerpVectors(start, new THREE.Vector3(targetPos.x, 0.55, targetPos.z), e);
            m.rotation.x += 0.18; m.rotation.z += 0.14;
            if (Math.random() < 0.6) this.burst(m.position, { n: 4, colors: [glow, color, '#fff'], spd: 1.6, up: 1.4, size: 0.52, dur: 280 });
            if (k >= 1) {
              this.ring(targetPos, glow, 0.8, 7.2, 620);
              this.burst(targetPos, { n: 44, colors: [glow, color, '#ffffff', '#5a4638'], spd: 7.4, up: 4.8, bounce: true, dur: 760 });
              this.flashLight(targetPos, glow, 8.0, 14, 600);
              resolve();
              return false;
            }
            return true;
          },
          dispose: () => { this.scene.remove(m); geo.dispose(); mat.dispose(); }
        });
      });
    }
    // RAIO DO CÉU 3D (zig-zag elétrico caindo verticalmente sobre o alvo)
    lightning(targetPos, color, dur) {
      const group = new THREE.Group();
      const mats = [], geos = [];
      for (let b = 0; b < 3; b++) {
        const pts = [];
        const ox = targetPos.x + (b - 1) * 0.75, oz = targetPos.z + (b - 1) * 0.35;
        for (let s = 0; s <= 8; s++) {
          const frac = s / 8;
          const jx = (s === 0 || s === 8) ? 0 : (Math.random() - 0.5) * 1.1;
          const jz = (s === 0 || s === 8) ? 0 : (Math.random() - 0.5) * 0.9;
          pts.push(new THREE.Vector3(ox + jx, lerp(11.5, 0.15, frac), oz + jz));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const gOuter = new THREE.TubeGeometry(curve, 20, 0.14, 6, false);
        const mOuter = new THREE.MeshBasicMaterial({ color: hexToInt(color), transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending });
        const gCore = new THREE.TubeGeometry(curve, 20, 0.055, 6, false);
        const mCore = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1.0, blending: THREE.AdditiveBlending });
        group.add(new THREE.Mesh(gOuter, mOuter), new THREE.Mesh(gCore, mCore));
        geos.push(gOuter, gCore); mats.push(mOuter, mCore);
      }
      this.scene.add(group);
      this.flashLight(targetPos, color, 8.5, 15, dur);
      this.ring(targetPos, color, 0.8, 5.4, dur);
      this.burst(targetPos, { n: 32, colors: [color, '#ffffff'], spd: 6.2, up: 3.5, dur: 520 });
      const t0 = performance.now();
      return new Promise((resolve) => {
        this.add({
          update: (now) => {
            const k = clamp((now - t0) / dur, 0, 1);
            const flicker = k < 0.5 ? (Math.sin(k * 45) > -0.3 ? 1 : 0.25) : (1 - k) * 2;
            mats.forEach((m, idx) => { m.opacity = flicker * (idx % 2 === 0 ? 0.72 : 1.0); });
            if (k >= 1) { resolve(); return false; }
            return true;
          },
          dispose: () => { this.scene.remove(group); geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); }
        });
      });
    }
    // FEIXE LASER / RAIO PRISMÁTICO 3D
    beam(fromPos, toPos, color, glow, dur) {
      const a = new THREE.Vector3(fromPos.x, 1.05, fromPos.z);
      const b = new THREE.Vector3(toPos.x, 1.05, toPos.z);
      const dir = new THREE.Vector3().subVectors(b, a);
      const len = Math.max(0.2, dir.length());
      const group = new THREE.Group();
      const g1 = new THREE.CylinderGeometry(0.24, 0.34, len, 14, 1, true);
      const m1 = new THREE.MeshBasicMaterial({ color: hexToInt(color), transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const g2 = new THREE.CylinderGeometry(0.09, 0.14, len, 10, 1, true);
      const m2 = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending });
      const mesh1 = new THREE.Mesh(g1, m1), mesh2 = new THREE.Mesh(g2, m2);
      group.add(mesh1, mesh2);
      group.position.copy(a).addScaledVector(dir, 0.5);
      group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      this.scene.add(group);
      this.flashLight(toPos, glow, 6.5, 12, dur);
      this.burst(toPos, { n: 28, colors: [glow, color, '#ffffff'], spd: 5.5, up: 2.5, dur: 460 });
      const t0 = performance.now();
      return new Promise((resolve) => {
        this.add({
          update: (now) => {
            const k = clamp((now - t0) / dur, 0, 1);
            const sc = k < 0.25 ? k / 0.25 : (k > 0.68 ? (1 - k) / 0.32 : 1);
            group.scale.set(sc * 1.2, 1, sc * 1.2);
            m1.opacity = sc * 0.78; m2.opacity = sc;
            if (k >= 1) { resolve(); return false; }
            return true;
          },
          dispose: () => { this.scene.remove(group); g1.dispose(); g2.dispose(); m1.dispose(); m2.dispose(); }
        });
      });
    }
    // PROJÉTIL ORBE 3D COM RASTRO E LUZ DINÂMICA
    orb(fromPos, toPos, c1, c2, dur) {
      const g1 = new THREE.SphereGeometry(0.36, 16, 16);
      const m1 = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const g2 = new THREE.SphereGeometry(0.62, 16, 16);
      const m2 = new THREE.MeshBasicMaterial({ color: hexToInt(c1), transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending });
      const grp = new THREE.Group();
      grp.add(new THREE.Mesh(g1, m1), new THREE.Mesh(g2, m2));
      const light = new THREE.PointLight(hexToInt(c1), 4.2, 8);
      grp.add(light);
      this.scene.add(grp);
      const a = new THREE.Vector3(fromPos.x, 1.1, fromPos.z);
      const b = new THREE.Vector3(toPos.x, 0.9, toPos.z);
      const t0 = performance.now();
      return new Promise((resolve) => {
        this.add({
          update: (now) => {
            const k = clamp((now - t0) / dur, 0, 1);
            const e = easeInOutQuad(k);
            grp.position.lerpVectors(a, b, e);
            grp.position.y += Math.sin(k * Math.PI) * 1.9;
            grp.scale.setScalar(0.8 + Math.sin(k * Math.PI) * 0.45);
            if (Math.random() < 0.65) this.burst(grp.position, { n: 3, colors: [c1, c2, '#fff'], spd: 1.2, up: 0.4, size: 0.36, dur: 240 });
            if (k >= 1) {
              this.ring(toPos, c1, 0.8, 4.6, 480);
              this.burst(toPos, { n: 26, colors: [c1, c2, '#ffffff'], spd: 4.8, up: 2.6, dur: 520 });
              this.flashLight(toPos, c1, 5.5, 10, 480);
              resolve(); return false;
            }
            return true;
          },
          dispose: () => { this.scene.remove(grp); g1.dispose(); g2.dispose(); m1.dispose(); m2.dispose(); }
        });
      });
    }
    // TIROS DUPLOS / TRAÇANTES 3D (Kyle!) ou FLECHAS 3D
    tracers(fromPos, toPos, color, count, isArrow, dur) {
      const a = new THREE.Vector3(fromPos.x, 1.0, fromPos.z);
      const b = new THREE.Vector3(toPos.x, 0.85, toPos.z);
      const group = new THREE.Group();
      this.scene.add(group);
      const items = [];
      const geo = isArrow ? new THREE.ConeGeometry(0.09, 1.15, 6) : new THREE.CylinderGeometry(0.045, 0.045, 1.35, 6);
      geo.rotateX(Math.PI / 2);
      const mat = new THREE.MeshBasicMaterial({ color: hexToInt(color), blending: THREE.AdditiveBlending, transparent: true, opacity: 1 });
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(geo, mat);
        const side = (i % 2 === 0 ? -1 : 1) * (isArrow ? 0.55 : 0.42);
        const s = isArrow ? new THREE.Vector3(toPos.x - 3.2 + (Math.random() - 0.5) * 2.4, 7.6 + Math.random() * 1.4, toPos.z - 1.2 + (Math.random() - 0.5) * 1.8)
          : new THREE.Vector3(a.x + side, a.y + 0.1, a.z);
        const e = new THREE.Vector3(b.x + (Math.random() - 0.5) * (isArrow ? 1.5 : 0.4), 0.35, b.z + (Math.random() - 0.5) * (isArrow ? 1.5 : 0.4));
        m.position.copy(s);
        m.lookAt(e);
        group.add(m);
        items.push({ m, s, e, delay: i * (isArrow ? 0.07 : 0.24), hit: false });
      }
      const t0 = performance.now();
      return new Promise((resolve) => {
        this.add({
          update: (now) => {
            const k = clamp((now - t0) / dur, 0, 1);
            items.forEach((it) => {
              const p = clamp((k - it.delay) / (isArrow ? 0.38 : 0.42), 0, 1);
              it.m.visible = p > 0 && p < 1;
              if (p > 0 && p < 1) {
                it.m.position.lerpVectors(it.s, it.e, p);
              } else if (p >= 1 && !it.hit) {
                it.hit = true;
                this.burst(it.e, { n: 12, colors: [color, '#fff', '#ff6438'], spd: 4.0, up: 2.2, dur: 360 });
                this.flashLight(it.e, color, 4.2, 8, 220);
              }
            });
            if (k >= 1) { resolve(); return false; }
            return true;
          },
          dispose: () => { this.scene.remove(group); geo.dispose(); mat.dispose(); }
        });
      });
    }
    // CORTE DE GARRAS / LÂMINA 3D
    slash3d(targetPos, color, glow, clawCount, dur) {
      const group = new THREE.Group();
      group.position.set(targetPos.x, 0.95, targetPos.z);
      const geos = [], mats = [];
      const n = clawCount || 1;
      for (let i = 0; i < n; i++) {
        const off = (i - (n - 1) / 2) * 0.42;
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(-1.35 + off, 0.45, -1.05 + off),
          new THREE.Vector3(off * 0.4, 0.72, off * 0.4),
          new THREE.Vector3(1.35 + off, 0.15, 1.05 + off)
        );
        const g = new THREE.TubeGeometry(curve, 18, clawCount > 1 ? 0.075 : 0.11, 8, false);
        const m = new THREE.MeshBasicMaterial({ color: hexToInt(i === 1 ? glow : color), transparent: true, opacity: 1, blending: THREE.AdditiveBlending });
        group.add(new THREE.Mesh(g, m));
        geos.push(g); mats.push(m);
      }
      this.scene.add(group);
      this.flashLight(targetPos, color, 5.2, 9, dur);
      this.burst(targetPos, { n: 22, colors: [color, glow, '#ffffff'], spd: 4.8, up: 2.5, dur: 460 });
      const t0 = performance.now();
      this.add({
        update: (now) => {
          const k = clamp((now - t0) / (dur || 380), 0, 1);
          const sc = 0.6 + easeOutCubic(k) * 0.75;
          group.scale.setScalar(sc);
          mats.forEach((m) => { m.opacity = k < 0.35 ? k / 0.35 : (1 - k) / 0.65; });
          return k < 1;
        },
        dispose: () => { this.scene.remove(group); geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); }
      });
    }
    // ONDAS SÔNICAS 3D (anéis toroidais viajando do atacante ao alvo)
    sonicWaves(fromPos, toPos, color, dur) {
      const a = new THREE.Vector3(fromPos.x, 1.0, fromPos.z);
      const b = new THREE.Vector3(toPos.x, 0.9, toPos.z);
      const group = new THREE.Group();
      this.scene.add(group);
      const rings = [];
      const geo = new THREE.TorusGeometry(0.65, 0.06, 10, 28);
      for (let i = 0; i < 3; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: hexToInt(color), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending });
        const m = new THREE.Mesh(geo, mat);
        m.lookAt(b);
        group.add(m);
        rings.push({ m, mat, delay: i * 0.16 });
      }
      const t0 = performance.now();
      return new Promise((resolve) => {
        this.add({
          update: (now) => {
            const k = clamp((now - t0) / dur, 0, 1);
            rings.forEach((r) => {
              const p = clamp((k - r.delay) / 0.65, 0, 1);
              r.m.visible = p > 0 && p < 1;
              if (p > 0) {
                r.m.position.lerpVectors(a, b, easeOutCubic(p));
                r.m.scale.setScalar(0.5 + p * 2.4);
                r.mat.opacity = (1 - p) * 0.9;
              }
            });
            if (k >= 1) { resolve(); return false; }
            return true;
          },
          dispose: () => { this.scene.remove(group); geo.dispose(); rings.forEach((r) => r.mat.dispose()); }
        });
      });
    }
    // PULVERIZAÇÃO AVANÇADA 3D NO NOCAUTE!
    // Fratura a textura REAL da carta em ~120 fragmentos 3D irregulares com UV mapeada,
    // brilho incandescente na ruptura, explosão física com gravidade, quique na pedra da arena e cinzas luminosas!
    shatterCard(card3d, pal, affColor) {
      const worldPos = card3d.mesh.position.clone();
      const worldRot = card3d.mesh.rotation.clone();
      const w = card3d.isActive ? AW : CW;
      const h = card3d.isActive ? AH : CH;
      const tex = card3d.frontMat.map;
      const cols = 5, rows = 7;
      // Grade de vértices com perturbação Voronoi orgânica (bordas internas irregulares!)
      const grid = [];
      for (let r = 0; r <= rows; r++) {
        const row = [];
        for (let c = 0; c <= cols; c++) {
          const bx = c / cols, by = r / rows;
          const jx = (c === 0 || c === cols) ? 0 : (Math.random() - 0.5) * (0.65 / cols);
          const jy = (r === 0 || r === rows) ? 0 : (Math.random() - 0.5) * (0.65 / rows);
          row.push({ u: clamp(bx + jx, 0, 1), v: clamp(by + jy, 0, 1) });
        }
        grid.push(row);
      }

      const group = new THREE.Group();
      this.scene.add(group);
      const shards = [];
      const shardMat = new THREE.MeshStandardMaterial({
        map: tex, roughness: 0.45, metalness: 0.18,
        emissive: new THREE.Color(hexToInt(affColor || pal[0] || '#ff6b38')),
        emissiveIntensity: 0.85,
        side: THREE.DoubleSide, transparent: true, opacity: 1
      });

      const makeTri = (p0, p1, p2) => {
        const cx = ((p0.u + p1.u + p2.u) / 3 - 0.5) * w;
        const cz = ((p0.v + p1.v + p2.v) / 3 - 0.5) * h;
        const g = new THREE.BufferGeometry();
        const x0 = (p0.u - 0.5) * w - cx, z0 = (p0.v - 0.5) * h - cz;
        const x1 = (p1.u - 0.5) * w - cx, z1 = (p1.v - 0.5) * h - cz;
        const x2 = (p2.u - 0.5) * w - cx, z2 = (p2.v - 0.5) * h - cz;
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x0, 0, z0, x1, 0, z1, x2, 0, z2]), 3));
        g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([p0.u, 1 - p0.v, p1.u, 1 - p1.v, p2.u, 1 - p2.v]), 2));
        const m = new THREE.Mesh(g, shardMat);
        m.position.set(worldPos.x + cx, Math.max(0.22, worldPos.y + 0.14), worldPos.z + cz);
        m.rotation.copy(worldRot);
        group.add(m);
        const outDir = new THREE.Vector3(cx, 0, cz);
        const dist = outDir.length() + 0.18;
        outDir.normalize();
        const speed = 1.7 + dist * 1.55 + Math.random() * 2.1;
        shards.push({
          m, g,
          vel: new THREE.Vector3(outDir.x * speed + (Math.random() - 0.5) * 1.3, 3.0 + Math.random() * 3.8, outDir.z * speed + (Math.random() - 0.5) * 1.3),
          avel: new THREE.Vector3((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10),
          delay: (1 - p0.v) * 0.08 + Math.random() * 0.04
        });
      };

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const tl = grid[r][c], tr = grid[r][c + 1], bl = grid[r + 1][c], br = grid[r + 1][c + 1];
          if ((r + c) % 2 === 0) { makeTri(tl, br, tr); makeTri(tl, bl, br); }
          else { makeTri(tl, bl, tr); makeTri(tr, bl, br); }
        }
      }

      // Explosão de brasas/almas acompanhando a pulverização
      this.flashLight(worldPos, affColor || pal[0] || '#ffd978', 8.0, 12, 780);
      this.ring(worldPos, affColor || pal[0] || '#ffd978', 0.9, 6.0, 740);
      this.burst(worldPos, { n: 55, colors: [pal[0] || '#ff7840', pal[1] || '#ffe08a', '#ffffff', '#2c1814'], spd: 5.2, up: 4.5, grav: -5.5, size: 0.48, dur: 1150 });

      // Esconde a carta original imediatamente (os fragmentos assumem seu lugar exato!)
      card3d.mesh.visible = false;
      const t0 = performance.now();
      const dur = 1280;
      this.add({
        update: (now, dt) => {
          const k = clamp((now - t0) / dur, 0, 1);
          shardMat.emissiveIntensity = k < 0.2 ? lerp(1.9, 0.85, k / 0.2) : lerp(0.85, 0.1, (k - 0.2) / 0.8);
          shardMat.opacity = k > 0.58 ? clamp(1 - (k - 0.58) / 0.42, 0, 1) : 1;
          for (let i = 0; i < shards.length; i++) {
            const s = shards[i];
            if (k < s.delay) continue;
            s.vel.y -= 12.5 * dt;
            s.m.position.x += s.vel.x * dt;
            s.m.position.y += s.vel.y * dt;
            s.m.position.z += s.vel.z * dt;
            if (s.m.position.y < 0.06) {
              s.m.position.y = 0.06;
              s.vel.y = Math.abs(s.vel.y) * 0.34;
              s.vel.x *= 0.72; s.vel.z *= 0.72;
              s.avel.multiplyScalar(0.68);
            }
            s.m.rotation.x += s.avel.x * dt;
            s.m.rotation.y += s.avel.y * dt;
            s.m.rotation.z += s.avel.z * dt;
            if (k > 0.55) {
              const sc = Math.max(0.02, 1 - (k - 0.55) / 0.45);
              s.m.scale.setScalar(sc);
            }
          }
          return k < 1;
        },
        dispose: () => {
          this.scene.remove(group);
          shards.forEach((s) => s.g.dispose());
          shardMat.dispose();
        }
      });
    }
    dispose() {
      this.actors.forEach((a) => a.dispose());
      this.actors = [];
      this.lights.forEach((L) => this.scene.remove(L.light));
      this.lights = [];
      this.decals.forEach((dc) => { this.scene.remove(dc.mesh); if (dc.dispose) dc.dispose(); });
      this.decals = [];
    }
  }

  // ==================== VIEW PRINCIPAL DO DUELO 3D ====================
  class View3D {
    constructor(cfg) {
      this.cfg = cfg;
      this.paused = false;
      this._unp = [];
      this.askState = null;
      this.mp = cfg.mp || null;
      this.localP = cfg.localP != null ? cfg.localP : 0;
      this.viewP = this.localP;
      this.mentorAllowed = !['ranked', 'cup', 'mp'].includes(cfg.mode);
      this.mentorOn = this.mentorAllowed && !!cfg.mentor;
      this.speed = cfg.spectate ? 1.6 : (this.mp ? 1 : (G.Prog.d.settings.speed || 1));
      this.humans = cfg.humans;
      this.hotseat = !this.mp && cfg.humans[0] && cfg.humans[1];

      const ctrls = [0, 1].map((i) => {
        if (this.mp) return i === this.localP ? new Human(this) : this.mp.makeRemoteCtrl();
        return cfg.humans[i] ? new Human(this) : new G.AI(cfg.players[i].skill == null ? 0.6 : cfg.players[i].skill);
      });
      this.g = new G.Game({
        players: cfg.players.map((p) => ({ name: p.name, avatar: p.avatar, deck: p.deck, runes: p.runes || [] })),
        ctrls, view: this, mode: cfg.mode, seed: cfg.seed, first: cfg.first
      });
      if (this.mp) { this.mp.game = this.g; this.mp.view = this; }
      this._mpOff = [];
      this._turnTimer = null;
      this._turnLeft = 90;
      this.cards3d = new Map();     // uid -> Card3D
      this.stacks = {};             // 'deck0', 'discard0', 'prize0', ...
      this.pads = {};               // pads luminosos 3D nos slots do tabuleiro
      this.hoveredCard = null;
      this.hoveredRelicCard = null;
      this.dragState = null;
      this.boardDrag = null;
      this.popupEl = null;
      this.relicTipEl = null;
      this.camShake = 0;
      this.camShakeUntil = 0;
      this.camPreset = 0;           // 0 = Inclinada Clássica, 1 = Tática Mais Alta
      this.camZoom = 0;             // Zoom dinâmico via scroll (-0.34 close-up .. +0.45 amplo)
      this.camZoomTarget = 0;
      this.dead = false;

      this.build();
    }

    // ---------- tempo ----------
    dur(ms) { return ms / this.speed; }
    gate() { if (!this.paused) return Promise.resolve(); return new Promise((r) => this._unp.push(r)); }
    async wait(ms) { await G.sleep(this.dur(ms)); await this.gate(); }
    aiWait(f) { return this.wait((this.cfg.spectate ? 520 : 400) * f); }
    slot(p) { return p === this.localP ? 0 : 1; }
    handP() { return this.hotseat ? this.viewP : this.localP; }
    canAct() { const g = this.g; return !this.cfg.spectate && !g.over && g.turn > 0 && this.humans[g.cur] && g.cur === this.handP() && !g.busy && !this.askState && !g.turnEnded; }

    // ---------- construção do palco 3D + HUD ----------
    build() {
      this.root = el('div.duel.duel3d');
      this.stageEl = el('div.d3d-stage');
      this.vignetteEl = el('div.d3d-vignette');
      this.floatLayer = el('div.d3d-floats');

      // HUD translúcido de desktop (não obstrui o tabuleiro 3D!)
      const z = this.z = {};
      z.bar1 = el('div.d3d-pbar.top');
      z.bar0 = el('div.d3d-pbar.bot');
      z.info = el('div.d3d-turninfo');
      z.tools = el('div.d3d-tools');
      z.specSlot = el('div.d3d-specslot');
      z.btns = el('div.d3d-btns');
      z.hudTop = el('div.d3d-hud-top', z.bar1, z.specSlot, z.tools);
      z.hudMid = el('div.d3d-hud-right', z.info, z.btns);
      z.hudBot = el('div.d3d-hud-bot', z.bar0);

      // Inspetor de carta HD ao passar o mouse em qualquer carta 3D
      this.prev = el('div.d3d-prev');
      this.logEl = el('div.log');
      this.side = el('div.d3d-side', this.prev, el('h3', t('log')), this.logEl);

      this.root.append(this.stageEl, this.vignetteEl, this.floatLayer, z.hudTop, z.hudMid, z.hudBot, this.side);

      this.initThree();
      this.bindPointer();
      if (this.mp) this.bindMP();
      if (this.cfg.spectate) this.buildSpec();

      this._onResize = () => this.onResize();
      this._onKeyDown = (e) => { if (e.key === 'Escape') { this.closePopup(); this.hideRelicTip(); } };
      addEventListener('resize', this._onResize);
      addEventListener('keydown', this._onKeyDown);
    }

    initThree() {
      const w = Math.max(640, innerWidth - 260), h = Math.max(480, innerHeight);
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x000000); // Preto absoluto infinito ao redor da arena!

      this.camera = new THREE.PerspectiveCamera(38, w / h, 0.5, 130);
      this.camBasePos = new THREE.Vector3(0, 18.2, 16.5);
      this.camLookAt = new THREE.Vector3(0, -0.25, 1.85);
      this.camera.position.copy(this.camBasePos);
      this.camera.lookAt(this.camLookAt);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(w, h);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if (THREE.sRGBEncoding) this.renderer.outputEncoding = THREE.sRGBEncoding;
      if (THREE.NoToneMapping != null) this.renderer.toneMapping = THREE.NoToneMapping;
      this.renderer.domElement.className = 'd3d-canvas';
      this.stageEl.appendChild(this.renderer.domElement);

      this.texFac = new TexFactory(this.renderer);
      this.fx3 = new Fx3D(this.scene, this.texFac);
      this.raycaster = new THREE.Raycaster();
      this.mouseNDC = new THREE.Vector2(-9, -9);
      this.dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.4);

      // Iluminação balanceada de alto contraste (sem estourar branco nas letras do pergaminho!)
      const hemi = new THREE.HemisphereLight(0xd4c8ea, 0x1c1226, 0.58);
      this.scene.add(hemi);

      const dir = new THREE.DirectionalLight(0xfff5e4, 0.72);
      dir.position.set(5.5, 20.0, 9.5);
      dir.castShadow = true;
      dir.shadow.mapSize.width = 2048;
      dir.shadow.mapSize.height = 2048;
      dir.shadow.camera.near = 4;
      dir.shadow.camera.far = 45;
      dir.shadow.camera.left = -13;
      dir.shadow.camera.right = 13;
      dir.shadow.camera.top = 13;
      dir.shadow.camera.bottom = -13;
      dir.shadow.bias = -0.0008;
      this.scene.add(dir);

      const rim = new THREE.DirectionalLight(0x8868d8, 0.24);
      rim.position.set(-8, 10, -11);
      this.scene.add(rim);

      // Luzes + Auras Luminosas 3D de Terreno para Deuses e Efeitos Contínuos em cada metade da arena!
      this.sideLights = [
        new THREE.PointLight(0xd8b468, 0.0, 19, 1.3),
        new THREE.PointLight(0xd8b468, 0.0, 19, 1.3)
      ];
      this.sideLights[0].position.set(0, 3.8, 3.2);
      this.sideLights[1].position.set(0, 3.8, -3.3);
      this.scene.add(this.sideLights[0], this.sideLights[1]);

      const fieldAuraTex = this.texFac.getFieldAuraTex();
      this.sideAuras = [0, 1].map((sl) => {
        const g = new THREE.PlaneGeometry(17.5, 9.6); g.rotateX(-Math.PI / 2);
        const m = new THREE.MeshBasicMaterial({
          map: fieldAuraTex, color: 0xd8b468, transparent: true, opacity: 0,
          blending: THREE.AdditiveBlending, depthWrite: false
        });
        const mesh = new THREE.Mesh(g, m);
        mesh.position.set(0, 0.014, sl === 0 ? 3.25 : -3.35);
        this.scene.add(mesh);
        return { mesh, mat: m, geo: g, active: false, targetOp: 0 };
      });
      // Halos giratórios dedicados sob os slots de Deus e Contínuo ativos
      this.godHalos = [0, 1].map((sl) => {
        const gp = SLOTS.god(sl);
        const g = new THREE.PlaneGeometry(4.4, 4.4); g.rotateX(-Math.PI / 2);
        const m = new THREE.MeshBasicMaterial({
          map: this.texFac.getRingTex(), color: 0xffe08a, transparent: true, opacity: 0,
          blending: THREE.AdditiveBlending, depthWrite: false
        });
        const mesh = new THREE.Mesh(g, m);
        mesh.position.set(gp.x, 0.022, gp.z);
        this.scene.add(mesh);
        return { mesh, mat: m, geo: g, active: false };
      });
      this.contHalos = [0, 1].map((sl) => {
        const cp = SLOTS.cont(sl, 0);
        const g = new THREE.PlaneGeometry(4.2, 4.2); g.rotateX(-Math.PI / 2);
        const m = new THREE.MeshBasicMaterial({
          map: this.texFac.getRingTex(), color: 0x6fe3d6, transparent: true, opacity: 0,
          blending: THREE.AdditiveBlending, depthWrite: false
        });
        const mesh = new THREE.Mesh(g, m);
        mesh.position.set(cp.x, 0.022, cp.z);
        this.scene.add(mesh);
        return { mesh, mat: m, geo: g, active: false };
      });
      // Pulso Sonar contínuo nos slots de Armadilha (2 ondas concêntricas carmesim + brilho no selo indicando gatilho armado!)
      const sonarTex = this.texFac.getSonarTex();
      this.trapSonars = [0, 1].map((sl) => {
        const tp = SLOTS.trap(sl);
        const rings = [0, 0.5].map((phase) => {
          const g = new THREE.PlaneGeometry(2.4, 2.4); g.rotateX(-Math.PI / 2);
          const m = new THREE.MeshBasicMaterial({
            map: sonarTex, color: 0xff3b82, transparent: true, opacity: 0,
            blending: THREE.AdditiveBlending, depthWrite: false, fog: false
          });
          const mesh = new THREE.Mesh(g, m);
          mesh.position.set(tp.x, 0.024, tp.z);
          this.scene.add(mesh);
          return { mesh, mat: m, geo: g, phase };
        });
        const coreGeo = new THREE.PlaneGeometry(1.15, 1.15); coreGeo.rotateX(-Math.PI / 2);
        const coreMat = new THREE.MeshBasicMaterial({
          map: this.texFac.getGlowTex(), color: 0xff4c96, transparent: true, opacity: 0,
          blending: THREE.AdditiveBlending, depthWrite: false, fog: false
        });
        const core = new THREE.Mesh(coreGeo, coreMat);
        core.position.set(tp.x, 0.13, tp.z);
        this.scene.add(core);
        return { rings, core, coreGeo, coreMat, active: false };
      });

      // Linha de mira luminosa 3D ao clicar-e-arrastar uma criatura do tabuleiro
      const aimGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]);
      const aimMat = new THREE.LineBasicMaterial({ color: 0xffd978, transparent: true, opacity: 0.9 });
      this.aimLine = new THREE.Line(aimGeo, aimMat);
      this.aimLine.visible = false;
      this.scene.add(this.aimLine);

      // Mesa / Terreno 3D da Arena com textura da arena selecionada
      const arena = this.cfg.arena || G.Prog.ARENAS[0];
      const loader = new THREE.TextureLoader();
      const arenaTex = loader.load(G.arenaUrl(arena.id));
      if (THREE.sRGBEncoding) arenaTex.encoding = THREE.sRGBEncoding;
      arenaTex.anisotropy = this.texFac.maxAniso;
      this.arenaTex = arenaTex;

      // AlphaMap radial elíptico: dissolve o terreno da arena em preto absoluto (#000) ANTES das bordas retangulares -> vinheta infinita sem quinas em qualquer zoom!
      const alphaCanvas = document.createElement('canvas'); alphaCanvas.width = 512; alphaCanvas.height = 512;
      const ax = alphaCanvas.getContext('2d');
      ax.fillStyle = '#000000'; ax.fillRect(0, 0, 512, 512);
      const ag = ax.createRadialGradient(256, 256, 118, 256, 256, 232);
      ag.addColorStop(0, '#ffffff');
      ag.addColorStop(0.56, '#ffffff');
      ag.addColorStop(0.80, '#666666');
      ag.addColorStop(0.95, '#080808');
      ag.addColorStop(1, '#000000');
      ax.fillStyle = ag; ax.fillRect(0, 0, 512, 512);
      this.tableAlphaTex = this.texFac.makeTex(alphaCanvas, false);

      const tableGeo = new THREE.PlaneGeometry(34.0, 26.5);
      tableGeo.rotateX(-Math.PI / 2);
      const tableMat = new THREE.MeshStandardMaterial({
        map: arenaTex, alphaMap: this.tableAlphaTex, transparent: true,
        roughness: 0.86, metalness: 0.12
      });
      this.tableMesh = new THREE.Mesh(tableGeo, tableMat);
      this.tableMesh.position.y = TABLE_Y;
      this.tableMesh.receiveShadow = true;
      this.scene.add(this.tableMesh);
      this.vigMesh = null;

      // Gravuras douradas sutis dos slots na pedra da arena
      this.buildBoardPads();

      // Pilhas 3D físicas (Deck, Descarte, Almas) para ambos jogadores
      for (const p of [0, 1]) {
        const sl = this.slot(p);
        this.stacks['deck' + p] = new Stack3D(this.scene, this.texFac, 'deck', p, SLOTS.deck(sl));
        this.stacks['discard' + p] = new Stack3D(this.scene, this.texFac, 'discard', p, SLOTS.discard(sl));
        this.stacks['prize' + p] = new Stack3D(this.scene, this.texFac, 'prize', p, SLOTS.prize(sl));
      }

      // Loop principal de renderização 60fps
      this._lastT = performance.now();
      const tick = () => {
        if (this.dead) return;
        this._raf = requestAnimationFrame(tick);
        const now = performance.now();
        const dt = Math.min(0.05, (now - this._lastT) / 1000);
        this._lastT = now;

        this.cards3d.forEach((c3) => c3.update(now));
        this.fx3.update(now, dt);
        this.updatePads(now);

        // Respiração suave das auras de Deus / Efeito Contínuo no terreno da arena
        const breath = 0.5 + 0.5 * Math.sin(now * 0.0026);
        for (let sl = 0; sl < 2; sl++) {
          const sa = this.sideAuras[sl];
          const destOp = sa.active ? (sa.targetOp * (0.78 + breath * 0.28)) : 0;
          sa.mat.opacity = lerp(sa.mat.opacity, destOp, 0.08);
          const gh = this.godHalos[sl];
          gh.mat.opacity = lerp(gh.mat.opacity, gh.active ? (0.58 + breath * 0.28) : 0, 0.1);
          if (gh.active) gh.mesh.rotation.y = now * 0.00085;
          const ch = this.contHalos[sl];
          ch.mat.opacity = lerp(ch.mat.opacity, ch.active ? (0.52 + breath * 0.28) : 0, 0.1);
          if (ch.active) ch.mesh.rotation.y = -now * 0.0011;
          // Pulso Sonar contínuo das Armadilhas armadas (ondas concêntricas expansivas!)
          const ts = this.trapSonars[sl];
          if (ts) {
            if (ts.active) {
              const cycle = (now * 0.00048) % 1; // ~2.1s por pulso completo
              ts.rings.forEach((r) => {
                const p = (cycle + r.phase) % 1;
                const sc = 0.62 + easeOutCubic(p) * 1.95;
                r.mesh.scale.set(sc, 1, sc);
                r.mat.opacity = p < 0.12 ? (p / 0.12) * 0.88 : Math.pow(1 - p, 1.45) * 0.88;
              });
              const throb = Math.pow(Math.max(0, Math.sin(cycle * Math.PI * 2)), 2);
              ts.coreMat.opacity = 0.24 + throb * 0.56;
              ts.core.scale.setScalar(0.88 + throb * 0.36);
            } else {
              ts.rings.forEach((r) => { r.mat.opacity = lerp(r.mat.opacity, 0, 0.18); });
              ts.coreMat.opacity = lerp(ts.coreMat.opacity, 0, 0.18);
            }
          }
        }

        // Câmera inclinada com Zoom suave por scroll + tremor de impacto
        this.camZoom = lerp(this.camZoom, this.camZoomTarget, 0.14);
        const baseLook = this.camPreset === 1
          ? new THREE.Vector3(0, -0.25, 1.15)
          : new THREE.Vector3(0, -0.25, 1.85);
        this.camLookAt.lerp(baseLook, 0.08);
        const baseOffset = this.camPreset === 1
          ? new THREE.Vector3(0, 21.8, 10.6)
          : new THREE.Vector3(0, 18.2, 14.8);
        const zoomFactor = 1 + this.camZoom;
        const targetCamPos = this.camLookAt.clone().addScaledVector(baseOffset, zoomFactor);
        this.camBasePos.lerp(targetCamPos, 0.12);
        let sx = 0, sy = 0;
        if (now < this.camShakeUntil) {
          const amp = this.camShake * ((this.camShakeUntil - now) / 320);
          sx = (Math.random() - 0.5) * amp;
          sy = (Math.random() - 0.5) * amp;
        }
        this.camera.position.set(this.camBasePos.x + sx, this.camBasePos.y + sy, this.camBasePos.z);
        this.camera.lookAt(this.camLookAt);

        this.renderer.render(this.scene, this.camera);
      };
      this._raf = requestAnimationFrame(tick);
    }

    makeSlotPad(w, h, color, label, userData) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 356;
      const x = c.getContext('2d');
      x.strokeStyle = color; x.lineWidth = 6;
      x.setLineDash([14, 10]);
      x.strokeRect(10, 10, 236, 336);
      x.setLineDash([]);
      x.fillStyle = 'rgba(12,7,20,0.28)';
      x.fillRect(14, 14, 228, 328);
      if (label) {
        x.fillStyle = color;
        x.font = '700 26px "Alegreya Sans", sans-serif';
        x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(label.toUpperCase(), 128, 178);
      }
      const tx = this.texFac.makeTex(c);
      const geo = new THREE.PlaneGeometry(w, h); geo.rotateX(-Math.PI / 2);
      const mat = new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: 0.45, depthWrite: false });
      const m = new THREE.Mesh(geo, mat);
      m.position.y = 0.016;
      if (userData) m.userData = userData;
      return { mesh: m, mat, baseOp: 0.45, highlight: false };
    }

    buildBoardPads() {
      // Linha divisória central mística
      const divGeo = new THREE.PlaneGeometry(14.5, 0.08); divGeo.rotateX(-Math.PI / 2);
      const divMat = new THREE.MeshBasicMaterial({ color: 0xd8b468, transparent: true, opacity: 0.25, depthWrite: false });
      const divM = new THREE.Mesh(divGeo, divMat); divM.position.set(0, 0.015, -0.05);
      this.scene.add(divM); this._divM = divM;

      for (const sl of [0, 1]) {
        const p = sl === 0 ? this.localP : 1 - this.localP;
        const aP = this.makeSlotPad(AW + 0.22, AH + 0.22, '#e2be6c', t('d.active'), { pad: 'active', sl, p });
        const ap = SLOTS.active(sl); aP.mesh.position.set(ap.x, 0.016, ap.z);
        this.scene.add(aP.mesh); this.pads['active' + sl] = aP;

        const tP = this.makeSlotPad(CW + 0.16, CH + 0.16, '#e04884', t('d.trap'), { pad: 'trap', sl, p });
        const tp = SLOTS.trap(sl); tP.mesh.position.set(tp.x, 0.016, tp.z);
        this.scene.add(tP.mesh); this.pads['trap' + sl] = tP;

        const gP = this.makeSlotPad(CW + 0.16, CH + 0.16, '#f0cc6e', t('d.dominion'), { pad: 'god', sl, p });
        const gp = SLOTS.god(sl); gP.mesh.position.set(gp.x, 0.016, gp.z);
        this.scene.add(gP.mesh); this.pads['god' + sl] = gP;

        for (let i = 0; i < G.CFG.BENCH; i++) {
          const bP = this.makeSlotPad(CW + 0.12, CH + 0.12, '#a791c2', t('d.reserve'), { pad: 'bench', sl, p, i });
          const bp = SLOTS.bench(sl, i); bP.mesh.position.set(bp.x, 0.016, bp.z);
          this.scene.add(bP.mesh); this.pads['bench' + sl + '_' + i] = bP;
        }
      }
    }

    updatePads(now) {
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.008);
      Object.values(this.pads).forEach((pad) => {
        if (pad.highlight) {
          pad.mat.opacity = 0.65 + pulse * 0.35;
          pad.mat.color.setHex(0x63f5ff);
        } else {
          pad.mat.opacity = pad.baseOp;
          pad.mat.color.setHex(0xffffff);
        }
      });
    }

    onResize() {
      if (!this.renderer || !this.stageEl) return;
      const r = this.stageEl.getBoundingClientRect();
      const w = Math.max(320, r.width || innerWidth), h = Math.max(320, r.height || innerHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    }

    // Projeta uma posição 3D do mundo para coordenadas 2D de tela (para números de dano flutuantes!)
    worldToScreen(v) {
      const p = v.clone().project(this.camera);
      const r = this.stageEl.getBoundingClientRect();
      return [r.left + (p.x * 0.5 + 0.5) * r.width, r.top + (-p.y * 0.5 + 0.5) * r.height];
    }

    worldPosOf(uid) {
      const c3 = this.cards3d.get(uid);
      if (c3) return c3.mesh.position.clone();
      return new THREE.Vector3(0, 0.5, 0);
    }

    // ---------- sincronização do estado do motor -> cena 3D ----------
    getOrCreateCard(uid, opts) {
      let c3 = this.cards3d.get(uid);
      const I = this.g.inst[uid];
      if (!I) return null;
      if (!c3) {
        c3 = new Card3D(this.scene, this.texFac, uid, I.id, opts);
        // Nasce no topo do deck do dono para voar em 3D!
        const dk = this.stacks['deck' + I.owner];
        if (dk) {
          const sp = dk.topWorldPos();
          c3.snapTo(sp, new THREE.Euler(0, 0, Math.PI, 'YXZ'), new THREE.Vector3(0.85, 0.85, 0.85));
        }
        this.cards3d.set(uid, c3);
      } else if (c3.cardId !== I.id) {
        c3.cardId = I.id;
      }
      c3.mesh.visible = true;
      return c3;
    }

    liveInfo(uid) {
      const g = this.g; const I = g.inst[uid]; if (!I) return null;
      const c = g.c(uid);
      if (c.kind !== 'creature') return null;
      const maxHp = g.maxHP(uid);
      const leftHp = Math.max(0, maxHp - (I.dmg || 0));
      const condMeta = {
        poison: { ico: '☠', col: '#6bff5e', bg: 'rgba(12,42,18,0.95)' },
        burn: { ico: '🔥', col: '#ff8a47', bg: 'rgba(54,22,10,0.95)' },
        trance: { ico: '🌀', col: '#d89eff', bg: 'rgba(38,18,58,0.95)' },
        stun: { ico: '⚡', col: '#ffe266', bg: 'rgba(54,44,10,0.95)' },
        madness: { ico: '👁', col: '#ff70b8', bg: 'rgba(54,14,38,0.95)' }
      };
      const badges = Object.keys(I.conds || {}).filter((k) => I.conds[k]).map((k) => {
        const cm = condMeta[k] || { ico: '✦', col: CC[k] || '#ffd978', bg: 'rgba(18,12,28,0.95)' };
        return { ico: cm.ico, txt: G.L(G.COND[k]), col: cm.col, bg: cm.bg };
      });
      const isOh = !!(c.ab && c.ab.k === 'overheat');
      const effMeta = {
        noRetreat: { k: 'es.seal', ico: '🔒', col: '#ff7890', bg: 'rgba(54,16,28,0.95)' },
        noAtk: { k: 'es.tired', ico: '💤', col: '#cbd5e1', bg: 'rgba(26,30,44,0.95)' },
        guard: { k: 'es.guard', ico: '🛡', col: '#6ce8ff', bg: 'rgba(12,42,56,0.95)', val: '-' },
        atk: { k: 'es.atk', ico: '⚔', col: '#ffd978', bg: 'rgba(52,36,12,0.95)', val: '+' },
        force: { k: 'es.force', ico: '⚔', col: '#ffcf5c', bg: 'rgba(54,34,10,0.95)' },
        aegis: { k: 'es.aegis', ico: '🛡', col: '#a8f0ff', bg: 'rgba(16,42,56,0.95)' },
        ward: { k: 'es.ward', ico: '✦', col: '#b8f0ff', bg: 'rgba(16,42,56,0.95)' },
        feeble: { k: 'es.feeble', ico: '↓', col: '#9ec5ff', bg: 'rgba(20,34,68,0.95)', val: '-' },
        expose: { k: 'es.expose', ico: '🎯', col: '#ff8da6', bg: 'rgba(58,18,36,0.95)', val: '+' }
      };
      const seenEff = new Set();
      (I.effs || []).forEach((e) => {
        const em = effMeta[e.k];
        if (!em || seenEff.has(e.k)) return;
        seenEff.add(e.k);
        const suf = em.val && e.v ? ' ' + em.val + e.v : '';
        badges.push({ ico: em.ico, txt: t(em.k) + suf, col: em.col, bg: em.bg });
      });
      return {
        maxHp, leftHp,
        heat: isOh ? (I.heat || 0) : 0,
        maxHeat: isOh ? (c.ab.max || 4) : 0,
        att: (I.att || []).map((x) => g.c(x).aff),
        relicName: I.relic ? G.cardName(g.inst[I.relic].id) : '',
        badges
      };
    }

    picks() {
      if (this.tmode) return new Set(this.tmode.acts.map((a) => a.target).filter(Boolean));
      const a = this.askState;
      return a && a.req.from === 'board' ? new Set(a.req.options) : null;
    }

    render() {
      const g = this.g;
      const hp = this.handP();
      const can = this.canAct();
      const pk = this.picks();
      const playable = new Set(can ? g.legalActions(hp).filter((a) => a.u && g.P[hp].hand.includes(a.u)).map((a) => a.u) : []);
      const activeUids = new Set();

      // Atualiza luzes e auras luminosas 3D no terreno para Deuses e Efeitos Contínuos!
      for (const p of [0, 1]) {
        const sl = this.slot(p);
        const pl = g.P[p];
        const godCol = (pl.god && g.inst[pl.god]) ? (G.AFF[g.c(pl.god).aff].color || '#ffe08a') : null;
        const contCol = pl.conts.length ? ((G.pal(g.inst[pl.conts[pl.conts.length - 1].uid].id) || [])[0] || '#6fe3d6') : null;
        const col = godCol || contCol;
        const L = this.sideLights[sl];
        const SA = this.sideAuras[sl];
        if (col) {
          L.color.setHex(hexToInt(col));
          L.intensity = godCol ? 1.55 : 1.25;
          SA.mat.color.setHex(hexToInt(col));
          SA.active = true;
          SA.targetOp = godCol ? 0.34 : 0.28;
        } else {
          L.intensity = 0;
          SA.active = false;
        }
        const GH = this.godHalos[sl];
        GH.active = !!godCol;
        if (godCol) GH.mat.color.setHex(hexToInt(G.AFF[g.c(pl.god).aff].glow || godCol));
        const CH = this.contHalos[sl];
        CH.active = !!contCol;
        if (contCol) CH.mat.color.setHex(hexToInt(contCol));
        if (this.trapSonars && this.trapSonars[sl]) {
          this.trapSonars[sl].active = !!pl.trap;
        }
      }

      // Atualiza pilhas físicas 3D (Deck, Descarte, Almas)
      for (const p of [0, 1]) {
        const pl = g.P[p];
        const topDisc = pl.discard.length ? g.inst[pl.discard[pl.discard.length - 1]].id : null;
        this.stacks['deck' + p].setState(pl.deck.length, null);
        this.stacks['discard' + p].setState(pl.discard.length, topDisc);
        this.stacks['prize' + p].setState(pl.prizes.length, null);
      }

      // Posiciona cartas no tabuleiro (Ativo, Reserva, Armadilha, Contínuo, Deus)
      for (const p of [0, 1]) {
        const sl = this.slot(p);
        const pl = g.P[p];
        const isMine = this.cfg.spectate || p === hp;

        const statusKeysOf = (u) => {
          const I = g.inst[u]; if (!I) return [];
          const out = Object.keys(I.conds || {}).filter((k) => I.conds[k]);
          (I.effs || []).forEach((e) => { if (e && e.k) out.push(e.k); });
          const cc = g.c(u);
          if (cc && cc.ab && cc.ab.k === 'overheat' && (I.heat || 0) >= (cc.ab.max || 4) - 1 && !out.includes('burn')) out.push('burn');
          return out;
        };

        // Ativo
        if (pl.active) {
          const u = pl.active; activeUids.add(u);
          const I = g.inst[u];
          const c3 = this.getOrCreateCard(u, { active: true, zone: 'board', owner: p });
          c3.setSize(true); c3.zone = 'board'; c3.owner = p; c3.faceDown = false;
          c3.isPlayable = can && p === g.cur;
          c3.isPick = !!(pk && pk.has(u));
          const li = this.liveInfo(u);
          c3.setTexture(this.texFac.getLiveCardTex(u, I.id, li));
          c3.setRelic(I.relic || null, I.relic && g.inst[I.relic] ? g.inst[I.relic].id : null);
          c3.setStatuses(statusKeysOf(u));
          c3.setStatusBadges(li && li.badges);
          const ap = SLOTS.active(sl);
          c3.flyTo(new THREE.Vector3(ap.x, ap.y, ap.z), new THREE.Euler(0, 0, 0, 'YXZ'), new THREE.Vector3(1, 1, 1), this.dur(360));
        }

        // Reserva
        pl.bench.forEach((u, idx) => {
          activeUids.add(u);
          const I = g.inst[u];
          const c3 = this.getOrCreateCard(u, { active: false, zone: 'board', owner: p });
          c3.setSize(false); c3.zone = 'board'; c3.owner = p; c3.faceDown = false;
          c3.isPlayable = false;
          c3.isPick = !!(pk && pk.has(u));
          const li = this.liveInfo(u);
          c3.setTexture(this.texFac.getLiveCardTex(u, I.id, li));
          c3.setRelic(I.relic || null, I.relic && g.inst[I.relic] ? g.inst[I.relic].id : null);
          c3.setStatuses(statusKeysOf(u));
          c3.setStatusBadges(li && li.badges);
          const bp = SLOTS.bench(sl, idx);
          c3.flyTo(new THREE.Vector3(bp.x, bp.y, bp.z), new THREE.Euler(0, 0, 0, 'YXZ'), new THREE.Vector3(1, 1, 1), this.dur(360));
        });

        // Armadilha (sempre virada para baixo na mesa 3D; dono pode clicar para espiar!)
        if (pl.trap) {
          const u = pl.trap; activeUids.add(u);
          const c3 = this.getOrCreateCard(u, { active: false, zone: 'trap', owner: p, faceDown: true });
          c3.setSize(false); c3.zone = 'trap'; c3.owner = p; c3.faceDown = true;
          c3.isPlayable = false; c3.isPick = false;
          c3.setTexture(this.texFac.getStaticCardTex(g.inst[u].id));
          const tp = SLOTS.trap(sl);
          // Virada para baixo = rotZ = Math.PI!
          c3.flyTo(new THREE.Vector3(tp.x, tp.y + 0.04, tp.z), new THREE.Euler(0, 0, Math.PI, 'YXZ'), new THREE.Vector3(0.95, 1, 0.95), this.dur(380), 1.4);
        }

        // Efeitos Contínuos
        pl.conts.forEach((x, idx) => {
          const u = x.uid; activeUids.add(u);
          const c3 = this.getOrCreateCard(u, { active: false, zone: 'cont', owner: p });
          c3.setSize(false); c3.zone = 'cont'; c3.owner = p; c3.faceDown = false;
          c3.isPlayable = false; c3.isPick = false;
          c3.setTexture(this.texFac.getStaticCardTex(g.inst[u].id));
          const cp = SLOTS.cont(sl, idx);
          c3.flyTo(new THREE.Vector3(cp.x, cp.y, cp.z), new THREE.Euler(0, 0, 0, 'YXZ'), new THREE.Vector3(0.86, 1, 0.86), this.dur(360));
        });

        // Domínio / Deus
        if (pl.god) {
          const u = pl.god; activeUids.add(u);
          const c3 = this.getOrCreateCard(u, { active: false, zone: 'god', owner: p });
          c3.setSize(false); c3.zone = 'god'; c3.owner = p; c3.faceDown = false;
          c3.isPlayable = false; c3.isPick = false;
          c3.setTexture(this.texFac.getStaticCardTex(g.inst[u].id));
          const gp = SLOTS.god(sl);
          c3.flyTo(new THREE.Vector3(gp.x, gp.y + 0.05, gp.z), new THREE.Euler(0, 0, 0, 'YXZ'), new THREE.Vector3(0.96, 1, 0.96), this.dur(400), 1.6);
        }

        // Mão 3D em leque (jogador na frente voltada para a câmera; oponente atrás virada para baixo!)
        const hand = pl.hand;
        const n = hand.length;
        const isBottomHand = p === hp;
        const faceUp = isBottomHand && (this.cfg.spectate || this.humans[p]);
        hand.forEach((u, i) => {
          activeUids.add(u);
          const c3 = this.getOrCreateCard(u, { active: false, zone: isBottomHand ? 'hand' : 'opphand', owner: p, faceDown: !faceUp });
          c3.setSize(false);
          c3.zone = isBottomHand ? 'hand' : 'opphand';
          c3.owner = p;
          c3.faceDown = !faceUp;
          c3.isPlayable = isBottomHand && playable.has(u);
          c3.isPick = false;
          if (faceUp) c3.setTexture(this.texFac.getStaticCardTex(g.inst[u].id));

          const tt = n > 1 ? (i / (n - 1) - 0.5) * 2 : 0; // -1 .. +1
          if (isBottomHand) {
            c3.clearRelic(); c3.clearStatuses();
            const spread = Math.min(11.4, Math.max(2.4, (n - 1) * 1.72));
            const x = tt * (spread / 2);
            const z = 8.05 + tt * tt * 0.42 + i * 0.025;
            const y = 2.45 - Math.abs(tt) * 0.12 + i * 0.032;
            const rot = new THREE.Euler(0.62, -tt * 0.12, faceUp ? -tt * 0.07 : Math.PI, 'YXZ');
            c3.flyTo(new THREE.Vector3(x, y, z), rot, new THREE.Vector3(0.88, 1, 0.88), this.dur(360), 1.25);
          } else {
            c3.clearRelic(); c3.clearStatuses();
            const spread = Math.min(8.6, Math.max(1.8, (n - 1) * 1.25));
            const x = tt * (spread / 2);
            const z = -7.95 - tt * tt * 0.35;
            const y = 1.15 + i * 0.02;
            const rot = new THREE.Euler(-0.36, tt * 0.1, Math.PI, 'YXZ');
            c3.flyTo(new THREE.Vector3(x, y, z), rot, new THREE.Vector3(0.78, 1, 0.78), this.dur(340), 1.0);
          }
        });
      }

      // Cartas que saíram de jogo/mão voam até o destino (Descarte, Deck ou alvo acoplado) e depois são liberadas!
      const toRemove = [];
      this.cards3d.forEach((c3, u) => {
        if (activeUids.has(u)) return;
        toRemove.push(u);
      });
      toRemove.forEach((u) => {
        const c3 = this.cards3d.get(u);
        this.cards3d.delete(u);
        if (!c3) return;
        if (!c3.mesh.visible) { c3.dispose(); return; } // Já pulverizada no KO!
        const I = g.inst[u];
        let dest = null;
        if (I) {
          const pl = g.P[I.owner];
          if (pl.discard.includes(u)) dest = this.stacks['discard' + I.owner].topWorldPos();
          else if (pl.deck.includes(u)) dest = this.stacks['deck' + I.owner].topWorldPos();
          else {
            for (const x of g.allInPlay()) {
              const J = g.inst[x];
              if ((J.att || []).includes(u) || J.relic === u || (J.under || []).includes(u)) {
                dest = this.worldPosOf(x); break;
              }
            }
          }
        }
        if (dest) {
          const dur = this.dur(340);
          const from = c3.mesh.position.clone();
          const t0 = performance.now();
          this.fx3.add({
            update: (now) => {
              const k = clamp((now - t0) / dur, 0, 1);
              const e = easeInOutQuad(k);
              c3.mesh.position.lerpVectors(from, dest, e);
              c3.mesh.position.y += Math.sin(k * Math.PI) * 1.4;
              c3.mesh.scale.setScalar(lerp(0.92, 0.35, e));
              return k < 1;
            },
            dispose: () => c3.dispose()
          });
        } else {
          c3.dispose();
        }
      });

      // Destaque dos pads de reserva durante modo alvo (tmode)
      const benchPick = this.tmode && this.tmode.acts.some((a) => a.type === 'bench');
      Object.values(this.pads).forEach((pd) => {
        pd.highlight = !!(benchPick && pd.mesh.userData.pad === 'bench' && pd.mesh.userData.sl === this.slot(g.cur));
      });

      this.renderHUD();
      if (!this.prevId && g.P[hp].active) this.preview(g.inst[g.P[hp].active].id);
    }

    renderHUD() {
      const g = this.g;
      for (const p of [0, 1]) {
        const pl = g.P[p];
        const bar = this.z['bar' + this.slot(p)];
        bar.className = 'd3d-pbar ' + (this.slot(p) === 1 ? 'top' : 'bot') + (g.cur === p && g.turn > 0 ? ' cur' : '');
        const emo = bar.querySelector('.emobub');
        G.fill(bar,
          el('div.avatar', { style: { backgroundImage: `url(${G.artUrl(pl.avatar || 'h3_11')})`, width: '38px', height: '38px' } }),
          el('div.grow', { style: { minWidth: 0 } },
            el('div.nm', pl.name),
            el('div.sub', `${t('d.hand', { n: pl.hand.length })} · ${t('d.souls')}: ${pl.prizes.length} · ${t('d.deck')}: ${pl.deck.length}`)),
          el('button.btn.small.ghost', { title: t('d.discard'), onclick: () => this.showDiscard(p) }, `☠ ${pl.discard.length}`)
        );
        if (emo) bar.appendChild(emo);
      }

      const pl = g.P[g.cur]; const f = pl.flags || {};
      const chip = (on, k) => el('span.d3d-chip' + (on ? '.used' : ''), (on ? '✓ ' : '○ ') + t(k));
      G.fill(this.z.info,
        el('b', g.turn ? t('d.turnN', { n: g.turn }) : t('d.setup')),
        g.turn ? el('span.d3d-turnwho', g.P[g.cur].name) : null,
        (this.canAct() || (this.humans[g.cur] && g.cur === this.handP() && !this.cfg.spectate)) && g.turn
          ? el('div.d3d-chips', chip(f.attached, 'd.fCharge'), chip(f.action, 'd.fAction'), chip(f.retreated, 'd.fRetreat')) : null
      );

      const btns = []; const tools = [];
      if (!this.cfg.spectate && this.humans[g.cur] && g.cur === this.handP() && g.turn > 0) {
        btns.push(el('button.btn.primary.endbtn', { disabled: !this.canAct(), onclick: () => this.endTurn() }, t('d.end')));
      }
      if (this.cfg.spectate && this.specbar) G.fill(this.z.specSlot, this.specbar);
      else if (this.cfg.bo3 || this.cfg.format) {
        const fmt = this.cfg.format && G.getFormat ? G.getFormat(this.cfg.format) : null;
        const sb = this.cfg.bo3;
        G.fill(this.z.specSlot, el('div.series-hud',
          fmt ? el('span.sh-fmt', G.L(fmt.short || fmt.name)) : null,
          sb ? el('span.sh-game', t('bo3.tag', { g: sb.game })) : null,
          sb ? el('b.sh-score', `${sb.score[0]} × ${sb.score[1]}`) : null));
      } else G.fill(this.z.specSlot);
      tools.push(el('button.btn.small.ghost', {
        title: t('d.camToggleTitle'),
        onclick: () => { this.camPreset = this.camPreset ? 0 : 1; G.click(); this.renderHUD(); }
      }, this.camPreset ? t('d.camHigh') : t('d.camTable')));
      tools.push(el('button.btn.small.ghost.d3d-zoombtn', {
        title: t('d.zoomTitle'),
        onclick: () => { this.camZoomTarget = 0; G.click(); this.updateZoomBtn(); }
      }, '🔍 100%'));
      if (this.mp) tools.push(el('button.btn.icon.ghost', { 'aria-label': t('mp.emotes'), title: t('mp.emotes'), onclick: () => this.openEmotes() }, '💬'));
      tools.push(el('button.btn.icon.ghost', { html: G.ICON.log, 'aria-label': t('log'), onclick: () => this.showLog() }));
      if (!this.cfg.spectate) tools.push(el('button.btn.icon.ghost', { html: G.ICON.flag, 'aria-label': t('d.menu'), onclick: () => this.menu() }));

      G.fill(this.z.btns, ...btns);
      G.fill(this.z.tools, ...tools);
      document.body.classList.toggle('cur-wait', !this.cfg.spectate && !this.canAct() && !this.askState && !g.over);
      document.body.classList.toggle('cur-target', !!(this.askState && this.askState.req.from === 'board'));
    }

    updateZoomBtn() {
      const b = this.z.tools && this.z.tools.querySelector('.d3d-zoombtn');
      if (b) b.textContent = '🔍 ' + Math.round((1 - this.camZoomTarget) * 100) + '%';
    }

    // ---------- Tooltip de Relíquia (Hover) + Menu Pop-Up Contextual Desktop ----------
    showRelicTip(relicCardId, clientX, clientY) {
      const c = G.CARDS[relicCardId];
      if (!c) return;
      if (this.relicTipEl && this.relicTipEl.dataset.rid === relicCardId) {
        this.positionFloating(this.relicTipEl, clientX + 18, clientY - 12);
        return;
      }
      this.hideRelicTip();
      const tip = el('div.d3d-relictip', { dataset: { rid: relicCardId } },
        el('div.d3d-rt-head',
          el('div.d3d-rt-art', { style: { backgroundImage: `url(${G.artUrl(c.art)})` } }),
          el('div.grow',
            el('small', t('kindRelic').toUpperCase()),
            el('b', G.L(c.name)))),
        el('div.d3d-rt-body', G.cardText ? G.cardText(c, G.lang) : G.L(c.text || '')));
      this.root.appendChild(tip);
      this.relicTipEl = tip;
      this.positionFloating(tip, clientX + 18, clientY - 12);
      this.preview(relicCardId);
    }
    hideRelicTip() {
      if (this.relicTipEl) { this.relicTipEl.remove(); this.relicTipEl = null; }
      if (this.hoveredRelicCard) { this.hoveredRelicCard.relicHovered = false; this.hoveredRelicCard = null; }
    }
    positionFloating(node, x, y) {
      const maxR = Math.max(360, innerWidth - 278);
      const maxB = innerHeight - 14;
      node.style.left = '0px'; node.style.top = '0px';
      const r = node.getBoundingClientRect();
      let lx = x, ly = y;
      if (lx + r.width > maxR) lx = Math.max(14, x - r.width - 28);
      if (ly + r.height > maxB) ly = Math.max(14, maxB - r.height);
      if (lx < 14) lx = 14;
      if (ly < 14) ly = 14;
      node.style.left = Math.round(lx) + 'px';
      node.style.top = Math.round(ly) + 'px';
    }
    closePopup() {
      if (this.popupEl) { this.popupEl.remove(); this.popupEl = null; }
      if (this._popOutside) { window.removeEventListener('pointerdown', this._popOutside, true); this._popOutside = null; }
    }
    openPopup(anchorXY, headEl, bodyEl) {
      this.closePopup();
      this.hideRelicTip();
      const closeBtn = el('button.d3d-pop-x', { html: G.ICON.close, 'aria-label': t('close'), onclick: () => this.closePopup() });
      const pop = el('div.d3d-pop', el('div.d3d-pop-head', headEl, closeBtn), bodyEl);
      this.root.appendChild(pop);
      this.popupEl = pop;
      const [ax, ay] = anchorXY || [innerWidth * 0.42, innerHeight * 0.48];
      this.positionFloating(pop, ax + 18, ay - 30);
      setTimeout(() => {
        if (this.popupEl !== pop) return;
        this._popOutside = (ev) => {
          if (!pop.contains(ev.target)) this.closePopup();
        };
        window.addEventListener('pointerdown', this._popOutside, true);
      }, 20);
      return { close: () => this.closePopup(), el: pop };
    }

    // ---------- Raycasting & Interação 3D (Scroll Zoom, Hover Relíquia/Carta, Clique & Arraste 3D!) ----------
    updateMouseNDC(ev) {
      const r = this.renderer.domElement.getBoundingClientRect();
      this.mouseNDC.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
      this.mouseNDC.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
    }

    pickAt(ev, opts) {
      this.updateMouseNDC(ev);
      this.raycaster.setFromCamera(this.mouseNDC, this.camera);
      // Prioridade 1: Medalhões 3D de Relíquia (para hover e clique direto na arte da relíquia!)
      if (!opts || !opts.ignoreRelics) {
        const relics = [];
        this.cards3d.forEach((c3) => {
          if (c3.mesh.visible && c3.relicMesh) relics.push(c3.relicMesh);
        });
        if (relics.length) {
          const rh = this.raycaster.intersectObjects(relics, false);
          if (rh.length) return rh[0];
        }
      }
      const objs = [];
      this.cards3d.forEach((c3) => {
        if (!c3.mesh.visible) return;
        if (opts && opts.ignoreUid && c3.uid === opts.ignoreUid) return;
        objs.push(c3.mesh);
      });
      if (!opts || !opts.cardsOnly) {
        Object.values(this.stacks).forEach((st) => {
          if (st.stackMesh.visible) objs.push(st.stackMesh);
          st.prizeCards.forEach((pm) => { if (pm.visible) objs.push(pm); });
        });
        Object.values(this.pads).forEach((pd) => objs.push(pd.mesh));
      }
      const hits = this.raycaster.intersectObjects(objs, false);
      return hits.length ? hits[0] : null;
    }

    bindPointer() {
      const dom = this.renderer.domElement;
      let downInfo = null;

      // Zoom suave com a roda do mouse (scroll para aproximar ou afastar a mesa 3D!)
      dom.addEventListener('wheel', (ev) => {
        ev.preventDefault();
        this.camZoomTarget = clamp(this.camZoomTarget + Math.sign(ev.deltaY) * 0.08, -0.34, 0.45);
        this.updateZoomBtn();
      }, { passive: false });

      dom.addEventListener('pointermove', (ev) => {
        if (this.dragState) {
          this.updateMouseNDC(ev);
          this.raycaster.setFromCamera(this.mouseNDC, this.camera);
          const pt = new THREE.Vector3();
          if (this.raycaster.ray.intersectPlane(this.dragPlane, pt)) {
            const c3 = this.dragState.c3;
            const dx = pt.x - c3.mesh.position.x, dz = pt.z - c3.mesh.position.z;
            c3.mesh.position.lerp(new THREE.Vector3(pt.x, 1.85, pt.z), 0.45);
            c3.mesh.rotation.set(0.32 + clamp(dz * 0.14, -0.35, 0.35), 0, clamp(-dx * 0.18, -0.38, 0.38));
            c3.mesh.scale.set(1.06, 1.06, 1.06);
            if (G.HandCursor && G.HandCursor.setHoldAnchor) {
              c3.mesh.updateMatrixWorld();
              const corner = new THREE.Vector3(CW * 0.50, 0.04, CH * 0.48).applyMatrix4(c3.mesh.matrixWorld);
              corner.project(this.camera);
              const rect = dom.getBoundingClientRect();
              G.HandCursor.setHoldAnchor(rect.left + (corner.x * 0.5 + 0.5) * rect.width, rect.top + (-corner.y * 0.5 + 0.5) * rect.height);
            }
          }
          return;
        }
        if (this.boardDrag) {
          this.updateMouseNDC(ev);
          this.raycaster.setFromCamera(this.mouseNDC, this.camera);
          const pt = new THREE.Vector3();
          const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.35);
          if (this.raycaster.ray.intersectPlane(groundPlane, pt)) {
            const start = this.boardDrag.c3.mesh.position.clone().setY(0.55);
            const mid = start.clone().lerp(pt, 0.5); mid.y += 1.65;
            const pts = new THREE.QuadraticBezierCurve3(start, mid, pt).getPoints(18);
            this.aimLine.geometry.setFromPoints(pts);
            this.aimLine.visible = true;
          }
          return;
        }
        // Arraste 3D: carta da mão OU criatura no tabuleiro (para atacar/recuar/dons via pop-up!)
        if (downInfo && downInfo.c3 && this.canAct()) {
          if (Math.hypot(ev.clientX - downInfo.sx, ev.clientY - downInfo.sy) > 14) {
            if (downInfo.c3.zone === 'hand') {
              this.closePopup();
              this.startDrag3D(downInfo.c3);
              downInfo = null;
              return;
            }
            if (downInfo.c3.zone === 'board' && downInfo.c3.owner === this.g.cur) {
              this.closePopup();
              this.boardDrag = { c3: downInfo.c3 };
              downInfo = null;
              G.audio.play('card');
              return;
            }
          }
        }
        const hit = this.pickAt(ev, { cardsOnly: true });
        const ud = hit && hit.object.userData ? hit.object.userData : null;
        // Hover sobre o medalhão 3D brilhante de Relíquia -> exibe tooltip detalhado da relíquia!
        if (ud && ud.isRelicBadge) {
          if (this.hoveredCard && this.hoveredCard !== ud.card3d) { this.hoveredCard.hovered = false; this.hoveredCard = null; }
          if (this.hoveredRelicCard && this.hoveredRelicCard !== ud.card3d) this.hoveredRelicCard.relicHovered = false;
          ud.card3d.relicHovered = true;
          this.hoveredRelicCard = ud.card3d;
          this.showRelicTip(ud.relicCardId, ev.clientX, ev.clientY);
          dom.style.cursor = 'pointer';
          return;
        }
        this.hideRelicTip();
        const c3 = ud && ud.card3d ? ud.card3d : null;
        if (this.hoveredCard && this.hoveredCard !== c3) {
          this.hoveredCard.hovered = false;
          this.hoveredCard = null;
        }
        if (c3) {
          const canSee = !c3.faceDown || c3.zone === 'trap' && (this.cfg.spectate || c3.owner === this.handP());
          if (!c3.faceDown || c3.zone === 'hand') {
            c3.hovered = true;
            this.hoveredCard = c3;
          }
          if (canSee && this.g.inst[c3.uid]) this.preview(this.g.inst[c3.uid].id);
          dom.style.cursor = 'pointer';
        } else {
          dom.style.cursor = 'default';
        }
      });

      dom.addEventListener('pointerdown', (ev) => {
        if (ev.button === 2) return;
        const hit = this.pickAt(ev);
        if (!hit) { downInfo = null; return; }
        const ud = hit.object.userData || {};
        downInfo = { sx: ev.clientX, sy: ev.clientY, c3: ud.card3d || null, ud };
      });

      dom.addEventListener('pointerup', (ev) => {
        if (this.dragState) {
          this.endDrag3D(ev);
          return;
        }
        if (this.boardDrag) {
          const bd = this.boardDrag; this.boardDrag = null;
          this.aimLine.visible = false;
          const hit = this.pickAt(ev, { ignoreUid: bd.c3.uid, ignoreRelics: true });
          const targetC3 = hit && hit.object.userData && hit.object.userData.card3d;
          // Se arrastou Ativo diretamente sobre criatura da própria Reserva e pode recuar -> abre pop-up focado ou recua!
          let focus = null;
          if (targetC3 && targetC3.zone === 'board') {
            if (targetC3.owner !== bd.c3.owner) focus = 'attack';
            else if (this.g.P[bd.c3.owner].active === bd.c3.uid && this.g.P[bd.c3.owner].bench.includes(targetC3.uid)) focus = 'retreat:' + targetC3.uid;
          }
          this.onTok(bd.c3.uid, [ev.clientX, ev.clientY], focus);
          return;
        }
        if (!downInfo) return;
        const dist = Math.hypot(ev.clientX - downInfo.sx, ev.clientY - downInfo.sy);
        const info = downInfo; downInfo = null;
        if (dist > 18) return;

        if (info.ud && info.ud.isRelicBadge) {
          this.hideRelicTip();
          G.ui.zoom(info.ud.relicCardId);
          return;
        }
        if (info.c3) {
          const c3 = info.c3;
          if (c3.zone === 'hand') { this.openHand(c3.uid, [ev.clientX, ev.clientY]); return; }
          if (c3.zone === 'board') { this.onTok(c3.uid, [ev.clientX, ev.clientY]); return; }
          if (c3.zone === 'trap') {
            if (this.cfg.spectate || c3.owner === this.handP()) G.ui.zoom(this.g.inst[c3.uid].id);
            else G.ui.toast(t('d.trapSecret'));
            return;
          }
          if ((c3.zone === 'god' || c3.zone === 'cont') && this.g.inst[c3.uid]) {
            G.ui.zoom(this.g.inst[c3.uid].id); return;
          }
        }
        if (info.ud && info.ud.pileKind === 'discard') {
          this.showDiscard(info.ud.pilePlayer); return;
        }
        if (info.ud && info.ud.pad === 'bench' && this.tmode) {
          const ba = this.tmode.acts.find((a) => a.type === 'bench');
          if (ba) { this.exitTarget(); this.doAct(ba); }
        }
      });

      dom.addEventListener('contextmenu', (ev) => {
        ev.preventDefault();
        const hit = this.pickAt(ev, { cardsOnly: true });
        const ud = hit && hit.object.userData;
        if (ud && ud.isRelicBadge) { G.ui.zoom(ud.relicCardId); return; }
        const c3 = ud && ud.card3d;
        if (c3 && (!c3.faceDown || (c3.zone === 'trap' && (this.cfg.spectate || c3.owner === this.handP()))) && this.g.inst[c3.uid]) {
          G.ui.zoom(this.g.inst[c3.uid].id);
        }
      });
    }

    startDrag3D(c3) {
      const acts = this.actsFor(c3.uid);
      if (!acts.length) return;
      c3.dragging = true; c3.hovered = false; c3.anim = null;
      document.body.classList.add('cur-hold');
      this.dragState = { c3, acts };
      // Acende alvos válidos na mesa 3D!
      acts.forEach((a) => {
        if (a.target) { const tc = this.cards3d.get(a.target); if (tc) tc.isPick = true; }
        if (a.type === 'bench') {
          const sl = this.slot(this.g.cur);
          for (let i = 0; i < G.CFG.BENCH; i++) { const pd = this.pads['bench' + sl + '_' + i]; if (pd) pd.highlight = true; }
        }
        if (a.type === 'god') { const pd = this.pads['god' + this.slot(this.g.cur)]; if (pd) pd.highlight = true; }
        if (a.type === 'trap') { const pd = this.pads['trap' + this.slot(this.g.cur)]; if (pd) pd.highlight = true; }
      });
      G.audio.play('card');
    }

    endDrag3D(ev) {
      const st = this.dragState; this.dragState = null;
      st.c3.dragging = false;
      document.body.classList.remove('cur-hold');
      if (G.HandCursor && G.HandCursor.setHoldAnchor) G.HandCursor.setHoldAnchor(null, null);
      this.cards3d.forEach((c) => { c.isPick = false; });
      Object.values(this.pads).forEach((p) => { p.highlight = false; });

      const hit = this.pickAt(ev, { ignoreUid: st.c3.uid, ignoreRelics: true });
      let chosen = null;
      if (hit && hit.object.userData.card3d) {
        const tu = hit.object.userData.card3d.uid;
        chosen = st.acts.find((x) => x.target === tu);
      }
      if (!chosen && hit && hit.object.userData.pad === 'bench') {
        chosen = st.acts.find((x) => x.type === 'bench');
      }
      if (!chosen && st.c3.mesh.position.z < 6.4) {
        chosen = st.acts.find((x) => ['effect', 'action', 'god', 'trap', 'bench'].includes(x.type));
      }
      if (chosen) this.doAct(chosen);
      else {
        this.render();
        // Se soltou sem alvo direto no tabuleiro, abre o pop-up contextual com as opções dessa carta!
        if (st.acts.length) this.openHand(st.c3.uid, [ev.clientX, ev.clientY]);
      }
    }

    // ---------- ações, modais, perguntas, mentor, MP (paridade total!) ----------
    preview(id) { if (this.prevId === id) return; this.prevId = id; G.fill(this.prev, G.ui.card(id, { w: 222 })); }
    actsFor(u) { const g = this.g; return g.legalActions(g.cur).filter((a) => a.u === u); }
    async doAct(a) {
      if (!this.canAct()) return;
      G.click();
      if (this.mp) this.mp.sendAct(a);
      await this.g.perform(this.g.cur, a);
      this.render(); this.refreshMentor();
    }
    async endTurn() {
      if (!this.canAct()) return; const g = this.g; const p = g.cur;
      const canAtk = g.P[p].active && g.c(g.P[p].active).attacks.some((_, i) => g.canAttack(p, i));
      if (G.Prog.d.settings.confirmEnd && canAtk && !(await G.ui.confirm(t('d.endQ'), t('d.end')))) return;
      this.doAct({ type: 'end' });
    }
    whyNot(u) {
      const g = this.g; const p = g.cur; const c = g.c(u); const pl = g.P[p];
      if (!this.canAct()) return t('why.notYourTurn');
      switch (c.kind) {
        case 'creature': if (c.stage === 0) return pl.bench.length >= G.CFG.BENCH ? t('why.benchFull') : ''; return g.isFirstTurn(p) ? t('why.firstAscend') : t('why.noBase', { n: G.cardName(c.from) });
        case 'charge': return pl.flags.attached ? t('why.chargeUsed') : '';
        case 'relic': return t('why.noRelicTarget');
        case 'action': return pl.flags.action ? t('why.actionUsed') : (p === g.first && g.turn === 1) ? t('why.firstAction') : t('why.noEffect');
        case 'god': return pl.flags.god ? t('why.godUsed') : t('why.sameGod');
        case 'trap': return pl.trap ? t('why.trapFull') : t('why.trapUsed');
        case 'unique': return pl.flags.unique ? t('why.uniqueUsed') : (p === g.first && g.turn === 1 && c.uq !== 'heal') ? t('why.firstUnique') : t('why.noEffect');
        case 'effect': return c.mode === 'cont' && pl.conts.length >= G.CFG.CONT_SLOTS ? t('why.contFull') : t('why.noEffect');
        case 'marker': return t('why.marker');
      }
      return '';
    }
    enterTarget(u) {
      const acts = this.actsFor(u).filter((a) => a.target || a.type === 'bench'); if (!acts.length) return;
      this.tmode = { u, acts }; this.render(); if (this.tPrompt) this.tPrompt.remove();
      this.tPrompt = el('div.prompt', el('span', t('d.pickTarget', { c: G.cardName(this.g.inst[u].id) })), el('button.btn.small', { onclick: () => this.exitTarget() }, t('cancel')));
      this.root.appendChild(this.tPrompt);
    }
    exitTarget() { this.tmode = null; if (this.tPrompt) this.tPrompt.remove(); this.tPrompt = null; this.render(); }
    openHand(u, anchorXY) {
      const g = this.g; if (!g.inst[u]) return; const id = g.inst[u].id;
      const c = G.CARDS[id];
      this.preview(id);
      const acts = this.canAct() ? this.actsFor(u) : [];
      const pos = (x) => (g.P[g.cur].active === x ? t('d.active') : t('d.reserve'));
      const box = el('div.d3d-pop-body');
      acts.forEach((a) => {
        let lb; switch (a.type) {
          case 'bench': lb = t('act.bench'); break;
          case 'ascend': lb = t('act.ascend', { n: G.cardName(g.inst[a.target].id) }); break;
          case 'attach': lb = t('act.attach', { n: G.cardName(g.inst[a.target].id), p: pos(a.target) }); break;
          case 'relic': lb = t('act.relic', { n: G.cardName(g.inst[a.target].id), p: pos(a.target) }); break;
          case 'trap': lb = t('act.trap'); break;
          case 'unique': lb = t('act.unique'); break;
          default: lb = t('act.play');
        }
        box.appendChild(el('button.btn.primary.small', { onclick: () => { this.closePopup(); this.doAct(a); } }, lb));
      });
      if (!acts.length && this.humans[g.inst[u].owner] && !this.cfg.spectate) {
        const w2 = this.whyNot(u); if (w2) box.appendChild(el('div.why', w2));
      }
      if (acts.some((a) => a.target || a.type === 'bench')) {
        box.appendChild(el('button.btn.small', { onclick: () => { this.closePopup(); this.enterTarget(u); } }, t('d.pickOnBoard')));
      }
      box.appendChild(el('button.btn.small.ghost', { onclick: () => { this.closePopup(); G.ui.zoom(id); } }, '🔍 ' + (G.lang === 'en' ? 'Inspect card' : 'Ampliar carta')));
      box.appendChild(el('button.btn.small', { onclick: () => { this.closePopup(); G.ui.zoom(id, null, { textMode: true }); } }, 'A+ ' + t('zoom.textBtn')));
      const head = el('div.d3d-pop-title',
        el('div.d3d-pop-thumb', { style: { backgroundImage: `url(${G.artUrl(c.art)})` } }),
        el('div.grow', el('b', G.L(c.name)), el('small', G.kindLabel(c))));
      const xy = anchorXY || this.worldToScreen(this.worldPosOf(u));
      this.openPopup(xy, head, box);
    }
    onTok(u, anchorXY, focus) {
      const g = this.g; const a = this.askState;
      if (this.tmode) { const ac = this.tmode.acts.find((x) => x.target === u); if (ac) { G.click(); this.exitTarget(); this.doAct(ac); } else G.audio.play('error'); return; }
      if (a && a.req.from === 'board') { if (a.req.options.includes(u)) { G.click(); a.finish([u]); } else G.audio.play('error'); return; }
      const I = g.inst[u]; if (!I) return;
      const c = g.c(u); const p = I.owner;
      this.preview(I.id);
      const maxHp = g.maxHP(u), leftHp = Math.max(0, maxHp - (I.dmg || 0));
      const box = el('div.d3d-pop-body');

      // Resumo rápido de status, calor, cargas e relíquia com arte!
      const isOh = c.ab && c.ab.k === 'overheat';
      const curH = isOh ? (I.heat || 0) : 0, maxH = isOh ? (c.ab.max || 4) : 4;
      const meta = el('div.d3d-pop-meta',
        el('div.d3d-pop-stat', el('span', t('hp')), el('b', leftHp + ' / ' + maxHp)),
        isOh ? el('div.d3d-pop-stat', el('span', t('d.heatLabel')), el('span.row', { style: { gap: '5px', alignItems: 'center' } }, heatClockEl(curH, maxH, '.inline'), el('span.heat-pill' + (curH >= maxH - 1 ? '.crit' : curH > 0 ? '.hot' : ''), curH + '/' + maxH))) : null,
        (I.att || []).length ? el('div.d3d-pop-stat', el('span', t('d.charges')), el('span.row', { style: { gap: '2px' } }, (I.att || []).map((x) => G.orb(g.c(x).aff)))) : null);
      box.appendChild(meta);

      if (I.relic && g.inst[I.relic]) {
        const rc = G.CARDS[g.inst[I.relic].id];
        box.appendChild(el('button.d3d-pop-relic', { onclick: () => { this.closePopup(); G.ui.zoom(rc.id); } },
          el('div.d3d-pop-rart', { style: { backgroundImage: `url(${G.artUrl(rc.art)})` } }),
          el('div.grow', el('small', t('kindRelic')), el('b', G.L(rc.name)))));
      }

      const condList = Object.keys(I.conds || {}).filter((k) => I.conds[k]).map((k) => G.L(G.COND[k]));
      if (condList.length) box.appendChild(el('div.d3d-pop-conds', condList.join(' · ')));

      if (this.canAct() && p === g.cur) {
        if (g.P[p].active === u) {
          // Ataques
          if (c.attacks && c.attacks.length) {
            box.appendChild(el('div.d3d-pop-sec', G.lang === 'en' ? 'Attacks' : 'Ataques'));
            c.attacks.forEach((atk, i) => {
              const blk = g.attackBlocked(p, i);
              const isCool = atk.dmg === 0 && atk.fx.some((f) => f.t === 'coolDown');
              const pv = (blk || isCool) ? null : g.previewAttack(u, i);
              const btnCls = blk ? '' : (isCool ? '.gilded' : '.primary');
              const rightTxt = isCool ? ('❄️ 0/' + ((c.ab && c.ab.max) || 4)) : (pv ? '≈ ' + pv.dmg + (pv.weak ? ' (+30)' : '') : '');
              box.appendChild(el('button.btn.small' + btnCls + (focus === 'attack' && !blk ? '.d3d-focus' : ''), {
                disabled: !!blk,
                onclick: () => { this.closePopup(); this.doAct({ type: 'attack', i }); }
              }, el('span.row', { style: { gap: '.3em' } }, G.costEl(g.attackCost(u, atk)), G.L(atk.name)), el('span', rightTxt)));
              if (blk) box.appendChild(el('div.why', t('why.atk.' + blk)));
            });
          }
          // Recuo
          const rb = g.retreatBlocked(p);
          if (!rb && g.P[p].bench.length) {
            box.appendChild(el('div.d3d-pop-sec', t('retreat')));
            g.P[p].bench.forEach((b) => {
              const isFocus = focus === 'retreat:' + b;
              box.appendChild(el('button.btn.small' + (isFocus ? '.primary.d3d-focus' : ''), {
                onclick: () => { this.closePopup(); this.doAct({ type: 'retreat', target: b }); }
              }, t('act.retreat', { n: G.cardName(g.inst[b].id) }), g.retreatCost(u) ? G.costEl(Array(g.retreatCost(u)).fill('neu')) : el('small', t('free'))));
            });
          } else if (rb && rb !== 'nobench') {
            box.appendChild(el('div.why', t('why.ret.' + rb, { n: g.retreatCost(u) })));
          }
        }
        // Dons / Habilidades
        const abs = g.abilitySource(u);
        if (abs.length) {
          box.appendChild(el('div.d3d-pop-sec', t('gift')));
          abs.forEach((s) => {
            const ok = g.canAbility(p, u, s.src);
            box.appendChild(el('button.btn.small' + (ok ? '.gilded' : ''), {
              disabled: !ok,
              onclick: () => { this.closePopup(); this.doAct({ type: 'ability', u, src: s.src }); }
            }, G.L(s.a.name)));
          });
        }
      }

      box.appendChild(el('button.btn.small.ghost', { onclick: () => { this.closePopup(); G.ui.zoom(I.id); } }, '🔍 ' + (G.lang === 'en' ? 'Inspect card' : 'Ampliar carta')));
      box.appendChild(el('button.btn.small', { onclick: () => { this.closePopup(); G.ui.zoom(I.id, null, { textMode: true }); } }, 'A+ ' + t('zoom.textBtn')));
      const head = el('div.d3d-pop-title',
        el('div.d3d-pop-thumb', { style: { backgroundImage: `url(${G.artUrl(c.art)})` } }),
        el('div.grow', el('b', G.L(c.name)), el('small', (g.P[p].active === u ? t('d.active') : t('d.reserve')) + ' · ' + g.P[p].name)));
      const xy = anchorXY || this.worldToScreen(this.worldPosOf(u));
      this.openPopup(xy, head, box);
    }
    showDiscard(p) {
      const g = this.g; const ids = g.P[p].discard.slice().reverse();
      G.ui.modal(ids.length ? el('div.grid', { style: { '--gw': '120px' } }, ids.map((u) => { const n = G.ui.card(g.inst[u].id, { w: 118, grid: true }); n.addEventListener('click', () => G.ui.zoom(g.inst[u].id)); return n; })) : el('p.muted', t('d.emptyDiscard')), { title: t('d.discardOf', { n: g.P[p].name }) });
    }
    showLog() { const items = this.g.log.map((e) => ({ e, s: G.logText(e, this.g) })).filter((x) => x.s).slice(-120).reverse(); G.ui.modal(el('div.log', items.map((x) => el('div.le.' + (x.e.a.p != null ? 'p' + x.e.a.p : 'sys'), x.s))), { title: t('log') }); }
    menu() {
      let m; const g = this.g;
      m = G.ui.modal(el('div.col', el('button.btn', { onclick: () => { m.close(); G.ui.modal(el('div.prose', G.TUT_QUICK ? G.L(G.TUT_QUICK).map((s) => el('p', { html: s })) : null), { title: t('d.quick') }); } }, t('d.quick')),
        G.fullscreen && G.fullscreen.supported() ? el('button.btn', { onclick: () => { m.close(); G.fullscreen.toggle(); } }, t(G.fullscreen.is() ? 'set.fullscreenExit' : 'set.fullscreenEnter')) : null,
        this.mentorAllowed
          ? el('button.btn', { onclick: () => { this.mentorOn = !this.mentorOn; m.close(); if (!this.mentorOn && this.mentorEl) { this.mentorEl.remove(); this.mentorEl = null; } this.refreshMentor(); } }, this.mentorOn ? t('d.mentorOff') : t('d.mentorOn'))
          : el('button.btn', { disabled: true, title: t('d.mentorBlocked') }, t('d.mentorBlocked')),
        el('button.btn.primary', { onclick: async () => { m.close(); if (await G.ui.confirm(t('d.concedeQ'), t('d.concede'))) { if (this.mp) this.mp.sendConcede(); g.concede(this.hotseat ? g.cur : this.localP); } } }, t('d.concede')),
        (window.orvalonDesktop && window.orvalonDesktop.quit) ? el('button.btn.ghost.danger', {
          onclick: async () => {
            m.close();
            if (await G.ui.confirm(G.lang === 'en' ? 'Exit Almas de Orvalon?' : 'Deseja sair de Almas de Orvalon?', G.lang === 'en' ? 'Exit' : 'Sair')) {
              window.orvalonDesktop.quit();
            }
          }
        }, G.lang === 'en' ? 'Exit game' : 'Sair do jogo') : null), { title: t('d.menu'), narrow: true });
    }
    buildSpec() {
      const sp = el('input', { type: 'range', min: 0.5, max: 4, step: 0.25, value: this.speed, 'aria-label': t('spec.speed'), oninput: (e) => { this.speed = +e.target.value; lab.textContent = this.speed + '×'; } });
      const lab = el('small', this.speed + '×');
      const pb = el('button.btn.small.icon', { html: G.ICON.pause, 'aria-label': t('spec.pause'), onclick: () => { this.paused = !this.paused; pb.innerHTML = this.paused ? G.ICON.resume : G.ICON.pause; if (!this.paused) { const u = this._unp; this._unp = []; u.forEach((r) => r()); } } });
      this.specbar = el('div.specbar', pb, sp, lab, el('button.btn.small', { onclick: () => this.analyze() }, t('spec.analyze')), el('button.btn.small.ghost', { onclick: () => { this.exitSpec = true; this.g.concede(0); } }, t('spec.exit')));
    }
    analyze() {
      const g = this.g; const was = this.paused; this.paused = true;
      const sec = (title, list) => el('div', el('h3', title + ' (' + list.length + ')'), el('div.grid', { style: { '--gw': '104px' } }, list.map((u) => { const n = G.ui.card(g.inst[u].id, { w: 100, grid: true }); n.addEventListener('click', () => G.ui.zoom(g.inst[u].id)); return n; })));
      const pane = (p) => { const pl = g.P[p]; const deck = pl.deck.slice().sort((a, b) => G.CARD_ORDER.indexOf(g.inst[a].id) - G.CARD_ORDER.indexOf(g.inst[b].id)); return el('div.col', el('h2', pl.name), el('small.muted', t('spec.skill', { n: Math.round(100 * (this.cfg.players[p].skill || 0)) })), sec(t('d.handT'), pl.hand), sec(t('d.souls'), pl.prizes), sec(t('d.deck'), deck), sec(t('d.discard'), pl.discard)); };
      G.ui.modal(el('div.col', pane(0), pane(1)), { title: t('spec.analyze'), onClose: () => { this.paused = was; if (!was) { const u = this._unp; this._unp = []; u.forEach((r) => r()); } } });
    }
    bindMP() {
      const mp = this.mp;
      this.mpHud = el('div.mphud', el('span.mpdot'), el('span.mpping', mp.rtt ? mp.rtt + ' ms' : 'Online'), el('span.mptimer', ''));
      this.root.appendChild(this.mpHud);
      this._mpOff.push(mp.on('ping', (d) => { const p = this.mpHud && this.mpHud.querySelector('.mpping'); if (p) p.textContent = d.rtt + ' ms'; }));
      this._mpOff.push(mp.on('status', (d) => { if (this.mpHud) this.mpHud.classList.toggle('lag', !!d.reconnecting); G.ui.toast(t(d.reconnecting ? 'mp.reconnecting' : 'mp.reconnected')); }));
      this._mpOff.push(mp.on('peerLag', (d) => {
        if (d.silent > 34000 && !this.g.over) { G.ui.toast(t('mp.oppDropped'), null, 4500); this.g.concede(1 - this.localP); }
        else if (!this._lagWarned) { this._lagWarned = true; G.ui.toast(t('mp.oppLag'), null, 3500); setTimeout(() => { this._lagWarned = false; }, 12000); }
      }));
      this._mpOff.push(mp.on('peerLeft', () => G.ui.toast(t('mp.oppLeft'), null, 4000)));
      this._mpOff.push(mp.on('emote', (d) => this.showEmote(d.p, d.id)));
    }
    showEmote(p, id) {
      const bar = this.z['bar' + this.slot(p)]; if (!bar) return;
      const prev = bar.querySelector('.emobub'); if (prev) prev.remove();
      const b = el('div.emobub' + (this.slot(p) === 1 ? '.top' : ''), t('mp.em.' + id));
      bar.appendChild(b); G.audio.play('emote'); setTimeout(() => b.remove(), 2600);
    }
    openEmotes() {
      if (!this.mp) return; let m;
      const box = el('div.emogrid', G.MP.EMOTES.map((id) => el('button.btn.small', { onclick: () => { m.close(); this.mp.sendEmote(id); this.showEmote(this.localP, id); } }, t('mp.em.' + id))));
      m = G.ui.modal(box, { title: t('mp.emotes'), narrow: true });
    }
    resetTurnTimer() {
      clearInterval(this._turnTimer); this._turnTimer = null;
      if (!this.mp || this.g.over) return;
      this._turnLeft = 90;
      const upd = () => {
        const tn = this.mpHud && this.mpHud.querySelector('.mptimer'); if (!tn) return;
        tn.textContent = this._turnLeft + 's'; tn.classList.toggle('low', this._turnLeft <= 20);
      };
      upd();
      this._turnTimer = setInterval(() => {
        if (this.g.over) { clearInterval(this._turnTimer); return; }
        this._turnLeft = Math.max(0, this._turnLeft - 1); upd();
        if (this._turnLeft === 0 && this.g.cur === this.localP) {
          if (this.askState) { const req = this.askState.req; this.askState.finish(req.min === 0 ? [] : req.options.slice(0, req.min || 1)); }
          else if (this.canAct()) { G.ui.toast(t('mp.timeout')); this.doAct({ type: 'end' }); }
        }
      }, 1000);
    }
    ask(req) {
      return new Promise((res) => {
        const finish = (val) => {
          if (!this.askState) return;
          this.askState = null;
          if (this.promptEl) { this.promptEl.remove(); this.promptEl = null; }
          if (this.pickerM) { this.pickerM.close(); this.pickerM = null; }
          if (this.mp) this.mp.sendAsk(val);
          this.render(); res(val);
        };
        this.askState = { req, finish };
        const go = () => { if (req.from === 'board') this.boardAsk(req, finish); else this.pickerAsk(req, finish); this.mentorAsk(req); };
        if (this.hotseat && req.p !== this.viewP && G.Prog.d.settings.privacy && ['hand', 'deck', 'opphand'].includes(req.from)) this.passVeil(req.p).then(go);
        else { if (this.hotseat && ['hand', 'deck'].includes(req.from)) this.viewP = req.p; go(); }
      });
    }
    askText(req) { const s = t('ask.' + req.purpose, { v: req.v, n: req.max }); return this.hotseat ? this.g.P[req.p].name + ': ' + s : s; }
    boardAsk(req, finish) {
      this.render();
      const pr = el('div.prompt', el('span', this.askText(req)), (req.min === 0 || req.cancel) ? el('button.btn.small', { onclick: () => finish([]) }, t('skip')) : null);
      this.root.appendChild(pr); this.promptEl = pr;
    }
    pickerAsk(req, finish) {
      const g = this.g; const p = req.p; const pl = g.P[p];
      let pool = req.options.slice();
      if (req.showAll) { const src = req.from === 'deck' ? pl.deck : req.from === 'discard' ? pl.discard : req.from === 'opphand' ? (req.all || g.P[1 - p].hand) : req.from === 'hand' ? pl.hand : req.options; pool = G.uniq(src.concat(req.options)); }
      const ord = ['creature', 'effect', 'trap', 'relic', 'action', 'god', 'marker', 'charge'];
      pool.sort((a, b) => (ord.indexOf(g.c(a).kind) - ord.indexOf(g.c(b).kind)) || (G.CARD_ORDER.indexOf(g.inst[a].id) - G.CARD_ORDER.indexOf(g.inst[b].id)));
      const max = req.max == null ? 1 : req.max, min = req.min == null ? 1 : req.min; const sel = new Set();
      const ok = el('button.btn.primary', {}, max === 0 ? t('ok') : t('confirm')); const cnt = el('small.muted');
      const upd = () => { ok.disabled = !(sel.size >= min && sel.size <= max); cnt.textContent = max > 0 ? t('pick.count', { n: sel.size, m: max }) : ''; };
      const w = 136;
      const grid = el('div.grid', { style: { '--gw': (w + 6) + 'px' } }, pool.map((u) => {
        const opt = req.options.includes(u); const cell = el('div.cell' + (opt ? '' : '.dim'), G.ui.card(g.inst[u].id, { w, grid: true }));
        cell.addEventListener('click', () => {
          if (!opt || max === 0) return;
          if (sel.has(u)) sel.delete(u);
          else { if (max === 1) { sel.clear(); G.$$('.cell.on', grid).forEach((x) => x.classList.remove('on')); } if (sel.size < max) sel.add(u); }
          cell.classList.toggle('on', sel.has(u)); G.audio.play('card'); upd();
        });
        cell.addEventListener('contextmenu', (e) => { e.preventDefault(); G.ui.zoom(g.inst[u].id); });
        return cell;
      }));
      ok.addEventListener('click', () => { if (!ok.disabled) finish(Array.from(sel)); });
      const foot = el('div.row', { style: { justifyContent: 'flex-end', marginTop: '.6rem' } }, cnt, el('span.grow'), min === 0 && max > 0 ? el('button.btn.ghost', { onclick: () => finish([]) }, t('skip')) : null, ok);
      upd();
      this.pickerM = G.ui.modal(el('div.picker', el('p.muted', t('pick.hint')), grid, foot), { title: this.askText(req), dismiss: false });
    }
    passVeil(p) {
      return new Promise((r) => {
        const v = el('div.passveil', el('h2', t('d.passTo', { n: this.g.P[p].name })), el('p.muted', t('d.passDesc')), el('button.btn.primary', { onclick: () => { v.remove(); this.viewP = p; this.render(); r(); } }, t('d.ready')));
        this.root.appendChild(v);
      });
    }
    onHumanTurn(p) {
      if (this.hotseat && this.viewP !== p) { if (G.Prog.d.settings.privacy) { this.passVeil(p).then(() => this.refreshMentor()); return; } this.viewP = p; }
      this.render(); this.refreshMentor(); this.deckWarn(p);
    }
    deckWarn(p) { const n = this.g.P[p].deck.length; if (n <= 5 && this._warned !== n) { this._warned = n; G.ui.toast(n === 0 ? t('d.deckEmpty') : t('d.deckLow', { n }), null, 4200); } }
    setMentor(html, ids) {
      this.cards3d.forEach((c) => { c.isHint = false; });
      if (!this.mentorAllowed || !this.mentorOn) return;
      if (!this.mentorEl) { this.mentorEl = el('div.mentor', el('div.ic'), el('div.tx')); this.mentorEl.addEventListener('click', () => this.mentorEl.classList.toggle('min')); this.root.appendChild(this.mentorEl); }
      this.mentorEl.querySelector('.tx').innerHTML = '<b>' + t('m.name') + '</b> ' + html;
      (ids || []).forEach((u) => { const c3 = this.cards3d.get(u); if (c3) c3.isHint = true; });
    }
    refreshMentor() {
      if (!this.mentorAllowed || !this.mentorOn) return; const g = this.g;
      if (!this.canAct()) { if (!this.askState) this.setMentor(g.cur === 0 ? t('m.watch') : t('m.wait'), []); return; }
      const s = G.AIH.suggest(g, 0);
      this.setMentor(this.mentorText(s), [s.a.u, s.a.target].filter(Boolean));
    }
    mentorText(s) {
      const g = this.g; const a = s.a; const p = 0; const n = (u) => G.cardName(g.inst[u].id);
      const first = g.first === 0 && g.turn === 1 ? t('m.firstTurn') + ' ' : '';
      let txt = t('m.end');
      switch (a.type) {
        case 'bench': txt = t('m.bench', { c: n(a.u) }); break;
        case 'ascend': txt = t('m.ascend', { b: n(a.target), c: n(a.u) }); break;
        case 'attach': { const aff = g.c(a.u).aff; const before = G.AIH.need(g, a.target), after = G.AIH.need(g, a.target, [aff]); txt = after === 0 && before > 0 ? t('m.attachNow', { ch: n(a.u), c: n(a.target) }) : t('m.attach', { ch: n(a.u), c: n(a.target), k: after }); break; }
        case 'relic': txt = t('m.relic', { r: n(a.u), c: n(a.target) }); break;
        case 'effect': txt = t('m.effect', { c: n(a.u), d: G.effectText(g.c(a.u), G.lang) }); break;
        case 'action': txt = t('m.action', { c: n(a.u), d: G.actionText(g.c(a.u), G.lang) }); break;
        case 'god': txt = t('m.god', { c: n(a.u), a: G.L(G.AFF[g.c(a.u).aff]) }); break;
        case 'trap': txt = t('m.trap', { c: n(a.u) }); break;
        case 'unique': txt = t('m.unique', { c: n(a.u) }); break;
        case 'ability': txt = t('m.ability', { c: n(a.u) }); break;
        case 'retreat': txt = t('m.retreat', { c: n(g.P[p].active), b: n(a.target) }); break;
        case 'attack': { const act = g.P[p].active; const atk = g.c(act).attacks[a.i]; const info = s.info || G.AIH.attackScore(g, p, a.i); const pv = g.previewAttack(act, a.i); txt = (info.ko ? t('m.attackKO', { a: G.L(atk.name), d: info.dmg, c: n(info.target), k: G.AIH.prizesFor(g, info.target) }) : t('m.attack', { a: G.L(atk.name), d: info.dmg, c: info.target ? n(info.target) : '' })) + (pv.weak ? ' ' + t('m.weak') : ''); break; }
      }
      return first + txt;
    }
    mentorAsk(req) {
      if (!this.mentorAllowed || !this.mentorOn || req.p !== 0) return;
      try { const pick = new G.AI(1).choose(this.g, req); this.setMentor(pick.length ? t('m.ask', { c: pick.map((u) => G.cardName(this.g.inst[u].id)).join(', ') }) : t('m.askSkip'), pick); } catch (e) { }
    }

    // ---------- helpers visuais 3D ----------
    bloodKind(u) { const I = u && this.g.inst[u]; return I && G.bloodOf ? G.bloodOf(I.id) : 'red'; }
    shakeCam(amp) { this.camShake = Math.max(this.camShake, amp); this.camShakeUntil = performance.now() + 320; }
    shakeCard(u, amp) { const c3 = this.cards3d.get(u); if (!c3) return; c3.shakeAmt = amp || 0.45; c3.shakeUntil = performance.now() + 340; }
    pulseCard(u, col) { const c3 = this.cards3d.get(u); if (!c3) return; c3.pulseColor.setHex(hexToInt(col)); c3.pulseUntil = performance.now() + 760; }
    floatAtUid(u, text, cls, dy) {
      const pos = this.worldPosOf(u);
      pos.y += 1.15;
      const [sx, sy] = this.worldToScreen(pos);
      const f = el('div.floatnum.' + cls, { style: { left: sx + 'px', top: (sy + (dy || 0)) + 'px', animationDuration: this.dur(1050) + 'ms' } }, text);
      this.floatLayer.appendChild(f);
      setTimeout(() => f.remove(), this.dur(1100));
    }
    async lunge3D(fromUid, toUid, isSlam) {
      const a = this.cards3d.get(fromUid), b = this.cards3d.get(toUid);
      if (!a || !b) return;
      const dir = new THREE.Vector3().subVectors(b.mesh.position, a.mesh.position);
      const dur = this.dur(isSlam ? 540 : 340);
      const t0 = performance.now();
      return new Promise((resolve) => {
        const step = () => {
          const k = clamp((performance.now() - t0) / dur, 0, 1);
          if (isSlam) {
            const leap = k < 0.65 ? Math.sin((k / 0.65) * Math.PI) : 0;
            const fwd = k < 0.65 ? easeOutCubic(k / 0.65) * 0.55 : lerp(0.55, 0, (k - 0.65) / 0.35);
            a.lungeOffset.set(dir.x * fwd, leap * 3.1, dir.z * fwd);
          } else {
            const p = Math.sin(k * Math.PI);
            a.lungeOffset.set(dir.x * p * 0.48, p * 0.85, dir.z * p * 0.48);
          }
          if (k < 1) requestAnimationFrame(step);
          else { a.lungeOffset.set(0, 0, 0); resolve(); }
        };
        requestAnimationFrame(step);
      });
    }
    attackFxOf(aid, atkIdx, isBench, isSplash) {
      const card = aid && G.CARDS[aid];
      const atk = card && card.attacks && card.attacks[atkIdx];
      const nm = atk && atk.name ? (atk.name.pt || '').toLowerCase() : '';
      const base = aid ? G.baseId(aid) : '';
      if (/tempestade de cr[aâ]nios|gritos sepultados|ceifa dos t[uú]mulos/.test(nm)) return 'skull_storm';
      if (/dil[uú]vio el[eé]trico|raio das correntes|tempestade de seiva|r[eé]quiem da tempestade|tempestade rubra|raio eclipsado|raio p[eé]treo|raio fantasma/.test(nm)) return 'lightning_sky';
      if (/chuva de flechas|tempestade de flechas|chuva de espinhos|mil l[aâ]minas|v[eé]u de l[aâ]minas|bombardeio|salva total/.test(nm)) return 'arrow_rain';
      if (/erup[cç][aã]o|cataclismo|inferno bic[eé]falo|queda celeste|avalanche|era glacial|desabamento|sol negro/.test(nm)) return 'meteor_eruption';
      if (/raio prism[aá]tico|raio de vitral|laser focal|canh[aã]o de arco|luz ofuscante|julgamento|reden[cç][aã]o|ju[ií]zo/.test(nm)) return 'beam_ray';
      if (base === 'h5_01' || /tiro duplo|roleta do pistoleiro|tiro fantasma|rajada espectral|disparo carmesim|disparo de bacamarte/.test(nm)) return 'dual_gun';
      if (base === 'h5_02' || base === 'h5_03' || /gato abissal|garras do protetor|arranh[aã]o sombrio|rosnado maldito|garra eclipsada|f[uú]ria da lua/.test(nm)) return 'demon_claw';
      if (/riff|distor[cç][aã]o|tambores|grito trovejante|[aá]ria el[eé]trica|crescendo|r[eé]quiem dissonante|rugido|canto dos ancestrais|uivo/.test(nm)) return 'sonic_wave';
      if (/sopro|vapor|seiva [aá]cida|fuma[cç]a sagrada|cinza sufocante/.test(nm)) return 'breath_cone';
      if (/maldi[cç][aã]o|serm[aã]o|toque p[uú]trido|teia|bandagens|possess[aã]o|redemoinho|maremoto|v[oó]rtice|enraizar|correntes/.test(nm)) return 'vortex_curse';
      let stl = aid ? G.styleOf(aid) : 'blade';
      if ((isBench || isSplash) && !['arrow', 'gun', 'orb', 'dual_gun'].includes(stl)) stl = 'orb';
      return stl;
    }

    async banner(title, sub, ms) {
      const b = el('div.banner', { style: { animationDuration: this.dur(ms || 1050) + 'ms' } }, el('h2', title), sub ? el('small', sub) : null);
      this.root.appendChild(b); await this.wait(ms || 1050); b.remove();
    }
    async showcase(u, ms) {
      const id = this.g.inst[u].id;
      const s = el('div.showcase', G.ui.card(id, { w: 260 }));
      this.root.appendChild(s); G.audio.play('card'); await this.wait(ms); s.remove();
    }
    async coin(d) {
      const coinLbl = (d.label === 'first' && this.localP === 1) ? t('coin.firstMoon') : t('coin.' + d.label);
      const lbl = el('div.d3d-coinlbl', coinLbl);
      this.root.appendChild(lbl);
      G.audio.play('whoosh'); G.audio.play('coin');
      const res = await this.fx3.coinFlip(!!d.heads, this.dur(1350));
      this.shakeCam(0.32);
      lbl.textContent = coinLbl + ' — ' + (d.heads ? t('sun') : t('moon'));
      lbl.classList.add('on');
      G.audio.play(d.heads ? 'charge' : 'cond');
      await this.wait(780);
      if (res && res.dispose) res.dispose();
      lbl.remove();
    }

    onLog(e) {
      const s = G.logText(e, this.g); if (!s) return;
      this.logEl.appendChild(el('div.le.' + (e.k === 'rune' ? 'rune' : (e.a.p != null ? 'p' + e.a.p : 'sys')), s));
      this.logEl.scrollTop = 1e6;
    }

    // ---------- eventos do motor em 3D ----------
    async ev(type, d) {
      await this.gate(); const g = this.g;
      switch (type) {
        case 'sync': case 'start': case 'setupDone': case 'switch': case 'promote': case 'bounce': case 'discardRelic': case 'godGone': case 'handDiscard':
          this.render(); return this.wait(type === 'sync' ? 240 : 360);
        case 'draw': G.audio.play('draw'); this.render(); return this.wait(300);
        case 'shuffle': G.audio.play('shuffle'); return this.wait(160);
        case 'turn':
          this.render(); this.resetTurnTimer(); G.audio.play('turn');
          return this.banner(this.humans[d.p] && d.p === this.handP() && !this.hotseat && !this.cfg.spectate ? t('d.yourTurn') : t('d.turnOf', { n: g.P[d.p].name }), t('d.turnN', { n: g.turn }), 980);
        case 'coin': return this.coin(d);
        case 'dice': {
          const isInter = !!(this.humans[d.p] && d.p === this.handP() && !this.cfg.spectate && !this.hotseat);
          const cardName = d.id && G.CARDS[d.id] ? G.cardName(d.id) : 'D6';
          if (G.ui && G.ui.rollDice3D) {
            await G.ui.rollDice3D({ value: d.v, theme: d.label || 'default', title: cardName, interactive: isInter });
          } else {
            await this.banner(cardName, 'D6: ' + d.v, 1100);
          }
          return;
        }
        case 'smite': {
          const wp = this.worldPosOf(d.to);
          const sp = wp && this.worldToScreen ? this.worldToScreen(wp) : [innerWidth / 2, innerHeight * 0.42];
          const sx = (sp && sp[0]) || innerWidth / 2;
          const sy = (sp && sp[1]) || innerHeight * 0.42;
          const bolt = el('div.smite-bolt', { style: { left: sx + 'px', height: Math.max(200, sy + 20) + 'px' } });
          this.root.appendChild(bolt);
          setTimeout(() => bolt.remove(), 750);
          if (this.fx3 && wp) {
            this.fx3.ring(wp, '#56c8ff', 0.6, 4.4, 620);
            this.fx3.burst(wp, { n: 28, colors: ['#56c8ff', '#ffe173', '#ffffff'], spd: 5.2, up: 3.4, dur: 620 });
            this.fx3.flashLight(wp, '#7cd8ff', 8.0, 14, 620);
          }
          if (this.shakeCam) this.shakeCam(0.45);
          G.audio.play('hit');
          this.render();
          return this.wait(650);
        }
        case 'banish': {
          const wp = this.worldPosOf(d.u);
          if (this.fx3 && wp) {
            this.fx3.ring(wp, '#b85eff', 0.5, 3.8, 620);
            this.fx3.burst(wp, { n: 24, colors: ['#b85eff', '#ff6ba8', '#ffffff'], spd: 3.6, up: 2.8, dur: 580 });
          }
          G.audio.play('rare');
          this.render();
          if (this.humans[d.p] || this.cfg.spectate) G.ui.toast(t('d.banToast', { n: G.cardName(g.inst[d.u].id), t: d.turns }));
          return this.wait(500);
        }
        case 'banishReturn': {
          G.audio.play('rare');
          this.render();
          const wp = this.worldPosOf(d.u);
          if (this.fx3 && wp) {
            this.fx3.ring(wp, '#b85eff', 0.5, 3.6, 560);
          }
          return this.wait(420);
        }
        case 'play': {
          G.audio.play('place'); this.render(); await this.wait(340);
          const pos = this.worldPosOf(d.u);
          const col = G.AFF[g.c(d.u).aff].color;
          this.fx3.ring(pos, col, 0.8, 3.8, 520);
          this.fx3.burst(pos, { n: 20, colors: ['#f2d68d', col, '#ffffff'], spd: 3.4, up: 2.2, dur: 480 });
          this.fx3.flashLight(pos, col, 4.0, 8, 500);
          return;
        }
        case 'attach': {
          const chAff = g.c(d.u).aff || 'neu';
          const A = G.AFF[chAff] || G.AFF.neu;
          G.audio.play('charge_' + chAff);
          const srcPos = d.from ? this.worldPosOf(d.from) : null;
          this.render();
          const tgtPos = this.worldPosOf(d.target);
          if (srcPos) await this.fx3.orb(srcPos, tgtPos, A.glow, '#ffffff', this.dur(360));
          this.fx3.chargeSpiral(tgtPos, chAff, this.dur(760), this.cards3d.get(d.target));
          this.pulseCard(d.target, A.glow);
          this.shakeCard(d.target, 0.16);
          if (d.steal) { this.floatAtUid(d.target, t('d.stolen'), 'txt'); await this.wait(420); }
          else await this.wait(280);
          return;
        }
        case 'relic': {
          G.audio.play('place'); this.render(); await this.wait(260);
          const pos = this.worldPosOf(d.target || d.u);
          this.fx3.ring(pos, '#ff7eb6', 0.9, 4.2, 640);
          this.fx3.burst(pos, { n: 22, colors: ['#ffd978', '#ff7eb6', '#ffffff'], spd: 3.4, up: 2.8, dur: 540 });
          this.pulseCard(d.target || d.u, '#ff7eb6');
          return this.wait(220);
        }
        case 'ascend': {
          G.audio.play('rare'); this.render(); await this.wait(300);
          const pos = this.worldPosOf(d.u);
          const gc = G.AFF[g.c(d.u).aff].glow;
          this.fx3.pillar(pos, gc, this.dur(900));
          this.fx3.burst(pos, { n: 34, colors: [gc, '#ffffff', '#ffd978'], spd: 4.2, up: 5.5, dur: 780 });
          this.pulseCard(d.u, gc);
          return this.wait(380);
        }
        case 'god': {
          G.audio.play('choir', [57, 64, 69]);
          const gcol = G.AFF[g.c(d.u).aff].glow || '#ffe08a';
          const sl = this.slot(d.p);
          await this.showcase(d.u, 850);
          this.render();
          const gp = SLOTS.god(sl);
          this.fx3.pillar(new THREE.Vector3(gp.x, 0.2, gp.z), gcol, this.dur(1100));
          this.fx3.ring(new THREE.Vector3(0, 0.1, sl === 0 ? 3.2 : -3.2), gcol, 1.4, 15.0, this.dur(1050));
          this.fx3.flashLight(new THREE.Vector3(0, 2.8, sl === 0 ? 3.2 : -3.2), gcol, 7.5, 22, this.dur(1100));
          const pl = g.P[d.p];
          [pl.active, ...pl.bench].filter(Boolean).forEach((x) => this.pulseCard(x, gcol));
          this.shakeCam(0.35);
          return this.wait(420);
        }
        case 'godPassive': {
          const pl = g.P[d.p];
          const sl = this.slot(d.p);
          const gc = pl.god && g.inst[pl.god] ? G.AFF[g.c(pl.god).aff].glow : '#ffe08a';
          const gp = SLOTS.god(sl);
          this.fx3.ring(new THREE.Vector3(gp.x, 0.1, gp.z), gc, 0.8, 5.8, this.dur(680));
          this.fx3.ring(new THREE.Vector3(0, 0.08, sl === 0 ? 3.2 : -3.2), gc, 1.8, 12.0, this.dur(750));
          this.fx3.flashLight(new THREE.Vector3(0, 2.4, sl === 0 ? 3.2 : -3.2), gc, 5.0, 18, this.dur(720));
          [pl.active, ...pl.bench].filter(Boolean).forEach((x) => this.pulseCard(x, gc));
          return this.wait(240);
        }
        case 'trapSet': {
          G.audio.play('trap_set'); this.render(); await this.wait(300);
          const tp = SLOTS.trap(this.slot(d.p));
          this.fx3.ring(new THREE.Vector3(tp.x, 0.1, tp.z), '#ff4a8d', 0.8, 3.8, 560);
          this.fx3.flashLight(new THREE.Vector3(tp.x, 1, tp.z), '#ff4a8d', 4.5, 9, 520);
          return this.wait(180);
        }
        case 'trapTrigger': {
          G.audio.play('trap_trigger');
          const tp = SLOTS.trap(this.slot(d.p));
          const cPos = new THREE.Vector3(tp.x, 0.2, tp.z);
          // Anima a carta 3D de armadilha subindo do tabuleiro e virando 180° face-up!
          const trapCard3d = d.u ? this.cards3d.get(d.u) : null;
          if (trapCard3d) {
            trapCard3d.faceDown = false;
            trapCard3d.flyTo(new THREE.Vector3(0, 4.4, 1.2), new THREE.Euler(0.65, 0, 0, 'YXZ'), new THREE.Vector3(1.35, 1.35, 1.35), this.dur(440), 1.8);
          }
          this.fx3.ring(cPos, '#ff3a7a', 1.0, 7.5, 900);
          this.fx3.burst(cPos, { n: 36, colors: ['#ff4a8d', '#ffd27a', '#9b1d52', '#ffffff'], spd: 5.5, up: 4.0, dur: 740 });
          this.fx3.flashLight(cPos, '#ff3a7a', 7.5, 14, 900);
          this.shakeCam(0.42);
          await this.wait(420);
          this.render();
          const id = d.id || (d.u && this.g.inst[d.u] && this.g.inst[d.u].id);
          const isSpec = !!this.cfg.spectate;
          const minMs = isSpec ? 900 : 1800;
          const maxMs = isSpec ? 2600 : 10000;
          const cardEl = id ? G.ui.card(id, { w: 270 }) : null;
          const cueEl = el('span.trapcue', t('d.trapRead', { s: Math.ceil(maxMs / 1000) }));
          const barFill = el('i', { style: { animationDuration: maxMs + 'ms' } });
          const footEl = el('div.trapfoot', cueEl, el('div.trapbar', barFill));
          const s = el('div.showcase.trapshow', el('div.trapban', t('d.trapActivated')), cardEl, footEl);
          this.root.appendChild(s);
          await new Promise((resolve) => {
            let done = false, canSkip = false; const startTs = Date.now();
            const finish = () => {
              if (done) return; done = true;
              clearTimeout(minTm); clearTimeout(maxTm); clearInterval(tick);
              s.classList.add('out'); setTimeout(() => { s.remove(); resolve(); }, 180);
            };
            const updateCue = () => {
              const left = Math.max(1, Math.ceil((maxMs - (Date.now() - startTs)) / 1000));
              cueEl.textContent = t(canSkip ? 'd.trapSkip' : 'd.trapRead', { s: left });
            };
            const minTm = setTimeout(() => { canSkip = true; s.classList.add('ready'); updateCue(); }, minMs);
            const tick = setInterval(updateCue, 250);
            const maxTm = setTimeout(finish, maxMs);
            s.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); if (canSkip) finish(); });
          });
          return;
        }
        case 'reveal': {
          const card = g.c(d.u);
          const pal = G.pal(card.id);
          const col = card.kind === 'action' ? '#4a88ff' : card.kind === 'god' ? (G.AFF[card.aff] ? G.AFF[card.aff].glow : '#ffe08a') : card.kind === 'trap' ? '#e03c78' : ((pal && pal[0]) || '#6fe3d6');
          const sl = this.slot(d.p);
          const centerZ = card.kind === 'effect' && card.mode === 'cont' ? (sl === 0 ? 3.2 : -3.2) : 0;
          this.fx3.ring(new THREE.Vector3(0, 0.15, centerZ), col, 1.0, card.mode === 'cont' ? 12.5 : 6.8, 820);
          this.fx3.flashLight(new THREE.Vector3(0, 2.5, centerZ), col, 5.5, 16, 820);
          if (card.kind === 'effect' && card.mode === 'cont') this.render();
          return this.showcase(d.u, d.marker ? 900 : (this.humans[d.p] && d.p === this.handP() && !this.cfg.spectate ? 550 : 950));
        }
        case 'ability': {
          G.audio.play('charge');
          const pos = this.worldPosOf(d.u);
          this.fx3.ring(pos, '#c98bff', 0.9, 4.4, 620);
          this.pulseCard(d.u, '#c98bff');
          this.floatAtUid(d.u, t('gift') + ': ' + G.L(d.a.name), 'txt');
          return this.wait(500);
        }
        case 'attackStart': {
          G.audio.play('whoosh');
          const col = G.AFF[g.c(d.u).aff].color;
          this.pulseCard(d.u, col);
          this.floatAtUid(d.u, G.L(g.c(d.u).attacks[d.i].name), 'txt', -36);
          return this.wait(420);
        }
        case 'hit': {
          if (G.HandCursor && d.from && g.inst[d.from] && g.inst[d.from].owner === this.localP) G.HandCursor.triggerAttack(900);
          const toPos = this.worldPosOf(d.to);
          const fromPos = d.from ? this.worldPosOf(d.from) : new THREE.Vector3(toPos.x, 0.5, toPos.z + 4);
          const aid = d.from && g.inst[d.from] ? g.inst[d.from].id : null;
          const stl = this.attackFxOf(aid, d.atkIdx, d.bench, d.splash);
          const A = G.AFF[d.aff] || G.AFF.neu;
          const pal = aid ? G.pal(aid) : [A.glow, '#ffffff'];

          // Executa VFX 3D temático conforme o golpe!
          if (stl === 'skull_storm') {
            G.audio.play('storm');
            await this.fx3.skullStorm(toPos, this.dur(980));
            this.shakeCam(0.45);
          } else if (stl === 'meteor_eruption') {
            G.audio.play('whoosh');
            await this.fx3.meteor(toPos, A.color, A.glow, this.dur(440));
            G.audio.play('quake');
            this.shakeCam(0.65);
          } else if (stl === 'lightning_sky') {
            G.audio.play('thunder');
            await this.fx3.lightning(toPos, d.aff === 'ign' ? '#ff6438' : d.aff === 'occ' ? '#c98bff' : '#4ab8ff', this.dur(460));
            this.shakeCam(0.5);
          } else if (stl === 'beam_ray') {
            G.audio.play('beam');
            await this.fx3.beam(fromPos, toPos, A.color, A.glow, this.dur(440));
            this.shakeCam(0.38);
          } else if (stl === 'dual_gun' || stl === 'gun') {
            G.audio.play(stl === 'dual_gun' ? 'gun_dual' : 'hit');
            await this.fx3.tracers(fromPos, toPos, '#ffd27a', stl === 'dual_gun' ? 2 : 1, false, this.dur(340));
            this.shakeCam(0.3);
          } else if (stl === 'arrow_rain' || stl === 'arrow') {
            G.audio.play('whoosh');
            await this.fx3.tracers(fromPos, toPos, pal[0], stl === 'arrow_rain' ? 8 : 3, true, this.dur(460));
            this.shakeCam(0.32);
          } else if (stl === 'demon_claw') {
            if (d.from) await this.lunge3D(d.from, d.to, false);
            G.audio.play('claw_demon');
            this.fx3.slash3d(toPos, '#ff2e63', '#c98bff', 3, this.dur(420));
            this.shakeCam(0.42);
          } else if (stl === 'sonic_wave') {
            G.audio.play('sonic');
            await this.fx3.sonicWaves(fromPos, toPos, pal[0], this.dur(480));
            this.shakeCam(0.34);
          } else if (stl === 'orb' || stl === 'breath_cone') {
            G.audio.play('whoosh');
            await this.fx3.orb(fromPos, toPos, pal[0], pal[1], this.dur(420));
          } else if (stl === 'vortex_curse') {
            G.audio.play('cond');
            this.fx3.ring(toPos, A.color, 3.8, 0.6, this.dur(480));
            this.fx3.burst(toPos, { n: 26, colors: [A.color, A.glow, '#fff'], spd: 3.4, up: 3.2, dur: 520 });
            await this.wait(280);
          } else if (stl === 'slam') {
            if (d.from) await this.lunge3D(d.from, d.to, true);
            G.audio.play('quake');
            this.fx3.ring(toPos, '#e8dcc2', 0.9, 6.2, 560);
            this.fx3.burst(toPos, { n: 30, colors: ['#8a7a66', '#d8c59e', '#4a3d30'], spd: 5.5, up: 3.8, bounce: true, dur: 620 });
            this.shakeCam(0.55);
          } else {
            if (d.from) await this.lunge3D(d.from, d.to, false);
            G.audio.play('slash');
            this.fx3.slash3d(toPos, A.color, A.glow, stl === 'claw' ? 3 : 1, this.dur(360));
          }

          const bk = this.bloodKind(d.to);
          const bp = (G.BLOOD_PAL && G.BLOOD_PAL[bk]) || G.BLOOD_PAL.red;
          this.render();
          if (d.v > 0) {
            const gore = !G.goreOn || G.goreOn();
            G.audio.play('hit'); if (gore && d.v >= 30) G.audio.play(bp.sfx || 'blood');
            this.shakeCard(d.to, d.v >= 70 ? 0.62 : 0.36);
            if (gore) {
              this.fx3.groundBlood(toPos, d.v, bk);
              const tc3 = this.cards3d.get(d.to);
              if (tc3 && d.v >= 30) tc3.addCardBlood(d.v, bk);
            }
            if (d.v >= 60) this.shakeCam(d.v >= 100 ? 0.58 : 0.36);
            this.floatAtUid(d.to, '−' + d.v, 'dmg');
            if (d.weak) this.floatAtUid(d.to, t('d.weak'), 'txt', 32);
            if (d.res) this.floatAtUid(d.to, t('d.res'), 'txt', 32);
          } else {
            this.floatAtUid(d.to, '0', 'dmg'); G.audio.play('cond');
          }
          return this.wait(d.splash ? 240 : 480);
        }
        case 'damage': {
          this.render();
          const pos = this.worldPosOf(d.u);
          const bk = this.bloodKind(d.u);
          if (!d.cond && d.v >= 20) {
            this.fx3.groundBlood(pos, d.v, bk);
            const tc3 = this.cards3d.get(d.u);
            if (tc3 && d.v >= 40) tc3.addCardBlood(d.v, bk);
          }
          this.shakeCard(d.u, 0.34);
          this.floatAtUid(d.u, '−' + d.v, 'placed');
          G.audio.play(d.cond ? 'cond' : 'hit');
          if (d.cond) this.floatAtUid(d.u, G.L(G.COND_NOUN[d.cond]), 'txt', 30);
          return this.wait(400);
        }
        case 'heal': {
          this.render(); if (!d.v) return;
          const pos = this.worldPosOf(d.u);
          this.fx3.burst(pos, { n: 22, colors: ['#6fe3a8', '#d2ffe8', '#ffffff'], spd: 2.2, up: 4.2, grav: -1.5, dur: 620 });
          this.fx3.ring(pos, '#6fe3a8', 0.8, 3.6, 560);
          this.floatAtUid(d.u, '+' + d.v, 'heal'); G.audio.play('heal');
          return this.wait(360);
        }
        case 'rune': {
          const rc = G.RUNE_COLOR || '#c084fc';
          const u = d.u != null ? d.u : (g.P[d.p] && g.P[d.p].active);
          const pos = u != null ? this.worldPosOf(u) : new THREE.Vector3(0, 0.2, d.p === this.viewP ? 2.6 : -2.6);
          const det = d.detail && G.trRuneDetail ? G.trRuneDetail(d.detail) : (d.detail || '');
          const label = '✦ ' + (d.name ? G.L(d.name) : t('d.runeFallback')) + (det ? ' · ' + det : '');
          // Mandala violeta rúnica girando no chão + luz violeta refletida no cenário + banner claro no topo
          this.fx3.sigil(pos, 'rune', rc, 1.0, 5.2, 860, 1.8);
          this.fx3.burst(pos, { n: 32, colors: [rc, '#e879f9', '#f5d0fe', '#ffffff'], spd: 2.8, up: 4.6, grav: -1.1, dur: 760 });
          this.fx3.ring(pos, rc, 0.8, 4.6, 680);
          if (u != null) { this.pulseCard(u, rc); this.floatAtUid(u, label, 'rune', -24); }
          const rb = el('div.rune-banner', label);
          this.root.appendChild(rb);
          setTimeout(() => rb.remove(), this.dur(1400));
          G.audio.play('charge');
          return this.wait(340);
        }
        case 'cond': {
          this.render(); G.audio.play('cond');
          const pos = this.worldPosOf(d.u);
          const col = CC[d.k] || '#39ff14';
          this.fx3.sigil(pos, d.k, col, 1.0, 4.8, 780, d.k === 'stun' ? 3.5 : 1.7);
          if (d.k === 'poison') {
            this.fx3.ring(pos, '#39ff14', 0.6, 4.8, 720);
            this.fx3.ring(pos, '#16a34a', 1.1, 4.0, 820);
            this.fx3.burst(pos, { n: 40, colors: ['#39ff14', '#a3ff00', '#16a34a', '#0a4a16'], spd: 3.0, up: 3.8, grav: -1.1, dur: 800 });
          } else if (d.k === 'burn') {
            this.fx3.ring(pos, '#ff4500', 0.7, 4.6, 660);
            this.fx3.burst(pos, { n: 38, colors: ['#ff2a00', '#ff7a18', '#ffe066'], spd: 3.5, up: 4.6, grav: -1.4, dur: 680 });
          } else if (d.k === 'stun') {
            this.fx3.ring(pos, '#ffe033', 0.6, 4.4, 560);
            this.fx3.burst(pos, { n: 34, colors: ['#ffe033', '#ffffff', '#f59e0b'], spd: 4.8, up: 3.0, dur: 520 });
          } else if (d.k === 'madness') {
            this.fx3.ring(pos, '#d946ef', 0.7, 4.7, 680);
            this.fx3.burst(pos, { n: 36, colors: ['#d946ef', '#7e22ce', '#ff2c88'], spd: 3.4, up: 3.4, dur: 700 });
          } else {
            this.fx3.ring(pos, col, 0.8, 4.4, 660);
            this.fx3.burst(pos, { n: 28, colors: [col, '#c4b5fd', '#ffffff'], spd: 2.4, up: 3.2, dur: 680 });
          }
          this.pulseCard(d.u, col);
          this.floatAtUid(d.u, G.L(G.COND[d.k]), 'txt');
          return this.wait(460);
        }
        case 'ko': {
          const c3 = this.cards3d.get(d.u);
          const bk = this.bloodKind(d.u);
          const bp = (G.BLOOD_PAL && G.BLOOD_PAL[bk]) || G.BLOOD_PAL.red;
          const gore = !G.goreOn || G.goreOn();
          G.audio.play('ko');
          if (c3) {
            const pos = c3.mesh.position.clone();
            const pal = G.pal(g.inst[d.u].id);
            const affC = G.AFF[g.c(d.u).aff].glow;
            this.fx3.shatterCard(c3, pal, affC);
            if (gore) {
              this.fx3.groundBlood(pos, 130, bk);
            }
            this.shakeCam(0.56);
          }
          return this.wait(920);
        }
        case 'prize': {
          G.audio.play('coin');
          const from = this.stacks['prize' + d.p].topWorldPos();
          const to = new THREE.Vector3(0, 2.2, this.slot(d.p) === 0 ? 8.2 : -7.8);
          // Carta 3D de Alma gira 180° no ar voando da pilha de Almas para a mão!
          for (let i = 0; i < (d.n || 1); i++) {
            const pGeo = new THREE.BoxGeometry(CW * 0.9, CT, CH * 0.9);
            const pEdge = new THREE.MeshStandardMaterial({ color: 0xffe08a, metalness: 0.85, roughness: 0.2 });
            const pTop = new THREE.MeshStandardMaterial({ map: this.texFac.getBackTex(), roughness: 0.4, metalness: 0.2 });
            const pm = new THREE.Mesh(pGeo, [pEdge, pEdge, pTop, pTop, pEdge, pEdge]);
            pm.position.copy(from); pm.rotation.z = Math.PI;
            this.scene.add(pm);
            const t0 = performance.now() + i * 110;
            const dur = this.dur(580);
            this.fx3.add({
              update: (now) => {
                const k = clamp((now - t0) / dur, 0, 1);
                if (k <= 0) return true;
                const e = easeInOutQuad(k);
                pm.position.lerpVectors(from, to, e);
                pm.position.y += Math.sin(k * Math.PI) * 3.4;
                pm.rotation.z = lerp(Math.PI, 0, e);
                pm.rotation.y = Math.sin(k * Math.PI) * 0.4;
                return k < 1;
              },
              dispose: () => { this.scene.remove(pm); pGeo.dispose(); pEdge.dispose(); pTop.dispose(); }
            });
          }
          this.fx3.burst(from, { n: 24, colors: ['#ffd978', '#fff2b0', '#ffffff'], spd: 3.6, up: 3.8, dur: 640 });
          this.fx3.ring(from, '#ffd978', 0.8, 4.2, 580);
          if (this.humans[d.p] || this.cfg.spectate) G.ui.toast(t('d.prize', { n: d.n, name: g.P[d.p].name }));
          this.render();
          return this.wait(620);
        }
        case 'retreat': G.audio.play('whoosh'); this.render(); return this.wait(360);
        case 'strip': {
          G.audio.play('cond'); this.render();
          if (d.u) {
            const pos = this.worldPosOf(d.u);
            this.fx3.burst(pos, { n: 18, colors: ['#9fd2ff', '#c98bff', '#fff'], spd: 3.4, up: 2.5, dur: 520 });
            this.floatAtUid(d.u, t('d.drained', { n: d.n || 1 }), 'txt');
          }
          return this.wait(340);
        }
        case 'mulligan': G.ui.toast(t('log.mulligan', { name: g.P[d.p].name })); return this.wait(680);
        case 'checkup': { const any = [0, 1].some((q) => g.P[q].active && g.anyCond(g.P[q].active)); if (any) return this.banner(t('d.checkup'), null, 680); return; }
        case 'miss': this.floatAtUid(d.u, t('d.miss'), 'txt'); return this.wait(480);
        case 'debuff': {
          this.render(); G.audio.play('cond');
          const dc = d.k === 'feeble' ? '#9fb4ff' : '#ff7a9a';
          this.pulseCard(d.u, dc);
          this.floatAtUid(d.u, t('es.' + d.k), 'txt');
          return this.wait(480);
        }
        case 'fatigue': G.audio.play('bell'); return this.banner(t('d.fatigueT'), t('d.fatigue', { name: g.P[d.p].name }), 1300);
        case 'sacrifice': {
          const gore = !G.goreOn || G.goreOn();
          const bk = d.u ? this.bloodKind(d.u) : 'red';
          const bp = (G.BLOOD_PAL && G.BLOOD_PAL[bk]) || G.BLOOD_PAL.red;
          G.audio.play(gore ? (bp.sfx || 'blood') : 'hit'); G.audio.play('groan');
          if (d.u) this.fx3.groundBlood(this.worldPosOf(d.u), 80, bk);
          return this.wait(380);
        }
        case 'coolDown': {
          this.render(); G.audio.play('heal'); G.audio.play('charge');
          if (d.u) {
            const p3 = this.worldPosOf(d.u);
            this.fx3.burst(p3, { n: 32, colors: ['#9fe8ff', '#e4fbff', '#ffffff'], spd: 4.5, up: 3.6, dur: 620 });
            this.fx3.ring(p3, '#6fe3ff', 0.8, 4.4, 580);
            this.fx3.flashLight(p3, '#9fe8ff', 4.5, 9, 540);
            this.floatAtUid(d.u, t('d.cooled'), 'heal');
          }
          return this.wait(560);
        }
        case 'overheatTick': {
          this.render(); G.audio.play('charge');
          const crit = d.h >= (d.max || 4) - 1;
          if (d.u) {
            const p3 = this.worldPosOf(d.u);
            this.fx3.burst(p3, { n: crit ? 28 : 14, colors: ['#ff6420', '#ffb830', '#ff2818'], spd: crit ? 4.8 : 3.0, up: 3.2, dur: 520 });
            this.fx3.ring(p3, crit ? '#ff2a18' : '#ff7b24', 0.7, crit ? 4.6 : 3.2, 520);
            this.fx3.flashLight(p3, crit ? '#ff3018' : '#ff8828', crit ? 5.2 : 3.2, 9, 500);
            this.floatAtUid(d.u, crit ? t('d.heatCrit', { h: d.h, m: d.max }) : t('d.heatUp', { h: d.h, m: d.max }), 'dmg');
          }
          return this.wait(crit ? 620 : 420);
        }
        case 'overheatBoom': {
          G.audio.play('hit'); G.audio.play('ko'); this.shake(0.55);
          if (d.u) {
            const p3 = this.worldPosOf(d.u);
            this.fx3.burst(p3, { n: 64, colors: ['#ff3b14', '#ffa828', '#fff0a0', '#181a20'], spd: 8.5, up: 6.2, dur: 820 });
            this.fx3.ring(p3, '#ff3a14', 1.0, 9.2, 760);
            this.fx3.flashLight(p3, '#ff5a14', 8.5, 16, 780);
            this.fx3.groundBlood(p3, 150, 'oil');
          }
          (d.bench || []).forEach((b) => {
            const bp3 = this.worldPosOf(b);
            this.fx3.burst(bp3, { n: 20, colors: ['#ff6420', '#ffb830'], spd: 4.2, up: 2.8, dur: 520 });
            this.fx3.ring(bp3, '#ff6420', 0.6, 3.0, 440);
            this.floatAtUid(b, '−' + (d.benchDmg || 30), 'dmg');
          });
          await this.banner(t('d.boomT'), t('d.boomSub', { v: d.benchDmg || 30 }), 1150);
          return this.wait(340);
        }
      }
    }

    async outro(r) {
      const win = this.cfg.spectate ? null : (r.winner === this.localP ? true : r.winner === 1 - this.localP ? false : null);
      document.body.classList.remove('cur-wait', 'cur-target', 'cur-hold', 'cur-attack');
      this.root.classList.add('ending');
      const title = this.cfg.spectate ? (r.winner != null ? t('log.win', { name: this.g.P[r.winner].name }) : t('res.draw')) : (win === true ? t('res.win') : win === false ? t('res.lose') : t('res.draw'));
      this.root.appendChild(el('div.endban', el('h1.' + (win === false ? 'lose' : 'win'), title), el('small', t('reason' + (win === true ? 'W.' : win === false ? 'L.' : '.') + (r.reason || 'prizes')))));
      G.audio.music(null); G.audio.play(win === false ? 'defeat' : 'victory');
      if (win !== false) this.fx3.burst(new THREE.Vector3(0, 1.5, 0), { n: 60, colors: ['#fff1b0', '#f2d68d', '#ff9a4d'], spd: 5.5, up: 6.5, dur: 1800 });
      await G.sleep(2200);
    }

    cleanup() {
      this.dead = true;
      cancelAnimationFrame(this._raf);
      removeEventListener('resize', this._onResize);
      if (this._onKeyDown) removeEventListener('keydown', this._onKeyDown);
      this.closePopup();
      this.hideRelicTip();
      clearInterval(this._turnTimer); this._turnTimer = null;
      (this._mpOff || []).forEach((off) => { try { off(); } catch (e) { } });
      this._mpOff = [];
      this.cards3d.forEach((c3) => c3.dispose()); this.cards3d.clear();
      Object.values(this.stacks).forEach((s) => s.dispose());
      Object.values(this.pads).forEach((p) => { this.scene.remove(p.mesh); p.mesh.geometry.dispose(); p.mat.map.dispose(); p.mat.dispose(); });
      (this.sideAuras || []).forEach((a) => { this.scene.remove(a.mesh); a.geo.dispose(); a.mat.dispose(); });
      (this.godHalos || []).forEach((a) => { this.scene.remove(a.mesh); a.geo.dispose(); a.mat.dispose(); });
      (this.contHalos || []).forEach((a) => { this.scene.remove(a.mesh); a.geo.dispose(); a.mat.dispose(); });
      (this.trapSonars || []).forEach((ts) => {
        ts.rings.forEach((r) => { this.scene.remove(r.mesh); r.geo.dispose(); r.mat.dispose(); });
        this.scene.remove(ts.core); ts.coreGeo.dispose(); ts.coreMat.dispose();
      });
      if (this.aimLine) { this.scene.remove(this.aimLine); this.aimLine.geometry.dispose(); this.aimLine.material.dispose(); }
      if (this.fx3) this.fx3.dispose();
      if (this.texFac) this.texFac.dispose();
      if (this.tableMesh) { this.tableMesh.geometry.dispose(); this.tableMesh.material.dispose(); }
      if (this.tableAlphaTex) this.tableAlphaTex.dispose();
      if (this.arenaTex) this.arenaTex.dispose();
      if (this.vigMesh) { this.vigMesh.geometry.dispose(); this.vigMesh.material.map.dispose(); this.vigMesh.material.dispose(); }
      if (this._divM) { this._divM.geometry.dispose(); this._divM.material.dispose(); }
      if (this.renderer) { this.renderer.dispose(); }
    }

    async run() {
      const s = document.getElementById('screen'); G.fill(s, this.root); s.className = '';
      document.body.classList.add('induel'); G.App.cur = 'duel';
      const arena = this.cfg.arena || G.Prog.ARENAS[0];
      G.fx.ambient(null); G.audio.arenaMood = 'arena_' + arena.id; G.audio.music(G.audio.arenaMood);
      this.onResize();
      this.root.classList.add('intro'); this.render();
      const ib = el('div.introban',
        el('small', G.L(arena.name) + (this.cfg.bo3 ? ' · ' + t('bo3.tag', { g: this.cfg.bo3.game }) : '')),
        el('h2', this.g.P[this.localP].name, el('em', ' ' + t('vs') + ' '), this.g.P[1 - this.localP].name),
        this.cfg.first != null ? el('small.gold', this.cfg.first === this.localP ? t('bo3.firstMe') : t('bo3.firstOpp', { opp: this.g.P[1 - this.localP].name })) : null);
      this.root.appendChild(ib); G.audio.play('horn'); G.audio.play('drum');
      await G.sleep(1350); this.root.classList.remove('intro'); ib.classList.add('out'); await G.sleep(600); ib.remove();
      const r = await this.g.run();
      if (this.promptEl) this.promptEl.remove(); if (this.pickerM) this.pickerM.close(); if (this.mentorEl) this.mentorEl.remove();
      await this.outro(r);
      this.cleanup();
      this.finish(r);
    }

    finish(r) {
      const g = this.g; const cfg = this.cfg;
      if (r.reason === 'error') G.ui.toast(t('d.error'));
      if (cfg.spectate) { G.Prog.recordMatch({ mode: 'spectate' }); if (this.exitSpec) { G.App.go('hub'); return; } G.App.go('results', { mode: 'spectate', win: null, reason: r.reason, turns: r.turns, winnerName: r.winner != null ? g.P[r.winner].name : null }); return; }
      const me = this.localP, op = 1 - this.localP;
      const win = r.winner === me ? true : r.winner === op ? false : null;
      if (typeof cfg.onFinish === 'function') {
        cfg.onFinish({
          win, reason: r.reason, turns: r.turns,
          st: g.P[me].st,
          conceded: r.reason === 'concede' && r.winner === op,
          lostPrizes: g.P[op].st.prizes,
          souls: [g.P[me].st.prizes, g.P[op].st.prizes]
        });
        return;
      }
      const info = { mode: cfg.mode, format: cfg.format || null, win, oppMmr: cfg.players[op].mmr, oppName: cfg.players[op].name, oppAff: cfg.players[op].aff, turns: r.turns, st: g.P[me].st, reason: r.reason, conceded: r.reason === 'concede' && r.winner === op, lostPrizes: g.P[op].st.prizes, deckAff: cfg.deckAff };
      const rewards = G.Prog.recordMatch(info);
      if (rewards.essence) setTimeout(() => G.ui.toast('✦ ' + t('ess.drop')), 1200);
      (rewards.mastery || []).forEach((x, i) => setTimeout(() => G.ui.toast(t('mas.up', { c: G.cardName(x.id), l: t('mas.lv' + x.to) })), 2000 + i * 1500));
      if (this.mp) { this.mp.state = 'postmatch'; this.mp.game = null; this.mp.view = null; }
      if (cfg.mode === 'cup') { const st = G.Prog.cupGame(win === true, cfg.players[0].deck); G.App.go('cup', { last: { win: win === true, st } }); return; }
      G.App.go('results', { mode: cfg.mode, format: cfg.format || null, win, reason: r.reason, turns: r.turns, rewards, souls: [g.P[me].st.prizes, g.P[op].st.prizes], mp: this.mp || null });
    }
  }

  D.View = View3D;
  D.start = async function (cfg) {
    if (G.audio && G.audio.stopWarm) G.audio.stopWarm();
    if (G.fx && G.fx.prewarmCombat) G.fx.prewarmCombat();
    const ids = [];
    const scan = (o, dep) => { if (!o || dep > 3) return; if (Array.isArray(o)) o.forEach((x) => { if (typeof x === 'string' && G.CARDS[x]) ids.push(G.CARDS[x].art); else scan(x, dep + 1); }); else if (typeof o === 'object') Object.keys(o).forEach((k) => { if (k !== 'mp') scan(o[k], dep + 1); }); };
    scan(cfg, 0);
    const arenaId = (cfg.arena || G.Prog.ARENAS[0]).id;
    const preUi = (nm) => { const k = 'ui:' + nm; if (G._imgCache[k]) return Promise.resolve(); const im = new Image(); im.src = G.uiUrl(nm); G._imgCache[k] = im; return im.decode ? im.decode().catch(() => { }) : Promise.resolve(); };
    const work = Promise.all([
      G.preloadArt(ids.filter((x) => G.CARDS[x] || /^[a-z]\d/.test(x))),
      G.preloadArena(arenaId),
      preUi('coin_sun'), preUi('coin_moon'), preUi('fx_skull'),
      G.audio.renderMood ? G.audio.renderMood('arena_' + arenaId) : null
    ]).catch(() => { });
    await G.App.loader(1200, Promise.race([work, G.sleep(7500)]));
    const v = new View3D(cfg);
    D.current = v;
    return v.run();
  };
})(typeof window !== 'undefined' ? window : globalThis);
