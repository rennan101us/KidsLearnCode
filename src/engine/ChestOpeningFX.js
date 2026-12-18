/**
 * ChestOpeningFX - Animação de abertura de baús em world-space no Canvas 2D
 * Fases:
 * 1. 'shake'  (0.00s - 0.50s): Baú balança e comprime/estica (antecipação elástica) com faíscas de tensão.
 * 2. 'burst'  (0.50s - 1.05s): Tampa abre/salta, brilho intenso dourado/menta emana de dentro do baú,
 *                              raios de luz giratórios + explosão de confetes Animal Island.
 *                              Dispara `onReveal()` no início da explosão para soltar as bolhas de recompensa
 *                              e liberar o movimento do jogador.
 * 3. 'open'   (aguarda):       Baú permanece ABERTO no cenário com brilho suave enquanto TODAS as bolhas
 *                              voam para a mochila e o contador de moedas.
 * 4. 'puff'   (via triggerPoof): Quando todas as bolhas terminam, dispara o som "poof" + Sakuga VFX de
 *                              fumaça cartoon (wind_impact_02 tingido creme) + nuvens cartoon, e o baú some.
 */

import { soundFX } from './SoundFX.js';
import { load } from './vfx/sakuga-player.js';
import { SakugaFx, loadShared } from './vfx/sakuga-fx.js';

