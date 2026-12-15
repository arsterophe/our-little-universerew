/**
 * ============================================================================
 * SECRET BIRTHDAY PROJECT — SCENE 2: THE LITTLE PINWHEEL
 * PINWHEEL | "The Letter That Never Asked for a Reply"
 * ============================================================================
 * Direct cinematic continuation from Scene 1 (The Quiet Midnight):
 * 1. Midnight garden fade-in -> pinwheel silhouette -> moonlight beam ->
 *    night breeze grass/flowers -> slow pinwheel start -> firefly particles ->
 *    steady spin -> gentle camera push-in & parallax -> poetic opener ->
 *    calm steady ending with light gathering & Scene 3 transition CTA.
 * 2. Smooth angular-velocity pinwheel physics: gentle hover/touch glow,
 *    click/tap acceleration burst & subtle firefly swirl that eases back to
 *    calm natural speed (visual-only organic interaction).
 * 3. Procedural night-wind + pinwheel chimes + optional external audioSrc slot,
 *    respecting Pinwheel BGM pause & website mute settings cleanly.
 * 4. Full Author Workshop integration (preview, replay, pinwheel test, status
 *    update, Scene 3 transition test) while preserving Scene 1 & Scene 3-6.
 * ============================================================================
 */

export const SCENE2_ID = 'scene_2_little_pinwheel';
export const SCENE2_OPENING_TEXT = 'Even the smallest things can hold the most beautiful stories.';

