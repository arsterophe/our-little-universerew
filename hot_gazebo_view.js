// hot_gazebo_view.js
// HOT — ENCHANTED GAZEBO CONTROLLER (ROYAN'S UNIVERSE)
// Button & Interaction Architecture aligned with Lele's Gazebo (SHADOW),
// styled and scoped to Royan (swBN9XodDWRuHE5YbYmeoytrcAx2).

import {
  getAuthorStories,
  saveReadingProgress,
  getReadingProgress
} from './stories.js';
import {
  getCurrentUniverseState,
  updateElementState,
  onUniverseStateChange
} from './universe_state.js';
import { openSongsWeShareModal } from './songs_we_share.js';

export const ROYAN_CANONICAL_UID = 'swBN9XodDWRuHE5YbYmeoytrcAx2';

const TEA_CATALOG = {
  chamomile: {
    id: 'chamomile',
    name: 'Moonlight Chamomile',
    icon: '🍵',
    desc: 'Seduhan kelopak chamomile hangat yang menenangkan pikiran di bawah sinar rembulan elven.'
  },
  lavender: {
    id: 'lavender',
    name: 'Lavender Starlight Infusion',
    icon: '🫖',
    desc: 'Aroma wisteria & lavender lembut dengan sentuhan madu hutan untuk istirahat malam yang nyaman.'
  },
  mint: {
    id: 'mint',
    name: 'Elven Mint & Honey',
    icon: '🌸',
    desc: 'Daun mint segar dari taman Sanctuary berpadu manis alami, menemani santai di ruang gazebo.'
  }
};

