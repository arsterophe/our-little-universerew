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
  LIMITED_ACCESS: 'limited_access',
  APPROVAL_REQUIRED: 'approval_required',
  PRIVATE_LOCK: 'private_lock'
};

export const FEATURE_PERMISSIONS = {
  ALLOWED: 'allowed',
  VIEW_ONLY: 'view_only',
  DENIED: 'denied'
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
      { key: 'behind', label: 'Behind the Witch', icon: '🔮', category: 'Konten' },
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
      { key: 'behind', label: 'Behind the Fairy', icon: '🧚', category: 'Konten' },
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
      { key: 'kolam_berendam', label: 'Kolam Berendam Kristal', icon: '💧', category: 'Lokasi' },
      { key: 'sungai_kristal', label: 'Sungai Kristal', icon: '✧', category: 'Lokasi' },
      { key: 'art_gallery', label: 'Moonlit Art Gallery', icon: '🎨', category: 'Konten' },
      { key: 'stories', label: 'Story', icon: '📖', category: 'Konten' },
      { key: 'behind', label: 'Behind the Shadow', icon: '🌓', category: 'Konten' },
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
      { key: 'behind', label: 'Behind the Pinwheel', icon: '🎐', category: 'Konten' },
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
      { key: 'behind', label: 'Behind the Yawn', icon: '⚡', category: 'Konten' },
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
      { key: 'behind', label: 'Behind the Lotus', icon: '🪷', category: 'Konten' },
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
      { key: 'behind', label: 'Behind the Ash', icon: '🐉', category: 'Konten' },
      { key: 'moments', label: 'Gallery / Moments', icon: '📸', category: 'Konten' },
      { key: 'photobooth', label: 'Photobooth', icon: '🎞️', category: 'Studio' },
      { key: 'orbit', label: 'Our Little Orbit Calendar', icon: '🪐', category: 'Jadwal' },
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
      { key: 'behind', label: 'Behind the Sanctuary', icon: '✨', category: 'Konten' },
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

export function getCharacterOriginUniverse(charKeyOrUid) {
  if (!charKeyOrUid) return null;
  const cleaned = String(charKeyOrUid).trim().toLowerCase();
  const matched = Object.values(CANONICAL_CHARACTERS).find(c =>
    c.uid === charKeyOrUid ||
    c.id === cleaned ||
    (cleaned === 'syma' && c.id === 'abil')
  );
  if (!matched) return null;
  return {
    uid: matched.uid,
    charKey: matched.id,
    name: matched.name,
    universeName: matched.universe,
    universeId: normalizeUniverseId(matched.universe),
    avatar: matched.avatar,
    symbol: matched.symbol
  };
}

export function buildFeaturePermissionsMap(universeKeyOrAlias, overrides = {}, fallbackPermission = FEATURE_PERMISSIONS.ALLOWED) {
  const def = getUniverseDefinition(universeKeyOrAlias);
  if (!def) return {};
  const validPerms = new Set(Object.values(FEATURE_PERMISSIONS));
  const fallback = validPerms.has(fallbackPermission) ? fallbackPermission : FEATURE_PERMISSIONS.ALLOWED;
  const out = {};
  for (const feat of def.features) {
    const raw = overrides && typeof overrides === 'object' ? overrides[feat.key] : null;
    if (validPerms.has(raw)) {
      out[feat.key] = raw;
    } else if ((feat.key === 'kolam_berendam' || feat.key === 'sungai_kristal') && validPerms.has(overrides?.pond_river)) {
      out[feat.key] = overrides.pond_river;
    } else {
      out[feat.key] = fallback;
    }
  }
  return out;
}

const DEFAULT_LIMITED_READ_FEATURES = new Set([
  'residence', 'garden', 'gazebo', 'pond', 'kolam_berendam', 'sungai_kristal',
  'pond_river', 'art_gallery', 'library', 'stories', 'behind', 'moments'
]);

function normalizePermMapFromGrant(def, grant, allFeatureKeys, validFeatureSet) {
  const level = grant.accessLevel || ACCESS_LEVELS.NO_ACCESS;
  const requestedFeatures = Array.isArray(grant.allowedFeatures)
    ? grant.allowedFeatures.filter(k => validFeatureSet.has(k) || k === 'pond_river')
    : [];
  const legacyAllowedSet = new Set(requestedFeatures);
  if (legacyAllowedSet.has('pond_river')) {
    legacyAllowedSet.add('kolam_berendam');
    legacyAllowedSet.add('sungai_kristal');
  }

  const rawMap = grant.featurePermissions && typeof grant.featurePermissions === 'object'
    ? grant.featurePermissions
    : null;
  const hasExplicitMap = Boolean(rawMap && Object.keys(rawMap).length > 0);
  const validPerms = new Set(Object.values(FEATURE_PERMISSIONS));

  const permMap = {};
  for (const key of allFeatureKeys) {
    if (hasExplicitMap) {
      let explicitVal = rawMap[key];
      if (!explicitVal && (key === 'kolam_berendam' || key === 'sungai_kristal')) {
        explicitVal = rawMap.pond_river;
      }
      if (validPerms.has(explicitVal)) {
        permMap[key] = explicitVal;
        continue;
      }
    }
    if (level === ACCESS_LEVELS.FULL_ACCESS) {
      permMap[key] = FEATURE_PERMISSIONS.ALLOWED;
    } else if (level === ACCESS_LEVELS.LIMITED_ACCESS) {
      permMap[key] = legacyAllowedSet.has(key) ? FEATURE_PERMISSIONS.ALLOWED : FEATURE_PERMISSIONS.DENIED;
    } else if (level === ACCESS_LEVELS.VIEW_ONLY) {
      if (legacyAllowedSet.size > 0) {
        permMap[key] = legacyAllowedSet.has(key) ? FEATURE_PERMISSIONS.VIEW_ONLY : FEATURE_PERMISSIONS.DENIED;
      } else {
        permMap[key] = FEATURE_PERMISSIONS.VIEW_ONLY;
      }
    } else {
      permMap[key] = FEATURE_PERMISSIONS.DENIED;
    }
  }
  return permMap;
}

export function buildDefaultLimitedPermissions(universeKeyOrAlias, customOverrides = null) {
  const def = getUniverseDefinition(universeKeyOrAlias);
  if (!def) return {};
  const validPerms = new Set(Object.values(FEATURE_PERMISSIONS));
  const map = {};
  const hasCustom = customOverrides && typeof customOverrides === 'object' && Object.keys(customOverrides).length > 0;
  for (const feat of def.features) {
    const raw = hasCustom ? customOverrides[feat.key] : null;
    if (validPerms.has(raw)) {
      map[feat.key] = raw;
    } else if (DEFAULT_LIMITED_READ_FEATURES.has(feat.key)) {
      map[feat.key] = FEATURE_PERMISSIONS.VIEW_ONLY;
    } else {
      map[feat.key] = FEATURE_PERMISSIONS.DENIED;
    }
  }
  return map;
}

let serverClockOffsetMs = 0;

export function syncServerClockFromTimestamp(ts) {
  const serverMs = toMillisSafe(ts);
  if (serverMs !== null && Number.isFinite(serverMs)) {
    const nextOffset = serverMs - Date.now();
    // Guard against stale historical timestamps distorting offset; serverTimestamp write readbacks are within a reasonable window
    if (Math.abs(nextOffset) <= 7 * 24 * 60 * 60 * 1000) {
      serverClockOffsetMs = nextOffset;
    }
  }
  return serverClockOffsetMs;
}

export function getServerNowMs(explicitNowMs = null) {
  if (typeof explicitNowMs === 'number' && Number.isFinite(explicitNowMs)) {
    return explicitNowMs;
  }
  return Date.now() + serverClockOffsetMs;
}

// Pure policy evaluator (works identically in browser, Emulator, and Node unit tests)
export function evaluateUniverseAccess({
  universeId,
  actor,
  config = null,
  grant = null,
  nowMs = getServerNowMs()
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
    const ownerPerms = Object.fromEntries(allFeatureKeys.map(k => [k, FEATURE_PERMISSIONS.ALLOWED]));
    return {
      allowed: true,
      isOwner: true,
      accessLevel: ACCESS_LEVELS.FULL_ACCESS,
      reason: 'owner',
      allowedFeatures: allFeatureKeys,
      featurePermissions: ownerPerms,
      isViewOnly: false,
      isExpired: false
    };
  }

  const validFeatureSet = new Set(allFeatureKeys);

  // Explicit per-visitor grant overrides default universe mode
  if (grant && typeof grant === 'object') {
    const status = grant.status || GRANT_STATUS.PENDING;
    const startsAtMs = toMillisSafe(grant.startsAt);
    const expiresAtMs = toMillisSafe(grant.expiresAt);
    const isScheduledFuture = Boolean(startsAtMs !== null && nowMs < startsAtMs);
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
        isExpired: false,
        isScheduledFuture: false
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
        isExpired: false,
        isScheduledFuture: false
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
        isExpired: false,
        isScheduledFuture: false
      };
    }

    if (isScheduledFuture) {
      return {
        allowed: false,
        isOwner: false,
        accessLevel: ACCESS_LEVELS.NO_ACCESS,
        reason: 'not_started_yet',
        grant,
        allowedFeatures: [],
        isViewOnly: false,
        isExpired: false,
        isScheduledFuture: true,
        startsAtMs,
        expiresAtMs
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
        isScheduledFuture: false,
        startsAtMs,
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

    const featurePermissions = normalizePermMapFromGrant(def, grant, allFeatureKeys, validFeatureSet);
    const derivedAllowedFeatures = allFeatureKeys.filter(k => featurePermissions[k] !== FEATURE_PERMISSIONS.DENIED);
    const hasExplicitPerms = Boolean(grant.featurePermissions && Object.keys(grant.featurePermissions).length > 0);
    const anyAllowed = derivedAllowedFeatures.length > 0;
    const allViewOnly = anyAllowed && derivedAllowedFeatures.every(k => featurePermissions[k] === FEATURE_PERMISSIONS.VIEW_ONLY);

    if (level === ACCESS_LEVELS.FULL_ACCESS && !hasExplicitPerms) {
      return {
        allowed: true,
        isOwner: false,
        accessLevel: ACCESS_LEVELS.FULL_ACCESS,
        reason: 'granted_full',
        config,
        grant,
        allowedFeatures: allFeatureKeys,
        featurePermissions,
        isViewOnly: false,
        isExpired: false,
        expiresAtMs
      };
    }

    if (level === ACCESS_LEVELS.FULL_ACCESS && hasExplicitPerms) {
      const effectiveLevel = allViewOnly ? ACCESS_LEVELS.VIEW_ONLY : (derivedAllowedFeatures.length === allFeatureKeys.length && !derivedAllowedFeatures.some(k => featurePermissions[k] === FEATURE_PERMISSIONS.VIEW_ONLY) ? ACCESS_LEVELS.FULL_ACCESS : ACCESS_LEVELS.LIMITED_ACCESS);
      return {
        allowed: true,
        isOwner: false,
        accessLevel: effectiveLevel,
        reason: effectiveLevel === ACCESS_LEVELS.FULL_ACCESS ? 'granted_full' : 'granted_limited',
        config,
        grant,
        allowedFeatures: derivedAllowedFeatures,
        featurePermissions,
        isViewOnly: allViewOnly,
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
        config,
        grant,
        allowedFeatures: derivedAllowedFeatures,
        featurePermissions,
        isViewOnly: allViewOnly,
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
        config,
        grant,
        allowedFeatures: derivedAllowedFeatures,
        featurePermissions,
        isViewOnly: allViewOnly || true,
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
      config,
      allowedFeatures: [],
      featurePermissions: Object.fromEntries(allFeatureKeys.map(k => [k, FEATURE_PERMISSIONS.DENIED])),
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
      config,
      allowedFeatures: [],
      featurePermissions: Object.fromEntries(allFeatureKeys.map(k => [k, FEATURE_PERMISSIONS.DENIED])),
      isViewOnly: false,
      isExpired: false
    };
  }
  if (defaultMode === ACCESS_MODES.LIMITED_ACCESS) {
    const defPerms = buildDefaultLimitedPermissions(def.universeId, config?.defaultFeaturePermissions);
    const defAllowed = allFeatureKeys.filter(k => defPerms[k] !== FEATURE_PERMISSIONS.DENIED);
    const defAllView = defAllowed.length > 0 && defAllowed.every(k => defPerms[k] === FEATURE_PERMISSIONS.VIEW_ONLY);
    return {
      allowed: true,
      isOwner: false,
      accessLevel: ACCESS_LEVELS.LIMITED_ACCESS,
      reason: 'default_limited_access',
      config,
      allowedFeatures: defAllowed,
      featurePermissions: defPerms,
      isViewOnly: defAllView,
      isExpired: false
    };
  }

  return {
    allowed: true,
    isOwner: false,
    accessLevel: ACCESS_LEVELS.FULL_ACCESS,
    reason: 'default_open_friends',
    config,
    allowedFeatures: allFeatureKeys,
    featurePermissions: Object.fromEntries(allFeatureKeys.map(k => [k, FEATURE_PERMISSIONS.ALLOWED])),
    isViewOnly: false,
    isExpired: false
  };
}

export function getFeaturePermissionState(evaluation, featureKey) {
  if (!evaluation || !evaluation.allowed) return FEATURE_PERMISSIONS.DENIED;
  if (evaluation.isOwner) return FEATURE_PERMISSIONS.ALLOWED;
  if (!featureKey) {
    return evaluation.isViewOnly ? FEATURE_PERMISSIONS.VIEW_ONLY : FEATURE_PERMISSIONS.ALLOWED;
  }
  const map = evaluation.featurePermissions;
  if (map && typeof map === 'object') {
    if (map[featureKey]) return map[featureKey];
    if (featureKey === 'pond_river') {
      const p1 = map.kolam_berendam;
      const p2 = map.sungai_kristal;
      if (p1 === FEATURE_PERMISSIONS.ALLOWED || p2 === FEATURE_PERMISSIONS.ALLOWED) return FEATURE_PERMISSIONS.ALLOWED;
      if (p1 === FEATURE_PERMISSIONS.VIEW_ONLY || p2 === FEATURE_PERMISSIONS.VIEW_ONLY) return FEATURE_PERMISSIONS.VIEW_ONLY;
      if (p1 || p2) return FEATURE_PERMISSIONS.DENIED;
    }
    if ((featureKey === 'kolam_berendam' || featureKey === 'sungai_kristal') && map.pond_river) {
      return map.pond_river;
    }
  }
  if (evaluation.accessLevel === ACCESS_LEVELS.FULL_ACCESS) return FEATURE_PERMISSIONS.ALLOWED;
  const inAllowed = Array.isArray(evaluation.allowedFeatures) && (
    evaluation.allowedFeatures.includes(featureKey) ||
    ((featureKey === 'kolam_berendam' || featureKey === 'sungai_kristal') && evaluation.allowedFeatures.includes('pond_river'))
  );
  if (!inAllowed) return FEATURE_PERMISSIONS.DENIED;
  return evaluation.accessLevel === ACCESS_LEVELS.VIEW_ONLY ? FEATURE_PERMISSIONS.VIEW_ONLY : FEATURE_PERMISSIONS.ALLOWED;
}

export function canAccessUniverseFeature(evaluation, featureKey) {
  return getFeaturePermissionState(evaluation, featureKey) !== FEATURE_PERMISSIONS.DENIED;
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
  if (!uId) return { blocked: false, viewOnly: false, permission: FEATURE_PERMISSIONS.ALLOWED, evaluation: null };

  const actor = resolveAuthenticatedActor();
  if (!actor) return { blocked: false, viewOnly: false, permission: FEATURE_PERMISSIONS.ALLOWED, evaluation: null };
  if (isUniverseOwner(uId, auth?.currentUser || null)) {
    return {
      blocked: false,
      viewOnly: false,
      permission: FEATURE_PERMISSIONS.ALLOWED,
      evaluation: { allowed: true, isOwner: true, accessLevel: ACCESS_LEVELS.FULL_ACCESS }
    };
  }

  if (activeVisitContext && activeVisitContext.universeId === uId) {
    const evalRes = activeVisitContext.evaluation;
    const perm = getFeaturePermissionState(evalRes, featureKey);
    return {
      blocked: perm === FEATURE_PERMISSIONS.DENIED,
      viewOnly: perm === FEATURE_PERMISSIONS.VIEW_ONLY,
      permission: perm,
      evaluation: evalRes
    };
  }

  return { blocked: false, viewOnly: false, permission: FEATURE_PERMISSIONS.ALLOWED, evaluation: null };
}

// ============================================================================
// FIRESTORE BACKEND ADAPTERS (WITH MEMORY TEST ADAPTER FOR NODE SUITES)
// ============================================================================

const memoryAdapter = {
  configs: new Map(),
  grants: new Map(),
  visits: new Map()
};

const memoryGrantSubscribers = new Set();
const memoryConfigSubscribers = new Set();

function emitMemoryGrantsChanged() {
  for (const fn of memoryGrantSubscribers) {
    try { fn(); } catch (_) {}
  }
}

function emitMemoryConfigsChanged(universeId) {
  for (const fn of memoryConfigSubscribers) {
    try { fn(universeId); } catch (_) {}
  }
}

export function formatUniverseRulesError(err, fallback = 'Terjadi kesalahan saat memproses permintaan.') {
  const code = String(err?.code || '').toLowerCase();
  const rawMsg = String(err?.message || '').trim();
  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

  if (code === 'permission-denied' || /permission[- ]denied|insufficient permissions/i.test(rawMsg)) {
    return 'Permission denied — izin Firestore ditolak untuk akun ini.';
  }
  if (
    isOffline ||
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    rawMsg === 'firestore_read_timeout' ||
    /network|offline|failed to fetch|timeout|unavailable/i.test(rawMsg)
  ) {
    return 'Koneksi terputus — tidak dapat terhubung ke server Firestore.';
  }
  if (code === 'not-found' || /not[- ]found/i.test(rawMsg)) {
    return 'Dokumen tidak ditemukan di Firestore.';
  }
  if (code === 'invalid-argument' || code === 'failed-precondition' || /tidak valid|invalid/i.test(rawMsg)) {
    return rawMsg && !/^firebase/i.test(rawMsg) ? `Data tidak valid (${rawMsg}).` : 'Data tidak valid.';
  }
  if (code === 'unauthenticated' || /unauthenticated/i.test(rawMsg)) {
    return 'Sesi login berakhir. Silakan login ulang terlebih dahulu.';
  }
  if (rawMsg) {
    return code ? `${rawMsg} (${code})` : rawMsg;
  }
  return fallback;
}

function hasLiveFirestore() {
  return Boolean(isFirebaseConfigured() && db && auth && auth.currentUser);
}

export function __resetUniverseRulesMemoryStore() {
  memoryAdapter.configs.clear();
  memoryAdapter.grants.clear();
  memoryAdapter.visits.clear();
  clearUniverseRulesCache();
}

const RULES_READ_CACHE_TTL_MS = 15000;
const RULES_READ_TIMEOUT_MS = 5500;
const rulesReadCache = new Map();

export function clearUniverseRulesCache(universeId = null) {
  if (!universeId) {
    rulesReadCache.clear();
    return;
  }
  const prefix = `${universeId}:`;
  for (const key of rulesReadCache.keys()) {
    if (key.startsWith(prefix)) {
      rulesReadCache.delete(key);
    }
  }
}

function getCachedRulesValue(cacheKey) {
  const entry = rulesReadCache.get(cacheKey);
  if (!entry) return undefined;
  if (Date.now() - entry.ts > RULES_READ_CACHE_TTL_MS) {
    rulesReadCache.delete(cacheKey);
    return undefined;
  }
  return entry.val;
}

function setCachedRulesValue(cacheKey, val) {
  rulesReadCache.set(cacheKey, { ts: Date.now(), val });
}

function withFirestoreTimeout(promise, ms = RULES_READ_TIMEOUT_MS) {
  let timer = null;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('firestore_read_timeout')), ms);
    })
  ]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function buildDefaultUniverseConfigFallback(def) {
  return {
    universeId: def.universeId,
    ownerUid: def.ownerUid,
    ownerChar: def.ownerChar,
    defaultMode: ACCESS_MODES.OPEN_FRIENDS,
    isConfigured: false,
    defaultFeaturePermissions: {},
    requireApprovalForRequests: true,
    allowAccessRequests: true,
    welcomeNote: ''
  };
}

