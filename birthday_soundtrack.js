/**
 * ============================================================================
 * SHARED CINEMATIC EMOTIONAL SOUNDTRACK — SYMA'S BIRTHDAY PROJECT
 * PINWHEEL | "The Letter That Never Asked for a Reply"
 * ============================================================================
 * Single continuous soundtrack instance shared across all 6 scenes:
 * - Soft felt emotional piano (primary voice)
 * - Gentle warm cinematic strings pad (harmonic swell)
 * - Whisper-soft midnight breeze atmosphere
 *
 * Original copyright-free Web Audio composition (slow bittersweet A minor ->
 * F maj7 -> C -> G6 motif) that never restarts or duplicates across Scene 1..6
 * transitions, gently adapts mix clarity for Scene 5 reading, pauses PINWHEEL
 * BGM to avoid overlap, and honors `localStorage.olu_audio_muted`.
 * ============================================================================
 */

export const SOUNDTRACK_SCENE_PROFILES = Object.freeze({
  scene_1_quiet_midnight: { gainScale: 0.78, warmthHz: 980, label: 'The Quiet Midnight' },
  scene_2_little_pinwheel: { gainScale: 0.86, warmthHz: 1100, label: 'The Little Pinwheel' },
  scene_3_letter_arrives: { gainScale: 0.94, warmthHz: 1180, label: 'A Letter Arrives' },
  scene_4_letter_opens: { gainScale: 0.88, warmthHz: 1080, label: 'The Letter Opens' },
  scene_5_from_your_author: { gainScale: 0.66, warmthHz: 860, label: 'From Your Author' },
  scene_6_letter_awaits: { gainScale: 0.78, warmthHz: 960, label: 'The Letter Awaits' }
});

// 16-note slow bittersweet cinematic piano motif (A minor 9 -> Fmaj7 -> C -> G6, ~62 BPM)
const PIANO_MOTIF = [
  440.0,  // A4
  523.25, // C5
  659.25, // E5
  493.88, // B4
  349.23, // F4
  440.0,  // A4
  523.25, // C5
  392.0,  // G4
  261.63, // C4
  392.0,  // G4
  523.25, // C5
  440.0,  // A4
  392.0,  // G4
  493.88, // B4
  440.0,  // A4
  329.63  // E4
];

// Gentle warm string voicings stepping slowly every 4 piano beats
const STRING_CHORDS = [
  [220.0, 261.63, 329.63],  // A minor
  [174.61, 261.63, 329.63], // F major 7
  [196.0, 261.63, 329.63],  // C / G
  [196.0, 246.94, 293.66]   // G major
];

