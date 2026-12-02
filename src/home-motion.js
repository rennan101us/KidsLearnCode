/**
 * KidsLearnCode — Homepage Interactive Showcases & Motion Controller
 * Drives:
 * 1. Real in-game 8-frame flying dragon SVG sprite animation (Storm & Zephyr)
 * 2. Interactive Gameplay Showcase Tabs + Horizon Switcher (6 recorded production loops)
 * 3. Interactive Character & Dragon Gallery (assembled in-game heroes, NPCs & dragons)
 * 4. Explainer Video Cinema Modal
 * 5. Scroll-Reveal Observer & "Reduzir Movimento" accessibility toggle
 */

const GAMEPLAY_SCENES = [
  {
    id: 'explore',
    num: '01',
    tag: 'Mundo Vivo & Coleta',
    title: 'Explore a Ilha Lua e colete recursos',
    desc: 'Caminhe por florestas, praias e trilhas com seu herói e seu dragão companheiro. Colete madeiras, pedras, brotos e tesouros escondidos direto para sua mochila.',
    mp4: 'assets/videos/clip-explore.mp4',
    webm: 'assets/videos/clip-explore.webm',
    poster: 'assets/homepage/preview-explore.jpg',
    keys: ['WASD Mover', 'F Coletar', '1-4 Dragões']
  },
  {
    id: 'customize',
    num: '02',
    tag: 'Construção & DIY',
    title: 'Personalize sua ilha do seu jeito',
    desc: 'Abra a mochila de aventuras, escolha móveis, árvores, cercas e decorações e posicione cada item diretamente no mapa para criar uma vila única.',
    mp4: 'assets/videos/clip-customize.mp4',
    webm: 'assets/videos/clip-customize.webm',
    poster: 'assets/homepage/hero-poster.jpg',
    keys: ['B Mochila', 'Clique Posicionar', 'C Craft']
  },
  {
    id: 'npc',
    num: '03',
    tag: 'NPCs & Missões',
    title: 'Converse com os mestres da ilha',
    desc: 'Encontre personagens carismáticos como o Dr. Arquimedes e o Bambu. Cada conversa traz dicas, histórias e novas missões de lógica e aventura.',
    mp4: 'assets/videos/clip-npc.mp4',
    webm: 'assets/videos/clip-npc.webm',
    poster: 'assets/homepage/char-npc-arquimedes.jpg',
    keys: ['E Interagir', 'Diálogos Vivos', 'Missões']
  },
  {
    id: 'lua',
    num: '04',
    tag: 'Estúdio de Códigos',
    title: 'Resolva desafios em Lua de verdade',
    desc: 'Arraste peças visuais na Mesa de Montagem e veja o código Lua real (como local material = "carvalho") ganhar vida instantaneamente para fabricar itens no jogo.',
    mp4: 'assets/videos/clip-lua.mp4',
    webm: 'assets/videos/clip-lua.webm',
    poster: 'assets/homepage/preview-lua-studio.jpg',
    keys: ['K Estúdio Lua', 'Blocos + Código', 'Executar']
  },
  {
    id: 'dragon-fly',
    num: '05',
    tag: 'Exploração Aérea',
    title: 'Voe alto com seus dragões',
    desc: 'Monte no seu dragão com [Espaço], ganhe altitude com [E] e sobrevoe praias douradas, ondas turquesa e florestas inteiras com liberdade total.',
    mp4: 'assets/videos/clip-dragon-fly.mp4',
    webm: 'assets/videos/clip-dragon-fly.webm',
    poster: 'assets/homepage/char-dragon-volt.jpg',
    keys: ['Espaço Montar', 'E Subir Voo', 'Q Descer']
  },
  {
    id: 'dragon-battle',
    num: '06',
    tag: 'Ação & Estratégia',
    title: 'Entre em batalhas com outros dragões',
    desc: 'Domine 4 habilidades especiais para cada dragão da sua equipe, lance raios, rajadas mágicas e evolua seus companheiros para encarar novos desafios.',
    mp4: 'assets/videos/clip-dragon-battle.mp4',
    webm: 'assets/videos/clip-dragon-battle.webm',
    poster: 'assets/homepage/char-dragon-volt.jpg',
    keys: ['1-4 Habilidades', 'Combate Aéreo', 'XP & Evolução']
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
    poster: 'assets/homepage/char-hero-rennan.png',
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
    role: 'Dragão Voador • Raio',
    name: 'Volt, o Dragão das Nuvens',
    quote: '“Veloz pelos céus da ilha, Volt carrega o aventureiro sobre o oceano e dispara rajadas cintilantes nas batalhas entre dragões.”',
    mp4: 'assets/videos/clip-dragon-battle.mp4',
    webm: 'assets/videos/clip-dragon-battle.webm',
    poster: 'assets/homepage/char-dragon-volt.jpg',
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
    role: 'NPC • Grão-Mestre',
    name: 'Dr. Arquimedes',
    quote: '“Pelas penas da sabedoria! O Grão-Mestre guia os jovens exploradores pelos segredos da ilha e conecta cada missão aos mestres de Lua.”',
    mp4: 'assets/videos/clip-npc.mp4',
    webm: 'assets/videos/clip-npc.webm',
    poster: 'assets/homepage/char-npc-arquimedes.jpg',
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
    role: 'Dragão Voador • Vento',
    name: 'Zephyr, Guardião dos Ventos',
    quote: '“Plana com suavidade sobre o arquipélago, ideal para descobrir novas ilhas, coletar recursos raros e explorar o mapa do alto.”',
    mp4: 'assets/videos/clip-dragon-fly.mp4',
    webm: 'assets/videos/clip-dragon-fly.webm',
    poster: 'assets/homepage/hero-poster.jpg',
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
    role: 'Mestre do Estúdio Lua',
    name: 'Bambu, o Engenheiro',
    quote: '“Transforme variáveis e comandos reais de Lua em móveis, pontes e invenções incríveis para deixar sua ilha ainda mais viva!”',
    mp4: 'assets/videos/clip-lua.mp4',
    webm: 'assets/videos/clip-lua.webm',
    poster: 'assets/homepage/preview-lua-studio.jpg',
    badgeImg: 'assets/homepage/preview-lua-studio.jpg',
    stats: [
      { label: 'Lógica Lua', val: 100 },
      { label: 'Construção', val: 96 },
      { label: 'Didática', val: 98 }
    ]
  }
];

