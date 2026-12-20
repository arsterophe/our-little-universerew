/**
 * OUR LITTLE UNIVERSE — IMMERSIVE LOGIN & CHARACTER SELECTION
 * Integrated with real Firebase Authentication Email/Password & UID Character Verification
 */

import {
  auth,
  isFirebaseConfigured,
  loginWithFirebase,
  logoutFirebase,
  verifyCharacterAuthorization,
  CHARACTER_AUTH_RULES,
  CANONICAL_CHARACTERS,
  identifyUserCharacter,
  getVerifiedCharacterKey,
  getMailboxUniverseIdForCharacter,
  normalizeCanonicalCharacterKey,
  normalizeUniverseId,
  resolveVerifiedUniverseContext,
  dbSyncUserProfile,
  dbMigrateUniverseState
} from './firebase.js';

import { onAuthStateChanged } from 'firebase/auth';

const lazyModuleCache = {};
function loadModuleCached(key, loader) {
  if (!lazyModuleCache[key]) {
    lazyModuleCache[key] = loader().catch((err) => {
      delete lazyModuleCache[key];
      throw err;
    });
  }
  return lazyModuleCache[key];
}

function syncSecondaryCharacterModules(charId, user = undefined, includeStories = true) {
  if (charId || lazyModuleCache.orbit) {
    loadModuleCached('orbit', () => import('./orbit.js'))
      .then((m) => m.setActiveUserCharacter?.(charId)).catch(() => { });
  }
  if (charId || lazyModuleCache.moments) {
    loadModuleCached('moments', () => import('./moments.js'))
      .then((m) => m.setActiveUserCharacter?.(charId)).catch(() => { });
  }
  if (includeStories && (charId || lazyModuleCache.stories)) {
    loadModuleCached('stories', () => import('./stories.js'))
      .then((m) => (user !== undefined ? m.setActiveUserCharacter?.(charId, user) : m.setActiveUserCharacter?.(charId)))
      .catch(() => { });
  }
  if (charId || lazyModuleCache.messages) {
    loadModuleCached('messages', () => import('./messages.js'))
      .then((m) => m.setActiveUserCharacter?.(charId)).catch(() => { });
  }
  if (charId || lazyModuleCache.games) {
    loadModuleCached('games', () => import('./games.js'))
      .then((m) => m.setActiveUserCharacter?.(charId)).catch(() => { });
  }
}

let momentsSyncStarted = false;
function startMomentsFirebaseSyncDeferred() {
  if (momentsSyncStarted) return;
  momentsSyncStarted = true;
  loadModuleCached('moments', () => import('./moments.js'))
    .then((m) => m.initMomentsFirebaseSync?.()).catch(() => { });
}

let deferredGlobalsInitialized = false;
function initDeferredGlobalModules() {
  if (deferredGlobalsInitialized) return;
  deferredGlobalsInitialized = true;
  loadModuleCached('memoryDrive', () => import('./our_memory_drive.js'))
    .then((m) => m.initOurMemoryDriveShortcuts?.()).catch(() => { });
  ensureUniverseRulesInitialized().catch(() => { });
}

async function ensureUniverseRulesInitialized() {
  if (window.universeRulesController) return window.universeRulesController;
  return loadModuleCached('universeRulesInit', async () => {
    const [{ initUniverseRulesView }, { initUniverseRulesGuard }] = await Promise.all([
      import('./universe_rules_view.js'),
      import('./universe_rules_guard.js')
    ]);
    if (!window.universeRulesController) {
      window.universeRulesController = initUniverseRulesView({
        onShowToast: showToast,
        onReturnToUniverses: showUniversesView
      });
    }
    initUniverseRulesGuard({ onShowToast: showToast });
    return window.universeRulesController;
  });
}

function stopVisitSessionGracefully() {
  if (!lazyModuleCache.universeRules && !window.universeRulesController) return;
  loadModuleCached('universeRules', () => import('./universe_rules.js'))
    .then((m) => m.stopActiveUniverseVisitSession?.({ reason: 'user_exit', graceful: true }))
    .catch(() => { });
}



// Character Definitions matching reference design and PRD
const CHARACTERS = {
  nyanya: {
    id: 'nyanya',
    name: 'Nyanya',
    role: 'The Moonlit Shadow Witch',
    symbol: '⭐',
    themeClass: 'theme-nyanya',
    portrait: '/assets/portrait_nyanya_hd.png',
    cardImg: '/assets/card_nyanya_hd_2x.png',
    avatar: '/assets/avatar_nyanya_hd.png',
    greeting: 'Selamat datang, Nyanya ⭐',
    accentColor: '#c084fc',
    universe: 'KIDULT',
    ownerName: 'Vanya'
  },
  lala: {
    id: 'lala',
    name: 'Lala',
    role: 'The Everglow Fairy',
    symbol: '☀️',
    themeClass: 'theme-lala',
    portrait: '/assets/portrait_lala_hd.png',
    cardImg: '/assets/card_lala_hd_2x.png',
    avatar: '/assets/avatar_lala_hd.png',
    greeting: 'Selamat datang, Lala ☀️',
    accentColor: '#f472b6',
    universe: 'TO YOU',
    ownerName: 'Bella'
  },
  lele: {
    id: 'lele',
    name: 'Lele',
    role: 'The Eclipse Guardian',
    symbol: '🌙',
    themeClass: 'theme-lele',
    portrait: '/assets/portrait_lele_hd.png',
    cardImg: '/assets/card_lele_hd_2x.png',
    avatar: '/assets/avatar_lele_hd.png',
    greeting: 'Selamat datang, Lele 🌙',
    accentColor: '#818cf8',
    universe: 'SHADOW',
    ownerName: 'Alenda'
  },
  abil: {
    id: 'abil',
    name: 'Syma',
    role: 'PINWHEEL ☁️',
    symbol: '☁️',
    themeClass: 'theme-abil',
    portrait: '/assets/portrait_abil_hd.jpg',
    cardImg: '/assets/card_abil_hd.jpg',
    avatar: '/assets/avatar_abil_hd.jpg',
    greeting: 'Selamat datang, Syma ☁️',
    accentColor: '#93c5fd',
    universe: 'PINWHEEL',
    ownerName: 'Syma'
  },
  akhira: {
    id: 'akhira',
    name: 'Akhira',
    role: 'YAWN ⚡',
    symbol: '⚡',
    themeClass: 'theme-akhira',
    portrait: '/assets/portrait_akhira_hd.jpg',
    cardImg: '/assets/card_akhira_hd.jpg',
    avatar: '/assets/avatar_akhira_hd.jpg',
    greeting: 'Selamat datang, Akhira ⚡',
    accentColor: '#c084fc',
    universe: 'YAWN',
    ownerName: 'Akhira'
  },
  ela: {
    id: 'ela',
    name: 'Ela',
    role: 'US AGAIN 🪷',
    symbol: '🪷',
    themeClass: 'theme-ela',
    portrait: '/assets/portrait_ela_hd.jpg',
    cardImg: '/assets/card_ela_hd.jpg',
    avatar: '/assets/avatar_ela_hd.jpg',
    greeting: 'Selamat datang, Ela 🪷',
    accentColor: '#f472b6',
    universe: 'US AGAIN',
    ownerName: 'Ela'
  },
  ruben: {
    id: 'ruben',
    name: 'Ruben',
    role: 'ASH 🐉',
    symbol: '🐉',
    themeClass: 'theme-ruben',
    portrait: '/assets/portrait_ruben_hd.jpg',
    cardImg: '/assets/card_ruben_hd.jpg',
    avatar: '/assets/avatar_ruben_hd.jpg',
    greeting: 'Selamat datang, Ruben 🐉',
    accentColor: '#94a3b8',
    universe: 'ASH',
    ownerName: 'Ruben'
  },
  royan: {
    id: 'royan',
    name: 'Royan',
    role: 'HOT 🎆',
    symbol: '🎆',
    themeClass: 'theme-royan',
    portrait: '/assets/portrait_royan_hd.jpg',
    cardImg: '/assets/card_royan_hd.jpg',
    avatar: '/assets/avatar_royan_hd.jpg',
    greeting: 'Selamat datang, Royan 🎆',
    accentColor: '#c084fc',
    universe: 'HOT',
    ownerName: 'Royan'
  }
};

// Application State
let activeCharacterKey = null;
let pendingSelectCharacterKey = null;
let currentAuthenticatedUser = null;
let isSubmitting = false;
let isPreviewingUniverses = false;
let activeScreenTimer = null;
let transitionSeq = 0;
let isSwitchingLoginCharacter = false;
let hasResolvedInitialAuth = false;
let suppressNextSignedOutLockdown = false;
const syncedProfileUids = new Set();
const migratedStateUids = new Set();

const TAB_SESSION_V2_KEY = 'olu_session_context_v2';
const MAILBOX_SESSION_KEY = 'olu_mailbox_session_v1';

function saveTabUniverseSession(user, { mode = 'own', charKey = null, targetUniverseId = null, explicitVisit = false } = {}) {
  try {
    if (typeof sessionStorage === 'undefined') return;
    const ctx = user ? resolveVerifiedUniverseContext(user) : null;
    const canonChar = ctx?.charKey || normalizeCanonicalCharacterKey(charKey);
    if (!ctx || !canonChar) return;
    const normalizedTarget = targetUniverseId ? normalizeUniverseId(targetUniverseId) : null;
    const payload = {
      uid: ctx.uid,
      charKey: canonChar,
      ownerUniverseId: ctx.universeId,
      mode,
      targetUniverseId: mode === 'visit' ? normalizedTarget : (mode === 'own' ? ctx.universeId : null),
      explicitVisit: Boolean(mode === 'visit' && explicitVisit && normalizedTarget && normalizedTarget !== ctx.universeId),
      updatedAt: Date.now()
    };
    sessionStorage.setItem(TAB_SESSION_V2_KEY, JSON.stringify(payload));
    if (mode === 'hub') {
      sessionStorage.setItem('activeUniverseSession', 'hub');
    } else if (payload.explicitVisit && normalizedTarget) {
      sessionStorage.setItem('activeUniverseSession', `visit:${normalizedTarget}`);
    } else {
      sessionStorage.setItem('activeUniverseSession', canonChar);
    }
  } catch (_) { }
}

function clearTabUniverseSession() {
  try {
    if (typeof sessionStorage === 'undefined') return;
    sessionStorage.removeItem(TAB_SESSION_V2_KEY);
    sessionStorage.removeItem(MAILBOX_SESSION_KEY);
    sessionStorage.removeItem('activeUniverseSession');
  } catch (_) { }
}

function readVerifiedMailboxSession(user) {
  try {
    if (typeof sessionStorage === 'undefined') return null;
    const ctx = user ? resolveVerifiedUniverseContext(user) : null;
    if (!ctx) return null;
    const raw = sessionStorage.getItem(MAILBOX_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.uid !== ctx.uid) {
      sessionStorage.removeItem(MAILBOX_SESSION_KEY);
      return null;
    }
    const safeTab = ['inbox', 'compose', 'sent'].includes(parsed.tab) ? parsed.tab : 'inbox';
    const safeOrigin = normalizeUniverseId(parsed.originUniverse) || ctx.universeId;
    return {
      uid: ctx.uid,
      charKey: ctx.charKey,
      ownerUniverse: ctx.universeId,
      originUniverse: safeOrigin,
      tab: safeTab
    };
  } catch (_) {
    try { sessionStorage.removeItem(MAILBOX_SESSION_KEY); } catch (_) { }
    return null;
  }
}

function readTabUniverseSession(user) {
  try {
    if (typeof sessionStorage === 'undefined') return null;
    const ctx = user ? resolveVerifiedUniverseContext(user) : null;
    if (!ctx) return null;

    const rawV2 = sessionStorage.getItem(TAB_SESSION_V2_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2);
      if (!parsed || parsed.uid !== ctx.uid) {
        // Stale session from a different account -> wipe immediately to prevent cross-account bleed
        clearTabUniverseSession();
        return null;
      }
      if (parsed.mode === 'visit') {
        const targetId = normalizeUniverseId(parsed.targetUniverseId);
        if (parsed.explicitVisit === true && targetId && targetId !== ctx.universeId) {
          return { mode: 'visit', charKey: ctx.charKey, targetUniverseId: targetId };
        }
        return { mode: 'own', charKey: ctx.charKey, targetUniverseId: ctx.universeId };
      }
      if (parsed.mode === 'hub') {
        return { mode: 'hub', charKey: ctx.charKey, targetUniverseId: null };
      }
      return { mode: 'own', charKey: ctx.charKey, targetUniverseId: ctx.universeId };
    }

    // Legacy key handling (strictly validated against current authenticated user — NEVER blindly trust legacy visit:kidult!)
    const legacy = sessionStorage.getItem('activeUniverseSession');
    if (!legacy) return null;
    if (legacy === 'hub') {
      return { mode: 'hub', charKey: ctx.charKey, targetUniverseId: null };
    }
    if (legacy.startsWith('visit:')) {
      // Legacy visit:* has no UID proof and may be poisoned by prior KIDULT fallback bug -> recover to user's OWN universe
      console.warn('[UniverseSession] Mengabaikan legacy visit session tanpa ikatan UID:', legacy, '-> memulihkan universe milik', ctx.charKey);
      saveTabUniverseSession(user, { mode: 'own', charKey: ctx.charKey, targetUniverseId: ctx.universeId });
      return { mode: 'own', charKey: ctx.charKey, targetUniverseId: ctx.universeId };
    }
    const legacyChar = normalizeCanonicalCharacterKey(legacy);
    if (legacyChar && legacyChar === ctx.charKey) {
      saveTabUniverseSession(user, { mode: 'own', charKey: ctx.charKey, targetUniverseId: ctx.universeId });
      return { mode: 'own', charKey: ctx.charKey, targetUniverseId: ctx.universeId };
    }
    // Legacy key belongs to another character -> wipe immediately
    clearTabUniverseSession();
    return null;
  } catch (_) {
    clearTabUniverseSession();
    return null;
  }
}

