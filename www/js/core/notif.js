/* Almas de Orvalon — Central de Notificações (vendas, negociações, trocas, campeonatos, novidades e lembretes) */
(function (root) {
  const G = root.G;
  const N = G.Notif = {};
  const L = (pt, en) => (G.lang === 'en' ? en : pt);

  function ensure() {
    const d = G.Prog.d;
    if (!d) return { list: [], read: {} };
    if (!Array.isArray(d.notifs)) d.notifs = [];
    if (!d.notifRead || typeof d.notifRead !== 'object') d.notifRead = {};
    return { list: d.notifs, read: d.notifRead };
  }

  function relTime(ts) {
    if (!ts) return L('agora', 'now');
    const sec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (sec < 30) return L('agora', 'just now');
    if (sec < 60) return L(`há ${sec}s`, `${sec}s ago`);
    const min = Math.floor(sec / 60);
    if (min < 60) return L(`há ${min} min`, `${min}m ago`);
    const hr = Math.floor(min / 60);
    if (hr < 24) return L(`há ${hr}h`, `${hr}h ago`);
    const days = Math.floor(hr / 24);
    return L(`há ${days}d`, `${days}d ago`);
  }

  // Lembretes dinâmicos (Campeonato, Novidades, Calendário, Atualização, Fragmentos)
  function dynamicReminders() {
    const d = G.Prog.d;
    if (!d || !d.onboarded) return [];
    const { read } = ensure();
    const out = [];
    const today = G.todayKey ? G.todayKey() : String(G.dayIndex());

    // 1. Campeonato: embate do dia disponível ou inscrições abertas
    try {
      G.Prog.cupSync();
      const ci = G.Prog.cupInfo();
      const c = d.cup;
      const mine = c && c.id === ci.idx;
      if (mine && G.Prog.cupCanPlay()) {
        const id = 'dyn_cup_play_' + ci.idx + '_' + c.round;
        out.push({
          id, dyn: true, cat: 'cup', icon: 'trophy', read: !!read[id], at: Date.now() - 1000,
          title: L(`Embate do Campeonato disponível hoje!`, `Championship bout ready today!`),
          body: L(`${G.L(ci.name)} · Rodada ${c.round + 1} de 6. Jogue hoje para não perder por W.O.`, `${G.L(ci.name)} · Round ${c.round + 1} of 6. Play today to avoid forfeit.`),
          nav: ['cup']
        });
      } else if (!mine && ci.reg) {
        const info = G.Prog.myCupTier();
        if (info && info.tier) {
          const id = 'dyn_cup_reg_' + ci.idx;
          out.push({
            id, dyn: true, cat: 'cup', icon: 'trophy', read: !!read[id], at: Date.now() - 2000,
            title: L(`Inscrições abertas: ${G.L(ci.name)}`, `Registration open: ${G.L(ci.name)}`),
            body: L(`Você está classificado (${G.t('cup.' + info.tier)}). Garanta sua vaga na chave de 64!`, `You qualified (${G.t('cup.' + info.tier)}). Lock your spot in the 64-player bracket!`),
            nav: ['cup']
          });
        }
      }
    } catch (e) { }

    // 2. Novidades não lidas
    const latest = G.NEWS && G.NEWS[0];
    if (latest && d.lastSeenNews !== latest.id) {
      const id = 'dyn_news_' + latest.id;
      out.push({
        id, dyn: true, cat: 'news', icon: 'news', read: !!read[id], at: Date.now() - 3000,
        title: L(`Novidade: ${G.L(latest.title)}`, `News: ${G.L(latest.title)}`),
        body: L(G.L(latest.tag) + ' · Toque para conferir as notas e novas cartas.', G.L(latest.tag) + ' · Tap to view notes and new cards.'),
        nav: ['news']
      });
    }

    // 3. Atualização do aplicativo
    if (G.Updater && G.Updater.last && G.Updater.last.available) {
      const id = 'dyn_upd_' + G.Updater.last.version;
      out.push({
        id, dyn: true, cat: 'news', icon: 'spark', read: !!read[id], at: Date.now() - 3500,
        title: L(`Nova versão v${G.Updater.last.version} disponível!`, `New version v${G.Updater.last.version} available!`),
        body: L('Toque para ver detalhes e atualizar o jogo.', 'Tap to see details and update the game.'),
        action: 'update'
      });
    }

    // 4. Oferenda diária do Ciclo das Luas
    if (G.Prog.calCanClaim()) {
      const id = 'dyn_cal_' + today;
      out.push({
        id, dyn: true, cat: 'news', icon: 'moon', read: !!read[id], at: Date.now() - 4000,
        title: L('Oferenda do Ciclo das Luas aguardando', 'Cycle of Moons offering waiting'),
        body: L('Resgate sua recompensa diária de Essência e fragmentos no Calendário.', 'Claim your daily Essence and fragment reward in the Calendar.'),
        nav: ['calendar']
      });
    }

    // 5. Leilão ao vivo agora
    try {
      if (G.Market && G.Market.state) {
        const mk = G.Market.state();
        const now = Date.now();
        const live = (mk.auctions || []).find((a) => G.Market.auctionStatus(a, now) === 'live');
        if (live) {
          const id = 'dyn_auc_' + live.id;
          out.push({
            id, dyn: true, cat: 'market', icon: 'gavel', read: !!read[id], at: live.startsAt,
            title: L(`Leilão AO VIVO: ${live.title}`, `Auction LIVE: ${live.title}`),
            body: L(`Lote com ${live.cards.length} carta(s) · lance atual ${G.fmtN(live.currentBid || live.startBid)} Coroas.`, `${live.cards.length}-card lot · current bid ${G.fmtN(live.currentBid || live.startBid)} Crowns.`),
            nav: ['market', 'auctions']
          });
        }
      }
    } catch (e) { }

    // 6. Fragmentos excedentes prontos para conversão
    const ex = G.Prog.excessFragSummary ? G.Prog.excessFragSummary() : { totalFrags: 0, totalEss: 0 };
    if (ex.totalEss >= 15) {
      const id = 'dyn_exfrag_' + today + '_' + Math.floor(ex.totalEss / 15);
      out.push({
        id, dyn: true, cat: 'market', icon: 'shard', read: !!read[id], at: Date.now() - 5000,
        title: L(`${G.fmtN(ex.totalEss)} Essência em fragmentos excedentes`, `${G.fmtN(ex.totalEss)} Essence in excess fragments`),
        body: L(`Você tem ${G.fmtN(ex.totalFrags)} fragmentos sobrando que podem ser convertidos em Essência.`, `You have ${G.fmtN(ex.totalFrags)} surplus fragments ready to convert into Essence.`),
        nav: ['market', 'clean']
      });
    }

    return out;
  }

  N.all = function () {
    const { list } = ensure();
    const dyn = dynamicReminders();
    return dyn.concat(list.slice()).sort((a, b) => (Number(a.read) - Number(b.read)) || ((b.at || 0) - (a.at || 0)));
  };

  N.unreadCount = function () {
    return N.all().filter((x) => !x.read).length;
  };

  N.push = function (o) {
    const { list } = ensure();
    const item = {
      id: 'n_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 9999),
      cat: o.cat || 'market',
      icon: o.icon || 'bell',
      title: o.title || '',
      body: o.body || '',
      nav: o.nav || null,
      at: Date.now(),
      read: false
    };
    list.unshift(item);
    if (list.length > 50) list.length = 50;
    G.Prog.save();
    N.refreshBadges();
    if (G.ui && G.ui.toast && G.App && G.App.cur !== 'duel') {
      G.ui.toast('🔔 ' + item.title, null, 3400);
    }
    return item;
  };

  N.markRead = function (id) {
    const { list, read } = ensure();
    const found = list.find((x) => x.id === id);
    if (found) found.read = true;
    else read[id] = 1;
    G.Prog.save();
    N.refreshBadges();
  };

  N.markAllRead = function () {
    const { list, read } = ensure();
    list.forEach((x) => { x.read = true; });
    dynamicReminders().forEach((x) => { read[x.id] = 1; });
    G.Prog.save();
    N.refreshBadges();
  };

  N.clearRead = function () {
    const { list } = ensure();
    G.Prog.d.notifs = list.filter((x) => !x.read);
    G.Prog.save();
    N.refreshBadges();
  };

  N.refreshBadges = function () {
    const count = N.unreadCount();
    document.querySelectorAll('.notif-bell').forEach((btn) => {
      let b = btn.querySelector('.notif-cnt');
      if (count > 0) {
        if (!b) { b = G.el('span.notif-cnt'); btn.appendChild(b); }
        b.textContent = count > 99 ? '99+' : String(count);
        btn.classList.add('has-unread');
      } else {
        if (b) b.remove();
        btn.classList.remove('has-unread');
      }
    });
  };

  N.bellButton = function () {
    const count = N.unreadCount();
    return G.el('button.btn.icon.ghost.notif-bell' + (count ? '.has-unread' : ''), {
      'aria-label': L('Notificações', 'Notifications'),
      title: L('Notificações', 'Notifications'),
      onclick: () => N.openCenter()
    }, G.el('span', { html: G.ICON.bell }), count ? G.el('span.notif-cnt', count > 99 ? '99+' : String(count)) : null);
  };

  N.openCenter = function () {
    const el = G.el;
    let cat = 'all';
    let modalRef = null;
    const wrap = el('div.col.notif-wrap');

    const draw = () => {
      const items = N.all();
      const filtered = cat === 'all' ? items : items.filter((x) => x.cat === cat);
      const cats = [
        ['all', L('Todas', 'All')],
        ['market', L('Mercado', 'Market')],
        ['cup', L('Campeonato', 'Championship')],
        ['news', L('Novidades', 'News')]
      ];
      const tabs = el('div.row.wrap', { style: { gap: '.35rem' } },
        cats.map(([k, lb]) => {
          const cnt = (k === 'all' ? items : items.filter((x) => x.cat === k)).filter((x) => !x.read).length;
          return el('button.chip' + (cat === k ? '.on' : ''), { onclick: () => { cat = k; draw(); } }, lb, cnt ? el('b.badge', String(cnt)) : null);
        })
      );

      const tools = el('div.row.wrap', { style: { justifyContent: 'space-between', marginTop: '.2rem' } },
        el('small.muted', L(`${N.unreadCount()} não lida(s)`, `${N.unreadCount()} unread`)),
        el('div.row', { style: { gap: '.4rem' } },
          el('button.btn.small.ghost', { onclick: () => { N.markAllRead(); draw(); } }, L('Marcar todas lidas', 'Mark all read')),
          el('button.btn.small.ghost', { onclick: () => { N.clearRead(); draw(); } }, L('Limpar lidas', 'Clear read'))
        )
      );

      const listEl = filtered.length
        ? el('div.notif-list', filtered.map((n) => {
          const ic = G.ICON[n.icon] || G.ICON.bell;
          return el('button.notif-item' + (n.read ? '.read' : '.unread'), {
            onclick: () => {
              N.markRead(n.id);
              if (modalRef) modalRef.close();
              if (n.action === 'update' && G.Updater && G.Updater.last) G.App.openUpdateModal(G.Updater.last);
              else if (n.nav && G.App) G.App.go(n.nav[0], n.nav[1]);
            }
          },
          el('span.notif-ic.cat-' + n.cat, { html: ic }),
          el('div.notif-body',
            el('div.notif-top', el('b', n.title), el('small.muted', relTime(n.at))),
            el('p', n.body)
          ),
          !n.read ? el('i.notif-dot') : null);
        }))
        : el('div.notif-empty', el('span', { html: G.ICON.bell }), el('p.muted', L('Nenhuma notificação nesta categoria.', 'No notifications in this category.')));

      G.fill(wrap, tabs, tools, listEl);
    };

    draw();
    modalRef = G.ui.modal(wrap, { title: L('Central de Notificações', 'Notifications Center') });
  };

  let _timer = null;
  N.startTicker = function () {
    if (_timer) return;
    const run = () => {
      try {
        if (G.Market && G.Market.tick) {
          const changed = G.Market.tick();
          if (changed) {
            N.refreshBadges();
            if (G.App && G.App.cur === 'market' && G.MarketUI && G.MarketUI.onLiveUpdate) {
              G.MarketUI.onLiveUpdate();
            }
          }
        }
      } catch (e) { }
    };
    setTimeout(run, 1800);
    _timer = setInterval(run, 5000);
  };
})(typeof window !== 'undefined' ? window : globalThis);
