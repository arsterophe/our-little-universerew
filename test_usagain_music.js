import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  USAGAIN_TRACK_TITLE,
  USAGAIN_TRACK_ARTIST,
  USAGAIN_TRACK_DISPLAY,
  USAGAIN_AUDIO_URL,
  initUsAgainWorld
} from './usagain_view.js';
import {
  SHADOW_TRACK_DISPLAY,
  SHADOW_AUDIO_URL
} from './shadow_mood_view.js';

console.log('=== TEST SUITE: ELA (US AGAIN) MUSIC PLAYER & SHARED AUDIO COORDINATION ===');

// 1. Verify actual audio file in Audio/ directory
const expectedFile = './Audio/Us_ Again - Seventeen [LIRIK SUB INDO](MP3_160K).mp3';
assert.ok(fs.existsSync(expectedFile), 'Audio file Us_ Again - Seventeen exists in Audio/');
const stat = fs.statSync(expectedFile);
assert.ok(stat.size > 1_000_000, `Audio file is valid full-length MP3 (${stat.size} bytes)`);
assert.equal(USAGAIN_TRACK_TITLE, 'Us_ Again');
assert.equal(USAGAIN_TRACK_ARTIST, 'SEVENTEEN');
assert.equal(USAGAIN_TRACK_DISPLAY, 'Us_ Again — SEVENTEEN');
assert.ok(decodeURIComponent(USAGAIN_AUDIO_URL).includes('Us_ Again - Seventeen [LIRIK SUB INDO](MP3_160K).mp3'), 'USAGAIN_AUDIO_URL points to exact Ela MP3');
assert.notEqual(USAGAIN_AUDIO_URL, SHADOW_AUDIO_URL, 'Ela audio is distinct from Lele SHADOW audio');
assert.equal(SHADOW_TRACK_DISPLAY, '♫ Shadow — SEVENTEEN', 'Lele SHADOW track metadata untouched');
console.log('✓ 1. Audio file verification & track metadata passed');

// 2. Verify index.html & usagain.css markup & responsive rules
const html = fs.readFileSync('./index.html', 'utf8');
assert.ok(html.includes('id="usagain-music-player"'), 'index.html has #usagain-music-player');
assert.ok(html.includes('id="usagain-music-title"'), 'index.html has #usagain-music-title');
assert.ok(html.includes('Us_ Again — SEVENTEEN'), 'index.html displays Us_ Again — SEVENTEEN');
assert.ok(html.includes('id="btn-usagain-music-play"'), 'index.html has play/pause button');
assert.ok(html.includes('id="btn-usagain-music-mute"'), 'index.html has mute button');
assert.ok(html.includes('id="slider-usagain-music-vol"'), 'index.html has volume slider');
assert.ok(html.includes('<audio id="usagain-mood-audio" preload="none" loop></audio>'), 'index.html has non-autoplay <audio>');
assert.ok(!html.includes('id="usagain-mood-audio" autoplay'), 'No autoplay attribute on Ela <audio>');

const css = fs.readFileSync('./usagain.css', 'utf8');
assert.ok(css.includes('.usagain-music-vol-slider'), 'usagain.css styles volume slider');
assert.ok(css.includes('.btn-usagain-music-mute'), 'usagain.css styles mute button');
assert.ok(css.includes('@media (max-width: 680px)'), 'usagain.css includes mobile portrait breakpoint');
assert.ok(css.includes('@media (max-height: 460px)'), 'usagain.css includes mobile landscape breakpoint');

// 3. Verify universes_view.js cross-universe audio wiring (Lele, Nyanya, Lala, Pinwheel, Yawn, Ela)
const uvSrc = fs.readFileSync('./universes_view.js', 'utf8');
assert.ok(uvSrc.includes('function pauseUsAgainMusicSafe'), 'universes_view.js defines pauseUsAgainMusicSafe');
assert.ok(uvSrc.includes('playUsAgainMusic:'), 'universes_view.js exposes playUsAgainMusic');
assert.ok(uvSrc.includes('pauseUsAgainMusic:'), 'universes_view.js exposes pauseUsAgainMusic');
assert.ok(uvSrc.includes('pauseKidultMusicSafe'), 'Nyanya KIDULT music controller intact');
assert.ok(uvSrc.includes('pauseToYouMusicSafe'), 'Lala TO YOU music controller intact');
assert.ok(uvSrc.includes('shadowMoodCtrl?.pauseShadowMusic'), 'Lele SHADOW music controller intact');
console.log('✓ 2 & 3. Markup, responsive CSS, and cross-universe audio wiring verified');

