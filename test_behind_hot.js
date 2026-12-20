import fs from 'node:fs';
import assert from 'node:assert/strict';
import {
  HOT_YOUTUBE_VIDEO_ID,
  HOT_YOUTUBE_EMBED_URL,
  HOT_AUTHOR_LETTER_TEXT
} from './hot_behind_view.js';

console.log('🌿 STARTING BEHIND THE HOT (ROYAN — YOUTUBE VIDEO) TEST SUITE 🌿\n');

// 1. Check Required Files & Assets
const requiredFiles = [
  'hot_behind.css',
  'hot_behind_view.js',
  'Audio/HOT - Seventeen [LIRIK SUB INDO](MP3_160K).mp3',
  'public/assets/hot_world_bg.jpg',
  'public/assets/card_royan_hd.jpg',
  'public/assets/portrait_royan_hd.jpg',
  'public/assets/avatar_royan_hd.jpg'
];

requiredFiles.forEach((file) => {
  assert.ok(fs.existsSync(file), `Missing required file: ${file}`);
});
console.log('✓ 1. Required files and Royan visual/audio assets exist');

const html = fs.readFileSync('index.html', 'utf8');
const css = fs.readFileSync('hot_behind.css', 'utf8');
const js = fs.readFileSync('hot_behind_view.js', 'utf8');
const hotViewJs = fs.readFileSync('hot_view.js', 'utf8');
const univJs = fs.readFileSync('universes_view.js', 'utf8');

// 2. CSS Linked in <head>
assert.ok(html.includes('<link rel="stylesheet" href="/hot_behind.css">'), 'hot_behind.css linked in index.html');

// 3. Shortcut button & Overlay Structure
assert.ok(html.includes('id="btn-hot-nav-behind"'), '#btn-hot-nav-behind shortcut exists in Royan HUD');
assert.ok(html.includes('id="hot-behind-overlay"'), '#hot-behind-overlay exists');
assert.ok(html.includes('id="btn-back-hot-behind"'), '#btn-back-hot-behind exists');
assert.ok(html.includes('id="btn-close-hot-behind"'), '#btn-close-hot-behind exists');
assert.ok(html.includes('id="hot-behind-progress-bar"'), '#hot-behind-progress-bar exists');
assert.ok(html.includes('id="hot-behind-intro"'), '#hot-behind-intro exists');
assert.ok(html.includes('id="btn-hot-begin-journey"'), '#btn-hot-begin-journey exists');
for (let i = 1; i <= 5; i++) {
  assert.ok(html.includes(`id="hot-behind-chapter-${i}"`), `Chapter panel ${i} exists`);
}
console.log('✓ 2 & 3. Stylesheet link, shortcut, overlay root, opening scene & 5 chapters verified');

// 4. Content Accuracy (Chapter I–III untouched)
['Observant &amp; Wise', 'Independent', 'Loyal &amp; Kind', 'Protective'].forEach((trait) => {
  assert.ok(html.includes(trait), `Elf trait "${trait}" present in Chapter I`);
});
assert.ok(html.includes('Why HOT?'), 'Chapter II title Why HOT? present');
assert.ok(html.includes('Enchanted Elven Sanctuary'), 'Universe name Enchanted Elven Sanctuary present');
assert.ok(html.includes('card_royan_hd.jpg'), 'Chapter I uses card_royan_hd.jpg');
assert.ok(html.includes('portrait_royan_hd.jpg'), 'Chapter II uses portrait_royan_hd.jpg');
assert.ok(html.includes('avatar_royan_hd.jpg'), 'Chapter III uses avatar_royan_hd.jpg');
console.log('✓ 4. Royan character traits, Why HOT?, and Elven Sanctuary content verified');

// 5. Strict Verbatim Author's Letter Check (Chapter IV)
const expectedParagraphs = [
  'For Royan — From Your Author',
  'Makasih ya, Yan, udah mau jadi temanku. Makasih juga udah mau bantuin kita kalau lagi kesusahan. Kita beruntung banget bisa punya teman kayak kamu.',
  'Maaf ya kalau selama ini mungkin kita sering ngerepotin kamu. Tapi percaya deh, kita sebenarnya kagum sama kamu. Walaupun ada orang-orang yang pernah ngeremehin kamu, kamu selalu punya cara buat buktiin semuanya lewat hasil nyata. Kita percaya sama kamu, kok. Seorang Royan nggak mungkin gampang nyerah, kan?',
  'Seneng rasanya kita bisa lulus bareng, walaupun sekarang tinggal kita berempat. Semoga setelah ini kita nggak jadi asing satu sama lain, ya. Semoga sesibuk apa pun nanti, kita masih bisa saling menyapa dan sesekali berbagi cerita.',
  'Teruslah jadi Royan yang kita kenal. Tetap berani menghadapi apa pun, tetap punya pendirian, dan jangan lupa kalau ada orang-orang yang percaya sama kemampuan kamu.',
  'Doa-doa baik selalu menyertai langkah kamu, Yan. Semoga banyak hal baik datang ke hidup kamu, dan semoga semua usaha yang selama ini kamu perjuangkan bisa membawa kamu ke tempat yang memang pantas kamu dapatkan.'
];
const expectedLetter = [...expectedParagraphs, 'With warm wishes,\nYour Author.'].join('\n\n');
assert.equal(HOT_AUTHOR_LETTER_TEXT, expectedLetter, 'Exported Author Letter matches verbatim');
const letterBlockMatch = html.match(/id="hot-author-letter-body">([\s\S]*?)<\/div>/);
assert.ok(letterBlockMatch, '#hot-author-letter-body exists in index.html');
const strippedLetterText = letterBlockMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
assert.equal(strippedLetterText, expectedParagraphs.join(' '), 'Author Letter DOM body matches exact verbatim text');
const chapter4Slice = html.slice(
  html.indexOf('id="hot-behind-chapter-4"'),
  html.indexOf('id="hot-behind-chapter-5"')
);
assert.ok(chapter4Slice.includes('With warm wishes,'), 'Sign-off line "With warm wishes," present');
assert.ok(chapter4Slice.includes('Your Author.'), 'Sign-off author "Your Author." present');
assert.ok(!chapter4Slice.includes('Dari temenmu,'), 'Old sign-off removed');
assert.ok(!chapter4Slice.includes('kayak lu'), 'Old casual pronoun "lu" removed');
assert.ok(html.includes('id="btn-hot-letter-replay"'), 'Letter replay button exists');
assert.ok(html.includes('id="btn-hot-letter-keep"'), 'Letter keep button exists');
assert.ok(html.includes('id="btn-hot-letter-return"'), 'Letter return button exists');
console.log('✓ 5. Exact verbatim Author\'s Letter verified');

