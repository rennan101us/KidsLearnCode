import { STORY_HEROES } from '../engine/StoryHeroes.js';

/** The interactive underwater scene is also the two possible rescue animations. */
export async function chooseStoryDestiny({ music, effects, onChosen, onRescued, selected = null, rescue = true }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'takuna-intro destiny-scene';
  dialog.setAttribute('aria-label', 'Escolha o seu Destino');
  dialog.innerHTML = `
    <div class="destiny-water" aria-hidden="true"></div>
    <svg width="0" height="0" class="destiny-current" aria-hidden="true">
      <filter id="destiny-current-filter" x="-6%" y="-6%" width="112%" height="112%">
        <feTurbulence type="fractalNoise" baseFrequency=".025 .018" numOctaves="2" seed="8" result="current">
          <animate attributeName="baseFrequency" values=".025 .018;.032 .024;.025 .018" dur="5s" repeatCount="indefinite"/>
        </feTurbulence>
        <feDisplacementMap in="SourceGraphic" in2="current" scale="3.5" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
    </svg>
    <h1>Escolha o seu Destino</h1>
    <div class="destiny-heroes">
      ${Object.entries(STORY_HEROES).map(([id, hero]) => `
        <button class="destiny-hero" data-hero="${id}" aria-pressed="false">
          <img class="destiny-character-art" src="/assets/videos/destino/${id}.webp?rev=3" alt="" draggable="false">
          <span>${hero.name}</span>
        </button>`).join('')}
    </div>
    <button class="destiny-confirm" disabled>Escolher</button>
    <div class="destiny-beam" aria-hidden="true"></div>
    <div class="destiny-whale" aria-hidden="true">
      <img class="destiny-whale-open" alt="" src="/assets/videos/destino/baleio.webp">
      <img class="destiny-whale-closed" alt="" src="/assets/videos/destino/baleio-closed.webp">
    </div>
    <p class="destiny-caption" aria-live="polite"></p>
    <audio preload="auto" src="/assets/videos/takuna-destino.m4a"></audio>`;
  const heroes = [...dialog.querySelectorAll('.destiny-hero')];
  const water = dialog.querySelector('.destiny-water');
  for (let index = 0; index < 28; index++) {
    const bubble = document.createElement('i');
    bubble.style.setProperty('--x', `${(index * 37) % 100}%`);
    bubble.style.setProperty('--size', `${4 + index % 13}px`);
    bubble.style.setProperty('--duration', `${5 + index % 8}s`);
    bubble.style.setProperty('--delay', `-${index % 9}s`);
    water.append(bubble);
  }
  const confirm = dialog.querySelector('.destiny-confirm');
  const caption = dialog.querySelector('.destiny-caption');
  const audio = dialog.querySelector('audio');
  const buses = [music, effects].filter(Boolean);
  let chosen = selected;
  let confirmed = false;
  let finish;
  const timers = [];
  const after = (ms, callback) => timers.push(setTimeout(callback, ms));
  const stop = () => finish?.(chosen);
  function updateAnchor() {
    const button = heroes.find(hero => hero.dataset.hero === chosen);
    if (!button) return;
    const rect = button.getBoundingClientRect();
    const container = dialog.getBoundingClientRect();
    dialog.style.setProperty('--destiny-selected-x', `${rect.left + rect.width / 2 - container.left}px`);
  }
  function select(id) {
    if (confirmed || (selected && id !== selected)) return;
    chosen = id;
    for (const button of heroes) {
      button.setAttribute('aria-pressed', String(button.dataset.hero === id));
    }
    confirm.disabled = false;
  }
  function confirmChoice() {
    if (confirmed || !chosen) return;
    confirmed = true;
    onChosen?.(chosen);
    if (!rescue) return stop();
    dialog.dataset.chosen = chosen;
    updateAnchor();
    dialog.classList.add('destiny-rescue');
    confirm.disabled = true;
    for (const button of heroes) button.disabled = true;
    audio.volume = Math.min(1, (music?.isMuted ? 0 : music?.volume || 0) +
      (effects?.isMuted ? 0 : effects?.volume || 0) * .2);
    audio.play().catch(() => {});
    after(460, () => { caption.textContent = 'Desperte, viajante.'; });
    after(2830, () => { caption.textContent = 'A Lua escolheu você.'; });
    after(4800, () => { caption.textContent = ''; dialog.classList.add('destiny-sinking'); });
    after(9500, () => dialog.classList.add('destiny-swallow'));
    after(10000, () => dialog.classList.add('destiny-depart'));
    after(13700, () => dialog.classList.add('closing'));
    after(14300, () => { onRescued?.(chosen); stop(); });
  }
  try {
    document.body.append(dialog);
    dialog.showModal();
    for (const bus of buses) bus.setCinematicMuted(true);
    dialog.addEventListener('cancel', event => event.preventDefault());
    window.addEventListener('resize', updateAnchor);
    for (const button of heroes) {
      button.addEventListener('click', () => select(button.dataset.hero));
    }
    confirm.addEventListener('click', confirmChoice);
    return await new Promise(resolve => {
      finish = resolve;
      if (chosen) {
        select(chosen);
        for (const button of heroes) button.disabled = button.dataset.hero !== chosen;
        confirm.focus();
      } else {
        heroes[0].focus();
      }
    });
  } finally {
    timers.forEach(clearTimeout);
    window.removeEventListener('resize', updateAnchor);
    audio.pause();
    dialog.close();
    dialog.remove();
    for (const bus of buses) bus.setCinematicMuted(false);
  }
}
