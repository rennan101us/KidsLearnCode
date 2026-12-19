import { STORY_HEROES } from '../engine/StoryHeroes.js';

/**
 * Interactive choice staged on the exact 16:9 frame the intro cutscene ends
 * on (1:45): same background, Koda and Misty in the same spots, now drifting
 * in living water. The whale is animated in-game from full-body frames of the
 * original design (closed / half-open / open mouth), never a video.
 */
export async function chooseStoryDestiny({ music, effects, onChosen, onRescued, selected = null, rescue = true }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'takuna-intro destiny-scene';
  dialog.setAttribute('aria-label', 'Escolha seu Destino');
  dialog.innerHTML = `
    <div class="destiny-stage">
      <img class="destiny-bg" src="/assets/videos/destino/water.webp" alt="" draggable="false">
      <div class="destiny-rays" aria-hidden="true"></div>
      <canvas class="destiny-particles" aria-hidden="true"></canvas>
      <div class="destiny-beam" aria-hidden="true"></div>
      ${Object.entries(STORY_HEROES).map(([id, hero]) => `
        <button class="destiny-hero" data-hero="${id}" aria-label="${hero.name}" aria-pressed="false">
          <span class="destiny-rig" aria-hidden="true">${RIG[id].map(part => `
            <img class="rig-part" data-part="${part.name}" src="/assets/videos/destino/rig-${id}-${part.name}.webp" alt="" draggable="false"
              style="transform-origin:${part.origin}">`).join('')}
          </span>
        </button>`).join('')}
      <div class="destiny-whale" aria-hidden="true">
        <img class="whale-closed" data-mouth="closed" src="/assets/videos/destino/baleio-inteiro-fechado.webp" alt="" draggable="false">
        <img class="whale-half" data-mouth="half" src="/assets/videos/destino/baleio-inteiro-entreaberto.webp" alt="" draggable="false">
        <img class="whale-open" data-mouth="open" src="/assets/videos/destino/baleio-inteiro-aberto.webp" alt="" draggable="false">
      </div>
      <div class="destiny-jaw" aria-hidden="true">
        <div class="destiny-mouth-shadow"></div>
        <img data-mouth="half" src="/assets/videos/destino/baleio-frente-entreaberto.webp" alt="" draggable="false">
        <img data-mouth="open" src="/assets/videos/destino/baleio-frente-aberto.webp" alt="" draggable="false">
      </div>
      <h1>Escolha seu Destino</h1>
      <p class="destiny-caption" aria-live="polite"></p>
    </div>
    <audio preload="auto" src="/assets/videos/takuna-destino.m4a"></audio>`;
  const stage = dialog.querySelector('.destiny-stage');
  const heroes = [...dialog.querySelectorAll('.destiny-hero')];
  const whale = dialog.querySelector('.destiny-whale');
  const jaw = dialog.querySelector('.destiny-jaw');
  const caption = dialog.querySelector('.destiny-caption');
  const audio = dialog.querySelector('audio');
  const buses = [music, effects].filter(Boolean);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let chosen = selected;
  let confirmed = false;
  let finish;
  const timers = [];
  const after = (ms, callback) => timers.push(setTimeout(callback, ms));
  const stop = () => finish?.(chosen);
  const particles = createParticles(dialog.querySelector('.destiny-particles'), stage, reduced);
  // Drift animates the artwork, not the button, so the click target stays put.
  const drifts = heroes.map((hero, index) => hero.firstElementChild.animate([
    { transform: 'translate(0,-1.1cqw) rotate(-1.1deg)' },
    { transform: `translate(${index ? -.5 : .5}cqw,1.1cqw) rotate(1.1deg)` }
  ], { duration: index ? 6400 : 5200, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' }));
  if (reduced) drifts.forEach(drift => drift.pause());
  heroes.forEach((hero, index) => animateRig(hero, index, reduced));

  function select(id) {
    if (confirmed || (selected && id !== selected)) return;
    chosen = id;
    for (const button of heroes) button.setAttribute('aria-pressed', String(button.dataset.hero === id));
  }

  // The whale front layer (whole whale with the mouth opening cut out) sits
  // above the hero: the chosen one is only visible through the mouth, and
  // the whale head covers them as it advances, so they are truly swallowed.
  function setMouth(frame) {
    for (const img of dialog.querySelectorAll('[data-mouth]')) {
      img.style.opacity = img.dataset.mouth === frame ? '1' : '0';
    }
    const shadow = dialog.querySelector('.destiny-mouth-shadow');
    if (shadow) shadow.style.opacity = frame === 'open' ? '.55' : frame === 'half' ? '.35' : '0';
  }

  function confirmChoice() {
    if (confirmed || !chosen) return;
    confirmed = true;
    onChosen?.(chosen);
    if (!rescue) return stop();
    dialog.dataset.chosen = chosen;
    dialog.classList.add('destiny-rescue');
    for (const button of heroes) button.disabled = true;
    const hero = heroes.find(button => button.dataset.hero === chosen);
    const sibling = heroes.find(button => button.dataset.hero !== chosen);
    drifts.forEach(drift => drift.cancel());
    stage.style.setProperty('--beam-x', chosen === 'koda' ? '26.5%' : '72.5%');
    requestAnimationFrame(() => stage.style.setProperty('--beam-x', '46%'));
    audio.volume = Math.min(1, (music?.isMuted ? 0 : music?.volume || 0) +
      (effects?.isMuted ? 0 : effects?.volume || 0) * .2);
    audio.play().catch(() => {});
    after(400, () => { caption.textContent = 'Desperte, viajante.'; });
    after(2200, () => { caption.textContent = 'A Lua escolheu você.'; });
    after(3400, () => { caption.textContent = ''; });
    // The sibling sinks away while the moonbeam still holds the chosen one,
    // who drifts up into the light at the center of the frame.
    after(600, () => {
      sibling.animate([
        { transform: 'translate(-50%,-50%)', opacity: 1 },
        { transform: `translate(-50%,-50%) translate(${chosen === 'koda' ? 2 : -2}cqw,34cqw) rotate(${chosen === 'koda' ? 6 : -6}deg) scale(.6)`, opacity: 0 }
      ], { duration: 3800, easing: 'cubic-bezier(.4,0,.7,.4)', fill: 'forwards' });
      particles.trail(chosen === 'koda' ? .72 : .27, .68, 14);
    });
    hero.animate([
      { left: chosen === 'koda' ? '26.5%' : '72.5%', top: '69%' },
      { left: '46%', top: '59%' }
    ], { duration: 2600, delay: 700, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'forwards' });
    hero.firstElementChild.animate([
      { transform: 'translateY(-.6cqw) rotate(-.8deg)' },
      { transform: 'translateY(.6cqw) rotate(.8deg)' }
    ], { duration: 2600, direction: 'alternate', iterations: 2, easing: 'ease-in-out' });
    // The whale is far bigger than the heroes: it swims in from the right
    // with its body trailing out of frame, mouth opening on the way, and
    // swallows the chosen hero without stopping; then a gulp, bubbles, exit.
    hero.style.zIndex = '5';
    after(2000, () => {
      const swim = [
        { transform: 'translate(150cqw,-2.6cqw) scaleX(-1) rotate(1.2deg)', offset: 0 },
        { transform: 'translate(112cqw,-3.6cqw) scaleX(-1) rotate(-1.2deg)', offset: .2 },
        { transform: 'translate(66cqw,-2.9cqw) scaleX(-1) rotate(.9deg)', offset: .4 },
        { transform: 'translate(20.8cqw,-3.2cqw) scaleX(-1) rotate(.4deg)', offset: .56 },
        { transform: 'translate(6cqw,-3.5cqw) scaleX(-1) rotate(-.8deg) scale(1.015)', offset: .68 },
        { transform: 'translate(2cqw,-3.2cqw) scaleX(-1) rotate(0deg) scale(1.04)', offset: .74 },
        { transform: 'translate(-72cqw,-3.8cqw) scaleX(-1) rotate(-1.4deg)', offset: .87 },
        { transform: 'translate(-148cqw,-4.4cqw) scaleX(-1) rotate(-2deg)', offset: 1 }
      ];
      // Linear easing on purpose: speed lives in the keyframe spacing, so the
      // mouth reaches the hero exactly when the swallow animation starts.
      for (const layer of [whale, jaw]) {
        layer.animate(swim, { duration: 7200, easing: 'linear', fill: 'forwards' });
      }
      const trail = setInterval(() => {
        const rect = whale.getBoundingClientRect();
        const box = stage.getBoundingClientRect();
        particles.trail(Math.min(.98, (rect.right - box.left) / box.width), (rect.top + rect.height * .34 - box.top) / box.height, 2);
      }, 180);
      after(6800, () => clearInterval(trail));
      after(1800, () => setMouth('half'));
      after(2700, () => setMouth('open'));
      after(4030, () => {
        hero.animate([
          { transform: 'translate(-50%,-50%) scale(1) rotate(0deg)', opacity: 1, filter: 'brightness(1)', offset: 0 },
          { transform: 'translate(-50%,-50%) translate(1.5cqw,.4cqw) scale(.62) rotate(-6deg)', opacity: 1, filter: 'brightness(.88)', offset: .5 },
          { transform: 'translate(-50%,-50%) translate(3.5cqw,.7cqw) scale(.45) rotate(-9deg)', opacity: .9, filter: 'brightness(.72) blur(.4px)', offset: .72 },
          { transform: 'translate(-50%,-50%) translate(5cqw,.9cqw) scale(.34) rotate(-11deg)', opacity: 0, filter: 'brightness(.6) blur(.8px)', offset: .88 },
          { transform: 'translate(-50%,-50%) translate(5.5cqw,.9cqw) scale(.28) rotate(-11deg)', opacity: 0, offset: 1 }
        ], { duration: 1500, easing: 'cubic-bezier(.45,0,.7,.7)', fill: 'forwards' });
        particles.trail(.42, .58, 18);
      });
      after(4950, () => setMouth('half'));
      after(5300, () => { setMouth('closed'); particles.burst(.34, .54, 34); });
    });
    after(8500, () => {
      const fade = setInterval(() => {
        audio.volume = Math.max(0, audio.volume - .08);
        if (audio.volume <= 0) clearInterval(fade);
      }, 90);
      timers.push(fade);
    });
    after(8900, () => dialog.classList.add('closing'));
    after(9500, () => { onRescued?.(chosen); stop(); });
  }

  try {
    document.body.append(dialog);
    // Preload and decode every layer before the first frame is shown, so
    // the heroes never appear with rig parts still missing.
    await Promise.race([
      Promise.all([...dialog.querySelectorAll('img')].map(img => img.decode().catch(() => {}))),
      new Promise(resolve => setTimeout(resolve, 2500))
    ]);
    dialog.showModal();
    particles.start();
    for (const bus of buses) bus.setCinematicMuted(true);
    dialog.addEventListener('cancel', event => event.preventDefault());
    for (const button of heroes) {
      button.addEventListener('click', () => { select(button.dataset.hero); confirmChoice(); });
    }
    return await new Promise(resolve => {
      finish = resolve;
      if (chosen) {
        select(chosen);
        for (const button of heroes) button.disabled = button.dataset.hero !== chosen;
        heroes.find(hero => hero.dataset.hero === chosen)?.focus();
      } else {
        heroes[0].focus();
      }
    });
  } finally {
    timers.forEach(clearTimeout);
    particles.stop();
    audio.pause();
    dialog.close();
    dialog.remove();
    for (const bus of buses) bus.setCinematicMuted(false);
  }
}


/**
 * Cutout rig over the approved artwork: each layer is one body part or
 * garment segmented from the artwork (bone-distance partition, so the layers
 * always reassemble the full silhouette with no holes), rotating around its
 * joint. Head, arms and legs sway while shirt and shorts ripple like cloth.
 */
const RIG = {
  koda: [
    { name: 'leg-left', origin: '46% 78%' },
    { name: 'leg-right', origin: '60% 76%' },
    { name: 'arm-left', origin: '40% 54%' },
    { name: 'arm-right', origin: '62% 50%' },
    { name: 'shorts', origin: '52% 66%' },
    { name: 'shirt', origin: '50% 45%' },
    { name: 'head', origin: '42% 46%' }
  ],
  misty: [
    { name: 'leg-left', origin: '46% 82%' },
    { name: 'leg-right', origin: '58% 82%' },
    { name: 'arm-left', origin: '45% 60%' },
    { name: 'arm-right', origin: '74% 63%' },
    { name: 'shorts', origin: '54% 72%' },
    { name: 'shirt', origin: '56% 54%' },
    { name: 'head', origin: '56% 52%' }
  ]
};

const RIG_MOTION = {
  'head': { frames: ['rotate(-1.8deg) translateY(.4%)', 'rotate(1.8deg) translateY(-.4%)'], duration: 4600 },
  'arm-left': { frames: ['rotate(3.5deg)', 'rotate(-3.5deg)'], duration: 3800 },
  'arm-right': { frames: ['rotate(-3.5deg)', 'rotate(3.5deg)'], duration: 4200 },
  'leg-left': { frames: ['rotate(-2.5deg)', 'rotate(1.5deg)'], duration: 4400 },
  'leg-right': { frames: ['rotate(-1.5deg)', 'rotate(2.5deg)'], duration: 4000 },
  'shirt': { frames: ['skewX(-1.1deg) scaleY(1)', 'skewX(1.1deg) scaleY(1.022)'], duration: 3400 },
  'shorts': { frames: ['skewX(.8deg) translateY(0)', 'skewX(-.8deg) translateY(.5%)'], duration: 3600 }
};

function animateRig(hero, heroIndex, reduced) {
  hero.querySelectorAll('.rig-part').forEach((part, index) => {
    const motion = RIG_MOTION[part.dataset.part];
    const animation = part.animate(
      motion.frames.map(transform => ({ transform })),
      { duration: motion.duration, delay: -(heroIndex * 1700 + index * 430),
        direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' });
    if (reduced) animation.pause();
  });
}

/** Living water: rising bubbles, glowing plankton and soft foreground bubbles. */
function createParticles(canvas, stage, reduced) {
  const ctx = canvas.getContext('2d');
  const bubbles = [];
  const plankton = [];
  const bursts = [];
  let width = 0, height = 0, raf = 0, last = 0, running = false;
  const rand = (min, max) => min + Math.random() * (max - min);
  function resize() {
    const box = stage.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    width = box.width; height = box.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function seed() {
    bubbles.length = 0; plankton.length = 0;
    const scale = reduced ? .35 : 1;
    for (let i = 0; i < 64 * scale; i++) bubbles.push({
      x: Math.random(), y: Math.random(), r: rand(.8, 3.4), speed: rand(.012, .04),
      wobble: rand(0, Math.PI * 2), big: i < 7
    });
    for (let i = 0; i < 90 * scale; i++) plankton.push({
      x: Math.random(), y: Math.random(), r: rand(.5, 1.7), phase: rand(0, Math.PI * 2), drift: rand(.002, .008)
    });
  }
  function drawBubble(x, y, r, alpha) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(190,235,255,${alpha})`;
    ctx.lineWidth = Math.max(.6, r * .22);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x - r * .35, y - r * .35, r * .28, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(230,250,255,${alpha * .8})`;
    ctx.fill();
  }
  function frame(now) {
    if (!running) return;
    const dt = Math.min(.05, (now - last) / 1000 || .016);
    last = now;
    ctx.clearRect(0, 0, width, height);
    for (const p of plankton) {
      p.x -= p.drift * dt; p.y += Math.sin(now / 1600 + p.phase) * .0004;
      if (p.x < -.02) p.x = 1.02;
      const twinkle = .25 + .55 * (0.5 + 0.5 * Math.sin(now / 700 + p.phase));
      ctx.beginPath();
      ctx.arc(p.x * width, p.y * height, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(160,225,255,${twinkle})`;
      ctx.fill();
    }
    for (const b of bubbles) {
      b.y -= b.speed * dt * (b.big ? .55 : 1);
      b.wobble += dt * 2.2;
      if (b.y < -.04) { b.y = 1.04; b.x = Math.random(); }
      const r = b.big ? b.r * 7 : b.r;
      drawBubble((b.x + Math.sin(b.wobble) * .004) * width, b.y * height, r, b.big ? .08 : .5);
    }
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.life -= dt;
      if (b.life <= 0) { bursts.splice(i, 1); continue; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.vy -= .05 * dt;
      drawBubble(b.x * width, b.y * height, b.r, Math.min(.75, b.life));
    }
    raf = requestAnimationFrame(frame);
  }
  const observer = new ResizeObserver(() => { resize(); });
  return {
    start() { resize(); seed(); running = true; observer.observe(stage); raf = requestAnimationFrame(frame); },
    stop() { running = false; cancelAnimationFrame(raf); observer.disconnect(); },
    burst(x, y, count) {
      for (let i = 0; i < count; i++) bursts.push({
        x: x + rand(-.015, .015), y: y + rand(-.02, .02), r: rand(1.2, 4.2),
        vx: rand(-.05, .05), vy: rand(-.09, -.02), life: rand(.7, 1.6)
      });
    },
    trail(x, y, count) {
      for (let i = 0; i < count; i++) bursts.push({
        x: x + rand(-.01, .01), y: y + rand(-.015, .015), r: rand(.8, 2.6),
        vx: rand(-.015, .03), vy: rand(-.06, -.025), life: rand(.6, 1.3)
      });
    }
  };
}
