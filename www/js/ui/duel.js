/* Almas de Orvalon — tabuleiro de duelo (view + controlador humano + mentor + espectador) */
(function (root) {
  const INDIV = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('translate', '1px 1px');
  const G = root.G; const el = G.el; const t = (k, p) => G.t(k, p);
  const CC = { poison: '#7fd65a', burn: '#ff7a3d', trance: '#9fb4ff', stun: '#ffe066', madness: '#d07aff' };
  const D = G.Duel = {};
  const MCSVG = '<svg viewBox="0 0 100 100" width="100%" height="100%"><circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="4 3"/><polygon points="50,8 86,71 14,71" fill="none" stroke="currentColor" stroke-width="1.2"/><polygon points="50,92 14,29 86,29" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="50" cy="50" r="6" fill="currentColor" opacity=".6"/></svg>';
  class Human { constructor(v) { this.v = v; this.kind = 'human'; } main(g, p) { this.v.onHumanTurn(p); return g.waitTurnEnd(); } ask(g, req) { return this.v.ask(req); } }

  G.logText = function (e, g) {
    const a = e.a; const nm = (p) => (g.P[p] ? g.P[p].name : ''); const cn = (id) => (id ? G.cardName(id) : '');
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
      this.root.addEventListener('click', (e) => {
        const tk = e.target.closest('.tok[data-u]'); if (tk) { this.onTok(tk.dataset.u); return; }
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
    groundBlood(x, y, big, kind) {
      if (!this.groundStains || x == null) return;
      kind = kind || 'red';
      const rr = this.rootRect();
      const lx = x - rr.left + (Math.random() - 0.5) * 18;
      const ly = y - rr.top + (Math.random() - 0.5) * 18;
      const sz = (big ? 114 : 72) + Math.random() * (big ? 38 : 24);
      const rot = Math.round(Math.random() * 360);
      const st = el('div.arena-blood.b-' + kind + (big ? '.big' : ''), {
        style: { left: lx + 'px', top: ly + 'px', width: sz + 'px', height: (sz * (0.78 + Math.random() * 0.28)) + 'px', transform: `translate3d(-50%,-50%,0) rotate(${rot}deg)` }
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
          return [tokSig(pl.active), pl.bench.map(tokSig).join(','), pl.hand.join(','), pl.god || '', pl.conts.map((x) => x.uid + ':' + x.exp).join(','), pl.prizes.length, pl.deck.length, pl.discard.length, pl.flags ? (pl.flags.attached ? 1 : 0) + '' + (pl.flags.action ? 1 : 0) + '' + (pl.flags.retreated ? 1 : 0) : ''].join(';');
        }).join('|');
    }
    // atualização leve in-place de HP, condições e cargas (evita reconstruir o DOM inteiro durante ataques!)
    refreshStats() {
      const g = this.g;
      for (const u of g.allInPlay()) {
        const n = this.tokEl(u); if (!n) return false;
        const I = g.inst[u]; const max = g.maxHP(u); const left = Math.max(0, max - (I.dmg || 0)); const pct = 100 * left / max;
        const bar = n.querySelector('.hp i'); const txt = n.querySelector('.hp span');
        if (bar) { bar.style.width = pct + '%'; bar.className = pct < 25 ? 'low' : pct < 50 ? 'mid' : ''; }
        if (txt) txt.textContent = left + '/' + max;
        const condBox = n.querySelector('.conds');
        if (condBox) {
          const conds = Object.keys(I.conds || {}).filter((k) => I.conds[k]).map((k) => el('i', { style: { color: CC[k], borderColor: CC[k] } }, t('cs.' + k)));
          (I.effs || []).forEach((e) => { const k = { noRetreat: 'es.seal', noAtk: 'es.tired', guard: 'es.guard', atk: 'es.atk', force: 'es.force', aegis: 'es.aegis', ward: 'es.ward', feeble: 'es.feeble', expose: 'es.expose' }[e.k]; if (k) conds.push(el('i.e', t(k))); });
          G.fill(condBox, ...conds);
        }
        const chBox = n.querySelector('.ch');
        if (chBox && chBox.childElementCount !== (I.att || []).length) {
          G.fill(chBox, ...(I.att || []).map((x) => G.orb(g.c(x).aff)));
        }
      }
      return true;
    }
    render(force) {
      const sig = this.boardSig();
      if (!force && this._lastSig === sig && this.refreshStats()) return;
      this._lastSig = sig;
      this._rr = null;
      const before = this.snap();
      for (const p of [0, 1]) { this.renderBar(p); this.renderBench(p); this.renderRow(p); }
      this.renderMid(); this.renderHand();
      this.updateGroundAmbient();
      this.flip(before);
      if (!this.prevId) { const a = this.g.P[this.handP()].active; if (a) this.preview(this.g.inst[a].id); }
    }
    pileEl(p, k) { return this.root.querySelector(`[data-pile="${k}${p}"]`); }
    godEl(p) { return this.root.querySelector(`.pdom[data-god="${p}"]`); }
    rectOf(n) { return n ? n.getBoundingClientRect() : null; }
    destRect(u) {
      const g = this.g; const I = g.inst[u]; if (!I) return null; const pl = g.P[I.owner];
      if (pl.discard.includes(u)) return this.rectOf(this.pileEl(I.owner, 'discard'));
      if (pl.deck.includes(u)) return this.rectOf(this.pileEl(I.owner, 'deck'));
      if (pl.prizes.includes(u)) return this.rectOf(this.pileEl(I.owner, 'prize'));
      for (const x of g.allInPlay()) { const J = g.inst[x]; if ((J.att || []).includes(u) || J.relic === u || (J.under || []).includes(u)) return this.rectOf(this.tokEl(x)); }
      if (pl.god === u) return this.rectOf(this.godEl(I.owner));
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
        const dest = this.destRect(u); const gh = b.el; const rr = this.root.getBoundingClientRect();
        gh.classList.add('flyghost'); gh.classList.remove('pick', 'hint', 'playable');
        Object.assign(gh.style, { left: b.r.left + 'px', top: b.r.top + 'px', width: b.r.width + 'px', height: b.r.height + 'px', margin: 0, position: 'fixed' });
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
      const n = el('div.tok' + (big ? '.big' : '') + (c.legend ? '.legend' : '') + (pk && pk.has(u) ? '.pick' : ''), { dataset: { u }, style: { '--ac': G.AFF[c.aff].color }, title: G.L(c.name) },
        el('div.ti', el('div.art', { style: { backgroundImage: `url(${G.artUrl(c.art)})` } }), el('div.nm', G.L(c.name)),
          el('div.hp', el('i' + (pct < 25 ? '.low' : pct < 50 ? '.mid' : ''), { style: { width: pct + '%' } }), el('span', left + '/' + max)),
          el('div.ch', (I.att || []).map((x) => G.orb(g.c(x).aff)))),
        el('div.badges', el('div.col', { style: { gap: '2px' } }, I.relic ? el('div.rel', { style: { backgroundImage: `url(${G.artUrl(g.c(I.relic).art)})` }, title: G.L(g.c(I.relic).name) }) : null, c.stage ? el('span.stg', 'A') : null), el('div.conds', conds)));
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
      const conts = el('div.side', pl.conts.map((x) => el('div.cont', { dataset: { u: x.uid } }, G.ui.card(g.inst[x.uid].id, { mini: true, noW: true }), el('b', String(Math.max(1, Math.ceil((x.exp - g.turn + 1) / 2)))))));
      const godCard = pl.god ? (() => { const c = G.ui.card(g.inst[pl.god].id, { mini: true, noW: true }); c.dataset.u = pl.god; return c; })() : t('d.dominion');
      const godAff = pl.god ? G.AFF[g.c(pl.god).aff] : null;
      const dom = el('div.dom.pdom' + (pl.god ? '.hasgod' : ''), { dataset: { god: p }, style: godAff ? { '--gc': godAff.color, '--gg': godAff.glow } : null }, godCard);
      G.fill(z, conts, pl.active ? this.token(pl.active, true) : el('div.aslot', el('small.muted', t('d.active'))), el('div.side.godside', dom));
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
      const r = card.getBoundingClientRect(); const clone = card.cloneNode(true); clone.classList.add('dragging'); clone.style.width = r.width + 'px'; clone.style.height = r.height + 'px';
      clone.style.left = ev.clientX + 'px'; clone.style.top = ev.clientY + 'px'; this.root.appendChild(clone); card.style.opacity = 0.3;
      const acts = this.actsFor(u);
      acts.forEach((a) => {
        if (a.target) { const n = this.tokEl(a.target); if (n) n.classList.add('pick'); }
        if (a.type === 'bench') this.z['bench' + this.slot(this.g.cur)].classList.add('drop');
        if (['effect', 'action'].includes(a.type)) this.z.mid.classList.add('zoneglow');
        if (a.type === 'god') { const gd = this.godEl(this.g.cur); if (gd) gd.classList.add('zoneglow'); this.z.mid.classList.add('zoneglow'); }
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
      if (!a && ev.clientY < handR.top - 10) a = drag.acts.find((x) => ['effect', 'action', 'god', 'bench'].includes(x.type));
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
          default: lb = t('act.play');
        }
        box.appendChild(el('button.btn.primary', { onclick: () => { sh.close(); this.doAct(a); } }, lb));
      });
      if (!acts.length && this.humans[g.inst[u].owner] && !this.cfg.spectate) { const w2 = this.whyNot(u); if (w2) box.appendChild(el('div.why', w2)); }
      if (acts.some((a) => a.target || a.type === 'bench')) box.appendChild(el('button.btn', { onclick: () => { sh.close(); this.enterTarget(u); } }, t('d.pickOnBoard')));
      if (acts.length) box.appendChild(el('small.muted', t('d.dragHint')));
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
        (I.att || []).length ? el('div', el('b', t('d.charges') + ': '), (I.att || []).map((x) => G.orb(g.c(x).aff))) : null,
        I.relic ? el('div', el('b', t('kindRelic') + ': '), el('a', { href: '#', onclick: (e) => { e.preventDefault(); G.ui.zoom(g.inst[I.relic].id); } }, G.cardName(g.inst[I.relic].id))) : null,
        Object.keys(I.conds || {}).filter((k) => I.conds[k]).length ? el('div', el('b', t('d.conds') + ': '), Object.keys(I.conds).filter((k) => I.conds[k]).map((k) => G.L(G.COND[k])).join(', ')) : null,
        (I.under || []).length ? el('div', el('b', t('d.under') + ': '), I.under.map((x) => G.cardName(g.inst[x].id)).join(', ')) : null);
      const box = el('div.acts', info);
      if (this.canAct() && p === g.cur) {
        if (g.P[p].active === u) {
          c.attacks.forEach((atk, i) => {
            const blk = g.attackBlocked(p, i); const pv = blk ? null : g.previewAttack(u, i);
            box.appendChild(el('button.btn' + (blk ? '' : '.primary'), { disabled: !!blk, onclick: () => { sh.close(); this.doAct({ type: 'attack', i }); } }, el('span.row', { style: { gap: '.35em' } }, G.costEl(g.attackCost(u, atk)), G.L(atk.name)), el('span', pv ? '≈ ' + pv.dmg + (pv.weak ? ' (+30)' : '') : '')));
            if (blk) box.appendChild(el('div.why', t('why.atk.' + blk)));
          });
          const rb = g.retreatBlocked(p);
          if (!rb) g.P[p].bench.forEach((b) => box.appendChild(el('button.btn', { onclick: () => { sh.close(); this.doAct({ type: 'retreat', target: b }); } }, t('act.retreat', { n: G.cardName(g.inst[b].id) }), g.retreatCost(u) ? G.costEl(Array(g.retreatCost(u)).fill('neu')) : el('small', t('free')))));
          else if (rb !== 'nobench') box.appendChild(el('div.why', t('why.ret.' + rb, { n: g.retreatCost(u) })));
        }
        g.abilitySource(u).forEach((s) => { const ok = g.canAbility(p, u, s.src); box.appendChild(el('button.btn' + (ok ? '.gilded' : ''), { disabled: !ok, onclick: () => { sh.close(); this.doAct({ type: 'ability', u, src: s.src }); } }, t('gift') + ': ' + G.L(s.a.name))); });
      }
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
      const ord = ['creature', 'effect', 'relic', 'action', 'god', 'marker', 'charge'];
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
        case 'ability': txt = t('m.ability', { c: n(a.u) }); break;
        case 'retreat': txt = t('m.retreat', { c: n(g.P[p].active), b: n(a.target) }); break;
        case 'attack': {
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
      this.logEl.appendChild(el('div.le.' + (e.a.p != null ? 'p' + e.a.p : 'sys'), s)); this.logEl.scrollTop = 1e6;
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
    // animação de energização distinta para cada tipo de Carga (ign, sac, occ, ene, pri, neu)
    energize(n, aff, pt) {
      if (!n) return;
      aff = aff || 'neu';
      const [x, y] = pt || this.center(n);
      const rr = this.rootRect();
      const A = G.AFF[aff] || G.AFF.neu;
      const d = this.dur(760);
      const SVGS = {
        ign: '<svg viewBox="0 0 120 120"><path d="M60 12 C74 34 88 46 84 72 C82 90 72 102 60 106 C48 102 38 90 36 72 C32 46 46 34 60 12 Z" fill="none" stroke="var(--ec)" stroke-width="4" opacity=".9"/><path d="M60 32 C68 48 76 58 72 76 C70 88 64 95 60 98 C56 95 50 88 48 76 C44 58 52 48 60 32 Z" fill="var(--eg)" opacity=".45"/><path d="M28 96 Q24 68 38 46 M92 96 Q96 68 82 46" fill="none" stroke="var(--eg)" stroke-width="3.5" stroke-linecap="round"/></svg>',
        sac: '<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="38" fill="none" stroke="var(--eg)" stroke-width="2.5" stroke-dasharray="6 5"/><path d="M60 6 L66 52 L114 60 L66 68 L60 114 L54 68 L6 60 L54 52 Z" fill="var(--eg)" opacity=".75"/><circle cx="60" cy="60" r="14" fill="#fff" opacity=".85"/></svg>',
        occ: '<svg viewBox="0 0 120 120"><path d="M60 12 A48 48 0 0 1 108 60 M60 108 A48 48 0 0 1 12 60" fill="none" stroke="var(--ec)" stroke-width="5" stroke-linecap="round"/><path d="M60 24 A36 36 0 0 0 24 60 M60 96 A36 36 0 0 0 96 60" fill="none" stroke="var(--eg)" stroke-width="3.5" stroke-linecap="round"/><polygon points="60,26 89,76 31,76" fill="none" stroke="var(--eg)" stroke-width="2.2" opacity=".8"/><circle cx="60" cy="60" r="10" fill="var(--ec)" opacity=".7"/></svg>',
        ene: '<svg viewBox="0 0 120 120"><path d="M24 22 L48 48 L36 58 L64 88 M96 20 L74 48 L86 56 L58 92 M16 64 L44 56 L52 68 L82 54 L104 62" fill="none" stroke="var(--eg)" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 22 L48 48 L36 58 L64 88 M96 20 L74 48 L86 56 L58 92" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        pri: '<svg viewBox="0 0 120 120"><path d="M26 94 C18 62 34 32 60 16 C86 32 102 62 94 94" fill="none" stroke="var(--ec)" stroke-width="4" stroke-linecap="round"/><path d="M60 102 C44 82 44 48 60 22 C76 48 76 82 60 102 Z" fill="var(--eg)" opacity=".35" stroke="var(--eg)" stroke-width="2.4"/><circle cx="60" cy="60" r="30" fill="none" stroke="var(--eg)" stroke-width="2" stroke-dasharray="5 6"/></svg>',
        neu: '<svg viewBox="0 0 120 120"><polygon points="60,10 102,60 60,110 18,60" fill="none" stroke="#fff" stroke-width="3.2"/><polygon points="60,24 88,60 60,96 32,60" fill="var(--eg)" opacity=".35" stroke="var(--ec)" stroke-width="2"/><circle cx="60" cy="60" r="44" fill="none" stroke="var(--eg)" stroke-width="2" opacity=".7"/></svg>'
      };
      const fx = el('div.fxchg.chg-' + aff, {
        style: { left: (x - rr.left) + 'px', top: (y - rr.top) + 'px', '--ec': A.color, '--eg': A.glow, animationDuration: d + 'ms' }
      }, el('div.chg-ring'), el('div.chg-sig', { html: SVGS[aff] || SVGS.neu }));
      this.root.appendChild(fx);
      setTimeout(() => fx.remove(), d + 80);
      n.animate([
        { transform: 'scale(1)' },
        { transform: 'scale(1.09)', offset: 0.35 },
        { transform: 'scale(1)' }
      ], { duration: this.dur(460), easing: 'cubic-bezier(.2,.8,.3,1)' });
      G.fx.energize(x, y, aff);
      this.groundPulse(x, y, A.color, 210, 780);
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
      if (!n || G.gfxLevel() <= 0) return;
      const r = rect || n.getBoundingClientRect(), rr = this.rootRect();
      const pal = (G.BLOOD_PAL && G.BLOOD_PAL[kind || 'red']) || { decal: ['rgba(138,8,18,.92)', 'rgba(84,4,10,.62)'] };
      const c1 = pal.decal[0], c2 = pal.decal[1];
      const count = G.gfxLevel() >= 2 ? 5 : 3;
      const s = [];
      for (let k = 0; k < count; k++) { const x = 14 + Math.random() * 72, y = 14 + Math.random() * 68, q = 12 + Math.random() * 18; s.push(`radial-gradient(circle at ${x}% ${y}%, ${c1} 0 ${q * 0.42}%, ${c2} ${q * 0.68}%, transparent ${q}%)`); }
      const d = el('div.decal.b-' + (kind || 'red'), { style: { left: (r.left - rr.left) + 'px', top: (r.top - rr.top) + 'px', width: r.width + 'px', height: r.height + 'px', background: s.join(',') } });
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
      document.body.classList.remove('cur-wait', 'cur-target');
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
        case 'play': G.audio.play('place'); this.render(); await this.wait(380); { const n = this.tokEl(d.u); if (n) { const [x, y] = this.center(n); G.fx.burst(x, y, { n: 18, color: ['#e8dcc2', '#c9a24e'], spd: 2.2, grav: 0.05, size: 2, life: 30 }); this.groundPulse(x, y, G.AFF[g.c(d.u).aff].color, 180, 750); } } return;
        case 'attach': {
          const chAff = g.c(d.u).aff || 'neu';
          const col = G.AFF[chAff].glow;
          const src = d.from ? this.tokEl(d.from) : null;
          const sc = src ? this.center(src) : null;
          G.audio.play('charge_' + chAff);
          this.render(true);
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
        case 'reveal': {
          const card = g.c(d.u); const kk = card.kind;
          const pal = G.pal(card.id);
          const col = kk === 'action' ? '#4a88ff' : kk === 'god' ? '#ffe08a' : kk === 'marker' ? '#d4deea' : (pal && pal[0]) || '#6fe3d6';
          if (kk === 'effect' || kk === 'action' || kk === 'god') this.mcircleXY(innerWidth / 2, innerHeight * 0.45, col);
          this.groundPulse(innerWidth / 2, innerHeight * 0.48, col, Math.min(innerWidth, innerHeight) * 0.82, 1250);
          return this.showcase(d.u, d.marker ? 900 : (this.humans[d.p] && d.p === this.handP() && !this.cfg.spectate ? 550 : 1000));
        }
        case 'ability': { const n = this.tokEl(d.u); G.audio.play('charge'); this.mcircle(n, '#c98bff'); this.floatAt(n, t('gift') + ': ' + G.L(d.a.name), 'txt'); if (n) { const [x, y] = this.center(n); this.groundPulse(x, y, '#c98bff', 240, 900); } return this.wait(550); }
        case 'attackStart': { const n = this.tokEl(d.u); if (n) { n.classList.add('acting'); const [x, y] = this.center(n); this.groundPulse(x, y, G.AFF[g.c(d.u).aff].color, 210, 680); } G.audio.play('whoosh'); this.floatAt(n, G.L(g.c(d.u).attacks[d.i].name), 'txt', -40); await this.wait(480); if (n) n.classList.remove('acting'); return; }
        case 'hit': {
          const a = this.tokEl(d.from), b = this.tokEl(d.to); if (!b) return;
          const aid = d.from && g.inst[d.from] ? g.inst[d.from].id : null; let stl = aid ? G.styleOf(aid) : 'blade'; const pal = aid ? G.pal(aid) : [G.AFF[d.aff].glow, '#ffffff'];
          if ((d.bench || d.splash) && !['arrow', 'gun', 'orb'].includes(stl)) stl = 'orb';
          const ranged = ['arrow', 'gun', 'orb'].includes(stl);
          if (a && ranged) await this.ranged(a, b, stl, pal); else if (a) await this.melee(a, b, stl);
          // mede o retângulo do alvo UMA única vez ANTES de inserir nós de FX (evita forced reflows em série!)
          const br = b.getBoundingClientRect();
          const pt = [br.left + br.width / 2, br.top + br.height / 2];
          const [x, y] = pt;
          const bk = this.bloodKind(d.to);
          const bp = (G.BLOOD_PAL && G.BLOOD_PAL[bk]) || G.BLOOD_PAL.red;
          this.styledSlash(b, stl, d.aff, pal, pt); G.audio.play(stl === 'gun' ? 'hit' : 'slash');
          this.groundPulse(x, y, G.AFF[d.aff].color, d.v >= 70 ? 310 : 230, 860, 'impact');
          if (d.v > 0) {
            G.audio.play('hit'); if (d.v >= 30) G.audio.play(bp.sfx || 'blood');
            this.hitShake(b);
            G.fx.blood(x, y, bk); G.fx.sparks(x, y, [G.AFF[d.aff].glow, '#fff']);
            if (d.v >= 50) G.fx.splat(x, y, bk);
            this.decal(b, bk, br);
            this.groundBlood(x, y, d.v >= 60, bk);
            if (d.v >= 60) this.shake(d.v >= 100 ? 9 : 5);
            this.floatAt(b, '−' + d.v, 'dmg', 0, pt); if (d.weak) this.floatAt(b, t('d.weak'), 'txt', 34, pt); if (d.res) this.floatAt(b, t('d.res'), 'txt', 34, pt);
          } else { this.floatAt(b, '0', 'dmg', 0, pt); G.audio.play('cond'); }
          return this.wait(d.splash ? 240 : 500);
        }
        case 'damage': { const n = this.tokEl(d.u); if (!n) return; const br = n.getBoundingClientRect(); const pt = [br.left + br.width / 2, br.top + br.height / 2]; const bk = this.bloodKind(d.u); const bp = (G.BLOOD_PAL && G.BLOOD_PAL[bk]) || G.BLOOD_PAL.red; this.groundPulse(pt[0], pt[1], d.cond ? CC[d.cond] : bp.glow, 190, 720); if (!d.cond && d.v >= 20) this.groundBlood(pt[0], pt[1], false, bk); this.floatAt(n, '−' + d.v, 'placed', 0, pt); this.hitShake(n); G.audio.play(d.cond ? 'cond' : 'hit'); if (d.cond) this.floatAt(n, G.L(G.COND_NOUN[d.cond]), 'txt', 30, pt); return this.wait(420); }
        case 'heal': { const n = this.tokEl(d.u); if (!n || !d.v) return; const pt = this.center(n); this.floatAt(n, '+' + d.v, 'heal', 0, pt); G.fx.heal(pt[0], pt[1]); this.groundPulse(pt[0], pt[1], '#6fe3a8', 210, 780); G.audio.play('heal'); return this.wait(360); }
        case 'cond': { this.render(); const n = this.tokEl(d.u); G.audio.play('cond'); const pt = n ? this.center(n) : null; if (pt) { this.mcircleXY(pt[0], pt[1], CC[d.k]); this.floatAt(n, G.L(G.COND[d.k]), 'txt', 0, pt); G.fx.burst(pt[0], pt[1], { n: 14, color: [CC[d.k]], spd: 1.5, grav: -0.03, size: 2.2, life: 36 }); this.groundPulse(pt[0], pt[1], CC[d.k], 220, 880); } return this.wait(420); }
        case 'ko': { const n = this.tokEl(d.u); if (n) { const br = n.getBoundingClientRect(); const pt = [br.left + br.width / 2, br.top + br.height / 2]; const bk = this.bloodKind(d.u); const bp = (G.BLOOD_PAL && G.BLOOD_PAL[bk]) || G.BLOOD_PAL.red; n.classList.add('ko'); this.hitShake(n); if (G.gfxLevel() >= 2) this.pulverize(n, G.pal(g.inst[d.u].id)); else G.fx.soul(pt[0], pt[1]); G.fx.splat(pt[0], pt[1], bk); this.decal(n, bk, br); this.groundBlood(pt[0], pt[1], true, bk); this.groundPulse(pt[0], pt[1], bp.glow, 330, 1150, 'impact'); this.shake(6); } G.audio.play('ko'); return this.wait(760); }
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
        case 'sacrifice': { const n = d.u ? this.tokEl(d.u) : null; const bk = d.u ? this.bloodKind(d.u) : 'red'; const bp = (G.BLOOD_PAL && G.BLOOD_PAL[bk]) || G.BLOOD_PAL.red; G.audio.play(bp.sfx || 'blood'); G.audio.play('groan'); if (n) { const pt = this.center(n); this.groundBlood(pt[0], pt[1], true, bk); this.groundPulse(pt[0], pt[1], bp.glow, 250, 860); } return this.wait(380); }
      }
    }
    async run() {
      const s = document.getElementById('screen'); G.fill(s, this.root); s.className = '';
      document.body.classList.add('induel'); G.App.cur = 'duel';
      const arena = this.cfg.arena || G.Prog.ARENAS[0]; G.fx.ambient(null); G.audio.arenaMood = 'arena_' + arena.id; G.audio.music(G.audio.arenaMood);
      this.root.classList.add('intro'); this.render();
      const ib = el('div.introban', el('small', G.L(arena.name)), el('h2', this.g.P[this.localP].name, el('em', ' ' + t('vs') + ' '), this.g.P[1 - this.localP].name));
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
      const info = { mode: cfg.mode, win, oppMmr: cfg.players[op].mmr, oppName: cfg.players[op].name, oppAff: cfg.players[op].aff, turns: r.turns, st: g.P[me].st, reason: r.reason, conceded: r.reason === 'concede' && r.winner === op, lostPrizes: g.P[op].st.prizes, deckAff: cfg.deckAff };
      const rewards = G.Prog.recordMatch(info);
      if (rewards.essence) setTimeout(() => G.ui.toast('✦ ' + t('ess.drop')), 1200);
      (rewards.mastery || []).forEach((x, i) => setTimeout(() => G.ui.toast(t('mas.up', { c: G.cardName(x.id), l: t('mas.lv' + x.to) })), 2000 + i * 1500));
      if (this.mp) { this.mp.state = 'postmatch'; this.mp.game = null; this.mp.view = null; }
      if (cfg.mode === 'cup') { const st = G.Prog.cupGame(win === true, cfg.players[0].deck); G.App.go('cup', { last: { win: win === true, st } }); return; }
      G.App.go('results', { mode: cfg.mode, win, reason: r.reason, turns: r.turns, rewards, souls: [g.P[me].st.prizes, g.P[op].st.prizes], mp: this.mp || null });
    }
  }
  D.View = View;
  D.start = async function (cfg) {
    const ids = ['coin_sun']; const scan = (o, dep) => { if (!o || dep > 3) return; if (Array.isArray(o)) o.forEach((x) => { if (typeof x === 'string' && G.CARDS[x]) ids.push(G.CARDS[x].art); else scan(x, dep + 1); }); else if (typeof o === 'object') Object.keys(o).forEach((k) => { if (k !== 'mp') scan(o[k], dep + 1); }); }; scan(cfg, 0);
    const arenaId = (cfg.arena || G.Prog.ARENAS[0]).id;
    const work = Promise.all([G.preloadArt(ids.filter((x) => G.CARDS[x] || /^[a-z]\d/.test(x))), G.preloadArena(arenaId), G.audio.renderMood ? G.audio.renderMood('arena_' + arenaId) : null]).catch(() => { });
    await G.App.loader(1200, Promise.race([work, G.sleep(5000)])); const v = new View(cfg); D.current = v; return v.run();
  };
})(typeof window !== 'undefined' ? window : globalThis);
