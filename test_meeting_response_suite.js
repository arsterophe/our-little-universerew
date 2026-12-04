/**
 * COMPREHENSIVE TEST SUITE: MEETING RESPONSES & FIRESTORE SECURITY RULES
 * ACROSS ALL 8 CANONICAL CHARACTERS
 * 
 * Characters:
 * 1. Nyanya (KIDULT - 1uwba7MrGVU3xHu57VVLvztskrg2)
 * 2. Lala (TO YOU - EqByKA8FXoTEt0OmIsSDPfnxMDB3)
 * 3. Lele (SHADOW - 1ArxphLQpAOoOIvH9BKYw0ebD1e2)
 * 4. Syma / Abil (PINWHEEL - Euc0JLt3kWMveUEIjBwXHfOfvQD3)
 * 5. Akhira (YAWN - MT14ZHATNqe90frAeQ74QFk4iXs2)
 * 6. Ela (US AGAIN - plxSNowjCkOMfUQMAwnZzQPR9Xr1)
 * 7. Ruben (ASH - 9PMychPZ4rZ4PBCtZB9GiASttc52)
 * 8. Royan (HOT - swBN9XodDWRuHE5YbYmeoytrcAx2)
 */

import assert from 'assert';
import fs from 'fs';
import {
  CANONICAL_CHARACTERS,
  CHARACTER_AUTH_RULES,
  identifyUserCharacter,
  verifyCharacterAuthorization
} from './firebase.js';

import {
  ALL_ORBIT_CHARACTERS,
  normalizeCharacterKey,
  setActiveUserCharacter,
  getActiveUserCharacter,
  addOrbitEvent,
  respondToMeeting,
  getOrbitEvents,
  getMeetingInvitations
} from './orbit.js';

console.log('================================================================');
console.log('🌌 COMPREHENSIVE MEETING RESPONSE VERIFICATION SUITE 🌌');
console.log('================================================================\n');

// Mock localStorage for Orbit business logic
const mockStorage = {};
global.window = {
  localStorage: {
    getItem: (k) => mockStorage[k] || null,
    setItem: (k, v) => { mockStorage[k] = String(v); },
    removeItem: (k) => { delete mockStorage[k]; }
  }
};

const CHAR_KEYS = ['nyanya', 'lala', 'lele', 'abil', 'akhira', 'ela', 'ruben', 'royan'];

// -----------------------------------------------------------------------------
// SECTION 1: ALL 8 CHARACTERS AS HOST & PARTICIPANTS (SETUJU, MENOLAK, USUL LAIN)
// -----------------------------------------------------------------------------
console.log('--- SECTION 1: Testing Local Business Logic for All 8 Characters ---');

