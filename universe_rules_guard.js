// universe_rules_guard.js
// RUNTIME FEATURE ENFORCEMENT, VIEW-ONLY PROTECTION & VISUAL SYNC ACROSS ALL 8 UNIVERSES

import {
  ACCESS_LEVELS,
  normalizeUniverseId,
  canAccessUniverseFeature,
  getActiveUniverseContext,
  onActiveUniverseRuleChange,
  isFeatureRestrictedInActiveUniverse
} from './universe_rules.js';

const FEATURE_SELECTOR_MAP = [
  // Gazebos
  { selector: '#btn-loc-pinwheel-gazebo', universeId: 'pinwheel', featureKey: 'gazebo' },
  { selector: '#btn-loc-yawn-gazebo, .btn-loc-yawn-gazebo', universeId: 'yawn', featureKey: 'gazebo' },
  { selector: '#btn-loc-usagain-gazebo', universeId: 'us_again', featureKey: 'gazebo' },
  { selector: '#btn-loc-ash-gazebo, .btn-loc-ash-gazebo', universeId: 'ash', featureKey: 'gazebo' },
  { selector: '#btn-loc-hot-gazebo, .btn-loc-hot-gazebo', universeId: 'hot', featureKey: 'gazebo' },

  // Observatory / Star Messages
  { selector: '#btn-loc-pinwheel-observatory', universeId: 'pinwheel', featureKey: 'observatory' },
  { selector: '#btn-loc-yawn-observatory, .btn-loc-yawn-observatory', universeId: 'yawn', featureKey: 'observatory' },
  { selector: '#btn-loc-usagain-observatory, .btn-loc-usagain-observatory', universeId: 'us_again', featureKey: 'observatory' },
  { selector: '#btn-loc-ash-observatory, .btn-loc-ash-observatory', universeId: 'ash', featureKey: 'observatory' },
  { selector: '#btn-loc-hot-observatory, .btn-loc-hot-observatory', universeId: 'hot', featureKey: 'observatory' },
  { selector: '#btn-toyou-star-messages', universeId: 'to_you', featureKey: 'observatory' },

  // Residences
  { selector: '#btn-loc-pinwheel-residence', universeId: 'pinwheel', featureKey: 'residence' },
  { selector: '#btn-loc-yawn-residence, .btn-loc-yawn-residence', universeId: 'yawn', featureKey: 'residence' },
  { selector: '#btn-loc-usagain-residence', universeId: 'us_again', featureKey: 'residence' },
  { selector: '#btn-loc-ash-castle, .btn-loc-ash-castle', universeId: 'residence' },
  { selector: '#btn-loc-hot-residence, .btn-loc-hot-residence', universeId: 'residence' },

  // Mailboxes
  { selector: '.hotspot-shadow-kotakpos', universeId: 'shadow', featureKey: 'mailbox' },
  { selector: '#btn-loc-pinwheel-mailbox', universeId: 'pinwheel', featureKey: 'mailbox' },
  { selector: '#btn-loc-yawn-mailbox, .btn-loc-yawn-mailbox', universeId: 'yawn', featureKey: 'mailbox' },
  { selector: '#btn-loc-usagain-mailbox', universeId: 'us_again', featureKey: 'mailbox' },
  { selector: '#btn-loc-ash-mailbox, .btn-loc-ash-mailbox', universeId: 'ash', featureKey: 'mailbox' },
  { selector: '#btn-loc-hot-mailbox, .btn-loc-hot-mailbox', universeId: 'hot', featureKey: 'mailbox' },

  // Stories
  { selector: '#btn-kidult-story', universeId: 'kidult', featureKey: 'stories' },
  { selector: '#btn-toyou-story', universeId: 'to_you', featureKey: 'stories' },
  { selector: '#btn-shadow-story', universeId: 'shadow', featureKey: 'stories' },
  { selector: '#btn-pinwheel-nav-story, #btn-pinwheel-story', universeId: 'pinwheel', featureKey: 'stories' },
  { selector: '#btn-yawn-nav-story, #btn-yawn-story', universeId: 'yawn', featureKey: 'stories' },
  { selector: '#btn-usagain-nav-story, #btn-usagain-story', universeId: 'us_again', featureKey: 'stories' },
  { selector: '#btn-ash-nav-story, #btn-ash-story', universeId: 'ash', featureKey: 'stories' },
  { selector: '#btn-hot-nav-stories', universeId: 'hot', featureKey: 'stories' },

  // Moments / Gallery / Photobooth / Orbit
  { selector: '#btn-kidult-nav-orbit', universeId: 'kidult', featureKey: 'orbit' },
  { selector: '#btn-toyou-nav-orbit', universeId: 'to_you', featureKey: 'orbit' },
  { selector: '#btn-pinwheel-nav-orbit', universeId: 'pinwheel', featureKey: 'orbit' },
  { selector: '#btn-pinwheel-gallery', universeId: 'pinwheel', featureKey: 'moments' },
  { selector: '#btn-pinwheel-photobooth', universeId: 'pinwheel', featureKey: 'photobooth' },
  { selector: '#btn-yawn-nav-orbit', universeId: 'yawn', featureKey: 'orbit' },
  { selector: '#btn-yawn-gallery', universeId: 'yawn', featureKey: 'moments' },
  { selector: '#btn-usagain-gallery', universeId: 'us_again', featureKey: 'moments' },
  { selector: '#btn-egazebo-quick-orbit', universeId: 'us_again', featureKey: 'orbit' },
  { selector: '#btn-ash-gallery', universeId: 'ash', featureKey: 'moments' },
  { selector: '#btn-hot-gallery', universeId: 'hot', featureKey: 'moments' },

  // Universe-specific hotspots
  { selector: '#btn-loc-pinwheel-studio', universeId: 'pinwheel', featureKey: 'studio' },
  { selector: '#btn-loc-pinwheel-fishing', universeId: 'pinwheel', featureKey: 'fishing_pond' },
  { selector: '#btn-loc-pinwheel-catgarden', universeId: 'pinwheel', featureKey: 'cat_garden' },
  { selector: '#btn-pinwheel-nav-games, #btn-pinwheel-goto-games', universeId: 'pinwheel', featureKey: 'games' },
  { selector: '#btn-loc-yawn-cinema, .btn-loc-yawn-cinema', universeId: 'yawn', featureKey: 'cinema' },
  { selector: '#btn-loc-usagain-cinema', universeId: 'us_again', featureKey: 'cinema' },
  { selector: '#btn-loc-usagain-library', universeId: 'us_again', featureKey: 'library' },
  { selector: '#btn-loc-usagain-garden', universeId: 'us_again', featureKey: 'garden' },
  { selector: '#btn-loc-usagain-pond', universeId: 'us_again', featureKey: 'pond' },
  { selector: '#btn-loc-ash-engineering, .btn-loc-ash-engineering', universeId: 'ash', featureKey: 'engineering_lab' },
  { selector: '#btn-loc-ash-garden, .btn-loc-ash-garden', universeId: 'ash', featureKey: 'garden' },
  { selector: '#btn-loc-ash-gaming, .btn-loc-ash-gaming', universeId: 'ash', featureKey: 'gaming' },
  { selector: '#btn-loc-ash-music, .btn-loc-ash-music', universeId: 'ash', featureKey: 'music_room' },
  { selector: '#btn-loc-hot-gecko, .btn-loc-hot-gecko', universeId: 'hot', featureKey: 'gecko_sanctuary' },

  // Songs We Share shortcuts inside Gazebos
  { selector: '#btn-kgazebo-songs-we-share', universeId: 'kidult', featureKey: 'songs_we_share' },
  { selector: '#btn-tgazebo-songs-we-share', universeId: 'to_you', featureKey: 'songs_we_share' },
  { selector: '#btn-gazebo-songs-we-share', universeId: 'shadow', featureKey: 'songs_we_share' },
  { selector: '#btn-pinwheel-gazebo-songs-we-share', universeId: 'pinwheel', featureKey: 'songs_we_share' },
  { selector: '#btn-ygazebo-songs-we-share', universeId: 'yawn', featureKey: 'songs_we_share' },
  { selector: '#btn-egazebo-songs-we-share', universeId: 'us_again', featureKey: 'songs_we_share' },
  { selector: '#btn-hgazebo-songs-we-share', universeId: 'hot', featureKey: 'songs_we_share' }
];