// 4. Live Controller Behavioral Test (Play/Pause, Volume, Global Mute Sync, No Autoplay, Universe Switching)
function createMockEl(id, extra = {}) {
  const classes = new Set();
  const attrs = new Map();
  const listeners = new Map();
  return {
    id,
    textContent: '',
    title: '',
    value: '70',
    style: {},
    classList: {
      add: (...c) => c.forEach(x => classes.add(x)),
      remove: (...c) => c.forEach(x => classes.delete(x)),
      toggle: (c, force) => (force === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : (force ? classes.add(c) : classes.delete(c))),
      contains: (c) => classes.has(c)
    },
    setAttribute: (k, v) => attrs.set(k, String(v)),
    getAttribute: (k) => attrs.get(k) ?? null,
    addEventListener: (t, fn) => {
      if (!listeners.has(t)) listeners.set(t, []);
      listeners.get(t).push(fn);
    },
    dispatch: (t, evt = { stopPropagation() {} }) => {
      (listeners.get(t) || []).forEach(fn => fn(evt));
    },
    ...extra
  };
}

const mockAudio = createMockEl('usagain-mood-audio', {
  src: '',
  preload: 'none',
  loop: false,
  autoplay: false,
  muted: false,
  volume: 1,
  paused: true,
  currentTime: 0,
  duration: 210,
  playCount: 0,
  pauseCount: 0,
  play() {
    this.paused = false;
    this.playCount += 1;
    this.dispatch('play');
    return Promise.resolve();
  },
  pause() {
    this.paused = true;
    this.pauseCount += 1;
    this.dispatch('pause');
  }
});

const elements = new Map([
  ['view-usagain-world', createMockEl('view-usagain-world')],
  ['usagain-music-disc', createMockEl('usagain-music-disc')],
  ['usagain-music-title', createMockEl('usagain-music-title')],
  ['usagain-music-sub', createMockEl('usagain-music-sub')],
  ['usagain-music-progress-fill', createMockEl('usagain-music-progress-fill')],
  ['btn-usagain-music-play', createMockEl('btn-usagain-music-play')],
  ['usagain-play-icon', createMockEl('usagain-play-icon')],
  ['btn-usagain-music-mute', createMockEl('btn-usagain-music-mute')],
  ['slider-usagain-music-vol', createMockEl('slider-usagain-music-vol')],
  ['usagain-mood-audio', mockAudio]
]);

const storageMap = new Map();
const windowListeners = new Map();
const dispatchedEvents = [];

const prevDoc = globalThis.document;
const prevWin = globalThis.window;
const prevLS = globalThis.localStorage;
const prevCE = globalThis.CustomEvent;

globalThis.CustomEvent = class MockCustomEvent {
  constructor(type, init = {}) {
    this.type = type;
    this.detail = init.detail;
  }
};
globalThis.localStorage = {
  getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
  setItem: (k, v) => { storageMap.set(k, String(v)); },
  removeItem: (k) => { storageMap.delete(k); }
};
globalThis.window = {
  innerWidth: 1440,
  innerHeight: 900,
  addEventListener: (t, fn) => {
    if (!windowListeners.has(t)) windowListeners.set(t, []);
    windowListeners.get(t).push(fn);
  },
  dispatchEvent: (evt) => {
    dispatchedEvents.push(evt);
    (windowListeners.get(evt.type) || []).forEach(fn => fn(evt));
    return true;
  }
};
globalThis.document = {
  getElementById: (id) => elements.get(id) || null,
  querySelector: () => null,
  querySelectorAll: () => []
};

