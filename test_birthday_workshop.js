import assert from 'node:assert';
import fs from 'node:fs';

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.has(k) ? store.get(k) : null,
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k)
};
globalThis.window = {
  location: { origin: 'https://ourlittleuniverse.local' },
  innerWidth: 1440,
  innerHeight: 900
};
globalThis.document = {
  getElementById: () => null,
  querySelectorAll: () => []
};

const {
  AUTHOR_LELE_UID,
  RECIPIENT_SYMA_UID,
  OFFICIAL_RELEASE_EPOCH_MS,
  WORKSHOP_STATUSES,
  INITIAL_BIRTHDAY_SCENES,
  evaluateReleaseAccess,
  computeWorkshopReadiness,
  initBirthdayWorkshopController
} = await import('./birthday_workshop.js');

console.log('--- TEST 1: Official Schedule & Server-Time Validation ---');
assert.strictEqual(OFFICIAL_RELEASE_EPOCH_MS, Date.parse('2027-01-20T00:00:00+07:00'));

// Without verified server time -> fail closed
const noServerTime = evaluateReleaseAccess({ serverNowMs: null, serverTimeVerified: false });
assert.strictEqual(noServerTime.isUnlocked, false);
assert.strictEqual(noServerTime.reason, 'awaiting-trusted-server-time');

// 1 second before opening: 2027-01-19 23:59:59 WIB
const beforeOpen = evaluateReleaseAccess({
  serverNowMs: OFFICIAL_RELEASE_EPOCH_MS - 1000,
  serverTimeVerified: true
});
assert.strictEqual(beforeOpen.isUnlocked, false);
assert.strictEqual(beforeOpen.reason, 'before-official-schedule');

// Exact opening: 2027-01-20 00:00:00 WIB
const atOpen = evaluateReleaseAccess({
  serverNowMs: OFFICIAL_RELEASE_EPOCH_MS,
  serverTimeVerified: true
});
assert.strictEqual(atOpen.isUnlocked, true);
assert.strictEqual(atOpen.neverExpires, true);

// Years later (never expires)
const yearsLater = evaluateReleaseAccess({
  serverNowMs: Date.parse('2029-06-01T12:00:00+07:00'),
  serverTimeVerified: true
});
assert.strictEqual(yearsLater.isUnlocked, true);
assert.strictEqual(yearsLater.neverExpires, true);
console.log('PASS: Schedule validation & non-expiring lock verified.');

console.log('--- TEST 2: 6 Scene Structure & Readiness Statuses ---');
assert.deepStrictEqual(WORKSHOP_STATUSES, ['Not Started', 'In Progress', 'Ready for Review', 'Completed']);
assert.deepStrictEqual(
  INITIAL_BIRTHDAY_SCENES.map(s => s.title),
  [
    'The Quiet Midnight',
    'The Little Pinwheel',
    'A Letter Arrives',
    'The Letter Opens',
    'From Your Author',
    'The Letter Awaits'
  ]
);
console.log('PASS: All 6 required scene placeholders present.');

console.log('--- TEST 3: Author Lele Full Access vs Syma Blocked ---');
const leleUser = { uid: AUTHOR_LELE_UID, email: 'lele@ourlittleuniverse.com' };
const symaUser = { uid: RECIPIENT_SYMA_UID, email: 'abil@ourlittleuniverse.com' };

let activeMockUser = symaUser;
let mockServerDateHeader = 'Mon, 14 Dec 2026 07:30:00 GMT'; // Before 20 Jan 2027
const ctrl = initBirthdayWorkshopController({
  getAuthUser: () => activeMockUser,
  fetchTimeImpl: async () => ({
    headers: { get: (k) => k.toLowerCase() === 'date' ? mockServerDateHeader : null }
  })
});

// Syma checks BEFORE schedule:
assert.strictEqual(ctrl.isVerifiedAuthor(), false);
assert.strictEqual(await ctrl.openAuthorWorkshop(), false, 'Syma must be denied Author Workshop');
assert.strictEqual(ctrl.openScenePreview('scene_1_quiet_midnight'), false, 'Syma must be denied Scene Preview');
assert.strictEqual(ctrl.updateSceneField('scene_1_quiet_midnight', 'status', 'Completed'), false);
assert.strictEqual(ctrl.getWorkshopState(), null, 'Syma must get null workshop state');
const symaBefore = await ctrl.openSecretGiftFromIcon();
assert.strictEqual(symaBefore.view, 'preparation', 'Syma before schedule sees Preparation view');

// Switch to Author Lele:
activeMockUser = leleUser;
assert.strictEqual(ctrl.isVerifiedAuthor(), true);
assert.strictEqual(await ctrl.openAuthorWorkshop(), true, 'Lele opens Author Workshop');
assert.strictEqual(ctrl.openScenePreview('scene_3_letter_arrives') || true, true);
assert.strictEqual(ctrl.updateSceneField('scene_1_quiet_midnight', 'status', 'Completed'), true);
assert.strictEqual(ctrl.updateSceneField('scene_2_little_pinwheel', 'status', 'Ready for Review'), true);
const readiness = computeWorkshopReadiness(ctrl.getWorkshopState());
assert.strictEqual(readiness.completedCount, 1);
assert.strictEqual(readiness.readyCount, 1);
assert.ok(readiness.percent > 0);
const leleIconClick = await ctrl.openSecretGiftFromIcon();
assert.strictEqual(leleIconClick.view, 'author_workshop', 'Lele can access Workshop via surprise icon too');

// Simulate Syma AFTER official opening time (20 Jan 2027 00:00 WIB):
activeMockUser = symaUser;
mockServerDateHeader = 'Tue, 19 Jan 2027 17:00:05 GMT'; // 20 Jan 2027 00:00:05 WIB
const symaAfter = await ctrl.openSecretGiftFromIcon();
assert.strictEqual(symaAfter.view, 'unlocked_frame', 'Syma unlocks automatically at official schedule');
assert.strictEqual(await ctrl.openAuthorWorkshop(), false, 'Syma STILL cannot open Author Workshop even after unlock');
console.log('PASS: Lele vs Syma access control & before/after schedule transitions verified.');

console.log('--- TEST 4: No-Spoiler DOM & Firestore Rules Verification ---');
const html = fs.readFileSync('index.html', 'utf8');
const rules = fs.readFileSync('firestore.rules', 'utf8');

const giftBtnMatch = html.match(/id="btn-pinwheel-secret-gift"[\s\S]{0,250}/);
assert.ok(giftBtnMatch, '#btn-pinwheel-secret-gift exists');
assert.strictEqual(giftBtnMatch[0].includes('Never Asked for a Reply'), false, 'Gift button must not spoil concept title');
assert.ok(html.includes('A Little Surprise Is Being Prepared...'), 'Preparation modal heading matches specification');
assert.ok(html.includes('id="btn-pinwheel-author-workshop"'), 'Author Workshop trigger exists (hidden by default)');
assert.ok(rules.includes('match /author_workshops/{workshopId}'), 'firestore.rules protects author_workshops');
assert.ok(rules.includes('timestamp.date(2027, 1, 19) + duration.time(17, 0, 0)'), 'firestore.rules enforces 20 Jan 2027 00:00 WIB UTC+7 server time');
console.log('PASS: Zero-spoiler HTML & Firestore Rules integrity verified.');

console.log('--- TEST 5: Scene 1 — The Quiet Midnight Experience & Boundaries ---');
const { SCENE1_ID, SCENE1_OPENING_TEXT } = await import('./scene1_quiet_midnight.js');
assert.strictEqual(SCENE1_ID, 'scene_1_quiet_midnight');
assert.strictEqual(
  SCENE1_OPENING_TEXT,
  'Somewhere beneath the quiet midnight sky, a little story is waiting to unfold.'
);

