/**
 * KidsLearnCode — Homepage Interactive Showcases & Motion Controller
 * Drives:
 * 1. Real in-game 8-frame flying dragon SVG sprite animation (Storm & Zephyr)
 * 2. Interactive Gameplay Showcase Tabs + Horizon Switcher (6 recorded production loops)
 * 3. Interactive Character & Dragon Gallery (assembled in-game heroes, NPCs & dragons)
 * 4. Explainer Video Cinema Modal
 * 5. Scroll-Reveal Observer
 */

import { soundFX } from './engine/SoundFX.js';
import { ModularAvatarRenderer } from './engine/animation/ModularAvatarRenderer.js';
import { storyHeroAvatar } from './engine/StoryHeroes.js';
import { spawnDockSparkles } from './ui/DockSparkles.js';

const CLIP_VER = '2026d';

const GAMEPLAY_SCENES = [
  {
    title: 'Explore a ilha',
    desc: 'Caminhe pelas trilhas com a Misty e seu dragão. Recolha madeira, pedras e outros materiais.',
    mp4: 'assets/videos/clip-explore.mp4',
    webm: 'assets/videos/clip-explore.webm',
    poster: `assets/homepage/clip-explore.jpg?v=${CLIP_VER}`
  },
  {
    title: 'Construa na ilha',
    desc: 'Abra a mochila com o Koda e escolha onde colocar móveis, árvores e cercas.',
    mp4: 'assets/videos/clip-customize.mp4',
    webm: 'assets/videos/clip-customize.webm',
    poster: `assets/homepage/clip-customize.jpg?v=${CLIP_VER}`
  },
  {
    title: 'Converse com os moradores',
    desc: 'Fale com Dr. Arquimedes, Mestre Casco e Bambu para receber dicas e descobrir novas missões.',
    mp4: 'assets/videos/clip-npc.mp4',
    webm: 'assets/videos/clip-npc.webm',
    poster: `assets/homepage/clip-npc.jpg?v=${CLIP_VER}`
  },
  {
    title: 'Resolva desafios em Lua',
    desc: 'Encaixe blocos na mesa de montagem e execute o código Lua para criar itens reais na ilha.',
    mp4: 'assets/videos/clip-lua.mp4',
    webm: 'assets/videos/clip-lua.webm',
    poster: `assets/homepage/clip-lua.jpg?v=${CLIP_VER}`
  },
  {
    title: 'Voe com seu dragão',
    desc: 'Monte na Zephyra e sobrevoe praias, florestas e o arquipélago inteiro do alto.',
    mp4: 'assets/videos/clip-dragon-fly.mp4',
    webm: 'assets/videos/clip-dragon-fly.webm',
    poster: `assets/homepage/clip-dragon-fly.jpg?v=${CLIP_VER}`
  },
  {
    title: 'Batalhe com dragões',
    desc: 'Use as habilidades elétricas do Volt para enfrentar adversários na arena.',
    mp4: 'assets/videos/clip-dragon-battle.mp4',
    webm: 'assets/videos/clip-dragon-battle.webm',
    poster: `assets/homepage/clip-dragon-battle.jpg?v=${CLIP_VER}`
  }
];