function getVerifiedActiveCharKey(fallbackChar = null) {
  const liveUser = auth?.currentUser || currentAuthenticatedUser || null;
  const verifiedCtx = liveUser ? resolveVerifiedUniverseContext(liveUser) : null;
  if (verifiedCtx?.charKey) return verifiedCtx.charKey;
  return normalizeCanonicalCharacterKey(activeCharacterKey) || normalizeCanonicalCharacterKey(fallbackChar) || null;
}

async function navigateBackToVerifiedUniverse(originUniverse) {
  const univCtrl = await ensureUniversesController();
  const liveUser = auth?.currentUser || currentAuthenticatedUser || null;
  const verifiedCtx = liveUser ? resolveVerifiedUniverseContext(liveUser) : null;
  const normalizedOrigin = normalizeUniverseId(originUniverse);
  const targetUniverseId = normalizedOrigin || verifiedCtx?.universeId || null;

  if (!targetUniverseId || !univCtrl || typeof univCtrl.openUniverseById !== 'function') {
    console.error('[UniverseNav] Identitas universe asal tidak terverifikasi — menolak fallback ke universe lain.', {
      originUniverse,
      verifiedChar: verifiedCtx?.charKey || null
    });
    showToast('⚠️ Identitas universe belum terverifikasi. Mengembalikan ke halaman yang aman.');
    if (verifiedCtx) {
      await showUniversesView();
    } else {
      lockdownPrivateUniverse();
    }
    return false;
  }

  return univCtrl.openUniverseById(targetUniverseId, liveUser);
}

const UNIVERSE_OR_FEATURE_VIEW_IDS = [
  'view-private-universe',
  'view-kidult-world', 'view-toyou-world', 'view-shadow-world',
  'view-pinwheel-world', 'view-pinwheel-haven',
  'view-yawn-world', 'view-yawn-gazebo', 'view-yawn-cinema', 'view-azure-palace',
  'view-ash-world', 'view-dragon-den', 'view-ash-engineering-lab',
  'view-usagain-world', 'view-silent-lotus',
  'view-hot-world', 'view-hot-gazebo', 'view-moonpetal-manor',
  'view-everdream-house', 'view-enchanted-greenhouse', 'view-kidult-gazebo',
  'view-toyou-gazebo', 'view-bloom-cottage', 'view-fairy-atelier',
  'view-eclipse', 'view-shadow-gazebo', 'view-shadow-garden',
  'view-moonlight-pond', 'view-shadow-art-gallery', 'view-gecko-sanctuary',
  'view-orbit', 'view-moments', 'view-photobooth',
  'view-our-stories', 'view-story-workspace', 'view-story-reading',
  'view-messages', 'view-games', 'view-star-messages', 'view-kotak-pos'
];

function isAnyActiveProtectedOrLoginView() {
  if (viewLogin?.classList.contains('active')) return true;
  return UNIVERSE_OR_FEATURE_VIEW_IDS.some((id) => document.getElementById(id)?.classList.contains('active'));
}

