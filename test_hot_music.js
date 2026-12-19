import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  HOT_TRACK_TITLE,
  HOT_TRACK_ARTIST,
  HOT_TRACK_DISPLAY,
  HOT_AUDIO_URL,
  initHotWorld
} from './hot_view.js';
import {
  SHADOW_TRACK_DISPLAY,
  SHADOW_AUDIO_URL
} from './shadow_mood_view.js';
import {
  USAGAIN_TRACK_DISPLAY,
  USAGAIN_AUDIO_URL
} from './usagain_view.js';

console.log('=== TEST SUITE: ROYAN (HOT — ENCHANTED ELVEN SANCTUARY) MUSIC PLAYER & SHARED AUDIO ===');

// 1. Verify actual audio file in Audio/ directory
const expectedFile = './Audio/HOT - Seventeen [LIRIK SUB INDO](MP3_160K).mp3';
assert.ok(fs.existsSync(expectedFile), 'Audio file HOT - Seventeen exists in Audio/');
const stat = fs.statSync(expectedFile);
assert.ok(stat.size > 1_000_000, `Audio file is valid full-length MP3 (${stat.size} bytes)`);
assert.equal(HOT_TRACK_TITLE, 'HOT');
assert.equal(HOT_TRACK_ARTIST, 'SEVENTEEN');
assert.equal(HOT_TRACK_DISPLAY, 'HOT — SEVENTEEN');
assert.ok(
  decodeURIComponent(HOT_AUDIO_URL).includes('HOT - Seventeen [LIRIK SUB INDO](MP3_160K).mp3'),
  'HOT_AUDIO_URL points to exact Royan MP3'
);
assert.notEqual(HOT_AUDIO_URL, SHADOW_AUDIO_URL, 'Royan audio is distinct from Lele SHADOW audio');
assert.notEqual(HOT_AUDIO_URL, USAGAIN_AUDIO_URL, 'Royan audio is distinct from Ela US AGAIN audio');
assert.equal(SHADOW_TRACK_DISPLAY, '♫ Shadow — SEVENTEEN', 'Lele SHADOW track metadata untouched');
assert.equal(USAGAIN_TRACK_DISPLAY, 'Us_ Again — SEVENTEEN', 'Ela US AGAIN track metadata untouched');
console.log('✓ 1. Audio file verification & track metadata passed');

// 2. Verify index.html & hot.css markup & responsive rules
const html = fs.readFileSync('./index.html', 'utf8');
assert.ok(html.includes('id="hot-music-player"'), 'index.html has #hot-music-player');
assert.ok(html.includes('id="hot-music-title"'), 'index.html has #hot-music-title');
assert.ok(html.includes('HOT — SEVENTEEN'), 'index.html displays HOT — SEVENTEEN');
assert.ok(html.includes('id="btn-hot-music-play"'), 'index.html has play/pause button');
assert.ok(html.includes('id="btn-hot-music-mute"'), 'index.html has mute button');
assert.ok(html.includes('id="slider-hot-music-vol"'), 'index.html has volume slider');
assert.ok(html.includes('<audio id="hot-mood-audio" preload="none" loop></audio>'), 'index.html has non-autoplay <audio>');
assert.ok(!html.includes('id="hot-mood-audio" autoplay'), 'No autoplay attribute on Royan <audio>');

const css = fs.readFileSync('./hot.css', 'utf8');
assert.ok(css.includes('.hot-music-vol-slider'), 'hot.css styles volume slider');
assert.ok(css.includes('.btn-hot-music-mute'), 'hot.css styles mute button');
assert.ok(css.includes('.hot-play-btn.is-playing'), 'hot.css styles active Elven playing state');
assert.ok(css.includes('@media (max-width: 768px)'), 'hot.css includes mobile portrait breakpoint');
assert.ok(css.includes('@media (max-height: 480px) and (orientation: landscape)'), 'hot.css includes mobile landscape breakpoint');