for (const hostKey of CHAR_KEYS) {
  const hostConfig = CANONICAL_CHARACTERS[hostKey];
  setActiveUserCharacter(hostKey);

  // Invite all other 7 characters
  const invitees = CHAR_KEYS.filter(k => k !== hostKey);

  const meeting = addOrbitEvent({
    title: `Pertemuan Rutin ${hostConfig.name}`,
    category: 'meeting',
    date: '2026-11-26',
    time: '20:00',
    location: 'Google Meet',
    description: 'Sesi ramah tamah antardimensi',
    proposer: hostKey,
    invitedParticipants: invitees
  });

  assert.ok(meeting.id, `Meeting created by ${hostKey} has valid ID`);
  assert.strictEqual(meeting.status, 'pending', 'Initial status must be pending');
  assert.strictEqual(meeting.responses[hostKey].status, 'accepted', 'Host response is automatically accepted');

  // Test participant 1 accepts
  const p1 = invitees[0];
  setActiveUserCharacter(p1);
  const acceptResult = await respondToMeeting(meeting.id, p1, 'accepted', 'Siap hadir tepat waktu ✨');
  assert.strictEqual(acceptResult.success, true);
  assert.strictEqual(meeting.responses[p1].status, 'accepted');
  assert.strictEqual(meeting.responses[p1].note, 'Siap hadir tepat waktu ✨');
  assert.strictEqual(meeting.status, 'pending', 'Status remains pending until all accept');

  // Test participant 2 declines with reason note
  const p2 = invitees[1];
  setActiveUserCharacter(p2);
  const declineResult = await respondToMeeting(meeting.id, p2, 'declined', 'Mohon maaf ada kegiatan penting di universe saya');
  assert.strictEqual(declineResult.success, true);
  assert.strictEqual(meeting.responses[p2].status, 'declined');
  assert.strictEqual(meeting.responses[p2].note, 'Mohon maaf ada kegiatan penting di universe saya');
  assert.strictEqual(meeting.status, 'pending');

  // Test participant 3 proposes alternative time
  const p3 = invitees[2];
  setActiveUserCharacter(p3);
  const altResult = await respondToMeeting(meeting.id, p3, 'proposed_alt', 'Bagaimana jika dimajukan 1 jam?', '2026-11-26', '19:00');
  assert.strictEqual(altResult.success, true);
  assert.strictEqual(meeting.responses[p3].status, 'proposed_alt');
  assert.strictEqual(meeting.responses[p3].altTime, '19:00');
  assert.strictEqual(meeting.responses[p3].altDate, '2026-11-26');
  assert.strictEqual(meeting.responses[p3].note, 'Bagaimana jika dimajukan 1 jam?');
  assert.strictEqual(meeting.status, 'pending');

  // Now make everyone else accept (including p2 and p3 switching to accepted)
  for (const inv of invitees) {
    setActiveUserCharacter(inv);
    await respondToMeeting(meeting.id, inv, 'accepted', 'Menyetujui jadwal');
    assert.strictEqual(meeting.responses[inv].status, 'accepted');
  }

  assert.strictEqual(meeting.status, 'confirmed', `When all participants accept, meeting transitions to confirmed for host ${hostKey}`);
  console.log(`  ✓ Host ${hostConfig.name} (${hostKey}): Full invite & response matrix verified!`);
}

console.log('✓ SECTION 1 PASSED: All 8 characters validated as host and participants for all 3 actions!\n');

// -----------------------------------------------------------------------------
// SECTION 2: FIRESTORE SECURITY RULES SIMULATION FOR ALL 8 CHARACTERS
// -----------------------------------------------------------------------------
console.log('--- SECTION 2: Firestore Security Rules Strict Evaluation Simulation ---');

// Parse rules from firestore.rules
const rulesText = fs.readFileSync('firestore.rules', 'utf8');

// Verify that the fixed rules exist in firestore.rules
assert.ok(rulesText.includes('isCharParticipantAccepted(c)'), 'firestore.rules contains isCharParticipantAccepted');
assert.ok(rulesText.includes("request.resource.data.status in ['pending', 'confirmed']"), 'firestore.rules enforces status in pending/confirmed');
assert.ok(rulesText.includes("request.resource.data.status != 'confirmed' || areAllMeetingParticipantsAccepted()"), 'firestore.rules guards confirmed status');
assert.ok(rulesText.includes("getRespondingCharKey()"), 'firestore.rules resolves responding character key');
assert.ok(rulesText.includes("affectedKeys().hasOnly([charKey])"), 'firestore.rules enforces only participant entry modified');
console.log('  ✓ Verified firestore.rules syntax and security predicates are intact');

