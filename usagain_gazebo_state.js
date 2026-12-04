/**
 * US AGAIN GAZEBO — THE SILENT LOTUS MEDITATION GAZEBO STATE & AUDIO ENGINE
 * Sacred Sanctuary for Ela 🪷 & Visitors in Universe US AGAIN
 * =============================================================================
 */

import { normalizeCharacterKey } from './universe_state.js';
import { safeLocalStorageSetItem } from './olu_indexeddb.js';

export const ELA_CANONICAL_UID = 'plxSNowjCkOMfUQMAwnZzQPR9Xr1';
export const ELA_CANONICAL_ID = 'ela';

// -----------------------------------------------------------------------------
// 1. SACRED LOTUS TEAS & BOTANICAL REFRESHMENTS CATALOG
// -----------------------------------------------------------------------------
export const USAGAIN_TEAS = {
  lotus_blossom: {
    id: 'lotus_blossom',
    name: 'Sacred Lotus Blossom Tea (Teh Kelopak Teratai Suci)',
    icon: '🪷',
    color: '#e879f9',
    steamColor: 'rgba(232, 121, 249, 0.65)',
    aroma: 'Keharuman lembut kelopak teratai merah muda & embun fajar danau suci',
    desc: 'Seduhan kelopak teratai murni yang dipetik saat fajar menyingsing di atas danau hening The Silent Lotus. Membawa kedamaian batin, kejernihan pikiran, dan ketenangan yang meresap ke sanubari.',
    effect: '🪷 Ketenangan Jiwa & Kedamaian Batin'
  },
  wisteria_twilight: {
    id: 'wisteria_twilight',
    name: 'Violet Wisteria Nectar (Seduhan Wisteria Lembayung)',
    icon: '🪻',
    color: '#c084fc',
    steamColor: 'rgba(192, 132, 252, 0.65)',
    aroma: 'Harum manis wisteria ungu yang menjuntai di gazebo & madu suaka',
    desc: 'Bunga wisteria ungu yang mekar lebat di atap rotunda gazebo dipadukan dengan nektar manis alami. Melepaskan seluruh penat dan ketegangan setelah seharian beraktivitas.',
    effect: '💜 Relaksasi Saraf & Pelepasan Beban Pikiran'
  },
  zen_jasmine: {
    id: 'zen_jasmine',
    name: 'Moonlit Zen Jasmine (Teh Melati Rembulan)',
    icon: '🌸',
    color: '#fbcfe8',
    steamColor: 'rgba(251, 207, 232, 0.65)',
    aroma: 'Wangi kuncup melati putih malam berpadu sejuknya angin danau',
    desc: 'Kuncup melati putih pilihan yang hanya mekar di bawah sinar rembulan ungu. Mengiringi napas meditasimu menjadi lebih teratur, ringan, dan penuh kesadaran.',
    effect: '✨ Irama Napas Tenang & Kemurnian Hati'
  },
  rose_lavender: {
    id: 'rose_lavender',
    name: 'Sacred Rose & Lavender Infusion (Infusi Mawar & Lavender)',
    icon: '🌹',
    color: '#f472b6',
    steamColor: 'rgba(244, 114, 182, 0.65)',
    aroma: 'Mawar taman suaka berpadu kuntum lavender ungu yang menenangkan',
    desc: 'Kombinasi kelopak mawar lembut dari Rose Garden suaka Ela dengan lavender ungu pegunungan. Menghangatkan dada dengan rasa aman, cinta diri, dan kehangatan.',
    effect: '💖 Kehangatan Batin & Kasih Sayang Diri'
  }
};

