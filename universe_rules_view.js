// universe_rules_view.js
// MY UNIVERSE, MY RULES — OWNER CONSOLE, VISITOR HISTORY UI, ACCESS GATE & SESSION GUARD

import {
  ACCESS_MODES,
  ACCESS_LEVELS,
  GRANT_STATUS,
  VISIT_STATUS,
  normalizeUniverseId,
  getUniverseDefinition,
  getUniverseFeatures,
  getCanonicalVisitorCandidates,
  resolveAuthenticatedActor,
  isUniverseOwner,
  fetchUniverseAccessConfig,
  saveUniverseAccessConfig,
  listUniverseGrants,
  saveVisitorGrant,
  revokeVisitorAccess,
  requestUniverseAccess,
  listUniverseVisitHistory,
  subscribeUniverseVisitHistory,
  classifyVisitSession,
  markVisitSessionInactiveByOwner,
  onActiveUniverseRuleChange,
  getActiveUniverseContext,
  toMillisSafe
} from './universe_rules.js';

function escapeHtml(str) {
  if (!str && str !== 0) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatDateTimeId(ms) {
  if (!ms) return '—';
  try {
    return new Date(ms).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  } catch (_) {
    return new Date(ms).toISOString();
  }
}

function formatDurationSec(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (hrs > 0) return `${hrs}j ${mins}m ${rem}d`;
  if (mins > 0) return `${mins}m ${rem}d`;
  return `${rem}d`;
}

function accessLevelBadge(level, status, isExpired) {
  if (status === GRANT_STATUS.PENDING) return `<span class="ur-badge pending">⏳ Menunggu Persetujuan</span>`;
  if (isExpired) return `<span class="ur-badge noaccess">⌛ Masa Berlaku Berakhir</span>`;
  if (status === GRANT_STATUS.REVOKED) return `<span class="ur-badge noaccess">🚫 Akses Dicabut</span>`;
  if (status === GRANT_STATUS.REJECTED) return `<span class="ur-badge noaccess">✕ Ditolak</span>`;
  if (level === ACCESS_LEVELS.FULL_ACCESS) return `<span class="ur-badge full">✦ Full Access</span>`;
  if (level === ACCESS_LEVELS.LIMITED_ACCESS) return `<span class="ur-badge limited">🔑 Limited Access</span>`;
  if (level === ACCESS_LEVELS.VIEW_ONLY) return `<span class="ur-badge viewonly">👁️ View Only</span>`;
  return `<span class="ur-badge noaccess">🔒 No Access</span>`;
}

export function initUniverseRulesView({ onShowToast, onReturnToUniverses } = {}) {
  let ownerBackdrop = null;
  let gateBackdrop = null;
  let floatingOwnerBtn = null;
  let visitorModePill = null;

  let currentOwnerUniverseId = null;
  let activeTab = 'config'; // 'config' | 'visitors' | 'history'
  let ownerConfigState = null;
  let ownerGrantsMap = new Map();
  let ownerVisitsList = [];
  let unsubOwnerVisits = null;
  let liveTickerTimer = null;
  let selectedVisitorUid = null;
  let historyFilter = 'all';
  let currentViewedUniverseId = null;

  function ensureOwnerModalDOM() {
    if (ownerBackdrop) return ownerBackdrop;
    ownerBackdrop = document.createElement('div');
    ownerBackdrop.id = 'modal-universe-rules-backdrop';
    ownerBackdrop.className = 'ur-dialog-backdrop';
    ownerBackdrop.setAttribute('role', 'dialog');
    ownerBackdrop.setAttribute('aria-modal', 'true');
    ownerBackdrop.setAttribute('aria-hidden', 'true');

    ownerBackdrop.innerHTML = `
      <div class="ur-dialog-card">
        <header class="ur-dialog-header">
          <div class="ur-header-left">
            <div class="ur-header-badge" id="ur-owner-symbol">🛡️</div>
            <div class="ur-header-titles">
              <h2 id="ur-owner-title">MY UNIVERSE, MY RULES</h2>
              <p id="ur-owner-sub">Pengaturan Akses &amp; Visitor History</p>
            </div>
          </div>
          <div class="ur-header-actions">
            <button type="button" class="ur-icon-btn" id="btn-ur-refresh" title="Segarkan Data" aria-label="Segarkan Data">🔄</button>
            <button type="button" class="ur-icon-btn" id="btn-ur-close" title="Tutup" aria-label="Tutup">✕</button>
          </div>
        </header>

        <nav class="ur-tabs-bar" aria-label="Menu My Universe My Rules">
          <button type="button" class="ur-tab-btn active" id="ur-tab-config" data-ur-tab="config">
            <span>🛡️</span>
            <span>Mode &amp; Permintaan</span>
            <span class="ur-count-pill" id="ur-pending-count" style="display:none;">0</span>
          </button>
          <button type="button" class="ur-tab-btn" id="ur-tab-visitors" data-ur-tab="visitors">
            <span>🔑</span>
            <span>Izin Pengunjung &amp; Fitur</span>
          </button>
          <button type="button" class="ur-tab-btn" id="ur-tab-history" data-ur-tab="history">
            <span>👁️</span>
            <span>Visitor History &amp; Live</span>
            <span class="ur-count-pill live" id="ur-live-count" style="display:none;">0</span>
          </button>
        </nav>

        <div class="ur-dialog-body" id="ur-modal-body"></div>
      </div>
    `;

    document.body.appendChild(ownerBackdrop);

    ownerBackdrop.querySelector('#btn-ur-close')?.addEventListener('click', closeOwnerRulesModal);
    ownerBackdrop.addEventListener('click', (e) => {
      if (e.target === ownerBackdrop) closeOwnerRulesModal();
    });
    ownerBackdrop.querySelector('#btn-ur-refresh')?.addEventListener('click', () => {
      loadOwnerConsoleData();
    });
    ownerBackdrop.querySelectorAll('.ur-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-ur-tab') || 'config';
        ownerBackdrop.querySelectorAll('.ur-tab-btn').forEach(b => b.classList.toggle('active', b === btn));
        renderOwnerConsoleBody();
      });
    });

    return ownerBackdrop;
  }

  function ensureGateModalDOM() {
    if (gateBackdrop) return gateBackdrop;
    gateBackdrop = document.createElement('div');
    gateBackdrop.id = 'modal-universe-access-gate-backdrop';
    gateBackdrop.className = 'ur-dialog-backdrop';
    gateBackdrop.setAttribute('role', 'dialog');
    gateBackdrop.setAttribute('aria-modal', 'true');
    gateBackdrop.setAttribute('aria-hidden', 'true');
    gateBackdrop.innerHTML = `<div class="ur-dialog-card" style="max-width:520px;" id="ur-gate-card"></div>`;
    document.body.appendChild(gateBackdrop);
    gateBackdrop.addEventListener('click', (e) => {
      if (e.target === gateBackdrop) closeAccessGateModal();
    });
    return gateBackdrop;
  }

  function ensureFloatingControlsDOM() {
    if (!floatingOwnerBtn) {
      floatingOwnerBtn = document.createElement('button');
      floatingOwnerBtn.type = 'button';
      floatingOwnerBtn.id = 'btn-owner-my-universe-rules';
      floatingOwnerBtn.className = 'ur-floating-owner-btn';
      floatingOwnerBtn.setAttribute('aria-label', 'Buka My Universe, My Rules');
      floatingOwnerBtn.innerHTML = `<span>🛡️</span><span>My Universe, My Rules</span>`;
      floatingOwnerBtn.addEventListener('click', () => {
        if (currentViewedUniverseId) {
          openOwnerRulesModal(currentViewedUniverseId);
        }
      });
      document.body.appendChild(floatingOwnerBtn);
    }

    if (!visitorModePill) {
      visitorModePill = document.createElement('div');
      visitorModePill.id = 'universe-visitor-rules-pill';
      visitorModePill.className = 'ur-visitor-mode-pill';
      visitorModePill.setAttribute('aria-live', 'polite');
      document.body.appendChild(visitorModePill);
    }
  }

  function updateCountsBadges() {
    if (!ownerBackdrop) return;
    let pendingCount = 0;
    for (const g of ownerGrantsMap.values()) {
      if (g.status === GRANT_STATUS.PENDING) pendingCount++;
    }
    const pendingEl = ownerBackdrop.querySelector('#ur-pending-count');
    if (pendingEl) {
      pendingEl.style.display = pendingCount > 0 ? 'inline-block' : 'none';
      pendingEl.textContent = String(pendingCount);
    }

    let liveCount = 0;
    const now = Date.now();
    for (const v of ownerVisitsList) {
      if (classifyVisitSession(v, now).isLive) liveCount++;
    }
    const liveEl = ownerBackdrop.querySelector('#ur-live-count');
    if (liveEl) {
      liveEl.style.display = liveCount > 0 ? 'inline-block' : 'none';
      liveEl.textContent = String(liveCount);
    }
  }

  function showConsoleFeedback(msg, type = 'success') {
    const el = ownerBackdrop?.querySelector('#ur-console-feedback');
    if (el) {
      el.textContent = msg;
      el.className = `ur-feedback-banner visible ${type}`;
    }
    if (onShowToast) onShowToast(msg);
  }

  async function loadOwnerConsoleData() {
    const body = ownerBackdrop?.querySelector('#ur-modal-body');
    if (!body || !currentOwnerUniverseId) return;

    body.innerHTML = `<div class="ur-state-box">⏳ Memuat pengaturan akses &amp; riwayat kunjungan...</div>`;

    try {
      const [cfg, grants, visits] = await Promise.all([
        fetchUniverseAccessConfig(currentOwnerUniverseId),
        listUniverseGrants(currentOwnerUniverseId),
        listUniverseVisitHistory(currentOwnerUniverseId)
      ]);
      ownerConfigState = cfg;
      ownerGrantsMap = new Map();
      for (const g of grants) {
        ownerGrantsMap.set(g.visitorUid, g);
      }
      ownerVisitsList = visits;
      updateCountsBadges();
      renderOwnerConsoleBody();
    } catch (err) {
      body.innerHTML = `
        <div class="ur-state-box">
          <p style="margin:0 0 0.75rem; color:#fecdd3;">⚠️ Gagal memuat data My Universe, My Rules: ${escapeHtml(err?.message || 'Terjadi kesalahan jaringan')}</p>
          <button type="button" class="ur-btn primary" id="btn-ur-retry">Coba Lagi</button>
        </div>
      `;
      body.querySelector('#btn-ur-retry')?.addEventListener('click', loadOwnerConsoleData);
    }
  }

  function renderConfigTab(body, def) {
    const mode = ownerConfigState?.defaultMode || ACCESS_MODES.OPEN_FRIENDS;
    const pendingList = Array.from(ownerGrantsMap.values()).filter(g => g.status === GRANT_STATUS.PENDING);

    body.innerHTML = `
      <div class="ur-feedback-banner" id="ur-console-feedback"></div>
      <div class="ur-section-card">
        <h3 class="ur-section-title">Mode Masuk Default — ${escapeHtml(def.universeName)}</h3>
        <p class="ur-muted">Aturan bawaan bagi sahabat OLU yang belum memiliki pengaturan izin individu. Pengaturan universe ini terisolasi dan tidak memengaruhi universe lain.</p>
        <div class="ur-mode-grid">
          <button type="button" class="ur-mode-option ${mode === ACCESS_MODES.OPEN_FRIENDS ? 'selected' : ''}" data-ur-mode="${ACCESS_MODES.OPEN_FRIENDS}">
            <strong>🌿 Terbuka untuk Sahabat OLU</strong>
            <span>7 karakter OLU lain dapat masuk dengan Full Access kecuali kamu batasi atau cabut izinnya.</span>
          </button>
          <button type="button" class="ur-mode-option ${mode === ACCESS_MODES.APPROVAL_REQUIRED ? 'selected' : ''}" data-ur-mode="${ACCESS_MODES.APPROVAL_REQUIRED}">
            <strong>⏳ Perlu Persetujuan Pemilik</strong>
            <span>Pengunjung harus mengirim permintaan dan disetujui terlebih dahulu sebelum dapat masuk.</span>
          </button>
          <button type="button" class="ur-mode-option ${mode === ACCESS_MODES.PRIVATE_LOCK ? 'selected' : ''}" data-ur-mode="${ACCESS_MODES.PRIVATE_LOCK}">
            <strong>🔒 Kunci Privat Total</strong>
            <span>Hanya pengunjung yang diberi izin eksplisit olehmu yang dapat masuk; pengunjung lain ditolak.</span>
          </button>
        </div>
        <div>
          <label class="ur-muted" for="ur-welcome-note" style="display:block; margin-bottom:0.35rem;">Pesan Sambutan / Catatan Gerbang Universe (Opsional):</label>
          <input type="text" class="ur-input" id="ur-welcome-note" maxlength="300" placeholder="Misal: Ketuk pintu dulu ya sebelum masuk~" value="${escapeHtml(ownerConfigState?.welcomeNote || '')}">
        </div>
        <div style="display:flex; justify-content:flex-end;">
          <button type="button" class="ur-btn primary" id="btn-ur-save-config">💾 Simpan Mode Universe</button>
        </div>
      </div>

      <div class="ur-section-card">
        <h3 class="ur-section-title">Permintaan Akses Masuk (${pendingList.length})</h3>
        ${pendingList.length === 0 ? `
          <div class="ur-state-box">✨ Tidak ada permintaan akses yang menunggu persetujuan saat ini.</div>
        ` : `
          <div class="ur-visitors-list">
            ${pendingList.map(req => `
              <div class="ur-visitor-row" data-req-uid="${escapeHtml(req.visitorUid)}">
                <div class="ur-visitor-row-top">
                  <div>
                    <strong style="color:#fff;">${escapeHtml(req.visitorName || req.visitorChar)}</strong>
                    <span class="ur-badge pending" style="margin-left:0.4rem;">Menunggu Persetujuan</span>
                    <div class="ur-muted" style="margin-top:0.2rem;">UID: <code>${escapeHtml(req.visitorUid)}</code> · Diajukan ${escapeHtml(formatDateTimeId(toMillisSafe(req.requestedAt)))}</div>
                    ${req.requestMessage ? `<p style="margin:0.4rem 0 0; font-size:0.82rem; color:#f3e8ff; font-style:italic;">"${escapeHtml(req.requestMessage)}"</p>` : ''}
                  </div>
                  <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
                    <button type="button" class="ur-btn success btn-ur-req-approve" data-uid="${escapeHtml(req.visitorUid)}">✓ Setujui (Full)</button>
                    <button type="button" class="ur-btn btn-ur-req-custom" data-uid="${escapeHtml(req.visitorUid)}">⚙ Atur Fitur</button>
                    <button type="button" class="ur-btn danger btn-ur-req-reject" data-uid="${escapeHtml(req.visitorUid)}">✕ Tolak</button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;

    let chosenMode = mode;
    body.querySelectorAll('.ur-mode-option').forEach(btn => {
      btn.addEventListener('click', () => {
        chosenMode = btn.getAttribute('data-ur-mode');
        body.querySelectorAll('.ur-mode-option').forEach(b => b.classList.toggle('selected', b === btn));
      });
    });

    body.querySelector('#btn-ur-save-config')?.addEventListener('click', async () => {
      try {
        const welcomeNote = body.querySelector('#ur-welcome-note')?.value || '';
        ownerConfigState = await saveUniverseAccessConfig(currentOwnerUniverseId, {
          defaultMode: chosenMode,
          welcomeNote
        });
        showConsoleFeedback(`✅ Mode akses ${def.universeName} disimpan!`, 'success');
      } catch (err) {
        showConsoleFeedback(`❌ Gagal menyimpan mode: ${err?.message || 'Error'}`, 'error');
      }
    });

    body.querySelectorAll('.btn-ur-req-approve').forEach(btn => {
      btn.addEventListener('click', async () => {
        const uid = btn.getAttribute('data-uid');
        try {
          const saved = await saveVisitorGrant(currentOwnerUniverseId, uid, {
            status: GRANT_STATUS.APPROVED,
            accessLevel: ACCESS_LEVELS.FULL_ACCESS,
            allowedFeatures: def.features.map(f => f.key)
          });
          ownerGrantsMap.set(uid, saved);
          updateCountsBadges();
          renderOwnerConsoleBody();
          showConsoleFeedback('✅ Permintaan akses disetujui (Full Access).', 'success');
        } catch (err) {
          showConsoleFeedback(`❌ ${err?.message || 'Gagal menyetujui'}`, 'error');
        }
      });
    });

    body.querySelectorAll('.btn-ur-req-custom').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedVisitorUid = btn.getAttribute('data-uid');
        activeTab = 'visitors';
        ownerBackdrop.querySelectorAll('.ur-tab-btn').forEach(b => b.classList.toggle('active', b.getAttribute('data-ur-tab') === 'visitors'));
        renderOwnerConsoleBody();
      });
    });

    body.querySelectorAll('.btn-ur-req-reject').forEach(btn => {
      btn.addEventListener('click', async () => {
        const uid = btn.getAttribute('data-uid');
        try {
          const saved = await saveVisitorGrant(currentOwnerUniverseId, uid, {
            status: GRANT_STATUS.REJECTED,
            accessLevel: ACCESS_LEVELS.NO_ACCESS,
            allowedFeatures: []
          });
          ownerGrantsMap.set(uid, saved);
          updateCountsBadges();
          renderOwnerConsoleBody();
          showConsoleFeedback('✕ Permintaan akses ditolak.', 'success');
        } catch (err) {
          showConsoleFeedback(`❌ ${err?.message || 'Gagal menolak'}`, 'error');
        }
      });
    });
  }

  function renderVisitorsTab(body, def) {
    const candidates = getCanonicalVisitorCandidates(def.universeId);
    if (!selectedVisitorUid && candidates.length > 0) {
      selectedVisitorUid = candidates[0].uid;
    }
    const features = getUniverseFeatures(def.universeId);
    const activeCandidate = candidates.find(c => c.uid === selectedVisitorUid) || candidates[0];
    const currentGrant = activeCandidate ? ownerGrantsMap.get(activeCandidate.uid) : null;
    const now = Date.now();
    const expMs = toMillisSafe(currentGrant?.expiresAt);
    const isExp = Boolean(expMs !== null && now >= expMs);
    const curLevel = currentGrant?.accessLevel || (ownerConfigState?.defaultMode === ACCESS_MODES.OPEN_FRIENDS ? ACCESS_LEVELS.FULL_ACCESS : ACCESS_LEVELS.NO_ACCESS);
    const curFeatures = new Set(Array.isArray(currentGrant?.allowedFeatures) && currentGrant.allowedFeatures.length > 0
      ? currentGrant.allowedFeatures
      : features.map(f => f.key));

    body.innerHTML = `
      <div class="ur-feedback-banner" id="ur-console-feedback"></div>
      <div class="ur-section-card">
        <h3 class="ur-section-title">Pilih Sahabat OLU (${candidates.length} Akun Terverifikasi)</h3>
        <div class="ur-visitors-list">
          ${candidates.map(c => {
            const g = ownerGrantsMap.get(c.uid);
            const gExpMs = toMillisSafe(g?.expiresAt);
            const gExp = Boolean(gExpMs !== null && now >= gExpMs);
            const badgeHtml = g
              ? accessLevelBadge(g.accessLevel, g.status, gExp)
              : `<span class="ur-badge ${ownerConfigState?.defaultMode === ACCESS_MODES.OPEN_FRIENDS ? 'full' : 'noaccess'}">${ownerConfigState?.defaultMode === ACCESS_MODES.OPEN_FRIENDS ? 'Default: Full' : 'Belum Diizinkan'}</span>`;
            const isSel = activeCandidate?.uid === c.uid;
            return `
              <div class="ur-visitor-row" style="${isSel ? 'border-color:#f472b6; background:rgba(168,85,247,0.14);' : ''}">
                <div class="ur-visitor-row-top">
                  <div class="ur-visitor-id">
                    <img src="${escapeHtml(c.avatar)}" alt="${escapeHtml(c.name)}" class="ur-visitor-avatar">
                    <div>
                      <strong style="color:#fff;">${escapeHtml(c.name)} ${escapeHtml(c.symbol)}</strong>
                      <div class="ur-muted">${escapeHtml(c.universe)} · <code>${escapeHtml(c.uid)}</code></div>
                    </div>
                  </div>
                  <div style="display:flex; align-items:center; gap:0.55rem; flex-wrap:wrap;">
                    ${badgeHtml}
                    <button type="button" class="ur-btn btn-ur-select-visitor" data-uid="${escapeHtml(c.uid)}">${isSel ? 'Sedang Diedit' : 'Atur Izin'}</button>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      ${activeCandidate ? `
        <div class="ur-section-card" id="ur-visitor-editor">
          <h3 class="ur-section-title">Pengaturan Izin — ${escapeHtml(activeCandidate.name)} (${escapeHtml(activeCandidate.universe)})</h3>
          <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:0.75rem;">
            <div>
              <label class="ur-muted" for="ur-grant-level" style="display:block; margin-bottom:0.35rem;">Level Akses:</label>
              <select class="ur-select" id="ur-grant-level">
                <option value="${ACCESS_LEVELS.FULL_ACCESS}" ${curLevel === ACCESS_LEVELS.FULL_ACCESS ? 'selected' : ''}>Full Access — Semua fitur</option>
                <option value="${ACCESS_LEVELS.LIMITED_ACCESS}" ${curLevel === ACCESS_LEVELS.LIMITED_ACCESS ? 'selected' : ''}>Limited Access — Fitur terpilih saja</option>
                <option value="${ACCESS_LEVELS.VIEW_ONLY}" ${curLevel === ACCESS_LEVELS.VIEW_ONLY ? 'selected' : ''}>View Only — Hanya melihat, tanpa ubah konten</option>
                <option value="${ACCESS_LEVELS.NO_ACCESS}" ${curLevel === ACCESS_LEVELS.NO_ACCESS ? 'selected' : ''}>No Access — Tidak boleh masuk</option>
              </select>
            </div>
            <div>
              <label class="ur-muted" for="ur-grant-duration" style="display:block; margin-bottom:0.35rem;">Masa Berlaku Akses:</label>
              <select class="ur-select" id="ur-grant-duration">
                <option value="permanent" ${!currentGrant?.isTemporary ? 'selected' : ''}>Permanen (Sampai dicabut)</option>
                <option value="15m">Sementara — 15 Menit</option>
                <option value="1h">Sementara — 1 Jam</option>
                <option value="24h">Sementara — 24 Jam</option>
                <option value="7d">Sementara — 7 Hari</option>
                <option value="keep" ${currentGrant?.isTemporary && !isExp ? 'selected' : ''}>Pertahankan batas aktif (${expMs ? formatDateTimeId(expMs) : '—'})</option>
              </select>
            </div>
          </div>

          <div>
            <p class="ur-muted" style="margin-bottom:0.45rem;">Izin Fitur Khusus <strong>${escapeHtml(def.universeName)}</strong> (${features.length} fitur tersedia):</p>
            <div class="ur-features-grid" id="ur-features-checklist">
              ${features.map(f => `
                <label class="ur-feature-check ${curLevel === ACCESS_LEVELS.FULL_ACCESS || curLevel === ACCESS_LEVELS.NO_ACCESS ? 'disabled' : ''}">
                  <input type="checkbox" class="ur-feat-cb" value="${escapeHtml(f.key)}" ${curFeatures.has(f.key) ? 'checked' : ''} ${curLevel === ACCESS_LEVELS.FULL_ACCESS || curLevel === ACCESS_LEVELS.NO_ACCESS ? 'disabled' : ''}>
                  <span>${escapeHtml(f.icon)}</span>
                  <span>${escapeHtml(f.label)}</span>
                </label>
              `).join('')}
            </div>
          </div>

          <div>
            <label class="ur-muted" for="ur-owner-note" style="display:block; margin-bottom:0.35rem;">Catatan Pemilik (ditampilkan ke pengunjung bila akses ditolak/dicabut):</label>
            <input type="text" class="ur-input" id="ur-owner-note" maxlength="300" placeholder="Opsional..." value="${escapeHtml(currentGrant?.ownerNote || '')}">
          </div>

          <div style="display:flex; justify-content:space-between; gap:0.65rem; flex-wrap:wrap;">
            <button type="button" class="ur-btn danger" id="btn-ur-revoke-visitor">🚫 Cabut Akses Sekarang</button>
            <button type="button" class="ur-btn primary" id="btn-ur-save-visitor">💾 Simpan Izin ${escapeHtml(activeCandidate.name)}</button>
          </div>
        </div>
      ` : ''}
    `;

    body.querySelectorAll('.btn-ur-select-visitor').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedVisitorUid = btn.getAttribute('data-uid');
        renderOwnerConsoleBody();
      });
    });

    const levelSel = body.querySelector('#ur-grant-level');
    levelSel?.addEventListener('change', () => {
      const val = levelSel.value;
      const disableCheckboxes = val === ACCESS_LEVELS.FULL_ACCESS || val === ACCESS_LEVELS.NO_ACCESS;
      body.querySelectorAll('.ur-feature-check').forEach(lbl => lbl.classList.toggle('disabled', disableCheckboxes));
      body.querySelectorAll('.ur-feat-cb').forEach(cb => { cb.disabled = disableCheckboxes; });
    });

    body.querySelector('#btn-ur-save-visitor')?.addEventListener('click', async () => {
      if (!activeCandidate) return;
      const level = levelSel?.value || ACCESS_LEVELS.FULL_ACCESS;
      const durChoice = body.querySelector('#ur-grant-duration')?.value || 'permanent';
      const ownerNote = body.querySelector('#ur-owner-note')?.value || '';
      const selectedFeatures = level === ACCESS_LEVELS.FULL_ACCESS
        ? features.map(f => f.key)
        : (level === ACCESS_LEVELS.NO_ACCESS
          ? []
          : Array.from(body.querySelectorAll('.ur-feat-cb:checked')).map(cb => cb.value));

      let isTemporary = false;
      let expiresAt = null;
      const nowTick = Date.now();
      if (durChoice === '15m') { isTemporary = true; expiresAt = nowTick + 15 * 60 * 1000; }
      else if (durChoice === '1h') { isTemporary = true; expiresAt = nowTick + 60 * 60 * 1000; }
      else if (durChoice === '24h') { isTemporary = true; expiresAt = nowTick + 24 * 60 * 60 * 1000; }
      else if (durChoice === '7d') { isTemporary = true; expiresAt = nowTick + 7 * 24 * 60 * 60 * 1000; }
      else if (durChoice === 'keep' && expMs) { isTemporary = true; expiresAt = expMs; }

      try {
        const saved = await saveVisitorGrant(def.universeId, activeCandidate.uid, {
          status: level === ACCESS_LEVELS.NO_ACCESS ? GRANT_STATUS.REVOKED : GRANT_STATUS.APPROVED,
          accessLevel: level,
          allowedFeatures: selectedFeatures,
          isTemporary,
          expiresAt,
          ownerNote
        });
        ownerGrantsMap.set(activeCandidate.uid, saved);
        updateCountsBadges();
        renderOwnerConsoleBody();
        showConsoleFeedback(`✅ Izin ${activeCandidate.name} berhasil diperbarui!`, 'success');
      } catch (err) {
        showConsoleFeedback(`❌ Gagal menyimpan izin: ${err?.message || 'Error'}`, 'error');
      }
    });

    body.querySelector('#btn-ur-revoke-visitor')?.addEventListener('click', async () => {
      if (!activeCandidate) return;
      try {
        const ownerNote = body.querySelector('#ur-owner-note')?.value || 'Akses dicabut oleh pemilik universe.';
        const saved = await revokeVisitorAccess(def.universeId, activeCandidate.uid, ownerNote);
        ownerGrantsMap.set(activeCandidate.uid, saved);
        updateCountsBadges();
        renderOwnerConsoleBody();
        showConsoleFeedback(`🚫 Akses ${activeCandidate.name} dicabut & sesi aktifnya dihentikan.`, 'success');
      } catch (err) {
        showConsoleFeedback(`❌ Gagal mencabut akses: ${err?.message || 'Error'}`, 'error');
      }
    });
  }

  function renderHistoryTab(body, def) {
    const now = Date.now();
    const enriched = ownerVisitsList.map(v => ({
      raw: v,
      meta: classifyVisitSession(v, now)
    }));
    const liveSessions = enriched.filter(x => x.meta.isLive);
    const filteredHistory = enriched.filter(x => {
      if (historyFilter === 'live') return x.meta.isLive;
      if (historyFilter === 'completed') return x.meta.state === VISIT_STATUS.COMPLETED;
      if (historyFilter === 'inactive') return x.meta.state === VISIT_STATUS.INACTIVE_TIMEOUT;
      return true;
    });

    body.innerHTML = `
      <div class="ur-feedback-banner" id="ur-console-feedback"></div>
      <div class="ur-section-card">
        <h3 class="ur-section-title">
          <span>🟢 Live Visitors — Sedang Berkunjung ke ${escapeHtml(def.universeName)} (${liveSessions.length})</span>
        </h3>
        ${liveSessions.length === 0 ? `
          <div class="ur-state-box">🌙 Belum ada pengunjung yang sedang berada di ${escapeHtml(def.universeName)} saat ini.</div>
        ` : `
          <div class="ur-visitors-list">
            ${liveSessions.map(({ raw, meta }) => `
              <div class="ur-visitor-row" style="border-color: rgba(52, 211, 153, 0.45);">
                <div class="ur-visitor-row-top">
                  <div>
                    <strong style="color:#fff;">${escapeHtml(raw.visitorName || raw.visitorChar)}</strong>
                    <span class="ur-badge live" style="margin-left:0.4rem;">● Sedang Berkunjung</span>
                    <div class="ur-muted" style="margin-top:0.2rem;">UID: <code>${escapeHtml(raw.visitorUid)}</code> · Masuk: ${escapeHtml(formatDateTimeId(meta.enteredMs))} · Durasi live: <strong>${escapeHtml(formatDurationSec(meta.durationSeconds))}</strong></div>
                  </div>
                  <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
                    <button type="button" class="ur-btn btn-ur-mark-inactive" data-visit-id="${escapeHtml(raw.visitId)}">Tandai Tidak Aktif</button>
                    <button type="button" class="ur-btn danger btn-ur-kick-visitor" data-uid="${escapeHtml(raw.visitorUid)}">🚫 Cabut Akses</button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>

      <div class="ur-section-card">
        <div class="ur-section-title">
          <span>📜 Riwayat Kunjungan (${filteredHistory.length})</span>
          <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
            <button type="button" class="ur-btn ${historyFilter === 'all' ? 'primary' : ''}" data-hfilter="all">Semua</button>
            <button type="button" class="ur-btn ${historyFilter === 'live' ? 'primary' : ''}" data-hfilter="live">Aktif</button>
            <button type="button" class="ur-btn ${historyFilter === 'completed' ? 'primary' : ''}" data-hfilter="completed">Selesai</button>
            <button type="button" class="ur-btn ${historyFilter === 'inactive' ? 'primary' : ''}" data-hfilter="inactive">Terputus</button>
          </div>
        </div>
        ${filteredHistory.length === 0 ? `
          <div class="ur-state-box">📭 Belum ada catatan Visitor History yang sesuai filter ini.</div>
        ` : `
          <div class="ur-visitors-list">
            ${filteredHistory.map(({ raw, meta }) => {
              const statusBadge = meta.isLive
                ? `<span class="ur-badge live">● Sedang Berkunjung</span>`
                : meta.state === VISIT_STATUS.INACTIVE_TIMEOUT
                  ? `<span class="ur-badge inactive">⚠ Terputus / Tidak Aktif</span>`
                  : `<span class="ur-badge full">✓ Selesai</span>`;
              const exitDisplay = meta.exitedMs
                ? formatDateTimeId(meta.exitedMs)
                : (meta.isLive ? 'Masih berlangsung' : '— (Koneksi terputus / tidak tercatat keluar)');
              return `
                <div class="ur-visitor-row">
                  <div class="ur-visitor-row-top">
                    <div>
                      <strong style="color:#fff;">${escapeHtml(raw.visitorName || raw.visitorChar)}</strong>
                      <span style="margin-left:0.45rem;">${statusBadge}</span>
                    </div>
                    <span class="ur-muted">${escapeHtml(raw.deviceHint || 'Perangkat')}</span>
                  </div>
                  <div class="ur-history-detail-grid">
                    <div class="ur-history-detail-item">
                      <span>Akun Pengunjung (UID)</span>
                      <strong>${escapeHtml(raw.visitorChar)} · ${escapeHtml(raw.visitorUid)}</strong>
                    </div>
                    <div class="ur-history-detail-item">
                      <span>Waktu Masuk (Server)</span>
                      <strong>${escapeHtml(formatDateTimeId(meta.enteredMs))}</strong>
                    </div>
                    <div class="ur-history-detail-item">
                      <span>Waktu Keluar</span>
                      <strong>${escapeHtml(exitDisplay)}</strong>
                    </div>
                    <div class="ur-history-detail-item">
                      <span>Durasi Kunjungan</span>
                      <strong>${escapeHtml(formatDurationSec(meta.durationSeconds))}</strong>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `;

    body.querySelectorAll('[data-hfilter]').forEach(btn => {
      btn.addEventListener('click', () => {
        historyFilter = btn.getAttribute('data-hfilter') || 'all';
        renderOwnerConsoleBody();
      });
    });

    body.querySelectorAll('.btn-ur-mark-inactive').forEach(btn => {
      btn.addEventListener('click', async () => {
        const visitId = btn.getAttribute('data-visit-id');
        try {
          await markVisitSessionInactiveByOwner(def.universeId, visitId);
          ownerVisitsList = await listUniverseVisitHistory(def.universeId);
          updateCountsBadges();
          renderOwnerConsoleBody();
          showConsoleFeedback('✓ Sesi pengunjung ditandai tidak aktif (terputus).', 'success');
        } catch (err) {
          showConsoleFeedback(`❌ ${err?.message || 'Gagal memperbarui sesi'}`, 'error');
        }
      });
    });

    body.querySelectorAll('.btn-ur-kick-visitor').forEach(btn => {
      btn.addEventListener('click', async () => {
        const uid = btn.getAttribute('data-uid');
        try {
          const saved = await revokeVisitorAccess(def.universeId, uid, 'Akses sesi dihentikan oleh pemilik universe.');
          ownerGrantsMap.set(uid, saved);
          ownerVisitsList = await listUniverseVisitHistory(def.universeId);
          updateCountsBadges();
          renderOwnerConsoleBody();
          showConsoleFeedback('🚫 Akses pengunjung dicabut & sesi aktif dihentikan.', 'success');
        } catch (err) {
          showConsoleFeedback(`❌ ${err?.message || 'Gagal mencabut akses'}`, 'error');
        }
      });
    });
  }

  function renderOwnerConsoleBody() {
    const body = ownerBackdrop?.querySelector('#ur-modal-body');
    const def = getUniverseDefinition(currentOwnerUniverseId);
    if (!body || !def) return;

    if (activeTab === 'config') renderConfigTab(body, def);
    else if (activeTab === 'visitors') renderVisitorsTab(body, def);
    else renderHistoryTab(body, def);
  }

  function openOwnerRulesModal(universeKeyOrAlias = null, initialTab = 'config') {
    const actor = resolveAuthenticatedActor();
    const targetId = normalizeUniverseId(universeKeyOrAlias) || actor?.universeId;
    const def = getUniverseDefinition(targetId);

    if (!actor || !def || !isUniverseOwner(def.universeId)) {
      if (onShowToast) {
        onShowToast('🔒 Hanya pemilik sah universe ini yang dapat membuka pengaturan My Universe, My Rules.');
      }
      return;
    }

    ensureOwnerModalDOM();
    currentOwnerUniverseId = def.universeId;
    activeTab = initialTab || 'config';
    selectedVisitorUid = null;

    const sym = ownerBackdrop.querySelector('#ur-owner-symbol');
    const title = ownerBackdrop.querySelector('#ur-owner-title');
    const sub = ownerBackdrop.querySelector('#ur-owner-sub');
    if (sym) sym.textContent = def.symbol || '🛡️';
    if (title) title.textContent = `MY UNIVERSE, MY RULES — ${def.universeName}`;
    if (sub) sub.textContent = `Pemilik: ${def.ownerName} • Pengaturan Akses & Visitor History`;

    ownerBackdrop.querySelectorAll('.ur-tab-btn').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-ur-tab') === activeTab);
    });

    ownerBackdrop.classList.add('open');
    ownerBackdrop.setAttribute('aria-hidden', 'false');

    if (unsubOwnerVisits) {
      try { unsubOwnerVisits(); } catch (_) {}
      unsubOwnerVisits = null;
    }
    unsubOwnerVisits = subscribeUniverseVisitHistory(def.universeId, (logs) => {
      ownerVisitsList = logs;
      updateCountsBadges();
      if (activeTab === 'history' && ownerBackdrop?.classList.contains('open')) {
        renderOwnerConsoleBody();
      }
    });

    if (liveTickerTimer) clearInterval(liveTickerTimer);
    liveTickerTimer = setInterval(() => {
      if (activeTab === 'history' && ownerBackdrop?.classList.contains('open')) {
        renderOwnerConsoleBody();
      }
    }, 5000);

    loadOwnerConsoleData();
  }

  function closeOwnerRulesModal() {
    if (ownerBackdrop) {
      ownerBackdrop.classList.remove('open');
      ownerBackdrop.setAttribute('aria-hidden', 'true');
    }
    if (unsubOwnerVisits) {
      try { unsubOwnerVisits(); } catch (_) {}
      unsubOwnerVisits = null;
    }
    if (liveTickerTimer) {
      clearInterval(liveTickerTimer);
      liveTickerTimer = null;
    }
  }

  function openAccessGateModal(universeId, evaluation) {
    const def = getUniverseDefinition(universeId);
    const actor = resolveAuthenticatedActor();
    if (!def) return;

    ensureGateModalDOM();
    const card = gateBackdrop.querySelector('#ur-gate-card');
    const reason = evaluation?.reason || 'no_access';
    const ownerNote = evaluation?.grant?.ownerNote || '';

    const reasonTextMap = {
      pending: { title: 'Menunggu Persetujuan Pemilik', desc: `Permintaan kunjunganmu ke ${def.universeName} sedang ditinjau oleh ${def.ownerName}.`, canRequest: false },
      approval_required: { title: 'Memerlukan Persetujuan Pemilik', desc: `${def.ownerName} mengatur ${def.universeName} agar pengunjung mengajukan izin masuk terlebih dahulu.`, canRequest: true },
      private_lock: { title: 'Universe Sedang Dikunci Privat', desc: `${def.universeName} saat ini hanya terbuka untuk tamu undangan ${def.ownerName}.`, canRequest: true },
      rejected: { title: 'Permintaan Akses Ditolak', desc: `Pemilik ${def.universeName} belum menyetujui kunjungan saat ini.`, canRequest: true },
      revoked: { title: 'Akses Telah Dicabut', desc: `Izin kunjunganmu ke ${def.universeName} telah dicabut oleh ${def.ownerName}.`, canRequest: true },
      expired: { title: 'Masa Berlaku Akses Berakhir', desc: `Akses sementaramu ke ${def.universeName} telah berakhir sesuai waktu server.`, canRequest: true },
      no_access: { title: 'Tidak Memiliki Akses', desc: `Saat ini akunmu belum memiliki izin untuk memasuki ${def.universeName}.`, canRequest: true }
    };
    const info = reasonTextMap[reason] || reasonTextMap.no_access;

    card.innerHTML = `
      <header class="ur-dialog-header">
        <div class="ur-header-left">
          <div class="ur-header-badge">🔒</div>
          <div class="ur-header-titles">
            <h2>${escapeHtml(def.universeName)} — Akses Terbatas</h2>
            <p>${escapeHtml(info.title)}</p>
          </div>
        </div>
        <button type="button" class="ur-icon-btn" id="btn-ur-gate-close" aria-label="Tutup">✕</button>
      </header>
      <div class="ur-dialog-body">
        <div class="ur-feedback-banner" id="ur-gate-feedback"></div>
        <p class="ur-muted" style="color:#e2e8f0; font-size:0.86rem;">${escapeHtml(info.desc)}</p>
        ${ownerNote ? `
          <div class="ur-section-card" style="padding:0.85rem;">
            <strong style="font-size:0.78rem; color:#f472b6;">Catatan ${escapeHtml(def.ownerName)}:</strong>
            <p style="margin:0; font-size:0.82rem; color:#f8fafc;">"${escapeHtml(ownerNote)}"</p>
          </div>
        ` : ''}
        ${actor && info.canRequest ? `
          <div class="ur-section-card">
            <label class="ur-muted" for="ur-request-msg">Pesan Permintaan untuk ${escapeHtml(def.ownerName)} (Opsional):</label>
            <textarea class="ur-textarea" id="ur-request-msg" maxlength="300" placeholder="Halo ${escapeHtml(def.ownerName)}, bolehkah aku berkunjung ke ${escapeHtml(def.universeName)}?"></textarea>
            <div style="display:flex; justify-content:flex-end; gap:0.5rem;">
              <button type="button" class="ur-btn primary" id="btn-ur-send-request">💌 Kirim Permintaan Akses</button>
            </div>
          </div>
        ` : ''}
        <div style="display:flex; justify-content:flex-end;">
          <button type="button" class="ur-btn" id="btn-ur-gate-back">🪐 Kembali</button>
        </div>
      </div>
    `;

    card.querySelector('#btn-ur-gate-close')?.addEventListener('click', closeAccessGateModal);
    card.querySelector('#btn-ur-gate-back')?.addEventListener('click', () => {
      closeAccessGateModal();
      if (typeof onReturnToUniverses === 'function') onReturnToUniverses();
    });

    card.querySelector('#btn-ur-send-request')?.addEventListener('click', async () => {
      const msg = card.querySelector('#ur-request-msg')?.value || '';
      const fb = card.querySelector('#ur-gate-feedback');
      try {
        await requestUniverseAccess(def.universeId, msg);
        if (fb) {
          fb.textContent = `✅ Permintaan akses terkirim kepada ${def.ownerName}! Menunggu persetujuan.`;
          fb.className = 'ur-feedback-banner visible success';
        }
        const btn = card.querySelector('#btn-ur-send-request');
        if (btn) btn.disabled = true;
      } catch (err) {
        if (fb) {
          fb.textContent = `❌ ${err?.message || 'Gagal mengirim permintaan.'}`;
          fb.className = 'ur-feedback-banner visible error';
        }
      }
    });

    gateBackdrop.classList.add('open');
    gateBackdrop.setAttribute('aria-hidden', 'false');
  }

  function closeAccessGateModal() {
    if (gateBackdrop) {
      gateBackdrop.classList.remove('open');
      gateBackdrop.setAttribute('aria-hidden', 'true');
    }
  }

  function syncActiveUniverseFloatingUI(universeId = null) {
    ensureFloatingControlsDOM();
    currentViewedUniverseId = normalizeUniverseId(universeId);

    const ctx = getActiveUniverseContext();
    const isOwnerHere = Boolean(currentViewedUniverseId && isUniverseOwner(currentViewedUniverseId));

    if (floatingOwnerBtn) {
      floatingOwnerBtn.setAttribute('data-universe', currentViewedUniverseId || '');
      floatingOwnerBtn.setAttribute('title', 'My Universe, My Rules');
      floatingOwnerBtn.setAttribute('data-shadow-tooltip', 'My Universe, My Rules');
      floatingOwnerBtn.classList.toggle('visible', isOwnerHere);
    }

    if (visitorModePill) {
      if (!isOwnerHere && currentViewedUniverseId && ctx && ctx.universeId === currentViewedUniverseId && ctx.evaluation) {
        const lvl = ctx.evaluation.accessLevel;
        if (lvl === ACCESS_LEVELS.VIEW_ONLY) {
          visitorModePill.textContent = '👁️ View Only · Hanya Melihat';
          visitorModePill.classList.add('visible');
        } else if (lvl === ACCESS_LEVELS.LIMITED_ACCESS) {
          visitorModePill.textContent = '🔑 Limited Access · Fitur Terpilih';
          visitorModePill.classList.add('visible');
        } else if (ctx.evaluation.expiresAtMs) {
          visitorModePill.textContent = '⏳ Akses Sementara Aktif';
          visitorModePill.classList.add('visible');
        } else {
          visitorModePill.classList.remove('visible');
        }
      } else {
        visitorModePill.classList.remove('visible');
      }
    }
  }

  // Subscribe to live rule updates so UI indicator reacts immediately
  onActiveUniverseRuleChange((ctx) => {
    if (ctx && ctx.universeId === currentViewedUniverseId) {
      syncActiveUniverseFloatingUI(currentViewedUniverseId);
    }
  });

  // Wire Hub dropdown item & existing 4 Settings modals cleanly
  function wireGlobalEntryPoints() {
    // 1. Universes Hub dropdown button
    const dropdown = document.getElementById('univ-profile-dropdown');
    if (dropdown && !document.getElementById('btn-drop-my-rules')) {
      const btnDrop = document.createElement('button');
      btnDrop.type = 'button';
      btnDrop.className = 'dropdown-item';
      btnDrop.id = 'btn-drop-my-rules';
      btnDrop.innerHTML = `<span>🛡️</span><span>My Universe, My Rules</span>`;
      btnDrop.addEventListener('click', () => {
        dropdown.classList.remove('open');
        openOwnerRulesModal(null, 'config');
      });
      const switchBtn = document.getElementById('btn-drop-switch');
      if (switchBtn && switchBtn.parentElement === dropdown) {
        dropdown.insertBefore(btnDrop, switchBtn);
      } else {
        dropdown.prepend(btnDrop);
      }
    }

    // 2. Existing universe Settings modals (PINWHEEL, YAWN, ASH, US AGAIN)
    const settingsTargets = [
      { modalId: 'pinwheel-settings-modal', universeId: 'pinwheel', btnClass: 'pinwheel-cat-btn', btnId: 'btn-pinwheel-my-rules' },
      { modalId: 'yawn-settings-modal', universeId: 'yawn', btnClass: 'yawn-action-btn', btnId: 'btn-yawn-my-rules' },
      { modalId: 'ash-settings-modal', universeId: 'ash', btnClass: 'ash-action-btn', btnId: 'btn-ash-my-rules' },
      { modalId: 'usagain-settings-modal', universeId: 'us_again', btnClass: 'usagain-btn-primary', btnId: 'btn-usagain-my-rules' }
    ];

    for (const cfg of settingsTargets) {
      const modal = document.getElementById(cfg.modalId);
      if (!modal || document.getElementById(cfg.btnId)) continue;
      const bodyWrap = modal.querySelector('.usagain-modal-body') || modal.querySelector('[style*="flex-direction:column"]');
      if (!bodyWrap) continue;
      const row = document.createElement('div');
      row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; gap:10px; padding-top:10px; border-top:1px solid rgba(255,255,255,0.12);';
      row.innerHTML = `
        <div>
          <h4 style="margin:0; font-size:0.88rem; color:#ffffff;">🛡️ My Universe, My Rules</h4>
          <p style="margin:2px 0 0 0; font-size:0.74rem; color:#cbd5e1;">Atur izin pengunjung, fitur &amp; lihat Visitor History</p>
        </div>
        <button type="button" class="${cfg.btnClass}" id="${cfg.btnId}">Kelola Akses</button>
      `;
      row.querySelector(`#${cfg.btnId}`)?.addEventListener('click', () => {
        modal.classList.remove('active');
        modal.setAttribute('aria-hidden', 'true');
        openOwnerRulesModal(cfg.universeId, 'config');
      });
      bodyWrap.appendChild(row);
    }
  }

  wireGlobalEntryPoints();
  ensureFloatingControlsDOM();

  return {
    openOwnerRulesModal,
    closeOwnerRulesModal,
    openAccessGateModal,
    closeAccessGateModal,
    syncActiveUniverseFloatingUI,
    wireGlobalEntryPoints
  };
}