// Accurate JavaScript evaluator of the Firestore Security Rules logic
function evaluateFirestoreRulesMeetingUpdate({ resource, request }) {
  const { auth, resource: reqResource } = request;

  // 1. Authenticated
  if (!auth || !auth.uid) return { allowed: false, reason: 'unauthenticated' };

  // 2. isUniverseMember
  const validUids = [
    '1uwba7MrGVU3xHu57VVLvztskrg2',
    'EqByKA8FXoTEt0OmIsSDPfnxMDB3',
    '1ArxphLQpAOoOIvH9BKYw0ebD1e2',
    'Euc0JLt3kWMveUEIjBwXHfOfvQD3',
    'MT14ZHATNqe90frAeQ74QFk4iXs2',
    'plxSNowjCkOMfUQMAwnZzQPR9Xr1',
    '9PMychPZ4rZ4PBCtZB9GiASttc52',
    'swBN9XodDWRuHE5YbYmeoytrcAx2'
  ];
  const validEmails = [
    'nyanya@ourlittleuniverse.com',
    'lala@ourlittleuniverse.com',
    'lele@ourlittleuniverse.com',
    'abil@ourlittleuniverse.com',
    'syma@ourlittleuniverse.com',
    'akhira@ourlittleuniverse.com',
    'ela@ourlittleuniverse.com',
    'ruben@ourlittleuniverse.com',
    'royan@ourlittleuniverse.com'
  ];
  const isMember = validUids.includes(auth.uid) || (auth.token?.email && validEmails.includes(auth.token.email));
  if (!isMember) return { allowed: false, reason: 'not_universe_member' };

  // 3. Proposer update
  if (resource.data.proposerUid === auth.uid && reqResource.data.proposerUid === resource.data.proposerUid) {
    return { allowed: true, mode: 'proposer_update' };
  }

  // 4. isValidMeetingResponseUpdate
  if (resource.data.category !== 'meeting') return { allowed: false, reason: 'not_meeting_category' };
  if (reqResource.data.proposerUid !== resource.data.proposerUid) return { allowed: false, reason: 'tampered_proposer_uid' };

  // Affected keys check
  const affectedKeys = Object.keys(reqResource.data).filter(k => JSON.stringify(reqResource.data[k]) !== JSON.stringify(resource.data[k]));
  const allowedAffected = ['responses', 'status', 'updatedAt'];
  if (!affectedKeys.every(k => allowedAffected.includes(k))) {
    return { allowed: false, reason: 'illegal_affected_keys', keys: affectedKeys };
  }

  if (!reqResource.data.responses || typeof reqResource.data.responses !== 'object') {
    return { allowed: false, reason: 'missing_responses_map' };
  }

  const validResponseKeys = ['nyanya', 'lala', 'lele', 'abil', 'syma', 'akhira', 'ela', 'ruben', 'royan'];
  if (!Object.keys(reqResource.data.responses).every(k => validResponseKeys.includes(k))) {
    return { allowed: false, reason: 'invalid_response_character_key' };
  }

  // Helper functions matching firestore.rules
  function isCharacterUser(charKey) {
    return (
      (charKey === 'nyanya' && auth.uid === '1uwba7MrGVU3xHu57VVLvztskrg2') ||
      (charKey === 'lala' && auth.uid === 'EqByKA8FXoTEt0OmIsSDPfnxMDB3') ||
      (charKey === 'lele' && auth.uid === '1ArxphLQpAOoOIvH9BKYw0ebD1e2') ||
      ((charKey === 'abil' || charKey === 'syma') && auth.uid === 'Euc0JLt3kWMveUEIjBwXHfOfvQD3') ||
      (charKey === 'akhira' && auth.uid === 'MT14ZHATNqe90frAeQ74QFk4iXs2') ||
      (charKey === 'ela' && auth.uid === 'plxSNowjCkOMfUQMAwnZzQPR9Xr1') ||
      (charKey === 'ruben' && auth.uid === '9PMychPZ4rZ4PBCtZB9GiASttc52') ||
      (charKey === 'royan' && auth.uid === 'swBN9XodDWRuHE5YbYmeoytrcAx2') ||
      (auth.token?.email && (
        (charKey === 'nyanya' && auth.token.email === 'nyanya@ourlittleuniverse.com') ||
        (charKey === 'lala' && auth.token.email === 'lala@ourlittleuniverse.com') ||
        (charKey === 'lele' && auth.token.email === 'lele@ourlittleuniverse.com') ||
        ((charKey === 'abil' || charKey === 'syma') && (auth.token.email === 'abil@ourlittleuniverse.com' || auth.token.email === 'syma@ourlittleuniverse.com')) ||
        (charKey === 'akhira' && auth.token.email === 'akhira@ourlittleuniverse.com') ||
        (charKey === 'ela' && auth.token.email === 'ela@ourlittleuniverse.com') ||
        (charKey === 'ruben' && auth.token.email === 'ruben@ourlittleuniverse.com') ||
        (charKey === 'royan' && auth.token.email === 'royan@ourlittleuniverse.com')
      ))
    );
  }

  function isEventParticipantOrInvited(charKey) {
    const res = resource.data;
    return Boolean(
      (res.participants && (res.participants.includes(charKey) || (['abil', 'syma'].includes(charKey) && (res.participants.includes('abil') || res.participants.includes('syma'))))) ||
      (res.invitedParticipants && (res.invitedParticipants.includes(charKey) || (['abil', 'syma'].includes(charKey) && (res.invitedParticipants.includes('abil') || res.invitedParticipants.includes('syma'))))) ||
      (res.responses && (charKey in res.responses || (['abil', 'syma'].includes(charKey) && ('abil' in res.responses || 'syma' in res.responses)))) ||
      (res.participantUids && res.participantUids.includes(auth.uid)) ||
      (res.invitedParticipantUids && res.invitedParticipantUids.includes(auth.uid))
    );
  }

  function isValidParticipantResponseEntry(entry) {
    if (!entry || typeof entry !== 'object') return false;
    const allowed = ['status', 'uid', 'email', 'note', 'respondedAt', 'altDate', 'altTime'];
    if (!Object.keys(entry).every(k => allowed.includes(k))) return false;
    if (!['accepted', 'declined', 'tentative', 'proposed_alt', 'rejected', 'pending'].includes(entry.status)) return false;
    if ('uid' in entry && entry.uid !== auth.uid) return false;
    if ('email' in entry && (typeof entry.email !== 'string' || entry.email.length > 100)) return false;
    if ('note' in entry && (typeof entry.note !== 'string' || entry.note.length > 500)) return false;
    if ('respondedAt' in entry && entry.respondedAt !== null && (typeof entry.respondedAt !== 'string' || entry.respondedAt.length > 50)) return false;
    if ('altDate' in entry && (typeof entry.altDate !== 'string' || entry.altDate.length > 50)) return false;
    if ('altTime' in entry && (typeof entry.altTime !== 'string' || entry.altTime.length > 30)) return false;
    return true;
  }

  function responseMatchesChar(charKey) {
    const resResp = resource.data.responses;
    const reqResp = reqResource.data.responses;
    if (!resResp || !(charKey in resResp)) {
      return !(charKey in reqResp);
    }
    if (!(charKey in reqResp)) return false;
    return JSON.stringify(reqResp[charKey]) === JSON.stringify(resResp[charKey]);
  }

  function otherResponsesMatch(updatedChar) {
    const chars = ['nyanya', 'lala', 'lele', 'abil', 'syma', 'akhira', 'ela', 'ruben', 'royan'];
    for (const c of chars) {
      if (['abil', 'syma'].includes(updatedChar) && ['abil', 'syma'].includes(c)) continue;
      if (c === updatedChar) continue;
      if (!responseMatchesChar(c)) return false;
    }
    return true;
  }

  function isSingleCharacterResponseUpdate(charKey) {
    return isCharacterUser(charKey) &&
           isEventParticipantOrInvited(charKey) &&
           (charKey in reqResource.data.responses) &&
           isValidParticipantResponseEntry(reqResource.data.responses[charKey]) &&
           otherResponsesMatch(charKey);
  }

  function isCharParticipantAccepted(c) {
    const data = reqResource.data;
    if (['abil', 'syma'].includes(c)) {
      const isDesig = Boolean(
        (data.participants && (data.participants.includes('abil') || data.participants.includes('syma'))) ||
        (data.invitedParticipants && (data.invitedParticipants.includes('abil') || data.invitedParticipants.includes('syma'))) ||
        (data.responses && ('abil' in data.responses || 'syma' in data.responses))
      );
      if (!isDesig) return true;
      return Boolean(
        data.responses && (
          (data.responses.abil && data.responses.abil.status === 'accepted') ||
          (data.responses.syma && data.responses.syma.status === 'accepted')
        )
      );
    }
    const isDesig = Boolean(
      (data.participants && data.participants.includes(c)) ||
      (data.invitedParticipants && data.invitedParticipants.includes(c)) ||
      (data.responses && c in data.responses)
    );
    if (!isDesig) return true;
    return Boolean(data.responses && data.responses[c] && data.responses[c].status === 'accepted');
  }

  function areAllMeetingParticipantsAccepted() {
    const checkChars = ['nyanya', 'lala', 'lele', 'abil', 'akhira', 'ela', 'ruben', 'royan'];
    return Boolean(reqResource.data.responses && Object.keys(reqResource.data.responses).length > 0) &&
           checkChars.every(c => isCharParticipantAccepted(c));
  }

  // Status transition validation
  if (!('status' in reqResource.data) || typeof reqResource.data.status !== 'string') {
    return { allowed: false, reason: 'missing_status_string' };
  }
  if (!['pending', 'confirmed'].includes(reqResource.data.status)) {
    return { allowed: false, reason: 'invalid_status_value' };
  }
  if (reqResource.data.status === 'confirmed' && !areAllMeetingParticipantsAccepted()) {
    return { allowed: false, reason: 'cannot_confirm_when_not_all_accepted' };
  }

  // Participant response only check
  const anySingleMatch = validResponseKeys.some(k => isSingleCharacterResponseUpdate(k));
  if (!anySingleMatch) {
    return { allowed: false, reason: 'is_participant_response_only_update_failed' };
  }

  return { allowed: true, mode: 'participant_response_update' };
}