const ROSTER_CHARACTERS = [
  {
    id: 'hero',
    name: 'Seu Personagem na Ilha',
    quote: '“Crie seu próprio aventureiro como a Misty ou o Koda: combine cabelos, expressões, roupas e veja seu avatar animado ganhar vida em cada passo pela Ilha Lua.”',
    mp4: 'assets/videos/clip-characters.mp4',
    webm: 'assets/videos/clip-characters.webm',
    poster: `assets/homepage/clip-characters.jpg?v=${CLIP_VER}`,
    badgeImg: `assets/characters/stamps/hero_misty.svg?v=${CLIP_VER}`,
    stats: [
      { label: 'Exploração', val: 95 },
      { label: 'Código Lua', val: 90 },
      { label: 'Criatividade', val: 100 }
    ]
  },
  {
    id: 'glacius',
    name: 'Glacius, o Dragão dos Icebergs',
    quote: '“Guardião das águas geladas do arquipélago, Glacius desliza sobre o oceano e dispara rajadas de gelo glacial nas aventuras e batalhas.”',
    mp4: 'assets/videos/clip-glacio.mp4',
    webm: 'assets/videos/clip-glacio.webm',
    poster: `assets/homepage/clip-glacio.jpg?v=${CLIP_VER}`,
    badgeImg: `assets/Dragon/stamps/dragon_water_frost.svg?v=${CLIP_VER}`,
    stats: [
      { label: 'Gelo Glacial', val: 100 },
      { label: 'Nado Ágil', val: 96 },
      { label: 'Defesa', val: 95 }
    ]
  },
  {
    id: 'mestre_casco',
    name: 'Mestre Casco',
    quote: '“Guardião ancestral dos dragões da Ilha Lua. Ensina a construir incubadoras, ninhos acolhedores e despertar os ovos elementais com código Lua.”',
    mp4: 'assets/videos/clip-mestre-casco.mp4',
    webm: 'assets/videos/clip-mestre-casco.webm',
    poster: `assets/homepage/clip-mestre-casco.jpg?v=${CLIP_VER}`,
    badgeImg: `assets/characters/stamps/npc_turtle_elder.svg?v=${CLIP_VER}`,
    stats: [
      { label: 'Dragões', val: 100 },
      { label: 'Sabedoria', val: 98 },
      { label: 'Harmonia', val: 96 }
    ]
  },
  {
    id: 'arquimedes',
    name: 'Dr. Arquimedes',
    quote: '“Grão-Mestre da Academia da Ilha Lua. Guia os jovens exploradores pelos segredos do Grimório Lua, do fogo das fogueiras e das forças vulcânicas.”',
    mp4: 'assets/videos/clip-npc.mp4',
    webm: 'assets/videos/clip-npc.webm',
    poster: `assets/homepage/clip-npc.jpg?v=${CLIP_VER}`,
    badgeImg: `assets/characters/stamps/npc_owl_professor.svg?v=${CLIP_VER}`,
    stats: [
      { label: 'Sabedoria', val: 100 },
      { label: 'Código Lua', val: 96 },
      { label: 'Missões', val: 95 }
    ]
  },
  {
    id: 'volt',
    name: 'Volt, o Dragão do Trovão',
    quote: '“Veloz pelos céus da ilha, Volt carrega o aventureiro sobre o oceano e dispara rajadas elétricas cintilantes nas batalhas entre dragões.”',
    mp4: 'assets/videos/clip-dragon-battle.mp4',
    webm: 'assets/videos/clip-dragon-battle.webm',
    poster: `assets/homepage/clip-dragon-battle.jpg?v=${CLIP_VER}`,
    badgeImg: `assets/Dragon/stamps/dragon_fly_storm.svg?v=${CLIP_VER}`,
    stats: [
      { label: 'Velocidade', val: 94 },
      { label: 'Poder Elétrico', val: 98 },
      { label: 'Batalha', val: 96 }
    ]
  },
  {
    id: 'bambu',
    name: 'Bambu, o Engenheiro',
    quote: '“Mestre construtor da vila! Ensina a transformar variáveis e comandos reais de Lua em móveis, cabanas e casas para deixar sua ilha ainda mais viva.”',
    mp4: 'assets/videos/clip-lua.mp4',
    webm: 'assets/videos/clip-lua.webm',
    poster: `assets/homepage/clip-lua.jpg?v=${CLIP_VER}`,
    badgeImg: `assets/characters/stamps/npc_monkey_builder.svg?v=${CLIP_VER}`,
    stats: [
      { label: 'Lógica Lua', val: 100 },
      { label: 'Construção', val: 98 },
      { label: 'Didática', val: 100 }
    ]
  },
  {
    id: 'zephyra',
    name: 'Zephyra, o Dragão dos Ventos',
    quote: '“Plana com suavidade sobre o arquipélago, ideal para descobrir novas ilhas, coletar recursos raros e explorar o mapa inteiro do alto.”',
    mp4: 'assets/videos/clip-zephyr.mp4',
    webm: 'assets/videos/clip-zephyr.webm',
    poster: `assets/homepage/clip-zephyr.jpg?v=${CLIP_VER}`,
    badgeImg: `assets/Dragon/stamps/dragon_fly_zephyr.svg?v=${CLIP_VER}`,
    stats: [
      { label: 'Agilidade', val: 96 },
      { label: 'Altitude', val: 100 },
      { label: 'Exploração', val: 95 }
    ]
  },
  {
    id: 'ragnar',
    name: 'Ragnar, o Caçador',
    quote: '“Guardião da Floresta e rastreador experiente. Conhece cada trilha e minério raro da ilha, sempre pronto para desafiar aventureiros em campo.”',
    mp4: 'assets/videos/clip-ragnar.mp4',
    webm: 'assets/videos/clip-ragnar.webm',
    poster: `assets/homepage/clip-ragnar.jpg?v=${CLIP_VER}`,
    badgeImg: `assets/characters/stamps/char_wolf_hunter_m.svg?v=${CLIP_VER}`,
    stats: [
      { label: 'Rastreamento', val: 98 },
      { label: 'Coragem', val: 96 },
      { label: 'Exploração', val: 94 }
    ]
  }
];

const PREFETCHED_VIDEOS = new Set();
const VISIBLE_VIDEOS = new Set();
const REDUCED_MOTION_MQ = window.matchMedia('(prefers-reduced-motion: reduce)');

function safePlayVideo(video) {
  if (!video || document.hidden) return;
  video.muted = true;
  video.loop = true;
  if (video.paused) {
    const p = video.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  }
}

function prefetchVideoClip(url) {
  if (!url || PREFETCHED_VIDEOS.has(url)) return;
  const conn = navigator.connection;
  if (conn && (conn.saveData || conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g')) return;
  PREFETCHED_VIDEOS.add(url);
  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.as = 'video';
  link.href = `${url}?v=${CLIP_VER}`;
  document.head.appendChild(link);
}

function initLoopingVideos() {
  const videos = Array.from(document.querySelectorAll('main video[autoplay]'));
  if (videos.length === 0) return;

  videos.forEach((video) => {
    video.muted = true;
    video.loop = true;
    // Resilient seamless loop fallback for browsers with loop-boundary quirks.
    video.addEventListener('ended', () => {
      if (!VISIBLE_VIDEOS.has(video) || document.hidden) return;
      video.currentTime = 0;
      safePlayVideo(video);
    });
  });

  function syncPlayback() {
    if (document.hidden) {
      videos.forEach((v) => { if (!v.paused) v.pause(); });
      return;
    }
    VISIBLE_VIDEOS.forEach((v) => safePlayVideo(v));
  }

  // Warm below-the-fold videos right after the hero starts buffering so
  // scrolling to Gameplay / Roster / Pais feels instantaneous with zero blank frames.
  let warmed = false;
  function warmSecondaryVideos() {
    if (warmed) return;
    warmed = true;
    videos.forEach((v) => {
      if (v.classList.contains('hero-bg-video')) return;
      if (v.preload !== 'auto') v.preload = 'auto';
    });
  }

  const heroVideo = document.querySelector('.hero-bg-video');
  if (heroVideo) {
    VISIBLE_VIDEOS.add(heroVideo);
    safePlayVideo(heroVideo);
    if (heroVideo.readyState >= 3) {
      warmSecondaryVideos();
    } else {
      heroVideo.addEventListener('canplay', warmSecondaryVideos, { once: true });
      window.setTimeout(warmSecondaryVideos, 900);
    }
  } else {
    warmSecondaryVideos();
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const video = entry.target;
        if (entry.isIntersecting) {
          VISIBLE_VIDEOS.add(video);
          if (video.preload !== 'auto') video.preload = 'auto';
          safePlayVideo(video);
        } else {
          VISIBLE_VIDEOS.delete(video);
          if (!video.paused) video.pause();
        }
      });
    }, { rootMargin: '700px 0px', threshold: 0 });

    videos.forEach((video) => observer.observe(video));
  } else {
    videos.forEach((video) => {
      VISIBLE_VIDEOS.add(video);
      safePlayVideo(video);
    });
  }

  window.addEventListener('pageshow', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);
}

