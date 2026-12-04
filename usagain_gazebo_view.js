/**
 * US AGAIN GAZEBO — VIEW CONTROLLER & INTERACTION ENGINE
 * Sacred Sanctuary & Moonlit Meditation Gazebo for Ela (US AGAIN 🪷)
 * =============================================================================
 */

import {
  ELA_CANONICAL_UID,
  ELA_CANONICAL_ID,
  USAGAIN_TEAS,
  USAGAIN_TREATS,
  USAGAIN_GAZEBO_LIGHTS,
  USAGAIN_CINEMA_TRACKS,
  USAGAIN_JOURNAL_MOODS,
  USAGAIN_AMBIENT_OPTIONS,
  ELA_HERO_QUOTE,
  ELA_GAZEBO_DIALOGS,
  ELA_CAT_AND_BUNNY_INTERACTIONS,
  ELA_GAMING_INTERACTIONS,
  ELA_TABLE_REFRESHMENTS_INTERACTIONS,
  ELA_LANTERN_AND_CRYSTAL_INTERACTIONS,
  ELA_SCREEN_INTERACTIONS,
  loadUsAgainGazeboState,
  saveUsAgainGazeboState,
  loadSharedSanctuaryMemories,
  addSharedSanctuaryMemory,
  deleteSharedSanctuaryMemory,
  createUsAgainGazeboAudioEngine
} from './usagain_gazebo_state.js';

import { normalizeCharacterKey } from './universe_state.js';
import { identifyUserCharacter } from './firebase.js';
import { getPublishedStories, saveReadingProgress, getReadingProgress } from './stories.js';

const CHARACTER_LABELS = {
  nyanya: 'Nyanya ⭐',
  lala: 'Lala ☀️',
  lele: 'Lele 🌙',
  abil: 'Syma ☁️',
  syma: 'Syma ☁️',
  akhira: 'Akhira ⚡',
  ela: 'Ela 🪷',
  ruben: 'Ruben 🐉',
  royan: 'Royan 🎆'
};

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveCharacterKey(charOrUser) {
  if (!charOrUser) {
    return normalizeCharacterKey(window.activeCharacterKey || ELA_CANONICAL_ID);
  }
  if (typeof charOrUser === 'string') {
    return normalizeCharacterKey(charOrUser);
  }
  if (typeof charOrUser === 'object') {
    const identified = identifyUserCharacter(charOrUser);
    if (identified) return normalizeCharacterKey(identified);
    if (charOrUser.id) return normalizeCharacterKey(charOrUser.id);
    if (charOrUser.characterId) return normalizeCharacterKey(charOrUser.characterId);
    if (charOrUser.uid === ELA_CANONICAL_UID) return ELA_CANONICAL_ID;
  }
  return normalizeCharacterKey(window.activeCharacterKey || ELA_CANONICAL_ID);
}

