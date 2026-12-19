/**
 * OUR LITTLE UNIVERSE — ELA'S UNIVERSE: THE SILENT LOTUS (US AGAIN 🌸)
 * Controller & Interactive Experience
 * Canonical Character: Ela
 * Canonical UID: plxSNowjCkOMfUQMAwnZzQPR9Xr1
 * Universe ID: us_again (US AGAIN)
 */

import {
  auth,
  dbSubscribeStarMessages,
  dbSubscribeLetters,
  dbFetchLetters,
  CANONICAL_CHARACTERS
} from './firebase.js';

import {
  initUsAgainBehindView,
  openBehindLotus,
  closeBehindLotus,
  stopUsAgainBehindVideo
} from './usagain_behind_view.js';

export const USAGAIN_TRACK_TITLE = 'Us_ Again';
export const USAGAIN_TRACK_ARTIST = 'SEVENTEEN';
export const USAGAIN_TRACK_DISPLAY = 'Us_ Again — SEVENTEEN';
export const USAGAIN_AUDIO_URL = new URL('./Audio/Us_ Again - Seventeen [LIRIK SUB INDO](MP3_160K).mp3', import.meta.url).href;

const GLOBAL_MUTE_STORAGE_KEY = 'olu_audio_muted';
const USAGAIN_VOLUME_STORAGE_KEY = 'olu_usagain_music_vol';

