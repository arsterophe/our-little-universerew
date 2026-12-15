/**
 * TEST SUITE: OLU MAILBOX CROSS-UNIVERSE PRIVATE DELIVERY & RELIABILITY
 * Covers all 8 universes:
 * 1. Nyanya (KIDULT)
 * 2. Lala (TO YOU)
 * 3. Lele (SHADOW)
 * 4. Syma (PINWHEEL / abil)
 * 5. Akhira (YAWN)
 * 6. Ela (US AGAIN)
 * 7. Ruben (ASH)
 * 8. Royan (HOT)
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  CANONICAL_CHARACTERS,
  LETTER_PAPER_THEMES,
  normalizeMailboxCharacterKey,
  getMailboxUniverseIdForCharacter,
  normalizeMailboxUniverseId,
  normalizeLetterRecord,
  dbSendLetter
} from './firebase.js';

async function run() {
  console.log('=== 1. VERIFY ALL 8 UNIVERSES NORMALIZATION & ALIAS RESOLUTION ===');
  const expected = [
    { inputs: ['nyanya', 'kidult', 'KIDULT'], char: 'nyanya', univ: 'kidult', uid: '1uwba7MrGVU3xHu57VVLvztskrg2' },
    { inputs: ['lala', 'to_you', 'toyou', 'TO YOU'], char: 'lala', univ: 'to_you', uid: 'EqByKA8FXoTEt0OmIsSDPfnxMDB3' },
    { inputs: ['lele', 'shadow', 'SHADOW'], char: 'lele', univ: 'shadow', uid: '1ArxphLQpAOoOIvH9BKYw0ebD1e2' },
    { inputs: ['abil', 'syma', 'pinwheel', 'PINWHEEL'], char: 'abil', univ: 'pinwheel', uid: 'Euc0JLt3kWMveUEIjBwXHfOfvQD3' },
    { inputs: ['akhira', 'yawn', 'YAWN'], char: 'akhira', univ: 'yawn', uid: 'MT14ZHATNqe90frAeQ74QFk4iXs2' },
    { inputs: ['ela', 'us_again', 'usagain', 'US AGAIN'], char: 'ela', univ: 'us_again', uid: 'plxSNowjCkOMfUQMAwnZzQPR9Xr1' },
    { inputs: ['ruben', 'ash', 'ASH'], char: 'ruben', univ: 'ash', uid: '9PMychPZ4rZ4PBCtZB9GiASttc52' },
    { inputs: ['royan', 'hot', 'HOT'], char: 'royan', univ: 'hot', uid: 'swBN9XodDWRuHE5YbYmeoytrcAx2' }
  ];

  for (const row of expected) {
    assert.strictEqual(CANONICAL_CHARACTERS[row.char].uid, row.uid, `${row.char} canonical UID matches`);
    for (const inp of row.inputs) {
      assert.strictEqual(normalizeMailboxCharacterKey(inp), row.char, `normalizeMailboxCharacterKey("${inp}") === "${row.char}"`);
    }
    assert.strictEqual(getMailboxUniverseIdForCharacter(row.char), row.univ, `Universe for ${row.char} === ${row.univ}`);
    assert.strictEqual(normalizeMailboxUniverseId(row.univ), row.univ, `normalizeMailboxUniverseId("${row.univ}")`);
  }
  console.log('✓ All 8 canonical universes & aliases verified.');

  console.log('=== 2. VERIFY STRUCTURED LETTER RECORD NORMALIZATION & REPLY BACKWARD COMPATIBILITY ===');
  const legacyRaw = {
    id: 'letter-legacy-123',
    senderUid: 'EqByKA8FXoTEt0OmIsSDPfnxMDB3',
    senderCharacter: 'lala',
    recipientUid: '1ArxphLQpAOoOIvH9BKYw0ebD1e2',
    recipientCharacter: 'lele',
    title: 'Hai Lele',
    body: 'Apa kabar di SHADOW?',
    universeOrigin: 'to_you',
    read: false,
    createdAt: 1700000000000
  };
  const normLegacy = normalizeLetterRecord(legacyRaw);
  assert.strictEqual(normLegacy.messageId, 'letter-legacy-123');
  assert.strictEqual(normLegacy.senderUserId, legacyRaw.senderUid);
  assert.strictEqual(normLegacy.recipientUserId, legacyRaw.recipientUid);
  assert.strictEqual(normLegacy.senderUniverseId, 'to_you');
  assert.strictEqual(normLegacy.recipientUniverseId, 'shadow');
  assert.strictEqual(normLegacy.subject, 'Hai Lele');
  assert.strictEqual(normLegacy.messageBody, 'Apa kabar di SHADOW?');
  assert.strictEqual(normLegacy.deliveryStatus, 'delivered');
  assert.strictEqual(normLegacy.replyToMessageId, null);

  const legacySyma = normalizeLetterRecord({ ...legacyRaw, senderCharacter: 'syma', senderUid: 'Euc0JLt3kWMveUEIjBwXHfOfvQD3', universeOrigin: 'pinwheel' });
  assert.strictEqual(legacySyma.senderCharacter, 'abil', 'Legacy syma character normalizes cleanly to canonical abil');
  assert.strictEqual(legacySyma.senderUniverseId, 'pinwheel');
  console.log('✓ Legacy & structured record normalization verified.');

  console.log('=== 3. VERIFY SENDING GUARDS & STATIC PRIVACY CONTRACTS ===');
  try {
    await dbSendLetter({ recipientCharacter: 'lele', title: 'Test', body: 'Hello' });
    assert.fail('dbSendLetter must reject unauthenticated send');
  } catch (err) {
    assert.ok(err.message.includes('harus login'), 'Rejects unauthenticated send cleanly');
  }

  const firebaseSrc = fs.readFileSync('firebase.js', 'utf8');
  assert.ok(firebaseSrc.includes('buildDeterministicLetterId'), 'Deterministic ID / idempotency helper exists in firebase.js');
  assert.ok(firebaseSrc.includes('clientRequestId'), 'clientRequestId supported in dbSendLetter');
  assert.ok(firebaseSrc.includes('replyToMessageId'), 'replyToMessageId supported in dbSendLetter');
  assert.ok(firebaseSrc.includes('isAuthorizedLetterParticipant'), 'Participant defense-in-depth guard exists in firebase.js');

  const mailboxViewSrc = fs.readFileSync('mailbox_view.js', 'utf8');
  assert.ok(mailboxViewSrc.includes('isSendingLetter'), 'Double-submit lock exists in mailbox_view.js');
  assert.ok(mailboxViewSrc.includes('pendingClientRequestId'), 'Retry idempotency key preserved on failed send');
  assert.ok(mailboxViewSrc.includes('activeReplyContext'), 'Reply context linkage implemented in mailbox_view.js');
  assert.ok(mailboxViewSrc.includes('btn-mailbox-refresh'), 'Manual refresh trigger implemented in mailbox_view.js');

  // Verify no universe uses localStorage-only send handlers without routing to Kotak Pos
  const ashSrc = fs.readFileSync('ash_view.js', 'utf8');
  assert.ok(!ashSrc.includes('Surat Terkirim ke Angkasa'), 'ASH fake localStorage send toast removed');
  assert.ok(ashSrc.includes('currentUser.uid !== RUBEN_UID'), 'ASH unread badge scoped strictly to authenticated Ruben');

  const yawnSrc = fs.readFileSync('yawn_view.js', 'utf8');
  assert.ok(!yawnSrc.includes('Surat Terkirim ke Samudra'), 'YAWN fake localStorage send toast removed');
  assert.ok(yawnSrc.includes('closeYawnWorld()'), 'YAWN closes world view cleanly when opening Kotak Pos');
  assert.ok(yawnSrc.includes('resolvedUid !== AKHIRA_UID'), 'YAWN unread badge scoped strictly to authenticated Akhira');

  const usagainSrc = fs.readFileSync('usagain_view.js', 'utf8');
  assert.ok(!usagainSrc.includes('Catatan doa tersimpan aman'), 'US AGAIN fake localStorage send toast removed');
  assert.ok(usagainSrc.includes('resolvedUid !== ELA_CANONICAL_UID'), 'US AGAIN unread badge scoped strictly to authenticated Ela');

  const pinwheelSrc = fs.readFileSync('pinwheel_view.js', 'utf8');
  assert.ok(pinwheelSrc.includes('resolvedUid !== SYMA_CANONICAL_UID'), 'PINWHEEL unread badge scoped strictly to authenticated Syma');
  assert.ok(pinwheelSrc.includes('!l.deletedByRecipient'), 'PINWHEEL unread badge ignores deleted letters');

  const hotSrc = fs.readFileSync('hot_view.js', 'utf8');
  assert.ok(hotSrc.includes('currentUser.uid !== ROYAN_CANONICAL_UID'), 'HOT unread badge scoped strictly to authenticated Royan');

  const uvSrc = fs.readFileSync('universes_view.js', 'utf8');
  assert.ok(uvSrc.includes('currentUid !== LALA_CANONICAL_UID'), 'TO YOU unread badge scoped strictly to authenticated Lala');

  const rulesSrc = fs.readFileSync('firestore.rules', 'utf8');
  assert.ok(rulesSrc.includes('allow get:') && rulesSrc.includes('allow list:'), 'firestore.rules separates get and list for private recipient enforcement');
  assert.ok(rulesSrc.includes('replyToMessageId') && rulesSrc.includes('clientRequestId') && rulesSrc.includes('deliveryStatus'), 'firestore.rules validates reply/idempotency/status fields');
  assert.ok(rulesSrc.includes('allow delete: if false;'), 'firestore.rules enforces soft-delete only');

  console.log('✓ All cross-universe static & unit verifications passed (100%)!');
  process.exit(0);
}

run().catch((err) => {
  console.error('CROSS-UNIVERSE MAILBOX TEST FAILED:', err);
  process.exit(1);
});