function setVideoSources(videoEl, mp4, webm, poster) {
  const nextSrc = `${mp4}?v=${CLIP_VER}`;
  const currentAttr = videoEl.getAttribute('data-active-src');
  if (currentAttr === nextSrc) {
    VISIBLE_VIDEOS.add(videoEl);
    safePlayVideo(videoEl);
    return;
  }

  videoEl.setAttribute('data-active-src', nextSrc);
  videoEl.poster = poster;
  videoEl.classList.add('is-switching');

  const clearSwitch = () => videoEl.classList.remove('is-switching');
  videoEl.addEventListener('loadeddata', clearSwitch, { once: true });
  videoEl.addEventListener('canplay', clearSwitch, { once: true });
  videoEl.addEventListener('error', () => {
    // Fallback to WebM if H.264 fails for any reason.
    if (webm && videoEl.src.includes('.mp4')) {
      videoEl.src = `${webm}?v=${CLIP_VER}`;
      videoEl.load();
      safePlayVideo(videoEl);
    }
    clearSwitch();
  }, { once: true });

  // Direct H.264 MP4 src avoids DOM churn and uses hardware decode everywhere.
  if (videoEl.children.length > 0) videoEl.textContent = '';
  videoEl.preload = 'auto';
  videoEl.src = nextSrc;
  videoEl.loop = true;
  videoEl.muted = true;
  videoEl.load();
  VISIBLE_VIDEOS.add(videoEl);
  safePlayVideo(videoEl);
}

function initDragonSpriteAnimator() {
  const section = document.getElementById('personagens');
  if (!section) return;

  const stormFrames = Array.from({ length: 8 }, (_, i) => `assets/Dragon/dragon_fly_storm/flying/dragon_flying_frame_${i + 1}.svg`);
  const zephyrFrames = Array.from({ length: 8 }, (_, i) => `assets/Dragon/dragon_fly_zephyr/flying/zephyr_flying_right_frame_${i + 1}.svg`);

  const badgeImgEl = document.getElementById('roster-badge-img');
  const stormStaticImgs = Array.from(section.querySelectorAll('.roster-rail [data-dragon-anim="storm"]'));
  const zephyrStaticImgs = Array.from(section.querySelectorAll('.roster-rail [data-dragon-anim="zephyr"]'));

  let preloaded = false;
  let inView = false;
  let frameIdx = 0;
  let rafId = 0;
  let lastStepTime = 0;
  const FRAME_INTERVAL_MS = 115;

  function preloadFrames() {
    if (preloaded) return;
    preloaded = true;
    for (const src of [...stormFrames, ...zephyrFrames]) {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      if (typeof img.decode === 'function') img.decode().catch(() => {});
    }
  }

  function step(now) {
    if (!inView || document.hidden || REDUCED_MOTION_MQ.matches) {
      rafId = 0;
      return;
    }
    if (now - lastStepTime >= FRAME_INTERVAL_MS) {
      lastStepTime = now;
      frameIdx = (frameIdx + 1) % 8;
      const stormSrc = stormFrames[frameIdx];
      const zephyrSrc = zephyrFrames[frameIdx];

      for (let i = 0; i < stormStaticImgs.length; i++) {
        stormStaticImgs[i].src = stormSrc;
      }
      for (let i = 0; i < zephyrStaticImgs.length; i++) {
        zephyrStaticImgs[i].src = zephyrSrc;
      }
      if (badgeImgEl) {
        const animType = badgeImgEl.getAttribute('data-dragon-anim');
        if (animType === 'storm') badgeImgEl.src = stormSrc;
        else if (animType === 'zephyr') badgeImgEl.src = zephyrSrc;
      }
    }
    rafId = requestAnimationFrame(step);
  }

  function startAnim() {
    if (rafId || !inView || document.hidden || REDUCED_MOTION_MQ.matches) return;
    preloadFrames();
    lastStepTime = performance.now();
    rafId = requestAnimationFrame(step);
  }

  function stopAnim() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entries) => {
      inView = Boolean(entries[0]?.isIntersecting);
      if (inView) startAnim();
      else stopAnim();
    }, { rootMargin: '200px 0px', threshold: 0.01 });
    obs.observe(section);
  } else {
    inView = true;
    startAnim();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopAnim();
    else if (inView) startAnim();
  });
}