export function initBirthdaySoundtrack(options = {}) {
  const {
    onPauseBackgroundAudio = null,
    shouldStartMuted = null,
    externalTrackSrc = null,
    onStateChange = null
  } = options;

  let audioCtx = null;
  let masterGain = null;
  let warmthFilter = null;
  let stringVoices = null;
  let atmoNodes = null;
  let melodyTimer = null;
  let fadeOutStopTimer = null;
  let externalAudioEl = null;
  let gestureListenerAttached = false;

  const activeScenes = new Set();
  let currentSceneId = null;
  let isPlaying = false;
  let isMuted = readMutedPreference();
  let instanceCount = 0; // Increments strictly when starting from idle (never on transitions/replays)
  let motifStep = 0;
  let lastStartedTrackSrc = externalTrackSrc || null;

  function readMutedPreference() {
    if (typeof shouldStartMuted === 'function') {
      try { return Boolean(shouldStartMuted()); } catch (_) {}
    }
    try {
      if (typeof localStorage !== 'undefined') {
        return localStorage.getItem('olu_audio_muted') === 'true';
      }
    } catch (_) {}
    return false;
  }

  function writeMutedPreference(muted) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('olu_audio_muted', muted ? 'true' : 'false');
      }
    } catch (_) {}
  }

  function emitStateChange() {
    if (typeof onStateChange === 'function') {
      try {
        onStateChange({
          isPlaying,
          isMuted,
          currentSceneId,
          activeScenes: Array.from(activeScenes),
          instanceCount
        });
      } catch (_) {}
    }
  }

  function ensureAudioContext() {
    if (typeof window === 'undefined') return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    return audioCtx;
  }

  function attachAutoplayRecovery() {
    if (gestureListenerAttached || typeof document === 'undefined' || typeof document.addEventListener !== 'function') {
      return;
    }
    gestureListenerAttached = true;
    const recover = () => {
      gestureListenerAttached = false;
      document.removeEventListener('pointerdown', recover, true);
      document.removeEventListener('keydown', recover, true);
      if (!isPlaying || isMuted || activeScenes.size === 0) return;
      const ctx = ensureAudioContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().then(() => {
          if (isPlaying && !isMuted) {
            ensureWebAudioLayers();
          }
        }).catch(() => {});
      }
      if (externalAudioEl && externalAudioEl.paused) {
        externalAudioEl.play().catch(() => {});
      }
    };
    document.addEventListener('pointerdown', recover, { capture: true, once: true });
    document.addEventListener('keydown', recover, { capture: true, once: true });
  }

  function getSceneProfile(sceneId) {
    return SOUNDTRACK_SCENE_PROFILES[sceneId] || SOUNDTRACK_SCENE_PROFILES.scene_1_quiet_midnight;
  }

  function ensureMasterBus() {
    const ctx = ensureAudioContext();
    if (!ctx) return null;
    if (!masterGain || !warmthFilter) {
      warmthFilter = ctx.createBiquadFilter();
      warmthFilter.type = 'lowpass';
      const profile = getSceneProfile(currentSceneId);
      warmthFilter.frequency.setValueAtTime(profile.warmthHz, ctx.currentTime);

      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

      warmthFilter.connect(masterGain);
      masterGain.connect(ctx.destination);
    }
    return { ctx, masterGain, warmthFilter };
  }

  function playFeltPianoNote(freq) {
    if (!isPlaying || isMuted || activeScenes.size === 0) return;
    try {
      const bus = ensureMasterBus();
      if (!bus || bus.ctx.state === 'suspended') return;
      const { ctx, warmthFilter: dest } = bus;
      const now = ctx.currentTime;

      const bodyOsc = ctx.createOscillator();
      const overOsc = ctx.createOscillator();
      const overGain = ctx.createGain();
      const noteGain = ctx.createGain();

      bodyOsc.type = 'sine';
      bodyOsc.frequency.setValueAtTime(freq, now);

      overOsc.type = 'triangle';
      overOsc.frequency.setValueAtTime(freq * 2, now);
      overGain.gain.setValueAtTime(0.14, now);

      // Gentle felt attack + warm long lingering sustain
      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(0.052, now + 0.085);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 4.2);

      bodyOsc.connect(noteGain);
      overOsc.connect(overGain);
      overGain.connect(noteGain);
      noteGain.connect(dest);

      bodyOsc.start(now);
      overOsc.start(now);
      bodyOsc.stop(now + 4.35);
      overOsc.stop(now + 4.35);
    } catch (_) {}
  }

  function updateStringsChord(chordIndex) {
    if (!stringVoices || !audioCtx || audioCtx.state === 'suspended') return;
    const chord = STRING_CHORDS[chordIndex % STRING_CHORDS.length];
    const now = audioCtx.currentTime;
    stringVoices.voices.forEach((voice, idx) => {
      const targetFreq = chord[idx] || chord[0];
      try {
        voice.oscA.frequency.linearRampToValueAtTime(targetFreq - 0.35, now + 2.2);
        voice.oscB.frequency.linearRampToValueAtTime(targetFreq + 0.35, now + 2.2);
      } catch (_) {}
    });
  }

  function ensureWebAudioLayers() {
    const bus = ensureMasterBus();
    if (!bus) return;
    const { ctx, masterGain: busGain, warmthFilter: busFilter } = bus;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => attachAutoplayRecovery());
    }

    const now = ctx.currentTime;

    // Gentle cinematic strings pad (slow warm triad without beating harshly)
    if (!stringVoices) {
      const chord = STRING_CHORDS[Math.floor(motifStep / 4) % STRING_CHORDS.length];
      const stringGain = ctx.createGain();
      stringGain.gain.setValueAtTime(0.0001, now);
      stringGain.gain.linearRampToValueAtTime(0.016, now + 2.6);
      stringGain.connect(busFilter);

      const voices = chord.map(freq => {
        const oscA = ctx.createOscillator();
        const oscB = ctx.createOscillator();
        oscA.type = 'sine';
        oscB.type = 'triangle';
        oscA.frequency.setValueAtTime(freq - 0.35, now);
        oscB.frequency.setValueAtTime(freq + 0.35, now);

        const voiceGain = ctx.createGain();
        voiceGain.gain.setValueAtTime(0.32, now);
        oscA.connect(voiceGain);
        oscB.connect(voiceGain);
        voiceGain.connect(stringGain);
        oscA.start(now);
        oscB.start(now);
        return { oscA, oscB, voiceGain };
      });
      stringVoices = { stringGain, voices };
    }

    // Whisper-soft night atmosphere breeze bed
    if (!atmoNodes) {
      try {
        const sr = ctx.sampleRate || 44100;
        const len = sr * 3;
        const buf = ctx.createBuffer(1, len, sr);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          ch[i] = (Math.random() * 2 - 1) * 0.2;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(310, now);
        bp.Q.setValueAtTime(1.2, now);

        const atmoGain = ctx.createGain();
        atmoGain.gain.setValueAtTime(0.0026, now);

        src.connect(bp);
        bp.connect(atmoGain);
        atmoGain.connect(busFilter);
        src.start(now);
        atmoNodes = { src, atmoGain };
      } catch (_) {}
    }

    // Continuous emotional felt-piano motif timer (1 beat every ~1850ms)
    if (!melodyTimer) {
      if (ctx.state !== 'suspended') {
        playFeltPianoNote(PIANO_MOTIF[motifStep % PIANO_MOTIF.length]);
        motifStep++;
      }
      melodyTimer = setInterval(() => {
        if (!isPlaying || isMuted || activeScenes.size === 0) return;
        const note = PIANO_MOTIF[motifStep % PIANO_MOTIF.length];
        if (motifStep % 4 === 0) {
          updateStringsChord(Math.floor(motifStep / 4));
        }
        playFeltPianoNote(note);
        motifStep++;
      }, 1850);
    }

    const profile = getSceneProfile(currentSceneId);
    try {
      busFilter.frequency.linearRampToValueAtTime(profile.warmthHz, now + 1.2);
      busGain.gain.cancelScheduledValues(now);
      busGain.gain.setValueAtTime(Math.max(0.0001, busGain.gain.value || 0.0001), now);
      busGain.gain.linearRampToValueAtTime(isMuted ? 0.0001 : profile.gainScale, now + 1.8);
    } catch (_) {}
  }

  function applySceneDynamics(sceneId) {
    const profile = getSceneProfile(sceneId);
    if (externalAudioEl) {
      try {
        externalAudioEl.volume = isMuted ? 0 : Math.min(0.45, 0.36 * profile.gainScale);
      } catch (_) {}
    }
    if (!audioCtx || !masterGain || !warmthFilter) return;
    try {
      const now = audioCtx.currentTime;
      warmthFilter.frequency.linearRampToValueAtTime(profile.warmthHz, now + 1.4);
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value || 0.0001), now);
      masterGain.gain.linearRampToValueAtTime(isMuted ? 0.0001 : profile.gainScale, now + 1.4);
    } catch (_) {}
  }

  function startExternalTrackIfConfigured() {
    if (!lastStartedTrackSrc || typeof Audio === 'undefined') return;
    try {
      if (!externalAudioEl) {
        externalAudioEl = new Audio(lastStartedTrackSrc);
        externalAudioEl.loop = true;
      }
      const profile = getSceneProfile(currentSceneId);
      externalAudioEl.volume = isMuted ? 0 : Math.min(0.45, 0.36 * profile.gainScale);
      if (!isMuted && externalAudioEl.paused) {
        externalAudioEl.play().catch(() => attachAutoplayRecovery());
      }
    } catch (_) {}
  }

  function teardownNodes() {
    if (melodyTimer) {
      clearInterval(melodyTimer);
      melodyTimer = null;
    }
    if (stringVoices) {
      try {
        stringVoices.voices.forEach(v => {
          try { v.oscA.stop(); } catch (_) {}
          try { v.oscB.stop(); } catch (_) {}
        });
        stringVoices.stringGain.disconnect();
      } catch (_) {}
      stringVoices = null;
    }
    if (atmoNodes) {
      try { atmoNodes.src.stop(); } catch (_) {}
      try { atmoNodes.atmoGain.disconnect(); } catch (_) {}
      atmoNodes = null;
    }
    if (externalAudioEl) {
      try {
        externalAudioEl.pause();
        externalAudioEl.currentTime = 0;
      } catch (_) {}
      externalAudioEl = null;
    }
    if (masterGain && audioCtx) {
      try { masterGain.gain.setValueAtTime(0.0001, audioCtx.currentTime); } catch (_) {}
    }
  }

  function beginPlaybackFromIdle() {
    if (fadeOutStopTimer) {
      clearTimeout(fadeOutStopTimer);
      fadeOutStopTimer = null;
    }
    if (isMuted) return;

    // Ensure PINWHEEL & other universe BGM never overlap the Birthday Soundtrack
    if (typeof onPauseBackgroundAudio === 'function') {
      try { onPauseBackgroundAudio(); } catch (_) {}
    }
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      try { window.dispatchEvent(new CustomEvent('olu:universe-bgm-start', { detail: { source: 'birthday-soundtrack' } })); } catch (_) {}
    }

    if (!isPlaying) {
      isPlaying = true;
      instanceCount += 1;
    }

    if (lastStartedTrackSrc) {
      startExternalTrackIfConfigured();
    } else {
      ensureWebAudioLayers();
    }
    emitStateChange();
  }

  function stopPlayback({ fadeOutMs = 750 } = {}) {
    if (fadeOutStopTimer) {
      clearTimeout(fadeOutStopTimer);
      fadeOutStopTimer = null;
    }
    isPlaying = false;

    if (masterGain && audioCtx) {
      try {
        const now = audioCtx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value || 0.0001), now);
        masterGain.gain.linearRampToValueAtTime(0.0001, now + fadeOutMs / 1000);
      } catch (_) {}
    }
    if (externalAudioEl) {
      try { externalAudioEl.volume = 0; } catch (_) {}
    }

    if (fadeOutMs > 0 && typeof setTimeout === 'function' && masterGain) {
      fadeOutStopTimer = setTimeout(() => {
        fadeOutStopTimer = null;
        if (!isPlaying && activeScenes.size === 0) {
          teardownNodes();
        }
      }, fadeOutMs + 40);
    } else {
      teardownNodes();
    }
    emitStateChange();
  }

  // -------------------------------------------------------------------------
  // PUBLIC API FOR ALL 6 SCENES & WORKSHOP
  // -------------------------------------------------------------------------
  function enterScene(sceneId) {
    if (!sceneId) return;
    if (fadeOutStopTimer) {
      clearTimeout(fadeOutStopTimer);
      fadeOutStopTimer = null;
    }
    activeScenes.add(sceneId);
    currentSceneId = sceneId;

    // Re-sync initial mute state only when entering from complete idle
    if (!isPlaying && activeScenes.size === 1) {
      isMuted = readMutedPreference();
    }

    if (!isMuted) {
      if (!isPlaying) {
        beginPlaybackFromIdle();
      } else {
        // Already playing continuously: NEVER restart! Only balance mix gently for scene.
        if (typeof onPauseBackgroundAudio === 'function') {
          try { onPauseBackgroundAudio(); } catch (_) {}
        }
        applySceneDynamics(sceneId);
        emitStateChange();
      }
    } else {
      emitStateChange();
    }
  }

  function exitScene(sceneId) {
    if (sceneId) {
      activeScenes.delete(sceneId);
    }
    if (activeScenes.size === 0) {
      currentSceneId = null;
      stopPlayback({ fadeOutMs: 750 });
    } else {
      const remaining = Array.from(activeScenes);
      currentSceneId = remaining[remaining.length - 1];
      applySceneDynamics(currentSceneId);
      emitStateChange();
    }
  }

  function stopAll() {
    activeScenes.clear();
    currentSceneId = null;
    stopPlayback({ fadeOutMs: 0 });
  }

  function setMuted(nextMuted, { persist = true } = {}) {
    isMuted = Boolean(nextMuted);
    if (persist) {
      writeMutedPreference(isMuted);
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        try { window.dispatchEvent(new CustomEvent('olu:audio-muted-change', { detail: { muted: isMuted, source: 'birthday-soundtrack' } })); } catch (_) {}
      }
    }
    if (isMuted) {
      if (audioCtx && masterGain) {
        try {
          const now = audioCtx.currentTime;
          masterGain.gain.cancelScheduledValues(now);
          masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value || 0.0001), now);
          masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
        } catch (_) {}
      }
      if (externalAudioEl) {
        try { externalAudioEl.pause(); } catch (_) {}
      }
    } else if (activeScenes.size > 0) {
      beginPlaybackFromIdle();
    }
    emitStateChange();
    return isMuted;
  }

  function toggleMute() {
    return setMuted(!isMuted);
  }

  function setExternalTrack(src) {
    lastStartedTrackSrc = src || null;
    if (externalAudioEl) {
      try {
        externalAudioEl.pause();
        externalAudioEl = null;
      } catch (_) {}
    }
    if (isPlaying && !isMuted && lastStartedTrackSrc) {
      teardownNodes();
      startExternalTrackIfConfigured();
    }
  }

  return {
    enterScene,
    exitScene,
    stopAll,
    setMuted,
    toggleMute,
    setExternalTrack,
    getAudioContext: () => audioCtx,
    isPlaying: () => isPlaying && !isMuted && activeScenes.size > 0,
    hasActiveTrack: () => isPlaying && activeScenes.size > 0,
    isMuted: () => isMuted,
    getCurrentSceneId: () => currentSceneId,
    getActiveScenes: () => Array.from(activeScenes),
    getInstanceCount: () => instanceCount,
    getMotifStep: () => motifStep
  };
}