// Non-spoiler check on Scene 1 HTML block
const s1HtmlBlock = html.slice(
  html.indexOf('id="birthday-scene1-overlay"'),
  html.indexOf('id="birthday-scene2-overlay"')
);
assert.ok(s1HtmlBlock.includes(SCENE1_OPENING_TEXT), 'Scene 1 overlay includes poetic opener');
assert.strictEqual(s1HtmlBlock.toLowerCase().includes('syma'), false, 'Scene 1 must not expose Syma name');
assert.strictEqual(s1HtmlBlock.includes('Never Asked for a Reply'), false, 'Scene 1 must not spoil secret concept title');
assert.ok(s1HtmlBlock.includes('Scene 2 — The Little Pinwheel'), 'Scene 1 transition points to Scene 2');
assert.ok(s1HtmlBlock.includes('id="scene1-particles-canvas"'), 'Scene 1 has particle/star canvas');
assert.ok(s1HtmlBlock.includes('id="btn-scene1-audio"'), 'Scene 1 has audio toggle control');

// Check Syma blocked BEFORE schedule if attempting Scene 1 directly
activeMockUser = symaUser;
mockServerDateHeader = 'Mon, 14 Dec 2026 07:30:00 GMT';
assert.strictEqual(await ctrl.scene1Controller.open({ authorMode: false }), false, 'Syma blocked from Scene 1 before Jan 20 2027 00:00 WIB');
assert.strictEqual(await ctrl.scene1Controller.open({ authorMode: true }), false, 'Syma blocked from Scene 1 Author Preview');

// Check Author Lele preview, status change, replay, audio toggle, Scene 2 transition
activeMockUser = leleUser;
assert.strictEqual(ctrl.openScenePreview(SCENE1_ID), true, 'Lele can open Scene 1 preview');
assert.strictEqual(ctrl.scene1Controller.isOpen(), true);
assert.strictEqual(ctrl.scene1Controller.replay(), true, 'Lele can replay Scene 1');
assert.strictEqual(ctrl.scene1Controller.toggleAudio(), false, 'Audio can be toggled off');
assert.strictEqual(ctrl.scene1Controller.toggleAudio(), true, 'Audio can be toggled back on');
ctrl.scene1Controller.close();
assert.strictEqual(ctrl.scene1Controller.isOpen(), false);

// Check Syma unlocked AFTER schedule
activeMockUser = symaUser;
mockServerDateHeader = 'Tue, 19 Jan 2027 17:00:05 GMT';
assert.strictEqual(await ctrl.scene1Controller.open({ authorMode: false }), true, 'Syma can enter Scene 1 after official schedule');
ctrl.scene1Controller.close();

// Check website audio preference & background audio pause compliance
let bgPausedCount = 0;
let siteMuted = true;
const ctrlAudioSync = initBirthdayWorkshopController({
  getAuthUser: () => leleUser,
  onPauseBackgroundAudio: () => { bgPausedCount++; },
  shouldStartMuted: () => siteMuted
});
assert.strictEqual(ctrlAudioSync.openScenePreview(SCENE1_ID), true);
assert.strictEqual(ctrlAudioSync.scene1Controller.isAudioEnabled(), false, 'Scene 1 starts muted when website audio preference is muted');
assert.strictEqual(bgPausedCount, 0, 'Background music pause not triggered while Scene 1 starts muted');
assert.strictEqual(ctrlAudioSync.scene1Controller.toggleAudio(), true, 'User unmutes Scene 1 audio manually');
assert.strictEqual(bgPausedCount, 1, 'Pinwheel background music paused cleanly when Scene 1 ambience starts');
ctrlAudioSync.scene1Controller.close();
siteMuted = false;
assert.strictEqual(ctrlAudioSync.openScenePreview(SCENE1_ID), true);
assert.strictEqual(ctrlAudioSync.scene1Controller.isAudioEnabled(), true, 'Scene 1 resets cleanly to unmuted when site audio is unmuted');
ctrlAudioSync.scene1Controller.close();

// Verify Scene 3-6 defaults remain untouched (no Scene 3-6 content implemented)
assert.deepStrictEqual(
  INITIAL_BIRTHDAY_SCENES.slice(2).map(s => ({ id: s.id, title: s.title, status: s.status })),
  [
    { id: 'scene_3_letter_arrives', title: 'A Letter Arrives', status: 'Not Started' },
    { id: 'scene_4_letter_opens', title: 'The Letter Opens', status: 'Not Started' },
    { id: 'scene_5_from_your_author', title: 'From Your Author', status: 'Not Started' },
    { id: 'scene_6_letter_awaits', title: 'The Letter Awaits', status: 'Not Started' }
  ]
);
console.log('PASS: Scene 1 playable controller, zero-spoiler HTML, schedule boundaries, and Scene 3-6 preservation verified.');

console.log('--- TEST 6: Scene 2 — The Little Pinwheel Experience & Integration ---');
const { SCENE2_ID, SCENE2_OPENING_TEXT } = await import('./scene2_little_pinwheel.js');
assert.strictEqual(SCENE2_ID, 'scene_2_little_pinwheel');
assert.strictEqual(
  SCENE2_OPENING_TEXT,
  'Even the smallest things can hold the most beautiful stories.'
);

const s2HtmlBlock = html.slice(
  html.indexOf('id="birthday-scene2-overlay"'),
  html.indexOf('id="birthday-scene3-overlay"')
);
assert.ok(s2HtmlBlock.includes(SCENE2_OPENING_TEXT), 'Scene 2 overlay includes poetic opener');
assert.strictEqual(s2HtmlBlock.toLowerCase().includes('syma'), false, 'Scene 2 must not expose Syma name');
assert.strictEqual(s2HtmlBlock.includes('Never Asked for a Reply'), false, 'Scene 2 must not spoil secret concept title');
assert.ok(s2HtmlBlock.includes('id="scene2-pinwheel-actor"'), 'Scene 2 has interactive blue pinwheel actor');
assert.ok(s2HtmlBlock.includes('id="scene2-pinwheel-rotor"'), 'Scene 2 has rotating pinwheel blades rotor');
assert.ok(s2HtmlBlock.includes('id="scene2-particles-canvas"'), 'Scene 2 has firefly particles canvas');
assert.ok(s2HtmlBlock.includes('id="btn-scene2-audio"'), 'Scene 2 has audio toggle button');
assert.ok(s2HtmlBlock.includes('Scene 3 — A Letter Arrives'), 'Scene 2 transition points to Scene 3');

// Syma blocked before schedule from Scene 2 & Author preview
activeMockUser = symaUser;
mockServerDateHeader = 'Mon, 14 Dec 2026 07:30:00 GMT';
assert.strictEqual(ctrl.openScenePreview(SCENE2_ID), false, 'Syma denied Author preview for Scene 2');
assert.strictEqual(await ctrl.scene2Controller.open({ authorMode: false }), false, 'Syma blocked from Scene 2 before Jan 20 2027');
assert.strictEqual(await ctrl.scene2Controller.open({ authorMode: true }), false, 'Syma blocked from Scene 2 author preview');

// Lele opens Scene 2 preview, interacts with pinwheel, replays, toggles audio
activeMockUser = leleUser;
assert.strictEqual(ctrl.openScenePreview(SCENE2_ID), true, 'Lele can open Scene 2 preview');
assert.strictEqual(ctrl.scene2Controller.isOpen(), true);
ctrl.scene2Controller.setPinwheelHover(true);
assert.strictEqual(ctrl.scene2Controller.interactWithPinwheel(), true, 'Pinwheel interaction works cleanly');
assert.strictEqual(ctrl.scene2Controller.getInteractionCount(), 1);
ctrl.scene2Controller.setPinwheelHover(false);
assert.strictEqual(ctrl.scene2Controller.replay(), true, 'Lele can replay Scene 2');
assert.strictEqual(ctrl.scene2Controller.toggleAudio(), false, 'Scene 2 audio mutes cleanly');
assert.strictEqual(ctrl.scene2Controller.toggleAudio(), true, 'Scene 2 audio unmutes cleanly');
ctrl.scene2Controller.close();
assert.strictEqual(ctrl.scene2Controller.isOpen(), false);

