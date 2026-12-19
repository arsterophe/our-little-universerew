// universe_rules_guard.js
// RUNTIME FEATURE ENFORCEMENT, VIEW-ONLY PROTECTION & VISUAL SYNC ACROSS ALL 8 UNIVERSES

import {
  ACCESS_LEVELS,
  FEATURE_PERMISSIONS,
  normalizeUniverseId,
  getFeaturePermissionState,
  canAccessUniverseFeature,
  getActiveUniverseContext,
  onActiveUniverseRuleChange,
  isFeatureRestrictedInActiveUniverse
} from './universe_rules.js';

const FEATURE_SELECTOR_MAP = [
  // Gazebos
  { selector: '.hotspot-gazebo', universeId: 'kidult', featureKey: 'gazebo' },
  { selector: '.hotspot-toyou-gazebo', universeId: 'to_you', featureKey: 'gazebo' },
  { selector: '.hotspot-shadow-gazebo', universeId: 'shadow', featureKey: 'gazebo' },
  { selector: '#btn-loc-pinwheel-gazebo, .btn-loc-pinwheel-gazebo, [data-pinwheel-loc="gazebo"]', universeId: 'pinwheel', featureKey: 'gazebo' },
  { selector: '#btn-loc-yawn-gazebo, .btn-loc-yawn-gazebo', universeId: 'yawn', featureKey: 'gazebo' },
  { selector: '#btn-loc-usagain-gazebo, .btn-loc-usagain-gazebo', universeId: 'us_again', featureKey: 'gazebo' },
  { selector: '#btn-loc-ash-gazebo, .btn-loc-ash-gazebo', universeId: 'ash', featureKey: 'gazebo' },
  { selector: '#btn-loc-hot-gazebo, .btn-loc-hot-gazebo', universeId: 'hot', featureKey: 'gazebo' },

  // Observatory / Star Messages
  { selector: '#btn-kidult-star-messages, .hotspot-teleskop', universeId: 'kidult', featureKey: 'observatory' },
  { selector: '.hotspot-toyou-teleskop, #btn-toyou-star-messages', universeId: 'to_you', featureKey: 'observatory' },
  { selector: '.hotspot-shadow-teleskop', universeId: 'shadow', featureKey: 'observatory' },
  { selector: '#btn-loc-pinwheel-observatory, .btn-loc-pinwheel-observatory, [data-pinwheel-loc="observatory"], #btn-pinwheel-open-telescope', universeId: 'pinwheel', featureKey: 'observatory' },
  { selector: '#btn-loc-yawn-observatory, .btn-loc-yawn-observatory, #btn-yawn-open-starmessages', universeId: 'yawn', featureKey: 'observatory' },
  { selector: '#btn-loc-usagain-observatory, .btn-loc-usagain-observatory, #btn-usagain-open-starmessages', universeId: 'us_again', featureKey: 'observatory' },
  { selector: '#btn-loc-ash-observatory, .btn-loc-ash-observatory, #btn-ash-open-starmessages', universeId: 'ash', featureKey: 'observatory' },
  { selector: '#btn-loc-hot-observatory, .btn-loc-hot-observatory, #btn-hot-open-starmessages', universeId: 'hot', featureKey: 'observatory' },

  // Residences
  { selector: '#hotspot-kidult-everdream', universeId: 'kidult', featureKey: 'residence' },
  { selector: '.hotspot-toyou-rumah', universeId: 'to_you', featureKey: 'residence' },
  { selector: '#btn-shadow-house-hotspot, .hotspot-shadow-rumah', universeId: 'shadow', featureKey: 'residence' },
  { selector: '#btn-loc-pinwheel-residence, .btn-loc-pinwheel-residence, [data-pinwheel-loc="residence"]', universeId: 'pinwheel', featureKey: 'residence' },
  { selector: '#btn-loc-yawn-residence, .btn-loc-yawn-residence, #btn-yawn-enter-palace', universeId: 'yawn', featureKey: 'residence' },
  { selector: '#btn-loc-usagain-residence, .btn-loc-usagain-residence, #btn-usagain-enter-lotus-house', universeId: 'us_again', featureKey: 'residence' },
  { selector: '#btn-loc-ash-castle, .btn-loc-ash-castle, #btn-ash-enter-dragon-den', universeId: 'ash', featureKey: 'residence' },
  { selector: '#btn-loc-hot-residence, .btn-loc-hot-residence', universeId: 'hot', featureKey: 'residence' },

  // Mailboxes
  { selector: '.hotspot-kotak-pos', universeId: 'kidult', featureKey: 'mailbox' },
  { selector: '.hotspot-toyou-kotakpos', universeId: 'to_you', featureKey: 'mailbox' },
  { selector: '.hotspot-shadow-kotakpos', universeId: 'shadow', featureKey: 'mailbox' },
  { selector: '#btn-loc-pinwheel-mailbox, .btn-loc-pinwheel-mailbox, [data-pinwheel-loc="mailbox"], #btn-pinwheel-open-mailbox', universeId: 'pinwheel', featureKey: 'mailbox' },
  { selector: '#btn-loc-yawn-mailbox, .btn-loc-yawn-mailbox, #btn-yawn-send-letter', universeId: 'yawn', featureKey: 'mailbox' },
  { selector: '#btn-loc-usagain-mailbox, .btn-loc-usagain-mailbox, #btn-usagain-open-mailbox', universeId: 'us_again', featureKey: 'mailbox' },
  { selector: '#btn-loc-ash-mailbox, .btn-loc-ash-mailbox, #btn-ash-open-kotak-pos, #btn-ash-send-letter', universeId: 'ash', featureKey: 'mailbox' },
  { selector: '#btn-loc-hot-mailbox, .btn-loc-hot-mailbox, #btn-hot-open-messages', universeId: 'hot', featureKey: 'mailbox' },

  // Stories
  { selector: '#btn-kidult-story', universeId: 'kidult', featureKey: 'stories' },
  { selector: '#btn-toyou-story', universeId: 'to_you', featureKey: 'stories' },
  { selector: '#btn-shadow-story', universeId: 'shadow', featureKey: 'stories' },
  { selector: '#btn-pinwheel-nav-story, #btn-pinwheel-story, #btn-pinwheel-top-story', universeId: 'pinwheel', featureKey: 'stories' },
  { selector: '#btn-yawn-nav-story, #btn-yawn-story, #btn-yawn-top-story', universeId: 'yawn', featureKey: 'stories' },
  { selector: '#btn-usagain-nav-story, #btn-usagain-story', universeId: 'us_again', featureKey: 'stories' },
  { selector: '#btn-ash-nav-story, #btn-ash-story, #btn-ash-top-story', universeId: 'ash', featureKey: 'stories' },
  { selector: '#btn-hot-nav-stories', universeId: 'hot', featureKey: 'stories' },

  // Behind the Scenes (all 8 universes)
  { selector: '#btn-kidult-behind', universeId: 'kidult', featureKey: 'behind' },
  { selector: '#btn-toyou-behind', universeId: 'to_you', featureKey: 'behind' },
  { selector: '#btn-shadow-behind', universeId: 'shadow', featureKey: 'behind' },
  { selector: '#btn-pinwheel-behind', universeId: 'pinwheel', featureKey: 'behind' },
  { selector: '#btn-yawn-behind', universeId: 'yawn', featureKey: 'behind' },
  { selector: '#btn-usagain-behind', universeId: 'us_again', featureKey: 'behind' },
  { selector: '#btn-ash-behind', universeId: 'ash', featureKey: 'behind' },
  { selector: '#btn-hot-nav-behind', universeId: 'hot', featureKey: 'behind' },

  // Moments / Gallery / Photobooth / Orbit
  { selector: '#btn-kidult-gallery', universeId: 'kidult', featureKey: 'moments' },
  { selector: '#btn-kidult-nav-orbit', universeId: 'kidult', featureKey: 'orbit' },
  { selector: '#btn-toyou-nav-orbit', universeId: 'to_you', featureKey: 'orbit' },
  { selector: '#btn-pinwheel-nav-orbit', universeId: 'pinwheel', featureKey: 'orbit' },
  { selector: '#btn-pinwheel-gallery', universeId: 'pinwheel', featureKey: 'moments' },
  { selector: '#btn-pinwheel-photobooth, #btn-pinwheel-open-photobooth', universeId: 'pinwheel', featureKey: 'photobooth' },
  { selector: '#btn-yawn-nav-orbit', universeId: 'yawn', featureKey: 'orbit' },
  { selector: '#btn-yawn-gallery', universeId: 'yawn', featureKey: 'moments' },
  { selector: '#btn-yawn-open-photobooth', universeId: 'yawn', featureKey: 'photobooth' },
  { selector: '#btn-usagain-gallery, #btn-usagain-open-moments', universeId: 'us_again', featureKey: 'moments' },
  { selector: '#btn-egazebo-quick-orbit, #btn-usagain-nav-orbit', universeId: 'us_again', featureKey: 'orbit' },
  { selector: '#btn-ash-gallery', universeId: 'ash', featureKey: 'moments' },
  { selector: '#btn-ash-nav-orbit', universeId: 'ash', featureKey: 'orbit' },
  { selector: '#btn-ash-open-photobooth', universeId: 'ash', featureKey: 'photobooth' },
  { selector: '#btn-hot-gallery', universeId: 'hot', featureKey: 'moments' },

  // Universe-specific hotspots
  { selector: '#hotspot-rumah-kaca', universeId: 'kidult', featureKey: 'greenhouse' },
  { selector: '.hotspot-sungai-senja', universeId: 'kidult', featureKey: 'river' },
  { selector: '.hotspot-toyou-atelier', universeId: 'to_you', featureKey: 'atelier' },
  { selector: '.hotspot-toyou-kupu', universeId: 'to_you', featureKey: 'garden' },
  { selector: '.hotspot-shadow-bunga', universeId: 'shadow', featureKey: 'garden' },
  { selector: '.hotspot-shadow-kolam', universeId: 'shadow', featureKey: 'kolam_berendam' },
  { selector: '.hotspot-shadow-sungai', universeId: 'shadow', featureKey: 'sungai_kristal' },
  { selector: '.hotspot-shadow-galeri', universeId: 'shadow', featureKey: 'art_gallery' },
  { selector: '#btn-loc-pinwheel-studio, .btn-loc-pinwheel-studio, [data-pinwheel-loc="studio"]', universeId: 'pinwheel', featureKey: 'studio' },
  { selector: '#btn-loc-pinwheel-fishing, .btn-loc-pinwheel-fishing, [data-pinwheel-loc="fishing"]', universeId: 'pinwheel', featureKey: 'fishing_pond' },
  { selector: '#btn-loc-pinwheel-catgarden, .btn-loc-pinwheel-catgarden, [data-pinwheel-loc="catgarden"]', universeId: 'pinwheel', featureKey: 'cat_garden' },
  { selector: '#btn-pinwheel-nav-games, #btn-pinwheel-goto-games', universeId: 'pinwheel', featureKey: 'games' },
  { selector: '#btn-loc-yawn-cinema, .btn-loc-yawn-cinema', universeId: 'yawn', featureKey: 'cinema' },
  { selector: '#btn-loc-usagain-cinema, .btn-loc-usagain-cinema', universeId: 'us_again', featureKey: 'cinema' },
  { selector: '#btn-loc-usagain-library, .btn-loc-usagain-library', universeId: 'us_again', featureKey: 'library' },
  { selector: '#btn-loc-usagain-garden, .btn-loc-usagain-garden', universeId: 'us_again', featureKey: 'garden' },
  { selector: '#btn-loc-usagain-pond, .btn-loc-usagain-pond', universeId: 'us_again', featureKey: 'pond' },
  { selector: '#btn-loc-ash-engineering, .btn-loc-ash-engineering, #btn-ash-open-engineering-lab', universeId: 'ash', featureKey: 'engineering_lab' },
  { selector: '#btn-loc-ash-garden, .btn-loc-ash-garden', universeId: 'ash', featureKey: 'garden' },
  { selector: '#btn-loc-ash-gaming, .btn-loc-ash-gaming, #btn-ash-goto-games', universeId: 'ash', featureKey: 'gaming' },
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

const FEATURE_CONTAINER_MAP = [
  { selector: '#view-kotak-pos, #pinwheel-mailbox-modal, #yawn-mailbox-modal, #ash-mailbox-modal, #usagain-mailbox-modal', featureKey: 'mailbox' },
  { selector: '#view-star-messages, #pinwheel-observatory-modal', featureKey: 'observatory' },
  { selector: '#view-our-stories, #view-story-editor, #view-story-workspace', featureKey: 'stories' },
  { selector: '#view-moments, #pinwheel-gallery-modal, #yawn-gallery-modal, #ash-gallery-modal, #usagain-gallery-modal', featureKey: 'moments' },
  { selector: '#view-photobooth', featureKey: 'photobooth' },
  { selector: '#view-orbit', featureKey: 'orbit' },
  { selector: '#view-shadow-behind, #view-kidult-behind, #view-toyou-behind, #view-pinwheel-behind, #view-yawn-behind, #view-lotus-behind, #view-ash-behind, #ash-behind-overlay, #hot-behind-overlay', featureKey: 'behind' },
  { selector: '#view-art-gallery, #view-shadow-art-gallery', featureKey: 'art_gallery' },
  { selector: '#view-shadow-garden, #usagain-garden-modal', featureKey: 'garden' },
  { selector: '#view-shadow-gazebo, #view-kidult-gazebo, #view-toyou-gazebo, #view-pinwheel-gazebo, #view-yawn-gazebo, #view-usagain-gazebo, #view-hot-gazebo', featureKey: 'gazebo' },
  { selector: '#view-cat-garden, #pinwheel-catgarden-modal', featureKey: 'cat_garden' },
  { selector: '#view-fishing-pond, #pinwheel-fishing-modal', featureKey: 'fishing_pond' },
  { selector: '#view-gecko-sanctuary', featureKey: 'gecko_sanctuary' },
  { selector: '#view-ash-lab, #view-ash-engineering-lab', featureKey: 'engineering_lab' },
  { selector: '#view-dragon-den, #view-azure-palace, #view-silent-lotus, #view-moonpetal-manor, #view-pinwheel-haven, #view-everdream-house, #view-bloom-cottage, #view-eclipse', featureKey: 'residence' },
  { selector: '#view-yawn-cinema, #usagain-cinema-modal', featureKey: 'cinema' },
  { selector: '#usagain-library-modal', featureKey: 'library' },
  { selector: '#view-fairy-atelier', featureKey: 'atelier' },
  { selector: '#view-enchanted-greenhouse', featureKey: 'greenhouse' }
];

function inferFeatureKeyFromElement(el) {
  if (!el || !el.closest) return null;
  for (const item of FEATURE_CONTAINER_MAP) {
    if (el.closest(item.selector)) return item.featureKey;
  }
  return null;
}

const SAFE_VIEW_ONLY_PATTERNS = /(back|close|dismiss|return|tutup|kembali|prev|next|tab|toggle-bgm|music|mute|play|pause|zoom|read|baca|filter|detail|refresh|segarkan|open-journal|view)/i;
const MUTATING_PATTERNS = /(save|simpan|submit|send|kirim|delete|hapus|edit|ubah|create|buat|add|tambah|brew|seduh|plant|tanam|harvest|panen|catch|pancing|adopt|adopsi|feed|beri-makan|post|publish|terbit|reset|upload|ungah|unggah|log-constellation|save-mood|save-profile|write|tulis)/i;

export function syncFeatureLocksDOM(ctx) {
  // Clear prior locks & view-only badges cleanly
  document.querySelectorAll('.ur-feature-locked, .ur-feature-viewonly').forEach(el => {
    el.classList.remove('ur-feature-locked', 'ur-feature-viewonly');
    el.removeAttribute('data-ur-locked');
    el.removeAttribute('data-ur-viewonly');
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
    const perm = getFeaturePermissionState(ctx.evaluation, mapping.featureKey);
    if (perm === FEATURE_PERMISSIONS.DENIED) {
      document.querySelectorAll(mapping.selector).forEach(el => {
        el.classList.add('ur-feature-locked');
        el.setAttribute('data-ur-locked', mapping.featureKey);
      });
    } else if (perm === FEATURE_PERMISSIONS.VIEW_ONLY) {
      document.querySelectorAll(mapping.selector).forEach(el => {
        el.classList.add('ur-feature-viewonly');
        el.setAttribute('data-ur-viewonly', mapping.featureKey);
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
  if (typeof window !== 'undefined') {
    window.__oluRulesRestrictionCheck = isFeatureRestrictedInActiveUniverse;
  }
  if (typeof document === 'undefined') return () => {};

  const unsub = onActiveUniverseRuleChange((ctx) => {
    syncFeatureLocksDOM(ctx);
  });

  const handleCaptureClick = (e) => {
    const ctx = getActiveUniverseContext();
    if (!ctx || !ctx.universeId || ctx.evaluation?.isOwner) return;

    const targetEl = e.target?.closest ? e.target.closest('button, a, [role="button"], .kidult-hotspot, .toyou-hotspot, .shadow-hotspot') : null;
    if (!targetEl) return;

    // Never block the Visitor Access Gate modal or returning home or My Rules modals
    if (
      targetEl.closest('#modal-universe-access-gate-backdrop') ||
      targetEl.closest('#modal-universe-rules-backdrop') ||
      targetEl.closest('#modal-visitor-requests-backdrop') ||
      targetEl.id === 'universe-visitor-rules-pill'
    ) {
      return;
    }

    // Special Access Exception — Syma Birthday Surprise Page & Author Workshop ONLY
    // Applies strictly to verified Author Lele (Workshop, Draft Editor, Scenes 1-6 preview)
    // and verified Recipient Syma (Gift Icon / Prep & Release Scenes); never unlocks other PINWHEEL features.
    const actorUid = ctx.actor?.uid || '';
    const isVerifiedLeleUid = actorUid === '1ArxphLQpAOoOIvH9BKYw0ebD1e2' && ctx.actor?.charKey === 'lele';
    const isVerifiedSymaUid = actorUid === 'Euc0JLt3kWMveUEIjBwXHfOfvQD3' && (ctx.actor?.charKey === 'abil' || ctx.actor?.charKey === 'syma');
    const isInsideSpecialBirthdaySurface = Boolean(
      targetEl.id === 'btn-hub-special-birthday' ||
      targetEl.id === 'btn-pinwheel-author-workshop' ||
      targetEl.id === 'btn-pinwheel-secret-gift' ||
      targetEl.id === 'btn-ur-gate-special-birthday' ||
      targetEl.closest('#author-workshop-overlay') ||
      targetEl.closest('#author-letter-editor-modal') ||
      targetEl.closest('#author-scene-preview-modal') ||
      targetEl.closest('#pinwheel-birthday-prep-modal') ||
      targetEl.closest('#pinwheel-birthday-unlocked-modal') ||
      targetEl.closest('#birthday-scene1-overlay') ||
      targetEl.closest('#birthday-scene2-overlay') ||
      targetEl.closest('#birthday-scene3-overlay') ||
      targetEl.closest('#birthday-scene4-overlay') ||
      targetEl.closest('#birthday-scene5-overlay') ||
      targetEl.closest('#birthday-scene6-overlay')
    );
    if (isInsideSpecialBirthdaySurface && (isVerifiedLeleUid || isVerifiedSymaUid)) {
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

    // 3. View-Only Mode guard against mutating buttons (global OR per-feature View Only)
    const activeFeatureKey = inferFeatureKeyFromElement(targetEl);
    const featPerm = activeFeatureKey ? getFeaturePermissionState(ctx.evaluation, activeFeatureKey) : null;
    if (ctx.evaluation?.isViewOnly || featPerm === FEATURE_PERMISSIONS.VIEW_ONLY) {
      const idClass = `${targetEl.id || ''} ${targetEl.className || ''} ${targetEl.getAttribute('aria-label') || ''}`;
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
    if (e.target?.closest?.('#modal-universe-access-gate-backdrop') || e.target?.closest?.('#modal-visitor-requests-backdrop')) return;
    if (e.target?.closest?.('#author-workshop-overlay') || e.target?.closest?.('#author-letter-editor-modal')) {
      if (ctx.actor?.uid === '1ArxphLQpAOoOIvH9BKYw0ebD1e2' && ctx.actor?.charKey === 'lele') return;
    }
    const activeFeatureKey = inferFeatureKeyFromElement(e.target);
    const featPerm = activeFeatureKey ? getFeaturePermissionState(ctx.evaluation, activeFeatureKey) : null;
    if (ctx.evaluation?.isViewOnly || featPerm === FEATURE_PERMISSIONS.VIEW_ONLY) {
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