function normalizePersistedUniverseConfig(def, rawData) {
  const validModes = Object.values(ACCESS_MODES);
  const safeMode = validModes.includes(rawData?.defaultMode)
    ? rawData.defaultMode
    : ACCESS_MODES.OPEN_FRIENDS;
  return {
    universeId: def.universeId,
    ownerUid: def.ownerUid,
    ownerChar: def.ownerChar,
    ...rawData,
    defaultMode: safeMode,
    defaultFeaturePermissions: rawData?.defaultFeaturePermissions && typeof rawData.defaultFeaturePermissions === 'object'
      ? rawData.defaultFeaturePermissions
      : {},
    requireApprovalForRequests: rawData?.requireApprovalForRequests !== false,
    allowAccessRequests: rawData?.allowAccessRequests !== false,
    welcomeNote: typeof rawData?.welcomeNote === 'string' ? rawData.welcomeNote : '',
    isConfigured: true
  };
}

export async function fetchUniverseAccessConfig(universeKeyOrAlias, { bypassCache = false } = {}) {
  const def = getUniverseDefinition(universeKeyOrAlias);
  if (!def) throw new Error('Universe tidak dikenali.');

  if (!hasLiveFirestore()) {
    const memCfg = memoryAdapter.configs.get(def.universeId);
    if (!memCfg) {
      return buildDefaultUniverseConfigFallback(def);
    }
    return normalizePersistedUniverseConfig(def, memCfg);
  }

  const cacheKey = `${def.universeId}:config`;
  if (!bypassCache) {
    const cached = getCachedRulesValue(cacheKey);
    if (cached !== undefined) return cached;
  }

  const ref = doc(db, 'universe_access_configs', def.universeId);
  const snap = await withFirestoreTimeout(getDoc(ref));
  const data = !snap.exists()
    ? buildDefaultUniverseConfigFallback(def)
    : normalizePersistedUniverseConfig(def, snap.data());
  setCachedRulesValue(cacheKey, data);
  return data;
}

