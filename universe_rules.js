// universe_rules.js
// MY UNIVERSE, MY RULES — CENTRAL ACCESS GOVERNANCE, FEATURE PERMISSIONS & VISITOR HISTORY
// Integrated cleanly with Firebase Auth, Canonical 8 Characters, and Firestore.

import {
  auth,
  db,
  isFirebaseConfigured,
  CANONICAL_CHARACTERS,
  getVerifiedCharacterKey
} from './firebase.js';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp
} from 'firebase/firestore';

export const ACCESS_MODES = {
  OPEN_FRIENDS: 'open_friends',
  APPROVAL_REQUIRED: 'approval_required',
  PRIVATE_LOCK: 'private_lock'
};

export const ACCESS_LEVELS = {
  FULL_ACCESS: 'full_access',
  LIMITED_ACCESS: 'limited_access',
  VIEW_ONLY: 'view_only',
  NO_ACCESS: 'no_access'
};

export const GRANT_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  REVOKED: 'revoked'
};

export const VISIT_STATUS = {
  ACTIVE: 'active',
  COMPLETED: 'completed',
  INACTIVE_TIMEOUT: 'inactive_timeout'
};

// Threshold (ms) after which an active visit without heartbeat is considered stale / connection lost
export const VISIT_HEARTBEAT_INTERVAL_MS = 45000;
export const VISIT_STALE_TIMEOUT_MS = 120000;

