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
import { spawnDockSparkles } from './ui/DockSparkles.js';

const GAMEPLAY_SCENES = [
  {
    title: 'Explore a ilha',
    desc: 'Caminhe pelas trilhas com seu dragão. Recolha madeira, pedras e outros materiais.',
    mp4: 'assets/videos/clip-explore.mp4',
    webm: 'assets/videos/clip-explore.webm',
    poster: 'assets/homepage/clip-explore.jpg'
  },
  {
    title: 'Construa na ilha',
    desc: 'Abra a mochila e escolha onde colocar móveis, árvores e cercas.',
    mp4: 'assets/videos/clip-customize.mp4',
    webm: 'assets/videos/clip-customize.webm',
    poster: 'assets/homepage/clip-customize.jpg'
  },
  {
    title: 'Converse com os moradores',
    desc: 'Fale com Arquimedes e Bambu para receber dicas e descobrir novas missões.',
    mp4: 'assets/videos/clip-npc.mp4',
    webm: 'assets/videos/clip-npc.webm',
    poster: 'assets/homepage/clip-npc.jpg'
  },
  {
    title: 'Resolva desafios em Lua',
    desc: 'Encaixe blocos na mesa de montagem e execute o código para criar itens.',
    mp4: 'assets/videos/clip-lua.mp4',
    webm: 'assets/videos/clip-lua.webm',
    poster: 'assets/homepage/clip-lua.jpg'
  },
  {
    title: 'Voe com seu dragão',
    desc: 'Monte no seu dragão e veja as praias e florestas do alto.',
    mp4: 'assets/videos/clip-dragon-fly.mp4',
    webm: 'assets/videos/clip-dragon-fly.webm',
    poster: 'assets/homepage/clip-dragon-fly.jpg'
  },
  {
    title: 'Batalhe com dragões',
    desc: 'Use as habilidades do seu dragão para enfrentar adversários.',
    mp4: 'assets/videos/clip-dragon-battle.mp4',
    webm: 'assets/videos/clip-dragon-battle.webm',
    poster: 'assets/homepage/clip-dragon-battle.jpg'
  }
];

const ROSTER_CHARACTERS = [
  {
    id: 'hero',
    watermark: 'AVENTUREIRO',
    role: 'Herói Personalizável',
    name: 'Seu Personagem na Ilha',
    quote: '“Monte seu visual completo com cabelos, expressões, roupas e veja seu avatar animado ganhar vida em cada passo pela Ilha Lua.”',
    mp4: 'assets/videos/clip-characters.mp4',
    webm: 'assets/videos/clip-characters.webm',
    poster: 'assets/homepage/clip-characters.jpg',
    badgeImg: 'assets/homepage/char-hero-rennan.png',
    stats: [
      { label: 'Exploração', val: 95 },
      { label: 'Código Lua', val: 90 },
      { label: 'Criatividade', val: 100 }
    ]
  },
  {
    id: 'volt',
    watermark: 'TEMPESTADE',
    role: 'Dragão Voador/Raio',
    name: 'Volt, o Dragão das Nuvens',
    quote: '“Veloz pelos céus da ilha, Volt carrega o aventureiro sobre o oceano e dispara rajadas cintilantes nas batalhas entre dragões.”',
    mp4: 'assets/videos/clip-dragon-battle.mp4',
    webm: 'assets/videos/clip-dragon-battle.webm',
    poster: 'assets/homepage/clip-dragon-battle.jpg',
    badgeImg: 'assets/Dragon/dragon_fly_storm/flying/dragon_flying_frame_1.svg',
    animatedDragon: 'storm',
    stats: [
      { label: 'Velocidade', val: 94 },
      { label: 'Poder Aéreo', val: 98 },
      { label: 'Habilidades', val: 92 }
    ]
  },
  {
    id: 'arquimedes',
    watermark: 'ACADEMIA',
    role: 'NPC/Grão-Mestre',
    name: 'Dr. Arquimedes',
    quote: '“Pelas penas da sabedoria! O Grão-Mestre guia os jovens exploradores pelos segredos da ilha e conecta cada missão aos mestres de Lua.”',
    mp4: 'assets/videos/clip-npc.mp4',
    webm: 'assets/videos/clip-npc.webm',
    poster: 'assets/homepage/clip-npc.jpg',
    badgeImg: 'assets/homepage/char-npc-arquimedes.jpg',
    stats: [
      { label: 'Sabedoria', val: 100 },
      { label: 'Missões', val: 95 },
      { label: 'Carisma', val: 88 }
    ]
  },
  {
    id: 'zephyr',
    watermark: 'ZEPHYR',
    role: 'Dragão Voador/Vento',
    name: 'Zephyr, Guardião dos Ventos',
    quote: '“Plana com suavidade sobre o arquipélago, ideal para descobrir novas ilhas, coletar recursos raros e explorar o mapa do alto.”',
    mp4: 'assets/videos/clip-zephyr.mp4',
    webm: 'assets/videos/clip-zephyr.webm',
    poster: 'assets/homepage/clip-zephyr.jpg',
    badgeImg: 'assets/Dragon/dragon_fly_zephyr/flying/zephyr_flying_right_frame_1.svg',
    animatedDragon: 'zephyr',
    stats: [
      { label: 'Agilidade', val: 96 },
      { label: 'Altitude', val: 100 },
      { label: 'Exploração', val: 94 }
    ]
  },
  {
    id: 'bambu',
    watermark: 'ENGENHEIRO',
    role: 'Mestre do Código Lua',
    name: 'Bambu, o Engenheiro',
    quote: '“Transforme variáveis e comandos reais de Lua em móveis, pontes e invenções incríveis para deixar sua ilha ainda mais viva!”',
    mp4: 'assets/videos/clip-lua.mp4',
    webm: 'assets/videos/clip-lua.webm',
    poster: 'assets/homepage/clip-lua.jpg',
    badgeImg: 'assets/homepage/preview-lua-studio.jpg',
    stats: [
      { label: 'Lógica Lua', val: 100 },
      { label: 'Construção', val: 96 },
      { label: 'Didática', val: 98 }
    ]
  }
];

