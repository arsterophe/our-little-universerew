/**
 * ============================================================================
 * SECRET BIRTHDAY PROJECT — SCENE 6: THE LETTER AWAITS
 * PINWHEEL | "The Letter That Never Asked for a Reply"
 * ============================================================================
 * Official closing scene of the 6-scene birthday journey:
 * 1. Returns calmly to the quiet moonlit PINWHEEL garden with the spinning
 *    little blue pinwheel & drifting fireflies.
 * 2. Shows the already-opened blue letter resting safely without rewriting,
 *    modifying, or requesting any reply.
 * 3. Pulls back softly for a peaceful eternal closing frame where Syma may
 *    freely re-read the letter or return to PINWHEEL with zero obligation.
 * ============================================================================
 */

export const SCENE6_ID = 'scene_6_letter_awaits';
export const SCENE6_CLOSING_TEXT =
  'The night stays still, keeping every word right here for whenever you wish to return.';

export function initLetterAwaitsScene(options = {}) {
  const {
    onShowToast,
    isVerifiedAuthor = () => false,
    canSymaOpen = async () => false,
    onUpdateStatus = null,
    onAudioWillStart = null,
    shouldStartMuted = null,
    onReopenLetter = null,
    onReturnToGarden = null,
    soundtrack = null,
    audioSrc = null
  } = options;

  let isOpen = false;
  let isAuthorPreviewMode = false;
  let isAudioEnabled = true;

  // Audio state
  let audioCtx = null;
  let padNodes = null;
  let windNodes = null;
  let chimeTimer = null;
  let externalAudioEl = null;

  // Motion & particle state
  let sequenceTimers = [];
  let frameId = null;
  let lastFrameTs = 0;
  let rotorAngle = 0;
  let boostVelocity = 0;
  let swirlEnergy = 0;
  let stars = [];
  let fireflies = [];

  function getEl(id) {
    return typeof document !== 'undefined' ? document.getElementById(id) : null;
  }

  function prefersReducedMotion() {
    try {
      return Boolean(
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      );
    } catch (_) {
      return false;
    }
  }

  function clearSequenceTimers() {
    sequenceTimers.forEach(t => clearTimeout(t));
    sequenceTimers = [];
  }

  // -------------------------------------------------------------------------
  // QUIET CLOSING AUDIO AMBIENCE (Soft Wind, Pinwheel Flutter & Gentle Chimes)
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

  function playSoftClosingChime(notes = [523.25, 659.25], peak = 0.02, duration = 2.6) {
    if (!isAudioEnabled || !isOpen) return;
    try {
      const ctx = ensureAudioContext();
      if (!ctx || ctx.state === 'suspended') return;
      notes.forEach((freq, idx) => {
        const startAt = ctx.currentTime + idx * 0.22;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startAt);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(920, startAt);

        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.exponentialRampToValueAtTime(peak, startAt + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startAt);
        osc.stop(startAt + duration + 0.12);
      });
    } catch (_) {}
  }

  function playGentleBreezeFlutter() {
    if (!isAudioEnabled || !isOpen) return;
    try {
      const ctx = ensureAudioContext();
      if (!ctx || ctx.state === 'suspended') return;
      const bufSize = Math.floor(ctx.sampleRate * 1.4);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) ch[i] = Math.random() * 2 - 1;

      const src = ctx.createBufferSource();
      src.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(280, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(490, ctx.currentTime + 0.55);
      filter.frequency.exponentialRampToValueAtTime(260, ctx.currentTime + 1.3);
      filter.Q.value = 1.6;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.014, ctx.currentTime + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.35);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    } catch (_) {}
  }

  function startAmbienceAudio() {
    if (soundtrack) {
      soundtrack.enterScene(SCENE6_ID);
      return;
    }
    if (!isAudioEnabled) return;
    if (typeof onAudioWillStart === 'function') {
      try { onAudioWillStart(); } catch (_) {}
    }

    if (audioSrc && typeof Audio !== 'undefined') {
      try {
        if (!externalAudioEl) {
          externalAudioEl = new Audio(audioSrc);
          externalAudioEl.loop = true;
          externalAudioEl.volume = 0.28;
        }
        externalAudioEl.play().catch(() => {});
      } catch (_) {}
    }

    try {
      const ctx = ensureAudioContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      if (ctx.state === 'suspended') return;

      if (!padNodes) {
        const master = ctx.createGain();
        master.gain.setValueAtTime(0.0001, ctx.currentTime);
        master.gain.exponentialRampToValueAtTime(0.015, ctx.currentTime + 2.8);
        master.connect(ctx.destination);

        const freqs = [196.0, 293.66]; // G3 + D4 serene fifth dusk pad
        const oscs = freqs.map(f => {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, ctx.currentTime);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(400, ctx.currentTime);
          osc.connect(filter);
          filter.connect(master);
          osc.start();
          return osc;
        });
        padNodes = { master, oscs };
      }

      if (!windNodes) {
        const noiseLen = ctx.sampleRate * 2;
        const buf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < noiseLen; i++) ch[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(320, ctx.currentTime);
        filter.Q.value = 1.1;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.004, ctx.currentTime);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start();
        windNodes = { src, gain };
      }

      if (!chimeTimer) {
        const phrase = [
          [523.25], // C5
          [659.25], // E5
          [587.33], // D5
          [493.88], // B4
          [523.25], // C5
          [392.0]   // G4
        ];
        let step = 0;
        chimeTimer = setInterval(() => {
          if (!isOpen || !isAudioEnabled) return;
          playSoftClosingChime(phrase[step % phrase.length], 0.018, 2.8);
          step++;
        }, 4200);
      }
    } catch (_) {}
  }

  function stopAmbienceAudio() {
    if (soundtrack) return;
    if (chimeTimer) {
      clearInterval(chimeTimer);
      chimeTimer = null;
    }
    if (externalAudioEl) {
      try {
        externalAudioEl.pause();
        externalAudioEl.currentTime = 0;
      } catch (_) {}
    }
    if (padNodes) {
      try { padNodes.oscs.forEach(o => o.stop()); } catch (_) {}
      try { padNodes.master.disconnect(); } catch (_) {}
      padNodes = null;
    }
    if (windNodes) {
      try { windNodes.src.stop(); } catch (_) {}
      try { windNodes.gain.disconnect(); } catch (_) {}
      windNodes = null;
    }
  }

  function updateAudioUi() {
    const btn = getEl('btn-scene6-audio');
    const icon = getEl('scene6-audio-icon');
    const label = getEl('scene6-audio-label');
    if (btn) btn.setAttribute('aria-pressed', isAudioEnabled ? 'true' : 'false');
    if (icon) icon.textContent = isAudioEnabled ? '🔊' : '🔇';
    if (label) label.textContent = isAudioEnabled ? 'Suara Malam Aktif' : 'Suara Mati';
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
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('olu_audio_muted', isAudioEnabled ? 'false' : 'true');
      }
    } catch (_) {}
    if (isAudioEnabled) {
      startAmbienceAudio();
    } else {
      stopAmbienceAudio();
    }
    updateAudioUi();
    return isAudioEnabled;
  }

  // -------------------------------------------------------------------------
  // CANVAS FIREFLIES + PINWHEEL GARDEN MOTION
  // -------------------------------------------------------------------------
  function seedGardenCanvas(width, height) {
    const isSmall = width <= 640;
    const starCount = isSmall ? 48 : 88;
    const fireflyCount = isSmall ? 18 : 34;

    stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height * 0.72,
      r: 0.6 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 0.9,
      alpha: 0.25 + Math.random() * 0.55
    }));

    fireflies = Array.from({ length: fireflyCount }, () => ({
      x: Math.random() * width,
      y: height * 0.34 + Math.random() * height * 0.58,
      r: 1.2 + Math.random() * 2.1,
      vx: (Math.random() - 0.5) * 9,
      vy: (Math.random() - 0.5) * 6,
      phase: Math.random() * Math.PI * 2,
      hue: Math.random() > 0.35 ? 'rgba(186, 230, 253,' : 'rgba(253, 230, 178,'
    }));
  }

  function drawScene6Frame(dtSec, nowSec, reduced) {
    const canvas = getEl('scene6-particles-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    const rectW = canvas.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1280);
    const rectH = canvas.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 720);
    if (canvas.width !== Math.round(rectW * dpr) || canvas.height !== Math.round(rectH * dpr)) {
      canvas.width = Math.round(rectW * dpr);
      canvas.height = Math.round(rectH * dpr);
      seedGardenCanvas(rectW, rectH);
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, rectW, rectH);

    // Subtle stars
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const tw = reduced ? 1 : 0.65 + 0.35 * Math.sin(nowSec * s.speed + s.phase);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(224, 242, 254, ${(s.alpha * tw).toFixed(3)})`;
      ctx.fill();
    }

    // Drifting fireflies & soft pinwheel swirl response
    const cx = rectW * 0.5;
    const cy = rectH * 0.5;
    for (let i = 0; i < fireflies.length; i++) {
      const m = fireflies[i];
      if (!reduced) {
        m.x += (m.vx + Math.sin(nowSec * 0.55 + m.phase) * 5) * dtSec;
        m.y += (m.vy + Math.cos(nowSec * 0.45 + m.phase) * 4) * dtSec;
        if (swirlEnergy > 0.02) {
          const dx = cx - m.x;
          const dy = cy - m.y;
          m.x += (-dy * 0.05 + dx * 0.02) * swirlEnergy * dtSec;
          m.y += (dx * 0.05 + dy * 0.02) * swirlEnergy * dtSec;
        }
        if (m.x < -12) m.x = rectW + 12;
        if (m.x > rectW + 12) m.x = -12;
        if (m.y < rectH * 0.25) m.y = rectH - 12;
        if (m.y > rectH + 12) m.y = rectH * 0.28;
      }

      const glowA = reduced ? 0.5 : (0.34 + 0.5 * (0.5 + 0.5 * Math.sin(nowSec * 1.4 + m.phase)));
      const rad = m.r * (1 + swirlEnergy * 0.28);
      const grad = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, rad * 3.2);
      grad.addColorStop(0, `${m.hue}${glowA.toFixed(3)})`);
      grad.addColorStop(1, `${m.hue}0)`);
      ctx.beginPath();
      ctx.arc(m.x, m.y, rad * 3.2, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
    }

    ctx.restore();

    // Rotate little blue pinwheel peacefully in evening breeze
    if (!reduced) {
      const rotor = getEl('scene6-pinwheel-rotor');
      if (rotor) {
        const baseSpeed = 16; // serene calm degrees/sec
        rotorAngle = (rotorAngle + (baseSpeed + boostVelocity) * dtSec) % 360;
        rotor.style.transform = `rotate(${rotorAngle.toFixed(2)}deg)`;
      }
      boostVelocity = Math.max(0, boostVelocity - 42 * dtSec);
      swirlEnergy = Math.max(0, swirlEnergy - 0.65 * dtSec);
    }
  }

  function startGardenLoop() {
    if (frameId || typeof requestAnimationFrame !== 'function') return;
    lastFrameTs = performance.now();
    const reduced = prefersReducedMotion();
    if (reduced) {
      drawScene6Frame(0, performance.now() / 1000, true);
      return;
    }
    const tick = (now) => {
      if (!isOpen) return;
      const dtSec = Math.min((now - lastFrameTs) / 1000, 0.1);
      lastFrameTs = now;
      drawScene6Frame(dtSec, now / 1000, false);
      frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);
  }

  function stopGardenLoop() {
    if (frameId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(frameId);
    }
    frameId = null;
  }

  // -------------------------------------------------------------------------
  // INTERACTIONS (GENTLE BREEZE ON PINWHEEL & KEEPING SANCTUARY SHIMMER)
  // -------------------------------------------------------------------------
  function nudgePinwheelBreeze() {
    if (!isOpen) return false;
    boostVelocity = Math.min(82, boostVelocity + 44);
    swirlEnergy = 1;
    const actor = getEl('scene6-pinwheel-actor');
    if (actor) {
      actor.classList.add('is-breezed');
      setTimeout(() => actor.classList.remove('is-breezed'), 900);
    }
    playGentleBreezeFlutter();
    return true;
  }

  function nudgeLetterSanctuary() {
    if (!isOpen) return false;
    swirlEnergy = Math.max(swirlEnergy, 0.75);
    const letterCard = getEl('scene6-kept-letter');
    if (letterCard) {
      letterCard.classList.add('is-glowing');
      setTimeout(() => letterCard.classList.remove('is-glowing'), 900);
    }
    playSoftClosingChime([523.25, 659.25, 783.99], 0.022, 2.2);
    return true;
  }

  // -------------------------------------------------------------------------
  // 4-STAGE CLOSING CINEMATIC TIMELINE & REPLAY
  // Tahap A: The Quiet Garden
  // Tahap B: The Letter Remains
  // Tahap C: A Gentle Moment
  // Tahap D: The Final Frame
  // -------------------------------------------------------------------------
  function resetStageClasses() {
    const overlay = getEl('birthday-scene6-overlay');
    if (overlay) {
      overlay.classList.remove(
        'phase-garden-quiet',
        'phase-letter-remains',
        'phase-gentle-moment',
        'phase-final-frame',
        'phase-ready'
      );
    }
    boostVelocity = 0;
    swirlEnergy = 0;
  }

  function playSequence() {
    clearSequenceTimers();
    resetStageClasses();
    const overlay = getEl('birthday-scene6-overlay');
    if (!overlay) return;

    const timeline = [
      { delay: 180, cls: 'phase-garden-quiet' },
      { delay: 1350, cls: 'phase-letter-remains', onEnter: () => playSoftClosingChime([523.25, 659.25], 0.018, 2.4) },
      { delay: 2650, cls: 'phase-gentle-moment' },
      { delay: 3900, cls: 'phase-final-frame' },
      { delay: 4650, cls: 'phase-ready' }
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
    if (onShowToast) onShowToast('↻ Memutar ulang Scene 6: The Letter Awaits...');
    return true;
  }

  function updateAuthorBar(currentStatus = 'Not Started') {
    const overlay = getEl('birthday-scene6-overlay');
    const bar = getEl('scene6-author-bar');
    const select = getEl('scene6-author-status-select');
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
      soundtrack.enterScene(SCENE6_ID);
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

    const overlay = getEl('birthday-scene6-overlay');
    if (overlay) {
      overlay.classList.add('active');
      overlay.setAttribute('aria-hidden', 'false');
    }

    isOpen = true;
    updateAudioUi();
    updateAuthorBar(currentStatus);
    startGardenLoop();
    playSequence();
    return true;
  }

  function close() {
    isOpen = false;
    clearSequenceTimers();
    stopGardenLoop();
    stopAmbienceAudio();
    if (soundtrack) {
      soundtrack.exitScene(SCENE6_ID);
    }
    resetStageClasses();
    const overlay = getEl('birthday-scene6-overlay');
    if (overlay) {
      overlay.classList.remove('active');
      overlay.setAttribute('aria-hidden', 'true');
    }
  }

  async function handleRereadLetter() {
    if (!isOpen) return false;
    const savedAuthorMode = isAuthorPreviewMode;
    const savedAudio = isAudioEnabled;
    if (typeof onReopenLetter === 'function') {
      await onReopenLetter({ authorMode: savedAuthorMode, audioEnabled: savedAudio });
      return true;
    }
    return false;
  }

  function handleReturnToGarden() {
    close();
    if (typeof onReturnToGarden === 'function') {
      try { onReturnToGarden(); } catch (_) {}
    }
    return true;
  }

  function bindEvents() {
    getEl('btn-scene6-close')?.addEventListener('click', close);
    getEl('btn-scene6-close-stage')?.addEventListener('click', close);
    getEl('btn-scene6-audio')?.addEventListener('click', toggleAudio);
    getEl('btn-scene6-reread-letter')?.addEventListener('click', handleRereadLetter);
    getEl('btn-scene6-return-garden')?.addEventListener('click', handleReturnToGarden);
    getEl('btn-scene6-replay-author')?.addEventListener('click', replay);
    getEl('btn-scene6-close-author')?.addEventListener('click', close);
    getEl('btn-scene6-back-scene5-author')?.addEventListener('click', handleRereadLetter);

    getEl('scene6-author-status-select')?.addEventListener('change', (e) => {
      if (!isVerifiedAuthor()) return;
      const nextStatus = e.target.value;
      if (typeof onUpdateStatus === 'function') {
        onUpdateStatus(SCENE6_ID, 'status', nextStatus);
      }
    });

    const pwActor = getEl('scene6-pinwheel-actor');
    if (pwActor) {
      pwActor.addEventListener('click', nudgePinwheelBreeze);
      pwActor.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          nudgePinwheelBreeze();
        }
      });
    }

    const keptLetter = getEl('scene6-kept-letter');
    if (keptLetter) {
      keptLetter.addEventListener('click', nudgeLetterSanctuary);
      keptLetter.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          nudgeLetterSanctuary();
        }
      });
    }

    const stage = getEl('birthday-scene6-overlay');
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
    nudgePinwheelBreeze,
    nudgeLetterSanctuary,
    handleRereadLetter,
    handleReturnToGarden,
    isOpen: () => isOpen,
    isAudioEnabled: () => isAudioEnabled
  };
}
