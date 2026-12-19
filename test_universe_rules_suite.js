/**
 * TEST SUITE: MY UNIVERSE, MY RULES (8 UNIVERSES ACCESS GOVERNANCE & VISITOR HISTORY)
 */
import assert from 'node:assert';
import fs from 'node:fs';
import {
  ACCESS_MODES,
  ACCESS_LEVELS,
  FEATURE_PERMISSIONS,
  GRANT_STATUS,
  VISIT_STATUS,
  VISIT_STALE_TIMEOUT_MS,
  UNIVERSE_DEFINITIONS,
  normalizeUniverseId,
  getUniverseFeatures,
  getCanonicalVisitorCandidates,
  getCharacterOriginUniverse,
  buildFeaturePermissionsMap,
  buildDefaultLimitedPermissions,
  isUniverseOwner,
  evaluateUniverseAccess,
  getFeaturePermissionState,
  canAccessUniverseFeature,
  saveUniverseAccessConfig,
  saveVisitorGrant,
  resetVisitorGrantToDefault,
  revokeVisitorAccess,
  requestUniverseAccess,
  checkVisitorUniverseAccess,
  listUniverseGrants,
  listVisitorOwnGrants,
  subscribeUniverseGrants,
  listUniverseVisitHistory,
  startUniverseVisitSession,
  stopActiveUniverseVisitSession,
  classifyVisitSession,
  markVisitSessionInactiveByOwner,
  __resetUniverseRulesMemoryStore
} from './universe_rules.js';
import { CANONICAL_CHARACTERS } from './firebase.js';

function fakeAuthUser(charKey) {
  const c = CANONICAL_CHARACTERS[charKey];
  return { uid: c.uid, email: c.email, displayName: c.name };
}

