/**
 * ============================================================================
 * SECRET BIRTHDAY PROJECT — SCENE 5: FROM YOUR AUTHOR
 * PINWHEEL | "The Letter That Never Asked for a Reply"
 * ============================================================================
 * Direct cinematic continuation from Scene 4 (The Letter Opens):
 * 1. Displays the personal letter written by Lele in Scene 4's Letter Editor —
 *    VERBATIM, with ZERO auto-writing, ZERO trimming, ZERO reformatting, ZERO
 *    auto-greeting/closing, and ZERO fabricated signature.
 * 2. Empty-draft protection: if letterDraft is empty, renders a blank sheet +
 *    clear status ("Surat belum tersedia untuk dibaca."), never substitute text.
 * 3. Warm candle-moonlight reading ambience, comfortable vertical scroll for
 *    long letters, optional explicit signature if supplied by Lele, zero reply
 *    pressure for Syma, Author Editor jump & Scene 6 curtain placeholder.
 * ============================================================================
 */

export const SCENE5_ID = 'scene_5_from_your_author';

export function initFromYourAuthorScene(options = {}) {
  const {
    onShowToast,
    isVerifiedAuthor = () => false,
    canSymaOpen = async () => false,
    getAuthorDraftPayload = null,
    getReleasedPayload = null,
    onUpdateStatus = null,
    onOpenAuthorEditor = null,
    onContinueToScene6 = null,
    soundtrack = null,
    onAudioWillStart = null,
    shouldStartMuted = null,
    audioSrc = null
  } = options;

  let isOpen = false;
  let isAuthorPreviewMode = false;
  let isAudioEnabled = true;
  let isTransitionShown = false;
  let activePayload = { text: '', signature: '', isEmpty: true };

  // Audio state
  let audioCtx = null;
  let padNodes = null;
  let windNodes = null;
  let pianoTimer = null;
  let externalAudioEl = null;

  // Animation & particle loop
  let sequenceTimers = [];
  let frameId = null;
  let lastFrameTs = 0;
  let stars = [];
  let warmMotes = [];

  function getEl(id) {
    return typeof document !== 'undefined' ? document.getElementById(id) : null;
  }

  function clearSequenceTimers() {
    sequenceTimers.forEach(t => clearTimeout(t));
    sequenceTimers = [];
  }

  // -------------------------------------------------------------------------
  // READING AMBIENCE AUDIO (Soft Warm Reading Nocturne + Subtle Breeze)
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

  function playSoftReadingNote(freq, duration = 3.2, peak = 0.026) {
    if (!isAudioEnabled || !isOpen) return;
    try {
      const ctx = ensureAudioContext();
      if (!ctx || ctx.state === 'suspended') return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(860, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.1);
    } catch (_) {}
  }

  function startAmbienceAudio() {
    if (soundtrack) {
      soundtrack.enterScene(SCENE5_ID);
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

      // Gentle warm chord pad (D3 + F#3/A3 soft midnight sustain)
      const pad1 = ctx.createOscillator();
      const pad2 = ctx.createOscillator();
      const padFilter = ctx.createBiquadFilter();
      const padGain = ctx.createGain();

      pad1.type = 'sine';
      pad1.frequency.setValueAtTime(146.83, now);
      pad2.type = 'sine';
      pad2.frequency.setValueAtTime(220.0, now);

      padFilter.type = 'lowpass';
      padFilter.frequency.setValueAtTime(280, now);

      padGain.gain.setValueAtTime(0.0001, now);
      padGain.gain.linearRampToValueAtTime(0.015, now + 2.4);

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
        ch[i] = (Math.random() * 2 - 1) * 0.18;
      }
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = buf;
      noiseSrc.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.setValueAtTime(340, now);
      windFilter.Q.setValueAtTime(1.8, now);

      const windGain = ctx.createGain();
      windGain.gain.setValueAtTime(0.0075, now);

      noiseSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(ctx.destination);
      noiseSrc.start(now);
      windNodes = { noiseSrc, windGain };

      const readingNotes = [293.66, 369.99, 440.0, 329.63, 293.66, 392.0];
      let noteIdx = 0;
      pianoTimer = setInterval(() => {
        if (!isOpen || !isAudioEnabled) return;
        playSoftReadingNote(readingNotes[noteIdx % readingNotes.length], 3.3, 0.022);
        noteIdx++;
      }, 2800);
    } catch (_) {}
  }

  function stopAmbienceAudio() {
    if (soundtrack) return;
    if (pianoTimer) {
      clearInterval(pianoTimer);
      pianoTimer = null;
    }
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
    const btn = getEl('btn-scene5-audio');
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
  // WARM NIGHT LIGHT PARTICLES CANVAS
  // -------------------------------------------------------------------------
  function startParticlesLoop() {
    stopParticlesLoop();
    const canvas = getEl('scene5-particles-canvas');
    const ctx = canvas && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
    if (!ctx || !canvas) return;

    function resize() {
      canvas.width = window.innerWidth || 1280;
      canvas.height = window.innerHeight || 720;
    }
    resize();

    stars = Array.from({ length: 42 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height * 0.65,
      r: 0.6 + Math.random() * 1.2,
      phase: Math.random() * Math.PI * 2,
      twinkle: 0.012 + Math.random() * 0.018,
      alpha: 0.22 + Math.random() * 0.45
    }));

    warmMotes = Array.from({ length: 24 }, (_, idx) => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: -4 + Math.random() * 8,
      vy: -10 - Math.random() * 14,
      r: 1.2 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
      pulse: 0.02 + Math.random() * 0.025,
      warmTone: idx % 2 === 0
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

      const ov = getEl('birthday-scene5-overlay');
      const showSky = ov?.classList.contains('phase-approach');
      const showWarm = ov?.classList.contains('phase-warm-glow');

      if (showSky) {
        stars.forEach(s => {
          s.phase += s.twinkle;
          const a = Math.max(0.07, s.alpha * (0.55 + 0.45 * Math.sin(s.phase)));
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(219, 234, 254, ${a.toFixed(3)})`;
          ctx.fill();
        });
      }

      if (showWarm) {
        warmMotes.forEach(m => {
          m.phase += m.pulse;
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          if (m.y < -15) { m.y = canvas.height + 15; m.x = Math.random() * canvas.width; }
          if (m.x < -15) m.x = canvas.width + 15;
          if (m.x > canvas.width + 15) m.x = -15;

          const a = Math.max(0.1, 0.34 + 0.32 * Math.sin(m.phase));
          const rad = m.r * 3.4;
          const grad = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, rad);
          if (m.warmTone) {
            grad.addColorStop(0, `rgba(253, 230, 138, ${a.toFixed(3)})`);
            grad.addColorStop(0.5, `rgba(186, 230, 253, ${(a * 0.3).toFixed(3)})`);
          } else {
            grad.addColorStop(0, `rgba(186, 230, 253, ${a.toFixed(3)})`);
            grad.addColorStop(0.5, `rgba(96, 165, 250, ${(a * 0.28).toFixed(3)})`);
          }
          grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.beginPath();
          ctx.arc(m.x, m.y, rad, 0, Math.PI * 2);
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
  // VERBATIM LETTER HYDRATION & RENDERING (ZERO EDIT / ZERO FABRICATION)
  // -------------------------------------------------------------------------
  async function loadLetterPayload() {
    let raw = null;
    if (isAuthorPreviewMode && isVerifiedAuthor()) {
      raw = typeof getAuthorDraftPayload === 'function' ? await getAuthorDraftPayload() : null;
    } else {
      raw = typeof getReleasedPayload === 'function' ? await getReleasedPayload() : null;
    }

    const rawText = typeof raw?.text === 'string' ? raw.text : '';
    const rawSig = typeof raw?.signature === 'string' ? raw.signature : '';
    activePayload = {
      text: rawText,
      signature: rawSig,
      isEmpty: rawText.length === 0
    };
    renderLetterIntoDom();
    return activePayload;
  }

  function renderLetterIntoDom() {
    const bodyEl = getEl('scene5-letter-body');
    const sigEl = getEl('scene5-letter-signature');
    const emptyEl = getEl('scene5-letter-empty-status');
    const scrollEl = getEl('scene5-paper-scroll');

    if (bodyEl) {
      // STRICT: exact verbatim textContent with zero trimming or formatting mutation
      bodyEl.textContent = activePayload.text;
    }

    if (sigEl) {
      if (activePayload.signature.length > 0 && !activePayload.isEmpty) {
        sigEl.textContent = activePayload.signature;
        sigEl.style.display = 'block';
      } else {
        sigEl.textContent = '';
        sigEl.style.display = 'none';
      }
    }

    if (emptyEl) {
      if (activePayload.isEmpty) {
        emptyEl.textContent = 'Surat belum tersedia untuk dibaca.';
        emptyEl.style.display = 'block';
      } else {
        emptyEl.textContent = '';
        emptyEl.style.display = 'none';
      }
    }

    if (scrollEl) {
      scrollEl.scrollTop = 0;
    }
    updateScrollButtonVisibility();
  }

  function updateScrollButtonVisibility() {
    const scrollEl = getEl('scene5-paper-scroll');
    const btnScroll = getEl('btn-scene5-scroll-down');
    const btnTop = getEl('btn-scene5-scroll-top');
    if (!scrollEl) return;
    const hasOverflow = scrollEl.scrollHeight > scrollEl.clientHeight + 16;
    const atBottom = scrollEl.scrollTop + scrollEl.clientHeight >= scrollEl.scrollHeight - 12;
    const isScrolledDown = scrollEl.scrollTop > 120;
    if (btnScroll) {
      btnScroll.style.display = hasOverflow && !atBottom ? 'inline-flex' : 'none';
    }
    if (btnTop) {
      btnTop.style.display = hasOverflow && isScrolledDown ? 'inline-flex' : 'none';
    }
  }

  function scrollLetterFurther() {
    const scrollEl = getEl('scene5-paper-scroll');
    if (!scrollEl) return false;
    const nextTop = scrollEl.scrollTop + Math.max(140, scrollEl.clientHeight * 0.65);
    if (typeof scrollEl.scrollTo === 'function') {
      scrollEl.scrollTo({ top: nextTop, behavior: 'smooth' });
    } else {
      scrollEl.scrollTop = nextTop;
    }
    setTimeout(updateScrollButtonVisibility, 250);
    return true;
  }

  function scrollLetterToTop() {
    const scrollEl = getEl('scene5-paper-scroll');
    if (!scrollEl) return false;
    if (typeof scrollEl.scrollTo === 'function') {
      scrollEl.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      scrollEl.scrollTop = 0;
    }
    setTimeout(updateScrollButtonVisibility, 250);
    return true;
  }

  // -------------------------------------------------------------------------
  // 7-PHASE CINEMATIC SEQUENCE & REPLAY
  // -------------------------------------------------------------------------
  function resetStageClasses() {
    const overlay = getEl('birthday-scene5-overlay');
    if (overlay) {
      overlay.classList.remove(
        'phase-approach', 'phase-warm-glow', 'phase-prepare',
        'phase-paper-open', 'phase-reveal-letter', 'phase-signature', 'phase-ready'
      );
    }
    const curtain = getEl('scene5-transition-curtain');
    if (curtain) {
      curtain.classList.remove('active');
      curtain.setAttribute('aria-hidden', 'true');
    }
    isTransitionShown = false;
  }

  function playSequence() {
    clearSequenceTimers();
    resetStageClasses();
    const overlay = getEl('birthday-scene5-overlay');
    if (!overlay) return;

    const timeline = [
      { delay: 220, cls: 'phase-approach' },
      { delay: 950, cls: 'phase-warm-glow' },
      { delay: 1750, cls: 'phase-prepare' },
      { delay: 2500, cls: 'phase-paper-open', onEnter: () => playSoftReadingNote(440.0, 2.8, 0.025) },
      { delay: 3350, cls: 'phase-reveal-letter', onEnter: () => updateScrollButtonVisibility() },
      { delay: 4150, cls: 'phase-signature' },
      { delay: 4900, cls: 'phase-ready', onEnter: () => updateScrollButtonVisibility() }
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

  async function replay() {
    if (!isOpen) return false;
    await loadLetterPayload();
    playSequence();
    if (onShowToast) onShowToast('↻ Memutar ulang Scene 5: From Your Author...');
    return true;
  }

  function triggerTransitionToScene6() {
    if (!isOpen) return false;
    isTransitionShown = true;
    const curtain = getEl('scene5-transition-curtain');
    if (curtain) {
      curtain.classList.add('active');
      curtain.setAttribute('aria-hidden', 'false');
    }
    playSoftReadingNote(523.25, 2.4, 0.026);
    if (typeof onContinueToScene6 === 'function') {
      const t = setTimeout(() => {
        if (!isOpen || !isTransitionShown) return;
        onContinueToScene6({
          authorMode: isAuthorPreviewMode,
          audioEnabled: isAudioEnabled
        });
      }, 1150);
      sequenceTimers.push(t);
    }
    return true;
  }

  function updateAuthorBar(currentStatus = 'Not Started') {
    const overlay = getEl('birthday-scene5-overlay');
    const bar = getEl('scene5-author-bar');
    const select = getEl('scene5-author-status-select');
    const showAuthor = isAuthorPreviewMode && isVerifiedAuthor();

    if (overlay) {
      overlay.classList.toggle('has-author-bar', showAuthor);
    }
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
      soundtrack.enterScene(SCENE5_ID);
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

    await loadLetterPayload();

    const overlay = getEl('birthday-scene5-overlay');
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
      soundtrack.exitScene(SCENE5_ID);
    }
    resetStageClasses();
    const overlay = getEl('birthday-scene5-overlay');
    if (overlay) {
      overlay.classList.remove('active');
      overlay.setAttribute('aria-hidden', 'true');
    }
  }

  async function refreshDisplayedLetter() {
    if (!isOpen) return null;
    return loadLetterPayload();
  }

  function bindEvents() {
    getEl('btn-scene5-close')?.addEventListener('click', close);
    getEl('btn-scene5-audio')?.addEventListener('click', toggleAudio);
    getEl('btn-scene5-scroll-down')?.addEventListener('click', scrollLetterFurther);
    getEl('btn-scene5-scroll-top')?.addEventListener('click', scrollLetterToTop);
    getEl('btn-scene5-continue')?.addEventListener('click', triggerTransitionToScene6);
    getEl('btn-scene5-replay-author')?.addEventListener('click', replay);
    getEl('btn-scene5-test-transition-author')?.addEventListener('click', triggerTransitionToScene6);
    getEl('btn-scene5-close-author')?.addEventListener('click', close);
    getEl('btn-scene5-curtain-replay')?.addEventListener('click', replay);
    getEl('btn-scene5-curtain-back')?.addEventListener('click', close);

    getEl('btn-scene5-open-editor-author')?.addEventListener('click', () => {
      if (!isVerifiedAuthor()) return;
      if (typeof onOpenAuthorEditor === 'function') {
        onOpenAuthorEditor();
      }
    });

    getEl('scene5-author-status-select')?.addEventListener('change', (e) => {
      if (!isVerifiedAuthor()) return;
      const nextStatus = e.target.value;
      if (typeof onUpdateStatus === 'function') {
        onUpdateStatus(SCENE5_ID, 'status', nextStatus);
      }
    });

    getEl('scene5-paper-scroll')?.addEventListener('scroll', updateScrollButtonVisibility);

    const stage = getEl('birthday-scene5-overlay');
    if (stage) {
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
    scrollLetterFurther,
    scrollLetterToTop,
    refreshDisplayedLetter,
    triggerTransitionToScene6,
    isOpen: () => isOpen,
    isTransitionShown: () => isTransitionShown,
    isAudioEnabled: () => isAudioEnabled,
    getRenderedPayload: () => ({ ...activePayload })
  };
}