async function waitForInitialAuthReady(timeoutMs = 900) {
  if (hasResolvedInitialAuth || !auth || typeof auth.authStateReady !== 'function') {
    return;
  }
  let timer = null;
  try {
    await Promise.race([
      auth.authStateReady(),
      new Promise((resolve) => {
        timer = setTimeout(resolve, timeoutMs);
      })
    ]);
  } catch (_) {
    // Ignore transient persistence check timeout
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// DOM Elements: Views
const viewSelection = document.getElementById('view-selection');
const viewLogin = document.getElementById('view-login');
const viewPrivateUniverse = document.getElementById('view-private-universe');

// DOM Elements: Cards & Buttons
const cardButtons = document.querySelectorAll('.character-card');
const btnBack = document.getElementById('btn-back');
const btnSwitchOther = document.getElementById('btn-switch-other');
const btnTogglePassword = document.getElementById('btn-toggle-password');
const btnUniverseSubmit = document.getElementById('btn-universe-submit');
const btnSubmitText = document.getElementById('btn-submit-text');
const btnSpinner = document.getElementById('btn-spinner');
const btnStarIcon = document.getElementById('btn-star-icon');
const btnLogout = document.getElementById('btn-logout');

// DOM Elements: Form Inputs
const emailInput = document.getElementById('email-input');
const passwordInput = document.getElementById('password-input');
const loginForm = document.getElementById('login-form');
const inputFeedback = document.getElementById('input-feedback');
const universeToast = document.getElementById('universe-toast');
const toastText = document.getElementById('toast-text');

// DOM Elements: Dynamic Character Elements (Login View)
const loginCharImg = document.getElementById('login-char-img');
const loginCharIcon = document.getElementById('login-char-icon');
const loginCharName = document.getElementById('login-char-name');
const loginCharRole = document.getElementById('login-char-role');
const loginGreetingName = document.getElementById('login-greeting-name');
const themeOrb = document.getElementById('theme-orb');

// DOM Elements: Private Universe Elements
const privateUniverseTitle = document.getElementById('private-universe-title');
const privateUserName = document.getElementById('private-user-name');
const privateUserRole = document.getElementById('private-user-role');
const privateWelcomeSymbol = document.getElementById('private-welcome-symbol');
const privateWelcomeHeading = document.getElementById('private-welcome-heading');
const auditCharacterName = document.getElementById('audit-character-name');
const auditEmail = document.getElementById('audit-email');
const auditUid = document.getElementById('audit-uid');
const auditUniverse = document.getElementById('audit-universe');

// Compact Non-Blocking Loading Indicator Controls
function hideInitialLoader() {
  const loader = document.getElementById('cosmic-app-loader');
  if (loader) {
    loader.classList.add('loaded');
    loader.setAttribute('aria-hidden', 'true');
  }
}

function setLoaderStatus(text = '', visible = true) {
  const loader = document.getElementById('cosmic-app-loader');
  const txtEl = document.getElementById('loader-status-text');
  if (txtEl && text) txtEl.textContent = text;
  if (loader) {
    if (visible) {
      loader.classList.remove('loaded');
      loader.setAttribute('aria-hidden', 'false');
    } else {
      loader.classList.add('loaded');
      loader.setAttribute('aria-hidden', 'true');
    }
  }
}

// Controller loader singletons (clear failed promise on reject so transient failures can recover)
const controllerPromises = {};
function loadControllerSingleton(key, loader) {
  if (!controllerPromises[key]) {
    controllerPromises[key] = Promise.resolve()
      .then(loader)
      .catch((err) => {
        delete controllerPromises[key];
        throw err;
      });
  }
  return controllerPromises[key];
}

export async function ensureUniversesController() {
  if (window.universesController) return window.universesController;
  return loadControllerSingleton('universes', () => import('./universes_view.js').then(({ initUniversesView }) => {
      window.universesController = initUniversesView({
        onShowToast: showToast,
        onTriggerSparkle: (x, y) => {
          if (typeof window.triggerSparkleBurst === 'function') {
            window.triggerSparkleBurst(x, y);
          }
        },
        onNavigateOrbit: async (fromView, charKey) => {
          const effectiveChar = getVerifiedActiveCharKey(charKey);
          if (effectiveChar && !auth?.currentUser && !currentAuthenticatedUser) {
            activeCharacterKey = effectiveChar;
            window.activeCharacterKey = effectiveChar;
          }
          const ctrl = await ensureOrbitController();
          if (ctrl && typeof ctrl.openOrbit === 'function') ctrl.openOrbit(fromView, effectiveChar);
        },
        _oldOnNavigateOrbit: async (fromView) => {
          const ctrl = await ensureOrbitController();
          if (ctrl && typeof ctrl.openOrbit === 'function') ctrl.openOrbit(fromView);
        },
        onNavigateMoments: async (fromView, charKey) => {
          const effectiveChar = getVerifiedActiveCharKey(charKey);
          if (effectiveChar && !auth?.currentUser && !currentAuthenticatedUser) {
            activeCharacterKey = effectiveChar;
            window.activeCharacterKey = effectiveChar;
          }
          const ctrl = await ensureMomentsController();
          if (ctrl && typeof ctrl.openMoments === 'function') ctrl.openMoments(fromView, effectiveChar);
        },
        onNavigatePhotobooth: async (fromView, charKey) => {
          const effectiveChar = getVerifiedActiveCharKey(charKey);
          if (effectiveChar && !auth?.currentUser && !currentAuthenticatedUser) {
            activeCharacterKey = effectiveChar;
            window.activeCharacterKey = effectiveChar;
          }
          const ctrl = await ensurePhotoboothController();
          if (ctrl && typeof ctrl.openPhotobooth === 'function') ctrl.openPhotobooth(fromView, effectiveChar);
        },
        onNavigateMessages: async (fromView) => {
          const effectiveChar = getVerifiedActiveCharKey();
          const ctrl = await ensureMessagesController();
          if (ctrl && typeof ctrl.openMessages === 'function') ctrl.openMessages(fromView, effectiveChar);
        },
        onNavigateGames: async (fromView, charKey) => {
          const effectiveChar = getVerifiedActiveCharKey(charKey);
          if (effectiveChar && !auth?.currentUser && !currentAuthenticatedUser) {
            activeCharacterKey = effectiveChar;
            window.activeCharacterKey = effectiveChar;
          }
          const ctrl = await ensureGamesController();
          if (ctrl && typeof ctrl.openGames === 'function') ctrl.openGames(fromView, effectiveChar);
        },
        onNavigateStarMessages: async (originUniverse) => {
          const liveUser = auth?.currentUser || currentAuthenticatedUser || null;
          const verifiedCtx = liveUser ? resolveVerifiedUniverseContext(liveUser) : null;
          const resolvedOrigin = normalizeUniverseId(originUniverse) || verifiedCtx?.universeId || null;
          const resolvedChar = verifiedCtx?.charKey || normalizeCanonicalCharacterKey(originUniverse) || activeCharacterKey || null;
          if (!resolvedOrigin) {
            showToast('⚠️ Identitas universe belum terverifikasi untuk membuka Star Messages.');
            return;
          }
          const ctrl = await ensureStarMessagesController();
          if (ctrl && typeof ctrl.openStarMessages === 'function') {
            ctrl.openStarMessages(resolvedOrigin, resolvedChar);
          }
        },
        onNavigateKotakPos: async (originUniverse, explicitChar = null, initialTab = 'inbox', prefillOptions = null) => {
          const liveAuthUser = auth?.currentUser || currentAuthenticatedUser || null;
          const verifiedCtx = liveAuthUser ? resolveVerifiedUniverseContext(liveAuthUser) : null;
          const verifiedAuthChar = verifiedCtx?.charKey || null;
          const ownerUniverseId = verifiedCtx?.universeId || null;
          const normalizedOrigin = normalizeUniverseId(originUniverse);
          const effectiveThemeUniverse = ownerUniverseId || normalizedOrigin || null;

          // Immediately reveal #view-kotak-pos with VERIFIED owner's universe & profile BEFORE awaiting dynamic module import
          const viewKp = document.getElementById('view-kotak-pos');
          if (viewKp) {
            const themeByUniverse = {
              kidult: 'theme-kidult',
              to_you: 'theme-toyou',
              shadow: 'theme-shadow',
              pinwheel: 'theme-pinwheel',
              yawn: 'theme-yawn',
              us_again: 'theme-usagain',
              ash: 'theme-ash',
              hot: 'theme-hot'
            };
            const normTheme = effectiveThemeUniverse ? (themeByUniverse[effectiveThemeUniverse] || null) : null;
            viewKp.classList.remove(
              'theme-kidult', 'theme-toyou', 'theme-to_you', 'theme-shadow',
              'theme-pinwheel', 'theme-yawn', 'theme-usagain', 'theme-ash', 'theme-hot', 'theme-royan'
            );
            if (normTheme) viewKp.classList.add(normTheme);
            viewKp.classList.add('active');
            viewKp.setAttribute('aria-hidden', 'false');

            const univTagEl = document.getElementById('mailbox-univ-tag');
            const avatarEl = document.getElementById('mailbox-user-avatar');
            const nameEl = document.getElementById('mailbox-user-name');
            const ownerCfg = verifiedAuthChar ? CANONICAL_CHARACTERS[verifiedAuthChar] : null;
            if (ownerCfg) {
              const titleMap = {
                kidult: "KIDULT · NYANYA'S UNIVERSE",
                to_you: "TO YOU · LALA'S UNIVERSE",
                shadow: "SHADOW · LELE'S UNIVERSE",
                pinwheel: "PINWHEEL · SYMA'S UNIVERSE",
                yawn: "YAWN · AKHIRA'S UNIVERSE",
                us_again: "US AGAIN · ELA'S UNIVERSE 🪷",
                ash: "ASH · RUBEN'S UNIVERSE 🐉",
                hot: "HOT · ROYAN'S UNIVERSE 🎆"
              };
              if (univTagEl && ownerUniverseId && titleMap[ownerUniverseId]) {
                univTagEl.textContent = titleMap[ownerUniverseId];
              }
              if (avatarEl) {
                avatarEl.src = ownerCfg.avatar || `/assets/avatar_${verifiedAuthChar}_hd.png`;
                avatarEl.alt = ownerCfg.name;
                avatarEl.style.visibility = 'visible';
              }
              if (nameEl) {
                nameEl.textContent = `${ownerCfg.name} ${ownerCfg.symbol || ''}`.trim();
              }
            }
          }
          try {
            const ctrl = await ensureKotakPosController();
            if (ctrl && typeof ctrl.syncKotakPosActiveCharacter === 'function') {
              ctrl.syncKotakPosActiveCharacter(verifiedAuthChar, liveAuthUser);
            }
            if (ctrl && typeof ctrl.openKotakPos === 'function') {
              const resolvedChar = verifiedAuthChar || activeCharacterKey || explicitChar || null;
              ctrl.openKotakPos(normalizedOrigin || ownerUniverseId, resolvedChar, initialTab || 'inbox', prefillOptions || null);
            }
          } catch (err) {
            console.error('[KotakPos] Failed to load/open controller:', err);
            const inboxGridEl = document.getElementById('mailbox-inbox-grid');
            if (inboxGridEl) {
              inboxGridEl.innerHTML = `<div style="grid-column:1/-1; padding:1.5rem; border-radius:16px; background:rgba(244,63,94,0.16); border:1px solid rgba(251,113,133,0.45); color:#fecdd3; text-align:center;">⚠️ Gagal memuat sistem Kotak Pos: ${String(err?.message || 'Error modul')}. Klik Kembali untuk pulang ke universe.</div>`;
            }
            const retBtn = document.getElementById('btn-mailbox-return-univ');
            if (retBtn && !retBtn.dataset.fallbackBound) {
              retBtn.dataset.fallbackBound = '1';
              retBtn.addEventListener('click', () => {
                if (viewKp) {
                  viewKp.classList.remove('active');
                  viewKp.setAttribute('aria-hidden', 'true');
                }
              });
            }
          }
        },
        onNavigateShadowGazebo: async () => {
          const ctrl = await ensureShadowGazeboController();
          if (ctrl && typeof ctrl.openShadowGazebo === 'function') {
            ctrl.openShadowGazebo();
          }
        },
        onNavigateShadowGarden: async () => {
          const ctrl = await ensureShadowGardenController();
          if (ctrl && typeof ctrl.showShadowGardenView === 'function') {
            ctrl.showShadowGardenView();
          }
        },
        onNavigateShadowArtGallery: async () => {
          const ctrl = await ensureShadowArtGalleryController();
          if (ctrl && typeof ctrl.showShadowArtGalleryView === 'function') {
            ctrl.showShadowArtGalleryView();
          }
        },
        onNavigateShadowCrystalTower: async () => {
          if (window.universesController?.openEclipseSanctuary) {
            window.universesController.openEclipseSanctuary();
          }
        },
        onNavigateStories: async (fromView) => {
          const ctrl = await ensureStoriesController();
          if (ctrl && typeof ctrl.openOurStories === 'function') ctrl.openOurStories(fromView || 'view-private-universe');
        },
        onNavigateStoryWorkspace: async (fromView, mode = 'editor', storyId = null) => {
          const ctrl = await ensureStoriesController();
          if (ctrl && typeof ctrl.openWorkspace === 'function') ctrl.openWorkspace(mode, storyId);
        },
        onSwitchCharacter: (charKey) => {
          if (charKey && CHARACTERS[charKey]) {
            selectCharacter(charKey);
          } else {
            returnToSelection();
          }
        },
        onLogout: handleLogout
      });
      return window.universesController;
    }));
}

export async function ensureOrbitController() {
  if (window.orbitController) return window.orbitController;
  if (!controllerPromises.orbit) {
    controllerPromises.orbit = import('./orbit_view.js').then(({ initOrbitView }) => {
      window.orbitController = initOrbitView({
        onShowToast: showToast,
        onTriggerSparkle: (x, y) => {
          if (typeof window.triggerSparkleBurst === 'function') {
            window.triggerSparkleBurst(x, y);
          }
        }
      });
      return window.orbitController;
    });
  }
  return controllerPromises.orbit;
}

export async function ensureMomentsController() {
  if (window.momentsController) return window.momentsController;
  if (!controllerPromises.moments) {
    controllerPromises.moments = import('./moments_view.js').then(({ initMomentsView }) => {
      window.momentsController = initMomentsView({
        onShowToast: showToast,
        onTriggerSparkle: (x, y) => {
          if (typeof window.triggerSparkleBurst === 'function') {
            window.triggerSparkleBurst(x, y);
          }
        }
      });
      return window.momentsController;
    });
  }
  return controllerPromises.moments;
}

export async function ensurePhotoboothController() {
  if (window.photoboothController) return window.photoboothController;
  if (!controllerPromises.photobooth) {
    controllerPromises.photobooth = import('./photobooth_view.js').then(({ initPhotoboothView }) => {
      window.photoboothController = initPhotoboothView({
        onShowToast: showToast,
        onTriggerSparkle: (x, y) => {
          if (typeof window.triggerSparkleBurst === 'function') {
            window.triggerSparkleBurst(x, y);
          }
        }
      });
      return window.photoboothController;
    });
  }
  return controllerPromises.photobooth;
}

export async function ensureStoriesController() {
  if (window.storiesController) return window.storiesController;
  if (!controllerPromises.stories) {
    controllerPromises.stories = import('./stories_view.js').then(({ initStoriesView }) => {
      window.storiesController = initStoriesView({
        onShowToast: showToast,
        onTriggerSparkle: (x, y) => {
          if (typeof window.triggerSparkleBurst === 'function') {
            window.triggerSparkleBurst(x, y);
          }
        },
        onNavigateBack: async () => {
          const ctrl = await ensureUniversesController();
          if (ctrl && typeof ctrl.showUniversesStage === 'function') {
            ctrl.showUniversesStage();
          }
        }
      });
      const activeChar = activeCharacterKey || (auth?.currentUser ? identifyUserCharacter(auth.currentUser) : null);
      const activeUser = currentAuthenticatedUser || auth?.currentUser || null;
      if (activeChar) {
        window.storiesController.syncActiveUser(activeChar, activeUser);
      }
      return window.storiesController;
    });
  }
  return controllerPromises.stories;
}

export async function ensureMessagesController() {
  if (window.messagesController) return window.messagesController;
  if (!controllerPromises.messages) {
    controllerPromises.messages = import('./messages_view.js').then(({ initMessagesView }) => {
      window.messagesController = initMessagesView({
        onShowToast: showToast,
        onTriggerSparkle: (x, y) => {
          if (typeof window.triggerSparkleBurst === 'function') {
            window.triggerSparkleBurst(x, y);
          }
        }
      });
      return window.messagesController;
    });
  }
  return controllerPromises.messages;
}

export async function ensureGamesController() {
  if (window.gamesController) return window.gamesController;
  if (!controllerPromises.games) {
    controllerPromises.games = import('./games_view.js').then(({ initGamesView }) => {
      window.gamesController = initGamesView({
        onShowToast: showToast,
        onNavigateFeature: async (target) => {
          if (target === 'messages') {
            const ctrl = await ensureMessagesController();
            if (ctrl && typeof ctrl.openMessages === 'function') ctrl.openMessages('view-games', activeCharacterKey);
          } else if (target === 'photobooth') {
            const ctrl = await ensurePhotoboothController();
            if (ctrl && typeof ctrl.openPhotobooth === 'function') ctrl.openPhotobooth('view-games', activeCharacterKey);
          } else if (target === 'stories') {
            const ctrl = await ensureStoriesController();
            if (ctrl && typeof ctrl.openOurStories === 'function') ctrl.openOurStories();
          } else if (target === 'orbit') {
            const ctrl = await ensureOrbitController();
            if (ctrl && typeof ctrl.openOrbit === 'function') ctrl.openOrbit('view-games');
          }
        }
      });
      return window.gamesController;
    });
  }
  return controllerPromises.games;
}

export async function ensureStarMessagesController() {
  if (window.starMessagesController) return window.starMessagesController;
  if (!controllerPromises.starMessages) {
    controllerPromises.starMessages = import('./star_messages_view.js').then(({ initStarMessagesView }) => {
      window.starMessagesController = initStarMessagesView({
        onShowToast: showToast,
        onTriggerSparkle: (x, y) => {
          if (typeof window.triggerSparkleBurst === 'function') {
            window.triggerSparkleBurst(x, y);
          }
        },
        onNavigateBack: async (originUniverse) => {
          await navigateBackToVerifiedUniverse(originUniverse);
        }
      });
      return window.starMessagesController;
    });
  }
  return controllerPromises.starMessages;
}

export async function ensureKotakPosController() {
  if (window.kotakPosController) return window.kotakPosController;
  if (!controllerPromises.kotakPos) {
    controllerPromises.kotakPos = import('./mailbox_view.js').then(({ initKotakPosView }) => {
      window.kotakPosController = initKotakPosView({
        onShowToast: showToast,
        onTriggerSparkle: (x, y) => {
          if (typeof window.triggerSparkleBurst === 'function') {
            window.triggerSparkleBurst(x, y);
          }
        },
        onNavigateBack: async (originUniverse) => {
          await navigateBackToVerifiedUniverse(originUniverse);
        }
      });
      return window.kotakPosController;
    });
  }
  return controllerPromises.kotakPos;
}
if (typeof window !== 'undefined') {
  window.ensureKotakPosController = ensureKotakPosController;
}

export async function ensureShadowGazeboController() {
  if (window.shadowGazeboController) return window.shadowGazeboController;
  if (!controllerPromises.shadowGazebo) {
    controllerPromises.shadowGazebo = import('./shadow_gazebo_view.js').then(({ initShadowGazeboView }) => {
      window.shadowGazeboController = initShadowGazeboView({
        onShowToast: showToast,
        onTriggerSparkle: (x, y) => {
          if (typeof window.triggerSparkleBurst === 'function') {
            window.triggerSparkleBurst(x, y);
          }
        },
        onNavigateBack: async () => {
          const univCtrl = await ensureUniversesController();
          if (univCtrl) {
            univCtrl.openShadowWorld();
          }
        },
        onNavigateStoryWorkspace: async (fromView, mode = 'editor', storyId = null) => {
          const ctrl = await ensureStoriesController();
          if (ctrl && typeof ctrl.openWorkspace === 'function') {
            ctrl.openWorkspace(mode, storyId);
          }
        }
      });
      return window.shadowGazeboController;
    });
  }
  return controllerPromises.shadowGazebo;
}

export async function ensureShadowGardenController() {
  if (window.shadowGardenController) return window.shadowGardenController;
  if (!controllerPromises.shadowGarden) {
    controllerPromises.shadowGarden = import('./shadow_garden_view.js').then(({ initShadowGardenView, showShadowGardenView }) => {
      initShadowGardenView({
        onShowToast: showToast,
        onTriggerSparkle: (x, y) => {
          if (typeof window.triggerSparkleBurst === 'function') {
            window.triggerSparkleBurst(x, y);
          }
        },
        onReturnToUniverse: async () => {
          const univCtrl = await ensureUniversesController();
          if (univCtrl) {
            univCtrl.openShadowWorld();
          }
        }
      });
      window.shadowGardenController = { showShadowGardenView };
      return window.shadowGardenController;
    });
  }
  return controllerPromises.shadowGarden;
}

export async function ensureShadowArtGalleryController() {
  if (window.shadowArtGalleryController) return window.shadowArtGalleryController;
  if (!controllerPromises.shadowArtGallery) {
    controllerPromises.shadowArtGallery = import('./shadow_art_gallery_view.js').then(({ initShadowArtGalleryView }) => {
      window.shadowArtGalleryController = initShadowArtGalleryView({
        onShowToast: showToast,
        onTriggerSparkle: (x, y) => {
          if (typeof window.triggerSparkleBurst === 'function') {
            window.triggerSparkleBurst(x, y);
          }
        },
        onNavigateBack: async () => {
          const univCtrl = await ensureUniversesController();
          if (univCtrl) {
            univCtrl.openShadowWorld();
          }
        }
      });
      return window.shadowArtGalleryController;
    });
  }
  return controllerPromises.shadowArtGallery;
}

export async function ensureShadowCrystalTowerController() {
  if (window.shadowCrystalTowerController) return window.shadowCrystalTowerController;
  if (!controllerPromises.shadowCrystalTower) {
    controllerPromises.shadowCrystalTower = import('./shadow_crystal_tower_view.js').then(({ initShadowCrystalTowerView }) => {
      window.shadowCrystalTowerController = initShadowCrystalTowerView({
        onShowToast: showToast,
        onTriggerSparkle: (x, y) => {
          if (typeof window.triggerSparkleBurst === 'function') {
            window.triggerSparkleBurst(x, y);
          }
        },
        onNavigateBack: async () => {
          const univCtrl = await ensureUniversesController();
          if (univCtrl) {
            univCtrl.openShadowWorld();
          }
        },
        onNavigateOrbit: async (fromView) => {
          const orbitCtrl = await ensureOrbitController();
          if (orbitCtrl && typeof orbitCtrl.openOrbit === 'function') {
            orbitCtrl.openOrbit(fromView || 'view-shadow-world');
          }
        }
      });
      return window.shadowCrystalTowerController;
    });
  }
  return controllerPromises.shadowCrystalTower;
}

// Initialize Application
function initApp() {
  try {
    if (typeof window !== 'undefined') {
      window.ensureUniverseRulesInitialized = ensureUniverseRulesInitialized;
    }
    setupEventListeners();
    initAuthObserver();
  } catch (initErr) {
    console.error('Gagal menginisialisasi aplikasi:', initErr);
    showToast('Kendala ringan saat memuat antarmuka ✧');
  }

  // Non-blocking UI ready immediately
  hideInitialLoader();

  if (typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(() => {
      initStarsCanvas();
      setTimeout(initDeferredGlobalModules, 800);
    });
  } else {
    initStarsCanvas();
    setTimeout(initDeferredGlobalModules, 800);
  }

  // Setup entrance button on Selection page (strictly protected by authentication guard)
  const btnGotoUniverses = document.getElementById('btn-goto-universes-preview');
  if (btnGotoUniverses) {
    btnGotoUniverses.addEventListener('click', async () => {
      if (!currentAuthenticatedUser) {
        showToast('🔒 Silakan pilih karakter dan login terlebih dahulu untuk mengakses Our Little Universe ✧');
        const selStage = document.getElementById('character-selection-stage');
        if (selStage) selStage.scrollIntoView({ behavior: 'smooth' });
        return;
      }
      await Promise.all([ensureUniverseRulesInitialized(), ensureUniversesController()]);
      showUniversesView();
    });
  }

  const btnGotoPhotobooth = document.getElementById('btn-goto-photobooth-preview');
  if (btnGotoPhotobooth) {
    btnGotoPhotobooth.addEventListener('click', async () => {
      const ctrl = await ensurePhotoboothController();
      if (ctrl && typeof ctrl.openPhotobooth === 'function') {
        ctrl.openPhotobooth('view-selection', activeCharacterKey);
      }
    });
  }

  const univBrandLogo = document.getElementById('univ-brand-logo');
  if (univBrandLogo) {
    univBrandLogo.addEventListener('click', (e) => {
      e.preventDefault();
      showToast('✧ Our Little Universe: Tiga dunia, satu langit persahabatan ✧');
    });
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('hashchange', () => {
      void verifyAndHandleSpecialBirthdayRoute();
    });
    window.__oluAppInitialized = true;
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}


// Setup Firebase Authentication State Observer
function initAuthObserver() {
  if (!auth) {
    console.info('Firebase Auth belum diinisialisasi (menunggu kredensial .env).');
    return;
  }

  onAuthStateChanged(auth, async (user) => {
    hasResolvedInitialAuth = true;
    currentAuthenticatedUser = user;

    // Never interfere while handleLoginSubmit is orchestrating authentication & entry
    if (isSubmitting) {
      return;
    }

    if (user) {
      if (typeof user.getIdToken === 'function') {
        user.getIdToken(false).catch((refreshErr) => {
          console.warn('Notice refreshing session ID token:', refreshErr);
        });
      }

      console.log('Firebase Auth session aktif:', user.email, user.uid, 'emailVerified:', user.emailVerified);

      // Verify the character strictly from the user's UID (Single Source of Truth)
      const verifiedCtx = resolveVerifiedUniverseContext(user);
      const verifiedChar = verifiedCtx?.charKey || null;
      if (!verifiedChar || !verifiedCtx) {
        console.warn('User UID tidak terdaftar sebagai karakter resmi:', user.uid);
        clearTabUniverseSession();
        await logoutFirebase();
        lockdownPrivateUniverse();
        hideInitialLoader();
        return;
      }

      // If user is currently switching character on login screen, skip session lockdown race
      if (isSwitchingLoginCharacter) {
        hideInitialLoader();
        return;
      }

      // Check strict authorization before proceeding
      const check = verifyCharacterAuthorization(user, verifiedChar);
      if (!check.authorized) {
        clearTabUniverseSession();
        await logoutFirebase();
        currentAuthenticatedUser = null;
        activeCharacterKey = null;
        window.activeCharacterKey = null;
        if (window.kotakPosController?.syncKotakPosActiveCharacter) {
          window.kotakPosController.syncKotakPosActiveCharacter(null, null);
        }
        lockdownPrivateUniverse();
        hideInitialLoader();
        return;
      }

      // If user is on the login view:
      if (viewLogin?.classList.contains('active') && activeCharacterKey) {
        const normSelected = normalizeCanonicalCharacterKey(activeCharacterKey) || activeCharacterKey;
        if (normSelected !== verifiedChar) {
          console.warn(`Sesi aktif (${verifiedChar}) tidak cocok dengan karakter yang dipilih (${normSelected}). Mengakhiri sesi lama...`);
          clearTabUniverseSession();
          suppressNextSignedOutLockdown = true;
          isSwitchingLoginCharacter = true;
          try {
            await logoutFirebase();
          } finally {
            isSwitchingLoginCharacter = false;
          }
          currentAuthenticatedUser = null;
          hideInitialLoader();
          return;
        }
        // Restored session matches selected login character -> enter own verified universe automatically
        saveTabUniverseSession(user, { mode: 'own', charKey: verifiedChar, targetUniverseId: verifiedCtx.universeId });
        await renderPrivateUniverse(user, check.characterConfig, true);
        hideInitialLoader();
        return;
      }

      activeCharacterKey = verifiedChar;
      window.activeCharacterKey = verifiedChar;
      if (!syncedProfileUids.has(user.uid)) {
        syncedProfileUids.add(user.uid);
        dbSyncUserProfile(user, verifiedChar).catch((e) => console.warn('User profile sync notice:', e));
      }
      if (!migratedStateUids.has(user.uid)) {
        migratedStateUids.add(user.uid);
        dbMigrateUniverseState(user).catch((e) => console.warn('Universe state migration notice:', e));
      }
      if (window.universesController?.syncUniverseStateActiveCharacter) {
        window.universesController.syncUniverseStateActiveCharacter(verifiedChar, user);
      }
      if (window.kotakPosController?.syncKotakPosActiveCharacter) {
        window.kotakPosController.syncKotakPosActiveCharacter(verifiedChar, user);
      }
      if (window.messagesController?.syncMessagesActiveCharacter) {
        window.messagesController.syncMessagesActiveCharacter(verifiedChar);
      }

      // Restore session after browser reload ONLY when UID-bound tab session matches authenticated user
      const savedTabSession = readTabUniverseSession(user);
      const savedMailboxSession = readVerifiedMailboxSession(user);
      if (!isAnyActiveProtectedOrLoginView()) {
        if (savedTabSession?.mode === 'own') {
          await renderPrivateUniverse(user, check.characterConfig, true);
        } else if (savedTabSession?.mode === 'hub') {
          await renderPrivateUniverse(user, check.characterConfig, false);
        } else if (savedTabSession?.mode === 'visit' && savedTabSession.targetUniverseId) {
          const hubOk = await renderPrivateUniverse(user, check.characterConfig, false);
          if (hubOk && window.universesController?.openUniverseById) {
            await window.universesController.openUniverseById(savedTabSession.targetUniverseId, user);
          }
        } else if (savedMailboxSession) {
          await renderPrivateUniverse(user, check.characterConfig, true);
        } else if (viewSelection) {
          viewSelection.classList.add('active');
          viewSelection.setAttribute('aria-hidden', 'false');
        }

        // If user refreshed while inside Kotak Pos, reopen Kotak Pos with verified owner identity, theme, origin & tab
        if (savedMailboxSession) {
          const kpCtrl = await ensureKotakPosController();
          if (kpCtrl) {
            kpCtrl.syncKotakPosActiveCharacter?.(verifiedChar, user);
            kpCtrl.openKotakPos?.(savedMailboxSession.originUniverse, verifiedChar, savedMailboxSession.tab);
          }
        }
      }
      hideInitialLoader();
      void verifyAndHandleSpecialBirthdayRoute(user);
      return;
    }

    // Signed-out state (!user)
    if (suppressNextSignedOutLockdown) {
      suppressNextSignedOutLockdown = false;
      hideInitialLoader();
      void verifyAndHandleSpecialBirthdayRoute(user);
      return;
    }

    clearTabUniverseSession();
    if (lazyModuleCache.universeRules) {
      lazyModuleCache.universeRules.then((m) => m.clearUniverseRulesCache?.()).catch(() => { });
    }

    if (!isPreviewingUniverses && !isSwitchingLoginCharacter) {
      if (window.kotakPosController?.syncKotakPosActiveCharacter) {
        window.kotakPosController.syncKotakPosActiveCharacter(null, null);
      }
      if ((viewLogin?.classList.contains('active') || pendingSelectCharacterKey) && activeCharacterKey) {
        // Stay on active character login screen if session expired before entering
      } else {
        activeCharacterKey = null;
        lockdownPrivateUniverse();
      }
    }
    hideInitialLoader();
    void verifyAndHandleSpecialBirthdayRoute(null);
  });
}

// Setup UI Interaction Events
function setupEventListeners() {
  // Character Card Selection (delegation + direct support so cards always respond)
  const cardsGrid = document.querySelector('.character-cards-grid');
  if (cardsGrid) {
    cardsGrid.addEventListener('click', async (e) => {
      const card = e.target?.closest?.('.character-card[data-character]');
      if (!card) return;
      const charKey = card.getAttribute('data-character');
      if (CHARACTERS[charKey]) {
        await selectCharacter(charKey);
      }
    });
  } else {
    cardButtons.forEach((card) => {
      card.addEventListener('click', async () => {
        const charKey = card.getAttribute('data-character');
        if (CHARACTERS[charKey]) {
          await selectCharacter(charKey);
        }
      });
    });
  }

  // Back Navigation
  if (btnBack) {
    btnBack.addEventListener('click', returnToSelection);
  }
  if (btnSwitchOther) {
    btnSwitchOther.addEventListener('click', returnToSelection);
  }

  // Logout Buttons & Modal Confirmations
  const btnHeaderLogout = document.getElementById('btn-header-logout');
  if (btnHeaderLogout) {
    btnHeaderLogout.addEventListener('click', openLogoutConfirmModal);
  }
  const btnDropLogout = document.getElementById('btn-drop-logout');
  if (btnDropLogout) {
    btnDropLogout.addEventListener('click', openLogoutConfirmModal);
  }
  if (btnLogout) {
    btnLogout.addEventListener('click', openLogoutConfirmModal);
  }
  document.querySelectorAll('.btn-trigger-logout, .univ-header-logout-btn').forEach((btn) => {
    btn.addEventListener('click', openLogoutConfirmModal);
  });

  // Modal Action Buttons
  const btnCancelLogout = document.getElementById('btn-cancel-logout');
  if (btnCancelLogout) {
    btnCancelLogout.addEventListener('click', closeLogoutConfirmModal);
  }
  const btnCloseLogoutModal = document.getElementById('btn-close-logout-modal');
  if (btnCloseLogoutModal) {
    btnCloseLogoutModal.addEventListener('click', closeLogoutConfirmModal);
  }
  const btnConfirmLogout = document.getElementById('btn-confirm-logout');
  if (btnConfirmLogout) {
    btnConfirmLogout.addEventListener('click', performLogout);
  }

  // Backdrop click & Escape key for logout modal
  const modalLogout = document.getElementById('modal-logout-confirm');
  if (modalLogout) {
    modalLogout.addEventListener('click', (e) => {
      if (e.target === modalLogout) {
        closeLogoutConfirmModal();
      }
    });
  }
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const modal = document.getElementById('modal-logout-confirm');
      if (modal && modal.style.display === 'flex') {
        closeLogoutConfirmModal();
      }
    }
  });

  // Password Visibility Toggle
  if (btnTogglePassword && passwordInput) {
    btnTogglePassword.addEventListener('click', togglePasswordVisibility);
  }

  // Login Form Submission
  if (loginForm) {
    loginForm.addEventListener('submit', handleLoginSubmit);
  }

  // Interactive Theme Orb
  if (themeOrb) {
    themeOrb.addEventListener('click', () => {
      showToast('✧ Cahaya bulan bersinar di Our Little Universe ✧');
      triggerSparkleBurst(window.innerWidth - 60, 60);
    });
  }

  // Clear feedback on typing
  if (passwordInput) {
    passwordInput.addEventListener('input', clearFeedback);
  }
  if (emailInput) {
    emailInput.addEventListener('input', clearFeedback);
  }
}

