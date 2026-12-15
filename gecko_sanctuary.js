/**
 * ============================================================================
 * ROYAN'S GECKO SANCTUARY — THE ENCHANTED ELVEN SANCTUARY (HOT 🎆)
 * Interactive Pet Home & Playground (Inspired by Syma's Cat Garden)
 * Scoped strictly to Royan's Universe (HOT).
 * ============================================================================
 */

export const ROYAN_CANONICAL_UID = 'swBN9XodDWRuHE5YbYmeoytrcAx2';

/**
 * Placeholder-ready gecko roster.
 * Visuals currently render via stylized fantasy SVG illustration in renderGeckoSvg();
 * replace `placeholderAsset` with a final sprite path when custom artwork is added.
 */
export const ROYAN_GECKOS = [
  {
    id: 'kip',
    name: 'Kip',
    morph: 'Starlight Leopard Gecko',
    colorPrimary: '#fbbf24',
    colorSecondary: '#fde68a',
    spotColor: '#9333ea',
    eyeColor: '#10b981',
    crestStyle: 'leopard',
    personality: 'Hangat, setia & gemar berjemur di bawah cahaya bulan keemasan.',
    favoriteSnack: 'Jangkrik Madu Hutan 🦗',
    restingSpot: 'Moonstone Basking Terrace (Batu Bulan)',
    defaultCoords: { x: 24, y: 66 },
    restCoords: { x: 22, y: 64 },
    placeholderAsset: null,
    lines: {
      meet: 'Kip berkedip ramah dengan bintik bintangnya yang berkilau! ✨',
      feed: 'Kip mengunyah jangkrik madu hutan sambil menggoyangkan ekornya bahagia! 🦗💛',
      play: 'Kip melompat lincah mengejar kunang-kunang keemasan di atas batu bulan! ✨',
      mist: 'Kip memiringkan kepala menikmati embun violet yang sejuk dan lembut 💧',
      rest: 'Kip meringkuk hangat di atas Moonstone Basking Terrace 🪨🌙'
    }
  },
  {
    id: 'lumi',
    name: 'Lumi',
    morph: 'Moonpetal Crestie',
    colorPrimary: '#d8b4fe',
    colorSecondary: '#f3e8ff',
    spotColor: '#f472b6',
    eyeColor: '#38bdf8',
    crestStyle: 'crested',
    personality: 'Pemalu tapi manis, hobi mengintip dari balik jamur bercahaya.',
    favoriteSnack: 'Nektar Kelopak Bulan 🍯',
    restingSpot: 'Glow-Mushroom Alcove (Lubang Jamur)',
    defaultCoords: { x: 46, y: 46 },
    restCoords: { x: 42, y: 44 },
    placeholderAsset: null,
    lines: {
      meet: 'Lumi mengintip malu-malu dengan mahkota daun lavender di kepalanya 🌸',
      feed: 'Lumi menjilat tetesan nektar kelopak bulan dengan ekspresi berbinar! 🍯✨',
      play: 'Lumi bermain petak umpet di balik tudung jamur berpendar! 🍄💫',
      mist: 'Rumbai halus Lumi berkilau lembut terkena kabut embun pagi 💧',
      rest: 'Lumi menyelinap nyaman ke dalam Glow-Mushroom Alcove 🍄💤'
    }
  },
  {
    id: 'mossy',
    name: 'Mossy',
    morph: 'Emerald Fern Day Gecko',
    colorPrimary: '#34d399',
    colorSecondary: '#a7f3d0',
    spotColor: '#fbbf24',
    eyeColor: '#f59e0b',
    crestStyle: 'leaf',
    personality: 'Lincah & penuh rasa ingin tahu, suka berlari kecil di ranting pakis.',
    favoriteSnack: 'Beri Embun Hutan 🫐',
    restingSpot: 'Dewdrop Fern Branch (Ranting Pakis)',
    defaultCoords: { x: 64, y: 38 },
    restCoords: { x: 67, y: 36 },
    placeholderAsset: null,
    lines: {
      meet: 'Mossy melambai ceria dari atas ranting pakis hijau bercahaya! 🌿',
      feed: 'Mossy melahap beri embun hutan dengan semangat membara! 🫐💚',
      play: 'Mossy melakukan lompatan akrobatik dari satu daun ke daun lain! 🌿⚡',
      mist: 'Sisik zamrud Mossy berkilau segar bagai permata taman elven 💎💧',
      rest: 'Mossy bertengger santai di atas Dewdrop Fern Branch 🌿✨'
    }
  },
  {
    id: 'sora',
    name: 'Sora',
    morph: 'Crystal Aurora Gecko',
    colorPrimary: '#93c5fd',
    colorSecondary: '#e0e7ff',
    spotColor: '#c084fc',
    eyeColor: '#a855f7',
    crestStyle: 'crystal',
    personality: 'Tenang dan penuh kedamaian, senang menemani tepi kolam kristal.',
    favoriteSnack: 'Mochi Lumut Bintang 🍡',
    restingSpot: 'Crystal Pond Pebble (Tepi Kolam Kristal)',
    defaultCoords: { x: 76, y: 69 },
    restCoords: { x: 78, y: 68 },
    placeholderAsset: null,
    lines: {
      meet: 'Sora memandangi riak air kolam kristal dengan sorot mata penuh ketenangan 💙',
      feed: 'Sora menikmati mochi lumut bintang perlahan penuh rasa syukur 🍡✨',
      play: 'Sora mengetukkan cakarnya ke air, memantulkan riak cahaya aurora! 🌊✨',
      mist: 'Embun sejuk berpadu dengan aura kristal biru lembut di sekitar Sora 💧💙',
      rest: 'Sora bersantai mendengarkan gemericik air di Crystal Pond Pebble 🪷💤'
    }
  },
  {
    id: 'pip',
    name: 'Pip',
    morph: 'Wisteria Blossom Gecko',
    colorPrimary: '#f9a8d4',
    colorSecondary: '#fdf2f8',
    spotColor: '#c084fc',
    eyeColor: '#d97706',
    crestStyle: 'blossom',
    personality: 'Pemimpi lembut yang paling betah tidur pulas di ayunan daun teratai.',
    favoriteSnack: 'Serbuk Sari Bunga Wisteria 🌸',
    restingSpot: 'Petal Leaf Hammock (Ayunan Daun)',
    defaultCoords: { x: 52, y: 74 },
    restCoords: { x: 52, y: 74 },
    placeholderAsset: null,
    lines: {
      meet: 'Pip menguap mungil seperti kelopak bunga yang baru mekar 🌸💕',
      feed: 'Pip mengunyah serbuk sari manis sambil tersenyum puas! 🌸😋',
      play: 'Pip berayun pelan dan berguling lucu di atas kelopak wisteria! 🎀✨',
      mist: 'Tetesan embun membuat pipi pastel Pip tampak segar dan bahagia 💧🌷',
      rest: 'Pip tertidur pulas melingkar di Petal Leaf Hammock 🍃💤'
    }
  }
];