const SAKUGA_ROOT = 'assets/vfx/sakuga';
const POOF_FLIPBOOK_PATH = 'wind/wind_impact_02/wind_impact_02.flipbook.json';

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
    this.sakugaShared = null;
    this.sakugaSharedPromise = null;
    this.poofSource = null;
    this.poofSourcePromise = null;
    this.activeSakugaEffects = [];
    this.ppm = 36;
    this._defaultChestImg = new Image();
    this._defaultChestImg.src = 'assets/ilha-lua/cenario/struct_treasure_chest_rare.svg';
  }

  _preloadPoofVFX() {
    if (!this.sakugaSharedPromise) {
      this.sakugaSharedPromise = loadShared(`${SAKUGA_ROOT}/_shared`)
        .then((s) => { this.sakugaShared = s; return s; })
        .catch(() => null);
    }
    if (!this.poofSourcePromise) {
      this.poofSourcePromise = load(`${SAKUGA_ROOT}/${POOF_FLIPBOOK_PATH}`)
        .then((src) => { this.poofSource = src; return src; })
        .catch(() => null);
    }
  }

  _spawnSakugaPoof(x, y) {
    this._preloadPoofVFX();
    const spawnWith = (source, shared) => {
      if (!source) return;
      try {
        const fx = new SakugaFx(source, shared, {
          size: 1.15,
          speed: 1.1,
          color: '#fdfbf7',
          sound: false,
          lightweight: true
        });
        fx.play();
        this.activeSakugaEffects.push({ fx, x, y });
      } catch (err) {
        console.warn('ChestOpeningFX: Sakuga poof fallback:', err);
      }
    };

    if (this.poofSource) {
      spawnWith(this.poofSource, this.sakugaShared);
    } else {
      Promise.all([this.poofSourcePromise, this.sakugaSharedPromise])
        .then(([src, shared]) => {
          spawnWith(src, shared);
        })
        .catch(() => {});
    }
  }

  /**
   * Inicia uma animação de abertura de baú em world-space.
   */
  spawn(config = {}) {
    this._preloadPoofVFX();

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
      puffElapsed: 0,
      phase: config.tease ? 'tease' : 'shake',
      revealFired: false,
      poofRequested: false,
      puffSoundFired: false,
      lastRattleTick: -1,
      onReveal: typeof config.onReveal === 'function' ? config.onReveal : null,
      onComplete: typeof config.onComplete === 'function' ? config.onComplete : null,
      confetti: [],
      sparkles: [],
      puffClouds: []
    };

    this.activeChests.push(entry);
    soundFX.playPop?.(config.tease ? 0.95 : 0.85);
    return entry;
  }

  /**
   * Chamado quando TODAS as bolhas de recompensa deste baú terminam de voar.
   * Dispara a nuvem de fumaça cartoon + Sakuga VFX + som "poof".
   */
  triggerPoof(chestKey) {
    const entry = this.activeChests.find((c) => c.chestKey === chestKey);
    if (!entry || entry.poofRequested) return;
    entry.poofRequested = true;
    if (entry.phase === 'open' || entry.phase === 'burst') {
      this._enterPuffPhase(entry);
    }
  }

  _enterPuffPhase(entry) {
    if (entry.phase === 'puff' || entry.phase === 'done') return;
    entry.phase = 'puff';
    entry.puffElapsed = 0;
    if (!entry.puffSoundFired) {
      entry.puffSoundFired = true;
      this._spawnPuffParticles(entry);
      this._spawnSakugaPoof(entry.cx, entry.cy + 4);
      soundFX.playPoof?.();
    }
  }

  /**
   * Retorna true enquanto algum baú estiver na fase inicial (shake + início do burst),
   * pausando brevemente o movimento do jogador para dar foco à abertura.
   */
  hasMovementLock() {
    return this.activeChests.some((c) => c.phase === 'shake' && c.elapsed < 0.88);
  }

  clear() {
    this.activeChests = [];
    this.activeSakugaEffects = [];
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
    // Nuvens cartoon de fumaça (estilo Animal Crossing / manga poof)
    for (let i = 0; i < 14; i++) {
      const angle = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.35;
      const dist = 3 + Math.random() * 10;
      const speed = 32 + Math.random() * 52;
      entry.puffClouds.push({
        x: entry.cx + Math.cos(angle) * dist,
        y: entry.cy + 2 + Math.sin(angle) * dist * 0.65,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 24,
        r: 11 + Math.random() * 12,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.25
      });
    }

    // Estrelinhas finais de despedida
    for (let i = 0; i < 10; i++) {
      const angle = (Math.PI * 2 * i) / 10;
      const speed = 45 + Math.random() * 60;
      entry.sparkles.push({
        x: entry.cx,
        y: entry.cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 18,
        size: 3.2 + Math.random() * 3.5,
        color: i % 2 === 0 ? '#fde047' : '#3dd4c6',
        life: 0,
        maxLife: 0.52 + Math.random() * 0.25
      });
    }
  }

  update(dt, _activeBounds = null) {
    const safeDt = Math.min(0.05, Math.max(0, dt || 0));

    // Atualiza efeitos Sakuga VFX ativos (blindado contra qualquer exceção ou travamento)
    for (let i = this.activeSakugaEffects.length - 1; i >= 0; i--) {
      const item = this.activeSakugaEffects[i];
      item.elapsed = (item.elapsed || 0) + safeDt;
      try {
        item.fx.step(safeDt);
      } catch (err) {
        console.warn('ChestOpeningFX: erro no Sakuga poof (removido com segurança):', err);
        this.activeSakugaEffects.splice(i, 1);
        continue;
      }
      if (item.fx.done || item.elapsed > 3.0) {
        this.activeSakugaEffects.splice(i, 1);
      }
    }

    if (this.activeChests.length === 0) return;

    for (let i = this.activeChests.length - 1; i >= 0; i--) {
      const c = this.activeChests[i];
      c.elapsed += safeDt;

      // Tentativa recusada (ex.: sem mochila): pulinho + tremidinha e termina sem abrir
      if (c.phase === 'tease') {
        const tick = Math.floor(c.elapsed / 0.12);
        if (tick > c.lastRattleTick) {
          c.lastRattleTick = tick;
          soundFX.playBlop?.(0.8 + tick * 0.08);
        }
        if (c.elapsed >= 0.46) {
          this.activeChests.splice(i, 1);
          try {
            c.onComplete?.();
          } catch (err) {
            console.error('Erro no callback onComplete do baú (tease):', err);
          }
        }
        continue;
      }

      // Failsafe absoluto: nenhum baú pode ficar preso em aberto/travado para sempre
      if (c.elapsed > 12.0 && c.phase !== 'puff' && c.phase !== 'done') {
        this._enterPuffPhase(c);
      }

      // Fase 1: Shake (0 -> 0.50s)
      if (c.elapsed < 0.50) {
        c.phase = 'shake';
        const tick = Math.floor(c.elapsed / 0.14);
        if (tick > c.lastRattleTick) {
          c.lastRattleTick = tick;
          soundFX.playBlop?.(0.85 + tick * 0.12);
        }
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
      } else if (c.phase === 'shake' || (c.phase === 'burst' && c.elapsed < 1.05)) {
        // Fase 2: Burst (0.50s -> 1.05s)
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
      } else if (c.phase === 'burst' || c.phase === 'open') {
        // Fase 3: Open (permanece aberto aguardando triggerPoof quando todas as bolhas terminarem)
        c.phase = 'open';
        if (c.poofRequested) {
          this._enterPuffPhase(c);
        } else if (Math.random() < 0.22) {
          c.sparkles.push({
            x: c.cx + (Math.random() - 0.5) * 22,
            y: c.cy - 8,
            vx: (Math.random() - 0.5) * 16,
            vy: -34 - Math.random() * 24,
            size: 2.4 + Math.random() * 2.8,
            color: Math.random() < 0.4 ? '#3dd4c6' : '#fde047',
            life: 0,
            maxLife: 0.55
          });
        }
      } else if (c.phase === 'puff') {
        // Fase 4: Puff (desaparece com fumaça cartoon)
        c.puffElapsed += safeDt;
        if (c.puffElapsed >= 0.75) {
          c.phase = 'done';
        }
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
        cl.vx *= 0.91;
        cl.vy *= 0.91;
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

  _resolveChestImage(assetLoader, tileId) {
    if (assetLoader) {
      const targetId = 'struct_treasure_chest_rare';
      const tileMeta = assetLoader.getTileMeta?.(targetId) || assetLoader.getTileMeta?.(tileId);
      if (tileMeta) {
        const fromSrc = tileMeta.src ? assetLoader.getImage?.(tileMeta.src) : null;
        if (fromSrc && fromSrc.complete && fromSrc.naturalWidth > 0) return fromSrc;
        const fromFrame = tileMeta.frames?.[0] ? assetLoader.getImage?.(tileMeta.frames[0]) : null;
        if (fromFrame && fromFrame.complete && fromFrame.naturalWidth > 0) return fromFrame;
      }
      const direct = assetLoader.getImage?.(targetId) || assetLoader.getImage?.(tileId);
      if (direct && direct.complete && direct.naturalWidth > 0) return direct;
    }
    if (this._defaultChestImg && this._defaultChestImg.complete && this._defaultChestImg.naturalWidth > 0) {
      return this._defaultChestImg;
    }
    return null;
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

  _drawChestSprite(ctx, img, tileSize, isOpen, lidOpenAmount) {
    const drawW = tileSize;
    const drawH = tileSize;
    const x0 = -drawW * 0.5;
    const y0 = -drawH * 0.88;

    if (!img) {
      // Fallback vetorial apenas se o asset ainda não estiver carregado
      ctx.fillStyle = '#7a583e';
      ctx.fillRect(-22, -34, 44, 28);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-22, -22, 44, 5);
      return;
    }

    if (!isOpen || lidOpenAmount <= 0.01) {
      ctx.drawImage(img, x0, y0, drawW, drawH);
      return;
    }

    // Desenha o baú ABERTO usando exatamente a mesma imagem do baú fechado:
    // 1. Tampa (parte superior com fivela) articulada abrindo para trás
    const splitRatio = 0.50;
    const srcSplitY = img.naturalHeight * splitRatio;
    const dstSplitY = drawH * splitRatio;
    const hingeY = y0 + dstSplitY;

    ctx.save();
    ctx.translate(0, hingeY - lidOpenAmount * dstSplitY * 0.42);
    ctx.scale(1, Math.max(0.22, 1 - lidOpenAmount * 0.68));
    ctx.drawImage(
      img,
      0, 0, img.naturalWidth, srcSplitY,
      x0, -dstSplitY, drawW, dstSplitY
    );
    ctx.restore();

    // 2. Borda interna de madeira escura + brilho suave do interior aberto
    const cavityH = Math.max(5, 10 * lidOpenAmount);
    ctx.save();
    ctx.fillStyle = '#5c3c26';
    ctx.beginPath();
    ctx.ellipse(0, hingeY + 1, drawW * 0.37, cavityH * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    const innerGrad = ctx.createRadialGradient(0, hingeY + 1, 2, 0, hingeY + 1, 20);
    innerGrad.addColorStop(0, 'rgba(255, 253, 224, 0.94)');
    innerGrad.addColorStop(0.55, 'rgba(250, 204, 21, 0.72)');
    innerGrad.addColorStop(1, 'rgba(92, 60, 38, 0.25)');
    ctx.fillStyle = innerGrad;
    ctx.beginPath();
    ctx.ellipse(0, hingeY + 1, drawW * 0.32, cavityH * 0.54, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Parte inferior (base original do baú na frente)
    ctx.drawImage(
      img,
      0, srcSplitY, img.naturalWidth, img.naturalHeight - srcSplitY,
      x0, hingeY, drawW, drawH - dstSplitY
    );
  }

  render(ctx, assetLoader) {
    if (this.activeChests.length === 0 && this.activeSakugaEffects.length === 0) return;

    for (const c of this.activeChests) {
      const img = this._resolveChestImage(assetLoader, c.tileId);
      const t = c.elapsed;
      const isOpen = c.phase === 'burst' || c.phase === 'open' || c.phase === 'puff';
      const lidOpenAmount = isOpen ? Math.min(1, (t - 0.48) / 0.22) : 0;

      // 1. Raios de luz e brilho intenso por trás/dentro do baú durante burst e open
      if (isOpen && c.phase !== 'done') {
        const burstProgress = Math.min(1, (t - 0.48) / 0.25);
        const fadeOut = c.phase === 'puff' ? Math.max(0, 1 - c.puffElapsed / 0.22) : (c.phase === 'open' ? 0.62 : 1);
        const intensity = burstProgress * fadeOut;

        if (intensity > 0.01) {
          ctx.save();
          ctx.translate(c.cx, c.cy - 4);

          const haloRadius = (46 + Math.sin(t * 7) * 5) * (0.75 + burstProgress * 0.35);
          const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, haloRadius);
          grad.addColorStop(0, `rgba(255, 251, 214, ${0.92 * intensity})`);
          grad.addColorStop(0.42, `rgba(250, 204, 21, ${0.55 * intensity})`);
          grad.addColorStop(0.75, `rgba(25, 200, 185, ${0.24 * intensity})`);
          grad.addColorStop(1, 'rgba(25, 200, 185, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
          ctx.fill();

          // Raios rotativos de luz saindo do baú
          const rayCount = 8;
          ctx.rotate(t * 1.05);
          for (let r = 0; r < rayCount; r++) {
            ctx.rotate((Math.PI * 2) / rayCount);
            const rayLen = (36 + (r % 2) * 14) * (0.65 + burstProgress * 0.4);
            const rayGrad = ctx.createLinearGradient(0, 0, rayLen, 0);
            rayGrad.addColorStop(0, `rgba(255, 250, 205, ${0.68 * intensity})`);
            rayGrad.addColorStop(1, 'rgba(255, 250, 205, 0)');
            ctx.fillStyle = rayGrad;
            ctx.beginPath();
            ctx.moveTo(0, -3.2);
            ctx.lineTo(rayLen, -8);
            ctx.lineTo(rayLen, 8);
            ctx.lineTo(0, 3.2);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // 2. Sprite do baú (fechado balançando -> aberto brilhando -> encolhendo no poof)
      const hideChest = c.phase === 'done' || (c.phase === 'puff' && c.puffElapsed >= 0.24);
      if (!hideChest) {
        let scaleX = 1;
        let scaleY = 1;
        let rot = 0;
        let offsetY = 0;
        let alpha = 1;

        if (c.phase === 'tease') {
          const p = Math.min(1, t / 0.46);
          const hop = Math.sin(Math.min(1, p / 0.55) * Math.PI);
          const wobble = Math.sin(p * Math.PI * 6) * (1 - p);
          offsetY = -hop * 9;
          rot = wobble * 0.14;
          scaleX = 1 + wobble * 0.05;
          scaleY = 1 - wobble * 0.05;
        } else if (c.phase === 'shake') {
          const p = t / 0.50;
          const wobble = Math.sin(p * Math.PI * 7.5);
          rot = wobble * (0.08 + p * 0.14);
          scaleX = 1 + Math.sin(p * Math.PI * 6) * 0.09 + p * 0.08;
          scaleY = 1 - Math.sin(p * Math.PI * 6) * 0.08 - p * 0.07;
          offsetY = Math.abs(wobble) * -2.5 - Math.sin(Math.min(1, p / 0.5) * Math.PI) * 7;
        } else if (c.phase === 'burst' && t < 0.85) {
          const p = (t - 0.50) / 0.35;
          const jump = Math.sin(p * Math.PI);
          offsetY = -jump * 14;
          scaleX = 1 + (1 - p) * 0.22;
          scaleY = 1 + jump * 0.20;
          rot = Math.sin(p * Math.PI * 2) * 0.05;
        } else if (c.phase === 'puff') {
          const p = Math.min(1, c.puffElapsed / 0.24);
          scaleX = Math.max(0.01, 1.05 * (1 - p));
          scaleY = Math.max(0.01, 1.05 * (1 - p));
          alpha = Math.max(0, 1 - p);
          offsetY = -p * 6;
        } else {
          // Aberto aguardando bolhas: pulso bem suave
          const pulse = Math.sin((t - 0.85) * 4.5);
          scaleX = 1.02 + pulse * 0.02;
          scaleY = 0.99 - pulse * 0.015;
        }

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(c.cx, c.cy + c.tileSize * 0.38 + offsetY);
        ctx.rotate(rot);
        ctx.scale(scaleX, scaleY);

        this._drawChestSprite(ctx, img, c.tileSize, isOpen, lidOpenAmount);

        ctx.restore();
      }

      // 3. Nuvens cartoon de fumaça (com contorno suave Animal Island)
      for (const cl of c.puffClouds) {
        const p = cl.life / cl.maxLife;
        const alpha = Math.max(0, (1 - p) * 0.94);
        const radius = cl.r * (0.6 + p * 0.72);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#fdfbf7';
        ctx.strokeStyle = 'rgba(122, 88, 62, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cl.x, cl.y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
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

    // 6. Renderiza Sakuga VFX de fumaça cartoon (poof) por cima
    for (const item of this.activeSakugaEffects) {
      try {
        item.fx.draw(ctx, item.x, item.y, this.ppm);
      } catch (err) {
        console.warn('Erro ao renderizar Sakuga poof do baú:', err);
      }
    }
  }
}

export default ChestOpeningFX;
