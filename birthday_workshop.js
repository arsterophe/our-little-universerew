/**
 * ============================================================================
 * SECRET BIRTHDAY PROJECT — THE AUTHOR'S WORKSHOP & ACCESS SCHEDULE
 * Concept: "The Letter That Never Asked for a Reply"
 * Sender: The Author — Lele (UID: 1ArxphLQpAOoOIvH9BKYw0ebD1e2)
 * Recipient: Syma (PINWHEEL, UID: Euc0JLt3kWMveUEIjBwXHfOfvQD3)
 * Official Opening Time: 20 Januari 2027, 00:00:00 WIB (Asia/Jakarta)
 * ============================================================================
 * IMPORTANT:
 * - Scaffold stage ONLY: no final birthday letter content / spoilers here.
 * - Author Workshop access strictly requires authenticated verified Lele.
 * - Schedule lock validates trusted server time (not solely device clock)
 *   and is enforced server-side in firestore.rules (request.time >= release).
 * - Never expires once official schedule is reached.
 * ============================================================================
 */

import { doc, getDoc, setDoc, deleteDoc } from 'firebase/firestore';
import { auth, db, getVerifiedCharacterKey } from './firebase.js';
import { SCENE1_ID, initQuietMidnightScene } from './scene1_quiet_midnight.js';
import { SCENE2_ID, initLittlePinwheelScene } from './scene2_little_pinwheel.js';
import { SCENE3_ID, initLetterArrivesScene } from './scene3_letter_arrives.js';
import { SCENE4_ID, initLetterOpensScene } from './scene4_letter_opens.js';
import { SCENE5_ID, initFromYourAuthorScene } from './scene5_from_your_author.js';
import { SCENE6_ID, initLetterAwaitsScene } from './scene6_letter_awaits.js';
import { initBirthdaySoundtrack } from './birthday_soundtrack.js';

export const AUTHOR_LELE_UID = '1ArxphLQpAOoOIvH9BKYw0ebD1e2';
export const RECIPIENT_SYMA_UID = 'Euc0JLt3kWMveUEIjBwXHfOfvQD3';

// Firestore & browser storage limits (no silent truncation; transparent warning + sharded multi-doc support)
export const FIRESTORE_DOC_HARD_LIMIT_BYTES = 1048576; // 1 MiB Cloud Firestore per-document ceiling
export const FIRESTORE_SAFE_SINGLE_DOC_BYTES = 700000; // Leaves generous buffer for metadata & UTF-8 escaping
export const FIRESTORE_MAX_PART_DOCS = 24;
export const LOCAL_FALLBACK_WARN_BYTES = 3500000;

export function getUtf8ByteLength(str = '') {
  const s = typeof str === 'string' ? str : String(str ?? '');
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(s).length;
  }
  return s.length * 3;
}

/**
 * Splits a string into UTF-8 byte-bounded chunks strictly along Unicode code-point boundaries,
 * guaranteeing chunks.join('') === text verbatim without trimming or character loss.
 */
export function splitStringByUtf8Bytes(text = '', maxChunkBytes = FIRESTORE_SAFE_SINGLE_DOC_BYTES) {
  const s = typeof text === 'string' ? text : String(text ?? '');
  if (s.length === 0) return [''];
  const limit = Math.max(1024, Number(maxChunkBytes) || FIRESTORE_SAFE_SINGLE_DOC_BYTES);
  const enc = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
  const chunks = [];
  let current = '';
  let currentBytes = 0;

  for (const ch of s) {
    const chBytes = enc ? enc.encode(ch).length : (ch.codePointAt(0) > 0x7ff ? 3 : (ch.codePointAt(0) > 0x7f ? 2 : 1));
    if (currentBytes + chBytes > limit && current.length > 0) {
      chunks.push(current);
      current = ch;
      currentBytes = chBytes;
    } else {
      current += ch;
      currentBytes += chBytes;
    }
  }
  if (current.length > 0) {
    chunks.push(current);
  }
  return chunks;
}

/**
 * Read-only counters for Author editor feedback (purely informational, never enforces limits or alters text).
 */
export function computeTextMetrics(rawText = '') {
  const s = typeof rawText === 'string' ? rawText : '';
  const bytes = getUtf8ByteLength(s);
  const trimmedOnlyForCount = s.trim();
  const words = trimmedOnlyForCount.length === 0 ? 0 : trimmedOnlyForCount.split(/\s+/).length;
  const paragraphs = trimmedOnlyForCount.length === 0
    ? 0
    : trimmedOnlyForCount.split(/\r?\n(?:\s*\r?\n)+/).filter(p => p.trim().length > 0).length || 1;
  return {
    chars: s.length,
    bytes,
    words,
    paragraphs
  };
}

export function measureLetterStorageCapacity(rawText = '', rawSig = '') {
  const metrics = computeTextMetrics(rawText);
  const sigBytes = getUtf8ByteLength(typeof rawSig === 'string' ? rawSig : '');
  const totalBytes = metrics.bytes + sigBytes;
  const chunks = metrics.bytes > FIRESTORE_SAFE_SINGLE_DOC_BYTES
    ? splitStringByUtf8Bytes(rawText, FIRESTORE_SAFE_SINGLE_DOC_BYTES)
    : [rawText || ''];
  const chunkCount = metrics.bytes > FIRESTORE_SAFE_SINGLE_DOC_BYTES ? chunks.length : 0;
  const maxCloudBytes = FIRESTORE_SAFE_SINGLE_DOC_BYTES * FIRESTORE_MAX_PART_DOCS;

  let level = 'ok';
  let warningMessage = '';
  if (totalBytes > maxCloudBytes) {
    level = 'over-cloud-ceiling';
    warningMessage = `⚠️ Ukuran naskah (${(totalBytes / (1024 * 1024)).toFixed(2)} MB) melebihi kapasitas aman multi-dokumen Cloud (${(maxCloudBytes / (1024 * 1024)).toFixed(1)} MB). Teks tidak dipotong, tetapi penyimpanan Cloud bisa gagal jika terus ditambah.`;
  } else if (totalBytes >= LOCAL_FALLBACK_WARN_BYTES) {
    level = 'warn-local-quota';
    warningMessage = `⚠️ Naskah sangat besar (${(totalBytes / (1024 * 1024)).toFixed(2)} MB). Cache lokal browser (~5 MB) mendekati batas penuh; pastikan tersinkron ke Cloud.`;
  } else if (metrics.bytes > FIRESTORE_SAFE_SINGLE_DOC_BYTES) {
    level = 'info-chunking';
    warningMessage = `ℹ️ Naskah melebihi batas dokumen tunggal Firestore (~700 KB) dan akan otomatis disimpan terpecah menjadi ${chunkCount} bagian tanpa memotong satu huruf pun.`;
  } else if (metrics.bytes >= FIRESTORE_SAFE_SINGLE_DOC_BYTES * 0.8) {
    level = 'approaching-single-doc';
    warningMessage = `ℹ️ Ukuran naskah (${Math.round(metrics.bytes / 1024)} KB) mendekati batas 1 dokumen Firestore (~700 KB aman / 1 MiB maks). Jika terus bertambah, sistem akan otomatis memecah penyimpanan ke beberapa bagian.`;
  }

  return {
    ...metrics,
    sigBytes,
    totalBytes,
    singleDocSafeBytes: FIRESTORE_SAFE_SINGLE_DOC_BYTES,
    firestoreHardLimitBytes: FIRESTORE_DOC_HARD_LIMIT_BYTES,
    willChunk: chunkCount > 0,
    chunkCount,
    level,
    warningMessage
  };
}

// Frozen Official Release Timestamp: 20 Januari 2027 00:00:00 WIB (UTC+7 = 2027-01-19T17:00:00Z)
export const OFFICIAL_RELEASE_ISO_WIB = '2027-01-20T00:00:00+07:00';
export const OFFICIAL_RELEASE_EPOCH_MS = Date.freeze
  ? Object.freeze({ ms: Date.parse('2027-01-20T00:00:00+07:00') }).ms
  : Date.parse('2027-01-20T00:00:00+07:00');

export const SPECIAL_ACCESS_EXEMPT_IDS = Object.freeze([
  'syma_birthday_surprise',
  'author_workshop',
  'birthday_scenes_preview'
]);

export const SPECIAL_BIRTHDAY_ROUTE_TOKENS = Object.freeze([
  'syma-birthday-surprise',
  'birthday-surprise',
  'author-workshop',
  'the-letter-that-never-asked-for-a-reply'
]);

const SPECIAL_BIRTHDAY_HASH_SET = new Set(SPECIAL_BIRTHDAY_ROUTE_TOKENS.map(t => `#${t}`));
const SPECIAL_BIRTHDAY_PAGE_SET = new Set(SPECIAL_BIRTHDAY_ROUTE_TOKENS);

/**
 * Pure URL parser for detecting direct or manually-tampered Birthday Surprise / Author Workshop routes.
 */