// -----------------------------------------------------------------------------
// 2. SWEET TREATS & PATISSERIE
// -----------------------------------------------------------------------------
export const USAGAIN_TREATS = {
  lotus_macaron: {
    id: 'lotus_macaron',
    name: 'Lavender & Lotus Macarons',
    icon: '🍬',
    desc: 'Macaron renyah lembut dengan isian ganache blueberry teratai dan taburan gula kristal ungu yang meleleh manis di lidah.'
  },
  wisteria_popcorn: {
    id: 'wisteria_popcorn',
    name: 'Butterfly Wisteria Popcorn',
    icon: '🍿',
    desc: 'Brondong jagung hangat dalam mangkuk ungu berhias kupu-kupu, dilapisi karamel vanila lembut dan taburan garam murni pegunungan.'
  },
  moonlit_boba: {
    id: 'moonlit_boba',
    name: 'Moonlit Taro Boba & Pastries',
    icon: '🧋',
    desc: 'Minuman boba taro ungu dingin dengan susu almond lembut, disajikan bersama menara kue cupcake kelopak mawar bertingkat.'
  }
};

// -----------------------------------------------------------------------------
// 3. LIGHTING ATMOSPHERES
// -----------------------------------------------------------------------------
export const USAGAIN_GAZEBO_LIGHTS = {
  moonlit_lotus: {
    id: 'moonlit_lotus',
    name: 'Moonlit Lotus Radiance (Cahaya Rembulan & Teratai)',
    icon: '🪷',
    desc: 'Pendar lembut merah muda teratai dan rembulan ungu yang meneduhkan seluruh suaka.',
    class: 'light-lotus-pink',
    filter: 'saturate(1.15) brightness(1.02)'
  },
  wisteria_violet: {
    id: 'wisteria_violet',
    name: 'Sacred Wisteria Violet (Ungu Wisteria Suaka)',
    icon: '💜',
    desc: 'Rona ungu wisteria magis yang melayang anggun di antara tirai sutra putih.',
    class: 'light-violet',
    filter: 'hue-rotate(15deg) saturate(1.2) brightness(1.02)'
  },
  zen_silver: {
    id: 'zen_silver',
    name: 'Pure Zen Silver Moonlight (Kilau Perak Meditasi)',
    icon: '🌕',
    desc: 'Cahaya perak rembulan penuh yang menembus kaca kubah, menghadirkan suasana hening tak bernoda.',
    class: 'light-silver',
    filter: 'contrast(1.06) saturate(0.95) brightness(1.08)'
  },
  candlelight_warmth: {
    id: 'candlelight_warmth',
    name: 'Warm Lantern & Candle Glow (Pendar Lentera Hangat)',
    icon: '🕯️',
    desc: 'Kilau lentera kuningan antik dan lilin aromaterapi cendana yang menghangatkan malam.',
    class: 'light-candle',
    filter: 'sepia(0.2) saturate(1.2) brightness(0.98)'
  }
};

// -----------------------------------------------------------------------------
// 4. MEDITATION & CINEMA SOUND TRACKS
// -----------------------------------------------------------------------------
export const USAGAIN_CINEMA_TRACKS = [
  {
    id: 'lotus_moonlight',
    title: 'Lotus in the Moonlight',
    duration: '04:15',
    desc: 'Dentingan koto Jepang, lonceng meditasi zen, dan desir air danau yang syahdu.'
  },
  {
    id: 'wisteria_whispers',
    title: 'Whispers of the Wisteria Canopy',
    duration: '03:50',
    desc: 'Harmoni seruling bambu shakuhachi dan gemerisik dedaunan ungu ditiup angin malam.'
  },
  {
    id: 'sanctuary_peace',
    title: 'A Sanctuary of Stillness',
    duration: '04:30',
    desc: 'Melodi piano lembut dan nyanyian bel kesadaran penuh untuk relaksasi mendalam.'
  }
];