// 6. Official Embedded YouTube Video Player in Epilogue (NO Behind audio player, NO external YT link, NO autoplay)
const behindOverlaySlice = html.slice(
  html.indexOf('id="hot-behind-overlay"'),
  html.indexOf('id="hot-gecko-sanctuary-overlay"')
);
assert.equal(HOT_YOUTUBE_VIDEO_ID, 'A0D8zFpsfCc', 'YouTube Video ID is A0D8zFpsfCc');
assert.ok(
  HOT_YOUTUBE_EMBED_URL.startsWith('https://www.youtube-nocookie.com/embed/A0D8zFpsfCc?enablejsapi=1'),
  'Uses official YouTube nocookie embed URL with enablejsapi=1'
);
assert.ok(!HOT_YOUTUBE_EMBED_URL.includes('autoplay=1'), 'YouTube embed URL must NOT include autoplay=1');
assert.ok(behindOverlaySlice.includes('id="hot-youtube-iframe"'), 'Embedded YouTube iframe #hot-youtube-iframe present');
assert.ok(behindOverlaySlice.includes(HOT_YOUTUBE_EMBED_URL), 'iframe src matches official HOT YouTube embed URL');
assert.ok(behindOverlaySlice.includes('class="hot-youtube-box"'), '16:9 responsive YouTube container present');
assert.ok(behindOverlaySlice.includes('id="btn-hot-song-toggle"'), 'Play/Pause Video toggle button present');
assert.ok(!behindOverlaySlice.includes('<audio'), 'No <audio> element inside Behind Royan');
assert.ok(!behindOverlaySlice.includes('slider-hot-behind-song-vol'), 'Behind-specific audio slider removed');
assert.ok(!behindOverlaySlice.includes('btn-hot-behind-song-mute'), 'Behind-specific audio mute button removed');
assert.ok(!behindOverlaySlice.includes('hot-youtube-ref-link'), 'External YouTube redirect link removed');
assert.ok(!behindOverlaySlice.includes('target="_blank"'), 'No external tab link in Behind media section');
assert.ok(js.includes('playHotBehindVideo'), 'playHotBehindVideo exported');
assert.ok(js.includes('pauseHotBehindVideo'), 'pauseHotBehindVideo exported');
assert.ok(js.includes('stopHotBehindVideo'), 'stopHotBehindVideo exported');
assert.ok(js.includes("source: 'hot-behind-video'"), 'Dispatches olu:universe-bgm-start to prevent audio overlap');
console.log('✓ 6. Official YouTube IFrame Embed (A0D8zFpsfCc), controls, and overlap prevention verified');

// 7. Main HUD Audio Player Outside Behind Remains Untouched
assert.ok(html.includes('id="hot-music-player"'), 'Royan main HUD audio player untouched');
assert.ok(html.includes('<audio id="hot-mood-audio" preload="none" loop></audio>'), 'Royan main <audio> untouched');
assert.ok(hotViewJs.includes('initHotBehindView'), 'initHotBehindView wired in hot_view.js');
assert.ok(univJs.includes('openBehindHot:'), 'openBehindHot wired in universes_view.js');
console.log('✓ 7. Main HUD audio player and controller wiring intact');

// 8. Responsive 16:9 CSS & Elven Palette
assert.ok(css.includes('.hot-youtube-box'), 'hot_behind.css defines .hot-youtube-box');
assert.ok(css.includes('aspect-ratio: 16 / 9'), 'hot_behind.css enforces 16:9 aspect ratio');
assert.ok(css.includes('@media (max-width: 960px)'), 'Tablet breakpoint present');
assert.ok(css.includes('@media (max-width: 640px)'), 'Mobile portrait breakpoint present');
assert.ok(css.includes('@media (max-height: 480px) and (orientation: landscape)'), 'Mobile landscape breakpoint present');
console.log('✓ 8. Responsive 16:9 YouTube CSS and Elven Sanctuary breakpoints verified');

console.log('\n🎉 ALL BEHIND THE HOT (YOUTUBE VIDEO) TESTS PASSED (100%)! 🎉');