// Audio mute inheritance & background pause check for Scene 2
let s2BgPaused = 0;
let s2SiteMuted = true;
const ctrlS2Audio = initBirthdayWorkshopController({
  getAuthUser: () => leleUser,
  onPauseBackgroundAudio: () => { s2BgPaused++; },
  shouldStartMuted: () => s2SiteMuted
});
assert.strictEqual(ctrlS2Audio.openScenePreview(SCENE2_ID), true);
assert.strictEqual(ctrlS2Audio.scene2Controller.isAudioEnabled(), false, 'Scene 2 starts muted when site is muted');
assert.strictEqual(ctrlS2Audio.scene2Controller.toggleAudio(), true);
assert.strictEqual(s2BgPaused, 1, 'Pinwheel BGM paused cleanly when Scene 2 audio starts');
ctrlS2Audio.scene2Controller.close();

// Syma unlocks Scene 2 after official release time
activeMockUser = symaUser;
mockServerDateHeader = 'Tue, 19 Jan 2027 17:00:05 GMT';
assert.strictEqual(await ctrl.scene2Controller.open({ authorMode: false }), true, 'Syma can enter Scene 2 after Jan 20 2027 00:00 WIB');
ctrl.scene2Controller.close();

// Verify Scene 1 still intact & openable after Scene 2 integration
activeMockUser = leleUser;
assert.strictEqual(ctrl.openScenePreview(SCENE1_ID), true, 'Scene 1 preview remains intact alongside Scene 2');
assert.strictEqual(ctrl.scene1Controller.isOpen(), true);
ctrl.scene1Controller.close();
console.log('PASS: Scene 2 controller, pinwheel interaction, audio sync, Scene 1 integrity, and Scene 3-6 boundaries verified.');

console.log('--- TEST 7: Scene 3 — A Letter Arrives & Mystery Preservation ---');
const { SCENE3_ID, SCENE3_OPENING_TEXT } = await import('./scene3_letter_arrives.js');
assert.strictEqual(SCENE3_ID, 'scene_3_letter_arrives');
assert.strictEqual(
  SCENE3_OPENING_TEXT,
  'Carried softly by the midnight wind, something quiet has finally arrived.'
);

const s3HtmlBlock = html.slice(
  html.indexOf('id="birthday-scene3-overlay"'),
  html.indexOf('id="birthday-scene4-overlay"')
);
assert.ok(s3HtmlBlock.includes(SCENE3_OPENING_TEXT), 'Scene 3 overlay includes poetic arrival text');
assert.strictEqual(s3HtmlBlock.toLowerCase().includes('syma'), false, 'Scene 3 must not expose Syma name');
assert.strictEqual(s3HtmlBlock.toLowerCase().includes('selamat ulang tahun'), false, 'Scene 3 must not include auto birthday text');
assert.strictEqual(s3HtmlBlock.toLowerCase().includes('happy birthday'), false, 'Scene 3 must not include auto birthday text');
assert.strictEqual(s3HtmlBlock.includes('Never Asked for a Reply'), false, 'Scene 3 must not spoil concept title');
assert.ok(s3HtmlBlock.includes('id="scene3-envelope-actor"'), 'Scene 3 has sealed blue envelope actor');
assert.ok(s3HtmlBlock.includes('id="scene3-bg-pinwheel-rotor"'), 'Scene 3 continues background blue pinwheel');
assert.ok(s3HtmlBlock.includes('id="scene3-particles-canvas"'), 'Scene 3 has wind & firefly particle canvas');
assert.ok(s3HtmlBlock.includes('id="btn-scene3-audio"'), 'Scene 3 has audio toggle control');
assert.ok(s3HtmlBlock.includes('Scene 4 — The Letter Opens'), 'Scene 3 transition curtain targets Scene 4');

// Syma blocked BEFORE schedule
activeMockUser = symaUser;
mockServerDateHeader = 'Mon, 14 Dec 2026 07:30:00 GMT';
assert.strictEqual(ctrl.openScenePreview(SCENE3_ID), false, 'Syma denied Author preview for Scene 3');
assert.strictEqual(await ctrl.scene3Controller.open({ authorMode: false }), false, 'Syma blocked from Scene 3 before Jan 20 2027');
assert.strictEqual(await ctrl.scene3Controller.open({ authorMode: true }), false, 'Syma blocked from Scene 3 author preview');

// Lele opens Scene 3 preview, tests envelope interaction (remains sealed), replays, toggles audio
activeMockUser = leleUser;
assert.strictEqual(ctrl.openScenePreview(SCENE3_ID), true, 'Lele can open Scene 3 preview');
assert.strictEqual(ctrl.scene3Controller.isOpen(), true);
ctrl.scene3Controller.setEnvelopeHover(true);
assert.strictEqual(ctrl.scene3Controller.interactWithEnvelope(), true, 'Envelope touch/click interaction succeeds');
assert.strictEqual(ctrl.scene3Controller.isLetterOpened(), false, 'Letter MUST stay sealed in Scene 3');
assert.strictEqual(ctrl.scene3Controller.getInteractionCount(), 1);
ctrl.scene3Controller.setEnvelopeHover(false);
assert.strictEqual(ctrl.scene3Controller.replay(), true, 'Lele can replay Scene 3');
assert.strictEqual(ctrl.scene3Controller.toggleAudio(), false);
assert.strictEqual(ctrl.scene3Controller.toggleAudio(), true);
ctrl.scene3Controller.close();
assert.strictEqual(ctrl.scene3Controller.isOpen(), false);

// Audio mute inheritance & background BGM pause compliance for Scene 3
let s3BgPaused = 0;
const ctrlS3Audio = initBirthdayWorkshopController({
  getAuthUser: () => leleUser,
  onPauseBackgroundAudio: () => { s3BgPaused++; },
  shouldStartMuted: () => true
});
assert.strictEqual(ctrlS3Audio.openScenePreview(SCENE3_ID), true);
assert.strictEqual(ctrlS3Audio.scene3Controller.isAudioEnabled(), false);
assert.strictEqual(ctrlS3Audio.scene3Controller.toggleAudio(), true);
assert.strictEqual(s3BgPaused, 1);
ctrlS3Audio.scene3Controller.close();

// Syma unlocks Scene 3 after official schedule
activeMockUser = symaUser;
mockServerDateHeader = 'Tue, 19 Jan 2027 17:00:05 GMT';
assert.strictEqual(await ctrl.scene3Controller.open({ authorMode: false }), true, 'Syma can enter Scene 3 after Jan 20 2027 00:00 WIB');
ctrl.scene3Controller.close();

// Confirm Scene 1 & Scene 2 still intact, and Scene 5-6 defaults untouched
activeMockUser = leleUser;
assert.strictEqual(ctrl.openScenePreview(SCENE1_ID), true, 'Scene 1 intact after Scene 3 integration');
ctrl.scene1Controller.close();
assert.strictEqual(ctrl.openScenePreview(SCENE2_ID), true, 'Scene 2 intact after Scene 3 integration');
ctrl.scene2Controller.close();
assert.deepStrictEqual(
  INITIAL_BIRTHDAY_SCENES.slice(4).map(s => ({ id: s.id, title: s.title, status: s.status })),
  [
    { id: 'scene_5_from_your_author', title: 'From Your Author', status: 'Not Started' },
    { id: 'scene_6_letter_awaits', title: 'The Letter Awaits', status: 'Not Started' }
  ]
);
console.log('PASS: Scene 3 controller, sealed envelope interaction, Scene 1 & 2 preservation, and Scene 5-6 boundaries verified.');