// -----------------------------------------------------------------------------
// 5. INTERIOR INTERACTIONS (CAT & BUNNY, GAMING, TABLE, LANTERNS, SCREEN)
// -----------------------------------------------------------------------------
export const ELA_CAT_AND_BUNNY_INTERACTIONS = [
  'Kucing hitam berbulu halus sedang tidur pulas melingkar di atas sofa beludru ungu (purrr... ♡). Nafasnya begitu teratur dan damai.',
  'Di samping kucing yang tertidur, boneka kelinci putih berpita ungu tersenyum manis. Ela menaruhnya di sini sebagai teman setia saat membaca buku. 🐰🌸',
  'Kamu mengelus punggung kucing hitam dengan lembut. Ia mendengkur pelan penuh rasa aman tanpa perlu membuka matanya. 🐾',
  'Zzz... Kucing hitam menggeliat sedikit, merapatkan tubuhnya ke bantal bersulam kupu-kupu sutra. Suasana di gazebo ini memang luar biasa menenangkan. 💤',
  'Boneka kelinci putih empuk dan wangi aroma lavender. Memeluknya sejenak membuat semua kegelisahan menguap pergi. ✨'
];

export const ELA_GAMING_INTERACTIONS = [
  'Kamu menyentuh stik controller wireless warna ungu pastel... Lampu LED lavender berpendar halus, siap untuk sesi bermain game santai. 🎮✨',
  'Headset gaming putih beraksen kupu-kupu ungu memancarkan audio 3D berkualitas tinggi dengan isolasi kebisingan sempurna. 🎧💜',
  '"Di sini kamu boleh bermain game kesukaanmu tanpa tergesa-gesa. Nikmati prosesnya, santai saja." — Ela 🌸🎮',
  'Kombinasi ternyaman: sofa sutra tebal, bantal lembut, headset nirkabel, dan layar bioskop yang menampilkan rembulan malam. 🌌🎮'
];

export const ELA_TABLE_REFRESHMENTS_INTERACTIONS = [
  'Gelas boba taro dingin dengan sedotan ungu berhias kupu-kupu terasa manis dan segar! Mutiara tapiokanya kenyal lembut. 🧋💜',
  'Mangkuk besar popcorn bertabur karamel mentega dan garam laut suaka masih renyah dan harum menggoda selera. 🍿✨',
  'Menara kue bertingkat menyajikan macaron ungu, cupcake kelopak mawar, dan biskuit mentega yang manisnya pas di lidah. 🧁🪷',
  'Piring porselen berisi kue kering beraroma vanila cendana, camilan sempurna untuk menemani secangkir teh teratai hangat. 🍪🌸'
];

export const ELA_LANTERN_AND_CRYSTAL_INTERACTIONS = [
  'Bola kristal bercahaya di atas meja memancarkan rona ungu kosmik yang berputar pelan, memantulkan konstelasi bintang ke dinding gazebo. 🔮✨',
  'Lentera kuningan antik di tengah atap rotunda memancarkan pendar lilin hangat yang bergoyang lembut tertiup angin danau. 🏮🕯️',
  'Rantai kristal dan liontin bulan sabit yang menjuntai di sela wisteria berdentang merdu bagaikan genta angin surgawi. 🌙🔔',
  'Botol-botol kaca berisi pendar peri dan kunang-kunang di rak buku membiaskan kilau ungu lavender yang menenangkan pandangan. 🍶✨'
];

export const ELA_SCREEN_INTERACTIONS = [
  'Layar bioskop raksasa menyala menampilkan visualizer bulan sabit dan awan malam berarak lembut di atas danau teratai. 🎬🌙',
  'Proyektor beresolusi tinggi di bawah meja memproyeksikan partikel kelopak teratai yang melayang di udara mengikuti irama lagu. 📽️🌸',
  'Audio surround sound gazebo mengalunkan instrumen musik hening yang langsung merilekskan otot-otot bahu yang tegang. 🎶✨'
];

// -----------------------------------------------------------------------------
// 6. ELA GAZEBO PHILOSOPHY & HERO QUOTES
// -----------------------------------------------------------------------------
export const ELA_HERO_QUOTE = '"Di dalam keheningan, jiwa mekar seperti teratai di bawah rembulan. Izinkan dirimu beristirahat dan menemukan damai di suaka ini." — Ela 🪷';

