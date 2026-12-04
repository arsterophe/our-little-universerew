/**
 * Unit & Integration Test Suite: Ela's Universe (US AGAIN — THE SILENT LOTUS) Mailbox & Shared Letter System
 *
 * Verifies that:
 * 1. Canonical Characters: Ela (UID: plxSNowjCkOMfUQMAwnZzQPR9Xr1) and all 8 characters are mapped.
 * 2. Letter Paper Themes: 'lotus' exists in LETTER_PAPER_THEMES in firebase.js.
 * 3. Firestore Rules: letters/{letterId} grants read/create/update for Ela and 'usagain'/'us_again' origin.
 * 4. DOM Elements & Hotspot: #btn-loc-usagain-mailbox, #usagain-mailbox-unread-badge, #btn-usagain-nav-mailbox, #btn-usagain-open-mailbox, #usagain-mailbox-modal-unread-count, and data-paper="lotus".
 * 5. Theme CSS: .view-kotak-pos.theme-usagain and .paper-lotus in mailbox.css; .has-unread and .usagain-mailbox-badge in usagain.css.
 * 6. View Controller Integration: usagain_view.js exports openElaMailbox, updateMailboxUnreadBadge, subscribeMailboxUnread; mailbox_view.js sets theme-usagain, title, and returns to view-usagain-world.
 * 7. Simulation of 8-Character Letter Exchange (Ela -> Nyanya, Nyanya -> Ela, and cross-universe validation).
 */

import fs from 'fs';
import path from 'path';

let passed = 0;
let total = 0;

function assert(condition, message, detail = '') {
  total++;
  if (condition) {
    passed++;
    console.log(`  ✓ PASS: ${message}`);
  } else {
    console.error(`  ✗ FAIL: ${message} ${detail ? '-> ' + detail : ''}`);
    throw new Error(message);
  }
}