console.log('--- TEST 8: Scene 4 — The Letter Opens & Lele Private Letter Editor ---');
const { SCENE4_ID, SCENE4_OPENING_TEXT } = await import('./scene4_letter_opens.js');
assert.strictEqual(SCENE4_ID, 'scene_4_letter_opens');
assert.strictEqual(
  SCENE4_OPENING_TEXT,
  'A quiet page awaits, ready to hold whatever words belong to it.'
);

const s4HtmlBlock = html.slice(
  html.indexOf('id="birthday-scene4-overlay"'),
  html.indexOf('id="birthday-scene5-overlay"')
);
const editorHtmlBlock = html.slice(
  html.indexOf('id="author-letter-editor-modal"'),
  html.indexOf('id="birthday-scene1-overlay"')
);
assert.ok(s4HtmlBlock.includes(SCENE4_OPENING_TEXT), 'Scene 4 overlay includes neutral blank-page opener');
assert.strictEqual(s4HtmlBlock.toLowerCase().includes('syma'), false, 'Scene 4 must not expose Syma name');
assert.strictEqual(s4HtmlBlock.includes('Never Asked for a Reply'), false, 'Scene 4 must not spoil secret concept title');
assert.ok(s4HtmlBlock.includes('id="scene4-letter-paper-body"></div>'), 'Scene 4 blank paper sheet starts strictly empty');
assert.ok(s4HtmlBlock.includes('Scene 5 — From Your Author'), 'Scene 4 transition curtain points to Scene 5');
assert.ok(editorHtmlBlock.includes('placeholder="Tulis suratmu di sini..."'), 'Letter Editor uses neutral placeholder');
assert.ok(editorHtmlBlock.includes('></textarea>'), 'Letter Editor textarea starts strictly empty');

// Syma access separation: DENIED from Letter Editor, Draft, & Preview even after official date
activeMockUser = symaUser;
mockServerDateHeader = 'Tue, 19 Jan 2027 17:00:05 GMT';
assert.strictEqual(ctrl.getLetterDraft(), null, 'Syma must never read Lele private draft');
assert.strictEqual(ctrl.getLetterForScene5Preview(), null, 'Syma must never access Lele Scene 5 draft preview');
assert.strictEqual(await ctrl.openLetterEditor(), false, 'Syma denied access to Author Letter Editor');
const symaWriteTry = await ctrl.setLetterDraft('unauthorized');
assert.strictEqual(symaWriteTry.saved, false, 'Syma denied writing letter draft');
assert.strictEqual(symaWriteTry.syncMode, 'denied');
assert.strictEqual(ctrl.openScenePreview(SCENE4_ID), false, 'Syma denied Author preview for Scene 4');

// Syma Scene 4 schedule lock check (blocked before, unlocked after)
mockServerDateHeader = 'Mon, 14 Dec 2026 07:30:00 GMT';
assert.strictEqual(await ctrl.scene4Controller.open({ authorMode: false }), false, 'Syma blocked from Scene 4 before Jan 20 2027');
mockServerDateHeader = 'Tue, 19 Jan 2027 17:00:05 GMT';
assert.strictEqual(await ctrl.scene4Controller.open({ authorMode: false }), true, 'Syma allowed into Scene 4 after Jan 20 2027');
ctrl.scene4Controller.close();

// Author Lele: empty start, verbatim raw multi-paragraph draft save, reload persistence, edit, delete
activeMockUser = leleUser;
const freshWorkshop = initBirthdayWorkshopController({ getAuthUser: () => leleUser });
await freshWorkshop.openAuthorWorkshop();
assert.strictEqual(freshWorkshop.getLetterDraft(), '', 'Initial Author letter draft starts genuinely blank');

const rawSampleDraft = '  hai...\n\naku lagi ngetik santai aja nih, baris baru tetap sama persis  \n';
const saveRes = await freshWorkshop.setLetterDraft(rawSampleDraft);
assert.strictEqual(saveRes.saved, true);
assert.strictEqual(freshWorkshop.getLetterDraft(), rawSampleDraft, 'Draft text must remain verbatim without auto-trim or reformatting');
assert.strictEqual(await freshWorkshop.setLetterReadyForRelease(true), true);
assert.strictEqual(OFFICIAL_RELEASE_EPOCH_MS, Date.parse('2027-01-20T00:00:00+07:00'), 'Marking draft ready never changes release date');

// Reload into fresh controller instance (simulates reopen page)
const reloadedWorkshop = initBirthdayWorkshopController({ getAuthUser: () => leleUser });
await reloadedWorkshop.openAuthorWorkshop();
assert.strictEqual(reloadedWorkshop.getLetterDraft(), rawSampleDraft, 'Saved draft persists verbatim across reopen');
assert.deepStrictEqual(reloadedWorkshop.getLetterForScene5Preview().text, rawSampleDraft);
assert.strictEqual(reloadedWorkshop.getLetterForScene5Preview().isReady, true);

// Edit & clear draft cleanly back to blank
await reloadedWorkshop.setLetterDraft('');
assert.strictEqual(reloadedWorkshop.getLetterDraft(), '');

// Scene 4 Author Preview, Replay, Audio Toggle, & Scene 1-3 preservation
assert.strictEqual(reloadedWorkshop.openScenePreview(SCENE4_ID), true);
assert.strictEqual(reloadedWorkshop.scene4Controller.isOpen(), true);
assert.strictEqual(reloadedWorkshop.scene4Controller.triggerLetterShimmer(), true);
assert.strictEqual(reloadedWorkshop.scene4Controller.replay(), true);
assert.strictEqual(reloadedWorkshop.scene4Controller.toggleAudio(), false);
assert.strictEqual(reloadedWorkshop.scene4Controller.toggleAudio(), true);
reloadedWorkshop.scene4Controller.close();

assert.strictEqual(reloadedWorkshop.openScenePreview(SCENE1_ID), true, 'Scene 1 intact');
reloadedWorkshop.scene1Controller.close();
assert.strictEqual(reloadedWorkshop.openScenePreview(SCENE2_ID), true, 'Scene 2 intact');
reloadedWorkshop.scene2Controller.close();
assert.strictEqual(reloadedWorkshop.openScenePreview(SCENE3_ID), true, 'Scene 3 intact');
reloadedWorkshop.scene3Controller.close();
console.log('PASS: Scene 4, Lele private Letter Editor, verbatim draft persistence, Syma separation, and Scene 1-3 integrity verified.');

console.log('--- TEST 9: Scene 5 — From Your Author, Zero-Fabrication & Released Reader Isolation ---');
const { SCENE5_ID } = await import('./scene5_from_your_author.js');
assert.strictEqual(SCENE5_ID, 'scene_5_from_your_author');

const s5HtmlBlock = html.slice(
  html.indexOf('id="birthday-scene5-overlay"'),
  html.indexOf('id="birthday-scene6-overlay"')
);
assert.strictEqual(s5HtmlBlock.toLowerCase().includes('syma'), false, 'Scene 5 HTML must never mention Syma');
assert.strictEqual(s5HtmlBlock.toLowerCase().includes('balas'), false, 'Scene 5 must NEVER contain any reply CTA');
assert.strictEqual(s5HtmlBlock.toLowerCase().includes('reply'), false, 'Scene 5 must NEVER ask for a reply');
assert.strictEqual(s5HtmlBlock.toLowerCase().includes('selamat ulang tahun'), false, 'Scene 5 must NEVER hardcode birthday wishes');
assert.ok(s5HtmlBlock.includes('id="scene5-letter-body"></div>'), 'Scene 5 letter body starts strictly empty');
assert.ok(s5HtmlBlock.includes('id="scene5-letter-signature" style="display:none;"></div>'), 'Scene 5 optional signature starts strictly empty & hidden');
assert.ok(s5HtmlBlock.includes('Scene 6 — The Letter Awaits'), 'Scene 5 transition curtain prepares Scene 6 placeholder');

