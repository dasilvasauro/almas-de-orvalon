/* Almas de Orvalon — renderização de cartas e utilitários de interface */
(function (root) {
  const G = root.G; const el = G.el;
  G.lang = G.lang || 'pt';
  G.L = (o) => (o ? (o[G.lang] || o.pt || '') : '');
  G.uiUrl = (n) => (G.UI && G.UI[n]) || 'assets/ui/' + n + '.webp';
  G.artUrl = (id) => (G.ART && G.ART[id]) || 'assets/cards/' + id + '.webp';
  G.arenaUrl = (id) => (G.ARENAS_IMG && G.ARENAS_IMG[id]) || 'assets/arenas/' + id + '.jpg';
  const sv = (d, stroke) => `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="${stroke ? 'none' : 'currentColor'}" stroke="${stroke ? 'currentColor' : 'none'}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const I = G.ICON = {
    ign: sv('M12 2c1 4-3 5-3 9a3 3 0 006 0c0-2-1-3-1-3 3 1 4 4 4 6a6 6 0 01-12 0c0-5 5-7 6-12z'),
    sac: sv('M12 2l2.6 6.3L21 9l-5 4.4 1.6 6.6L12 16.6 6.4 20l1.6-6.6L3 9l6.4-.7z'),
    occ: sv('M12 5C6 5 2 12 2 12s4 7 10 7 10-7 10-7-4-7-10-7zm0 11a4 4 0 110-8 4 4 0 010 8z'),
    ene: sv('M13 2L4 14h7l-1 8 9-12h-7z'),
    pri: sv('M5 20C5 9 12 4 21 3c0 9-5 16-15 16zM5 20l9-9'),
    neu: sv('M12 3l8 9-8 9-8-9z'),
    shard: sv('M12 2l6 7-6 13L6 9z'),
    booster: sv('M6 2h12v20H6zM9 6h6M9 10h6'),
    gear: '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1z"/></svg>',
    back: sv('M15 5l-7 7 7 7', 1), close: sv('M6 6l12 12M18 6L6 18', 1),
    play: sv('M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 15.6 7.1 18.2 8 12.7 4 8.8l5.5-.8z'),
    decks: sv('M4 6h12v14H4zM8 2h12v14', 1), coll: sv('M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z', 1),
    shop: sv('M5 8h14l-1 12H6zM9 8a3 3 0 016 0', 1), prof: sv('M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-4 4-6 8-6s7 2 8 6', 1),
    trophy: sv('M7 4h10v5a5 5 0 01-10 0zM5 5H3a3 3 0 003 4M19 5h2a3 3 0 01-3 4M12 14v4M8 21h8', 1),
    pause: sv('M7 5h3v14H7zM14 5h3v14h-3z'), resume: sv('M7 4l13 8-13 8z'), log: sv('M5 6h14M5 12h14M5 18h9', 1), flag: sv('M5 21V4h11l-2 4 2 4H5', 1), eye: sv('M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z', 1),
    sun: '<svg viewBox="0 0 24 24" width="1em" height="1em"><circle cx="12" cy="12" r="5" fill="currentColor"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M4 20l3-3M17 7l3-3" stroke="currentColor" stroke-width="2"/></svg>',
    moon: '<svg viewBox="0 0 24 24" width="1em" height="1em"><path d="M20 15A8 8 0 019 4a8 8 0 1011 11z" fill="currentColor"/></svg>',
    fs: sv('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', 1),
    fsExit: sv('M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5', 1),
    power: sv('M18.36 6.64a9 9 0 1 1-12.73 0M12 2v10', 1),
    news: sv('M4 5h13v14a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm13 4h3v10a2 2 0 01-2 2h-1M8 9h5M8 13h5M8 17h3', 1),
    market: sv('M3 9l2-5h14l2 5M4 9v10a1 1 0 001 1h14a1 1 0 001-1V9M9 20v-6h6v6', 1),
    crown: sv('M3 18h18l-2-11-4.5 4.5L12 5l-2.5 6.5L5 7zM4 20h16'),
    gavel: sv('M14 4l6 6-2 2-6-6 2-2zM11 7l6 6-3 3-6-6 3-3zM9 13l-6 6M4 20h10', 1),
    bell: sv('M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0', 1),
    swap: sv('M17 3l4 4-4 4M3 7h18M7 21l-4-4 4-4M21 17H3', 1),
    chart: sv('M4 19h16M7 16v-5M12 16V7M17 16v-8', 1),
    spark: sv('M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z')
  };
  G.orb = (aff) => el('span.orb.' + aff, { html: I[aff], title: G.L(G.AFF[aff]) });
  G.costEl = (cost) => el('span.cost', cost.map((a) => G.orb(a)));
  G.res = (icon, v, title) => el('span.res', { title }, el('span', { html: I[icon] }), String(v));
  G.cardName = (id) => (G.CARDS[id] ? G.L(G.CARDS[id].name) : (G.RUNES && G.RUNES[id] ? G.L(G.RUNES[id].name) : String(id || '')));
  G.kindLabel = function (c) {
    const t = G.t;
    switch (c.kind) {
      case 'creature': return G.L(G.RACE[c.race]);
      case 'effect': return t(c.mode === 'cont' ? 'kind.effectCont' : 'kind.effectInst');
      case 'god': return G.L(G.KIND.god) + ' · ' + G.L(G.AFF[c.aff]);
      case 'charge': return G.L(G.KIND.charge);
      default: return G.L(G.KIND[c.kind]);
    }
  };
  G.ui = {};
  G.ui.card = function (id, o) {
    o = o || {}; const c = G.CARDS[id]; const w = o.w || 200; const t = G.t;
    const nm = G.L(c.name) || '';
    const nameCls = nm.length > 26 ? '.xlong-name' : (nm.length > 19 ? '.long-name' : '');
    let denseCls = '';
    if (!o.mini && c.kind === 'creature') {
      let score = (c.attacks ? c.attacks.length : 0) * 44;
      if (c.ab) score += 34 + (G.abilityText(c.ab, G.lang) || '').length * 0.72;
      (c.attacks || []).forEach((a) => { score += (G.attackText(a, G.lang) || '').length * 0.68; });
      if ((c.attacks && c.attacks.length >= 3) || score > 205) denseCls = '.xdense';
      else if (score > 142) denseCls = '.dense';
    }
    const isFullArt = (c.rarity === 'L' || c.rarity === 'E' || !!c.legend) && c.kind !== 'charge';
    const node = el('div.card.k-' + c.kind + (c.legend ? '.legend' : '') + (isFullArt ? '.fullart' : '') + (c.variantOf ? '.variant' : '') + (c.aff ? '.a-' + c.aff : '') + '.r-' + c.rarity + (c.attacks && c.attacks.length >= 3 ? '.atk3' : '') + nameCls + denseCls + (o.mini ? '.mini' : '') + (o.grid ? '.static' : ''), { style: o.noW ? null : { '--cw': w + 'px' }, dataset: { id } });
    const head = el('div.chead', el('span.cname', nm));
    if (c.kind === 'creature') head.appendChild(el('span.chp', el('small', t('hp')), String(c.hp + (o.hpBonus || 0))));
    if (c.kind === 'creature' || c.kind === 'charge' || c.kind === 'god') head.appendChild(G.orb(c.aff));
    const art = el('div.cart', isFullArt ? null : el('img.cart-img', { src: G.artUrl(c.art), alt: '', loading: o.grid ? 'lazy' : 'eager', decoding: 'async', draggable: 'false' }));
    if (c.kind === 'creature') { art.appendChild(el('span.cbadge', c.stage ? t('stage.asc') : t('stage.basic'))); if (c.legend) art.appendChild(el('span.cbadge.leg', t('legend'))); if (c.variantOf) art.appendChild(el('span.cbadge.var', t('variant'))); if (c.faction && G.FACTIONS) art.appendChild(el('span.cfac.s-' + G.FACTIONS[c.faction].side, G.L(G.FACTIONS[c.faction].name))); }
    if (c.kind === 'effect' && c.mode === 'cont') art.appendChild(el('span.cbadge', t('cont')));
    if (c.kind === 'trap') art.appendChild(el('span.cbadge.trap', t('trap.badge')));
    if (c.kind === 'unique') art.appendChild(el('span.cbadge.uniq', t('unique.badge')));
    const reg = c.region ? G.L(G.REGIONS[c.region].name) : '';
    const type = el('div.ctype', el('span', G.kindLabel(c) + (c.kind === 'creature' ? ' · ' + G.L(G.AFF[c.aff]) : '')), el('span', reg));
    const cin = el('div.cin',
      isFullArt ? el('img.cbg-blur', { src: G.artUrl(c.art), alt: '', loading: o.grid ? 'lazy' : 'eager', decoding: 'async', draggable: 'false' }) : null,
      isFullArt ? el('img.cbg-img', { src: G.artUrl(c.art), alt: '', loading: o.grid ? 'lazy' : 'eager', decoding: 'async', draggable: 'false' }) : null,
      isFullArt ? el('div.cbg-fade') : null,
      head
    );
    if (c.sub) cin.appendChild(el('div.csub', G.L(c.sub)));
    cin.appendChild(art); cin.appendChild(type);
    if (!o.mini) {
      const body = el('div.cbody');
      if (c.kind === 'creature') {
        if (c.ab) body.appendChild(el('div.cab', el('b', t('gift') + ': ' + G.L(c.ab.name) + ' '), G.abilityText(c.ab, G.lang)));
        c.attacks.forEach((a) => {
          let d = a.dmg ? String(a.dmg) : ''; if (a.fx.some((f) => f.t === 'coins')) d = a.dmg ? a.dmg + '+' : a.fx.find((f) => f.t === 'coins').v + '×'; if (a.fx.some((f) => ['perCharge', 'perDmg', 'perBench', 'tag', 'vsCond', 'vsDamaged', 'vsRace', 'coinPlus', 'twinShot', 'roulette', 'vengeance', 'perHeat'].includes(f.t)) && a.dmg) d += '+';
          const tx = G.attackText(a, G.lang);
          body.appendChild(el('div.catk', G.costEl(a.cost), el('span.an', G.L(a.name)), el('span.ad', d), tx ? el('div.at', tx) : null));
        });
      } else body.appendChild(el('div.ctext', G.cardText(c, G.lang)));
      cin.appendChild(body);
      if (c.kind === 'creature') {
        const wk = G.weakOf ? G.weakOf(c) : (Object.keys(G.WEAK).find((k) => k === c.aff) ? G.WEAK[c.aff] : null);
        cin.appendChild(el('div.cfoot',
          el('span', t('weak') + ' ', wk ? G.orb(wk) : '—', wk ? '+30' : ''),
          el('span', t('resist') + ' ', c.res ? G.orb(c.res) : '—', c.res ? '−20' : ''),
          el('span', t('retreat') + ' ', c.ret ? G.costEl(Array(c.ret).fill('neu')) : '0')));
      }
      let flavEl = null;
      if (c.flavor) { flavEl = el('div.cflav', G.L(c.flavor)); cin.appendChild(flavEl); }
      cin.appendChild(el('div.cset', el('span', el('i.rar.' + c.rarity), ' ' + G.L(G.RARITY[c.rarity])), el('span', c.from ? t('ascFrom', { n: G.cardName(c.from) }) : '', ' ', (G.CARD_ORDER.indexOf(id) + 1) + '/' + G.CARD_ORDER.length)));
      // Garante que NENHUM ataque, Dom ou texto importante seja cortado em qualquer resolução/idioma
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => {
          if (!body.isConnected || body.clientHeight <= 0) return;
          if (body.scrollHeight <= body.clientHeight + 1) return;
          if (flavEl) flavEl.style.display = 'none';
          if (body.scrollHeight <= body.clientHeight + 1) return;
          const ratios = ['16/9', '16/8.2', '16/7.4'];
          let fs = parseFloat(getComputedStyle(body).fontSize) || 10;
          const minFs = Math.max(5.5, fs * 0.68);
          for (let step = 0; step < 8 && body.scrollHeight > body.clientHeight + 1; step++) {
            if (step < ratios.length) art.style.aspectRatio = ratios[step];
            fs = Math.max(minFs, fs * 0.93);
            body.style.fontSize = fs.toFixed(2) + 'px';
            body.style.gap = '0.08em';
          }
        });
      }
    }
    node.appendChild(cin);
    return node;
  };
  G.ui.back = (w) => el('div.cback' + ((w || 100) < 56 ? '.tiny' : ''), { style: { '--cw': (w || 100) + 'px' } }, el('span', 'ORVALON'));
  G.pal = (id) => (G.PALETTE && (G.PALETTE[id] || G.PALETTE[(G.CARDS[id] || {}).art])) || ['#c98bff', '#6fe3d6'];
  // pré-carrega e decodifica artes (mantidas em memória para evitar engasgos durante o duelo)
  G._imgCache = G._imgCache || {};
  G.preloadArt = (ids) => Promise.race([Promise.all(G.uniq(ids).map((id) => { if (G._imgCache[id]) return Promise.resolve(); const im = new Image(); im.src = G.artUrl(id); G._imgCache[id] = im; return im.decode ? im.decode().catch(() => { }) : Promise.resolve(); })), G.sleep(4000)]);
  G.preloadArena = (id) => {
    const key = 'arena:' + id;
    if (G._imgCache[key]) return Promise.resolve();
    return new Promise((res) => { const im = new Image(); im.onload = im.onerror = () => res(); im.src = G.arenaUrl(id); G._imgCache[key] = im; if (im.decode) im.decode().then(res).catch(res); });
  };

  // ---------- modais ----------
  const mroot = () => document.getElementById('modal-root');
  G.ui.modal = function (content, o) {
    o = o || {};
    const panel = el('div.panel' + (o.narrow ? '.narrow' : ''), o.title ? el('h2', o.title) : null, content);
    const veil = el('div.veil', panel);
    const close = () => { if (veil.classList.contains('closing')) return; veil.classList.add('closing'); setTimeout(() => veil.remove(), 230); if (o.onClose) o.onClose(); };
    if (o.dismiss !== false) { panel.prepend(el('button.btn.icon.ghost.x', { html: I.close, 'aria-label': G.t('close'), onclick: close })); veil.addEventListener('click', (e) => { if (e.target === veil) close(); }); }
    mroot().appendChild(veil); return { close, el: panel, veil };
  };
  G.ui.sheet = function (content, o) {
    o = o || {};
    const veil = el('div.veil', { style: { alignItems: 'flex-end', padding: 0, background: 'rgba(6,3,9,.45)' } });
    const sh = el('div.sheet', content);
    const close = () => { if (sh.classList.contains('closing')) return; veil.classList.add('closing'); sh.classList.add('closing'); setTimeout(() => { veil.remove(); sh.remove(); }, 240); if (o.onClose) o.onClose(); };
    veil.addEventListener('click', close);
    mroot().appendChild(veil); mroot().appendChild(sh); return { close, el: sh };
  };
  G.ui.toast = function (msg, cls, ms) {
    const box = document.getElementById('toasts'); const n = el('div.toast' + (cls ? '.' + cls : ''), msg);
    box.appendChild(n); setTimeout(() => { n.style.transition = 'opacity .4s'; n.style.opacity = 0; setTimeout(() => n.remove(), 400); }, ms || 2600);
  };
  G.ui.confirm = (text, ok, cancel) => new Promise((res) => {
    let m; let settled = false; const done = (v) => { if (settled) return; settled = true; res(v); m.close(); };
    m = G.ui.modal(el('div.col', el('p', text), el('div.row', { style: { justifyContent: 'flex-end' } }, el('button.btn.ghost', { onclick: () => done(false) }, cancel || G.t('cancel')), el('button.btn.primary', { onclick: () => done(true) }, ok || G.t('confirm')))), { narrow: true, onClose: () => { if (!settled) { settled = true; res(false); } } });
  });
  G.ui.getTextZoom = function () {
    let v = 1.2;
    try {
      const s = G.Prog && G.Prog.d && G.Prog.d.settings;
      if (s && s.textZoom) v = s.textZoom;
      else { const ls = parseFloat(localStorage.getItem('orvalon_text_zoom') || ''); if (ls >= 1 && ls <= 1.8) v = ls; }
    } catch (e) { }
    return Math.min(1.8, Math.max(1.0, Math.round(v * 5) / 5));
  };
  G.ui.setTextZoom = function (v) {
    v = Math.min(1.8, Math.max(1.0, Math.round(v * 5) / 5));
    try {
      if (G.Prog && G.Prog.d && G.Prog.d.settings) { G.Prog.d.settings.textZoom = v; G.Prog.save(); }
      localStorage.setItem('orvalon_text_zoom', String(v));
    } catch (e) { }
    return v;
  };
  G.ui.cardReader = function (id, fontScale) {
    const c = G.CARDS[id]; if (!c) return el('div.creader');
    const t = G.t; const sc = fontScale || G.ui.getTextZoom();
    const meta = [G.kindLabel(c)];
    if (c.aff) meta.push(G.L(G.AFF[c.aff]));
    if (c.kind === 'creature') meta.push(c.stage ? t('stage.asc') : t('stage.basic'));
    if (c.legend) meta.push(t('legend'));
    if (c.variantOf) meta.push(t('variant'));
    if (c.kind === 'unique') meta.push(t('unique.badge'));
    if (c.region && G.REGIONS[c.region]) meta.push(G.L(G.REGIONS[c.region].name));
    if (c.faction && G.FACTIONS && G.FACTIONS[c.faction]) meta.push(G.L(G.FACTIONS[c.faction].name));
    const head = el('div.cr-head',
      el('div.cr-title-row',
        c.aff ? G.orb(c.aff) : null,
        el('div.cr-title', el('h3', G.L(c.name)), c.sub ? el('small.cr-sub', G.L(c.sub)) : null),
        c.kind === 'creature' ? el('div.cr-hp', el('small', t('hp')), el('b', String(c.hp))) : null),
      el('div.cr-meta', meta.join(' · ')),
      el('div.cr-rar', el('i.rar.' + c.rarity), ' ', G.L(G.RARITY[c.rarity]), c.from ? ' · ' + t('ascFrom', { n: G.cardName(c.from) }) : ''));
    const body = el('div.cr-body');
    if (c.kind === 'creature') {
      if (c.ab) {
        body.appendChild(el('div.cr-sec',
          el('div.cr-sec-h', t('gift') + ': ' + G.L(c.ab.name)),
          el('p.cr-txt', G.abilityText(c.ab, G.lang))));
      }
      if (c.attacks && c.attacks.length) {
        const atkBox = el('div.cr-sec', el('div.cr-sec-h', t('zoom.attacks')));
        c.attacks.forEach((a) => {
          let d = a.dmg ? String(a.dmg) : '';
          if (a.fx.some((f) => f.t === 'coins')) d = a.dmg ? a.dmg + '+' : a.fx.find((f) => f.t === 'coins').v + '×';
          if (a.fx.some((f) => ['perCharge', 'perDmg', 'perBench', 'tag', 'vsCond', 'vsDamaged', 'vsRace', 'coinPlus', 'twinShot', 'roulette', 'vengeance', 'perHeat'].includes(f.t)) && a.dmg) d += '+';
          const tx = G.attackText(a, G.lang);
          atkBox.appendChild(el('div.cr-atk',
            el('div.cr-atk-h', G.costEl(a.cost), el('b.cr-atk-n', G.L(a.name)), d ? el('span.cr-atk-d', d) : null),
            tx ? el('p.cr-txt', tx) : null));
        });
        body.appendChild(atkBox);
      }
      const wk = G.weakOf ? G.weakOf(c) : (G.WEAK && G.WEAK[c.aff]);
      body.appendChild(el('div.cr-sec.cr-attrs',
        el('div.cr-sec-h', t('zoom.attrs')),
        el('div.cr-attr-row', el('b', t('weak') + ': '), wk ? el('span.cr-val', G.orb(wk), ' ', G.L(G.AFF[wk]), ' +30') : '—'),
        el('div.cr-attr-row', el('b', t('resist') + ': '), c.res ? el('span.cr-val', G.orb(c.res), ' ', G.L(G.AFF[c.res]), ' −20') : '—'),
        el('div.cr-attr-row', el('b', t('retreat') + ': '), c.ret ? el('span.cr-val', G.costEl(Array(c.ret).fill('neu')), ' ', String(c.ret)) : '0')));
    } else {
      body.appendChild(el('div.cr-sec',
        el('div.cr-sec-h', t('zoom.rules')),
        el('p.cr-txt', G.cardText(c, G.lang))));
    }
    if (c.flavor) {
      body.appendChild(el('div.cr-sec.cr-lore',
        el('div.cr-sec-h', t('zoom.lore')),
        el('p.cr-flav', G.L(c.flavor))));
    }
    return el('div.creader', { style: { '--zscale': String(sc) } }, head, body);
  };
  G.ui.zoom = function (id, extra, opts) {
    opts = opts || {};
    const t = G.t;
    const w = Math.min(window.innerWidth * 0.82, 330);
    let textMode = !!opts.textMode;
    let scale = G.ui.getTextZoom();
    const stage = el('div.zoom-stage');
    const toggleBtn = el('button.btn.small', { type: 'button' });
    const minusBtn = el('button.btn.small.ghost', { type: 'button', 'aria-label': 'A-' }, 'A−');
    const pctLbl = el('span.zoom-pct');
    const plusBtn = el('button.btn.small.ghost', { type: 'button', 'aria-label': 'A+' }, 'A+');
    const sizeGroup = el('div.zoom-size', minusBtn, pctLbl, plusBtn);
    const draw = () => {
      toggleBtn.textContent = textMode ? ('🃏 ' + t('zoom.cardBtn')) : ('A+ ' + t('zoom.textBtn'));
      toggleBtn.classList.toggle('gilded', textMode);
      sizeGroup.style.display = textMode ? 'flex' : 'none';
      pctLbl.textContent = Math.round(scale * 100) + '%';
      minusBtn.disabled = scale <= 1.0;
      plusBtn.disabled = scale >= 1.8;
      G.fill(stage, textMode ? G.ui.cardReader(id, scale) : G.ui.card(id, { w }));
    };
    toggleBtn.addEventListener('click', () => { textMode = !textMode; G.click(); draw(); });
    minusBtn.addEventListener('click', () => { scale = G.ui.setTextZoom(scale - 0.2); G.click(); draw(); });
    plusBtn.addEventListener('click', () => { scale = G.ui.setTextZoom(scale + 0.2); G.click(); draw(); });
    draw();
    const bar = el('div.zoom-bar', toggleBtn, sizeGroup);
    return G.ui.modal(el('div.col.zoom-wrap', { style: { alignItems: 'center', width: '100%' } }, bar, stage, extra || null), { narrow: !textMode });
  };
  // cursores estilo RPG (só em dispositivos com mouse)
  G.ui.installCursors = function () {
    if (G.HandCursor) { G.HandCursor.install(); return; }
    const svg = (s, hx, hy, fb) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'>${s}</svg>`)}") ${hx} ${hy}, ${fb}`;
    const sword = (glow) => `${glow ? "<circle cx='25' cy='7' r='3.2' fill='#6fe3d6' opacity='.95'/>" : ''}<path d='M2 2 L7 3 L22 18 L18 22 L3 7 Z' fill='${glow ? '#fff4d0' : '#e9d39a'}' stroke='#2a1608' stroke-width='1.4' stroke-linejoin='round'/><path d='M15 25 L25 15' stroke='#8a5a1c' stroke-width='3.2' stroke-linecap='round'/><path d='M21 21 L27 27' stroke='#3a2410' stroke-width='3.4' stroke-linecap='round'/><circle cx='28.5' cy='28.5' r='2.2' fill='#c9a24e' stroke='#2a1608'/>`;
    const C = {
      def: svg(sword(false), 2, 2, 'auto'), hand: svg(sword(true), 2, 2, 'pointer'),
      target: svg("<circle cx='16' cy='16' r='11' fill='none' stroke='#6fe3d6' stroke-width='2.4'/><circle cx='16' cy='16' r='2.4' fill='#6fe3d6'/><path d='M16 1 V8 M16 24 V31 M1 16 H8 M24 16 H31' stroke='#6fe3d6' stroke-width='2.4'/>", 16, 16, 'crosshair'),
      attack: svg("<path d='M4 4 L20 20 M28 4 L12 20' stroke='#f2e2bd' stroke-width='3.2' stroke-linecap='round'/><path d='M17 23 L23 17 M9 17 L15 23' stroke='#8a5a1c' stroke-width='3' stroke-linecap='round'/><path d='M22 22 L28 28 M10 22 L4 28' stroke='#3a2410' stroke-width='3.2' stroke-linecap='round'/><circle cx='16' cy='12' r='2' fill='#d33a3f'/>", 16, 12, 'pointer'),
      wait: svg("<path d='M8 3 H24 M8 29 H24' stroke='#c9a24e' stroke-width='3' stroke-linecap='round'/><path d='M10 4 C10 12 22 12 22 16 C22 20 10 20 10 28 H22 C22 20 10 20 10 16 C10 12 22 12 22 4 Z' fill='rgba(30,20,10,.65)' stroke='#e9d39a' stroke-width='1.6'/><path d='M12 26 H20 L16 21 Z' fill='#e9b84a'/>", 16, 16, 'wait'),
      no: svg("<circle cx='16' cy='16' r='11' fill='rgba(0,0,0,.35)' stroke='#d33a3f' stroke-width='3'/><path d='M8 24 L24 8' stroke='#d33a3f' stroke-width='3'/>", 16, 16, 'not-allowed')
    };
    const css = `@media (pointer:fine){html,body,*{cursor:${C.def}}
button,a,.chip,.card,.tok,.mode,.cta,.starter,.flip,.pile,input[type=range],.avatar,.cell,.pack{cursor:${C.hand}!important}
button[disabled],.cell.locked,.dim{cursor:${C.no}!important}
.sheet .acts .btn.primary,.tok.pick{cursor:${C.attack}!important}
input:not([type]),input[type=text]{cursor:text!important}
body.cur-target,body.cur-target *{cursor:${C.target}!important}body.cur-target .tok.pick{cursor:${C.attack}!important}
body.cur-wait .board,body.cur-wait .board *{cursor:${C.wait}!important}.dragging{cursor:${C.target}!important}}`;
    document.head.appendChild(el('style', { text: css }));
  };
  G.click = () => G.audio && G.audio.play('ui');
})(typeof window !== 'undefined' ? window : globalThis);