export const UNIVERSE_DEFINITIONS = {
  kidult: {
    universeId: 'kidult',
    universeName: 'KIDULT',
    ownerChar: 'nyanya',
    ownerName: 'Nyanya',
    ownerUid: '1uwba7MrGVU3xHu57VVLvztskrg2',
    symbol: '★',
    subtitle: "Nyanya's Everdream Sanctuary",
    themeAccent: '#f472b6',
    viewId: 'view-kidult-world',
    features: [
      { key: 'residence', label: 'The Everdream House', icon: '🏡', category: 'Lokasi' },
      { key: 'greenhouse', label: 'Enchanted Greenhouse', icon: '🌿', category: 'Lokasi' },
      { key: 'river', label: 'Twilight River & Fountain', icon: '⛵', category: 'Lokasi' },
      { key: 'gazebo', label: 'Memory Garden Gazebo', icon: '🏛', category: 'Lokasi' },
      { key: 'observatory', label: 'Star Messages (Teleskop)', icon: '🔭', category: 'Komunikasi' },
      { key: 'mailbox', label: 'Little Post Office (Mailbox)', icon: '💌', category: 'Komunikasi' },
      { key: 'stories', label: 'Story Sanctuary', icon: '📖', category: 'Konten' },
      { key: 'moments', label: 'Our Little Moments', icon: '📸', category: 'Konten' },
      { key: 'photobooth', label: 'Photobooth', icon: '🎞️', category: 'Studio' },
      { key: 'orbit', label: 'Our Little Orbit Calendar', icon: '🪐', category: 'Jadwal' },
      { key: 'songs_we_share', label: 'Songs We Share', icon: '🎵', category: 'Musik' },
      { key: 'our_memory_drive', label: 'Our Memory Drive', icon: '☁️', category: 'Arsip' }
    ]
  },
  to_you: {
    universeId: 'to_you',
    universeName: 'TO YOU',
    ownerChar: 'lala',
    ownerName: 'Lala',
    ownerUid: 'EqByKA8FXoTEt0OmIsSDPfnxMDB3',
    symbol: '☼',
    subtitle: "Lala's Morning Fairy Forest",
    themeAccent: '#fbbf24',
    viewId: 'view-toyou-world',
    features: [
      { key: 'residence', label: 'Enchanted Bloom Cottage', icon: '🏡', category: 'Lokasi' },
      { key: 'atelier', label: 'The Fairy Atelier', icon: '👗', category: 'Lokasi' },
      { key: 'observatory', label: 'Teleskop Pagi (Star Messages)', icon: '🔭', category: 'Komunikasi' },
      { key: 'gazebo', label: 'Morning Gazebo', icon: '🏛', category: 'Lokasi' },
      { key: 'garden', label: 'Butterfly Garden', icon: '🦋', category: 'Lokasi' },
      { key: 'mailbox', label: 'Kotak Pos TO YOU', icon: '💌', category: 'Komunikasi' },
      { key: 'stories', label: 'Story', icon: '📖', category: 'Konten' },
      { key: 'moments', label: 'Moments', icon: '📸', category: 'Konten' },
      { key: 'photobooth', label: 'Photobooth', icon: '🎞️', category: 'Studio' },
      { key: 'orbit', label: 'Our Little Orbit Calendar', icon: '🪐', category: 'Jadwal' },
      { key: 'songs_we_share', label: 'Songs We Share', icon: '🎵', category: 'Musik' },
      { key: 'our_memory_drive', label: 'Our Memory Drive', icon: '☁️', category: 'Arsip' }
    ]
  },
  shadow: {
    universeId: 'shadow',
    universeName: 'SHADOW',
    ownerChar: 'lele',
    ownerName: 'Lele',
    ownerUid: '1ArxphLQpAOoOIvH9BKYw0ebD1e2',
    symbol: '☾',
    subtitle: "Lele's Crystal Night Kingdom",
    themeAccent: '#a855f7',
    viewId: 'view-shadow-world',
    features: [
      { key: 'residence', label: 'THE ECLIPSE Sanctuary', icon: '👑', category: 'Lokasi' },
      { key: 'observatory', label: 'Observatorium Kristal', icon: '🔭', category: 'Komunikasi' },
      { key: 'gazebo', label: 'Moonlit Serenity Gazebo', icon: '🌙', category: 'Lokasi' },
      { key: 'mailbox', label: 'Kotak Pos Kristal', icon: '💌', category: 'Komunikasi' },
      { key: 'garden', label: 'Moonlit Hydrangea Garden', icon: '🌸', category: 'Lokasi' },
      { key: 'pond_river', label: 'Kolam & Sungai Kristal', icon: '💧', category: 'Lokasi' },
      { key: 'art_gallery', label: 'Moonlit Art Gallery', icon: '🎨', category: 'Konten' },
      { key: 'stories', label: 'Story', icon: '📖', category: 'Konten' },
      { key: 'moments', label: 'Moments', icon: '📸', category: 'Konten' },
      { key: 'photobooth', label: 'Photobooth', icon: '🎞️', category: 'Studio' },
      { key: 'orbit', label: 'Our Little Orbit Calendar', icon: '🪐', category: 'Jadwal' },
      { key: 'songs_we_share', label: 'Songs We Share', icon: '🎵', category: 'Musik' },
      { key: 'our_memory_drive', label: 'Our Memory Drive', icon: '☁️', category: 'Arsip' }
    ]
  },
  pinwheel: {
    universeId: 'pinwheel',
    universeName: 'PINWHEEL',
    ownerChar: 'abil',
    ownerName: 'Syma',
    ownerUid: 'Euc0JLt3kWMveUEIjBwXHfOfvQD3',
    symbol: '☁️',
    subtitle: "Syma's Breeze & Sakura Haven",
    themeAccent: '#38bdf8',
    viewId: 'view-pinwheel-world',
    features: [
      { key: 'residence', label: 'The Windwhisper Residence', icon: '🏯', category: 'Lokasi' },
      { key: 'observatory', label: 'Observatory (Star Messages)', icon: '🔭', category: 'Komunikasi' },
      { key: 'studio', label: 'Photography & Video Studio', icon: '🎬', category: 'Studio' },
      { key: 'gazebo', label: 'Moonlit Blossom Gazebo', icon: '🌸', category: 'Lokasi' },
      { key: 'fishing_pond', label: 'Fishing Pond', icon: '🎣', category: 'Aktivitas' },
      { key: 'cat_garden', label: 'Cat Garden', icon: '🐾', category: 'Aktivitas' },
      { key: 'mailbox', label: 'Mailbox', icon: '💌', category: 'Komunikasi' },
      { key: 'stories', label: 'Story', icon: '📖', category: 'Konten' },
      { key: 'moments', label: 'Moments & Gallery', icon: '📸', category: 'Konten' },
      { key: 'photobooth', label: 'Photobooth', icon: '🎞️', category: 'Studio' },
      { key: 'orbit', label: 'Our Little Orbit Calendar', icon: '🪐', category: 'Jadwal' },
      { key: 'games', label: 'Mini Games', icon: '🎮', category: 'Aktivitas' },
      { key: 'songs_we_share', label: 'Songs We Share', icon: '🎵', category: 'Musik' },
      { key: 'our_memory_drive', label: 'Our Memory Drive', icon: '☁️', category: 'Arsip' }
    ]
  },
  yawn: {
    universeId: 'yawn',
    universeName: 'YAWN',
    ownerChar: 'akhira',
    ownerName: 'Akhira',
    ownerUid: 'MT14ZHATNqe90frAeQ74QFk4iXs2',
    symbol: '⚡',
    subtitle: "Akhira's Astral Ocean City",
    themeAccent: '#38bdf8',
    viewId: 'view-yawn-world',
    features: [
      { key: 'residence', label: 'The Azure Palace', icon: '🏯', category: 'Lokasi' },
      { key: 'observatory', label: 'Observatory (Star Messages)', icon: '🔭', category: 'Komunikasi' },
      { key: 'gazebo', label: 'Astral Gazebo', icon: '⛱️', category: 'Lokasi' },
      { key: 'cinema', label: 'Astral Ocean Cinema', icon: '🎬', category: 'Hiburan' },
      { key: 'mailbox', label: 'Mailbox', icon: '💌', category: 'Komunikasi' },
      { key: 'stories', label: 'Stories', icon: '📖', category: 'Konten' },
      { key: 'moments', label: 'Gallery / Moments', icon: '📸', category: 'Konten' },
      { key: 'photobooth', label: 'Photobooth', icon: '🎞️', category: 'Studio' },
      { key: 'orbit', label: 'Our Little Orbit Calendar', icon: '🪐', category: 'Jadwal' },
      { key: 'songs_we_share', label: 'Songs We Share', icon: '🎵', category: 'Musik' },
      { key: 'our_memory_drive', label: 'Our Memory Drive', icon: '☁️', category: 'Arsip' }
    ]
  },
  us_again: {
    universeId: 'us_again',
    universeName: 'US AGAIN',
    ownerChar: 'ela',
    ownerName: 'Ela',
    ownerUid: 'plxSNowjCkOMfUQMAwnZzQPR9Xr1',
    symbol: '🌸',
    subtitle: "Ela's Silent Lotus Sanctuary",
    themeAccent: '#ec4899',
    viewId: 'view-usagain-world',
    features: [
      { key: 'residence', label: 'The Silent Lotus Residence', icon: '🪷', category: 'Lokasi' },
      { key: 'observatory', label: 'Observatory (Star Messages)', icon: '🔭', category: 'Komunikasi' },
      { key: 'cinema', label: 'Private Cinema', icon: '🎬', category: 'Hiburan' },
      { key: 'library', label: 'Lotus Library', icon: '📚', category: 'Konten' },
      { key: 'gazebo', label: 'Meditation Gazebo', icon: '⛩️', category: 'Lokasi' },
      { key: 'mailbox', label: 'Private Mailbox', icon: '💌', category: 'Komunikasi' },
      { key: 'garden', label: 'Garden Sanctuary', icon: '🌺', category: 'Lokasi' },
      { key: 'pond', label: 'Lotus Pond', icon: '💧', category: 'Lokasi' },
      { key: 'stories', label: 'Story', icon: '📖', category: 'Konten' },
      { key: 'moments', label: 'Gallery / Moments', icon: '📸', category: 'Konten' },
      { key: 'photobooth', label: 'Photobooth', icon: '🎞️', category: 'Studio' },
      { key: 'orbit', label: 'Our Little Orbit Calendar', icon: '🪐', category: 'Jadwal' },
      { key: 'songs_we_share', label: 'Songs We Share', icon: '🎵', category: 'Musik' },
      { key: 'our_memory_drive', label: 'Our Memory Drive', icon: '☁️', category: 'Arsip' }
    ]
  },
  ash: {
    universeId: 'ash',
    universeName: 'ASH',
    ownerChar: 'ruben',
    ownerName: 'Ruben',
    ownerUid: '9PMychPZ4rZ4PBCtZB9GiASttc52',
    symbol: '❄️',
    subtitle: "Ruben's Dragon's Den",
    themeAccent: '#c084fc',
    viewId: 'view-ash-world',
    features: [
      { key: 'residence', label: "The Dragon's Den Castle", icon: '🏰', category: 'Lokasi' },
      { key: 'engineering_lab', label: 'Civil Engineering Lab', icon: '📐', category: 'Aktivitas' },
      { key: 'observatory', label: 'Dragon Observatory (Star Messages)', icon: '🔭', category: 'Komunikasi' },
      { key: 'gazebo', label: 'Moon Gazebo', icon: '🌙', category: 'Lokasi' },
      { key: 'garden', label: 'Zen Garden', icon: '🌿', category: 'Lokasi' },
      { key: 'mailbox', label: 'Dragon Mailbox', icon: '💌', category: 'Komunikasi' },
      { key: 'gaming', label: 'Gaming Zone', icon: '🎮', category: 'Aktivitas' },
      { key: 'music_room', label: 'Anime & Music Room', icon: '🎵', category: 'Musik' },
      { key: 'stories', label: 'Stories', icon: '📖', category: 'Konten' },
      { key: 'moments', label: 'Gallery / Moments', icon: '📸', category: 'Konten' },
      { key: 'photobooth', label: 'Photobooth', icon: '🎞️', category: 'Studio' },
      { key: 'our_memory_drive', label: 'Our Memory Drive', icon: '☁️', category: 'Arsip' }
    ]
  },
  hot: {
    universeId: 'hot',
    universeName: 'HOT',
    ownerChar: 'royan',
    ownerName: 'Royan',
    ownerUid: 'swBN9XodDWRuHE5YbYmeoytrcAx2',
    symbol: '🎆',
    subtitle: "Royan's Enchanted Elven Sanctuary",
    themeAccent: '#a855f7',
    viewId: 'view-hot-world',
    features: [
      { key: 'residence', label: 'Moonpetal Manor', icon: '🧝', category: 'Lokasi' },
      { key: 'observatory', label: 'Elven Observatory (Star Messages)', icon: '🔭', category: 'Komunikasi' },
      { key: 'gazebo', label: 'Enchanted Gazebo', icon: '🌸', category: 'Lokasi' },
      { key: 'mailbox', label: 'Elven Mailbox', icon: '💌', category: 'Komunikasi' },
      { key: 'gecko_sanctuary', label: 'Gecko Sanctuary', icon: '🦎', category: 'Aktivitas' },
      { key: 'stories', label: 'Stories', icon: '📖', category: 'Konten' },
      { key: 'moments', label: 'Gallery / Moments', icon: '📸', category: 'Konten' },
      { key: 'photobooth', label: 'Photobooth', icon: '🎞️', category: 'Studio' },
      { key: 'songs_we_share', label: 'Songs We Share', icon: '🎵', category: 'Musik' },
      { key: 'our_memory_drive', label: 'Our Memory Drive', icon: '☁️', category: 'Arsip' }
    ]
  }
};

