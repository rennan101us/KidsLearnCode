/**
 * ChestOpeningFX - Animação de abertura de baús em world-space no Canvas 2D
 * Fases:
 * 1. 'shake'  (0.00s - 0.50s): Baú balança e comprime/estica (antecipação elástica) com faíscas de tensão.
 * 2. 'burst'  (0.50s - 1.05s): Tampa abre/salta, brilho intenso dourado/menta emana de dentro do baú,
 *                              raios de luz giratórios + explosão de confetes Animal Island.
 *                              Dispara `onReveal()` no início da explosão para soltar as bolhas de recompensa
 *                              e liberar o movimento do jogador.
 * 3. 'glow'   (1.05s - 1.75s): Baú aberto pulsa suavemente com brilho interno enquanto as bolhas sobem.
 * 4. 'puff'   (1.75s - 2.35s): Baú encolhe e desaparece suavemente em nuvens de fumaça cremosa e estrelinhas.
 */

import { soundFX } from './SoundFX.js';

const CONFETTI_COLORS = [
  '#19c8b9', // Menta Animal Island
  '#f59e0b', // Dourado tesouro
  '#ea580c', // Laranja quente
  '#3dd4c6', // Teal claro
  '#fde047', // Amarelo brilho
  '#fb7185', // Coral festivo
  '#fdfbf7'  // Pergaminho creme
];

export class ChestOpeningFX {
  constructor() {
    this.activeChests = [];
  }

  /**
   * Inicia uma animação de abertura de baú em world-space.
   * @param {object} config
   * @param {string} config.chestKey
   * @param {string} config.tileId
   * @param {number} config.worldX - Canto superior esquerdo do tile em pixels do mundo
   * @param {number} config.worldY
   * @param {number} [config.tileSize=64]
   * @param {Function} [config.onReveal] - Chamado no momento exato da explosão de brilho/confetes
   * @param {Function} [config.onComplete] - Chamado quando o baú termina de desaparecer
   */
  spawn(config = {}) {
    const tileSize = config.tileSize || 64;
    const cx = (config.worldX || 0) + tileSize * 0.5;
    const cy = (config.worldY || 0) + tileSize * 0.5;

    const entry = {
      chestKey: config.chestKey || `${cx},${cy}`,
      tileId: config.tileId || 'struct_treasure_chest_rare',
      worldX: config.worldX || 0,
      worldY: config.worldY || 0,
      cx,
      cy,
      tileSize,
      elapsed: 0,
      phase: 'shake',
      revealFired: false,
      puffSoundFired: false,
      lastRattleTick: -1,
      onReveal: typeof config.onReveal === 'function' ? config.onReveal : null,
      onComplete: typeof config.onComplete === 'function' ? config.onComplete : null,
      confetti: [],
      sparkles: [],
      puffClouds: []
    };

    this.activeChests.push(entry);
    soundFX.playPop?.(0.85);
    return entry;
  }

  /**
   * Retorna true enquanto algum baú estiver na fase inicial (shake + início do burst),
   * pausando brevemente o movimento do jogador para dar foco à abertura.
   */
  hasMovementLock() {
    return this.activeChests.some((c) => c.elapsed < 0.88);
  }

  clear() {
    this.activeChests = [];
  }

  _spawnBurstParticles(entry) {
    // 38 confetes coloridos explodindo para cima e para os lados
    for (let i = 0; i < 38; i++) {
      const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.15;
      const speed = 110 + Math.random() * 195;
      entry.confetti.push({
        x: entry.cx + (Math.random() - 0.5) * 16,
        y: entry.cy - 6,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        gravity: 310 + Math.random() * 90,
        drag: 0.985,
        w: 5 + Math.random() * 5,
        h: 3 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 14,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        life: 0,
        maxLife: 1.05 + Math.random() * 0.65
      });
    }

    // 18 estrelas/faíscas douradas saindo do interior do baú
    for (let i = 0; i < 18; i++) {
      const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.4;
      const speed = 45 + Math.random() * 110;
      entry.sparkles.push({
        x: entry.cx + (Math.random() - 0.5) * 20,
        y: entry.cy - 4,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        size: 3 + Math.random() * 4.5,
        color: i % 3 === 0 ? '#19c8b9' : '#fef08a',
        life: 0,
        maxLife: 0.75 + Math.random() * 0.55
      });
    }
  }