export function subscribeUniverseAccessConfig(universeKeyOrAlias, callback, onError = null, actorUser = null) {
  const def = getUniverseDefinition(universeKeyOrAlias);
  const actor = resolveAuthenticatedActor(actorUser);
  if (!def || !actor) {
    if (typeof onError === 'function') onError(new Error('Akses ditolak.'));
    return () => {};
  }

  if (!hasLiveFirestore()) {
    const emit = (changedUniverseId = null) => {
      if (changedUniverseId && changedUniverseId !== def.universeId) return;
      const memCfg = memoryAdapter.configs.get(def.universeId);
      const next = memCfg ? normalizePersistedUniverseConfig(def, memCfg) : buildDefaultUniverseConfigFallback(def);
      callback(next);
    };
    memoryConfigSubscribers.add(emit);
    emit();
    return () => memoryConfigSubscribers.delete(emit);
  }

  const ref = doc(db, 'universe_access_configs', def.universeId);
  return onSnapshot(ref, (snap) => {
    const data = !snap.exists()
      ? buildDefaultUniverseConfigFallback(def)
      : normalizePersistedUniverseConfig(def, snap.data());
    setCachedRulesValue(`${def.universeId}:config`, data);
    callback(data);
  }, (err) => {
    if (typeof onError === 'function') onError(err);
  });
}

