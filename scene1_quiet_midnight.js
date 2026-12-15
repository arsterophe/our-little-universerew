/**
 * ============================================================================
 * SECRET BIRTHDAY PROJECT — SCENE 1: THE QUIET MIDNIGHT
 * PINWHEEL | "The Letter That Never Asked for a Reply"
 * ============================================================================
 * Interactive cinematic night-sky opener:
 * 1. Dark start -> fade-in midnight/navy sky -> moon glow -> gradual stars ->
 *    drifting particles -> moving bottom mist -> gentle camera zoom & parallax ->
 *    poetic opener fade-in -> calm settle & transition trigger to Scene 2.
 * 2. Procedural copyright-free Web Audio API (opening chime, quiet night
 *    ambience pad, soft piano chords) + external audioSrc slot placeholder.
 * 3. Integrates with Author Workshop (preview, replay, transition test,
 *    persistent status update) while keeping Scene 2-6 data untouched and
 *    respecting the 20 Jan 2027 00:00 WIB schedule lock for Syma.
 * ============================================================================
 */

export const SCENE1_ID = 'scene_1_quiet_midnight';
export const SCENE1_OPENING_TEXT = 'Somewhere beneath the quiet midnight sky, a little story is waiting to unfold.';

export function initQuietMidnightScene(options = {}) {
  const {
    onShowToast,
    isVerifiedAuthor = () => false,
    canSymaOpen = async () => false,
    onUpdateStatus = null,
    onAudioWillStart = null,
    shouldStartMuted = null,
    onContinueToScene2 = null,
    soundtrack = null,
    audioSrc = null // Future optional external track placeholder
  } = options;

  let isOpen = false;
  let isAuthorPreviewMode = false;
  let isAudioEnabled = true;
  let isTransitionShown = false;
  let audioCtx = null;
  let ambienceNodes = null;
  let pianoTimer = null;
  let externalAudioEl = null;
  let sequenceTimers = [];
  let particleFrameId = null;
  let particles = [];
  let stars = [];

  function getEl(id) {
    return typeof document !== 'undefined' ? document.getElementById(id) : null;
  }

  function clearSequenceTimers() {
    sequenceTimers.forEach(t => clearTimeout(t));
    sequenceTimers = [];
  }

  // -------------------------------------------------------------------------
  // AUDIO ENGINE (Copyright-Free Soft Piano + Midnight Ambience + Chime)
  // Autoplay-safe: never throws if browser blocks audio before user gesture.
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

  function playSoftChime() {
    if (!isAudioEnabled) return;
    try {
      const ctx = ensureAudioContext();
      if (!ctx || ctx.state === 'suspended') return;
      const now = ctx.currentTime;
      const freqs = [523.25, 659.25, 783.99];
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.14);
        gain.gain.setValueAtTime(0.0001, now + i * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.055, now + i * 0.14 + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 2.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.14);
        osc.stop(now + i * 0.14 + 2.3);
      });
    } catch (_) {}
  }

  function playPianoNote(freq, duration = 2.8, peakGain = 0.045) {
    if (!isAudioEnabled || !isOpen) return;
    try {
      const ctx = ensureAudioContext();
      if (!ctx || ctx.state === 'suspended') return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100, now);

      const overGain = ctx.createGain();
      overGain.gain.setValueAtTime(0.18, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(filter);
      overtone.connect(overGain);
      overGain.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + duration + 0.1);
      overtone.stop(now + duration + 0.1);
    } catch (_) {}
  }

  function startAmbienceAudio() {
    if (soundtrack) {
      soundtrack.enterScene(SCENE1_ID);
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
        externalAudioEl.volume = 0.35;
        externalAudioEl.play().catch(() => {});
      } catch (_) {}
    }

    try {
      const ctx = ensureAudioContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      // Soft warm midnight drone pad (no harsh frequencies)
      const now = ctx.currentTime;
      const padOsc = ctx.createOscillator();
      const padOsc2 = ctx.createOscillator();
      const padFilter = ctx.createBiquadFilter();
      const padGain = ctx.createGain();

      padOsc.type = 'sine';
      padOsc.frequency.setValueAtTime(110.0, now); // A2
      padOsc2.type = 'sine';
      padOsc2.frequency.setValueAtTime(164.81, now); // E3

      padFilter.type = 'lowpass';
      padFilter.frequency.setValueAtTime(340, now);

      padGain.gain.setValueAtTime(0.0001, now);
      padGain.gain.linearRampToValueAtTime(0.022, now + 2.0);

      padOsc.connect(padFilter);
      padOsc2.connect(padFilter);
      padFilter.connect(padGain);
      padGain.connect(ctx.destination);

      padOsc.start(now);
      padOsc2.start(now);
      ambienceNodes = { padOsc, padOsc2, padGain };

      // Gentle sparse midnight piano motif (A minor 9 / F maj 7 / C / G)
      const motif = [220.0, 329.63, 493.88, 392.0, 261.63, 349.23, 440.0, 329.63];
      let idx = 0;
      pianoTimer = setInterval(() => {
        if (!isOpen || !isAudioEnabled) return;
        playPianoNote(motif[idx % motif.length], 3.1, 0.04);
        idx++;
      }, 2100);

      playSoftChime();
    } catch (_) {}
  }

  function stopAmbienceAudio() {
    if (soundtrack) return;
    if (pianoTimer) {
      clearInterval(pianoTimer);
      pianoTimer = null;
    }
    if (ambienceNodes) {
      try {
        ambienceNodes.padOsc.stop();
        ambienceNodes.padOsc2.stop();
      } catch (_) {}
      ambienceNodes = null;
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
    const btn = getEl('btn-scene1-audio');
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
  // CANVAS STARLIGHT & DRIFTING PARTICLES ENGINE
  // -------------------------------------------------------------------------
  function startCanvasParticles() {
    stopCanvasParticles();
    const canvas = getEl('scene1-particles-canvas');
    if (!canvas || typeof canvas.getContext !== 'function') return;
    const ctx = canvas.getContext('2d');

    function resize() {
      canvas.width = window.innerWidth || 1280;
      canvas.height = window.innerHeight || 720;
    }
    resize();

    stars = Array.from({ length: 75 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height * 0.72,
      r: 0.6 + Math.random() * 1.8,
      baseAlpha: 0.25 + Math.random() * 0.65,
      twinkleSpeed: 0.012 + Math.random() * 0.025,
      phase: Math.random() * Math.PI * 2
    }));

    particles = Array.from({ length: 28 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1.2 + Math.random() * 2.4,
      vx: -0.12 + Math.random() * 0.24,
      vy: -0.25 - Math.random() * 0.25,
      alpha: 0.15 + Math.random() * 0.45
    }));

    const overlay = getEl('birthday-scene1-overlay');

    function tick() {
      if (!isOpen) return;
      if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
        resize();
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const showStars = overlay?.classList.contains('phase-stars');
      const showParticles = overlay?.classList.contains('phase-particles');

      if (showStars) {
        stars.forEach(st => {
          st.phase += st.twinkleSpeed;
          const a = Math.max(0.08, st.baseAlpha * (0.55 + 0.45 * Math.sin(st.phase)));
          ctx.beginPath();
          ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(219, 234, 254, ${a.toFixed(3)})`;
          ctx.fill();
        });
      }

      if (showParticles) {
        particles.forEach(p => {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y < -10) { p.y = canvas.height + 10; p.x = Math.random() * canvas.width; }
          if (p.x < -10) p.x = canvas.width + 10;
          if (p.x > canvas.width + 10) p.x = -10;

          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3.2);
          grad.addColorStop(0, `rgba(147, 197, 253, ${p.alpha})`);
          grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 3.2, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.fill();
        });
      }

      particleFrameId = requestAnimationFrame(tick);
    }

    particleFrameId = requestAnimationFrame(tick);
  }

  function stopCanvasParticles() {
    if (particleFrameId) {
      cancelAnimationFrame(particleFrameId);
      particleFrameId = null;
    }
  }

  // -------------------------------------------------------------------------
  // 8-PHASE CINEMATIC SEQUENCE & REPLAY
  // -------------------------------------------------------------------------
  function resetStageClasses() {
    const overlay = getEl('birthday-scene1-overlay');
    if (overlay) {
      overlay.classList.remove(
        'phase-sky', 'phase-moon', 'phase-stars',
        'phase-particles', 'phase-mist', 'phase-zoom',
        'phase-text', 'phase-ready'
      );
    }
    const curtain = getEl('scene1-transition-curtain');
    if (curtain) {
      curtain.classList.remove('active');
      curtain.setAttribute('aria-hidden', 'true');
    }
    isTransitionShown = false;
  }

  function playSequence() {
    clearSequenceTimers();
    resetStageClasses();
    const overlay = getEl('birthday-scene1-overlay');
    if (!overlay) return;

    const textEl = getEl('scene1-opening-line');
    if (textEl) textEl.textContent = SCENE1_OPENING_TEXT;

    // 1. Starts dark (0ms) -> 2. Night sky fade-in -> 3. Moon -> 4. Stars ->
    // 5. Particles -> 6. Mist + soft zoom-in -> 7. Text -> 8. Calm end & Continue button
    const steps = [
      { delay: 280, cls: 'phase-sky' },
      { delay: 1100, cls: 'phase-moon' },
      { delay: 1900, cls: 'phase-stars' },
      { delay: 2600, cls: 'phase-particles' },
      { delay: 3200, cls: 'phase-mist' },
      { delay: 3400, cls: 'phase-zoom' },
      { delay: 4300, cls: 'phase-text' },
      { delay: 5400, cls: 'phase-ready' }
    ];

    steps.forEach(({ delay, cls }) => {
      const t = setTimeout(() => {
        if (isOpen) overlay.classList.add(cls);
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
    if (onShowToast) onShowToast('↻ Memutar ulang Scene 1: The Quiet Midnight...');
    return true;
  }

  function triggerTransitionToScene2() {
    if (!isOpen) return false;
    const curtain = getEl('scene1-transition-curtain');
    if (!curtain) return false;
    isTransitionShown = true;
    curtain.classList.add('active');
    curtain.setAttribute('aria-hidden', 'false');
    playSoftChime();
    if (typeof onContinueToScene2 === 'function') {
      const t = setTimeout(() => {
        if (!isOpen || !isTransitionShown) return;
        onContinueToScene2({
          authorMode: isAuthorPreviewMode,
          audioEnabled: isAudioEnabled
        });
      }, 1150);
      sequenceTimers.push(t);
    }
    return true;
  }

  function updateAuthorBar(currentStatus = 'Not Started') {
    const bar = getEl('scene1-author-bar');
    const select = getEl('scene1-author-status-select');
    const showAuthor = isAuthorPreviewMode && isVerifiedAuthor();

    if (bar) {
      bar.style.display = showAuthor ? 'flex' : 'none';
      bar.setAttribute('aria-hidden', showAuthor ? 'false' : 'true');
    }
    if (select && showAuthor) {
      select.value = currentStatus;
    }
  }

  async function open({ authorMode = false, currentStatus = 'Not Started' } = {}) {
    if (authorMode) {
      if (!isVerifiedAuthor()) {
        if (onShowToast) onShowToast('🔒 Preview Author hanya untuk The Author (Lele).');
        return false;
      }
      isAuthorPreviewMode = true;
    } else {
      isAuthorPreviewMode = false;
      // Verify schedule permission for non-author users unless explicitly allowed by caller verification
      const allowed = isVerifiedAuthor() || await canSymaOpen();
      if (!allowed) {
        if (onShowToast) onShowToast('🔵 Bingkisan ini masih dalam persiapan hingga 20 Januari 2027 pukul 00.00 WIB.');
        return false;
      }
    }

    if (soundtrack) {
      soundtrack.enterScene(SCENE1_ID);
      isAudioEnabled = !soundtrack.isMuted();
    } else {
      let startMuted = false;
      if (typeof shouldStartMuted === 'function') {
        try {
          startMuted = Boolean(shouldStartMuted());
        } catch (_) {}
      } else if (typeof localStorage !== 'undefined') {
        try {
          startMuted = localStorage.getItem('olu_audio_muted') === 'true';
        } catch (_) {}
      }
      isAudioEnabled = !startMuted;
    }

    const overlay = getEl('birthday-scene1-overlay');
    if (overlay) {
      overlay.classList.add('active');
      overlay.setAttribute('aria-hidden', 'false');
    }
    isOpen = true;
    updateAudioUi();
    updateAuthorBar(currentStatus);
    startCanvasParticles();
    playSequence();
    return true;
  }

  function close() {
    isOpen = false;
    clearSequenceTimers();
    stopCanvasParticles();
    stopAmbienceAudio();
    if (soundtrack) {
      soundtrack.exitScene(SCENE1_ID);
    }
    resetStageClasses();
    const overlay = getEl('birthday-scene1-overlay');
    if (overlay) {
      overlay.classList.remove('active');
      overlay.setAttribute('aria-hidden', 'true');
    }
  }

  function bindEvents() {
    getEl('btn-scene1-close')?.addEventListener('click', close);
    getEl('btn-scene1-audio')?.addEventListener('click', toggleAudio);
    getEl('btn-scene1-continue')?.addEventListener('click', triggerTransitionToScene2);
    getEl('btn-scene1-replay-author')?.addEventListener('click', replay);
    getEl('btn-scene1-test-transition-author')?.addEventListener('click', triggerTransitionToScene2);
    getEl('btn-scene1-close-author')?.addEventListener('click', close);
    getEl('btn-scene1-curtain-replay')?.addEventListener('click', replay);
    getEl('btn-scene1-curtain-back')?.addEventListener('click', close);

    getEl('scene1-author-status-select')?.addEventListener('change', (e) => {
      if (!isVerifiedAuthor()) return;
      const nextStatus = e.target.value;
      if (typeof onUpdateStatus === 'function') {
        onUpdateStatus(SCENE1_ID, 'status', nextStatus);
      }
    });

    // Gentle parallax + WebAudio gesture unlock on tap inside stage
    const stage = getEl('birthday-scene1-overlay');
    if (stage) {
      stage.addEventListener('pointermove', (e) => {
        if (!isOpen) return;
        const w = window.innerWidth || 1440;
        const h = window.innerHeight || 900;
        const dx = ((e.clientX / w) - 0.5) * 14;
        const dy = ((e.clientY / h) - 0.5) * 10;
        const cam = getEl('scene1-camera-layer');
        if (cam) {
          cam.style.setProperty('--s1-px', `${dx.toFixed(1)}px`);
          cam.style.setProperty('--s1-py', `${dy.toFixed(1)}px`);
        }
      });

      stage.addEventListener('pointerdown', () => {
        if (isOpen && isAudioEnabled && audioCtx && audioCtx.state === 'suspended') {
          audioCtx.resume().then(() => {
            if (!ambienceNodes) startAmbienceAudio();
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
    triggerTransitionToScene2,
    isOpen: () => isOpen,
    isTransitionShown: () => isTransitionShown,
    isAudioEnabled: () => isAudioEnabled
  };
}