function clearFeedback() {
  if (inputFeedback) {
    inputFeedback.textContent = '';
    inputFeedback.className = 'input-feedback-msg';
  }
}

// Select Character & Transition to Login View (or enter universe if already verified for that character)
async function selectCharacter(rawCharKey) {
  const charKey = normalizeCanonicalCharacterKey(rawCharKey) || rawCharKey;
  const char = CHARACTERS[charKey];
  if (!char) return;

  if (activeScreenTimer) {
    clearTimeout(activeScreenTimer);
    activeScreenTimer = null;
  }
  const mySeq = ++transitionSeq;
  isPreviewingUniverses = false;
  pendingSelectCharacterKey = charKey;
  activeCharacterKey = charKey;

  if (!hasResolvedInitialAuth && auth && typeof auth.authStateReady === 'function') {
    setLoaderStatus('Memeriksa sesi...', true);
    try {
      await waitForInitialAuthReady(450);
    } finally {
      hideInitialLoader();
    }
    if (mySeq !== transitionSeq) {
      if (pendingSelectCharacterKey === charKey) pendingSelectCharacterKey = null;
      return;
    }
    activeCharacterKey = charKey;
  }

  // 1. Strict Session Verification: Check current Firebase Auth user immediately (never block card click on slow network)
  const existingUser = auth?.currentUser || currentAuthenticatedUser;
  if (existingUser) {
    const existingCtx = resolveVerifiedUniverseContext(existingUser);
    const existingChar = existingCtx?.charKey || null;
    if (existingChar === charKey) {
      const existingAuthCheck = verifyCharacterAuthorization(existingUser, charKey);
      if (existingAuthCheck.authorized) {
        try {
          saveTabUniverseSession(existingUser, { mode: 'own', charKey, targetUniverseId: existingCtx.universeId });
          const entered = await renderPrivateUniverse(existingUser, existingAuthCheck.characterConfig, true);
          if (entered) {
            if (pendingSelectCharacterKey === charKey) pendingSelectCharacterKey = null;
            return;
          }
        } catch (enterErr) {
          console.warn('Notice resuming active session for selected character, falling back to login view:', enterErr);
        }
      }
    } else if (existingChar && existingChar !== charKey) {
      console.warn(`Sesi aktif (${existingChar || existingUser.uid}) bukan ${charKey}. Mengakhiri sesi lama sebelum login ${charKey}...`);
      clearTabUniverseSession();
      suppressNextSignedOutLockdown = true;
      isSwitchingLoginCharacter = true;
      try {
        await logoutFirebase();
      } catch (err) {
        console.warn('Notice logging out mismatched session:', err);
      } finally {
        isSwitchingLoginCharacter = false;
      }
      currentAuthenticatedUser = null;
    }
  }

  if (mySeq !== transitionSeq) {
    if (pendingSelectCharacterKey === charKey) pendingSelectCharacterKey = null;
    return;
  }
  activeCharacterKey = charKey;
  if (pendingSelectCharacterKey === charKey) pendingSelectCharacterKey = null;

  // 2. Prepare Login View for the chosen character
  // Do NOT pre-bind stories active identity before Firebase authentication succeeds
  syncSecondaryCharacterModules(charKey, null, false);

  // Pre-warm universes controller quietly when user enters login screen
  ensureUniversesController().catch((preWarmErr) => {
    console.warn('[AuthFlow Pre-warm] Gagal memuat modul universe:', preWarmErr);
  });
  logAuthStage(1, 'Halaman login terbuka', {
    charKey,
    expectedEmail: CHARACTER_AUTH_RULES[charKey]?.expectedEmail || null,
    universe: char.universe
  });

  if (window.storiesController?.syncActiveUser) {
    window.storiesController.syncActiveUser(null, null);
  }
  if (window.photoboothController?.syncPhotoboothActiveCharacter) {
    window.photoboothController.syncPhotoboothActiveCharacter(charKey, 'session');
  }
  if (window.messagesController?.syncMessagesActiveCharacter) {
    window.messagesController.syncMessagesActiveCharacter(charKey);
  }
  if (window.gamesController?.syncGamesActiveCharacter) {
    window.gamesController.syncGamesActiveCharacter(charKey);
  }
  if (window.kotakPosController?.syncKotakPosActiveCharacter) {
    window.kotakPosController.syncKotakPosActiveCharacter(charKey);
  }

  // Update theme class on body
  document.body.classList.remove('theme-nyanya', 'theme-lala', 'theme-lele', 'theme-abil', 'theme-akhira', 'theme-ela', 'theme-ruben', 'theme-royan');
  document.body.classList.add(char.themeClass);

  // Populate Login Card with Character Data (null-safe)
  if (loginCharImg) {
    loginCharImg.src = char.portrait;
    loginCharImg.alt = `${char.name} - ${char.role}`;
  }
  if (loginCharIcon) loginCharIcon.textContent = char.symbol;
  if (loginCharName) loginCharName.textContent = char.name;
  if (loginCharRole) loginCharRole.textContent = char.role;
  if (loginGreetingName) loginGreetingName.textContent = char.name;

  const loginGreetingSparkle = document.getElementById('login-greeting-sparkle') || document.querySelector('.login-greeting-block .sparkle');
  if (loginGreetingSparkle) {
    loginGreetingSparkle.textContent = char.symbol || '✦';
  }
  if (btnStarIcon) {
    btnStarIcon.textContent = char.symbol || '✦';
  }

  // Prefill Email with expected canonical email
  const authRules = CHARACTER_AUTH_RULES[charKey];
  if (emailInput) {
    emailInput.value = authRules?.expectedEmail || `${charKey}@ourlittleuniverse.com`;
    emailInput.placeholder = 'nama@ourlittleuniverse.com';
  }

  // Reset Password & Feedback
  if (passwordInput) {
    passwordInput.value = '';
    passwordInput.type = 'password';
    updateEyeIcon(false);
  }

  clearFeedback();
  setSubmitLoading(false);

  try {
    window.universeRulesController?.closeAccessGateModal?.();
  } catch (_) { }
  document.querySelectorAll('.ur-dialog-backdrop.open').forEach((el) => {
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
  });

  // Instant atomic view switch (no blank intermediate timer gap)
  if (viewSelection) {
    viewSelection.classList.remove('active');
    viewSelection.setAttribute('aria-hidden', 'true');
  }
  if (viewPrivateUniverse) {
    viewPrivateUniverse.classList.remove('active');
    viewPrivateUniverse.setAttribute('aria-hidden', 'true');
  }
  if (viewLogin) {
    viewLogin.classList.add('active');
    viewLogin.setAttribute('aria-hidden', 'false');
  }

  activeScreenTimer = setTimeout(() => {
    activeScreenTimer = null;
    if (mySeq !== transitionSeq || !viewLogin?.classList.contains('active')) return;
    if (emailInput && !emailInput.value) {
      emailInput.focus();
    } else if (passwordInput) {
      passwordInput.focus();
    }
  }, 120);

  // Sound feedback effect
  playMagicalTone(charKey);
}