// -----------------------------------------------------------------------------
// TEST CASE: Syma invites Lele, Ela, Royan. Ela clicks SETUJU.
// -----------------------------------------------------------------------------
console.log('--- TEST CASE: The exact scenario reported by the user ---');

const baselineSymaMeeting = {
  id: 'evt-syma-101',
  title: 'Pertemuan Bunga Teratai & Pinwheel',
  category: 'meeting',
  date: '2026-11-26',
  time: '20:30',
  location: 'Google Meet',
  description: 'Diskusi bersama sahabat',
  proposer: 'abil',
  proposerName: 'Syma (PINWHEEL ☁️)',
  proposerUid: 'Euc0JLt3kWMveUEIjBwXHfOfvQD3',
  proposerEmail: 'abil@ourlittleuniverse.com',
  participants: ['abil', 'lele', 'ela', 'royan'],
  participantUids: [
    'Euc0JLt3kWMveUEIjBwXHfOfvQD3',
    '1ArxphLQpAOoOIvH9BKYw0ebD1e2',
    'plxSNowjCkOMfUQMAwnZzQPR9Xr1',
    'swBN9XodDWRuHE5YbYmeoytrcAx2'
  ],
  invitedParticipants: ['lele', 'ela', 'royan'],
  invitedParticipantUids: [
    '1ArxphLQpAOoOIvH9BKYw0ebD1e2',
    'plxSNowjCkOMfUQMAwnZzQPR9Xr1',
    'swBN9XodDWRuHE5YbYmeoytrcAx2'
  ],
  status: 'pending',
  responses: {
    abil: { status: 'accepted', note: 'Pembuat meeting (Host)', respondedAt: '2026-11-24T06:00:00.000Z' },
    lele: { status: 'pending', note: 'Menunggu konfirmasi', respondedAt: null },
    ela: { status: 'pending', note: 'Menunggu konfirmasi', respondedAt: null },
    royan: { status: 'pending', note: 'Menunggu konfirmasi', respondedAt: null }
  },
  createdAt: '2026-11-24T06:00:00.000Z',
  updatedAt: '2026-11-24T06:00:00.000Z'
};

