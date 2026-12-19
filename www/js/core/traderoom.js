/* Almas de Orvalon — Bancada de Negociação Online ao Vivo (P2P por código via MQTT/WSS)
   Permite conectar dois jogadores reais por código, inspecionar coleções, trocar, doar ou vender cartas em tempo real. */
(function (root) {
  const G = root.G = root.G || {};
  const L = (pt, en) => (G.lang === 'en' ? en : pt);

  function myFreeCollection() {
    const out = {};
    G.Prog.collectible().forEach((id) => {
      const n = G.Market && G.Market.freeOwned ? G.Market.freeOwned(id) : G.Prog.own(id);
      if (n > 0) out[id] = n;
    });
    return out;
  }

  function myProfile() {
    const d = G.Prog.d;
    return {
      name: d.name || 'Invocador',
      avatar: d.avatar || 'h3_11',
      level: d.level || 1,
      mmr: d.mmr || 900,
      crowns: d.crowns || 0
    };
  }

  class TradeSession {
    constructor() {
      this.clientId = 'tr_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
      this.role = null;
      this.code = null;
      this.brokerKey = 'E';
      this.topic = null;
      this.mq = null;
      this.state = 'idle'; // idle | connecting | waiting | live | closed
      this.peerId = null;
      this.peer = null;
      this.peerColl = {};
      this.myOffer = { cards: [], crowns: 0 };
      this.peerOffer = { cards: [], crowns: 0 };
      this.myConfirmHash = null;
      this.peerConfirmHash = null;
      this.chat = [];
      this.listeners = [];
      this._hbTimer = null;
      this._settledHashes = new Set();
    }

    on(fn) { this.listeners.push(fn); }
    emit(ev, data) { this.listeners.forEach((fn) => { try { fn(ev, data); } catch (e) { } }); }

    _genCode(bk) {
      const chars = (G.MP && G.MP.CODE_CHARS) || '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
      let s = bk;
      for (let i = 0; i < 5; i++) s += chars[Math.floor(Math.random() * chars.length)];
      return s;
    }

    async _connectBroker(prefKey) {
      const BROKERS = (G.MP && G.MP.BROKERS) || { E: 'wss://broker.emqx.io:8084/mqtt', H: 'wss://broker.hivemq.com:8884/mqtt' };
      const MqttWs = G.MP && G.MP.MqttWs;
      if (!MqttWs) throw new Error('no_mqtt');
      const keys = prefKey ? [prefKey] : ['E', 'H'];
      let lastErr = null;
      for (const k of keys) {
        const mq = new MqttWs(BROKERS[k], this.clientId);
        try {
          await mq.connect(6500);
          this.brokerKey = k;
          this.mq = mq;
          mq.onMessage = (_, raw) => this._onRaw(raw);
          mq.onClose = () => {
            if (this.state !== 'closed') {
              this.state = 'closed';
              this.emit('status', { state: 'closed', reason: 'disconnected' });
            }
          };
          return k;
        } catch (e) {
          lastErr = e;
          mq.close();
        }
      }
      throw lastErr || new Error('broker_failed');
    }

    _send(obj) {
      if (!this.mq || !this.mq.connected || !this.topic) return;
      obj.from = this.clientId;
      this.mq.publish(this.topic, JSON.stringify(obj));
    }

    async createRoom() {
      this.state = 'connecting';
      this.role = 'host';
      this.emit('status', { state: 'connecting' });
      const bk = await this._connectBroker(null);
      this.code = this._genCode(bk);
      this.topic = 'orvalon/trade/v1/' + this.code;
      this.mq.subscribe(this.topic);
      this.state = 'waiting';
      this._startHb();
      this.emit('status', { state: 'waiting', code: this.code });
      return this.code;
    }

    async joinRoom(rawCode) {
      const code = String(rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (code.length !== 6) throw new Error(L('Código inválido (use 6 caracteres).', 'Invalid code (use 6 characters).'));
      const bk = code[0] === 'H' ? 'H' : 'E';
      this.state = 'connecting';
      this.role = 'guest';
      this.code = code;
      this.emit('status', { state: 'connecting' });
      await this._connectBroker(bk);
      this.topic = 'orvalon/trade/v1/' + this.code;
      this.mq.subscribe(this.topic);
      this.state = 'waiting';
      this._startHb();
      this._sendHello();
      this.emit('status', { state: 'waiting', code: this.code });
      return this.code;
    }

    _sendHello() {
      this._send({ t: 'hello', prof: myProfile(), coll: myFreeCollection(), offer: this.myOffer });
    }

    _startHb() {
      clearInterval(this._hbTimer);
      this._hbTimer = setInterval(() => {
        if (this.state === 'waiting' && this.role === 'guest') this._sendHello();
        else if (this.state === 'live') this._send({ t: 'ping' });
      }, 4500);
    }

    benchHash() {
      // Hash determinístico independente de quem é host/guest (ordena por clientId)
      const mePart = this.clientId + ':' + this.myOffer.cards.slice().sort().join(',') + ':' + (this.myOffer.crowns || 0);
      const peerPart = (this.peerId || '') + ':' + this.peerOffer.cards.slice().sort().join(',') + ':' + (this.peerOffer.crowns || 0);
      return [mePart, peerPart].sort().join('|');
    }

    setMyOffer(cards, crowns) {
      this.myOffer = { cards: cards.slice(0, 6), crowns: Math.max(0, Math.min(G.Prog.d.crowns || 0, Math.round(Number(crowns) || 0))) };
      // Qualquer mudança na bancada destrava confirmação de ambos (anti-golpe!)
      this.myConfirmHash = null;
      this.peerConfirmHash = null;
      this._send({ t: 'offer', offer: this.myOffer });
      this.emit('update');
    }

    toggleConfirm() {
      if (this.state !== 'live') return;
      const h = this.benchHash();
      if (this.myConfirmHash === h) {
        this.myConfirmHash = null;
        this._send({ t: 'confirm', hash: null });
      } else {
        // Valida que há pelo menos algo de algum lado
        if (!this.myOffer.cards.length && !this.myOffer.crowns && !this.peerOffer.cards.length && !this.peerOffer.crowns) {
          G.ui && G.ui.toast(L('Coloque ao menos uma carta ou Coroas na bancada.', 'Place at least one card or Crowns on the bench.'));
          return;
        }
        this.myConfirmHash = h;
        this._send({ t: 'confirm', hash: h });
        this._tryExecute(h);
      }
      this.emit('update');
    }

    sendChat(text) {
      const clean = String(text || '').trim().slice(0, 140);
      if (!clean) return;
      const msg = { who: 'you', name: G.Prog.d.name || L('Você', 'You'), text: clean, at: Date.now() };
      this.chat.push(msg);
      this.chat = this.chat.slice(-40);
      this._send({ t: 'chat', text: clean });
      this.emit('update');
    }

    _tryExecute(h) {
      if (!h || this.myConfirmHash !== h || this.peerConfirmHash !== h) return;
      if (this._settledHashes.has(h)) return;

      // Valida cópias locais e saldo local
      const counts = {};
      this.myOffer.cards.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
      for (const id in counts) {
        const free = G.Market && G.Market.freeOwned ? G.Market.freeOwned(id) : G.Prog.own(id);
        if (free < counts[id]) {
          G.ui && G.ui.toast(L('Cópias insuficientes para concluir a negociação.', 'Not enough copies to complete deal.'));
          this.myConfirmHash = null; this.peerConfirmHash = null;
          return;
        }
      }
      if ((this.myOffer.crowns || 0) > (G.Prog.d.crowns || 0)) {
        G.ui && G.ui.toast(L('Coroas insuficientes.', 'Not enough Crowns.'));
        this.myConfirmHash = null; this.peerConfirmHash = null;
        return;
      }

      this._settledHashes.add(h);
      // Efetiva a troca / doação / venda atomicamente!
      this.myOffer.cards.forEach((id) => { G.Prog.removeCard(id, 1); if (G.Market) G.Market.recordVolume(id, 1); });
      let dustExtra = 0;
      this.peerOffer.cards.forEach((id) => {
        const c = G.CARDS[id];
        if (!c) return;
        if (G.Prog.own(id) < G.copyLimit(c)) G.Prog.addCard(id, 1);
        else { const d = G.Prog.DUST[c.rarity] || 5; G.Prog.d.shards += d; dustExtra += d; }
        if (G.Market) G.Market.recordVolume(id, 1);
      });
      G.Prog.d.crowns = (G.Prog.d.crowns || 0) - (this.myOffer.crowns || 0) + (this.peerOffer.crowns || 0);

      const mk = G.Market && G.Market.state();
      if (mk) {
        mk.history.unshift({
          type: 'p2p',
          offer: this.myOffer.cards.slice(),
          got: this.peerOffer.cards.slice(),
          crownsDelta: (this.peerOffer.crowns || 0) - (this.myOffer.crowns || 0),
          other: (this.peer && this.peer.name) || 'Invocador',
          at: Date.now()
        });
        mk.history = mk.history.slice(0, 40);
      }
      G.Prog.save();

      this.chat.push({
        who: 'sys',
        text: L('🤝 Negociação concluída com sucesso! Coleções e Coroas atualizadas.', '🤝 Deal completed! Collections and Crowns updated.') + (dustExtra ? ` (+${dustExtra} Essência por limite de cópias)` : ''),
        at: Date.now()
      });
      this.myOffer = { cards: [], crowns: 0 };
      this.peerOffer = { cards: [], crowns: 0 };
      this.myConfirmHash = null;
      this.peerConfirmHash = null;
      // Envia coleção atualizada ao outro jogador
      this._send({ t: 'sync', prof: myProfile(), coll: myFreeCollection() });
      if (G.audio) G.audio.play('coin');
      if (G.ui) G.ui.toast(L('🤝 Negociação Online concluída!', '🤝 Online deal completed!'));
      this.emit('completed');
      this.emit('update');
    }

    _onRaw(raw) {
      let msg;
      try { msg = JSON.parse(raw); } catch (e) { return; }
      if (!msg || msg.from === this.clientId) return;

      if (msg.t === 'hello') {
        const wasWaiting = this.state !== 'live';
        this.peerId = msg.from;
        this.peer = msg.prof || { name: 'Invocador', avatar: 'h3_11', level: 1, mmr: 900, crowns: 0 };
        this.peerColl = msg.coll || {};
        if (msg.offer) this.peerOffer = msg.offer;
        this.state = 'live';
        if (wasWaiting) {
          this._sendHello();
          this.chat.push({ who: 'sys', text: L(`${this.peer.name} conectou-se à bancada!`, `${this.peer.name} joined the trade bench!`), at: Date.now() });
        }
        this.emit('status', { state: 'live' });
        this.emit('update');
      } else if (msg.t === 'sync') {
        if (msg.prof) this.peer = msg.prof;
        if (msg.coll) this.peerColl = msg.coll;
        this.emit('update');
      } else if (msg.t === 'offer') {
        this.peerOffer = msg.offer || { cards: [], crowns: 0 };
        this.myConfirmHash = null;
        this.peerConfirmHash = null;
        this.emit('update');
      } else if (msg.t === 'confirm') {
        this.peerConfirmHash = msg.hash || null;
        if (this.peerConfirmHash) this._tryExecute(this.peerConfirmHash);
        this.emit('update');
      } else if (msg.t === 'chat') {
        this.chat.push({ who: 'peer', name: (this.peer && this.peer.name) || 'Invocador', text: msg.text || '', at: Date.now() });
        this.chat = this.chat.slice(-40);
        this.emit('update');
      } else if (msg.t === 'bye') {
        this.chat.push({ who: 'sys', text: L(`${(this.peer && this.peer.name) || 'O jogador'} saiu da bancada.`, `${(this.peer && this.peer.name) || 'Peer'} left the bench.`), at: Date.now() });
        this.state = 'closed';
        this.emit('status', { state: 'closed', reason: 'peer_left' });
        this.emit('update');
      }
    }

    close(sendBye) {
      if (this.state === 'closed') return;
      if (sendBye && this.mq && this.mq.connected) { try { this._send({ t: 'bye' }); } catch (e) { } }
      this.state = 'closed';
      clearInterval(this._hbTimer);
      this._hbTimer = null;
      if (this.mq) this.mq.close();
      this.mq = null;
      if (G.TradeRoom.current === this) G.TradeRoom.current = null;
    }
  }

  G.TradeRoom = {
    current: null,
    TradeSession,
    create() {
      if (G.TradeRoom.current) G.TradeRoom.current.close(true);
      const s = new TradeSession();
      G.TradeRoom.current = s;
      return s;
    },
    closeCurrent(bye) {
      if (G.TradeRoom.current) G.TradeRoom.current.close(bye !== false);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