function initGameplayShowcase() {
  const videoEl = document.getElementById('gameplay-stage-video');
  const titleEl = document.getElementById('gameplay-info-title');
  const descEl = document.getElementById('gameplay-info-desc');
  const prevBtn = document.getElementById('btn-gameplay-prev');
  const nextBtn = document.getElementById('btn-gameplay-next');
  const tabBtns = Array.from(document.querySelectorAll('[data-gameplay-index]'));

  if (!videoEl || tabBtns.length === 0) return;

  let activeIdx = 0;
  videoEl.setAttribute('data-active-src', `${GAMEPLAY_SCENES[0].mp4}?v=${CLIP_VER}`);

  function renderScene(index) {
    activeIdx = (index + GAMEPLAY_SCENES.length) % GAMEPLAY_SCENES.length;
    const scene = GAMEPLAY_SCENES[activeIdx];
    setVideoSources(videoEl, scene.mp4, scene.webm, scene.poster);
    if (titleEl) titleEl.textContent = scene.title;
    if (descEl) descEl.textContent = scene.desc;
    tabBtns.forEach((btn, idx) => {
      const isAct = idx === activeIdx;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
    });
    // Warm the next clip in background for instant next-arrow click.
    const nextScene = GAMEPLAY_SCENES[(activeIdx + 1) % GAMEPLAY_SCENES.length];
    if (nextScene) prefetchVideoClip(nextScene.mp4);
  }

  tabBtns.forEach((btn) => {
    const idx = parseInt(btn.getAttribute('data-gameplay-index') || '0', 10);
    const warm = () => {
      const scene = GAMEPLAY_SCENES[idx];
      if (scene) prefetchVideoClip(scene.mp4);
    };
    btn.addEventListener('pointerenter', warm, { passive: true });
    btn.addEventListener('focus', warm, { passive: true });
    btn.addEventListener('click', () => renderScene(idx));
  });

  prevBtn?.addEventListener('click', () => renderScene(activeIdx - 1));
  nextBtn?.addEventListener('click', () => renderScene(activeIdx + 1));
}

function initCharacterRoster() {
  const nameEl = document.getElementById('roster-name');
  const quoteEl = document.getElementById('roster-quote');
  const statsEl = document.getElementById('roster-stats');
  const videoEl = document.getElementById('roster-video');
  const badgeImgEl = document.getElementById('roster-badge-img');
  const railBtns = Array.from(document.querySelectorAll('[data-roster-index]'));

  if (!videoEl || railBtns.length === 0) return;

  videoEl.setAttribute('data-active-src', `${ROSTER_CHARACTERS[0].mp4}?v=${CLIP_VER}`);

  function renderChar(index) {
    const ch = ROSTER_CHARACTERS[index] || ROSTER_CHARACTERS[0];
    if (nameEl) nameEl.textContent = ch.name;
    if (quoteEl) quoteEl.textContent = ch.quote;
    if (statsEl) {
      const rows = statsEl.querySelectorAll('.roster-stat-row');
      if (rows.length === ch.stats.length) {
        ch.stats.forEach((st, i) => {
          const row = rows[i];
          const spans = row.querySelectorAll(':scope > span');
          if (spans[0]) spans[0].textContent = st.label;
          if (spans[1]) spans[1].textContent = `${st.val}%`;
          const fill = row.querySelector('.roster-stat-fill');
          if (fill) fill.style.transform = `scaleX(${st.val / 100})`;
        });
      } else {
        statsEl.innerHTML = ch.stats.map((st) => `
          <div class="roster-stat-row">
            <span>${st.label}</span>
            <div class="roster-stat-track"><div class="roster-stat-fill" style="transform: scaleX(${st.val / 100});"></div></div>
            <span>${st.val}%</span>
          </div>
        `).join('');
      }
    }
    setVideoSources(videoEl, ch.mp4, ch.webm, ch.poster);
    if (badgeImgEl) {
      badgeImgEl.src = ch.badgeImg;
      badgeImgEl.alt = ch.name;
      if (ch.animatedDragon) {
        badgeImgEl.setAttribute('data-dragon-anim', ch.animatedDragon);
      } else {
        badgeImgEl.removeAttribute('data-dragon-anim');
      }
    }
    railBtns.forEach((btn, idx) => {
      const isAct = idx === index;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
    });
  }

  railBtns.forEach((btn) => {
    const idx = parseInt(btn.getAttribute('data-roster-index') || '0', 10);
    const warm = () => {
      const ch = ROSTER_CHARACTERS[idx];
      if (ch) prefetchVideoClip(ch.mp4);
    };
    btn.addEventListener('pointerenter', warm, { passive: true });
    btn.addEventListener('focus', warm, { passive: true });
    btn.addEventListener('click', () => renderChar(idx));
  });
}

