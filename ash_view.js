/**
 * ASH World Controller — Ruben's Universe: The Dragon's Den
 *
 * Responsibilities:
 * 1. Full-screen view lifecycle & modal transitions.
 * 2. Canvas particle & creature rendering:
 *    - Majestic silver-purple dragon flying across the celestial moon.
 *    - Falling cherry blossom petals, crystal glimmer, nebula mist.
 * 3. Web Audio API fantasy orchestral synthesizer (zero dependencies, offline-ready).
 * 4. Eight interactive locations:
 *    - Ruben's Castle (Personal Profile & Memories, UID-scoped)
 *    - Civil Engineering Lab (Architectural blueprints & progress)
 *    - Anime & Music Room (Watchlist & K-pop favorites)
 *    - Gaming Zone (Gaming space & direct link to shared Games page)
 *    - Zen Garden (Pathways & peaceful relaxation)
 *    - Moon Gazebo (Moon view & ambient moments)
 *    - Dragon Observatory (Interactive telescope & constellation log)
 *    - Dragon Mailbox (Letters & messaging, UID-scoped)
 *    - Gallery & Collection (Shared integration)
 */

import {
  initAshBehindView,
  openBehindAsh,
  closeBehindAsh,
  stopAshBehindVideo
} from './ash_behind_view.js';
import {
  auth,
  getVerifiedCharacterKey,
  dbSubscribeLetters,
  dbFetchLetters,
  dbSubscribeStarMessages,
  dbFetchStarMessages
} from './firebase.js';
import {
  getPersonalGallery,
  addMoment,
  toggleLikeMoment,
  toggleArchiveMoment,
  deleteMomentItem,
  validateStoryMediaInput,
  subscribeMoments,
  reloadMomentsFromStorage,
  refreshMomentsFromCloud,
  setActiveUserCharacter as setActiveMomentsChar,
  normalizeMomentsCharKey,
  formatRelativeTime
} from './moments.js';

