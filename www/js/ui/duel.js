/* Almas de Orvalon — tabuleiro de duelo (view + controlador humano + mentor + espectador) */
(function (root) {
  const INDIV = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('translate', '1px 1px');
  const G = root.G; const el = G.el; const t = (k, p) => G.t(k, p);
  const CC = { poison: '#39ff14', burn: '#ff5a1f', trance: '#7c9bff', stun: '#ffe033', madness: '#d946ef' };
  const CC_PAL = {
    poison: ['#39ff14', '#16a34a', '#a3ff00', '#0a4a16'],
    burn: ['#ff5a1f', '#ffae00', '#ff2200', '#fff0a0'],
    trance: ['#7c9bff', '#a5b4fc', '#4f46e5', '#e0e7ff'],
    stun: ['#ffe033', '#fff59d', '#f59e0b', '#ffffff'],
    madness: ['#d946ef', '#9333ea', '#f0abfc', '#4c1d95']
  };
  const D = G.Duel = {};
  const MCSVG = '<svg viewBox="0 0 100 100" width="100%" height="100%"><circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="4 3"/><polygon points="50,8 86,71 14,71" fill="none" stroke="currentColor" stroke-width="1.2"/><polygon points="50,92 14,29 86,29" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="50" cy="50" r="6" fill="currentColor" opacity=".6"/></svg>';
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
  G.heatClockEl = heatClockEl;
  class Human { constructor(v) { this.v = v; this.kind = 'human'; } main(g, p) { this.v.onHumanTurn(p); return g.waitTurnEnd(); } ask(g, req) { return this.v.ask(req); } }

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

  class View {
    constructor(cfg) {
      this.cfg = cfg; this.paused = false; this._unp = []; this.askState = null; this.mp = cfg.mp || null;
      this.localP = cfg.localP != null ? cfg.localP : 0; this.viewP = this.localP;
      this.mentorAllowed = !['ranked', 'cup', 'mp'].includes(cfg.mode);
      this.mentorOn = this.mentorAllowed && !!cfg.mentor;
      this.speed = cfg.spectate ? 1.6 : (this.mp ? 1 : (G.Prog.d.settings.speed || 1));
      this.humans = cfg.humans; this.hotseat = !this.mp && cfg.humans[0] && cfg.humans[1];
      const ctrls = [0, 1].map((i) => {
        if (this.mp) return i === this.localP ? new Human(this) : this.mp.makeRemoteCtrl();
        return cfg.humans[i] ? new Human(this) : new G.AI(cfg.players[i].skill == null ? 0.6 : cfg.players[i].skill);
      });
      this.g = new G.Game({ players: cfg.players.map((p) => ({ name: p.name, avatar: p.avatar, deck: p.deck, runes: p.runes || [] })), ctrls, view: this, mode: cfg.mode, seed: cfg.seed, first: cfg.first });
      if (this.mp) { this.mp.game = this.g; this.mp.view = this; }
      this._mpOff = []; this._turnTimer = null; this._turnLeft = 90;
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
    // ---------- construção ----------
    build() {
      const arena = this.cfg.arena || G.Prog.ARENAS[0];
      this.arenaEl = el('div.arena.arena-' + arena.id, { style: { backgroundImage: `url(${G.arenaUrl(arena.id)})` } });
      this.groundTint = el('div.arena-tint');
      this.groundStains = el('div.arena-stains');
      this.root = el('div.duel', this.arenaEl, this.groundTint, this.groundStains);
      const z = this.z = {};
      z.bar1 = el('div.pbar'); z.bench1 = el('div.bench', { dataset: { drop: 'bench1' } }); z.row1 = el('div.arow');
      z.tools = el('div.tools'); z.info = el('div.info'); z.btns = el('div.btns');
      z.mid = el('div.mid' + (this.cfg.spectate ? '.spec' : ''), el('div.midL', z.tools), z.info, z.btns);
      this._onResize = () => { this._rr = null; this.fanHand(); };
      addEventListener('resize', this._onResize);
      z.row0 = el('div.arow'); z.bench0 = el('div.bench', { dataset: { drop: 'bench0' } }); z.bar0 = el('div.pbar'); z.hand = el('div.hand');
      this.board = el('div.board', z.bar1, z.bench1, z.row1, z.mid, z.row0, z.bench0, z.bar0, z.hand);
      this.prev = el('div.prev'); this.logEl = el('div.log');
      this.side = el('div.sidepanel', this.prev, el('h3', t('log')), this.logEl);
      this.root.append(this.board, this.side);
      if (this.mp) this.bindMP();
      if (this.cfg.bo3 || this.cfg.format) {
        const fmt = this.cfg.format && G.getFormat ? G.getFormat(this.cfg.format) : null;
        const sb = this.cfg.bo3;
        this.root.appendChild(el('div.series-hud.d2d-series',
          fmt ? el('span.sh-fmt', G.L(fmt.short || fmt.name)) : null,
          sb ? el('span.sh-game', t('bo3.tag', { g: sb.game })) : null,
          sb ? el('b.sh-score', `${sb.score[0]} × ${sb.score[1]}`) : null));
      }
      this.root.addEventListener('click', (e) => {
        const tk = e.target.closest('.tok[data-u]'); if (tk) { this.onTok(tk.dataset.u); return; }
        const tp = e.target.closest('.ptrap[data-trap]'); if (tp) {
          const p = +tp.dataset.trap; const u = this.g.P[p] && this.g.P[p].trap;
          if (!u || !this.g.inst[u]) return;
          if (this.cfg.spectate || p === this.handP()) G.ui.zoom(this.g.inst[u].id);
          else G.ui.toast(t('d.trapSecret'));
          return;
        }
        const ct = e.target.closest('.cont[data-u],.pdom .card[data-u]'); if (ct) { const u = ct.dataset.u; if (u && this.g.inst[u]) G.ui.zoom(this.g.inst[u].id); return; }
        const pl = e.target.closest('[data-pile]'); if (pl && pl.dataset.pile.startsWith('discard')) this.showDiscard(+pl.dataset.pile.slice(-1));
      });
      this.root.addEventListener('mouseover', (e) => { const n = e.target.closest('[data-u]'); if (n && this.g.inst[n.dataset.u] && (n.classList.contains('tok') || !n.classList.contains('cback'))) this.preview(this.g.inst[n.dataset.u].id); });
      this.bindHand();
      if (this.cfg.spectate) this.buildSpec();
    }
    // ---------- reflexos, manchas no terreno e tipos de sangue ----------
    rootRect() { return this._rr || (this._rr = this.root.getBoundingClientRect()); }
    bloodKind(u) { const I = u && this.g.inst[u]; return I && G.bloodOf ? G.bloodOf(I.id) : 'red'; }
    groundPulse(x, y, color, radius, dur, mode) {
      if (!this.groundStains || !color) return;
      const rr = this.rootRect();
      const lx = x == null ? rr.width / 2 : (x - rr.left);
      const ly = y == null ? rr.height / 2 : (y - rr.top);
      const sz = radius || Math.min(rr.width, rr.height) * 0.52;
      const d = this.dur(dur || 950);
      const node = el('div.arena-glow' + (mode ? '.' + mode : ''), {
        style: { left: lx + 'px', top: ly + 'px', width: sz + 'px', height: sz + 'px', '--gc': color, animationDuration: d + 'ms' }
      });
      this.groundStains.appendChild(node);
      setTimeout(() => node.remove(), d + 80);
    }
    // Gera SVG nítido de respingos particulosos (gotas, filetes e micro-pingos — não uma poça lisa)
    splatterSvg(c1, c2, c3, big, seed) {
      const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      const drops = big ? 24 : 15;
      const parts = [];
      // Núcleo fragmentado em pequenas gotas irregulares (sem círculo grande liso)
      for (let i = 0; i < (big ? 5 : 3); i++) {
        const cx = 50 + (rnd() - 0.5) * 18, cy = 50 + (rnd() - 0.5) * 18;
        const rx = (big ? 4.2 : 3.2) + rnd() * (big ? 5.2 : 3.8);
        const ry = rx * (0.55 + rnd() * 0.55);
        const ang = Math.round(rnd() * 180);
        parts.push(`<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" transform="rotate(${ang} ${cx.toFixed(1)} ${cy.toFixed(1)})" fill="${i % 2 ? c2 : c1}"/>`);
      }
      // Filetes radiais e gotículas satélites espalhadas (efeito splatter real)
      for (let i = 0; i < drops; i++) {
        const ang = rnd() * 6.283;
        const dist = (big ? 10 : 9) + Math.pow(rnd(), 0.72) * (big ? 38 : 34);
        const cx = 50 + Math.cos(ang) * dist;
        const cy = 50 + Math.sin(ang) * dist;
        const r = (i < 6 ? 2.2 : 0.85) + rnd() * (i < 6 ? 2.8 : 1.7);
        const col = i % 3 === 0 ? c3 : i % 2 === 0 ? c1 : c2;
        if (i % 3 === 0) {
          const deg = Math.round(ang * 180 / Math.PI);
          parts.push(`<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${(r * 2.3).toFixed(1)}" ry="${(r * 0.65).toFixed(1)}" transform="rotate(${deg} ${cx.toFixed(1)} ${cy.toFixed(1)})" fill="${col}"/>`);
        } else {
          parts.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${col}"/>`);
        }
      }
      return `<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">${parts.join('')}</svg>`;
    }
    groundBlood(x, y, big, kind) {
      if (!this.groundStains || x == null || (G.goreOn && !G.goreOn())) return;
      kind = kind || 'red';
      const rr = this.rootRect();
      const lx = x - rr.left + (Math.random() - 0.5) * 18;
      const ly = y - rr.top + (Math.random() - 0.5) * 18;
      const sz = (big ? 132 : 88) + Math.random() * (big ? 36 : 24);
      const rot = Math.round(Math.random() * 360);
      const pal = (G.BLOOD_PAL && G.BLOOD_PAL[kind]) || G.BLOOD_PAL.red;
      const c1 = (pal.decal && pal.decal[0]) || pal.p[0];
      const c2 = (pal.decal && pal.decal[1]) || pal.p[1];
      const c3 = pal.p[2] || pal.p[0];
      const seed = ((Date.now() ^ Math.round(lx * 73) ^ Math.round(ly * 131)) >>> 0) || 1337;
      const st = el('div.arena-blood.b-' + kind + (big ? '.big' : ''), {
        style: { left: lx + 'px', top: ly + 'px', width: sz + 'px', height: sz + 'px', transform: `translate3d(-50%,-50%,0) rotate(${rot}deg)` },
        html: this.splatterSvg(c1, c2, c3, big, seed)
      });
      this.groundStains.appendChild(st);
      requestAnimationFrame(() => st.classList.add('in'));
      const cap = G.gfxLevel() <= 1 ? 7 : 12;
      const all = this.groundStains.querySelectorAll('.arena-blood');
      if (all.length > cap) all[0].remove();
      setTimeout(() => { st.classList.add('fade'); setTimeout(() => st.remove(), 1200); }, 18000);
    }
    updateGroundAmbient() {
      if (!this.groundTint) return;
      const g = this.g;
      const colorFor = (p) => {
        const pl = g.P[p];
        if (pl.god && g.inst[pl.god]) return G.AFF[g.c(pl.god).aff].color;
        if (pl.conts.length) {
          const cid = g.inst[pl.conts[pl.conts.length - 1].uid].id;
          const pal = G.pal(cid);
          return (pal && pal[0]) || '#6fe3d6';
        }
        return null;
      };
      const topC = colorFor(1 - this.localP);
      const botC = colorFor(this.localP);
      this.groundTint.style.setProperty('--gt-top', topC || 'transparent');
      this.groundTint.style.setProperty('--gt-bot', botC || 'transparent');
      this.groundTint.classList.toggle('has-top', !!topC);
      this.groundTint.classList.toggle('has-bot', !!botC);
    }
    // ---------- multiplayer HUD / emotes / timer ----------
    bindMP() {
      const mp = this.mp;
      this.mpHud = el('div.mphud', el('span.mpdot'), el('span.mpping', mp.rtt ? mp.rtt + ' ms' : 'Online'), el('span.mptimer', ''));
      this.root.appendChild(this.mpHud);
      this._mpOff.push(mp.on('ping', (d) => {
        const p = this.mpHud && this.mpHud.querySelector('.mpping');
        if (p) p.textContent = d.rtt + ' ms';
      }));
      this._mpOff.push(mp.on('status', (d) => {
        if (this.mpHud) this.mpHud.classList.toggle('lag', !!d.reconnecting);
        if (d.reconnecting) G.ui.toast(t('mp.reconnecting'));
        else G.ui.toast(t('mp.reconnected'));
      }));
      this._mpOff.push(mp.on('peerLag', (d) => {
        if (d.silent > 34000 && !this.g.over) {
          G.ui.toast(t('mp.oppDropped'), null, 4500);
          this.g.concede(1 - this.localP);
        } else if (!this._lagWarned) {
          this._lagWarned = true;
          G.ui.toast(t('mp.oppLag'), null, 3500);
          setTimeout(() => { this._lagWarned = false; }, 12000);
        }
      }));
      this._mpOff.push(mp.on('peerLeft', () => G.ui.toast(t('mp.oppLeft'), null, 4000)));
      this._mpOff.push(mp.on('emote', (d) => this.showEmote(d.p, d.id)));
    }
    showEmote(p, id) {
      const bar = this.z['bar' + this.slot(p)];
      if (!bar) return;
      const prev = bar.querySelector('.emobub'); if (prev) prev.remove();
      const b = el('div.emobub' + (this.slot(p) === 1 ? '.top' : ''), t('mp.em.' + id));
      bar.style.position = 'relative';
      bar.appendChild(b);
      G.audio.play('emote');
      setTimeout(() => b.remove(), 2600);
    }
    openEmotes() {
      if (!this.mp) return;
      let m;
      const box = el('div.emogrid', G.MP.EMOTES.map((id) => el('button.btn.small', {
        onclick: () => { m.close(); this.mp.sendEmote(id); this.showEmote(this.localP, id); }
      }, t('mp.em.' + id))));
      m = G.ui.modal(box, { title: t('mp.emotes'), narrow: true });
    }
    resetTurnTimer() {
      clearInterval(this._turnTimer); this._turnTimer = null;
      if (!this.mp || this.g.over) return;
      this._turnLeft = 90;
      const upd = () => {
        const tn = this.mpHud && this.mpHud.querySelector('.mptimer');
        if (!tn) return;
        tn.textContent = this._turnLeft + 's';
        tn.classList.toggle('low', this._turnLeft <= 20);
      };
      upd();
      this._turnTimer = setInterval(() => {
        if (this.g.over) { clearInterval(this._turnTimer); return; }
        this._turnLeft = Math.max(0, this._turnLeft - 1);
        upd();
        if (this._turnLeft === 0 && this.g.cur === this.localP) {
          if (this.askState) {
            const req = this.askState.req;
            const auto = req.min === 0 ? [] : req.options.slice(0, req.min || 1);
            this.askState.finish(auto);
          } else if (this.canAct()) {
            G.ui.toast(t('mp.timeout'));
            this.doAct({ type: 'end' });
          }
        }
      }, 1000);
    }
    cleanup() {
      removeEventListener('resize', this._onResize);
      clearInterval(this._turnTimer); this._turnTimer = null;
      (this._mpOff || []).forEach((off) => { try { off(); } catch (e) { } });
      this._mpOff = [];
    }
    preview(id) { if (this.prevId === id) return; this.prevId = id; G.fill(this.prev, G.ui.card(id, { w: 230 })); }
    buildSpec() {
      const sp = el('input', { type: 'range', min: 0.5, max: 4, step: 0.25, value: this.speed, 'aria-label': t('spec.speed'), oninput: (e) => { this.speed = +e.target.value; lab.textContent = this.speed + '×'; } });
      const lab = el('small', this.speed + '×');
      const pb = el('button.btn.small.icon', { html: G.ICON.pause, 'aria-label': t('spec.pause'), onclick: () => { this.paused = !this.paused; pb.innerHTML = this.paused ? G.ICON.resume : G.ICON.pause; if (!this.paused) { const u = this._unp; this._unp = []; u.forEach((r) => r()); } } });
      this.specbar = el('div.specbar', pb, sp, lab, el('button.btn.small', { onclick: () => this.analyze() }, t('spec.analyze')), el('button.btn.small.ghost', { onclick: () => { this.exitSpec = true; this.g.concede(0); } }, t('spec.exit')));
    }
    // ---------- renderização ----------
    tokEl(u) { return this.root.querySelector(`.tok[data-u="${u}"]`); }
    snap() { const m = new Map(); G.$$('[data-u]', this.root).forEach((e) => m.set(e.dataset.u, { r: e.getBoundingClientRect(), el: e })); return m; }
    boardSig() {
      const g = this.g;
      const tokSig = (u) => { if (!u) return ''; const I = g.inst[u]; return u + ':' + (I ? I.id + ':' + (I.relic || '') : ''); };
      return g.turn + ':' + g.cur + ':' + this.handP() + ':' + (this.canAct() ? 1 : 0) + ':' + (this.tmode ? 't' : '') + ':' + (this.askState ? 'a' : '') + '|' +
        [0, 1].map((p) => {
          const pl = g.P[p];
          return [tokSig(pl.active), pl.bench.map(tokSig).join(','), pl.hand.join(','), pl.god || '', pl.trap || '', pl.conts.map((x) => x.uid + ':' + x.exp).join(','), pl.prizes.length, pl.deck.length, pl.discard.length, pl.flags ? (pl.flags.attached ? 1 : 0) + '' + (pl.flags.action ? 1 : 0) + '' + (pl.flags.retreated ? 1 : 0) + '' + (pl.flags.trap ? 1 : 0) : ''].join(';');
        }).join('|');
    }
    // atualização leve in-place de HP, condições e cargas (evita reconstruir o DOM inteiro durante ataques!)
    refreshStats() {
      const g = this.g;
      for (const u of g.allInPlay()) {
        const n = this.tokEl(u); if (!n) return false;
        const I = g.inst[u]; const c = g.c(u); const max = g.maxHP(u); const left = Math.max(0, max - (I.dmg || 0)); const pct = 100 * left / max;
        const bar = n.querySelector('.hp i'); const txt = n.querySelector('.hp span');
        if (bar) { bar.style.width = pct + '%'; bar.className = pct < 25 ? 'low' : pct < 50 ? 'mid' : ''; }
        if (txt) txt.textContent = left + '/' + max;
        const isOh = !!(c.ab && c.ab.k === 'overheat');
        const heat = isOh ? (I.heat || 0) : 0;
        const maxH = isOh ? (c.ab.max || 4) : 4;
        n.classList.toggle('overcrit', isOh && heat >= maxH - 1);
        const condBox = n.querySelector('.conds');
        if (condBox) {
          const conds = Object.keys(I.conds || {}).filter((k) => I.conds[k]).map((k) => el('i', { style: { color: CC[k], borderColor: CC[k] } }, t('cs.' + k)));
          (I.effs || []).forEach((e) => { const k = { noRetreat: 'es.seal', noAtk: 'es.tired', guard: 'es.guard', atk: 'es.atk', force: 'es.force', aegis: 'es.aegis', ward: 'es.ward', feeble: 'es.feeble', expose: 'es.expose' }[e.k]; if (k) conds.push(el('i.e', t(k))); });
          G.fill(condBox, isOh ? heatClockEl(heat, maxH) : null, ...conds);
        }
        const chBox = n.querySelector('.ch');
        if (chBox && chBox.childElementCount !== (I.att || []).length) {
          G.fill(chBox, ...(I.att || []).map((x) => G.orb(g.c(x).aff)));
        }
      }
      return true;
    }
    zoneSigs() {
      const g = this.g;
      const pk = this.picks();
      const pkS = pk ? Array.from(pk).sort().join(',') : '';
      const tokS = (u) => {
        if (!u) return '';
        const I = g.inst[u];
        return u + ':' + (I ? I.id + ':' + (I.relic || '') + ':' + (pk && pk.has(u) ? 1 : 0) : '');
      };
      const cur = g.cur, hp = this.handP(), can = this.canAct() ? 1 : 0;
      const plH = g.P[hp];
      const f = g.P[cur].flags || {};
      const s = {
        mid: `${g.turn}:${cur}:${hp}:${can}:${f.attached ? 1 : 0}${f.action ? 1 : 0}${f.retreated ? 1 : 0}${f.trap ? 1 : 0}:${this.askState ? 1 : 0}`,
        hand: `${hp}:${can}:${this.cfg.spectate ? 1 : 0}:${plH.hand.join(',')}:${f.attached ? 1 : 0}${f.action ? 1 : 0}${f.trap ? 1 : 0}:${g.turn}`
      };
      for (const p of [0, 1]) {
        const pl = g.P[p];
        const topD = pl.discard.length ? g.inst[pl.discard[pl.discard.length - 1]].id : '';
        s['bar' + p] = `${p === cur ? 1 : 0}:${pl.hand.length}:${pl.prizes.length}:${pl.deck.length}:${pl.discard.length}:${topD}:${hp}`;
        const ba = this.tmode && p === cur && this.tmode.acts.some((a) => a.type === 'bench') ? 1 : 0;
        s['bench' + p] = `${ba}:${pl.bench.map(tokS).join(',')}`;
        s['row' + p] = `${tokS(pl.active)}|${pl.god || ''}|${pl.trap || ''}|${pl.conts.map((x) => x.uid + ':' + x.exp).join(',')}|${hp}:${g.turn}:${pkS ? 1 : 0}`;
      }
      return s;
    }
    render(force) {
      const sig = this.boardSig();
      if (!force && this._lastSig === sig && this.refreshStats()) return;
      this._lastSig = sig;
      this._rr = null;
      const zs = this.zoneSigs();
      const prev = this._zSig || {};
      const ch = (k) => force || prev[k] !== zs[k];
      const needFlip = ch('bench0') || ch('bench1') || ch('row0') || ch('row1') || ch('hand');
      const before = needFlip ? this.snap() : null;
      for (const p of [0, 1]) {
        if (ch('bar' + p)) this.renderBar(p);
        if (ch('bench' + p)) this.renderBench(p);
        if (ch('row' + p)) this.renderRow(p);
      }
      if (ch('mid')) this.renderMid();
      if (ch('hand')) this.renderHand();
      this._zSig = zs;
      this.refreshStats();
      if (ch('row0') || ch('row1')) this.updateGroundAmbient();
      if (before) this.flip(before);
      if (!this.prevId) { const a = this.g.P[this.handP()].active; if (a) this.preview(this.g.inst[a].id); }
    }
    pileEl(p, k) { return this.root.querySelector(`[data-pile="${k}${p}"]`); }
    godEl(p) { return this.root.querySelector(`.pdom[data-god="${p}"]`); }
    trapEl(p) { return this.root.querySelector(`.ptrap[data-trap="${p}"]`); }
    rectOf(n) { return n ? n.getBoundingClientRect() : null; }
    destRect(u) {
      const g = this.g; const I = g.inst[u]; if (!I) return null; const pl = g.P[I.owner];
      if (pl.discard.includes(u)) return this.rectOf(this.pileEl(I.owner, 'discard'));
      if (pl.deck.includes(u)) return this.rectOf(this.pileEl(I.owner, 'deck'));
      if (pl.prizes.includes(u)) return this.rectOf(this.pileEl(I.owner, 'prize'));
      for (const x of g.allInPlay()) { const J = g.inst[x]; if ((J.att || []).includes(u) || J.relic === u || (J.under || []).includes(u)) return this.rectOf(this.tokEl(x)); }
      if (pl.god === u) return this.rectOf(this.godEl(I.owner));
      if (pl.trap === u) return this.rectOf(this.trapEl(I.owner));
      return null;
    }
    flip(before) {
      const d = this.dur(380); const now = new Map(); G.$$('[data-u]', this.root).forEach((e) => now.set(e.dataset.u, e));
      now.forEach((e, u) => {
        const b = before.get(u); const r = e.getBoundingClientRect(); let from = b ? b.r : null;
        if (from && Math.abs(from.left - r.left) < 1 && Math.abs(from.top - r.top) < 1 && Math.abs(from.width - r.width) < 1) return;
        if (!from) { const I = this.g.inst[u]; const pile = this.pileEl(I.owner, this.g.P[I.owner].hand.includes(u) ? 'deck' : 'deck'); from = this.rectOf(pile); }
        if (!from || !r.width) { e.animate([{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'none' }], { duration: d, easing: 'ease-out' }); return; }
        const s = Math.max(0.15, from.width / r.width);
        if (INDIV) { const dx = from.left + from.width / 2 - (r.left + r.width / 2), dy = from.top + from.height / 2 - (r.top + r.height / 2); e.animate([{ translate: `${dx}px ${dy}px`, scale: String(s) }, { translate: '0px 0px', scale: '1' }], { duration: d, easing: 'cubic-bezier(.3,.7,.2,1)' }); }
        else { const dx = from.left - r.left, dy = from.top - r.top; e.animate([{ transform: `translate(${dx}px,${dy}px) scale(${s})`, transformOrigin: 'top left' }, { transform: 'none', transformOrigin: 'top left' }], { duration: d, easing: 'cubic-bezier(.3,.7,.2,1)' }); }
      });
      before.forEach((b, u) => {
        if (now.has(u)) return;
        const dest = this.destRect(u); const gh = b.el;
        gh.classList.add('flyghost'); gh.classList.remove('pick', 'hint', 'playable', 'lift');
        gh.style.setProperty('--cw', b.r.width + 'px');
        Object.assign(gh.style, { left: b.r.left + 'px', top: b.r.top + 'px', width: b.r.width + 'px', height: b.r.height + 'px', margin: '0px', marginLeft: '0px', position: 'fixed', zIndex: '880', transform: '' });
        this.root.appendChild(gh);
        const dx = dest ? dest.left + dest.width / 2 - (b.r.left + b.r.width / 2) : 0, dy = dest ? dest.top + dest.height / 2 - (b.r.top + b.r.height / 2) : -20;
        const sc = dest ? Math.max(0.12, dest.width / b.r.width) : 0.6;
        const an = gh.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(${sc})`, opacity: 0.15 }], { duration: d * 1.25, easing: 'ease-in' });
        an.onfinish = () => gh.remove(); setTimeout(() => gh.remove(), d * 1.25 + 300);
      });
    }
    fxNode(cls, x, y, vars) { const n = el('div.fxl.' + cls, { style: Object.assign({ left: x + 'px', top: y + 'px' }, vars || {}) }); document.body.appendChild(n); setTimeout(() => n.remove(), 4000); return n; }
    orbFly(ax, ay, bx, by, pal, d) {
      const orb = this.fxNode('fxorb', ax, ay, { '--c1': pal[0], '--c2': pal[1], '--s': '26px' }); const lv = G.gfxLevel();
      const dx = bx - ax, dy = by - ay;
      return new Promise((res) => {
        const t0 = performance.now();
        const step = () => {
          const k = Math.min(1, (performance.now() - t0) / d);
          const e = k * k * (3 - 2 * k);
          const ox = dx * e, oy = dy * e - Math.sin(k * Math.PI) * 34;
          orb.style.transform = `translate3d(${ox.toFixed(1)}px,${oy.toFixed(1)}px,0)`;
          if (lv > 1 && Math.random() < 0.55) G.fx.burst(ax + ox, ay + oy, { n: 2, color: pal, spd: 0.5, grav: 0, size: 2.2, life: 20 });
          if (k < 1) requestAnimationFrame(step); else { orb.remove(); res(); }
        };
        requestAnimationFrame(step);
      });
    }
    // Determina a animação específica para cada ataque (tempestade de crânios do céu, raios, chuva de flechas, tiros duplos, garras demoníacas, feixes, etc.)
    attackFxOf(aid, atkIdx, isBench, isSplash) {
      const card = aid && G.CARDS[aid];
      const atk = card && card.attacks && card.attacks[atkIdx];
      const nm = atk && atk.name ? (atk.name.pt || '').toLowerCase() : '';
      const base = aid ? G.baseId(aid) : '';
      // Ataques temáticos vindos de cima / céu / área / específicos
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
    // Executa as novas animações diversificadas de ataque
    async playSpecialFx(kind, a, b, aff, pal) {
      const [bx, by] = this.center(b);
      const [ax, ay] = a ? this.center(a) : [bx, by + 160];
      const A = G.AFF[aff] || G.AFF.neu;
      const c1 = pal[0] || A.color, c2 = pal[1] || A.glow;
      const dx = bx - ax, dy = by - ay;
      const ang = Math.atan2(dy, dx) * 180 / Math.PI;

      if (kind === 'skull_storm') {
        // Tempestade de Crânios sombrios em Canvas2D (60fps, cores exatas da arte da Morthis: osso cinza-gasto + aura/rastros magenta-violeta + tempestade glacial)
        G.audio.play('storm');
        const count = G.gfxLevel() <= 1 ? 7 : 10;
        await G.fx.skullStorm(bx, by, count, this.dur(1000) / 1000);
        this.mcircleXY(bx, by, '#ff38c8');
        this.shake(7);
        return true;
      }

      if (kind === 'lightning_sky') {
        // Raios descendo direto do topo da tela sobre o inimigo!
        G.audio.play('thunder');
        const bolts = G.gfxLevel() <= 1 ? 2 : 3;
        for (let k = 0; k < bolts; k++) {
          const ox = bx + (k - (bolts - 1) / 2) * 28;
          const h = Math.max(160, by + 24);
          let pts = `50,0`;
          const segs = 7;
          for (let s = 1; s < segs; s++) pts += ` ${(50 + (Math.random() - 0.5) * 44).toFixed(0)},${Math.round(s * 100 / segs)}`;
          pts += ` 50,100`;
          const elB = this.fxNode('fxbolt', ox, 0, { height: h + 'px', '--c1': aff === 'ign' ? '#ff6438' : aff === 'occ' ? '#c98bff' : '#4ab8ff' });
          elB.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%"><polyline points="${pts}" fill="none" stroke="var(--c1)" stroke-width="11" stroke-linejoin="round" opacity=".45"/><polyline points="${pts}" fill="none" stroke="#ffffff" stroke-width="4.2" stroke-linejoin="round"/></svg>`;
          elB.animate([{ opacity: 0 }, { opacity: 1, offset: 0.14 }, { opacity: 0.25, offset: 0.34 }, { opacity: 1, offset: 0.52 }, { opacity: 0 }], { duration: this.dur(360), easing: 'ease-out' }).onfinish = () => elB.remove();
          G.fx.sparks(ox, by, [aff === 'ign' ? '#ff9a3c' : '#72d4ff', '#ffffff']);
          await this.wait(70);
        }
        const sh = this.fxNode('fxshock', bx, by, { '--c1': '#9fd2ff' });
        sh.animate([{ transform: 'scale(.25)', opacity: 1 }, { transform: 'scale(3.6)', opacity: 0 }], { duration: this.dur(420), easing: 'ease-out' }).onfinish = () => sh.remove();
        this.shake(8);
        await this.wait(150);
        return true;
      }

      if (kind === 'arrow_rain') {
        // Chuva de flechas / lâminas / bombas caindo em diagonal do céu!
        const n = G.gfxLevel() <= 1 ? 6 : 9;
        for (let k = 0; k < n; k++) {
          const sx = bx - 95 + (Math.random() - 0.5) * 80;
          const sy = Math.max(8, by - 185 - Math.random() * 45);
          const tx = bx + (Math.random() - 0.5) * 52;
          const ty = by + (Math.random() - 0.5) * 44;
          const adx = tx - sx, ady = ty - sy;
          const aang = Math.atan2(ady, adx) * 180 / Math.PI;
          const ar = this.fxNode('fxarrow', sx, sy, { '--c1': c1 });
          const fd = this.dur(250);
          ar.animate([
            { transform: `translate3d(0,0,0) rotate(${aang}deg)`, opacity: 0 },
            { transform: `translate3d(${adx * 0.2}px,${ady * 0.2}px,0) rotate(${aang}deg)`, opacity: 1, offset: 0.2 },
            { transform: `translate3d(${adx}px,${ady}px,0) rotate(${aang}deg)`, opacity: 1 }
          ], { duration: fd, easing: 'ease-in' }).onfinish = () => ar.remove();
          if (k % 2 === 0) G.audio.play('whoosh');
          setTimeout(() => G.fx.sparks(tx, ty, [c1, '#fff']), fd * 0.85);
          await this.wait(42);
        }
        await this.wait(180);
        this.shake(5);
        return true;
      }

      if (kind === 'meteor_eruption') {
        // Meteoro / impacto sísmico descendo de cima com onda de choque e destroços!
        const sx = bx + 65, sy = Math.max(10, by - 190);
        const met = this.fxNode('fxorb', sx, sy, { '--c1': A.glow, '--c2': A.color, '--s': '44px' });
        const md = this.dur(340);
        G.audio.play('whoosh');
        met.animate([
          { transform: 'translate3d(0,0,0) scale(.4)', opacity: 0.4 },
          { transform: `translate3d(${bx - sx}px,${by - sy}px,0) scale(1.35)`, opacity: 1 }
        ], { duration: md, easing: 'cubic-bezier(.5,0,.9,.5)' }).onfinish = () => met.remove();
        await this.wait(330);
        G.audio.play('quake');
        const sh = this.fxNode('fxshock', bx, by, { '--c1': A.glow });
        sh.animate([{ transform: 'scale(.25)', opacity: 1 }, { transform: 'scale(4.6)', opacity: 0 }], { duration: this.dur(520), easing: 'ease-out' }).onfinish = () => sh.remove();
        G.fx.burst(bx, by, { n: 28, color: [A.glow, A.color, '#ffffff', '#6a5848'], spd: 5.5, grav: 0.24, size: 2.8, life: 36, streak: true });
        this.shake(10);
        return true;
      }

      if (kind === 'beam_ray') {
        // Raio prismático / laser concentrado do atacante até o alvo
        G.audio.play('beam');
        const len = Math.hypot(dx, dy);
        const bm = this.fxNode('fxray', ax, ay, { width: len + 'px', '--c1': A.color, '--c2': A.glow, transform: `rotate(${ang}deg)` });
        bm.animate([
          { transform: `rotate(${ang}deg) scaleY(.15)`, opacity: 0 },
          { transform: `rotate(${ang}deg) scaleY(1.25)`, opacity: 1, offset: 0.25 },
          { transform: `rotate(${ang}deg) scaleY(.85)`, opacity: 0.95, offset: 0.65 },
          { transform: `rotate(${ang}deg) scaleY(0)`, opacity: 0 }
        ], { duration: this.dur(440), easing: 'ease-out' }).onfinish = () => bm.remove();
        const fl = this.fxNode('fxflash', bx, by);
        fl.animate([{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(1.8)', opacity: 0 }], { duration: this.dur(380) }).onfinish = () => fl.remove();
        G.fx.burst(bx, by, { n: 22, color: [A.glow, '#ffffff', A.color], spd: 4.8, grav: 0, size: 2.2, life: 28, streak: true });
        this.shake(6);
        await this.wait(280);
        return true;
      }

      if (kind === 'dual_gun') {
        // Dois revólveres alternados com clarões duplos e traçantes cruzados (assinatura de Kyle!)
        G.audio.play('gun_dual');
        const perpX = -dy / Math.max(1, Math.hypot(dx, dy)) * 18;
        const perpY = dx / Math.max(1, Math.hypot(dx, dy)) * 18;
        for (let k = 0; k < 2; k++) {
          const side = k === 0 ? -1 : 1;
          const ox = ax + perpX * side, oy = ay + perpY * side;
          const tx = bx - perpX * side * 0.45, ty = by - perpY * side * 0.45;
          const tdx = tx - ox, tdy = ty - oy;
          const tang = Math.atan2(tdy, tdx) * 180 / Math.PI;
          const fl = this.fxNode('fxflash', ox + tdx * 0.14, oy + tdy * 0.14);
          fl.animate([{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.55)', opacity: 0 }], { duration: this.dur(210) }).onfinish = () => fl.remove();
          const tr = this.fxNode('fxtracer', ox, oy, { width: Math.hypot(tdx, tdy) + 'px', transform: `rotate(${tang}deg)` });
          tr.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)', offset: 0.42 }, { clipPath: 'inset(0 0 0 100%)', opacity: 0 }], { duration: this.dur(260), easing: 'ease-out' }).onfinish = () => tr.remove();
          G.fx.sparks(tx, ty, ['#ffd27a', '#ff5a36', '#ffffff']);
          this.shake(4);
          await this.wait(130);
        }
        return true;
      }

      if (kind === 'demon_claw') {
        // Rasgo feroz de garras demoníacas (assinatura do gato endemoniado de Cora!)
        if (a) await this.melee(a, b, 'claw');
        G.audio.play('claw_demon');
        const id = 'dc' + Math.random().toString(36).slice(2, 7);
        const svg = el('div.fxl.fxslash', {
          style: { left: bx + 'px', top: by + 'px' },
          html: `<svg viewBox="0 0 150 150" width="164" height="164"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff2e63"/><stop offset="0.55" stop-color="#9a4fd6"/><stop offset="1" stop-color="#ffe6f7"/></linearGradient></defs><path d="M22 24 Q70 64 128 118 M46 14 Q92 54 138 98 M12 48 Q58 88 106 136" stroke="#ff1e56" stroke-width="11" fill="none" stroke-linecap="round" opacity=".36"/><path d="M22 24 Q70 64 128 118 M46 14 Q92 54 138 98 M12 48 Q58 88 106 136" stroke="url(#${id})" stroke-width="5.5" fill="none" stroke-linecap="round"/></svg>`
        });
        document.body.appendChild(svg);
        svg.animate([
          { opacity: 0, transform: 'translate3d(-18px,-18px,0) scale(.55)' },
          { opacity: 1, transform: 'translate3d(0,0,0) scale(1.12)', offset: 0.35 },
          { opacity: 0, transform: 'translate3d(10px,10px,0) scale(1.22)' }
        ], { duration: this.dur(420), easing: 'ease-out' }).onfinish = () => svg.remove();
        G.fx.burst(bx, by, { n: 22, color: ['#ff2e63', '#9a4fd6', '#1c0824', '#ffb8e6'], spd: 4.8, grav: 0.08, size: 2.3, life: 30, streak: true });
        this.shake(6);
        return true;
      }

      if (kind === 'sonic_wave') {
        // Ondas sônicas concêntricas viajando do atacante até o alvo
        G.audio.play('sonic');
        for (let k = 0; k < 3; k++) {
          const wv = this.fxNode('fxshock', ax, ay, { '--c1': c1 });
          wv.animate([
            { transform: 'translate3d(0,0,0) scale(.35)', opacity: 0.95 },
            { transform: `translate3d(${dx}px,${dy}px,0) scale(3.4)`, opacity: 0 }
          ], { duration: this.dur(440), easing: 'ease-out' }).onfinish = () => wv.remove();
          await this.wait(85);
        }
        await this.wait(160);
        G.fx.ring(bx, by, [c1, '#fff']);
        this.shake(5);
        return true;
      }

      if (kind === 'breath_cone') {
        // Jato/sopro contínuo de partículas elementais do atacante ao alvo
        G.audio.play('whoosh');
        const rad = Math.atan2(dy, dx);
        for (let k = 0; k < 4; k++) {
          const t = k / 3;
          G.fx.burst(ax + dx * t * 0.55, ay + dy * t * 0.55, { n: 10, color: [A.glow, A.color, '#fff'], ang: rad, spread: 0.55, spd: 6.4, grav: -0.02, size: 2.6, life: 28, streak: true });
          await this.wait(70);
        }
        await this.wait(110);
        return true;
      }

      if (kind === 'vortex_curse') {
        // Vórtice elemental / maldição emergindo diretamente ao redor do alvo
        G.audio.play('cond');
        this.mcircleXY(bx, by, A.color);
        G.fx.spiral(bx, by, [A.color, A.glow, '#fff']);
        const sh = this.fxNode('fxshock', bx, by, { '--c1': A.color });
        sh.animate([{ transform: 'scale(2.6)', opacity: 0 }, { transform: 'scale(.45)', opacity: 1, offset: 0.65 }, { transform: 'scale(1.6)', opacity: 0 }], { duration: this.dur(460), easing: 'ease-in-out' }).onfinish = () => sh.remove();
        await this.wait(320);
        return true;
      }
      return false;
    }
    async ranged(a, b, st, pal) {
      const [ax, ay] = this.center(a), [bx, by] = this.center(b); const dx = bx - ax, dy = by - ay; const ang = Math.atan2(dy, dx) * 180 / Math.PI;
      if (st === 'arrow') {
        const d = this.dur(320);
        for (let k = 0; k < 3; k++) { const ar = this.fxNode('fxarrow', ax, ay, { '--c1': pal[0] }); const off = (k - 1) * 12; const arc = -Math.min(70, Math.abs(dx) * 0.2) - 24;
          ar.animate([{ transform: `translate(0px,${off}px) rotate(${ang - 18}deg)`, opacity: 0 }, { transform: `translate(${dx * 0.5}px,${dy * 0.5 + arc + off}px) rotate(${ang}deg)`, opacity: 1 }, { transform: `translate(${dx}px,${dy + off * 0.3}px) rotate(${ang + 14}deg)`, opacity: 1 }], { duration: d, easing: 'linear' }).onfinish = () => ar.remove();
          G.audio.play('whoosh'); await this.wait(80); }
        await this.wait(d - 80); G.fx.sparks(bx, by, [pal[0], '#fff']); return;
      }
      if (st === 'gun') {
        const d = this.dur(170); const fl = this.fxNode('fxflash', ax + dx * 0.14, ay + dy * 0.14); fl.animate([{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.4)', opacity: 0 }], { duration: 240 }).onfinish = () => fl.remove();
        const tr = this.fxNode('fxtracer', ax, ay, { width: Math.hypot(dx, dy) + 'px', transform: `rotate(${ang}deg)` });
        tr.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)', offset: 0.45 }, { clipPath: 'inset(0 0 0 100%)', opacity: 0 }], { duration: d * 1.8, easing: 'ease-out' }).onfinish = () => tr.remove();
        this.shake(3); await this.wait(d); G.fx.sparks(bx, by, ['#ffd27a', '#fff']); return;
      }
      // orbe mágico: carrega e viaja nas cores da arte do personagem
      const orb = this.fxNode('fxorb', ax, ay, { '--c1': pal[0], '--c2': pal[1] });
      orb.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.2)' }, { transform: 'scale(1)' }], { duration: this.dur(280), easing: 'ease-out' });
      G.fx.burst(ax, ay, { n: 14, color: [pal[0], pal[1], '#fff'], spd: 1.7, grav: -0.02, size: 2, life: 26 }); G.audio.play('charge');
      await this.wait(280); orb.remove();
      await this.orbFly(ax, ay, bx, by, pal, this.dur(430));
      this.mcircleXY(bx, by, pal[0]); G.fx.burst(bx, by, { n: 26, color: [pal[0], pal[1], '#fff'], spd: 3, grav: 0.02, size: 2.4, life: 34 }); G.fx.ring(bx, by, [pal[0]]);
    }
    async melee(a, b, st) {
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); const dx = rb.left - ra.left, dy = rb.top - ra.top;
      if (st === 'slam') {
        a.animate([{ transform: 'none' }, { transform: `translate(${dx * 0.22}px,${dy * 0.22 - 46}px) scale(1.2)`, offset: 0.55 }, { transform: `translate(${dx * 0.42}px,${dy * 0.42}px) scale(1.04)`, offset: 0.8 }, { transform: 'none' }], { duration: this.dur(600), easing: 'ease-in-out' });
        await this.wait(470); const [bx, by] = this.center(b);
        const sh = this.fxNode('fxshock', bx, by, { '--c1': '#e8dcc2' }); sh.animate([{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(4.2)', opacity: 0 }], { duration: this.dur(560), easing: 'ease-out' }).onfinish = () => sh.remove();
        G.fx.burst(bx, by + 18, { n: 22, color: ['#8a7a66', '#c9b89a', '#4a3d30'], spd: 2.4, grav: 0.12, size: 2.6, life: 34 }); this.shake(9); return;
      }
      a.animate([{ transform: 'none' }, { transform: `translate(${dx * 0.42}px,${dy * 0.42}px) scale(1.08)` }, { transform: 'none' }], { duration: this.dur(st === 'claw' ? 320 : 380), easing: 'ease-in-out' }); await this.wait(170);
    }
    styledSlash(n, st, aff, pal, pt) {
      if (st === 'slam' || st === 'orb' || st === 'arrow' || st === 'gun') return;
      const [x, y] = pt || this.center(n); const id = 'sg' + Math.random().toString(36).slice(2, 7);
      const SH = { ign: ['M14 112 Q60 20 136 34', 9, '#ff5a1f', '#ffe08a'], sac: ['M22 22 L128 128 M128 22 L22 128', 6, '#fff3c4', '#ffd27a'], occ: ['M30 20 Q70 80 60 130 M60 14 Q100 74 90 124 M90 10 Q130 70 120 120', 4, '#8a2be2', '#e0c0ff'], ene: ['M20 30 L66 64 L54 76 L104 104 L92 114 L136 128', 5, '#4ab8ff', '#ffffff'], pri: ['M12 100 L40 82 L52 94 L84 58 L96 70 L138 36', 7, '#46c65a', '#d9ff9a'] };
      let [path, w, c1, c2] = SH[aff] || SH.ign;
      if (st === 'claw') { path = 'M40 18 Q70 70 52 132 M70 14 Q100 66 82 128 M100 10 Q130 62 112 124'; w = 5; c1 = pal[0]; c2 = '#fff'; }
      const hi = G.gfxLevel() >= 2;
      const dash = hi ? ' pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"' : '';
      const svg = el('div.fxl.fxslash', { style: { left: x + 'px', top: y + 'px' }, html: `<svg viewBox="0 0 150 150" width="150" height="150"><defs><linearGradient id="${id}" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><path d="${path}" stroke="${c1}" stroke-width="${w * 2.2}" fill="none" stroke-linecap="round" opacity=".32"${dash}/><path d="${path}" stroke="url(#${id})" stroke-width="${w}" fill="none" stroke-linecap="round"${dash}/></svg>` });
      document.body.appendChild(svg); const d = this.dur(aff === 'ene' ? 190 : 280);
      if (hi) G.$$('path', svg).forEach((p) => p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: d, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }));
      svg.animate(hi
        ? [{ opacity: 1, transform: 'scale(.9) rotate(-6deg)' }, { opacity: 1, transform: 'scale(1.05) rotate(0deg)', offset: 0.5 }, { opacity: 0, transform: 'scale(1.12)' }]
        : [{ opacity: 0, transform: 'translate3d(-12px,10px,0) scale(.55) rotate(-10deg)' }, { opacity: 1, transform: 'translate3d(0,0,0) scale(1.05) rotate(0deg)', offset: 0.35 }, { opacity: 0, transform: 'translate3d(6px,-6px,0) scale(1.14)' }],
        { duration: d + 260, easing: 'ease-out' }).onfinish = () => svg.remove();
      if (aff === 'ign') G.fx.burst(x, y, { n: 12, color: ['#ff5a1f', '#ffd27a'], spd: 2.4, grav: -0.05, size: 2, life: 26 });
      if (aff === 'ene') G.fx.sparks(x, y, ['#4ab8ff', '#fff']);
      if (aff === 'sac') G.fx.ring(x, y, ['#fff3c4']);
    }
    beam(x, y, col) { const bm = this.fxNode('fxbeam', x, 0, { height: y + 'px', '--c1': col }); bm.animate([{ transform: 'scaleY(0)', opacity: 0 }, { transform: 'scaleY(1)', opacity: 0.9, offset: 0.3 }, { transform: 'scaleY(1)', opacity: 0 }], { duration: 950, easing: 'ease-out' }).onfinish = () => bm.remove(); }
    pulverize(n, pal) {
      const r = n.getBoundingClientRect(); const cols = 7, rows = 9; const C = [pal[0], pal[1], '#2a1a14', '#e8dcc2'];
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const x = r.left + (i + 0.5) * r.width / cols, y = r.top + (j + 0.5) * r.height / rows; setTimeout(() => G.fx.burst(x, y, { n: 2, color: [C[(i + j) % 4]], spd: 0.9, grav: -0.035, size: 2.6, life: 60 + Math.random() * 30 }), (cols - i) * 24 + Math.random() * 60); }
      n.animate([{ opacity: 1, filter: 'none' }, { opacity: 0, filter: 'blur(3px) brightness(1.7)' }], { duration: 760, fill: 'forwards' });
    }
    renderBar(p) {
      const g = this.g; const pl = g.P[p]; const bar = this.z['bar' + this.slot(p)];
      bar.className = 'pbar' + (g.cur === p && g.turn > 0 ? ' cur' : '');
      const showHandHere = this.handP() !== p;
      const top = pl.discard.length ? g.inst[pl.discard[pl.discard.length - 1]].id : null;
      const emo = bar.querySelector('.emobub');
      G.fill(bar, 
        el('div.avatar', { style: { backgroundImage: `url(${G.artUrl(pl.avatar || 'h3_11')})`, width: '34px', height: '34px' } }),
        el('div.grow', { style: { minWidth: 0 } }, el('div.nm', pl.name), el('div.sub', t('d.hand', { n: pl.hand.length }))),
        showHandHere ? el('div.handcount', pl.hand.map((u) => { const b = G.ui.back(14); b.dataset.u = u; return b; })) : null,
        el('div.pile', { dataset: { pile: 'prize' + p }, title: t('d.souls') }, el('div.prz', pl.prizes.map(() => G.ui.back(16))), el('span', String(pl.prizes.length))),
        el('div.pile' + (pl.deck.length <= 5 ? '.low' : ''), { dataset: { pile: 'deck' + p }, title: t('d.deck') }, G.ui.back(24), String(pl.deck.length)),
        el('div.pile', { dataset: { pile: 'discard' + p }, title: t('d.discard') }, el('div.dthumb', { style: top ? { backgroundImage: `url(${G.artUrl(G.CARDS[top].art)})` } : null }), String(pl.discard.length)));
      if (emo) bar.appendChild(emo);
    }
    picks() { if (this.tmode) return new Set(this.tmode.acts.map((a) => a.target).filter(Boolean)); const a = this.askState; return a && a.req.from === 'board' ? new Set(a.req.options) : null; }
    enterTarget(u) {
      const acts = this.actsFor(u).filter((a) => a.target || a.type === 'bench'); if (!acts.length) return;
      this.tmode = { u, acts }; this.render(); if (this.tPrompt) this.tPrompt.remove();
      this.tPrompt = el('div.prompt', el('span', t('d.pickTarget', { c: G.cardName(this.g.inst[u].id) })), el('button.btn.small', { onclick: () => this.exitTarget() }, t('cancel')));
      this.root.appendChild(this.tPrompt);
    }
    exitTarget() { this.tmode = null; if (this.tPrompt) this.tPrompt.remove(); this.tPrompt = null; this.render(); }
    token(u, big) {
      const g = this.g; const I = g.inst[u]; const c = g.c(u); const max = g.maxHP(u); const left = Math.max(0, max - (I.dmg || 0)); const pct = 100 * left / max;
      const conds = Object.keys(I.conds || {}).filter((k) => I.conds[k]).map((k) => el('i', { style: { color: CC[k], borderColor: CC[k] } }, t('cs.' + k)));
      (I.effs || []).forEach((e) => { const k = { noRetreat: 'es.seal', noAtk: 'es.tired', guard: 'es.guard', atk: 'es.atk', force: 'es.force', aegis: 'es.aegis', ward: 'es.ward', feeble: 'es.feeble', expose: 'es.expose' }[e.k]; if (k) conds.push(el('i.e', t(k))); });
      const pk = this.picks();
      const isOh = c.ab && c.ab.k === 'overheat';
      const heat = isOh ? (I.heat || 0) : 0;
      const maxH = isOh ? (c.ab.max || 4) : 4;
      const heatEl = isOh ? heatClockEl(heat, maxH) : null;
      const n = el('div.tok' + (big ? '.big' : '') + (c.legend ? '.legend' : '') + (pk && pk.has(u) ? '.pick' : '') + (isOh && heat >= maxH - 1 ? '.overcrit' : ''), { dataset: { u }, style: { '--ac': G.AFF[c.aff].color }, title: G.L(c.name) },
        el('div.ti', el('div.art', { style: { backgroundImage: `url(${G.artUrl(c.art)})` } }), el('div.nm', G.L(c.name)),
          el('div.hp', el('i' + (pct < 25 ? '.low' : pct < 50 ? '.mid' : ''), { style: { width: pct + '%' } }), el('span', left + '/' + max)),
          el('div.ch', (I.att || []).map((x) => G.orb(g.c(x).aff)))),
        el('div.badges', el('div.col', { style: { gap: '2px' } }, I.relic ? el('div.rel', { style: { backgroundImage: `url(${G.artUrl(g.c(I.relic).art)})` }, title: G.L(g.c(I.relic).name) }) : null, c.stage ? el('span.stg', 'A') : null), el('div.conds', heatEl, conds)));
      return n;
    }
    renderBench(p) {
      const g = this.g; const z = this.z['bench' + this.slot(p)]; const pl = g.P[p];
      const kids = pl.bench.map((u) => this.token(u));
      const ba = this.tmode && p === g.cur && this.tmode.acts.find((a) => a.type === 'bench');
      for (let i = pl.bench.length; i < G.CFG.BENCH; i++) kids.push(ba ? el('div.slot.pick', { onclick: () => { this.exitTarget(); this.doAct(ba); } }, t('d.reserve')) : el('div.slot', t('d.reserve')));
      G.fill(z, ...kids);
    }
    renderRow(p) {
      const g = this.g; const pl = g.P[p]; const z = this.z['row' + this.slot(p)];
      const isMine = this.cfg.spectate || p === this.handP();
      const trapNode = el('div.ptrap' + (pl.trap ? '.hastrap' : '') + (isMine && pl.trap ? '.mine' : ''), {
        dataset: { trap: p },
        title: pl.trap ? (isMine ? G.cardName(g.inst[pl.trap].id) : t('d.trapSet')) : t('d.trap')
      }, pl.trap
        ? el('div.trapback', el('span.trapsig', '✦'), el('small', isMine ? t('d.trapSet') : '?'))
        : t('d.trap'));
      const contNodes = pl.conts.map((x) => el('div.cont', { dataset: { u: x.uid } }, G.ui.card(g.inst[x.uid].id, { mini: true, noW: true }), el('b', String(Math.max(1, Math.ceil((x.exp - g.turn + 1) / 2))))));
      const contWrap = contNodes.length ? el('div.contwrap' + (contNodes.length > 1 ? '.multi' : ''), contNodes) : null;
      const conts = el('div.side.trapside' + (contNodes.length ? '.hascont' : ''), contWrap, trapNode);
      const godCard = pl.god ? (() => { const c = G.ui.card(g.inst[pl.god].id, { mini: true, noW: true }); c.dataset.u = pl.god; return c; })() : t('d.dominion');
      const godAff = pl.god ? G.AFF[g.c(pl.god).aff] : null;
      const dom = el('div.dom.pdom' + (pl.god ? '.hasgod' : ''), { dataset: { god: p }, style: godAff ? { '--gc': godAff.color, '--gg': godAff.glow } : null }, godCard);
      const banList = pl.banished || [];
      const banBadge = banList.length
        ? el('button.ban-pill', {
            type: 'button',
            title: t('d.banished'),
            onclick: () => {
              const items = banList.map((b) => el('div.ban-item',
                { onclick: () => G.ui.zoom(g.inst[b.u].id) },
                el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(g.c(b.u).art)})` } }),
                el('div.grow', el('b', G.cardName(g.inst[b.u].id)), el('div', el('small.muted', t('d.banReturns', { n: Math.max(1, Math.ceil((b.returnTurn - g.turn) / 2)) }))))));
              G.ui.modal(el('div.list', items), { title: t('d.banished') + ' — ' + pl.name, narrow: true });
            }
          }, '◈ ' + banList.length)
        : null;
      G.fill(z, conts, pl.active ? this.token(pl.active, true) : el('div.aslot', el('small.muted', t('d.active'))), el('div.side.godside', dom, banBadge));
    }
    renderMid() {
      const g = this.g; const z = this.z;
      const pl = g.P[g.cur]; const f = pl.flags || {};
      const chip = (on, k) => el('span', { style: { color: on ? 'var(--bone2)' : 'var(--soul)', marginRight: '.4em' } }, (on ? '✓ ' : '○ ') + t(k));
      G.fill(z.info, el('b', g.turn ? t('d.turnN', { n: g.turn }) : t('d.setup')), g.turn ? el('span', g.P[g.cur].name) : null, (this.canAct() || (this.humans[g.cur] && g.cur === this.handP() && !this.cfg.spectate)) && g.turn ? el('div', chip(f.attached, 'd.fCharge'), chip(f.action, 'd.fAction'), chip(f.retreated, 'd.fRetreat')) : null);
      const btns = []; const tools = [];
      if (!this.cfg.spectate && this.humans[g.cur] && g.cur === this.handP() && g.turn > 0) btns.push(el('button.btn.primary.endbtn', { disabled: !this.canAct(), onclick: () => this.endTurn() }, t('d.end')));
      if (this.mp) tools.push(el('button.btn.icon.ghost', { 'aria-label': t('mp.emotes'), title: t('mp.emotes'), onclick: () => this.openEmotes() }, '💬'));
      tools.push(el('button.btn.icon.ghost.logbtn', { html: G.ICON.log, 'aria-label': t('log'), onclick: () => this.showLog() }));
      if (this.cfg.spectate && this.specbar) btns.push(this.specbar);
      if (!this.cfg.spectate) tools.push(el('button.btn.icon.ghost', { html: G.ICON.flag, 'aria-label': t('d.menu'), onclick: () => this.menu() }));
      G.fill(z.btns, ...btns); G.fill(z.tools, ...tools);
      document.body.classList.toggle('cur-wait', !this.cfg.spectate && !this.canAct() && !this.askState && !g.over);
      document.body.classList.toggle('cur-target', !!(this.askState && this.askState.req.from === 'board'));
    }
    renderHand() {
      const g = this.g; const p = this.handP(); const pl = g.P[p]; const z = this.z.hand;
      const face = this.cfg.spectate || this.humans[p];
      const can = this.canAct(); const playable = new Set(can ? g.legalActions(p).filter((a) => a.u && pl.hand.includes(a.u)).map((a) => a.u) : []);
      z.className = 'hand' + (can ? '' : ' locked');
      const old = new Map(); Array.from(z.children).forEach((c) => { if (c.dataset.u) old.set(c.dataset.u + (c.classList.contains('cback') ? 'b' : 'f'), c); });
      const fresh = []; const kids = pl.hand.map((u) => { const key = u + (face ? 'f' : 'b'); let n = old.get(key); if (n) old.delete(key); else { n = face ? G.ui.card(g.inst[u].id, { mini: true, noW: true }) : G.ui.back(); n.dataset.u = u; n.classList.add('fresh'); fresh.push(n); } n.classList.toggle('playable', playable.has(u)); n.classList.remove('lift'); return n; });
      old.forEach((n) => n.remove());
      kids.forEach((n, i) => { if (z.children[i] !== n) z.insertBefore(n, z.children[i] || null); });
      this.fanHand();
      if (fresh.length) { void z.offsetWidth; requestAnimationFrame(() => fresh.forEach((n) => n.classList.remove('fresh'))); }
    }
    // ---------- interação ----------
    bindHand() {
      const z = this.z.hand;
      z.addEventListener('pointerdown', (e) => {
        const cards = Array.from(z.querySelectorAll('[data-u]')).filter((c) => !c.classList.contains('cback')); if (!cards.length) return;
        e.preventDefault();
        const lefts = cards.map((c) => c.getBoundingClientRect().left);
        const at = (x) => { let k = 0; for (let q = 0; q < lefts.length; q++) if (x >= lefts[q]) k = q; return cards[k]; };
        const hit = e.target.closest('[data-u]'); let cur = hit && cards.includes(hit) ? hit : at(e.clientX); const sy = e.clientY; let drag = null; let last = 0;
        const lift = (c) => { cards.forEach((x) => x.classList.toggle('lift', x === c)); z.classList.add('scrubbing'); if (this.g.inst[c.dataset.u]) this.preview(this.g.inst[c.dataset.u].id); };
        lift(cur);
        const move = (ev) => {
          if (drag) { ev.preventDefault(); drag.el.style.left = ev.clientX + 'px'; drag.el.style.top = ev.clientY + 'px'; return; }
          if (ev.clientY - sy < -38 && this.canAct()) { cards.forEach((x) => x.classList.remove('lift')); z.classList.remove('scrubbing'); drag = this.startDrag(cur.dataset.u, cur, ev); return; }
          const c = at(ev.clientX); if (c && c !== cur) { cur = c; lift(cur); const now = performance.now(); if (now - last > 70) { G.audio.play('card'); last = now; } }
        };
        const end = (ev, cancel) => {
          window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cc);
          cards.forEach((x) => x.classList.remove('lift')); z.classList.remove('scrubbing');
          if (drag) this.endDrag(cur.dataset.u, ev, drag); else if (!cancel) this.openHand(cur.dataset.u);
        };
        const up = (ev) => end(ev, false); const cc = (ev) => end(ev, true);
        window.addEventListener('pointermove', move, { passive: false }); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', cc);
      });
    }
    actsFor(u) { const g = this.g; return g.legalActions(g.cur).filter((a) => a.u === u); }
    startDrag(u, card, ev) {
      const r = card.getBoundingClientRect(); const clone = card.cloneNode(true);
      clone.classList.remove('lift', 'fresh');
      clone.classList.add('dragging');
      clone.style.setProperty('--cw', r.width + 'px');
      clone.style.width = r.width + 'px'; clone.style.height = r.height + 'px';
      clone.style.margin = '0px'; clone.style.marginLeft = '0px'; clone.style.zIndex = '920';
      clone.style.left = ev.clientX + 'px'; clone.style.top = ev.clientY + 'px';
      document.body.appendChild(clone); card.style.opacity = 0.3;
      const acts = this.actsFor(u);
      acts.forEach((a) => {
        if (a.target) { const n = this.tokEl(a.target); if (n) n.classList.add('pick'); }
        if (a.type === 'bench') this.z['bench' + this.slot(this.g.cur)].classList.add('drop');
        if (['effect', 'action'].includes(a.type)) this.z.mid.classList.add('zoneglow');
        if (a.type === 'god') { const gd = this.godEl(this.g.cur); if (gd) gd.classList.add('zoneglow'); this.z.mid.classList.add('zoneglow'); }
        if (a.type === 'trap') { const tp = this.trapEl(this.g.cur); if (tp) tp.classList.add('zoneglow'); this.z.mid.classList.add('zoneglow'); }
      });
      G.audio.play('card');
      return { el: clone, acts, card };
    }
    endDrag(u, ev, drag) {
      drag.el.remove(); drag.card.style.opacity = '';
      G.$$('.pick', this.root).forEach((n) => n.classList.remove('pick')); G.$$('.drop', this.root).forEach((n) => n.classList.remove('drop')); G.$$('.zoneglow', this.root).forEach((n) => n.classList.remove('zoneglow'));
      const hit = document.elementFromPoint(ev.clientX, ev.clientY); if (!hit) return;
      const tk = hit.closest('.tok[data-u]'); const bench = hit.closest('[data-drop]'); const handR = this.z.hand.getBoundingClientRect();
      let a = null;
      if (tk) a = drag.acts.find((x) => x.target === tk.dataset.u);
      if (!a && bench) a = drag.acts.find((x) => x.type === 'bench');
      if (!a && ev.clientY < handR.top - 10) a = drag.acts.find((x) => ['effect', 'action', 'god', 'trap', 'bench'].includes(x.type));
      if (a) this.doAct(a); else this.render();
    }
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
    openHand(u) {
      const g = this.g; if (!g.inst[u]) return; const id = g.inst[u].id; const w = Math.min(innerWidth * 0.62, 250);
      const acts = this.canAct() ? this.actsFor(u) : []; let sh;
      const pos = (x) => (g.P[g.cur].active === x ? t('d.active') : t('d.reserve'));
      const box = el('div.acts');
      acts.forEach((a) => {
        let lb; switch (a.type) {
          case 'bench': lb = t('act.bench'); break; case 'ascend': lb = t('act.ascend', { n: G.cardName(g.inst[a.target].id) }); break;
          case 'attach': lb = t('act.attach', { n: G.cardName(g.inst[a.target].id), p: pos(a.target) }); break; case 'relic': lb = t('act.relic', { n: G.cardName(g.inst[a.target].id), p: pos(a.target) }); break;
          case 'trap': lb = t('act.trap'); break;
          case 'unique': lb = t('act.unique'); break;
          default: lb = t('act.play');
        }
        box.appendChild(el('button.btn.primary', { onclick: () => { sh.close(); this.doAct(a); } }, lb));
      });
      if (!acts.length && this.humans[g.inst[u].owner] && !this.cfg.spectate) { const w2 = this.whyNot(u); if (w2) box.appendChild(el('div.why', w2)); }
      if (acts.some((a) => a.target || a.type === 'bench')) box.appendChild(el('button.btn', { onclick: () => { sh.close(); this.enterTarget(u); } }, t('d.pickOnBoard')));
      if (acts.length) box.appendChild(el('small.muted', t('d.dragHint')));
      box.appendChild(el('button.btn.small', { onclick: () => G.ui.zoom(id, null, { textMode: true }) }, 'A+ ' + t('zoom.textBtn')));
      box.appendChild(el('button.btn.ghost', { onclick: () => sh.close() }, t('close')));
      sh = G.ui.sheet([G.ui.card(id, { w }), box]);
    }
    onTok(u) {
      const g = this.g; const a = this.askState;
      if (this.tmode) { const ac = this.tmode.acts.find((x) => x.target === u); if (ac) { G.click(); this.exitTarget(); this.doAct(ac); } else G.audio.play('error'); return; }
      if (a && a.req.from === 'board') { if (a.req.options.includes(u)) { G.click(); a.finish([u]); } else G.audio.play('error'); return; }
      const I = g.inst[u]; const c = g.c(u); const p = I.owner; const w = Math.min(innerWidth * 0.6, 250); let sh;
      const info = el('div.info',
        el('div', el('b', t('hp') + ': '), (g.maxHP(u) - (I.dmg || 0)) + '/' + g.maxHP(u)),
        (c.ab && c.ab.k === 'overheat') ? el('div.row', { style: { gap: '6px', alignItems: 'center' } }, el('b', t('d.heatLabel') + ': '), heatClockEl(I.heat || 0, c.ab.max || 4, '.inline'), el('span.heat-pill' + ((I.heat || 0) >= (c.ab.max || 4) - 1 ? '.crit' : (I.heat || 0) > 0 ? '.hot' : ''), (I.heat || 0) + '/' + (c.ab.max || 4))) : null,
        (I.att || []).length ? el('div', el('b', t('d.charges') + ': '), (I.att || []).map((x) => G.orb(g.c(x).aff))) : null,
        I.relic ? el('div', el('b', t('kindRelic') + ': '), el('a', { href: '#', onclick: (e) => { e.preventDefault(); G.ui.zoom(g.inst[I.relic].id); } }, G.cardName(g.inst[I.relic].id))) : null,
        Object.keys(I.conds || {}).filter((k) => I.conds[k]).length ? el('div', el('b', t('d.conds') + ': '), Object.keys(I.conds).filter((k) => I.conds[k]).map((k) => G.L(G.COND[k])).join(', ')) : null,
        (I.under || []).length ? el('div', el('b', t('d.under') + ': '), I.under.map((x) => G.cardName(g.inst[x].id)).join(', ')) : null);
      const box = el('div.acts', info);
      if (this.canAct() && p === g.cur) {
        if (g.P[p].active === u) {
          c.attacks.forEach((atk, i) => {
            const blk = g.attackBlocked(p, i); const isCool = atk.dmg === 0 && atk.fx.some((f) => f.t === 'coolDown');
            const pv = (blk || isCool) ? null : g.previewAttack(u, i);
            const cls = blk ? '' : (isCool ? '.gilded' : '.primary');
            const rightTxt = isCool ? ('❄️ 0/' + ((c.ab && c.ab.max) || 4)) : (pv ? '≈ ' + pv.dmg + (pv.weak ? ' (+30)' : '') : '');
            box.appendChild(el('button.btn' + cls, { disabled: !!blk, onclick: () => { sh.close(); this.doAct({ type: 'attack', i }); } }, el('span.row', { style: { gap: '.35em' } }, G.costEl(g.attackCost(u, atk)), G.L(atk.name)), el('span', rightTxt)));
            if (blk) box.appendChild(el('div.why', t('why.atk.' + blk)));
          });
          const rb = g.retreatBlocked(p);
          if (!rb) g.P[p].bench.forEach((b) => box.appendChild(el('button.btn', { onclick: () => { sh.close(); this.doAct({ type: 'retreat', target: b }); } }, t('act.retreat', { n: G.cardName(g.inst[b].id) }), g.retreatCost(u) ? G.costEl(Array(g.retreatCost(u)).fill('neu')) : el('small', t('free')))));
          else if (rb !== 'nobench') box.appendChild(el('div.why', t('why.ret.' + rb, { n: g.retreatCost(u) })));
        }
        g.abilitySource(u).forEach((s) => { const ok = g.canAbility(p, u, s.src); box.appendChild(el('button.btn' + (ok ? '.gilded' : ''), { disabled: !ok, onclick: () => { sh.close(); this.doAct({ type: 'ability', u, src: s.src }); } }, t('gift') + ': ' + G.L(s.a.name))); });
      }
      box.appendChild(el('button.btn.small', { onclick: () => G.ui.zoom(I.id, null, { textMode: true }) }, 'A+ ' + t('zoom.textBtn')));
      box.appendChild(el('button.btn.ghost', { onclick: () => sh.close() }, t('close')));
      sh = G.ui.sheet([G.ui.card(I.id, { w, hpBonus: g.maxHP(u) - c.hp }), box]);
    }
    showDiscard(p) {
      const g = this.g; const ids = g.P[p].discard.slice().reverse();
      G.ui.modal(ids.length ? el('div.grid', { style: { '--gw': '112px' } }, ids.map((u) => { const n = G.ui.card(g.inst[u].id, { w: 110, grid: true }); n.addEventListener('click', () => G.ui.zoom(g.inst[u].id)); return n; })) : el('p.muted', t('d.emptyDiscard')), { title: t('d.discardOf', { n: g.P[p].name }) });
    }
    showLog() { const items = this.g.log.map((e) => ({ e, s: G.logText(e, this.g) })).filter((x) => x.s).slice(-120).reverse(); G.ui.modal(el('div.log', items.map((x) => el('div.le.' + (x.e.a.p != null ? 'p' + x.e.a.p : 'sys'), x.s))), { title: t('log') }); }
    menu() {
      let m; const g = this.g;
      m = G.ui.modal(el('div.col', el('button.btn', { onclick: () => { m.close(); G.ui.modal(el('div.prose', G.TUT_QUICK ? G.L(G.TUT_QUICK).map((s) => el('p', { html: s })) : null), { title: t('d.quick') }); } }, t('d.quick')),
        G.fullscreen && G.fullscreen.supported() ? el('button.btn', { onclick: () => { m.close(); G.fullscreen.toggle(); } }, t(G.fullscreen.is() ? 'set.fullscreenExit' : 'set.fullscreenEnter')) : null,
        this.mentorAllowed
          ? el('button.btn', { onclick: () => { this.mentorOn = !this.mentorOn; m.close(); if (!this.mentorOn && this.mentorEl) { this.mentorEl.remove(); this.mentorEl = null; } this.refreshMentor(); } }, this.mentorOn ? t('d.mentorOff') : t('d.mentorOn'))
          : el('button.btn', { disabled: true, title: t('d.mentorBlocked') }, t('d.mentorBlocked')),
        el('button.btn.primary', { onclick: async () => { m.close(); if (await G.ui.confirm(t('d.concedeQ'), t('d.concede'))) { if (this.mp) this.mp.sendConcede(); g.concede(this.hotseat ? g.cur : this.localP); } } }, t('d.concede'))), { title: t('d.menu'), narrow: true });
    }
    analyze() {
      const g = this.g; const was = this.paused; this.paused = true;
      const sec = (title, list) => el('div', el('h3', title + ' (' + list.length + ')'), el('div.grid', { style: { '--gw': '96px' } }, list.map((u) => { const n = G.ui.card(g.inst[u].id, { w: 92, grid: true }); n.addEventListener('click', () => G.ui.zoom(g.inst[u].id)); return n; })));
      const pane = (p) => { const pl = g.P[p]; const deck = pl.deck.slice().sort((a, b) => G.CARD_ORDER.indexOf(g.inst[a].id) - G.CARD_ORDER.indexOf(g.inst[b].id)); return el('div.col', el('h2', pl.name), el('small.muted', t('spec.skill', { n: Math.round(100 * (this.cfg.players[p].skill || 0)) })), sec(t('d.handT'), pl.hand), sec(t('d.souls'), pl.prizes), sec(t('d.deck'), deck), sec(t('d.discard'), pl.discard)); };
      G.ui.modal(el('div.col', pane(0), pane(1)), { title: t('spec.analyze'), onClose: () => { this.paused = was; if (!was) { const u = this._unp; this._unp = []; u.forEach((r) => r()); } } });
    }
    // ---------- perguntas ao humano ----------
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
      const w = Math.min(118, innerWidth / 3.6);
      const grid = el('div.grid', { style: { '--gw': (w + 6) + 'px' } }, pool.map((u) => {
        const opt = req.options.includes(u); const cell = el('div.cell' + (opt ? '' : '.dim'), G.ui.card(g.inst[u].id, { w, grid: true }));
        let tm = null, held = false, sx = 0, sy = 0;
        const clr = () => { if (tm) { clearTimeout(tm); tm = null; } };
        cell.addEventListener('pointerdown', (ev) => { held = false; sx = ev.clientX; sy = ev.clientY; clr(); tm = setTimeout(() => { tm = null; held = true; G.ui.zoom(g.inst[u].id); }, 480); });
        cell.addEventListener('pointermove', (ev) => { if (tm && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 10) clr(); });
        cell.addEventListener('pointercancel', clr);
        cell.addEventListener('pointerleave', clr);
        cell.addEventListener('click', () => {
          clr();
          if (held) { held = false; return; }
          if (!opt || max === 0) return;
          if (sel.has(u)) sel.delete(u);
          else { if (max === 1) { sel.clear(); G.$$('.cell.on', grid).forEach((x) => x.classList.remove('on')); } if (sel.size < max) sel.add(u); }
          cell.classList.toggle('on', sel.has(u)); G.audio.play('card'); upd();
        });
        cell.addEventListener('contextmenu', (e) => { e.preventDefault(); clr(); G.ui.zoom(g.inst[u].id); });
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
    // ---------- Mentor ----------
    setMentor(html, ids) {
      G.$$('.hint', this.root).forEach((n) => n.classList.remove('hint'));
      if (!this.mentorAllowed || !this.mentorOn) return;
      if (!this.mentorEl) { this.mentorEl = el('div.mentor', el('div.ic'), el('div.tx')); this.mentorEl.addEventListener('click', () => this.mentorEl.classList.toggle('min')); this.root.appendChild(this.mentorEl); }
      this.mentorEl.querySelector('.tx').innerHTML = '<b>' + t('m.name') + '</b> ' + html;
      (ids || []).forEach((u) => { const n = this.root.querySelector(`[data-u="${u}"]`); if (n) n.classList.add('hint'); });
    }
    refreshMentor() {
      if (!this.mentorAllowed || !this.mentorOn) return; const g = this.g;
      if (!this.canAct()) { if (!this.askState) this.setMentor(g.cur === 0 ? t('m.watch') : t('m.wait'), []); return; }
      const s = G.AIH.suggest(g, 0); this.setMentor(this.mentorText(s), [s.a.u, s.a.target].filter(Boolean));
    }
    mentorText(s) {
      const g = this.g; const a = s.a; const p = 0; const n = (u) => G.cardName(g.inst[u].id); let txt = '';
      const first = g.first === 0 && g.turn === 1 ? t('m.firstTurn') + ' ' : '';
      switch (a.type) {
        case 'bench': txt = t('m.bench', { c: n(a.u) }); break;
        case 'ascend': txt = t('m.ascend', { b: n(a.target), c: n(a.u) }); break;
        case 'attach': {
          const aff = g.c(a.u).aff; const before = G.AIH.need(g, a.target), after = G.AIH.need(g, a.target, [aff]);
          txt = after === 0 && before > 0 ? t('m.attachNow', { ch: n(a.u), c: n(a.target) }) : t('m.attach', { ch: n(a.u), c: n(a.target), k: after }); break;
        }
        case 'relic': txt = t('m.relic', { r: n(a.u), c: n(a.target) }); break;
        case 'effect': txt = t('m.effect', { c: n(a.u), d: G.effectText(g.c(a.u), G.lang) }); break;
        case 'action': txt = t('m.action', { c: n(a.u), d: G.actionText(g.c(a.u), G.lang) }); break;
        case 'god': txt = t('m.god', { c: n(a.u), a: G.L(G.AFF[g.c(a.u).aff]) }); break;
        case 'trap': txt = t('m.trap', { c: n(a.u) }); break;
        case 'unique': txt = t('m.unique', { c: n(a.u) }); break;
        case 'ability': txt = t('m.ability', { c: n(a.u) }); break;
        case 'retreat': txt = t('m.retreat', { c: n(g.P[p].active), b: n(a.target) }); break;
        case 'attack': {
          if (G.HandCursor && d.p === this.localP) G.HandCursor.triggerAttack(900);
          const act = g.P[p].active; const atk = g.c(act).attacks[a.i]; const info = s.info || G.AIH.attackScore(g, p, a.i);
          const pv = g.previewAttack(act, a.i);
          txt = (info.ko ? t('m.attackKO', { a: G.L(atk.name), d: info.dmg, c: n(info.target), k: G.AIH.prizesFor(g, info.target) }) : t('m.attack', { a: G.L(atk.name), d: info.dmg, c: info.target ? n(info.target) : '' })) + (pv.weak ? ' ' + t('m.weak') : '');
          return first + txt;
        }
        default: txt = t('m.end');
      }
      return first + txt;
    }
    mentorAsk(req) {
      if (!this.mentorAllowed || !this.mentorOn || req.p !== 0) return;
      try { const pick = new G.AI(1).choose(this.g, req); this.setMentor(pick.length ? t('m.ask', { c: pick.map((u) => G.cardName(this.g.inst[u].id)).join(', ') }) : t('m.askSkip'), pick); } catch (e) { }
    }
    // ---------- eventos do motor ----------
    onLog(e) {
      const s = G.logText(e, this.g); if (!s) return;
      this.logEl.appendChild(el('div.le.' + (e.k === 'rune' ? 'rune' : (e.a.p != null ? 'p' + e.a.p : 'sys')), s)); this.logEl.scrollTop = 1e6;
    }
    center(n) { const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
    floatAt(n, text, cls, dy, pt) {
      if (!n && !pt) return; const [x, y] = pt || this.center(n); const rr = this.rootRect();
      const f = el('div.floatnum.' + cls, { style: { left: (x - rr.left) + 'px', top: (y - rr.top + (dy || 0)) + 'px', animationDuration: this.dur(1050) + 'ms' } }, text);
      this.root.appendChild(f); setTimeout(() => f.remove(), this.dur(1100));
    }
    hitShake(n) {
      if (!n) return;
      n.animate([
        { transform: 'translate3d(0,0,0)' },
        { transform: 'translate3d(-5px,2px,0) rotate(-2deg)', offset: 0.2 },
        { transform: 'translate3d(5px,-2px,0) rotate(2deg)', offset: 0.4 },
        { transform: 'translate3d(-3px,1px,0)', offset: 0.65 },
        { transform: 'translate3d(3px,0,0)', offset: 0.85 },
        { transform: 'translate3d(0,0,0)' }
      ], { duration: this.dur(320), easing: 'ease-out' });
    }
    // Animação de energização NA BORDA da carta em 3 atos claros (Começo -> Meio -> Fim, ~760ms, sem símbolo central!):
    // Ato 1 (0-180ms): ignição no ponto de entrada + recuo tátil da carta
    // Ato 2 (120-540ms): dois fluxos elementais opostos percorrem dinamicamente toda a moldura
    // Ato 3 (480-760ms): convergência no extremo oposto + selamento/absorção na borda
    energize(n, aff, pt) {
      if (!n) return;
      aff = aff || 'neu';
      const r = n.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const A = G.AFF[aff] || G.AFF.neu;
      const d = this.dur(760);
      // Cada tipo tem ponto de ignição (ix,iy), ponto de convergência (ex,ey) e 2 trilhas abertas que viajam de verdade
      const BORDER_SVGS = {
        // Ígnea: nasce na base (50,132), sobe lambendo os dois flancos em labaredas e fecha no topo (50,5)
        ign: '<svg viewBox="0 0 100 136" preserveAspectRatio="none">'
          + '<rect class="fb-rim" x="5" y="5" width="90" height="126" rx="7"/>'
          + '<circle class="fb-ignit" cx="50" cy="131" r="11"/>'
          + '<path class="fb-stream s1" pathLength="100" d="M50 131 L18 131 Q4 126 7 110 L3 92 Q11 76 5 58 L9 38 Q3 18 14 7 L50 5"/>'
          + '<path class="fb-stream s2" pathLength="100" d="M50 131 L82 131 Q96 126 93 110 L97 92 Q89 76 95 58 L91 38 Q97 18 86 7 L50 5"/>'
          + '<path class="fb-core s1" pathLength="100" d="M50 131 L18 131 Q4 126 7 110 L3 92 Q11 76 5 58 L9 38 Q3 18 14 7 L50 5"/>'
          + '<path class="fb-core s2" pathLength="100" d="M50 131 L82 131 Q96 126 93 110 L97 92 Q89 76 95 58 L91 38 Q97 18 86 7 L50 5"/>'
          + '<circle class="fb-seal" cx="50" cy="5" r="13"/>'
          + '</svg>',
        // Energética: raios zig-zag disparam do canto superior esquerdo (8,8), correm em alta voltagem pelos 4 lados e fecham no canto oposto (92,128)
        ene: '<svg viewBox="0 0 100 136" preserveAspectRatio="none">'
          + '<rect class="fb-rim" x="5" y="5" width="90" height="126" rx="7"/>'
          + '<circle class="fb-ignit" cx="9" cy="9" r="11"/>'
          + '<path class="fb-stream s1" pathLength="100" d="M9 9 L28 3 L44 10 L66 3 L88 8 L96 28 L89 48 L97 72 L90 96 L95 118 L91 128"/>'
          + '<path class="fb-stream s2" pathLength="100" d="M9 9 L3 30 L11 54 L4 78 L11 102 L6 124 L28 133 L52 126 L74 133 L91 128"/>'
          + '<path class="fb-core s1" pathLength="100" d="M9 9 L28 3 L44 10 L66 3 L88 8 L96 28 L89 48 L97 72 L90 96 L95 118 L91 128"/>'
          + '<path class="fb-core s2" pathLength="100" d="M9 9 L3 30 L11 54 L4 78 L11 102 L6 124 L28 133 L52 126 L74 133 L91 128"/>'
          + '<circle class="fb-seal" cx="91" cy="128" r="14"/>'
          + '</svg>',
        // Oculta: tentáculos sombrios nascem na base (50,131), serpenteiam pelos flancos e se fecham em eclipse no topo (50,6)
        occ: '<svg viewBox="0 0 100 136" preserveAspectRatio="none">'
          + '<rect class="fb-rim" x="5" y="5" width="90" height="126" rx="7"/>'
          + '<circle class="fb-ignit" cx="50" cy="131" r="11"/>'
          + '<path class="fb-stream s1" pathLength="100" d="M50 131 Q20 135 8 122 Q1 100 10 78 Q1 54 10 32 Q4 10 24 6 L50 6"/>'
          + '<path class="fb-stream s2" pathLength="100" d="M50 131 Q80 135 92 122 Q99 100 90 78 Q99 54 90 32 Q96 10 76 6 L50 6"/>'
          + '<path class="fb-core s1" pathLength="100" d="M50 131 Q20 135 8 122 Q1 100 10 78 Q1 54 10 32 Q4 10 24 6 L50 6"/>'
          + '<path class="fb-core s2" pathLength="100" d="M50 131 Q80 135 92 122 Q99 100 90 78 Q99 54 90 32 Q96 10 76 6 L50 6"/>'
          + '<circle class="fb-seal" cx="50" cy="6" r="13"/>'
          + '</svg>',
        // Sagrada: desce do topo da catedral (50,5) em dois feixes de ouro envelhecido pelas laterais e sela na base (50,131)
        sac: '<svg viewBox="0 0 100 136" preserveAspectRatio="none">'
          + '<rect class="fb-rim" x="5" y="5" width="90" height="126" rx="7"/>'
          + '<circle class="fb-ignit" cx="50" cy="5" r="11"/>'
          + '<path class="fb-stream s1" pathLength="100" d="M50 5 L12 5 Q6 5 6 12 L6 124 Q6 131 12 131 L50 131"/>'
          + '<path class="fb-stream s2" pathLength="100" d="M50 5 L88 5 Q94 5 94 12 L94 124 Q94 131 88 131 L50 131"/>'
          + '<path class="fb-core s1" pathLength="100" d="M50 5 L12 5 Q6 5 6 12 L6 124 Q6 131 12 131 L50 131"/>'
          + '<path class="fb-core s2" pathLength="100" d="M50 5 L88 5 Q94 5 94 12 L94 124 Q94 131 88 131 L50 131"/>'
          + '<circle class="fb-seal" cx="50" cy="131" r="13"/>'
          + '</svg>',
        // Primal: raízes e espinhos irrompem da base (50,131), enroscam pelos lados e travam no topo (50,5)
        pri: '<svg viewBox="0 0 100 136" preserveAspectRatio="none">'
          + '<rect class="fb-rim" x="5" y="5" width="90" height="126" rx="7"/>'
          + '<circle class="fb-ignit" cx="50" cy="131" r="11"/>'
          + '<path class="fb-stream s1" pathLength="100" d="M50 131 L14 130 C3 114 13 96 5 76 C13 56 3 34 10 12 L50 5"/>'
          + '<path class="fb-stream s2" pathLength="100" d="M50 131 L86 130 C97 114 87 96 95 76 C87 56 97 34 90 12 L50 5"/>'
          + '<path class="fb-core s1" pathLength="100" d="M50 131 L14 130 C3 114 13 96 5 76 C13 56 3 34 10 12 L50 5"/>'
          + '<path class="fb-core s2" pathLength="100" d="M50 131 L86 130 C97 114 87 96 95 76 C87 56 97 34 90 12 L50 5"/>'
          + '<circle class="fb-seal" cx="50" cy="5" r="13"/>'
          + '</svg>',
        // Neutra: pulso de aço forjado parte do flanco esquerdo (6,68), corta as bordas superior/inferior e trava no flanco direito (94,68)
        neu: '<svg viewBox="0 0 100 136" preserveAspectRatio="none">'
          + '<rect class="fb-rim" x="5" y="5" width="90" height="126" rx="7"/>'
          + '<circle class="fb-ignit" cx="6" cy="68" r="10"/>'
          + '<path class="fb-stream s1" pathLength="100" d="M6 68 L6 12 Q6 6 12 6 L88 6 Q94 6 94 12 L94 68"/>'
          + '<path class="fb-stream s2" pathLength="100" d="M6 68 L6 124 Q6 130 12 130 L88 130 Q94 130 94 124 L94 68"/>'
          + '<path class="fb-core s1" pathLength="100" d="M6 68 L6 12 Q6 6 12 6 L88 6 Q94 6 94 12 L94 68"/>'
          + '<path class="fb-core s2" pathLength="100" d="M6 68 L6 124 Q6 130 12 130 L88 130 Q94 130 94 124 L94 68"/>'
          + '<circle class="fb-seal" cx="94" cy="68" r="12"/>'
          + '</svg>'
      };
      const fx = el('div.fxborder.fb-' + aff, {
        style: {
          '--ec': A.color,
          '--eg': A.glow,
          '--fd': d + 'ms'
        },
        html: BORDER_SVGS[aff] || BORDER_SVGS.neu
      });
      n.appendChild(fx);
      setTimeout(() => fx.remove(), d + 110);
      // Carta responde aos 3 atos usando apenas GPU transform (sem repintar box-shadow por frame no Android!)
      n.animate([
        { transform: 'scale3d(1,1,1)' },
        { transform: 'scale3d(.95,.95,1)', offset: 0.14 },
        { transform: 'scale3d(1.06,1.06,1)', offset: 0.68 },
        { transform: 'scale3d(1,1,1)' }
      ], { duration: d, easing: 'cubic-bezier(.22,.82,.32,1)' });
      G.fx.energize(x, y, aff, r, d);
      this.groundPulse(x, y, A.color, 210, d);
    }
    async banner(title, sub, ms) { const b = el('div.banner', { style: { animationDuration: this.dur(ms || 1100) + 'ms' } }, el('h2', title), sub ? el('small', sub) : null); this.root.appendChild(b); await this.wait(ms || 1100); b.remove(); }
    async showcase(u, ms) { const id = this.g.inst[u].id; const s = el('div.showcase', G.ui.card(id, { w: Math.min(innerWidth * 0.58, 240) })); this.root.appendChild(s); G.audio.play('card'); await this.wait(ms); s.remove(); }
    async coin(d) {
      const coinLbl = (d.label === 'first' && this.localP === 1) ? t('coin.firstMoon') : t('coin.' + d.label);
      const lbl = el('div.lbl', coinLbl);
      const spin = el('div.spin', el('div.f.sun', { style: { backgroundImage: `url(${G.uiUrl('coin_sun')})` } }), el('div.f.moon', { style: { backgroundImage: `url(${G.uiUrl('coin_moon')})` } }));
      const toss = el('div.toss', spin); const sh = el('div.shadow');
      const c = el('div.coin3d', sh, toss, lbl); this.root.appendChild(c);
      const D = this.dur(1200); G.audio.play('whoosh'); G.audio.play('coin');
      spin.animate([{ transform: 'rotateX(0deg)' }, { transform: `rotateX(${d.heads ? 2160 : 2340}deg)` }], { duration: D * 0.82, easing: 'cubic-bezier(.12,.6,.25,1)', fill: 'forwards' });
      toss.animate([{ transform: 'translateY(60px) scale(.5)', filter: 'blur(0)' }, { transform: 'translateY(-180px) scale(1.18)', filter: 'blur(1.2px)', offset: 0.42 }, { transform: 'translateY(0) scale(1)', filter: 'blur(0)', offset: 0.82 }, { transform: 'translateY(-16px) scale(1.03)', offset: 0.9 }, { transform: 'translateY(0) scale(1)' }], { duration: D, easing: 'ease-in-out', fill: 'forwards' });
      sh.animate([{ transform: 'scale(1)', opacity: 0.7 }, { transform: 'scale(.3)', opacity: 0.2, offset: 0.42 }, { transform: 'scale(1)', opacity: 0.75, offset: 0.82 }, { transform: 'scale(1)', opacity: 0.75 }], { duration: D, fill: 'forwards' });
      await this.wait(1200 * 0.82);
      const r = toss.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      G.audio.play('hit'); G.fx.ring(cx, cy, [d.heads ? '#ffd27a' : '#dfe6ff']); G.fx.sparks(cx, cy, d.heads ? ['#ffd27a', '#fff'] : ['#cfd8ff', '#fff']); this.shake(4);
      await this.wait(1200 * 0.18);
      lbl.textContent = coinLbl + ' — ' + (d.heads ? t('sun') : t('moon')); lbl.classList.add('on'); G.audio.play(d.heads ? 'charge' : 'cond');
      await this.wait(700); c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: this.dur(260), fill: 'forwards' }); await this.wait(260); c.remove();
    }
    fanHand() {
      const z = this.z.hand; const cs = Array.from(z.children); if (!cs.length) return;
      const w = cs[0].offsetWidth || 80; const n = cs.length; const narrow = innerWidth < 640;
      const avail = z.clientWidth - 18 - (n > 6 ? w * (narrow ? 0.45 : 0.3) : 0); if (avail <= 0) { requestAnimationFrame(() => this.fanHand()); return; }
      const ml = n > 1 && n * w > avail ? Math.max(-w * 0.86, (avail - w) / (n - 1) - w) : -Math.round(w * 0.04);
      const maxRot = n > 1 ? Math.min(narrow ? 7 : 11, 2 + n * 0.6) : 0; const curve = w * 0.1;
      cs.forEach((c, k) => { const tt = n > 1 ? (k - (n - 1) / 2) / ((n - 1) / 2) : 0; c.style.marginLeft = k ? ml + 'px' : '0px'; c.style.zIndex = k + 1; c.style.setProperty('--rot', (tt * maxRot).toFixed(2) + 'deg'); c.style.setProperty('--ty', (tt * tt * curve).toFixed(1) + 'px'); });
    }
    async projectile(a, b, color) {
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(), rr = this.root.getBoundingClientRect();
      const p = el('div.proj', { style: { '--pc': color, left: (ra.left + ra.width / 2 - rr.left) + 'px', top: (ra.top + ra.height / 2 - rr.top) + 'px' } });
      this.root.appendChild(p); const dx = rb.left - ra.left + (rb.width - ra.width) / 2, dy = rb.top - ra.top + (rb.height - ra.height) / 2; const D = this.dur(360);
      G.audio.play('whoosh');
      p.animate([{ transform: 'translate(0,0) scale(.6)' }, { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 50}px) scale(1.25)` }, { transform: `translate(${dx}px,${dy}px) scale(.9)` }], { duration: D, easing: 'ease-in' });
      for (let k = 1; k <= 7; k++) setTimeout(() => { const q = p.getBoundingClientRect(); if (q.width) G.fx.burst(q.left + q.width / 2, q.top + q.height / 2, { n: 4, color: [color, '#fff'], spd: 0.6, grav: 0, size: 2, life: 18 }); }, D * k / 8);
      await this.wait(360); p.remove();
    }
    decal(n, kind, rect) {
      if (!n || G.gfxLevel() <= 0 || (G.goreOn && !G.goreOn())) return;
      const r = rect || n.getBoundingClientRect(), rr = this.rootRect();
      const pal = (G.BLOOD_PAL && G.BLOOD_PAL[kind || 'red']) || { p: ['#9e1020', '#c8202f', '#5c0710'], decal: ['rgba(138,8,18,.92)', 'rgba(84,4,10,.62)'] };
      const c1 = (pal.decal && pal.decal[0]) || pal.p[0];
      const c2 = (pal.decal && pal.decal[1]) || pal.p[1];
      const c3 = pal.p[2] || pal.p[0];
      const seed = ((Date.now() ^ Math.round(r.left * 37) ^ Math.round(r.top * 97)) >>> 0) || 4242;
      const d = el('div.decal.b-' + (kind || 'red'), {
        style: { left: (r.left - rr.left) + 'px', top: (r.top - rr.top) + 'px', width: r.width + 'px', height: r.height + 'px' },
        html: this.splatterSvg(c1, c2, c3, G.gfxLevel() >= 2, seed)
      });
      this.root.appendChild(d); setTimeout(() => d.remove(), 2200);
    }
    shake(px) { this.board.animate([0, 1, 2, 3, 4, 5].map((k) => ({ transform: k === 5 ? 'translate3d(0,0,0)' : `translate3d(${((Math.random() * 2 - 1) * px).toFixed(1)}px,${((Math.random() * 2 - 1) * px).toFixed(1)}px,0)` })), { duration: this.dur(280), easing: 'linear' }); }
    mcircleXY(x, y, color) {
      const rr = this.rootRect();
      const c = el('div.mcircle', { style: { left: (x - rr.left) + 'px', top: (y - rr.top) + 'px', color, animationDuration: this.dur(960) + 'ms' }, html: MCSVG });
      this.root.appendChild(c); setTimeout(() => c.remove(), this.dur(1020)); G.fx.spiral(x, y, [color, '#fff']);
    }
    mcircle(n, color) { if (!n) return; const [x, y] = this.center(n); this.mcircleXY(x, y, color); }
    async outro(r) {
      const win = this.cfg.spectate ? null : (r.winner === this.localP ? true : r.winner === 1 - this.localP ? false : null);
      document.body.classList.remove('cur-wait', 'cur-target', 'cur-hold', 'cur-attack');
      this.root.classList.add('ending');
      const title = this.cfg.spectate ? (r.winner != null ? t('log.win', { name: this.g.P[r.winner].name }) : t('res.draw')) : (win === true ? t('res.win') : win === false ? t('res.lose') : t('res.draw'));
      this.root.appendChild(el('div.endban', el('h1.' + (win === false ? 'lose' : 'win'), title), el('small', t('reason' + (win === true ? 'W.' : win === false ? 'L.' : '.') + (r.reason || 'prizes')))));
      G.audio.music(null); G.audio.play(win === false ? 'defeat' : 'victory');
      if (win !== false) setTimeout(() => G.fx.soul(innerWidth / 2, innerHeight * 0.45, ['#fff1b0', '#f2d68d', '#ff9a4d']), 250);
      await G.sleep(2300);
    }
    slash(n, color) {
      const [x, y] = this.center(n); const rr = this.root.getBoundingClientRect();
      const s = el('div.slash', { style: { left: (x - rr.left) + 'px', top: (y - rr.top) + 'px' }, html: `<svg viewBox="0 0 100 100" width="180" height="180"><path d="M8 88 L92 12" stroke="${color}" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M18 94 L96 26" stroke="#fff" stroke-width="2.5" stroke-linecap="round" fill="none"/></svg>` });
      this.root.appendChild(s); setTimeout(() => s.remove(), this.dur(450));
    }
    async godWave(p, u, opts) {
      opts = opts || {};
      const g = this.g; const pl = g.P[p]; const sl = this.slot(p);
      const godCard = u && g.inst[u] ? g.c(u) : (pl.god ? g.c(pl.god) : null);
      const aff = godCard && G.AFF[godCard.aff] ? G.AFF[godCard.aff] : { color: '#e8c25a', glow: '#fff1b0' };
      const dz = this.godEl(p);
      if (dz) {
        dz.style.setProperty('--gc', aff.color); dz.style.setProperty('--gg', aff.glow);
        dz.classList.remove('god-pulse'); void dz.offsetWidth; dz.classList.add('god-pulse');
        const [gx, gy] = this.center(dz);
        G.fx.ring(gx, gy, [aff.glow, aff.color]);
        G.fx.burst(gx, gy, { n: 16, color: [aff.glow, aff.color, '#fff'], spd: 2.2, grav: -0.02, size: 2.2, life: 32 });
      }
      // Onda luminosa com bordas suaves (fade radial/linear) + reflexo de luz divina no chão da arena
      const zones = [this.z['row' + sl], this.z['bench' + sl], this.z['bar' + sl]];
      if (this.handP() === p && this.z.hand) zones.push(this.z.hand);
      const rects = zones.map((z) => z && z.getBoundingClientRect()).filter((r) => r && r.width > 0 && r.height > 0);
      if (rects.length) {
        const rr = this.root.getBoundingClientRect();
        const padX = 36, padY = 28;
        const left = Math.min(...rects.map((r) => r.left)) - rr.left - padX;
        const right = Math.max(...rects.map((r) => r.right)) - rr.left + padX;
        const top = Math.min(...rects.map((r) => r.top)) - rr.top - padY;
        const bottom = Math.max(...rects.map((r) => r.bottom)) - rr.top + padY;
        const w = right - left, h = bottom - top;
        const wave = el('div.godwave' + (sl === 1 ? '.top' : '.bot'), {
          style: {
            left: left + 'px', top: top + 'px', width: w + 'px', height: h + 'px',
            '--gc': aff.color, '--gg': aff.glow, animationDuration: this.dur(opts.passive ? 700 : 860) + 'ms'
          }
        });
        this.root.appendChild(wave);
        setTimeout(() => wave.remove(), this.dur(opts.passive ? 760 : 920));
        this.groundPulse(rr.left + left + w / 2, rr.top + top + h / 2, aff.color, Math.max(w, h) * 0.95, opts.passive ? 900 : 1400, 'divine');
      }
      // Pulso em cascata por todas as cartas do jogador (Ativo -> Reserva -> Deck -> Mão)
      const nodes = [];
      if (pl.active) { const n = this.tokEl(pl.active); if (n) nodes.push(n); }
      pl.bench.forEach((x) => { const n = this.tokEl(x); if (n) nodes.push(n); });
      const dk = this.pileEl(p, 'deck'); if (dk) nodes.push(dk);
      if (this.handP() === p && this.z.hand) Array.from(this.z.hand.children).forEach((c) => nodes.push(c));
      const stepMs = this.dur(opts.passive ? 45 : 55);
      nodes.forEach((n, idx) => {
        setTimeout(() => {
          if (!n.isConnected) return;
          n.style.setProperty('--gc', aff.color); n.style.setProperty('--gg', aff.glow);
          n.classList.remove('god-pulse'); void n.offsetWidth; n.classList.add('god-pulse');
          if (!opts.passive || idx < 6) {
            const [cx, cy] = this.center(n);
            G.fx.burst(cx, cy, { n: opts.passive ? 5 : 9, color: [aff.glow, aff.color, '#fff'], spd: 1.4, grav: -0.04, size: 1.9, life: 26 });
          }
          setTimeout(() => n.classList.remove('god-pulse'), this.dur(650));
        }, idx * stepMs);
      });
      if (!opts.passive) G.audio.play('charge');
      return this.wait(opts.passive ? 220 : 380);
    }
    async ev(type, d) {
      await this.gate(); const g = this.g;
      switch (type) {
        case 'sync': case 'start': case 'setupDone': case 'switch': case 'promote': case 'bounce': case 'discardRelic': case 'godGone': case 'handDiscard': this.render(); return this.wait(type === 'sync' ? 260 : 380);
        case 'draw': G.audio.play('draw'); this.render(); return this.wait(300);
        case 'shuffle': G.audio.play('shuffle'); return this.wait(160);
        case 'turn': this.render(); this.resetTurnTimer(); G.audio.play('turn'); return this.banner(this.humans[d.p] && d.p === this.handP() && !this.hotseat && !this.cfg.spectate ? t('d.yourTurn') : t('d.turnOf', { n: g.P[d.p].name }), t('d.turnN', { n: g.turn }), 1000);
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
          const n = this.tokEl(d.to);
          if (n) {
            const pt = this.center(n);
            const rr = this.rootRect();
            const bolt = el('div.smite-bolt', { style: { left: (pt[0] - rr.left) + 'px', height: Math.max(200, pt[1] - rr.top + 30) + 'px' } });
            this.root.appendChild(bolt);
            setTimeout(() => bolt.remove(), 750);
            this.beam(pt[0], pt[1], '#7cd8ff');
            this.groundPulse(pt[0], pt[1], '#ffd866', 310, 1100, 'impact');
            G.fx.burst(pt[0], pt[1], { n: 32, color: ['#56c8ff', '#ffe173', '#ffffff'], spd: 6.2, grav: 0.06, size: 2.6, life: 36, streak: true });
            G.fx.ring(pt[0], pt[1], ['#56c8ff', '#ffe173']);
            this.floatAt(n, '−' + d.v, 'dmg', 0, pt);
            this.shake(9);
            G.audio.play('hit');
          }
          this.render();
          return this.wait(650);
        }
        case 'banish': {
          const n = this.tokEl(d.u);
          if (n) {
            const pt = this.center(n);
            this.mcircleXY(pt[0], pt[1], '#b85eff');
            this.groundPulse(pt[0], pt[1], '#a64dff', 260, 1000);
            G.fx.spiral(pt[0], pt[1], ['#b85eff', '#ff6ba8', '#ffffff']);
            G.audio.play('rare');
            await this.wait(420);
          }
          this.render();
          if (this.humans[d.p] || this.cfg.spectate) G.ui.toast(t('d.banToast', { n: G.cardName(g.inst[d.u].id), t: d.turns }));
          return this.wait(420);
        }
        case 'banishReturn': {
          this.render();
          const n = this.tokEl(d.u);
          if (n) {
            const pt = this.center(n);
            this.mcircleXY(pt[0], pt[1], '#b85eff');
            G.fx.ring(pt[0], pt[1], ['#b85eff', '#ffd866']);
            G.audio.play('rare');
          }
          return this.wait(420);
        }
        case 'play': G.audio.play('place'); this.render(); await this.wait(380); { const n = this.tokEl(d.u); if (n) { const [x, y] = this.center(n); G.fx.burst(x, y, { n: 18, color: ['#e8dcc2', '#c9a24e'], spd: 2.2, grav: 0.05, size: 2, life: 30 }); this.groundPulse(x, y, G.AFF[g.c(d.u).aff].color, 180, 750); } } return;
        case 'attach': {
          const chAff = g.c(d.u).aff || 'neu';
          const col = G.AFF[chAff].glow;
          const src = d.from ? this.tokEl(d.from) : null;
          const sc = src ? this.center(src) : null;
          G.audio.play('charge_' + chAff);
          this.render();
          this.refreshStats();
          await this.wait(d.steal ? 110 : 240);
          const n = this.tokEl(d.target);
          if (n) {
            const pt = this.center(n);
            if (sc) await this.orbFly(sc[0], sc[1], pt[0], pt[1], [col, '#fff'], this.dur(380));
            this.energize(n, chAff, pt);
            if (d.steal) { this.floatAt(n, t('d.stolen'), 'txt', 0, pt); await this.wait(420); }
            else await this.wait(220);
          }
          return;
        }
        case 'relic': { G.audio.play('place'); this.render(); await this.wait(300); const n = this.tokEl(d.target || d.u); if (n) { const [x, y] = this.center(n); G.fx.ring(x, y, ['#ffe08a']); this.mcircle(n, '#e7c873'); this.groundPulse(x, y, '#c94080', 240, 900); } return this.wait(200); }
        case 'ascend': { G.audio.play('rare'); this.render(); await this.wait(380); const n = this.tokEl(d.u); if (n) { const [x, y] = this.center(n); const gc = G.AFF[g.c(d.u).aff].glow; this.beam(x, y, gc); G.fx.soul(x, y, [gc, '#fff']); this.groundPulse(x, y, gc, 300, 1200, 'divine'); } return this.wait(350); }
        case 'god': { G.audio.play('choir', [57, 64, 69]); const gcol = G.AFF[g.c(d.u).aff].glow || '#ffe08a'; this.groundPulse(null, null, gcol, Math.max(innerWidth, innerHeight) * 0.72, 1300, 'divine'); await this.showcase(d.u, 900); this.render(); const dz = this.godEl(d.p); if (dz) { const [x, y] = this.center(dz); this.beam(x, y, gcol); } await this.godWave(d.p, d.u); return; }
        case 'godPassive': return this.godWave(d.p, d.u, { passive: !!d.passive });
        case 'trapSet': {
          G.audio.play('trap_set'); this.render(); await this.wait(280);
          const tp = this.trapEl(d.p);
          if (tp) {
            const [x, y] = this.center(tp);
            G.fx.ring(x, y, ['#ff4a8d', '#9b1d52']);
            this.groundPulse(x, y, '#a81c58', 210, 820);
          }
          return this.wait(180);
        }
        case 'trapTrigger': {
          G.audio.play('trap_trigger');
          this.render();
          const cx = innerWidth / 2, cy = innerHeight * 0.45;
          this.mcircleXY(cx, cy, '#ff3a7a');
          this.groundPulse(cx, cy, '#d81b60', Math.min(innerWidth, innerHeight) * 0.85, 1350, 'impact');
          G.fx.burst(cx, cy, { n: 26, color: ['#ff4a8d', '#ffd27a', '#9b1d52', '#ffffff'], spd: 5.2, grav: 0.04, size: 2.3, life: 34, streak: true });
          this.shake(6);
          const id = d.id || (d.u && this.g.inst[d.u] && this.g.inst[d.u].id);
          const isSpec = !!this.cfg.spectate;
          const minMs = isSpec ? 900 : 1800;
          const maxMs = isSpec ? 2600 : 10000;
          const cardEl = id ? G.ui.card(id, { w: Math.min(innerWidth * 0.66, 260) }) : null;
          const cueEl = el('span.trapcue', t('d.trapRead', { s: Math.ceil(maxMs / 1000) }));
          const barFill = el('i', { style: { animationDuration: maxMs + 'ms' } });
          const footEl = el('div.trapfoot', cueEl, el('div.trapbar', barFill));
          const s = el('div.showcase.trapshow', el('div.trapban', t('d.trapActivated')), cardEl, footEl);
          this.root.appendChild(s);
          await new Promise((resolve) => {
            let done = false;
            let canSkip = false;
            const startTs = Date.now();
            const finish = () => {
              if (done) return;
              done = true;
              clearTimeout(minTm);
              clearTimeout(maxTm);
              clearInterval(tick);
              s.classList.add('out');
              setTimeout(() => { s.remove(); resolve(); }, 180);
            };
            const updateCue = () => {
              const left = Math.max(1, Math.ceil((maxMs - (Date.now() - startTs)) / 1000));
              cueEl.textContent = t(canSkip ? 'd.trapSkip' : 'd.trapRead', { s: left });
            };
            const minTm = setTimeout(() => {
              canSkip = true;
              s.classList.add('ready');
              updateCue();
            }, minMs);
            const tick = setInterval(updateCue, 250);
            const maxTm = setTimeout(finish, maxMs);
            s.addEventListener('pointerdown', (ev) => {
              ev.stopPropagation();
              if (canSkip) finish();
            });
          });
          return;
        }
        case 'reveal': {
          const card = g.c(d.u); const kk = card.kind;
          const pal = G.pal(card.id);
          const col = kk === 'action' ? '#4a88ff' : kk === 'god' ? '#ffe08a' : kk === 'trap' ? '#e03c78' : kk === 'marker' ? '#d4deea' : (pal && pal[0]) || '#6fe3d6';
          if (kk === 'effect' || kk === 'action' || kk === 'god') this.mcircleXY(innerWidth / 2, innerHeight * 0.45, col);
          this.groundPulse(innerWidth / 2, innerHeight * 0.48, col, Math.min(innerWidth, innerHeight) * 0.82, 1250);
          return this.showcase(d.u, d.marker ? 900 : (this.humans[d.p] && d.p === this.handP() && !this.cfg.spectate ? 550 : 1000));
        }
        case 'ability': { const n = this.tokEl(d.u); G.audio.play('charge'); this.mcircle(n, '#c98bff'); this.floatAt(n, t('gift') + ': ' + G.L(d.a.name), 'txt'); if (n) { const [x, y] = this.center(n); this.groundPulse(x, y, '#c98bff', 240, 900); } return this.wait(550); }
        case 'attackStart': { const n = this.tokEl(d.u); if (n) { n.classList.add('acting'); const [x, y] = this.center(n); this.groundPulse(x, y, G.AFF[g.c(d.u).aff].color, 210, 680); } G.audio.play('whoosh'); this.floatAt(n, G.L(g.c(d.u).attacks[d.i].name), 'txt', -40); await this.wait(480); if (n) n.classList.remove('acting'); return; }
        case 'hit': {
          const a = this.tokEl(d.from), b = this.tokEl(d.to); if (!b) return;
          const aid = d.from && g.inst[d.from] ? g.inst[d.from].id : null;
          const stl = this.attackFxOf(aid, d.atkIdx, d.bench, d.splash);
          const pal = aid ? G.pal(aid) : [G.AFF[d.aff].glow, '#ffffff'];
          const special = await this.playSpecialFx(stl, a, b, d.aff, pal);
          if (!special) {
            const ranged = ['arrow', 'gun', 'orb'].includes(stl);
            if (a && ranged) await this.ranged(a, b, stl, pal); else if (a) await this.melee(a, b, stl);
          }
          // mede o retângulo do alvo UMA única vez ANTES de inserir nós de FX (evita forced reflows em série!)
          const br = b.getBoundingClientRect();
          const pt = [br.left + br.width / 2, br.top + br.height / 2];
          const [x, y] = pt;
          const dir = a ? (() => { const ar = a.getBoundingClientRect(); return Math.atan2(y - (ar.top + ar.height / 2), x - (ar.left + ar.width / 2)); })() : Math.PI / 2;
          const bk = this.bloodKind(d.to);
          const bp = (G.BLOOD_PAL && G.BLOOD_PAL[bk]) || G.BLOOD_PAL.red;
          if (!special) { this.styledSlash(b, stl, d.aff, pal, pt); G.audio.play(stl === 'gun' ? 'hit' : 'slash'); }
          this.groundPulse(x, y, G.AFF[d.aff].color, d.v >= 70 ? 310 : 230, 860, 'impact');
          if (d.v > 0) {
            const gore = !G.goreOn || G.goreOn();
            G.audio.play('hit'); if (gore && d.v >= 30) G.audio.play(bp.sfx || 'blood');
            this.hitShake(b);
            if (gore) G.fx.blood(x, y, bk, dir);
            G.fx.sparks(x, y, [G.AFF[d.aff].glow, '#fff']);
            if (gore && d.v >= 50) G.fx.splat(x, y, bk, dir);
            this.decal(b, bk, br);
            this.groundBlood(x, y, d.v >= 60, bk);
            if (d.v >= 60) this.shake(d.v >= 100 ? 9 : 5);
            this.floatAt(b, '−' + d.v, 'dmg', 0, pt); if (d.weak) this.floatAt(b, t('d.weak'), 'txt', 34, pt); if (d.res) this.floatAt(b, t('d.res'), 'txt', 34, pt);
          } else { this.floatAt(b, '0', 'dmg', 0, pt); G.audio.play('cond'); }
          return this.wait(d.splash ? 240 : 500);
        }
        case 'damage': { const n = this.tokEl(d.u); if (!n) return; const br = n.getBoundingClientRect(); const pt = [br.left + br.width / 2, br.top + br.height / 2]; const bk = this.bloodKind(d.u); const bp = (G.BLOOD_PAL && G.BLOOD_PAL[bk]) || G.BLOOD_PAL.red; this.groundPulse(pt[0], pt[1], d.cond ? CC[d.cond] : bp.glow, 190, 720); if (!d.cond && d.v >= 20) this.groundBlood(pt[0], pt[1], false, bk); this.floatAt(n, '−' + d.v, 'placed', 0, pt); this.hitShake(n); G.audio.play(d.cond ? 'cond' : 'hit'); if (d.cond) this.floatAt(n, G.L(G.COND_NOUN[d.cond]), 'txt', 30, pt); return this.wait(420); }
        case 'heal': { const n = this.tokEl(d.u); if (!n || !d.v) return; const pt = this.center(n); this.floatAt(n, '+' + d.v, 'heal', 0, pt); G.fx.heal(pt[0], pt[1]); this.groundPulse(pt[0], pt[1], '#6fe3a8', 210, 780); G.audio.play('heal'); return this.wait(360); }
        case 'rune': {
          const n = d.u != null ? this.tokEl(d.u) : null;
          const pt = n ? this.center(n) : [window.innerWidth / 2, d.p === this.viewP ? window.innerHeight * 0.66 : window.innerHeight * 0.30];
          const det = d.detail && G.trRuneDetail ? G.trRuneDetail(d.detail) : (d.detail || '');
          const label = '✦ ' + (d.name ? G.L(d.name) : t('d.runeFallback')) + (det ? ' · ' + det : '');
          this.floatAt(n, label, 'rune', -24, pt);
          const rb = el('div.rune-banner', label);
          this.root.appendChild(rb);
          setTimeout(() => rb.remove(), this.dur(1350));
          if (G.fx && G.fx.burst) G.fx.burst(pt[0], pt[1], { n: 22, color: [G.RUNE_COLOR || '#c084fc', '#f0abfc', '#fff'], spd: 2.6, grav: -0.02, size: 2.5, life: 42 });
          this.groundPulse(pt[0], pt[1], G.RUNE_COLOR || '#c084fc', 250, 880);
          G.audio.play('charge');
          return this.wait(320);
        }
        case 'cond': {
          this.render(); const n = this.tokEl(d.u); G.audio.play('cond'); const pt = n ? this.center(n) : null;
          if (pt) {
            const pal = CC_PAL[d.k] || [CC[d.k]];
            const col = CC[d.k] || '#7fd65a';
            this.mcircleXY(pt[0], pt[1], col);
            this.floatAt(n, G.L(G.COND[d.k]), 'txt', 0, pt);
            if (d.k === 'poison') {
              G.fx.burst(pt[0], pt[1], { n: 28, color: pal, spd: 1.9, grav: -0.055, up: 1.4, size: 3.1, life: 48 });
              G.fx.ring(pt[0], pt[1], ['#39ff14', '#a3ff00']);
              this.groundPulse(pt[0], pt[1], '#22c55e', 260, 1050);
            } else if (d.k === 'burn') {
              G.fx.burst(pt[0], pt[1], { n: 26, color: pal, spd: 2.2, grav: -0.07, up: 1.8, size: 2.9, life: 42 });
              this.groundPulse(pt[0], pt[1], '#ff4500', 250, 960);
            } else if (d.k === 'stun') {
              G.fx.burst(pt[0], pt[1], { n: 24, color: pal, spd: 3.0, grav: 0.02, size: 2.4, life: 30 });
              G.fx.ring(pt[0], pt[1], ['#ffe033', '#ffffff']);
              this.groundPulse(pt[0], pt[1], '#facc15', 240, 880);
            } else if (d.k === 'madness') {
              G.fx.burst(pt[0], pt[1], { n: 26, color: pal, spd: 2.4, grav: -0.02, size: 2.7, life: 44 });
              G.fx.ring(pt[0], pt[1], ['#d946ef', '#7e22ce']);
              this.groundPulse(pt[0], pt[1], '#c026d3', 250, 960);
            } else {
              G.fx.burst(pt[0], pt[1], { n: 22, color: pal, spd: 1.6, grav: -0.04, up: 1.1, size: 2.6, life: 46 });
              this.groundPulse(pt[0], pt[1], col, 230, 920);
            }
          }
          return this.wait(440);
        }
        case 'ko': { const n = this.tokEl(d.u); if (n) { const gore = !G.goreOn || G.goreOn(); const br = n.getBoundingClientRect(); const pt = [br.left + br.width / 2, br.top + br.height / 2]; const bk = this.bloodKind(d.u); const bp = (G.BLOOD_PAL && G.BLOOD_PAL[bk]) || G.BLOOD_PAL.red; n.classList.add('ko'); this.hitShake(n); if (G.gfxLevel() >= 2) this.pulverize(n, G.pal(g.inst[d.u].id)); else G.fx.soul(pt[0], pt[1]); if (gore) G.fx.splat(pt[0], pt[1], bk); this.decal(n, bk, br); this.groundBlood(pt[0], pt[1], true, bk); this.groundPulse(pt[0], pt[1], bp.glow, 330, 1150, 'impact'); this.shake(6); } G.audio.play('ko'); return this.wait(760); }
        case 'prize': {
          const from = this.rectOf(this.pileEl(d.p, 'prize')); const to = this.rectOf(this.handP() === d.p ? this.z.hand : this.z['bar' + this.slot(d.p)]);
          if (from && to) for (let i = 0; i < d.n; i++) { const b = G.ui.back(40); Object.assign(b.style, { position: 'fixed', left: from.left + 'px', top: from.top + 'px', zIndex: 800 }); this.root.appendChild(b); b.animate([{ transform: 'none' }, { transform: `translate(${to.left + to.width / 2 - from.left}px,${to.top - from.top}px) rotate(${10 - i * 8}deg)`, opacity: 0.2 }], { duration: this.dur(600), easing: 'ease-in-out' }).onfinish = () => b.remove(); }
          G.audio.play('coin'); if (this.humans[d.p] || this.cfg.spectate) G.ui.toast(t('d.prize', { n: d.n, name: g.P[d.p].name })); this.render(); return this.wait(650);
        }
        case 'retreat': G.audio.play('whoosh'); this.render(); return this.wait(380);
        case 'strip': {
          G.audio.play('cond'); this.render();
          const n = d.u ? this.tokEl(d.u) : null;
          if (n) {
            const [x, y] = this.center(n);
            G.fx.burst(x, y, { n: 14, color: ['#9fd2ff', '#c98bff', '#fff'], spd: 2.5, grav: 0.08, size: 2, life: 28 });
            this.groundPulse(x, y, '#9a4fd6', 190, 700);
            this.floatAt(n, t('d.drained', { n: d.n || 1 }), 'txt');
          }
          return this.wait(340);
        }
        case 'mulligan': G.ui.toast(t('log.mulligan', { name: g.P[d.p].name })); return this.wait(700);
        case 'checkup': { const any = [0, 1].some((q) => g.P[q].active && g.anyCond(g.P[q].active)); if (any) return this.banner(t('d.checkup'), null, 700); return; }
        case 'miss': this.floatAt(this.tokEl(d.u), t('d.miss'), 'txt'); return this.wait(500);
        case 'debuff': { this.render(); const n = this.tokEl(d.u); G.audio.play('cond'); const dc = d.k === 'feeble' ? '#9fb4ff' : '#ff7a9a'; this.mcircle(n, dc); this.floatAt(n, t('es.' + d.k), 'txt'); if (n) { const [x, y] = this.center(n); this.groundPulse(x, y, dc, 210, 820); } return this.wait(520); }
        case 'fatigue': G.audio.play('bell'); return this.banner(t('d.fatigueT'), t('d.fatigue', { name: g.P[d.p].name }), 1400);
        case 'sacrifice': { const gore = !G.goreOn || G.goreOn(); const n = d.u ? this.tokEl(d.u) : null; const bk = d.u ? this.bloodKind(d.u) : 'red'; const bp = (G.BLOOD_PAL && G.BLOOD_PAL[bk]) || G.BLOOD_PAL.red; if (gore) G.audio.play(bp.sfx || 'blood'); else G.audio.play('hit'); G.audio.play('groan'); if (n) { const pt = this.center(n); this.groundBlood(pt[0], pt[1], true, bk); this.groundPulse(pt[0], pt[1], bp.glow, 250, 860); } return this.wait(380); }
        case 'coolDown': {
          this.render(); G.audio.play('heal'); G.audio.play('charge');
          const n = d.u ? this.tokEl(d.u) : null;
          if (n) {
            const [x, y] = this.center(n);
            G.fx.burst(x, y, { n: 24, color: ['#9fe8ff', '#e4fbff', '#ffffff'], spd: 3.4, grav: -0.05, size: 3.2, life: 38 });
            this.groundPulse(x, y, '#6fe3ff', 240, 820);
            this.floatAt(n, t('d.cooled'), 'heal');
          }
          return this.wait(560);
        }
        case 'overheatTick': {
          this.render(); G.audio.play('charge');
          const n = d.u ? this.tokEl(d.u) : null;
          const crit = d.h >= (d.max || 4) - 1;
          if (n) {
            const [x, y] = this.center(n);
            G.fx.burst(x, y, { n: crit ? 22 : 12, color: ['#ff6420', '#ffb830', '#ff2818'], spd: crit ? 3.8 : 2.4, grav: -0.04, size: 2.8, life: 30 });
            this.groundPulse(x, y, crit ? '#ff2a18' : '#ff7b24', crit ? 250 : 185, 760);
            this.floatAt(n, crit ? t('d.heatCrit', { h: d.h, m: d.max }) : t('d.heatUp', { h: d.h, m: d.max }), 'dmg');
          }
          return this.wait(crit ? 620 : 420);
        }
        case 'overheatBoom': {
          G.audio.play('hit'); G.audio.play('ko'); this.shake(12);
          const n = d.u ? this.tokEl(d.u) : null;
          if (n) {
            const [x, y] = this.center(n);
            G.fx.burst(x, y, { n: 46, color: ['#ff3b14', '#ffa828', '#fff0a0', '#181a20'], spd: 6.4, grav: 0.14, size: 4.2, life: 48 });
            this.groundPulse(x, y, '#ff3a14', 380, 1050);
            this.groundBlood(x, y, true, 'oil');
          }
          (d.bench || []).forEach((b) => {
            const bn = this.tokEl(b);
            if (bn) {
              const [bx, by] = this.center(bn);
              G.fx.burst(bx, by, { n: 16, color: ['#ff6420', '#ffb830'], spd: 3.2, grav: 0.08, size: 2.8, life: 32 });
              this.floatAt(bn, '−' + (d.benchDmg || 30), 'dmg');
            }
          });
          await this.banner(t('d.boomT'), t('d.boomSub', { v: d.benchDmg || 30 }), 1150);
          return this.wait(320);
        }
      }
    }
    async run() {
      const s = document.getElementById('screen'); G.fill(s, this.root); s.className = '';
      document.body.classList.add('induel'); G.App.cur = 'duel';
      const arena = this.cfg.arena || G.Prog.ARENAS[0]; G.fx.ambient(null); G.audio.arenaMood = 'arena_' + arena.id; G.audio.music(G.audio.arenaMood);
      this.root.classList.add('intro'); this.render();
      const ib = el('div.introban',
        el('small', G.L(arena.name) + (this.cfg.bo3 ? ' · ' + t('bo3.tag', { g: this.cfg.bo3.game }) : '')),
        el('h2', this.g.P[this.localP].name, el('em', ' ' + t('vs') + ' '), this.g.P[1 - this.localP].name),
        this.cfg.first != null ? el('small.gold', this.cfg.first === this.localP ? t('bo3.firstMe') : t('bo3.firstOpp', { opp: this.g.P[1 - this.localP].name })) : null);
      this.root.appendChild(ib); G.audio.play('horn'); G.audio.play('drum');
      await G.sleep(1400); this.root.classList.remove('intro'); ib.classList.add('out'); await G.sleep(650); ib.remove();
      const r = await this.g.run();
      this.cleanup();
      if (this.promptEl) this.promptEl.remove(); if (this.pickerM) this.pickerM.close(); if (this.mentorEl) this.mentorEl.remove();
      await this.outro(r);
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
  D.View = View;
  D.start = async function (cfg) {
    if (G.audio && G.audio.stopWarm) G.audio.stopWarm();
    if (G.fx && G.fx.prewarmCombat) G.fx.prewarmCombat();
    const ids = []; const scan = (o, dep) => { if (!o || dep > 3) return; if (Array.isArray(o)) o.forEach((x) => { if (typeof x === 'string' && G.CARDS[x]) ids.push(G.CARDS[x].art); else scan(x, dep + 1); }); else if (typeof o === 'object') Object.keys(o).forEach((k) => { if (k !== 'mp') scan(o[k], dep + 1); }); }; scan(cfg, 0);
    const arenaId = (cfg.arena || G.Prog.ARENAS[0]).id;
    const preUi = (nm) => { const k = 'ui:' + nm; if (G._imgCache[k]) return Promise.resolve(); const im = new Image(); im.src = G.uiUrl(nm); G._imgCache[k] = im; return im.decode ? im.decode().catch(() => { }) : Promise.resolve(); };
    const work = Promise.all([
      G.preloadArt(ids.filter((x) => G.CARDS[x] || /^[a-z]\d/.test(x))),
      G.preloadArena(arenaId),
      preUi('coin_sun'), preUi('coin_moon'), preUi('fx_skull'),
      G.audio.renderMood ? G.audio.renderMood('arena_' + arenaId) : null
    ]).catch(() => { });
    await G.App.loader(1350, Promise.race([work, G.sleep(7500)]));
    const v = new View(cfg); D.current = v; return v.run();
  };
})(typeof window !== 'undefined' ? window : globalThis);
