/**
 * ============================================================================
 * SECRET BIRTHDAY PROJECT — SCENE 3: A LETTER ARRIVES
 * PINWHEEL | "The Letter That Never Asked for a Reply"
 * ============================================================================
 * Direct cinematic continuation from Scene 2 (The Little Pinwheel):
 * 1. Background little blue pinwheel keeps turning gently -> wind particles ->
 *    soft pan to clearing -> distant glowing blue envelope appears ->
 *    curved wind-borne glide -> gentle landing near the pinwheel ->
 *    cerulean aura glow -> slow camera zoom -> calm settle ready for Scene 4.
 * 2. Interactive sealed blue envelope: hover/touch lift & seal shimmer;
 *    click/tap triggers light ripple, particle swirl & chime while keeping the
 *    letter strictly sealed (mystery preserved; no letter text written here).
 * 3. Reuses shared audio coordination (onAudioWillStart, shouldStartMuted,
 *    inheritAudioEnabled), Author Workshop controls & schedule guardrails.
 * ============================================================================
 */

export const SCENE3_ID = 'scene_3_letter_arrives';
export const SCENE3_OPENING_TEXT = 'Carried softly by the midnight wind, something quiet has finally arrived.';

export function initLetterArrivesScene(options = {}) {
  const {
    onShowToast,
    isVerifiedAuthor = () => false,
    canSymaOpen = async () => false,
    onUpdateStatus = null,
    onAudioWillStart = null,
    shouldStartMuted = null,
    onContinueToScene4 = null,
    soundtrack = null,
    audioSrc = null // Future optional external track placeholder
  } = options;

  let isOpen = false;
  let isAuthorPreviewMode = false;
  let isAudioEnabled = true;
  let isTransitionShown = false;
  let isLetterOpened = false; // Always remains false in Scene 3

  // Audio state
  let audioCtx = null;
  let windNodes = null;
  let padNodes = null;
  let externalAudioEl = null;

  // Animation & particle loop state
  let sequenceTimers = [];
  let touchResetTimer = null;
  let frameId = null;
  let lastFrameTs = 0;
  let bgPinwheelAngle = 0;
  let swirlEnergy = 0;
  let interactionCount = 0;
  let isHoveringEnvelope = false;
  let windMotes = [];
  let skyStars = [];

  function getEl(id) {
    return typeof document !== 'undefined' ? document.getElementById(id) : null;
  }

  function clearSequenceTimers() {
    sequenceTimers.forEach(t => clearTimeout(t));
    sequenceTimers = [];
    if (touchResetTimer) {
      clearTimeout(touchResetTimer);
      touchResetTimer = null;
    }
  }

  // -------------------------------------------------------------------------
  // AUDIO ENGINE (Night Breeze + Envelope Arrival/Landing Chimes + Touch)
  // Shares the same safe coordination with Pinwheel BGM & website mute.
  // -------------------------------------------------------------------------
  function ensureAudioContext() {
    if (soundtrack && typeof soundtrack.getAudioContext === 'function') {
      const shared = soundtrack.getAudioContext();
      if (shared) return shared;
    }
    if (typeof window === 'undefined') return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    return audioCtx;
  }

  function playSoftWindGust(peakGain = 0.028, duration = 1.8) {
    if (!isAudioEnabled || !isOpen) return;
    try {
      const ctx = ensureAudioContext();
      if (!ctx || ctx.state === 'suspended') return;
      const sampleRate = ctx.sampleRate || 44100;
      const len = Math.floor(sampleRate * duration);
      const buffer = ctx.createBuffer(1, len, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.36;
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(360, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(590, ctx.currentTime + duration * 0.45);
      filter.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + duration);
      filter.Q.setValueAtTime(2.0, ctx.currentTime);

      const gain = ctx.createGain();
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + duration * 0.3);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + duration + 0.05);
    } catch (_) {}
  }

  function playCrystalCue(notes = [523.25, 659.25, 987.77], peak = 0.032, decay = 2.0) {
    if (!isAudioEnabled || !isOpen) return;
    try {
      const ctx = ensureAudioContext();
      if (!ctx || ctx.state === 'suspended') return;
      const now = ctx.currentTime;
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const over = ctx.createOscillator();
        const overGain = ctx.createGain();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.11);
        over.type = 'triangle';
        over.frequency.setValueAtTime(freq * 2, now + idx * 0.11);
        overGain.gain.setValueAtTime(0.12, now + idx * 0.11);

        gain.gain.setValueAtTime(0.0001, now + idx * 0.11);
        gain.gain.exponentialRampToValueAtTime(peak, now + idx * 0.11 + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + decay);

        osc.connect(gain);
        over.connect(overGain);
        overGain.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + idx * 0.11);
        over.start(now + idx * 0.11);
        osc.stop(now + idx * 0.11 + decay + 0.1);
        over.stop(now + idx * 0.11 + decay + 0.1);
      });
    } catch (_) {}
  }

  function startAmbienceAudio() {
    if (soundtrack) {
      soundtrack.enterScene(SCENE3_ID);
      return;
    }
    stopAmbienceAudio();
    if (!isAudioEnabled || !isOpen) return;
    if (typeof onAudioWillStart === 'function') {
      try { onAudioWillStart(); } catch (_) {}
    }

    if (audioSrc && typeof Audio !== 'undefined') {
      try {
        externalAudioEl = new Audio(audioSrc);
        externalAudioEl.loop = true;
        externalAudioEl.volume = 0.34;
        externalAudioEl.play().catch(() => {});
      } catch (_) {}
    }

    try {
      const ctx = ensureAudioContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const now = ctx.currentTime;

      // Warm twilight pad (E3 + B3)
      const pad1 = ctx.createOscillator();
      const pad2 = ctx.createOscillator();
      const padFilter = ctx.createBiquadFilter();
      const padGain = ctx.createGain();

      pad1.type = 'sine';
      pad1.frequency.setValueAtTime(164.81, now);
      pad2.type = 'sine';
      pad2.frequency.setValueAtTime(246.94, now);

      padFilter.type = 'lowpass';
      padFilter.frequency.setValueAtTime(310, now);

      padGain.gain.setValueAtTime(0.0001, now);
      padGain.gain.linearRampToValueAtTime(0.017, now + 2.2);

      pad1.connect(padFilter);
      pad2.connect(padFilter);
      padFilter.connect(padGain);
      padGain.connect(ctx.destination);

      pad1.start(now);
      pad2.start(now);
      padNodes = { pad1, pad2, padGain };

      // Soft night breeze noise loop
      const sampleRate = ctx.sampleRate || 44100;
      const len = sampleRate * 3;
      const buf = ctx.createBuffer(1, len, sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * 0.25;
      }

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = buf;
      noiseSrc.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.setValueAtTime(390, now);
      windFilter.Q.setValueAtTime(1.8, now);

      const windGain = ctx.createGain();
      windGain.gain.setValueAtTime(0.01, now);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.14, now);
      lfoGain.gain.setValueAtTime(0.004, now);

      lfo.connect(lfoGain);
      lfoGain.connect(windGain.gain);
      noiseSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(ctx.destination);

      noiseSrc.start(now);
      lfo.start(now);
      windNodes = { noiseSrc, lfo, windGain };
    } catch (_) {}
  }

  function stopAmbienceAudio() {
    if (soundtrack) return;
    if (padNodes) {
      try {
        padNodes.pad1.stop();
        padNodes.pad2.stop();
      } catch (_) {}
      padNodes = null;
    }
    if (windNodes) {
      try {
        windNodes.noiseSrc.stop();
        windNodes.lfo.stop();
      } catch (_) {}
      windNodes = null;
    }
    if (externalAudioEl) {
      try {
        externalAudioEl.pause();
        externalAudioEl.currentTime = 0;
      } catch (_) {}
      externalAudioEl = null;
    }
  }

  function updateAudioUi() {
    const btn = getEl('btn-scene3-audio');
    if (btn) {
      btn.textContent = isAudioEnabled ? '🔊 Suara Malam Aktif' : '🔇 Suara Dimatikan';
      btn.setAttribute('aria-pressed', isAudioEnabled ? 'true' : 'false');
    }
  }

  function syncAudioUi() {
    if (soundtrack) {
      isAudioEnabled = !soundtrack.isMuted();
    }
    updateAudioUi();
  }

  function toggleAudio() {
    if (soundtrack) {
      isAudioEnabled = !soundtrack.toggleMute();
      updateAudioUi();
      return isAudioEnabled;
    }
    isAudioEnabled = !isAudioEnabled;
    updateAudioUi();
    if (isAudioEnabled) {
      const ctx = ensureAudioContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().then(() => startAmbienceAudio()).catch(() => {});
      } else {
        startAmbienceAudio();
      }
    } else {
      stopAmbienceAudio();
    }
    return isAudioEnabled;
  }

  // -------------------------------------------------------------------------
  // CANVAS WIND PARTICLES, SKY STARS & BACKGROUND PINWHEEL SPIN
  // -------------------------------------------------------------------------
  function getEnvelopeCenterRatio() {
    const stage = getEl('birthday-scene3-overlay');
    const env = getEl('scene3-envelope-actor');
    if (stage && env && typeof env.getBoundingClientRect === 'function') {
      const sr = stage.getBoundingClientRect();
      const er = env.getBoundingClientRect();
      if (sr.width > 0 && sr.height > 0 && er.width > 0) {
        return {
          cx: (er.left + er.width / 2 - sr.left),
          cy: (er.top + er.height / 2 - sr.top)
        };
      }
    }
    const w = typeof window !== 'undefined' ? (window.innerWidth || 1280) : 1280;
    const h = typeof window !== 'undefined' ? (window.innerHeight || 720) : 720;
    return { cx: w * 0.52, cy: h * 0.62 };
  }

  function startAnimationLoop() {
    stopAnimationLoop();
    const canvas = getEl('scene3-particles-canvas');
    const ctx = canvas && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;

    function resize() {
      if (!canvas) return;
      canvas.width = window.innerWidth || 1280;
      canvas.height = window.innerHeight || 720;
    }
    resize();

    const w0 = canvas ? canvas.width : 1280;
    const h0 = canvas ? canvas.height : 720;

    skyStars = Array.from({ length: 42 }, () => ({
      x: Math.random() * w0,
      y: Math.random() * h0 * 0.62,
      r: 0.6 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      twinkle: 0.013 + Math.random() * 0.02,
      alpha: 0.25 + Math.random() * 0.55
    }));

    windMotes = Array.from({ length: 34 }, (_, idx) => ({
      x: Math.random() * w0,
      y: h0 * 0.15 + Math.random() * h0 * 0.72,
      vx: -38 - Math.random() * 28,
      vy: 6 + Math.random() * 12,
      r: 1.3 + Math.random() * 2.1,
      phase: Math.random() * Math.PI * 2,
      pulse: 0.028 + Math.random() * 0.03,
      orbitAngle: (idx / 34) * Math.PI * 2,
      orbitRadius: 42 + Math.random() * 140,
      warmTone: idx % 5 === 0
    }));

    lastFrameTs = typeof performance !== 'undefined' ? performance.now() : Date.now();

    function tick(nowTs) {
      if (!isOpen) return;
      const now = Number.isFinite(nowTs) ? nowTs : Date.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTs) / 1000));
      lastFrameTs = now;

      // Keep background little pinwheel turning calmly
      bgPinwheelAngle = (bgPinwheelAngle + 24 * dt) % 360;
      const bgRotor = getEl('scene3-bg-pinwheel-rotor');
      if (bgRotor) {
        bgRotor.style.transform = `rotate(${bgPinwheelAngle.toFixed(2)}deg)`;
      }

      swirlEnergy *= Math.pow(0.42, dt);
      if (swirlEnergy < 0.01) swirlEnergy = 0;

      if (ctx && canvas) {
        if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
          resize();
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const ov = getEl('birthday-scene3-overlay');
        const showGarden = ov?.classList.contains('phase-garden');
        const showBreeze = ov?.classList.contains('phase-breeze');
        const envelopeGlow = ov?.classList.contains('phase-envelope-glow');

        if (showGarden) {
          skyStars.forEach(st => {
            st.phase += st.twinkle;
            const a = Math.max(0.08, st.alpha * (0.55 + 0.45 * Math.sin(st.phase)));
            ctx.beginPath();
            ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(219, 234, 254, ${a.toFixed(3)})`;
            ctx.fill();
          });
        }

        if (showBreeze) {
          const { cx, cy } = getEnvelopeCenterRatio();
          windMotes.forEach((m, idx) => {
            m.phase += m.pulse + swirlEnergy * 0.04;
            let px;
            let py;
            if (envelopeGlow && idx % 2 === 0) {
              // Half the motes gather delicately around the landed envelope
              m.orbitAngle += (0.28 + swirlEnergy * 1.4) * dt;
              const rad = m.orbitRadius * (1 - swirlEnergy * 0.18);
              px = cx + Math.cos(m.orbitAngle) * rad;
              py = cy + Math.sin(m.orbitAngle * 1.3) * (rad * 0.48);
            } else {
              // Flowing wind stream particles
              m.x += m.vx * (1 + swirlEnergy * 0.4) * dt;
              m.y += (m.vy + Math.sin(m.phase) * 14) * dt;
              if (m.x < -20) m.x = canvas.width + 20;
              if (m.y > canvas.height + 20) m.y = canvas.height * 0.18;
              px = m.x;
              py = m.y;
            }

            const alpha = Math.min(0.95, 0.34 + 0.42 * Math.sin(m.phase) + swirlEnergy * 0.25);
            const haloR = m.r * (3.5 + swirlEnergy * 1.6);
            const grad = ctx.createRadialGradient(px, py, 0, px, py, haloR);
            if (m.warmTone) {
              grad.addColorStop(0, `rgba(253, 230, 138, ${alpha.toFixed(3)})`);
              grad.addColorStop(0.45, `rgba(147, 197, 253, ${(alpha * 0.4).toFixed(3)})`);
            } else {
              grad.addColorStop(0, `rgba(186, 230, 253, ${alpha.toFixed(3)})`);
              grad.addColorStop(0.45, `rgba(96, 165, 250, ${(alpha * 0.38).toFixed(3)})`);
            }
            grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.beginPath();
            ctx.arc(px, py, haloR, 0, Math.PI * 2);
            ctx.fillStyle = grad;
            ctx.fill();
          });
        }
      }

      frameId = requestAnimationFrame(tick);
    }

    if (typeof requestAnimationFrame === 'function') {
      frameId = requestAnimationFrame(tick);
    }
  }

  function stopAnimationLoop() {
    if (frameId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(frameId);
    }
    frameId = null;
  }

  // -------------------------------------------------------------------------
  // 9-STEP ARRIVAL SEQUENCE & REPLAY
  // -------------------------------------------------------------------------
  function resetStageClasses() {
    const overlay = getEl('birthday-scene3-overlay');
    if (overlay) {
      overlay.classList.remove(
        'phase-garden', 'phase-breeze', 'phase-pan',
        'phase-envelope-far', 'phase-envelope-drift', 'phase-envelope-land',
        'phase-envelope-glow', 'phase-zoom', 'phase-text', 'phase-ready'
      );
    }
    const env = getEl('scene3-envelope-actor');
    if (env) {
      env.classList.remove('is-hovered', 'is-touched');
    }
    const curtain = getEl('scene3-transition-curtain');
    if (curtain) {
      curtain.classList.remove('active');
      curtain.setAttribute('aria-hidden', 'true');
    }
    isTransitionShown = false;
    isLetterOpened = false;
    swirlEnergy = 0;
  }

  function playSequence() {
    clearSequenceTimers();
    resetStageClasses();
    const overlay = getEl('birthday-scene3-overlay');
    if (!overlay) return;

    const textEl = getEl('scene3-opening-line');
    if (textEl) textEl.textContent = SCENE3_OPENING_TEXT;

    const timeline = [
      { delay: 220, cls: 'phase-garden' },
      { delay: 950, cls: 'phase-breeze', onEnter: () => playSoftWindGust(0.024, 1.8) },
      { delay: 1500, cls: 'phase-pan' },
      {
        delay: 2250,
        cls: 'phase-envelope-far',
        onEnter: () => playCrystalCue([587.33, 739.99], 0.024, 1.8)
      },
      { delay: 3000, cls: 'phase-envelope-drift', onEnter: () => playSoftWindGust(0.022, 1.5) },
      {
        delay: 4550,
        cls: 'phase-envelope-land',
        onEnter: () => playCrystalCue([493.88, 659.25, 783.99], 0.03, 2.2)
      },
      { delay: 5200, cls: 'phase-envelope-glow' },
      { delay: 5500, cls: 'phase-zoom' },
      { delay: 6250, cls: 'phase-text' },
      { delay: 7250, cls: 'phase-ready' }
    ];

    timeline.forEach(({ delay, cls, onEnter }) => {
      const t = setTimeout(() => {
        if (!isOpen) return;
        overlay.classList.add(cls);
        if (typeof onEnter === 'function') onEnter();
      }, delay);
      sequenceTimers.push(t);
    });

    if (isAudioEnabled) {
      startAmbienceAudio();
    }
  }

  function replay() {
    if (!isOpen) return false;
    playSequence();
    if (onShowToast) onShowToast('↻ Memutar ulang Scene 3: A Letter Arrives...');
    return true;
  }

  // -------------------------------------------------------------------------
  // SEALED BLUE ENVELOPE INTERACTION (Never Opens Letter in Scene 3)
  // -------------------------------------------------------------------------
  function setEnvelopeHover(hovering) {
    isHoveringEnvelope = Boolean(hovering);
    const env = getEl('scene3-envelope-actor');
    if (env) {
      env.classList.toggle('is-hovered', isHoveringEnvelope);
    }
  }

  function interactWithEnvelope() {
    if (!isOpen) return false;
    interactionCount += 1;
    swirlEnergy = 1;
    isLetterOpened = false; // Letter stays sealed until Scene 4

    const env = getEl('scene3-envelope-actor');
    if (env) {
      env.classList.remove('is-touched');
      void env.offsetWidth;
      env.classList.add('is-touched');
      if (touchResetTimer) clearTimeout(touchResetTimer);
      touchResetTimer = setTimeout(() => {
        env.classList.remove('is-touched');
      }, 1500);
    }

    playSoftWindGust(0.02, 1.1);
    playCrystalCue([659.25, 880.0, 1174.66], 0.032, 1.7);
    return true;
  }

  // -------------------------------------------------------------------------
  // TRANSITION TO SCENE 4 (Seamless Curtain Handoff to Scene 4: The Letter Opens)
  // -------------------------------------------------------------------------
  function triggerTransitionToScene4() {
    if (!isOpen) return false;
    const curtain = getEl('scene3-transition-curtain');
    if (!curtain) return false;
    isTransitionShown = true;
    curtain.classList.add('active');
    curtain.setAttribute('aria-hidden', 'false');
    playCrystalCue([523.25, 659.25, 783.99], 0.03, 1.9);
    if (typeof onContinueToScene4 === 'function') {
      const t = setTimeout(() => {
        if (!isOpen || !isTransitionShown) return;
        onContinueToScene4({
          authorMode: isAuthorPreviewMode,
          audioEnabled: isAudioEnabled
        });
      }, 1150);
      sequenceTimers.push(t);
    }
    return true;
  }

  function updateAuthorBar(currentStatus = 'Not Started') {
    const bar = getEl('scene3-author-bar');
    const select = getEl('scene3-author-status-select');
    const showAuthor = isAuthorPreviewMode && isVerifiedAuthor();

    if (bar) {
      bar.style.display = showAuthor ? 'flex' : 'none';
      bar.setAttribute('aria-hidden', showAuthor ? 'false' : 'true');
    }
    if (select && showAuthor) {
      select.value = currentStatus;
    }
  }

  async function open({
    authorMode = false,
    currentStatus = 'Not Started',
    inheritAudioEnabled = null
  } = {}) {
    if (authorMode) {
      if (!isVerifiedAuthor()) {
        if (onShowToast) onShowToast('🔒 Preview Author hanya untuk The Author (Lele).');
        return false;
      }
      isAuthorPreviewMode = true;
    } else {
      isAuthorPreviewMode = false;
      const allowed = isVerifiedAuthor() || await canSymaOpen();
      if (!allowed) {
        if (onShowToast) onShowToast('🔵 Bingkisan ini masih dalam persiapan hingga 20 Januari 2027 pukul 00.00 WIB.');
        return false;
      }
    }

    if (soundtrack) {
      soundtrack.enterScene(SCENE3_ID);
      isAudioEnabled = !soundtrack.isMuted();
    } else if (typeof inheritAudioEnabled === 'boolean') {
      isAudioEnabled = inheritAudioEnabled;
    } else {
      let startMuted = false;
      if (typeof shouldStartMuted === 'function') {
        try { startMuted = Boolean(shouldStartMuted()); } catch (_) {}
      } else if (typeof localStorage !== 'undefined') {
        try { startMuted = localStorage.getItem('olu_audio_muted') === 'true'; } catch (_) {}
      }
      isAudioEnabled = !startMuted;
    }

    const overlay = getEl('birthday-scene3-overlay');
    if (overlay) {
      overlay.classList.add('active');
      overlay.setAttribute('aria-hidden', 'false');
    }

    isOpen = true;
    updateAudioUi();
    updateAuthorBar(currentStatus);
    startAnimationLoop();
    playSequence();
    return true;
  }

  function close() {
    isOpen = false;
    clearSequenceTimers();
    stopAnimationLoop();
    stopAmbienceAudio();
    if (soundtrack) {
      soundtrack.exitScene(SCENE3_ID);
    }
    resetStageClasses();
    const overlay = getEl('birthday-scene3-overlay');
    if (overlay) {
      overlay.classList.remove('active');
      overlay.setAttribute('aria-hidden', 'true');
    }
  }

  function bindEvents() {
    getEl('btn-scene3-close')?.addEventListener('click', close);
    getEl('btn-scene3-audio')?.addEventListener('click', toggleAudio);
    getEl('btn-scene3-continue')?.addEventListener('click', triggerTransitionToScene4);
    getEl('btn-scene3-replay-author')?.addEventListener('click', replay);
    getEl('btn-scene3-test-envelope-author')?.addEventListener('click', interactWithEnvelope);
    getEl('btn-scene3-test-transition-author')?.addEventListener('click', triggerTransitionToScene4);
    getEl('btn-scene3-close-author')?.addEventListener('click', close);
    getEl('btn-scene3-curtain-replay')?.addEventListener('click', replay);
    getEl('btn-scene3-curtain-back')?.addEventListener('click', close);

    getEl('scene3-author-status-select')?.addEventListener('change', (e) => {
      if (!isVerifiedAuthor()) return;
      const nextStatus = e.target.value;
      if (typeof onUpdateStatus === 'function') {
        onUpdateStatus(SCENE3_ID, 'status', nextStatus);
      }
    });

    const env = getEl('scene3-envelope-actor');
    if (env) {
      env.addEventListener('pointerenter', () => setEnvelopeHover(true));
      env.addEventListener('pointerleave', () => setEnvelopeHover(false));
      env.addEventListener('click', () => interactWithEnvelope());
      env.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          interactWithEnvelope();
        }
      });
    }

    const stage = getEl('birthday-scene3-overlay');
    if (stage) {
      stage.addEventListener('pointermove', (e) => {
        if (!isOpen) return;
        const w = window.innerWidth || 1440;
        const h = window.innerHeight || 900;
        const dx = ((e.clientX / w) - 0.5) * 12;
        const dy = ((e.clientY / h) - 0.5) * 8;
        const cam = getEl('scene3-camera-layer');
        if (cam) {
          cam.style.setProperty('--s3-px', `${dx.toFixed(1)}px`);
          cam.style.setProperty('--s3-py', `${dy.toFixed(1)}px`);
        }
      });

      stage.addEventListener('pointerdown', () => {
        if (isOpen && isAudioEnabled && audioCtx && audioCtx.state === 'suspended') {
          audioCtx.resume().then(() => {
            if (!windNodes && !padNodes) startAmbienceAudio();
          }).catch(() => {});
        }
      });
    }

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isOpen) {
          close();
        }
      });
    }
  }

  bindEvents();

  return {
    open,
    close,
    replay,
    toggleAudio,
    syncAudioUi,
    interactWithEnvelope,
    setEnvelopeHover,
    triggerTransitionToScene4,
    isOpen: () => isOpen,
    isTransitionShown: () => isTransitionShown,
    isAudioEnabled: () => isAudioEnabled,
    isLetterOpened: () => isLetterOpened,
    getInteractionCount: () => interactionCount
  };
}