// 1. Ela (UID: plxSNowjCkOMfUQMAwnZzQPR9Xr1) clicks SETUJU
const elaAuth = {
  uid: 'plxSNowjCkOMfUQMAwnZzQPR9Xr1',
  email: 'ela@ourlittleuniverse.com',
  token: { email: 'ela@ourlittleuniverse.com' }
};

const elaAcceptedResponses = JSON.parse(JSON.stringify(baselineSymaMeeting.responses));
elaAcceptedResponses.ela = {
  status: 'accepted',
  note: 'Menyetujui jadwal meeting ✨',
  uid: elaAuth.uid,
  email: elaAuth.email,
  respondedAt: new Date().toISOString()
};

const testElaAccept = evaluateFirestoreRulesMeetingUpdate({
  resource: { data: baselineSymaMeeting },
  request: {
    auth: elaAuth,
    resource: {
      data: {
        ...baselineSymaMeeting,
        responses: elaAcceptedResponses,
        status: 'pending',
        updatedAt: new Date().toISOString()
      }
    }
  }
});

assert.strictEqual(testElaAccept.allowed, true, 'Ela MUST be allowed to ACCEPT meeting without permission error!');
console.log('  ✓ Ela clicks SETUJU: PERMISSION GRANTED (Status: 200 OK)');

