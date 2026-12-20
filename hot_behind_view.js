/**
 * OUR LITTLE UNIVERSE — BEHIND THE HOT CONTROLLER (ROYAN)
 *
 * Manages the Enchanted Elven Sanctuary Memoir & Narrative Storybook for Royan:
 * "BEHIND THE HOT — Enchanted Elven Sanctuary"
 *
 * Reference Architecture: Behind Ruben (ASH) & OLU Behind YouTube Video Embed
 * - Opening Scene with Sunlit Forest Canopy & Elven Emblem
 * - 5 Interactive Chapters with Progress Bar, Stepper Tabs & Indicator Dots:
 *   1. Chapter I: The Elf (Observant & Wise, Independent, Loyal & Kind, Protective)
 *   2. Chapter II: Why HOT? (Inspired by HOT — SEVENTEEN)
 *   3. Chapter III: Enchanted Elven Sanctuary
 *   4. Chapter IV: Author's Letter (Casual, sincere note from Lele to Royan)
 *   5. Epilogue: HOT (Climax Quote + Official YouTube Video Embed: HOT — SEVENTEEN)
 * - Strict YouTube IFrame Video Lifecycle Management (NO autoplay, user-initiated only,
 *   immediate stop/pause on chapter switch or overlay exit, zero audio overlap with
 *   Royan's main HUD player or any other universe via shared olu:universe-bgm-start event).
 * - Keyboard navigation (Escape, ArrowLeft, ArrowRight) & responsive layout.
 */

export const HOT_YOUTUBE_VIDEO_ID = 'A0D8zFpsfCc';
export const HOT_YOUTUBE_EMBED_URL =
  'https://www.youtube-nocookie.com/embed/A0D8zFpsfCc?enablejsapi=1&rel=0&modestbranding=1&playsinline=1';

export const HOT_AUTHOR_LETTER_TEXT = [
  'For Royan — From Your Author',
  'Makasih ya, Yan, udah mau jadi temanku. Makasih juga udah mau bantuin kita kalau lagi kesusahan. Kita beruntung banget bisa punya teman kayak kamu.',
  'Maaf ya kalau selama ini mungkin kita sering ngerepotin kamu. Tapi percaya deh, kita sebenarnya kagum sama kamu. Walaupun ada orang-orang yang pernah ngeremehin kamu, kamu selalu punya cara buat buktiin semuanya lewat hasil nyata. Kita percaya sama kamu, kok. Seorang Royan nggak mungkin gampang nyerah, kan?',
  'Seneng rasanya kita bisa lulus bareng, walaupun sekarang tinggal kita berempat. Semoga setelah ini kita nggak jadi asing satu sama lain, ya. Semoga sesibuk apa pun nanti, kita masih bisa saling menyapa dan sesekali berbagi cerita.',
  'Teruslah jadi Royan yang kita kenal. Tetap berani menghadapi apa pun, tetap punya pendirian, dan jangan lupa kalau ada orang-orang yang percaya sama kemampuan kamu.',
  'Doa-doa baik selalu menyertai langkah kamu, Yan. Semoga banyak hal baik datang ke hidup kamu, dan semoga semua usaha yang selama ini kamu perjuangkan bisa membawa kamu ke tempat yang memang pantas kamu dapatkan.',
  'With warm wishes,\nYour Author.'
].join('\n\n');

let currentHotBehindChapter = 1;
let audioCtx = null;
let isVideoPlaying = false;
let hasVideoStarted = false;
let wiredHotBehind = false;

function isGlobalMuted() {
  try {
    return localStorage.getItem('olu_audio_muted') === 'true';
  } catch (_) {
    return false;
  }
}

function getAudioCtx() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!audioCtx && AudioCtx) {
    audioCtx = new AudioCtx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playElvenTone(freq, dur = 0.32, type = 'sine', vol = 0.08) {
  if (isGlobalMuted()) return;
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch (_) {
    // Tone suppressed safely
  }
}

function notifyOtherAudioToPause() {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(new CustomEvent('olu:universe-bgm-start', {
        detail: { source: 'hot-behind-video' }
      }));
    } catch (_) {}
  }
}

function updateVideoToggleUI(playing) {
  isVideoPlaying = Boolean(playing);
  const disc = typeof document !== 'undefined' ? document.getElementById('hot-song-disc') : null;
  const toggleBtn = typeof document !== 'undefined' ? document.getElementById('btn-hot-song-toggle') : null;
  const iconEl = typeof document !== 'undefined' ? document.getElementById('hot-behind-song-icon') : null;
  const labelEl = typeof document !== 'undefined' ? document.getElementById('hot-behind-song-label') : null;

  if (disc) disc.classList.toggle('playing', isVideoPlaying);
  if (toggleBtn) toggleBtn.setAttribute('aria-pressed', isVideoPlaying ? 'true' : 'false');
  if (iconEl) iconEl.textContent = isVideoPlaying ? '⏸' : '▶';
  if (labelEl) labelEl.textContent = isVideoPlaying ? 'Pause Video' : 'Play Video';
}