const SAFE_VIEW_ONLY_PATTERNS = /(back|close|dismiss|return|tutup|kembali|prev|next|tab|toggle-bgm|music|mute|play|pause|zoom|read|baca|filter|detail|refresh|segarkan|open-journal|view)/i;
const MUTATING_PATTERNS = /(save|simpan|submit|send|kirim|delete|hapus|edit|ubah|create|buat|add|tambah|brew|seduh|plant|tanam|harvest|panen|catch|pancing|adopt|adopsi|feed|beri-makan|post|publish|terbit|reset|upload|ungah|log-constellation|save-mood|save-profile|write|tulis)/i;

export function syncFeatureLocksDOM(ctx) {
  // Clear prior locks cleanly
  document.querySelectorAll('.ur-feature-locked').forEach(el => {
    el.classList.remove('ur-feature-locked');
    el.removeAttribute('data-ur-locked');
  });
  document.querySelectorAll('[data-olu-memory-drive="1"][data-ur-saved-href]').forEach(link => {
    link.setAttribute('href', link.getAttribute('data-ur-saved-href'));
    link.removeAttribute('data-ur-saved-href');
  });

  if (!ctx || !ctx.universeId || !ctx.evaluation || ctx.evaluation.isOwner) {
    if (document.body) delete document.body.dataset.universeViewOnly;
    return;
  }

  if (document.body) {
    if (ctx.evaluation.isViewOnly) {
      document.body.dataset.universeViewOnly = ctx.universeId;
    } else {
      delete document.body.dataset.universeViewOnly;
    }
  }

  for (const mapping of FEATURE_SELECTOR_MAP) {
    if (mapping.universeId !== ctx.universeId) continue;
    const allowed = canAccessUniverseFeature(ctx.evaluation, mapping.featureKey);
    if (!allowed) {
      document.querySelectorAll(mapping.selector).forEach(el => {
        el.classList.add('ur-feature-locked');
        el.setAttribute('data-ur-locked', mapping.featureKey);
      });
    }
  }

  // Enforce Our Memory Drive anchor protection when restricted
  if (!canAccessUniverseFeature(ctx.evaluation, 'our_memory_drive')) {
    document.querySelectorAll(`[data-olu-memory-drive="1"][data-universe="${ctx.universeId}"]`).forEach(link => {
      if (link.hasAttribute('href') && !link.hasAttribute('data-ur-saved-href')) {
        link.setAttribute('data-ur-saved-href', link.getAttribute('href'));
      }
      link.removeAttribute('href');
      link.classList.add('ur-feature-locked');
      link.setAttribute('data-ur-locked', 'our_memory_drive');
    });
  }
}

