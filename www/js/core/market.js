/* Almas de Orvalon — motor de economia viva (Coroas), chances reais de boosters, vendas/negociação realista, trocas, leilões orgânicos ao vivo e Mestre Aldous */
(function (root) {
  const G = root.G;
  const M = G.Market = {};
  const TAX_TERR = M.TAX_TERR = 0.04; // 4% Imposto Territorial (Valcoroa)
  const TAX_FED = M.TAX_FED = 0.03;   // 3% Imposto Federal (Coroa de Orvalon)
  const FEE = M.FEE = TAX_TERR + TAX_FED; // 7% total de tributos
  M.AUCTION_OPEN_FEE_ESS = 150;       // Taxa em Essência para abrir um leilão
  M.taxBreakdown = function (gross) {
    gross = Math.max(0, Math.round(Number(gross) || 0));
    const taxTerr = Math.max(1, Math.round(gross * TAX_TERR));
    const taxFed = Math.max(1, Math.round(gross * TAX_FED));
    const totalTax = taxTerr + taxFed;
    return { gross, taxTerr, taxFed, totalTax, sellerNet: Math.max(1, gross - totalTax), buyerTotal: gross + totalTax };
  };
  const RORD = ['C', 'U', 'R', 'E', 'L'];
  // Preços em Coroas ancorados ao custo esperado real em boosters (sem aposentar os boosters!)
  const RARITY_ANCHOR = { C: 85, U: 240, R: 760, E: 2500, L: 8200 };
  const RARITY_TYPICAL_COST = { C: 3500, U: 12000, R: 18000, E: 55000, L: 110000 };
  const RECENT_HOT = new Set(['h5_08', 'h5_08v', 'h5_04', 'h5_04v', 'h5_05', 'h5_05v', 'h5_06', 'h5_06v', 'h5_07', 'h5_07v', 'h5_01', 'h5_01v', 'h5_02', 'h5_02v', 'h5_03', 'h5_03v', 't1_05', 't1_10']);

  const L = (pt, en) => (G.lang === 'en' ? en : pt);
  const MIN = 60 * 1000;
  const round5 = (n) => Math.max(25, Math.round(n / 5) * 5);

  // ---------- 1. Mapeamento exato das chances de cada carta em todos os boosters ----------
  let _oddsCache = null;
  M.computeOdds = function () {
    if (_oddsCache) return _oddsCache;
    const P = G.Prog;
    const cards = P.collectible().map((id) => G.CARDS[id]);
    const map = {};
    cards.forEach((c) => {
      map[c.id] = { id: c.id, packs: [], bestPack: null, cheapestPack: null, basicProb: 0, totalPackCount: 0, difficulty: 50, scarcity: 50 };
    });

    const wOf = (s) => (typeof s.w === 'string' ? P.W[s.w] : s.w);

    P.PACKS.forEach((pack) => {
      const noDropProb = {};
      const expCopies = {};

      (pack.slots || []).forEach((s) => {
        const pool = cards.filter(s.f);
        if (!pool.length) return;
        const byR = {};
        RORD.forEach((r) => { byR[r] = pool.filter((c) => c.rarity === r); });
        const w = wOf(s);
        const ks = Object.keys(w);
        const totW = ks.reduce((acc, k) => acc + w[k], 0) || 1;

        ks.forEach((r) => {
          const rw = w[r] / totW;
          const ri = RORD.indexOf(r);
          const order = RORD.slice().sort((a, b) => Math.abs(RORD.indexOf(a) - ri) - Math.abs(RORD.indexOf(b) - ri));
          const actualR = order.find((rr) => byR[rr] && byR[rr].length);
          if (!actualR) return;
          const bucket = byR[actualR];
          const pSingle = rw / bucket.length;
          bucket.forEach((c) => {
            const prevNo = noDropProb[c.id] == null ? 1 : noDropProb[c.id];
            noDropProb[c.id] = prevNo * Math.pow(Math.max(0, 1 - pSingle), s.n);
            expCopies[c.id] = (expCopies[c.id] || 0) + pSingle * s.n;
          });
        });
      });

      const fragEquiv = {};
      const frSlots = (pack.frag || []).map((s) => ({ s, mult: 1 }));
      if (pack.bonusFrag) frSlots.push({ s: { n: 1, w: 'FR', f: pack.bonusFragF || (() => true) }, mult: pack.bonusFrag });
      frSlots.forEach(({ s, mult }) => {
        const pool = cards.filter(s.f);
        if (!pool.length) return;
        const byR = {};
        RORD.forEach((r) => { byR[r] = pool.filter((c) => c.rarity === r); });
        const w = wOf(s);
        const ks = Object.keys(w);
        const totW = ks.reduce((acc, k) => acc + w[k], 0) || 1;
        ks.forEach((r) => {
          const rw = w[r] / totW;
          const ri = RORD.indexOf(r);
          const order = RORD.slice().sort((a, b) => Math.abs(RORD.indexOf(a) - ri) - Math.abs(RORD.indexOf(b) - ri));
          const actualR = order.find((rr) => byR[rr] && byR[rr].length);
          if (!actualR) return;
          const bucket = byR[actualR];
          const avgF = (P.FRAG_AMT[actualR][0] + P.FRAG_AMT[actualR][1]) / 2;
          const craftNeed = P.CRAFT[actualR] || 10;
          const pFrag = (rw / bucket.length) * s.n * mult * (avgF / craftNeed);
          bucket.forEach((c) => { fragEquiv[c.id] = (fragEquiv[c.id] || 0) + pFrag; });
        });
      });

      Object.keys(noDropProb).forEach((id) => {
        const prob = Math.max(0, 1 - noDropProb[id]);
        if (prob <= 0) return;
        const effExp = (expCopies[id] || prob) + (fragEquiv[id] || 0) * 0.45;
        const costPerCopy = pack.price / Math.max(1e-6, effExp);
        const entry = { packId: pack.id, prob, costPerCopy, price: pack.price, lvl: pack.lvl || 1, tier: pack.tier };
        map[id].packs.push(entry);
        if (pack.id === 'basic') map[id].basicProb = prob;
      });
    });

    Object.keys(map).forEach((id) => {
      const o = map[id];
      o.packs.sort((a, b) => b.prob - a.prob);
      o.totalPackCount = o.packs.length;
      o.bestPack = o.packs[0] || null;
      const byCost = o.packs.slice().sort((a, b) => a.costPerCopy - b.costPerCopy);
      o.cheapestPack = byCost[0] || null;
      const effCost = o.cheapestPack ? o.cheapestPack.costPerCopy : 150000;
      o.difficulty = G.clamp(Math.round(32 * Math.log10(Math.max(10, effCost / 180)) + (o.cheapestPack && o.cheapestPack.lvl >= 5 ? 7 : 0)), 8, 99);
      o.scarcity = G.clamp(Math.round(o.difficulty * 0.92 + (o.basicProb < 0.003 ? 8 : 0)), 5, 99);
    });

    _oddsCache = map;
    return map;
  };
  M.oddsOf = (id) => M.computeOdds()[id] || null;

  // ---------- 1B. Notícias Econômicas do Mundo dos Invocadores (afetam cotações reais!) ----------
  const WORLD_EVENTS = [
    { id: 'ign_surge', sector: 'ign', mult: 1.18, test: (c) => c.aff === 'ign', title: { pt: 'Escassez nas Forjas de Brasaforja', en: 'Emberforge Supply Shortage' }, desc: { pt: 'Criaturas e feitiços Ígneos sobem +18% após onda competitiva no Coliseu.', en: 'Ember cards surge +18% following a Coliseum meta wave.' } },
    { id: 'sac_boom', sector: 'sac', mult: 1.14, test: (c) => c.aff === 'sac', title: { pt: 'Peregrinação à Catedral de Solênia', en: 'Solenne Cathedral Pilgrimage' }, desc: { pt: 'Cartas Sagradas valorizam +14% com forte procura de colecionadores.', en: 'Sacred cards climb +14% on strong collector demand.' } },
    { id: 'occ_spike', sector: 'occ', mult: 1.16, test: (c) => c.aff === 'occ', title: { pt: 'Ritual na Necrópole de Umbravel', en: 'Umbravel Necropolis Ritual' }, desc: { pt: 'Mercado Oculto dispara +16% antes do próximo torneio.', en: 'Occult market jumps +16% ahead of the next tournament.' } },
    { id: 'ene_dip', sector: 'ene', mult: 0.88, test: (c) => c.aff === 'ene', title: { pt: 'Excesso de Remessas em Vórtica', en: 'Vortica Surplus Shipment' }, desc: { pt: 'Cartas Energéticas recuam −12% com grande volume de vendas.', en: 'Storm cards dip −12% on heavy selling volume.' } },
    { id: 'pri_rise', sector: 'pri', mult: 1.13, test: (c) => c.aff === 'pri', title: { pt: 'Despertar do Bosque de Sylvanor', en: 'Sylvanor Grove Awakening' }, desc: { pt: 'Baralhos Primordiais ganham espaço e elevam cartas Primordiais em +13%.', en: 'Primal decks gain share, lifting Primal cards +13%.' } },
    { id: 'neu_hot', sector: 'neu', mult: 1.19, test: (c) => c.aff === 'neu', title: { pt: 'Febre dos Sem-Bandeira', en: 'Bannerless Craze' }, desc: { pt: 'Criaturas Neutras sobem +19% por encaixarem em qualquer deck.', en: 'Neutral creatures rally +19% for fitting every archetype.' } },
    { id: 'trap_meta', sector: 'trap', mult: 1.17, test: (c) => c.kind === 'trap', title: { pt: 'Era dos Selos Ocultos', en: 'Age of Hidden Seals' }, desc: { pt: 'Armadilhas valorizam +17% após dominarem as finais da semana.', en: 'Traps rally +17% after dominating this week’s finals.' } },
    { id: 'relic_dip', sector: 'relic', mult: 0.89, test: (c) => c.kind === 'relic', title: { pt: 'Liquidação no Arsenal de Valcoroa', en: 'Valcrown Armory Liquidation' }, desc: { pt: 'Relíquias caem −11% com leilões volumosos de veteranos.', en: 'Relics fall −11% amid heavy veteran auctions.' } },
    { id: 'var_craze', sector: 'variant', mult: 1.15, test: (c) => !!c.variantOf, title: { pt: 'Caça às Variantes de Coleção', en: 'Variant Collector Rush' }, desc: { pt: 'Cartas Variantes sobem +15% no mercado secundário.', en: 'Variant cards rise +15% on the secondary market.' } },
    { id: 'cre_dip', sector: 'creature', mult: 0.94, test: (c) => c.kind === 'creature', title: { pt: 'Abertura em Massa de Selos de Hoste', en: 'Mass Host Seal Openings' }, desc: { pt: 'Criaturas têm leve correção de −6% por aumento de oferta.', en: 'Creatures see a mild −6% pullback on higher supply.' } },
    { id: 'leg_rally', sector: 'legend', mult: 1.12, test: (c) => c.rarity === 'L', title: { pt: 'Corrida pelas Lendas do Coliseu', en: 'Coliseum Legend Rush' }, desc: { pt: 'Cartas Lendárias valorizam +12% com liquidez dos campeonatos.', en: 'Legendary cards climb +12% on championship liquidity.' } },
    { id: 'mkt_bull', sector: 'all', mult: 1.07, test: () => true, title: { pt: 'Euforia Pré-Campeonato em Valcoroa', en: 'Pre-Championship Euphoria' }, desc: { pt: 'Índice geral do Mercado avança +7% com Invocadores reforçando decks.', en: 'Overall Market index advances +7% as Summoners upgrade decks.' } },
    { id: 'mkt_bear', sector: 'all', mult: 0.94, test: () => true, title: { pt: 'Realização de Lucros na Capital', en: 'Profit-Taking in the Capital' }, desc: { pt: 'Mercado geral recua −6% — bom momento para caçar oportunidades.', en: 'Broad market cools −6% — solid window to hunt bargains.' } }
  ];

  M.worldNews = function (day) {
    day = day != null ? day : (G.Prog.dayNow ? G.Prog.dayNow() : G.dayIndex());
    const rng = G.rng((day * 7919 + 42421) >>> 0);
    const pool = WORLD_EVENTS.slice();
    const out = [];
    // Escolhe 3 notícias distintas para o dia (1 ampla/geral + 2 setoriais)
    for (let i = 0; i < 3 && pool.length; i++) {
      const idx = rng.int(pool.length);
      out.push(pool.splice(idx, 1)[0]);
    }
    return out;
  };

  M.newsMultiplier = function (c, day) {
    if (!c) return 1;
    const evs = M.worldNews(day);
    let m = 1;
    for (let i = 0; i < evs.length; i++) {
      if (evs[i].test(c)) m *= evs[i].mult;
    }
    return G.clamp(m, 0.78, 1.38);
  };

  M.recordVolume = function (cardId, delta) {
    const mk = G.Prog.d && G.Prog.d.market;
    if (!mk || !cardId) return;
    mk.volume = mk.volume || {};
    mk.volume[cardId] = G.clamp((mk.volume[cardId] || 0) + (delta || 1), -8, 12);
  };

  M.sectorPulse = function () {
    const today = G.Prog.dayNow ? G.Prog.dayNow() : G.dayIndex();
    const sectors = [
      ['all', L('Índice Orvalon', 'Orvalon Index'), () => true],
      ['ign', G.L(G.AFF.ign), (c) => c.aff === 'ign'],
      ['sac', G.L(G.AFF.sac), (c) => c.aff === 'sac'],
      ['occ', G.L(G.AFF.occ), (c) => c.aff === 'occ'],
      ['ene', G.L(G.AFF.ene), (c) => c.aff === 'ene'],
      ['pri', G.L(G.AFF.pri), (c) => c.aff === 'pri'],
      ['neu', G.L(G.AFF.neu), (c) => c.aff === 'neu'],
      ['trap', G.L(G.KIND.trap), (c) => c.kind === 'trap'],
      ['relic', G.L(G.KIND.relic), (c) => c.kind === 'relic']
    ];
    const all = G.Prog.collectible().map((id) => ({ c: G.CARDS[id], q: M.quote(id) })).filter((x) => x.q);
    return sectors.map(([key, label, fn]) => {
      const sub = all.filter((x) => fn(x.c));
      const avg = sub.length ? sub.reduce((s, x) => s + x.q.deltaPct, 0) / sub.length : 0;
      return { key, label, deltaPct: +avg.toFixed(1), count: sub.length };
    });
  };

  // ---------- 2. Precificação justa em Coroas, oferta, demanda e histórico 7 dias ----------
  function cardPowerFactor(c) {
    if (!c) return 1;
    let sc = 1.0;
    if (c.kind === 'creature') {
      const maxDmg = (c.attacks || []).reduce((m, a) => Math.max(m, a.dmg || 0), 0);
      sc += G.clamp(((c.hp || 80) - 90) / 350, -0.08, 0.16);
      sc += G.clamp((maxDmg - 40) / 300, -0.06, 0.14);
      if (c.ab) sc += 0.07;
      if (c.attacks && c.attacks.length >= 3) sc += 0.08;
      if (c.aff === 'neu') sc += 0.10;
    } else if (c.kind === 'god') sc += 0.14;
    else if (c.kind === 'trap') sc += 0.08;
    if (c.variantOf) sc += 0.18;
    if (c.legend) sc += 0.16;
    return G.clamp(sc, 0.86, 1.52);
  }

  function dayPriceFor(id, day) {
    const c = G.CARDS[id];
    const o = M.oddsOf(id);
    if (!c || !o) return 85;
    const anchor = RARITY_ANCHOR[c.rarity] || 85;
    const typ = RARITY_TYPICAL_COST[c.rarity] || 15000;
    const cost = o.cheapestPack ? o.cheapestPack.costPerCopy : typ * 2;
    const diffMult = G.clamp(Math.pow(cost / typ, 0.44), 0.78, 2.35);
    const hotMult = RECENT_HOT.has(id) ? (id.startsWith('h5_08') ? 1.26 : 1.15) : 1.0;
    const pwr = cardPowerFactor(c);
    const newsMult = M.newsMultiplier(c, day);
    const vol = (G.Prog.d && G.Prog.d.market && G.Prog.d.market.volume && G.Prog.d.market.volume[id]) || 0;
    const volMult = day === (G.Prog.dayNow ? G.Prog.dayNow() : G.dayIndex()) ? (1 + vol * 0.012) : 1;

    const h = G.hash('mkt:' + id);
    const wave = Math.sin(day * (0.28 + (h % 19) * 0.015) + (h % 314) / 50) * 0.045;
    const noise = (((G.hash(day + ':' + id) % 1000) / 500) - 1) * 0.03;

    const raw = anchor * diffMult * pwr * hotMult * newsMult * volMult * (1 + wave + noise);
    return round5(raw);
  }

  M.quote = function (id) {
    const c = G.CARDS[id];
    const o = M.oddsOf(id);
    if (!c || !o) return null;
    const today = G.Prog.dayNow ? G.Prog.dayNow() : G.dayIndex();
    const hist = [];
    for (let d = today - 6; d <= today; d++) hist.push(dayPriceFor(id, d));
    const price = hist[6];
    const prev = hist[5] || price;
    const deltaPct = prev > 0 ? +(((price - prev) / prev) * 100).toFixed(1) : 0;

    const h = G.hash('dem:' + id);
    const dayPulse = Math.sin(today * 0.35 + (h % 628) / 100) * 6;
    const rBonus = { C: 18, U: 30, R: 46, E: 60, L: 70 }[c.rarity] || 30;
    const hotBonus = RECENT_HOT.has(id) ? (id.startsWith('h5_08') ? 16 : 10) : 0;
    const demand = G.clamp(Math.round(rBonus + (cardPowerFactor(c) - 0.95) * 24 + hotBonus + (o.scarcity * 0.14) + dayPulse + ((h % 7) - 3)), 10, 98);

    const effCost = o.cheapestPack ? o.cheapestPack.costPerCopy : 120000;
    const rawSupply = Math.round(380000 / Math.pow(Math.max(600, effCost), 1.05));
    const supMult = { C: 1.4, U: 1.05, R: 0.72, E: 0.45, L: 0.25 }[c.rarity] || 1;
    const supNoise = ((G.hash('sup:' + today + ':' + id) % 11) - 5) * (c.rarity === 'L' ? 0.4 : c.rarity === 'E' ? 0.8 : 2);
    const supply = G.clamp(Math.round(rawSupply * supMult + supNoise), 1, 240);

    return {
      id,
      price,
      resaleMin: round5(price * 0.90),
      resaleMax: round5(price * 1.18),
      deltaPct,
      demand,
      supply,
      history7d: hist,
      odds: o
    };
  };

  M.dashboard = function () {
    const all = G.Prog.collectible().map((id) => M.quote(id)).filter(Boolean);
    return {
      mostWanted: all.slice().sort((a, b) => b.demand - a.demand || b.price - a.price).slice(0, 12),
      mostExpensive: all.slice().sort((a, b) => b.price - a.price || b.odds.difficulty - a.odds.difficulty).slice(0, 12),
      highestSupply: all.slice().sort((a, b) => b.supply - a.supply || a.price - b.price).slice(0, 12),
      moversUp: all.slice().sort((a, b) => b.deltaPct - a.deltaPct).slice(0, 8),
      totalCards: all.length
    };
  };

  // ---------- 3. Estado persistente do Mercado ----------
  function ensureState() {
    const d = G.Prog.d;
    if (typeof d.crowns !== 'number' || Number.isNaN(d.crowns)) d.crowns = 250;
    if (!d.market || typeof d.market !== 'object') {
      d.market = { v: 2, listings: [], myListings: [], myBids: [], trades: [], myTrades: [], auctions: [], history: [], lastRefresh: 0 };
    }
    const mk = d.market;
    mk.listings = mk.listings || [];
    mk.myListings = mk.myListings || [];
    mk.myBids = mk.myBids || [];
    mk.trades = mk.trades || [];
    mk.myTrades = mk.myTrades || [];
    mk.auctions = mk.auctions || [];
    mk.history = mk.history || [];
    // Migração v1->v2 (preços recalibrados em Coroas)
    if (mk.v !== 2) {
      mk.v = 2;
      mk.lastRefresh = 0;
    }
    if (!mk.listings.length || !mk.trades.length || (Date.now() - (mk.lastRefresh || 0)) > 45 * MIN) {
      M.refreshBoard(false);
    }
    M.ensureAuctions(false);
    return mk;
  }
  M.state = ensureState;

  // Maioria dos negociantes são linha-dura (firm 45%, collector 30%, flexible 18%, urgent 7%)
  function pickMood(rng) {
    const x = rng();
    if (x < 0.45) return 'firm';
    if (x < 0.75) return 'collector';
    if (x < 0.93) return 'flexible';
    return 'urgent';
  }
  function pickFake(rng) {
    const f = G.Prog.fakes[rng.int(G.Prog.fakes.length)];
    return { id: f.id, name: f.name, avatar: f.avatar, level: f.level, mmr: G.Prog.fakeMmr(f, G.dayIndex()) };
  }

  // Delay realista de resposta (30 min nos casos muito rápidos até 7 horas na maioria dos casos)
  function realisticReplyDelay(online, mood) {
    const r = Math.random();
    if (mood === 'urgent' || (online && r < 0.28)) {
      return (30 + Math.floor(Math.random() * 26)) * MIN; // 30–55 min
    }
    if (online || r < 0.68) {
      return (75 + Math.floor(Math.random() * 135)) * MIN; // 1h15–3h30
    }
    return (210 + Math.floor(Math.random() * 210)) * MIN; // 3h30–7h
  }

  M.refreshBoard = function (save) {
    const d = G.Prog.d;
    const mk = d.market = d.market || { v: 2, listings: [], myListings: [], myBids: [], trades: [], myTrades: [], auctions: [], history: [], lastRefresh: 0 };
    const slot = Math.floor(Date.now() / (30 * MIN));
    const rng = G.rng((slot * 2654435761 ^ (Date.now() & 0xffff)) >>> 0);
    const allIds = G.Prog.collectible();
    const byR = { C: [], U: [], R: [], E: [], L: [] };
    allIds.forEach((id) => { const r = G.CARDS[id].rarity; if (byR[r]) byR[r].push(id); });

    const activeBidIds = new Set((mk.myBids || []).filter((b) => b.status === 'waiting' || b.status === 'counter').map((b) => b.listingId));
    const kept = (mk.listings || []).filter((l) => activeBidIds.has(l.id) && !l.sold);

    const plan = [['L', 4], ['E', 10], ['R', 12], ['U', 9], ['C', 6]];
    const listings = kept.slice();
    const now = Date.now();

    const makeListing = (cardId, tag) => {
      const q = M.quote(cardId);
      const mood = pickMood(rng);
      const roll = rng();
      let mult;
      // Pechinchas são bem raras (5%); maioria pede justo ou acima
      if (roll < 0.05) mult = 0.89 + rng() * 0.05;
      else if (roll < 0.65) mult = 0.98 + rng() * 0.14;
      else mult = 1.12 + rng() * 0.24;
      const ask = round5(q.price * mult);
      // Negociantes linha-dura têm piso mínimo bem próximo do pedido
      const floorFactor = mood === 'urgent' ? 0.86 : mood === 'flexible' ? 0.91 : mood === 'firm' ? 0.95 : 0.975;
      return {
        id: 'ml_' + now.toString(36) + '_' + tag + '_' + rng.int(999),
        cardId,
        seller: pickFake(rng),
        askPrice: ask,
        minPrice: round5(Math.max(q.price * 0.88, ask * floorFactor)),
        mood,
        online: rng() < 0.38,
        postedAt: now - rng.int(180 * MIN),
        sold: false
      };
    };

    const hotPick = Array.from(RECENT_HOT)[rng.int(RECENT_HOT.size)];
    if (hotPick && !listings.some((l) => l.cardId === hotPick)) listings.push(makeListing(hotPick, 'h'));

    plan.forEach(([r, count]) => {
      const pool = byR[r];
      for (let i = 0; i < count && pool.length; i++) {
        listings.push(makeListing(pool[rng.int(pool.length)], r + i));
      }
    });

    const trades = [];
    for (let i = 0; i < 22; i++) {
      const rPick = rng();
      const r = rPick < 0.09 ? 'L' : rPick < 0.32 ? 'E' : rPick < 0.62 ? 'R' : rPick < 0.86 ? 'U' : 'C';
      const pool = byR[r];
      const offerId = pool[rng.int(pool.length)];
      const wantR = (rng() < 0.72 || r === 'L') ? r : RORD[G.clamp(RORD.indexOf(r) + (rng() < 0.5 ? 1 : -1), 0, 4)];
      const wPool = byR[wantR].filter((x) => x !== offerId);
      const wantId = wPool[rng.int(wPool.length)] || offerId;
      const vOffer = M.quote(offerId).price;
      const vWant = M.quote(wantId).price;
      const diff = vWant - vOffer;
      let offerCrowns = 0, wantCrowns = 0;
      if (diff > 40) offerCrowns = round5(diff * (0.88 + rng() * 0.18));
      else if (diff < -40) wantCrowns = round5(Math.abs(diff) * (0.94 + rng() * 0.18));
      else if (rng() < 0.25) wantCrowns = round5(60 + rng() * 120);
      trades.push({
        id: 'mt_' + now.toString(36) + '_' + i + '_' + rng.int(999),
        trader: pickFake(rng),
        offerCards: [offerId],
        offerCrowns,
        wantCards: [wantId],
        wantCrowns,
        mood: pickMood(rng),
        online: rng() < 0.45,
        postedAt: now - rng.int(120 * MIN),
        done: false
      });
    }

    mk.listings = listings;
    mk.trades = trades;
    mk.lastRefresh = now;
    if (save !== false) G.Prog.save();
    return mk;
  };

  // ---------- 4. Compra direta e negociação linha-dura (em Coroas) ----------
  M.buyNow = function (listingId) {
    const mk = ensureState();
    const l = mk.listings.find((x) => x.id === listingId && !x.sold);
    if (!l) return { ok: false, err: L('Este anúncio não está mais disponível.', 'This listing is no longer available.') };
    const c = G.CARDS[l.cardId];
    if (G.Prog.own(l.cardId) >= G.copyLimit(c)) return { ok: false, err: L('Você já atingiu o limite de cópias desta carta.', 'You already reached the copy limit for this card.') };
    const tx = M.taxBreakdown(l.askPrice);
    if ((G.Prog.d.crowns || 0) < tx.buyerTotal) return { ok: false, err: L(`Coroas insuficientes (total com impostos: ${G.fmtN(tx.buyerTotal)}).`, `Not enough Crowns (total with taxes: ${G.fmtN(tx.buyerTotal)}).`) };

    G.Prog.d.crowns -= tx.buyerTotal;
    G.Prog.addCard(l.cardId, 1);
    l.sold = true;
    M.recordVolume(l.cardId, 1);
    mk.history.unshift({ type: 'buy', cardId: l.cardId, price: tx.buyerTotal, tax: tx.totalTax, other: l.seller.name, at: Date.now() });
    mk.history = mk.history.slice(0, 40);
    mk.myBids.forEach((b) => { if (b.listingId === listingId && (b.status === 'waiting' || b.status === 'counter')) b.status = 'accepted'; });
    G.Prog.save();
    return { ok: true, cardId: l.cardId, price: tx.buyerTotal, tax: tx.totalTax };
  };

  M.sendBuyOffer = function (listingId, offerPrice) {
    const mk = ensureState();
    const l = mk.listings.find((x) => x.id === listingId && !x.sold);
    if (!l) return { ok: false, err: L('Anúncio indisponível.', 'Listing unavailable.') };
    const c = G.CARDS[l.cardId];
    if (G.Prog.own(l.cardId) >= G.copyLimit(c)) return { ok: false, err: L('Você já atingiu o limite de cópias desta carta.', 'You already reached the copy limit for this card.') };
    offerPrice = Math.max(25, Math.round(offerPrice));
    if ((G.Prog.d.crowns || 0) < offerPrice) return { ok: false, err: L('Você precisa ter essas Coroas disponíveis para ofertar.', 'You need that many Crowns available to bid.') };

    const now = Date.now();
    const delay = realisticReplyDelay(l.online, l.mood);
    let bid = mk.myBids.find((b) => b.listingId === listingId && (b.status === 'counter' || b.status === 'waiting'));
    if (bid) {
      if (bid.status === 'waiting') return { ok: false, err: L('Aguarde a resposta do vendedor antes de enviar outra oferta.', 'Wait for the seller’s reply before sending another offer.') };
      bid.myPrice = offerPrice;
      bid.status = 'waiting';
      bid.round = (bid.round || 1) + 1;
      bid.nextReplyAt = now + delay;
      bid.history.push({ who: 'you', price: offerPrice, text: L(`Contraproposta: ${G.fmtN(offerPrice)} Coroas.`, `Counter-offer: ${G.fmtN(offerPrice)} Crowns.`), at: now });
    } else {
      bid = {
        id: 'bid_' + now.toString(36) + '_' + Math.floor(Math.random() * 999),
        listingId,
        cardId: l.cardId,
        seller: l.seller,
        askPrice: l.askPrice,
        minPrice: l.minPrice,
        mood: l.mood,
        myPrice: offerPrice,
        sellerOffer: null,
        status: 'waiting',
        round: 1,
        nextReplyAt: now + delay,
        history: [{ who: 'you', price: offerPrice, text: L(`Ofereceu ${G.fmtN(offerPrice)} Coroas por ${G.L(c.name)}.`, `Offered ${G.fmtN(offerPrice)} Crowns for ${G.L(c.name)}.`), at: now }]
      };
      mk.myBids.unshift(bid);
      mk.myBids = mk.myBids.slice(0, 25);
    }
    G.Prog.save();
    return { ok: true, bid, etaMin: Math.round(delay / MIN) };
  };

  M.acceptSellerCounter = function (bidId) {
    const mk = ensureState();
    const bid = mk.myBids.find((b) => b.id === bidId && b.status === 'counter');
    if (!bid) return { ok: false, err: L('Contraproposta não encontrada.', 'Counter-offer not found.') };
    const price = bid.sellerOffer;
    const c = G.CARDS[bid.cardId];
    if (G.Prog.own(bid.cardId) >= G.copyLimit(c)) return { ok: false, err: L('Limite de cópias atingido.', 'Copy limit reached.') };
    const tx = M.taxBreakdown(price);
    if ((G.Prog.d.crowns || 0) < tx.buyerTotal) return { ok: false, err: L(`Coroas insuficientes (com impostos: ${G.fmtN(tx.buyerTotal)}).`, `Not enough Crowns (with taxes: ${G.fmtN(tx.buyerTotal)}).`) };

    G.Prog.d.crowns -= tx.buyerTotal;
    G.Prog.addCard(bid.cardId, 1);
    bid.status = 'accepted';
    bid.history.push({ who: 'you', price: tx.buyerTotal, text: L(`Aceitou a contraproposta de ${G.fmtN(price)} Coroas (+${G.fmtN(tx.totalTax)} impostos)!`, `Accepted counter-offer of ${G.fmtN(price)} Crowns (+${G.fmtN(tx.totalTax)} taxes)!`), at: Date.now() });
    const l = mk.listings.find((x) => x.id === bid.listingId);
    if (l) l.sold = true;
    M.recordVolume(bid.cardId, 1);
    mk.history.unshift({ type: 'buy', cardId: bid.cardId, price: tx.buyerTotal, tax: tx.totalTax, other: bid.seller.name, at: Date.now() });
    mk.history = mk.history.slice(0, 40);
    G.Prog.save();
    return { ok: true, cardId: bid.cardId, price: tx.buyerTotal, tax: tx.totalTax };
  };

  M.cancelBid = function (bidId) {
    const mk = ensureState();
    const bid = mk.myBids.find((b) => b.id === bidId);
    if (!bid) return false;
    bid.status = 'cancelled';
    G.Prog.save();
    return true;
  };

  // ---------- 5. Anunciar cartas do jogador para venda (em Coroas) ----------
  M.listCardForSale = function (cardId, price) {
    const mk = ensureState();
    const c = G.CARDS[cardId];
    if (!c || c.kind === 'charge') return { ok: false, err: L('Carta inválida.', 'Invalid card.') };
    if (M.freeOwned(cardId) < 1) return { ok: false, err: L('Você não possui cópias livres desta carta (pode estar penhorada no Banco).', 'No free copies of this card (may be pledged at the Bank).') };
    price = Math.max(25, Math.round(price));
    const q = M.quote(cardId);
    const ratio = price / q.price;
    const now = Date.now();

    G.Prog.removeCard(cardId, 1);
    // Tempo realista de exposição até o primeiro interessado (35 min a várias horas)
    const baseWait = ratio <= 0.92 ? (35 + Math.floor(Math.random() * 55)) * MIN
      : ratio <= 1.08 ? (65 + Math.floor(Math.random() * 125)) * MIN
        : ratio <= 1.25 ? (150 + Math.floor(Math.random() * 210)) * MIN
          : (240 + Math.floor(Math.random() * 300)) * MIN;
    const item = {
      id: 'my_' + now.toString(36) + '_' + Math.floor(Math.random() * 999),
      cardId,
      price,
      fairAtList: q.price,
      listedAt: now,
      status: 'active',
      offers: [],
      nextCheckAt: now + baseWait
    };
    mk.myListings.unshift(item);
    G.Prog.save();
    return { ok: true, listing: item };
  };

  M.cancelMyListing = function (id) {
    const mk = ensureState();
    const l = mk.myListings.find((x) => x.id === id && x.status === 'active');
    if (!l) return false;
    l.status = 'cancelled';
    G.Prog.addCard(l.cardId, 1);
    G.Prog.save();
    return true;
  };

  M.updateMyListingPrice = function (id, newPrice) {
    const mk = ensureState();
    const l = mk.myListings.find((x) => x.id === id && x.status === 'active');
    if (!l) return false;
    l.price = Math.max(25, Math.round(newPrice));
    l.nextCheckAt = Date.now() + (35 + Math.floor(Math.random() * 70)) * MIN;
    G.Prog.save();
    return true;
  };

  M.respondBuyerOffer = function (listingId, offerId, action, counterPrice) {
    const mk = ensureState();
    const l = mk.myListings.find((x) => x.id === listingId && x.status === 'active');
    if (!l) return { ok: false, err: L('Anúncio não está mais ativo.', 'Listing is no longer active.') };
    const off = (l.offers || []).find((o) => o.id === offerId && o.status === 'pending');
    if (!off) return { ok: false, err: L('Oferta não encontrada.', 'Offer not found.') };
    const now = Date.now();

    if (action === 'accept') {
      const net = Math.max(1, Math.round(off.price * (1 - FEE)));
      G.Prog.d.crowns = (G.Prog.d.crowns || 0) + net;
      off.status = 'accepted';
      l.status = 'sold';
      l.soldPrice = off.price;
      l.soldNet = net;
      l.soldTo = off.buyer.name;
      l.soldAt = now;
      mk.history.unshift({ type: 'sell', cardId: l.cardId, price: off.price, net, other: off.buyer.name, at: now });
      mk.history = mk.history.slice(0, 40);
      G.Prog.save();
      return { ok: true, sold: true, net, price: off.price };
    }

    if (action === 'reject') {
      off.status = 'rejected';
      off.history.push({ who: 'you', text: L('Recusou a proposta.', 'Declined the offer.'), at: now });
      G.Prog.save();
      return { ok: true };
    }

    if (action === 'counter') {
      counterPrice = Math.max(25, Math.round(counterPrice));
      const delay = (30 + Math.floor(Math.random() * 120)) * MIN; // 30 min a 2h30
      off.status = 'waiting_buyer';
      off.yourCounter = counterPrice;
      off.nextReplyAt = now + delay;
      off.history.push({ who: 'you', price: counterPrice, text: L(`Contraproposta enviada: ${G.fmtN(counterPrice)} Coroas.`, `Counter-offer sent: ${G.fmtN(counterPrice)} Crowns.`), at: now });
      G.Prog.save();
      return { ok: true, waiting: true, etaMin: Math.round(delay / MIN) };
    }
    return { ok: false };
  };

  // ---------- 6. Trocas com volta em Coroas ----------
  M.executeOpenTrade = function (tradeId) {
    const mk = ensureState();
    const tr = mk.trades.find((x) => x.id === tradeId && !x.done);
    if (!tr) return { ok: false, err: L('Troca não disponível.', 'Trade unavailable.') };
    const needCounts = {};
    tr.wantCards.forEach((id) => { needCounts[id] = (needCounts[id] || 0) + 1; });
    for (const id in needCounts) {
      if (G.Prog.own(id) < needCounts[id]) return { ok: false, err: L(`Você precisa ter ${G.L(G.CARDS[id].name)} para esta troca.`, `You need ${G.L(G.CARDS[id].name)} for this trade.`) };
    }
    const wCr = tr.wantCrowns || 0, oCr = tr.offerCrowns || 0;
    if (wCr > 0 && (G.Prog.d.crowns || 0) < wCr) return { ok: false, err: L('Coroas insuficientes para a volta.', 'Not enough Crowns for the difference.') };
    for (const id of tr.offerCards) {
      if (G.Prog.own(id) >= G.copyLimit(G.CARDS[id])) return { ok: false, err: L(`Você já tem o limite de cópias de ${G.L(G.CARDS[id].name)}.`, `You already reached the copy limit of ${G.L(G.CARDS[id].name)}.`) };
    }

    tr.wantCards.forEach((id) => G.Prog.removeCard(id, 1));
    tr.offerCards.forEach((id) => G.Prog.addCard(id, 1));
    G.Prog.d.crowns = (G.Prog.d.crowns || 0) - wCr + oCr;
    tr.done = true;
    mk.history.unshift({ type: 'trade', offer: tr.wantCards, got: tr.offerCards, crownsDelta: oCr - wCr, other: tr.trader.name, at: Date.now() });
    mk.history = mk.history.slice(0, 40);
    G.Prog.save();
    return { ok: true, trade: tr };
  };

  M.evaluateLiveTrade = function (offerCards, offerCrowns, wantCards, wantCrowns, trader) {
    const valOf = (ids) => ids.reduce((s, id) => s + (M.quote(id) ? M.quote(id).price : 80), 0);
    const youGive = valOf(offerCards) + (offerCrowns || 0);
    const youGet = valOf(wantCards) + (wantCrowns || 0);
    const ratio = youGet > 0 ? youGive / youGet : 0;
    const mood = (trader && trader.mood) || 'firm';
    // Negociantes mais linha-dura nas trocas também
    const minAccept = mood === 'urgent' ? 0.94 : mood === 'flexible' ? 1.00 : mood === 'firm' ? 1.05 : 1.10;
    const hasHighWant = wantCards.some((id) => G.CARDS[id] && 'EL'.includes(G.CARDS[id].rarity));
    const hasHighOffer = offerCards.some((id) => G.CARDS[id] && 'EL'.includes(G.CARDS[id].rarity));
    const rarityPenalty = (hasHighWant && !hasHighOffer && (offerCrowns || 0) < youGet * 0.55) ? 0.14 : 0;
    const effectiveMin = minAccept + rarityPenalty;

    if (ratio >= effectiveMin) {
      return { decision: 'accept', ratio, msg: L('Negócio fechado! Proposta sólida — pode confirmar.', 'Deal! Solid offer — go ahead and confirm.') };
    }
    if (ratio >= effectiveMin - 0.18) {
      const gap = round5(Math.max(25, (youGet * effectiveMin) - youGive));
      const newOfferCrowns = (offerCrowns || 0) + gap;
      return {
        decision: 'counter', ratio, counterOfferCrowns: newOfferCrowns, counterWantCrowns: wantCrowns || 0,
        msg: L(`Não dá pra perder valor nessa carta. Coloca +${G.fmtN(gap)} Coroas de volta (total ${G.fmtN(newOfferCrowns)}) e fechamos.`, `I won't take a loss on this card. Add +${G.fmtN(gap)} Crowns (total ${G.fmtN(newOfferCrowns)}) and we have a deal.`)
      };
    }
    return {
      decision: 'reject', ratio,
      msg: L('Fora de cogitação — essa oferta está bem abaixo do valor real de mercado.', 'No chance — that offer is well below real market value.')
    };
  };

  M.commitLiveTrade = function (offerCards, offerCrowns, wantCards, wantCrowns, traderName) {
    const mk = ensureState();
    const counts = {};
    offerCards.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
    for (const id in counts) {
      if (G.Prog.own(id) < counts[id]) return { ok: false, err: L('Cópias insuficientes para trocar.', 'Not enough copies to trade.') };
    }
    if ((offerCrowns || 0) > (G.Prog.d.crowns || 0)) return { ok: false, err: L('Coroas insuficientes.', 'Not enough Crowns.') };
    for (const id of wantCards) {
      if (G.Prog.own(id) >= G.copyLimit(G.CARDS[id])) return { ok: false, err: L(`Limite de cópias atingido para ${G.L(G.CARDS[id].name)}.`, `Copy limit reached for ${G.L(G.CARDS[id].name)}.`) };
    }
    offerCards.forEach((id) => G.Prog.removeCard(id, 1));
    wantCards.forEach((id) => G.Prog.addCard(id, 1));
    G.Prog.d.crowns = (G.Prog.d.crowns || 0) - (offerCrowns || 0) + (wantCrowns || 0);
    mk.history.unshift({ type: 'trade', offer: offerCards, got: wantCards, crownsDelta: (wantCrowns || 0) - (offerCrowns || 0), other: traderName || 'Invocador', at: Date.now() });
    mk.history = mk.history.slice(0, 40);
    G.Prog.save();
    return { ok: true };
  };

  M.postMyTrade = function (offerCardId, offerCrowns, wantCardId, wantCrowns) {
    const mk = ensureState();
    if (!offerCardId || !wantCardId || offerCardId === wantCardId) return { ok: false, err: L('Escolha duas cartas diferentes.', 'Pick two different cards.') };
    if (G.Prog.own(offerCardId) < 1) return { ok: false, err: L('Você não possui a carta oferecida.', 'You do not own the offered card.') };
    offerCrowns = Math.max(0, Math.round(offerCrowns || 0));
    wantCrowns = Math.max(0, Math.round(wantCrowns || 0));
    if (offerCrowns > (G.Prog.d.crowns || 0)) return { ok: false, err: L('Coroas insuficientes para a volta.', 'Not enough Crowns.') };

    G.Prog.removeCard(offerCardId, 1);
    if (offerCrowns > 0) G.Prog.d.crowns -= offerCrowns;
    const now = Date.now();
    const tr = {
      id: 'mytr_' + now.toString(36) + '_' + Math.floor(Math.random() * 999),
      offerCards: [offerCardId], offerCrowns, wantCards: [wantCardId], wantCrowns,
      postedAt: now, status: 'active', proposals: [],
      nextCheckAt: now + (45 + Math.floor(Math.random() * 120)) * MIN
    };
    mk.myTrades.unshift(tr);
    G.Prog.save();
    return { ok: true, trade: tr };
  };

  M.cancelMyTrade = function (id) {
    const mk = ensureState();
    const tr = mk.myTrades.find((x) => x.id === id && x.status === 'active');
    if (!tr) return false;
    tr.status = 'cancelled';
    tr.offerCards.forEach((cid) => G.Prog.addCard(cid, 1));
    if (tr.offerCrowns > 0) G.Prog.d.crowns = (G.Prog.d.crowns || 0) + tr.offerCrowns;
    G.Prog.save();
    return true;
  };

  M.acceptTradeProposal = function (tradeId, propId) {
    const mk = ensureState();
    const tr = mk.myTrades.find((x) => x.id === tradeId && x.status === 'active');
    if (!tr) return { ok: false, err: L('Pedido de troca inativo.', 'Trade request inactive.') };
    const pr = (tr.proposals || []).find((p) => p.id === propId && p.status === 'pending');
    if (!pr) return { ok: false, err: L('Proposta não encontrada.', 'Proposal not found.') };
    const extraNeed = Math.max(0, (pr.askOfferCrowns || 0) - (tr.offerCrowns || 0));
    if (extraNeed > (G.Prog.d.crowns || 0)) return { ok: false, err: L('Coroas insuficientes para completar a volta.', 'Not enough Crowns for the extra boot.') };
    const wantId = tr.wantCards[0];
    if (G.Prog.own(wantId) >= G.copyLimit(G.CARDS[wantId])) return { ok: false, err: L('Você já tem o limite de cópias da carta pedida.', 'You already have the copy limit of the requested card.') };

    if (extraNeed > 0) G.Prog.d.crowns -= extraNeed;
    if ((pr.giveCrowns || 0) > 0) G.Prog.d.crowns = (G.Prog.d.crowns || 0) + pr.giveCrowns;
    G.Prog.addCard(wantId, 1);
    pr.status = 'accepted';
    tr.status = 'done';
    mk.history.unshift({ type: 'trade', offer: tr.offerCards, got: tr.wantCards, crownsDelta: (pr.giveCrowns || 0) - (pr.askOfferCrowns || tr.offerCrowns || 0), other: pr.trader.name, at: Date.now() });
    mk.history = mk.history.slice(0, 40);
    G.Prog.save();
    return { ok: true };
  };

  // ---------- 7. LEILÕES ORGÂNICOS AO VIVO (com data/hora, múltiplos lotes e múltiplas cartas) ----------
  const AUCTION_THEMES = [
    L('Lote de Colecionador', 'Collector’s Lot'),
    L('Pregão do Coliseu', 'Coliseum Auction'),
    L('Relíquias & Almas Raras', 'Rare Relics & Souls'),
    L('Liquidação de Grimório', 'Grimoire Liquidation'),
    L('Lote Especial de Valcoroa', 'Valcrown Special Lot'),
    L('Tesouro do Santuário', 'Sanctum Hoard')
  ];

  M.ensureAuctions = function (save) {
    const d = G.Prog.d;
    const mk = d.market;
    if (!mk) return;
    mk.auctions = mk.auctions || [];
    const now = Date.now();
    // Mantém leilões ativos, futuros ou encerrados nas últimas 6h (e todos os criados pelo jogador nos últimos 2 dias)
    mk.auctions = mk.auctions.filter((a) => a.isPlayer ? (now - a.endsAt < 48 * 60 * MIN) : (now - a.endsAt < 4 * 60 * MIN));

    const aiUpcomingOrLive = mk.auctions.filter((a) => !a.isPlayer && a.endsAt > now);
    if (aiUpcomingOrLive.length >= 6) return;

    const allIds = G.Prog.collectible();
    const byR = { C: [], U: [], R: [], E: [], L: [] };
    allIds.forEach((id) => { const r = G.CARDS[id].rarity; if (byR[r]) byR[r].push(id); });

    const dayBase = Math.floor(now / (24 * 60 * MIN));
    const rng = G.rng((dayBase * 982451653 ^ Math.floor(now / (30 * MIN))) >>> 0);

    // Garante que haja 1 pregão orgânico acontecendo AGORA (ou abrindo em breve) e outros espalhados naturalmente nas próximas 14 horas
    const hasLive = aiUpcomingOrLive.some((a) => a.startsAt <= now && a.endsAt > now);
    const offsetsMin = hasLive
      ? [22 + rng.int(28), 70 + rng.int(45), 145 + rng.int(65), 240 + rng.int(90), 390 + rng.int(120), 560 + rng.int(160)]
      : [-3 - rng.int(5), 18 + rng.int(25), 65 + rng.int(40), 140 + rng.int(60), 250 + rng.int(90), 410 + rng.int(140)];

    offsetsMin.forEach((off, idx) => {
      if (mk.auctions.filter((a) => !a.isPlayer && a.endsAt > now).length >= 7) return;
      const host = pickFake(rng);
      const roll = rng();
      const lotCards = [];
      let title;
      if (roll < 0.20) {
        // Grande lote com 1 Lenda (+ opcional 1 Rara)
        const leg = byR.L[rng.int(byR.L.length)];
        lotCards.push(leg);
        if (rng() < 0.45) lotCards.push(byR.R[rng.int(byR.R.length)]);
        title = L(`Pregão Lendário de ${host.name}`, `${host.name}’s Legendary Auction`);
      } else if (roll < 0.58) {
        // Lote Épico (1 Épica + 1–2 Raras/Incomuns)
        const ep = rng() < 0.25 ? Array.from(RECENT_HOT)[rng.int(RECENT_HOT.size)] : byR.E[rng.int(byR.E.length)];
        lotCards.push(ep);
        const extra = 1 + rng.int(2);
        for (let k = 0; k < extra; k++) lotCards.push(byR[rng() < 0.6 ? 'R' : 'U'][rng.int(byR[rng() < 0.6 ? 'R' : 'U'].length)]);
        title = AUCTION_THEMES[rng.int(AUCTION_THEMES.length)] + ' · ' + host.name;
      } else {
        // Pacote multi-cartas (2 a 4 cartas Raras/Incomuns)
        const n = 2 + rng.int(3);
        for (let k = 0; k < n; k++) {
          const r = rng() < 0.55 ? 'R' : 'U';
          lotCards.push(byR[r][rng.int(byR[r].length)]);
        }
        title = L(`Lote de ${n} Cartas · ${host.name}`, `${n}-Card Bundle · ${host.name}`);
      }

      const fairTotal = lotCards.reduce((s, id) => s + M.quote(id).price, 0);
      const startBid = round5(fairTotal * (0.58 + rng() * 0.16));
      const minStep = round5(Math.max(25, fairTotal * 0.04));
      const startsAt = now + off * MIN;
      const durMin = 12 + rng.int(9); // 12–20 min ao vivo
      const endsAt = startsAt + durMin * MIN;
      const reserveCeiling = round5(fairTotal * (0.95 + rng() * 0.28));

      const auc = {
        id: 'auc_' + startsAt.toString(36) + '_' + idx + '_' + rng.int(999),
        title,
        host,
        isPlayer: false,
        cards: lotCards,
        fairTotal,
        startBid,
        minStep,
        currentBid: 0,
        highestBidder: null,
        playerEscrow: 0,
        startsAt,
        endsAt,
        aiCeiling: reserveCeiling,
        nextAiBidAt: startsAt + (8 + rng.int(14)) * 1000,
        reminded: false,
        notifiedLive: false,
        settled: false,
        bids: []
      };
      // Se já começou alguns minutos atrás, simula 1–2 lances iniciais orgânicos
      if (startsAt < now) {
        const b1 = pickFake(rng);
        auc.currentBid = startBid;
        auc.highestBidder = { id: b1.id, name: b1.name, avatar: b1.avatar, isYou: false };
        auc.bids.unshift({ bidder: b1.name, amount: startBid, at: startsAt + 12000, isYou: false });
        auc.nextAiBidAt = now + (7 + rng.int(12)) * 1000;
      }
      mk.auctions.push(auc);
    });

    mk.auctions.sort((a, b) => a.startsAt - b.startsAt);
    if (save !== false) G.Prog.save();
  };

  M.auctionStatus = (a, now) => {
    now = now || Date.now();
    if (a.settled || now >= a.endsAt) return 'ended';
    if (now >= a.startsAt) return 'live';
    return 'scheduled';
  };

  M.toggleAuctionReminder = function (aucId) {
    const mk = ensureState();
    const a = mk.auctions.find((x) => x.id === aucId);
    if (!a) return false;
    a.reminded = !a.reminded;
    G.Prog.save();
    return a.reminded;
  };

  M.placeAuctionBid = function (aucId, amount) {
    const mk = ensureState();
    const a = mk.auctions.find((x) => x.id === aucId);
    const now = Date.now();
    if (!a) return { ok: false, err: L('Leilão não encontrado.', 'Auction not found.') };
    if (M.auctionStatus(a, now) !== 'live') return { ok: false, err: L('Este leilão não está ao vivo no momento.', 'This auction is not live right now.') };
    if (a.isPlayer) return { ok: false, err: L('Você não pode dar lance no seu próprio leilão.', 'You cannot bid on your own auction.') };

    if (M.isRestricted()) return { ok: false, err: L('Conta com restrição bancária por empréstimo em atraso. Regularize no Banco primeiro!', 'Account restricted due to overdue bank loan. Settle it in the Bank first!') };
    const minReq = a.currentBid > 0 ? a.currentBid + a.minStep : a.startBid;
    amount = Math.round(Number(amount) || 0);
    if (amount < minReq) return { ok: false, err: L(`Lance mínimo atual: ${G.fmtN(minReq)} Coroas.`, `Minimum bid right now: ${G.fmtN(minReq)} Crowns.`) };

    // Verifica limite de cópias para pelo menos uma carta do lote (avisa se todas cheias)
    const canHoldAny = a.cards.some((id) => G.Prog.own(id) < G.copyLimit(G.CARDS[id]));
    if (!canHoldAny) return { ok: false, err: L('Você já atingiu o limite de cópias de todas as cartas deste lote.', 'You already hit the copy limit for every card in this lot.') };

    const extraNeeded = amount - (a.playerEscrow || 0);
    if (extraNeeded > (G.Prog.d.crowns || 0)) return { ok: false, err: L('Coroas insuficientes para este lance.', 'Not enough Crowns for this bid.') };

    G.Prog.d.crowns -= extraNeeded;
    a.playerEscrow = amount;
    a.currentBid = amount;
    a.highestBidder = { id: 'you', name: G.Prog.d.name || L('Você', 'You'), avatar: G.Prog.d.avatar, isYou: true };
    a.bids.unshift({ bidder: a.highestBidder.name, amount, at: now, isYou: true });
    a.bids = a.bids.slice(0, 30);

    // Regra anti-snipe: lance nos últimos 30s estende +25s
    if (a.endsAt - now < 30000) a.endsAt = now + 25000;
    // IAs na sala reagem organicamente em 6–18 segundos
    a.nextAiBidAt = now + (6 + Math.floor(Math.random() * 13)) * 1000;
    G.Prog.save();
    return { ok: true, auction: a };
  };

  // Jogador cria/agenda seu próprio leilão com 1 a 4 cartas
  M.createPlayerAuction = function (cardIds, startBid, delayMinutes) {
    const mk = ensureState();
    if (!Array.isArray(cardIds) || cardIds.length < 1 || cardIds.length > 4) {
      return { ok: false, err: L('Selecione entre 1 e 4 cartas para o lote.', 'Select between 1 and 4 cards for the lot.') };
    }
    const counts = {};
    cardIds.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
    for (const id in counts) {
      if (M.freeOwned(id) < counts[id]) return { ok: false, err: L(`Cópias livres insuficientes de ${G.L(G.CARDS[id].name)}.`, `Not enough free copies of ${G.L(G.CARDS[id].name)}.`) };
    }
    if ((G.Prog.d.shards || 0) < M.AUCTION_OPEN_FEE_ESS) {
      return { ok: false, err: L(`Taxa de abertura de leilão: ${G.fmtN(M.AUCTION_OPEN_FEE_ESS)} Essência (saldo insuficiente).`, `Auction opening fee: ${G.fmtN(M.AUCTION_OPEN_FEE_ESS)} Essence (insufficient).`) };
    }

    const fairTotal = cardIds.reduce((s, id) => s + M.quote(id).price, 0);
    startBid = Math.max(25, Math.round(Number(startBid) || round5(fairTotal * 0.65)));
    delayMinutes = G.clamp(Number(delayMinutes) || 2, 1, 240);

    // Cobra taxa de abertura em Essência e retém cartas do lote em custódia
    G.Prog.d.shards -= M.AUCTION_OPEN_FEE_ESS;
    cardIds.forEach((id) => G.Prog.removeCard(id, 1));
    const now = Date.now();
    const startsAt = now + delayMinutes * MIN;
    const endsAt = startsAt + 12 * MIN; // 12 min ao vivo
    const rng = G.rng((now ^ 0x5f3759df) >>> 0);
    // IAs interessadas pagarão até 88%–118% do valor justo do lote
    const aiCeiling = round5(fairTotal * (0.88 + rng() * 0.30));

    const auc = {
      id: 'pauc_' + now.toString(36) + '_' + Math.floor(Math.random() * 999),
      title: L(`Leilão de ${G.Prog.d.name || 'Você'} (${cardIds.length} carta${cardIds.length > 1 ? 's' : ''})`, `${G.Prog.d.name || 'Your'} Auction (${cardIds.length} card${cardIds.length > 1 ? 's' : ''})`),
      host: { id: 'you', name: G.Prog.d.name || L('Você', 'You'), avatar: G.Prog.d.avatar },
      isPlayer: true,
      cards: cardIds.slice(),
      fairTotal,
      startBid,
      minStep: round5(Math.max(25, fairTotal * 0.04)),
      currentBid: 0,
      highestBidder: null,
      playerEscrow: 0,
      startsAt,
      endsAt,
      aiCeiling,
      nextAiBidAt: startsAt + 9000,
      reminded: true,
      notifiedLive: false,
      settled: false,
      bids: []
    };
    mk.auctions.unshift(auc);
    mk.auctions.sort((a, b) => a.startsAt - b.startsAt);
    G.Prog.save();
    return { ok: true, auction: auc };
  };

  M.cancelPlayerAuction = function (aucId) {
    const mk = ensureState();
    const a = mk.auctions.find((x) => x.id === aucId && x.isPlayer && M.auctionStatus(x) === 'scheduled');
    if (!a) return false;
    a.cards.forEach((id) => G.Prog.addCard(id, 1));
    mk.auctions = mk.auctions.filter((x) => x.id !== aucId);
    G.Prog.save();
    return true;
  };

  function tickAuctions(mk, now, rng, notify) {
    let changed = false;
    (mk.auctions || []).forEach((a) => {
      if (a.settled) return;
      const st = M.auctionStatus(a, now);

      // Aviso quando leilão lembrado ou do jogador entra AO VIVO
      if (st === 'live' && !a.notifiedLive && (a.reminded || a.isPlayer)) {
        a.notifiedLive = true;
        changed = true;
        notify({
          cat: 'market', icon: 'gavel',
          title: L(`Leilão AO VIVO: ${a.title}!`, `Auction LIVE: ${a.title}!`),
          body: L(`O pregão começou agora (${a.cards.length} carta(s) no lote). Entre na sala para acompanhar!`, `Bidding is open now (${a.cards.length} card(s) in lot). Enter the room!`),
          nav: ['market', 'auctions']
        });
      }

      // Lances orgânicos das IAs durante o pregão ao vivo
      if (st === 'live' && now >= (a.nextAiBidAt || 0)) {
        const nextMin = a.currentBid > 0 ? a.currentBid + a.minStep : a.startBid;
        if (nextMin <= a.aiCeiling) {
          // Quanto mais próximo do teto, menor a chance de outra IA cobrir
          const heat = 1 - ((nextMin - a.startBid) / Math.max(1, a.aiCeiling - a.startBid + a.minStep));
          const bidChance = a.currentBid === 0 ? 0.78 : G.clamp(0.22 + heat * 0.58, 0.14, 0.80);
          if (rng() < bidChance) {
            const bidder = pickFake(rng);
            if (!a.highestBidder || a.highestBidder.id !== bidder.id) {
              // Se o jogador estava na frente, devolve a custódia imediatamente e avisa!
              const outbidPlayer = !!(a.highestBidder && a.highestBidder.isYou);
              if (outbidPlayer && a.playerEscrow > 0) {
                G.Prog.d.crowns = (G.Prog.d.crowns || 0) + a.playerEscrow;
                a.playerEscrow = 0;
              }
              const jump = rng() < 0.22 ? nextMin + a.minStep : nextMin;
              const amt = Math.min(a.aiCeiling, round5(jump));
              a.currentBid = amt;
              a.highestBidder = { id: bidder.id, name: bidder.name, avatar: bidder.avatar, isYou: false };
              a.bids.unshift({ bidder: bidder.name, amount: amt, at: now, isYou: false });
              a.bids = a.bids.slice(0, 30);
              if (a.endsAt - now < 25000) a.endsAt = now + 20000;
              changed = true;
              if (outbidPlayer) {
                notify({
                  cat: 'market', icon: 'gavel',
                  title: L(`Seu lance foi superado em ${a.title}`, `Outbid on ${a.title}`),
                  body: L(`${bidder.name} deu lance de ${G.fmtN(amt)} Coroas. Suas Coroas foram devolvidas.`, `${bidder.name} bid ${G.fmtN(amt)} Crowns. Your Crowns were refunded.`),
                  nav: ['market', 'auctions']
                });
              }
            }
          }
        }
        a.nextAiBidAt = now + (10 + rng.int(18)) * 1000;
        changed = true;
      }

      // Liquidação quando o martelo bate (ended)
      if (st === 'ended' && !a.settled) {
        a.settled = true;
        changed = true;
        if (a.isPlayer) {
          if (a.currentBid > 0 && a.highestBidder) {
            const net = Math.max(1, Math.round(a.currentBid * (1 - FEE)));
            G.Prog.d.crowns = (G.Prog.d.crowns || 0) + net;
            mk.history.unshift({ type: 'auction_sell', cards: a.cards, price: a.currentBid, net, other: a.highestBidder.name, at: now });
            notify({
              cat: 'market', icon: 'gavel',
              title: L(`Lote arrematado: ${a.title}!`, `Lot sold: ${a.title}!`),
              body: L(`${a.highestBidder.name} venceu por ${G.fmtN(a.currentBid)} Coroas (+${G.fmtN(net)} líquido).`, `${a.highestBidder.name} won for ${G.fmtN(a.currentBid)} Crowns (+${G.fmtN(net)} net).`),
              nav: ['market', 'auctions']
            });
          } else {
            // Sem lances: devolve as cartas ao jogador
            a.cards.forEach((id) => G.Prog.addCard(id, 1));
            notify({
              cat: 'market', icon: 'gavel',
              title: L(`Leilão encerrado sem lances`, `Auction ended with no bids`),
              body: L(`As cartas de "${a.title}" foram devolvidas à sua coleção.`, `Cards from "${a.title}" were returned to your collection.`),
              nav: ['market', 'auctions']
            });
          }
        } else if (a.highestBidder && a.highestBidder.isYou) {
          // Jogador venceu o leilão!
          let dustBonus = 0;
          a.cards.forEach((id) => {
            const c = G.CARDS[id];
            if (G.Prog.own(id) < G.copyLimit(c)) G.Prog.addCard(id, 1);
            else { const d = G.Prog.DUST[c.rarity] || 5; G.Prog.d.shards += d; dustBonus += d; }
          });
          a.playerEscrow = 0;
          mk.history.unshift({ type: 'auction_buy', cards: a.cards, price: a.currentBid, other: a.host.name, at: now });
          notify({
            cat: 'market', icon: 'gavel',
            title: L(`Você arrematou: ${a.title}!`, `You won: ${a.title}!`),
            body: L(`${a.cards.length} carta(s) adicionada(s) à coleção por ${G.fmtN(a.currentBid)} Coroas!` + (dustBonus ? ` (+${dustBonus} Essência por excedente)` : ''), `${a.cards.length} card(s) added for ${G.fmtN(a.currentBid)} Crowns!`),
            nav: ['market', 'auctions']
          });
        } else if (a.playerEscrow > 0) {
          G.Prog.d.crowns = (G.Prog.d.crowns || 0) + a.playerEscrow;
          a.playerEscrow = 0;
        }
        mk.history = mk.history.slice(0, 40);
      }
    });
    return changed;
  }

  // ---------- 8. Tick periódico da economia viva ----------
  M.tick = function () {
    if (!G.Prog.d || !G.Prog.d.onboarded) return false;
    const mk = ensureState();
    const now = Date.now();
    let changed = false;
    const rng = G.rng((now ^ (Math.random() * 1e9)) >>> 0);
    const notify = (o) => { if (G.Notif && G.Notif.push) G.Notif.push(o); };

    // A) Respostas linha-dura de vendedores IA (myBids)
    (mk.myBids || []).forEach((bid) => {
      if (bid.status !== 'waiting' || now < (bid.nextReplyAt || 0)) return;
      changed = true;
      const c = G.CARDS[bid.cardId];
      const cname = G.L(c.name);
      const ratio = bid.myPrice / Math.max(1, bid.minPrice);

      if (bid.myPrice >= bid.minPrice && (bid.myPrice >= bid.askPrice * 0.96 || bid.round >= 2 || bid.mood === 'urgent' || rng() < 0.45)) {
        if ((G.Prog.d.crowns || 0) >= bid.myPrice && G.Prog.own(bid.cardId) < G.copyLimit(c)) {
          G.Prog.d.crowns -= bid.myPrice;
          G.Prog.addCard(bid.cardId, 1);
          bid.status = 'accepted';
          bid.history.push({ who: 'seller', price: bid.myPrice, text: L(`Fechado por ${G.fmtN(bid.myPrice)} Coroas. A carta já foi entregue!`, `Deal at ${G.fmtN(bid.myPrice)} Crowns. Card delivered!`), at: now });
          const l = mk.listings.find((x) => x.id === bid.listingId);
          if (l) l.sold = true;
          mk.history.unshift({ type: 'buy', cardId: bid.cardId, price: bid.myPrice, other: bid.seller.name, at: now });
          mk.history = mk.history.slice(0, 40);
          notify({
            cat: 'market', icon: 'market',
            title: L(`Compra fechada: ${cname}!`, `Purchase completed: ${cname}!`),
            body: L(`${bid.seller.name} aceitou sua oferta de ${G.fmtN(bid.myPrice)} Coroas.`, `${bid.seller.name} accepted your offer of ${G.fmtN(bid.myPrice)} Crowns.`),
            nav: ['market', 'sales']
          });
        } else {
          bid.status = 'counter';
          bid.sellerOffer = bid.myPrice;
          bid.history.push({ who: 'seller', price: bid.myPrice, text: L(`Aceito por ${G.fmtN(bid.myPrice)} Coroas — confirme quando tiver saldo.`, `I accept ${G.fmtN(bid.myPrice)} Crowns — confirm when ready.`), at: now });
        }
      } else if (ratio >= 0.88 && (bid.round || 1) < 3) {
        // Linha-dura: cede muito pouco (máx ~30% da distância até a sua oferta)
        const baseTarget = bid.sellerOffer || bid.askPrice;
        const counter = Math.max(bid.minPrice, round5(baseTarget - (baseTarget - bid.myPrice) * 0.30));
        bid.status = 'counter';
        bid.sellerOffer = counter;
        const phrasesPt = [
          `Sem chance por ${G.fmtN(bid.myPrice)}. Essa carta é difícil demais — mínimo ${G.fmtN(counter)} Coroas.`,
          `Não estou com pressa pra vender. Faço ${G.fmtN(counter)} Coroas e não baixo mais.`,
          `Por ${G.fmtN(counter)} Coroas a gente fecha. Menos que isso prefiro guardar.`
        ];
        const phrasesEn = [
          `No way at ${G.fmtN(bid.myPrice)}. Too rare — lowest is ${G.fmtN(counter)} Crowns.`,
          `Not in a rush to sell. ${G.fmtN(counter)} Crowns firm.`,
          `I'll do ${G.fmtN(counter)} Crowns. Below that I'm keeping it.`
        ];
        bid.history.push({ who: 'seller', price: counter, text: G.lang === 'en' ? phrasesEn[rng.int(phrasesEn.length)] : phrasesPt[rng.int(phrasesPt.length)], at: now });
        notify({
          cat: 'market', icon: 'market',
          title: L(`Contraproposta por ${cname}`, `Counter-offer for ${cname}`),
          body: L(`${bid.seller.name} manteve firme em ${G.fmtN(counter)} Coroas.`, `${bid.seller.name} countered firmly at ${G.fmtN(counter)} Crowns.`),
          nav: ['market', 'sales']
        });
      } else {
        bid.status = 'rejected';
        bid.history.push({ who: 'seller', text: L('Oferta muito abaixo do que vale. Encerrei a negociação.', 'Way below what it’s worth. Declining and closing.'), at: now });
        notify({
          cat: 'market', icon: 'market',
          title: L(`Oferta recusada: ${cname}`, `Offer declined: ${cname}`),
          body: L(`${bid.seller.name} recusou ${G.fmtN(bid.myPrice)} Coroas.`, `${bid.seller.name} declined ${G.fmtN(bid.myPrice)} Crowns.`),
          nav: ['market', 'sales']
        });
      }
    });

    // B) Compradores IA avaliando os anúncios ativos do jogador (myListings)
    (mk.myListings || []).forEach((l) => {
      if (l.status !== 'active') return;
      const c = G.CARDS[l.cardId];
      const cname = G.L(c.name);

      (l.offers || []).forEach((off) => {
        if (off.status !== 'waiting_buyer' || now < (off.nextReplyAt || 0)) return;
        changed = true;
        if (off.yourCounter <= off.buyerMax) {
          const net = Math.max(1, Math.round(off.yourCounter * (1 - FEE)));
          G.Prog.d.crowns = (G.Prog.d.crowns || 0) + net;
          off.status = 'accepted';
          l.status = 'sold';
          l.soldPrice = off.yourCounter;
          l.soldNet = net;
          l.soldTo = off.buyer.name;
          l.soldAt = now;
          off.history.push({ who: 'buyer', price: off.yourCounter, text: L(`Tudo bem, fecho por ${G.fmtN(off.yourCounter)} Coroas.`, `Alright, deal at ${G.fmtN(off.yourCounter)} Crowns.`), at: now });
          mk.history.unshift({ type: 'sell', cardId: l.cardId, price: off.yourCounter, net, other: off.buyer.name, at: now });
          mk.history = mk.history.slice(0, 40);
          notify({
            cat: 'market', icon: 'market',
            title: L(`Vendida: ${cname}!`, `Sold: ${cname}!`),
            body: L(`${off.buyer.name} aceitou sua contraproposta! +${G.fmtN(net)} Coroas.`, `${off.buyer.name} accepted your counter! +${G.fmtN(net)} Crowns.`),
            nav: ['market', 'mine']
          });
        } else {
          off.status = 'rejected';
          off.history.push({ who: 'buyer', text: L(`Caro demais pra mim (meu teto era ${G.fmtN(off.buyerMax)} Coroas). Desisto.`, `Too pricey for me (my max was ${G.fmtN(off.buyerMax)} Crowns). Passing.`), at: now });
          notify({
            cat: 'market', icon: 'market',
            title: L(`Comprador desistiu: ${cname}`, `Buyer walked away: ${cname}`),
            body: L(`${off.buyer.name} recusou ${G.fmtN(off.yourCounter)} Coroas.`, `${off.buyer.name} declined ${G.fmtN(off.yourCounter)} Crowns.`),
            nav: ['market', 'mine']
          });
        }
      });

      if (l.status !== 'active' || now < (l.nextCheckAt || 0)) return;
      changed = true;
      const q = M.quote(l.cardId);
      const ratio = l.price / Math.max(1, q.price);
      const pendingOffers = (l.offers || []).filter((o) => o.status === 'pending' || o.status === 'waiting_buyer').length;

      const demandBoost = q.demand / 100;
      let buyoutP = 0, offerP = 0;
      if (ratio <= 0.92) { buyoutP = 0.55 + demandBoost * 0.22; offerP = 0.25; }
      else if (ratio <= 1.06) { buyoutP = 0.20 + demandBoost * 0.18; offerP = 0.44; }
      else if (ratio <= 1.22) { buyoutP = 0.05 + demandBoost * 0.08; offerP = 0.30; }
      else { buyoutP = 0.01; offerP = 0.12; }

      const roll = rng();
      if (roll < buyoutP) {
        const buyer = pickFake(rng);
        const net = Math.max(1, Math.round(l.price * (1 - FEE)));
        G.Prog.d.crowns = (G.Prog.d.crowns || 0) + net;
        l.status = 'sold';
        l.soldPrice = l.price;
        l.soldNet = net;
        l.soldTo = buyer.name;
        l.soldAt = now;
        mk.history.unshift({ type: 'sell', cardId: l.cardId, price: l.price, net, other: buyer.name, at: now });
        mk.history = mk.history.slice(0, 40);
        notify({
          cat: 'market', icon: 'market',
          title: L(`Carta vendida: ${cname}!`, `Card sold: ${cname}!`),
          body: L(`${buyer.name} comprou por ${G.fmtN(l.price)} Coroas (+${G.fmtN(net)} líquido).`, `${buyer.name} bought for ${G.fmtN(l.price)} Crowns (+${G.fmtN(net)} net).`),
          nav: ['market', 'mine']
        });
      } else if (roll < buyoutP + offerP && pendingOffers < 2) {
        const buyer = pickFake(rng);
        const targetFair = Math.min(l.price, q.price * (0.92 + rng() * 0.12));
        // Compradores IA também pechincham duro!
        const offerPrice = round5(Math.max(25, Math.min(l.price - 10, targetFair * (0.80 + rng() * 0.12))));
        const buyerMax = round5(Math.min(l.price, Math.max(offerPrice + 15, targetFair * (0.93 + rng() * 0.08))));
        const msg = L(`Pago ${G.fmtN(offerPrice)} Coroas à vista em ${cname}. Fecha?`, `Offering ${G.fmtN(offerPrice)} Crowns cash for ${cname}. Deal?`);
        l.offers = l.offers || [];
        l.offers.unshift({ id: 'bo_' + now.toString(36) + '_' + rng.int(999), buyer, price: offerPrice, buyerMax, status: 'pending', at: now, history: [{ who: 'buyer', price: offerPrice, text: msg, at: now }] });
        notify({
          cat: 'market', icon: 'market',
          title: L(`Nova oferta por ${cname}`, `New offer for ${cname}`),
          body: L(`${buyer.name} ofereceu ${G.fmtN(offerPrice)} Coroas.`, `${buyer.name} offered ${G.fmtN(offerPrice)} Crowns.`),
          nav: ['market', 'mine']
        });
      }

      const nextStep = ratio <= 1.05 ? (60 + rng.int(90)) * MIN : (140 + rng.int(180)) * MIN;
      l.nextCheckAt = now + nextStep;
    });

    // C) Propostas em pedidos de troca do jogador (myTrades)
    (mk.myTrades || []).forEach((tr) => {
      if (tr.status !== 'active' || now < (tr.nextCheckAt || 0)) return;
      changed = true;
      const pending = (tr.proposals || []).filter((p) => p.status === 'pending').length;
      if (pending < 2) {
        const vGive = (M.quote(tr.offerCards[0]).price) + (tr.offerCrowns || 0);
        const vWant = (M.quote(tr.wantCards[0]).price) + (tr.wantCrowns || 0);
        const ratio = vGive / Math.max(1, vWant);
        if (ratio >= 0.84 && rng() < (ratio >= 1.02 ? 0.58 : 0.30)) {
          const trader = pickFake(rng);
          const cname = G.L(G.CARDS[tr.wantCards[0]].name);
          const askOfferCrowns = ratio >= 1.00 ? (tr.offerCrowns || 0) : round5((tr.offerCrowns || 0) + (vWant - vGive) * 1.05);
          const giveCrowns = tr.wantCrowns || 0;
          const msg = askOfferCrowns > (tr.offerCrowns || 0)
            ? L(`Tenho ${cname}, mas só troco se você subir a volta para ${G.fmtN(askOfferCrowns)} Coroas.`, `I have ${cname}, only trading if you raise your boot to ${G.fmtN(askOfferCrowns)} Crowns.`)
            : L(`Tenho ${cname} sobrando e a proposta está boa. Podemos fechar!`, `I have a spare ${cname} and the offer is fair. Ready to trade!`);
          tr.proposals = tr.proposals || [];
          tr.proposals.unshift({ id: 'tp_' + now.toString(36) + '_' + rng.int(999), trader, askOfferCrowns, giveCrowns, status: 'pending', msg, at: now });
          notify({
            cat: 'market', icon: 'swap',
            title: L(`Proposta de troca: ${cname}`, `Trade proposal: ${cname}`),
            body: L(`${trader.name} respondeu ao seu pedido de troca.`, `${trader.name} replied to your trade request.`),
            nav: ['market', 'trades']
          });
        }
      }
      tr.nextCheckAt = now + (90 + rng.int(120)) * MIN;
    });

    // D) Leilões orgânicos ao vivo
    if (tickAuctions(mk, now, rng, notify)) changed = true;

    // E) Banco de Valcoroa (vencimentos, atrasos, restrições e execução de garantias)
    if (tickBank(mk, now, notify)) changed = true;

    if (changed) G.Prog.save();
    return changed;
  };

  // ---------- 8B. BANCO DE VALCOROA (Empréstimos de Coroas com Garantia, Parcelamento em Essência e Restrições) ----------
  const DAY_MS = 24 * 60 * MIN;
  M.LOAN_TERMS = { 2: 0.18, 3: 0.26, 4: 0.35, 6: 0.48 };

  M.bankState = function () {
    const mk = ensureState();
    if (!mk.bank || typeof mk.bank !== 'object') {
      mk.bank = { creditScore: 680, loans: [], history: [], restricted: false };
    }
    mk.bank.loans = mk.bank.loans || [];
    mk.bank.history = mk.bank.history || [];
    if (typeof mk.bank.creditScore !== 'number') mk.bank.creditScore = 680;
    mk.bank.restricted = mk.bank.loans.some((ln) => ln.status === 'late' || ln.status === 'defaulted');
    return mk.bank;
  };

  M.collateralCount = function (cardId) {
    const bk = M.bankState();
    let cnt = 0;
    bk.loans.forEach((ln) => {
      if (ln.status === 'paid' || ln.status === 'liquidated') return;
      (ln.collateral || []).forEach((id) => { if (id === cardId) cnt++; });
    });
    return cnt;
  };

  M.freeOwned = function (cardId) {
    return Math.max(0, G.Prog.own(cardId) - M.collateralCount(cardId));
  };

  M.isRestricted = function () {
    return !!M.bankState().restricted;
  };

  M.loanQuote = function (collateralIds, crownsReq, installments) {
    const bk = M.bankState();
    const collVal = (collateralIds || []).reduce((s, id) => s + (M.quote(id) ? M.quote(id).price : 0), 0);
    const maxLoan = Math.floor((collVal * 0.70) / 10) * 10;
    const baseRate = M.LOAN_TERMS[installments] || 0.26;
    const scoreAdj = bk.creditScore >= 780 ? -0.04 : bk.creditScore < 550 ? 0.06 : 0;
    const rate = Math.max(0.10, +(baseRate + scoreAdj).toFixed(2));
    // Conversão para pagamento em Essência (1 Coroa = 1 / 0.60 Essência base + juros do empréstimo)
    const essBase = crownsReq / G.Prog.EXCHANGE_RATE;
    const totalEss = Math.max(50, Math.ceil((essBase * (1 + rate)) / 5) * 5);
    const perInstallment = Math.ceil(totalEss / installments);
    return { collVal, maxLoan, rate, totalEss, perInstallment };
  };

  M.takeLoan = function (collateralIds, crownsReq, installments) {
    const bk = M.bankState();
    if (bk.restricted) return { ok: false, err: L('Crédito restrito! Regularize seus empréstimos em atraso primeiro.', 'Credit restricted! Settle overdue loans first.') };
    if (bk.loans.filter((l) => l.status === 'active' || l.status === 'late').length >= 2) {
      return { ok: false, err: L('Limite máximo de 2 empréstimos ativos simultâneos.', 'Maximum of 2 active loans at once.') };
    }
    if (!Array.isArray(collateralIds) || collateralIds.length < 1 || collateralIds.length > 4) {
      return { ok: false, err: L('Selecione de 1 a 4 cartas da sua coleção como garantia.', 'Select 1 to 4 cards as collateral.') };
    }
    const counts = {};
    collateralIds.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
    for (const id in counts) {
      if (M.freeOwned(id) < counts[id]) return { ok: false, err: L(`Cópias livres insuficientes de ${G.L(G.CARDS[id].name)} para garantia.`, `Not enough free copies of ${G.L(G.CARDS[id].name)} for collateral.`) };
    }
    crownsReq = Math.round(Number(crownsReq) || 0);
    installments = M.LOAN_TERMS[installments] ? installments : 3;
    const q = M.loanQuote(collateralIds, crownsReq, installments);
    if (crownsReq < 200) return { ok: false, err: L('Valor mínimo do empréstimo: 200 Coroas.', 'Minimum loan: 200 Crowns.') };
    if (crownsReq > q.maxLoan) return { ok: false, err: L(`Com essas garantias, o limite máximo é ${G.fmtN(q.maxLoan)} Coroas (70% da cotação).`, `With this collateral, max loan is ${G.fmtN(q.maxLoan)} Crowns (70% LTV).`) };

    const now = Date.now();
    const loan = {
      id: 'ln_' + now.toString(36) + '_' + Math.floor(Math.random() * 999),
      crownsPrincipal: crownsReq,
      totalEss: q.totalEss,
      remainingEss: q.totalEss,
      perInstallment: q.perInstallment,
      installments,
      paidCount: 0,
      rate: q.rate,
      collateral: collateralIds.slice(),
      createdAt: now,
      nextDueAt: now + DAY_MS,
      status: 'active', // active | late | paid | liquidated
      remindedDue: false,
      penalizedStep: -1
    };
    bk.loans.unshift(loan);
    G.Prog.d.crowns = (G.Prog.d.crowns || 0) + crownsReq;
    G.Prog.save();
    if (G.Notif && G.Notif.push) {
      G.Notif.push({
        cat: 'market', icon: 'crown',
        title: L(`Empréstimo aprovado: +${G.fmtN(crownsReq)} Coroas`, `Loan approved: +${G.fmtN(crownsReq)} Crowns`),
        body: L(`${installments}× de ${G.fmtN(q.perInstallment)} Essência (1ª parcela em 24h). ${collateralIds.length} carta(s) em garantia.`, `${installments}× of ${G.fmtN(q.perInstallment)} Essence (1st due in 24h). ${collateralIds.length} collateral card(s).`),
        nav: ['market', 'bank']
      });
    }
    return { ok: true, loan };
  };

  M.payLoanInstallment = function (loanId) {
    const bk = M.bankState();
    const ln = bk.loans.find((x) => x.id === loanId && (x.status === 'active' || x.status === 'late'));
    if (!ln) return { ok: false, err: L('Empréstimo não encontrado.', 'Loan not found.') };
    const due = Math.min(ln.remainingEss, ln.perInstallment);
    if ((G.Prog.d.shards || 0) < due) return { ok: false, err: L(`Essência insuficiente (necessário ${G.fmtN(due)}).`, `Not enough Essence (need ${G.fmtN(due)}).`) };

    G.Prog.d.shards -= due;
    ln.remainingEss = Math.max(0, ln.remainingEss - due);
    ln.paidCount++;
    ln.remindedDue = false;
    bk.creditScore = G.clamp(bk.creditScore + (ln.status === 'late' ? 6 : 14), 300, 950);

    if (ln.remainingEss <= 0 || ln.paidCount >= ln.installments) {
      ln.remainingEss = 0;
      ln.status = 'paid';
      ln.paidAt = Date.now();
      bk.history.unshift({ type: 'paid', crowns: ln.crownsPrincipal, ess: ln.totalEss, at: Date.now() });
      bk.history = bk.history.slice(0, 30);
    } else {
      ln.status = 'active';
      ln.nextDueAt = Math.max(Date.now(), ln.nextDueAt) + DAY_MS;
    }
    bk.restricted = bk.loans.some((x) => x.status === 'late' || x.status === 'defaulted');
    G.Prog.save();
    return { ok: true, paid: due, finished: ln.status === 'paid' };
  };

  M.payOffLoan = function (loanId) {
    const bk = M.bankState();
    const ln = bk.loans.find((x) => x.id === loanId && (x.status === 'active' || x.status === 'late'));
    if (!ln) return { ok: false, err: L('Empréstimo não encontrado.', 'Loan not found.') };
    const discounted = Math.max(10, Math.round(ln.remainingEss * 0.90));
    if ((G.Prog.d.shards || 0) < discounted) return { ok: false, err: L(`Essência insuficiente (quitação com 10% desc.: ${G.fmtN(discounted)}).`, `Not enough Essence (payoff with 10% off: ${G.fmtN(discounted)}).`) };

    G.Prog.d.shards -= discounted;
    ln.remainingEss = 0;
    ln.status = 'paid';
    ln.paidAt = Date.now();
    bk.creditScore = G.clamp(bk.creditScore + 22, 300, 950);
    bk.restricted = bk.loans.some((x) => x.status === 'late' || x.status === 'defaulted');
    bk.history.unshift({ type: 'payoff', crowns: ln.crownsPrincipal, ess: discounted, at: Date.now() });
    bk.history = bk.history.slice(0, 30);
    G.Prog.save();
    return { ok: true, paid: discounted };
  };

  M.liquidateCollateral = function (loanId, idx) {
    const bk = M.bankState();
    const ln = bk.loans.find((x) => x.id === loanId && (x.status === 'active' || x.status === 'late'));
    if (!ln || !ln.collateral || !ln.collateral[idx]) return { ok: false, err: L('Garantia não encontrada.', 'Collateral not found.') };
    const cardId = ln.collateral.splice(idx, 1)[0];
    G.Prog.removeCard(cardId, 1);
    const crownVal = M.quote(cardId).price * 0.85;
    const essCredit = Math.round(crownVal / G.Prog.EXCHANGE_RATE);
    ln.remainingEss = Math.max(0, ln.remainingEss - essCredit);
    M.recordVolume(cardId, -1);
    if (ln.remainingEss <= 0) {
      ln.status = 'paid';
      ln.paidAt = Date.now();
    } else {
      ln.status = 'active';
      ln.nextDueAt = Date.now() + DAY_MS;
    }
    bk.restricted = bk.loans.some((x) => x.status === 'late' || x.status === 'defaulted');
    G.Prog.save();
    return { ok: true, cardId, essCredit, finished: ln.status === 'paid' };
  };

  function tickBank(mk, now, notify) {
    const bk = M.bankState();
    let changed = false;
    bk.loans.forEach((ln) => {
      if (ln.status === 'paid' || ln.status === 'liquidated') return;
      const msLeft = ln.nextDueAt - now;

      // Lembrete 6h antes do vencimento
      if (msLeft > 0 && msLeft <= 6 * 60 * MIN && !ln.remindedDue) {
        ln.remindedDue = true;
        changed = true;
        notify({
          cat: 'market', icon: 'crown',
          title: L('Parcela do Banco vence em breve!', 'Bank installment due soon!'),
          body: L(`Pague ${G.fmtN(Math.min(ln.remainingEss, ln.perInstallment))} Essência no Banco de Valcoroa para evitar multa e restrições.`, `Pay ${G.fmtN(Math.min(ln.remainingEss, ln.perInstallment))} Essence at Valcrown Bank to avoid penalty and restrictions.`),
          nav: ['market', 'bank']
        });
      }

      // Em atraso (passou do vencimento)
      if (msLeft < 0 && ln.penalizedStep < ln.paidCount) {
        ln.status = 'late';
        ln.penalizedStep = ln.paidCount;
        const fine = Math.max(15, Math.round(ln.perInstallment * 0.10));
        ln.remainingEss += fine;
        bk.creditScore = G.clamp(bk.creditScore - 25, 300, 950);
        bk.restricted = true;
        changed = true;
        notify({
          cat: 'market', icon: 'crown',
          title: L('⚠️ Parcela em atraso — Restrição bancária ativa!', '⚠️ Overdue installment — Bank restriction active!'),
          body: L(`Multa de +${G.fmtN(fine)} Essência aplicada. Leilões e novos créditos bloqueados até regularização (48h antes de execução de garantia).`, `+${G.fmtN(fine)} Essence penalty applied. Auctions & new credit blocked until settled (48h before collateral seizure).`),
          nav: ['market', 'bank']
        });
      }

      // 48h de atraso -> Execução automática de garantia (venda forçada de carta penhorada!)
      if (msLeft <= -2 * DAY_MS) {
        changed = true;
        const seized = [];
        while (ln.remainingEss > 0 && ln.collateral && ln.collateral.length) {
          const cid = ln.collateral.shift();
          if (G.Prog.own(cid) > 0) G.Prog.removeCard(cid, 1);
          const essVal = Math.round((M.quote(cid).price * 0.85) / G.Prog.EXCHANGE_RATE);
          ln.remainingEss = Math.max(0, ln.remainingEss - essVal);
          seized.push(G.L(G.CARDS[cid].name));
        }
        ln.status = ln.remainingEss <= 0 ? 'liquidated' : 'active';
        if (ln.status === 'active') ln.nextDueAt = now + DAY_MS;
        bk.creditScore = G.clamp(bk.creditScore - 55, 300, 950);
        bk.restricted = bk.loans.some((x) => x.status === 'late' || x.status === 'defaulted');
        bk.history.unshift({ type: 'seized', cards: seized, at: now });
        notify({
          cat: 'market', icon: 'crown',
          title: L('🏛️ Garantia executada pelo Banco de Valcoroa', '🏛️ Collateral seized by Valcrown Bank'),
          body: L(`Por inadimplência, o Banco vendeu: ${seized.join(', ') || 'garantias'} para abater sua dívida.`, `Due to default, the Bank sold: ${seized.join(', ') || 'collateral'} to cover your debt.`),
          nav: ['market', 'bank']
        });
      }
    });
    return changed;
  }

  // ---------- 9. Conselheiro Mestre Aldous ----------
  M.advisorTips = function () {
    const tips = [];
    const mk = ensureState();
    const d = G.Prog.d;
    const ex = G.Prog.excessFragSummary();
    const now = Date.now();

    const liveAuc = (mk.auctions || []).find((a) => M.auctionStatus(a, now) === 'live');
    if (liveAuc) {
      tips.push({
        kind: 'urgent',
        title: L(`Leilão AO VIVO agora!`, `Live Auction right now!`),
        text: L(
          `"${liveAuc.title}" está com o pregão aberto (${liveAuc.cards.length} carta(s), lance atual ${G.fmtN(liveAuc.currentBid || liveAuc.startBid)} Coroas). Entre antes que o martelo bata!`,
          `"${liveAuc.title}" is live right now (${liveAuc.cards.length} card(s), current bid ${G.fmtN(liveAuc.currentBid || liveAuc.startBid)} Crowns). Join before the gavel falls!`
        ),
        cta: L('Entrar no Leilão', 'Enter Auction'),
        go: () => G.App.go('market', 'auctions')
      });
    }

    const pendingCounters = (mk.myBids || []).filter((b) => b.status === 'counter');
    const pendingBuyerOffers = (mk.myListings || []).reduce((acc, l) => acc + (l.status === 'active' ? (l.offers || []).filter((o) => o.status === 'pending').length : 0), 0);
    if (pendingCounters.length || pendingBuyerOffers) {
      tips.push({
        kind: 'urgent',
        title: L('Negociações aguardando sua resposta!', 'Negotiations awaiting your reply!'),
        text: L(
          `Você tem ${pendingCounters.length + pendingBuyerOffers} proposta(s) aberta(s). Os mercadores aqui são linha-dura — responda enquanto ainda há interesse.`,
          `You have ${pendingCounters.length + pendingBuyerOffers} open offer(s). Traders here drive a hard bargain — reply while interest is warm.`
        ),
        cta: L('Ver Negociações', 'View Negotiations'),
        go: () => G.App.go('market', pendingBuyerOffers ? 'mine' : 'sales')
      });
    }

    if (ex.totalFrags > 0) {
      tips.push({
        kind: 'good',
        title: L(`${G.fmtN(ex.totalCrowns)} Coroas (ou ${G.fmtN(ex.totalEss)} Essência) em fragmentos!`, `${G.fmtN(ex.totalCrowns)} Crowns (or ${G.fmtN(ex.totalEss)} Essence) in fragments!`),
        text: L(
          `Você tem ${G.fmtN(ex.totalFrags)} fragmentos excedentes parados. Converta em Coroas para o Mercado/Leilões ou em Essência para abrir mais boosters.`,
          `You have ${G.fmtN(ex.totalFrags)} surplus fragments sitting idle. Convert them to Crowns for the Market/Auctions or Essence for boosters.`
        ),
        cta: L('Limpar Fragmentos', 'Clean Fragments'),
        go: () => G.App.go('market', 'clean')
      });
    }

    const sellable = Object.keys(d.collection || {})
      .filter((id) => G.CARDS[id] && G.CARDS[id].kind !== 'charge' && G.Prog.own(id) > G.Prog.inDecksMax(id))
      .map((id) => ({ id, q: M.quote(id), free: G.Prog.own(id) - G.Prog.inDecksMax(id) }))
      .filter((x) => x.q && x.q.price >= 500)
      .sort((a, b) => b.q.price - a.q.price);

    if (sellable.length) {
      const top = sellable[0];
      const cname = G.L(G.CARDS[top.id].name);
      tips.push({
        kind: 'gold',
        title: L(`Gere Coroas com ${cname}`, `Earn Crowns with ${cname}`),
        text: L(
          `Você tem ${top.free} cópia(s) livre(s) de ${cname} fora dos decks. Hoje vale ~${G.fmtN(top.q.price)} Coroas — anuncie ou monte um lote em Leilão!`,
          `You have ${top.free} spare copy(ies) of ${cname}. Worth ~${G.fmtN(top.q.price)} Crowns today — list it or auction it in a lot!`
        ),
        cta: L('Vender / Leiloar', 'Sell / Auction'),
        go: () => G.App.go('market', 'mine')
      });
    }

    const hardMissing = ['h5_08', 'h5_04', 'h5_07', 'h5_01']
      .concat(G.Prog.collectible().filter((id) => G.CARDS[id].rarity === 'E' || G.CARDS[id].rarity === 'L'))
      .find((id) => G.CARDS[id] && G.Prog.own(id) === 0);
    if (hardMissing) {
      const o = M.oddsOf(hardMissing);
      const q = M.quote(hardMissing);
      const cname = G.L(G.CARDS[hardMissing].name);
      const bestP = o && o.bestPack ? G.Prog.packById(o.bestPack.packId) : null;
      const pct = o && o.bestPack ? (o.bestPack.prob * 100).toFixed(2).replace('.', G.lang === 'en' ? '.' : ',') : '0,5';
      tips.push({
        kind: 'info',
        title: L(`Boosters vs. Mercado: ${cname}`, `Boosters vs. Market: ${cname}`),
        text: L(
          `${cname} tem ${pct}% no melhor selo (${bestP ? G.L(bestP.name) : 'Santuário'}) e custa ~${G.fmtN(q.price)} Coroas no Mercado. Abra boosters para acumular cartas e venda sobras para juntar Coroas!`,
          `${cname} has ${pct}% in its best pack (${bestP ? G.L(bestP.name) : 'Sanctum'}) and costs ~${G.fmtN(q.price)} Crowns in the Market. Open boosters for value and sell spares to earn Crowns!`
        ),
        cta: L('Ver Painel', 'View Dashboard'),
        go: () => G.App.go('market', 'dash')
      });
    }

    if (!tips.length) {
      tips.push({
        kind: 'info',
        title: L('Estratégia do Avaliador', 'Appraiser’s Strategy'),
        text: L(
          'Use Essência nos boosters para expandir seu acervo e transforme suas cartas excedentes em Coroas no Mercado e nos Leilões ao vivo.',
          'Spend Essence on boosters to grow your collection, and turn spare pulls into Crowns in the Market and live Auctions.'
        ),
        cta: L('Ver Leilões', 'View Auctions'),
        go: () => G.App.go('market', 'auctions')
      });
    }
    return tips;
  };
})(typeof window !== 'undefined' ? window : globalThis);