function subscribeYouTubeEvents(iframe) {
  if (!iframe || !iframe.contentWindow) return;
  try {
    iframe.contentWindow.postMessage(
      JSON.stringify({ event: 'listening', id: 'hot-youtube-iframe', channel: 'widget' }),
      '*'
    );
    iframe.contentWindow.postMessage(
      JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'] }),
      '*'
    );
  } catch (_) {}
}

export function playHotBehindVideo() {
  const iframe = typeof document !== 'undefined' ? document.getElementById('hot-youtube-iframe') : null;
  if (!iframe) return;
  // Pause Royan's main HUD music & any other universe BGM to prevent audio overlap
  notifyOtherAudioToPause();
  try {
    subscribeYouTubeEvents(iframe);
    iframe.contentWindow?.postMessage('{"event":"command","func":"playVideo","args":""}', '*');
    hasVideoStarted = true;
    updateVideoToggleUI(true);
  } catch (_) {}
}

export function pauseHotBehindVideo() {
  const iframe = typeof document !== 'undefined' ? document.getElementById('hot-youtube-iframe') : null;
  if (iframe) {
    try {
      iframe.contentWindow?.postMessage('{"event":"command","func":"pauseVideo","args":""}', '*');
    } catch (_) {}
  }
  updateVideoToggleUI(false);
}

export function stopHotBehindVideo() {
  const iframe = typeof document !== 'undefined' ? document.getElementById('hot-youtube-iframe') : null;
  if (iframe) {
    try {
      iframe.contentWindow?.postMessage('{"event":"command","func":"stopVideo","args":""}', '*');
      if (hasVideoStarted || isVideoPlaying) {
        const currSrc = iframe.src;
        iframe.src = currSrc;
      }
    } catch (_) {}
  }
  hasVideoStarted = false;
  updateVideoToggleUI(false);
}

export function switchHotBehindChapter(targetCh) {
  const ch = Math.max(1, Math.min(5, Number(targetCh) || 1));
  currentHotBehindChapter = ch;

  // Hide opening scene if visible
  const intro = document.getElementById('hot-behind-intro');
  if (intro) intro.style.display = 'none';

  // Show chapter deck
  const deck = document.getElementById('hot-behind-deck');
  if (deck) deck.style.display = 'block';

  // Pause YouTube video immediately when moving away from Epilogue (Chapter 5)
  if (ch !== 5) {
    pauseHotBehindVideo();
  }

  // 1. Update Tabs
  document.querySelectorAll('.hot-behind-tab-btn').forEach((tab) => {
    const tabCh = parseInt(tab.getAttribute('data-chapter'), 10);
    const isActive = tabCh === ch;
    tab.classList.toggle('active', isActive);
    tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });

  // 2. Update Chapter Panels
  document.querySelectorAll('.hot-behind-chapter-panel').forEach((panel) => {
    const isActive = panel.id === `hot-behind-chapter-${ch}`;
    panel.classList.toggle('active', isActive);
    if (isActive) {
      panel.scrollTop = 0;
    }
  });

  // 3. Update Progress Bar
  const progressBar = document.getElementById('hot-behind-progress-bar');
  if (progressBar) {
    progressBar.style.width = `${ch * 20}%`;
  }

  // 4. Update Indicator Dots
  document.querySelectorAll('.hot-indicator-dot').forEach((dot) => {
    const dotCh = parseInt(dot.getAttribute('data-chapter'), 10);
    dot.classList.toggle('active', dotCh === ch);
  });

  // 5. Update Prev / Next Buttons
  const prevBtn = document.getElementById('btn-hot-behind-prev');
  const nextBtn = document.getElementById('btn-hot-behind-next');
  if (prevBtn) prevBtn.disabled = ch === 1;
  if (nextBtn) nextBtn.disabled = ch === 5;

  // 6. Subscribe to YouTube events cleanly when entering Epilogue (NO autoplay)
  if (ch === 5) {
    const iframe = document.getElementById('hot-youtube-iframe');
    if (iframe) subscribeYouTubeEvents(iframe);
  }

  // 7. Gentle Sunlit Forest Chime (honors global mute)
  const elvenPitchMap = { 1: 261.63, 2: 293.66, 3: 329.63, 4: 392.00, 5: 440.00 };
  playElvenTone(elvenPitchMap[ch] || 293.66, 0.35, 'sine', 0.08);
}

