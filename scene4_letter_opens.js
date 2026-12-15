/**
 * ============================================================================
 * SECRET BIRTHDAY PROJECT — SCENE 4: THE LETTER OPENS
 * PINWHEEL | "The Letter That Never Asked for a Reply"
 * ============================================================================
 * Direct cinematic continuation from Scene 3 (A Letter Arrives):
 * 1. Starts with Scene 3's sealed blue envelope -> slow camera approach ->
 *    soft cerulean envelope glow -> wax seal gently unlocks -> flap opens ->
 *    blank letter sheet emerges -> unfolds centered on screen -> rests on
 *    clean blank stationery sheet (NEVER populated with AI/sample letter text).
 * 2. Author Workshop integration: Lele can preview Scene 4, replay the
 *    unfolding animation, open the private Lele-only Letter Editor directly,
 *    test transition to Scene 5 (placeholder curtain), and update status.
 * 3. Syma access guard: strictly blocked before 20 Jan 2027 00:00 WIB, and
 *    Syma can never access Author Workshop or Lele's private Letter Editor/draft.
 * ============================================================================
 */

export const SCENE4_ID = 'scene_4_letter_opens';
export const SCENE4_OPENING_TEXT = 'A quiet page awaits, ready to hold whatever words belong to it.';

export function initLetterOpensScene(options = {}) {
  const {
    onShowToast,
    isVerifiedAuthor = () => false,
    canSymaOpen = async () => false,
    onUpdateStatus = null,
    onAudioWillStart = null,
    shouldStartMuted = null,
    onOpenAuthorEditor = null,
    onContinueToScene5 = null,
    soundtrack = null,
    audioSrc = null
  } = options;

  let isOpen = false;
  let isAuthorPreviewMode = false;
  let isAudioEnabled = true;
  let isTransitionShown = false;

  // Audio state
  let audioCtx = null;
  let padNodes = null;
  let windNodes = null;
  let externalAudioEl = null;

  // Animation & particle loop
  let sequenceTimers = [];
  let frameId = null;
  let lastFrameTs = 0;
  let swirlEnergy = 0;
  let stars = [];
  let motes = [];

  function getEl(id) {
    return typeof document !== 'undefined' ? document.getElementById(id) : null;
  }

  function clearSequenceTimers() {
    sequenceTimers.forEach(t => clearTimeout(t));
    sequenceTimers = [];
  }

  // -------------------------------------------------------------------------
  // AUDIO ENGINE (Midnight Pad + Wax-Seal Chime + Paper Unfold Rustle)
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

  function playSoftPaperRustle(peak = 0.024, duration = 1.2) {
    if (!isAudioEnabled || !isOpen) return;
    try {
      const ctx = ensureAudioContext();
      if (!ctx || ctx.state === 'suspended') return;
      const sr = ctx.sampleRate || 44100;
      const len = Math.floor(sr * duration);
      const buf = ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.34;
      }

      const src = ctx.createBufferSource();
      src.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(640, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(1150, ctx.currentTime + duration * 0.45);
      filter.frequency.exponentialRampToValueAtTime(520, ctx.currentTime + duration);
      filter.Q.setValueAtTime(1.8, ctx.currentTime);

      const gain = ctx.createGain();
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + duration * 0.28);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + duration + 0.05);
    } catch (_) {}
  }

  function playSealChime(notes = [587.33, 739.99, 987.77], peak = 0.03, decay = 2.1) {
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
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);
        over.type = 'triangle';
        over.frequency.setValueAtTime(freq * 2, now + idx * 0.12);
        overGain.gain.setValueAtTime(0.12, now + idx * 0.12);

        gain.gain.setValueAtTime(0.0001, now + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(peak, now + idx * 0.12 + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.12 + decay);

        osc.connect(gain);
        over.connect(overGain);
        overGain.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + idx * 0.12);
        over.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + decay + 0.1);
        over.stop(now + idx * 0.12 + decay + 0.1);
      });
    } catch (_) {}
  }

  function startAmbienceAudio() {
    if (soundtrack) {
      soundtrack.enterScene(SCENE4_ID);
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

      const pad1 = ctx.createOscillator();
      const pad2 = ctx.createOscillator();
      const padFilter = ctx.createBiquadFilter();
      const padGain = ctx.createGain();

      pad1.type = 'sine';
      pad1.frequency.setValueAtTime(174.61, now); // F3
      pad2.type = 'sine';
      pad2.frequency.setValueAtTime(261.63, now); // C4

      padFilter.type = 'lowpass';
      padFilter.frequency.setValueAtTime(300, now);

      padGain.gain.setValueAtTime(0.0001, now);
      padGain.gain.linearRampToValueAtTime(0.016, now + 2.2);

      pad1.connect(padFilter);
      pad2.connect(padFilter);
      padFilter.connect(padGain);
      padGain.connect(ctx.destination);

      pad1.start(now);
      pad2.start(now);
      padNodes = { pad1, pad2, padGain };

      const sr = ctx.sampleRate || 44100;
      const len = sr * 3;
      const buf = ctx.createBuffer(1, len, sr);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * 0.22;
      }
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = buf;
      noiseSrc.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.setValueAtTime(370, now);
      windFilter.Q.setValueAtTime(1.8, now);

      const windGain = ctx.createGain();
      windGain.gain.setValueAtTime(0.009, now);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.14, now);
      lfoGain.gain.setValueAtTime(0.0035, now);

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
    const btn = getEl('btn-scene4-audio');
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
  // SOFT MOONLIGHT PARTICLES CANVAS
  // -------------------------------------------------------------------------
  function startParticlesLoop() {
    stopParticlesLoop();
    const canvas = getEl('scene4-particles-canvas');
    const ctx = canvas && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
    if (!ctx || !canvas) return;

    function resize() {
      canvas.width = window.innerWidth || 1280;
      canvas.height = window.innerHeight || 720;
    }
    resize();

    stars = Array.from({ length: 44 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height * 0.58,
      r: 0.6 + Math.random() * 1.3,
      phase: Math.random() * Math.PI * 2,
      twinkle: 0.012 + Math.random() * 0.02,
      alpha: 0.25 + Math.random() * 0.5
    }));

    motes = Array.from({ length: 28 }, (_, idx) => ({
      angle: (idx / 28) * Math.PI * 2,
      radius: 90 + Math.random() * 210,
      vy: -8 - Math.random() * 12,
      yDrift: Math.random() * canvas.height,
      r: 1.2 + Math.random() * 2.0,
      phase: Math.random() * Math.PI * 2,
      pulse: 0.022 + Math.random() * 0.025,
      warmTone: idx % 4 === 0
    }));

    lastFrameTs = typeof performance !== 'undefined' ? performance.now() : Date.now();

    function tick(nowTs) {
      if (!isOpen) return;
      const now = Number.isFinite(nowTs) ? nowTs : Date.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTs) / 1000));
      lastFrameTs = now;

      if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
        resize();
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      swirlEnergy *= Math.pow(0.45, dt);
      if (swirlEnergy < 0.01) swirlEnergy = 0;

      const ov = getEl('birthday-scene4-overlay');
      const showEnv = ov?.classList.contains('phase-approach');
      const showGlow = ov?.classList.contains('phase-env-glow');

      if (showEnv) {
        stars.forEach(s => {
          s.phase += s.twinkle;
          const a = Math.max(0.08, s.alpha * (0.55 + 0.45 * Math.sin(s.phase)));
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(219, 234, 254, ${a.toFixed(3)})`;
          ctx.fill();
        });
      }

      if (showGlow) {
        const cx = canvas.width * 0.5;
        const cy = canvas.height * 0.52;
        motes.forEach(m => {
          m.phase += m.pulse;
          m.angle += (0.14 + swirlEnergy * 1.1) * dt;
          const px = cx + Math.cos(m.angle) * m.radius * (1 - swirlEnergy * 0.12);
          const py = cy + Math.sin(m.angle * 1.2) * (m.radius * 0.48);
          const a = Math.min(0.92, 0.28 + 0.38 * Math.sin(m.phase) + swirlEnergy * 0.25);
          const rad = m.r * (3.2 + swirlEnergy * 1.5);
          const grad = ctx.createRadialGradient(px, py, 0, px, py, rad);
          if (m.warmTone) {
            grad.addColorStop(0, `rgba(253, 230, 138, ${a.toFixed(3)})`);
            grad.addColorStop(0.5, `rgba(147, 197, 253, ${(a * 0.36).toFixed(3)})`);
          } else {
            grad.addColorStop(0, `rgba(186, 230, 253, ${a.toFixed(3)})`);
            grad.addColorStop(0.5, `rgba(96, 165, 250, ${(a * 0.34).toFixed(3)})`);
          }
          grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.fill();
        });
      }

      frameId = requestAnimationFrame(tick);
    }

    if (typeof requestAnimationFrame === 'function') {
      frameId = requestAnimationFrame(tick);
    }
  }

  function stopParticlesLoop() {
    if (frameId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(frameId);
    }
    frameId = null;
  }

  // -------------------------------------------------------------------------
  // 9-STEP ENVELOPE OPENING SEQUENCE & REPLAY
  // IMPORTANT: Sheet stays cleanly BLANK in Scene 4 (never auto-written).
  // -------------------------------------------------------------------------
  function ensureBlankLetterSheet() {
    const bodyEl = getEl('scene4-letter-paper-body');
    if (bodyEl) {
      bodyEl.textContent = '';
    }
  }

  function resetStageClasses() {
    const overlay = getEl('birthday-scene4-overlay');
    if (overlay) {
      overlay.classList.remove(
        'phase-approach', 'phase-env-glow', 'phase-seal-open',
        'phase-flap-open', 'phase-letter-emerge', 'phase-letter-unfold',
        'phase-letter-settle', 'phase-text', 'phase-ready'
      );
    }
    const curtain = getEl('scene4-transition-curtain');
    if (curtain) {
      curtain.classList.remove('active');
      curtain.setAttribute('aria-hidden', 'true');
    }
    isTransitionShown = false;
    swirlEnergy = 0;
    ensureBlankLetterSheet();
  }

  function playSequence() {
    clearSequenceTimers();
    resetStageClasses();
    const overlay = getEl('birthday-scene4-overlay');
    if (!overlay) return;

    const textEl = getEl('scene4-opening-line');
    if (textEl) textEl.textContent = SCENE4_OPENING_TEXT;

    const timeline = [
      { delay: 220, cls: 'phase-approach' },
      { delay: 980, cls: 'phase-env-glow' },
      {
        delay: 1850,
        cls: 'phase-seal-open',
        onEnter: () => playSealChime([659.25, 880.0], 0.028, 1.8)
      },
      {
        delay: 2650,
        cls: 'phase-flap-open',
        onEnter: () => playSoftPaperRustle(0.022, 1.1)
      },
      { delay: 3600, cls: 'phase-letter-emerge' },
      {
        delay: 4600,
        cls: 'phase-letter-unfold',
        onEnter: () => {
          playSoftPaperRustle(0.025, 1.3);
          playSealChime([523.25, 659.25, 987.77], 0.03, 2.2);
        }
      },
      { delay: 5550, cls: 'phase-letter-settle' },
      { delay: 6300, cls: 'phase-text' },
      { delay: 7300, cls: 'phase-ready' }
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
    if (onShowToast) onShowToast('↻ Memutar ulang Scene 4: The Letter Opens...');
    return true;
  }

  function triggerLetterShimmer() {
    if (!isOpen) return false;
    swirlEnergy = 1;
    playSealChime([587.33, 880.0, 1046.5], 0.026, 1.7);
    return true;
  }

  function triggerTransitionToScene5() {
    if (!isOpen) return false;
    const curtain = getEl('scene4-transition-curtain');
    if (!curtain) return false;
    isTransitionShown = true;
    curtain.classList.add('active');
    curtain.setAttribute('aria-hidden', 'false');
    playSealChime([523.25, 659.25, 783.99], 0.03, 1.9);
    if (typeof onContinueToScene5 === 'function') {
      const t = setTimeout(() => {
        if (!isOpen || !isTransitionShown) return;
        onContinueToScene5({
          authorMode: isAuthorPreviewMode,
          audioEnabled: isAudioEnabled
        });
      }, 1150);
      sequenceTimers.push(t);
    }
    return true;
  }

  function updateAuthorBar(currentStatus = 'Not Started') {
    const bar = getEl('scene4-author-bar');
    const select = getEl('scene4-author-status-select');
    const btnEditor = getEl('btn-scene4-open-editor-author');
    const showAuthor = isAuthorPreviewMode && isVerifiedAuthor();

    if (bar) {
      bar.style.display = showAuthor ? 'flex' : 'none';
      bar.setAttribute('aria-hidden', showAuthor ? 'false' : 'true');
    }
    if (btnEditor) {
      btnEditor.style.display = showAuthor ? 'inline-flex' : 'none';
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
      soundtrack.enterScene(SCENE4_ID);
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

    const overlay = getEl('birthday-scene4-overlay');
    if (overlay) {
      overlay.classList.add('active');
      overlay.setAttribute('aria-hidden', 'false');
    }

    isOpen = true;
    updateAudioUi();
    updateAuthorBar(currentStatus);
    startParticlesLoop();
    playSequence();
    return true;
  }

  function close() {
    isOpen = false;
    clearSequenceTimers();
    stopParticlesLoop();
    stopAmbienceAudio();
    if (soundtrack) {
      soundtrack.exitScene(SCENE4_ID);
    }
    resetStageClasses();
    const overlay = getEl('birthday-scene4-overlay');
    if (overlay) {
      overlay.classList.remove('active');
      overlay.setAttribute('aria-hidden', 'true');
    }
  }

  function bindEvents() {
    getEl('btn-scene4-close')?.addEventListener('click', close);
    getEl('btn-scene4-audio')?.addEventListener('click', toggleAudio);
    getEl('btn-scene4-continue')?.addEventListener('click', triggerTransitionToScene5);
    getEl('btn-scene4-replay-author')?.addEventListener('click', replay);
    getEl('btn-scene4-test-transition-author')?.addEventListener('click', triggerTransitionToScene5);
    getEl('btn-scene4-close-author')?.addEventListener('click', close);
    getEl('btn-scene4-curtain-replay')?.addEventListener('click', replay);
    getEl('btn-scene4-curtain-back')?.addEventListener('click', close);

    getEl('btn-scene4-open-editor-author')?.addEventListener('click', () => {
      if (!isVerifiedAuthor()) return;
      if (typeof onOpenAuthorEditor === 'function') {
        onOpenAuthorEditor();
      }
    });

    getEl('scene4-author-status-select')?.addEventListener('change', (e) => {
      if (!isVerifiedAuthor()) return;
      const nextStatus = e.target.value;
      if (typeof onUpdateStatus === 'function') {
        onUpdateStatus(SCENE4_ID, 'status', nextStatus);
      }
    });

    getEl('scene4-letter-sheet')?.addEventListener('click', triggerLetterShimmer);

    const stage = getEl('birthday-scene4-overlay');
    if (stage) {
      stage.addEventListener('pointermove', (e) => {
        if (!isOpen) return;
        const w = window.innerWidth || 1440;
        const h = window.innerHeight || 900;
        const dx = ((e.clientX / w) - 0.5) * 10;
        const dy = ((e.clientY / h) - 0.5) * 7;
        const cam = getEl('scene4-camera-layer');
        if (cam) {
          cam.style.setProperty('--s4-px', `${dx.toFixed(1)}px`);
          cam.style.setProperty('--s4-py', `${dy.toFixed(1)}px`);
        }
      });

      stage.addEventListener('pointerdown', () => {
        if (isOpen && isAudioEnabled && audioCtx && audioCtx.state === 'suspended') {
          audioCtx.resume().then(() => {
            if (!padNodes && !windNodes) startAmbienceAudio();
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
    triggerLetterShimmer,
    triggerTransitionToScene5,
    isOpen: () => isOpen,
    isTransitionShown: () => isTransitionShown,
    isAudioEnabled: () => isAudioEnabled
  };
}
