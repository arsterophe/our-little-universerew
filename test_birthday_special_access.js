import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  AUTHOR_LELE_UID,
  RECIPIENT_SYMA_UID,
  OFFICIAL_RELEASE_EPOCH_MS,
  SPECIAL_ACCESS_EXEMPT_IDS,
  isVerifiedAuthorLele,
  isVerifiedRecipientSyma,
  resolveSpecialBirthdayRole,
  isSpecialBirthdayExemptTarget,
  evaluateSpecialBirthdayAccess,
  evaluateReleaseAccess,
  parseSpecialBirthdayRouteIntent
} from './birthday_workshop.js';
import {
  UNIVERSE_DEFINITIONS,
  checkVisitorUniverseAccess,
  saveUniverseAccessConfig,
  saveVisitorGrant,
  ACCESS_MODES,
  ACCESS_LEVELS,
  GRANT_STATUS,
  FEATURE_PERMISSIONS,
  canAccessUniverseFeature
} from './universe_rules.js';

const LELE_USER = { uid: AUTHOR_LELE_UID, email: 'lele@ourlittleuniverse.com', displayName: 'Lele' };
const SYMA_USER = { uid: RECIPIENT_SYMA_UID, email: 'abil@ourlittleuniverse.com', displayName: 'Syma' };
const NYANYA_USER = { uid: '1uwba7MrGVU3xHu57VVLvztskrg2', email: 'nyanya@ourlittleuniverse.com', displayName: 'Nyanya' };
const ROYAN_USER = { uid: 'swBN9XodDWRuHE5YbYmeoytrcAx2', email: 'royan@ourlittleuniverse.com', displayName: 'Royan' };
const SPOOFED_LELE_NAME_ONLY = { uid: NYANYA_USER.uid, email: 'nyanya@ourlittleuniverse.com', displayName: 'Lele' };
const SPOOFED_SYMA_NAME_ONLY = { uid: ROYAN_USER.uid, email: 'royan@ourlittleuniverse.com', displayName: 'Syma' };

console.log('=== TEST SUITE: SPECIAL ACCESS EXCEPTION — SYMA BIRTHDAY SURPRISE ===');

// 1. Strict UID + Canonical Identity Verification (never trust displayName/UI alone)
assert.equal(resolveSpecialBirthdayRole(LELE_USER), 'author');
assert.equal(resolveSpecialBirthdayRole(SYMA_USER), 'recipient');
assert.equal(resolveSpecialBirthdayRole(NYANYA_USER), 'denied');
assert.equal(resolveSpecialBirthdayRole(ROYAN_USER), 'denied');
assert.equal(resolveSpecialBirthdayRole(SPOOFED_LELE_NAME_ONLY), 'denied', 'Spoofed Lele displayName with non-Lele UID must be denied');
assert.equal(resolveSpecialBirthdayRole(SPOOFED_SYMA_NAME_ONLY), 'denied', 'Spoofed Syma displayName with non-Syma UID must be denied');
assert.equal(resolveSpecialBirthdayRole(null), 'denied');
assert.equal(isVerifiedAuthorLele(SPOOFED_LELE_NAME_ONLY), false);
assert.equal(isVerifiedRecipientSyma(SPOOFED_SYMA_NAME_ONLY), false);
console.log('✓ 1. Strict UID + canonical character role verification passed');

// 2. Author Lele direct access even when PINWHEEL is locked as private_lock
await saveUniverseAccessConfig('pinwheel', { defaultMode: ACCESS_MODES.PRIVATE_LOCK }, SYMA_USER);
const pinwheelGateForLele = await checkVisitorUniverseAccess('pinwheel', LELE_USER);
assert.equal(pinwheelGateForLele.allowed, false, 'PINWHEEL universe itself stays locked for Lele without grant');
assert.equal(pinwheelGateForLele.reason, 'private_lock');

const leleSpecial = await evaluateSpecialBirthdayAccess({ user: LELE_USER });
assert.equal(leleSpecial.allowed, true);
assert.equal(leleSpecial.role, 'author');
assert.equal(leleSpecial.bypassUniverseRules, true);
assert.equal(leleSpecial.grantsPinwheelAccess, false);
assert.equal(leleSpecial.canOpenWorkshop, true);
assert.equal(leleSpecial.canEditDraft, true);
assert.equal(leleSpecial.canPreviewAllScenes, true);
assert.equal(leleSpecial.requiresSymaApproval, false);
console.log('✓ 2. Author Lele special exception works directly even while PINWHEEL is private_lock');

// 3. Recipient Syma before & after release (trusted server clock, never expires, zero Access Request)
const symaBefore = await evaluateSpecialBirthdayAccess({
  user: SYMA_USER,
  authorOverrideNowMs: OFFICIAL_RELEASE_EPOCH_MS - 1000
});
assert.equal(symaBefore.allowed, true);
assert.equal(symaBefore.role, 'recipient');
assert.equal(symaBefore.canOpenWorkshop, false, 'Syma must never access Lele Author Workshop');
assert.equal(symaBefore.canViewGiftContent, false, 'Gift stays locked before 20 Jan 2027 00:00 WIB');
assert.equal(symaBefore.showPreparationOnly, true);
assert.equal(symaBefore.requiresAccessRequest, false);
assert.equal(symaBefore.requiresOwnerApproval, false);