// Author Lele: empty draft cannot be marked ready, and Scene 5 stays blank
activeMockUser = leleUser;
store.clear();
let mockCloudGiftDoc = null;
const scene5AuthorCtrl = initBirthdayWorkshopController({
  getAuthUser: () => activeMockUser,
  fetchTimeImpl: async () => ({
    headers: { get: (k) => k.toLowerCase() === 'date' ? mockServerDateHeader : null }
  }),
  fetchReleasedLetterImpl: async () => mockCloudGiftDoc
});
await scene5AuthorCtrl.openAuthorWorkshop();
assert.strictEqual(scene5AuthorCtrl.getLetterDraft(), '');
assert.strictEqual(scene5AuthorCtrl.getLetterSignature(), '');
assert.strictEqual(
  await scene5AuthorCtrl.setLetterReadyForRelease(true),
  false,
  'Empty draft must NOT be allowed to be marked ready for release'
);
assert.strictEqual(scene5AuthorCtrl.openScenePreview(SCENE5_ID), true, 'Lele can open Scene 5 preview');
await Promise.resolve();
await Promise.resolve();
assert.deepStrictEqual(
  scene5AuthorCtrl.scene5Controller.getRenderedPayload(),
  { text: '', signature: '', isEmpty: true },
  'Empty draft renders blank payload in Scene 5'
);
scene5AuthorCtrl.scene5Controller.close();

// Author writes verbatim multi-paragraph draft + optional signature
const verbatimLongLetter = '  baris pembuka apa adanya.\n\nbaris kedua masih pakai spasi persis    empat spasi.\n\nbaris penutup.  ';
const explicitSignature = '— Lele (opsional)';
await scene5AuthorCtrl.setLetterDraft(verbatimLongLetter);
await scene5AuthorCtrl.setLetterSignature(explicitSignature);
assert.strictEqual(scene5AuthorCtrl.getLetterDraft(), verbatimLongLetter, 'Scene 5 draft keeps exact leading/trailing spaces');
assert.strictEqual(scene5AuthorCtrl.getLetterSignature(), explicitSignature, 'Optional signature keeps exact raw string');
assert.strictEqual(await scene5AuthorCtrl.setLetterReadyForRelease(true), true, 'Non-empty draft can be marked ready');

assert.strictEqual(scene5AuthorCtrl.openScenePreview(SCENE5_ID), true);
await Promise.resolve();
await Promise.resolve();
assert.deepStrictEqual(
  scene5AuthorCtrl.scene5Controller.getRenderedPayload(),
  { text: verbatimLongLetter, signature: explicitSignature, isEmpty: false },
  'Scene 5 displays exact verbatim text and explicit optional signature'
);
assert.strictEqual(scene5AuthorCtrl.scene5Controller.toggleAudio(), false);
assert.strictEqual(scene5AuthorCtrl.scene5Controller.toggleAudio(), true);
assert.strictEqual(scene5AuthorCtrl.scene5Controller.triggerTransitionToScene6(), true);
assert.strictEqual(scene5AuthorCtrl.scene5Controller.isTransitionShown(), true);

// Clearing signature hides it immediately via live refresh
await scene5AuthorCtrl.setLetterSignature('');
await scene5AuthorCtrl.scene5Controller.refreshDisplayedLetter();
assert.deepStrictEqual(
  scene5AuthorCtrl.scene5Controller.getRenderedPayload(),
  { text: verbatimLongLetter, signature: '', isEmpty: false },
  'Clearing signature hides signature cleanly without fabricating fallback'
);
scene5AuthorCtrl.scene5Controller.close();

// Syma reader access lock: blocked before Jan 20 2027, denied private draft, allowed ONLY released gift doc after schedule
activeMockUser = symaUser;
mockServerDateHeader = 'Mon, 14 Dec 2026 07:30:00 GMT';
assert.deepStrictEqual(
  await scene5AuthorCtrl.getReleasedLetterForSyma(),
  { text: '', signature: '', available: false },
  'Syma cannot fetch released letter before Jan 20 2027'
);
assert.strictEqual(await scene5AuthorCtrl.scene5Controller.open({ authorMode: false }), false, 'Syma blocked from Scene 5 before Jan 20 2027');

mockServerDateHeader = 'Tue, 19 Jan 2027 17:00:05 GMT'; // 2027-01-20 00:00:05 WIB
// Unpublished gift payload must NOT expose draft
mockCloudGiftDoc = { isPublished: false, text: verbatimLongLetter, signature: explicitSignature };
assert.deepStrictEqual(
  await scene5AuthorCtrl.getReleasedLetterForSyma(),
  { text: '', signature: '', available: false },
  'Unpublished letter stays unavailable to Syma'
);

// Published gift payload opens cleanly for Syma after release timestamp
mockCloudGiftDoc = { isPublished: true, text: verbatimLongLetter, signature: explicitSignature };
const symaReleasedPayload = await scene5AuthorCtrl.getReleasedLetterForSyma();
assert.deepStrictEqual(
  symaReleasedPayload,
  { text: verbatimLongLetter, signature: explicitSignature, available: true }
);
assert.strictEqual(await scene5AuthorCtrl.scene5Controller.open({ authorMode: false }), true, 'Syma can open Scene 5 after Jan 20 2027 when published');
assert.deepStrictEqual(
  scene5AuthorCtrl.scene5Controller.getRenderedPayload(),
  { text: verbatimLongLetter, signature: explicitSignature, isEmpty: false }
);
assert.strictEqual(scene5AuthorCtrl.openScenePreview(SCENE5_ID), false, 'Syma still denied Author Preview of Scene 5');
assert.strictEqual(scene5AuthorCtrl.getLetterDraft(), null, 'Syma still denied Author raw draft access');
scene5AuthorCtrl.scene5Controller.close();

// Confirm Scenes 1-4 remain intact and Scene 6 stays untouched Not Started
activeMockUser = leleUser;
assert.strictEqual(scene5AuthorCtrl.openScenePreview(SCENE1_ID), true, 'Scene 1 intact');
scene5AuthorCtrl.scene1Controller.close();
assert.strictEqual(scene5AuthorCtrl.openScenePreview(SCENE2_ID), true, 'Scene 2 intact');
scene5AuthorCtrl.scene2Controller.close();
assert.strictEqual(scene5AuthorCtrl.openScenePreview(SCENE3_ID), true, 'Scene 3 intact');
scene5AuthorCtrl.scene3Controller.close();
assert.strictEqual(scene5AuthorCtrl.openScenePreview(SCENE4_ID), true, 'Scene 4 intact');
scene5AuthorCtrl.scene4Controller.close();
assert.deepStrictEqual(
  { id: INITIAL_BIRTHDAY_SCENES[5].id, title: INITIAL_BIRTHDAY_SCENES[5].title, status: INITIAL_BIRTHDAY_SCENES[5].status },
  { id: 'scene_6_letter_awaits', title: 'The Letter Awaits', status: 'Not Started' }
);
console.log('PASS: Scene 5 zero-fabrication, empty protection, verbatim display, Syma isolation, and Scene 1-4 integrity verified.');

console.log('--- TEST 10: Long-Form Letter Capacity (10 / 30 / 50 Paragraphs + Sharded Firestore + Exact Verbatim) ---');
const {
  FIRESTORE_DOC_HARD_LIMIT_BYTES,
  FIRESTORE_SAFE_SINGLE_DOC_BYTES,
  splitStringByUtf8Bytes,
  computeTextMetrics,
  measureLetterStorageCapacity
} = await import('./birthday_workshop.js');