export function initUniverseRulesGuard({ onShowToast } = {}) {
  if (typeof document === 'undefined') return () => {};

  const unsub = onActiveUniverseRuleChange((ctx) => {
    syncFeatureLocksDOM(ctx);
  });

  const handleCaptureClick = (e) => {
    const ctx = getActiveUniverseContext();
    if (!ctx || !ctx.universeId || ctx.evaluation?.isOwner) return;

    const targetEl = e.target?.closest ? e.target.closest('button, a, [role="button"], .kidult-hotspot, .toyou-hotspot, .shadow-hotspot') : null;
    if (!targetEl) return;

    // Never block the Visitor Access Gate modal or returning home
    if (targetEl.closest('#modal-universe-access-gate-backdrop') || targetEl.closest('#modal-universe-rules-backdrop')) {
      return;
    }

    // 1. Check Our Memory Drive directly
    const driveEl = targetEl.matches('[data-olu-memory-drive="1"]') ? targetEl : targetEl.closest('[data-olu-memory-drive="1"]');
    if (driveEl) {
      const targetUniv = normalizeUniverseId(driveEl.getAttribute('data-universe'));
      if (targetUniv === ctx.universeId && isFeatureRestrictedInActiveUniverse(ctx.universeId, 'our_memory_drive').blocked) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (onShowToast) onShowToast('🔒 Pemilik universe membatasi akses ke Our Memory Drive.');
        return;
      }
    }

    // 2. Check explicit feature mappings
    for (const mapping of FEATURE_SELECTOR_MAP) {
      if (mapping.universeId !== ctx.universeId) continue;
      if (targetEl.matches(mapping.selector) || targetEl.closest(mapping.selector)) {
        if (!canAccessUniverseFeature(ctx.evaluation, mapping.featureKey)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (onShowToast) onShowToast('🔒 Fitur ini dibatasi oleh pemilik universe (My Universe, My Rules).');
          return;
        }
      }
    }

    // 3. View-Only Mode guard against mutating buttons
    if (ctx.evaluation?.isViewOnly) {
      const idClass = `${targetEl.id || ''} ${targetEl.className || ''}`;
      if (!SAFE_VIEW_ONLY_PATTERNS.test(idClass) && MUTATING_PATTERNS.test(idClass)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (onShowToast) onShowToast('👁️ Mode View Only — Kamu hanya dapat melihat tanpa mengubah konten.');
      }
    }
  };

  const handleCaptureSubmit = (e) => {
    const ctx = getActiveUniverseContext();
    if (!ctx || !ctx.universeId || ctx.evaluation?.isOwner) return;
    if (e.target?.closest?.('#modal-universe-access-gate-backdrop')) return;
    if (ctx.evaluation?.isViewOnly) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (onShowToast) onShowToast('👁️ Mode View Only — Pengiriman atau perubahan formulir dinonaktifkan.');
    }
  };

  document.addEventListener('click', handleCaptureClick, true);
  document.addEventListener('submit', handleCaptureSubmit, true);

  return () => {
    unsub();
    document.removeEventListener('click', handleCaptureClick, true);
    document.removeEventListener('submit', handleCaptureSubmit, true);
  };
}
