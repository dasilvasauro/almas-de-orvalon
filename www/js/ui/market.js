/* Almas de Orvalon — Interface do Mercado (Painel, Vendas/Negociação, Meus Anúncios, Trocas ao Vivo, Limpar Fragmentos & Mestre Aldous) */
(function (root) {
  const G = root.G;
  const el = G.el;
  const MUI = G.MarketUI = {};
  const L = (pt, en) => (G.lang === 'en' ? en : pt);

  let _tab = 'dash';
  let _tipIdx = 0;
  let _redrawCur = null;
  let _salesSearch = '';
  let _salesRar = 'all';
  let _salesOnlyMiss = false;
  let _salesSort = 'hot';
  let _tradeSearchWant = '';
  let _tradeSearchOffer = '';

  function fmtPct(p) {
    const v = p * 100;
    const s = v >= 10 ? v.toFixed(1) : v >= 1 ? v.toFixed(2) : v.toFixed(3);
    return (G.lang === 'en' ? s : s.replace('.', ',')) + '%';
  }

  function deltaBadge(d) {
    const cls = d > 0.4 ? 'up' : d < -0.4 ? 'dn' : 'flat';
    const sign = d > 0 ? '+' : '';
    const txt = sign + (G.lang === 'en' ? d.toFixed(1) : d.toFixed(1).replace('.', ',')) + '%';
    return el('span.mkt-delta.' + cls, txt);
  }

  function sparkline(vals) {
    if (!vals || vals.length < 2) return el('span');
    const mn = Math.min(...vals), mx = Math.max(...vals);
    const span = Math.max(1, mx - mn);
    const w = 132, h = 34, pad = 3;
    const pts = vals.map((v, i) => {
      const x = pad + (i / (vals.length - 1)) * (w - pad * 2);
      const y = h - pad - ((v - mn) / span) * (h - pad * 2);
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    const up = vals[vals.length - 1] >= vals[0];
    const col = up ? '#58e07a' : '#e05a65';
    return el('div.mkt-spark', {
      html: `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><polyline fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/></svg>`
    });
  }

  // ---------- Ficha Econômica Completa da Carta (Chances em Boosters + Valor + Histórico) ----------
  MUI.openCardIntel = function (cardId) {
    const c = G.CARDS[cardId];
    const q = G.Market.quote(cardId);
    if (!c || !q) return;
    const o = q.odds;
    const own = G.Prog.own(cardId);
    const lim = G.copyLimit(c);

    const packsList = o.packs.length
      ? el('div.mkt-odds-list', o.packs.slice(0, 8).map((pk) => {
        const p = G.Prog.packById(pk.packId);
        if (!p) return null;
        return el('div.mkt-odds-row',
          el('div.grow',
            el('b', G.L(p.name)),
            el('small.muted', ' · ' + G.fmtN(p.price) + ' ' + G.t('shards') + (p.lvl > 1 ? ' · Nv.' + p.lvl : ''))
          ),
          el('b.gold', fmtPct(pk.prob))
        );
      }))
      : el('p.muted', L('Não disponível diretamente em boosters padrão.', 'Not directly available in standard boosters.'));

    const body = el('div.mkt-intel',
      el('div.mkt-intel-top',
        el('div', { onclick: () => G.ui.zoom(cardId) }, G.ui.card(cardId, { w: 146 })),
        el('div.col.grow',
          el('div.row.wrap',
            el('i.rar.' + c.rarity),
            el('b', G.L(G.RARITY[c.rarity])),
            el('span.muted', '·'),
            el('small.muted', L(`Você tem ${own}/${lim}`, `You own ${own}/${lim}`))
          ),
          el('div.mkt-kpis',
            el('div.mkt-kpi', el('small.muted', L('Valor Justo', 'Fair Value')), el('b.gold', G.fmtN(q.price)), deltaBadge(q.deltaPct)),
            el('div.mkt-kpi', el('small.muted', L('Revenda Sugerida', 'Suggested Resale')), el('b', G.fmtN(q.resaleMin) + '–' + G.fmtN(q.resaleMax))),
            el('div.mkt-kpi', el('small.muted', L('Demanda', 'Demand')), el('b', q.demand + '/100')),
            el('div.mkt-kpi', el('small.muted', L('Estoque Global', 'Global Supply')), el('b', String(q.supply))),
            el('div.mkt-kpi', el('small.muted', L('Dificuldade Booster', 'Booster Difficulty')), el('b', o.difficulty + '/100'))
          ),
          el('div.row', { style: { alignItems: 'center', justifyContent: 'space-between', marginTop: '.2rem' } },
            el('small.muted', L('Tendência 7 dias', '7-day trend')),
            sparkline(q.history7d)
          )
        )
      ),
      el('h3', { style: { marginTop: '.7rem', fontSize: '1.15rem' } }, L('Chance real de aparecer em cada Booster', 'Real drop chance per Booster')),
      packsList,
      el('div.row.wrap', { style: { marginTop: '.8rem', justifyContent: 'flex-end' } },
        own > 0 ? el('button.btn.small.gilded', { onclick: () => { m.close(); MUI.openSellModal(cardId); } }, L('Anunciar para Venda', 'List for Sale')) : null,
        el('button.btn.small', { onclick: () => { m.close(); _salesSearch = G.L(c.name); G.App.go('market', 'sales'); } }, L('Buscar à Venda', 'Find for Sale')),
        el('button.btn.small', { onclick: () => { m.close(); _tradeSearchWant = G.L(c.name); G.App.go('market', 'trades'); } }, L('Buscar em Trocas', 'Find in Trades'))
      )
    );
    const m = G.ui.modal(body, { title: G.L(c.name) });
  };

  // ---------- Assistente Mestre Aldous (Desktop sidebar + Mobile banner/drawer) ----------
  function renderAdvisorCard(isDesktop) {
    const tips = G.Market.advisorTips();
    const tip = tips[_tipIdx % tips.length];
    const nextTip = () => { _tipIdx = (_tipIdx + 1) % tips.length; if (_redrawCur) _redrawCur(); };

    if (isDesktop) {
      return el('aside.aldous-side',
        el('div.aldous-head',
          el('img.aldous-img', { src: G.uiUrl('merchant'), alt: 'Mestre Aldous', draggable: 'false' }),
          el('div.aldous-id',
            el('span.aldous-role', L('Avaliador de Valcoroa', 'Valcrown Appraiser')),
            el('h3', 'Mestre Aldous')
          )
        ),
        el('div.aldous-bubble.k-' + tip.kind,
          el('b.aldous-ttl', tip.title),
          el('p', tip.text),
          el('div.row.wrap', { style: { marginTop: '.5rem', justifyContent: 'space-between' } },
            tip.cta ? el('button.btn.small.gilded', { onclick: tip.go }, tip.cta) : null,
            tips.length > 1 ? el('button.btn.small.ghost', { onclick: nextTip }, L(`Próxima dica (${(_tipIdx % tips.length) + 1}/${tips.length})`, `Next tip (${(_tipIdx % tips.length) + 1}/${tips.length})`)) : null
          )
        ),
        el('div.aldous-foot',
          el('small.muted', L('Dica do Mestre: nunca venda cartas de baixa chance em booster abaixo do piso de revenda.', 'Master’s tip: never sell low-odds booster pulls below the resale floor.'))
        )
      );
    }

    // Mobile compact banner (tap to open full drawer/modal with all tips!)
    return el('div.aldous-mob',
      el('img.aldous-av', { src: G.uiUrl('merchant'), alt: 'Mestre Aldous', onclick: () => MUI.openAdvisorModal() }),
      el('div.aldous-mbody', { onclick: () => MUI.openAdvisorModal() },
        el('div.row', { style: { gap: '.35rem' } },
          el('b.gold', 'Mestre Aldous'),
          el('small.muted', '· ' + L('Conselheiro', 'Advisor'))
        ),
        el('div.aldous-mtxt', tip.title)
      ),
      tip.cta ? el('button.btn.small.gilded', { onclick: tip.go }, tip.cta) : null,
      el('button.btn.small.ghost', { onclick: () => MUI.openAdvisorModal(), title: L('Ver todas as dicas', 'See all tips') }, L('Dicas', 'Tips') + ' (' + tips.length + ')')
    );
  }

  MUI.openAdvisorModal = function () {
    const tips = G.Market.advisorTips();
    let m;
    const content = el('div.col',
      el('div.row', { style: { alignItems: 'center', gap: '.8rem' } },
        el('img.aldous-av.lg', { src: G.uiUrl('merchant'), alt: 'Mestre Aldous' }),
        el('div.col', { style: { gap: '.15rem' } },
          el('h3', 'Mestre Aldous'),
          el('small.muted', L('Avaliador & Conselheiro de Inventário de Valcoroa', 'Valcrown Appraiser & Inventory Advisor'))
        )
      ),
      el('div.col', { style: { gap: '.6rem', marginTop: '.4rem' } },
        tips.map((tp) => el('div.aldous-bubble.k-' + tp.kind,
          el('b.aldous-ttl', tp.title),
          el('p', tp.text),
          tp.cta ? el('button.btn.small.gilded', { style: { marginTop: '.4rem' }, onclick: () => { m.close(); tp.go(); } }, tp.cta) : null
        ))
      )
    );
    m = G.ui.modal(content, { title: L('Conselhos de Mestre Aldous', 'Master Aldous’s Advice'), narrow: true });
  };

  // ---------- ABA 1: PAINEL DO MERCADO (DASHBOARD) ----------
  function renderDash() {
    const dash = G.Market.dashboard();
    const ex = G.Prog.excessFragSummary();
    const mk = G.Market.state();
    const activeSales = mk.myListings.filter((l) => l.status === 'active').length;
    const openBids = mk.myBids.filter((b) => b.status === 'waiting' || b.status === 'counter').length;
    // Valor estimado das cópias livres (fora dos decks)
    let spareVal = 0, spareCount = 0;
    Object.keys(G.Prog.d.collection || {}).forEach((id) => {
      const c = G.CARDS[id]; if (!c || c.kind === 'charge') return;
      const free = Math.max(0, G.Prog.own(id) - G.Prog.inDecksMax(id));
      if (free > 0) { const q = G.Market.quote(id); spareCount += free; spareVal += free * (q ? q.price : 0); }
    });

    // Barra de consulta rápida de qualquer carta
    const qInp = el('input', { placeholder: L('Consultar valor e chance em booster de uma carta (ex.: Timmy)...', 'Check fair value & booster odds of any card (e.g. Timmy)...') });
    const qRes = el('div.mkt-qres');
    qInp.addEventListener('input', () => {
      const s = qInp.value.trim().toLowerCase();
      if (s.length < 2) { qRes.replaceChildren(); return; }
      const hits = G.Prog.collectible().filter((id) => G.L(G.CARDS[id].name).toLowerCase().includes(s)).slice(0, 6);
      G.fill(qRes, ...hits.map((id) => {
        const c = G.CARDS[id]; const q = G.Market.quote(id); const bp = q.odds.bestPack;
        return el('button.mkt-qhit', { onclick: () => MUI.openCardIntel(id) },
          el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(c.art)})` } }),
          el('div.grow', el('b', G.L(c.name)), el('small.muted', G.L(G.RARITY[c.rarity]) + (bp ? ' · ' + fmtPct(bp.prob) + ' ' + L('no melhor selo', 'best pack') : ''))),
          el('b.gold', G.fmtN(q.price))
        );
      }));
    });

    const makeBoard = (title, sub, list, mode) => el('div.mkt-board',
      el('div.mkt-bhead', el('h3', title), el('small.muted', sub)),
      el('div.mkt-blist', list.slice(0, 8).map((q, idx) => {
        const c = G.CARDS[q.id];
        const bp = q.odds.bestPack;
        const bpName = bp ? G.L(G.Prog.packById(bp.packId).name) : '—';
        const metric = mode === 'wanted'
          ? el('span.mkt-pill.hot', L('Procura ', 'Demand ') + q.demand)
          : mode === 'supply'
            ? el('span.mkt-pill.sup', q.supply + ' ' + L('un.', 'avail.'))
            : el('span.mkt-pill.dif', bp ? fmtPct(bp.prob) : '—');
        return el('button.mkt-brow', { onclick: () => MUI.openCardIntel(q.id) },
          el('span.mkt-rank', String(idx + 1)),
          el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(c.art)})` } }),
          el('div.grow.mkt-binfo',
            el('div.row', { style: { gap: '.3rem' } }, el('i.rar.' + c.rarity), el('b', G.L(c.name))),
            el('small.muted', mode === 'expensive' ? (bpName + ' · ' + L('dif.', 'diff.') + ' ' + q.odds.difficulty) : (L('Você tem ', 'Own ') + G.Prog.own(q.id) + '/' + G.copyLimit(c)))
          ),
          metric,
          el('div.mkt-bprice', el('b.gold', G.fmtN(q.price)), deltaBadge(q.deltaPct))
        );
      }))
    );

    return el('div.col', { style: { gap: '.9rem' } },
      el('div.stats',
        el('div.stat', el('b', G.fmtN(spareVal)), el('span', L(`Patrimônio livre (${spareCount} cartas)`, `Spare equity (${spareCount} cards)`))),
        el('div.stat', el('b', G.fmtN(ex.totalEss)), el('span', L(`Fragmentos excedentes (${ex.totalFrags})`, `Excess fragments (${ex.totalFrags})`))),
        el('div.stat', el('b', String(activeSales)), el('span', L('Meus anúncios ativos', 'My active listings'))),
        el('div.stat', el('b', String(openBids)), el('span', L('Negociações abertas', 'Open negotiations')))
      ),
      el('div.mkt-lookup',
        el('div.field', qInp),
        qRes
      ),
      el('div.mkt-boards-grid',
        makeBoard(L('🔥 Mais Procuradas', '🔥 Most Wanted'), L('Maior demanda hoje no Mercado', 'Highest demand today'), dash.mostWanted, 'wanted'),
        makeBoard(L('💎 Mais Caras & Difíceis', '💎 Most Expensive & Scarce'), L('Valor baseado na chance real em boosters', 'Priced from real booster drop odds'), dash.mostExpensive, 'expensive'),
        makeBoard(L('📦 Em Maior Quantidade', '📦 Highest Supply'), L('Abundantes e fáceis de negociar', 'Abundant and easy to pick up'), dash.highestSupply, 'supply')
      )
    );
  }

  // ---------- Modal de Negociação de Compra (com histórico & resposta assíncrona) ----------
  MUI.openBuyNegotiate = function (listing, existingBid) {
    const c = G.CARDS[listing.cardId];
    const q = G.Market.quote(listing.cardId);
    const suggested = Math.max(15, Math.round((listing.askPrice * 0.90) / 5) * 5);
    const inp = el('input', { type: 'number', min: 15, step: 5, value: String(existingBid && existingBid.sellerOffer ? Math.round((existingBid.myPrice + existingBid.sellerOffer) / 2 / 5) * 5 : suggested) });
    const moodLabel = {
      flexible: L('Flexível', 'Flexible'),
      firm: L('Firme', 'Firm'),
      collector: L('Colecionador', 'Collector'),
      urgent: L('Com pressa', 'In a hurry')
    }[listing.mood] || '';

    const histEl = existingBid && existingBid.history && existingBid.history.length
      ? el('div.mkt-chat', existingBid.history.map((h) => el('div.mkt-msg.' + h.who, el('small.muted', h.who === 'you' ? L('Você', 'You') : listing.seller.name), el('div', h.text))))
      : el('div.mkt-chat', el('div.mkt-msg.seller', el('small.muted', listing.seller.name), el('div', L(`Estou pedindo ${G.fmtN(listing.askPrice)} Essência por ${G.L(c.name)}. Qual a sua proposta?`, `Asking ${G.fmtN(listing.askPrice)} Essence for ${G.L(c.name)}. What’s your offer?`))));

    let m;
    const body = el('div.col',
      el('div.row', { style: { alignItems: 'center', gap: '.7rem' } },
        el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(listing.seller.avatar)})`, borderRadius: '50%' } }),
        el('div.grow',
          el('b', listing.seller.name),
          el('div', el('small.muted', (listing.online ? '🟢 ' + L('Online agora (responde rápido)', 'Online now (fast reply)') : '🟡 ' + L('Em duelo / ausente (pode demorar um pouco)', 'In match / away (may take a moment)')) + ' · ' + moodLabel))
        ),
        el('div', { style: { textAlign: 'right' } },
          el('small.muted', L('Valor justo', 'Fair value')),
          el('div', el('b.gold', G.fmtN(q.price)))
        )
      ),
      histEl,
      existingBid && existingBid.status === 'waiting'
        ? el('p.muted', L('⏳ Aguardando resposta do vendedor... você receberá uma notificação assim que ele responder!', '⏳ Waiting for seller reply... you’ll get a notification as soon as they respond!'))
        : el('div.col',
          el('div.field', el('label', L('Sua proposta (Essência)', 'Your offer (Essence)')), inp),
          el('div.row.wrap', { style: { justifyContent: 'space-between' } },
            existingBid && existingBid.status === 'counter'
              ? el('button.btn.gilded', {
                onclick: () => {
                  const r = G.Market.acceptSellerCounter(existingBid.id);
                  if (!r.ok) { G.ui.toast(r.err); return; }
                  G.audio.play('coin'); G.ui.toast(L(`Você comprou ${G.L(c.name)}!`, `You bought ${G.L(c.name)}!`));
                  m.close(); if (_redrawCur) _redrawCur();
                }
              }, L(`Aceitar ${G.fmtN(existingBid.sellerOffer)}`, `Accept ${G.fmtN(existingBid.sellerOffer)}`))
              : el('button.btn.ghost', {
                onclick: () => {
                  const r = G.Market.buyNow(listing.id);
                  if (!r.ok) { G.ui.toast(r.err); return; }
                  G.audio.play('coin'); G.ui.toast(L(`Comprou ${G.L(c.name)} por ${G.fmtN(listing.askPrice)}!`, `Bought ${G.L(c.name)} for ${G.fmtN(listing.askPrice)}!`));
                  m.close(); if (_redrawCur) _redrawCur();
                }
              }, L(`Comprar direto (${G.fmtN(listing.askPrice)})`, `Buy now (${G.fmtN(listing.askPrice)})`)),
            el('button.btn.primary', {
              onclick: () => {
                const v = Number(inp.value);
                const r = G.Market.sendBuyOffer(listing.id, v);
                if (!r.ok) { G.ui.toast(r.err); return; }
                G.audio.play('ui');
                G.ui.toast(r.online ? L('Proposta enviada! O vendedor está online e responderá em breve.', 'Offer sent! Seller is online and will reply soon.') : L('Proposta enviada! Você será notificado quando o vendedor responder.', 'Offer sent! You’ll be notified when the seller replies.'), null, 3400);
                m.close(); if (_redrawCur) _redrawCur();
              }
            }, L('Enviar Oferta', 'Send Offer'))
          )
        )
    );
    m = G.ui.modal(body, { title: L('Negociar: ', 'Negotiate: ') + G.L(c.name), narrow: true });
  };

  // ---------- ABA 2: COMPRAR DE JOGADORES (VENDAS + NEGOCIAÇÕES EM ANDAMENTO) ----------
  function renderSales() {
    const mk = G.Market.state();
    const openBids = (mk.myBids || []).filter((b) => b.status === 'waiting' || b.status === 'counter');

    const bidsBox = openBids.length ? el('div.mkt-box',
      el('h3', L('Suas negociações em andamento', 'Your active negotiations')),
      el('div.col', { style: { gap: '.45rem' } }, openBids.map((b) => {
        const c = G.CARDS[b.cardId];
        const l = mk.listings.find((x) => x.id === b.listingId) || { id: b.listingId, cardId: b.cardId, seller: b.seller, askPrice: b.askPrice, mood: b.mood, online: true };
        const stTxt = b.status === 'waiting'
          ? L('⏳ Aguardando resposta...', '⏳ Waiting for reply...')
          : L(`💬 Contraproposta: ${G.fmtN(b.sellerOffer)} Essência!`, `💬 Counter-offer: ${G.fmtN(b.sellerOffer)} Essence!`);
        return el('div.mkt-neg-row',
          el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(c.art)})` }, onclick: () => MUI.openCardIntel(b.cardId) }),
          el('div.grow',
            el('b', G.L(c.name)),
            el('div', el('small.muted', b.seller.name + ' · ' + stTxt))
          ),
          b.status === 'counter'
            ? el('button.btn.small.gilded', { onclick: () => MUI.openBuyNegotiate(l, b) }, L('Responder', 'Reply'))
            : el('button.btn.small.ghost', { onclick: () => MUI.openBuyNegotiate(l, b) }, L('Ver', 'View'))
        );
      }))
    ) : null;

    // Filtros
    const sInp = el('input', { value: _salesSearch, placeholder: L('Buscar carta à venda (ex.: Timmy, Krampus)...', 'Search card for sale (e.g. Timmy, Krampus)...') });
    sInp.addEventListener('input', () => { _salesSearch = sInp.value; drawList(); });

    const rars = [['all', G.t('all')], ['L', G.L(G.RARITY.L)], ['E', G.L(G.RARITY.E)], ['R', G.L(G.RARITY.R)], ['U', G.L(G.RARITY.U)], ['C', G.L(G.RARITY.C)]];
    const filterBar = el('div.col', { style: { gap: '.45rem' } },
      el('div.row.wrap',
        el('div.field.grow', sInp),
        el('button.chip' + (_salesOnlyMiss ? '.on' : ''), { onclick: () => { _salesOnlyMiss = !_salesOnlyMiss; if (_redrawCur) _redrawCur(); } }, L('Só que me faltam', 'Missing only')),
        el('button.btn.small', { onclick: () => { G.Market.refreshBoard(true); G.ui.toast(L('Vitrine atualizada!', 'Listings refreshed!')); if (_redrawCur) _redrawCur(); } }, '↻ ' + L('Atualizar', 'Refresh'))
      ),
      el('div.row.wrap', { style: { justifyContent: 'space-between' } },
        el('div.row.wrap', { style: { gap: '.3rem' } }, rars.map(([k, lb]) => el('button.chip' + (_salesRar === k ? '.on' : ''), { onclick: () => { _salesRar = k; if (_redrawCur) _redrawCur(); } }, lb))),
        el('div.row', { style: { gap: '.3rem' } }, [
          ['hot', L('Destaque', 'Featured')], ['deal', L('Desconto', 'Best Deal')], ['asc', L('Menor preço', 'Lowest')], ['desc', L('Maior preço', 'Highest')]
        ].map(([k, lb]) => el('button.chip' + (_salesSort === k ? '.on' : ''), { onclick: () => { _salesSort = k; if (_redrawCur) _redrawCur(); } }, lb)))
      )
    );

    const grid = el('div.mkt-lgrid');
    const drawList = () => {
      const qStr = _salesSearch.trim().toLowerCase();
      let items = mk.listings.filter((l) => !l.sold).filter((l) => {
        const c = G.CARDS[l.cardId]; if (!c) return false;
        if (_salesRar !== 'all' && c.rarity !== _salesRar) return false;
        if (_salesOnlyMiss && G.Prog.own(l.cardId) > 0) return false;
        if (qStr && !G.L(c.name).toLowerCase().includes(qStr)) return false;
        return true;
      });
      items.sort((a, b) => {
        if (_salesSort === 'asc') return a.askPrice - b.askPrice;
        if (_salesSort === 'desc') return b.askPrice - a.askPrice;
        if (_salesSort === 'deal') return (a.askPrice / G.Market.quote(a.cardId).price) - (b.askPrice / G.Market.quote(b.cardId).price);
        return ('LERUC'.indexOf(G.CARDS[a.cardId].rarity)) - ('LERUC'.indexOf(G.CARDS[b.cardId].rarity));
      });
      if (!items.length) { G.fill(grid, el('p.muted', L('Nenhuma carta encontrada com esses filtros.', 'No listings match your filters.'))); return; }
      G.fill(grid, ...items.map((l) => {
        const c = G.CARDS[l.cardId];
        const q = G.Market.quote(l.cardId);
        const own = G.Prog.own(l.cardId);
        const full = own >= G.copyLimit(c);
        const diffPct = Math.round(((l.askPrice - q.price) / Math.max(1, q.price)) * 100);
        const tag = diffPct <= -5 ? el('span.mkt-deal.good', diffPct + '%') : diffPct >= 14 ? el('span.mkt-deal.hi', '+' + diffPct + '%') : el('span.mkt-deal.fair', L('Justo', 'Fair'));
        const existingBid = (mk.myBids || []).find((b) => b.listingId === l.id && (b.status === 'waiting' || b.status === 'counter'));
        return el('div.mkt-lcard',
          el('div.mkt-ltop',
            el('div.thumb.lg', { style: { backgroundImage: `url(${G.artUrl(c.art)})` }, onclick: () => MUI.openCardIntel(l.cardId) }),
            el('div.col.grow', { style: { gap: '.15rem', minWidth: 0 } },
              el('div.row', { style: { gap: '.3rem' } }, el('i.rar.' + c.rarity), el('b.mkt-cname', { onclick: () => MUI.openCardIntel(l.cardId) }, G.L(c.name))),
              el('small.muted', (l.online ? '🟢 ' : '🟡 ') + l.seller.name + ' · ' + L('Você tem ', 'Own ') + own + '/' + G.copyLimit(c)),
              el('div.row', { style: { gap: '.4rem', marginTop: '.2rem' } },
                el('b.gold.mkt-pbig', G.fmtN(l.askPrice)),
                tag,
                el('small.muted', '(' + L('ref. ', 'fair ') + G.fmtN(q.price) + ')')
              )
            )
          ),
          el('div.row', { style: { gap: '.4rem', marginTop: '.5rem' } },
            el('button.btn.small.gilded.grow', {
              disabled: full || G.Prog.d.shards < l.askPrice,
              onclick: () => {
                const r = G.Market.buyNow(l.id);
                if (!r.ok) { G.ui.toast(r.err); return; }
                G.audio.play('coin'); G.ui.toast(L(`Comprou ${G.L(c.name)}!`, `Bought ${G.L(c.name)}!`));
                if (_redrawCur) _redrawCur();
              }
            }, full ? L('Estoque cheio', 'Max copies') : L('Comprar', 'Buy')),
            el('button.btn.small.grow', {
              disabled: full,
              onclick: () => MUI.openBuyNegotiate(l, existingBid)
            }, existingBid ? (existingBid.status === 'counter' ? L('Ver Contraproposta', 'View Counter') : L('Aguardando...', 'Pending...')) : L('Negociar', 'Negotiate'))
          )
        );
      }));
    };
    drawList();

    return el('div.col', { style: { gap: '.8rem' } }, bidsBox, filterBar, grid);
  }

  // ---------- Modal para Anunciar Carta do Jogador ----------
  MUI.openSellModal = function (preCardId) {
    const owned = G.Prog.collectible().filter((id) => G.Prog.own(id) > 0);
    if (!owned.length) { G.ui.toast(L('Você não tem cartas negociáveis na coleção.', 'No tradable cards in collection.')); return; }
    let selId = (preCardId && G.Prog.own(preCardId) > 0) ? preCardId : owned[0];
    let m;
    const box = el('div.col');
    const draw = () => {
      const c = G.CARDS[selId];
      const q = G.Market.quote(selId);
      const inDeck = G.Prog.inDecksMax(selId);
      const own = G.Prog.own(selId);
      const sel = el('select', owned.map((id) => {
        const cc = G.CARDS[id]; const qq = G.Market.quote(id);
        return el('option', { value: id, selected: id === selId }, `${G.L(cc.name)} (${G.L(G.RARITY[cc.rarity])}) · ×${G.Prog.own(id)} · ~${G.fmtN(qq.price)}`);
      }));
      sel.addEventListener('change', () => { selId = sel.value; draw(); });

      const pInp = el('input', { type: 'number', min: 15, step: 5, value: String(q.price) });
      const hint = el('div.mkt-sellhint');
      const updHint = () => {
        const p = Math.max(15, Number(pInp.value) || q.price);
        const net = Math.max(1, Math.round(p * (1 - G.Market.FEE)));
        const r = p / Math.max(1, q.price);
        const spd = r <= 0.92 ? L('⚡ Venda muito rápida', '⚡ Very fast sale')
          : r <= 1.08 ? L('🟢 Preço justo (alta chance de venda/ofertas)', '🟢 Fair price (high chance of sale/offers)')
            : r <= 1.25 ? L('🟡 Acima da média (pode demorar mais)', '🟡 Above average (may take longer)')
              : L('🔴 Muito caro (poucos compradores interessados)', '🔴 Overpriced (few interested buyers)');
        G.fill(hint,
          el('div', spd),
          el('small.muted', L(`Você recebe ${G.fmtN(net)} Essência líquida (taxa de 5%). Faixa sugerida: ${G.fmtN(q.resaleMin)}–${G.fmtN(q.resaleMax)}.`, `You receive ${G.fmtN(net)} net Essence (5% fee). Suggested range: ${G.fmtN(q.resaleMin)}–${G.fmtN(q.resaleMax)}.`))
        );
      };
      pInp.addEventListener('input', updHint);
      updHint();

      G.fill(box,
        el('div.field', el('label', L('Escolha a carta para anunciar', 'Choose card to list')), sel),
        inDeck >= own ? el('div.tip.bad', L(`Atenção: esta carta está sendo usada em um deck seu (${inDeck} cópia(s)). Anunciar deixará o deck incompleto até você cancelar ou repor.`, `Warning: this card is used in one of your decks (${inDeck} copy/ies). Listing will make it incomplete.`)) : null,
        el('div.field', el('label', L('Preço pedido (Essência)', 'Asking price (Essence)')), pInp),
        hint,
        el('div.row', { style: { justifyContent: 'flex-end', marginTop: '.4rem' } },
          el('button.btn.primary', {
            onclick: () => {
              const r = G.Market.listCardForSale(selId, Number(pInp.value));
              if (!r.ok) { G.ui.toast(r.err); return; }
              G.audio.play('card'); G.ui.toast(L(`${G.L(c.name)} anunciada! Você será notificado quando chegarem ofertas.`, `${G.L(c.name)} listed! You’ll be notified when buyers respond.`));
              m.close(); if (_redrawCur) _redrawCur();
            }
          }, L('Publicar Anúncio', 'Publish Listing'))
        )
      );
    };
    draw();
    m = G.ui.modal(box, { title: L('Anunciar Carta no Mercado', 'List Card on Market'), narrow: true });
  };

  // ---------- ABA 3: MINHAS VENDAS (ANÚNCIOS DO JOGADOR + OFERTAS DE COMPRADORES IA) ----------
  function renderMine() {
    const mk = G.Market.state();
    const active = mk.myListings.filter((l) => l.status === 'active');
    const sold = mk.myListings.filter((l) => l.status === 'sold').slice(0, 10);

    const openCounterModal = (l, off) => {
      let m;
      const mid = Math.round(((l.price + off.price) / 2) / 5) * 5;
      const inp = el('input', { type: 'number', min: 15, step: 5, value: String(mid) });
      const body = el('div.col',
        el('p', L(`${off.buyer.name} ofereceu ${G.fmtN(off.price)} Essência por ${G.L(G.CARDS[l.cardId].name)} (seu anúncio: ${G.fmtN(l.price)}).`, `${off.buyer.name} offered ${G.fmtN(off.price)} Essence for ${G.L(G.CARDS[l.cardId].name)} (your ask: ${G.fmtN(l.price)}).`)),
        el('div.field', el('label', L('Sua contraproposta (Essência)', 'Your counter-offer (Essence)')), inp),
        el('button.btn.primary', {
          onclick: () => {
            const r = G.Market.respondBuyerOffer(l.id, off.id, 'counter', Number(inp.value));
            if (!r.ok) { G.ui.toast(r.err); return; }
            G.ui.toast(L('Contraproposta enviada! Aguardando resposta do comprador...', 'Counter sent! Waiting for buyer reply...'));
            m.close(); if (_redrawCur) _redrawCur();
          }
        }, L('Enviar Contraproposta', 'Send Counter'))
      );
      m = G.ui.modal(body, { title: L('Contra-negociar', 'Counter-offer'), narrow: true });
    };

    return el('div.col', { style: { gap: '.8rem' } },
      el('div.row.wrap', { style: { justifyContent: 'space-between' } },
        el('p.muted.grow', L('Anuncie suas cartas sobressalentes. Compradores da comunidade avaliarão seus preços e podem comprar direto ou negociar!', 'List spare cards. Community buyers will evaluate your prices and either buy directly or negotiate!')),
        el('button.btn.primary', { onclick: () => MUI.openSellModal() }, '+ ' + L('Anunciar Carta', 'List Card'))
      ),
      active.length
        ? el('div.col', { style: { gap: '.6rem' } }, active.map((l) => {
          const c = G.CARDS[l.cardId]; const q = G.Market.quote(l.cardId);
          const offers = (l.offers || []).filter((o) => o.status === 'pending' || o.status === 'waiting_buyer');
          return el('div.mkt-box',
            el('div.row.wrap',
              el('div.thumb.lg', { style: { backgroundImage: `url(${G.artUrl(c.art)})` }, onclick: () => MUI.openCardIntel(l.cardId) }),
              el('div.grow',
                el('b', G.L(c.name)),
                el('div', el('small.muted', L(`Anunciado por `, `Listed at `) + G.fmtN(l.price) + ' · ' + L('Valor justo hoje: ', 'Fair today: ') + G.fmtN(q.price)))
              ),
              el('button.btn.small', {
                onclick: () => {
                  const np = prompt(L('Novo preço em Essência:', 'New price in Essence:'), String(q.price));
                  if (np && Number(np) >= 15) { G.Market.updateMyListingPrice(l.id, Number(np)); G.ui.toast(L('Preço atualizado!', 'Price updated!')); if (_redrawCur) _redrawCur(); }
                }
              }, L('Editar preço', 'Edit price')),
              el('button.btn.small.ghost', {
                onclick: () => { G.Market.cancelMyListing(l.id); G.ui.toast(L('Anúncio cancelado. Carta devolvida à coleção.', 'Listing cancelled. Card returned.')); if (_redrawCur) _redrawCur(); }
              }, L('Cancelar', 'Cancel'))
            ),
            offers.length ? el('div.col', { style: { marginTop: '.55rem', gap: '.45rem' } }, offers.map((off) => el('div.mkt-offer-row',
              el('div.grow',
                el('b', off.buyer.name + ' · ' + G.fmtN(off.price) + ' ' + G.t('shards')),
                el('small.muted', off.status === 'waiting_buyer'
                  ? L(`⏳ Aguardando comprador responder sua contraproposta de ${G.fmtN(off.yourCounter)}...`, `⏳ Waiting for buyer to reply to ${G.fmtN(off.yourCounter)}...`)
                  : (off.history[0] ? off.history[0].text : ''))
              ),
              off.status === 'pending' ? el('div.row', { style: { gap: '.3rem' } },
                el('button.btn.small.gilded', {
                  onclick: () => {
                    const r = G.Market.respondBuyerOffer(l.id, off.id, 'accept');
                    if (r.ok) { G.audio.play('coin'); G.ui.toast(L(`Vendida! +${G.fmtN(r.net)} Essência.`, `Sold! +${G.fmtN(r.net)} Essence.`)); if (_redrawCur) _redrawCur(); }
                  }
                }, L('Aceitar', 'Accept')),
                el('button.btn.small', { onclick: () => openCounterModal(l, off) }, L('Contra', 'Counter')),
                el('button.btn.small.ghost', { onclick: () => { G.Market.respondBuyerOffer(l.id, off.id, 'reject'); if (_redrawCur) _redrawCur(); } }, '✕')
              ) : null
            ))) : el('small.muted', { style: { marginTop: '.4rem', display: 'block' } }, L('⏳ Aguardando interessados... você será notificado quando houver oferta ou venda.', '⏳ Waiting for buyers... you’ll be notified on offer or sale.'))
          );
        }))
        : el('div.mkt-empty', el('p.muted', L('Você não tem anúncios ativos no momento.', 'You have no active listings right now.'))),
      sold.length ? el('div.mkt-box',
        el('h3', L('Vendas concluídas recentes', 'Recent completed sales')),
        sold.map((l) => el('div.li',
          el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(G.CARDS[l.cardId].art)})` } }),
          el('div.grow', el('b', G.L(G.CARDS[l.cardId].name)), el('small.muted', ' · ' + L('comprada por ', 'bought by ') + (l.soldTo || '—'))),
          el('b.gold', '+' + G.fmtN(l.soldNet || l.soldPrice))
        ))
      ) : null
    );
  }

  // ---------- Mesa de Troca Personalizada ao Vivo ----------
  MUI.openLiveTradeTable = function (baseTrade) {
    const owned = G.Prog.collectible().filter((id) => G.Prog.own(id) > 0);
    if (!owned.length) { G.ui.toast(L('Você precisa de cartas na coleção para trocar.', 'You need cards in your collection to trade.')); return; }
    const allIds = G.Prog.collectible();
    let offerId = baseTrade && G.Prog.own(baseTrade.wantCards[0]) > 0 ? baseTrade.wantCards[0] : owned[0];
    let wantId = baseTrade ? baseTrade.offerCards[0] : (allIds.find((id) => id !== offerId && G.Prog.own(id) === 0) || allIds[0]);
    let offerEss = baseTrade ? (baseTrade.wantEss || 0) : 0;
    let wantEss = baseTrade ? (baseTrade.offerEss || 0) : 0;
    const trader = baseTrade ? baseTrade.trader : { name: G.Prog.fakes[Math.floor(Math.random() * G.Prog.fakes.length)].name, avatar: 'h2_09', mood: 'flexible' };
    let statusMsg = L('Monte a proposta e clique em "Enviar para Avaliação" para simular a interação ao vivo!', 'Build your offer and tap "Send to Evaluate" to simulate live trading!');
    let accepted = false;
    let thinking = false;
    let m;

    const wrap = el('div.col');
    const draw = () => {
      const vGive = G.Market.quote(offerId).price + offerEss;
      const vGet = G.Market.quote(wantId).price + wantEss;
      const balPct = G.clamp(Math.round((vGive / Math.max(1, vGive + vGet)) * 100), 10, 90);

      const selOffer = el('select', owned.map((id) => el('option', { value: id, selected: id === offerId }, `${G.L(G.CARDS[id].name)} (${G.fmtN(G.Market.quote(id).price)})`)));
      selOffer.addEventListener('change', () => { offerId = selOffer.value; accepted = false; draw(); });
      const selWant = el('select', allIds.map((id) => el('option', { value: id, selected: id === wantId }, `${G.L(G.CARDS[id].name)} (${G.fmtN(G.Market.quote(id).price)})`)));
      selWant.addEventListener('change', () => { wantId = selWant.value; accepted = false; draw(); });

      const inpOfferEss = el('input', { type: 'number', min: 0, step: 5, value: String(offerEss) });
      inpOfferEss.addEventListener('change', () => { offerEss = Math.max(0, Number(inpOfferEss.value) || 0); accepted = false; draw(); });
      const inpWantEss = el('input', { type: 'number', min: 0, step: 5, value: String(wantEss) });
      inpWantEss.addEventListener('change', () => { wantEss = Math.max(0, Number(inpWantEss.value) || 0); accepted = false; draw(); });

      G.fill(wrap,
        el('div.row', { style: { gap: '.6rem', alignItems: 'center' } },
          el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(trader.avatar)})`, borderRadius: '50%' } }),
          el('div.grow', el('b', trader.name), el('div', el('small.muted', '🟢 ' + L('Na mesa de troca ao vivo', 'In live trade room'))))
        ),
        el('div.mkt-trade-cols',
          el('div.mkt-tside',
            el('h4', L('Você oferece', 'You offer')),
            el('div.field', selOffer),
            el('div.field', el('label', L('+ Volta em Essência (você dá)', '+ Essence boot (you give)')), inpOfferEss),
            el('small.gold', L('Total: ', 'Total: ') + G.fmtN(vGive) + ' ' + G.t('shards'))
          ),
          el('div.mkt-tside',
            el('h4', L('Você recebe', 'You receive')),
            el('div.field', selWant),
            el('div.field', el('label', L('+ Volta em Essência (você pede)', '+ Essence boot (you ask)')), inpWantEss),
            el('small.gold', L('Total: ', 'Total: ') + G.fmtN(vGet) + ' ' + G.t('shards'))
          )
        ),
        el('div.col', { style: { gap: '.25rem' } },
          el('div.row', { style: { justifyContent: 'space-between' } }, el('small.muted', L('Equilíbrio da troca', 'Trade balance')), el('small.muted', `${balPct}% / ${100 - balPct}%`)),
          el('div.bar', el('i', { style: { width: balPct + '%' } }))
        ),
        el('div.mkt-chat', el('div.mkt-msg.seller', el('small.muted', trader.name), el('div', thinking ? L('✍️ Analisando sua oferta...', '✍️ Reviewing your offer...') : statusMsg))),
        el('div.row.wrap', { style: { justifyContent: 'flex-end', gap: '.5rem' } },
          !accepted
            ? el('button.btn.primary', {
              disabled: thinking || offerId === wantId,
              onclick: () => {
                thinking = true; draw();
                setTimeout(() => {
                  thinking = false;
                  const ev = G.Market.evaluateLiveTrade([offerId], offerEss, [wantId], wantEss, { mood: baseTrade ? baseTrade.mood : 'flexible' });
                  statusMsg = ev.msg;
                  if (ev.decision === 'accept') { accepted = true; G.audio.play('rare'); }
                  else if (ev.decision === 'counter') { offerEss = ev.counterOfferEss; G.audio.play('ui'); }
                  draw();
                }, 1400 + Math.floor(Math.random() * 1400));
              }
            }, L('Enviar para Avaliação', 'Send to Evaluate'))
            : el('button.btn.gilded', {
              onclick: () => {
                const r = G.Market.commitLiveTrade([offerId], offerEss, [wantId], wantEss, trader.name);
                if (!r.ok) { G.ui.toast(r.err); return; }
                if (baseTrade) baseTrade.done = true;
                G.audio.play('coin'); G.ui.toast(L('Troca concluída com sucesso!', 'Trade completed!'));
                m.close(); if (_redrawCur) _redrawCur();
              }
            }, L('Confirmar Troca Agora!', 'Confirm Trade Now!'))
        )
      );
    };
    draw();
    m = G.ui.modal(wrap, { title: L('Mesa de Troca ao Vivo', 'Live Trade Table') });
  };

  // ---------- Modal para Publicar Pedido de Troca do Jogador ----------
  MUI.openPostTradeModal = function () {
    const owned = G.Prog.collectible().filter((id) => G.Prog.own(id) > 0);
    if (!owned.length) { G.ui.toast(L('Sem cartas disponíveis para oferecer.', 'No cards available to offer.')); return; }
    const allIds = G.Prog.collectible();
    let offerId = owned[0];
    let wantId = allIds.find((id) => id !== offerId && G.Prog.own(id) === 0) || allIds[1];
    let offerEss = 0, wantEss = 0;
    let m;
    const box = el('div.col');
    const draw = () => {
      const selO = el('select', owned.map((id) => el('option', { value: id, selected: id === offerId }, `${G.L(G.CARDS[id].name)} (~${G.fmtN(G.Market.quote(id).price)})`)));
      selO.addEventListener('change', () => { offerId = selO.value; draw(); });
      const selW = el('select', allIds.map((id) => el('option', { value: id, selected: id === wantId }, `${G.L(G.CARDS[id].name)} (~${G.fmtN(G.Market.quote(id).price)})`)));
      selW.addEventListener('change', () => { wantId = selW.value; draw(); });
      const iOE = el('input', { type: 'number', min: 0, step: 5, value: String(offerEss) });
      iOE.addEventListener('input', () => { offerEss = Math.max(0, Number(iOE.value) || 0); });
      const iWE = el('input', { type: 'number', min: 0, step: 5, value: String(wantEss) });
      iWE.addEventListener('input', () => { wantEss = Math.max(0, Number(iWE.value) || 0); });
      G.fill(box,
        el('div.field', el('label', L('Carta que você oferece', 'Card you offer')), selO),
        el('div.field', el('label', L('Volta em Essência que você dá (opcional)', 'Essence boot you give (optional)')), iOE),
        el('div.field', el('label', L('Carta que você procura', 'Card you want')), selW),
        el('div.field', el('label', L('Volta em Essência que você pede (opcional)', 'Essence boot you ask (optional)')), iWE),
        el('button.btn.primary', {
          onclick: () => {
            const r = G.Market.postMyTrade(offerId, offerEss, wantId, wantEss);
            if (!r.ok) { G.ui.toast(r.err); return; }
            G.audio.play('card'); G.ui.toast(L('Pedido de troca publicado! Você será notificado quando chegar proposta.', 'Trade request posted! You’ll be notified on proposals.'));
            m.close(); if (_redrawCur) _redrawCur();
          }
        }, L('Publicar Pedido de Troca', 'Post Trade Request'))
      );
    };
    draw();
    m = G.ui.modal(box, { title: L('Publicar Pedido de Troca', 'Post Trade Request'), narrow: true });
  };

  // ---------- ABA 4: TROCAS (BUSCAR QUEM OFERECE / QUEM PROCURA + TROCA AO VIVO + MEUS PEDIDOS) ----------
  function renderTrades() {
    const mk = G.Market.state();
    const myActive = (mk.myTrades || []).filter((t) => t.status === 'active');

    const myBox = myActive.length ? el('div.mkt-box',
      el('h3', L('Seus pedidos de troca publicados', 'Your posted trade requests')),
      myActive.map((tr) => {
        const oc = G.CARDS[tr.offerCards[0]], wc = G.CARDS[tr.wantCards[0]];
        const props = (tr.proposals || []).filter((p) => p.status === 'pending');
        return el('div.col', { style: { gap: '.4rem', padding: '.4rem 0', borderBottom: '1px solid rgba(201,162,78,.15)' } },
          el('div.row.wrap',
            el('div.grow', el('b', G.L(oc.name) + (tr.offerEss ? ` +${G.fmtN(tr.offerEss)}` : '') + '  ⇄  ' + G.L(wc.name) + (tr.wantEss ? ` +${G.fmtN(tr.wantEss)}` : ''))),
            el('button.btn.small.ghost', { onclick: () => { G.Market.cancelMyTrade(tr.id); G.ui.toast(L('Pedido cancelado.', 'Request cancelled.')); if (_redrawCur) _redrawCur(); } }, L('Cancelar', 'Cancel'))
          ),
          props.length ? props.map((pr) => el('div.mkt-offer-row',
            el('div.grow', el('b', pr.trader.name), el('small.muted', ' · ' + pr.msg)),
            el('button.btn.small.gilded', {
              onclick: () => {
                const r = G.Market.acceptTradeProposal(tr.id, pr.id);
                if (!r.ok) { G.ui.toast(r.err); return; }
                G.audio.play('coin'); G.ui.toast(L('Troca concluída!', 'Trade completed!'));
                if (_redrawCur) _redrawCur();
              }
            }, L('Aceitar Troca', 'Accept Trade'))
          )) : el('small.muted', L('⏳ Aguardando propostas de outros Invocadores...', '⏳ Waiting for proposals from other Summoners...'))
        );
      })
    ) : null;

    const iWant = el('input', { value: _tradeSearchWant, placeholder: L('Quero conseguir (ex.: Timmy)...', 'Looking to get (e.g. Timmy)...') });
    const iOffer = el('input', { value: _tradeSearchOffer, placeholder: L('Quem está buscando (minha carta)...', 'Who is seeking (my card)...') });
    iWant.addEventListener('input', () => { _tradeSearchWant = iWant.value; drawTrades(); });
    iOffer.addEventListener('input', () => { _tradeSearchOffer = iOffer.value; drawTrades(); });

    const listEl = el('div.mkt-lgrid');
    const drawTrades = () => {
      const sw = _tradeSearchWant.trim().toLowerCase();
      const so = _tradeSearchOffer.trim().toLowerCase();
      const open = (mk.trades || []).filter((tr) => !tr.done).filter((tr) => {
        if (sw && !tr.offerCards.some((id) => G.L(G.CARDS[id].name).toLowerCase().includes(sw))) return false;
        if (so && !tr.wantCards.some((id) => G.L(G.CARDS[id].name).toLowerCase().includes(so))) return false;
        return true;
      });
      if (!open.length) {
        G.fill(listEl, el('div.mkt-empty', el('p.muted', L('Nenhuma troca pronta com esse filtro. Use a Mesa de Troca ao Vivo ou publique seu próprio pedido!', 'No open trades match. Use the Live Trade Table or post your own request!'))));
        return;
      }
      G.fill(listEl, ...open.map((tr) => {
        const oc = G.CARDS[tr.offerCards[0]];
        const wc = G.CARDS[tr.wantCards[0]];
        const haveWant = G.Prog.own(wc.id) > 0;
        return el('div.mkt-lcard',
          el('div.row', { style: { justifyContent: 'space-between', marginBottom: '.35rem' } },
            el('small.muted', (tr.online ? '🟢 ' : '🟡 ') + tr.trader.name),
            haveWant ? el('span.mkt-deal.good', L('Você tem o que ele busca!', 'You have what they want!')) : null
          ),
          el('div.mkt-trpair',
            el('div.mkt-tritem', { onclick: () => MUI.openCardIntel(oc.id) },
              el('small.muted', L('Oferece', 'Offers')),
              el('div.row', el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(oc.art)})` } }), el('b', G.L(oc.name))),
              tr.offerEss ? el('small.gold', '+' + G.fmtN(tr.offerEss) + ' ' + G.t('shards')) : null
            ),
            el('span.mkt-swap-ic', { html: G.ICON.swap }),
            el('div.mkt-tritem', { onclick: () => MUI.openCardIntel(wc.id) },
              el('small.muted', L('Procura', 'Seeks')),
              el('div.row', el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(wc.art)})` } }), el('b', G.L(wc.name))),
              tr.wantEss ? el('small.gold', '+' + G.fmtN(tr.wantEss) + ' ' + G.t('shards')) : null
            )
          ),
          el('div.row', { style: { gap: '.4rem', marginTop: '.55rem' } },
            el('button.btn.small.gilded.grow', {
              disabled: !haveWant || G.Prog.d.shards < (tr.wantEss || 0),
              onclick: () => {
                const r = G.Market.executeOpenTrade(tr.id);
                if (!r.ok) { G.ui.toast(r.err); return; }
                G.audio.play('coin'); G.ui.toast(L(`Troca fechada com ${tr.trader.name}!`, `Trade completed with ${tr.trader.name}!`));
                if (_redrawCur) _redrawCur();
              }
            }, L('Trocar Agora', 'Trade Now')),
            el('button.btn.small.grow', { onclick: () => MUI.openLiveTradeTable(tr) }, L('Negociar ao Vivo', 'Live Counter'))
          )
        );
      }));
    };
    drawTrades();

    return el('div.col', { style: { gap: '.8rem' } },
      el('div.row.wrap', { style: { gap: '.45rem' } },
        el('button.btn.primary', { onclick: () => MUI.openLiveTradeTable(null) }, '⇄ ' + L('Mesa de Troca ao Vivo', 'Live Trade Table')),
        el('button.btn', { onclick: () => MUI.openPostTradeModal() }, '+ ' + L('Publicar Pedido de Troca', 'Post Trade Request'))
      ),
      myBox,
      el('div.row.wrap', { style: { gap: '.45rem' } },
        el('div.field.grow', iWant),
        el('div.field.grow', iOffer)
      ),
      listEl
    );
  }

  // ---------- ABA 5: LIMPAR COLEÇÃO (CONVERTER FRAGMENTOS EXCEDENTES EM ESSÊNCIA) ----------
  function renderClean() {
    const sum = G.Prog.excessFragSummary();
    return el('div.col', { style: { gap: '.8rem' } },
      el('div.mkt-clean-hero',
        el('div.col.grow', { style: { gap: '.2rem' } },
          el('h3', L('Conversão de Fragmentos Excedentes', 'Excess Fragment Conversion')),
          el('p.muted', L('Fragmentos de cartas que já atingiram o limite de estoque (ou sobram além do necessário para completar) podem ser convertidos em Essência pura!', 'Fragments from maxed cards (or above what you need to finish a playset) can be converted into pure Essence!')),
          el('small.muted', L('Taxas: Comum 1 · Incomum 2 · Rara 4 · Épica 8 · Lendária 15 Essência por fragmento.', 'Rates: Common 1 · Uncommon 2 · Rare 4 · Epic 8 · Legendary 15 Essence per fragment.'))
        ),
        el('div.col', { style: { alignItems: 'flex-end', gap: '.4rem' } },
          el('b.gold', { style: { fontSize: '1.5rem' } }, '+' + G.fmtN(sum.totalEss) + ' ' + G.t('shards')),
          el('button.btn.gilded', {
            disabled: !sum.totalFrags,
            onclick: () => {
              const r = G.Prog.convertAllExcessFrags();
              if (!r) return;
              G.audio.play('coin');
              G.ui.toast(L(`Convertidos ${G.fmtN(r.frags)} fragmentos de ${r.cards} carta(s) em +${G.fmtN(r.ess)} Essência!`, `Converted ${G.fmtN(r.frags)} fragments across ${r.cards} card(s) into +${G.fmtN(r.ess)} Essence!`));
              if (G.Notif) G.Notif.refreshBadges();
              if (_redrawCur) _redrawCur();
            }
          }, L(`Converter Todos (${sum.totalFrags})`, `Convert All (${sum.totalFrags})`))
        )
      ),
      sum.items.length
        ? el('div.list', sum.items.map((it) => {
          const c = G.CARDS[it.id];
          return el('div.li',
            el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(c.art)})` }, onclick: () => MUI.openCardIntel(it.id) }),
            el('div.grow',
              el('div.row', { style: { gap: '.3rem' } }, el('i.rar.' + c.rarity), el('b', G.L(c.name))),
              el('small.muted', (it.full ? L('Estoque cheio', 'Max copies') : L('Sobra acima do limite', 'Surplus over cap')) + ` · ${it.excess} frag. × ${it.rate}`)
            ),
            el('button.btn.small.gilded', {
              onclick: () => {
                const r = G.Prog.convertExcessFrags(it.id);
                if (!r) return;
                G.audio.play('coin');
                G.ui.toast(L(`+${G.fmtN(r.ess)} Essência recebida!`, `+${G.fmtN(r.ess)} Essence received!`));
                if (G.Notif) G.Notif.refreshBadges();
                if (_redrawCur) _redrawCur();
              }
            }, '+' + G.fmtN(it.ess) + ' ' + G.t('shards'))
          );
        }))
        : el('div.mkt-empty', el('p.muted', L('Nenhum fragmento excedente no momento! Quando você tiver fragmentos de cartas com estoque cheio, eles aparecerão aqui.', 'No excess fragments right now! Fragments from maxed cards will appear here.')))
    );
  }

  // ---------- Tela Principal do Mercado ----------
  MUI.screen = function (tabArg) {
    if (tabArg) _tab = tabArg;
    G.Market.tick();
    const wrap = el('div.scr.mkt-scr');

    const draw = () => {
      const mk = G.Market.state();
      const ex = G.Prog.excessFragSummary();
      const pendingMine = (mk.myListings || []).reduce((acc, l) => acc + (l.status === 'active' ? (l.offers || []).filter((o) => o.status === 'pending').length : 0), 0);
      const pendingBids = (mk.myBids || []).filter((b) => b.status === 'counter').length;
      const pendingTr = (mk.myTrades || []).reduce((acc, t) => acc + (t.status === 'active' ? (t.proposals || []).filter((p) => p.status === 'pending').length : 0), 0);

      const tabsDef = [
        ['dash', L('Painel', 'Dashboard'), 0],
        ['sales', L('Comprar', 'Buy'), pendingBids],
        ['mine', L('Vender', 'Sell'), pendingMine],
        ['trades', L('Trocas', 'Trades'), pendingTr],
        ['clean', L('Limpar', 'Clean'), ex.items.length]
      ];
      const topBar = el('div.topbar',
        el('button.btn.icon.ghost', { 'aria-label': G.t('back'), html: G.ICON.back, onclick: () => G.App.go('hub') }),
        el('h2.grow', L('Mercado de Orvalon', 'Orvalon Market')),
        el('div.row',
          G.res('shard', G.fmtN(G.Prog.d.shards), G.t('shards')),
          G.Notif ? G.Notif.bellButton() : null
        )
      );
      const tabsBar = el('div.tabs', tabsDef.map(([k, lb, b]) => el('button.chip' + (_tab === k ? '.on' : ''), { onclick: () => { _tab = k; draw(); } }, lb, b ? el('b.badge', String(b)) : null)));

      let body;
      if (_tab === 'dash') body = renderDash();
      else if (_tab === 'sales') body = renderSales();
      else if (_tab === 'mine') body = renderMine();
      else if (_tab === 'trades') body = renderTrades();
      else body = renderClean();

      const layout = el('div.mkt-layout',
        el('div.mkt-main',
          renderAdvisorCard(false),
          body
        ),
        renderAdvisorCard(true)
      );
      G.fill(wrap, topBar, tabsBar, el('div.scroll', el('div.section.mkt-sec', layout)));
    };

    _redrawCur = draw;
    draw();
    return wrap;
  };

  MUI.onLiveUpdate = function () {
    if (G.App && G.App.cur === 'market' && _redrawCur && !document.querySelector('#modal-root .veil')) {
      _redrawCur();
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
