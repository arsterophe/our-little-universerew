/**
 * ============================================================================
 * PINWHEEL — SECRET IN-GAME ANNOUNCEMENT COMPONENT (SYMA ONLY)
 * ============================================================================
 * Pure visual in-game event announcement popup for Syma inside PINWHEEL.
 *
 * Scope & Isolation Guarantees:
 * - Standalone component: does NOT modify Firebase Auth, global login,
 *   My Universe My Rules, Firestore Security Rules, Mailbox, Visitor system,
 *   PINWHEEL music, birthday soundtrack, 6 gift scenes, Gazebo, or other universes.
 * - Strictly verified by Syma's registered Firebase UID + canonical character key
 *   (never relies on displayName alone).
 * - Active strictly during 19 Dec 2026 00:00 WIB through 31 Jan 2027 23:59:59 WIB
 *   (stops automatically starting 1 Feb 2027 00:00 WIB).
 * - Dismissed state is scoped strictly to the active login session using an
 *   opaque non-PII sessionStorage token (never persisted permanently and never
 *   writes personal data to localStorage).
 * ============================================================================
 */

import { onAuthStateChanged } from 'firebase/auth';
import { auth, getVerifiedCharacterKey } from './firebase.js';

export const PINWHEEL_ANNOUNCEMENT_UNIVERSE = 'pinwheel';
export const PINWHEEL_ANNOUNCEMENT_RECIPIENT_UID = 'Euc0JLt3kWMveUEIjBwXHfOfvQD3';
export const PINWHEEL_ANNOUNCEMENT_AUTHOR_UID = '1ArxphLQpAOoOIvH9BKYw0ebD1e2';
export const PINWHEEL_ANNOUNCEMENT_ASSET_PATH = '/assets/pinwheel_announcement_alle.jpg';
export const PINWHEEL_ANNOUNCEMENT_DIALOG_ID = 'pinwheel-secret-announcement-dialog';
export const PINWHEEL_ANNOUNCEMENT_SESSION_KEY = 'olu_pw_ann_session_v1';

// Active period boundaries in WIB (Asia/Jakarta, UTC+07:00)
// Start: 19 Desember 2026 pukul 00.00 WIB
// End (exclusive): 1 Februari 2027 pukul 00.00 WIB
export const ANNOUNCEMENT_START_ISO_WIB = '2026-12-19T00:00:00+07:00';
export const ANNOUNCEMENT_END_EXCLUSIVE_ISO_WIB = '2027-02-01T00:00:00+07:00';
export const ANNOUNCEMENT_START_EPOCH_MS = Date.parse(ANNOUNCEMENT_START_ISO_WIB);
export const ANNOUNCEMENT_END_EXCLUSIVE_EPOCH_MS = Date.parse(ANNOUNCEMENT_END_EXCLUSIVE_ISO_WIB);

export const PINWHEEL_ANNOUNCEMENT_COPY = Object.freeze({
  badge: 'PINWHEEL · SPECIAL NOTICE',
  title: 'A Little Announcement',
  subtitle: 'A Message from The Author',
  paragraphs: Object.freeze([
    'The Author sedang menyiapkan sesuatu untukmu.',
    'Jika kamu penasaran, silakan kunjungi Gazebo untuk melihat sesuatu yang telah disiapkan.'
  ]),
  closing: 'A little message is waiting for you.',
  closeLabel: 'Tutup',
  closeAriaLabel: 'Tutup pengumuman',
  imageAlt: 'Ilustrasi Alle memegang sepucuk surat di bawah cahaya bulan'
});

/**
 * Lightweight non-reversible FNV-1a 32-bit hex digest so sessionStorage never
 * stores raw timestamps, UIDs, emails, or any personal identifier.
 */
