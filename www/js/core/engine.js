/* Almas de Orvalon — motor de regras
   Independente de interface. A view (opcional) recebe eventos via emit().
   Controladores (humano/IA) recebem main() e ask(). */
(function (root) {
  const G = root.G;
  const CFG = G.CFG = { DECK: 40, HAND: 6, PRIZES: 4, BENCH: 4, TURN_LIMIT: 60, MAX_MARKERS: 4, MAX_UNIQUE: 1, CONT_SLOTS: 2, MAX_MULLIGAN_BONUS: 3 };
  class Abort extends Error { constructor() { super('abort'); this.abort = true; } }
  G.Abort = Abort;

  // ---------- Formatos Competitivos do Coliseu & Banlists ----------
  const L = (pt, en) => ({ pt, en });
  G.BAN_REASONS = {
    r2_22: L('Trava indefinidamente o recuo adversário, criando situações de stall sem contra-jogo.', 'Indefinitely locks opponent retreat, creating uninteractive stall loops.'),
    e1_25: L('Disrupção severa de mão nos turnos iniciais, reduzindo drasticamente o contra-jogo.', 'Severe early-turn hand disruption that sharply limits counterplay.'),
    r2_06: L('Força o descarte múltiplo da mão adversária ao nocaute, punindo excessivamente o oponente.', 'Forces heavy opponent hand discard on KO, overly punishing the opponent.'),
    e2_12: L('Remove cartas-chave da mão do oponente antes mesmo que ele possa jogá-las.', 'Strips key non-creature cards straight from the opponent’s hand before play.'),
    r1_04: L('Reduz custo de ataques de forma desproporcional em formatos de cópia única.', 'Accelerates attack costs disproportionately in single-copy formats.'),
    t1_10: L('Negação de feitiço punitiva demais em decks de cópia única.', 'Overly punishing spell negation in single-copy decks.'),
    t1_05: L('Punição em área excessiva em formatos sem criaturas Lendárias.', 'Excessive board-wide punishment in non-Legend formats.')
  };

  // Provação das Luas (rotaciona toda semana!)
  G.TRIALS = [
    {
      subId: 'pauper',
      name: L('Forja Plebeia (Pauper)', 'Commoner’s Forge (Pauper)'),
      desc: L('Apenas cartas Comuns e Incomuns! Sem Raras, Épicas ou Lendárias.', 'Common and Uncommon cards only! No Rares, Epics or Legends.'),
      rules: [
        L('Apenas raridades Comum (C) e Incomum (U).', 'Common (C) and Uncommon (U) rarities only.'),
        L('Sem criaturas Lendárias, Deuses ou cartas Raras/Épicas.', 'No Legends, Gods or Rare/Epic cards.'),
        L('Ideal para estratégia pura com evoluções e sinergias clássicas.', 'Pure strategy focused on evolutions and classic synergies.')
      ],
      rarities: ['C', 'U'],
      noLegends: true,
      noGods: true,
      bans: []
    },
    {
      subId: 'singleton',
      name: L('Selo Único (Singleton)', 'Single Seal (Singleton)'),
      desc: L('Máximo de 1 cópia de cada carta (exceto Cargas básicas), com qualquer afinidade.', 'Maximum 1 copy of each card (except basic Charges), any affinity allowed.'),
      rules: [
        L('Máximo 1 cópia de cada carta por nome (exceto Cargas básicas).', 'Maximum 1 copy of each card by name (except basic Charges).'),
        L('Qualquer combinação de afinidades liberada.', 'Any affinity combination allowed.'),
        L('Banlist ativa contra travas de mão e recuo.', 'Active banlist against hand and retreat locks.')
      ],
      singleton: true,
      bans: ['r2_22', 'e1_25']
    },
    {
      subId: 'puresteel',
      name: L('Aço Puro (Clássico)', 'Pure Steel (Classic)'),
      desc: L('Combate direto sem Deuses, sem Armadilhas e sem Marcadores.', 'Direct combat with no Gods, no Traps and no Markers.'),
      rules: [
        L('Proibidos Deuses, Armadilhas e Marcadores.', 'Gods, Traps and Markers are forbidden.'),
        L('Duelo clássico focado em criaturas, relíquias e efeitos.', 'Classic duel focused on creatures, relics and effects.'),
        L('Máximo 2 Lendas por deck para partidas equilibradas.', 'Maximum 2 Legends per deck for balanced matches.')
      ],
      noGods: true,
      noTraps: true,
      noMarkers: true,
      maxLegends: 2,
      bans: ['r2_22']
    },
    {
      subId: 'vanguard',
      name: L('Vanguarda (Sem Lendas)', 'Vanguard (No Legends)'),
      desc: L('Criaturas Lendárias estão fora — heróis e monstros comuns assumem o protagonismo!', 'Legendary creatures sit out — standard heroes and monsters take center stage!'),
      rules: [
        L('Proibidas todas as criaturas Lendárias.', 'All Legendary creatures are forbidden.'),
        L('Máximo 1 Deus por deck (regra Suprema).', 'Maximum 1 God per deck (Supreme rule).'),
        L('Banlist focada em evitar disrupção extrema.', 'Banlist focused on preventing extreme disruption.')
      ],
      noLegends: true,
      maxGods: 1,
      bans: ['e1_25', 't1_05']
    }
  ];

  G.activeTrial = function (date) {
    const d = date ? new Date(date) : new Date();
    const weekNum = Math.floor(d.getTime() / (7 * 86400000));
    const idx = ((weekNum % G.TRIALS.length) + G.TRIALS.length) % G.TRIALS.length;
    return Object.assign({ weekNum }, G.TRIALS[idx]);
  };

  G.FORMAT_ORDER = ['standard', 'expanded', 'glc', 'trial'];
  G.FORMATS = {
    standard: {
      id: 'standard',
      badge: L('Oficial', 'Official'),
      name: L('Ordem de Valcoroa', 'Valcrown Order'),
      short: L('Ordem', 'Order'),
      desc: L('Formato competitivo principal do Coliseu: limite Supremo de 1 Deus e 2 Lendas, com banlist enxuta contra travas.', 'Premier competitive format of the Coliseum: Supreme cap of 1 God & 2 Legends with a lean anti-lock banlist.'),
      eloBonus: 1.0,
      maxGods: 1,
      maxLegends: 2,
      bans: ['r2_22', 'e1_25'],
      rules: [
        L('Regra Suprema: máximo 1 carta de Deus no deck.', 'Supreme Rule: max 1 God card per deck.'),
        L('Limite de Lendas: máximo 2 criaturas Lendárias no total.', 'Legend Cap: max 2 Legendary creatures total.'),
        L('Banlist Sazonal enxuta (2 cartas de trava/disrupção banidas).', 'Lean Seasonal Banlist (2 lock/disruption cards banned).')
      ]
    },
    expanded: {
      id: 'expanded',
      badge: L('Sem Limites', 'Unrestricted'),
      name: L('Era Livre', 'Unbound Era'),
      short: L('Era Livre', 'Unbound'),
      desc: L('Combos livres sem limite extra de Lendas ou Deuses, equilibrado por uma Banlist Oficial contra travas de mão e stall.', 'Free-form combos with no extra Legend/God caps, balanced by an Official Banlist against hand-locks and stall.'),
      eloBonus: 1.05,
      bans: ['e1_25', 'r2_06', 'e2_12', 'r2_22'],
      rules: [
        L('Todas as cartas e combos liberados (regras base de 40 cartas).', 'All cards and combos allowed (standard 40-card rules).'),
        L('Banlist Oficial de Equilíbrio (4 cartas de trava/disrupção banidas).', 'Official Balance Banlist (4 hand-lock/stall cards banned).'),
        L('Bônus de +5% de Elo e Estilhaços nas vitórias.', '+5% Elo and Shards bonus on wins.')
      ]
    },
    glc: {
      id: 'glc',
      badge: L('Mono · Único', 'Mono · Single'),
      name: L('Voto de Sangue', 'Blood Oath'),
      short: L('Voto', 'Oath'),
      desc: L('Juramento de pureza de Orvalon: apenas 1 afinidade, máximo 1 cópia de cada carta (exceto Cargas) e sem Lendas ou Deuses!', 'Orvalon’s oath of purity: single affinity only, max 1 copy per card (except Charges), no Legends or Gods!'),
      eloBonus: 1.15,
      singleton: true,
      monoAff: true,
      noLegends: true,
      noGods: true,
      bans: ['r1_04', 'r2_22', 't1_10'],
      rules: [
        L('Cópia Única: máximo 1 cópia de cada carta (exceto Cargas básicas).', 'Single Copy: max 1 copy of each card (except basic Charges).'),
        L('Mono-Afinidade: todas as criaturas devem ser da mesma Afinidade.', 'Mono-Affinity: all creatures must share a single Affinity.'),
        L('Sem Almas Supremas: proibidos Deuses e criaturas Lendárias.', 'No Apex Souls: Gods and Legendary creatures are banned.'),
        L('Banlist do Voto (3 cartas) · Bônus de +15% de Elo nas vitórias!', 'Oath Banlist (3 cards) · +15% Elo bonus on wins!')
      ]
    },
    trial: {
      id: 'trial',
      badge: L('Semanal', 'Weekly'),
      name: L('Provação das Luas', 'Lunar Trial'),
      short: L('Provação', 'Trial'),
      desc: L('Evento competitivo rotativo do Coliseu: toda semana novas regras criativas colocam sua construção de decks à prova!', 'Rotating competitive Coliseum event: every week fresh deckbuilding rules test your creativity!'),
      eloBonus: 1.15,
      dynamic: true
    }
  };

  G.getFormat = function (id) {
    if (!id || id === 'free') return null;
    const base = G.FORMATS[id];
    if (!base) return null;
    if (base.dynamic) {
      const tr = G.activeTrial();
      return Object.assign({}, base, tr, {
        id: 'trial',
        trialName: tr.name,
        name: L(base.name.pt + ': ' + tr.name.pt, base.name.en + ': ' + tr.name.en),
        desc: tr.desc,
        rules: tr.rules.concat([L('Bônus de +15% de Elo e Estilhaços nas vitórias da Provação!', '+15% Elo and Shards bonus on Trial wins!')])
      });
    }
    return base;
  };

  G.isCardBanned = function (cid, formatId) {
    const fmt = G.getFormat(formatId);
    if (!fmt || !fmt.bans || !fmt.bans.length) return false;
    const b = G.baseId ? G.baseId(cid) : cid;
    return fmt.bans.includes(b) || fmt.bans.includes(cid);
  };

  G.cardFormatIssue = function (cid, formatId) {
    const fmt = G.getFormat(formatId);
    if (!fmt) return null;
    const c = G.CARDS[cid];
    if (!c) return null;
    if (G.isCardBanned(cid, formatId)) return { k: 'banned', id: cid };
    if (c.kind === 'charge') return null;
    if (fmt.noLegends && c.legend) return { k: 'noLegends', id: cid };
    if (fmt.noGods && c.kind === 'god') return { k: 'noGods', id: cid };
    if (fmt.noTraps && c.kind === 'trap') return { k: 'noTraps', id: cid };
    if (fmt.noMarkers && c.kind === 'marker') return { k: 'noMarkers', id: cid };
    if (fmt.rarities && !fmt.rarities.includes(c.rarity)) return { k: 'rarity', id: cid, rar: c.rarity };
    return null;
  };

  G.formatCopyLimit = function (c, formatId) {
    if (!c) return 0;
    if (c.kind === 'charge') return 99;
    const fmt = G.getFormat(formatId);
    let lim = G.copyLimit(c);
    if (fmt && fmt.singleton) lim = Math.min(lim, 1);
    return lim;
  };

  // ---------- Validação de deck (base + formato competitivo opcional) ----------
  G.validateDeck = function (ids, formatId) {
    const errs = [];
    if (ids.length !== CFG.DECK) errs.push({ k: 'deckSize', n: ids.length });
    const fmt = G.getFormat(formatId);
    const cnt = {};
    let markers = 0, gods = 0, legends = 0, uniques = 0;
    const crAffs = new Set();
    ids.forEach((id) => { const b = G.baseId ? G.baseId(id) : id; cnt[b] = (cnt[b] || 0) + 1; });
    Object.keys(cnt).forEach((id) => {
      const c = G.CARDS[id]; if (!c) { errs.push({ k: 'unknown', id }); return; }
      const lim = G.formatCopyLimit(c, formatId);
      if (cnt[id] > lim) errs.push({ k: fmt && fmt.singleton ? 'singleton' : 'copies', id, n: cnt[id], max: lim });
      if (c.kind === 'marker') markers += cnt[id];
      if (c.kind === 'god') gods += cnt[id];
      if (c.kind === 'unique') uniques += cnt[id];
      if (c.legend) legends += cnt[id];
      if (c.kind === 'creature') crAffs.add(c.aff);
      if (fmt) {
        const iss = G.cardFormatIssue(id, formatId);
        if (iss) errs.push(iss);
      }
    });
    if (markers > CFG.MAX_MARKERS) errs.push({ k: 'markers', n: markers });
    if (uniques > CFG.MAX_UNIQUE) errs.push({ k: 'unique', n: uniques, max: CFG.MAX_UNIQUE });
    if (!ids.some((id) => G.CARDS[id] && G.isBasicCreature(G.CARDS[id]))) errs.push({ k: 'noBasic' });
    if (fmt) {
      if (fmt.maxGods != null && gods > fmt.maxGods) errs.push({ k: 'maxGods', n: gods, max: fmt.maxGods });
      if (fmt.maxLegends != null && legends > fmt.maxLegends) errs.push({ k: 'maxLegends', n: legends, max: fmt.maxLegends });
      if (fmt.monoAff && crAffs.size > 1) errs.push({ k: 'monoAff', n: crAffs.size });
    }
    return errs;
  };

  class Game {
    constructor(o) {
      this.o = o;
      this.seed = o.seed != null ? o.seed : ((Math.random() * 4294967295) >>> 0);
      this.rng = G.rng(this.seed);
      this.view = o.view || null;
      this.ctrl = o.ctrls;
      this.mode = o.mode || 'quick';
      this.turn = 0; this.cur = 0; this.first = 0;
      this.over = false; this.winner = null; this.endReason = null;
      this.inst = {}; this.uidN = 1; this.log = [];
      this.turnEnded = false; this.busy = false; this._turnWait = null;
      this.abortP = new Promise((_, rej) => { this._abort = rej; }); this.abortP.catch(() => { });
      this.P = [0, 1].map((i) => this.makePlayer(i, o.players[i]));
      this.P.forEach((pl, i) => { pl.runes = G.runeKeys ? G.runeKeys(o.players[i].runes) : {}; pl.rs = {}; });
    }
    makePlayer(i, p) {
      const pl = {
        i, name: p.name, avatar: p.avatar, title: p.title || '', deck: [], hand: [], discard: [], prizes: [], active: null, bench: [], conts: [], banished: [], god: null, trap: null, flags: {}, mulligans: 0, pendingMk: [],
        st: { dmg: 0, kos: 0, kosAff: {}, prizes: 0, effects: [], relics: [], creatures: [], gods: [], actions: 0, traps: 0, conds: {}, heals: 0, attacks: 0, ascends: 0, maxHit: 0, turns: 0, charges: 0, retreats: 0, abilities: 0, markers: 0, legendKos: 0, minDiff: 0 }
      };
      p.deck.forEach((id) => pl.deck.push(this.newInst(id, i)));
      return pl;
    }
    newInst(id, owner) { const uid = 'u' + (this.uidN++); this.inst[uid] = { uid, id, owner }; return uid; }

    // ---------- acessores ----------
    c(u) { return G.CARDS[this.inst[u].id]; }
    I(u) { return this.inst[u]; }
    opp(p) { return 1 - p; }
    inPlay(p) { const pl = this.P[p]; return (pl.active ? [pl.active] : []).concat(pl.bench); }
    allInPlay() { return this.inPlay(this.cur).concat(this.inPlay(1 - this.cur)); }
    isActive(u) { const o = this.inst[u].owner; return this.P[o].active === u; }
    isInPlay(u) { const o = this.inst[u].owner; return this.P[o].active === u || this.P[o].bench.includes(u); }
    relic(u) { const r = this.inst[u].relic; return r ? this.c(r).r : null; }
    maxHP(u) { const c = this.c(u); const r = this.relic(u); return c.hp + (r && r.hp && (!r.only || r.only === c.aff) ? r.hp : 0); }
    hpLeft(u) { return this.maxHP(u) - (this.inst[u].dmg || 0); }
    godIs(p, g) { return !!(this.P[p] && this.P[p].god && this.c(this.P[p].god).god === g); }
    isFirstTurn(p) { return (p === this.first && this.turn === 1) || (p !== this.first && this.turn === 2); }
    hasCond(u, k) { const cs = this.inst[u].conds; return !!(cs && cs[k]); }
    anyCond(u) { const cs = this.inst[u].conds; return !!cs && Object.keys(cs).some((k) => cs[k]); }
    contsOf(p, t) { return this.P[p].conts.filter((x) => this.c(x.uid).fx.some((f) => f.t === t)).map((x) => this.c(x.uid).fx.find((f) => f.t === t)); }
    hasEff(u, k) { return (this.inst[u].effs || []).some((e) => e.k === k); }
    effMax(u, k) { return Math.max(0, ...(this.inst[u].effs || []).filter((e) => e.k === k).map((e) => e.v || 0)); }
    effSum(u, k) { return G.sum((this.inst[u].effs || []).filter((e) => e.k === k), (e) => e.v || 0); }
    attachedAffs(u) { return (this.inst[u].att || []).map((x) => this.c(x).aff); }
    discardCount(p, kind) { return this.P[p].discard.filter((u) => this.c(u).kind === kind).length; }

    abilityOf(u) { return this.c(u).ab; }
    // Doms passivos ativos (sem acumular pelo mesmo nome)
    passivesOf(p, k) {
      const seen = {}; const out = [];
      this.inPlay(p).forEach((u) => { const a = this.c(u).ab; if (a && a.k === k) { const key = a.name.pt; if (!seen[key]) { seen[key] = 1; out.push({ u, a }); } } });
      return out;
    }

    condImmune(u, k) {
      const c = this.c(u); if (c.ab && c.ab.k === 'condImmune') return true;
      const r = this.relic(u); if (r && r.condImmune && (r.condImmune === 'all' || r.condImmune.includes(k))) return true;
      if (this.contsOf(this.inst[u].owner, 'condWard').length) return true;
      return false;
    }
    // ---- runas (Quintessências — A Grande Roda dos Cinco) ----
    rk(p, k) { const r = this.P[p].runes; return r ? r[k] || 0 : 0; }
    rs(p) { return this.P[p].rs || (this.P[p].rs = {}); }
    async triggerRune(p, k, detail, u) {
      const rid = this.rk(p, k);
      if (!rid) return;
      const r = G.RUNES && G.RUNES[rid];
      this.addLog('rune', { p, id: rid, detail: detail || '' });
      await this.emit('rune', { p, id: rid, name: r ? r.name : null, detail: detail || '', u: u != null ? u : this.P[p].active });
    }
    runeTick(p, kind) {
      if (kind === 'burn') {
        if (this.rk(p, 'burnAll')) return 10;
        if (this.rk(p, 'burnFirst') && !this.rs(p).burn1) { this.rs(p).burn1 = 1; return 10; }
      }
      if (kind === 'poison') {
        if (this.rk(p, 'plagueLord')) return 10;
        if (this.rk(p, 'poisonFirst') && !this.rs(p).poison1) { this.rs(p).poison1 = 1; return 10; }
      }
      return 0;
    }
    async runePrize(q) {
      const o = 1 - q; const Sq = this.rs(q), So = this.rs(o);
      if (this.rk(q, 'harvest') && !Sq.harvest) { Sq.harvest = 1; await this.triggerRune(q, 'harvest', '+1 carta'); await this.draw(q, 1); }
      if (this.rk(o, 'lossDraw') && !So.lossDraw) { So.lossDraw = 1; await this.triggerRune(o, 'lossDraw', '+1 carta'); await this.draw(o, 1); }
      const a = this.P[o].active;
      if (this.rk(o, 'grace') && !So.grace && a) { So.grace = 1; const h = this.heal(a, 20); if (h) { await this.triggerRune(o, 'grace', '+' + h + ' PV', a); await this.emit('heal', { u: a, v: h }); } }
    }
    canBeHealed(u) { const r = this.relic(u); return !(r && r.noHeal); }

    retreatCost(u) {
      const c = this.c(u); const r = this.relic(u); const ow = this.inst[u].owner;
      if (this.rk(ow, 'freeRetreat') && !this.rs(ow).retreated) return 0;
      if (r && r.freeRetreat) return 0;
      let v = c.ret - (r && r.retreatDown ? r.retreatDown : 0) - (this.rk(ow, 'nyxFlow') ? 1 : 0);
      if (this.isActive(u) && this.contsOf(this.inst[u].owner, 'retreatDown').length) v -= 1;
      return Math.max(0, v);
    }
    attackCost(u, atk) {
      const cost = atk.cost.slice(); const r = this.relic(u);
      if (r && r.costDown) { const i = cost.lastIndexOf('neu'); if (i >= 0) cost.splice(i, 1); }
      return cost;
    }
    static canPay(affs, cost) {
      const pool = {}; affs.forEach((a) => { pool[a] = (pool[a] || 0) + 1; });
      let neu = 0;
      for (const k of cost) { if (k === 'neu') { neu++; continue; } if (pool[k]) pool[k]--; else return false; }
      return G.sum(Object.values(pool)) >= neu;
    }
    // quantas cargas faltam (mínimo) para pagar
    static missing(affs, cost) {
      const pool = {}; affs.forEach((a) => { pool[a] = (pool[a] || 0) + 1; });
      let miss = 0, neu = 0;
      for (const k of cost) { if (k === 'neu') { neu++; continue; } if (pool[k]) pool[k]--; else miss++; }
      const left = G.sum(Object.values(pool));
      return miss + Math.max(0, neu - left);
    }

    // ---------- infraestrutura ----------
    async emit(type, data) { if (this.view && this.view.ev) { const r = this.view.ev(type, data || {}, this); if (r && r.then) await Promise.race([r, this.abortP]); } }
    async sync() { await this.emit('sync'); }
    addLog(k, a) { const e = { k, t: this.turn, a: a || {} }; this.log.push(e); if (this.view && this.view.onLog) this.view.onLog(e, this); }
    async ask(p, req) {
      req.p = p;
      const r = await Promise.race([Promise.resolve(this.ctrl[p].ask(this, req)), this.abortP]);
      let res = Array.isArray(r) ? r : (r == null ? [] : [r]);
      res = res.filter((x) => req.options.includes(x));
      res = G.uniq(res);
      const max = req.max == null ? 1 : req.max; const min = req.min == null ? 1 : req.min;
      if (res.length > max) res = res.slice(0, max);
      if (res.length < min && !req.cancel) {
        // controlador não respondeu corretamente: completa com as primeiras opções (determinístico)
        for (const o of req.options) { if (res.length >= min) break; if (!res.includes(o)) res.push(o); }
      }
      return res;
    }
    async flip(label) {
      const heads = this.rng() < 0.5;
      this.addLog('coin', { heads, label });
      await this.emit('coin', { heads, label });
      return heads;
    }
    concede(p) {
      if (this.over) return;
      this.over = true; this.winner = 1 - p; this.endReason = 'concede';
      this.addLog('concede', { p });
      this._abort(new Abort());
    }

    // ---------- movimentação ----------
    removeFromZones(u) {
      for (const pl of this.P) {
        for (const z of ['deck', 'hand', 'discard', 'prizes', 'bench']) { const i = pl[z].indexOf(u); if (i >= 0) pl[z].splice(i, 1); }
        if (pl.active === u) pl.active = null;
        if (pl.god === u) pl.god = null;
        if (pl.trap === u) pl.trap = null;
        pl.conts = pl.conts.filter((x) => x.uid !== u);
      }
      for (const k in this.inst) {
        const J = this.inst[k];
        if (J.att && J.att.length) { const i = J.att.indexOf(u); if (i >= 0) J.att.splice(i, 1); }
        if (J.relic === u) J.relic = null;
        if (J.under && J.under.length) { const i = J.under.indexOf(u); if (i >= 0) J.under.splice(i, 1); }
      }
    }
    toDiscard(u) {
      const o = this.inst[u].owner; this.removeFromZones(u);
      this.clearPlay(u); this.P[o].discard.push(u);
    }
    clearPlay(u) { const I = this.inst[u]; delete I.dmg; delete I.att; delete I.relic; delete I.under; delete I.conds; delete I.effs; delete I.played; delete I.ascT; delete I.abT; delete I.rabT; delete I.inkT; }
    initPlay(u) { const I = this.inst[u]; I.dmg = 0; I.att = []; I.relic = null; I.under = []; I.conds = {}; I.effs = []; I.played = this.turn; I.ascT = -1; I.abT = -1; I.rabT = -1; I.inkT = -1; I.heat = 0; I.cooledTurn = -1; I.actedTurn = -1; }
    toHand(p, u, src) {
      this.removeFromZones(u); this.clearPlay(u); this.P[p].hand.push(u);
      if (this.c(u).kind === 'marker' && !this._setup) this.P[p].pendingMk.push(u);
    }
    async draw(p, n, src) {
      const pl = this.P[p]; let got = 0;
      for (let i = 0; i < n; i++) {
        if (!pl.deck.length) break;
        const u = pl.deck[0]; this.toHand(p, u, 'draw'); got++;
      }
      if (got) { this.addLog('draw', { p, n: got }); await this.emit('draw', { p, n: got }); }
      return got;
    }
    shuffle(p) { this.rng.shuffle(this.P[p].deck); }
    clearTurnState(u) { const I = this.inst[u]; I.conds = {}; I.effs = []; }
    switchActive(p, benchU) {
      const pl = this.P[p]; const old = pl.active;
      const i = pl.bench.indexOf(benchU); if (i < 0) return;
      if (old) { this.clearTurnState(old); pl.bench[i] = old; } else pl.bench.splice(i, 1);
      pl.active = benchU; this.clearTurnState(benchU);
    }
    applyCond(u, k, by) {
      if (!this.isActive(u)) return false;
      if (this.condImmune(u, k)) { this.addLog('immune', { u: this.inst[u].id, k }); return false; }
      const I = this.inst[u];
      if (k === 'trance' || k === 'stun' || k === 'madness') { delete I.conds.trance; delete I.conds.stun; delete I.conds.madness; }
      I.conds[k] = true;
      if (by != null) { const st = this.P[by].st; st.conds[k] = (st.conds[k] || 0) + 1; }
      this.addLog('cond', { u: this.inst[u].id, k });
      return true;
    }
    async applyCondWithTrap(u, k, by) {
      if (!this.isActive(u)) return false;
      const owner = this.inst[u].owner;
      if (k === 'poison' && by != null && by !== owner && !this.condImmune(u, k)) {
        const tr = await this.checkTrap(owner, 'onPoison', { target: u, by });
        if (tr.triggered && tr.negated) return false;
      }
      if (this.applyCond(u, k, by)) {
        await this.emit('cond', { u, k });
        return true;
      }
      return false;
    }
    heal(u, v) {
      if (!this.canBeHealed(u)) return 0;
      const I = this.inst[u]; if ((I.dmg || 0) > 0 && this.rk(I.owner, 'healFirst') && !this.rs(I.owner).heal1) { this.rs(I.owner).heal1 = 1; v += 10; } const h = Math.min(I.dmg || 0, v); I.dmg -= h;
      if (h > 0) { this.P[I.owner].st.heals += h; }
      return h;
    }
    placeDamage(u, v) { if (!this.isInPlay(u)) return; this.inst[u].dmg = (this.inst[u].dmg || 0) + v; }

    // ---------- SETUP ----------
    async drawOpening(p) {
      const pl = this.P[p]; const aside = [];
      while (pl.hand.length < CFG.HAND && pl.deck.length) {
        const u = pl.deck.shift();
        if (this.c(u).kind === 'marker') aside.push(u); else pl.hand.push(u);
      }
      aside.forEach((u) => pl.deck.push(u));
      if (aside.length) this.shuffle(p);
    }
    async drawExtraSetup(p, n) {
      const pl = this.P[p]; const aside = []; let k = 0;
      while (k < n && pl.deck.length) { const u = pl.deck.shift(); if (this.c(u).kind === 'marker') aside.push(u); else { pl.hand.push(u); k++; } }
      aside.forEach((u) => pl.deck.push(u)); if (aside.length) this.shuffle(p);
    }
    async setup() {
      this._setup = true;
      for (const p of [0, 1]) { if (!(this.o.noShuffle && this.o.noShuffle[p])) this.shuffle(p); }
      await this.emit('start');
      // moeda decide quem começa
      if (this.o.first != null) this.first = this.o.first;
      else { const h = await this.flip('first'); this.first = h ? 0 : 1; }
      this.addLog('first', { p: this.first });
      // mãos iniciais + mulligan
      for (const p of [0, 1]) {
        const pl = this.P[p];
        let guard = 0;
        while (guard++ < 50) {
          await this.drawOpening(p);
          if (pl.hand.some((u) => G.isBasicCreature(this.c(u)))) break;
          pl.mulligans++; this.addLog('mulligan', { p });
          await this.emit('mulligan', { p, cards: pl.hand.map((u) => this.inst[u].id) });
          pl.hand.forEach((u) => pl.deck.push(u)); pl.hand = []; this.shuffle(p);
        }
      }
      for (const p of [0, 1]) {
        const bonus = Math.min(this.P[1 - p].mulligans, CFG.MAX_MULLIGAN_BONUS);
        if (bonus) { await this.drawExtraSetup(p, bonus); this.addLog('mullBonus', { p, n: bonus }); }
      }
      await this.sync();
      // escolha de Ativo e Reserva
      for (const p of [0, 1]) {
        const pl = this.P[p];
        const basics = pl.hand.filter((u) => G.isBasicCreature(this.c(u)));
        const [act] = await this.ask(p, { purpose: 'setupActive', options: basics, min: 1, max: 1, from: 'hand' });
        this.removeFromZones(act); pl.active = act; this.initPlay(act); this.inst[act].played = 0; pl.st.creatures.push(this.inst[act].id);
        const rest = pl.hand.filter((u) => G.isBasicCreature(this.c(u)));
        if (rest.length) {
          const bench = await this.ask(p, { purpose: 'setupBench', options: rest, min: 0, max: CFG.BENCH, from: 'hand' });
          bench.forEach((u) => { this.removeFromZones(u); pl.bench.push(u); this.initPlay(u); this.inst[u].played = 0; pl.st.creatures.push(this.inst[u].id); });
        }
      }
      for (const p of [0, 1]) { const pl = this.P[p]; for (let i = 0; i < CFG.PRIZES && pl.deck.length; i++) pl.prizes.push(pl.deck.shift()); }
      this._setup = false;
      this.addLog('setupDone', {});
      await this.emit('setupDone');
      await this.sync();
    }

    // ---------- LOOP ----------
    async run() {
      try {
        await this.setup();
        this.cur = this.first; this.turn = 0;
        while (!this.over) {
          this.turn++;
          if (this.turn > CFG.TURN_LIMIT) { this.timeUp(); break; }
          await this.startTurn(); if (this.over) break;
          await Promise.race([Promise.resolve(this.ctrl[this.cur].main(this, this.cur)), this.abortP]);
          if (this.over) break;
          if (!this.turnEnded) this.turnEnded = true;
          await this.checkup(); if (this.over) break;
          this.cur = 1 - this.cur;
        }
      } catch (e) {
        if (!(e && e.abort)) { console.error(e); if (!this.over) { this.over = true; this.winner = null; this.endReason = 'error'; this.error = e; } }
      }
      try { await this.emit('over', { winner: this.winner, reason: this.endReason }); } catch (e) { }
      return { winner: this.winner, reason: this.endReason, turns: this.turn };
    }
    timeUp() {
      const a = this.P[0].prizes.length, b = this.P[1].prizes.length;
      this.over = true; this.endReason = 'timeup';
      this.winner = a < b ? 0 : b < a ? 1 : null;
      this.addLog('timeup', {});
    }
    async startTurn() {
      const p = this.cur, pl = this.P[p];
      pl.flags = {}; this.turnEnded = false; pl.st.turns++;
      this.addLog('turn', { p, n: this.turn });
      await this.emit('turn', { p });
      await this.returnBanished(p);
      if (!pl.deck.length) { await this.fatigue(p); if (this.over) return; }
      else await this.draw(p, 1);
      if (this.contsOf(p, 'drawExtra').length) await this.draw(p, 1);
      if (this.rk(p, 'spark') && pl.st.turns === 1) { await this.triggerRune(p, 'spark', '+1 carta'); await this.draw(p, 1); }
      if (this.rk(p, 'surge') && pl.st.turns === 2) { await this.triggerRune(p, 'surge', '+1 carta'); await this.draw(p, 1); }
      if (this.rk(p, 'arcDraw') && pl.st.turns === 3) { await this.triggerRune(p, 'arcDraw', '+1 carta'); await this.draw(p, 1); }
      { const a = pl.active; if (a && (this.inst[a].dmg || 0) > 0) {
        if (this.rk(p, 'prayer') && pl.st.turns === 2) { const h = this.heal(a, 10); if (h) { await this.triggerRune(p, 'prayer', '+' + h + ' PV', a); await this.emit('heal', { u: a, v: h }); } }
        if (this.rk(p, 'sanctuary') && pl.st.turns === 3) { const h = this.heal(a, 10); if (h) { await this.triggerRune(p, 'sanctuary', '+' + h + ' PV', a); await this.emit('heal', { u: a, v: h }); } }
        if (this.rk(p, 'dawn') && (this.inst[a].dmg || 0) >= 50 && (this.rs(p).dawn || 0) < 2) { this.rs(p).dawn = (this.rs(p).dawn || 0) + 1; const h = this.heal(a, 10); if (h) { await this.triggerRune(p, 'dawn', '+' + h + ' PV', a); await this.emit('heal', { u: a, v: h }); } }
      } }
      await this.resolveMarkers();
      if (pl.god) await this.emit('godPassive', { p, god: this.c(pl.god).god, u: pl.god, passive: true });
      await this.sync();
    }
    // Esgotamento: sem carta para comprar, o oponente pega 1 Alma (em vez de derrota imediata)
    async fatigue(p) {
      const q = 1 - p; const P = this.P[q];
      this.addLog('fatigue', { p }); await this.emit('fatigue', { p });
      if (P.prizes.length) { this.toHand(q, P.prizes[0]); P.st.prizes++; this.addLog('prize', { p: q, n: 1 }); await this.emit('prize', { p: q, n: 1 }); }
      this.updateDiff(); this.checkWin();
      if (this.over && this.winner === q && this.endReason === 'prizes') this.endReason = 'deckout';
      if (this.over) this.endTurnSignal();
    }
    waitTurnEnd() { if (this.turnEnded || this.over) return Promise.resolve(); return new Promise((r) => { this._turnWait = r; }); }
    endTurnSignal() { this.turnEnded = true; if (this._turnWait) { const r = this._turnWait; this._turnWait = null; r(); } }
    async lose(p, reason) {
      if (this.over) return;
      this.over = true; this.winner = 1 - p; this.endReason = reason;
      this.addLog('lose', { p, reason });
      this.endTurnSignal();
    }

    // ---------- LEGALIDADE ----------
    canAttach(p, chargeU, target) {
      const pl = this.P[p]; if (!pl.hand.includes(chargeU)) return false;
      const ch = this.c(chargeU); if (ch.kind !== 'charge') return false;
      if (!this.inPlay(p).includes(target)) return false;
      if (!pl.flags.attached) return true;
      return this.godIs(p, 'nyxara') && !pl.flags.nyx && ch.aff === 'ene' && this.c(target).aff === 'ene';
    }
    canBench(p, u) { const pl = this.P[p]; return pl.hand.includes(u) && G.isBasicCreature(this.c(u)) && pl.bench.length < CFG.BENCH; }
    canAscend(p, u, target) {
      const pl = this.P[p]; const c = this.c(u);
      if (!pl.hand.includes(u) || c.kind !== 'creature' || c.stage !== 1) return false;
      if (this.isFirstTurn(p)) return false;
      if (!this.inPlay(p).includes(target)) return false;
      const I = this.inst[target];
      return G.baseId(I.id) === c.from && I.played < this.turn && I.ascT !== this.turn;
    }
    canRelic(p, u, target) {
      const pl = this.P[p]; const c = this.c(u);
      if (!pl.hand.includes(u) || c.kind !== 'relic') return false;
      if (!this.inPlay(p).includes(target) || this.inst[target].relic) return false;
      if (c.r.only && this.c(target).aff !== c.r.only) return false;
      return true;
    }
    canGod(p, u) {
      const pl = this.P[p]; const c = this.c(u);
      if (!pl.hand.includes(u) || c.kind !== 'god' || pl.flags.god) return false;
      return !(pl.god && this.inst[pl.god].id === c.id);
    }
    canTrap(p, u) {
      const pl = this.P[p]; const c = this.c(u);
      return pl.hand.includes(u) && c.kind === 'trap' && !pl.trap && !pl.flags.trap;
    }
    canUnique(p, u) {
      const pl = this.P[p]; const op = this.P[1 - p]; const c = this.c(u);
      if (!pl.hand.includes(u) || c.kind !== 'unique' || pl.flags.unique) return false;
      switch (c.uq) {
        case 'heal': return this.inPlay(p).some((x) => ((this.inst[x].dmg || 0) > 0 && this.canBeHealed(x)) || this.anyCond(x));
        case 'smite': return !(p === this.first && this.turn === 1) && !!pl.active && !!op.active;
        case 'banish': return !(p === this.first && this.turn === 1) && op.bench.length > 0;
      }
      return false;
    }
    async rollD6(p, label, cardId) {
      const v = 1 + this.rng.int(6);
      this.addLog('dice', { p, v, id: cardId });
      await this.emit('dice', { p, v, label, id: cardId });
      return v;
    }
    async doUnique(p, u) {
      const pl = this.P[p]; const op = this.P[1 - p]; const c = this.c(u);
      pl.flags.unique = true;
      this.removeFromZones(u); pl.discard.push(u);
      this.addLog('unique', { p, id: c.id });
      await this.emit('reveal', { p, u });
      switch (c.uq) {
        case 'heal': {
          const opts = this.inPlay(p).filter((x) => ((this.inst[x].dmg || 0) > 0 && this.canBeHealed(x)) || this.anyCond(x));
          if (!opts.length) break;
          // Input RNG: rola o D6 ANTES de escolher o alvo (20 + 10*D6 = 30..80 PV + purifica)
          const roll = await this.rollD6(p, 'heal', c.id);
          const amt = 20 + roll * 10;
          const [t] = opts.length === 1 ? opts : await this.ask(p, { purpose: 'uniqueHeal', v: amt, options: opts, from: 'board', src: u });
          if (!t) break;
          const h = this.heal(t, amt);
          if (this.anyCond(t)) this.inst[t].conds = {};
          if (h) await this.emit('heal', { u: t, v: h });
          break;
        }
        case 'smite': {
          if (!pl.active || !op.active) break;
          const ac = this.c(pl.active);
          const maxBase = Math.max(0, ...(ac.attacks || []).map((a) => a.dmg || 0));
          const roll = await this.rollD6(p, 'smite', c.id);
          const dmg = maxBase + roll * 10;
          this.placeDamage(op.active, dmg);
          this.addLog('smiteHit', { p, id: this.inst[op.active].id, v: dmg, roll });
          await this.emit('smite', { p, to: op.active, v: dmg, roll, maxBase });
          await this.resolveKOs({ attacker: pl.active, byAttack: false });
          this._uniqueEndTurn = true;
          break;
        }
        case 'banish': {
          const opts = op.bench.concat(op.active ? [op.active] : []);
          if (!opts.length || !op.bench.length) break;
          // Input RNG + paridade corrigida: rola D6 ANTES de escolher alvo (1-2: 1t, 3-4: 2t, 5-6: 3t do oponente)
          const roll = await this.rollD6(p, 'banish', c.id);
          const oppTurns = Math.ceil(roll / 2);
          const returnTurn = this.turn + 1 + oppTurns * 2;
          const [t] = await this.ask(p, { purpose: 'uniqueBanish', turns: oppTurns, options: opts, from: 'board', src: u });
          if (!t) break;
          const wasActive = op.active === t;
          this.removeFromZones(t);
          op.banished.push({ u: t, returnTurn, owner: 1 - p });
          this.addLog('banish', { p, id: this.inst[t].id, turns: oppTurns });
          await this.emit('banish', { p, u: t, owner: 1 - p, turns: oppTurns });
          if (wasActive && op.bench.length) {
            const [pr] = await this.ask(1 - p, { purpose: 'promote', options: op.bench.slice(), from: 'board' });
            if (pr) {
              this.removeFromZones(pr); op.active = pr; this.clearTurnState(pr);
              this.addLog('promote', { p: 1 - p, id: this.inst[pr].id });
              await this.emit('promote', { p: 1 - p, u: pr });
            }
          }
          break;
        }
      }
      await this.sync();
    }
    async returnBanished(p) {
      const pl = this.P[p];
      if (!pl || !pl.banished || !pl.banished.length) return;
      const keep = [];
      let changed = false;
      for (const entry of pl.banished) {
        if (this.turn >= entry.returnTurn) {
          if (!pl.active) {
            pl.active = entry.u;
            this.addLog('banishReturn', { p, id: this.inst[entry.u].id });
            await this.emit('banishReturn', { p, u: entry.u });
            changed = true;
          } else if (pl.bench.length < CFG.BENCH) {
            pl.bench.push(entry.u);
            this.addLog('banishReturn', { p, id: this.inst[entry.u].id });
            await this.emit('banishReturn', { p, u: entry.u });
            changed = true;
          } else {
            keep.push(entry);
          }
        } else {
          keep.push(entry);
        }
      }
      pl.banished = keep;
      if (changed) await this.sync();
    }
    canAction(p, u) {
      const pl = this.P[p]; const c = this.c(u);
      if (!pl.hand.includes(u) || c.kind !== 'action' || pl.flags.action) return false;
      if (p === this.first && this.turn === 1) return false;
      const op = this.P[1 - p];
      switch (c.act) {
        case 'swapDraw': return pl.bench.length > 0;
        case 'seal': return op.bench.length > 0;
        case 'sacrifice': return pl.bench.length > 0;
        case 'draw3': return pl.deck.length > 0;
        case 'reshuffle6': return pl.deck.length + pl.hand.length > 1;
      }
      return false;
    }
    canEffect(p, u) {
      const pl = this.P[p]; const c = this.c(u);
      if (!pl.hand.includes(u) || c.kind !== 'effect') return false;
      if (c.mode === 'cont') {
        if (pl.conts.length >= CFG.CONT_SLOTS) return false;
        if (pl.conts.some((x) => this.inst[x.uid].id === c.id)) return false;
        return true;
      }
      const op = this.P[1 - p]; const mine = this.inPlay(p); const others = pl.hand.filter((x) => x !== u);
      const healable = (v) => mine.some((x) => (this.inst[x].dmg || 0) > 0 && this.canBeHealed(x));
      const discCharges = pl.discard.filter((x) => this.c(x).kind === 'charge');
      for (const f of c.fx) {
        let ok = true;
        switch (f.t) {
          case 'discardDraw': ok = others.length >= 1 && pl.deck.length > 0; break;
          case 'drawDiscard': ok = pl.deck.length > 0; break;
          case 'heal': ok = healable(); break;
          case 'healActive': ok = true; break;
          case 'healAll': ok = true; break;
          case 'cure': ok = true; break;
          case 'curePoison': ok = !!(pl.active && (this.hasCond(pl.active, 'poison') || ((this.inst[pl.active].dmg || 0) > 0 && this.canBeHealed(pl.active)))); break;
          case 'revive': ok = pl.bench.length < CFG.BENCH && pl.discard.some((x) => G.isBasicCreature(this.c(x))); break;
          case 'tempAtk': ok = !!pl.active; break;
          case 'attachDiscard': ok = discCharges.length > 0; break;
          case 'spread': ok = this.inPlay(1 - p).length > 0; break;
          case 'recover': ok = pl.discard.some((x) => this.c(x).kind === 'creature'); break;
          case 'discardOppRelic': ok = this.inPlay(1 - p).some((x) => this.inst[x].relic); break;
          case 'searchAsc': case 'searchRelic': case 'searchCharge': case 'searchBasic': case 'topLook': ok = pl.deck.length > 0; if (f.t === 'searchBasic' && f.to === 'bench') ok = ok && pl.bench.length < CFG.BENCH; break;
          case 'swapRelicHand': {
            const withR = mine.filter((x) => this.inst[x].relic);
            const handR = others.filter((x) => this.c(x).kind === 'relic');
            ok = withR.some((t) => handR.some((r) => !this.c(r).r.only || this.c(r).r.only === this.c(t).aff));
            break;
          }
          case 'swapRelicDeck': ok = pl.deck.length > 0 && mine.some((x) => this.inst[x].relic); break;
          case 'swapRelicAlly': {
            const okRel = (cr, r) => !r || !this.c(r).r.only || this.c(r).r.only === this.c(cr).aff;
            ok = mine.length >= 2 && mine.some((a) => this.inst[a].relic && mine.some((b) => b !== a && okRel(a, this.inst[b].relic) && okRel(b, this.inst[a].relic)));
            break;
          }
          case 'sealOpp': ok = !!op.active; break;
          case 'draw': ok = true; break;
          case 'switchOwn': ok = pl.bench.length > 0; break;
          case 'tempShield': ok = !!pl.active; break;
          case 'stripOpp': ok = !!op.active && (this.inst[op.active].att || []).length > 0; break;
          case 'condOpp': ok = !!op.active && !this.condImmune(op.active, f.c); break;
          case 'gustOpp': ok = op.bench.length > 0 && pl.prizes.length > op.prizes.length; break;
          case 'shuffleHands': ok = true; break;
          case 'bounceOwn': ok = pl.bench.length > 0; break;
          case 'revealHand': ok = op.hand.length > 0; break;
          case 'attachHandBench': ok = pl.bench.length > 0 && others.some((x) => this.c(x).kind === 'charge'); break;
          case 'recoverCharges': ok = discCharges.length > 0; break;
          case 'forceSwitchOpp': ok = op.bench.length > 0; break;
          case 'drawTo': ok = pl.deck.length > 0 && others.length < f.n; break;
          case 'moveCharge': ok = mine.length > 1 && mine.some((x) => (this.inst[x].att || []).length > 0); break;
          case 'tutor': ok = others.length >= 2 && pl.deck.length > 0; break;
          case 'discardGod': ok = !!op.god; break;
        }
        if (!ok) {
          // efeitos compostos: basta o efeito principal ser possível
          if (['draw', 'healActive', 'healAll', 'cure'].includes(f.t)) continue;
          return false;
        }
      }
      // cartas puramente de cura/remoção precisam de algo útil
      if (c.fx.every((f) => ['cure', 'healActive', 'healAll'].includes(f.t))) {
        const any = mine.some((x) => (this.inst[x].dmg || 0) > 0 && this.canBeHealed(x)) || (pl.active && this.anyCond(pl.active));
        if (!any) return false;
      }
      return true;
    }
    abilitySource(u) {
      // retorna {kind:'ab'|'relic', a} se a criatura tiver habilidade ativa
      const c = this.c(u); const out = [];
      if (c.ab && G.ACTIVE_ABILITIES.includes(c.ab.k)) out.push({ src: 'ab', a: c.ab });
      const r = this.relic(u); if (r && r.swapA) out.push({ src: 'relic', a: { k: 'swapA', name: this.c(this.inst[u].relic).name } });
      return out;
    }
    canAbility(p, u, src) {
      if (!this.inPlay(p).includes(u)) return false;
      const I = this.inst[u]; const pl = this.P[p]; const op = this.P[1 - p];
      const s = this.abilitySource(u).find((x) => x.src === (src || 'ab')); if (!s) return false;
      if (s.src === 'ab' && I.abT === this.turn) return false;
      if (s.src === 'relic' && I.rabT === this.turn) return false;
      const a = s.a; const mine = this.inPlay(p);
      switch (a.k) {
        case 'drawA': return pl.deck.length > 0 && (!a.needTag || mine.some((x) => x !== u && this.c(x).tags.includes(a.needTag)));
        case 'healA': return mine.some((x) => (this.inst[x].dmg || 0) > 0 && this.canBeHealed(x));
        case 'accelA': return pl.discard.some((x) => this.c(x).kind === 'charge' && this.c(x).aff === a.aff) && mine.some((x) => this.c(x).aff === a.aff);
        case 'condA': return pl.active === u && !!op.active && !this.condImmune(op.active, a.c) && !this.hasCond(op.active, a.c);
        case 'swapA': return pl.bench.includes(u) && !!pl.active;
        case 'searchA': return pl.deck.some((x) => this.c(x).kind === 'charge');
        case 'moveA': return mine.length > 1 && mine.some((x) => (this.inst[x].att || []).length > 0);
      }
      return false;
    }
    retreatBlocked(p) {
      const pl = this.P[p]; const a = pl.active; if (!a) return 'none';
      if (pl.flags.retreated) return 'once';
      if (this.hasCond(a, 'stun') || this.hasCond(a, 'trance')) return 'cond';
      if (this.hasEff(a, 'noRetreat')) return 'sealed';
      const r = this.relic(a); if (r && r.noRetreat) return 'relic';
      const oa = this.P[1 - p].active; if (oa) { const orl = this.relic(oa); if (orl && orl.lockOppRetreat) return 'bell'; }
      if (!pl.bench.length) return 'nobench';
      if ((this.inst[a].att || []).length < this.retreatCost(a)) return 'cost';
      return null;
    }
    canRetreat(p, target) { return this.retreatBlocked(p) === null && this.P[p].bench.includes(target); }
    attackBlocked(p, i) {
      const pl = this.P[p]; const a = pl.active; if (!a) return 'none';
      if (p === this.first && this.turn === 1) return 'firstTurn';
      if (this.hasCond(a, 'stun')) return 'stun';
      if (this.hasCond(a, 'trance')) return 'trance';
      if (this.hasEff(a, 'noAtk')) return 'exhausted';
      const atk = this.c(a).attacks[i]; if (!atk) return 'none';
      if (!Game.canPay(this.attachedAffs(a), this.attackCost(a, atk))) return 'cost';
      if (!this.P[1 - p].active) return 'none';
      return null;
    }
    canAttack(p, i) { return this.attackBlocked(p, i) === null; }

    isLegal(p, a) {
      switch (a.type) {
        case 'bench': return this.canBench(p, a.u);
        case 'ascend': return this.canAscend(p, a.u, a.target);
        case 'attach': return this.canAttach(p, a.u, a.target);
        case 'relic': return this.canRelic(p, a.u, a.target);
        case 'effect': return this.canEffect(p, a.u);
        case 'action': return this.canAction(p, a.u);
        case 'god': return this.canGod(p, a.u);
        case 'trap': return this.canTrap(p, a.u);
        case 'unique': return this.canUnique(p, a.u);
        case 'ability': return this.canAbility(p, a.u, a.src);
        case 'retreat': return this.canRetreat(p, a.target);
        case 'attack': return this.canAttack(p, a.i);
        case 'end': return true;
      }
      return false;
    }
    legalActions(p) {
      const out = []; const pl = this.P[p]; const mine = this.inPlay(p);
      const seen = {};
      pl.hand.forEach((u) => {
        const c = this.c(u); const key = c.id;
        if (c.kind === 'creature') {
          if (c.stage === 0 && !seen['b' + key] && this.canBench(p, u)) { seen['b' + key] = 1; out.push({ type: 'bench', u }); }
          if (c.stage === 1) mine.forEach((t) => { if (!seen['a' + key + t] && this.canAscend(p, u, t)) { seen['a' + key + t] = 1; out.push({ type: 'ascend', u, target: t }); } });
        } else if (c.kind === 'charge') {
          mine.forEach((t) => { if (!seen['c' + key + t] && this.canAttach(p, u, t)) { seen['c' + key + t] = 1; out.push({ type: 'attach', u, target: t }); } });
        } else if (c.kind === 'relic') {
          mine.forEach((t) => { if (!seen['r' + key + t] && this.canRelic(p, u, t)) { seen['r' + key + t] = 1; out.push({ type: 'relic', u, target: t }); } });
        } else if (c.kind === 'effect') { if (!seen['e' + key] && this.canEffect(p, u)) { seen['e' + key] = 1; out.push({ type: 'effect', u }); } }
        else if (c.kind === 'action') { if (!seen['x' + key] && this.canAction(p, u)) { seen['x' + key] = 1; out.push({ type: 'action', u }); } }
        else if (c.kind === 'god') { if (!seen['g' + key] && this.canGod(p, u)) { seen['g' + key] = 1; out.push({ type: 'god', u }); } }
        else if (c.kind === 'trap') { if (!seen['t' + key] && this.canTrap(p, u)) { seen['t' + key] = 1; out.push({ type: 'trap', u }); } }
        else if (c.kind === 'unique') { if (!seen['u' + key] && this.canUnique(p, u)) { seen['u' + key] = 1; out.push({ type: 'unique', u }); } }
      });
      mine.forEach((u) => this.abilitySource(u).forEach((s) => { if (this.canAbility(p, u, s.src)) out.push({ type: 'ability', u, src: s.src }); }));
      if (this.retreatBlocked(p) === null) pl.bench.forEach((t) => out.push({ type: 'retreat', target: t }));
      return out;
    }

    // ---------- EXECUÇÃO ----------
    async perform(p, a) {
      if (this.over || this.busy || p !== this.cur || this.turnEnded) return false;
      if (!this.isLegal(p, a)) return false;
      this.busy = true;
      try {
        switch (a.type) {
          case 'bench':
            await this.doBench(p, a.u);
            if (this.rk(p, 'instinct') && !this.rs(p).instinct) { this.rs(p).instinct = 1; await this.triggerRune(p, 'instinct', '+1 carta', a.u); await this.draw(p, 1); }
            if (this.rk(p, 'packKing') && !this.rs(p).packKing && this.P[p].bench.length >= 4) { this.rs(p).packKing = 1; await this.triggerRune(p, 'packKing', '+2 cartas', a.u); await this.draw(p, 2); }
            break;
          case 'ascend': await this.doAscend(p, a.u, a.target); break;
          case 'attach': await this.doAttach(p, a.u, a.target); break;
          case 'relic': await this.doRelic(p, a.u, a.target); break;
          case 'effect': await this.doEffect(p, a.u); break;
          case 'action': await this.doAction(p, a.u); break;
          case 'god': await this.doGod(p, a.u); break;
          case 'trap': await this.doTrap(p, a.u); break;
          case 'unique': await this.doUnique(p, a.u); break;
          case 'ability': await this.doAbility(p, a.u, a.src); break;
          case 'retreat': await this.doRetreat(p, a.target); break;
          case 'attack': await this.doAttack(p, a.i); break;
          case 'end': this.addLog('endTurn', { p }); break;
        }
        if (!this.over) { await this.resolveKOs(null); }
        if (!this.over) await this.resolveMarkers();
        if (!this.over) await this.sync();
      } finally { this.busy = false; }
      if (a.type === 'attack' || a.type === 'end' || this._uniqueEndTurn) { this._uniqueEndTurn = false; this.endTurnSignal(); }
      if (this.over) this.endTurnSignal();
      return true;
    }

    async doBench(p, u) {
      const pl = this.P[p]; this.removeFromZones(u); pl.bench.push(u); this.initPlay(u);
      pl.st.creatures.push(this.inst[u].id);
      this.addLog('bench', { p, id: this.inst[u].id });
      await this.emit('play', { p, u, to: 'bench' }); await this.sync();
      const ab = this.c(u).ab;
      if (ab && ab.k === 'enterDraw') { await this.draw(p, ab.n); }
      if (ab && ab.k === 'enterSearch') {
        const opts = pl.deck.filter((x) => G.isBasicCreature(this.c(x)));
        const pick = await this.ask(p, { purpose: 'searchBasic', options: opts, min: 0, max: 1, from: 'deck', src: u, showAll: true });
        pick.forEach((x) => this.toHand(p, x)); this.shuffle(p); await this.emit('shuffle', { p });
      }
      await this.checkTrap(1 - p, 'onBench', { target: u, actor: p });
    }
    async doAscend(p, u, target) {
      const pl = this.P[p]; const old = this.inst[target];
      this.removeFromZones(u);
      const I = this.inst[u];
      I.dmg = old.dmg; I.att = old.att; I.relic = old.relic; I.under = (old.under || []).concat([target]);
      I.conds = {}; I.effs = []; I.played = old.played; I.ascT = this.turn; I.abT = -1; I.rabT = -1; I.inkT = old.inkT;
      if (pl.active === target) pl.active = u; else pl.bench[pl.bench.indexOf(target)] = u;
      const keepUnder = I.under;
      old.dmg = undefined; old.att = undefined; old.relic = undefined; old.under = undefined; old.conds = undefined; old.effs = undefined;
      I.under = keepUnder;
      pl.st.ascends++; pl.st.creatures.push(I.id);
      this.addLog('ascend', { p, from: old.id, id: I.id });
      await this.emit('ascend', { p, u, from: target }); await this.sync();
      await this.checkTrap(1 - p, 'onAscend', { target: u, actor: p });
    }
    async doAttach(p, u, target) {
      const pl = this.P[p];
      const usedNyx = !!pl.flags.attached;
      if (usedNyx) pl.flags.nyx = true; else pl.flags.attached = true;
      this.removeFromZones(u); this.inst[target].att.push(u); pl.st.charges++;
      const ch = this.c(u);
      this.addLog('attach', { p, id: ch.id, to: this.inst[target].id });
      await this.emit('attach', { p, u, target });
      if (usedNyx && pl.god) await this.emit('godPassive', { p, god: 'nyxara', u: pl.god, target });
      const tr = await this.checkTrap(1 - p, 'onAttach', { chargeU: u, target, actor: p });
      if (!tr.triggered && ch.aff === 'neu' && this.c(target).aff === 'pri') this.heal(target, 10);
      const r = this.relic(target);
      if (r && r.attachDraw && this.inst[target].inkT !== this.turn) { this.inst[target].inkT = this.turn; await this.draw(p, 1); }
      await this.sync();
    }
    async doRelic(p, u, target) {
      const pl = this.P[p]; this.removeFromZones(u); this.inst[target].relic = u;
      pl.st.relics.push(this.inst[u].id);
      this.addLog('relic', { p, id: this.inst[u].id, to: this.inst[target].id });
      await this.emit('relic', { p, u, target }); await this.sync();
      const tr = await this.checkTrap(1 - p, 'onEquip', { equipU: u, target, kind: 'relic', actor: p });
      if (tr.negated) { await this.sync(); return; }
      const r = this.c(u).r;
      switch (r.onAttach) {
        case 'draw2': await this.draw(p, 2); break;
        case 'cureHeal40': this.inst[target].conds = {}; this.heal(target, 40); break;
        case 'searchChargeAttach': {
          const opts = pl.deck.filter((x) => this.c(x).kind === 'charge');
          const pick = await this.ask(p, { purpose: 'searchChargeFor', options: opts, min: 0, max: 1, from: 'deck', src: target, showAll: true });
          pick.forEach((x) => { this.removeFromZones(x); this.inst[target].att.push(x); });
          this.shuffle(p); await this.emit('shuffle', { p }); break;
        }
        case 'topLook3': await this.topLook(p, 3); break;
      }
    }
    async doGod(p, u) {
      const pl = this.P[p]; pl.flags.god = true;
      if (pl.god) this.toDiscard(pl.god);
      this.removeFromZones(u); pl.god = u;
      pl.st.gods.push(this.inst[u].id);
      this.addLog('god', { p, id: this.inst[u].id });
      await this.emit('god', { p, u }); await this.sync();
      await this.checkTrap(1 - p, 'onEquip', { equipU: u, kind: 'god', actor: p });
    }
    async doTrap(p, u) {
      const pl = this.P[p]; pl.flags.trap = true;
      this.removeFromZones(u); pl.trap = u;
      pl.st.traps = (pl.st.traps || 0) + 1;
      this.addLog('trapSet', { p });
      await this.emit('trapSet', { p, u }); await this.sync();
    }
    async checkTrap(defP, trigger, ctx) {
      if (this.over || this.cur === defP) return { triggered: false };
      const pl = this.P[defP]; const op = this.P[1 - defP];
      if (!pl || !pl.trap) return { triggered: false };
      const tu = pl.trap; const tc = this.c(tu);
      if (!tc || tc.kind !== 'trap' || tc.trig !== trigger) return { triggered: false };
      const f = tc.fx || {};
      // Pré-condições para não desperdiçar a Armadilha
      if (trigger === 'onAttack' && f.minDmg && (ctx.dmg || 0) < f.minDmg) return { triggered: false };
      if (trigger === 'onAttach' && f.steal && !pl.active) return { triggered: false };
      // Dispara a Armadilha!
      this.toDiscard(tu);
      this.addLog('trapTrigger', { p: defP, id: tc.id });
      await this.emit('trapTrigger', { p: defP, u: tu, id: tc.id });
      const res = { triggered: true, negated: false, dmg: ctx.dmg };
      if (trigger === 'onAttack') {
        if (f.negate) res.dmg = 0;
        if (f.red) res.dmg = Math.max(0, (res.dmg || 0) - f.red);
        if (f.reflectHalf && ctx.att && this.isInPlay(ctx.att)) {
          const ref = Math.max(10, Math.floor((ctx.dmg || 0) / 2 / 10) * 10);
          this.placeDamage(ctx.att, ref); await this.emit('damage', { u: ctx.att, v: ref, placed: true });
        }
        if (f.back && ctx.att && this.isInPlay(ctx.att)) {
          this.placeDamage(ctx.att, f.back); await this.emit('damage', { u: ctx.att, v: f.back, placed: true });
        }
        if (f.backBench && op.bench.length) {
          for (const bx of op.bench.slice()) { this.placeDamage(bx, f.backBench); await this.emit('damage', { u: bx, v: f.backBench, placed: true }); }
        }
        if (f.cond && ctx.att && this.isInPlay(ctx.att) && this.applyCond(ctx.att, f.cond, defP)) {
          await this.emit('cond', { u: ctx.att, k: f.cond });
        }
        if (f.seal && ctx.att && this.isInPlay(ctx.att)) {
          this.inst[ctx.att].effs.push({ k: 'noRetreat', exp: this.turn + 2 });
        }
      } else if (trigger === 'onAttach') {
        if (f.strip && ctx.chargeU && ctx.target && this.isInPlay(ctx.target)) {
          this.toDiscard(ctx.chargeU);
          this.addLog('strip', { id: this.inst[ctx.chargeU].id, from: this.inst[ctx.target].id });
          await this.emit('strip', { u: ctx.target, n: 1 });
          if (f.dmg) { this.placeDamage(ctx.target, f.dmg); await this.emit('damage', { u: ctx.target, v: f.dmg, placed: true }); }
        } else if (f.steal && ctx.chargeU && pl.active) {
          this.removeFromZones(ctx.chargeU); this.inst[pl.active].att.push(ctx.chargeU);
          this.addLog('steal', { p: defP, id: this.inst[ctx.chargeU].id, from: this.inst[ctx.target].id, to: this.inst[pl.active].id });
          await this.emit('attach', { p: defP, u: ctx.chargeU, target: pl.active, from: ctx.target, steal: true });
        }
      } else if (trigger === 'onAscend') {
        if (ctx.target && this.isInPlay(ctx.target)) {
          const isAct = this.isActive(ctx.target);
          const dv = (!isAct && f.benchDmg) ? f.benchDmg : (f.dmg || 30);
          this.placeDamage(ctx.target, dv); await this.emit('damage', { u: ctx.target, v: dv, placed: true });
          if (f.stunOrPoison && isAct && this.applyCond(ctx.target, 'stun', defP)) await this.emit('cond', { u: ctx.target, k: 'stun' });
          if (f.strip && (this.inst[ctx.target].att || []).length) await this.stripOne(defP, ctx.target);
        }
      } else if (trigger === 'onSpell') {
        if (f.negate) res.negated = true;
        if (f.oppActiveDmg && op.active) { this.placeDamage(op.active, f.oppActiveDmg); await this.emit('damage', { u: op.active, v: f.oppActiveDmg, placed: true }); }
        if (f.draw) await this.draw(defP, f.draw);
      } else if (trigger === 'onKO') {
        if (f.back && ctx.attacker && this.isInPlay(ctx.attacker)) { this.placeDamage(ctx.attacker, f.back); await this.emit('damage', { u: ctx.attacker, v: f.back, placed: true }); }
        if (f.draw) await this.draw(defP, f.draw);
        if (f.revive) {
          const opts = pl.discard.filter((x) => G.isBasicCreature(this.c(x)));
          if (opts.length && pl.bench.length < CFG.BENCH) {
            const [t] = await this.ask(defP, { purpose: 'revive', options: opts, from: 'discard' });
            if (t) { this.removeFromZones(t); pl.bench.push(t); this.initPlay(t); await this.emit('play', { p: defP, u: t, to: 'bench', from: 'discard' }); }
          } else if (f.fallbackDraw) {
            await this.draw(defP, f.fallbackDraw);
          }
        }
      } else if (trigger === 'onBench') {
        if (f.dmg && ctx.target && this.isInPlay(ctx.target)) { this.placeDamage(ctx.target, f.dmg); await this.emit('damage', { u: ctx.target, v: f.dmg, placed: true }); }
        if (f.draw) await this.draw(defP, f.draw);
      } else if (trigger === 'onEquip') {
        if (f.negate && ctx.equipU) {
          res.negated = true;
          this.toDiscard(ctx.equipU);
          if (ctx.kind === 'relic') await this.emit('discardRelic', { u: ctx.target });
          if (ctx.kind === 'god') await this.emit('godGone', { p: 1 - defP, u: ctx.equipU });
        }
        if (f.oppActiveDmg && op.active) { this.placeDamage(op.active, f.oppActiveDmg); await this.emit('damage', { u: op.active, v: f.oppActiveDmg, placed: true }); }
      } else if (trigger === 'onPoison') {
        if (f.reverse) {
          res.negated = true;
          if (op.active && this.applyCond(op.active, 'poison', defP)) {
            await this.emit('cond', { u: op.active, k: 'poison' });
          }
        }
      }
      await this.sync();
      return res;
    }
    async doRetreat(p, target) {
      const pl = this.P[p]; const a = pl.active; const cost = this.retreatCost(a); this.rs(p).retreated = 1;
      const disc = this.chooseChargesToDiscard(a, cost);
      disc.forEach((x) => this.toDiscard(x));
      const r = this.relic(a);
      pl.flags.retreated = true; pl.st.retreats++;
      this.switchActive(p, target);
      if (r && r.retreatHeal) this.heal(a, r.retreatHeal);
      this.addLog('retreat', { p, id: this.inst[a].id, to: this.inst[target].id, n: cost });
      await this.emit('retreat', { p, from: a, to: target }); await this.sync();
    }
    async stripOne(p, target) {
      const att = (this.inst[target].att || []).slice(); if (!att.length) return;
      const uniqIds = G.uniq(att.map((x) => this.inst[x].id));
      const [d] = uniqIds.length === 1 ? [att[0]] : await this.ask(p, { purpose: 'stripWhich', options: att, from: 'list', src: target });
      if (d) { this.toDiscard(d); this.addLog('strip', { id: this.inst[d].id, from: this.inst[target].id }); await this.emit('strip', { u: target, n: 1 }); }
    }
    // descarte automático de Cargas: Neutras -> afinidade diferente -> demais
    chooseChargesToDiscard(u, n, aff) {
      const att = (this.inst[u].att || []).slice(); const myAff = this.c(u).aff;
      const pool = aff ? att.filter((x) => this.c(x).aff === aff) : att;
      const rank = (x) => { const a = this.c(x).aff; if (a === 'neu') return 0; if (a !== myAff) return 1; return 2; };
      return pool.sort((x, y) => rank(x) - rank(y)).slice(0, n);
    }

    async doAbility(p, u, src) {
      src = src || 'ab';
      const I = this.inst[u]; const pl = this.P[p]; const op = this.P[1 - p];
      const s = this.abilitySource(u).find((x) => x.src === src); const a = s.a;
      if (src === 'ab') I.abT = this.turn; else I.rabT = this.turn;
      pl.st.abilities++;
      this.addLog('ability', { p, id: I.id, name: a.name });
      await this.emit('ability', { p, u, a });
      const mine = this.inPlay(p);
      switch (a.k) {
        case 'drawA': await this.draw(p, 1); break;
        case 'healA': {
          const opts = mine.filter((x) => (this.inst[x].dmg || 0) > 0 && this.canBeHealed(x));
          const [t] = await this.ask(p, { purpose: 'heal', v: a.v, options: opts, from: 'board', src: u });
          const h = this.heal(t, a.v); await this.emit('heal', { u: t, v: h }); break;
        }
        case 'accelA': {
          const charges = pl.discard.filter((x) => this.c(x).kind === 'charge' && this.c(x).aff === a.aff);
          const opts = mine.filter((x) => this.c(x).aff === a.aff);
          const [t] = await this.ask(p, { purpose: 'attachTo', aff: a.aff, options: opts, from: 'board', src: u });
          const ch = charges[0]; this.removeFromZones(ch); this.inst[t].att.push(ch); this.placeDamage(t, 10);
          await this.emit('attach', { p, u: ch, target: t, from: 'discard' }); await this.emit('damage', { u: t, v: 10, placed: true }); break;
        }
        case 'condA': await this.applyCondWithTrap(op.active, a.c, p); break;
        case 'swapA': this.switchActive(p, u); await this.emit('switch', { p }); break;
        case 'searchA': {
          const opts = pl.deck.filter((x) => this.c(x).kind === 'charge');
          const pick = await this.ask(p, { purpose: 'searchCharge', options: opts, min: 0, max: 1, from: 'deck', src: u, showAll: true });
          pick.forEach((x) => this.toHand(p, x)); this.shuffle(p); await this.emit('shuffle', { p }); break;
        }
        case 'moveA': await this.moveChargeFlow(p, u); break;
      }
      await this.sync();
    }
    async moveChargeFlow(p, src) {
      const mine = this.inPlay(p);
      const fromOpts = mine.filter((x) => (this.inst[x].att || []).length > 0);
      const [from] = await this.ask(p, { purpose: 'moveFrom', options: fromOpts, from: 'board', src });
      const [ch] = await this.ask(p, { purpose: 'moveWhich', options: this.inst[from].att.slice(), from: 'list', src: from });
      const toOpts = mine.filter((x) => x !== from);
      const [to] = await this.ask(p, { purpose: 'moveTo', options: toOpts, from: 'board', src: from, charge: ch });
      const i = this.inst[from].att.indexOf(ch); if (i >= 0) this.inst[from].att.splice(i, 1);
      this.inst[to].att.push(ch);
      this.addLog('move', { p, id: this.inst[ch].id, from: this.inst[from].id, to: this.inst[to].id });
      await this.emit('attach', { p, u: ch, target: to, from: from });
    }
    async topLook(p, n) {
      const pl = this.P[p]; const top = pl.deck.slice(0, n);
      if (!top.length) return;
      const pick = await this.ask(p, { purpose: 'topLook', options: top, min: 1, max: 1, from: 'deck', showAll: true });
      pick.forEach((x) => this.toHand(p, x)); this.shuffle(p); await this.emit('shuffle', { p });
    }

    // ---------- EFEITOS ----------
    async doEffect(p, u) {
      const pl = this.P[p]; const c = this.c(u); const op = this.P[1 - p];
      pl.st.effects.push(c.id);
      this.removeFromZones(u);
      this.addLog('effect', { p, id: c.id });
      if (c.mode === 'cont') {
        await this.emit('reveal', { p, u, cont: true });
        const tr = await this.checkTrap(1 - p, 'onSpell', { spellU: u, actor: p });
        if (tr.negated) { pl.discard.push(u); await this.sync(); return; }
        pl.conts.push({ uid: u, exp: this.turn + 2 });
        if (c.fx.some((f) => f.t === 'condWard')) this.inPlay(p).forEach((x) => { this.inst[x].conds = {}; });
        await this.sync(); return;
      }
      pl.discard.push(u);
      await this.emit('reveal', { p, u });
      const tr = await this.checkTrap(1 - p, 'onSpell', { spellU: u, actor: p });
      if (tr.negated) { await this.sync(); return; }
      for (const f of c.fx) { if (this.over) break; await this.resolveEffectFx(p, f, u); }
      await this.sync();
    }
    async resolveEffectFx(p, f, srcU) {
      const pl = this.P[p]; const op = this.P[1 - p]; const mine = this.inPlay(p);
      switch (f.t) {
        case 'discardDraw': {
          const [d] = await this.ask(p, { purpose: 'discardHand', options: pl.hand.slice(), min: 1, max: 1, from: 'hand' });
          if (d) this.toDiscard(d); await this.draw(p, f.n); break;
        }
        case 'drawDiscard': {
          await this.draw(p, f.n); await this.resolveMarkers();
          if (pl.hand.length) { const [d] = await this.ask(p, { purpose: 'discardHand', options: pl.hand.slice(), min: 1, max: 1, from: 'hand' }); if (d) this.toDiscard(d); }
          break;
        }
        case 'heal': {
          const opts = mine.filter((x) => (this.inst[x].dmg || 0) > 0 && this.canBeHealed(x)); if (!opts.length) break;
          const [t] = await this.ask(p, { purpose: 'heal', v: f.v, options: opts, from: 'board' });
          const h = this.heal(t, f.v); await this.emit('heal', { u: t, v: h });
          if (f.cost === 'charge' && this.inst[t].att.length) { const [d] = this.chooseChargesToDiscard(t, 1); if (d) { this.toDiscard(d); this.addLog('strip', { id: this.inst[d].id, from: this.inst[t].id }); await this.emit('strip', { u: t, n: 1 }); } }
          break;
        }
        case 'healActive': if (pl.active) { const h = this.heal(pl.active, f.v); await this.emit('heal', { u: pl.active, v: h }); } break;
        case 'healAll': for (const x of mine) { const h = this.heal(x, f.v); if (h) await this.emit('heal', { u: x, v: h }); } break;
        case 'cure': if (pl.active) this.inst[pl.active].conds = {}; break;
        case 'curePoison': {
          if (!pl.active) break;
          const wasP = this.hasCond(pl.active, 'poison');
          if (wasP) { delete this.inst[pl.active].conds.poison; this.addLog('condEnd', { u: this.inst[pl.active].id, k: 'poison' }); }
          const hv = (f.v || 30) + (wasP ? (f.bonus || 0) : 0);
          const h = this.heal(pl.active, hv);
          if (h) await this.emit('heal', { u: pl.active, v: h });
          break;
        }
        case 'revive': {
          const opts = pl.discard.filter((x) => G.isBasicCreature(this.c(x))); if (!opts.length || pl.bench.length >= CFG.BENCH) break;
          const [t] = await this.ask(p, { purpose: 'revive', options: opts, from: 'discard' });
          this.removeFromZones(t); pl.bench.push(t); this.initPlay(t);
          await this.emit('play', { p, u: t, to: 'bench', from: 'discard' });
          if (f.charge) {
            const ch = pl.discard.filter((x) => this.c(x).kind === 'charge');
            if (ch.length) { const [cc] = await this.ask(p, { purpose: 'reviveCharge', options: ch, from: 'discard', src: t }); if (cc) { this.removeFromZones(cc); this.inst[t].att.push(cc); } }
          }
          break;
        }
        case 'tempAtk': if (pl.active) this.inst[pl.active].effs.push({ k: 'atk', v: f.v, exp: this.turn }); break;
        case 'attachDiscard': {
          const ch = pl.discard.filter((x) => this.c(x).kind === 'charge'); if (!ch.length) break;
          const [t] = await this.ask(p, { purpose: 'attachTo', options: mine.slice(), from: 'board' });
          const picks = await this.ask(p, { purpose: 'pickCharges', options: ch, min: 1, max: Math.min(f.n, ch.length), from: 'discard', src: t });
          picks.forEach((x) => { this.removeFromZones(x); this.inst[t].att.push(x); });
          await this.emit('attach', { p, u: picks[0], target: t, from: 'discard' });
          if (f.dmg) { this.placeDamage(t, f.dmg); await this.emit('damage', { u: t, v: f.dmg, placed: true }); }
          break;
        }
        case 'spread': for (const x of this.inPlay(1 - p)) { this.placeDamage(x, f.v); await this.emit('damage', { u: x, v: f.v, placed: true }); } break;
        case 'recover': {
          const opts = pl.discard.filter((x) => this.c(x).kind === 'creature');
          const picks = await this.ask(p, { purpose: 'recover', options: opts, min: 1, max: Math.min(f.n, opts.length), from: 'discard' });
          picks.forEach((x) => this.toHand(p, x)); break;
        }
        case 'discardOppRelic': {
          const opts = this.inPlay(1 - p).filter((x) => this.inst[x].relic);
          const [t] = await this.ask(p, { purpose: 'discardOppRelic', options: opts, from: 'board' });
          const r = this.inst[t].relic; this.inst[t].relic = null; this.P[1 - p].discard.push(r);
          await this.emit('discardRelic', { u: t }); break;
        }
        case 'searchAsc': case 'searchRelic': case 'searchCharge': case 'searchBasic': {
          let opts;
          if (f.t === 'searchAsc') opts = pl.deck.filter((x) => this.c(x).kind === 'creature' && this.c(x).stage === 1);
          else if (f.t === 'searchRelic') opts = pl.deck.filter((x) => this.c(x).kind === 'relic');
          else if (f.t === 'searchCharge') opts = pl.deck.filter((x) => this.c(x).kind === 'charge');
          else opts = pl.deck.filter((x) => G.isBasicCreature(this.c(x)));
          const max = f.t === 'searchCharge' ? f.n : 1;
          const picks = await this.ask(p, { purpose: f.t, to: f.to, options: opts, min: 0, max, from: 'deck', showAll: true });
          for (const x of picks) {
            if (f.t === 'searchBasic' && f.to === 'bench') { if (pl.bench.length < CFG.BENCH) { this.removeFromZones(x); pl.bench.push(x); this.initPlay(x); await this.emit('play', { p, u: x, to: 'bench', from: 'deck' }); } }
            else this.toHand(p, x);
          }
          this.shuffle(p); await this.emit('shuffle', { p }); break;
        }
        case 'swapRelicHand': {
          const handR = pl.hand.filter((x) => this.c(x).kind === 'relic');
          const targets = mine.filter((t) => this.inst[t].relic && handR.some((r) => !this.c(r).r.only || this.c(r).r.only === this.c(t).aff));
          if (!targets.length) break;
          const [target] = targets.length === 1 ? targets : await this.ask(p, { purpose: 'swapRelicTarget', options: targets, from: 'board' });
          if (!target) break;
          const compat = handR.filter((r) => !this.c(r).r.only || this.c(r).r.only === this.c(target).aff);
          if (!compat.length) break;
          const [newR] = compat.length === 1 ? compat : await this.ask(p, { purpose: 'swapRelicHand', options: compat, from: 'hand', src: target });
          if (!newR) break;
          const oldR = this.inst[target].relic;
          this.inst[target].relic = null;
          if (oldR) this.toHand(p, oldR);
          await this.doRelic(p, newR, target);
          break;
        }
        case 'swapRelicDeck': {
          const targets = mine.filter((t) => this.inst[t].relic);
          if (!targets.length || !pl.deck.length) break;
          const [target] = targets.length === 1 ? targets : await this.ask(p, { purpose: 'swapRelicTarget', options: targets, from: 'board' });
          if (!target) break;
          const compat = pl.deck.filter((x) => this.c(x).kind === 'relic' && (!this.c(x).r.only || this.c(x).r.only === this.c(target).aff));
          const [newR] = await this.ask(p, { purpose: 'swapRelicDeck', options: compat, min: 0, max: 1, from: 'deck', src: target, showAll: true });
          if (newR) {
            const oldR = this.inst[target].relic;
            this.inst[target].relic = null;
            if (oldR) { this.removeFromZones(oldR); pl.deck.push(oldR); }
            this.shuffle(p); await this.emit('shuffle', { p });
            await this.doRelic(p, newR, target);
          } else {
            this.shuffle(p); await this.emit('shuffle', { p });
          }
          break;
        }
        case 'swapRelicAlly': {
          const okRel = (cr, r) => !r || !this.c(r).r.only || this.c(r).r.only === this.c(cr).aff;
          const holders = mine.filter((a) => this.inst[a].relic && mine.some((b) => b !== a && okRel(a, this.inst[b].relic) && okRel(b, this.inst[a].relic)));
          if (!holders.length) break;
          const [a] = holders.length === 1 ? holders : await this.ask(p, { purpose: 'swapRelicAllyA', options: holders, from: 'board' });
          if (!a) break;
          const allies = mine.filter((b) => b !== a && okRel(a, this.inst[b].relic) && okRel(b, this.inst[a].relic));
          if (!allies.length) break;
          const [b] = allies.length === 1 ? allies : await this.ask(p, { purpose: 'swapRelicAllyB', options: allies, from: 'board', src: a });
          if (!b) break;
          const ra = this.inst[a].relic, rb = this.inst[b].relic;
          this.inst[a].relic = rb || null;
          this.inst[b].relic = ra || null;
          if (ra) await this.emit('relic', { p, u: ra, target: b });
          if (rb) await this.emit('relic', { p, u: rb, target: a });
          await this.sync();
          break;
        }
        case 'topLook': await this.topLook(p, f.n); break;
        case 'tutor': {
          const opts = pl.hand.slice();
          const ds = await this.ask(p, { purpose: 'discardHand', options: opts, min: 2, max: 2, from: 'hand', n: 2 });
          ds.forEach((x) => this.toDiscard(x));
          const pick = await this.ask(p, { purpose: 'tutor', options: pl.deck.slice(), min: 0, max: 1, from: 'deck', showAll: true });
          pick.forEach((x) => this.toHand(p, x)); this.shuffle(p); await this.emit('shuffle', { p }); break;
        }
        case 'sealOpp': if (op.active) this.inst[op.active].effs.push({ k: 'noRetreat', exp: this.turn + 1 }); break;
        case 'draw': await this.draw(p, f.n); break;
        case 'drawTo': { const n = f.n - pl.hand.length; if (n > 0) await this.draw(p, n); break; }
        case 'switchOwn': {
          if (!pl.bench.length) break;
          const old = pl.active;
          const [t] = await this.ask(p, { purpose: 'switchOwn', options: pl.bench.slice(), from: 'board' });
          this.switchActive(p, t); if (f.heal && old) this.heal(old, f.heal);
          await this.emit('switch', { p }); break;
        }
        case 'tempShield': if (pl.active) this.inst[pl.active].effs.push({ k: 'guard', v: f.v, exp: this.turn + 1 }); break;
        case 'stripOpp': {
          if (!op.active || !this.inst[op.active].att.length) break;
          if (f.coin && !(await this.flip('strip'))) break;
          await this.stripOne(p, op.active); break;
        }
        case 'condOpp': if (op.active) await this.applyCondWithTrap(op.active, f.c, p); break;
        case 'gustOpp': {
          if (!op.bench.length) break;
          const [t] = await this.ask(p, { purpose: 'gust', options: op.bench.slice(), from: 'board' });
          this.switchActive(1 - p, t); await this.emit('switch', { p: 1 - p }); break;
        }
        case 'forceSwitchOpp': {
          if (!op.bench.length) break;
          const [t] = await this.ask(1 - p, { purpose: 'forcedSwitch', options: op.bench.slice(), from: 'board' });
          this.switchActive(1 - p, t); await this.emit('switch', { p: 1 - p }); break;
        }
        case 'shuffleHands': {
          for (const q of [p, 1 - p]) { const P = this.P[q]; P.hand.slice().forEach((x) => { this.removeFromZones(x); P.deck.push(x); }); P.pendingMk = []; this.shuffle(q); }
          await this.emit('shuffle', { p }); await this.emit('shuffle', { p: 1 - p });
          await this.draw(p, f.self); await this.draw(1 - p, f.opp); break;
        }
        case 'bounceOwn': {
          const [t] = await this.ask(p, { purpose: 'bounceOwn', options: pl.bench.slice(), from: 'board' });
          const I = this.inst[t]; const attached = (I.att || []).concat(I.relic ? [I.relic] : []).concat(I.under || []);
          attached.forEach((x) => this.toHand(this.inst[x].owner, x)); this.toHand(p, t);
          await this.emit('bounce', { p, u: t }); break;
        }
        case 'revealHand': {
          const opts = op.hand.filter((x) => this.c(x).kind !== 'creature');
          await this.emit('revealHand', { p, target: 1 - p });
          if (!opts.length) { await this.ask(p, { purpose: 'viewOnly', options: op.hand.slice(), min: 0, max: 0, from: 'opphand', showAll: true, cancel: true }); break; }
          const [t] = await this.ask(p, { purpose: 'revealHand', options: opts, from: 'opphand', showAll: true, all: op.hand.slice() });
          if (t) { this.toDiscard(t); this.addLog('discarded', { p: 1 - p, id: this.inst[t].id }); }
          break;
        }
        case 'attachHandBench': {
          const chs = pl.hand.filter((x) => this.c(x).kind === 'charge'); if (!chs.length || !pl.bench.length) break;
          const [ch] = await this.ask(p, { purpose: 'pickHandCharge', options: chs, from: 'hand' });
          const [t] = await this.ask(p, { purpose: 'attachTo', options: pl.bench.slice(), from: 'board', charge: ch });
          this.removeFromZones(ch); this.inst[t].att.push(ch);
          if (this.c(ch).aff === 'neu' && this.c(t).aff === 'pri') this.heal(t, 10);
          await this.emit('attach', { p, u: ch, target: t }); break;
        }
        case 'recoverCharges': {
          const opts = pl.discard.filter((x) => this.c(x).kind === 'charge');
          const picks = await this.ask(p, { purpose: 'recoverCharges', options: opts, min: 1, max: Math.min(f.n, opts.length), from: 'discard' });
          picks.forEach((x) => this.toHand(p, x)); break;
        }
        case 'moveCharge': await this.moveChargeFlow(p, null); break;
        case 'discardGod': if (op.god) { const g = op.god; this.toDiscard(g); await this.emit('godGone', { p: 1 - p, u: g }); } break;
      }
    }

    // ---------- AÇÕES ----------
    async doAction(p, u) {
      const pl = this.P[p]; const op = this.P[1 - p]; const c = this.c(u);
      pl.flags.action = true; pl.st.actions++;
      this.removeFromZones(u); pl.discard.push(u);
      this.addLog('action', { p, id: c.id });
      await this.emit('reveal', { p, u });
      const tr = await this.checkTrap(1 - p, 'onSpell', { spellU: u, actor: p });
      if (tr.negated) { await this.sync(); return; }
      switch (c.act) {
        case 'swapDraw': {
          const [t] = await this.ask(p, { purpose: 'switchOwn', options: pl.bench.slice(), from: 'board' });
          this.switchActive(p, t); await this.emit('switch', { p }); await this.draw(p, 2); break;
        }
        case 'seal': {
          const [t] = await this.ask(p, { purpose: 'gust', options: op.bench.slice(), from: 'board' });
          this.switchActive(1 - p, t); this.inst[t].effs.push({ k: 'noRetreat', exp: this.turn + 1 });
          await this.emit('switch', { p: 1 - p }); break;
        }
        case 'sacrifice': {
          const [t] = await this.ask(p, { purpose: 'sacrifice', options: pl.bench.slice(), from: 'board' });
          const att = (this.inst[t].att || []).slice();
          let moved = [];
          const others = this.inPlay(p).filter((x) => x !== t);
          if (att.length && others.length) {
            moved = await this.ask(p, { purpose: 'sacCharges', options: att, min: 0, max: Math.min(2, att.length), from: 'list', src: t });
            if (moved.length) {
              const [to] = await this.ask(p, { purpose: 'attachTo', options: others, from: 'board', src: t });
              moved.forEach((x) => { const a = this.inst[t].att; a.splice(a.indexOf(x), 1); this.inst[to].att.push(x); });
            }
          }
          await this.emit('sacrifice', { p, u: t });
          this.discardCreature(t);
          await this.sync();
          await this.draw(p, 3); break;
        }
        case 'draw3': await this.draw(p, 3); break;
        case 'reshuffle6': {
          pl.hand.slice().forEach((x) => { this.removeFromZones(x); pl.deck.push(x); }); pl.pendingMk = [];
          this.shuffle(p); await this.emit('shuffle', { p }); await this.draw(p, 6); break;
        }
      }
      await this.sync();
    }
    discardCreature(u) {
      const I = this.inst[u];
      const extra = (I.att || []).concat(I.relic ? [I.relic] : []).concat(I.under || []);
      extra.forEach((x) => { const xo = this.inst[x].owner; this.removeFromZones(x); this.clearPlay(x); this.P[xo].discard.push(x); });
      this.toDiscard(u);
    }

    // ---------- ATAQUE ----------
    baseDamage(att, def, atk, ctx) {
      const p = this.inst[att].owner; const op = 1 - p;
      let d = atk.dmg || 0;
      for (const f of atk.fx) {
        switch (f.t) {
          case 'coins': d += (ctx.heads != null ? ctx.heads : f.n * 0.5) * f.v; break;
          case 'coinPlus': d += ctx.coinPlus == null ? f.v * 0.5 : (ctx.coinPlus ? f.v : 0); break;
          case 'perCharge': d += f.v * (this.inst[f.who === 'self' ? att : def].att || []).length; break;
          case 'perDmg': {
            const dmgOn = this.inst[att].dmg || 0;
            let bonus = f.pct != null ? Math.floor((dmgOn * f.pct) / 100 / 10) * 10 : f.v * Math.floor(dmgOn / 10);
            if (f.max != null) bonus = Math.min(f.max, bonus);
            d += bonus;
            break;
          }
          case 'perBench': d += f.v * this.P[f.who === 'self' ? p : op].bench.length; break;
          case 'vsRace': if (def && this.c(def).race === f.race) d += f.v; break;
          case 'vsCond': if (def && this.anyCond(def)) d += f.v; break;
          case 'vsDamaged': if (def && (this.inst[def].dmg || 0) > 0) d += f.v; break;
          case 'tag': d += f.v * this.inPlay(p).filter((x) => x !== att && this.c(x).tags.includes(f.tag)).length; break;
          case 'twinShot': if (!this.P[op].bench.length) d += f.v; break;
          case 'roulette': d += (ctx.rouletteHeads != null ? ctx.rouletteHeads : 1.5) * f.v; break;
          case 'vengeance': if ((this.inst[att].dmg || 0) > 0) d += f.v; break;
          case 'perHeat': d += f.v * (this.inst[att].heat || 0); break;
        }
      }
      return d;
    }
    // dano final ao Ativo do oponente (pipeline completo)
    finalDamage(att, def, base, ctx) {
      if (base <= 0) return { dmg: 0, weak: false, res: false };
      const p = this.inst[att].owner; const op = 1 - p;
      const ac = this.c(att), dc = this.c(def); const ar = this.relic(att), dr = this.relic(def);
      let d = base;
      if (ar) {
        d += (ar.atkUp || 0) - (ar.atkDown || 0);
        if (ar.raceAtk && ac.race === ar.raceAtk.race) d += ar.raceAtk.v;
        if (ar.vsRace && dc.race === ar.vsRace.race) d += ar.vsRace.v;
        if (ar.vsAff && dc.aff === ar.vsAff.aff) d += ar.vsAff.v;
        if (ar.vsLegend && dc.legend) d += ar.vsLegend;
        if (ar.vsDamaged && (this.inst[def].dmg || 0) > 0) d += ar.vsDamaged;
        if (ar.vsCond && this.anyCond(def)) d += ar.vsCond;
        if (ar.vsPoison && this.hasCond(def, 'poison')) d += ar.vsPoison;
        if (ar.perDiscardCreature) d += Math.min(ar.perDiscardCreature.max, ar.perDiscardCreature.v * this.discardCount(p, 'creature'));
      }
      this.contsOf(p, 'atkUp').forEach((f) => { d += f.v; });
      this.contsOf(p, 'affAtkUp').forEach((f) => { if (f.aff === ac.aff) d += f.v; });
      this.passivesOf(p, 'affBoost').forEach(({ a }) => { if (a.aff === ac.aff) d += a.v; });
      if (this.godIs(p, 'kragmor') && ac.aff === 'ign') { d += 10; if (ctx) ctx.godAtk = 'kragmor'; }
      d += this.effSum(att, 'atk');
      if (this.hasEff(att, 'force')) { d += 20; if (ctx) ctx.useForce = true; }
      if (this.P[p].bench.some((x) => { const r = this.relic(x); return r && r.benchAura; })) d += 10;
      d -= this.effMax(att, 'feeble');
      { const R = (k) => this.rk(p, k); const S = this.rs(p); const nch = (this.inst[att].att || []).length; const nb = this.P[p].bench.length;
        const addR = (k, v) => { d += v; if (ctx) { ctx.runesAtk = ctx.runesAtk || []; ctx.runesAtk.push([k, '+' + v]); } };
        if (R('firstStrike') && !S.struck) addR('firstStrike', 10);
        if (R('ignTempo') && this.P[p].st.turns === 2) addR('ignTempo', 10);
        if (R('vsBurn') && this.hasCond(def, 'burn')) addR('vsBurn', 10);
        if (R('venomBite') && this.hasCond(def, 'poison')) addR('venomBite', 10);
        if (R('dread') && !S.dread && this.hasCond(def, 'poison')) addR('dread', 10);
        if (R('cataclysm') && Object.keys(this.inst[def].conds || {}).length > 0) addR('cataclysm', 20);
        if (R('veng') && S.veng === 1) addR('veng', 20);
        if (R('phoenixAsh') && S.phoenixReady === 1) addR('phoenixAsh', 20);
        if (R('bloodlust') && (this.inst[def].dmg || 0) > 0 && S.bloodTurn !== this.turn) addR('bloodlust', 10);
        if (R('berserkLow') && (this.inst[att].dmg || 0) >= 60) addR('berserkLow', 10);
        if (R('ignCrit') && base >= 70) addR('ignCrit', 10);
        if (R('lastStand') && this.P[op].prizes.length <= 2) addR('lastStand', 10);
        if (R('charged') && nch >= 4 && !S.charged) addR('charged', 20);
        if (R('storm') && nch >= 5) addR('storm', 10);
        if (R('supernova') && nch >= 4 && (S.supernova || 0) < 2) addR('supernova', 10);
        if (R('overclock') && nch <= 2 && this.P[p].hand.length >= 4) addR('overclock', 10);
        if (R('wither') && this.P[op].hand.length >= 3 && (S.wither || 0) < 2) addR('wither', 10);
        if (R('pack') && nb > this.P[1 - p].bench.length) addR('pack', 10);
        if (R('alphaRoar') && nb >= 4) addR('alphaRoar', 10);
        if (R('primalWrath') && nb >= 2) addR('primalWrath', Math.floor(nb / 2) * 10);
        if (R('claw') && ac.aff === 'pri' && this.P[p].st.turns === 3) addR('claw', 10);
        if (R('legendHunter') && dc.legend) addR('legendHunter', 10);
        if (R('godFavor') && this.P[p].god) addR('godFavor', 10);
        if (R('equilibrium') && this.P[p].prizes.length > this.P[op].prizes.length) addR('equilibrium', 10);
        if (R('relicEdge') && ar && !this.inst[att].relicEdged) addR('relicEdge', 10); }
      let weak = false, res = false;
      if (G.weakOf ? G.weakOf(dc) === ac.aff : G.WEAK[dc.aff] === ac.aff) { d += 30; weak = true; }
      const ignore = (ar && ar.ignoreReduce) || (ac.ab && ac.ab.k === 'cyberSight');
      if (dc.res && dc.res === ac.aff && !ignore) { d -= 20; res = true; }
      if (!ignore) {
        if (dc.ab && (dc.ab.k === 'dr' || dc.ab.k === 'catGuard')) d -= (dc.ab.dr != null ? dc.ab.dr : dc.ab.v);
        if (dr && dr.dr) d -= dr.dr;
        this.contsOf(op, 'dmgDown').forEach((f) => { d -= f.v; });
        this.contsOf(op, 'activeDmgDown').forEach((f) => { d -= f.v; });
        if (this.godIs(op, 'sylvarok') && dc.aff === 'pri') { d -= 20; if (ctx) ctx.godDef = 'sylvarok'; }
        d -= this.effSum(def, 'guard');
        if (this.hasEff(def, 'aegis')) { d -= 30; if (ctx) ctx.useAegis = true; }
        { const q = this.inst[def].owner; const R = (k) => this.rk(q, k); const nb = this.P[q].bench.length;
          const subR = (k, v) => { d -= v; if (ctx) { ctx.runesDef = ctx.runesDef || []; ctx.runesDef.push([k, '−' + v]); } };
          if (R('shieldFirst') && !this.rs(q).shielded) subR('shieldFirst', 10);
          if (R('openingGuard') && this.P[q].st.turns <= 1) subR('openingGuard', 10);
          if (R('veil') && !(this.inst[def].dmg || 0)) subR('veil', 10);
          if (R('seraphWall') && !(this.inst[def].dmg || 0)) subR('seraphWall', 20);
          if (R('bastion') && (this.inst[def].att || []).length >= 3) subR('bastion', 10);
          if (R('aegisWard') && dr) subR('aegisWard', 10);
          if (R('heatShield') && dc.aff === 'ign' && base >= 60) subR('heatShield', 10);
          if (R('fluxGuard') && this.P[q].hand.length >= 5) subR('fluxGuard', 10);
          if (R('canopy') && nb >= 3) subR('canopy', 10);
          if (R('worldTree') && nb >= 4) subR('worldTree', 10);
          if (R('equilibrium') && this.P[q].prizes.length > this.P[1 - q].prizes.length) subR('equilibrium', 10); }
      }
      if (dr && dr.takeMore) d += dr.takeMore;
      d += this.effMax(def, 'expose');
      if (this.hasEff(def, 'ward')) d = 0;
      return { dmg: Math.max(0, d), weak, res };
    }
    benchProtected(p) {
      return this.passivesOf(p, 'benchWard').length > 0 || this.contsOf(p, 'benchGuard').length > 0;
    }
    // prévia (IA/mentor): dano esperado no Ativo
    previewAttack(att, i, def) {
      const atk = this.c(att).attacks[i]; def = def || this.P[1 - this.inst[att].owner].active;
      if (!def) return { dmg: 0 };
      if (atk.snipe) { const b = this.baseDamage(att, def, atk, {}); return this.finalDamage(att, def, b, null); }
      let mult = 1; if (atk.fx.some((f) => f.t === 'coinFail')) mult = 0.5;
      if (this.hasCond(att, 'madness')) mult *= 0.5;
      const b = this.baseDamage(att, def, atk, {});
      const r = this.finalDamage(att, def, b, null); r.dmg = Math.round(r.dmg * mult / 10) * 10; r.base = b;
      return r;
    }

    async doAttack(p, i) {
      const pl = this.P[p]; const op = this.P[1 - p];
      const att = pl.active; const atk = this.c(att).attacks[i];
      pl.st.attacks++;
      this.inst[att].actedTurn = this.turn;
      this.addLog('attack', { p, id: this.inst[att].id, i });
      await this.emit('attackStart', { p, u: att, i });
      // Habilidade de Esfriamento (ex.: Timmy — Esfriar: zera o contador de calor sem atacar o oponente!)
      if (atk.dmg === 0 && atk.fx.some((f) => f.t === 'coolDown')) {
        this.inst[att].heat = 0;
        this.inst[att].cooledTurn = this.turn;
        this.addLog('coolDown', { p, id: this.inst[att].id });
        await this.emit('coolDown', { p, u: att });
        await this.sync();
        return;
      }
      const ctx = { attacker: att };
      // Loucura
      if (this.hasCond(att, 'madness')) {
        const ok = await this.flip('madness');
        if (!ok) {
          this.placeDamage(att, 30); this.addLog('madFail', { id: this.inst[att].id });
          await this.emit('damage', { u: att, v: 30, placed: true }); await this.sync();
          await this.resolveKOs({ attacker: null }); return;
        }
      }
      // moedas pré-dano
      for (const f of atk.fx) {
        if (f.t === 'coinFail') { const ok = await this.flip('atk'); if (!ok) { this.addLog('atkFail', {}); await this.emit('miss', { u: att }); return; } }
        if (f.t === 'coinPlus') ctx.coinPlus = await this.flip('atk');
        if (f.t === 'coins') { let h = 0; for (let k = 0; k < f.n; k++) if (await this.flip('atk')) h++; ctx.heads = h; }
        if (f.t === 'roulette') { let h = 0; for (let k = 0; k < 3; k++) if (await this.flip('atk')) h++; ctx.rouletteHeads = h; }
      }
      // alvo
      let target = op.active;
      if (atk.snipe) {
        const opts = this.inPlay(1 - p);
        [target] = await this.ask(p, { purpose: 'snipe', options: opts, from: 'board', src: att, v: atk.dmg });
      }
      const defActive = op.active;
      const cyber = this.c(att).ab && this.c(att).ab.k === 'cyberSight';
      let dealt = 0;
      if (target) {
        const base = this.baseDamage(att, target, atk, ctx);
        if (target === op.active) {
          const r = this.finalDamage(att, target, base, ctx);
          if (ctx.godAtk === 'kragmor' && pl.god) await this.emit('godPassive', { p, god: 'kragmor', u: pl.god, target: att });
          if (ctx.godDef === 'sylvarok' && op.god) await this.emit('godPassive', { p: 1 - p, god: 'sylvarok', u: op.god, target });
          if (ctx.runesAtk && ctx.runesAtk.length) {
            for (const [rk2, det] of ctx.runesAtk) await this.triggerRune(p, rk2, det, att);
          }
          if (ctx.runesDef && ctx.runesDef.length) {
            for (const [rk2, det] of ctx.runesDef) await this.triggerRune(1 - p, rk2, det, target);
          }
          dealt = r.dmg;
          if (ctx.useForce) this.inst[att].effs = this.inst[att].effs.filter((e) => e.k !== 'force');
          if (ctx.useAegis) this.inst[target].effs = this.inst[target].effs.filter((e) => e.k !== 'aegis');
          if (dealt > 0) {
            const tr = await this.checkTrap(1 - p, 'onAttack', { att, def: target, dmg: dealt, actor: p });
            if (tr.triggered && tr.dmg != null) dealt = tr.dmg;
          }
          await this.emit('hit', { from: att, to: target, v: dealt, weak: r.weak, res: r.res, aff: this.c(att).aff, base, atkIdx: i });
          { const S = this.rs(p); S.struck = 1; if (S.veng === 1) S.veng = 2; if (S.phoenixReady === 1) S.phoenixReady = 2; if (this.rk(p, 'charged') && (this.inst[att].att || []).length >= 4) S.charged = 1; if (this.rk(p, 'dread') && this.hasCond(target, 'poison')) S.dread = 1; if (this.rk(p, 'bloodlust') && (this.inst[target].dmg || 0) > 0) S.bloodTurn = this.turn; if (this.rk(p, 'supernova') && (this.inst[att].att || []).length >= 4 && (S.supernova || 0) < 2) { S.supernova = (S.supernova || 0) + 1; await this.triggerRune(p, 'supernova', '+1 carta', att); await this.draw(p, 1); } if (this.rk(p, 'wither') && this.P[1 - p].hand.length >= 3 && (S.wither || 0) < 2) S.wither = (S.wither || 0) + 1; if (this.relic(att) && this.rk(p, 'relicEdge')) this.inst[att].relicEdged = 1; if (dealt > 0) this.rs(this.inst[target].owner).shielded = 1; }
          if (dealt > 0) this.placeDamage(target, dealt);
          this.addLog('dmg', { id: this.inst[target].id, v: dealt, weak: r.weak, res: r.res });
          pl.st.dmg += dealt; pl.st.maxHit = Math.max(pl.st.maxHit, dealt);
          await this.sync();
          if (dealt > 0) {
            // Doms/Relíquias reativos do defensor
            const dcab = this.c(target).ab; const dr = this.relic(target);
            let thorns = (dcab && (dcab.k === 'thorns' || dcab.k === 'catGuard') ? (dcab.thorns != null ? dcab.thorns : dcab.v) : 0) + (dr && dr.thorns ? dr.thorns : 0);
            if (thorns) { this.placeDamage(att, thorns); await this.emit('damage', { u: att, v: thorns, placed: true }); }
            if (dr && dr.madnessOnHit && this.applyCond(att, 'madness', 1 - p)) await this.emit('cond', { u: att, k: 'madness' });
            if (dr && dr.drawOnHit && this.hpLeft(target) > 0) await this.draw(1 - p, dr.drawOnHit);
            if (this.godIs(p, 'morvath') && this.c(att).aff === 'occ') { const h = this.heal(att, 20); if (h) { await this.emit('godPassive', { p, god: 'morvath', u: pl.god, target: att }); await this.emit('heal', { u: att, v: h }); } }
          }
        } else {
          // dano de ataque à Reserva: sem Fraqueza/Resistência/bônus (Mira Cibernética ignora proteção de Reserva)
          dealt = (!cyber && this.benchProtected(1 - p)) ? 0 : base;
          await this.emit('hit', { from: att, to: target, v: dealt, aff: this.c(att).aff, bench: true, atkIdx: i });
          if (dealt > 0) this.placeDamage(target, dealt);
          pl.st.dmg += dealt; pl.st.maxHit = Math.max(pl.st.maxHit, dealt);
          this.addLog('dmg', { id: this.inst[target].id, v: dealt });
          await this.sync();
        }
      }
      // efeitos pós-dano (na ordem impressa)
      let doSwitchSelf = false, doForce = false;
      for (const f of atk.fx) {
        if (this.over) return;
        const oa = op.active;
        switch (f.t) {
          case 'cond':
            if (oa) { if (f.coin && !(await this.flip('cond'))) break; await this.applyCondWithTrap(oa, f.c, p); }
            break;
          case 'coins':
            if (f.allCond && ctx.heads === f.n && oa) await this.applyCondWithTrap(oa, f.allCond, p);
            break;
          case 'coinBench': {
            if (!op.bench.length) break;
            const nCoins = f.coins || 1;
            let allSun = true;
            for (let k = 0; k < nCoins; k++) {
              if (!(await this.flip('atk'))) { allSun = false; break; }
            }
            if (!allSun) break;
            const prot = !cyber && this.benchProtected(1 - p);
            const maxT = Math.min(f.max || 2, op.bench.length);
            let targets = [];
            if (op.bench.length <= maxT) {
              targets = op.bench.slice();
            } else {
              let rem = op.bench.slice();
              for (let k = 0; k < maxT && rem.length; k++) {
                const [t] = await this.ask(p, { purpose: 'benchHit', v: f.v, options: rem, from: 'board', src: att });
                if (!t) break;
                targets.push(t);
                rem = rem.filter((x) => x !== t);
              }
            }
            for (const t of targets) {
              const v = prot ? 0 : f.v;
              if (v) this.placeDamage(t, v);
              pl.st.dmg += v;
              await this.emit('hit', { from: att, to: t, v, aff: this.c(att).aff, bench: true, splash: true, atkIdx: i });
            }
            await this.sync();
            break;
          }
          case 'recoil': this.placeDamage(att, f.v); await this.emit('damage', { u: att, v: f.v, placed: true }); break;
          case 'healSelf': { const h = this.heal(att, f.v); if (h) await this.emit('heal', { u: att, v: h }); break; }
          case 'healTeam': for (const x of this.inPlay(p)) { const h = this.heal(x, f.v); if (h) await this.emit('heal', { u: x, v: h }); } break;
          case 'benchHit': {
            if (!op.bench.length) break;
            const prot = !cyber && this.benchProtected(1 - p);
            let targets = op.bench.slice();
            if (!f.all) targets = await this.ask(p, { purpose: 'benchHit', v: f.v, options: op.bench.slice(), from: 'board', src: att });
            for (const t of targets) { const v = prot ? 0 : f.v; if (v) this.placeDamage(t, v); pl.st.dmg += v; await this.emit('hit', { from: att, to: t, v, aff: this.c(att).aff, bench: true, splash: true, atkIdx: i }); }
            await this.sync(); break;
          }
          case 'twinShot': {
            if (!op.bench.length) break;
            const prot = !cyber && this.benchProtected(1 - p);
            const [t] = await this.ask(p, { purpose: 'benchHit', v: f.v, options: op.bench.slice(), from: 'board', src: att });
            if (t) { const v = prot ? 0 : f.v; if (v) this.placeDamage(t, v); pl.st.dmg += v; await this.emit('hit', { from: att, to: t, v, aff: this.c(att).aff, bench: true, splash: true, atkIdx: i }); await this.sync(); }
            break;
          }
          case 'roulette': {
            if (ctx.rouletteHeads === 3 && oa && this.hpLeft(oa) > 0) {
              if ((this.inst[oa].att || []).length) await this.stripOne(p, oa);
              if (this.applyCond(oa, 'stun', p)) await this.emit('cond', { u: oa, k: 'stun' });
            } else if (ctx.rouletteHeads === 0) {
              await this.draw(p, 2);
            }
            break;
          }
          case 'discardSelf': {
            const ds = this.chooseChargesToDiscard(att, f.n, f.aff);
            ds.forEach((x) => { this.toDiscard(x); this.addLog('strip', { id: this.inst[x].id, from: this.inst[att].id }); });
            if (ds.length) await this.emit('strip', { u: att, n: ds.length });
            break;
          }
          case 'stripOpp': {
            if (!oa || !(this.inst[oa].att || []).length) break;
            if (f.coin && !(await this.flip('strip'))) break;
            await this.stripOne(p, oa); break;
          }
          case 'steal': {
            if (!oa || !(this.inst[oa].att || []).length || !this.isInPlay(att)) break;
            if (f.coin && !(await this.flip('strip'))) break;
            const opts = this.inst[oa].att.slice();
            const uniqIds = G.uniq(opts.map((x) => this.inst[x].id));
            const [ch] = uniqIds.length === 1 ? [opts[0]] : await this.ask(p, { purpose: 'stealWhich', options: opts, from: 'list', src: oa });
            if (ch) { this.removeFromZones(ch); this.inst[att].att.push(ch); this.addLog('steal', { p, id: this.inst[ch].id, from: this.inst[oa].id, to: this.inst[att].id }); await this.emit('attach', { p, u: ch, target: att, from: oa, steal: true }); }
            break;
          }
          case 'draw': await this.draw(p, f.n); break;
          case 'seal': if (oa) this.inst[oa].effs.push({ k: 'noRetreat', exp: this.turn + 1 }); break;
          case 'guard': this.inst[att].effs.push({ k: 'guard', v: f.v, exp: this.turn + 1 }); break;
          case 'exhaust': this.inst[att].effs.push({ k: 'noAtk', exp: this.turn + 2 }); break;
          case 'weaken': if (oa) { this.inst[oa].effs.push({ k: 'feeble', v: f.v, exp: this.turn + 1 }); await this.emit('debuff', { u: oa, k: 'feeble' }); } break;
          case 'expose': if (oa) { this.inst[oa].effs.push({ k: 'expose', v: f.v, exp: this.turn + 2 }); await this.emit('debuff', { u: oa, k: 'expose' }); } break;
          case 'handDisrupt': {
            if (!op.hand.length) break;
            if (f.coin && !(await this.flip('disrupt'))) break;
            const x = op.hand[this.rng.int(op.hand.length)]; this.toDiscard(x);
            this.addLog('discarded', { p: 1 - p, id: this.inst[x].id }); await this.emit('handDiscard', { p: 1 - p, u: x }); break;
          }
          case 'switchSelf': doSwitchSelf = true; break;
          case 'forceSwitch': doForce = true; break;
        }
      }
      // relíquia do atacante
      const ar = this.relic(att);
      if (ar && op.active === defActive && defActive) {
        if (ar.poisonOnAttack) await this.applyCondWithTrap(defActive, 'poison', p);
        if (ar.tranceOnAttack && this.applyCond(defActive, 'trance', p)) await this.emit('cond', { u: defActive, k: 'trance' });
        if (ar.tranceCoinOnAttack && (await this.flip('cond')) && this.applyCond(defActive, 'trance', p)) await this.emit('cond', { u: defActive, k: 'trance' });
      }
      if (ar && ar.healOnAttack) { const h = this.heal(att, ar.healOnAttack); if (h) await this.emit('heal', { u: att, v: h }); }
      await this.sync();
      const defWasKO = defActive && this.hpLeft(defActive) <= 0;
      await this.resolveKOs({ attacker: att, byAttack: true });
      if (this.over) return;
      if (doSwitchSelf && pl.active === att && pl.bench.length) {
        const pick = await this.ask(p, { purpose: 'switchSelf', options: pl.bench.slice(), min: 0, max: 1, from: 'board', cancel: true });
        if (pick[0]) { this.switchActive(p, pick[0]); await this.emit('switch', { p }); }
      }
      if (doForce && !defWasKO && op.active === defActive && op.bench.length) {
        const [t] = await this.ask(1 - p, { purpose: 'forcedSwitch', options: op.bench.slice(), from: 'board' });
        this.switchActive(1 - p, t); await this.emit('switch', { p: 1 - p });
      }
      await this.sync();
    }

    // ---------- DERROTAS ----------
    async resolveKOs(ctx) {
      ctx = ctx || {};
      let guard = 0;
      while (!this.over && guard++ < 20) {
        const kos = this.allInPlay().filter((u) => this.hpLeft(u) <= 0);
        if (!kos.length) break;
        const claims = [0, 0]; const pending = [];
        for (const u of kos) {
          const I = this.inst[u]; const c = this.c(u); const owner = I.owner; const other = 1 - owner;
          const r = this.relic(u);
          await this.emit('ko', { u });
          this.addLog('ko', { p: owner, id: I.id });
          const byAtk = ctx.byAttack && ctx.attacker && this.inst[ctx.attacker] && this.inst[ctx.attacker].owner === other;
          // gatilhos
          if (c.ab && c.ab.k === 'curse' && byAtk && this.isInPlay(ctx.attacker) && ctx.attacker !== u) pending.push({ t: ctx.attacker, v: c.ab.v });
          if (r && r.curse && byAtk && this.isInPlay(ctx.attacker) && ctx.attacker !== u) pending.push({ t: ctx.attacker, v: r.curse });
          if (byAtk && this.isInPlay(ctx.attacker) && !kos.includes(ctx.attacker)) {
            const ar = this.relic(ctx.attacker);
            if (ar && ar.killDraw) pending.push({ draw: other, n: ar.killDraw });
            if (ar && ar.killHealFull) this.inst[ctx.attacker].dmg = 0;
          }
          let n = 1 + (c.legend ? 1 : 0) + (r && r.extraPrize ? 1 : 0) - (c.legend && r && r.legendPrizeReduce ? 1 : 0);
          claims[other] += Math.max(0, n);
          if (byAtk) { const so = this.P[other].st; so.killsBy = so.killsBy || {}; const aid = this.inst[ctx.attacker].id; so.killsBy[aid] = (so.killsBy[aid] || 0) + 1; }
          { const sw = this.P[owner].st; sw.fallen = sw.fallen || {}; sw.fallen[I.id] = (sw.fallen[I.id] || 0) + 1; }
          if (byAtk) {
            if (this.rk(other, 'pact')) { this.heal(ctx.attacker, 20); await this.triggerRune(other, 'pact', '+20 PV', ctx.attacker); }
            if (this.rk(other, 'worldTree') && this.P[other].bench.length >= 4) { this.heal(ctx.attacker, 10); await this.triggerRune(other, 'worldTree', '+10 PV', ctx.attacker); }
            if (this.rk(other, 'reap')) { await this.triggerRune(other, 'reap', '+1 carta', ctx.attacker); pending.push({ draw: other, n: 1 }); }
            if (this.rk(other, 'crown') && c.legend) { await this.triggerRune(other, 'crown', '+2 cartas', ctx.attacker); pending.push({ draw: other, n: 2 }); }
            if (this.rk(other, 'koBurn') && this.P[owner].bench.length) { await this.triggerRune(other, 'koBurn', '10 Reserva', this.P[owner].bench[0]); pending.push({ t: this.P[owner].bench[0], v: 10 }); }
            if (this.rk(other, 'abyssPact')) { this.heal(ctx.attacker, 20); await this.triggerRune(other, 'abyssPact', '+20 PV', ctx.attacker); if (this.P[owner].bench.length) pending.push({ t: this.P[owner].bench[0], v: 10 }); }
            if (this.rk(other, 'soulLeech') && (c.aff === 'occ' || c.aff === 'sac')) { this.heal(ctx.attacker, 20); await this.triggerRune(other, 'soulLeech', '+20 PV, +1 carta', ctx.attacker); pending.push({ draw: other, n: 1 }); }
          }
          if (this.rk(owner, 'veng') && !this.rs(owner).veng) { this.rs(owner).veng = 1; await this.triggerRune(owner, 'veng', 'próx. +20'); }
          if (this.rk(owner, 'phoenixAsh') && !this.rs(owner).phoenixDone) { this.rs(owner).phoenixDone = 1; this.rs(owner).phoenixReady = 1; await this.triggerRune(owner, 'phoenixAsh', '+2 cartas, próx. +20'); pending.push({ draw: owner, n: 2 }); }
          if (this.rk(owner, 'darkTax') && !this.rs(owner).darkTax && byAtk && this.isInPlay(ctx.attacker)) { this.rs(owner).darkTax = 1; await this.triggerRune(owner, 'darkTax', '10 contra-dano', ctx.attacker); pending.push({ t: ctx.attacker, v: 10 }); }
          if (this.rk(owner, 'martyr') && this.P[owner].bench.length) { this.P[owner].bench.forEach((bu) => this.heal(bu, 10)); await this.triggerRune(owner, 'martyr', '+10 Reserva'); }
          const st = this.P[other].st; st.kos++; st.kosAff[c.aff] = (st.kosAff[c.aff] || 0) + 1; if (c.legend) st.legendKos++;
          // ao sair: cargas, relíquia, base
          const att = (I.att || []).slice();
          if (r && r.koReturn) { att.forEach((x) => { this.toHand(this.inst[x].owner, x); }); }
          this.discardCreature(u);
          if (r && r.koDraw) pending.push({ draw: owner, n: r.koDraw });
          if (c.ab && c.ab.k === 'koDraw') pending.push({ draw: owner, n: c.ab.n });
          this.contsOf(owner, 'koDraw').forEach((f) => pending.push({ draw: owner, n: f.n }));
          if (r && r.koHandDisrupt && byAtk) pending.push({ disrupt: other, n: r.koHandDisrupt });
          if (byAtk) pending.push({ trapKO: owner, attacker: ctx.attacker, koU: u });
        }
        await this.sync();
        // Almas
        for (const q of [this.cur, 1 - this.cur]) {
          const n = Math.min(claims[q], this.P[q].prizes.length);
          for (let k = 0; k < n; k++) {
            const pz = this.P[q].prizes[0]; this.toHand(q, pz); this.P[q].st.prizes++;
          }
          if (n) { this.addLog('prize', { p: q, n }); await this.emit('prize', { p: q, n }); await this.runePrize(q); }
        }
        this.updateDiff();
        this.checkWin();
        if (this.over) { this.endTurnSignal(); return; }
        for (const x of pending) {
          if (x.t && this.isInPlay(x.t)) { this.placeDamage(x.t, x.v); await this.emit('damage', { u: x.t, v: x.v, placed: true }); }
          if (x.draw != null) await this.draw(x.draw, x.n);
          if (x.disrupt != null) { const P = this.P[x.disrupt]; for (let k = 0; k < x.n && P.hand.length; k++) { const y = P.hand[this.rng.int(P.hand.length)]; this.toDiscard(y); } }
          if (x.trapKO != null) await this.checkTrap(x.trapKO, 'onKO', { attacker: x.attacker, koU: x.koU });
        }
        await this.sync();
      }
      if (this.over) return;
      // promoções (oponente do jogador da vez primeiro)
      for (const q of [1 - this.cur, this.cur]) {
        const pl = this.P[q];
        if (!pl.active && pl.bench.length) {
          const [t] = await this.ask(q, { purpose: 'promote', options: pl.bench.slice(), from: 'board' });
          this.removeFromZones(t); pl.active = t; this.clearTurnState(t);
          this.addLog('promote', { p: q, id: this.inst[t].id });
          await this.emit('promote', { p: q, u: t }); await this.sync();
        }
      }
    }
    updateDiff() { for (const q of [0, 1]) { const behind = this.P[q].prizes.length - this.P[1 - q].prizes.length; this.P[q].st.maxBehind = Math.max(this.P[q].st.maxBehind || 0, behind); } }
    checkWin() {
      if (this.over) return;
      const w = [false, false];
      for (const q of [0, 1]) {
        if (this.P[q].prizes.length === 0) w[q] = true;
        if (this.inPlay(1 - q).length === 0) w[q] = true;
      }
      if (w[0] && w[1]) {
        // Morte Súbita: vence quem pegou mais Almas; empate = empate
        const a = this.P[0].st.prizes, b = this.P[1].st.prizes;
        this.over = true; this.endReason = 'sudden'; this.winner = a > b ? 0 : b > a ? 1 : null;
      } else if (w[0] || w[1]) {
        const q = w[0] ? 0 : 1; this.over = true; this.winner = q;
        this.endReason = this.P[q].prizes.length === 0 ? 'prizes' : 'wipe';
      }
      if (this.over) this.addLog('win', { p: this.winner, reason: this.endReason });
    }

    // ---------- MARCADORES ----------
    async resolveMarkers() {
      let guard = 0;
      for (const q of [this.cur, 1 - this.cur]) {
        const pl = this.P[q];
        while (pl.pendingMk.length && guard++ < 30 && !this.over) {
          const u = pl.pendingMk.shift();
          if (!pl.hand.includes(u)) continue;
          const c = this.c(u); pl.st.markers++;
          this.addLog('marker', { p: q, id: c.id });
          await this.emit('reveal', { p: q, u, marker: true });
          const mine = this.inPlay(q);
          switch (c.mk) {
            case 'life': {
              const opts = mine.filter((x) => (this.inst[x].dmg || 0) > 0 && this.canBeHealed(x));
              if (opts.length) { const [t] = await this.ask(q, { purpose: 'heal', v: 30, options: opts, from: 'board', src: u }); const h = this.heal(t, 30); await this.emit('heal', { u: t, v: h }); }
              break;
            }
            case 'mana': {
              const ch = pl.discard.filter((x) => this.c(x).kind === 'charge');
              if (ch.length && mine.length) {
                const [t] = await this.ask(q, { purpose: 'attachTo', options: mine, from: 'board', src: u });
                const [cc] = await this.ask(q, { purpose: 'pickCharges', options: ch, min: 1, max: 1, from: 'discard', src: t });
                this.removeFromZones(cc); this.inst[t].att.push(cc); await this.emit('attach', { p: q, u: cc, target: t, from: 'discard' });
              }
              break;
            }
            case 'force': if (pl.active) this.inst[pl.active].effs.push({ k: 'force', exp: (q === this.cur ? this.turn + 2 : this.turn + 1) }); break;
            case 'guard': if (pl.active) this.inst[pl.active].effs.push({ k: 'aegis', exp: q === this.cur ? this.turn + 1 : this.turn + 2 }); break;
            case 'luck': break;
          }
          this.toDiscard(u);
          await this.draw(q, c.mk === 'luck' ? 2 : 1);
          await this.sync();
        }
      }
    }

    // ---------- ENTRE TURNOS ----------
    async checkup() {
      const ended = this.cur;
      await this.emit('checkup', {});
      for (const q of [ended, 1 - ended]) {
        const a = this.P[q].active; if (!a) continue;
        const I = this.inst[a];
        if (this.rk(q, 'cleanse') && !this.rs(q).cleansed && this.anyCond(a)) { this.rs(q).cleansed = 1; I.conds = {}; await this.triggerRune(q, 'cleanse', 'Purificado', a); await this.emit('sync', {}); }
        if (q === ended && this.rk(q, 'sap') && !this.rs(q).sap && (I.dmg || 0) > 0) { this.rs(q).sap = 1; const h = this.heal(a, 10); if (h) { await this.triggerRune(q, 'sap', '+' + h + ' PV', a); await this.emit('heal', { u: a, v: h }); } }
        if (I.conds.poison) { const pv = 20 + this.runeTick(1 - q, 'poison') - (this.rk(q, 'roots') && this.P[q].bench.length >= 4 ? 10 : 0); this.placeDamage(a, pv); this.addLog('poisonTick', { id: I.id }); await this.emit('damage', { u: a, v: pv, placed: true, cond: 'poison' }); }
        if (I.conds.burn) {
          const bv = 20 + this.runeTick(1 - q, 'burn') - (this.rk(q, 'roots') && this.P[q].bench.length >= 4 ? 10 : 0); this.placeDamage(a, bv); this.addLog('burnTick', { id: I.id }); await this.emit('damage', { u: a, v: bv, placed: true, cond: 'burn' });
          if (await this.flip('burnCure')) { delete I.conds.burn; this.addLog('condEnd', { id: I.id, k: 'burn' }); }
        }
        if (I.conds.trance) { if (await this.flip('trance')) { delete I.conds.trance; this.addLog('condEnd', { id: I.id, k: 'trance' }); } }
        if (I.conds.stun && q === ended) { delete I.conds.stun; this.addLog('condEnd', { id: I.id, k: 'stun' }); }
      }
      // curas e danos contínuos
      for (const q of [ended, 1 - ended]) {
        const mine = this.inPlay(q);
        if (this.godIs(q, 'aurelia') && mine.some((u) => this.c(u).aff === 'sac' && (this.inst[u].dmg || 0) > 0 && this.canBeHealed(u))) {
          await this.emit('godPassive', { p: q, god: 'aurelia', u: this.P[q].god });
        }
        for (const u of mine) {
          const c = this.c(u); const r = this.relic(u); const I = this.inst[u];
          let h = 0;
          if (this.godIs(q, 'aurelia') && c.aff === 'sac') h += 10;
          if (c.ab && c.ab.k === 'regen') h += c.ab.v;
          if (r && r.regen) h += r.regen;
          if (h) { const hh = this.heal(u, h); if (hh) await this.emit('heal', { u, v: hh }); }
          if (r && r.elixir && (I.dmg || 0) >= r.elixir) { const rel = I.relic; I.relic = null; this.P[q].discard.push(rel); const hh = this.heal(u, r.elixir); await this.emit('heal', { u, v: hh }); }
          if (r && r.selfBurn && q === ended) { this.placeDamage(u, r.selfBurn); await this.emit('damage', { u, v: r.selfBurn, placed: true }); }
        }
        this.passivesOf(q, 'regenTeam').forEach(({ a }) => { mine.forEach((u) => this.heal(u, a.v)); });
        if (q === ended) this.contsOf(q, 'healEnd').forEach((f) => mine.forEach((u) => this.heal(u, f.v)));
        if (q !== ended) this.contsOf(q, 'oppPing').forEach((f) => { const oa = this.P[ended].active; if (oa) this.placeDamage(oa, f.v); });
      }
      // Superaquecimento (Timmy): contador sobe SOMENTE quando está Ativo, no Entre Turnos após a jogada do seu dono!
      {
        const u = this.P[ended].active;
        if (u) {
          const c = this.c(u); const I = this.inst[u];
          if (c.ab && c.ab.k === 'overheat' && this.hpLeft(u) > 0 && I.cooledTurn !== this.turn) {
            const maxH = c.ab.max || 4;
            const bDmg = c.ab.benchDmg || 30;
            I.heat = (I.heat || 0) + 1;
            if (I.heat >= maxH) {
              const bench = this.P[ended].bench.filter((x) => x !== u);
              this.addLog('overheatBoom', { p: ended, id: I.id, v: bDmg });
              await this.emit('overheatBoom', { p: ended, u, bench, benchDmg: bDmg });
              this.placeDamage(u, this.maxHP(u));
              bench.forEach((b) => this.placeDamage(b, bDmg));
            } else {
              this.addLog('overheatTick', { p: ended, id: I.id, h: I.heat, max: maxH });
              await this.emit('overheatTick', { p: ended, u, h: I.heat, max: maxH });
            }
          }
        }
      }
      // expirações
      for (const q of [0, 1]) {
        this.inPlay(q).forEach((u) => { const I = this.inst[u]; I.effs = (I.effs || []).filter((e) => e.exp > this.turn); });
        const keep = []; this.P[q].conts.forEach((x) => { if (x.exp > this.turn) keep.push(x); else { this.P[q].discard.push(x.uid); this.addLog('contEnd', { id: this.inst[x.uid].id }); } });
        this.P[q].conts = keep;
      }
      await this.sync();
      await this.resolveKOs({});
      if (!this.over) await this.resolveMarkers();
    }

    // ---------- visão pública (para IA justa) ----------
    snapshotFor(p) { return this; }
  }
  G.Game = Game;
})(typeof window !== 'undefined' ? window : globalThis);