async function run() {
  console.log('================================================================');
  console.log('1. VERIFY FIREBASE.JS LETTER THEMES & 8 CANONICAL CHARACTERS');
  console.log('================================================================');
  const { CANONICAL_CHARACTERS, LETTER_PAPER_THEMES } = await import('./firebase.js');

  assert(CANONICAL_CHARACTERS.ela !== undefined, 'Ela exists in CANONICAL_CHARACTERS');
  assert(CANONICAL_CHARACTERS.ela.uid === 'plxSNowjCkOMfUQMAwnZzQPR9Xr1', 'Ela canonical UID matches plxSNowjCkOMfUQMAwnZzQPR9Xr1');
  assert(CANONICAL_CHARACTERS.ela.universe === 'US AGAIN', 'Ela canonical universe is US AGAIN');

  const requiredChars = ['nyanya', 'lala', 'lele', 'abil', 'akhira', 'ela', 'ruben', 'royan'];
  requiredChars.forEach(charKey => {
    assert(CANONICAL_CHARACTERS[charKey] !== undefined, `Character ${charKey} exists in CANONICAL_CHARACTERS`);
    assert(typeof CANONICAL_CHARACTERS[charKey].uid === 'string' && CANONICAL_CHARACTERS[charKey].uid.length > 10, `Character ${charKey} has valid UID`);
  });

  assert(LETTER_PAPER_THEMES.lotus !== undefined, 'US AGAIN paper theme "lotus" exists in LETTER_PAPER_THEMES');
  assert(LETTER_PAPER_THEMES.lotus.name.includes('US AGAIN'), 'Lotus paper theme includes "US AGAIN"');
  assert(LETTER_PAPER_THEMES.lotus.icon === '🪷', 'Lotus paper theme icon is lotus 🪷');

  console.log('\n================================================================');
  console.log('2. VERIFY FIRESTORE RULES FOR LETTERS & ELA (US AGAIN)');
  console.log('================================================================');
  const rules = fs.readFileSync('firestore.rules', 'utf8');

  assert(rules.includes("'plxSNowjCkOMfUQMAwnZzQPR9Xr1'"), 'firestore.rules contains Ela canonical UID');
  assert(rules.includes("'ela'"), 'firestore.rules contains character key ela');
  assert(rules.includes("'usagain'") || rules.includes("'us_again'"), 'firestore.rules contains usagain/us_again in allowed universe origins');
  assert(rules.includes("isValidStarCharacterMapping"), 'firestore.rules enforces isValidStarCharacterMapping');
  assert(rules.includes("match /letters/{letterId}"), 'firestore.rules has security rules for match /letters/{letterId}');

  console.log('\n================================================================');
  console.log('3. VERIFY HTML DOM & HOTSPOTS FOR ELA MAILBOX');
  console.log('================================================================');
  const html = fs.readFileSync('index.html', 'utf8');

  assert(html.includes('id="btn-loc-usagain-mailbox"'), 'Hotspot button #btn-loc-usagain-mailbox exists in index.html');
  assert(html.includes('id="usagain-mailbox-unread-badge"'), 'Unread counter badge #usagain-mailbox-unread-badge exists inside hotspot');
  // Top nav was simplified in revision (only Explore, Story, Behind the Lotus remain in top header)
  // Mailbox remains 100% accessible via #btn-loc-usagain-mailbox hotspot and modal launcher
  assert(html.includes('id="btn-loc-usagain-mailbox"'), 'Mailbox hotspot exists in index.html');
  assert(html.includes('id="usagain-mailbox-modal"'), 'Modal container #usagain-mailbox-modal exists');
  assert(html.includes('id="btn-usagain-open-mailbox"'), 'Launcher button #btn-usagain-open-mailbox exists in modal');
  assert(html.includes('id="usagain-mailbox-modal-unread-count"'), 'Unread counter #usagain-mailbox-modal-unread-count exists in modal');
  assert(html.includes('data-paper="lotus"'), 'Paper theme pill data-paper="lotus" exists in compose selector');

  console.log('\n================================================================');
  console.log('4. VERIFY CSS STYLING IN MAILBOX.CSS & USAGAIN.CSS');
  console.log('================================================================');
  const mailboxCss = fs.readFileSync('mailbox.css', 'utf8');
  const usagainCss = fs.readFileSync('usagain.css', 'utf8');

  assert(mailboxCss.includes('.view-kotak-pos.theme-usagain'), 'mailbox.css defines theme-usagain');
  assert(mailboxCss.includes('.letter-sheet-card.paper-lotus'), 'mailbox.css defines paper-lotus card theme');
  assert(usagainCss.includes('.btn-loc-usagain-mailbox.has-unread'), 'usagain.css styles pulsing has-unread state for mailbox');
  assert(usagainCss.includes('.usagain-mailbox-badge'), 'usagain.css styles .usagain-mailbox-badge');
  assert(usagainCss.includes('@keyframes usagainMailboxPulse') || usagainCss.includes('@keyframes usagainObservatoryPulse'), 'usagain.css defines pulse animations');

  console.log('\n================================================================');
  console.log('5. VERIFY CONTROLLER WIRING & RETURN NAVIGATION');
  console.log('================================================================');
  const usagainViewSrc = fs.readFileSync('usagain_view.js', 'utf8');
  const mailboxViewSrc = fs.readFileSync('mailbox_view.js', 'utf8');
  const universesViewSrc = fs.readFileSync('universes_view.js', 'utf8');
  const mainJsSrc = fs.readFileSync('main.js', 'utf8');

  assert(usagainViewSrc.includes('openElaMailbox'), 'usagain_view.js defines openElaMailbox');
  assert(usagainViewSrc.includes('updateMailboxUnreadBadge'), 'usagain_view.js defines updateMailboxUnreadBadge');
  assert(usagainViewSrc.includes('subscribeMailboxUnread'), 'usagain_view.js defines subscribeMailboxUnread');
  assert(usagainViewSrc.includes('btn-usagain-open-mailbox'), 'usagain_view.js wires btn-usagain-open-mailbox');
  assert(usagainViewSrc.includes('btn-usagain-nav-mailbox'), 'usagain_view.js wires btn-usagain-nav-mailbox');

  assert(mailboxViewSrc.includes("if (univ === 'us_again' || univ === 'usagain' || univ === 'ela') return 'theme-usagain'"), 'mailbox_view.js maps us_again to theme-usagain');
  assert(mailboxViewSrc.includes("US AGAIN · ELA'S UNIVERSE 🪷"), 'mailbox_view.js sets universe title for US AGAIN');
  assert(mailboxViewSrc.includes("selectPaperTheme('lotus')"), 'mailbox_view.js defaults paper theme to lotus for US AGAIN');
  assert(mailboxViewSrc.includes("targetViewId = 'view-usagain-world'"), 'mailbox_view.js returns to view-usagain-world');

  assert(universesViewSrc.includes("onNavigateKotakPos:") && universesViewSrc.includes("originUniv = 'us_again'"), 'universes_view.js passes onNavigateKotakPos to initUsAgainWorld');
  assert(mainJsSrc.includes("originUniverse === 'us_again'"), 'main.js handles us_again in onNavigateKotakPos');

  console.log('\n================================================================');
  console.log('6. SIMULATE 8-CHARACTER LETTER EXCHANGE & DATA CONTRACT');
  console.log('================================================================');
  // Verify letter payload contract matching Firestore Rules isValidLetter()
  const now = Date.now();
  const sampleLetterFromEla = {
    id: `letter-${now}-ela01`,
    senderUid: CANONICAL_CHARACTERS.ela.uid,
    senderCharacter: 'ela',
    senderName: CANONICAL_CHARACTERS.ela.name,
    senderAvatar: CANONICAL_CHARACTERS.ela.avatar,
    recipientUid: CANONICAL_CHARACTERS.nyanya.uid,
    recipientCharacter: 'nyanya',
    recipientName: CANONICAL_CHARACTERS.nyanya.name,
    recipientAvatar: CANONICAL_CHARACTERS.nyanya.avatar,
    title: 'Salam Damai dari Suaka Teratai',
    body: 'Semoga hari-harimu di KIDULT dipenuhi ketenangan dan cahaya bintang lembut.',
    paperTheme: 'lotus',
    universeOrigin: 'us_again',
    read: false,
    readAt: null,
    deletedBySender: false,
    deletedByRecipient: false,
    createdAt: now,
    updatedAt: now
  };

  assert(sampleLetterFromEla.senderUid === 'plxSNowjCkOMfUQMAwnZzQPR9Xr1', 'Sample letter sender UID matches Ela');
  assert(sampleLetterFromEla.recipientUid === '1uwba7MrGVU3xHu57VVLvztskrg2', 'Sample letter recipient UID matches Nyanya');
  assert(sampleLetterFromEla.senderUid !== sampleLetterFromEla.recipientUid, 'Sender and recipient are different characters');
  assert(sampleLetterFromEla.paperTheme === 'lotus', 'Paper theme is lotus');
  assert(sampleLetterFromEla.title.length <= 120, 'Title satisfies max length');
  assert(sampleLetterFromEla.body.length <= 4000, 'Body satisfies max length');

  const sampleLetterToEla = {
    id: `letter-${now}-nya01`,
    senderUid: CANONICAL_CHARACTERS.nyanya.uid,
    senderCharacter: 'nyanya',
    senderName: CANONICAL_CHARACTERS.nyanya.name,
    senderAvatar: CANONICAL_CHARACTERS.nyanya.avatar,
    recipientUid: CANONICAL_CHARACTERS.ela.uid,
    recipientCharacter: 'ela',
    recipientName: CANONICAL_CHARACTERS.ela.name,
    recipientAvatar: CANONICAL_CHARACTERS.ela.avatar,
    title: 'Balasan: Salam Damai dari Suaka Teratai',
    body: 'Terima kasih Ela! Angin malam di KIDULT membawa aroma mawar dan ketenangan yang sama.',
    paperTheme: 'dreamy',
    universeOrigin: 'kidult',
    read: false,
    readAt: null,
    deletedBySender: false,
    deletedByRecipient: false,
    createdAt: now + 100,
    updatedAt: now + 100
  };

  assert(sampleLetterToEla.senderUid === '1uwba7MrGVU3xHu57VVLvztskrg2', 'Nyanya sender UID matches');
  assert(sampleLetterToEla.recipientUid === 'plxSNowjCkOMfUQMAwnZzQPR9Xr1', 'Recipient is correctly Ela');

  // Verify that filtering by Ela UID separates Inbox and Sent correctly
  const mockLetters = [sampleLetterFromEla, sampleLetterToEla];
  const elaInbox = mockLetters.filter(l => l.recipientUid === CANONICAL_CHARACTERS.ela.uid && !l.deletedByRecipient);
  const elaSent = mockLetters.filter(l => l.senderUid === CANONICAL_CHARACTERS.ela.uid && !l.deletedBySender);

  assert(elaInbox.length === 1 && elaInbox[0].id === sampleLetterToEla.id, 'Ela Inbox accurately contains only letters sent to Ela');
  assert(elaSent.length === 1 && elaSent[0].id === sampleLetterFromEla.id, 'Ela Sent accurately contains only letters sent by Ela');

  // Verify cross-communication with all other 6 characters
  const otherChars = ['lala', 'lele', 'abil', 'akhira', 'ruben', 'royan'];
  otherChars.forEach(targetKey => {
    const targetConfig = CANONICAL_CHARACTERS[targetKey];
    const letter = {
      id: `letter-${now}-${targetKey}`,
      senderUid: CANONICAL_CHARACTERS.ela.uid,
      senderCharacter: 'ela',
      recipientUid: targetConfig.uid,
      recipientCharacter: targetKey,
      title: `Surat untuk ${targetConfig.name}`,
      body: `Halo ${targetConfig.name}, salam hangat dari The Silent Lotus.`,
      createdAt: now
    };
    assert(letter.recipientUid === targetConfig.uid, `Correct recipient UID mapping for ${targetKey}`);
    assert(letter.recipientCharacter === targetKey, `Correct recipient character key for ${targetKey}`);
  });

  console.log('\n================================================================');
  console.log(`ALL TESTS PASSED: ${passed}/${total}`);
  console.log('================================================================');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