function initLoopingVideos() {
  const videos = document.querySelectorAll('main video[autoplay]');

  function resume() {
    videos.forEach((video) => {
      if (video.paused) video.play().catch(() => {});
    });
  }

  window.addEventListener('pageshow', resume);
  document.addEventListener('visibilitychange', resume);
  resume();
}

function setVideoSources(videoEl, mp4, webm, poster) {
  videoEl.poster = poster;
  videoEl.innerHTML = `
    <source src="${webm}?v=60fps" type="video/webm" />
    <source src="${mp4}?v=60fps" type="video/mp4" />
  `;
  videoEl.load();
  videoEl.play().catch(() => {});
}

function initDragonSpriteAnimator() {
  const stormFrames = Array.from({ length: 8 }, (_, i) => `assets/Dragon/dragon_fly_storm/flying/dragon_flying_frame_${i + 1}.svg`);
  const zephyrFrames = Array.from({ length: 8 }, (_, i) => `assets/Dragon/dragon_fly_zephyr/flying/zephyr_flying_right_frame_${i + 1}.svg`);

  let frameIdx = 0;
  window.setInterval(() => {
    frameIdx = (frameIdx + 1) % 8;
    document.querySelectorAll('[data-dragon-anim="storm"]').forEach((img) => {
      img.src = stormFrames[frameIdx];
    });
    document.querySelectorAll('[data-dragon-anim="zephyr"]').forEach((img) => {
      img.src = zephyrFrames[frameIdx];
    });
  }, 115);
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
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-gameplay-index') || '0', 10);
      renderScene(idx);
    });
  });

  prevBtn?.addEventListener('click', () => renderScene(activeIdx - 1));
  nextBtn?.addEventListener('click', () => renderScene(activeIdx + 1));
}

function initCharacterRoster() {
  const watermarkEl = document.getElementById('roster-watermark');
  const roleEl = document.getElementById('roster-role');
  const nameEl = document.getElementById('roster-name');
  const quoteEl = document.getElementById('roster-quote');
  const statsEl = document.getElementById('roster-stats');
  const videoEl = document.getElementById('roster-video');
  const badgeImgEl = document.getElementById('roster-badge-img');
  const railBtns = Array.from(document.querySelectorAll('[data-roster-index]'));

  if (!videoEl || railBtns.length === 0) return;

  function renderChar(index) {
    const ch = ROSTER_CHARACTERS[index] || ROSTER_CHARACTERS[0];
    if (watermarkEl) watermarkEl.textContent = ch.watermark;
    if (roleEl) roleEl.textContent = ch.role;
    if (nameEl) nameEl.textContent = ch.name;
    if (quoteEl) quoteEl.textContent = ch.quote;
    if (statsEl) {
      statsEl.innerHTML = ch.stats.map((st) => `
        <div class="roster-stat-row">
          <span>${st.label}</span>
          <div class="roster-stat-track"><div class="roster-stat-fill" style="width: ${st.val}%;"></div></div>
          <span>${st.val}%</span>
        </div>
      `).join('');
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
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-roster-index') || '0', 10);
      renderChar(idx);
    });
  });
}