export function initUsAgainWorld(options = {}) {
  const {
    onShowToast,
    onTriggerSparkle,
    onPauseOtherAudio,
    onOpenResidence,
    onOpenGazebo,
    onNavigateStarMessages,
    onNavigateMoments,
    onNavigateKotakPos,
    onOpenKotakPos,
    onNavigateOrbit,
    onNavigatePhotobooth
  } = options;
  const ELA_CANONICAL_UID = 'plxSNowjCkOMfUQMAwnZzQPR9Xr1';
  let activeUser = null;
  let usagainMailboxUnsub = null;

  // DOM Elements
  const worldSection = document.getElementById('view-usagain-world');
  const fxCanvas = document.getElementById('usagain-fx-canvas');

  // Shared Audio Controller State (Shadow / OLU Reference Architecture)
  let audioCtx = null;
  let isUsAgainMusicActive = false;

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

  function playNote(freq, type = 'sine', duration = 1.6, gainLevel = 0.08) {
    if (isUsAgainMusicMuted) return;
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
      const raw = localStorage.getItem(USAGAIN_VOLUME_STORAGE_KEY);
      if (raw !== null) {
        const parsed = parseFloat(raw);
        if (!Number.isNaN(parsed)) {
          return Math.max(0, Math.min(1, parsed));
        }
      }
    } catch (_) { }
    return 0.7;
  }

  let usagainMusicVolume = readSavedVolume();
  let isUsAgainMusicMuted = readGlobalMute();

  const usagainDiscEl = document.getElementById('usagain-music-disc');
  const usagainTitleEl = document.getElementById('usagain-music-title');
  const usagainSubEl = document.getElementById('usagain-music-sub');
  const usagainProgressFillEl = document.getElementById('usagain-music-progress-fill');
  const btnUsAgainPlay = document.getElementById('btn-usagain-music-play');
  const usagainPlayIconEl = document.getElementById('usagain-play-icon');
  const btnUsAgainMute = document.getElementById('btn-usagain-music-mute');
  const sliderUsAgainVol = document.getElementById('slider-usagain-music-vol');
  const usagainAudioEl = document.getElementById('usagain-mood-audio')
    || (typeof Audio === 'function' ? new Audio(USAGAIN_AUDIO_URL) : null);

  function updateUsAgainMusicUI() {
    if (usagainTitleEl) {
      usagainTitleEl.textContent = USAGAIN_TRACK_DISPLAY;
      usagainTitleEl.title = `${USAGAIN_TRACK_TITLE} — ${USAGAIN_TRACK_ARTIST}`;
    }
    if (usagainSubEl) {
      usagainSubEl.textContent = 'US AGAIN · The Silent Lotus';
    }
    if (usagainDiscEl) {
      usagainDiscEl.classList.toggle('playing', isUsAgainMusicActive);
      usagainDiscEl.classList.toggle('is-playing', isUsAgainMusicActive);
    }
    if (btnUsAgainPlay) {
      btnUsAgainPlay.classList.toggle('is-playing', isUsAgainMusicActive);
      btnUsAgainPlay.setAttribute('aria-pressed', isUsAgainMusicActive ? 'true' : 'false');
      btnUsAgainPlay.title = isUsAgainMusicActive
        ? `Jeda ${USAGAIN_TRACK_TITLE} — ${USAGAIN_TRACK_ARTIST}`
        : `Putar ${USAGAIN_TRACK_TITLE} — ${USAGAIN_TRACK_ARTIST}`;
    }
    if (usagainPlayIconEl) {
      usagainPlayIconEl.textContent = isUsAgainMusicActive ? '⏸' : '▶';
    }
    if (btnUsAgainMute) {
      btnUsAgainMute.classList.toggle('is-muted', isUsAgainMusicMuted || usagainMusicVolume === 0);
      btnUsAgainMute.setAttribute('aria-pressed', isUsAgainMusicMuted ? 'true' : 'false');
      btnUsAgainMute.textContent = (isUsAgainMusicMuted || usagainMusicVolume === 0)
        ? '🔇'
        : (usagainMusicVolume <= 0.45 ? '🔉' : '🔊');
    }
    if (sliderUsAgainVol) {
      sliderUsAgainVol.value = isUsAgainMusicMuted ? 0 : Math.round(usagainMusicVolume * 100);
    }
    if (usagainProgressFillEl && usagainAudioEl && Number.isFinite(usagainAudioEl.duration) && usagainAudioEl.duration > 0) {
      const pct = Math.max(0, Math.min(100, (usagainAudioEl.currentTime / usagainAudioEl.duration) * 100));
      usagainProgressFillEl.style.width = `${pct.toFixed(1)}%`;
    } else if (usagainProgressFillEl && !isUsAgainMusicActive) {
      usagainProgressFillEl.style.width = '0%';
    }
  }

  function syncUsAgainAudioProperties() {
    if (!usagainAudioEl) {
      updateUsAgainMusicUI();
      return;
    }
    if (!usagainAudioEl.src) {
      usagainAudioEl.src = USAGAIN_AUDIO_URL;
    }
    usagainAudioEl.loop = true;
    usagainAudioEl.autoplay = false;
    usagainAudioEl.muted = Boolean(isUsAgainMusicMuted);
    usagainAudioEl.volume = isUsAgainMusicMuted ? 0 : usagainMusicVolume;
    updateUsAgainMusicUI();
  }

  function pauseUsAgainMusic({ silent = true } = {}) {
    isUsAgainMusicActive = false;
    if (usagainAudioEl && !usagainAudioEl.paused) {
      try {
        usagainAudioEl.pause();
      } catch (_) { }
    }
    updateUsAgainMusicUI();
    if (!silent && onShowToast) {
      onShowToast(`⏸ ${USAGAIN_TRACK_TITLE} — ${USAGAIN_TRACK_ARTIST} dijeda 🌸`);
    }
  }

  async function playUsAgainMusic({ silent = false } = {}) {
    isUsAgainMusicMuted = readGlobalMute();
    syncUsAgainAudioProperties();

    if (typeof onPauseOtherAudio === 'function') {
      try { onPauseOtherAudio(); } catch (_) { }
    }
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      try {
        window.dispatchEvent(new CustomEvent('olu:universe-bgm-start', {
          detail: { source: 'usagain-mood' }
        }));
      } catch (_) { }
    }

    if (!usagainAudioEl) return false;
    if (!usagainAudioEl.src) {
      usagainAudioEl.src = USAGAIN_AUDIO_URL;
    }

    isUsAgainMusicActive = true;
    updateUsAgainMusicUI();

    try {
      const playPromise = usagainAudioEl.play();
      if (playPromise && typeof playPromise.then === 'function') {
        await playPromise;
      }
      if (!silent && onShowToast) {
        if (isUsAgainMusicMuted || usagainMusicVolume === 0) {
          onShowToast(`🔇 Audio sedang bisu (Mute) · ${USAGAIN_TRACK_TITLE} — ${USAGAIN_TRACK_ARTIST}`);
        } else {
          onShowToast(`♫ Memutar: ${USAGAIN_TRACK_TITLE} — ${USAGAIN_TRACK_ARTIST} 🌸`);
        }
      }
      return true;
    } catch (err) {
      isUsAgainMusicActive = false;
      updateUsAgainMusicUI();
      if (!silent && onShowToast) {
        onShowToast(`🌸 Klik tombol Putar untuk mendengarkan ${USAGAIN_TRACK_TITLE} — ${USAGAIN_TRACK_ARTIST}`);
      }
      console.warn('US AGAIN audio playback prevented or unavailable:', err);
      return false;
    }
  }

  function toggleUsAgainMusic() {
    if (isUsAgainMusicActive) {
      pauseUsAgainMusic({ silent: false });
    } else {
      playUsAgainMusic({ silent: false });
    }
  }

  function setUsAgainMusicVolume(nextVol, { persist = true } = {}) {
    const clamped = Math.max(0, Math.min(1, Number(nextVol)));
    usagainMusicVolume = Number.isNaN(clamped) ? 0.7 : clamped;
    if (usagainMusicVolume > 0 && isUsAgainMusicMuted) {
      isUsAgainMusicMuted = false;
      writeGlobalMute(false);
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        try {
          window.dispatchEvent(new CustomEvent('olu:audio-muted-change', { detail: { muted: false, source: 'usagain-mood' } }));
        } catch (_) { }
      }
    }
    if (persist) {
      try { localStorage.setItem(USAGAIN_VOLUME_STORAGE_KEY, String(usagainMusicVolume)); } catch (_) { }
    }
    syncUsAgainAudioProperties();
  }

  function setUsAgainMusicMuted(nextMuted, { persist = true, notify = true } = {}) {
    isUsAgainMusicMuted = Boolean(nextMuted);
    if (persist) {
      writeGlobalMute(isUsAgainMusicMuted);
    }
    syncUsAgainAudioProperties();
    if (notify && typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      try {
        window.dispatchEvent(new CustomEvent('olu:audio-muted-change', { detail: { muted: isUsAgainMusicMuted, source: 'usagain-mood' } }));
      } catch (_) { }
    }
    return isUsAgainMusicMuted;
  }

  function toggleUsAgainMusicMute() {
    const next = setUsAgainMusicMuted(!isUsAgainMusicMuted, { persist: true, notify: true });
    if (onShowToast) {
      onShowToast(next
        ? `🔇 Audio US AGAIN dibisukan (${USAGAIN_TRACK_TITLE} — ${USAGAIN_TRACK_ARTIST})`
        : `🔊 Audio US AGAIN aktif (${USAGAIN_TRACK_TITLE} — ${USAGAIN_TRACK_ARTIST})`);
    }
    return next;
  }

  function syncUsAgainAudioMutePreference() {
    isUsAgainMusicMuted = readGlobalMute();
    syncUsAgainAudioProperties();
  }

  if (usagainAudioEl) {
    usagainAudioEl.preload = 'none';
    usagainAudioEl.loop = true;
    usagainAudioEl.autoplay = false;
    usagainAudioEl.src = USAGAIN_AUDIO_URL;
    usagainAudioEl.addEventListener('play', () => {
      isUsAgainMusicActive = true;
      updateUsAgainMusicUI();
    });
    usagainAudioEl.addEventListener('pause', () => {
      if (isUsAgainMusicActive) {
        isUsAgainMusicActive = false;
        updateUsAgainMusicUI();
      }
    });
    usagainAudioEl.addEventListener('timeupdate', updateUsAgainMusicUI);
    usagainAudioEl.addEventListener('ended', () => {
      if (!usagainAudioEl.loop) {
        isUsAgainMusicActive = false;
        updateUsAgainMusicUI();
      }
    });
    syncUsAgainAudioProperties();
  }

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('olu:universe-bgm-start', (e) => {
      if (e?.detail?.source && e.detail.source !== 'usagain-mood') {
        pauseUsAgainMusic({ silent: true });
      }
    });
    window.addEventListener('olu:audio-muted-change', (e) => {
      if (e?.detail?.source !== 'usagain-mood') {
        syncUsAgainAudioMutePreference();
      }
    });
    window.addEventListener('storage', (e) => {
      if (e?.key === GLOBAL_MUTE_STORAGE_KEY) {
        syncUsAgainAudioMutePreference();
      }
    });
  }

  const togglePlayMusic = toggleUsAgainMusic;

  // --- Canvas FX: Falling Pink Lotus Petals & Floating Butterflies ---
  let fxAnimationId = null;
  const particles = [];
  const butterflies = [];

  function initFxCanvas() {
    if (!fxCanvas) return;
    const ctx = fxCanvas.getContext('2d');
    if (!ctx) return;

    function resize() {
      fxCanvas.width = window.innerWidth;
      fxCanvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    // Initialize 36 lotus petals
    particles.length = 0;
    for (let i = 0; i < 36; i++) {
      particles.push({
        x: Math.random() * fxCanvas.width,
        y: Math.random() * fxCanvas.height,
        size: Math.random() * 5 + 3,
        speedY: Math.random() * 0.7 + 0.3,
        speedX: Math.random() * 0.6 - 0.3,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.02,
        opacity: Math.random() * 0.6 + 0.3
      });
    }

    // Initialize 6 glowing butterflies
    butterflies.length = 0;
    for (let i = 0; i < 6; i++) {
      butterflies.push({
        x: Math.random() * fxCanvas.width,
        y: Math.random() * fxCanvas.height * 0.7 + fxCanvas.height * 0.2,
        speedX: (Math.random() - 0.5) * 0.8,
        speedY: (Math.random() - 0.5) * 0.5,
        wingPhase: Math.random() * Math.PI * 2,
        size: Math.random() * 4 + 5,
        opacity: Math.random() * 0.4 + 0.5
      });
    }

    function render() {
      ctx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);

      // Render Lotus Petals
      particles.forEach(p => {
        p.y += p.speedY;
        p.x += p.speedX;
        p.rotation += p.rotationSpeed;

        if (p.y > fxCanvas.height) {
          p.y = -10;
          p.x = Math.random() * fxCanvas.width;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.beginPath();
        // Draw delicate oval petal
        ctx.ellipse(0, 0, p.size, p.size * 1.8, 0, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(244, 114, 182, ${p.opacity})`;
        ctx.shadowColor = 'rgba(251, 207, 232, 0.6)';
        ctx.shadowBlur = 6;
        ctx.fill();
        ctx.restore();
      });

      // Render Floating Butterflies
      butterflies.forEach(b => {
        b.x += b.speedX;
        b.y += b.speedY;
        b.wingPhase += 0.12;

        if (b.x < 0) b.x = fxCanvas.width;
        if (b.x > fxCanvas.width) b.x = 0;
        if (b.y < fxCanvas.height * 0.1) b.y = fxCanvas.height * 0.8;
        if (b.y > fxCanvas.height * 0.9) b.y = fxCanvas.height * 0.2;

        const wingSpan = Math.sin(b.wingPhase) * b.size;

        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.fillStyle = `rgba(251, 207, 232, ${b.opacity})`;
        ctx.shadowColor = 'rgba(244, 114, 182, 0.8)';
        ctx.shadowBlur = 10;

        // Left Wing
        ctx.beginPath();
        ctx.ellipse(-wingSpan / 2, 0, Math.abs(wingSpan) / 2, b.size, Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();

        // Right Wing
        ctx.beginPath();
        ctx.ellipse(wingSpan / 2, 0, Math.abs(wingSpan) / 2, b.size, -Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      });

      fxAnimationId = requestAnimationFrame(render);
    }

    render();
  }

  // --- Modal Management & Hotspots ---
  function openUsAgainModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    if (onTriggerSparkle) {
      onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 2);
    }
  }

  function closeUsAgainModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
  }

  // --- Storage Scoped to Ela's UID ---
  function getScopedKey(suffix) {
    const uid = activeUser?.uid || ELA_CANONICAL_UID;
    return `olu_usagain_${uid}_${suffix}`;
  }

  // 1. My Residence — Profile & Zen Arrangement
  function setupResidenceModal() {
    const form = document.getElementById('form-usagain-residence');
    const bioInput = document.getElementById('usagain-residence-bio');
    const hobbyInput = document.getElementById('usagain-residence-hobbies');
    const meditationCornerInput = document.getElementById('usagain-residence-meditation');

    // Load saved
    try {
      const savedBio = localStorage.getItem(getScopedKey('bio')) || 'In the silence of the night, I find my peace. The lotus blooms unseen, spreading fragrance into eternity.';
      const savedHobby = localStorage.getItem(getScopedKey('hobbies')) || 'Meditation, Japanese Tea Ceremony, Poetry, Horror Movies';
      const savedMed = localStorage.getItem(getScopedKey('meditation_corner')) || 'Tatami Mat, Incense Burner, White Crane Screen';
      if (bioInput) bioInput.value = savedBio;
      if (hobbyInput) hobbyInput.value = savedHobby;
      if (meditationCornerInput) meditationCornerInput.value = savedMed;
    } catch (_) { }

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        try {
          if (bioInput) localStorage.setItem(getScopedKey('bio'), bioInput.value.trim());
          if (hobbyInput) localStorage.setItem(getScopedKey('hobbies'), hobbyInput.value.trim());
          if (meditationCornerInput) localStorage.setItem(getScopedKey('meditation_corner'), meditationCornerInput.value.trim());
          if (onShowToast) onShowToast('🌸 Pengaturan Rumah Ela berhasil disimpan!');
          closeUsAgainModal('usagain-residence-modal');
        } catch (_) { }
      });
    }
  }

  // 2. Lotus Pond — Fishing Activity & Fish Collection
  const FISH_TYPES = [
    { name: 'Moonlit Lotus Koi', rarity: 'Legendary ⭐⭐⭐', icon: '🐟', desc: 'Ikan koi bersisik mutiara perak yang hanya berenang di bawah pantulan bulan purnama.' },
    { name: 'Golden Sakura Carp', rarity: 'Rare ⭐⭐', icon: '🐠', desc: 'Ikan mas anggun berwarna merah muda keemasan seperti kelopak sakura gugur.' },
    { name: 'Lavender Stardust Guppy', rarity: 'Common ⭐', icon: '🐡', desc: 'Ikan kecil berwarna lavender berkilau yang suka berkumpul di akar bunga teratai.' },
    { name: 'Celestial Amethyst Betta', rarity: 'Epic ⭐⭐⭐', icon: '🐬', desc: 'Ikan petarung berekor ungu violet panjang yang memancarkan pendaran cahaya malam.' }
  ];

  function setupPondFishing() {
    const btnFish = document.getElementById('btn-usagain-start-fishing');
    const fishStatus = document.getElementById('usagain-fish-status');
    const collectionList = document.getElementById('usagain-fish-collection-list');

    function renderCollection() {
      if (!collectionList) return;
      try {
        const saved = JSON.parse(localStorage.getItem(getScopedKey('fish_collection')) || '[]');
        if (saved.length === 0) {
          collectionList.innerHTML = '<p class="text-sm text-pink-200/60 italic">Belum ada tangkapan ikan. Lempar pancingmu ke dalam danau teratai!</p>';
        } else {
          collectionList.innerHTML = saved.map(item => `
            <div class="usagain-card-box flex items-center justify-between">
              <div class="flex items-center gap-2">
                <span class="text-xl">${item.icon}</span>
                <div>
                  <div class="font-bold text-white text-xs">${item.name}</div>
                  <div class="text-[10px] text-pink-200/70">${item.rarity}</div>
                </div>
              </div>
              <span class="text-[10px] text-pink-300 font-mono">${item.time}</span>
            </div>
          `).join('');
        }
      } catch (_) { }
    }

    renderCollection();

    if (btnFish) {
      btnFish.addEventListener('click', () => {
        btnFish.disabled = true;
        if (fishStatus) fishStatus.textContent = '🎣 Melemparkan kail ke danau teratai... Tunggu umpan tersentuh air...';

        setTimeout(() => {
          if (fishStatus) fishStatus.textContent = '🌊 Ada riak air! Menarik pancing perlahan...';
          setTimeout(() => {
            const caught = FISH_TYPES[Math.floor(Math.random() * FISH_TYPES.length)];
            const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            if (fishStatus) fishStatus.textContent = `✨ Berhasil menangkap: ${caught.name} (${caught.rarity})!`;

            try {
              const current = JSON.parse(localStorage.getItem(getScopedKey('fish_collection')) || '[]');
              current.unshift({ ...caught, time: timeStr });
              localStorage.setItem(getScopedKey('fish_collection'), JSON.stringify(current.slice(0, 15)));
              renderCollection();
            } catch (_) { }

            if (onShowToast) onShowToast(`🎣 Berhasil menangkap ${caught.name}!`);
            if (onTriggerSparkle) onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 2);
            btnFish.disabled = false;
          }, 1500);
        }, 1500);
      });
    }
  }

  // 3. Meditation Gazebo — Breathing Exercise & Timer
  function setupMeditationGazebo() {
    const btnStartMed = document.getElementById('btn-usagain-meditation-start');
    const breathCircle = document.getElementById('usagain-breath-circle');
    const breathText = document.getElementById('usagain-breath-text');
    let medTimer = null;
    let isMeditating = false;

    if (btnStartMed && breathCircle && breathText) {
      btnStartMed.addEventListener('click', () => {
        if (isMeditating) {
          isMeditating = false;
          clearInterval(medTimer);
          btnStartMed.textContent = 'Mulai Meditasi (3 Menit)';
          breathText.textContent = 'Tarik napas perlahan...';
          breathCircle.style.transform = 'scale(1)';
        } else {
          isMeditating = true;
          btnStartMed.textContent = 'Selesaikan Meditasi';
          let cycle = 0;
          medTimer = setInterval(() => {
            cycle = (cycle + 1) % 3;
            if (cycle === 0) {
              breathText.textContent = '🌸 Tarik napas lembut (Inhale)...';
              breathCircle.style.transform = 'scale(1.4)';
              breathCircle.style.borderColor = '#f472b6';
            } else if (cycle === 1) {
              breathText.textContent = '✨ Tahan napas dengan tenang (Hold)...';
              breathCircle.style.transform = 'scale(1.4)';
              breathCircle.style.borderColor = '#c084fc';
            } else {
              breathText.textContent = '🍃 Hembuskan napas perlahan (Exhale)...';
              breathCircle.style.transform = 'scale(1)';
              breathCircle.style.borderColor = 'rgba(244, 114, 182, 0.4)';
            }
          }, 4000);
        }
      });
    }
  }

  // 4. Rose Garden — Bouquet Arranger
  function setupRoseGarden() {
    const btnWater = document.getElementById('btn-usagain-water-garden');
    const btnPick = document.getElementById('btn-usagain-pick-rose');
    const gardenStatus = document.getElementById('usagain-garden-status');
    const bouquetCounter = document.getElementById('usagain-bouquet-count');

    function updateCount() {
      try {
        const count = parseInt(localStorage.getItem(getScopedKey('rose_count')) || '3', 10);
        if (bouquetCounter) bouquetCounter.textContent = count;
      } catch (_) { }
    }
    updateCount();

    if (btnWater) {
      btnWater.addEventListener('click', () => {
        if (gardenStatus) gardenStatus.textContent = '💧 Menyiram tanaman mawar & lavender dengan embun rembulan... Bunga bermekaran indah!';
        if (onShowToast) onShowToast('💧 Mawar merah muda bermekaran segar di taman Ela!');
        if (onTriggerSparkle) onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 2);
      });
    }

    if (btnPick) {
      btnPick.addEventListener('click', () => {
        try {
          const current = parseInt(localStorage.getItem(getScopedKey('rose_count')) || '3', 10) + 1;
          localStorage.setItem(getScopedKey('rose_count'), current.toString());
          updateCount();
          if (gardenStatus) gardenStatus.textContent = '🌹 Memetik satu tangkai mawar merah muda untuk dirangkai menjadi buket!';
          if (onShowToast) onShowToast('🌹 Mawar berhasil ditambahkan ke koleksi buket!');
        } catch (_) { }
      });
    }
  }

  // 5. Private Cinema — Horror Movie Watchlist
  function setupCinemaWatchlist() {
    const listEl = document.getElementById('usagain-cinema-watchlist');
    const btnAdd = document.getElementById('btn-usagain-add-movie');
    const movieInput = document.getElementById('usagain-new-movie-input');

    const DEFAULT_MOVIES = [
      { title: 'A Tale of Two Sisters (Janghwa, Hongryeon)', genre: 'Psychological Horror / Mystery', watched: true },
      { title: 'Incantation (咒)', genre: 'Found Footage / Folk Horror', watched: true },
      { title: 'The Medium (ร่างทรง)', genre: 'Supernatural Shamanism Horror', watched: false },
      { title: 'Noroi: The Curse', genre: 'Occult Mystery Documentarian', watched: false }
    ];

    function renderMovies() {
      if (!listEl) return;
      try {
        const movies = JSON.parse(localStorage.getItem(getScopedKey('movie_watchlist')) || JSON.stringify(DEFAULT_MOVIES));
        listEl.innerHTML = movies.map((m, idx) => `
          <div class="usagain-card-box flex items-center justify-between">
            <div>
              <div class="font-bold text-white text-xs ${m.watched ? 'line-through text-pink-300/60' : ''}">🎬 ${m.title}</div>
              <div class="text-[10px] text-pink-200/70">${m.genre}</div>
            </div>
            <button type="button" class="text-xs px-2 py-1 rounded bg-pink-500/20 hover:bg-pink-500/40 border border-pink-400/40 text-pink-200 cursor-pointer" data-movie-idx="${idx}">
              ${m.watched ? '✓ Ditonton' : 'Tandai Tonton'}
            </button>
          </div>
        `).join('');

        listEl.querySelectorAll('button[data-movie-idx]').forEach(btn => {
          btn.addEventListener('click', (e) => {
            const idx = parseInt(btn.getAttribute('data-movie-idx'), 10);
            movies[idx].watched = !movies[idx].watched;
            localStorage.setItem(getScopedKey('movie_watchlist'), JSON.stringify(movies));
            renderMovies();
          });
        });
      } catch (_) { }
    }

    renderMovies();

    if (btnAdd && movieInput) {
      btnAdd.addEventListener('click', () => {
        const val = movieInput.value.trim();
        if (!val) return;
        try {
          const movies = JSON.parse(localStorage.getItem(getScopedKey('movie_watchlist')) || JSON.stringify(DEFAULT_MOVIES));
          movies.unshift({ title: val, genre: 'Personal Recommendation', watched: false });
          localStorage.setItem(getScopedKey('movie_watchlist'), JSON.stringify(movies));
          movieInput.value = '';
          renderMovies();
          if (onShowToast) onShowToast(`🎬 Film "${val}" ditambahkan ke watchlist bioskop pribadi!`);
        } catch (_) { }
      });
    }
  }

  // 6. Lotus Library — Books & Philosophy Reading List
  function setupLibraryList() {
    const listEl = document.getElementById('usagain-library-booklist');
    const btnAdd = document.getElementById('btn-usagain-add-book');
    const bookInput = document.getElementById('usagain-new-book-input');

    const DEFAULT_BOOKS = [
      { title: 'The Heart of the Buddha\'s Teaching', author: 'Thich Nhat Hanh', status: 'Selesai Dibaca' },
      { title: 'Zen Mind, Beginner\'s Mind', author: 'Shunryu Suzuki', status: 'Sedang Dibaca' },
      { title: 'No Death, No Fear', author: 'Thich Nhat Hanh', status: 'Daftar Bacaan' }
    ];

    function renderBooks() {
      if (!listEl) return;
      try {
        const books = JSON.parse(localStorage.getItem(getScopedKey('library_books')) || JSON.stringify(DEFAULT_BOOKS));
        listEl.innerHTML = books.map(b => `
          <div class="usagain-card-box flex items-center justify-between">
            <div>
              <div class="font-bold text-white text-xs">📖 ${b.title}</div>
              <div class="text-[10px] text-pink-200/70">Karya: ${b.author}</div>
            </div>
            <span class="text-[10px] px-2 py-0.5 rounded bg-purple-500/20 border border-purple-400/30 text-purple-200">${b.status}</span>
          </div>
        `).join('');
      } catch (_) { }
    }

    renderBooks();

    if (btnAdd && bookInput) {
      btnAdd.addEventListener('click', () => {
        const val = bookInput.value.trim();
        if (!val) return;
        try {
          const books = JSON.parse(localStorage.getItem(getScopedKey('library_books')) || JSON.stringify(DEFAULT_BOOKS));
          books.unshift({ title: val, author: 'Buku Favorit Ela', status: 'Sedang Dibaca' });
          localStorage.setItem(getScopedKey('library_books'), JSON.stringify(books));
          bookInput.value = '';
          renderBooks();
          if (onShowToast) onShowToast(`📖 Buku "${val}" berhasil ditambahkan ke perpustakaan teratai!`);
        } catch (_) { }
      });
    }
  }

  // 7. Star Observatory — Constellation Viewer & Star Messages
  const STORAGE_KEY_ASTRONOMY = `olu_astronomy_log_${ELA_CANONICAL_UID}`;
  let usagainStarMessagesUnsub = null;

  const CONSTELLATIONS = [
    { name: 'Eternal Lotus (Rasi Teratai Abadi)', symbol: '🪷', desc: 'Gugusan 7 bintang lavender utara yang melambangkan kemurnian jiwa dan ketenangan batin.' },
    { name: 'Silver Crane (Rasi Bangau Perak)', symbol: '🪶', desc: 'Rasi pelindung suaka yang terbang mengitari rembulan purnama, melambangkan kedamaian dan umur panjang.' },
    { name: 'Moon Archer (Rasi Pemanah Rembulan)', symbol: '🏹', desc: 'Gugusan bintang keemasan yang menunjuk ke arah bintang fajar, melambangkan keteguhan arah hati.' },
    { name: 'Silent Stream (Rasi Aliran Sunyi)', symbol: '🌊', desc: 'Jalur sungai bintang yang mengalirkan keheningan kosmik ke danau suaka The Silent Lotus.' }
  ];
  let currentConstellationIdx = 0;

  function updateConstellationUI() {
    const c = CONSTELLATIONS[currentConstellationIdx];
    const nameEl = document.getElementById('usagain-constellation-name');
    const symbolEl = document.getElementById('usagain-constellation-symbol');
    const descEl = document.getElementById('usagain-constellation-desc');

    if (nameEl) nameEl.textContent = c.name;
    if (symbolEl) symbolEl.textContent = c.symbol;
    if (descEl) descEl.textContent = c.desc;
  }

  function logAstronomyObservation() {
    const c = CONSTELLATIONS[currentConstellationIdx];
    try {
      const existing = JSON.parse(localStorage.getItem(STORAGE_KEY_ASTRONOMY) || '[]');
      const entry = {
        name: c.name,
        symbol: c.symbol,
        timestamp: Date.now(),
        dateStr: new Date().toLocaleDateString('id-ID', { hour: '2-digit', minute: '2-digit' })
      };
      existing.unshift(entry);
      localStorage.setItem(STORAGE_KEY_ASTRONOMY, JSON.stringify(existing.slice(0, 30)));
      if (onShowToast) onShowToast(`✨ Pengamatan tercatat: ${c.name} telah disimpan ke Jurnal Astronomi!`);
    } catch (_) { }
  }

  function updateUsAgainObservatoryBadge(unreadCount) {
    const badge = document.getElementById('usagain-observatory-unread-badge');
    const modalTag = document.getElementById('usagain-observatory-modal-unread-count');
    const btn = document.getElementById('btn-loc-usagain-observatory') || document.querySelector('.btn-loc-usagain-observatory');
    if (badge) {
      if (unreadCount > 0) {
        badge.textContent = unreadCount > 99 ? '99+' : unreadCount;
        badge.style.display = 'flex';
      } else {
        badge.style.display = 'none';
      }
    }
    if (modalTag) {
      modalTag.textContent = `${unreadCount} Pesan Belum Dibaca`;
    }
    if (btn) {
      btn.classList.toggle('has-unread', unreadCount > 0);
    }
  }

  function subscribeUsAgainStarMessagesUnread(targetUid = ELA_CANONICAL_UID) {
    if (typeof usagainStarMessagesUnsub === 'function') {
      try { usagainStarMessagesUnsub(); } catch (_) { }
      usagainStarMessagesUnsub = null;
    }
    try {
      usagainStarMessagesUnsub = dbSubscribeStarMessages({ uid: targetUid }, (stars) => {
        const incoming = (stars || []).filter(s => s.recipientUid === targetUid || s.recipientCharacter === 'ela');
        const unread = incoming.filter(s => !s.read).length;
        updateUsAgainObservatoryBadge(unread);
      }, (err) => {
        console.warn('Notice subscribing US AGAIN star messages unread:', err);
        try {
          const cached = JSON.parse(localStorage.getItem(`olu_star_messages_${targetUid}`) || '[]');
          const incoming = (cached || []).filter(s => s.recipientUid === targetUid || s.recipientCharacter === 'ela');
          const unread = incoming.filter(s => !s.read).length;
          updateUsAgainObservatoryBadge(unread);
        } catch (_) { }
      });
    } catch (e) {
      console.warn('Error subscribing to US AGAIN star messages:', e);
    }
  }

  async function openSharedStarMessages(e) {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    if (onTriggerSparkle) {
      const x = e?.clientX || window.innerWidth / 2;
      const y = e?.clientY || window.innerHeight / 3;
      onTriggerSparkle(x, y);
    }
    playNote(523.25, 'sine', 0.6, 0.08); // C5 crystalline chime
    closeUsAgainModal('usagain-observatory-modal');
    closeUsAgainWorld();

    if (typeof onNavigateStarMessages === 'function') {
      onNavigateStarMessages('us_again');
    } else if (typeof window.ensureStarMessagesController === 'function') {
      const ctrl = await window.ensureStarMessagesController();
      if (ctrl && typeof ctrl.openStarMessages === 'function') {
        ctrl.openStarMessages('us_again', 'ela');
      }
    } else {
      document.querySelectorAll('.view-section').forEach(s => s.classList.remove('active'));
      const starView = document.getElementById('view-star-messages');
      if (starView) starView.classList.add('active');
    }
  }

  function setupObservatory() {
    updateConstellationUI();

    const btnCycle = document.getElementById('btn-usagain-cycle-constellation');
    if (btnCycle) {
      btnCycle.addEventListener('click', (e) => {
        if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
        currentConstellationIdx = (currentConstellationIdx + 1) % CONSTELLATIONS.length;
        updateConstellationUI();
        playNote(440.0, 'sine', 0.8, 0.05);
      });
    }

    const btnLog = document.getElementById('btn-usagain-log-constellation');
    if (btnLog) {
      btnLog.addEventListener('click', (e) => {
        if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
        logAstronomyObservation();
        playNote(523.25, 'triangle', 1.0, 0.06);
      });
    }

    const btnOpenStar = document.getElementById('btn-usagain-open-starmessages');
    if (btnOpenStar) {
      btnOpenStar.addEventListener('click', (e) => {
        openSharedStarMessages(e);
      });
    }
  }

  // 8. Private Mailbox — Kotak Pos
  function updateMailboxUnreadBadge(unreadCount) {
    const badge = document.getElementById('usagain-mailbox-unread-badge');
    const modalCount = document.getElementById('usagain-mailbox-modal-unread-count');
    const btnLoc = document.getElementById('btn-loc-usagain-mailbox');

    if (badge) {
      if (unreadCount > 0) {
        badge.style.display = 'flex';
        badge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
      } else {
        badge.style.display = 'none';
      }
    }
    if (modalCount) {
      modalCount.textContent = String(unreadCount || 0);
    }
    if (btnLoc) {
      btnLoc.classList.toggle('has-unread', unreadCount > 0);
    }
  }

  function subscribeMailboxUnread(uid) {
    if (typeof usagainMailboxUnsub === 'function') {
      try { usagainMailboxUnsub(); } catch (_) { }
      usagainMailboxUnsub = null;
    }
    const resolvedUid = auth?.currentUser?.uid || uid || activeUser?.uid || null;
    if (!auth?.currentUser?.uid || resolvedUid !== ELA_CANONICAL_UID) {
      updateMailboxUnreadBadge(0);
      return;
    }
    const targetUid = ELA_CANONICAL_UID;
    try {
      usagainMailboxUnsub = dbSubscribeLetters({ uid: targetUid }, (letters) => {
        const unread = (letters || []).filter(l => l.recipientUid === targetUid && !l.read && !l.deletedByRecipient).length;
        updateMailboxUnreadBadge(unread);
      }, (err) => {
        console.warn('Notice subscribing Ela mailbox unread:', err);
        dbFetchLetters({ uid: targetUid }).then(letters => {
          const unread = (letters || []).filter(l => l.recipientUid === targetUid && !l.read && !l.deletedByRecipient).length;
          updateMailboxUnreadBadge(unread);
        }).catch(() => { });
      });
    } catch (e) {
      console.warn('Notice setting up Ela mailbox unread listener:', e);
    }
  }

  function openElaMailbox(e, initialTab = 'inbox', prefillOptions = null) {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    playNote(523.25, 0.4, 'sine', 0.12);
    if (onTriggerSparkle) {
      const x = e?.clientX || window.innerWidth / 2;
      const y = e?.clientY || window.innerHeight / 3;
      onTriggerSparkle(x, y);
    }
    closeUsAgainModal('usagain-mailbox-modal');
    if (worldSection) {
      worldSection.classList.remove('active');
      worldSection.setAttribute('aria-hidden', 'true');
    }

    if (typeof onNavigateKotakPos === 'function') {
      if (!prefillOptions) {
        onNavigateKotakPos('us_again', 'ela', initialTab || 'inbox');
      } else {
        onNavigateKotakPos('us_again', 'ela', initialTab || 'inbox', prefillOptions);
      }
    } else if (typeof onOpenKotakPos === 'function') {
      onOpenKotakPos(initialTab || 'inbox', prefillOptions);
    } else if (typeof window.kotakPosController?.openKotakPos === 'function') {
      window.kotakPosController.openKotakPos('us_again', 'ela', initialTab || 'inbox', prefillOptions);
    } else if (typeof window.ensureKotakPosController === 'function') {
      window.ensureKotakPosController().then(ctrl => {
        if (ctrl && typeof ctrl.openKotakPos === 'function') {
          ctrl.openKotakPos('us_again', 'ela', initialTab || 'inbox', prefillOptions);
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

  function setupMailbox() {
    const btnOpenMailbox = document.getElementById('btn-usagain-open-mailbox');
    if (btnOpenMailbox) {
      btnOpenMailbox.addEventListener('click', (e) => {
        openElaMailbox(e, 'inbox');
      });
    }

    const btnNavMailbox = document.getElementById('btn-usagain-nav-mailbox');
    if (btnNavMailbox) {
      btnNavMailbox.addEventListener('click', (e) => {
        openElaMailbox(e, 'inbox');
      });
    }

    const form = document.getElementById('form-usagain-mailbox');
    const inputMsg = document.getElementById('usagain-mailbox-message');
    const listEl = document.getElementById('usagain-mailbox-list');

    function renderLetters() {
      if (!listEl) return;
      try {
        const letters = JSON.parse(localStorage.getItem(getScopedKey('mailbox_letters')) || '[]');
        if (letters.length === 0) {
          listEl.innerHTML = '<p class="text-xs text-pink-200/60 italic">Belum ada catatan doa pribadi tersimpan.</p>';
        } else {
          listEl.innerHTML = letters.map(item => `
            <div class="usagain-card-box">
              <div class="flex items-center justify-between mb-1">
                <span class="text-xs font-bold text-pink-300">✉️ Dari: ${item.sender || 'Ela'}</span>
                <span class="text-[10px] text-pink-200/60">${item.date}</span>
              </div>
              <p class="text-xs text-white/90 leading-relaxed">${item.body}</p>
            </div>
          `).join('');
        }
      } catch (_) { }
    }

    renderLetters();

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = inputMsg?.value?.trim();
        if (!text) {
          if (onShowToast) onShowToast('⚠️ Tuliskan isi surat sebelum melanjutkan.');
          return;
        }
        if (inputMsg) inputMsg.value = '';
        openElaMailbox(e, 'compose', { recipientCharacter: 'ela', body: text });
      });
    }
  }

  // --- Attach Event Listeners ---
  function setupEventListeners() {
    // Music Controls (Shared OLU Audio Architecture)
    if (btnUsAgainPlay) {
      btnUsAgainPlay.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleUsAgainMusic();
      });
    }
    if (btnUsAgainMute) {
      btnUsAgainMute.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleUsAgainMusicMute();
      });
    }
    if (sliderUsAgainVol) {
      sliderUsAgainVol.addEventListener('input', (e) => {
        e.stopPropagation();
        const val = parseFloat(e.target.value);
        setUsAgainMusicVolume(Number.isNaN(val) ? 0.7 : val / 100);
      });
      sliderUsAgainVol.addEventListener('click', (e) => e.stopPropagation());
    }

    // Hotspot Buttons (Meditation Gazebo launches the full interactive Gazebo view when wired)
    const hotspots = [
      { btnId: 'btn-loc-usagain-observatory', modalId: 'usagain-observatory-modal' },
      { btnId: 'btn-loc-usagain-residence', modalId: 'usagain-residence-modal' },
      { btnId: 'btn-loc-usagain-cinema', modalId: 'usagain-cinema-modal' },
      { btnId: 'btn-loc-usagain-library', modalId: 'usagain-library-modal' },
      { btnId: 'btn-loc-usagain-mailbox', modalId: 'usagain-mailbox-modal' },
      { btnId: 'btn-loc-usagain-garden', modalId: 'usagain-garden-modal' },
      { btnId: 'btn-loc-usagain-pond', modalId: 'usagain-pond-modal' }
    ];

    hotspots.forEach(({ btnId, modalId }) => {
      const btn = document.getElementById(btnId);
      if (btn) {
        btn.addEventListener('click', () => openUsAgainModal(modalId));
      }
    });

    const btnGazeboLoc = document.getElementById('btn-loc-usagain-gazebo');
    if (btnGazeboLoc) {
      btnGazeboLoc.addEventListener('click', () => {
        if (typeof onOpenGazebo === 'function') {
          onOpenGazebo();
        } else {
          openUsAgainModal('usagain-gazebo-modal');
        }
      });
    }

    // Close Modal Buttons
    const closeButtons = [
      { btnId: 'btn-close-usagain-observatory', modalId: 'usagain-observatory-modal' },
      { btnId: 'btn-close-usagain-residence', modalId: 'usagain-residence-modal' },
      { btnId: 'btn-close-usagain-cinema', modalId: 'usagain-cinema-modal' },
      { btnId: 'btn-close-usagain-library', modalId: 'usagain-library-modal' },
      { btnId: 'btn-close-usagain-gazebo', modalId: 'usagain-gazebo-modal' },
      { btnId: 'btn-close-usagain-mailbox', modalId: 'usagain-mailbox-modal' },
      { btnId: 'btn-close-usagain-garden', modalId: 'usagain-garden-modal' },
      { btnId: 'btn-close-usagain-pond', modalId: 'usagain-pond-modal' },
      { btnId: 'btn-close-usagain-gallery', modalId: 'usagain-gallery-modal' },
      { btnId: 'btn-close-usagain-collection', modalId: 'usagain-collection-modal' },
      { btnId: 'btn-close-usagain-settings', modalId: 'usagain-settings-modal' }
    ];

    closeButtons.forEach(({ btnId, modalId }) => {
      const btn = document.getElementById(btnId);
      if (btn) {
        btn.addEventListener('click', () => closeUsAgainModal(modalId));
      }
    });

    // Enter The Silent Lotus House (2D Simulation)
    const btnEnterLotusHouse = document.getElementById('btn-usagain-enter-lotus-house');
    if (btnEnterLotusHouse) {
      btnEnterLotusHouse.addEventListener('click', () => {
        closeUsAgainModal('usagain-residence-modal');
        if (typeof onOpenResidence === 'function') {
          onOpenResidence();
        }
      });
    }

    // Gallery & Collection Shortcuts
    const btnGallery = document.getElementById('btn-usagain-gallery');
    if (btnGallery) {
      btnGallery.addEventListener('click', () => openUsAgainModal('usagain-gallery-modal'));
    }

    const btnCollection = document.getElementById('btn-usagain-collection');
    if (btnCollection) {
      btnCollection.addEventListener('click', () => openUsAgainModal('usagain-collection-modal'));
    }

    // Top Settings
    const btnSettings = document.getElementById('btn-usagain-settings');
    if (btnSettings) {
      btnSettings.addEventListener('click', () => openUsAgainModal('usagain-settings-modal'));
    }

    // Top Story Navigation Pill -> Open Our Stories
    const btnStory = document.getElementById('btn-usagain-nav-story');
    if (btnStory) {
      btnStory.addEventListener('click', () => {
        pauseUsAgainMusic({ silent: true });
        if (window.storiesController && typeof window.storiesController.openStories === 'function') {
          window.storiesController.openStories();
        } else {
          document.querySelectorAll('.view-section').forEach(s => s.classList.remove('active'));
          const storiesView = document.getElementById('view-our-stories');
          if (storiesView) storiesView.classList.add('active');
        }
      });
    }

    // Top Behind the Lotus Navigation Pill -> Open BEHIND THE LOTUS
    const btnBehindLotus = document.getElementById('btn-usagain-behind');
    if (btnBehindLotus) {
      btnBehindLotus.addEventListener('click', (e) => {
        e.stopPropagation();
        pauseUsAgainMusic({ silent: true });
        openBehindLotus({ onShowToast, onTriggerSparkle });
      });
    }

    // Moments Navigation Helpers for Ela (US AGAIN)
    function openMomentsForEla() {
      pauseUsAgainMusic({ silent: true });
      if (typeof onNavigateMoments === 'function') {
        onNavigateMoments('view-usagain-world', 'ela');
      } else if (window.momentsController && typeof window.momentsController.openMoments === 'function') {
        window.activeCharacterKey = 'ela';
        window.momentsController.openMoments('view-usagain-world', 'ela');
      } else {
        window.activeCharacterKey = 'ela';
        document.querySelectorAll('.view-section').forEach(s => s.classList.remove('active'));
        const momentsView = document.getElementById('view-moments');
        if (momentsView) {
          momentsView.classList.add('active');
          momentsView.setAttribute('aria-hidden', 'false');
        }
      }
    }

    // Top Moments Navigation Pill
    const btnNavMoments = document.getElementById('btn-usagain-nav-moments');
    if (btnNavMoments) {
      btnNavMoments.addEventListener('click', openMomentsForEla);
    }

    // Top Photobooth Navigation Pill
    function openPhotoboothForEla() {
      closeUsAgainWorld();
      if (typeof onNavigatePhotobooth === 'function') {
        onNavigatePhotobooth('view-usagain-world', 'ela');
      } else if (window.photoboothController && typeof window.photoboothController.openPhotobooth === 'function') {
        window.photoboothController.openPhotobooth('view-usagain-world', 'ela');
      }
    }


    const btnNavOrbit = document.getElementById('btn-usagain-nav-orbit');
    if (btnNavOrbit) {
      btnNavOrbit.addEventListener('click', () => {
        closeUsAgainModal('usagain-residence-modal');
        closeUsAgainWorld();
        if (typeof onNavigateOrbit === 'function') {
          onNavigateOrbit('view-usagain-world', 'ela');
        } else if (window.orbitController && typeof window.orbitController.openOrbit === 'function') {
          window.orbitController.openOrbit('view-usagain-world', 'ela');
        } else {
          document.querySelectorAll('.view-section').forEach(v => {
            v.classList.remove('active');
            v.setAttribute('aria-hidden', 'true');
          });
          const orbitEl = document.getElementById('view-orbit');
          if (orbitEl) {
            orbitEl.classList.add('active');
            orbitEl.setAttribute('aria-hidden', 'false');
          }
        }
      });
    }

    // Top Navigation Observatory Pill -> Open Star Observatory directly
    const btnNavObservatory = document.getElementById('btn-usagain-nav-observatory');
    if (btnNavObservatory) {
      btnNavObservatory.addEventListener('click', (e) => {
        openSharedStarMessages(e);
      });
    }

    const btnNavPhotobooth = document.getElementById('btn-usagain-nav-photobooth');
    if (btnNavPhotobooth) {
      btnNavPhotobooth.addEventListener('click', openPhotoboothForEla);
    }

    // Gallery Modal "Buka Our Little Moments" button
    const btnOpenMoments = document.getElementById('btn-usagain-open-moments');
    if (btnOpenMoments) {
      btnOpenMoments.addEventListener('click', () => {
        closeUsAgainModal('usagain-gallery-modal');
        openMomentsForEla();
      });
    }

    // Gallery Modal "Buka Our Little Photo Booth" button
    const btnOpenPhotobooth = document.getElementById('btn-usagain-open-photobooth');
    if (btnOpenPhotobooth) {
      btnOpenPhotobooth.addEventListener('click', () => {
        closeUsAgainModal('usagain-gallery-modal');
        openPhotoboothForEla();
      });
    }

    // Top Explore Universe Pill -> Return to 7 Planets Universe Selection
    const btnExplore = document.getElementById('btn-usagain-nav-explore');
    if (btnExplore) {
      btnExplore.addEventListener('click', () => {
        closeUsAgainWorld();
        const viewPrivate = document.getElementById('view-private-universe');
        if (viewPrivate) {
          viewPrivate.classList.add('active');
          viewPrivate.setAttribute('aria-hidden', 'false');
        }
      });
    }

    // Setup interactive sub-features
    setupResidenceModal();
    setupPondFishing();
    setupMeditationGazebo();
    setupRoseGarden();
    setupCinemaWatchlist();
    setupLibraryList();
    setupObservatory();
    setupMailbox();
  }

  // --- Public Methods ---
  function openUsAgainWorld(user) {
    if (user) {
      activeUser = user;
    }
    document.querySelectorAll('.view-section').forEach(section => {
      section.classList.remove('active');
      section.setAttribute('aria-hidden', 'true');
    });

    if (worldSection) {
      worldSection.classList.add('active');
      worldSection.setAttribute('aria-hidden', 'false');
    }

    // Initialize Canvas FX
    initFxCanvas();

    // Sync global mute & audio player UI without autoplay
    syncUsAgainAudioMutePreference();

    // Subscribe to Star Messages unread notifications for Ela
    subscribeUsAgainStarMessagesUnread(user?.uid || ELA_CANONICAL_UID);

    // Subscribe to Mailbox unread letters for Ela
    subscribeMailboxUnread(user?.uid || ELA_CANONICAL_UID);

    if (onTriggerSparkle) {
      onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 2);
    }
    if (onShowToast) {
      onShowToast('🌸 Memasuki THE SILENT LOTUS — A Sanctuary of Stillness');
    }
  }

  function closeUsAgainWorld() {
    closeBehindLotus();
    if (typeof usagainStarMessagesUnsub === 'function') {
      try { usagainStarMessagesUnsub(); } catch (_) { }
      usagainStarMessagesUnsub = null;
    }
    if (typeof usagainMailboxUnsub === 'function') {
      try { usagainMailboxUnsub(); } catch (_) { }
      usagainMailboxUnsub = null;
    }

    if (worldSection) {
      worldSection.classList.remove('active');
      worldSection.setAttribute('aria-hidden', 'true');
    }
    if (fxAnimationId) {
      cancelAnimationFrame(fxAnimationId);
      fxAnimationId = null;
    }
    pauseUsAgainMusic({ silent: true });
  }

  // Auto-pause Ela's music whenever view-usagain-world becomes inactive
  if (worldSection && typeof MutationObserver === 'function') {
    const usagainVisObserver = new MutationObserver(() => {
      if (!worldSection.classList.contains('active') && isUsAgainMusicActive) {
        pauseUsAgainMusic({ silent: true });
      }
    });
    usagainVisObserver.observe(worldSection, { attributes: true, attributeFilter: ['class'] });
  }

  // Initialize Behind the Lotus (Ela's Sacred Memoir)
  const usagainBehindCtrl = typeof initUsAgainBehindView === 'function' ? initUsAgainBehindView({
    onShowToast,
    onTriggerSparkle
  }) : null;

  // Initialize once
  setupEventListeners();

  return {
    openUsAgainWorld,
    closeUsAgainWorld,
    togglePlayMusic,
    playUsAgainMusic,
    pauseUsAgainMusic,
    toggleUsAgainMusic,
    setUsAgainMusicVolume,
    setUsAgainMusicMuted,
    toggleUsAgainMusicMute,
    syncAudioMutePreference: syncUsAgainAudioMutePreference,
    getMusicStatus: () => ({
      title: USAGAIN_TRACK_TITLE,
      artist: USAGAIN_TRACK_ARTIST,
      displayTitle: USAGAIN_TRACK_DISPLAY,
      src: USAGAIN_AUDIO_URL,
      isPlaying: isUsAgainMusicActive,
      isMuted: isUsAgainMusicMuted,
      volume: usagainMusicVolume
    }),
    updateUsAgainObservatoryBadge,
    subscribeUsAgainStarMessagesUnread,
    openSharedStarMessages,
    openObservatory: openSharedStarMessages,
    openTelescope: openSharedStarMessages,
    openElaMailbox,
    openMailbox: openElaMailbox,
    updateMailboxUnreadBadge,
    subscribeMailboxUnread,
    usagainBehindController: usagainBehindCtrl,
    openBehindLotus: () => usagainBehindCtrl?.openBehindLotus(),
    closeBehindLotus: () => usagainBehindCtrl?.closeBehindLotus()
  };
}

