import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  PINWHEEL_ANNOUNCEMENT_UNIVERSE,
  PINWHEEL_ANNOUNCEMENT_RECIPIENT_UID,
  PINWHEEL_ANNOUNCEMENT_AUTHOR_UID,
  PINWHEEL_ANNOUNCEMENT_ASSET_PATH,
  PINWHEEL_ANNOUNCEMENT_SESSION_KEY,
  ANNOUNCEMENT_START_ISO_WIB,
  ANNOUNCEMENT_END_EXCLUSIVE_ISO_WIB,
  ANNOUNCEMENT_START_EPOCH_MS,
  ANNOUNCEMENT_END_EXCLUSIVE_EPOCH_MS,
  PINWHEEL_ANNOUNCEMENT_COPY,
  isVerifiedSymaForAnnouncement,
  isWithinAnnouncementWindow,
  computeOpaqueSessionToken,
  evaluateAnnouncementEligibility,
  buildPinwheelAnnouncementMarkup,
  initPinwheelAnnouncementController
} from './pinwheel_announcement.js';
import {
  evaluateSpecialBirthdayAccess,
  OFFICIAL_RELEASE_EPOCH_MS
} from './birthday_workshop.js';

const SYMA_LOGIN_1 = {
  uid: PINWHEEL_ANNOUNCEMENT_RECIPIENT_UID,
  email: 'abil@ourlittleuniverse.com',
  displayName: 'Syma',
  metadata: { lastSignInTime: 'Sat, 19 Dec 2026 10:15:00 GMT' }
};
const SYMA_LOGIN_2 = {
  uid: PINWHEEL_ANNOUNCEMENT_RECIPIENT_UID,
  email: 'abil@ourlittleuniverse.com',
  displayName: 'Syma',
  metadata: { lastSignInTime: 'Sat, 19 Dec 2026 11:45:00 GMT' }
};
const LELE_USER = {
  uid: PINWHEEL_ANNOUNCEMENT_AUTHOR_UID,
  email: 'lele@ourlittleuniverse.com',
  displayName: 'Lele',
  metadata: { lastSignInTime: 'Sat, 19 Dec 2026 10:15:00 GMT' }
};
const NYANYA_USER = {
  uid: '1uwba7MrGVU3xHu57VVLvztskrg2',
  email: 'nyanya@ourlittleuniverse.com',
  displayName: 'Nyanya',
  metadata: { lastSignInTime: 'Sat, 19 Dec 2026 10:15:00 GMT' }
};
const ROYAN_USER = {
  uid: 'swBN9XodDWRuHE5YbYmeoytrcAx2',
  email: 'royan@ourlittleuniverse.com',
  displayName: 'Royan',
  metadata: { lastSignInTime: 'Sat, 19 Dec 2026 10:15:00 GMT' }
};
const SPOOFED_SYMA_NAME_ONLY = {
  uid: NYANYA_USER.uid,
  email: 'abil@ourlittleuniverse.com',
  displayName: 'Syma',
  metadata: { lastSignInTime: 'Sat, 19 Dec 2026 10:15:00 GMT' }
};
const UNVERIFIED_NAME_ONLY_NO_UID = {
  displayName: 'Syma',
  email: 'abil@ourlittleuniverse.com'
};

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => { map.clear(); },
    entries: () => [...map.entries()]
  };
}