function initExplainerModal() {
  const modal = document.getElementById('explainer-modal');
  const openBtn = document.getElementById('btn-open-explainer');
  const closeBtn = document.getElementById('btn-close-explainer');
  const shareBtn = document.getElementById('btn-share-explainer');
  const shareLabel = document.getElementById('btn-share-explainer-label');
  const video = document.getElementById('explainer-video');
  if (!modal || !openBtn || !video) return;

  const mobilePortrait = window.matchMedia('(pointer: coarse) and (orientation: portrait)');
  const prefersVertical = () => mobilePortrait.matches;
  let activeSource = '';
  let pendingRestore = null;

  function selectVideo({ reset = false } = {}) {
    const vertical = prefersVertical();
    const filename = vertical ? 'takuna-trailer-vertical.mp4' : 'takuna-trailer-horizontal.mp4';
    modal.classList.toggle('is-portrait-video', vertical);

    const source = `assets/videos/${filename}?v=8`;
    if (source === activeSource) {
      if (reset) video.currentTime = 0;
      if (reset) video.play().catch(() => {});
      return;
    }

    const restoreTime = reset ? 0 : video.currentTime;
    const shouldPlay = reset || !video.paused || pendingRestore?.shouldPlay;
    pendingRestore = { time: pendingRestore && !reset ? pendingRestore.time : restoreTime, shouldPlay };
    activeSource = source;
    video.src = source;
    video.load();
    if (shouldPlay) video.play().catch(() => {});
  }

  video.addEventListener('loadedmetadata', () => {
    if (!pendingRestore) return;
    video.currentTime = Math.min(pendingRestore.time, video.duration || 0);
    const shouldPlay = pendingRestore.shouldPlay;
    pendingRestore = null;
    if (shouldPlay && modal.open) video.play().catch(() => {});
  });

  function openModal() {
    modal.showModal();
    selectVideo({ reset: true });
  }

  mobilePortrait.addEventListener('change', () => {
    if (modal.open) selectVideo();
  });

  function closeModal() {
    modal.close();
  }

  openBtn.addEventListener('click', openModal);
  closeBtn?.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  modal.addEventListener('close', () => {
    pendingRestore = null;
    video.pause();
  });

  if (shareBtn) {
    let copiedTimer = null;
    const setCopiedFeedback = () => {
      if (shareLabel) shareLabel.textContent = 'Link copiado!';
      shareBtn.classList.add('is-copied');
      if (copiedTimer) clearTimeout(copiedTimer);
      copiedTimer = setTimeout(() => {
        if (shareLabel) shareLabel.textContent = 'Compartilhar';
        shareBtn.classList.remove('is-copied');
      }, 2500);
    };

    const copyToClipboard = async (text) => {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return;
      }
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    };

    shareBtn.addEventListener('click', async () => {
      const shareUrl = `${window.location.origin}${window.location.pathname}?video=1`;
      const isMobile = window.matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

      if (isMobile && typeof navigator.share === 'function') {
        try {
          await navigator.share({
            title: 'Takuna — Ilha Lua',
            text: 'Conheça o Takuna! Aprenda programação em Lua explorando uma ilha mágica.',
            url: shareUrl
          });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }

      try {
        await copyToClipboard(shareUrl);
        setCopiedFeedback();
      } catch (_) {}
    });
  }

  const videoParam = new URLSearchParams(window.location.search).get('video');
  if (videoParam === '1' || videoParam === 'true' || videoParam === 'apresentacao') {
    openModal();
  }
}

function initScrollReveal() {
  const revealEls = document.querySelectorAll('.reveal-on-scroll');
  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach((el) => obs.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }
}

function initGameplayStars() {
  const sky = document.querySelector('.gameplay-night-sky');
  if (!sky) return;

  const section = sky.closest('.gameplay-night');
  const starfield = sky.querySelector('.gameplay-starfield');
  let scrollFrame = 0;
  let inView = false;

  function updateParallax() {
    scrollFrame = 0;
    if (!inView || REDUCED_MOTION_MQ.matches || !starfield) return;
    const { top, height } = section.getBoundingClientRect();
    const distance = (window.innerHeight - height) / 2 - top;
    const offset = Math.max(-850, Math.min(850, distance));
    starfield.style.setProperty('--star-parallax', `${offset.toFixed(1)}px`);
  }

  function queueParallax() {
    if (!inView || REDUCED_MOTION_MQ.matches) return;
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateParallax);
  }

  if ('IntersectionObserver' in window) {
    const viewObs = new IntersectionObserver((entries) => {
      const visible = Boolean(entries[0]?.isIntersecting);
      inView = visible;
      section.classList.toggle('is-in-view', visible);
      sky.classList.toggle('is-visible', visible);
      if (visible) queueParallax();
    }, { rootMargin: '0px 0px', threshold: 0.08 });
    viewObs.observe(section);
  } else {
    inView = true;
    section.classList.add('is-in-view');
    sky.classList.add('is-visible');
  }

  window.addEventListener('scroll', queueParallax, { passive: true });
  window.addEventListener('resize', queueParallax, { passive: true });
  queueParallax();

  for (const star of sky.querySelectorAll('.gameplay-hanging-star')) {
    const rope = star.parentElement;
    let angle = 0;
    let velocity = 0;
    let frame = 0;
    let lastTime = 0;

    function swing(now) {
      const dt = Math.min((now - lastTime) / 1000, 1 / 30);
      lastTime = now;
      velocity += (-24 * Math.sin(angle) - 2.8 * velocity) * dt;
      angle += velocity * dt;

      if (Math.abs(angle) < 0.002 && Math.abs(velocity) < 0.01) {
        frame = 0;
        angle = velocity = 0;
        rope.style.removeProperty('--star-angle');
        return;
      }

      rope.style.setProperty('--star-angle', `${angle}rad`);
      frame = requestAnimationFrame(swing);
    }

    function nudge(force) {
      if (REDUCED_MOTION_MQ.matches) return;
      velocity = Math.max(-2.8, Math.min(2.8, velocity + force));
      if (!frame) {
        lastTime = performance.now();
        frame = requestAnimationFrame(swing);
      }
    }

    star.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'mouse') return;
      const bounds = star.getBoundingClientRect();
      nudge(event.clientX < bounds.left + bounds.width / 2 ? 1.4 : -1.4);
    });
    star.addEventListener('click', () => nudge(angle > 0 ? -2.1 : 2.1));
    rope.parentElement.addEventListener('animationend', () => nudge(0.65));
  }
}