const symaAtRelease = await evaluateSpecialBirthdayAccess({
  user: SYMA_USER,
  authorOverrideNowMs: OFFICIAL_RELEASE_EPOCH_MS
});
assert.equal(symaAtRelease.canViewGiftContent, true, 'Gift unlocks at 20 Jan 2027 00:00 WIB');
assert.equal(symaAtRelease.neverExpires, true);

const symaMuchLater = await evaluateSpecialBirthdayAccess({
  user: SYMA_USER,
  authorOverrideNowMs: OFFICIAL_RELEASE_EPOCH_MS + (365 * 24 * 60 * 60 * 1000)
});
assert.equal(symaMuchLater.canViewGiftContent, true, 'Gift never expires after release');
console.log('✓ 3. Recipient Syma before/after release & non-expiring rules passed');

// 4. Fail-closed without trusted server time for Recipient (device clock alone never unlocks)
const failClosedSyma = evaluateReleaseAccess({
  serverNowMs: null,
  serverTimeVerified: false,
  firestoreUnlockedByRule: false,
  isAuthorPreview: false
});
assert.equal(failClosedSyma.isUnlocked, false);
assert.equal(failClosedSyma.reason, 'awaiting-trusted-server-time');

// 5. Third-party visitors denied even after release date
const nyanyaAfterRelease = await evaluateSpecialBirthdayAccess({
  user: NYANYA_USER,
  authorOverrideNowMs: OFFICIAL_RELEASE_EPOCH_MS + 60000
});
assert.equal(nyanyaAfterRelease.allowed, false);
assert.equal(nyanyaAfterRelease.canOpenWorkshop, false);
assert.equal(nyanyaAfterRelease.canViewGiftContent, false);
assert.equal(nyanyaAfterRelease.bypassUniverseRules, false);
console.log('✓ 4 & 5. Trusted time fail-closed & 3rd-party denial verified');

// 6. Strict scope isolation: normal PINWHEEL features NEVER exempted
const regularPinwheelFeatures = ['stories', 'behind', 'gazebo', 'observatory', 'mailbox', 'moments', 'studio', 'cat_garden', 'fishing_pond', 'residence', 'photobooth', 'orbit', 'games', 'songs_we_share', 'our_memory_drive'];
for (const fk of regularPinwheelFeatures) {
  assert.equal(isSpecialBirthdayExemptTarget(fk), false, `Regular PINWHEEL feature ${fk} must NOT be exempt`);
  assert.ok(UNIVERSE_DEFINITIONS.pinwheel.features.some(f => f.key === fk), `PINWHEEL definition preserves ${fk}`);
}
for (const ex of SPECIAL_ACCESS_EXEMPT_IDS) {
  assert.equal(isSpecialBirthdayExemptTarget(ex), true);
}

// Even if Syma gives Lele Limited Access denying Story/Behind/Gazebo/Teleskop/Mailbox/Moments-Gallery
await saveVisitorGrant('pinwheel', AUTHOR_LELE_UID, {
  status: GRANT_STATUS.APPROVED,
  accessLevel: ACCESS_LEVELS.LIMITED_ACCESS,
  featurePermissions: {
    stories: FEATURE_PERMISSIONS.DENIED,
    behind: FEATURE_PERMISSIONS.DENIED,
    gazebo: FEATURE_PERMISSIONS.DENIED,
    observatory: FEATURE_PERMISSIONS.DENIED,
    mailbox: FEATURE_PERMISSIONS.DENIED,
    moments: FEATURE_PERMISSIONS.DENIED,
    cat_garden: FEATURE_PERMISSIONS.ALLOWED
  }
}, SYMA_USER);
const lelePinwheelEval = await checkVisitorUniverseAccess('pinwheel', LELE_USER);
assert.equal(lelePinwheelEval.allowed, true);
for (const deniedFk of ['stories', 'behind', 'gazebo', 'observatory', 'mailbox', 'moments']) {
  assert.equal(canAccessUniverseFeature(lelePinwheelEval, deniedFk), false, `PINWHEEL ${deniedFk} stays blocked when denied by Syma`);
}
assert.equal(canAccessUniverseFeature(lelePinwheelEval, 'cat_garden'), true);
console.log('✓ 6. Scope isolation verified: Story/Behind/Gazebo/Telescope/Mailbox/Art Gallery still obey My Universe, My Rules');

// 7. Manual URL tamper parsing & Firestore Rules coverage inspection
assert.equal(parseSpecialBirthdayRouteIntent({ hash: '#syma-birthday-surprise', search: '' }).matched, true);
assert.equal(parseSpecialBirthdayRouteIntent({ hash: '#author-workshop', search: '' }).requestedMode, 'workshop');
assert.equal(parseSpecialBirthdayRouteIntent({ hash: '', search: '?surprise=syma' }).matched, true);
assert.equal(parseSpecialBirthdayRouteIntent({ hash: '#universes', search: '' }).matched, false);

const rules = fs.readFileSync('./firestore.rules', 'utf8');
assert.ok(rules.includes('match /author_workshops/{workshopId}'), 'author_workshops rule present');
assert.ok(rules.includes('match /birthday_gifts/{giftId}'), 'birthday_gifts rule present');
assert.ok(rules.includes('timestamp.date(2027, 1, 19) + duration.time(17, 0, 0, 0)'), 'Exact 20 Jan 2027 00:00 WIB rule present');
assert.ok(!rules.includes('allow read, write: if true'), 'No catch-all bypass in firestore.rules');
console.log('✓ 7. Route parser & strict Firestore Rules assertions passed');
console.log('ALL SPECIAL BIRTHDAY ACCESS EXCEPTION UNIT TESTS PASSED (100%)!');