function initExplainerModal() {
  const modal = document.getElementById('explainer-modal');
  const openBtn = document.getElementById('btn-open-explainer');
  const closeBtn = document.getElementById('btn-close-explainer');
  const video = document.getElementById('explainer-video');
  if (!modal || !openBtn) return;

  function openModal() {
    modal.showModal();
    if (video) {
      video.currentTime = 0;
      const p = video.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
  }

  function closeModal() {
    modal.close();
  }

  openBtn.addEventListener('click', openModal);
  closeBtn?.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  modal.addEventListener('close', () => video?.pause());
}

function initScrollReveal() {
  const revealEls = document.querySelectorAll('.reveal-on-scroll, .gameplay-night-sky');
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
  let scrollFrame = 0;
  function updateParallax() {
    scrollFrame = 0;
    const { top, height } = section.getBoundingClientRect();
    const distance = (window.innerHeight - height) / 2 - top;
    const offset = Math.max(-850, Math.min(850, distance));
    sky.style.setProperty('--star-parallax', `${offset}px`);
  }

  function queueParallax() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateParallax);
  }

  window.addEventListener('scroll', queueParallax, { passive: true });
  window.addEventListener('resize', queueParallax);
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
    rope.parentElement.addEventListener('animationend', () => nudge(0.65), { once: true });
  }
}

function initHangingPassport() {
  const mount = document.querySelector('.hero-passport');
  if (!mount) return;

  const hero = mount.closest('.home-hero-cinema');
  const card = mount.querySelector('.passport-hanging-card');
  const cord = mount.querySelector('.passport-cord line');
  const art = mount.querySelector('.passport-art img');
  let stretch = 0;
  let fallSpeed = 0;
  let angle = 0;
  let angularSpeed = 0;
  let frame = 0;
  let lastTime = 0;

  function settle() {
    cancelAnimationFrame(frame);
    frame = 0;
    stretch = fallSpeed = angle = angularSpeed = 0;
    card.style.removeProperty('transform');
    cord.setAttribute('y1', '-10000');
    cord.setAttribute('x2', '50%');
    cord.setAttribute('y2', '0');
  }

  function animate(now) {
    const dt = Math.min((now - lastTime) / 1000, 1 / 30);
    lastTime = now;

    // Gravity pulls on a slack cord until it stretches past its resting length.
    const extension = Math.max(0, stretch + 980 / 190);
    const damping = extension > 0 ? 12 : 1;
    fallSpeed += (980 - 190 * extension - damping * fallSpeed) * dt;
    stretch += fallSpeed * dt;
    angularSpeed += (-18 * Math.sin(angle) - 5 * angularSpeed) * dt;
    angle += angularSpeed * dt;

    if (Math.abs(stretch) < 0.2 && Math.abs(fallSpeed) < 1 &&
        Math.abs(angle) < 0.001 && Math.abs(angularSpeed) < 0.01) {
      settle();
      return;
    }

    const distance = mount.getBoundingClientRect().top - hero.getBoundingClientRect().top;
    const length = Math.max(0, distance + stretch);
    const x = Math.sin(angle) * length;
    const y = Math.cos(angle) * length - distance;

    card.style.transform = `translate(${x}px, ${y}px) rotate(${-angle}rad)`;
    cord.setAttribute('y1', -distance);
    cord.setAttribute('x2', mount.clientWidth / 2 + x);
    cord.setAttribute('y2', y);
    frame = requestAnimationFrame(animate);
  }

  function start() {
    if (frame) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(animate);
  }

  function drop() {
    const distance = mount.getBoundingClientRect().top - hero.getBoundingClientRect().top;
    stretch = -distance;
    angularSpeed = 0.42;
    lastTime = performance.now();
    animate(lastTime);
  }

  card.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'mouse') return;
    const bounds = card.getBoundingClientRect();
    const direction = event.clientX < bounds.left + bounds.width / 2 ? 1 : -1;
    angularSpeed = Math.max(-1.05, Math.min(1.05, angularSpeed + direction * 0.85));
    start();
  });

  if (art.complete) drop();
  else art.addEventListener('load', drop, { once: true });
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
    if (control && control !== getControl(event.relatedTarget)) soundFX.playPop(0.95);
  });

  document.addEventListener('click', (event) => {
    const control = getControl(event.target);
    if (!control || !event.isTrusted) return;

    soundFX.playPop(1.1);
    let { clientX, clientY } = event;
    if (event.detail === 0) {
      const bounds = control.getBoundingClientRect();
      clientX = bounds.left + bounds.width / 2;
      clientY = bounds.top + bounds.height / 2;
    }
    const dialog = document.querySelector('dialog[open]');
    spawnDockSparkles(clientX, clientY, undefined, dialog || document.body);
  });
}

function initHomeHeader() {
  const header = document.querySelector('.home-header');
  if (!header) return;

  function updateOffset() {
    const height = Math.ceil(header.getBoundingClientRect().height);
    document.body.style.setProperty('--home-header-offset', `${height + 12}px`);
  }

  updateOffset();
  new ResizeObserver(updateOffset).observe(header);
}

function bootHomeMotion() {
  initHomeHeader();
  initMediaProtection();
  initHomeFeedback();
  initLoopingVideos();
  initHangingPassport();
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