try {
  let otherAudioPausedCount = 0;
  const ctrl = initUsAgainWorld({
    onPauseOtherAudio: () => { otherAudioPausedCount += 1; }
  });

  // No autoplay on init or entering Ela
  assert.equal(mockAudio.autoplay, false);
  assert.equal(ctrl.getMusicStatus().isPlaying, false);
  ctrl.openUsAgainWorld({ uid: 'plxSNowjCkOMfUQMAwnZzQPR9Xr1' });
  assert.equal(ctrl.getMusicStatus().isPlaying, false, 'Entering Ela must NOT autoplay');
  assert.equal(mockAudio.playCount, 0);

  // Play
  await ctrl.playUsAgainMusic();
  assert.equal(ctrl.getMusicStatus().isPlaying, true);
  assert.equal(mockAudio.paused, false);
  assert.equal(otherAudioPausedCount, 1, 'Playing Ela music pauses other universe audio');
  assert.ok(dispatchedEvents.some(e => e.type === 'olu:universe-bgm-start' && e.detail?.source === 'usagain-mood'), 'Dispatches shared olu:universe-bgm-start event');
  assert.equal(elements.get('usagain-play-icon').textContent, '⏸');
  assert.equal(elements.get('usagain-music-title').textContent, 'Us_ Again — SEVENTEEN');

  // Volume change
  ctrl.setUsAgainMusicVolume(0.35);
  assert.equal(mockAudio.volume, 0.35);
  assert.equal(storageMap.get('olu_usagain_music_vol'), '0.35');
  assert.equal(elements.get('btn-usagain-music-mute').textContent, '🔉');

  // Global Mute & Unmute sync via olu_audio_muted
  ctrl.toggleUsAgainMusicMute();
  assert.equal(storageMap.get('olu_audio_muted'), 'true');
  assert.equal(mockAudio.muted, true);
  assert.equal(mockAudio.volume, 0);
  assert.equal(elements.get('btn-usagain-music-mute').textContent, '🔇');
  assert.ok(dispatchedEvents.some(e => e.type === 'olu:audio-muted-change' && e.detail?.muted === true));

  // Unmute via external universe event (e.g. Lele unmutes in SHADOW)
  storageMap.set('olu_audio_muted', 'false');
  globalThis.window.dispatchEvent(new CustomEvent('olu:audio-muted-change', { detail: { muted: false, source: 'shadow-mood' } }));
  assert.equal(ctrl.getMusicStatus().isMuted, false);
  assert.equal(mockAudio.muted, false);
  assert.equal(mockAudio.volume, 0.35);

  // Prevent overlap: another universe starts playing -> Ela pauses immediately!
  globalThis.window.dispatchEvent(new CustomEvent('olu:universe-bgm-start', { detail: { source: 'shadow-mood' } }));
  assert.equal(ctrl.getMusicStatus().isPlaying, false, 'Ela pauses when Lele SHADOW music starts');
  assert.equal(mockAudio.paused, true);

  // Play again, then leave Ela -> pauses cleanly
  await ctrl.playUsAgainMusic();
  assert.equal(ctrl.getMusicStatus().isPlaying, true);
  ctrl.closeUsAgainWorld();
  assert.equal(ctrl.getMusicStatus().isPlaying, false, 'Audio stops when leaving Ela');
  assert.equal(mockAudio.paused, true);

  // Re-enter Ela -> no autoplay, can play again!
  ctrl.openUsAgainWorld({ uid: 'plxSNowjCkOMfUQMAwnZzQPR9Xr1' });
  assert.equal(ctrl.getMusicStatus().isPlaying, false, 'Re-entering Ela does not autoplay');
  await ctrl.playUsAgainMusic();
  assert.equal(ctrl.getMusicStatus().isPlaying, true, 'Audio plays again cleanly after returning to Ela');
  ctrl.pauseUsAgainMusic();
  assert.equal(ctrl.getMusicStatus().isPlaying, false);

  console.log('✓ 4. Play/Pause, Volume, Global Mute sync, No-Autoplay, Overlap Prevention & Re-entry tests passed');
} finally {
  globalThis.document = prevDoc;
  globalThis.window = prevWin;
  globalThis.localStorage = prevLS;
  globalThis.CustomEvent = prevCE;
}

console.log('ALL ELA (US AGAIN) MUSIC TESTS PASSED (100%)!');