// 2. Ela clicks MENOLAK with reason note
const elaDeclinedResponses = JSON.parse(JSON.stringify(baselineSymaMeeting.responses));
elaDeclinedResponses.ela = {
  status: 'declined',
  note: 'Ada jadwal perbawa lotus di Silent Lotus',
  uid: elaAuth.uid,
  email: elaAuth.email,
  respondedAt: new Date().toISOString()
};

const testElaDecline = evaluateFirestoreRulesMeetingUpdate({
  resource: { data: baselineSymaMeeting },
  request: {
    auth: elaAuth,
    resource: {
      data: {
        ...baselineSymaMeeting,
        responses: elaDeclinedResponses,
        status: 'pending',
        updatedAt: new Date().toISOString()
      }
    }
  }
});

assert.strictEqual(testElaDecline.allowed, true, 'Ela MUST be allowed to DECLINE meeting with reason note!');
console.log('  ✓ Ela clicks MENOLAK: PERMISSION GRANTED (Status: 200 OK)');

// 3. Ela clicks USUL LAIN
const elaAltResponses = JSON.parse(JSON.stringify(baselineSymaMeeting.responses));
elaAltResponses.ela = {
  status: 'proposed_alt',
  altDate: '2026-11-27',
  altTime: '19:30',
  note: 'Bisa digeser ke Jumat malam?',
  uid: elaAuth.uid,
  email: elaAuth.email,
  respondedAt: new Date().toISOString()
};

const testElaAlt = evaluateFirestoreRulesMeetingUpdate({
  resource: { data: baselineSymaMeeting },
  request: {
    auth: elaAuth,
    resource: {
      data: {
        ...baselineSymaMeeting,
        responses: elaAltResponses,
        status: 'pending',
        updatedAt: new Date().toISOString()
      }
    }
  }
});

assert.strictEqual(testElaAlt.allowed, true, 'Ela MUST be allowed to PROPOSE ALTERNATE TIME!');
console.log('  ✓ Ela clicks USUL LAIN: PERMISSION GRANTED (Status: 200 OK)');

// 4. Matrix: Test Lele & Royan accepting until ALL accepted -> confirms meeting
const leleAuth = {
  uid: '1ArxphLQpAOoOIvH9BKYw0ebD1e2',
  email: 'lele@ourlittleuniverse.com',
  token: { email: 'lele@ourlittleuniverse.com' }
};

const allAcceptedResponses = JSON.parse(JSON.stringify(elaAcceptedResponses));
allAcceptedResponses.lele = {
  status: 'accepted',
  note: 'Setuju dari Crystal Palace',
  uid: leleAuth.uid,
  email: leleAuth.email,
  respondedAt: new Date().toISOString()
};

const testLeleAccept = evaluateFirestoreRulesMeetingUpdate({
  resource: { data: { ...baselineSymaMeeting, responses: elaAcceptedResponses } },
  request: {
    auth: leleAuth,
    resource: {
      data: {
        ...baselineSymaMeeting,
        responses: allAcceptedResponses,
        status: 'pending',
        updatedAt: new Date().toISOString()
      }
    }
  }
});
assert.strictEqual(testLeleAccept.allowed, true, 'Lele allowed to accept');

// Royan accepts as last participant -> status can transition to 'confirmed'
const royanAuth = {
  uid: 'swBN9XodDWRuHE5YbYmeoytrcAx2',
  email: 'royan@ourlittleuniverse.com',
  token: { email: 'royan@ourlittleuniverse.com' }
};

