/**
 * CIVIL ENGINEERING LAB — RUBEN (ASH / THE DRAGON'S DEN)
 * State, 2D Laboratory Architecture, Deterministic Civil Engineering Simulators,
 * Project Archive, XP Progression & Achievement Engine.
 * Persistence reuses Dragon's Den storage (`dragon_den_state.js` -> `olu_indexeddb.js`).
 * =============================================================================
 */

import {
  loadDragonDenState,
  saveDragonDenState,
  hydrateDragonDenState,
  ensureDragonDenEngineeringSchema
} from './dragon_den_state.js';

// -----------------------------------------------------------------------------
// 1. 2D LABORATORY ROOM CONFIG (MOVEMENT BOUNDS, OBSTACLES & WORKSTATIONS)
// -----------------------------------------------------------------------------
export const ASH_LAB_ROOM_CONFIG = {
  id: 'ash_engineering_lab',
  name: "Civil Engineering Lab — Ruben's Ash Studio",
  subtitle: 'Laboratorium Arsitektur, Simulasi Jembatan, Analisis Struktur & Uji Material Naga',
  spawnX: 50,
  spawnY: 56,
  bounds: { minX: 9, maxX: 91, minY: 28, maxY: 84 },
  obstacles: [
    // Upper row workstations
    { id: 'obs_blueprint_desk', label: 'Meja Gambar Arsitektur', minX: 11, maxX: 30, minY: 32, maxY: 48 },
    { id: 'obs_bridge_table', label: 'Meja Konstruksi Miniatur', minX: 40, maxX: 60, minY: 32, maxY: 47 },
    { id: 'obs_structure_rig', label: 'Area Pengujian Struktur', minX: 70, maxX: 89, minY: 32, maxY: 49 },
    // Lower row workstations
    { id: 'obs_material_bench', label: 'Meja Pengujian Material', minX: 14, maxX: 35, minY: 64, maxY: 80 },
    { id: 'obs_archive_shelf', label: 'Rak Blueprint & Arsip Proyek', minX: 65, maxX: 87, minY: 64, maxY: 80 },
    // Decorative instrument stand in bottom-center
    { id: 'obs_theodolite_decor', label: 'Instrumen Theodolite & Kompas Skala', minX: 46, maxX: 54, minY: 74, maxY: 83 }
  ],
  workstations: [
    {
      id: 'ws_blueprint',
      x: 20.5,
      y: 41,
      icon: '📐',
      shortTitle: 'Meja Gambar',
      label: 'Meja Gambar Arsitektur',
      activity: 'blueprint',
      prompt: '✦ [E] Buka Architecture Blueprint'
    },
    {
      id: 'ws_bridge',
      x: 50,
      y: 40,
      icon: '🌉',
      shortTitle: 'Konstruksi Jembatan',
      label: 'Meja Konstruksi Miniatur',
      activity: 'bridge',
      prompt: '✦ [E] Buka Bridge Construction'
    },
    {
      id: 'ws_structure',
      x: 79.5,
      y: 41,
      icon: '🏛️',
      shortTitle: 'Pengujian Struktur',
      label: 'Area Pengujian Struktur',
      activity: 'structure',
      prompt: '✦ [E] Buka Structural Engineering'
    },
    {
      id: 'ws_material',
      x: 24.5,
      y: 71,
      icon: '🧪',
      shortTitle: 'Uji Material',
      label: 'Meja Pengujian Material',
      activity: 'material',
      prompt: '✦ [E] Buka Material Testing'
    },
    {
      id: 'ws_archive',
      x: 76,
      y: 71,
      icon: '🗂️',
      shortTitle: 'Rak Arsip',
      label: 'Rak Blueprint & Arsip Proyek',
      activity: 'archive',
      prompt: '✦ [E] Buka Project Archive'
    },
    {
      id: 'ws_board',
      x: 50,
      y: 26,
      icon: '🏆',
      shortTitle: 'Papan Pencapaian',
      label: 'Papan Pencapaian Proyek',
      activity: 'achievements',
      prompt: '✦ [E] Lihat Papan Pencapaian & XP'
    }
  ]
};

// -----------------------------------------------------------------------------
// 2. ACHIEVEMENTS CATALOG
// -----------------------------------------------------------------------------
export const ASH_LAB_ACHIEVEMENTS = [
  {
    id: 'ach_first_blueprint',
    title: 'Perancang Denah Kastil',
    icon: '📐',
    desc: 'Menyelesaikan proyek pertama di Architecture Blueprint.',
    bonusXp: 25
  },
  {
    id: 'ach_bridge_builder',
    title: 'Pembangun Jembatan Naga',
    icon: '🌉',
    desc: 'Berhasil menyusun dan meluluskan uji beban Bridge Construction.',
    bonusXp: 30
  },
  {
    id: 'ach_structural_sage',
    title: 'Penjaga Kestabilan ASH',
    icon: '🏛️',
    desc: 'Meraih status STABIL pada simulasi Structural Engineering.',
    bonusXp: 30
  },
  {
    id: 'ach_material_master',
    title: 'Pakar Empat Material',
    icon: '🧪',
    desc: 'Berhasil mencocokkan karakteristik Kayu, Batu, Logam & Beton pada Material Testing.',
    bonusXp: 25
  },
  {
    id: 'ach_dragon_chief_engineer',
    title: 'Kepala Insinyur The Dragon\'s Den',
    icon: '🐉',
    desc: 'Menyelesaikan minimal 6 proyek teknik sipil lintas semua workstation.',
    bonusXp: 60
  }
];