const INITIAL_MOMENTS = [
  {
    id: 'mom_kip_sun',
    geckoId: 'kip',
    title: 'Berjemur di Batu Bulan',
    caption: 'Kip memejamkan mata menikmati hangatnya sinar bulan keemasan di teras batu.',
    badge: 'Golden Basking',
    date: 'Kenangan Sanctuary'
  },
  {
    id: 'mom_lumi_peek',
    geckoId: 'lumi',
    title: 'Cilukba di Jamur Violet',
    caption: 'Lumi mengintip diam-diam dari balik lubang jamur berpendar saat Royan datang.',
    badge: 'Shy Moment',
    date: 'Kenangan Sanctuary'
  },
  {
    id: 'mom_pip_nap',
    geckoId: 'pip',
    title: 'Tidur Siang di Ayunan Daun',
    caption: 'Pip bergulung seperti kue pastel kecil di ayunan daun teratai yang lembut.',
    badge: 'Cozy Nap',
    date: 'Kenangan Sanctuary'
  }
];

export function renderGeckoSvg(def, moodState = 'idle', size = 84) {
  if (def.placeholderAsset) {
    return `<img src="${def.placeholderAsset}" alt="${def.name}" width="${size}" height="${size}" class="hot-gecko-custom-sprite" />`;
  }

  const p = def.colorPrimary || '#fbbf24';
  const s = def.colorSecondary || '#fde68a';
  const spot = def.spotColor || '#9333ea';
  const eye = def.eyeColor || '#10b981';
  const isSleeping = moodState === 'sleep';
  const isHappy = moodState === 'play' || moodState === 'eat';
  const uid = `${def.id}_${size}`;

  const crestMarkup = def.crestStyle === 'crested'
    ? `<path d="M36 29 Q40 20 45 27 Q50 18 55 27 Q60 20 64 29" fill="none" stroke="${spot}" stroke-width="3.2" stroke-linecap="round" />`
    : def.crestStyle === 'leaf'
      ? `<path d="M47 26 Q50 14 58 21 Q53 27 47 26 Z" fill="#a7f3d0" stroke="${spot}" stroke-width="1.3" />`
      : def.crestStyle === 'crystal'
        ? `<polygon points="46,27 50,16 54,27" fill="#e9d5ff" stroke="#c084fc" stroke-width="1.3" />`
        : def.crestStyle === 'blossom'
          ? `<circle cx="38" cy="28" r="4" fill="#f472b6" /><circle cx="62" cy="28" r="4" fill="#f472b6" />`
          : `<circle cx="50" cy="27" r="2.6" fill="${spot}" opacity="0.85" />`;

  const eyeMarkup = isSleeping
    ? `
      <path d="M36 42 Q40 46 44 42" fill="none" stroke="#1e1b4b" stroke-width="2.2" stroke-linecap="round" />
      <path d="M56 42 Q60 46 64 42" fill="none" stroke="#1e1b4b" stroke-width="2.2" stroke-linecap="round" />
    `
    : `
      <g class="hot-gecko-blink-lid">
        <circle cx="40" cy="41" r="5.3" fill="#1e1b4b" />
        <circle cx="40" cy="41" r="4.1" fill="${eye}" />
        <circle cx="38.5" cy="39.5" r="1.7" fill="#ffffff" />
        <circle cx="60" cy="41" r="5.3" fill="#1e1b4b" />
        <circle cx="60" cy="41" r="4.1" fill="${eye}" />
        <circle cx="58.5" cy="39.5" r="1.7" fill="#ffffff" />
      </g>
    `;

  const mouthMarkup = isHappy
    ? `<path d="M44 50 Q50 56 56 50" fill="none" stroke="#1e1b4b" stroke-width="2" stroke-linecap="round" />`
    : `<path d="M46 50 Q50 53 54 50" fill="none" stroke="#1e1b4b" stroke-width="1.7" stroke-linecap="round" />`;

  return `
    <svg viewBox="0 0 110 100" width="${size}" height="${size}" aria-hidden="true">
      <defs>
        <radialGradient id="geckoGlow_${uid}" cx="50%" cy="55%" r="48%">
          <stop offset="0%" stop-color="${s}" stop-opacity="0.42" />
          <stop offset="100%" stop-color="${p}" stop-opacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="52" cy="87" rx="30" ry="6.5" fill="rgba(6, 3, 16, 0.45)" />
      <circle cx="52" cy="56" r="42" fill="url(#geckoGlow_${uid})" />
      <g class="hot-gecko-tail-group">
        <path d="M67 72 C84 74 97 65 93 50 C90 41 81 44 82 52 C83 59 77 65 65 66"
          fill="${p}" stroke="${spot}" stroke-width="2" stroke-linecap="round" />
        <circle cx="88" cy="54" r="2.6" fill="${s}" />
        <circle cx="80" cy="64" r="2.2" fill="${spot}" opacity="0.7" />
      </g>
      <!-- Little Elven Gecko Feet -->
      <ellipse cx="35" cy="80" rx="6.5" ry="4" fill="${p}" stroke="${spot}" stroke-width="1.4" />
      <ellipse cx="66" cy="80" rx="6.5" ry="4" fill="${p}" stroke="${spot}" stroke-width="1.4" />
      <ellipse cx="38" cy="64" rx="5.5" ry="3.5" fill="${s}" stroke="${spot}" stroke-width="1.3" />
      <ellipse cx="64" cy="64" rx="5.5" ry="3.5" fill="${s}" stroke="${spot}" stroke-width="1.3" />
      <!-- Plump Chibi Gecko Body -->
      <ellipse cx="50" cy="68" rx="18" ry="15" fill="${p}" stroke="${spot}" stroke-width="2" />
      <ellipse cx="50" cy="70" rx="11" ry="9" fill="${s}" opacity="0.72" />
      <circle cx="44" cy="64" r="2.4" fill="${spot}" opacity="0.6" />
      <circle cx="56" cy="66" r="2.1" fill="${spot}" opacity="0.6" />
      <circle cx="50" cy="58" r="1.8" fill="${s}" />
      <!-- Rounded Fantasy Gecko Head -->
      <ellipse cx="50" cy="42" rx="20" ry="16" fill="${p}" stroke="${spot}" stroke-width="2" />
      ${crestMarkup}
      ${eyeMarkup}
      <ellipse cx="35" cy="48" rx="3.8" ry="2.2" fill="#f472b6" opacity="0.45" />
      <ellipse cx="65" cy="48" rx="3.8" ry="2.2" fill="#f472b6" opacity="0.45" />
      ${mouthMarkup}
    </svg>
  `;
}