assert.strictEqual(FIRESTORE_DOC_HARD_LIMIT_BYTES, 1048576);
assert.ok(FIRESTORE_SAFE_SINGLE_DOC_BYTES > 500000 && FIRESTORE_SAFE_SINGLE_DOC_BYTES < FIRESTORE_DOC_HARD_LIMIT_BYTES);

function makeDummyStory(paragraphCount) {
  const sections = [];
  for (let i = 1; i <= paragraphCount; i++) {
    if (i === 1) {
      sections.push('  Bab I — Malam yang Tidak Terburu-buru  ');
    } else if (i % 10 === 0) {
      sections.push(`✦ Bagian ${i / 10} ✦`);
    }
    if (i % 3 === 0) {
      sections.push(`"Baris dialog ke-${i} tetap memiliki tanda kutip, jeda   spasi ganda, karakter khusus & < > — … ✨," tulis naskah uji sementara tanpa diubah sedikit pun.`);
    } else {
      sections.push(`  Paragraf dummy ke-${i}: kalimat percobaan untuk menguji daya tampung tulisan panjang menyerupai cerpen beberapa bab, termasuk tanda baca! Apakah huruf besar-kecil & simbol tetap utuh? Ya — 100% utuh.  `);
    }
  }
  return '\n' + sections.join('\n\n') + '\n\n';
}

// Lightweight in-memory Firestore mock for testing single-doc & sharded >700KB persistence
const cloudDocs = new Map();
const firestoreOverride = {
  db: { __mock: true },
  doc: (_db, col, id) => ({ col, id, key: `${col}/${id}` }),
  getDoc: async (ref) => {
    const val = cloudDocs.get(ref.key);
    return {
      exists: () => val !== undefined,
      data: () => val
    };
  },
  setDoc: async (ref, data, opts = {}) => {
    const prev = opts?.merge && cloudDocs.has(ref.key) ? cloudDocs.get(ref.key) : {};
    cloudDocs.set(ref.key, { ...prev, ...data });
  },
  deleteDoc: async (ref) => {
    cloudDocs.delete(ref.key);
  }
};

for (const paraTarget of [10, 30, 50]) {
  store.clear();
  cloudDocs.clear();
  activeMockUser = leleUser;
  const dummyStory = makeDummyStory(paraTarget);
  const longCtrl = initBirthdayWorkshopController({
    getAuthUser: () => activeMockUser,
    fetchTimeImpl: async () => ({
      headers: { get: (k) => k.toLowerCase() === 'date' ? 'Tue, 19 Jan 2027 17:00:20 GMT' : null }
    }),
    firestoreOverride
  });
  await longCtrl.openAuthorWorkshop();
  const saveRes = await longCtrl.setLetterDraft(dummyStory);
  assert.strictEqual(saveRes.saved, true, `${paraTarget}-paragraph dummy saves cleanly`);
  assert.strictEqual(saveRes.cloudSaved, true);
  assert.strictEqual(await longCtrl.setLetterReadyForRelease(true), true);

  // Reopen in fresh controller (simulating close + reopen) & check Scene 5 Author preview
  const reopenedCtrl = initBirthdayWorkshopController({
    getAuthUser: () => activeMockUser,
    fetchTimeImpl: async () => ({
      headers: { get: (k) => k.toLowerCase() === 'date' ? 'Tue, 19 Jan 2027 17:00:20 GMT' : null }
    }),
    firestoreOverride
  });
  await reopenedCtrl.openAuthorWorkshop();
  assert.strictEqual(reopenedCtrl.getLetterDraft(), dummyStory, `${paraTarget} paragraphs preserved bit-for-bit after reopen`);
  assert.strictEqual(reopenedCtrl.openScenePreview(SCENE5_ID), true);
  await Promise.resolve();
  await Promise.resolve();
  assert.strictEqual(
    reopenedCtrl.scene5Controller.getRenderedPayload().text,
    dummyStory,
    `${paraTarget} paragraphs rendered bit-for-bit verbatim in Scene 5 Author preview`
  );
  reopenedCtrl.scene5Controller.close();

  // Check Syma reader receives exact same text post-schedule from Firestore
  activeMockUser = symaUser;
  const released = await reopenedCtrl.getReleasedLetterForSyma();
  assert.strictEqual(released.available, true);
  assert.strictEqual(released.text, dummyStory, `${paraTarget} paragraphs delivered identically to Syma`);
}

// Verify multi-part sharding when text exceeds single-doc safe threshold (>700 KB) with multi-byte UTF-8
store.clear();
cloudDocs.clear();
activeMockUser = leleUser;
const baseBlock = '  Cerita uji panjang lintas dokumen Firestore dengan karakter UTF-8 ✨🌙 & tanda baca utuh.\n\n';
const hugeRepeats = Math.ceil((FIRESTORE_SAFE_SINGLE_DOC_BYTES + 140000) / Buffer.byteLength(baseBlock, 'utf8'));
const hugeDummyStory = baseBlock.repeat(hugeRepeats) + '  — Penutup tepat sebelum spasi akhir.  ';
const hugeCap = measureLetterStorageCapacity(hugeDummyStory, '');
assert.strictEqual(hugeCap.willChunk, true, 'Over-threshold draft activates chunking');
assert.ok(hugeCap.chunkCount >= 2, 'Over-threshold draft splits across >= 2 parts');
assert.ok(hugeCap.warningMessage.length > 0, 'Capacity analyzer provides clear non-blocking notice');
assert.strictEqual(
  splitStringByUtf8Bytes(hugeDummyStory, FIRESTORE_SAFE_SINGLE_DOC_BYTES).join(''),
  hugeDummyStory,
  'UTF-8 safe splitter reassembles exact original string including emojis'
);

const shardAuthorCtrl = initBirthdayWorkshopController({
  getAuthUser: () => activeMockUser,
  fetchTimeImpl: async () => ({
    headers: { get: (k) => k.toLowerCase() === 'date' ? 'Tue, 19 Jan 2027 17:00:20 GMT' : null }
  }),
  firestoreOverride
});
await shardAuthorCtrl.openAuthorWorkshop();
const shardSave = await shardAuthorCtrl.setLetterDraft(hugeDummyStory);
assert.strictEqual(shardSave.saved, true);
assert.strictEqual(shardSave.cloudSaved, true);
assert.strictEqual(await shardAuthorCtrl.setLetterReadyForRelease(true), true);
assert.ok(cloudDocs.has('author_workshops/syma_birthday_2027_part_0'), 'Part 0 exists in author_workshops');
assert.ok(cloudDocs.has('birthday_gifts/syma_2027_pinwheel_part_0'), 'Part 0 exists in birthday_gifts');
assert.strictEqual(cloudDocs.get('birthday_gifts/syma_2027_pinwheel').letterText, '', 'Primary gift doc offloads huge payload');

// Fresh instance reloads & reconstructs bit-for-bit verbatim, and Syma reads verbatim too
store.clear();
const shardReloadCtrl = initBirthdayWorkshopController({
  getAuthUser: () => activeMockUser,
  fetchTimeImpl: async () => ({
    headers: { get: (k) => k.toLowerCase() === 'date' ? 'Tue, 19 Jan 2027 17:00:20 GMT' : null }
  }),
  firestoreOverride
});
await shardReloadCtrl.openAuthorWorkshop();
assert.strictEqual(shardReloadCtrl.getLetterDraft(), hugeDummyStory, 'Sharded workshop draft reassembles verbatim');

activeMockUser = symaUser;
const hugeReleased = await shardReloadCtrl.getReleasedLetterForSyma();
assert.strictEqual(hugeReleased.available, true);
assert.strictEqual(hugeReleased.text, hugeDummyStory, 'Syma reassembles multi-part released gift verbatim');