function createMockDialogEnvironment() {
  let openState = false;
  const attrs = new Map();
  const listeners = new Map();
  const dialog = {
    id: 'pinwheel-secret-announcement-dialog',
    tagName: 'DIALOG',
    className: '',
    innerHTML: '',
    returnValue: '',
    parentNode: { mock: true },
    get open() { return openState; },
    setAttribute(k, v) { attrs.set(k, String(v)); if (k === 'open') openState = true; },
    removeAttribute(k) { attrs.delete(k); if (k === 'open') openState = false; },
    hasAttribute(k) { return attrs.has(k) || (k === 'open' && openState); },
    getAttribute(k) { return attrs.get(k) ?? null; },
    showModal() { openState = true; },
    close(val = '') {
      if (!openState) return;
      openState = false;
      this.returnValue = val;
      const closeHandlers = listeners.get('close') || [];
      closeHandlers.forEach((fn) => fn({ target: dialog }));
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    querySelector(sel) {
      if (sel === '#btn-pinwheel-announce-close-x') return closeXBtn;
      if (sel === '#btn-pinwheel-announce-close-btn') return closeBottomBtn;
      return null;
    },
    remove() {
      this.parentNode = null;
      mountedDialog = null;
      listeners.clear();
      closeXBtn.listeners.length = 0;
      closeBottomBtn.listeners.length = 0;
    }
  };

  const closeXBtn = {
    listeners: [],
    addEventListener(t, fn) { if (t === 'click') this.listeners.push(fn); },
    click() { this.listeners.forEach((fn) => fn({ stopPropagation() {} })); }
  };
  const closeBottomBtn = {
    listeners: [],
    addEventListener(t, fn) { if (t === 'click') this.listeners.push(fn); },
    click() { this.listeners.forEach((fn) => fn({ stopPropagation() {} })); }
  };

  let mountedDialog = null;
  let pinwheelActive = true;
  let loginActive = false;

  const pinwheelView = {
    classList: { contains: (cls) => cls === 'active' && pinwheelActive },
    appendChild(el) { mountedDialog = el; return el; }
  };
  const loginView = {
    classList: { contains: (cls) => cls === 'active' && loginActive }
  };

  const prevDoc = globalThis.document;
  globalThis.document = {
    body: { appendChild(el) { mountedDialog = el; return el; } },
    contains: (el) => el === mountedDialog,
    getElementById(id) {
      if (id === 'view-pinwheel-world') return pinwheelView;
      if (id === 'view-login') return loginView;
      if (id === 'pinwheel-secret-announcement-dialog') return mountedDialog;
      return null;
    },
    querySelector(sel) {
      if (sel === '#view-pinwheel-world') return pinwheelView;
      return null;
    },
    createElement(tag) {
      if (tag === 'dialog') return dialog;
      return { style: {}, remove() {} };
    }
  };

  return {
    dialog,
    closeXBtn,
    closeBottomBtn,
    setPinwheelActive: (v) => { pinwheelActive = v; },
    setLoginActive: (v) => { loginActive = v; },
    restore: () => { globalThis.document = prevDoc; }
  };
}

console.log('=== TEST SUITE: PINWHEEL SECRET IN-GAME ANNOUNCEMENT (SYMA) ===');

// 1. Asset & Copy Integrity + Zero-Spoiler Guard
assert.ok(fs.existsSync('./public/assets/pinwheel_announcement_alle.jpg'), 'Alle illustration exists in public/assets/');
const assetBuf = fs.readFileSync('./public/assets/pinwheel_announcement_alle.jpg');
assert.ok(assetBuf.length > 50000, 'Alle illustration is full-quality image (>50KB)');
assert.equal(assetBuf[0], 0xff);
assert.equal(assetBuf[1], 0xd8, 'Alle illustration is a valid JPEG');

const markup = buildPinwheelAnnouncementMarkup();
assert.ok(markup.includes(PINWHEEL_ANNOUNCEMENT_ASSET_PATH), 'Markup references PINWHEEL asset path');
assert.ok(markup.includes('A Little Announcement'), 'Title matches specification verbatim');
assert.ok(markup.includes('A Message from The Author'), 'Subtitle matches specification verbatim');
assert.ok(markup.includes('The Author sedang menyiapkan sesuatu untukmu.'), 'Paragraph 1 matches verbatim');
assert.ok(markup.includes('Jika kamu penasaran, silakan kunjungi Gazebo untuk melihat sesuatu yang telah disiapkan.'), 'Paragraph 2 matches verbatim');
assert.ok(markup.includes('A little message is waiting for you.'), 'Closing line matches verbatim');

const lowerMarkup = markup.toLowerCase();
for (const forbidden of ['hadiah', 'birthday', 'ulang tahun', 'scene', 'kado', '20 januari']) {
  assert.ok(!lowerMarkup.includes(forbidden), `Markup must NOT contain spoiler term: "${forbidden}"`);
}
console.log('✓ 1. Asset integrity, exact copy, and zero-spoiler guard passed');

// 2. Active Window WIB Boundary Precision (19 Dec 2026 00:00 WIB -> 31 Jan 2027 23:59:59.999 WIB)
assert.equal(ANNOUNCEMENT_START_ISO_WIB, '2026-12-19T00:00:00+07:00');
assert.equal(ANNOUNCEMENT_END_EXCLUSIVE_ISO_WIB, '2027-02-01T00:00:00+07:00');
assert.equal(isWithinAnnouncementWindow(ANNOUNCEMENT_START_EPOCH_MS - 1), false, '1ms before 19 Dec 2026 00:00 WIB is inactive');
assert.equal(isWithinAnnouncementWindow(ANNOUNCEMENT_START_EPOCH_MS), true, 'Exact 19 Dec 2026 00:00 WIB is active');
assert.equal(isWithinAnnouncementWindow(Date.parse('2026-12-19T17:15:00+07:00')), true, 'Mid-December 2026 is active');
assert.equal(isWithinAnnouncementWindow(Date.parse('2027-01-20T00:00:00+07:00')), true, '20 Jan 2027 is active');
assert.equal(isWithinAnnouncementWindow(ANNOUNCEMENT_END_EXCLUSIVE_EPOCH_MS - 1), true, '31 Jan 2027 23:59:59.999 WIB is active');
assert.equal(isWithinAnnouncementWindow(ANNOUNCEMENT_END_EXCLUSIVE_EPOCH_MS), false, '1 Feb 2027 00:00:00 WIB stops automatically');
assert.equal(isWithinAnnouncementWindow(Date.parse('2027-02-05T12:00:00+07:00')), false, 'After 1 Feb 2027 stays inactive');
console.log('✓ 2. WIB active period boundaries verified');

// 3. Strict UID Identity Verification (never displayName alone)
assert.equal(isVerifiedSymaForAnnouncement(SYMA_LOGIN_1), true);
assert.equal(isVerifiedSymaForAnnouncement(LELE_USER), false);
assert.equal(isVerifiedSymaForAnnouncement(NYANYA_USER), false);
assert.equal(isVerifiedSymaForAnnouncement(ROYAN_USER), false);
assert.equal(isVerifiedSymaForAnnouncement(SPOOFED_SYMA_NAME_ONLY), false, 'Spoofed displayName/email with wrong UID rejected');
assert.equal(isVerifiedSymaForAnnouncement(UNVERIFIED_NAME_ONLY_NO_UID), false, 'User without UID rejected');
assert.equal(isVerifiedSymaForAnnouncement(null), false);

// Wrong universe rejected even for verified Syma
assert.equal(
  evaluateAnnouncementEligibility({
    user: SYMA_LOGIN_1,
    universeKey: 'shadow',
    nowMs: Date.parse('2026-12-25T10:00:00+07:00')
  }).shouldShow,
  false
);
console.log('✓ 3. Strict UID identity & universe scoping verified');

// 4. End-to-end Controller Session Lifecycle Tests (Conditions 1–9)
const env = createMockDialogEnvironment();
try {
  const sessionStore = createMemoryStorage();
  let currentAuthUser = null;
  let authListener = null;
  let simulatedNowMs = Date.parse('2026-12-19T17:15:00+07:00');
  let localStorageTouched = false;

  const prevLocalStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem() { localStorageTouched = true; return null; },
    setItem() { localStorageTouched = true; },
    removeItem() { localStorageTouched = true; }
  };

  try {
    const createCtrl = () => initPinwheelAnnouncementController({
      getAuthUser: () => currentAuthUser,
      storage: sessionStore,
      getNowMs: () => simulatedNowMs,
      authInstance: { mock: true },
      onAuthStateChangedImpl: (_a, cb) => {
        authListener = cb;
        return () => { authListener = null; };
      }
    });

    // Condition 1: Syma not logged in yet -> does NOT show
    let ctrl = createCtrl();
    env.setLoginActive(true);
    let res = await ctrl.maybeShowOnEnter(null);
    assert.equal(res.shown, false);
    assert.equal(res.reason, 'not-authenticated');
    assert.equal(ctrl.isOpen(), false);

    // Condition 1b: Syma completes login during active period & enters PINWHEEL -> SHOWS
    env.setLoginActive(false);
    env.setPinwheelActive(true);
    currentAuthUser = SYMA_LOGIN_1;
    authListener?.(currentAuthUser);
    res = await ctrl.maybeShowOnEnter(currentAuthUser);
    assert.equal(res.shown, true, 'Syma login during active period shows announcement');
    assert.equal(ctrl.isOpen(), true);

    // Condition 2: Syma clicks close (X) -> closes cleanly without locking or redirecting
    env.closeXBtn.click();
    assert.equal(ctrl.isOpen(), false, 'Clicking X closes announcement');

    // Verify stored token in sessionStorage contains zero PII and localStorage was never touched
    const storedVal = sessionStore.getItem(PINWHEEL_ANNOUNCEMENT_SESSION_KEY);
    assert.ok(storedVal && storedVal.startsWith('pw_s_'), 'Opaque session token written to sessionStorage');
    assert.ok(!storedVal.includes(PINWHEEL_ANNOUNCEMENT_RECIPIENT_UID), 'No UID stored in sessionStorage');
    assert.ok(!storedVal.toLowerCase().includes('syma'), 'No name stored in sessionStorage');
    assert.ok(!storedVal.toLowerCase().includes('abil'), 'No email/alias stored in sessionStorage');
    assert.equal(localStorageTouched, false, 'Announcement component never reads/writes localStorage');

    // Condition 3: Syma refreshes page within the SAME login session -> does NOT reappear
    ctrl.destroy();
    ctrl = createCtrl();
    authListener?.(SYMA_LOGIN_1);
    res = await ctrl.maybeShowOnEnter(SYMA_LOGIN_1);
    assert.equal(res.shown, false, 'Refresh in same login session does NOT reshow announcement');
    assert.equal(res.reason, 'dismissed-for-current-session');
    assert.equal(ctrl.isOpen(), false);

    // Condition 4: Syma logs out, then logs in again -> SHOWS AGAIN
    currentAuthUser = null;
    authListener?.(null);
    assert.equal(sessionStore.getItem(PINWHEEL_ANNOUNCEMENT_SESSION_KEY), null, 'Logout clears sessionStorage token');

    currentAuthUser = SYMA_LOGIN_2;
    authListener?.(SYMA_LOGIN_2);
    res = await ctrl.maybeShowOnEnter(SYMA_LOGIN_2);
    assert.equal(res.shown, true, 'Re-login after logout shows announcement again');
    assert.equal(ctrl.isOpen(), true);

    // Close via bottom "Tutup" button
    env.closeBottomBtn.click();
    assert.equal(ctrl.isOpen(), false, 'Clicking Tutup closes announcement');

    // Even if logout listener was missed (e.g. different tab), new lastSignInTime still shows!
    const SYMA_LOGIN_3 = {
      ...SYMA_LOGIN_2,
      metadata: { lastSignInTime: 'Sun, 20 Dec 2026 08:00:00 GMT' }
    };
    currentAuthUser = SYMA_LOGIN_3;
    res = await ctrl.maybeShowOnEnter(SYMA_LOGIN_3);
    assert.equal(res.shown, true, 'Fresh login timestamp shows announcement even if old token remained');
    env.closeBottomBtn.click();

    // Condition 5: Lele logs in -> does NOT appear (even if visiting PINWHEEL)
    currentAuthUser = LELE_USER;
    authListener?.(LELE_USER);
    res = await ctrl.maybeShowOnEnter(LELE_USER);
    assert.equal(res.shown, false, 'Lele never sees Syma announcement');
    assert.equal(res.reason, 'not-verified-syma');
    assert.equal(ctrl.isOpen(), false);

    // Condition 6: Other users log in -> does NOT appear
    for (const otherUser of [NYANYA_USER, ROYAN_USER, SPOOFED_SYMA_NAME_ONLY]) {
      currentAuthUser = otherUser;
      authListener?.(otherUser);
      res = await ctrl.maybeShowOnEnter(otherUser);
      assert.equal(res.shown, false, `Non-Syma user (${otherUser.displayName}) must not see announcement`);
      assert.equal(ctrl.isOpen(), false);
    }

    // Condition 7: Syma logs in on/after 1 Feb 2027 00:00 WIB -> does NOT appear
    simulatedNowMs = Date.parse('2027-02-01T00:00:00+07:00');
    currentAuthUser = SYMA_LOGIN_1;
    authListener?.(SYMA_LOGIN_1);
    res = await ctrl.maybeShowOnEnter(SYMA_LOGIN_1);
    assert.equal(res.shown, false, 'On 1 Feb 2027 00:00 WIB announcement stops');
    assert.equal(res.reason, 'after-active-period');
    assert.equal(ctrl.isOpen(), false);

    // Condition 8: Closing announcement does NOT alter Birthday Surprise status/release rules
    const beforeReleaseAccess = await evaluateSpecialBirthdayAccess({
      user: SYMA_LOGIN_1,
      authorOverrideNowMs: OFFICIAL_RELEASE_EPOCH_MS - 1000
    });
    assert.equal(beforeReleaseAccess.canViewGiftContent, false);
    assert.equal(beforeReleaseAccess.showPreparationOnly, true);

    const afterReleaseAccess = await evaluateSpecialBirthdayAccess({
      user: SYMA_LOGIN_1,
      authorOverrideNowMs: OFFICIAL_RELEASE_EPOCH_MS
    });
    assert.equal(afterReleaseAccess.canViewGiftContent, true);
    assert.equal(afterReleaseAccess.neverExpires, true);

    ctrl.destroy();
  } finally {
    globalThis.localStorage = prevLocalStorage;
  }
} finally {
  env.restore();
}

