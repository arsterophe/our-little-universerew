// universe_rules_view.js
// MY UNIVERSE, MY RULES — OWNER CONSOLE, VISITOR REQUEST TRACKER, VISITOR HISTORY UI, ACCESS GATE & SESSION GUARD

import {
  ACCESS_MODES,
  ACCESS_LEVELS,
  FEATURE_PERMISSIONS,
  GRANT_STATUS,
  VISIT_STATUS,
  UNIVERSE_DEFINITIONS,
  normalizeUniverseId,
  getUniverseDefinition,
  getUniverseFeatures,
  getCanonicalVisitorCandidates,
  getCharacterOriginUniverse,
  buildFeaturePermissionsMap,
  buildDefaultLimitedPermissions,
  evaluateUniverseAccess,
  resolveAuthenticatedActor,
  isUniverseOwner,
  fetchUniverseAccessConfig,
  subscribeUniverseAccessConfig,
  saveUniverseAccessConfig,
  formatUniverseRulesError,
  listAllUniverseConfigsForVisitor,
  listUniverseGrants,
  subscribeUniverseGrants,
  listVisitorOwnGrants,
  subscribeVisitorOwnGrants,
  saveVisitorGrant,
  resetVisitorGrantToDefault,
  revokeVisitorAccess,
  requestUniverseAccess,
  listUniverseVisitHistory,
  subscribeUniverseVisitHistory,
  classifyVisitSession,
  markVisitSessionInactiveByOwner,
  onActiveUniverseRuleChange,
  getActiveUniverseContext,
  toMillisSafe,
  getServerNowMs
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

function toLocalDateInputValue(ms) {
  if (!ms) return '';
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function toLocalDateTimeInputValue(ms) {
  if (!ms) return '';
  const d = new Date(ms);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatValidityWindow(grant) {
  if (!grant || (!grant.startsAt && !grant.expiresAt && !grant.isTemporary)) {
    return 'Tanpa batas waktu (sampai dicabut)';
  }
  const st = toMillisSafe(grant.startsAt);
  const ex = toMillisSafe(grant.expiresAt);
  if (st && ex) return `${formatDateTimeId(st)} s/d ${formatDateTimeId(ex)}`;
  if (ex) return `Berlaku hingga ${formatDateTimeId(ex)}`;
  if (st) return `Mulai ${formatDateTimeId(st)} (tanpa batas akhir)`;
  return 'Tanpa batas waktu (sampai dicabut)';
}

function formatOriginLabel(uid, charKey = null) {
  const meta = getCharacterOriginUniverse(uid) || getCharacterOriginUniverse(charKey);
  if (!meta) return charKey || 'Anggota OLU';
  return `${meta.symbol} ${meta.universeName}`;
}

function formatEndedReason(reason) {
  if (reason === 'user_exit') return 'Keluar secara normal';
  if (reason === 'access_revoked') return 'Akses dicabut pemilik';
  if (reason === 'connection_lost_timeout') return 'Koneksi terputus / tab ditutup';
  if (reason === 'superseded_session') return 'Digantikan sesi baru';
  if (reason === 'owner_cleanup') return 'Ditandai tidak aktif oleh pemilik';
  return '—';
}

function accessLevelBadge(level, status, isExpired, isScheduledFuture = false) {
  if (status === GRANT_STATUS.PENDING) return `<span class="ur-badge pending">⏳ Menunggu Persetujuan</span>`;
  if (isExpired) return `<span class="ur-badge noaccess">⌛ Kedaluwarsa</span>`;
  if (isScheduledFuture) return `<span class="ur-badge pending">🗓️ Terjadwal (Belum Mulai)</span>`;
  if (status === GRANT_STATUS.REVOKED) return `<span class="ur-badge revoked">🚫 Dicabut</span>`;
  if (status === GRANT_STATUS.REJECTED) return `<span class="ur-badge rejected">✕ Ditolak</span>`;
  if (level === ACCESS_LEVELS.FULL_ACCESS) return `<span class="ur-badge full">✦ Diizinkan · Full Access</span>`;
  if (level === ACCESS_LEVELS.LIMITED_ACCESS) return `<span class="ur-badge limited">🔑 Diizinkan · Limited Access</span>`;
  if (level === ACCESS_LEVELS.VIEW_ONLY) return `<span class="ur-badge viewonly">👁️ Diizinkan · View Only</span>`;
  return `<span class="ur-badge noaccess">🔒 Belum Diizinkan</span>`;
}

function defaultModeLabel(mode) {
  if (mode === ACCESS_MODES.LIMITED_ACCESS) return '🔑 Terbatas Default';
  if (mode === ACCESS_MODES.APPROVAL_REQUIRED) return '⏳ Butuh Persetujuan';
  if (mode === ACCESS_MODES.PRIVATE_LOCK) return '🔒 Privat Total';
  return '🌿 Terbuka (Public OLU)';
}

function renderTriStateRow(feat, currentPerm, rowClass = 'ur-tri-btn', disabled = false) {
  const perm = [FEATURE_PERMISSIONS.ALLOWED, FEATURE_PERMISSIONS.VIEW_ONLY, FEATURE_PERMISSIONS.DENIED].includes(currentPerm)
    ? currentPerm
    : FEATURE_PERMISSIONS.ALLOWED;
  return `
    <div class="ur-per-feature-row" data-feat-key="${escapeHtml(feat.key)}">
      <div class="ur-per-feature-name" title="${escapeHtml(feat.label)}">
        <span>${escapeHtml(feat.icon)}</span>
        <span>${escapeHtml(feat.label)}</span>
      </div>
      <div class="ur-tristate-group" role="group" aria-label="Izin ${escapeHtml(feat.label)}">
        <button type="button" class="${rowClass} ${perm === FEATURE_PERMISSIONS.ALLOWED ? 'active' : ''}" data-feat-key="${escapeHtml(feat.key)}" data-perm="${FEATURE_PERMISSIONS.ALLOWED}" ${disabled ? 'disabled' : ''}>✓ Izin</button>
        <button type="button" class="${rowClass} ${perm === FEATURE_PERMISSIONS.VIEW_ONLY ? 'active' : ''}" data-feat-key="${escapeHtml(feat.key)}" data-perm="${FEATURE_PERMISSIONS.VIEW_ONLY}" ${disabled ? 'disabled' : ''}>👁️ Lihat</button>
        <button type="button" class="${rowClass} ${perm === FEATURE_PERMISSIONS.DENIED ? 'active' : ''}" data-feat-key="${escapeHtml(feat.key)}" data-perm="${FEATURE_PERMISSIONS.DENIED}" ${disabled ? 'disabled' : ''}>✕ Tolak</button>
      </div>
    </div>
  `;
}

export function initUniverseRulesView({ onShowToast, onReturnToUniverses } = {}) {
  let ownerBackdrop = null;
  let gateBackdrop = null;
  let visitorRequestsBackdrop = null;
  let floatingOwnerBtn = null;
  let visitorModePill = null;

  let currentOwnerUniverseId = null;
  let activeTab = 'config'; // 'config' | 'visitors' | 'history'
  let ownerConfigState = null;
  let ownerGrantsMap = new Map();
  let ownerVisitsList = [];
  let unsubOwnerVisits = null;
  let unsubOwnerGrants = null;
  let unsubOwnerConfig = null;
  let unsubVisitorGrants = null;
  let unsubBgOwnerPending = null;
  let bgWatchedUniverseId = null;
  let knownPendingVisitorUids = new Set();
  let bgPendingWatcherPrimed = false;
  let feedbackAutoHideTimer = null;
  let liveTickerTimer = null;

  let selectedVisitorUid = null;
  let draftVisitorUid = null;
  let draftVisitorPerms = null;
  let draftVisitorDuration = 'permanent';
  let draftVisitorStart = '';
  let draftVisitorEnd = '';
  let draftVisitorOwnerNote = '';
  let draftModeChoice = null;
  let draftWelcomeNote = null;
  let draftDefaultLimitedPerms = null;
  let isMutatingOwnerConsole = false;

  let historyFilter = 'all';
  let historyDatePreset = 'all'; // 'all' | 'today' | '7d' | '30d' | 'custom'
  let historyCustomDate = '';
  let currentViewedUniverseId = null;
  let visitorOwnGrantsMap = new Map();
  let visitorConfigsMap = new Map();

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

        <div class="ur-feedback-banner" id="ur-console-feedback" role="status" aria-live="polite"></div>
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
        clearConsoleFeedback();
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
    gateBackdrop.innerHTML = `<div class="ur-dialog-card" style="max-width:540px;" id="ur-gate-card"></div>`;
    document.body.appendChild(gateBackdrop);
    gateBackdrop.addEventListener('click', (e) => {
      if (e.target === gateBackdrop) closeAccessGateModal();
    });
    return gateBackdrop;
  }

  function ensureVisitorRequestsModalDOM() {
    if (visitorRequestsBackdrop) return visitorRequestsBackdrop;
    visitorRequestsBackdrop = document.createElement('div');
    visitorRequestsBackdrop.id = 'modal-visitor-requests-backdrop';
    visitorRequestsBackdrop.className = 'ur-dialog-backdrop';
    visitorRequestsBackdrop.setAttribute('role', 'dialog');
    visitorRequestsBackdrop.setAttribute('aria-modal', 'true');
    visitorRequestsBackdrop.setAttribute('aria-hidden', 'true');
    visitorRequestsBackdrop.innerHTML = `<div class="ur-dialog-card" id="ur-visitor-requests-card"></div>`;
    document.body.appendChild(visitorRequestsBackdrop);
    visitorRequestsBackdrop.addEventListener('click', (e) => {
      if (e.target === visitorRequestsBackdrop) closeVisitorRequestsModal();
    });
    return visitorRequestsBackdrop;
  }

  function ensureFloatingControlsDOM() {
    if (!floatingOwnerBtn) {
      floatingOwnerBtn = document.createElement('button');
      floatingOwnerBtn.type = 'button';
      floatingOwnerBtn.id = 'btn-owner-my-universe-rules';
      floatingOwnerBtn.className = 'ur-floating-owner-btn';
      floatingOwnerBtn.setAttribute('aria-label', 'Buka My Universe, My Rules');
      floatingOwnerBtn.innerHTML = `<span>🛡️</span><span>My Universe, My Rules</span><span class="ur-floating-pending-badge" id="ur-floating-pending-badge" style="display:none;">0</span>`;
      floatingOwnerBtn.addEventListener('click', () => {
        if (currentViewedUniverseId) {
          openOwnerRulesModal(currentViewedUniverseId);
        }
      });
      document.body.appendChild(floatingOwnerBtn);
    }

    if (!visitorModePill) {
      visitorModePill = document.createElement('button');
      visitorModePill.type = 'button';
      visitorModePill.id = 'universe-visitor-rules-pill';
      visitorModePill.className = 'ur-visitor-mode-pill';
      visitorModePill.setAttribute('aria-live', 'polite');
      visitorModePill.setAttribute('title', 'Lihat status izin & ajukan permintaan akses');
      visitorModePill.addEventListener('click', () => {
        openVisitorRequestsModal(currentViewedUniverseId);
      });
      document.body.appendChild(visitorModePill);
    }
  }

  function syncFloatingPendingBadge(count) {
    const badge = floatingOwnerBtn?.querySelector('#ur-floating-pending-badge');
    if (badge) {
      badge.style.display = count > 0 ? 'inline-flex' : 'none';
      badge.textContent = String(count);
    }
  }

  function stopOwnerPendingWatcher() {
    if (unsubBgOwnerPending) {
      try { unsubBgOwnerPending(); } catch (_) {}
      unsubBgOwnerPending = null;
    }
    bgWatchedUniverseId = null;
    knownPendingVisitorUids = new Set();
    bgPendingWatcherPrimed = false;
    syncFloatingPendingBadge(0);
  }

  function startOwnerPendingWatcher(universeId) {
    const def = getUniverseDefinition(universeId);
    if (!def || !isUniverseOwner(def.universeId)) {
      stopOwnerPendingWatcher();
      return;
    }
    if (bgWatchedUniverseId === def.universeId && unsubBgOwnerPending) return;

    stopOwnerPendingWatcher();
    bgWatchedUniverseId = def.universeId;
    bgPendingWatcherPrimed = false;
    knownPendingVisitorUids = new Set();

    unsubBgOwnerPending = subscribeUniverseGrants(def.universeId, (grants) => {
      const pendingList = grants.filter(g => g.status === GRANT_STATUS.PENDING);
      syncFloatingPendingBadge(pendingList.length);

      const nextPendingSet = new Set(pendingList.map(g => g.visitorUid));
      if (bgPendingWatcherPrimed) {
        for (const req of pendingList) {
          if (!knownPendingVisitorUids.has(req.visitorUid)) {
            const origin = getCharacterOriginUniverse(req.visitorUid) || getCharacterOriginUniverse(req.visitorChar);
            const originLabel = origin ? `${origin.symbol} ${origin.universeName}` : (req.visitorChar || 'OLU');
            const alertMsg = `📩 Permintaan akses baru dari ${req.visitorName || req.visitorChar} (${originLabel}) ke ${def.universeName}!`;
            if (ownerBackdrop?.classList.contains('open')) {
              showConsoleFeedback(alertMsg, 'info');
            } else if (onShowToast) {
              onShowToast(alertMsg);
            }
          }
        }
      }
      knownPendingVisitorUids = nextPendingSet;
      bgPendingWatcherPrimed = true;
    }, () => {});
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
    syncFloatingPendingBadge(pendingCount);

  let liveCount = 0;
    const now = getServerNowMs();
    for (const v of ownerVisitsList) {
      if (classifyVisitSession(v, now).isLive) liveCount++;
    }
    const liveEl = ownerBackdrop.querySelector('#ur-live-count');
    if (liveEl) {
      liveEl.style.display = liveCount > 0 ? 'inline-block' : 'none';
      liveEl.textContent = String(liveCount);
    }
  }

  let ownerSectionErrors = { config: null, grants: null, visits: null };
  let pendingRevokeConfirmUid = null;
  let isLoadingOwnerConsole = false;

  function clearConsoleFeedback() {
    if (feedbackAutoHideTimer) {
      clearTimeout(feedbackAutoHideTimer);
      feedbackAutoHideTimer = null;
    }
    const el = ownerBackdrop?.querySelector('#ur-console-feedback');
    if (el) {
      el.innerHTML = '';
      el.className = 'ur-feedback-banner';
    }
  }

  function isUserActivelyEditingForm() {
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    if (!activeEl || !ownerBackdrop) return false;
    return Boolean(
      ownerBackdrop.contains(activeEl) &&
      activeEl.matches &&
      activeEl.matches('input, textarea, select')
    );
  }

  function showConsoleFeedback(msg, type = 'success') {
    if (feedbackAutoHideTimer) {
      clearTimeout(feedbackAutoHideTimer);
      feedbackAutoHideTimer = null;
    }
    const el = ownerBackdrop?.querySelector('#ur-console-feedback');
    if (el) {
      el.className = 'ur-feedback-banner';
      // Trigger reflow so consecutive notifications replay subtle entrance animation
      void el.offsetWidth;
      el.className = `ur-feedback-banner visible ${type} ur-feedback-animate`;
      el.innerHTML = `
        <span class="ur-feedback-text">${escapeHtml(msg)}</span>
        <button type="button" class="ur-feedback-dismiss" aria-label="Tutup notifikasi">✕</button>
      `;
      el.querySelector('.ur-feedback-dismiss')?.addEventListener('click', clearConsoleFeedback);
      const durationMs = type === 'error' ? 8500 : 5500;
      feedbackAutoHideTimer = setTimeout(() => {
        clearConsoleFeedback();
      }, durationMs);
    }
    if (onShowToast) onShowToast(msg);
  }

  async function loadOwnerConsoleData() {
    const body = ownerBackdrop?.querySelector('#ur-modal-body');
    if (!body || !currentOwnerUniverseId) return;

    body.innerHTML = `<div class="ur-state-box">⏳ Memuat pengaturan akses &amp; riwayat kunjungan...</div>`;
    ownerSectionErrors = { config: null, grants: null, visits: null };
    isLoadingOwnerConsole = true;

    try {
      const [cfgRes, grantsRes, visitsRes] = await Promise.allSettled([
        fetchUniverseAccessConfig(currentOwnerUniverseId, { bypassCache: true }),
        listUniverseGrants(currentOwnerUniverseId),
        listUniverseVisitHistory(currentOwnerUniverseId)
      ]);

      let finalCfgRes = cfgRes;
      if (finalCfgRes.status === 'rejected' && finalCfgRes.reason?.code === 'unavailable') {
        await new Promise((r) => setTimeout(r, 900));
        try {
          const retried = await fetchUniverseAccessConfig(currentOwnerUniverseId, { bypassCache: true });
          finalCfgRes = { status: 'fulfilled', value: retried };
        } catch (retryErr) {
          finalCfgRes = { status: 'rejected', reason: retryErr };
        }
      }

      if (finalCfgRes.status === 'fulfilled') {
        ownerConfigState = finalCfgRes.value;
        draftModeChoice = ownerConfigState?.defaultMode || ACCESS_MODES.OPEN_FRIENDS;
        draftWelcomeNote = typeof ownerConfigState?.welcomeNote === 'string' ? ownerConfigState.welcomeNote : '';
        draftDefaultLimitedPerms = buildDefaultLimitedPermissions(currentOwnerUniverseId, ownerConfigState?.defaultFeaturePermissions);
      } else {
        ownerConfigState = null;
        draftModeChoice = ACCESS_MODES.OPEN_FRIENDS;
        draftWelcomeNote = '';
        ownerSectionErrors.config = finalCfgRes.reason;
      }

      if (grantsRes.status === 'fulfilled') {
        ownerGrantsMap = new Map();
        for (const g of grantsRes.value) {
          ownerGrantsMap.set(g.visitorUid, g);
        }
      } else {
        ownerSectionErrors.grants = grantsRes.reason;
      }

      if (visitsRes.status === 'fulfilled') {
        ownerVisitsList = visitsRes.value;
      } else {
        ownerSectionErrors.visits = visitsRes.reason;
      }

      if (finalCfgRes.status === 'rejected' && grantsRes.status === 'rejected' && visitsRes.status === 'rejected') {
        const err = finalCfgRes.reason || grantsRes.reason || visitsRes.reason;
        const rawMsg = `${err?.code ? `[${err.code}] ` : ''}${err?.message || 'Terjadi kesalahan jaringan'}`;
        const hint = /permission/i.test(rawMsg)
          ? 'Pastikan akun pemilik sudah terverifikasi dan aturan Firestore untuk My Universe, My Rules sudah ter-deploy.'
          : 'Periksa koneksi internet lalu coba muat ulang.';
        body.innerHTML = `
          <div class="ur-state-box">
            <p style="margin:0 0 0.45rem; color:#fecdd3;">⚠️ Gagal memuat data My Universe, My Rules: ${escapeHtml(rawMsg)}</p>
            <p class="ur-muted" style="margin:0 0 0.85rem;">${escapeHtml(hint)}</p>
            <button type="button" class="ur-btn primary" id="btn-ur-retry">Coba Lagi</button>
          </div>
        `;
        body.querySelector('#btn-ur-retry')?.addEventListener('click', loadOwnerConsoleData);
        return;
      }

      draftVisitorPerms = null;
      updateCountsBadges();
      renderOwnerConsoleBody();
    } finally {
      isLoadingOwnerConsole = false;
    }
  }

  function renderConfigTab(body, def) {
    const mode = draftModeChoice || ownerConfigState?.defaultMode || ACCESS_MODES.OPEN_FRIENDS;
    const welcomeNoteVal = draftWelcomeNote !== null ? draftWelcomeNote : (ownerConfigState?.welcomeNote || '');
    const defaultLimitedPerms = draftDefaultLimitedPerms || buildDefaultLimitedPermissions(def.universeId, ownerConfigState?.defaultFeaturePermissions);
    const allGrants = Array.from(ownerGrantsMap.values()).sort((a, b) => (toMillisSafe(b.updatedAt) || 0) - (toMillisSafe(a.updatedAt) || 0));
    const pendingList = allGrants.filter(g => g.status === GRANT_STATUS.PENDING);
    const decisionHistory = allGrants.filter(g => g.status !== GRANT_STATUS.PENDING);
    const now = getServerNowMs();
    const cfgErrBanner = ownerSectionErrors.config || ownerSectionErrors.grants;
    const isPermDeniedErr = Boolean(cfgErrBanner && (/permission/i.test(cfgErrBanner?.code || '') || /permission/i.test(cfgErrBanner?.message || '')));
    const configStatusBanner = cfgErrBanner
      ? `<div class="ur-feedback-banner visible error">❌ Izin gagal dimuat: ${escapeHtml(formatUniverseRulesError(cfgErrBanner))}${isPermDeniedErr ? ' Pastikan Firestore Security Rules terbaru telah di-deploy pada project Firebase aktif.' : ''}</div>`
      : (!ownerConfigState?.isConfigured
        ? `<div class="ur-feedback-banner visible info">ℹ️ ${escapeHtml(def.universeName)} saat ini memakai mode default bawaan (<strong>${escapeHtml(defaultModeLabel(ownerConfigState?.defaultMode || ACCESS_MODES.OPEN_FRIENDS))}</strong>) dan belum tersimpan secara eksplisit di Firestore. Pilih mode di bawah lalu klik <strong>Simpan Mode Universe</strong>.</div>`
        : '');

    body.innerHTML = `
      ${configStatusBanner}
      <div class="ur-section-card">
        <h3 class="ur-section-title">Mode Masuk Default — ${escapeHtml(def.universeName)}</h3>
        <p class="ur-muted">Aturan bawaan bagi sahabat OLU yang belum memiliki izin khusus individu. Pengaturan ini terisolasi khusus untuk ${escapeHtml(def.universeName)}.</p>
        <div class="ur-mode-grid">
          <button type="button" class="ur-mode-option ${mode === ACCESS_MODES.OPEN_FRIENDS ? 'selected' : ''}" data-ur-mode="${ACCESS_MODES.OPEN_FRIENDS}">
            <strong>🌿 Public — Terbuka untuk Sahabat OLU</strong>
            <span>7 karakter OLU dapat masuk dengan akses penuh kecuali kamu batasi per pengunjung.</span>
          </button>
          <button type="button" class="ur-mode-option ${mode === ACCESS_MODES.LIMITED_ACCESS ? 'selected' : ''}" data-ur-mode="${ACCESS_MODES.LIMITED_ACCESS}">
            <strong>🔑 Terbatas Default (Limited)</strong>
            <span>Sahabat dapat masuk dengan batasan fitur bawaan yang kamu tentukan per fitur di bawah.</span>
          </button>
          <button type="button" class="ur-mode-option ${mode === ACCESS_MODES.APPROVAL_REQUIRED ? 'selected' : ''}" data-ur-mode="${ACCESS_MODES.APPROVAL_REQUIRED}">
            <strong>⏳ Perlu Persetujuan Pemilik</strong>
            <span>Pengunjung harus mengirim permintaan dan disetujui terlebih dahulu sebelum dapat masuk.</span>
          </button>
          <button type="button" class="ur-mode-option ${mode === ACCESS_MODES.PRIVATE_LOCK ? 'selected' : ''}" data-ur-mode="${ACCESS_MODES.PRIVATE_LOCK}">
            <strong>🔒 Private — Kunci Total</strong>
            <span>Hanya pemilik &amp; tamu dengan izin eksplisit disetujui yang dapat masuk.</span>
          </button>
        </div>

        <div id="ur-default-limited-box" style="display:${mode === ACCESS_MODES.LIMITED_ACCESS ? 'flex' : 'none'}; flex-direction:column; gap:0.55rem; padding:0.75rem; border-radius:12px; background:rgba(168,85,247,0.08); border:1px solid rgba(196,181,253,0.22);">
          <strong style="font-size:0.82rem; color:#f3e8ff;">🎛️ Izin Fitur Bawaan Mode Terbatas Default:</strong>
          <div class="ur-per-feature-list">
            ${def.features.map(f => renderTriStateRow(f, defaultLimitedPerms[f.key], 'ur-def-tri-btn')).join('')}
          </div>
        </div>

        <div>
          <label class="ur-muted" for="ur-welcome-note" style="display:block; margin-bottom:0.35rem;">Pesan Sambutan / Catatan Gerbang Universe (Opsional):</label>
          <input type="text" class="ur-input" id="ur-welcome-note" maxlength="300" placeholder="Misal: Ketuk pintu dulu ya sebelum masuk~" value="${escapeHtml(welcomeNoteVal)}">
        </div>
        <div style="display:flex; justify-content:flex-end;">
          <button type="button" class="ur-btn primary" id="btn-ur-save-config">💾 Simpan Mode Universe</button>
        </div>
      </div>

      <div class="ur-section-card">
        <h3 class="ur-section-title">📩 Permintaan Akses Masuk (${pendingList.length})</h3>
        ${pendingList.length === 0 ? `
          <div class="ur-state-box">✨ Tidak ada permintaan akses yang menunggu persetujuan saat ini.</div>
        ` : `
          <div class="ur-visitors-list">
            ${pendingList.map(req => {
              const origin = getCharacterOriginUniverse(req.visitorUid) || getCharacterOriginUniverse(req.visitorChar);
              const originStr = origin ? `${origin.symbol} ${origin.universeName}` : (req.visitorChar || '—');
              return `
                <div class="ur-visitor-row" data-req-uid="${escapeHtml(req.visitorUid)}">
                  <div class="ur-visitor-row-top">
                    <div class="ur-visitor-id">
                      ${origin?.avatar ? `<img src="${escapeHtml(origin.avatar)}" alt="${escapeHtml(req.visitorName || req.visitorChar)}" class="ur-visitor-avatar">` : ''}
                      <div>
                        <strong style="color:#fff;">${escapeHtml(req.visitorName || req.visitorChar)}</strong>
                        <span class="ur-badge pending" style="margin-left:0.4rem;">Menunggu Persetujuan</span>
                        <div class="ur-muted" style="margin-top:0.2rem;">
                          Asal: <strong>${escapeHtml(originStr)}</strong> · Tujuan: <strong>${escapeHtml(def.universeName)}</strong> · UID: <code>${escapeHtml(req.visitorUid)}</code>
                        </div>
                        <div class="ur-muted">Diajukan: ${escapeHtml(formatDateTimeId(toMillisSafe(req.requestedAt) || toMillisSafe(req.updatedAt)))}</div>
                        ${req.requestMessage ? `<p style="margin:0.4rem 0 0; font-size:0.82rem; color:#f3e8ff; font-style:italic;">"${escapeHtml(req.requestMessage)}"</p>` : ''}
                      </div>
                    </div>
                    <div style="display:flex; gap:0.45rem; flex-wrap:wrap; align-items:center;">
                      <button type="button" class="ur-btn success btn-ur-req-approve" data-uid="${escapeHtml(req.visitorUid)}">✓ Setujui (Full)</button>
                      <button type="button" class="ur-btn btn-ur-req-custom" data-uid="${escapeHtml(req.visitorUid)}">⚙ Atur Fitur</button>
                      <button type="button" class="ur-btn danger btn-ur-req-reject" data-uid="${escapeHtml(req.visitorUid)}">✕ Tolak</button>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>

      <div class="ur-section-card">
        <h3 class="ur-section-title">📋 Riwayat Keputusan &amp; Akses Terkelola (${decisionHistory.length})</h3>
        ${decisionHistory.length === 0 ? `
          <div class="ur-state-box">Belum ada riwayat keputusan permintaan atau izin khusus pada ${escapeHtml(def.universeName)}.</div>
        ` : `
          <div class="ur-visitors-list">
            ${decisionHistory.map(g => {
              const origin = getCharacterOriginUniverse(g.visitorUid) || getCharacterOriginUniverse(g.visitorChar);
              const stMs = toMillisSafe(g.startsAt);
              const expMs = toMillisSafe(g.expiresAt);
              const isSched = Boolean(stMs !== null && now < stMs);
              const isExp = Boolean(expMs !== null && now >= expMs);
              const allowedCount = Array.isArray(g.allowedFeatures) ? g.allowedFeatures.length : 0;
              return `
                <div class="ur-visitor-row" data-hist-uid="${escapeHtml(g.visitorUid)}">
                  <div class="ur-visitor-row-top">
                    <div>
                      <strong style="color:#fff;">${escapeHtml(g.visitorName || g.visitorChar)}</strong>
                      <span class="ur-muted" style="margin-left:0.35rem;">(${escapeHtml(origin ? `${origin.symbol} ${origin.universeName}` : g.visitorChar)})</span>
                      <span style="margin-left:0.45rem;">${accessLevelBadge(g.accessLevel, g.status, isExp, isSched)}</span>
                      <div class="ur-muted" style="margin-top:0.2rem;">
                        UID: <code>${escapeHtml(g.visitorUid)}</code> · Fitur aktif: ${allowedCount}/${def.features.length} · Berlaku: ${escapeHtml(formatValidityWindow(g))} · Diperbarui: ${escapeHtml(formatDateTimeId(toMillisSafe(g.updatedAt)))}
                      </div>
                      ${g.ownerNote ? `<div class="ur-muted" style="color:#cbd5e1;">Catatan pemilik: "${escapeHtml(g.ownerNote)}"</div>` : ''}
                      ${pendingRevokeConfirmUid === g.visitorUid ? `
                        <div class="ur-feedback-banner visible error" style="margin-top:0.5rem; display:flex; align-items:center; justify-content:space-between; gap:0.5rem; flex-wrap:wrap;">
                          <span>Yakin cabut akses <strong>${escapeHtml(g.visitorName || g.visitorChar)}</strong> dari ${escapeHtml(def.universeName)}?</span>
                          <span style="display:flex; gap:0.4rem;">
                            <button type="button" class="ur-btn danger btn-ur-confirm-revoke" data-uid="${escapeHtml(g.visitorUid)}">Ya, Cabut Sekarang</button>
                            <button type="button" class="ur-btn btn-ur-cancel-revoke">Batal</button>
                          </span>
                        </div>
                      ` : ''}
                    </div>
                    <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
                      <button type="button" class="ur-btn btn-ur-req-custom" data-uid="${escapeHtml(g.visitorUid)}">⚙ Ubah Izin</button>
                      ${g.status === GRANT_STATUS.APPROVED ? `<button type="button" class="ur-btn danger btn-ur-decision-revoke" data-uid="${escapeHtml(g.visitorUid)}">🚫 Cabut</button>` : ''}
                      <button type="button" class="ur-btn btn-ur-decision-reset" data-uid="${escapeHtml(g.visitorUid)}">↺ Reset</button>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `;

    let chosenMode = mode;
    body.querySelectorAll('.ur-mode-option').forEach(btn => {
      btn.addEventListener('click', () => {
        chosenMode = btn.getAttribute('data-ur-mode');
        draftModeChoice = chosenMode;
        body.querySelectorAll('.ur-mode-option').forEach(b => b.classList.toggle('selected', b === btn));
        const box = body.querySelector('#ur-default-limited-box');
        if (box) box.style.display = chosenMode === ACCESS_MODES.LIMITED_ACCESS ? 'flex' : 'none';
      });
    });

    body.querySelector('#ur-welcome-note')?.addEventListener('input', (e) => {
      draftWelcomeNote = e.target.value;
    });

    body.querySelectorAll('.ur-def-tri-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-feat-key');
        const perm = btn.getAttribute('data-perm');
        if (!key || !perm) return;
        defaultLimitedPerms[key] = perm;
        draftDefaultLimitedPerms = { ...defaultLimitedPerms };
        const group = btn.closest('.ur-tristate-group');
        group?.querySelectorAll('.ur-def-tri-btn').forEach(b => b.classList.toggle('active', b === btn));
      });
    });

    const saveCfgBtn = body.querySelector('#btn-ur-save-config');
    saveCfgBtn?.addEventListener('click', async () => {
      if (!chosenMode) {
        showConsoleFeedback('⚠️ Pilih salah satu mode masuk universe terlebih dahulu sebelum menyimpan.', 'error');
        return;
      }
      const wasAlreadyConfigured = Boolean(ownerConfigState?.isConfigured);
      const welcomeNote = body.querySelector('#ur-welcome-note')?.value || '';
      draftWelcomeNote = welcomeNote;
      isMutatingOwnerConsole = true;
      if (saveCfgBtn) {
        saveCfgBtn.disabled = true;
        saveCfgBtn.textContent = '⏳ Menyimpan ke Firestore...';
      }
      try {
        ownerConfigState = await saveUniverseAccessConfig(currentOwnerUniverseId, {
          defaultMode: chosenMode,
          defaultFeaturePermissions: chosenMode === ACCESS_MODES.LIMITED_ACCESS ? defaultLimitedPerms : {},
          welcomeNote
        });
        draftModeChoice = ownerConfigState.defaultMode;
        draftWelcomeNote = ownerConfigState.welcomeNote || '';
        draftDefaultLimitedPerms = buildDefaultLimitedPermissions(def.universeId, ownerConfigState.defaultFeaturePermissions);
        ownerSectionErrors.config = null;
        renderOwnerConsoleBody();
        const modeTitle = defaultModeLabel(ownerConfigState.defaultMode);
        showConsoleFeedback(
          wasAlreadyConfigured
            ? `✅ Pengaturan mode berhasil diperbarui (${def.universeName} → ${modeTitle}).`
            : `✅ Mode universe berhasil disimpan (${def.universeName} → ${modeTitle}).`,
          'success'
        );
      } catch (err) {
        showConsoleFeedback(
          `❌ Gagal menyimpan mode universe. ${formatUniverseRulesError(err)} Silakan coba lagi.`,
          'error'
        );
      } finally {
        isMutatingOwnerConsole = false;
        if (saveCfgBtn && document.body.contains(saveCfgBtn)) {
          saveCfgBtn.disabled = false;
          saveCfgBtn.textContent = '💾 Simpan Mode Universe';
        }
      }
    });

    body.querySelectorAll('.btn-ur-req-approve').forEach(btn => {
      btn.addEventListener('click', async () => {
        const uid = btn.getAttribute('data-uid');
        isMutatingOwnerConsole = true;
        btn.disabled = true;
        btn.textContent = '⏳ Menyetujui...';
        try {
          const allPerms = buildFeaturePermissionsMap(def.universeId, {}, FEATURE_PERMISSIONS.ALLOWED);
          const saved = await saveVisitorGrant(currentOwnerUniverseId, uid, {
            status: GRANT_STATUS.APPROVED,
            accessLevel: ACCESS_LEVELS.FULL_ACCESS,
            allowedFeatures: def.features.map(f => f.key),
            featurePermissions: allPerms
          });
          ownerGrantsMap.set(uid, saved);
          ownerSectionErrors.grants = null;
          draftVisitorPerms = null;
          updateCountsBadges();
          renderOwnerConsoleBody();
          showConsoleFeedback(`✅ Izin pengunjung berhasil disimpan — permintaan ${saved?.visitorName || uid} disetujui (Full Access).`, 'success');
        } catch (err) {
          if (document.body.contains(btn)) {
            btn.disabled = false;
            btn.textContent = '✓ Setujui (Full)';
          }
          showConsoleFeedback(`❌ Gagal menyimpan izin pengunjung. ${formatUniverseRulesError(err)}`, 'error');
        } finally {
          isMutatingOwnerConsole = false;
        }
      });
    });

    body.querySelectorAll('.btn-ur-req-custom').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedVisitorUid = btn.getAttribute('data-uid');
        draftVisitorPerms = null;
        activeTab = 'visitors';
        ownerBackdrop.querySelectorAll('.ur-tab-btn').forEach(b => b.classList.toggle('active', b.getAttribute('data-ur-tab') === 'visitors'));
        renderOwnerConsoleBody();
      });
    });

    body.querySelectorAll('.btn-ur-req-reject').forEach(btn => {
      btn.addEventListener('click', async () => {
        const uid = btn.getAttribute('data-uid');
        isMutatingOwnerConsole = true;
        btn.disabled = true;
        btn.textContent = '⏳ Menolak...';
        try {
          const saved = await saveVisitorGrant(currentOwnerUniverseId, uid, {
            status: GRANT_STATUS.REJECTED,
            accessLevel: ACCESS_LEVELS.NO_ACCESS,
            allowedFeatures: [],
            ownerNote: 'Permintaan belum disetujui saat ini.'
          });
          ownerGrantsMap.set(uid, saved);
          ownerSectionErrors.grants = null;
          draftVisitorPerms = null;
          updateCountsBadges();
          renderOwnerConsoleBody();
          showConsoleFeedback(`✅ Permintaan akses ${saved?.visitorName || uid} telah ditolak.`, 'success');
        } catch (err) {
          if (document.body.contains(btn)) {
            btn.disabled = false;
            btn.textContent = '✕ Tolak';
          }
          showConsoleFeedback(`❌ Gagal menolak permintaan akses. ${formatUniverseRulesError(err)}`, 'error');
        } finally {
          isMutatingOwnerConsole = false;
        }
      });
    });

    body.querySelectorAll('.btn-ur-decision-revoke').forEach(btn => {
      btn.addEventListener('click', () => {
        pendingRevokeConfirmUid = btn.getAttribute('data-uid');
        renderOwnerConsoleBody();
      });
    });

    body.querySelector('.btn-ur-cancel-revoke')?.addEventListener('click', () => {
      pendingRevokeConfirmUid = null;
      renderOwnerConsoleBody();
    });

    body.querySelectorAll('.btn-ur-confirm-revoke').forEach(btn => {
      btn.addEventListener('click', async () => {
        const uid = btn.getAttribute('data-uid');
        isMutatingOwnerConsole = true;
        btn.disabled = true;
        btn.textContent = '⏳ Mencabut...';
        try {
          const saved = await revokeVisitorAccess(currentOwnerUniverseId, uid, 'Akses dicabut oleh pemilik universe.');
          pendingRevokeConfirmUid = null;
          ownerGrantsMap.set(uid, saved);
          ownerVisitsList = await listUniverseVisitHistory(currentOwnerUniverseId).catch(() => ownerVisitsList);
          updateCountsBadges();
          const revTs = formatDateTimeId(toMillisSafe(saved?.revokedAt) || getServerNowMs());
          renderOwnerConsoleBody();
          showConsoleFeedback(`✅ Akses pengunjung berhasil dicabut (${saved?.visitorName || uid} · ${revTs}).`, 'success');
        } catch (err) {
          if (document.body.contains(btn)) {
            btn.disabled = false;
            btn.textContent = 'Ya, Cabut Sekarang';
          }
          showConsoleFeedback(`❌ Gagal mencabut akses pengunjung. ${formatUniverseRulesError(err)}`, 'error');
        } finally {
          isMutatingOwnerConsole = false;
        }
      });
    });

    body.querySelectorAll('.btn-ur-decision-reset').forEach(btn => {
      btn.addEventListener('click', async () => {
        const uid = btn.getAttribute('data-uid');
        isMutatingOwnerConsole = true;
        btn.disabled = true;
        btn.textContent = '⏳ Mereset...';
        try {
          await resetVisitorGrantToDefault(currentOwnerUniverseId, uid);
          ownerGrantsMap.delete(uid);
          draftVisitorPerms = null;
          updateCountsBadges();
          renderOwnerConsoleBody();
          showConsoleFeedback('✅ Izin pengunjung berhasil dikembalikan ke mode default universe.', 'success');
        } catch (err) {
          if (document.body.contains(btn)) {
            btn.disabled = false;
            btn.textContent = '↺ Reset';
          }
          showConsoleFeedback(`❌ Gagal mereset izin pengunjung. ${formatUniverseRulesError(err)}`, 'error');
        } finally {
          isMutatingOwnerConsole = false;
        }
      });
    });
  }

  function inferAccessLevelFromPermMap(featList, permMap) {
    const perms = featList.map(f => permMap[f.key] || FEATURE_PERMISSIONS.DENIED);
    const anyAllowed = perms.some(p => p === FEATURE_PERMISSIONS.ALLOWED);
    const anyView = perms.some(p => p === FEATURE_PERMISSIONS.VIEW_ONLY);
    const allAllowed = perms.every(p => p === FEATURE_PERMISSIONS.ALLOWED);
    const allDenied = perms.every(p => p === FEATURE_PERMISSIONS.DENIED);
    if (allDenied) return ACCESS_LEVELS.NO_ACCESS;
    if (allAllowed) return ACCESS_LEVELS.FULL_ACCESS;
    if (!anyAllowed && anyView) return ACCESS_LEVELS.VIEW_ONLY;
    return ACCESS_LEVELS.LIMITED_ACCESS;
  }

  function renderVisitorsTab(body, def) {
    const candidates = getCanonicalVisitorCandidates(def.universeId);
    if (!selectedVisitorUid && candidates.length > 0) {
      selectedVisitorUid = candidates[0].uid;
    }
    const features = getUniverseFeatures(def.universeId);
    const activeCandidate = candidates.find(c => c.uid === selectedVisitorUid) || candidates[0];
    const currentGrant = activeCandidate ? ownerGrantsMap.get(activeCandidate.uid) : null;
    const now = getServerNowMs();
    const stMs = toMillisSafe(currentGrant?.startsAt);
    const expMs = toMillisSafe(currentGrant?.expiresAt);
    const isSched = Boolean(stMs !== null && now < stMs);
    const isExp = Boolean(expMs !== null && now >= expMs);
    const hasCustomSchedule = Boolean(stMs !== null || (expMs !== null && currentGrant?.isTemporary));

    const effectiveDefaultMode = ownerConfigState?.defaultMode || ACCESS_MODES.OPEN_FRIENDS;

    if (activeCandidate && (draftVisitorUid !== activeCandidate.uid || !draftVisitorPerms)) {
      draftVisitorUid = activeCandidate.uid;
      draftVisitorDuration = hasCustomSchedule ? 'custom' : 'permanent';
      draftVisitorStart = toLocalDateTimeInputValue(stMs);
      draftVisitorEnd = toLocalDateTimeInputValue(expMs);
      draftVisitorOwnerNote = currentGrant?.ownerNote || '';
      const evalSim = evaluateUniverseAccess({
        universeId: def.universeId,
        actor: { uid: activeCandidate.uid },
        config: ownerConfigState,
        grant: currentGrant && currentGrant.status === GRANT_STATUS.APPROVED ? currentGrant : null,
        nowMs: now
      });
      if (currentGrant && currentGrant.status === GRANT_STATUS.APPROVED) {
        draftVisitorPerms = buildFeaturePermissionsMap(def.universeId, evalSim.featurePermissions || {}, FEATURE_PERMISSIONS.DENIED);
      } else if (currentGrant && (currentGrant.status === GRANT_STATUS.REVOKED || currentGrant.status === GRANT_STATUS.REJECTED || currentGrant.accessLevel === ACCESS_LEVELS.NO_ACCESS)) {
        draftVisitorPerms = buildFeaturePermissionsMap(def.universeId, {}, FEATURE_PERMISSIONS.DENIED);
      } else if (effectiveDefaultMode === ACCESS_MODES.LIMITED_ACCESS) {
        draftVisitorPerms = buildDefaultLimitedPermissions(def.universeId, ownerConfigState?.defaultFeaturePermissions);
      } else if (effectiveDefaultMode === ACCESS_MODES.OPEN_FRIENDS) {
        draftVisitorPerms = buildFeaturePermissionsMap(def.universeId, {}, FEATURE_PERMISSIONS.ALLOWED);
      } else {
        draftVisitorPerms = buildFeaturePermissionsMap(def.universeId, {}, FEATURE_PERMISSIONS.DENIED);
      }
    }

    const permMap = draftVisitorPerms || buildFeaturePermissionsMap(def.universeId, {}, FEATURE_PERMISSIONS.DENIED);
    const inferredLevel = inferAccessLevelFromPermMap(features, permMap);
    const allowedCnt = features.filter(f => permMap[f.key] === FEATURE_PERMISSIONS.ALLOWED).length;
    const viewOnlyCnt = features.filter(f => permMap[f.key] === FEATURE_PERMISSIONS.VIEW_ONLY).length;
    const deniedCnt = features.filter(f => permMap[f.key] === FEATURE_PERMISSIONS.DENIED).length;
    const grantsErr = ownerSectionErrors.grants;
    const cfgErr = ownerSectionErrors.config;
    const grantsPermDenied = Boolean(grantsErr && (/permission/i.test(grantsErr?.code || '') || /permission/i.test(grantsErr?.message || '')));

    const visitorsStatusBanner = grantsErr
      ? `<div class="ur-feedback-banner visible error">❌ Izin gagal dimuat: ${escapeHtml(formatUniverseRulesError(grantsErr))}${grantsPermDenied ? ' Pastikan Firestore Security Rules terbaru sudah di-deploy ke project Firebase aktif.' : ''}</div>`
      : (cfgErr
        ? `<div class="ur-feedback-banner visible error">❌ Mode default universe gagal dimuat: ${escapeHtml(formatUniverseRulesError(cfgErr))}</div>`
        : (!ownerConfigState?.isConfigured
          ? `<div class="ur-feedback-banner visible info ur-inline-default-bar">
               <span class="ur-feedback-text">ℹ️ Mode default <strong>${escapeHtml(def.universeName)}</strong> saat ini memakai bawaan (<strong>${escapeHtml(defaultModeLabel(effectiveDefaultMode))}</strong>) dan belum disimpan ke Firestore. Kamu tetap bisa langsung mengatur izin khusus di bawah, atau simpan mode default sekarang.</span>
               <button type="button" class="ur-btn primary" id="btn-ur-quick-save-default">💾 Simpan Mode Default</button>
             </div>`
          : ''));

    body.innerHTML = `
      ${visitorsStatusBanner}
      <div class="ur-section-card">
        <h3 class="ur-section-title">Pilih Sahabat OLU (${candidates.length} Akun Terverifikasi)</h3>
        <div class="ur-visitors-list">
          ${candidates.map(c => {
            const g = ownerGrantsMap.get(c.uid);
            const gStMs = toMillisSafe(g?.startsAt);
            const gExpMs = toMillisSafe(g?.expiresAt);
            const gSched = Boolean(gStMs !== null && now < gStMs);
            const gExp = Boolean(gExpMs !== null && now >= gExpMs);
            let badgeHtml = '';
            if (grantsErr) {
              badgeHtml = `<span class="ur-badge denied">⚠️ Izin Gagal Dimuat</span>`;
            } else if (g) {
              badgeHtml = accessLevelBadge(g.accessLevel, g.status, gExp, gSched);
            } else if (cfgErr) {
              badgeHtml = `<span class="ur-badge denied">⚠️ Mode Gagal Dimuat</span>`;
            } else {
              const cls = effectiveDefaultMode === ACCESS_MODES.OPEN_FRIENDS ? 'full' : (effectiveDefaultMode === ACCESS_MODES.LIMITED_ACCESS ? 'limited' : 'noaccess');
              badgeHtml = `<span class="ur-badge ${cls}">Mode Default: ${escapeHtml(defaultModeLabel(effectiveDefaultMode))}</span>`;
            }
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
          <h3 class="ur-section-title">Pengaturan Izin Per-Fitur — ${escapeHtml(activeCandidate.name)} (${escapeHtml(activeCandidate.universe)})</h3>

          <div class="ur-preset-bar">
            <span class="ur-muted" style="margin-right:0.25rem;">Preset Cepat:</span>
            <button type="button" class="ur-btn success btn-ur-preset" data-preset="full">✦ Full Access</button>
            <button type="button" class="ur-btn btn-ur-preset" data-preset="limited">🔑 Limited Access</button>
            <button type="button" class="ur-btn btn-ur-preset" data-preset="view_only">👁️ View Only</button>
            <button type="button" class="ur-btn danger btn-ur-preset" data-preset="none">🚫 Tolak Semua</button>
          </div>

          <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:0.75rem;">
            <div>
              <label class="ur-muted" for="ur-grant-level" style="display:block; margin-bottom:0.35rem;">Ringkasan Level (Otomatis / Preset):</label>
              <select class="ur-select" id="ur-grant-level">
                <option value="${ACCESS_LEVELS.FULL_ACCESS}" ${inferredLevel === ACCESS_LEVELS.FULL_ACCESS ? 'selected' : ''}>Full Access — Semua fitur diizinkan</option>
                <option value="${ACCESS_LEVELS.LIMITED_ACCESS}" ${inferredLevel === ACCESS_LEVELS.LIMITED_ACCESS ? 'selected' : ''}>Limited Access — Kombinasi izin per fitur</option>
                <option value="${ACCESS_LEVELS.VIEW_ONLY}" ${inferredLevel === ACCESS_LEVELS.VIEW_ONLY ? 'selected' : ''}>View Only — Hanya melihat</option>
                <option value="${ACCESS_LEVELS.NO_ACCESS}" ${inferredLevel === ACCESS_LEVELS.NO_ACCESS ? 'selected' : ''}>No Access — Tidak boleh masuk</option>
              </select>
            </div>
            <div>
              <label class="ur-muted" for="ur-grant-duration" style="display:block; margin-bottom:0.35rem;">Masa Berlaku Akses:</label>
              <select class="ur-select" id="ur-grant-duration">
                <option value="permanent" ${draftVisitorDuration === 'permanent' ? 'selected' : ''}>Tanpa Batas Waktu (Sampai dicabut)</option>
                <option value="15m" ${draftVisitorDuration === '15m' ? 'selected' : ''}>Durasi — 15 Menit</option>
                <option value="1h" ${draftVisitorDuration === '1h' ? 'selected' : ''}>Durasi — 1 Jam</option>
                <option value="24h" ${draftVisitorDuration === '24h' ? 'selected' : ''}>Durasi — 24 Jam</option>
                <option value="7d" ${draftVisitorDuration === '7d' ? 'selected' : ''}>Durasi — 7 Hari</option>
                <option value="custom" ${draftVisitorDuration === 'custom' ? 'selected' : ''}>Jadwal / Tanggal &amp; Waktu Mulai–Berakhir</option>
              </select>
            </div>
          </div>

          <div id="ur-custom-schedule-box" style="display:${draftVisitorDuration === 'custom' ? 'grid' : 'none'}; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:0.75rem; padding:0.7rem; border-radius:10px; background:rgba(168,85,247,0.08); border:1px solid rgba(196,181,253,0.2);">
            <div>
              <label class="ur-muted" for="ur-grant-start" style="display:block; margin-bottom:0.3rem;">Tanggal &amp; Waktu Mulai (Opsional):</label>
              <input type="datetime-local" class="ur-input" id="ur-grant-start" value="${escapeHtml(draftVisitorStart)}">
            </div>
            <div>
              <label class="ur-muted" for="ur-grant-end" style="display:block; margin-bottom:0.3rem;">Tanggal &amp; Waktu Berakhir:</label>
              <input type="datetime-local" class="ur-input" id="ur-grant-end" value="${escapeHtml(draftVisitorEnd)}">
            </div>
          </div>

          <div>
            <p class="ur-muted" id="ur-feature-perm-summary" style="margin-bottom:0.55rem;">
              Kontrol Per Fitur <strong>${escapeHtml(def.universeName)}</strong> (${features.length} fitur):
              <span style="color:#6ee7b7; font-weight:700;">${allowedCnt} Diizinkan</span> ·
              <span style="color:#7dd3fc; font-weight:700;">${viewOnlyCnt} Hanya Melihat</span> ·
              <span style="color:#fda4af; font-weight:700;">${deniedCnt} Ditolak</span>
            </p>
            <div class="ur-per-feature-list" id="ur-features-tristate-grid">
              ${features.map(f => renderTriStateRow(f, permMap[f.key], 'ur-tri-btn')).join('')}
            </div>
          </div>

          <div>
            <label class="ur-muted" for="ur-owner-note" style="display:block; margin-bottom:0.35rem;">Catatan Pemilik (ditampilkan ke pengunjung bila akses ditolak/dicabut/dibatasi):</label>
            <input type="text" class="ur-input" id="ur-owner-note" maxlength="300" placeholder="Opsional..." value="${escapeHtml(draftVisitorOwnerNote)}">
          </div>

          <div id="ur-visitor-revoke-confirm-box" style="display:${pendingRevokeConfirmUid === activeCandidate.uid ? 'flex' : 'none'}; align-items:center; justify-content:space-between; gap:0.6rem; flex-wrap:wrap;" class="ur-feedback-banner visible error">
            <span>Konfirmasi: cabut akses <strong>${escapeHtml(activeCandidate.name)}</strong> dari ${escapeHtml(def.universeName)}? Pengunjung tidak akan bisa masuk &amp; sesi aktifnya dihentikan.</span>
            <span style="display:flex; gap:0.45rem;">
              <button type="button" class="ur-btn danger" id="btn-ur-confirm-revoke-visitor">Ya, Cabut Akses</button>
              <button type="button" class="ur-btn" id="btn-ur-cancel-revoke-visitor">Batal</button>
            </span>
          </div>

          <div style="display:flex; justify-content:space-between; gap:0.65rem; flex-wrap:wrap;">
            <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
              <button type="button" class="ur-btn danger" id="btn-ur-revoke-visitor">🚫 Cabut Semua Akses</button>
              <button type="button" class="ur-btn" id="btn-ur-reset-visitor">↺ Reset ke Default</button>
            </div>
            <button type="button" class="ur-btn primary" id="btn-ur-save-visitor">💾 Simpan Izin ${escapeHtml(activeCandidate.name)}</button>
          </div>
        </div>
      ` : ''}
    `;

    body.querySelector('#btn-ur-quick-save-default')?.addEventListener('click', async (e) => {
      const quickBtn = e.currentTarget;
      isMutatingOwnerConsole = true;
      if (quickBtn) {
        quickBtn.disabled = true;
        quickBtn.textContent = '⏳ Menyimpan...';
      }
      try {
        const modeToPersist = draftModeChoice || effectiveDefaultMode;
        ownerConfigState = await saveUniverseAccessConfig(def.universeId, {
          defaultMode: modeToPersist,
          defaultFeaturePermissions: modeToPersist === ACCESS_MODES.LIMITED_ACCESS
            ? (draftDefaultLimitedPerms || buildDefaultLimitedPermissions(def.universeId))
            : {},
          welcomeNote: draftWelcomeNote !== null ? draftWelcomeNote : (ownerConfigState?.welcomeNote || '')
        });
        draftModeChoice = ownerConfigState.defaultMode;
        ownerSectionErrors.config = null;
        renderOwnerConsoleBody();
        showConsoleFeedback(`✅ Mode universe berhasil disimpan (${def.universeName} → ${defaultModeLabel(ownerConfigState.defaultMode)}).`, 'success');
      } catch (err) {
        if (quickBtn && document.body.contains(quickBtn)) {
          quickBtn.disabled = false;
          quickBtn.textContent = '💾 Simpan Mode Default';
        }
        showConsoleFeedback(`❌ Gagal menyimpan mode universe. ${formatUniverseRulesError(err)} Silakan coba lagi.`, 'error');
      } finally {
        isMutatingOwnerConsole = false;
      }
    });

    body.querySelectorAll('.btn-ur-select-visitor').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedVisitorUid = btn.getAttribute('data-uid');
        draftVisitorPerms = null;
        pendingRevokeConfirmUid = null;
        renderOwnerConsoleBody();
      });
    });

    const syncSummaryAndLevel = () => {
      const nextLevel = inferAccessLevelFromPermMap(features, draftVisitorPerms);
      const levelSel = body.querySelector('#ur-grant-level');
      if (levelSel) levelSel.value = nextLevel;
      const a = features.filter(f => draftVisitorPerms[f.key] === FEATURE_PERMISSIONS.ALLOWED).length;
      const v = features.filter(f => draftVisitorPerms[f.key] === FEATURE_PERMISSIONS.VIEW_ONLY).length;
      const d = features.filter(f => draftVisitorPerms[f.key] === FEATURE_PERMISSIONS.DENIED).length;
      const sumEl = body.querySelector('#ur-feature-perm-summary');
      if (sumEl) {
        sumEl.innerHTML = `Kontrol Per Fitur <strong>${escapeHtml(def.universeName)}</strong> (${features.length} fitur): <span style="color:#6ee7b7; font-weight:700;">${a} Diizinkan</span> · <span style="color:#7dd3fc; font-weight:700;">${v} Hanya Melihat</span> · <span style="color:#fda4af; font-weight:700;">${d} Ditolak</span>`;
      }
    };

    const applyPresetToGrid = (preset) => {
      if (preset === 'full' || preset === ACCESS_LEVELS.FULL_ACCESS) {
        draftVisitorPerms = buildFeaturePermissionsMap(def.universeId, {}, FEATURE_PERMISSIONS.ALLOWED);
      } else if (preset === 'view_only' || preset === ACCESS_LEVELS.VIEW_ONLY) {
        draftVisitorPerms = buildFeaturePermissionsMap(def.universeId, {}, FEATURE_PERMISSIONS.VIEW_ONLY);
      } else if (preset === 'limited' || preset === ACCESS_LEVELS.LIMITED_ACCESS) {
        draftVisitorPerms = buildDefaultLimitedPermissions(def.universeId);
      } else {
        draftVisitorPerms = buildFeaturePermissionsMap(def.universeId, {}, FEATURE_PERMISSIONS.DENIED);
      }
      renderOwnerConsoleBody();
    };

    body.querySelectorAll('.btn-ur-preset').forEach(btn => {
      btn.addEventListener('click', () => {
        applyPresetToGrid(btn.getAttribute('data-preset'));
      });
    });

    body.querySelector('#ur-grant-level')?.addEventListener('change', (e) => {
      applyPresetToGrid(e.target.value);
    });

    body.querySelectorAll('.ur-tri-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-feat-key');
        const perm = btn.getAttribute('data-perm');
        if (!key || !perm || !draftVisitorPerms) return;
        draftVisitorPerms[key] = perm;
        const group = btn.closest('.ur-tristate-group');
        group?.querySelectorAll('.ur-tri-btn').forEach(b => b.classList.toggle('active', b === btn));
        syncSummaryAndLevel();
      });
    });

    body.querySelector('#ur-grant-duration')?.addEventListener('change', (e) => {
      draftVisitorDuration = e.target.value || 'permanent';
      const box = body.querySelector('#ur-custom-schedule-box');
      if (box) box.style.display = draftVisitorDuration === 'custom' ? 'grid' : 'none';
    });

    body.querySelector('#ur-grant-start')?.addEventListener('input', (e) => {
      draftVisitorStart = e.target.value || '';
    });

    body.querySelector('#ur-grant-end')?.addEventListener('input', (e) => {
      draftVisitorEnd = e.target.value || '';
    });

    body.querySelector('#ur-owner-note')?.addEventListener('input', (e) => {
      draftVisitorOwnerNote = e.target.value || '';
    });

    body.querySelector('#btn-ur-save-visitor')?.addEventListener('click', async () => {
      if (!activeCandidate) return;
      const saveBtn = body.querySelector('#btn-ur-save-visitor');
      const finalPerms = { ...(draftVisitorPerms || {}) };
      const finalLevel = inferAccessLevelFromPermMap(features, finalPerms);
      const allowedList = features
        .filter(f => finalPerms[f.key] !== FEATURE_PERMISSIONS.DENIED)
        .map(f => f.key);
      const durChoice = body.querySelector('#ur-grant-duration')?.value || 'permanent';
      const ownerNote = body.querySelector('#ur-owner-note')?.value || '';
      draftVisitorDuration = durChoice;
      draftVisitorOwnerNote = ownerNote;

      let isTemporary = false;
      let startsAt = null;
      let expiresAt = null;
      const nowTick = getServerNowMs();
      if (durChoice === '15m') { isTemporary = true; expiresAt = nowTick + 15 * 60 * 1000; }
      else if (durChoice === '1h') { isTemporary = true; expiresAt = nowTick + 60 * 60 * 1000; }
      else if (durChoice === '24h') { isTemporary = true; expiresAt = nowTick + 24 * 60 * 60 * 1000; }
      else if (durChoice === '7d') { isTemporary = true; expiresAt = nowTick + 7 * 24 * 60 * 60 * 1000; }
      else if (durChoice === 'custom') {
        const rawStart = body.querySelector('#ur-grant-start')?.value || '';
        const rawEnd = body.querySelector('#ur-grant-end')?.value || '';
        draftVisitorStart = rawStart;
        draftVisitorEnd = rawEnd;
        if (rawStart) {
          const parsedStart = Date.parse(rawStart);
          if (!Number.isFinite(parsedStart)) {
            showConsoleFeedback('❌ Gagal menyimpan izin pengunjung. Data tidak valid: format tanggal/waktu mulai salah.', 'error');
            return;
          }
          startsAt = parsedStart;
        }
        if (rawEnd) {
          const parsedEnd = Date.parse(rawEnd);
          if (!Number.isFinite(parsedEnd)) {
            showConsoleFeedback('❌ Gagal menyimpan izin pengunjung. Data tidak valid: format tanggal/waktu berakhir salah.', 'error');
            return;
          }
          expiresAt = parsedEnd;
        }
        if (!startsAt && !expiresAt) {
          showConsoleFeedback('❌ Gagal menyimpan izin pengunjung. Data tidak valid: isi minimal tanggal mulai atau tanggal berakhir untuk jadwal custom.', 'error');
          return;
        }
        if (startsAt && expiresAt && expiresAt <= startsAt) {
          showConsoleFeedback('❌ Gagal menyimpan izin pengunjung. Data tidak valid: waktu berakhir harus lebih lambat daripada waktu mulai.', 'error');
          return;
        }
        if (expiresAt && expiresAt <= nowTick) {
          showConsoleFeedback('❌ Gagal menyimpan izin pengunjung. Data tidak valid: waktu berakhir masa berlaku harus lebih lambat daripada waktu saat ini.', 'error');
          return;
        }
        isTemporary = true;
      }

      const wasExistingApproved = Boolean(currentGrant && currentGrant.status === GRANT_STATUS.APPROVED);
      isMutatingOwnerConsole = true;
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = '⏳ Menyimpan ke Firestore...';
      }

      try {
        const saved = await saveVisitorGrant(def.universeId, activeCandidate.uid, {
          status: finalLevel === ACCESS_LEVELS.NO_ACCESS ? GRANT_STATUS.REVOKED : GRANT_STATUS.APPROVED,
          accessLevel: finalLevel,
          allowedFeatures: allowedList,
          featurePermissions: finalPerms,
          isTemporary,
          startsAt,
          expiresAt,
          ownerNote
        });
        ownerGrantsMap.set(activeCandidate.uid, saved);
        ownerSectionErrors.grants = null;
        draftVisitorPerms = null;
        pendingRevokeConfirmUid = null;
        updateCountsBadges();
        const savedAtStr = formatDateTimeId(toMillisSafe(saved?.updatedAt) || getServerNowMs());
        const statusSummary = saved?.status === GRANT_STATUS.REVOKED
          ? 'Dicabut / Tidak Diizinkan'
          : (finalLevel === ACCESS_LEVELS.FULL_ACCESS ? 'Diizinkan (Full Access)' : (finalLevel === ACCESS_LEVELS.VIEW_ONLY ? 'Diizinkan (View Only)' : 'Diizinkan (Limited Access)'));
        const headline = wasExistingApproved && saved?.status === GRANT_STATUS.APPROVED
          ? '✅ Izin fitur berhasil diperbarui.'
          : '✅ Izin pengunjung berhasil disimpan.';
        const summaryMsg = `${headline} ${activeCandidate.name} (${def.universeName}) · ${statusSummary} · Berlaku: ${formatValidityWindow(saved)} · Fitur: ${allowedList.length}/${features.length} · ${savedAtStr}`;
        renderOwnerConsoleBody();
        showConsoleFeedback(summaryMsg, 'success');
      } catch (err) {
        if (saveBtn && document.body.contains(saveBtn)) {
          saveBtn.disabled = false;
          saveBtn.textContent = `💾 Simpan Izin ${activeCandidate.name}`;
        }
        const failHeadline = wasExistingApproved ? 'Gagal memperbarui izin fitur.' : 'Gagal menyimpan izin pengunjung.';
        showConsoleFeedback(`❌ ${failHeadline} ${formatUniverseRulesError(err)}`, 'error');
      } finally {
        isMutatingOwnerConsole = false;
      }
    });

    body.querySelector('#btn-ur-reset-visitor')?.addEventListener('click', async (e) => {
      if (!activeCandidate) return;
      const resetBtn = e.currentTarget;
      isMutatingOwnerConsole = true;
      if (resetBtn) {
        resetBtn.disabled = true;
        resetBtn.textContent = '⏳ Mereset...';
      }
      try {
        await resetVisitorGrantToDefault(def.universeId, activeCandidate.uid);
        ownerGrantsMap.delete(activeCandidate.uid);
        draftVisitorPerms = null;
        updateCountsBadges();
        renderOwnerConsoleBody();
        showConsoleFeedback(`✅ Izin pengunjung ${activeCandidate.name} berhasil dikembalikan ke mode default ${def.universeName}.`, 'success');
      } catch (err) {
        if (resetBtn && document.body.contains(resetBtn)) {
          resetBtn.disabled = false;
          resetBtn.textContent = '↺ Reset ke Default';
        }
        showConsoleFeedback(`❌ Gagal mereset izin pengunjung. ${formatUniverseRulesError(err)}`, 'error');
      } finally {
        isMutatingOwnerConsole = false;
      }
    });

    body.querySelector('#btn-ur-revoke-visitor')?.addEventListener('click', () => {
      if (!activeCandidate) return;
      pendingRevokeConfirmUid = activeCandidate.uid;
      renderOwnerConsoleBody();
    });

    body.querySelector('#btn-ur-cancel-revoke-visitor')?.addEventListener('click', () => {
      pendingRevokeConfirmUid = null;
      renderOwnerConsoleBody();
    });

    body.querySelector('#btn-ur-confirm-revoke-visitor')?.addEventListener('click', async (e) => {
      if (!activeCandidate) return;
      const revBtn = e.currentTarget;
      isMutatingOwnerConsole = true;
      if (revBtn) {
        revBtn.disabled = true;
        revBtn.textContent = '⏳ Mencabut...';
      }
      try {
        const ownerNote = body.querySelector('#ur-owner-note')?.value || 'Akses dicabut oleh pemilik universe.';
        const saved = await revokeVisitorAccess(def.universeId, activeCandidate.uid, ownerNote);
        ownerGrantsMap.set(activeCandidate.uid, saved);
        ownerSectionErrors.grants = null;
        ownerVisitsList = await listUniverseVisitHistory(def.universeId).catch(() => ownerVisitsList);
        draftVisitorPerms = null;
        pendingRevokeConfirmUid = null;
        updateCountsBadges();
        const revTs = formatDateTimeId(toMillisSafe(saved?.revokedAt) || getServerNowMs());
        renderOwnerConsoleBody();
        showConsoleFeedback(`✅ Akses pengunjung berhasil dicabut (${activeCandidate.name} · ${revTs}).`, 'success');
      } catch (err) {
        if (revBtn && document.body.contains(revBtn)) {
          revBtn.disabled = false;
          revBtn.textContent = 'Ya, Cabut Akses';
        }
        showConsoleFeedback(`❌ Gagal mencabut akses pengunjung. ${formatUniverseRulesError(err)}`, 'error');
      } finally {
        isMutatingOwnerConsole = false;
      }
    });
  }

  function passesDateFilter(enteredMs, nowMs) {
    if (!enteredMs) return historyDatePreset === 'all';
    if (historyDatePreset === 'today') {
      return toLocalDateInputValue(enteredMs) === toLocalDateInputValue(nowMs);
    }
    if (historyDatePreset === '7d') {
      return (nowMs - enteredMs) <= 7 * 24 * 60 * 60 * 1000;
    }
    if (historyDatePreset === '30d') {
      return (nowMs - enteredMs) <= 30 * 24 * 60 * 60 * 1000;
    }
    if (historyDatePreset === 'custom' && historyCustomDate) {
      return toLocalDateInputValue(enteredMs) === historyCustomDate;
    }
    return true;
  }

  function renderHistoryTab(body, def) {
    const now = getServerNowMs();
    const enriched = ownerVisitsList.map(v => ({
      raw: v,
      meta: classifyVisitSession(v, now),
      origin: getCharacterOriginUniverse(v.visitorUid) || getCharacterOriginUniverse(v.visitorChar)
    }));
    const liveSessions = enriched.filter(x => x.meta.isLive);
    const filteredHistory = enriched.filter(x => {
      if (historyFilter === 'live' && !x.meta.isLive) return false;
      if (historyFilter === 'completed' && x.meta.state !== VISIT_STATUS.COMPLETED) return false;
      if (historyFilter === 'inactive' && x.meta.state !== VISIT_STATUS.INACTIVE_TIMEOUT) return false;
      return passesDateFilter(x.meta.enteredMs, now);
    });

    body.innerHTML = `
      ${ownerSectionErrors.visits ? `<div class="ur-feedback-banner visible error">❌ Riwayat kunjungan gagal dimuat (${escapeHtml(ownerSectionErrors.visits?.code || 'error')}): ${escapeHtml(ownerSectionErrors.visits?.message || '')}</div>` : ''}
      <div class="ur-section-card">
        <h3 class="ur-section-title">
          <span>🟢 Live Visitors — Sedang Berkunjung ke ${escapeHtml(def.universeName)} (${liveSessions.length})</span>
        </h3>
        ${liveSessions.length === 0 ? `
          <div class="ur-state-box">🌙 Belum ada pengunjung yang sedang berada di ${escapeHtml(def.universeName)} saat ini.</div>
        ` : `
          <div class="ur-visitors-list">
            ${liveSessions.map(({ raw, meta, origin }) => `
              <div class="ur-visitor-row" style="border-color: rgba(52, 211, 153, 0.45);">
                <div class="ur-visitor-row-top">
                  <div class="ur-visitor-id">
                    ${origin?.avatar ? `<img src="${escapeHtml(origin.avatar)}" alt="${escapeHtml(raw.visitorName || raw.visitorChar)}" class="ur-visitor-avatar">` : ''}
                    <div>
                      <strong style="color:#fff;">${escapeHtml(raw.visitorName || raw.visitorChar)}</strong>
                      <span class="ur-muted" style="margin-left:0.35rem;">(${escapeHtml(formatOriginLabel(raw.visitorUid, raw.visitorChar))})</span>
                      <span class="ur-badge live" style="margin-left:0.4rem;">● Online · Sedang Berkunjung</span>
                      <div class="ur-muted" style="margin-top:0.2rem;">UID: <code>${escapeHtml(raw.visitorUid)}</code> · Masuk: ${escapeHtml(formatDateTimeId(meta.enteredMs))} · Durasi live: <strong>${escapeHtml(formatDurationSec(meta.durationSeconds))}</strong> · ${escapeHtml(raw.deviceHint || 'Perangkat')}</div>
                    </div>
                  </div>
                  <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
                    <button type="button" class="ur-btn btn-ur-mark-inactive" data-visit-id="${escapeHtml(raw.visitId)}">Tandai Offline</button>
                    <button type="button" class="ur-btn danger btn-ur-kick-visitor" data-uid="${escapeHtml(raw.visitorUid)}">🚫 Cabut Akses</button>
                  </div>
                </div>
                ${pendingRevokeConfirmUid === raw.visitorUid ? `
                  <div class="ur-feedback-banner visible error" style="margin-top:0.5rem; display:flex; align-items:center; justify-content:space-between; gap:0.5rem; flex-wrap:wrap;">
                    <span>Cabut akses <strong>${escapeHtml(raw.visitorName || raw.visitorChar)}</strong> dan putuskan sesi live sekarang?</span>
                    <span style="display:flex; gap:0.4rem;">
                      <button type="button" class="ur-btn danger btn-ur-confirm-kick" data-uid="${escapeHtml(raw.visitorUid)}">Ya, Cabut &amp; Putuskan</button>
                      <button type="button" class="ur-btn btn-ur-cancel-kick">Batal</button>
                    </span>
                  </div>
                ` : ''}
              </div>
            `).join('')}
          </div>
        `}
      </div>

      <div class="ur-section-card">
        <div class="ur-section-title" style="flex-direction:column; align-items:stretch; gap:0.65rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
            <span>📜 Riwayat Kunjungan (${filteredHistory.length})</span>
            <div class="ur-history-controls">
              <button type="button" class="ur-btn ${historyFilter === 'all' ? 'primary' : ''}" data-hfilter="all">Semua</button>
              <button type="button" class="ur-btn ${historyFilter === 'live' ? 'primary' : ''}" data-hfilter="live">Online</button>
              <button type="button" class="ur-btn ${historyFilter === 'completed' ? 'primary' : ''}" data-hfilter="completed">Selesai</button>
              <button type="button" class="ur-btn ${historyFilter === 'inactive' ? 'primary' : ''}" data-hfilter="inactive">Offline / Terputus</button>
            </div>
          </div>
          <div class="ur-history-controls">
            <span class="ur-muted">Filter Tanggal:</span>
            <button type="button" class="ur-btn ${historyDatePreset === 'all' ? 'primary' : ''}" data-dfilter="all">Semua</button>
            <button type="button" class="ur-btn ${historyDatePreset === 'today' ? 'primary' : ''}" data-dfilter="today">Hari Ini</button>
            <button type="button" class="ur-btn ${historyDatePreset === '7d' ? 'primary' : ''}" data-dfilter="7d">7 Hari</button>
            <button type="button" class="ur-btn ${historyDatePreset === '30d' ? 'primary' : ''}" data-dfilter="30d">30 Hari</button>
            <input type="date" class="ur-date-input" id="ur-history-date-input" value="${escapeHtml(historyCustomDate)}" aria-label="Pilih tanggal kunjungan">
          </div>
        </div>
        ${filteredHistory.length === 0 ? `
          <div class="ur-state-box">📭 Belum ada catatan Visitor History yang sesuai filter status &amp; tanggal ini.</div>
        ` : `
          <div class="ur-visitors-list">
            ${filteredHistory.map(({ raw, meta, origin }) => {
              const statusBadge = meta.isLive
                ? `<span class="ur-badge live">● Online</span>`
                : meta.state === VISIT_STATUS.INACTIVE_TIMEOUT
                  ? `<span class="ur-badge inactive">⚠ Offline / Terputus</span>`
                  : `<span class="ur-badge full">✓ Selesai</span>`;
              const exitDisplay = meta.exitedMs
                ? formatDateTimeId(meta.exitedMs)
                : (meta.isLive ? 'Masih berlangsung' : '— (Sesi berakhir / timeout)');
              return `
                <div class="ur-visitor-row">
                  <div class="ur-visitor-row-top">
                    <div class="ur-visitor-id">
                      ${origin?.avatar ? `<img src="${escapeHtml(origin.avatar)}" alt="${escapeHtml(raw.visitorName || raw.visitorChar)}" class="ur-visitor-avatar">` : ''}
                      <div>
                        <strong style="color:#fff;">${escapeHtml(raw.visitorName || raw.visitorChar)}</strong>
                        <span class="ur-muted" style="margin-left:0.35rem;">(${escapeHtml(formatOriginLabel(raw.visitorUid, raw.visitorChar))})</span>
                        <span style="margin-left:0.45rem;">${statusBadge}</span>
                      </div>
                    </div>
                    <span class="ur-muted">${escapeHtml(raw.deviceHint || 'Perangkat')}</span>
                  </div>
                  <div class="ur-history-detail-grid">
                    <div class="ur-history-detail-item">
                      <span>Akun Pengunjung &amp; Asal</span>
                      <strong>${escapeHtml(raw.visitorName || raw.visitorChar)} (${escapeHtml(formatOriginLabel(raw.visitorUid, raw.visitorChar))})</strong>
                      <span class="ur-muted" style="font-size:0.68rem;">UID: ${escapeHtml(raw.visitorUid)}</span>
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
                      <span>Durasi &amp; Keterangan</span>
                      <strong>${escapeHtml(formatDurationSec(meta.durationSeconds))}</strong>
                      <span class="ur-muted" style="font-size:0.68rem;">${escapeHtml(formatEndedReason(raw.endedReason))}</span>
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

    body.querySelectorAll('[data-dfilter]').forEach(btn => {
      btn.addEventListener('click', () => {
        historyDatePreset = btn.getAttribute('data-dfilter') || 'all';
        if (historyDatePreset !== 'custom') historyCustomDate = '';
        renderOwnerConsoleBody();
      });
    });

    body.querySelector('#ur-history-date-input')?.addEventListener('change', (e) => {
      historyCustomDate = e.target.value || '';
      historyDatePreset = historyCustomDate ? 'custom' : 'all';
      renderOwnerConsoleBody();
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
      btn.addEventListener('click', () => {
        pendingRevokeConfirmUid = btn.getAttribute('data-uid');
        renderOwnerConsoleBody();
      });
    });

    body.querySelector('.btn-ur-cancel-kick')?.addEventListener('click', () => {
      pendingRevokeConfirmUid = null;
      renderOwnerConsoleBody();
    });

    body.querySelectorAll('.btn-ur-confirm-kick').forEach(btn => {
      btn.addEventListener('click', async () => {
        const uid = btn.getAttribute('data-uid');
        isMutatingOwnerConsole = true;
        btn.disabled = true;
        btn.textContent = '⏳ Mencabut...';
        try {
          const saved = await revokeVisitorAccess(def.universeId, uid, 'Akses sesi dihentikan oleh pemilik universe.');
          pendingRevokeConfirmUid = null;
          ownerGrantsMap.set(uid, saved);
          ownerVisitsList = await listUniverseVisitHistory(def.universeId).catch(() => ownerVisitsList);
          updateCountsBadges();
          const revTs = formatDateTimeId(toMillisSafe(saved?.revokedAt) || getServerNowMs());
          renderOwnerConsoleBody();
          showConsoleFeedback(`✅ Akses pengunjung berhasil dicabut (${saved?.visitorName || uid} · ${revTs}).`, 'success');
        } catch (err) {
          if (document.body.contains(btn)) {
            btn.disabled = false;
            btn.textContent = 'Ya, Cabut & Putuskan';
          }
          showConsoleFeedback(`❌ Gagal mencabut akses pengunjung. ${formatUniverseRulesError(err)}`, 'error');
        } finally {
          isMutatingOwnerConsole = false;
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
    draftVisitorUid = null;
    draftVisitorPerms = null;
    draftVisitorDuration = 'permanent';
    draftVisitorStart = '';
    draftVisitorEnd = '';
    draftVisitorOwnerNote = '';
    draftModeChoice = null;
    draftWelcomeNote = null;
    draftDefaultLimitedPerms = null;
    isMutatingOwnerConsole = false;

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
    clearConsoleFeedback();

    if (unsubOwnerVisits) {
      try { unsubOwnerVisits(); } catch (_) {}
      unsubOwnerVisits = null;
    }
    if (unsubOwnerGrants) {
      try { unsubOwnerGrants(); } catch (_) {}
      unsubOwnerGrants = null;
    }
    if (unsubOwnerConfig) {
      try { unsubOwnerConfig(); } catch (_) {}
      unsubOwnerConfig = null;
    }

    unsubOwnerConfig = subscribeUniverseAccessConfig(def.universeId, (liveCfg) => {
      ownerSectionErrors.config = null;
      const prevConfigured = Boolean(ownerConfigState?.isConfigured);
      ownerConfigState = liveCfg;
      if (!isMutatingOwnerConsole && !isUserActivelyEditingForm()) {
        if (liveCfg?.isConfigured && (!prevConfigured || draftModeChoice === null)) {
          draftModeChoice = liveCfg.defaultMode;
          draftWelcomeNote = liveCfg.welcomeNote || '';
          draftDefaultLimitedPerms = buildDefaultLimitedPermissions(def.universeId, liveCfg.defaultFeaturePermissions);
        }
        if (!isLoadingOwnerConsole && (activeTab === 'config' || activeTab === 'visitors') && ownerBackdrop?.classList.contains('open')) {
          renderOwnerConsoleBody();
        }
      }
    }, (cfgSubErr) => {
      ownerSectionErrors.config = cfgSubErr;
      if (!isLoadingOwnerConsole && !isMutatingOwnerConsole && (activeTab === 'config' || activeTab === 'visitors') && ownerBackdrop?.classList.contains('open')) {
        renderOwnerConsoleBody();
      }
    });

    unsubOwnerVisits = subscribeUniverseVisitHistory(def.universeId, (logs) => {
      ownerSectionErrors.visits = null;
      ownerVisitsList = logs;
      updateCountsBadges();
      if (!isLoadingOwnerConsole && !isMutatingOwnerConsole && activeTab === 'history' && ownerBackdrop?.classList.contains('open')) {
        renderOwnerConsoleBody();
      }
    }, (visitSubErr) => {
      ownerSectionErrors.visits = visitSubErr;
      if (!isLoadingOwnerConsole && !isMutatingOwnerConsole && activeTab === 'history' && ownerBackdrop?.classList.contains('open')) {
        renderOwnerConsoleBody();
      }
    });

    unsubOwnerGrants = subscribeUniverseGrants(def.universeId, (grants) => {
      ownerSectionErrors.grants = null;
      ownerGrantsMap = new Map();
      for (const g of grants) {
        ownerGrantsMap.set(g.visitorUid, g);
      }
      updateCountsBadges();
      if (!isLoadingOwnerConsole && !isMutatingOwnerConsole && !isUserActivelyEditingForm() && (activeTab === 'config' || activeTab === 'visitors') && ownerBackdrop?.classList.contains('open')) {
        renderOwnerConsoleBody();
      }
    }, (grantSubErr) => {
      ownerSectionErrors.grants = grantSubErr;
      if (!isLoadingOwnerConsole && !isMutatingOwnerConsole && (activeTab === 'config' || activeTab === 'visitors') && ownerBackdrop?.classList.contains('open')) {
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
    if (unsubOwnerGrants) {
      try { unsubOwnerGrants(); } catch (_) {}
      unsubOwnerGrants = null;
    }
    if (unsubOwnerConfig) {
      try { unsubOwnerConfig(); } catch (_) {}
      unsubOwnerConfig = null;
    }
    if (liveTickerTimer) {
      clearInterval(liveTickerTimer);
      liveTickerTimer = null;
    }
  }

  function renderVisitorRequestsBody(focusUniverseId = null) {
    const card = visitorRequestsBackdrop?.querySelector('#ur-visitor-requests-card');
    const actor = resolveAuthenticatedActor();
    if (!card || !actor) return;

    const otherUniverses = Object.values(UNIVERSE_DEFINITIONS).filter(d => d.ownerUid !== actor.uid);
    const now = getServerNowMs();

    card.innerHTML = `
      <header class="ur-dialog-header">
        <div class="ur-header-left">
          <div class="ur-header-badge">💌</div>
          <div class="ur-header-titles">
            <h2>STATUS AKSES &amp; PERMINTAAN SAYA</h2>
            <p>${escapeHtml(actor.name)} (${escapeHtml(actor.symbol)} ${escapeHtml(actor.universeName)}) · Pantau keputusan pemilik universe lain</p>
          </div>
        </div>
        <button type="button" class="ur-icon-btn" id="btn-ur-vr-close" aria-label="Tutup">✕</button>
      </header>
      <div class="ur-dialog-body">
        <div class="ur-feedback-banner" id="ur-vr-feedback"></div>
        <div class="ur-visitors-list">
          ${otherUniverses.map(uDef => {
            const cfg = visitorConfigsMap.get(uDef.universeId) || { defaultMode: ACCESS_MODES.OPEN_FRIENDS };
            const grant = visitorOwnGrantsMap.get(uDef.universeId) || null;
            const evalRes = evaluateUniverseAccess({
              universeId: uDef.universeId,
              actor,
              config: cfg,
              grant,
              nowMs: now
            });
            const isFocus = focusUniverseId && normalizeUniverseId(focusUniverseId) === uDef.universeId;
            const statusHtml = grant
              ? accessLevelBadge(grant.accessLevel, grant.status, evalRes.isExpired)
              : `<span class="ur-badge ${evalRes.allowed ? 'full' : 'noaccess'}">${escapeHtml(defaultModeLabel(cfg.defaultMode))}</span>`;
            const allowedFeats = uDef.features.filter(f => (evalRes.featurePermissions?.[f.key] || 'denied') === FEATURE_PERMISSIONS.ALLOWED);
            const viewFeats = uDef.features.filter(f => (evalRes.featurePermissions?.[f.key] || 'denied') === FEATURE_PERMISSIONS.VIEW_ONLY);
            const deniedFeats = uDef.features.filter(f => (evalRes.featurePermissions?.[f.key] || 'denied') === FEATURE_PERMISSIONS.DENIED);

            const canRequest = !(grant && grant.status === GRANT_STATUS.APPROVED && !evalRes.isExpired && grant.accessLevel === ACCESS_LEVELS.FULL_ACCESS);

            return `
              <div class="ur-visitor-row" style="${isFocus ? 'border-color:#f472b6; background:rgba(168,85,247,0.14);' : ''}">
                <div class="ur-visitor-row-top">
                  <div>
                    <strong style="color:#fff;">${escapeHtml(uDef.symbol)} ${escapeHtml(uDef.universeName)}</strong>
                    <span class="ur-muted" style="margin-left:0.35rem;">(Pemilik: ${escapeHtml(uDef.ownerName)})</span>
                    <span style="margin-left:0.45rem;">${statusHtml}</span>
                    <div class="ur-muted" style="margin-top:0.2rem;">Mode Universe: <strong>${escapeHtml(defaultModeLabel(cfg.defaultMode))}</strong></div>
                    ${grant?.ownerNote ? `<div class="ur-muted" style="color:#fbcfe8;">Catatan ${escapeHtml(uDef.ownerName)}: "${escapeHtml(grant.ownerNote)}"</div>` : ''}
                    <div class="ur-muted" style="margin-top:0.25rem;">
                      Fitur: <span style="color:#6ee7b7;">${allowedFeats.length} Diizinkan</span> ·
                      <span style="color:#7dd3fc;">${viewFeats.length} Hanya Melihat</span> ·
                      <span style="color:#fda4af;">${deniedFeats.length} Ditolak</span>
                    </div>
                  </div>
                </div>
                ${canRequest ? `
                  <div style="display:flex; gap:0.5rem; margin-top:0.55rem; flex-wrap:wrap;">
                    <input type="text" class="ur-input ur-vr-msg" data-u="${escapeHtml(uDef.universeId)}" maxlength="200" placeholder="Pesan permintaan untuk ${escapeHtml(uDef.ownerName)}..." value="${escapeHtml(grant?.status === GRANT_STATUS.PENDING ? (grant.requestMessage || '') : '')}" style="flex:1; min-width:180px;">
                    <button type="button" class="ur-btn primary btn-ur-vr-send" data-u="${escapeHtml(uDef.universeId)}">💌 ${grant?.status === GRANT_STATUS.PENDING ? 'Perbarui Permintaan' : 'Kirim Permintaan'}</button>
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    card.querySelector('#btn-ur-vr-close')?.addEventListener('click', closeVisitorRequestsModal);
    card.querySelectorAll('.btn-ur-vr-send').forEach(btn => {
      btn.addEventListener('click', async () => {
        const uId = btn.getAttribute('data-u');
        const msgInput = card.querySelector(`.ur-vr-msg[data-u="${uId}"]`);
        const msg = msgInput?.value || '';
        const fb = card.querySelector('#ur-vr-feedback');
        const origLabel = btn.textContent;
        btn.disabled = true;
        btn.textContent = '⏳ Mengirim...';
        try {
          const saved = await requestUniverseAccess(uId, msg);
          visitorOwnGrantsMap.set(uId, saved);
          renderVisitorRequestsBody(focusUniverseId);
          const nextFb = visitorRequestsBackdrop?.querySelector('#ur-vr-feedback');
          if (nextFb) {
            nextFb.textContent = `✅ Permintaan akses ke ${getUniverseDefinition(uId)?.universeName || uId} terkirim!`;
            nextFb.className = 'ur-feedback-banner visible success';
          }
          if (onShowToast) onShowToast(`💌 Permintaan akses ke ${getUniverseDefinition(uId)?.universeName || uId} berhasil dikirim!`);
        } catch (err) {
          if (document.body.contains(btn)) {
            btn.disabled = false;
            btn.textContent = origLabel;
          }
          if (fb) {
            fb.textContent = `❌ ${err?.message || 'Gagal mengirim permintaan.'}`;
            fb.className = 'ur-feedback-banner visible error';
          }
        }
      });
    });
  }

  async function openVisitorRequestsModal(focusUniverseId = null) {
    const actor = resolveAuthenticatedActor();
    if (!actor) {
      if (onShowToast) onShowToast('Silakan login dengan akun karaktermu terlebih dahulu.');
      return;
    }

    ensureVisitorRequestsModalDOM();
    const card = visitorRequestsBackdrop.querySelector('#ur-visitor-requests-card');
    if (card) {
      card.innerHTML = `<div class="ur-dialog-body"><div class="ur-state-box">⏳ Memuat status permintaan &amp; izin kunjunganmu...</div></div>`;
    }
    visitorRequestsBackdrop.classList.add('open');
    visitorRequestsBackdrop.setAttribute('aria-hidden', 'false');

    if (unsubVisitorGrants) {
      try { unsubVisitorGrants(); } catch (_) {}
      unsubVisitorGrants = null;
    }

    try {
      const [configs, grants] = await Promise.all([
        listAllUniverseConfigsForVisitor(),
        listVisitorOwnGrants()
      ]);
      visitorConfigsMap = new Map();
      for (const c of configs) visitorConfigsMap.set(c.universeId, c);
      visitorOwnGrantsMap = new Map();
      for (const g of grants) visitorOwnGrantsMap.set(g.universeId, g);
      renderVisitorRequestsBody(focusUniverseId);

      unsubVisitorGrants = subscribeVisitorOwnGrants((liveGrants) => {
        visitorOwnGrantsMap = new Map();
        for (const g of liveGrants) visitorOwnGrantsMap.set(g.universeId, g);
        if (visitorRequestsBackdrop?.classList.contains('open')) {
          renderVisitorRequestsBody(focusUniverseId);
        }
      });
    } catch (err) {
      if (card) {
        card.innerHTML = `<div class="ur-dialog-body"><div class="ur-state-box">⚠️ ${escapeHtml(err?.message || 'Gagal memuat status permintaan.')}</div></div>`;
      }
    }
  }

  function closeVisitorRequestsModal() {
    if (visitorRequestsBackdrop) {
      visitorRequestsBackdrop.classList.remove('open');
      visitorRequestsBackdrop.setAttribute('aria-hidden', 'true');
    }
    if (unsubVisitorGrants) {
      try { unsubVisitorGrants(); } catch (_) {}
      unsubVisitorGrants = null;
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
    const existingGrant = evaluation?.grant || null;

    const reasonTextMap = {
      pending: { title: 'Menunggu Persetujuan Pemilik', desc: `Permintaan kunjunganmu ke ${def.universeName} sedang ditinjau oleh ${def.ownerName}. Kamu dapat memperbarui pesan permintaanmu jika perlu.`, canRequest: true },
      approval_required: { title: 'Memerlukan Persetujuan Pemilik', desc: `${def.ownerName} mengatur ${def.universeName} agar pengunjung mengajukan izin masuk terlebih dahulu.`, canRequest: true },
      private_lock: { title: 'Universe Sedang Dikunci Privat', desc: `${def.universeName} saat ini hanya terbuka untuk tamu undangan ${def.ownerName}.`, canRequest: true },
      rejected: { title: 'Permintaan Akses Ditolak', desc: `Pemilik ${def.universeName} belum menyetujui kunjungan saat ini.`, canRequest: true },
      revoked: { title: 'Akses Telah Dicabut', desc: `Izin kunjunganmu ke ${def.universeName} telah dicabut oleh ${def.ownerName}.`, canRequest: true },
      not_started_yet: { title: 'Akses Terjadwal Belum Dimulai', desc: `Izin kunjunganmu ke ${def.universeName} mulai berlaku pada ${formatDateTimeId(evaluation?.startsAtMs || toMillisSafe(existingGrant?.startsAt))}.`, canRequest: false },
      expired: { title: 'Masa Berlaku Akses Berakhir', desc: `Akses sementaramu ke ${def.universeName} telah berakhir sesuai waktu server.`, canRequest: true },
      firestore_unavailable: { title: 'Gagal Memverifikasi Izin Server', desc: `Koneksi atau aturan keamanan ke server izin sedang tidak dapat dijangkau. Silakan coba lagi sebentar.`, canRequest: false },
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
        ${existingGrant?.status === GRANT_STATUS.PENDING ? `
          <div class="ur-section-card" style="padding:0.85rem;">
            <strong style="font-size:0.78rem; color:#fde68a;">⏳ Permintaan Terkirim (${escapeHtml(formatDateTimeId(toMillisSafe(existingGrant.requestedAt) || toMillisSafe(existingGrant.updatedAt)))})</strong>
            ${existingGrant.requestMessage ? `<p style="margin:0.25rem 0 0; font-size:0.82rem; color:#f8fafc;">"${escapeHtml(existingGrant.requestMessage)}"</p>` : ''}
          </div>
        ` : ''}
        ${ownerNote ? `
          <div class="ur-section-card" style="padding:0.85rem;">
            <strong style="font-size:0.78rem; color:#f472b6;">Catatan ${escapeHtml(def.ownerName)}:</strong>
            <p style="margin:0; font-size:0.82rem; color:#f8fafc;">"${escapeHtml(ownerNote)}"</p>
          </div>
        ` : ''}
        ${actor && info.canRequest ? `
          <div class="ur-section-card">
            <label class="ur-muted" for="ur-request-msg">Pesan Permintaan untuk ${escapeHtml(def.ownerName)} (Opsional):</label>
            <textarea class="ur-textarea" id="ur-request-msg" maxlength="300" placeholder="Halo ${escapeHtml(def.ownerName)}, bolehkah aku berkunjung ke ${escapeHtml(def.universeName)}?">${escapeHtml(existingGrant?.status === GRANT_STATUS.PENDING ? (existingGrant.requestMessage || '') : '')}</textarea>
            <div style="display:flex; justify-content:flex-end; gap:0.5rem;">
              <button type="button" class="ur-btn primary" id="btn-ur-send-request">💌 ${reason === 'pending' ? 'Perbarui Permintaan' : 'Kirim Permintaan Akses'}</button>
            </div>
          </div>
        ` : ''}
        ${def.universeId === 'pinwheel' && actor?.uid === '1ArxphLQpAOoOIvH9BKYw0ebD1e2' && actor?.charKey === 'lele' ? `
          <div class="ur-section-card" style="padding:0.85rem; border-color: rgba(125, 211, 252, 0.45); background: rgba(15, 23, 42, 0.55);">
            <strong style="font-size:0.8rem; color:#bae6fd; display:block; margin-bottom:0.35rem;">🪶 Akses Khusus The Author — Halaman Kejutan Syma</strong>
            <p class="ur-muted" style="margin:0 0 0.6rem; font-size:0.78rem;">Kamu dapat langsung membuka The Author's Workshop &amp; preview kejutan ulang tahun Syma tanpa meminta izin PINWHEEL. Fitur PINWHEEL lainnya (Story, Behind, Gazebo, Teleskop, Mailbox, Galeri) tetap mengikuti My Universe, My Rules.</p>
            <button type="button" class="ur-btn primary" id="btn-ur-gate-special-birthday">🪶 Buka Author Workshop &amp; Kejutan Syma</button>
          </div>
        ` : ''}
        <div style="display:flex; justify-content:space-between; gap:0.5rem; flex-wrap:wrap;">
          ${actor ? `<button type="button" class="ur-btn" id="btn-ur-open-visitor-tracker">📋 Status Semua Permintaan</button>` : '<span></span>'}
          <button type="button" class="ur-btn" id="btn-ur-gate-back">🪐 Kembali</button>
        </div>
      </div>
    `;

    card.querySelector('#btn-ur-gate-close')?.addEventListener('click', closeAccessGateModal);
    card.querySelector('#btn-ur-gate-back')?.addEventListener('click', () => {
      closeAccessGateModal();
      if (typeof onReturnToUniverses === 'function') onReturnToUniverses();
    });
    card.querySelector('#btn-ur-open-visitor-tracker')?.addEventListener('click', () => {
      closeAccessGateModal();
      openVisitorRequestsModal(def.universeId);
    });
    card.querySelector('#btn-ur-gate-special-birthday')?.addEventListener('click', () => {
      closeAccessGateModal();
      if (typeof window?.openSymaBirthdaySurprise === 'function') {
        window.openSymaBirthdaySurprise({ mode: 'workshop' });
      }
    });

    card.querySelector('#btn-ur-send-request')?.addEventListener('click', async () => {
      const msg = card.querySelector('#ur-request-msg')?.value || '';
      const fb = card.querySelector('#ur-gate-feedback');
      const btn = card.querySelector('#btn-ur-send-request');
      const origLabel = btn?.textContent || '💌 Kirim Permintaan Akses';
      if (btn) {
        btn.disabled = true;
        btn.textContent = '⏳ Mengirim ke server...';
      }
      try {
        await requestUniverseAccess(def.universeId, msg);
        if (fb) {
          fb.textContent = `✅ Permintaan akses terkirim kepada ${def.ownerName}! Menunggu persetujuan.`;
          fb.className = 'ur-feedback-banner visible success';
        }
        if (btn) {
          btn.disabled = true;
          btn.textContent = '✓ Permintaan Terkirim';
        }
        if (onShowToast) onShowToast(`💌 Permintaan akses ke ${def.universeName} berhasil dikirim kepada ${def.ownerName}.`);
      } catch (err) {
        if (btn) {
          btn.disabled = false;
          btn.textContent = origLabel;
        }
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

    const actor = resolveAuthenticatedActor();
    const ctx = getActiveUniverseContext();
    const isOwnerHere = Boolean(currentViewedUniverseId && isUniverseOwner(currentViewedUniverseId));

    if (actor?.universeId) {
      startOwnerPendingWatcher(actor.universeId);
    } else {
      stopOwnerPendingWatcher();
    }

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
          visitorModePill.textContent = '👁️ View Only · Detail Izin';
          visitorModePill.classList.add('visible');
        } else if (lvl === ACCESS_LEVELS.LIMITED_ACCESS) {
          visitorModePill.textContent = '🔑 Limited Access · Detail Izin';
          visitorModePill.classList.add('visible');
        } else if (ctx.evaluation.expiresAtMs) {
          visitorModePill.textContent = '⏳ Akses Sementara · Detail Izin';
          visitorModePill.classList.add('visible');
        } else {
          visitorModePill.textContent = '🛡️ Status Izin Kunjungan';
          visitorModePill.classList.add('visible');
        }
      } else {
        visitorModePill.classList.remove('visible');
      }
    }
  }

  onActiveUniverseRuleChange((ctx) => {
    if (ctx && ctx.universeId === currentViewedUniverseId) {
      syncActiveUniverseFloatingUI(currentViewedUniverseId);
    }
  });

  function wireGlobalEntryPoints() {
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

      const btnReq = document.createElement('button');
      btnReq.type = 'button';
      btnReq.className = 'dropdown-item';
      btnReq.id = 'btn-drop-visitor-requests';
      btnReq.innerHTML = `<span>💌</span><span>Status Akses &amp; Permintaan Saya</span>`;
      btnReq.addEventListener('click', () => {
        dropdown.classList.remove('open');
        openVisitorRequestsModal(null);
      });

      const switchBtn = document.getElementById('btn-drop-switch');
      if (switchBtn && switchBtn.parentElement === dropdown) {
        dropdown.insertBefore(btnDrop, switchBtn);
        dropdown.insertBefore(btnReq, switchBtn);
      } else {
        dropdown.prepend(btnReq);
        dropdown.prepend(btnDrop);
      }
    }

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
    openVisitorRequestsModal,
    closeVisitorRequestsModal,
    syncActiveUniverseFloatingUI,
    wireGlobalEntryPoints
  };
}
