// mailbox_view.js
// KOTAK POS — DIGITAL LETTERS & PRIVATE MAILBOX SYSTEM
// Shared across all 8 Universes: KIDULT, TO YOU, SHADOW, PINWHEEL, YAWN, US AGAIN, ASH, HOT

import {
  auth,
  CANONICAL_CHARACTERS,
  identifyUserCharacter,
  getVerifiedCharacterKey,
  normalizeMailboxCharacterKey,
  getMailboxUniverseIdForCharacter,
  normalizeMailboxUniverseId,
  normalizeLetterRecord,
  resolveVerifiedUniverseContext,
  getUniverseViewId,
  LETTER_PAPER_THEMES,
  dbSendLetter,
  dbFetchLetters,
  dbSubscribeLetters,
  dbMarkLetterRead,
  dbDeleteLetter
} from './firebase.js';

export function initKotakPosView({
  onShowToast,
  onTriggerSparkle,
  onNavigateBack
} = {}) {
  const viewKotakPos = document.getElementById('view-kotak-pos');
  if (!viewKotakPos) return null;

  // Header Elements
  const mailboxUnivTag = document.getElementById('mailbox-univ-tag');
  const btnMailboxReturn = document.getElementById('btn-mailbox-return-univ');
  const tabInbox = document.getElementById('mailbox-tab-inbox');
  const tabCompose = document.getElementById('mailbox-tab-compose');
  const tabSent = document.getElementById('mailbox-tab-sent');
  const unreadCounterBadge = document.getElementById('mailbox-inbox-unread-count');
  const userAvatarEl = document.getElementById('mailbox-user-avatar');
  const userNameEl = document.getElementById('mailbox-user-name');

  // Panels
  const panelInbox = document.getElementById('mailbox-panel-inbox');
  const panelCompose = document.getElementById('mailbox-panel-compose');
  const panelSent = document.getElementById('mailbox-panel-sent');

  // Counts & Grids
  const inboxTotalEl = document.getElementById('mailbox-inbox-total');
  const sentTotalEl = document.getElementById('mailbox-sent-total');
  const inboxGrid = document.getElementById('mailbox-inbox-grid');
  const sentGrid = document.getElementById('mailbox-sent-grid');
  const emptyInbox = document.getElementById('mailbox-empty-inbox');
  const emptySent = document.getElementById('mailbox-empty-sent');
  const btnEmptyInboxCompose = document.getElementById('btn-empty-inbox-compose');
  const btnEmptySentCompose = document.getElementById('btn-empty-sent-compose');

  // Compose Form Elements
  const recipientCardsContainer = document.getElementById('mailbox-recipient-cards');
  const paperSelectorContainer = document.getElementById('mailbox-paper-selector');
  const inputTitle = document.getElementById('mailbox-input-title');
  const inputBody = document.getElementById('mailbox-input-body');
  const titleCounter = document.getElementById('mailbox-title-counter');
  const bodyCounter = document.getElementById('mailbox-body-counter');
  const btnCancelCompose = document.getElementById('btn-mailbox-cancel-compose');
  const btnSubmit = document.getElementById('btn-mailbox-submit');

  // Read Modal Elements
  const readModal = document.getElementById('mailbox-read-modal');
  const sheetCard = document.getElementById('mailbox-sheet-card');
  const sheetAvatar = document.getElementById('sheet-sender-avatar');
  const sheetName = document.getElementById('sheet-sender-name');
  const sheetSub = document.getElementById('sheet-sender-sub');
  const sheetDate = document.getElementById('sheet-date-text');
  const sheetTitle = document.getElementById('sheet-letter-title');
  const sheetBody = document.getElementById('sheet-letter-body');
  const btnSheetClose = document.getElementById('btn-sheet-close');
  const btnSheetDelete = document.getElementById('btn-sheet-delete');
  const btnSheetReply = document.getElementById('btn-sheet-reply');

  // State (never default to Nyanya/KIDULT; always resolved from active authenticated session)
  let activeOriginUniverse = null;
  let activeOwnerUniverse = null;
  let activeUserCharKey = null;
  let activeAuthUser = auth?.currentUser || null;
  let currentTab = 'inbox';
  let selectedRecipientChar = null;
  let selectedPaperTheme = 'dreamy';
  let allLetters = [];
  let unsubscribeRealtime = null;
  let activeModalLetter = null;
  let activeReplyContext = null; // { messageId, recipientCharacter, recipientName, originalTitle }
  let isSendingLetter = false;
  let pendingClientRequestId = null;
  let isLoadingLetters = false;
  let lettersLoadError = '';
  let syncTimeoutId = null;
  let lettersSyncGeneration = 0;

  // Dynamic UI helpers (Reply Context Banner, Inline Error Alert, Refresh Button, Loading/Error states)
  let replyBannerEl = document.getElementById('mailbox-reply-context-banner');
  let composeErrorEl = document.getElementById('mailbox-compose-error-banner');
  let recipientHintEl = document.getElementById('mailbox-selected-recipient-hint');
  let btnRefreshInbox = document.getElementById('btn-mailbox-refresh');
  let inboxLoadingEl = document.getElementById('mailbox-inbox-loading-state');
  let inboxErrorEl = document.getElementById('mailbox-inbox-error-state');
  let sentLoadingEl = document.getElementById('mailbox-sent-loading-state');
  let sentErrorEl = document.getElementById('mailbox-sent-error-state');

  function ensureDynamicControls() {
    if (!replyBannerEl && panelCompose && inputTitle) {
      const composeCard = panelCompose.querySelector('.mailbox-compose-card');
      const titleGroup = inputTitle.closest('.compose-field-group');
      if (composeCard && titleGroup) {
        replyBannerEl = document.createElement('div');
        replyBannerEl.id = 'mailbox-reply-context-banner';
        replyBannerEl.style.cssText = 'display:none; align-items:center; justify-content:space-between; gap:10px; padding:10px 14px; border-radius:12px; background:rgba(168,85,247,0.16); border:1px solid rgba(192,132,252,0.45); color:#f3e8ff; font-size:0.82rem; margin-bottom:10px;';
        composeCard.insertBefore(replyBannerEl, titleGroup);
      }
    }

    if (!composeErrorEl && panelCompose && btnSubmit) {
      const actionsRow = btnSubmit.parentElement;
      if (actionsRow && actionsRow.parentElement) {
        composeErrorEl = document.createElement('div');
        composeErrorEl.id = 'mailbox-compose-error-banner';
        composeErrorEl.setAttribute('role', 'alert');
        composeErrorEl.style.cssText = 'display:none; padding:10px 14px; border-radius:12px; background:rgba(244,63,94,0.16); border:1px solid rgba(251,113,133,0.5); color:#fecdd3; font-size:0.82rem; margin-bottom:10px;';
        actionsRow.parentElement.insertBefore(composeErrorEl, actionsRow);
      }
    }

    if (!btnRefreshInbox && panelInbox) {
      const header = panelInbox.querySelector('.mailbox-section-header');
      if (header) {
        btnRefreshInbox = document.createElement('button');
        btnRefreshInbox.type = 'button';
        btnRefreshInbox.id = 'btn-mailbox-refresh';
        btnRefreshInbox.title = 'Segarkan Surat Masuk';
        btnRefreshInbox.style.cssText = 'background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.2); color:#f8fafc; padding:6px 12px; border-radius:999px; font-size:0.78rem; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:6px; white-space:nowrap;';
        btnRefreshInbox.innerHTML = '<span>🔄</span><span>Segarkan</span>';
        btnRefreshInbox.addEventListener('click', () => {
          forceRefreshInbox();
        });
        header.appendChild(btnRefreshInbox);
      }
    }

    if (!inboxLoadingEl && panelInbox && inboxGrid) {
      inboxLoadingEl = document.createElement('div');
      inboxLoadingEl.id = 'mailbox-inbox-loading-state';
      inboxLoadingEl.className = 'mailbox-empty-state';
      inboxLoadingEl.style.display = 'none';
      inboxLoadingEl.innerHTML = `
        <span class="empty-state-icon" aria-hidden="true">⏳</span>
        <h3>Memuat Kotak Pos...</h3>
        <p>Mengambil surat pribadi yang ditujukan khusus untuk akunmu.</p>
      `;
      panelInbox.insertBefore(inboxLoadingEl, inboxGrid);
    }

    if (!inboxErrorEl && panelInbox && inboxGrid) {
      inboxErrorEl = document.createElement('div');
      inboxErrorEl.id = 'mailbox-inbox-error-state';
      inboxErrorEl.className = 'mailbox-empty-state';
      inboxErrorEl.style.display = 'none';
      inboxErrorEl.innerHTML = `
        <span class="empty-state-icon" aria-hidden="true">⚠️</span>
        <h3 id="mailbox-inbox-error-title">Gagal Memuat Surat</h3>
        <p id="mailbox-inbox-error-desc">Terjadi kendala saat menghubungkan ke kotak pos.</p>
        <button type="button" class="btn-empty-compose" id="btn-retry-load-inbox">
          <span>🔄</span>
          <span>Coba Muat Ulang</span>
        </button>
      `;
      panelInbox.insertBefore(inboxErrorEl, inboxGrid);
      inboxErrorEl.querySelector('#btn-retry-load-inbox')?.addEventListener('click', () => {
        syncLettersData();
      });
    }

    if (!sentLoadingEl && panelSent && sentGrid) {
      sentLoadingEl = document.createElement('div');
      sentLoadingEl.id = 'mailbox-sent-loading-state';
      sentLoadingEl.className = 'mailbox-empty-state';
      sentLoadingEl.style.display = 'none';
      sentLoadingEl.innerHTML = `
        <span class="empty-state-icon" aria-hidden="true">⏳</span>
        <h3>Memuat Surat Terkirim...</h3>
        <p>Mengambil arsip surat yang pernah kamu kirimkan.</p>
      `;
      panelSent.insertBefore(sentLoadingEl, sentGrid);
    }

    if (!sentErrorEl && panelSent && sentGrid) {
      sentErrorEl = document.createElement('div');
      sentErrorEl.id = 'mailbox-sent-error-state';
      sentErrorEl.className = 'mailbox-empty-state';
      sentErrorEl.style.display = 'none';
      sentErrorEl.innerHTML = `
        <span class="empty-state-icon" aria-hidden="true">⚠️</span>
        <h3>Gagal Memuat Surat Terkirim</h3>
        <p id="mailbox-sent-error-desc">Terjadi kendala saat menghubungkan ke kotak pos.</p>
        <button type="button" class="btn-empty-compose" id="btn-retry-load-sent">
          <span>🔄</span>
          <span>Coba Muat Ulang</span>
        </button>
      `;
      panelSent.insertBefore(sentErrorEl, sentGrid);
      sentErrorEl.querySelector('#btn-retry-load-sent')?.addEventListener('click', () => {
        syncLettersData();
      });
    }

    if (!recipientHintEl && recipientCardsContainer && recipientCardsContainer.parentElement) {
      recipientHintEl = document.createElement('div');
      recipientHintEl.id = 'mailbox-selected-recipient-hint';
      recipientHintEl.style.cssText = 'margin-top:8px; font-size:0.8rem; color:rgba(226,232,240,0.88);';
      recipientCardsContainer.parentElement.appendChild(recipientHintEl);
    }
  }

  function renderReplyBanner() {
    ensureDynamicControls();
    if (!replyBannerEl) return;
    if (!activeReplyContext) {
      replyBannerEl.style.display = 'none';
      replyBannerEl.innerHTML = '';
      return;
    }
    replyBannerEl.style.display = 'flex';
    replyBannerEl.innerHTML = `
      <span style="line-height:1.4;">
        ↩ Membalas surat: <strong>${escapeHtml(activeReplyContext.originalTitle || 'Tanpa Judul')}</strong>
        kepada <strong>${escapeHtml(activeReplyContext.recipientName || activeReplyContext.recipientCharacter)}</strong>
      </span>
      <button type="button" id="btn-mailbox-clear-reply" style="background:rgba(255,255,255,0.12); border:1px solid rgba(255,255,255,0.25); color:#fff; border-radius:999px; padding:4px 10px; font-size:0.74rem; cursor:pointer; white-space:nowrap;">✕ Batal Balas</button>
    `;
    replyBannerEl.querySelector('#btn-mailbox-clear-reply')?.addEventListener('click', () => {
      activeReplyContext = null;
      pendingClientRequestId = null;
      renderReplyBanner();
    });
  }

  function showComposeError(msg) {
    ensureDynamicControls();
    if (!composeErrorEl) return;
    if (!msg) {
      composeErrorEl.style.display = 'none';
      composeErrorEl.textContent = '';
      return;
    }
    composeErrorEl.style.display = 'block';
    composeErrorEl.textContent = msg;
  }

  // ==========================================================================
  // 1. THEMES & VIEW NAVIGATION
  // ==========================================================================

  function getOriginClass(univ) {
    if (univ === 'to_you' || univ === 'toyou') return 'theme-toyou';
    if (univ === 'shadow') return 'theme-shadow';
    if (univ === 'pinwheel' || univ === 'abil' || univ === 'syma') return 'theme-pinwheel';
    if (univ === 'yawn' || univ === 'akhira') return 'theme-yawn';
    if (univ === 'us_again' || univ === 'usagain' || univ === 'ela') return 'theme-usagain';
    if (univ === 'ash' || univ === 'ruben') return 'theme-ash';
    if (univ === 'hot' || univ === 'royan') return 'theme-hot';
    return 'theme-kidult';
  }

  function getUniverseTitle(univ) {
    if (univ === 'kidult' || univ === 'nyanya') return "KIDULT · NYANYA'S UNIVERSE";
    if (univ === 'to_you' || univ === 'toyou' || univ === 'lala') return "TO YOU · LALA'S UNIVERSE";
    if (univ === 'shadow' || univ === 'lele') return "SHADOW · LELE'S UNIVERSE";
    if (univ === 'pinwheel' || univ === 'abil' || univ === 'syma') return "PINWHEEL · SYMA'S UNIVERSE";
    if (univ === 'yawn' || univ === 'akhira') return "YAWN · AKHIRA'S UNIVERSE";
    if (univ === 'us_again' || univ === 'usagain' || univ === 'ela') return "US AGAIN · ELA'S UNIVERSE 🪷";
    if (univ === 'ash' || univ === 'ruben') return "ASH · RUBEN'S UNIVERSE 🐉";
    if (univ === 'hot' || univ === 'royan') return "HOT · ROYAN'S UNIVERSE 🎆";
    return 'OUR LITTLE UNIVERSE';
  }

  function formatUniverseDisplayLabel(univOrChar) {
    const normalizedUniv = normalizeMailboxUniverseId(univOrChar) || String(univOrChar || '').toLowerCase();
    const labels = {
      kidult: 'KIDULT',
      to_you: 'TO YOU',
      shadow: 'SHADOW',
      pinwheel: 'PINWHEEL',
      yawn: 'YAWN',
      us_again: 'US AGAIN',
      ash: 'ASH',
      hot: 'HOT'
    };
    return labels[normalizedUniv] || String(univOrChar || 'OLU').toUpperCase();
  }

  function resolveAuthenticatedMailboxOwner(explicitUser = undefined) {
    const authUser = explicitUser === null
      ? null
      : (explicitUser || auth?.currentUser || activeAuthUser || null);
    if (!authUser || !authUser.uid) {
      return { authUser: null, charKey: null, ownerUniverse: null };
    }
    const ctx = resolveVerifiedUniverseContext(authUser);
    if (!ctx || !ctx.charKey || !CANONICAL_CHARACTERS[ctx.charKey]) {
      return { authUser: null, charKey: null, ownerUniverse: null };
    }
    // Verify UID strictly matches canonical profile
    if (CANONICAL_CHARACTERS[ctx.charKey].uid !== authUser.uid) {
      const uidMatched = Object.values(CANONICAL_CHARACTERS).find(c => c.uid === authUser.uid);
      if (!uidMatched) {
        return { authUser: null, charKey: null, ownerUniverse: null };
      }
      return {
        authUser,
        charKey: uidMatched.id,
        ownerUniverse: getMailboxUniverseIdForCharacter(uidMatched.id)
      };
    }
    return {
      authUser,
      charKey: ctx.charKey,
      ownerUniverse: ctx.universeId
    };
  }

  function applyMailboxThemeAndHeader() {
    const themeUniv = activeOwnerUniverse || activeOriginUniverse || null;
    viewKotakPos.classList.remove(
      'theme-kidult', 'theme-toyou', 'theme-to_you', 'theme-shadow',
      'theme-pinwheel', 'theme-yawn', 'theme-usagain', 'theme-ash', 'theme-hot', 'theme-royan'
    );
    if (themeUniv) {
      viewKotakPos.classList.add(getOriginClass(themeUniv));
    }

    if (mailboxUnivTag) {
      mailboxUnivTag.textContent = activeOwnerUniverse
        ? getUniverseTitle(activeOwnerUniverse)
        : (activeOriginUniverse ? getUniverseTitle(activeOriginUniverse) : 'OUR LITTLE UNIVERSE');
    }

    updateUserChip();
  }

  const MAILBOX_SESSION_KEY = 'olu_mailbox_session_v1';

  function saveMailboxTabSession() {
    try {
      if (typeof sessionStorage === 'undefined') return;
      if (!activeAuthUser?.uid || !activeUserCharKey || !activeOwnerUniverse) return;
      if (!viewKotakPos.classList.contains('active')) return;
      sessionStorage.setItem(MAILBOX_SESSION_KEY, JSON.stringify({
        uid: activeAuthUser.uid,
        charKey: activeUserCharKey,
        ownerUniverse: activeOwnerUniverse,
        originUniverse: activeOriginUniverse || activeOwnerUniverse,
        tab: currentTab || 'inbox',
        updatedAt: Date.now()
      }));
    } catch (_) {}
  }

  function clearMailboxTabSession() {
    try {
      if (typeof sessionStorage === 'undefined') return;
      sessionStorage.removeItem(MAILBOX_SESSION_KEY);
    } catch (_) {}
  }

  function openKotakPos(originUniverse = null, fromCharKey = null, initialTab = 'inbox', prefillOptions = null) {
    const prevUid = activeAuthUser?.uid || null;
    const owner = resolveAuthenticatedMailboxOwner();
    activeAuthUser = owner.authUser;
    activeUserCharKey = owner.charKey;
    activeOwnerUniverse = owner.ownerUniverse;

    const normalizedOrigin = normalizeMailboxUniverseId(originUniverse) || activeOwnerUniverse || null;
    activeOriginUniverse = normalizedOrigin;

    // If account changed since last open, immediately drop prior user's letters, recipient & listener
    if (prevUid !== (activeAuthUser?.uid || null)) {
      lettersSyncGeneration++;
      if (unsubscribeRealtime) {
        try { unsubscribeRealtime(); } catch (_) {}
        unsubscribeRealtime = null;
      }
      allLetters = [];
      lettersLoadError = '';
      selectedRecipientChar = null;
      activeReplyContext = null;
      pendingClientRequestId = null;
    }

    // Apply verified owner's theme, header universe title & profile chip (never Nyanya fallback!)
    applyMailboxThemeAndHeader();

    // Default paper theme matches owner's universe (or visited origin if unauthenticated preview)
    const paperSourceUniv = activeOwnerUniverse || normalizedOrigin;
    if (paperSourceUniv === 'to_you') {
      selectPaperTheme('morning');
    } else if (paperSourceUniv === 'shadow') {
      selectPaperTheme('crystal');
    } else if (paperSourceUniv === 'pinwheel') {
      selectPaperTheme('pinwheel');
    } else if (paperSourceUniv === 'yawn') {
      selectPaperTheme('lightning');
    } else if (paperSourceUniv === 'us_again') {
      selectPaperTheme('lotus');
    } else if (paperSourceUniv === 'ash') {
      selectPaperTheme('dragon');
    } else if (paperSourceUniv === 'hot') {
      selectPaperTheme('elven');
    } else {
      selectPaperTheme('dreamy');
    }

    // Smart recipient pre-selection ONLY when explicit prefill/reply or visiting a friend's universe (NEVER default to Nyanya!)
    const visitedHostChar = normalizedOrigin ? normalizeMailboxCharacterKey(normalizedOrigin) : null;
    if (prefillOptions?.recipientCharacter) {
      const normRec = normalizeMailboxCharacterKey(prefillOptions.recipientCharacter);
      selectedRecipientChar = (normRec && normRec !== activeUserCharKey) ? normRec : null;
    } else if (visitedHostChar && visitedHostChar !== activeUserCharKey) {
      selectedRecipientChar = visitedHostChar;
    } else if (selectedRecipientChar === activeUserCharKey) {
      selectedRecipientChar = null;
    }

    if (prefillOptions && typeof prefillOptions.body === 'string' && prefillOptions.body.trim()) {
      if (inputBody) {
        inputBody.value = prefillOptions.body.trim().slice(0, 4000);
        if (bodyCounter) bodyCounter.textContent = `${inputBody.value.length} / 4000`;
      }
      if (typeof prefillOptions.title === 'string' && prefillOptions.title.trim() && inputTitle) {
        inputTitle.value = prefillOptions.title.trim().slice(0, 120);
        if (titleCounter) titleCounter.textContent = `${inputTitle.value.length} / 120`;
      }
      pendingClientRequestId = null;
    }

    ensureDynamicControls();
    showComposeError('');
    renderReplyBanner();

    // Show View
    viewKotakPos.classList.add('active');
    viewKotakPos.setAttribute('aria-hidden', 'false');

    // Sync UI elements
    renderRecipientCards();
    switchTab(initialTab || 'inbox');
    saveMailboxTabSession();

    // Subscribe strictly to authenticated user's own letters
    syncLettersData();
  }

  function closeKotakPos() {
    clearMailboxTabSession();
    lettersSyncGeneration++;
    closeReadModal();
    if (unsubscribeRealtime) {
      try { unsubscribeRealtime(); } catch (_) {}
      unsubscribeRealtime = null;
    }

    viewKotakPos.classList.remove('active');
    viewKotakPos.setAttribute('aria-hidden', 'true');

    if (typeof onNavigateBack === 'function') {
      onNavigateBack(activeOriginUniverse || activeOwnerUniverse || null);
    } else {
      // Safe fallback strictly to verified origin/owner universe (NEVER silently default to KIDULT)
      const targetViewId = getUniverseViewId(activeOriginUniverse)
        || getUniverseViewId(activeOwnerUniverse)
        || 'view-private-universe';

      const targetEl = document.getElementById(targetViewId) || document.getElementById('view-selection');
      if (targetEl) {
        targetEl.classList.add('active');
        targetEl.setAttribute('aria-hidden', 'false');
      }
    }
  }

  function syncKotakPosActiveCharacter(charKey, user = null) {
    const prevUid = activeAuthUser?.uid || null;
    const owner = resolveAuthenticatedMailboxOwner(user);

    activeAuthUser = owner.authUser;
    activeUserCharKey = owner.charKey;
    activeOwnerUniverse = owner.ownerUniverse;
    if (owner.ownerUniverse && (!activeOriginUniverse || prevUid !== (activeAuthUser?.uid || null))) {
      activeOriginUniverse = owner.ownerUniverse;
    }

    if (!activeAuthUser) {
      activeOriginUniverse = null;
      clearMailboxTabSession();
    }
    if (!activeAuthUser || prevUid !== activeAuthUser.uid) {
      lettersSyncGeneration++;
      clearMailboxTabSession();
      if (unsubscribeRealtime) {
        try { unsubscribeRealtime(); } catch (_) {}
        unsubscribeRealtime = null;
      }
      allLetters = [];
      lettersLoadError = '';
      isLoadingLetters = false;
      selectedRecipientChar = null;
      activeReplyContext = null;
      pendingClientRequestId = null;
      closeReadModal();
    }
    applyMailboxThemeAndHeader();
    renderRecipientCards();
    if (viewKotakPos.classList.contains('active')) {
      syncLettersData();
    } else {
      renderLetters();
    }
  }

  function updateUserChip() {
    const config = activeUserCharKey ? CANONICAL_CHARACTERS[activeUserCharKey] : null;
    if (!config) {
      if (userAvatarEl) {
        userAvatarEl.removeAttribute('src');
        userAvatarEl.alt = 'Belum Login';
        userAvatarEl.style.visibility = 'hidden';
      }
      if (userNameEl) {
        userNameEl.textContent = 'Belum Login';
      }
      return;
    }
    if (userAvatarEl) {
      userAvatarEl.src = config.avatar || `/assets/avatar_${activeUserCharKey}_hd.png`;
      userAvatarEl.alt = config.name;
      userAvatarEl.style.visibility = 'visible';
    }
    if (userNameEl) {
      userNameEl.textContent = `${config.name} ${config.symbol || ''}`.trim();
    }
  }

  // ==========================================================================
  // 2. RECIPIENT CARDS SELECTION
  // ==========================================================================

  function updateSelectedRecipientHint() {
    ensureDynamicControls();
    if (!recipientHintEl) return;
    const cfg = selectedRecipientChar ? CANONICAL_CHARACTERS[selectedRecipientChar] : null;
    if (cfg && selectedRecipientChar !== activeUserCharKey) {
      recipientHintEl.textContent = `✓ Penerima dipilih: ${cfg.name} ${cfg.symbol || ''} · Universe ${cfg.universe}`;
      recipientHintEl.style.color = 'rgba(167, 243, 208, 0.95)';
    } else {
      recipientHintEl.textContent = '✦ Pilih salah satu pemilik universe tujuan sebelum mengirim surat.';
      recipientHintEl.style.color = 'rgba(226, 232, 240, 0.8)';
    }
  }

  function renderRecipientCards() {
    if (!recipientCardsContainer) return;
    recipientCardsContainer.innerHTML = '';

    const allKeys = Object.keys(CANONICAL_CHARACTERS);
    const candidates = allKeys.filter(k => k !== activeUserCharKey);

    // NEVER silently default to Nyanya (or candidates[0])! Require explicit recipient choice.
    if (selectedRecipientChar && !candidates.includes(selectedRecipientChar)) {
      selectedRecipientChar = null;
    }

    candidates.forEach(k => {
      const cfg = CANONICAL_CHARACTERS[k];
      if (!cfg) return;
      const univId = getMailboxUniverseIdForCharacter(k) || '';

      const card = document.createElement('div');
      card.className = `recipient-option-card ${selectedRecipientChar === k ? 'selected' : ''}`;
      card.setAttribute('data-recipient', k);
      card.setAttribute('data-recipient-uid', cfg.uid || '');
      card.setAttribute('data-recipient-universe', univId);

      card.innerHTML = `
        <img src="${cfg.avatar || `/assets/avatar_${k}_hd.png`}" alt="${cfg.name}" class="recipient-card-avatar">
        <div class="recipient-card-text">
          <span class="recipient-card-name">${cfg.name} ${cfg.symbol || ''}</span>
          <span class="recipient-card-univ">Universe ${cfg.universe}</span>
        </div>
      `;

      card.addEventListener('click', () => {
        selectedRecipientChar = k;
        pendingClientRequestId = null;
        showComposeError('');
        recipientCardsContainer.querySelectorAll('.recipient-option-card').forEach(c => {
          c.classList.toggle('selected', c.getAttribute('data-recipient') === k);
        });
        updateSelectedRecipientHint();
      });

      recipientCardsContainer.appendChild(card);
    });

    updateSelectedRecipientHint();
  }

  // ==========================================================================
  // 3. PAPER THEME SELECTOR
  // ==========================================================================

  function selectPaperTheme(themeKey) {
    selectedPaperTheme = themeKey || 'dreamy';
    if (!paperSelectorContainer) return;
    paperSelectorContainer.querySelectorAll('.paper-theme-pill').forEach(btn => {
      btn.classList.toggle('selected', btn.getAttribute('data-paper') === themeKey);
    });
  }

  if (paperSelectorContainer) {
    paperSelectorContainer.querySelectorAll('.paper-theme-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const theme = btn.getAttribute('data-paper');
        selectPaperTheme(theme);
      });
    });
  }

  // ==========================================================================
  // 4. TAB NAVIGATION
  // ==========================================================================

  function switchTab(tabName) {
    currentTab = tabName;

    // Tabs
    [tabInbox, tabCompose, tabSent].forEach(btn => {
      if (!btn) return;
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
    });

    // Panels
    [panelInbox, panelCompose, panelSent].forEach(p => {
      if (!p) return;
      p.classList.remove('active');
    });

    if (tabName === 'inbox' && panelInbox) panelInbox.classList.add('active');
    else if (tabName === 'compose' && panelCompose) panelCompose.classList.add('active');
    else if (tabName === 'sent' && panelSent) panelSent.classList.add('active');

    saveMailboxTabSession();
    renderLetters();
  }

  if (tabInbox) tabInbox.addEventListener('click', () => switchTab('inbox'));
  if (tabCompose) tabCompose.addEventListener('click', () => switchTab('compose'));
  if (tabSent) tabSent.addEventListener('click', () => switchTab('sent'));
  if (btnEmptyInboxCompose) btnEmptyInboxCompose.addEventListener('click', () => switchTab('compose'));
  if (btnEmptySentCompose) btnEmptySentCompose.addEventListener('click', () => switchTab('compose'));
  if (btnMailboxReturn) btnMailboxReturn.addEventListener('click', closeKotakPos);

  // Form Character Counters & Draft Change Tracking
  if (inputTitle && titleCounter) {
    inputTitle.addEventListener('input', () => {
      titleCounter.textContent = `${inputTitle.value.length} / 120`;
      pendingClientRequestId = null;
      showComposeError('');
    });
  }
  if (inputBody && bodyCounter) {
    inputBody.addEventListener('input', () => {
      bodyCounter.textContent = `${inputBody.value.length} / 4000`;
      pendingClientRequestId = null;
      showComposeError('');
    });
  }
  if (btnCancelCompose) {
    btnCancelCompose.addEventListener('click', () => {
      showComposeError('');
      switchTab('inbox');
    });
  }

  // ==========================================================================
  // 5. LETTERS DATA SYNC & RENDERING
  // ==========================================================================

  function syncLettersData() {
    ensureDynamicControls();
    if (syncTimeoutId) {
      clearTimeout(syncTimeoutId);
      syncTimeoutId = null;
    }

    const myGen = ++lettersSyncGeneration;
    const owner = resolveAuthenticatedMailboxOwner();
    activeAuthUser = owner.authUser;
    activeUserCharKey = owner.charKey;
    activeOwnerUniverse = owner.ownerUniverse;
    applyMailboxThemeAndHeader();

    allLetters = [];
    lettersLoadError = '';
    if (!activeAuthUser || !activeAuthUser.uid) {
      isLoadingLetters = false;
      if (unsubscribeRealtime) {
        try { unsubscribeRealtime(); } catch (_) {}
        unsubscribeRealtime = null;
      }
      renderLetters();
      return;
    }

    const targetUid = activeAuthUser.uid;

    // Load cached letters strictly for this authenticated UID
    let hasCached = false;
    try {
      const cached = JSON.parse(localStorage.getItem(`olu_letters_${targetUid}`) || '[]');
      if (Array.isArray(cached) && cached.length > 0) {
        allLetters = cached
          .map(normalizeLetterRecord)
          .filter(l => l && (l.senderUid === targetUid || l.recipientUid === targetUid));
        hasCached = allLetters.length > 0;
      }
    } catch (_) {}

    isLoadingLetters = !hasCached;
    renderLetters();

    // Clean previous listener strictly before opening new UID subscription
    if (unsubscribeRealtime) {
      try { unsubscribeRealtime(); } catch (_) {}
      unsubscribeRealtime = null;
    }

    if (isLoadingLetters) {
      syncTimeoutId = setTimeout(() => {
        if (myGen !== lettersSyncGeneration || activeAuthUser?.uid !== targetUid) return;
        if (isLoadingLetters) {
          isLoadingLetters = false;
          renderLetters();
        }
      }, 3000);
    }

    // Subscribe realtime strictly bound to targetUid & myGen (prevents cross-account race leaks!)
    unsubscribeRealtime = dbSubscribeLetters(activeAuthUser, (letters) => {
      if (myGen !== lettersSyncGeneration || activeAuthUser?.uid !== targetUid) return;
      if (syncTimeoutId) {
        clearTimeout(syncTimeoutId);
        syncTimeoutId = null;
      }
      isLoadingLetters = false;
      lettersLoadError = '';
      allLetters = (letters || [])
        .map(normalizeLetterRecord)
        .filter(l => l && (l.senderUid === targetUid || l.recipientUid === targetUid));
      renderLetters();
    }, (err) => {
      if (myGen !== lettersSyncGeneration || activeAuthUser?.uid !== targetUid) return;
      console.warn('Realtime letters error:', err);
      // Fallback one-time fetch
      dbFetchLetters(activeAuthUser, { throwOnPermissionError: true }).then(letters => {
        if (myGen !== lettersSyncGeneration || activeAuthUser?.uid !== targetUid) return;
        if (syncTimeoutId) {
          clearTimeout(syncTimeoutId);
          syncTimeoutId = null;
        }
        isLoadingLetters = false;
        lettersLoadError = '';
        allLetters = (letters || [])
          .map(normalizeLetterRecord)
          .filter(l => l && (l.senderUid === targetUid || l.recipientUid === targetUid));
        renderLetters();
      }).catch((fetchErr) => {
        if (myGen !== lettersSyncGeneration || activeAuthUser?.uid !== targetUid) return;
        if (syncTimeoutId) {
          clearTimeout(syncTimeoutId);
          syncTimeoutId = null;
        }
        isLoadingLetters = false;
        allLetters = [];
        lettersLoadError = fetchErr?.message || err?.message || 'Gagal memuat surat dari server.';
        if (onShowToast) onShowToast(`⚠️ Gagal memuat surat: ${lettersLoadError}`);
        renderLetters();
      });
    });
  }

  async function forceRefreshInbox() {
    ensureDynamicControls();
    const authUser = auth?.currentUser || null;
    if (!authUser || !authUser.uid) {
      if (onShowToast) onShowToast('Sesi pengguna tidak valid. Silakan login terlebih dahulu.');
      return;
    }
    const targetUid = authUser.uid;
    const myGen = ++lettersSyncGeneration;
    isLoadingLetters = allLetters.length === 0;
    lettersLoadError = '';
    renderLetters();
    if (btnRefreshInbox) {
      btnRefreshInbox.disabled = true;
      btnRefreshInbox.innerHTML = '<span>⏳</span><span>Menyegarkan...</span>';
    }
    try {
      const letters = await dbFetchLetters(authUser, { throwOnPermissionError: true });
      if (myGen !== lettersSyncGeneration || (auth?.currentUser?.uid && auth.currentUser.uid !== targetUid)) return;
      isLoadingLetters = false;
      lettersLoadError = '';
      allLetters = (letters || [])
        .map(normalizeLetterRecord)
        .filter(l => l && (l.senderUid === targetUid || l.recipientUid === targetUid));
      renderLetters();
      if (onShowToast) onShowToast('🔄 Kotak Pos telah disegarkan dengan data terbaru.');
    } catch (err) {
      if (myGen !== lettersSyncGeneration) return;
      console.warn('Refresh inbox failed:', err);
      isLoadingLetters = false;
      allLetters = [];
      lettersLoadError = err?.message || 'Gagal menyegarkan kotak pos. Coba lagi saat koneksi stabil.';
      renderLetters();
      if (onShowToast) onShowToast(`⚠️ Gagal memuat surat: ${lettersLoadError}`);
    } finally {
      if (btnRefreshInbox) {
        btnRefreshInbox.disabled = false;
        btnRefreshInbox.innerHTML = '<span>🔄</span><span>Segarkan</span>';
      }
    }
  }

  function formatDate(timestamp) {
    if (!timestamp) return 'Baru saja';
    try {
      const d = new Date(timestamp);
      return d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (_) {
      return String(timestamp);
    }
  }

  function renderLetters() {
    ensureDynamicControls();
    const currentUid = activeAuthUser?.uid || '';

    // Filter letters strictly to active authenticated participant
    const inboxLetters = currentUid
      ? allLetters.filter(l => l.recipientUid === currentUid && !l.deletedByRecipient)
      : [];

    const sentLetters = currentUid
      ? allLetters.filter(l => l.senderUid === currentUid && !l.deletedBySender)
      : [];

    // Calculate unread count
    const unreadCount = inboxLetters.filter(l => !l.read).length;
    if (unreadCounterBadge) {
      if (unreadCount > 0) {
        unreadCounterBadge.style.display = 'inline-flex';
        unreadCounterBadge.textContent = String(unreadCount);
      } else {
        unreadCounterBadge.style.display = 'none';
      }
    }

    if (inboxTotalEl) inboxTotalEl.textContent = String(inboxLetters.length);
    if (sentTotalEl) sentTotalEl.textContent = String(sentLetters.length);

    // Render Inbox (Loading -> Error -> Empty -> Cards)
    if (inboxGrid) {
      inboxGrid.innerHTML = '';
      if (isLoadingLetters && inboxLetters.length === 0) {
        if (inboxLoadingEl) inboxLoadingEl.style.display = 'flex';
        if (inboxErrorEl) inboxErrorEl.style.display = 'none';
        if (emptyInbox) emptyInbox.style.display = 'none';
      } else if (lettersLoadError && inboxLetters.length === 0) {
        if (inboxLoadingEl) inboxLoadingEl.style.display = 'none';
        if (inboxErrorEl) {
          inboxErrorEl.style.display = 'flex';
          const desc = inboxErrorEl.querySelector('#mailbox-inbox-error-desc');
          if (desc) desc.textContent = lettersLoadError;
        }
        if (emptyInbox) emptyInbox.style.display = 'none';
      } else if (inboxLetters.length === 0) {
        if (inboxLoadingEl) inboxLoadingEl.style.display = 'none';
        if (inboxErrorEl) inboxErrorEl.style.display = 'none';
        if (emptyInbox) emptyInbox.style.display = 'flex';
      } else {
        if (inboxLoadingEl) inboxLoadingEl.style.display = 'none';
        if (inboxErrorEl) inboxErrorEl.style.display = 'none';
        if (emptyInbox) emptyInbox.style.display = 'none';
        inboxLetters.forEach(letter => {
          inboxGrid.appendChild(createLetterCard(letter, 'inbox'));
        });
      }
    }

    // Render Sent (Loading -> Error -> Empty -> Cards — never mask server errors as empty!)
    if (sentGrid) {
      sentGrid.innerHTML = '';
      if (isLoadingLetters && sentLetters.length === 0) {
        if (sentLoadingEl) sentLoadingEl.style.display = 'flex';
        if (sentErrorEl) sentErrorEl.style.display = 'none';
        if (emptySent) emptySent.style.display = 'none';
      } else if (lettersLoadError && sentLetters.length === 0) {
        if (sentLoadingEl) sentLoadingEl.style.display = 'none';
        if (sentErrorEl) {
          sentErrorEl.style.display = 'flex';
          const desc = sentErrorEl.querySelector('#mailbox-sent-error-desc');
          if (desc) desc.textContent = lettersLoadError;
        }
        if (emptySent) emptySent.style.display = 'none';
      } else if (sentLetters.length === 0) {
        if (sentLoadingEl) sentLoadingEl.style.display = 'none';
        if (sentErrorEl) sentErrorEl.style.display = 'none';
        if (emptySent) emptySent.style.display = 'flex';
      } else {
        if (sentLoadingEl) sentLoadingEl.style.display = 'none';
        if (sentErrorEl) sentErrorEl.style.display = 'none';
        if (emptySent) emptySent.style.display = 'none';
        sentLetters.forEach(letter => {
          sentGrid.appendChild(createLetterCard(letter, 'sent'));
        });
      }
    }
  }

  function createLetterCard(letter, mode = 'inbox') {
    const normalized = normalizeLetterRecord(letter) || letter;
    const card = document.createElement('article');
    const isUnread = mode === 'inbox' && !normalized.read;
    card.className = `letter-card ${isUnread ? 'is-unread' : ''}`;
    card.setAttribute('data-letter-id', normalized.id);

    const isInbox = mode === 'inbox';
    const otherCharKey = isInbox
      ? normalizeMailboxCharacterKey(normalized.senderCharacter)
      : normalizeMailboxCharacterKey(normalized.recipientCharacter);
    const otherAvatar = (isInbox ? normalized.senderAvatar : normalized.recipientAvatar)
      || (otherCharKey ? CANONICAL_CHARACTERS[otherCharKey]?.avatar : '')
      || '';
    const otherName = isInbox ? normalized.senderName : normalized.recipientName;
    const otherUniv = isInbox
      ? (normalized.senderUniverseId || normalized.universeOrigin || normalized.senderCharacter)
      : (normalized.recipientUniverseId || normalized.recipientCharacter);
    const prefix = isInbox ? 'Dari:' : 'Untuk:';

    const statusBadgeHtml = isInbox
      ? (normalized.read
          ? '<span class="letter-status-badge read">✓ Sudah Dibaca</span>'
          : '<span class="letter-status-badge unread">💌 Surat Baru</span>')
      : (normalized.read
          ? '<span class="letter-status-badge read">✓✓ Dibaca Sahabat</span>'
          : '<span class="letter-status-badge unread">📬 Tersampaikan</span>');

    const replyTagHtml = normalized.replyToMessageId
      ? '<span class="letter-paper-pill" style="opacity:0.9;">↩ Balasan</span>'
      : '';
    const paperName = LETTER_PAPER_THEMES[normalized.paperTheme]?.name || 'Surat Klasik';

    card.innerHTML = `
      <div class="letter-card-header">
        <div class="letter-author-info">
          <img src="${otherAvatar}" alt="${escapeHtml(otherName || 'Sahabat')}" class="letter-author-avatar">
          <div>
            <div class="letter-author-name">${prefix} ${escapeHtml(otherName || 'Sahabat')}</div>
            <div class="letter-author-univ">UNIVERSE ${escapeHtml(formatUniverseDisplayLabel(otherUniv))}</div>
          </div>
        </div>
        ${statusBadgeHtml}
      </div>

      <h3 class="letter-card-title">${escapeHtml(normalized.title || 'Surat Tanpa Judul')}</h3>
      <p class="letter-card-snippet">${escapeHtml(normalized.body || '')}</p>

      <div class="letter-card-footer">
        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
          <span class="letter-paper-pill">📜 ${escapeHtml(paperName)}</span>
          ${replyTagHtml}
        </div>
        <div class="letter-actions-group">
          <span>${formatDate(normalized.createdAt)}</span>
          <button type="button" class="btn-letter-icon-action btn-delete-card" title="Hapus Surat" aria-label="Hapus Surat">
            🗑️
          </button>
        </div>
      </div>
    `;

    // Click card to read
    card.addEventListener('click', (e) => {
      if (e.target.closest('.btn-delete-card')) return;
      openReadModal(normalized);
    });

    // Delete card button
    const btnDel = card.querySelector('.btn-delete-card');
    btnDel?.addEventListener('click', (e) => {
      e.stopPropagation();
      handleDeleteLetter(normalized);
    });

    return card;
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // ==========================================================================
  // 6. READ LETTER MODAL
  // ==========================================================================

  function getLetterConversationThread(targetLetter) {
    if (!targetLetter || !activeAuthUser?.uid) return [];
    const uid = activeAuthUser.uid;
    const visibleLetters = allLetters.filter(l => {
      if (!l || (l.senderUid !== uid && l.recipientUid !== uid)) return false;
      if (l.senderUid === uid && l.deletedBySender) return false;
      if (l.recipientUid === uid && l.deletedByRecipient) return false;
      return true;
    });

    const byId = new Map();
    const childrenByParent = new Map();
    for (const l of visibleLetters) {
      byId.set(l.id, l);
      if (l.replyToMessageId) {
        if (!childrenByParent.has(l.replyToMessageId)) {
          childrenByParent.set(l.replyToMessageId, []);
        }
        childrenByParent.get(l.replyToMessageId).push(l.id);
      }
    }

    // Walk up to root of replyToMessageId chain (with cycle guard)
    let root = byId.get(targetLetter.id) || targetLetter;
    const visitedUp = new Set([root.id]);
    while (root.replyToMessageId && byId.has(root.replyToMessageId) && !visitedUp.has(root.replyToMessageId)) {
      root = byId.get(root.replyToMessageId);
      visitedUp.add(root.id);
    }

    // BFS downward from root
    const thread = [];
    const visitedDown = new Set([root.id]);
    const queue = [root];
    while (queue.length > 0) {
      const node = queue.shift();
      thread.push(node);
      const childIds = childrenByParent.get(node.id) || [];
      for (const cid of childIds) {
        if (!visitedDown.has(cid) && byId.has(cid)) {
          visitedDown.add(cid);
          queue.push(byId.get(cid));
        }
      }
    }

    thread.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    return thread;
  }

  function renderThreadHistorySection(activeLetter) {
    const scrollContainer = sheetCard?.querySelector('.letter-sheet-scroll');
    if (!scrollContainer) return;
    let threadWrap = scrollContainer.querySelector('#mailbox-letter-thread-section');
    const thread = getLetterConversationThread(activeLetter);

    if (thread.length <= 1) {
      if (threadWrap) threadWrap.remove();
      return;
    }

    if (!threadWrap) {
      threadWrap = document.createElement('section');
      threadWrap.id = 'mailbox-letter-thread-section';
      threadWrap.className = 'letter-thread-section';
      scrollContainer.appendChild(threadWrap);
    }

    const currentUid = activeAuthUser?.uid || '';
    threadWrap.innerHTML = `
      <div class="letter-thread-header">
        <span>💬 Rangkaian Percakapan (${thread.length} surat)</span>
      </div>
      <div class="letter-thread-list">
        ${thread.map((item, idx) => {
          const isCurrent = item.id === activeLetter.id;
          const sentByMe = item.senderUid === currentUid;
          const readPill = sentByMe
            ? (item.read ? '✓✓ Dibaca' : '📬 Terkirim')
            : (item.read ? '✓ Dibaca' : '💌 Baru');
          const snippet = String(item.body || '').replace(/\s+/g, ' ').slice(0, 90);
          return `
            <button type="button" class="letter-thread-item ${isCurrent ? 'current' : ''}" data-thread-letter-id="${escapeHtml(item.id)}">
              <div class="letter-thread-item-top">
                <strong>#${idx + 1} · ${sentByMe ? `Anda → ${escapeHtml(item.recipientName || item.recipientCharacter)}` : `${escapeHtml(item.senderName || item.senderCharacter)} → Anda`}</strong>
                <span>${readPill} · ${escapeHtml(formatDate(item.createdAt))}</span>
              </div>
              <div class="letter-thread-item-title">${escapeHtml(item.title || 'Surat Tanpa Judul')}</div>
              <div class="letter-thread-item-snippet">${escapeHtml(snippet)}${(item.body || '').length > 90 ? '...' : ''}</div>
            </button>
          `;
        }).join('')}
      </div>
    `;

    threadWrap.querySelectorAll('.letter-thread-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-thread-letter-id');
        const target = allLetters.find(l => l.id === id);
        if (target && target.id !== activeLetter.id) {
          openReadModal(target);
        }
      });
    });
  }

  function openReadModal(letter) {
    const normalized = normalizeLetterRecord(letter) || letter;
    // Enforce client-side participant boundary before rendering modal
    if (!activeAuthUser || (normalized.senderUid !== activeAuthUser.uid && normalized.recipientUid !== activeAuthUser.uid)) {
      if (onShowToast) onShowToast('🔒 Akses ditolak: surat ini bukan ditujukan untuk akunmu.');
      return;
    }

    activeModalLetter = normalized;
    if (!readModal || !sheetCard) return;

    const isRecipient = normalized.recipientUid === activeAuthUser.uid;
    sheetCard.className = `letter-sheet-card paper-${normalized.paperTheme || 'dreamy'}`;

    const senderCharForAvatar = normalizeMailboxCharacterKey(normalized.senderCharacter);
    if (sheetAvatar) sheetAvatar.src = normalized.senderAvatar || (senderCharForAvatar ? CANONICAL_CHARACTERS[senderCharForAvatar]?.avatar : '') || '';
    if (sheetName) sheetName.textContent = normalized.senderName || 'Sahabat';
    if (sheetSub) {
      const originLabel = formatUniverseDisplayLabel(normalized.senderUniverseId || normalized.universeOrigin || normalized.senderCharacter);
      const recipientLabel = formatUniverseDisplayLabel(normalized.recipientUniverseId || normalized.recipientCharacter);
      const replySuffix = normalized.replyToMessageId ? ' · ↩ Lanjutan Percakapan' : '';
      sheetSub.textContent = isRecipient
        ? `DARI UNIVERSE ${originLabel}${replySuffix}`
        : `KEPADA ${String(normalized.recipientName || normalized.recipientCharacter || 'SAHABAT').toUpperCase()} (${recipientLabel})${replySuffix}`;
    }
    if (sheetDate) {
      const statusText = normalized.read
        ? (normalized.readAt ? ` · ✓✓ Dibaca ${formatDate(normalized.readAt)}` : ' · ✓ Sudah Dibaca')
        : (!isRecipient ? ' · 📬 Belum dibaca penerima' : '');
      sheetDate.textContent = `${formatDate(normalized.createdAt)}${statusText}`;
    }
    if (sheetTitle) sheetTitle.textContent = normalized.title || 'Surat Tanpa Judul';
    if (sheetBody) sheetBody.textContent = normalized.body || '';

    // Allow both replying (from Inbox) and continuing an existing conversation (from Sent)
    if (btnSheetReply) {
      btnSheetReply.style.display = 'inline-flex';
      btnSheetReply.innerHTML = isRecipient
        ? '<span>✍️ Balas Surat</span>'
        : '<span>↩ Lanjutkan Percakapan</span>';
    }

    // Mark as read if user is the recipient and it's unread
    if (isRecipient && !normalized.read) {
      const prevRead = normalized.read;
      const prevReadAt = normalized.readAt;
      const now = Date.now();
      normalized.read = true;
      normalized.readAt = now;
      normalized.deliveryStatus = 'read';
      const idx = allLetters.findIndex(l => l.id === normalized.id);
      if (idx !== -1) {
        allLetters[idx] = { ...allLetters[idx], read: true, readAt: now, deliveryStatus: 'read' };
      }
      renderLetters();

      dbMarkLetterRead(normalized.id, activeAuthUser).catch(err => {
        console.warn('Error marking letter read in Firestore:', err);
        normalized.read = prevRead;
        normalized.readAt = prevReadAt;
        normalized.deliveryStatus = 'delivered';
        if (idx !== -1) {
          allLetters[idx] = { ...allLetters[idx], read: prevRead, readAt: prevReadAt, deliveryStatus: 'delivered' };
        }
        renderLetters();
      });
    }

    renderThreadHistorySection(normalized);

    readModal.classList.add('open');
    readModal.setAttribute('aria-hidden', 'false');

    if (onTriggerSparkle) {
      onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 2);
    }
  }

  function closeReadModal() {
    activeModalLetter = null;
    if (readModal) {
      readModal.classList.remove('open');
      readModal.setAttribute('aria-hidden', 'true');
    }
  }

  if (btnSheetClose) btnSheetClose.addEventListener('click', closeReadModal);
  if (readModal) {
    readModal.addEventListener('click', (e) => {
      if (e.target === readModal) closeReadModal();
    });
  }

  // Reply / Continue Conversation from modal (supports both Inbox & Sent)
  if (btnSheetReply) {
    btnSheetReply.addEventListener('click', () => {
      if (!activeModalLetter) return;
      const isRecipient = activeAuthUser?.uid && activeModalLetter.recipientUid === activeAuthUser.uid;
      const targetChar = isRecipient
        ? (normalizeMailboxCharacterKey(activeModalLetter.senderCharacter)
          || normalizeMailboxCharacterKey(activeModalLetter.senderUniverseId || activeModalLetter.universeOrigin))
        : (normalizeMailboxCharacterKey(activeModalLetter.recipientCharacter)
          || normalizeMailboxCharacterKey(activeModalLetter.recipientUniverseId));
      if (!targetChar || targetChar === activeUserCharKey) {
        if (onShowToast) onShowToast('Tidak dapat membalas ke diri sendiri.');
        return;
      }

      const originalTitle = activeModalLetter.title || 'Surat';
      const originalId = activeModalLetter.id || activeModalLetter.messageId;
      const targetCfg = CANONICAL_CHARACTERS[targetChar] || {};

      activeReplyContext = {
        messageId: originalId,
        recipientCharacter: targetChar,
        recipientName: targetCfg.name || (isRecipient ? activeModalLetter.senderName : activeModalLetter.recipientName) || targetChar,
        originalTitle
      };
      pendingClientRequestId = null;

      closeReadModal();
      selectedRecipientChar = targetChar;
      renderRecipientCards();
      renderReplyBanner();
      showComposeError('');

      if (inputTitle) {
        inputTitle.value = `Balasan: ${originalTitle.replace(/^Balasan:\s*/i, '')}`.slice(0, 120);
        if (titleCounter) titleCounter.textContent = `${inputTitle.value.length} / 120`;
      }
      switchTab('compose');
      if (inputBody) inputBody.focus();
    });
  }

  // Delete from modal
  if (btnSheetDelete) {
    btnSheetDelete.addEventListener('click', () => {
      if (!activeModalLetter) return;
      handleDeleteLetter(activeModalLetter);
    });
  }

  // ==========================================================================
  // 7. DELETE LETTER (SOFT DELETE PER PARTY)
  // ==========================================================================

  async function handleDeleteLetter(letter) {
    if (!letter || !letter.id) return;
    const kpRestriction = typeof window !== 'undefined' && window.__oluRulesRestrictionCheck
      ? window.__oluRulesRestrictionCheck(activeOriginUniverse, 'mailbox')
      : null;
    if (kpRestriction?.blocked || kpRestriction?.viewOnly) {
      if (onShowToast) onShowToast('👁️ Mode View Only / Terbatas — Tidak dapat menghapus surat di universe ini.');
      return;
    }
    activeAuthUser = auth?.currentUser || null;
    if (!activeAuthUser || !activeAuthUser.uid) {
      if (onShowToast) onShowToast('Silakan login terlebih dahulu untuk menghapus surat.');
      return;
    }

    const isSender = letter.senderUid === activeAuthUser.uid;
    const confirmMsg = isSender
      ? 'Hapus surat ini dari Surat Terkirim milikmu? (Penerima tetap dapat membacanya di Surat Masuk miliknya)'
      : 'Hapus surat ini dari Surat Masuk milikmu? (Pengirim tetap dapat melihatnya di Surat Terkirim miliknya)';

    if (!window.confirm(confirmMsg)) return;

    try {
      await dbDeleteLetter(letter.id, activeAuthUser);

      // Local optimistic update
      const idx = allLetters.findIndex(l => l.id === letter.id);
      if (idx !== -1) {
        if (isSender) allLetters[idx].deletedBySender = true;
        else allLetters[idx].deletedByRecipient = true;
      }

      closeReadModal();
      renderLetters();

      if (onShowToast) onShowToast('🗑️ Surat berhasil dihapus dari kotak posmu.');
    } catch (err) {
      console.error('Error deleting letter:', err);
      if (onShowToast) onShowToast(`Gagal menghapus surat: ${err.message || 'Error permission'}`);
    }
  }

  // ==========================================================================
  // 8. COMPOSE & SEND LETTER
  // ==========================================================================

  if (btnSubmit) {
    btnSubmit.addEventListener('click', handleSendLetter);
  }

  async function handleSendLetter() {
    if (isSendingLetter) return;

    const kpRestriction = typeof window !== 'undefined' && window.__oluRulesRestrictionCheck
      ? window.__oluRulesRestrictionCheck(activeOriginUniverse, 'mailbox')
      : null;
    if (kpRestriction?.blocked) {
      const msg = '🔒 Akses Kotak Pos dibatasi oleh pemilik universe (My Universe, My Rules).';
      showComposeError(msg);
      if (onShowToast) onShowToast(msg);
      return;
    }
    if (kpRestriction?.viewOnly) {
      const msg = '👁️ Mode View Only — Tidak dapat mengirim surat baru di universe ini.';
      showComposeError(msg);
      if (onShowToast) onShowToast(msg);
      return;
    }

    activeAuthUser = auth?.currentUser || null;
    if (!activeAuthUser || !activeAuthUser.uid) {
      const msg = 'Silakan login terlebih dahulu dengan akun karaktermu untuk mengirim surat.';
      showComposeError(msg);
      if (onShowToast) onShowToast(msg);
      return;
    }

    const verifiedSender = normalizeMailboxCharacterKey(getVerifiedCharacterKey(activeAuthUser) || identifyUserCharacter(activeAuthUser));
    if (!verifiedSender) {
      const msg = 'Identitas akun pengirim belum terverifikasi sebagai karakter resmi Our Little Universe.';
      showComposeError(msg);
      if (onShowToast) onShowToast(msg);
      return;
    }
    activeUserCharKey = verifiedSender;

    const targetChar = normalizeMailboxCharacterKey(selectedRecipientChar);
    const targetConfig = targetChar ? CANONICAL_CHARACTERS[targetChar] : null;
    if (!targetChar || !targetConfig || !targetConfig.uid) {
      const msg = 'Penerima tidak valid. Pilih salah satu pemilik universe tujuan terlebih dahulu.';
      showComposeError(msg);
      if (onShowToast) onShowToast(msg);
      return;
    }
    if (targetChar === verifiedSender || targetConfig.uid === activeAuthUser.uid) {
      const msg = 'Penerima tidak valid: kamu tidak bisa mengirim surat ke dirimu sendiri.';
      showComposeError(msg);
      if (onShowToast) onShowToast(msg);
      return;
    }

    const title = inputTitle ? inputTitle.value.trim() : '';
    const body = inputBody ? inputBody.value.trim() : '';

    if (!title) {
      const msg = 'Mohon isi judul surat terlebih dahulu.';
      showComposeError(msg);
      if (onShowToast) onShowToast(msg);
      inputTitle?.focus();
      return;
    }
    if (!body) {
      const msg = 'Mohon tulis isi surat sebelum mengirim.';
      showComposeError(msg);
      if (onShowToast) onShowToast(msg);
      inputBody?.focus();
      return;
    }

    showComposeError('');
    isSendingLetter = true;
    if (btnSubmit) {
      btnSubmit.disabled = true;
      btnSubmit.innerHTML = '<span>⏳ Mengirim Surat...</span>';
    }

    // Generate/reuse idempotent request ID so retries NEVER create duplicate messages
    if (!pendingClientRequestId) {
      pendingClientRequestId = `req-${activeAuthUser.uid.slice(0, 8)}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    }

    let sendSucceeded = false;
    try {
      const sentPayload = await dbSendLetter({
        recipientCharacter: targetChar,
        recipientUid: targetConfig.uid,
        title,
        body,
        paperTheme: selectedPaperTheme,
        universeOrigin: activeOwnerUniverse || activeOriginUniverse || getMailboxUniverseIdForCharacter(verifiedSender),
        replyToMessageId: activeReplyContext?.messageId || null,
        clientRequestId: pendingClientRequestId
      });

      sendSucceeded = true;

      // Upsert idempotently into allLetters
      const existingIdx = allLetters.findIndex(l => l.id === sentPayload.id);
      if (existingIdx !== -1) {
        allLetters[existingIdx] = sentPayload;
      } else {
        allLetters.unshift(sentPayload);
      }

      // Reset draft & idempotency state ONLY after confirmed save
      pendingClientRequestId = null;
      activeReplyContext = null;
      renderReplyBanner();

      if (inputTitle) inputTitle.value = '';
      if (inputBody) inputBody.value = '';
      if (titleCounter) titleCounter.textContent = '0 / 120';
      if (bodyCounter) bodyCounter.textContent = '0 / 4000';

      const targetCfg = CANONICAL_CHARACTERS[targetChar] || {};
      if (onShowToast) {
        onShowToast(`✉✨ Surat berhasil dikirimkan ke Kotak Pos ${targetCfg.name || targetChar}!`);
      }
      if (onTriggerSparkle) {
        onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 2);
      }

      switchTab('sent');
    } catch (err) {
      console.error('Error sending letter:', err);
      const errMsg = err?.message || 'Gagal mengirim surat ke server. Draft suratmu masih aman dan bisa dicoba kirim ulang.';
      showComposeError(errMsg);
      if (onShowToast) {
        onShowToast(`Gagal mengirim surat: ${errMsg}`);
      }
    } finally {
      isSendingLetter = false;
      if (btnSubmit) {
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = sendSucceeded
          ? '<span>✉✨</span><span>Kirim Surat</span>'
          : '<span>🔁</span><span>Coba Kirim Ulang</span>';
      }
    }
  }

  // ==========================================================================
  // 9. RETURN PUBLIC API
  // ==========================================================================

  return {
    openKotakPos,
    closeKotakPos,
    syncKotakPosActiveCharacter,
    refreshKotakPos: forceRefreshInbox,
    switchTab
  };
}