function initHeroScrollCue() {
  const cue = document.getElementById('hero-scroll-cue');
  if (!cue) return;
  const gameplay = document.getElementById('gameplay');

  function updateVisibility() {
    const pastTop = window.scrollY > 140;
    const reachedNext = gameplay ? gameplay.getBoundingClientRect().top < window.innerHeight * 0.72 : false;
    cue.classList.toggle('is-hidden', pastTop || reachedNext);
  }

  window.addEventListener('scroll', updateVisibility, { passive: true });
  updateVisibility();
}

function initPassportMistyPortrait() {
  const canvas = document.getElementById('passport-misty-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const renderer = new ModularAvatarRenderer();
  const config = storyHeroAvatar('misty');
  let frame = 0;
  let visible = true;
  let t = 0;
  let last = performance.now();
  function draw(now) {
    frame = 0;
    if (!visible || document.hidden) return;
    t += Math.min((now - last) / 1000, 0.05);
    last = now;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    renderer.render(ctx, canvas.width / 2, 76, 'south', 'idle', t, config, 1.38);
    if (!REDUCED_MOTION_MQ.matches) frame = requestAnimationFrame(draw);
  }
  function kick() {
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(draw); }
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
      if (visible) kick();
    }).observe(canvas);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  // Imagens do avatar carregam sob demanda: redesenha por alguns instantes mesmo em movimento reduzido
  if (REDUCED_MOTION_MQ.matches) {
    let n = 0;
    const id = setInterval(() => { draw(performance.now()); if (++n > 10) clearInterval(id); }, 300);
  } else kick();
}

