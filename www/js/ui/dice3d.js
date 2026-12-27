/* Almas de Orvalon — Dado 3D temático (D6) com suporte a chacoalhar no celular */
(function (root) {
  const G = root.G;
  const el = G.el;

  // Coordenadas dos pontos (pips) em grade 3x3 por face
  const PIPS = {
    1: [[1, 1]],
    2: [[0, 0], [2, 2]],
    3: [[0, 0], [1, 1], [2, 2]],
    4: [[0, 0], [0, 2], [2, 0], [2, 2]],
    5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]],
    6: [[0, 0], [0, 2], [1, 0], [1, 2], [2, 0], [2, 2]]
  };

  // Rotação final para deixar a face N voltada para o jogador
  const FACE_ROT = {
    1: [0, 0],
    2: [0, -90],
    3: [-90, 0],
    4: [90, 0],
    5: [0, 90],
    6: [0, 180]
  };

  const THEMES = {
    heal: { c1: '#3be08a', c2: '#ffd97d', bg: '#0c241b', edge: '#8ce3b5', sym: '✚' },
    smite: { c1: '#56c8ff', c2: '#ffe173', bg: '#0f1d33', edge: '#9bdcff', sym: '⚡' },
    banish: { c1: '#b85eff', c2: '#ff6ba8', bg: '#1d0d2e', edge: '#d5a3ff', sym: '◈' },
    default: { c1: '#e8c25a', c2: '#fff0b3', bg: '#1a1224', edge: '#d4b26a', sym: '✦' }
  };

  function makeFace(num) {
    const f = el('div.d6-face.d6-f' + num);
    const grid = el('div.d6-pips');
    const coords = PIPS[num] || [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const has = coords.some(([pr, pc]) => pr === r && pc === c);
        grid.appendChild(el(has ? 'span.d6-pip' : 'span.d6-sp'));
      }
    }
    f.appendChild(el('span.d6-num', String(num)));
    f.appendChild(grid);
    return f;
  }

  function isTouchDevice() {
    if (typeof window === 'undefined') return false;
    return ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.matchMedia && window.matchMedia('(pointer:coarse)').matches);
  }

  G.ui = G.ui || {};
  G.ui.rollDice3D = function (opts) {
    opts = opts || {};
    const value = Math.min(6, Math.max(1, parseInt(opts.value, 10) || 1));
    const th = THEMES[opts.theme] || THEMES.default;
    const interactive = !!opts.interactive;
    const t = G.t;
    const touch = isTouchDevice();

    return new Promise((resolve) => {
      const cube = el('div.d6-cube', [1, 2, 3, 4, 5, 6].map(makeFace));
      const holder = el('div.d6-holder', cube);
      const shadow = el('div.d6-shadow');
      const stage = el('div.d6-stage', shadow, holder);
      const ttl = el('div.d6-title', el('span.d6-sym', th.sym), ' ', opts.title || 'D6');
      const hint = el('div.d6-hint', interactive ? t(touch ? 'dice.shakeHint' : 'dice.clickHint') : t('dice.rolling'));
      const resBadge = el('div.d6-result', '');
      const rollBtn = interactive ? el('button.btn.gilded.d6-btn', { type: 'button' }, t('dice.rollBtn')) : null;
      const veil = el('div.d6-overlay.d6-t-' + (opts.theme || 'default'),
        { style: { '--dc1': th.c1, '--dc2': th.c2, '--dbg': th.bg, '--dedge': th.edge } },
        ttl, stage, hint, resBadge, rollBtn);
      document.body.appendChild(veil);

      let started = false;
      let done = false;
      let idleRaf = 0;
      let shakeHits = 0;
      let lastMotion = null;
      let startDrag = null;
      const startTs = performance.now();

      // Animação suave flutuando enquanto aguarda ação do jogador
      const idleLoop = () => {
        if (started || done) return;
        const e = (performance.now() - startTs) / 1000;
        cube.style.transform = `rotateX(${(-22 + Math.sin(e * 1.4) * 18).toFixed(2)}deg) rotateY(${(e * 38).toFixed(2)}deg) rotateZ(${(Math.sin(e * 0.9) * 10).toFixed(2)}deg)`;
        idleRaf = requestAnimationFrame(idleLoop);
      };
      if (interactive) idleRaf = requestAnimationFrame(idleLoop);

      const cleanup = () => {
        done = true;
        if (idleRaf) cancelAnimationFrame(idleRaf);
        window.removeEventListener('devicemotion', onMotion);
        window.removeEventListener('keydown', onKey);
        stage.removeEventListener('pointerdown', onDown);
        stage.removeEventListener('pointerup', onUp);
        if (rollBtn) rollBtn.removeEventListener('click', onBtn);
      };

      const doRoll = () => {
        if (started || done) return;
        started = true;
        if (idleRaf) cancelAnimationFrame(idleRaf);
        window.removeEventListener('devicemotion', onMotion);
        window.removeEventListener('keydown', onKey);
        if (rollBtn) rollBtn.style.display = 'none';
        hint.textContent = t('dice.rolling');
        try { if (navigator.vibrate) navigator.vibrate(40); } catch (e) { }
        if (G.audio) { G.audio.play('whoosh'); setTimeout(() => G.audio && G.audio.play('card'), 220); setTimeout(() => G.audio && G.audio.play('card'), 480); }

        const [tx, ty] = FACE_ROT[value];
        const spinsX = (3 + Math.floor(Math.random() * 2)) * 360;
        const spinsY = (3 + Math.floor(Math.random() * 2)) * 360;
        const finalX = spinsX + tx;
        const finalY = spinsY + ty;
        const D = 1220;

        cube.animate([
          { transform: cube.style.transform || 'rotateX(-20deg) rotateY(20deg) rotateZ(0deg)' },
          { transform: `rotateX(${finalX * 0.55}deg) rotateY(${finalY * 0.6}deg) rotateZ(190deg)`, offset: 0.45 },
          { transform: `rotateX(${finalX}deg) rotateY(${finalY}deg) rotateZ(360deg)` }
        ], { duration: D, easing: 'cubic-bezier(.15,.72,.22,1)', fill: 'forwards' });

        holder.animate([
          { transform: 'translateY(34px) scale(.86)' },
          { transform: 'translateY(-130px) scale(1.18)', offset: 0.36 },
          { transform: 'translateY(4px) scale(1.0)', offset: 0.72 },
          { transform: 'translateY(-22px) scale(1.05)', offset: 0.84 },
          { transform: 'translateY(0) scale(1.08)' }
        ], { duration: D, easing: 'ease-in-out', fill: 'forwards' });

        shadow.animate([
          { transform: 'scale(.9)', opacity: 0.65 },
          { transform: 'scale(.35)', opacity: 0.18, offset: 0.36 },
          { transform: 'scale(1.05)', opacity: 0.85, offset: 0.72 },
          { transform: 'scale(.8)', opacity: 0.55, offset: 0.84 },
          { transform: 'scale(1.0)', opacity: 0.8 }
        ], { duration: D, fill: 'forwards' });

        setTimeout(() => {
          const r = holder.getBoundingClientRect();
          const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          if (G.audio) G.audio.play('hit');
          if (G.fx) {
            G.fx.ring(cx, cy, [th.c1, th.c2]);
            G.fx.sparks(cx, cy, [th.c1, th.c2, '#ffffff']);
          }
          try { if (navigator.vibrate) navigator.vibrate([25, 30, 50]); } catch (e) { }
        }, Math.round(D * 0.72));

        setTimeout(() => {
          cube.style.transform = `rotateX(${tx}deg) rotateY(${ty}deg) rotateZ(0deg)`;
          cube.classList.add('landed');
          resBadge.textContent = String(value);
          resBadge.classList.add('on');
          hint.textContent = t('dice.rolled', { v: value });
          if (G.audio) G.audio.play('rare');
          setTimeout(() => {
            veil.classList.add('out');
            setTimeout(() => {
              cleanup();
              veil.remove();
              resolve(value);
            }, 260);
          }, 920);
        }, D + 40);
      };

      const onMotion = (e) => {
        if (started || done) return;
        const a = e.accelerationIncludingGravity || e.acceleration;
        if (!a) return;
        const x = a.x || 0, y = a.y || 0, z = a.z || 0;
        if (lastMotion) {
          const delta = Math.abs(x - lastMotion.x) + Math.abs(y - lastMotion.y) + Math.abs(z - lastMotion.z);
          if (delta > 22) { doRoll(); return; }
          if (delta > 14) {
            shakeHits++;
            if (shakeHits >= 2) { doRoll(); return; }
          } else if (shakeHits > 0) {
            shakeHits--;
          }
        }
        lastMotion = { x, y, z };
      };

      const onKey = (e) => {
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); doRoll(); }
      };
      const onDown = (e) => { startDrag = [e.clientX, e.clientY]; };
      const onUp = () => {
        if (!started && interactive) {
          // iOS 13+ permission check inside user gesture
          if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
            DeviceMotionEvent.requestPermission().then((st) => {
              if (st === 'granted') window.addEventListener('devicemotion', onMotion, { passive: true });
            }).catch(() => { });
          }
          doRoll();
        }
        startDrag = null;
      };
      const onBtn = () => {
        if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
          DeviceMotionEvent.requestPermission().then((st) => {
            if (st === 'granted') window.addEventListener('devicemotion', onMotion, { passive: true });
          }).catch(() => { });
        }
        doRoll();
      };

      if (interactive) {
        if (typeof window !== 'undefined' && 'DeviceMotionEvent' in window && typeof DeviceMotionEvent.requestPermission !== 'function') {
          window.addEventListener('devicemotion', onMotion, { passive: true });
        }
        window.addEventListener('keydown', onKey);
        stage.addEventListener('pointerdown', onDown);
        stage.addEventListener('pointerup', onUp);
        if (rollBtn) rollBtn.addEventListener('click', onBtn);
      } else {
        setTimeout(doRoll, 320);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
