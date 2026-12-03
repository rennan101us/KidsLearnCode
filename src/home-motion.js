/**
 * KidsLearnCode — Homepage Interactive Showcases & Motion Controller
 * Drives:
 * 1. Real in-game 8-frame flying dragon SVG sprite animation (Storm & Zephyr)
 * 2. Interactive Gameplay Showcase Tabs + Horizon Switcher (6 recorded production loops)
 * 3. Interactive Character & Dragon Gallery (assembled in-game heroes, NPCs & dragons)
 * 4. Explainer Video Cinema Modal
 * 5. Scroll-Reveal Observer
 */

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
    role: 'Personagem personalizável',
    name: 'Seu herói',
    quote: 'Escolha o cabelo, a expressão e as roupas do seu herói.',
    mp4: 'assets/videos/clip-characters.mp4',
    webm: 'assets/videos/clip-characters.webm',
    poster: 'assets/homepage/clip-characters.jpg',
    badgeImg: 'assets/homepage/char-hero-rennan.png'
  },
  {
    role: 'Dragão de raio',
    name: 'Volt, o Dragão das Nuvens',
    quote: 'Voe sobre o oceano com Volt e use raios nas batalhas.',
    mp4: 'assets/videos/clip-dragon-battle.mp4',
    webm: 'assets/videos/clip-dragon-battle.webm',
    poster: 'assets/homepage/clip-dragon-battle.jpg',
    badgeImg: 'assets/Dragon/dragon_fly_storm/flying/dragon_flying_frame_1.svg',
    animatedDragon: 'storm'
  },
  {
    role: 'Morador da ilha',
    name: 'Dr. Arquimedes',
    quote: 'Arquimedes dá pistas sobre as missões e apresenta os professores de Lua.',
    mp4: 'assets/videos/clip-npc.mp4',
    webm: 'assets/videos/clip-npc.webm',
    poster: 'assets/homepage/clip-npc.jpg',
    badgeImg: 'assets/homepage/char-npc-arquimedes.jpg'
  },
  {
    role: 'Dragão de vento',
    name: 'Zephyr, Guardião dos Ventos',
    quote: 'Sobrevoe o arquipélago com Zephyr para descobrir novas áreas.',
    mp4: 'assets/videos/clip-zephyr.mp4',
    webm: 'assets/videos/clip-zephyr.webm',
    poster: 'assets/homepage/clip-zephyr.jpg',
    badgeImg: 'assets/Dragon/dragon_fly_zephyr/flying/zephyr_flying_right_frame_1.svg',
    animatedDragon: 'zephyr'
  },
  {
    role: 'Professor de Lua',
    name: 'Bambu, o Engenheiro',
    quote: 'Bambu ensina a usar comandos em Lua para construir móveis e pontes.',
    mp4: 'assets/videos/clip-lua.mp4',
    webm: 'assets/videos/clip-lua.webm',
    poster: 'assets/homepage/clip-lua.jpg',
    badgeImg: 'assets/homepage/preview-lua-studio.jpg'
  }
];

function initHeroVideo() {
  const video = document.querySelector('.hero-bg-video');
  const toggle = document.getElementById('hero-video-toggle');
  if (!video || !toggle) return;

  let pausedByUser = false;
  toggle.hidden = false;

  function resume() {
    if (!pausedByUser && !document.hidden && video.paused) video.play().catch(() => {});
  }

  function updateLabel() {
    toggle.textContent = video.paused ? 'Reproduzir vídeo de fundo' : 'Pausar vídeo de fundo';
  }

  toggle.addEventListener('click', () => {
    pausedByUser = !video.paused;
    if (pausedByUser) video.pause();
    else resume();
  });
  video.addEventListener('play', updateLabel);
  video.addEventListener('pause', updateLabel);

  window.addEventListener('pageshow', resume);
  document.addEventListener('visibilitychange', resume);
}

function setVideoSources(videoEl, mp4, webm, poster) {
  videoEl.poster = poster;
  videoEl.innerHTML = `
    <source src="${webm}" type="video/webm" />
    <source src="${mp4}" type="video/mp4" />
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
  const roleEl = document.getElementById('roster-role');
  const nameEl = document.getElementById('roster-name');
  const quoteEl = document.getElementById('roster-quote');
  const videoEl = document.getElementById('roster-video');
  const badgeImgEl = document.getElementById('roster-badge-img');
  const railBtns = Array.from(document.querySelectorAll('[data-roster-index]'));

  if (!videoEl || railBtns.length === 0) return;

  function renderChar(index) {
    const ch = ROSTER_CHARACTERS[index] || ROSTER_CHARACTERS[0];
    if (roleEl) roleEl.textContent = ch.role;
    if (nameEl) nameEl.textContent = ch.name;
    if (quoteEl) quoteEl.textContent = ch.quote;
    setVideoSources(videoEl, ch.mp4, ch.webm, ch.poster);
    if (badgeImgEl) {
      badgeImgEl.src = ch.badgeImg;
      badgeImgEl.alt = ch.name;
      badgeImgEl.setAttribute('aria-label', `Ampliar: ${ch.name}`);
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

function initHomeMedia() {
  const mediaSelector = 'img, video, svg';
  for (const eventName of ['contextmenu', 'dragstart']) {
    document.addEventListener(eventName, (event) => {
      if (event.target.closest?.(mediaSelector)) event.preventDefault();
    });
  }

  const dialog = document.querySelector('.home-media-dialog');
  const preview = dialog.querySelector('.home-media-preview');
  dialog.addEventListener('close', () => preview.replaceChildren());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  for (const media of document.querySelectorAll('main img, main video')) {
    if (media.controls || media.closest('.home-hero-cinema, button, a')) continue;
    media.dataset.homeExpand = '';
    media.tabIndex = 0;
    media.setAttribute('role', 'button');

    const label = () => media.alt || media.getAttribute('aria-label') || 'mídia';
    media.setAttribute('aria-label', `Ampliar: ${label()}`);

    media.addEventListener('click', () => {
      const enlarged = media.cloneNode(false);
      for (const attribute of ['id', 'class', 'role', 'tabindex', 'data-home-expand']) {
        enlarged.removeAttribute(attribute);
      }
      enlarged.setAttribute('aria-label', media.alt || media.getAttribute('aria-label').replace(/^Ampliar: /, ''));
      enlarged.src = media.currentSrc || media.src || media.querySelector('source')?.src;
      if (enlarged instanceof HTMLVideoElement) {
        enlarged.controls = true;
        enlarged.muted = media.muted;
        enlarged.autoplay = true;
      }
      preview.replaceChildren(enlarged);
      dialog.showModal();
    });

    media.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        media.click();
      }
    });
  }
}

function bootHomeMotion() {
  initHomeMedia();
  initHeroVideo();
  initHangingPassport();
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