export async function saveUniverseAccessConfig(universeKeyOrAlias, partialConfig = {}, actorUser = null) {
  const def = getUniverseDefinition(universeKeyOrAlias);
  if (!def) throw new Error('Universe tidak dikenali.');
  const actor = resolveAuthenticatedActor(actorUser);
  if (!actor || actor.uid !== def.ownerUid) {
    throw new Error('Hanya pemilik resmi universe ini yang dapat mengubah aturan akses.');
  }

  const validModes = Object.values(ACCESS_MODES);
  if (partialConfig.defaultMode !== undefined && partialConfig.defaultMode !== null && !validModes.includes(partialConfig.defaultMode)) {
    throw new Error('Mode akses universe tidak valid.');
  }
  const defaultMode = validModes.includes(partialConfig.defaultMode)
    ? partialConfig.defaultMode
    : ACCESS_MODES.OPEN_FRIENDS;

  const defaultFeaturePermissions = partialConfig.defaultFeaturePermissions && typeof partialConfig.defaultFeaturePermissions === 'object'
    ? buildFeaturePermissionsMap(def.universeId, partialConfig.defaultFeaturePermissions, FEATURE_PERMISSIONS.DENIED)
    : (defaultMode === ACCESS_MODES.LIMITED_ACCESS ? buildDefaultLimitedPermissions(def.universeId) : {});

  const payload = {
    universeId: def.universeId,
    ownerUid: def.ownerUid,
    ownerChar: def.ownerChar,
    defaultMode,
    defaultFeaturePermissions,
    requireApprovalForRequests: partialConfig.requireApprovalForRequests !== false,
    allowAccessRequests: partialConfig.allowAccessRequests !== false,
    welcomeNote: typeof partialConfig.welcomeNote === 'string' ? partialConfig.welcomeNote.slice(0, 300) : '',
    updatedBy: actor.uid,
    updatedAt: hasLiveFirestore() ? serverTimestamp() : Date.now()
  };

  if (!hasLiveFirestore()) {
    const stored = normalizePersistedUniverseConfig(def, { ...payload, updatedAt: Date.now() });
    memoryAdapter.configs.set(def.universeId, stored);
    emitMemoryConfigsChanged(def.universeId);
    return stored;
  }

  const cfgRef = doc(db, 'universe_access_configs', def.universeId);
  await setDoc(cfgRef, payload);
  clearUniverseRulesCache(def.universeId);
  const verifiedSnap = await getDoc(cfgRef);
  if (!verifiedSnap.exists()) {
    throw new Error('Verifikasi gagal: konfigurasi mode tidak ditemukan di Firestore setelah disimpan.');
  }
  const verifiedData = verifiedSnap.data();
  if (verifiedData.universeId !== def.universeId || verifiedData.ownerUid !== def.ownerUid || verifiedData.defaultMode !== defaultMode) {
    throw new Error('Verifikasi gagal: data mode yang terbaca ulang dari Firestore tidak sesuai pilihan.');
  }
  const normalizedVerified = normalizePersistedUniverseConfig(def, verifiedData);
  syncServerClockFromTimestamp(verifiedData.updatedAt);
  setCachedRulesValue(`${def.universeId}:config`, normalizedVerified);
  return normalizedVerified;
}

export async function listAllUniverseConfigsForVisitor(actorUser = null) {
  const actor = resolveAuthenticatedActor(actorUser);
  if (!actor) return [];
  const entries = await Promise.all(
    Object.keys(UNIVERSE_DEFINITIONS).map(uId =>
      fetchUniverseAccessConfig(uId).catch(() => ({
        universeId: uId,
        ownerUid: UNIVERSE_DEFINITIONS[uId].ownerUid,
        ownerChar: UNIVERSE_DEFINITIONS[uId].ownerChar,
        defaultMode: ACCESS_MODES.OPEN_FRIENDS,
        defaultFeaturePermissions: {},
        welcomeNote: ''
      }))
    )
  );
  return entries;
}