(function (root) {
  const G = root.G;
  G.gfxDefault = () => { const cap = !!(root.Capacitor && root.Capacitor.isNativePlatform && root.Capacitor.isNativePlatform()); const mob = root.matchMedia && matchMedia('(pointer:coarse)').matches; return cap || mob ? 'med' : 'high'; };
  G.gfx = () => { const s = G.Prog && G.Prog.d && G.Prog.d.settings; if (s && !s.gfx && s.particles === 'low') s.gfx = 'low'; return (s && s.gfx) || G.gfxDefault(); };
  G.gfxLevel = () => ({ low: 0, med: 1, high: 2, ultra: 3 })[G.gfx()] || 1;
  G.applyGfx = () => { const b = document.body; const v = G.gfx(); ['low', 'med', 'high', 'ultra'].forEach((k) => b.classList.toggle('gfx-' + k, v === k)); if (G.fx && G.fx.resize) G.fx.resize(); };
  const _card = G.ui.card; G.ui.card = function (id, o) { const n = _card(id, o); if (!(o && (o.mini || o.grid)) && G.gfxLevel() >= 2) n.appendChild(G.el('div.gloss')); return n; };
  if (typeof document !== 'undefined') {
    let pmRaf = 0, pmEv = null;
    document.addEventListener('pointermove', (e) => {
      if (G.gfxLevel() < 2) return;
      pmEv = e;
      if (pmRaf) return;
      pmRaf = requestAnimationFrame(() => {
        pmRaf = 0;
        const ev = pmEv; if (!ev || !ev.target || !ev.target.closest) return;
        const c = ev.target.closest('.card:not(.static):not(.mini)'); if (!c) return;
        const r = c.getBoundingClientRect();
        if (!r.width || !r.height) return;
        c.style.setProperty('--mx', ((ev.clientX - r.left) / r.width * 100).toFixed(1) + '%');
        c.style.setProperty('--my', ((ev.clientY - r.top) / r.height * 100).toFixed(1) + '%');
      });
    }, { passive: true });
  }
})(typeof window !== 'undefined' ? window : globalThis);