export function initLittlePinwheelScene(options = {}) {
  const {
    onShowToast,
    isVerifiedAuthor = () => false,
    canSymaOpen = async () => false,
    onUpdateStatus = null,
    onAudioWillStart = null,
    shouldStartMuted = null,
    onContinueToScene3 = null,
    soundtrack = null,
    audioSrc = null // Future optional external track placeholder
  } = options;

  let isOpen = false;
  let isAuthorPreviewMode = false;
  let isAudioEnabled = true;
  let isTransitionShown = false;

  // Audio state
  let audioCtx = null;
  let windNodes = null;
  let padNodes = null;
  let externalAudioEl = null;

  // Animation & physics state
  let sequenceTimers = [];
  let frameId = null;
  let lastFrameTs = 0;
  let pinwheelAngle = 0;
  let targetBaseSpeed = 0; // deg/s: 0 -> 14 -> 28
  let currentSpeed = 0;
  let boostVelocity = 0;
  let isHoveringPinwheel = false;
  let hoverBlend = 0;
  let swirlEnergy = 0;
  let interactionCount = 0;
  let fireflies = [];
  let mistMotes = [];

  function getEl(id) {
    return typeof document !== 'undefined' ? document.getElementById(id) : null;
  }

  function clearSequenceTimers() {
    sequenceTimers.forEach(t => clearTimeout(t));
    sequenceTimers = [];
  }

  // -------------------------------------------------------------------------
  // AUDIO ENGINE (Soft Night Wind + Pinwheel Spin Cue + Gentle Magical Touch)
  // Autoplay-safe & compliant with Pinwheel BGM and site mute preferences.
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

  function playSoftWindWhoosh(peakGain = 0.032, duration = 1.6) {
    if (!isAudioEnabled || !isOpen) return;
    try {
      const ctx = ensureAudioContext();
      if (!ctx || ctx.state === 'suspended') return;
      const sampleRate = ctx.sampleRate || 44100;
      const len = Math.floor(sampleRate * duration);
      const buffer = ctx.createBuffer(1, len, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.4;
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(380, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(620, ctx.currentTime + duration * 0.4);
      filter.frequency.exponentialRampToValueAtTime(320, ctx.currentTime + duration);
      filter.Q.setValueAtTime(2.2, ctx.currentTime);

      const gain = ctx.createGain();
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + duration * 0.25);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + duration + 0.05);
    } catch (_) {}
  }

  function playMagicalChime(notes = [587.33, 739.99, 880.0], baseGain = 0.036) {
    if (!isAudioEnabled || !isOpen) return;
    try {
      const ctx = ensureAudioContext();
      if (!ctx || ctx.state === 'suspended') return;
      const now = ctx.currentTime;
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const over = ctx.createOscillator();
        const gain = ctx.createGain();
        const overGain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        over.type = 'triangle';
        over.frequency.setValueAtTime(freq * 2, now + idx * 0.09);
        overGain.gain.setValueAtTime(0.14, now + idx * 0.09);

        gain.gain.setValueAtTime(0.0001, now + idx * 0.09);
        gain.gain.exponentialRampToValueAtTime(baseGain, now + idx * 0.09 + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 1.8);

        osc.connect(gain);
        over.connect(overGain);
        overGain.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + idx * 0.09);
        over.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 1.9);
        over.stop(now + idx * 0.09 + 1.9);
      });
    } catch (_) {}
  }

  function startAmbienceAudio() {
    if (soundtrack) {
      soundtrack.enterScene(SCENE2_ID);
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

      // 1. Soft night garden pad (D3 + A3)
      const pad1 = ctx.createOscillator();
      const pad2 = ctx.createOscillator();
      const padFilter = ctx.createBiquadFilter();
      const padGain = ctx.createGain();

      pad1.type = 'sine';
      pad1.frequency.setValueAtTime(146.83, now);
      pad2.type = 'sine';
      pad2.frequency.setValueAtTime(220.0, now);

      padFilter.type = 'lowpass';
      padFilter.frequency.setValueAtTime(320, now);

      padGain.gain.setValueAtTime(0.0001, now);
      padGain.gain.linearRampToValueAtTime(0.018, now + 2.2);

      pad1.connect(padFilter);
      pad2.connect(padFilter);
      padFilter.connect(padGain);
      padGain.connect(ctx.destination);

      pad1.start(now);
      pad2.start(now);
      padNodes = { pad1, pad2, padGain };

      // 2. Continuous gentle night breeze filtered noise with slow LFO sway
      const sampleRate = ctx.sampleRate || 44100;
      const noiseLen = sampleRate * 3;
      const noiseBuf = ctx.createBuffer(1, noiseLen, sampleRate);
      const ch = noiseBuf.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) {
        ch[i] = (Math.random() * 2 - 1) * 0.28;
      }
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      noiseSrc.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.setValueAtTime(420, now);
      windFilter.Q.setValueAtTime(1.6, now);

      const windGain = ctx.createGain();
      windGain.gain.setValueAtTime(0.011, now);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.16, now);
      lfoGain.gain.setValueAtTime(0.005, now);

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
    const btn = getEl('btn-scene2-audio');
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
  // CANVAS FIREFLIES & PINWHEEL ORGANIC ROTATION LOOP
  // -------------------------------------------------------------------------
  function getPinwheelCenterRatio() {
    const stageEl = getEl('birthday-scene2-overlay');
    const actor = getEl('scene2-pinwheel-rotor');
    if (stageEl && actor && typeof actor.getBoundingClientRect === 'function') {
      const sr = stageEl.getBoundingClientRect();
      const ar = actor.getBoundingClientRect();
      if (sr.width > 0 && sr.height > 0 && ar.width > 0) {
        return {
          cx: (ar.left + ar.width / 2 - sr.left),
          cy: (ar.top + ar.height / 2 - sr.top)
        };
      }
    }
    const w = typeof window !== 'undefined' ? (window.innerWidth || 1280) : 1280;
    const h = typeof window !== 'undefined' ? (window.innerHeight || 720) : 720;
    return { cx: w * 0.5, cy: h * 0.54 };
  }

  function startAnimationLoop() {
    stopAnimationLoop();
    const canvas = getEl('scene2-particles-canvas');
    const ctx = canvas && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;

    function resize() {
      if (!canvas) return;
      canvas.width = window.innerWidth || 1280;
      canvas.height = window.innerHeight || 720;
    }
    resize();

    const w0 = canvas ? canvas.width : 1280;
    const h0 = canvas ? canvas.height : 720;

    fireflies = Array.from({ length: 34 }, (_, idx) => ({
      angle: (idx / 34) * Math.PI * 2 + Math.random() * 0.4,
      orbitRadius: 48 + Math.random() * 210,
      yOffset: -60 + Math.random() * 170,
      speed: (0.16 + Math.random() * 0.24) * (idx % 2 === 0 ? 1 : -1),
      r: 1.4 + Math.random() * 2.2,
      pulsePhase: Math.random() * Math.PI * 2,
      pulseSpeed: 0.025 + Math.random() * 0.03,
      warmTone: idx % 4 === 0 // subtle warm firefly highlight amid ice-blue particles
    }));

    mistMotes = Array.from({ length: 38 }, () => ({
      x: Math.random() * w0,
      y: Math.random() * h0 * 0.65,
      r: 0.6 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      twinkle: 0.014 + Math.random() * 0.02,
      alpha: 0.28 + Math.random() * 0.55
    }));

    lastFrameTs = typeof performance !== 'undefined' ? performance.now() : Date.now();

    function tick(nowTs) {
      if (!isOpen) return;
      const now = Number.isFinite(nowTs) ? nowTs : Date.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTs) / 1000));
      lastFrameTs = now;

      // 1. Update organic pinwheel rotation physics
      hoverBlend += ((isHoveringPinwheel ? 1 : 0) - hoverBlend) * Math.min(1, dt * 6);
      const desiredSpeed = targetBaseSpeed + (targetBaseSpeed > 0 ? hoverBlend * 10 : 0) + boostVelocity;
      currentSpeed += (desiredSpeed - currentSpeed) * Math.min(1, dt * 4.5);
      boostVelocity *= Math.pow(0.32, dt); // smooth exponential decay back to steady calm spin
      if (boostVelocity < 0.25) boostVelocity = 0;
      swirlEnergy *= Math.pow(0.4, dt);
      if (swirlEnergy < 0.01) swirlEnergy = 0;

      pinwheelAngle = (pinwheelAngle + currentSpeed * dt) % 360;
      const rotor = getEl('scene2-pinwheel-rotor');
      if (rotor) {
        rotor.style.transform = `rotate(${pinwheelAngle.toFixed(2)}deg)`;
      }

      // 2. Render sky micro-stars & fireflies around the pinwheel
      if (ctx && canvas) {
        if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
          resize();
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const ov = getEl('birthday-scene2-overlay');
        const showGarden = ov?.classList.contains('phase-garden');
        const showFireflies = ov?.classList.contains('phase-fireflies');
        const gatherMode = ov?.classList.contains('phase-ready');

        if (showGarden) {
          mistMotes.forEach(s => {
            s.phase += s.twinkle;
            const a = Math.max(0.08, s.alpha * (0.55 + 0.45 * Math.sin(s.phase)));
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(219, 234, 254, ${a.toFixed(3)})`;
            ctx.fill();
          });
        }

        if (showFireflies) {
          const { cx, cy } = getPinwheelCenterRatio();
          const gatherFactor = gatherMode ? 0.78 : 1;
          fireflies.forEach(f => {
            f.pulsePhase += f.pulseSpeed + swirlEnergy * 0.04;
            f.angle += f.speed * (1 + swirlEnergy * 2.1) * dt;
            const radius = f.orbitRadius * gatherFactor * (1 - swirlEnergy * 0.14);
            const px = cx + Math.cos(f.angle) * radius;
            const py = cy + f.yOffset * gatherFactor + Math.sin(f.angle * 1.4) * 24;
            const glowA = Math.min(0.95, (0.35 + 0.45 * Math.sin(f.pulsePhase)) + swirlEnergy * 0.25);
            const haloR = f.r * (3.6 + swirlEnergy * 1.8);

            const grad = ctx.createRadialGradient(px, py, 0, px, py, haloR);
            if (f.warmTone) {
              grad.addColorStop(0, `rgba(253, 230, 138, ${glowA.toFixed(3)})`);
              grad.addColorStop(0.45, `rgba(147, 197, 253, ${(glowA * 0.45).toFixed(3)})`);
            } else {
              grad.addColorStop(0, `rgba(186, 230, 253, ${glowA.toFixed(3)})`);
              grad.addColorStop(0.45, `rgba(96, 165, 250, ${(glowA * 0.4).toFixed(3)})`);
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
  // 10-STEP CINEMATIC SEQUENCE & REPLAY
  // -------------------------------------------------------------------------
  function resetStageClasses() {
    const overlay = getEl('birthday-scene2-overlay');
    if (overlay) {
      overlay.classList.remove(
        'phase-garden', 'phase-silhouette', 'phase-moonlight',
        'phase-wind', 'phase-pinwheel-start', 'phase-fireflies',
        'phase-pinwheel-steady', 'phase-camera-in', 'phase-text', 'phase-ready'
      );
    }
    const actor = getEl('scene2-pinwheel-actor');
    if (actor) {
      actor.classList.remove('is-spinning-boost', 'is-hovered');
    }
    const curtain = getEl('scene2-transition-curtain');
    if (curtain) {
      curtain.classList.remove('active');
      curtain.setAttribute('aria-hidden', 'true');
    }
    isTransitionShown = false;
    targetBaseSpeed = 0;
    currentSpeed = 0;
    boostVelocity = 0;
    swirlEnergy = 0;
  }

  function playSequence() {
    clearSequenceTimers();
    resetStageClasses();
    const overlay = getEl('birthday-scene2-overlay');
    if (!overlay) return;

    const textEl = getEl('scene2-opening-line');
    if (textEl) textEl.textContent = SCENE2_OPENING_TEXT;

    const timeline = [
      { delay: 250, cls: 'phase-garden' },
      { delay: 950, cls: 'phase-silhouette' },
      { delay: 1750, cls: 'phase-moonlight' },
      { delay: 2450, cls: 'phase-wind', onEnter: () => playSoftWindWhoosh(0.024, 1.8) },
      {
        delay: 3100,
        cls: 'phase-pinwheel-start',
        onEnter: () => {
          targetBaseSpeed = 14;
          playMagicalChime([440.0, 554.37], 0.025);
        }
      },
      { delay: 3900, cls: 'phase-fireflies' },
      { delay: 4700, cls: 'phase-pinwheel-steady', onEnter: () => { targetBaseSpeed = 28; } },
      { delay: 5000, cls: 'phase-camera-in' },
      { delay: 5900, cls: 'phase-text' },
      { delay: 7000, cls: 'phase-ready' }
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
    if (onShowToast) onShowToast('↻ Memutar ulang Scene 2: The Little Pinwheel...');
    return true;
  }

  // -------------------------------------------------------------------------
  // PINWHEEL INTERACTION (Hover/Touch Aura + Gentle Click Speed Boost)
  // -------------------------------------------------------------------------
  function setPinwheelHover(hovering) {
    isHoveringPinwheel = Boolean(hovering);
    const actor = getEl('scene2-pinwheel-actor');
    if (actor) {
      actor.classList.toggle('is-hovered', isHoveringPinwheel);
    }
  }

  function interactWithPinwheel() {
    if (!isOpen) return false;
    interactionCount += 1;
    // Ensure pinwheel gently spins even if interacted slightly before phase 5
    if (targetBaseSpeed < 20) targetBaseSpeed = 26;
    boostVelocity = Math.min(130, boostVelocity + 92);
    swirlEnergy = 1;

    const actor = getEl('scene2-pinwheel-actor');
    if (actor) {
      actor.classList.add('is-spinning-boost');
      setTimeout(() => {
        actor.classList.remove('is-spinning-boost');
      }, 2200);
    }

    playSoftWindWhoosh(0.036, 1.3);
    playMagicalChime([659.25, 880.0, 1046.5], 0.034);
    return true;
  }

  // -------------------------------------------------------------------------
  // TRANSITION TO SCENE 3 (Seamless Curtain Handoff to Scene 3: A Letter Arrives)
  // -------------------------------------------------------------------------
  function triggerTransitionToScene3() {
    if (!isOpen) return false;
    const curtain = getEl('scene2-transition-curtain');
    if (!curtain) return false;
    isTransitionShown = true;
    curtain.classList.add('active');
    curtain.setAttribute('aria-hidden', 'false');
    playMagicalChime([523.25, 659.25, 783.99], 0.032);
    if (typeof onContinueToScene3 === 'function') {
      const t = setTimeout(() => {
        if (!isOpen || !isTransitionShown) return;
        onContinueToScene3({
          authorMode: isAuthorPreviewMode,
          audioEnabled: isAudioEnabled
        });
      }, 1150);
      sequenceTimers.push(t);
    }
    return true;
  }

  function updateAuthorBar(currentStatus = 'Not Started') {
    const bar = getEl('scene2-author-bar');
    const select = getEl('scene2-author-status-select');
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
      soundtrack.enterScene(SCENE2_ID);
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

    const overlay = getEl('birthday-scene2-overlay');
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
      soundtrack.exitScene(SCENE2_ID);
    }
    resetStageClasses();
    const overlay = getEl('birthday-scene2-overlay');
    if (overlay) {
      overlay.classList.remove('active');
      overlay.setAttribute('aria-hidden', 'true');
    }
  }

  function bindEvents() {
    getEl('btn-scene2-close')?.addEventListener('click', close);
    getEl('btn-scene2-audio')?.addEventListener('click', toggleAudio);
    getEl('btn-scene2-continue')?.addEventListener('click', triggerTransitionToScene3);
    getEl('btn-scene2-replay-author')?.addEventListener('click', replay);
    getEl('btn-scene2-test-spin-author')?.addEventListener('click', interactWithPinwheel);
    getEl('btn-scene2-test-transition-author')?.addEventListener('click', triggerTransitionToScene3);
    getEl('btn-scene2-close-author')?.addEventListener('click', close);
    getEl('btn-scene2-curtain-replay')?.addEventListener('click', replay);
    getEl('btn-scene2-curtain-back')?.addEventListener('click', close);

    getEl('scene2-author-status-select')?.addEventListener('change', (e) => {
      if (!isVerifiedAuthor()) return;
      const nextStatus = e.target.value;
      if (typeof onUpdateStatus === 'function') {
        onUpdateStatus(SCENE2_ID, 'status', nextStatus);
      }
    });

    const actor = getEl('scene2-pinwheel-actor');
    if (actor) {
      actor.addEventListener('pointerenter', () => setPinwheelHover(true));
      actor.addEventListener('pointerleave', () => setPinwheelHover(false));
      actor.addEventListener('click', () => interactWithPinwheel());
      actor.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          interactWithPinwheel();
        }
      });
    }

    const stage = getEl('birthday-scene2-overlay');
    if (stage) {
      stage.addEventListener('pointermove', (e) => {
        if (!isOpen) return;
        const w = window.innerWidth || 1440;
        const h = window.innerHeight || 900;
        const dx = ((e.clientX / w) - 0.5) * 14;
        const dy = ((e.clientY / h) - 0.5) * 10;
        const cam = getEl('scene2-camera-layer');
        if (cam) {
          cam.style.setProperty('--s2-px', `${dx.toFixed(1)}px`);
          cam.style.setProperty('--s2-py', `${dy.toFixed(1)}px`);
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
    interactWithPinwheel,
    setPinwheelHover,
    triggerTransitionToScene3,
    isOpen: () => isOpen,
    isTransitionShown: () => isTransitionShown,
    isAudioEnabled: () => isAudioEnabled,
    getPinwheelSpeed: () => currentSpeed,
    getTargetBaseSpeed: () => targetBaseSpeed,
    getInteractionCount: () => interactionCount
  };
}