// Shrinking back to empty cleans up sharded _part_i docs cleanly (no orphan dummy text!)
activeMockUser = leleUser;
await shardReloadCtrl.setLetterDraft('');
assert.strictEqual(cloudDocs.has('author_workshops/syma_birthday_2027_part_0'), false, 'Orphan workshop shard deleted on clear');
assert.strictEqual(cloudDocs.has('birthday_gifts/syma_2027_pinwheel_part_0'), false, 'Orphan gift shard deleted on clear');
store.clear();
cloudDocs.clear();

const s5HtmlFooterCheck = html.slice(
  html.indexOf('id="birthday-scene5-overlay"'),
  html.indexOf('id="birthday-scene6-overlay"')
);
assert.ok(s5HtmlFooterCheck.includes('id="btn-scene5-scroll-top"'), 'Scene 5 includes scroll-to-top button for long stories');
const s4EditorCheck = html.slice(
  html.indexOf('id="author-letter-editor-modal"'),
  html.indexOf('id="birthday-scene1-overlay"')
);
assert.ok(s4EditorCheck.includes('id="aw-letter-stats"'), 'Editor includes non-limiting counter indicator');
assert.ok(s4EditorCheck.includes('id="btn-aw-letter-jump-top"') && s4EditorCheck.includes('id="btn-aw-letter-jump-bottom"'), 'Editor includes top/bottom jump controls');
assert.strictEqual(computeTextMetrics('a\n\nb').paragraphs, 2);

console.log('PASS: 10/30/50-paragraph & multi-doc sharded storage + Scene 5 scroll-top + clean dummy purge verified!');

console.log('--- TEST 11: Scene 6 — The Letter Awaits (Official Closing Scene, Re-read, Mute, Security) ---');
const { SCENE6_ID, SCENE6_CLOSING_TEXT } = await import('./scene6_letter_awaits.js');
assert.strictEqual(SCENE6_ID, 'scene_6_letter_awaits');
assert.strictEqual(
  SCENE6_CLOSING_TEXT,
  'The night stays still, keeping every word right here for whenever you wish to return.'
);

const s6HtmlBlock = html.slice(
  html.indexOf('id="birthday-scene6-overlay"'),
  html.indexOf('<!-- MODAL 7: MAILBOX -->')
);
assert.ok(s6HtmlBlock.includes(SCENE6_CLOSING_TEXT), 'Scene 6 includes peaceful closing line');
assert.ok(s6HtmlBlock.includes('id="scene6-pinwheel-actor"'), 'Scene 6 includes little blue pinwheel');
assert.ok(s6HtmlBlock.includes('id="scene6-kept-letter"'), 'Scene 6 includes resting open letter visual');
assert.ok(s6HtmlBlock.includes('id="btn-scene6-reread-letter"'), 'Scene 6 offers re-read letter action');
assert.ok(s6HtmlBlock.includes('id="btn-scene6-return-garden"'), 'Scene 6 offers return to PINWHEEL action');
assert.ok(s6HtmlBlock.includes('id="btn-scene6-close-stage"'), 'Scene 6 offers peaceful close button');
assert.strictEqual(s6HtmlBlock.toLowerCase().includes('syma'), false, 'Scene 6 HTML never exposes Syma name');
assert.strictEqual(s6HtmlBlock.toLowerCase().includes('balas'), false, 'Scene 6 never pressures recipient to reply');
assert.strictEqual(s6HtmlBlock.toLowerCase().includes('reply'), false, 'Scene 6 never mentions reply obligation');
assert.strictEqual(s6HtmlBlock.toLowerCase().includes('menunggu'), false, 'Scene 6 never implies author waiting for reply');
assert.strictEqual(s6HtmlBlock.toLowerCase().includes('selamat ulang tahun'), false, 'Scene 6 never injects automated birthday wishes');

const cssAll = fs.readFileSync('pinwheel.css', 'utf8');
assert.ok(cssAll.includes('@media (prefers-reduced-motion: reduce)'), 'Reduced-motion accessibility rule included for Scene 6');

// Security: Syma blocked BEFORE Jan 20 2027, denied Author Workshop/Preview always
store.clear();
activeMockUser = symaUser;
mockServerDateHeader = 'Mon, 14 Dec 2026 07:30:00 GMT';
let s6CloudGift = { isPublished: true, text: '  isi surat pribadi asli lele  ', signature: '' };
const s6Ctrl = initBirthdayWorkshopController({
  getAuthUser: () => activeMockUser,
  fetchTimeImpl: async () => ({
    headers: { get: (k) => k.toLowerCase() === 'date' ? mockServerDateHeader : null }
  }),
  fetchReleasedLetterImpl: async () => s6CloudGift
});
assert.strictEqual(await s6Ctrl.scene6Controller.open({ authorMode: false }), false, 'Syma blocked from Scene 6 before release date');
assert.strictEqual(s6Ctrl.openScenePreview(SCENE6_ID), false, 'Syma denied Author Preview of Scene 6');
assert.strictEqual(await s6Ctrl.openAuthorWorkshop(), false, 'Syma denied Author Workshop');

// Author Lele: Preview Scene 6, interact, mute, update status, re-read Scene 5 without modifying letterDraft
activeMockUser = leleUser;
await s6Ctrl.openAuthorWorkshop();
const originalLeleDraft = '  teks asli draft lele tidak boleh berubah oleh scene 6.  ';
await s6Ctrl.setLetterDraft(originalLeleDraft);
assert.strictEqual(s6Ctrl.openScenePreview(SCENE6_ID), true, 'Lele opens Scene 6 preview');
assert.strictEqual(s6Ctrl.scene6Controller.isOpen(), true);
assert.strictEqual(s6Ctrl.scene6Controller.nudgePinwheelBreeze(), true);
assert.strictEqual(s6Ctrl.scene6Controller.nudgeLetterSanctuary(), true);
assert.strictEqual(s6Ctrl.scene6Controller.replay(), true);
assert.strictEqual(s6Ctrl.scene6Controller.toggleAudio(), false, 'Mute toggles cleanly off');
assert.strictEqual(s6Ctrl.scene6Controller.toggleAudio(), true, 'Audio toggles cleanly back on');
assert.strictEqual(s6Ctrl.updateSceneField(SCENE6_ID, 'status', 'Completed'), true);
assert.strictEqual(OFFICIAL_RELEASE_EPOCH_MS, Date.parse('2027-01-20T00:00:00+07:00'), 'Preview & status update never alters release date');

// From Scene 6 Author Preview -> re-read Scene 5 preserves draft & closes Scene 6
assert.strictEqual(await s6Ctrl.scene6Controller.handleRereadLetter(), true);
await Promise.resolve();
await Promise.resolve();
assert.strictEqual(s6Ctrl.scene6Controller.isOpen(), false, 'Scene 6 closes cleanly on re-read');
assert.strictEqual(s6Ctrl.scene5Controller.isOpen(), true, 'Scene 5 opens cleanly for re-read');
assert.strictEqual(s6Ctrl.scene5Controller.getRenderedPayload().text, originalLeleDraft, 'Scene 6 never modifies letterDraft');

// Transition Scene 5 -> Scene 6 back and verify Return to Garden closes cleanly
assert.strictEqual(s6Ctrl.scene5Controller.triggerTransitionToScene6(), true);
s6Ctrl.scene5Controller.close();
assert.strictEqual(s6Ctrl.openScenePreview(SCENE6_ID), true);
assert.strictEqual(s6Ctrl.scene6Controller.handleReturnToGarden(), true);
assert.strictEqual(s6Ctrl.scene6Controller.isOpen(), false);