(function (root) {
  const G = root.G;
  const _card2 = G.ui.card; G.ui.card = function (id, o) { const n = _card2(id, o); try { const c = G.CARDS[id]; if (c && c.kind === 'creature' && G.Prog && G.Prog.d && !document.body.classList.contains('induel')) { const lv = G.Prog.masteryLv(id); if (lv >= 1) { n.classList.add('mf-' + lv); n.appendChild(G.el('span.mbadge.lv' + lv, ['', 'I', 'II', 'III', 'IV'][lv])); } } } catch (e) { } return n; };
  const _zoom = G.ui.zoom; G.ui.zoom = function (id, extra) { const c = G.CARDS[id]; if (c && c.kind === 'creature' && G.Prog && G.Prog.d && G.Prog.masteryStats) { const m = G.Prog.masteryStats(id), lv = G.Prog.masteryLv(id), pts = G.Prog.masteryPts(id); const M = G.Prog.MASTERY; const lo = M[lv - 1] || 0, hi = M[lv];
    const box = G.el('div.mzoom', G.el('div.row', G.el('b', G.t('mas.lv' + lv)), G.el('span.grow'), G.el('small.muted', pts + (hi ? ' / ' + hi : '') + ' ' + G.t('mas.pts'))), G.el('div.bar', G.el('i', { style: { width: (hi ? Math.max(0, (pts - lo) / (hi - lo)) * 100 : 100) + '%' } })), G.el('small.muted', G.t('mas.stats', { p: m.plays, w: m.wins, k: m.kos, f: m.falls })));
    extra = extra ? G.el('div.col', extra, box) : box; } return _zoom(id, extra); };
})(typeof window !== 'undefined' ? window : globalThis);