// 3. Verify universes_view.js cross-universe audio wiring (Lele, Nyanya, Lala, Pinwheel, Yawn, Ela, Royan)
const uvSrc = fs.readFileSync('./universes_view.js', 'utf8');
assert.ok(uvSrc.includes('function pauseHotMusicSafe'), 'universes_view.js defines pauseHotMusicSafe');
assert.ok(uvSrc.includes('playHotMusic:'), 'universes_view.js exposes playHotMusic');
assert.ok(uvSrc.includes('pauseHotMusic:'), 'universes_view.js exposes pauseHotMusic');
assert.ok(uvSrc.includes('pauseKidultMusicSafe'), 'Nyanya KIDULT music controller intact');
assert.ok(uvSrc.includes('pauseToYouMusicSafe'), 'Lala TO YOU music controller intact');
assert.ok(uvSrc.includes('pauseUsAgainMusicSafe'), 'Ela US AGAIN music controller intact');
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
      toggle: (c, force) => (force === undefined
        ? (classes.has(c) ? classes.delete(c) : classes.add(c))
        : (force ? classes.add(c) : classes.delete(c))),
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
    querySelector: () => null,
    ...extra
  };
}

const mockAudio = createMockEl('hot-mood-audio', {
  src: '',
  preload: 'none',
  loop: false,
  autoplay: false,
  muted: false,
  volume: 1,
  paused: true,
  currentTime: 0,
  duration: 197,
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
  ['view-hot-world', createMockEl('view-hot-world')],
  ['hot-music-player', createMockEl('hot-music-player')],
  ['hot-music-disc', createMockEl('hot-music-disc')],
  ['hot-music-title', createMockEl('hot-music-title')],
  ['hot-music-sub', createMockEl('hot-music-sub')],
  ['hot-music-progress-fill', createMockEl('hot-music-progress-fill')],
  ['btn-hot-music-play', createMockEl('btn-hot-music-play')],
  ['hot-play-icon', createMockEl('hot-play-icon')],
  ['btn-hot-music-mute', createMockEl('btn-hot-music-mute')],
  ['slider-hot-music-vol', createMockEl('slider-hot-music-vol')],
  ['btn-hot-mood-play', createMockEl('btn-hot-mood-play')],
  ['hot-mood-music-icon', createMockEl('hot-mood-music-icon')],
  ['hot-mood-song', createMockEl('hot-mood-song')],
  ['hot-mood-audio', mockAudio]
]);

const storageMap = new Map();
const windowListeners = new Map();
const dispatchedEvents = [];

const prevDoc = globalThis.document;
const prevWin = globalThis.window;
const prevLS = globalThis.localStorage;
const prevCE = globalThis.CustomEvent;
const prevRAF = globalThis.requestAnimationFrame;
const prevCAF = globalThis.cancelAnimationFrame;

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
  querySelectorAll: () => [],
  addEventListener: () => {}
};
globalThis.requestAnimationFrame = () => 1;
globalThis.cancelAnimationFrame = () => {};

