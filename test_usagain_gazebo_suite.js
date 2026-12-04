/**
 * TEST SUITE: US AGAIN MEDITATION GAZEBO
 * ELA'S UNIVERSE · THE SILENT LOTUS (US AGAIN 🪷)
 * =============================================================================
 */

import fs from 'fs';
import path from 'path';

let passed = 0;
let total = 0;

function assert(condition, message) {
  total++;
  if (condition) {
    passed++;
    console.log(`  ✓ PASS: ${message}`);
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    throw new Error(message);
  }
}

async function runTests() {
  console.log('================================================================');
  console.log('1. FILE EXISTENCE & ASSET INTEGRITY');
  console.log('================================================================');

  const files = [
    'usagain_gazebo_state.js',
    'usagain_gazebo_view.js',
    'usagain_gazebo.css',
    'public/assets/usagain_gazebo_bg.jpg'
  ];

  for (const f of files) {
    assert(fs.existsSync(f), `File exists: ${f}`);
  }

  const stats = fs.statSync('public/assets/usagain_gazebo_bg.jpg');
  assert(stats.size > 50000, `Background asset public/assets/usagain_gazebo_bg.jpg has valid size (${stats.size} bytes)`);

  console.log('\n================================================================');
  console.log('2. DOM STRUCTURE IN INDEX.HTML FOR US AGAIN GAZEBO');
  console.log('================================================================');

  const html = fs.readFileSync(path.resolve('./index.html'), 'utf8');

  assert(html.includes('id="view-usagain-gazebo"'), 'index.html contains view-usagain-gazebo');
  assert(html.includes('id="btn-egazebo-back"'), 'index.html contains return button (#btn-egazebo-back)');
  assert(html.includes('id="egazebo-visitor-badge"'), 'index.html contains visitor badge (#egazebo-visitor-badge)');
  assert(html.includes('id="btn-egazebo-music-toggle"'), 'index.html contains music play/pause toggle');
  assert(html.includes('id="btn-egazebo-music-mute"'), 'index.html contains music mute button');
  assert(html.includes('id="slider-egazebo-music-vol"'), 'index.html contains music volume slider');
  assert(html.includes('id="egazebo-track-title"'), 'index.html contains track title display');

  assert(html.includes('id="egazebo-card-tea"'), 'index.html contains Tea Time card');
  assert(html.includes('id="egazebo-card-cinema"'), 'index.html contains Moonlit Cinema card');
  assert(html.includes('id="egazebo-card-journal"'), 'index.html contains Jurnal Renungan card');
  assert(html.includes('id="egazebo-card-quiet"'), 'index.html contains Quiet Moment card');

  assert(html.includes('id="hotspot-eg-cat"'), 'index.html contains Cat & Bunny hotspot');
  assert(html.includes('id="hotspot-eg-gamepad"'), 'index.html contains Gaming controller & headset hotspot');
  assert(html.includes('id="hotspot-eg-table"'), 'index.html contains Table boba & popcorn hotspot');
  assert(html.includes('id="hotspot-eg-lanterns"'), 'index.html contains Lanterns lighting cycle hotspot');
  assert(html.includes('id="hotspot-eg-screen"'), 'index.html contains Cinema screen hotspot');

  assert(html.includes('id="egazebo-quick-actions"'), 'index.html contains bottom quick-actions dock');
  assert(html.includes('id="btn-egazebo-quick-tea"'), 'index.html contains quick Tea Time button');
  assert(html.includes('id="btn-egazebo-quick-cinema"'), 'index.html contains quick Moonlit Cinema button');
  assert(html.includes('id="btn-egazebo-songs-we-share"'), 'index.html contains Songs We Share button');
  assert(html.includes('id="btn-egazebo-quick-orbit"'), 'index.html contains Quick Orbit Calendar button');

  assert(html.includes('id="egazebo-modal-backdrop"'), 'index.html contains Gazebo modal backdrop');
  assert(html.includes('id="btn-egazebo-modal-close"'), 'index.html contains modal close button');
  assert(html.includes('id="egazebo-modal-body"'), 'index.html contains dynamic modal body');
  assert(html.includes('href="/usagain_gazebo.css"'), 'index.html links usagain_gazebo.css in <head>');

  console.log('\n================================================================');
  console.log('3. CSS STYLING & US AGAIN VISUAL IDENTITY');
  console.log('================================================================');

  const css = fs.readFileSync(path.resolve('./usagain_gazebo.css'), 'utf8');
  assert(css.includes('.view-usagain-gazebo'), 'usagain_gazebo.css styles main view container');
  assert(css.includes("url('/assets/usagain_gazebo_bg.jpg')"), 'usagain_gazebo.css uses Ela gazebo asset');
  assert(css.includes('.egazebo-cards-grid'), 'usagain_gazebo.css styles 4 activity cards grid');
  assert(css.includes('.eg-hotspot-cat') && css.includes('.eg-hotspot-screen'), 'usagain_gazebo.css styles hotspots');

  console.log('\n================================================================');
  console.log('4. STATE ENGINE, AUDIO & SHARED MEMORIES ISOLATION');
  console.log('================================================================');

  const store = {};
  global.localStorage = {
    getItem: (k) => store[k] || null,
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
  };

  const stateMod = await import('./usagain_gazebo_state.js');
  assert(Object.keys(stateMod.USAGAIN_TEAS).length === 4, '4 Lotus & Wisteria teas defined');
  assert(Object.keys(stateMod.USAGAIN_TREATS).length === 3, '3 Sweet treats defined');
  assert(Object.keys(stateMod.USAGAIN_GAZEBO_LIGHTS).length === 4, '4 Lighting atmospheres defined');
  assert(stateMod.USAGAIN_CINEMA_TRACKS.length === 3, '3 Cinema music tracks defined');
  assert(stateMod.USAGAIN_JOURNAL_MOODS.length === 5, '5 Journal moods exported');
  assert(stateMod.USAGAIN_AMBIENT_OPTIONS.length === 4, '4 Quiet ambient soundscapes defined');

  // Partitioned storage between Ela and visiting characters (e.g. Nyanya, Akhira)
  const elaState = stateMod.loadUsAgainGazeboState('ela');
  elaState.teaBrewCount = 21;
  stateMod.saveUsAgainGazeboState(elaState, 'ela');

  const akhiraVisitorState = stateMod.loadUsAgainGazeboState('akhira');
  assert(akhiraVisitorState.teaBrewCount === 1, 'Visitor Akhira gets isolated state without overwriting Ela');
  assert(
    stateMod.getUsAgainGazeboStorageKey('ela') === 'olu_usagain_gazebo_ela' &&
    stateMod.getUsAgainGazeboStorageKey('akhira') === 'olu_usagain_gazebo_akhira',
    'Storage keys are cleanly partitioned and never collide with olu_yawn_gazebo_*'
  );

  // Shared sanctuary memory wall for 8 characters
  const mem = stateMod.addSharedSanctuaryMemory({
    authorChar: 'nyanya',
    authorName: 'Nyanya ⭐',
    title: 'Doa Damai dari KIDULT',
    note: 'Singgah di gazebo Ela yang tenang.',
    sticker: '🪷'
  });
  const sharedAfterAdd = stateMod.loadSharedSanctuaryMemories();
  assert(sharedAfterAdd.some(m => m.id === mem.id), 'Visiting character Nyanya can post to shared sanctuary memory wall');

  const unauthorizedDel = stateMod.deleteSharedSanctuaryMemory(mem.id, 'royan');
  assert(!unauthorizedDel.success, 'Other visitors cannot delete someone else memory');
  const authorizedDel = stateMod.deleteSharedSanctuaryMemory(mem.id, 'ela');
  assert(authorizedDel.success, 'Sanctuary host Ela (or original author) can delete memory');

  // Audio engine method surface check
  const audio = stateMod.createUsAgainGazeboAudioEngine();
  assert(typeof audio.startCinemaMelody === 'function' && typeof audio.isMusicPlaying === 'function', 'Audio engine exposes music methods');
  assert(typeof audio.setAmbientSoundscape === 'function' && typeof audio.getCurrentAmbient === 'function', 'Audio engine exposes ambient soundscape methods');
  assert(typeof audio.setVolume === 'function' && typeof audio.getVolume === 'function', 'Audio engine exposes volume methods');
  assert(typeof audio.playCatPurrTone === 'function' && typeof audio.playZenBowlChime === 'function' && typeof audio.playTeaBrewEffect === 'function', 'Audio engine exposes interaction SFX');

  console.log('\n================================================================');
  console.log('5. CONTROLLER INTEGRATION CHECKS');
  console.log('================================================================');

  const uvJs = fs.readFileSync('universes_view.js', 'utf8');
  const usJs = fs.readFileSync('usagain_view.js', 'utf8');
  const orbitJs = fs.readFileSync('orbit_view.js', 'utf8');
  assert(uvJs.includes("import { initUsAgainGazeboView } from './usagain_gazebo_view.js';"), 'universes_view.js imports initUsAgainGazeboView');
  assert(uvJs.includes('openUsAgainGazebo'), 'universes_view.js exposes openUsAgainGazebo');
  assert(usJs.includes('onOpenGazebo'), 'usagain_view.js wires Meditation Gazebo hotspot to onOpenGazebo');
  assert(orbitJs.includes("'view-usagain-gazebo'"), 'orbit_view.js supports returning back to view-usagain-gazebo');

  console.log(`\n✅ ALL ${passed}/${total} US AGAIN MEDITATION GAZEBO TESTS PASSED!`);
}

runTests().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
