/**
 * PINWHEEL — SYMA'S UNIVERSE: THE NINE TAILED SANCTUARY
 *
 * Full Interactive Controller:
 * 1. Web Audio API Music Player (Moonlight Whispers, Sakura Rainfall, Nine-Tailed Dream)
 * 2. Canvas FX (Sakura Petals, Fireflies, Starlight & Pond Swimming Fish)
 * 3. Interactive Fishing Pond Mini-Game with UID-bound persistence
 * 4. Locations modals: Residence, Observatory, Studio, Gazebo, Fishing Pond, Cat Garden, Mailbox
 * 5. Bottom action buttons: Gallery & Collection
 * 6. Top nav: Explore Universe, Story, Syma Profile & Settings
 */

import { auth, getVerifiedCharacterKey, CANONICAL_CHARACTERS, dbSubscribeLetters, dbFetchLetters } from './firebase.js';
import { getCurrentUniverseState, updateElementState } from './universe_state.js';
import { initCatGardenController } from './cat_garden.js';
import { initFishingPondController } from './fishing_pond.js';
import { initPinwheelGazeboView } from './pinwheel_gazebo_view.js';
import { initPinwheelPhotographyView } from './pinwheel_photography_view.js';
import { initPinwheelVisionStudioView } from './pinwheel_vision_studio_view.js';
import { initPinwheelResidenceView } from './pinwheel_residence_view.js';
import { initBirthdayWorkshopController } from './birthday_workshop.js';
import { initPinwheelAnnouncementController } from './pinwheel_announcement.js';
import {
  initPinwheelBehindView,
  openBehindPinwheel as openDedicatedBehindPinwheel,
  closeBehindPinwheel as closeDedicatedBehindPinwheel,
  stopPinwheelBehindVideo,
  stopBehindPinwheelVideo,
  pausePinwheelBehindVideo,
  pauseBehindPinwheelVideo,
  switchPinwheelBehindChapter
} from './pinwheel_behind_view.js';

// Default Syma UID (from Firebase Authentication)
const SYMA_CANONICAL_UID = 'Euc0JLt3kWMveUEIjBwXHfOfvQD3';

export const PINWHEEL_TRACK_TITLE = 'Pinwheel (바람개비)';
export const PINWHEEL_TRACK_ARTIST = 'SEVENTEEN VOCAL TEAM';
export const PINWHEEL_TRACK_DISPLAY = '♫ Pinwheel (바람개비) — SEVENTEEN VOCAL TEAM';
export const PINWHEEL_AUDIO_URL = new URL('./Audio/Seventeen (세븐틴) _ SVT VOCAL TEAM - Pinwheel (바람개비) [Teen_ Age 2nd Full Album] (Audio)(MP3_160K).mp3', import.meta.url).href;

const GLOBAL_MUTE_STORAGE_KEY = 'olu_audio_muted';
const PINWHEEL_VOLUME_STORAGE_KEY = 'olu_pinwheel_music_vol';

// Fish Species for the Fishing Pond
const FISH_SPECIES = [
  { name: 'Golden Koi', localName: 'Ikan Koi Emas Berkilau', icon: '🐟', rarity: 'Rare', minLen: 35, maxLen: 58 },
  { name: 'Moonlight Carp', localName: 'Ikan Karper Perak Bulan', icon: '🌙', rarity: 'Uncommon', minLen: 28, maxLen: 46 },
  { name: 'Sakura Betta', localName: 'Ikan Cupang Bunga Sakura', icon: '🌸', rarity: 'Common', minLen: 6, maxLen: 12 },
  { name: 'Violet Dragonscale', localName: 'Ikan Sisik Naga Violet', icon: '💜', rarity: 'Epic', minLen: 42, maxLen: 65 },
  { name: 'Celestial Starlight Guppy', localName: 'Guppy Cahaya Bintang', icon: '🌟', rarity: 'Legendary', minLen: 5, maxLen: 10 }
];