// Return to Character Selection View
function returnToSelection() {
  if (isSubmitting) return;

  if (activeScreenTimer) {
    clearTimeout(activeScreenTimer);
    activeScreenTimer = null;
  }
  transitionSeq++;
  isPreviewingUniverses = false;

  try {
    window.universesController?.pauseShadowMusic?.({ silent: true });
    window.universesController?.pauseKidultMusic?.({ silent: true });
    window.universesController?.pauseToYouMusic?.({ silent: true });
    window.universesController?.pauseYawnMusic?.({ silent: true });
    window.universesController?.pausePinwheelMusic?.({ silent: true });
    window.universesController?.pauseUsAgainMusic?.({ silent: true });
    window.universesController?.pauseHotMusic?.({ silent: true });
  } catch (_) { }
  activeCharacterKey = null;
  window.activeCharacterKey = null;
  pendingSelectCharacterKey = null;
  clearTabUniverseSession();

  if (viewLogin) {
    viewLogin.classList.remove('active');
    viewLogin.setAttribute('aria-hidden', 'true');
  }

  if (viewPrivateUniverse) {
    viewPrivateUniverse.classList.remove('active');
    viewPrivateUniverse.setAttribute('aria-hidden', 'true');
  }
  const viewKidult = document.getElementById('view-kidult-world');
  if (viewKidult) {
    viewKidult.classList.remove('active');
    viewKidult.setAttribute('aria-hidden', 'true');
  }
  const viewToYou = document.getElementById('view-toyou-world');
  if (viewToYou) {
    viewToYou.classList.remove('active');
    viewToYou.setAttribute('aria-hidden', 'true');
  }
  const viewShadow = document.getElementById('view-shadow-world');
  if (viewShadow) {
    viewShadow.classList.remove('active');
    viewShadow.setAttribute('aria-hidden', 'true');
  }
  const viewPhotobooth = document.getElementById('view-photobooth');
  if (viewPhotobooth) {
    viewPhotobooth.classList.remove('active');
    viewPhotobooth.setAttribute('aria-hidden', 'true');
  }
  ['view-our-stories', 'view-story-workspace', 'view-story-reading', 'view-messages', 'view-games', 'view-star-messages', 'view-kotak-pos', 'view-shadow-gazebo', 'view-shadow-garden', 'view-moonlight-pond', 'view-shadow-art-gallery', 'view-pinwheel-world', 'view-pinwheel-haven', 'view-yawn-world', 'view-yawn-gazebo', 'view-yawn-cinema', 'view-azure-palace', 'view-ash-world', 'view-dragon-den', 'view-ash-engineering-lab', 'view-usagain-world', 'view-silent-lotus', 'view-hot-world', 'view-hot-gazebo', 'view-moonpetal-manor', 'view-everdream-house', 'view-enchanted-greenhouse', 'view-kidult-gazebo', 'view-toyou-gazebo', 'view-bloom-cottage', 'view-fairy-atelier', 'view-eclipse'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.classList.remove('active');
      el.setAttribute('aria-hidden', 'true');
    }
  });
  safeStopLocalCamera(false);

  try {
    window.universeRulesController?.closeAccessGateModal?.();
  } catch (_) { }
  document.querySelectorAll('.ur-dialog-backdrop.open').forEach((el) => {
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
  });

  // Instant atomic view switch (no blank intermediate timer gap)
  document.body.classList.remove('theme-nyanya', 'theme-lala', 'theme-lele', 'theme-abil', 'theme-akhira', 'theme-ela', 'theme-ruben', 'theme-royan');
  if (viewSelection) {
    viewSelection.classList.add('active');
    viewSelection.setAttribute('aria-hidden', 'false');
  }
}

// Toggle Password Visibility
function togglePasswordVisibility() {
  const isPassword = passwordInput.type === 'password';
  passwordInput.type = isPassword ? 'text' : 'password';
  updateEyeIcon(!isPassword);
}

function updateEyeIcon(isShown) {
  const eyeOpen = btnTogglePassword.querySelector('.eye-open');
  const eyeClosed = btnTogglePassword.querySelector('.eye-closed');
  if (isShown) {
    eyeOpen.classList.add('hidden');
    eyeClosed.classList.remove('hidden');
    btnTogglePassword.setAttribute('aria-label', 'Sembunyikan password');
  } else {
    eyeOpen.classList.remove('hidden');
    eyeClosed.classList.add('hidden');
    btnTogglePassword.setAttribute('aria-label', 'Tampilkan password');
  }
}

// Set Submit Button Loading State
function setSubmitLoading(isLoading) {
  isSubmitting = isLoading;
  if (!btnUniverseSubmit) return;

  btnUniverseSubmit.disabled = isLoading;
  if (emailInput) emailInput.disabled = isLoading;
  if (passwordInput) passwordInput.disabled = isLoading;
  if (btnBack) btnBack.disabled = isLoading;
  if (btnSwitchOther) btnSwitchOther.disabled = isLoading;

  if (isLoading) {
    btnSpinner.classList.remove('hidden');
    btnStarIcon.classList.add('hidden');
    btnSubmitText.textContent = 'Menghubungkan ke Universe...';
  } else {
    btnSpinner.classList.add('hidden');
    btnStarIcon.classList.remove('hidden');
    btnSubmitText.textContent = 'Masuk ke Universe';
  }
}