export async function fetchVisitorGrant(universeKeyOrAlias, visitorUid, { bypassCache = false } = {}) {
  const def = getUniverseDefinition(universeKeyOrAlias);
  if (!def || !visitorUid || visitorUid === def.ownerUid) return null;

  const grantId = buildGrantDocId(def.universeId, visitorUid);
  if (!hasLiveFirestore()) {
    return memoryAdapter.grants.get(grantId) || null;
  }

  const cacheKey = `${def.universeId}:grant:${visitorUid}`;
  if (!bypassCache) {
    const cached = getCachedRulesValue(cacheKey);
    if (cached !== undefined) return cached;
  }

  const snap = await withFirestoreTimeout(getDoc(doc(db, 'universe_access_grants', grantId)));
  const data = snap.exists() ? snap.data() : null;
  setCachedRulesValue(cacheKey, data);
  return data;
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
  const rawFeatPerms = grantInput.featurePermissions && typeof grantInput.featurePermissions === 'object'
    ? grantInput.featurePermissions
    : null;
  let featurePermissions = {};
  let allowedFeatures = [];

  if (status !== GRANT_STATUS.APPROVED || accessLevel === ACCESS_LEVELS.NO_ACCESS) {
    featurePermissions = buildFeaturePermissionsMap(def.universeId, {}, FEATURE_PERMISSIONS.DENIED);
    allowedFeatures = [];
  } else if (rawFeatPerms && Object.keys(rawFeatPerms).length > 0) {
    const fallback = accessLevel === ACCESS_LEVELS.VIEW_ONLY
      ? FEATURE_PERMISSIONS.VIEW_ONLY
      : (accessLevel === ACCESS_LEVELS.FULL_ACCESS ? FEATURE_PERMISSIONS.ALLOWED : FEATURE_PERMISSIONS.DENIED);
    featurePermissions = buildFeaturePermissionsMap(def.universeId, rawFeatPerms, fallback);
    allowedFeatures = def.features.map(f => f.key).filter(k => featurePermissions[k] !== FEATURE_PERMISSIONS.DENIED).slice(0, 25);
  } else {
    allowedFeatures = Array.isArray(grantInput.allowedFeatures)
      ? Array.from(new Set(grantInput.allowedFeatures.filter(k => validFeatureSet.has(k)))).slice(0, 25)
      : (accessLevel === ACCESS_LEVELS.FULL_ACCESS ? def.features.map(f => f.key) : []);
    featurePermissions = normalizePermMapFromGrant(def, { accessLevel, allowedFeatures }, def.features.map(f => f.key), validFeatureSet);
  }

  const startsMs = grantInput.startsAt ? toMillisSafe(grantInput.startsAt) : null;
  const expiresMs = grantInput.expiresAt ? toMillisSafe(grantInput.expiresAt) : null;
  if (startsMs !== null && expiresMs !== null && expiresMs <= startsMs) {
    throw new Error('Waktu berakhir masa berlaku harus lebih lambat daripada waktu mulai.');
  }
  const hasScheduleWindow = Boolean(grantInput.isTemporary || startsMs !== null || expiresMs !== null);
  const startsAtVal = startsMs !== null ? (hasLiveFirestore() ? new Date(startsMs) : startsMs) : null;
  const expiresAtVal = expiresMs !== null ? (hasLiveFirestore() ? new Date(expiresMs) : expiresMs) : null;

  let existingGrantDoc = null;
  if (hasLiveFirestore()) {
    try {
      const prevSnap = await getDoc(doc(db, 'universe_access_grants', grantId));
      if (prevSnap.exists()) existingGrantDoc = prevSnap.data();
    } catch (_) { }
  } else {
    existingGrantDoc = memoryAdapter.grants.get(grantId) || null;
  }

  const preservedReqMsg = typeof grantInput.requestMessage === 'string'
    ? grantInput.requestMessage.slice(0, 300)
    : (typeof existingGrantDoc?.requestMessage === 'string' ? existingGrantDoc.requestMessage.slice(0, 300) : '');
  const preservedRequestedAt = grantInput.requestedAt
    || existingGrantDoc?.requestedAt
    || (hasLiveFirestore() ? serverTimestamp() : Date.now());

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
    featurePermissions,
    isTemporary: Boolean(hasScheduleWindow && (startsAtVal || expiresAtVal)),
    startsAt: startsAtVal,
    expiresAt: expiresAtVal,
    requestMessage: preservedReqMsg,
    ownerNote: typeof grantInput.ownerNote === 'string' ? grantInput.ownerNote.slice(0, 300) : '',
    grantedBy: def.ownerUid,
    requestedAt: preservedRequestedAt,
    updatedAt: hasLiveFirestore() ? serverTimestamp() : Date.now(),
    revokedAt: status === GRANT_STATUS.REVOKED ? (hasLiveFirestore() ? serverTimestamp() : Date.now()) : null
  };

  if (!hasLiveFirestore()) {
    memoryAdapter.grants.set(grantId, {
      ...payload,
      startsAt: toMillisSafe(startsAtVal),
      expiresAt: toMillisSafe(expiresAtVal),
      requestedAt: toMillisSafe(payload.requestedAt) || Date.now(),
      updatedAt: Date.now(),
      revokedAt: status === GRANT_STATUS.REVOKED ? Date.now() : null
    });
    emitMemoryGrantsChanged();
    return memoryAdapter.grants.get(grantId);
  }

  const grantRef = doc(db, 'universe_access_grants', grantId);
  await setDoc(grantRef, payload);
  clearUniverseRulesCache(def.universeId);
  const verifiedSnap = await getDoc(grantRef);
  if (!verifiedSnap.exists()) {
    throw new Error('Verifikasi gagal: data izin tidak ditemukan di Firestore setelah penyimpanan.');
  }
  const verifiedData = verifiedSnap.data();
  if (
    verifiedData.grantId !== grantId ||
    verifiedData.status !== status ||
    verifiedData.accessLevel !== accessLevel ||
    JSON.stringify(verifiedData.allowedFeatures || []) !== JSON.stringify(allowedFeatures)
  ) {
    throw new Error('Verifikasi gagal: data izin yang terbaca ulang dari Firestore tidak cocok dengan perubahan yang disimpan.');
  }
  syncServerClockFromTimestamp(verifiedData.updatedAt);
  setCachedRulesValue(`${def.universeId}:grant:${visitorMeta.uid}`, verifiedData);
  return verifiedData;
}

export async function resetVisitorGrantToDefault(universeKeyOrAlias, visitorUid, actorUser = null) {
  const def = getUniverseDefinition(universeKeyOrAlias);
  if (!def) throw new Error('Universe tidak dikenali.');
  const actor = resolveAuthenticatedActor(actorUser);
  if (!actor || actor.uid !== def.ownerUid) {
    throw new Error('Akses ditolak: hanya pemilik universe yang dapat mereset izin.');
  }
  const grantId = buildGrantDocId(def.universeId, visitorUid);
  if (!grantId) throw new Error('Pengunjung tidak valid.');
  if (!hasLiveFirestore()) {
    memoryAdapter.grants.delete(grantId);
    emitMemoryGrantsChanged();
    return null;
  }
  await deleteDoc(doc(db, 'universe_access_grants', grantId));
  clearUniverseRulesCache(def.universeId);
  return null;
}

export function subscribeUniverseGrants(universeKeyOrAlias, callback, onError = null, actorUser = null) {
  const def = getUniverseDefinition(universeKeyOrAlias);
  const actor = resolveAuthenticatedActor(actorUser);
  if (!def || !actor || actor.uid !== def.ownerUid) {
    if (typeof onError === 'function') onError(new Error('Akses ditolak.'));
    return () => {};
  }

  if (!hasLiveFirestore()) {
    const emit = () => {
      const list = Array.from(memoryAdapter.grants.values())
        .filter(g => g.universeId === def.universeId)
        .sort((a, b) => (toMillisSafe(b.updatedAt) || 0) - (toMillisSafe(a.updatedAt) || 0));
      callback(list);
    };
    memoryGrantSubscribers.add(emit);
    emit();
    return () => memoryGrantSubscribers.delete(emit);
  }

  const q = query(
    collection(db, 'universe_access_grants'),
    where('universeId', '==', def.universeId),
    where('ownerUid', '==', def.ownerUid)
  );
  return onSnapshot(q, (snap) => {
    const list = [];
    snap.forEach(d => list.push(d.data()));
    list.sort((a, b) => (toMillisSafe(b.updatedAt) || 0) - (toMillisSafe(a.updatedAt) || 0));
    callback(list);
  }, (err) => {
    if (typeof onError === 'function') onError(err);
  });
}

