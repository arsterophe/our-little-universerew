/**
 * OUR LITTLE UNIVERSE — ROYAN'S UNIVERSE: THE ENCHANTED ELVEN SANCTUARY (HOT 🎆)
 * Controller & Interactive Experience
 * Canonical Character: Royan
 * Canonical UID: swBN9XodDWRuHE5YbYmeoytrcAx2
 * Universe ID: hot (HOT)
 */

import {
  auth,
  getVerifiedCharacterKey,
  dbSubscribeStarMessages,
  dbFetchStarMessages,
  dbSubscribeLetters,
  dbFetchLetters
} from './firebase.js';
import { initGeckoSanctuary } from './gecko_sanctuary.js';
import {
  getCurrentUniverseState,
  updateElementState
} from './universe_state.js';
import {
  initHotBehindView,
  openBehindHot,
  closeBehindHot
} from './hot_behind_view.js';

export const HOT_TRACK_TITLE = 'HOT';
export const HOT_TRACK_ARTIST = 'SEVENTEEN';
export const HOT_TRACK_DISPLAY = 'HOT — SEVENTEEN';
export const HOT_AUDIO_URL = new URL('./Audio/HOT - Seventeen [LIRIK SUB INDO](MP3_160K).mp3', import.meta.url).href;

const GLOBAL_MUTE_STORAGE_KEY = 'olu_audio_muted';
const HOT_VOLUME_STORAGE_KEY = 'olu_hot_music_vol';

export const HOT_MOODS = {
  tenang: {
    id: 'tenang',
    label: 'Tenang',
    icon: '🌿',
    desc: 'Tenang dan damai di bawah naungan taman elven',
    songTitle: '♫ Elven Sanctuary Breeze ♫',
    roots: [261.63, 329.63, 392.00, 523.25]
  },
  bahagia: {
    id: 'bahagia',
    label: 'Bahagia',
    icon: '🌸',
    desc: 'Sedang merasa bahagia dan hangat',
    songTitle: '♫ Moonpetal Joy Bell ♫',
    roots: [293.66, 369.99, 440.00, 587.33]
  },
  bersemangat: {
    id: 'bersemangat',
    label: 'Bersemangat',
    icon: '🎆',
    desc: 'Penuh semangat dan energi di bawah rembulan ungu',
    songTitle: '♫ Celestial Lantern Glow ♫',
    roots: [329.63, 415.30, 493.88, 659.25]
  },
  santai: {
    id: 'santai',
    label: 'Santai',
    icon: '🍵',
    desc: 'Bersantai menikmati teh chamomile di Enchanted Gazebo',
    songTitle: '♫ Twilight Tea Nocturne ♫',
    roots: [261.63, 311.13, 392.00, 466.16]
  },
  fokus: {
    id: 'fokus',
    label: 'Fokus',
    icon: '🔮',
    desc: 'Menenangkan pikiran dan menjaga fokus diri',
    songTitle: '♫ Crystal Mirror Resonance ♫',
    roots: [293.66, 349.23, 440.00, 523.25]
  },
  lelah: {
    id: 'lelah',
    label: 'Lelah',
    icon: '🌙',
    desc: 'Butuh waktu istirahat sejenak bersama Kip',
    songTitle: '♫ Wisteria Lullaby ♫',
    roots: [220.00, 261.63, 329.63, 440.00]
  },
  rindu: {
    id: 'rindu',
    label: 'Rindu',
    icon: '💌',
    desc: 'Mengirim salam hangat untuk sahabat universe lain',
    songTitle: '♫ Starlit Elven Letters ♫',
    roots: [246.94, 293.66, 369.99, 493.88]
  },
  bersyukur: {
    id: 'bersyukur',
    label: 'Bersyukur',
    icon: '✨',
    desc: 'Bersyukur atas setiap momen tenang hari ini',
    songTitle: '♫ Sanctuary Gratitude Hymn ♫',
    roots: [261.63, 329.63, 392.00, 493.88]
  }
};

HOT_MOODS.peaceful = HOT_MOODS.tenang;
HOT_MOODS.happy = HOT_MOODS.bahagia;
HOT_MOODS.mischievous = HOT_MOODS.bersemangat;
HOT_MOODS.excited = HOT_MOODS.bersemangat;
HOT_MOODS.relaxed = HOT_MOODS.santai;
HOT_MOODS.calm = HOT_MOODS.tenang;
HOT_MOODS.tired = HOT_MOODS.lelah;
HOT_MOODS.grateful = HOT_MOODS.bersyukur;

