import { isBattleMovementLocked } from './DragonManager.js';
import { ring, octagonDistance } from './KrekaRing.js';
import { soundFX } from './SoundFX.js';
import { musicManager } from './MusicManager.js';

const TILE_SIZE = 64;
const EPS = 1e-9;
const HEAD_SCALE = 2.1; // ~3x a altura do jogador montado na Astrá

// Tentáculos em anel interno (~44%-54% do raio), deixando corredor amplo de 5 a 7 tiles até os pilares externos.
// Escala k (~0.96 a 1.18) deixa os tentáculos 2x a 2.5x mais altos que o jogador montado na Astrá.
const PHASE1_TENTACLE_LAYOUT = [
  { type: 'impacto',   nx:  0.00, ny: -0.46, k: 0.96, flip: false },
  { type: 'abissal',   nx: -0.38, ny: -0.32, k: 1.04, flip: false },
  { type: 'varredura', nx:  0.38, ny: -0.32, k: 1.04, flip: true  },
  { type: 'captura',   nx: -0.52, ny:  0.08, k: 1.12, flip: false },
  { type: 'captura',   nx:  0.52, ny:  0.08, k: 1.12, flip: true  },
  { type: 'varredura', nx: -0.38, ny:  0.42, k: 1.16, flip: false },
  { type: 'abissal',   nx:  0.38, ny:  0.42, k: 1.16, flip: true  },
  { type: 'impacto',   nx:  0.00, ny:  0.54, k: 1.02, flip: true  }
];

const PHASE3_ELITE_LAYOUT = [
  { type: 'abissal',   nx: -0.46, ny: -0.28, k: 1.14, flip: false },
  { type: 'varredura', nx:  0.46, ny: -0.28, k: 1.14, flip: true  },
  { type: 'captura',   nx: -0.44, ny:  0.38, k: 1.18, flip: false },
  { type: 'impacto',   nx:  0.44, ny:  0.38, k: 1.18, flip: true  }
];

const PHASE_CYCLE_CONFIG = {
  2: { cycleLength: 9.4, opening: 5.2, volleyInterval: 0.66, radialCount: 14, aimedCount: 7 },
  3: { cycleLength: 8.8, opening: 5.0, volleyInterval: 0.58, radialCount: 16, aimedCount: 8 },
  4: { cycleLength: 8.0, opening: 4.8, volleyInterval: 0.48, radialCount: 18, aimedCount: 9 }
};

const HEART_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="#ea580c" stroke="#7a583e" stroke-width="2" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
const SHIELD_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>';
const TARGET_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/></svg>';
const SPARK_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
const EXIT_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>';

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const dist2d = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

let sharedFramesPromise = null;
const spriteImageCache = new Map();

async function loadKrekaFrames() {
  if (!sharedFramesPromise) {
    sharedFramesPromise = (async () => {
      const res = await fetch(new URL('../../assets/kreka/frames.gz', import.meta.url));
      if (!res.ok) throw new Error(`Kreka frames HTTP ${res.status}`);
      return await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).json();
    })().catch((err) => {
      sharedFramesPromise = null;
      throw err;
    });
  }
  return sharedFramesPromise;
}

function getFrameImage(frames, spriteName, mode, frameIndex) {
  const sprite = frames?.[spriteName];
  if (!sprite) return null;
  const seq = sprite[mode] || sprite.idle;
  if (!seq || !seq.length) return null;
  const idx = ((frameIndex % seq.length) + seq.length) % seq.length;
  const key = `${spriteName}:${mode}:${idx}`;
  let img = spriteImageCache.get(key);
  if (!img) {
    const isHead = spriteName.startsWith('kreka-');
    // ViewBox amplo ao redor da linha d'água (0, 0) para nunca cortar bordas em máscara quadrada
    const vbX = isHead ? -320 : -220;
    const vbY = isHead ? -360 : -400;
    const vbW = isHead ? 640 : 440;
    const vbH = isHead ? 480 : 480;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${vbW}" height="${vbH}" viewBox="${vbX} ${vbY} ${vbW} ${vbH}">${seq[idx]}</svg>`;
    img = new Image();
    img._vbX = vbX;
    img._vbY = vbY;
    img._vbW = vbW;
    img._vbH = vbH;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    spriteImageCache.set(key, img);
  }
  return img;
}

let prewarmStarted = false;
function prewarmKrekaFrames(frames) {
  if (!frames || prewarmStarted || typeof Image === 'undefined') return;
  prewarmStarted = true;
  const spriteNames = ['kreka-frente', 'kreka-perfil-direito', 'kreka-costas', 'tentaculo-impacto', 'tentaculo-abissal', 'tentaculo-varredura', 'tentaculo-captura'];
  const modes = ['idle', 'furia', 'ataque', 'dano', 'derrota'];
  // Decodifica imediatamente os primeiros quadros para evitar qualquer piscar na entrada
  for (const name of spriteNames) {
    for (const mode of modes) {
      const seq = frames[name]?.[mode];
      if (!seq) continue;
      for (let i = 0; i < Math.min(4, seq.length); i++) {
        getFrameImage(frames, name, mode, i);
      }
    }
  }
  // Pré-aquece o restante dos quadros em lotes leves em segundo plano
  const queue = [];
  for (const name of spriteNames) {
    for (const mode of modes) {
      const seq = frames[name]?.[mode];
      if (!seq) continue;
      for (let i = 4; i < seq.length; i++) {
        queue.push([name, mode, i]);
      }
    }
  }
  const step = () => {
    const batch = queue.splice(0, 12);
    for (const [n, m, idx] of batch) {
      getFrameImage(frames, n, m, idx);
    }
    if (queue.length > 0 && typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(step);
    }
  };
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(step);
}

export function createKrekaWorldState(dragonLevel = 12, tileSize = TILE_SIZE, { withIntro = false } = {}) {
  const dmgScale = Math.max(1, 1 + (Math.max(1, dragonLevel) - 1) * 0.22);
  const cx = ring.x * tileSize;
  const cy = ring.y * tileSize;
  const rx = ring.rx * tileSize;
  const ry = ring.ry * tileSize;

  const armMaxHp = Math.round(320 * dmgScale);
  const headMaxHp = Math.round(3200 * dmgScale);

  const arms = PHASE1_TENTACLE_LAYOUT.map((cfg, i) => {
    const baseX = cx + cfg.nx * rx;
    const baseY = cy + cfg.ny * ry;
    return {
      id: `p1_arm_${i}`,
      type: cfg.type,
      x: baseX,
      y: baseY - 145 * cfg.k,
      baseX,
      baseY,
      k: cfg.k,
      flip: cfg.flip,
      elite: false,
      hp: armMaxHp,
      maxHp: armMaxHp,
      next: 1.8 + i * 1.15,
      hit: -10,
      dead: -1,
      aim: null,
      fired: false,
      emergeProgress: withIntro ? 0 : 1
    };
  });

  return {
    cx,
    cy,
    rx,
    ry,
    dmgScale,
    phase: 1, // 1: 8 Tentacles, 2: Abyssal Fury, 3: Rebirth (50% HP), 4: Final Eclipse (25% HP)
    phaseBannerText: 'FASE I · CERCO DOS TENTÁCULOS',
    phaseBannerTimer: withIntro ? 0 : 2.8,
    phaseTransitionUntil: 0,
    phaseDialogueText: '',
    phaseDialogueUntil: 0,
    phase3Triggered: false,
    phase4Triggered: false,
    intro: withIntro ? {
      timer: 0,
      emergeDur: 1.8,
      dialogueEnd: 4.8,
      tentaclesEnd: 6.6,
      headProgress: 0,
      roared: false,
      revealedArms: 0,
      dialogueText: 'O oceano pertence ao Eclipse... Este será o seu fim!'
    } : null,
    arms,
    head: {
      x: cx,
      y: cy - 72,
      baseX: cx,
      baseY: cy + 96,
      hp: headMaxHp,
      maxHp: headMaxHp,
      displayHp: headMaxHp, // Trailing ghost-damage bar (Elden Ring style)
      hit: -10,
      dead: -1
    },
    player: {
      hp: 100,
      maxHp: 100,
      immuneUntil: 0,
      snaredUntil: 0,
      hitFlashUntil: 0
    },
    time: 0,
    angle: 0,
    furyStart: undefined,
    cycleAnchor: undefined,
    nextVolley: 0,
    vulnCycleAnnounced: -1,
    blockedAt: -10,
    shots: [],
    whirlpools: [],
    healOrbs: [],
    laser: null, // Phase 4 rotating abyssal laser
    waterRipples: [],
    hitBursts: [],
    hitSparks: [],
    floatingTexts: [],
    sinking: false,
    sinkingTimer: 0,
    sinkingDuration: 2.6,
    defeated: false,
    playerDefeated: false
  };
}

export function isWorldKrekaVulnerable(s) {
  if (!s || s.head.hp <= 0 || s.phase < 2 || s.cycleAnchor === undefined) return false;
  if (s.time + EPS < s.phaseTransitionUntil) return false;
  const cfg = PHASE_CYCLE_CONFIG[s.phase] || PHASE_CYCLE_CONFIG[2];
  const elapsed = s.time - s.cycleAnchor;
  if (elapsed < 0) return false;
  const beat = (elapsed + EPS) % cfg.cycleLength;
  return beat >= cfg.opening;
}

export function getWorldVulnerabilityRatio(s) {
  if (!isWorldKrekaVulnerable(s)) return 0;
  const cfg = PHASE_CYCLE_CONFIG[s.phase] || PHASE_CYCLE_CONFIG[2];
  const elapsed = s.time - s.cycleAnchor;
  const beat = (elapsed + EPS) % cfg.cycleLength;
  const windowDur = Math.max(0.1, cfg.cycleLength - cfg.opening);
  return clamp(1 - (beat - cfg.opening) / windowDur, 0, 1);
}