const SENSITIVE_LOG_KEYS = new Set(['password', 'pwd', 'token', 'idtoken', 'refreshtoken', 'accesstoken', 'credential', 'secret']);
function sanitizeLogMeta(meta = {}) {
  const safe = {};
  if (!meta || typeof meta !== 'object') return safe;
  for (const [k, v] of Object.entries(meta)) {
    if (SENSITIVE_LOG_KEYS.has(String(k).toLowerCase())) continue;
    safe[k] = v;
  }
  return safe;
}

function logAuthStage(stage, summary, meta = {}, isError = false) {
  const safe = sanitizeLogMeta(meta);
  const label = `[AuthFlow ${stage}/10] ${summary}`;
  if (isError) {
    console.error(label, safe);
  } else {
    console.info(label, safe);
  }
}

let lastUniverseOpenError = null;

// Handle Real Firebase Login Submit
async function handleLoginSubmit(e) {
  e.preventDefault();
  if (isSubmitting) return;

  const email = emailInput ? emailInput.value.trim() : '';
  const password = passwordInput ? passwordInput.value : '';

  if (!email) {
    showErrorFeedback('Silakan masukkan email akunmu terlebih dahulu ✧');
    emailInput?.focus();
    return;
  }

  if (!password) {
    showErrorFeedback('Silakan masukkan password akunmu terlebih dahulu ✧');
    passwordInput?.focus();
    return;
  }

  const char = CHARACTERS[activeCharacterKey];
  const charName = char ? char.name : 'Sahabat';
  logAuthStage(2, 'Form login dikirim', { charKey: activeCharacterKey, email });

  // 1. Check if Firebase configuration is active
  if (!isFirebaseConfigured()) {
    logAuthStage(3, 'Konfigurasi Firebase tidak lengkap pada .env', { charKey: activeCharacterKey }, true);
    showErrorFeedback(
      'Konfigurasi Firebase belum terpasang di file .env. Silakan tambahkan VITE_FIREBASE_API_KEY & VITE_FIREBASE_PROJECT_ID terlebih dahulu.'
    );
    showToast('Konfigurasi Firebase belum lengkap ⚠️');
    return;
  }

  setSubmitLoading(true);
  clearFeedback();
  lastUniverseOpenError = null;

  try {
    // 2. Perform authentic Firebase login and strict character validation
    logAuthStage(3, 'Mengirim permintaan ke Firebase Auth', {
      charKey: activeCharacterKey,
      projectId: auth?.app?.options?.projectId || null
    });
    const result = await loginWithFirebase(activeCharacterKey, email, password);

    currentAuthenticatedUser = result.user;
    logAuthStage(4, 'Autentikasi Firebase berhasil', {
      charKey: activeCharacterKey,
      email: result.user?.email || email
    });

    // Strict UID verification: character must strictly match the verified Firebase UID
    const verifiedCtx = resolveVerifiedUniverseContext(result.user);
    const verifiedChar = verifiedCtx?.charKey || null;
    logAuthStage(5, 'UID berhasil diperoleh & dipetakan', {
      uid: result.user?.uid || null,
      verifiedChar,
      universeId: verifiedCtx?.universeId || null
    });
    const expectedUid = CHARACTER_AUTH_RULES[activeCharacterKey]?.expectedUid;
    if (!verifiedChar || !verifiedCtx || verifiedChar !== activeCharacterKey || (expectedUid && result.user.uid !== expectedUid)) {
      await logoutFirebase();
      currentAuthenticatedUser = null;
      clearTabUniverseSession();
      const mismatchErr = new Error(`Kredensial yang dimasukkan bukan milik ${charName}.`);
      mismatchErr.code = 'auth/character-uid-mismatch';
      throw mismatchErr;
    }

    activeCharacterKey = verifiedChar;
    window.activeCharacterKey = verifiedChar;
    saveTabUniverseSession(result.user, { mode: 'own', charKey: verifiedChar, targetUniverseId: verifiedCtx.universeId });

    logAuthStage(6, 'Memuat dan menyinkronkan profil pengguna', {
      uid: result.user.uid,
      charKey: verifiedChar
    });
    if (!syncedProfileUids.has(result.user.uid)) {
      syncedProfileUids.add(result.user.uid);
      dbSyncUserProfile(result.user, verifiedChar).catch((profileErr) => {
        console.warn('[AuthFlow 6/10] Notice sinkronisasi profil Firestore:', profileErr?.code || '', profileErr?.message || profileErr);
      });
    }
    if (!migratedStateUids.has(result.user.uid)) {
      migratedStateUids.add(result.user.uid);
      dbMigrateUniverseState(result.user).catch((migErr) => {
        console.warn('[AuthFlow 6/10] Notice migrasi state universe:', migErr?.code || '', migErr?.message || migErr);
      });
    }

    // Success feedback
    inputFeedback.textContent = '✦ Kredensial terverifikasi! Membuka gerbang universe... ✦';
    inputFeedback.className = 'input-feedback-msg success';

    showToast(`Selamat datang di Universe ${charName}! ✨`);
    triggerSparkleBurst(window.innerWidth / 2, window.innerHeight / 2);

    // Immediately enter verified universe (keep #view-login visible if opening fails)
    const entered = await renderPrivateUniverse(result.user, result.characterConfig, true);
    if (!entered) {
      const detailMsg = lastUniverseOpenError?.message
        || `Gagal membuka Universe ${charName}. Silakan coba lagi.`;
      const failErr = new Error(detailMsg);
      if (lastUniverseOpenError?.code) failErr.code = lastUniverseOpenError.code;
      throw failErr;
    }

  } catch (error) {
    logAuthStage(4, 'Autentikasi atau pembukaan universe gagal', {
      charKey: activeCharacterKey,
      code: error?.code || lastUniverseOpenError?.code || 'unknown',
      message: error?.message || String(error)
    }, true);
    if (error.code) {
      console.warn(`[Firebase Auth Error Details] code: ${error.code}, message: ${error.message}`, error.customData || '');
    }

    const friendlyMsg = mapFirebaseError(error);
    showErrorFeedback(friendlyMsg);
    showToast('Akses masuk belum berhasil ✧');
  } finally {
    setSubmitLoading(false);
  }
}

// Translate and Map Firebase Authentication Errors to Friendly Indonesian (preserving error.code)
function formatWithCode(message, code) {
  return code ? `${message} (${code})` : message;
}

function mapFirebaseError(error) {
  if (!error) return 'Terjadi kesalahan saat masuk. Silakan coba lagi.';

  const code = error.code || '';

  // Preserve custom validation messages while keeping any attached error.code visible
  if (error.message && (
    error.message.startsWith('Akses ditolak:') ||
    error.message.startsWith('Konfigurasi') ||
    error.message.startsWith('Kredensial') ||
    error.message.startsWith('Silakan') ||
    error.message.startsWith('Pilihan') ||
    error.message.startsWith('Tidak ada') ||
    error.message.startsWith('Gagal memuat') ||
    error.message.startsWith('Gagal membuka')
  )) {
    return formatWithCode(error.message, code);
  }

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return formatWithCode('Email atau password tidak sesuai. Pastikan akun dan sandi sudah benar ✧', code);
    case 'auth/invalid-email':
      return formatWithCode('Format email tidak valid. Silakan periksa kembali format alamat email Anda.', code);
    case 'auth/user-disabled':
      return formatWithCode('Akun ini telah dinonaktifkan oleh administrator.', code);
    case 'auth/too-many-requests':
      return formatWithCode('Terlalu banyak percobaan masuk yang gagal. Akses ditangguhkan sementara demi keamanan.', code);
    case 'auth/network-request-failed':
      return formatWithCode('Gagal terhubung ke server Firebase. Pastikan perangkat Anda terhubung ke internet.', code);
    case 'auth/unauthorized-domain':
      return formatWithCode('Domain atau alamat host saat ini belum terdaftar di Firebase Authorized Domains.', code);
    case 'auth/api-key-not-valid':
    case 'auth/invalid-api-key':
      return formatWithCode('Kunci API Firebase tidak valid atau dibatasi. Silakan periksa pengaturan Google Cloud Console.', code);
    case 'auth/operation-not-allowed':
      return formatWithCode('Metode login Email/Password belum diaktifkan di Firebase Console.', code);
    case 'auth/internal-error':
      return formatWithCode('Terjadi kendala internal pada server autentikasi. Silakan coba sesaat lagi.', code);
    default:
      return formatWithCode(error.message || 'Gagal memverifikasi akun ke universe. Silakan periksa kembali kredensial.', code);
  }
}

function showErrorFeedback(message) {
  if (inputFeedback) {
    inputFeedback.textContent = message;
    inputFeedback.className = 'input-feedback-msg error';
  }
}

