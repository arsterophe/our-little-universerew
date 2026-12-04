/**
 * CIVIL ENGINEERING LAB — RUBEN (ASH / THE DRAGON'S DEN)
 * 2D Exploration Loop (Movement, Obstacle Collision, Workstations) +
 * Interactive Mini-Games:
 *   A. Architecture Blueprint
 *   B. Bridge Construction
 *   C. Structural Engineering
 *   D. Material Testing
 *   E. Project Archive & Achievements
 * =============================================================================
 */

import {
  ASH_LAB_ROOM_CONFIG,
  ASH_LAB_ACHIEVEMENTS,
  BLUEPRINT_ROOMS,
  BLUEPRINT_PROJECTS,
  evaluateBlueprintDesign,
  BRIDGE_COMPONENTS,
  BRIDGE_CHALLENGES,
  simulateBridgeLoad,
  STRUCTURE_SHAPES,
  STRUCTURE_FOUNDATIONS,
  STRUCTURE_FRAMINGS,
  STRUCTURE_SCENARIOS,
  evaluateStructuralExperiment,
  LAB_MATERIALS,
  MATERIAL_CHALLENGES,
  evaluateMaterialChallenge,
  TOTAL_LAB_PROJECTS_COUNT,
  getLabStateSnapshot,
  hydrateLabStateSnapshot,
  saveLabDraft,
  clearLabDraft,
  markWorkstationVisited,
  recordCompletedLabProject
} from './ash_engineering_state.js';
import { playCastleChimeZen, playDragonPianoNote } from './dragon_den_state.js';