export const UNIVERSE_ID_ALIASES = {
  kidult: 'kidult',
  nyanya: 'kidult',
  to_you: 'to_you',
  toyou: 'to_you',
  'to you': 'to_you',
  lala: 'to_you',
  shadow: 'shadow',
  lele: 'shadow',
  pinwheel: 'pinwheel',
  abil: 'pinwheel',
  syma: 'pinwheel',
  yawn: 'yawn',
  akhira: 'yawn',
  us_again: 'us_again',
  usagain: 'us_again',
  'us again': 'us_again',
  ela: 'us_again',
  ash: 'ash',
  ruben: 'ash',
  hot: 'hot',
  royan: 'hot'
};

export function normalizeUniverseId(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase().replace(/^view-/, '').replace(/-world$/, '');
  return UNIVERSE_ID_ALIASES[cleaned] || UNIVERSE_ID_ALIASES[cleaned.replace(/-/g, '_')] || null;
}

export function getUniverseDefinition(universeKeyOrAlias) {
  const normalized = normalizeUniverseId(universeKeyOrAlias);
  return normalized ? UNIVERSE_DEFINITIONS[normalized] : null;
}

export function getUniverseFeatures(universeKeyOrAlias) {
  const def = getUniverseDefinition(universeKeyOrAlias);
  return def ? def.features.map(f => ({ ...f })) : [];
}

export function resolveAuthenticatedActor(user = null) {
  const authUser = user || (auth && auth.currentUser) || null;
  if (!authUser || !authUser.uid) return null;

  let charKey = null;
  try {
    charKey = getVerifiedCharacterKey(authUser);
  } catch (_) {}

  if (!charKey) {
    const matched = Object.values(CANONICAL_CHARACTERS).find(c => c.uid === authUser.uid);
    charKey = matched ? matched.id : null;
  }
  if (!charKey) return null;

  const canonical = CANONICAL_CHARACTERS[charKey] || Object.values(CANONICAL_CHARACTERS).find(c => c.uid === authUser.uid);
  if (!canonical) return null;

  return {
    uid: authUser.uid,
    charKey: canonical.id,
    name: canonical.name,
    universeName: canonical.universe,
    universeId: normalizeUniverseId(canonical.universe),
    avatar: canonical.avatar,
    symbol: canonical.symbol
  };
}

export function isUniverseOwner(universeKeyOrAlias, user = null) {
  const def = getUniverseDefinition(universeKeyOrAlias);
  const actor = resolveAuthenticatedActor(user);
  if (!def || !actor) return false;
  return actor.uid === def.ownerUid;
}