// Render, Guard and Show Universe Selection Screen
async function renderPrivateUniverse(user, characterConfig, autoOpenOwnWorld = false) {
  if (!user || !user.uid) {
    lastUniverseOpenError = { code: 'auth/missing-uid', message: 'Akses ditolak: Sesi UID pengguna tidak tersedia.' };
    logAuthStage(7, 'Gagal verifikasi universe: user/UID kosong', {}, true);
    lockdownPrivateUniverse();
    return false;
  }

  // CRITICAL: ALWAYS verify the canonical character & universe strictly from verified Firebase UID (Single Source of Truth)
  const verifiedCtx = resolveVerifiedUniverseContext(user);
  const charId = verifiedCtx?.charKey || null;

  const validUniverses = {
    nyanya: 'KIDULT',
    lala: 'TO YOU',
    lele: 'SHADOW',
    abil: 'PINWHEEL',
    akhira: 'YAWN',
    ela: 'US AGAIN',
    ruben: 'ASH',
    royan: 'HOT'
  };

  if (!charId || !verifiedCtx || !validUniverses[charId]) {
    lastUniverseOpenError = { code: 'auth/unmapped-universe-owner', message: 'Akses ditolak: Akun tidak memiliki universe yang sah.' };
    logAuthStage(7, 'Karakter tidak terdaftar sebagai pemilik universe', { uid: user.uid, charId }, true);
    showToast('⚠️ Akun ini tidak terdaftar sebagai pemilik universe yang sah.');
    showErrorFeedback(`${lastUniverseOpenError.message} (${lastUniverseOpenError.code})`);
    lockdownPrivateUniverse();
    return false;
  }

  logAuthStage(7, 'Universe & kepemilikan terverifikasi', { uid: user.uid, charId, universe: validUniverses[charId] });

  currentAuthenticatedUser = user;
  activeCharacterKey = charId;
  window.activeCharacterKey = charId;
  const char = CHARACTERS[charId] || CHARACTER_AUTH_RULES[charId] || characterConfig;

  let univCtrl = null;
  try {
    univCtrl = await ensureUniversesController();
    logAuthStage(8, 'Controller & data universe berhasil dimuat', { charId, hasController: Boolean(univCtrl) });
  } catch (ctrlErr) {
    const errCode = ctrlErr?.code || 'controller/init-failed';
    const errDetail = ctrlErr?.message || 'Error inisialisasi modul universe';
    lastUniverseOpenError = {
      code: errCode,
      message: `Gagal memuat controller universe ${char?.name || charId}: ${errDetail}`
    };
    logAuthStage(8, 'Gagal memuat universes controller', { charId, code: errCode, message: errDetail }, true);
    showErrorFeedback(`${lastUniverseOpenError.message} (${errCode})`);
    return false;
  }

  // Set theme on body
  document.body.classList.remove('theme-nyanya', 'theme-lala', 'theme-lele', 'theme-abil', 'theme-akhira', 'theme-ela', 'theme-ruben', 'theme-royan');
  document.body.classList.add(char.themeClass);

  // Populate private header & user metadata
  if (privateUniverseTitle) privateUniverseTitle.textContent = `UNIVERSE ${char.universe}`;
  if (privateUserName) privateUserName.textContent = char.name;
  if (privateUserRole) privateUserRole.textContent = char.role;
  if (privateWelcomeSymbol) privateWelcomeSymbol.textContent = char.symbol;
  if (privateWelcomeHeading) privateWelcomeHeading.textContent = `Selamat Datang di Universe ${char.universe}`;

  // Populate audit information
  if (auditCharacterName) auditCharacterName.textContent = `${char.name} (${char.role})`;
  if (auditEmail) auditEmail.textContent = user.email || '-';
  if (auditUid) auditUid.textContent = user.uid || '-';
  if (auditUniverse) auditUniverse.textContent = char.universe;

  // Sync controllers AFTER universesController exists (so activeAuthUser is guaranteed set before enterProtectedUniverse)
  if (univCtrl && typeof univCtrl.syncUniverseStateActiveCharacter === 'function') {
    univCtrl.syncUniverseStateActiveCharacter(charId, user);
  } else if (univCtrl && typeof univCtrl.updateUserProfile === 'function') {
    univCtrl.updateUserProfile(charId, user);
  }

  try {
    window.birthdayWorkshopController?.syncAuthorVisibility?.();
  } catch (_) { }

  // Defer secondary module hydration cleanly off the critical navigation transition
  startMomentsFirebaseSyncDeferred();
  syncSecondaryCharacterModules(charId, user, true);
  if (window.storiesController?.syncActiveUser) {
    window.storiesController.syncActiveUser(charId, user);
  }
  if (window.photoboothController?.syncPhotoboothActiveCharacter) {
    window.photoboothController.syncPhotoboothActiveCharacter(charId, 'firebase');
  }
  if (window.messagesController?.syncMessagesActiveCharacter) {
    window.messagesController.syncMessagesActiveCharacter(charId);
  }
  if (window.gamesController?.syncGamesActiveCharacter) {
    window.gamesController.syncGamesActiveCharacter(charId);
  }
  if (window.starMessagesController?.syncStarMessagesActiveCharacter) {
    window.starMessagesController.syncStarMessagesActiveCharacter(charId, user);
  }
  if (window.kotakPosController?.syncKotakPosActiveCharacter) {
    window.kotakPosController.syncKotakPosActiveCharacter(charId, user);
  }

  // Switch Views: Hide selection, login, and secondary feature views
  if (viewSelection) {
    viewSelection.classList.remove('active');
    viewSelection.setAttribute('aria-hidden', 'true');
  }
  if (viewLogin) {
    viewLogin.classList.remove('active');
    viewLogin.setAttribute('aria-hidden', 'true');
  }

  ['view-orbit', 'view-moments', 'view-photobooth', 'view-our-stories', 'view-story-workspace', 'view-story-reading', 'view-messages', 'view-games', 'view-star-messages', 'view-kotak-pos', 'view-shadow-gazebo', 'view-shadow-garden', 'view-moonlight-pond', 'view-shadow-art-gallery'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.classList.remove('active');
      el.setAttribute('aria-hidden', 'true');
    }
  });

  // Automatic Post-Login Redirect: Await opening user's own universe deterministically
  if (autoOpenOwnWorld && univCtrl) {
    logAuthStage(9, 'Memulai navigasi ke universe', { charId, universe: validUniverses[charId] });
    let openResult = false;
    try {
      if (charId === 'nyanya' && typeof univCtrl.openKidultWorld === 'function') {
        openResult = await univCtrl.openKidultWorld();
      } else if (charId === 'lala' && typeof univCtrl.openToYouWorld === 'function') {
        openResult = await univCtrl.openToYouWorld();
      } else if (charId === 'lele' && typeof univCtrl.openShadowWorld === 'function') {
        openResult = await univCtrl.openShadowWorld();
      } else if ((charId === 'abil' || charId === 'syma') && typeof univCtrl.openPinwheelWorld === 'function') {
        openResult = await univCtrl.openPinwheelWorld();
      } else if (charId === 'akhira' && typeof univCtrl.openYawnWorld === 'function') {
        openResult = await univCtrl.openYawnWorld();
      } else if (charId === 'ruben' && typeof univCtrl.openAshWorld === 'function') {
        openResult = await univCtrl.openAshWorld();
      } else if (charId === 'ela' && typeof univCtrl.openUsAgainWorld === 'function') {
        openResult = await univCtrl.openUsAgainWorld();
      } else if (charId === 'royan' && typeof univCtrl.openHotWorld === 'function') {
        openResult = await univCtrl.openHotWorld();
      }
    } catch (openErr) {
      lastUniverseOpenError = {
        code: openErr?.code || 'universe/open-error',
        message: `Gagal membuka Universe ${char?.name || charId}: ${openErr?.message || String(openErr)}`
      };
      logAuthStage(9, 'Gagal saat membuka tampilan universe', { charId, code: lastUniverseOpenError.code, message: lastUniverseOpenError.message }, true);
      return false;
    }
    if (openResult !== false) {
      saveTabUniverseSession(user, { mode: 'own', charKey: charId, targetUniverseId: verifiedCtx.universeId });
      logAuthStage(10, 'Universe berhasil ditampilkan', { charId, universe: validUniverses[charId] });
      void verifyAndHandleSpecialBirthdayRoute(user);
      return true;
    }
    lastUniverseOpenError = {
      code: 'universe/open-denied',
      message: `Gagal membuka Universe ${validUniverses[charId]} milik ${char?.name || charId}.`
    };
    logAuthStage(9, 'Pembukaan universe milik sendiri mengembalikan false', { charId, universe: validUniverses[charId] }, true);
    showToast(`⚠️ ${lastUniverseOpenError.message}`);
    return false;
  }

  // Fallback to universes hub page if autoOpenOwnWorld is false
  ['view-kidult-world', 'view-toyou-world', 'view-shadow-world', 'view-pinwheel-world', 'view-pinwheel-haven', 'view-yawn-world', 'view-yawn-gazebo', 'view-yawn-cinema', 'view-azure-palace', 'view-ash-world', 'view-dragon-den', 'view-ash-engineering-lab', 'view-usagain-world', 'view-silent-lotus', 'view-hot-world', 'view-hot-gazebo', 'view-moonpetal-manor', 'view-everdream-house', 'view-enchanted-greenhouse', 'view-kidult-gazebo', 'view-toyou-gazebo', 'view-bloom-cottage', 'view-fairy-atelier', 'view-eclipse'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.classList.remove('active');
      el.setAttribute('aria-hidden', 'true');
    }
  });
  if (viewPrivateUniverse) {
    viewPrivateUniverse.classList.add('active');
    viewPrivateUniverse.setAttribute('aria-hidden', 'false');
    saveTabUniverseSession(user, { mode: 'hub', charKey: charId });
  }
  return true;
}

function safeStopLocalCamera(notify = false) {
  try {
    if (window.photoboothController && typeof window.photoboothController.stopCamera === 'function') {
      window.photoboothController.stopCamera(notify);
    }
  } catch (_) { }
}
export async function showUniversesView() {
  try {
    window.universesController?.pauseShadowMusic?.({ silent: true });
    window.universesController?.pauseKidultMusic?.({ silent: true });
    window.universesController?.pauseToYouMusic?.({ silent: true });
    window.universesController?.pauseYawnMusic?.({ silent: true });
    window.universesController?.pausePinwheelMusic?.({ silent: true });
    window.universesController?.pauseUsAgainMusic?.({ silent: true });
    window.universesController?.pauseHotMusic?.({ silent: true });
  } catch (_) { }
  await Promise.all([ensureUniverseRulesInitialized(), ensureUniversesController()]);
  stopVisitSessionGracefully();
  window.universeRulesController?.syncActiveUniverseFloatingUI(null);
  try {
    window.universeRulesController?.closeAccessGateModal?.();
  } catch (_) { }
  document.querySelectorAll('.ur-dialog-backdrop.open').forEach((el) => {
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
  });
  isPreviewingUniverses = true;
  if (viewSelection) {
    viewSelection.classList.remove('active');
    viewSelection.setAttribute('aria-hidden', 'true');
  }
  if (viewLogin) {
    viewLogin.classList.remove('active');
    viewLogin.setAttribute('aria-hidden', 'true');
  }
  const viewOrbit = document.getElementById('view-orbit');
  if (viewOrbit) {
    viewOrbit.classList.remove('active');
    viewOrbit.setAttribute('aria-hidden', 'true');
  }
  const viewMoments = document.getElementById('view-moments');
  if (viewMoments) {
    viewMoments.classList.remove('active');
    viewMoments.setAttribute('aria-hidden', 'true');
  }
  const viewKidult = document.getElementById('view-kidult-world');
  if (viewKidult) {
    viewKidult.classList.remove('active');
    viewKidult.setAttribute('aria-hidden', 'true');
  }
  const viewToYou = document.getElementById('view-toyou-world');
  if (viewToYou) {
    viewToYou.classList.remove('active');
    viewToYou.setAttribute('aria-hidden', 'true');
  }
  const viewShadow = document.getElementById('view-shadow-world');
  if (viewShadow) {
    viewShadow.classList.remove('active');
    viewShadow.setAttribute('aria-hidden', 'true');
  }
  const viewPhotobooth = document.getElementById('view-photobooth');
  if (viewPhotobooth) {
    viewPhotobooth.classList.remove('active');
    viewPhotobooth.setAttribute('aria-hidden', 'true');
  }
  ['view-our-stories', 'view-story-workspace', 'view-story-reading', 'view-messages', 'view-games', 'view-star-messages', 'view-kotak-pos', 'view-shadow-gazebo', 'view-shadow-garden', 'view-moonlight-pond', 'view-shadow-art-gallery', 'view-pinwheel-world', 'view-pinwheel-haven', 'view-yawn-world', 'view-yawn-gazebo', 'view-yawn-cinema', 'view-azure-palace', 'view-ash-world', 'view-dragon-den', 'view-ash-engineering-lab', 'view-usagain-world', 'view-silent-lotus', 'view-hot-world', 'view-hot-gazebo', 'view-moonpetal-manor', 'view-everdream-house', 'view-enchanted-greenhouse', 'view-kidult-gazebo', 'view-toyou-gazebo', 'view-bloom-cottage', 'view-fairy-atelier', 'view-eclipse'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.classList.remove('active');
      el.setAttribute('aria-hidden', 'true');
    }
  });
  safeStopLocalCamera(false);

  if (viewPrivateUniverse) {
    viewPrivateUniverse.classList.add('active');
    viewPrivateUniverse.setAttribute('aria-hidden', 'false');
    const activeAuth = auth?.currentUser || currentAuthenticatedUser;
    if (activeAuth) {
      saveTabUniverseSession(activeAuth, { mode: 'hub' });
    }
  }

  if (activeCharacterKey) {
    if (window.universesController && typeof window.universesController.updateUserProfile === 'function') {
      window.universesController.updateUserProfile(activeCharacterKey);
    }
    syncSecondaryCharacterModules(activeCharacterKey, undefined, false);
  }
  try {
    window.birthdayWorkshopController?.syncAuthorVisibility?.();
  } catch (_) { }
}

const SPECIAL_BIRTHDAY_HASH_TOKENS = new Set([
  '#syma-birthday-surprise',
  '#birthday-surprise',
  '#author-workshop',
  '#the-letter-that-never-asked-for-a-reply'
]);

const SPECIAL_BIRTHDAY_PAGE_TOKENS = new Set([
  'syma-birthday-surprise',
  'birthday-surprise',
  'author-workshop',
  'the-letter-that-never-asked-for-a-reply'
]);

export function parseSpecialBirthdayRouteIntent(loc = typeof window !== 'undefined' ? window.location : null) {
  if (!loc) return { matched: false };
  const rawHash = String(loc.hash || '').split('?')[0].trim().toLowerCase();
  const params = new URLSearchParams(String(loc.search || ''));
  const pageParam = String(params.get('page') || '').trim().toLowerCase();
  const surpriseParam = String(params.get('surprise') || '').trim().toLowerCase();
  const workshopParam = String(params.get('workshop') || '').trim().toLowerCase();
  const sceneParam = String(params.get('scene') || '').trim().toLowerCase();

  const matched =
    SPECIAL_BIRTHDAY_HASH_TOKENS.has(rawHash) ||
    SPECIAL_BIRTHDAY_PAGE_TOKENS.has(pageParam) ||
    surpriseParam === 'syma' ||
    workshopParam === 'syma' ||
    workshopParam === 'lele';

  if (!matched) return { matched: false };

  let requestedMode = 'auto';
  if (rawHash === '#author-workshop' || pageParam === 'author-workshop' || workshopParam === 'syma' || workshopParam === 'lele') {
    requestedMode = 'workshop';
  } else if (sceneParam === 'preview') {
    requestedMode = 'preview';
  }
  return { matched: true, rawHash, requestedMode };
}