try {
  let otherAudioPausedCount = 0;
  const ctrl = initHotWorld({
    onPauseOtherAudio: () => { otherAudioPausedCount += 1; }
  });

  // No autoplay on init or entering Royan
  assert.equal(mockAudio.autoplay, false);
  assert.equal(ctrl.getMusicStatus().isPlaying, false);
  ctrl.openHotWorld({ uid: 'swBN9XodDWRuHE5YbYmeoytrcAx2' });
  assert.equal(ctrl.getMusicStatus().isPlaying, false, 'Entering Royan must NOT autoplay');
  assert.equal(mockAudio.playCount, 0);

  // Play
  await ctrl.playHotMusic();
  assert.equal(ctrl.getMusicStatus().isPlaying, true);
  assert.equal(mockAudio.paused, false);
  assert.equal(otherAudioPausedCount, 1, 'Playing Royan music pauses other universe audio');
  assert.ok(
    dispatchedEvents.some(e => e.type === 'olu:universe-bgm-start' && e.detail?.source === 'hot-mood'),
    'Dispatches shared olu:universe-bgm-start event'
  );
  assert.equal(elements.get('hot-play-icon').textContent, '⏸');
  assert.equal(elements.get('hot-mood-music-icon').textContent, '⏸', 'Mood card play icon stays synced');
  assert.equal(elements.get('hot-music-title').textContent, 'HOT — SEVENTEEN');
  assert.equal(elements.get('hot-mood-song').textContent, '♫ HOT — SEVENTEEN');

  // Volume change
  ctrl.setHotMusicVolume(0.35);
  assert.equal(mockAudio.volume, 0.35);
  assert.equal(storageMap.get('olu_hot_music_vol'), '0.35');
  assert.equal(elements.get('btn-hot-music-mute').textContent, '🔉');

  // Global Mute & Unmute sync via olu_audio_muted
  ctrl.toggleHotMusicMute();
  assert.equal(storageMap.get('olu_audio_muted'), 'true');
  assert.equal(mockAudio.muted, true);
  assert.equal(mockAudio.volume, 0);
  assert.equal(elements.get('btn-hot-music-mute').textContent, '🔇');
  assert.ok(dispatchedEvents.some(e => e.type === 'olu:audio-muted-change' && e.detail?.muted === true));

  // Unmute via external universe event (e.g. Lele unmutes in SHADOW)
  storageMap.set('olu_audio_muted', 'false');
  globalThis.window.dispatchEvent(new CustomEvent('olu:audio-muted-change', { detail: { muted: false, source: 'shadow-mood' } }));
  assert.equal(ctrl.getMusicStatus().isMuted, false);
  assert.equal(mockAudio.muted, false);
  assert.equal(mockAudio.volume, 0.35);

  // Prevent overlap: another universe starts playing -> Royan pauses immediately
  globalThis.window.dispatchEvent(new CustomEvent('olu:universe-bgm-start', { detail: { source: 'shadow-mood' } }));
  assert.equal(ctrl.getMusicStatus().isPlaying, false, 'Royan pauses when Lele SHADOW music starts');
  assert.equal(mockAudio.paused, true);

  // Play again, then Ela starts -> Royan pauses immediately
  await ctrl.playHotMusic();
  assert.equal(ctrl.getMusicStatus().isPlaying, true);
  globalThis.window.dispatchEvent(new CustomEvent('olu:universe-bgm-start', { detail: { source: 'usagain-mood' } }));
  assert.equal(ctrl.getMusicStatus().isPlaying, false, 'Royan pauses when Ela US AGAIN music starts');

  // Play again, then leave Royan -> pauses cleanly
  await ctrl.playHotMusic();
  assert.equal(ctrl.getMusicStatus().isPlaying, true);
  ctrl.closeHotWorld();
  assert.equal(ctrl.getMusicStatus().isPlaying, false, 'Audio stops when leaving Royan');
  assert.equal(mockAudio.paused, true);

  // Re-enter Royan -> no autoplay, can play again!
  ctrl.openHotWorld({ uid: 'swBN9XodDWRuHE5YbYmeoytrcAx2' });
  assert.equal(ctrl.getMusicStatus().isPlaying, false, 'Re-entering Royan does not autoplay');
  await ctrl.playHotMusic();
  assert.equal(ctrl.getMusicStatus().isPlaying, true, 'Audio plays again cleanly after returning to Royan');
  ctrl.pauseHotMusic();
  assert.equal(ctrl.getMusicStatus().isPlaying, false);

  console.log('✓ 4. Play/Pause, Volume, Global Mute sync, No-Autoplay, Overlap Prevention & Re-entry tests passed');
} finally {
  globalThis.document = prevDoc;
  globalThis.window = prevWin;
  globalThis.localStorage = prevLS;
  globalThis.CustomEvent = prevCE;
  globalThis.requestAnimationFrame = prevRAF;
  globalThis.cancelAnimationFrame = prevCAF;
}

console.log('ALL ROYAN (HOT) MUSIC TESTS PASSED (100%)!');