export function initUsAgainGazeboView(options = {}) {
  const {
    onShowToast,
    onTriggerSparkle,
    onNavigateBack,
    onNavigateStoryWorkspace,
    onNavigateOrbit
  } = options;

  const viewGazebo = document.getElementById('view-usagain-gazebo');
  if (!viewGazebo) return null;

  // DOM Elements
  const btnGazeboBack = document.getElementById('btn-egazebo-back');
  const lightingOverlay = document.getElementById('egazebo-lighting-overlay');
  const visitorBadge = document.getElementById('egazebo-visitor-badge');

  // Music Player in Top Bar
  const btnMusicToggle = document.getElementById('btn-egazebo-music-toggle');
  const btnMusicMute = document.getElementById('btn-egazebo-music-mute');
  const sliderMusicVol = document.getElementById('slider-egazebo-music-vol');
  const trackTitleDisplay = document.getElementById('egazebo-track-title');
  const musicIconDisplay = document.getElementById('egazebo-music-icon');

  // Central Cards
  const cardTea = document.getElementById('egazebo-card-tea');
  const cardCinema = document.getElementById('egazebo-card-cinema');
  const cardJournal = document.getElementById('egazebo-card-journal');
  const cardQuiet = document.getElementById('egazebo-card-quiet');

  // Bottom Quick Action Buttons
  const btnQuickTea = document.getElementById('btn-egazebo-quick-tea');
  const btnQuickCinema = document.getElementById('btn-egazebo-quick-cinema');
  const btnSongsWeShare = document.getElementById('btn-egazebo-songs-we-share');
  const btnQuickOrbit = document.getElementById('btn-egazebo-quick-orbit');

  // Modal Dialog Elements
  const modalBackdrop = document.getElementById('egazebo-modal-backdrop');
  const btnModalClose = document.getElementById('btn-egazebo-modal-close');
  const modalHeaderIcon = document.getElementById('egazebo-modal-header-icon');
  const modalHeaderTitle = document.getElementById('egazebo-modal-header-title');
  const modalHeaderSub = document.getElementById('egazebo-modal-header-sub');
  const modalBody = document.getElementById('egazebo-modal-body');

  // Hotspots for Direct Stage Interaction
  const hotspotCat = document.getElementById('hotspot-eg-cat');
  const hotspotGamepad = document.getElementById('hotspot-eg-gamepad');
  const hotspotTable = document.getElementById('hotspot-eg-table');
  const hotspotLanterns = document.getElementById('hotspot-eg-lanterns');
  const hotspotScreen = document.getElementById('hotspot-eg-screen');

  // Audio Engine & State
  const audioEngine = createUsAgainGazeboAudioEngine();
  let activeCharKey = ELA_CANONICAL_ID;
  let gazeboState = loadUsAgainGazeboState(activeCharKey);
  let activeActivity = null;
  let activeJournalTab = 'personal'; // 'personal' | 'shared'
  let activeReadingStory = null;
  let allPublishedStories = [];
  let isMuted = false;
  let preMuteVolume = 0.7;

  // Mindfulness Breathing Timer State
  let breathIntervalId = null;
  let breathCountdownId = null;
  let isBreathingActive = false;
  let breathSecondsRemaining = 180;
  let breathPhase = 'inhale';

  // ---------------------------------------------------------------------------
  // 1. LIGHTING ATMOSPHERE & VISITOR BADGE
  // ---------------------------------------------------------------------------
  function applyLightingOverlay(lightId) {
    if (!lightingOverlay) return;
    lightingOverlay.className = 'egazebo-lighting-overlay';
    const config = USAGAIN_GAZEBO_LIGHTS[lightId] || USAGAIN_GAZEBO_LIGHTS.moonlit_lotus;
    lightingOverlay.classList.add(config.class);
    if (config.filter) {
      lightingOverlay.style.backdropFilter = config.filter;
      lightingOverlay.style.webkitBackdropFilter = config.filter;
    } else {
      lightingOverlay.style.backdropFilter = '';
      lightingOverlay.style.webkitBackdropFilter = '';
    }
    gazeboState.currentLight = lightId;
    saveUsAgainGazeboState(gazeboState, activeCharKey);
  }

  function updateVisitorBadge(charKey) {
    if (!visitorBadge) return;
    const isOwner = charKey === ELA_CANONICAL_ID;
    const label = CHARACTER_LABELS[charKey] || charKey;
    visitorBadge.textContent = isOwner ? '🪷 Suaka Ela' : `🌸 Pengunjung: ${label}`;
  }

  function syncAudioVolumeUI() {
    const vol = typeof gazeboState.musicVolume === 'number' ? gazeboState.musicVolume : 0.7;
    preMuteVolume = vol > 0 ? vol : 0.7;
    isMuted = vol <= 0;
    audioEngine.setVolume(vol);
    if (sliderMusicVol) sliderMusicVol.value = Math.round(vol * 100);
    if (btnMusicMute) btnMusicMute.textContent = vol <= 0 ? '🔇' : (vol > 0.5 ? '🔊' : '🔉');
  }

  // ---------------------------------------------------------------------------
  // 2. OPEN & CLOSE VIEW
  // ---------------------------------------------------------------------------
  function openUsAgainGazebo(charOrUser = ELA_CANONICAL_ID) {
    activeCharKey = resolveCharacterKey(charOrUser);
    gazeboState = loadUsAgainGazeboState(activeCharKey);

    document.querySelectorAll('.view-section').forEach(el => {
      if (el !== viewGazebo) {
        el.classList.remove('active');
        el.setAttribute('aria-hidden', 'true');
      }
    });

    if (viewGazebo) {
      viewGazebo.classList.add('active');
      viewGazebo.setAttribute('aria-hidden', 'false');
    }

    updateVisitorBadge(activeCharKey);
    syncAudioVolumeUI();
    applyLightingOverlay(gazeboState.currentLight || 'moonlit_lotus');

    if (trackTitleDisplay) {
      const track = USAGAIN_CINEMA_TRACKS.find(t => t.id === gazeboState.currentTrack) || USAGAIN_CINEMA_TRACKS[0];
      trackTitleDisplay.textContent = track.title;
    }

    if (typeof onTriggerSparkle === 'function') {
      onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 2);
    }

    if (typeof onShowToast === 'function') {
      if (activeCharKey === ELA_CANONICAL_ID) {
        const greeting = ELA_GAZEBO_DIALOGS[Math.floor(Math.random() * ELA_GAZEBO_DIALOGS.length)];
        onShowToast(`🪷 ${greeting}`);
      } else {
        const guestName = CHARACTER_LABELS[activeCharKey] || activeCharKey;
        onShowToast(`🪷 Selamat datang di Meditation Gazebo Ela, ${guestName}! Nikmati ketenangan suaka ♡`);
      }
    }
  }

  function stopBreathingSession() {
    isBreathingActive = false;
    if (breathIntervalId) {
      clearInterval(breathIntervalId);
      breathIntervalId = null;
    }
    if (breathCountdownId) {
      clearInterval(breathCountdownId);
      breathCountdownId = null;
    }
    breathSecondsRemaining = 180;
    breathPhase = 'inhale';
  }

  function closeUsAgainGazebo({ skipNavigateBack = false } = {}) {
    if (viewGazebo && viewGazebo.dataset.closing === '1') return;
    if (viewGazebo) viewGazebo.dataset.closing = '1';

    try {
      audioEngine.stopCinemaMelody();
      audioEngine.stopAmbient();
      stopBreathingSession();
      closeGazeboModal();

      if (viewGazebo) {
        viewGazebo.classList.remove('active');
        viewGazebo.setAttribute('aria-hidden', 'true');
      }

      if (btnMusicToggle) {
        btnMusicToggle.textContent = '▶';
        btnMusicToggle.classList.remove('playing');
      }
      if (musicIconDisplay) musicIconDisplay.classList.remove('pulsing');

      if (!skipNavigateBack && typeof onNavigateBack === 'function') {
        onNavigateBack();
      }
    } finally {
      if (viewGazebo) delete viewGazebo.dataset.closing;
    }
  }

  // ---------------------------------------------------------------------------
  // 3. MUSIC PLAYER CONTROLLER
  // ---------------------------------------------------------------------------
  function toggleMusic() {
    if (audioEngine.isMusicPlaying()) {
      audioEngine.stopCinemaMelody();
      if (btnMusicToggle) {
        btnMusicToggle.textContent = '▶';
        btnMusicToggle.classList.remove('playing');
      }
      if (musicIconDisplay) musicIconDisplay.classList.remove('pulsing');
    } else {
      const trackId = gazeboState.currentTrack || USAGAIN_CINEMA_TRACKS[0].id;
      audioEngine.startCinemaMelody(trackId);
      if (btnMusicToggle) {
        btnMusicToggle.textContent = '⏸';
        btnMusicToggle.classList.add('playing');
      }
      if (musicIconDisplay) musicIconDisplay.classList.add('pulsing');
      if (typeof onShowToast === 'function') {
        const track = USAGAIN_CINEMA_TRACKS.find(t => t.id === trackId) || USAGAIN_CINEMA_TRACKS[0];
        onShowToast(`🎶 Memutar alunan hening: ${track.title} 🪷`);
      }
    }
  }

  function toggleMute() {
    if (isMuted) {
      isMuted = false;
      audioEngine.setVolume(preMuteVolume);
      gazeboState.musicVolume = preMuteVolume;
      saveUsAgainGazeboState(gazeboState, activeCharKey);
      if (sliderMusicVol) sliderMusicVol.value = Math.round(preMuteVolume * 100);
      if (btnMusicMute) btnMusicMute.textContent = preMuteVolume > 0.5 ? '🔊' : '🔉';
    } else {
      isMuted = true;
      const cur = audioEngine.getVolume();
      preMuteVolume = cur > 0 ? cur : 0.7;
      audioEngine.setVolume(0);
      gazeboState.musicVolume = 0;
      saveUsAgainGazeboState(gazeboState, activeCharKey);
      if (sliderMusicVol) sliderMusicVol.value = 0;
      if (btnMusicMute) btnMusicMute.textContent = '🔇';
    }
  }

  function handleVolumeChange(e) {
    const val = parseFloat(e.target.value) / 100;
    audioEngine.setVolume(val);
    gazeboState.musicVolume = val;
    saveUsAgainGazeboState(gazeboState, activeCharKey);

    if (val > 0) {
      isMuted = false;
      preMuteVolume = val;
      if (btnMusicMute) btnMusicMute.textContent = val > 0.5 ? '🔊' : '🔉';
    } else {
      isMuted = true;
      if (btnMusicMute) btnMusicMute.textContent = '🔇';
    }
  }

  // ---------------------------------------------------------------------------
  // 4. MODAL DISPATCHER
  // ---------------------------------------------------------------------------
  function openGazeboModal(activityKey) {
    activeActivity = activityKey;
    if (modalBackdrop) {
      modalBackdrop.classList.add('active', 'open');
      modalBackdrop.setAttribute('aria-hidden', 'false');
    }

    if (activityKey === 'tea') renderTeaModal();
    else if (activityKey === 'cinema') renderCinemaModal();
    else if (activityKey === 'journal') renderJournalModal();
    else if (activityKey === 'quiet') renderQuietModal();
  }

  function closeGazeboModal() {
    activeActivity = null;
    activeReadingStory = null;
    if (modalBackdrop) {
      modalBackdrop.classList.remove('active', 'open');
      modalBackdrop.setAttribute('aria-hidden', 'true');
    }
  }

  // ---------------------------------------------------------------------------
  // 5. ACTIVITY 1: TEA TIME & REFRESHMENTS
  // ---------------------------------------------------------------------------
  function renderTeaModal() {
    if (modalHeaderIcon) modalHeaderIcon.textContent = '🫖';
    if (modalHeaderTitle) modalHeaderTitle.textContent = 'Tea Time di Gazebo Teratai';
    if (modalHeaderSub) modalHeaderSub.textContent = 'Nikmati seduhan teh kelopak teratai suci & camilan manis wisteria';

    const teasList = Object.values(USAGAIN_TEAS);
    const treatsList = Object.values(USAGAIN_TREATS);
    const currentTea = USAGAIN_TEAS[gazeboState.currentTea] || USAGAIN_TEAS.lotus_blossom;
    const currentTreat = USAGAIN_TREATS[gazeboState.currentTreat] || USAGAIN_TREATS.lotus_macaron;

    modalBody.innerHTML = `
      <div class="eg-tea-layout">
        <div class="eg-tea-pot-stage" style="--tea-color: ${currentTea.color};">
          <div class="eg-pot-halo" style="background: radial-gradient(circle, ${currentTea.steamColor} 0%, transparent 70%);"></div>
          <div class="eg-pot-avatar">${currentTea.icon}</div>
          <div class="eg-pot-info">
            <h3>${currentTea.name}</h3>
            <p class="eg-pot-aroma">🌸 <em>${currentTea.aroma}</em></p>
            <p class="eg-pot-desc">${currentTea.desc}</p>
            <div class="eg-pot-effect-tag">${currentTea.effect}</div>
          </div>
        </div>

        <div class="eg-tea-section">
          <h4>Pilihan Teh Suaka Teratai</h4>
          <div class="eg-tea-grid">
            ${teasList.map(tea => `
              <div class="eg-tea-card ${tea.id === currentTea.id ? 'selected' : ''}" data-tea-id="${tea.id}">
                <div class="eg-tea-card-icon" style="background:${tea.color}22; border-color:${tea.color};">${tea.icon}</div>
                <div class="eg-tea-card-text">
                  <h5>${tea.name.split('(')[0]}</h5>
                  <small>${tea.effect.split(' ')[1] || 'Ketenangan'}</small>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="eg-tea-section">
          <h4>Camilan Pendamping Teh</h4>
          <div class="eg-treats-grid">
            ${treatsList.map(treat => `
              <div class="eg-treat-card ${treat.id === currentTreat.id ? 'selected' : ''}" data-treat-id="${treat.id}">
                <span class="eg-treat-icon">${treat.icon}</span>
                <div class="eg-treat-info">
                  <h5>${treat.name}</h5>
                  <small>${treat.desc}</small>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="eg-tea-actions">
          <button type="button" class="btn-eg-primary" id="btn-eg-brew-tea">
            🍵 Seduh Secangkir Teh Ini (${gazeboState.teaBrewCount || 0}x diseduh)
          </button>
        </div>
      </div>
    `;

    modalBody.querySelectorAll('.eg-tea-card').forEach(card => {
      card.addEventListener('click', () => {
        const teaId = card.getAttribute('data-tea-id');
        gazeboState.currentTea = teaId;
        saveUsAgainGazeboState(gazeboState, activeCharKey);
        audioEngine.playKotoPluck();
        renderTeaModal();
      });
    });

    modalBody.querySelectorAll('.eg-treat-card').forEach(card => {
      card.addEventListener('click', () => {
        const treatId = card.getAttribute('data-treat-id');
        gazeboState.currentTreat = treatId;
        saveUsAgainGazeboState(gazeboState, activeCharKey);
        audioEngine.playKotoPluck();
        renderTeaModal();
      });
    });

    const btnBrew = modalBody.querySelector('#btn-eg-brew-tea');
    if (btnBrew) {
      btnBrew.addEventListener('click', () => {
        gazeboState.teaBrewCount = (gazeboState.teaBrewCount || 0) + 1;
        saveUsAgainGazeboState(gazeboState, activeCharKey);

        audioEngine.playTeaBrewEffect();
        if (typeof onTriggerSparkle === 'function') {
          onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 2);
        }
        if (typeof onShowToast === 'function') {
          onShowToast(`🍵 ${currentTea.name} & ${currentTreat.name} disajikan hangat! Efek: ${currentTea.effect} 🪷`);
        }
        renderTeaModal();
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 6. ACTIVITY 2: MOONLIT CINEMA & STORIES
  // ---------------------------------------------------------------------------
  async function renderCinemaModal() {
    if (modalHeaderIcon) modalHeaderIcon.textContent = '🎬';
    if (modalHeaderTitle) modalHeaderTitle.textContent = 'Moonlit Cinema & Koleksi Cerita';
    if (modalHeaderSub) modalHeaderSub.textContent = 'Layar bioskop rembulan dan kumpulan kisah hangat dari seluruh semesta';

    modalBody.innerHTML = `<div class="eg-loading-spinner">Menyiapkan proyeksi rembulan & memuat buku dongeng... 🪷</div>`;

    try {
      allPublishedStories = await getPublishedStories();
    } catch (_) {
      allPublishedStories = [];
    }

    if (activeReadingStory) {
      renderStoryReader(activeReadingStory);
      return;
    }

    const currentTrack = USAGAIN_CINEMA_TRACKS.find(t => t.id === gazeboState.currentTrack) || USAGAIN_CINEMA_TRACKS[0];

    modalBody.innerHTML = `
      <div class="eg-cinema-layout">
        <div class="eg-screen-preview-box">
          <div class="eg-screen-aspect">
            <div class="eg-screen-glow"></div>
            <div class="eg-screen-content">
              <span class="eg-screen-moon">🌙</span>
              <div class="eg-screen-title">${currentTrack.title}</div>
              <p class="eg-screen-desc">${currentTrack.desc}</p>
              <div class="eg-screen-bar">
                <span class="eg-screen-prev" id="eg-screen-prev-btn" style="cursor:pointer;" title="Track Sebelumnya">⏮</span>
                <span class="eg-play-screen-btn" id="eg-screen-play-btn">${audioEngine.isMusicPlaying() ? '⏸ Jeda Alunan' : '▶ Putar Alunan'}</span>
                <span class="eg-screen-next" id="eg-screen-next-btn" style="cursor:pointer;" title="Track Berikutnya">⏭</span>
                <small>${currentTrack.duration}</small>
              </div>
            </div>
          </div>
        </div>

        <div class="eg-cinema-tracks-section">
          <h4>Pilihan Proyeksi Musik & Visual Rembulan</h4>
          <div class="eg-tracks-grid">
            ${USAGAIN_CINEMA_TRACKS.map(t => `
              <div class="eg-track-card ${t.id === currentTrack.id ? 'selected' : ''}" data-track-id="${t.id}">
                <span class="eg-track-icon">🪷</span>
                <div class="eg-track-meta">
                  <h5>${t.title}</h5>
                  <small>${t.duration} • ${t.desc}</small>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="eg-stories-section">
          <div class="eg-stories-header">
            <h4>📖 Arsip Kisah Suaka & Cerita Semesta (${allPublishedStories.length} Karya)</h4>
            ${typeof onNavigateStoryWorkspace === 'function' ? `
              <button type="button" class="btn-eg-link" id="btn-eg-open-workspace">
                ✍️ Tulis Cerita Baru di Workspace
              </button>
            ` : ''}
          </div>

          ${allPublishedStories.length === 0 ? `
            <div class="eg-empty-stories">
              <p>Belum ada karya cerita publik. Kamu bisa menulis kisah pertama di Workspace!</p>
            </div>
          ` : `
            <div class="eg-stories-grid">
              ${allPublishedStories.map(story => {
                const prog = typeof getReadingProgress === 'function' ? getReadingProgress(story.id) : null;
                return `
                  <div class="eg-story-card" data-story-id="${escapeHtml(story.id)}">
                    <div class="eg-story-card-top">
                      <span class="eg-universe-tag">${escapeHtml(story.universe || 'US AGAIN')}</span>
                    </div>
                    <h5>${escapeHtml(story.title || 'Kisah Teratai')}</h5>
                    <p class="eg-story-author">Karya: ${escapeHtml(story.authorName || 'Sahabat Semesta')}</p>
                    <p class="eg-story-snippet">${escapeHtml((story.content || '').substring(0, 85))}...</p>
                    <button type="button" class="btn-eg-read-story" data-story-id="${escapeHtml(story.id)}">
                      📖 ${prog && prog.lastRead ? 'Lanjutkan Membaca' : 'Baca Cerita'}
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>
      </div>
    `;

    function selectTrackByOffset(offset) {
      const idx = USAGAIN_CINEMA_TRACKS.findIndex(t => t.id === currentTrack.id);
      const nextIdx = (idx + offset + USAGAIN_CINEMA_TRACKS.length) % USAGAIN_CINEMA_TRACKS.length;
      const nextTrack = USAGAIN_CINEMA_TRACKS[nextIdx];
      gazeboState.currentTrack = nextTrack.id;
      saveUsAgainGazeboState(gazeboState, activeCharKey);
      if (trackTitleDisplay) trackTitleDisplay.textContent = nextTrack.title;
      if (audioEngine.isMusicPlaying()) audioEngine.startCinemaMelody(nextTrack.id);
      audioEngine.playKotoPluck();
      renderCinemaModal();
    }

    const screenPlayBtn = modalBody.querySelector('#eg-screen-play-btn');
    if (screenPlayBtn) {
      screenPlayBtn.onclick = () => {
        toggleMusic();
        renderCinemaModal();
      };
    }
    const screenPrevBtn = modalBody.querySelector('#eg-screen-prev-btn');
    if (screenPrevBtn) screenPrevBtn.onclick = () => selectTrackByOffset(-1);
    const screenNextBtn = modalBody.querySelector('#eg-screen-next-btn');
    if (screenNextBtn) screenNextBtn.onclick = () => selectTrackByOffset(1);

    modalBody.querySelectorAll('.eg-track-card').forEach(card => {
      card.addEventListener('click', () => {
        const trackId = card.getAttribute('data-track-id');
        gazeboState.currentTrack = trackId;
        saveUsAgainGazeboState(gazeboState, activeCharKey);
        if (trackTitleDisplay) {
          const track = USAGAIN_CINEMA_TRACKS.find(t => t.id === trackId);
          if (track) trackTitleDisplay.textContent = track.title;
        }
        if (audioEngine.isMusicPlaying()) {
          audioEngine.startCinemaMelody(trackId);
        }
        audioEngine.playKotoPluck();
        renderCinemaModal();
      });
    });

    const btnWorkspace = modalBody.querySelector('#btn-eg-open-workspace');
    if (btnWorkspace && typeof onNavigateStoryWorkspace === 'function') {
      btnWorkspace.onclick = () => {
        closeUsAgainGazebo({ skipNavigateBack: true });
        onNavigateStoryWorkspace();
      };
    }

    modalBody.querySelectorAll('.btn-eg-read-story').forEach(btn => {
      btn.addEventListener('click', () => {
        const storyId = btn.getAttribute('data-story-id');
        const story = allPublishedStories.find(s => s.id === storyId);
        if (story) {
          activeReadingStory = story;
          try { saveReadingProgress(story.id, 1, 1); } catch (_) {}
          renderStoryReader(story);
        }
      });
    });
  }

  function renderStoryReader(story) {
    modalBody.innerHTML = `
      <div class="eg-story-reader">
        <button type="button" class="btn-eg-secondary" id="btn-eg-back-to-cinema">
          ← Kembali ke Layar Bioskop & Koleksi
        </button>
        <article class="eg-reader-article">
          <h3 style="font-size:1.2rem; color:#f472b6; margin:0 0 6px 0;">${escapeHtml(story.title || 'Kisah Tanpa Judul')}</h3>
          <div class="eg-reader-meta" style="font-size:0.76rem; color:#d8b4fe; margin-bottom:16px; display:flex; gap:16px;">
            <span>✍️ Penulis: ${escapeHtml(story.authorName || 'Sahabat Semesta')}</span>
            <span>🪷 Universe: ${escapeHtml(story.universe || 'US AGAIN')}</span>
          </div>
          <div class="eg-reader-content" style="font-size:0.86rem; color:#fdf4ff; line-height:1.65;">
            ${(story.content || '').split('\n').map(p => p.trim() ? `<p style="margin-bottom:10px;">${escapeHtml(p)}</p>` : '').join('')}
          </div>
        </article>
      </div>
    `;

    const btnBack = modalBody.querySelector('#btn-eg-back-to-cinema');
    if (btnBack) {
      btnBack.onclick = () => {
        activeReadingStory = null;
        renderCinemaModal();
      };
    }
  }

  // ---------------------------------------------------------------------------
  // 7. ACTIVITY 3: JURNAL RENUNGAN & KENANGAN BERSAMA (8 SAHABAT)
  // ---------------------------------------------------------------------------
  function renderJournalModal() {
    if (modalHeaderIcon) modalHeaderIcon.textContent = '📜';
    if (modalHeaderTitle) modalHeaderTitle.textContent = 'Jurnal Renungan The Silent Lotus';
    if (modalHeaderSub) modalHeaderSub.textContent = 'Jurnal batin pribadi & dinding kenangan bersama 8 sahabat semesta';

    const journals = Array.isArray(gazeboState.journals) ? gazeboState.journals : [];
    const sharedMemories = loadSharedSanctuaryMemories();
    const viewerLabel = CHARACTER_LABELS[activeCharKey] || activeCharKey;

    const tabsHtml = `
      <div class="eg-journal-tabs">
        <button type="button" class="eg-tab-btn ${activeJournalTab === 'personal' ? 'active' : ''}" id="btn-eg-tab-personal">
          📜 Jurnal Pribadi (${journals.length})
        </button>
        <button type="button" class="eg-tab-btn ${activeJournalTab === 'shared' ? 'active' : ''}" id="btn-eg-tab-shared">
          🪷 Kenangan Bersama (${sharedMemories.length})
        </button>
      </div>
    `;

    if (activeJournalTab === 'shared') {
      modalBody.innerHTML = `
        <div class="eg-journal-layout">
          ${tabsHtml}
          <div class="eg-journal-top-row">
            <span>Dinding doa &amp; kunjungan bersama (Aktif sebagai <strong>${escapeHtml(viewerLabel)}</strong>):</span>
            <button type="button" class="btn-eg-primary" id="btn-eg-new-shared-memory">
              💌 Tinggalkan Pesan Kenangan
            </button>
          </div>
          <div class="eg-journal-list">
            ${sharedMemories.map(mem => {
              const owner = normalizeCharacterKey(mem.authorChar || mem.author || 'ela');
              const canDelete = activeCharKey === 'ela' || owner === activeCharKey;
              return `
                <div class="eg-journal-card" data-memory-id="${escapeHtml(mem.id)}">
                  <div class="eg-journal-card-header">
                    <span class="eg-journal-mood-tag">${escapeHtml(mem.sticker || '🪷')} ${escapeHtml(mem.author || owner)}</span>
                    <span class="eg-journal-date">${escapeHtml(mem.dateStr || new Date(mem.timestamp || Date.now()).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }))}</span>
                  </div>
                  <h4>${escapeHtml(mem.title)}</h4>
                  <p>${escapeHtml(mem.note)}</p>
                  ${canDelete ? `
                    <div class="eg-journal-card-actions">
                      <span style="font-size:0.7rem; color:#d8b4fe;">✦ Tersimpan di Suaka US AGAIN</span>
                      <button type="button" class="btn-eg-delete-journal btn-eg-delete-shared" data-memory-id="${escapeHtml(mem.id)}" title="Hapus kenangan">🗑️</button>
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    } else {
      modalBody.innerHTML = `
        <div class="eg-journal-layout">
          ${tabsHtml}
          <div class="eg-journal-top-row">
            <span>Tersimpan <strong>${journals.length} catatan renungan pribadi</strong> (${escapeHtml(viewerLabel)}):</span>
            <button type="button" class="btn-eg-primary" id="btn-eg-new-journal">
              ✍️ Tulis Catatan Baru
            </button>
          </div>

          <div class="eg-journal-list">
            ${journals.map(entry => {
              const moodObj = USAGAIN_JOURNAL_MOODS.find(m => m.id === entry.mood) || USAGAIN_JOURNAL_MOODS[0];
              return `
                <div class="eg-journal-card" data-journal-id="${escapeHtml(entry.id)}">
                  <div class="eg-journal-card-header">
                    <span class="eg-journal-mood-tag">${moodObj.label}</span>
                    <span class="eg-journal-date">${escapeHtml(entry.date || 'Hari ini')}</span>
                  </div>
                  <h4>${escapeHtml(entry.title)}</h4>
                  <p>${escapeHtml((entry.content || '').substring(0, 110))}...</p>
                  <div class="eg-journal-card-actions">
                    <button type="button" class="btn-eg-read-journal" data-journal-id="${escapeHtml(entry.id)}">Baca Selengkapnya →</button>
                    <button type="button" class="btn-eg-delete-journal" data-journal-id="${escapeHtml(entry.id)}" title="Hapus catatan">🗑️</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    const btnTabPersonal = modalBody.querySelector('#btn-eg-tab-personal');
    if (btnTabPersonal) {
      btnTabPersonal.onclick = () => {
        activeJournalTab = 'personal';
        renderJournalModal();
      };
    }

    const btnTabShared = modalBody.querySelector('#btn-eg-tab-shared');
    if (btnTabShared) {
      btnTabShared.onclick = () => {
        activeJournalTab = 'shared';
        renderJournalModal();
      };
    }

    const btnNew = modalBody.querySelector('#btn-eg-new-journal');
    if (btnNew) btnNew.onclick = renderJournalEditor;

    const btnNewShared = modalBody.querySelector('#btn-eg-new-shared-memory');
    if (btnNewShared) btnNewShared.onclick = renderSharedMemoryEditor;

    modalBody.querySelectorAll('.btn-eg-read-journal').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-journal-id');
        const entry = journals.find(j => j.id === id);
        if (entry) renderJournalDetail(entry);
      };
    });

    modalBody.querySelectorAll('.btn-eg-delete-journal:not(.btn-eg-delete-shared)').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-journal-id');
        if (confirm('Hapus catatan renungan ini dari jurnal pribadi?')) {
          gazeboState.journals = gazeboState.journals.filter(j => j.id !== id);
          saveUsAgainGazeboState(gazeboState, activeCharKey);
          if (typeof onShowToast === 'function') onShowToast('Catatan berhasil dihapus.');
          renderJournalModal();
        }
      };
    });

    modalBody.querySelectorAll('.btn-eg-delete-shared').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const memId = btn.getAttribute('data-memory-id');
        const res = deleteSharedSanctuaryMemory(memId, activeCharKey);
        if (res.success) {
          if (typeof onShowToast === 'function') onShowToast('Kenangan berhasil dihapus.');
          renderJournalModal();
        } else if (typeof onShowToast === 'function') {
          onShowToast('⚠️ Hanya pembuat pesan atau Ela yang dapat menghapus kenangan ini.');
        }
      };
    });
  }

  function renderJournalEditor() {
    const todayIso = new Date().toISOString().split('T')[0];
    modalBody.innerHTML = `
      <div class="eg-journal-editor">
        <h4 style="margin:0; font-size:1rem; color:#f5d0fe;">Tulis Renungan Suaka</h4>
        <div class="eg-field-group">
          <label>Judul Catatan</label>
          <input type="text" id="eg-input-journal-title" class="eg-input-text" placeholder="Misal: Keheningan di Bawah Rembulan..." maxlength="60">
        </div>
        <div class="eg-field-group">
          <label>Tanggal Renungan</label>
          <input type="date" id="eg-input-journal-date" class="eg-input-text" value="${todayIso}">
        </div>
        <div class="eg-field-group">
          <label>Suasana Batin (Mood)</label>
          <div class="eg-mood-selector">
            ${USAGAIN_JOURNAL_MOODS.map((m, idx) => `
              <label class="eg-mood-radio">
                <input type="radio" name="eg-mood-opt" value="${m.id}" ${idx === 0 ? 'checked' : ''}>
                <span>${m.label}</span>
              </label>
            `).join('')}
          </div>
        </div>
        <div class="eg-field-group">
          <label>Isi Renungan</label>
          <textarea id="eg-input-journal-content" class="eg-textarea" rows="5" placeholder="Tuliskan apa pun yang ingin kamu ceritakan atau renungkan dalam keheningan hari ini..."></textarea>
        </div>
        <div class="eg-editor-buttons">
          <button type="button" class="btn-eg-cancel" id="btn-eg-cancel-journal">Batal</button>
          <button type="button" class="btn-eg-primary" id="btn-eg-save-journal">Simpan ke Jurnal 🪷</button>
        </div>
      </div>
    `;

    const btnCancel = modalBody.querySelector('#btn-eg-cancel-journal');
    if (btnCancel) btnCancel.onclick = renderJournalModal;

    const btnSave = modalBody.querySelector('#btn-eg-save-journal');
    if (btnSave) {
      btnSave.onclick = () => {
        const titleInput = modalBody.querySelector('#eg-input-journal-title');
        const dateInput = modalBody.querySelector('#eg-input-journal-date');
        const contentInput = modalBody.querySelector('#eg-input-journal-content');
        const selectedMood = modalBody.querySelector('input[name="eg-mood-opt"]:checked')?.value || 'lotus_peace';

        const title = (titleInput?.value || '').trim();
        const content = (contentInput?.value || '').trim();

        if (!title || !content) {
          alert('Mohon isi judul dan konten renungan.');
          return;
        }

        const dateObj = dateInput?.value ? new Date(dateInput.value + 'T00:00:00') : new Date();
        const formattedDate = dateObj.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

        const newEntry = {
          id: `usagain_journal_${Date.now()}`,
          title,
          mood: selectedMood,
          content,
          date: formattedDate,
          createdAt: Date.now()
        };

        if (!Array.isArray(gazeboState.journals)) gazeboState.journals = [];
        gazeboState.journals.unshift(newEntry);
        saveUsAgainGazeboState(gazeboState, activeCharKey);

        audioEngine.playZenBowlChime();
        if (typeof onTriggerSparkle === 'function') {
          onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 2);
        }
        if (typeof onShowToast === 'function') {
          onShowToast('📜 Catatan renungan berhasil disimpan di Jurnal Gazebo US AGAIN! 🪷');
        }
        renderJournalModal();
      };
    }
  }

  function renderSharedMemoryEditor() {
    const todayIso = new Date().toISOString().split('T')[0];
    const stickers = ['🪷', '🌸', '🪻', '💜', '✨', '🌙', '🧋'];
    modalBody.innerHTML = `
      <div class="eg-journal-editor">
        <h4 style="margin:0; font-size:1rem; color:#f5d0fe;">Tinggalkan Pesan Kenangan di Suaka Ela</h4>
        <div class="eg-field-group">
          <label>Judul Kenangan / Doa</label>
          <input type="text" id="eg-shared-title" class="eg-input-text" placeholder="Misal: Kunjungan Tenang di Bawah Wisteria..." maxlength="60">
        </div>
        <div class="eg-field-group">
          <label>Tanggal</label>
          <input type="date" id="eg-shared-date" class="eg-input-text" value="${todayIso}">
        </div>
        <div class="eg-field-group">
          <label>Stiker Suaka</label>
          <div class="eg-mood-selector">
            ${stickers.map((st, idx) => `
              <label class="eg-mood-radio">
                <input type="radio" name="eg-shared-sticker" value="${st}" ${idx === 0 ? 'checked' : ''}>
                <span>${st}</span>
              </label>
            `).join('')}
          </div>
        </div>
        <div class="eg-field-group">
          <label>Pesan Hangat untuk Ela &amp; Sahabat</label>
          <textarea id="eg-shared-note" class="eg-textarea" rows="4" placeholder="Tulis pesan kunjungan atau doa damai..."></textarea>
        </div>
        <div class="eg-editor-buttons">
          <button type="button" class="btn-eg-cancel" id="btn-eg-cancel-shared">Batal</button>
          <button type="button" class="btn-eg-primary" id="btn-eg-save-shared">Bagikan ke Dinding Suaka 🪷</button>
        </div>
      </div>
    `;

    const btnCancel = modalBody.querySelector('#btn-eg-cancel-shared');
    if (btnCancel) btnCancel.onclick = renderJournalModal;

    const btnSave = modalBody.querySelector('#btn-eg-save-shared');
    if (btnSave) {
      btnSave.onclick = () => {
        const title = (modalBody.querySelector('#eg-shared-title')?.value || '').trim();
        const note = (modalBody.querySelector('#eg-shared-note')?.value || '').trim();
        const rawDate = modalBody.querySelector('#eg-shared-date')?.value || '';
        const sticker = modalBody.querySelector('input[name="eg-shared-sticker"]:checked')?.value || '🪷';

        if (!title || !note) {
          alert('Mohon isi judul dan pesan kenangan.');
          return;
        }

        const dateObj = rawDate ? new Date(rawDate + 'T00:00:00') : new Date();
        const dateStr = dateObj.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
        const authorName = CHARACTER_LABELS[activeCharKey] || activeCharKey;

        addSharedSanctuaryMemory({
          authorChar: activeCharKey,
          authorName,
          title,
          note,
          sticker,
          dateStr
        });

        audioEngine.playZenBowlChime();
        if (typeof onTriggerSparkle === 'function') {
          onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 2);
        }
        if (typeof onShowToast === 'function') {
          onShowToast(`🪷 Pesan kenangan dari ${authorName} telah dipajang di Suaka Ela!`);
        }
        activeJournalTab = 'shared';
        renderJournalModal();
      };
    }
  }

  function renderJournalDetail(entry) {
    const moodObj = USAGAIN_JOURNAL_MOODS.find(m => m.id === entry.mood) || USAGAIN_JOURNAL_MOODS[0];
    modalBody.innerHTML = `
      <div class="eg-journal-detail">
        <button type="button" class="btn-eg-secondary" id="btn-eg-back-to-journal">
          ← Kembali ke Daftar Jurnal
        </button>
        <article class="eg-detail-article">
          <div class="eg-journal-card-header">
            <span class="eg-journal-mood-tag">${moodObj.label}</span>
            <span class="eg-journal-date">${escapeHtml(entry.date || 'Hari ini')}</span>
          </div>
          <h3 style="font-size:1.15rem; color:#f472b6; margin:6px 0 12px 0;">${escapeHtml(entry.title)}</h3>
          <div class="eg-detail-content" style="font-size:0.86rem; color:#fdf4ff; line-height:1.6;">
            ${(entry.content || '').split('\n').map(p => p.trim() ? `<p style="margin-bottom:10px;">${escapeHtml(p)}</p>` : '').join('')}
          </div>
        </article>
      </div>
    `;

    const btnBack = modalBody.querySelector('#btn-eg-back-to-journal');
    if (btnBack) btnBack.onclick = renderJournalModal;
  }

  // ---------------------------------------------------------------------------
  // 8. ACTIVITY 4: QUIET MOMENT (MINDFULNESS BREATHING & AMBIENT SOUNDSCAPES)
  // ---------------------------------------------------------------------------
  function formatCountdown(secs) {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function renderQuietModal() {
    if (modalHeaderIcon) modalHeaderIcon.textContent = '🔮';
    if (modalHeaderTitle) modalHeaderTitle.textContent = 'Quiet Moment di Suaka Teratai';
    if (modalHeaderSub) modalHeaderSub.textContent = 'Meditasi pernapasan kesadaran penuh, dengungan mangkuk zen, dan alunan koto';

    const currentAmbient = audioEngine.getCurrentAmbient();
    const breathLabel = isBreathingActive
      ? (breathPhase === 'inhale' ? 'Tarik Napas Dalam...' : 'Hembuskan Perlahan...')
      : 'Tarik Napas... Hembuskan...';

    modalBody.innerHTML = `
      <div class="eg-quiet-layout">
        <div class="eg-quiet-breathing-stage" style="display:flex; flex-direction:column; align-items:center; gap:12px;">
          <div class="eg-breathing-circle ${currentAmbient !== 'none' || isBreathingActive ? 'active' : ''}" id="eg-breathing-circle">
            <span class="eg-breathing-icon">${currentAmbient === 'temple_koto' ? '🪷' : currentAmbient === 'lotus_water' ? '💧' : currentAmbient === 'purr_cat' ? '🐾' : '✨'}</span>
            <span class="eg-breathing-guide" id="eg-breathing-guide">${breathLabel}</span>
          </div>
          <div class="eg-breathing-timer-pill" id="eg-breathing-timer-pill">
            🧘 Sesi Meditasi: ${formatCountdown(breathSecondsRemaining)}
          </div>
        </div>

        <div class="eg-quiet-actions">
          <button type="button" class="btn-eg-primary" id="btn-eg-toggle-meditation">
            ${isBreathingActive ? '⏸ Hentikan Sesi Meditasi' : '🪷 Mulai Meditasi Kesadaran (3 Menit)'}
          </button>
          <button type="button" class="btn-eg-secondary" id="btn-eg-stop-ambient">
            ⏹ Matikan Suara Meditasi
          </button>
        </div>

        <div class="eg-ambient-section">
          <h4>Pilihan Suara Meditasi Suaka</h4>
          <div class="eg-ambient-grid">
            ${USAGAIN_AMBIENT_OPTIONS.map(opt => `
              <div class="eg-ambient-card ${opt.id === currentAmbient ? 'selected' : ''}" data-ambient-id="${opt.id}">
                <span class="eg-ambient-icon">${opt.icon}</span>
                <div class="eg-ambient-meta">
                  <h5>${opt.title}</h5>
                  <small>${opt.desc}</small>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    const btnMeditate = modalBody.querySelector('#btn-eg-toggle-meditation');
    if (btnMeditate) {
      btnMeditate.onclick = () => {
        if (isBreathingActive) {
          stopBreathingSession();
          if (typeof onShowToast === 'function') onShowToast('🪷 Sesi meditasi dihentikan. Tetaplah tenang dan damai.');
          renderQuietModal();
        } else {
          isBreathingActive = true;
          breathSecondsRemaining = 180;
          breathPhase = 'inhale';
          audioEngine.playZenBowlChime();
          if (audioEngine.getCurrentAmbient() === 'none') {
            audioEngine.setAmbientSoundscape('temple_koto');
          }
          breathIntervalId = setInterval(() => {
            breathPhase = breathPhase === 'inhale' ? 'exhale' : 'inhale';
            const guideEl = document.getElementById('eg-breathing-guide');
            if (guideEl) {
              guideEl.textContent = breathPhase === 'inhale' ? 'Tarik Napas Dalam...' : 'Hembuskan Perlahan...';
            }
          }, 4000);
          breathCountdownId = setInterval(() => {
            breathSecondsRemaining = Math.max(0, breathSecondsRemaining - 1);
            const timerEl = document.getElementById('eg-breathing-timer-pill');
            if (timerEl) timerEl.textContent = `🧘 Sesi Meditasi: ${formatCountdown(breathSecondsRemaining)}`;
            if (breathSecondsRemaining <= 0) {
              stopBreathingSession();
              audioEngine.playZenBowlChime();
              if (typeof onShowToast === 'function') onShowToast('✨ Sesi meditasi 3 menit selesai. Semoga batinmu terasa ringan!');
              if (activeActivity === 'quiet') renderQuietModal();
            }
          }, 1000);
          if (typeof onShowToast === 'function') onShowToast('🪷 Memulai meditasi pernapasan 3 menit bersama The Silent Lotus...');
          renderQuietModal();
        }
      };
    }

    modalBody.querySelectorAll('.eg-ambient-card').forEach(card => {
      card.addEventListener('click', () => {
        const ambId = card.getAttribute('data-ambient-id');
        audioEngine.setAmbientSoundscape(ambId);
        gazeboState.soundscapeMode = ambId;
        saveUsAgainGazeboState(gazeboState, activeCharKey);
        if (typeof onShowToast === 'function') {
          const opt = USAGAIN_AMBIENT_OPTIONS.find(o => o.id === ambId);
          onShowToast(`Suasana meditasi diaktifkan: ${opt.title} 🪷`);
        }
        renderQuietModal();
      });
    });

    const btnStop = modalBody.querySelector('#btn-eg-stop-ambient');
    if (btnStop) {
      btnStop.onclick = () => {
        audioEngine.stopAmbient();
        gazeboState.soundscapeMode = 'none';
        saveUsAgainGazeboState(gazeboState, activeCharKey);
        if (typeof onShowToast === 'function') onShowToast('Suara meditasi dimatikan.');
        renderQuietModal();
      };
    }
  }

  // ---------------------------------------------------------------------------
  // 9. STAGE HOTSPOT INTERACTIONS
  // ---------------------------------------------------------------------------
  function handlePetCat() {
    gazeboState.catPetCount = (gazeboState.catPetCount || 0) + 1;
    saveUsAgainGazeboState(gazeboState, activeCharKey);

    audioEngine.playCatPurrTone();
    const reaction = ELA_CAT_AND_BUNNY_INTERACTIONS[Math.floor(Math.random() * ELA_CAT_AND_BUNNY_INTERACTIONS.length)];
    if (typeof onTriggerSparkle === 'function') {
      onTriggerSparkle(window.innerWidth * 0.17, window.innerHeight * 0.72);
    }
    if (typeof onShowToast === 'function') {
      onShowToast(`🐾 ${reaction}`);
    }
  }

  function handleTouchGamepad() {
    gazeboState.gamePlayedCount = (gazeboState.gamePlayedCount || 0) + 1;
    saveUsAgainGazeboState(gazeboState, activeCharKey);

    audioEngine.playKotoPluck();
    const quote = ELA_GAMING_INTERACTIONS[Math.floor(Math.random() * ELA_GAMING_INTERACTIONS.length)];
    if (typeof onTriggerSparkle === 'function') {
      onTriggerSparkle(window.innerWidth * 0.88, window.innerHeight * 0.82);
    }
    if (typeof onShowToast === 'function') {
      onShowToast(`🎮 ${quote}`);
    }
  }

  function handleTouchTable() {
    audioEngine.playTeaBrewEffect();
    const quote = ELA_TABLE_REFRESHMENTS_INTERACTIONS[Math.floor(Math.random() * ELA_TABLE_REFRESHMENTS_INTERACTIONS.length)];
    if (typeof onTriggerSparkle === 'function') {
      onTriggerSparkle(window.innerWidth * 0.5, window.innerHeight * 0.74);
    }
    if (typeof onShowToast === 'function') {
      onShowToast(`🍿 ${quote}`);
    }
  }

  function handleCycleLanterns() {
    const lights = Object.values(USAGAIN_GAZEBO_LIGHTS);
    const currentIdx = lights.findIndex(l => l.id === gazeboState.currentLight);
    const nextIdx = (currentIdx + 1) % lights.length;
    const nextLight = lights[nextIdx];

    applyLightingOverlay(nextLight.id);
    audioEngine.playZenBowlChime();

    if (typeof onTriggerSparkle === 'function') {
      onTriggerSparkle(window.innerWidth * 0.5, window.innerHeight * 0.18);
    }
    if (typeof onShowToast === 'function') {
      const crystalNote = ELA_LANTERN_AND_CRYSTAL_INTERACTIONS[nextIdx % ELA_LANTERN_AND_CRYSTAL_INTERACTIONS.length];
      onShowToast(`🕯️ Suasana lentera: ${nextLight.name} — ${crystalNote}`);
    }
  }

  function handleTouchScreen() {
    const quote = ELA_SCREEN_INTERACTIONS[Math.floor(Math.random() * ELA_SCREEN_INTERACTIONS.length)];
    if (typeof onShowToast === 'function') {
      onShowToast(`🎬 ${quote}`);
    }
    openGazeboModal('cinema');
  }

  // Keyboard accessibility helper for role="button" cards and hotspots
  function bindActivate(el, handler) {
    if (!el || typeof handler !== 'function') return;
    el.addEventListener('click', handler);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handler(e);
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 10. EVENT BINDINGS
  // ---------------------------------------------------------------------------
  if (btnGazeboBack) btnGazeboBack.addEventListener('click', () => closeUsAgainGazebo());

  // Top Bar Music Player
  if (btnMusicToggle) btnMusicToggle.addEventListener('click', toggleMusic);
  if (btnMusicMute) btnMusicMute.addEventListener('click', toggleMute);
  if (sliderMusicVol) sliderMusicVol.addEventListener('input', handleVolumeChange);

  // 4 Central Activity Cards
  bindActivate(cardTea, () => openGazeboModal('tea'));
  bindActivate(cardCinema, () => openGazeboModal('cinema'));
  bindActivate(cardJournal, () => openGazeboModal('journal'));
  bindActivate(cardQuiet, () => openGazeboModal('quiet'));

  // Quick Action Buttons
  if (btnQuickTea) btnQuickTea.addEventListener('click', () => openGazeboModal('tea'));
  if (btnQuickCinema) btnQuickCinema.addEventListener('click', () => openGazeboModal('cinema'));
  if (btnSongsWeShare) {
    btnSongsWeShare.addEventListener('click', () => {
      import('./songs_we_share.js').then(module => {
        if (typeof module.openSongsWeShareModal === 'function') {
          module.openSongsWeShareModal({ activeChar: activeCharKey || ELA_CANONICAL_ID });
        }
      }).catch(() => {
        if (typeof onShowToast === 'function') onShowToast('🎵 Membuka rekomendasi lagu...');
      });
    });
  }
  if (btnQuickOrbit) {
    btnQuickOrbit.addEventListener('click', () => {
      closeUsAgainGazebo({ skipNavigateBack: true });
      if (typeof onNavigateOrbit === 'function') {
        onNavigateOrbit('view-usagain-gazebo', activeCharKey || ELA_CANONICAL_ID);
      } else if (window.orbitController && typeof window.orbitController.openOrbit === 'function') {
        window.orbitController.openOrbit('view-usagain-gazebo', activeCharKey || ELA_CANONICAL_ID);
      }
    });
  }

  // Modal Backdrop & Close
  if (btnModalClose) btnModalClose.addEventListener('click', closeGazeboModal);
  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) closeGazeboModal();
    });
  }

  // Hotspots
  bindActivate(hotspotCat, handlePetCat);
  bindActivate(hotspotGamepad, handleTouchGamepad);
  bindActivate(hotspotTable, handleTouchTable);
  bindActivate(hotspotLanterns, handleCycleLanterns);
  bindActivate(hotspotScreen, handleTouchScreen);

  // Keyboard shortcut: Escape to close modal / view
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && viewGazebo && viewGazebo.classList.contains('active')) {
      if (modalBackdrop && modalBackdrop.classList.contains('active')) {
        closeGazeboModal();
      } else {
        closeUsAgainGazebo();
      }
    }
  });

  return {
    openUsAgainGazebo,
    closeUsAgainGazebo,
    openGazeboModal,
    closeGazeboModal,
    getActiveCharacter: () => activeCharKey
  };
}