export function parseSpecialBirthdayRouteIntent(loc = typeof window !== 'undefined' ? window.location : null) {
  if (!loc) return { matched: false };
  const rawHash = String(loc.hash || '').split('?')[0].trim().toLowerCase();
  const params = new URLSearchParams(String(loc.search || ''));
  const pageParam = String(params.get('page') || '').trim().toLowerCase();
  const surpriseParam = String(params.get('surprise') || '').trim().toLowerCase();
  const workshopParam = String(params.get('workshop') || '').trim().toLowerCase();
  const sceneParam = String(params.get('scene') || '').trim().toLowerCase();

  const matched =
    SPECIAL_BIRTHDAY_HASH_SET.has(rawHash) ||
    SPECIAL_BIRTHDAY_PAGE_SET.has(pageParam) ||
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

export const WORKSHOP_STATUSES = [
  'Not Started',
  'In Progress',
  'Ready for Review',
  'Completed'
];

export const INITIAL_BIRTHDAY_SCENES = [
  {
    id: 'scene_1_quiet_midnight',
    order: 1,
    title: 'The Quiet Midnight',
    subtitle: 'Langit Malam Hening & Pembuka Suasana',
    icon: '🌌',
    status: 'Not Started',
    transitionCue: 'Fade in perlahan dari biru tengah malam menuju taburan bintang sunyi',
    visualDirection: 'Latar langit malam PINWHEEL yang tenang, partikel bintang biru lembut, suasana hening menjelang tengah malam.',
    placeholderText: '[Kerangka Scene 1: Pembuka sunyi sebelum kincir berputar. Teks puitis pembuka akan ditulis pada tahap berikutnya.]',
    designNotes: ''
  },
  {
    id: 'scene_2_little_pinwheel',
    order: 2,
    title: 'The Little Pinwheel',
    subtitle: 'Kincir Angin Biru Berputar Pelan',
    icon: '🎐',
    status: 'Not Started',
    transitionCue: 'Rotasi lembut kincir angin biru dengan kilau kelopak perak',
    visualDirection: 'Siluet kincir angin kecil khas Syma berputar pelan di bawah sinar bulan biru pucat.',
    placeholderText: '[Kerangka Scene 2: Transisi simbol kincir angin yang menuntun perhatian menuju kedatangan surat.]',
    designNotes: ''
  },
  {
    id: 'scene_3_letter_arrives',
    order: 3,
    title: 'A Letter Arrives',
    subtitle: 'Kedatangan Amplop Biru Tersegel',
    icon: '✉️',
    status: 'Not Started',
    transitionCue: 'Amplop biru melayang turun pelan dengan jejak cahaya bintang',
    visualDirection: 'Amplop kertas midnight-blue dengan segel lilin safir dan pita tipis mendarat lembut di tengah layar.',
    placeholderText: '[Kerangka Scene 3: Momen kemunculan amplop biru tanpa judul spoiler.]',
    designNotes: ''
  },
  {
    id: 'scene_4_letter_opens',
    order: 4,
    title: 'The Letter Opens',
    subtitle: 'Segel Terbuka & Lembaran Terbentang',
    icon: '🩵',
    status: 'Not Started',
    transitionCue: 'Segel lilin biru terbuka perlahan lalu kertas surat terlipat keluar',
    visualDirection: 'Transisi interaktif membuka segel amplop biru dan membentangkan lembaran surat bernuansa PINWHEEL.',
    placeholderText: '[Kerangka Scene 4: Interaksi membuka amplop dan transisi menuju isi lembar utama.]',
    designNotes: ''
  },
  {
    id: 'scene_5_from_your_author',
    order: 5,
    title: 'From Your Author',
    subtitle: 'Ruang Naskah Utama — The Author (Lele)',
    icon: '🪶',
    status: 'Not Started',
    transitionCue: 'Tampilan lembut halaman surat berbingkai bintang & tanda pena Lele',
    visualDirection: 'Area kertas surat utama dengan tipografi tenang dan lembut, khusus dari The Author untuk Syma.',
    placeholderText: '[Ruang Placeholder Surat — Isi surat dan ucapan ulang tahun BELUM ditulis pada tahap kerangka ini.]',
    designNotes: ''
  },
  {
    id: 'scene_6_letter_awaits',
    order: 6,
    title: 'The Letter Awaits',
    subtitle: 'Penutup Abadi Tanpa Kedaluwarsa',
    icon: '🌙',
    status: 'Not Started',
    transitionCue: 'Cahaya lentera biru menetap tenang; surat tersimpan selamanya di PINWHEEL',
    visualDirection: 'Penutup hangat yang memberi tahu surat ini selalu menanti di sudut PINWHEEL tanpa perlu balasan atau batas waktu.',
    placeholderText: '[Kerangka Scene 6: Penutup tenang & konfirmasi bahwa surat tetap dapat dibaca kapan saja setelah 20 Jan 2027.]',
    designNotes: ''
  }
];

/**
 * Verifies strictly whether user is authenticated Author Lele.
 */
export function isVerifiedAuthorLele(user) {
  if (!user || !user.uid) return false;
  if (user.uid !== AUTHOR_LELE_UID) return false;
  if (typeof getVerifiedCharacterKey === 'function') {
    const key = getVerifiedCharacterKey(user);
    return key === 'lele';
  }
  return true;
}

/**
 * Verifies whether user is authenticated Recipient Syma.
 */
export function isVerifiedRecipientSyma(user) {
  if (!user || !user.uid) return false;
  if (user.uid !== RECIPIENT_SYMA_UID) return false;
  if (typeof getVerifiedCharacterKey === 'function') {
    const key = getVerifiedCharacterKey(user);
    return key === 'abil' || key === 'syma';
  }
  return true;
}

/**
 * Fetches trusted server clock via same-origin HTTP Date header (not editable by device clock).
 * Falls back gracefully and marks serverTimeVerified=false if unavailable.
 */
export async function fetchTrustedServerTimeMs(fetchImpl = null) {
  const fetcher = fetchImpl || (typeof fetch === 'function' ? fetch : null);
  if (!fetcher || typeof window === 'undefined' || !window.location?.origin) {
    return { nowMs: null, serverTimeVerified: false, source: 'unavailable' };
  }
  const ac = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ac ? setTimeout(() => { try { ac.abort(); } catch (_) {} }, 2500) : null;
  try {
    const fetchOpts = { method: 'HEAD', cache: 'no-store' };
    if (ac) fetchOpts.signal = ac.signal;
    const res = await Promise.race([
      fetcher(`${window.location.origin}/?t_sync=${Date.now()}`, fetchOpts),
      new Promise((resolve) => setTimeout(() => resolve(null), 2600))
    ]);
    const dateHeader = res?.headers?.get?.('date');
    if (dateHeader) {
      const parsed = Date.parse(dateHeader);
      if (Number.isFinite(parsed)) {
        return { nowMs: parsed, serverTimeVerified: true, source: 'http-server-date' };
      }
    }
  } catch (_) {
  } finally {
    if (timer) clearTimeout(timer);
  }
  return { nowMs: null, serverTimeVerified: false, source: 'unavailable' };
}

/**
 * Formats an epoch ms in Asia/Jakarta (WIB) timezone.
 */
export function formatJakartaDateTime(ms) {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).format(new Date(ms)) + ' WIB';
  } catch (_) {
    return '20 Januari 2027, 00.00 WIB';
  }
}

/**
 * Pure schedule validator.
 * Fail-closed when trusted server time is missing; once >= OFFICIAL_RELEASE_EPOCH_MS,
 * remains permanently unlocked (never expires).
 * overrideNowMs is ONLY honored when explicitly simulated by verified Author Lele (or unit tests).
 */
export function evaluateReleaseAccess({
  serverNowMs = null,
  serverTimeVerified = false,
  firestoreUnlockedByRule = false,
  authorOverrideNowMs = null,
  isAuthorPreview = false
} = {}) {
  const effectiveNowMs = (isAuthorPreview && Number.isFinite(authorOverrideNowMs))
    ? authorOverrideNowMs
    : (serverTimeVerified && Number.isFinite(serverNowMs) ? serverNowMs : null);

  if (firestoreUnlockedByRule === true) {
    return {
      isUnlocked: true,
      neverExpires: true,
      reason: 'server-rule-verified',
      releaseIsoWib: OFFICIAL_RELEASE_ISO_WIB,
      releaseFormattedWib: '20 Januari 2027 pukul 00.00 WIB'
    };
  }

  if (effectiveNowMs === null) {
    return {
      isUnlocked: false,
      neverExpires: true,
      reason: 'awaiting-trusted-server-time',
      releaseIsoWib: OFFICIAL_RELEASE_ISO_WIB,
      releaseFormattedWib: '20 Januari 2027 pukul 00.00 WIB'
    };
  }

  const unlocked = effectiveNowMs >= OFFICIAL_RELEASE_EPOCH_MS;
  return {
    isUnlocked: unlocked,
    neverExpires: true,
    reason: unlocked ? (isAuthorPreview ? 'author-time-simulation-unlocked' : 'after-official-schedule') : 'before-official-schedule',
    evaluatedAtWib: formatJakartaDateTime(effectiveNowMs),
    releaseIsoWib: OFFICIAL_RELEASE_ISO_WIB,
    releaseFormattedWib: '20 Januari 2027 pukul 00.00 WIB'
  };
}

/**
 * Resolves special birthday access role strictly by verified Firebase UID + canonical mapping.
 * Never grants access based solely on UI selection or display name.
 */
export function resolveSpecialBirthdayRole(user) {
  if (isVerifiedAuthorLele(user)) return 'author';
  if (isVerifiedRecipientSyma(user)) return 'recipient';
  return 'denied';
}

/**
 * Checks whether a target identifier is scoped strictly inside Syma's Birthday Surprise exception.
 * Never unlocks PINWHEEL universe entry or other PINWHEEL features (Story, Behind, Gazebo, Telescope, Mailbox, Art Gallery, etc.).
 */
export function isSpecialBirthdayExemptTarget(targetId = '') {
  return SPECIAL_ACCESS_EXEMPT_IDS.includes(String(targetId || '').trim());
}

/**
 * Dedicated standalone access policy evaluator for Syma Birthday Surprise & Author Workshop.
 * Completely independent from My Universe, My Rules universe approval/grants.
 */