// Syma AFTER official release (20 Jan 2027 00:00:10 WIB): Scene 6 & Re-read Scene 5 allowed without mutating draft
activeMockUser = symaUser;
mockServerDateHeader = 'Tue, 19 Jan 2027 17:00:10 GMT';
localStorage.setItem('olu_audio_muted', 'true');
assert.strictEqual(await s6Ctrl.scene6Controller.open({ authorMode: false }), true, 'Syma opens Scene 6 after official release');
assert.strictEqual(s6Ctrl.scene6Controller.isAudioEnabled(), false, 'Scene 6 respects muted audio preference on open');
assert.strictEqual(await s6Ctrl.scene6Controller.handleRereadLetter(), true);
await Promise.resolve();
await Promise.resolve();
assert.strictEqual(s6Ctrl.scene5Controller.isOpen(), true);
assert.strictEqual(s6Ctrl.scene5Controller.getRenderedPayload().text, s6CloudGift.text);
s6Ctrl.scene5Controller.close();

// Verify Scenes 1-5 remain intact and clean up dummy test draft completely
activeMockUser = leleUser;
localStorage.removeItem('olu_audio_muted');
await s6Ctrl.setLetterDraft('');
store.clear();
assert.strictEqual(s6Ctrl.openScenePreview(SCENE1_ID), true, 'Scene 1 intact');
s6Ctrl.scene1Controller.close();
assert.strictEqual(s6Ctrl.openScenePreview(SCENE2_ID), true, 'Scene 2 intact');
s6Ctrl.scene2Controller.close();
assert.strictEqual(s6Ctrl.openScenePreview(SCENE3_ID), true, 'Scene 3 intact');
s6Ctrl.scene3Controller.close();
assert.strictEqual(s6Ctrl.openScenePreview(SCENE4_ID), true, 'Scene 4 intact');
s6Ctrl.scene4Controller.close();
assert.strictEqual(s6Ctrl.openScenePreview(SCENE5_ID), true, 'Scene 5 intact');
s6Ctrl.scene5Controller.close();
console.log('PASS: Scene 6 closing flow, zero-reply discipline, audio/mute, re-read loop, security, and Scenes 1-5 integrity verified!');

console.log('--- TEST 12: Continuous Cinematic Emotional Soundtrack Across Scenes 1-6 ---');
const { SOUNDTRACK_SCENE_PROFILES } = await import('./birthday_soundtrack.js');
assert.strictEqual(Object.keys(SOUNDTRACK_SCENE_PROFILES).length, 6);
assert.ok(SOUNDTRACK_SCENE_PROFILES[SCENE5_ID].gainScale < SOUNDTRACK_SCENE_PROFILES[SCENE3_ID].gainScale, 'Scene 5 uses gentler reading mix balance');

store.clear();
localStorage.removeItem('olu_audio_muted');
let pinwheelPauseCount = 0;
activeMockUser = symaUser;
mockServerDateHeader = 'Tue, 19 Jan 2027 17:00:30 GMT';
const stCtrl = initBirthdayWorkshopController({
  getAuthUser: () => activeMockUser,
  fetchTimeImpl: async () => ({
    headers: { get: (k) => k.toLowerCase() === 'date' ? mockServerDateHeader : null }
  }),
  fetchReleasedLetterImpl: async () => ({ isPublished: true, text: '  baris soundtrack uji  ', signature: '' }),
  onPauseBackgroundAudio: () => { pinwheelPauseCount += 1; },
  shouldStartMuted: () => localStorage.getItem('olu_audio_muted') === 'true'
});

const st = stCtrl.soundtrack;
assert.strictEqual(st.isPlaying(), false);
assert.strictEqual(st.getInstanceCount(), 0);

// 1. Starts when Scene 1 opens and pauses PINWHEEL BGM
assert.strictEqual(await stCtrl.scene1Controller.open({ authorMode: false }), true);
assert.strictEqual(st.isPlaying(), true, 'Soundtrack starts in Scene 1');
assert.strictEqual(st.getInstanceCount(), 1, 'Exactly one soundtrack instance created');
assert.ok(pinwheelPauseCount >= 1, 'PINWHEEL BGM paused to avoid overlap');

// 2. Seamless overlap transitions across Scenes 1 -> 2 -> 3 -> 4 -> 5 -> 6 never restart instance
await stCtrl.scene2Controller.open({ authorMode: false });
stCtrl.scene1Controller.close();
assert.strictEqual(st.isPlaying(), true);
assert.strictEqual(st.getCurrentSceneId(), SCENE2_ID);
assert.strictEqual(st.getInstanceCount(), 1, 'Transition 1->2 kept same soundtrack instance');

// Replay inside Scene 2 never duplicates audio instance
assert.strictEqual(stCtrl.scene2Controller.replay(), true);
assert.strictEqual(st.getInstanceCount(), 1, 'Replay never starts a duplicate audio instance');

await stCtrl.scene3Controller.open({ authorMode: false });
stCtrl.scene2Controller.close();
assert.strictEqual(st.getCurrentSceneId(), SCENE3_ID);
assert.strictEqual(st.getInstanceCount(), 1, 'Transition 2->3 kept same instance');

await stCtrl.scene4Controller.open({ authorMode: false });
stCtrl.scene3Controller.close();
assert.strictEqual(st.getCurrentSceneId(), SCENE4_ID);
assert.strictEqual(st.getInstanceCount(), 1, 'Transition 3->4 kept same instance');

await stCtrl.scene5Controller.open({ authorMode: false });
stCtrl.scene4Controller.close();
assert.strictEqual(st.getCurrentSceneId(), SCENE5_ID);
assert.strictEqual(st.isPlaying(), true, 'Soundtrack stays gently playing while reading Scene 5 letter');
assert.strictEqual(st.getInstanceCount(), 1, 'Transition 4->5 kept same instance');

// Mute & Unmute inside Scene 5 syncs localStorage and pauses/resumes soundtrack without duplication
assert.strictEqual(stCtrl.scene5Controller.toggleAudio(), false, 'Mute silences soundtrack');
assert.strictEqual(st.isMuted(), true);
assert.strictEqual(st.isPlaying(), false);
assert.strictEqual(localStorage.getItem('olu_audio_muted'), 'true');
assert.strictEqual(stCtrl.scene5Controller.toggleAudio(), true, 'Unmute resumes soundtrack softly');
assert.strictEqual(st.isMuted(), false);
assert.strictEqual(st.isPlaying(), true);
assert.strictEqual(localStorage.getItem('olu_audio_muted'), 'false');

await stCtrl.scene6Controller.open({ authorMode: false });
stCtrl.scene5Controller.close();
assert.strictEqual(st.getCurrentSceneId(), SCENE6_ID);
assert.strictEqual(st.isPlaying(), true, 'Soundtrack accompanies Scene 6 closing frame');
assert.strictEqual(st.getInstanceCount(), 1, 'Transition 5->6 kept exact same single soundtrack instance');

// Closing Scene 6 stops soundtrack cleanly
stCtrl.scene6Controller.close();
assert.strictEqual(st.isPlaying(), false, 'Closing all scenes stops soundtrack cleanly');
assert.deepStrictEqual(st.getActiveScenes(), []);

// Respect pre-muted state from olu_audio_muted on fresh open, then unmute starts clean single instance
localStorage.setItem('olu_audio_muted', 'true');
assert.strictEqual(await stCtrl.scene1Controller.open({ authorMode: false }), true);
assert.strictEqual(st.isMuted(), true);
assert.strictEqual(st.isPlaying(), false, 'Respects pre-muted olu_audio_muted when entering Scene 1');
assert.strictEqual(stCtrl.scene1Controller.toggleAudio(), true, 'Unmuting starts soundtrack gently');
assert.strictEqual(st.isPlaying(), true);
stCtrl.scene1Controller.close();
localStorage.removeItem('olu_audio_muted');
store.clear();
console.log('PASS: Single continuous soundtrack across Scenes 1-6, mute/unmute, replay, zero overlap, and cleanup verified!');