export function openBehindHot({ onShowToast, onTriggerSparkle } = {}) {
  const ov = document.getElementById('hot-behind-overlay');
  if (ov) {
    ov.classList.add('active');
    ov.setAttribute('aria-hidden', 'false');
  }

  // Show intro hero card first (same UX as Behind Ruben)
  const intro = document.getElementById('hot-behind-intro');
  const deck = document.getElementById('hot-behind-deck');
  if (intro && deck) {
    intro.style.display = 'flex';
    deck.style.display = 'none';
  } else {
    switchHotBehindChapter(1);
  }

  updateVideoToggleUI(false);

  playElvenTone(293.66, 0.3, 'sine', 0.09);
  setTimeout(() => playElvenTone(440.00, 0.38, 'triangle', 0.08), 120);

  if (typeof onTriggerSparkle === 'function') {
    onTriggerSparkle(window.innerWidth / 2, window.innerHeight * 0.35);
  }
  if (typeof onShowToast === 'function') {
    onShowToast('Membuka BEHIND THE HOT — Enchanted Elven Sanctuary 🌿☀️');
  }
}

export function closeBehindHot() {
  stopHotBehindVideo();
  const ov = document.getElementById('hot-behind-overlay');
  if (ov) {
    ov.classList.remove('active');
    ov.setAttribute('aria-hidden', 'true');
  }
  playElvenTone(261.63, 0.26, 'sine', 0.06);
}

export function replayHotLetterAnimation() {
  const parchment = document.querySelector('.hot-manuscript-parchment');
  if (parchment) {
    parchment.style.animation = 'none';
    parchment.offsetHeight; // force reflow
    parchment.style.animation = 'hotIntroFadeIn 0.55s cubic-bezier(0.16, 1, 0.3, 1) forwards';
  }
  playElvenTone(392.00, 0.42, 'triangle', 0.09);
}

export function keepHotLetter({ onShowToast } = {}) {
  const letterData = {
    title: "Author's Letter for Royan",
    character: 'Royan',
    universe: 'HOT',
    author: 'Lele',
    date: new Date().toISOString(),
    excerpt: HOT_AUTHOR_LETTER_TEXT
  };

  try {
    localStorage.setItem('olu_saved_letter_hot', JSON.stringify(letterData));
    localStorage.setItem('olu_saved_letter_royan', JSON.stringify(letterData));
  } catch (err) {
    console.warn('[BehindHot] LocalStorage write error:', err);
  }

  const seal = document.querySelector('.hot-wax-seal');
  if (seal) {
    seal.style.transform = 'scale(1.22) rotate(14deg)';
    setTimeout(() => {
      seal.style.transform = 'none';
    }, 420);
  }

  playElvenTone(440.00, 0.42, 'sine', 0.1);
  if (typeof onShowToast === 'function') {
    onShowToast('Surat untuk Royan tersimpan di kenangan Enchanted Elven Sanctuary 💌🌿');
  }
}