export async function evaluateSpecialBirthdayAccess({
  user = null,
  fetchTimeImpl = null,
  firestoreUnlockedByRule = false,
  authorOverrideNowMs = null
} = {}) {
  const role = resolveSpecialBirthdayRole(user);
  if (role === 'author') {
    return {
      allowed: true,
      role: 'author',
      uid: user.uid,
      bypassUniverseRules: true,
      grantsPinwheelAccess: false,
      canOpenWorkshop: true,
      canEditDraft: true,
      canPreviewAllScenes: true,
      canViewReleaseStatus: true,
      requiresSymaApproval: false,
      requiresAccessRequest: false,
      exemptTargets: SPECIAL_ACCESS_EXEMPT_IDS,
      reason: 'verified-author-lele'
    };
  }

  if (role === 'recipient') {
    const serverTime = Number.isFinite(authorOverrideNowMs)
      ? { nowMs: authorOverrideNowMs, serverTimeVerified: true }
      : await fetchTrustedServerTimeMs(fetchTimeImpl);
    const releaseEval = evaluateReleaseAccess({
      serverNowMs: serverTime.nowMs,
      serverTimeVerified: serverTime.serverTimeVerified,
      firestoreUnlockedByRule,
      isAuthorPreview: false
    });
    return {
      allowed: true,
      role: 'recipient',
      uid: user.uid,
      bypassUniverseRules: true,
      grantsPinwheelAccess: false,
      canOpenWorkshop: false,
      canOpenSurprisePage: true,
      canViewGiftContent: Boolean(releaseEval.isUnlocked),
      showPreparationOnly: !releaseEval.isUnlocked,
      requiresAccessRequest: false,
      requiresOwnerApproval: false,
      neverExpires: true,
      releaseAccess: releaseEval,
      exemptTargets: SPECIAL_ACCESS_EXEMPT_IDS,
      reason: releaseEval.isUnlocked ? 'verified-recipient-unlocked' : 'verified-recipient-before-release'
    };
  }

  return {
    allowed: false,
    role: 'denied',
    uid: user?.uid || null,
    bypassUniverseRules: false,
    grantsPinwheelAccess: false,
    canOpenWorkshop: false,
    canOpenSurprisePage: false,
    canViewGiftContent: false,
    showPreparationOnly: false,
    exemptTargets: [],
    reason: 'restricted-to-author-and-recipient'
  };
}

function getWorkshopStorageKey(uid = AUTHOR_LELE_UID) {
  return `olu_author_workshop_v1_${uid}`;
}

export function createDefaultWorkshopState() {
  return {
    projectTitle: 'The Letter That Never Asked for a Reply',
    sender: 'The Author — Lele',
    recipient: 'Syma',
    officialReleaseWib: '20 Januari 2027, 00.00 WIB',
    envelopeTheme: 'Sapphire Midnight Blue',
    envelopeSealText: '✦',
    previewLetterHeading: 'From Your Author',
    previewLetterPlaceholder: '[Kerangka Halaman Surat — Isi ucapan ulang tahun belum ditulis pada tahap ini.]',
    letterDraft: '',
    letterSignature: '',
    letterUpdatedAt: null,
    isLetterReadyForRelease: false,
    scenes: INITIAL_BIRTHDAY_SCENES.map(s => ({ ...s })),
    updatedAt: Date.now(),
    version: 1
  };
}

export function normalizeWorkshopState(raw) {
  const base = createDefaultWorkshopState();
  if (!raw || typeof raw !== 'object') return base;
  const rawScenes = Array.isArray(raw.scenes) ? raw.scenes : [];
  const mergedScenes = base.scenes.map(def => {
    const found = rawScenes.find(s => s?.id === def.id);
    if (!found) return def;
    return {
      ...def,
      status: WORKSHOP_STATUSES.includes(found.status) ? found.status : def.status,
      transitionCue: typeof found.transitionCue === 'string' && found.transitionCue.trim() ? found.transitionCue : def.transitionCue,
      visualDirection: typeof found.visualDirection === 'string' && found.visualDirection.trim() ? found.visualDirection : def.visualDirection,
      placeholderText: typeof found.placeholderText === 'string' && found.placeholderText.trim() ? found.placeholderText : def.placeholderText,
      designNotes: typeof found.designNotes === 'string' ? found.designNotes : def.designNotes
    };
  });

  return {
    ...base,
    envelopeTheme: typeof raw.envelopeTheme === 'string' && raw.envelopeTheme ? raw.envelopeTheme : base.envelopeTheme,
    envelopeSealText: typeof raw.envelopeSealText === 'string' && raw.envelopeSealText ? raw.envelopeSealText.slice(0, 6) : base.envelopeSealText,
    previewLetterHeading: typeof raw.previewLetterHeading === 'string' && raw.previewLetterHeading ? raw.previewLetterHeading : base.previewLetterHeading,
    previewLetterPlaceholder: typeof raw.previewLetterPlaceholder === 'string' && raw.previewLetterPlaceholder ? raw.previewLetterPlaceholder : base.previewLetterPlaceholder,
    letterDraft: typeof raw.letterDraft === 'string' ? raw.letterDraft : '',
    letterSignature: typeof raw.letterSignature === 'string' ? raw.letterSignature : '',
    letterUpdatedAt: Number.isFinite(Number(raw.letterUpdatedAt)) ? Number(raw.letterUpdatedAt) : null,
    isLetterReadyForRelease: Boolean(raw.isLetterReadyForRelease),
    scenes: mergedScenes,
    updatedAt: Number(raw.updatedAt) || Date.now(),
    version: 1
  };
}

export function computeWorkshopReadiness(workshopState) {
  const scenes = workshopState?.scenes || [];
  const counts = {
    'Not Started': 0,
    'In Progress': 0,
    'Ready for Review': 0,
    'Completed': 0
  };
  let weighted = 0;
  scenes.forEach(s => {
    counts[s.status] = (counts[s.status] || 0) + 1;
    if (s.status === 'In Progress') weighted += 0.35;
    else if (s.status === 'Ready for Review') weighted += 0.75;
    else if (s.status === 'Completed') weighted += 1;
  });
  const total = Math.max(1, scenes.length);
  const percent = Math.round((weighted / total) * 100);
  return {
    totalScenes: scenes.length,
    completedCount: counts['Completed'],
    readyCount: counts['Ready for Review'],
    inProgressCount: counts['In Progress'],
    notStartedCount: counts['Not Started'],
    percent
  };
}

/**
 * Controller for Secret Birthday Surprise (Syma Preparation / Future Gift View)
 * and Private Author's Workshop (Lele Only).
 */