export function initGeckoSanctuary({ onShowToast, onTriggerSparkle, onSyncKipMood } = {}) {
  let isPreviewMode = false;
  let activeTab = 'habitat';
  let selectedGeckoId = 'kip';
  let detailOpen = false;
  let idleWanderTimer = null;
  let audioCtx = null;

  function getStorageKey() {
    return isPreviewMode
      ? 'olu_hot_gecko_sanctuary_preview_temp'
      : `olu_hot_gecko_sanctuary_${ROYAN_CANONICAL_UID}`;
  }

  function createDefaultState() {
    const geckos = {};
    ROYAN_GECKOS.forEach((g) => {
      geckos[g.id] = {
        hunger: 88,
        happiness: 90,
        energy: 86,
        state: 'idle', // idle | walk | hide | sleep | play | eat
        x: g.defaultCoords.x,
        y: g.defaultCoords.y,
        careCount: 0
      };
    });
    return {
      geckos,
      moments: [...INITIAL_MOMENTS],
      totalInteractions: 0,
      version: 1
    };
  }

  let state = createDefaultState();

  function loadState() {
    const def = createDefaultState();
    try {
      const raw = localStorage.getItem(getStorageKey());
      if (!raw) {
        state = def;
        return;
      }
      const parsed = JSON.parse(raw);
      ROYAN_GECKOS.forEach((g) => {
        if (parsed.geckos && parsed.geckos[g.id]) {
          def.geckos[g.id] = { ...def.geckos[g.id], ...parsed.geckos[g.id] };
        }
      });
      if (Array.isArray(parsed.moments) && parsed.moments.length > 0) {
        def.moments = parsed.moments;
      }
      def.totalInteractions = Number(parsed.totalInteractions || 0);
      state = def;
    } catch (_) {
      state = def;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(getStorageKey(), JSON.stringify(state));
    } catch (_) {}
  }

  function playChime(freq = 523.25, duration = 0.25, type = 'sine') {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (_) {}
  }

  function getGeckoDef(id) {
    return ROYAN_GECKOS.find(g => g.id === id) || ROYAN_GECKOS[0];
  }

  function spawnFxPill(xPct, yPct, text) {
    const layer = document.getElementById('hot-gecko-fx-layer');
    if (!layer) return;
    const pill = document.createElement('div');
    pill.className = 'hot-gecko-fx-pill';
    pill.style.left = `${xPct}%`;
    pill.style.top = `${yPct}%`;
    pill.textContent = text;
    layer.appendChild(pill);
    setTimeout(() => {
      try { layer.removeChild(pill); } catch (_) {}
    }, 1300);
  }

  function setSpeech(text) {
    const speech = document.getElementById('hot-gecko-stage-speech');
    if (speech) speech.textContent = text;
  }

  function renderHeaderBadge() {
    const badge = document.getElementById('hot-gecko-header-badge');
    const def = getGeckoDef(selectedGeckoId);
    if (badge) {
      badge.textContent = `🦎 ${def.name} • ${state.totalInteractions} Momen Interaksi`;
    }
  }

  function renderHabitatStage() {
    const stageLayer = document.getElementById('hot-gecko-residents-stage');
    if (!stageLayer) return;
    stageLayer.innerHTML = '';

    ROYAN_GECKOS.forEach((def) => {
      const gState = state.geckos[def.id];
      const isSelected = def.id === selectedGeckoId;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `hot-gecko-actor state-${gState.state} ${isSelected ? 'is-selected' : ''}`;
      btn.id = `hot-gecko-actor-${def.id}`;
      btn.setAttribute('aria-label', `Temui ${def.name} (${def.morph})`);
      btn.style.left = `${gState.x}%`;
      btn.style.top = `${gState.y}%`;

      const stateIcon = gState.state === 'sleep'
        ? '💤'
        : gState.state === 'hide'
          ? '🍄'
          : gState.state === 'play'
            ? '✨'
            : gState.state === 'eat'
              ? '🦗'
              : '🌿';

      btn.innerHTML = `
        <div class="hot-gecko-svg-wrap">
          ${gState.state === 'sleep' ? '<span class="hot-gecko-zzz">Zzz</span>' : ''}
          ${renderGeckoSvg(def, gState.state, 78)}
        </div>
        <span class="hot-gecko-name-tag">
          <span>${stateIcon}</span>
          <span>${def.name}</span>
        </span>
      `;

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        selectGecko(def.id, true);
      });

      stageLayer.appendChild(btn);
    });
  }

  function renderDetailCard() {
    const card = document.getElementById('hot-gecko-detail-card');
    if (!card) return;
    card.classList.toggle('open', detailOpen);
    if (!detailOpen) return;

    const def = getGeckoDef(selectedGeckoId);
    const gState = state.geckos[def.id];

    const avatarBox = document.getElementById('hot-gecko-detail-avatar');
    const nameEl = document.getElementById('hot-gecko-detail-name');
    const morphEl = document.getElementById('hot-gecko-detail-morph');
    const descEl = document.getElementById('hot-gecko-detail-desc');
    const hungerVal = document.getElementById('hot-gecko-detail-hunger-val');
    const hungerFill = document.getElementById('hot-gecko-detail-hunger-fill');
    const happyVal = document.getElementById('hot-gecko-detail-happy-val');
    const happyFill = document.getElementById('hot-gecko-detail-happy-fill');
    const metaEl = document.getElementById('hot-gecko-detail-meta');

    if (avatarBox) avatarBox.innerHTML = renderGeckoSvg(def, gState.state, 46);
    if (nameEl) nameEl.textContent = def.name;
    if (morphEl) morphEl.textContent = def.morph;
    if (descEl) descEl.textContent = def.personality;
    if (hungerVal) hungerVal.textContent = `${gState.hunger}%`;
    if (hungerFill) hungerFill.style.width = `${gState.hunger}%`;
    if (happyVal) happyVal.textContent = `${gState.happiness}%`;
    if (happyFill) happyFill.style.width = `${gState.happiness}%`;
    if (metaEl) {
      metaEl.innerHTML = `
        <span>🍽️ Favorit: ${def.favoriteSnack}</span>
        <span>🏡 Spot Istirahat: ${def.restingSpot}</span>
      `;
    }
  }

  function renderDockSelectors() {
    const strip = document.getElementById('hot-gecko-selector-strip');
    if (!strip) return;
    strip.innerHTML = '';

    ROYAN_GECKOS.forEach((def) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `hot-gecko-chip-btn ${def.id === selectedGeckoId ? 'active' : ''}`;
      btn.id = `btn-select-gecko-${def.id}`;
      btn.innerHTML = `<span class="hot-gecko-dot-swatch" style="background:${def.colorPrimary};"></span><span>${def.name}</span>`;
      btn.addEventListener('click', () => selectGecko(def.id, true));
      strip.appendChild(btn);
    });
  }

  function renderRestingCorner() {
    const grid = document.getElementById('hot-gecko-resting-grid');
    if (!grid) return;
    grid.innerHTML = '';

    ROYAN_GECKOS.forEach((def) => {
      const gState = state.geckos[def.id];
      const statusLabel = gState.state === 'sleep'
        ? '💤 Tertidur lelap penuh ketenangan'
        : gState.state === 'hide'
          ? '🍄 Bersembunyi nyaman di balik spot teduhnya'
          : gState.state === 'idle'
            ? '🌿 Berjemur & bersantai tenang'
            : '✨ Sedang aktif bermain di taman';

      const card = document.createElement('div');
      card.className = 'hot-gecko-rest-card';
      card.innerHTML = `
        <div class="hot-gecko-rest-card-head">
          <div>${renderGeckoSvg(def, gState.state, 56)}</div>
          <div>
            <h4 class="hot-gecko-detail-name">${def.name}</h4>
            <div class="hot-gecko-rest-spot">${def.restingSpot}</div>
          </div>
        </div>
        <div class="hot-gecko-rest-status">${statusLabel}</div>
        <div class="hot-gecko-rest-btns">
          <button type="button" class="hot-gecko-mini-state-btn ${gState.state === 'sleep' ? 'active' : ''}" data-gecko="${def.id}" data-rest="sleep">💤 Tidur</button>
          <button type="button" class="hot-gecko-mini-state-btn ${gState.state === 'hide' ? 'active' : ''}" data-gecko="${def.id}" data-rest="hide">🍄 Sembunyi</button>
          <button type="button" class="hot-gecko-mini-state-btn ${gState.state === 'idle' ? 'active' : ''}" data-gecko="${def.id}" data-rest="idle">🌿 Santai</button>
        </div>
      `;

      card.querySelectorAll('.hot-gecko-mini-state-btn').forEach((b) => {
        b.addEventListener('click', () => {
          setGeckoRestState(b.getAttribute('data-gecko'), b.getAttribute('data-rest'));
        });
      });

      grid.appendChild(card);
    });
  }

  function renderMomentsGrid() {
    const grid = document.getElementById('hot-gecko-moments-grid');
    if (!grid) return;
    grid.innerHTML = '';

    state.moments.slice().reverse().forEach((mom) => {
      const def = getGeckoDef(mom.geckoId);
      const card = document.createElement('article');
      card.className = 'hot-gecko-moment-card';
      card.setAttribute('tabindex', '0');
      card.innerHTML = `
        <div class="hot-gecko-moment-frame">
          <span class="hot-gecko-moment-badge">${mom.badge || '✨ Moment'}</span>
          ${renderGeckoSvg(def, mom.geckoId === 'pip' ? 'sleep' : 'play', 86)}
        </div>
        <div class="hot-gecko-moment-info">
          <h4 class="hot-gecko-moment-title">${mom.title}</h4>
          <p class="hot-gecko-moment-caption">${mom.caption}</p>
          <span class="hot-gecko-moment-date">🦎 ${def.name} • ${mom.date}</span>
        </div>
      `;
      card.addEventListener('click', () => openMomentLightbox(mom));
      grid.appendChild(card);
    });
  }

  function openMomentLightbox(mom) {
    const lb = document.getElementById('hot-gecko-moment-lightbox');
    const preview = document.getElementById('hot-gecko-lightbox-art');
    const title = document.getElementById('hot-gecko-lightbox-title');
    const caption = document.getElementById('hot-gecko-lightbox-caption');
    const date = document.getElementById('hot-gecko-lightbox-date');
    const def = getGeckoDef(mom.geckoId);
    if (preview) preview.innerHTML = renderGeckoSvg(def, 'play', 120);
    if (title) title.textContent = mom.title;
    if (caption) caption.textContent = mom.caption;
    if (date) date.textContent = `🦎 ${def.name} (${def.morph}) • ${mom.date}`;
    if (lb) lb.classList.add('open');
  }

  function renderAll() {
    renderHeaderBadge();
    renderHabitatStage();
    renderDetailCard();
    renderDockSelectors();
    if (activeTab === 'resting') renderRestingCorner();
    if (activeTab === 'moments') renderMomentsGrid();
  }

  function selectGecko(geckoId, openDetail = true) {
    selectedGeckoId = geckoId;
    detailOpen = openDetail;
    const def = getGeckoDef(geckoId);
    playChime(587.33, 0.2, 'sine');
    setSpeech(def.lines.meet);
    renderAll();
  }

  function syncSidebarIfKip(moodText) {
    if (typeof onSyncKipMood === 'function') {
      onSyncKipMood(moodText);
    }
  }

  function addMoment(geckoId, title, caption, badge) {
    const dateStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    state.moments.push({
      id: `mom_${Date.now()}`,
      geckoId,
      title,
      caption,
      badge,
      date: isPreviewMode ? `${dateStr} (Preview)` : dateStr
    });
    if (state.moments.length > 12) {
      state.moments.shift();
    }
  }

  function triggerFeed() {
    const def = getGeckoDef(selectedGeckoId);
    const gState = state.geckos[def.id];
    gState.state = 'eat';
    gState.hunger = Math.min(100, gState.hunger + 16);
    gState.happiness = Math.min(100, gState.happiness + 8);
    gState.careCount += 1;
    state.totalInteractions += 1;

    playChime(440, 0.16, 'sine');
    setTimeout(() => playChime(587.33, 0.22, 'triangle'), 110);
    setSpeech(def.lines.feed);
    spawnFxPill(gState.x, Math.max(18, gState.y - 12), `🦗 +Kenyang (${def.name})`);

    if (def.id === 'kip') syncSidebarIfKip('Happy & Full 🦗');
    if (gState.careCount % 3 === 1) {
      addMoment(def.id, `Feeding Time ${def.name}`, def.lines.feed, '🦗 Camilan');
    }

    saveState();
    renderAll();
    if (onShowToast) {
      onShowToast(isPreviewMode ? `🦗 [Preview] ${def.lines.feed}` : `🦗 ${def.lines.feed}`);
    }

    setTimeout(() => {
      if (state.geckos[def.id].state === 'eat') {
        state.geckos[def.id].state = 'idle';
        renderHabitatStage();
      }
    }, 1500);
  }

  function triggerPlay() {
    const def = getGeckoDef(selectedGeckoId);
    const gState = state.geckos[def.id];
    gState.state = 'play';
    gState.happiness = Math.min(100, gState.happiness + 14);
    gState.energy = Math.max(25, gState.energy - 8);
    // Cute playful hop to a nearby garden coordinate
    gState.x = Math.min(82, Math.max(18, def.defaultCoords.x + (Math.random() * 14 - 7)));
    gState.y = Math.min(78, Math.max(34, def.defaultCoords.y + (Math.random() * 10 - 5)));
    gState.careCount += 1;
    state.totalInteractions += 1;

    playChime(659.25, 0.14, 'triangle');
    setTimeout(() => playChime(880, 0.2, 'sine'), 100);
    setSpeech(def.lines.play);
    spawnFxPill(gState.x, Math.max(18, gState.y - 12), `✨ Ceria +14 (${def.name})`);

    if (def.id === 'kip') syncSidebarIfKip('Playful & Glowing ✨');
    if (onTriggerSparkle) onTriggerSparkle(window.innerWidth / 2, window.innerHeight * 0.45);
    if (gState.careCount % 3 === 2) {
      addMoment(def.id, `Momen Bermain ${def.name}`, def.lines.play, '✨ Play Time');
    }

    saveState();
    renderAll();
    if (onShowToast) {
      onShowToast(isPreviewMode ? `✨ [Preview] ${def.lines.play}` : `✨ ${def.lines.play}`);
    }

    setTimeout(() => {
      if (state.geckos[def.id].state === 'play') {
        state.geckos[def.id].state = 'idle';
        renderHabitatStage();
      }
    }, 1600);
  }

  function triggerMist() {
    const def = getGeckoDef(selectedGeckoId);
    const gState = state.geckos[def.id];
    gState.happiness = Math.min(100, gState.happiness + 10);
    gState.energy = Math.min(100, gState.energy + 6);
    state.totalInteractions += 1;

    playChime(783.99, 0.24, 'sine');
    setSpeech(def.lines.mist);
    spawnFxPill(gState.x, Math.max(18, gState.y - 12), `💧 Segar & Nyaman`);

    if (def.id === 'kip') syncSidebarIfKip('Fresh & Peaceful 💧');
    saveState();
    renderAll();
    if (onShowToast) {
      onShowToast(isPreviewMode ? `💧 [Preview] ${def.lines.mist}` : `💧 ${def.lines.mist}`);
    }
  }

  function setGeckoRestState(geckoId, restState) {
    const def = getGeckoDef(geckoId);
    const gState = state.geckos[def.id];
    gState.state = restState;
    gState.x = restState === 'idle' ? def.defaultCoords.x : def.restCoords.x;
    gState.y = restState === 'idle' ? def.defaultCoords.y : def.restCoords.y;
    if (restState === 'sleep') gState.energy = Math.min(100, gState.energy + 20);
    state.totalInteractions += 1;

    playChime(392.00, 0.25, 'sine');
    setSpeech(restState === 'idle' ? def.lines.meet : def.lines.rest);
    spawnFxPill(gState.x, Math.max(18, gState.y - 12), restState === 'sleep' ? '💤 Tidur Nyaman' : restState === 'hide' ? '🍄 Sembunyi' : '🌿 Santai');

    if (def.id === 'kip') {
      syncSidebarIfKip(restState === 'sleep' ? 'Cozy Nap 💤' : 'Happy & Basking 🌿');
    }

    saveState();
    renderAll();
  }

  function captureSnapshotMoment() {
    const def = getGeckoDef(selectedGeckoId);
    const gState = state.geckos[def.id];
    const badge = gState.state === 'sleep' ? '💤 Sleepy' : gState.state === 'hide' ? '🍄 Shy Peek' : '📸 Sanctuary';
    addMoment(
      def.id,
      `Potret ${def.name} di Taman`,
      `Royan mengabadikan ${def.name} (${def.morph}) saat berada di ${def.restingSpot}.`,
      badge
    );
    state.totalInteractions += 1;
    saveState();
    playChime(659.25, 0.25, 'sine');
    renderAll();
    if (onShowToast) onShowToast(`📸 Momen manis ${def.name} tersimpan di Gecko Moments!`);
  }

  function switchTab(tab) {
    activeTab = tab;
    ['habitat', 'resting', 'moments'].forEach((t) => {
      document.getElementById(`btn-gecko-tab-${t}`)?.classList.toggle('active', t === tab);
      document.getElementById(`hot-gecko-panel-${t}`)?.classList.toggle('active', t === tab);
    });
    renderAll();
  }

  function startAmbientWander() {
    stopAmbientWander();
    idleWanderTimer = setInterval(() => {
      const overlay = document.getElementById('hot-gecko-sanctuary-overlay');
      if (!overlay || !overlay.classList.contains('active')) return;
      const idleCandidates = ROYAN_GECKOS.filter(g => state.geckos[g.id].state === 'idle' || state.geckos[g.id].state === 'walk');
      if (idleCandidates.length === 0) return;
      const chosen = idleCandidates[Math.floor(Math.random() * idleCandidates.length)];
      const gs = state.geckos[chosen.id];
      const shouldWalk = Math.random() > 0.45;
      gs.state = shouldWalk ? 'walk' : 'idle';
      gs.x = Math.min(82, Math.max(18, chosen.defaultCoords.x + (Math.random() * 10 - 5)));
      gs.y = Math.min(76, Math.max(36, chosen.defaultCoords.y + (Math.random() * 8 - 4)));
      renderHabitatStage();
    }, 3600);
  }

  function stopAmbientWander() {
    if (idleWanderTimer) {
      clearInterval(idleWanderTimer);
      idleWanderTimer = null;
    }
  }

  function openGeckoSanctuary(previewFlag = false) {
    isPreviewMode = Boolean(previewFlag);
    loadState();
    const overlay = document.getElementById('hot-gecko-sanctuary-overlay');
    if (overlay) {
      overlay.classList.add('active');
      overlay.setAttribute('aria-hidden', 'false');
    }
    detailOpen = false;
    switchTab('habitat');
    setSpeech('Selamat datang di Gecko Sanctuary Royan — klik gecko untuk menyapa atau berinteraksi 🦎✨');
    playChime(523.25, 0.25, 'sine');
    startAmbientWander();
    if (onShowToast) {
      onShowToast(isPreviewMode
        ? '🦎 Memasuki Gecko Sanctuary Royan (Preview Mode — aman terisolasi)'
        : '🦎 Memasuki Gecko Sanctuary — Taman Peliharaan Royan ✨');
    }
  }

  function closeGeckoSanctuary() {
    stopAmbientWander();
    const overlay = document.getElementById('hot-gecko-sanctuary-overlay');
    if (overlay) {
      overlay.classList.remove('active');
      overlay.setAttribute('aria-hidden', 'true');
    }
    const lb = document.getElementById('hot-gecko-moment-lightbox');
    if (lb) lb.classList.remove('open');
  }

  function bindEvents() {
    document.getElementById('btn-close-gecko-sanctuary')?.addEventListener('click', closeGeckoSanctuary);
    ['habitat', 'resting', 'moments'].forEach((t) => {
      document.getElementById(`btn-gecko-tab-${t}`)?.addEventListener('click', () => switchTab(t));
    });
    document.getElementById('btn-gecko-detail-close')?.addEventListener('click', () => {
      detailOpen = false;
      renderDetailCard();
    });
    document.getElementById('btn-gecko-feed')?.addEventListener('click', triggerFeed);
    document.getElementById('btn-gecko-play')?.addEventListener('click', triggerPlay);
    document.getElementById('btn-gecko-mist')?.addEventListener('click', triggerMist);
    document.getElementById('btn-gecko-rest')?.addEventListener('click', () => {
      setGeckoRestState(selectedGeckoId, state.geckos[selectedGeckoId].state === 'sleep' ? 'idle' : 'sleep');
    });
    document.getElementById('btn-gecko-capture-moment')?.addEventListener('click', captureSnapshotMoment);
    document.getElementById('btn-gecko-capture-tab')?.addEventListener('click', captureSnapshotMoment);
    document.getElementById('btn-gecko-lightbox-close')?.addEventListener('click', () => {
      document.getElementById('hot-gecko-moment-lightbox')?.classList.remove('open');
    });
  }

  bindEvents();

  return {
    openGeckoSanctuary,
    closeGeckoSanctuary,
    selectGecko,
    triggerFeed,
    triggerPlay,
    triggerMist,
    setGeckoRestState,
    captureSnapshotMoment,
    switchTab,
    getState: () => state
  };
}