export function getWorldKrekaRune(s) {
  const dir = Math.round(s.angle / (Math.PI / 2)) * (Math.PI / 2);
  return {
    x: s.head.x + Math.sin(dir) * 108,
    y: s.head.y - 94
  };
}

export function applyWorldKrekaDamage(s, target, amount, isCritical = false) {
  if (!s || s.sinking || s.playerDefeated || !target || target.hp <= 0) return { hit: false, blocked: false };
  const isHead = target === s.head;
  if (isHead && !isWorldKrekaVulnerable(s)) {
    s.blockedAt = s.time;
    return { hit: false, blocked: true };
  }

  const dmg = Math.max(1, Math.round(amount * (isHead && isCritical ? 1.35 : 1)));
  target.hp = Math.max(0, target.hp - dmg);
  target.hit = s.time;

  let phaseChangedTo = null;
  let tentacleDefeated = false;
  let bossDefeated = false;

  if (target.hp <= 0) {
    target.dead = s.time;
    if (!isHead) {
      tentacleDefeated = true;
      // Spawn Lunar Healing Orb at tentacle position
      s.healOrbs.push({
        x: target.baseX,
        y: target.baseY - 18,
        heal: 18,
        born: s.time,
        until: s.time + 14.0
      });
      // Phase 1 -> Phase 2 when all 8 Phase 1 tentacles are destroyed
      if (s.phase === 1 && s.arms.every((a) => a.hp <= 0)) {
        s.phase = 2;
        s.phaseTransitionUntil = s.time + 2.8;
        s.phaseDialogueText = 'Tolo... Isso ainda não acabou! Sinta a Fúria Abissal!';
        s.phaseDialogueUntil = s.phaseTransitionUntil;
        s.furyStart = s.phaseTransitionUntil;
        s.cycleAnchor = s.phaseTransitionUntil;
        s.nextVolley = 0;
        s.vulnCycleAnnounced = -1;
        s.shots = [];
        s.phaseBannerText = 'FASE II · FÚRIA ABISSAL';
        s.phaseBannerTimer = 3.2;
        phaseChangedTo = 2;
      }
    } else {
      bossDefeated = true;
      s.sinking = true;
      s.sinkingTimer = 0;
      s.defeated = true;
      s.shots = [];
      s.whirlpools = [];
      s.laser = null;
      for (const a of s.arms) {
        if (a.hp > 0) {
          a.hp = 0;
          a.dead = s.time;
        }
      }
    }
  } else if (isHead) {
    const ratio = s.head.hp / s.head.maxHp;
    // Trigger Phase 3 at <= 50% HP
    if (!s.phase3Triggered && ratio <= 0.5) {
      s.phase3Triggered = true;
      s.phase = 3;
      s.phaseTransitionUntil = s.time + 2.8;
      s.phaseDialogueText = 'Eu só estou começando! Ergam-se das profundezas!';
      s.phaseDialogueUntil = s.phaseTransitionUntil;
      s.cycleAnchor = s.phaseTransitionUntil;
      s.nextVolley = 0;
      s.vulnCycleAnnounced = -1;
      s.shots = [];
      s.phaseBannerText = 'FASE III · RENASCIMENTO DAS PROFUNDEZAS';
      s.phaseBannerTimer = 3.2;
      phaseChangedTo = 3;

      const eliteHp = Math.round(380 * s.dmgScale);
      const elites = PHASE3_ELITE_LAYOUT.map((cfg, idx) => {
        const baseX = s.cx + cfg.nx * s.rx;
        const baseY = s.cy + cfg.ny * s.ry;
        return {
          id: `p3_elite_${idx}`,
          type: cfg.type,
          x: baseX,
          y: baseY - 145 * cfg.k,
          baseX,
          baseY,
          k: cfg.k,
          flip: cfg.flip,
          elite: true,
          hp: eliteHp,
          maxHp: eliteHp,
          next: s.phaseTransitionUntil + 1.0 + idx * 1.4,
          hit: -10,
          dead: -1,
          aim: null,
          fired: false
        };
      });
      s.arms.push(...elites);

      // Spawn 2 abyssal whirlpools in the mid-corridor
      s.whirlpools = [
        { x: s.cx - s.rx * 0.62, y: s.cy + s.ry * 0.10, radius: 195, pull: 145, angle: 0 },
        { x: s.cx + s.rx * 0.62, y: s.cy + s.ry * 0.10, radius: 195, pull: 145, angle: Math.PI }
      ];
    }
    // Trigger Phase 4 at <= 25% HP
    else if (!s.phase4Triggered && ratio <= 0.25) {
      s.phase4Triggered = true;
      s.phase = 4;
      s.phaseTransitionUntil = s.time + 2.9;
      s.phaseDialogueText = 'Você vai se arrepender de desafiar o Eclipse! Agora verá o verdadeiro terror!';
      s.phaseDialogueUntil = s.phaseTransitionUntil;
      s.cycleAnchor = s.phaseTransitionUntil;
      s.nextVolley = 0;
      s.vulnCycleAnnounced = -1;
      s.shots = [];
      s.phaseBannerText = 'FASE IV · ECLIPSE FINAL';
      s.phaseBannerTimer = 3.4;
      phaseChangedTo = 4;
    }
  }

  return { hit: true, blocked: false, dmg, isCritical: isHead && isCritical, phaseChangedTo, tentacleDefeated, bossDefeated };
}

