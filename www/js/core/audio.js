/* Almas de Orvalon — áudio procedural (Web Audio). Arquivos reais em assets/audio substituem os sintetizados. */
(function (root) {
  const G = root.G;
  const A = G.audio = { ctx: null, vol: { music: 0.55, sfx: 0.85 }, samples: {}, mood: null };
  A.init = function () {
    if (A.ctx) return; const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
    const c = A.ctx = new AC();
    A.out = c.createDynamicsCompressor(); A.out.threshold.value = -16; A.out.ratio.value = 4; A.out.connect(c.destination);
    A.sfx = c.createGain(); A.sfx.connect(A.out); A.mus = c.createGain(); A.mus.connect(A.out);
    const mob = G.isAndroid && G.isAndroid();
    A.rev = c.createConvolver(); A.rev.buffer = A.impulse(mob ? 0.9 : 1.8, 2.5); A.revG = c.createGain(); A.revG.gain.value = mob ? 0.3 : 0.36; A.rev.connect(A.revG); A.revG.connect(A.out);
    A.setVol(A.vol.music, A.vol.sfx); A.loadSamples();
  };
  A.unlock = () => { A.init(); if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume(); };
  A.setVol = (m, s) => { A.vol.music = m; A.vol.sfx = s; if (A.ctx) { A.mus.gain.value = m * 0.5; A.sfx.gain.value = s; } };
  A.impulse = (dur, decay) => { const c = A.ctx, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); } return b; };
  A.noise = () => { if (A._nb) return A._nb; const c = A.ctx, n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return (A._nb = b); };
  A.loadSamples = function () {
    if (G.SINGLE) return;
    // opcional: assets/audio/manifest.json -> {"slash":"slash.mp3", ...}
    try {
      fetch('assets/audio/manifest.json').then((r) => r.ok ? r.json() : {}).then((m) => {
        Object.keys(m || {}).forEach((k) => fetch('assets/audio/' + m[k]).then((r) => r.arrayBuffer()).then((ab) => A.ctx.decodeAudioData(ab)).then((buf) => { A.samples[k] = buf; }).catch(() => { }));
      }).catch(() => { });
    } catch (e) { }
  };
  const now = () => A.ctx.currentTime;
  function g(v, dest) { const n = A.ctx.createGain(); n.gain.value = v; n.connect(dest || A.sfx); return n; }
  function env(node, t, a, d, peak) { node.gain.setValueAtTime(0.0001, t); node.gain.exponentialRampToValueAtTime(peak, t + a); node.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function noiseBurst(t, dur, type, f, q, peak, dest, f2) {
    const s = A.ctx.createBufferSource(); s.buffer = A.noise(); const fl = A.ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q || 1;
    const gg = g(0, dest); env(gg, t, 0.004, dur, peak); s.connect(fl); fl.connect(gg); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05); return gg;
  }
  function tone(type, f, t, dur, peak, dest, f2, att) {
    const o = A.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const gg = g(0, dest); env(gg, t, att || 0.005, dur, peak); o.connect(gg); o.start(t); o.stop(t + dur + 0.1); return o;
  }
  // oscilador filtrado sombrio (evita timbres brilhantes/infantis)
  function darkTone(type, f, t, dur, peak, dest, f2, cut1, cut2, att) {
    const o = A.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const lp = A.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2.2;
    lp.frequency.setValueAtTime(cut1 || 520, t);
    if (cut2) lp.frequency.exponentialRampToValueAtTime(cut2, t + dur);
    const gg = g(0, dest); env(gg, t, att || 0.012, dur, peak);
    o.connect(lp); lp.connect(gg); o.start(t); o.stop(t + dur + 0.12); return o;
  }
  function send(node, amt) { const s = g(amt, A.rev); node.connect(s); }
  function playSample(k, rate) { const b = A.samples[k]; if (!b) return false; const s = A.ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate || 1; s.connect(A.sfx); s.start(); return true; }
  // vogais (formantes)
  const VOW = { a: [800, 1150, 2900], o: [500, 800, 2800], e: [400, 1700, 2600], u: [350, 600, 2700] };
  function voice(t, f0, dur, vowel, peak, opts) {
    opts = opts || {}; const c = A.ctx; const out = g(0, opts.dest || A.sfx); env(out, t, opts.att || 0.06, dur, peak);
    const src = c.createOscillator(); src.type = 'sawtooth'; src.frequency.setValueAtTime(f0, t);
    if (opts.glide) { src.frequency.linearRampToValueAtTime(f0 * opts.glide[0], t + dur * 0.35); src.frequency.linearRampToValueAtTime(f0 * opts.glide[1], t + dur); }
    const lfo = c.createOscillator(); lfo.frequency.value = opts.vib || 5.5; const lg = c.createGain(); lg.gain.value = f0 * (opts.vibD || 0.02); lfo.connect(lg); lg.connect(src.frequency); lfo.start(t); lfo.stop(t + dur + 0.2);
    const fm = VOW[vowel] || VOW.a; const v2 = opts.to ? VOW[opts.to] : null;
    fm.forEach((f, i) => { const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 9 + i * 3; bp.frequency.setValueAtTime(f, t); if (v2) bp.frequency.linearRampToValueAtTime(v2[i], t + dur); const fg = g([1, 0.5, 0.25][i], out); src.connect(bp); bp.connect(fg); });
    src.start(t); src.stop(t + dur + 0.2); send(out, opts.rev || 0.5); return out;
  }
  const S = {
    ui: (t) => { tone('sine', 1900, t, 0.04, 0.08); },
    card: (t) => { noiseBurst(t, 0.06, 'highpass', 1800 + Math.random() * 900, 0.7, 0.22); tone('sine', 140, t, 0.05, 0.12); },
    draw: (t) => { noiseBurst(t, 0.2, 'bandpass', 700, 1.2, 0.18, null, 3200); },
    shuffle: (t) => { for (let i = 0; i < 9; i++) noiseBurst(t + i * 0.035 + Math.random() * 0.01, 0.03, 'highpass', 2200, 0.8, 0.14); },
    place: (t) => { tone('sine', 85, t, 0.16, 0.35, null, 45); S.card(t); },
    charge: (t) => {
      const out = g(0.95); send(out, 0.55);
      tone('sine', 96, t, 0.34, 0.52, null, 32);
      darkTone('sawtooth', 110, t + 0.01, 0.42, 0.14, out, 98, 620, 200, 0.02);
      noiseBurst(t, 0.32, 'bandpass', 640, 2.2, 0.22, out, 220);
    },
    // Sons sombrios e ritualísticos de energização por tipo de Carga (3 fases: impacto -> fluxo -> selo)
    charge_ign: (t) => {
      // Fornalha abissal: impacto vulcânico + labareda grave crescendo e estalando + brasa metálica
      const out = g(0.95); send(out, 0.52);
      tone('sine', 98, t, 0.36, 0.58, null, 28);
      noiseBurst(t, 0.48, 'bandpass', 220, 1.1, 0.44, out, 980);
      noiseBurst(t + 0.12, 0.34, 'lowpass', 720, 0.9, 0.28, out, 160);
      [0.09, 0.21, 0.34].forEach((dt, i) => noiseBurst(t + dt, 0.035, 'bandpass', 1800 + i * 320, 3.2, 0.18));
      darkTone('sawtooth', 73.4, t + 0.02, 0.52, 0.17, out, 69.3, 460, 140, 0.03);
      darkTone('sawtooth', 110, t + 0.06, 0.46, 0.12, out, 103.8, 540, 180, 0.04);
    },
    charge_sac: (t) => {
      // Catedral gótica: badalada profunda de bronze + coro grave solene (sem sininhos agudos)
      const out = g(0.95); send(out, 0.78);
      tone('sine', 110, t, 0.42, 0.54, null, 36);
      // parciais escuros de sino de bronze grave (Lá menor)
      [110, 220, 261.6, 329.6, 440].forEach((f, i) => darkTone('triangle', f, t + 0.015 + i * 0.012, 0.72 - i * 0.06, 0.15 / (1 + i * 0.45), out, f * 0.996, 980 - i * 90, 260));
      voice(t + 0.04, 146.8, 0.58, 'o', 0.11, { att: 0.08, vib: 4.2, vibD: 0.012, rev: 0.85, dest: out });
      noiseBurst(t, 0.22, 'bandpass', 920, 2.6, 0.12, out, 380);
    },
    charge_occ: (t) => {
      // Abismo necromântico: sub-queda + trítono sombrio + vento oco + sussurro espectral
      const out = g(0.95); send(out, 0.75);
      tone('sine', 88, t, 0.46, 0.56, null, 24);
      [73.4, 103.8, 138.6].forEach((f, i) => darkTone('sawtooth', f, t + i * 0.025, 0.58, 0.12 - i * 0.018, out, f * 0.91, 440, 130, 0.03));
      noiseBurst(t, 0.5, 'bandpass', 760, 4.2, 0.24, out, 170);
      voice(t + 0.08, 122, 0.46, 'u', 0.09, { glide: [1.05, 0.82], att: 0.06, vib: 6, vibD: 0.025, rev: 0.8, dest: out });
    },
    charge_ene: (t) => {
      // Trovão contido e bobina de alta tensão sombria (sem bipes agudos/retrô)
      const out = g(0.95); send(out, 0.5);
      tone('sine', 108, t, 0.34, 0.58, null, 28);
      darkTone('sawtooth', 60, t, 0.48, 0.18, out, 54, 420, 150, 0.01);
      darkTone('sawtooth', 120.5, t + 0.02, 0.42, 0.12, out, 112, 680, 220, 0.015);
      // 3 estalos orgânicos de descarga elétrica descendente
      [0.0, 0.11, 0.24].forEach((dt, i) => {
        noiseBurst(t + dt, 0.075, 'bandpass', 3600 - i * 700, 2.2, 0.38 - i * 0.05, out, 680);
        noiseBurst(t + dt + 0.01, 0.04, 'highpass', 2400, 1.4, 0.2);
      });
      noiseBurst(t + 0.18, 0.34, 'lowpass', 380, 1.0, 0.28, out, 110);
    },
    charge_pri: (t) => {
      // Tambor de guerra telúrico + raízes/espinhos estalando + trompa grave sombria
      const out = g(0.95); send(out, 0.55);
      tone('sine', 84, t, 0.34, 0.6, null, 28);
      tone('sine', 72, t + 0.11, 0.34, 0.46, null, 25);
      noiseBurst(t, 0.22, 'lowpass', 420, 1.0, 0.36, out, 140);
      noiseBurst(t + 0.06, 0.36, 'bandpass', 620, 2.4, 0.22, out, 240);
      [98, 146.8, 116.5].forEach((f, i) => darkTone('sawtooth', f, t + 0.04 + i * 0.03, 0.48, 0.12 - i * 0.02, out, f * 0.97, 460, 160, 0.03));
    },
    charge_neu: (t) => {
      // Ferro forjado e selo de aço frio (grave, pesado e metálico)
      const out = g(0.95); send(out, 0.58);
      tone('sine', 96, t, 0.32, 0.56, null, 32);
      noiseBurst(t, 0.14, 'bandpass', 1750, 2.8, 0.26, out, 520);
      noiseBurst(t + 0.18, 0.1, 'bandpass', 1200, 3.4, 0.2, out, 380);
      // acorde menor frio e sombrio de metal ressonante (Dó menor grave)
      [130.8, 155.6, 196, 261.6].forEach((f, i) => darkTone('triangle', f, t + 0.015 + i * 0.018, 0.54 - i * 0.05, 0.13 - i * 0.02, out, f * 0.992, 760, 220));
    },
    // Novos sons para animações de ataque diversificadas
    gun_dual: (t) => {
      [0, 0.13].forEach((dt) => {
        tone('sine', 180, t + dt, 0.14, 0.55, null, 38);
        noiseBurst(t + dt, 0.11, 'bandpass', 1900, 0.7, 0.52, null, 650);
        noiseBurst(t + dt, 0.04, 'highpass', 4200, 0.9, 0.35);
      });
    },
    thunder: (t) => {
      tone('sine', 95, t, 0.55, 0.58, null, 28);
      noiseBurst(t, 0.08, 'highpass', 3400, 1.1, 0.48, null, 1200);
      noiseBurst(t + 0.04, 0.62, 'lowpass', 620, 0.7, 0.44, null, 95);
    },
    storm: (t) => {
      const out = g(0.9); send(out, 0.65);
      noiseBurst(t, 0.55, 'bandpass', 680, 2.2, 0.32, out, 2100);
      tone('sawtooth', 165, t, 0.45, 0.11, out, 92);
      [0.08, 0.18, 0.28, 0.38].forEach((dt) => tone('sine', 110, t + dt, 0.12, 0.34, null, 44));
    },
    beam: (t) => {
      tone('sawtooth', 240, t, 0.36, 0.16, null, 1320);
      tone('sine', 480, t, 0.4, 0.18, null, 1760);
      noiseBurst(t + 0.06, 0.32, 'bandpass', 2200, 1.8, 0.28, null, 5200);
    },
    quake: (t) => {
      tone('sine', 78, t, 0.52, 0.62, null, 26);
      noiseBurst(t, 0.45, 'lowpass', 380, 0.8, 0.48, null, 85);
      noiseBurst(t + 0.05, 0.2, 'bandpass', 950, 1.1, 0.26, null, 340);
    },
    sonic: (t) => {
      const out = g(0.9); send(out, 0.55);
      tone('sine', 140, t, 0.4, 0.5, null, 42);
      tone('sawtooth', 310, t, 0.35, 0.14, out, 155);
      tone('triangle', 620, t, 0.32, 0.12, out, 280);
    },
    claw_demon: (t) => {
      noiseBurst(t, 0.22, 'highpass', 3800, 0.8, 0.48, null, 900);
      tone('sawtooth', 190, t, 0.24, 0.18, null, 68);
      tone('sine', 105, t + 0.03, 0.26, 0.48, null, 36);
    },
    trap_set: (t) => {
      const out = g(0.9); send(out, 0.55);
      tone('sine', 92, t, 0.3, 0.46, null, 34);
      noiseBurst(t, 0.14, 'bandpass', 980, 2.4, 0.22, out, 320);
      [146.8, 174.6].forEach((f, i) => darkTone('triangle', f, t + 0.04 + i * 0.05, 0.38, 0.1, out, f * 0.97, 520, 180));
    },
    trap_trigger: (t) => {
      const out = g(0.95); send(out, 0.72);
      tone('sine', 112, t, 0.42, 0.62, null, 28);
      noiseBurst(t, 0.16, 'bandpass', 2400, 1.4, 0.42, out, 520);
      // acorde diminuto sombrio de emboscada (Ré menor / diminuto grave)
      [146.8, 174.6, 207.7, 293.7].forEach((f, i) => darkTone('sawtooth', f, t + i * 0.032, 0.64 - i * 0.05, 0.14 - i * 0.015, out, f * 0.985, 920, 260));
      darkTone('triangle', 415.3, t + 0.1, 0.58, 0.1, out, 392, 1100, 320);
    },
    slash: (t) => { noiseBurst(t, 0.17, 'highpass', 6500, 0.8, 0.45, null, 1400); [1250, 2310, 3720].forEach((f, i) => tone('sine', f, t + 0.02, 0.35 - i * 0.08, 0.05)); },
    hit: (t) => { tone('sine', 70, t, 0.3, 0.6, null, 34); noiseBurst(t, 0.12, 'lowpass', 500, 0.7, 0.4); },
    blood: (t) => { for (let i = 0; i < 3; i++) noiseBurst(t + i * 0.04, 0.06, 'bandpass', 480 + i * 160, 1.6, 0.2); tone('sine', 160, t, 0.16, 0.16, null, 55); },
    oil: (t) => { [980, 1640, 2480].forEach((f, i) => tone('triangle', f, t, 0.22 - i * 0.05, 0.07)); noiseBurst(t + 0.03, 0.16, 'bandpass', 320, 2.0, 0.22, null, 140); tone('sine', 110, t, 0.18, 0.2, null, 48); },
    scream: (t) => { const f0 = 170 + Math.random() * 220; voice(t, f0, 0.85, 'a', 0.22, { glide: [1.45, 0.8], vib: 7, vibD: 0.035, to: 'o', att: 0.03, rev: 0.6 }); noiseBurst(t, 0.6, 'bandpass', 2200, 1.4, 0.05); },
    groan: (t) => { const f0 = 120 + Math.random() * 120; voice(t, f0, 0.9, 'o', 0.18, { glide: [1.1, 0.7], vib: 5, vibD: 0.03, to: 'u' }); },
    coin: (t) => { [2600, 3720, 5200].forEach((f, i) => tone('sine', f, t, 0.5 - i * 0.12, 0.07)); [2900, 4100].forEach((f) => tone('sine', f, t + 0.12, 0.35, 0.05)); },
    bell: (t, f) => { f = f || 220; [1, 2, 2.4, 3, 4.2, 5.4].forEach((m, i) => { const o = tone('sine', f * m, t, 2.6 / (1 + i * 0.5), 0.12 / (1 + i), null); }); },
    drum: (t) => { tone('sine', 95, t, 0.38, 0.5, null, 42); noiseBurst(t, 0.09, 'lowpass', 900, 0.8, 0.25); },
    horn: (t) => { [110, 165].forEach((f, i) => { const o = A.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const lp = A.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(300, t); lp.frequency.linearRampToValueAtTime(1600, t + 0.35); lp.frequency.linearRampToValueAtTime(600, t + 1.3); const gg = g(0); env(gg, t, 0.15, 1.3, 0.14 - i * 0.04); o.connect(lp); lp.connect(gg); send(gg, 0.5); o.start(t); o.stop(t + 1.6); }); },
    heal: (t) => { [523, 659, 784, 1046].forEach((f, i) => { const o = tone('sine', f, t + i * 0.07, 0.45, 0.08); }); },
    cond: (t) => { tone('sine', 300, t, 0.5, 0.1, null, 260); tone('sine', 307, t, 0.5, 0.1, null, 250); noiseBurst(t, 0.3, 'bandpass', 900, 4, 0.05); },
    tear: (t) => { noiseBurst(t, 0.45, 'bandpass', 600, 1.5, 0.3, null, 5000); for (let i = 0; i < 6; i++) noiseBurst(t + i * 0.05, 0.03, 'highpass', 3000, 1, 0.12); },
    whoosh: (t) => { noiseBurst(t, 0.35, 'bandpass', 300, 1.2, 0.2, null, 2400); },
    choir: (t, notes, dur) => { (notes || [57, 61, 64, 69]).forEach((m, i) => { const f = 440 * Math.pow(2, (m - 69) / 12); voice(t + i * 0.04, f, dur || 2.4, i % 2 ? 'o' : 'a', 0.09, { att: 0.5, vib: 5 + Math.random(), vibD: 0.012, rev: 1 }); voice(t, f * 1.004, dur || 2.4, 'a', 0.05, { att: 0.6, vibD: 0.01, rev: 1 }); }); },
    rare: (t) => { S.choir(t, [62, 66, 69, 74], 2.2); S.charge(t); },
    legend: (t) => { S.choir(t, [57, 64, 69, 73, 76], 3.2); S.bell(t + 0.1, 196); S.hit(t); },
    ko: (t) => { S.hit(t); (Math.random() < 0.6 ? S.scream : S.groan)(t + 0.06); tone('sine', 50, t, 1.2, 0.25, null, 30); },
    victory: (t) => { S.horn(t); S.choir(t + 0.4, [60, 64, 67, 72], 3); S.bell(t + 0.5, 262); },
    defeat: (t) => { S.bell(t, 147); S.choir(t + 0.3, [57, 60, 64], 3); },
    levelup: (t) => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone('triangle', f, t + i * 0.08, 0.75, 0.14)); S.choir(t + 0.25, [60, 64, 67, 72], 2.6); S.bell(t + 0.36, 523); },
    eloup: (t) => { S.horn(t); [440, 554, 659, 880, 1108].forEach((f, i) => tone('sine', f, t + 0.12 + i * 0.09, 0.9, 0.12)); S.choir(t + 0.3, [57, 61, 64, 69, 73], 3.1); S.bell(t + 0.45, 440); },
    emote: (t) => { tone('sine', 740, t, 0.09, 0.1); tone('sine', 988, t + 0.07, 0.14, 0.09); },
    turn: (t) => { S.bell(t, 330); },
    error: (t) => { tone('square', 160, t, 0.12, 0.05); }
  };
  A._last = {};
  A.play = function (name, opt) {
    if (!A.ctx || A.vol.sfx <= 0 || A.ctx.state !== 'running') return;
    const now2 = performance.now(); if (A._last[name] && now2 - A._last[name] < 45) return; A._last[name] = now2; try { if (playSample(name)) return; const fn = S[name]; if (fn) fn(now() + 0.01, opt); } catch (e) { }
  };
  // ---------- Música: trilhas dinâmicas multi-seção (A -> A' -> B -> Clímax) por arena ----------
  const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const PROG = {
    menu: { dur: 5.2, chords: [[50, 57, 62, 65], [46, 53, 58, 62], [53, 57, 60, 65], [48, 55, 60, 64], [50, 57, 62, 65], [43, 50, 55, 58], [46, 53, 58, 62], [45, 52, 57, 61]] },
    duel: { dur: 4.0, chords: [[52, 59, 64, 67], [48, 55, 60, 64], [50, 57, 62, 66], [47, 54, 59, 63]] },
    victory: { dur: 3.4, chords: [[48, 55, 60, 64], [53, 57, 60, 65], [55, 59, 62, 67], [48, 55, 60, 64]] },
    defeat: { dur: 4.2, chords: [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [45, 52, 57, 60]] }
  };
  // 16 compassos por arena com variação real: A (0-3), A' (4-7), B tensão (8-11), C clímax (12-15)
  // lead: [substep(0..7), midiNote, durBeats] por compasso; ost: padrão rítmico do baixo; perc: groove de batalha
  const AR = {
    coliseum: {
      dur: 3.6, root: 38, filt: 1250, leadInst: 'brass',
      chords: [
        [50, 57, 62, 65], [51, 58, 63, 67], [50, 57, 62, 65], [48, 55, 60, 64],
        [46, 53, 58, 62], [51, 58, 63, 67], [50, 57, 62, 65], [45, 52, 57, 61],
        [46, 53, 58, 62], [48, 55, 60, 64], [50, 57, 62, 65], [45, 52, 57, 61],
        [50, 57, 62, 65], [53, 57, 62, 69], [51, 58, 63, 67], [45, 52, 57, 61]
      ],
      ost: [0, 0, 7, 0, 12, 0, 10, 7],
      drumsA: [1, 0, 0.35, 0, 0.8, 0, 0.5, 0.25],
      drumsC: [1, 0.3, 0.7, 0.4, 1, 0.35, 0.85, 0.65],
      snare: [0, 0, 0, 0, 0.7, 0, 0, 0.35],
      lead: [
        [[0, 62, 3], [4, 65, 2], [6, 67, 2]], [[0, 69, 4], [4, 70, 2], [6, 69, 2]], [[0, 67, 3], [4, 65, 2], [6, 64, 2]], [[0, 62, 6]],
        [[0, 65, 3], [4, 67, 2], [6, 69, 2]], [[0, 70, 3], [4, 69, 2], [6, 67, 2]], [[0, 69, 4], [5, 65, 3]], [[0, 64, 4], [4, 61, 4]],
        [[0, 70, 4], [4, 69, 4]], [[0, 67, 4], [4, 65, 4]], [[0, 69, 6]], [[0, 64, 3], [4, 67, 2], [6, 69, 2]],
        [[0, 74, 3], [3, 72, 2], [5, 70, 3]], [[0, 69, 3], [4, 72, 2], [6, 74, 2]], [[0, 75, 4], [4, 74, 2], [6, 70, 2]], [[0, 69, 6]]
      ],
      chant: [0, 4], bell: 4, noise: null
    },
    solen: {
      dur: 4.0, root: 33, filt: 1650, organ: true, leadInst: 'organ',
      chords: [
        [45, 52, 57, 60], [41, 48, 53, 57], [47, 50, 53, 56], [45, 52, 57, 60],
        [43, 50, 55, 58], [41, 48, 53, 57], [44, 47, 50, 53], [40, 47, 52, 56],
        [41, 48, 53, 57], [43, 50, 55, 58], [45, 52, 57, 60], [40, 47, 52, 56],
        [45, 52, 57, 60], [48, 52, 57, 64], [47, 53, 56, 62], [40, 47, 52, 56]
      ],
      ost: [0, 12, 7, 12, 3, 12, 7, 12],
      drumsA: [0.85, 0, 0, 0, 0.5, 0, 0, 0],
      drumsC: [1, 0, 0.4, 0, 0.85, 0, 0.5, 0.3],
      snare: [0, 0, 0, 0, 0.5, 0, 0, 0],
      lead: [
        [[0, 69, 4], [4, 67, 2], [6, 65, 2]], [[0, 64, 4], [4, 65, 4]], [[0, 68, 4], [4, 65, 2], [6, 64, 2]], [[0, 69, 6]],
        [[0, 71, 3], [4, 69, 2], [6, 67, 2]], [[0, 65, 4], [4, 64, 4]], [[0, 62, 4], [4, 65, 4]], [[0, 64, 6]],
        [[0, 72, 4], [4, 71, 4]], [[0, 69, 4], [4, 67, 4]], [[0, 69, 4], [4, 72, 4]], [[0, 71, 4], [4, 68, 4]],
        [[0, 76, 3], [4, 74, 2], [6, 72, 2]], [[0, 76, 4], [4, 79, 4]], [[0, 77, 3], [4, 74, 2], [6, 71, 2]], [[0, 76, 6]]
      ],
      chant: [0], choirHi: true, bell: 2, noise: null
    },
    brasa: {
      dur: 3.2, root: 40, filt: 1050, leadInst: 'brass',
      chords: [
        [52, 56, 59, 64], [53, 57, 60, 65], [52, 56, 59, 64], [50, 53, 57, 62],
        [52, 56, 59, 64], [53, 57, 60, 65], [55, 59, 62, 67], [51, 55, 58, 63],
        [53, 57, 60, 65], [50, 53, 57, 62], [52, 56, 59, 64], [47, 51, 54, 59],
        [52, 56, 59, 64], [55, 59, 62, 67], [53, 57, 60, 65], [51, 55, 58, 63]
      ],
      ost: [0, 0, 1, 0, 7, 0, 6, 1],
      drumsA: [1, 0.35, 0.8, 0.3, 1, 0.35, 0.85, 0.55],
      drumsC: [1, 0.6, 0.9, 0.5, 1, 0.65, 0.95, 0.8],
      snare: [0, 0, 0.8, 0, 0, 0, 0.85, 0.4],
      anvil: [2, 6],
      lead: [
        [[0, 64, 2], [2, 65, 2], [4, 67, 2], [6, 64, 2]], [[0, 65, 3], [4, 64, 2], [6, 62, 2]], [[0, 64, 4], [5, 59, 3]], [[0, 62, 4], [4, 60, 4]],
        [[0, 64, 2], [3, 67, 2], [5, 70, 3]], [[0, 69, 3], [4, 67, 2], [6, 65, 2]], [[0, 67, 3], [4, 71, 4]], [[0, 70, 6]],
        [[0, 65, 4], [4, 69, 4]], [[0, 67, 4], [4, 62, 4]], [[0, 64, 6]], [[0, 59, 3], [4, 63, 4]],
        [[0, 76, 2], [2, 77, 2], [4, 76, 2], [6, 74, 2]], [[0, 71, 3], [4, 74, 2], [6, 76, 2]], [[0, 77, 4], [4, 76, 4]], [[0, 75, 6]]
      ],
      chant: [0, 4], bell: 0, noise: 'fire'
    },
    umbra: {
      dur: 4.1, root: 36, filt: 820, leadInst: 'pluck',
      chords: [
        [48, 51, 55, 60], [49, 52, 55, 61], [48, 51, 54, 60], [44, 48, 51, 56],
        [48, 51, 55, 60], [47, 50, 54, 59], [46, 49, 53, 58], [42, 48, 51, 54],
        [44, 48, 51, 56], [46, 49, 53, 58], [48, 51, 55, 60], [43, 47, 50, 55],
        [48, 51, 55, 60], [51, 55, 58, 63], [49, 52, 55, 61], [43, 47, 50, 55]
      ],
      ost: [0, -1, 6, -1, 7, 3, -1, 1],
      drumsA: [0.9, 0.55, 0, 0, 0.65, 0, 0, 0],
      drumsC: [1, 0.65, 0, 0.4, 0.9, 0.55, 0.4, 0.3],
      snare: [0, 0, 0, 0, 0.55, 0, 0, 0.25],
      lead: [
        [[0, 60, 1.5], [1, 63, 1.5], [2, 67, 1.5], [3, 66, 1.5], [4, 63, 2], [6, 60, 2]],
        [[0, 61, 1.5], [1, 64, 1.5], [2, 67, 1.5], [4, 64, 2], [6, 61, 2]],
        [[0, 60, 1.5], [2, 66, 2], [4, 63, 2], [6, 60, 2]],
        [[0, 56, 2], [2, 60, 2], [4, 63, 4]],
        [[0, 72, 2], [2, 70, 2], [4, 67, 2], [6, 66, 2]],
        [[0, 67, 2], [2, 66, 2], [4, 62, 4]],
        [[0, 65, 2], [2, 63, 2], [4, 61, 4]],
        [[0, 60, 2], [2, 66, 2], [4, 63, 4]],
        [[0, 68, 3], [4, 67, 2], [6, 63, 2]], [[0, 65, 3], [4, 63, 4]], [[0, 67, 3], [4, 72, 4]], [[0, 71, 6]],
        [[0, 72, 1.5], [1, 75, 1.5], [2, 79, 1.5], [3, 78, 1.5], [4, 75, 2], [6, 72, 2]],
        [[0, 75, 2], [2, 74, 2], [4, 72, 2], [6, 70, 2]],
        [[0, 73, 2], [2, 72, 2], [4, 67, 4]],
        [[0, 71, 4], [4, 67, 4]]
      ],
      chant: [0], choirHi: true, bell: 4, noise: 'whisper'
    },
    vort: {
      dur: 3.3, root: 42, filt: 1450, leadInst: 'arp',
      chords: [
        [54, 57, 61, 66], [50, 54, 57, 62], [52, 55, 59, 64], [49, 53, 56, 61],
        [54, 57, 61, 66], [47, 50, 54, 59], [50, 54, 57, 62], [49, 53, 56, 61],
        [47, 50, 54, 59], [49, 52, 56, 61], [50, 54, 57, 62], [52, 56, 59, 64],
        [54, 57, 61, 66], [57, 61, 64, 69], [52, 55, 59, 64], [49, 53, 56, 61]
      ],
      ost: [0, 7, 12, 7, 0, 7, 10, 7],
      drumsA: [1, 0, 0.45, 0.3, 0.85, 0.4, 0.55, 0.4],
      drumsC: [1, 0.45, 0.75, 0.45, 1, 0.55, 0.85, 0.75],
      snare: [0, 0, 0.55, 0, 0, 0.45, 0.75, 0.3],
      lead: [
        [[0, 66, 1], [1, 69, 1], [2, 73, 1], [3, 69, 1], [4, 74, 1], [5, 73, 1], [6, 69, 1], [7, 66, 1]],
        [[0, 62, 1], [1, 66, 1], [2, 69, 1], [3, 66, 1], [4, 71, 1], [5, 69, 1], [6, 66, 1], [7, 62, 1]],
        [[0, 64, 1], [1, 67, 1], [2, 71, 1], [3, 67, 1], [4, 73, 1], [5, 71, 1], [6, 67, 1], [7, 64, 1]],
        [[0, 61, 1], [1, 65, 1], [2, 68, 1], [3, 73, 2], [6, 68, 2]],
        [[0, 78, 2], [2, 76, 2], [4, 73, 2], [6, 71, 2]],
        [[0, 71, 2], [2, 74, 2], [4, 73, 2], [6, 71, 2]],
        [[0, 74, 2], [2, 73, 2], [4, 69, 4]],
        [[0, 73, 4], [4, 68, 4]],
        [[0, 71, 3], [4, 73, 2], [6, 74, 2]], [[0, 73, 3], [4, 76, 4]], [[0, 74, 3], [4, 78, 4]], [[0, 76, 4], [4, 80, 4]],
        [[0, 78, 1], [1, 81, 1], [2, 78, 1], [3, 76, 1], [4, 78, 1], [5, 81, 1], [6, 83, 1], [7, 81, 1]],
        [[0, 81, 2], [2, 78, 2], [4, 76, 2], [6, 73, 2]],
        [[0, 76, 2], [2, 74, 2], [4, 71, 2], [6, 74, 2]],
        [[0, 73, 6]]
      ],
      chant: [0], choirHi: true, bell: 0, noise: 'storm'
    },
    sylv: {
      dur: 3.5, root: 33, filt: 1150, leadInst: 'flute',
      chords: [
        [45, 48, 52, 57], [43, 47, 50, 55], [41, 45, 48, 53], [40, 43, 47, 52],
        [45, 48, 52, 57], [48, 52, 55, 60], [43, 47, 50, 55], [40, 44, 47, 52],
        [41, 45, 48, 53], [43, 47, 50, 55], [45, 48, 52, 57], [40, 44, 47, 52],
        [45, 48, 52, 57], [50, 53, 57, 62], [48, 52, 55, 60], [40, 44, 47, 52]
      ],
      ost: [0, 0, 7, 5, 0, 7, 10, 7],
      drumsA: [1, 0, 0.65, 0.55, 0.9, 0, 0.65, 0.3],
      drumsC: [1, 0.4, 0.75, 0.65, 1, 0.45, 0.85, 0.65],
      snare: [0, 0.35, 0, 0.5, 0, 0.35, 0.65, 0.4],
      lead: [
        [[0, 69, 2], [2, 72, 2], [4, 71, 2], [6, 69, 2]], [[0, 67, 3], [4, 69, 2], [6, 67, 2]], [[0, 65, 3], [4, 64, 2], [6, 62, 2]], [[0, 64, 6]],
        [[0, 69, 2], [2, 72, 2], [4, 76, 3]], [[0, 74, 2], [2, 72, 2], [4, 71, 2], [6, 69, 2]], [[0, 67, 3], [4, 71, 4]], [[0, 68, 6]],
        [[0, 65, 4], [4, 69, 4]], [[0, 67, 4], [4, 71, 4]], [[0, 72, 4], [4, 69, 4]], [[0, 68, 4], [4, 64, 4]],
        [[0, 76, 2], [2, 74, 2], [4, 72, 2], [6, 69, 2]], [[0, 74, 2], [2, 77, 2], [4, 76, 2], [6, 74, 2]], [[0, 72, 3], [4, 71, 2], [6, 69, 2]], [[0, 68, 6]]
      ],
      chant: [0, 4], bell: 0, noise: 'wind'
    }
  };
  function panBus(bus, panVal) {
    const c = A.ctx;
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = panVal; p.connect(bus); return p; }
    return bus;
  }
  function padChord(t, notes, dur, bus, filt, organ, gainMul) {
    filt = filt || 1300; gainMul = gainMul || 1; const c = A.ctx; const att = Math.min(1.6, dur * 0.34), rel = dur * 0.55;
    notes.forEach((m, i) => {
      const gg = c.createGain(); const pk = (0.044 * gainMul) / (1 + i * 0.28);
      gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(pk, t + att); gg.gain.setValueAtTime(pk, t + dur); gg.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(filt * 0.38, t); lp.frequency.linearRampToValueAtTime(filt * (0.95 + (i % 2) * 0.25), t + dur * 0.58); lp.frequency.linearRampToValueAtTime(filt * 0.42, t + dur + rel); lp.Q.value = 0.85;
      [-7, 7].forEach((det) => { const o = c.createOscillator(); o.type = organ ? (det < 0 ? 'square' : 'triangle') : 'sawtooth'; o.frequency.value = mf(m); o.detune.value = det + (Math.random() * 3 - 1.5); o.connect(lp); o.start(t); o.stop(t + dur + rel + 0.1); });
      const pOut = panBus(bus, (i % 2 ? 0.22 : -0.22));
      lp.connect(gg); gg.connect(pOut); const sg = c.createGain(); sg.gain.value = 0.72; gg.connect(sg); sg.connect(A.rev);
    });
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = mf(notes[0] - 12); const og = c.createGain(); og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.068 * gainMul, t + att); og.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel); o.connect(og); og.connect(bus); o.start(t); o.stop(t + dur + rel + 0.1);
  }
  function bassNote(t, midi, dur, bus, vol) {
    const c = A.ctx; const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mf(midi);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.6;
    lp.frequency.setValueAtTime(480, t); lp.frequency.exponentialRampToValueAtTime(160, t + dur);
    const gg = c.createGain(); env(gg, t, 0.008, dur, vol || 0.09);
    o.connect(lp); lp.connect(gg); gg.connect(bus); o.start(t); o.stop(t + dur + 0.06);
  }
  function leadNote(t, midi, dur, bus, inst, vol) {
    const c = A.ctx; const f = mf(midi); const pOut = panBus(bus, inst === 'arp' ? ((Math.round(t * 7) % 2) ? 0.35 : -0.35) : 0.12);
    const gg = c.createGain(); const lp = c.createBiquadFilter(); lp.type = 'lowpass';
    if (inst === 'pluck') {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
      const o2 = c.createOscillator(); o2.type = 'triangle'; o2.frequency.value = f * 2;
      lp.frequency.setValueAtTime(2600, t); lp.frequency.exponentialRampToValueAtTime(420, t + dur); lp.Q.value = 1.4;
      env(gg, t, 0.004, dur, vol * 0.9);
      o.connect(lp); o2.connect(lp); lp.connect(gg); gg.connect(pOut); send(gg, 0.65);
      o.start(t); o2.start(t); o.stop(t + dur + 0.08); o2.stop(t + dur + 0.08); return;
    }
    if (inst === 'flute') {
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
      const lfo = c.createOscillator(); lfo.frequency.value = 5.4; const lg = c.createGain(); lg.gain.value = f * 0.011; lfo.connect(lg); lg.connect(o.frequency);
      lp.frequency.setValueAtTime(1500, t); lp.frequency.linearRampToValueAtTime(900, t + dur);
      env(gg, t, 0.06, dur, vol * 0.95);
      o.connect(lp); lp.connect(gg); gg.connect(pOut); send(gg, 0.72);
      noiseBurst(t, Math.min(0.14, dur * 0.4), 'bandpass', f * 2, 5, vol * 0.16, pOut);
      o.start(t); lfo.start(t); o.stop(t + dur + 0.1); lfo.stop(t + dur + 0.1); return;
    }
    if (inst === 'arp') {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
      lp.frequency.setValueAtTime(2200, t); lp.frequency.exponentialRampToValueAtTime(550, t + dur); lp.Q.value = 2.1;
      env(gg, t, 0.006, dur, vol * 0.72);
      o.connect(lp); lp.connect(gg); gg.connect(pOut); send(gg, 0.55);
      o.start(t); o.stop(t + dur + 0.08); return;
    }
    if (inst === 'organ') {
      [1, 2, 0.5].forEach((m, k) => {
        const o = c.createOscillator(); o.type = k === 0 ? 'square' : 'triangle'; o.frequency.value = f * m;
        const g2 = c.createGain(); env(g2, t, 0.03, dur, (vol * 0.6) / (1 + k * 0.8));
        o.connect(lp); lp.connect(g2); g2.connect(pOut); send(g2, 0.7);
        o.start(t); o.stop(t + dur + 0.1);
      });
      lp.frequency.setValueAtTime(1350, t); return;
    }
    // brass (padrão sombrio épico)
    [-5, 5].forEach((dt) => {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt; o.connect(lp); o.start(t); o.stop(t + dur + 0.12);
    });
    lp.frequency.setValueAtTime(340, t); lp.frequency.linearRampToValueAtTime(1550, t + Math.min(0.22, dur * 0.35)); lp.frequency.exponentialRampToValueAtTime(480, t + dur); lp.Q.value = 1.4;
    env(gg, t, 0.045, dur, vol * 0.65);
    lp.connect(gg); gg.connect(pOut); send(gg, 0.62);
  }
  function drone(bus, root, filt, t0, t1) {
    const c = A.ctx; t0 = t0 || 0; const gd = c.createGain(); gd.gain.setValueAtTime(0.0001, t0); gd.gain.setTargetAtTime(0.042, t0, 1.8);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = filt * 0.32; const lfo = c.createOscillator(); lfo.frequency.value = 0.09; const lg = c.createGain(); lg.gain.value = filt * 0.14; lfo.connect(lg); lg.connect(lp.frequency); lfo.start(t0); if (t1) lfo.stop(t1);
    [0, 7, 12].forEach((iv) => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mf(root + iv); o.detune.value = Math.random() * 8 - 4; o.connect(lp); o.start(t0); if (t1) o.stop(t1); });
    lp.connect(gd); gd.connect(bus);
  }
  function war(t, v, bus) { const o = A.ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(86, t); o.frequency.exponentialRampToValueAtTime(34, t + 0.32); const gg = A.ctx.createGain(); env(gg, t, 0.004, 0.36, 0.24 * v); o.connect(gg); gg.connect(bus); o.start(t); o.stop(t + 0.42); noiseBurst(t, 0.06, 'lowpass', 720, 0.8, 0.11 * v, bus); }
  function snareHit(t, v, bus) {
    const pOut = panBus(bus, -0.15);
    noiseBurst(t, 0.11, 'bandpass', 1750, 1.2, 0.13 * v, pOut, 820);
    tone('triangle', 175, t, 0.08, 0.09 * v, pOut, 92);
  }
  function tomFill(t, beat, bus, v) {
    [138, 118, 96, 78].forEach((f, k) => {
      const dt = t + k * (beat * 0.45);
      tone('sine', f, dt, 0.18, 0.16 * v, panBus(bus, -0.3 + k * 0.2), f * 0.56);
      noiseBurst(dt, 0.035, 'bandpass', 900 - k * 140, 1.4, 0.06 * v, bus);
    });
  }
  function anvil(t, bus) { const pOut = panBus(bus, 0.28); [1180, 2950, 4130].forEach((f, i) => tone('sine', f, t, 0.46 - i * 0.11, 0.034, pOut)); noiseBurst(t, 0.03, 'highpass', 3000, 1, 0.05, pOut); }
  function chant(t, ch, dur, bus, j) {
    const vw = ['o', 'u', 'a', 'o'][j % 4];
    [ch[0] - 24, ch[0] - 17, ch[0] - 12].forEach((m, k) => voice(t + k * 0.012, mf(m), dur, vw, 0.044 - k * 0.009, { att: 0.05, glide: [1.01, 0.96], vib: 4.5, vibD: 0.012, rev: 0.72, dest: bus, to: vw === 'a' ? 'o' : null }));
  }
  function texture(t, kind, dur, bus) {
    if (kind === 'fire') for (let k = 0; k < 10; k++) noiseBurst(t + Math.random() * dur, 0.02 + Math.random() * 0.025, 'highpass', 2200 + Math.random() * 2600, 1, 0.02 + Math.random() * 0.024, bus);
    if (kind === 'whisper') for (let k = 0; k < 2; k++) noiseBurst(t + Math.random() * dur, 0.55 + Math.random() * 0.45, 'bandpass', 1400 + Math.random() * 1400, 6, 0.024, bus, 850);
    if (kind === 'storm') { noiseBurst(t, dur, 'lowpass', 320, 0.6, 0.036, bus, 820); if (Math.random() < 0.45) noiseBurst(t + Math.random() * dur * 0.6, 1.3, 'lowpass', 170, 0.7, 0.13, bus, 58); }
    if (kind === 'wind') noiseBurst(t, dur, 'bandpass', 420, 3, 0.025, bus, 1280);
  }
  function arenaStep(t, ar, i, bus) {
    const ch = ar.chords[i % ar.chords.length]; const beat = ar.dur / 8;
    const sec = Math.floor((i % 16) / 4); // 0=A (intro groove), 1=A' (melodia), 2=B (tensão/respiro), 3=C (clímax épico)
    const energy = [0.72, 0.88, 0.64, 1.0][sec];
    padChord(t, ch, ar.dur, bus, ar.filt * (sec === 2 ? 0.76 : sec === 3 ? 1.18 : 1), ar.organ, energy);
    // baixo ostinato pulsante (para no início da seção B para dar contraste dinâmico!)
    if (ar.ost && (sec !== 2 || i % 2 === 1)) {
      ar.ost.forEach((iv, k) => {
        if (iv < 0) return;
        const vel = (k === 0 || k === 4 ? 0.088 : 0.056) * energy;
        bassNote(t + k * beat, ch[0] - 12 + iv, beat * 0.82, bus, vel);
      });
    }
    // percussão evolutiva: groove A -> groove completo C + viradas de tom a cada 4 compassos!
    const dr = sec === 3 ? ar.drumsC : (sec === 2 ? ar.drumsA.map((v, k) => (k === 0 || k === 4) ? v * 0.75 : 0) : ar.drumsA);
    dr.forEach((v, k) => { if (v) war(t + k * beat, v * energy, bus); });
    if (ar.snare && (sec === 1 || sec === 3)) ar.snare.forEach((v, k) => { if (v) snareHit(t + k * beat, v * (sec === 3 ? 1 : 0.72), bus); });
    if (i % 4 === 3) tomFill(t + beat * 6, beat, bus, energy * 0.85);
    if (ar.anvil && sec !== 2) ar.anvil.forEach((k) => anvil(t + k * beat, bus));
    // melodia principal composta (entra com sutileza em A, completa em A'/B/C, oitava dobrada no clímax!)
    const motif = ar.lead && ar.lead[i % ar.lead.length];
    if (motif && (sec >= 1 || i >= 1)) {
      motif.forEach(([sub, note, lenB]) => {
        const vol = (sec === 3 ? 0.092 : sec === 2 ? 0.072 : 0.078);
        leadNote(t + sub * beat, note, Math.max(0.18, lenB * beat * 0.92), bus, ar.leadInst, vol);
        if (sec === 3 && ar.leadInst === 'brass') leadNote(t + sub * beat, note - 12, Math.max(0.18, lenB * beat * 0.9), bus, 'brass', vol * 0.55);
      });
    }
    if (sec === 1 || sec === 3) ar.chant.forEach((k, jx) => chant(t + k * beat, ch, beat * 1.6, bus, jx + i));
    if (ar.choirHi && (sec === 2 || sec === 3) && i % 2 === 0) voice(t + 0.4, mf(ch[2] + 12), ar.dur * 0.9, 'a', 0.024 * energy, { att: 1.2, vibD: 0.015, rev: 1.3, dest: bus });
    if (ar.bell && i % ar.bell === 0) [1, 2, 2.4, 3].forEach((m, k) => tone('sine', mf(ar.root + 12) * m, t + 0.15, 2.8 / (1 + k * 0.5), (0.045 * energy) / (1 + k), bus));
    if (ar.noise) texture(t, ar.noise, ar.dur, bus);
  }
  // Renderiza a trilha UMA vez (OfflineAudioContext) e toca como loop: nada é sintetizado durante o jogo.
  A._loops = {}; A._rendering = {};
  // trilhas prontas ficam salvas no aparelho (IndexedDB, PCM 16 bits): renderiza uma vez na vida do app
  const AUDIO_VER = 'v15b';
  const IDB = { p: null,
    open() { if (this.p) return this.p; this.p = new Promise((res) => { try { const r = indexedDB.open('orvalon-audio', 1); r.onupgradeneeded = () => r.result.createObjectStore('loops'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch (e) { res(null); } }); return this.p; },
    async get(k) { const db = await this.open(); if (!db) return null; return new Promise((res) => { try { const q = db.transaction('loops').objectStore('loops').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); } catch (e) { res(null); } }); },
    async put(k, v) { const db = await this.open(); if (!db) return; try { db.transaction('loops', 'readwrite').objectStore('loops').put(v, k); } catch (e) { } } };
  const toI16 = (buf) => ({ sr: buf.sampleRate, ch: [0, 1].map((c) => { const d = buf.getChannelData(c); const o = new Int16Array(d.length); for (let i = 0; i < d.length; i++) { const v = Math.max(-1, Math.min(1, d[i])); o[i] = v * 32767; } return o; }) });
  const fromI16 = (o) => { const n = o.ch[0].length; const b = A.ctx.createBuffer(2, n, o.sr); for (let c = 0; c < 2; c++) { const f = new Float32Array(n); const s = o.ch[c]; for (let i = 0; i < n; i++) f[i] = s[i] / 32767; b.copyToChannel(f, c); } return b; };
  const keep = (mood, buf) => { A._loops[mood] = buf; const big = Object.keys(A._loops).filter((k) => k !== 'victory' && k !== 'defeat'); if (big.length > 4) { const drop = big.find((k) => k !== mood && k !== A.mood && k !== 'menu'); if (drop) delete A._loops[drop]; } return buf; };
  A.renderMood = function (mood) {
    if (A._loops[mood]) return Promise.resolve(A._loops[mood]);
    if (A._rendering[mood]) return A._rendering[mood];
    if (!A.ctx) return Promise.resolve(null);
    const pr = IDB.get(mood + ':' + AUDIO_VER).then((o) => { if (o && o.ch) { delete A._rendering[mood]; return keep(mood, fromI16(o)); } return A._renderNow(mood); }).catch(() => A._renderNow(mood));
    A._rendering[mood] = pr; return pr;
  };
  A._renderNow = function (mood) {
    const OAC = root.OfflineAudioContext || root.webkitOfflineAudioContext; if (!OAC || !A.ctx) return Promise.resolve(null);
    const ar = mood.indexOf('arena_') === 0 ? (AR[mood.slice(6)] || AR.coliseum) : null; const pr = ar ? null : (PROG[mood] || PROG.duel);
    const loop = !(mood === 'victory' || mood === 'defeat');
    const mob = (G.isAndroid && G.isAndroid()) || (typeof innerWidth !== 'undefined' && innerWidth < 760);
    const cfg = ar || pr;
    // Em celulares/Android: 8 compassos evolutivos (A, A', B, Clímax) a 16kHz -> 3.5x mais rápido e 65% menos RAM sem perder dinâmica!
    const N = (ar && mob) ? 8 : cfg.chords.length;
    const L = cfg.dur * N; const tail = loop ? (mob ? 3.2 : 5.5) : cfg.dur * 0.8 + 1.8;
    const sr = mob ? 16000 : 22050; const oc = new OAC(2, Math.ceil(sr * (L + tail)), sr);
    const sv = { ctx: A.ctx, rev: A.rev, sfx: A.sfx };
    A.ctx = oc;
    const out = oc.createGain(); out.connect(oc.destination);
    const rev = oc.createConvolver(); rev.buffer = A.impulse(mob ? 1.15 : 2.1, 2.6); const rg = oc.createGain(); rg.gain.value = 0.4; rev.connect(rg); rg.connect(out); A.rev = rev; A.sfx = out;
    try {
      if (ar) {
        drone(out, ar.root, ar.filt, 0, L + tail);
        for (let k = 0; k < N; k++) {
          const idx = (mob && N === 8) ? [0, 1, 4, 5, 8, 9, 12, 15][k] : k;
          arenaStep(k * ar.dur, ar, idx, out);
        }
      }
      else for (let k = 0; k < N; k++) {
        const t = k * pr.dur;
        padChord(t, pr.chords[k], pr.dur, out);
        if (mood === 'menu' && k % 2 === 0) {
          leadNote(t + 0.6, pr.chords[k][2] + 12, pr.dur * 0.55, out, 'flute', 0.036);
          if (k % 4 === 0) voice(t + 1, mf(pr.chords[k][1] + 12), pr.dur * 0.85, 'a', 0.024, { att: 1.8, vibD: 0.01, rev: 1.2, dest: out });
        } else if (mood === 'victory') {
          const fanf = [[0, 60, 1.4], [1.4, 64, 1.4], [2.8, 67, 2.2]];
          if (k === 0) fanf.forEach(([dt, m, d2]) => leadNote(t + dt * 0.45, m, d2 * 0.5, out, 'brass', 0.085));
          if (k === 2) leadNote(t + 0.2, 72, pr.dur * 0.9, out, 'brass', 0.095);
          war(t, 0.7, out);
        } else if (mood === 'defeat') {
          if (k === 0 || k === 2) [1, 2, 2.4].forEach((m, j) => tone('sine', mf(45) * m, t + 0.1, 3.2 / (1 + j * 0.5), 0.06 / (1 + j), out));
          leadNote(t + 0.5, [60, 57, 55, 52][k % 4], pr.dur * 0.8, out, 'flute', 0.048);
        }
      }
    } finally { A.ctx = sv.ctx; A.rev = sv.rev; A.sfx = sv.sfx; }
    return oc.startRendering().then((buf) => {
      let res = buf;
      if (loop) { const n = Math.floor(sr * L); const nb = A.ctx.createBuffer(2, n, sr); for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); const o = new Float32Array(n); o.set(d.subarray(0, n)); for (let k = n; k < d.length; k++) o[k - n] += d[k]; nb.copyToChannel(o, ch); } res = nb; }
      delete A._rendering[mood]; IDB.put(mood + ':' + AUDIO_VER, toI16(res)); return keep(mood, res);
    }).catch(() => { delete A._rendering[mood]; return null; });
  };
  // aquece em segundo plano (nunca compete com o duelo!)
  A._warmTok = 0;
  A.stopWarm = () => { A._warmTok++; A._warming = false; };
  A.warm = function (list) {
    if (!A.ctx || A._warming) return;
    // Em Android/mobile, só aquece 'menu' em segundo plano (arenas renderizam sob demanda na tela de loading do duelo e ficam em cache no IndexedDB)
    const mob = (G.isAndroid && G.isAndroid()) || (typeof innerWidth !== 'undefined' && innerWidth < 760);
    const filtered = mob ? list.filter((m) => m === 'menu') : list;
    const q = filtered.filter((m) => !A._loops[m]);
    if (!q.length) return;
    A._warming = true;
    const tok = ++A._warmTok;
    const next = () => {
      if (tok !== A._warmTok || !A.ctx || (G.App && G.App.cur === 'duel')) { A._warming = false; return; }
      const m = q.shift();
      if (!m) { A._warming = false; return; }
      A.renderMood(m).then(() => setTimeout(next, 1200));
    };
    setTimeout(next, 2800);
  };
  A.music = function (mood) {
    if (!A.ctx) return; if (A.mood === mood) return; A.mood = mood;
    const c = A.ctx; const fade = () => { const old = A._musSrc; A._musSrc = null; if (old) { try { old.g.gain.setTargetAtTime(0.0001, c.currentTime, 0.6); old.s.stop(c.currentTime + 3); } catch (e) { } } };
    if (!mood) { fade(); return; }
    if (mood === 'victory' || mood === 'defeat') fade();
    A.renderMood(mood).then((buf) => {
      if (!buf || A.mood !== mood) return; fade();
      const s = c.createBufferSource(); s.buffer = buf; s.loop = !(mood === 'victory' || mood === 'defeat');
      const gg = c.createGain(); gg.gain.value = 0.0001; s.connect(gg); gg.connect(A.mus); gg.gain.setTargetAtTime(1, c.currentTime, 1.2); s.start();
      A._musSrc = { s, g: gg };
    });
  };
  // pausa todo o áudio quando o app vai para o fundo (tela bloqueada): evita estalos e economiza bateria
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!A.ctx) return; try { if (document.hidden) A.ctx.suspend(); else A.ctx.resume(); } catch (e) { } });
})(typeof window !== 'undefined' ? window : globalThis);