export function initAshWorld(options = {}) {
  const { onShowToast, onTriggerSparkle, onOpenResidence, onOpenEngineeringLab, onNavigateKotakPos, onNavigateStarMessages, onNavigateMoments } = options;
  let activeUser = null;
  let unsubAshMailboxUnread = null;
  let unsubAshStarMessagesUnread = null;
  let unsubAshMoments = null;
  let ashGalleryLoading = false;
  let ashGalleryError = '';
  let ashDetailMomentId = null;
  let ashGalleryPendingMedia = null;

  const RUBEN_UID = '9PMychPZ4rZ4PBCtZB9GiASttc52';
  const KEY_PROFILE = `olu_ruben_profile_${RUBEN_UID}`;
  const KEY_OBSERVATIONS = `olu_ruben_observations_${RUBEN_UID}`;
  const KEY_MAILBOX = `olu_ruben_mailbox_${RUBEN_UID}`;
  const KEY_ENGINEERING = `olu_ruben_engineering_${RUBEN_UID}`;
  const KEY_ANIME = `olu_ruben_anime_music_${RUBEN_UID}`;

  const viewWorld = document.getElementById('view-ash-world');
  const canvas = document.getElementById('ash-magic-canvas');
  let ctx = canvas ? canvas.getContext('2d') : null;
  let animFrameId = null;
  let isViewActive = false;

  // Visual Effect Pools
  let petals = [];
  let stardust = [];
  let dragonAngle = 0;

  // Audio Engine
  let audioCtx = null;
  let isPlaying = false;
  let currentTrackIdx = 0;
  let synthInterval = null;

  const PLAYLIST = [
    { title: 'Song of the Dragon King', sub: 'Majestic Strings & Harp • 68 BPM', roots: [220.0, 261.63, 329.63, 440.0] }, // A minor
    { title: 'Silver Moonlit Spire', sub: 'Gothic Nocturne • 76 BPM', roots: [293.66, 349.23, 440.0, 523.25] },         // D minor
    { title: 'Echoes of the Den', sub: 'Celestial Orchestral • 60 BPM', roots: [196.0, 246.94, 293.66, 392.0] }          // G major
  ];

  /* ==========================================================================
     1. WEB AUDIO API SYNTHESIZER (Fantasy Orchestral Ambience)
     ========================================================================== */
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

  function playTone(freq, duration = 1.8, type = 'sine', gainLevel = 0.07) {
    const actx = getAudioContext();
    if (!actx) return;

    try {
      const osc = actx.createOscillator();
      const gain = actx.createGain();
      const filter = actx.createBiquadFilter();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, actx.currentTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, actx.currentTime);

      gain.gain.setValueAtTime(0.0001, actx.currentTime);
      gain.gain.exponentialRampToValueAtTime(gainLevel, actx.currentTime + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(actx.destination);

      osc.start();
      osc.stop(actx.currentTime + duration);
    } catch {
      // Audio safety
    }
  }

  function playOrchestralChords() {
    const track = PLAYLIST[currentTrackIdx];
    if (!track) return;
    const notes = track.roots;
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        if (isPlaying) {
          playTone(freq, 2.4 + idx * 0.3, 'sine', 0.05);
          if (idx === 3) {
            playTone(freq * 1.5, 1.4, 'triangle', 0.025);
          }
        }
      }, idx * 300);
    });
  }

  function updateMusicUI() {
    const track = PLAYLIST[currentTrackIdx];
    const titleEl = document.getElementById('ash-music-title');
    const subEl = document.getElementById('ash-music-sub');
    const vinylEl = document.getElementById('ash-music-vinyl');
    const playIconEl = document.getElementById('ash-play-icon');

    if (titleEl) titleEl.textContent = track.title;
    if (subEl) subEl.textContent = track.sub;

    if (vinylEl) {
      if (isPlaying) vinylEl.classList.add('is-playing');
      else vinylEl.classList.remove('is-playing');
    }

    if (playIconEl) {
      playIconEl.textContent = isPlaying ? '⏸' : '▶';
    }
  }

  function toggleMusic() {
    isPlaying = !isPlaying;
    getAudioContext();

    if (isPlaying) {
      playOrchestralChords();
      if (synthInterval) clearInterval(synthInterval);
      synthInterval = setInterval(() => {
        if (isPlaying) playOrchestralChords();
      }, 3400);
    } else {
      if (synthInterval) clearInterval(synthInterval);
    }
    updateMusicUI();
  }

  function nextTrack() {
    currentTrackIdx = (currentTrackIdx + 1) % PLAYLIST.length;
    updateMusicUI();
    if (isPlaying) playOrchestralChords();
  }

  function prevTrack() {
    currentTrackIdx = (currentTrackIdx - 1 + PLAYLIST.length) % PLAYLIST.length;
    updateMusicUI();
    if (isPlaying) playOrchestralChords();
  }

  /* ==========================================================================
     2. CANVAS CREATURE & PARTICLE SYSTEM (Dragon, Sakura Petals, Starlight)
     ========================================================================== */
  function resizeCanvas() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    initParticles();
  }

  function initParticles() {
    if (!canvas) return;
    const w = canvas.width;
    const h = canvas.height;

    // Cherry Blossom Petals
    petals = [];
    const petalCount = Math.floor(w / 40);
    for (let i = 0; i < petalCount; i++) {
      petals.push({
        x: Math.random() * w,
        y: Math.random() * h,
        size: Math.random() * 6 + 4,
        speedX: Math.random() * 1.2 + 0.4,
        speedY: Math.random() * 1.0 + 0.5,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.04,
        alpha: Math.random() * 0.5 + 0.4
      });
    }

    // Stardust
    stardust = [];
    const starCount = Math.floor(w / 30);
    for (let i = 0; i < starCount; i++) {
      stardust.push({
        x: Math.random() * w,
        y: Math.random() * (h * 0.75),
        radius: Math.random() * 1.8 + 0.5,
        pulse: Math.random() * Math.PI,
        pulseSpeed: Math.random() * 0.05 + 0.02
      });
    }
  }

  function drawEffects() {
    if (!ctx || !canvas || !isViewActive) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const w = canvas.width;
    const h = canvas.height;

    // A. Draw Flying Silver-Purple Dragon
    dragonAngle += 0.007;
    // Oval flight path around upper center / moon
    const centerX = w * 0.62;
    const centerY = h * 0.22;
    const radiusX = w * 0.22;
    const radiusY = h * 0.12;

    const dragonX = centerX + Math.cos(dragonAngle) * radiusX;
    const dragonY = centerY + Math.sin(dragonAngle * 2) * (radiusY * 0.6);

    ctx.save();
    ctx.translate(dragonX, dragonY);
    // Face direction of travel
    const angleTangent = Math.atan2(
      Math.cos(dragonAngle * 2) * (radiusY * 1.2),
      -Math.sin(dragonAngle) * radiusX
    );
    ctx.rotate(angleTangent);

    // Draw Sinuous Dragon Body with Multiple Segments
    ctx.beginPath();
    ctx.moveTo(35, 0);
    // Wing
    const wingSpan = Math.sin(dragonAngle * 12) * 18;
    ctx.lineTo(10, -wingSpan - 12);
    ctx.lineTo(-12, -4);
    // Body curves
    for (let seg = 1; seg <= 6; seg++) {
      const segX = -seg * 12;
      const wave = Math.sin(dragonAngle * 8 + seg * 0.6) * 6;
      ctx.lineTo(segX, wave);
    }
    ctx.strokeStyle = 'rgba(216, 180, 254, 0.85)';
    ctx.lineWidth = 3.5;
    ctx.shadowColor = 'rgba(192, 132, 252, 0.9)';
    ctx.shadowBlur = 16;
    ctx.stroke();

    // Dragon glowing eye
    ctx.beginPath();
    ctx.arc(30, -2, 2, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 8;
    ctx.fill();

    ctx.restore();

    // B. Draw Stardust Particles
    for (const s of stardust) {
      s.pulse += s.pulseSpeed;
      const alpha = (Math.sin(s.pulse) + 1) * 0.45 + 0.1;

      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(233, 213, 255, ${alpha})`;
      ctx.shadowColor = 'rgba(216, 180, 254, 0.8)';
      ctx.shadowBlur = 6;
      ctx.fill();
    }

    // C. Draw Cherry Blossom Petals
    for (const p of petals) {
      p.x += p.speedX;
      p.y += p.speedY;
      p.rotation += p.rotSpeed;

      if (p.y > h + 20) {
        p.y = -20;
        p.x = Math.random() * w;
      }
      if (p.x > w + 20) {
        p.x = -20;
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(244, 114, 182, ${p.alpha})`;
      ctx.shadowColor = 'rgba(236, 72, 153, 0.5)';
      ctx.shadowBlur = 4;
      ctx.fill();
      ctx.restore();
    }

    animFrameId = requestAnimationFrame(drawEffects);
  }

  /* ==========================================================================
     3. MODAL MANAGEMENT & HOTSPOT WIRING
     ========================================================================== */
  function closeAllAshModals() {
    document.querySelectorAll('.ash-modal-overlay').forEach((m) => {
      m.classList.remove('active');
      m.setAttribute('aria-hidden', 'true');
    });
    ashDetailMomentId = null;
  }

  function openAshModal(modalId) {
    closeAllAshModals();
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('active');
      modal.setAttribute('aria-hidden', 'false');
    }
  }

  /* ==========================================================================
     4. RUBEN CASTLE PROFILE PERSISTENCE (UID-Scoped)
     ========================================================================== */
  function loadRubenProfile() {
    try {
      const data = JSON.parse(localStorage.getItem(KEY_PROFILE) || '{}');
      const bioEl = document.getElementById('ash-profile-bio');
      const hobbiesEl = document.getElementById('ash-profile-hobbies');
      const animeEl = document.getElementById('ash-profile-anime');
      const musicEl = document.getElementById('ash-profile-music');

      if (bioEl && data.bio !== undefined) bioEl.value = data.bio;
      if (hobbiesEl && data.hobbies !== undefined) hobbiesEl.value = data.hobbies;
      if (animeEl && data.anime !== undefined) animeEl.value = data.anime;
      if (musicEl && data.music !== undefined) musicEl.value = data.music;
    } catch {
      // Ignored
    }
  }

  function saveRubenProfile() {
    const bioEl = document.getElementById('ash-profile-bio');
    const hobbiesEl = document.getElementById('ash-profile-hobbies');
    const animeEl = document.getElementById('ash-profile-anime');
    const musicEl = document.getElementById('ash-profile-music');

    const profileData = {
      bio: bioEl ? bioEl.value.trim() : '',
      hobbies: hobbiesEl ? hobbiesEl.value.trim() : '',
      anime: animeEl ? animeEl.value.trim() : '',
      music: musicEl ? musicEl.value.trim() : '',
      updatedAt: Date.now()
    };

    try {
      localStorage.setItem(KEY_PROFILE, JSON.stringify(profileData));
      if (onShowToast) onShowToast('🏰 Profil Ruben di The Dragon\'s Den berhasil disimpan!');
    } catch {
      // Storage fallback
    }
  }

  /* ==========================================================================
     5. DRAGON OBSERVATORY (Interactive Telescope & Observations)
     ========================================================================== */
  const CELESTIAL_OBJECTS = [
    { name: 'Draco Constellation', symbol: '🐉', desc: 'Rasi naga kosmik yang melingkari kutub utara langit ASH.' },
    { name: 'Supermoon of Den', symbol: '🌕', desc: 'Bulan raksasa berpendar violet terang yang memancarkan energi magis.' },
    { name: 'Silver Nebula Ring', symbol: '💫', desc: 'Cincin kabut perak angkasa tempat naga menenun sayap cahayanya.' },
    { name: 'Phoenix of Ash', symbol: '✨', desc: 'Gugusan bintang kebangkitan api ungu di cakrawala barat.' }
  ];
  let currentObsIdx = 0;

  function updateObservatoryUI() {
    const obj = CELESTIAL_OBJECTS[currentObsIdx];
    const nameEl = document.getElementById('ash-obs-name');
    const symbolEl = document.getElementById('ash-obs-symbol');
    const descEl = document.getElementById('ash-obs-desc');

    if (nameEl) nameEl.textContent = obj.name;
    if (symbolEl) symbolEl.textContent = obj.symbol;
    if (descEl) descEl.textContent = obj.desc;
  }

  function logAstronomyObservation() {
    const obj = CELESTIAL_OBJECTS[currentObsIdx];
    try {
      const existing = JSON.parse(localStorage.getItem(KEY_OBSERVATIONS) || '[]');
      existing.unshift({
        name: obj.name,
        symbol: obj.symbol,
        dateStr: new Date().toLocaleDateString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        timestamp: Date.now()
      });
      localStorage.setItem(KEY_OBSERVATIONS, JSON.stringify(existing));
      if (onShowToast) onShowToast(`🔭 Pengamatan ${obj.name} berhasil dicatat ke Jurnal Observatorium!`);
      renderAstronomyCollection();
    } catch {
      // Storage error fallback
    }
  }

  function renderAstronomyCollection() {
    const grid = document.getElementById('ash-collection-astronomy-grid');
    if (!grid) return;
    try {
      const logs = JSON.parse(localStorage.getItem(KEY_OBSERVATIONS) || '[]');
      if (logs.length === 0) {
        grid.innerHTML = '<p style="color:#cbd5e1; font-size:0.78rem; font-style:italic;">Belum ada catatan astronomi. Gunakan teleskop di Dragon Observatory untuk mengamati rasi bintang!</p>';
        return;
      }
      grid.innerHTML = logs.slice(0, 6).map((item) => `
        <div class="ash-artifact-item">
          <span class="ash-artifact-icon">${item.symbol}</span>
          <div class="ash-artifact-info">
            <h4>${item.name}</h4>
            <p>Diamati pada ${item.dateStr}</p>
          </div>
        </div>
      `).join('');
    } catch {
      grid.innerHTML = '';
    }
  }

  function updateAshObservatoryBadge(unreadCount = 0) {
    const hotspotBtn = document.getElementById('btn-loc-ash-observatory');
    const hotspotBadge = document.getElementById('ash-observatory-unread-badge');
    const modalTag = document.getElementById('ash-observatory-modal-unread-count');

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

  function subscribeAshStarMessagesUnread() {
    if (unsubAshStarMessagesUnread) {
      try { unsubAshStarMessagesUnread(); } catch (_) {}
      unsubAshStarMessagesUnread = null;
    }

    const currentUser = auth?.currentUser || activeUser;
    if (!currentUser || !currentUser.uid) {
      updateAshObservatoryBadge(0);
      return;
    }

    const countUnread = (stars = []) => (stars || []).filter(
      s => (s.recipientUid === currentUser.uid || (!s.recipientUid && (s.recipientCharacter === 'ruben' || s.recipientCharacter === 'ash'))) && !s.read
    ).length;

    try {
      const cached = JSON.parse(localStorage.getItem(`olu_star_messages_${currentUser.uid}`) || '[]');
      updateAshObservatoryBadge(countUnread(cached));
    } catch (_) {}

    if (typeof dbSubscribeStarMessages === 'function') {
      unsubAshStarMessagesUnread = dbSubscribeStarMessages(
        currentUser,
        (stars) => updateAshObservatoryBadge(countUnread(stars)),
        () => {
          if (typeof dbFetchStarMessages === 'function') {
            dbFetchStarMessages(currentUser)
              .then(stars => updateAshObservatoryBadge(countUnread(stars)))
              .catch(() => {});
          }
        }
      );
    }
  }

  async function openAshStarMessages(e) {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    playTone(523.25, 0.5, 'sine', 0.08);
    if (onTriggerSparkle) {
      const x = e?.clientX || window.innerWidth / 2;
      const y = e?.clientY || window.innerHeight / 3;
      onTriggerSparkle(x, y);
    }

    closeAllAshModals();
    closeAshWorld();

    const currentAuthUser = auth?.currentUser || activeUser;
    const verifiedChar = currentAuthUser ? getVerifiedCharacterKey(currentAuthUser) : null;
    const targetChar = verifiedChar || 'ruben';

    if (typeof onNavigateStarMessages === 'function') {
      await onNavigateStarMessages('ash');
    } else if (window.starMessagesController && typeof window.starMessagesController.openStarMessages === 'function') {
      window.starMessagesController.openStarMessages('ash', targetChar);
    } else if (typeof window.ensureStarMessagesController === 'function') {
      const ctrl = await window.ensureStarMessagesController();
      if (ctrl && typeof ctrl.openStarMessages === 'function') {
        ctrl.openStarMessages('ash', targetChar);
      }
    } else {
      const viewStar = document.getElementById('view-star-messages');
      if (viewStar) {
        viewStar.classList.add('active');
        viewStar.setAttribute('aria-hidden', 'false');
      }
    }
  }

  /* ==========================================================================
     6. DRAGON MAILBOX (Kotak Pos Firestore + UID-Scoped Local Notes)
     ========================================================================== */
  function updateAshMailboxUnreadBadge(unreadCount = 0) {
    const hotspotBtn = document.getElementById('btn-loc-ash-mailbox');
    const hotspotBadge = document.getElementById('ash-mailbox-unread-badge');
    const modalBadge = document.getElementById('ash-mailbox-modal-unread-count');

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

    if (modalBadge) {
      if (unreadCount > 0) {
        modalBadge.textContent = `${unreadCount} surat baru`;
        modalBadge.style.display = 'inline-flex';
      } else {
        modalBadge.style.display = 'none';
      }
    }
  }

  function subscribeAshMailboxUnread() {
    if (unsubAshMailboxUnread) {
      try { unsubAshMailboxUnread(); } catch (_) {}
      unsubAshMailboxUnread = null;
    }

    const currentUser = activeUser || auth?.currentUser;
    if (!currentUser || !currentUser.uid) {
      updateAshMailboxUnreadBadge(0);
      return;
    }

    const computeUnread = (letters = []) => {
      return (letters || []).filter(
        l => l.recipientUid === currentUser.uid && !l.deletedByRecipient && !l.read
      ).length;
    };

    try {
      const cached = JSON.parse(localStorage.getItem(`olu_letters_${currentUser.uid}`) || '[]');
      updateAshMailboxUnreadBadge(computeUnread(cached));
    } catch (_) {}

    if (typeof dbSubscribeLetters === 'function') {
      unsubAshMailboxUnread = dbSubscribeLetters(
        currentUser,
        (letters) => updateAshMailboxUnreadBadge(computeUnread(letters)),
        () => {
          if (typeof dbFetchLetters === 'function') {
            dbFetchLetters(currentUser)
              .then(letters => updateAshMailboxUnreadBadge(computeUnread(letters)))
              .catch(() => {});
          }
        }
      );
    }
  }

  function openAshMailbox(e, initialTab = 'inbox') {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    playTone(523.25, 0.4, 'sine', 0.12);
    if (onTriggerSparkle) {
      const x = e?.clientX || window.innerWidth / 2;
      const y = e?.clientY || window.innerHeight / 3;
      onTriggerSparkle(x, y);
    }

    closeAllAshModals();
    closeAshWorld();

    const currentAuthUser = auth?.currentUser || activeUser;
    const verifiedChar = currentAuthUser ? getVerifiedCharacterKey(currentAuthUser) : null;
    const targetChar = verifiedChar || 'ruben';

    if (typeof onNavigateKotakPos === 'function') {
      onNavigateKotakPos('ash', targetChar, initialTab || 'inbox');
    } else if (typeof window.kotakPosController?.openKotakPos === 'function') {
      window.kotakPosController.openKotakPos('ash', targetChar, initialTab || 'inbox');
    } else if (typeof window.ensureKotakPosController === 'function') {
      window.ensureKotakPosController().then(ctrl => {
        if (ctrl && typeof ctrl.openKotakPos === 'function') {
          ctrl.openKotakPos('ash', targetChar, initialTab || 'inbox');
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

  function renderMailboxLetters() {
    const listEl = document.getElementById('ash-mailbox-letters-list');
    if (!listEl) return;
    try {
      const letters = JSON.parse(localStorage.getItem(KEY_MAILBOX) || '[]');
      if (letters.length === 0) {
        listEl.innerHTML = `
          <div style="padding:14px; background:rgba(20,9,38,0.7); border-radius:12px; border:1px dashed rgba(216,180,254,0.3);">
            <h4 style="margin:0; font-size:0.86rem; color:#e9d5ff;">✉ Pesan Selamat Datang dari Penjaga Naga</h4>
            <p style="margin:4px 0 0 0; font-size:0.75rem; color:#cbd5e1; line-height:1.4;">
              "Selamat datang di The Dragon's Den, Ruben! Kastil melayang dan langit kosmik ini adalah tempat perlindungan pribadimu."
            </p>
            <span style="font-size:0.68rem; color:#c084fc; display:block; margin-top:6px;">Dari: Our Little Universe Keeper</span>
          </div>
        `;
        return;
      }
      listEl.innerHTML = letters.map((l) => `
        <div style="padding:12px; background:rgba(20,9,38,0.7); border-radius:12px; border:1px solid rgba(216,180,254,0.3); margin-bottom:8px;">
          <h4 style="margin:0; font-size:0.85rem; color:#ffffff;">${l.title || 'Surat Naga'}</h4>
          <p style="margin:4px 0 0 0; font-size:0.75rem; color:#cbd5e1;">${l.body}</p>
          <span style="font-size:0.68rem; color:#c084fc; display:block; margin-top:4px;">${l.dateStr}</span>
        </div>
      `).join('');
    } catch {
      // Ignored
    }
  }

  function sendDragonLetter() {
    const input = document.getElementById('ash-input-letter-body');
    if (!input || !input.value.trim()) {
      if (onShowToast) onShowToast('⚠️ Tuliskan pesan sebelum mengirim!');
      return;
    }
    try {
      const existing = JSON.parse(localStorage.getItem(KEY_MAILBOX) || '[]');
      existing.unshift({
        title: 'Surat Terkirim ke Angkasa',
        body: input.value.trim(),
        dateStr: new Date().toLocaleDateString('id-ID', { hour: '2-digit', minute: '2-digit' })
      });
      localStorage.setItem(KEY_MAILBOX, JSON.stringify(existing));
      input.value = '';
      if (onShowToast) onShowToast('💌 Surat berhasil dikirim melintasi langit naga!');
      renderMailboxLetters();
    } catch {
      // Storage fallback
    }
  }

  /* ==========================================================================
     6B. RUBEN GALLERY <-> MOMENTS INTEGRATION
     ========================================================================== */
  function resolveAshGalleryAccess() {
    const currentAuth = auth?.currentUser || activeUser;
    const verifiedChar = currentAuth ? normalizeMomentsCharKey(getVerifiedCharacterKey(currentAuth)) : null;
    if (verifiedChar) {
      return {
        viewerChar: verifiedChar,
        isRubenOwner: verifiedChar === 'ruben',
        isAuthenticated: Boolean(currentAuth && currentAuth.uid)
      };
    }
    const winChar = normalizeMomentsCharKey(typeof window !== 'undefined' ? window.activeCharacterKey : '');
    const isRubenOwner = !winChar || winChar === 'ruben';
    return {
      viewerChar: isRubenOwner ? 'ruben' : winChar,
      isRubenOwner,
      isAuthenticated: false
    };
  }

  function getRubenMomentsList() {
    const { viewerChar, isRubenOwner } = resolveAshGalleryAccess();
    const list = getPersonalGallery('ruben', viewerChar, { includePrivate: isRubenOwner });
    return (list || []).filter((item) => {
      if (!item || item.isDeleted) return false;
      if (normalizeMomentsCharKey(item.author) !== 'ruben') return false;
      if (item.authorUid && item.authorUid !== RUBEN_UID) return false;
      return true;
    });
  }

  function escapeAshHtml(str) {
    if (!str) return '';
    const d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
  }

  function renderAshGallery() {
    const grid = document.getElementById('ash-gallery-grid');
    const loadingBox = document.getElementById('ash-gallery-loading');
    const errorBox = document.getElementById('ash-gallery-error');
    const errorText = document.getElementById('ash-gallery-error-text');
    const emptyBox = document.getElementById('ash-gallery-empty');
    const countBadge = document.getElementById('ash-gallery-count-badge');
    const syncStatus = document.getElementById('ash-gallery-sync-status');
    const addToggleBtn = document.getElementById('btn-ash-gallery-add-toggle');
    const emptyAddBtn = document.getElementById('btn-ash-gallery-empty-add');

    if (!grid) return;

    const { viewerChar, isRubenOwner, isAuthenticated } = resolveAshGalleryAccess();
    if (addToggleBtn) addToggleBtn.style.display = isRubenOwner ? 'inline-flex' : 'none';
    if (emptyAddBtn) emptyAddBtn.style.display = isRubenOwner ? 'inline-flex' : 'none';

    if (loadingBox) loadingBox.style.display = ashGalleryLoading ? 'flex' : 'none';
    if (errorBox) errorBox.style.display = (!ashGalleryLoading && ashGalleryError) ? 'flex' : 'none';
    if (errorText && ashGalleryError) errorText.textContent = ashGalleryError;

    if (ashGalleryLoading || ashGalleryError) {
      if (emptyBox) emptyBox.style.display = 'none';
      grid.style.display = 'none';
      return;
    }

    let items = [];
    try {
      items = getRubenMomentsList();
    } catch (err) {
      ashGalleryError = err.message || 'Gagal memuat Gallery Ruben.';
      if (errorBox) errorBox.style.display = 'flex';
      if (errorText) errorText.textContent = ashGalleryError;
      grid.style.display = 'none';
      if (emptyBox) emptyBox.style.display = 'none';
      return;
    }

    if (countBadge) {
      countBadge.textContent = `${items.length} Momen`;
    }
    if (syncStatus) {
      if (!isRubenOwner) {
        syncStatus.textContent = 'Melihat momen publik Ruben (ASH). Item privat dilindungi.';
      } else if (isAuthenticated) {
        syncStatus.textContent = 'Tersinkronisasi langsung dengan Our Little Moments (Cloud & Lokal) milik Ruben 🐉';
      } else {
        syncStatus.textContent = 'Terhubung dengan Our Little Moments milik Ruben (mode penyimpanan lokal/offline).';
      }
    }

    if (items.length === 0) {
      grid.innerHTML = '';
      grid.style.display = 'none';
      if (emptyBox) emptyBox.style.display = 'flex';
      return;
    }

    if (emptyBox) emptyBox.style.display = 'none';
    grid.style.display = 'grid';
    grid.innerHTML = items.map((item) => {
      const badge = item.visibility === 'private'
        ? '🔒 Privat'
        : (item.isArchived ? '⭐ Arsip Kita' : (item.isActiveStory ? '⏳ Story 24j' : '📁 Gallery'));
      const mediaSrc = item.mediaUrl || item.photoUrl || '';
      const mediaEl = item.mediaType === 'video'
        ? `<video src="${escapeAshHtml(mediaSrc)}" muted playsinline preload="metadata"></video>`
        : `<img src="${escapeAshHtml(mediaSrc)}" alt="${escapeAshHtml(item.caption || 'Momen Ruben')}" loading="lazy">`;
      const caption = item.caption ? escapeAshHtml(item.caption) : 'Momen di The Dragon\'s Den';
      const relTime = escapeAshHtml(item.timeAgo || formatRelativeTime(item.publishedAt));
      const likeIcon = item.likedByMe ? '💖' : '🤍';

      return `
        <article class="ash-moment-card" data-moment-id="${escapeAshHtml(item.id)}">
          <div class="ash-moment-media-box">
            ${mediaEl}
            <span class="ash-moment-badge">${badge}</span>
          </div>
          <div class="ash-moment-body">
            <p class="ash-moment-caption">${caption}</p>
            <div class="ash-moment-footer">
              <span class="ash-moment-date">${relTime}</span>
              <button type="button" class="ash-moment-like-btn ${item.likedByMe ? 'liked' : ''}" data-ash-like-id="${escapeAshHtml(item.id)}" aria-label="Sukai momen">
                <span>${likeIcon}</span>
                <span>${item.likes || 0}</span>
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('.ash-moment-card').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('[data-ash-like-id]')) return;
        const mId = card.getAttribute('data-moment-id');
        openAshMomentDetail(mId);
      });
    });

    grid.querySelectorAll('[data-ash-like-id]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const mId = btn.getAttribute('data-ash-like-id');
        try {
          const updated = toggleLikeMoment(mId, viewerChar || 'ruben');
          renderAshGallery();
          if (ashDetailMomentId === mId) renderAshMomentDetailContent(mId);
          if (updated && updated.likedByMe && onTriggerSparkle) {
            const rect = btn.getBoundingClientRect();
            onTriggerSparkle(rect.left + 10, rect.top);
          }
        } catch (err) {
          if (onShowToast) onShowToast(err.message || 'Gagal menyukai momen.');
        }
      });
    });
  }

  async function loadAndRenderAshGallery({ syncCloud = true } = {}) {
    ashGalleryError = '';
    const { viewerChar, isRubenOwner } = resolveAshGalleryAccess();
    if (isRubenOwner) {
      setActiveMomentsChar('ruben');
    } else if (viewerChar) {
      setActiveMomentsChar(viewerChar);
    }

    if (syncCloud) {
      ashGalleryLoading = true;
      renderAshGallery();
      try {
        await refreshMomentsFromCloud(auth?.currentUser || activeUser);
      } catch (err) {
        console.warn('Notice refreshing Ruben Gallery moments:', err);
        try {
          await reloadMomentsFromStorage();
        } catch (localErr) {
          ashGalleryError = localErr.message || 'Gagal memuat Moments Ruben.';
        }
      } finally {
        ashGalleryLoading = false;
      }
    }
    renderAshGallery();
  }

  function renderAshMomentDetailContent(momentId) {
    const items = getRubenMomentsList();
    const item = items.find((m) => m.id === momentId);
    const detailModal = document.getElementById('ash-gallery-detail-modal');
    if (!item) {
      if (detailModal) {
        detailModal.classList.remove('active');
        detailModal.setAttribute('aria-hidden', 'true');
      }
      ashDetailMomentId = null;
      return false;
    }

    const { isRubenOwner } = resolveAshGalleryAccess();
    const metaEl = document.getElementById('ash-detail-meta');
    const dateEl = document.getElementById('ash-detail-date');
    const imgEl = document.getElementById('ash-detail-img');
    const videoEl = document.getElementById('ash-detail-video');
    const badgesEl = document.getElementById('ash-detail-badges');
    const captionEl = document.getElementById('ash-detail-caption');
    const likeBtn = document.getElementById('btn-ash-detail-like');
    const likeIcon = document.getElementById('ash-detail-like-icon');
    const likeCount = document.getElementById('ash-detail-like-count');
    const archiveBtn = document.getElementById('btn-ash-detail-archive');
    const archiveText = document.getElementById('ash-detail-archive-text');
    const deleteBtn = document.getElementById('btn-ash-detail-delete');

    const fullDate = item.publishedAt
      ? new Date(item.publishedAt).toLocaleDateString('id-ID', {
          weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
          hour: '2-digit', minute: '2-digit'
        })
      : 'Baru saja';

    if (metaEl) metaEl.textContent = `${item.authorName || 'Ruben'} • ${item.location || 'Universe ASH'}`;
    if (dateEl) dateEl.textContent = fullDate;

    const mediaSrc = item.mediaUrl || item.photoUrl || '';
    if (item.mediaType === 'video') {
      if (imgEl) { imgEl.style.display = 'none'; imgEl.src = ''; }
      if (videoEl) { videoEl.src = mediaSrc; videoEl.style.display = 'block'; }
    } else {
      if (videoEl) { videoEl.pause(); videoEl.removeAttribute('src'); videoEl.style.display = 'none'; }
      if (imgEl) { imgEl.src = mediaSrc; imgEl.alt = item.caption || 'Momen Ruben'; imgEl.style.display = 'block'; }
    }

    if (badgesEl) {
      const chips = [
        item.visibility === 'private' ? '🔒 Arsip Pribadi Ruben' : '🌐 Terlihat Sahabat',
        item.isArchived ? '⭐ Arsip Kita' : (item.isActiveStory ? '⏳ Story Aktif 24j' : '📁 Tersimpan di Moments')
      ];
      badgesEl.innerHTML = chips.map((c) => `<span class="ash-detail-chip">${escapeAshHtml(c)}</span>`).join('');
    }

    if (captionEl) {
      captionEl.textContent = item.caption || '✨ Momen Ruben tersimpan di The Dragon\'s Den.';
    }

    if (likeBtn) likeBtn.classList.toggle('active', Boolean(item.likedByMe));
    if (likeIcon) likeIcon.textContent = item.likedByMe ? '💖' : '🤍';
    if (likeCount) likeCount.textContent = `${item.likes || 0} suka`;

    if (archiveBtn) archiveBtn.style.display = isRubenOwner ? 'inline-flex' : 'none';
    if (archiveText) archiveText.textContent = item.isArchived ? '★ Di Arsip Kita' : '☆ Pin Arsip Kita';
    if (deleteBtn) deleteBtn.style.display = isRubenOwner ? 'inline-flex' : 'none';
    return true;
  }

  function openAshMomentDetail(momentId) {
    ashDetailMomentId = momentId;
    if (!renderAshMomentDetailContent(momentId)) return;
    const detailModal = document.getElementById('ash-gallery-detail-modal');
    if (detailModal) {
      detailModal.classList.add('active');
      detailModal.setAttribute('aria-hidden', 'false');
    }
  }

  function closeAshMomentDetail() {
    const detailModal = document.getElementById('ash-gallery-detail-modal');
    const videoEl = document.getElementById('ash-detail-video');
    if (videoEl) {
      try { videoEl.pause(); } catch (_) {}
      videoEl.removeAttribute('src');
    }
    if (detailModal) {
      detailModal.classList.remove('active');
      detailModal.setAttribute('aria-hidden', 'true');
    }
    ashDetailMomentId = null;
  }

  function resetAshGalleryUploadForm() {
    ashGalleryPendingMedia = null;
    const panel = document.getElementById('ash-gallery-upload-panel');
    const fileInput = document.getElementById('ash-gallery-file-input');
    const promptEl = document.getElementById('ash-gallery-file-prompt');
    const previewWrap = document.getElementById('ash-gallery-upload-preview');
    const previewImg = document.getElementById('ash-gallery-preview-img');
    const previewVideo = document.getElementById('ash-gallery-preview-video');
    const captionInput = document.getElementById('ash-gallery-caption-input');
    const errorEl = document.getElementById('ash-gallery-upload-error');

    if (fileInput) fileInput.value = '';
    if (captionInput) captionInput.value = '';
    if (promptEl) promptEl.style.display = 'inline';
    if (previewWrap) previewWrap.style.display = 'none';
    if (previewImg) { previewImg.src = ''; previewImg.style.display = 'none'; }
    if (previewVideo) { previewVideo.removeAttribute('src'); previewVideo.style.display = 'none'; }
    if (errorEl) { errorEl.textContent = ''; errorEl.style.display = 'none'; }
    if (panel) panel.style.display = 'none';
  }

  function openAshGalleryUploadPanel() {
    const { isRubenOwner } = resolveAshGalleryAccess();
    if (!isRubenOwner) {
      if (onShowToast) onShowToast('🔒 Hanya Ruben yang dapat mengunggah momen ke Gallery ASH.');
      return;
    }
    const panel = document.getElementById('ash-gallery-upload-panel');
    if (panel) panel.style.display = 'flex';
  }

  function wireAshGalleryEvents() {
    const uploadPanel = document.getElementById('ash-gallery-upload-panel');
    const fileInput = document.getElementById('ash-gallery-file-input');
    const errorEl = document.getElementById('ash-gallery-upload-error');

    document.getElementById('btn-ash-gallery-add-toggle')?.addEventListener('click', () => {
      if (uploadPanel && uploadPanel.style.display !== 'none') {
        resetAshGalleryUploadForm();
      } else {
        openAshGalleryUploadPanel();
      }
    });

    document.getElementById('btn-ash-gallery-empty-add')?.addEventListener('click', openAshGalleryUploadPanel);
    document.getElementById('btn-ash-gallery-upload-cancel')?.addEventListener('click', resetAshGalleryUploadForm);

    document.getElementById('btn-ash-gallery-refresh')?.addEventListener('click', () => {
      loadAndRenderAshGallery({ syncCloud: true });
    });

    document.getElementById('btn-ash-gallery-retry')?.addEventListener('click', () => {
      loadAndRenderAshGallery({ syncCloud: true });
    });

    document.getElementById('btn-ash-open-moments')?.addEventListener('click', async () => {
      const { viewerChar, isRubenOwner } = resolveAshGalleryAccess();
      closeAllAshModals();
      closeAshWorld();
      const targetChar = isRubenOwner ? 'ruben' : (viewerChar || 'ruben');
      if (typeof onNavigateMoments === 'function') {
        await onNavigateMoments('view-ash-world', targetChar);
      } else if (window.momentsController && typeof window.momentsController.openMoments === 'function') {
        window.momentsController.openMoments('view-ash-world', targetChar, 'ruben');
      } else if (typeof window.ensureMomentsController === 'function') {
        const ctrl = await window.ensureMomentsController();
        if (ctrl && typeof ctrl.openMoments === 'function') {
          ctrl.openMoments('view-ash-world', targetChar, 'ruben');
        }
      }
    });

    fileInput?.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (errorEl) { errorEl.textContent = ''; errorEl.style.display = 'none'; }
      const validation = validateStoryMediaInput({ file });
      if (!validation.valid) {
        if (errorEl) { errorEl.textContent = `⚠️ ${validation.error}`; errorEl.style.display = 'block'; }
        fileInput.value = '';
        return;
      }

      const reader = new FileReader();
      reader.onload = (ev) => {
        const dataUrl = ev.target?.result;
        if (typeof dataUrl !== 'string') return;
        ashGalleryPendingMedia = {
          file,
          dataUrl,
          mediaType: validation.mediaType,
          mimeType: validation.mimeType,
          sizeBytes: file.size || 0
        };
        const promptEl = document.getElementById('ash-gallery-file-prompt');
        const previewWrap = document.getElementById('ash-gallery-upload-preview');
        const previewImg = document.getElementById('ash-gallery-preview-img');
        const previewVideo = document.getElementById('ash-gallery-preview-video');
        if (promptEl) promptEl.style.display = 'none';
        if (previewWrap) previewWrap.style.display = 'block';
        if (validation.mediaType === 'video') {
          if (previewImg) previewImg.style.display = 'none';
          if (previewVideo) { previewVideo.src = dataUrl; previewVideo.style.display = 'block'; }
        } else {
          if (previewVideo) previewVideo.style.display = 'none';
          if (previewImg) { previewImg.src = dataUrl; previewImg.style.display = 'block'; }
        }
      };
      reader.readAsDataURL(file);
    });

    uploadPanel?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (errorEl) { errorEl.textContent = ''; errorEl.style.display = 'none'; }

      const { isRubenOwner } = resolveAshGalleryAccess();
      if (!isRubenOwner) {
        if (errorEl) { errorEl.textContent = '⚠️ Hanya Ruben yang dapat menyimpan momen di Gallery ASH.'; errorEl.style.display = 'block'; }
        return;
      }

      if (!ashGalleryPendingMedia) {
        if (errorEl) { errorEl.textContent = '⚠️ Pilih foto atau video terlebih dahulu.'; errorEl.style.display = 'block'; }
        return;
      }

      const captionInput = document.getElementById('ash-gallery-caption-input');
      const visSelect = document.getElementById('ash-gallery-visibility-select');
      const caption = captionInput ? captionInput.value.trim() : '';
      const visibility = visSelect?.value === 'private' ? 'private' : 'friends';

      try {
        setActiveMomentsChar('ruben');
        addMoment({
          file: ashGalleryPendingMedia.file,
          mediaUrl: ashGalleryPendingMedia.dataUrl,
          photoUrl: ashGalleryPendingMedia.dataUrl,
          mediaType: ashGalleryPendingMedia.mediaType,
          mimeType: ashGalleryPendingMedia.mimeType,
          sizeBytes: ashGalleryPendingMedia.sizeBytes,
          caption,
          visibility,
          isStory: true,
          isArchived: visibility === 'friends',
          author: 'ruben',
          location: 'Universe ASH'
        });
        resetAshGalleryUploadForm();
        renderAshGallery();
        if (onShowToast) onShowToast('✨ Momen baru Ruben tersimpan ke Our Little Moments & Gallery ASH! 🐉');
        if (onTriggerSparkle) onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 2);
      } catch (err) {
        if (errorEl) { errorEl.textContent = `⚠️ ${err.message || 'Gagal menyimpan momen.'}`; errorEl.style.display = 'block'; }
      }
    });

    document.getElementById('btn-close-ash-detail')?.addEventListener('click', closeAshMomentDetail);
    document.getElementById('btn-ash-detail-like')?.addEventListener('click', () => {
      if (!ashDetailMomentId) return;
      const { viewerChar } = resolveAshGalleryAccess();
      try {
        toggleLikeMoment(ashDetailMomentId, viewerChar || 'ruben');
        renderAshMomentDetailContent(ashDetailMomentId);
        renderAshGallery();
      } catch (err) {
        if (onShowToast) onShowToast(err.message);
      }
    });

    document.getElementById('btn-ash-detail-archive')?.addEventListener('click', () => {
      if (!ashDetailMomentId) return;
      const { viewerChar, isRubenOwner } = resolveAshGalleryAccess();
      if (!isRubenOwner) {
        if (onShowToast) onShowToast('🔒 Hanya Ruben yang dapat menyematkan momen ke Arsip Kita.');
        return;
      }
      try {
        const isArchived = toggleArchiveMoment(ashDetailMomentId, viewerChar || 'ruben');
        renderAshMomentDetailContent(ashDetailMomentId);
        renderAshGallery();
        if (onShowToast) onShowToast(isArchived ? '⭐ Disematkan ke Arsip Kita!' : 'Dilepas dari Arsip Kita.');
      } catch (err) {
        if (onShowToast) onShowToast(err.message);
      }
    });

    document.getElementById('btn-ash-detail-delete')?.addEventListener('click', () => {
      if (!ashDetailMomentId) return;
      const { viewerChar, isRubenOwner } = resolveAshGalleryAccess();
      if (!isRubenOwner) {
        if (onShowToast) onShowToast('🔒 Hanya Ruben yang dapat menghapus momen ini.');
        return;
      }
      try {
        deleteMomentItem(ashDetailMomentId, viewerChar || 'ruben');
        closeAshMomentDetail();
        renderAshGallery();
        if (onShowToast) onShowToast('🗑️ Momen Ruben berhasil dihapus dari Gallery & Moments.');
      } catch (err) {
        if (onShowToast) onShowToast(err.message || 'Gagal menghapus momen.');
      }
    });
  }

  /* ==========================================================================
     7. WIRE ALL EVENT LISTENERS
     ========================================================================== */
  function wireEvents() {
    // 8 Location Hotspots on Artwork
    document.querySelector('.btn-loc-ash-castle')?.addEventListener('click', () => {
      loadRubenProfile();
      openAshModal('ash-castle-modal');
    });

    document.getElementById('btn-ash-enter-dragon-den')?.addEventListener('click', () => {
      closeAllAshModals();
      if (typeof onOpenResidence === 'function') {
        onOpenResidence();
      }
    });

    document.querySelector('.btn-loc-ash-engineering')?.addEventListener('click', () => {
      if (typeof onOpenEngineeringLab === 'function') {
        closeAllAshModals();
        onOpenEngineeringLab();
      } else {
        openAshModal('ash-engineering-modal');
      }
    });

    document.getElementById('btn-ash-open-engineering-lab')?.addEventListener('click', () => {
      closeAllAshModals();
      if (typeof onOpenEngineeringLab === 'function') {
        onOpenEngineeringLab();
      }
    });

    document.querySelector('.btn-loc-ash-observatory')?.addEventListener('click', () => {
      updateObservatoryUI();
      openAshModal('ash-observatory-modal');
    });

    document.querySelector('.btn-loc-ash-gazebo')?.addEventListener('click', () => {
      openAshModal('ash-gazebo-modal');
    });

    document.querySelector('.btn-loc-ash-garden')?.addEventListener('click', () => {
      openAshModal('ash-garden-modal');
    });

    document.querySelector('.btn-loc-ash-mailbox')?.addEventListener('click', () => {
      renderMailboxLetters();
      openAshModal('ash-mailbox-modal');
    });

    document.querySelector('.btn-loc-ash-gaming')?.addEventListener('click', () => {
      openAshModal('ash-gaming-modal');
    });

    document.querySelector('.btn-loc-ash-music')?.addEventListener('click', () => {
      openAshModal('ash-music-modal');
    });

    // Profile Save
    document.getElementById('btn-ash-save-profile')?.addEventListener('click', () => {
      saveRubenProfile();
      playTone(523.25, 0.4, 'sine', 0.05);
    });

    // Observatory Controls
    document.getElementById('btn-ash-cycle-constellation')?.addEventListener('click', () => {
      currentObsIdx = (currentObsIdx + 1) % CELESTIAL_OBJECTS.length;
      updateObservatoryUI();
      playTone(659.25, 0.4, 'sine', 0.04);
    });

    document.getElementById('btn-ash-log-constellation')?.addEventListener('click', () => {
      logAstronomyObservation();
      playTone(880.0, 0.5, 'triangle', 0.05);
    });

    document.getElementById('btn-ash-open-starmessages')?.addEventListener('click', (e) => {
      openAshStarMessages(e);
    });

    // Mailbox Send (local quick note) & Kotak Pos Firestore Launcher
    document.getElementById('btn-ash-send-letter')?.addEventListener('click', sendDragonLetter);
    document.getElementById('btn-ash-open-kotak-pos')?.addEventListener('click', (e) => {
      openAshMailbox(e, 'inbox');
    });

    // Gaming Zone shortcut to global games
    document.getElementById('btn-ash-goto-games')?.addEventListener('click', async () => {
      closeAllAshModals();
      closeAshWorld();
      if (onShowToast) onShowToast('🎮 Membuka Going Seventeen Zone — Ruben 🐉...');
      if (typeof options.onNavigateGames === 'function') {
        await options.onNavigateGames('view-ash-world', 'ruben');
      } else if (window.gamesController && typeof window.gamesController.openGames === 'function') {
        window.gamesController.openGames('view-ash-world', 'ruben');
      } else if (typeof window.ensureGamesController === 'function') {
        const ctrl = await window.ensureGamesController();
        if (ctrl && typeof ctrl.openGames === 'function') {
          ctrl.openGames('view-ash-world', 'ruben');
        }
      }
    });

    // Gazebo moment
    document.getElementById('btn-ash-gazebo-relax')?.addEventListener('click', () => {
      if (onShowToast) onShowToast('🌙 Menikmati panorama bulan raksasa dan semilir angin kosmik.');
      playTone(440.0, 0.6, 'sine', 0.04);
    });

    // Bottom Action: Gallery & Collection
    document.getElementById('btn-ash-gallery')?.addEventListener('click', () => {
      openAshModal('ash-gallery-modal');
      loadAndRenderAshGallery({ syncCloud: true });
    });

    wireAshGalleryEvents();

    document.getElementById('btn-ash-collection')?.addEventListener('click', () => {
      renderAstronomyCollection();
      openAshModal('ash-collection-modal');
    });

    // Settings
    document.getElementById('btn-ash-settings')?.addEventListener('click', () => {
      openAshModal('ash-settings-modal');
    });

    // Close buttons on all modals
    document.querySelectorAll('.ash-modal-close-btn').forEach((btn) => {
      btn.addEventListener('click', closeAllAshModals);
    });

    // Close on overlay backdrop click
    document.querySelectorAll('.ash-modal-overlay').forEach((overlay) => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          if (overlay.id === 'ash-gallery-detail-modal') {
            closeAshMomentDetail();
          } else {
            closeAllAshModals();
          }
        }
      });
    });

    // Music Player controls
    document.getElementById('btn-ash-music-play')?.addEventListener('click', toggleMusic);
    document.getElementById('btn-ash-music-next')?.addEventListener('click', nextTrack);
    document.getElementById('btn-ash-music-prev')?.addEventListener('click', prevTrack);

    // Settings BGM and reset actions
    document.getElementById('btn-ash-toggle-bgm')?.addEventListener('click', toggleMusic);
    document.getElementById('btn-ash-reset-data')?.addEventListener('click', () => {
      localStorage.removeItem(KEY_PROFILE);
      localStorage.removeItem(KEY_OBSERVATIONS);
      localStorage.removeItem(KEY_MAILBOX);
      localStorage.removeItem(KEY_ENGINEERING);
      localStorage.removeItem(KEY_ANIME);
      renderAstronomyCollection();
      renderMailboxLetters();
      loadRubenProfile();
      if (onShowToast) onShowToast('🧹 Seluruh data lokal Ruben di The Dragon\'s Den telah direset.');
    });

    // Top Navigation: Explore Universe & Story
    document.getElementById('btn-ash-top-explore')?.addEventListener('click', () => {
      closeAshWorld();
      if (typeof window.showUniversesView === 'function') {
        window.showUniversesView();
      } else {
        const univSection = document.getElementById('view-universes');
        if (univSection) {
          document.querySelectorAll('.view-section').forEach((v) => v.classList.remove('active'));
          univSection.classList.add('active');
        }
      }
    });

    document.getElementById('btn-ash-top-story')?.addEventListener('click', () => {
      if (onShowToast) onShowToast('📖 Membuka lembaran kisah ASH: The Dragon\'s Den...');
      closeAshWorld();
      if (window.storiesController && typeof window.storiesController.openOurStories === 'function') {
        window.storiesController.openOurStories('view-ash-world');
      } else {
        document.querySelectorAll('.view-section').forEach((v) => v.classList.remove('active'));
        const storiesSection = document.getElementById('view-our-stories');
        if (storiesSection) storiesSection.classList.add('active');
      }
    });

    
    document.getElementById('btn-ash-nav-orbit')?.addEventListener('click', () => {
      closeAshWorld();
      if (typeof options.onNavigateOrbit === 'function') {
        options.onNavigateOrbit('view-ash-world', 'ruben');
      } else if (window.orbitController && typeof window.orbitController.openOrbit === 'function') {
        window.orbitController.openOrbit('view-ash-world', 'ruben');
      } else {
        document.querySelectorAll('.view-section').forEach(v => v.classList.remove('active'));
        document.getElementById('view-orbit')?.classList.add('active');
      }
    });
    document.getElementById('btn-ash-top-photobooth')?.addEventListener('click', async () => {
      if (onShowToast) onShowToast('🎞️ Membuka Our Little Photo Booth — Studio Ruben 🐉');
      closeAllAshModals();
      closeAshWorld();
      if (typeof options.onNavigatePhotobooth === 'function') {
        await options.onNavigatePhotobooth('view-ash-world', 'ruben');
      } else if (window.photoboothController && typeof window.photoboothController.openPhotobooth === 'function') {
        window.photoboothController.openPhotobooth('view-ash-world', 'ruben');
      } else if (typeof window.ensurePhotoboothController === 'function') {
        const ctrl = await window.ensurePhotoboothController();
        if (ctrl && typeof ctrl.openPhotobooth === 'function') {
          ctrl.openPhotobooth('view-ash-world', 'ruben');
        }
      }
    });

    document.getElementById('btn-ash-open-photobooth')?.addEventListener('click', async () => {
      if (onShowToast) onShowToast('🎞️ Membuka Our Little Photo Booth — Studio Ruben 🐉');
      closeAllAshModals();
      closeAshWorld();
      if (typeof options.onNavigatePhotobooth === 'function') {
        await options.onNavigatePhotobooth('view-ash-world', 'ruben');
      } else if (window.photoboothController && typeof window.photoboothController.openPhotobooth === 'function') {
        window.photoboothController.openPhotobooth('view-ash-world', 'ruben');
      } else if (typeof window.ensurePhotoboothController === 'function') {
        const ctrl = await window.ensurePhotoboothController();
        if (ctrl && typeof ctrl.openPhotobooth === 'function') {
          ctrl.openPhotobooth('view-ash-world', 'ruben');
        }
      }
    });

    window.addEventListener('resize', resizeCanvas);
  }

  /* ==========================================================================
     8. LIFECYCLE (Open / Close)
     ========================================================================== */
  function openAshWorld(user) {
    if (user) {
      activeUser = user;
    }
    isViewActive = true;
    if (viewWorld) {
      viewWorld.classList.add('active');
      viewWorld.setAttribute('aria-hidden', 'false');
    }

    // Set Ruben profile avatar
    const avatarEl = document.getElementById('ash-profile-avatar');
    if (avatarEl) {
      avatarEl.src = '/assets/card_ruben_hd.jpg';
    }

    resizeCanvas();
    updateMusicUI();
    subscribeAshMailboxUnread();
    subscribeAshStarMessagesUnread();
    if (!unsubAshMoments) {
      unsubAshMoments = subscribeMoments(() => {
        const galModal = document.getElementById('ash-gallery-modal');
        if (galModal && galModal.classList.contains('active')) {
          renderAshGallery();
        }
        if (ashDetailMomentId) {
          renderAshMomentDetailContent(ashDetailMomentId);
        }
      });
    }
    loadAndRenderAshGallery({ syncCloud: false });
    if (!animFrameId) {
      animFrameId = requestAnimationFrame(drawEffects);
    }

    if (onShowToast) {
      onShowToast("Selamat datang di Ruben's Universe — ASH ❄️ The Dragon's Den");
    }
  }

  function closeAshWorld() {
    closeAllAshModals();
    isViewActive = false;
    if (unsubAshMailboxUnread) {
      try { unsubAshMailboxUnread(); } catch (_) {}
      unsubAshMailboxUnread = null;
    }
    if (unsubAshStarMessagesUnread) {
      try { unsubAshStarMessagesUnread(); } catch (_) {}
      unsubAshStarMessagesUnread = null;
    }
    if (viewWorld) {
      viewWorld.classList.remove('active');
      viewWorld.setAttribute('aria-hidden', 'true');
    }

    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }

    if (isPlaying) {
      isPlaying = false;
      if (synthInterval) clearInterval(synthInterval);
      updateMusicUI();
    }

    closeBehindAsh();
  }

  // Initialize Behind the Ash Controller
  const ashBehindCtrl = initAshBehindView({ onShowToast, onTriggerSparkle });

  // Initialize event bindings
  wireEvents();

  // Resume canvas animation if #view-ash-world becomes active again via another view's Back button
  if (viewWorld && typeof MutationObserver === 'function') {
    const viewObserver = new MutationObserver(() => {
      const nowActive = viewWorld.classList.contains('active');
      if (nowActive && !isViewActive) {
        isViewActive = true;
        resizeCanvas();
        subscribeAshMailboxUnread();
        subscribeAshStarMessagesUnread();
        if (!animFrameId) {
          animFrameId = requestAnimationFrame(drawEffects);
        }
      } else if (!nowActive && isViewActive) {
        isViewActive = false;
      }
    });
    viewObserver.observe(viewWorld, { attributes: true, attributeFilter: ['class'] });
  }

  return {
    openAshWorld,
    closeAshWorld,
    openEngineeringLab: () => {
      if (typeof onOpenEngineeringLab === 'function') onOpenEngineeringLab();
    },
    openAshMailbox,
    updateAshMailboxUnreadBadge,
    subscribeAshMailboxUnread,
    openAshStarMessages,
    updateAshObservatoryBadge,
    subscribeAshStarMessagesUnread,
    openAshGallery: () => {
      openAshModal('ash-gallery-modal');
      return loadAndRenderAshGallery({ syncCloud: true });
    },
    refreshAshGallery: () => loadAndRenderAshGallery({ syncCloud: true }),
    openBehindAsh,
    closeBehindAsh,
    ashBehindController: ashBehindCtrl
  };
}