export function hashOpaqueToken(input = '') {
  const str = String(input || 'session');
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `pw_s_${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

/**
 * Verifies strictly that the authenticated user is Syma using registered UID
 * plus canonical character resolution. Never relies on displayName alone.
 */
export function isVerifiedSymaForAnnouncement(user) {
  if (!user || typeof user !== 'object') return false;
  if (typeof user.uid !== 'string' || user.uid.trim() !== PINWHEEL_ANNOUNCEMENT_RECIPIENT_UID) {
    return false;
  }
  if (typeof getVerifiedCharacterKey === 'function') {
    const verifiedKey = getVerifiedCharacterKey(user);
    return verifiedKey === 'abil' || verifiedKey === 'syma';
  }
  return true;
}

/**
 * Checks whether the given timestamp falls inside [19 Dec 2026 00:00 WIB, 1 Feb 2027 00:00 WIB).
 */
export function isWithinAnnouncementWindow(nowMs = Date.now()) {
  const ts = Number(nowMs);
  if (!Number.isFinite(ts)) return false;
  return ts >= ANNOUNCEMENT_START_EPOCH_MS && ts < ANNOUNCEMENT_END_EXCLUSIVE_EPOCH_MS;
}

/**
 * Derives an opaque session token tied to the current Firebase login session.
 * Stays identical across page refreshes within the same login session, and
 * changes automatically on a fresh login (new lastSignInTime).
 */
export function computeOpaqueSessionToken(user) {
  if (!user || typeof user !== 'object') return null;
  const loginMarker =
    user.metadata?.lastSignInTime ||
    user.reloadUserInfo?.lastLoginAt ||
    user.stsTokenManager?.expirationTime ||
    user._sessionToken ||
    'active_login_session';
  return hashOpaqueToken(`pw_notice_v1::${String(loginMarker)}`);
}

/**
 * Pure policy evaluator for whether the PINWHEEL announcement should be shown.
 */
export function evaluateAnnouncementEligibility({
  user = null,
  universeKey = PINWHEEL_ANNOUNCEMENT_UNIVERSE,
  nowMs = Date.now(),
  dismissedSessionToken = null
} = {}) {
  const normalizedUniverse = String(universeKey || '').trim().toLowerCase();
  if (normalizedUniverse !== PINWHEEL_ANNOUNCEMENT_UNIVERSE) {
    return {
      shouldShow: false,
      reason: 'wrong-universe',
      sessionToken: null,
      withinWindow: false
    };
  }

  if (!user || typeof user !== 'object' || typeof user.uid !== 'string' || !user.uid.trim()) {
    return {
      shouldShow: false,
      reason: 'not-authenticated',
      sessionToken: null,
      withinWindow: false
    };
  }

  if (!isVerifiedSymaForAnnouncement(user)) {
    return {
      shouldShow: false,
      reason: 'not-verified-syma',
      sessionToken: null,
      withinWindow: false
    };
  }

  const ts = Number(nowMs);
  if (!Number.isFinite(ts) || ts < ANNOUNCEMENT_START_EPOCH_MS) {
    return {
      shouldShow: false,
      reason: 'before-active-period',
      sessionToken: null,
      withinWindow: false
    };
  }

  if (ts >= ANNOUNCEMENT_END_EXCLUSIVE_EPOCH_MS) {
    return {
      shouldShow: false,
      reason: 'after-active-period',
      sessionToken: null,
      withinWindow: false
    };
  }

  const sessionToken = computeOpaqueSessionToken(user);
  if (dismissedSessionToken && dismissedSessionToken === sessionToken) {
    return {
      shouldShow: false,
      reason: 'dismissed-for-current-session',
      sessionToken,
      withinWindow: true
    };
  }

  return {
    shouldShow: true,
    reason: 'eligible',
    sessionToken,
    withinWindow: true
  };
}

/**
 * Fetches trusted server time via same-origin HTTP Date header when available,
 * falling back gracefully to local clock when offline or unavailable.
 */
export async function fetchAnnouncementTimeMs(fetchImpl = null, fallbackNow = () => Date.now()) {
  const fetcher = fetchImpl || (typeof fetch === 'function' ? fetch : null);
  if (fetcher && typeof window !== 'undefined' && window.location?.origin && /^https?:/i.test(window.location.origin)) {
    const ac = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ac ? setTimeout(() => { try { ac.abort(); } catch (_) {} }, 1800) : null;
    try {
      const fetchOpts = { method: 'HEAD', cache: 'no-store' };
      if (ac) fetchOpts.signal = ac.signal;
      const res = await Promise.race([
        fetcher(`${window.location.origin}/?pw_ann_ts=${Date.now()}`, fetchOpts),
        new Promise((resolve) => setTimeout(() => resolve(null), 1900))
      ]);
      const dateHeader = res?.headers?.get?.('date');
      if (dateHeader) {
        const parsed = Date.parse(dateHeader);
        if (Number.isFinite(parsed)) {
          return { nowMs: parsed, source: 'http-server-date' };
        }
      }
    } catch (_) {
      // Fall back quietly to client clock below
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  return { nowMs: fallbackNow(), source: 'client-clock-fallback' };
}

/**
 * Builds the announcement modal DOM markup (pure helper for DOM mounting & tests).
 */
export function buildPinwheelAnnouncementMarkup() {
  const {
    badge,
    title,
    subtitle,
    paragraphs,
    closing,
    closeLabel,
    closeAriaLabel,
    imageAlt
  } = PINWHEEL_ANNOUNCEMENT_COPY;

  return `
    <div class="pw-announce-frame">
      <span class="pw-announce-corner pw-announce-corner--tl" aria-hidden="true"></span>
      <span class="pw-announce-corner pw-announce-corner--tr" aria-hidden="true"></span>
      <span class="pw-announce-corner pw-announce-corner--bl" aria-hidden="true"></span>
      <span class="pw-announce-corner pw-announce-corner--br" aria-hidden="true"></span>

      <button
        type="button"
        class="pw-announce-close-icon"
        id="btn-pinwheel-announce-close-x"
        aria-label="${closeAriaLabel}"
      >
        <span aria-hidden="true">✕</span>
      </button>

      <div class="pw-announce-layout">
        <div class="pw-announce-media">
          <div class="pw-announce-media-frame">
            <img
              class="pw-announce-illustration"
              src="${PINWHEEL_ANNOUNCEMENT_ASSET_PATH}"
              alt="${imageAlt}"
              width="1672"
              height="941"
              decoding="async"
            />
            <div class="pw-announce-media-glow" aria-hidden="true"></div>
          </div>
        </div>

        <div class="pw-announce-content">
          <div class="pw-announce-badge" aria-hidden="true">
            <span class="pw-announce-badge-star">✦</span>
            <span>${badge}</span>
            <span class="pw-announce-badge-star">✦</span>
          </div>

          <header class="pw-announce-header">
            <h1 class="pw-announce-title" id="pw-announce-title">${title}</h1>
            <p class="pw-announce-subtitle">${subtitle}</p>
          </header>

          <div class="pw-announce-divider" aria-hidden="true">
            <span class="pw-announce-divider-line"></span>
            <span class="pw-announce-divider-gem">✧</span>
            <span class="pw-announce-divider-line"></span>
          </div>

          <div class="pw-announce-body">
            <p class="pw-announce-text">${paragraphs[0]}</p>
            <p class="pw-announce-text">${paragraphs[1]}</p>
          </div>

          <footer class="pw-announce-footer">
            <p class="pw-announce-closing">${closing}</p>
            <button
              type="button"
              class="pw-announce-close-btn"
              id="btn-pinwheel-announce-close-btn"
              autofocus
            >
              ${closeLabel}
            </button>
          </footer>
        </div>
      </div>
    </div>
  `;
}

// Lazy feature probe for native top-layer exit transitions (Modern Web Guidance)
let cachedDisplayTransitionSupport;
function canTransitionDisplay() {
  if (cachedDisplayTransitionSupport !== undefined) return cachedDisplayTransitionSupport;
  if (typeof window === 'undefined' || !window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document?.body) {
    return false;
  }
  try {
    const probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    window.getComputedStyle(probe).display;
    probe.style.display = 'none';
    cachedDisplayTransitionSupport = window.getComputedStyle(probe).display === 'block';
    probe.remove();
    return cachedDisplayTransitionSupport;
  } catch (_) {
    cachedDisplayTransitionSupport = false;
    return false;
  }
}

function supportsTopLayerExit() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay());
}

/**
 * Initializes the standalone PINWHEEL Secret Announcement controller.
 */
export function initPinwheelAnnouncementController(options = {}) {
  const {
    getAuthUser = () => auth?.currentUser || null,
    storage = typeof window !== 'undefined' ? window.sessionStorage : null,
    fetchTimeImpl = null,
    getNowMs = null,
    authInstance = auth,
    onAuthStateChangedImpl = onAuthStateChanged,
    mountParentSelector = '#view-pinwheel-world'
  } = options;

  let dialogEl = null;
  let activeSessionToken = null;
  let pendingShowRequestId = 0;
  let isProgrammaticNonDismissClose = false;
  let isClosingAnimationRunning = false;
  let authUnsubscribe = null;
  let listenerAbortCtrl = null;

  function readDismissedToken() {
    if (!storage) return null;
    try {
      return storage.getItem(PINWHEEL_ANNOUNCEMENT_SESSION_KEY) || null;
    } catch (_) {
      return null;
    }
  }

  function writeDismissedToken(token) {
    if (!storage || !token) return;
    try {
      storage.setItem(PINWHEEL_ANNOUNCEMENT_SESSION_KEY, token);
    } catch (_) {
      // Ignore storage quota or private-mode restrictions safely
    }
  }

  function clearSessionDismissal() {
    if (!storage) return;
    try {
      storage.removeItem(PINWHEEL_ANNOUNCEMENT_SESSION_KEY);
    } catch (_) { }
  }

  function isPinwheelViewVisible() {
    if (typeof document === 'undefined') return true;
    const loginView = document.getElementById('view-login');
    if (loginView && loginView.classList.contains('active')) {
      return false;
    }
    const pinwheelView = document.getElementById('view-pinwheel-world');
    if (!pinwheelView) return true;
    return pinwheelView.classList.contains('active');
  }

  async function animateCloseDialog(el) {
    if (!el || !el.open || isClosingAnimationRunning) return;
    isClosingAnimationRunning = true;
    try {
      if (!supportsTopLayerExit() && typeof el.getAnimations === 'function') {
        el.setAttribute('data-closing', '');
        const animations = el.getAnimations({ subtree: true });
        if (animations.length > 0) {
          await Promise.race([
            Promise.allSettled(animations.map((a) => a.finished)),
            new Promise((resolve) => setTimeout(resolve, 600))
          ]);
        }
        if (!el.hasAttribute('data-closing')) return;
        el.removeAttribute('data-closing');
      }
      if (el.open && typeof el.close === 'function') {
        el.close('dismiss');
      } else if (el.hasAttribute('open')) {
        el.removeAttribute('open');
      }
    } finally {
      isClosingAnimationRunning = false;
    }
  }

  function close({ markDismissed = false } = {}) {
    pendingShowRequestId += 1;
    if (markDismissed && activeSessionToken) {
      writeDismissedToken(activeSessionToken);
    }
    if (!dialogEl || !dialogEl.open) return;
    isProgrammaticNonDismissClose = !markDismissed;
    void animateCloseDialog(dialogEl);
  }

  function ensureDialogElement() {
    if (typeof document === 'undefined') return null;
    if (dialogEl && document.contains(dialogEl)) return dialogEl;

    if (listenerAbortCtrl) {
      try { listenerAbortCtrl.abort(); } catch (_) { }
    }
    listenerAbortCtrl = typeof AbortController === 'function' ? new AbortController() : null;
    const listenerOpts = listenerAbortCtrl ? { signal: listenerAbortCtrl.signal } : undefined;

    let dialog = document.getElementById(PINWHEEL_ANNOUNCEMENT_DIALOG_ID);
    if (!dialog || dialog.tagName !== 'DIALOG') {
      dialog = document.createElement('dialog');
      dialog.id = PINWHEEL_ANNOUNCEMENT_DIALOG_ID;
      dialog.className = 'pw-announce-dialog';
      dialog.setAttribute('closedby', 'any');
      dialog.setAttribute('aria-labelledby', 'pw-announce-title');
      dialog.innerHTML = buildPinwheelAnnouncementMarkup();

      const mountParent = document.querySelector(mountParentSelector) || document.body;
      mountParent.appendChild(dialog);
    }

    const btnCloseX = dialog.querySelector('#btn-pinwheel-announce-close-x');
    const btnCloseBottom = dialog.querySelector('#btn-pinwheel-announce-close-btn');

    const handleUserDismiss = (e) => {
      if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
      close({ markDismissed: true });
    };

    if (btnCloseX) btnCloseX.addEventListener('click', handleUserDismiss, listenerOpts);
    if (btnCloseBottom) btnCloseBottom.addEventListener('click', handleUserDismiss, listenerOpts);

    // Intercept Esc / native close requests so exit animation & dismissal tracking stay consistent
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      close({ markDismissed: true });
    }, listenerOpts);

    // Safari fallback for closedby="any" light dismiss (bounding-box pointerdown + pointerup)
    if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
      const isOutsideDialog = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutsideDialog(e);
      }, listenerOpts);
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutsideDialog(e)) {
          close({ markDismissed: true });
        }
        pressedOutside = false;
      }, listenerOpts);
    }

    // Track user dismissal whenever dialog closes natively (e.g. closedby="any" backdrop click)
    dialog.addEventListener('close', () => {
      dialog.removeAttribute('data-closing');
      if (!isProgrammaticNonDismissClose && activeSessionToken) {
        writeDismissedToken(activeSessionToken);
      }
      isProgrammaticNonDismissClose = false;
      dialog.returnValue = '';
    }, listenerOpts);

    dialogEl = dialog;
    return dialogEl;
  }

  function handleAuthStateTransition(user) {
    if (!user || !isVerifiedSymaForAnnouncement(user)) {
      // Logout or non-Syma session: reset dismissed session marker so next Syma login shows notice
      clearSessionDismissal();
      activeSessionToken = null;
      close({ markDismissed: false });
      return;
    }

    // Verified Syma session: if login timestamp changed (fresh login), clear stale token from prior login
    const nextToken = computeOpaqueSessionToken(user);
    const storedToken = readDismissedToken();
    if (storedToken && storedToken !== nextToken) {
      clearSessionDismissal();
    }
  }

  // Passive read-only Firebase Auth subscription to detect logout & fresh logins cleanly
  if (authInstance && typeof onAuthStateChangedImpl === 'function') {
    try {
      authUnsubscribe = onAuthStateChangedImpl(authInstance, (user) => {
        handleAuthStateTransition(user);
      });
    } catch (_) {
      authUnsubscribe = null;
    }
  }

  async function maybeShowOnEnter(passedUser = null, { universeKey = PINWHEEL_ANNOUNCEMENT_UNIVERSE } = {}) {
    const requestId = ++pendingShowRequestId;

    // Strictly verify authenticated user (never accept unauthenticated fallback)
    const authUser = typeof getAuthUser === 'function' ? getAuthUser() : null;
    if (!authUser || !authUser.uid) {
      return { shown: false, reason: 'not-authenticated' };
    }
    if (passedUser && passedUser.uid && passedUser.uid !== authUser.uid) {
      return { shown: false, reason: 'user-mismatch' };
    }

    // Pre-check identity & universe before any async clock check
    if (String(universeKey || '').trim().toLowerCase() !== PINWHEEL_ANNOUNCEMENT_UNIVERSE) {
      return { shown: false, reason: 'wrong-universe' };
    }
    if (!isVerifiedSymaForAnnouncement(authUser)) {
      return { shown: false, reason: 'not-verified-syma' };
    }

    // Resolve current timestamp (trusted HTTP server Date when available, local fallback otherwise)
    let resolvedNowMs;
    if (typeof getNowMs === 'function') {
      resolvedNowMs = Number(await getNowMs());
    } else {
      const timeInfo = await fetchAnnouncementTimeMs(fetchTimeImpl);
      resolvedNowMs = timeInfo.nowMs;
    }

    // Re-check staleness & view visibility after async wait
    if (requestId !== pendingShowRequestId) {
      return { shown: false, reason: 'superseded' };
    }
    const latestAuthUser = typeof getAuthUser === 'function' ? getAuthUser() : null;
    if (!latestAuthUser || latestAuthUser.uid !== authUser.uid || !isVerifiedSymaForAnnouncement(latestAuthUser)) {
      return { shown: false, reason: 'auth-changed' };
    }
    if (!isPinwheelViewVisible()) {
      return { shown: false, reason: 'pinwheel-not-active' };
    }

    const dismissedToken = readDismissedToken();
    const evaluation = evaluateAnnouncementEligibility({
      user: latestAuthUser,
      universeKey,
      nowMs: resolvedNowMs,
      dismissedSessionToken: dismissedToken
    });

    if (!evaluation.shouldShow) {
      return { shown: false, reason: evaluation.reason };
    }

    activeSessionToken = evaluation.sessionToken;

    const dialog = ensureDialogElement();
    if (!dialog) {
      return { shown: false, reason: 'no-dom' };
    }

    if (!dialog.open) {
      dialog.removeAttribute('data-closing');
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    }

    return { shown: true, reason: 'shown', sessionToken: activeSessionToken };
  }

  function isOpen() {
    return Boolean(dialogEl && (dialogEl.open || dialogEl.hasAttribute('open')));
  }

  function destroy() {
    pendingShowRequestId += 1;
    if (listenerAbortCtrl) {
      try { listenerAbortCtrl.abort(); } catch (_) { }
      listenerAbortCtrl = null;
    }
    if (typeof authUnsubscribe === 'function') {
      try { authUnsubscribe(); } catch (_) { }
      authUnsubscribe = null;
    }
    if (dialogEl && dialogEl.parentNode) {
      try {
        if (dialogEl.open && typeof dialogEl.close === 'function') {
          isProgrammaticNonDismissClose = true;
          dialogEl.close();
        }
        dialogEl.remove();
      } catch (_) { }
    }
    dialogEl = null;
  }

  return {
    maybeShowOnEnter,
    close,
    clearSessionDismissal,
    handleAuthStateTransition,
    isOpen,
    getState: () => ({
      isOpen: isOpen(),
      dismissedToken: readDismissedToken(),
      activeSessionToken
    }),
    destroy
  };
}