export async function listVisitorOwnGrants(actorUser = null) {
  const actor = resolveAuthenticatedActor(actorUser);
  if (!actor) return [];
  if (!hasLiveFirestore()) {
    return Array.from(memoryAdapter.grants.values())
      .filter(g => g.visitorUid === actor.uid)
      .sort((a, b) => (toMillisSafe(b.updatedAt) || 0) - (toMillisSafe(a.updatedAt) || 0));
  }
  const q = query(
    collection(db, 'universe_access_grants'),
    where('visitorUid', '==', actor.uid)
  );
  const snap = await getDocs(q);
  const list = [];
  snap.forEach(d => list.push(d.data()));
  list.sort((a, b) => (toMillisSafe(b.updatedAt) || 0) - (toMillisSafe(a.updatedAt) || 0));
  return list;
}

export function subscribeVisitorOwnGrants(callback, onError = null, actorUser = null) {
  const actor = resolveAuthenticatedActor(actorUser);
  if (!actor) {
    if (typeof onError === 'function') onError(new Error('Belum login.'));
    return () => {};
  }
  if (!hasLiveFirestore()) {
    const emit = () => {
      const list = Array.from(memoryAdapter.grants.values())
        .filter(g => g.visitorUid === actor.uid)
        .sort((a, b) => (toMillisSafe(b.updatedAt) || 0) - (toMillisSafe(a.updatedAt) || 0));
      callback(list);
    };
    memoryGrantSubscribers.add(emit);
    emit();
    return () => memoryGrantSubscribers.delete(emit);
  }
  const q = query(
    collection(db, 'universe_access_grants'),
    where('visitorUid', '==', actor.uid)
  );
  return onSnapshot(q, (snap) => {
    const list = [];
    snap.forEach(d => list.push(d.data()));
    list.sort((a, b) => (toMillisSafe(b.updatedAt) || 0) - (toMillisSafe(a.updatedAt) || 0));
    callback(list);
  }, (err) => {
    if (typeof onError === 'function') onError(err);
  });
}