export const ELA_GAZEBO_DIALOGS = [
  'Selamat datang di Meditation Gazebo suaka The Silent Lotus. Tarik napas perlahan... biarkan setiap helaan napas membawamu lebih dalam ke ketenangan batin. 🪷',
  'Duduklah di sofa empuk ini di samping kucing hitam dan boneka kelinci. Tempat ini diciptakan khusus agar kamu bisa melepas semua beban dunia. 🌸',
  'Kamu boleh memilih untuk menyeduh teh teratai, menonton film rembulan, menulis renungan di jurnal, atau sekadar berdiam diri menikmati keheningan. 🧋🎬',
  'Di sini, tidak ada tuntutan dan tidak ada yang terburu-buru. Kamu aman, kamu diterima, dan jiwamu berharga. 💜',
  'Cahaya lentera ungu dan wisteria ini menyala sepanjang malam untuk menjagamu dalam damai.'
];

// -----------------------------------------------------------------------------
// 7. ELA JURNAL RENUNGAN — PHILOSOPHY & MOODS
// -----------------------------------------------------------------------------
export const ELA_JOURNAL_MOODS = [
  { id: 'lotus_peace', label: '🪷 Keheningan Jiwa', desc: 'Menemukan kedamaian murni di kedalaman batin yang hening' },
  { id: 'gentle_gratitude', label: '🌸 Syukur & Kelembutan', desc: 'Rasa syukur tulus atas napas kehidupan dan detik berharga hari ini' },
  { id: 'mindful_stillness', label: '🧘 Meditasi Kesadaran', desc: 'Menyadari napas masuk dan napas keluar tanpa prasangka' },
  { id: 'cozy_haven', label: '🧋 Rehat Nyaman', desc: 'Menikmati malam santai bersama boba, selimut beludru, dan film favorit' },
  { id: 'lotus_friendship', label: '💌 Persahabatan Abadi', desc: 'Doa penuh kehangatan dan ketulusan untuk 8 sahabat terkasih' }
];
export const USAGAIN_JOURNAL_MOODS = ELA_JOURNAL_MOODS;

export const DEFAULT_ELA_MEMORIES = [
  {
    id: 'mem_ela_1',
    title: 'Menyaksikan Teratai Mekar di Bawah Sinar Rembulan',
    note: 'Duduk di tepi gazebo malam ini, memandangi kelopak teratai yang perlahan membuka di permukaan danau. Betapa alam mengajarkan kita untuk mekar pada waktunya sendiri tanpa perlu membandingkan diri.',
    tag: 'Keheningan',
    sticker: '🪷',
    timestamp: Date.now() - 86400000 * 4,
    author: 'Ela'
  },
  {
    id: 'mem_ela_2',
    title: 'Secangkir Teh Wisteria & Dengkuran Kucing',
    note: 'Menyeduh teh wisteria ungu yang wangi sembari memangku kucing hitam yang tidur lelap. Di saat seperti ini, kesederhanaan terasa begitu mewah dan menenangkan seluruh jiwa.',
    tag: 'Kenyamanan',
    sticker: '🧋',
    timestamp: Date.now() - 86400000 * 2,
    author: 'Ela'
  },
  {
    id: 'mem_ela_3',
    title: 'Doa Damai untuk Delapan Bintang',
    note: 'Menyalakan lentera kristal di atap rotunda seraya mengirimkan doa damai untuk Nyanya, Lala, Lele, Syma, Akhira, Ruben, dan Royan. Semoga mereka selalu dinaungi ketenteraman di mana pun berada.',
    tag: 'Persahabatan',
    sticker: '✨',
    timestamp: Date.now() - 86400000 * 1,
    author: 'Ela'
  }
];