// 5. Integration & Isolation Verification in source files
const pinwheelViewSrc = fs.readFileSync('./pinwheel_view.js', 'utf8');
assert.ok(pinwheelViewSrc.includes("from './pinwheel_announcement.js'"), 'pinwheel_view.js imports standalone announcement module');
assert.ok(pinwheelViewSrc.includes('pinwheelAnnouncementCtrl?.maybeShowOnEnter'), 'pinwheel_view.js triggers announcement on PINWHEEL entry');
const indexHtml = fs.readFileSync('./index.html', 'utf8');
assert.ok(indexHtml.includes('href="/pinwheel_announcement.css"'), 'index.html loads pinwheel_announcement.css');

const cssSrc = fs.readFileSync('./pinwheel_announcement.css', 'utf8');
assert.ok(cssSrc.includes('@starting-style'), 'Uses modern @starting-style entry transition');
assert.ok(cssSrc.includes('transition-behavior: allow-discrete'), 'Uses allow-discrete outside transition shorthand');
assert.ok(cssSrc.includes('overscroll-behavior: contain'), 'Contains scroll inside modal dialog & backdrop');
assert.ok(cssSrc.includes('aspect-ratio: 1672 / 941'), 'Preserves original 1672x941 Alle illustration aspect ratio');

console.log('✓ 4. All session lifecycle, logout/re-login, privacy, and expiration tests passed');
console.log('✓ 5. Component isolation, birthday gift preservation, and CSS checks passed');
console.log('ALL PINWHEEL SECRET ANNOUNCEMENT TESTS PASSED (100%)!');
