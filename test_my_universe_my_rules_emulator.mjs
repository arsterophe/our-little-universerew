/**
 * LIVE FIREBASE FIRESTORE EMULATOR TEST SUITE — MY UNIVERSE, MY RULES
 * Covers ALL 8 Universes, ALL 15 mandatory functional scenarios, and red-team security denials
 * against actual compiled `firestore.rules`.
 *
 * Run via:
 *   firebase emulators:exec --only firestore --project our-little-universe-dcd75 "node test_my_universe_my_rules_emulator.mjs"
 */
import assert from 'node:assert/strict';

const PROJECT_ID = 'our-little-universe-dcd75';
const EMULATOR_HOST = 'http://127.0.0.1:8080';
const BASE_DOC_URL = `${EMULATOR_HOST}/v1/projects/${PROJECT_ID}/databases/(default)/documents`;
const RUN_QUERY_URL = `${EMULATOR_HOST}/v1/projects/${PROJECT_ID}/databases/(default)/documents:runQuery`;
const COMMIT_URL = `${EMULATOR_HOST}/v1/projects/${PROJECT_ID}/databases/(default)/documents:commit`;

const USERS = [
  { key: 'nyanya', name: 'Nyanya', universeName: 'KIDULT', universeId: 'kidult', uid: '1uwba7MrGVU3xHu57VVLvztskrg2', email: 'nyanya@ourlittleuniverse.com', sampleFeatures: ['residence', 'greenhouse', 'gazebo', 'mailbox'] },
  { key: 'lala', name: 'Lala', universeName: 'TO YOU', universeId: 'to_you', uid: 'EqByKA8FXoTEt0OmIsSDPfnxMDB3', email: 'lala@ourlittleuniverse.com', sampleFeatures: ['residence', 'atelier', 'gazebo', 'mailbox'] },
  { key: 'lele', name: 'Lele', universeName: 'SHADOW', universeId: 'shadow', uid: '1ArxphLQpAOoOIvH9BKYw0ebD1e2', email: 'lele@ourlittleuniverse.com', sampleFeatures: ['residence', 'kolam_berendam', 'sungai_kristal', 'art_gallery'] },
  { key: 'abil', name: 'Syma', universeName: 'PINWHEEL', universeId: 'pinwheel', uid: 'Euc0JLt3kWMveUEIjBwXHfOfvQD3', email: 'abil@ourlittleuniverse.com', sampleFeatures: ['residence', 'fishing_pond', 'cat_garden', 'gazebo'] },
  { key: 'akhira', name: 'Akhira', universeName: 'YAWN', universeId: 'yawn', uid: 'MT14ZHATNqe90frAeQ74QFk4iXs2', email: 'akhira@ourlittleuniverse.com', sampleFeatures: ['residence', 'cinema', 'gazebo', 'mailbox'] },
  { key: 'ela', name: 'Ela', universeName: 'US AGAIN', universeId: 'us_again', uid: 'plxSNowjCkOMfUQMAwnZzQPR9Xr1', email: 'ela@ourlittleuniverse.com', sampleFeatures: ['residence', 'library', 'pond', 'gazebo'] },
  { key: 'ruben', name: 'Ruben', universeName: 'ASH', universeId: 'ash', uid: '9PMychPZ4rZ4PBCtZB9GiASttc52', email: 'ruben@ourlittleuniverse.com', sampleFeatures: ['residence', 'engineering_lab', 'gaming', 'music_room'] },
  { key: 'royan', name: 'Royan', universeName: 'HOT', universeId: 'hot', uid: 'swBN9XodDWRuHE5YbYmeoytrcAx2', email: 'royan@ourlittleuniverse.com', sampleFeatures: ['residence', 'gecko_sanctuary', 'gazebo', 'mailbox'] }
];

const OUTSIDER = { key: 'outsider', name: 'Outsider', uid: 'outsider_unauthorized_uid_999', email: 'outsider@example.com' };
const SERVER_TS = { __serverTimestamp: true };

function makeEmulatorJwt(user) {
  if (!user) return null;
  const nowSec = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    iss: `https://securetoken.google.com/${PROJECT_ID}`,
    aud: PROJECT_ID,
    auth_time: nowSec - 10,
    user_id: user.uid,
    sub: user.uid,
    iat: nowSec - 10,
    exp: nowSec + 3600,
    email: user.email,
    email_verified: true,
    firebase: { identities: { email: [user.email] }, sign_in_provider: 'password' }
  })).toString('base64url');
  return `${header}.${payload}.`;
}

function toFsValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === 'string') return { stringValue: val };
  if (val instanceof Date) return { timestampValue: val.toISOString() };
  if (Array.isArray(val)) return { arrayValue: { values: val.map(toFsValue) } };
  if (typeof val === 'object') {
    const fields = {};
    for (const [k, v] of Object.entries(val)) fields[k] = toFsValue(v);
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function toFsFields(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v && v.__serverTimestamp) continue;
    fields[k] = toFsValue(v);
  }
  return fields;
}

async function fsRequest(method, url, user, body = null) {
  const headers = { 'Content-Type': 'application/json' };
  const jwt = makeEmulatorJwt(user);
  if (jwt) headers.Authorization = `Bearer ${jwt}`;
  const res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch (_) { json = { raw: text }; }
  return { ok: res.ok, status: res.status, json };
}

const fsGet = (col, docId, user) => fsRequest('GET', `${BASE_DOC_URL}/${col}/${docId}`, user);
const fsDelete = (col, docId, user) => fsRequest('DELETE', `${BASE_DOC_URL}/${col}/${docId}`, user);

async function fsSet(col, docId, data, user) {
  const docName = `projects/${PROJECT_ID}/databases/(default)/documents/${col}/${docId}`;
  const fieldTransforms = [];
  for (const [k, v] of Object.entries(data)) {
    if (v && v.__serverTimestamp) fieldTransforms.push({ fieldPath: k, setToServerValue: 'REQUEST_TIME' });
  }
  const write = { update: { name: docName, fields: toFsFields(data) } };
  if (fieldTransforms.length > 0) write.updateTransforms = fieldTransforms;
  return fsRequest('POST', COMMIT_URL, user, { writes: [write] });
}

async function fsUpdate(col, docId, data, user) {
  const docName = `projects/${PROJECT_ID}/databases/(default)/documents/${col}/${docId}`;
  const fieldTransforms = [];
  const fieldPaths = [];
  for (const [k, v] of Object.entries(data)) {
    if (v && v.__serverTimestamp) fieldTransforms.push({ fieldPath: k, setToServerValue: 'REQUEST_TIME' });
    else fieldPaths.push(k);
  }
  const write = {
    update: { name: docName, fields: toFsFields(data) },
    updateMask: { fieldPaths },
    currentDocument: { exists: true }
  };
  if (fieldTransforms.length > 0) write.updateTransforms = fieldTransforms;
  return fsRequest('POST', COMMIT_URL, user, { writes: [write] });
}

async function fsQuery(col, filters, user) {
  const filterNodes = filters.map(([field, val]) => ({
    fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: toFsValue(val) }
  }));
  const where = filterNodes.length === 1
    ? filterNodes[0]
    : { compositeFilter: { op: 'AND', filters: filterNodes } };
  return fsRequest('POST', RUN_QUERY_URL, user, {
    structuredQuery: { from: [{ collectionId: col }], where }
  });
}

async function clearEmulator() {
  await fetch(`${EMULATOR_HOST}/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`, { method: 'DELETE' });
}