function initHangingPassport() {
  const mount = document.querySelector('.hero-passport');
  if (!mount) return;

  const container = mount.closest('.gameplay-night') || mount.closest('.home-hero-cinema');
  const card = mount.querySelector('.passport-hanging-card');
  const cord = mount.querySelector('.passport-cord line');
  const art = mount.querySelector('.passport-art img');
  let stretch = 0;
  let fallSpeed = 0;
  let angle = 0;
  let angularSpeed = 0;
  let frame = 0;
  let lastTime = 0;
  let cachedDistance = 120;
  let cachedHalfWidth = 180;

  function measureGeometry() {
    if (!container) return;
    cachedDistance = Math.max(40, mount.getBoundingClientRect().top - container.getBoundingClientRect().top);
    cachedHalfWidth = mount.clientWidth / 2;
  }

  function settle() {
    cancelAnimationFrame(frame);
    frame = 0;
    stretch = fallSpeed = angle = angularSpeed = 0;
    card.classList.remove('is-animating');
    card.style.removeProperty('transform');
    cord.setAttribute('y1', String(-Math.ceil(cachedDistance + 46)));
    cord.setAttribute('x2', '50%');
    cord.setAttribute('y2', '0');
  }

  function animate(now) {
    if (REDUCED_MOTION_MQ.matches) {
      settle();
      return;
    }

    const dt = Math.min((now - lastTime) / 1000, 1 / 30);
    lastTime = now;

    // Gravity pulls on a slack cord until it stretches past its resting length.
    const extension = Math.max(0, stretch + 980 / 190);
    const damping = extension > 0 ? 12 : 1;
    fallSpeed += (980 - 190 * extension - damping * fallSpeed) * dt;
    stretch += fallSpeed * dt;
    angularSpeed += (-18 * Math.sin(angle) - 5 * angularSpeed) * dt;
    angle += angularSpeed * dt;

    // Balanço contínuo leve de brisa da ilha somado à física do pêndulo
    const idleAngle = Math.sin(now * 0.00145) * 0.032;
    const totalAngle = angle + idleAngle;

    const distance = cachedDistance;
    const length = Math.max(0, distance + stretch);
    const x = Math.sin(totalAngle) * length;
    const y = Math.cos(totalAngle) * length - distance;

    card.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${(-totalAngle).toFixed(4)}rad)`;
    cord.setAttribute('y1', String(-Math.ceil(distance + 46)));
    cord.setAttribute('x2', (cachedHalfWidth + x).toFixed(2));
    cord.setAttribute('y2', y.toFixed(2));
    frame = requestAnimationFrame(animate);
  }

  function start() {
    if (frame || REDUCED_MOTION_MQ.matches) return;
    measureGeometry();
    card.classList.add('is-animating');
    lastTime = performance.now();
    frame = requestAnimationFrame(animate);
  }

  function drop() {
    cancelAnimationFrame(frame);
    frame = 0;
    measureGeometry();
    if (REDUCED_MOTION_MQ.matches) {
      settle();
      return;
    }
    stretch = -cachedDistance - 260;
    fallSpeed = 0;
    angle = 0;
    angularSpeed = 0.42;
    card.classList.add('is-animating');
    lastTime = performance.now();
    animate(lastTime);
  }

  function resetAbove() {
    cancelAnimationFrame(frame);
    frame = 0;
    card.classList.remove('is-animating');
  }

  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      measureGeometry();
      if (!frame) cord.setAttribute('y1', String(-Math.ceil(cachedDistance + 40 + 220)));
    }).observe(mount);
  }

  card.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'mouse' || REDUCED_MOTION_MQ.matches) return;
    const bounds = card.getBoundingClientRect();
    const direction = event.clientX < bounds.left + bounds.width / 2 ? 1 : -1;
    angularSpeed = Math.max(-1.05, Math.min(1.05, angularSpeed + direction * 0.85));
    start();
  });

  if (container && 'IntersectionObserver' in window) {
    const dropObs = new IntersectionObserver((entries) => {
      const visible = Boolean(entries[0]?.isIntersecting);
      if (visible) {
        if (art.complete) drop();
        else art.addEventListener('load', drop, { once: true });
      } else {
        resetAbove();
      }
    }, { rootMargin: '0px 0px', threshold: 0.08 });
    dropObs.observe(container);
  } else if (art.complete) {
    drop();
  } else {
    art.addEventListener('load', drop, { once: true });
  }
}

function initMediaProtection() {
  const mediaSelector = 'img, video, svg';
  for (const eventName of ['contextmenu', 'dragstart']) {
    document.addEventListener(eventName, (event) => {
      if (event.target.closest?.(mediaSelector)) event.preventDefault();
    });
  }
}

function initHomeFeedback() {
  const selector = 'button:not(:disabled), a[href], summary';
  const getControl = (target) => target?.closest?.(selector);

  document.addEventListener('pointerdown', () => soundFX.ensureContext(), { once: true });
  document.addEventListener('pointerover', (event) => {
    if (event.pointerType !== 'mouse' || soundFX.ctx?.state !== 'running') return;
    const control = getControl(event.target);
    if (control && !control.classList.contains('gameplay-hanging-star') && control !== getControl(event.relatedTarget)) {
      soundFX.playPop(0.95);
    }
  });

  document.addEventListener('click', (event) => {
    const control = getControl(event.target);
    if (!control || !event.isTrusted) return;

    soundFX.playPop(0.95);

    const bounds = control.getBoundingClientRect();
    let { clientX, clientY } = event;
    if (event.detail === 0) {
      clientX = bounds.left + bounds.width / 2;
      clientY = bounds.top + bounds.height / 2;
    }

    const dialog = document.querySelector('dialog[open]');
    spawnDockSparkles(clientX, clientY, undefined, dialog || document.body, {
      bounds,
      preset: 'homepage'
    });
  });
}

function initHomeHeader() {
  const header = document.querySelector('.home-header');
  if (!header) return;

  function updateOffset() {
    const height = Math.ceil(header.getBoundingClientRect().height);
    document.body.style.setProperty('--home-header-height', `${height}px`);
    document.body.style.setProperty('--home-header-offset', `${height + 12}px`);
  }

  updateOffset();
  new ResizeObserver(updateOffset).observe(header);
}

function initNavScrollSpy() {
  const navLinks = Array.from(document.querySelectorAll('.home-nav a[href^="#"]'));
  if (navLinks.length === 0) return;

  const entries = navLinks
    .map((link) => {
      const id = link.getAttribute('href')?.slice(1) || '';
      const target = id ? document.getElementById(id) : null;
      return target ? { id, link, target } : null;
    })
    .filter(Boolean);

  if (entries.length === 0) return;

  const header = document.querySelector('.home-header');
  let activeId = null;
  let rafPending = false;

  function setActive(id) {
    if (id === activeId) return;
    activeId = id;
    for (const entry of entries) {
      const isCurrent = entry.id === id;
      entry.link.classList.toggle('is-active', isCurrent);
      if (isCurrent) {
        entry.link.setAttribute('aria-current', 'location');
      } else {
        entry.link.removeAttribute('aria-current');
      }
    }
  }

  function computeActiveSection() {
    rafPending = false;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const headerHeight = header ? Math.ceil(header.getBoundingClientRect().height) : 72;

    if (scrollY < 100) {
      setActive(entries[0].id);
      return;
    }

    const docHeight = document.documentElement.scrollHeight;
    if (scrollY + window.innerHeight >= docHeight - 24) {
      setActive(entries[entries.length - 1].id);
      return;
    }

    const threshold = headerHeight + 90;
    let current = entries[0].id;
    for (const entry of entries) {
      const top = entry.target.getBoundingClientRect().top;
      if (top <= threshold) {
        current = entry.id;
      }
    }
    setActive(current);
  }

  function scheduleCompute() {
    if (rafPending) return;
    rafPending = true;
    window.requestAnimationFrame(computeActiveSection);
  }

  const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  for (const entry of entries) {
    entry.link.addEventListener('click', (event) => {
      setActive(entry.id);
      if (entry.id === 'topo') {
        event.preventDefault();
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        if (window.location.hash) {
          history.replaceState(history.state, '', window.location.pathname + window.location.search);
        }
      }
    });
  }

  window.addEventListener('scroll', scheduleCompute, { passive: true });
  window.addEventListener('resize', scheduleCompute, { passive: true });
  computeActiveSection();
}

function initHeroMusicController() {
  const audio = document.getElementById('hero-bgm-audio');
  const toggleBtn = document.getElementById('btn-hero-music-toggle');
  if (!audio || !toggleBtn) return;

  const TARGET_VOLUME = 0.45;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let audioCtx = null;
  let gainNode = null;
  let bufferSource = null;
  let decodedBuffer = null;
  let loadPromise = null;
  let isPlaying = false;
  let desiredPlaying = true;
  let userManuallyMuted = false;

  function syncButtonState(visualActive) {
    toggleBtn.classList.toggle('is-playing', visualActive);
    toggleBtn.setAttribute('aria-pressed', String(visualActive));
    toggleBtn.setAttribute('aria-label', visualActive ? 'Desativar música da ilha' : 'Ativar música da ilha');
    toggleBtn.setAttribute('title', visualActive ? 'Desativar música de aventura' : 'Ativar música de aventura');
  }

  async function ensureWebAudioBuffer() {
    if (!AudioCtx) return null;
    if (!audioCtx) {
      audioCtx = new AudioCtx();
      gainNode = audioCtx.createGain();
      gainNode.gain.value = 0;
      gainNode.connect(audioCtx.destination);
    }
    if (decodedBuffer) return decodedBuffer;
    if (!loadPromise) {
      loadPromise = fetch(audio.src)
        .then((res) => res.arrayBuffer())
        .then((arr) => audioCtx.decodeAudioData(arr))
        .then((buf) => {
          decodedBuffer = buf;
          return buf;
        })
        .catch(() => null);
    }
    return loadPromise;
  }

  async function startMusic() {
    if (isPlaying || document.hidden) return false;

    // Tenta Web Audio API primeiro para loop 100% sem gap/clique
    if (AudioCtx) {
      try {
        const buffer = await ensureWebAudioBuffer();
        if (buffer && audioCtx) {
          if (audioCtx.state === 'suspended') {
            await Promise.race([audioCtx.resume(), new Promise((r) => setTimeout(r, 400))]);
          }
          if (audioCtx.state !== 'running') {
            return false;
          }
          if (bufferSource) {
            try { bufferSource.stop(); } catch (_) {}
            bufferSource.disconnect();
          }
          const src = audioCtx.createBufferSource();
          src.buffer = buffer;
          src.loop = true;
          // Compensa o padding de priming do encoder MP3 (~26ms início / ~45ms fim) para loop contínuo
          src.loopStart = 0.028;
          src.loopEnd = Math.max(1, buffer.duration - 0.048);
          src.connect(gainNode);

          const now = audioCtx.currentTime;
          gainNode.gain.cancelScheduledValues(now);
          gainNode.gain.setValueAtTime(0.0001, now);
          gainNode.gain.linearRampToValueAtTime(TARGET_VOLUME, now + 0.65);

          src.start(0, src.loopStart);
          bufferSource = src;
          isPlaying = true;
          syncButtonState(true);
          return true;
        }
      } catch (_) {
        // Fallback para elemento <audio>
      }
    }

    try {
      audio.volume = TARGET_VOLUME;
      await audio.play();
      isPlaying = true;
      syncButtonState(true);
      return true;
    } catch (_) {
      return false;
    }
  }

  function stopMusic(immediate = false) {
    desiredPlaying = false;
    isPlaying = false;
    syncButtonState(false);

    if (bufferSource && audioCtx && gainNode) {
      const srcToStop = bufferSource;
      bufferSource = null;
      const now = audioCtx.currentTime;
      gainNode.gain.cancelScheduledValues(now);
      if (immediate) {
        gainNode.gain.setValueAtTime(0, now);
        try { srcToStop.stop(); } catch (_) {}
      } else {
        gainNode.gain.setValueAtTime(gainNode.gain.value, now);
        gainNode.gain.linearRampToValueAtTime(0.0001, now + 0.24);
        setTimeout(() => {
          try { srcToStop.stop(); } catch (_) {}
        }, 260);
      }
    }

    if (!audio.paused) {
      audio.pause();
    }
  }

  toggleBtn.addEventListener('click', () => {
    if (!isPlaying && desiredPlaying && !userManuallyMuted) {
      startMusic();
    } else if (desiredPlaying || isPlaying) {
      userManuallyMuted = true;
      stopMusic(false);
    } else {
      userManuallyMuted = false;
      desiredPlaying = true;
      syncButtonState(true);
      startMusic();
    }
  });

  // Inicia sempre visualmente ativada e tenta tocar imediatamente; se o navegador bloquear autoplay, destrava na primeira interação
  syncButtonState(true);
  const unlockEvents = ['pointerdown', 'keydown', 'touchstart', 'click', 'wheel'];
  function cleanupUnlock() {
    unlockEvents.forEach((ev) => document.removeEventListener(ev, handleFirstGesture, true));
  }
  function handleFirstGesture(event) {
    if (userManuallyMuted || isPlaying) { cleanupUnlock(); return; }
    const target = event.target;
    if (target instanceof Element && (target.closest('#btn-hero-music-toggle') || target.closest('#btn-open-explainer'))) {
      cleanupUnlock();
      return;
    }
    desiredPlaying = true;
    startMusic().then((ok) => { if (ok) cleanupUnlock(); });
  }
  unlockEvents.forEach((ev) => document.addEventListener(ev, handleFirstGesture, { capture: true, passive: true }));
  startMusic().then((ok) => { if (ok) cleanupUnlock(); });

  // Para a música se o usuário trocar de aba ou sair da página
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && isPlaying) {
      stopMusic(true);
    }
  });

  window.addEventListener('pagehide', () => {
    if (isPlaying) stopMusic(true);
  });

  // Para a música se o usuário abrir o vídeo explicativo ou reproduzir qualquer vídeo com som
  const explainerBtn = document.getElementById('btn-open-explainer');
  if (explainerBtn) {
    explainerBtn.addEventListener('click', () => {
      if (isPlaying) stopMusic(false);
    });
  }

  const explainerVideo = document.getElementById('explainer-video');
  if (explainerVideo) {
    explainerVideo.addEventListener('play', () => {
      if (isPlaying) stopMusic(true);
    });
  }

  document.addEventListener(
    'play',
    (event) => {
      const target = event.target;
      if (target instanceof HTMLVideoElement && !target.muted && isPlaying) {
        stopMusic(true);
      }
    },
    true
  );
}

function bootHomeMotion() {
  initHomeHeader();
  initNavScrollSpy();
  initHeroMusicController();
  initMediaProtection();
  initHomeFeedback();
  initLoopingVideos();
  initHangingPassport();
  initPassportMistyPortrait();
  initHeroScrollCue();
  initGameplayStars();
  initDragonSpriteAnimator();
  initGameplayShowcase();
  initCharacterRoster();
  initExplainerModal();
  initScrollReveal();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootHomeMotion);
} else {
  bootHomeMotion();
}