export function initAshEngineeringLabView({ onShowToast, onTriggerSparkle, onNavigateBack } = {}) {
  const labView = document.getElementById('view-ash-engineering-lab');
  const stageEl = document.getElementById('ash-lab-stage');
  const hotspotsContainer = document.getElementById('ash-lab-hotspots');
  const playerAvatar = document.getElementById('ash-lab-player');
  const promptEl = document.getElementById('ash-lab-prompt');
  const promptTextEl = document.getElementById('ash-lab-prompt-text');

  const btnBack = document.getElementById('btn-ash-lab-back');
  const xpBadge = document.getElementById('ash-lab-xp-badge');
  const projectsBadge = document.getElementById('ash-lab-projects-badge');

  const modalBackdrop = document.getElementById('ash-lab-modal-backdrop');
  const modalTitle = document.getElementById('ash-lab-modal-title');
  const modalBody = document.getElementById('ash-lab-modal-body');
  const btnModalClose = document.getElementById('btn-ash-lab-modal-close');

  const dpadUp = document.getElementById('ash-lab-dpad-up');
  const dpadDown = document.getElementById('ash-lab-dpad-down');
  const dpadLeft = document.getElementById('ash-lab-dpad-left');
  const dpadRight = document.getElementById('ash-lab-dpad-right');
  const touchActionBtn = document.getElementById('ash-lab-touch-action');

  // Movement state (matches dragon_den_view.js)
  let playerX = ASH_LAB_ROOM_CONFIG.spawnX;
  let playerY = ASH_LAB_ROOM_CONFIG.spawnY;
  let facingLeft = false;
  let isMoving = false;
  let activeNearbyWs = null;
  let animFrameId = null;
  const pressedKeys = new Set();
  const touchState = { up: false, down: false, left: false, right: false };

  function toast(msg) {
    if (typeof onShowToast === 'function') onShowToast(msg);
  }

  function sparkleCenter() {
    if (typeof onTriggerSparkle === 'function') {
      onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 2);
    }
  }

  function escapeHtml(str) {
    if (!str) return '';
    const d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
  }

  function updateHudCounters() {
    const state = getLabStateSnapshot();
    const lab = state.engineeringLab;
    const completedCount = Object.keys(lab.completedProjects || {}).length;
    if (xpBadge) xpBadge.textContent = `⚡ ${lab.totalXp || 0} XP`;
    if (projectsBadge) projectsBadge.textContent = `📁 ${completedCount}/${TOTAL_LAB_PROJECTS_COUNT} Proyek`;
    renderHotspots();
  }

  // ---------------------------------------------------------------------------
  // 1. 2D STAGE, MOVEMENT & COLLISION
  // ---------------------------------------------------------------------------
  function isCollidingWithObstacle(x, y) {
    const padX = 2.2;
    const padY = 2.5;
    for (const obs of ASH_LAB_ROOM_CONFIG.obstacles) {
      if (
        x + padX >= obs.minX &&
        x - padX <= obs.maxX &&
        y + padY >= obs.minY &&
        y - padY <= obs.maxY
      ) {
        return true;
      }
    }
    return false;
  }

  function updatePlayerDOM() {
    if (!playerAvatar) return;
    playerAvatar.style.left = `${playerX}%`;
    playerAvatar.style.top = `${playerY}%`;
    playerAvatar.classList.toggle('facing-left', facingLeft);
    playerAvatar.classList.toggle('is-walking', isMoving);
  }

  function checkProximity() {
    let nearest = null;
    let minDist = 11.5;
    for (const ws of ASH_LAB_ROOM_CONFIG.workstations) {
      const dx = playerX - ws.x;
      const dy = playerY - ws.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < minDist) {
        minDist = d;
        nearest = ws;
      }
    }

    if (nearest) {
      activeNearbyWs = nearest;
      if (promptTextEl) promptTextEl.textContent = nearest.prompt;
      promptEl?.classList.add('active');
    } else {
      activeNearbyWs = null;
      promptEl?.classList.remove('active');
    }
  }

  function gameLoop() {
    if (labView && labView.classList.contains('active') && !modalBackdrop?.classList.contains('active')) {
      let dx = 0;
      let dy = 0;
      const speed = 0.58;

      if (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp') || touchState.up) dy -= speed;
      if (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown') || touchState.down) dy += speed;
      if (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft') || touchState.left) {
        dx -= speed;
        facingLeft = true;
      }
      if (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight') || touchState.right) {
        dx += speed;
        facingLeft = false;
      }

      if (dx !== 0 || dy !== 0) {
        isMoving = true;
        const b = ASH_LAB_ROOM_CONFIG.bounds;
        const nextX = Math.min(Math.max(playerX + dx, b.minX), b.maxX);
        const nextY = Math.min(Math.max(playerY + dy, b.minY), b.maxY);

        if (!isCollidingWithObstacle(nextX, nextY)) {
          playerX = nextX;
          playerY = nextY;
          updatePlayerDOM();
          checkProximity();
        } else if (!isCollidingWithObstacle(nextX, playerY)) {
          playerX = nextX;
          updatePlayerDOM();
          checkProximity();
        } else if (!isCollidingWithObstacle(playerX, nextY)) {
          playerY = nextY;
          updatePlayerDOM();
          checkProximity();
        }
      } else {
        isMoving = false;
        updatePlayerDOM();
      }
    }
    animFrameId = requestAnimationFrame(gameLoop);
  }

  function renderHotspots() {
    if (!hotspotsContainer) return;
    const state = getLabStateSnapshot();
    const completed = state.engineeringLab.completedProjects || {};

    hotspotsContainer.innerHTML = '';
    ASH_LAB_ROOM_CONFIG.workstations.forEach((ws) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ash-lab-hotspot-item';
      btn.id = `btn-lab-ws-${ws.activity}`;
      btn.dataset.activity = ws.activity;
      btn.style.left = `${ws.x}%`;
      btn.style.top = `${ws.y}%`;

      let hasCompletion = false;
      if (ws.activity === 'blueprint') hasCompletion = BLUEPRINT_PROJECTS.some((p) => completed[p.id]);
      if (ws.activity === 'bridge') hasCompletion = BRIDGE_CHALLENGES.some((p) => completed[p.id]);
      if (ws.activity === 'structure') hasCompletion = STRUCTURE_SCENARIOS.some((p) => completed[p.id]);
      if (ws.activity === 'material') hasCompletion = MATERIAL_CHALLENGES.some((p) => completed[p.id]);
      if (hasCompletion) btn.classList.add('is-completed');

      btn.innerHTML = `
        <span class="ash-lab-beacon">${ws.icon}</span>
        <span class="ash-lab-beacon-label">${escapeHtml(ws.shortTitle)}</span>
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openWorkstation(ws.activity);
      });
      hotspotsContainer.appendChild(btn);
    });
  }

  // ---------------------------------------------------------------------------
  // 2. MODAL FRAMEWORK & FEEDBACK HELPER
  // ---------------------------------------------------------------------------
  function openModal(title, htmlContent) {
    if (!modalBackdrop || !modalTitle || !modalBody) return;
    modalTitle.innerHTML = title;
    modalBody.innerHTML = htmlContent;
    modalBackdrop.classList.add('active');
    modalBackdrop.setAttribute('aria-hidden', 'false');
  }

  function closeModal() {
    if (!modalBackdrop) return;
    modalBackdrop.classList.remove('active');
    modalBackdrop.setAttribute('aria-hidden', 'true');
  }

  function showCompletionBanner(containerEl, completionResult, extraSummary) {
    if (!containerEl) return;
    const { gainedXp, alreadyAwarded, unlockedNow } = completionResult;
    const achHtml = unlockedNow.length > 0
      ? `<div style="margin-top:6px; color:#fde68a; font-weight:700;">🏆 Pencapaian Terbuka: ${unlockedNow.map((a) => `${a.icon} ${a.title}`).join(', ')}</div>`
      : '';
    const xpText = alreadyAwarded
      ? 'Proyek sudah pernah diselesaikan sebelumnya — tersimpan di Project Archive (XP tidak digandakan).'
      : `⚡ Hadiah +${gainedXp} XP ditambahkan ke progres The Dragon's Den!`;

    containerEl.innerHTML = `
      <div class="ash-lab-card-box" style="border-color:#34d399; background:rgba(6,78,59,0.38);">
        <strong style="color:#6ee7b7;">✅ Proyek Berhasil Diselesaikan & Masuk Project Archive!</strong>
        <p style="margin:6px 0 0; font-size:0.8rem;">${escapeHtml(extraSummary)}</p>
        <div style="margin-top:6px; font-size:0.78rem; color:#bae6fd;">${xpText}</div>
        ${achHtml}
      </div>
    `;

    updateHudCounters();
    playDragonPianoNote(659.25);
    sparkleCenter();
    if (!alreadyAwarded && gainedXp > 0) {
      toast(`⚡ +${gainedXp} XP Civil Engineering Lab tercatat di Dragon's Den!`);
    } else {
      toast('✅ Hasil rancangan diperbarui di Project Archive!');
    }
  }

  function openWorkstation(activity, targetProjectId = null) {
    markWorkstationVisited(activity);
    playCastleChimeZen();

    switch (activity) {
      case 'blueprint':
        renderBlueprintActivity(targetProjectId || BLUEPRINT_PROJECTS[0].id);
        break;
      case 'bridge':
        renderBridgeActivity(targetProjectId || BRIDGE_CHALLENGES[0].id);
        break;
      case 'structure':
        renderStructureActivity(targetProjectId || STRUCTURE_SCENARIOS[0].id);
        break;
      case 'material':
        renderMaterialActivity(targetProjectId || MATERIAL_CHALLENGES[0].id);
        break;
      case 'archive':
        renderArchiveModal();
        break;
      case 'achievements':
        renderAchievementsModal();
        break;
      default:
        break;
    }
  }

  // ---------------------------------------------------------------------------
  // 3A. WORKSTATION A — ARCHITECTURE BLUEPRINT
  // ---------------------------------------------------------------------------
  function renderBlueprintActivity(initialProjectId) {
    let activeProjectId = initialProjectId || BLUEPRINT_PROJECTS[0].id;
    let selectedRoomBrush = null;
    let started = false;
    let showHint = false;
    let gridCells = [];

    function loadProjectIntoEditor(projId) {
      activeProjectId = projId;
      const proj = BLUEPRINT_PROJECTS.find((p) => p.id === projId) || BLUEPRINT_PROJECTS[0];
      const state = getLabStateSnapshot();
      const draft = state.engineeringLab.activeDrafts[proj.id];
      const archived = state.engineeringLab.completedProjects[proj.id];
      if (draft && Array.isArray(draft.gridCells) && draft.gridCells.length === proj.cols * proj.rows) {
        gridCells = [...draft.gridCells];
        started = Boolean(draft.started);
      } else if (archived?.snapshot?.gridCells) {
        gridCells = [...archived.snapshot.gridCells];
        started = true;
      } else {
        gridCells = new Array(proj.cols * proj.rows).fill(null);
        started = false;
      }
      selectedRoomBrush = proj.requiredRooms[0];
    }

    loadProjectIntoEditor(activeProjectId);

    function draw() {
      const proj = BLUEPRINT_PROJECTS.find((p) => p.id === activeProjectId) || BLUEPRINT_PROJECTS[0];
      const labState = getLabStateSnapshot().engineeringLab;

      const projTabs = BLUEPRINT_PROJECTS.map((p) => {
        const done = Boolean(labState.completedProjects[p.id]);
        return `<button type="button" class="ash-lab-btn ${p.id === activeProjectId ? 'active' : ''}" data-bp-proj="${p.id}">
          ${done ? '✅' : '📐'} ${escapeHtml(p.title)} (${p.difficulty})
        </button>`;
      }).join('');

      const paletteHtml = proj.requiredRooms.map((rKey) => {
        const rm = BLUEPRINT_ROOMS[rKey];
        const placed = gridCells.includes(rKey);
        return `<button type="button" class="ash-lab-btn ${selectedRoomBrush === rKey ? 'active' : ''}" data-bp-brush="${rKey}">
          <span>${rm.icon}</span>
          <span>${escapeHtml(rm.name)}</span>
          ${placed ? '<span style="color:#34d399;">✓</span>' : ''}
        </button>`;
      }).join('');

      const cellsHtml = gridCells.map((cellRoomKey, idx) => {
        const rm = cellRoomKey ? BLUEPRINT_ROOMS[cellRoomKey] : null;
        const rowNum = Math.floor(idx / proj.cols) + 1;
        const colNum = (idx % proj.cols) + 1;
        return `<button type="button" class="ash-bp-cell ${rm ? 'filled' : ''}" data-bp-cell="${idx}" ${!started ? 'disabled' : ''}>
          ${rm
            ? `<span style="font-size:1.3rem;">${rm.icon}</span><span>${escapeHtml(rm.name)}</span>`
            : `<span>B${rowNum}·K${colNum}</span><span style="font-size:0.62rem;">Kosong</span>`}
        </button>`;
      }).join('');

      openModal('📐 Architecture Blueprint — Desain Rancangan Bangunan', `
        <div class="ash-lab-tabs-row">${projTabs}</div>
        <div class="ash-lab-card-box">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
            <strong>${escapeHtml(proj.title)} · Tingkat: ${proj.difficulty}</strong>
            <span style="color:#fde68a; font-weight:700;">Hadiah: +${proj.xp} XP</span>
          </div>
          <p style="margin:6px 0 0; color:#cbd5e1;">${escapeHtml(proj.brief)}</p>
          ${showHint ? `<ul style="margin:8px 0 0; padding-left:18px; color:#bae6fd; font-size:0.78rem;">
            ${proj.rulesDesc.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
          </ul>` : ''}
        </div>

        ${!started ? `
          <div class="ash-lab-card-box" style="text-align:center;">
            <p style="margin:0 0 10px;">Klik <strong>Mulai Proyek</strong> untuk mengaktifkan meja cetak biru dan menyusun ruangan.</p>
            <button type="button" class="ash-lab-btn primary" id="btn-bp-start">▶ Mulai Proyek Blueprint</button>
          </div>
        ` : `
          <div>
            <div style="font-size:0.76rem; color:#d8b4fe; margin-bottom:6px; font-weight:700;">1. Pilih Ruangan lalu Klik Kotak Denah (Klik kotak terisi yang sama untuk mengosongkan):</div>
            <div class="ash-lab-tabs-row">${paletteHtml}</div>
          </div>
          <div class="ash-bp-grid" style="grid-template-columns:repeat(${proj.cols}, 1fr);">${cellsHtml}</div>
        `}

        <div id="ash-bp-feedback"></div>

        <div class="ash-lab-controls-footer">
          <div class="ash-lab-tabs-row">
            <button type="button" class="ash-lab-btn" id="btn-bp-hint">💡 ${showHint ? 'Tutup Petunjuk' : 'Petunjuk'}</button>
            <button type="button" class="ash-lab-btn" id="btn-bp-reset">↺ Reset</button>
            <button type="button" class="ash-lab-btn" id="btn-bp-close">← Kembali ke Lab</button>
          </div>
          ${started ? `<button type="button" class="ash-lab-btn ember" id="btn-bp-submit">✓ Periksa & Selesaikan</button>` : ''}
        </div>
      `);

      modalBody.querySelectorAll('[data-bp-proj]').forEach((btn) => {
        btn.addEventListener('click', () => {
          loadProjectIntoEditor(btn.dataset.bpProj);
          draw();
        });
      });

      modalBody.querySelectorAll('[data-bp-brush]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedRoomBrush = btn.dataset.bpBrush;
          draw();
        });
      });

      modalBody.querySelectorAll('[data-bp-cell]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.bpCell);
          if (!selectedRoomBrush) return;
          if (gridCells[idx] === selectedRoomBrush) {
            gridCells[idx] = null;
          } else {
            // Ensure unique placement of each required room
            gridCells = gridCells.map((c) => (c === selectedRoomBrush ? null : c));
            gridCells[idx] = selectedRoomBrush;
          }
          saveLabDraft(activeProjectId, { type: 'Architecture Blueprint', started: true, gridCells });
          draw();
        });
      });

      document.getElementById('btn-bp-start')?.addEventListener('click', () => {
        started = true;
        saveLabDraft(activeProjectId, { type: 'Architecture Blueprint', started: true, gridCells });
        draw();
      });

      document.getElementById('btn-bp-hint')?.addEventListener('click', () => {
        showHint = !showHint;
        draw();
      });

      document.getElementById('btn-bp-reset')?.addEventListener('click', () => {
        gridCells = new Array(proj.cols * proj.rows).fill(null);
        started = true;
        saveLabDraft(activeProjectId, { type: 'Architecture Blueprint', started: true, gridCells });
        draw();
        toast('↺ Denah blueprint direset.');
      });

      document.getElementById('btn-bp-close')?.addEventListener('click', closeModal);

      document.getElementById('btn-bp-submit')?.addEventListener('click', () => {
        const res = evaluateBlueprintDesign(activeProjectId, gridCells);
        const fbEl = document.getElementById('ash-bp-feedback');
        if (!res.passed) {
          fbEl.innerHTML = `
            <div class="ash-lab-card-box" style="border-color:#f87171; background:rgba(127,29,29,0.35);">
              <strong style="color:#fecaca;">⚠️ Rancangan Belum Memenuhi Syarat (Skor: ${res.score}/100)</strong>
              <ul style="margin:6px 0 0; padding-left:18px; font-size:0.78rem;">
                ${res.checks.map((c) => `<li style="color:${c.ok ? '#86efac' : '#fca5a5'};">${c.ok ? '✓' : '✗'} ${escapeHtml(c.label)}</li>`).join('')}
              </ul>
            </div>
          `;
          toast('⚠️ Rancangan belum lulus pemeriksaan. Perbaiki posisi ruangan yang ditandai merah.');
          return;
        }

        clearLabDraft(activeProjectId);
        const completion = recordCompletedLabProject({
          projectId: proj.id,
          title: proj.title,
          type: 'Architecture Blueprint',
          difficulty: proj.difficulty,
          score: res.score,
          xpReward: proj.xp,
          summary: `${res.feedback} (${proj.cols}×${proj.rows}, Skor ${res.score}/100)`,
          snapshot: { cols: proj.cols, rows: proj.rows, gridCells: [...gridCells] }
        });
        showCompletionBanner(fbEl, completion, `${res.feedback} Skor Akhir: ${res.score}/100.`);
      });
    }

    draw();
  }

  // ---------------------------------------------------------------------------
  // 3B. WORKSTATION B — BRIDGE CONSTRUCTION
  // ---------------------------------------------------------------------------
  function renderBridgeActivity(initialChallengeId) {
    let activeChallengeId = initialChallengeId || BRIDGE_CHALLENGES[0].id;
    let selectedCompId = 'stone_arch';
    let started = false;
    let showHint = false;
    let slots = [];
    let lastSim = null;

    function loadChallenge(chId) {
      activeChallengeId = chId;
      const ch = BRIDGE_CHALLENGES.find((c) => c.id === chId) || BRIDGE_CHALLENGES[0];
      const state = getLabStateSnapshot();
      const draft = state.engineeringLab.activeDrafts[ch.id];
      const archived = state.engineeringLab.completedProjects[ch.id];
      if (draft && Array.isArray(draft.slots) && draft.slots.length === ch.spans) {
        slots = [...draft.slots];
        started = Boolean(draft.started);
      } else if (archived?.snapshot?.slots) {
        slots = [...archived.snapshot.slots];
        started = true;
      } else {
        slots = new Array(ch.spans).fill(null);
        started = false;
      }
      lastSim = null;
    }

    loadChallenge(activeChallengeId);

    function draw() {
      const ch = BRIDGE_CHALLENGES.find((c) => c.id === activeChallengeId) || BRIDGE_CHALLENGES[0];
      const labState = getLabStateSnapshot().engineeringLab;

      const chTabs = BRIDGE_CHALLENGES.map((c) => {
        const done = Boolean(labState.completedProjects[c.id]);
        return `<button type="button" class="ash-lab-btn ${c.id === activeChallengeId ? 'active' : ''}" data-br-ch="${c.id}">
          ${done ? '✅' : '🌉'} ${escapeHtml(c.title)} (${c.difficulty})
        </button>`;
      }).join('');

      const totalCost = slots.reduce((sum, id) => sum + (id ? (BRIDGE_COMPONENTS[id]?.cost || 0) : 0), 0);
      const totalCap = slots.reduce((sum, id) => sum + (id ? (BRIDGE_COMPONENTS[id]?.capacity || 0) : 0), 0);

      const compHtml = Object.values(BRIDGE_COMPONENTS).map((comp) => `
        <button type="button" class="ash-lab-btn ${selectedCompId === comp.id ? 'active' : ''}" data-br-comp="${comp.id}" title="${escapeHtml(comp.desc)}">
          <span>${comp.icon}</span>
          <span>${escapeHtml(comp.name)} (${comp.capacity}t · 💰${comp.cost})</span>
        </button>
      `).join('');

      const slotsHtml = slots.map((compId, idx) => {
        const comp = compId ? BRIDGE_COMPONENTS[compId] : null;
        const simSeg = lastSim?.segmentStates?.[idx];
        const statusCls = simSeg ? `sim-${simSeg.status}` : '';
        return `<button type="button" class="ash-bridge-slot ${comp ? 'filled' : ''} ${statusCls}" data-br-slot="${idx}" ${!started ? 'disabled' : ''}>
          <span style="font-size:0.65rem; color:#94a3b8;">Segmen ${idx + 1}</span>
          ${comp
            ? `<span style="font-size:1.35rem;">${comp.icon}</span><strong>${escapeHtml(comp.name)}</strong><span>+${comp.capacity}t</span>`
            : `<span>+ Pasang</span>`}
        </button>`;
      }).join('');

      openModal('🌉 Bridge Construction — Simulasi & Konstruksi Jembatan', `
        <div class="ash-lab-tabs-row">${chTabs}</div>
        <div class="ash-lab-card-box">
          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
            <strong>${escapeHtml(ch.title)} (${ch.difficulty})</strong>
            <span style="color:#fde68a; font-weight:700;">Hadiah: +${ch.xp} XP</span>
          </div>
          <p style="margin:6px 0; color:#cbd5e1;">${escapeHtml(ch.brief)}</p>
          <div style="display:flex; flex-wrap:wrap; gap:12px; font-size:0.78rem; color:#bae6fd;">
            <span>🎯 Beban Uji: <strong>${ch.targetLoad} Ton</strong> (Saat ini: ${totalCap}t)</span>
            <span>💰 Anggaran: <strong>${totalCost} / ${ch.budget}</strong></span>
            <span>💨 Angin: <strong>${ch.windLevel}%</strong></span>
          </div>
          ${showHint ? `<p style="margin:8px 0 0; color:#fde68a; font-size:0.78rem;">💡 Petunjuk: ${escapeHtml(ch.hint)}</p>` : ''}
        </div>

        ${!started ? `
          <div class="ash-lab-card-box" style="text-align:center;">
            <p style="margin:0 0 10px;">Klik <strong>Mulai Konstruksi</strong> untuk memilih komponen jembatan dan memasangnya di bentang.</p>
            <button type="button" class="ash-lab-btn primary" id="btn-br-start">▶ Mulai Konstruksi Jembatan</button>
          </div>
        ` : `
          <div class="ash-lab-tabs-row">${compHtml}</div>
          <div class="ash-bridge-deck-visual" style="grid-template-columns:repeat(${ch.spans}, 1fr);">${slotsHtml}</div>
        `}

        <div id="ash-br-feedback"></div>

        <div class="ash-lab-controls-footer">
          <div class="ash-lab-tabs-row">
            <button type="button" class="ash-lab-btn" id="btn-br-hint">💡 ${showHint ? 'Tutup Petunjuk' : 'Petunjuk'}</button>
            <button type="button" class="ash-lab-btn" id="btn-br-reset">↺ Reset</button>
            <button type="button" class="ash-lab-btn" id="btn-br-close">← Kembali ke Lab</button>
          </div>
          ${started ? `<button type="button" class="ash-lab-btn ember" id="btn-br-simulate">🏗️ Uji Beban & Selesaikan</button>` : ''}
        </div>
      `);

      modalBody.querySelectorAll('[data-br-ch]').forEach((btn) => {
        btn.addEventListener('click', () => {
          loadChallenge(btn.dataset.brCh);
          draw();
        });
      });

      modalBody.querySelectorAll('[data-br-comp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedCompId = btn.dataset.brComp;
          draw();
        });
      });

      modalBody.querySelectorAll('[data-br-slot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.brSlot);
          slots[idx] = slots[idx] === selectedCompId ? null : selectedCompId;
          lastSim = null;
          saveLabDraft(activeChallengeId, { type: 'Bridge Construction', started: true, slots });
          draw();
        });
      });

      document.getElementById('btn-br-start')?.addEventListener('click', () => {
        started = true;
        saveLabDraft(activeChallengeId, { type: 'Bridge Construction', started: true, slots });
        draw();
      });

      document.getElementById('btn-br-hint')?.addEventListener('click', () => {
        showHint = !showHint;
        draw();
      });

      document.getElementById('btn-br-reset')?.addEventListener('click', () => {
        slots = new Array(ch.spans).fill(null);
        lastSim = null;
        started = true;
        saveLabDraft(activeChallengeId, { type: 'Bridge Construction', started: true, slots });
        draw();
        toast('↺ Segmen jembatan direset.');
      });

      document.getElementById('btn-br-close')?.addEventListener('click', closeModal);

      document.getElementById('btn-br-simulate')?.addEventListener('click', () => {
        const res = simulateBridgeLoad(activeChallengeId, slots);
        lastSim = res;
        draw();
        const fbEl = document.getElementById('ash-br-feedback');
        if (!res.passed) {
          fbEl.innerHTML = `
            <div class="ash-lab-card-box" style="border-color:#f87171; background:rgba(127,29,29,0.38);">
              <strong style="color:#fecaca;">⚠️ Simulasi Beban Gagal (Safety Factor: ${res.safetyFactor}x)</strong>
              <ul style="margin:6px 0 0; padding-left:18px; font-size:0.78rem; color:#fecaca;">
                ${res.issues.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}
              </ul>
            </div>
          `;
          toast('⚠️ Uji beban jembatan gagal. Periksa bagian yang diberi warna merah.');
          return;
        }

        clearLabDraft(activeChallengeId);
        const completion = recordCompletedLabProject({
          projectId: ch.id,
          title: ch.title,
          type: 'Bridge Construction',
          difficulty: ch.difficulty,
          score: res.score,
          xpReward: ch.xp,
          summary: `${res.feedback} (${slots.map((id) => BRIDGE_COMPONENTS[id]?.icon || '?').join(' ')})`,
          snapshot: { slots: [...slots], safetyFactor: res.safetyFactor, totalCost: res.totalCost }
        });
        showCompletionBanner(fbEl, completion, res.feedback);
      });
    }

    draw();
  }

  // ---------------------------------------------------------------------------
  // 3C. WORKSTATION C — STRUCTURAL ENGINEERING
  // ---------------------------------------------------------------------------
  function renderStructureActivity(initialScenarioId) {
    let activeScenarioId = initialScenarioId || STRUCTURE_SCENARIOS[0].id;
    let selectedShape = STRUCTURE_SHAPES[0].id;
    let selectedFoundation = STRUCTURE_FOUNDATIONS[0].id;
    let selectedFraming = STRUCTURE_FRAMINGS[0].id;
    let started = false;
    let showHint = false;
    let lastEval = null;

    function loadScenario(scId) {
      activeScenarioId = scId;
      const draft = getLabStateSnapshot().engineeringLab.activeDrafts[scId];
      const archived = getLabStateSnapshot().engineeringLab.completedProjects[scId];
      if (draft && draft.selectedShape) {
        selectedShape = draft.selectedShape;
        selectedFoundation = draft.selectedFoundation || STRUCTURE_FOUNDATIONS[0].id;
        selectedFraming = draft.selectedFraming || STRUCTURE_FRAMINGS[0].id;
        started = Boolean(draft.started);
      } else if (archived?.snapshot?.selectedShape) {
        selectedShape = archived.snapshot.selectedShape;
        selectedFoundation = archived.snapshot.selectedFoundation;
        selectedFraming = archived.snapshot.selectedFraming;
        started = true;
      } else {
        selectedShape = STRUCTURE_SHAPES[3].id; // default konvensional agar pemain aktif bereksperimen
        selectedFoundation = STRUCTURE_FOUNDATIONS[2].id;
        selectedFraming = STRUCTURE_FRAMINGS[2].id;
        started = false;
      }
      lastEval = null;
    }

    loadScenario(activeScenarioId);

    function draw() {
      const sc = STRUCTURE_SCENARIOS.find((s) => s.id === activeScenarioId) || STRUCTURE_SCENARIOS[0];
      const labState = getLabStateSnapshot().engineeringLab;

      const scTabs = STRUCTURE_SCENARIOS.map((s) => {
        const done = Boolean(labState.completedProjects[s.id]);
        return `<button type="button" class="ash-lab-btn ${s.id === activeScenarioId ? 'active' : ''}" data-str-sc="${s.id}">
          ${done ? '✅' : '🏛️'} ${escapeHtml(s.title)} (${s.difficulty})
        </button>`;
      }).join('');

      const simPreview = lastEval || evaluateStructuralExperiment(activeScenarioId, selectedShape, selectedFoundation, selectedFraming);
      const pillClass = simPreview.status === 'STABIL' ? 'stabil' : (simPreview.status === 'PERLU PERBAIKAN' ? 'perlu_perbaikan' : 'tidak_sesuai');

      openModal('🏛️ Structural Engineering — Eksperimen Kestabilan Struktur', `
        <div class="ash-lab-tabs-row">${scTabs}</div>
        <div class="ash-lab-card-box">
          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">
            <strong>${escapeHtml(sc.title)} (${sc.difficulty})</strong>
            <span style="color:#fde68a; font-weight:700;">Hadiah: +${sc.xp} XP</span>
          </div>
          <p style="margin:6px 0; color:#cbd5e1;">${escapeHtml(sc.desc)}</p>
          <div style="font-size:0.76rem; color:#bae6fd; display:flex; flex-wrap:wrap; gap:12px;">
            <span>💨 Beban Lateral/Angin Min: <strong>${sc.windDemand}</strong></span>
            <span>🧱 Daya Dukung Vertikal Min: <strong>${sc.loadDemand}</strong></span>
            <span>↔️ Efisiensi Bentang Min: <strong>${sc.spanDemand}</strong></span>
          </div>
          ${showHint ? `<p style="margin:8px 0 0; color:#fde68a; font-size:0.78rem;">💡 Petunjuk: Bentuk Piramida/Diagrid/Kubah + Tiang Pancang Dalam + Bracing Segitiga memaksimalkan ketahanan angin & gempa.</p>` : ''}
        </div>

        ${!started ? `
          <div class="ash-lab-card-box" style="text-align:center;">
            <button type="button" class="ash-lab-btn primary" id="btn-str-start">▶ Mulai Eksperimen Struktur</button>
          </div>
        ` : `
          <div class="ash-lab-card-box" style="display:flex; flex-direction:column; gap:10px;">
            <div>
              <div style="font-size:0.75rem; font-weight:700; color:#c4b5fd; margin-bottom:4px;">1. Bentuk Struktur Bangunan:</div>
              <div class="ash-lab-tabs-row">
                ${STRUCTURE_SHAPES.map((sh) => `<button type="button" class="ash-lab-btn ${selectedShape === sh.id ? 'active' : ''}" data-str-shape="${sh.id}">${sh.icon} ${escapeHtml(sh.name)}</button>`).join('')}
              </div>
            </div>
            <div>
              <div style="font-size:0.75rem; font-weight:700; color:#c4b5fd; margin-bottom:4px;">2. Konfigurasi Fondasi:</div>
              <div class="ash-lab-tabs-row">
                ${STRUCTURE_FOUNDATIONS.map((fd) => `<button type="button" class="ash-lab-btn ${selectedFoundation === fd.id ? 'active' : ''}" data-str-found="${fd.id}">${fd.icon} ${escapeHtml(fd.name)}</button>`).join('')}
              </div>
            </div>
            <div>
              <div style="font-size:0.75rem; font-weight:700; color:#c4b5fd; margin-bottom:4px;">3. Sistem Rangka Utama:</div>
              <div class="ash-lab-tabs-row">
                ${STRUCTURE_FRAMINGS.map((fr) => `<button type="button" class="ash-lab-btn ${selectedFraming === fr.id ? 'active' : ''}" data-str-frame="${fr.id}">${fr.icon} ${escapeHtml(fr.name)}</button>`).join('')}
              </div>
            </div>
          </div>

          <div class="ash-lab-card-box">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <strong>📊 Hasil Kalkulasi Simulasi:</strong>
              <span class="ash-status-pill ${pillClass}">${simPreview.status} (${simPreview.score}/100)</span>
            </div>
            <div class="ash-meter-row">
              <div class="ash-meter-head"><span>Stabilitas Lateral (Angin & Gempa)</span><span>${simPreview.metrics.lateralScore} / target ${sc.windDemand}</span></div>
              <div class="ash-meter-bar"><div class="ash-meter-fill" style="width:${simPreview.metrics.lateralScore}%;"></div></div>
            </div>
            <div class="ash-meter-row" style="margin-top:8px;">
              <div class="ash-meter-head"><span>Daya Dukung Vertikal & Fondasi</span><span>${simPreview.metrics.verticalScore} / target ${sc.loadDemand}</span></div>
              <div class="ash-meter-bar"><div class="ash-meter-fill" style="width:${simPreview.metrics.verticalScore}%;"></div></div>
            </div>
            <div class="ash-meter-row" style="margin-top:8px;">
              <div class="ash-meter-head"><span>Efisiensi Distribusi Bentang</span><span>${simPreview.metrics.spanEfficiency} / target ${sc.spanDemand}</span></div>
              <div class="ash-meter-bar"><div class="ash-meter-fill" style="width:${simPreview.metrics.spanEfficiency}%;"></div></div>
            </div>
            <p style="margin:10px 0 0; font-size:0.8rem; color:#e2e8f0;">${escapeHtml(simPreview.explanation)}</p>
          </div>
        `}

        <div id="ash-str-feedback"></div>

        <div class="ash-lab-controls-footer">
          <div class="ash-lab-tabs-row">
            <button type="button" class="ash-lab-btn" id="btn-str-hint">💡 ${showHint ? 'Tutup Petunjuk' : 'Petunjuk'}</button>
            <button type="button" class="ash-lab-btn" id="btn-str-reset">↺ Reset</button>
            <button type="button" class="ash-lab-btn" id="btn-str-close">← Kembali ke Lab</button>
          </div>
          ${started ? `<button type="button" class="ash-lab-btn ember" id="btn-str-submit">🔬 Uji & Selesaikan Struktur</button>` : ''}
        </div>
      `);

      modalBody.querySelectorAll('[data-str-sc]').forEach((b) => {
        b.addEventListener('click', () => { loadScenario(b.dataset.strSc); draw(); });
      });
      modalBody.querySelectorAll('[data-str-shape]').forEach((b) => {
        b.addEventListener('click', () => {
          selectedShape = b.dataset.strShape;
          saveLabDraft(activeScenarioId, { type: 'Structural Engineering', started: true, selectedShape, selectedFoundation, selectedFraming });
          draw();
        });
      });
      modalBody.querySelectorAll('[data-str-found]').forEach((b) => {
        b.addEventListener('click', () => {
          selectedFoundation = b.dataset.strFound;
          saveLabDraft(activeScenarioId, { type: 'Structural Engineering', started: true, selectedShape, selectedFoundation, selectedFraming });
          draw();
        });
      });
      modalBody.querySelectorAll('[data-str-frame]').forEach((b) => {
        b.addEventListener('click', () => {
          selectedFraming = b.dataset.strFrame;
          saveLabDraft(activeScenarioId, { type: 'Structural Engineering', started: true, selectedShape, selectedFoundation, selectedFraming });
          draw();
        });
      });

      document.getElementById('btn-str-start')?.addEventListener('click', () => {
        started = true;
        saveLabDraft(activeScenarioId, { type: 'Structural Engineering', started: true, selectedShape, selectedFoundation, selectedFraming });
        draw();
      });
      document.getElementById('btn-str-hint')?.addEventListener('click', () => { showHint = !showHint; draw(); });
      document.getElementById('btn-str-reset')?.addEventListener('click', () => {
        selectedShape = STRUCTURE_SHAPES[3].id;
        selectedFoundation = STRUCTURE_FOUNDATIONS[2].id;
        selectedFraming = STRUCTURE_FRAMINGS[2].id;
        started = true;
        lastEval = null;
        saveLabDraft(activeScenarioId, { type: 'Structural Engineering', started: true, selectedShape, selectedFoundation, selectedFraming });
        draw();
      });
      document.getElementById('btn-str-close')?.addEventListener('click', closeModal);

      document.getElementById('btn-str-submit')?.addEventListener('click', () => {
        const res = evaluateStructuralExperiment(activeScenarioId, selectedShape, selectedFoundation, selectedFraming);
        lastEval = res;
        const fbEl = document.getElementById('ash-str-feedback');
        if (!res.passed) {
          fbEl.innerHTML = `
            <div class="ash-lab-card-box" style="border-color:#fbbf24; background:rgba(120,53,15,0.35);">
              <strong style="color:#fde68a;">Status: ${res.status} — Belum Mencapai Standar STABIL</strong>
              <p style="margin:6px 0 0; font-size:0.8rem;">${escapeHtml(res.explanation)}</p>
            </div>
          `;
          toast(`⚠️ Status struktur: ${res.status}. Sesuaikan fondasi atau rangka.`);
          return;
        }

        clearLabDraft(activeScenarioId);
        const completion = recordCompletedLabProject({
          projectId: sc.id,
          title: sc.title,
          type: 'Structural Engineering',
          difficulty: sc.difficulty,
          score: res.score,
          xpReward: sc.xp,
          summary: res.explanation,
          snapshot: { selectedShape, selectedFoundation, selectedFraming, metrics: res.metrics }
        });
        showCompletionBanner(fbEl, completion, res.explanation);
      });
    }

    draw();
  }

  // ---------------------------------------------------------------------------
  // 3D. WORKSTATION D — MATERIAL TESTING
  // ---------------------------------------------------------------------------
  function renderMaterialActivity(initialChallengeId) {
    let activeChallengeId = initialChallengeId || MATERIAL_CHALLENGES[0].id;
    let inspectedMatId = 'kayu';
    let answers = {};
    let started = false;
    let showHint = false;
    let simulatedLabDone = false;

    function loadMatChallenge(chId) {
      activeChallengeId = chId;
      const state = getLabStateSnapshot();
      const draft = state.engineeringLab.activeDrafts[chId];
      const archived = state.engineeringLab.completedProjects[chId];
      if (draft && draft.answers) {
        answers = { ...draft.answers };
        started = Boolean(draft.started);
      } else if (archived?.snapshot?.answers) {
        answers = { ...archived.snapshot.answers };
        started = true;
      } else {
        answers = {};
        started = false;
      }
      simulatedLabDone = true;
    }

    loadMatChallenge(activeChallengeId);

    function draw() {
      const ch = MATERIAL_CHALLENGES.find((c) => c.id === activeChallengeId) || MATERIAL_CHALLENGES[0];
      const labState = getLabStateSnapshot().engineeringLab;
      const mat = LAB_MATERIALS[inspectedMatId] || LAB_MATERIALS.kayu;

      const chTabs = MATERIAL_CHALLENGES.map((c) => {
        const done = Boolean(labState.completedProjects[c.id]);
        return `<button type="button" class="ash-lab-btn ${c.id === activeChallengeId ? 'active' : ''}" data-mat-ch="${c.id}">
          ${done ? '✅' : '🧪'} ${escapeHtml(c.title)} (${c.difficulty})
        </button>`;
      }).join('');

      const matSampleBtns = Object.values(LAB_MATERIALS).map((m) => `
        <button type="button" class="ash-lab-btn ${inspectedMatId === m.id ? 'active' : ''}" data-mat-inspect="${m.id}">
          ${m.icon} ${escapeHtml(m.name)}
        </button>
      `).join('');

      const slotsHtml = ch.slots.map((slot) => `
        <div class="ash-lab-card-box" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <span style="font-weight:700;">${escapeHtml(slot.prompt)}</span>
          <select class="ash-field-input" data-mat-answer="${slot.id}" aria-label="${escapeHtml(slot.prompt)}">
            <option value="">-- Pilih Material --</option>
            ${Object.values(LAB_MATERIALS).map((m) => `<option value="${m.id}" ${answers[slot.id] === m.id ? 'selected' : ''}>${m.icon} ${escapeHtml(m.name)}</option>`).join('')}
          </select>
        </div>
      `).join('');

      openModal('🧪 Material Testing — Pengujian Karakteristik Material', `
        <div class="ash-lab-tabs-row">${chTabs}</div>
        <div class="ash-lab-card-box">
          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">
            <strong>${escapeHtml(ch.title)} (${ch.difficulty})</strong>
            <span style="color:#fde68a; font-weight:700;">Hadiah: +${ch.xp} XP</span>
          </div>
          <p style="margin:6px 0 0; color:#cbd5e1;">${escapeHtml(ch.brief)}</p>
          ${showHint ? `<p style="margin:8px 0 0; color:#fde68a; font-size:0.78rem;">💡 Petunjuk: Klik tiap sampel Kayu, Batu, Logam, & Beton pada meja uji di bawah untuk membandingkan Kuat Tekan, Kuat Tarik, dan Ketahanan Lembap/Api.</p>` : ''}
        </div>

        <div class="ash-lab-card-box">
          <div style="font-size:0.76rem; font-weight:700; color:#6ee7b7; margin-bottom:6px;">Meja Eksperimen Karakteristik 4 Material:</div>
          <div class="ash-lab-tabs-row">${matSampleBtns}</div>
          ${simulatedLabDone ? `
            <div style="margin-top:10px; display:flex; flex-direction:column; gap:7px;">
              <div class="ash-meter-row">
                <div class="ash-meter-head"><span>Kuat Tekan</span><span>${mat.compressive}/100</span></div>
                <div class="ash-meter-bar"><div class="ash-meter-fill" style="width:${mat.compressive}%;"></div></div>
              </div>
              <div class="ash-meter-row">
                <div class="ash-meter-head"><span>Kuat Tarik & Lentur</span><span>${mat.tensile}/100</span></div>
                <div class="ash-meter-bar"><div class="ash-meter-fill" style="width:${mat.tensile}%;"></div></div>
              </div>
              <div class="ash-meter-row">
                <div class="ash-meter-head"><span>Ketahanan Lembap & Cuaca</span><span>${mat.moistureResist}/100</span></div>
                <div class="ash-meter-bar"><div class="ash-meter-fill" style="width:${mat.moistureResist}%;"></div></div>
              </div>
              <div class="ash-meter-row">
                <div class="ash-meter-head"><span>Ketahanan Api Naga (${mat.weightClass})</span><span>${mat.fireResist}/100</span></div>
                <div class="ash-meter-bar"><div class="ash-meter-fill" style="width:${mat.fireResist}%;"></div></div>
              </div>
              <p style="margin:4px 0 0; font-size:0.78rem; color:#bae6fd;">${escapeHtml(mat.summary)}</p>
            </div>
          ` : ''}
        </div>

        ${!started ? `
          <div class="ash-lab-card-box" style="text-align:center;">
            <button type="button" class="ash-lab-btn primary" id="btn-mat-start">▶ Mulai Uji Pencocokan Material</button>
          </div>
        ` : `<div style="display:flex; flex-direction:column; gap:8px;">${slotsHtml}</div>`}

        <div id="ash-mat-feedback"></div>

        <div class="ash-lab-controls-footer">
          <div class="ash-lab-tabs-row">
            <button type="button" class="ash-lab-btn" id="btn-mat-hint">💡 ${showHint ? 'Tutup Petunjuk' : 'Petunjuk'}</button>
            <button type="button" class="ash-lab-btn" id="btn-mat-reset">↺ Reset</button>
            <button type="button" class="ash-lab-btn" id="btn-mat-close">← Kembali ke Lab</button>
          </div>
          ${started ? `<button type="button" class="ash-lab-btn ember" id="btn-mat-submit">✓ Verifikasi Pilihan Material</button>` : ''}
        </div>
      `);

      modalBody.querySelectorAll('[data-mat-ch]').forEach((b) => {
        b.addEventListener('click', () => { loadMatChallenge(b.dataset.matCh); draw(); });
      });
      modalBody.querySelectorAll('[data-mat-inspect]').forEach((b) => {
        b.addEventListener('click', () => {
          inspectedMatId = b.dataset.matInspect;
          simulatedLabDone = true;
          draw();
        });
      });
      modalBody.querySelectorAll('[data-mat-answer]').forEach((sel) => {
        sel.addEventListener('change', () => {
          answers[sel.dataset.matAnswer] = sel.value;
          saveLabDraft(activeChallengeId, { type: 'Material Testing', started: true, answers });
        });
      });

      document.getElementById('btn-mat-start')?.addEventListener('click', () => {
        started = true;
        saveLabDraft(activeChallengeId, { type: 'Material Testing', started: true, answers });
        draw();
      });
      document.getElementById('btn-mat-hint')?.addEventListener('click', () => { showHint = !showHint; draw(); });
      document.getElementById('btn-mat-reset')?.addEventListener('click', () => {
        answers = {};
        started = true;
        saveLabDraft(activeChallengeId, { type: 'Material Testing', started: true, answers });
        draw();
      });
      document.getElementById('btn-mat-close')?.addEventListener('click', closeModal);

      document.getElementById('btn-mat-submit')?.addEventListener('click', () => {
        const res = evaluateMaterialChallenge(activeChallengeId, answers);
        const fbEl = document.getElementById('ash-mat-feedback');
        if (!res.passed) {
          fbEl.innerHTML = `
            <div class="ash-lab-card-box" style="border-color:#f87171; background:rgba(127,29,29,0.35);">
              <strong style="color:#fecaca;">⚠️ ${escapeHtml(res.feedback)}</strong>
              <ul style="margin:6px 0 0; padding-left:18px; font-size:0.78rem;">
                ${res.details.map((d) => `<li style="color:${d.isCorrect ? '#86efac' : '#fca5a5'};">${d.isCorrect ? '✓' : '✗'} ${escapeHtml(d.explanation)}</li>`).join('')}
              </ul>
            </div>
          `;
          toast('⚠️ Masih ada pemilihan material yang kurang sesuai.');
          return;
        }

        clearLabDraft(activeChallengeId);
        const completion = recordCompletedLabProject({
          projectId: ch.id,
          title: ch.title,
          type: 'Material Testing',
          difficulty: ch.difficulty,
          score: res.score,
          xpReward: ch.xp,
          summary: `${res.feedback} (${Object.values(answers).map((k) => LAB_MATERIALS[k]?.name || k).join(', ')})`,
          snapshot: { answers: { ...answers } }
        });
        showCompletionBanner(fbEl, completion, res.feedback);
      });
    }

    draw();
  }

  // ---------------------------------------------------------------------------
  // 3E. WORKSTATION E — PROJECT ARCHIVE & ACHIEVEMENTS BOARD
  // ---------------------------------------------------------------------------
  function renderArchiveModal() {
    const state = getLabStateSnapshot();
    const lab = state.engineeringLab;
    const completedList = Object.values(lab.completedProjects || {}).sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));
    const draftEntries = Object.entries(lab.activeDrafts || {});

    const completedHtml = completedList.length === 0
      ? `<div class="ash-lab-card-box" style="text-align:center;">
          <p style="margin:0; color:#cbd5e1;">Belum ada proyek yang selesai. Kunjungi meja Architecture Blueprint, Bridge Construction, Structural Engineering, atau Material Testing untuk memulai proyek pertamamu!</p>
        </div>`
      : completedList.map((rec) => {
          const dateStr = rec.completedAt
            ? new Date(rec.completedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
            : '-';
          const achTags = (rec.achievementsEarned || []).map((id) => {
            const a = ASH_LAB_ACHIEVEMENTS.find((x) => x.id === id);
            return a ? `<span class="ash-status-pill stabil" style="font-size:0.68rem;">${a.icon} ${escapeHtml(a.title)}</span>` : '';
          }).join(' ');
          const targetActivity = rec.type === 'Architecture Blueprint'
            ? 'blueprint'
            : (rec.type === 'Bridge Construction' ? 'bridge' : (rec.type === 'Structural Engineering' ? 'structure' : 'material'));

          return `
            <div class="ash-lab-card-box" data-archive-id="${escapeHtml(rec.id)}">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:8px;">
                <div>
                  <span style="font-size:0.7rem; color:#c084fc; font-weight:700;">${escapeHtml(rec.type)} · ${escapeHtml(rec.difficulty || '')}</span>
                  <h4 style="margin:2px 0 0; color:#ffffff; font-size:0.95rem;">${escapeHtml(rec.title)}</h4>
                </div>
                <span class="ash-status-pill stabil">✓ ${escapeHtml(rec.status)} · Nilai ${rec.score}/100</span>
              </div>
              <p style="margin:6px 0; font-size:0.78rem; color:#cbd5e1;">${escapeHtml(rec.summary)}</p>
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                <span style="font-size:0.72rem; color:#94a3b8;">📅 Selesai: ${dateStr} · ⚡ +${rec.xpAwarded || 0} XP</span>
                <button type="button" class="ash-lab-btn" data-reopen-activity="${targetActivity}" data-reopen-id="${escapeHtml(rec.id)}">📂 Buka Kembali Proyek</button>
              </div>
              ${achTags ? `<div style="margin-top:8px; display:flex; flex-wrap:wrap; gap:6px;">${achTags}</div>` : ''}
            </div>
          `;
        }).join('');

    const draftsHtml = draftEntries.length === 0 ? '' : `
      <div class="ash-lab-card-box">
        <strong style="color:#fde68a;">📝 Draft Proyek Belum Selesai (${draftEntries.length})</strong>
        <div class="ash-lab-tabs-row" style="margin-top:8px;">
          ${draftEntries.map(([id, d]) => {
            const act = d.type === 'Architecture Blueprint' ? 'blueprint' : (d.type === 'Bridge Construction' ? 'bridge' : (d.type === 'Structural Engineering' ? 'structure' : 'material'));
            return `<button type="button" class="ash-lab-btn" data-reopen-activity="${act}" data-reopen-id="${escapeHtml(id)}">▶ Lanjutkan ${escapeHtml(id)}</button>`;
          }).join('')}
        </div>
      </div>
    `;

    openModal('🗂️ Project Archive — Arsip Proyek Ruben (ASH)', `
      <div class="ash-lab-card-box" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <div>
          <strong>Progres Insinyur Dragon's Den</strong>
          <div style="font-size:0.76rem; color:#c4b5fd;">Total Proyek Selesai: ${completedList.length}/${TOTAL_LAB_PROJECTS_COUNT} · Total XP Lab: ${lab.totalXp || 0} XP</div>
        </div>
        <button type="button" class="ash-lab-btn" id="btn-archive-open-ach">🏆 Lihat Pencapaian</button>
      </div>
      ${draftsHtml}
      <div style="display:flex; flex-direction:column; gap:10px;">${completedHtml}</div>
      <div class="ash-lab-controls-footer">
        <button type="button" class="ash-lab-btn" id="btn-archive-close">← Kembali ke Lab</button>
      </div>
    `);

    modalBody.querySelectorAll('[data-reopen-activity]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openWorkstation(btn.dataset.reopenActivity, btn.dataset.reopenId);
      });
    });
    document.getElementById('btn-archive-open-ach')?.addEventListener('click', renderAchievementsModal);
    document.getElementById('btn-archive-close')?.addEventListener('click', closeModal);
  }

  function renderAchievementsModal() {
    const state = getLabStateSnapshot();
    const lab = state.engineeringLab;
    const unlockedIds = lab.achievements || [];

    const cardsHtml = ASH_LAB_ACHIEVEMENTS.map((ach) => {
      const unlocked = unlockedIds.includes(ach.id);
      return `
        <div class="ash-lab-card-box" style="display:flex; justify-content:space-between; align-items:center; gap:10px; opacity:${unlocked ? '1' : '0.68'}; border-color:${unlocked ? '#fbbf24' : 'rgba(168,85,247,0.28)'};">
          <div style="display:flex; align-items:center; gap:10px;">
            <span style="font-size:1.7rem;">${unlocked ? ach.icon : '🔒'}</span>
            <div>
              <strong style="color:#ffffff;">${escapeHtml(ach.title)}</strong>
              <p style="margin:2px 0 0; font-size:0.76rem; color:#cbd5e1;">${escapeHtml(ach.desc)}</p>
            </div>
          </div>
          <span style="font-weight:800; font-size:0.76rem; color:${unlocked ? '#fbbf24' : '#94a3b8'}; white-space:nowrap;">
            ${unlocked ? `✓ Terbuka (+${ach.bonusXp} XP)` : `+${ach.bonusXp} XP`}
          </span>
        </div>
      `;
    }).join('');

    openModal('🏆 Papan Pencapaian Teknik Sipil — Ruben (ASH)', `
      <div class="ash-lab-card-box" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <span>⚡ Total XP Civil Engineering Lab: <strong style="color:#fde68a;">${lab.totalXp || 0} XP</strong></span>
        <span>🏅 Pencapaian: <strong>${unlockedIds.length}/${ASH_LAB_ACHIEVEMENTS.length}</strong></span>
      </div>
      <div style="display:flex; flex-direction:column; gap:8px;">${cardsHtml}</div>
      <div class="ash-lab-controls-footer">
        <button type="button" class="ash-lab-btn" id="btn-ach-close">← Kembali ke Lab</button>
        <button type="button" class="ash-lab-btn primary" id="btn-ach-archive">🗂️ Buka Project Archive</button>
      </div>
    `);

    document.getElementById('btn-ach-close')?.addEventListener('click', closeModal);
    document.getElementById('btn-ach-archive')?.addEventListener('click', renderArchiveModal);
  }

  // ---------------------------------------------------------------------------
  // 4. WIRE EVENTS & LIFECYCLE
  // ---------------------------------------------------------------------------
  function wireEvents() {
    btnBack?.addEventListener('click', () => {
      closeModal();
      if (typeof onNavigateBack === 'function') {
        onNavigateBack();
      }
    });

    btnModalClose?.addEventListener('click', closeModal);
    modalBackdrop?.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) closeModal();
    });

    xpBadge?.addEventListener('click', () => openWorkstation('achievements'));
    projectsBadge?.addEventListener('click', () => openWorkstation('archive'));

    promptEl?.addEventListener('click', () => {
      if (activeNearbyWs) openWorkstation(activeNearbyWs.activity);
    });

    window.addEventListener('keydown', (e) => {
      if (!labView || !labView.classList.contains('active')) return;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        pressedKeys.add(e.code);
      }
      if (e.code === 'KeyE' && activeNearbyWs && !modalBackdrop?.classList.contains('active')) {
        openWorkstation(activeNearbyWs.activity);
      }
      if (e.code === 'Escape') {
        closeModal();
      }
    });

    window.addEventListener('keyup', (e) => {
      pressedKeys.delete(e.code);
    });

    const bindPad = (el, dir) => {
      if (!el) return;
      el.addEventListener('touchstart', (e) => { e.preventDefault(); touchState[dir] = true; });
      el.addEventListener('touchend', () => { touchState[dir] = false; });
      el.addEventListener('mousedown', () => { touchState[dir] = true; });
      el.addEventListener('mouseup', () => { touchState[dir] = false; });
      el.addEventListener('mouseleave', () => { touchState[dir] = false; });
    };
    bindPad(dpadUp, 'up');
    bindPad(dpadDown, 'down');
    bindPad(dpadLeft, 'left');
    bindPad(dpadRight, 'right');

    touchActionBtn?.addEventListener('click', () => {
      if (activeNearbyWs) openWorkstation(activeNearbyWs.activity);
    });
  }

  wireEvents();
  updatePlayerDOM();
  updateHudCounters();
  gameLoop();

  return {
    async openEngineeringLab() {
      await hydrateLabStateSnapshot();
      document.querySelectorAll('.view-section').forEach((el) => {
        if (el !== labView) {
          el.classList.remove('active');
          el.setAttribute('aria-hidden', 'true');
        }
      });
      if (labView) {
        labView.classList.add('active');
        labView.setAttribute('aria-hidden', 'false');
      }
      playerX = ASH_LAB_ROOM_CONFIG.spawnX;
      playerY = ASH_LAB_ROOM_CONFIG.spawnY;
      updatePlayerDOM();
      checkProximity();
      updateHudCounters();
      playCastleChimeZen();
      stageEl?.focus();
      toast('📐 Memasuki Civil Engineering Lab — Jelajahi 5 workstation teknik sipil Ruben!');
    },

    closeEngineeringLab() {
      closeModal();
      if (labView) {
        labView.classList.remove('active');
        labView.setAttribute('aria-hidden', 'true');
      }
      pressedKeys.clear();
    },

    openWorkstation,
    getPlayerPosition: () => ({ x: playerX, y: playerY }),
    isCollidingWithObstacle
  };
}