export async function revokeVisitorAccess(universeKeyOrAlias, visitorUid, ownerNote = '', actorUser = null) {
  const saved = await saveVisitorGrant(universeKeyOrAlias, visitorUid, {
    status: GRANT_STATUS.REVOKED,
    accessLevel: ACCESS_LEVELS.NO_ACCESS,
    allowedFeatures: [],
    isTemporary: false,
    startsAt: null,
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
    const expMs = toMillisSafe(existing?.expiresAt);
    const isExp = Boolean(expMs !== null && Date.now() >= expMs);
    if (existing && existing.status === GRANT_STATUS.APPROVED && !isExp && existing.accessLevel === ACCESS_LEVELS.FULL_ACCESS) {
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
      featurePermissions: {},
      isTemporary: false,
      startsAt: null,
      expiresAt: null,
      requestMessage: cleanMsg,
      ownerNote: '',
      grantedBy: '',
      requestedAt: Date.now(),
      updatedAt: Date.now(),
      revokedAt: null
    };
    memoryAdapter.grants.set(grantId, reqDoc);
    emitMemoryGrantsChanged();
    return reqDoc;
  }

  const ref = doc(db, 'universe_access_grants', grantId);
  const existingSnap = await getDoc(ref);
  if (existingSnap.exists()) {
    const existing = existingSnap.data();
    const startsMs = toMillisSafe(existing.startsAt);
    const expMs = toMillisSafe(existing.expiresAt);
    const nowSrv = getServerNowMs();
    const isExp = Boolean(expMs !== null && nowSrv >= expMs);
    const isSched = Boolean(startsMs !== null && nowSrv < startsMs);
    if (existing.status === GRANT_STATUS.APPROVED && !isExp && !isSched && existing.accessLevel === ACCESS_LEVELS.FULL_ACCESS) {
      throw new Error('Kamu sudah memiliki Full Access aktif ke universe ini.');
    }
    await updateDoc(ref, {
      status: GRANT_STATUS.PENDING,
      accessLevel: ACCESS_LEVELS.NO_ACCESS,
      allowedFeatures: [],
      featurePermissions: {},
      isTemporary: false,
      startsAt: null,
      expiresAt: null,
      revokedAt: null,
      grantedBy: '',
      requestMessage: cleanMsg,
      visitorName: actor.name,
      requestedAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    clearUniverseRulesCache(def.universeId);
    const verifiedSnap = await getDoc(ref);
    const verifiedData = verifiedSnap.exists() ? verifiedSnap.data() : {
      ...existing,
      status: GRANT_STATUS.PENDING,
      accessLevel: ACCESS_LEVELS.NO_ACCESS,
      allowedFeatures: [],
      featurePermissions: {},
      requestMessage: cleanMsg
    };
    syncServerClockFromTimestamp(verifiedData.updatedAt);
    return verifiedData;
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
    featurePermissions: {},
    isTemporary: false,
    startsAt: null,
    expiresAt: null,
    requestMessage: cleanMsg,
    ownerNote: '',
    grantedBy: '',
    requestedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    revokedAt: null
  };
  await setDoc(ref, payload);
  clearUniverseRulesCache(def.universeId);
  const createdSnap = await getDoc(ref);
  const createdData = createdSnap.exists() ? createdSnap.data() : payload;
  syncServerClockFromTimestamp(createdData.updatedAt);
  return createdData;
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

  let rulesError = null;
  // Always bypass local TTL cache on access verification so revocations, expirations & mode changes take effect immediately
  let [config, grant] = await Promise.all([
    fetchUniverseAccessConfig(def.universeId, { bypassCache: true }).catch((err) => {
      rulesError = rulesError || err;
      return null;
    }),
    fetchVisitorGrant(def.universeId, actor.uid, { bypassCache: true }).catch((err) => {
      rulesError = rulesError || err;
      return null;
    })
  ]);

  if (rulesError && rulesError?.code === 'unavailable') {
    await new Promise((r) => setTimeout(r, 800));
    rulesError = null;
    [config, grant] = await Promise.all([
      fetchUniverseAccessConfig(def.universeId, { bypassCache: true }).catch((err) => {
        rulesError = rulesError || err;
        return null;
      }),
      fetchVisitorGrant(def.universeId, actor.uid, { bypassCache: true }).catch((err) => {
        rulesError = rulesError || err;
        return null;
      })
    ]);
  }

  if (rulesError) {
    return {
      allowed: false,
      isOwner: false,
      accessLevel: ACCESS_LEVELS.NO_ACCESS,
      reason: 'firestore_unavailable',
      message: 'Tidak dapat memverifikasi izin akses dari server saat ini. Silakan coba lagi sebentar.',
      allowedFeatures: [],
      featurePermissions: {},
      isViewOnly: false,
      isExpired: false
    };
  }

  return evaluateUniverseAccess({
    universeId: def.universeId,
    actor,
    config,
    grant,
    nowMs: getServerNowMs()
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

const VISIT_SESSION_STORAGE_KEY = 'olu_active_visit_session_v1';

function readStoredVisitSession(universeId, uid) {
  if (typeof sessionStorage === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(VISIT_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.universeId === universeId && parsed.uid === uid && parsed.visitId) {
      return parsed;
    }
  } catch (_) { }
  return null;
}

function writeStoredVisitSession(universeId, uid, visitId, startedAtMs) {
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.setItem(VISIT_SESSION_STORAGE_KEY, JSON.stringify({ universeId, uid, visitId, startedAtMs }));
  } catch (_) { }
}

function clearStoredVisitSession(visitId = null) {
  if (typeof sessionStorage === 'undefined') return;
  try {
    if (visitId) {
      const raw = sessionStorage.getItem(VISIT_SESSION_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.visitId && parsed.visitId !== visitId) return;
      }
    }
    sessionStorage.removeItem(VISIT_SESSION_STORAGE_KEY);
  } catch (_) { }
}

let startVisitLockPromise = null;

export async function startUniverseVisitSession(universeKeyOrAlias, evaluation, { onRevoked } = {}) {
  const runStart = async () => {
    const def = getUniverseDefinition(universeKeyOrAlias);
    const actor = resolveAuthenticatedActor();
    if (!def || !actor || actor.uid === def.ownerUid || !evaluation?.allowed) {
      await stopActiveUniverseVisitSession({ reason: 'user_exit', graceful: true });
      return null;
    }

    // Deduplicate rapid double-triggers / sub-view navigation for the same active visit
    if (
      activeVisitContext &&
      activeVisitContext.universeId === def.universeId &&
      activeVisitContext.actor?.uid === actor.uid
    ) {
      activeVisitContext.evaluation = evaluation;
      if (typeof onRevoked === 'function') activeVisitContext.onRevoked = onRevoked;
      notifyActiveUniverseRuleChange();
      return activeVisitContext;
    }

    // Resume existing active session across browser refresh (F5) without spawning duplicate visit rows
    let resumedVisitId = null;
    let resumedEnteredAtMs = null;
    const storedVisit = readStoredVisitSession(def.universeId, actor.uid);
    if (storedVisit?.visitId) {
      if (hasLiveFirestore()) {
        try {
          const prevSnap = await getDoc(doc(db, 'universe_visit_logs', storedVisit.visitId));
          if (prevSnap.exists()) {
            const d = prevSnap.data();
            syncServerClockFromTimestamp(d.lastHeartbeatAt || d.enteredAt);
            const lastHbMs = toMillisSafe(d.lastHeartbeatAt) || toMillisSafe(d.enteredAt) || 0;
            const nowSrv = getServerNowMs();
            if (d.status === VISIT_STATUS.ACTIVE && (nowSrv - lastHbMs) < VISIT_STALE_TIMEOUT_MS) {
              resumedVisitId = d.visitId;
              resumedEnteredAtMs = toMillisSafe(d.enteredAt) || storedVisit.startedAtMs || Date.now();
            }
          }
        } catch (_) { }
      } else {
        const memVisit = memoryAdapter.visits.get(storedVisit.visitId);
        if (memVisit && memVisit.status === VISIT_STATUS.ACTIVE) {
          const lastHbMs = toMillisSafe(memVisit.lastHeartbeatAt) || toMillisSafe(memVisit.enteredAt) || 0;
          if ((getServerNowMs() - lastHbMs) < VISIT_STALE_TIMEOUT_MS) {
            resumedVisitId = memVisit.visitId;
            resumedEnteredAtMs = toMillisSafe(memVisit.enteredAt) || storedVisit.startedAtMs || Date.now();
          }
        }
      }
    }

    await stopActiveUniverseVisitSession({ reason: 'superseded_session', graceful: true });

    const visitId = resumedVisitId || `vis_${def.universeId}_${actor.uid}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const startedAtMs = resumedEnteredAtMs || getServerNowMs();
    const ctx = {
      universeId: def.universeId,
      actor,
      evaluation,
      visitId,
      startedAtMs,
      heartbeatTimer: null,
      expiryTimer: null,
      unsubGrant: null,
      unsubConfig: null,
      onRevoked: typeof onRevoked === 'function' ? onRevoked : null,
      latestConfig: evaluation.config || null,
      latestGrant: evaluation.grant || null
    };
    activeVisitContext = ctx;
    writeStoredVisitSession(def.universeId, actor.uid, visitId, startedAtMs);
    notifyActiveUniverseRuleChange();

    // Recover any older dropped active sessions from other tabs without touching resumed session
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
    visitorOriginUniverse: actor.universeName || '',
    accessLevelSnapshot: accessSnapLevel,
    status: VISIT_STATUS.ACTIVE,
    enteredAt: hasLiveFirestore() ? serverTimestamp() : startedAtMs,
    lastHeartbeatAt: hasLiveFirestore() ? serverTimestamp() : getServerNowMs(),
    exitedAt: null,
    durationSeconds: 0,
    endedReason: '',
    deviceHint: getClientDeviceHint()
  };

  if (hasLiveFirestore()) {
    try {
      const visitRef = doc(db, 'universe_visit_logs', visitId);
      if (resumedVisitId) {
        const durSec = Math.max(0, Math.round((getServerNowMs() - startedAtMs) / 1000));
        await updateDoc(visitRef, {
          status: VISIT_STATUS.ACTIVE,
          lastHeartbeatAt: serverTimestamp(),
          durationSeconds: durSec
        });
      } else {
        await setDoc(visitRef, visitDocPayload);
        const createdSnap = await getDoc(visitRef);
        if (createdSnap.exists()) {
          const createdData = createdSnap.data();
          syncServerClockFromTimestamp(createdData.enteredAt);
          const srvEntered = toMillisSafe(createdData.enteredAt);
          if (srvEntered) {
            ctx.startedAtMs = srvEntered;
            writeStoredVisitSession(def.universeId, actor.uid, visitId, srvEntered);
          }
        }
      }
    } catch (err) {
      // Backend rejected entry (e.g., race with owner revocation or expired access!)
      activeVisitContext = null;
      clearStoredVisitSession(visitId);
      notifyActiveUniverseRuleChange();
      if (ctx.onRevoked) {
        ctx.onRevoked({ reason: 'backend_denied', error: err });
      }
      return null;
    }

    // Live grant listener + server-time expiry check: revocations/expirations take effect mid-session
    const grantRef = doc(db, 'universe_access_grants', buildGrantDocId(def.universeId, actor.uid));
    const cfgRef = doc(db, 'universe_access_configs', def.universeId);

    const scheduleExpiryCheck = () => {
      if (ctx.expiryTimer) {
        clearTimeout(ctx.expiryTimer);
        ctx.expiryTimer = null;
      }
      const expMs = ctx.evaluation?.expiresAtMs || toMillisSafe(ctx.latestGrant?.expiresAt);
      if (typeof expMs === 'number' && Number.isFinite(expMs)) {
        const delayMs = expMs - getServerNowMs() + 400;
        if (delayMs <= 0) {
          reEvaluateLive();
        } else if (delayMs <= 2147483000) {
          ctx.expiryTimer = setTimeout(() => {
            if (activeVisitContext === ctx) reEvaluateLive();
          }, delayMs);
        }
      }
    };

    const reEvaluateLive = () => {
      if (activeVisitContext !== ctx) return;
      const nextEval = evaluateUniverseAccess({
        universeId: def.universeId,
        actor,
        config: ctx.latestConfig,
        grant: ctx.latestGrant,
        nowMs: getServerNowMs()
      });
      ctx.evaluation = nextEval;
      notifyActiveUniverseRuleChange();
      if (!nextEval.allowed && ctx.onRevoked) {
        clearUniverseRulesCache(def.universeId);
        const revCallback = ctx.onRevoked;
        stopActiveUniverseVisitSession({ reason: 'access_revoked', graceful: true }).catch(() => {});
        revCallback({ reason: nextEval.reason, evaluation: nextEval });
        return;
      }
      scheduleExpiryCheck();
    };

    ctx.unsubGrant = onSnapshot(grantRef, (snap) => {
      clearUniverseRulesCache(def.universeId);
      ctx.latestGrant = snap.exists() ? snap.data() : null;
      reEvaluateLive();
    }, () => {});

    ctx.unsubConfig = onSnapshot(cfgRef, (snap) => {
      clearUniverseRulesCache(def.universeId);
      ctx.latestConfig = snap.exists() ? snap.data() : null;
      reEvaluateLive();
    }, () => {});

    scheduleExpiryCheck();

    ctx.heartbeatTimer = setInterval(() => {
      if (activeVisitContext !== ctx || !hasLiveFirestore()) return;
      reEvaluateLive();
      if (activeVisitContext !== ctx) return;
      const durSec = Math.max(0, Math.round((getServerNowMs() - ctx.startedAtMs) / 1000));
      updateDoc(doc(db, 'universe_visit_logs', visitId), {
        status: VISIT_STATUS.ACTIVE,
        lastHeartbeatAt: serverTimestamp(),
        durationSeconds: durSec
      }).catch((hbErr) => {
        if (hbErr?.code === 'permission-denied' && activeVisitContext === ctx && ctx.onRevoked) {
          clearUniverseRulesCache(def.universeId);
          const revCallback = ctx.onRevoked;
          stopActiveUniverseVisitSession({ reason: 'access_revoked', graceful: true }).catch(() => {});
          revCallback({ reason: 'revoked', error: hbErr });
        }
      });
    }, VISIT_HEARTBEAT_INTERVAL_MS);
  } else {
    if (!resumedVisitId) {
      memoryAdapter.visits.set(visitId, visitDocPayload);
    } else {
      const existing = memoryAdapter.visits.get(visitId);
      if (existing) {
        memoryAdapter.visits.set(visitId, {
          ...existing,
          lastHeartbeatAt: getServerNowMs(),
          durationSeconds: Math.max(0, Math.round((getServerNowMs() - startedAtMs) / 1000))
        });
      }
    }
  }

  return ctx;
  };

  startVisitLockPromise = (startVisitLockPromise || Promise.resolve()).then(runStart, runStart);
  return startVisitLockPromise;
}

export async function stopActiveUniverseVisitSession({ reason = 'user_exit', graceful = true } = {}) {
  const ctx = activeVisitContext;
  if (!ctx) return;
  activeVisitContext = null;
  if (graceful) {
    clearStoredVisitSession(ctx.visitId);
  }

  if (ctx.heartbeatTimer) {
    clearInterval(ctx.heartbeatTimer);
    ctx.heartbeatTimer = null;
  }
  if (ctx.expiryTimer) {
    clearTimeout(ctx.expiryTimer);
    ctx.expiryTimer = null;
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

  const durSec = Math.max(0, Math.round((getServerNowMs() - (ctx.startedAtMs || getServerNowMs())) / 1000));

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

export function classifyVisitSession(visit, nowMs = getServerNowMs()) {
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

export const SPECIAL_BIRTHDAY_EXEMPT_TARGET_IDS = Object.freeze([
  'syma_birthday_surprise',
  'author_workshop',
  'birthday_scenes_preview'
]);

/**
 * Checks whether a target feature/page identifier belongs strictly to Syma's Birthday Surprise exception.
 * Regular PINWHEEL features (stories, behind, gazebo, observatory, mailbox, art_gallery, etc.) return false.
 */
export function isSpecialBirthdayExemptTarget(targetId = '') {
  return SPECIAL_BIRTHDAY_EXEMPT_TARGET_IDS.includes(String(targetId || '').trim());
}

// Best-effort unload/refresh cleanup: pause timers & listeners while preserving active visitId for F5 refresh resume.
// True tab closes automatically transition to inactive_timeout via VISIT_STALE_TIMEOUT_MS in classifyVisitSession.
if (typeof window !== 'undefined') {
  // Handle network reconnect cleanly without creating duplicate visit records
  window.addEventListener('online', () => {
    const ctx = activeVisitContext;
    if (!ctx || !hasLiveFirestore()) return;
    const durSec = Math.max(0, Math.round((getServerNowMs() - (ctx.startedAtMs || getServerNowMs())) / 1000));
    updateDoc(doc(db, 'universe_visit_logs', ctx.visitId), {
      status: VISIT_STATUS.ACTIVE,
      lastHeartbeatAt: serverTimestamp(),
      durationSeconds: durSec
    }).catch((err) => {
      if (err?.code === 'permission-denied' && activeVisitContext === ctx && ctx.onRevoked) {
        clearUniverseRulesCache(ctx.universeId);
        const revCallback = ctx.onRevoked;
        stopActiveUniverseVisitSession({ reason: 'access_revoked', graceful: true }).catch(() => {});
        revCallback({ reason: 'revoked', error: err });
      }
    });
  });

  window.addEventListener('pagehide', () => {
    const ctx = activeVisitContext;
    if (!ctx) return;
    if (ctx.heartbeatTimer) {
      clearInterval(ctx.heartbeatTimer);
      ctx.heartbeatTimer = null;
    }
    if (ctx.expiryTimer) {
      clearTimeout(ctx.expiryTimer);
      ctx.expiryTimer = null;
    }
    if (typeof ctx.unsubGrant === 'function') {
      try { ctx.unsubGrant(); } catch (_) {}
      ctx.unsubGrant = null;
    }
    if (typeof ctx.unsubConfig === 'function') {
      try { ctx.unsubConfig(); } catch (_) {}
      ctx.unsubConfig = null;
    }
    if (hasLiveFirestore()) {
      const durSec = Math.max(0, Math.round((getServerNowMs() - (ctx.startedAtMs || getServerNowMs())) / 1000));
      updateDoc(doc(db, 'universe_visit_logs', ctx.visitId), {
        status: VISIT_STATUS.ACTIVE,
        lastHeartbeatAt: serverTimestamp(),
        durationSeconds: durSec
      }).catch(() => {});
    }
    activeVisitContext = null;
  });
}