export function toMillisSafe(ts) {
  if (ts === null || ts === undefined) return null;
  if (typeof ts === 'number' && Number.isFinite(ts)) return ts;
  if (typeof ts === 'object') {
    if (typeof ts.toMillis === 'function') return ts.toMillis();
    if (typeof ts.seconds === 'number') return ts.seconds * 1000 + Math.floor((ts.nanoseconds || 0) / 1e6);
  }
  if (typeof ts === 'string') {
    const parsed = Date.parse(ts);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function buildGrantDocId(universeId, visitorUid) {
  const uId = normalizeUniverseId(universeId);
  if (!uId || !visitorUid) return '';
  return `${uId}__${visitorUid}`;
}

export function getCanonicalVisitorCandidates(universeKeyOrAlias) {
  const def = getUniverseDefinition(universeKeyOrAlias);
  if (!def) return [];
  return Object.values(CANONICAL_CHARACTERS)
    .filter(c => c.uid !== def.ownerUid)
    .map(c => ({
      uid: c.uid,
      charKey: c.id,
      name: c.name,
      role: c.role,
      universe: c.universe,
      universeId: normalizeUniverseId(c.universe),
      symbol: c.symbol,
      avatar: c.avatar
    }));
}

// Pure policy evaluator (works identically in browser, Emulator, and Node unit tests)
export function evaluateUniverseAccess({
  universeId,
  actor,
  config = null,
  grant = null,
  nowMs = Date.now()
} = {}) {
  const def = getUniverseDefinition(universeId);
  if (!def) {
    return {
      allowed: false,
      isOwner: false,
      accessLevel: ACCESS_LEVELS.NO_ACCESS,
      reason: 'invalid_universe',
      allowedFeatures: [],
      isViewOnly: false,
      isExpired: false
    };
  }

  if (!actor || !actor.uid) {
    return {
      allowed: false,
      isOwner: false,
      accessLevel: ACCESS_LEVELS.NO_ACCESS,
      reason: 'unauthenticated',
      allowedFeatures: [],
      isViewOnly: false,
      isExpired: false
    };
  }

  const allFeatureKeys = def.features.map(f => f.key);

  if (actor.uid === def.ownerUid) {
    return {
      allowed: true,
      isOwner: true,
      accessLevel: ACCESS_LEVELS.FULL_ACCESS,
      reason: 'owner',
      allowedFeatures: allFeatureKeys,
      isViewOnly: false,
      isExpired: false
    };
  }

  const validFeatureSet = new Set(allFeatureKeys);

  // Explicit per-visitor grant overrides default universe mode
  if (grant && typeof grant === 'object') {
    const status = grant.status || GRANT_STATUS.PENDING;
    const expiresAtMs = toMillisSafe(grant.expiresAt);
    const isExpired = Boolean(expiresAtMs !== null && nowMs >= expiresAtMs);

    if (status === GRANT_STATUS.REVOKED) {
      return {
        allowed: false,
        isOwner: false,
        accessLevel: ACCESS_LEVELS.NO_ACCESS,
        reason: 'revoked',
        grant,
        allowedFeatures: [],
        isViewOnly: false,
        isExpired: false
      };
    }

    if (status === GRANT_STATUS.REJECTED) {
      return {
        allowed: false,
        isOwner: false,
        accessLevel: ACCESS_LEVELS.NO_ACCESS,
        reason: 'rejected',
        grant,
        allowedFeatures: [],
        isViewOnly: false,
        isExpired: false
      };
    }

    if (status === GRANT_STATUS.PENDING) {
      return {
        allowed: false,
        isOwner: false,
        accessLevel: ACCESS_LEVELS.NO_ACCESS,
        reason: 'pending',
        grant,
        allowedFeatures: [],
        isViewOnly: false,
        isExpired: false
      };
    }

    if (isExpired) {
      return {
        allowed: false,
        isOwner: false,
        accessLevel: ACCESS_LEVELS.NO_ACCESS,
        reason: 'expired',
        grant,
        allowedFeatures: [],
        isViewOnly: false,
        isExpired: true,
        expiresAtMs
      };
    }

    const level = grant.accessLevel || ACCESS_LEVELS.NO_ACCESS;
    if (level === ACCESS_LEVELS.NO_ACCESS) {
      return {
        allowed: false,
        isOwner: false,
        accessLevel: ACCESS_LEVELS.NO_ACCESS,
        reason: 'no_access',
        grant,
        allowedFeatures: [],
        isViewOnly: false,
        isExpired: false
      };
    }

    const requestedFeatures = Array.isArray(grant.allowedFeatures)
      ? grant.allowedFeatures.filter(k => validFeatureSet.has(k))
      : [];

    if (level === ACCESS_LEVELS.FULL_ACCESS) {
      return {
        allowed: true,
        isOwner: false,
        accessLevel: ACCESS_LEVELS.FULL_ACCESS,
        reason: 'granted_full',
        grant,
        allowedFeatures: allFeatureKeys,
        isViewOnly: false,
        isExpired: false,
        expiresAtMs
      };
    }

    if (level === ACCESS_LEVELS.LIMITED_ACCESS) {
      return {
        allowed: true,
        isOwner: false,
        accessLevel: ACCESS_LEVELS.LIMITED_ACCESS,
        reason: 'granted_limited',
        grant,
        allowedFeatures: requestedFeatures,
        isViewOnly: false,
        isExpired: false,
        expiresAtMs
      };
    }

    if (level === ACCESS_LEVELS.VIEW_ONLY) {
      return {
        allowed: true,
        isOwner: false,
        accessLevel: ACCESS_LEVELS.VIEW_ONLY,
        reason: 'granted_view_only',
        grant,
        allowedFeatures: requestedFeatures.length > 0 ? requestedFeatures : allFeatureKeys,
        isViewOnly: true,
        isExpired: false,
        expiresAtMs
      };
    }
  }

  // Fallback to owner's defaultMode when no grant exists for this visitor yet
  const defaultMode = config?.defaultMode || ACCESS_MODES.OPEN_FRIENDS;
  if (defaultMode === ACCESS_MODES.PRIVATE_LOCK) {
    return {
      allowed: false,
      isOwner: false,
      accessLevel: ACCESS_LEVELS.NO_ACCESS,
      reason: 'private_lock',
      allowedFeatures: [],
      isViewOnly: false,
      isExpired: false
    };
  }
  if (defaultMode === ACCESS_MODES.APPROVAL_REQUIRED) {
    return {
      allowed: false,
      isOwner: false,
      accessLevel: ACCESS_LEVELS.NO_ACCESS,
      reason: 'approval_required',
      allowedFeatures: [],
      isViewOnly: false,
      isExpired: false
    };
  }

  return {
    allowed: true,
    isOwner: false,
    accessLevel: ACCESS_LEVELS.FULL_ACCESS,
    reason: 'default_open_friends',
    allowedFeatures: allFeatureKeys,
    isViewOnly: false,
    isExpired: false
  };
}

export function canAccessUniverseFeature(evaluation, featureKey) {
  if (!evaluation || !evaluation.allowed) return false;
  if (evaluation.isOwner) return true;
  if (evaluation.accessLevel === ACCESS_LEVELS.FULL_ACCESS) return true;
  if (!featureKey) return true;
  return Array.isArray(evaluation.allowedFeatures) && evaluation.allowedFeatures.includes(featureKey);
}

// ============================================================================
// RUNTIME ACTIVE SESSION STATE (IN-MEMORY + LIVE FIRESTORE ENFORCEMENT)
// ============================================================================

let activeVisitContext = null; // { universeId, actor, evaluation, visitId, heartbeatTimer, unsubConfig, unsubGrant, startedAtMs, onRevoked }
const activeVisitorListeners = new Set();

export function onActiveUniverseRuleChange(cb) {
  if (typeof cb !== 'function') return () => {};
  activeVisitorListeners.add(cb);
  return () => activeVisitorListeners.delete(cb);
}

function notifyActiveUniverseRuleChange() {
  for (const cb of activeVisitorListeners) {
    try { cb(activeVisitContext); } catch (_) {}
  }
}

export function getActiveUniverseContext() {
  return activeVisitContext;
}

export function isFeatureRestrictedInActiveUniverse(universeKeyOrAlias, featureKey) {
  const uId = normalizeUniverseId(universeKeyOrAlias);
  if (!uId) return { blocked: false, viewOnly: false, evaluation: null };

  const actor = resolveAuthenticatedActor();
  if (!actor) return { blocked: false, viewOnly: false, evaluation: null };
  if (isUniverseOwner(uId, auth?.currentUser || null)) {
    return { blocked: false, viewOnly: false, evaluation: { allowed: true, isOwner: true, accessLevel: ACCESS_LEVELS.FULL_ACCESS } };
  }

  if (activeVisitContext && activeVisitContext.universeId === uId) {
    const evalRes = activeVisitContext.evaluation;
    const allowed = canAccessUniverseFeature(evalRes, featureKey);
    return {
      blocked: !allowed,
      viewOnly: Boolean(evalRes?.isViewOnly),
      evaluation: evalRes
    };
  }

  return { blocked: false, viewOnly: false, evaluation: null };
}

// ============================================================================
// FIRESTORE BACKEND ADAPTERS (WITH MEMORY TEST ADAPTER FOR NODE SUITES)
// ============================================================================

const memoryAdapter = {
  configs: new Map(),
  grants: new Map(),
  visits: new Map()
};

function hasLiveFirestore() {
  return Boolean(isFirebaseConfigured() && db && auth && auth.currentUser);
}

export function __resetUniverseRulesMemoryStore() {
  memoryAdapter.configs.clear();
  memoryAdapter.grants.clear();
  memoryAdapter.visits.clear();
}

export async function fetchUniverseAccessConfig(universeKeyOrAlias) {
  const def = getUniverseDefinition(universeKeyOrAlias);
  if (!def) throw new Error('Universe tidak dikenali.');

  if (!hasLiveFirestore()) {
    return memoryAdapter.configs.get(def.universeId) || {
      universeId: def.universeId,
      ownerUid: def.ownerUid,
      ownerChar: def.ownerChar,
      defaultMode: ACCESS_MODES.OPEN_FRIENDS,
      requireApprovalForRequests: true,
      allowAccessRequests: true,
      welcomeNote: ''
    };
  }

  const ref = doc(db, 'universe_access_configs', def.universeId);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    return {
      universeId: def.universeId,
      ownerUid: def.ownerUid,
      ownerChar: def.ownerChar,
      defaultMode: ACCESS_MODES.OPEN_FRIENDS,
      requireApprovalForRequests: true,
      allowAccessRequests: true,
      welcomeNote: ''
    };
  }
  return snap.data();
}

export async function saveUniverseAccessConfig(universeKeyOrAlias, partialConfig = {}, actorUser = null) {
  const def = getUniverseDefinition(universeKeyOrAlias);
  if (!def) throw new Error('Universe tidak dikenali.');
  const actor = resolveAuthenticatedActor(actorUser);
  if (!actor || actor.uid !== def.ownerUid) {
    throw new Error('Hanya pemilik resmi universe ini yang dapat mengubah aturan akses.');
  }

  const validModes = Object.values(ACCESS_MODES);
  const defaultMode = validModes.includes(partialConfig.defaultMode)
    ? partialConfig.defaultMode
    : ACCESS_MODES.OPEN_FRIENDS;

  const payload = {
    universeId: def.universeId,
    ownerUid: def.ownerUid,
    ownerChar: def.ownerChar,
    defaultMode,
    requireApprovalForRequests: partialConfig.requireApprovalForRequests !== false,
    allowAccessRequests: partialConfig.allowAccessRequests !== false,
    welcomeNote: typeof partialConfig.welcomeNote === 'string' ? partialConfig.welcomeNote.slice(0, 300) : '',
    updatedBy: actor.uid,
    updatedAt: hasLiveFirestore() ? serverTimestamp() : Date.now()
  };

  if (!hasLiveFirestore()) {
    memoryAdapter.configs.set(def.universeId, { ...payload, updatedAt: Date.now() });
    return memoryAdapter.configs.get(def.universeId);
  }

  await setDoc(doc(db, 'universe_access_configs', def.universeId), payload);
  return payload;
}

export async function fetchVisitorGrant(universeKeyOrAlias, visitorUid) {
  const def = getUniverseDefinition(universeKeyOrAlias);
  if (!def || !visitorUid || visitorUid === def.ownerUid) return null;

  const grantId = buildGrantDocId(def.universeId, visitorUid);
  if (!hasLiveFirestore()) {
    return memoryAdapter.grants.get(grantId) || null;
  }

  const snap = await getDoc(doc(db, 'universe_access_grants', grantId));
  return snap.exists() ? snap.data() : null;
}

export async function listUniverseGrants(universeKeyOrAlias, actorUser = null) {
  const def = getUniverseDefinition(universeKeyOrAlias);
  if (!def) throw new Error('Universe tidak dikenali.');
  const actor = resolveAuthenticatedActor(actorUser);
  if (!actor || actor.uid !== def.ownerUid) {
    throw new Error('Akses ditolak: hanya pemilik universe yang dapat melihat daftar izin pengunjung.');
  }

  if (!hasLiveFirestore()) {
    return Array.from(memoryAdapter.grants.values())
      .filter(g => g.universeId === def.universeId)
      .sort((a, b) => (toMillisSafe(b.updatedAt) || 0) - (toMillisSafe(a.updatedAt) || 0));
  }

  const q = query(
    collection(db, 'universe_access_grants'),
    where('universeId', '==', def.universeId),
    where('ownerUid', '==', def.ownerUid)
  );
  const snap = await getDocs(q);
  const list = [];
  snap.forEach(d => list.push(d.data()));
  list.sort((a, b) => (toMillisSafe(b.updatedAt) || 0) - (toMillisSafe(a.updatedAt) || 0));
  return list;
}

export async function saveVisitorGrant(universeKeyOrAlias, visitorUid, grantInput = {}, actorUser = null) {
  const def = getUniverseDefinition(universeKeyOrAlias);
  if (!def) throw new Error('Universe tidak dikenali.');
  const actor = resolveAuthenticatedActor(actorUser);
  if (!actor || actor.uid !== def.ownerUid) {
    throw new Error('Akses ditolak: hanya pemilik universe yang dapat mengatur izin pengunjung.');
  }

  const visitorMeta = Object.values(CANONICAL_CHARACTERS).find(c => c.uid === visitorUid);
  if (!visitorMeta || visitorMeta.uid === def.ownerUid) {
    throw new Error('Akun pengunjung tidak valid.');
  }

  const grantId = buildGrantDocId(def.universeId, visitorMeta.uid);
  const validLevels = Object.values(ACCESS_LEVELS);
  const accessLevel = validLevels.includes(grantInput.accessLevel)
    ? grantInput.accessLevel
    : ACCESS_LEVELS.FULL_ACCESS;
  const status = Object.values(GRANT_STATUS).includes(grantInput.status)
    ? grantInput.status
    : (accessLevel === ACCESS_LEVELS.NO_ACCESS ? GRANT_STATUS.REVOKED : GRANT_STATUS.APPROVED);

  const validFeatureSet = new Set(def.features.map(f => f.key));
  const allowedFeatures = Array.isArray(grantInput.allowedFeatures)
    ? Array.from(new Set(grantInput.allowedFeatures.filter(k => validFeatureSet.has(k)))).slice(0, 25)
    : [];

  const isTemporary = Boolean(grantInput.isTemporary && grantInput.expiresAt);
  let expiresAtVal = null;
  if (isTemporary && grantInput.expiresAt) {
    const ms = toMillisSafe(grantInput.expiresAt);
    expiresAtVal = ms ? (hasLiveFirestore() ? new Date(ms) : ms) : null;
  }

  const payload = {
    grantId,
    universeId: def.universeId,
    ownerUid: def.ownerUid,
    visitorUid: visitorMeta.uid,
    visitorChar: visitorMeta.id,
    visitorName: visitorMeta.name,
    status,
    accessLevel,
    allowedFeatures,
    isTemporary: Boolean(expiresAtVal),
    expiresAt: expiresAtVal,
    requestMessage: typeof grantInput.requestMessage === 'string' ? grantInput.requestMessage.slice(0, 300) : '',
    ownerNote: typeof grantInput.ownerNote === 'string' ? grantInput.ownerNote.slice(0, 300) : '',
    grantedBy: def.ownerUid,
    requestedAt: grantInput.requestedAt || (hasLiveFirestore() ? serverTimestamp() : Date.now()),
    updatedAt: hasLiveFirestore() ? serverTimestamp() : Date.now(),
    revokedAt: status === GRANT_STATUS.REVOKED ? (hasLiveFirestore() ? serverTimestamp() : Date.now()) : null
  };

  if (!hasLiveFirestore()) {
    memoryAdapter.grants.set(grantId, {
      ...payload,
      expiresAt: toMillisSafe(expiresAtVal),
      requestedAt: toMillisSafe(payload.requestedAt) || Date.now(),
      updatedAt: Date.now(),
      revokedAt: status === GRANT_STATUS.REVOKED ? Date.now() : null
    });
    return memoryAdapter.grants.get(grantId);
  }

  await setDoc(doc(db, 'universe_access_grants', grantId), payload);
  return payload;
}

export async function revokeVisitorAccess(universeKeyOrAlias, visitorUid, ownerNote = '', actorUser = null) {
  const saved = await saveVisitorGrant(universeKeyOrAlias, visitorUid, {
    status: GRANT_STATUS.REVOKED,
    accessLevel: ACCESS_LEVELS.NO_ACCESS,
    allowedFeatures: [],
    isTemporary: false,
    expiresAt: null,
    ownerNote
  }, actorUser);

  // Also terminate any open live session for this visitor cleanly as access_revoked
  const def = getUniverseDefinition(universeKeyOrAlias);
  if (def && hasLiveFirestore()) {
    try {
      const q = query(
        collection(db, 'universe_visit_logs'),
        where('universeId', '==', def.universeId),
        where('ownerUid', '==', def.ownerUid),
        where('visitorUid', '==', visitorUid),
        where('status', '==', VISIT_STATUS.ACTIVE)
      );
      const snap = await getDocs(q);
      const tasks = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const enteredMs = toMillisSafe(d.enteredAt) || Date.now();
        const durSec = Math.max(0, Math.round((Date.now() - enteredMs) / 1000));
        tasks.push(updateDoc(docSnap.ref, {
          status: VISIT_STATUS.COMPLETED,
          exitedAt: serverTimestamp(),
          durationSeconds: durSec,
          endedReason: 'access_revoked'
        }));
      });
      await Promise.all(tasks);
    } catch (_) {}
  } else if (def && !hasLiveFirestore()) {
    for (const [k, v] of memoryAdapter.visits.entries()) {
      if (v.universeId === def.universeId && v.visitorUid === visitorUid && v.status === VISIT_STATUS.ACTIVE) {
        const durSec = Math.max(0, Math.round((Date.now() - (toMillisSafe(v.enteredAt) || Date.now())) / 1000));
        memoryAdapter.visits.set(k, {
          ...v,
          status: VISIT_STATUS.COMPLETED,
          exitedAt: Date.now(),
          durationSeconds: durSec,
          endedReason: 'access_revoked'
        });
      }
    }
  }

  return saved;
}

