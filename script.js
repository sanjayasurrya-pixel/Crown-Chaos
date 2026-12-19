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
  tadaSfx.volume = 0.9;
  tadaSfx.load();

  function primeSfx(audio) {
    try {
      const prevVol = audio.volume;
      audio.volume = 0;
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => { audio.pause(); audio.currentTime = 0; audio.volume = prevVol; }).catch(() => { audio.volume = prevVol; });
      } else {
        audio.pause(); audio.currentTime = 0; audio.volume = prevVol;
      }
    } catch {}
  }

  function playSfx(audio, { volume = 1 } = {}) {
    try {
      audio.volume = volume;
      audio.currentTime = 0;
      const p = audio.play();
      if (p && typeof p.catch === 'function') p.catch(() => { playWinChime(); });
    } catch { playWinChime(); }
  }

  let audioCtx = null;
  let noiseBuffer = null;
  function ensureAudio() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    if (!noiseBuffer) {
      const len = Math.floor(audioCtx.sampleRate * 0.05);
      noiseBuffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    return audioCtx;
  }
  function unlockAudio() { ensureAudio(); }
  document.addEventListener('pointerdown', unlockAudio, { passive: true });
  document.addEventListener('touchstart', unlockAudio, { passive: true });
  document.addEventListener('keydown', unlockAudio);
  btn.addEventListener('pointerdown', unlockAudio, { passive: true });

  let lastTickTime = 0;
  function tick(intensity = 1) {
    const nowMs = performance.now();
    const minGap = 22 + (1 - intensity) * 140;
    if (nowMs - lastTickTime < minGap) return;
    lastTickTime = nowMs;

    const ctx = ensureAudio();
    if (!ctx) return;
    if (ctx.state === 'suspended') { ctx.resume().catch(() => {}); return; }
    const t = ctx.currentTime;
    const v = Math.max(0.12, Math.min(1, intensity));

    const click = ctx.createBufferSource();
    click.buffer = noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 800 + v * 2600;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1600 + v * 2600;
    bp.Q.value = 0.9;
    const ng = ctx.createGain();
    const nVol = 0.28 + v * 0.42;
    const nDur = 0.014 + (1 - v) * 0.012;
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.exponentialRampToValueAtTime(nVol, t + 0.001);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + nDur);
    click.connect(hp).connect(bp).connect(ng).connect(ctx.destination);
    click.start(t);
    click.stop(t + 0.045);

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(220 + v * 340, t);
    body.frequency.exponentialRampToValueAtTime(75 + (1 - v) * 25, t + 0.055);
    const bg = ctx.createGain();
    const bVol = 0.14 + v * 0.2;
    const bDur = 0.05 + (1 - v) * 0.035;
    bg.gain.setValueAtTime(0.0001, t);
    bg.gain.exponentialRampToValueAtTime(bVol, t + 0.002);
    bg.gain.exponentialRampToValueAtTime(0.0001, t + bDur);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1200 + v * 1800;
    body.connect(lp).connect(bg).connect(ctx.destination);
    body.start(t);
    body.stop(t + bDur + 0.01);

    const thock = ctx.createOscillator();
    thock.type = 'sine';
    thock.frequency.setValueAtTime(120 + v * 60, t);
    thock.frequency.exponentialRampToValueAtTime(55, t + 0.04);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.0001, t);
    tg.gain.exponentialRampToValueAtTime(0.08 + v * 0.1, t + 0.003);
    tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    thock.connect(tg).connect(ctx.destination);
    thock.start(t);
    thock.stop(t + 0.06);
  }

  function playWinChime() {
    const ctx = ensureAudio();
    if (!ctx) return;
    if (ctx.state === 'suspended') { ctx.resume().catch(() => {}); return; }
    const t = ctx.currentTime + 0.01;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, t + i * 0.08);
      g.gain.setValueAtTime(0.0001, t + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.16, t + i * 0.08 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.08 + 0.32);
      o.connect(g).connect(ctx.destination);
      o.start(t + i * 0.08);
      o.stop(t + i * 0.08 + 0.34);
    });
  }

  function segmentAt(rotation) {
    const pointerAngle = (360 - (rotation % 360)) % 360;
    return Math.floor(pointerAngle / SEG_ANGLE) + 1;
  }

  const lang = () => (localStorage.getItem('site-lang') === 'en' ? 'en' : 'id');
  let lastNumber = null;

  function setVerdictIdle() {
    verdict.textContent = lang() === 'en' ? 'Not spun yet' : 'Belum diputar';
    verdict.setAttribute('data-id', 'Belum diputar');
    verdict.setAttribute('data-en', 'Not spun yet');
  }
  function setVerdictSpinning() {
    verdict.textContent = lang() === 'en' ? 'Spinning\u2026' : 'Berputar\u2026';
  }
  function setVerdictNumber(n) {
    lastNumber = n;
    const id = `Angka ${n}`;
    const en = `Number ${n}`;
    verdict.textContent = lang() === 'en' ? en : id;
    verdict.setAttribute('data-id', id);
    verdict.setAttribute('data-en', en);
  }
  function setHintIdle() {
    const id = 'Tekan tombol untuk memulai';
    const en = 'Press the button to start';
    hint.textContent = lang() === 'en' ? en : id;
    hint.setAttribute('data-id', id);
    hint.setAttribute('data-en', en);
  }

  document.addEventListener('langchange', () => {
    if (spinning) {
      setVerdictSpinning();
      hint.textContent = '';
      return;
    }
    if (lastNumber != null) setVerdictNumber(lastNumber);
    else setVerdictIdle();
    if (hint.textContent !== '') setHintIdle();
  });

  const easeOutCubic = x => 1 - Math.pow(1 - x, 3);

  function spin() {
    if (spinning) return;
    spinning = true;
    btn.disabled = true;
    setVerdictSpinning();
    hint.textContent = '';
    ensureAudio();
    primeSfx(tadaSfx);
    tick(0.95);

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
        setVerdictNumber(segmentAt(current));
        hint.textContent = '';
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