export const DEFAULT_ELA_JOURNALS = [
  {
    id: 'ela-journal-seed-1',
    title: 'Menemukan Suaka di Dalam Diri Sendiri',
    mood: 'lotus_peace',
    content: 'Ketenangan bukanlah ketiadaan suara di luar sana, melainkan kemampuan batin untuk tetap hening saat dunia sedang berputar kencang. Gazebo ini adalah pengingat bahwa ke mana pun kita melangkah, suaka sejati selalu tersimpan di dalam diri kita yang paling dalam.',
    date: 'Malam ini',
    createdAt: Date.now() - 86400000 * 2
  },
  {
    id: 'ela-journal-seed-2',
    title: 'Kehangatan yang Menghidupkan Jiwa',
    mood: 'cozy_haven',
    content: 'Menonton cuplikan danau rembulan dari sofa beludru, ditemani sepiring kue teratai manis dan boneka kelinci putih... Terkadang yang kita butuhkan hanyalah izin untuk berhenti sejenak, menghela napas, dan merawat diri sendiri dengan penuh kelembutan.',
    date: 'Kemarin malam',
    createdAt: Date.now() - 86400000
  }
];

// -----------------------------------------------------------------------------
// 8. QUIET MOMENT AMBIENT SOUNDSCAPES
// -----------------------------------------------------------------------------
export const USAGAIN_AMBIENT_OPTIONS = [
  { id: 'temple_koto', icon: '🪷', title: 'Dentingan Koto & Lonceng Suci', desc: 'Alunan dawai koto tradisional dan dentingan bel kuil hening yang meneduhkan pikiran' },
  { id: 'lotus_water', icon: '💧', title: 'Gemericik Air Terjun & Danau', desc: 'Irama tetesan embun dan aliran air terjun danau teratai yang mengalir lembut' },
  { id: 'wind_wisteria', icon: '🍃', title: 'Semilir Angin Kanopi Wisteria', desc: 'Desir angin malam yang meniup tirai sutra dan kelopak bunga wisteria di langit gazebo' },
  { id: 'purr_cat', icon: '🐾', title: 'Dengkuran Kucing & Nafas Tenang', desc: 'Suara dengkuran ritmis kucing hitam yang tertidur pulas, menularkan ketenteraman' }
];

// -----------------------------------------------------------------------------
// 9. STORAGE MANAGEMENT (INDEXEDDB & PARTITIONED LOCALSTORAGE)
// -----------------------------------------------------------------------------
export function getUsAgainGazeboStorageKey(charKey = 'ela') {
  const normKey = normalizeCharacterKey(charKey);
  return `olu_usagain_gazebo_${normKey}`;
}

export function createDefaultUsAgainGazeboState(charKey = 'ela') {
  const normKey = normalizeCharacterKey(charKey);
  const isHost = (normKey === 'ela');
  return {
    characterId: normKey,
    currentTea: 'lotus_blossom',
    currentTreat: 'lotus_macaron',
    currentLight: 'moonlit_lotus',
    currentTrack: 'lotus_moonlight',
    teaBrewCount: isHost ? 8 : 1,
    catPetCount: isHost ? 15 : 1,
    gamePlayedCount: isHost ? 12 : 1,
    soundscapeMode: 'none',
    musicVolume: 0.7,
    memories: isHost ? JSON.parse(JSON.stringify(DEFAULT_ELA_MEMORIES)) : [
      {
        id: `mem_vis_${Date.now()}`,
        title: `Kunjungan Damai di Gazebo Teratai Ela`,
        note: `Berkunjung ke suaka keheningan milik Ela. Duduk di sofa ungu menatap danau teratai dan menikmati teh kelopak bunga yang menyejukkan.`,
        tag: 'Ketenangan',
        sticker: '🪷',
        timestamp: Date.now(),
        author: normKey
      }
    ],
    journals: isHost ? JSON.parse(JSON.stringify(DEFAULT_ELA_JOURNALS)) : [
      {
        id: `jrn_vis_${Date.now()}`,
        title: `Momen Hening di The Silent Lotus Gazebo`,
        mood: 'lotus_peace',
        content: `Malam ini aku singgah sejenak di gazebo Ela. Menghirup aroma teh teratai dan memandangi rembulan ungu, merasakan setiap ketegangan mencair dalam kedamaian.`,
        date: 'Hari ini',
        createdAt: Date.now()
      }
    ]
  };
}