export async function requestUniverseAccess(universeKeyOrAlias, message = '', actorUser = null) {
  const def = getUniverseDefinition(universeKeyOrAlias);
  if (!def) throw new Error('Universe tidak dikenali.');
  const actor = resolveAuthenticatedActor(actorUser);
  if (!actor) throw new Error('Silakan login dengan akun karaktermu terlebih dahulu.');
  if (actor.uid === def.ownerUid) {
    throw new Error('Kamu adalah pemilik universe ini.');
  }

  const grantId = buildGrantDocId(def.universeId, actor.uid);
  const cleanMsg = typeof message === 'string' ? message.trim().slice(0, 300) : '';

  if (!hasLiveFirestore()) {
    const existing = memoryAdapter.grants.get(grantId);
    if (existing && existing.status === GRANT_STATUS.APPROVED && existing.accessLevel !== ACCESS_LEVELS.NO_ACCESS) {
      return existing;
    }
    const reqDoc = {
      grantId,
      universeId: def.universeId,
      ownerUid: def.ownerUid,
      visitorUid: actor.uid,
      visitorChar: actor.charKey,
      visitorName: actor.name,
      status: GRANT_STATUS.PENDING,
      accessLevel: ACCESS_LEVELS.NO_ACCESS,
      allowedFeatures: [],
      isTemporary: false,
      expiresAt: null,
      requestMessage: cleanMsg,
      ownerNote: '',
      grantedBy: '',
      requestedAt: Date.now(),
      updatedAt: Date.now(),
      revokedAt: null
    };
    memoryAdapter.grants.set(grantId, reqDoc);
    return reqDoc;
  }

  const ref = doc(db, 'universe_access_grants', grantId);
  const existingSnap = await getDoc(ref);
  if (existingSnap.exists()) {
    const existing = existingSnap.data();
    if (!['pending', 'rejected', 'revoked'].includes(existing.status)) {
      throw new Error('Status izin kamu saat ini tidak memerlukan pengajuan ulang.');
    }
    await updateDoc(ref, {
      status: GRANT_STATUS.PENDING,
      requestMessage: cleanMsg,
      visitorName: actor.name,
      requestedAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return { ...existing, status: GRANT_STATUS.PENDING, requestMessage: cleanMsg };
  }

  const payload = {
    grantId,
    universeId: def.universeId,
    ownerUid: def.ownerUid,
    visitorUid: actor.uid,
    visitorChar: actor.charKey,
    visitorName: actor.name,
    status: GRANT_STATUS.PENDING,
    accessLevel: ACCESS_LEVELS.NO_ACCESS,
    allowedFeatures: [],
    isTemporary: false,
    expiresAt: null,
    requestMessage: cleanMsg,
    ownerNote: '',
    grantedBy: '',
    requestedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    revokedAt: null
  };
  await setDoc(ref, payload);
  return payload;
}

export async function checkVisitorUniverseAccess(universeKeyOrAlias, actorUser = null) {
  const def = getUniverseDefinition(universeKeyOrAlias);
  const actor = resolveAuthenticatedActor(actorUser);
  if (!def || !actor) {
    return evaluateUniverseAccess({ universeId: universeKeyOrAlias, actor });
  }
  if (actor.uid === def.ownerUid) {
    return evaluateUniverseAccess({ universeId: def.universeId, actor });
  }

  const [config, grant] = await Promise.all([
    fetchUniverseAccessConfig(def.universeId).catch(() => null),
    fetchVisitorGrant(def.universeId, actor.uid).catch(() => null)
  ]);

  return evaluateUniverseAccess({
    universeId: def.universeId,
    actor,
    config,
    grant,
    nowMs: Date.now()
  });
}

// ============================================================================
// VISITOR HISTORY & LIVE PRESENCE (SERVER-TRUSTED TIMESTAMPS + RECOVERY)
// ============================================================================

function getClientDeviceHint() {
  if (typeof navigator === 'undefined') return 'Desktop';
  const ua = navigator.userAgent || '';
  const isMobile = /Mobi|Android|iPhone|iPad/i.test(ua);
  const browser = /Edg/i.test(ua) ? 'Edge' : /Chrome/i.test(ua) ? 'Chrome' : /Firefox/i.test(ua) ? 'Firefox' : /Safari/i.test(ua) ? 'Safari' : 'Browser';
  return `${isMobile ? 'Mobile' : 'Desktop'} · ${browser}`.slice(0, 80);
}

export async function recoverStaleVisitorSessions(universeKeyOrAlias, visitorUid, currentVisitId = null) {
  const def = getUniverseDefinition(universeKeyOrAlias);
  if (!def || !visitorUid || visitorUid === def.ownerUid) return 0;

  let recovered = 0;
  if (!hasLiveFirestore()) {
    for (const [id, v] of memoryAdapter.visits.entries()) {
      if (v.universeId === def.universeId && v.visitorUid === visitorUid && v.status === VISIT_STATUS.ACTIVE && id !== currentVisitId) {
        const lastHb = toMillisSafe(v.lastHeartbeatAt) || toMillisSafe(v.enteredAt) || Date.now();
        const enteredMs = toMillisSafe(v.enteredAt) || lastHb;
        memoryAdapter.visits.set(id, {
          ...v,
          status: VISIT_STATUS.INACTIVE_TIMEOUT,
          exitedAt: null,
          durationSeconds: Math.max(0, Math.round((lastHb - enteredMs) / 1000)),
          endedReason: 'superseded_session'
        });
        recovered++;
      }
    }
    return recovered;
  }

  try {
    const q = query(
      collection(db, 'universe_visit_logs'),
      where('universeId', '==', def.universeId),
      where('visitorUid', '==', visitorUid),
      where('status', '==', VISIT_STATUS.ACTIVE)
    );
    const snap = await getDocs(q);
    const updates = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      if (d.visitId === currentVisitId) return;
      const enteredMs = toMillisSafe(d.enteredAt) || Date.now();
      const lastHbMs = toMillisSafe(d.lastHeartbeatAt) || enteredMs;
      const reason = (Date.now() - lastHbMs) >= VISIT_STALE_TIMEOUT_MS
        ? 'connection_lost_timeout'
        : 'superseded_session';
      updates.push(updateDoc(docSnap.ref, {
        status: VISIT_STATUS.INACTIVE_TIMEOUT,
        exitedAt: null,
        durationSeconds: Math.max(0, Math.round((lastHbMs - enteredMs) / 1000)),
        endedReason: reason
      }));
      recovered++;
    });
    await Promise.all(updates);
  } catch (_) {}
  return recovered;
}