export function stepKrekaWorldState(s, dt, playerPos, isDodging = false) {
  const result = {
    vulnJustOpened: false,
    playerHit: false,
    playerDamage: 0,
    healedAmount: 0,
    pullX: 0,
    pullY: 0,
    sinkingDone: false
  };
  if (!s) return result;

  // Smooth Elden Ring ghost-damage trailing bar
  if (s.head.displayHp > s.head.hp) {
    s.head.displayHp = Math.max(s.head.hp, s.head.displayHp - s.head.maxHp * 0.22 * dt);
  } else {
    s.head.displayHp = s.head.hp;
  }

  if (s.phaseBannerTimer > 0) {
    s.phaseBannerTimer = Math.max(0, s.phaseBannerTimer - dt);
  }

  // Update floating texts & water ripples
  for (let i = s.floatingTexts.length - 1; i >= 0; i--) {
    const ft = s.floatingTexts[i];
    ft.life += dt;
    ft.y -= 36 * dt;
    if (ft.life >= ft.maxLife) s.floatingTexts.splice(i, 1);
  }
  for (let i = s.waterRipples.length - 1; i >= 0; i--) {
    const r = s.waterRipples[i];
    r.life += dt;
    r.radius += r.speed * dt;
    if (r.life >= r.maxLife) s.waterRipples.splice(i, 1);
  }
  for (let i = s.hitBursts.length - 1; i >= 0; i--) {
    const b = s.hitBursts[i];
    b.life += dt;
    b.radius += b.speed * dt;
    if (b.life >= b.maxLife) s.hitBursts.splice(i, 1);
  }
  for (let i = s.hitSparks.length - 1; i >= 0; i--) {
    const sp = s.hitSparks[i];
    sp.life += dt;
    sp.x += sp.vx * dt;
    sp.y += sp.vy * dt;
    sp.vx *= Math.pow(0.08, dt);
    sp.vy *= Math.pow(0.08, dt);
    if (sp.life >= sp.maxLife) s.hitSparks.splice(i, 1);
  }

  if (s.intro) {
    s.time += dt;
    s.intro.timer += dt;
    const it = s.intro.timer;
    // Stage 1: Kreka head emerges from the sea (0 -> 1.8s)
    s.intro.headProgress = clamp(it / s.intro.emergeDur, 0, 1);
    if (it < s.intro.emergeDur && Math.random() < dt * 10) {
      s.waterRipples.push({
        x: s.head.baseX + (Math.random() - 0.5) * 200,
        y: s.head.baseY + (Math.random() - 0.5) * 60,
        radius: 26,
        speed: 95,
        life: 0,
        maxLife: 0.9,
        color: '#99deff'
      });
    }
    // Stage 3: 8 Tentacles emerge sequentially (4.8s -> 6.6s)
    if (it >= s.intro.dialogueEnd) {
      const tSince = it - s.intro.dialogueEnd;
      for (let i = 0; i < s.arms.length; i++) {
        const armStart = i * 0.19;
        const p = clamp((tSince - armStart) / 0.34, 0, 1);
        const prev = s.arms[i].emergeProgress ?? 0;
        s.arms[i].emergeProgress = p;
        if (prev === 0 && p > 0) {
          s.intro.revealedArms = Math.max(s.intro.revealedArms, i + 1);
          s.waterRipples.push({
            x: s.arms[i].baseX,
            y: s.arms[i].baseY,
            radius: 24,
            speed: 110,
            life: 0,
            maxLife: 0.85,
            color: '#99deff'
          });
          result.tentacleEmerged = true;
        }
      }
    }
    if (it >= s.intro.tentaclesEnd) {
      for (const a of s.arms) a.emergeProgress = 1;
      s.intro = null;
      s.time = 0;
      s.phaseBannerText = 'FASE I · CERCO DOS TENTÁCULOS';
      s.phaseBannerTimer = 2.8;
      result.introJustFinished = true;
    }
    return result;
  }

  if (s.sinking) {
    s.time += dt;
    s.sinkingTimer += dt;
    if (Math.random() < dt * 8) {
      s.waterRipples.push({
        x: s.head.baseX + (Math.random() - 0.5) * 140,
        y: s.head.baseY + (Math.random() - 0.5) * 60,
        radius: 18,
        speed: 65,
        life: 0,
        maxLife: 1.1,
        color: '#99deff'
      });
    }
    if (s.sinkingTimer >= s.sinkingDuration) {
      result.sinkingDone = true;
    }
    return result;
  }

  if (s.playerDefeated) return result;

  const t = (s.time += dt);
  const px = playerPos.x;
  const py = playerPos.y;
  const h = s.head;

  // Rotate Kreka toward Astra
  const desired = Math.atan2(px - h.x, py - h.y);
  const delta = desired - s.angle;
  s.angle += clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -dt * 1.1, dt * 1.1);

  const hurtPlayer = (amount, snare = false) => {
    if (isDodging || t < s.player.immuneUntil || s.player.hp <= 0) return;
    s.player.hp = Math.max(0, s.player.hp - amount);
    s.player.immuneUntil = t + 1.05;
    s.player.hitFlashUntil = t + 0.35;
    if (snare) s.player.snaredUntil = t + 1.1;
    result.playerHit = true;
    result.playerDamage = amount;
    if (s.player.hp <= 0) {
      s.playerDefeated = true;
    }
  };

  // Collect Lunar Healing Orbs
  for (let i = s.healOrbs.length - 1; i >= 0; i--) {
    const orb = s.healOrbs[i];
    if (t >= orb.until) {
      s.healOrbs.splice(i, 1);
      continue;
    }
    if (dist2d(px, py, orb.x, orb.y) < 66) {
      const before = s.player.hp;
      s.player.hp = Math.min(s.player.maxHp, s.player.hp + orb.heal);
      result.healedAmount += s.player.hp - before;
      s.floatingTexts.push({
        x: px,
        y: py - 34,
        text: `+${orb.heal} HP`,
        color: '#19c8b9',
        life: 0,
        maxLife: 1.1
      });
      s.healOrbs.splice(i, 1);
    }
  }

  // Update Whirlpools (Phase 3 & 4)
  for (const wp of s.whirlpools) {
    wp.angle += dt * (s.phase >= 4 ? 3.2 : 2.2);
    const dx = wp.x - px;
    const dy = wp.y - py;
    const d = Math.hypot(dx, dy);
    if (d < wp.radius && d > 8) {
      const strength = (1 - d / wp.radius) * wp.pull;
      result.pullX += (dx / d) * strength * dt;
      result.pullY += (dy / d) * strength * dt;
    }
    if (d < 48) {
      hurtPlayer(8, false);
    }
  }

  // Tentacle AI (Phase 1 & Phase 3/4 Elite Tentacles)
  const fireOrb = (ox, oy, tx, ty, speed = 290) => {
    const d = Math.max(1, dist2d(ox, oy, tx, ty));
    s.shots.push({
      x: ox,
      y: oy,
      vx: ((tx - ox) / d) * speed,
      vy: ((ty - oy) / d) * speed,
      r: 19,
      dmg: 12,
      until: t + 6.5
    });
  };

  for (const a of s.arms) {
    if (a.hp <= 0) continue;
    const age = t - a.next;
    if (age < 0) continue;
    if (!a.aim) {
      a.aim = { x: px, y: py };
    }
    const windup = a.elite ? 1.15 : 1.35;
    if (age >= windup && !a.fired) {
      a.fired = true;
      const b = a.aim;
      s.waterRipples.push({ x: b.x, y: b.y, radius: 22, speed: 120, life: 0, maxLife: 0.75, color: '#ff8174' });
      if (a.type === 'abissal') {
        fireOrb(a.x, a.y, b.x, b.y, a.elite ? 320 : 285);
        if (a.elite) {
          const ang = Math.atan2(b.y - a.y, b.x - a.x);
          fireOrb(a.x, a.y, a.x + Math.cos(ang + 0.24) * 100, a.y + Math.sin(ang + 0.24) * 100, 300);
          fireOrb(a.x, a.y, a.x + Math.cos(ang - 0.24) * 100, a.y + Math.sin(ang - 0.24) * 100, 300);
        }
      } else if (a.type === 'impacto' && dist2d(px, py, b.x, b.y) < 135) {
        hurtPlayer(16, false);
      } else if (a.type === 'captura' && dist2d(px, py, b.x, b.y) < 105) {
        hurtPlayer(10, true);
      } else if (a.type === 'varredura' && Math.abs(py - b.y) < 58) {
        hurtPlayer(14, false);
      }
    }
    const cooldown = a.elite ? 6.8 : 8.4;
    if (age >= windup + 1.1) {
      a.next = t + cooldown - 1.1;
      a.aim = null;
      a.fired = false;
    }
  }

  // Head Bullet Hell & Phase 4 Rotating Abyssal Laser
  if (s.phase >= 2 && s.cycleAnchor !== undefined && t + EPS >= s.phaseTransitionUntil) {
    const cfg = PHASE_CYCLE_CONFIG[s.phase] || PHASE_CYCLE_CONFIG[2];
    const elapsed = Math.max(0, t - s.cycleAnchor);
    const cycle = Math.floor((elapsed + EPS) / cfg.cycleLength);
    const beat = (elapsed + EPS) % cfg.cycleLength;
    const volleyTime = cycle * cfg.cycleLength + s.nextVolley;

    if (beat < cfg.opening) {
      if (elapsed + EPS >= volleyTime) {
        const aimed = Math.atan2(py - h.y, px - h.x);
        const radial = cycle % 2 === 0;
        const count = radial ? cfg.radialCount : cfg.aimedCount;
        const speed = radial ? (s.phase >= 4 ? 295 : 260) : (s.phase >= 4 ? 355 : 315);
        for (let i = 0; i < count; i++) {
          const ang = radial
            ? (i * Math.PI * 2) / count + s.nextVolley * 0.55
            : aimed + (i - Math.floor(count / 2)) * 0.2;
          s.shots.push({
            x: h.x,
            y: h.y,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed,
            r: 19,
            dmg: s.phase >= 4 ? 14 : 11,
            until: t + 6.8
          });
        }
        s.nextVolley += cfg.volleyInterval;
      }

      // Phase 4: Rotating Abyssal Laser during protected window
      if (s.phase === 4) {
        if (!s.laser || s.laser.cycle !== cycle) {
          const startAng = Math.atan2(py - h.y, px - h.x) - 0.85;
          s.laser = {
            cycle,
            angle: startAng,
            chargeDuration: 1.05,
            active: false,
            length: Math.max(s.rx, s.ry) * 1.15
          };
        }
        if (beat >= s.laser.chargeDuration) {
          s.laser.active = true;
          s.laser.angle += dt * 0.92;
          // Point-to-segment collision against player
          const lx1 = h.x;
          const ly1 = h.y;
          const lx2 = h.x + Math.cos(s.laser.angle) * s.laser.length;
          const ly2 = h.y + Math.sin(s.laser.angle) * s.laser.length;
          const segDx = lx2 - lx1;
          const segDy = ly2 - ly1;
          const lenSq = segDx * segDx + segDy * segDy;
          const proj = clamp(((px - lx1) * segDx + (py - ly1) * segDy) / lenSq, 0, 1);
          const nearX = lx1 + proj * segDx;
          const nearY = ly1 + proj * segDy;
          if (dist2d(px, py, nearX, nearY) < 38) {
            hurtPlayer(20, false);
          }
        }
      }
    } else {
      // Vulnerable window
      s.laser = null;
      if (s.vulnCycleAnnounced !== cycle) {
        s.vulnCycleAnnounced = cycle;
        s.nextVolley = 0;
        s.shots = [];
        result.vulnJustOpened = true;
      }
    }
  } else {
    s.laser = null;
  }

  // Advance projectiles
  s.shots = s.shots.filter((q) => {
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    if (dist2d(q.x, q.y, px, py) < (q.r || 13) + 18) {
      hurtPlayer(q.dmg || 12, false);
      return false;
    }
    return t < q.until;
  });

  return result;
}

export class KrekaWorldBattle {
  constructor(game) {
    this.game = game;
    this.active = false;
    this.isRematch = false;
    this.state = null;
    this.frames = null;
    this.hudEl = null;
    this.defeatModalEl = null;
    this.onVictoryCallback = null;
    this._lastBuzzAt = -10;
    this._victoryTriggered = false;
  }

  isActive() {
    return this.active && Boolean(this.state);
  }

  isSinking() {
    return this.active && Boolean(this.state?.sinking);
  }

  isIntro() {
    return this.active && Boolean(this.state?.intro);
  }

  isMovementLocked() {
    return this.isIntro() || this.isSinking();
  }

  async start(isRematch = false, onVictory = null) {
    if (this.active || isBattleMovementLocked(this.game.player, this.game.dragonManager)) return;
    if (!this.game.dragonManager?.getActiveDragon?.()) {
      this.game.showToast?.('Você precisa de um dragão para entrar em batalha!', 3200);
      return;
    }
    this.isRematch = Boolean(isRematch);
    this.onVictoryCallback = onVictory;
    this._victoryTriggered = false;

    const dm = this.game.dragonManager;
    const player = this.game.player;

    // Ensure Astra is active & mounted if owned so player can fly and use her 4 skills
    if (dm) {
      const hasAstra = dm.dragonParty?.some?.((d) => d.id === 'dragon_mythic_lua');
      if (hasAstra && dm.getActiveDragon?.()?.id !== 'dragon_mythic_lua') {
        dm.setActiveDragon?.('dragon_mythic_lua');
      }
      if (!dm.isMounted?.()) {
        dm.setMode?.('mounted');
      }
      const activeDrg = dm.getActiveDragon?.();
      if (activeDrg) {
        activeDrg.energy = activeDrg.maxEnergy || 100;
      }
      if (player) player.isMounted = dm.isMounted?.() ?? true;
    }

    const activeDragon = dm?.getActiveDragon?.();
    const dragonLevel = activeDragon?.level || 12;
    const tileSize = this.game.tileMap?.tileSize || TILE_SIZE;

    try {
      this.frames = await loadKrekaFrames();
      prewarmKrekaFrames(this.frames);
    } catch (err) {
      console.error('Erro ao carregar sprites do Kreka:', err);
      this.game.showToast?.('Não foi possível carregar os sprites de Kreka. Tente novamente.', 4000);
      return;
    }

    if (isBattleMovementLocked(player, dm)) return;
    this.state = createKrekaWorldState(dragonLevel, tileSize, { withIntro: true });
    this.active = true;
    this.game.krekaActive = true;

    // Position player smoothly inside the southern corridor of the ring facing Kreka
    if (player) {
      const pCx = player.x + 32;
      const pCy = player.y + 32;
      const ext = octagonDistance((pCx - this.state.cx) / (this.state.rx * 0.90), (pCy - this.state.cy) / (this.state.ry * 0.90));
      if (ext > 1.0) {
        player.x = this.state.cx - 32;
        player.y = this.state.cy + this.state.ry * 0.80 - 32;
      }
      player.direction = 'north';
      player.resetKeys?.();
    }

    this._mountHUD();
    this._updateHUD();
    musicManager.playBossTheme?.('kreka');
    this.game.camera?.shake?.(0.75, 11);
    soundFX.playRoar?.() || soundFX.playSuccess?.();
  }

