import assert from 'node:assert';
import fs from 'node:fs';

// Mock localStorage & minimal document before importing cat_garden.js
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.has(k) ? store.get(k) : null,
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k)
};
globalThis.document = {
  getElementById: () => null,
  querySelectorAll: () => [],
  createElement: () => ({ style: {}, className: '', innerHTML: '', appendChild: () => {}, addEventListener: () => {} })
};
globalThis.window = { innerWidth: 1440, innerHeight: 900 };

const {
  SYMA_UID,
  CAT_ROSTER_DEFS,
  JOURNEY_STAGE_DEFS,
  createDefaultState,
  normalizeCatCareState,
  initCatGardenController,
  isVerifiedSymaUser
} = await import('./cat_garden.js');

console.log('--- TEST 1: 10 Stories & 5-Stage Design Completeness ---');
assert.strictEqual(CAT_ROSTER_DEFS.length, 10);
assert.strictEqual(JOURNEY_STAGE_DEFS.length, 5);
const expectedTitles = [
  'The Little Visitor',
  'The One Who Waited',
  "A Home That Wasn't Home",
  'The Quiet One',
  'The Forgotten Collar',
  'The Last Piece of Warmth',
  'A Friend Left Behind',
  'The Unheard Goodbye',
  'A Small Brave Heart',
  'Where All Roads Lead Home'
];
CAT_ROSTER_DEFS.forEach((def, idx) => {
  assert.strictEqual(def.id, idx + 1);
  assert.strictEqual(def.storyTitle, expectedTitles[idx]);
  assert.strictEqual('defaultSuggestedName' in def, false, `Cat #${def.id} must not pre-set permanent name`);
  assert.ok(def.story.background.length > 50);
  assert.ok(def.story.shapingEvent.length > 30);
  assert.ok(def.story.habits.length > 30);
  assert.ok(def.story.discoveryMoment.length > 30);
  assert.ok(def.story.whyHomeNeeded.length > 30);
  assert.ok(def.story.trustJourney.length > 30);
  assert.ok(def.story.adoptionScene.length > 30);
  assert.ok(def.story.closingQuote.length > 20);
  assert.strictEqual(def.story.stages.length, 5);
});
console.log('PASS: All 10 Background Stories & 5-stage structures verified.');

console.log('--- TEST 2: Initial Default State (Cat #1 Discovery Only, #2-#10 Locked) ---');
const defState = createDefaultState();
assert.strictEqual(defState.cats[0].unlocked, true);
assert.strictEqual(defState.cats[0].adopted, false);
assert.strictEqual(defState.cats[0].journeyStep, 1);
assert.strictEqual(defState.cats[0].name, '');
for (let i = 1; i < 10; i++) {
  assert.strictEqual(defState.cats[i].unlocked, false, `Cat #${i + 1} must be locked initially`);
  assert.strictEqual(defState.cats[i].adopted, false);
  assert.strictEqual(defState.cats[i].name, '');
}
console.log('PASS: Sequential initial lock state verified.');

console.log('--- TEST 3: Access Control (Visitor vs Syma) ---');
const visitorUser = { uid: '1uwba7MrGVU3xHu57VVLvztskrg2', email: 'nyanya@ourlittleuniverse.com' };
const symaUser = { uid: SYMA_UID, email: 'abil@ourlittleuniverse.com' };
assert.strictEqual(isVerifiedSymaUser(visitorUser), false);
assert.strictEqual(isVerifiedSymaUser(null), false);
assert.strictEqual(isVerifiedSymaUser(symaUser), true);

let mockAuthUser = visitorUser;
const ctrl = initCatGardenController({
  getAuthUser: () => mockAuthUser
});
assert.strictEqual(ctrl.isOwnerSyma(), false);
assert.strictEqual(await ctrl.advanceJourneyStep(1), false, 'Visitor cannot advance story mission');
assert.strictEqual(await ctrl.completeNaming(1, 'CheatName'), false, 'Visitor cannot name cat');
assert.strictEqual(ctrl.performCareActivity('feed'), false, 'Visitor cannot perform care activity');
assert.strictEqual(ctrl.getState().cats[0].journeyStep, 1, 'State untouched by visitor attempt');
console.log('PASS: Visitor mutations blocked at controller level.');

console.log('--- TEST 4: Syma Sequential 5-Stage Progression & Custom Naming ---');
mockAuthUser = symaUser;
assert.strictEqual(ctrl.isOwnerSyma(), true);
assert.strictEqual(await ctrl.completeNaming(1, 'TerlaluCepat'), false, 'Cannot name before Adoption');
assert.strictEqual(await ctrl.advanceJourneyStep(1), true); // 1 -> 2
assert.strictEqual(ctrl.getState().cats[0].journeyStep, 2);
assert.strictEqual(await ctrl.advanceJourneyStep(1), true); // 2 -> 3
assert.strictEqual(ctrl.getState().cats[0].journeyStep, 3);
assert.strictEqual(await ctrl.advanceJourneyStep(1), true); // 3 -> 4
assert.strictEqual(ctrl.getState().cats[0].journeyStep, 4);
assert.strictEqual(await ctrl.advanceJourneyStep(1), true); // 4 -> 5 (Adopted, awaiting naming)
assert.strictEqual(ctrl.getState().cats[0].adopted, true);
assert.strictEqual(ctrl.getState().cats[0].journeyStep, 5);
assert.strictEqual(ctrl.getState().cats[1].unlocked, false, 'Cat #2 still locked until Naming Moment done');
assert.strictEqual(await ctrl.completeNaming(1, 'Rintik'), true); // 5 -> 6 Completed + unlocks #2!
assert.strictEqual(ctrl.getState().cats[0].name, 'Rintik');
assert.strictEqual(ctrl.getState().cats[0].journeyCompleted, true);
assert.strictEqual(ctrl.getState().cats[1].unlocked, true, 'Cat #2 unlocked after Cat #1 Naming Moment!');
assert.strictEqual(ctrl.performCareActivity('feed'), true, 'Syma can care for adopted & named cat');
console.log('PASS: Full 5-stage unlock progression + custom naming verified.');

console.log('--- TEST 5: DOM Wiring & Rules Verification ---');
const html = fs.readFileSync('index.html', 'utf8');
assert.ok(html.includes('id="pinwheel-catgarden-overlay"'), 'index.html must include #pinwheel-catgarden-overlay');
assert.ok(html.includes('id="cat-tab-btn-story"'), 'index.html must include story tab');
assert.ok(html.includes('id="cat-naming-modal"'), 'index.html must include naming modal');
assert.ok(html.includes('id="btn-enter-catcare-simulator"'), 'index.html must include enter simulator fallback button');
const rules = fs.readFileSync('firestore.rules', 'utf8');
assert.ok(rules.includes("'cat_garden'"), 'firestore.rules allows elements.cat_garden');
console.log('PASS: HTML DOM overlay & Firestore Rules integrity verified.');