export function initHotGazeboView({
  onShowToast,
  onTriggerSparkle,
  onNavigateBack,
  onNavigateStoryWorkspace
} = {}) {
  const viewGazebo = document.getElementById('view-hot-gazebo');
  if (!viewGazebo) return null;

  // Top Bar Elements
  const btnGazeboBack = document.getElementById('btn-hgazebo-back');
  const btnMusicPlay = document.getElementById('btn-hgazebo-music-toggle');
  const btnMusicMute = document.getElementById('btn-hgazebo-music-mute');
  const sliderMusicVol = document.getElementById('slider-hgazebo-music-vol');
  const musicNoteIcon = document.getElementById('hgazebo-music-icon');

  // Main Activity Cards & Footer
  const cardTeaTime = document.getElementById('hgazebo-card-tea');
  const cardLibrary = document.getElementById('hgazebo-card-library');
  const cardJournal = document.getElementById('hgazebo-card-journal');
  const cardQuiet = document.getElementById('hgazebo-card-quiet');
  const tableTeaIndicator = document.getElementById('hgazebo-table-tea-indicator');
  const tableTeaIcon = document.getElementById('hgazebo-table-tea-icon');
  const tableTeaText = document.getElementById('hgazebo-table-tea-text');
  const btnSongsWeShare = document.getElementById('btn-hgazebo-songs-we-share');

  // Modal Dialog Elements
  const modalBackdrop = document.getElementById('hgazebo-modal-backdrop');
  const btnModalClose = document.getElementById('btn-hgazebo-modal-close');
  const modalHeaderIcon = document.getElementById('hgazebo-modal-header-icon');
  const modalHeaderTitle = document.getElementById('hgazebo-modal-header-title');
  const modalHeaderSub = document.getElementById('hgazebo-modal-header-sub');
  const modalBody = document.getElementById('hgazebo-modal-body');

  // State
  let isPreviewMode = false;
  let activeActivity = null; // 'tea' | 'library' | 'journal' | 'quiet'
  let currentTea = { ...TEA_CATALOG.chamomile };
  let currentJournals = [];
  let readingProgressLocal = {};
  let readerFontSize = 1.15;

  // Audio State
  let isMusicPlaying = false;
  let musicVolume = 0.7;
  let isMusicMuted = false;
  let activeAmbient = 'none'; // 'waterfall' | 'wind' | 'rain' | 'night'
  let ambientVolume = 0.6;
  let audioCtx = null;
  let musicLoopTimer = null;
  let activeAmbientSources = [];
  let cricketTimer = null;

  function getScopedStorageKey() {
    return isPreviewMode
      ? 'olu_hot_gazebo_preview_temp'
      : `olu_hot_gazebo_${ROYAN_CANONICAL_UID}`;
  }

  function loadPersistedState() {
    try {
      const raw = localStorage.getItem(getScopedStorageKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.selectedTea && TEA_CATALOG[parsed.selectedTea]) {
          currentTea = { ...TEA_CATALOG[parsed.selectedTea] };
        }
        if (Array.isArray(parsed?.journals)) {
          currentJournals = parsed.journals;
        } else {
          currentJournals = [];
        }
        if (parsed?.readingProgress && typeof parsed.readingProgress === 'object') {
          readingProgressLocal = parsed.readingProgress;
        }
      } else {
        currentTea = { ...TEA_CATALOG.chamomile };
        currentJournals = [];
        readingProgressLocal = {};
      }
    } catch (_) {
      currentTea = { ...TEA_CATALOG.chamomile };
      currentJournals = [];
    }

    // Merge if universe_state is currently bound to Royan / HOT
    try {
      const uState = getCurrentUniverseState();
      const charKey = String(uState?.characterKey || '').toLowerCase();
      if (charKey === 'royan' || charKey === 'hot') {
        const gazeboData = uState?.elements?.gazebo;
        if (gazeboData?.selectedTea && TEA_CATALOG[gazeboData.selectedTea]) {
          currentTea = { ...TEA_CATALOG[gazeboData.selectedTea] };
        }
        if (Array.isArray(gazeboData?.journals) && gazeboData.journals.length >= currentJournals.length) {
          currentJournals = gazeboData.journals;
        }
        if (gazeboData?.readingProgress) {
          readingProgressLocal = { ...readingProgressLocal, ...gazeboData.readingProgress };
        }
      }
    } catch (_) { }

    updateTeaTableIndicator();
  }

  function persistState(extraFields = {}) {
    const payload = {
      selectedTea: currentTea.id,
      teaType: currentTea.name,
      teaReady: true,
      journals: currentJournals,
      readingProgress: readingProgressLocal,
      ...extraFields
    };
    try {
      localStorage.setItem(getScopedStorageKey(), JSON.stringify(payload));
    } catch (_) { }

    // Also update active Firestore universe_state only if currently bound to Royan
    try {
      const uState = getCurrentUniverseState();
      const charKey = String(uState?.characterKey || '').toLowerCase();
      if (!isPreviewMode && (charKey === 'royan' || charKey === 'hot')) {
        updateElementState('gazebo', payload);
      }
    } catch (_) { }
  }

  function updateTeaTableIndicator() {
    if (tableTeaIcon) {
      tableTeaIcon.textContent = currentTea.icon || '🍵';
    }
    if (tableTeaIndicator) {
      const tooltipLabel = `${currentTea.name} · Tea Time`;
      tableTeaIndicator.setAttribute('data-tooltip', tooltipLabel);
      tableTeaIndicator.setAttribute('title', tooltipLabel);
      tableTeaIndicator.setAttribute('aria-label', `Tea Time: ${currentTea.name}`);
    }
    if (tableTeaText) {
      tableTeaText.textContent = `${currentTea.name} · Siap Diseduh 🍵`;
    }
    const legacySelect = document.getElementById('hot-gazebo-tea');
    if (legacySelect) {
      for (const opt of legacySelect.options) {
        if (opt.value.toLowerCase().includes(currentTea.name.toLowerCase().split(' ')[0])) {
          legacySelect.value = opt.value;
          break;
        }
      }
    }
  }

  // ==========================================================================
  // 1. AUDIO ENGINE (SERENADE WISTERIA + PROCEDURAL AMBIENT SYNTHESIS)
  // ==========================================================================

  function getAudioContext() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  // Warm Elven Harp & Chime Pentatonic Scale (D minor / F major nocturnal harmony)
  const ELVEN_NOTES = [293.66, 349.23, 392.00, 440.00, 523.25, 587.33, 659.25];

  function playHarpNote(freq, duration = 2.8, delay = 0) {
    const ctx = getAudioContext();
    if (!ctx) return;

    setTimeout(() => {
      if (!isMusicPlaying) return;
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(freq * 2, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1600, now);

        const vol = isMusicMuted ? 0 : musicVolume * 0.22;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(vol, now + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(filter);
        overtone.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        overtone.start(now);
        osc.stop(now + duration + 0.1);
        overtone.stop(now + duration + 0.1);
      } catch (_) { }
    }, delay * 1000);
  }

  function startMusic() {
    isMusicPlaying = true;
    updateMusicUI();
    getAudioContext();

    function playPhrase() {
      if (!isMusicPlaying) return;
      const len = 4;
      for (let i = 0; i < len; i++) {
        const note = ELVEN_NOTES[Math.floor(Math.random() * ELVEN_NOTES.length)];
        playHarpNote(note, 2.8, i * 1.45);
      }
      playHarpNote(ELVEN_NOTES[0] * 0.5, 4.2, 0.2);
    }

    playPhrase();
    if (musicLoopTimer) clearInterval(musicLoopTimer);
    musicLoopTimer = setInterval(playPhrase, 7200);
  }

  function stopMusic() {
    isMusicPlaying = false;
    updateMusicUI();
    if (musicLoopTimer) {
      clearInterval(musicLoopTimer);
      musicLoopTimer = null;
    }
  }

  function toggleMusic() {
    if (isMusicPlaying) stopMusic();
    else startMusic();
  }

  function setMusicVolume(vol) {
    musicVolume = Math.max(0, Math.min(1, vol));
    try {
      localStorage.setItem('olu_hot_gazebo_music_vol', String(musicVolume));
    } catch (_) { }
  }

  function toggleMusicMute() {
    isMusicMuted = !isMusicMuted;
    updateMusicUI();
  }

  function updateMusicUI() {
    if (btnMusicPlay) {
      btnMusicPlay.textContent = isMusicPlaying ? '⏸' : '▶';
      btnMusicPlay.title = isMusicPlaying ? 'Jeda Musik' : 'Putar Melodi Wisteria';
    }
    if (btnMusicMute) {
      btnMusicMute.textContent = isMusicMuted ? '🔇' : (musicVolume > 0.5 ? '🔊' : '🔉');
    }
    if (sliderMusicVol) {
      sliderMusicVol.value = isMusicMuted ? 0 : Math.round(musicVolume * 100);
    }
    if (musicNoteIcon) {
      musicNoteIcon.style.animationPlayState = isMusicPlaying ? 'running' : 'paused';
    }
  }

  function stopAmbientSound() {
    if (cricketTimer) {
      clearInterval(cricketTimer);
      cricketTimer = null;
    }
    activeAmbientSources.forEach(src => {
      try { src.stop(); } catch (_) { }
      try { src.disconnect(); } catch (_) { }
    });
    activeAmbientSources = [];
    activeAmbient = 'none';
  }

  function startAmbientSound(type) {
    stopAmbientSound();
    const ctx = getAudioContext();
    if (!ctx) return;

    activeAmbient = type;
    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(ambientVolume * 0.4, now);
    masterGain.connect(ctx.destination);

    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const out = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      out[i] = Math.random() * 2 - 1;
    }

    if (type === 'waterfall' || type === 'rain' || type === 'wind') {
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      if (type === 'waterfall') {
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(480, now);
        filter.Q.value = 1.6;
      } else if (type === 'rain') {
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1150, now);
      } else {
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(340, now);
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.22;
        lfoGain.gain.value = 160;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start(now);
        activeAmbientSources.push(lfo);
      }

      noise.connect(filter);
      filter.connect(masterGain);
      noise.start(now);
      activeAmbientSources.push(noise);
    } else if (type === 'night') {
      cricketTimer = setInterval(() => {
        if (activeAmbient !== 'night') return;
        try {
          const t = ctx.currentTime;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(4300, t);
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.055 * ambientVolume, t + 0.04);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.16);
        } catch (_) { }
      }, 780);
    }
  }

  // ==========================================================================
  // 2. ACTIVITY MODALS CONTROLLER
  // ==========================================================================

  function openActivityModal(activityKey) {
    activeActivity = activityKey;
    if (!modalBackdrop || !modalBody) return;

    if (activityKey === 'tea') renderTeaModal();
    else if (activityKey === 'library') renderLibraryModal();
    else if (activityKey === 'journal') renderJournalModal();
    else if (activityKey === 'quiet') renderQuietModal();

    modalBackdrop.classList.add('open');
    modalBackdrop.setAttribute('aria-hidden', 'false');

    if (onTriggerSparkle) {
      onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 2);
    }
  }

  function closeActivityModal() {
    activeActivity = null;
    if (modalBackdrop) {
      modalBackdrop.classList.remove('open');
      modalBackdrop.setAttribute('aria-hidden', 'true');
    }
  }

  // --- 2A. TEA TIME MODAL ---
  function renderTeaModal() {
    modalHeaderIcon.textContent = '🫖';
    modalHeaderTitle.textContent = 'Tea Time di Enchanted Gazebo';
    modalHeaderSub.textContent = 'Pilih racikan teh herbal hangat untuk menemani malam tenangmu bersama Kip';

    modalBody.innerHTML = `
      <div class="hgazebo-tea-grid">
        ${Object.values(TEA_CATALOG).map(tea => `
          <div class="hgazebo-tea-card ${currentTea.id === tea.id ? 'selected' : ''}" data-tea-id="${tea.id}">
            <div class="hgazebo-tea-card-icon">${tea.icon}</div>
            <h4>${tea.name}</h4>
            <p>${tea.desc}</p>
          </div>
        `).join('')}
      </div>

      <div class="hgazebo-tea-serving">
        <div class="hgazebo-tea-cup-visual" id="hgazebo-tea-steam-target">${currentTea.icon}</div>
        <div style="flex: 1;">
          <h4 style="margin: 0; font-size: 1.02rem; color: #ffffff;" id="hgazebo-tea-serving-name">${currentTea.name}</h4>
          <p style="margin: 0.25rem 0 0 0; font-size: 0.81rem; color: #e9d5ff;" id="hgazebo-tea-serving-desc">${currentTea.desc}</p>
        </div>
      </div>

      <button type="button" class="btn-hgazebo-primary" id="btn-hgazebo-brew-confirm">
        🍵 Seduh Secangkir Teh Ini
      </button>
    `;

    modalBody.querySelectorAll('.hgazebo-tea-card').forEach(card => {
      card.addEventListener('click', () => {
        const teaId = card.getAttribute('data-tea-id');
        const selected = TEA_CATALOG[teaId];
        if (!selected) return;

        currentTea = { ...selected };
        modalBody.querySelectorAll('.hgazebo-tea-card').forEach(c => {
          c.classList.toggle('selected', c.getAttribute('data-tea-id') === teaId);
        });
        const sName = modalBody.querySelector('#hgazebo-tea-serving-name');
        const sDesc = modalBody.querySelector('#hgazebo-tea-serving-desc');
        const sIcon = modalBody.querySelector('#hgazebo-tea-steam-target');
        if (sName) sName.textContent = selected.name;
        if (sDesc) sDesc.textContent = selected.desc;
        if (sIcon) sIcon.textContent = selected.icon;
      });
    });

    modalBody.querySelector('#btn-hgazebo-brew-confirm')?.addEventListener('click', () => {
      persistState({ lastBrewed: Date.now() });
      updateTeaTableIndicator();
      playHarpNote(440.0, 1.8, 0);
      closeActivityModal();

      if (onShowToast) {
        onShowToast(
          isPreviewMode
            ? `🍵 [Preview] Seduhan ${currentTea.name} tersaji di meja gazebo sementara ✨`
            : `🍵 Secangkir ${currentTea.name} telah diseduh di Enchanted Gazebo. Selamat bersantai! 🦊✨`
        );
      }
      if (onTriggerSparkle) {
        onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 2);
      }
    });
  }

  // --- 2B. PERPUSTAKAAN KECIL MODAL ---
  function renderLibraryModal() {
    modalHeaderIcon.textContent = '📖';
    modalHeaderTitle.textContent = 'Perpustakaan Kecil Royan';
    modalHeaderSub.textContent = 'Kumpulan cerita & dongeng yang ditulis di Story Studio';

    const stories = getAuthorStories('royan') || [];

    if (stories.length === 0) {
      modalBody.innerHTML = `
        <div class="hgazebo-empty-box">
          <div style="font-size: 2.85rem;">📚</div>
          <h3>Rak Perpustakaan Masih Menanti Karya Pertamamu</h3>
          <p>Belum ada buku atau cerita milik Royan yang tersimpan. Tulis kisah pertamamu di Story Studio dan bukunya akan muncul rapi di sini!</p>
          <button type="button" class="btn-hgazebo-primary" id="btn-hgazebo-goto-story-studio">
            ✍️ Buka Story Studio &amp; Tulis Buku
          </button>
        </div>
      `;

      modalBody.querySelector('#btn-hgazebo-goto-story-studio')?.addEventListener('click', () => {
        closeActivityModal();
        closeHotGazebo({ skipNavigateBack: true });
        if (typeof onNavigateStoryWorkspace === 'function') {
          onNavigateStoryWorkspace('view-hot-world', 'editor');
        } else if (window.storiesController && typeof window.storiesController.openStories === 'function') {
          window.storiesController.openStories();
        } else if (onShowToast) {
          onShowToast('Membuka Story Studio...');
        }
      });
      return;
    }

    modalBody.innerHTML = `
      <div class="hgazebo-books-grid">
        ${stories.map(story => {
          const prog = readingProgressLocal[story.id] || getReadingProgress(story.id, 'royan') || { percent: 0, page: 1 };
          const percent = prog.percent || 0;
          return `
            <div class="hgazebo-book-card" data-story-id="${story.id}">
              <div class="hgazebo-book-header">
                <span class="hgazebo-book-pill">${escapeHtml((story.category || 'Cerita').toUpperCase())}</span>
                <span style="font-size: 0.74rem; color: #c4b5fd;">${story.wordCount || 0} kata</span>
              </div>
              <h4>${escapeHtml(story.title || 'Karya Tanpa Judul')}</h4>
              <p>${escapeHtml(story.synopsis || story.subtitle || 'Belum ada sinopsis singkat.')}</p>
              <div class="hgazebo-progress-wrap">
                <div class="hgazebo-progress-track">
                  <div class="hgazebo-progress-fill" style="width: ${percent}%;"></div>
                </div>
                <div class="hgazebo-progress-label">
                  <span>${percent > 0 ? `Progres: ${percent}%` : 'Belum dibaca'}</span>
                  <span style="color: #fde68a;">Baca ➔</span>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    modalBody.querySelectorAll('.hgazebo-book-card').forEach(card => {
      card.addEventListener('click', () => {
        const storyId = card.getAttribute('data-story-id');
        const story = stories.find(s => s.id === storyId);
        if (story) openReaderView(story);
      });
    });
  }

  function openReaderView(story) {
    const rawContent = story.content || 'Cerita ini masih belum memiliki isi.';
    const paragraphs = rawContent.split(/\n\s*\n/).filter(p => p.trim().length > 0);
    const pages = [];
    let curPage = [];
    let curWords = 0;

    paragraphs.forEach(p => {
      const words = p.split(/\s+/).length;
      if (curWords + words > 260 && curPage.length > 0) {
        pages.push(curPage.join('\n\n'));
        curPage = [p];
        curWords = words;
      } else {
        curPage.push(p);
        curWords += words;
      }
    });
    if (curPage.length > 0) pages.push(curPage.join('\n\n'));
    if (pages.length === 0) pages.push(rawContent);

    const totalReaderPages = pages.length;
    const saved = readingProgressLocal[story.id] || getReadingProgress(story.id, 'royan') || {};
    let currentReaderPage = Math.min(totalReaderPages, Math.max(1, saved.page || 1));

    modalHeaderIcon.textContent = '📖';
    modalHeaderTitle.textContent = story.title || 'Membaca Buku';

    function renderPage() {
      const pageText = pages[currentReaderPage - 1] || '';
      const percent = Math.round((currentReaderPage / totalReaderPages) * 100);

      readingProgressLocal = {
        ...readingProgressLocal,
        [story.id]: {
          page: currentReaderPage,
          totalPages: totalReaderPages,
          percent,
          lastRead: Date.now()
        }
      };
      persistState();
      if (!isPreviewMode) {
        try {
          saveReadingProgress(story.id, percent, currentReaderPage / totalReaderPages, 'royan');
        } catch (_) { }
      }

      modalHeaderSub.textContent = `Karya Royan · Halaman ${currentReaderPage} dari ${totalReaderPages} (${percent}%)`;

      modalBody.innerHTML = `
        <div class="hgazebo-reader-container">
          <div class="hgazebo-reader-nav">
            <button type="button" class="btn-hgazebo-chip" id="btn-hgazebo-back-to-library">
              ← Kembali ke Rak Buku
            </button>
            <div style="display: flex; gap: 0.45rem;">
              <button type="button" class="btn-hgazebo-chip" id="btn-hgazebo-font-smaller">A-</button>
              <button type="button" class="btn-hgazebo-chip" id="btn-hgazebo-font-larger">A+</button>
            </div>
          </div>

          <div class="hgazebo-reader-sheet" id="hgazebo-reader-text-sheet" style="font-size: ${readerFontSize}rem;">
            ${escapeHtml(pageText)}
          </div>

          <div class="hgazebo-reader-footer">
            <button type="button" class="btn-hgazebo-page" id="btn-hgazebo-prev-page" ${currentReaderPage <= 1 ? 'disabled' : ''}>
              ← Halaman Sebelumnya
            </button>
            <span style="font-size: 0.8rem; color: #d8b4fe;">
              Halaman ${currentReaderPage} / ${totalReaderPages}
            </span>
            <button type="button" class="btn-hgazebo-page" id="btn-hgazebo-next-page" ${currentReaderPage >= totalReaderPages ? 'disabled' : ''}>
              Halaman Berikutnya →
            </button>
          </div>
        </div>
      `;

      modalBody.querySelector('#btn-hgazebo-back-to-library')?.addEventListener('click', renderLibraryModal);
      modalBody.querySelector('#btn-hgazebo-prev-page')?.addEventListener('click', () => {
        if (currentReaderPage > 1) {
          currentReaderPage--;
          renderPage();
        }
      });
      modalBody.querySelector('#btn-hgazebo-next-page')?.addEventListener('click', () => {
        if (currentReaderPage < totalReaderPages) {
          currentReaderPage++;
          renderPage();
        }
      });
      modalBody.querySelector('#btn-hgazebo-font-smaller')?.addEventListener('click', () => {
        readerFontSize = Math.max(0.95, Number((readerFontSize - 0.1).toFixed(2)));
        const sheet = modalBody.querySelector('#hgazebo-reader-text-sheet');
        if (sheet) sheet.style.fontSize = `${readerFontSize}rem`;
      });
      modalBody.querySelector('#btn-hgazebo-font-larger')?.addEventListener('click', () => {
        readerFontSize = Math.min(1.6, Number((readerFontSize + 0.1).toFixed(2)));
        const sheet = modalBody.querySelector('#hgazebo-reader-text-sheet');
        if (sheet) sheet.style.fontSize = `${readerFontSize}rem`;
      });
    }

    renderPage();
  }

  // --- 2C. JURNAL MALAM MODAL ---
  function renderJournalModal(subTab = 'list') {
    modalHeaderIcon.textContent = '📜';
    modalHeaderTitle.textContent = 'Jurnal Malam Royan';
    modalHeaderSub.textContent = 'Catat cerita santai, refleksi malam, atau hal seru hari ini di gazebo';

    if (subTab === 'write') {
      renderJournalComposer();
      return;
    }

    modalBody.innerHTML = `
      <div class="hgazebo-journal-tabs">
        <button type="button" class="hgazebo-journal-tab active" id="tab-hgazebo-journal-list">
          📜 Daftar Catatan (${currentJournals.length})
        </button>
        <button type="button" class="hgazebo-journal-tab" id="tab-hgazebo-journal-write">
          ✍️ Tulis Jurnal Baru
        </button>
      </div>

      <div class="hgazebo-journal-list">
        ${currentJournals.length === 0 ? `
          <div class="hgazebo-empty-box" style="padding: 2rem 1rem;">
            <div style="font-size: 2.3rem;">🦊</div>
            <h3>Jurnal Gazebo Masih Kosong</h3>
            <p>Belum ada catatan yang ditulis di sini. Tulis cerita santai atau pikiranmu di bawah lentera ungu.</p>
            <button type="button" class="btn-hgazebo-primary" id="btn-hgazebo-first-journal">
              ✍️ Tulis Catatan Pertama
            </button>
          </div>
        ` : currentJournals.map(j => `
          <div class="hgazebo-journal-card" data-journal-id="${j.id}">
            <div class="hgazebo-journal-top">
              <h4>${escapeHtml(j.title || 'Catatan Tanpa Judul')}</h4>
              <span class="hgazebo-journal-date">${escapeHtml(j.date || 'Malam ini')}</span>
            </div>
            <p class="hgazebo-journal-snippet">${escapeHtml(j.content || '')}</p>
          </div>
        `).join('')}
      </div>
    `;

    modalBody.querySelector('#tab-hgazebo-journal-write')?.addEventListener('click', () => renderJournalModal('write'));
    modalBody.querySelector('#btn-hgazebo-first-journal')?.addEventListener('click', () => renderJournalModal('write'));

    modalBody.querySelectorAll('.hgazebo-journal-card').forEach(card => {
      card.addEventListener('click', () => {
        const jId = card.getAttribute('data-journal-id');
        const entry = currentJournals.find(j => j.id === jId);
        if (entry) renderJournalDetail(entry);
      });
    });
  }

  function renderJournalComposer() {
    let selectedMood = 'tenang';

    modalBody.innerHTML = `
      <div class="hgazebo-journal-tabs">
        <button type="button" class="hgazebo-journal-tab" id="tab-hgazebo-journal-back">← Kembali ke Daftar</button>
        <button type="button" class="hgazebo-journal-tab active">✍️ Tulis Jurnal Baru</button>
      </div>

      <div class="hgazebo-journal-form">
        <input type="text" class="hgazebo-input-title" id="hgazebo-journal-title"
          placeholder="Judul catatan malam ini (contoh: Push Rank Santai & Teh Hangat)" maxlength="100">

        <div class="hgazebo-mood-row">
          <span style="font-size: 0.79rem; color: #c4b5fd;">Suasana Hati:</span>
          <button type="button" class="hgazebo-mood-pill selected" data-mood="tenang">🌙 Tenang</button>
          <button type="button" class="hgazebo-mood-pill" data-mood="damai">🌿 Damai</button>
          <button type="button" class="hgazebo-mood-pill" data-mood="santai">🎮 Santai</button>
          <button type="button" class="hgazebo-mood-pill" data-mood="bahagia">✨ Bahagia</button>
        </div>

        <textarea class="hgazebo-textarea-body" id="hgazebo-journal-body"
          placeholder="Tuliskan cerita santai, ide, atau kenangan malam ini di Enchanted Gazebo..."></textarea>

        <div style="display: flex; justify-content: flex-end; gap: 0.7rem; align-items: center;">
          <button type="button" class="btn-hgazebo-chip" id="btn-hgazebo-journal-cancel">Batal</button>
          <button type="button" class="btn-hgazebo-primary" id="btn-hgazebo-journal-save" style="align-self: auto;">
            💾 Simpan ke Jurnal Malam
          </button>
        </div>
      </div>
    `;

    modalBody.querySelector('#tab-hgazebo-journal-back')?.addEventListener('click', () => renderJournalModal('list'));
    modalBody.querySelector('#btn-hgazebo-journal-cancel')?.addEventListener('click', () => renderJournalModal('list'));

    modalBody.querySelectorAll('.hgazebo-mood-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedMood = btn.getAttribute('data-mood') || 'tenang';
        modalBody.querySelectorAll('.hgazebo-mood-pill').forEach(b => {
          b.classList.toggle('selected', b.getAttribute('data-mood') === selectedMood);
        });
      });
    });

    modalBody.querySelector('#btn-hgazebo-journal-save')?.addEventListener('click', () => {
      const title = modalBody.querySelector('#hgazebo-journal-title')?.value.trim();
      const content = modalBody.querySelector('#hgazebo-journal-body')?.value.trim();

      if (!content) {
        if (onShowToast) onShowToast('Mohon tulis isi catatan terlebih dahulu.');
        return;
      }

      const now = new Date();
      const dateStr = now.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      const newEntry = {
        id: `hjournal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: title || 'Catatan Gazebo',
        content,
        mood: selectedMood,
        date: dateStr,
        createdAt: Date.now()
      };

      currentJournals = [newEntry, ...currentJournals];
      persistState();

      if (onShowToast) {
        onShowToast(
          isPreviewMode
            ? '📜 [Preview] Catatan tersimpan sementara di sesi preview ✨'
            : '📜 Catatan malammu berhasil disimpan di Jurnal Enchanted Gazebo! 🦊'
        );
      }
      if (onTriggerSparkle) onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 2);

      renderJournalModal('list');
    });
  }

  function renderJournalDetail(entry) {
    modalBody.innerHTML = `
      <div class="hgazebo-journal-tabs">
        <button type="button" class="hgazebo-journal-tab active" id="tab-hgazebo-journal-list-back">← Kembali ke Daftar Jurnal</button>
      </div>

      <div style="display: flex; flex-direction: column; gap: 0.8rem;">
        <div style="border-bottom: 1px solid rgba(216, 180, 254, 0.2); padding-bottom: 0.7rem;">
          <h3 style="margin: 0; font-size: 1.28rem; color: #ffffff;">${escapeHtml(entry.title)}</h3>
          <span style="font-size: 0.79rem; color: #d8b4fe;">Ditulis pada ${escapeHtml(entry.date)} · Suasana: ${escapeHtml(entry.mood || 'tenang')}</span>
        </div>

        <div class="hgazebo-reader-sheet" style="font-family: inherit; font-size: 0.98rem; line-height: 1.72; min-height: 180px;">
          ${escapeHtml(entry.content)}
        </div>

        <div style="display: flex; justify-content: flex-end; padding-top: 0.35rem;">
          <button type="button" class="btn-hgazebo-chip" id="btn-hgazebo-delete-journal" style="color: #fda4af; border-color: rgba(244, 63, 94, 0.45);">
            🗑️ Hapus Catatan Ini
          </button>
        </div>
      </div>
    `;

    modalBody.querySelector('#tab-hgazebo-journal-list-back')?.addEventListener('click', () => renderJournalModal('list'));

    modalBody.querySelector('#btn-hgazebo-delete-journal')?.addEventListener('click', () => {
      currentJournals = currentJournals.filter(j => j.id !== entry.id);
      persistState();
      if (onShowToast) onShowToast('🗑️ Catatan jurnal berhasil dihapus.');
      renderJournalModal('list');
    });
  }

  // --- 2D. QUIET MOMENT MODAL ---
  function renderQuietModal() {
    modalHeaderIcon.textContent = '🔮';
    modalHeaderTitle.textContent = 'Quiet Moment di Enchanted Gazebo';
    modalHeaderSub.textContent = 'Nikmati suara alam malam dan gemericik air terjun elven untuk relaksasi';

    const ambientOptions = [
      { id: 'waterfall', icon: '🌊', title: 'Air Terjun Elven', desc: 'Gemericik lembut air terjun & danau dari teras gazebo' },
      { id: 'wind', icon: '🍃', title: 'Angin Wisteria', desc: 'Semilir angin malam yang menggoyangkan lentera ungu' },
      { id: 'rain', icon: '🌧️', title: 'Rintik Hujan Malam', desc: 'Hujan lembut di atap kayu yang hangat & nyaman' },
      { id: 'night', icon: '🌙', title: 'Keheningan Malam', desc: 'Suara jangkrik taman & suasana damai di bawah bulan' }
    ];

    modalBody.innerHTML = `
      <div class="hgazebo-ambient-grid">
        ${ambientOptions.map(opt => `
          <div class="hgazebo-ambient-card ${activeAmbient === opt.id ? 'active' : ''}" data-sound-id="${opt.id}">
            <div class="hgazebo-sound-icon">${opt.icon}</div>
            <div class="hgazebo-sound-meta">
              <h4>${opt.title}</h4>
              <p>${opt.desc}</p>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="hgazebo-ambient-bar">
        <div class="hgazebo-ambient-status" id="hgazebo-ambient-status">
          ${activeAmbient !== 'none'
            ? `🔊 Sedang diputar: ${ambientOptions.find(o => o.id === activeAmbient)?.title || activeAmbient}`
            : '⏸ Tidak ada suara alam yang aktif'}
        </div>

        <div style="display: flex; align-items: center; gap: 0.7rem;">
          <button type="button" class="btn-hgazebo-music-play" id="btn-hgazebo-ambient-toggle" title="Putar / Hentikan Suara Alam">
            ${activeAmbient !== 'none' ? '⏹' : '▶'}
          </button>
          <input type="range" class="hgazebo-vol-slider" id="slider-hgazebo-ambient-vol" min="0" max="100" value="${Math.round(ambientVolume * 100)}" aria-label="Volume Suara Alam">
        </div>
      </div>
    `;

    modalBody.querySelectorAll('.hgazebo-ambient-card').forEach(card => {
      card.addEventListener('click', () => {
        const soundId = card.getAttribute('data-sound-id');
        getAudioContext();
        if (activeAmbient === soundId) stopAmbientSound();
        else startAmbientSound(soundId);
        renderQuietModal();
      });
    });

    modalBody.querySelector('#btn-hgazebo-ambient-toggle')?.addEventListener('click', () => {
      if (activeAmbient !== 'none') stopAmbientSound();
      else startAmbientSound('waterfall');
      renderQuietModal();
    });

    modalBody.querySelector('#slider-hgazebo-ambient-vol')?.addEventListener('input', (e) => {
      ambientVolume = Number(e.target.value) / 100;
      if (activeAmbient !== 'none') {
        startAmbientSound(activeAmbient);
      }
    });
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // ==========================================================================
  // 3. VIEW LIFECYCLE (OPEN / CLOSE)
  // ==========================================================================

  function openHotGazebo(user = null, previewMode = false) {
    isPreviewMode = Boolean(previewMode);

    document.querySelectorAll('.view-section').forEach(v => {
      v.classList.remove('active');
      v.setAttribute('aria-hidden', 'true');
    });

    viewGazebo.classList.add('active');
    viewGazebo.setAttribute('aria-hidden', 'false');

    loadPersistedState();
    updateMusicUI();

    if (onTriggerSparkle) {
      onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 2);
    }
    if (onShowToast) {
      onShowToast(
        isPreviewMode
          ? '👁 [Preview Mode] Memasuki Enchanted Gazebo Royan 🦊✨'
          : '🏛 Memasuki Enchanted Gazebo — The Enchanted Elven Sanctuary 🦊✨'
      );
    }
  }

  function closeHotGazebo({ skipNavigateBack = false } = {}) {
    closeActivityModal();
    stopMusic();
    stopAmbientSound();

    viewGazebo.classList.remove('active');
    viewGazebo.setAttribute('aria-hidden', 'true');

    if (!skipNavigateBack) {
      if (typeof onNavigateBack === 'function') {
        onNavigateBack();
      } else {
        const hotWorld = document.getElementById('view-hot-world');
        if (hotWorld) {
          hotWorld.classList.add('active');
          hotWorld.setAttribute('aria-hidden', 'false');
        }
      }
    }
  }

  // ==========================================================================
  // 4. EVENT LISTENERS
  // ==========================================================================

  if (btnGazeboBack) {
    btnGazeboBack.addEventListener('click', () => closeHotGazebo({ skipNavigateBack: false }));
  }

  function bindCardActivation(cardEl, activityKey) {
    if (!cardEl) return;
    cardEl.addEventListener('click', () => openActivityModal(activityKey));
    cardEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openActivityModal(activityKey);
      }
    });
  }

  bindCardActivation(cardTeaTime, 'tea');
  bindCardActivation(cardLibrary, 'library');
  bindCardActivation(cardJournal, 'journal');
  bindCardActivation(cardQuiet, 'quiet');

  if (tableTeaIndicator) {
    tableTeaIndicator.addEventListener('click', () => openActivityModal('tea'));
  }

  if (btnModalClose) {
    btnModalClose.addEventListener('click', closeActivityModal);
  }
  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) closeActivityModal();
    });
  }

  if (btnMusicPlay) btnMusicPlay.addEventListener('click', toggleMusic);
  if (btnMusicMute) btnMusicMute.addEventListener('click', toggleMusicMute);
  if (sliderMusicVol) {
    sliderMusicVol.addEventListener('input', (e) => {
      setMusicVolume(Number(e.target.value) / 100);
      updateMusicUI();
    });
  }

  if (btnSongsWeShare) {
    btnSongsWeShare.addEventListener('click', () => {
      openSongsWeShareModal({
        activeChar: 'royan',
        onShowToast,
        onTriggerSparkle
      });
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalBackdrop?.classList.contains('open')) {
      closeActivityModal();
    }
  });

  onUniverseStateChange(() => {
    if (viewGazebo.classList.contains('active')) {
      loadPersistedState();
    }
  });

  try {
    const savedVol = localStorage.getItem('olu_hot_gazebo_music_vol');
    if (savedVol !== null) {
      const parsedVol = parseFloat(savedVol);
      if (Number.isFinite(parsedVol)) musicVolume = Math.max(0, Math.min(1, parsedVol));
    }
  } catch (_) { }

  return {
    openHotGazebo,
    closeHotGazebo,
    openActivityModal,
    closeActivityModal,
    startMusic,
    stopMusic,
    startAmbientSound,
    stopAmbientSound,
    refreshGazebo: loadPersistedState
  };
}