  retreat() {
    if (!this.active) return;
    const s = this.state;
    const player = this.game.player;
    this.game._krekaAutoEntryCooldownUntil = performance.now() + 4000;
    this.stop();
    if (player && s) {
      // Gently place player just south of the ring so they don't immediately re-trigger
      player.x = s.cx - 32;
      player.y = s.cy + s.ry * 1.18;
      player.direction = 'south';
    }
    this.game.showToast?.('Você recuou para fora do Anel de Kreka.', 3000);
  }

  restart() {
    this._removeDefeatModal();
    const dm = this.game.dragonManager;
    const activeDragon = dm?.getActiveDragon?.();
    if (activeDragon) activeDragon.energy = activeDragon.maxEnergy || 100;
    const tileSize = this.game.tileMap?.tileSize || TILE_SIZE;
    this.state = createKrekaWorldState(activeDragon?.level || 12, tileSize, { withIntro: true });
    this._victoryTriggered = false;

    const player = this.game.player;
    if (player) {
      player.x = this.state.cx - 32;
      player.y = this.state.cy + this.state.ry * 0.80 - 32;
      player.direction = 'north';
      player.isDialogueActive = false;
      player.resetKeys?.();
    }
    this._mountHUD();
    this._updateHUD();
    musicManager.playBossTheme?.('kreka');
    this.game.camera?.shake?.(0.75, 11);
    soundFX.playRoar?.() || soundFX.playSuccess?.();
  }

  stop(resumeIslandMusic = true) {
    this.active = false;
    this.game.krekaActive = false;
    this.state = null;
    this._removeHUD();
    this._removeDefeatModal();
    musicManager.stopBossTheme?.(resumeIslandMusic);
    if (this.game.player) {
      this.game.player.isDialogueActive = false;
    }
  }

  getCameraTarget(viewportWidth, viewportHeight, player) {
    if (!this.active || !this.state || !player) return null;
    const s = this.state;

    // 1. Entrada épica cinematográfica: câmera foca no Kreka emergindo e abre levemente quando os 8 tentáculos surgem
    if (s.intro) {
      const showingTentacles = s.intro.timer >= s.intro.dialogueEnd;
      const introZoom = showingTentacles
        ? clamp(Math.min(viewportWidth / 1450, viewportHeight / 1020), 0.56, 0.78)
        : null;
      return {
        x: s.head.x,
        y: s.head.y + 18,
        zoom: introZoom
      };
    }

    // 2. Afundamento final (~2.6s): foca suavemente no Kreka no zoom padrão
    if (s.sinking) {
      return {
        x: s.head.x,
        y: s.head.y + 12,
        zoom: null
      };
    }

    // 2b. Transição de Fase com fala do vilão: dá zoom dramático no Kreka para alertar nova fase!
    if (s.phase >= 2 && s.time < s.phaseTransitionUntil) {
      return {
        x: s.head.x,
        y: s.head.y + 10,
        zoom: clamp(Math.min(viewportWidth / 920, viewportHeight / 680), 0.85, 1.12)
      };
    }

    // 3. Fases de Bullet Hell (Fases II, III e IV): zoom-out suave enquadrando Kreka e Astrá para visualizar rajadas, redemoinhos e laser
    if (s.phase >= 2) {
      const px = player.x + 32;
      const py = player.y + 32;
      const focusX = px * 0.56 + s.head.x * 0.44;
      const focusY = py * 0.56 + s.head.y * 0.44;
      const spanW = Math.max(920, Math.abs(px - s.head.x) * 2 + 520);
      const spanH = Math.max(720, Math.abs(py - s.head.y) * 2 + 460);
      const fitZoom = Math.min((viewportWidth * 0.90) / spanW, (viewportHeight * 0.86) / spanH);
      return {
        x: focusX,
        y: focusY,
        zoom: clamp(fitZoom, 0.50, 0.78)
      };
    }

    // 4. Fase I (Tentáculos): sem zoom-out — retorna null para câmera normal seguindo o jogador
    return null;
  }

  onDragonSkillCast({ dragon, slotIndex, skill, affectedTiles, finalDamage, camera }) {
    if (!this.active || !this.state || this.state.intro || this.state.sinking || this.state.playerDefeated) return;
    if (!affectedTiles || !affectedTiles.length) return;

    const s = this.state;
    const isHeavy = slotIndex === 1 || slotIndex === 2 || skill?.type === 'ultimate';
    let hitSomething = false;

    // 1. Check hits against alive tentacles (direction-based AoE tiles)
    for (const a of s.arms) {
      if (a.hp <= 0) continue;
      let hitArm = false;
      for (const tile of affectedTiles) {
        const dTop = dist2d(a.x, a.y, tile.x, tile.y);
        const dBase = dist2d(a.baseX, a.baseY - 40, tile.x, tile.y);
        if (dTop < 105 || dBase < 105) {
          hitArm = true;
          break;
        }
      }
      if (hitArm) {
        const res = applyWorldKrekaDamage(s, a, finalDamage, false);
        if (res.hit) {
          hitSomething = true;
          this._spawnHitImpact(a.x, a.y - 10, isHeavy ? '#f59e0b' : '#38bdf8', isHeavy);
          s.floatingTexts.push({
            x: a.x,
            y: a.y - 36,
            text: `-${res.dmg}`,
            color: dragon?.color || '#38bdf8',
            big: isHeavy,
            life: 0,
            maxLife: 1.0
          });
          if (res.tentacleDefeated) {
            this._spawnHitImpact(a.baseX, a.baseY - 40, '#fde047', true);
            soundFX.playSuccess?.();
            camera?.shake?.(0.32, 10);
            this.game.dragonManager?.spawnCartoonPoof?.(a.baseX, a.baseY - 20);
          }
          if (res.phaseChangedTo) {
            this._onPhaseChanged(res.phaseChangedTo, camera);
          }
        }
      }
    }

    // 2. Check hit against Kreka's Head (and glowing rune for critical!)
    if (s.head.hp > 0) {
      const rune = getWorldKrekaRune(s);
      let hitHead = false;
      let hitRune = false;
      for (const tile of affectedTiles) {
        if (dist2d(rune.x, rune.y, tile.x, tile.y) < 95) {
          hitRune = true;
          hitHead = true;
          break;
        }
        if (dist2d(s.head.x, s.head.y, tile.x, tile.y) < 195 || dist2d(s.head.baseX, s.head.baseY - 60, tile.x, tile.y) < 185) {
          hitHead = true;
        }
      }

      if (hitHead) {
        const res = applyWorldKrekaDamage(s, s.head, finalDamage, hitRune);
        if (res.blocked) {
          this._spawnHitImpact(s.head.x, s.head.y, '#c084fc', false);
          if (s.time - this._lastBuzzAt > 0.35) {
            this._lastBuzzAt = s.time;
            soundFX.playErrorBuzz?.();
            s.floatingTexts.push({
              x: s.head.x,
              y: s.head.y - 60,
              text: s.phase === 1 ? 'BARREIRA DOS TENTÁCULOS' : 'ESCUDO ATIVO!',
              color: '#c084fc',
              big: false,
              life: 0,
              maxLife: 0.9
            });
          }
        } else if (res.hit) {
          hitSomething = true;
          const hx = hitRune ? rune.x : s.head.x;
          const hy = hitRune ? rune.y : s.head.y;
          this._spawnHitImpact(hx, hy, res.isCritical ? '#fde047' : '#38bdf8', res.isCritical || isHeavy);
          s.floatingTexts.push({
            x: hx,
            y: hy - 40,
            text: res.isCritical ? `CRÍTICO! -${res.dmg}` : `-${res.dmg}`,
            color: res.isCritical ? '#f59e0b' : '#38bdf8',
            big: res.isCritical || isHeavy,
            life: 0,
            maxLife: 1.15
          });
          if (res.phaseChangedTo) {
            this._onPhaseChanged(res.phaseChangedTo, camera);
          }
          if (res.bossDefeated && !this._victoryTriggered) {
            this._victoryTriggered = true;
            this._hideHUDForSinking();
            musicManager.stopBossTheme?.(false);
            camera?.shake?.(0.85, 16);
            soundFX.playSuccess?.();
            // Persist victory immediately so progress is safe
            this.onVictoryCallback?.('defeated');
          }
        }
      }
    }

    if (hitSomething) {
      soundFX.playHitImpact?.(isHeavy, false);
      if (camera?.shake) {
        camera.shake(isHeavy ? 0.28 : 0.14, isHeavy ? 9 : 4);
      }
    }
  }

