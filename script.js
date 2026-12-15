const SEGMENTS = 10;
  const SEG_ANGLE = 360 / SEGMENTS;
  const OUTER = ['#d8262c', '#8a4fc8', '#2e7fd8', '#2fae4e', '#f5c518',
                 '#f28c1e', '#d8262c', '#8a4fc8', '#2e7fd8', '#2fae4e'];

  const wheel = document.getElementById('wheel');
  const btn = document.getElementById('spinBtn');
  const verdict = document.getElementById('verdict');
  const hint = document.getElementById('hint');

  const stops = [];
  for (let i = 0; i < SEGMENTS; i++) {
    const a = i * SEG_ANGLE;
    const next = a + SEG_ANGLE;
    stops.push(`${OUTER[i]} ${a + 2.5}deg ${next - 2.5}deg`);
    stops.push(`var(--gold-dark) ${next - 2.5}deg ${next + 2.5}deg`);
  }
  wheel.style.background = `conic-gradient(${stops.join(', ')})`;

  const inner = ['var(--red) 0deg 36deg'];
  for (let i = 1; i < SEGMENTS; i++) {
    const c = i % 2 ? 'var(--black-seg)' : 'var(--red)';
    inner.push(`${c} ${i * SEG_ANGLE}deg ${(i + 1) * SEG_ANGLE}deg`);
  }
  document.getElementById('innerDisc').style.background = `conic-gradient(${inner.join(', ')})`;

  const numEls = [];
  for (let i = 0; i < SEGMENTS; i++) {
    const el = document.createElement('div');
    el.className = 'num';
    el.textContent = i + 1;
    wheel.appendChild(el);
    numEls.push(el);
  }
  function placeNumbers() {
    const radius = wheel.clientWidth * 0.42;
    if (!radius) return;
    numEls.forEach((el, i) => {
      el.style.transform =
        `translate(-50%, -50%) rotate(${i * SEG_ANGLE + SEG_ANGLE / 2}deg) translateY(${-radius}px)`;
    });
  }
  placeNumbers();
  addEventListener('resize', placeNumbers);
  if (window.ResizeObserver) new ResizeObserver(placeNumbers).observe(wheel);
  requestAnimationFrame(placeNumbers);
  window.addEventListener('load', placeNumbers);

  let current = 0;
  let spinning = false;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const tadaSfx = new Audio('audio/tada%20effect.mp3');
  tadaSfx.preload = 'auto';

  function playSfx(audio, { loop = false, volume = 1, restart = true } = {}) {
    try {
      audio.loop = loop;
      audio.volume = volume;
      if (restart) audio.currentTime = 0;
      const p = audio.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {}
  }

  function stopSfx(audio) {
    try {
      audio.pause();
      audio.currentTime = 0;
    } catch {}
  }

  let audioCtx = null;
  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  let lastTickTime = 0;
  function tick(intensity = 1) {
    const nowMs = performance.now();
    const minGap = 45 + (1 - intensity) * 120;
    if (nowMs - lastTickTime < minGap) return;
    lastTickTime = nowMs;

    const ctx = ensureAudio();
    if (!ctx) return;
    const t = ctx.currentTime;
    const dur = 0.028 + (1 - intensity) * 0.018;
    const vol = 0.025 + intensity * 0.055;

    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 700 + intensity * 1100;
    filter.Q.value = 5.5;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420 + intensity * 520, t);
    osc.frequency.exponentialRampToValueAtTime(160, t + dur);

    osc2.type = 'square';
    osc2.frequency.setValueAtTime(1400 + intensity * 700, t);
    osc2.frequency.exponentialRampToValueAtTime(260, t + dur * 0.55);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc2.start(t);
    osc.stop(t + dur + 0.02);
    osc2.stop(t + dur + 0.02);
  }

  function segmentAt(rotation) {
    const pointerAngle = (360 - (rotation % 360)) % 360;
    return Math.floor(pointerAngle / SEG_ANGLE) + 1;
  }

  const easeOutCubic = x => 1 - Math.pow(1 - x, 3);

  function spin() {
    if (spinning) return;
    spinning = true;
    btn.disabled = true;
    verdict.textContent = 'Berputar\u2026';
    hint.textContent = '';
    ensureAudio();
    stopSfx(tadaSfx);

    const target = current + 1440 + Math.random() * 360;
    const start = performance.now();
    const duration = reduceMotion ? 400 : 5200;
    let lastSegment = segmentAt(current);
    let lastRot = -1;
    let lastSegTime = start;

    function frame(now) {
      const p = Math.min((now - start) / duration, 1);
      const rot = current + (target - current) * easeOutCubic(p);
      if (rot !== lastRot) {
        wheel.style.transform = `rotate(${rot}deg)`;
        lastRot = rot;
      }

      const seg = segmentAt(rot);
      if (seg !== lastSegment) {
        const dt = Math.max(40, now - lastSegTime);
        const intensity = Math.max(0.25, Math.min(1, 1 - dt / 420));
        if (!reduceMotion) tick(intensity);
        lastSegment = seg;
        lastSegTime = now;
      }

      if (p < 1) {
        requestAnimationFrame(frame);
      } else {
        current = target % 360;
        wheel.style.transform = `rotate(${current}deg)`;
        verdict.textContent = `Angka ${segmentAt(current)}`;
        playSfx(tadaSfx, { loop: false, volume: 0.9, restart: true });
        spinning = false;
        btn.disabled = false;
      }
    }
    requestAnimationFrame(frame);
  }

  btn.addEventListener('click', spin);
  document.addEventListener('keydown', e => {
    if ((e.key === ' ' || e.key === 'Enter') && document.activeElement !== btn) spin();
  });
