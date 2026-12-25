/* Almas de Orvalon — Interface do Mercado (Painel, Leilões ao Vivo, Vendas/Negociação, Meus Anúncios, Trocas, Limpar/Câmbio & Mestre Aldous) */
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
  let _liveRoomTimer = null;

  const CR = () => G.t('crowns');
  const ES = () => G.t('shards');

  function fmtPct(p) {
    const v = p * 100;
    const s = v >= 10 ? v.toFixed(1) : v >= 1 ? v.toFixed(2) : v.toFixed(3);
    return (G.lang === 'en' ? s : s.replace('.', ',')) + '%';
  }

  function fmtTime(ts) {
    const dt = new Date(ts);
    const sameDay = dt.toDateString() === new Date().toDateString();
    const hm = dt.toLocaleTimeString(G.lang === 'en' ? 'en-US' : 'pt-BR', { hour: '2-digit', minute: '2-digit' });
    if (sameDay) return (G.lang === 'en' ? 'Today, ' : 'Hoje, ') + hm;
    const dm = dt.toLocaleDateString(G.lang === 'en' ? 'en-US' : 'pt-BR', { day: '2-digit', month: 'short' });
    return dm + ' · ' + hm;
  }

  function fmtCountdown(ms) {
    if (ms <= 0) return '00:00';
    const sec = Math.floor(ms / 1000);
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const p2 = (n) => (n < 10 ? '0' : '') + n;
    return h > 0 ? `${h}h ${p2(m)}m` : `${p2(m)}:${p2(s)}`;
  }

  function fmtEta(ts) {
    const ms = Math.max(0, (ts || 0) - Date.now());
    const min = Math.max(1, Math.ceil(ms / 60000));
    if (min < 60) return L(`~${min} min`, `~${min}m`);
    const h = Math.floor(min / 60), rm = min % 60;
    return rm ? L(`~${h}h ${rm}m`, `~${h}h ${rm}m`) : L(`~${h}h`, `~${h}h`);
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
    return el('div.mkt-spark', { html: `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><polyline fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/></svg>` });
  }

  // ---------- Modal de Seleção de Cartas (estilo Coleção, com busca e classificação) ----------
  const RAR_RANK = { L: 5, E: 4, R: 3, U: 2, C: 1 };
  MUI.openCardPickerModal = function (opts) {
    const ids = (opts && opts.ids) ? opts.ids.slice() : [];
    if (!ids.length) { G.ui.toast(L('Nenhuma carta disponível para seleção.', 'No cards available to pick.')); return; }
    let qSearch = '';
    let fRar = 'all';
    let fKind = 'all';
    let fAff = 'all';
    let fSort = (opts && opts.defaultSort) || 'price_desc';
    let m;

    const searchInp = el('input', {
      type: 'search',
      placeholder: L('Pesquisar carta por nome...', 'Search card by name...'),
      value: qSearch
    });
    const rarSel = el('select',
      [['all', L('Todas raridades', 'All rarities')], ['L', G.L(G.RARITY.L)], ['E', G.L(G.RARITY.E)], ['R', G.L(G.RARITY.R)], ['U', G.L(G.RARITY.U)], ['C', G.L(G.RARITY.C)]]
        .map(([v, lb]) => el('option', { value: v, selected: fRar === v }, lb))
    );
    const kindSel = el('select',
      [['all', L('Todos tipos', 'All types')], ['creature', G.L(G.KIND.creature)], ['effect', G.L(G.KIND.effect)], ['relic', G.L(G.KIND.relic)], ['trap', G.L(G.KIND.trap)], ['action', G.L(G.KIND.action)], ['god', G.L(G.KIND.god)], ['marker', G.L(G.KIND.marker)]]
        .map(([v, lb]) => el('option', { value: v, selected: fKind === v }, lb))
    );
    const affSel = el('select',
      [['all', L('Todas afinidades', 'All affinities')], ['ign', G.AFF.ign[G.lang]], ['sac', G.AFF.sac[G.lang]], ['occ', G.AFF.occ[G.lang]], ['ene', G.AFF.ene[G.lang]], ['pri', G.AFF.pri[G.lang]], ['neu', G.AFF.neu[G.lang]]]
        .map(([v, lb]) => el('option', { value: v, selected: fAff === v }, lb))
    );
    const sortOpts = [
      ['price_desc', L('Valor de mercado (maior → menor)', 'Market value (high → low)')],
      ['price_asc', L('Valor de mercado (menor → maior)', 'Market value (low → high)')],
      ['rar_desc', L('Raridade (Lendária → Comum)', 'Rarity (Legendary → Common)')],
      ['rar_asc', L('Raridade (Comum → Lendária)', 'Rarity (Common → Legendary)')],
      ['name_asc', L('Nome (A → Z)', 'Name (A → Z)')]
    ];
    if (opts && opts.showOwned) sortOpts.push(['own_desc', L('Quantidade na coleção (maior → menor)', 'Owned copies (high → low)')]);
    const sortSel = el('select', sortOpts.map(([v, lb]) => el('option', { value: v, selected: fSort === v }, lb)));

    const countEl = el('small.muted');
    const grid = el('div.mkt-pick-grid');

    const drawGrid = () => {
      const term = qSearch.trim().toLowerCase();
      const filtered = ids.filter((id) => {
        const c = G.CARDS[id]; if (!c) return false;
        if (fRar !== 'all' && c.rarity !== fRar) return false;
        if (fKind !== 'all' && c.kind !== fKind) return false;
        if (fAff !== 'all' && (c.aff || '') !== fAff) return false;
        if (term) {
          const nPt = (c.name && c.name.pt || '').toLowerCase();
          const nEn = (c.name && c.name.en || '').toLowerCase();
          if (!nPt.includes(term) && !nEn.includes(term)) return false;
        }
        return true;
      });
      filtered.sort((a, b) => {
        const ca = G.CARDS[a], cb = G.CARDS[b];
        const qa = G.Market.quote(a), qb = G.Market.quote(b);
        const pa = qa ? qa.price : 0, pb = qb ? qb.price : 0;
        if (fSort === 'price_desc') return pb - pa || (RAR_RANK[cb.rarity] || 0) - (RAR_RANK[ca.rarity] || 0);
        if (fSort === 'price_asc') return pa - pb || (RAR_RANK[ca.rarity] || 0) - (RAR_RANK[cb.rarity] || 0);
        if (fSort === 'rar_desc') return (RAR_RANK[cb.rarity] || 0) - (RAR_RANK[ca.rarity] || 0) || pb - pa;
        if (fSort === 'rar_asc') return (RAR_RANK[ca.rarity] || 0) - (RAR_RANK[cb.rarity] || 0) || pa - pb;
        if (fSort === 'own_desc') return G.Prog.own(b) - G.Prog.own(a) || pb - pa;
        return G.L(ca.name).localeCompare(G.L(cb.name));
      });
      countEl.textContent = L(`${filtered.length} carta(s) encontrada(s)`, `${filtered.length} card(s) found`);
      if (!filtered.length) {
        G.fill(grid, el('p.muted', { style: { gridColumn: '1/-1', textAlign: 'center', padding: '1.2rem' } }, L('Nenhuma carta corresponde aos filtros.', 'No cards match your filters.')));
        return;
      }
      G.fill(grid, filtered.map((id) => {
        const q = G.Market.quote(id);
        const own = G.Prog.own(id);
        const isSel = opts && opts.selectedId === id;
        const item = el('div.mkt-pick-item' + (isSel ? '.sel' : ''), {
          onclick: () => {
            G.audio.play('ui');
            m.close();
            if (opts && opts.onPick) opts.onPick(id);
          }
        },
          el('div.mkt-pick-cardwrap',
            G.ui.card(id, { w: 126, grid: true }),
            own > 0 ? el('span.mkt-pick-own', `×${own}`) : null
          ),
          el('div.mkt-pick-meta',
            el('b.gold', `${G.fmtN(q ? q.price : 0)} 👑`),
            q ? deltaBadge(q.deltaPct) : null
          )
        );
        return item;
      }));
    };

    searchInp.addEventListener('input', () => { qSearch = searchInp.value; drawGrid(); });
    rarSel.addEventListener('change', () => { fRar = rarSel.value; drawGrid(); });
    kindSel.addEventListener('change', () => { fKind = kindSel.value; drawGrid(); });
    affSel.addEventListener('change', () => { fAff = affSel.value; drawGrid(); });
    sortSel.addEventListener('change', () => { fSort = sortSel.value; drawGrid(); });

    drawGrid();
    const wrap = el('div.mkt-picker-modal',
      el('div.mkt-pick-bar',
        el('div.field.grow', searchInp),
        el('div.field', sortSel),
        el('div.field', rarSel),
        el('div.field', kindSel),
        el('div.field', affSel)
      ),
      el('div.row', { style: { justifyContent: 'space-between', alignItems: 'center' } },
        countEl,
        el('small.muted', L('Toque em uma carta para selecionar', 'Tap a card to select'))
      ),
      grid
    );
    m = G.ui.modal(wrap, { title: (opts && opts.title) || L('Escolher Carta', 'Choose Card') });
  };

  function renderCardPickTrigger(cardId, btnLabel, onOpen) {
    const c = cardId && G.CARDS[cardId];
    const q = cardId && G.Market.quote(cardId);
    const own = cardId ? G.Prog.own(cardId) : 0;
    return el('button.mkt-pick-btn', { type: 'button', onclick: onOpen },
      c ? el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(c.art)})` } }) : null,
      el('div.grow.mkt-pick-btn-info',
        el('b', c ? G.L(c.name) : L('Selecionar carta...', 'Select card...')),
        c ? el('small.muted', `${G.L(G.RARITY[c.rarity])}${own > 0 ? ` · ×${own}` : ''} · ~${G.fmtN(q ? q.price : 0)} 👑`) : null
      ),
      el('span.btn.small.gilded', btnLabel || L('Escolher', 'Choose'))
    );
  }

  // ---------- Modal de Câmbio do Banco de Mestre Aldous (Essência -> Coroas) ----------
  MUI.openExchangeModal = function () {
    let m;
    const inp = el('input', { type: 'number', min: 20, step: 20, value: '200' });
    const prev = el('div.mkt-sellhint');
    const upd = () => {
      const b = G.Prog.exchangeBreakdown(Number(inp.value) || 0);
      G.fill(prev,
        el('b.gold', `${G.fmtN(b.gross)} ${ES()}  →  ${G.fmtN(b.net)} ${CR()}`),
        el('small.muted', L(`Juros bancários (32%): −${G.fmtN(b.interest)} · Imp. Territorial (10%): −${G.fmtN(b.taxTerr)} · Imp. Federal (8%): −${G.fmtN(b.taxFed)}`, `Bank interest (32%): −${G.fmtN(b.interest)} · Territorial Tax (10%): −${G.fmtN(b.taxTerr)} · Federal Tax (8%): −${G.fmtN(b.taxFed)}`)),
        el('small.muted', L(`Total retido: 50%. Na maioria dos casos compensa muito mais abrir boosters com ${ES()}!`, `Total withheld: 50%. Opening boosters with ${ES()} is almost always better value!`))
      );
    };
    inp.addEventListener('input', upd);
    upd();

    const body = el('div.col',
      el('p.muted', L('Converta Essência em Coroas quando precisar reforçar seu caixa no Mercado ou em Leilões. Você também ganha Coroas vendendo cartas, vencendo campeonatos ou convertendo fragmentos excedentes.', 'Convert Essence into Crowns when you need Market or Auction liquidity. You also earn Crowns by selling cards, winning championships, or converting surplus fragments.')),
      el('div.row', { style: { justifyContent: 'space-between' } },
        el('small.muted', L('Seu saldo: ', 'Your balance: ') + G.fmtN(G.Prog.d.shards) + ' ' + ES()),
        el('small.gold', G.fmtN(G.Prog.d.crowns || 0) + ' ' + CR())
      ),
      el('div.field', el('label', L('Quantidade de Essência para trocar (mín. 20)', 'Essence to exchange (min. 20)')), inp),
      prev,
      el('button.btn.gilded', {
        onclick: () => {
          const r = G.Prog.exchangeShardsToCrowns(Number(inp.value));
          if (!r) { G.ui.toast(L('Essência insuficiente (mínimo 20).', 'Not enough Essence (min 20).')); return; }
          G.audio.play('coin');
          G.ui.toast(L(`Câmbio realizado: +${G.fmtN(r.got)} ${CR()}!`, `Exchanged: +${G.fmtN(r.got)} ${CR()}!`));
          m.close(); if (_redrawCur) _redrawCur();
        }
      }, L('Confirmar Câmbio', 'Confirm Exchange'))
    );
    m = G.ui.modal(body, { title: L('Câmbio de Mestre Aldous', 'Master Aldous’s Exchange'), narrow: true });
  };

  // ---------- Ficha Econômica Completa da Carta ----------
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
          el('div.grow', el('b', G.L(p.name)), el('small.muted', ' · ' + G.fmtN(p.price) + ' ' + ES() + (p.lvl > 1 ? ' · Nv.' + p.lvl : ''))),
          el('b.gold', fmtPct(pk.prob))
        );
      }))
      : el('p.muted', L('Não disponível diretamente em boosters padrão.', 'Not directly available in standard boosters.'));

    const body = el('div.mkt-intel',
      el('div.mkt-intel-top',
        el('div', { onclick: () => G.ui.zoom(cardId) }, G.ui.card(cardId, { w: 146 })),
        el('div.col.grow',
          el('div.row.wrap', el('i.rar.' + c.rarity), el('b', G.L(G.RARITY[c.rarity])), el('span.muted', '·'), el('small.muted', L(`Você tem ${own}/${lim}`, `You own ${own}/${lim}`))),
          el('div.mkt-kpis',
            el('div.mkt-kpi', el('small.muted', L(`Valor Justo (${CR()})`, `Fair Value (${CR()})`)), el('b.gold', G.fmtN(q.price)), deltaBadge(q.deltaPct)),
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

  // ---------- Assistente Mestre Aldous ----------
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
            tips.length > 1 ? el('button.btn.small.ghost', { onclick: nextTip }, L(`Próxima (${(_tipIdx % tips.length) + 1}/${tips.length})`, `Next (${(_tipIdx % tips.length) + 1}/${tips.length})`)) : null
          )
        ),
        el('button.btn.small', { style: { width: '100%' }, onclick: () => MUI.openExchangeModal() }, '👑 ' + L(`Câmbio (${ES()} → ${CR()})`, `Exchange (${ES()} → ${CR()})`)),
        el('div.aldous-foot',
          el('small.muted', L('Boosters usam Essência; o Mercado e os Leilões giram em Coroas.', 'Boosters use Essence; Market and Auctions run on Crowns.'))
        )
      );
    }

    return el('div.aldous-mob',
      el('img.aldous-av', { src: G.uiUrl('merchant'), alt: 'Mestre Aldous', onclick: () => MUI.openAdvisorModal() }),
      el('div.aldous-mbody', { onclick: () => MUI.openAdvisorModal() },
        el('div.row', { style: { gap: '.35rem' } }, el('b.gold', 'Mestre Aldous'), el('small.muted', '· ' + L('Conselheiro', 'Advisor'))),
        el('div.aldous-mtxt', tip.title)
      ),
      tip.cta ? el('button.btn.small.gilded', { onclick: tip.go }, tip.cta) : null,
      el('button.btn.small.ghost', { onclick: () => MUI.openExchangeModal() }, '👑 ' + L('Câmbio', 'Exchange')),
      el('button.btn.small.ghost', { onclick: () => MUI.openAdvisorModal() }, L('Dicas', 'Tips') + ' (' + tips.length + ')')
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

  // ---------- ABA 1: PAINEL DO MERCADO ----------
  function renderDash() {
    const dash = G.Market.dashboard();
    const ex = G.Prog.excessFragSummary();
    const mk = G.Market.state();
    const now = Date.now();
    const activeSales = mk.myListings.filter((l) => l.status === 'active').length;
    const liveAucCount = (mk.auctions || []).filter((a) => G.Market.auctionStatus(a, now) === 'live').length;
    let spareVal = 0, spareCount = 0;
    Object.keys(G.Prog.d.collection || {}).forEach((id) => {
      const c = G.CARDS[id]; if (!c || c.kind === 'charge') return;
      const free = Math.max(0, G.Prog.own(id) - G.Prog.inDecksMax(id));
      if (free > 0) { const q = G.Market.quote(id); spareCount += free; spareVal += free * (q ? q.price : 0); }
    });

    const qInp = el('input', { placeholder: L('Consultar valor em Coroas e chance em booster (ex.: Timmy)...', 'Check Crown value & booster odds (e.g. Timmy)...') });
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
          el('b.gold', G.fmtN(q.price) + ' 👑')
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

    const news = G.Market.worldNews();
    const pulse = G.Market.sectorPulse();
    const bk = G.Market.bankState();
    const debtEss = bk.loans.filter((l) => l.status === 'active' || l.status === 'late').reduce((s, l) => s + (l.remainingEss || 0), 0);

    const newsStrip = el('div.mkt-news-box',
      el('div.row', { style: { justifyContent: 'space-between', marginBottom: '.4rem' } },
        el('b.gold', '📰 ' + L('Boletim Econômico do Mundo dos Invocadores', 'Summoners’ World Economic Bulletin')),
        el('small.muted', L('Impacta a cotação atual do Mercado', 'Impacts today’s live Market quotes'))
      ),
      el('div.mkt-news-grid', news.map((ev) => {
        const pct = Math.round((ev.mult - 1) * 100);
        const cls = pct >= 0 ? 'up' : 'dn';
        return el('div.mkt-news-card',
          el('div.row', { style: { justifyContent: 'space-between', gap: '.4rem' } },
            el('b', G.L(ev.title)),
            el('span.mkt-delta.' + cls, (pct >= 0 ? '+' : '') + pct + '%')
          ),
          el('small.muted', G.L(ev.desc))
        );
      })),
      el('div.mkt-pulse-strip', pulse.map((p) => el('span.mkt-pulse-chip',
        el('span', p.label),
        deltaBadge(p.deltaPct)
      )))
    );

    return el('div.col', { style: { gap: '.85rem' } },
      bk.restricted ? el('div.tip.bad', L('⚠️ Sua conta possui restrição bancária por empréstimo em atraso. Acesse a aba Banco para regularizar.', '⚠️ Account restricted due to overdue bank loan. Open the Bank tab to settle.')) : null,
      el('div.stats',
        el('div.stat', el('b', G.fmtN(G.Prog.d.crowns || 0)), el('span', CR() + ' ' + L('(Mercado)', '(Market)'))),
        el('div.stat', el('b', G.fmtN(spareVal)), el('span', L(`Patrimônio livre (${spareCount})`, `Spare equity (${spareCount})`))),
        el('div.stat', el('b', String(bk.creditScore)), el('span', debtEss ? L(`Score · Dívida ${G.fmtN(debtEss)} Ess.`, `Score · Debt ${G.fmtN(debtEss)} Ess.`) : L('Score Bancário (Em dia)', 'Bank Score (Good)'))),
        el('div.stat', el('b', String(liveAucCount)), el('span', L('Leilões ao vivo agora', 'Live auctions now'))),
        el('div.stat', el('b', String(activeSales)), el('span', L('Meus anúncios ativos', 'My active listings')))
      ),
      newsStrip,
      el('div.mkt-lookup', el('div.field', qInp), qRes),
      el('div.mkt-boards-grid',
        makeBoard(L('🔥 Mais Procuradas', '🔥 Most Wanted'), L('Maior demanda hoje (valores em Coroas)', 'Highest demand today (in Crowns)'), dash.mostWanted, 'wanted'),
        makeBoard(L('💎 Mais Caras & Difíceis', '💎 Most Expensive & Scarce'), L('Ancorado ao custo real em boosters', 'Anchored to real booster pull cost'), dash.mostExpensive, 'expensive'),
        makeBoard(L('📦 Em Maior Quantidade', '📦 Highest Supply'), L('Abundantes e fáceis de negociar', 'Abundant and easy to trade'), dash.highestSupply, 'supply'),
        makeBoard(L('📈 Maiores Altas de Hoje', '📈 Top Gainers Today'), L('Impulsionadas pelas notícias do dia', 'Driven by today’s world events'), dash.moversUp, 'wanted')
      )
    );
  }

  // ---------- ABA 2: LEILÕES ORGÂNICOS AO VIVO ----------
  MUI.openAuctionRoom = function (aucId) {
    if (_liveRoomTimer) { clearInterval(_liveRoomTimer); _liveRoomTimer = null; }
    let m;
    const wrap = el('div.col');

    const drawRoom = () => {
      const mk = G.Market.state();
      const a = (mk.auctions || []).find((x) => x.id === aucId);
      if (!a) { if (m) m.close(); return; }
      const now = Date.now();
      const st = G.Market.auctionStatus(a, now);
      const minNext = a.currentBid > 0 ? a.currentBid + a.minStep : a.startBid;
      const customInp = el('input', { type: 'number', min: minNext, step: 5, value: String(minNext), style: { width: '120px' } });

      const lotRow = el('div.auc-lot-row', a.cards.map((cid) => {
        const c = G.CARDS[cid];
        return el('div.auc-lot-card', { onclick: () => MUI.openCardIntel(cid) },
          G.ui.card(cid, { w: 112 }),
          el('small.muted', G.fmtN(G.Market.quote(cid).price) + ' 👑')
        );
      }));

      const bidFeed = a.bids && a.bids.length
        ? el('div.mkt-chat', a.bids.slice(0, 12).map((b) => el('div.mkt-msg.' + (b.isYou ? 'you' : 'seller'),
          el('small.muted', b.bidder + ' · ' + new Date(b.at).toLocaleTimeString(G.lang === 'en' ? 'en-US' : 'pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })),
          el('div', el('b.gold', G.fmtN(b.amount) + ' ' + CR()))
        )))
        : el('div.mkt-chat', el('small.muted', L('Nenhum lance registrado ainda. Seja o primeiro!', 'No bids yet. Be the first!')));

      const statusBanner = st === 'live'
        ? el('div.auc-live-bar',
          el('span.auc-dot'),
          el('b', L('PREGÃO AO VIVO', 'AUCTION LIVE')),
          el('span.grow'),
          el('b.gold', '⏱ ' + fmtCountdown(a.endsAt - now))
        )
        : st === 'scheduled'
          ? el('div.auc-sched-bar',
            el('b', L('Agendado para ', 'Scheduled for ') + fmtTime(a.startsAt)),
            el('span.gold', L('Abre em ', 'Opens in ') + fmtCountdown(a.startsAt - now))
          )
          : el('div.auc-end-bar',
            el('b', L('PREGÃO ENCERRADO', 'AUCTION ENDED')),
            el('span', a.highestBidder ? L(`Arrematado por ${a.highestBidder.name} (${G.fmtN(a.currentBid)} ${CR()})`, `Won by ${a.highestBidder.name} (${G.fmtN(a.currentBid)} ${CR()})`) : L('Sem lances', 'No bids'))
          );

      const bidControls = st === 'live' && !a.isPlayer
        ? el('div.col', { style: { gap: '.45rem' } },
          el('div.row.wrap', { style: { gap: '.4rem' } },
            el('button.btn.small.gilded.grow', {
              disabled: (G.Prog.d.crowns || 0) + (a.playerEscrow || 0) < minNext,
              onclick: () => {
                const r = G.Market.placeAuctionBid(a.id, minNext);
                if (!r.ok) { G.ui.toast(r.err); return; }
                G.audio.play('coin'); drawRoom(); if (_redrawCur) _redrawCur();
              }
            }, L(`Dar Lance (${G.fmtN(minNext)})`, `Bid (${G.fmtN(minNext)})`)),
            el('button.btn.small.grow', {
              disabled: (G.Prog.d.crowns || 0) + (a.playerEscrow || 0) < minNext + a.minStep,
              onclick: () => {
                const r = G.Market.placeAuctionBid(a.id, minNext + a.minStep);
                if (!r.ok) { G.ui.toast(r.err); return; }
                G.audio.play('coin'); drawRoom(); if (_redrawCur) _redrawCur();
              }
            }, L(`Lance Forte (${G.fmtN(minNext + a.minStep)})`, `Power Bid (${G.fmtN(minNext + a.minStep)})`))
          ),
          el('div.row', { style: { gap: '.4rem' } },
            el('div.field.grow', customInp),
            el('button.btn.small.primary', {
              onclick: () => {
                const r = G.Market.placeAuctionBid(a.id, Number(customInp.value));
                if (!r.ok) { G.ui.toast(r.err); return; }
                G.audio.play('coin'); drawRoom(); if (_redrawCur) _redrawCur();
              }
            }, L('Lance Personalizado', 'Custom Bid'))
          ),
          el('small.muted', L(`Seu saldo: ${G.fmtN(G.Prog.d.crowns || 0)} ${CR()}` + (a.playerEscrow ? ` (+${G.fmtN(a.playerEscrow)} retidas neste lote)` : '') + ' · Regra anti-snipe: lances nos últimos 30s estendem o tempo!', `Balance: ${G.fmtN(G.Prog.d.crowns || 0)} ${CR()} · Anti-snipe rule: bids in last 30s extend timer!`))
        )
        : null;

      G.fill(wrap,
        statusBanner,
        el('div.row', { style: { justifyContent: 'space-between', flexWrap: 'wrap', gap: '.4rem' } },
          el('small.muted', L('Organizado por ', 'Hosted by ') + a.host.name),
          el('small.muted', L('Valor estimado do lote: ', 'Estimated lot value: ') + G.fmtN(a.fairTotal) + ' ' + CR())
        ),
        lotRow,
        el('div.auc-curbox',
          el('div',
            el('small.muted', a.currentBid > 0 ? L('Maior lance atual', 'Current highest bid') : L('Lance inicial', 'Starting bid')),
            el('div', el('b.gold', { style: { fontSize: '1.45rem' } }, G.fmtN(a.currentBid || a.startBid) + ' ' + CR()))
          ),
          el('div', { style: { textAlign: 'right' } },
            el('small.muted', L('Na liderança', 'Leading')),
            el('div', el('b', a.highestBidder ? (a.highestBidder.isYou ? '⭐ ' + L('VOCÊ', 'YOU') : a.highestBidder.name) : '—'))
          )
        ),
        bidFeed,
        bidControls
      );
    };

    drawRoom();
    m = G.ui.modal(wrap, {
      title: L('Sala de Leilão ao Vivo', 'Live Auction Room'),
      onClose: () => { if (_liveRoomTimer) { clearInterval(_liveRoomTimer); _liveRoomTimer = null; } }
    });
    _liveRoomTimer = setInterval(() => {
      G.Market.tick();
      drawRoom();
    }, 1000);
  };

  MUI.openCreateAuctionModal = function () {
    const owned = G.Prog.collectible().filter((id) => G.Prog.own(id) > 0);
    if (!owned.length) { G.ui.toast(L('Você não tem cartas disponíveis para leiloar.', 'No cards available to auction.')); return; }
    const selected = [];
    let delayMin = 2;
    let customStart = null;
    let m;
    const box = el('div.col');

    const draw = () => {
      const fairTotal = selected.reduce((s, id) => s + G.Market.quote(id).price, 0);
      const defStart = fairTotal ? Math.max(25, Math.round((fairTotal * 0.65) / 5) * 5) : 100;
      const startVal = customStart != null ? customStart : defStart;

      // Conta quantas já foram selecionadas de cada carta
      const selCount = {};
      selected.forEach((id) => { selCount[id] = (selCount[id] || 0) + 1; });
      const avail = owned.filter((id) => G.Prog.own(id) > (selCount[id] || 0));

      const pInp = el('input', { type: 'number', min: 25, step: 5, value: String(startVal) });
      pInp.addEventListener('input', () => { customStart = Number(pInp.value) || defStart; });

      const delays = [[2, L('Em 2 min', 'In 2 min')], [15, L('Em 15 min', 'In 15 min')], [30, L('Em 30 min', 'In 30 min')], [60, L('Em 1 hora', 'In 1 hour')], [120, L('Em 2 horas', 'In 2 hours')]];

      G.fill(box,
        el('p.muted', L('Monte um lote com 1 a 4 cartas da sua coleção e agende o horário do pregão. Outros Invocadores entrarão ao vivo para disputar seu lote!', 'Build a lot of 1 to 4 cards from your collection and schedule the auction. Other Summoners will bid live!')),
        el('button.btn.gilded', {
          disabled: selected.length >= 4 || !avail.length,
          onclick: () => MUI.openCardPickerModal({
            ids: avail,
            title: L('Escolher Carta para o Leilão', 'Choose Card for Auction'),
            showOwned: true,
            onPick: (id) => { if (selected.length < 4) { selected.push(id); customStart = null; draw(); } }
          })
        }, '+ ' + L(`Escolher Carta da Coleção (${selected.length}/4)`, `Pick Card from Collection (${selected.length}/4)`)),
        selected.length
          ? el('div.col', { style: { gap: '.3rem' } },
            el('small.gold', L(`Lote (${selected.length}/4 cartas · valor estimado: ${G.fmtN(fairTotal)} ${CR()})`, `Lot (${selected.length}/4 cards · est. value: ${G.fmtN(fairTotal)} ${CR()})`)),
            selected.map((id, idx) => el('div.mkt-neg-row',
              el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(G.CARDS[id].art)})` } }),
              el('div.grow', el('b', G.L(G.CARDS[id].name)), el('small.muted', ' · ~' + G.fmtN(G.Market.quote(id).price) + ' 👑')),
              el('button.btn.small.ghost', { onclick: () => { selected.splice(idx, 1); customStart = null; draw(); } }, '✕')
            ))
          )
          : el('small.muted', L('Adicione pelo menos 1 carta ao lote acima.', 'Add at least 1 card to the lot above.')),
        el('div.field', el('label', L(`Lance inicial (${CR()})`, `Starting bid (${CR()})`)), pInp),
        el('div.col', { style: { gap: '.25rem' } },
          el('small.muted', L('Abertura do pregão (duração de 12 min ao vivo):', 'Auction start time (12 min live session):')),
          el('div.row.wrap', { style: { gap: '.35rem' } }, delays.map(([min, lb]) => el('button.chip' + (delayMin === min ? '.on' : ''), { onclick: () => { delayMin = min; draw(); } }, lb)))
        ),
        el('small.muted', L(`Taxa de abertura: ${G.fmtN(G.Market.AUCTION_OPEN_FEE_ESS)} ${ES()} · Sobre o arremate: Imp. Territorial (4%) + Imp. Federal (3%).`, `Opening fee: ${G.fmtN(G.Market.AUCTION_OPEN_FEE_ESS)} ${ES()} · On sale: Territorial Tax (4%) + Federal Tax (3%).`)),
        el('button.btn.primary', {
          disabled: !selected.length || (G.Prog.d.shards || 0) < G.Market.AUCTION_OPEN_FEE_ESS,
          onclick: () => {
            const r = G.Market.createPlayerAuction(selected, Number(pInp.value), delayMin);
            if (!r.ok) { G.ui.toast(r.err); return; }
            G.audio.play('card');
            G.ui.toast(L(`Leilão agendado para ${fmtTime(r.auction.startsAt)}! Taxa de ${G.fmtN(G.Market.AUCTION_OPEN_FEE_ESS)} ${ES()} paga.`, `Auction scheduled for ${fmtTime(r.auction.startsAt)}!`), null, 3600);
            m.close(); if (_redrawCur) _redrawCur();
          }
        }, L(`Agendar Leilão (${G.fmtN(G.Market.AUCTION_OPEN_FEE_ESS)} ${ES()})`, `Schedule Auction (${G.fmtN(G.Market.AUCTION_OPEN_FEE_ESS)} ${ES()})`))
      );
    };
    draw();
    m = G.ui.modal(box, { title: L('Criar Leilão de Lote', 'Create Lot Auction'), narrow: true });
  };

  function renderAuctions() {
    const mk = G.Market.state();
    const now = Date.now();
    const all = (mk.auctions || []).slice().sort((a, b) => {
      const ord = { live: 0, scheduled: 1, ended: 2 };
      return (ord[G.Market.auctionStatus(a, now)] - ord[G.Market.auctionStatus(b, now)]) || (a.startsAt - b.startsAt);
    });

    const cardEl = (a) => {
      const st = G.Market.auctionStatus(a, now);
      return el('div.mkt-lcard.auc-card.' + st,
        el('div.row', { style: { justifyContent: 'space-between', marginBottom: '.35rem', gap: '.4rem' } },
          st === 'live'
            ? el('span.auc-badge.live', '● ' + L('AO VIVO · ', 'LIVE · ') + fmtCountdown(a.endsAt - now))
            : st === 'scheduled'
              ? el('span.auc-badge.sched', '🕒 ' + fmtTime(a.startsAt))
              : el('span.auc-badge.ended', L('Encerrado', 'Ended')),
          el('small.muted', a.cards.length + ' ' + L(a.cards.length > 1 ? 'cartas' : 'carta', a.cards.length > 1 ? 'cards' : 'card'))
        ),
        el('b', { style: { fontSize: '1.02rem' } }, a.title),
        el('div.auc-thumbs', a.cards.map((cid) => el('div.auc-th', { onclick: () => MUI.openCardIntel(cid), title: G.L(G.CARDS[cid].name) },
          el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(G.CARDS[cid].art)})` } }),
          el('small', G.L(G.CARDS[cid].name))
        ))),
        el('div.row', { style: { justifyContent: 'space-between', marginTop: '.4rem' } },
          el('div',
            el('small.muted', a.currentBid > 0 ? L('Lance atual', 'Current bid') : L('Lance inicial', 'Start bid')),
            el('div', el('b.gold', G.fmtN(a.currentBid || a.startBid) + ' ' + CR()))
          ),
          el('div', { style: { textAlign: 'right' } },
            el('small.muted', L('Est. do lote', 'Est. value')),
            el('div', el('small', G.fmtN(a.fairTotal) + ' ' + CR()))
          )
        ),
        el('div.row', { style: { gap: '.4rem', marginTop: '.55rem' } },
          st === 'live'
            ? el('button.btn.small.primary.grow', { onclick: () => MUI.openAuctionRoom(a.id) }, L('Entrar no Pregão ao Vivo', 'Enter Live Auction'))
            : st === 'scheduled'
              ? [
                el('button.btn.small.grow' + (a.reminded ? '.gilded' : ''), {
                  onclick: () => { const on = G.Market.toggleAuctionReminder(a.id); G.ui.toast(on ? L('Lembrete ativado! Você será notificado quando abrir.', 'Reminder on! You’ll be notified at start.') : L('Lembrete removido.', 'Reminder removed.')); if (_redrawCur) _redrawCur(); }
                }, a.reminded ? '🔔 ' + L('Lembrete ativo', 'Reminder on') : '🔔 ' + L('Lembrar-me', 'Remind me')),
                a.isPlayer ? el('button.btn.small.ghost', { onclick: () => { G.Market.cancelPlayerAuction(a.id); G.ui.toast(L('Leilão cancelado. Cartas devolvidas.', 'Auction cancelled. Cards returned.')); if (_redrawCur) _redrawCur(); } }, L('Cancelar', 'Cancel')) : el('button.btn.small.ghost', { onclick: () => MUI.openAuctionRoom(a.id) }, L('Ver Lote', 'View Lot'))
              ]
              : el('button.btn.small.ghost.grow', { onclick: () => MUI.openAuctionRoom(a.id) }, L('Ver Resultado', 'View Result'))
        )
      );
    };

    return el('div.col', { style: { gap: '.8rem' } },
      el('div.row.wrap', { style: { justifyContent: 'space-between' } },
        el('p.muted.grow', L('Leilões orgânicos organizados pela comunidade em horários reais. Entre durante o pregão ao vivo para dar lances — ou agende seu próprio lote com até 4 cartas!', 'Organic community auctions on real schedules. Join during live sessions to bid — or schedule your own 1–4 card lot!')),
        el('button.btn.primary', { onclick: () => MUI.openCreateAuctionModal() }, '+ ' + L('Criar Leilão', 'Create Auction'))
      ),
      all.length ? el('div.mkt-lgrid', all.map(cardEl)) : el('div.mkt-empty', el('p.muted', L('Nenhum leilão agendado no momento.', 'No auctions scheduled right now.')))
    );
  }

  // ---------- Modal de Negociação de Compra (tempos realistas + linha-dura) ----------
  MUI.openBuyNegotiate = function (listing, existingBid) {
    const c = G.CARDS[listing.cardId];
    const q = G.Market.quote(listing.cardId);
    const suggested = Math.max(25, Math.round((listing.askPrice * 0.94) / 5) * 5);
    const inp = el('input', { type: 'number', min: 25, step: 5, value: String(existingBid && existingBid.sellerOffer ? Math.round((existingBid.myPrice + existingBid.sellerOffer) / 2 / 5) * 5 : suggested) });
    const moodLabel = {
      flexible: L('Flexível', 'Flexible'),
      firm: L('Linha-dura', 'Hardball'),
      collector: L('Colecionador exigente', 'Strict collector'),
      urgent: L('Com pressa', 'In a hurry')
    }[listing.mood] || '';

    const histEl = existingBid && existingBid.history && existingBid.history.length
      ? el('div.mkt-chat', existingBid.history.map((h) => el('div.mkt-msg.' + h.who, el('small.muted', h.who === 'you' ? L('Você', 'You') : listing.seller.name), el('div', h.text))))
      : el('div.mkt-chat', el('div.mkt-msg.seller', el('small.muted', listing.seller.name), el('div', L(`Estou pedindo ${G.fmtN(listing.askPrice)} ${CR()} por ${G.L(c.name)}. Não costumo dar muito desconto.`, `Asking ${G.fmtN(listing.askPrice)} ${CR()} for ${G.L(c.name)}. I rarely discount much.`))));

    let m;
    const body = el('div.col',
      el('div.row', { style: { alignItems: 'center', gap: '.7rem' } },
        el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(listing.seller.avatar)})`, borderRadius: '50%' } }),
        el('div.grow',
          el('b', listing.seller.name),
          el('div', el('small.muted', (listing.online ? '🟢 ' + L('Ativo hoje (responde em 30 min–3h)', 'Active today (replies in 30m–3h)') : '🟡 ' + L('Ausente (pode levar várias horas)', 'Away (may take several hours)')) + ' · ' + moodLabel))
        ),
        el('div', { style: { textAlign: 'right' } },
          el('small.muted', L('Valor justo', 'Fair value')),
          el('div', el('b.gold', G.fmtN(q.price) + ' 👑'))
        )
      ),
      histEl,
      existingBid && existingBid.status === 'waiting'
        ? el('p.muted', L(`⏳ Aguardando resposta do vendedor (previsão: ${fmtEta(existingBid.nextReplyAt)}). Você pode jogar normalmente — avisaremos nas Notificações!`, `⏳ Waiting for seller reply (est.: ${fmtEta(existingBid.nextReplyAt)}). We’ll notify you when they respond!`))
        : el('div.col',
          el('div.field', el('label', L(`Sua proposta (${CR()})`, `Your offer (${CR()})`)), inp),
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
                  G.audio.play('coin'); G.ui.toast(L(`Comprou ${G.L(c.name)} por ${G.fmtN(listing.askPrice)} ${CR()}!`, `Bought ${G.L(c.name)} for ${G.fmtN(listing.askPrice)} ${CR()}!`));
                  m.close(); if (_redrawCur) _redrawCur();
                }
              }, L(`Comprar direto (${G.fmtN(listing.askPrice)})`, `Buy now (${G.fmtN(listing.askPrice)})`)),
            el('button.btn.primary', {
              onclick: () => {
                const r = G.Market.sendBuyOffer(listing.id, Number(inp.value));
                if (!r.ok) { G.ui.toast(r.err); return; }
                G.audio.play('ui');
                G.ui.toast(L(`Proposta enviada! Resposta esperada em ~${r.etaMin >= 60 ? Math.round(r.etaMin / 60) + 'h' : r.etaMin + ' min'}. Você será notificado.`, `Offer sent! Reply expected in ~${r.etaMin >= 60 ? Math.round(r.etaMin / 60) + 'h' : r.etaMin + 'm'}.`), null, 3800);
                m.close(); if (_redrawCur) _redrawCur();
              }
            }, L('Enviar Oferta', 'Send Offer'))
          )
        )
    );
    m = G.ui.modal(body, { title: L('Negociar: ', 'Negotiate: ') + G.L(c.name), narrow: true });
  };

  // ---------- ABA 3: COMPRAR DE JOGADORES ----------
  function renderSales() {
    const mk = G.Market.state();
    const openBids = (mk.myBids || []).filter((b) => b.status === 'waiting' || b.status === 'counter');

    const bidsBox = openBids.length ? el('div.mkt-box',
      el('h3', L('Suas negociações em andamento', 'Your active negotiations')),
      el('div.col', { style: { gap: '.45rem' } }, openBids.map((b) => {
        const c = G.CARDS[b.cardId];
        const l = mk.listings.find((x) => x.id === b.listingId) || { id: b.listingId, cardId: b.cardId, seller: b.seller, askPrice: b.askPrice, mood: b.mood, online: false };
        const stTxt = b.status === 'waiting'
          ? L(`⏳ Aguardando resposta (${fmtEta(b.nextReplyAt)})`, `⏳ Waiting for reply (${fmtEta(b.nextReplyAt)})`)
          : L(`💬 Contraproposta: ${G.fmtN(b.sellerOffer)} ${CR()}!`, `💬 Counter-offer: ${G.fmtN(b.sellerOffer)} ${CR()}!`);
        return el('div.mkt-neg-row',
          el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(c.art)})` }, onclick: () => MUI.openCardIntel(b.cardId) }),
          el('div.grow', el('b', G.L(c.name)), el('div', el('small.muted', b.seller.name + ' · ' + stTxt))),
          b.status === 'counter'
            ? el('button.btn.small.gilded', { onclick: () => MUI.openBuyNegotiate(l, b) }, L('Responder', 'Reply'))
            : el('button.btn.small.ghost', { onclick: () => MUI.openBuyNegotiate(l, b) }, L('Ver', 'View'))
        );
      }))
    ) : null;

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
        const tx = G.Market.taxBreakdown(l.askPrice);
        return el('div.mkt-lcard',
          el('div.mkt-ltop',
            el('div.thumb.lg', { style: { backgroundImage: `url(${G.artUrl(c.art)})` }, onclick: () => MUI.openCardIntel(l.cardId) }),
            el('div.col.grow', { style: { gap: '.15rem', minWidth: 0 } },
              el('div.row', { style: { gap: '.3rem' } }, el('i.rar.' + c.rarity), el('b.mkt-cname', { onclick: () => MUI.openCardIntel(l.cardId) }, G.L(c.name))),
              el('small.muted', (l.online ? '🟢 ' : '🟡 ') + l.seller.name + ' · ' + L('Você tem ', 'Own ') + own + '/' + G.copyLimit(c)),
              el('div.row', { style: { gap: '.4rem', marginTop: '.2rem', flexWrap: 'wrap' } },
                el('b.gold.mkt-pbig', G.fmtN(l.askPrice) + ' 👑'),
                tag,
                el('small.muted', L(`+imp. ${G.fmtN(tx.totalTax)} (T 4% + F 3%) = ${G.fmtN(tx.buyerTotal)}`, `+tax ${G.fmtN(tx.totalTax)} (T 4% + F 3%) = ${G.fmtN(tx.buyerTotal)}`))
              )
            )
          ),
          el('div.row', { style: { gap: '.4rem', marginTop: '.5rem' } },
            el('button.btn.small.gilded.grow', {
              disabled: full || (G.Prog.d.crowns || 0) < tx.buyerTotal,
              onclick: () => {
                const r = G.Market.buyNow(l.id);
                if (!r.ok) { G.ui.toast(r.err); return; }
                G.audio.play('coin'); G.ui.toast(L(`Comprou ${G.L(c.name)} (${G.fmtN(r.price)} ${CR()} c/ impostos)!`, `Bought ${G.L(c.name)} (${G.fmtN(r.price)} ${CR()} incl. tax)!`));
                if (_redrawCur) _redrawCur();
              }
            }, full ? L('Estoque cheio', 'Max copies') : L(`Comprar (${G.fmtN(tx.buyerTotal)})`, `Buy (${G.fmtN(tx.buyerTotal)})`)),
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
      const pickBtn = renderCardPickTrigger(selId, L('Trocar', 'Change'), () => {
        MUI.openCardPickerModal({
          ids: owned,
          selectedId: selId,
          title: L('Minhas Cartas — Escolher para Vender', 'My Cards — Choose to Sell'),
          showOwned: true,
          onPick: (id) => { selId = id; draw(); }
        });
      });

      const pInp = el('input', { type: 'number', min: 25, step: 5, value: String(q.price) });
      const hint = el('div.mkt-sellhint');
      const updHint = () => {
        const p = Math.max(25, Number(pInp.value) || q.price);
        const tx = G.Market.taxBreakdown(p);
        const r = p / Math.max(1, q.price);
        const spd = r <= 0.92 ? L('⚡ Alta liquidez (costuma atrair interessados em ~35–90 min)', '⚡ High liquidity (~35–90 min)')
          : r <= 1.08 ? L('🟢 Preço justo (interessados em 1h–3h)', '🟢 Fair price (buyers in 1h–3h)')
            : r <= 1.25 ? L('🟡 Acima da média (pode levar várias horas)', '🟡 Above average (several hours)')
              : L('🔴 Muito caro (raras ofertas)', '🔴 Overpriced (rare offers)');
        G.fill(hint,
          el('div', spd),
          el('small.muted', L(`Imp. Territorial (4%): −${G.fmtN(tx.taxTerr)} · Imp. Federal (3%): −${G.fmtN(tx.taxFed)} · Líquido: ${G.fmtN(tx.sellerNet)} ${CR()}.`, `Territorial Tax (4%): −${G.fmtN(tx.taxTerr)} · Federal Tax (3%): −${G.fmtN(tx.taxFed)} · Net: ${G.fmtN(tx.sellerNet)} ${CR()}.`)),
          el('small.muted', L(`Faixa sugerida: ${G.fmtN(q.resaleMin)}–${G.fmtN(q.resaleMax)} ${CR()}.`, `Suggested range: ${G.fmtN(q.resaleMin)}–${G.fmtN(q.resaleMax)} ${CR()}.`))
        );
      };
      pInp.addEventListener('input', updHint);
      updHint();

      G.fill(box,
        el('div.field', el('label', L('Escolha a carta para anunciar', 'Choose card to list')), pickBtn),
        inDeck >= own ? el('div.tip.bad', L(`Atenção: esta carta está em uso em um deck seu (${inDeck} cópia(s)).`, `Warning: this card is used in one of your decks (${inDeck} copy/ies).`)) : null,
        el('div.field', el('label', L(`Preço pedido (${CR()})`, `Asking price (${CR()})`)), pInp),
        hint,
        el('div.row', { style: { justifyContent: 'flex-end', marginTop: '.4rem' } },
          el('button.btn.primary', {
            onclick: () => {
              const r = G.Market.listCardForSale(selId, Number(pInp.value));
              if (!r.ok) { G.ui.toast(r.err); return; }
              G.audio.play('card'); G.ui.toast(L(`${G.L(c.name)} anunciada! Você será notificado quando surgirem compradores.`, `${G.L(c.name)} listed! You’ll be notified when buyers respond.`));
              m.close(); if (_redrawCur) _redrawCur();
            }
          }, L('Publicar Anúncio', 'Publish Listing'))
        )
      );
    };
    draw();
    m = G.ui.modal(box, { title: L('Anunciar Carta no Mercado', 'List Card on Market'), narrow: true });
  };

  // ---------- ABA 4: MINHAS VENDAS ----------
  function renderMine() {
    const mk = G.Market.state();
    const active = mk.myListings.filter((l) => l.status === 'active');
    const sold = mk.myListings.filter((l) => l.status === 'sold').slice(0, 10);

    const openCounterModal = (l, off) => {
      let m;
      const mid = Math.round(((l.price + off.price) / 2) / 5) * 5;
      const inp = el('input', { type: 'number', min: 25, step: 5, value: String(mid) });
      const body = el('div.col',
        el('p', L(`${off.buyer.name} ofereceu ${G.fmtN(off.price)} ${CR()} por ${G.L(G.CARDS[l.cardId].name)} (seu anúncio: ${G.fmtN(l.price)}).`, `${off.buyer.name} offered ${G.fmtN(off.price)} ${CR()} for ${G.L(G.CARDS[l.cardId].name)} (your ask: ${G.fmtN(l.price)}).`)),
        el('div.field', el('label', L(`Sua contraproposta (${CR()})`, `Your counter-offer (${CR()})`)), inp),
        el('button.btn.primary', {
          onclick: () => {
            const r = G.Market.respondBuyerOffer(l.id, off.id, 'counter', Number(inp.value));
            if (!r.ok) { G.ui.toast(r.err); return; }
            G.ui.toast(L(`Contraproposta enviada! Resposta em ~${r.etaMin >= 60 ? Math.round(r.etaMin / 60) + 'h' : r.etaMin + ' min'}.`, `Counter sent! Reply in ~${r.etaMin}m.`));
            m.close(); if (_redrawCur) _redrawCur();
          }
        }, L('Enviar Contraproposta', 'Send Counter'))
      );
      m = G.ui.modal(body, { title: L('Contra-negociar', 'Counter-offer'), narrow: true });
    };

    return el('div.col', { style: { gap: '.8rem' } },
      el('div.row.wrap', { style: { justifyContent: 'space-between' } },
        el('p.muted.grow', L('Anuncie suas cartas sobressalentes para ganhar Coroas. Compradores avaliam ao longo das horas e podem comprar direto ou pechinchar!', 'List spare cards to earn Crowns. Buyers review over the coming hours and may buy outright or haggle!')),
        el('div.row', { style: { gap: '.4rem' } },
          el('button.btn', { onclick: () => MUI.openCreateAuctionModal() }, '🔨 ' + L('Leiloar Lote', 'Auction Lot')),
          el('button.btn.primary', { onclick: () => MUI.openSellModal() }, '+ ' + L('Anunciar Carta', 'List Card'))
        )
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
                el('div', el('small.muted', L(`Anunciado por `, `Listed at `) + G.fmtN(l.price) + ' 👑 · ' + L('Valor justo hoje: ', 'Fair today: ') + G.fmtN(q.price) + ' 👑'))
              ),
              el('button.btn.small', {
                onclick: () => {
                  const np = prompt(L(`Novo preço em ${CR()}:`, `New price in ${CR()}:`), String(q.price));
                  if (np && Number(np) >= 25) { G.Market.updateMyListingPrice(l.id, Number(np)); G.ui.toast(L('Preço atualizado!', 'Price updated!')); if (_redrawCur) _redrawCur(); }
                }
              }, L('Editar preço', 'Edit price')),
              el('button.btn.small.ghost', {
                onclick: () => { G.Market.cancelMyListing(l.id); G.ui.toast(L('Anúncio cancelado. Carta devolvida à coleção.', 'Listing cancelled. Card returned.')); if (_redrawCur) _redrawCur(); }
              }, L('Cancelar', 'Cancel'))
            ),
            offers.length ? el('div.col', { style: { marginTop: '.55rem', gap: '.45rem' } }, offers.map((off) => el('div.mkt-offer-row',
              el('div.grow',
                el('b', off.buyer.name + ' · ' + G.fmtN(off.price) + ' ' + CR()),
                el('small.muted', off.status === 'waiting_buyer'
                  ? L(`⏳ Aguardando resposta à contraproposta de ${G.fmtN(off.yourCounter)} (${fmtEta(off.nextReplyAt)})`, `⏳ Waiting for reply to ${G.fmtN(off.yourCounter)} (${fmtEta(off.nextReplyAt)})`)
                  : (off.history[0] ? off.history[0].text : ''))
              ),
              off.status === 'pending' ? el('div.row', { style: { gap: '.3rem' } },
                el('button.btn.small.gilded', {
                  onclick: () => {
                    const r = G.Market.respondBuyerOffer(l.id, off.id, 'accept');
                    if (r.ok) { G.audio.play('coin'); G.ui.toast(L(`Vendida! +${G.fmtN(r.net)} ${CR()}.`, `Sold! +${G.fmtN(r.net)} ${CR()}.`)); if (_redrawCur) _redrawCur(); }
                  }
                }, L('Aceitar', 'Accept')),
                el('button.btn.small', { onclick: () => openCounterModal(l, off) }, L('Contra', 'Counter')),
                el('button.btn.small.ghost', { onclick: () => { G.Market.respondBuyerOffer(l.id, off.id, 'reject'); if (_redrawCur) _redrawCur(); } }, '✕')
              ) : null
            ))) : el('small.muted', { style: { marginTop: '.4rem', display: 'block' } }, L('⏳ Em vitrine — compradores avaliam nas próximas horas e você será notificado.', '⏳ Live on market — buyers review over the coming hours and you’ll be notified.'))
          );
        }))
        : el('div.mkt-empty', el('p.muted', L('Você não tem anúncios ativos no momento.', 'You have no active listings right now.'))),
      sold.length ? el('div.mkt-box',
        el('h3', L('Vendas concluídas recentes', 'Recent completed sales')),
        sold.map((l) => el('div.li',
          el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(G.CARDS[l.cardId].art)})` } }),
          el('div.grow', el('b', G.L(G.CARDS[l.cardId].name)), el('small.muted', ' · ' + L('comprada por ', 'bought by ') + (l.soldTo || '—'))),
          el('b.gold', '+' + G.fmtN(l.soldNet || l.soldPrice) + ' 👑')
        ))
      ) : null
    );
  }

  // ---------- Mesa de Troca Personalizada ao Vivo (volta em Coroas) ----------
  MUI.openLiveTradeTable = function (baseTrade) {
    const owned = G.Prog.collectible().filter((id) => G.Prog.own(id) > 0);
    if (!owned.length) { G.ui.toast(L('Você precisa de cartas na coleção para trocar.', 'You need cards in your collection to trade.')); return; }
    const allIds = G.Prog.collectible();
    let offerId = baseTrade && G.Prog.own(baseTrade.wantCards[0]) > 0 ? baseTrade.wantCards[0] : owned[0];
    let wantId = baseTrade ? baseTrade.offerCards[0] : (allIds.find((id) => id !== offerId && G.Prog.own(id) === 0) || allIds[0]);
    let offerCrowns = baseTrade ? (baseTrade.wantCrowns || 0) : 0;
    let wantCrowns = baseTrade ? (baseTrade.offerCrowns || 0) : 0;
    const trader = baseTrade ? baseTrade.trader : { name: G.Prog.fakes[Math.floor(Math.random() * G.Prog.fakes.length)].name, avatar: 'h2_09', mood: 'firm' };
    let statusMsg = L('Monte a proposta e clique em "Enviar para Avaliação" para negociar ao vivo!', 'Build your offer and tap "Send to Evaluate" to negotiate live!');
    let accepted = false, thinking = false, m;

    const wrap = el('div.col');
    const draw = () => {
      const vGive = G.Market.quote(offerId).price + offerCrowns;
      const vGet = G.Market.quote(wantId).price + wantCrowns;
      const balPct = G.clamp(Math.round((vGive / Math.max(1, vGive + vGet)) * 100), 10, 90);

      const selOffer = renderCardPickTrigger(offerId, L('Trocar', 'Change'), () => {
        MUI.openCardPickerModal({
          ids: owned,
          selectedId: offerId,
          title: L('Minhas Cartas — Carta que Você Oferece', 'My Cards — Card You Offer'),
          showOwned: true,
          onPick: (id) => { offerId = id; accepted = false; draw(); }
        });
      });
      const selWant = renderCardPickTrigger(wantId, L('Trocar', 'Change'), () => {
        MUI.openCardPickerModal({
          ids: allIds,
          selectedId: wantId,
          title: L('Catálogo — Carta que Você Deseja', 'Catalog — Card You Want'),
          showOwned: false,
          onPick: (id) => { wantId = id; accepted = false; draw(); }
        });
      });

      const inpOC = el('input', { type: 'number', min: 0, step: 5, value: String(offerCrowns) });
      inpOC.addEventListener('change', () => { offerCrowns = Math.max(0, Number(inpOC.value) || 0); accepted = false; draw(); });
      const inpWC = el('input', { type: 'number', min: 0, step: 5, value: String(wantCrowns) });
      inpWC.addEventListener('change', () => { wantCrowns = Math.max(0, Number(inpWC.value) || 0); accepted = false; draw(); });

      G.fill(wrap,
        el('div.row', { style: { gap: '.6rem', alignItems: 'center' } },
          el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(trader.avatar)})`, borderRadius: '50%' } }),
          el('div.grow', el('b', trader.name), el('div', el('small.muted', '🟢 ' + L('Na mesa de troca ao vivo', 'In live trade room'))))
        ),
        el('div.mkt-trade-cols',
          el('div.mkt-tside',
            el('h4', L('Você oferece', 'You offer')),
            el('div.field', selOffer),
            el('div.field', el('label', L(`+ Volta em ${CR()} (você dá)`, `+ ${CR()} boot (you give)`)), inpOC),
            el('small.gold', L('Total: ', 'Total: ') + G.fmtN(vGive) + ' ' + CR())
          ),
          el('div.mkt-tside',
            el('h4', L('Você recebe', 'You receive')),
            el('div.field', selWant),
            el('div.field', el('label', L(`+ Volta em ${CR()} (você pede)`, `+ ${CR()} boot (you ask)`)), inpWC),
            el('small.gold', L('Total: ', 'Total: ') + G.fmtN(vGet) + ' ' + CR())
          )
        ),
        el('div.col', { style: { gap: '.25rem' } },
          el('div.row', { style: { justifyContent: 'space-between' } }, el('small.muted', L('Equilíbrio da troca', 'Trade balance')), el('small.muted', `${balPct}% / ${100 - balPct}%`)),
          el('div.bar', el('i', { style: { width: balPct + '%' } }))
        ),
        el('div.mkt-chat', el('div.mkt-msg.seller', el('small.muted', trader.name), el('div', thinking ? L('✍️ Analisando valores de mercado...', '✍️ Checking market values...') : statusMsg))),
        el('div.row.wrap', { style: { justifyContent: 'flex-end', gap: '.5rem' } },
          !accepted
            ? el('button.btn.primary', {
              disabled: thinking || offerId === wantId,
              onclick: () => {
                thinking = true; draw();
                setTimeout(() => {
                  thinking = false;
                  const ev = G.Market.evaluateLiveTrade([offerId], offerCrowns, [wantId], wantCrowns, { mood: baseTrade ? baseTrade.mood : 'firm' });
                  statusMsg = ev.msg;
                  if (ev.decision === 'accept') { accepted = true; G.audio.play('rare'); }
                  else if (ev.decision === 'counter') { offerCrowns = ev.counterOfferCrowns; G.audio.play('ui'); }
                  draw();
                }, 1400 + Math.floor(Math.random() * 1400));
              }
            }, L('Enviar para Avaliação', 'Send to Evaluate'))
            : el('button.btn.gilded', {
              onclick: () => {
                const r = G.Market.commitLiveTrade([offerId], offerCrowns, [wantId], wantCrowns, trader.name);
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

  MUI.openPostTradeModal = function () {
    const owned = G.Prog.collectible().filter((id) => G.Prog.own(id) > 0);
    if (!owned.length) { G.ui.toast(L('Sem cartas disponíveis para oferecer.', 'No cards available to offer.')); return; }
    const allIds = G.Prog.collectible();
    let offerId = owned[0];
    let wantId = allIds.find((id) => id !== offerId && G.Prog.own(id) === 0) || allIds[1];
    let offerCrowns = 0, wantCrowns = 0, m;
    const box = el('div.col');
    const draw = () => {
      const selO = renderCardPickTrigger(offerId, L('Trocar', 'Change'), () => {
        MUI.openCardPickerModal({
          ids: owned,
          selectedId: offerId,
          title: L('Minhas Cartas — Carta que Você Oferece', 'My Cards — Card You Offer'),
          showOwned: true,
          onPick: (id) => { offerId = id; draw(); }
        });
      });
      const selW = renderCardPickTrigger(wantId, L('Trocar', 'Change'), () => {
        MUI.openCardPickerModal({
          ids: allIds,
          selectedId: wantId,
          title: L('Catálogo — Carta que Você Procura', 'Catalog — Card You Want'),
          showOwned: false,
          onPick: (id) => { wantId = id; draw(); }
        });
      });
      const iOC = el('input', { type: 'number', min: 0, step: 5, value: String(offerCrowns) });
      iOC.addEventListener('input', () => { offerCrowns = Math.max(0, Number(iOC.value) || 0); });
      const iWC = el('input', { type: 'number', min: 0, step: 5, value: String(wantCrowns) });
      iWC.addEventListener('input', () => { wantCrowns = Math.max(0, Number(iWC.value) || 0); });
      G.fill(box,
        el('div.field', el('label', L('Carta que você oferece', 'Card you offer')), selO),
        el('div.field', el('label', L(`Volta em ${CR()} que você dá (opcional)`, `${CR()} boot you give (optional)`)), iOC),
        el('div.field', el('label', L('Carta que você procura', 'Card you want')), selW),
        el('div.field', el('label', L(`Volta em ${CR()} que você pede (opcional)`, `${CR()} boot you ask (optional)`)), iWC),
        el('button.btn.primary', {
          onclick: () => {
            const r = G.Market.postMyTrade(offerId, offerCrowns, wantId, wantCrowns);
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

  // ---------- ABA 5: TROCAS ----------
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
            el('div.grow', el('b', G.L(oc.name) + (tr.offerCrowns ? ` +${G.fmtN(tr.offerCrowns)} 👑` : '') + '  ⇄  ' + G.L(wc.name) + (tr.wantCrowns ? ` +${G.fmtN(tr.wantCrowns)} 👑` : ''))),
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
      if (!open.length) { G.fill(listEl, el('div.mkt-empty', el('p.muted', L('Nenhuma troca pronta com esse filtro. Use a Mesa de Troca ao Vivo ou publique seu pedido!', 'No open trades match. Use the Live Trade Table or post your own request!')))); return; }
      G.fill(listEl, ...open.map((tr) => {
        const oc = G.CARDS[tr.offerCards[0]], wc = G.CARDS[tr.wantCards[0]];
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
              tr.offerCrowns ? el('small.gold', '+' + G.fmtN(tr.offerCrowns) + ' ' + CR()) : null
            ),
            el('span.mkt-swap-ic', { html: G.ICON.swap }),
            el('div.mkt-tritem', { onclick: () => MUI.openCardIntel(wc.id) },
              el('small.muted', L('Procura', 'Seeks')),
              el('div.row', el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(wc.art)})` } }), el('b', G.L(wc.name))),
              tr.wantCrowns ? el('small.gold', '+' + G.fmtN(tr.wantCrowns) + ' ' + CR()) : null
            )
          ),
          el('div.row', { style: { gap: '.4rem', marginTop: '.55rem' } },
            el('button.btn.small.gilded.grow', {
              disabled: !haveWant || (G.Prog.d.crowns || 0) < (tr.wantCrowns || 0),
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
      el('div.row.wrap', { style: { gap: '.45rem' } }, el('div.field.grow', iWant), el('div.field.grow', iOffer)),
      listEl
    );
  }

  // ---------- ABA 6: LIMPAR COLEÇÃO (CONVERTER FRAGMENTOS EM COROAS OU ESSÊNCIA) ----------
  function renderClean() {
    const sum = G.Prog.excessFragSummary();
    return el('div.col', { style: { gap: '.8rem' } },
      el('div.mkt-clean-hero',
        el('div.col.grow', { style: { gap: '.2rem' } },
          el('h3', L('Conversão de Fragmentos Excedentes', 'Excess Fragment Conversion')),
          el('p.muted', L('Escolha se prefere converter seus fragmentos excedentes em Coroas (para Mercado e Leilões) ou em Essência (para abrir Boosters no Santuário)!', 'Choose whether to convert your surplus fragments into Crowns (Market & Auctions) or Essence (Sanctum Boosters)!')),
          el('small.muted', L(`Coroas: C 2 · U 5 · R 12 · E 25 · L 50  |  Essência: C 1 · U 2 · R 4 · E 8 · L 15`, `Crowns: C 2 · U 5 · R 12 · E 25 · L 50  |  Essence: C 1 · U 2 · R 4 · E 8 · L 15`))
        ),
        el('div.col', { style: { alignItems: 'flex-end', gap: '.4rem' } },
          el('div.row.wrap', { style: { gap: '.4rem' } },
            el('button.btn.small.gilded', {
              disabled: !sum.totalFrags,
              onclick: () => {
                const r = G.Prog.convertAllExcessFrags('crowns');
                if (!r) return;
                G.audio.play('coin');
                G.ui.toast(L(`Convertidos ${G.fmtN(r.frags)} frag. em +${G.fmtN(r.crowns)} ${CR()}!`, `Converted ${G.fmtN(r.frags)} frag. into +${G.fmtN(r.crowns)} ${CR()}!`));
                if (G.Notif) G.Notif.refreshBadges();
                if (_redrawCur) _redrawCur();
              }
            }, L(`Tudo em ${CR()} (+${G.fmtN(sum.totalCrowns)})`, `All to ${CR()} (+${G.fmtN(sum.totalCrowns)})`)),
            el('button.btn.small', {
              disabled: !sum.totalFrags,
              onclick: () => {
                const r = G.Prog.convertAllExcessFrags('shards');
                if (!r) return;
                G.audio.play('coin');
                G.ui.toast(L(`Convertidos ${G.fmtN(r.frags)} frag. em +${G.fmtN(r.ess)} ${ES()}!`, `Converted ${G.fmtN(r.frags)} frag. into +${G.fmtN(r.ess)} ${ES()}!`));
                if (G.Notif) G.Notif.refreshBadges();
                if (_redrawCur) _redrawCur();
              }
            }, L(`Tudo em ${ES()} (+${G.fmtN(sum.totalEss)})`, `All to ${ES()} (+${G.fmtN(sum.totalEss)})`))
          ),
          el('button.btn.small.ghost', { onclick: () => MUI.openExchangeModal() }, '👑 ' + L(`Abrir Câmbio (${ES()} → ${CR()})`, `Open Exchange (${ES()} → ${CR()})`))
        )
      ),
      sum.items.length
        ? el('div.list', sum.items.map((it) => {
          const c = G.CARDS[it.id];
          return el('div.li',
            el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(c.art)})` }, onclick: () => MUI.openCardIntel(it.id) }),
            el('div.grow',
              el('div.row', { style: { gap: '.3rem' } }, el('i.rar.' + c.rarity), el('b', G.L(c.name))),
              el('small.muted', (it.full ? L('Estoque cheio', 'Max copies') : L('Sobra acima do limite', 'Surplus over cap')) + ` · ${it.excess} frag.`)
            ),
            el('div.row', { style: { gap: '.35rem' } },
              el('button.btn.small.gilded', {
                onclick: () => {
                  const r = G.Prog.convertExcessFrags(it.id, 'crowns');
                  if (!r) return;
                  G.audio.play('coin'); G.ui.toast(`+${G.fmtN(r.crowns)} ${CR()}`);
                  if (G.Notif) G.Notif.refreshBadges();
                  if (_redrawCur) _redrawCur();
                }
              }, '+' + G.fmtN(it.crowns) + ' 👑'),
              el('button.btn.small', {
                onclick: () => {
                  const r = G.Prog.convertExcessFrags(it.id, 'shards');
                  if (!r) return;
                  G.audio.play('coin'); G.ui.toast(`+${G.fmtN(r.ess)} ${ES()}`);
                  if (G.Notif) G.Notif.refreshBadges();
                  if (_redrawCur) _redrawCur();
                }
              }, '+' + G.fmtN(it.ess) + ' ' + ES())
            )
          );
        }))
        : el('div.mkt-empty', el('p.muted', L('Nenhum fragmento excedente no momento! Quando você tiver fragmentos de cartas com estoque cheio, eles aparecerão aqui.', 'No excess fragments right now! Fragments from maxed cards will appear here.')))
    );
  }

  // ---------- ABA 7: BANCO DE VALCOROA (Empréstimos com Garantia, Parcelamento em Essência & Câmbio) ----------
  let _loanColl = [];
  let _loanCrowns = 500;
  let _loanInst = 3;

  function renderBank() {
    const bk = G.Market.bankState();
    const activeLoans = bk.loans.filter((l) => l.status === 'active' || l.status === 'late');
    const totalDebt = activeLoans.reduce((s, l) => s + (l.remainingEss || 0), 0);
    const pledgedTotal = activeLoans.reduce((s, l) => s + (l.collateral || []).length, 0);
    const scorePct = Math.round(((bk.creditScore - 300) / 650) * 100);
    const scoreLabel = bk.creditScore >= 780 ? L('Excelente (−4% juros)', 'Excellent (−4% rate)')
      : bk.creditScore >= 600 ? L('Regular', 'Good')
        : L('Baixo (+6% juros)', 'Low (+6% rate)');

    // Filtra cartas livres para garantia
    const freeCards = G.Prog.collectible().filter((id) => G.Market.freeOwned(id) > 0);
    const selCounts = {};
    _loanColl = _loanColl.filter((id) => {
      selCounts[id] = (selCounts[id] || 0) + 1;
      return G.Market.freeOwned(id) >= selCounts[id];
    });
    const availForColl = freeCards.filter((id) => G.Market.freeOwned(id) > (_loanColl.filter((x) => x === id).length));
    const qLoan = G.Market.loanQuote(_loanColl, _loanCrowns, _loanInst);
    if (qLoan.maxLoan >= 200 && _loanCrowns > qLoan.maxLoan) _loanCrowns = qLoan.maxLoan;

    const amtInp = el('input', { type: 'number', min: 200, max: Math.max(200, qLoan.maxLoan), step: 10, value: String(Math.max(200, Math.min(_loanCrowns, Math.max(200, qLoan.maxLoan)))) });
    amtInp.addEventListener('change', () => { _loanCrowns = Math.max(200, Number(amtInp.value) || 200); if (_redrawCur) _redrawCur(); });

    const exInp = el('input', { type: 'number', min: 20, step: 20, value: '200', style: { maxWidth: '140px' } });
    const exDetail = el('div.mkt-sellhint', { style: { marginTop: '.45rem' } });
    const updEx = () => {
      const b = G.Prog.exchangeBreakdown(Number(exInp.value) || 0);
      G.fill(exDetail,
        el('b.gold', `${G.fmtN(b.gross)} ${ES()}  →  ${G.fmtN(b.net)} ${CR()} ` + L('líquidas', 'net')),
        el('small.muted', L(`Juros (32%): −${G.fmtN(b.interest)} · Imposto Territorial (10%): −${G.fmtN(b.taxTerr)} · Imposto Federal (8%): −${G.fmtN(b.taxFed)}`, `Interest (32%): −${G.fmtN(b.interest)} · Territorial Tax (10%): −${G.fmtN(b.taxTerr)} · Federal Tax (8%): −${G.fmtN(b.taxFed)}`))
      );
    };
    exInp.addEventListener('input', updEx);
    updEx();

    return el('div.col', { style: { gap: '.85rem' } },
      bk.restricted ? el('div.tip.bad', L('⚠️ CONTA RESTRITA: Há parcela(s) em atraso. Leilões e novos créditos estão bloqueados; após 48h de atraso o Banco executa e vende as cartas em garantia!', '⚠️ ACCOUNT RESTRICTED: Overdue installment(s). Auctions and new credit are blocked; after 48h overdue the Bank seizes and sells collateral cards!')) : null,
      el('div.stats',
        el('div.stat', el('b', String(bk.creditScore)), el('span', L('Score · ', 'Score · ') + scoreLabel)),
        el('div.stat', el('b', G.fmtN(totalDebt)), el('span', L(`Dívida total (${ES()})`, `Total debt (${ES()})`))),
        el('div.stat', el('b', String(activeLoans.length) + '/2'), el('span', L('Empréstimos ativos', 'Active loans'))),
        el('div.stat', el('b', String(pledgedTotal)), el('span', L('Cartas penhoradas', 'Pledged cards')))
      ),
      el('div.bar', el('i', { style: { width: scorePct + '%' } })),

      // Empréstimos ativos
      el('div.mkt-box',
        el('h3', '🏛️ ' + L('Gestão de Empréstimos Ativos', 'Active Loans Management')),
        activeLoans.length
          ? el('div.col', { style: { gap: '.6rem' } }, activeLoans.map((ln) => {
            const late = ln.status === 'late';
            const nextPay = Math.min(ln.remainingEss, ln.perInstallment);
            const payoff = Math.max(10, Math.round(ln.remainingEss * 0.90));
            return el('div.mkt-lcard' + (late ? '.auc-card.live' : ''),
              el('div.row', { style: { justifyContent: 'space-between', flexWrap: 'wrap', gap: '.4rem' } },
                el('b', L(`Contrato de ${G.fmtN(ln.crownsPrincipal)} ${CR()}`, `Loan of ${G.fmtN(ln.crownsPrincipal)} ${CR()}`)),
                el('span.mkt-deal.' + (late ? 'hi' : 'fair'), late ? L('EM ATRASO (+10% multa)', 'OVERDUE (+10% fine)') : L(`Vence ${fmtTime(ln.nextDueAt)}`, `Due ${fmtTime(ln.nextDueAt)}`))
              ),
              el('small.muted', L(`Parcelas: ${ln.paidCount}/${ln.installments} · Saldo devedor: ${G.fmtN(ln.remainingEss)} ${ES()} · Próxima parcela: ${G.fmtN(nextPay)} ${ES()}`, `Installments: ${ln.paidCount}/${ln.installments} · Balance: ${G.fmtN(ln.remainingEss)} ${ES()} · Next: ${G.fmtN(nextPay)} ${ES()}`)),
              ln.collateral && ln.collateral.length ? el('div.auc-thumbs', ln.collateral.map((cid, idx) => el('div.auc-th', { title: L('Clique para liquidar esta garantia e abater dívida', 'Tap to liquidate collateral and reduce debt') },
                el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(G.CARDS[cid].art)})` } }),
                el('small', G.L(G.CARDS[cid].name)),
                el('button.btn.small.ghost', {
                  style: { minHeight: '24px', padding: '0 .35em', fontSize: '.7rem' },
                  onclick: async () => {
                    if (await G.ui.confirm(L(`Vender ${G.L(G.CARDS[cid].name)} ao Banco (85% da cotação) para abater a dívida?`, `Sell ${G.L(G.CARDS[cid].name)} to Bank (85% value) to pay down debt?`))) {
                      const r = G.Market.liquidateCollateral(ln.id, idx);
                      if (r.ok) { G.audio.play('coin'); G.ui.toast(L(`Garantia liquidada! −${G.fmtN(r.essCredit)} ${ES()} na dívida.`, `Collateral sold! −${G.fmtN(r.essCredit)} ${ES()} debt.`)); if (_redrawCur) _redrawCur(); }
                    }
                  }
                }, L('Vender', 'Sell'))
              ))) : null,
              el('div.row.wrap', { style: { gap: '.4rem', marginTop: '.55rem' } },
                el('button.btn.small.gilded.grow', {
                  disabled: (G.Prog.d.shards || 0) < nextPay,
                  onclick: () => {
                    const r = G.Market.payLoanInstallment(ln.id);
                    if (!r.ok) { G.ui.toast(r.err); return; }
                    G.audio.play('coin');
                    G.ui.toast(r.finished ? L('Empréstimo quitado! Garantias liberadas.', 'Loan paid off! Collateral released.') : L(`Parcela paga (−${G.fmtN(r.paid)} ${ES()})!`, `Installment paid (−${G.fmtN(r.paid)} ${ES()})!`));
                    if (_redrawCur) _redrawCur();
                  }
                }, L(`Pagar Parcela (${G.fmtN(nextPay)} ${ES()})`, `Pay Installment (${G.fmtN(nextPay)} ${ES()})`)),
                el('button.btn.small.grow', {
                  disabled: (G.Prog.d.shards || 0) < payoff,
                  onclick: () => {
                    const r = G.Market.payOffLoan(ln.id);
                    if (!r.ok) { G.ui.toast(r.err); return; }
                    G.audio.play('coin'); G.ui.toast(L(`Contrato quitado com 10% de desconto! Garantias liberadas.`, `Paid off with 10% discount! Collateral released.`));
                    if (_redrawCur) _redrawCur();
                  }
                }, L(`Quitar Tudo (${G.fmtN(payoff)} ${ES()})`, `Pay Off All (${G.fmtN(payoff)} ${ES()})`))
              )
            );
          }))
          : el('small.muted', L('Nenhum empréstimo ativo no momento. Seu nome está limpo em Valcoroa.', 'No active loans right now. Your credit is clean in Valcrown.'))
      ),

      // Solicitar novo empréstimo
      el('div.mkt-box',
        el('h3', '📜 ' + L('Solicitar Empréstimo de Coroas (com Garantia)', 'Request Crowns Loan (Collateralized)')),
        el('p.muted', { style: { fontSize: '.86rem', margin: '0 0 .5rem' } }, L('Receba Coroas na hora deixando 1 a 4 cartas como garantia. O pagamento é parcelado em Essência (1 parcela por dia). Em caso de não pagamento, há multa, restrição e venda forçada das garantias.', 'Receive Crowns immediately by pledging 1–4 cards. Repay in Essence installments (1 per day). Non-payment triggers fines, restrictions, and forced collateral sale.')),
        el('div.row', { style: { gap: '.4rem', marginBottom: '.45rem' } },
          el('button.btn.small.gilded', {
            disabled: _loanColl.length >= 4 || !availForColl.length,
            onclick: () => MUI.openCardPickerModal({
              ids: availForColl,
              title: L('Minhas Cartas Livres — Escolher Garantia', 'My Free Cards — Choose Collateral'),
              showOwned: true,
              onPick: (id) => { if (_loanColl.length < 4) { _loanColl.push(id); if (_redrawCur) _redrawCur(); } }
            })
          }, '+ ' + L(`Escolher Carta para Penhorar (${_loanColl.length}/4)`, `Pick Card to Pledge (${_loanColl.length}/4)`))
        ),
        _loanColl.length ? el('div.auc-thumbs', { style: { marginBottom: '.5rem' } }, _loanColl.map((id, idx) => el('div.auc-th',
          el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(G.CARDS[id].art)})` } }),
          el('small', G.L(G.CARDS[id].name) + ' (~' + G.fmtN(G.Market.quote(id).price) + ')'),
          el('button.btn.small.ghost', { style: { minHeight: '22px', padding: '0 .3em' }, onclick: () => { _loanColl.splice(idx, 1); if (_redrawCur) _redrawCur(); } }, '✕')
        ))) : el('small.muted', L('Adicione cartas em garantia para liberar seu limite (até 70% da cotação).', 'Add collateral cards to unlock your credit limit (up to 70% of value).')),
        el('div.row.wrap', { style: { gap: '.6rem', alignItems: 'flex-end', marginTop: '.4rem' } },
          el('div.field', el('label', L(`Valor desejado em ${CR()} (máx. ${G.fmtN(qLoan.maxLoan)})`, `Loan amount in ${CR()} (max ${G.fmtN(qLoan.maxLoan)})`)), amtInp),
          el('div.col', { style: { gap: '.25rem' } },
            el('small.muted', L(`Parcelamento em ${ES()}:`, `Installments in ${ES()}:`)),
            el('div.row', { style: { gap: '.3rem' } }, [2, 3, 4, 6].map((n) => el('button.chip' + (_loanInst === n ? '.on' : ''), { onclick: () => { _loanInst = n; if (_redrawCur) _redrawCur(); } }, `${n}×`)))
          )
        ),
        _loanColl.length && qLoan.maxLoan >= 200 ? el('div.mkt-sellhint', { style: { marginTop: '.5rem' } },
          el('b.gold', L(`Simulação: ${_loanInst}× de ${G.fmtN(qLoan.perInstallment)} ${ES()} (Total: ${G.fmtN(qLoan.totalEss)} ${ES()} · juros ${Math.round(qLoan.rate * 100)}%)`, `Preview: ${_loanInst}× of ${G.fmtN(qLoan.perInstallment)} ${ES()} (Total: ${G.fmtN(qLoan.totalEss)} ${ES()} · ${Math.round(qLoan.rate * 100)}% interest)`)),
          el('small.muted', L('As cartas penhoradas ficam bloqueadas para venda/troca até a quitação total.', 'Pledged cards cannot be sold or traded until fully repaid.'))
        ) : null,
        el('button.btn.primary', {
          style: { marginTop: '.55rem' },
          disabled: bk.restricted || !_loanColl.length || qLoan.maxLoan < 200,
          onclick: () => {
            const r = G.Market.takeLoan(_loanColl, Number(amtInp.value), _loanInst);
            if (!r.ok) { G.ui.toast(r.err); return; }
            _loanColl = [];
            G.audio.play('coin');
            G.ui.toast(L(`Empréstimo de +${G.fmtN(r.loan.crownsPrincipal)} ${CR()} creditado!`, `Loan of +${G.fmtN(r.loan.crownsPrincipal)} ${CR()} credited!`));
            if (_redrawCur) _redrawCur();
          }
        }, L('Contratar Empréstimo', 'Take Loan'))
      ),

      // Câmbio Bancário Desfavorável (Essência -> Coroas)
      el('div.mkt-box',
        el('h3', '👑 ' + L(`Compra Emergencial de ${CR()} (com Ágio Bancário)`, `Emergency ${CR()} Purchase (High Spread)`)),
        el('p.muted', { style: { fontSize: '.86rem', margin: '0 0 .5rem' } }, L(`Câmbio bancário com juros pesados (32%) + Imposto Territorial (10%) + Imposto Federal (8%) = 50% retido. Quase sempre compensa mais abrir boosters com ${ES()}!`, `Heavy banking interest (32%) + Territorial Tax (10%) + Federal Tax (8%) = 50% withheld. Opening boosters with ${ES()} is almost always better!`)),
        el('div.row.wrap', { style: { gap: '.6rem', alignItems: 'center' } },
          el('div.field', exInp),
          el('button.btn.small.gilded', {
            onclick: () => {
              const r = G.Prog.exchangeShardsToCrowns(Number(exInp.value));
              if (!r) { G.ui.toast(L('Essência insuficiente (mínimo 20).', 'Not enough Essence (min 20).')); return; }
              G.audio.play('coin'); G.ui.toast(L(`+${G.fmtN(r.got)} ${CR()} creditadas!`, `+${G.fmtN(r.got)} ${CR()} credited!`));
              if (_redrawCur) _redrawCur();
            }
          }, L(`Comprar ${CR()}`, `Buy ${CR()}`))
        ),
        exDetail
      )
    );
  }

  // ---------- ABA 8: NEGOCIAÇÃO ONLINE AO VIVO (P2P POR CÓDIGO) ----------
  let _p2pCollTab = 'mine'; // 'mine' | 'peer'
  let _p2pSearch = '';
  let _p2pJoinCode = '';

  function renderOnline() {
    const sess = G.TradeRoom && G.TradeRoom.current;
    if (!sess || sess.state === 'closed') {
      const inp = el('input', { maxlength: 6, value: _p2pJoinCode, placeholder: L('Código de 6 dígitos (ex.: E4K9P2)', '6-char code (e.g. E4K9P2)'), style: { textTransform: 'uppercase', letterSpacing: '.12em', fontWeight: '700' } });
      inp.addEventListener('input', () => { _p2pJoinCode = inp.value.toUpperCase(); });
      return el('div.col', { style: { gap: '.85rem' } },
        el('div.mkt-clean-hero',
          el('div.col.grow', { style: { gap: '.25rem' } },
            el('h3', '🌐 ' + L('Bancada de Negociação Online ao Vivo', 'Live Online Trading Bench')),
            el('p.muted', L('Conecte-se em tempo real com outro Invocador usando um código de sala! Vocês entram na mesma bancada para trocar, doar ou vender cartas, ver a coleção um do outro e acompanhar a cotação atual do Mercado.', 'Connect live with another real Summoner using a room code! Enter a shared bench to trade, gift or sell cards, inspect each other’s collections, and see live Market quotes.'))
          )
        ),
        el('div.mkt-trade-cols',
          el('div.mkt-box',
            el('h3', L('Criar Bancada (Host)', 'Create Bench (Host)')),
            el('p.muted', { style: { fontSize: '.86rem' } }, L('Gera um código único de 6 caracteres para passar ao outro jogador.', 'Generates a unique 6-character code to share with another player.')),
            el('button.btn.primary', {
              onclick: async () => {
                const s = G.TradeRoom.create();
                s.on(() => { if (_redrawCur && G.App.cur === 'market' && _tab === 'online') _redrawCur(); });
                try { await s.createRoom(); } catch (e) { G.ui.toast(L('Falha ao conectar ao servidor online.', 'Failed to connect online.')); s.close(false); }
                if (_redrawCur) _redrawCur();
              }
            }, L('Criar Sala de Negociação', 'Create Trade Room'))
          ),
          el('div.mkt-box',
            el('h3', L('Entrar por Código', 'Join by Code')),
            el('div.field', inp),
            el('button.btn.gilded', {
              style: { marginTop: '.5rem' },
              onclick: async () => {
                const s = G.TradeRoom.create();
                s.on(() => { if (_redrawCur && G.App.cur === 'market' && _tab === 'online') _redrawCur(); });
                try { await s.joinRoom(_p2pJoinCode); } catch (e) { G.ui.toast(e.message || L('Não foi possível entrar na sala.', 'Could not join room.')); s.close(false); }
                if (_redrawCur) _redrawCur();
              }
            }, L('Conectar à Bancada', 'Connect to Bench'))
          )
        )
      );
    }

    if (sess.state === 'connecting' || sess.state === 'waiting') {
      return el('div.mkt-box', { style: { textAlign: 'center', padding: '1.6rem 1rem' } },
        el('h3', sess.state === 'connecting' ? L('Conectando...', 'Connecting...') : L('Aguardando o outro Invocador...', 'Waiting for the other Summoner...')),
        sess.code ? el('div', { style: { fontSize: '2.2rem', fontFamily: 'var(--disp)', letterSpacing: '.18em', color: 'var(--gold2)', margin: '.6rem 0' } }, sess.code) : null,
        el('div.row', { style: { justifyContent: 'center', gap: '.5rem' } },
          sess.code ? el('button.btn.small.gilded', {
            onclick: async () => { try { await navigator.clipboard.writeText(sess.code); G.ui.toast(L('Código copiado!', 'Code copied!')); } catch (e) { G.ui.toast(sess.code); } }
          }, L('Copiar Código', 'Copy Code')) : null,
          el('button.btn.small.ghost', { onclick: () => { G.TradeRoom.closeCurrent(true); if (_redrawCur) _redrawCur(); } }, L('Cancelar', 'Cancel'))
        )
      );
    }

    // Conectado AO VIVO na Bancada!
    const valOf = (ids) => (ids || []).reduce((s, id) => s + (G.Market.quote(id) ? G.Market.quote(id).price : 0), 0);
    const myVal = valOf(sess.myOffer.cards) + (sess.myOffer.crowns || 0);
    const peerVal = valOf(sess.peerOffer.cards) + (sess.peerOffer.crowns || 0);
    const curHash = sess.benchHash();
    const iConfirmed = sess.myConfirmHash === curHash;
    const peerConfirmed = sess.peerConfirmHash === curHash;
    const dealType = (sess.myOffer.cards.length && !sess.peerOffer.cards.length && !sess.peerOffer.crowns) ? L('🎁 Doação (você doa)', '🎁 Gift (you give)')
      : (!sess.myOffer.cards.length && !sess.myOffer.crowns && sess.peerOffer.cards.length) ? L('🎁 Doação recebida', '🎁 Incoming gift')
        : (sess.myOffer.cards.length && !sess.peerOffer.cards.length && sess.peerOffer.crowns > 0) ? L('💰 Venda (você vende)', '💰 Sale (you sell)')
          : (!sess.myOffer.cards.length && sess.myOffer.crowns > 0 && sess.peerOffer.cards.length) ? L('💰 Compra (você compra)', '💰 Purchase (you buy)')
            : L('⇄ Troca na Bancada', '⇄ Live Bench Trade');

    const crInp = el('input', { type: 'number', min: 0, max: G.Prog.d.crowns || 0, step: 5, value: String(sess.myOffer.crowns || 0), style: { maxWidth: '130px' } });
    crInp.addEventListener('change', () => { sess.setMyOffer(sess.myOffer.cards, Number(crInp.value) || 0); });

    const chatInp = el('input', { placeholder: L('Mensagem rápida na bancada...', 'Quick message on the bench...') });
    const sendChatNow = () => { if (chatInp.value.trim()) { sess.sendChat(chatInp.value); chatInp.value = ''; } };
    chatInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendChatNow(); });

    // Coleção (minha ou do outro jogador)
    const sInp = el('input', { value: _p2pSearch, placeholder: L('Filtrar cartas por nome...', 'Filter cards by name...') });
    sInp.addEventListener('input', () => { _p2pSearch = sInp.value; drawColl(); });
    const collGrid = el('div.mkt-lgrid');
    const drawColl = () => {
      const qStr = _p2pSearch.trim().toLowerCase();
      const src = _p2pCollTab === 'mine'
        ? G.Prog.collectible().filter((id) => G.Market.freeOwned(id) > 0).map((id) => ({ id, n: G.Market.freeOwned(id) }))
        : Object.keys(sess.peerColl || {}).filter((id) => G.CARDS[id] && sess.peerColl[id] > 0).map((id) => ({ id, n: sess.peerColl[id] }));
      const filtered = src.filter((x) => !qStr || G.L(G.CARDS[x.id].name).toLowerCase().includes(qStr))
        .sort((a, b) => G.Market.quote(b.id).price - G.Market.quote(a.id).price)
        .slice(0, 40);
      if (!filtered.length) { G.fill(collGrid, el('small.muted', L('Nenhuma carta encontrada.', 'No cards found.'))); return; }
      G.fill(collGrid, ...filtered.map((x) => {
        const c = G.CARDS[x.id]; const q = G.Market.quote(x.id);
        const usedInOffer = sess.myOffer.cards.filter((id) => id === x.id).length;
        return el('div.mkt-neg-row',
          el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(c.art)})` }, onclick: () => MUI.openCardIntel(x.id) }),
          el('div.grow',
            el('div.row', { style: { gap: '.25rem' } }, el('i.rar.' + c.rarity), el('b', G.L(c.name))),
            el('small.muted', `×${x.n} · ` + L('Cotação: ', 'Quote: ') + G.fmtN(q.price) + ' 👑')
          ),
          _p2pCollTab === 'mine'
            ? el('button.btn.small.gilded', {
              disabled: sess.myOffer.cards.length >= 6 || usedInOffer >= x.n,
              onclick: () => sess.setMyOffer(sess.myOffer.cards.concat([x.id]), sess.myOffer.crowns)
            }, '+ ' + L('Bancada', 'Bench'))
            : el('button.btn.small', {
              onclick: () => sess.sendChat(L(`Tenho interesse em ${G.L(c.name)} (cotação ~${G.fmtN(q.price)} Coroas)!`, `I'm interested in ${G.L(c.name)} (quote ~${G.fmtN(q.price)} Crowns)!`))
            }, L('Pedir', 'Ask'))
        );
      }));
    };
    drawColl();

    return el('div.col', { style: { gap: '.75rem' } },
      el('div.auc-live-bar',
        el('span.auc-dot'),
        el('b', L(`Bancada Online · Sala ${sess.code}`, `Live Bench · Room ${sess.code}`)),
        el('span.grow'),
        el('small', (sess.peer && sess.peer.name) || 'Invocador'),
        el('button.btn.small.ghost', { onclick: () => { G.TradeRoom.closeCurrent(true); if (_redrawCur) _redrawCur(); } }, L('Sair', 'Leave'))
      ),
      el('div.mkt-trade-cols',
        el('div.mkt-tside',
          el('div.row', { style: { justifyContent: 'space-between' } }, el('h4', L('Você coloca na bancada', 'Your side of bench')), iConfirmed ? el('span.mkt-deal.good', '✓ ' + L('Confirmado', 'Confirmed')) : null),
          sess.myOffer.cards.length ? el('div.auc-thumbs', sess.myOffer.cards.map((id, idx) => el('div.auc-th',
            el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(G.CARDS[id].art)})` } }),
            el('small', G.L(G.CARDS[id].name) + ' (' + G.fmtN(G.Market.quote(id).price) + ')'),
            el('button.btn.small.ghost', { style: { minHeight: '22px', padding: '0 .3em' }, onclick: () => { const cp = sess.myOffer.cards.slice(); cp.splice(idx, 1); sess.setMyOffer(cp, sess.myOffer.crowns); } }, '✕')
          ))) : el('small.muted', L('Nenhuma carta adicionada (pode doar/comprar só com Coroas).', 'No cards added yet.')),
          el('div.row', { style: { gap: '.4rem', alignItems: 'center' } }, el('small.muted', CR() + ':'), crInp),
          el('b.gold', L('Total cotado: ', 'Quoted total: ') + G.fmtN(myVal) + ' 👑')
        ),
        el('div.mkt-tside',
          el('div.row', { style: { justifyContent: 'space-between' } }, el('h4', (sess.peer ? sess.peer.name : 'Invocador')), peerConfirmed ? el('span.mkt-deal.good', '✓ ' + L('Confirmado', 'Confirmed')) : null),
          sess.peerOffer.cards.length ? el('div.auc-thumbs', sess.peerOffer.cards.map((id) => el('div.auc-th', { onclick: () => MUI.openCardIntel(id) },
            el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(G.CARDS[id].art)})` } }),
            el('small', G.L(G.CARDS[id].name) + ' (' + G.fmtN(G.Market.quote(id).price) + ')')
          ))) : el('small.muted', L('Nenhuma carta colocada pelo outro jogador.', 'No cards placed by peer.')),
          el('small.muted', CR() + ': ' + G.fmtN(sess.peerOffer.crowns || 0) + ' 👑'),
          el('b.gold', L('Total cotado: ', 'Quoted total: ') + G.fmtN(peerVal) + ' 👑')
        )
      ),
      el('div.row.wrap', { style: { justifyContent: 'space-between', alignItems: 'center', padding: '.5rem .7rem', borderRadius: '.65rem', background: 'rgba(0,0,0,.28)', border: '1px solid var(--line)' } },
        el('div.col', { style: { gap: '.1rem' } },
          el('b', dealType),
          el('small.muted', L(`Diferença de cotação: ${G.fmtN(Math.abs(myVal - peerVal))} ${CR()}`, `Quote difference: ${G.fmtN(Math.abs(myVal - peerVal))} ${CR()}`))
        ),
        el('button.btn.' + (iConfirmed ? 'gilded' : 'primary'), { onclick: () => sess.toggleConfirm() }, iConfirmed ? L('Aguardando outro jogador... (Cancelar)', 'Waiting for peer... (Cancel)') : L('Confirmar Negócio', 'Confirm Deal'))
      ),
      el('div.mkt-box',
        el('div.mkt-chat', sess.chat.length ? sess.chat.map((m) => el('div.mkt-msg.' + (m.who === 'you' ? 'you' : 'seller'), el('small.muted', m.name || 'Sistema'), el('div', m.text))) : el('small.muted', L('Chat ao vivo da bancada aberto.', 'Live bench chat ready.'))),
        el('div.row', { style: { gap: '.4rem', marginTop: '.4rem' } }, el('div.field.grow', chatInp), el('button.btn.small', { onclick: sendChatNow }, L('Enviar', 'Send')))
      ),
      el('div.mkt-box',
        el('div.row.wrap', { style: { justifyContent: 'space-between', marginBottom: '.45rem' } },
          el('div.row', { style: { gap: '.35rem' } },
            el('button.chip' + (_p2pCollTab === 'mine' ? '.on' : ''), { onclick: () => { _p2pCollTab = 'mine'; drawColl(); if (_redrawCur) _redrawCur(); } }, L('Minha Coleção', 'My Collection')),
            el('button.chip' + (_p2pCollTab === 'peer' ? '.on' : ''), { onclick: () => { _p2pCollTab = 'peer'; drawColl(); if (_redrawCur) _redrawCur(); } }, L('Coleção de ', 'Collection of ') + (sess.peer ? sess.peer.name : 'Peer'))
          ),
          el('div.field', { style: { minWidth: '180px' } }, sInp)
        ),
        collGrid
      )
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
      const bk = G.Market.bankState();
      const now = Date.now();
      const liveAuc = (mk.auctions || []).filter((a) => G.Market.auctionStatus(a, now) === 'live').length;
      const pendingMine = (mk.myListings || []).reduce((acc, l) => acc + (l.status === 'active' ? (l.offers || []).filter((o) => o.status === 'pending').length : 0), 0);
      const pendingBids = (mk.myBids || []).filter((b) => b.status === 'counter').length;
      const pendingTr = (mk.myTrades || []).reduce((acc, t) => acc + (t.status === 'active' ? (t.proposals || []).filter((p) => p.status === 'pending').length : 0), 0);
      const lateLoans = bk.loans.filter((l) => l.status === 'late').length;

      const tabsDef = [
        ['dash', L('Painel', 'Dashboard'), 0],
        ['auctions', L('Leilões', 'Auctions'), liveAuc],
        ['sales', L('Comprar', 'Buy'), pendingBids],
        ['mine', L('Vender', 'Sell'), pendingMine],
        ['trades', L('Trocas', 'Trades'), pendingTr],
        ['online', L('Online P2P', 'Online P2P'), (G.TradeRoom && G.TradeRoom.current && G.TradeRoom.current.state === 'live') ? 1 : 0],
        ['bank', L('Banco', 'Bank'), lateLoans],
        ['clean', L('Limpar', 'Clean'), ex.items.length]
      ];
      const topBar = el('div.topbar',
        el('button.btn.icon.ghost', { 'aria-label': G.t('back'), html: G.ICON.back, onclick: () => G.App.go('hub') }),
        el('h2.grow', L('Mercado de Orvalon', 'Orvalon Market')),
        el('div.row',
          G.res('crown', G.fmtN(G.Prog.d.crowns || 0), CR()),
          G.res('shard', G.fmtN(G.Prog.d.shards), ES()),
          G.Notif ? G.Notif.bellButton() : null
        )
      );
      const tabsBar = el('div.tabs', tabsDef.map(([k, lb, b]) => el('button.chip' + (_tab === k ? '.on' : ''), { onclick: () => { _tab = k; draw(); } }, lb, b ? el('b.badge', String(b)) : null)));

      let body;
      if (_tab === 'dash') body = renderDash();
      else if (_tab === 'auctions') body = renderAuctions();
      else if (_tab === 'sales') body = renderSales();
      else if (_tab === 'mine') body = renderMine();
      else if (_tab === 'trades') body = renderTrades();
      else if (_tab === 'online') body = renderOnline();
      else if (_tab === 'bank') body = renderBank();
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