// -----------------------------------------------------------------------------
// 3A. WORKSTATION A — ARCHITECTURE BLUEPRINT PROJECTS
// -----------------------------------------------------------------------------
export const BLUEPRINT_ROOMS = {
  gate: { id: 'gate', name: 'Gerbang Utama', icon: '🚪', color: '#f97316' },
  hub: { id: 'hub', name: 'Koridor Pusat', icon: '🧭', color: '#8b5cf6' },
  telescope: { id: 'telescope', name: 'Ruang Teleskop', icon: '🔭', color: '#38bdf8' },
  storage: { id: 'storage', name: 'Gudang Logistik', icon: '📦', color: '#fbbf24' },
  studio: { id: 'studio', name: 'Studio Gambar', icon: '📐', color: '#c084fc' },
  generator: { id: 'generator', name: 'Generator Bara', icon: '🔥', color: '#ef4444' },
  garden: { id: 'garden', name: 'Taman Kristal', icon: '🌿', color: '#34d399' },
  tower: { id: 'tower', name: 'Menara Penguat', icon: '🗼', color: '#a855f7' }
};

export const BLUEPRINT_PROJECTS = [
  {
    id: 'bp_watchpost',
    title: 'Pos Pengamat Sayap Naga',
    difficulty: 'Mudah',
    xp: 50,
    cols: 3,
    rows: 3,
    brief: 'Rancang pos pantau langit 3×3 di tebing utara Dragon\'s Den.',
    rulesDesc: [
      'Tempatkan Gerbang Utama (🚪) pada baris paling bawah (baris 3).',
      'Tempatkan Ruang Teleskop (🔭) pada baris paling atas (baris 1) untuk pandangan bebas.',
      'Tempatkan Koridor Pusat (🧭) tepat di tengah (baris 2, kolom 2) sebagai penghubung.',
      'Tempatkan Gudang Logistik (📦) bersebelahan langsung dengan Koridor Pusat.'
    ],
    requiredRooms: ['gate', 'telescope', 'hub', 'storage']
  },
  {
    id: 'bp_ash_lab_wing',
    title: 'Balai Riset Sayap ASH',
    difficulty: 'Sedang',
    xp: 75,
    cols: 4,
    rows: 3,
    brief: 'Tata ulang laboratorium riset 4×3 agar area tenang terpisah dari getaran generator.',
    rulesDesc: [
      'Gerbang Utama (🚪) berada di tepi bawah (baris 3).',
      'Studio Gambar (📐) ditempatkan tidak bersebelahan dengan Generator Bara (🔥).',
      'Menara Penguat (🗼) harus bersebelahan langsung dengan Generator Bara (🔥).',
      'Sertakan Taman Kristal (🌿) di tepi luar (kolom 1/4 atau baris 1/3) untuk sirkulasi udara.'
    ],
    requiredRooms: ['gate', 'studio', 'generator', 'tower', 'garden']
  },
  {
    id: 'bp_snow_fortress',
    title: 'Kompleks Benteng Lembah Salju',
    difficulty: 'Sulit',
    xp: 100,
    cols: 4,
    rows: 4,
    brief: 'Rancang tata letak benteng pertahanan & riset 4×4 yang efisien dan aman.',
    rulesDesc: [
      'Gerbang Utama (🚪) berada di baris paling bawah (baris 4).',
      'Koridor Pusat (🧭) terhubung (bersebelahan) dengan minimal 2 ruangan lainnya.',
      'Ruang Teleskop (🔭) dan Menara Penguat (🗼) berada di baris atas (baris 1 atau 2).',
      'Gudang Logistik (📦) dan Generator Bara (🔥) terpisah (tidak bersebelahan langsung).'
    ],
    requiredRooms: ['gate', 'hub', 'telescope', 'tower', 'storage', 'generator']
  }
];

