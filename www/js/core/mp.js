/* Almas de Orvalon — Multiplayer Online (salas por código via MQTT 3.1.1 sobre WSS, zero dependências externas)
   Funciona de forma idêntica no Android (APK), Linux (Electron) e Web/PWA, atravessando Wi-Fi e 4G/5G CGNAT. */
(function (root) {
  const G = root.G = root.G || {};

  const BROKERS = {
    E: 'wss://broker.emqx.io:8084/mqtt',
    H: 'wss://broker.hivemq.com:8884/mqtt'
  };
  const CODE_CHARS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const enc = new TextEncoder();
  const dec = new TextDecoder();

  // ---------- Cliente MQTT 3.1.1 minimalista sobre WebSocket binário ----------
  function encodeVarLen(n) {
    const out = [];
    do {
      let b = n % 128;
      n = Math.floor(n / 128);
      if (n > 0) b |= 128;
      out.push(b);
    } while (n > 0);
    return out;
  }
  function encodeStr(s) {
    const bytes = enc.encode(s);
    const out = new Uint8Array(2 + bytes.length);
    out[0] = (bytes.length >> 8) & 255;
    out[1] = bytes.length & 255;
    out.set(bytes, 2);
    return out;
  }
  function concatBytes(arrs) {
    const len = arrs.reduce((s, a) => s + a.length, 0);
    const out = new Uint8Array(len);
    let off = 0;
    for (const a of arrs) { out.set(a, off); off += a.length; }
    return out;
  }
  function buildPacket(typeFlags, body) {
    const vl = new Uint8Array(encodeVarLen(body.length));
    const head = new Uint8Array(1 + vl.length);
    head[0] = typeFlags;
    head.set(vl, 1);
    return concatBytes([head, body]);
  }

  class MqttWs {
    constructor(url, clientId) {
      this.url = url;
      this.clientId = clientId;
      this.ws = null;
      this.buf = new Uint8Array(0);
      this.pid = 1;
      this.connected = false;
      this.closed = false;
      this.pingTimer = null;
      this.onMessage = null;
      this.onClose = null;
    }
    connect(timeoutMs) {
      return new Promise((resolve, reject) => {
        let settled = false;
        const done = (ok, err) => {
          if (settled) return;
          settled = true;
          clearTimeout(tm);
          if (ok) resolve(); else reject(err || new Error('connect_failed'));
        };
        const tm = setTimeout(() => { try { this.ws && this.ws.close(); } catch (e) { } done(false, new Error('timeout')); }, timeoutMs || 6500);
        try {
          this.ws = new WebSocket(this.url, ['mqtt']);
        } catch (e) {
          done(false, e);
          return;
        }
        this.ws.binaryType = 'arraybuffer';
        this.ws.onopen = () => {
          // CONNECT MQTT 3.1.1: protocol "MQTT", level 4, cleanSession (0x02), keepAlive 25s
          const vh = concatBytes([encodeStr('MQTT'), new Uint8Array([4, 2, 0, 25])]);
          const pl = encodeStr(this.clientId);
          this._send(buildPacket(0x10, concatBytes([vh, pl])));
        };
        this.ws.onmessage = (ev) => {
          const chunk = new Uint8Array(ev.data);
          this.buf = concatBytes([this.buf, chunk]);
          this._drain(done);
        };
        this.ws.onerror = () => done(false, new Error('ws_error'));
        this.ws.onclose = () => {
          this.connected = false;
          clearInterval(this.pingTimer);
          this.pingTimer = null;
          if (!settled) done(false, new Error('ws_closed'));
          else if (!this.closed && this.onClose) this.onClose();
        };
      });
    }
    _send(bytes) {
      if (this.ws && this.ws.readyState === 1) this.ws.send(bytes);
    }
    _drain(onConn) {
      while (this.buf.length >= 2) {
        let mult = 1, rem = 0, idx = 1, b;
        do {
          if (idx >= this.buf.length) return;
          b = this.buf[idx++];
          rem += (b & 127) * mult;
          mult *= 128;
        } while ((b & 128) !== 0 && idx < 5);
        if (this.buf.length < idx + rem) return;
        const type = this.buf[0] >> 4;
        const flags = this.buf[0] & 0x0f;
        const payload = this.buf.subarray(idx, idx + rem);
        this.buf = this.buf.subarray(idx + rem);
        if (type === 2) {
          // CONNACK
          if (payload.length >= 2 && payload[1] === 0) {
            this.connected = true;
            this.pingTimer = setInterval(() => { if (this.connected) this._send(new Uint8Array([0xc0, 0x00])); }, 16000);
            onConn(true);
          } else {
            onConn(false, new Error('connack_' + (payload[1] || 'err')));
          }
        } else if (type === 3) {
          // PUBLISH
          if (payload.length < 2) continue;
          const tlen = (payload[0] << 8) | payload[1];
          const topic = dec.decode(payload.subarray(2, 2 + tlen));
          const qos = (flags >> 1) & 3;
          let off = 2 + tlen;
          if (qos > 0) off += 2;
          const msg = dec.decode(payload.subarray(off));
          if (this.onMessage) this.onMessage(topic, msg);
        }
      }
    }
    subscribe(topic) {
      const pid = this.pid = (this.pid % 65000) + 1;
      const body = concatBytes([new Uint8Array([(pid >> 8) & 255, pid & 255]), encodeStr(topic), new Uint8Array([0])]);
      this._send(buildPacket(0x82, body));
    }
    publish(topic, text) {
      const body = concatBytes([encodeStr(topic), enc.encode(text)]);
      this._send(buildPacket(0x30, body));
    }
    close() {
      this.closed = true;
      clearInterval(this.pingTimer);
      this.pingTimer = null;
      if (this.ws) {
        try { if (this.connected) this._send(new Uint8Array([0xe0, 0x00])); } catch (e) { }
        try { this.ws.close(); } catch (e) { }
      }
      this.connected = false;
    }
  }

  // ---------- Controlador de oponente remoto para G.Game ----------
  class RemoteCtrl {
    constructor(session, p) {
      this.s = session;
      this.p = p;
      this.kind = 'remote';
    }
    async main(g, p) {
      while (!g.over && !g.turnEnded) {
        const a = await this.s.nextAct(g);
        if (!a || g.over) break;
        await g.perform(p, a);
      }
    }
    async ask(g, req) {
      const ans = await this.s.nextAsk(g, req);
      return Array.isArray(ans) ? ans : [];
    }
  }

  // ---------- Sessão de Sala Multiplayer ----------
  class Session {
    constructor() {
      this.clientId = 'orv_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
      this.role = null;       // 'host' | 'guest'
      this.localP = 0;        // 0 = host, 1 = guest
      this.code = null;
      this.brokerKey = 'E';
      this.topic = null;
      this.mq = null;
      this.peerId = null;
      this.me = null;
      this.peer = null;
      this.arenaId = 'coliseum';
      this.state = 'idle';    // idle | connecting | waiting | ready | playing | postmatch | closed
      this.seqOut = 0;
      this.pending = new Map(); // seq -> { raw, ts }
      this.seenSeq = new Set();
      this.actQ = [];
      this.askQ = [];
      this._actWait = null;
      this._askWait = null;
      this.rtt = null;
      this.lastHeard = 0;
      this.reconnecting = false;
      this.rematchMine = false;
      this.rematchPeer = false;
      this.game = null;
      this.view = null;
      this._listeners = {};
      this._retryTimer = null;
      this._hbTimer = null;
      this._reconnTimer = null;
    }
    on(ev, fn) { (this._listeners[ev] = this._listeners[ev] || []).push(fn); return () => { this._listeners[ev] = (this._listeners[ev] || []).filter((x) => x !== fn); }; }
    emit(ev, data) { (this._listeners[ev] || []).slice().forEach((fn) => { try { fn(data); } catch (e) { } }); }

    async _connectBroker(preferredKey) {
      const order = preferredKey && BROKERS[preferredKey] ? [preferredKey] : ['E', 'H'];
      let lastErr = null;
      for (const k of order) {
        const mq = new MqttWs(BROKERS[k], this.clientId + '_' + Math.random().toString(36).slice(2, 5));
        try {
          await mq.connect(6000);
          this.brokerKey = k;
          this.mq = mq;
          mq.onMessage = (_, text) => this._onRaw(text);
          mq.onClose = () => this._onDrop();
          return k;
        } catch (e) {
          lastErr = e;
          mq.close();
        }
      }
      throw lastErr || new Error('broker_unreachable');
    }

    _startLoops() {
      clearInterval(this._retryTimer);
      clearInterval(this._hbTimer);
      this._retryTimer = setInterval(() => {
        if (!this.mq || !this.mq.connected) return;
        const now = Date.now();
        this.pending.forEach((item) => {
          if (now - item.ts >= 1200) {
            item.ts = now;
            this.mq.publish(this.topic, item.raw);
          }
        });
      }, 650);
      this._hbTimer = setInterval(() => {
        if (!this.mq || !this.mq.connected || !this.peerId) return;
        this._sendRaw({ t: 'ping', ts: Date.now() });
        const silent = this.lastHeard ? Date.now() - this.lastHeard : 0;
        if (this.state === 'playing' && silent > 13000) this.emit('peerLag', { silent });
      }, 4000);
    }

    _onDrop() {
      if (this.state === 'closed' || this.state === 'idle') return;
      this.reconnecting = true;
      this.emit('status', { reconnecting: true });
      const attempt = async (n) => {
        if (this.state === 'closed' || this.state === 'idle') return;
        try {
          await this._connectBroker(this.brokerKey);
          this.mq.subscribe(this.topic);
          this.reconnecting = false;
          this.emit('status', { reconnecting: false });
          // reenvia pendentes imediatamente
          this.pending.forEach((item) => { item.ts = Date.now(); this.mq.publish(this.topic, item.raw); });
          if (this.peerId) this._sendRaw({ t: 'ping', ts: Date.now() });
        } catch (e) {
          if (n < 8) this._reconnTimer = setTimeout(() => attempt(n + 1), Math.min(5000, 1000 * (n + 1)));
          else this.emit('error', { code: 'lost' });
        }
      };
      this._reconnTimer = setTimeout(() => attempt(0), 900);
    }

    _sendRaw(obj) {
      if (!this.mq || !this.mq.connected || !this.topic) return;
      obj.from = this.clientId;
      this.mq.publish(this.topic, JSON.stringify(obj));
    }

    sendReliable(obj) {
      const seq = ++this.seqOut;
      const payload = Object.assign({}, obj, { from: this.clientId, seq });
      const raw = JSON.stringify(payload);
      this.pending.set(seq, { raw, ts: Date.now() });
      if (this.mq && this.mq.connected && this.topic) this.mq.publish(this.topic, raw);
      return seq;
    }

    _onRaw(text) {
      let msg;
      try { msg = JSON.parse(text); } catch (e) { return; }
      if (!msg || !msg.t || msg.from === this.clientId) return;
      // se já estamos pareados com um peer, ignora intrusos (exceto join inicial na sala aberta)
      if (this.peerId && msg.from !== this.peerId) {
        if (msg.t === 'join' && this.role === 'host') this._sendRaw({ t: 'full', to: msg.from });
        return;
      }
      if (msg.to && msg.to !== this.clientId) return;
      this.lastHeard = Date.now();

      if (msg.t === 'ack') {
        this.pending.delete(msg.seq);
        return;
      }
      if (msg.t === 'ping') {
        this._sendRaw({ t: 'pong', ts: msg.ts });
        return;
      }
      if (msg.t === 'pong') {
        if (typeof msg.ts === 'number') {
          this.rtt = Math.max(1, Math.min(999, Date.now() - msg.ts));
          this.emit('ping', { rtt: this.rtt });
        }
        return;
      }
      if (msg.seq != null) {
        this._sendRaw({ t: 'ack', seq: msg.seq });
        if (this.seenSeq.has(msg.seq)) return;
        this.seenSeq.add(msg.seq);
      }

      switch (msg.t) {
        case 'join':
          if (this.role !== 'host' || this.peerId) return;
          if (!msg.player || !Array.isArray(msg.player.deck) || G.validateDeck(msg.player.deck).length) {
            this._sendRaw({ t: 'badDeck', to: msg.from });
            return;
          }
          this.peerId = msg.from;
          this.peer = msg.player;
          this.state = 'ready';
          this.sendReliable({ t: 'welcome', host: this.me, arenaId: this.arenaId });
          this.emit('peerJoined', { peer: this.peer });
          break;
        case 'welcome':
          if (this.role !== 'guest') return;
          this.peerId = msg.from;
          this.peer = msg.host;
          this.arenaId = msg.arenaId || 'coliseum';
          this.state = 'ready';
          this.emit('welcome', { peer: this.peer, arenaId: this.arenaId });
          break;
        case 'full':
          if (this.role === 'guest' && !this.peerId) this.emit('error', { code: 'full' });
          break;
        case 'badDeck':
          if (this.role === 'guest') this.emit('error', { code: 'badDeck' });
          break;
        case 'start':
          this.resetQueues();
          this.rematchMine = false;
          this.rematchPeer = false;
          this.state = 'playing';
          this.arenaId = msg.arenaId || this.arenaId;
          this.emit('start', msg);
          break;
        case 'act':
          if (this._actWait) { const r = this._actWait; this._actWait = null; r(msg.a); }
          else this.actQ.push(msg.a);
          break;
        case 'ask':
          if (this._askWait) { const r = this._askWait; this._askWait = null; r(msg.ans); }
          else this.askQ.push(msg.ans);
          break;
        case 'concede':
          if (this.game && !this.game.over) this.game.concede(1 - this.localP);
          break;
        case 'emote':
          this.emit('emote', { p: 1 - this.localP, id: msg.id });
          break;
        case 'rematch':
          this.rematchPeer = true;
          this.emit('rematch', { mine: this.rematchMine, peer: true });
          if (this.role === 'host' && this.rematchMine && this.rematchPeer) this.hostStartMatch();
          break;
        case 'bye':
          this.emit('peerLeft', {});
          if (this.game && !this.game.over) this.game.concede(1 - this.localP);
          break;
      }
    }

    resetQueues() {
      this.actQ = [];
      this.askQ = [];
      this._actWait = null;
      this._askWait = null;
    }

    async createRoom(player, arenaId) {
      this.role = 'host';
      this.localP = 0;
      this.me = player;
      this.arenaId = arenaId || 'coliseum';
      this.state = 'connecting';
      const bk = await this._connectBroker(null);
      let suffix = '';
      for (let i = 0; i < 5; i++) suffix += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
      this.code = bk + suffix;
      this.topic = 'orvalon/v1/mp/' + this.code;
      this.mq.subscribe(this.topic);
      this.state = 'waiting';
      this._startLoops();
      return this.code;
    }

    async joinRoom(rawCode, player) {
      const code = String(rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (code.length < 4) throw new Error('invalid_code');
      this.role = 'guest';
      this.localP = 1;
      this.me = player;
      this.code = code;
      this.topic = 'orvalon/v1/mp/' + this.code;
      this.state = 'connecting';
      const pref = BROKERS[code[0]] ? code[0] : null;
      await this._connectBroker(pref);
      this.mq.subscribe(this.topic);
      this.state = 'waiting';
      this._startLoops();
      this.sendReliable({ t: 'join', player: this.me });
      return this.code;
    }

    hostStartMatch() {
      if (this.role !== 'host' || !this.peer) return;
      this.resetQueues();
      this.rematchMine = false;
      this.rematchPeer = false;
      const seed = ((Date.now() ^ (Math.random() * 4294967295)) >>> 0) || 1;
      const first = Math.random() < 0.5 ? 0 : 1;
      const payload = { t: 'start', seed, first, arenaId: this.arenaId, p0: this.me, p1: this.peer };
      this.state = 'playing';
      this.sendReliable(payload);
      this.emit('start', payload);
    }

    sendAct(a) { this.sendReliable({ t: 'act', a }); }
    sendAsk(ans) { this.sendReliable({ t: 'ask', ans }); }
    sendConcede() { this.sendReliable({ t: 'concede' }); }
    sendEmote(id) { this._sendRaw({ t: 'emote', id }); }
    requestRematch() {
      if (this.rematchMine) return;
      this.rematchMine = true;
      this.sendReliable({ t: 'rematch' });
      this.emit('rematch', { mine: true, peer: this.rematchPeer });
      if (this.role === 'host' && this.rematchMine && this.rematchPeer) this.hostStartMatch();
    }

    nextAct(g) {
      if (this.actQ.length) return Promise.resolve(this.actQ.shift());
      return Promise.race([
        new Promise((r) => { this._actWait = r; }),
        g.abortP
      ]);
    }
    nextAsk(g) {
      if (this.askQ.length) return Promise.resolve(this.askQ.shift());
      return Promise.race([
        new Promise((r) => { this._askWait = r; }),
        g.abortP
      ]);
    }

    makeRemoteCtrl() { return new RemoteCtrl(this, 1 - this.localP); }

    close(sendBye) {
      if (this.state === 'closed') return;
      if (sendBye && this.mq && this.mq.connected) { try { this._sendRaw({ t: 'bye' }); } catch (e) { } }
      this.state = 'closed';
      clearInterval(this._retryTimer);
      clearInterval(this._hbTimer);
      clearTimeout(this._reconnTimer);
      this.pending.clear();
      if (this.mq) this.mq.close();
      this.mq = null;
      if (G.MP.current === this) G.MP.current = null;
    }
  }

  G.MP = {
    current: null,
    EMOTES: ['hi', 'gg', 'nice', 'wow', 'think', 'luck'],
    BROKERS,
    CODE_CHARS,
    MqttWs,
    Session,
    RemoteCtrl,
    create() {
      if (G.MP.current) G.MP.current.close(true);
      const s = new Session();
      G.MP.current = s;
      return s;
    },
    closeCurrent(bye) {
      if (G.MP.current) G.MP.current.close(bye !== false);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