function setVideoSources(videoEl, mp4, webm, poster) {
  if (!videoEl) return;
  videoEl.classList.add('is-switching');
  if (poster) videoEl.setAttribute('poster', poster);
  videoEl.innerHTML = `
    <source src="${webm}" type="video/webm" />
    <source src="${mp4}" type="video/mp4" />
  `;
  videoEl.load();
  const playPromise = videoEl.play();
  if (playPromise && typeof playPromise.catch === 'function') {
    playPromise.catch(() => {});
  }
  window.setTimeout(() => {
    videoEl.classList.remove('is-switching');
  }, 160);
}

function initDragonSpriteAnimator() {
  const stormFrames = Array.from({ length: 8 }, (_, i) => `assets/Dragon/dragon_fly_storm/flying/dragon_flying_frame_${i + 1}.svg`);
  const zephyrFrames = Array.from({ length: 8 }, (_, i) => `assets/Dragon/dragon_fly_zephyr/flying/zephyr_flying_right_frame_${i + 1}.svg`);

  let frameIdx = 0;
  window.setInterval(() => {
    if (document.body.classList.contains('reduce-motion')) return;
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
  const tagEl = document.getElementById('gameplay-info-tag');
  const titleEl = document.getElementById('gameplay-info-title');
  const descEl = document.getElementById('gameplay-info-desc');
  const keysEl = document.getElementById('gameplay-keycaps');
  const counterEl = document.getElementById('gameplay-slide-counter');
  const prevBtn = document.getElementById('btn-gameplay-prev');
  const nextBtn = document.getElementById('btn-gameplay-next');
  const tabBtns = Array.from(document.querySelectorAll('[data-gameplay-index]'));

  if (!videoEl || tabBtns.length === 0) return;

  let activeIdx = 0;

  function renderScene(index) {
    activeIdx = (index + GAMEPLAY_SCENES.length) % GAMEPLAY_SCENES.length;
    const scene = GAMEPLAY_SCENES[activeIdx];
    setVideoSources(videoEl, scene.mp4, scene.webm, scene.poster);
    if (tagEl) tagEl.textContent = scene.tag;
    if (titleEl) titleEl.textContent = scene.title;
    if (descEl) descEl.textContent = scene.desc;
    if (counterEl) counterEl.textContent = `${scene.num} / 0${GAMEPLAY_SCENES.length}`;
    if (keysEl) {
      keysEl.innerHTML = scene.keys.map((k) => `<span class="game-keycap">${k}</span>`).join('');
    }
    tabBtns.forEach((btn, idx) => {
      const isAct = idx === activeIdx;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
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
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    if (video) {
      video.currentTime = 0;
      const p = video.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
  }

  function closeModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (video) video.pause();
  }

  openBtn.addEventListener('click', openModal);
  closeBtn?.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
  });
}

function initMotionControlsAndReveal() {
  const toggleBtn = document.getElementById('btn-toggle-motion');
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    document.body.classList.add('reduce-motion');
    toggleBtn?.setAttribute('aria-pressed', 'true');
  }

  toggleBtn?.addEventListener('click', () => {
    const reduced = document.body.classList.toggle('reduce-motion');
    toggleBtn.setAttribute('aria-pressed', reduced ? 'true' : 'false');
    document.querySelectorAll('video[autoplay]').forEach((v) => {
      if (reduced) v.pause();
      else v.play().catch(() => {});
    });
  });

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

function bootHomeMotion() {
  initDragonSpriteAnimator();
  initGameplayShowcase();
  initCharacterRoster();
  initExplainerModal();
  initMotionControlsAndReveal();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootHomeMotion);
} else {
  bootHomeMotion();
}