async function run() {
  console.log('=== COMPREHENSIVE EMULATOR SUITE: MY UNIVERSE, MY RULES (8 UNIVERSES + 15 FLOWS + RED TEAM) ===');
  await clearEmulator();

  let passCount = 0;
  const failures = [];
  function expectStatus(label, res, allowedStatuses) {
    const ok = allowedStatuses.includes(res.status);
    if (!ok) {
      const msg = `${label} -> EXPECTED ${allowedStatuses.join('/')}, GOT HTTP ${res.status}: ${JSON.stringify(res.json).slice(0, 260)}`;
      console.error('  ✗ FAIL:', msg);
      failures.push(msg);
    } else {
      passCount++;
    }
  }

  for (let i = 0; i < USERS.length; i++) {
    const owner = USERS[i];
    const visitor = USERS[(i + 1) % USERS.length];
    const thirdParty = USERS[(i + 2) % USERS.length];
    const uId = owner.universeId;
    const grantId = `${uId}__${visitor.uid}`;
    const startPass = passCount;

    // 1 & 2. Owner opens My Universe, My Rules — all 3 tabs load cleanly (404 for empty config, 200 for grants/visits)
    expectStatus(`[${uId}] Owner get empty config -> 404 (not 403)`, await fsGet('universe_access_configs', uId, owner), [404]);
    expectStatus(`[${uId}] Owner list grants -> 200`, await fsQuery('universe_access_grants', [['universeId', uId], ['ownerUid', owner.uid]], owner), [200]);
    expectStatus(`[${uId}] Owner list visit history -> 200`, await fsQuery('universe_visit_logs', [['universeId', uId], ['ownerUid', owner.uid]], owner), [200]);

    // 3. Owner switches through all 4 modes & verifies persistence on readback
    for (const mode of ['open_friends', 'limited_access', 'approval_required', 'private_lock']) {
      const defPerms = mode === 'limited_access'
        ? Object.fromEntries(owner.sampleFeatures.map((k, idx) => [k, idx === 0 ? 'allowed' : (idx === 1 ? 'view_only' : 'denied')]))
        : {};
      expectStatus(`[${uId}] Save mode=${mode}`, await fsSet('universe_access_configs', uId, {
        universeId: uId,
        ownerUid: owner.uid,
        ownerChar: owner.key,
        defaultMode: mode,
        defaultFeaturePermissions: defPerms,
        requireApprovalForRequests: true,
        allowAccessRequests: true,
        welcomeNote: `Mode ${mode}`,
        updatedBy: owner.uid,
        updatedAt: SERVER_TS
      }, owner), [200]);
      const cfgRead = await fsGet('universe_access_configs', uId, owner);
      expectStatus(`[${uId}] Readback mode=${mode}`, cfgRead, [200]);
      assert.equal(cfgRead.json?.fields?.defaultMode?.stringValue, mode);
    }

    // 6 & 7. Visitor submits Access Request & Owner sees incoming request
    expectStatus(`[${uId}] Visitor get missing own grant -> 404`, await fsGet('universe_access_grants', grantId, visitor), [404]);
    expectStatus(`[${uId}] Visitor creates pending Access Request`, await fsSet('universe_access_grants', grantId, {
      grantId,
      universeId: uId,
      ownerUid: owner.uid,
      visitorUid: visitor.uid,
      visitorChar: visitor.key,
      visitorName: visitor.name,
      status: 'pending',
      accessLevel: 'no_access',
      allowedFeatures: [],
      featurePermissions: {},
      isTemporary: false,
      startsAt: null,
      expiresAt: null,
      requestMessage: `Halo ${owner.name}, boleh mampir ke ${owner.universeName}?`,
      ownerNote: '',
      grantedBy: '',
      requestedAt: SERVER_TS,
      updatedAt: SERVER_TS,
      revokedAt: null
    }, visitor), [200]);

    const ownerPendingList = await fsQuery('universe_access_grants', [['universeId', uId], ['ownerUid', owner.uid]], owner);
    expectStatus(`[${uId}] Owner lists incoming request`, ownerPendingList, [200]);
    assert.ok(ownerPendingList.json.some(r => r.document?.fields?.status?.stringValue === 'pending'), `[${uId}] Pending request visible to owner`);

    // Visitor can list own grants
    expectStatus(`[${uId}] Visitor lists own grants`, await fsQuery('universe_access_grants', [['visitorUid', visitor.uid]], visitor), [200]);

    // 4, 5, 8, 10, 11. Owner approves with per-feature permissions (Allow/View Only/Deny) + temporary expiry & verifies readback
    const futureExpiry = new Date(Date.now() + 3600 * 1000);
    const featurePerms = Object.fromEntries(owner.sampleFeatures.map((k, idx) => [k, idx === 0 ? 'allowed' : (idx === 1 ? 'view_only' : 'denied')]));
    expectStatus(`[${uId}] Owner approves grant with featurePermissions + expiry`, await fsSet('universe_access_grants', grantId, {
      grantId,
      universeId: uId,
      ownerUid: owner.uid,
      visitorUid: visitor.uid,
      visitorChar: visitor.key,
      visitorName: visitor.name,
      status: 'approved',
      accessLevel: 'limited_access',
      allowedFeatures: [owner.sampleFeatures[0], owner.sampleFeatures[1]],
      featurePermissions: featurePerms,
      isTemporary: true,
      startsAt: null,
      expiresAt: futureExpiry,
      requestMessage: `Halo ${owner.name}, boleh mampir ke ${owner.universeName}?`,
      ownerNote: 'Disetujui sementara',
      grantedBy: owner.uid,
      requestedAt: SERVER_TS,
      updatedAt: SERVER_TS,
      revokedAt: null
    }, owner), [200]);

    const grantReadback = await fsGet('universe_access_grants', grantId, visitor);
    expectStatus(`[${uId}] Visitor reads approved grant`, grantReadback, [200]);
    assert.equal(grantReadback.json?.fields?.status?.stringValue, 'approved');

    // 9, 14, 15. Approved visitor enters universe -> creates visit log with visitorOriginUniverse, resumes/heartbeats, stale recovery query works
    const visitId = `vis_${uId}_${visitor.uid}_${Date.now()}`;
    expectStatus(`[${uId}] Approved visitor starts live visit log`, await fsSet('universe_visit_logs', visitId, {
      visitId,
      universeId: uId,
      ownerUid: owner.uid,
      visitorUid: visitor.uid,
      visitorChar: visitor.key,
      visitorName: visitor.name,
      visitorOriginUniverse: visitor.universeName,
      accessLevelSnapshot: 'limited_access',
      status: 'active',
      enteredAt: SERVER_TS,
      lastHeartbeatAt: SERVER_TS,
      exitedAt: null,
      durationSeconds: 0,
      endedReason: '',
      deviceHint: 'Desktop · Chrome'
    }, visitor), [200]);

    expectStatus(`[${uId}] Visitor reads own active visit on reload resume`, await fsGet('universe_visit_logs', visitId, visitor), [200]);
    expectStatus(`[${uId}] Visitor queries own active sessions for stale recovery`, await fsQuery('universe_visit_logs', [['universeId', uId], ['visitorUid', visitor.uid], ['status', 'active']], visitor), [200]);
    expectStatus(`[${uId}] Approved visitor sends active heartbeat`, await fsUpdate('universe_visit_logs', visitId, {
      status: 'active',
      lastHeartbeatAt: SERVER_TS,
      durationSeconds: 30
    }, visitor), [200]);

    // 10b. Expired access test: owner sets expiry in the past -> visitor CANNOT send active heartbeat or start new visit!
    const pastExpiry = new Date(Date.now() - 60 * 1000);
    expectStatus(`[${uId}] Owner updates grant to expired timestamp`, await fsUpdate('universe_access_grants', grantId, {
      expiresAt: pastExpiry,
      updatedAt: SERVER_TS
    }, owner), [200]);

    expectStatus(`[${uId}] SECURITY: Expired visitor blocked from active heartbeat`, await fsUpdate('universe_visit_logs', visitId, {
      status: 'active',
      lastHeartbeatAt: SERVER_TS,
      durationSeconds: 60
    }, visitor), [403]);

    expectStatus(`[${uId}] SECURITY: Expired visitor blocked from starting new visit`, await fsSet('universe_visit_logs', `${visitId}_exp`, {
      visitId: `${visitId}_exp`,
      universeId: uId,
      ownerUid: owner.uid,
      visitorUid: visitor.uid,
      visitorChar: visitor.key,
      visitorName: visitor.name,
      visitorOriginUniverse: visitor.universeName,
      accessLevelSnapshot: 'limited_access',
      status: 'active',
      enteredAt: SERVER_TS,
      lastHeartbeatAt: SERVER_TS,
      exitedAt: null,
      durationSeconds: 0,
      endedReason: '',
      deviceHint: 'Desktop · Chrome'
    }, visitor), [403]);

    // 12 & 13. Owner revokes access & closes active session -> visitor cannot re-enter OR read completed history!
    expectStatus(`[${uId}] Owner revokes visitor grant`, await fsSet('universe_access_grants', grantId, {
      grantId,
      universeId: uId,
      ownerUid: owner.uid,
      visitorUid: visitor.uid,
      visitorChar: visitor.key,
      visitorName: visitor.name,
      status: 'revoked',
      accessLevel: 'no_access',
      allowedFeatures: [],
      featurePermissions: Object.fromEntries(owner.sampleFeatures.map(k => [k, 'denied'])),
      isTemporary: false,
      startsAt: null,
      expiresAt: null,
      requestMessage: '',
      ownerNote: 'Akses dicabut',
      grantedBy: owner.uid,
      requestedAt: SERVER_TS,
      updatedAt: SERVER_TS,
      revokedAt: SERVER_TS
    }, owner), [200]);

    expectStatus(`[${uId}] Owner closes live visit on revoke`, await fsUpdate('universe_visit_logs', visitId, {
      status: 'completed',
      exitedAt: SERVER_TS,
      durationSeconds: 75,
      endedReason: 'access_revoked'
    }, owner), [200]);

    // Security Red-Team Checks:
    expectStatus(`[${uId}] SECURITY: Visitor blocked from reading completed Visitor History doc`, await fsGet('universe_visit_logs', visitId, visitor), [403]);
    expectStatus(`[${uId}] SECURITY: Visitor blocked from listing completed Visitor History`, await fsQuery('universe_visit_logs', [['visitorUid', visitor.uid]], visitor), [403]);
    expectStatus(`[${uId}] SECURITY: 3rd-party blocked from listing owner Visitor History`, await fsQuery('universe_visit_logs', [['universeId', uId], ['ownerUid', owner.uid]], thirdParty), [403]);
    expectStatus(`[${uId}] SECURITY: Visitor blocked from editing owner config`, await fsUpdate('universe_access_configs', uId, { defaultMode: 'open_friends', updatedAt: SERVER_TS }, visitor), [403]);
    expectStatus(`[${uId}] SECURITY: Visitor blocked from self-approving revoked grant`, await fsUpdate('universe_access_grants', grantId, { status: 'approved', accessLevel: 'full_access', updatedAt: SERVER_TS }, visitor), [403]);
    expectStatus(`[${uId}] SECURITY: 3rd-party blocked from reading another visitor grant`, await fsGet('universe_access_grants', grantId, thirdParty), [403]);
    expectStatus(`[${uId}] SECURITY: Outsider blocked from reading config`, await fsGet('universe_access_configs', uId, OUTSIDER), [403]);
    expectStatus(`[${uId}] SECURITY: Unauthenticated blocked from grants`, await fsQuery('universe_access_grants', [['universeId', uId], ['ownerUid', owner.uid]], null), [403]);

    // Owner reads completed Visitor History cleanly
    const ownerHist = await fsQuery('universe_visit_logs', [['universeId', uId], ['ownerUid', owner.uid]], owner);
    expectStatus(`[${uId}] Owner reads full Visitor History`, ownerHist, [200]);
    assert.ok(ownerHist.json.some(r => r.document?.fields?.status?.stringValue === 'completed' && r.document?.fields?.visitorOriginUniverse?.stringValue === visitor.universeName));

    // Visitor can re-request after revocation, and Owner can delete/reset grant
    expectStatus(`[${uId}] Visitor re-requests access after revocation`, await fsUpdate('universe_access_grants', grantId, {
      status: 'pending',
      accessLevel: 'no_access',
      allowedFeatures: [],
      featurePermissions: {},
      isTemporary: false,
      startsAt: null,
      expiresAt: null,
      revokedAt: null,
      grantedBy: '',
      requestMessage: 'Minta izin ulang ya',
      visitorName: visitor.name,
      requestedAt: SERVER_TS,
      updatedAt: SERVER_TS
    }, visitor), [200]);
    expectStatus(`[${uId}] Owner resets (deletes) grant`, await fsDelete('universe_access_grants', grantId, owner), [200]);

    console.log(`  ✓ Universe ${i + 1}/8 ${owner.universeName} (${owner.name}): ${passCount - startPass} emulator assertions PASSED`);
  }

  console.log(`\n=== TOTAL EMULATOR ASSERTIONS PASSED: ${passCount} ===`);
  if (failures.length > 0) {
    console.error(`FAILURES (${failures.length}):`);
    failures.forEach(f => console.error(' -', f));
    process.exit(1);
  }
  console.log('ALL 8 UNIVERSES + 15 SCENARIOS + RED-TEAM SECURITY EMULATOR TESTS PASSED 100%!');
}

run().catch((e) => { console.error(e); process.exit(1); });