export function initHotBehindView({ onShowToast, onTriggerSparkle } = {}) {
  if (!wiredHotBehind && typeof document !== 'undefined') {
    wiredHotBehind = true;

    // Back & Close buttons
    const btnBack = document.getElementById('btn-back-hot-behind');
    if (btnBack) {
      btnBack.addEventListener('click', (e) => {
        e.stopPropagation();
        closeBehindHot();
      });
    }

    const btnClose = document.getElementById('btn-close-hot-behind');
    if (btnClose) {
      btnClose.addEventListener('click', (e) => {
        e.stopPropagation();
        closeBehindHot();
      });
    }

    // Begin Journey CTA from Opening Scene
    const btnBegin = document.getElementById('btn-hot-begin-journey');
    if (btnBegin) {
      btnBegin.addEventListener('click', (e) => {
        e.stopPropagation();
        switchHotBehindChapter(1);
      });
    }

    // Stepper Tabs
    document.querySelectorAll('.hot-behind-tab-btn').forEach((tab) => {
      tab.addEventListener('click', (e) => {
        e.stopPropagation();
        const ch = parseInt(tab.getAttribute('data-chapter'), 10);
        if (!Number.isNaN(ch)) switchHotBehindChapter(ch);
      });
    });

    // Indicator Dots
    document.querySelectorAll('.hot-indicator-dot').forEach((dot) => {
      dot.addEventListener('click', (e) => {
        e.stopPropagation();
        const ch = parseInt(dot.getAttribute('data-chapter'), 10);
        if (!Number.isNaN(ch)) switchHotBehindChapter(ch);
      });
    });

    // Prev / Next Footer Navigation
    const btnPrev = document.getElementById('btn-hot-behind-prev');
    if (btnPrev) {
      btnPrev.addEventListener('click', (e) => {
        e.stopPropagation();
        if (currentHotBehindChapter > 1) {
          switchHotBehindChapter(currentHotBehindChapter - 1);
        }
      });
    }

    const btnNext = document.getElementById('btn-hot-behind-next');
    if (btnNext) {
      btnNext.addEventListener('click', (e) => {
        e.stopPropagation();
        if (currentHotBehindChapter < 5) {
          switchHotBehindChapter(currentHotBehindChapter + 1);
        }
      });
    }

    // Interactive 4 Elf Trait Cards in Chapter I
    const traitCards = document.querySelectorAll('.hot-trait-card');
    const traitFocusNote = document.getElementById('hot-trait-focus-note');
    traitCards.forEach((card) => {
      card.addEventListener('click', (e) => {
        e.stopPropagation();
        traitCards.forEach((c) => c.classList.remove('active'));
        card.classList.add('active');
        const note = card.getAttribute('data-note');
        if (traitFocusNote && note) {
          traitFocusNote.textContent = note;
        }
        playElvenTone(392.00, 0.22, 'sine', 0.06);
      });
    });

    // Author's Letter Actions (Replay, Keep, Return)
    const btnReplay = document.getElementById('btn-hot-letter-replay');
    if (btnReplay) {
      btnReplay.addEventListener('click', (e) => {
        e.stopPropagation();
        replayHotLetterAnimation();
        if (typeof onShowToast === 'function') {
          onShowToast('Membaca ulang catatan untuk Royan... 💌🌿');
        }
      });
    }

    const btnKeep = document.getElementById('btn-hot-letter-keep');
    if (btnKeep) {
      btnKeep.addEventListener('click', (e) => {
        e.stopPropagation();
        keepHotLetter({ onShowToast });
      });
    }

    const btnReturn = document.getElementById('btn-hot-letter-return');
    if (btnReturn) {
      btnReturn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeBehindHot();
      });
    }

    // Epilogue Official YouTube Video Toggle (Play / Pause directly inside iframe)
    const btnSongToggle = document.getElementById('btn-hot-song-toggle');
    if (btnSongToggle) {
      btnSongToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        if (isVideoPlaying) {
          pauseHotBehindVideo();
        } else {
          playHotBehindVideo();
        }
      });
    }

    // Subscribe to YouTube iframe state changes once loaded
    const ytIframe = document.getElementById('hot-youtube-iframe');
    if (ytIframe) {
      ytIframe.addEventListener('load', () => {
        subscribeYouTubeEvents(ytIframe);
      });
    }

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      // Sync Play/Pause UI & pause BGM when user clicks Play/Pause directly inside YouTube iframe
      window.addEventListener('message', (e) => {
        if (!e.origin || (!e.origin.includes('youtube-nocookie.com') && !e.origin.includes('youtube.com'))) {
          return;
        }
        const iframe = document.getElementById('hot-youtube-iframe');
        if (!iframe || e.source !== iframe.contentWindow) return;
        let payload = e.data;
        if (typeof payload === 'string') {
          try { payload = JSON.parse(payload); } catch (_) { return; }
        }
        if (!payload || typeof payload !== 'object') return;
        const playerState = payload.event === 'onStateChange'
          ? payload.info
          : (payload.event === 'infoDelivery' ? payload.info?.playerState : undefined);
        if (playerState === 1) {
          hasVideoStarted = true;
          notifyOtherAudioToPause();
          updateVideoToggleUI(true);
        } else if (playerState === 2 || playerState === 0) {
          updateVideoToggleUI(false);
        }
      });

      // Pause YouTube video if any universe BGM starts playing elsewhere
      window.addEventListener('olu:universe-bgm-start', (e) => {
        if (e?.detail?.source && e.detail.source !== 'hot-behind-video') {
          pauseHotBehindVideo();
        }
      });

      // Keyboard navigation: Escape, ArrowLeft, ArrowRight
      window.addEventListener('keydown', (e) => {
        const ov = document.getElementById('hot-behind-overlay');
        if (ov && ov.classList.contains('active')) {
          if (e.key === 'Escape') {
            closeBehindHot();
          } else if (e.key === 'ArrowLeft' && currentHotBehindChapter > 1) {
            switchHotBehindChapter(currentHotBehindChapter - 1);
          } else if (e.key === 'ArrowRight' && currentHotBehindChapter < 5) {
            switchHotBehindChapter(currentHotBehindChapter + 1);
          }
        }
      });
    }
  }

  const controller = {
    open: () => openBehindHot({ onShowToast, onTriggerSparkle }),
    openBehindHot: () => openBehindHot({ onShowToast, onTriggerSparkle }),
    close: closeBehindHot,
    closeBehindHot,
    switchChapter: switchHotBehindChapter,
    switchHotBehindChapter,
    playHotBehindVideo,
    pauseHotBehindVideo,
    stopHotBehindVideo,
    replayHotLetterAnimation,
    keepHotLetter,
    getCurrentChapter: () => currentHotBehindChapter,
    isVideoPlaying: () => isVideoPlaying
  };

  if (typeof window !== 'undefined') {
    window.hotBehindController = controller;
  }
  return controller;
}