export function initHotWorld(options = {}) {
  const {
    onShowToast,
    onTriggerSparkle,
    onPauseOtherAudio,
    onOpenBehind,
    onOpenResidence,
    onOpenGazebo,
    onNavigateStarMessages,
    onNavigateKotakPos
  } = options;
  const ROYAN_CANONICAL_UID = 'swBN9XodDWRuHE5YbYmeoytrcAx2';
  let activeUser = null;
  let unsubHotStarMessagesUnread = null;
  let unsubHotMailboxUnread = null;

  const geckoSanctuaryCtrl = typeof initGeckoSanctuary === 'function' ? initGeckoSanctuary({
    onShowToast,
    onTriggerSparkle,
    onSyncKipMood: (moodText) => {
      const sidePill = document.getElementById('hot-sidebar-pet-status');
      if (sidePill) sidePill.textContent = `🦎 Kip (${moodText})`;
    }
  }) : null;

  // DOM Elements
  const worldSection = document.getElementById('view-hot-world');
  const fxCanvas = document.getElementById('hot-fx-canvas');

  // Storage Keys Scoped to Royan's UID or Ephemeral Preview Mode
  let isPreviewMode = false;

  function getStorageKey(subKey) {
    return isPreviewMode
      ? `olu_hot_preview_temp_${subKey}`
      : `olu_hot_${subKey}_${ROYAN_CANONICAL_UID}`;
  }

  /* ==========================================================================
     1. SHARED OLU AUDIO CONTROLLER (HOT — SEVENTEEN, NO Autoplay)
        Reference Architecture: Lele (SHADOW) & Shared OLU Audio Sync
     ========================================================================== */
  let audioCtx = null;
  let isHotMusicActive = false;

  function readGlobalMute() {
    try {
      return localStorage.getItem(GLOBAL_MUTE_STORAGE_KEY) === 'true';
    } catch (_) {
      return false;
    }
  }

  function writeGlobalMute(muted) {
    try {
      localStorage.setItem(GLOBAL_MUTE_STORAGE_KEY, muted ? 'true' : 'false');
    } catch (_) { }
  }

  function readSavedVolume() {
    try {
      const raw = localStorage.getItem(HOT_VOLUME_STORAGE_KEY);
      if (raw !== null) {
        const parsed = parseFloat(raw);
        if (!Number.isNaN(parsed)) {
          return Math.max(0, Math.min(1, parsed));
        }
      }
    } catch (_) { }
    return 0.7;
  }

  let hotMusicVolume = readSavedVolume();
  let isHotMusicMuted = readGlobalMute();

  function getAudioContext() {
    if (!audioCtx && typeof window !== 'undefined') {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => { });
    }
    return audioCtx;
  }

  function playNote(freq, type = 'sine', duration = 1.8, gainLevel = 0.08) {
    if (isHotMusicMuted) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      gain.gain.setValueAtTime(gainLevel, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (_) { }
  }

  const hotAudioEl = document.getElementById('hot-mood-audio')
    || (typeof Audio === 'function' ? new Audio(HOT_AUDIO_URL) : null);

  function updateHotMusicUI() {
    const playerEl = document.getElementById('hot-music-player');
    const discEl = document.getElementById('hot-music-disc') || playerEl?.querySelector('.hot-music-disc');
    const playBtn = document.getElementById('btn-hot-music-play');
    const playIcon = document.getElementById('hot-play-icon');
    const titleEl = document.getElementById('hot-music-title');
    const subEl = document.getElementById('hot-music-sub');
    const muteBtn = document.getElementById('btn-hot-music-mute');
    const volSlider = document.getElementById('slider-hot-music-vol');
    const progressFill = document.getElementById('hot-music-progress-fill');
    const moodPlayBtn = document.getElementById('btn-hot-mood-play');
    const moodPlayIcon = document.getElementById('hot-mood-music-icon');
    const moodSongEl = document.getElementById('hot-mood-song');

    if (titleEl) {
      titleEl.textContent = HOT_TRACK_DISPLAY;
      titleEl.title = HOT_TRACK_DISPLAY;
    }
    if (subEl) {
      subEl.textContent = 'Enchanted Elven Sanctuary';
    }
    if (moodSongEl) {
      moodSongEl.textContent = `♫ ${HOT_TRACK_DISPLAY}`;
    }
    if (playerEl) {
      playerEl.classList.toggle('is-playing', isHotMusicActive);
    }
    if (discEl) {
      discEl.classList.toggle('is-playing', isHotMusicActive);
      discEl.classList.toggle('playing', isHotMusicActive);
    }
    if (playBtn) {
      playBtn.classList.toggle('is-playing', isHotMusicActive);
      playBtn.setAttribute('aria-pressed', isHotMusicActive ? 'true' : 'false');
      playBtn.title = isHotMusicActive
        ? `Jeda ${HOT_TRACK_DISPLAY}`
        : `Putar ${HOT_TRACK_DISPLAY}`;
    }
    if (playIcon) {
      playIcon.textContent = isHotMusicActive ? '⏸' : '▶';
    }
    if (moodPlayBtn) {
      moodPlayBtn.classList.toggle('is-playing', isHotMusicActive);
      moodPlayBtn.setAttribute('aria-pressed', isHotMusicActive ? 'true' : 'false');
      moodPlayBtn.title = isHotMusicActive
        ? `Jeda ${HOT_TRACK_DISPLAY}`
        : `Putar ${HOT_TRACK_DISPLAY}`;
    }
    if (moodPlayIcon) {
      moodPlayIcon.textContent = isHotMusicActive ? '⏸' : '▶';
    }
    if (muteBtn) {
      muteBtn.classList.toggle('is-muted', isHotMusicMuted || hotMusicVolume === 0);
      muteBtn.setAttribute('aria-pressed', isHotMusicMuted ? 'true' : 'false');
      muteBtn.textContent = (isHotMusicMuted || hotMusicVolume === 0)
        ? '🔇'
        : (hotMusicVolume <= 0.45 ? '🔉' : '🔊');
    }
    if (volSlider) {
      volSlider.value = isHotMusicMuted ? 0 : Math.round(hotMusicVolume * 100);
    }
    if (progressFill && hotAudioEl && Number.isFinite(hotAudioEl.duration) && hotAudioEl.duration > 0) {
      const pct = Math.max(0, Math.min(100, (hotAudioEl.currentTime / hotAudioEl.duration) * 100));
      progressFill.style.width = `${pct.toFixed(1)}%`;
    } else if (progressFill && !isHotMusicActive) {
      progressFill.style.width = '0%';
    }
  }

  function syncHotAudioProperties() {
    if (!hotAudioEl) {
      updateHotMusicUI();
      return;
    }
    if (!hotAudioEl.src) {
      hotAudioEl.src = HOT_AUDIO_URL;
    }
    hotAudioEl.loop = true;
    hotAudioEl.autoplay = false;
    hotAudioEl.muted = Boolean(isHotMusicMuted);
    hotAudioEl.volume = isHotMusicMuted ? 0 : hotMusicVolume;
    updateHotMusicUI();
  }

  function pauseHotMusic({ silent = true } = {}) {
    isHotMusicActive = false;
    if (hotAudioEl && !hotAudioEl.paused) {
      try {
        hotAudioEl.pause();
      } catch (_) { }
    }
    updateHotMusicUI();
    if (!silent && onShowToast) {
      onShowToast(`⏸ ${HOT_TRACK_DISPLAY} dijeda 🌿`);
    }
  }

  async function playHotMusic({ silent = false } = {}) {
    isHotMusicMuted = readGlobalMute();
    syncHotAudioProperties();

    if (typeof onPauseOtherAudio === 'function') {
      try { onPauseOtherAudio(); } catch (_) { }
    }
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      try {
        window.dispatchEvent(new CustomEvent('olu:universe-bgm-start', {
          detail: { source: 'hot-mood' }
        }));
      } catch (_) { }
    }

    if (!hotAudioEl) return false;
    if (!hotAudioEl.src) {
      hotAudioEl.src = HOT_AUDIO_URL;
    }

    isHotMusicActive = true;
    updateHotMusicUI();

    try {
      const playPromise = hotAudioEl.play();
      if (playPromise && typeof playPromise.then === 'function') {
        await playPromise;
      }
      if (!silent && onShowToast) {
        if (isHotMusicMuted || hotMusicVolume === 0) {
          onShowToast(`🔇 Audio sedang bisu (Mute) · ${HOT_TRACK_DISPLAY}`);
        } else {
          onShowToast(`♫ Memutar: ${HOT_TRACK_DISPLAY} 🌿`);
        }
      }
      return true;
    } catch (err) {
      isHotMusicActive = false;
      updateHotMusicUI();
      if (!silent && onShowToast) {
        onShowToast(`🌿 Klik tombol Putar untuk mendengarkan ${HOT_TRACK_DISPLAY}`);
      }
      console.warn('HOT audio playback prevented or unavailable:', err);
      return false;
    }
  }

  function toggleHotMusic() {
    if (isHotMusicActive) {
      pauseHotMusic({ silent: false });
    } else {
      playHotMusic({ silent: false });
    }
  }

  function setHotMusicVolume(nextVol, { persist = true } = {}) {
    const clamped = Math.max(0, Math.min(1, Number(nextVol)));
    hotMusicVolume = Number.isNaN(clamped) ? 0.7 : clamped;
    if (hotMusicVolume > 0 && isHotMusicMuted) {
      isHotMusicMuted = false;
      writeGlobalMute(false);
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        try {
          window.dispatchEvent(new CustomEvent('olu:audio-muted-change', {
            detail: { muted: false, source: 'hot-mood' }
          }));
        } catch (_) { }
      }
    }
    if (persist) {
      try { localStorage.setItem(HOT_VOLUME_STORAGE_KEY, String(hotMusicVolume)); } catch (_) { }
    }
    syncHotAudioProperties();
  }

  function setHotMusicMuted(nextMuted, { persist = true, notify = true } = {}) {
    isHotMusicMuted = Boolean(nextMuted);
    if (persist) {
      writeGlobalMute(isHotMusicMuted);
    }
    syncHotAudioProperties();
    if (notify && typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      try {
        window.dispatchEvent(new CustomEvent('olu:audio-muted-change', {
          detail: { muted: isHotMusicMuted, source: 'hot-mood' }
        }));
      } catch (_) { }
    }
    return isHotMusicMuted;
  }

  function toggleHotMusicMute() {
    const next = setHotMusicMuted(!isHotMusicMuted, { persist: true, notify: true });
    if (onShowToast) {
      onShowToast(next
        ? `🔇 Audio HOT dibisukan (${HOT_TRACK_DISPLAY})`
        : `🔊 Audio HOT aktif (${HOT_TRACK_DISPLAY})`);
    }
    return next;
  }

  function syncHotAudioMutePreference() {
    isHotMusicMuted = readGlobalMute();
    syncHotAudioProperties();
  }

  if (hotAudioEl) {
    hotAudioEl.preload = 'none';
    hotAudioEl.loop = true;
    hotAudioEl.autoplay = false;
    hotAudioEl.src = HOT_AUDIO_URL;
    hotAudioEl.addEventListener('play', () => {
      isHotMusicActive = true;
      updateHotMusicUI();
    });
    hotAudioEl.addEventListener('pause', () => {
      if (isHotMusicActive) {
        isHotMusicActive = false;
        updateHotMusicUI();
      }
    });
    hotAudioEl.addEventListener('timeupdate', updateHotMusicUI);
    hotAudioEl.addEventListener('ended', () => {
      if (!hotAudioEl.loop) {
        isHotMusicActive = false;
        updateHotMusicUI();
      }
    });
    syncHotAudioProperties();
  }

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('olu:universe-bgm-start', (e) => {
      if (e?.detail?.source && e.detail.source !== 'hot-mood') {
        pauseHotMusic({ silent: true });
      }
    });
    window.addEventListener('olu:audio-muted-change', (e) => {
      if (e?.detail?.source !== 'hot-mood') {
        syncHotAudioMutePreference();
      }
    });
    window.addEventListener('storage', (e) => {
      if (e?.key === GLOBAL_MUTE_STORAGE_KEY) {
        syncHotAudioMutePreference();
      }
    });
  }

  const updateMusicUI = updateHotMusicUI;
  const toggleMusic = toggleHotMusic;

  /* ==========================================================================
     2. CANVAS FX (Floating Fireflies, Falling Petals, Butterflies & Stardust)
     ========================================================================== */
  let animFrameId = null;
  let particles = [];

  function initParticles() {
    if (!fxCanvas) return;
    particles = [];
    const width = fxCanvas.width = window.innerWidth;
    const height = fxCanvas.height = window.innerHeight;

    // Fireflies & Stardust
    for (let i = 0; i < 40; i++) {
      particles.push({
        type: 'firefly',
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 2 + 1,
        color: Math.random() > 0.4 ? 'rgba(192, 132, 252, ' : 'rgba(253, 224, 71, ',
        alpha: Math.random() * 0.7 + 0.3,
        speedX: (Math.random() - 0.5) * 0.45,
        speedY: (Math.random() - 0.5) * 0.35,
        pulseSpeed: Math.random() * 0.025 + 0.015
      });
    }

    // Drifting Blossom Petals
    for (let i = 0; i < 20; i++) {
      particles.push({
        type: 'petal',
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 5 + 4,
        angle: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.02,
        speedX: Math.random() * 0.4 + 0.2,
        speedY: Math.random() * 0.5 + 0.35,
        color: Math.random() > 0.5 ? 'rgba(244, 114, 182, 0.65)' : 'rgba(216, 180, 254, 0.65)'
      });
    }

    // Ethereal Butterflies
    for (let i = 0; i < 6; i++) {
      particles.push({
        type: 'butterfly',
        x: Math.random() * width,
        y: Math.random() * height,
        wingPhase: Math.random() * Math.PI * 2,
        wingSpeed: 0.15 + Math.random() * 0.1,
        speedX: (Math.random() - 0.5) * 0.8,
        speedY: (Math.random() - 0.5) * 0.5,
        color: 'rgba(233, 213, 255, 0.8)'
      });
    }
  }

  function renderParticles() {
    if (!fxCanvas) return;
    const ctx = fxCanvas.getContext('2d');
    if (!ctx) return;
    const width = fxCanvas.width;
    const height = fxCanvas.height;

    ctx.clearRect(0, 0, width, height);

    particles.forEach(p => {
      if (p.type === 'firefly') {
        p.x += p.speedX;
        p.y += p.speedY;
        p.alpha += Math.sin(Date.now() * p.pulseSpeed) * 0.015;
        p.alpha = Math.max(0.15, Math.min(0.9, p.alpha));

        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `${p.color}${p.alpha})`;
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#c084fc';
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (p.type === 'petal') {
        p.x += p.speedX;
        p.y += p.speedY;
        p.angle += p.rotSpeed;

        if (p.y > height) { p.y = -10; p.x = Math.random() * width; }
        if (p.x > width) p.x = 0;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 6;
        ctx.shadowColor = '#f472b6';
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'butterfly') {
        p.x += p.speedX;
        p.y += p.speedY;
        p.wingPhase += p.wingSpeed;

        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        ctx.save();
        ctx.translate(p.x, p.y);
        const wingSpan = Math.abs(Math.sin(p.wingPhase)) * 8 + 2;
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 12;
        ctx.shadowColor = '#c084fc';
        // Left wing
        ctx.beginPath();
        ctx.ellipse(-wingSpan / 2, 0, wingSpan / 2, 5, -0.2, 0, Math.PI * 2);
        ctx.fill();
        // Right wing
        ctx.beginPath();
        ctx.ellipse(wingSpan / 2, 0, wingSpan / 2, 5, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    });

    animFrameId = requestAnimationFrame(renderParticles);
  }

  /* ==========================================================================
     3. MODAL MANAGEMENT & PERSISTENCE ENGINE
     ========================================================================== */
  function openModal(modalId) {
    closeAllModals();
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      if (onTriggerSparkle) onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 2);
    }
  }

  function closeAllModals() {
    document.querySelectorAll('.hot-modal-overlay').forEach(m => {
      m.classList.remove('open');
      m.setAttribute('aria-hidden', 'true');
    });
  }

  /* --- 1. Elven Residence --- */
  function initResidence() {
    const key = getStorageKey('residence');
    const defaultData = {
      atmosphere: 'Cozy Warm Lantern',
      decor: 'Enchanted Moonlilies',
      diary: 'The gentle rain has stopped, and the stars are whispering through the wisteria leaves.'
    };
    let data = defaultData;
    try {
      const stored = localStorage.getItem(key);
      if (stored) data = { ...defaultData, ...JSON.parse(stored) };
    } catch (_) { }

    const atmoSelect = document.getElementById('hot-residence-atmo');
    const decorSelect = document.getElementById('hot-residence-decor');
    const diaryInput = document.getElementById('hot-residence-diary');
    if (atmoSelect) atmoSelect.value = data.atmosphere;
    if (decorSelect) decorSelect.value = data.decor;
    if (diaryInput) diaryInput.value = data.diary;

    const saveBtn = document.getElementById('btn-save-hot-residence');
    if (saveBtn) {
      saveBtn.onclick = () => {
        data.atmosphere = atmoSelect?.value || data.atmosphere;
        data.decor = decorSelect?.value || data.decor;
        data.diary = diaryInput?.value || data.diary;
        localStorage.setItem(key, JSON.stringify(data));
        if (onShowToast) {
          onShowToast(isPreviewMode
            ? '✨ [Preview Mode] Suasana Elven Residence disimpan sementara (tidak mengubah data Royan)'
            : '🏡 Suasana & dekorasi Elven Residence berhasil disimpan ✨');
        }
        closeAllModals();
      };
    }
  }

  /* --- 2. Celestial Observatory --- */
  function initObservatory() {
    const key = getStorageKey('astronomy');
    let logs = [
      { date: 'Malam Purnama', target: 'The Silver Stag Constellation', note: 'Pendaran bintang sangat jernih di dekat bulan.' },
      { date: 'Malam Sabit', target: 'Twin Moons Horizon', note: 'Cahaya violet menyelimuti cakrawala utara.' }
    ];
    try {
      const stored = localStorage.getItem(key);
      if (stored) logs = JSON.parse(stored);
    } catch (_) { }

    const renderLogs = () => {
      const listEl = document.getElementById('hot-astronomy-logs');
      if (!listEl) return;
      listEl.innerHTML = logs.map(l => `
        <div style="background:rgba(18,11,35,0.6); padding:0.55rem; border-radius:8px; border:1px solid rgba(192,132,252,0.2); margin-bottom:0.4rem;">
          <div style="display:flex; justify-content:space-between; font-weight:700; color:#34d399; font-size:0.75rem;">
            <span>🔭 ${l.target}</span>
            <span style="color:#c4b5fd;">${l.date}</span>
          </div>
          <p style="margin:0.25rem 0 0; color:#e2d4f8; font-size:0.72rem;">${l.note}</p>
        </div>
      `).join('');
    };
    renderLogs();

    const logBtn = document.getElementById('btn-log-hot-astronomy');
    if (logBtn) {
      logBtn.onclick = () => {
        const targets = ['The Lotus Star Cluster', 'Dragon of Starlight', 'The Silver Stag', 'Twin Moons Horizon'];
        const chosen = targets[Math.floor(Math.random() * targets.length)];
        const newEntry = {
          date: 'Hari ini',
          target: chosen,
          note: `Pengamatan teleskop: ${chosen} memancarkan spektrum violet berkilau di langit HOT.`
        };
        logs.unshift(newEntry);
        if (logs.length > 6) logs.pop();
        localStorage.setItem(key, JSON.stringify(logs));
        renderLogs();
        playNote(523.25, 'sine', 1.8, 0.09);
        if (onShowToast) {
          onShowToast(isPreviewMode
            ? `🔭 [Preview Mode] Catatan astronomi dicatat sementara: ${chosen}`
            : `🔭 Catatan astronomi baru ditambahkan: ${chosen} ✨`);
        }
      };
    }
  }

  function updateHotObservatoryBadge(unreadCount = 0) {
    const hotspotBtn = document.getElementById('btn-loc-hot-observatory');
    const hotspotBadge = document.getElementById('hot-observatory-unread-badge');
    const modalTag = document.getElementById('hot-observatory-modal-unread-count');

    if (hotspotBadge) {
      if (unreadCount > 0) {
        hotspotBadge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
        hotspotBadge.style.display = 'inline-flex';
        hotspotBtn?.classList.add('has-unread');
      } else {
        hotspotBadge.style.display = 'none';
        hotspotBtn?.classList.remove('has-unread');
      }
    }

    if (modalTag) {
      if (unreadCount > 0) {
        modalTag.textContent = `${unreadCount} pesan baru`;
        modalTag.style.display = 'inline-flex';
      } else {
        modalTag.style.display = 'none';
      }
    }
  }

  function subscribeHotStarMessagesUnread() {
    if (unsubHotStarMessagesUnread) {
      try { unsubHotStarMessagesUnread(); } catch (_) { }
      unsubHotStarMessagesUnread = null;
    }
    if (unsubHotMailboxUnread) {
      try { unsubHotMailboxUnread(); } catch (_) { }
      unsubHotMailboxUnread = null;
    }

    const currentUser = auth?.currentUser || activeUser;
    if (!currentUser || !currentUser.uid) {
      updateHotObservatoryBadge(0);
      return;
    }

    const countUnread = (stars = []) => (stars || []).filter(
      s => (s.recipientUid === currentUser.uid || (!s.recipientUid && (s.recipientCharacter === 'royan' || s.recipientCharacter === 'hot'))) && !s.read
    ).length;

    try {
      const cached = JSON.parse(localStorage.getItem(`olu_star_messages_${currentUser.uid}`) || '[]');
      updateHotObservatoryBadge(countUnread(cached));
    } catch (_) { }

    if (typeof dbSubscribeStarMessages === 'function') {
      unsubHotStarMessagesUnread = dbSubscribeStarMessages(
        currentUser,
        (stars) => updateHotObservatoryBadge(countUnread(stars)),
        () => {
          if (typeof dbFetchStarMessages === 'function') {
            dbFetchStarMessages(currentUser)
              .then(stars => updateHotObservatoryBadge(countUnread(stars)))
              .catch(() => { });
          }
        }
      );
    }
  }

  async function openHotStarMessages(e) {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    playNote(523.25, 0.5, 'sine', 0.08);
    if (onTriggerSparkle) {
      onTriggerSparkle(e?.clientX || window.innerWidth / 2, e?.clientY || window.innerHeight / 3);
    }

    closeAllModals();
    closeHotWorld();

    const currentAuthUser = auth?.currentUser || activeUser;
    const verifiedChar = currentAuthUser ? getVerifiedCharacterKey(currentAuthUser) : null;
    const targetChar = verifiedChar || 'royan';

    if (typeof onNavigateStarMessages === 'function') {
      await onNavigateStarMessages('hot');
    } else if (window.starMessagesController && typeof window.starMessagesController.openStarMessages === 'function') {
      window.starMessagesController.openStarMessages('hot', targetChar);
    } else if (typeof window.ensureStarMessagesController === 'function') {
      const ctrl = await window.ensureStarMessagesController();
      if (ctrl && typeof ctrl.openStarMessages === 'function') {
        ctrl.openStarMessages('hot', targetChar);
      }
    } else {
      const viewStar = document.getElementById('view-star-messages');
      if (viewStar) {
        viewStar.classList.add('active');
        viewStar.setAttribute('aria-hidden', 'false');
      }
    }
  }

  /* --- 3. Enchanted Gazebo --- */
  function initGazebo() {
    const teaSelect = document.getElementById('hot-gazebo-tea');
    const brewBtn = document.getElementById('btn-hot-gazebo-brew');
    if (brewBtn) {
      brewBtn.onclick = () => {
        const tea = teaSelect?.value || 'Moonlight Chamomile';
        playNote(392.00, 'sine', 1.6, 0.08);
        if (onShowToast) onShowToast(`🌸 Seduhan ${tea} hangat siap dinikmati di Enchanted Gazebo ☕✨`);
      };
    }
  }

  /* --- 4. Elven Mailbox (Integrated with Shared Kotak Pos / Firestore `letters`) --- */
  function updateHotMailboxBadge(unreadCount = 0) {
    const hotspotBtn = document.getElementById('btn-loc-hot-mailbox');
    const hotspotBadge = document.getElementById('hot-mailbox-unread-badge');
    const modalTag = document.getElementById('hot-mailbox-modal-unread-count');

    if (hotspotBadge) {
      if (unreadCount > 0) {
        hotspotBadge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
        hotspotBadge.style.display = 'inline-flex';
        hotspotBtn?.classList.add('has-unread');
      } else {
        hotspotBadge.style.display = 'none';
        hotspotBtn?.classList.remove('has-unread');
      }
    }

    if (modalTag) {
      if (unreadCount > 0) {
        modalTag.textContent = `${unreadCount} surat baru`;
        modalTag.style.display = 'inline-flex';
      } else {
        modalTag.style.display = 'none';
      }
    }
  }

  function subscribeHotMailboxUnread() {
    if (unsubHotMailboxUnread) {
      try { unsubHotMailboxUnread(); } catch (_) { }
      unsubHotMailboxUnread = null;
    }

    const currentUser = auth?.currentUser || activeUser;
    // Strict recipient isolation: only subscribe to Royan's unread count when authenticated as Royan
    if (!auth?.currentUser?.uid || !currentUser || currentUser.uid !== ROYAN_CANONICAL_UID) {
      updateHotMailboxBadge(0);
      return;
    }

    const countUnread = (letters = []) => (letters || []).filter(
      l => l.recipientUid === ROYAN_CANONICAL_UID && !l.deletedByRecipient && !l.read
    ).length;

    try {
      const cached = JSON.parse(localStorage.getItem(`olu_letters_${ROYAN_CANONICAL_UID}`) || '[]');
      updateHotMailboxBadge(countUnread(cached));
    } catch (_) { }

    if (typeof dbSubscribeLetters === 'function') {
      unsubHotMailboxUnread = dbSubscribeLetters(
        { uid: ROYAN_CANONICAL_UID },
        (letters) => updateHotMailboxBadge(countUnread(letters)),
        () => {
          if (typeof dbFetchLetters === 'function') {
            dbFetchLetters({ uid: ROYAN_CANONICAL_UID })
              .then(letters => updateHotMailboxBadge(countUnread(letters)))
              .catch(() => { });
          }
        }
      );
    }
  }

  async function openHotKotakPos(e, initialTab = 'inbox') {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    playNote(440.0, 'sine', 0.45, 0.07);
    if (onTriggerSparkle) {
      onTriggerSparkle(e?.clientX || window.innerWidth / 2, e?.clientY || window.innerHeight / 2);
    }

    closeAllModals();
    closeHotWorld();

    const currentAuthUser = auth?.currentUser || activeUser;
    const verifiedChar = currentAuthUser ? getVerifiedCharacterKey(currentAuthUser) : null;
    const targetChar = verifiedChar || 'royan';

    if (typeof onNavigateKotakPos === 'function') {
      await onNavigateKotakPos('hot', targetChar, initialTab);
    } else if (window.kotakPosController && typeof window.kotakPosController.openKotakPos === 'function') {
      window.kotakPosController.openKotakPos('hot', targetChar, initialTab);
    } else if (typeof window.ensureKotakPosController === 'function') {
      const ctrl = await window.ensureKotakPosController();
      if (ctrl && typeof ctrl.openKotakPos === 'function') {
        ctrl.openKotakPos('hot', targetChar, initialTab);
      }
    } else {
      const kotakView = document.getElementById('view-kotak-pos');
      if (kotakView) {
        kotakView.classList.add('active');
        kotakView.setAttribute('aria-hidden', 'false');
      }
    }

    if (onShowToast) onShowToast('💌 Membuka Elven Mailbox (Kotak Pos HOT) ✧');
  }

  function initMailbox() {
    const openMsgBtn = document.getElementById('btn-hot-open-messages');
    if (openMsgBtn) {
      openMsgBtn.onclick = (e) => {
        openHotKotakPos(e, 'inbox');
      };
    }
  }

  /* --- 5. Gecko Sanctuary --- */
  function initGecko() {
    const key = getStorageKey('gecko');
    let gecko = {
      name: 'Kip',
      hunger: 'Kenyang (92%)',
      mood: 'Happy & Basking 🌿',
      temp: '26°C (Ideal)'
    };
    try {
      const stored = localStorage.getItem(key);
      if (stored) gecko = JSON.parse(stored);
    } catch (_) { }

    const updateUI = () => {
      const hEl = document.getElementById('hot-gecko-hunger');
      const mEl = document.getElementById('hot-gecko-mood');
      const tEl = document.getElementById('hot-gecko-temp');
      const sidePill = document.getElementById('hot-sidebar-pet-status');
      if (hEl) hEl.textContent = gecko.hunger;
      if (mEl) mEl.textContent = gecko.mood;
      if (tEl) tEl.textContent = gecko.temp;
      if (sidePill) sidePill.textContent = `🦎 Kip (${gecko.mood})`;
    };
    updateUI();

    const feedBtn = document.getElementById('btn-hot-gecko-feed');
    if (feedBtn) {
      feedBtn.onclick = () => {
        gecko.hunger = 'Kenyang (100%)';
        gecko.mood = 'Sangat Senang 🥰';
        playNote(349.23, 'sine', 1.2, 0.08);
        localStorage.setItem(key, JSON.stringify(gecko));
        updateUI();
        if (onShowToast) {
          onShowToast(isPreviewMode
            ? '🦎 [Preview Mode] Kip menikmati camilan sementara ✨'
            : '🦎 Kip menikmati camilan jangkrik manis & madu buah! ✨');
        }
      };
    }

    const mistBtn = document.getElementById('btn-hot-gecko-mist');
    if (mistBtn) {
      mistBtn.onclick = () => {
        gecko.temp = '25°C (Lembap & Nyaman)';
        playNote(293.66, 'sine', 1.0, 0.07);
        localStorage.setItem(key, JSON.stringify(gecko));
        updateUI();
        if (onShowToast) {
          onShowToast(isPreviewMode
            ? '💧 [Preview Mode] Terrarium disemprot embun sementara 🌿'
            : '💧 Terrarium disemprot embun lembut yang menyegarkan 🌿');
        }
      };
    }
  }

  /* --- Mood System (Aligned with Lele's SHADOW Mood System + Shared Universe State) --- */
  let currentHotMoodKey = 'tenang';

  function resolveHotMoodUid(explicitUid = null) {
    if (explicitUid) return explicitUid;
    if (isPreviewMode) return 'preview_temp';
    const curAuth = auth?.currentUser;
    if (curAuth?.uid && getVerifiedCharacterKey(curAuth) === 'royan') {
      return curAuth.uid;
    }
    return activeUser?.uid || ROYAN_CANONICAL_UID;
  }

  function applyHotMood(moodKey, saveToState = true, customUser = null) {
    const normalized = String(moodKey || 'tenang').toLowerCase().trim().split(' ')[0];
    const moodData = HOT_MOODS[moodKey] || HOT_MOODS[normalized] || HOT_MOODS.tenang;
    currentHotMoodKey = moodData.id;

    // 1. Update Mood Card UI
    const iconEl = document.getElementById('hot-mood-icon');
    const textEl = document.getElementById('hot-mood-text');
    const songEl = document.getElementById('hot-mood-song');
    if (iconEl) iconEl.textContent = moodData.icon;
    if (textEl) textEl.textContent = moodData.label;
    if (songEl) songEl.textContent = `♫ ${HOT_TRACK_DISPLAY}`;

    // 2. Update Profile Sidebar Badge
    const badge = document.getElementById('hot-profile-mood');
    if (badge) badge.textContent = `${moodData.label} ${moodData.icon}`;

    // 3. Update active picker pills
    document.querySelectorAll('.hot-mood-option-pill, .hot-mood-pill').forEach(pill => {
      const pMood = pill.getAttribute('data-mood');
      const isActive = (pMood === moodData.id || pMood === `${moodData.label} ${moodData.icon}`);
      pill.classList.toggle('active', isActive);
      pill.setAttribute('aria-checked', isActive ? 'true' : 'false');
    });

    if (saveToState) {
      const uid = resolveHotMoodUid(customUser?.uid);
      const storageKey = isPreviewMode ? 'olu_hot_preview_temp_mood' : `olu_hot_mood_${uid}`;
      try {
        localStorage.setItem(storageKey, moodData.id);
      } catch (_) { }

      // Persist to shared Firestore universe_states only if authenticated as Royan & not preview mode
      try {
        const curState = getCurrentUniverseState();
        const curChar = String(curState?.characterKey || '').toLowerCase();
        const verifiedChar = auth?.currentUser ? getVerifiedCharacterKey(auth.currentUser) : null;
        if (!isPreviewMode && (verifiedChar === 'royan' || curChar === 'royan' || curChar === 'hot')) {
          updateElementState('gazebo', { mood: moodData.id });
        }
      } catch (_) { }

      // Record Mood History
      try {
        const histKey = isPreviewMode ? 'olu_hot_preview_temp_mood_history' : `olu_hot_mood_history_${uid}`;
        const raw = localStorage.getItem(histKey);
        let hist = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(hist)) hist = [];
        hist.unshift({
          mood: moodData.id,
          label: moodData.label,
          icon: moodData.icon,
          songTitle: moodData.songTitle,
          date: new Date().toISOString().split('T')[0],
          time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
        });
        localStorage.setItem(histKey, JSON.stringify(hist.slice(0, 40)));
      } catch (_) { }

      // Gentle chord & feedback
      (moodData.roots || [261.63, 329.63, 392.0]).slice(0, 3).forEach((freq, idx) => {
        setTimeout(() => playNote(freq, 'sine', 1.2, 0.05), idx * 55);
      });

      if (onShowToast) {
        onShowToast(
          isPreviewMode
            ? `✨ [Preview Mode] Mood Royan: ${moodData.label} ${moodData.icon} (sementara)`
            : `✨ Suasana hati Royan diperbarui: ${moodData.label} ${moodData.icon} — Tersimpan`
        );
      }
    }
  }

  function restoreHotMood(explicitUid = null) {
    const uid = resolveHotMoodUid(explicitUid);
    let savedMood = null;

    // 1. Check active shared universe_state if bound to Royan
    if (!isPreviewMode) {
      try {
        const state = getCurrentUniverseState();
        const cKey = String(state?.characterKey || '').toLowerCase();
        if ((cKey === 'royan' || cKey === 'hot') && state?.elements?.gazebo?.mood) {
          savedMood = state.elements.gazebo.mood;
        }
      } catch (_) { }
    }

    // 2. Fallback to UID-scoped localStorage (or preview key)
    if (!savedMood) {
      try {
        const storageKey = isPreviewMode ? 'olu_hot_preview_temp_mood' : `olu_hot_mood_${uid}`;
        savedMood = localStorage.getItem(storageKey);
      } catch (_) { }
    }

    applyHotMood(savedMood || 'tenang', false);
  }

  function toggleHotMoodPicker(forceOpen = null) {
    const optionsBar = document.getElementById('hot-mood-options-bar');
    const toggleBtn = document.getElementById('btn-toggle-hot-mood-picker');
    if (!optionsBar) return;
    const isOpen = forceOpen !== null ? Boolean(forceOpen) : !optionsBar.classList.contains('is-open');
    optionsBar.classList.toggle('is-open', isOpen);
    if (toggleBtn) toggleBtn.classList.toggle('is-active', isOpen);
  }

  function openHotMoodHistory() {
    const modal = document.getElementById('hot-mood-history-modal');
    const listEl = document.getElementById('hot-mood-history-list');
    if (listEl) {
      const uid = resolveHotMoodUid();
      const histKey = isPreviewMode ? 'olu_hot_preview_temp_mood_history' : `olu_hot_mood_history_${uid}`;
      let history = [];
      try {
        const raw = localStorage.getItem(histKey);
        if (raw) history = JSON.parse(raw);
      } catch (_) { }

      if (!Array.isArray(history) || history.length === 0) {
        listEl.innerHTML = `<div style="text-align:center; padding:1.5rem; color:#d8b4fe; font-size:0.84rem;">Belum ada riwayat mood tercatat.<br>Pilih mood Royan untuk mencatatnya.</div>`;
      } else {
        listEl.innerHTML = history.map(item => `
          <div class="hot-mood-history-item">
            <div class="hot-mood-hist-left">
              <span class="hot-mood-hist-icon">${item.icon || '🌿'}</span>
              <div>
                <div class="hot-mood-hist-label">${item.label || 'Tenang'}</div>
                <div class="hot-mood-hist-song">${item.songTitle || '♫ Elven Sanctuary Breeze ♫'}</div>
              </div>
            </div>
            <div class="hot-mood-hist-right">
              <div>${item.date || ''}</div>
              <div>${item.time || ''}</div>
            </div>
          </div>
        `).join('');
      }
    }
    if (modal) {
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
    }
  }

  function closeHotMoodHistory() {
    const modal = document.getElementById('hot-mood-history-modal');
    if (modal) {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
    }
  }

  function initMood() {
    restoreHotMood();

    document.querySelectorAll('.hot-mood-option-pill, .hot-mood-pill').forEach(pill => {
      pill.onclick = (e) => {
        e.stopPropagation();
        const selected = pill.getAttribute('data-mood');
        if (!selected) return;
        applyHotMood(selected, true);
        toggleHotMoodPicker(false);
        if (onTriggerSparkle) {
          const rect = pill.getBoundingClientRect();
          onTriggerSparkle(rect.left + rect.width / 2, rect.top + rect.height / 2);
        }
      };
    });

    const toggleTargets = [
      document.getElementById('hot-profile-mood'),
      document.getElementById('btn-toggle-hot-mood-picker'),
      document.getElementById('hot-mood-text'),
      document.getElementById('hot-mood-icon-wrap')
    ];
    toggleTargets.forEach(el => {
      if (el) {
        el.onclick = (e) => {
          e.stopPropagation();
          toggleHotMoodPicker();
        };
      }
    });

    const histBtn = document.getElementById('btn-hot-mood-history');
    if (histBtn) histBtn.onclick = (e) => { e.stopPropagation(); openHotMoodHistory(); };

    const histCloseBtn = document.getElementById('btn-close-hot-mood-history');
    if (histCloseBtn) histCloseBtn.onclick = closeHotMoodHistory;

    const histBackdrop = document.getElementById('hot-mood-history-backdrop');
    if (histBackdrop) histBackdrop.onclick = closeHotMoodHistory;

    const moodPlayBtn = document.getElementById('btn-hot-mood-play');
    if (moodPlayBtn) {
      moodPlayBtn.onclick = (e) => {
        e.stopPropagation();
        toggleHotMusic();
      };
    }

    document.addEventListener('click', (e) => {
      const container = document.getElementById('hot-mood-container');
      const profileMood = document.getElementById('hot-profile-mood');
      if (container && !container.contains(e.target) && (!profileMood || !profileMood.contains(e.target))) {
        toggleHotMoodPicker(false);
      }
    });
  }

  /* ==========================================================================
     4. EVENT LISTENERS WIRING
     ========================================================================== */
  function wireEvents() {
    // Hotspot button clicks
    const map = [
      { id: 'btn-loc-hot-residence', modal: 'hot-residence-modal' },
      { id: 'btn-loc-hot-observatory', modal: 'hot-observatory-modal' },
      { id: 'btn-loc-hot-gazebo', modal: 'hot-gazebo-modal' },
      { id: 'btn-loc-hot-mailbox', modal: 'hot-mailbox-modal' },
      { id: 'btn-loc-hot-gecko', modal: 'hot-gecko-modal' }
    ];

    map.forEach(item => {
      const btn = document.getElementById(item.id);
      if (btn) {
        if (item.id === 'btn-loc-hot-residence' && typeof onOpenResidence === 'function') {
          btn.addEventListener('click', (e) => {
            e.preventDefault();
            onOpenResidence();
          });
        } else if (item.id === 'btn-loc-hot-gecko' && geckoSanctuaryCtrl) {
          btn.addEventListener('click', (e) => {
            e.preventDefault();
            geckoSanctuaryCtrl.openGeckoSanctuary(isPreviewMode);
          });
        } else if (item.id === 'btn-loc-hot-gazebo' && typeof onOpenGazebo === 'function') {
          btn.addEventListener('click', (e) => {
            e.preventDefault();
            onOpenGazebo(activeUser, isPreviewMode);
          });
        } else if (item.id === 'btn-loc-hot-mailbox') {
          btn.addEventListener('click', (e) => {
            e.preventDefault();
            openHotKotakPos(e, 'inbox');
          });
        } else {
          btn.addEventListener('click', () => openModal(item.modal));
        }
      }
    });

    // Close buttons
    document.querySelectorAll('.hot-modal-close-btn').forEach(btn => {
      btn.addEventListener('click', closeAllModals);
    });

    // Observatory -> Shared Star Messages Launcher
    const openStarMsgBtn = document.getElementById('btn-hot-open-starmessages');
    if (openStarMsgBtn) {
      openStarMsgBtn.addEventListener('click', (e) => {
        openHotStarMessages(e);
      });
    }

    // Pet corner shortcut in sidebar
    const petShortcut = document.getElementById('hot-sidebar-pet-shortcut');
    if (petShortcut) {
      petShortcut.addEventListener('click', () => {
        if (geckoSanctuaryCtrl) geckoSanctuaryCtrl.openGeckoSanctuary(isPreviewMode);
        else openModal('hot-gecko-modal');
      });
    }

    // Collection button in bottom bar
    const colBtn = document.getElementById('btn-hot-collection');
    if (colBtn) {
      colBtn.addEventListener('click', () => openModal('hot-collection-modal'));
    }

    // Pet Corner button in bottom bar
    const petBottomBtn = document.getElementById('btn-hot-pet-corner');
    if (petBottomBtn) {
      petBottomBtn.addEventListener('click', () => {
        if (geckoSanctuaryCtrl) geckoSanctuaryCtrl.openGeckoSanctuary(isPreviewMode);
        else openModal('hot-gecko-modal');
      });
    }

    // Shared Music Player controls (HOT — SEVENTEEN)
    const playBtn = document.getElementById('btn-hot-music-play');
    if (playBtn) {
      playBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleHotMusic();
      });
    }

    const muteBtn = document.getElementById('btn-hot-music-mute');
    if (muteBtn) {
      muteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleHotMusicMute();
      });
    }

    const volSlider = document.getElementById('slider-hot-music-vol');
    if (volSlider) {
      volSlider.addEventListener('input', (e) => {
        e.stopPropagation();
        setHotMusicVolume(Number(e.target.value) / 100);
      });
    }

    // Automatically pause HOT music and close Behind overlay whenever #view-hot-world leaves active state
    if (worldSection && typeof MutationObserver === 'function') {
      const hotWorldObserver = new MutationObserver(() => {
        if (!worldSection.classList.contains('active')) {
          pauseHotMusic({ silent: true });
          closeBehindHot();
        }
      });
      hotWorldObserver.observe(worldSection, { attributes: true, attributeFilter: ['class'] });
    }

    // Back to Universes selection button (← Universes)
    const backUniversesBtn = document.getElementById('btn-hot-back-universes');
    if (backUniversesBtn) {
      backUniversesBtn.addEventListener('click', () => {
        closeHotWorld();
        if (typeof window.showUniversesView === 'function') {
          window.showUniversesView();
        } else {
          document.querySelectorAll('.view-section').forEach(v => v.classList.remove('active'));
          const pu = document.getElementById('view-private-universe');
          if (pu) pu.classList.add('active');
        }
      });
    }

    // Global navigation pills (if present)
    const navUniverses = document.getElementById('btn-hot-nav-universes');
    if (navUniverses) {
      navUniverses.addEventListener('click', () => {
        closeHotWorld();
        if (typeof window.showUniversesView === 'function') {
          window.showUniversesView();
        }
      });
    }

    const navCalendar = document.getElementById('btn-hot-nav-calendar');
    if (navCalendar) {
      navCalendar.addEventListener('click', () => {
        closeHotWorld();
        document.querySelectorAll('.view-section').forEach(v => v.classList.remove('active'));
        if (typeof options.onNavigateOrbit === 'function') {
          options.onNavigateOrbit('view-hot-world', 'royan');
        } else if (window.orbitController && typeof window.orbitController.openOrbit === 'function') {
          window.orbitController.openOrbit('view-hot-world', 'royan');
        } else {
          document.getElementById('view-orbit')?.classList.add('active');
        }
      });
    }

    const navStories = document.getElementById('btn-hot-nav-stories');
    if (navStories) {
      navStories.addEventListener('click', () => {
        closeHotWorld();
        if (window.storiesController && typeof window.storiesController.openStories === 'function') {
          window.storiesController.openStories();
        } else {
          document.querySelectorAll('.view-section').forEach(v => {
            v.classList.remove('active');
            v.setAttribute('aria-hidden', 'true');
          });
          const storiesView = document.getElementById('view-our-stories');
          if (storiesView) {
            storiesView.classList.add('active');
            storiesView.setAttribute('aria-hidden', 'false');
          }
        }
      });
    }

    const navBehind = document.getElementById('btn-hot-nav-behind');
    if (navBehind) {
      navBehind.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (typeof onOpenBehind === 'function') {
          onOpenBehind();
        } else if (hotBehindCtrl) {
          hotBehindCtrl.openBehindHot();
        } else {
          openBehindHot({ onShowToast, onTriggerSparkle });
        }
      });
    }

    const navPhotobooth = document.getElementById('btn-hot-nav-photobooth');
    if (navPhotobooth) {
      navPhotobooth.addEventListener('click', () => {
        closeHotWorld();
        if (typeof options.onNavigatePhotobooth === 'function') {
          options.onNavigatePhotobooth('view-hot-world', 'royan');
        } else if (window.photoboothController && typeof window.photoboothController.openPhotobooth === 'function') {
          window.photoboothController.openPhotobooth('view-hot-world', 'royan');
        }
      });
    }

    const navMessages = document.getElementById('btn-hot-nav-messages');
    if (navMessages) {
      navMessages.addEventListener('click', () => {
        closeHotWorld();
        document.querySelectorAll('.view-section').forEach(v => v.classList.remove('active'));
        document.getElementById('view-messages')?.classList.add('active');
      });
    }

    const navGames = document.getElementById('btn-hot-nav-games');
    if (navGames) {
      navGames.addEventListener('click', () => {
        closeHotWorld();
        document.querySelectorAll('.view-section').forEach(v => v.classList.remove('active'));
        document.getElementById('view-games')?.classList.add('active');
      });
    }

    const navGallery = document.getElementById('btn-hot-nav-gallery');
    const bottomGallery = document.getElementById('btn-hot-gallery');
    const openGalleryHandler = () => {
      closeHotWorld();
      document.querySelectorAll('.view-section').forEach(v => v.classList.remove('active'));
      const pbView = document.getElementById('view-photobooth') || document.getElementById('view-moments');
      if (pbView) pbView.classList.add('active');
    };
    if (navGallery) navGallery.addEventListener('click', openGalleryHandler);
    if (bottomGallery) bottomGallery.addEventListener('click', openGalleryHandler);

    window.addEventListener('resize', initParticles);
  }

  /* ==========================================================================
     5. LIFECYCLE (Open / Close)
     ========================================================================== */
  function openHotWorld(user = null, previewMode = false) {
    activeUser = user;
    isPreviewMode = Boolean(previewMode);

    const previewBadge = document.getElementById('hot-preview-badge');
    if (previewBadge) {
      previewBadge.style.display = isPreviewMode ? 'inline-flex' : 'none';
    }

    if (worldSection) {
      // Hide all other views first
      document.querySelectorAll('.view-section').forEach(v => {
        v.classList.remove('active');
        v.setAttribute('aria-hidden', 'true');
      });
      worldSection.classList.add('active');
      worldSection.setAttribute('aria-hidden', 'false');
    }

    initParticles();
    if (!animFrameId) {
      animFrameId = requestAnimationFrame(renderParticles);
    }

    // Initialize sub-modules
    initResidence();
    initObservatory();
    subscribeHotStarMessagesUnread();
    subscribeHotMailboxUnread();
    initGazebo();
    initMailbox();
    initGecko();
    initMood();
    syncHotAudioMutePreference();
    updateMusicUI();

    if (onShowToast) {
      if (isPreviewMode) {
        onShowToast("👁 PREVIEW MODE — Menjelajahi Royan's Universe (HOT 🎆) • Data aman terisolasi");
      } else {
        onShowToast("Selamat datang di Royan's Universe — HOT 🎆 The Enchanted Elven Sanctuary");
      }
    }
    if (onTriggerSparkle) {
      onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 2);
    }
  }

  function closeHotWorld() {
    closeAllModals();
    if (unsubHotStarMessagesUnread) {
      try { unsubHotStarMessagesUnread(); } catch (_) { }
      unsubHotStarMessagesUnread = null;
    }
    if (unsubHotMailboxUnread) {
      try { unsubHotMailboxUnread(); } catch (_) { }
      unsubHotMailboxUnread = null;
    }
    if (geckoSanctuaryCtrl) {
      geckoSanctuaryCtrl.closeGeckoSanctuary();
    }
    if (worldSection) {
      worldSection.classList.remove('active');
      worldSection.setAttribute('aria-hidden', 'true');
    }
    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
    pauseHotMusic({ silent: true });
    closeBehindHot();
  }

  // Initialize Behind the Hot (Enchanted Elven Sanctuary Memoir) sharing the single HOT audio controller
  const hotBehindCtrl = typeof initHotBehindView === 'function' ? initHotBehindView({
    onShowToast,
    onTriggerSparkle,
    audioController: {
      play: playHotMusic,
      pause: pauseHotMusic,
      toggle: toggleHotMusic,
      setVolume: setHotMusicVolume,
      toggleMute: toggleHotMusicMute,
      getStatus: () => ({
        isPlaying: isHotMusicActive,
        isMuted: isHotMusicMuted,
        volume: hotMusicVolume,
        trackTitle: HOT_TRACK_TITLE,
        trackArtist: HOT_TRACK_ARTIST,
        trackDisplay: HOT_TRACK_DISPLAY,
        audioUrl: HOT_AUDIO_URL,
        audioPaused: hotAudioEl ? hotAudioEl.paused : true
      })
    }
  }) : null;

  // Self-wire events
  wireEvents();

  return {
    openHotWorld,
    closeHotWorld,
    openBehindHot: () => (hotBehindCtrl ? hotBehindCtrl.openBehindHot() : openBehindHot({ onShowToast, onTriggerSparkle })),
    closeBehindHot,
    hotBehindController: hotBehindCtrl,
    openHotStarMessages,
    openHotKotakPos,
    updateHotObservatoryBadge,
    updateHotMailboxBadge,
    subscribeHotStarMessagesUnread,
    subscribeHotMailboxUnread,
    applyHotMood,
    getCurrentHotMood: () => currentHotMoodKey,
    restoreHotMood,
    toggleHotMoodPicker,
    openHotMoodHistory,
    playHotMusic,
    pauseHotMusic,
    toggleHotMusic,
    toggleMusic,
    setHotMusicVolume,
    setHotMusicMuted,
    toggleHotMusicMute,
    syncAudioMutePreference: syncHotAudioMutePreference,
    getMusicStatus: () => ({
      isPlaying: isHotMusicActive,
      isMuted: isHotMusicMuted,
      volume: hotMusicVolume,
      trackTitle: HOT_TRACK_TITLE,
      trackArtist: HOT_TRACK_ARTIST,
      trackDisplay: HOT_TRACK_DISPLAY,
      audioUrl: HOT_AUDIO_URL,
      audioPaused: hotAudioEl ? hotAudioEl.paused : true
    }),
    geckoSanctuaryController: geckoSanctuaryCtrl
  };
}

