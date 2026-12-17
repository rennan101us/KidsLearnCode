import { ModularAvatarRenderer } from '../engine/animation/ModularAvatarRenderer.js';
import { STORY_HEROES, storyHeroAvatar } from '../engine/StoryHeroes.js';

/** The interactive underwater scene is also the two possible rescue animations. */
export async function chooseStoryDestiny({ music, effects, onChosen, onRescued, selected = null, rescue = true }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'takuna-intro destiny-scene';
  dialog.setAttribute('aria-label', 'Escolha o seu Destino');
  dialog.innerHTML = `
    <div class="destiny-water" aria-hidden="true"></div>
    <h1>Escolha o seu Destino</h1>
    <div class="destiny-heroes">
      ${Object.entries(STORY_HEROES).map(([id, hero]) => `
        <button class="destiny-hero" data-hero="${id}" aria-pressed="false">
          <canvas width="320" height="340" aria-hidden="true"></canvas>
          <span>${hero.name}</span>
        </button>`).join('')}
    </div>
    <button class="destiny-confirm" disabled>Escolher</button>
    <div class="destiny-beam" aria-hidden="true"></div>
    <img class="destiny-whale" alt="" src="/assets/ilha-lua/cenario/whale_guardian_emerge_open.svg">
    <p class="destiny-caption" aria-live="polite"></p>
    <audio preload="auto" src="/assets/videos/takuna-destino.m4a"></audio>`;
  const renderer = new ModularAvatarRenderer();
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
  const configs = heroes.map(button => storyHeroAvatar(button.dataset.hero));
  let frame = 0;
  let chosen = selected;
  let confirmed = false;
  let start = performance.now();
  let finish;
  const timers = [];
  const after = (ms, callback) => timers.push(setTimeout(callback, ms));
  const stop = () => finish?.(chosen);
  function draw(now) {
    const time = (now - start) / 1000;
    heroes.forEach((button, index) => {
      const canvas = button.querySelector('canvas');
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      renderer.render(ctx, 160, 30, 'south', 'idle', time, configs[index], 1.05);
    });
    frame = requestAnimationFrame(draw);
  }
  function select(id) {
    if (confirmed) return;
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
    dialog.classList.add('destiny-rescue');
    confirm.disabled = true;
    for (const button of heroes) button.disabled = true;
    audio.volume = Math.min(1, buses.reduce((sum, bus) => sum + (bus.isMuted ? 0 : bus.volume), 0));
    audio.play().catch(() => {});
    after(460, () => { caption.textContent = 'Desperte, viajante.'; });
    after(2830, () => { caption.textContent = 'A Lua escolheu você.'; });
    after(4800, () => { caption.textContent = ''; dialog.classList.add('destiny-sinking'); });
    after(7600, () => dialog.classList.add('destiny-swallow'));
    after(11800, () => dialog.classList.add('closing'));
    after(12300, () => { onRescued?.(chosen); stop(); });
  }
  try {
    document.body.append(dialog);
    dialog.showModal();
    for (const bus of buses) bus.setCinematicMuted(true);
    dialog.addEventListener('cancel', event => event.preventDefault());
    for (const button of heroes) {
      button.addEventListener('click', () => select(button.dataset.hero));
    }
    confirm.addEventListener('click', confirmChoice);
    frame = requestAnimationFrame(draw);
    return await new Promise(resolve => {
      finish = resolve;
      if (chosen) {
        select(chosen);
        confirmChoice();
      } else {
        heroes[0].focus();
      }
    });
  } finally {
    timers.forEach(clearTimeout);
    cancelAnimationFrame(frame);
    audio.pause();
    dialog.close();
    dialog.remove();
    for (const bus of buses) bus.setCinematicMuted(false);
  }
}