function manhattanDist(idxA, idxB, cols) {
  const ax = idxA % cols;
  const ay = Math.floor(idxA / cols);
  const bx = idxB % cols;
  const by = Math.floor(idxB / cols);
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

function isEdgeCell(idx, cols, rows) {
  const x = idx % cols;
  const y = Math.floor(idx / cols);
  return x === 0 || x === cols - 1 || y === 0 || y === rows - 1;
}

export function evaluateBlueprintDesign(projectId, gridCells = []) {
  const project = BLUEPRINT_PROJECTS.find((p) => p.id === projectId);
  if (!project) return { passed: false, score: 0, checks: [], feedback: 'Proyek blueprint tidak ditemukan.' };

  const { cols, rows, requiredRooms } = project;
  const findIdx = (roomId) => gridCells.findIndex((c) => c === roomId);
  const checks = [];

  // 1. Kelengkapan semua ruangan wajib (dan tidak ada duplikat ganda membingungkan)
  const missing = requiredRooms.filter((r) => findIdx(r) === -1);
  checks.push({
    ok: missing.length === 0,
    label: missing.length === 0
      ? 'Semua ruangan wajib sudah ditempatkan pada denah.'
      : `Masih kurang ruangan: ${missing.map((m) => BLUEPRINT_ROOMS[m]?.name || m).join(', ')}.`
  });

  if (project.id === 'bp_watchpost') {
    const g = findIdx('gate');
    const t = findIdx('telescope');
    const h = findIdx('hub');
    const s = findIdx('storage');

    const gOk = g >= 0 && Math.floor(g / cols) === rows - 1;
    checks.push({ ok: gOk, label: 'Gerbang Utama berada di baris bawah (baris 3).' });

    const tOk = t >= 0 && Math.floor(t / cols) === 0;
    checks.push({ ok: tOk, label: 'Ruang Teleskop menghadap langit di baris teratas (baris 1).' });

    const hOk = h === 4; // row 1 (0-idx), col 1 in 3x3
    checks.push({ ok: hOk, label: 'Koridor Pusat tepat berada di pusat grid (baris 2, kolom 2).' });

    const sOk = s >= 0 && h >= 0 && manhattanDist(s, h, cols) === 1;
    checks.push({ ok: sOk, label: 'Gudang Logistik bersebelahan langsung dengan Koridor Pusat.' });
  } else if (project.id === 'bp_ash_lab_wing') {
    const g = findIdx('gate');
    const st = findIdx('studio');
    const gen = findIdx('generator');
    const tw = findIdx('tower');
    const gar = findIdx('garden');

    const gOk = g >= 0 && Math.floor(g / cols) === rows - 1;
    checks.push({ ok: gOk, label: 'Gerbang Utama berada di baris bawah (baris 3).' });

    const sepOk = st >= 0 && gen >= 0 && manhattanDist(st, gen, cols) > 1;
    checks.push({ ok: sepOk, label: 'Studio Gambar tidak bersebelahan dengan Generator Bara (aman dari getaran).' });

    const twOk = tw >= 0 && gen >= 0 && manhattanDist(tw, gen, cols) === 1;
    checks.push({ ok: twOk, label: 'Menara Penguat bersebelahan langsung dengan Generator Bara.' });

    const garOk = gar >= 0 && isEdgeCell(gar, cols, rows);
    checks.push({ ok: garOk, label: 'Taman Kristal berada di tepi luar denah untuk sirkulasi cahaya & udara.' });
  } else if (project.id === 'bp_snow_fortress') {
    const g = findIdx('gate');
    const h = findIdx('hub');
    const t = findIdx('telescope');
    const tw = findIdx('tower');
    const st = findIdx('storage');
    const gen = findIdx('generator');

    const gOk = g >= 0 && Math.floor(g / cols) === rows - 1;
    checks.push({ ok: gOk, label: 'Gerbang Utama berada di baris bawah benteng (baris 4).' });

    let hubNeighbors = 0;
    if (h >= 0) {
      gridCells.forEach((cell, idx) => {
        if (cell && idx !== h && manhattanDist(idx, h, cols) === 1) hubNeighbors++;
      });
    }
    checks.push({ ok: hubNeighbors >= 2, label: `Koridor Pusat terhubung ke minimal 2 ruangan (terhubung: ${hubNeighbors}).` });

    const highOk = t >= 0 && tw >= 0 && Math.floor(t / cols) <= 1 && Math.floor(tw / cols) <= 1;
    checks.push({ ok: highOk, label: 'Ruang Teleskop & Menara Penguat ditempatkan di zona atas (baris 1–2).' });

    const safeOk = st >= 0 && gen >= 0 && manhattanDist(st, gen, cols) > 1;
    checks.push({ ok: safeOk, label: 'Gudang Logistik dan Generator Bara terpisah aman (tidak bersebelahan).' });
  }

  const passedCount = checks.filter((c) => c.ok).length;
  const score = Math.round((passedCount / checks.length) * 100);
  const passed = passedCount === checks.length;
  const failedItems = checks.filter((c) => !c.ok).map((c) => c.label);

  return {
    passed,
    score,
    checks,
    feedback: passed
      ? 'Rancangan blueprint memenuhi seluruh standar arsitektur & keselamatan The Dragon\'s Den!'
      : `Perlu penyesuaian pada: ${failedItems[0]}`
  };
}

// -----------------------------------------------------------------------------
// 3B. WORKSTATION B — BRIDGE CONSTRUCTION CHALLENGES
// -----------------------------------------------------------------------------
export const BRIDGE_COMPONENTS = {
  wood_deck: {
    id: 'wood_deck',
    name: 'Dek Kayu Ringan',
    icon: '🪵',
    capacity: 38,
    cost: 150,
    windResist: 45,
    desc: 'Ringan dan ekonomis, cocok untuk bentang pendek dan beban ringan.'
  },
  stone_arch: {
    id: 'stone_arch',
    name: 'Lengkung Batu Gotik',
    icon: '🪨',
    capacity: 78,
    cost: 320,
    windResist: 75,
    desc: 'Kuat menahan beban tekan tinggi pada bentang menengah.'
  },
  steel_truss: {
    id: 'steel_truss',
    name: 'Rangka Baja Segitiga',
    icon: '⛓️',
    capacity: 98,
    cost: 420,
    windResist: 95,
    desc: 'Tahan gaya tarik dan terpaan angin kencang pegunungan ASH.'
  },
  concrete_pier: {
    id: 'concrete_pier',
    name: 'Pilar Beton Bertulang',
    icon: '🧱',
    capacity: 115,
    cost: 460,
    windResist: 90,
    desc: 'Penopang vertikal super kokoh untuk membagi beban di bentang tengah.'
  }
};

export const BRIDGE_CHALLENGES = [
  {
    id: 'br_castle_moat',
    title: 'Jembatan Parit Kastil',
    difficulty: 'Mudah',
    xp: 55,
    spans: 4,
    targetLoad: 180,
    budget: 1400,
    windLevel: 30,
    requireCenterSupport: false,
    requireWindTruss: false,
    brief: 'Hubungkan gerbang depan kastil melintasi parit sepanjang 4 segmen.',
    hint: 'Kombinasikan minimal 2 Lengkung Batu atau Rangka Baja agar daya dukung >= 180 Ton dan biaya <= 1400.'
  },
  {
    id: 'br_crystal_gorge',
    title: 'Jembatan Jurang Kristal',
    difficulty: 'Sedang',
    xp: 80,
    spans: 5,
    targetLoad: 340,
    budget: 2050,
    windLevel: 60,
    requireCenterSupport: true,
    requireWindTruss: false,
    brief: 'Bentang 5 segmen di atas jurang berbatu dengan arus udara sedang.',
    hint: 'Pasang Pilar Beton Bertulang atau Lengkung Batu di segmen tengah (segmen 3) agar tidak melengkung berlebih.'
  },
  {
    id: 'br_floating_island',
    title: 'Jembatan Pulau Melayang ASH',
    difficulty: 'Sulit',
    xp: 110,
    spans: 6,
    targetLoad: 480,
    budget: 2700,
    windLevel: 85,
    requireCenterSupport: true,
    requireWindTruss: true,
    brief: 'Bentang terpanjang 6 segmen antar pulau melayang dengan angin kosmik tinggi.',
    hint: 'Gunakan Pilar Beton/Batu di zona tengah (segmen 3/4) DAN minimal 2 Rangka Baja Segitiga untuk menahan angin ekstrem.'
  }
];

export function simulateBridgeLoad(challengeId, slots = []) {
  const challenge = BRIDGE_CHALLENGES.find((c) => c.id === challengeId);
  if (!challenge) return { passed: false, score: 0, safetyFactor: 0, issues: ['Tantangan tidak ditemukan.'], segmentStates: [] };

  const filledCount = slots.filter(Boolean).length;
  let totalCapacity = 0;
  let totalCost = 0;
  let windSum = 0;
  let trussCount = 0;
  const issues = [];
  const segmentStates = [];

  for (let i = 0; i < challenge.spans; i++) {
    const compId = slots[i];
    const comp = compId ? BRIDGE_COMPONENTS[compId] : null;
    if (!comp) {
      segmentStates.push({ index: i, status: 'fail', reason: 'Kosong (belum terpasang)' });
    } else {
      totalCapacity += comp.capacity;
      totalCost += comp.cost;
      windSum += comp.windResist;
      if (comp.id === 'steel_truss') trussCount++;
      segmentStates.push({ index: i, status: 'ok', comp });
    }
  }

  if (filledCount < challenge.spans) {
    issues.push(`Semua ${challenge.spans} segmen bentang jembatan harus terisi penuh (${filledCount}/${challenge.spans}).`);
  }

  if (totalCost > challenge.budget) {
    issues.push(`Total biaya material (${totalCost}) melebihi batas anggaran (${challenge.budget}). Ganti beberapa segmen ke material lebih hemat.`);
  }

  // Center support rule
  const centerIdx = Math.floor(challenge.spans / 2);
  const centerCandidates = challenge.spans % 2 === 0 ? [centerIdx - 1, centerIdx] : [centerIdx];
  if (challenge.requireCenterSupport) {
    const hasCenter = centerCandidates.some((idx) => slots[idx] === 'concrete_pier' || slots[idx] === 'stone_arch');
    if (!hasCenter) {
      const segNums = centerCandidates.map((i) => i + 1).join(' atau ');
      issues.push(`Bentang tengah (Segmen ${segNums}) memerlukan Pilar Beton atau Lengkung Batu agar tidak patah saat diberi beban.`);
      centerCandidates.forEach((idx) => {
        if (segmentStates[idx]) segmentStates[idx].status = 'warn';
      });
    }
  }

  // Wind resistance rule
  const avgWindResist = filledCount > 0 ? Math.round(windSum / challenge.spans) : 0;
  if (challenge.requireWindTruss && (trussCount < 2 || avgWindResist < 70)) {
    issues.push('Angin kosmik ekstrem menuntut minimal 2 Rangka Baja Segitiga agar jembatan tidak berosilasi.');
  }

  // Symmetry bonus check (minor factor) and safety factor
  const safetyFactor = challenge.targetLoad > 0 ? Number((totalCapacity / challenge.targetLoad).toFixed(2)) : 0;
  if (safetyFactor < 1.0) {
    issues.push(`Daya dukung total (${totalCapacity} Ton) masih di bawah beban target (${challenge.targetLoad} Ton).`);
  }

  const passed = issues.length === 0 && safetyFactor >= 1.0 && filledCount === challenge.spans;
  const rawScore = passed
    ? Math.min(100, Math.round(75 + Math.min(25, (safetyFactor - 1) * 40)))
    : Math.max(10, Math.min(68, Math.round((filledCount / challenge.spans) * 45 + Math.min(23, safetyFactor * 20))));

  return {
    passed,
    score: rawScore,
    totalCapacity,
    totalCost,
    avgWindResist,
    safetyFactor,
    issues,
    segmentStates,
    feedback: passed
      ? `Jembatan kokoh! Faktor keamanan ${safetyFactor}x melampaui beban uji ${challenge.targetLoad} Ton dengan biaya ${totalCost}/${challenge.budget}.`
      : issues[0]
  };
}

// -----------------------------------------------------------------------------
// 3C. WORKSTATION C — STRUCTURAL ENGINEERING EXPERIMENTS
// -----------------------------------------------------------------------------
export const STRUCTURE_SHAPES = [
  { id: 'tapered_tower', name: 'Piramida Mengerucut (Tapered)', icon: '🗼', windMod: 25, loadMod: 15, spanMod: 5, desc: 'Pusat gravitasi rendah di dasar, sangat stabil menahan angin kencang.' },
  { id: 'geodesic_dome', name: 'Kubah Geodesik (Dome Arch)', icon: '🛸', windMod: 20, loadMod: 20, spanMod: 30, desc: 'Menyalurkan gaya atap merata ke sekeliling cincin penopang.' },
  { id: 'diagrid_frame', name: 'Rangka Diagrid (X-Bracing)', icon: '🔶', windMod: 28, loadMod: 22, spanMod: 18, desc: 'Pola segitiga menyilang mematahkan gaya geser lateral & gempa.' },
  { id: 'box_frame', name: 'Kotak Vertikal Konvensional', icon: '🏢', windMod: 8, loadMod: 16, spanMod: 12, desc: 'Ruang lega, namun menampung tekanan angin lebih besar pada ketinggian.' }
];

export const STRUCTURE_FOUNDATIONS = [
  { id: 'deep_pile', name: 'Tiang Pancang Dalam (Deep Pile)', icon: '🔩', baseSupport: 32, seismicMod: 25, desc: 'Menembus lapisan lunak hingga mencapai batuan dasar gunung ASH.' },
  { id: 'mat_slab', name: 'Pelat Beton Penuh (Raft Slab)', icon: '⬜', baseSupport: 26, seismicMod: 18, desc: 'Menyebarkan beban struktur merata di area tapak luas.' },
  { id: 'shallow_pad', name: 'Pondasi Tapak Dangkal', icon: '🧱', baseSupport: 14, seismicMod: 6, desc: 'Ekonomis untuk bangunan rendah, berisiko miring pada menara tinggi.' }
];

export const STRUCTURE_FRAMINGS = [
  { id: 'tri_braced', name: 'Rangka Bracing Segitiga', icon: '🔺', lateralMod: 30, gravityMod: 24, desc: 'Membentuk simpul segitiga kaku antarkolom.' },
  { id: 'rigid_moment', name: 'Rangka Momen Kaku (Rigid)', icon: '🟪', lateralMod: 22, gravityMod: 26, desc: 'Sambungan balok-kolom diperkuat pelat momen.' },
  { id: 'single_column', name: 'Kolom Tunggal Tanpa Pengaku', icon: '📍', lateralMod: 6, gravityMod: 14, desc: 'Minim pengaku lateral, rentan tekuk pada beban samping.' }
];

export const STRUCTURE_SCENARIOS = [
  {
    id: 'str_watchtower',
    title: 'Menara Pengawas Puncak ASH',
    difficulty: 'Mudah',
    xp: 55,
    windDemand: 68,
    loadDemand: 58,
    spanDemand: 40,
    desc: 'Menara tinggi ramping yang harus tahan terpaan angin pegunungan salju sepanjang tahun.'
  },
  {
    id: 'str_observatory_dome',
    title: 'Kubah Observatorium Naga',
    difficulty: 'Sedang',
    xp: 80,
    windDemand: 65,
    loadDemand: 72,
    spanDemand: 66,
    desc: 'Ruang atap lebar bebas kolom tengah untuk menampung teleskop raksasa & beban salju.'
  },
  {
    id: 'str_citadel_spire',
    title: 'Benteng Puncak Lembah Gempa',
    difficulty: 'Sulit',
    xp: 105,
    windDemand: 82,
    loadDemand: 80,
    spanDemand: 60,
    desc: 'Menghadapi kombinasi angin kosmik kencang, getaran vulkanik bawah tanah, dan beban puncak.'
  }
];

export function evaluateStructuralExperiment(scenarioId, shapeId, foundationId, framingId) {
  const sc = STRUCTURE_SCENARIOS.find((s) => s.id === scenarioId);
  const sh = STRUCTURE_SHAPES.find((s) => s.id === shapeId);
  const fd = STRUCTURE_FOUNDATIONS.find((s) => s.id === foundationId);
  const fr = STRUCTURE_FRAMINGS.find((s) => s.id === framingId);

  if (!sc || !sh || !fd || !fr) {
    return { status: 'TIDAK SESUAI', passed: false, score: 0, explanation: 'Lengkapi pilihan bentuk, fondasi, dan rangka terlebih dahulu.' };
  }

  // Deterministic structural calculations (base 25 + modifiers)
  const lateralScore = Math.min(100, 22 + sh.windMod + Math.round(fd.seismicMod * 0.9) + fr.lateralMod);
  const verticalScore = Math.min(100, 20 + sh.loadMod + fd.baseSupport + fr.gravityMod);
  const spanEfficiency = Math.min(100, 32 + sh.spanMod + Math.round(fr.gravityMod * 0.8) + Math.round(fd.baseSupport * 0.5));

  const lateralMargin = lateralScore - sc.windDemand;
  const verticalMargin = verticalScore - sc.loadDemand;
  const spanMargin = spanEfficiency - sc.spanDemand;

  const avgScore = Math.round((lateralScore + verticalScore + spanEfficiency) / 3);
  const minMargin = Math.min(lateralMargin, verticalMargin, spanMargin);

  let status = 'STABIL';
  if (minMargin < -12 || avgScore < 58) {
    status = 'TIDAK SESUAI';
  } else if (minMargin < 0 || avgScore < 75) {
    status = 'PERLU PERBAIKAN';
  }

  const reasons = [];
  if (lateralMargin < 0) reasons.push(`ketahanan gaya samping/angin masih kurang (${lateralScore} vs kebutuhan ${sc.windDemand})`);
  if (verticalMargin < 0) reasons.push(`daya dukung fondasi & beban vertikal belum mencukupi (${verticalScore} vs ${sc.loadDemand})`);
  if (spanMargin < 0) reasons.push(`distribusi bentang atap masih terpusat (${spanEfficiency} vs ${sc.spanDemand})`);

  const explanation = status === 'STABIL'
    ? `Kombinasi ${sh.name} + ${fd.name} + ${fr.name} mampu mengalirkan gaya lateral dan vertikal dengan baik ke lapisan batuan dasar.`
    : `Simulasi mendeteksi ${reasons.join('; ')}. Pertimbangkan mengganti fondasi atau memilih rangka dengan pengaku segitiga / bentuk aerodinamis.`;

  return {
    status,
    passed: status === 'STABIL',
    score: avgScore,
    metrics: { lateralScore, verticalScore, spanEfficiency },
    explanation
  };
}

// -----------------------------------------------------------------------------
// 3D. WORKSTATION D — MATERIAL TESTING
// -----------------------------------------------------------------------------
export const LAB_MATERIALS = {
  kayu: {
    id: 'kayu',
    name: 'Kayu (Timber Ash)',
    icon: '🪵',
    compressive: 55,
    tensile: 68,
    moistureResist: 42,
    fireResist: 30,
    weightClass: 'Ringan',
    summary: 'Ringan, lentur baik, cepat dirakit, cocok untuk interior/dek ringan, kurang tahan lembap ekstrem & api.'
  },
  batu: {
    id: 'batu',
    name: 'Batu (Obsidian Granite)',
    icon: '🪨',
    compressive: 92,
    tensile: 32,
    moistureResist: 90,
    fireResist: 98,
    weightClass: 'Sangat Berat',
    summary: 'Sangat tahan tekan, tahan cuaca lembap serta api naga, namun getas bila ditarik pada bentang lebar.'
  },
  logam: {
    id: 'logam',
    name: 'Logam (Dragon Steel)',
    icon: '⛓️',
    compressive: 85,
    tensile: 96,
    moistureResist: 72,
    fireResist: 84,
    weightClass: 'Sedang-Berat',
    summary: 'Unggul menahan gaya tarik & geser pada jembatan kabel atau rangka atap bentang panjang.'
  },
  beton: {
    id: 'beton',
    name: 'Beton (Ashcrete Bertulang)',
    icon: '🧱',
    compressive: 95,
    tensile: 65,
    moistureResist: 92,
    fireResist: 90,
    weightClass: 'Berat',
    summary: 'Kuat tekan tertinggi, kedap air untuk pondasi dermaga/jurang basah, fleksibel dicetak.'
  }
};

export const MATERIAL_CHALLENGES = [
  {
    id: 'mat_wet_pier',
    title: 'Uji Pondasi Jurang Lembap',
    difficulty: 'Mudah',
    xp: 50,
    brief: 'Pilih 1 material paling cocok untuk pilar pondasi terendam uap air es & menahan tekanan beban vertikal sangat tinggi.',
    slots: [
      { id: 'slot_pier', prompt: 'Pondasi Pilar Utama (Tahan Tekan + Tahan Lembap)', expected: 'beton' }
    ]
  },
  {
    id: 'mat_cable_truss',
    title: 'Uji Gelagar Tarik Angin Kencang',
    difficulty: 'Sedang',
    xp: 70,
    brief: 'Pilih material yang memiliki kuat tarik tertinggi untuk menahan tarikan kabel jembatan melayang.',
    slots: [
      { id: 'slot_truss', prompt: 'Gelagar & Kabel Tarik Utama', expected: 'logam' }
    ]
  },
  {
    id: 'mat_multi_dragon_den',
    title: 'Uji Kombinasi Kompleks Kastil',
    difficulty: 'Sulit',
    xp: 95,
    brief: 'Cocokkan masing-masing kebutuhan bagian bangunan kastil ASH dengan karakter Kayu, Batu, Logam, dan Beton.',
    slots: [
      { id: 'slot_hearth_wall', prompt: 'Dinding Perapian Tahan Api Naga & Tekan', expected: 'batu' },
      { id: 'slot_cabin_floor', prompt: 'Pelapis Dek Ruang Studi Hangat & Ringan', expected: 'kayu' },
      { id: 'slot_roof_truss', prompt: 'Rangka Tarik Atap Bentang Lebar', expected: 'logam' },
      { id: 'slot_deep_footing', prompt: 'Tapak Pondasi Bawah Tanah Lembap', expected: 'beton' }
    ]
  }
];

export function evaluateMaterialChallenge(challengeId, answers = {}) {
  const ch = MATERIAL_CHALLENGES.find((c) => c.id === challengeId);
  if (!ch) return { passed: false, score: 0, details: [], feedback: 'Tantangan tidak ditemukan.' };

  const details = ch.slots.map((slot) => {
    const chosen = answers[slot.id] || '';
    const isCorrect = chosen === slot.expected;
    const matChosen = LAB_MATERIALS[chosen];
    const matExp = LAB_MATERIALS[slot.expected];
    return {
      slotId: slot.id,
      prompt: slot.prompt,
      chosen,
      expected: slot.expected,
      isCorrect,
      explanation: isCorrect
        ? `Tepat! ${matChosen?.name} sesuai dengan kebutuhan ini.`
        : (matChosen
            ? `${matChosen.name} kurang optimal di sini. Perhatikan sifat ${matExp?.name}: ${matExp?.summary}`
            : 'Belum ada material yang dipilih.')
    };
  });

  const correctCount = details.filter((d) => d.isCorrect).length;
  const passed = correctCount === ch.slots.length;
  const score = Math.round((correctCount / ch.slots.length) * 100);

  return {
    passed,
    score,
    details,
    feedback: passed
      ? 'Sempurna! Semua material cocok dengan kebutuhan fisik dan lingkungan proyek!'
      : `${correctCount}/${ch.slots.length} tepat. Tinjau kembali hasil uji karakteristik tiap material.`
  };
}

// -----------------------------------------------------------------------------
// 4. PROGRESS, XP, ACHIEVEMENTS, DRAFTS & PROJECT ARCHIVE ENGINE
// -----------------------------------------------------------------------------
export const TOTAL_LAB_PROJECTS_COUNT =
  BLUEPRINT_PROJECTS.length + BRIDGE_CHALLENGES.length + STRUCTURE_SCENARIOS.length + MATERIAL_CHALLENGES.length;

export function getLabStateSnapshot() {
  return ensureDragonDenEngineeringSchema(loadDragonDenState('ruben'));
}

export async function hydrateLabStateSnapshot() {
  return await hydrateDragonDenState('ruben');
}

export function saveLabDraft(projectId, draftPayload) {
  if (!projectId) return null;
  const state = getLabStateSnapshot();
  state.engineeringLab.activeDrafts[projectId] = {
    ...(draftPayload || {}),
    updatedAt: Date.now()
  };
  saveDragonDenState('ruben', state);
  return state;
}

export function clearLabDraft(projectId) {
  if (!projectId) return null;
  const state = getLabStateSnapshot();
  delete state.engineeringLab.activeDrafts[projectId];
  saveDragonDenState('ruben', state);
  return state;
}

export function markWorkstationVisited(workstationId) {
  const state = getLabStateSnapshot();
  if (!state.engineeringLab.visitedWorkstations.includes(workstationId)) {
    state.engineeringLab.visitedWorkstations.push(workstationId);
    saveDragonDenState('ruben', state);
  }
  return state;
}

function recomputeTotalDragonDenXp(state) {
  const taskXp = (state.tasks || []).reduce((acc, t) => acc + (t.done ? (t.xp || 0) : 0), 0);
  const labXp = Number(state.engineeringLab?.totalXp || 0);
  state.stats.engineeringXp = labXp;
  state.stats.totalXp = taskXp + labXp;
}

/**
 * Records project completion into Dragon's Den state & Project Archive.
 * Strictly prevents granting XP multiple times when reopening/replaying the same completed project.
 */
export function recordCompletedLabProject({
  projectId,
  title,
  type, // 'Architecture Blueprint' | 'Bridge Construction' | 'Structural Engineering' | 'Material Testing'
  difficulty,
  score,
  xpReward = 50,
  summary = '',
  snapshot = {}
} = {}) {
  const state = getLabStateSnapshot();
  const lab = state.engineeringLab;
  const existing = lab.completedProjects[projectId];
  const alreadyAwarded = Boolean(existing && existing.xpAwarded > 0);

  let gainedXp = 0;
  const unlockedNow = [];

  if (!alreadyAwarded) {
    gainedXp = Number(xpReward) || 0;
    lab.totalXp = Number(lab.totalXp || 0) + gainedXp;
  }

  // Keep highest score if replayed, keep original completion date or update latest run note
  const bestScore = existing ? Math.max(Number(existing.score || 0), Number(score || 0)) : Number(score || 0);

  const achievementRules = [
    { id: 'ach_first_blueprint', cond: () => type === 'Architecture Blueprint' },
    { id: 'ach_bridge_builder', cond: () => type === 'Bridge Construction' },
    { id: 'ach_structural_sage', cond: () => type === 'Structural Engineering' },
    { id: 'ach_material_master', cond: () => type === 'Material Testing' }
  ];

  // Store record first so total count includes this project
  lab.completedProjects[projectId] = {
    id: projectId,
    title,
    type,
    difficulty,
    score: bestScore,
    latestScore: Number(score || 0),
    status: 'Selesai',
    completedAt: existing?.completedAt || Date.now(),
    lastPlayedAt: Date.now(),
    summary,
    snapshot,
    xpAwarded: existing?.xpAwarded || gainedXp,
    achievementsEarned: [...(existing?.achievementsEarned || [])]
  };

  achievementRules.forEach((rule) => {
    if (rule.cond() && !lab.achievements.includes(rule.id)) {
      lab.achievements.push(rule.id);
      const achMeta = ASH_LAB_ACHIEVEMENTS.find((a) => a.id === rule.id);
      if (achMeta) {
        gainedXp += achMeta.bonusXp;
        lab.totalXp += achMeta.bonusXp;
        unlockedNow.push(achMeta);
        if (!lab.completedProjects[projectId].achievementsEarned.includes(rule.id)) {
          lab.completedProjects[projectId].achievementsEarned.push(rule.id);
        }
      }
    }
  });

  const completedTotal = Object.keys(lab.completedProjects).length;
  if (completedTotal >= 6 && !lab.achievements.includes('ach_dragon_chief_engineer')) {
    lab.achievements.push('ach_dragon_chief_engineer');
    const achMeta = ASH_LAB_ACHIEVEMENTS.find((a) => a.id === 'ach_dragon_chief_engineer');
    if (achMeta) {
      gainedXp += achMeta.bonusXp;
      lab.totalXp += achMeta.bonusXp;
      unlockedNow.push(achMeta);
      lab.completedProjects[projectId].achievementsEarned.push(achMeta.id);
    }
  }

  recomputeTotalDragonDenXp(state);
  saveDragonDenState('ruben', state);

  return {
    state,
    gainedXp,
    alreadyAwarded,
    unlockedNow,
    record: lab.completedProjects[projectId]
  };
}