  _spawnPuffParticles(entry) {
    // Nuvens cremosas de fumaça estilo Animal Crossing
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.35;
      const dist = 4 + Math.random() * 10;
      const speed = 26 + Math.random() * 42;
      entry.puffClouds.push({
        x: entry.cx + Math.cos(angle) * dist,
        y: entry.cy + 4 + Math.sin(angle) * dist * 0.6,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 22,
        r: 9 + Math.random() * 10,
        life: 0,
        maxLife: 0.48 + Math.random() * 0.22
      });
    }

    // Estrelinhas finais de despedida
    for (let i = 0; i < 10; i++) {
      const angle = (Math.PI * 2 * i) / 10;
      const speed = 40 + Math.random() * 55;
      entry.sparkles.push({
        x: entry.cx,
        y: entry.cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 18,
        size: 3 + Math.random() * 3.5,
        color: i % 2 === 0 ? '#fde047' : '#3dd4c6',
        life: 0,
        maxLife: 0.5 + Math.random() * 0.25
      });
    }
  }

  update(dt) {
    if (this.activeChests.length === 0) return;
    const safeDt = Math.min(0.05, Math.max(0, dt || 0));

    for (let i = this.activeChests.length - 1; i >= 0; i--) {
      const c = this.activeChests[i];
      c.elapsed += safeDt;

      // Fase 1: Shake (0 -> 0.50s)
      if (c.elapsed < 0.50) {
        c.phase = 'shake';
        const tick = Math.floor(c.elapsed / 0.14);
        if (tick > c.lastRattleTick) {
          c.lastRattleTick = tick;
          soundFX.playBlop?.(0.85 + tick * 0.12);
        }
        // Pequenas faíscas de antecipação escapando pelas frestas
        if (Math.random() < 0.35) {
          c.sparkles.push({
            x: c.cx + (Math.random() - 0.5) * 28,
            y: c.cy - 2 + (Math.random() - 0.5) * 10,
            vx: (Math.random() - 0.5) * 35,
            vy: -30 - Math.random() * 35,
            size: 2.2 + Math.random() * 2.5,
            color: '#fef08a',
            life: 0,
            maxLife: 0.38
          });
        }
      } else if (c.elapsed < 1.05) {
        c.phase = 'burst';
        if (!c.revealFired) {
          c.revealFired = true;
          this._spawnBurstParticles(c);
          soundFX.playPop?.(1.45);
          soundFX.playSuccess?.();
          try {
            c.onReveal?.();
          } catch (err) {
            console.error('Erro no callback onReveal do baú:', err);
          }
        }
      } else if (c.elapsed < 1.75) {
        c.phase = 'glow';
        // Brilhos suaves subindo do baú aberto
        if (Math.random() < 0.25) {
          c.sparkles.push({
            x: c.cx + (Math.random() - 0.5) * 24,
            y: c.cy - 6,
            vx: (Math.random() - 0.5) * 18,
            vy: -38 - Math.random() * 28,
            size: 2.5 + Math.random() * 3,
            color: Math.random() < 0.4 ? '#3dd4c6' : '#fde047',
            life: 0,
            maxLife: 0.55
          });
        }
      } else if (c.elapsed < 2.38) {
        c.phase = 'puff';
        if (!c.puffSoundFired) {
          c.puffSoundFired = true;
          this._spawnPuffParticles(c);
          soundFX.playBlop?.(1.3);
        }
      } else {
        c.phase = 'done';
      }

      // Atualiza confetes
      for (let j = c.confetti.length - 1; j >= 0; j--) {
        const p = c.confetti[j];
        p.life += safeDt;
        if (p.life >= p.maxLife) {
          c.confetti.splice(j, 1);
          continue;
        }
        p.vx *= p.drag;
        p.vy += p.gravity * safeDt;
        p.x += p.vx * safeDt;
        p.y += p.vy * safeDt;
        p.rot += p.vRot * safeDt;
      }

      // Atualiza faíscas
      for (let j = c.sparkles.length - 1; j >= 0; j--) {
        const s = c.sparkles[j];
        s.life += safeDt;
        if (s.life >= s.maxLife) {
          c.sparkles.splice(j, 1);
          continue;
        }
        s.x += s.vx * safeDt;
        s.y += s.vy * safeDt;
        s.vy *= 0.96;
      }

      // Atualiza nuvens de puff
      for (let j = c.puffClouds.length - 1; j >= 0; j--) {
        const cl = c.puffClouds[j];
        cl.life += safeDt;
        if (cl.life >= cl.maxLife) {
          c.puffClouds.splice(j, 1);
          continue;
        }
        cl.x += cl.vx * safeDt;
        cl.y += cl.vy * safeDt;
        cl.vx *= 0.92;
        cl.vy *= 0.92;
      }

      if (c.phase === 'done' && c.confetti.length === 0 && c.sparkles.length === 0 && c.puffClouds.length === 0) {
        this.activeChests.splice(i, 1);
        try {
          c.onComplete?.();
        } catch (err) {
          console.error('Erro no callback onComplete do baú:', err);
        }
      }
    }
  }

  _drawStar(ctx, x, y, r, color, alpha) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.fillStyle = color;
    ctx.translate(x, y);
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      const b = a + Math.PI / 4;
      ctx.lineTo(Math.cos(b) * r * 0.36, Math.sin(b) * r * 0.36);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  render(ctx, assetLoader) {
    if (this.activeChests.length === 0) return;

    for (const c of this.activeChests) {
      const img = assetLoader?.getImage?.(c.tileId);
      const t = c.elapsed;

      // 1. Raios de luz e brilho intenso por trás/dentro do baú durante burst e glow
      if (t >= 0.48 && t < 1.95) {
        const burstProgress = Math.min(1, (t - 0.48) / 0.25);
        const fadeOut = t > 1.55 ? Math.max(0, 1 - (t - 1.55) / 0.40) : 1;
        const intensity = burstProgress * fadeOut;

        ctx.save();
        ctx.translate(c.cx, c.cy - 4);

        // Halo radial dourado-menta
        const haloRadius = (46 + Math.sin(t * 9) * 6) * (0.7 + burstProgress * 0.45);
        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, haloRadius);
        grad.addColorStop(0, `rgba(255, 251, 214, ${0.95 * intensity})`);
        grad.addColorStop(0.42, `rgba(250, 204, 21, ${0.58 * intensity})`);
        grad.addColorStop(0.75, `rgba(25, 200, 185, ${0.26 * intensity})`);
        grad.addColorStop(1, 'rgba(25, 200, 185, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
        ctx.fill();

        // Raios rotativos de luz saindo do baú
        const rayCount = 8;
        ctx.rotate(t * 1.15);
        for (let r = 0; r < rayCount; r++) {
          ctx.rotate((Math.PI * 2) / rayCount);
          const rayLen = (38 + (r % 2) * 16) * (0.65 + burstProgress * 0.45);
          const rayGrad = ctx.createLinearGradient(0, 0, rayLen, 0);
          rayGrad.addColorStop(0, `rgba(255, 250, 205, ${0.72 * intensity})`);
          rayGrad.addColorStop(1, 'rgba(255, 250, 205, 0)');
          ctx.fillStyle = rayGrad;
          ctx.beginPath();
          ctx.moveTo(0, -3.5);
          ctx.lineTo(rayLen, -9);
          ctx.lineTo(rayLen, 9);
          ctx.lineTo(0, 3.5);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 2. Sprite do baú com animação de balanço, salto de abertura e encolhimento no puff
      if (t < 2.05) {
        let scaleX = 1;
        let scaleY = 1;
        let rot = 0;
        let offsetY = 0;
        let alpha = 1;

        if (t < 0.50) {
          // Balanço crescente com squash & stretch
          const p = t / 0.50;
          const wobble = Math.sin(p * Math.PI * 7.5);
          rot = wobble * (0.08 + p * 0.14);
          scaleX = 1 + Math.sin(p * Math.PI * 6) * 0.09 + p * 0.08;
          scaleY = 1 - Math.sin(p * Math.PI * 6) * 0.08 - p * 0.07;
          offsetY = Math.abs(wobble) * -2.5;
        } else if (t < 0.85) {
          // Explosão de abertura: salto elástico para cima
          const p = (t - 0.50) / 0.35;
          const jump = Math.sin(p * Math.PI);
          offsetY = -jump * 15;
          scaleX = 1 + (1 - p) * 0.24;
          scaleY = 1 + jump * 0.22;
          rot = Math.sin(p * Math.PI * 2) * 0.06;
        } else if (t < 1.75) {
          // Pulso suave aberto brilhando
          const pulse = Math.sin((t - 0.85) * 6);
          scaleX = 1.04 + pulse * 0.03;
          scaleY = 0.98 - pulse * 0.025;
        } else {
          // Encolhimento suave no puff
          const p = Math.min(1, (t - 1.75) / 0.30);
          scaleX = Math.max(0.01, 1.06 * (1 - p));
          scaleY = Math.max(0.01, 1.06 * (1 - p));
          alpha = Math.max(0, 1 - p);
          offsetY = -p * 8;
        }

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(c.cx, c.cy + c.tileSize * 0.38 + offsetY);
        ctx.rotate(rot);
        ctx.scale(scaleX, scaleY);

        if (img && img.complete && img.naturalWidth > 0) {
          ctx.drawImage(
            img,
            -c.tileSize * 0.5,
            -c.tileSize * 0.88,
            c.tileSize,
            c.tileSize
          );
        } else {
          // Fallback vetorial simples caso a imagem não esteja pronta
          ctx.fillStyle = '#7a583e';
          ctx.fillRect(-22, -36, 44, 30);
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(-22, -24, 44, 5);
        }

        // Brilho quente emanando da fresta interna do baú durante abertura
        if (t >= 0.48 && t < 1.78) {
          const glowFade = t > 1.50 ? Math.max(0, 1 - (t - 1.50) / 0.28) : 1;
          const coreGrad = ctx.createRadialGradient(0, -24, 2, 0, -24, 24);
          coreGrad.addColorStop(0, `rgba(255, 255, 235, ${0.95 * glowFade})`);
          coreGrad.addColorStop(0.55, `rgba(253, 224, 71, ${0.65 * glowFade})`);
          coreGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = coreGrad;
          ctx.beginPath();
          ctx.ellipse(0, -24, 24, 14, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // 3. Nuvens cremosas de puff
      for (const cl of c.puffClouds) {
        const p = cl.life / cl.maxLife;
        const alpha = (1 - p) * 0.88;
        const radius = cl.r * (0.65 + p * 0.65);
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = '#fdfbf7';
        ctx.beginPath();
        ctx.arc(cl.x, cl.y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4. Confetes coloridos girando
      for (const p of c.confetti) {
        const lifeRatio = p.life / p.maxLife;
        const alpha = lifeRatio > 0.72 ? Math.max(0, 1 - (lifeRatio - 0.72) / 0.28) : 1;
        const flipScale = Math.cos(p.rot * 1.8);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.max(0.25, Math.abs(flipScale)));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
        ctx.restore();
      }

      // 5. Faíscas/estrelas brilhantes
      for (const s of c.sparkles) {
        const lifeRatio = s.life / s.maxLife;
        const alpha = lifeRatio < 0.2 ? lifeRatio / 0.2 : Math.max(0, 1 - (lifeRatio - 0.2) / 0.8);
        this._drawStar(ctx, s.x, s.y, s.size * (0.7 + Math.sin(lifeRatio * Math.PI) * 0.5), s.color, alpha);
      }
    }
  }
}

export default ChestOpeningFX;