export function initBirthdayWorkshopController(options = {}) {
  const {
    onShowToast,
    onTriggerSparkle,
    getAuthUser = null,
    fetchTimeImpl = null,
    onPauseBackgroundAudio = null,
    shouldStartMuted = null,
    fetchReleasedLetterImpl = null,
    firestoreOverride = null
  } = options;

  const activeDb = firestoreOverride?.db ?? db;
  const fDoc = firestoreOverride?.doc ?? doc;
  const fGetDoc = firestoreOverride?.getDoc ?? getDoc;
  const fSetDoc = firestoreOverride?.setDoc ?? setDoc;
  const fDeleteDoc = firestoreOverride?.deleteDoc ?? deleteDoc;

  let workshopState = createDefaultWorkshopState();
  let selectedSceneId = INITIAL_BIRTHDAY_SCENES[0].id;
  let authorSimMode = 'before'; // 'before' | 'after' (Strictly Author preview ONLY!)
  let isEnvelopeOpenedInPreview = false;
  let letterEditorMode = 'edit'; // 'edit' | 'preview'
  let letterAutoSaveTimer = null;
  let isDirtyLetterPending = false;
  let prevWorkshopChunkCount = 0;
  let prevGiftChunkCount = 0;

  let scene1Ctrl = null;
  let scene2Ctrl = null;
  let scene3Ctrl = null;
  let scene4Ctrl = null;
  let scene5Ctrl = null;
  let scene6Ctrl = null;

  const soundtrack = initBirthdaySoundtrack({
    onPauseBackgroundAudio,
    shouldStartMuted,
    onStateChange: () => {
      scene1Ctrl?.syncAudioUi?.();
      scene2Ctrl?.syncAudioUi?.();
      scene3Ctrl?.syncAudioUi?.();
      scene4Ctrl?.syncAudioUi?.();
      scene5Ctrl?.syncAudioUi?.();
      scene6Ctrl?.syncAudioUi?.();
    }
  });

  function resolveUser() {
    if (typeof getAuthUser === 'function') {
      const u = getAuthUser();
      if (u !== undefined) return u;
    }
    return auth?.currentUser || null;
  }

  function isLele() {
    return isVerifiedAuthorLele(resolveUser());
  }

  function isSyma() {
    return isVerifiedRecipientSyma(resolveUser());
  }

  function getViewerRole() {
    return resolveSpecialBirthdayRole(resolveUser());
  }

  function loadWorkshopLocal() {
    if (!isLele()) return { ...createDefaultWorkshopState(), updatedAt: 0 };
    try {
      const raw = localStorage.getItem(getWorkshopStorageKey(AUTHOR_LELE_UID));
      if (raw) return normalizeWorkshopState(JSON.parse(raw));
    } catch (_) {}
    // Uncached local state starts with updatedAt=0 so remote Firestore drafts are never skipped
    return { ...createDefaultWorkshopState(), updatedAt: 0 };
  }

  async function readShardedTextParts(collectionName, baseDocId, chunkCount) {
    if (!activeDb || chunkCount <= 0) return null;
    const partRefs = Array.from({ length: chunkCount }, (_, i) =>
      fDoc(activeDb, collectionName, `${baseDocId}_part_${i}`)
    );
    const snaps = await Promise.all(partRefs.map(r => fGetDoc(r)));
    const chunks = [];
    for (let i = 0; i < snaps.length; i++) {
      if (!snaps[i].exists()) return null;
      const chunkText = snaps[i].data()?.chunkText;
      if (typeof chunkText !== 'string') return null;
      chunks.push(chunkText);
    }
    return chunks.join('');
  }

  async function writeShardedTextDoc(collectionName, baseDocId, rawText, prevCount, buildBasePayload) {
    if (!activeDb) return { ok: false, chunkCount: prevCount };
    const textBytes = getUtf8ByteLength(rawText);
    const shouldChunk = textBytes > FIRESTORE_SAFE_SINGLE_DOC_BYTES;
    const chunks = shouldChunk ? splitStringByUtf8Bytes(rawText, FIRESTORE_SAFE_SINGLE_DOC_BYTES) : [];
    const nextChunkCount = chunks.length;

    if (shouldChunk) {
      await Promise.all(
        chunks.map((chunkText, idx) =>
          fSetDoc(fDoc(activeDb, collectionName, `${baseDocId}_part_${idx}`), {
            parentId: baseDocId,
            partIndex: idx,
            chunkText,
            updatedAt: Date.now()
          })
        )
      );
    }

    const baseRef = fDoc(activeDb, collectionName, baseDocId);
    let effectivePrevCount = Number(prevCount) || 0;
    if (effectivePrevCount === 0) {
      try {
        const existingSnap = await fGetDoc(baseRef);
        if (existingSnap.exists()) {
          effectivePrevCount = Number(existingSnap.data()?.letterChunkCount) || 0;
        }
      } catch (_) {}
    }

    await fSetDoc(baseRef, buildBasePayload({
      inlineText: shouldChunk ? '' : rawText,
      chunkCount: nextChunkCount,
      byteLength: textBytes
    }), { merge: true });

    if (effectivePrevCount > nextChunkCount) {
      await Promise.allSettled(
        Array.from({ length: effectivePrevCount - nextChunkCount }, (_, offset) =>
          fDeleteDoc(fDoc(activeDb, collectionName, `${baseDocId}_part_${nextChunkCount + offset}`))
        )
      );
    }
    return { ok: true, chunkCount: nextChunkCount };
  }

  async function hydrateWorkshopFromCloud() {
    if (!isLele()) return null;
    workshopState = loadWorkshopLocal();
    if (activeDb) {
      try {
        const ref = fDoc(activeDb, 'author_workshops', 'syma_birthday_2027');
        const snap = await fGetDoc(ref);
        if (snap.exists()) {
          const data = snap.data();
          const remoteChunkCount = Number(data?.letterChunkCount) || 0;
          const remote = normalizeWorkshopState(data);
          if (remoteChunkCount > 0) {
            const reassembled = await readShardedTextParts('author_workshops', 'syma_birthday_2027', remoteChunkCount);
            if (typeof reassembled === 'string') {
              remote.letterDraft = reassembled;
              prevWorkshopChunkCount = remoteChunkCount;
            }
          }
          if ((remote.updatedAt || 0) >= (workshopState.updatedAt || 0)) {
            workshopState = remote;
            try {
              localStorage.setItem(getWorkshopStorageKey(AUTHOR_LELE_UID), JSON.stringify(workshopState));
            } catch (_) {}
          }
        }
      } catch (err) {
        console.warn('[AuthorWorkshop] Cloud load notice (using local draft cache):', err);
      }
    }
    return workshopState;
  }

  async function saveWorkshopState() {
    if (!isLele()) return { saved: false, syncMode: 'denied' };
    workshopState.updatedAt = Date.now();
    let localSaved = false;
    let localQuotaError = false;
    let cloudSaved = false;
    let cloudError = null;
    const capacity = measureLetterStorageCapacity(workshopState.letterDraft, workshopState.letterSignature);

    try {
      localStorage.setItem(getWorkshopStorageKey(AUTHOR_LELE_UID), JSON.stringify(workshopState));
      localSaved = true;
    } catch (err) {
      localQuotaError = true;
      console.warn('[AuthorWorkshop] LocalStorage capacity reached (no truncation performed):', err);
    }

    if (activeDb) {
      try {
        const res = await writeShardedTextDoc(
          'author_workshops',
          'syma_birthday_2027',
          workshopState.letterDraft,
          prevWorkshopChunkCount,
          ({ inlineText, chunkCount, byteLength }) => ({
            ...workshopState,
            letterDraft: inlineText,
            letterChunkCount: chunkCount,
            letterByteLength: byteLength,
            authorUid: AUTHOR_LELE_UID,
            recipientUid: RECIPIENT_SYMA_UID,
            officialReleaseEpochMs: OFFICIAL_RELEASE_EPOCH_MS
          })
        );
        prevWorkshopChunkCount = res.chunkCount;
        cloudSaved = res.ok;
      } catch (err) {
        cloudError = err?.message || 'cloud-write-failed';
        console.warn('[AuthorWorkshop] Cloud save notice:', err);
      }
    }

    const anySaved = localSaved || cloudSaved;
    return {
      saved: anySaved,
      localSaved,
      localQuotaError,
      cloudSaved,
      cloudError,
      syncMode: cloudSaved ? 'cloud' : (localSaved ? 'local-fallback' : 'save-error'),
      capacity,
      updatedAt: workshopState.updatedAt
    };
  }

  function syncAuthorVisibility() {
    const user = resolveUser();
    const role = resolveSpecialBirthdayRole(user);
    const btnWorkshop = document.getElementById('btn-pinwheel-author-workshop');
    if (btnWorkshop) {
      const leleOk = role === 'author';
      btnWorkshop.style.display = leleOk ? 'inline-flex' : 'none';
      btnWorkshop.setAttribute('aria-hidden', leleOk ? 'false' : 'true');
    }

    const btnHubSpecial = document.getElementById('btn-hub-special-birthday');
    if (btnHubSpecial) {
      const labelEl = btnHubSpecial.querySelector('.hub-special-label');
      const iconEl = btnHubSpecial.querySelector('.hub-special-icon');
      if (role === 'author') {
        btnHubSpecial.style.display = 'inline-flex';
        btnHubSpecial.setAttribute('aria-hidden', 'false');
        btnHubSpecial.setAttribute('data-special-role', 'author');
        btnHubSpecial.setAttribute('title', 'The Author\'s Workshop — Syma Birthday Surprise (Tanpa Izin PINWHEEL)');
        if (iconEl) iconEl.textContent = '🪶';
        if (labelEl) labelEl.textContent = 'Author Workshop';
      } else if (role === 'recipient') {
        btnHubSpecial.style.display = 'inline-flex';
        btnHubSpecial.setAttribute('aria-hidden', 'false');
        btnHubSpecial.setAttribute('data-special-role', 'recipient');
        btnHubSpecial.setAttribute('title', 'A Little Surprise...');
        if (iconEl) iconEl.textContent = '✉️';
        if (labelEl) labelEl.textContent = 'A Little Surprise';
      } else {
        btnHubSpecial.style.display = 'none';
        btnHubSpecial.setAttribute('aria-hidden', 'true');
        btnHubSpecial.removeAttribute('data-special-role');
      }
    }

    const btnGift = document.getElementById('btn-pinwheel-secret-gift');
    if (btnGift) {
      const canSeeGiftIcon = role === 'author' || role === 'recipient';
      btnGift.style.display = canSeeGiftIcon ? '' : 'none';
      btnGift.setAttribute('aria-hidden', canSeeGiftIcon ? 'false' : 'true');
    }
  }

  async function checkSymaReleaseStatus() {
    if (!isSyma()) {
      return {
        isUnlocked: false,
        neverExpires: true,
        reason: 'unauthorized-viewer',
        releaseIsoWib: OFFICIAL_RELEASE_ISO_WIB,
        releaseFormattedWib: '20 Januari 2027 pukul 00.00 WIB'
      };
    }

    const serverTime = await fetchTrustedServerTimeMs(fetchTimeImpl);
    let firestoreUnlocked = false;
    // Check authoritative Firestore birthday_gifts read if DB & auth exist
    if (activeDb && resolveUser()) {
      try {
        const giftRef = fDoc(activeDb, 'birthday_gifts', 'syma_2027_pinwheel');
        const snap = await fGetDoc(giftRef);
        if (snap.exists()) {
          firestoreUnlocked = true;
        }
      } catch (_) {
        // Before 20 Jan 2027 00:00 WIB, Firestore Security Rules intentionally reject Syma reads!
        firestoreUnlocked = false;
      }
    }

    return evaluateReleaseAccess({
      serverNowMs: serverTime.nowMs,
      serverTimeVerified: serverTime.serverTimeVerified,
      firestoreUnlockedByRule: firestoreUnlocked,
      isAuthorPreview: false
    });
  }

  async function openSecretGiftFromIcon() {
    const role = getViewerRole();
    if (role === 'author') {
      await openAuthorWorkshop();
      return { view: 'author_workshop', role: 'author', allowed: true };
    }

    if (role !== 'recipient') {
      closeAllSceneOverlays();
      closeAuthorWorkshop();
      closePreparationModal();
      const unlockedModal = document.getElementById('pinwheel-birthday-unlocked-modal');
      if (unlockedModal) {
        unlockedModal.classList.remove('active');
        unlockedModal.setAttribute('aria-hidden', 'true');
      }
      if (onShowToast) {
        onShowToast('🔒 Akses Ditolak: Halaman kejutan ini bersifat pribadi dan hanya untuk The Author (Lele) & Syma.');
      }
      return { view: 'denied', role: 'denied', allowed: false };
    }

    const access = await checkSymaReleaseStatus();
    if (!access.isUnlocked) {
      openPreparationModal();
      return { view: 'preparation', role: 'recipient', allowed: true, access };
    }

    // After official schedule (never expires): open playable Scene 1 cinematic experience directly
    await openUnlockedGiftFrame();
    return { view: 'unlocked_frame', role: 'recipient', allowed: true, access };
  }

  async function openSymaBirthdaySurprisePage({ mode = 'auto' } = {}) {
    const role = getViewerRole();
    if (role === 'denied') {
      return openSecretGiftFromIcon();
    }
    if (role === 'author') {
      if (mode === 'preview') {
        const opened = openScenePreview(SCENE1_ID);
        return { view: 'author_scene_preview', role: 'author', allowed: Boolean(opened) };
      }
      const ok = await openAuthorWorkshop();
      return { view: 'author_workshop', role: 'author', allowed: Boolean(ok) };
    }
    // Recipient Syma never enters Author Workshop or author preview even via direct route
    return openSecretGiftFromIcon();
  }

  function openPreparationModal() {
    if (!isSyma() && !isLele()) {
      if (onShowToast) {
        onShowToast('🔒 Akses Ditolak: Kejutan ini hanya untuk The Author (Lele) & Syma.');
      }
      return false;
    }
    const modal = document.getElementById('pinwheel-birthday-prep-modal');
    if (!modal) return false;
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    if (onTriggerSparkle) onTriggerSparkle(window.innerWidth - 70, window.innerHeight - 70);
    return true;
  }

  function closePreparationModal() {
    const modal = document.getElementById('pinwheel-birthday-prep-modal');
    if (modal) {
      modal.classList.remove('active');
      modal.setAttribute('aria-hidden', 'true');
    }
  }

  async function openUnlockedGiftFrame() {
    if (!isSyma() && !isLele()) return false;
    const access = isSyma() ? await checkSymaReleaseStatus() : { isUnlocked: isLele() };
    if (!access.isUnlocked) {
      openPreparationModal();
      return false;
    }
    const opened = await scene1Ctrl.open({ authorMode: false });
    if (opened) return true;
    const modal = document.getElementById('pinwheel-birthday-unlocked-modal');
    if (!modal) {
      openPreparationModal();
      return false;
    }
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    return true;
  }

  async function openAuthorWorkshop() {
    if (!isLele()) {
      if (onShowToast) {
        onShowToast('🔒 Akses Ditolak: Ruang Author Workshop khusus untuk The Author (Lele).');
      }
      return false;
    }
    await hydrateWorkshopFromCloud();
    const overlay = document.getElementById('author-workshop-overlay');
    if (overlay) {
      overlay.classList.add('active');
      overlay.setAttribute('aria-hidden', 'false');
    }
    renderWorkshop();
    if (onShowToast) onShowToast('🪶 Selamat datang di The Author\'s Workshop — Lele ✨');
    return true;
  }

  function closeAllSceneOverlays() {
    scene1Ctrl.close();
    scene2Ctrl.close();
    scene3Ctrl.close();
    scene4Ctrl.close();
    scene5Ctrl.close();
    scene6Ctrl.close();
  }

  function closeAuthorWorkshop() {
    const overlay = document.getElementById('author-workshop-overlay');
    if (overlay) {
      overlay.classList.remove('active');
      overlay.setAttribute('aria-hidden', 'true');
    }
    closeAllSceneOverlays();
    closeLetterEditor();
    closeWorkshopPreviewModal();
  }

  function updateSceneField(sceneId, field, value) {
    if (!isLele()) return false;
    const sc = workshopState.scenes.find(s => s.id === sceneId);
    if (!sc) return false;
    if (field === 'status' && !WORKSHOP_STATUSES.includes(value)) return false;
    sc[field] = value;
    saveWorkshopState();
    renderWorkshop();
    return true;
  }

  function openScenePreview(sceneId = selectedSceneId) {
    if (!isLele()) {
      if (onShowToast) onShowToast('🔒 Preview khusus untuk The Author (Lele).');
      return false;
    }
    selectedSceneId = sceneId;
    const sc = workshopState.scenes.find(s => s.id === sceneId) || workshopState.scenes[0];
    const sceneMap = {
      [SCENE1_ID]: scene1Ctrl,
      [SCENE2_ID]: scene2Ctrl,
      [SCENE3_ID]: scene3Ctrl,
      [SCENE4_ID]: scene4Ctrl,
      [SCENE5_ID]: scene5Ctrl,
      [SCENE6_ID]: scene6Ctrl
    };
    const targetCtrl = sceneMap[sceneId];
    if (targetCtrl) {
      closeAllSceneOverlays();
      targetCtrl.open({ authorMode: true, currentStatus: sc.status });
      return true;
    }
    const modal = document.getElementById('author-scene-preview-modal');
    const stage = document.getElementById('author-scene-preview-stage');
    if (!modal || !stage) return false;

    const simTimeMs = authorSimMode === 'after'
      ? OFFICIAL_RELEASE_EPOCH_MS + 60000
      : OFFICIAL_RELEASE_EPOCH_MS - 86400000;
    const simResult = evaluateReleaseAccess({
      authorOverrideNowMs: simTimeMs,
      isAuthorPreview: true
    });

    stage.innerHTML = `
      <div class="aw-preview-sim-banner">
        <span>🛠️ Mode Simulasi Jadwal Lele (Tidak Mengubah Jadwal Syma): <strong>${simResult.isUnlocked ? 'SESUDAH 20 Jan 2027 (Terbuka)' : 'SEBELUM 20 Jan 2027 (Tersegel)'}</strong></span>
        <span class="aw-preview-status-tag">${sc.status}</span>
      </div>
      <div class="aw-preview-canvas ${isEnvelopeOpenedInPreview ? 'envelope-opened' : ''}" id="aw-preview-canvas">
        <div class="aw-preview-stars" aria-hidden="true">✦ · ★ · ✦ · ✧</div>
        <div class="aw-preview-icon-stage">${sc.icon}</div>
        <div class="aw-preview-order">Scene ${sc.order} dari ${workshopState.scenes.length}</div>
        <h3 class="aw-preview-title">${sc.title}</h3>
        <p class="aw-preview-subtitle">${sc.subtitle}</p>
        <div class="aw-preview-direction"><strong>Arah Visual:</strong> ${sc.visualDirection}</div>
        <div class="aw-preview-cue"><strong>Animasi/Transisi:</strong> ${sc.transitionCue}</div>
        <div class="aw-preview-placeholder-box">${sc.placeholderText}</div>
      </div>
      <div class="aw-preview-envelope-demo">
        <div class="aw-envelope-card ${isEnvelopeOpenedInPreview ? 'is-open' : ''}" id="aw-envelope-demo-card">
          <div class="aw-envelope-flap"></div>
          <div class="aw-envelope-seal">${workshopState.envelopeSealText}</div>
          <div class="aw-envelope-letter-sheet">
            <div class="aw-letter-sheet-head">${workshopState.previewLetterHeading}</div>
            <p class="aw-letter-sheet-placeholder">${workshopState.previewLetterPlaceholder}</p>
          </div>
        </div>
        <div class="aw-preview-controls">
          <button type="button" class="aw-btn-primary" id="btn-aw-toggle-envelope">
            ${isEnvelopeOpenedInPreview ? '✉️ Tutup Amplop Preview' : '🩵 Buka Preview Amplop & Surat'}
          </button>
          <button type="button" class="aw-btn-secondary" id="btn-aw-test-transition">✨ Uji Animasi Transisi</button>
          <button type="button" class="aw-btn-secondary" id="btn-aw-toggle-sim-time">
            🕒 Simulasi: ${authorSimMode === 'before' ? 'Lihat Setelah 20 Jan 2027' : 'Lihat Sebelum 20 Jan 2027'}
          </button>
        </div>
      </div>
    `;

    document.getElementById('btn-aw-toggle-envelope')?.addEventListener('click', () => {
      isEnvelopeOpenedInPreview = !isEnvelopeOpenedInPreview;
      openScenePreview(selectedSceneId);
    });
    document.getElementById('btn-aw-test-transition')?.addEventListener('click', () => {
      const c = document.getElementById('aw-preview-canvas');
      if (c) {
        c.classList.remove('aw-transition-pulse');
        void c.offsetWidth;
        c.classList.add('aw-transition-pulse');
      }
      if (onShowToast) onShowToast(`✨ Transisi Scene "${sc.title}" diuji!`);
    });
    document.getElementById('btn-aw-toggle-sim-time')?.addEventListener('click', () => {
      authorSimMode = authorSimMode === 'before' ? 'after' : 'before';
      openScenePreview(selectedSceneId);
    });

    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    return true;
  }

  function closeWorkshopPreviewModal() {
    const modal = document.getElementById('author-scene-preview-modal');
    if (modal) {
      modal.classList.remove('active');
      modal.setAttribute('aria-hidden', 'true');
    }
  }

  function renderWorkshop() {
    if (!isLele()) return;
    const readiness = computeWorkshopReadiness(workshopState);
    const fillEl = document.getElementById('aw-readiness-fill');
    const textEl = document.getElementById('aw-readiness-text');
    const statsEl = document.getElementById('aw-readiness-stats');
    const listEl = document.getElementById('aw-scenes-list');
    const editorEl = document.getElementById('aw-scene-editor');

    if (fillEl) fillEl.style.width = `${readiness.percent}%`;
    if (textEl) textEl.textContent = `Kesiapan Proyek: ${readiness.percent}% (${readiness.completedCount}/${readiness.totalScenes} Scene Completed)`;
    if (statsEl) {
      statsEl.innerHTML = `
        <span>Not Started: <strong>${readiness.notStartedCount}</strong></span>
        <span>In Progress: <strong>${readiness.inProgressCount}</strong></span>
        <span>Ready for Review: <strong>${readiness.readyCount}</strong></span>
        <span>Completed: <strong>${readiness.completedCount}</strong></span>
      `;
    }

    if (listEl) {
      listEl.innerHTML = workshopState.scenes.map(sc => `
        <div class="aw-scene-row ${sc.id === selectedSceneId ? 'selected' : ''}" data-scene-id="${sc.id}">
          <div class="aw-scene-row-left">
            <span class="aw-scene-icon">${sc.icon}</span>
            <div>
              <div class="aw-scene-title">${sc.order}. ${sc.title}</div>
              <div class="aw-scene-sub">${sc.subtitle}</div>
            </div>
          </div>
          <div class="aw-scene-row-right">
            <span class="aw-status-pill status-${sc.status.toLowerCase().replace(/\s+/g, '-')}">${sc.status}</span>
            <button type="button" class="aw-btn-mini" data-preview-scene="${sc.id}">▶ Preview</button>
          </div>
        </div>
      `).join('');

      listEl.querySelectorAll('.aw-scene-row').forEach(row => {
        row.addEventListener('click', (e) => {
          if (e.target?.closest('[data-preview-scene]')) return;
          selectedSceneId = row.getAttribute('data-scene-id');
          renderWorkshop();
        });
      });
      listEl.querySelectorAll('[data-preview-scene]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          openScenePreview(btn.getAttribute('data-preview-scene'));
        });
      });
    }

    if (editorEl) {
      const sc = workshopState.scenes.find(s => s.id === selectedSceneId) || workshopState.scenes[0];
      editorEl.innerHTML = `
        <div class="aw-editor-head">
          <h4>${sc.icon} Editor Kerangka — ${sc.order}. ${sc.title}</h4>
          <button type="button" class="aw-btn-primary" id="btn-aw-open-selected-preview">▶ Preview Scene &amp; Amplop</button>
        </div>
        <div class="aw-form-grid">
          <label class="aw-field">
            <span>Status Pengerjaan</span>
            <select id="aw-edit-status">
              ${WORKSHOP_STATUSES.map(st => `<option value="${st}" ${st === sc.status ? 'selected' : ''}>${st}</option>`).join('')}
            </select>
          </label>
          <label class="aw-field">
            <span>Tema Visual &amp; Arah Transisi</span>
            <input type="text" id="aw-edit-cue" value="${escapeAttr(sc.transitionCue)}">
          </label>
          <label class="aw-field aw-field-full">
            <span>Arahan Visual Scene</span>
            <textarea id="aw-edit-direction" rows="2">${escapeHtml(sc.visualDirection)}</textarea>
          </label>
          <label class="aw-field aw-field-full">
            <span>Placeholder Struktur Scene (Jangan isi surat final sebelum tahap penulisan)</span>
            <textarea id="aw-edit-placeholder" rows="2">${escapeHtml(sc.placeholderText)}</textarea>
          </label>
          <label class="aw-field aw-field-full">
            <span>Catatan Pribadi The Author (Privat — Terkunci Hanya untuk Lele)</span>
            <textarea id="aw-edit-notes" rows="2" placeholder="Tulis catatan penyempurnaan scene, audio, atau timing...">${escapeHtml(sc.designNotes || '')}</textarea>
          </label>
        </div>
        <div class="aw-editor-actions">
          <button type="button" class="aw-btn-primary" id="btn-aw-save-scene">💾 Simpan Perubahan Scene</button>
          ${sc.id === SCENE4_ID ? '<button type="button" class="aw-btn-secondary" id="btn-aw-scene4-open-letter-editor">✒️ Buka Editor Surat Pribadi (Lele)</button>' : ''}
        </div>
      `;

      document.getElementById('btn-aw-open-selected-preview')?.addEventListener('click', () => openScenePreview(sc.id));
      document.getElementById('btn-aw-scene4-open-letter-editor')?.addEventListener('click', () => openLetterEditor());
      document.getElementById('btn-aw-save-scene')?.addEventListener('click', async () => {
        sc.status = document.getElementById('aw-edit-status')?.value || sc.status;
        sc.transitionCue = document.getElementById('aw-edit-cue')?.value || sc.transitionCue;
        sc.visualDirection = document.getElementById('aw-edit-direction')?.value || sc.visualDirection;
        sc.placeholderText = document.getElementById('aw-edit-placeholder')?.value || sc.placeholderText;
        sc.designNotes = document.getElementById('aw-edit-notes')?.value || '';
        await saveWorkshopState();
        renderWorkshop();
        if (onShowToast) onShowToast(`💾 Kerangka "${sc.title}" disimpan ke Workshop Lele!`);
      });
    }
  }

  // -------------------------------------------------------------------------
  // PRIVATE LETTER EDITOR & DRAFT PERSISTENCE (STRICTLY LELE ONLY)
  // Zero pre-written content; preserves raw newlines, casual phrasing & blanks.
  // -------------------------------------------------------------------------
  async function syncPublishedGiftToCloud() {
    if (!isLele() || !activeDb) return false;
    try {
      const hasReadyLetter = Boolean(workshopState.isLetterReadyForRelease && workshopState.letterDraft.length > 0);
      const rawText = hasReadyLetter ? workshopState.letterDraft : '';
      const res = await writeShardedTextDoc(
        'birthday_gifts',
        'syma_2027_pinwheel',
        rawText,
        prevGiftChunkCount,
        ({ inlineText, chunkCount, byteLength }) => ({
          isPublished: hasReadyLetter,
          letterText: hasReadyLetter ? inlineText : '',
          letterChunkCount: hasReadyLetter ? chunkCount : 0,
          letterByteLength: hasReadyLetter ? byteLength : 0,
          letterSignature: hasReadyLetter ? (workshopState.letterSignature || '') : '',
          officialReleaseEpochMs: OFFICIAL_RELEASE_EPOCH_MS,
          updatedAt: Date.now()
        })
      );
      prevGiftChunkCount = res.chunkCount;
      return res.ok;
    } catch (err) {
      console.warn('[AuthorWorkshop] Gift release sync notice:', err);
      return false;
    }
  }

  function getLetterDraft() {
    if (!isLele()) return null;
    return workshopState.letterDraft;
  }

  function getLetterSignature() {
    if (!isLele()) return null;
    return workshopState.letterSignature;
  }

  async function setLetterDraft(rawText, { save = true } = {}) {
    if (!isLele()) return { saved: false, syncMode: 'denied' };
    workshopState.letterDraft = typeof rawText === 'string' ? rawText : String(rawText ?? '');
    if (workshopState.letterDraft.length === 0) {
      workshopState.isLetterReadyForRelease = false;
    }
    workshopState.letterUpdatedAt = Date.now();
    renderLetterPreviewSheet();
    if (!save) return { saved: false, syncMode: 'pending', updatedAt: workshopState.letterUpdatedAt };
    const saveRes = await saveWorkshopState();
    if (workshopState.isLetterReadyForRelease || workshopState.letterDraft.length === 0) {
      await syncPublishedGiftToCloud();
    }
    if (scene5Ctrl.isOpen()) {
      await scene5Ctrl.refreshDisplayedLetter();
    }
    return saveRes;
  }

  async function setLetterSignature(rawSig, { save = true } = {}) {
    if (!isLele()) return { saved: false, syncMode: 'denied' };
    workshopState.letterSignature = typeof rawSig === 'string' ? rawSig : String(rawSig ?? '');
    workshopState.letterUpdatedAt = Date.now();
    renderLetterPreviewSheet();
    if (!save) return { saved: false, syncMode: 'pending', updatedAt: workshopState.letterUpdatedAt };
    const saveRes = await saveWorkshopState();
    if (workshopState.isLetterReadyForRelease) {
      await syncPublishedGiftToCloud();
    }
    if (scene5Ctrl.isOpen()) {
      await scene5Ctrl.refreshDisplayedLetter();
    }
    return saveRes;
  }

  async function setLetterReadyForRelease(ready) {
    if (!isLele()) return false;
    const nextReady = Boolean(ready);
    if (nextReady && (!workshopState.letterDraft || workshopState.letterDraft.length === 0)) {
      workshopState.isLetterReadyForRelease = false;
      const chk = document.getElementById('aw-letter-ready-checkbox');
      if (chk) chk.checked = false;
      if (onShowToast) onShowToast('⚠️ Surat masih kosong — tulis isi surat terlebih dahulu sebelum menandai siap rilis.');
      return false;
    }
    workshopState.isLetterReadyForRelease = nextReady;
    await saveWorkshopState();
    await syncPublishedGiftToCloud();
    return true;
  }

  function getLetterForScene5Preview() {
    if (!isLele()) return null;
    return {
      text: workshopState.letterDraft,
      signature: workshopState.letterSignature || '',
      updatedAt: workshopState.letterUpdatedAt,
      isReady: Boolean(workshopState.isLetterReadyForRelease && workshopState.letterDraft.length > 0)
    };
  }

  async function getReleasedLetterForSyma() {
    const access = await checkSymaReleaseStatus();
    if (!access.isUnlocked) {
      return { text: '', signature: '', available: false };
    }
    if (typeof fetchReleasedLetterImpl === 'function') {
      const injected = await fetchReleasedLetterImpl();
      const text = typeof injected?.text === 'string' ? injected.text : '';
      const signature = typeof injected?.signature === 'string' ? injected.signature : '';
      const published = injected?.isPublished !== false && text.length > 0;
      return published ? { text, signature, available: true } : { text: '', signature: '', available: false };
    }
    if (activeDb && (resolveUser() || auth?.currentUser)) {
      try {
        const giftRef = fDoc(activeDb, 'birthday_gifts', 'syma_2027_pinwheel');
        const snap = await fGetDoc(giftRef);
        if (snap.exists()) {
          const data = snap.data();
          const signature = typeof data?.letterSignature === 'string' ? data.letterSignature : '';
          const chunkCount = Number(data?.letterChunkCount) || 0;
          let text = typeof data?.letterText === 'string' ? data.letterText : '';
          if (data?.isPublished === true && chunkCount > 0) {
            const reassembled = await readShardedTextParts('birthday_gifts', 'syma_2027_pinwheel', chunkCount);
            text = typeof reassembled === 'string' ? reassembled : '';
          }
          if (data?.isPublished === true && text.length > 0) {
            return { text, signature, available: true };
          }
        }
      } catch (err) {
        console.warn('[AuthorWorkshop] Gift read notice:', err);
      }
    }
    return { text: '', signature: '', available: false };
  }

  function formatBytesCompact(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function updateLetterStatsUi(saveResult = null) {
    const cap = measureLetterStorageCapacity(workshopState.letterDraft, workshopState.letterSignature);
    const statsEl = document.getElementById('aw-letter-stats');
    if (statsEl) {
      statsEl.textContent =
        `${cap.paragraphs} paragraf · ${cap.words} kata · ${cap.chars.toLocaleString('id-ID')} karakter (${formatBytesCompact(cap.bytes)})`;
    }
    const warnEl = document.getElementById('aw-letter-capacity-warning');
    if (warnEl) {
      let msg = cap.warningMessage || '';
      if (saveResult?.localQuotaError) {
        msg = '⚠️ Penyimpanan lokal browser penuh (QuotaExceeded). Teks tidak dipotong; pastikan perangkat terhubung ke Cloud Firestore sebelum menutup browser.';
      }
      if (msg) {
        warnEl.textContent = msg;
        warnEl.style.display = 'block';
        warnEl.setAttribute('data-level', saveResult?.localQuotaError ? 'warn-local-quota' : cap.level);
      } else {
        warnEl.textContent = '';
        warnEl.style.display = 'none';
      }
    }
    return cap;
  }

  function setLetterSaveStatus(text, tone = 'neutral') {
    const el = document.getElementById('aw-letter-save-status');
    if (el) {
      el.textContent = text;
      el.setAttribute('data-tone', tone);
    }
  }

  function applySaveResultStatus(res, { auto = false } = {}) {
    updateLetterStatsUi(res);
    if (!res?.saved) {
      setLetterSaveStatus('⚠️ Gagal menyimpan draft — teks tetap aman di editor.', 'error');
      return;
    }
    if (res.localQuotaError && res.cloudSaved) {
      setLetterSaveStatus('Tersimpan ke Cloud (cache lokal browser penuh)', 'saving');
    } else if (res.syncMode === 'cloud') {
      setLetterSaveStatus(
        auto ? 'Tersimpan otomatis ke Cloud (Firestore)' : 'Draft tersimpan ke Cloud (Firestore)',
        'saved'
      );
    } else {
      setLetterSaveStatus(
        auto
          ? 'Tersimpan otomatis di lokal (fallback — bukan sinkronisasi lintas perangkat)'
          : 'Draft tersimpan lokal (fallback — bukan sinkronisasi lintas perangkat)',
        'saved'
      );
    }
  }

  function jumpLetterEditorTo(position = 'top') {
    const toBottom = position === 'bottom';
    if (letterEditorMode === 'preview') {
      const pane = document.getElementById('aw-letter-preview-pane');
      if (pane) {
        const targetTop = toBottom ? pane.scrollHeight : 0;
        if (typeof pane.scrollTo === 'function') pane.scrollTo({ top: targetTop, behavior: 'smooth' });
        else pane.scrollTop = targetTop;
      }
      return true;
    }
    const ta = document.getElementById('aw-letter-draft-textarea');
    if (ta) {
      const targetTop = toBottom ? ta.scrollHeight : 0;
      const cursorPos = toBottom ? ta.value.length : 0;
      try {
        ta.focus();
        ta.setSelectionRange(cursorPos, cursorPos);
      } catch (_) {}
      ta.scrollTop = targetTop;
      return true;
    }
    return false;
  }

  async function flushPendingLetterSave() {
    if (!isLele()) return null;
    if (letterAutoSaveTimer) {
      clearTimeout(letterAutoSaveTimer);
      letterAutoSaveTimer = null;
      isDirtyLetterPending = true;
    }
    if (!isDirtyLetterPending) return null;
    const ta = document.getElementById('aw-letter-draft-textarea');
    const si = document.getElementById('aw-letter-signature-input');
    if (ta) workshopState.letterDraft = ta.value;
    if (si) workshopState.letterSignature = si.value;
    isDirtyLetterPending = false;
    const res = await setLetterDraft(workshopState.letterDraft, { save: true });
    applySaveResultStatus(res, { auto: false });
    return res;
  }

  function renderLetterPreviewSheet() {
    const bodyEl = document.getElementById('aw-letter-paper-preview-body');
    const sigEl = document.getElementById('aw-letter-paper-preview-signature');
    const emptyHintEl = document.getElementById('aw-letter-paper-empty-hint');
    if (bodyEl) {
      // Exact text verbatim via textContent (CSS pre-wrap preserves paragraphs & line breaks)
      bodyEl.textContent = workshopState.letterDraft || '';
    }
    if (sigEl) {
      const sig = workshopState.letterSignature || '';
      sigEl.textContent = sig;
      sigEl.style.display = sig.length > 0 && workshopState.letterDraft.length > 0 ? 'block' : 'none';
    }
    if (emptyHintEl) {
      emptyHintEl.style.display = workshopState.letterDraft.length === 0 ? 'block' : 'none';
    }
  }

  function setLetterEditorMode(mode = 'edit') {
    if (!isLele()) return false;
    letterEditorMode = mode === 'preview' ? 'preview' : 'edit';
    const editPane = document.getElementById('aw-letter-edit-pane');
    const previewPane = document.getElementById('aw-letter-preview-pane');
    const btnEdit = document.getElementById('btn-aw-letter-mode-edit');
    const btnPreview = document.getElementById('btn-aw-letter-mode-preview');

    if (editPane) editPane.style.display = letterEditorMode === 'edit' ? 'flex' : 'none';
    if (previewPane) previewPane.style.display = letterEditorMode === 'preview' ? 'flex' : 'none';
    btnEdit?.classList.toggle('active', letterEditorMode === 'edit');
    btnPreview?.classList.toggle('active', letterEditorMode === 'preview');
    renderLetterPreviewSheet();
    updateLetterStatsUi();
    return true;
  }

  async function openLetterEditor() {
    if (!isLele()) {
      if (onShowToast) onShowToast('🔒 Editor surat pribadi hanya untuk The Author (Lele).');
      return false;
    }
    await hydrateWorkshopFromCloud();
    isDirtyLetterPending = false;
    const modal = document.getElementById('author-letter-editor-modal');
    const textarea = document.getElementById('aw-letter-draft-textarea');
    const sigInput = document.getElementById('aw-letter-signature-input');
    const readyChk = document.getElementById('aw-letter-ready-checkbox');

    if (textarea) {
      textarea.value = workshopState.letterDraft || '';
    }
    if (sigInput) {
      sigInput.value = workshopState.letterSignature || '';
    }
    if (readyChk) {
      readyChk.checked = Boolean(workshopState.isLetterReadyForRelease);
    }
    renderLetterPreviewSheet();
    updateLetterStatsUi();
    setLetterEditorMode('edit');

    if (workshopState.letterDraft.length === 0) {
      setLetterSaveStatus('Lembar masih kosong — silakan mulai menulis kapan saja.', 'neutral');
    } else {
      const tsStr = workshopState.letterUpdatedAt
        ? new Date(workshopState.letterUpdatedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
        : '';
      setLetterSaveStatus(
        activeDb ? `Draft siap${tsStr ? ` (${tsStr})` : ''}` : `Draft tersimpan lokal (fallback offline${tsStr ? `, ${tsStr}` : ''})`,
        'saved'
      );
    }

    if (modal) {
      modal.classList.add('active');
      modal.setAttribute('aria-hidden', 'false');
    }
    return true;
  }

  function closeLetterEditor() {
    if (letterAutoSaveTimer || isDirtyLetterPending) {
      void flushPendingLetterSave();
    }
    const modal = document.getElementById('author-letter-editor-modal');
    if (modal) {
      modal.classList.remove('active');
      modal.setAttribute('aria-hidden', 'true');
    }
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function escapeAttr(str) {
    return escapeHtml(str).replace(/"/g, '&quot;');
  }

  function bindEvents() {
    document.getElementById('btn-pinwheel-secret-gift')?.addEventListener('click', () => {
      openSecretGiftFromIcon();
    });
    document.getElementById('btn-hub-special-birthday')?.addEventListener('click', () => {
      openSymaBirthdaySurprisePage({ mode: 'auto' });
    });
    document.getElementById('btn-pinwheel-author-workshop')?.addEventListener('click', () => {
      openAuthorWorkshop();
    });
    document.getElementById('btn-close-birthday-prep-modal')?.addEventListener('click', closePreparationModal);
    document.getElementById('btn-dismiss-birthday-prep-modal')?.addEventListener('click', closePreparationModal);
    document.getElementById('btn-close-birthday-unlocked-modal')?.addEventListener('click', () => {
      document.getElementById('pinwheel-birthday-unlocked-modal')?.classList.remove('active');
    });
    document.getElementById('btn-close-author-workshop')?.addEventListener('click', closeAuthorWorkshop);
    document.getElementById('btn-close-author-scene-preview')?.addEventListener('click', closeWorkshopPreviewModal);

    // Private Author Letter Editor controls
    document.getElementById('btn-aw-open-letter-editor')?.addEventListener('click', () => openLetterEditor());
    document.getElementById('btn-close-author-letter-editor')?.addEventListener('click', () => closeLetterEditor());
    document.getElementById('btn-aw-letter-mode-edit')?.addEventListener('click', () => setLetterEditorMode('edit'));
    document.getElementById('btn-aw-letter-mode-preview')?.addEventListener('click', () => setLetterEditorMode('preview'));
    document.getElementById('btn-aw-letter-jump-top')?.addEventListener('click', () => jumpLetterEditorTo('top'));
    document.getElementById('btn-aw-letter-jump-bottom')?.addEventListener('click', () => jumpLetterEditorTo('bottom'));

    const letterTextarea = document.getElementById('aw-letter-draft-textarea');
    if (letterTextarea) {
      letterTextarea.addEventListener('input', () => {
        if (!isLele()) return;
        const val = letterTextarea.value;
        workshopState.letterDraft = val;
        workshopState.letterUpdatedAt = Date.now();
        isDirtyLetterPending = true;
        renderLetterPreviewSheet();
        updateLetterStatsUi();
        setLetterSaveStatus('Menyimpan otomatis...', 'saving');
        if (letterAutoSaveTimer) clearTimeout(letterAutoSaveTimer);
        letterAutoSaveTimer = setTimeout(async () => {
          letterAutoSaveTimer = null;
          isDirtyLetterPending = false;
          const res = await setLetterDraft(letterTextarea.value, { save: true });
          applySaveResultStatus(res, { auto: true });
        }, 900);
      });
    }

    document.getElementById('btn-aw-save-letter-draft')?.addEventListener('click', async () => {
      if (!isLele()) return;
      if (letterAutoSaveTimer) {
        clearTimeout(letterAutoSaveTimer);
        letterAutoSaveTimer = null;
      }
      isDirtyLetterPending = false;
      setLetterSaveStatus('Menyimpan draft...', 'saving');
      const val = document.getElementById('aw-letter-draft-textarea')?.value ?? workshopState.letterDraft;
      const sigEl = document.getElementById('aw-letter-signature-input');
      if (sigEl) {
        workshopState.letterSignature = sigEl.value;
      }
      const res = await setLetterDraft(val, { save: true });
      applySaveResultStatus(res, { auto: false });
      if (res?.saved && onShowToast) {
        onShowToast('💾 Draft surat berhasil disimpan!');
      }
    });

    const sigInputEl = document.getElementById('aw-letter-signature-input');
    if (sigInputEl) {
      sigInputEl.addEventListener('input', () => {
        if (!isLele()) return;
        workshopState.letterSignature = sigInputEl.value;
        isDirtyLetterPending = true;
        renderLetterPreviewSheet();
        updateLetterStatsUi();
        if (letterAutoSaveTimer) clearTimeout(letterAutoSaveTimer);
        letterAutoSaveTimer = setTimeout(async () => {
          letterAutoSaveTimer = null;
          isDirtyLetterPending = false;
          const res = await setLetterSignature(sigInputEl.value, { save: true });
          applySaveResultStatus(res, { auto: true });
        }, 900);
      });
    }

    document.getElementById('btn-aw-reload-letter-draft')?.addEventListener('click', async () => {
      if (!isLele()) return;
      if (letterAutoSaveTimer) {
        clearTimeout(letterAutoSaveTimer);
        letterAutoSaveTimer = null;
      }
      isDirtyLetterPending = false;
      await hydrateWorkshopFromCloud();
      const ta = document.getElementById('aw-letter-draft-textarea');
      if (ta) ta.value = workshopState.letterDraft || '';
      const si = document.getElementById('aw-letter-signature-input');
      if (si) si.value = workshopState.letterSignature || '';
      const chk = document.getElementById('aw-letter-ready-checkbox');
      if (chk) chk.checked = Boolean(workshopState.isLetterReadyForRelease);
      renderLetterPreviewSheet();
      updateLetterStatsUi();
      setLetterSaveStatus('Draft dimuat ulang.', 'saved');
    });

    document.getElementById('aw-letter-ready-checkbox')?.addEventListener('change', async (e) => {
      if (!isLele()) return;
      await flushPendingLetterSave();
      await setLetterReadyForRelease(Boolean(e.target.checked));
    });

    document.getElementById('btn-aw-preview-letter-in-scene4')?.addEventListener('click', async () => {
      if (!isLele()) return;
      await flushPendingLetterSave();
      closeLetterEditor();
      openScenePreview(SCENE4_ID);
    });
    document.getElementById('btn-aw-preview-letter-in-scene5')?.addEventListener('click', async () => {
      if (!isLele()) return;
      await flushPendingLetterSave();
      closeLetterEditor();
      openScenePreview(SCENE5_ID);
    });
  }

  scene6Ctrl = initLetterAwaitsScene({
    onShowToast,
    isVerifiedAuthor: isLele,
    canSymaOpen: async () => (await checkSymaReleaseStatus()).isUnlocked,
    onUpdateStatus: (sceneId, field, value) => updateSceneField(sceneId, field, value),
    onAudioWillStart: onPauseBackgroundAudio,
    shouldStartMuted,
    soundtrack,
    onReopenLetter: async ({ authorMode, audioEnabled }) => {
      const sc5 = workshopState.scenes.find(s => s.id === SCENE5_ID) || workshopState.scenes[4];
      await scene5Ctrl.open({
        authorMode,
        currentStatus: sc5?.status || 'Not Started',
        inheritAudioEnabled: audioEnabled
      });
      scene6Ctrl.close();
    },
    onReturnToGarden: () => {
      closeAllSceneOverlays();
    }
  });

  scene5Ctrl = initFromYourAuthorScene({
    onShowToast,
    isVerifiedAuthor: isLele,
    canSymaOpen: async () => (await checkSymaReleaseStatus()).isUnlocked,
    getAuthorDraftPayload: () => getLetterForScene5Preview(),
    getReleasedPayload: () => getReleasedLetterForSyma(),
    onUpdateStatus: (sceneId, field, value) => updateSceneField(sceneId, field, value),
    onOpenAuthorEditor: () => openLetterEditor(),
    onContinueToScene6: async ({ authorMode, audioEnabled }) => {
      const sc6 = workshopState.scenes.find(s => s.id === SCENE6_ID) || workshopState.scenes[5];
      await scene6Ctrl.open({
        authorMode,
        currentStatus: sc6?.status || 'Not Started',
        inheritAudioEnabled: audioEnabled
      });
      scene5Ctrl.close();
    },
    onAudioWillStart: onPauseBackgroundAudio,
    shouldStartMuted,
    soundtrack
  });

  scene4Ctrl = initLetterOpensScene({
    onShowToast,
    isVerifiedAuthor: isLele,
    canSymaOpen: async () => (await checkSymaReleaseStatus()).isUnlocked,
    onUpdateStatus: (sceneId, field, value) => updateSceneField(sceneId, field, value),
    onAudioWillStart: onPauseBackgroundAudio,
    shouldStartMuted,
    soundtrack,
    onOpenAuthorEditor: () => openLetterEditor(),
    onContinueToScene5: async ({ authorMode, audioEnabled }) => {
      const sc5 = workshopState.scenes.find(s => s.id === SCENE5_ID) || workshopState.scenes[4];
      await scene5Ctrl.open({
        authorMode,
        currentStatus: sc5?.status || 'Not Started',
        inheritAudioEnabled: audioEnabled
      });
      scene4Ctrl.close();
    }
  });

  scene3Ctrl = initLetterArrivesScene({
    onShowToast,
    isVerifiedAuthor: isLele,
    canSymaOpen: async () => (await checkSymaReleaseStatus()).isUnlocked,
    onUpdateStatus: (sceneId, field, value) => updateSceneField(sceneId, field, value),
    onAudioWillStart: onPauseBackgroundAudio,
    shouldStartMuted,
    soundtrack,
    onContinueToScene4: async ({ authorMode, audioEnabled }) => {
      const sc4 = workshopState.scenes.find(s => s.id === SCENE4_ID) || workshopState.scenes[3];
      await scene4Ctrl.open({
        authorMode,
        currentStatus: sc4?.status || 'Not Started',
        inheritAudioEnabled: audioEnabled
      });
      scene3Ctrl.close();
    }
  });

  scene2Ctrl = initLittlePinwheelScene({
    onShowToast,
    isVerifiedAuthor: isLele,
    canSymaOpen: async () => (await checkSymaReleaseStatus()).isUnlocked,
    onUpdateStatus: (sceneId, field, value) => updateSceneField(sceneId, field, value),
    onAudioWillStart: onPauseBackgroundAudio,
    shouldStartMuted,
    soundtrack,
    onContinueToScene3: async ({ authorMode, audioEnabled }) => {
      const sc3 = workshopState.scenes.find(s => s.id === SCENE3_ID) || workshopState.scenes[2];
      await scene3Ctrl.open({
        authorMode,
        currentStatus: sc3?.status || 'Not Started',
        inheritAudioEnabled: audioEnabled
      });
      scene2Ctrl.close();
    }
  });

  scene1Ctrl = initQuietMidnightScene({
    onShowToast,
    isVerifiedAuthor: isLele,
    canSymaOpen: async () => (await checkSymaReleaseStatus()).isUnlocked,
    onUpdateStatus: (sceneId, field, value) => updateSceneField(sceneId, field, value),
    onAudioWillStart: onPauseBackgroundAudio,
    shouldStartMuted,
    soundtrack,
    onContinueToScene2: async ({ authorMode, audioEnabled }) => {
      const sc2 = workshopState.scenes.find(s => s.id === SCENE2_ID) || workshopState.scenes[1];
      await scene2Ctrl.open({
        authorMode,
        currentStatus: sc2?.status || 'Not Started',
        inheritAudioEnabled: audioEnabled
      });
      scene1Ctrl.close();
    }
  });

  function promoteBirthdayOverlaysAboveViews() {
    if (typeof document === 'undefined') return;
    const host = document.getElementById('universe-container') || document.body;
    if (!host || typeof host.appendChild !== 'function') return;
    const overlayIds = [
      'pinwheel-birthday-prep-modal',
      'pinwheel-birthday-unlocked-modal',
      'author-workshop-overlay',
      'author-scene-preview-modal',
      'author-letter-editor-modal',
      'birthday-scene1-overlay',
      'birthday-scene2-overlay',
      'birthday-scene3-overlay',
      'birthday-scene4-overlay',
      'birthday-scene5-overlay',
      'birthday-scene6-overlay'
    ];
    overlayIds.forEach(id => {
      const el = document.getElementById(id);
      if (el && el.parentElement && el.parentElement.id === 'view-pinwheel-world') {
        host.appendChild(el);
      }
    });
  }

  promoteBirthdayOverlaysAboveViews();
  bindEvents();
  syncAuthorVisibility();

  const controllerApi = {
    openSymaBirthdaySurprisePage,
    openSecretGiftFromIcon,
    openPreparationModal,
    closePreparationModal,
    openAuthorWorkshop,
    closeAuthorWorkshop,
    openScenePreview,
    updateSceneField,
    syncAuthorVisibility,
    checkSymaReleaseStatus,
    evaluateSpecialAccess: (opts = {}) => evaluateSpecialBirthdayAccess({ user: resolveUser(), fetchTimeImpl, ...opts }),
    getViewerRole,
    isVerifiedAuthor: isLele,
    isVerifiedRecipient: isSyma,
    getWorkshopState: () => (isLele() ? workshopState : null),
    openLetterEditor,
    closeLetterEditor,
    setLetterEditorMode,
    getLetterDraft,
    setLetterDraft,
    getLetterSignature,
    setLetterSignature,
    setLetterReadyForRelease,
    flushPendingLetterSave,
    jumpLetterEditorTo,
    measureLetterStorageCapacity: () => measureLetterStorageCapacity(workshopState.letterDraft, workshopState.letterSignature),
    getLetterForScene5Preview,
    getReleasedLetterForSyma,
    scene1Controller: scene1Ctrl,
    scene2Controller: scene2Ctrl,
    scene3Controller: scene3Ctrl,
    scene4Controller: scene4Ctrl,
    scene5Controller: scene5Ctrl,
    scene6Controller: scene6Ctrl,
    soundtrack
  };

  if (typeof window !== 'undefined') {
    window.birthdayWorkshopController = controllerApi;
    window.openSymaBirthdaySurprise = (opts = {}) => openSymaBirthdaySurprisePage(opts);
  }

  return controllerApi;
}