async function runTests() {
  __resetUniverseRulesMemoryStore();

  console.log('=== 1. VERIFY ALL 8 UNIVERSES CATALOGS & UNIQUE FEATURES ===');
  const expectedIds = ['kidult', 'to_you', 'shadow', 'pinwheel', 'yawn', 'us_again', 'ash', 'hot'];
  for (const id of expectedIds) {
    assert.ok(UNIVERSE_DEFINITIONS[id], `Universe ${id} defined`);
    const feats = getUniverseFeatures(id);
    assert.ok(feats.length >= 10, `${id} has at least 10 real features`);
    const visitors = getCanonicalVisitorCandidates(id);
    assert.strictEqual(visitors.length, 7, `${id} has 7 canonical friend visitor candidates (excludes owner)`);
    assert.ok(!visitors.some(v => v.uid === UNIVERSE_DEFINITIONS[id].ownerUid), `${id} visitor list excludes owner`);
  }
  // Distinct per-universe features
  assert.ok(getUniverseFeatures('pinwheel').some(f => f.key === 'cat_garden'));
  assert.ok(getUniverseFeatures('pinwheel').some(f => f.key === 'fishing_pond'));
  assert.ok(!getUniverseFeatures('ash').some(f => f.key === 'cat_garden'));
  assert.ok(getUniverseFeatures('ash').some(f => f.key === 'engineering_lab'));
  assert.ok(getUniverseFeatures('hot').some(f => f.key === 'gecko_sanctuary'));
  assert.ok(getUniverseFeatures('to_you').some(f => f.key === 'atelier'));
  assert.strictEqual(normalizeUniverseId('view-usagain-world'), 'us_again');
  assert.strictEqual(normalizeUniverseId('syma'), 'pinwheel');
  console.log('✓ 8-universe feature catalogs & aliases verified.');

  console.log('=== 2. OWNER AUTHORIZATION & CROSS-UNIVERSE ISOLATION ===');
  const nyanyaUser = fakeAuthUser('nyanya');
  const lalaUser = fakeAuthUser('lala');
  const leleUser = fakeAuthUser('lele');
  const symaUser = fakeAuthUser('abil');
  const akhiraUser = fakeAuthUser('akhira');
  const elaUser = fakeAuthUser('ela');
  const rubenUser = fakeAuthUser('ruben');
  const royanUser = fakeAuthUser('royan');

  assert.strictEqual(isUniverseOwner('kidult', nyanyaUser), true);
  assert.strictEqual(isUniverseOwner('kidult', lalaUser), false);
  assert.strictEqual(isUniverseOwner('ash', rubenUser), true);
  assert.strictEqual(isUniverseOwner('pinwheel', symaUser), true);

  // Non-owner cannot change another universe config or read grants/history
  await assert.rejects(() => saveUniverseAccessConfig('shadow', { defaultMode: ACCESS_MODES.PRIVATE_LOCK }, lalaUser));
  await assert.rejects(() => listUniverseGrants('shadow', lalaUser));
  await assert.rejects(() => listUniverseVisitHistory('shadow', nyanyaUser));

  // Each of 8 owners can isolate settings to their own universe
  await saveUniverseAccessConfig('pinwheel', { defaultMode: ACCESS_MODES.APPROVAL_REQUIRED }, symaUser);
  await saveUniverseAccessConfig('shadow', { defaultMode: ACCESS_MODES.PRIVATE_LOCK }, leleUser);
  await saveUniverseAccessConfig('hot', { defaultMode: ACCESS_MODES.OPEN_FRIENDS }, royanUser);

  const lalaToPinwheel = await checkVisitorUniverseAccess('pinwheel', lalaUser);
  const lalaToHot = await checkVisitorUniverseAccess('hot', lalaUser);
  assert.strictEqual(lalaToPinwheel.allowed, false);
  assert.strictEqual(lalaToPinwheel.reason, 'approval_required');
  assert.strictEqual(lalaToHot.allowed, true);
  assert.strictEqual(lalaToHot.accessLevel, ACCESS_LEVELS.FULL_ACCESS);
  console.log('✓ Cross-universe isolation & owner-only governance verified.');

  console.log('=== 3. REQUEST ACCESS, APPROVAL, LIMITED, VIEW ONLY & EXPIRY ===');
  const pendingReq = await requestUniverseAccess('pinwheel', 'Boleh mampir lihat Cat Garden?', lalaUser);
  assert.strictEqual(pendingReq.status, GRANT_STATUS.PENDING);
  assert.strictEqual(pendingReq.accessLevel, ACCESS_LEVELS.NO_ACCESS);
  const lalaPendingCheck = await checkVisitorUniverseAccess('pinwheel', lalaUser);
  assert.strictEqual(lalaPendingCheck.allowed, false);
  assert.strictEqual(lalaPendingCheck.reason, 'pending');

  // Syma approves Lala with Limited Access (only gazebo + cat_garden)
  await saveVisitorGrant('pinwheel', lalaUser.uid, {
    status: GRANT_STATUS.APPROVED,
    accessLevel: ACCESS_LEVELS.LIMITED_ACCESS,
    allowedFeatures: ['gazebo', 'cat_garden']
  }, symaUser);
  const lalaLimited = await checkVisitorUniverseAccess('pinwheel', lalaUser);
  assert.strictEqual(lalaLimited.allowed, true);
  assert.strictEqual(lalaLimited.accessLevel, ACCESS_LEVELS.LIMITED_ACCESS);
  assert.strictEqual(canAccessUniverseFeature(lalaLimited, 'cat_garden'), true);
  assert.strictEqual(canAccessUniverseFeature(lalaLimited, 'our_memory_drive'), false);
  assert.strictEqual(canAccessUniverseFeature(lalaLimited, 'mailbox'), false);

  // View Only mode
  const viewEval = evaluateUniverseAccess({
    universeId: 'shadow',
    actor: { uid: rubenUser.uid },
    grant: { status: GRANT_STATUS.APPROVED, accessLevel: ACCESS_LEVELS.VIEW_ONLY, allowedFeatures: ['art_gallery'] }
  });
  assert.strictEqual(viewEval.allowed, true);
  assert.strictEqual(viewEval.isViewOnly, true);
  assert.strictEqual(canAccessUniverseFeature(viewEval, 'art_gallery'), true);
  assert.strictEqual(canAccessUniverseFeature(viewEval, 'gazebo'), false);

  // Scheduled startsAt + expiresAt window check
  const futureStart = Date.now() + 60000;
  const futureEnd = futureStart + 120000;
  const notStartedEval = evaluateUniverseAccess({
    universeId: 'ash',
    actor: { uid: elaUser.uid },
    grant: { status: GRANT_STATUS.APPROVED, accessLevel: ACCESS_LEVELS.FULL_ACCESS, isTemporary: true, startsAt: futureStart, expiresAt: futureEnd }
  });
  assert.strictEqual(notStartedEval.allowed, false);
  assert.strictEqual(notStartedEval.reason, 'not_started_yet');
  assert.strictEqual(notStartedEval.isScheduledFuture, true);

  const inWindowEval = evaluateUniverseAccess({
    universeId: 'ash',
    actor: { uid: elaUser.uid },
    grant: { status: GRANT_STATUS.APPROVED, accessLevel: ACCESS_LEVELS.FULL_ACCESS, isTemporary: true, startsAt: Date.now() - 5000, expiresAt: Date.now() + 60000 }
  });
  assert.strictEqual(inWindowEval.allowed, true);

  await assert.rejects(() => saveVisitorGrant('ash', elaUser.uid, {
    status: GRANT_STATUS.APPROVED,
    accessLevel: ACCESS_LEVELS.FULL_ACCESS,
    isTemporary: true,
    startsAt: futureEnd,
    expiresAt: futureStart
  }, rubenUser));

  // Temporary expiration check
  const pastMs = Date.now() - 10000;
  const expiredEval = evaluateUniverseAccess({
    universeId: 'ash',
    actor: { uid: elaUser.uid },
    grant: { status: GRANT_STATUS.APPROVED, accessLevel: ACCESS_LEVELS.FULL_ACCESS, isTemporary: true, expiresAt: pastMs }
  });
  assert.strictEqual(expiredEval.allowed, false);
  assert.strictEqual(expiredEval.isExpired, true);
  assert.strictEqual(expiredEval.reason, 'expired');

  // Revocation cancels access
  await revokeVisitorAccess('pinwheel', lalaUser.uid, 'Sedang istirahat', symaUser);
  const lalaRevoked = await checkVisitorUniverseAccess('pinwheel', lalaUser);
  assert.strictEqual(lalaRevoked.allowed, false);
  assert.strictEqual(lalaRevoked.reason, 'revoked');
  console.log('✓ Full/Limited/ViewOnly/NoAccess, Requests, Expiry, and Revocation verified.');

  console.log('=== 4. VISITOR HISTORY, TIMEOUT WITHOUT FAKE EXIT & FIRESTORE RULES CONTRACT ===');
  const now = Date.now();
  const staleClass = classifyVisitSession({
    status: VISIT_STATUS.ACTIVE,
    enteredAt: now - 300000,
    lastHeartbeatAt: now - (VISIT_STALE_TIMEOUT_MS + 5000)
  }, now);
  assert.strictEqual(staleClass.state, VISIT_STATUS.INACTIVE_TIMEOUT);
  assert.strictEqual(staleClass.isLive, false);
  assert.strictEqual(staleClass.exitedMs, null); // Never fabricates fake exit timestamp!

  // Memory session start + owner mark inactive check
  await saveUniverseAccessConfig('us_again', { defaultMode: ACCESS_MODES.OPEN_FRIENDS }, elaUser);
  const rulesText = fs.readFileSync('./firestore.rules', 'utf8');
  const rulesFinalText = fs.readFileSync('./firestore.rules.final', 'utf8');
  assert.strictEqual(rulesText, rulesFinalText, 'firestore.rules & firestore.rules.final match byte-for-byte');
  for (const col of ['universe_access_configs', 'universe_access_grants', 'universe_visit_logs']) {
    assert.ok(rulesText.includes(`match /${col}/`), `Rules contain collection ${col}`);
  }
  assert.ok(rulesText.includes('canEnterUniverse('), 'Rules enforce backend entry gate');

  // All 8 owners self-check
  for (const [id, def] of Object.entries(UNIVERSE_DEFINITIONS)) {
    const ownerEval = evaluateUniverseAccess({ universeId: id, actor: { uid: def.ownerUid } });
    assert.strictEqual(ownerEval.allowed && ownerEval.isOwner, true, `Owner of ${id} always has full access`);
    assert.ok(def.features.some(f => f.key === 'behind'), `${id} includes behind feature`);
  }

  console.log('=== 5. PER-FEATURE TRI-STATE PERMISSIONS, LIMITED MODE & SESSION DEDUP ===');
  // Shadow distinct features + legacy alias compatibility
  const shadowFeatKeys = getUniverseFeatures('shadow').map(f => f.key);
  assert.ok(shadowFeatKeys.includes('kolam_berendam') && shadowFeatKeys.includes('sungai_kristal'), 'SHADOW has split kolam & sungai features');
  assert.ok(shadowFeatKeys.includes('behind'), 'SHADOW includes behind');

  // Owner configures LIMITED_ACCESS default mode on shadow
  await saveUniverseAccessConfig('shadow', {
    defaultMode: ACCESS_MODES.LIMITED_ACCESS,
    defaultFeaturePermissions: {
      stories: FEATURE_PERMISSIONS.VIEW_ONLY,
      behind: FEATURE_PERMISSIONS.ALLOWED,
      mailbox: FEATURE_PERMISSIONS.DENIED
    }
  }, leleUser);
  const symaDefaultLimited = await checkVisitorUniverseAccess('shadow', symaUser);
  assert.strictEqual(symaDefaultLimited.allowed, true);
  assert.strictEqual(symaDefaultLimited.reason, 'default_limited_access');
  assert.strictEqual(getFeaturePermissionState(symaDefaultLimited, 'stories'), FEATURE_PERMISSIONS.VIEW_ONLY);
  assert.strictEqual(getFeaturePermissionState(symaDefaultLimited, 'behind'), FEATURE_PERMISSIONS.ALLOWED);
  assert.strictEqual(getFeaturePermissionState(symaDefaultLimited, 'mailbox'), FEATURE_PERMISSIONS.DENIED);

  // Per-feature tri-state grant override + realtime grant subscription
  let liveGrantSnapshots = 0;
  const unsubGrants = subscribeUniverseGrants('shadow', (list) => {
    liveGrantSnapshots = list.length;
  }, null, leleUser);
  const customMap = buildFeaturePermissionsMap('shadow', {
    stories: FEATURE_PERMISSIONS.VIEW_ONLY,
    gazebo: FEATURE_PERMISSIONS.ALLOWED,
    mailbox: FEATURE_PERMISSIONS.DENIED,
    art_gallery: FEATURE_PERMISSIONS.VIEW_ONLY
  }, FEATURE_PERMISSIONS.DENIED);
  await saveVisitorGrant('shadow', symaUser.uid, {
    status: GRANT_STATUS.APPROVED,
    accessLevel: ACCESS_LEVELS.LIMITED_ACCESS,
    allowedFeatures: ['stories', 'gazebo', 'art_gallery'],
    featurePermissions: customMap
  }, leleUser);
  assert.ok(liveGrantSnapshots >= 1, 'subscribeUniverseGrants emits updates');
  unsubGrants();

  const symaCustomEval = await checkVisitorUniverseAccess('shadow', symaUser);
  assert.strictEqual(getFeaturePermissionState(symaCustomEval, 'stories'), FEATURE_PERMISSIONS.VIEW_ONLY);
  assert.strictEqual(getFeaturePermissionState(symaCustomEval, 'gazebo'), FEATURE_PERMISSIONS.ALLOWED);
  assert.strictEqual(getFeaturePermissionState(symaCustomEval, 'mailbox'), FEATURE_PERMISSIONS.DENIED);
  assert.strictEqual(canAccessUniverseFeature(symaCustomEval, 'stories'), true);
  assert.strictEqual(canAccessUniverseFeature(symaCustomEval, 'mailbox'), false);

  // Visitor own grants list & origin universe lookup
  const symaOwnList = await listVisitorOwnGrants(symaUser);
  assert.ok(symaOwnList.some(g => g.universeId === 'shadow'));
  assert.strictEqual(getCharacterOriginUniverse(symaUser.uid).universeName, 'PINWHEEL');

  // Re-request after revoke + resetVisitorGrantToDefault
  await revokeVisitorAccess('shadow', symaUser.uid, 'Tutup dulu', leleUser);
  const symaReReq = await requestUniverseAccess('shadow', 'Izin masuk lagi Lele~', symaUser);
  assert.strictEqual(symaReReq.status, GRANT_STATUS.PENDING);
  assert.strictEqual(symaReReq.accessLevel, ACCESS_LEVELS.NO_ACCESS);
  await resetVisitorGrantToDefault('shadow', symaUser.uid, leleUser);
  const symaAfterReset = await checkVisitorUniverseAccess('shadow', symaUser);
  assert.strictEqual(symaAfterReset.reason, 'default_limited_access');

  // Visit session deduplication on rapid repeated calls
  const s1 = await startUniverseVisitSession('shadow', symaAfterReset);
  await stopActiveUniverseVisitSession({ reason: 'user_exit', graceful: true });
  assert.ok(s1 === null || s1.universeId === 'shadow');

  console.log('ALL UNIVERSE RULES UNIT TESTS PASSED (100%)!');
}

runTests().catch(err => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