  _spawnHitImpact(x, y, color = '#38bdf8', heavy = false) {
    if (!this.state) return;
    const s = this.state;
    s.hitBursts.push({
      x,
      y,
      radius: heavy ? 22 : 14,
      speed: heavy ? 320 : 230,
      color,
      life: 0,
      maxLife: heavy ? 0.34 : 0.24
    });
    const count = heavy ? 16 : 10;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = (heavy ? 240 : 165) + Math.random() * 140;
      s.hitSparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: (heavy ? 6 : 4) + Math.random() * 4,
        color: i % 3 === 0 ? '#ffffff' : color,
        life: 0,
        maxLife: 0.28 + Math.random() * 0.18
      });
    }
  }

  _onPhaseChanged(newPhase, camera) {
    camera?.shake?.(0.55, 13);
    soundFX.playRoar?.() || soundFX.playSuccess?.();
  }

  update(dtSec) {
    if (!this.active || !this.state) return;
    const s = this.state;
    const player = this.game.player;
    const dm = this.game.dragonManager;
    if (!player) return;
    if (isBattleMovementLocked(player, dm)) {
      this.stop();
      return;
    }

    // Astra's Dobra Temporal (dodge) grants invulnerability & gently slows Kreka's time
    const isDodging = Boolean(dm?.isDodging);
    const activeId = dm?.getActiveDragon?.()?.id;
    const simDt = (isDodging && activeId === 'dragon_mythic_lua' && !s.sinking) ? dtSec * 0.42 : dtSec;

    // Gentle energy regen boost during intense boss combat so Astra's 4 skills feel responsive
    const drg = dm?.getActiveDragon?.();
    if (drg && !s.sinking && !s.playerDefeated) {
      drg.energy = Math.min(drg.maxEnergy || 100, (drg.energy || 0) + 12 * dtSec);
    }

    // Clamp player inside the octagon ring boundary
    if (!s.sinking) {
      const px = player.x + 32;
      const py = player.y + 32;
      const ext = octagonDistance((px - s.cx) / (s.rx * 0.93), (py - s.cy) / (s.ry * 0.93));
      if (ext > 1.0) {
        player.x = s.cx + (px - s.cx) / ext - 32;
        player.y = s.cy + (py - s.cy) / ext - 32;
      }
    }

    const stepRes = stepKrekaWorldState(s, simDt, { x: player.x + 32, y: player.y + 32 }, isDodging);

    // Apply whirlpool pull to player
    if (!s.sinking && !s.playerDefeated && !isDodging && (stepRes.pullX || stepRes.pullY)) {
      player.x += stepRes.pullX;
      player.y += stepRes.pullY;
    }

    // Snare slows player temporarily
    if (s.time < s.player.snaredUntil && !isDodging) {
      player.speed = Math.min(player.speed || 200, 65);
    }

    if (stepRes.tentacleEmerged) {
      this.game.camera?.shake?.(0.18, 5);
      soundFX.playPop?.(0.75);
    }
    if (stepRes.introJustFinished) {
      this.game.camera?.shake?.(0.35, 8);
      soundFX.playRoar?.() || soundFX.playSuccess?.();
    }
    if (stepRes.vulnJustOpened) {
      soundFX.playSuccess?.();
    }
    if (stepRes.healedAmount > 0) {
      soundFX.playPop?.(1.35);
    }
    if (stepRes.playerHit) {
      soundFX.playHitImpact?.(false, false);
      this.game.camera?.shake?.(0.26, 8);
      if (s.playerDefeated) {
        this._showDefeatModal();
      }
    }

    this._updateHUD();

    // Automatic transition once Kreka finishes sinking into the sea!
    if (stepRes.sinkingDone) {
      const cb = this.onVictoryCallback;
      this.stop(false);
      cb?.('sinking_complete');
    }
  }

  renderWorld(ctx) {
    if (!this.active || !this.state || !this.frames) return;
    const s = this.state;
    const t = s.time;

    ctx.save();

    // 1. Phase 4 crimson water aura inside the ring
    if (s.phase === 4 && !s.sinking) {
      const pulse = 0.14 + Math.sin(t * 4.5) * 0.05;
      const grad = ctx.createRadialGradient(s.cx, s.cy, 40, s.cx, s.cy, s.rx);
      grad.addColorStop(0, `rgba(220, 38, 38, ${pulse})`);
      grad.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(s.cx, s.cy, s.rx, s.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Water ripples
    for (const r of s.waterRipples) {
      const alpha = clamp(1 - r.life / r.maxLife, 0, 1) * 0.65;
      ctx.save();
      ctx.strokeStyle = r.color || '#99deff';
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.65, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Whirlpools (Phase 3 & 4)
    for (const wp of s.whirlpools) {
      ctx.save();
      ctx.translate(wp.x, wp.y);
      ctx.rotate(wp.angle);
      for (let ringIdx = 0; ringIdx < 3; ringIdx++) {
        const rad = wp.radius * (0.32 + ringIdx * 0.3);
        ctx.strokeStyle = ringIdx === 0 ? 'rgba(192, 132, 252, 0.72)' : 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 5 - ringIdx;
        ctx.setLineDash([28, 18]);
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(30, 14, 62, 0.55)';
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 4. Tentacle attack telegraphs (drawn on the sea surface)
    for (const a of s.arms) {
      if (a.hp <= 0 || !a.aim || a.fired) continue;
      const b = a.aim;
      ctx.save();
      ctx.strokeStyle = '#ff6b6b';
      ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 6]);
      if (a.type === 'varredura') {
        ctx.fillRect(s.cx - s.rx, b.y - 58, s.rx * 2, 116);
        ctx.strokeRect(s.cx - s.rx, b.y - 58, s.rx * 2, 116);
      } else {
        const rad = a.type === 'impacto' ? 135 : a.type === 'captura' ? 105 : 46;
        ctx.beginPath();
        ctx.arc(b.x, b.y, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Sort Kreka Head + Tentacles by baseY for clean 2.5D depth
    const drawList = [];
    for (let i = 0; i < s.arms.length; i++) {
      drawList.push({ kind: 'arm', item: s.arms[i], idx: i, sortY: s.arms[i].baseY });
    }
    drawList.push({ kind: 'head', item: s.head, sortY: s.head.baseY });
    drawList.sort((a, b) => a.sortY - b.sortY);

    for (const entry of drawList) {
      if (entry.kind === 'arm') {
        this._drawTentacle(ctx, entry.item, entry.idx);
      } else {
        this._drawHead(ctx);
      }
    }

    // 6. Phase 4 Rotating Abyssal Laser
    if (s.laser && !s.sinking) {
      const h = s.head;
      const lx2 = h.x + Math.cos(s.laser.angle) * s.laser.length;
      const ly2 = h.y + Math.sin(s.laser.angle) * s.laser.length;
      ctx.save();
      if (!s.laser.active) {
        // Charging warning line
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
        ctx.lineWidth = 4;
        ctx.setLineDash([14, 10]);
        ctx.beginPath();
        ctx.moveTo(h.x, h.y);
        ctx.lineTo(lx2, ly2);
        ctx.stroke();
      } else {
        // Full abyssal beam (colossal scale)
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(220, 38, 38, 0.35)';
        ctx.lineWidth = 64;
        ctx.beginPath();
        ctx.moveTo(h.x, h.y);
        ctx.lineTo(lx2, ly2);
        ctx.stroke();

        ctx.strokeStyle = '#ff3355';
        ctx.lineWidth = 32;
        ctx.beginPath();
        ctx.moveTo(h.x, h.y);
        ctx.lineTo(lx2, ly2);
        ctx.stroke();

        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(h.x, h.y);
        ctx.lineTo(lx2, ly2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 7. Lunar Healing Orbs
    for (const orb of s.healOrbs) {
      const bob = Math.sin(t * 5 + orb.x) * 6;
      ctx.save();
      ctx.translate(orb.x, orb.y + bob);
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      g.addColorStop(0.45, 'rgba(25, 200, 185, 0.85)');
      g.addColorStop(1, 'rgba(25, 200, 185, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 8. Abyssal Projectiles
    for (const q of s.shots) {
      ctx.save();
      ctx.fillStyle = '#ff3355';
      ctx.beginPath();
      ctx.arc(q.x, q.y, q.r || 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffdf86';
      ctx.beginPath();
      ctx.arc(q.x, q.y, (q.r || 13) * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 9. Snare indicator on player
    const player = this.game.player;
    if (player && t < s.player.snaredUntil) {
      ctx.save();
      ctx.strokeStyle = '#fb7185';
      ctx.fillStyle = 'rgba(250, 121, 151, 0.28)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x + 32, player.y + 32, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 10. Hit Impact Shockwaves & Radial Sparks
    for (const b of s.hitBursts) {
      const alpha = clamp(1 - b.life / b.maxLife, 0, 1);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 6 * alpha + 2;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = alpha * 0.45;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (const sp of s.hitSparks) {
      const alpha = clamp(1 - sp.life / sp.maxLife, 0, 1);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha;
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size * alpha + 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 11. Floating damage / shield / heal texts (with bouncy impact pop-in)
    for (const ft of s.floatingTexts) {
      const alpha = clamp(1 - ft.life / ft.maxLife, 0, 1);
      const pop = 1 + 0.45 * Math.exp(-ft.life * 11);
      ctx.save();
      ctx.translate(ft.x, ft.y);
      ctx.scale(pop, pop);
      ctx.globalAlpha = alpha;
      ctx.font = ft.big ? '900 26px Nunito, Outfit, sans-serif' : '900 20px Nunito, Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#3b2412';
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color || '#fdfbf7';
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }

  _drawSprite(ctx, spriteName, mode, age, x, y, scale, flip = false, owner = null, hitAge = 99) {
    const seq = this.frames?.[spriteName]?.[mode] || this.frames?.[spriteName]?.idle;
    if (!seq || !seq.length) return;
    const frameIndex = Math.floor(Math.max(0, age) * 12);
    if (mode === 'derrota' && frameIndex >= seq.length) return;

    // Pré-carrega o próximo quadro para evitar qualquer atraso de decodificação SVG
    getFrameImage(this.frames, spriteName, mode, frameIndex + 1);
    let img = getFrameImage(this.frames, spriteName, mode, frameIndex);
    if (img && img.complete && img.naturalWidth > 0) {
      if (owner) owner._lastValidImg = img;
    } else if (owner?._lastValidImg && owner._lastValidImg.complete && owner._lastValidImg.naturalWidth > 0) {
      // Fallback sem piscar: mantém o último quadro decodificado enquanto o novo termina de decodificar
      img = owner._lastValidImg;
    } else {
      return;
    }

    // Recoil físico + flash luminoso branco/dourado ao levar hit
    let jx = 0;
    let jy = 0;
    const isHitFlash = hitAge >= 0 && hitAge < 0.2;
    if (isHitFlash) {
      const decay = 1 - hitAge / 0.2;
      jx = Math.sin(hitAge * 72) * 14 * decay;
      jy = -6 * decay;
    }

    ctx.save();
    ctx.translate(x + jx, y + jy);
    ctx.scale(flip ? -scale : scale, scale);
    ctx.drawImage(img, img._vbX, img._vbY, img._vbW, img._vbH);
    if (isHitFlash) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (1 - hitAge / 0.2) * 0.72;
      ctx.drawImage(img, img._vbX, img._vbY, img._vbW, img._vbH);
    }
    ctx.restore();
  }

  _drawTentacle(ctx, a, idx) {
    const s = this.state;
    const t = s.time;
    const emerge = a.emergeProgress ?? 1;
    if (emerge <= 0.01) return;

    const spriteName = 'tentaculo-' + a.type;
    let mode = a.aim ? 'ataque' : 'idle';
    let age = a.aim ? t - a.next : t + idx * 0.47;

    if (a.hp <= 0) {
      mode = 'derrota';
      age = t - a.dead;
    } else if (t - a.hit < 0.24) {
      mode = 'dano';
      age = (t - a.hit) * 3;
    }

    // Smooth emerge from beneath the sea during intro
    const easeOut = 1 - Math.pow(1 - emerge, 3);
    const yOffset = (1 - easeOut) * (240 * a.k);
    if (emerge < 0.99) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(a.baseX - 280, a.baseY - 560, 560, 566);
      ctx.clip();
      this._drawSprite(ctx, spriteName, mode, age, a.baseX, a.baseY + yOffset, a.k, a.flip, a, 99);
      ctx.restore();
      return;
    }

    this._drawSprite(ctx, spriteName, mode, age, a.baseX, a.baseY, a.k, a.flip, a, t - a.hit);

    // Tentacle mini HP bar (warm Animal Island styling) — hidden during intro
    if (a.hp > 0 && !s.intro) {
      const bw = a.elite ? 70 : 58;
      const bh = 8;
      const bx = a.baseX - bw / 2;
      const by = a.baseY + 4;
      const pct = clamp(a.hp / a.maxHp, 0, 1);
      ctx.save();
      ctx.fillStyle = '#5c3c26';
      ctx.beginPath();
      ctx.roundRect(bx - 1.5, by - 1.5, bw + 3, bh + 3, 5);
      ctx.fill();
      ctx.fillStyle = '#fdfbf7';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 4);
      ctx.fill();
      ctx.fillStyle = a.elite ? '#ea580c' : '#19c8b9';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw * pct, bh, 4);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawHead(ctx) {
    const s = this.state;
    const t = s.time;
    const h = s.head;

    const dir = ((Math.round(s.angle / (Math.PI / 2)) % 4) + 4) % 4;
    const spriteName = ['kreka-frente', 'kreka-perfil-direito', 'kreka-costas', 'kreka-perfil-direito'][dir];
    const flip = dir === 3;
    const vulnerable = isWorldKrekaVulnerable(s);
    const inTransition = s.phase >= 2 && t < s.phaseTransitionUntil;

    let mode = 'idle';
    let age = t;
    if (s.intro) {
      mode = s.intro.timer >= s.intro.emergeDur ? 'furia' : 'idle';
      age = t;
    } else if (h.hp <= 0) {
      mode = 'derrota';
      age = t - h.dead;
    } else if (t - h.hit < 0.24) {
      mode = 'dano';
      age = (t - h.hit) * 3;
    } else if (inTransition || (s.phase >= 2 && !vulnerable)) {
      // Usa 'furia' (pose agressiva limpa, sem esfera decorativa recortada do SVG 'onda'/'disparo')
      mode = 'furia';
      age = t;
    }

    // Smooth emergence from beneath the waves during intro
    if (s.intro && s.intro.headProgress < 0.99) {
      const easeOut = 1 - Math.pow(1 - s.intro.headProgress, 3);
      const yOffset = (1 - easeOut) * 360;
      ctx.save();
      ctx.beginPath();
      ctx.rect(h.baseX - 560, h.baseY - 820, 1120, 830);
      ctx.clip();
      this._drawSprite(ctx, spriteName, mode, age, h.baseX, h.baseY + yOffset, HEAD_SCALE, flip, h, 99);
      ctx.restore();
      return;
    }

    // Quando vulnerável (recarregando energias): cabeça meio caída, respiração pesada, olhos cansados fechados e gota de anime!
    if (vulnerable && h.hp > 0 && !s.intro) {
      const breathe = Math.sin(t * 3.4);
      const droopY = 16 + breathe * 6;
      const droopAngle = (flip ? -0.055 : 0.055) + breathe * 0.015;

      ctx.save();
      ctx.translate(h.baseX, h.baseY + droopY);
      ctx.rotate(droopAngle);
      ctx.scale(1.02, 0.94);
      this._drawSprite(ctx, spriteName, mode, age, 0, 0, HEAD_SCALE, flip, h, t - h.hit);
      ctx.restore();

      // Olhos fechados cansados + gota de anime escorrendo e sumindo
      this._drawKrekaRechargingCue(ctx, h, t, dir, flip, droopY);
    } else {
      this._drawSprite(ctx, spriteName, mode, age, h.baseX, h.baseY, HEAD_SCALE, flip, h, t - h.hit);
    }

    if (h.hp <= 0 || s.intro) return;

    // Shield dome when protected (Phase 1 or protected cycles)
    if (!vulnerable) {
      const blockedFlash = t - s.blockedAt < 0.28;
      ctx.save();
      ctx.strokeStyle = blockedFlash ? '#fde68a' : (s.phase === 4 ? '#f43f5e' : '#c084fc');
      ctx.fillStyle = blockedFlash ? 'rgba(245, 158, 11, 0.22)' : 'rgba(124, 58, 237, 0.14)';
      ctx.lineWidth = blockedFlash ? 8 : 5;
      ctx.setLineDash([18, 12]);
      ctx.lineDashOffset = -(t * 56) % 30;
      ctx.beginPath();
      ctx.ellipse(h.x, h.y + 12, 215, 195, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      // Glowing critical lunar rune + circular countdown timer
      const rune = getWorldKrekaRune(s);
      const ratio = getWorldVulnerabilityRatio(s);
      const pulse = 1 + Math.sin(t * 11) * 0.12;
      ctx.save();
      ctx.fillStyle = 'rgba(254, 240, 138, 0.34)';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(rune.x, rune.y, 40 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Countdown ring
      ctx.strokeStyle = 'rgba(25, 200, 185, 0.35)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(rune.x, rune.y, 56, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#19c8b9';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(rune.x, rune.y, 56, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawKrekaRechargingCue(ctx, h, t, dir, flip, droopY) {
    // 1. Olhos cansados fechados (linhas curvas fechadas quando olhando de frente ou perfil)
    ctx.save();
    const eyeY = h.y - 16 + droopY;
    ctx.strokeStyle = '#1b1136';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    if (dir === 0) {
      // Frente: dois olhos fechados em arco cansado
      for (const side of [-1, 1]) {
        const ex = h.x + side * 44;
        ctx.beginPath();
        ctx.arc(ex, eyeY, 17, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    } else if (dir === 1 || dir === 3) {
      // Perfil: um olho fechado lateral
      const ex = h.x + (flip ? -38 : 38);
      ctx.beginPath();
      ctx.arc(ex, eyeY, 16, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }

    // 2. Gota de anime clássica escorrendo pela lateral da cabeça e sumindo suavemente
    const dropCycle = (t * 0.72) % 1; // 0 -> 1 (~1.38s por gota)
    const dropAlpha = dropCycle < 0.14
      ? dropCycle / 0.14
      : (dropCycle > 0.72 ? clamp(1 - (dropCycle - 0.72) / 0.28, 0, 1) : 1);
    const dropX = h.x + (flip ? -88 : 88);
    const dropY = h.y - 110 + droopY + dropCycle * 86;

    ctx.save();
    ctx.translate(dropX, dropY);
    ctx.globalAlpha = dropAlpha;
    // Corpo da gota azul brilhante
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.bezierCurveTo(14, -4, 17, 10, 0, 18);
    ctx.bezierCurveTo(-17, 10, -14, -4, 0, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brilho branco estilo anime
    ctx.fillStyle = '#f0f9ff';
    ctx.beginPath();
    ctx.ellipse(-4, 2, 3.5, 6.5, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Pequenos vapores/suspiros de exaustão subindo
    for (let i = 0; i < 2; i++) {
      const p = (t * 0.65 + i * 0.5) % 1;
      const sx = h.x + (i === 0 ? -64 : 64) + Math.sin(p * 6) * 8;
      const sy = h.y - 125 + droopY - p * 44;
      ctx.globalAlpha = (1 - p) * 0.55;
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(sx, sy, 6 + p * 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  renderScreenOverlay(ctx, width, height) {
    if (!this.active || !this.state) return;
    const s = this.state;

    // 1. Brief warm-red damage vignette when Astra gets hit
    if (s.time < s.player.hitFlashUntil) {
      const alpha = clamp((s.player.hitFlashUntil - s.time) / 0.35, 0, 1) * 0.34;
      const g = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.28, width / 2, height / 2, Math.max(width, height) * 0.65);
      g.addColorStop(0, 'rgba(220, 38, 38, 0)');
      g.addColorStop(1, `rgba(220, 38, 38, ${alpha})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
    }

    // 2. Discreet Animal Island UI edge-of-screen arrows when an off-screen tentacle telegraphs an attack
    // Mantém margem segura nas 4 bordas para nunca ficar atrás de outras UIs da batalha!
    if (s.sinking || s.intro || !this.game.camera?.worldToScreen) return;
    const leftSafe = Math.max(92, width * 0.13);
    const rightSafe = Math.max(leftSafe + 40, width - Math.max(92, width * 0.13));
    const topSafe = Math.max(126, height * 0.20);
    const bottomSafe = Math.max(topSafe + 40, height - Math.max(122, height * 0.21));
    const cx = (leftSafe + rightSafe) * 0.5;
    const cy = (topSafe + bottomSafe) * 0.5;
    const pulse = 1 + Math.sin(s.time * 12) * 0.1;

    for (const a of s.arms) {
      if (a.hp <= 0 || !a.aim || a.fired) continue;
      const sp = this.game.camera.worldToScreen(a.x, a.y);
      if (sp.x >= leftSafe && sp.x <= rightSafe && sp.y >= topSafe && sp.y <= bottomSafe) {
        continue; // Already clearly visible inside safe viewport
      }
      const ang = Math.atan2(sp.y - cy, sp.x - cx);
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const halfW = (rightSafe - leftSafe) * 0.5;
      const halfH = (bottomSafe - topSafe) * 0.5;
      const scaleX = Math.abs(cos) > 1e-4 ? halfW / Math.abs(cos) : Infinity;
      const scaleY = Math.abs(sin) > 1e-4 ? halfH / Math.abs(sin) : Infinity;
      const distEdge = Math.min(scaleX, scaleY);
      const ex = clamp(cx + cos * distEdge, leftSafe, rightSafe);
      const ey = clamp(cy + sin * distEdge, topSafe, bottomSafe);

      ctx.save();
      ctx.translate(ex, ey);
      ctx.scale(pulse, pulse);

      // Warm Animal Island parchment badge with chocolate wood border
      ctx.fillStyle = '#5c3c26';
      ctx.beginPath();
      ctx.arc(0, 3, 21, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fdfbf7';
      ctx.strokeStyle = '#7a583e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Directional warning chevron pointing straight toward the off-screen tentacle
      ctx.rotate(ang);
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-6, -8);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-6, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  _mountHUD() {
    this._removeHUD();
    const host = this.game.canvasWrapper || document.body;
    const isContainer = host !== document.body;
    const wrap = document.createElement('div');
    wrap.id = 'kreka-world-boss-hud';
    wrap.style.cssText = `position:${isContainer ? 'absolute' : 'fixed'};inset:0;overflow:hidden;pointer-events:none;z-index:9600;font-family:Nunito,Outfit,sans-serif;`;
    wrap.innerHTML = `
      <style>
        #kreka-world-boss-hud .kw-top {
          position:absolute;top:clamp(8px, 2%, 16px);left:50%;transform:translateX(-50%);
          width:clamp(250px, 56%, 720px);max-width:calc(100% - 24px);
          display:flex;flex-direction:column;align-items:center;gap:clamp(4px, 0.8vh, 6px);
          transition:opacity 0.55s ease, transform 0.55s ease;
        }
        #kreka-world-boss-hud .kw-top.is-hidden { opacity:0; transform:translateX(-50%) translateY(-18px); }
        #kreka-world-boss-hud .kw-boss-header {
          width:100%;display:flex;align-items:flex-end;justify-content:space-between;gap:8px;padding:0 4px;box-sizing:border-box;
        }
        #kreka-world-boss-hud .kw-boss-name {
          font-size:clamp(14px, 1.9vw, 22px);font-weight:900;letter-spacing:0.07em;text-transform:uppercase;
          color:#fdfbf7;text-shadow:0 3px 0 #5c3c26, 0 0 12px rgba(92,60,38,0.65);
          line-height:1.1;white-space:nowrap;
        }
        #kreka-world-boss-hud .kw-boss-hp-num {
          font-size:clamp(11px, 1.15vw, 14px);font-weight:900;color:#fdfbf7;
          background:#5c3c26;border:2px solid #c4b89e;border-radius:50px;padding:2px 10px;white-space:nowrap;
        }
        #kreka-world-boss-hud .kw-bar-frame {
          position:relative;width:100%;height:clamp(15px, 2.4vh, 22px);
          background:#3d2817;border:3.5px solid #7a583e;border-radius:50px;
          box-shadow:0 4px 0 0 #4a2f1b;overflow:hidden;box-sizing:border-box;
        }
        #kreka-world-boss-hud .kw-bar-ghost {
          position:absolute;inset:0 auto 0 0;background:#f59e0b;border-radius:50px;
          transition:width 0.12s linear;
        }
        #kreka-world-boss-hud .kw-bar-fill {
          position:absolute;inset:0 auto 0 0;
          background:linear-gradient(90deg, #b91c1c 0%, #dc2626 55%, #ea580c 100%);
          border-radius:50px;transition:width 0.1s ease;
        }
        #kreka-world-boss-hud .kw-bar-fill.is-shielded {
          background:linear-gradient(90deg, #6d28d9 0%, #7c3aed 60%, #a855f7 100%);
        }
        #kreka-world-boss-hud .kw-bar-fill.is-vulnerable {
          background:linear-gradient(90deg, #d97706 0%, #f59e0b 65%, #fbbf24 100%);
        }
        #kreka-world-boss-hud .kw-bar-gloss {
          position:absolute;left:8px;right:8px;top:3px;height:4px;
          background:rgba(255,255,255,0.28);border-radius:50px;pointer-events:none;
        }
        #kreka-world-boss-hud .kw-tick {
          position:absolute;top:0;bottom:0;width:3px;background:#fdfbf7;opacity:0.75;pointer-events:none;
        }
        #kreka-world-boss-hud .kw-subrow {
          width:100%;display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-top:1px;
        }
        #kreka-world-boss-hud .kw-pill {
          display:inline-flex;align-items:center;gap:5px;
          background:#fdfbf7;border:2px solid #7a583e;border-radius:50px;
          padding:3px 10px;font-size:clamp(10.5px, 1.05vw, 13px);font-weight:900;color:#794f27;
          box-shadow:0 3px 0 0 #5c3c26;
        }
        #kreka-world-boss-hud .kw-pill.is-protected { background:#f3e8ff;border-color:#7c3aed;color:#6d28d9; }
        #kreka-world-boss-hud .kw-pill.is-vulnerable { background:#fef9c3;border-color:#d97706;color:#92400e; }
        #kreka-world-boss-hud .kw-pill.is-fury { background:#ffedd5;border-color:#ea580c;color:#9a3412; }
        #kreka-world-boss-hud .kw-astra-bar {
          width:clamp(54px, 7vw, 84px);height:9px;background:#e7dfc8;border:1.5px solid #7a583e;border-radius:50px;overflow:hidden;
        }
        #kreka-world-boss-hud .kw-astra-fill {
          height:100%;background:#19c8b9;border-radius:50px;transition:width 0.14s ease;
        }
        #kreka-world-boss-hud .kw-retreat-btn {
          pointer-events:auto;position:absolute;top:clamp(8px, 2%, 16px);right:clamp(10px, 1.5%, 16px);
          display:inline-flex;align-items:center;gap:5px;
          border:none;border-radius:50px;background:#ea580c;color:#fdfbf7;
          padding:clamp(6px, 0.8vh, 8px) clamp(11px, 1.2vw, 15px);font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:clamp(11px, 1.05vw, 13px);
          cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 4px 0 0 #9a3412;
        }
        #kreka-world-boss-hud .kw-retreat-btn:active { transform:translateY(3px);box-shadow:0 1px 0 0 #9a3412; }
        #kreka-world-boss-hud .kw-phase-banner {
          position:absolute;top:clamp(92px, 15vh, 128px);left:50%;transform:translateX(-50%);
          background:#fdfbf7;border:3px solid #7a583e;border-radius:50px;
          padding:6px 18px;font-size:clamp(12px, 1.25vw, 15px);font-weight:900;letter-spacing:0.06em;color:#794f27;
          box-shadow:0 5px 0 0 #5c3c26;opacity:0;transition:opacity 0.25s ease;white-space:nowrap;
        }
        #kreka-world-boss-hud .kw-phase-banner.is-visible { opacity:1; }
        #kreka-world-boss-hud .kw-intro-dialogue {
          position:absolute;bottom:clamp(28px, 6vh, 52px);left:50%;transform:translateX(-50%) translateY(14px);
          width:clamp(260px, 58%, 620px);max-width:calc(100% - 28px);
          background:#fdfbf7;border:4px solid #7a583e;border-radius:22px;
          padding:clamp(12px, 2vh, 18px) clamp(14px, 2.2vw, 24px);box-shadow:0 8px 0 0 #5c3c26;
          text-align:center;opacity:0;pointer-events:none;
          transition:opacity 0.3s ease, transform 0.3s ease;box-sizing:border-box;
        }
        #kreka-world-boss-hud .kw-intro-dialogue.is-visible {
          opacity:1;transform:translateX(-50%) translateY(0);
        }
        #kreka-world-boss-hud .kw-intro-speaker {
          display:inline-flex;align-items:center;gap:6px;
          background:#ea580c;color:#fdfbf7;border-radius:50px;
          padding:3px 13px;font-size:clamp(10.5px, 1vw, 12px);font-weight:900;letter-spacing:0.08em;text-transform:uppercase;
          box-shadow:0 3px 0 0 #9a3412;margin-bottom:8px;
        }
        #kreka-world-boss-hud .kw-intro-quote {
          margin:0;font-size:clamp(14px, 1.65vw, 20px);font-weight:900;color:#794f27;line-height:1.35;
        }
      </style>
      <div class="kw-top" id="kw-top-wrap">
        <div class="kw-boss-header">
          <span class="kw-boss-name">Kreka, O Kraken</span>
          <span class="kw-boss-hp-num" id="kw-boss-hp-num"></span>
        </div>
        <div class="kw-bar-frame">
          <div class="kw-bar-ghost" id="kw-boss-ghost" style="width:100%"></div>
          <div class="kw-bar-fill" id="kw-boss-fill" style="width:100%"></div>
          <div class="kw-bar-gloss"></div>
          <div class="kw-tick" style="left:50%" title="Fase III"></div>
          <div class="kw-tick" style="left:25%" title="Fase IV"></div>
        </div>
        <div class="kw-subrow">
          <span class="kw-pill" id="kw-astra-pill">
            ${HEART_SVG}
            <span id="kw-astra-label">Astra 100/100</span>
            <span class="kw-astra-bar"><span class="kw-astra-fill" id="kw-astra-fill" style="width:100%"></span></span>
          </span>
          <span class="kw-pill" id="kw-status-pill">${TARGET_SVG} <span>Derrote os 8 tentáculos</span></span>
        </div>
      </div>
      <div class="kw-phase-banner" id="kw-phase-banner"></div>
      <div class="kw-intro-dialogue" id="kw-intro-dialogue">
        <div class="kw-intro-speaker">${SPARK_SVG} <span>Kreka, O Kraken</span></div>
        <p class="kw-intro-quote" id="kw-intro-quote"></p>
      </div>
      <button type="button" class="kw-retreat-btn" id="kw-retreat-btn">${EXIT_SVG} <span>Recuar</span></button>
    `;
    wrap.querySelector('#kw-retreat-btn')?.addEventListener('click', () => {
      soundFX.playPop?.(0.95);
      this.retreat();
    });
    host.appendChild(wrap);
    this.hudEl = wrap;
  }

  _hideHUDForSinking() {
    this.hudEl?.querySelector('#kw-top-wrap')?.classList.add('is-hidden');
    const retreatBtn = this.hudEl?.querySelector('#kw-retreat-btn');
    if (retreatBtn) retreatBtn.style.display = 'none';
  }

  _updateHUD() {
    if (!this.hudEl || !this.state) return;
    const s = this.state;

    const hpPct = clamp((s.head.hp / s.head.maxHp) * 100, 0, 100);
    const ghostPct = clamp((s.head.displayHp / s.head.maxHp) * 100, 0, 100);

    const fillEl = this.hudEl.querySelector('#kw-boss-fill');
    const ghostEl = this.hudEl.querySelector('#kw-boss-ghost');
    const numEl = this.hudEl.querySelector('#kw-boss-hp-num');
    const astraLabelEl = this.hudEl.querySelector('#kw-astra-label');
    const astraFillEl = this.hudEl.querySelector('#kw-astra-fill');
    const statusEl = this.hudEl.querySelector('#kw-status-pill');
    const bannerEl = this.hudEl.querySelector('#kw-phase-banner');
    const topWrapEl = this.hudEl.querySelector('#kw-top-wrap');
    const retreatBtnEl = this.hudEl.querySelector('#kw-retreat-btn');
    const introDlgEl = this.hudEl.querySelector('#kw-intro-dialogue');
    const introQuoteEl = this.hudEl.querySelector('#kw-intro-quote');

    if (topWrapEl && !s.sinking) {
      topWrapEl.classList.toggle('is-hidden', Boolean(s.intro));
    }
    if (retreatBtnEl && !s.sinking) {
      retreatBtnEl.style.display = s.intro ? 'none' : '';
    }
    if (introDlgEl) {
      const showIntroDlg = Boolean(s.intro && s.intro.timer >= s.intro.emergeDur - 0.15 && s.intro.timer < s.intro.dialogueEnd);
      const showPhaseDlg = Boolean(!s.intro && !s.sinking && s.phaseDialogueText && s.time < s.phaseDialogueUntil);
      introDlgEl.classList.toggle('is-visible', showIntroDlg || showPhaseDlg);
      if (introQuoteEl) {
        if (showIntroDlg && s.intro) {
          introQuoteEl.textContent = `"${s.intro.dialogueText}"`;
        } else if (showPhaseDlg) {
          introQuoteEl.textContent = `"${s.phaseDialogueText}"`;
        }
      }
    }

    if (fillEl) {
      fillEl.style.width = `${hpPct.toFixed(1)}%`;
      fillEl.classList.toggle('is-vulnerable', isWorldKrekaVulnerable(s));
      fillEl.classList.toggle('is-shielded', s.phase >= 2 && !isWorldKrekaVulnerable(s));
    }
    if (ghostEl) ghostEl.style.width = `${ghostPct.toFixed(1)}%`;
    if (numEl) numEl.textContent = `${s.head.hp} / ${s.head.maxHp}`;

    if (astraLabelEl) astraLabelEl.textContent = `Astra ${s.player.hp}/${s.player.maxHp}`;
    if (astraFillEl) {
      const pPct = clamp((s.player.hp / s.player.maxHp) * 100, 0, 100);
      astraFillEl.style.width = `${pPct.toFixed(1)}%`;
      astraFillEl.style.background = pPct <= 30 ? '#ea580c' : '#19c8b9';
    }

    if (statusEl) {
      const aliveArms = s.arms.filter((a) => a.hp > 0).length;
      if (s.phase === 1) {
        statusEl.className = 'kw-pill';
        statusEl.innerHTML = `${TARGET_SVG} <span>Fase I · Tentáculos restantes: ${aliveArms}/8</span>`;
      } else if (s.time < s.phaseTransitionUntil) {
        statusEl.className = 'kw-pill is-fury';
        statusEl.innerHTML = `${SPARK_SVG} <span>Fase ${s.phase === 2 ? 'II' : s.phase === 3 ? 'III' : 'IV'} · Prepare-se!</span>`;
      } else if (isWorldKrekaVulnerable(s)) {
        statusEl.className = 'kw-pill is-vulnerable';
        statusEl.innerHTML = `${SPARK_SVG} <span>Kreka recarregando! Ataque a runa (Crítico)</span>`;
      } else {
        statusEl.className = 'kw-pill is-protected';
        const extra = aliveArms > 0 ? ` · ${aliveArms} Tentáculos` : (s.phase === 4 ? ' · Laser Abissal!' : '');
        statusEl.innerHTML = `${SHIELD_SVG} <span>Escudo ativo · Desvie${extra}</span>`;
      }
    }

    if (bannerEl) {
      bannerEl.textContent = s.phaseBannerText || '';
      bannerEl.classList.toggle('is-visible', s.phaseBannerTimer > 0 && !s.sinking);
    }
  }

  _removeHUD() {
    if (this.hudEl) {
      this.hudEl.remove();
      this.hudEl = null;
    }
  }

  _showDefeatModal() {
    this._removeDefeatModal();
    if (this.game.player) {
      this.game.player.isDialogueActive = true;
      this.game.player.resetKeys?.();
    }
    const overlay = document.createElement('div');
    overlay.id = 'kreka-world-defeat-modal';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:10060;background:rgba(30,20,12,0.5);display:flex;align-items:center;justify-content:center;padding:18px;';
    overlay.innerHTML = `
      <div style="width:100%;max-width:420px;background:#fdfbf7;border:4px solid #7a583e;border-radius:24px;padding:24px;box-shadow:0 10px 0 0 rgba(92,60,38,0.36);font-family:Nunito,Outfit,sans-serif;color:#794f27;text-align:center;">
        <div style="width:60px;height:60px;margin:0 auto 12px;border-radius:50%;background:#ffedd5;border:3px solid #ea580c;display:flex;align-items:center;justify-content:center;color:#ea580c;">
          ${SHIELD_SVG.replace('width="15" height="15"', 'width="30" height="30"')}
        </div>
        <h2 style="margin:0 0 8px;font-size:22px;font-weight:900;color:#794f27;">Astra Precisa de Fôlego</h2>
        <p style="margin:0 0 20px;font-size:14.5px;font-weight:700;color:#725d42;line-height:1.45;">Kreka dominou as ondas desta vez. Use Dobra Temporal [4] para desviar dos golpes e colete os orbes lunares dos tentáculos derrotados!</p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
          <button type="button" id="kw-retry-btn" style="border:none;border-radius:50px;background:#19c8b9;color:#fdfbf7;padding:11px 22px;font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:15px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 4px 0 0 #0f8e83;">Tentar Novamente</button>
          <button type="button" id="kw-defeat-retreat-btn" style="border:2px solid #c4b89e;border-radius:50px;background:#f7f3df;color:#794f27;padding:10px 20px;font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:14px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 4px 0 0 #c4b89e;">Recuar</button>
        </div>
      </div>`;
    overlay.querySelector('#kw-retry-btn')?.addEventListener('click', () => {
      soundFX.playPop?.(1.15);
      this.restart();
    });
    overlay.querySelector('#kw-defeat-retreat-btn')?.addEventListener('click', () => {
      soundFX.playPop?.(0.95);
      this.retreat();
    });
    document.body.appendChild(overlay);
    this.defeatModalEl = overlay;
  }

  _removeDefeatModal() {
    if (this.defeatModalEl) {
      this.defeatModalEl.remove();
      this.defeatModalEl = null;
    }
  }
}
