/* Almas de Orvalon — perfil, progressão, coleção, boosters, conquistas e ranking fictício */
(function (root) {
  const G = root.G; const KEY = 'orvalon_save_v1';
  const P = G.Prog = {};
  G.fmtN = (n, l) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, (l || G.lang) === 'en' ? ',' : '.');
  const L = (pt, en) => ({ pt, en });
  P.defaults = () => ({
    v: 1, created: Date.now(), name: '', lang: null, avatar: 'h3_11', level: 1, xp: 0, shards: 300, crowns: 250, boosters: 0, pity: 0, packs: {}, frags: {},
    collection: {}, decks: [], extraDeckSlots: 0, mastery: {}, calendar: { day: 0, last: null, cycle: 1 }, essences: 0, runesOwned: {}, runePages: [], runeIntro: false, cup: null, cupHistory: [], trophies: [], activeDeck: null, mmr: 900, peak: 900, skill: 0.42, rep: 60, streak: 0, mmrHist: [900],
    stats: { matches: 0, wins: 0, losses: 0, draws: 0, rankedWins: 0, rankedMatches: 0, quickWins: 0, advWins: 0, trainMatches: 0, spectated: 0, kos: 0, kosAff: {}, dmg: 0, maxHit: 0, prizes: 0, perfect: 0, comebacks: 0, winReasons: {}, ascends: 0, conds: {}, heals: 0, effects: 0, relics: 0, actions: 0, gods: {}, played: {}, boosters: 0, legendsPulled: 0, decksBuilt: 0, bestStreak: 0, fastWin: 999, legendKos: 0, winsAff: {}, abilities: 0, retreats: 0, markers: 0, turns: 0, concedes: 0, attacks: 0 },
    ach: {}, history: [], daily: null, lastSeenNews: null, market: null, notifs: [], notifRead: {}, settings: { music: 0.55, sfx: 0.85, speed: 1, particles: 'high', gore: true, privacy: true, confirmEnd: true, fullscreen: false, handSkin: 'peach', handSize: 'md' }, tutorialDone: false, starter: null, inMatch: null, onboarded: false
  });
  function merge(a, b) { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) merge(a[k], b[k]); else a[k] = b[k]; } return a; }
  P.load = () => { const d = G.store.get(KEY, null); P.d = d ? merge(P.defaults(), d) : P.defaults(); if (P.d.boosters > 0) { P.d.packs.basic = (P.d.packs.basic || 0) + P.d.boosters; P.d.boosters = 0; } return P.d; };
  P.save = () => { P.d.updatedAt = Date.now(); G.store.set(KEY, P.d); if (G.Sync && G.Sync.schedulePush) G.Sync.schedulePush(); };
  P.exportCode = () => 'ORV1:' + btoa(unescape(encodeURIComponent(JSON.stringify(P.d))));
  P.importCode = (code) => { try { const s = String(code).trim(); if (s.indexOf('ORV1:') !== 0) return false; const d = JSON.parse(decodeURIComponent(escape(atob(s.slice(5))))); if (!d || !d.collection || !d.decks) return false; G.store.set(KEY, d); return true; } catch (e) { return false; } };
  P.reset = () => { G.store.del(KEY); P.load(); };
  P.own = (id) => (G.CARDS[id] && G.CARDS[id].kind === 'charge') ? 99 : (P.d.collection[id] || 0);
  P.addCard = (id, n) => { const c = G.CARDS[id]; const lim = G.copyLimit(c); P.d.collection[id] = Math.min(lim, (P.d.collection[id] || 0) + (n || 1)); };
  P.removeCard = (id, n) => { const cur = P.d.collection[id] || 0; const nxt = Math.max(0, cur - (n || 1)); if (nxt > 0) P.d.collection[id] = nxt; else delete P.d.collection[id]; return cur - nxt; };
  P.inDecksMax = (id) => (P.d.decks || []).reduce((m, dk) => Math.max(m, P.countIn(dk.cards || [], id)), 0);
  P.uniqueOwned = () => Object.keys(P.d.collection).filter((id) => P.d.collection[id] > 0).length;
  P.collectible = () => G.CARD_ORDER.filter((id) => G.CARDS[id].kind !== 'charge');

  // ---------- Santuário: boosters, fragmentos e forja ----------
  P.DUST = { C: 2, U: 5, R: 12, E: 30, L: 60 };          // Essência por cópia acima do limite
  P.CRAFT = { C: 5, U: 10, R: 20, E: 40, L: 80 };        // fragmentos para forjar
  P.FRAG_ESS = { C: 1, U: 2, R: 4, E: 8, L: 15 };        // Essência por fragmento excedente
  P.FRAG_CROWN = { C: 2, U: 5, R: 12, E: 25, L: 50 };    // Coroas por fragmento excedente (Mercado)
  P.EXCHANGE_INTEREST = 0.32;                            // 32% juros bancários
  P.EXCHANGE_TAX_TERR = 0.10;                            // 10% imposto territorial
  P.EXCHANGE_TAX_FED = 0.08;                             // 8% imposto federal
  P.EXCHANGE_RATE = 0.50;                                // 50% líquido (juros + tributos — nunca aposenta boosters!)
  P.FRAG_AMT = { C: [5, 10], U: [4, 8], R: [4, 8], E: [3, 7], L: [3, 6] };
  P.PITY = 150; // rede de segurança oculta (não é exibida)
  const RORD = P.RORD = ['C', 'U', 'R', 'E', 'L'];
  const W = P.W = { C: { C: 1 }, U: { U: 1 }, RP: { R: 0.922, E: 0.07, L: 0.008 }, CU: { C: 0.7, U: 0.3 }, EP: { E: 0.92, L: 0.08 }, R: { R: 1 }, E: { E: 1 }, L: { L: 1 }, TAG: { C: 0.5, U: 0.35, R: 0.13, E: 0.02 }, VAR: { U: 0.62, R: 0.32, E: 0.055, L: 0.005 }, FR: { C: 0.36, U: 0.28, R: 0.22, E: 0.10, L: 0.04 }, FRR: { R: 0.62, E: 0.28, L: 0.10 } };
  const coll = () => P.collectible().map((id) => G.CARDS[id]);
  const F = {
    any: () => true, creature: (c) => c.kind === 'creature', relic: (c) => c.kind === 'relic', effect: (c) => c.kind === 'effect', trap: (c) => c.kind === 'trap',
    decree: (c) => ['action', 'god', 'marker', 'trap', 'unique'].includes(c.kind), actionish: (c) => ['action', 'effect', 'god', 'marker', 'trap', 'unique'].includes(c.kind),
    aff: (a) => (c) => c.aff === a || (c.kind === 'effect' && c.fx.some((f) => f.aff === a)), region: (r) => (c) => c.region === r,
    tag: (tg) => (c) => c.kind === 'creature' && (c.tags || []).includes(tg), theme: (th) => (c) => c.theme === th, variant: (c) => !!c.variantOf, base: (c) => c.kind === 'creature' && !c.variantOf,
    neuCreature: (c) => c.kind === 'creature' && c.aff === 'neu',
    natalBase: (c) => ['h5_04', 'h5_05', 'h5_06', 'h5_07'].includes(c.id),
    natal: (c) => ['h5_04', 'h5_05', 'h5_06', 'h5_07'].includes(G.baseId(c.id))
  };
  const SL = (n, w, f) => ({ n, w, f: f || F.any });
  P.PACKS = [];
  const pk = (o) => P.PACKS.push(Object.assign({ lvl: 1, slots: [], frag: [], bonusFrag: 0, bonusFragF: null }, o));
  pk({ id: 'aprendiz', tier: 'basic', price: 150, art: 'h3_15', name: L('Selo do Aprendiz', 'Apprentice Seal'), desc: L('3 cartas Comuns e Incomuns. Barato, com boa chance de trazer fragmentos extras.', '3 Common and Uncommon cards. Cheap, with a solid chance of bonus fragments.'), slots: [SL(2, 'C'), SL(1, 'U')], bonusFrag: 0.55 });
  pk({ id: 'basic', tier: 'basic', price: 300, art: 'e1_25', name: L('Selos de Orvalon', 'Seals of Orvalon'), desc: L('O booster clássico: 3 Comuns, 1 Incomum e 1 Rara ou melhor. Quase sempre traz fragmentos.', 'The classic booster: 3 Commons, 1 Uncommon and 1 Rare or better. Almost always includes fragments.'), slots: [SL(3, 'C'), SL(1, 'U'), SL(1, 'RP')], bonusFrag: 0.80 });
  const AFFP = { ign: ['brasa', 'h1_01'], sac: ['solen', 'h3_14'], occ: ['umbra', 'h2_11'], ene: ['vort', 'h2_09'], pri: ['sylv', 'h1_09'] };
  Object.keys(AFFP).forEach((a) => { const reg = G.REGIONS[AFFP[a][0]].name; const f = F.aff(a); pk({ id: 'aff_' + a, tier: 'aff', price: 450, art: AFFP[a][1], name: L('Selos de ' + reg.pt, 'Seals of ' + reg.en), desc: L(`5 cartas ${G.AFF[a].ptPl}: 3 Comuns, 1 Incomum e 1 Rara ou melhor. Alta chance de fragmentos.`, `5 ${G.AFF[a].en} cards: 3 Commons, 1 Uncommon and 1 Rare or better. High chance of fragments.`), slots: [SL(3, 'C', f), SL(1, 'U', f), SL(1, 'RP', f)], bonusFrag: 0.80, bonusFragF: f }); });
  [['sahr', 'h1_17'], ['valc', 'h2_15']].forEach(([r, art]) => { const reg = G.REGIONS[r].name; pk({ id: 'reg_' + r, tier: 'aff', price: 450, lvl: 3, art, name: L('Selos de ' + reg.pt, 'Seals of ' + reg.en), desc: L(`3 criaturas de ${reg.pt} e 2 cartas variadas. Alta chance de fragmentos.`, `3 creatures from ${reg.en} and 2 assorted cards. High chance of fragments.`), slots: [SL(2, 'CU', F.region(r)), SL(1, 'RP', F.region(r)), SL(2, 'CU')], bonusFrag: 0.80, bonusFragF: F.region(r) }); });
  pk({ id: 'aff_neu', tier: 'theme', price: 500, lvl: 1, art: 'h5_01', name: L('Selos dos Sem-Bandeira', 'Bannerless Seals'), desc: L('2 criaturas Neutras garantidas (Kyle, Cora, Vespera Lendária e variantes!) + 3 cartas variadas e fragmentos Neutros.', '2 guaranteed Neutral creatures (Kyle, Cora, Legendary Vespera & variants!) + 3 assorted cards and Neutral fragments.'), slots: [SL(1, 'CU', F.neuCreature), SL(1, 'RP', F.neuCreature), SL(2, 'C'), SL(1, 'U')], bonusFrag: 0.85, bonusFragF: F.neuCreature });
  pk({ id: 'natal', tier: 'theme', price: 550, lvl: 1, art: 'h5_04', name: L('Selos de Natal', 'Christmas Seals'), desc: L('2 cartas natalinas garantidas (Pai Natal, Fantasma do Natal Presente, Fantasma do Natal Futuro, Krampus e variantes!) + 3 cartas variadas e fragmentos de Natal.', '2 guaranteed Christmas cards (Father Christmas, Ghost of Christmas Present, Ghost of Christmas Yet to Come, Krampus & variants!) + 3 assorted cards and Christmas fragments.'), slots: [SL(1, 'RP', F.natalBase), SL(1, 'VAR', F.natal), SL(2, 'C'), SL(1, 'U')], bonusFrag: 0.85, bonusFragF: F.natal });
  pk({ id: 'hoste', tier: 'kind', price: 400, art: 'h2_12', name: L('Hoste de Almas', 'Host of Souls'), desc: L('Só criaturas: 3 Comuns, 1 Incomum e 1 Rara ou melhor. Alta chance de fragmentos.', 'Creatures only: 3 Commons, 1 Uncommon and 1 Rare or better. High chance of fragments.'), slots: [SL(3, 'C', F.creature), SL(1, 'U', F.creature), SL(1, 'RP', F.creature)], bonusFrag: 0.80, bonusFragF: F.creature });
  pk({ id: 'arsenal', tier: 'kind', price: 400, art: 'r2_19', name: L('Arsenal de Relíquias', 'Relic Arsenal'), desc: L('5 Relíquias, com 1 Rara ou melhor. Alta chance de fragmentos.', '5 Relics, including 1 Rare or better. High chance of fragments.'), slots: [SL(3, 'C', F.relic), SL(1, 'U', F.relic), SL(1, 'RP', F.relic)], bonusFrag: 0.80, bonusFragF: F.relic });
  pk({ id: 'grimorio', tier: 'kind', price: 400, art: 'e2_11', name: L('Grimório Proibido', 'Forbidden Grimoire'), desc: L('5 Efeitos, com 1 Raro ou melhor. Alta chance de fragmentos.', '5 Effects, including 1 Rare or better. High chance of fragments.'), slots: [SL(3, 'C', F.effect), SL(1, 'U', F.effect), SL(1, 'RP', F.effect)], bonusFrag: 0.80, bonusFragF: F.effect });
  pk({ id: 'traps', tier: 'kind', price: 400, art: 't1_05', name: L('Câmara das Armadilhas', 'Chamber of Traps'), desc: L('5 Armadilhas (Selos Ocultos), com 1 Rara ou melhor e 85% de chance de fragmentos de Armadilhas.', '5 Traps (Hidden Seals), including 1 Rare or better and 85% chance of Trap fragments.'), slots: [SL(3, 'C', F.trap), SL(1, 'U', F.trap), SL(1, 'RP', F.trap)], bonusFrag: 0.85, bonusFragF: F.trap });
  pk({ id: 'decretos', tier: 'kind', price: 450, art: 'm_17', name: L('Decretos dos Deuses', 'Decrees of the Gods'), desc: L('4 cartas entre Ações, Deuses e Marcadores. Alta chance de fragmentos.', '4 cards among Actions, Gods and Markers. High chance of fragments.'), slots: [SL(2, 'CU', F.decree), SL(1, 'U', F.decree), SL(1, 'RP', F.decree)], bonusFrag: 0.80, bonusFragF: F.decree });
  [['coro', 'h2_03'], ['matilha', 'h1_04'], ['arqueira', 'h3_25']].forEach(([tg, art]) => pk({ id: 'tag_' + tg, tier: 'theme', price: 500, lvl: 2, art, name: L('Selos: ' + G.TAGS[tg].pt, 'Seals: ' + G.TAGS[tg].en), desc: L(`2 criaturas ${G.TAGS[tg].pt} e 3 cartas variadas. Alta chance de fragmentos.`, `2 ${G.TAGS[tg].en} creatures and 3 assorted cards. High chance of fragments.`), slots: [SL(2, 'TAG', F.tag(tg)), SL(2, 'C'), SL(1, 'U')], bonusFrag: 0.80, bonusFragF: F.tag(tg) }));
  [['blood', 'h1_01v'], ['eclipse', 'h1_02v'], ['ancestral', 'h1_03v'], ['spectral', 'h1_04v']].forEach(([th, art]) => { const nm = { blood: L('Lua Sangrenta', 'Blood Moon'), eclipse: L('Eclipse', 'Eclipse'), ancestral: L('Ancestral', 'Ancestral'), spectral: L('Espectral', 'Spectral') }[th]; pk({ id: 'th_' + th, tier: 'theme', price: 650, lvl: 4, art, name: L('Reflexos: ' + nm.pt, 'Reflections: ' + nm.en), desc: L(`3 variantes ${nm.pt} e 2 criaturas originais. Inclui chance de fragmentos.`, `3 ${nm.en} variants and 2 original creatures. High chance of fragments.`), slots: [SL(3, 'VAR', F.theme(th)), SL(2, 'CU', F.base)], bonusFrag: 0.85, bonusFragF: F.theme(th) }); });
  pk({ id: 'reflexos', tier: 'theme', price: 700, lvl: 4, art: 'h3_14v', name: L('Galeria de Reflexos', 'Gallery of Reflections'), desc: L('3 variantes de qualquer tema, 2 cartas variadas e fragmentos garantidos.', '3 variants of any theme, 2 assorted cards and guaranteed fragments.'), slots: [SL(3, 'VAR', F.variant), SL(2, 'CU')], frag: [SL(1, 'VAR', F.variant)] });
  pk({ id: 'bau', tier: 'premium', price: 1100, lvl: 3, art: 'e1_10', name: L('Baú do Coliseu', 'Coliseum Chest'), desc: L('12 cartas (7 Comuns, 3 Incomuns, 2 Raras+) e 2 pacotes de fragmentos garantidos.', '12 cards (7 Commons, 3 Uncommons, 2 Rares+) and 2 guaranteed fragment bundles.'), slots: [SL(7, 'C'), SL(3, 'U'), SL(2, 'RP')], frag: [SL(2, 'FR')] });
  pk({ id: 'aureo', tier: 'premium', price: 1400, lvl: 5, art: 'm_12', name: L('Selo Áureo', 'Golden Seal'), desc: L('2 Incomuns, 2 Raras, 1 Épica garantida (8% Lendária) e 1 pacote de fragmentos Raros+.', '2 Uncommons, 2 Rares, 1 guaranteed Epic (8% Legendary) and 1 Rare+ fragment bundle.'), slots: [SL(2, 'U'), SL(2, 'R'), SL(1, 'EP')], frag: [SL(1, 'FRR')] });
  pk({ id: 'relicario', tier: 'legend', price: 4000, lvl: 10, art: 'h2_20', name: L('Relicário Lendário', 'Legendary Reliquary'), desc: L('1 Rara, 1 Épica, 1 Lendária e 2 pacotes de fragmentos Raros+ garantidos.', '1 Rare, 1 Epic, 1 Legendary and 2 guaranteed Rare+ fragment bundles.'), slots: [SL(1, 'R'), SL(1, 'E'), SL(1, 'L')], frag: [SL(2, 'FRR')] });
  pk({ id: 'fr_cri', tier: 'frag', price: 200, art: 'h1_04v', name: L('Fragmentos de Criaturas', 'Creature Fragments'), desc: L('5 pacotes de fragmentos de criaturas para a Forja.', '5 bundles of creature fragments for the Forge.'), frag: [SL(5, 'FR', F.creature)] });
  pk({ id: 'fr_acao', tier: 'frag', price: 200, art: 'm_18', name: L('Fragmentos de Ações', 'Action Fragments'), desc: L('5 pacotes de fragmentos de Ações, Efeitos, Deuses e Marcadores.', '5 bundles of fragments of Actions, Effects, Gods and Markers.'), frag: [SL(5, 'FR', F.actionish)] });
  pk({ id: 'fr_rel', tier: 'frag', price: 200, art: 'r1_22', name: L('Fragmentos de Relíquias', 'Relic Fragments'), desc: L('5 pacotes de fragmentos de Relíquias.', '5 bundles of Relic fragments.'), frag: [SL(5, 'FR', F.relic)] });
  pk({ id: 'fr_var', tier: 'frag', price: 320, lvl: 4, art: 'h3_25v', name: L('Fragmentos de Variantes', 'Variant Fragments'), desc: L('5 pacotes de fragmentos de variantes.', '5 bundles of variant fragments.'), frag: [SL(5, 'VAR', F.variant)] });
  pk({ id: 'fr_raro', tier: 'frag', price: 700, lvl: 6, art: 'h2_09', name: L('Estilhaços Raros', 'Rare Shards'), desc: L('4 pacotes de fragmentos de cartas Raras, Épicas ou Lendárias.', '4 bundles of fragments of Rare, Epic or Legendary cards.'), frag: [SL(4, 'FRR')] });
  const wOf = (s) => (typeof s.w === 'string' ? W[s.w] : s.w);
  function rollR(w, rng) { const ks = Object.keys(w); let x = rng() * G.sum(ks, (k) => w[k]); for (const k of ks) { x -= w[k]; if (x <= 0) return k; } return ks[ks.length - 1]; }
  function pickCard(f, r, rng, avoid) {
    const pool = coll().filter(f).filter((c) => !(avoid && avoid.has(c.id))); const ri = RORD.indexOf(r);
    const order = RORD.slice().sort((a, b) => Math.abs(RORD.indexOf(a) - ri) - Math.abs(RORD.indexOf(b) - ri));
    for (const rr of order) { const p = pool.filter((c) => c.rarity === rr); if (p.length) return p[rng.int(p.length)].id; }
    return null;
  }
  P.packById = (id) => P.PACKS.find((p) => p.id === id);
  P.genPack = function (pack, rng) {
    const items = []; let gotL = false; const pity = (P.d.pity || 0) >= P.PITY - 1;
    const avoid = new Set((P.d.lastHigh || []).concat([]));
    pack.slots.forEach((s) => { const w = wOf(s); for (let k = 0; k < s.n; k++) { let r = rollR(w, rng); if (pity && !gotL && w.L) r = 'L'; const id = pickCard(s.f, r, rng, avoid) || pickCard(s.f, r, rng); if (id) { items.push({ type: 'card', id }); avoid.add(id); const rr = G.CARDS[id].rarity; if (rr === 'L') gotL = true; if (rr === 'L' || rr === 'E') { P.d.lastHigh = [id].concat(P.d.lastHigh || []).slice(0, 6); } } } });
    const fr = pack.frag.slice(); if (pack.bonusFrag && rng() < pack.bonusFrag) fr.push(SL(1, 'FR', pack.bonusFragF || F.any));
    fr.forEach((s) => { const w = wOf(s); for (let k = 0; k < s.n; k++) { const id = pickCard(s.f, rollR(w, rng), rng); if (id) { const a = P.FRAG_AMT[G.CARDS[id].rarity]; items.push({ type: 'frag', id, n: a[0] + rng.int(a[1] - a[0] + 1) }); } } });
    if (pack.slots.some((s) => wOf(s).L)) P.d.pity = gotL ? 0 : (P.d.pity || 0) + 1;
    return items;
  };
  P.openPack = function (id) {
    const pack = P.packById(id); if (!pack || !(P.d.packs[id] > 0)) return null; P.d.packs[id]--;
    const items = P.genPack(pack, G.rng((Date.now() ^ (Math.random() * 4294967295)) >>> 0));
    items.forEach((it) => {
      const c = G.CARDS[it.id];
      if (it.type === 'card') { const before = P.own(it.id); it.isNew = before === 0; if (before >= G.copyLimit(c)) { it.dup = P.DUST[c.rarity]; P.d.shards += it.dup; } else P.d.collection[it.id] = before + 1; if (c.rarity === 'L') P.d.stats.legendsPulled++; }
      else { P.d.frags[it.id] = (P.d.frags[it.id] || 0) + it.n; it.total = P.d.frags[it.id]; it.cost = P.CRAFT[c.rarity]; }
    });
    P.d.stats.boosters++; P.save(); return items;
  };
  // ---------- Calendário Sazonal de Promoções (oculto do usuário) ----------
  P.PROMO_CALENDAR = [
    { id: 'inverno_luz', name: L('Solstício da Luz', 'Solstice of Light'), start: [12, 20], end: [1, 5], packs: ['natal', 'aureo', 'basic', 'relicario'], discount: 0.30 },
    { id: 'ano_cinzas', name: L('Chamas do Novo Ciclo', 'Flames of the New Cycle'), start: [1, 6], end: [1, 19], packs: ['aff_ign', 'hoste', 'aprendiz'], discount: 0.25 },
    { id: 'sands_jan', name: L('Caravana de Sahrim', 'Caravan of Sahrim'), start: [1, 20], end: [2, 5], packs: ['reg_sahr', 'arsenal', 'fr_rel'], discount: 0.25 },
    { id: 'valc_fev', name: L('Festival de Valcoroa', 'Valcrown Festival'), start: [2, 6], end: [2, 22], packs: ['reg_valc', 'aff_neu', 'bau'], discount: 0.25 },
    { id: 'lua_sangue', name: L('Lua Sangrenta', 'Blood Moon Sale'), start: [2, 23], end: [3, 12], packs: ['th_blood', 'aff_occ', 'fr_var'], discount: 0.30 },
    { id: 'despertar_primal', name: L('Despertar Primal', 'Primal Awakening'), start: [3, 13], end: [3, 31], packs: ['aff_pri', 'tag_matilha', 'tag_arqueira'], discount: 0.25 },
    { id: 'solen_abr', name: L('Procissão de Solênia', 'Solenne Procession'), start: [4, 1], end: [4, 18], packs: ['aff_sac', 'decretos', 'aureo'], discount: 0.25 },
    { id: 'sombras_abr', name: L('Véu das Sombras', 'Veil of Shadows'), start: [4, 19], end: [5, 6], packs: ['traps', 'grimorio', 'fr_acao'], discount: 0.25 },
    { id: 'tempestade_mai', name: L('Tempestade de Vórtica', 'Vortica Storm'), start: [5, 7], end: [5, 24], packs: ['aff_ene', 'fr_raro', 'basic'], discount: 0.25 },
    { id: 'ancestral_jun', name: L('Ecos Ancestrais', 'Ancestral Echoes'), start: [5, 25], end: [6, 14], packs: ['th_ancestral', 'reflexos', 'fr_cri'], discount: 0.30 },
    { id: 'coliseu_jun', name: L('Grande Torneio', 'Grand Tournament'), start: [6, 15], end: [7, 5], packs: ['bau', 'aureo', 'hoste'], discount: 0.25 },
    { id: 'forja_jul', name: L('Semana da Forja', 'Forge Week'), start: [7, 6], end: [7, 25], packs: ['fr_cri', 'fr_acao', 'fr_rel', 'fr_var'], discount: 0.35 },
    { id: 'espectral_ago', name: L('Noite Espectral', 'Spectral Night'), start: [7, 26], end: [8, 15], packs: ['th_spectral', 'tag_coro', 'aff_occ'], discount: 0.25 },
    { id: 'arsenal_ago', name: L('Armas do Império', 'Empire Armory'), start: [8, 16], end: [9, 5], packs: ['arsenal', 'decretos', 'aff_ign'], discount: 0.25 },
    { id: 'equinocio_set', name: L('Equinócio de Orvalon', 'Equinox of Orvalon'), start: [9, 6], end: [9, 25], packs: ['basic', 'aff_sac', 'aff_pri'], discount: 0.25 },
    { id: 'eclipse_out', name: L('Eclipse de Umbravel', 'Eclipse of Umbravel'), start: [9, 26], end: [10, 15], packs: ['th_eclipse', 'reflexos', 'fr_raro'], discount: 0.30 },
    { id: 'noite_armadilhas', name: L('Noite das Armadilhas', 'Night of Traps'), start: [10, 16], end: [11, 2], packs: ['traps', 'grimorio', 'aff_occ'], discount: 0.30 },
    { id: 'finados_nov', name: L('Colheita das Almas', 'Soul Harvest'), start: [11, 3], end: [11, 22], packs: ['relicario', 'aureo', 'tag_coro'], discount: 0.25 },
    { id: 'penumbra_nov', name: L('Feira de Valcoroa', 'Valcrown Fair'), start: [11, 23], end: [12, 10], packs: ['aprendiz', 'basic', 'bau', 'arsenal', 'hoste'], discount: 0.35 },
    { id: 'advento_dez', name: L('Vigília de Inverno', 'Winter Vigil'), start: [12, 11], end: [12, 19], packs: ['natal', 'aff_neu', 'aff_ene'], discount: 0.25 }
  ];
  P.activePromos = function (date) {
    const dt = date instanceof Date ? date : new Date();
    const md = (dt.getMonth() + 1) * 100 + dt.getDate();
    return (P.PROMO_CALENDAR || []).filter((pr) => {
      const s = pr.start[0] * 100 + pr.start[1];
      const e = pr.end[0] * 100 + pr.end[1];
      return s <= e ? (md >= s && md <= e) : (md >= s || md <= e);
    });
  };
  P.packPromo = function (packOrId, date) {
    const id = typeof packOrId === 'string' ? packOrId : (packOrId && packOrId.id);
    if (!id) return null;
    const active = P.activePromos(date);
    let best = null;
    for (const pr of active) {
      if (pr.packs.includes('*') || pr.packs.includes(id)) {
        if (!best || pr.discount > best.discount) best = pr;
      }
    }
    return best ? { discount: best.discount, pct: Math.round(best.discount * 100), promo: best } : null;
  };
  P.packUnitPrice = (pack, date) => {
    const pr = P.packPromo(pack, date);
    return pr ? Math.max(10, Math.round(pack.price * (1 - pr.discount))) : pack.price;
  };
  P.packPrice = (pack, n, date) => Math.round(P.packUnitPrice(pack, date) * n * (n >= 5 ? 0.9 : 1));
  P.buyPack = (id, n) => { const pack = P.packById(id); n = n || 1; if (!pack) return false; const cost = P.packPrice(pack, n); if (P.d.level < pack.lvl || P.d.shards < cost) return false; P.d.shards -= cost; P.addPack(id, n); P.save(); return true; };
  P.addPack = (id, n) => { P.d.packs[id] = (P.d.packs[id] || 0) + (n || 1); };
  P.totalPacks = () => G.sum(Object.values(P.d.packs || {}));
  P.canCraft = (id) => (P.d.frags[id] || 0) >= P.CRAFT[G.CARDS[id].rarity] && P.own(id) < G.copyLimit(G.CARDS[id]);
  P.craft = (id) => { if (!P.canCraft(id)) return false; P.d.frags[id] -= P.CRAFT[G.CARDS[id].rarity]; P.d.collection[id] = P.own(id) + 1; P.d.stats.crafted = (P.d.stats.crafted || 0) + 1; P.save(); return true; };
  // teto de cartas raras nos decks da CPU, de acordo com o nível do jogador (mesma realidade de coleção)
  P.aiCap = () => { const l = P.d.level; return { L: l < 8 ? 0 : l < 20 ? 1 : 2, E: l < 5 ? 1 : l < 15 ? 2 : 4, R: l < 5 ? 4 : l < 15 ? 7 : 12 }; };
  P.craftableCount = () => Object.keys(P.d.frags || {}).filter((id) => P.canCraft(id)).length;
  // conversão de fragmentos excedentes (coleção cheia ou acima do necessário para fechar o limite)
  P.excessFrags = (id) => {
    const c = G.CARDS[id]; if (!c || c.kind === 'charge') return 0;
    const have = (P.d.frags && P.d.frags[id]) || 0; if (have <= 0) return 0;
    const needCopies = Math.max(0, G.copyLimit(c) - P.own(id));
    const maxUseful = needCopies * (P.CRAFT[c.rarity] || 10);
    return Math.max(0, have - maxUseful);
  };
  P.excessFragEssence = (id) => {
    const c = G.CARDS[id]; if (!c) return 0;
    return P.excessFrags(id) * (P.FRAG_ESS[c.rarity] || 1);
  };
  P.excessFragSummary = () => {
    const items = []; let totalFrags = 0, totalEss = 0, totalCrowns = 0;
    Object.keys(P.d.frags || {}).forEach((id) => {
      const c = G.CARDS[id]; if (!c) return;
      const ex = P.excessFrags(id); if (ex <= 0) return;
      const ess = ex * (P.FRAG_ESS[c.rarity] || 1);
      const crowns = ex * (P.FRAG_CROWN[c.rarity] || 2);
      items.push({ id, excess: ex, have: P.d.frags[id], ess, crowns, full: P.own(id) >= G.copyLimit(c), rate: P.FRAG_ESS[c.rarity] || 1, crownRate: P.FRAG_CROWN[c.rarity] || 2 });
      totalFrags += ex; totalEss += ess; totalCrowns += crowns;
    });
    items.sort((a, b) => b.ess - a.ess || b.excess - a.excess);
    return { items, totalFrags, totalEss, totalCrowns };
  };
  P.convertExcessFrags = (id, target) => {
    const ex = P.excessFrags(id); if (ex <= 0) return null;
    const c = G.CARDS[id];
    const toCrowns = target === 'crowns';
    const amt = ex * ((toCrowns ? P.FRAG_CROWN : P.FRAG_ESS)[c.rarity] || 1);
    P.d.frags[id] -= ex; if (P.d.frags[id] <= 0) delete P.d.frags[id];
    if (toCrowns) P.d.crowns = (P.d.crowns || 0) + amt;
    else P.d.shards += amt;
    P.d.stats.fragsConverted = (P.d.stats.fragsConverted || 0) + ex;
    P.save();
    return { id, frags: ex, ess: toCrowns ? 0 : amt, crowns: toCrowns ? amt : 0, target: toCrowns ? 'crowns' : 'shards' };
  };
  P.convertAllExcessFrags = (target) => {
    const sum = P.excessFragSummary(); if (!sum.totalFrags) return null;
    const toCrowns = target === 'crowns';
    sum.items.forEach((it) => {
      P.d.frags[it.id] -= it.excess;
      if (P.d.frags[it.id] <= 0) delete P.d.frags[it.id];
    });
    if (toCrowns) P.d.crowns = (P.d.crowns || 0) + sum.totalCrowns;
    else P.d.shards += sum.totalEss;
    P.d.stats.fragsConverted = (P.d.stats.fragsConverted || 0) + sum.totalFrags;
    P.save();
    return { cards: sum.items.length, frags: sum.totalFrags, ess: toCrowns ? 0 : sum.totalEss, crowns: toCrowns ? sum.totalCrowns : 0, target: toCrowns ? 'crowns' : 'shards' };
  };
  P.exchangeBreakdown = (shardsAmt) => {
    const gross = Math.max(0, Math.floor(Number(shardsAmt) || 0));
    const interest = Math.round(gross * P.EXCHANGE_INTEREST);
    const taxTerr = Math.round(gross * P.EXCHANGE_TAX_TERR);
    const taxFed = Math.round(gross * P.EXCHANGE_TAX_FED);
    const net = Math.max(0, gross - interest - taxTerr - taxFed);
    return { gross, interest, taxTerr, taxFed, net };
  };
  P.exchangeShardsToCrowns = (shardsAmt) => {
    const b = P.exchangeBreakdown(shardsAmt);
    if (b.gross < 20 || (P.d.shards || 0) < b.gross || b.net < 1) return null;
    P.d.shards -= b.gross;
    P.d.crowns = (P.d.crowns || 0) + b.net;
    P.save();
    return Object.assign({ spent: b.gross, got: b.net }, b);
  };

  // ---------- decks (limite base 8 + compra de slots extras com Essência) ----------
  P.BASE_DECK_SLOTS = 8;
  P.maxDeckSlots = () => P.BASE_DECK_SLOTS + (P.d.extraDeckSlots || 0);
  P.nextDeckSlotPrice = () => 1200 + (P.d.extraDeckSlots || 0) * 600;
  P.buyDeckSlot = () => {
    const cost = P.nextDeckSlotPrice();
    if ((P.d.shards || 0) < cost) return null;
    P.d.shards -= cost;
    P.d.extraDeckSlots = (P.d.extraDeckSlots || 0) + 1;
    P.save();
    return { slots: P.maxDeckSlots(), cost };
  };
  P.newDeckId = () => 'd' + Date.now().toString(36) + Math.floor(Math.random() * 1000);
  P.saveDeck = (deck) => { const i = P.d.decks.findIndex((d) => d.id === deck.id); if (i >= 0) P.d.decks[i] = deck; else { P.d.decks.push(deck); P.d.stats.decksBuilt++; } P.save(); };
  P.deleteDeck = (id) => { P.d.decks = P.d.decks.filter((d) => d.id !== id); if (P.d.activeDeck === id) P.d.activeDeck = P.d.decks[0] ? P.d.decks[0].id : null; P.save(); };
  P.validDecks = (formatId) => P.d.decks.filter((d) => G.validateDeck(d.cards, formatId).length === 0 && d.cards.every((id) => P.countIn(d.cards, id) <= P.own(id)));
  P.countIn = (cards, id) => cards.filter((x) => x === id).length;
  P.grantStarter = function (s) {
    const cards = G.starterDeck(s);
    cards.forEach((id) => { if (G.CARDS[id].kind !== 'charge') P.d.collection[id] = Math.max(P.d.collection[id] || 0, P.countIn(cards, id)); });
    const deck = { id: P.newDeckId(), name: s.name[G.lang] || s.name.pt, cards, cover: s.cover };
    P.d.decks.push(deck); P.d.activeDeck = deck.id; P.d.starter = s.id; P.addPack('basic', 3); P.d.avatar = s.cover; P.save();
  };

  // ---------- nível ----------
  P.xpNeed = (L) => 150 + 60 * L;
  P.ARENAS = [
    { id: 'coliseum', lvl: 1, art: 'e1_25', amb: 'coliseum', name: L('Coliseu das Almas', 'Coliseum of Souls'), desc: L('Pedra antiga marcada por séculos de duelos em Valcoroa.', 'Ancient stone scarred by centuries of Valcrown duels.') },
    { id: 'solen', lvl: 3, art: 'e2_02', amb: 'sac', name: L('Catedral de Solênia', 'Cathedral of Solenne'), desc: L('Vitrais dourados e cânticos solenes sob o olhar da Luz.', 'Gilded stained glass and solemn hymns beneath the Light.') },
    { id: 'brasa', lvl: 6, art: 'e1_18', amb: 'ign', name: L('Forja de Brasaforja', 'Forge of Emberforge'), desc: L('Bigornas incandescentes e magma pulsando sob os pés.', 'Glowing anvils and molten veins pulsing beneath your feet.') },
    { id: 'umbra', lvl: 10, art: 'e1_05', amb: 'occ', name: L('Necrópole de Umbravel', 'Necropolis of Umbravel'), desc: L('Criptas enevoadas onde ecos proibidos respondem ao sangue.', 'Shrouded crypts where forbidden echoes answer blood.') },
    { id: 'vort', lvl: 15, art: 'e2_05', amb: 'ene', name: L('Picos de Vórtica', 'Peaks of Vortica'), desc: L('Tempestades perpétuas e bobinas arcanas nas alturas.', 'Perpetual lightning storms and arcane coils in the heights.') },
    { id: 'sylv', lvl: 20, art: 'e2_10', amb: 'pri', name: L('Bosque de Sylvanor', 'Grove of Sylvanor'), desc: L('Raízes colossais e tambores ancestrais da caçada.', 'Colossal roots and ancestral war drums of the wild hunt.') }
  ];
  P.arenasUnlocked = () => P.ARENAS.filter((a) => P.d.level >= a.lvl);
  P.pickRandomArena = () => {
    const list = P.arenasUnlocked();
    return list[Math.floor(Math.random() * list.length)] || P.ARENAS[0];
  };
  P.addXP = function (n) {
    const d = P.d; d.xp += n; const ups = [];
    while (d.xp >= P.xpNeed(d.level)) { d.xp -= P.xpNeed(d.level); d.level++; const rw = { level: d.level, boosters: 1, shards: 0 }; if (d.level % 5 === 0) { rw.boosters++; rw.premium = true; rw.shards = 150; } const ar = P.ARENAS.find((a) => a.lvl === d.level); if (ar) rw.arena = ar.id; P.addPack('basic', 1); if (rw.premium) P.addPack('aureo', 1); d.shards += rw.shards; rw.frags = P.giveFrags(d.level % 5 === 0 ? 3 : 2, d.level % 5 === 0); ups.push(rw); }
    return ups;
  };

  // ---------- Elos ----------
  P.TIERS = [
    { min: 0, key: 'stone', color: '#8f8a84', name: L('Pedra', 'Stone') }, { min: 1000, key: 'bronze', color: '#c0844d', name: L('Bronze', 'Bronze') },
    { min: 1200, key: 'silver', color: '#c8d0da', name: L('Prata', 'Silver') }, { min: 1400, key: 'gold', color: '#e8c55e', name: L('Ouro', 'Gold') },
    { min: 1600, key: 'obsidian', color: '#9a7ae0', name: L('Obsidiana', 'Obsidian') }, { min: 1800, key: 'diamond', color: '#86e3ff', name: L('Diamante', 'Diamond') },
    { min: 2000, key: 'legend', color: '#ff9a4d', name: L('Lendário', 'Legendary') }
  ];
  P.rankOf = function (mmr) {
    let i = 0; P.TIERS.forEach((t, k) => { if (mmr >= t.min) i = k; });
    const t = P.TIERS[i]; const nx = P.TIERS[i + 1];
    let div = '';
    if (nx) { const lo = i === 0 ? 800 : t.min; const band = nx.min - lo; const pr = (mmr - lo) / band; div = pr < 1 / 3 ? 'III' : pr < 2 / 3 ? 'II' : 'I'; }
    return { i, t, div, label: t.name[G.lang] + (div ? ' ' + div : ''), next: nx };
  };

  // ---------- jogadores fictícios (1.680 únicos: 240 exclusivos por Elo, zero repetições) ----------
  P.fakes = (function () {
    const PER_TIER = 240;
    const total = P.TIERS.length * PER_TIER;
    const r = G.rng(77731);
    const names = G.genUniquePlayerNames ? G.genUniquePlayerNames(total, 202607) : Array.from({ length: total }, (_, i) => 'Summoner_' + (i + 1));
    const creatures = G.CARD_ORDER.filter((id) => G.CARDS[id].kind === 'creature');
    const out = [];
    for (let ti = 0; ti < P.TIERS.length; ti++) {
      const T = P.TIERS[ti], nx = P.TIERS[ti + 1];
      const lo = ti === 0 ? 720 : T.min, hi = nx ? nx.min - 1 : T.min + 520;
      for (let j = 0; j < PER_TIER; j++) {
        const i = ti * PER_TIER + j;
        const base = Math.round(lo + (j / PER_TIER) * (hi - lo) + (r() - 0.5) * 28);
        const affs = G.AFF_LIST; const aff = r.pick(affs); let aff2 = r.pick(affs); if (aff2 === aff) aff2 = null;
        out.push({ id: 'f' + i, tier: ti, name: names[i], base: G.clamp(base, 650, 2550), ph: r() * 6.28, f: 0.15 + r() * 0.4, aff, aff2, avatar: r.pick(creatures), level: Math.max(1, Math.round((base - 600) / 22 + r.int(10))) });
      }
    }
    return out;
  })();
  P.fakeMmr = (f, day) => Math.round(f.base + 55 * Math.sin(day * f.f + f.ph) + 22 * ((G.hash(day + ':' + f.id) % 1000) / 500 - 1));
  P.leaderboard = function () {
    const day = G.dayIndex();
    const myLow = (P.d.name || '').trim().toLowerCase();
    const list = P.fakes.filter((f) => !myLow || f.name.toLowerCase() !== myLow).map((f) => ({ name: f.name, mmr: P.fakeMmr(f, day), aff: f.aff, avatar: f.avatar, level: f.level, id: f.id }));
    list.push({ name: P.d.name || '—', mmr: P.d.mmr, aff: null, avatar: P.d.avatar, level: P.d.level, you: true });
    list.sort((a, b) => b.mmr - a.mmr); list.forEach((x, i) => { x.pos = i + 1; });
    return list;
  };
  P.onlineCount = () => { const h = new Date().getHours() + new Date().getMinutes() / 60; return Math.round(1400 + 900 * Math.sin((h - 8) / 24 * 6.283) + (G.hash(Math.floor(Date.now() / 60000)) % 180)); };
  P.oppSkill = function (rng) {
    const s = P.d.skill; const r = rng(); let v;
    if (r < 0.1) v = s - 0.22; else if (r > 0.9) v = s + 0.2; else v = s + (rng() - 0.5) * 0.1;
    return G.clamp(v, 0.08, 0.98);
  };
  P.findOpponent = function (mode, excludeId) {
    const rng = G.rng((Date.now() ^ (Math.random() * 1e9)) >>> 0); const day = G.dayIndex();
    const me = P.d.mmr; const myLow = (P.d.name || '').trim().toLowerCase();
    const pool = P.fakes.filter((f) => f.id !== excludeId && (!myLow || f.name.toLowerCase() !== myLow));
    const near = pool.map((f) => ({ f, m: P.fakeMmr(f, day) })).sort((a, b) => Math.abs(a.m - me) - Math.abs(b.m - me)).slice(0, 28);
    const pick = near[rng.int(near.length)];
    const skill = P.oppSkill(rng);
    return { id: pick.f.id, name: pick.f.name, mmr: mode === 'ranked' ? pick.m : null, avatar: pick.f.avatar, aff: pick.f.aff, aff2: pick.f.aff2, skill, q: G.clamp(skill + 0.1, 0.2, 0.95), level: pick.f.level, seed: rng.int(1e9) };
  };
  // Calendário do Ciclo das Luas (28 dias): uma oferenda por dia real, recompensas maiores nos marcos
  P.CAL = Array.from({ length: 28 }, (_, i) => { const d = i + 1;
    if (d === 7) return { ess: 120, frags: 3, big: true };
    if (d === 14) return { ess: 200, frags: 4, prim: 1, big: true };
    if (d === 21) return { ess: 250, frags: 5, rare: true, big: true };
    if (d === 28) return { ess: 600, frags: 8, rare: true, prim: 1, big: true };
    return { ess: 40 + Math.floor(d / 7) * 15 + (d % 7) * 5, frags: d % 3 === 0 ? 1 : 0 }; });
  // pacotes de fragmentos (preferindo cartas que faltam ou ainda não completas)
  P.giveFrags = (n, rare) => { const out = []; const rng = G.rng((Date.now() ^ (Math.random() * 1e9)) >>> 0); const pool = P.collectible().filter((id) => G.CARDS[id].kind !== 'charge' && P.own(id) < G.copyLimit(G.CARDS[id]));
    for (let k = 0; k < n && pool.length; k++) { const want = rare && k === 0 ? pool.filter((id) => 'REL'.includes(G.CARDS[id].rarity)) : pool; const src = want.length ? want : pool; const id = src[rng.int(src.length)]; const a = P.FRAG_AMT[G.CARDS[id].rarity]; const q = a[0] + rng.int(a[1] - a[0] + 1); P.d.frags[id] = (P.d.frags[id] || 0) + q; out.push({ id, n: q }); }
    return out; };
  P.calCanClaim = () => { const c = P.d.calendar || {}; return c.last !== G.todayKey(); };
  P.claimCalendar = () => { const c = P.d.calendar = P.d.calendar || { day: 0, last: null, cycle: 1 }; if (!P.calCanClaim()) return null; const rw = Object.assign({}, P.CAL[c.day]); P.d.shards += rw.ess || 0; if (rw.prim) P.d.essences = (P.d.essences || 0) + rw.prim; rw.got = rw.frags ? P.giveFrags(rw.frags, rw.rare) : []; c.last = G.todayKey(); c.day++; if (c.day >= 28) { c.day = 0; c.cycle++; } P.save(); return rw; };
  // Eventos datados (estrutura para o futuro Modo Campeonato: um embate por dia)
  P.events = () => { const now = new Date(); const sat = new Date(now); sat.setDate(now.getDate() + ((6 - now.getDay() + 7) % 7 || 7)); const fmt = (dt) => dt.toLocaleDateString(G.lang === 'en' ? 'en-US' : 'pt-BR', { day: '2-digit', month: 'short' });
    const e2 = new Date(sat); e2.setDate(sat.getDate() + 14);
    return [{ id: 'cup_blood', name: { pt: 'Torneio da Lua Sangrenta', en: 'Blood Moon Tournament' }, desc: { pt: 'Chave de 64 Invocadores por Elo · melhor de 3 · em breve', en: '64-Summoner bracket per Rank · best of 3 · coming soon' }, when: fmt(sat), start: sat.getTime(), days: 6, status: 'soon' },
      { id: 'cup_eclipse', name: { pt: 'Copa do Eclipse', en: 'Eclipse Cup' }, desc: { pt: 'Disputa entre as camadas Mid Tier · em breve', en: 'Mid Tier showdown · coming soon' }, when: fmt(e2), start: e2.getTime(), days: 6, status: 'soon' }]; };
  P.checkDaily = function () { return P.calCanClaim(); };
  // ===================== QUINTESSÊNCIAS (A GRANDE RODA DOS CINCO) =====================
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  P.MAX_RUNE_PAGES = 12;
  P.pages = () => { const d = P.d; if (!d.runePages || d.runePages.length < 3) d.runePages = [0, 1, 2].map((i) => (d.runePages && d.runePages[i]) || { id: 'pg' + i, name: ROMAN[i], deckId: null, runes: [] }); return d.runePages; };
  P.nextRunePagePrice = () => 2500 + Math.max(0, P.pages().length - 3) * 1500;
  P.buyRunePage = () => {
    const pgs = P.pages();
    if (pgs.length >= P.MAX_RUNE_PAGES) return { ok: false, err: 'max' };
    const cost = P.nextRunePagePrice();
    if ((P.d.shards || 0) < cost) return { ok: false, err: 'poor' };
    P.d.shards -= cost;
    const idx = pgs.length;
    pgs.push({ id: 'pg' + idx + '_' + Date.now().toString(36), name: ROMAN[idx] || String(idx + 1), deckId: null, runes: [] });
    P.save();
    return { ok: true, idx, cost };
  };
  P.pageCost = (pg) => pg.runes.reduce((s, id) => s + (G.RUNES[id] ? G.RUNES[id].cost : 0), 0);
  P.runeOwned = (id) => !!(P.d.runesOwned || {})[id];
  P.runeReqMet = (pg, id) => {
    const r = G.RUNES[id]; if (!r) return false;
    if (!r.req || !r.req.length) return true;
    return r.req.some((pid) => pg.runes.includes(pid));
  };
  P.unlockRune = (id) => { const r = G.RUNES[id]; if (!r) return 'bad'; if (P.runeOwned(id)) return 'owned'; if ((P.d.essences || 0) < r.cost) return 'poor'; P.d.essences -= r.cost; P.d.runesOwned[id] = 1; P.save(); return 'ok'; };
  P.toggleRune = (pi, id) => {
    const pg = P.pages()[pi]; const r = G.RUNES[id]; if (!pg || !r) return 'bad';
    const i = pg.runes.indexOf(id);
    if (i >= 0) {
      pg.runes.splice(i, 1);
      // Remove em cascata qualquer runa equipada que perdeu todos os seus pré-requisitos
      let pruned = true;
      while (pruned) {
        pruned = false;
        for (let k = pg.runes.length - 1; k >= 0; k--) {
          if (!P.runeReqMet(pg, pg.runes[k])) { pg.runes.splice(k, 1); pruned = true; }
        }
      }
      P.save(); return 'off';
    }
    if (!P.runeOwned(id)) return 'locked';
    if (!P.runeReqMet(pg, id)) return 'prereq';
    if (r.tier === 3 && pg.runes.filter((x) => G.RUNES[x] && G.RUNES[x].tier === 3).length >= 2) return 'quint';
    if (P.pageCost(pg) + r.cost > G.RUNE_BUDGET) return 'budget';
    pg.runes.push(id); P.save(); return 'on';
  };
  P.runePageForDeck = (deckId) => P.pages().find((x) => x.deckId && x.deckId === deckId) || null;
  P.runesForDeck = (deckId) => { const pg = P.runePageForDeck(deckId); return pg ? pg.runes.filter((id) => G.RUNES[id] && P.runeOwned(id)) : []; };
  // ===================== PERÍCIA =====================
  P.MASTERY = [40, 150, 400, 1000];
  P.masteryStats = (id) => (P.d.mastery || {})[G.baseId(id)] || { plays: 0, wins: 0, kos: 0, falls: 0 };
  P.masteryPts = (id) => { const m = P.masteryStats(id); return Math.max(0, m.plays * 2 + m.wins * 5 + m.kos * 4 - m.falls); };
  P.masteryLv = (id) => { const p = P.masteryPts(id); let l = 0; P.MASTERY.forEach((v, i) => { if (p >= v) l = i + 1; }); return l; };
  P.topMastery = (n) => Object.keys(P.d.mastery || {}).filter((id) => G.CARDS[id]).map((id) => ({ id, pts: P.masteryPts(id), lv: P.masteryLv(id) })).sort((a, b) => b.pts - a.pts).slice(0, n || 5);
  P.deckMastery = (cards) => { let best = null; G.uniq((cards || []).filter((id) => G.CARDS[id] && G.CARDS[id].kind === 'creature').map((id) => G.baseId(id))).forEach((b) => { const pts = P.masteryPts(b); if (!best || pts > best.pts) best = { id: b, pts, lv: P.masteryLv(b) }; }); return best; };
  // ===================== CAMPEONATO =====================
  const rf = (rng) => rng.int(1000000) / 1000000;
  P.dayNow = () => G.dayIndex() + (+G.store.get('orvDayShift', 0) || 0);
  P.CUP_NAMES = [L('Torneio da Lua Sangrenta', 'Blood Moon Tournament'), L('Copa do Eclipse', 'Eclipse Cup'), L('Torneio Ancestral', 'Ancestral Tournament'), L('Copa Espectral', 'Spectral Cup')];
  P.CUP_REWARDS = { 1: { ess: 2000, crowns: 2500, prim: 5, trophy: 'gold' }, 2: { ess: 1000, crowns: 1200, prim: 3, trophy: 'silver' }, 3: { ess: 500, crowns: 600, prim: 2 }, 5: { ess: 250, crowns: 300, prim: 1 } };
  // ranking de cada Elo: 240 Invocadores fictícios EXCLUSIVOS daquele Elo + você (Pro 1–64, Mid 65–128, Bottom 129–192)
  P.eloBoard = (ti) => { const T = P.TIERS[ti], nx = P.TIERS[ti + 1]; const lo = ti === 0 ? 800 : T.min, hi = nx ? nx.min - 1 : T.min + 600; const rng = G.rng((ti + 1) * 7919 + P.dayNow() * 31);
    const myLow = (P.d.name || '').trim().toLowerCase();
    const slice = P.fakes.slice(ti * 240, (ti + 1) * 240);
    const arr = []; for (let i = 0; i < slice.length; i++) { const f = slice[i]; if (myLow && f.name.toLowerCase() === myLow) continue; arr.push({ name: f.name, avatar: f.avatar, aff: f.aff, aff2: f.aff2, level: f.level, mmr: Math.round(lo + rf(rng) * (hi - lo)) }); }
    if (P.rankOf(P.d.mmr).i === ti) arr.push({ name: P.d.name, avatar: P.d.avatar, mmr: P.d.mmr, level: P.d.level, you: true });
    arr.sort((a, b) => b.mmr - a.mmr); arr.forEach((x, i) => { x.pos = i + 1; x.tier = i < 64 ? 'pro' : i < 128 ? 'mid' : i < 192 ? 'bot' : null; }); return arr; };
  P.myCupTier = () => { const b = P.eloBoard(P.rankOf(P.d.mmr).i); const me = b.find((x) => x.you); return { tier: me.tier, pos: me.pos }; };
  // um torneio por semana: rodadas de segunda a sábado (um embate por dia); inscrições no domingo e na segunda
  P.cupInfo = () => { const di = P.dayNow() - 4; const c = Math.floor(di / 7), dc = ((di % 7) + 7) % 7; const idx = dc <= 5 ? c : c + 1; return { idx, name: P.CUP_NAMES[((idx % 4) + 4) % 4], running: dc <= 5, round: dc <= 5 ? dc + 1 : 0, reg: dc === 6 || dc === 0, start: idx * 7 + 4 }; };
  P.CUP_FEE = 400; // Taxa de inscrição em Essência para campeonatos
  P.cupEnroll = () => { const ci = P.cupInfo(); const d = P.d; if (d.cup && d.cup.id === ci.idx) return 'already'; if (!ci.reg) return 'closed';
    const ti = P.rankOf(d.mmr).i; const board = P.eloBoard(ti); const me = board.find((x) => x.you); if (!me.tier) return 'unq';
    if ((d.shards || 0) < P.CUP_FEE) return 'poor';
    d.shards -= P.CUP_FEE;
    const off = { pro: 0, mid: 64, bot: 128 }[me.tier]; const slice = board.slice(off, off + 64).map((x) => Object.assign({}, x)); const rng = G.rng(ci.idx * 131 + ti * 17);
    for (let i = slice.length - 1; i > 0; i--) { const j = rng.int(i + 1); [slice[i], slice[j]] = [slice[j], slice[i]]; }
    d.cup = { id: ci.idx, name: ci.name, tier: me.tier, rank: ti, start: ci.start, bracket: slice, rounds: [slice.map((_, i) => i)], round: 0, score: [0, 0], alive: true, done: false, results: [], place: null, lastDeck: null };
    P.save(); return 'ok'; };
  const cupWin = (c, a, b, r) => { const A = c.bracket[a], B = c.bracket[b]; const pa = 1 / (1 + Math.pow(10, (B.mmr - A.mmr) / 400)); return rf(G.rng(c.id * 977 + r * 131 + a * 7 + b)) < pa ? a : b; };
  const meIdx = (c) => c.bracket.findIndex((x) => x.you);
  P.cupOpp = () => { const c = P.d.cup; if (!c || !c.alive || c.done) return null; const L2 = c.rounds[c.round]; const i = L2.indexOf(meIdx(c)); if (i < 0) return null; return c.bracket[L2[i ^ 1]]; };
  function cupResolve(c, playerWon, wo) {
    const r = c.round + 1; const L2 = c.rounds[c.round]; const me = meIdx(c); const next = [];
    for (let i = 0; i < L2.length; i += 2) { const a = L2[i], b = L2[i + 1]; if (a === me || b === me) next.push(playerWon ? me : (a === me ? b : a)); else next.push(cupWin(c, a, b, r)); }
    const oi = L2[L2.indexOf(me) ^ 1]; c.results.push({ r, opp: c.bracket[oi].name, score: c.score.slice(), wo: !!wo, win: playerWon });
    c.rounds.push(next); c.round++; c.score = [0, 0];
    if (!playerWon) { c.alive = false; while (c.rounds[c.round].length > 1) { const L3 = c.rounds[c.round], n2 = []; for (let i = 0; i < L3.length; i += 2) n2.push(cupWin(c, L3[i], L3[i + 1], c.round + 1)); c.rounds.push(n2); c.round++; } cupFinish(c, r === 6 ? 2 : r === 5 ? 3 : r === 4 ? 5 : Math.pow(2, 6 - r) + 1); }
    else if (r === 6) cupFinish(c, 1);
  }
  function cupFinish(c, place) {
    const d = P.d; c.done = true; c.place = place; const rw = P.CUP_REWARDS[place]; c.reward = rw || null;
    if (rw) { d.shards += rw.ess; d.crowns = (d.crowns || 0) + (rw.crowns || 0); d.essences = (d.essences || 0) + rw.prim; if (rw.trophy) d.trophies.unshift({ id: 'c' + c.id, cup: c.name, place, kind: rw.trophy, tier: c.tier, rank: c.rank, cycle: c.id, deck: c.lastDeck || [], date: Date.now() }); }
    d.cupHistory.unshift({ id: c.id, name: c.name, tier: c.tier, rank: c.rank, place }); d.cupHistory = d.cupHistory.slice(0, 30);
  }
  // dia do embate atual (1..6); rodadas que passaram sem jogar viram W.O.
  P.cupToday = () => { const c = P.d.cup; return c ? P.dayNow() - c.start + 1 : 0; };
  P.cupSync = () => { const c = P.d.cup; if (!c || c.done) return; const today = P.cupToday(); let ch = false; while (c.alive && !c.done && c.round < 6 && c.round + 1 < today) { cupResolve(c, false, true); ch = true; } if (ch) P.save(); };
  P.cupCanPlay = () => { const c = P.d.cup; if (!c || !c.alive || c.done) return false; const t = P.cupToday(); return t >= 1 && t <= 6 && c.round + 1 === t; };
  P.cupGame = (win, deck) => { const c = P.d.cup; if (!P.cupCanPlay()) return null; c.lastDeck = deck || c.lastDeck; c.score[win ? 0 : 1]++; let out = 'next'; if (c.score[0] >= 2) { cupResolve(c, true); out = c.done ? 'champion' : 'advance'; } else if (c.score[1] >= 2) { cupResolve(c, false); out = 'out'; } P.save(); return out; };
  P.events = () => { const ci = P.cupInfo(); const fmt = (di) => new Date((di) * 864e5 + new Date().getTimezoneOffset() * 60000).toLocaleDateString(G.lang === 'en' ? 'en-US' : 'pt-BR', { day: '2-digit', month: 'short' });
    const nx = P.CUP_NAMES[(((ci.idx + 1) % 4) + 4) % 4];
    return [{ id: 'cup' + ci.idx, cup: true, name: ci.name, desc: ci.running ? L('Em andamento · embate ' + ci.round + ' de 6 hoje', 'In progress · bout ' + ci.round + ' of 6 today') : L('Inscrições abertas · começa amanhã', 'Registration open · starts tomorrow'), when: fmt(ci.start) },
      { id: 'cup' + (ci.idx + 1), cup: true, name: nx, desc: L('Chave de 64 por faixa do Elo · melhor de 3', '64-player bracket per Rank tier · best of 3'), when: fmt(ci.start + 7) }]; };

  // ---------- reputação e estilo ----------
  P.repLabel = (r) => r < 30 ? L('Duvidosa', 'Dubious') : r < 55 ? L('Neutra', 'Neutral') : r < 75 ? L('Honrada', 'Honored') : r < 90 ? L('Respeitada', 'Respected') : L('Lendária', 'Legendary');
  P.playstyle = function () {
    const s = P.d.stats; const m = Math.max(1, s.matches);
    const ax = {
      agg: G.clamp(Math.round((s.dmg / Math.max(1, s.turns)) / 0.9), 0, 100),
      mag: G.clamp(Math.round(s.effects / m * 12), 0, 100),
      ctl: G.clamp(Math.round(G.sum(Object.values(s.conds)) / m * 22), 0, 100),
      def: G.clamp(Math.round(s.heals / m / 1.4), 0, 100),
      str: G.clamp(Math.round((s.relics + s.abilities + s.retreats) / m * 9), 0, 100)
    };
    const keys = Object.keys(ax).sort((a, b) => ax[b] - ax[a]);
    const spread = ax[keys[0]] - ax[keys[4]];
    return { ax, key: s.matches < 3 ? 'new' : spread < 18 ? 'bal' : keys[0] };
  };

  // ---------- conquistas (Marcos) ----------
  P.ACH = (function () {
    const out = []; const add = (id, n, d, get, goal, sh) => out.push({ id, n, d, get, goal, sh: sh || 20 });
    const tiers = (id, arr, names, dpt, den, get, base) => arr.forEach((g, i) => add(id + '_' + g, L(names[i][0], names[i][1]), L(dpt.replace('{n}', G.fmtN(g, 'pt')), den.replace('{n}', G.fmtN(g, 'en'))), get, g, Math.round((base || 20) * (1 + i * 0.8))));
    const S = (k) => (d) => d.stats[k] || 0;
    tiers('wins', [1, 5, 10, 25, 50, 100, 250, 500, 1000], [['Primeiro Sangue', 'First Blood'], ['Aprendiz do Coliseu', 'Coliseum Apprentice'], ['Duelista', 'Duelist'], ['Veterano', 'Veteran'], ['Campeão Local', 'Local Champion'], ['Senhor das Arenas', 'Lord of Arenas'], ['Lenda Viva', 'Living Legend'], ['Imortal', 'Immortal'], ['Deus do Coliseu', 'God of the Coliseum']], 'Vença {n} partidas.', 'Win {n} matches.', S('wins'), 25);
    tiers('rwins', [1, 5, 10, 25, 50, 100, 250, 500], [['Glória I', 'Glory I'], ['Glória II', 'Glory II'], ['Glória III', 'Glory III'], ['Glória IV', 'Glory IV'], ['Glória V', 'Glory V'], ['Glória VI', 'Glory VI'], ['Glória VII', 'Glory VII'], ['Glória VIII', 'Glory VIII']], 'Vença {n} partidas no Coliseu das Almas.', 'Win {n} matches in the Coliseum of Souls.', S('rankedWins'), 30);
    tiers('matches', [1, 10, 50, 100, 500, 1000], [['O Primeiro Selo', 'The First Seal'], ['Frequentador', 'Regular'], ['Assíduo', 'Devoted'], ['Incansável', 'Tireless'], ['Obcecado', 'Obsessed'], ['Eterno Invocador', 'Eternal Summoner']], 'Jogue {n} partidas.', 'Play {n} matches.', S('matches'), 15);
    tiers('kos', [10, 50, 100, 250, 500, 1000, 2500, 5000], [['Ceifador I', 'Reaper I'], ['Ceifador II', 'Reaper II'], ['Ceifador III', 'Reaper III'], ['Ceifador IV', 'Reaper IV'], ['Ceifador V', 'Reaper V'], ['Ceifador VI', 'Reaper VI'], ['Ceifador VII', 'Reaper VII'], ['Ceifador VIII', 'Reaper VIII']], 'Derrote {n} criaturas.', 'Defeat {n} creatures.', S('kos'), 20);
    G.AFF_LIST.forEach((a) => {
      const an = G.AFF[a];
      [10, 50, 200].forEach((g, i) => add('kaff_' + a + '_' + g, L('Caçador ' + an.pt + ' ' + 'I'.repeat(i + 1), an.en + ' Hunter ' + 'I'.repeat(i + 1)), L(`Derrote ${g} criaturas ${an.ptPl}.`, `Defeat ${g} ${an.en} creatures.`), (d) => d.stats.kosAff[a] || 0, g, 20 + i * 25));
      [1, 10, 25, 100].forEach((g, i) => add('waff_' + a + '_' + g, L('Devoto ' + an.pt + ' ' + 'I'.repeat(i + 1), an.en + ' Devotee ' + 'I'.repeat(i + 1)), L(`Vença ${g} partidas com um deck majoritariamente ${an.pt}.`, `Win ${g} matches with a mostly ${an.en} deck.`), (d) => d.stats.winsAff[a] || 0, g, 20 + i * 25));
    });
    tiers('dmg', [1000, 10000, 50000, 100000, 500000], [['Golpe Firme', 'Firm Strike'], ['Destruidor', 'Destroyer'], ['Aniquilador', 'Annihilator'], ['Cataclismo', 'Cataclysm'], ['Fim dos Tempos', 'End of Days']], 'Cause {n} de dano no total.', 'Deal {n} total damage.', S('dmg'), 25);
    tiers('hit', [80, 120, 160, 200, 250], [['Impacto', 'Impact'], ['Esmagador', 'Crusher'], ['Fúria Divina', 'Divine Fury'], ['Golpe Lendário', 'Legendary Blow'], ['Além do Limite', 'Beyond the Limit']], 'Cause {n} ou mais de dano em um único ataque.', 'Deal {n}+ damage with a single attack.', S('maxHit'), 25);
    tiers('prizes', [10, 50, 200, 1000], [['Colecionador de Almas', 'Soul Collector'], ['Mercador de Almas', 'Soul Merchant'], ['Senhor das Almas', 'Lord of Souls'], ['Devorador de Almas', 'Soul Devourer']], 'Pegue {n} Almas.', 'Claim {n} Souls.', S('prizes'), 20);
    tiers('perfect', [1, 10, 50], [['Intocável', 'Untouchable'], ['Imaculado', 'Immaculate'], ['Perfeição', 'Perfection']], 'Vença {n} partidas sem perder nenhuma Alma.', 'Win {n} matches without losing a Soul.', S('perfect'), 40);
    tiers('comeback', [1, 10], [['Virada', 'Comeback'], ['Rei das Viradas', 'Comeback King']], 'Vença {n} partidas depois de estar 2+ Almas atrás.', 'Win {n} matches after being 2+ Souls behind.', S('comebacks'), 40);
    [['prizes', 'Pelas Almas', 'By the Souls', 'Vença pegando todas as Almas.', 'Win by claiming all Souls.'], ['wipe', 'Terra Arrasada', 'Scorched Earth', 'Vença deixando o oponente sem criaturas.', 'Win by leaving the opponent with no creatures.'], ['deckout', 'Paciência Ancestral', 'Ancestral Patience', 'Vença pelo Esgotamento do deck do oponente.', 'Win by the opponent’s deck Exhaustion.']].forEach((x) => add('reason_' + x[0], L(x[1], x[2]), L(x[3], x[4]), (d) => d.stats.winReasons[x[0]] || 0, 1, 40));
    tiers('asc', [1, 10, 50, 200], [['Ascensão', 'Ascension'], ['Transcendência', 'Transcendence'], ['Apoteose', 'Apotheosis'], ['Divindade', 'Divinity']], 'Ascenda {n} criaturas.', 'Ascend {n} creatures.', S('ascends'), 20);
    Object.keys(G.COND).forEach((k) => [5, 50].forEach((g, i) => add('cond_' + k + '_' + g, L('Mestre do ' + G.COND_NOUN[k].pt + ' ' + 'I'.repeat(i + 1), G.COND_NOUN[k].en + ' Master ' + 'I'.repeat(i + 1)), L(`Aplique ${G.COND_NOUN[k].pt} ${g} vezes.`, `Apply ${G.COND_NOUN[k].en} ${g} times.`), (d) => d.stats.conds[k] || 0, g, 20 + i * 30)));
    tiers('heals', [500, 5000, 20000], [['Mãos Curadoras', 'Healing Hands'], ['Santo', 'Saint'], ['Milagreiro', 'Miracle Worker']], 'Cure {n} de dano no total.', 'Heal {n} total damage.', S('heals'), 25);
    tiers('effects', [10, 100, 500, 2000], [['Iniciado Arcano', 'Arcane Initiate'], ['Arcanista', 'Arcanist'], ['Arquimago', 'Archmage'], ['Tecelão da Realidade', 'Reality Weaver']], 'Jogue {n} Efeitos.', 'Play {n} Effects.', S('effects'), 20);
    tiers('relics', [10, 100, 500], [['Relicário', 'Reliquary'], ['Guardião de Relíquias', 'Relic Keeper'], ['Museu Vivo', 'Living Museum']], 'Ligue {n} Relíquias.', 'Attach {n} Relics.', S('relics'), 20);
    tiers('actions', [10, 100, 500], [['Estrategista', 'Strategist'], ['Comandante', 'Commander'], ['Grão-Mestre', 'Grandmaster']], 'Jogue {n} Ações.', 'Play {n} Actions.', S('actions'), 20);
    G.CARD_ORDER.filter((id) => G.CARDS[id].kind === 'god').forEach((id) => { const c = G.CARDS[id]; [1, 25].forEach((g, i) => add('god_' + id + '_' + g, L((i ? 'Sumo Sacerdote de ' : 'Devoção a ') + c.name.pt, (i ? 'High Priest of ' : 'Devotion to ') + c.name.en), L(`Coloque ${c.name.pt} no Domínio ${g} vez(es).`, `Put ${c.name.en} in the Dominion ${g} time(s).`), (d) => d.stats.gods[id] || 0, g, 20 + i * 40)); });
    tiers('boosters', [1, 10, 25, 50, 100, 250], [['Primeiro Selo Rompido', 'First Seal Broken'], ['Colecionador', 'Collector'], ['Garimpeiro', 'Prospector'], ['Arqueólogo', 'Archaeologist'], ['Caçador de Tesouros', 'Treasure Hunter'], ['Mestre dos Selos', 'Seal Master']], 'Abra {n} boosters.', 'Open {n} boosters.', S('boosters'), 15);
    tiers('legpull', [1, 5, 10], [['Toque Lendário', 'Legendary Touch'], ['Abençoado', 'Blessed'], ['Escolhido dos Deuses', 'Chosen of the Gods']], 'Encontre {n} cartas Lendárias em boosters.', 'Pull {n} Legendary cards from boosters.', S('legendsPulled'), 40);
    const total = P.collectible().length;
    [20, 50, 100, 150, total].forEach((g, i) => add('coll_' + g, L(['Acervo', 'Biblioteca', 'Galeria', 'Tesouraria', 'Grimório Completo'][i], ['Hoard', 'Library', 'Gallery', 'Treasury', 'Complete Grimoire'][i]), L(`Tenha ${g} cartas diferentes.`, `Own ${g} different cards.`), () => P.uniqueOwned(), g, 25 + i * 30));
    G.AFF_LIST.forEach((a) => { const ids = G.CARD_ORDER.filter((id) => G.CARDS[id].kind === 'creature' && G.CARDS[id].aff === a); add('collaff_' + a, L('Todas as almas: ' + G.AFF[a].pt, 'Every soul: ' + G.AFF[a].en), L(`Tenha todas as criaturas ${G.AFF[a].ptPl}.`, `Own every ${G.AFF[a].en} creature.`), (d) => ids.filter((id) => d.collection[id]).length, ids.length, 100); });
    tiers('level', [5, 10, 20, 30, 50, 75, 100], [['Desperto', 'Awakened'], ['Adepto', 'Adept'], ['Conjurador', 'Conjurer'], ['Mestre Invocador', 'Master Summoner'], ['Arcano Supremo', 'Supreme Arcane'], ['Avatar', 'Avatar'], ['Herdeiro da Coroa', 'Heir to the Crown']], 'Alcance o nível {n}.', 'Reach level {n}.', (d) => d.level, 30);
    P.TIERS.slice(1).forEach((t, i) => add('tier_' + t.key, L('Elo ' + t.name.pt, t.name.en + ' Rank'), L(`Alcance o Elo ${t.name.pt} no Coliseu.`, `Reach ${t.name.en} in the Coliseum.`), (d) => d.peak, t.min, 40 + i * 30));
    tiers('streak', [3, 5, 10, 15], [['Embalado', 'On a Roll'], ['Imparável', 'Unstoppable'], ['Invicto', 'Undefeated'], ['Lenda Invicta', 'Unbeaten Legend']], 'Vença {n} partidas seguidas.', 'Win {n} matches in a row.', S('bestStreak'), 30);
    add('fast_10', L('Blitz', 'Blitz'), L('Vença em 10 turnos ou menos (total).', 'Win in 10 total turns or fewer.'), (d) => d.stats.fastWin <= 10 ? 1 : 0, 1, 40);
    add('fast_7', L('Relâmpago', 'Lightning'), L('Vença em 7 turnos ou menos (total).', 'Win in 7 total turns or fewer.'), (d) => d.stats.fastWin <= 7 ? 1 : 0, 1, 60);
    tiers('legko', [1, 10, 50], [['Mata-Lendas', 'Legend Slayer'], ['Ruína das Lendas', 'Bane of Legends'], ['Fim dos Mitos', 'End of Myths']], 'Derrote {n} Lendas.', 'Defeat {n} Legends.', S('legendKos'), 30);
    tiers('spect', [1, 10, 50], [['Espectador', 'Spectator'], ['Analista', 'Analyst'], ['Cronista', 'Chronicler']], 'Assista {n} duelos no modo Espectador.', 'Watch {n} duels in Spectator mode.', S('spectated'), 10);
    tiers('train', [1, 10], [['Aquecimento', 'Warm-up'], ['Disciplina', 'Discipline']], 'Jogue {n} partidas de Treino.', 'Play {n} Training matches.', S('trainMatches'), 10);
    tiers('adv', [1, 10], [['Aprendiz Atento', 'Attentive Apprentice'], ['Discípulo do Mentor', 'Mentor’s Disciple']], 'Vença {n} partidas de Treino Avançado.', 'Win {n} Advanced Training matches.', S('advWins'), 15);
    add('tutorial', L('Leitor de Grimórios', 'Grimoire Reader'), L('Conclua o tutorial.', 'Finish the tutorial.'), (d) => d.tutorialDone ? 1 : 0, 1, 50);
    tiers('decks', [1, 5, 10], [['Arquiteto', 'Architect'], ['Engenheiro de Decks', 'Deck Engineer'], ['Mestre Construtor', 'Master Builder']], 'Crie {n} decks.', 'Build {n} decks.', S('decksBuilt'), 15);
    tiers('abil', [10, 100, 500], [['Dom Revelado', 'Gift Revealed'], ['Dom Dominado', 'Gift Mastered'], ['Dom Supremo', 'Supreme Gift']], 'Use {n} Doms.', 'Use {n} Gifts.', S('abilities'), 15);
    tiers('mark', [10, 100], [['Afortunado', 'Fortunate'], ['Sorte dos Deuses', 'Luck of the Gods']], 'Ative {n} Marcadores.', 'Trigger {n} Markers.', S('markers'), 15);
    G.CARD_ORDER.forEach((id) => {
      const c = G.CARDS[id]; if (!['creature', 'effect', 'relic'].includes(c.kind)) return;
      const verb = { creature: ['Invocação', 'Summoning', 'Coloque em jogo', 'Put into play'], effect: ['Ritual', 'Ritual', 'Jogue', 'Play'], relic: ['Relíquia', 'Relic', 'Ligue', 'Attach'] }[c.kind];
      add('card_' + id, L(verb[0] + ': ' + c.name.pt, verb[1] + ': ' + c.name.en), L(`${verb[2]} ${c.name.pt} em uma partida.`, `${verb[3]} ${c.name.en} in a match.`), (d) => d.stats.played[id] || 0, 1, 5);
    });
    return out;
  })();
  P.checkAch = function () {
    const out = [];
    P.ACH.forEach((a) => { if (P.d.ach[a.id]) return; let v = 0; try { v = a.get(P.d); } catch (e) { } if (v >= a.goal) { P.d.ach[a.id] = Date.now(); P.d.shards += a.sh; out.push(a); } });
    if (out.length) P.save(); return out;
  };

  // ---------- registro de partida ----------
  P.recordMatch = function (info) {
    const d = P.d; const s = d.stats; const st = info.st || {}; const win = info.win;
    const res = { xp: 0, shards: 0, mmrDelta: 0, ups: [], ach: [] };
    if (info.mode === 'spectate') { s.spectated++; res.ach = P.checkAch(); P.save(); return res; }
    s.matches++; s.turns += st.turns || 0;
    if (win === true) s.wins++; else if (win === false) s.losses++; else s.draws++;
    if (info.mode === 'train') s.trainMatches++;
    s.kos += st.kos || 0; Object.keys(st.kosAff || {}).forEach((k) => { s.kosAff[k] = (s.kosAff[k] || 0) + st.kosAff[k]; });
    s.dmg += st.dmg || 0; s.maxHit = Math.max(s.maxHit, st.maxHit || 0); s.prizes += st.prizes || 0; s.ascends += st.ascends || 0;
    Object.keys(st.conds || {}).forEach((k) => { s.conds[k] = (s.conds[k] || 0) + st.conds[k]; });
    s.heals += st.heals || 0; s.effects += (st.effects || []).length; s.relics += (st.relics || []).length; s.actions += st.actions || 0;
    (st.gods || []).forEach((id) => { s.gods[id] = (s.gods[id] || 0) + 1; });
    (st.creatures || []).concat(st.effects || [], st.relics || []).forEach((id) => { s.played[id] = (s.played[id] || 0) + 1; });
    const mBefore = {}; G.uniq((st.creatures || []).map((id) => G.baseId(id))).forEach((b) => { mBefore[b] = P.masteryLv(b); });
    G.uniq(st.creatures || []).forEach((id) => { const b = G.baseId(id); const m = d.mastery[b] = d.mastery[b] || { plays: 0, kos: 0, falls: 0, wins: 0 }; m.plays++; if (win === true) m.wins++; });
    Object.keys(st.killsBy || {}).forEach((id) => { const b = G.baseId(id); const m = d.mastery[b] = d.mastery[b] || { plays: 0, kos: 0, falls: 0, wins: 0 }; m.kos += st.killsBy[id]; });
    Object.keys(st.fallen || {}).forEach((id) => { const b = G.baseId(id); const m = d.mastery[b] = d.mastery[b] || { plays: 0, kos: 0, falls: 0, wins: 0 }; m.falls += st.fallen[id]; });
    res.mastery = Object.keys(mBefore).map((b) => ({ id: b, from: mBefore[b], to: P.masteryLv(b) })).filter((x) => x.to > x.from);
    res.mastery.forEach((x) => { if (x.from < 2 && x.to >= 2) d.shards += 50; });
    s.legendKos += st.legendKos || 0; s.abilities += st.abilities || 0; s.retreats += st.retreats || 0; s.markers += st.markers || 0; s.attacks += st.attacks || 0;
    if (info.conceded) { s.concedes++; d.rep = G.clamp(d.rep - 6, 0, 100); } else d.rep = G.clamp(d.rep + 1, 0, 100);
    if (info.mode !== 'train') {
      if (win === true) {
        d.streak++; s.bestStreak = Math.max(s.bestStreak, d.streak);
        s.winReasons[info.reason] = (s.winReasons[info.reason] || 0) + 1;
        if (info.lostPrizes === 0) s.perfect++;
        if ((st.maxBehind || 0) >= 2) s.comebacks++;
        s.fastWin = Math.min(s.fastWin, info.turns || 999);
        if (info.deckAff) s.winsAff[info.deckAff] = (s.winsAff[info.deckAff] || 0) + 1;
        if (info.mode === 'quick') s.quickWins++; if (info.mode === 'adv') s.advWins++;
      } else if (win === false) d.streak = 0;
      // habilidade estimada (para IA acompanhar o jogador)
      d.skill = G.clamp(d.skill + (win === true ? 0.035 : win === false ? -0.03 : 0), 0.12, 0.97);
    }
    const fmtObj = (info.mode === 'ranked' && info.format && G.getFormat) ? G.getFormat(info.format) : null;
    const fmtBonus = (fmtObj && fmtObj.eloBonus) ? fmtObj.eloBonus : 1;
    const bo3Mult = (info.mode === 'ranked' && info.bo3) ? 1.5 : 1;
    const mult = ({ ranked: 1.3, mp: 1.2, cup: 1.3, quick: 1, adv: 0.8, train: 0.4 }[info.mode] || 1) * bo3Mult;
    // Essências Primordiais
    if (win === true && ['ranked', 'quick', 'cup', 'mp'].includes(info.mode)) { let ch = info.mode === 'quick' ? 0.05 : 0.14; if (info.bo3) ch += 0.1; if (st.legendKos) ch += 0.06; if (Math.random() < ch) { d.essences = (d.essences || 0) + 1; res.essence = 1; } }
    // Fragmentos de cartas após partidas (muito mais frequentes!)
    res.frags = [];
    if (info.mode !== 'train') {
      const fCh = win === true
        ? ({ ranked: 1.0, cup: 1.0, mp: 1.0, quick: 0.85, adv: 0.55 }[info.mode] || 0.7)
        : ({ ranked: 0.55, cup: 0.55, mp: 0.55, quick: 0.4, adv: 0.25 }[info.mode] || 0.3);
      if (Math.random() < fCh) {
        const cnt = (win === true && info.bo3) ? 2 : ((win === true && ['ranked', 'cup', 'mp'].includes(info.mode) && Math.random() < 0.45) ? 2 : 1);
        const rare = win === true && (info.bo3 ? Math.random() < 0.55 : (['ranked', 'cup', 'mp'].includes(info.mode) ? Math.random() < 0.35 : Math.random() < 0.18));
        res.frags = P.giveFrags(cnt, rare);
      }
    }
    res.xp = Math.round(((win === true ? 120 : 50) + 10 * (st.prizes || 0)) * mult);
    res.shards = Math.round((win === true ? ({ ranked: 40, cup: 40, mp: 35, quick: 25, adv: 20, train: 5 }[info.mode] || 10) : (info.mode === 'train' ? 2 : 10)) * (d.rep >= 75 ? 1.1 : 1) * (win === true ? fmtBonus : 1) * bo3Mult);
    if (info.mode === 'ranked') {
      const rankBefore = P.rankOf(d.mmr);
      const divOrd = (r) => r.i * 3 + ({ III: 0, II: 1, I: 2, '': 2 }[r.div] || 0);
      s.rankedMatches++; if (win) s.rankedWins++;
      const exp = 1 / (1 + Math.pow(10, ((info.oppMmr || d.mmr) - d.mmr) / 400));
      let delta = Math.round(32 * ((win === true ? 1 : win === false ? 0 : 0.5) - exp));
      if (win === true) {
        const winScale = (info.bo3 ? 1.35 : 1) * fmtBonus;
        delta = Math.max(8, Math.round(delta * winScale));
      }
      if (win === false) {
        const lossScale = info.bo3 ? 0.9 : 1;
        delta = Math.min(-6, Math.round(delta * lossScale));
      }
      d.mmr = Math.max(0, d.mmr + delta); d.peak = Math.max(d.peak, d.mmr); d.mmrHist.push(d.mmr); if (d.mmrHist.length > 60) d.mmrHist.shift();
      res.mmrDelta = delta;
      const rankAfter = P.rankOf(d.mmr);
      if (divOrd(rankAfter) > divOrd(rankBefore)) {
        res.eloUp = { from: rankBefore, to: rankAfter, tierUp: rankAfter.i > rankBefore.i, mmr: d.mmr };
      }
    }
    res.levelBefore = d.level; res.xpBefore = d.xp;
    d.shards += res.shards; res.ups = P.addXP(res.xp);
    d.history.unshift({ mode: info.mode, format: info.format || null, bo3: !!info.bo3, seriesScore: info.seriesScore || null, win, opp: info.oppName, oppAff: info.oppAff, turns: info.turns, mmr: res.mmrDelta, date: Date.now(), reason: info.reason });
    d.history = d.history.slice(0, 30); d.inMatch = null;
    res.ach = P.checkAch(); P.save();
    return res;
  };
})(typeof window !== 'undefined' ? window : globalThis);