export function initPinwheelWorld(options = {}) {
  const { onShowToast, onTriggerSparkle, onNavigateStarMessages, onNavigateKotakPos, onOpenResidence, onPauseOtherAudio } = options;

  let audioCtx = null;
  let isPinwheelMusicActive = false;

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
    } catch (_) {}
  }

  function readSavedVolume() {
    try {
      const raw = localStorage.getItem(PINWHEEL_VOLUME_STORAGE_KEY);
      if (raw !== null) {
        const parsed = parseFloat(raw);
        if (!Number.isNaN(parsed)) {
          return Math.max(0, Math.min(1, parsed));
        }
      }
    } catch (_) {}
    return 0.7;
  }

  let pinwheelMusicVolume = readSavedVolume();
  let isPinwheelMusicMuted = readGlobalMute();

  let canvas = null;
  let ctx = null;
  let animFrameId = null;
  let petals = [];
  let fireflies = [];
  let fishList = [];
  let isSakuraEnabled = true;

  // Fishing state
  let fishingState = 'idle'; // 'idle' | 'cast' | 'biting' | 'caught'
  let biteTimer = null;
  let biteExpiryTimer = null;
  let currentActiveUid = SYMA_CANONICAL_UID;

  // DOM Elements
  const viewWorld = document.getElementById('view-pinwheel-world');
  const btnTopExplore = document.getElementById('btn-pinwheel-top-explore');
  const btnTopStory = document.getElementById('btn-pinwheel-top-story');
  const btnSettings = document.getElementById('btn-pinwheel-settings');

  // Music Player DOM
  const vinylEl = document.getElementById('pinwheel-music-vinyl');
  const musicTitleEl = document.getElementById('pinwheel-music-title');
  const musicSubEl = document.getElementById('pinwheel-music-sub');
  const progressFillEl = document.getElementById('pinwheel-music-progress-fill');
  const btnPlay = document.getElementById('btn-music-play');
  const playIconBottomEl = document.getElementById('pinwheel-play-icon');
  const btnPrev = document.getElementById('btn-music-prev');
  const btnNext = document.getElementById('btn-music-next');
  const btnPinwheelMusicMute = document.getElementById('btn-pinwheel-music-mute');
  const sliderPinwheelMusicVol = document.getElementById('slider-pinwheel-music-vol');
  const pinwheelMoodSong = document.getElementById('pinwheel-mood-song');
  const btnPinwheelMoodPlay = document.getElementById('btn-pinwheel-mood-play');
  const pinwheelMoodPlayIcon = document.getElementById('pinwheel-mood-play-icon');
  const pinwheelAudioEl = document.getElementById('pinwheel-mood-audio')
    || (typeof Audio === 'function' ? new Audio(PINWHEEL_AUDIO_URL) : null);

  // Big Action Buttons
  const btnGallery = document.getElementById('btn-pinwheel-gallery');
  const btnCollection = document.getElementById('btn-pinwheel-collection');

  // Location Buttons
  const locButtons = document.querySelectorAll('.pinwheel-loc-btn[data-pinwheel-loc]');

  // Modals
  const modalFishing = document.getElementById('pinwheel-fishing-modal');
  const modalResidence = document.getElementById('pinwheel-residence-modal');
  const modalObservatory = document.getElementById('pinwheel-observatory-modal');
  const modalStudio = document.getElementById('pinwheel-studio-modal');
  const modalGazebo = document.getElementById('pinwheel-gazebo-modal');
  const modalCatGarden = document.getElementById('pinwheel-catgarden-modal');
  const modalMailbox = document.getElementById('pinwheel-mailbox-modal');
  const modalGallery = document.getElementById('pinwheel-gallery-modal');
  const modalCollection = document.getElementById('pinwheel-collection-modal');
  const modalSettings = document.getElementById('pinwheel-settings-modal');

  // Fishing UI Elements
  const btnFishAction = document.getElementById('btn-fish-action');
  const fishActionLabel = document.getElementById('fish-action-label');
  const fishingBobber = document.getElementById('fishing-bobber');
  const fishingBiteAlert = document.getElementById('fishing-bite-alert');
  const fishingStatusHint = document.getElementById('fishing-status-hint');
  const recentCatchesGrid = document.getElementById('pinwheel-recent-catches-grid');
  const allFishGrid = document.getElementById('collection-all-fish-grid');
  const fishCountBadge = document.getElementById('fish-count-badge');

  // =========================================================================
  // 1. WEB AUDIO API SYNTHESIZER (COPYRIGHT-FREE ORIGINAL JAPANESE FANTASY)
  // =========================================================================
  function getAudioContext() {
    if (!audioCtx) {
      const AudioClass = window.AudioContext || window.webkitAudioContext;
      if (AudioClass) {
        audioCtx = new AudioClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playTone(freq, duration = 1.2, type = 'sine', gainVal = 0.12) {
    if (isPinwheelMusicMuted) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(gainVal, ctx.currentTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (_) { }
  }

  // Initialize Cat Care Simulator Controller
  const catGardenCtrl = typeof initCatGardenController === 'function' ? initCatGardenController({
    onShowToast,
    onTriggerSparkle,
    getAudioCtx: getAudioContext,
    activeUid: SYMA_CANONICAL_UID,
    getAuthUser: () => auth?.currentUser || null
  }) : null;

  // Initialize Secret Birthday Project — The Author's Workshop & Surprise Icon
  const birthdayWorkshopCtrl = typeof initBirthdayWorkshopController === 'function' ? initBirthdayWorkshopController({
    onShowToast,
    onTriggerSparkle,
    getAuthUser: () => auth?.currentUser || null,
    onPauseBackgroundAudio: () => {
      pausePinwheelMusic({ silent: true });
      const bgmToggleBtn = document.getElementById('btn-toggle-bgm');
      if (bgmToggleBtn) bgmToggleBtn.textContent = 'OFF';
      if (pinwheelGazeboCtrl) {
        pinwheelGazeboCtrl.stopPinwheelMelody?.();
        pinwheelGazeboCtrl.stopAmbientSound?.();
      }
    },
    shouldStartMuted: () => {
      try {
        return localStorage.getItem('olu_audio_muted') === 'true';
      } catch (_) {
        return false;
      }
    }
  }) : null;

  // Initialize Secret In-Game Announcement Controller (Syma · PINWHEEL only)
  const pinwheelAnnouncementCtrl = typeof initPinwheelAnnouncementController === 'function'
    ? initPinwheelAnnouncementController({
      getAuthUser: () => auth?.currentUser || null
    })
    : null;

  // Initialize The Whispering Pond Fishing Simulator Controller
  const fishingPondCtrl = typeof initFishingPondController === 'function' ? initFishingPondController({
    onShowToast,
    onTriggerSparkle
  }) : null;

  // Initialize Moonlit Blossom Gazebo Controller
  const pinwheelGazeboCtrl = typeof initPinwheelGazeboView === 'function' ? initPinwheelGazeboView({
    onShowToast,
    onTriggerSparkle,
    getAuthUser: () => auth?.currentUser || null,
    onNavigateBack: () => {
      const pw = document.getElementById('view-pinwheel-world');
      if (pw) {
        pw.classList.add('active');
        pw.setAttribute('aria-hidden', 'false');
      }
    }
  }) : null;

  // Initialize Photography & Vision Studio Controllers
  const pinwheelPhotoCtrl = typeof initPinwheelPhotographyView === 'function' ? initPinwheelPhotographyView({
    onShowToast,
    onNavigateBack: () => {
      const pw = document.getElementById('view-pinwheel-world');
      if (pw) {
        pw.classList.add('active');
        pw.setAttribute('aria-hidden', 'false');
      }
    },
    onSwitchToVisionStudio: () => {
      if (pinwheelVisionCtrl && typeof pinwheelVisionCtrl.openVisionStudio === 'function') {
        pinwheelVisionCtrl.openVisionStudio(currentActiveUid);
      }
    }
  }) : null;

  const pinwheelVisionCtrl = typeof initPinwheelVisionStudioView === 'function' ? initPinwheelVisionStudioView({
    onShowToast,
    onNavigateBack: () => {
      const pw = document.getElementById('view-pinwheel-world');
      if (pw) {
        pw.classList.add('active');
        pw.setAttribute('aria-hidden', 'false');
      }
    },
    onSwitchToPhotography: () => {
      if (pinwheelPhotoCtrl && typeof pinwheelPhotoCtrl.openPhotography === 'function') {
        pinwheelPhotoCtrl.openPhotography(currentActiveUid);
      }
    }
  }) : null;

  // Initialize The Windwhisper Residence Controller
  const pinwheelResidenceCtrl = typeof initPinwheelResidenceView === 'function' ? initPinwheelResidenceView({
    onShowToast,
    onTriggerSparkle,
    onNavigateBack: () => {
      const pw = document.getElementById('view-pinwheel-world');
      if (pw) {
        pw.classList.add('active');
        pw.setAttribute('aria-hidden', 'false');
      }
    }
  }) : null;

  function updatePinwheelMusicUI() {
    if (pinwheelMoodSong) {
      pinwheelMoodSong.textContent = PINWHEEL_TRACK_DISPLAY;
      pinwheelMoodSong.title = `${PINWHEEL_TRACK_TITLE} — ${PINWHEEL_TRACK_ARTIST}`;
    }
    if (btnPinwheelMoodPlay) {
      btnPinwheelMoodPlay.classList.toggle('is-playing', isPinwheelMusicActive);
      btnPinwheelMoodPlay.setAttribute('aria-pressed', isPinwheelMusicActive ? 'true' : 'false');
      btnPinwheelMoodPlay.title = isPinwheelMusicActive
        ? `Jeda ${PINWHEEL_TRACK_TITLE} — ${PINWHEEL_TRACK_ARTIST}`
        : `Putar ${PINWHEEL_TRACK_TITLE} — ${PINWHEEL_TRACK_ARTIST}`;
    }
    if (pinwheelMoodPlayIcon) {
      pinwheelMoodPlayIcon.textContent = isPinwheelMusicActive ? '⏸' : '▶';
    }
    if (btnPinwheelMusicMute) {
      btnPinwheelMusicMute.classList.toggle('is-muted', isPinwheelMusicMuted || pinwheelMusicVolume === 0);
      btnPinwheelMusicMute.setAttribute('aria-pressed', isPinwheelMusicMuted ? 'true' : 'false');
      btnPinwheelMusicMute.textContent = (isPinwheelMusicMuted || pinwheelMusicVolume === 0)
        ? '🔇'
        : (pinwheelMusicVolume <= 0.45 ? '🔉' : '🔊');
    }
    if (sliderPinwheelMusicVol) {
      sliderPinwheelMusicVol.value = isPinwheelMusicMuted ? 0 : Math.round(pinwheelMusicVolume * 100);
    }

    if (musicTitleEl) musicTitleEl.textContent = PINWHEEL_TRACK_TITLE;
    if (musicSubEl) musicSubEl.textContent = `${PINWHEEL_TRACK_ARTIST} · PINWHEEL`;
    if (vinylEl) vinylEl.classList.toggle('is-playing', isPinwheelMusicActive);
    if (playIconBottomEl) playIconBottomEl.textContent = isPinwheelMusicActive ? '⏸' : '▶';
    if (btnPlay) {
      btnPlay.classList.toggle('is-playing', isPinwheelMusicActive);
      btnPlay.setAttribute('aria-pressed', isPinwheelMusicActive ? 'true' : 'false');
      if (!playIconBottomEl) btnPlay.textContent = isPinwheelMusicActive ? '⏸' : '▶';
    }
    const bgmToggleBtn = document.getElementById('btn-toggle-bgm');
    if (bgmToggleBtn) bgmToggleBtn.textContent = isPinwheelMusicActive ? 'ON' : 'OFF';
    if (progressFillEl && pinwheelAudioEl && Number.isFinite(pinwheelAudioEl.duration) && pinwheelAudioEl.duration > 0) {
      const pct = Math.max(0, Math.min(100, (pinwheelAudioEl.currentTime / pinwheelAudioEl.duration) * 100));
      progressFillEl.style.width = `${pct.toFixed(1)}%`;
    } else if (progressFillEl && !isPinwheelMusicActive) {
      progressFillEl.style.width = '0%';
    }
  }

  function syncPinwheelAudioProperties() {
    if (!pinwheelAudioEl) {
      updatePinwheelMusicUI();
      return;
    }
    if (!pinwheelAudioEl.src) {
      pinwheelAudioEl.src = PINWHEEL_AUDIO_URL;
    }
    pinwheelAudioEl.loop = true;
    pinwheelAudioEl.autoplay = false;
    pinwheelAudioEl.muted = Boolean(isPinwheelMusicMuted);
    pinwheelAudioEl.volume = isPinwheelMusicMuted ? 0 : pinwheelMusicVolume;
    updatePinwheelMusicUI();
  }

  function pausePinwheelMusic({ silent = true } = {}) {
    isPinwheelMusicActive = false;
    if (pinwheelAudioEl && !pinwheelAudioEl.paused) {
      try {
        pinwheelAudioEl.pause();
      } catch (_) {}
    }
    updatePinwheelMusicUI();
    if (!silent && onShowToast) {
      onShowToast(`⏸ ${PINWHEEL_TRACK_TITLE} — ${PINWHEEL_TRACK_ARTIST} dijeda ☁️`);
    }
  }

  async function playPinwheelMusic({ silent = false } = {}) {
    if (birthdayWorkshopCtrl?.soundtrack?.isPlaying?.()) {
      return false;
    }
    isPinwheelMusicMuted = readGlobalMute();
    syncPinwheelAudioProperties();

    if (typeof onPauseOtherAudio === 'function') {
      try { onPauseOtherAudio(); } catch (_) {}
    }
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      try {
        window.dispatchEvent(new CustomEvent('olu:universe-bgm-start', {
          detail: { source: 'pinwheel-mood' }
        }));
      } catch (_) {}
    }

    if (!pinwheelAudioEl) return false;
    if (!pinwheelAudioEl.src) {
      pinwheelAudioEl.src = PINWHEEL_AUDIO_URL;
    }

    isPinwheelMusicActive = true;
    updatePinwheelMusicUI();

    try {
      const playPromise = pinwheelAudioEl.play();
      if (playPromise && typeof playPromise.then === 'function') {
        await playPromise;
      }
      if (!silent && onShowToast) {
        if (isPinwheelMusicMuted || pinwheelMusicVolume === 0) {
          onShowToast(`🔇 Audio sedang bisu (Mute) · ${PINWHEEL_TRACK_TITLE} — ${PINWHEEL_TRACK_ARTIST}`);
        } else {
          onShowToast(`♫ Memutar: ${PINWHEEL_TRACK_TITLE} — ${PINWHEEL_TRACK_ARTIST} ☁️`);
        }
      }
      return true;
    } catch (err) {
      isPinwheelMusicActive = false;
      updatePinwheelMusicUI();
      if (!silent && onShowToast) {
        onShowToast(`☁️ Klik tombol Putar untuk mendengarkan ${PINWHEEL_TRACK_TITLE} — ${PINWHEEL_TRACK_ARTIST}`);
      }
      console.warn('PINWHEEL audio playback prevented or unavailable:', err);
      return false;
    }
  }

  function togglePinwheelMusic() {
    if (isPinwheelMusicActive) {
      pausePinwheelMusic({ silent: false });
    } else {
      playPinwheelMusic({ silent: false });
    }
  }

  function setPinwheelMusicVolume(nextVol, { persist = true } = {}) {
    const clamped = Math.max(0, Math.min(1, Number(nextVol)));
    pinwheelMusicVolume = Number.isNaN(clamped) ? 0.7 : clamped;
    if (pinwheelMusicVolume > 0 && isPinwheelMusicMuted) {
      isPinwheelMusicMuted = false;
      writeGlobalMute(false);
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        try {
          window.dispatchEvent(new CustomEvent('olu:audio-muted-change', { detail: { muted: false, source: 'pinwheel-mood' } }));
        } catch (_) {}
      }
    }
    if (persist) {
      try { localStorage.setItem(PINWHEEL_VOLUME_STORAGE_KEY, String(pinwheelMusicVolume)); } catch (_) {}
    }
    syncPinwheelAudioProperties();
  }

  function setPinwheelMusicMuted(nextMuted, { persist = true, notify = true } = {}) {
    isPinwheelMusicMuted = Boolean(nextMuted);
    if (persist) {
      writeGlobalMute(isPinwheelMusicMuted);
    }
    syncPinwheelAudioProperties();
    if (notify && typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      try {
        window.dispatchEvent(new CustomEvent('olu:audio-muted-change', { detail: { muted: isPinwheelMusicMuted, source: 'pinwheel-mood' } }));
      } catch (_) {}
    }
    return isPinwheelMusicMuted;
  }

  function togglePinwheelMusicMute() {
    const next = setPinwheelMusicMuted(!isPinwheelMusicMuted, { persist: true, notify: true });
    if (onShowToast) {
      onShowToast(next
        ? `🔇 Audio PINWHEEL dibisukan (${PINWHEEL_TRACK_TITLE} — ${PINWHEEL_TRACK_ARTIST})`
        : `🔊 Audio PINWHEEL aktif (${PINWHEEL_TRACK_TITLE} — ${PINWHEEL_TRACK_ARTIST})`);
    }
    return next;
  }

  function syncPinwheelAudioMutePreference() {
    isPinwheelMusicMuted = readGlobalMute();
    syncPinwheelAudioProperties();
  }

  if (pinwheelAudioEl) {
    pinwheelAudioEl.preload = 'none';
    pinwheelAudioEl.loop = true;
    pinwheelAudioEl.autoplay = false;
    pinwheelAudioEl.src = PINWHEEL_AUDIO_URL;
    pinwheelAudioEl.addEventListener('play', () => {
      isPinwheelMusicActive = true;
      updatePinwheelMusicUI();
    });
    pinwheelAudioEl.addEventListener('pause', () => {
      if (isPinwheelMusicActive) {
        isPinwheelMusicActive = false;
        updatePinwheelMusicUI();
      }
    });
    pinwheelAudioEl.addEventListener('timeupdate', updatePinwheelMusicUI);
    pinwheelAudioEl.addEventListener('ended', () => {
      if (!pinwheelAudioEl.loop) {
        isPinwheelMusicActive = false;
        updatePinwheelMusicUI();
      }
    });
    syncPinwheelAudioProperties();
  }

  function toggleMusicPlayback() {
    togglePinwheelMusic();
  }

  function changeTrack() {
    if (pinwheelAudioEl) {
      try { pinwheelAudioEl.currentTime = 0; } catch (_) {}
    }
    if (onShowToast) onShowToast(`♫ Soundtrack PINWHEEL: ${PINWHEEL_TRACK_TITLE} — ${PINWHEEL_TRACK_ARTIST} ☁️`);
  }

  // =========================================================================
  // 2. CANVAS FX (SAKURA PETALS, FIREFLIES, POND SWIMMING FISH)
  // =========================================================================
  function initCanvas() {
    canvas = document.getElementById('pinwheel-magic-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // Create 35 sakura petals
    petals = Array.from({ length: 35 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      size: Math.random() * 8 + 6,
      vx: Math.random() * 1.5 + 0.6,
      vy: Math.random() * 1.2 + 0.8,
      angle: Math.random() * Math.PI * 2,
      vAngle: (Math.random() - 0.5) * 0.04,
      color: Math.random() > 0.4 ? 'rgba(244, 114, 182, 0.75)' : 'rgba(216, 180, 254, 0.75)'
    }));

    // Create 20 gentle ambient fireflies
    fireflies = Array.from({ length: 20 }, () => ({
      x: Math.random() * canvas.width,
      y: canvas.height * 0.4 + Math.random() * (canvas.height * 0.6),
      radius: Math.random() * 2 + 1.2,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.5,
      alpha: Math.random(),
      dAlpha: (Math.random() - 0.5) * 0.02
    }));

    // Create 4 swimming fish in the pond area
    fishList = [
      { x: canvas.width * 0.45, y: canvas.height * 0.75, vx: 0.8, vy: 0.1, length: 28, color: '#f59e0b', finAngle: 0 },
      { x: canvas.width * 0.55, y: canvas.height * 0.82, vx: -0.6, vy: -0.08, length: 34, color: '#ec4899', finAngle: 1 },
      { x: canvas.width * 0.62, y: canvas.height * 0.78, vx: 0.7, vy: -0.15, length: 24, color: '#c084fc', finAngle: 2 },
      { x: canvas.width * 0.38, y: canvas.height * 0.86, vx: -0.5, vy: 0.12, length: 30, color: '#fbbf24', finAngle: 3 }
    ];

    startCanvasLoop();
  }

  function startCanvasLoop() {
    if (animFrameId) cancelAnimationFrame(animFrameId);

    const render = () => {
      if (!ctx || !canvas) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 1. Draw swimming fish in pond area
      fishList.forEach((fish) => {
        fish.x += fish.vx;
        fish.y += fish.vy;
        fish.finAngle += 0.15;

        // Bounce within pond boundary
        const pondMinX = canvas.width * 0.32;
        const pondMaxX = canvas.width * 0.78;
        const pondMinY = canvas.height * 0.68;
        const pondMaxY = canvas.height * 0.94;

        if (fish.x < pondMinX || fish.x > pondMaxX) fish.vx *= -1;
        if (fish.y < pondMinY || fish.y > pondMaxY) fish.vy *= -1;

        ctx.save();
        ctx.translate(fish.x, fish.y);
        ctx.rotate(Math.atan2(fish.vy, fish.vx));
        ctx.fillStyle = fish.color;
        ctx.globalAlpha = 0.55;

        // Fish body
        ctx.beginPath();
        ctx.ellipse(0, 0, fish.length / 2, fish.length / 4, 0, 0, Math.PI * 2);
        ctx.fill();

        // Wiggling tail
        ctx.beginPath();
        const tailX = -fish.length / 2;
        const tailWiggle = Math.sin(fish.finAngle) * 5;
        ctx.moveTo(tailX, 0);
        ctx.lineTo(tailX - 10, tailWiggle - 5);
        ctx.lineTo(tailX - 10, tailWiggle + 5);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
      });

      // 2. Draw falling sakura petals
      if (isSakuraEnabled) {
        petals.forEach((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.angle += p.vAngle;

          if (p.y > canvas.height + 20) {
            p.y = -20;
            p.x = Math.random() * canvas.width;
          }
          if (p.x > canvas.width + 20) {
            p.x = -20;
          }

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      }

      // 3. Draw gentle glowing fireflies
      fireflies.forEach((f) => {
        f.x += f.vx;
        f.y += f.vy;
        f.alpha += f.dAlpha;
        if (f.alpha < 0.2 || f.alpha > 0.95) f.dAlpha *= -1;

        if (f.x < 0 || f.x > canvas.width) f.vx *= -1;
        if (f.y < canvas.height * 0.3 || f.y > canvas.height) f.vy *= -1;

        ctx.save();
        ctx.globalAlpha = f.alpha;
        ctx.fillStyle = '#fef08a';
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      animFrameId = requestAnimationFrame(render);
    };

    render();
  }

  // =========================================================================
  // 3. INTERACTIVE FISHING POND SYSTEM (UID-BOUND STORAGE)
  // =========================================================================
  function getFishStorageKey(uid = currentActiveUid) {
    return `olu_fishing_collection_${uid || SYMA_CANONICAL_UID}`;
  }

  function loadFishingCollection(uid = currentActiveUid) {
    try {
      const raw = localStorage.getItem(getFishStorageKey(uid));
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function saveFishCatch(fish, uid = currentActiveUid) {
    const list = loadFishingCollection(uid);
    list.unshift(fish);
    try {
      localStorage.setItem(getFishStorageKey(uid), JSON.stringify(list));
    } catch (_) { }
    renderFishingCollection();
  }

  function renderFishingCollection() {
    const list = loadFishingCollection(currentActiveUid);
    if (fishCountBadge) fishCountBadge.textContent = String(list.length);

    // Recent Catches in Fishing Modal (Max 4)
    if (recentCatchesGrid) {
      if (list.length === 0) {
        recentCatchesGrid.innerHTML = `
          <div style="grid-column: span 2; font-size:0.75rem; color:#a855f7; font-style:italic;">
            Belum ada ikan yang ditangkap. Mulai lempar kailmu!
          </div>
        `;
      } else {
        recentCatchesGrid.innerHTML = list.slice(0, 4).map(item => `
          <div class="pinwheel-catch-card">
            <span class="pinwheel-catch-icon">${item.icon}</span>
            <div class="pinwheel-catch-details">
              <p class="pinwheel-catch-name">${item.name}</p>
              <p class="pinwheel-catch-meta">${item.length} cm • ${item.rarity}</p>
            </div>
          </div>
        `).join('');
      }
    }

    // All Fish in Collection Vault Modal
    if (allFishGrid) {
      if (list.length === 0) {
        allFishGrid.innerHTML = `
          <div style="grid-column: span 2; font-size:0.8rem; color:#cbd5e1; text-align:center; padding:18px;">
            Akuarium masih kosong. Kunjungi Fishing Pond untuk memancing ikan magis! 🎣
          </div>
        `;
      } else {
        allFishGrid.innerHTML = list.map(item => `
          <div class="pinwheel-catch-card">
            <span class="pinwheel-catch-icon">${item.icon}</span>
            <div class="pinwheel-catch-details">
              <p class="pinwheel-catch-name">${item.name}</p>
              <p class="pinwheel-catch-meta">${item.length} cm • ${item.rarity} • ${new Date(item.caughtAt).toLocaleTimeString()}</p>
            </div>
          </div>
        `).join('');
      }
    }
  }

  function handleFishButtonAction() {
    if (fishingState === 'idle') {
      // Cast rod
      fishingState = 'cast';
      if (fishingBobber) fishingBobber.classList.add('cast');
      if (fishingBiteAlert) fishingBiteAlert.style.display = 'none';
      if (fishActionLabel) fishActionLabel.textContent = 'Menunggu Ikan...';
      if (fishingStatusHint) fishingStatusHint.textContent = 'Kail telah dilempar! Perhatikan pelampung... 🌊';
      playTone(440, 0.3, 'sine', 0.1);

      // Random bite timer between 1.8s and 3.5s
      const delay = 1800 + Math.random() * 1700;
      biteTimer = setTimeout(() => {
        if (fishingState !== 'cast') return;
        fishingState = 'biting';
        if (fishingBiteAlert) fishingBiteAlert.style.display = 'block';
        if (fishActionLabel) fishActionLabel.textContent = 'Tarik Kail Sekarang! ⚡';
        if (fishingStatusHint) fishingStatusHint.textContent = '❗ IKAN MENYAMBAR KAIL! CEPAT TARIK! ❗';
        playTone(880, 0.4, 'triangle', 0.18);

        // Window to reel in (2.2 seconds)
        biteExpiryTimer = setTimeout(() => {
          if (fishingState === 'biting') {
            // Escaped
            fishingState = 'idle';
            if (fishingBobber) fishingBobber.classList.remove('cast');
            if (fishingBiteAlert) fishingBiteAlert.style.display = 'none';
            if (fishActionLabel) fishActionLabel.textContent = 'Lempar Kail';
            if (fishingStatusHint) fishingStatusHint.textContent = 'Ikan terlepas! Jangan menyerah, coba lagi ✨';
            if (onShowToast) onShowToast('Ikan terlepas dari kail... Coba lagi!');
          }
        }, 2200);
      }, delay);

    } else if (fishingState === 'biting') {
      // Successful catch!
      clearTimeout(biteExpiryTimer);
      clearTimeout(biteTimer);
      fishingState = 'caught';

      const randomSpecies = FISH_SPECIES[Math.floor(Math.random() * FISH_SPECIES.length)];
      const randomLen = Math.floor(randomSpecies.minLen + Math.random() * (randomSpecies.maxLen - randomSpecies.minLen + 1));
      const caughtFish = {
        name: randomSpecies.name,
        localName: randomSpecies.localName,
        icon: randomSpecies.icon,
        rarity: randomSpecies.rarity,
        length: randomLen,
        caughtAt: Date.now()
      };

      saveFishCatch(caughtFish, currentActiveUid);

      if (fishingBobber) fishingBobber.classList.remove('cast');
      if (fishingBiteAlert) fishingBiteAlert.style.display = 'none';
      if (fishActionLabel) fishActionLabel.textContent = 'Lempar Kail Lagi';
      if (fishingStatusHint) fishingStatusHint.textContent = `🎉 Berhasil menangkap ${caughtFish.name} (${caughtFish.length} cm)!`;

      playTone(523.25, 0.3, 'sine', 0.15);
      setTimeout(() => playTone(659.25, 0.3, 'sine', 0.15), 120);
      setTimeout(() => playTone(783.99, 0.5, 'triangle', 0.2), 240);

      if (onShowToast) onShowToast(`🎣 Berhasil menangkap ${caughtFish.name}! Tersimpan di akun Syma.`);
      if (onTriggerSparkle) onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 2);

      fishingState = 'idle';
    }
  }

  // =========================================================================
  // 4. MODALS & NAVIGATION HANDLERS
  // =========================================================================
  function closeAllPinwheelModals() {
    [
      modalFishing, modalResidence, modalObservatory, modalStudio,
      modalGazebo, modalCatGarden, modalMailbox, modalGallery,
      modalCollection, modalSettings
    ].forEach((m) => {
      if (m) {
        m.classList.remove('active');
        m.setAttribute('aria-hidden', 'true');
      }
    });
    const ovBehind = document.getElementById('pinwheel-behind-overlay');
    if (ovBehind) {
      ovBehind.classList.remove('active');
      ovBehind.setAttribute('aria-hidden', 'true');
    }
    if (typeof stopPinwheelBehindVideo === 'function') {
      try { stopPinwheelBehindVideo(); } catch (_) { }
    } else if (typeof stopBehindPinwheelVideo === 'function') {
      try { stopBehindPinwheelVideo(); } catch (_) { }
    }
    if (catGardenCtrl && typeof catGardenCtrl.closeCatGarden === 'function') {
      catGardenCtrl.closeCatGarden();
    }
    if (fishingPondCtrl && typeof fishingPondCtrl.closeFishingPond === 'function') {
      fishingPondCtrl.closeFishingPond();
    }
    if (pinwheelGazeboCtrl && typeof pinwheelGazeboCtrl.closeGazebo === 'function') {
      pinwheelGazeboCtrl.closeGazebo();
    }
    if (pinwheelPhotoCtrl && typeof pinwheelPhotoCtrl.closePhotography === 'function') {
      pinwheelPhotoCtrl.closePhotography();
    }
    if (pinwheelResidenceCtrl && typeof pinwheelResidenceCtrl.closeResidence === 'function') {
      pinwheelResidenceCtrl.closeResidence();
    }
    if (pinwheelVisionCtrl && typeof pinwheelVisionCtrl.closeVisionStudio === 'function') {
      pinwheelVisionCtrl.closeVisionStudio();
    }
  }

  function openModal(modalEl) {
    closeAllPinwheelModals();
    if (modalEl) {
      modalEl.classList.add('active');
      modalEl.setAttribute('aria-hidden', 'false');
    }
  }

  // Setup click listeners on location buttons
  locButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const loc = btn.getAttribute('data-pinwheel-loc');
      if (onTriggerSparkle) onTriggerSparkle(e.clientX, e.clientY);

      switch (loc) {
        case 'residence':
          if (typeof onOpenResidence === 'function') {
            onOpenResidence();
          } else if (pinwheelResidenceCtrl && typeof pinwheelResidenceCtrl.openResidence === 'function') {
            pinwheelResidenceCtrl.openResidence(currentActiveUid);
          } else {
            openModal(modalResidence);
          }
          break;
        case 'observatory':
          openModal(modalObservatory);
          break;
        case 'studio':
          openModal(modalStudio);
          break;
        case 'gazebo':
          if (pinwheelGazeboCtrl && typeof pinwheelGazeboCtrl.openGazebo === 'function') {
            pinwheelGazeboCtrl.openGazebo(currentActiveUid);
          } else {
            openModal(modalGazebo);
          }
          break;
        case 'fishing':
          if (fishingPondCtrl && typeof fishingPondCtrl.openFishingPond === 'function') {
            fishingPondCtrl.openFishingPond(currentActiveUid);
          } else {
            renderFishingCollection();
            openModal(modalFishing);
          }
          break;
        case 'catgarden':
          if (catGardenCtrl && typeof catGardenCtrl.openCatGarden === 'function') {
            catGardenCtrl.openCatGarden(currentActiveUid);
          } else {
            openModal(modalCatGarden);
          }
          break;
        case 'mailbox':
          openModal(modalMailbox);
          break;
      }
    });
  });

  const btnEnterCatcare = document.getElementById('btn-enter-catcare-simulator');
  if (btnEnterCatcare) {
    btnEnterCatcare.addEventListener('click', () => {
      closeAllPinwheelModals();
      if (catGardenCtrl && typeof catGardenCtrl.openCatGarden === 'function') {
        catGardenCtrl.openCatGarden(currentActiveUid);
      }
    });
  }

  const btnEnterWhisperingPond = document.getElementById('btn-enter-whispering-pond');
  if (btnEnterWhisperingPond) {
    btnEnterWhisperingPond.addEventListener('click', () => {
      closeAllPinwheelModals();
      if (fishingPondCtrl && typeof fishingPondCtrl.openFishingPond === 'function') {
        fishingPondCtrl.openFishingPond(currentActiveUid);
      }
    });
  }

  const btnEnterPinwheelResidence = document.getElementById('btn-enter-pinwheel-residence');
  if (btnEnterPinwheelResidence) {
    btnEnterPinwheelResidence.addEventListener('click', () => {
      closeAllPinwheelModals();
      if (typeof onOpenResidence === 'function') {
        onOpenResidence();
      } else if (pinwheelResidenceCtrl && typeof pinwheelResidenceCtrl.openResidence === 'function') {
        pinwheelResidenceCtrl.openResidence(currentActiveUid);
      }
    });
  }

  const btnEnterPinwheelGazebo = document.getElementById('btn-enter-pinwheel-gazebo');
  if (btnEnterPinwheelGazebo) {
    btnEnterPinwheelGazebo.addEventListener('click', () => {
      closeAllPinwheelModals();
      if (pinwheelGazeboCtrl && typeof pinwheelGazeboCtrl.openGazebo === 'function') {
        pinwheelGazeboCtrl.openGazebo(currentActiveUid);
      }
    });
  }

  const btnEnterPinwheelPhoto = document.getElementById('btn-enter-pinwheel-photo');
  if (btnEnterPinwheelPhoto) {
    btnEnterPinwheelPhoto.addEventListener('click', () => {
      closeAllPinwheelModals();
      if (pinwheelPhotoCtrl && typeof pinwheelPhotoCtrl.openPhotography === 'function') {
        pinwheelPhotoCtrl.openPhotography(currentActiveUid, 'camera');
      }
    });
  }

  const btnEnterPinwheelVision = document.getElementById('btn-enter-pinwheel-vision');
  if (btnEnterPinwheelVision) {
    btnEnterPinwheelVision.addEventListener('click', () => {
      closeAllPinwheelModals();
      if (pinwheelVisionCtrl && typeof pinwheelVisionCtrl.openVisionStudio === 'function') {
        pinwheelVisionCtrl.openVisionStudio(currentActiveUid, 'canvas');
      }
    });
  }

  const btnBottomGallery = document.getElementById('btn-pinwheel-gallery');
  if (btnBottomGallery) {
    btnBottomGallery.addEventListener('click', () => {
      closeAllPinwheelModals();
      if (pinwheelPhotoCtrl && typeof pinwheelPhotoCtrl.openPhotography === 'function') {
        pinwheelPhotoCtrl.openPhotography(currentActiveUid, 'album');
      }
    });
  }

  // Modal Close buttons
  [
    'btn-close-fishing-modal', 'btn-close-residence-modal', 'btn-close-observatory-modal',
    'btn-close-studio-modal', 'btn-close-gazebo-modal', 'btn-close-catgarden-modal',
    'btn-close-mailbox-modal', 'btn-close-gallery-modal', 'btn-close-collection-modal',
    'btn-close-settings-modal'
  ].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', closeAllPinwheelModals);
  });

  // Close modals when clicking backdrop
  document.querySelectorAll('.pinwheel-modal-overlay').forEach((overlay) => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeAllPinwheelModals();
    });
  });

  // Bottom Big Action Buttons
  if (btnGallery) {
    btnGallery.addEventListener('click', (e) => {
      e.stopPropagation();
      openModal(modalGallery);
    });
  }

  if (btnCollection) {
    btnCollection.addEventListener('click', (e) => {
      e.stopPropagation();
      renderFishingCollection();
      openModal(modalCollection);
    });
  }

  // =========================================================================
  // PINWHEEL MOOD PICKER & MUSIC RECOMMENDATION CONTROLLER (SYMA)
  // Modelled on Nyanya's KIDULT Mood Picker with shared universe_state sync
  // =========================================================================
  const PINWHEEL_MOODS = {
    bahagia: {
      id: 'bahagia',
      label: 'Bahagia',
      icon: '😊',
      songTitle: '♫ Blossom Windmill Waltz ♫',
      songDesc: 'Melodi riang bunga sakura yang berputar ditiup angin PINWHEEL',
      roots: [329.63, 392.00, 493.88]
    },
    bersemangat: {
      id: 'bersemangat',
      label: 'Bersemangat',
      icon: '🥰',
      songTitle: '♫ Nine-Tailed Starlight Spark ♫',
      songDesc: 'Irama cerah penuh semangat di atas jembatan lentera Syma',
      roots: [349.23, 440.00, 523.25]
    },
    tenang: {
      id: 'tenang',
      label: 'Tenang',
      icon: '🌸',
      songTitle: '♫ Pinwheel Sakura Breeze ♫',
      songDesc: 'Alunan lembut angin malam di The Nine Tailed Sanctuary',
      roots: [261.63, 329.63, 392.00]
    },
    sedih: {
      id: 'sedih',
      label: 'Sedih',
      icon: '🌧️',
      songTitle: '♫ Silver Mist Over the Pond ♫',
      songDesc: 'Nada tenang yang menemani hati di tepi kolam teratai senja',
      roots: [220.00, 261.63, 329.63]
    },
    lelah: {
      id: 'lelah',
      label: 'Lelah',
      icon: '🌙',
      songTitle: '♫ Moonlit Shrine Lullaby ♫',
      songDesc: 'Pengantar istirahat damai di bawah naungan bulan PINWHEEL',
      roots: [196.00, 246.94, 293.66]
    },
    bersyukur: {
      id: 'bersyukur',
      label: 'Bersyukur',
      icon: '✨',
      songTitle: '♫ Golden Lantern Harmony ♫',
      songDesc: 'Harmoni hangat penuh rasa syukur bersama kenangan terindah',
      roots: [293.66, 369.99, 440.00]
    },
    melamun: {
      id: 'melamun',
      label: 'Melamun',
      icon: '💭',
      songTitle: '♫ Drifting Lavender Clouds ♫',
      songDesc: 'Alunan santai mengembara bersama awan senja sembilan ekor',
      roots: [246.94, 293.66, 369.99]
    }
  };

  const pinwheelMoodContainer = document.getElementById('pinwheel-mood-container');
  const pinwheelMoodIcon = document.getElementById('pinwheel-mood-icon');
  const pinwheelMoodText = document.getElementById('pinwheel-mood-text');
  const pinwheelProfileMood = document.getElementById('pinwheel-profile-mood');
  const btnPinwheelToggleMoodPicker = document.getElementById('btn-pinwheel-toggle-mood-picker');
  const pinwheelMoodOptionsBar = document.getElementById('pinwheel-mood-options-bar');
  const pinwheelMoodPills = document.querySelectorAll('.pinwheel-mood-option-pill');

  let currentPinwheelMoodKey = 'tenang';

  function resolvePinwheelMoodUid(explicitUid = null) {
    if (explicitUid) return explicitUid;
    const curAuth = auth?.currentUser;
    if (curAuth?.uid && typeof getVerifiedCharacterKey === 'function' && getVerifiedCharacterKey(curAuth) === 'abil') {
      return curAuth.uid;
    }
    return currentActiveUid || SYMA_CANONICAL_UID;
  }

  function applyPinwheelMood(moodKey, saveToState = true, customUser = null) {
    const normalized = String(moodKey || 'tenang').toLowerCase().trim().split(' ')[0];
    const moodData = PINWHEEL_MOODS[moodKey] || PINWHEEL_MOODS[normalized] || PINWHEEL_MOODS.tenang;
    currentPinwheelMoodKey = moodData.id;

    if (pinwheelMoodIcon) pinwheelMoodIcon.textContent = moodData.icon;
    if (pinwheelMoodText) pinwheelMoodText.textContent = moodData.label;
    if (pinwheelMoodSong) {
      pinwheelMoodSong.textContent = PINWHEEL_TRACK_DISPLAY;
      pinwheelMoodSong.title = `${PINWHEEL_TRACK_TITLE} — ${PINWHEEL_TRACK_ARTIST}`;
    }
    if (pinwheelProfileMood) pinwheelProfileMood.textContent = `${moodData.icon} ${moodData.label}`;

    if (pinwheelMoodPills && pinwheelMoodPills.length > 0) {
      pinwheelMoodPills.forEach((pill) => {
        const isCurrent = pill.getAttribute('data-mood') === moodData.id;
        pill.classList.toggle('active', isCurrent);
        pill.setAttribute('aria-checked', isCurrent ? 'true' : 'false');
      });
    }

    if (saveToState) {
      const uid = resolvePinwheelMoodUid(customUser?.uid);
      const curAuth = auth?.currentUser;
      const verifiedChar = (curAuth && typeof getVerifiedCharacterKey === 'function')
        ? getVerifiedCharacterKey(curAuth)
        : null;
      const isVisitor = Boolean(verifiedChar && verifiedChar !== 'abil');

      if (!isVisitor) {
        try {
          const curState = typeof getCurrentUniverseState === 'function' ? getCurrentUniverseState() : null;
          const curChar = String(curState?.characterKey || '').toLowerCase();
          if (verifiedChar === 'abil' || curChar === 'abil' || curChar === 'pinwheel') {
            updateElementState('gazebo', { mood: moodData.id });
          }
        } catch (err) {
          console.warn('Notice saving Syma mood to universe state:', err);
        }

        try {
          localStorage.setItem(`olu_pinwheel_mood_${uid}`, moodData.id);
        } catch (_) { }
      }

      if (!isPinwheelMusicActive && !isPinwheelMusicMuted) {
        (moodData.roots || [261.63, 329.63, 392.00]).forEach((freq, idx) => {
          setTimeout(() => playTone(freq, 0.7, 'sine', 0.05), idx * 55);
        });
      }

      if (onTriggerSparkle) {
        onTriggerSparkle(150, window.innerHeight - 110);
      }
      if (onShowToast) {
        if (isVisitor) {
          onShowToast(`✨ Pratinjau Mood Syma: ${moodData.icon} ${moodData.label} (login sebagai Syma untuk menyimpan permanen)`);
        } else {
          onShowToast(
            isPinwheelMusicActive
              ? `✨ Mood Syma hari ini: ${moodData.icon} ${moodData.label} · Memutar: ${PINWHEEL_TRACK_TITLE} — ${PINWHEEL_TRACK_ARTIST} ♫`
              : `✨ Mood Syma hari ini: ${moodData.icon} ${moodData.label} · ${PINWHEEL_TRACK_DISPLAY}`
          );
        }
      }
    }
  }

  function restorePinwheelMood(explicitUid = null) {
    const uid = resolvePinwheelMoodUid(explicitUid);
    let savedMood = null;

    try {
      const state = typeof getCurrentUniverseState === 'function' ? getCurrentUniverseState() : null;
      const cKey = String(state?.characterKey || '').toLowerCase();
      if ((cKey === 'abil' || cKey === 'pinwheel') && state?.elements?.gazebo?.mood) {
        savedMood = state.elements.gazebo.mood;
      }
    } catch (_) { }

    if (!savedMood) {
      try {
        savedMood = localStorage.getItem(`olu_pinwheel_mood_${uid}`);
      } catch (_) { }
    }

    applyPinwheelMood(savedMood || 'tenang', false);
  }

  function togglePinwheelMoodPicker(forceOpen = null) {
    if (!pinwheelMoodOptionsBar) return;
    const isOpen = forceOpen !== null ? forceOpen : !pinwheelMoodOptionsBar.classList.contains('is-open');
    pinwheelMoodOptionsBar.classList.toggle('is-open', isOpen);
    if (btnPinwheelToggleMoodPicker) {
      btnPinwheelToggleMoodPicker.classList.toggle('is-active', isOpen);
      btnPinwheelToggleMoodPicker.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    }
    if (isOpen && onTriggerSparkle) {
      onTriggerSparkle(180, window.innerHeight - 105);
    }
  }

  if (btnPinwheelToggleMoodPicker) {
    btnPinwheelToggleMoodPicker.addEventListener('click', (e) => {
      e.stopPropagation();
      togglePinwheelMoodPicker();
    });
  }

  if (pinwheelMoodText) {
    pinwheelMoodText.style.cursor = 'pointer';
    pinwheelMoodText.title = 'Klik untuk memilih mood Syma hari ini';
    pinwheelMoodText.addEventListener('click', (e) => {
      e.stopPropagation();
      togglePinwheelMoodPicker();
    });
  }

  if (pinwheelMoodPills && pinwheelMoodPills.length > 0) {
    pinwheelMoodPills.forEach((pill) => {
      pill.addEventListener('click', (e) => {
        e.stopPropagation();
        const chosenMood = pill.getAttribute('data-mood');
        applyPinwheelMood(chosenMood, true);
        togglePinwheelMoodPicker(false);
      });
    });
  }

  document.addEventListener('click', (e) => {
    if (pinwheelMoodContainer && !pinwheelMoodContainer.contains(e.target)) {
      togglePinwheelMoodPicker(false);
    }
  });

  if (btnPinwheelMoodPlay) {
    btnPinwheelMoodPlay.addEventListener('click', (e) => {
      e.stopPropagation();
      if (onTriggerSparkle) {
        onTriggerSparkle(e.clientX || 140, e.clientY || window.innerHeight - 110);
      }
      togglePinwheelMusic();
    });
  }

  if (btnPinwheelMusicMute) {
    btnPinwheelMusicMute.addEventListener('click', (e) => {
      e.stopPropagation();
      togglePinwheelMusicMute();
    });
  }

  if (sliderPinwheelMusicVol) {
    sliderPinwheelMusicVol.addEventListener('input', (e) => {
      e.stopPropagation();
      const val = parseFloat(e.target.value);
      setPinwheelMusicVolume(Number.isNaN(val) ? 0.7 : val / 100);
    });
    sliderPinwheelMusicVol.addEventListener('click', (e) => e.stopPropagation());
  }

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('olu:universe-bgm-start', (e) => {
      if (e?.detail?.source && e.detail.source !== 'pinwheel-mood') {
        pausePinwheelMusic({ silent: true });
      }
    });
    window.addEventListener('olu:audio-muted-change', (e) => {
      if (e?.detail?.source !== 'pinwheel-mood') {
        syncPinwheelAudioMutePreference();
      }
    });
    window.addEventListener('storage', (e) => {
      if (e?.key === GLOBAL_MUTE_STORAGE_KEY) {
        syncPinwheelAudioMutePreference();
      }
    });
  }

  // Collection Tabs
  const btnTabFish = document.getElementById('btn-tab-fish-collection');
  const btnTabRelic = document.getElementById('btn-tab-relic-collection');
  const panelFish = document.getElementById('collection-fish-panel');
  const panelRelic = document.getElementById('collection-relic-panel');

  if (btnTabFish && btnTabRelic && panelFish && panelRelic) {
    btnTabFish.addEventListener('click', () => {
      btnTabFish.style.background = '#a855f7';
      btnTabRelic.style.background = 'rgba(168, 85, 247, 0.4)';
      panelFish.style.display = 'block';
      panelRelic.style.display = 'none';
    });
    btnTabRelic.addEventListener('click', () => {
      btnTabRelic.style.background = '#a855f7';
      btnTabFish.style.background = 'rgba(168, 85, 247, 0.4)';
      panelFish.style.display = 'none';
      panelRelic.style.display = 'block';
    });
  }

  // =========================================================================
  // PINWHEEL OBSERVATORY & TELESCOPE CONTROLLER (STAR MESSAGES BRIDGE)
  // =========================================================================
  function openTelescope(e) {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    pausePinwheelMusic({ silent: true });
    if (onTriggerSparkle) {
      const x = e?.clientX || window.innerWidth / 2;
      const y = e?.clientY || window.innerHeight / 3;
      onTriggerSparkle(x, y);
    }
    playTone(523.25, 0.6, 'sine', 0.15); // C5 crystalline chime
    closeAllPinwheelModals();
    if (viewWorld) {
      viewWorld.classList.remove('active');
      viewWorld.setAttribute('aria-hidden', 'true');
    }

    if (typeof onNavigateStarMessages === 'function') {
      onNavigateStarMessages('pinwheel');
    } else if (typeof window.starMessagesController?.openStarMessages === 'function') {
      window.starMessagesController.openStarMessages('pinwheel', 'abil');
    } else if (typeof window.ensureStarMessagesController === 'function') {
      window.ensureStarMessagesController().then(ctrl => {
        if (ctrl && typeof ctrl.openStarMessages === 'function') {
          ctrl.openStarMessages('pinwheel', 'abil');
        }
      });
    }
  }

  const btnOpenTelescope = document.getElementById('btn-pinwheel-open-telescope');
  if (btnOpenTelescope) {
    btnOpenTelescope.addEventListener('click', openTelescope);
  }

  // =========================================================================
  // PINWHEEL MAILBOX CONTROLLER (KOTAK POS BRIDGE & REAL-TIME UNREAD LISTENER)
  // =========================================================================
  let mailboxUnsub = null;

  function updateMailboxUnreadBadge(unreadCount) {
    const badge = document.getElementById('pinwheel-mailbox-unread-badge');
    const btnMailbox = document.getElementById('btn-loc-pinwheel-mailbox');
    const statusBadge = document.getElementById('pinwheel-mailbox-status-badge');

    if (badge) {
      if (unreadCount > 0) {
        badge.style.display = 'inline-flex';
        badge.textContent = String(unreadCount);
      } else {
        badge.style.display = 'none';
        badge.textContent = '0';
      }
    }

    if (btnMailbox) {
      if (unreadCount > 0) {
        btnMailbox.classList.add('has-unread');
      } else {
        btnMailbox.classList.remove('has-unread');
      }
    }

    if (statusBadge) {
      if (unreadCount > 0) {
        statusBadge.innerHTML = `<span style="color:#f43f5e; font-weight:700;">💌 Ada ${unreadCount} surat baru belum dibaca</span>`;
      } else {
        statusBadge.innerHTML = `<span style="color:#93c5fd;">✓ Kotak pos tersinkron (tidak ada surat baru)</span>`;
      }
    }
  }

  function subscribeMailboxUnread(uid) {
    if (typeof mailboxUnsub === 'function') {
      try { mailboxUnsub(); } catch (_) { }
      mailboxUnsub = null;
    }
    const resolvedUid = auth?.currentUser?.uid || uid || currentActiveUid || null;
    if (!resolvedUid || resolvedUid !== SYMA_CANONICAL_UID) {
      updateMailboxUnreadBadge(0);
      return;
    }
    const targetUser = { uid: resolvedUid };
    try {
      mailboxUnsub = dbSubscribeLetters(targetUser, (letters) => {
        const incoming = (letters || []).filter(l => l.recipientUid === targetUser.uid && !l.deletedByRecipient);
        const unread = incoming.filter(l => !l.read).length;
        updateMailboxUnreadBadge(unread);
      }, (err) => {
        console.warn('PINWHEEL mailbox unread subscription notice:', err);
        dbFetchLetters(targetUser).then(letters => {
          const incoming = (letters || []).filter(l => l.recipientUid === targetUser.uid && !l.deletedByRecipient);
          const unread = incoming.filter(l => !l.read).length;
          updateMailboxUnreadBadge(unread);
        }).catch(() => { });
      });
    } catch (e) {
      console.warn('PINWHEEL mailbox setup notice:', e);
    }
  }

  function openPinwheelMailbox(e) {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    pausePinwheelMusic({ silent: true });
    if (onTriggerSparkle) {
      const x = e?.clientX || window.innerWidth / 2;
      const y = e?.clientY || window.innerHeight / 3;
      onTriggerSparkle(x, y);
    }
    playTone(587.33, 0.5, 'sine', 0.15); // D5 gentle bell
    closeAllPinwheelModals();
    if (viewWorld) {
      viewWorld.classList.remove('active');
      viewWorld.setAttribute('aria-hidden', 'true');
    }

    if (typeof onNavigateKotakPos === 'function') {
      onNavigateKotakPos('pinwheel');
    } else if (typeof window.kotakPosController?.openKotakPos === 'function') {
      window.kotakPosController.openKotakPos('pinwheel', 'abil');
    } else if (typeof window.ensureKotakPosController === 'function') {
      window.ensureKotakPosController().then(ctrl => {
        if (ctrl && typeof ctrl.openKotakPos === 'function') {
          ctrl.openKotakPos('pinwheel', 'abil');
        }
      });
    } else {
      const viewMailbox = document.getElementById('view-kotak-pos');
      if (viewMailbox) {
        viewMailbox.classList.add('active');
        viewMailbox.setAttribute('aria-hidden', 'false');
      }
    }
  }

  const btnPinwheelOpenMailbox = document.getElementById('btn-pinwheel-open-mailbox');
  if (btnPinwheelOpenMailbox) {
    btnPinwheelOpenMailbox.addEventListener('click', openPinwheelMailbox);
  }

  // Settings Button
  if (btnSettings) {
    btnSettings.addEventListener('click', (e) => {
      e.stopPropagation();
      openModal(modalSettings);
    });
  }

  // Settings Toggles
  const btnToggleBgm = document.getElementById('btn-toggle-bgm');
  if (btnToggleBgm) {
    btnToggleBgm.addEventListener('click', () => {
      togglePinwheelMusic();
    });
  }

  const btnToggleSakura = document.getElementById('btn-toggle-sakura');
  if (btnToggleSakura) {
    btnToggleSakura.addEventListener('click', () => {
      isSakuraEnabled = !isSakuraEnabled;
      btnToggleSakura.textContent = isSakuraEnabled ? 'Aktif' : 'Nonaktif';
    });
  }

  const btnResetFish = document.getElementById('btn-reset-fish-data');
  if (btnResetFish) {
    btnResetFish.addEventListener('click', () => {
      try {
        localStorage.removeItem(getFishStorageKey(currentActiveUid));
      } catch (_) { }
      renderFishingCollection();
      if (onShowToast) onShowToast('Data tangkapan ikan telah direset.');
    });
  }

  // Music Player Event Listeners
  if (btnPlay) btnPlay.addEventListener('click', toggleMusicPlayback);
  if (btnPrev) btnPrev.addEventListener('click', () => changeTrack(-1));
  if (btnNext) btnNext.addEventListener('click', () => changeTrack(1));

  // Fishing Action Button
  if (btnFishAction) btnFishAction.addEventListener('click', handleFishButtonAction);

  // Cat petting interactions
  document.querySelectorAll('.pinwheel-cat-btn').forEach((cBtn) => {
    cBtn.addEventListener('click', () => {
      const catName = cBtn.getAttribute('data-cat-name');
      playTone(659.25, 0.4, 'sine', 0.1);
      setTimeout(() => playTone(880, 0.4, 'triangle', 0.12), 150);
      if (onShowToast) onShowToast(`🤍 Kamu mengelus ${catName}. Dia mendengkur manja purr~`);
    });
  });

  // Residence Relax
  const btnResRelax = document.getElementById('btn-residence-relax');
  if (btnResRelax) {
    btnResRelax.addEventListener('click', () => {
      playTone(523.25, 1.2, 'sine', 0.15);
      if (onShowToast) onShowToast('🍵 Menyeruput teh sakura hangat di beranda istana...');
      closeAllPinwheelModals();
    });
  }

  // Gazebo Bell
  const btnGazBell = document.getElementById('btn-gazebo-bell');
  if (btnGazBell) {
    btnGazBell.addEventListener('click', () => {
      playTone(783.99, 1.8, 'sine', 0.15);
      setTimeout(() => playTone(1046.5, 1.8, 'triangle', 0.12), 200);
      if (onShowToast) onShowToast('🎐 Suara lonceng angin PINWHEEL berdentang merdu...');
    });
  }

  // Cross-Navigation Shortcuts to Existing Subsystems
  const btnLaunchPhotobooth = document.getElementById('btn-launch-photobooth');
  if (btnLaunchPhotobooth) {
    btnLaunchPhotobooth.addEventListener('click', () => {
      closeAllPinwheelModals();
      closePinwheelWorld();
      const viewPhoto = document.getElementById('view-photobooth');
      if (viewPhoto) {
        viewPhoto.classList.add('active');
        viewPhoto.setAttribute('aria-hidden', 'false');
      }
    });
  }

  const btnLaunchMailbox = document.getElementById('btn-launch-mailbox');
  if (btnLaunchMailbox) {
    btnLaunchMailbox.addEventListener('click', openPinwheelMailbox);
  }

  const btnLaunchMoments = document.getElementById('btn-launch-moments');
  if (btnLaunchMoments) {
    btnLaunchMoments.addEventListener('click', () => {
      closeAllPinwheelModals();
      closePinwheelWorld();
      const viewMoments = document.getElementById('view-moments');
      if (viewMoments) {
        viewMoments.classList.add('active');
        viewMoments.setAttribute('aria-hidden', 'false');
      }
    });
  }

  if (btnTopExplore) {
    btnTopExplore.addEventListener('click', () => {
      closeAllPinwheelModals();
      closePinwheelWorld();
    });
  }

  if (btnTopStory) {
    btnTopStory.addEventListener('click', () => {
      closeAllPinwheelModals();
      closePinwheelWorld();
      if (window.storiesController && typeof window.storiesController.openOurStories === 'function') {
        window.storiesController.openOurStories('view-pinwheel-world');
      } else {
        const viewStories = document.getElementById('view-our-stories');
        if (viewStories) {
          viewStories.classList.add('active');
          viewStories.setAttribute('aria-hidden', 'false');
        }
      }
    });
  }


  const btnPinwheelOrbit = document.getElementById('btn-pinwheel-nav-orbit');
  if (btnPinwheelOrbit) {
    btnPinwheelOrbit.addEventListener('click', () => {
      closeAllPinwheelModals();
      closePinwheelWorld();
      if (typeof options.onNavigateOrbit === 'function') {
        options.onNavigateOrbit('view-pinwheel-world', 'abil');
      } else if (window.orbitController && typeof window.orbitController.openOrbit === 'function') {
        window.orbitController.openOrbit('view-pinwheel-world', 'abil');
      } else {
        document.querySelectorAll('.view-section').forEach(v => v.classList.remove('active'));
        document.getElementById('view-orbit')?.classList.add('active');
      }
    });
  }
  const btnTopPhotobooth = document.getElementById('btn-pinwheel-top-photobooth');
  if (btnTopPhotobooth) {
    btnTopPhotobooth.addEventListener('click', () => {
      closeAllPinwheelModals();
      closePinwheelWorld();
      if (typeof options.onNavigatePhotobooth === 'function') {
        options.onNavigatePhotobooth('view-pinwheel-world', 'abil');
      } else if (window.photoboothController && typeof window.photoboothController.openPhotobooth === 'function') {
        window.photoboothController.openPhotobooth('view-pinwheel-world', 'abil');
      }
    });
  }

  const btnPinwheelOpenPhotobooth = document.getElementById('btn-pinwheel-open-photobooth');
  if (btnPinwheelOpenPhotobooth) {
    btnPinwheelOpenPhotobooth.addEventListener('click', () => {
      closeAllPinwheelModals();
      closePinwheelWorld();
      if (typeof options.onNavigatePhotobooth === 'function') {
        options.onNavigatePhotobooth('view-pinwheel-world', 'abil');
      } else if (window.photoboothController && typeof window.photoboothController.openPhotobooth === 'function') {
        window.photoboothController.openPhotobooth('view-pinwheel-world', 'abil');
      }
    });
  }

  // =========================================================================
  // 4B. BEHIND THE PINWHEEL CONTROLLER (5 CHAPTERS & TIME-CAPSULE MEMOIR)
  // =========================================================================
  const pinwheelBehindCtrl = initPinwheelBehindView({ onShowToast, onTriggerSparkle });

  function openBehindPinwheel() {
    closeAllPinwheelModals();
    pausePinwheelMusic({ silent: true });
    pinwheelBehindCtrl?.open();
  }

  function closeBehindPinwheel() {
    pinwheelBehindCtrl?.close();
  }

  // =========================================================================
  // 5. LIFECYCLE: OPEN & CLOSE PINWHEEL WORLD
  // =========================================================================
  function openPinwheelWorld(user) {
    closeAllPinwheelModals();

    // Determine current user UID
    if (user && user.uid) {
      currentActiveUid = user.uid;
    } else {
      currentActiveUid = SYMA_CANONICAL_UID;
    }

    // Hide other views
    [
      'view-selection', 'view-login', 'view-private-universe', 'view-orbit',
      'view-kidult-world', 'view-toyou-world', 'view-shadow-world', 'view-yawn-world',
      'view-ash-world', 'view-usagain-world', 'view-hot-world',
      'view-photobooth', 'view-kotak-pos', 'view-moments', 'view-our-stories',
      'view-star-messages', 'view-messages', 'view-games'
    ].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.classList.remove('active');
        el.setAttribute('aria-hidden', 'true');
      }
    });

    const activeView = viewWorld || document.getElementById('view-pinwheel-world');
    if (activeView) {
      activeView.classList.add('active');
      activeView.setAttribute('aria-hidden', 'false');
    }

    // Initialize Canvas FX
    initCanvas();

    // Render loaded fish collection
    renderFishingCollection();

    // Ensure Syma avatar is set from card_abil_hd.jpg
    const profAvatar = document.getElementById('pinwheel-profile-avatar');
    if (profAvatar) {
      profAvatar.src = '/assets/card_abil_hd.jpg';
    }

    // Restore Syma mood (Firestore state / UID-scoped localStorage) & sync mute without autoplay
    restorePinwheelMood(currentActiveUid);
    syncPinwheelAudioMutePreference();

    // Sync Cat Garden cloud state for current viewer / Syma
    // Sync Cat Garden cloud state & Secret Birthday Author visibility
    catGardenCtrl?.hydrateCloudState?.();
    birthdayWorkshopCtrl?.syncAuthorVisibility?.();

    // Subscribe real-time unread mailbox badge
    subscribeMailboxUnread(currentActiveUid);

    // Evaluate and display Syma's in-game announcement when eligible
    void pinwheelAnnouncementCtrl?.maybeShowOnEnter?.(user);

    if (onShowToast) {
      onShowToast("Selamat datang di Syma's Universe — The Nine Tailed Sanctuary ☁️");
    }
  }

  function closePinwheelWorld() {
    pinwheelAnnouncementCtrl?.close?.({ markDismissed: false });
    closeAllPinwheelModals();
    closeBehindPinwheel();
    if (viewWorld) {
      viewWorld.classList.remove('active');
      viewWorld.setAttribute('aria-hidden', 'true');
    }

    // Clean up mailbox unread subscription
    if (typeof mailboxUnsub === 'function') {
      try { mailboxUnsub(); } catch (_) { }
      mailboxUnsub = null;
    }

    // Pause music cleanly when exiting PINWHEEL
    pausePinwheelMusic({ silent: true });

    // Stop canvas animation
    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }

    // Reopen 7 Universes selection view
    const viewUniv = document.getElementById('view-private-universe');
    if (viewUniv) {
      viewUniv.classList.add('active');
      viewUniv.setAttribute('aria-hidden', 'false');
    }
  }

  const controllerInstance = {
    openPinwheelWorld,
    closePinwheelWorld,
    openTelescope,
    openPinwheelMailbox,
    updateMailboxUnreadBadge,
    openCatGarden: (uid = currentActiveUid) => catGardenCtrl?.openCatGarden(uid),
    closeCatGarden: () => catGardenCtrl?.closeCatGarden(),
    catGardenController: catGardenCtrl,
    openFishingPond: (uid = currentActiveUid) => fishingPondCtrl?.openFishingPond(uid),
    closeFishingPond: () => fishingPondCtrl?.closeFishingPond(),
    fishingPondController: fishingPondCtrl,
    openGazebo: (uid = currentActiveUid) => pinwheelGazeboCtrl?.openGazebo(uid),
    closeGazebo: () => pinwheelGazeboCtrl?.closeGazebo(),
    pinwheelGazeboController: pinwheelGazeboCtrl,
    openPhotography: (uid = currentActiveUid, tab = 'camera') => pinwheelPhotoCtrl?.openPhotography(uid, tab),
    closePhotography: () => pinwheelPhotoCtrl?.closePhotography(),
    photographyController: pinwheelPhotoCtrl,
    openResidence: (uid = currentActiveUid, targetRoom = 'exterior') => pinwheelResidenceCtrl?.openResidence(uid, targetRoom),
    closeResidence: () => pinwheelResidenceCtrl?.closeResidence(),
    residenceController: pinwheelResidenceCtrl,
    openVisionStudio: (uid = currentActiveUid, tab = 'canvas') => pinwheelVisionCtrl?.openVisionStudio(uid, tab),
    closeVisionStudio: () => pinwheelVisionCtrl?.closeVisionStudio(),
    visionStudioController: pinwheelVisionCtrl,
    openBehindPinwheel,
    closeBehindPinwheel,
    pinwheelBehindController: pinwheelBehindCtrl,
    stopBehindPinwheelVideo: () => pinwheelBehindCtrl?.stopPinwheelBehindVideo(),
    pauseBehindPinwheelVideo: () => pinwheelBehindCtrl?.pausePinwheelBehindVideo(),
    switchBehindChapter: (ch) => pinwheelBehindCtrl?.switchChapter(ch),
    loadFishingCollection,
    saveFishCatch,
    renderFishingCollection,
    toggleMusicPlayback,
    changeTrack,
    playPinwheelMusic,
    pausePinwheelMusic,
    togglePinwheelMusic,
    setPinwheelMusicVolume,
    setPinwheelMusicMuted,
    togglePinwheelMusicMute,
    syncAudioMutePreference: syncPinwheelAudioMutePreference,
    getMusicStatus: () => ({
      title: PINWHEEL_TRACK_TITLE,
      artist: PINWHEEL_TRACK_ARTIST,
      src: PINWHEEL_AUDIO_URL,
      isPlaying: isPinwheelMusicActive,
      isMuted: isPinwheelMusicMuted,
      volume: pinwheelMusicVolume
    }),
    applyPinwheelMood,
    restorePinwheelMood,
    togglePinwheelMoodPicker,
    getCurrentPinwheelMood: () => currentPinwheelMoodKey,
    PINWHEEL_MOODS,
    birthdayWorkshopController: birthdayWorkshopCtrl,
    pinwheelAnnouncementController: pinwheelAnnouncementCtrl,
    openAuthorWorkshop: () => birthdayWorkshopCtrl?.openAuthorWorkshop?.(),
    openSecretBirthdayGift: () => birthdayWorkshopCtrl?.openSecretGiftFromIcon?.()
  };

  if (typeof window !== 'undefined') {
    window.pinwheelWorldController = controllerInstance;
  }

  if (viewWorld && typeof MutationObserver === 'function') {
    const pinwheelVisObserver = new MutationObserver(() => {
      if (!viewWorld.classList.contains('active')) {
        pinwheelAnnouncementCtrl?.close?.({ markDismissed: false });
        if (isPinwheelMusicActive) {
          pausePinwheelMusic({ silent: true });
        }
      }
    });
    pinwheelVisObserver.observe(viewWorld, { attributes: true, attributeFilter: ['class'] });
  }

  return controllerInstance;
}