export function loadUsAgainGazeboState(charKey = 'ela') {
  const normKey = normalizeCharacterKey(charKey);
  const key = getUsAgainGazeboStorageKey(normKey);
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      const defaultState = createDefaultUsAgainGazeboState(normKey);
      safeLocalStorageSetItem(key, JSON.stringify(defaultState));
      return defaultState;
    }
    const parsed = JSON.parse(raw);
    const defaults = createDefaultUsAgainGazeboState(normKey);
    return { ...defaults, ...parsed };
  } catch (err) {
    console.warn('[USAGAIN GAZEBO] Failed to load gazebo state from storage:', err);
    return createDefaultUsAgainGazeboState(normKey);
  }
}

export function saveUsAgainGazeboState(state, charKey = 'ela') {
  const normKey = normalizeCharacterKey(charKey);
  const key = getUsAgainGazeboStorageKey(normKey);
  try {
    const payload = JSON.stringify(state);
    safeLocalStorageSetItem(key, payload);
    return true;
  } catch (err) {
    console.error('[USAGAIN GAZEBO] Failed to save gazebo state to storage:', err);
    return false;
  }
}

export const USAGAIN_SHARED_MEMORIES_KEY = 'olu_usagain_gazebo_shared_memories';

export function loadSharedSanctuaryMemories() {
  try {
    const raw = localStorage.getItem(USAGAIN_SHARED_MEMORIES_KEY);
    if (!raw) {
      const seeded = JSON.parse(JSON.stringify(DEFAULT_ELA_MEMORIES));
      safeLocalStorageSetItem(USAGAIN_SHARED_MEMORIES_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : JSON.parse(JSON.stringify(DEFAULT_ELA_MEMORIES));
  } catch (err) {
    console.warn('[USAGAIN GAZEBO] Failed to load shared memories:', err);
    return JSON.parse(JSON.stringify(DEFAULT_ELA_MEMORIES));
  }
}

export function addSharedSanctuaryMemory({ authorChar = 'ela', authorName = 'Ela', title, note, sticker = '🪷', dateStr = '' }) {
  const list = loadSharedSanctuaryMemories();
  const entry = {
    id: `mem_ela_shared_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: String(title || '').trim(),
    note: String(note || '').trim(),
    tag: 'Kenangan Bersama',
    sticker: sticker || '🪷',
    dateStr: dateStr || new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
    timestamp: Date.now(),
    authorChar: normalizeCharacterKey(authorChar),
    author: authorName || normalizeCharacterKey(authorChar)
  };
  list.unshift(entry);
  safeLocalStorageSetItem(USAGAIN_SHARED_MEMORIES_KEY, JSON.stringify(list));
  return entry;
}

export function deleteSharedSanctuaryMemory(memoryId, requesterChar = 'ela') {
  const list = loadSharedSanctuaryMemories();
  const normReq = normalizeCharacterKey(requesterChar);
  const target = list.find(m => m.id === memoryId);
  if (!target) return { success: false, reason: 'not_found' };
  const owner = normalizeCharacterKey(target.authorChar || target.author || 'ela');
  if (normReq !== 'ela' && owner !== normReq) {
    return { success: false, reason: 'unauthorized' };
  }
  const filtered = list.filter(m => m.id !== memoryId);
  safeLocalStorageSetItem(USAGAIN_SHARED_MEMORIES_KEY, JSON.stringify(filtered));
  return { success: true };
}

// -----------------------------------------------------------------------------
// 10. WEB AUDIO API SYNTHESIZER ENGINE (ZERO EXTERNAL DEPENDENCY)
// -----------------------------------------------------------------------------
export function createUsAgainGazeboAudioEngine() {
  let audioCtx = null;
  let activeAmbientSources = [];
  let cinemaTimer = null;
  let currentAmbientId = 'none';
  let isCinemaPlaying = false;
  let masterGain = null;
  let volume = 0.7;

  function initContext() {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        audioCtx = new AudioContext();
        masterGain = audioCtx.createGain();
        masterGain.gain.setValueAtTime(volume, audioCtx.currentTime);
        masterGain.connect(audioCtx.destination);
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function setMasterVolume(vol) {
    volume = Math.max(0, Math.min(1, Number(vol) || 0));
    if (masterGain && audioCtx) {
      masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
      masterGain.gain.setValueAtTime(volume, audioCtx.currentTime);
    }
  }

  function getVolume() {
    return volume;
  }

  // Pure bell tone for Zen meditation singing bowl / koto bell
  function playTone(freq = 440, duration = 0.8, type = 'sine', peakGain = 0.25) {
    const ctx = initContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, peakGain * volume), ctx.currentTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(masterGain || ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + duration + 0.05);
    } catch (_) {}
  }

  // Play peaceful Zen Singing Bowl Chime (Lotus Resonance)
  function playZenBowlChime() {
    const ctx = initContext();
    if (!ctx) return;
    try {
      const freqs = [261.63, 523.25, 784.88, 1046.5]; // C4, C5, G5, C6 harmonic
      freqs.forEach((f, i) => {
        setTimeout(() => {
          playTone(f, 2.5 - i * 0.4, 'sine', 0.18 / (i + 1));
        }, i * 60);
      });
    } catch (_) {}
  }

  // Play Koto Pluck
  function playKotoPluck(pitch = 329.63) {
    const ctx = initContext();
    if (!ctx) return;
    try {
      playTone(pitch, 1.2, 'triangle', 0.22);
      playTone(pitch * 2, 0.6, 'sine', 0.08);
    } catch (_) {}
  }

  // Play gentle tea boiling / pouring sound effect
  function playTeaBrewEffect() {
    const ctx = initContext();
    if (!ctx) return;
    try {
      playTone(392.00, 0.4, 'sine', 0.15); // G4
      setTimeout(() => playTone(523.25, 0.5, 'sine', 0.18), 120); // C5
      setTimeout(() => playTone(659.25, 0.8, 'triangle', 0.22), 240); // E5
      setTimeout(() => playTone(783.99, 1.2, 'sine', 0.15), 400); // G5
    } catch (_) {}
  }

  // Play cat purr harmonic
  function playCatPurrEffect() {
    const ctx = initContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(45, ctx.currentTime);

      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.06 * volume, ctx.currentTime + 0.3);
      gain.gain.linearRampToValueAtTime(0.01 * volume, ctx.currentTime + 0.8);
      gain.gain.linearRampToValueAtTime(0.05 * volume, ctx.currentTime + 1.2);
      gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 1.8);

      osc.connect(gain);
      gain.connect(masterGain || ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 1.85);
    } catch (_) {}
  }

  // Start Cinema / Meditation Melody Loop
  function startCinemaMelody(trackId = 'lotus_moonlight') {
    initContext();
    stopCinemaMelody();
    isCinemaPlaying = true;

    // Pentatonic Lotus Melody Notes (C, D, E, G, A in Hz)
    const melodyMap = {
      lotus_moonlight: [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 440.00, 392.00],
      wisteria_whispers: [220.00, 261.63, 293.66, 329.63, 392.00, 329.63, 293.66, 261.63],
      sanctuary_peace: [261.63, 329.63, 392.00, 523.25, 659.25, 523.25, 392.00, 329.63]
    };

    const notes = melodyMap[trackId] || melodyMap.lotus_moonlight;
    let step = 0;

    playTone(notes[0], 2.2, 'sine', 0.16);

    cinemaTimer = setInterval(() => {
      if (!isCinemaPlaying) return;
      step = (step + 1) % notes.length;
      const freq = notes[step];
      playTone(freq, 2.4, 'sine', 0.15);
      if (step % 2 === 0) {
        setTimeout(() => playTone(freq * 0.5, 3.0, 'triangle', 0.08), 80);
      }
    }, 2200);
  }

  function stopCinemaMelody() {
    isCinemaPlaying = false;
    if (cinemaTimer) {
      clearInterval(cinemaTimer);
      cinemaTimer = null;
    }
  }

  function stopAmbient() {
    activeAmbientSources.forEach(src => {
      try {
        if (src.stop) src.stop();
        if (src.disconnect) src.disconnect();
      } catch (_) {}
    });
    activeAmbientSources = [];
    currentAmbientId = 'none';
  }

  // Start continuous procedural ambient soundscape
  function startAmbient(ambientId) {
    const ctx = initContext();
    stopAmbient();
    if (!ctx || !ambientId || ambientId === 'none') {
      currentAmbientId = 'none';
      return;
    }
    currentAmbientId = ambientId;

    try {
      if (ambientId === 'lotus_water') {
        const bufferSize = ctx.sampleRate * 3;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          data[i] = (b0 + b1 + b2) * 0.12;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(340, ctx.currentTime);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.18 * volume, ctx.currentTime);

        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.setValueAtTime(0.14, ctx.currentTime);
        lfoGain.gain.setValueAtTime(120, ctx.currentTime);
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain || ctx.destination);
        noise.start();
        lfo.start();
        activeAmbientSources.push(noise, lfo, gain, filter);
      } else if (ambientId === 'temple_koto') {
        const kotoInterval = setInterval(() => {
          if (currentAmbientId !== 'temple_koto' || !audioCtx) {
            clearInterval(kotoInterval);
            return;
          }
          const freqs = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25];
          const freq = freqs[Math.floor(Math.random() * freqs.length)];
          playKotoPluck(freq);
        }, 2100);
        playZenBowlChime();
        activeAmbientSources.push({ stop: () => clearInterval(kotoInterval) });
      } else if (ambientId === 'wind_wisteria') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(98.0, ctx.currentTime);
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.setValueAtTime(0.18, ctx.currentTime);
        lfoGain.gain.setValueAtTime(18, ctx.currentTime);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        gain.gain.setValueAtTime(0.06 * volume, ctx.currentTime);
        osc.connect(gain);
        gain.connect(masterGain || ctx.destination);
        osc.start();
        lfo.start();
        activeAmbientSources.push(osc, lfo, gain);
      } else if (ambientId === 'purr_cat') {
        const purrInterval = setInterval(() => {
          if (currentAmbientId !== 'purr_cat' || !audioCtx) {
            clearInterval(purrInterval);
            return;
          }
          playCatPurrEffect();
        }, 2200);
        playCatPurrEffect();
        activeAmbientSources.push({ stop: () => clearInterval(purrInterval) });
      }
    } catch (_) {}
  }

  return {
    initContext,
    initAudioContext: initContext,
    setMasterVolume,
    setVolume: setMasterVolume,
    getVolume,
    playTone,
    playZenBowlChime,
    playKotoPluck,
    playTeaBrewEffect,
    playCatPurrEffect,
    playCatPurrTone: playCatPurrEffect,
    startCinemaMelody,
    stopCinemaMelody,
    startAmbient,
    setAmbientSoundscape: startAmbient,
    stopAmbient,
    getIsCinemaPlaying: () => isCinemaPlaying,
    isMusicPlaying: () => isCinemaPlaying,
    getCurrentAmbientId: () => currentAmbientId,
    getCurrentAmbient: () => currentAmbientId
  };
}
