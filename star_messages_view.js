// star_messages_view.js
// STAR MESSAGES — Messages Across the Universe (Teleskop Feature)
// Shared across all 3 Universes: KIDULT, TO YOU, and SHADOW

import {
  auth,
  CANONICAL_CHARACTERS,
  identifyUserCharacter,
  normalizeUniverseId,
  getUniverseViewId,
  resolveVerifiedUniverseContext,
  dbSendStarMessage,
  dbFetchStarMessages,
  dbSubscribeStarMessages,
  dbMarkStarMessageRead,
  dbToggleStarMessageFavorite,
  STAR_CATEGORIES,
  STAR_TYPES
} from './firebase.js';

export function initStarMessagesView({
  onShowToast,
  onTriggerSparkle,
  onNavigateBack
} = {}) {
  const viewStarMessages = document.getElementById('view-star-messages');
  const skyCanvas = document.getElementById('star-sky-canvas');
  const starSkyViewport = document.getElementById('star-sky-viewport');
  const starSkyNodesContainer = document.getElementById('star-sky-nodes');
  const starEmptyPrompt = document.getElementById('star-empty-sky-prompt');

  // HUD Elements
  const observatoryUnivTag = document.getElementById('observatory-univ-tag');
  const btnStarReturnUniv = document.getElementById('btn-star-return-univ');
  const tabBtns = document.querySelectorAll('.star-tab-btn');
  const tabInboxUnread = document.getElementById('tab-inbox-unread');

  // Panels
  const panelExplore = document.getElementById('star-panel-explore');
  const panelInbox = document.getElementById('star-panel-inbox');
  const panelCompose = document.getElementById('star-panel-compose');
  const panelFavorites = document.getElementById('star-panel-favorites');

  // Composer Form Elements
  const composerBox = document.getElementById('star-composer-box');
  const recipientCardsContainer = document.getElementById('star-recipient-cards');
  const categoryPillsContainer = document.getElementById('star-category-pills');
  const typePillsContainer = document.getElementById('star-type-pills');
  const starMsgTextarea = document.getElementById('star-msg-text');
  const starCharCount = document.getElementById('star-char-count');
  const btnCancelCompose = document.getElementById('btn-cancel-compose');
  const btnSubmitStarMsg = document.getElementById('btn-submit-star-msg');
  const btnComposeFirst = document.getElementById('btn-compose-first-star');

  // Letter Modal Elements
  const letterModal = document.getElementById('star-letter-modal');
  const letterAvatar = document.getElementById('star-letter-avatar');
  const letterSenderName = document.getElementById('star-letter-sender-name');
  const letterUnivTag = document.getElementById('star-letter-univ-tag');
  const letterTime = document.getElementById('star-letter-time');
  const letterCategory = document.getElementById('star-letter-category');
  const letterBody = document.getElementById('star-letter-body');
  const btnFavToggle = document.getElementById('btn-star-fav-toggle');
  const favIcon = document.getElementById('star-fav-icon');
  const favText = document.getElementById('star-fav-text');
  const btnLetterReply = document.getElementById('btn-star-reply');
  const btnCloseLetter = document.getElementById('btn-close-star-letter');

  // State (NEVER default silently to KIDULT / Nyanya)
  let activeOriginUniverse = null;
  let activeUserCharKey = null;
  let activeAuthUser = auth?.currentUser || null;
  let currentTab = 'explore'; // 'explore' | 'inbox' | 'compose' | 'favorites'

  let allStarMessages = [];
  let unsubscribeRealtime = null;

  // Composer State
  let selectedRecipientChar = 'lala';
  let selectedCategory = 'warmth';
  let selectedStarType = 'gold';

  // Modal State
  let activeModalStar = null;

  function normalizeStarCharKey(charKey) {
    const raw = String(charKey || '').toLowerCase().trim();
    if (raw === 'ash') return 'ruben';
    if (raw === 'syma' || raw === 'pinwheel') return 'abil';
    if (raw === 'hot') return 'royan';
    if (raw === 'kidult') return 'nyanya';
    if (raw === 'toyou' || raw === 'to_you') return 'lala';
    if (raw === 'shadow') return 'lele';
    if (raw === 'yawn') return 'akhira';
    if (raw === 'usagain' || raw === 'us_again') return 'ela';
    return raw;
  }

  function isStarRecipientForUser(msg) {
    if (!msg) return false;
    if (activeAuthUser?.uid && msg.recipientUid === activeAuthUser.uid) return true;
    const msgRec = normalizeStarCharKey(msg.recipientCharacter);
    const activeChar = normalizeStarCharKey(activeUserCharKey);
    return Boolean(msgRec && activeChar && msgRec === activeChar);
  }

  function isStarFavoritedByUser(msg) {
    if (!msg || !msg.favorites) return false;
    const activeChar = normalizeStarCharKey(activeUserCharKey);
    const userUid = activeAuthUser?.uid;
    return Boolean(
      msg.favorites[activeChar] ||
      msg.favorites[activeUserCharKey] ||
      (activeChar === 'ruben' && msg.favorites.ash) ||
      (activeChar === 'abil' && msg.favorites.syma) ||
      (userUid && msg.favorites[userUid])
    );
  }

  function persistStarMessagesCache() {
    const userUid = activeAuthUser?.uid || CANONICAL_CHARACTERS[activeUserCharKey]?.uid || 'demo';
    try {
      localStorage.setItem(`olu_star_messages_${userUid}`, JSON.stringify((allStarMessages || []).slice(0, 100)));
    } catch (_) {}
  }

  // ==========================================================================
  // 1. UNIVERSE THEME & VIEW NAVIGATION
  // ==========================================================================

  function getOriginClass(univ) {
    const norm = normalizeUniverseId(univ);
    if (norm === 'to_you') return 'theme-toyou';
    if (norm === 'shadow') return 'theme-shadow';
    if (norm === 'pinwheel') return 'theme-pinwheel';
    if (norm === 'yawn') return 'theme-yawn';
    if (norm === 'us_again') return 'theme-usagain';
    if (norm === 'ash') return 'theme-ash';
    if (norm === 'hot') return 'theme-hot';
    if (norm === 'kidult') return 'theme-kidult';
    return '';
  }

  function getUniverseTitle(univ) {
    const norm = normalizeUniverseId(univ);
    if (norm === 'to_you') return "TO YOU · LALA'S UNIVERSE";
    if (norm === 'shadow') return "SHADOW · LELE'S UNIVERSE";
    if (norm === 'pinwheel') return "PINWHEEL · SYMA'S UNIVERSE 🎐";
    if (norm === 'yawn') return "YAWN · AKHIRA'S UNIVERSE ⚡";
    if (norm === 'us_again') return "US AGAIN · ELA'S UNIVERSE 🪷";
    if (norm === 'ash') return "ASH · RUBEN'S UNIVERSE 🐉";
    if (norm === 'hot') return "HOT · ROYAN'S UNIVERSE 🎆";
    if (norm === 'kidult') return "KIDULT · NYANYA'S UNIVERSE";
    return 'OUR LITTLE UNIVERSE';
  }

  function openStarMessages(originUniverse = null, fromCharKey = null) {
    activeAuthUser = auth?.currentUser || activeAuthUser;
    const verifiedCtx = activeAuthUser ? resolveVerifiedUniverseContext(activeAuthUser) : null;
    const normalizedOrigin = normalizeUniverseId(originUniverse);
    const normalizedFrom = fromCharKey ? normalizeStarCharKey(fromCharKey) : null;

    if (verifiedCtx) {
      activeUserCharKey = verifiedCtx.charKey;
    } else if (normalizedFrom && CANONICAL_CHARACTERS[normalizedFrom]) {
      activeUserCharKey = normalizedFrom;
    } else {
      const originChar = normalizeStarCharKey(originUniverse);
      if (CANONICAL_CHARACTERS[originChar]) {
        activeUserCharKey = originChar;
      }
    }

    activeOriginUniverse = normalizedOrigin || verifiedCtx?.universeId || (activeUserCharKey ? normalizeUniverseId(activeUserCharKey) : null);
    if (!activeOriginUniverse) {
      if (onShowToast) {
        onShowToast('⚠️ Identitas universe belum terverifikasi. Silakan login kembali.');
      }
      return;
    }

    if (!viewStarMessages) return;

    // Hide any active world/shell views to prevent collision
    [
      'view-selection', 'view-login', 'view-private-universe',
      'view-kidult-world', 'view-toyou-world', 'view-shadow-world',
      'view-pinwheel-world', 'view-yawn-world', 'view-ash-world',
      'view-dragon-den', 'view-usagain-world', 'view-hot-world'
    ].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.classList.remove('active');
        el.setAttribute('aria-hidden', 'true');
      }
    });

    // Apply theme
    viewStarMessages.classList.remove(
      'theme-kidult', 'theme-toyou', 'theme-to_you', 'theme-shadow',
      'theme-pinwheel', 'theme-yawn', 'theme-usagain', 'theme-us_again',
      'theme-ash', 'theme-ruben', 'theme-hot', 'theme-royan'
    );
    const originThemeClass = getOriginClass(activeOriginUniverse);
    if (originThemeClass) viewStarMessages.classList.add(originThemeClass);
    viewStarMessages.classList.add('active');
    viewStarMessages.setAttribute('aria-hidden', 'false');

    if (observatoryUnivTag) {
      observatoryUnivTag.textContent = getUniverseTitle(activeOriginUniverse);
    }

    // Initialize composer recipients based on active character
    renderRecipientCards();
    renderCategoryPills();
    renderStarTypePills();

    // Default to Explore Stars view
    switchTab('explore');

    // Start Celestial Canvas Animation
    startSkyCanvas();

    // Fetch and subscribe to messages
    syncStarData();

    if (onTriggerSparkle) {
      onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 3);
    }

    if (onShowToast) {
      const charName = CANONICAL_CHARACTERS[activeUserCharKey]?.name || 'Sahabat';
      onShowToast(`🔭 Membuka Lensa Teleskop Bintang: Selamat datang di Star Messages, ${charName}! ✨`);
    }
  }

  function closeStarMessages() {
    if (unsubscribeRealtime) {
      unsubscribeRealtime();
      unsubscribeRealtime = null;
    }
    closeLetterModal();
    stopSkyCanvas();

    if (viewStarMessages) {
      viewStarMessages.classList.remove('active');
      viewStarMessages.setAttribute('aria-hidden', 'true');
    }

    if (typeof onNavigateBack === 'function') {
      const verifiedCtx = (activeAuthUser || auth?.currentUser)
        ? resolveVerifiedUniverseContext(activeAuthUser || auth?.currentUser)
        : null;
      onNavigateBack(activeOriginUniverse || verifiedCtx?.universeId || null);
    } else {
      const verifiedCtx = (activeAuthUser || auth?.currentUser)
        ? resolveVerifiedUniverseContext(activeAuthUser || auth?.currentUser)
        : null;
      const prevId = getUniverseViewId(activeOriginUniverse)
        || verifiedCtx?.viewId
        || 'view-private-universe';
      const el = document.getElementById(prevId) || document.getElementById('view-selection');
      if (el) {
        el.classList.add('active');
        el.setAttribute('aria-hidden', 'false');
      }
    }
  }

  function syncStarMessagesActiveCharacter(charKey, authUser) {
    activeAuthUser = authUser || auth?.currentUser || null;
    const verifiedCtx = activeAuthUser ? resolveVerifiedUniverseContext(activeAuthUser) : null;
    const normalized = verifiedCtx?.charKey || (charKey ? normalizeStarCharKey(charKey) : null);
    activeUserCharKey = normalized || null;
    if (!activeAuthUser) {
      activeOriginUniverse = null;
      if (unsubscribeRealtime) {
        try { unsubscribeRealtime(); } catch (_) {}
        unsubscribeRealtime = null;
      }
      allStarMessages = [];
    } else if (verifiedCtx?.universeId) {
      activeOriginUniverse = verifiedCtx.universeId;
    }
    renderRecipientCards();
    syncStarData();
  }

  // ==========================================================================
  // 2. TAB CONTROLLER & PANELS
  // ==========================================================================

  function switchTab(tabId) {
    currentTab = tabId;

    tabBtns.forEach(btn => {
      const matches = btn.getAttribute('data-tab') === tabId;
      btn.classList.toggle('active', matches);
    });

    if (panelExplore) panelExplore.style.display = tabId === 'explore' ? 'block' : 'none';
    if (panelInbox) panelInbox.style.display = tabId === 'inbox' ? 'flex' : 'none';
    if (panelCompose) panelCompose.style.display = tabId === 'compose' ? 'flex' : 'none';
    if (panelFavorites) panelFavorites.style.display = tabId === 'favorites' ? 'flex' : 'none';

    if (tabId === 'explore') {
      renderSkyStars();
    } else if (tabId === 'inbox') {
      renderInboxList();
    } else if (tabId === 'favorites') {
      renderFavoritesList();
    } else if (tabId === 'compose') {
      if (starMsgTextarea) starMsgTextarea.focus();
    }
  }

  tabBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const targetTab = btn.getAttribute('data-tab');
      switchTab(targetTab);
    });
  });

  if (btnStarReturnUniv) {
    btnStarReturnUniv.addEventListener('click', (e) => {
      e.stopPropagation();
      closeStarMessages();
    });
  }

  if (btnComposeFirst) {
    btnComposeFirst.addEventListener('click', (e) => {
      e.stopPropagation();
      switchTab('compose');
    });
  }

  // ==========================================================================
  // 3. FIRESTORE DATA SYNC & LOCAL CACHE
  // ==========================================================================

  function syncStarData() {
    activeAuthUser = auth?.currentUser || activeAuthUser;
    if (!activeAuthUser || !activeAuthUser.uid) {
      if (unsubscribeRealtime) {
        try { unsubscribeRealtime(); } catch (_) {}
        unsubscribeRealtime = null;
      }
      // Offline fallback: load mock/cached stars
      loadLocalCacheOrMock();
      return;
    }

    if (unsubscribeRealtime) {
      unsubscribeRealtime();
    }

    unsubscribeRealtime = dbSubscribeStarMessages(activeAuthUser, (stars) => {
      let list = stars || [];
      const initialStars = getInitialCosmicStars(activeUserCharKey);
      if (list.length === 0) {
        list = initialStars;
      } else {
        initialStars.forEach((initStar) => {
          if (!list.some(m => m.id === initStar.id || (m.senderCharacter === initStar.senderCharacter && m.id?.startsWith('star-seed')))) {
            list.push(initStar);
          }
        });
      }
      allStarMessages = list;
      updateUnreadCounter();
      if (currentTab === 'explore') renderSkyStars();
      else if (currentTab === 'inbox') renderInboxList();
      else if (currentTab === 'favorites') renderFavoritesList();
    }, (err) => {
      console.warn('Realtime Star Messages subscription notice:', err);
      loadLocalCacheOrMock();
    });
  }

  function loadLocalCacheOrMock() {
    const userUid = activeAuthUser?.uid || CANONICAL_CHARACTERS[activeUserCharKey]?.uid || 'demo';
    let cached = [];
    try {
      cached = JSON.parse(localStorage.getItem(`olu_star_messages_${userUid}`) || '[]');
    } catch (_) {}

    const initialStars = getInitialCosmicStars(activeUserCharKey);

    if (cached.length === 0) {
      // Seed initial welcoming stars so the sky is magically alive!
      cached = initialStars;
      try {
        localStorage.setItem(`olu_star_messages_${userUid}`, JSON.stringify(cached));
      } catch (_) {}
    } else {
      // Ensure Syma and other canonical stars are merged if cache only had older subset
      let changed = false;
      initialStars.forEach((initStar) => {
        if (!cached.some(m => m.id === initStar.id || (m.senderCharacter === initStar.senderCharacter && m.id?.startsWith('star-seed')))) {
          cached.push(initStar);
          changed = true;
        }
      });
      if (changed) {
        try {
          localStorage.setItem(`olu_star_messages_${userUid}`, JSON.stringify(cached));
        } catch (_) {}
      }
    }

    allStarMessages = cached;
    updateUnreadCounter();
    if (currentTab === 'explore') renderSkyStars();
    else if (currentTab === 'inbox') renderInboxList();
    else if (currentTab === 'favorites') renderFavoritesList();
  }

  function getInitialCosmicStars(charKey) {
    const now = Date.now();
    return [
      {
        id: 'star-seed-1',
        senderUid: '1uwba7MrGVU3xHu57VVLvztskrg2',
        senderCharacter: 'nyanya',
        senderName: 'Nyanya',
        senderAvatar: '/assets/avatar_nyanya_hd.png',
        recipientUid: charKey === 'nyanya' ? 'EqByKA8FXoTEt0OmIsSDPfnxMDB3' : (CANONICAL_CHARACTERS[charKey]?.uid || '1uwba7MrGVU3xHu57VVLvztskrg2'),
        recipientCharacter: charKey === 'nyanya' ? 'lala' : charKey,
        recipientName: charKey === 'nyanya' ? 'Lala' : (CANONICAL_CHARACTERS[charKey]?.name || 'Sahabat'),
        text: 'Small joys make a big universe. Terima kasih sudah selalu menjadi tempat pulang yang hangat di antara ribuan galaksi! ⭐💜',
        category: 'warmth',
        starType: 'lavender',
        x: 28.5,
        y: 28.0,
        universeOrigin: 'kidult',
        createdAt: now - 3600000 * 5,
        read: false,
        readAt: null,
        favorites: { [charKey]: true }
      },
      {
        id: 'star-seed-2',
        senderUid: 'EqByKA8FXoTEt0OmIsSDPfnxMDB3',
        senderCharacter: 'lala',
        senderName: 'Lala',
        senderAvatar: '/assets/avatar_lala_hd.png',
        recipientUid: charKey === 'lala' ? '1ArxphLQpAOoOIvH9BKYw0ebD1e2' : (CANONICAL_CHARACTERS[charKey]?.uid || 'EqByKA8FXoTEt0OmIsSDPfnxMDB3'),
        recipientCharacter: charKey === 'lala' ? 'lele' : charKey,
        recipientName: charKey === 'lala' ? 'Lele' : (CANONICAL_CHARACTERS[charKey]?.name || 'Sahabat'),
        text: 'A little closer, for a brighter tomorrow! Semoga harimu hari ini sehangat matahari pagi di taman peri TO YOU 🌸☀️',
        category: 'wish',
        starType: 'gold',
        x: 68.0,
        y: 22.5,
        universeOrigin: 'to_you',
        createdAt: now - 3600000 * 2,
        read: false,
        readAt: null,
        favorites: {}
      },
      {
        id: 'star-seed-3',
        senderUid: '1ArxphLQpAOoOIvH9BKYw0ebD1e2',
        senderCharacter: 'lele',
        senderName: 'Lele',
        senderAvatar: '/assets/avatar_lele_hd.png',
        recipientUid: charKey === 'lele' ? '1uwba7MrGVU3xHu57VVLvztskrg2' : (CANONICAL_CHARACTERS[charKey]?.uid || '1ArxphLQpAOoOIvH9BKYw0ebD1e2'),
        recipientCharacter: charKey === 'lele' ? 'nyanya' : charKey,
        recipientName: charKey === 'lele' ? 'Nyanya' : (CANONICAL_CHARACTERS[charKey]?.name || 'Sahabat'),
        text: 'Find your light in the darkness. Meskipun malam terasa hening dan sunyi, kristal bulan selalu bersinar menemanimu 🌙💎',
        category: 'secret',
        starType: 'crystal',
        x: 48.0,
        y: 54.0,
        universeOrigin: 'shadow',
        createdAt: now - 3600000 * 8,
        read: true,
        readAt: now - 3600000 * 7,
        favorites: { [charKey]: true }
      },
      {
        id: 'star-seed-4',
        senderUid: 'Euc0JLt3kWMveUEIjBwXHfOfvQD3',
        senderCharacter: 'abil',
        senderName: 'Syma',
        senderAvatar: '/assets/avatar_abil_hd.jpg',
        recipientUid: charKey === 'abil' ? '1uwba7MrGVU3xHu57VVLvztskrg2' : (CANONICAL_CHARACTERS[charKey]?.uid || 'Euc0JLt3kWMveUEIjBwXHfOfvQD3'),
        recipientCharacter: charKey === 'abil' ? 'nyanya' : charKey,
        recipientName: charKey === 'abil' ? 'Nyanya' : (CANONICAL_CHARACTERS[charKey]?.name || 'Sahabat'),
        text: 'A quiet world, filled with endless possibilities. Dari puncak tebing PINWHEEL, angin sepoi beraroma sakura membisikkan damai dan kehangatan untukmu di setiap semesta 🎐☁️',
        category: 'greeting',
        starType: 'cyan',
        x: 74.0,
        y: 56.0,
        universeOrigin: 'pinwheel',
        createdAt: now - 3600000 * 3,
        read: false,
        readAt: null,
        favorites: {}
      },
      {
        id: 'star-seed-5',
        senderUid: 'MT14ZHATNqe90frAeQ74QFk4iXs2',
        senderCharacter: 'akhira',
        senderName: 'Akhira',
        senderAvatar: '/assets/avatar_akhira_hd.jpg',
        recipientUid: charKey === 'akhira' ? '1uwba7MrGVU3xHu57VVLvztskrg2' : (CANONICAL_CHARACTERS[charKey]?.uid || 'MT14ZHATNqe90frAeQ74QFk4iXs2'),
        recipientCharacter: charKey === 'akhira' ? 'nyanya' : charKey,
        recipientName: charKey === 'akhira' ? 'Nyanya' : (CANONICAL_CHARACTERS[charKey]?.name || 'Sahabat'),
        text: 'Where the world slows down, and you can finally rest. Dari palung terdalam samudra YAWN, semoga arus ketenangan membawakan kedamaian untuk jiwamu malam ini ⚡🌊',
        category: 'warmth',
        starType: 'cyan',
        x: 35.0,
        y: 68.0,
        universeOrigin: 'yawn',
        createdAt: now - 3600000 * 4,
        read: false,
        readAt: null,
        favorites: { [charKey]: true }
      },
      {
        id: 'star-seed-6',
        senderUid: 'plxSNowjCkOMfUQMAwnZzQPR9Xr1',
        senderCharacter: 'ela',
        senderName: 'Ela',
        senderAvatar: '/assets/avatar_ela_hd.jpg',
        recipientUid: charKey === 'ela' ? '1uwba7MrGVU3xHu57VVLvztskrg2' : (CANONICAL_CHARACTERS[charKey]?.uid || 'plxSNowjCkOMfUQMAwnZzQPR9Xr1'),
        recipientCharacter: charKey === 'ela' ? 'nyanya' : charKey,
        recipientName: charKey === 'ela' ? 'Nyanya' : (CANONICAL_CHARACTERS[charKey]?.name || 'Sahabat'),
        text: 'In the silence, the soul blooms. Dari suaka danau The Silent Lotus, keheningan membawa ketenangan dan doa terbaik untuk langkahmu hari ini 🪷✨',
        category: 'warmth',
        starType: 'rose',
        x: 58.0,
        y: 76.0,
        universeOrigin: 'us_again',
        createdAt: now - 3600000 * 1,
        read: false,
        readAt: null,
        favorites: { [charKey]: true }
      },
      {
        id: 'star-seed-7',
        senderUid: '9PMychPZ4rZ4PBCtZB9GiASttc52',
        senderCharacter: 'ruben',
        senderName: 'Ruben',
        senderAvatar: '/assets/avatar_ruben_hd.jpg',
        recipientUid: charKey === 'ruben' ? '1uwba7MrGVU3xHu57VVLvztskrg2' : (CANONICAL_CHARACTERS[charKey]?.uid || '9PMychPZ4rZ4PBCtZB9GiASttc52'),
        recipientCharacter: charKey === 'ruben' ? 'nyanya' : charKey,
        recipientName: charKey === 'ruben' ? 'Nyanya' : (CANONICAL_CHARACTERS[charKey]?.name || 'Sahabat'),
        text: 'Forged in ember and quiet strength. Dari menara observatorium ASH The Dragon\'s Den, api naga menjaga setiap langit malam tetap hangat dan terang untukmu 🐉❄️',
        category: 'wish',
        starType: 'lavender',
        x: 20.0,
        y: 46.0,
        universeOrigin: 'ash',
        createdAt: now - 3600000 * 2.5,
        read: false,
        readAt: null,
        favorites: {}
      },
      {
        id: 'star-seed-8',
        senderUid: 'swBN9XodDWRuHE5YbYmeoytrcAx2',
        senderCharacter: 'royan',
        senderName: 'Royan',
        senderAvatar: '/assets/avatar_royan_hd.jpg',
        recipientUid: charKey === 'royan' ? '1uwba7MrGVU3xHu57VVLvztskrg2' : (CANONICAL_CHARACTERS[charKey]?.uid || 'swBN9XodDWRuHE5YbYmeoytrcAx2'),
        recipientCharacter: charKey === 'royan' ? 'nyanya' : charKey,
        recipientName: charKey === 'royan' ? 'Nyanya' : (CANONICAL_CHARACTERS[charKey]?.name || 'Sahabat'),
        text: 'Sparks across the midnight sky! Dari semesta HOT, semoga percik kembang api semangat dan tawa selalu menerangi setiap langkahmu malam ini 🎆✨',
        category: 'greeting',
        starType: 'rose',
        x: 82.0,
        y: 36.0,
        universeOrigin: 'hot',
        createdAt: now - 3600000 * 1.5,
        read: false,
        readAt: null,
        favorites: {}
      }
    ];
  }

  function updateUnreadCounter() {
    const unreadCount = allStarMessages.filter(m => isStarRecipientForUser(m) && !m.read).length;

    if (tabInboxUnread) {
      if (unreadCount > 0) {
        tabInboxUnread.textContent = unreadCount;
        tabInboxUnread.style.display = 'inline-flex';
      } else {
        tabInboxUnread.style.display = 'none';
      }
    }
  }

  // ==========================================================================
  // 4. CELESTIAL SKY STAR FIELD (A. JELAJAHI BINTANG)
  // ==========================================================================

  function renderSkyStars() {
    if (!starSkyNodesContainer) return;
    starSkyNodesContainer.innerHTML = '';

    if (allStarMessages.length === 0) {
      if (starEmptyPrompt) starEmptyPrompt.style.display = 'flex';
      return;
    }

    if (starEmptyPrompt) starEmptyPrompt.style.display = 'none';

    allStarMessages.forEach((msg, idx) => {
      const node = document.createElement('button');
      node.type = 'button';
      const isSyma = (msg.senderCharacter === 'abil' || msg.senderCharacter === 'syma' || msg.universeOrigin === 'pinwheel');
      const isAkhira = (msg.senderCharacter === 'akhira' || msg.universeOrigin === 'yawn');
      const isEla = (msg.senderCharacter === 'ela' || msg.universeOrigin === 'usagain' || msg.universeOrigin === 'us_again');
      const isRuben = (msg.senderCharacter === 'ruben' || msg.senderCharacter === 'ash' || msg.universeOrigin === 'ash');
      const isRoyan = (msg.senderCharacter === 'royan' || msg.senderCharacter === 'hot' || msg.universeOrigin === 'hot');
      node.className = `celestial-star-node ${isSyma ? 'star-node-pinwheel' : ''} ${isAkhira ? 'star-node-yawn' : ''} ${isEla ? 'star-node-usagain' : ''} ${isRuben ? 'star-node-ash' : ''} ${isRoyan ? 'star-node-hot' : ''}`;
      node.setAttribute('data-star-id', msg.id);
      if (msg.senderCharacter) node.setAttribute('data-sender-char', normalizeStarCharKey(msg.senderCharacter));
      node.setAttribute('aria-label', `Pesan Bintang dari ${msg.senderName}`);

      const left = Math.max(8, Math.min(92, msg.x || (15 + (idx * 21) % 70)));
      const top = Math.max(12, Math.min(84, msg.y || (18 + (idx * 17) % 64)));
      node.style.left = `${left}%`;
      node.style.top = `${top}%`;

      const typeConfig = STAR_TYPES[msg.starType] || STAR_TYPES.gold;
      const catConfig = STAR_CATEGORIES[msg.category] || STAR_CATEGORIES.warmth;
      const isRecipient = isStarRecipientForUser(msg);
      const isUnread = isRecipient && !msg.read;

      const starColor = isSyma ? '#38bdf8' : (isAkhira ? '#67e8f9' : (isEla ? '#f472b6' : (isRuben ? '#c084fc' : (isRoyan ? '#d8b4fe' : typeConfig.color))));
      const starGlow = isSyma ? 'rgba(56, 189, 248, 0.95)' : (isAkhira ? 'rgba(103, 232, 249, 0.95)' : (isEla ? 'rgba(244, 114, 182, 0.95)' : (isRuben ? 'rgba(168, 85, 247, 0.95)' : (isRoyan ? 'rgba(192, 132, 252, 0.95)' : typeConfig.glow))));
      const starIcon = isSyma ? '☁️' : (isAkhira ? '⚡' : (isEla ? '🪷' : (isRuben ? '🐉' : (isRoyan ? '🎆' : (catConfig.icon || '★')))));

      node.innerHTML = `
        <div class="star-glyph-wrap">
          <span class="star-core-glyph" style="color: ${starColor}; filter: drop-shadow(0 0 10px ${starGlow}) drop-shadow(0 0 18px ${starGlow});">★</span>
          <span class="star-halo-ring"></span>
          ${isUnread ? '<span class="star-unread-indicator"></span>' : ''}
        </div>
        <span class="star-floating-label">
          ${starIcon} ${msg.senderName} ✦
        </span>
      `;

      node.addEventListener('click', (e) => {
        e.stopPropagation();
        openLetterModal(msg);
      });

      starSkyNodesContainer.appendChild(node);
    });
  }

  // ==========================================================================
  // 5. INBOX LIST & FAVORITES LIST (B. PESAN UNTUKKU & D. BINTANG KENANGAN)
  // ==========================================================================

  function renderInboxList(filter = 'all') {
    const listGrid = document.getElementById('star-inbox-grid');
    if (!listGrid) return;
    listGrid.innerHTML = '';

    const inboxItems = allStarMessages.filter(m => {
      if (!isStarRecipientForUser(m)) return false;
      if (filter === 'unread') return !m.read;
      if (filter === 'read') return m.read;
      return true;
    });

    if (inboxItems.length === 0) {
      listGrid.innerHTML = `
        <div class="star-empty-sky-prompt" style="position: static; transform: none; margin: 2rem auto;">
          <span class="empty-icon">📬</span>
          <h3>Kotak Bintang Kosong</h3>
          <p>Belum ada pesan bintang yang mendarat di teleskopmu. Tulis pesan hangat untuk sahabatmu lebih dulu!</p>
          <button type="button" class="btn-compose-first-star" id="btn-inbox-compose">Tulis Pesan Bintang ✦</button>
        </div>
      `;
      listGrid.querySelector('#btn-inbox-compose')?.addEventListener('click', () => switchTab('compose'));
      return;
    }

    inboxItems.forEach(msg => {
      listGrid.appendChild(createStarItemCard(msg));
    });
  }

  function renderFavoritesList() {
    const listGrid = document.getElementById('star-favorites-grid');
    if (!listGrid) return;
    listGrid.innerHTML = '';

    const favItems = allStarMessages.filter(m => isStarFavoritedByUser(m));

    if (favItems.length === 0) {
      listGrid.innerHTML = `
        <div class="star-empty-sky-prompt" style="position: static; transform: none; margin: 2rem auto;">
          <span class="empty-icon">💖</span>
          <h3>Belum Ada Bintang Kenangan</h3>
          <p>Simpan pesan bintang favoritmu dengan menekan ikon hati pada kartu pesan bintang.</p>
        </div>
      `;
      return;
    }

    favItems.forEach(msg => {
      listGrid.appendChild(createStarItemCard(msg));
    });
  }

  function createStarItemCard(msg) {
    const card = document.createElement('div');
    card.className = `star-item-card ${(!msg.read && isStarRecipientForUser(msg)) ? 'unread' : ''}`;
    const typeConfig = STAR_TYPES[msg.starType] || STAR_TYPES.gold;
    const catConfig = STAR_CATEGORIES[msg.category] || STAR_CATEGORIES.warmth;
    const isFav = isStarFavoritedByUser(msg);

    const dateStr = msg.createdAt ? new Date(msg.createdAt).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    }) : 'Hari ini';

    card.innerHTML = `
      <div class="star-item-top">
        <div class="star-item-sender">
          <img src="${msg.senderAvatar || '/assets/avatar_nyanya_hd.png'}" alt="${msg.senderName}" class="star-item-avatar">
          <div>
            <div class="star-item-name">${msg.senderName}</div>
            <div class="star-item-time">${dateStr}</div>
          </div>
        </div>
        <span style="color: ${typeConfig.color}; font-size: 1.15rem;">★</span>
      </div>
      <p class="star-item-snippet">${msg.text || ''}</p>
      <div class="star-item-meta">
        <span class="star-item-category">${catConfig.icon} ${catConfig.label}</span>
        ${isFav ? '<span class="star-fav-indicator">💖 Favorit</span>' : ''}
      </div>
    `;

    card.addEventListener('click', () => {
      openLetterModal(msg);
    });

    return card;
  }

  // ==========================================================================
  // 6. STAR LETTER MODAL (Baca Pesan Bintang)
  // ==========================================================================

  function openLetterModal(star) {
    activeModalStar = star;
    if (!letterModal) return;

    if (letterAvatar) letterAvatar.src = star.senderAvatar || '/assets/avatar_nyanya_hd.png';
    if (letterSenderName) letterSenderName.textContent = star.senderName || 'Sahabat Kosmik';
    if (letterUnivTag) letterUnivTag.textContent = `UNIVERSE ${String(star.universeOrigin || star.senderCharacter || 'KIDULT').toUpperCase()}`;

    if (letterTime) {
      const d = star.createdAt ? new Date(star.createdAt) : new Date();
      letterTime.textContent = d.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        hour: '2-digit',
        minute: '2-digit'
      });
    }

    const cat = STAR_CATEGORIES[star.category] || STAR_CATEGORIES.warmth;
    if (letterCategory) {
      letterCategory.innerHTML = `${cat.icon} <span>${cat.label}</span>`;
    }

    if (letterBody) {
      letterBody.textContent = star.text || '';
    }

    // Favorite button state
    updateFavButtonUI();

    // Mark as read if authenticated recipient
    const isRecipient = isStarRecipientForUser(star);
    if (isRecipient && !star.read) {
      star.read = true;
      star.readAt = Date.now();
      updateUnreadCounter();
      persistStarMessagesCache();
      if (currentTab === 'explore') renderSkyStars();
      else if (currentTab === 'inbox') renderInboxList();
      if (activeAuthUser?.uid) {
        dbMarkStarMessageRead(star.id, activeAuthUser).catch(e => console.warn(e));
      }
    }

    letterModal.classList.add('open');

    if (onTriggerSparkle) {
      onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 2);
    }
  }

  function closeLetterModal() {
    if (letterModal) {
      letterModal.classList.remove('open');
    }
    activeModalStar = null;
  }

  function updateFavButtonUI() {
    if (!btnFavToggle || !activeModalStar) return;
    const isFav = isStarFavoritedByUser(activeModalStar);
    btnFavToggle.classList.toggle('favorited', Boolean(isFav));
    if (favIcon) favIcon.textContent = isFav ? '💖' : '🤍';
    if (favText) favText.textContent = isFav ? 'Bintang Kenangan' : 'Simpan Kenangan';
  }

  if (btnCloseLetter) {
    btnCloseLetter.addEventListener('click', (e) => {
      e.stopPropagation();
      closeLetterModal();
    });
  }

  if (letterModal) {
    letterModal.addEventListener('click', (e) => {
      if (e.target === letterModal) closeLetterModal();
    });
  }

  if (btnFavToggle) {
    btnFavToggle.addEventListener('click', async (e) => {
      e.stopPropagation();
      if (!activeModalStar) return;
      const isFav = isStarFavoritedByUser(activeModalStar);
      const nextFav = !isFav;
      const canonicalChar = normalizeStarCharKey(activeUserCharKey);

      if (!activeModalStar.favorites) activeModalStar.favorites = {};
      if (canonicalChar) activeModalStar.favorites[canonicalChar] = nextFav;
      if (activeAuthUser?.uid) activeModalStar.favorites[activeAuthUser.uid] = nextFav;

      updateFavButtonUI();
      persistStarMessagesCache();
      if (currentTab === 'favorites') renderFavoritesList();
      else if (currentTab === 'inbox') renderInboxList();

      if (activeAuthUser?.uid) {
        await dbToggleStarMessageFavorite(activeModalStar.id, nextFav, activeAuthUser);
      }

      if (onShowToast) {
        onShowToast(nextFav
          ? '💖 Bintang ini telah disimpan ke Bintang Kenangan!'
          : '🤍 Bintang dihapus dari Bintang Kenangan.');
      }
      if (onTriggerSparkle) {
        onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 2);
      }
    });
  }

  if (btnLetterReply) {
    btnLetterReply.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!activeModalStar) return;
      const senderNorm = normalizeStarCharKey(activeModalStar.senderCharacter);
      const recipientNorm = normalizeStarCharKey(activeModalStar.recipientCharacter);
      const activeNorm = normalizeStarCharKey(activeUserCharKey);
      const replyTarget = (senderNorm === activeNorm && recipientNorm && recipientNorm !== activeNorm)
        ? recipientNorm
        : senderNorm;
      closeLetterModal();
      switchTab('compose');
      if (replyTarget && replyTarget !== activeNorm) {
        selectRecipient(replyTarget);
      }
    });
  }

  // ==========================================================================
  // 7. STAR COMPOSER (C. KIRIM PESAN BINTANG)
  // ==========================================================================

  function renderRecipientCards() {
    if (!recipientCardsContainer) return;
    recipientCardsContainer.innerHTML = '';

    const allFriends = Object.keys(CANONICAL_CHARACTERS);
    // Filter out the active user so they cannot send to themselves
    const availableRecipients = allFriends.filter(k => k !== activeUserCharKey && CANONICAL_CHARACTERS[k]);

    if (!availableRecipients.includes(selectedRecipientChar)) {
      selectedRecipientChar = availableRecipients[0] || 'lala';
    }

    availableRecipients.forEach(k => {
      const cfg = CANONICAL_CHARACTERS[k];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `recipient-select-card ${selectedRecipientChar === k ? 'active' : ''}`;
      card.setAttribute('data-recipient', k);
      card.innerHTML = `
        <img src="${cfg.avatar}" alt="${cfg.name}" class="rec-avatar-sm">
        <div class="rec-info-col">
          <span class="rec-name">${cfg.name} ${cfg.symbol}</span>
          <span class="rec-univ">Universe ${cfg.universe}</span>
        </div>
      `;

      card.addEventListener('click', () => {
        selectRecipient(k);
      });

      recipientCardsContainer.appendChild(card);
    });
  }

  function selectRecipient(charKey) {
    selectedRecipientChar = charKey;
    recipientCardsContainer?.querySelectorAll('.recipient-select-card').forEach(c => {
      c.classList.toggle('active', c.getAttribute('data-recipient') === charKey);
    });
  }

  function renderCategoryPills() {
    if (!categoryPillsContainer) return;
    categoryPillsContainer.innerHTML = '';

    Object.values(STAR_CATEGORIES).forEach(cat => {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `cat-pill-choice ${selectedCategory === cat.id ? 'active' : ''}`;
      pill.innerHTML = `${cat.icon} <span>${cat.label}</span>`;
      pill.addEventListener('click', () => {
        selectedCategory = cat.id;
        categoryPillsContainer.querySelectorAll('.cat-pill-choice').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
      });
      categoryPillsContainer.appendChild(pill);
    });
  }

  function renderStarTypePills() {
    if (!typePillsContainer) return;
    typePillsContainer.innerHTML = '';

    Object.values(STAR_TYPES).forEach(st => {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `type-pill-choice ${selectedStarType === st.id ? 'active' : ''}`;
      pill.innerHTML = `
        <span class="type-color-dot" style="background: ${st.color}; box-shadow: 0 0 6px ${st.glow};"></span>
        <span>${st.label}</span>
      `;
      pill.addEventListener('click', () => {
        selectedStarType = st.id;
        typePillsContainer.querySelectorAll('.type-pill-choice').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
      });
      typePillsContainer.appendChild(pill);
    });
  }

  if (starMsgTextarea) {
    starMsgTextarea.addEventListener('input', () => {
      const len = starMsgTextarea.value.length;
      if (starCharCount) starCharCount.textContent = `${len} / 2000`;
    });
  }

  if (btnCancelCompose) {
    btnCancelCompose.addEventListener('click', (e) => {
      e.stopPropagation();
      switchTab('explore');
    });
  }

  if (btnSubmitStarMsg) {
    btnSubmitStarMsg.addEventListener('click', async (e) => {
      e.stopPropagation();
      const rawText = starMsgTextarea ? starMsgTextarea.value.trim() : '';

      if (!rawText) {
        if (onShowToast) onShowToast('⚠️ Tuliskan pesan bintangmu terlebih dahulu ✧');
        return;
      }

      btnSubmitStarMsg.disabled = true;
      btnSubmitStarMsg.style.opacity = '0.6';

      try {
        const payload = {
          recipientCharacter: selectedRecipientChar,
          text: rawText,
          category: selectedCategory,
          starType: selectedStarType,
          universeOrigin: activeOriginUniverse
        };

        const currentAuth = activeAuthUser || auth?.currentUser;
        const res = await dbSendStarMessage(payload, currentAuth);

        // Optimistic UI update
        if (res && res.id) {
          const exists = allStarMessages.some(m => m.id === res.id);
          if (!exists) {
            allStarMessages.unshift(res);
          }
        }

        // Reset Form
        if (starMsgTextarea) starMsgTextarea.value = '';
        if (starCharCount) starCharCount.textContent = '0 / 2000';

        const recName = CANONICAL_CHARACTERS[selectedRecipientChar]?.name || selectedRecipientChar;

        if (onTriggerSparkle) {
          onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 2);
        }

        if (onShowToast) {
          onShowToast(`🌟 Bintang pesanmu telah meluncur melintasi galaksi menuju langit ${recName}! ✨`);
        }

        // Switch back to Explore Tab to see stars
        switchTab('explore');
      } catch (err) {
        console.error('Error sending star message:', err);
        // Explicitly rollback and purge any unconfirmed star from in-memory state
        allStarMessages = allStarMessages.filter(m => m.text !== rawText || (m.createdAt && m.createdAt < (Date.now() - 5000)));
        if (currentTab === 'explore') renderSkyStars();
        else if (currentTab === 'inbox') renderInboxList();

        if (onShowToast) {
          onShowToast(`⚠️ Gagal mengirim pesan bintang: ${err.message}`);
        }
      } finally {
        btnSubmitStarMsg.disabled = false;
        btnSubmitStarMsg.style.opacity = '1';
      }
    });
  }

  // ==========================================================================
  // 8. CELESTIAL BACKGROUND CANVAS ANIMATION
  // ==========================================================================

  let canvasAnimId = null;
  let bgStars = [];

  function initCanvasStars(width, height) {
    bgStars = [];
    const count = Math.min(180, Math.floor((width * height) / 4500));
    for (let i = 0; i < count; i++) {
      bgStars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 1.5 + 0.4,
        alpha: Math.random() * 0.7 + 0.3,
        twinkleSpeed: Math.random() * 0.02 + 0.005,
        color: Math.random() > 0.4 ? '#ffffff' : (Math.random() > 0.5 ? '#fde047' : '#c4b5fd')
      });
    }
  }

  function startSkyCanvas() {
    if (!skyCanvas) return;
    const ctx = skyCanvas.getContext('2d');
    if (!ctx) return;

    function resize() {
      skyCanvas.width = window.innerWidth;
      skyCanvas.height = window.innerHeight;
      initCanvasStars(skyCanvas.width, skyCanvas.height);
    }

    resize();
    window.addEventListener('resize', resize);

    function loop() {
      ctx.clearRect(0, 0, skyCanvas.width, skyCanvas.height);

      bgStars.forEach(st => {
        st.alpha += st.twinkleSpeed;
        if (st.alpha > 1 || st.alpha < 0.2) {
          st.twinkleSpeed = -st.twinkleSpeed;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0.1, Math.min(1, st.alpha));
        ctx.fillStyle = st.color;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      canvasAnimId = requestAnimationFrame(loop);
    }

    if (canvasAnimId) cancelAnimationFrame(canvasAnimId);
    canvasAnimId = requestAnimationFrame(loop);
  }

  function stopSkyCanvas() {
    if (canvasAnimId) {
      cancelAnimationFrame(canvasAnimId);
      canvasAnimId = null;
    }
  }

  // ==========================================================================
  // 9. RETURN PUBLIC API
  // ==========================================================================

  return {
    openStarMessages,
    closeStarMessages,
    syncStarMessagesActiveCharacter,
    refreshStarMessages: syncStarData
  };
}