export async function verifyAndHandleSpecialBirthdayRoute(userOverride = null) {
  if (typeof window === 'undefined') return { matched: false };
  const intent = parseSpecialBirthdayRouteIntent(window.location);
  if (!intent.matched) return { matched: false };

  const u = userOverride !== undefined && userOverride !== null ? userOverride : (auth?.currentUser || currentAuthenticatedUser);
  const vChar = u ? identifyUserCharacter(u) : null;
  const isLeleVerified = Boolean(u && u.uid === '1ArxphLQpAOoOIvH9BKYw0ebD1e2' && vChar === 'lele');
  const isSymaVerified = Boolean(u && u.uid === 'Euc0JLt3kWMveUEIjBwXHfOfvQD3' && (vChar === 'abil' || vChar === 'syma'));

  if (!isLeleVerified && !isSymaVerified) {
    try {
      window.birthdayWorkshopController?.closeAuthorWorkshop?.();
      window.birthdayWorkshopController?.closePreparationModal?.();
    } catch (_) { }
    [
      'author-workshop-overlay',
      'author-letter-editor-modal',
      'author-scene-preview-modal',
      'pinwheel-birthday-prep-modal',
      'pinwheel-birthday-unlocked-modal',
      'birthday-scene1-overlay',
      'birthday-scene2-overlay',
      'birthday-scene3-overlay',
      'birthday-scene4-overlay',
      'birthday-scene5-overlay',
      'birthday-scene6-overlay'
    ].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.classList.remove('active');
        el.setAttribute('aria-hidden', 'true');
      }
    });
    try {
      const cleanUrl = `${window.location.pathname || '/'}#universes`;
      window.history?.replaceState?.(null, '', cleanUrl);
    } catch (_) { }
    showToast(
      u
        ? '🔒 Akses Ditolak: Halaman kejutan ulang tahun ini khusus untuk The Author (Lele) & Syma.'
        : '🔒 Halaman kejutan ini bersifat pribadi. Silakan login terlebih dahulu.'
    );
    return { matched: true, allowed: false, role: 'denied' };
  }

  try {
    await ensureUniversesController();
    window.birthdayWorkshopController?.syncAuthorVisibility?.();
    if (typeof window.openSymaBirthdaySurprise === 'function') {
      const targetMode = isLeleVerified ? intent.requestedMode : 'auto';
      const result = await window.openSymaBirthdaySurprise({ mode: targetMode });
      return {
        matched: true,
        allowed: result?.allowed !== false,
        role: isLeleVerified ? 'author' : 'recipient',
        result
      };
    }
  } catch (err) {
    console.warn('[SpecialBirthdayRoute] Notice opening special birthday page:', err);
  }
  return { matched: true, allowed: false, role: isLeleVerified ? 'author' : 'recipient' };
}
window.verifySpecialBirthdayRoute = verifyAndHandleSpecialBirthdayRoute;
if (typeof window !== 'undefined') {
  window.ensureUniversesController = ensureUniversesController;
  window.ensureMomentsController = ensureMomentsController;
  window.ensureGamesController = ensureGamesController;
  window.ensurePhotoboothController = ensurePhotoboothController;
  window.ensureKotakPosController = ensureKotakPosController;
  window.ensureStarMessagesController = ensureStarMessagesController;
  window.showUniversesView = showUniversesView;
}

// Lockdown Private Universe (If user logs out or session is terminated)
function lockdownPrivateUniverse() {
  if (isPreviewingUniverses || (typeof window !== 'undefined' && window.isPreviewingUniverses)) {
    return;
  }
  try {
    window.universesController?.pauseShadowMusic?.({ silent: true });
    window.universesController?.pauseKidultMusic?.({ silent: true });
    window.universesController?.pauseToYouMusic?.({ silent: true });
    window.universesController?.pauseYawnMusic?.({ silent: true });
    window.universesController?.pausePinwheelMusic?.({ silent: true });
    window.universesController?.pauseUsAgainMusic?.({ silent: true });
    window.universesController?.pauseHotMusic?.({ silent: true });
  } catch (_) { }
  stopVisitSessionGracefully();
  window.universeRulesController?.syncActiveUniverseFloatingUI(null);
  try {
    window.universeRulesController?.closeAccessGateModal?.();
  } catch (_) { }
  document.querySelectorAll('.ur-dialog-backdrop.open').forEach((el) => {
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
  });
  const allProtectedViews = [
    'view-private-universe',
    'view-kidult-world',
    'view-toyou-world',
    'view-shadow-world',
    'view-pinwheel-world',
    'view-yawn-world',
    'view-ash-world',
    'view-usagain-world',
    'view-hot-world',
    'view-messages',
    'view-games',
    'view-orbit',
    'view-moments',
    'view-photobooth',
    'view-our-stories',
    'view-story-workspace',
    'view-story-reading',
    'view-star-messages',
    'view-kotak-pos',
    'view-shadow-gazebo',
    'view-shadow-garden',
    'view-moonlight-pond', 'view-shadow-art-gallery',
    'view-everdream-house',
    'view-enchanted-greenhouse',
    'view-kidult-gazebo',
    'view-bloom-cottage',
    'view-fairy-atelier',
    'view-eclipse',
    'view-azure-palace',
    'view-silent-lotus',
    'view-dragon-den',
    'view-ash-engineering-lab',
    'view-pinwheel-haven',
    'view-moonpetal-manor',
    'view-toyou-gazebo',
    'view-yawn-gazebo',
    'view-yawn-cinema'
  ];

  allProtectedViews.forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.classList.remove('active');
      el.setAttribute('aria-hidden', 'true');
    }
  });

  // Clear active stories state when private universe locks down
  syncSecondaryCharacterModules(null, null, false);
  if (lazyModuleCache.stories) {
    lazyModuleCache.stories.then((m) => m.setActiveUserCharacter?.(null)).catch(() => { });
  }
  if (window.storiesController?.syncActiveUser) {
    window.storiesController.syncActiveUser(null, null);
  }

  // Clear private data from DOM
  if (auditEmail) auditEmail.textContent = '-';
  if (auditUid) auditUid.textContent = '-';
  if (auditCharacterName) auditCharacterName.textContent = '-';
  if (auditUniverse) auditUniverse.textContent = '-';

  try {
    window.birthdayWorkshopController?.syncAuthorVisibility?.();
  } catch (_) { }
  const btnHubSpecial = document.getElementById('btn-hub-special-birthday');
  if (btnHubSpecial) {
    btnHubSpecial.style.display = 'none';
    btnHubSpecial.setAttribute('aria-hidden', 'true');
  }

  if (!viewLogin.classList.contains('active') && !activeCharacterKey) {
    viewSelection.classList.add('active');
    viewSelection.setAttribute('aria-hidden', 'false');
    document.body.classList.remove(
      'theme-nyanya',
      'theme-lala',
      'theme-lele',
      'theme-abil',
      'theme-akhira',
      'theme-ela',
      'theme-ruben',
      'theme-royan'
    );
  }
}

// Logout Confirmation Modal & Execution Handlers
function openLogoutConfirmModal() {
  const modal = document.getElementById('modal-logout-confirm');
  if (modal) {
    modal.style.display = 'flex';
    modal.setAttribute('aria-hidden', 'false');
    const cancelBtn = document.getElementById('btn-cancel-logout');
    if (cancelBtn) {
      cancelBtn.focus();
    }
  }
}

function closeLogoutConfirmModal() {
  const modal = document.getElementById('modal-logout-confirm');
  if (modal) {
    modal.style.display = 'none';
    modal.setAttribute('aria-hidden', 'true');
  }
}

async function performLogout() {
  closeLogoutConfirmModal();
  try {
    clearTabUniverseSession();
    try {
      localStorage.removeItem('olu_active_char_v1');
      localStorage.removeItem('olu_pb_active_char');
      localStorage.removeItem('olu_moments_active_char_v1');
      localStorage.removeItem('olu_photobooth_session_v1');
    } catch (_) { }
    isPreviewingUniverses = false;
    if (window.universesController?.cleanupUniverseStateOnLogout) {
      window.universesController.cleanupUniverseStateOnLogout();
    }
    safeStopLocalCamera();
    await logoutFirebase();
    currentAuthenticatedUser = null;
    activeCharacterKey = null;
    window.activeCharacterKey = null;
    syncSecondaryCharacterModules(null, null, true);
    if (window.storiesController?.syncActiveUser) {
      window.storiesController.syncActiveUser(null, null);
    }
    if (window.kotakPosController?.syncKotakPosActiveCharacter) {
      window.kotakPosController.syncKotakPosActiveCharacter(null, null);
    }
    if (window.starMessagesController?.syncStarMessagesActiveCharacter) {
      window.starMessagesController.syncStarMessagesActiveCharacter(null, null);
    }

    lockdownPrivateUniverse();
    showToast('Berhasil Logout. Sampai jumpa kembali!');
  } catch (err) {
    console.error('Logout error:', err);
    showToast('Gagal keluar sesi: ' + (err.message || 'Error'));
  }
}

// Backward compatible handleLogout triggers confirmation modal
function handleLogout() {
  openLogoutConfirmModal();
}

if (typeof window !== 'undefined') {
  window.openLogoutConfirmModal = openLogoutConfirmModal;
  window.closeLogoutConfirmModal = closeLogoutConfirmModal;
  window.performLogout = performLogout;
  window.handleLogout = handleLogout;
}

// Toast Notification
let toastTimer = null;
function showToast(message) {
  if (!universeToast) return;
  toastText.textContent = message;
  universeToast.classList.add('show');

  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    universeToast.classList.remove('show');
  }, 3800);
}

// Web Audio API Synthesizer for Magical Subtle Tones
function playMagicalTone(charKey) {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();

    const pitches = {
      nyanya: [523.25, 659.25, 783.99, 1046.50], // C5, E5, G5, C6 (mystical arpeggio)
      lala: [587.33, 739.99, 880.00, 1174.66],   // D5, F#5, A5, D6 (warm cheerful)
      lele: [440.00, 554.37, 659.25, 880.00],    // A4, C#5, E5, A5 (celestial calm)
      royan: [493.88, 622.25, 739.99, 987.77]    // B4, D#5, F#5, B5 (serene meditative)
    };

    const notes = pitches[charKey] || pitches.nyanya;
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.08);

      gain.gain.setValueAtTime(0.0001, ctx.currentTime + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + idx * 0.08 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.08 + 0.4);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + idx * 0.08);
      osc.stop(ctx.currentTime + idx * 0.08 + 0.45);
    });
  } catch (err) {
    // Audio is optional enhancement
  }
}

// ==========================================================================
// INTERACTIVE STARFIELD & FLOATING COSMIC DUST CANVAS
// ==========================================================================
function initStarsCanvas() {
  const canvas = document.getElementById('stars-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let width, height;
  let stars = [];
  let sparkles = [];

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    createStars();
  }

  window.addEventListener('resize', resize);
  resize();

  function createStars() {
    stars = [];
    const count = Math.floor((width * height) / 3800); // Dynamic density
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 1.5 + 0.4,
        alpha: Math.random() * 0.8 + 0.2,
        twinkleSpeed: Math.random() * 0.02 + 0.005,
        twinkleOffset: Math.random() * Math.PI * 2,
        vy: (Math.random() - 0.5) * 0.15,
        vx: (Math.random() - 0.5) * 0.15,
        color: getRandomStarColor()
      });
    }
  }

  function getRandomStarColor() {
    const colors = [
      'rgba(255, 255, 255, ',
      'rgba(226, 212, 255, ',
      'rgba(255, 214, 240, ',
      'rgba(200, 225, 255, '
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  // Animation Loop
  function render() {
    ctx.clearRect(0, 0, width, height);

    const now = Date.now() * 0.001;

    // Draw twinkling stars
    stars.forEach((star) => {
      star.y += star.vy;
      star.x += star.vx;

      if (star.y < 0) star.y = height;
      if (star.y > height) star.y = 0;
      if (star.x < 0) star.x = width;
      if (star.x > width) star.x = 0;

      const dynamicAlpha = star.alpha * (0.6 + 0.4 * Math.sin(now * star.twinkleSpeed * 50 + star.twinkleOffset));

      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fillStyle = star.color + dynamicAlpha + ')';
      ctx.shadowColor = star.color + '0.8)';
      ctx.shadowBlur = star.radius > 1 ? 6 : 2;
      ctx.fill();
    });

    // Draw active sparkles
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const sp = sparkles[i];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.alpha -= sp.decay;
      sp.size *= 0.98;

      if (sp.alpha <= 0 || sp.size < 0.2) {
        sparkles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(sp.rotation);
      ctx.fillStyle = sp.color + sp.alpha + ')';
      ctx.shadowColor = sp.color + '1)';
      ctx.shadowBlur = 10;

      // Draw 4-pointed star
      ctx.beginPath();
      const s = sp.size;
      ctx.moveTo(0, -s * 2);
      ctx.quadraticCurveTo(0, 0, s * 2, 0);
      ctx.quadraticCurveTo(0, 0, 0, s * 2);
      ctx.quadraticCurveTo(0, 0, -s * 2, 0);
      ctx.quadraticCurveTo(0, 0, 0, -s * 2);
      ctx.fill();
      ctx.restore();
    }

    requestAnimationFrame(render);
  }

  render();

  // Expose sparkle burst function
  window.triggerSparkleBurst = function (originX, originY) {
    const colors = [
      'rgba(244, 114, 182, ',
      'rgba(192, 132, 252, ',
      'rgba(253, 224, 71, ',
      'rgba(129, 140, 248, ',
      'rgba(255, 255, 255, '
    ];
    for (let i = 0; i < 28; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 4 + 1.5;
      sparkles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 4 + 2,
        alpha: 1,
        decay: Math.random() * 0.025 + 0.015,
        rotation: Math.random() * Math.PI,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }
  };
}

// Expose helpers for external controllers, universe navigation, and automated testing
window.ensureUniversesController = ensureUniversesController;
window.ensureStoriesController = ensureStoriesController;
window.renderPrivateUniverse = renderPrivateUniverse;
