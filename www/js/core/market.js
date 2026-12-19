/* Almas de Orvalon — motor de economia viva, chances reais de boosters, mercado (vendas/trocas/negociação) e conselheiro Mestre Aldous */
(function (root) {
  const G = root.G;
  const M = G.Market = {};
  const FEE = M.FEE = 0.05; // 5% taxa do Mercado
  const RORD = ['C', 'U', 'R', 'E', 'L'];
  const RARITY_ANCHOR = { C: 35, U: 95, R: 280, E: 880, L: 2600 };
  const RARITY_TYPICAL_COST = { C: 3500, U: 12000, R: 18000, E: 55000, L: 110000 };
  const RECENT_HOT = new Set(['h5_08', 'h5_08v', 'h5_04', 'h5_04v', 'h5_05', 'h5_05v', 'h5_06', 'h5_06v', 'h5_07', 'h5_07v', 'h5_01', 'h5_01v', 'h5_02', 'h5_02v', 'h5_03', 'h5_03v', 't1_05', 't1_10']);

  const L = (pt, en) => (G.lang === 'en' ? en : pt);
  const round5 = (n) => Math.max(15, Math.round(n / 5) * 5);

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
      // Probabilidade direta por carta neste pacote (considerando todos os slots de cartas)
      const noDropProb = {}; // id -> probabilidade de NÃO sair em nenhum slot deste pack
      const expCopies = {};  // id -> cópias esperadas (cartas + equivalência de fragmentos)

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

      // Contribuição de fragmentos (peso menor para custo efetivo, mas não conta como drop direto de carta)
      const fragEquiv = {};
      const frSlots = (pack.frag || []).map((s) => ({ s, mult: 1 }));
      if (pack.bonusFrag) {
        frSlots.push({ s: { n: 1, w: 'FR', f: pack.bonusFragF || (() => true) }, mult: pack.bonusFrag });
      }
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
          bucket.forEach((c) => {
            fragEquiv[c.id] = (fragEquiv[c.id] || 0) + pFrag;
          });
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
      // Escala logarítmica 5..99 de dificuldade real (baseada no custo esperado em Essência para tirar 1 cópia)
      o.difficulty = G.clamp(Math.round(32 * Math.log10(Math.max(10, effCost / 180)) + (o.cheapestPack && o.cheapestPack.lvl >= 5 ? 7 : 0)), 8, 99);
      o.scarcity = G.clamp(Math.round(o.difficulty * 0.92 + (o.basicProb < 0.003 ? 8 : 0)), 5, 99);
    });

    _oddsCache = map;
    return map;
  };

  M.oddsOf = (id) => M.computeOdds()[id] || null;

  // ---------- 2. Precificação justa, oferta, demanda e histórico 7 dias ----------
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
    if (c.variantOf) sc += 0.16;
    if (c.legend) sc += 0.14;
    return G.clamp(sc, 0.85, 1.48);
  }

  function dayPriceFor(id, day) {
    const c = G.CARDS[id];
    const o = M.oddsOf(id);
    if (!c || !o) return 50;
    const anchor = RARITY_ANCHOR[c.rarity] || 50;
    const typ = RARITY_TYPICAL_COST[c.rarity] || 15000;
    const cost = o.cheapestPack ? o.cheapestPack.costPerCopy : typ * 2;
    // Cartas difíceis de sair em booster (ex.: Timmy) sobem significativamente de valor
    const diffMult = G.clamp(Math.pow(cost / typ, 0.44), 0.74, 2.45);
    const hotMult = RECENT_HOT.has(id) ? (id.startsWith('h5_08') ? 1.24 : 1.14) : 1.0;
    const pwr = cardPowerFactor(c);

    // Flutuação orgânica diária (±8.5%)
    const h = G.hash('mkt:' + id);
    const wave = Math.sin(day * (0.28 + (h % 19) * 0.015) + (h % 314) / 50) * 0.055;
    const noise = (((G.hash(day + ':' + id) % 1000) / 500) - 1) * 0.035;

    const raw = anchor * diffMult * pwr * hotMult * (1 + wave + noise);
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

    // Demanda (10..98, bem distribuída sem saturar em 99)
    const h = G.hash('dem:' + id);
    const dayPulse = Math.sin(today * 0.35 + (h % 628) / 100) * 6;
    const rBonus = { C: 18, U: 30, R: 46, E: 60, L: 70 }[c.rarity] || 30;
    const hotBonus = RECENT_HOT.has(id) ? (id.startsWith('h5_08') ? 16 : 10) : 0;
    const demand = G.clamp(Math.round(rBonus + (cardPowerFactor(c) - 0.95) * 24 + hotBonus + (o.scarcity * 0.14) + dayPulse + ((h % 7) - 3)), 10, 98);

    // Oferta simulada em circulação (baseada no custo real de obtenção em boosters — raras/caras têm oferta baixa!)
    const effCost = o.cheapestPack ? o.cheapestPack.costPerCopy : 120000;
    const rawSupply = Math.round(380000 / Math.pow(Math.max(600, effCost), 1.05));
    const supMult = { C: 1.4, U: 1.05, R: 0.72, E: 0.45, L: 0.25 }[c.rarity] || 1;
    const supNoise = ((G.hash('sup:' + today + ':' + id) % 11) - 5) * (c.rarity === 'L' ? 0.4 : c.rarity === 'E' ? 0.8 : 2);
    const supply = G.clamp(Math.round(rawSupply * supMult + supNoise), 1, 240);

    return {
      id,
      price,
      resaleMin: round5(price * 0.88),
      resaleMax: round5(price * 1.15),
      deltaPct,
      demand,
      supply,
      history7d: hist,
      odds: o
    };
  };

  M.dashboard = function () {
    const all = G.Prog.collectible().map((id) => M.quote(id)).filter(Boolean);
    const mostWanted = all.slice().sort((a, b) => b.demand - a.demand || b.price - a.price).slice(0, 12);
    const mostExpensive = all.slice().sort((a, b) => b.price - a.price || b.odds.difficulty - a.odds.difficulty).slice(0, 12);
    const highestSupply = all.slice().sort((a, b) => b.supply - a.supply || a.price - b.price).slice(0, 12);
    const moversUp = all.slice().sort((a, b) => b.deltaPct - a.deltaPct).slice(0, 8);
    return { mostWanted, mostExpensive, highestSupply, moversUp, totalCards: all.length };
  };

  // ---------- 3. Estado persistente do Mercado ----------
  function ensureState() {
    const d = G.Prog.d;
    if (!d.market || typeof d.market !== 'object') {
      d.market = { listings: [], myListings: [], myBids: [], trades: [], myTrades: [], history: [], lastRefresh: 0 };
    }
    const mk = d.market;
    mk.listings = mk.listings || [];
    mk.myListings = mk.myListings || [];
    mk.myBids = mk.myBids || [];
    mk.trades = mk.trades || [];
    mk.myTrades = mk.myTrades || [];
    mk.history = mk.history || [];
    if (!mk.listings.length || !mk.trades.length || (Date.now() - (mk.lastRefresh || 0)) > 20 * 60 * 1000) {
      M.refreshBoard(false);
    }
    return mk;
  }
  M.state = ensureState;

  const MOODS = ['flexible', 'firm', 'collector', 'urgent'];
  function pickFake(rng) {
    const f = G.Prog.fakes[rng.int(G.Prog.fakes.length)];
    return { id: f.id, name: f.name, avatar: f.avatar, level: f.level, mmr: G.Prog.fakeMmr(f, G.dayIndex()) };
  }

  M.refreshBoard = function (save) {
    const d = G.Prog.d;
    const mk = d.market = d.market || { listings: [], myListings: [], myBids: [], trades: [], myTrades: [], history: [], lastRefresh: 0 };
    const slot = Math.floor(Date.now() / (15 * 60 * 1000));
    const rng = G.rng((slot * 2654435761 ^ (Date.now() & 0xffff)) >>> 0);
    const allIds = G.Prog.collectible();
    const byR = { C: [], U: [], R: [], E: [], L: [] };
    allIds.forEach((id) => { const r = G.CARDS[id].rarity; if (byR[r]) byR[r].push(id); });

    // Preserva anúncios onde o jogador tem negociação em andamento
    const activeBidIds = new Set((mk.myBids || []).filter((b) => b.status === 'waiting' || b.status === 'counter').map((b) => b.listingId));
    const kept = (mk.listings || []).filter((l) => activeBidIds.has(l.id) && !l.sold);

    // Gera ~40 anúncios realistas (raras e épicas em destaque, algumas lendárias caras, poucas pechinchas)
    const plan = [
      ['L', 4], ['E', 10], ['R', 12], ['U', 9], ['C', 6]
    ];
    const listings = kept.slice();
    const now = Date.now();
    // Garante 1 carta hot/difícil (como Timmy ou Natal) frequentemente no mercado
    const hotPick = Array.from(RECENT_HOT)[rng.int(RECENT_HOT.size)];
    if (hotPick && !listings.some((l) => l.cardId === hotPick)) {
      const q = M.quote(hotPick);
      const mood = MOODS[rng.int(MOODS.length)];
      const mult = 0.96 + rng() * 0.24;
      const ask = round5(q.price * mult);
      listings.push({
        id: 'ml_' + now.toString(36) + '_h',
        cardId: hotPick,
        seller: pickFake(rng),
        askPrice: ask,
        minPrice: round5(ask * (mood === 'urgent' ? 0.80 : mood === 'flexible' ? 0.86 : mood === 'firm' ? 0.93 : 0.96)),
        mood,
        online: rng() < 0.65,
        postedAt: now - rng.int(45 * 60 * 1000),
        sold: false
      });
    }

    plan.forEach(([r, count]) => {
      const pool = byR[r];
      for (let i = 0; i < count && pool.length; i++) {
        const cardId = pool[rng.int(pool.length)];
        const q = M.quote(cardId);
        const mood = MOODS[rng.int(MOODS.length)];
        // Maioria próximo ao justo, raras pechinchas (8% de chance), alguns acima
        const roll = rng();
        let mult;
        if (roll < 0.08) mult = 0.84 + rng() * 0.08;
        else if (roll < 0.72) mult = 0.94 + rng() * 0.16;
        else mult = 1.12 + rng() * 0.22;
        const ask = round5(q.price * mult);
        const floorFactor = mood === 'urgent' ? 0.80 : mood === 'flexible' ? 0.86 : mood === 'firm' ? 0.93 : 0.96;
        listings.push({
          id: 'ml_' + now.toString(36) + '_' + r + i + '_' + rng.int(999),
          cardId,
          seller: pickFake(rng),
          askPrice: ask,
          minPrice: round5(Math.max(q.price * 0.78, ask * floorFactor)),
          mood,
          online: rng() < 0.62,
          postedAt: now - rng.int(90 * 60 * 1000),
          sold: false
        });
      }
    });

    // Gera ~22 pedidos de troca abertos (com ou sem volta em Essência)
    const trades = [];
    for (let i = 0; i < 22; i++) {
      const rPick = rng();
      const r = rPick < 0.09 ? 'L' : rPick < 0.32 ? 'E' : rPick < 0.62 ? 'R' : rPick < 0.86 ? 'U' : 'C';
      const pool = byR[r];
      const offerId = pool[rng.int(pool.length)];
      // Procura uma carta de raridade igual ou vizinha
      const wantR = (rng() < 0.72 || r === 'L') ? r : RORD[G.clamp(RORD.indexOf(r) + (rng() < 0.5 ? 1 : -1), 0, 4)];
      const wPool = byR[wantR].filter((x) => x !== offerId);
      const wantId = wPool[rng.int(wPool.length)] || offerId;
      const vOffer = M.quote(offerId).price;
      const vWant = M.quote(wantId).price;
      const diff = vWant - vOffer;
      let offerEss = 0, wantEss = 0;
      if (diff > 25) offerEss = round5(diff * (0.85 + rng() * 0.22));
      else if (diff < -25) wantEss = round5(Math.abs(diff) * (0.85 + rng() * 0.22));
      else if (rng() < 0.2) wantEss = round5(20 + rng() * 40);
      trades.push({
        id: 'mt_' + now.toString(36) + '_' + i + '_' + rng.int(999),
        trader: pickFake(rng),
        offerCards: [offerId],
        offerEss,
        wantCards: [wantId],
        wantEss,
        mood: MOODS[rng.int(MOODS.length)],
        online: rng() < 0.68,
        postedAt: now - rng.int(70 * 60 * 1000),
        done: false
      });
    }

    mk.listings = listings;
    mk.trades = trades;
    mk.lastRefresh = now;
    if (save !== false) G.Prog.save();
    return mk;
  };

  // ---------- 4. Compra direta e negociação de compra (com resposta assíncrona) ----------
  M.buyNow = function (listingId) {
    const mk = ensureState();
    const l = mk.listings.find((x) => x.id === listingId && !x.sold);
    if (!l) return { ok: false, err: L('Este anúncio não está mais disponível.', 'This listing is no longer available.') };
    const c = G.CARDS[l.cardId];
    if (G.Prog.own(l.cardId) >= G.copyLimit(c)) return { ok: false, err: L('Você já atingiu o limite de cópias desta carta.', 'You already reached the copy limit for this card.') };
    if (G.Prog.d.shards < l.askPrice) return { ok: false, err: L('Essência insuficiente.', 'Not enough Essence.') };

    G.Prog.d.shards -= l.askPrice;
    G.Prog.addCard(l.cardId, 1);
    l.sold = true;
    mk.history.unshift({ type: 'buy', cardId: l.cardId, price: l.askPrice, other: l.seller.name, at: Date.now() });
    mk.history = mk.history.slice(0, 40);
    // Encerra eventuais bids abertos nesse anúncio
    mk.myBids.forEach((b) => { if (b.listingId === listingId && (b.status === 'waiting' || b.status === 'counter')) b.status = 'accepted'; });
    G.Prog.save();
    return { ok: true, cardId: l.cardId, price: l.askPrice };
  };

  M.sendBuyOffer = function (listingId, offerPrice) {
    const mk = ensureState();
    const l = mk.listings.find((x) => x.id === listingId && !x.sold);
    if (!l) return { ok: false, err: L('Anúncio indisponível.', 'Listing unavailable.') };
    const c = G.CARDS[l.cardId];
    if (G.Prog.own(l.cardId) >= G.copyLimit(c)) return { ok: false, err: L('Você já atingiu o limite de cópias desta carta.', 'You already reached the copy limit for this card.') };
    offerPrice = Math.max(10, Math.round(offerPrice));
    if (G.Prog.d.shards < offerPrice) return { ok: false, err: L('Você precisa ter essa Essência disponível para ofertar.', 'You need that much Essence available to bid.') };

    const now = Date.now();
    // Delay realista: 7–19s se online, 25–65s se ocupado/ausente
    const delay = l.online ? (7000 + Math.floor(Math.random() * 12000)) : (25000 + Math.floor(Math.random() * 40000));
    let bid = mk.myBids.find((b) => b.listingId === listingId && (b.status === 'counter' || b.status === 'waiting'));
    if (bid) {
      if (bid.status === 'waiting') return { ok: false, err: L('Aguarde a resposta do vendedor antes de enviar outra oferta.', 'Wait for the seller’s reply before sending another offer.') };
      bid.myPrice = offerPrice;
      bid.status = 'waiting';
      bid.round = (bid.round || 1) + 1;
      bid.nextReplyAt = now + delay;
      bid.history.push({ who: 'you', price: offerPrice, text: L(`Contraproposta: ${G.fmtN(offerPrice)} Essência.`, `Counter-offer: ${G.fmtN(offerPrice)} Essence.`), at: now });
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
        history: [{ who: 'you', price: offerPrice, text: L(`Ofereceu ${G.fmtN(offerPrice)} Essência por ${G.L(c.name)}.`, `Offered ${G.fmtN(offerPrice)} Essence for ${G.L(c.name)}.`), at: now }]
      };
      mk.myBids.unshift(bid);
      mk.myBids = mk.myBids.slice(0, 25);
    }
    G.Prog.save();
    return { ok: true, bid, online: l.online };
  };

  M.acceptSellerCounter = function (bidId) {
    const mk = ensureState();
    const bid = mk.myBids.find((b) => b.id === bidId && b.status === 'counter');
    if (!bid) return { ok: false, err: L('Contraproposta não encontrada.', 'Counter-offer not found.') };
    const price = bid.sellerOffer;
    const c = G.CARDS[bid.cardId];
    if (G.Prog.own(bid.cardId) >= G.copyLimit(c)) return { ok: false, err: L('Limite de cópias atingido.', 'Copy limit reached.') };
    if (G.Prog.d.shards < price) return { ok: false, err: L('Essência insuficiente.', 'Not enough Essence.') };

    G.Prog.d.shards -= price;
    G.Prog.addCard(bid.cardId, 1);
    bid.status = 'accepted';
    bid.history.push({ who: 'you', price, text: L(`Aceitou a contraproposta de ${G.fmtN(price)} Essência!`, `Accepted counter-offer of ${G.fmtN(price)} Essence!`), at: Date.now() });
    const l = mk.listings.find((x) => x.id === bid.listingId);
    if (l) l.sold = true;
    mk.history.unshift({ type: 'buy', cardId: bid.cardId, price, other: bid.seller.name, at: Date.now() });
    mk.history = mk.history.slice(0, 40);
    G.Prog.save();
    return { ok: true, cardId: bid.cardId, price };
  };

  M.cancelBid = function (bidId) {
    const mk = ensureState();
    const bid = mk.myBids.find((b) => b.id === bidId);
    if (!bid) return false;
    bid.status = 'cancelled';
    G.Prog.save();
    return true;
  };

  // ---------- 5. Anunciar cartas do jogador para venda (com compradores fictícios e negociação) ----------
  M.listCardForSale = function (cardId, price) {
    const mk = ensureState();
    const c = G.CARDS[cardId];
    if (!c || c.kind === 'charge') return { ok: false, err: L('Carta inválida.', 'Invalid card.') };
    if (G.Prog.own(cardId) < 1) return { ok: false, err: L('Você não possui cópias desta carta.', 'You do not own copies of this card.') };
    price = Math.max(15, Math.round(price));
    const q = M.quote(cardId);
    const ratio = price / q.price;
    const now = Date.now();

    // Retém a carta em custódia enquanto anunciada
    G.Prog.removeCard(cardId, 1);
    const baseWait = ratio <= 0.92 ? 18000 : ratio <= 1.08 ? 32000 : ratio <= 1.25 ? 55000 : 90000;
    const item = {
      id: 'my_' + now.toString(36) + '_' + Math.floor(Math.random() * 999),
      cardId,
      price,
      fairAtList: q.price,
      listedAt: now,
      status: 'active',
      offers: [],
      nextCheckAt: now + baseWait + Math.floor(Math.random() * 25000)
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
    l.price = Math.max(15, Math.round(newPrice));
    l.nextCheckAt = Date.now() + 18000 + Math.floor(Math.random() * 20000);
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
      G.Prog.d.shards += net;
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
      counterPrice = Math.max(15, Math.round(counterPrice));
      const delay = 9000 + Math.floor(Math.random() * 26000);
      off.status = 'waiting_buyer';
      off.yourCounter = counterPrice;
      off.nextReplyAt = now + delay;
      off.history.push({ who: 'you', price: counterPrice, text: L(`Contraproposta enviada: ${G.fmtN(counterPrice)} Essência.`, `Counter-offer sent: ${G.fmtN(counterPrice)} Essence.`), at: now });
      G.Prog.save();
      return { ok: true, waiting: true };
    }
    return { ok: false };
  };

  // ---------- 6. Trocas (diretas, personalizadas ao vivo e pedidos públicos) ----------
  M.executeOpenTrade = function (tradeId) {
    const mk = ensureState();
    const tr = mk.trades.find((x) => x.id === tradeId && !x.done);
    if (!tr) return { ok: false, err: L('Troca não disponível.', 'Trade unavailable.') };
    // Verifica se o jogador possui todas as cartas pedidas e a volta em Essência
    const needCounts = {};
    tr.wantCards.forEach((id) => { needCounts[id] = (needCounts[id] || 0) + 1; });
    for (const id in needCounts) {
      if (G.Prog.own(id) < needCounts[id]) return { ok: false, err: L(`Você precisa ter ${G.L(G.CARDS[id].name)} para esta troca.`, `You need ${G.L(G.CARDS[id].name)} for this trade.`) };
    }
    if (tr.wantEss > 0 && G.Prog.d.shards < tr.wantEss) return { ok: false, err: L('Essência insuficiente para a volta.', 'Not enough Essence for the difference.') };
    for (const id of tr.offerCards) {
      if (G.Prog.own(id) >= G.copyLimit(G.CARDS[id])) return { ok: false, err: L(`Você já tem o limite de cópias de ${G.L(G.CARDS[id].name)}.`, `You already reached the copy limit of ${G.L(G.CARDS[id].name)}.`) };
    }

    tr.wantCards.forEach((id) => G.Prog.removeCard(id, 1));
    tr.offerCards.forEach((id) => G.Prog.addCard(id, 1));
    G.Prog.d.shards = G.Prog.d.shards - (tr.wantEss || 0) + (tr.offerEss || 0);
    tr.done = true;
    mk.history.unshift({ type: 'trade', offer: tr.wantCards, got: tr.offerCards, essDelta: (tr.offerEss || 0) - (tr.wantEss || 0), other: tr.trader.name, at: Date.now() });
    mk.history = mk.history.slice(0, 40);
    G.Prog.save();
    return { ok: true, trade: tr };
  };

  // Avalia uma mesa de troca personalizada ao vivo (com volta em Essência para qualquer lado)
  M.evaluateLiveTrade = function (offerCards, offerEss, wantCards, wantEss, trader) {
    const valOf = (ids) => ids.reduce((s, id) => s + (M.quote(id) ? M.quote(id).price : 50), 0);
    const youGive = valOf(offerCards) + (offerEss || 0);
    const youGet = valOf(wantCards) + (wantEss || 0);
    const ratio = youGet > 0 ? youGive / youGet : 0;
    const mood = (trader && trader.mood) || 'flexible';
    const minAccept = mood === 'urgent' ? 0.90 : mood === 'flexible' ? 0.96 : mood === 'firm' ? 1.03 : 1.08;

    // Jogadores não entregam Lendárias por montes de Comuns sem boa compensação
    const hasHighWant = wantCards.some((id) => G.CARDS[id] && 'EL'.includes(G.CARDS[id].rarity));
    const hasHighOffer = offerCards.some((id) => G.CARDS[id] && 'EL'.includes(G.CARDS[id].rarity));
    const rarityPenalty = (hasHighWant && !hasHighOffer && (offerEss || 0) < youGet * 0.5) ? 0.12 : 0;
    const effectiveMin = minAccept + rarityPenalty;

    if (ratio >= effectiveMin) {
      return {
        decision: 'accept',
        ratio,
        msg: L('Fechado! Achei a troca bem justa — pode confirmar!', 'Deal! Looks fair to me — go ahead and confirm!')
      };
    }
    if (ratio >= effectiveMin - 0.24) {
      const gap = round5(Math.max(15, (youGet * effectiveMin) - youGive));
      const newOfferEss = (offerEss || 0) + gap;
      return {
        decision: 'counter',
        ratio,
        counterOfferEss: newOfferEss,
        counterWantEss: wantEss || 0,
        msg: L(
          `Quase lá! Se você colocar +${G.fmtN(gap)} Essência de volta (total ${G.fmtN(newOfferEss)}), eu topo na hora.`,
          `Almost there! If you add +${G.fmtN(gap)} Essence (total ${G.fmtN(newOfferEss)}), we have a deal.`
        )
      };
    }
    return {
      decision: 'reject',
      ratio,
      msg: L(
        'Essa proposta está muito desigual para o valor atual de mercado. Tente melhorar as cartas ou incluir Essência de volta.',
        'That offer is too unbalanced for current market values. Try better cards or add Essence to bridge the gap.'
      )
    };
  };

  M.commitLiveTrade = function (offerCards, offerEss, wantCards, wantEss, traderName) {
    const mk = ensureState();
    const counts = {};
    offerCards.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
    for (const id in counts) {
      if (G.Prog.own(id) < counts[id]) return { ok: false, err: L('Cópias insuficientes para trocar.', 'Not enough copies to trade.') };
    }
    if ((offerEss || 0) > G.Prog.d.shards) return { ok: false, err: L('Essência insuficiente.', 'Not enough Essence.') };
    for (const id of wantCards) {
      if (G.Prog.own(id) >= G.copyLimit(G.CARDS[id])) return { ok: false, err: L(`Limite de cópias atingido para ${G.L(G.CARDS[id].name)}.`, `Copy limit reached for ${G.L(G.CARDS[id].name)}.`) };
    }
    offerCards.forEach((id) => G.Prog.removeCard(id, 1));
    wantCards.forEach((id) => G.Prog.addCard(id, 1));
    G.Prog.d.shards = G.Prog.d.shards - (offerEss || 0) + (wantEss || 0);
    mk.history.unshift({ type: 'trade', offer: offerCards, got: wantCards, essDelta: (wantEss || 0) - (offerEss || 0), other: traderName || 'Invocador', at: Date.now() });
    mk.history = mk.history.slice(0, 40);
    G.Prog.save();
    return { ok: true };
  };

  // Publicar pedido de troca do próprio jogador (aguarda propostas assíncronas)
  M.postMyTrade = function (offerCardId, offerEss, wantCardId, wantEss) {
    const mk = ensureState();
    if (!offerCardId || !wantCardId || offerCardId === wantCardId) return { ok: false, err: L('Escolha duas cartas diferentes.', 'Pick two different cards.') };
    if (G.Prog.own(offerCardId) < 1) return { ok: false, err: L('Você não possui a carta oferecida.', 'You do not own the offered card.') };
    offerEss = Math.max(0, Math.round(offerEss || 0));
    wantEss = Math.max(0, Math.round(wantEss || 0));
    if (offerEss > G.Prog.d.shards) return { ok: false, err: L('Essência insuficiente para a volta.', 'Not enough Essence.') };

    G.Prog.removeCard(offerCardId, 1);
    if (offerEss > 0) G.Prog.d.shards -= offerEss;
    const now = Date.now();
    const tr = {
      id: 'mytr_' + now.toString(36) + '_' + Math.floor(Math.random() * 999),
      offerCards: [offerCardId],
      offerEss,
      wantCards: [wantCardId],
      wantEss,
      postedAt: now,
      status: 'active',
      proposals: [],
      nextCheckAt: now + 26000 + Math.floor(Math.random() * 30000)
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
    if (tr.offerEss > 0) G.Prog.d.shards += tr.offerEss;
    G.Prog.save();
    return true;
  };

  M.acceptTradeProposal = function (tradeId, propId) {
    const mk = ensureState();
    const tr = mk.myTrades.find((x) => x.id === tradeId && x.status === 'active');
    if (!tr) return { ok: false, err: L('Pedido de troca inativo.', 'Trade request inactive.') };
    const pr = (tr.proposals || []).find((p) => p.id === propId && p.status === 'pending');
    if (!pr) return { ok: false, err: L('Proposta não encontrada.', 'Proposal not found.') };
    // Se a contraproposta pede mais Essência do que o já retido
    const extraNeed = Math.max(0, (pr.askOfferEss || 0) - (tr.offerEss || 0));
    if (extraNeed > G.Prog.d.shards) return { ok: false, err: L('Essência insuficiente para completar a volta.', 'Not enough Essence for the extra boot.') };
    const wantId = tr.wantCards[0];
    if (G.Prog.own(wantId) >= G.copyLimit(G.CARDS[wantId])) return { ok: false, err: L('Você já tem o limite de cópias da carta pedida.', 'You already have the copy limit of the requested card.') };

    if (extraNeed > 0) G.Prog.d.shards -= extraNeed;
    if ((pr.giveEss || 0) > 0) G.Prog.d.shards += pr.giveEss;
    G.Prog.addCard(wantId, 1);
    pr.status = 'accepted';
    tr.status = 'done';
    mk.history.unshift({ type: 'trade', offer: tr.offerCards, got: tr.wantCards, essDelta: (pr.giveEss || 0) - (pr.askOfferEss || tr.offerEss || 0), other: pr.trader.name, at: Date.now() });
    mk.history = mk.history.slice(0, 40);
    G.Prog.save();
    return { ok: true };
  };

  // ---------- 7. Tick periódico da economia viva (respostas assíncronas + notificações) ----------
  M.tick = function () {
    if (!G.Prog.d || !G.Prog.d.onboarded) return false;
    const mk = ensureState();
    const now = Date.now();
    let changed = false;
    const rng = G.rng((now ^ (Math.random() * 1e9)) >>> 0);
    const notify = (o) => { if (G.Notif && G.Notif.push) G.Notif.push(o); };

    // A) Respostas de vendedores IA às ofertas de compra do jogador (myBids)
    (mk.myBids || []).forEach((bid) => {
      if (bid.status !== 'waiting' || now < (bid.nextReplyAt || 0)) return;
      changed = true;
      const c = G.CARDS[bid.cardId];
      const cname = G.L(c.name);
      const ratio = bid.myPrice / Math.max(1, bid.minPrice);

      if (bid.myPrice >= bid.minPrice && (bid.myPrice >= bid.askPrice * 0.93 || bid.round >= 2 || bid.mood === 'urgent' || rng() < 0.65)) {
        // Vendedor aceita! (mas compra só conclui se jogador ainda tiver Essência e espaço)
        if (G.Prog.d.shards >= bid.myPrice && G.Prog.own(bid.cardId) < G.copyLimit(c)) {
          G.Prog.d.shards -= bid.myPrice;
          G.Prog.addCard(bid.cardId, 1);
          bid.status = 'accepted';
          bid.history.push({ who: 'seller', price: bid.myPrice, text: L(`Aceitei sua oferta de ${G.fmtN(bid.myPrice)} Essência! A carta já está na sua coleção.`, `Accepted your offer of ${G.fmtN(bid.myPrice)} Essence! Card delivered to your collection.`), at: now });
          const l = mk.listings.find((x) => x.id === bid.listingId);
          if (l) l.sold = true;
          mk.history.unshift({ type: 'buy', cardId: bid.cardId, price: bid.myPrice, other: bid.seller.name, at: now });
          mk.history = mk.history.slice(0, 40);
          notify({
            cat: 'market', icon: 'market',
            title: L(`Compra fechada: ${cname}!`, `Purchase completed: ${cname}!`),
            body: L(`${bid.seller.name} aceitou sua oferta de ${G.fmtN(bid.myPrice)} Essência.`, `${bid.seller.name} accepted your offer of ${G.fmtN(bid.myPrice)} Essence.`),
            nav: ['market', 'sales']
          });
        } else {
          bid.status = 'counter';
          bid.sellerOffer = bid.myPrice;
          bid.history.push({ who: 'seller', price: bid.myPrice, text: L(`Aceito por ${G.fmtN(bid.myPrice)} Essência, confirme quando tiver saldo/espaço.`, `I accept ${G.fmtN(bid.myPrice)} Essence, confirm when ready.`), at: now });
        }
      } else if (ratio >= 0.80 && (bid.round || 1) < 3) {
        // Vendedor faz contraproposta
        const target = round5((bid.myPrice + Math.max(bid.minPrice, bid.askPrice * 0.96)) / 2);
        const counter = Math.max(bid.minPrice, Math.min(bid.askPrice - 5, target));
        bid.status = 'counter';
        bid.sellerOffer = counter;
        const phrasesPt = [
          `Por ${G.fmtN(bid.myPrice)} fica apertado. Fecho por ${G.fmtN(counter)} Essência agora!`,
          `Carta difícil de tirar em booster... consigo baixar até ${G.fmtN(counter)} Essência.`,
          `Vamos fechar no meio-termo? ${G.fmtN(counter)} Essência e é sua.`
        ];
        const phrasesEn = [
          `${G.fmtN(bid.myPrice)} is too low. I can do ${G.fmtN(counter)} Essence right now!`,
          `Tough booster pull... lowest I'll go is ${G.fmtN(counter)} Essence.`,
          `Meet in the middle at ${G.fmtN(counter)} Essence?`
        ];
        bid.history.push({ who: 'seller', price: counter, text: G.lang === 'en' ? phrasesEn[rng.int(phrasesEn.length)] : phrasesPt[rng.int(phrasesPt.length)], at: now });
        notify({
          cat: 'market', icon: 'market',
          title: L(`Contraproposta por ${cname}`, `Counter-offer for ${cname}`),
          body: L(`${bid.seller.name} propôs ${G.fmtN(counter)} Essência.`, `${bid.seller.name} countered with ${G.fmtN(counter)} Essence.`),
          nav: ['market', 'sales']
        });
      } else {
        // Recusa
        bid.status = 'rejected';
        bid.history.push({ who: 'seller', text: L('Obrigado pela oferta, mas não consigo baixar tanto nessa carta.', 'Thanks for the offer, but I cannot go that low on this card.'), at: now });
        notify({
          cat: 'market', icon: 'market',
          title: L(`Oferta recusada: ${cname}`, `Offer declined: ${cname}`),
          body: L(`${bid.seller.name} recusou sua proposta de ${G.fmtN(bid.myPrice)} Essência.`, `${bid.seller.name} declined your offer of ${G.fmtN(bid.myPrice)} Essence.`),
          nav: ['market', 'sales']
        });
      }
    });

    // B) Compradores IA avaliando os anúncios ativos do jogador (myListings)
    (mk.myListings || []).forEach((l) => {
      if (l.status !== 'active') return;
      const c = G.CARDS[l.cardId];
      const cname = G.L(c.name);

      // Primeiro resolve contrapropostas que o jogador enviou a compradores
      (l.offers || []).forEach((off) => {
        if (off.status !== 'waiting_buyer' || now < (off.nextReplyAt || 0)) return;
        changed = true;
        if (off.yourCounter <= off.buyerMax) {
          const net = Math.max(1, Math.round(off.yourCounter * (1 - FEE)));
          G.Prog.d.shards += net;
          off.status = 'accepted';
          l.status = 'sold';
          l.soldPrice = off.yourCounter;
          l.soldNet = net;
          l.soldTo = off.buyer.name;
          l.soldAt = now;
          off.history.push({ who: 'buyer', price: off.yourCounter, text: L(`Fechado por ${G.fmtN(off.yourCounter)}! Valeu!`, `Deal at ${G.fmtN(off.yourCounter)}! Thanks!`), at: now });
          mk.history.unshift({ type: 'sell', cardId: l.cardId, price: off.yourCounter, net, other: off.buyer.name, at: now });
          mk.history = mk.history.slice(0, 40);
          notify({
            cat: 'market', icon: 'market',
            title: L(`Vendida: ${cname}!`, `Sold: ${cname}!`),
            body: L(`${off.buyer.name} aceitou sua contraproposta! +${G.fmtN(net)} Essência recebida.`, `${off.buyer.name} accepted your counter! +${G.fmtN(net)} Essence received.`),
            nav: ['market', 'mine']
          });
        } else {
          off.status = 'rejected';
          off.history.push({ who: 'buyer', text: L(`Ficou acima do meu limite (${G.fmtN(off.buyerMax)}). Vou procurar outra oferta.`, `Above my budget (${G.fmtN(off.buyerMax)}). I'll look elsewhere.`), at: now });
          notify({
            cat: 'market', icon: 'market',
            title: L(`Comprador desistiu: ${cname}`, `Buyer walked away: ${cname}`),
            body: L(`${off.buyer.name} não aceitou ${G.fmtN(off.yourCounter)} Essência.`, `${off.buyer.name} declined ${G.fmtN(off.yourCounter)} Essence.`),
            nav: ['market', 'mine']
          });
        }
      });

      if (l.status !== 'active' || now < (l.nextCheckAt || 0)) return;
      changed = true;
      const q = M.quote(l.cardId);
      const ratio = l.price / Math.max(1, q.price);
      const pendingOffers = (l.offers || []).filter((o) => o.status === 'pending' || o.status === 'waiting_buyer').length;

      // Chance de ação de um comprador fictício
      const demandBoost = q.demand / 100; // 0.1..0.99
      let buyoutP = 0, offerP = 0;
      if (ratio <= 0.92) { buyoutP = 0.62 + demandBoost * 0.25; offerP = 0.25; }
      else if (ratio <= 1.06) { buyoutP = 0.30 + demandBoost * 0.22; offerP = 0.42; }
      else if (ratio <= 1.22) { buyoutP = 0.08 + demandBoost * 0.10; offerP = 0.34; }
      else { buyoutP = 0.01; offerP = 0.14; }

      const roll = rng();
      if (roll < buyoutP) {
        const buyer = pickFake(rng);
        const net = Math.max(1, Math.round(l.price * (1 - FEE)));
        G.Prog.d.shards += net;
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
          body: L(`${buyer.name} comprou por ${G.fmtN(l.price)} Essência (+${G.fmtN(net)} líquido).`, `${buyer.name} bought for ${G.fmtN(l.price)} Essence (+${G.fmtN(net)} net).`),
          nav: ['market', 'mine']
        });
      } else if (roll < buyoutP + offerP && pendingOffers < 2) {
        const buyer = pickFake(rng);
        const targetFair = Math.min(l.price, q.price * (0.94 + rng() * 0.14));
        const offerPrice = round5(Math.max(15, Math.min(l.price - 5, targetFair * (0.84 + rng() * 0.11))));
        const buyerMax = round5(Math.min(l.price, Math.max(offerPrice + 10, targetFair * (0.98 + rng() * 0.08))));
        const msg = L(
          `Olá! Aceita ${G.fmtN(offerPrice)} Essência à vista em ${cname}?`,
          `Hi! Would you take ${G.fmtN(offerPrice)} Essence right now for ${cname}?`
        );
        l.offers = l.offers || [];
        l.offers.unshift({
          id: 'bo_' + now.toString(36) + '_' + rng.int(999),
          buyer,
          price: offerPrice,
          buyerMax,
          status: 'pending',
          at: now,
          history: [{ who: 'buyer', price: offerPrice, text: msg, at: now }]
        });
        notify({
          cat: 'market', icon: 'market',
          title: L(`Nova oferta por ${cname}`, `New offer for ${cname}`),
          body: L(`${buyer.name} ofereceu ${G.fmtN(offerPrice)} Essência.`, `${buyer.name} offered ${G.fmtN(offerPrice)} Essence.`),
          nav: ['market', 'mine']
        });
      }

      // Agenda próxima checagem
      const nextStep = ratio <= 1.05 ? 45000 : ratio <= 1.25 ? 75000 : 120000;
      l.nextCheckAt = now + nextStep + rng.int(40000);
    });

    // C) Propostas em pedidos de troca do jogador (myTrades)
    (mk.myTrades || []).forEach((tr) => {
      if (tr.status !== 'active' || now < (tr.nextCheckAt || 0)) return;
      changed = true;
      const pending = (tr.proposals || []).filter((p) => p.status === 'pending').length;
      if (pending < 2) {
        const vGive = (M.quote(tr.offerCards[0]).price) + (tr.offerEss || 0);
        const vWant = (M.quote(tr.wantCards[0]).price) + (tr.wantEss || 0);
        const ratio = vGive / Math.max(1, vWant);
        if (ratio >= 0.78 && rng() < (ratio >= 0.98 ? 0.65 : 0.38)) {
          const trader = pickFake(rng);
          const cname = G.L(G.CARDS[tr.wantCards[0]].name);
          const askOfferEss = ratio >= 0.96 ? (tr.offerEss || 0) : round5((tr.offerEss || 0) + (vWant - vGive) * 0.85);
          const giveEss = tr.wantEss || 0;
          const msg = askOfferEss > (tr.offerEss || 0)
            ? L(`Tenho ${cname}! Aceito trocar se você ajustar a volta para ${G.fmtN(askOfferEss)} Essência.`, `I have ${cname}! I'll trade if you adjust your Essence boot to ${G.fmtN(askOfferEss)}.`)
            : L(`Tenho ${cname} sobrando e gostei da sua oferta! Podemos fechar agora.`, `I have a spare ${cname} and like your offer! Ready to trade.`);
          tr.proposals = tr.proposals || [];
          tr.proposals.unshift({ id: 'tp_' + now.toString(36) + '_' + rng.int(999), trader, askOfferEss, giveEss, status: 'pending', msg, at: now });
          notify({
            cat: 'market', icon: 'swap',
            title: L(`Proposta de troca: ${cname}`, `Trade proposal: ${cname}`),
            body: L(`${trader.name} respondeu ao seu pedido de troca.`, `${trader.name} replied to your trade request.`),
            nav: ['market', 'trades']
          });
        }
      }
      tr.nextCheckAt = now + 60000 + rng.int(50000);
    });

    if (changed) G.Prog.save();
    return changed;
  };

  // ---------- 8. Conselheiro Mestre Aldous (dicas personalizadas sobre o inventário real) ----------
  M.advisorTips = function () {
    const tips = [];
    const mk = ensureState();
    const d = G.Prog.d;
    const ex = G.Prog.excessFragSummary();

    // 1. Negociações pendentes aguardando ação do jogador
    const pendingCounters = (mk.myBids || []).filter((b) => b.status === 'counter');
    const pendingBuyerOffers = (mk.myListings || []).reduce((acc, l) => acc + (l.status === 'active' ? (l.offers || []).filter((o) => o.status === 'pending').length : 0), 0);
    if (pendingCounters.length || pendingBuyerOffers) {
      tips.push({
        kind: 'urgent',
        title: L('Negociações aguardando sua resposta!', 'Negotiations awaiting your reply!'),
        text: L(
          `Você tem ${pendingCounters.length + pendingBuyerOffers} proposta(s) aberta(s) no Mercado. Nunca deixe um bom comprador esfriar — dê uma olhada antes que desistam.`,
          `You have ${pendingCounters.length + pendingBuyerOffers} open offer(s) in the Market. Don’t let a warm buyer go cold — check them before they walk away.`
        ),
        cta: L('Ver Negociações', 'View Negotiations'),
        go: () => G.App.go('market', pendingBuyerOffers ? 'mine' : 'sales')
      });
    }

    // 2. Fragmentos excedentes parados
    if (ex.totalFrags > 0) {
      tips.push({
        kind: 'good',
        title: L(`${G.fmtN(ex.totalEss)} Essência parada em fragmentos!`, `${G.fmtN(ex.totalEss)} Essence sitting in excess fragments!`),
        text: L(
          `Encontrei ${G.fmtN(ex.totalFrags)} fragmentos excedentes de ${ex.items.length} carta(s) onde você já atingiu o limite (ou tem sobra). Converta tudo em Essência líquida agora mesmo.`,
          `I found ${G.fmtN(ex.totalFrags)} surplus fragments across ${ex.items.length} maxed card(s). Convert them into liquid Essence right now.`
        ),
        cta: L('Limpar Fragmentos', 'Clean Fragments'),
        go: () => G.App.go('market', 'clean')
      });
    }

    // 3. Cartas prontas na Forja
    const craftN = G.Prog.craftableCount();
    if (craftN > 0) {
      tips.push({
        kind: 'info',
        title: L(`${craftN} carta(s) pronta(s) na Forja`, `${craftN} card(s) ready in the Forge`),
        text: L(
          `Antes de gastar Essência no Mercado, lembre-se de que você já tem fragmentos suficientes para forjar ${craftN} carta(s) sem custo extra.`,
          `Before spending Essence in the Market, remember you already have enough fragments to forge ${craftN} card(s) for free.`
        ),
        cta: L('Abrir Forja', 'Open Forge'),
        go: () => G.App.go('shop', 'forge')
      });
    }

    // 4. Carta valiosa parada fora dos decks (oportunidade de venda)
    const sellable = Object.keys(d.collection || {})
      .filter((id) => G.CARDS[id] && G.CARDS[id].kind !== 'charge' && G.Prog.own(id) > G.Prog.inDecksMax(id))
      .map((id) => ({ id, q: M.quote(id), free: G.Prog.own(id) - G.Prog.inDecksMax(id) }))
      .filter((x) => x.q && x.q.price >= 180)
      .sort((a, b) => b.q.price - a.q.price);

    if (sellable.length) {
      const top = sellable[0];
      const cname = G.L(G.CARDS[top.id].name);
      tips.push({
        kind: 'gold',
        title: L(`Oportunidade de venda: ${cname}`, `Selling opportunity: ${cname}`),
        text: L(
          `Você tem ${top.free} cópia(s) livre(s) de ${cname} fora dos seus decks. Hoje ela está cotada em ${G.fmtN(top.q.price)} Essência (demanda ${top.q.demand}/100) — ótimo momento para anunciar!`,
          `You have ${top.free} spare copy(ies) of ${cname} unused in decks. It’s valued at ${G.fmtN(top.q.price)} Essence today (demand ${top.q.demand}/100) — great time to list!`
        ),
        cta: L('Anunciar Carta', 'List Card'),
        go: () => G.App.go('market', 'mine')
      });
    }

    // 5. Pechincha no mercado para carta que o jogador ainda NÃO tem
    const bargains = (mk.listings || [])
      .filter((l) => !l.sold && G.Prog.own(l.cardId) === 0)
      .map((l) => ({ l, q: M.quote(l.cardId), disc: 1 - l.askPrice / Math.max(1, M.quote(l.cardId).price) }))
      .filter((x) => x.disc >= 0.05)
      .sort((a, b) => b.disc - a.disc);
    if (bargains.length) {
      const b = bargains[0];
      const cname = G.L(G.CARDS[b.l.cardId].name);
      tips.push({
        kind: 'good',
        title: L(`Pechincha detectada: ${cname}`, `Bargain spotted: ${cname}`),
        text: L(
          `${b.l.seller.name} anunciou ${cname} por ${G.fmtN(b.l.askPrice)} Essência — ${Math.round(b.disc * 100)}% abaixo do valor justo (${G.fmtN(b.q.price)}). Você ainda não tem essa carta!`,
          `${b.l.seller.name} listed ${cname} for ${G.fmtN(b.l.askPrice)} Essence — ${Math.round(b.disc * 100)}% below fair value (${G.fmtN(b.q.price)}). You don’t own it yet!`
        ),
        cta: L('Ver no Mercado', 'View in Market'),
        go: () => G.App.go('market', 'sales')
      });
    }

    // 6. Dica sobre Timmy ou carta difícil que falta na coleção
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
        title: L(`Rota inteligente para ${cname}`, `Smart route for ${cname}`),
        text: L(
          `${cname} tem apenas ${pct}% de chance mesmo no melhor booster (${bestP ? G.L(bestP.name) : 'Santuário'}). Em vez de depender só da sorte, negocie no Mercado perto de ${G.fmtN(q.price)} Essência ou monte uma troca com volta.`,
          `${cname} has only a ${pct}% drop chance even in its best pack (${bestP ? G.L(bestP.name) : 'Sanctum'}). Instead of pure luck, negotiate in the Market near ${G.fmtN(q.price)} Essence or post a trade.`
        ),
        cta: L('Ver Painel', 'View Dashboard'),
        go: () => G.App.go('market', 'dash')
      });
    }

    // 7. Anúncio do jogador caro demais
    const overpriced = (mk.myListings || []).find((l) => l.status === 'active' && l.price > M.quote(l.cardId).price * 1.25);
    if (overpriced) {
      const cname = G.L(G.CARDS[overpriced.cardId].name);
      const fair = M.quote(overpriced.cardId).price;
      tips.push({
        kind: 'warn',
        title: L(`Seu anúncio de ${cname} está alto`, `Your ${cname} listing is priced high`),
        text: L(
          `Você pediu ${G.fmtN(overpriced.price)} Essência, mas o valor justo hoje gira em torno de ${G.fmtN(fair)}. Ajustar o preço acelera muito a venda.`,
          `You asked ${G.fmtN(overpriced.price)} Essence, while fair value today is around ${G.fmtN(fair)}. Lowering it will speed up the sale.`
        ),
        cta: L('Ajustar Anúncio', 'Adjust Listing'),
        go: () => G.App.go('market', 'mine')
      });
    }

    if (!tips.length) {
      tips.push({
        kind: 'info',
        title: L('Seu inventário está bem equilibrado', 'Your inventory is well balanced'),
        text: L(
          'Acompanhe o Painel do Mercado diariamente: compre cartas em baixa, negocie com paciência e use trocas com volta em Essência para fechar seus decks.',
          'Check the Market Dashboard daily: buy dips, negotiate patiently, and use Essence-difference trades to finish your decks.'
        ),
        cta: L('Explorar Trocas', 'Explore Trades'),
        go: () => G.App.go('market', 'trades')
      });
    }
    return tips;
  };
})(typeof window !== 'undefined' ? window : globalThis);