export async function startUniverseVisitSession(universeKeyOrAlias, evaluation, { onRevoked } = {}) {
  await stopActiveUniverseVisitSession({ reason: 'superseded_session', graceful: true });

  const def = getUniverseDefinition(universeKeyOrAlias);
  const actor = resolveAuthenticatedActor();
  if (!def || !actor || actor.uid === def.ownerUid || !evaluation?.allowed) {
    return null;
  }

  const visitId = `vis_${def.universeId}_${actor.uid}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const ctx = {
    universeId: def.universeId,
    actor,
    evaluation,
    visitId,
    startedAtMs: Date.now(),
    heartbeatTimer: null,
    unsubGrant: null,
    unsubConfig: null,
    onRevoked: typeof onRevoked === 'function' ? onRevoked : null,
    latestConfig: null,
    latestGrant: evaluation.grant || null
  };
  activeVisitContext = ctx;
  notifyActiveUniverseRuleChange();

  // Recover any previously dropped active sessions from closed tabs without faking exitedAt
  await recoverStaleVisitorSessions(def.universeId, actor.uid, visitId);

  const accessSnapLevel = [ACCESS_LEVELS.FULL_ACCESS, ACCESS_LEVELS.LIMITED_ACCESS, ACCESS_LEVELS.VIEW_ONLY].includes(evaluation.accessLevel)
    ? evaluation.accessLevel
    : ACCESS_LEVELS.FULL_ACCESS;

  const visitDocPayload = {
    visitId,
    universeId: def.universeId,
    ownerUid: def.ownerUid,
    visitorUid: actor.uid,
    visitorChar: actor.charKey,
    visitorName: actor.name,
    accessLevelSnapshot: accessSnapLevel,
    status: VISIT_STATUS.ACTIVE,
    enteredAt: hasLiveFirestore() ? serverTimestamp() : Date.now(),
    lastHeartbeatAt: hasLiveFirestore() ? serverTimestamp() : Date.now(),
    exitedAt: null,
    durationSeconds: 0,
    endedReason: '',
    deviceHint: getClientDeviceHint()
  };

  if (hasLiveFirestore()) {
    try {
      await setDoc(doc(db, 'universe_visit_logs', visitId), visitDocPayload);
    } catch (err) {
      // Backend rejected entry (e.g., race with owner revocation!)
      activeVisitContext = null;
      notifyActiveUniverseRuleChange();
      if (ctx.onRevoked) {
        ctx.onRevoked({ reason: 'backend_denied', error: err });
      }
      return null;
    }

    // Live grant listener: revocations / downgrades take effect immediately mid-session
    const grantRef = doc(db, 'universe_access_grants', buildGrantDocId(def.universeId, actor.uid));
    const cfgRef = doc(db, 'universe_access_configs', def.universeId);

    const reEvaluateLive = () => {
      if (activeVisitContext !== ctx) return;
      const nextEval = evaluateUniverseAccess({
        universeId: def.universeId,
        actor,
        config: ctx.latestConfig,
        grant: ctx.latestGrant,
        nowMs: Date.now()
      });
      ctx.evaluation = nextEval;
      notifyActiveUniverseRuleChange();
      if (!nextEval.allowed && ctx.onRevoked) {
        const revCallback = ctx.onRevoked;
        stopActiveUniverseVisitSession({ reason: 'access_revoked', graceful: true }).catch(() => {});
        revCallback({ reason: nextEval.reason, evaluation: nextEval });
      }
    };

    ctx.unsubGrant = onSnapshot(grantRef, (snap) => {
      ctx.latestGrant = snap.exists() ? snap.data() : null;
      reEvaluateLive();
    }, () => {});

    ctx.unsubConfig = onSnapshot(cfgRef, (snap) => {
      ctx.latestConfig = snap.exists() ? snap.data() : null;
      reEvaluateLive();
    }, () => {});

    ctx.heartbeatTimer = setInterval(() => {
      if (activeVisitContext !== ctx || !hasLiveFirestore()) return;
      const durSec = Math.max(0, Math.round((Date.now() - ctx.startedAtMs) / 1000));
      updateDoc(doc(db, 'universe_visit_logs', visitId), {
        status: VISIT_STATUS.ACTIVE,
        lastHeartbeatAt: serverTimestamp(),
        durationSeconds: durSec
      }).catch(() => {});
    }, VISIT_HEARTBEAT_INTERVAL_MS);
  } else {
    memoryAdapter.visits.set(visitId, visitDocPayload);
  }

  return ctx;
}

export async function stopActiveUniverseVisitSession({ reason = 'user_exit', graceful = true } = {}) {
  const ctx = activeVisitContext;
  if (!ctx) return;
  activeVisitContext = null;

  if (ctx.heartbeatTimer) {
    clearInterval(ctx.heartbeatTimer);
    ctx.heartbeatTimer = null;
  }
  if (typeof ctx.unsubGrant === 'function') {
    try { ctx.unsubGrant(); } catch (_) {}
    ctx.unsubGrant = null;
  }
  if (typeof ctx.unsubConfig === 'function') {
    try { ctx.unsubConfig(); } catch (_) {}
    ctx.unsubConfig = null;
  }
  notifyActiveUniverseRuleChange();

  const durSec = Math.max(0, Math.round((Date.now() - (ctx.startedAtMs || Date.now())) / 1000));

  if (!hasLiveFirestore()) {
    const existing = memoryAdapter.visits.get(ctx.visitId);
    if (existing && existing.status === VISIT_STATUS.ACTIVE) {
      memoryAdapter.visits.set(ctx.visitId, {
        ...existing,
        status: graceful ? VISIT_STATUS.COMPLETED : VISIT_STATUS.INACTIVE_TIMEOUT,
        exitedAt: graceful ? Date.now() : null,
        durationSeconds: durSec,
        endedReason: graceful ? reason : 'connection_lost_timeout'
      });
    }
    return;
  }

  try {
    const ref = doc(db, 'universe_visit_logs', ctx.visitId);
    if (graceful) {
      await updateDoc(ref, {
        status: VISIT_STATUS.COMPLETED,
        exitedAt: serverTimestamp(),
        durationSeconds: durSec,
        endedReason: reason === 'access_revoked' ? 'access_revoked' : 'user_exit'
      });
    } else {
      await updateDoc(ref, {
        status: VISIT_STATUS.INACTIVE_TIMEOUT,
        exitedAt: null,
        durationSeconds: durSec,
        endedReason: 'connection_lost_timeout'
      });
    }
  } catch (_) {}
}

export async function listUniverseVisitHistory(universeKeyOrAlias, actorUser = null) {
  const def = getUniverseDefinition(universeKeyOrAlias);
  if (!def) throw new Error('Universe tidak dikenali.');
  const actor = resolveAuthenticatedActor(actorUser);
  if (!actor || actor.uid !== def.ownerUid) {
    throw new Error('Privasi Terjaga: hanya pemilik universe yang dapat melihat Visitor History.');
  }

  if (!hasLiveFirestore()) {
    return Array.from(memoryAdapter.visits.values())
      .filter(v => v.universeId === def.universeId)
      .sort((a, b) => (toMillisSafe(b.enteredAt) || 0) - (toMillisSafe(a.enteredAt) || 0));
  }

  const q = query(
    collection(db, 'universe_visit_logs'),
    where('universeId', '==', def.universeId),
    where('ownerUid', '==', def.ownerUid)
  );
  const snap = await getDocs(q);
  const logs = [];
  snap.forEach(d => logs.push(d.data()));
  logs.sort((a, b) => (toMillisSafe(b.enteredAt) || 0) - (toMillisSafe(a.enteredAt) || 0));
  return logs;
}

export function subscribeUniverseVisitHistory(universeKeyOrAlias, callback, onError = null, actorUser = null) {
  const def = getUniverseDefinition(universeKeyOrAlias);
  const actor = resolveAuthenticatedActor(actorUser);
  if (!def || !actor || actor.uid !== def.ownerUid) {
    if (typeof onError === 'function') onError(new Error('Akses ditolak.'));
    return () => {};
  }

  if (!hasLiveFirestore()) {
    const emit = () => {
      const logs = Array.from(memoryAdapter.visits.values())
        .filter(v => v.universeId === def.universeId)
        .sort((a, b) => (toMillisSafe(b.enteredAt) || 0) - (toMillisSafe(a.enteredAt) || 0));
      callback(logs);
    };
    emit();
    return () => {};
  }

  const q = query(
    collection(db, 'universe_visit_logs'),
    where('universeId', '==', def.universeId),
    where('ownerUid', '==', def.ownerUid)
  );
  return onSnapshot(q, (snap) => {
    const logs = [];
    snap.forEach(d => logs.push(d.data()));
    logs.sort((a, b) => (toMillisSafe(b.enteredAt) || 0) - (toMillisSafe(a.enteredAt) || 0));
    callback(logs);
  }, (err) => {
    if (typeof onError === 'function') onError(err);
  });
}

export function classifyVisitSession(visit, nowMs = Date.now()) {
  if (!visit) return { state: VISIT_STATUS.INACTIVE_TIMEOUT, isLive: false, durationSeconds: 0 };
  const enteredMs = toMillisSafe(visit.enteredAt) || nowMs;
  const lastHbMs = toMillisSafe(visit.lastHeartbeatAt) || enteredMs;
  const exitedMs = toMillisSafe(visit.exitedAt);

  if (visit.status === VISIT_STATUS.ACTIVE) {
    const stale = (nowMs - lastHbMs) > VISIT_STALE_TIMEOUT_MS;
    if (stale) {
      return {
        state: VISIT_STATUS.INACTIVE_TIMEOUT,
        isLive: false,
        durationSeconds: visit.durationSeconds || Math.max(0, Math.round((lastHbMs - enteredMs) / 1000)),
        enteredMs,
        lastHbMs,
        exitedMs: null
      };
    }
    return {
      state: VISIT_STATUS.ACTIVE,
      isLive: true,
      durationSeconds: Math.max(0, Math.round((nowMs - enteredMs) / 1000)),
      enteredMs,
      lastHbMs,
      exitedMs: null
    };
  }

  if (visit.status === VISIT_STATUS.INACTIVE_TIMEOUT) {
    return {
      state: VISIT_STATUS.INACTIVE_TIMEOUT,
      isLive: false,
      durationSeconds: visit.durationSeconds ?? Math.max(0, Math.round((lastHbMs - enteredMs) / 1000)),
      enteredMs,
      lastHbMs,
      exitedMs: null
    };
  }

  return {
    state: VISIT_STATUS.COMPLETED,
    isLive: false,
    durationSeconds: visit.durationSeconds ?? (exitedMs ? Math.max(0, Math.round((exitedMs - enteredMs) / 1000)) : 0),
    enteredMs,
    lastHbMs,
    exitedMs
  };
}

export async function markVisitSessionInactiveByOwner(universeKeyOrAlias, visitId, actorUser = null) {
  const def = getUniverseDefinition(universeKeyOrAlias);
  const actor = resolveAuthenticatedActor(actorUser);
  if (!def || !actor || actor.uid !== def.ownerUid) {
    throw new Error('Hanya pemilik universe yang dapat mengelola sesi ini.');
  }

  if (!hasLiveFirestore()) {
    const existing = memoryAdapter.visits.get(visitId);
    if (existing && existing.universeId === def.universeId && existing.status === VISIT_STATUS.ACTIVE) {
      const lastHb = toMillisSafe(existing.lastHeartbeatAt) || toMillisSafe(existing.enteredAt) || Date.now();
      const entered = toMillisSafe(existing.enteredAt) || lastHb;
      memoryAdapter.visits.set(visitId, {
        ...existing,
        status: VISIT_STATUS.INACTIVE_TIMEOUT,
        exitedAt: null,
        durationSeconds: Math.max(0, Math.round((lastHb - entered) / 1000)),
        endedReason: 'owner_cleanup'
      });
    }
    return;
  }

  const ref = doc(db, 'universe_visit_logs', visitId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const d = snap.data();
  if (d.universeId !== def.universeId || d.status !== VISIT_STATUS.ACTIVE) return;
  const lastHb = toMillisSafe(d.lastHeartbeatAt) || toMillisSafe(d.enteredAt) || Date.now();
  const entered = toMillisSafe(d.enteredAt) || lastHb;
  await updateDoc(ref, {
    status: VISIT_STATUS.INACTIVE_TIMEOUT,
    exitedAt: null,
    durationSeconds: Math.max(0, Math.round((lastHb - entered) / 1000)),
    endedReason: 'owner_cleanup'
  });
}

// Best-effort unload recovery marker so closing the browser doesn't hang or write fake exit times
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => {
    if (activeVisitContext) {
      stopActiveUniverseVisitSession({ reason: 'connection_lost_timeout', graceful: false }).catch(() => {});
    }
  });
}
