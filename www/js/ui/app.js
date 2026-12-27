/* Almas de Orvalon — telas e navegação */
(function (root) {
  const G = root.G; const el = G.el; const t = (k, p) => G.t(k, p); const P = () => G.Prog.d; const I = () => G.ICON;
  const App = G.App = { cur: null };
  const scr = () => document.getElementById('screen');
  const NAV = [['hub', 'play', 'nav.play'], ['decks', 'decks', 'nav.decks'], ['collection', 'coll', 'nav.coll'], ['shop', 'shop', 'nav.shop'], ['market', 'market', 'nav.market'], ['profile', 'prof', 'nav.prof']];
  App.go = function (name, arg) {
    const prev = App.cur;
    // fecha qualquer menu dropdown aberto ao navegar
    document.querySelectorAll('.ddmenu.portal').forEach((m) => m.remove());
    // encerra sala multiplayer se sair para telas que não sejam duelo/resultado/multiplayer
    if (G.MP && G.MP.current && !['duel', 'results', 'multiplayer'].includes(name)) G.MP.closeCurrent(true);
    App.cur = name; G.click();
    const s = scr(); const old = Array.from(s.children);
    // evita clonar grids pesados de 300+ cartas para o crossfade (evita travadas na transição)
    const heavyOld = ['collection', 'deckEdit'].includes(prev);
    if (old.length && !heavyOld) {
      const ov = el('div.xfade'); ov.className = 'xfade ' + s.className;
      old.forEach((n) => ov.appendChild(n));
      document.body.appendChild(ov);
      requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add('go')));
      setTimeout(() => ov.remove(), 340);
    } else {
      s.replaceChildren();
    }
    s.className = '';
    document.body.classList.toggle('induel', name === 'duel'); document.body.classList.remove('cur-wait', 'cur-target', 'cur-hold', 'cur-attack');
    if (name !== 'duel') { G.fx.ambient(null); G.audio.music('menu'); if (G.audio.warm) G.audio.warm(['menu'].concat(G.Prog.arenasUnlocked().map((a) => 'arena_' + a.id), ['victory', 'defeat'])); if (!G.$('.bgglow')) document.body.prepend(el('div.bgglow')); }
    const fn = S[name]; const node = fn(arg);
    if (node) { node.classList.add('fadein'); s.appendChild(node); }
    if (NAV.some((n) => n[0] === name) || ['achievements', 'ranking', 'settings', 'tutorial', 'deckEdit', 'calendar', 'chronicle', 'runes', 'cup', 'multiplayer', 'news', 'market'].includes(name)) {
      s.classList.add('has-nav');
      const nav = el('nav.nav', NAV.map(([k, ic, lb]) => el('button' + ((name === k || (name === 'deckEdit' && k === 'decks') || (name === 'multiplayer' && k === 'hub')) ? '.on' : ''), { onclick: () => App.go(k) }, el('span', { html: G.ICON[ic] }), t(lb))));
      s.appendChild(nav);
    }
  };
  const S = App.S = {};
  App.tip = () => { const L = G.TIPS[G.lang] || G.TIPS.pt; return L[Math.floor(Math.random() * L.length)]; };
  const ORN = '<svg viewBox="0 0 240 20" width="230" height="18" aria-hidden="true"><path d="M0 10 H96 M144 10 H240" stroke="#c9a24e" stroke-width="1.4"/><path d="M120 1 L129 10 L120 19 L111 10 Z" fill="#f2d68d"/><circle cx="101" cy="10" r="2.6" fill="#c9a24e"/><circle cx="139" cy="10" r="2.6" fill="#c9a24e"/></svg>';
  App.logo = () => { const big = t('title.big'); return el('div.logo', el('div.orn', { html: ORN }), el('div.lsmall', t('title.small')), el('h1.lbig', { 'data-t': big }, big.split('').map((ch, i) => el('span', { style: { animationDelay: (0.15 + i * 0.07) + 's, 0s', '--i': i } }, ch))), el('div.orn.b', { html: ORN })); };
  // carregamento curto (logo pulsando + dica)
  App.loader = (ms, work) => new Promise((res) => {
    const l = el('div.loader', App.logo(), el('p.tip', App.tip())); document.body.appendChild(l);
    Promise.all([G.sleep(ms || 1200), work || null]).then(() => { l.classList.add('out'); setTimeout(() => { l.remove(); res(); }, 520); });
  });
  // carregamento de abertura (uma imagem de loading por vez)
  App.bootLoad = (next) => {
    const img = G.uiUrl('loading' + (1 + Math.floor(Math.random() * 4)));
    const bar = el('i'); const st = el('small.muted'); const steps = t('boot.steps').split('|');
    const b = el('div.boot', el('div.bart', { style: { backgroundImage: `url(${img})` } }), App.logo(), el('div.pbar', bar), st, el('p.tip', App.tip()));
    document.body.appendChild(b); try { G.audio.renderMood && G.audio.ctx && G.audio.renderMood('menu'); } catch (e) { }
    try {
      const ad = P().decks && P().decks.find((x) => x.id === P().activeDeck);
      if (ad && ad.cards) G.preloadArt(G.uniq(ad.cards.map((id) => G.CARDS[id] && G.CARDS[id].art).filter(Boolean)).slice(0, 32));
      G.preloadArena('coliseum');
    } catch (e) { }
    const total = 6200 + Math.random() * 1600; const t0 = performance.now(); let done = false;
    // curva com trechos rápidos e pausas (como um carregamento de verdade)
    const K = [[0, 0], [0.08, 0.12], [0.2, 0.18], [0.3, 0.37], [0.42, 0.41], [0.55, 0.58], [0.68, 0.63], [0.8, 0.82], [0.9, 0.9], [1, 1]];
    const curve = (p) => { for (let k = 1; k < K.length; k++) if (p <= K[k][0]) { const a = K[k - 1], c = K[k]; const u = (p - a[0]) / (c[0] - a[0]); return a[1] + (c[1] - a[1]) * (u * u * (3 - 2 * u)); } return 1; };
    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / total); const e = curve(p);
      bar.style.width = (e * 100) + '%'; st.textContent = steps[Math.min(steps.length - 1, Math.floor(p * steps.length))];
      if (p < 1) requestAnimationFrame(tick); else if (!done) { done = true; next(); b.classList.add('out'); setTimeout(() => b.remove(), 700); }
    };
    requestAnimationFrame(tick);
  };
  const back = (to) => el('button.btn.icon.ghost', { 'aria-label': t('back'), html: I().back, onclick: () => App.go(to || 'hub') });
  const resBar = () => el('div.row', G.res('shard', G.fmtN(P().shards), t('shards')), G.res('booster', G.Prog.totalPacks(), t('boosters')));
  const top = (title, to) => el('div.topbar', to !== false ? back(to) : null, el('h2.grow', title), resBar(), G.Notif ? G.Notif.bellButton() : null);
  function rankBadge(mmr) { const r = G.Prog.rankOf(mmr); return el('span.rankb', { style: { color: r.t.color } }, r.label); }

  // ---------- onboarding ----------
  S.onboard = function (step) {
    step = step || 0; const wrap = el('div.scr', el('div.scroll', el('div.onb')));
    const box = wrap.querySelector('.onb');
    const title = el('div.hub-title', App.logo());
    if (step === 0) {
      box.append(title, el('h3', 'Escolha o idioma · Choose your language'), el('div.row', el('button.btn.gilded', { onclick: () => { P().lang = 'pt'; G.lang = 'pt'; G.Prog.save(); App.go('onboard', 1); } }, 'Português (Brasil)'), el('button.btn.gilded', { onclick: () => { P().lang = 'en'; G.lang = 'en'; G.Prog.save(); App.go('onboard', 1); } }, 'English')));
    } else if (step === 1) {
      const inp = el('input', { maxlength: 18, value: P().name || '', placeholder: t('onb.namePh'), 'aria-label': t('onb.name') });
      box.append(title, el('p.lore', G.L(G.LORE)), el('div.field', { style: { width: 'min(360px,100%)' } }, el('label', t('onb.name')), inp),
        el('button.btn.primary', { onclick: () => { const v = inp.value.trim(); if (v.length < 2) { G.ui.toast(t('onb.nameShort')); return; } P().name = v; G.Prog.save(); App.go('onboard', 2); } }, t('next')));
    } else if (step === 2) {
      let sel = null; const grid = el('div.starters');
      G.STARTERS.forEach((s) => {
        const deck = G.starterDeck(s); const aff2 = s.aff2;
        const b = el('button.starter', { onclick: () => { sel = s; G.$$('.starter', grid).forEach((x) => x.classList.remove('on')); b.classList.add('on'); go.disabled = false; } },
          el('div.bg', { style: { backgroundImage: `url(${G.artUrl(s.cover)})` } }),
          el('div.in', el('h3', G.L(s.name)), el('div.row', G.orb(s.aff), G.L(G.AFF[s.aff]), '+', G.orb(aff2), G.L(G.AFF[aff2])), el('small.muted', t('onb.region', { r: G.L(G.REGIONS[Object.keys(G.REGIONS).find((k) => G.REGIONS[k].aff === s.aff)].name) }))));
        grid.appendChild(b);
      });
      const go = el('button.btn.primary', { disabled: true, onclick: () => { if (!sel) return; G.Prog.grantStarter(sel); P().onboarded = true; G.Prog.checkDaily(); G.Prog.save(); App.go('onboard', 3); } }, t('onb.take'));
      box.append(el('h2', t('onb.pick')), el('p.muted', t('onb.pickDesc')), grid, go);
    } else {
      box.append(el('h2', t('onb.ready', { n: P().name })), el('p', t('onb.readyDesc')), el('div.row.wrap', { style: { justifyContent: 'center' } },
        el('button.btn.gilded', { onclick: () => App.go('tutorial', 0) }, t('onb.learn')), el('button.btn.primary', { onclick: () => App.go('shop') }, t('onb.open')), el('button.btn', { onclick: () => App.go('hub') }, t('onb.skip'))));
    }
    return wrap;
  };

  // ---------- hub ----------
  S.hub = function () {
    const d = P(); const r = G.Prog.rankOf(d.mmr);
    const bar = el('div.topbar.hubbar',
      el('div.hub-id',
        el('button.avatar', { style: { backgroundImage: `url(${G.artUrl(d.avatar)})` }, 'aria-label': t('nav.prof'), onclick: () => App.go('profile') }),
        el('div.hub-u',
          el('div.hub-u1', el('b.lvl', d.name), rankBadge(d.mmr)),
          el('div.hub-u2', el('small.muted', t('level') + ' ' + d.level), el('div.xpbar', el('i', { style: { width: (100 * d.xp / G.Prog.xpNeed(d.level)) + '%' } }))))),
      el('div.hub-res', resBar()),
      el('div.hub-acts',
        G.Notif ? G.Notif.bellButton() : null,
        G.fullscreen && G.fullscreen.supported() ? el('button.btn.icon.ghost', { dataset: { fsbtn: '1' }, html: G.fullscreen.is() ? I().fsExit : I().fs, 'aria-label': t(G.fullscreen.is() ? 'set.fullscreenExit' : 'set.fullscreenEnter'), title: t(G.fullscreen.is() ? 'set.fullscreenExit' : 'set.fullscreenEnter'), onclick: () => G.fullscreen.toggle() }) : null,
        el('button.btn.icon.ghost', { html: I().gear, 'aria-label': t('settings'), title: t('settings'), onclick: () => App.go('settings') }),
        (window.orvalonDesktop && window.orvalonDesktop.quit) ? el('button.btn.icon.ghost.quit-btn', {
          html: I().power,
          'aria-label': G.lang === 'en' ? 'Exit game' : 'Sair do jogo',
          title: G.lang === 'en' ? 'Exit game' : 'Sair do jogo',
          onclick: async () => {
            if (await G.ui.confirm(G.lang === 'en' ? 'Exit Almas de Orvalon?' : 'Deseja sair de Almas de Orvalon?', G.lang === 'en' ? 'Exit' : 'Sair')) {
              window.orvalonDesktop.quit();
            }
          }
        }) : null));
    const latestNews = G.NEWS && G.NEWS[0];
    const hasUnreadNews = !!(latestNews && d.lastSeenNews !== latestNews.id);
    const mode = (k, art, desc, fn, badge, isUi) => el('button.mode', { onclick: fn }, el('div.bg', { style: { backgroundImage: `url(${isUi ? G.uiUrl(art) : G.artUrl(art)})`, backgroundPosition: isUi ? 'center 18%' : 'center' } }), badge ? el('span.nbadge', badge) : null, el('div.in', el('h3', t('mode.' + k)), el('small', t(desc))));
    const cta = el('button.cta', { onclick: () => App.setup('ranked') }, el('div.bg', { style: { backgroundImage: `url(${G.artUrl('h2_15')})` } }), el('div.shade'),
      el('div.in', el('h2', t('mode.ranked')), el('div.row', el('span.rankb', { style: { color: r.t.color } }, r.label), el('small.muted', d.mmr + ' ' + t('mmr'))), el('p', t('mode.rankedDesc'))));
    const sc = el('div.scroll',
      el('div.hub-title', App.logo()),
      el('div.daily', el('span.online', el('i'), t('online', { n: G.fmtN(G.Prog.onlineCount()) })), hasUnreadNews ? el('button.chip.on', { onclick: () => App.go('news') }, '✦ ' + t('news.hubChip', { t: latestNews.version })) : null, G.Updater && G.Updater.last && G.Updater.last.available ? el('button.chip.on', { onclick: () => App.openUpdateModal(G.Updater.last) }, '✦ ' + t('upd.hubChip', { v: G.Updater.last.version })) : null, G.Prog.calCanClaim() ? el('button.chip.on', { onclick: () => App.go('calendar') }, '☾ ' + t('cal.waiting')) : null, G.Prog.totalPacks() ? el('button.chip', { onclick: () => App.go('shop') }, t('hub.boostersReady', { n: G.Prog.totalPacks() })) : null),
      cta,
      el('div.modes',
        mode('news', (latestNews && latestNews.bannerArt) || 'h5_01', 'mode.newsDesc', () => App.go('news'), hasUnreadNews ? t('news.newBadge') : null),
        mode('market', 'merchant', 'mode.marketDesc', () => App.go('market'), null, true),
        mode('mp', 'h2_09', 'mode.mpDesc', () => App.go('multiplayer')),
        mode('quick', 'h2_12', 'mode.quickDesc', () => App.setup('quick')),
        mode('adv', 'h3_21', 'mode.advDesc', () => App.setup('adv')),
        mode('train', 'h3_11', 'mode.trainDesc', () => App.setup('train')),
        mode('spectate', 'h2_04', 'mode.spectateDesc', () => App.setup('spectate')),
        mode('learn', 'e2_11', 'mode.learnDesc', () => App.go('tutorial', 0)),
        mode('ranking', 'h2_01', 'mode.rankingDesc', () => App.go('ranking')),
        mode('cup', 'h2_02', 'mode.cupDesc', () => App.go('cup')),
        mode('runes', 'h2_14', 'mode.runesDesc', () => App.go('runes')),
        mode('cal', 'r1_05', 'mode.calDesc', () => App.go('calendar')),
        mode('chron', 'r1_02', 'mode.chronDesc', () => App.go('chronicle')),
        mode('ach', 'e1_25', 'mode.achDesc', () => App.go('achievements'))));
    return el('div.scr', bar, sc);
  };

  // ---------- novidades (notas de atualização + destaques de cartas) ----------
  S.news = function () {
    const list = G.NEWS || [];
    if (list.length && P().lastSeenNews !== list[0].id) {
      P().lastSeenNews = list[0].id;
      G.Prog.save();
    }
    const entries = list.map((item) => {
      const spots = (item.spotlights || []).map((sp) => {
        const artWrap = sp.uiArt
          ? el('div.ns-art', el('img.aldous-img', { src: G.uiUrl(sp.uiArt), alt: G.L(sp.title), style: { maxWidth: '156px' } }))
          : (() => {
            const cardNode = G.ui.card(sp.cardId, { w: 146 });
            cardNode.addEventListener('click', () => G.ui.zoom(sp.cardId));
            return el('div.ns-art', cardNode, el('small.muted', { style: { fontSize: '.72rem', textAlign: 'center', maxWidth: '150px' } }, t('news.tapCard')));
          })();
        return el('div.news-spot',
          artWrap,
          el('div.ns-body',
            el('h3', G.L(sp.title), sp.badge ? el('span.news-tag', G.L(sp.badge)) : null),
            el('p', G.L(sp.desc)),
            sp.points && sp.points.length ? el('ul', sp.points.map((pt) => el('li', G.L(pt)))) : null,
            sp.buttons && sp.buttons.length ? el('div.ns-btns', sp.buttons.map((b, idx) =>
              el('button.btn.small' + (idx === 0 ? '.primary' : ''), {
                onclick: () => b.nav ? App.go(b.nav[0], b.nav[1]) : G.ui.zoom(b.id)
              }, G.L(b.label))
            )) : null));
      });
      const gallery = (item.gallery && item.gallery.length) ? el('div.news-gallery',
        el('h3', { style: { color: 'var(--gold2)', fontSize: '1.15rem', marginBottom: '.35rem' } }, t('news.galleryT', { n: item.gallery.length })),
        el('div.news-tgrid', item.gallery.map((cid) => {
          const cn = G.ui.card(cid, { w: 102, grid: true });
          const cell = el('div.news-tcell', { onclick: () => G.ui.zoom(cid), title: G.cardName(cid) }, cn);
          return cell;
        }))) : null;
      return el('article.news-entry',
        el('div.news-head',
          el('span.news-ver', item.version),
          item.date ? el('span.news-date', G.L(item.date)) : null,
          item.tag ? el('span.news-tag', G.L(item.tag)) : null),
        el('h2', G.L(item.title)),
        item.bannerUi ? el('div.news-hero', { style: { backgroundImage: `url(${G.uiUrl(item.bannerUi)})`, backgroundPosition: 'center 22%' } }) : (item.bannerArt ? el('div.news-hero', { style: { backgroundImage: `url(${G.artUrl(item.bannerArt)})` } }) : null),
        el('p.news-sum', G.L(item.summary)),
        spots.length ? el('div.news-spots', spots) : null,
        gallery,
        item.whereToFind ? el('div.tip.good', el('div.col', { style: { gap: '.45rem' } },
          el('span', G.L(item.whereToFind)),
          item.ctaNav ? el('div.row', el('button.btn.small.gilded', { onclick: () => App.go(item.ctaNav[0], item.ctaNav[1]) }, G.L(item.ctaLabel || { pt: 'Abrir agora', en: 'Open now' }))) : null,
          item.shopPack ? el('div.row', el('button.btn.small.gilded', { onclick: () => App.go('shop', item.shopTab || 'theme') }, t('news.goShop'))) : null
        )) : null,
        item.highlights && item.highlights.length ? el('div',
          el('h3', { style: { color: 'var(--gold2)', fontSize: '1.15rem', marginBottom: '.25rem' } }, t('news.highlights')),
          el('ul.news-hl', item.highlights.map((h) => el('li', { html: G.L(h) })))) : null);
    });
    return el('div.scr', top(t('news.title')), el('div.scroll', el('div.news-wrap', entries)));
  };

  // ---------- preparação de partida (tela cheia imersiva) ----------
  const DECK_KIND_ORDER = ['creature', 'effect', 'trap', 'relic', 'action', 'god', 'marker', 'charge'];
  function buildDeckTypeList(cards) {
    const wrap = el('div.sdeck-types');
    DECK_KIND_ORDER.forEach((k) => {
      const ofKind = cards.filter((id) => G.CARDS[id] && G.CARDS[id].kind === k);
      if (!ofKind.length) return;
      const uniqIds = G.uniq(ofKind).sort((a, b) => G.CARD_ORDER.indexOf(a) - G.CARD_ORDER.indexOf(b));
      wrap.appendChild(el('div.sdeck-grp',
        el('div.sdeck-gh', el('span.sdeck-dot.k-' + k), el('b', G.L(G.KIND[k])), el('small', '(' + ofKind.length + ')')),
        el('div.sdeck-items', uniqIds.map((cid) => {
          const c = G.CARDS[cid];
          const n = ofKind.filter((x) => x === cid).length;
          return el('button.sdeck-item', { type: 'button', onclick: () => G.ui.zoom(cid), title: G.cardName(cid) },
            el('span.sdeck-ith', { style: { backgroundImage: `url(${G.artUrl(c.art)})` } }),
            c.aff ? el('span.pip', { style: { background: G.AFF[c.aff].color } }) : null,
            el('span.sdeck-inm', G.cardName(cid)),
            el('b.sdeck-icnt', '×' + n));
        }))));
    });
    return wrap;
  }
  function deckSummaryInfo(cards, deckId) {
    const affs = {};
    cards.forEach((id) => { const c = G.CARDS[id]; if (c && c.kind === 'creature') affs[c.aff] = (affs[c.aff] || 0) + 1; });
    const topAffs = Object.keys(affs).sort((a, b) => affs[b] - affs[a]).slice(0, 2);
    const crN = cards.filter((id) => G.CARDS[id] && G.CARDS[id].kind === 'creature').length;
    const trN = cards.filter((id) => G.CARDS[id] && G.CARDS[id].kind === 'trap').length;
    const chN = cards.filter((id) => G.CARDS[id] && G.CARDS[id].kind === 'charge').length;
    const pg = deckId ? G.Prog.runePageForDeck(deckId) : null;
    const runes = deckId ? G.Prog.runesForDeck(deckId) : [];
    return { topAffs, crN, trN, chN, pg, runes };
  }
  function specStarterDeck(starter, seedOff) {
    return G.buildDeck({ aff: starter.aff, aff2: starter.aff2, q: 0.85, seed: 202612 + (seedOff || 0) + G.STARTERS.indexOf(starter) * 97, cap: G.Prog.aiCap(), minTraps: 2 });
  }

  function formatErrText(e) {
    if (!e) return '';
    const c = e.id && G.CARDS[e.id] ? G.cardName(e.id) : '';
    const key = 'fmt.err.' + e.k;
    if (G.STR[G.lang] && G.STR[G.lang][key]) return t(key, { c, n: e.n, max: e.max });
    if (e.k === 'deckSize') return (e.n || 0) + '/40';
    if (e.k === 'copies') return `${c} (${e.n}/${e.max})`;
    if (e.k === 'markers') return t('deck.markers');
    if (e.k === 'unique') return t('deck.unique');
    return e.k;
  }

  App.openFormatRules = function (formatId) {
    const fmt = G.getFormat(formatId);
    if (!fmt) return;
    const bans = fmt.bans || [];
    const banList = bans.length
      ? el('div.fmt-bans', bans.map((cid) => {
        const c = G.CARDS[cid];
        if (!c) return null;
        const why = G.BAN_REASONS && G.BAN_REASONS[cid] ? G.L(G.BAN_REASONS[cid]) : '';
        return el('button.fmt-banitem', { type: 'button', onclick: () => G.ui.zoom(cid) },
          el('div.fmt-banth', { style: { backgroundImage: `url(${G.artUrl(c.art)})` } }),
          el('div.col.grow', { style: { textAlign: 'left', gap: '.15rem' } },
            el('div.row', el('b', G.cardName(cid)), el('span.fmt-banpill', t('deck.bannedTag'))),
            why ? el('small.muted', why) : null));
      }))
      : el('p.muted', t('rk.noBans'));
    const body = el('div.col.fmt-modal',
      el('div.row.wrap', el('span.sdeck-tag', G.L(fmt.badge)), fmt.eloBonus > 1 ? el('span.fmt-ebonus', t('rk.eloBonus', { n: Math.round((fmt.eloBonus - 1) * 100) })) : null),
      el('p', G.L(fmt.desc)),
      el('h3', t('rk.rulesHead')),
      el('ul.fmt-rlist', (fmt.rules || []).map((r) => el('li', G.L(r)))),
      el('h3', t('rk.bansHead', { n: bans.length })),
      banList);
    G.ui.modal(body, { title: G.L(fmt.name) });
  };

  App.autoBuildFormatDeck = function (formatId) {
    const fmt = G.getFormat(formatId);
    if (!fmt) return null;
    const pool = Object.assign({}, P().collection);
    // Tenta cada afinidade da coleção e escolhe a mais forte válida para o formato
    let best = null;
    G.AFF_LIST.forEach((aff, idx) => {
      const cards = G.buildDeck({ aff, aff2: null, q: 0.8, seed: (Date.now() % 99991) + idx * 31, pool, format: formatId });
      if (G.validateDeck(cards, formatId).length === 0) {
        const sc = G.deckScore(cards);
        if (!best || sc > best.sc) best = { aff, cards, sc };
      }
    });
    if (!best) return null;
    const dk = {
      id: G.Prog.newDeckId(),
      name: (G.L(fmt.short || fmt.name) + ' · ' + G.L(G.AFF[best.aff])).slice(0, 24),
      cards: best.cards,
      cover: best.cards.find((id) => G.CARDS[id] && G.CARDS[id].kind === 'creature') || 'm_06'
    };
    G.Prog.saveDeck(dk);
    return dk;
  };

  App.setup = function (mode) {
    const decks = G.Prog.validDecks();
    if (!decks.length && mode !== 'spectate') { G.ui.toast(t('setup.noDeck')); App.go('decks'); return; }
    App.go('setup', mode);
  };

  S.setup = function (mode) {
    mode = mode || 'quick';
    const d = P();
    let decks = G.Prog.validDecks();
    if (!decks.length && mode !== 'spectate') { G.ui.toast(t('setup.noDeck')); setTimeout(() => App.go('decks'), 0); return el('div.scr'); }
    const unlockedArenas = G.Prog.arenasUnlocked();
    const RANDOM_ARENA = { id: 'random', random: true, name: { pt: G.STR.pt['setup.arenaRandom'], en: G.STR.en['setup.arenaRandom'] }, desc: { pt: G.STR.pt['setup.arenaRandomDesc'], en: G.STR.en['setup.arenaRandomDesc'] } };
    let arena = (d.settings && d.settings.lastArena === 'random')
      ? RANDOM_ARENA
      : (unlockedArenas.find((a) => a.id === (d.settings && d.settings.lastArena)) || unlockedArenas[0] || G.Prog.ARENAS[0]);
    let rkFmt = mode === 'ranked' ? ((d.settings && d.settings.rkFmt && G.FORMATS[d.settings.rkFmt]) ? d.settings.rkFmt : 'standard') : null;
    let rkBo3 = mode === 'ranked' ? !!(d.settings && d.settings.rkBo3) : false;
    let deck = decks.find((x) => x.id === d.activeDeck) || decks[0] || null;
    if (mode === 'ranked' && rkFmt) {
      const legalFirst = decks.find((x) => G.validateDeck(x.cards, rkFmt).length === 0);
      if (deck && G.validateDeck(deck.cards, rkFmt).length && legalFirst) deck = legalFirst;
    }
    let deck2 = decks[1] || decks[0] || null;
    let trainTab = 0;
    let showList = true;

    // Espectador: cada lutador pode escolher Deck Padrão (com Armadilhas) OU qualquer Deck do próprio jogador
    const mkSpecOpt = (kind, ref, seedOff) => kind === 'std'
      ? { kind: 'std', id: 'std:' + ref.id, name: G.L(ref.name), cover: ref.cover, starter: ref, cards: specStarterDeck(ref, seedOff), deckId: null }
      : { kind: 'mine', id: 'mine:' + ref.id, name: ref.name, cover: ref.cover || ref.cards.find((cid) => G.CARDS[cid] && G.CARDS[cid].kind === 'creature') || 'm_06', deck: ref, cards: ref.cards.slice(), deckId: ref.id };
    const specStdA = G.STARTERS.map((s) => mkSpecOpt('std', s, 11));
    const specStdB = G.STARTERS.map((s) => mkSpecOpt('std', s, 73));
    const specMine = decks.map((dk) => mkSpecOpt('mine', dk));
    let specA = specStdA[0];
    let specB = specStdB[2] || specStdB[0];
    let specSrcA = 'std', specSrcB = 'std';
    let specTab = 0;

    const previewArenaId = () => (arena && arena.random ? (unlockedArenas[0] || G.Prog.ARENAS[0]).id : arena.id);
    const bgEl = el('div.setup-bg', { style: { backgroundImage: `url(${G.arenaUrl(previewArenaId())})` } });
    const body = el('div.setup-body');
    const footBtn = el('button.btn.primary.setup-go', {
      onclick: () => {
        if (d.settings) {
          d.settings.lastArena = arena.id;
          if (mode === 'ranked') { d.settings.rkFmt = rkFmt; d.settings.rkBo3 = rkBo3; }
        }
        if (mode === 'spectate') {
          G.Prog.save();
          App.launch('spectate', { arena, specA, specB });
        } else {
          if (mode === 'ranked' && rkFmt) {
            const errs = deck ? G.validateDeck(deck.cards, rkFmt) : [{ k: 'deckSize', n: 0 }];
            if (errs.length) { G.ui.toast(t('rk.pickLegal')); G.audio.play('error'); return; }
          }
          if (deck) d.activeDeck = deck.id;
          G.Prog.save();
          App.launch(mode, { deck, deck2, arena, format: rkFmt, bo3: rkBo3 });
        }
      }
    }, t(mode === 'ranked' ? 'setup.find' : 'setup.start'));
    const footMeta = el('div.setup-fmeta');

    const renderDeckCard = (opt, active, onPick, badgeTxt, fmtErrs) => {
      const info = deckSummaryInfo(opt.cards, opt.deckId);
      const cov = opt.cover || opt.cards.find((cid) => G.CARDS[cid] && G.CARDS[cid].kind === 'creature') || 'm_06';
      const hasErr = fmtErrs && fmtErrs.length > 0;
      return el('button.sdeck' + (active ? '.on' : '') + (hasErr ? '.illegal' : ''), { type: 'button', onclick: () => { G.click(); onPick(); render(); } },
        el('div.sdeck-cov', { style: { backgroundImage: `url(${G.artUrl(cov)})` } }),
        el('div.sdeck-info',
          el('div.sdeck-top',
            el('b.sdeck-nm', opt.name, opt.deckId && d.activeDeck === opt.deckId ? ' ★' : ''),
            fmtErrs ? el('span.sdeck-leg' + (hasErr ? '.bad' : '.ok'), hasErr ? '✗' : '✓') : null,
            badgeTxt ? el('span.sdeck-tag', badgeTxt) : null),
          el('div.sdeck-meta',
            el('span.sdeck-orbs', info.topAffs.map((a) => G.orb(a))),
            el('small.muted', `${info.crN} ${G.L(G.KIND.creature)} · ${info.trN} ${G.L(G.KIND.trap)} · ${info.chN} ${G.L(G.KIND.charge)}`)),
          hasErr
            ? el('div.sdeck-runes', el('span.sdeck-err', formatErrText(fmtErrs[0])))
            : el('div.sdeck-runes',
              info.runes.length
                ? el('span.sdeck-rbadge.on', '✦ ' + t('setup.runesPage', { p: info.pg ? info.pg.name : 'I', n: info.runes.length }))
                : el('span.sdeck-rbadge', t('setup.noRunes')))));
    };

    const render = () => {
      decks = G.Prog.validDecks();
      bgEl.style.backgroundImage = `url(${G.arenaUrl(previewArenaId())})`;
      const kids = [];

      // ---- SEÇÃO COMPETITIVA RANQUEADA (Formatos do Coliseu + Banlist + Md1/Md3) ----
      if (mode === 'ranked') {
        const curFmt = G.getFormat(rkFmt);
        const fmtGrid = el('div.fmt-grid', G.FORMAT_ORDER.map((fid) => {
          const f = G.getFormat(fid);
          const on = fid === rkFmt;
          const banN = (f.bans || []).length;
          return el('button.fmt-card' + (on ? '.on' : ''), {
            type: 'button',
            onclick: () => {
              rkFmt = fid;
              const leg = decks.find((x) => G.validateDeck(x.cards, rkFmt).length === 0);
              if (deck && G.validateDeck(deck.cards, rkFmt).length && leg) deck = leg;
              G.click(); render();
            }
          },
            el('div.fmt-ctop',
              el('span.sdeck-tag', G.L(f.badge)),
              f.eloBonus > 1 ? el('span.fmt-ebonus', '+' + Math.round((f.eloBonus - 1) * 100) + '% Elo') : null),
            el('h4', G.L(f.trialName ? f.trialName : f.name)),
            el('p', G.L(f.desc)),
            el('div.fmt-cfoot',
              el('small.muted', banN ? t('rk.banCount', { n: banN }) : t('rk.noBans').split('—')[0].trim()),
              on ? el('span.fmt-ck', '✦') : null));
        }));
        kids.push(el('section.setup-sec',
          el('div.setup-sh',
            el('div', el('h3', t('rk.fmtTitle')), el('small.muted', t('rk.fmtSub'))),
            el('button.btn.small.gilded', { type: 'button', onclick: () => App.openFormatRules(rkFmt) }, '⚖ ' + t('rk.rulesBtn'))),
          fmtGrid));

        const structGrid = el('div.bo-grid',
          el('button.bo-card' + (!rkBo3 ? '.on' : ''), { type: 'button', onclick: () => { rkBo3 = false; G.click(); render(); } },
            el('div.row', el('b', t('rk.bo1')), !rkBo3 ? el('span.fmt-ck', '✦') : null),
            el('small.muted', t('rk.bo1Desc'))),
          el('button.bo-card' + (rkBo3 ? '.on' : ''), { type: 'button', onclick: () => { rkBo3 = true; G.click(); render(); } },
            el('div.row', el('b', t('rk.bo3')), el('span.fmt-ebonus', '+35% Elo'), rkBo3 ? el('span.fmt-ck', '✦') : null),
            el('small.muted', t('rk.bo3Desc'))));
        kids.push(el('section.setup-sec',
          el('div.setup-sh', el('div', el('h3', t('rk.structTitle')))),
          structGrid));
      }

      // ---- SEÇÃO DE DECKS ----
      if (mode !== 'spectate') {
        const curDeck = (mode === 'train' && trainTab === 1) ? deck2 : deck;
        const curFmt = mode === 'ranked' ? G.getFormat(rkFmt) : null;
        const deckHead = el('div.setup-sh',
          el('div', el('h3', mode === 'train' ? t(trainTab === 0 ? 'setup.deckP1' : 'setup.deckP2') : t('setup.deck')), el('small.muted', t('setup.pickDeckSub'))),
          mode === 'train' ? el('div.row',
            el('button.chip' + (trainTab === 0 ? '.on' : ''), { onclick: () => { trainTab = 0; render(); } }, t('setup.deckP1')),
            el('button.chip' + (trainTab === 1 ? '.on' : ''), { onclick: () => { trainTab = 1; render(); } }, t('setup.deckP2')))
            : (curFmt ? el('button.btn.small.ghost', {
              type: 'button',
              onclick: () => {
                const built = App.autoBuildFormatDeck(rkFmt);
                if (!built) { G.ui.toast(t('rk.autoFail')); G.audio.play('error'); return; }
                deck = built;
                G.audio.play('charge');
                G.ui.toast(t('rk.autoBuilt', { f: G.L(curFmt.short || curFmt.name) }));
                render();
              }
            }, '✦ ' + t('rk.autoBuild', { f: G.L(curFmt.short || curFmt.name) })) : null));
        const listEl = el('div.sdeck-grid', decks.map((dk) => renderDeckCard(
          { name: dk.name, cover: dk.cover, cards: dk.cards, deckId: dk.id },
          dk === curDeck,
          () => { if (mode === 'train' && trainTab === 1) deck2 = dk; else deck = dk; },
          null,
          curFmt ? G.validateDeck(dk.cards, rkFmt) : null
        )));
        const curErrs = (curFmt && curDeck) ? G.validateDeck(curDeck.cards, rkFmt) : [];
        const info = deckSummaryInfo(curDeck.cards, curDeck.id);
        const detailBox = el('div.sdeck-det',
          el('div.sdeck-det-h',
            el('div.col', { style: { gap: '.15rem' } },
              el('b.gold', curDeck.name + ' · 40/40'),
              info.runes.length
                ? el('div.row.wrap', { style: { gap: '.25rem' } }, info.runes.map((rid) => el('span.sdeck-rchip', '✦ ' + G.L(G.RUNES[rid].name))))
                : el('small.muted', t('setup.cardsByType'))),
            el('div.row.wrap',
              curErrs.length ? el('button.btn.small.gilded', { type: 'button', onclick: () => App.go('deckEdit', { id: curDeck.id, format: rkFmt }) }, t('rk.editFmt')) : null,
              el('button.btn.small.ghost', { onclick: () => { showList = !showList; render(); } }, t(showList ? 'setup.hideList' : 'setup.viewList')))),
          curErrs.length
            ? el('div.tip.bad', { style: { marginTop: '.45rem' } },
              el('b', t('rk.illegal', { r: curErrs.slice(0, 3).map(formatErrText).join(' · ') + (curErrs.length > 3 ? ` (+${curErrs.length - 3})` : '') })))
            : null,
          showList ? buildDeckTypeList(curDeck.cards) : null);
        kids.push(el('section.setup-sec', deckHead, listEl, detailBox));
      } else {
        const curOpt = specTab === 0 ? specA : specB;
        const curSrc = specTab === 0 ? specSrcA : specSrcB;
        const setSrc = (v) => { if (specTab === 0) specSrcA = v; else specSrcB = v; render(); };
        const stdPool = specTab === 0 ? specStdA : specStdB;
        const pool = curSrc === 'mine' ? specMine : stdPool;

        const vsStrip = el('div.spec-vs',
          el('button.spec-pill' + (specTab === 0 ? '.on' : ''), { onclick: () => { specTab = 0; render(); } },
            el('span.spec-th', { style: { backgroundImage: `url(${G.artUrl(specA.cover)})` } }),
            el('div.col', { style: { gap: '1px', textAlign: 'left', minWidth: 0 } },
              el('small.muted', t('setup.archA')),
              el('b', specA.name),
              el('span.sdeck-tag', t(specA.kind === 'mine' ? 'setup.specBadgeMine' : 'setup.specBadgeStd')))),
          el('span.spec-x', 'VS'),
          el('button.spec-pill' + (specTab === 1 ? '.on' : ''), { onclick: () => { specTab = 1; render(); } },
            el('span.spec-th', { style: { backgroundImage: `url(${G.artUrl(specB.cover)})` } }),
            el('div.col', { style: { gap: '1px', textAlign: 'left', minWidth: 0 } },
              el('small.muted', t('setup.archB')),
              el('b', specB.name),
              el('span.sdeck-tag', t(specB.kind === 'mine' ? 'setup.specBadgeMine' : 'setup.specBadgeStd')))));

        const srcTabs = el('div.row.wrap', { style: { marginBottom: '.45rem' } },
          el('button.chip' + (curSrc === 'std' ? '.on' : ''), { onclick: () => setSrc('std') }, t('setup.specStd')),
          el('button.chip' + (curSrc === 'mine' ? '.on' : ''), { onclick: () => setSrc('mine') }, t('setup.specMine') + ' (' + specMine.length + ')'));

        const poolEl = pool.length
          ? el('div.sdeck-grid', pool.map((opt) => renderDeckCard(
            opt,
            opt.id === curOpt.id,
            () => { if (specTab === 0) specA = opt; else specB = opt; },
            t(opt.kind === 'mine' ? 'setup.specBadgeMine' : 'setup.specBadgeStd')
          )))
          : el('p.muted', t('setup.specNoMine'));

        const info = deckSummaryInfo(curOpt.cards, curOpt.deckId);
        const detailBox = el('div.sdeck-det',
          el('div.sdeck-det-h',
            el('div.col', { style: { gap: '.15rem' } },
              el('b.gold', curOpt.name + ' · 40/40'),
              info.runes.length
                ? el('div.row.wrap', { style: { gap: '.25rem' } }, info.runes.map((rid) => el('span.sdeck-rchip', '✦ ' + G.L(G.RUNES[rid].name))))
                : el('small.muted', t('setup.cardsByType'))),
            el('button.btn.small.ghost', { onclick: () => { showList = !showList; render(); } }, t(showList ? 'setup.hideList' : 'setup.viewList'))),
          showList ? buildDeckTypeList(curOpt.cards) : null);

        kids.push(el('section.setup-sec', vsStrip, srcTabs, poolEl, detailBox));
      }

      // ---- SEÇÃO DE ARENAS (com modo Aleatória + arte de cada arena!) ----
      const randOn = arena.id === 'random';
      const randCard = el('button.sarena.sarena-rand' + (randOn ? '.on' : ''), {
        type: 'button',
        onclick: () => { arena = RANDOM_ARENA; G.click(); render(); }
      },
        el('div.sarena-rbg'),
        el('div.sarena-shade'),
        randOn ? el('span.sarena-chk', '✦') : null,
        el('div.sarena-in',
          el('h4', '🎲 ' + G.L(RANDOM_ARENA.name)),
          el('small', G.L(RANDOM_ARENA.desc))));

      const arenaGrid = el('div.sarenas', [randCard].concat(G.Prog.ARENAS.map((a) => {
        const locked = d.level < a.lvl;
        const on = a.id === arena.id;
        return el('button.sarena' + (on ? '.on' : '') + (locked ? '.locked' : ''), {
          type: 'button',
          onclick: () => {
            if (locked) { G.ui.toast(t('setup.lockedLvl', { l: a.lvl })); G.audio.play('error'); return; }
            arena = a; G.click(); render();
          }
        },
          el('div.sarena-bg', { style: { backgroundImage: `url(${G.arenaUrl(a.id)})` } }),
          el('div.sarena-shade'),
          on ? el('span.sarena-chk', '✦') : null,
          locked ? el('span.sarena-lock', t('setup.lockedLvl', { l: a.lvl })) : null,
          el('div.sarena-in',
            el('h4', G.L(a.name)),
            a.desc ? el('small', G.L(a.desc)) : null));
      })));
      kids.push(el('section.setup-sec',
        el('div.setup-sh', el('div', el('h3', t('setup.pickArena')), el('small.muted', t('setup.pickArenaSub')))),
        arenaGrid));

      G.fill(body, ...kids);
      const rkMeta = mode === 'ranked' && rkFmt
        ? ` · ${G.L(G.getFormat(rkFmt).short || G.getFormat(rkFmt).name)} · ${rkBo3 ? 'Md3' : 'Md1'}`
        : '';
      const deckLegalOk = !(mode === 'ranked' && rkFmt && deck && G.validateDeck(deck.cards, rkFmt).length);
      footBtn.disabled = !deckLegalOk;
      G.fill(footMeta,
        el('b', mode === 'spectate' ? (specA.name + ' vs ' + specB.name) : (deck ? deck.name : '')),
        el('small.muted', (arena.random ? '🎲 ' + t('setup.arenaRandomShort') : G.L(arena.name)) + rkMeta));
    };

    render();
    const head = el('div.topbar.setup-top',
      back('hub'),
      el('div.grow', el('h2', t('mode.' + mode)), el('small.muted', t('setup.prepare'))),
      mode === 'ranked' ? rankBadge(d.mmr) : null);
    const foot = el('div.setup-foot', footMeta, footBtn);
    return el('div.scr.setup-scr', bgEl, el('div.setup-scrim'), head, el('div.scroll.setup-scroll', body), foot);
  };

  function resolveArena(ar) {
    return (ar && ar.random) ? G.Prog.pickRandomArena() : (ar || G.Prog.ARENAS[0]);
  }
  function mergeStats(acc, st) {
    if (!st) return acc;
    if (!acc) return JSON.parse(JSON.stringify(st));
    ['dmg', 'kos', 'prizes', 'actions', 'traps', 'heals', 'attacks', 'ascends', 'turns', 'charges', 'retreats', 'abilities', 'markers', 'legendKos'].forEach((k) => {
      acc[k] = (acc[k] || 0) + (st[k] || 0);
    });
    acc.maxHit = Math.max(acc.maxHit || 0, st.maxHit || 0);
    acc.maxBehind = Math.max(acc.maxBehind || 0, st.maxBehind || 0);
    ['effects', 'relics', 'creatures', 'gods'].forEach((k) => { acc[k] = (acc[k] || []).concat(st[k] || []); });
    ['kosAff', 'conds'].forEach((k) => {
      acc[k] = acc[k] || {};
      Object.keys(st[k] || {}).forEach((sub) => { acc[k][sub] = (acc[k][sub] || 0) + st[k][sub]; });
    });
    return acc;
  }

  function deckAffOf(cards) { const cnt = {}; cards.forEach((id) => { const c = G.CARDS[id]; if (c.kind === 'creature') cnt[c.aff] = (cnt[c.aff] || 0) + 1; }); return Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || 'pri'; }
  App.deckAffOf = deckAffOf;

  App.startBo3Game = function (series) {
    const arena = resolveArena(series.arenaOpt);
    const first = series.nextFirst;
    G.Duel.start({
      mode: 'ranked',
      format: series.format,
      bo3: { game: series.game, score: series.score.slice() },
      arena,
      first,
      mentor: false,
      deckAff: deckAffOf(series.me.deck),
      players: [series.me, series.oppPlayer],
      humans: [true, false],
      onFinish: (gr) => {
        series.turns += gr.turns || 0;
        series.aggSt = mergeStats(series.aggSt, gr.st);
        series.aggLostPrizes += gr.lostPrizes || 0;
        series.lastWin = gr.win;
        series.lastReason = gr.reason;
        series.lastSouls = gr.souls;
        if (gr.win === true) series.score[0]++;
        else if (gr.win === false) series.score[1]++;
        const over = series.score[0] >= 2 || series.score[1] >= 2 || series.game >= 3;
        if (over) {
          App.finishBo3Series(series, gr.reason, gr.conceded);
        } else {
          series.game++;
          // Regra de Torneio do Coliseu: quem perdeu o jogo anterior escolhe quem começa!
          series.nextFirst = gr.win === false ? 0 : gr.win === true ? 1 : null;
          App.go('bo3Inter', series);
        }
      }
    });
  };

  App.finishBo3Series = function (series, reason, conceded) {
    const win = series.score[0] > series.score[1] ? true : series.score[1] > series.score[0] ? false : null;
    const info = {
      mode: 'ranked',
      format: series.format,
      bo3: true,
      seriesScore: series.score.slice(),
      win,
      oppMmr: series.opp.mmr,
      oppName: series.opp.name,
      oppAff: series.opp.aff,
      turns: series.turns,
      st: series.aggSt || {},
      reason: reason || series.lastReason || 'prizes',
      conceded: !!conceded,
      lostPrizes: series.aggLostPrizes,
      deckAff: deckAffOf(series.me.deck)
    };
    const rewards = G.Prog.recordMatch(info);
    if (rewards.essence) setTimeout(() => G.ui.toast('✦ ' + t('ess.drop')), 1200);
    (rewards.mastery || []).forEach((x, i) => setTimeout(() => G.ui.toast(t('mas.up', { c: G.cardName(x.id), l: t('mas.lv' + x.to) })), 2000 + i * 1500));
    App.go('results', {
      mode: 'ranked',
      format: series.format,
      bo3: true,
      seriesScore: series.score.slice(),
      win,
      reason: info.reason,
      turns: series.turns,
      rewards,
      souls: series.lastSouls || null
    });
  };

  S.bo3Inter = function (series) {
    const fmt = G.getFormat(series.format);
    const prevGame = series.game - 1;
    const prevTxt = series.lastWin === true
      ? t('bo3.gameWon', { g: prevGame })
      : series.lastWin === false
        ? t('bo3.gameLost', { opp: series.opp.name, g: prevGame })
        : t('bo3.gameDraw', { g: prevGame });

    const orderBox = el('div.bo3-order');
    const drawOrder = () => {
      if (series.lastWin === false) {
        G.fill(orderBox,
          el('p', t('bo3.chooseOrder', { g: series.game })),
          el('div.row.wrap', { style: { justifyContent: 'center', gap: '.6rem' } },
            el('button.chip' + (series.nextFirst === 0 ? '.on' : ''), { type: 'button', onclick: () => { series.nextFirst = 0; G.click(); drawOrder(); } }, '☀ ' + t('bo3.goFirst')),
            el('button.chip' + (series.nextFirst === 1 ? '.on' : ''), { type: 'button', onclick: () => { series.nextFirst = 1; G.click(); drawOrder(); } }, '☾ ' + t('bo3.goSecond'))));
      } else if (series.lastWin === true) {
        G.fill(orderBox, el('p.muted', t('bo3.oppChoseFirst', { opp: series.opp.name, g: series.game })));
      } else {
        G.fill(orderBox, el('p.muted', t('bo3.coinNext', { g: series.game })));
      }
    };
    drawOrder();

    const board = el('div.bo3-board',
      el('div.bo3-side',
        el('div.avatar', { style: { width: '58px', height: '58px', backgroundImage: `url(${G.artUrl(series.me.avatar)})` } }),
        el('b', series.me.name)),
      el('div.bo3-mid',
        el('span.bo3-sc', `${series.score[0]} × ${series.score[1]}`),
        el('small.muted', t('bo3.tag', { g: series.game }))),
      el('div.bo3-side',
        el('div.avatar', { style: { width: '58px', height: '58px', backgroundImage: `url(${G.artUrl(series.opp.avatar)})` } }),
        el('b', series.opp.name)));

    const card = el('div.bo3-card',
      fmt ? el('span.sdeck-tag', G.L(fmt.name)) : null,
      el('h2', t('bo3.interTitle')),
      el('p.' + (series.lastWin === true ? 'gold' : 'muted'), { style: { fontSize: '1.05rem', fontWeight: 700 } }, prevTxt),
      board,
      orderBox,
      el('div.row.wrap', { style: { justifyContent: 'center', gap: '.7rem', marginTop: '.5rem' } },
        el('button.btn.primary', { type: 'button', onclick: () => App.startBo3Game(series) }, t('bo3.nextGame', { g: series.game })),
        el('button.btn.ghost', {
          type: 'button',
          onclick: async () => {
            if (await G.ui.confirm(t('bo3.forfeitQ'))) {
              series.score[1] = 2;
              App.finishBo3Series(series, 'concede', true);
            }
          }
        }, t('bo3.forfeit'))));

    return el('div.scr', el('div.scroll', { style: { display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.2rem' } }, card));
  };

  App.launch = async function (mode, o) {
    const d = P();
    const actualArena = resolveArena(o.arena);
    const me = { name: d.name, avatar: d.avatar, deck: o.deck ? o.deck.cards.slice() : null, mmr: d.mmr, level: d.level, runes: o.deck ? G.Prog.runesForDeck(o.deck.id) : [] };
    if (mode === 'train') return G.Duel.start({ mode, arena: actualArena, players: [Object.assign({}, me, { name: d.name + ' I' }), { name: d.name + ' II', avatar: G.CARDS[o.deck2.cover || o.deck2.cards[0]] ? (o.deck2.cover || 'h3_03') : 'h3_03', deck: o.deck2.cards.slice(), runes: G.Prog.runesForDeck(o.deck2.id) }], humans: [true, true] });
    if (mode === 'spectate') {
      const f1 = G.Prog.findOpponent('quick'), f2 = G.Prog.findOpponent('quick', f1.id);
      const sA = o.specA, sB = o.specB;
      const buildFighter = (f, sp) => {
        if (sp && sp.kind === 'mine') {
          return { name: d.name + ' · ' + sp.name, avatar: sp.cover || d.avatar, deck: sp.cards.slice(), skill: 0.88, runes: G.Prog.runesForDeck(sp.deckId) };
        }
        const st = (sp && sp.starter) || G.STARTERS[0];
        return { name: f.name, avatar: st.cover, deck: G.buildDeck({ aff: st.aff, aff2: st.aff2, q: 0.85, seed: f.seed, cap: G.Prog.aiCap(), minTraps: 2 }), skill: 0.85 };
      };
      return G.Duel.start({ mode, arena: actualArena, spectate: true, players: [buildFighter(f1, sA), buildFighter(f2, sB)], humans: [false, false] });
    }
    const opp = G.Prog.findOpponent(mode);
    if (mode === 'adv') { opp.skill = G.clamp(d.skill - 0.15, 0.1, 0.8); opp.q = G.clamp(opp.skill + 0.05, 0.2, 0.8); }
    const fmtId = mode === 'ranked' ? (o.format || 'standard') : null;
    const fmt = fmtId ? G.getFormat(fmtId) : null;
    const target = G.deckScore(me.deck) * (1 + (opp.skill - d.skill) * 0.25);
    const oppDeck = G.fairDeck({ aff: opp.aff, aff2: (fmt && fmt.monoAff) ? null : opp.aff2, q: opp.q, seed: opp.seed, cap: G.Prog.aiCap(), format: fmtId }, target);
    const oppPlayer = { name: opp.name, avatar: opp.avatar, deck: oppDeck, skill: opp.skill, mmr: opp.mmr, aff: opp.aff, level: opp.level, runes: me.runes.length ? G.AI_RUNES[opp.aff] : [] };
    if (mode === 'ranked') { await App.matchmaking(opp); d.inMatch = { mode, oppMmr: opp.mmr, format: fmtId, bo3: !!o.bo3 }; G.Prog.save(); }
    await App.versus(me, opp, mode);
    if (mode === 'ranked' && o.bo3) {
      App.startBo3Game({
        format: fmtId,
        me, opp, oppPlayer,
        arenaOpt: o.arena,
        game: 1,
        score: [0, 0],
        turns: 0,
        lastWin: null,
        nextFirst: null,
        aggSt: null,
        aggLostPrizes: 0
      });
      return;
    }
    G.Duel.start({ mode, format: fmtId, arena: actualArena, mentor: mode === 'adv', deckAff: deckAffOf(me.deck), players: [me, oppPlayer], humans: [true, false] });
  };
  App.matchmaking = (opp) => new Promise((res) => {
    const s = scr(); const box = el('div.vs', el('div.col', { style: { alignItems: 'center', textAlign: 'center' } }, App.logo(), el('h2', t('mm.searching')), el('p.muted', t('online', { n: G.fmtN(G.Prog.onlineCount()) })), el('small.muted', t('mm.ping', { n: 28 + Math.floor(Math.random() * 40) }))));
    s.appendChild(box); G.audio.play('drum');
    setTimeout(() => { box.querySelector('h2').textContent = t('mm.found'); G.audio.play('horn'); setTimeout(() => { box.remove(); res(); }, 700); }, 1300 + Math.random() * 1600);
  });
  App.versus = (me, opp, mode) => new Promise((res) => {
    const side = (p, right) => el('div.side2' + (right ? '.opp' : '.me'), el('div.big', { style: { backgroundImage: `url(${G.artUrl(p.avatar)})` } }), el('h2', p.name), el('div.row', el('small.muted', t('level') + ' ' + (p.level || 1)), mode === 'ranked' && p.mmr ? rankBadge(p.mmr) : null));
    const v = el('div.vs', side(me), el('h1', 'VS'), side(opp, true));
    scr().appendChild(v); G.audio.play('slash'); G.audio.play('drum');
    const bm = me.deck && G.Prog.deckMastery(me.deck); if (bm && bm.lv >= 1) { const sm = v.querySelector('.side2.me'); if (sm) sm.appendChild(el('div.vsm.lv' + bm.lv, el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(G.CARDS[bm.id].art)})` } }), el('span', G.cardName(bm.id) + ' · ' + t('mas.lv' + bm.lv)))); }
    setTimeout(() => { v.style.transition = 'opacity .35s'; v.style.opacity = '0'; setTimeout(() => { v.remove(); res(); }, 360); }, 2100);
  });

  // ---------- celebrações: Level Up e Subida de Elo ----------
  App.celebrateEloUp = (eloUp) => new Promise((resolve) => {
    if (!eloUp) { resolve(); return; }
    const from = eloUp.from, to = eloUp.to;
    const tc = to.t.color;
    const oldEm = App.emblem(from.t, from.div); oldEm.classList.add('cele-old');
    const newEm = App.emblem(to.t, to.div); newEm.classList.add('cele-new');
    const btn = el('button.btn.gilded.cele-btn', { onclick: close }, t('continue'));
    const ov = el('div.cele.cele-elo', { style: { '--tc': tc } },
      el('div.cele-rays'),
      el('div.cele-ring'),
      el('div.cele-card',
        el('small.cele-kicker', t(eloUp.tierUp ? 'cele.tierUp' : 'cele.eloUp')),
        el('div.cele-stage', oldEm, newEm),
        el('div.cele-trans', el('span.muted', from.label), el('b.cele-arr', '→'), el('b.cele-to', { style: { color: tc } }, to.label)),
        el('div.cele-mmr', eloUp.mmr + ' ' + t('mmr')),
        btn));
    let done = false;
    function close() {
      if (done) return; done = true;
      ov.classList.add('out');
      setTimeout(() => { ov.remove(); resolve(); }, 380);
    }
    document.body.appendChild(ov);
    G.audio.play('eloup');
    setTimeout(() => {
      ov.classList.add('phase2');
      G.fx.celebrate(innerWidth / 2, innerHeight * 0.42, [tc, '#fff3cf', '#ffffff', '#f2d68d']);
    }, 620);
  });

  App.celebrateLevelUp = (ups, levelBefore) => new Promise((resolve) => {
    if (!ups || !ups.length) { resolve(); return; }
    const last = ups[ups.length - 1];
    const totBoost = G.sum(ups, (u) => u.boosters || 0);
    const totShards = G.sum(ups, (u) => u.shards || 0);
    const hasPrem = ups.some((u) => u.premium);
    const unlockedArena = ups.map((u) => u.arena).filter(Boolean).map((id) => G.Prog.ARENAS.find((a) => a.id === id)).filter(Boolean)[0];
    const allFrags = ups.reduce((a, u) => a.concat(u.frags || []), []);
    const numEl = el('div.cele-lvnum', String(levelBefore || (last.level - 1)));
    const rewardsBox = el('div.cele-rws',
      totBoost ? el('div.cele-rw', el('span', '✦'), el('b', '+' + totBoost + ' ' + t(hasPrem ? 'cele.packsPrem' : 'boosters'))) : null,
      totShards ? el('div.cele-rw', el('span', '◆'), el('b', '+' + G.fmtN(totShards) + ' ' + t('shards'))) : null,
      allFrags.length ? el('div.cele-rw', el('span', '❖'), el('b', '+' + allFrags.length + ' ' + t('frag.label'))) : null);
    const arenaBox = unlockedArena ? el('div.cele-arena',
      el('div.cele-athumb', { style: { backgroundImage: `url(${G.arenaUrl(unlockedArena.id)})` } }),
      el('div.col', el('small.gold', t('cele.newArena')), el('b', G.L(unlockedArena.name)))) : null;
    const btn = el('button.btn.gilded.cele-btn', { onclick: close }, t('continue'));
    const ov = el('div.cele.cele-lvl',
      el('div.cele-rays'),
      el('div.cele-ring'),
      el('div.cele-card',
        el('small.cele-kicker', t('cele.levelUp')),
        el('div.cele-crest', el('div.cele-orb'), numEl),
        el('h2.cele-sub', t('level') + ' ' + last.level),
        rewardsBox,
        arenaBox,
        btn));
    let done = false;
    function close() {
      if (done) return; done = true;
      ov.classList.add('out');
      setTimeout(() => { ov.remove(); resolve(); }, 380);
    }
    document.body.appendChild(ov);
    G.audio.play('levelup');
    setTimeout(() => {
      numEl.textContent = String(last.level);
      ov.classList.add('phase2');
      G.fx.celebrate(innerWidth / 2, innerHeight * 0.4, ['#fff3cf', '#f2d68d', '#ff9a4d', '#ffffff']);
    }, 520);
  });

  // ---------- resultado ----------
  S.results = function (r) {
    const win = r.win; const d = P();
    const box = el('div.result');
    const fmtObj = r.format && G.getFormat ? G.getFormat(r.format) : null;
    box.append(
      el('h1.' + (win === true || r.winnerName ? 'win' : 'lose'), r.winnerName ? t('log.win', { name: r.winnerName }) : win === true ? t('res.win') : win === false ? t('res.lose') : t('res.draw')),
      (fmtObj || r.bo3) ? el('div.row.wrap', { style: { justifyContent: 'center', gap: '.45rem' } },
        fmtObj ? el('span.sdeck-tag', G.L(fmtObj.name)) : null,
        (r.bo3 && r.seriesScore) ? el('span.fmt-ebonus', t('bo3.seriesBadge', { a: r.seriesScore[0], b: r.seriesScore[1] })) : null) : null,
      el('p.muted', t((win === true ? 'reasonW.' : win === false ? 'reasonL.' : 'reason.') + (r.reason || 'prizes'))),
      r.souls ? el('p', t('res.souls', { a: r.souls[0], b: r.souls[1] })) : null);
    if (r.mode !== 'spectate') {
      const rw = r.rewards;
      box.append(el('div.stats', { style: { width: 'min(560px,100%)' } }, el('div.stat', el('b', '+' + rw.xp), el('span', t('xp'))), el('div.stat', el('b', '+' + rw.shards), el('span', t('shards'))), r.mode === 'ranked' ? el('div.stat', el('b', (rw.mmrDelta >= 0 ? '+' : '') + rw.mmrDelta), el('span', t('mmr'))) : null, el('div.stat', el('b', r.turns), el('span', t('turns')))));
      const xpBar = el('i', { style: { width: '0%', transition: 'width .9s cubic-bezier(.2,.8,.2,1)' } });
      const targetPct = 100 * d.xp / G.Prog.xpNeed(d.level);
      requestAnimationFrame(() => setTimeout(() => { xpBar.style.width = targetPct + '%'; }, 240));
      box.append(el('div', { style: { width: 'min(420px,100%)' } }, el('div.row', el('span.grow', t('level') + ' ' + d.level), el('small.muted', d.xp + '/' + G.Prog.xpNeed(d.level))), el('div.bar', xpBar)));
      if (r.mode === 'ranked') box.append(rankBadge(d.mmr));
      if (rw.frags && rw.frags.length) {
        box.append(el('div.col.resfrags', { style: { width: 'min(560px,100%)' } },
          el('h3', t('res.frags')),
          el('div.list', rw.frags.map((x) => {
            const c = G.CARDS[x.id]; const cur = d.frags[x.id] || 0; const need = G.Prog.CRAFT[c.rarity];
            return el('div.li', el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(c.art)})` } }),
              el('div.grow', { style: { textAlign: 'left' } }, el('b', G.L(c.name)), el('div', el('small.muted', cur + '/' + need + ' ' + t('frag.label')))),
              el('b.gold', '+' + x.n));
          }))));
      }
      rw.ups.forEach((u) => box.append(el('div.tip.good', t('res.levelUp', { l: u.level, b: u.boosters }) + (u.arena ? ' ' + t('res.arena', { n: G.L(G.Prog.ARENAS.find((a) => a.id === u.arena).name) }) : ''))));
      if (rw.ach.length) box.append(el('div.col', { style: { width: 'min(560px,100%)' } }, el('h3', t('res.ach')), rw.ach.slice(0, 8).map((a) => el('div.tip', el('b', G.L(a.n)), ' — ', G.L(a.d), ' (+' + a.sh + ')')), rw.ach.length > 8 ? el('small.muted', t('res.more', { n: rw.ach.length - 8 })) : null));
      if (rw.eloUp || (rw.ups && rw.ups.length)) {
        setTimeout(async () => {
          if (App.cur !== 'results') return;
          if (rw.eloUp) await App.celebrateEloUp(rw.eloUp);
          if (App.cur === 'results' && rw.ups && rw.ups.length) await App.celebrateLevelUp(rw.ups, rw.levelBefore);
        }, 700);
      }
    }
    const btns = el('div.row.wrap', { style: { justifyContent: 'center' } });
    if (r.mode === 'mp' && r.mp && r.mp.state !== 'closed') {
      const mp = r.mp;
      const stTxt = el('small.muted', '');
      const rmBtn = el('button.btn.primary', {
        onclick: () => {
          rmBtn.disabled = true;
          stTxt.textContent = t('mp.rematchWait');
          mp.requestRematch();
        }
      }, t('mp.rematch'));
      const offRm = mp.on('rematch', (ev) => {
        if (ev.peer && !ev.mine) { stTxt.textContent = t('mp.rematchPeer'); G.ui.toast(t('mp.rematchPeer')); }
      });
      const offSt = mp.on('start', (msg) => {
        offRm(); offSt(); offLeft();
        App.launchMPDuel(mp, msg);
      });
      const offLeft = mp.on('peerLeft', () => { rmBtn.disabled = true; stTxt.textContent = t('mp.oppLeft'); });
      btns.append(rmBtn, el('button.btn', { onclick: () => { offRm(); offSt(); offLeft(); G.MP.closeCurrent(true); App.go('hub'); } }, t('res.menu')));
      box.append(stTxt, btns);
    } else {
      btns.append(
        el('button.btn.primary', { onclick: () => r.mode === 'mp' ? App.go('multiplayer') : App.setup(r.mode === 'spectate' ? 'spectate' : r.mode) }, t('res.again')),
        el('button.btn', { onclick: () => App.go('hub') }, t('res.menu')));
      box.append(btns);
    }
    G.audio.music(win === false ? 'defeat' : 'victory');
    const isLose = win === false;
    const fxLayer = el('div.res-fx');
    if (isLose) {
      // Derrota: tumba em tempestade com flashes de trovão, chuva e gotas de sangue escorrendo (respeitando opção Gore)
      const flashEl = el('div.res-flash');
      fxLayer.append(flashEl, el('div.res-rain'));
      if (!G.goreOn || G.goreOn()) {
        const drips = [
          [43, 28, 3.6, 0.2, 34], [47, 42, 4.4, 1.4, 42], [54, 46, 3.9, 0.8, 38],
          [49, 58, 5.1, 2.3, 46], [56, 60, 4.2, 3.1, 36]
        ];
        drips.forEach(([x, y, dur, del, h]) => {
          fxLayer.appendChild(el('span.res-drip', { style: { left: x + '%', top: y + '%', height: h + 'px', animationDuration: dur + 's', animationDelay: del + 's' } }));
        });
      }
      // Flashes periódicos de trovão na tela de derrota
      const pulseThunder = () => {
        if (App.cur !== 'results' || !flashEl.isConnected) return;
        flashEl.classList.remove('go');
        void flashEl.offsetWidth;
        flashEl.classList.add('go');
        if (Math.random() < 0.65) G.audio.play('thunder');
        setTimeout(pulseThunder, 4200 + Math.random() * 4800);
      };
      setTimeout(pulseThunder, 900);
    } else {
      // Vitória: glória no Coliseu com feixes dourados e tochas piscando dinamicamente na multidão + brasas subindo
      fxLayer.append(el('div.res-rays'));
      // Posições das tochas da multidão alinhadas ao anel do Coliseu na arte victory.webp
      const torches = [
        [10, 71, 1.45, 0.0, 1.05], [19, 73, 1.75, 0.4, 0.9], [24, 73, 1.35, 0.9, 1.0],
        [35, 74, 1.6, 0.2, 1.1], [46, 75, 1.5, 0.7, 1.05], [56, 75, 1.7, 0.3, 1.0],
        [66, 74, 1.4, 1.1, 1.1], [76, 73, 1.65, 0.5, 1.0], [88, 71, 1.5, 0.8, 1.1],
        [29, 64, 1.85, 0.6, 0.72], [60, 65, 1.9, 1.2, 0.72], [87, 61, 1.55, 0.1, 0.75]
      ];
      torches.forEach(([x, y, dur, del, sc]) => {
        fxLayer.appendChild(el('span.res-torch', {
          style: { left: x + '%', top: y + '%', '--sc': sc, animationDuration: dur + 's', animationDelay: del + 's' }
        }));
      });
      for (let i = 0; i < 14; i++) {
        fxLayer.appendChild(el('span.res-ember', {
          style: {
            left: (8 + (i * 6.4) % 84) + '%',
            top: (64 + (i % 4) * 5) + '%',
            animationDuration: (2.8 + (i % 5) * 0.55) + 's',
            animationDelay: (i * 0.27) + 's'
          }
        }));
      }
      setTimeout(() => {
        if (App.cur === 'results') G.fx.celebrate(innerWidth / 2, innerHeight * 0.26, ['#fff3cf', '#ffd26a', '#ff9a3c', '#ffffff']);
      }, 360);
    }
    const bgArt = el('div.res-art', { style: { backgroundImage: `url(${G.uiUrl(isLose ? 'defeat' : 'victory')})` } });
    return el('div.scr.res-scr.' + (isLose ? 'res-lose' : 'res-win'), bgArt, fxLayer, el('div.res-scrim'), el('div.scroll.res-scroll', box));
  };

  // ---------- multiplayer online ----------
  App.launchMPDuel = async function (mp, msg) {
    const arena = G.Prog.ARENAS.find((a) => a.id === msg.arenaId) || G.Prog.ARENAS[0];
    const p0 = msg.p0, p1 = msg.p1;
    const me = mp.localP === 0 ? p0 : p1;
    const opp = mp.localP === 0 ? p1 : p0;
    await App.versus(me, opp, 'mp');
    G.Duel.start({
      mode: 'mp',
      arena,
      mp,
      localP: mp.localP,
      seed: msg.seed,
      deckAff: deckAffOf(me.deck),
      players: [p0, p1],
      humans: [mp.localP === 0, mp.localP === 1]
    });
  };

  S.multiplayer = function () {
    const d = P();
    const decks = G.Prog.validDecks();
    if (!decks.length) { G.ui.toast(t('setup.noDeck')); return S.decks(); }
    let deck = decks.find((x) => x.id === d.activeDeck) || decks[0];
    let arena = G.Prog.arenasUnlocked()[0];
    let tab = 'host';
    let session = null;
    const rootBox = el('div.col.section.mpwrap');

    const myPayload = () => ({ name: d.name || 'Invocador', avatar: d.avatar, level: d.level, mmr: d.mmr, deck: deck.cards.slice(), runes: G.Prog.runesForDeck(deck.id) });
    const chips = (list, getL, isOn, onPick) => {
      const box = el('div.row.wrap');
      const draw = () => { G.fill(box, ...list.map((x) => el('button.chip' + (isOn(x) ? '.on' : ''), { onclick: () => { onPick(x); draw(); } }, getL(x)))); };
      draw(); return box;
    };

    const renderLobby = () => {
      if (session && session.state !== 'closed') {
        const isHost = session.role === 'host';
        const codeBox = el('div.mpcode',
          el('small.muted', t('mp.roomCode')),
          el('div.code', session.code),
          el('div.row.wrap', { style: { justifyContent: 'center' } },
            el('button.btn.small.gilded', {
              onclick: async () => {
                try { await navigator.clipboard.writeText(session.code); G.ui.toast(t('mp.copied')); }
                catch (e) { G.ui.toast(t('mp.codeIs', { c: session.code })); }
              }
            }, t('mp.copy')),
            navigator.share ? el('button.btn.small', {
              onclick: () => navigator.share({ title: t('title'), text: t('mp.shareText', { c: session.code }) }).catch(() => { })
            }, t('mp.share')) : null));
        const peerCard = session.peer
          ? el('div.mppeer',
              el('div.avatar', { style: { width: '58px', height: '58px', backgroundImage: `url(${G.artUrl(session.peer.avatar || 'h3_11')})` } }),
              el('div.col.grow', el('b', session.peer.name), el('small.muted', t('level') + ' ' + (session.peer.level || 1) + (session.peer.mmr ? ' · ' + G.Prog.rankOf(session.peer.mmr).label : ''))),
              el('span.tag', t('mp.connected')))
          : el('div.mpwait', el('div.spinner'), el('p', t(isHost ? 'mp.waitGuest' : 'mp.joining')));
        const arObj = G.Prog.ARENAS.find((a) => a.id === session.arenaId) || G.Prog.ARENAS[0];
        const acts = el('div.row.wrap', { style: { justifyContent: 'center', marginTop: '.6rem' } },
          isHost ? el('button.btn.primary', { disabled: !session.peer, onclick: () => session.hostStartMatch() }, t('mp.start')) : (session.peer ? el('p.muted', t('mp.waitHostStart')) : null),
          el('button.btn.ghost', { onclick: () => { session.close(true); session = null; renderLobby(); } }, t('mp.leave')));
        G.fill(rootBox, codeBox, el('div.mpar', el('div.thumb', { style: { backgroundImage: `url(${G.arenaUrl(arObj.id)})` } }), el('span', t('setup.arena') + ': ' + G.L(arObj.name))), peerCard, acts);
        return;
      }

      const tabs = el('div.row', { style: { justifyContent: 'center' } },
        el('button.chip' + (tab === 'host' ? '.on' : ''), { onclick: () => { tab = 'host'; renderLobby(); } }, t('mp.create')),
        el('button.chip' + (tab === 'join' ? '.on' : ''), { onclick: () => { tab = 'join'; renderLobby(); } }, t('mp.join')));
      const deckPick = el('div.col', el('h3', t('setup.deck')), chips(decks, (x) => x.name, (x) => x === deck, (x) => { deck = x; }));

      if (tab === 'host') {
        const mpRand = { id: 'random', random: true, name: { pt: '🎲 ' + G.STR.pt['setup.arenaRandom'], en: '🎲 ' + G.STR.en['setup.arenaRandom'] } };
        const arenaPick = el('div.col', el('h3', t('setup.arena')), chips([mpRand].concat(G.Prog.arenasUnlocked()), (x) => G.L(x.name), (x) => x.id === arena.id, (x) => { arena = x; }));
        const btn = el('button.btn.primary', {
          onclick: async () => {
            btn.disabled = true; btn.textContent = t('mp.connecting');
            try {
              session = G.MP.create();
              session.on('peerJoined', () => { G.audio.play('emote'); G.ui.toast(t('mp.friendJoined', { n: session.peer.name })); renderLobby(); });
              session.on('peerLeft', () => { G.ui.toast(t('mp.oppLeft')); session.peer = null; session.peerId = null; session.state = 'waiting'; renderLobby(); });
              session.on('start', (msg) => App.launchMPDuel(session, msg));
              session.on('error', (e) => { G.ui.toast(t('mp.err.' + (e.code || 'conn'))); session && session.close(false); session = null; renderLobby(); });
              const pickedArenaId = arena.random ? G.Prog.pickRandomArena().id : arena.id;
              await session.createRoom(myPayload(), pickedArenaId);
              G.audio.play('charge');
              renderLobby();
            } catch (e) {
              G.ui.toast(t('mp.err.conn'));
              session = null;
              renderLobby();
            }
          }
        }, t('mp.createBtn'));
        G.fill(rootBox, el('p.muted', t('mp.intro')), tabs, deckPick, arenaPick, el('div.row', { style: { justifyContent: 'center', marginTop: '.6rem' } }, btn));
      } else {
        const inp = el('input', { maxlength: 10, placeholder: 'EX: E7K4M9', style: { textTransform: 'uppercase', letterSpacing: '.18em', fontFamily: 'var(--sc)', fontSize: '1.25rem', textAlign: 'center' } });
        const btn = el('button.btn.primary', {
          onclick: async () => {
            const raw = inp.value.trim().toUpperCase();
            if (raw.length < 4) { G.ui.toast(t('mp.err.invalid_code')); return; }
            btn.disabled = true; btn.textContent = t('mp.connecting');
            try {
              session = G.MP.create();
              let tm = setTimeout(() => {
                if (session && !session.peer && session.state === 'waiting') {
                  G.ui.toast(t('mp.err.notFound'));
                  session.close(false); session = null; renderLobby();
                }
              }, 15000);
              session.on('welcome', () => { clearTimeout(tm); G.audio.play('emote'); G.ui.toast(t('mp.joinedRoom')); renderLobby(); });
              session.on('start', (msg) => { clearTimeout(tm); App.launchMPDuel(session, msg); });
              session.on('peerLeft', () => { clearTimeout(tm); G.ui.toast(t('mp.oppLeft')); session.close(false); session = null; renderLobby(); });
              session.on('error', (e) => { clearTimeout(tm); G.ui.toast(t('mp.err.' + (e.code || 'conn'))); session && session.close(false); session = null; renderLobby(); });
              await session.joinRoom(raw, myPayload());
              renderLobby();
            } catch (e) {
              G.ui.toast(t('mp.err.' + (e.message === 'invalid_code' ? 'invalid_code' : 'conn')));
              session = null;
              renderLobby();
            }
          }
        }, t('mp.joinBtn'));
        G.fill(rootBox, el('p.muted', t('mp.intro')), tabs, deckPick, el('div.field', el('label', t('mp.enterCode')), inp), el('div.row', { style: { justifyContent: 'center', marginTop: '.6rem' } }, btn));
      }
    };

    renderLobby();
    return el('div.scr', top(t('mode.mp')), el('div.scroll', rootBox));
  };

  // ---------- decks ----------
  S.decks = function () {
    const list = el('div.list.section');
    const valid = new Set(G.Prog.validDecks().map((x) => x.id));
    P().decks.forEach((dk) => {
      const errs = G.validateDeck(dk.cards); const ok = valid.has(dk.id);
      list.appendChild(el('div.li.deckli',
        el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(dk.cover || dk.cards.find((id) => G.CARDS[id].kind === 'creature') || 'm_06')})` } }),
        el('div.grow', { style: { minWidth: '120px' } }, el('b', dk.name, P().activeDeck === dk.id ? ' ★' : ''), el('div', el('small.muted', dk.cards.length + '/40 · ' + (ok ? t('deck.valid') : t('deck.invalid'))))),
        el('div.row.wrap.deckacts',
          el('button.btn.small', { onclick: async () => { const arts = G.uniq(dk.cards.map((cid) => G.CARDS[cid] && G.CARDS[cid].art).filter(Boolean)).slice(0, 28); const uncached = arts.filter((a) => !G._imgCache[a]); if (uncached.length > 6) await App.loader(380, G.preloadArt(uncached)); App.go('deckEdit', dk.id); } }, t('edit')),
          el('button.btn.small.ghost', { onclick: () => { P().activeDeck = dk.id; G.Prog.save(); App.go('decks'); } }, t('deck.use')),
          el('button.btn.small.ghost', { onclick: () => {
            if (P().decks.length >= G.Prog.maxDeckSlots()) { G.ui.toast(G.lang === 'en' ? `Deck limit reached (${G.Prog.maxDeckSlots()}). Buy an extra slot!` : `Limite de ${G.Prog.maxDeckSlots()} decks atingido. Compre um slot extra!`); return; }
            const c = Object.assign({}, dk, { id: G.Prog.newDeckId(), name: dk.name + ' 2', cards: dk.cards.slice() }); G.Prog.saveDeck(c); App.go('decks');
          } }, t('deck.dup')),
          el('button.btn.small.ghost', { onclick: async () => { if (await G.ui.confirm(t('deck.delQ', { n: dk.name }))) { G.Prog.deleteDeck(dk.id); App.go('decks'); } } }, t('delete')))));
    });
    const maxSlots = G.Prog.maxDeckSlots();
    const atLimit = P().decks.length >= maxSlots;
    const slotPrice = G.Prog.nextDeckSlotPrice();
    const newDeck = () => {
      if (atLimit) { G.ui.toast(G.lang === 'en' ? `Deck limit reached (${maxSlots}). Buy an extra slot!` : `Limite de ${maxSlots} decks atingido. Compre um slot extra!`); return; }
      const body = el('div.col', el('p.muted', t('deck.newDesc')));
      let m; const mk = (aff) => { const cards = aff ? G.buildDeck({ aff, aff2: null, q: 0.75, seed: Date.now() % 100000, pool: Object.assign({}, P().collection) }) : []; const dk = { id: G.Prog.newDeckId(), name: aff ? t('deck.autoName', { a: G.L(G.AFF[aff]) }) : t('deck.newName'), cards, cover: cards.find((id) => G.CARDS[id].kind === 'creature') }; G.Prog.saveDeck(dk); m.close(); App.go('deckEdit', dk.id); };
      body.append(el('button.btn', { onclick: () => mk(null) }, t('deck.empty')), el('div.row.wrap', G.AFF_LIST.map((a) => el('button.chip', { onclick: () => mk(a) }, G.orb(a), t('deck.auto', { a: G.L(G.AFF[a]) })))));
      m = G.ui.modal(body, { title: t('deck.new'), narrow: true });
    };
    const buySlot = async () => {
      if (await G.ui.confirm(G.lang === 'en' ? `Buy +1 permanent Deck slot for ${G.fmtN(slotPrice)} Essence?` : `Comprar +1 slot permanente de Deck por ${G.fmtN(slotPrice)} Essência?`)) {
        const r = G.Prog.buyDeckSlot();
        if (!r) { G.ui.toast(t('shop.noEss')); return; }
        G.audio.play('coin'); G.ui.toast(G.lang === 'en' ? `Unlocked! Max decks: ${r.slots}` : `Desbloqueado! Limite de decks: ${r.slots}`); App.go('decks');
      }
    };
    return el('div.scr', top(t('nav.decks')), el('div.scroll', el('div.section', el('div.row.wrap', el('p.muted.grow', t('deck.intro') + ` (${P().decks.length}/${maxSlots})`),
      el('button.btn.small.gilded', { disabled: (P().shards || 0) < slotPrice, onclick: buySlot }, (G.lang === 'en' ? '+1 Slot · ' : '+1 Slot · ') + G.fmtN(slotPrice)),
      el('button.btn.primary', { disabled: atLimit, onclick: newDeck }, t('deck.new')))), list));
  };

  // análise do deck (dicas de construção)
  const DRAWS = ['draw3', 'reshuffle6', 'swapDraw'];
  const drawFx = ['draw', 'drawTo', 'discardDraw', 'drawDiscard', 'topLook', 'tutor'];
  G.analyzeDeck = function (cards) {
    const cs = cards.map((id) => G.CARDS[id]); const by = (k) => cs.filter((c) => c.kind === k).length;
    const cr = cs.filter((c) => c.kind === 'creature'); const basics = cr.filter((c) => c.stage === 0).length; const legends = cr.filter((c) => c.legend).length;
    const aff = {}; cr.forEach((c) => { aff[c.aff] = (aff[c.aff] || 0) + 1; });
    const ch = {}; cs.filter((c) => c.kind === 'charge').forEach((c) => { ch[c.aff] = (ch[c.aff] || 0) + 1; });
    const need = {}; cr.forEach((c) => c.attacks.forEach((a) => a.cost.forEach((k) => { if (k !== 'neu') need[k] = (need[k] || 0) + 1; })));
    const curve = [0, 0, 0, 0, 0]; cr.forEach((c) => c.attacks.forEach((a) => { curve[Math.min(4, a.cost.length)]++; }));
    const draws = cs.filter((c) => (c.kind === 'action' && DRAWS.includes(c.act)) || (c.kind === 'effect' && c.fx.some((f) => drawFx.includes(f.t)))).length;
    const switches = cs.filter((c) => (c.kind === 'action' && c.act === 'swapDraw') || (c.kind === 'effect' && c.fx.some((f) => f.t === 'switchOwn'))).length + cr.filter((c) => c.ab && c.ab.k === 'swapA').length;
    const ax = { agg: 0, mag: 0, def: 0, ctl: 0, spd: 0 };
    cr.forEach((c) => {
      const best = Math.max(...c.attacks.map((a) => (a.dmg + G.sum(a.fx, (f) => (f.t === 'coins' ? f.n * f.v / 2 : f.t === 'coinPlus' ? f.v / 2 : 0))) / Math.max(1, a.cost.length)));
      ax.agg += best / 10; c.attacks.forEach((a) => a.fx.forEach((f) => { if (f.t === 'cond' || f.t === 'seal' || f.t === 'handDisrupt' || f.t === 'stripOpp' || f.t === 'forceSwitch') ax.ctl += 2; if (f.t === 'healSelf' || f.t === 'healTeam' || f.t === 'guard') ax.def += 1.5; }));
      if (c.attacks.some((a) => a.cost.length <= 1)) ax.spd += 1.5; if (c.ab && ['dr', 'regen', 'regenTeam', 'healA', 'thorns', 'benchWard'].includes(c.ab.k)) ax.def += 3;
    });
    cs.forEach((c) => {
      if (c.kind === 'effect') { ax.mag += 2; c.fx.forEach((f) => { if (['heal', 'healAll', 'healEnd', 'dmgDown', 'activeDmgDown', 'tempShield', 'benchGuard', 'condWard'].includes(f.t)) ax.def += 2; if (['condOpp', 'stripOpp', 'revealHand', 'gustOpp', 'forceSwitchOpp', 'shuffleHands', 'oppPing', 'spread'].includes(f.t)) ax.ctl += 2; if (['atkUp', 'affAtkUp', 'tempAtk'].includes(f.t)) ax.agg += 2; }); }
      if (c.kind === 'relic') { const r = c.r; if (r.atkUp || r.vsRace || r.vsAff || r.vsLegend) ax.agg += 2; if (r.dr || r.hp || r.regen || r.thorns) ax.def += 2; if (r.poisonOnAttack || r.tranceOnAttack || r.lockOppRetreat) ax.ctl += 2; }
      if (c.kind === 'trap') { ax.def += 2; ax.ctl += 2.2; ax.mag += 1.2; }
      if (c.kind === 'action') ax.mag += 1;
    });
    ax.spd += draws * 1.2;
    const mx = Math.max(1, ...Object.values(ax)); Object.keys(ax).forEach((k) => { ax[k] = Math.round(100 * ax[k] / mx); });
    const sorted = Object.keys(ax).sort((a, b) => ax[b] - ax[a]);
    const style = ax[sorted[0]] - ax[sorted[1]] < 8 ? 'bal' : sorted[0];
    const tips = []; const tp = (k, p, kind) => tips.push({ k, p, kind: kind || 'bad' });
    const n = cards.length;
    if (n < 40) tp('tip.missing', { n: 40 - n }); if (n > 40) tp('tip.over', { n: n - 40 });
    if (basics < 8) tp('tip.basics', { n: basics });
    const charges = by('charge'); if (n >= 30 && charges < 11) tp('tip.fewCharges', { n: charges }); if (charges > 19) tp('tip.manyCharges', { n: charges });
    Object.keys(need).forEach((k) => { if (!ch[k]) tp('tip.noChargeAff', { a: G.L(G.AFF[k]) }); else if (ch[k] < need[k] / 3 && ch[k] < 4) tp('tip.lowChargeAff', { a: G.L(G.AFF[k]) }); });
    cr.filter((c) => c.stage === 1 && !cards.some((x) => G.baseId(x) === c.from)).forEach((c) => tp('tip.orphan', { c: G.L(c.name), b: G.cardName(c.from) }));
    const affs = Object.keys(aff).filter((a) => a !== 'pri'); if (affs.length >= 3) tp('tip.tooManyAff', { n: affs.length });
    if (n >= 30 && draws < 4) tp('tip.fewDraw', { n: draws });
    if (n >= 30 && switches === 0) tp('tip.noSwitch');
    if (legends > 3) tp('tip.legends', { n: legends });
    const main = Object.keys(aff).sort((a, b) => aff[b] - aff[a])[0];
    if (main) tp('tip.weakTo', { a: G.L(G.AFF[G.WEAK[main]]), m: G.L(G.AFF[main]) }, 'info');
    if (!tips.some((x) => x.kind === 'bad') && n === 40) tp('tip.solid', {}, 'good');
    return { n, kinds: { creature: cr.length, effect: by('effect'), trap: by('trap'), relic: by('relic'), action: by('action'), god: by('god'), marker: by('marker'), charge: charges }, basics, legends, aff, ch, curve, ax, style, tips, draws };
  };

  // renderização progressiva em lotes (elimina engasgos em decks/coleção no Android e PC)
  App.renderGridBatched = function (container, ids, makeCell, batchSize) {
    batchSize = batchSize || 28;
    const token = (container._btok = (container._btok || 0) + 1);
    if (container._bio) { container._bio.disconnect(); container._bio = null; }
    container.replaceChildren();
    let idx = 0;
    const sent = el('div.gsentinel');
    const appendMore = (n) => {
      if (container._btok !== token) return;
      const frag = document.createDocumentFragment();
      const end = Math.min(ids.length, idx + n);
      for (; idx < end; idx++) frag.appendChild(makeCell(ids[idx]));
      if (sent.parentNode === container) container.insertBefore(frag, sent);
      else container.appendChild(frag);
      if (idx >= ids.length) {
        sent.remove();
        if (container._bio) { container._bio.disconnect(); container._bio = null; }
      }
    };
    appendMore(batchSize);
    if (idx < ids.length) {
      container.appendChild(sent);
      if (typeof IntersectionObserver !== 'undefined') {
        const io = container._bio = new IntersectionObserver((entries) => {
          if (entries.some((e) => e.isIntersecting)) appendMore(batchSize);
        }, { rootMargin: '420px 0px' });
        io.observe(sent);
      } else {
        const pump = () => { if (container._btok !== token || idx >= ids.length) return; appendMore(batchSize); requestAnimationFrame(pump); };
        requestAnimationFrame(pump);
      }
    }
  };

  S.deckEdit = function (arg) {
    const id = (arg && typeof arg === 'object') ? arg.id : arg;
    let activeFmt = (arg && typeof arg === 'object' && arg.format) ? arg.format : 'free';
    const dk = P().decks.find((x) => x.id === id); if (!dk) return S.decks();
    const cards = dk.cards.slice(); let filter = { kind: 'all', aff: 'all', q: '', owned: true, rar: 'all' };
    const dst = P().settings.deckColl = P().settings.deckColl || { sort: 'num', dir: 1, view: 'm' };
    const cnt = (cid) => cards.filter((x) => x === cid).length;
    const name = el('input', { value: dk.name, maxlength: 24, style: { background: 'transparent', border: 0, color: 'var(--bone)', fontFamily: 'var(--disp)', fontSize: '1.3rem', width: '100%' }, 'aria-label': t('deck.name') });
    const countEl = el('b.sc');
    const collGrid = el('div.grid', { style: { '--gw': '112px' } }); const deckList = el('div.decklist'); const ana = el('div');
    const save = () => { dk.cards = cards.slice(); dk.name = name.value.trim() || dk.name; dk.cover = dk.cover && cards.includes(dk.cover) ? dk.cover : cards.find((x) => G.CARDS[x].kind === 'creature'); G.Prog.saveDeck(dk); };
    const syncBadges = (onlyCid) => {
      const nodes = onlyCid ? collGrid.querySelectorAll(`.cell[data-cid="${onlyCid}"]`) : collGrid.querySelectorAll('.cell[data-cid]');
      nodes.forEach((cell) => {
        const n = cnt(cell.dataset.cid);
        let b = cell.querySelector('.indeck');
        if (n > 0) { if (!b) { b = el('span.indeck'); cell.appendChild(b); } b.textContent = String(n); }
        else if (b) b.remove();
      });
    };
    const addCard = (cid) => {
      const c = G.CARDS[cid];
      const fmtId = activeFmt !== 'free' ? activeFmt : null;
      if (fmtId) {
        const iss = G.cardFormatIssue(cid, fmtId);
        if (iss) { G.ui.toast(formatErrText(iss)); G.audio.play('error'); return; }
      }
      const lim = G.formatCopyLimit ? G.formatCopyLimit(c, fmtId) : G.copyLimit(c);
      if (cnt(cid) >= G.Prog.own(cid) || cards.filter((x) => G.baseId(x) === G.baseId(cid)).length >= lim) {
        G.ui.toast(fmtId && G.getFormat(fmtId).singleton ? t('fmt.err.singleton', { c: G.cardName(cid) }) : t(c.variantOf || G.CARD_ORDER.some((k) => G.CARDS[k].variantOf === cid) ? 'deck.limitName' : 'deck.limit'));
        G.audio.play('error'); return;
      }
      if (cards.length >= 40) { G.ui.toast(t('deck.full')); return; }
      if (c.kind === 'marker' && cards.filter((x) => G.CARDS[x].kind === 'marker').length >= G.CFG.MAX_MARKERS) { G.ui.toast(t('deck.markers')); return; }
      if (c.kind === 'unique' && cards.filter((x) => G.CARDS[x].kind === 'unique').length >= (G.CFG.MAX_UNIQUE || 1)) { G.ui.toast(t('deck.unique')); G.audio.play('error'); return; }
      cards.push(cid); G.audio.play('card'); refreshDeckOnly(cid);
    };
    const remCard = (cid) => { const i = cards.lastIndexOf(cid); if (i >= 0) { cards.splice(i, 1); G.audio.play('card'); refreshDeckOnly(cid); } };
    const fbar = el('div.col', { style: { padding: '.5rem 0' } });
    const fmtBar = el('div.deck-fmtbar');
    const drawFmtBar = () => {
      const opts = [['free', t('deck.fmtFree')]].concat(G.FORMAT_ORDER.map((fid) => [fid, G.L(G.getFormat(fid).short || G.getFormat(fid).name)]));
      G.fill(fmtBar,
        el('small.muted', t('deck.fmtLabel')),
        ...opts.map(([fid, lb]) => el('button.chip' + (activeFmt === fid ? '.on' : ''), {
          type: 'button',
          onclick: () => { activeFmt = fid; G.click(); drawFmtBar(); refresh(); }
        }, lb)),
        activeFmt !== 'free' ? el('button.btn.small.ghost', { type: 'button', onclick: () => App.openFormatRules(activeFmt) }, '⚖ ' + t('rk.rulesBtn')) : null);
    };
    let searchTm = null;
    const drawFilters = () => {
      const search = el('input', { value: filter.q, placeholder: t('search'), style: { flex: 1, minWidth: '120px' }, oninput: (e) => { filter.q = e.target.value; clearTimeout(searchTm); searchTm = setTimeout(drawGrid, 130); } });
      G.fill(fbar, App.filterBar(filter, dst, () => { drawFilters(); drawGrid(); }, { neu: true, owned: true, noList: true, search: el('div.field.srch', search) }));
    };
    const drawGrid = () => {
      const q = filter.q.toLowerCase();
      const fmtId = activeFmt !== 'free' ? activeFmt : null;
      const ids = App.sortIds(G.CARD_ORDER.filter((cid) => { const c = G.CARDS[cid]; if (filter.kind !== 'all' && c.kind !== filter.kind) return false; if (filter.aff !== 'all' && c.aff !== filter.aff && !(c.kind === 'effect' && c.fx.some((f) => f.aff === filter.aff))) return false; if (filter.owned && !G.Prog.own(cid)) return false; if (filter.rar !== 'all' && c.rarity !== filter.rar) return false; if (q && !(G.L(c.name).toLowerCase().includes(q) || (c.kind === 'creature' ? G.attackText(c.attacks[0], G.lang) : G.cardText(c, G.lang)).toLowerCase().includes(q))) return false; return true; }), dst.sort, dst.dir);
      const cw = { s: 88, m: 110, l: 140 }[dst.view] || 110; collGrid.style.setProperty('--gw', (cw + 2) + 'px');
      App.renderGridBatched(collGrid, ids, (cid) => {
        const own = G.Prog.own(cid); const n = cnt(cid);
        const iss = fmtId ? G.cardFormatIssue(cid, fmtId) : null;
        const banBadge = iss ? el('span.cell-ban' + (iss.k === 'banned' ? '' : '.restr'), t(iss.k === 'banned' ? 'deck.bannedTag' : 'deck.restrTag')) : null;
        const cell = el('div.cell' + (own ? '' : '.locked') + (iss ? '.fmt-out' : ''), { dataset: { cid } }, G.ui.card(cid, { w: cw, grid: true }), el('span.cnt', G.CARDS[cid].kind === 'charge' ? '∞' : t('owned', { n: own })), n ? el('span.indeck', String(n)) : null, banBadge);
        let tm = null, held = false, sx = 0, sy = 0;
        const clr = () => { if (tm) { clearTimeout(tm); tm = null; } };
        cell.addEventListener('pointerdown', (ev) => { held = false; sx = ev.clientX; sy = ev.clientY; clr(); tm = setTimeout(() => { tm = null; held = true; G.ui.zoom(cid); }, 450); });
        cell.addEventListener('pointermove', (ev) => { if (tm && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 10) clr(); });
        cell.addEventListener('pointercancel', clr);
        cell.addEventListener('pointerleave', clr);
        cell.addEventListener('click', () => { clr(); if (held) { held = false; return; } if (own) addCard(cid); else G.ui.zoom(cid); });
        cell.addEventListener('contextmenu', (e) => { e.preventDefault(); clr(); G.ui.zoom(cid); });
        return cell;
      }, 28);
    };
    const drawDeck = () => {
      const fmtId = activeFmt !== 'free' ? activeFmt : null;
      const groups = [['unique', G.KIND.unique], ['creature', G.KIND.creature], ['effect', G.KIND.effect], ['trap', G.KIND.trap], ['relic', G.KIND.relic], ['action', G.KIND.action], ['god', G.KIND.god], ['marker', G.KIND.marker], ['charge', G.KIND.charge]];
      G.fill(deckList);
      if (fmtId) {
        const errs = G.validateDeck(cards, fmtId).filter((e) => e.k !== 'deckSize');
        if (errs.length) {
          deckList.appendChild(el('div.tip.bad', { style: { marginBottom: '.5rem' } }, errs.slice(0, 4).map(formatErrText).join(' · ') + (errs.length > 4 ? ` (+${errs.length - 4})` : '')));
        }
      }
      groups.forEach(([k, lb]) => {
        const ids = G.uniq(cards.filter((x) => G.CARDS[x].kind === k)).sort((a, b) => G.CARD_ORDER.indexOf(a) - G.CARD_ORDER.indexOf(b)); if (!ids.length) return;
        deckList.appendChild(el('div.grp', G.L(lb) + ' (' + cards.filter((x) => G.CARDS[x].kind === k).length + ')'));
        ids.forEach((cid) => {
          const c = G.CARDS[cid];
          const iss = fmtId ? G.cardFormatIssue(cid, fmtId) : null;
          deckList.appendChild(el('div.dl' + (iss ? '.bad' : ''),
            el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(c.art)})`, width: '34px', height: '34px' }, onclick: () => G.ui.zoom(cid) }),
            c.aff ? el('span.pip', { style: { background: G.AFF[c.aff].color } }) : null,
            el('span.nm', G.L(c.name), c.legend ? ' ✦' : '', iss ? el('span.fmt-banpill', { style: { marginLeft: '.35rem' } }, t(iss.k === 'banned' ? 'deck.bannedTag' : 'deck.restrTag')) : null),
            el('button.btn.small.icon.ghost', { onclick: () => remCard(cid), 'aria-label': '−' }, '−'),
            el('span.n', String(cnt(cid))),
            el('button.btn.small.icon.ghost', { onclick: () => addCard(cid), 'aria-label': '+' }, '+')));
        });
      });
      if (!cards.length) deckList.appendChild(el('p.muted', t('deck.emptyHint')));
    };
    const drawAna = () => {
      const a = G.analyzeDeck(cards);
      const affTot = G.sum(Object.values(a.aff)) || 1;
      const mx = Math.max(1, ...a.curve);
      G.fill(ana, 
        el('h3', t('ana.title')), el('div', el('span.tag', t('style.' + a.style))), el('p.muted', t('styleDesc.' + a.style)),
        el('h3', t('ana.kinds')), el('div.stats', Object.keys(a.kinds).filter((k) => a.kinds[k]).map((k) => el('div.stat', el('b', a.kinds[k]), el('span', G.L(G.KIND[k]))))),
        el('h3', t('ana.aff')), el('div.dist', Object.keys(a.aff).map((k) => el('i', { style: { width: (100 * a.aff[k] / affTot) + '%', background: G.AFF[k].color }, title: G.L(G.AFF[k]) }))),
        el('div.row.wrap', { style: { marginTop: '.4rem' } }, Object.keys(a.aff).map((k) => el('small', G.orb(k), ' ' + a.aff[k] + '  '))),
        el('h3', t('ana.curve')), el('div.curve', a.curve.map((v, i) => el('div', { style: { height: (100 * v / mx) + '%' } }, el('b', String(v)), el('span', String(i))))), el('div', { style: { height: '1.4em' } }),
        el('h3', t('ana.axes')), Object.keys(a.ax).map((k) => el('div', el('div.row', el('small.grow', t('axis.' + k)), el('small', a.ax[k])), el('div.bar', el('i', { style: { width: a.ax[k] + '%' } })))),
        el('h3', t('ana.tips')), a.tips.map((x) => el('div.tip.' + x.kind, t(x.k, x.p))));
    };
    const refreshDeckOnly = (cid) => {
      const fmtId = activeFmt !== 'free' ? activeFmt : null;
      countEl.textContent = cards.length + '/40';
      countEl.style.color = cards.length === 40 && !G.validateDeck(cards, fmtId).length ? '#58e07a' : 'var(--gold2)';
      syncBadges(cid);
      drawDeck();
      drawAna();
    };
    const refresh = () => { refreshDeckOnly(); drawGrid(); };
    const panes = { coll: el('div.pane.on', el('div.scroll', fbar, collGrid)), deck: el('div.pane.deck', el('div.scroll', deckList)), ana: el('div.pane.ana', el('div.scroll', ana)) };
    const tabs = el('div.tabs.dtabs', [['coll', 'deck.tabColl'], ['deck', 'deck.tabDeck'], ['ana', 'deck.tabAna']].map(([k, l]) => el('button.chip' + (k === 'coll' ? '.on' : ''), { onclick: (e) => { G.$$('.dtabs .chip').forEach((b) => b.classList.remove('on')); e.currentTarget.classList.add('on'); Object.keys(panes).forEach((p) => panes[p].classList.toggle('on', p === k)); } }, t(l))));
    const bar = el('div.topbar', el('button.btn.icon.ghost', { html: I().back, 'aria-label': t('back'), onclick: async () => { save(); App.go('decks'); } }), el('div.grow', name), countEl,
      el('button.btn.small', { onclick: () => { if (cards.length >= 40) { G.ui.toast(t('deck.alreadyFull')); return; } const fmtId = activeFmt !== 'free' ? activeFmt : null; const pool = Object.assign({}, P().collection); const cleanBase = fmtId ? cards.filter((cid) => !G.cardFormatIssue(cid, fmtId)) : cards.slice(); const main = deckAffOf(cleanBase.length ? cleanBase : Object.keys(pool).filter((x) => pool[x] > 0)); const fill = G.buildDeck({ aff: main, aff2: null, q: 0.75, seed: Date.now() % 9999, pool, base: cleanBase, format: fmtId }); if (fill.length < 40) G.ui.toast(t('deck.cantFill')); cards.length = 0; fill.forEach((x) => cards.push(x)); refreshDeckOnly(); } }, t('deck.fill')),
      el('button.btn.small.ghost', { onclick: () => { cards.length = 0; refreshDeckOnly(); } }, t('deck.clear')),
      el('button.btn.small.primary', { onclick: () => { save(); G.ui.toast(t('saved')); } }, t('save')));
    drawFmtBar(); drawFilters(); refresh();
    return el('div.scr', bar, fmtBar, tabs, el('div.deckwrap', panes.coll, panes.deck, panes.ana));
  };

  // ---------- ordenação / visualização ----------
  const SORTS = ['num', 'name', 'power', 'rarity', 'owned', 'hp', 'cost'];
  App.sortIds = (ids, key, dir) => {
    const v = (id) => { const c = G.CARDS[id]; switch (key) { case 'name': return G.L(c.name); case 'power': return G.cardPower(c); case 'rarity': return 'CUREL'.indexOf(c.rarity); case 'owned': return c.kind === 'charge' ? -1 : G.Prog.own(id); case 'hp': return c.hp || 0; case 'cost': return c.kind === 'creature' ? Math.min(...c.attacks.map((a) => a.cost.length)) : -1; default: return G.CARD_ORDER.indexOf(id); } };
    const out = ids.slice().sort((a, b) => { const x = v(a), y = v(b); return (typeof x === 'string' ? x.localeCompare(y) : x - y) || (G.CARD_ORDER.indexOf(a) - G.CARD_ORDER.indexOf(b)); });
    return dir < 0 ? out.reverse() : out;
  };
  // menu suspenso com posicionamento fixo sempre dentro da viewport (nunca corta fora da tela)
  App.dd = (label, opts, cur, onPick, right) => {
    const wrap = el('div.dd'); const co = opts.find((o) => o[0] === cur) || opts[0]; let menu = null;
    const out = (e) => { if (!wrap.contains(e.target) && (!menu || !menu.contains(e.target))) close(); };
    const onScroll = (e) => { if (menu && !menu.contains(e.target)) close(); };
    const close = () => {
      if (menu) {
        menu.remove(); menu = null;
        document.removeEventListener('pointerdown', out, true);
        window.removeEventListener('resize', close);
        window.removeEventListener('scroll', onScroll, true);
      }
    };
    const btn = el('button.btn.small', {
      onclick: () => {
        if (menu) { close(); return; }
        document.querySelectorAll('.ddmenu.portal').forEach((m) => m.remove());
        G.click();
        menu = el('div.ddmenu.portal', opts.map((o) => el('button' + (o[0] === cur ? '.on' : ''), { onclick: () => { close(); onPick(o[0]); } }, o[2] || null, o[1])));
        menu.style.visibility = 'hidden';
        document.body.appendChild(menu);
        const br = btn.getBoundingClientRect();
        const mr = menu.getBoundingClientRect();
        const pad = 8;
        const mw = Math.min(mr.width || 190, innerWidth - pad * 2);
        let left = right ? (br.right - mw) : br.left;
        left = G.clamp(left, pad, Math.max(pad, innerWidth - mw - pad));
        const spaceBelow = innerHeight - br.bottom - pad - 4;
        const spaceAbove = br.top - pad - 4;
        const naturalH = mr.height || 260;
        let top, maxH;
        if (naturalH <= spaceBelow || spaceBelow >= spaceAbove) {
          maxH = Math.max(110, Math.min(420, spaceBelow));
          top = br.bottom + 4;
        } else {
          maxH = Math.max(110, Math.min(420, spaceAbove));
          top = Math.max(pad, br.top - Math.min(naturalH, maxH) - 4);
        }
        Object.assign(menu.style, {
          left: Math.round(left) + 'px',
          top: Math.round(top) + 'px',
          maxWidth: (innerWidth - pad * 2) + 'px',
          maxHeight: Math.round(maxH) + 'px',
          visibility: ''
        });
        setTimeout(() => {
          document.addEventListener('pointerdown', out, true);
          window.addEventListener('resize', close);
          window.addEventListener('scroll', onScroll, true);
        });
      }
    }, el('span.muted', label), co[2] || null, el('span.v', co[1]), el('span', '▾'));
    wrap.appendChild(btn); return wrap;
  };
  const KOPTS = () => ['all', 'creature', 'unique', 'effect', 'trap', 'relic', 'action', 'god', 'marker', 'charge'].map((k) => [k, k === 'all' ? t('all') : G.L(G.KIND[k])]);
  const AOPTS = (neu) => [['all', t('allAff')]].concat(G.AFF_LIST.map((a) => [a, G.L(G.AFF[a]), G.orb(a)]), [['neu', t('neutral'), G.orb('neu')]]);
  const ROPTS = () => [['all', t('all')]].concat('CUREL'.split('').map((r) => [r, G.L(G.RARITY[r]), el('i.rar.' + r)]));
  App.filterBar = (f, st, redraw, o) => el('div.fbar2',
    App.dd(t('f.kind'), KOPTS(), f.kind, (v) => { f.kind = v; redraw(); }),
    App.dd(t('f.aff'), AOPTS(o.neu), f.aff, (v) => { f.aff = v; redraw(); }),
    App.dd(t('f.rar'), ROPTS(), f.rar || 'all', (v) => { f.rar = v; redraw(); }),
    o.show ? App.dd(t('f.show'), [['all', t('coll.all')], ['owned', t('coll.owned')], ['missing', t('coll.missing')]], f.show, (v) => { f.show = v; redraw(); }) : null,
    o.owned ? el('button.chip' + (f.owned ? '.on' : ''), { onclick: () => { f.owned = !f.owned; redraw(); } }, t('ownedOnly')) : null,
    App.dd(t('sort.by'), SORTS.map((k) => [k, t('sort.' + k)]), st.sort, (v) => { st.sort = v; st.dir = ['power', 'rarity', 'owned', 'hp'].includes(v) ? -1 : 1; G.Prog.save(); redraw(); }, true),
    el('button.btn.icon.ghost', { style: { minWidth: '36px', minHeight: '36px' }, 'aria-label': t('sort.dir'), onclick: () => { st.dir = -st.dir; G.Prog.save(); redraw(); } }, st.dir > 0 ? '↑' : '↓'),
    App.dd(t('f.view'), (o.noList ? ['s', 'm', 'l'] : ['s', 'm', 'l', 'list']).map((v) => [v, t('view.' + v)]), st.view, (v) => { st.view = v; G.Prog.save(); redraw(); }, true),
    o.search || null);
  App.sortBar = (st, redraw, noList) => el('div.row.wrap.sortbar', el('small.muted', t('sort.by')),
    SORTS.map((k) => el('button.chip' + (st.sort === k ? '.on' : ''), { onclick: () => { if (st.sort === k) st.dir = -st.dir; else { st.sort = k; st.dir = ['power', 'rarity', 'owned', 'hp'].includes(k) ? -1 : 1; } G.Prog.save(); redraw(); } }, t('sort.' + k) + (st.sort === k ? (st.dir > 0 ? ' ↑' : ' ↓') : ''))),
    el('span.grow'), (noList ? ['s', 'm', 'l'] : ['s', 'm', 'l', 'list']).map((v) => el('button.chip' + (st.view === v ? '.on' : ''), { onclick: () => { st.view = v; G.Prog.save(); redraw(); } }, t('view.' + v))));
  // ---------- coleção ----------
  S.collection = function () {
    let f = { kind: 'all', aff: 'all', show: 'all', rar: 'all' }; const st = P().settings.coll = P().settings.coll || { sort: 'num', dir: 1, view: 'm' };
    const grid = el('div'); const fb = el('div.col.section'); const total = G.Prog.collectible().length;
    const draw = () => {
      G.fill(fb, el('div.row', el('b', t('coll.progress', { n: G.Prog.uniqueOwned(), t: total })), el('div.bar.grow', el('i', { style: { width: (100 * G.Prog.uniqueOwned() / total) + '%' } }))),
        App.filterBar(f, st, draw, { show: true }));
      let ids = G.CARD_ORDER.filter((id) => { const c = G.CARDS[id]; if (f.kind !== 'all' && c.kind !== f.kind) return false; if (f.aff !== 'all' && c.aff !== f.aff) return false; if (f.rar !== 'all' && c.rarity !== f.rar) return false; const o = G.Prog.own(id); if (f.show === 'owned' && !o) return false; if (f.show === 'missing' && o) return false; return true; });
      ids = App.sortIds(ids, st.sort, st.dir);
      if (st.view === 'list') {
        grid.className = 'list section clist';
        App.renderGridBatched(grid, ids, (id) => { const c = G.CARDS[id]; const o = G.Prog.own(id); return el('div.li' + (o ? '' : '.dim2'), { onclick: () => G.ui.zoom(id) }, el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(c.art)})` } }), el('div.grow', el('b', G.L(c.name)), el('div', el('small.muted', G.kindLabel(c) + (c.aff ? ' · ' + G.L(G.AFF[c.aff]) : '') + (c.hp ? ' · ' + t('hp') + ' ' + c.hp : '')))), el('i.rar.' + c.rarity), el('small.muted', G.L(G.RARITY[c.rarity])), el('b.sc', { style: { minWidth: '2.5em', textAlign: 'right' } }, c.kind === 'charge' ? '∞' : '×' + o)); }, 40);
      } else {
        const w = { s: 96, m: 124, l: 168 }[st.view] || 124; grid.className = 'grid'; grid.style.setProperty('--gw', (w + 4) + 'px');
        App.renderGridBatched(grid, ids, (id) => { const o = G.Prog.own(id); return el('div.cell' + (o ? '' : '.locked'), { onclick: () => G.ui.zoom(id) }, G.ui.card(id, { w, grid: true }), el('span.cnt', G.CARDS[id].kind === 'charge' ? '∞' : '×' + o)); }, 28);
      }
    };
    draw();
    return el('div.scr', top(t('nav.coll')), el('div.scroll', fb, grid));
  };

  // ---------- santuário (boosters, fragmentos, forja) ----------
  const TABS = [['all', 'shop.tAll'], ['basic', 'shop.tBasic'], ['aff', 'shop.tAff'], ['kind', 'shop.tKind'], ['theme', 'shop.tTheme'], ['frag', 'shop.tFrag'], ['premium', 'shop.tPremium'], ['forge', 'shop.tForge']];
  S.shop = function (tab) {
    tab = tab || App._shopTab || 'all'; App._shopTab = tab; const ready = G.Prog.craftableCount();
    const tabs = el('div.tabs', TABS.map(([k, l]) => el('button.chip' + (tab === k ? '.on' : ''), { onclick: () => App.go('shop', k) }, t(l), k === 'forge' && ready ? el('b.badge', String(ready)) : null)));
    const promos = G.Prog.activePromos ? G.Prog.activePromos() : [];
    const promoBanner = (tab !== 'forge' && promos.length)
      ? el('div.promo-banner',
          el('span.promo-ic', '✦'),
          el('div.promo-txt',
            el('b', t('shop.promoBanner', { n: G.L(promos[0].name), p: Math.round(promos[0].discount * 100) })),
            el('small', t('shop.promoActive'))))
      : null;
    let body;
    if (tab === 'forge') body = App.forge();
    else body = el('div.packgrid', G.Prog.PACKS.filter((p) => tab === 'all' || (tab === 'premium' ? ['premium', 'legend'].includes(p.tier) : p.tier === tab)).map((p) => App.packTile(p)));
    return el('div.scr', top(t('nav.shop')), tabs, el('div.scroll', el('div.section', promoBanner, el('p.muted', tab === 'forge' ? t('forge.intro') : t('shop.intro')), body)));
  };
  App.packVars = (p) => { const pl = G.pal(p.art); return { '--p1': G.shade(pl[0], -0.18), '--p2': G.shade(pl[1], -0.58) }; };
  App.packQtyLabel = (p) => {
    const cardsN = G.sum(p.slots || [], (s) => s.n);
    const fragsN = G.sum(p.frag || [], (s) => s.n);
    if (cardsN && fragsN) return cardsN + '+' + fragsN;
    if (cardsN) return t('pack.qtyCards', { n: cardsN });
    return t('pack.qtyFrags', { n: fragsN });
  };
  App.packEl = (p) => el('div.pack.t-' + p.tier, { style: App.packVars(p) },
    el('div.pk-cavity'),
    el('div.pk-topwrap',
      el('div.strip', el('span.pk-notch'), el('span.pk-tearhint', '✂ · · · · · · · · ·'))),
    el('div.pk-body',
      el('div.pk-foil'),
      el('div.pk-brand', el('span', 'ORVALON'), el('i', t('pack.edition'))),
      el('div.part', { style: { backgroundImage: `url(${G.artUrl(p.art)})` } }),
      el('div.pk-frame'),
      el('div.pk-label',
        el('div.ttl', G.L(p.name)),
        el('div.pk-meta', el('span.sub', t('tier.' + p.tier)), el('span.pk-qty', App.packQtyLabel(p))))),
    el('div.pk-bot'),
    el('div.tear'));
  App.packTile = (p) => {
    const d = P(); const locked = d.level < p.lvl; const own = d.packs[p.id] || 0;
    const pr = G.Prog.packPromo ? G.Prog.packPromo(p) : null;
    const unit = G.Prog.packUnitPrice ? G.Prog.packUnitPrice(p) : p.price;
    return el('button.ptile.t-' + p.tier + (locked ? '.locked' : '') + (pr ? '.on-sale' : ''), { onclick: () => App.packDetail(p), style: App.packVars(p) },
      el('div.pt-crimp.top'),
      pr ? el('div.pt-sale', '−' + pr.pct + '%') : null,
      el('div.pt-pouch',
        el('div.pt-foil'),
        el('div.pt-brand', 'ORVALON'),
        el('div.part', { style: { backgroundImage: `url(${G.artUrl(p.art)})` } }),
        el('div.pt-qty', App.packQtyLabel(p)),
        el('div.pin', el('small.ptier', t('tier.' + p.tier)), el('h3', G.L(p.name)), el('div.row', el('span.price' + (pr ? '.sale' : ''), pr ? el('del.old-price', G.fmtN(p.price)) : null, G.res('shard', G.fmtN(unit))), own ? el('span.owned', '×' + own) : null))),
      el('div.pt-crimp.bot'),
      locked ? el('div.plock', t('shop.lvl', { l: p.lvl })) : null);
  };
  App.packOdds = (p) => {
    const R = (k) => G.L(G.RARITY[k]); const out = [];
    const fmtW = (w) => { const ks = Object.keys(w); const tot = G.sum(ks, (k) => w[k]); return ks.length === 1 ? R(ks[0]) : ks.map((k) => R(k) + ' ' + G.fmtN(+(100 * w[k] / tot).toFixed(1)).replace('.', G.lang === 'en' ? '.' : ',') + '%').join(' · '); };
    p.slots.forEach((s) => out.push(s.n + '× ' + fmtW(typeof s.w === 'string' ? G.Prog.W[s.w] : s.w)));
    p.frag.forEach((s) => out.push(s.n + '× ' + t('frag.bundle') + ' (' + fmtW(typeof s.w === 'string' ? G.Prog.W[s.w] : s.w) + ')'));
    if (p.bonusFrag) out.push(t('shop.bonusFrag', { p: Math.round(p.bonusFrag * 100) }));
    return out;
  };
  App.packDetail = (p) => {
    const d = P(); let m; const own = d.packs[p.id] || 0; const locked = d.level < p.lvl;
    const pr = G.Prog.packPromo ? G.Prog.packPromo(p) : null;
    const unit = G.Prog.packUnitPrice ? G.Prog.packUnitPrice(p) : p.price;
    const price5 = G.Prog.packPrice(p, 5);
    const buy = (n) => { if (G.Prog.buyPack(p.id, n)) { G.audio.play('coin'); G.ui.toast(t('shop.bought', { n, p: G.L(p.name) })); m.close(); App.go('shop'); setTimeout(() => App.packDetail(p), 380); } else G.ui.toast(locked ? t('shop.lvl', { l: p.lvl }) : t('shop.noEss')); };
    const body = el('div.pdetail', App.packEl(p), el('div.col.grow',
      pr ? el('div.pdetail-promo', '✦ ' + G.L(pr.promo.name) + ' · ' + t('shop.promoTag', { p: pr.pct })) : null,
      el('p', G.L(p.desc)), el('h3', t('shop.contents')), el('ul.odds', App.packOdds(p).map((s) => el('li', s))),
      el('div.row.wrap',
        el('button.btn.gilded', { disabled: locked || d.shards < unit, onclick: () => buy(1) },
          pr ? el('span', el('del.old-price', G.fmtN(p.price)), ' ', t('shop.buy1', { n: G.fmtN(unit) })) : t('shop.buy1', { n: G.fmtN(unit) })),
        el('button.btn', { disabled: locked || d.shards < price5, onclick: () => buy(5) }, t('shop.buy5', { n: G.fmtN(price5) })),
        el('button.btn.primary', { disabled: !own, onclick: () => { m.close(); setTimeout(() => App.openPack(p.id), 240); } }, t('shop.openN', { n: own }))),
      locked ? el('small.muted', t('shop.lvl', { l: p.lvl })) : null));
    m = G.ui.modal(body, { title: G.L(p.name) });
  };
  App.fragEl = (it, w) => el('div.fragcard', { style: { width: w + 'px', height: (w * 1.397) + 'px' } }, G.ui.card(it.id, { w }), el('div.fragov', el('b', '×' + it.n), el('small', t('frag.label')), el('div.bar', el('i', { style: { width: Math.min(100, 100 * it.total / it.cost) + '%' } })), el('small', it.total + '/' + it.cost)));
  App.openPack = async function (id) {
    if (App._opening) return; const p = G.Prog.packById(id); const res = G.Prog.openPack(id); if (!res) return; App._opening = true;
    const pack = App.packEl(p);
    const cue = el('div.pcue', t('pack.ripCue'));
    const stage = el('div.pstage', pack, cue); document.body.appendChild(stage); const pl = G.pal(p.art);
    pack.animate([{ transform: 'translateY(42vh) rotateX(34deg) scale(.62)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 600, easing: 'cubic-bezier(.2,.8,.2,1)' });
    await G.sleep(620);
    // permite arrastar para rasgar OU tocar no pacote para abrir (auto-abre se não interagir em 2.2s? Não — espera toque/arrasto fluido!)
    await new Promise((resolveRip) => {
      let ripping = false, sx = 0, progress = 0;
      const r0 = pack.getBoundingClientRect();
      const finishAuto = () => {
        if (ripping) return; ripping = true; cue.classList.add('out');
        pack.classList.add('tearing'); G.audio.play('tear');
        const startP = progress; const t0 = performance.now(); const dur = Math.max(240, 660 * (1 - startP));
        const step = () => {
          const k = startP + (1 - startP) * Math.min(1, (performance.now() - t0) / dur);
          pack.style.setProperty('--tp', (k * 100) + '%');
          if (Math.random() < 0.65) G.fx.sparks(r0.left + r0.width * k, r0.top + r0.height * 0.115, [pl[0], '#fff', '#ffe7a8']);
          if (k < 1) requestAnimationFrame(step); else resolveRip();
        };
        requestAnimationFrame(step);
      };
      const onDown = (ev) => {
        if (ripping) return;
        sx = ev.clientX; pack.classList.add('tearing');
        const onMove = (mv) => {
          if (ripping) return;
          const dx = mv.clientX - sx;
          if (dx > 12) {
            progress = Math.min(1, dx / (r0.width * 0.72));
            pack.style.setProperty('--tp', (progress * 100) + '%');
            if (Math.random() < 0.5) G.fx.sparks(r0.left + r0.width * progress, r0.top + r0.height * 0.115, [pl[0], '#ffe7a8', '#fff']);
            if (progress >= 0.82) { clean(); finishAuto(); }
          }
        };
        const onUp = () => { clean(); finishAuto(); };
        const clean = () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); };
        window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
      };
      stage.addEventListener('pointerdown', onDown, { once: true });
    });
    const r0 = pack.getBoundingClientRect();
    pack.classList.add('torn'); G.audio.play('card'); await G.sleep(280);
    // as cartas deslizam para fora da embalagem metálica rasgada
    const sw = Math.min(r0.width * 0.78, 190); const stack = el('div.pstack'); stage.appendChild(stack);
    for (let k = 0; k < Math.min(res.length, 6); k++) { const b = G.ui.back(sw); b.style.transform = `translate(-50%,-50%) translate(${(k - 2.5) * 1.5}px,${-k * 1.5}px) rotate(${(k - 2.5) * 1.2}deg)`; stack.appendChild(b); }
    stack.animate([{ transform: `translate(-50%,-50%) translateY(${r0.height * 0.16}px)`, clipPath: 'inset(76% -20% -20% -20%)' }, { transform: `translate(-50%,-50%) translateY(${-r0.height * 0.34}px)`, clipPath: 'inset(-40% -20% -20% -20%)' }], { duration: 740, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'forwards' });
    pack.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(55vh) rotate(-6deg)', opacity: 0 }], { duration: 860, delay: 380, easing: 'cubic-bezier(.6,0,.8,.6)', fill: 'forwards' });
    G.audio.play('draw'); await G.sleep(860);
    const [x, y] = G.fx.at(stack); document.body.appendChild(el('div.flash')); setTimeout(() => G.$('.flash') && G.$('.flash').remove(), 900);
    G.fx.soul(x, y - r0.height * 0.3, [pl[0], pl[1], '#ffe7a8']); G.audio.play('choir', [57, 61, 64]);
    await G.sleep(260); stage.classList.add('out'); setTimeout(() => stage.remove(), 450);
    const w = Math.min(innerWidth / (res.length > 6 ? 4.4 : 3.4), 170);
    const rk = (it) => (it.type === 'frag' ? -1 : 'CUREL'.indexOf(G.CARDS[it.id].rarity));
    const order = res.slice().sort((a, b) => rk(a) - rk(b));
    const glowC = { C: 'transparent', U: '#5fb4a8', R: '#e0c25a', E: '#b57cff', L: '#ff9a4d' };
    let flipped = 0; const reveal = el('div.reveal'); let m;
    const again = el('button.btn.hidden', { onclick: () => { m.close(); App._opening = false; setTimeout(() => App.openPack(id), 260); } }, t('shop.another'));
    const cont = el('button.btn.primary.hidden', { onclick: () => { m.close(); App._opening = false; App.go('shop'); } }, t('continue'));
    const all = el('button.btn', { onclick: () => G.$$('.flip:not(.on)', reveal).forEach((f, k) => setTimeout(() => f.click(), k * 120)) }, t('shop.flipAll'));
    order.forEach((it, i) => {
      const c = G.CARDS[it.id];
      const front = it.type === 'frag' ? App.fragEl(it, w) : G.ui.card(it.id, { w });
      const f = el('div.flip', { style: { width: w + 'px', height: (w * 1.397) + 'px', animationDelay: (i * 0.12) + 's' } }, el('div.glow', { style: { background: it.type === 'frag' ? '#3f8ff0' : glowC[c.rarity] } }), G.ui.back(w), front, it.isNew ? el('span.newb', t('new')) : null, it.dup ? el('span.dupb', '+' + it.dup + ' ' + t('shards')) : null);
      f.addEventListener('click', () => {
        if (f.classList.contains('on')) { G.ui.zoom(it.id); return; }
        f.classList.add('on'); flipped++; G.audio.play('card');
        const [fx, fy] = G.fx.at(f);
        if (it.type === 'frag') { G.audio.play('charge'); G.fx.sparks(fx, fy, ['#9fd2ff', '#fff']); }
        else if (c.rarity === 'L') { G.audio.play('legend'); document.body.appendChild(el('div.flash')); G.fx.soul(fx, fy, ['#ff9a4d', '#ffe08a', '#b98aff']); G.fx.ring(fx, fy, ['#ffe08a']); }
        else if (c.rarity === 'E') { G.audio.play('rare'); G.fx.sparks(fx, fy, ['#b57cff', '#fff']); }
        else if (c.rarity === 'R') { G.audio.play('charge'); G.fx.sparks(fx, fy, ['#e0c25a', '#fff']); }
        if (flipped === order.length) { cont.classList.remove('hidden'); all.classList.add('hidden'); if ((P().packs[id] || 0) > 0) again.classList.remove('hidden'); }
      });
      reveal.appendChild(f);
    });
    m = G.ui.modal(el('div.col', { style: { alignItems: 'center' } }, el('h2', G.L(p.name)), reveal, el('div.row', all, again, cont)), { dismiss: false });
    m.veil.style.background = 'rgba(6,3,9,.92)';
  };
  S.market = function (tab) { return G.MarketUI ? G.MarketUI.screen(tab) : el('div.scr'); };
  App.forge = () => {
    const d = P(); const ids = Object.keys(d.frags || {}).filter((id) => d.frags[id] > 0).sort((a, b) => (Number(G.Prog.canCraft(b)) - Number(G.Prog.canCraft(a))) || (d.frags[b] / G.Prog.CRAFT[G.CARDS[b].rarity] - d.frags[a] / G.Prog.CRAFT[G.CARDS[a].rarity]));
    if (!ids.length) return el('p.muted', t('forge.empty'));
    const ex = G.Prog.excessFragSummary();
    const banner = ex.totalFrags > 0 ? el('div.mkt-clean-hero', { style: { marginBottom: '.9rem' } },
      el('div.col.grow', { style: { gap: '.15rem' } },
        el('b.gold', G.lang === 'en' ? `${G.fmtN(ex.totalFrags)} excess fragments ready to convert` : `${G.fmtN(ex.totalFrags)} fragmentos excedentes prontos para converter`),
        el('small.muted', G.lang === 'en' ? `Cards at copy limit or surplus fragments → +${G.fmtN(ex.totalEss)} Essence.` : `Cartas com estoque cheio ou sobra acima do limite → +${G.fmtN(ex.totalEss)} Essência.`)
      ),
      el('button.btn.small.gilded', {
        onclick: () => {
          const r = G.Prog.convertAllExcessFrags();
          if (!r) return;
          G.audio.play('coin');
          G.ui.toast(G.lang === 'en' ? `Converted ${G.fmtN(r.frags)} fragments into +${G.fmtN(r.ess)} Essence!` : `Convertidos ${G.fmtN(r.frags)} fragmentos em +${G.fmtN(r.ess)} Essência!`);
          if (G.Notif) G.Notif.refreshBadges();
          App.go('shop', 'forge');
        }
      }, G.lang === 'en' ? `Convert All (+${G.fmtN(ex.totalEss)})` : `Converter Tudo (+${G.fmtN(ex.totalEss)})`)
    ) : null;
    const grid = el('div.grid', { style: { '--gw': '152px' } }, ids.map((id) => {
      const c = G.CARDS[id]; const cost = G.Prog.CRAFT[c.rarity]; const n = d.frags[id]; const full = G.Prog.own(id) >= G.copyLimit(c); const ok = G.Prog.canCraft(id);
      const exN = G.Prog.excessFrags(id); const exEss = G.Prog.excessFragEssence(id);
      return el('div.cell.forgecell', G.ui.card(id, { w: 140, grid: true }), el('div.bar', { style: { width: '140px' } }, el('i', { style: { width: Math.min(100, 100 * n / cost) + '%' } })), el('small', n + '/' + cost + ' · ' + t('owned', { n: G.Prog.own(id) })),
        exN > 0 && full
          ? el('button.btn.small.gilded', {
            onclick: () => {
              const r = G.Prog.convertExcessFrags(id);
              if (r) { G.audio.play('coin'); G.ui.toast(`+${G.fmtN(r.ess)} ${t('shards')}`); if (G.Notif) G.Notif.refreshBadges(); App.go('shop', 'forge'); }
            }
          }, (G.lang === 'en' ? 'Convert +' : 'Converter +') + G.fmtN(exEss))
          : el('button.btn.small' + (ok ? '.gilded' : ''), { disabled: !ok, onclick: () => { if (G.Prog.craft(id)) { G.audio.play('rare'); G.ui.toast(t('forge.done', { c: G.L(c.name) })); App.go('shop', 'forge'); } } }, full ? t('forge.full') : t('forge.craft')));
    }));
    return el('div.col', banner, grid);
  };

  // ---------- perfil ----------
  function radar(ax) {
    const keys = ['agg', 'mag', 'ctl', 'def', 'str']; const R = 70, cx = 110, cy = 95;
    const pt = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
    let s = `<svg class="radar" viewBox="0 0 220 200" width="220" height="200">`;
    [0.33, 0.66, 1].forEach((k) => { s += `<polygon points="${keys.map((_, i) => pt(i, R * k).join(',')).join(' ')}" fill="none" stroke="rgba(201,162,78,.25)"/>`; });
    s += `<polygon points="${keys.map((k, i) => pt(i, R * Math.max(0.05, ax[k] / 100)).join(',')).join(' ')}" fill="rgba(111,227,214,.25)" stroke="#6fe3d6" stroke-width="2"/>`;
    keys.forEach((k, i) => { const [x, y] = pt(i, R + 16); s += `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle">${t('axisP.' + k)}</text>`; });
    return el('div', { html: s + '</svg>' });
  }
  App.emblem = (tier, div) => { const gid = 'emg_' + (tier.key || 't') + '_' + (div || 'x') + '_' + Math.random().toString(36).slice(2, 6); return el('div.emblem', { html: `<svg viewBox="0 0 96 110" width="96" height="110"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".25" stop-color="${tier.color}"/><stop offset="1" stop-color="#1a0f10"/></linearGradient></defs><path d="M48 3 L90 18 L86 62 Q80 92 48 107 Q16 92 10 62 L6 18 Z" fill="url(#${gid})" stroke="#f2d68d" stroke-width="2"/><path d="M48 14 L80 25 L77 60 Q72 84 48 96 Q24 84 19 60 L16 25 Z" fill="none" stroke="#07040a" stroke-opacity=".5" stroke-width="2"/><path d="M48 30 l9 14 -9 14 -9 -14z" fill="#fff" fill-opacity=".85"/><text x="48" y="86" text-anchor="middle" font-family="Grenze Gotisch,serif" font-size="18" fill="#fff" stroke="#000" stroke-width=".6">${div || '★'}</text></svg>` }); };
  App.eloPanel = () => {
    const d = P(); const r = G.Prog.rankOf(d.mmr); const T = G.Prog.TIERS; const i = r.i; const nx = T[i + 1];
    let nextTxt, prog;
    if (nx) { const lo = i === 0 ? 800 : r.t.min; const band = (nx.min - lo) / 3; const k = Math.max(0, Math.min(2, Math.floor((d.mmr - lo) / band))); const at = Math.round(lo + (k + 1) * band); prog = Math.max(0, Math.min(1, (d.mmr - lo - k * band) / band)); const lbl = k < 2 ? r.t.name[G.lang] + ' ' + ['II', 'I'][k] : nx.name[G.lang] + ' III'; nextTxt = t('elo.next', { n: Math.max(1, at - d.mmr), r: lbl }); }
    else { prog = 1; nextTxt = t('elo.top'); }
    const h = d.mmrHist.slice(-30); const mn = Math.min(...h) - 20, mx = Math.max(...h) + 20; const W = 300, H = 90;
    const pts = h.map((v, k) => [(k / Math.max(1, h.length - 1)) * W, H - ((v - mn) / Math.max(1, mx - mn)) * (H - 10) - 5]);
    const spark = el('div', { html: `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><linearGradient id="spg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${r.t.color}" stop-opacity=".45"/><stop offset="1" stop-color="${r.t.color}" stop-opacity="0"/></linearGradient></defs>${pts.length > 1 ? `<path d="M${pts.map((p) => p.join(' ')).join(' L')} L${W} ${H} L0 ${H}Z" fill="url(#spg)"/><polyline points="${pts.map((p) => p.join(',')).join(' ')}" fill="none" stroke="${r.t.color}" stroke-width="2.2" vector-effect="non-scaling-stroke"/>` : ''}</svg>` });
    const rk = d.history.filter((x) => x.mode === 'ranked'); const rw = rk.filter((x) => x.win === true).length;
    const pos = (G.Prog.leaderboard().find((x) => x.you) || {}).pos;
    const now = new Date(); const end = new Date(now.getFullYear(), now.getMonth() + 1, 1); const days = Math.ceil((end - now) / 864e5);
    const st = (v, l) => el('div.stat', el('b', String(v == null ? 0 : v)), el('span', l));
    return el('div.section.elo', { style: { '--tc': r.t.color } },
      el('div.elohead', App.emblem(r.t, r.div), el('div.col.grow', el('small.muted', t('elo.title')), el('h3', r.label), el('div', el('b', d.mmr + ' ' + t('mmr')), el('small.muted', ' · ' + t('prof.peak') + ' ' + d.peak + ' (' + G.Prog.rankOf(d.peak).label + ')')),
        el('div.bar', { style: { marginTop: '.4rem' } }, el('i', { style: { width: (prog * 100) + '%', background: r.t.color } })), el('small.muted', nextTxt))),
      el('div.ladder', T.map((x, k) => el('div' + (k === i ? '.on' : k < i ? '.past' : ''), { style: { '--tc': x.color }, title: x.name[G.lang] + ' ' + x.min }))),
      el('div.ladlab', T.map((x) => el('span', x.name[G.lang]))),
      el('h3', { style: { marginTop: '.8rem' } }, t('elo.hist')), spark,
      el('div.elogrid', st(pos ? '#' + pos : '—', t('elo.pos')), st(rk.length ? Math.round(100 * rw / rk.length) + '%' : '—', t('elo.recentWr')), st(rw + '/' + rk.length, t('elo.recent')), st(d.streak, t('elo.streak')), st(d.stats.rankedWins, t('st.rwins')), st(days + 'd', t('elo.season'))),
      el('small.muted', { style: { display: 'block', marginTop: '.5rem' } }, t('elo.seasonDesc')));
  };
  // ---------- calendário lunar ----------
  App.moon = (k) => { const ph = (k % 8) / 8; const r = 20; const lit = ph <= 0.5 ? ph * 2 : (1 - ph) * 2; const wax = ph <= 0.5; const rx = Math.abs(1 - 2 * lit) * r; const sw = wax ? 1 : 0; const term = lit > 0.5 ? (wax ? 1 : 0) : (wax ? 0 : 1);
    return el('div.moon', { html: `<svg viewBox="0 0 48 48"><defs><radialGradient id="mg${k}" cx=".4" cy=".35"><stop offset="0" stop-color="#fff8e1"/><stop offset="1" stop-color="#c9a24e"/></radialGradient></defs><circle cx="24" cy="24" r="${r}" fill="#160d22" stroke="#c9a24e" stroke-opacity=".55"/>${lit > 0.02 ? `<path d="M24 ${24 - r} A${r} ${r} 0 0 ${sw} 24 ${24 + r} A${rx} ${r} 0 0 ${term} 24 ${24 - r}Z" fill="url(#mg${k})"/>` : ''}</svg>` }); };
  App.calRw = (rw) => [rw.ess ? G.fmtN(rw.ess) + ' ' + t('shards') : null, rw.frags ? t('cal.frags', { n: rw.frags }) : null, rw.prim ? t('cal.prim', { n: rw.prim }) : null].filter(Boolean).join(' + ');
  S.calendar = function () {
    const c = P().calendar; const can = G.Prog.calCanClaim();
    const claim = () => { const rw = G.Prog.claimCalendar(); if (!rw) return; G.audio.play('choir', [57, 64, 69]); G.fx.soul(innerWidth / 2, innerHeight * 0.4, ['#fff8e1', '#e7c873', '#c98bff']); G.ui.modal(el('div.col', { style: { alignItems: 'center', textAlign: 'center' } }, App.moon(4), el('h2', t('cal.claimed')), el('p', App.calRw(rw)), (rw.got || []).length ? el('div.list', { style: { width: '100%' } }, rw.got.map((x) => el('div.li', el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(G.CARDS[x.id].art)})` } }), el('span.grow', G.L(G.CARDS[x.id].name)), el('b', '+' + x.n)))) : null, el('button.btn.primary', { onclick: () => { G.$$('.veil').forEach((v) => v.remove()); App.go('calendar'); } }, t('continue'))), { narrow: true }); };
    const grid = el('div.calgrid', G.Prog.CAL.map((rw, k) => { const done = k < c.day; const today = k === c.day && can; return el('button.calday' + (done ? '.done' : '') + (today ? '.today' : '') + (rw.big ? '.big' : ''), { onclick: today ? claim : () => G.ui.toast(done ? t('cal.done') : k === c.day ? t('cal.tomorrow') : t('cal.locked')) }, el('b', String(k + 1)), App.moon(k), el('span.rw', (rw.big || rw.frags) ? App.calRw(rw) : G.fmtN(rw.ess))); }));
    const ev = el('div.evlist', el('h3', t('cal.events')), G.Prog.events().map((e) => el('div.ev', { onclick: () => App.go('cup'), style: { cursor: 'pointer' } }, el('i'), el('div.grow', el('b', G.L(e.name)), el('div', el('small.muted', G.L(e.desc)))), el('small.muted', e.when))));
    return el('div.scr', top(t('mode.cal')), el('div.scroll', el('div.calhead', el('h2', t('cal.title', { n: c.cycle })), el('p', t('cal.desc'))), grid, can ? el('div.row', { style: { justifyContent: 'center', marginTop: '1rem' } }, el('button.btn.primary', { onclick: claim }, t('cal.claim'))) : el('p.muted', { style: { textAlign: 'center' } }, t('cal.come')), ev));
  };
  // ---------- crônicas ----------
  S.chronicle = function () {
    const facs = Object.keys(G.FACTIONS).map((k) => { const f = G.FACTIONS[k]; return el('div.fac.s-' + f.side, el('b', G.L(f.name)), el('small', G.L(G.SIDES[f.side]) + ' — ' + G.L(f.desc))); });
    return el('div.scr', top(t('mode.chron')), el('div.scroll', el('div.chron',
      G.CHRONICLE.map((ch) => el('div.chap', el('h3', G.L(ch.t)), ch.p.map((p) => el('p', G.L(p))))),
      el('div.chap', el('h3', t('chron.factions')), el('div.facgrid', facs)),
      el('div.chap', el('h3', t('chron.regions')), Object.keys(G.REGIONS).map((k) => el('p', el('b', G.L(G.REGIONS[k].name) + ' — '), G.L(G.REGIONS[k].desc)))))));
  };
  S.profile = function () {
    const d = P(); const s = d.stats; const ps = G.Prog.playstyle(); const r = G.Prog.rankOf(d.mmr); const rep = G.Prog.repLabel(d.rep);
    const nameIn = el('input', { value: d.name, maxlength: 18, 'aria-label': t('onb.name'), onchange: (e) => { const v = e.target.value.trim(); if (v.length >= 2) { d.name = v; G.Prog.save(); G.ui.toast(t('saved')); } } });
    const pickAvatar = () => { const own = G.CARD_ORDER.filter((id) => G.CARDS[id].kind === 'creature' && G.Prog.own(id)); let m; const g = el('div.grid', { style: { '--gw': '64px' } }, own.map((id) => el('button.avatar', { style: { width: '60px', height: '60px', backgroundImage: `url(${G.artUrl(id)})` }, onclick: () => { d.avatar = id; G.Prog.save(); m.close(); App.go('profile'); } }))); m = G.ui.modal(g, { title: t('prof.avatar') }); };
    const stat = (v, l) => el('div.stat', el('b', v), el('span', l));
    const hist = el('div.list', d.history.length ? d.history.map((h) => el('div.li', el('b', { style: { color: h.win ? '#58e07a' : h.win === false ? '#e0655a' : 'var(--bone2)', width: '4.5em' } }, h.win ? t('res.winS') : h.win === false ? t('res.loseS') : t('res.drawS')), el('span.grow', t('mode.' + h.mode) + ' · ' + (h.opp || '—')), h.oppAff ? G.orb(h.oppAff) : null, el('small.muted', (h.mmr ? (h.mmr > 0 ? '+' : '') + h.mmr + ' · ' : '') + h.turns + ' ' + t('turns')))) : el('p.muted', t('prof.noHist')));
    const handPicker = () => {
      const curSkin = (d.settings && d.settings.handSkin) || 'peach';
      const curSize = (d.settings && d.settings.handSize) || 'md';
      const groups = [
        ['human', G.lang === 'en' ? 'Human Skin Tones' : 'Tons de Pele'],
        ['creature', G.lang === 'en' ? 'Creature Hands' : 'Mãos de Criatura'],
        ['armor', G.lang === 'en' ? 'Armored Gauntlets' : 'Mãos de Armadura']
      ];
      return el('div.section',
        el('h3', G.lang === 'en' ? 'Summoner’s Hand (3D Cursor)' : 'Mão do Invocador (Cursor 3D)'),
        el('small.muted', G.lang === 'en' ? 'Customize size, skin tone, creature hand or armored gauntlet for your in-game cursor.' : 'Personalize o tamanho, tom de pele, mão de criatura ou manopla de armadura do seu cursor no jogo.'),
        el('div.row.wrap', { style: { marginTop: '.55rem', gap: '.4rem', alignItems: 'center' } },
          el('small.gold', { style: { marginRight: '.2rem' } }, G.lang === 'en' ? 'Cursor Size:' : 'Tamanho do Cursor:'),
          (G.HAND_SIZES || []).map((sz) => el('button.chip' + (curSize === sz.id ? '.on' : ''), {
            onclick: () => {
              d.settings = d.settings || {};
              d.settings.handSize = sz.id;
              if (G.HandCursor) G.HandCursor.setSize(sz.id);
              G.Prog.save();
              G.audio.play('ui');
              App.go('profile');
            }
          }, G.L(sz.name)))
        ),
        groups.map(([gk, gl]) => el('div.col', { style: { marginTop: '.55rem', gap: '.35rem' } },
          el('small.gold', gl),
          el('div.hand-skin-grid', (G.HAND_SKINS || []).filter((sk) => sk.group === gk).map((sk) => {
            const cv = el('canvas', { width: 72, height: 72 });
            if (G.HandCursor) G.HandCursor.renderPreview(cv, sk.id, 'point');
            return el('button.hand-skin-btn' + (curSkin === sk.id ? '.on' : ''), {
              onclick: () => {
                d.settings = d.settings || {};
                d.settings.handSkin = sk.id;
                if (G.HandCursor) G.HandCursor.setSkin(sk.id);
                G.Prog.save();
                G.audio.play('ui');
                App.go('profile');
              }
            }, cv, el('span', G.L(sk.name)));
          }))
        ))
      );
    };
    const body = el('div.scroll',
      el('div.section.row.wrap', el('button.avatar', { style: { width: '84px', height: '84px' , backgroundImage: `url(${G.artUrl(d.avatar)})` }, onclick: pickAvatar, 'aria-label': t('prof.avatar') }),
        el('div.col.grow', el('div.field', nameIn), el('div.row.wrap', el('span.rankb', { style: { color: r.t.color } }, r.label), el('small.muted', d.mmr + ' ' + t('mmr') + ' · ' + t('prof.peak') + ' ' + d.peak), el('small.muted', t('level') + ' ' + d.level)))),
      handPicker(),
      App.eloPanel(), App.trophyShelf(), App.masteryPanel(),
      el('div.section', el('h3', t('prof.style')), el('div.row.wrap', radar(ps.ax), el('div.col', { style: { maxWidth: '40ch' } }, el('span.tag', t('pstyle.' + ps.key)), el('p.muted', t('pstyleDesc.' + ps.key)), el('div', el('b', t('prof.rep') + ': '), G.L(rep), ' (' + d.rep + '/100)'), el('small.muted', t('prof.repDesc'))))),
      el('div.section', el('h3', t('prof.stats')), el('div.stats', stat(s.matches, t('st.matches')), stat(s.wins, t('st.wins')), stat(s.matches ? Math.round(100 * s.wins / s.matches) + '%' : '—', t('st.wr')), stat(s.rankedWins, t('st.rwins')), stat(G.fmtN(s.kos), t('st.kos')), stat(G.fmtN(s.dmg), t('st.dmg')), stat(s.maxHit, t('st.maxHit')), stat(s.bestStreak, t('st.streak')), stat(s.perfect, t('st.perfect')), stat(Object.keys(d.ach).length + '/' + G.Prog.ACH.length, t('st.ach')))),
      el('div.section.row.wrap', el('button.btn', { onclick: () => App.go('achievements') }, t('mode.ach')), el('button.btn', { onclick: () => App.go('ranking') }, t('mode.ranking')), el('button.btn', { onclick: () => App.go('settings') }, t('settings')), el('button.btn', { onclick: () => App.go('chronicle') }, t('mode.chron')), el('button.btn', { onclick: () => App.go('calendar') }, t('mode.cal'))),
      el('div.section', el('h3', t('prof.hist')), hist));
    return el('div.scr', top(t('nav.prof')), body);
  };

  // ---------- conquistas ----------
  S.achievements = function () {
    let tab = 'prog'; const list = el('div.list.section');
    const tabs = el('div.tabs');
    const draw = () => {
      G.fill(tabs, ...['prog', 'done', 'all'].map((k) => el('button.chip' + (tab === k ? '.on' : ''), { onclick: () => { tab = k; draw(); } }, t('ach.' + k))));
      const items = G.Prog.ACH.map((a) => { let v = 0; try { v = a.get(P()); } catch (e) { } return { a, v, done: !!P().ach[a.id] }; }).filter((x) => tab === 'all' || (tab === 'done' ? x.done : !x.done)).sort((x, y) => (y.v / y.a.goal) - (x.v / x.a.goal));
      G.fill(list, el('p.muted', t('ach.count', { n: Object.keys(P().ach).length, t: G.Prog.ACH.length })), ...items.slice(0, 400).map((x) => el('div.li', el('div.thumb', { style: { display: 'grid', placeItems: 'center', background: x.done ? 'linear-gradient(135deg,#e7c873,#a27a2a)' : 'rgba(255,255,255,.04)' }, html: G.ICON.trophy }), el('div.grow', el('b', G.L(x.a.n)), el('div', el('small.muted', G.L(x.a.d))), el('div.bar', { style: { marginTop: '.25rem' } }, el('i', { style: { width: Math.min(100, 100 * x.v / x.a.goal) + '%' } }))), el('small.gold', x.done ? '✓' : G.fmtN(Math.min(x.v, x.a.goal)) + '/' + G.fmtN(x.a.goal)), el('small.muted', '+' + x.a.sh))));
    };
    draw();
    return el('div.scr', top(t('mode.ach')), tabs, el('div.scroll', list));
  };
  // ---------- ranking ----------
  S.ranking = function () {
    const d = P(); let tab = App._rtab != null ? App._rtab : G.Prog.rankOf(d.mmr).i + 1; const box = el('div.scroll');
    const row = (x) => el('div.li' + (x.you ? '.me' : ''), el('b', { style: { width: '3em', fontFamily: 'var(--disp)', fontSize: '1.05rem' } }, '#' + x.pos), el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(x.avatar)})`, borderRadius: '50%' } }), el('div.grow', el('b', x.name + (x.you ? ' (' + t('you') + ')' : ''))), el('span', x.mmr + ' ' + t('mmr')));
    const draw = () => {
      const tabs = el('div.row.wrap.rtabs', el('button.chip' + (tab === 0 ? '.on' : ''), { onclick: () => { tab = App._rtab = 0; draw(); } }, t('rank.all')), G.Prog.TIERS.map((T, i) => el('button.chip' + (tab === i + 1 ? '.on' : ''), { style: { borderColor: T.color }, onclick: () => { tab = App._rtab = i + 1; draw(); } }, G.L(T.name))));
      let list;
      if (tab === 0) { const lb = G.Prog.leaderboard(); const me = lb.find((x) => x.you); list = [el('p.muted', t('rank.info'))].concat(lb.slice(0, 100).map(row), me && me.pos > 100 ? [el('div.muted', { style: { textAlign: 'center' } }, '⋯'), row(me)] : []); }
      else { const b = G.Prog.eloBoard(tab - 1); list = [el('p.muted', t('rank.tiersInfo'))]; let last = 'x'; b.forEach((x) => { if (x.tier !== last) { last = x.tier; list.push(el('div.tierdiv.' + (x.tier || 'none'), x.tier ? t('cup.' + x.tier) + ' · ' + t('cup.range.' + x.tier) : t('cup.none'))); } list.push(row(x)); }); }
      G.fill(box, tabs, el('div.list.section', list));
    };
    draw(); return el('div.scr', top(t('mode.ranking')), box);
  };
  // ---------- Perícia e troféus ----------
  App.romanLv = (l) => ['—', 'I', 'II', 'III', 'IV'][l] || '—';
  App.titleOf = () => { const tp = G.Prog.topMastery(1)[0]; return tp && tp.lv >= 2 ? t('mas.title' + tp.lv, { c: G.cardName(tp.id) }) : null; };
  App.masteryPanel = () => { const top5 = G.Prog.topMastery(5).filter((x) => x.pts > 0); const T = App.titleOf(); const M = G.Prog.MASTERY;
    return el('div.section', el('h3', t('mas.panel')), T ? el('div.ptitle', '❖ ' + T) : null,
      top5.length ? el('div.list', top5.map((x) => { const lo = M[x.lv - 1] || 0, hi = M[x.lv]; const pr = hi ? (x.pts - lo) / (hi - lo) : 1; return el('div.li', { onclick: () => G.ui.zoom(x.id), style: { cursor: 'pointer' } }, el('div.thumb.mf-' + x.lv, { style: { backgroundImage: `url(${G.artUrl(G.CARDS[x.id].art)})` } }), el('div.grow', el('b', G.cardName(x.id)), el('div', el('small.muted', t('mas.lv' + x.lv) + ' · ' + x.pts + ' ' + t('mas.pts'))), el('div.bar', el('i', { style: { width: (pr * 100) + '%' } }))), el('b.mlv', App.romanLv(x.lv))); })) : el('p.muted', t('mas.empty')),
      el('small.muted', t('mas.help'))); };
  App.cupIcon = (kind) => el('div.cupicon.' + (kind || 'gold'), { html: '<svg viewBox="0 0 64 64"><path d="M18 8h28v10c0 12-6 20-14 22-8-2-14-10-14-22z" fill="currentColor"/><path d="M18 12H8c0 10 5 15 12 16M46 12h10c0 10-5 15-12 16" fill="none" stroke="currentColor" stroke-width="3"/><rect x="28" y="40" width="8" height="10" fill="currentColor"/><rect x="20" y="50" width="24" height="6" rx="2" fill="currentColor"/><path d="M32 14l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6L23 21l6-1z" fill="#fff" opacity=".55"/></svg>' });
  App.trophyShelf = () => { const tr = P().trophies || []; return el('div.section', el('h3', t('cup.trophies')),
    tr.length ? el('div.shelf', tr.map((x) => el('button.trophy', { onclick: () => G.ui.modal(el('div.col', { style: { alignItems: 'center', textAlign: 'center' } }, App.cupIcon(x.kind), el('h3', G.L(x.cup)), el('p', t('cup.place', { n: x.place }) + ' · ' + t('cup.' + x.tier) + ' · ' + G.L(G.Prog.TIERS[x.rank].name)), el('small.muted', t('cup.cycle', { n: x.cycle }) + ' · ' + new Date(x.date).toLocaleDateString()), x.deck.length ? el('div.row.wrap', { style: { justifyContent: 'center' } }, G.uniq(x.deck).slice(0, 30).map((id) => el('span.chip', G.cardName(id)))) : null), { narrow: true, title: t('cup.trophy') }) }, App.cupIcon(x.kind), el('small', G.L(x.cup))))) : el('p.muted', t('cup.noTrophy'))); };
  // ---------- Quintessências ----------
  App.runeIntro = () => { let k = 0; const body = el('div.grim'); let m;
    const draw = () => { G.fill(body, el('div.gpage', el('div.gnum', ['I', 'II', 'III', 'IV'][k]), el('h2', t('rn.i' + (k + 1) + 't')), el('p', t('rn.i' + (k + 1)))),
      el('div.row', { style: { justifyContent: 'space-between', alignItems: 'center' } }, el('button.btn.ghost', { onclick: () => { if (k > 0) { k--; draw(); } } }, '‹'), el('span.muted', (k + 1) + ' / 4'), el('button.btn.primary', { onclick: () => { if (k < 3) { k++; draw(); } else { P().runeIntro = true; G.Prog.save(); m.close(); } } }, k < 3 ? t('next') : t('rn.begin')))); };
    draw(); m = G.ui.modal(body, { title: t('rn.introT'), narrow: true, onClose: () => { P().runeIntro = true; G.Prog.save(); } }); };
  S.runes = function () {
    const d = P(); let pi = App._rpi || 0; let sel = App._rsel || 'neu_m1'; let zoom = App._rzoom || 1.0; const root = el('div.scroll');
    const col = (b) => b === 'neu' ? '#e7c873' : G.AFF[b].glow;
    const ANG = { ign: -90, sac: -18, occ: 54, ene: 126, pri: 198 };
    let flipDir = null;

    const flipTo = (nextIdx) => {
      const pages = G.Prog.pages();
      if (nextIdx < 0 || nextIdx >= pages.length || nextIdx === pi) return;
      flipDir = nextIdx > pi ? 'next' : 'prev';
      pi = App._rpi = nextIdx;
      G.audio.play('card');
      draw();
    };

    const draw = () => {
      const pages = G.Prog.pages();
      if (pi >= pages.length) pi = 0;
      const pg = pages[pi]; const cost = G.Prog.pageCost(pg); const decks = G.Prog.validDecks();
      const qCount = pg.runes.filter((x) => G.RUNES[x] && G.RUNES[x].tier === 3).length;
      const nextPageCost = G.Prog.nextRunePagePrice();
      const canBuyPage = pages.length < G.Prog.MAX_RUNE_PAGES;

      const head = el('div.rhead',
        el('div.stat', el('b', '✦ ' + (d.essences || 0)), el('span', t('rn.ess'))),
        el('div.stat', el('b', cost + ' / ' + G.RUNE_BUDGET), el('span', t('rn.points') + ` · ${qCount}/2 Q`)),
        el('div.stat', el('b', String(G.RUNE_LIST.length)), el('span', G.lang === 'en' ? 'Total Runes' : 'Runas na Roda')),
        el('button.btn.small', { onclick: () => App.runeIntro() }, t('rn.how'))
      );

      const tabs = el('div.row.wrap', { style: { alignItems: 'center', justifyContent: 'space-between', gap: '.45rem' } },
        el('div.row.wrap', { style: { gap: '.3rem' } },
          el('button.btn.small.ghost', { disabled: pi <= 0, onclick: () => flipTo(pi - 1) }, '‹'),
          pages.map((p2, i) => el('button.chip' + (i === pi ? '.on' : ''), { onclick: () => flipTo(i) }, t('rn.page') + ' ' + p2.name)),
          el('button.btn.small.ghost', { disabled: pi >= pages.length - 1, onclick: () => flipTo(pi + 1) }, '›'),
          canBuyPage ? el('button.btn.small.gilded', {
            disabled: (d.shards || 0) < nextPageCost,
            onclick: async () => {
              if (await G.ui.confirm(G.lang === 'en' ? `Buy new Rune Page (${pages.length + 1}) for ${G.fmtN(nextPageCost)} Essence?` : `Comprar nova Página de Runas (${pages.length + 1}) por ${G.fmtN(nextPageCost)} Essência?`)) {
                const r = G.Prog.buyRunePage();
                if (!r.ok) { G.ui.toast(t('shop.noEss')); return; }
                G.audio.play('rare'); G.ui.toast(G.lang === 'en' ? 'New Rune Page unlocked!' : 'Nova Página de Runas desbloqueada!');
                flipTo(r.idx);
              }
            }
          }, (G.lang === 'en' ? '+ Page · ' : '+ Página · ') + G.fmtN(nextPageCost)) : null
        ),
        App.dd(t('rn.deck'), [['', t('rn.noDeck')]].concat(decks.map((x) => [x.id, x.name])), pg.deckId || '', (v) => { pages.forEach((q) => { if (v && q.deckId === v) q.deckId = null; }); pg.deckId = v || null; G.Prog.save(); draw(); }, true)
      );

      // SVG da Grande Roda dos Cinco (1000x1000) com conexões de dependência estilo Path of Exile
      const edges = [];
      G.RUNE_LIST.forEach((r) => {
        (r.req || []).forEach((pid) => {
          const pr = G.RUNES[pid]; if (!pr) return;
          const bothOn = pg.runes.includes(r.id) && pg.runes.includes(pid);
          const reachable = pg.runes.includes(pid);
          const stroke = bothOn ? G.RUNE_COLOR : reachable ? col(r.branch) : '#6d5c7a';
          const op = bothOn ? '0.95' : reachable ? '0.52' : '0.22';
          const sw = bothOn ? '3.4' : reachable ? '2.2' : '1.4';
          const dash = bothOn ? '' : reachable ? '' : 'stroke-dasharray="5 5"';
          edges.push(`<line x1="${pr.x}" y1="${pr.y}" x2="${r.x}" y2="${r.y}" stroke="${stroke}" stroke-opacity="${op}" stroke-width="${sw}" ${dash}/>`);
        });
      });
      const labels = Object.keys(ANG).map((b) => {
        const a = ANG[b] * Math.PI / 180;
        const lx = 500 + Math.cos(a) * 474, ly = 500 + Math.sin(a) * 474 + 6;
        return `<text x="${lx}" y="${ly}" fill="${col(b)}" font-size="22" font-weight="700" text-anchor="middle" font-family="Alegreya Sans SC,serif">${G.L(G.RUNE_BRANCH[b].god)}</text>`;
      }).join('');
      const rings = [72, 128, 192, 265, 342, 425].map((rad) => `<circle cx="500" cy="500" r="${rad}" fill="none" stroke="#c9a24e" stroke-opacity=".14" stroke-width="1.4" stroke-dasharray="6 8"/>`).join('');
      const svg = `<svg viewBox="0 0 1000 1000" class="rwsvg"><defs><radialGradient id="rwg"><stop offset="0" stop-color="#351b4d"/><stop offset="65%" stop-color="#150c20"/><stop offset="100%" stop-color="#0b0611"/></radialGradient></defs><circle cx="500" cy="500" r="490" fill="url(#rwg)" stroke="#c9a24e" stroke-width="3.2"/><circle cx="500" cy="500" r="480" fill="none" stroke="#c9a24e" stroke-opacity=".3" stroke-width="1.4"/>${rings}${edges.join('')}${labels}</svg>`;

      const canvas = el('div.rwheel.big', { html: svg, style: { width: Math.round(760 * zoom) + 'px', height: Math.round(760 * zoom) + 'px' } });
      G.RUNE_LIST.forEach((r) => {
        const own = G.Prog.runeOwned(r.id);
        const on = pg.runes.includes(r.id);
        const reqOk = G.Prog.runeReqMet(pg, r.id);
        canvas.appendChild(el('button.rnode.t' + r.tier + (own ? '.own' : '') + (on ? '.on' : '') + (reqOk ? '.reach' : '.req-lock') + (sel === r.id ? '.sel' : ''), {
          style: { left: (r.x / 10) + '%', top: (r.y / 10) + '%', '--rc': col(r.branch) },
          title: G.L(r.name),
          onclick: () => { sel = App._rsel = r.id; G.click(); draw(); }
        }, r.tier === 3 ? '❖' : r.tier === 2 ? '✦' : '◆'));
      });

      const zoomBar = el('div.row', { style: { justifyContent: 'space-between', alignItems: 'center', marginBottom: '.4rem' } },
        el('b.gold', t('rn.page') + ' ' + pg.name + (pg.deckId && decks.find((x) => x.id === pg.deckId) ? ' · ' + decks.find((x) => x.id === pg.deckId).name : '')),
        el('div.row', { style: { gap: '.3rem' } },
          el('button.btn.small.ghost', { onclick: () => { zoom = App._rzoom = Math.max(0.65, +(zoom - 0.15).toFixed(2)); draw(); } }, '−'),
          el('small.muted', Math.round(zoom * 100) + '%'),
          el('button.btn.small.ghost', { onclick: () => { zoom = App._rzoom = Math.min(1.5, +(zoom + 0.15).toFixed(2)); draw(); } }, '+')
        )
      );

      const pageSheet = el('div.rpage' + (flipDir ? '.flip-' + flipDir : ''),
        zoomBar,
        el('div.rwheel-vp', canvas)
      );
      flipDir = null;
      const book = el('div.rbook', pageSheet);

      const r = sel && G.RUNES[sel];
      const reqEl = r && r.req && r.req.length
        ? el('div.row.wrap', { style: { gap: '.3rem', marginTop: '.25rem' } },
          el('small.muted', G.lang === 'en' ? 'Requires one of:' : 'Requer uma de:'),
          r.req.map((pid) => {
            const pr = G.RUNES[pid]; if (!pr) return null;
            return el('button.chip' + (pg.runes.includes(pid) ? '.on' : ''), { onclick: () => { sel = App._rsel = pid; draw(); } }, G.L(pr.name));
          })
        ) : null;

      const det = r ? el('div.rdet', { style: { '--rc': col(r.branch) } },
        el('div', el('b', G.L(r.name)), el('small.muted', '  ' + G.L(G.RUNE_BRANCH[r.branch].god) + ' · ' + t('rn.t' + r.tier) + ' · ' + r.cost + ' ' + t('rn.pt'))),
        el('p', G.L(r.desc)),
        reqEl,
        el('div.row.wrap', { style: { marginTop: '.4rem' } },
          !G.Prog.runeOwned(r.id)
            ? el('button.btn.primary', { onclick: () => { const x = G.Prog.unlockRune(r.id); if (x === 'ok') { G.audio.play('rare'); G.ui.toast(t('rn.unlocked')); } else G.ui.toast(t('rn.' + x)); draw(); } }, t('rn.unlock', { n: r.cost }))
            : el('button.btn' + (pg.runes.includes(r.id) ? '' : '.primary'), { onclick: () => { const x = G.Prog.toggleRune(pi, r.id); if (x !== 'on' && x !== 'off') G.ui.toast(t('rn.' + x)); else G.audio.play(x === 'on' ? 'charge' : 'card'); draw(); } }, pg.runes.includes(r.id) ? t('rn.remove') : t('rn.equip'))
        )
      ) : el('div.rdet', el('p.muted', t('rn.pick')));

      G.fill(root, el('div.section', head, tabs, book, det, el('h3', { style: { marginTop: '.8rem' } }, t('rn.active')), pg.runes.length ? el('div.row.wrap', pg.runes.map((id) => el('span.chip', { onclick: () => { sel = App._rsel = id; draw(); } }, '✦ ' + G.L(G.RUNES[id].name)))) : el('p.muted', t('rn.empty')), el('small.muted', t('rn.note'))));
    };
    draw(); if (!d.runeIntro) setTimeout(() => App.runeIntro(), 350);
    return el('div.scr', top(t('mode.runes')), root);
  };
  // ---------- Campeonato ----------
  App.cupPlay = async (deck) => {
    const d = P(); const c = d.cup; const o = G.Prog.cupOpp(); if (!o || !G.Prog.cupCanPlay() || !deck) return;
    const me = { name: d.name, avatar: d.avatar, deck: deck.cards.slice(), mmr: d.mmr, level: d.level, runes: G.Prog.runesForDeck(deck.id) };
    const skill = G.clamp(0.3 + (o.mmr - 800) / 1700 * 0.6, 0.25, 0.95); const seed = (c.id * 7919 + c.round * 131 + c.score[0] * 17 + c.score[1] * 5 + 3) >>> 0;
    const opp = { name: o.name, avatar: o.avatar, aff: o.aff, aff2: o.aff2, mmr: o.mmr, level: o.level, skill, q: G.clamp(skill + 0.08, 0.2, 0.95), seed };
    const oppDeck = G.fairDeck({ aff: o.aff, aff2: o.aff2, q: opp.q, seed, cap: G.Prog.aiCap() }, G.deckScore(me.deck) * (1 + (skill - d.skill) * 0.25));
    await App.versus(me, opp, 'cup');
    G.Duel.start({ mode: 'cup', arena: G.Prog.ARENAS[0], deckAff: deckAffOf(me.deck), players: [me, { name: opp.name, avatar: opp.avatar, deck: oppDeck, skill, mmr: o.mmr, aff: o.aff, level: o.level, runes: me.runes.length ? G.AI_RUNES[o.aff] : [] }], humans: [true, false] });
  };
  App.bracketView = (c) => { let r = Math.min(App._bv != null ? App._bv : c.round, 5); const box = el('div.section');
    const draw = () => { const L2 = c.rounds[r] || []; const nx = c.rounds[r + 1] || []; const pairs = []; for (let i = 0; i < L2.length; i += 2) pairs.push([L2[i], L2[i + 1]]);
      const row = (i, X, w) => el('div.bp' + (w === i ? '.w' : '') + (X.you ? '.you' : ''), el('span', X.name), el('small', String(X.mmr)));
      G.fill(box, el('h3', t('cup.bracket')), el('div.row.wrap', [0, 1, 2, 3, 4, 5].map((k) => el('button.chip' + (k === r ? '.on' : ''), { onclick: () => { r = App._bv = k; draw(); } }, t('cup.rs' + (k + 1))))),
        pairs.length ? el('div.brk', pairs.map(([a, b]) => { const w = nx.includes(a) ? a : nx.includes(b) ? b : null; return el('div.bm' + (c.bracket[a].you || c.bracket[b].you ? '.mine' : ''), row(a, c.bracket[a], w), row(b, c.bracket[b], w)); })) : el('p.muted', t('cup.notYet'))); };
    draw(); return box; };
  S.cup = function (args) {
    G.Prog.cupSync(); const d = P(); const ci = G.Prog.cupInfo(); const c = d.cup; const info = G.Prog.myCupTier(); const rank = G.Prog.rankOf(d.mmr);
    const tierName = (x) => x ? t('cup.' + x) : t('cup.none'); const kids = [];
    if (args && args.last) kids.push(el('div.cupban.' + (args.last.win ? 'win' : 'lose'), t('cup.st.' + (args.last.st || 'none'))));
    kids.push(el('div.cuphead', App.cupIcon('gold'), el('div.col', el('h2', G.L(ci.name)), el('small.muted', ci.running ? t('cup.running', { n: ci.round }) : t('cup.regOpen')))));
    const mine = c && c.id === ci.idx;
    if (!mine) {
      kids.push(el('div.section', el('p', t('cup.yourTier', { r: rank.label, p: info.pos, t: tierName(info.tier) })), el('div.tierbar', ['pro', 'mid', 'bot'].map((x) => el('span' + (info.tier === x ? '.on' : ''), t('cup.' + x) + ' · ' + t('cup.range.' + x)))),
        ci.reg ? (info.tier ? el('button.btn.primary', { onclick: () => { const r2 = G.Prog.cupEnroll(); G.ui.toast(t('cup.e.' + r2)); App.go('cup'); } }, t('cup.enroll') + ` · ${G.fmtN(G.Prog.CUP_FEE)} ${t('shards')}`) : el('p.muted', t('cup.unq'))) : el('p.muted', t('cup.closed'))));
    } else if (c.done) {
      kids.push(el('div.section.cupdone', App.cupIcon(c.place === 1 ? 'gold' : c.place === 2 ? 'silver' : 'bronze'), el('h3', t('cup.place', { n: c.place })), c.reward ? el('p', t('cup.rw', { e: G.fmtN(c.reward.ess), p: c.reward.prim })) : el('p.muted', t('cup.noRw'))));
    } else {
      const o = G.Prog.cupOpp(); const can = G.Prog.cupCanPlay(); const decks = G.Prog.validDecks(); let deck = decks.find((x) => x.id === (App._cupDeck || d.activeDeck)) || decks[0];
      const chips = el('div.row.wrap'); const dc = () => G.fill(chips, ...decks.map((x) => el('button.chip' + (x === deck ? '.on' : ''), { onclick: () => { deck = x; App._cupDeck = x.id; dc(); } }, x.name))); dc();
      kids.push(el('div.section.cupmatch', el('small.muted', t('cup.r' + (c.round + 1)) + ' · ' + tierName(c.tier) + ' · ' + G.L(G.Prog.TIERS[c.rank].name)),
        el('div.cupvs', el('div.cs', el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(d.avatar)})` } }), el('b', d.name)), el('div.score', c.score[0] + ' – ' + c.score[1]), el('div.cs', el('div.thumb', { style: { backgroundImage: `url(${G.artUrl(o.avatar)})` } }), el('b', o.name), el('small.muted', o.mmr + ' ' + t('mmr')))),
        el('small.muted', t('cup.bo3')),
        can ? el('div.col', el('h3', t('cup.deck')), chips, el('button.btn.primary', { onclick: () => App.cupPlay(deck) }, t('cup.play', { n: c.score[0] + c.score[1] + 1 }))) : el('p.muted', t('cup.wait'))));
    }
    if (c && (mine || c.done)) kids.push(App.bracketView(c));
    kids.push(el('div.section', el('h3', t('cup.rewards')), [1, 2, 3, 5].map((pl) => { const rw = G.Prog.CUP_REWARDS[pl]; return el('div.li', el('b', { style: { minWidth: '8.5em' } }, t('cup.pl' + pl)), el('span', { style: { marginLeft: 'auto', textAlign: 'right' } }, G.fmtN(rw.ess) + ' ' + t('shards') + ' + ' + rw.prim + ' ✦' + (rw.trophy ? ' + ' + t('cup.trophy') : ''))); }), el('small.muted', t('cup.rules'))));
    return el('div.scr', top(t('mode.cup')), el('div.scroll', kids));
  };
  // ---------- modal de atualização ----------
  App.openUpdateModal = function (info) {
    if (!info) return;
    const plat = info.plat || (G.Updater ? G.Updater.platform() : 'pwa');
    const progBar = el('div.updbar', { style: { display: 'none' } }, el('i'));
    const statusTxt = el('small.muted', '');
    let m;
    const btnInstall = el('button.btn.primary', {
      onclick: async () => {
        btnInstall.disabled = true;
        progBar.style.display = 'block';
        statusTxt.textContent = t('upd.downloading', { n: 0 });
        try {
          const r = await G.Updater.install(info, (p) => {
            const pct = p && p.pct >= 0 ? p.pct : 0;
            progBar.firstChild.style.width = pct + '%';
            statusTxt.textContent = t('upd.downloading', { n: pct });
          });
          if (r && r.needsPermission) {
            G.ui.toast(t('upd.perm'), null, 5000);
            btnInstall.disabled = false;
            progBar.style.display = 'none';
            statusTxt.textContent = t('upd.perm');
          } else if (r && r.relaunching) {
            statusTxt.textContent = t('upd.relaunching');
            G.ui.toast(t('upd.relaunching'));
          } else if (r && r.downloaded) {
            statusTxt.textContent = t('upd.downloaded', { f: r.downloaded });
            G.ui.toast(t('upd.downloaded', { f: r.downloaded }), null, 4500);
            btnInstall.disabled = false;
          } else if (m) {
            m.close();
          }
        } catch (e) {
          G.ui.toast(t('upd.err'));
          statusTxt.textContent = t('upd.err') + (e && e.message ? ' (' + e.message + ')' : '');
          btnInstall.disabled = false;
        }
      }
    }, plat === 'pwa' ? t('upd.reload') : t('upd.install'));
    const body = el('div.col',
      el('p', t('upd.ver', { v: info.current, p: t('upd.plat.' + plat) })),
      info.notes ? el('pre.updnotes', info.notes.slice(0, 1200)) : null,
      progBar,
      statusTxt,
      el('div.row.wrap', { style: { marginTop: '.4rem' } },
        btnInstall,
        el('button.btn.ghost', { onclick: () => G.openExternal(info.url) }, t('upd.openRel'))));
    m = G.ui.modal(body, { title: t('upd.available', { v: info.version }), narrow: true });
  };
  // ---------- opções (organizadas por seções + sliders estilizados + Gore + sem Tela Cheia no Android) ----------
  S.settings = function () {
    const d = P(); const st = d.settings;
    if (st.gore == null) st.gore = true;
    const slider = (k, lbl) => {
      const pctEl = el('b.gsl-pct', Math.round((st[k] || 0) * 100) + '%');
      const inp = el('input.gslider', {
        type: 'range', min: 0, max: 1, step: 0.05, value: st[k],
        style: { '--p': Math.round((st[k] || 0) * 100) + '%' },
        oninput: (e) => {
          const v = +e.target.value;
          st[k] = v;
          const p = Math.round(v * 100) + '%';
          inp.style.setProperty('--p', p);
          pctEl.textContent = p;
          G.audio.setVol(st.music, st.sfx);
          G.Prog.save();
        },
        onchange: () => G.audio.play('card')
      });
      return el('div.set-row',
        el('div.set-rh', el('label', t(lbl)), pctEl),
        inp);
    };
    const opt = (k, vals, lbl, desc) => el('div.set-row',
      el('div.set-rh', el('label', t(lbl))),
      desc ? el('small.muted', t(desc)) : null,
      el('div.row.wrap', vals.map((v) => el('button.chip' + (st[k] === v[0] ? '.on' : ''), {
        onclick: () => { st[k] = v[0]; G.Prog.save(); if (k === 'gfx') G.applyGfx(); App.go('settings'); }
      }, v[1]))));
    const card = (icon, title, ...kids) => el('section.set-card',
      el('div.set-ch', el('span.set-ic', icon), el('h3', title)),
      el('div.set-cb', ...kids));

    const audioCard = card('♪', t('set.secAudio'),
      slider('music', 'set.music'),
      slider('sfx', 'set.sfx'));

    const combatCard = card('⚔', t('set.secCombat'),
      el('div.set-row',
        el('div.set-rh', el('label', t('set.lang'))),
        el('div.row.wrap', [['pt', 'Português (Brasil)'], ['en', 'English']].map(([k, l]) => el('button.chip' + (G.lang === k ? '.on' : ''), {
          onclick: () => { d.lang = k; G.lang = k; G.Prog.save(); App.go('settings'); }
        }, l)))),
      opt('speed', [[0.75, '0.75×'], [1, '1×'], [1.5, '1.5×'], [2, '2×']], 'set.speed'),
      opt('gfx', [['low', t('gfx.low')], ['med', t('gfx.med')], ['high', t('gfx.high')], ['ultra', t('gfx.ultra')]], 'set.gfx', 'gfx.help'),
      opt('gore', [[true, t('yes')], [false, t('no')]], 'set.gore', 'set.goreDesc'),
      opt('confirmEnd', [[true, t('yes')], [false, t('no')]], 'set.confirmEnd'),
      opt('privacy', [[true, t('yes')], [false, t('no')]], 'set.privacy'),
      (G.fullscreen && G.fullscreen.supported()) ? el('div.set-row',
        el('div.set-rh', el('label', t('set.fullscreen'))),
        el('small.muted', t('set.fullscreenHint')),
        el('div.row.wrap',
          el('button.btn.small', { onclick: async () => { await G.fullscreen.toggle(); App.go('settings'); } }, t(G.fullscreen.is() ? 'set.fullscreenExit' : 'set.fullscreenEnter')))) : null,
      (G.fullscreen && G.fullscreen.supported()) ? el('div.set-row',
        el('div.set-rh', el('label', t('set.fullscreenStart'))),
        el('div.row.wrap', [[true, t('yes')], [false, t('no')]].map((v) => el('button.chip' + (!!st.fullscreen === v[0] ? '.on' : ''), {
          onclick: async () => {
            st.fullscreen = v[0]; G.Prog.save(); G.fullscreen.syncStartup(v[0]);
            if (v[0] && !G.fullscreen.is()) await G.fullscreen.set(true);
            else if (!v[0] && G.fullscreen.is()) await G.fullscreen.set(false);
            App.go('settings');
          }
        }, v[1])))) : null);

    const syncSt = G.Sync ? G.Sync.status() : { connected: false };
    const syncCard = G.Sync ? (() => {
      if (!syncSt.connected) {
        const inp = el('input', { type: 'password', placeholder: t('sync.tokenPh'), autocomplete: 'off', style: { width: '100%' } });
        const btn = el('button.btn.primary.small', {
          onclick: async () => {
            if (!inp.value.trim()) return;
            btn.disabled = true; btn.textContent = t('sync.connecting');
            try {
              const r = await G.Sync.connect(inp.value);
              G.ui.toast(t(r.action === 'pulled' ? 'sync.pulled' : r.action === 'created' ? 'sync.created' : 'sync.pushed'));
              App.go('settings');
            } catch (e) {
              G.ui.toast(t('sync.err', { m: e.message || '?' }), null, 4500);
              btn.disabled = false; btn.textContent = t('sync.connect');
            }
          }
        }, t('sync.connect'));
        return card('☁', t('set.secCloud'),
          el('small.muted', t('sync.desc')),
          el('small.muted', t('sync.step')),
          el('div.col', { style: { gap: '.45rem' } }, inp,
            el('div.row.wrap', btn, el('button.btn.small', { onclick: () => G.openExternal(G.Sync.TOKEN_URL) }, t('sync.genToken')))));
      }
      const fmtTime = (ts) => ts ? new Date(ts).toLocaleString(G.lang === 'en' ? 'en-US' : 'pt-BR') : '—';
      const runSync = async (mode) => {
        if (mode === 'pull' && !(await G.ui.confirm(t('sync.pullQ')))) return;
        if (mode === 'push' && !(await G.ui.confirm(t('sync.pushQ')))) return;
        try {
          const r = await G.Sync.sync(mode);
          G.ui.toast(t(r.action === 'pulled' ? 'sync.pulled' : r.action === 'pushed' ? 'sync.pushed' : 'sync.uptodate'));
          App.go('settings');
        } catch (e) { G.ui.toast(t('sync.err', { m: e.message || '?' }), null, 4500); }
      };
      return card('☁', t('set.secCloud'),
        el('div.row.wrap', { style: { gap: '.45rem', alignItems: 'center' } },
          el('span.set-pill.ok', '● ' + t('sync.connected', { u: syncSt.user || 'GitHub' })),
          el('small.muted', t('sync.last', { t: fmtTime(syncSt.lastSync) }))),
        el('div.row.wrap',
          el('button.btn.primary.small', { onclick: () => runSync('auto') }, t('sync.now')),
          el('button.btn.small', { onclick: () => runSync('push') }, t('sync.push')),
          el('button.btn.small', { onclick: () => runSync('pull') }, t('sync.pull')),
          el('button.btn.small.ghost', { onclick: async () => { if (await G.ui.confirm(t('sync.disconnectQ'))) { G.Sync.disconnect(); App.go('settings'); } } }, t('sync.disconnect'))),
        el('div.set-row',
          el('div.set-rh', el('label', t('sync.auto'))),
          el('div.row.wrap', [[true, t('yes')], [false, t('no')]].map((v) => el('button.chip' + (!!syncSt.auto === v[0] ? '.on' : ''), { onclick: () => { G.Sync.setAuto(v[0]); App.go('settings'); } }, v[1])))));
    })() : null;

    const updCard = G.Updater ? (() => {
      const plat = G.Updater.platform();
      const last = G.Updater.last;
      const btn = el('button.btn.small', {
        onclick: async () => {
          btn.disabled = true; btn.textContent = t('upd.checking');
          const info = await G.Updater.check();
          btn.disabled = false; btn.textContent = t('upd.check');
          if (info.available) App.openUpdateModal(info);
          else if (info.err === 'offline') G.ui.toast(t('upd.offline'));
          else if (info.err === 'no_release') G.ui.toast(t('upd.noRelease'));
          else G.ui.toast(t('upd.upToDate', { v: info.current }));
          App.go('settings');
        }
      }, t('upd.check'));
      return card('✦', t('set.secApp'),
        el('div.row.wrap', { style: { gap: '.45rem', alignItems: 'center' } },
          el('span.set-pill', 'v' + ((last && last.current) || G.VERSION)),
          el('small.muted', t('upd.plat.' + plat))),
        el('div.row.wrap',
          btn,
          last && last.available ? el('button.btn.primary.small', { onclick: () => App.openUpdateModal(last) }, t('upd.available', { v: last.version })) : null,
          (window.orvalonDesktop && window.orvalonDesktop.quit) ? el('button.btn.small.ghost.danger', {
            onclick: async () => {
              if (await G.ui.confirm(G.lang === 'en' ? 'Exit Almas de Orvalon?' : 'Deseja sair de Almas de Orvalon?', G.lang === 'en' ? 'Exit' : 'Sair')) {
                window.orvalonDesktop.quit();
              }
            }
          }, G.lang === 'en' ? 'Exit game' : 'Sair do jogo') : null));
    })() : null;

    const dataCard = card('❖', t('set.secData'),
      el('small.muted', t('set.backupDesc')),
      el('div.row.wrap',
        el('button.btn.small', { onclick: async () => { const c = G.Prog.exportCode(); let ok = false; try { await navigator.clipboard.writeText(c); ok = true; } catch (e) { } const ta = el('textarea', { readonly: true, style: { width: '100%', height: '120px', fontSize: '.7rem' } }); ta.value = c; G.ui.modal(el('div.col', el('p', t(ok ? 'set.copied' : 'set.copyManual')), ta), { title: t('set.export'), narrow: true }); setTimeout(() => ta.select(), 100); } }, t('set.export')),
        el('button.btn.small', { onclick: () => { const ta = el('textarea', { placeholder: 'ORV1:…', style: { width: '100%', height: '120px', fontSize: '.7rem' } }); let m; m = G.ui.modal(el('div.col', el('p', t('set.importDesc')), ta, el('button.btn.primary', { onclick: async () => { if (!(await G.ui.confirm(t('set.importQ')))) return; if (G.Prog.importCode(ta.value)) { G.ui.toast(t('set.imported')); setTimeout(() => location.reload(), 600); } else G.ui.toast(t('set.importBad')); } }, t('set.import'))), { title: t('set.import'), narrow: true }); } }, t('set.import')),
        el('button.btn.small', { onclick: () => App.go('tutorial', 0) }, t('mode.learn'))),
      el('div.set-danger',
        el('button.btn.small.ghost.danger', { onclick: async () => { if (await G.ui.confirm(t('set.resetQ'))) { G.Prog.reset(); location.reload(); } } }, t('set.reset'))));

    const body = el('div.scroll', el('div.set-wrap',
      audioCard, combatCard, syncCard, updCard, dataCard,
      el('p.muted.set-cred', t('set.credits'))));
    return el('div.scr', top(t('settings')), body);
  };
  // ---------- tutorial ----------
  S.tutorial = function (ch) {
    const T = G.TUT; ch = G.clamp(ch || 0, 0, T.length - 1); const c = T[ch];
    const side = el('div.row.wrap', { style: { gap: '.35rem' } }, T.map((x, i) => el('button.chip' + (i === ch ? '.on' : ''), { onclick: () => App.go('tutorial', i) }, (i + 1) + '. ' + G.L(x.t))));
    const art = el('div.prose');
    c.b.forEach((b) => {
      if (b.p) art.appendChild(el('p', { html: G.L(b.p) }));
      if (b.h) art.appendChild(el('h3', G.L(b.h)));
      if (b.cards) art.appendChild(el('div.cards-row', b.cards.map((id) => { const n = G.ui.card(id, { w: Math.min(190, innerWidth / 2.4) }); n.addEventListener('click', () => G.ui.zoom(id)); return n; })));
      if (b.ex) art.appendChild(el('div.example', el('b.gold', G.L(b.ex.t)), el('ol', G.L(b.ex.s).map((s) => el('li', { html: s })))));
      if (b.list) art.appendChild(el('ul', G.L(b.list).map((s) => el('li', { html: s }))));
    });
    if (ch === T.length - 1 && !P().tutorialDone) { P().tutorialDone = true; G.Prog.save(); const a = G.Prog.checkAch(); a.forEach((x) => G.ui.toast(t('achUnlocked', { n: G.L(x.n) }), 'ach')); }
    const nav = el('div.row', { style: { justifyContent: 'space-between', margin: '1.4rem 0' } }, ch > 0 ? el('button.btn', { onclick: () => App.go('tutorial', ch - 1) }, t('prev')) : el('span'), ch < T.length - 1 ? el('button.btn.primary', { onclick: () => App.go('tutorial', ch + 1) }, t('next')) : el('button.btn.primary', { onclick: () => App.setup('adv') }, t('tut.practice')));
    return el('div.scr', top(t('mode.learn')), el('div.scroll', el('div.section', side, el('h2', { style: { margin: '1rem 0 .3rem', fontSize: '2rem' } }, (ch + 1) + '. ' + G.L(c.t)), art, nav)));
  };
})(typeof window !== 'undefined' ? window : globalThis);