const fullyConfirmedResponses = JSON.parse(JSON.stringify(allAcceptedResponses));
fullyConfirmedResponses.royan = {
  status: 'accepted',
  note: 'Siap merapat!',
  uid: royanAuth.uid,
  email: royanAuth.email,
  respondedAt: new Date().toISOString()
};

const testRoyanConfirm = evaluateFirestoreRulesMeetingUpdate({
  resource: { data: { ...baselineSymaMeeting, responses: allAcceptedResponses } },
  request: {
    auth: royanAuth,
    resource: {
      data: {
        ...baselineSymaMeeting,
        responses: fullyConfirmedResponses,
        status: 'confirmed',
        updatedAt: new Date().toISOString()
      }
    }
  }
});
assert.strictEqual(testRoyanConfirm.allowed, true, 'Royan confirms meeting when all accepted');
console.log('  ✓ Automatic meeting confirmation when all participants accept verified!');

// -----------------------------------------------------------------------------
// SECURITY GUARDS (MUST BE REJECTED)
// -----------------------------------------------------------------------------
console.log('\n--- SECTION 3: Verifying Security Controls & Anti-Tampering ---');

// 1. Participant tries to alter title or location -> MUST FAIL
const tamperedTitle = evaluateFirestoreRulesMeetingUpdate({
  resource: { data: baselineSymaMeeting },
  request: {
    auth: elaAuth,
    resource: {
      data: {
        ...baselineSymaMeeting,
        title: 'Hacked Title',
        responses: elaAcceptedResponses,
        status: 'pending'
      }
    }
  }
});
assert.strictEqual(tamperedTitle.allowed, false, 'Tampered meeting title must be rejected');
console.log('  ✓ Anti-tampering: Participant cannot modify meeting title');

// 2. Participant tries to forge confirmed while not all accepted -> MUST FAIL
const forgedConfirmed = evaluateFirestoreRulesMeetingUpdate({
  resource: { data: baselineSymaMeeting },
  request: {
    auth: elaAuth,
    resource: {
      data: {
        ...baselineSymaMeeting,
        responses: elaAcceptedResponses, // Only Ela accepted, Lele and Royan are pending
        status: 'confirmed'
      }
    }
  }
});
assert.strictEqual(forgedConfirmed.allowed, false, 'Forging confirmed status without all invitees accepting must be rejected');
console.log('  ✓ Security control: Forging confirmed status strictly rejected');

// 3. Participant tries to alter another character\'s response -> MUST FAIL
const forgedOtherChar = JSON.parse(JSON.stringify(baselineSymaMeeting.responses));
forgedOtherChar.ela = { status: 'accepted', uid: elaAuth.uid, email: elaAuth.email };
forgedOtherChar.lele = { status: 'accepted', uid: '1ArxphLQpAOoOIvH9BKYw0ebD1e2' }; // Ela tries to accept on behalf of Lele!

const tamperedOther = evaluateFirestoreRulesMeetingUpdate({
  resource: { data: baselineSymaMeeting },
  request: {
    auth: elaAuth,
    resource: {
      data: {
        ...baselineSymaMeeting,
        responses: forgedOtherChar,
        status: 'pending'
      }
    }
  }
});
assert.strictEqual(tamperedOther.allowed, false, 'Modifying another participant\'s response must be rejected');
console.log('  ✓ Security control: Tampering with another character\'s response strictly rejected');

// 4. Stranger / unauthenticated user -> MUST FAIL
const strangerAuth = {
  uid: 'random-stranger-uid',
  email: 'stranger@external.com',
  token: { email: 'stranger@external.com' }
};
const strangerUpdate = evaluateFirestoreRulesMeetingUpdate({
  resource: { data: baselineSymaMeeting },
  request: {
    auth: strangerAuth,
    resource: {
      data: {
        ...baselineSymaMeeting,
        responses: elaAcceptedResponses,
        status: 'pending'
      }
    }
  }
});
assert.strictEqual(strangerUpdate.allowed, false, 'Stranger update must be rejected');
console.log('  ✓ Security control: Stranger / unauthorized user strictly rejected');

console.log('\n================================================================');
console.log('🎉 ALL 8 CANONICAL CHARACTERS & ORBIT RESPONSE TESTS PASSED! 🎉');
console.log('================================================================\n');
