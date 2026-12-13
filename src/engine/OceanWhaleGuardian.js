/**
 * OceanWhaleGuardian.js - Takuna (Ilha Lua)
 * Barreira oceânica viva e acolhedora: quando o jogador tenta nadar ou voar
 * para uma ilha elemental antes de desbloquear o Ato correspondente,
 * a Baleia Fantástica emerge do mar, engole suavemente o jogador e o devolve
 * em segurança para a costa da ilha atual (sem dano ou perda de itens).
 */

import { soundFX } from './SoundFX.js';

const WHALE_SPRITE_PATH = 'assets/ilha-lua/cenario/ocean_guardian_whale.png';

const ISLAND_SAFE_FALLBACKS = {
  ilha_lua: { tx: 25, ty: -1 },
  ilha_glacial: { tx: 30, ty: 54 },
  ilha_vulcanica: { tx: -36, ty: -2 },
  ilha_tempestade: { tx: 98, ty: -1 }
};

export class OceanWhaleGuardian {
  constructor(game) {
    this.game = game;
    this.active = false;
    this.phase = 'idle'; // 'idle' | 'emerge' | 'swallow' | 'travel' | 'release'
    this.timer = 0;
    this.cooldownUntil = 0;

    this.lastSafeShorePos = null; // { x, y, island }
    this.startPos = { x: 0, y: 0 };
    this.returnPos = { x: 0, y: 0 };
    this.whalePos = { x: 0, y: 0 };
    this.whaleScale = 0.2;
    this.whaleAlpha = 0;
    this.whaleFacingRight = true;
    this.playerHidden = false;
    this.targetIsland = null;
    this.particles = [];

    this.sprite = null;
    this.spriteLoaded = false;
    this._loadSprite();
  }

  _loadSprite() {
    if (typeof Image === 'undefined') return;
    const img = new Image();
    img.onload = () => {
      this.sprite = img;
      this.spriteLoaded = true;
    };
    img.src = WHALE_SPRITE_PATH;
  }

  isActive() {
    return this.active;
  }

  isPlayerHidden() {
    return this.active && this.playerHidden;
  }

  _getIslandByTile(tx, ty) {
    if (tx <= -24) return 'ilha_vulcanica';
    if (ty >= 42) return 'ilha_glacial';
    if (tx >= 85) return 'ilha_tempestade';
    return 'ilha_lua';
  }

  _detectBlockedIslandApproach(tx, ty) {
    if (ty >= 34) return 'ilha_glacial';
    if (tx <= -14) return 'ilha_vulcanica';
    if (tx >= 72) return 'ilha_tempestade';
    return null;
  }

  _spawnSplash(x, y, count = 14, tint = '#e0f7fa') {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = 45 + Math.random() * 115;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 32,
        y: y + (Math.random() - 0.5) * 20,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        r: 4 + Math.random() * 7,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9,
        tint
      });
    }
  }

  _updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
    }
  }

  triggerRescue(targetIsland, reason) {
    const game = this.game;
    const player = game?.player;
    const ts = game?.tileMap?.tileSize || 64;
    if (!player || this.active) return;

    this.active = true;
    this.phase = 'emerge';
    this.timer = 0;
    this.targetIsland = targetIsland;
    this.playerHidden = false;

    if (player.keys) {
      Object.keys(player.keys).forEach(k => { player.keys[k] = false; });
    }
    if (Array.isArray(player.moveStack)) player.moveStack.length = 0;

    this.startPos = { x: player.x, y: player.y };

    const safeIsland = this.lastSafeShorePos?.island || 'ilha_lua';
    const fallback = ISLAND_SAFE_FALLBACKS[safeIsland] || ISLAND_SAFE_FALLBACKS.ilha_lua;
    this.returnPos = this.lastSafeShorePos
      ? { x: this.lastSafeShorePos.x, y: this.lastSafeShorePos.y }
      : { x: fallback.tx * ts, y: fallback.ty * ts };

    const dxReturn = this.returnPos.x - this.startPos.x;
    this.whaleFacingRight = dxReturn >= 0;
    this.whalePos = {
      x: this.startPos.x + (this.whaleFacingRight ? -150 : 150),
      y: this.startPos.y + 42
    };
    this.whaleScale = 0.25;
    this.whaleAlpha = 0.05;

    this._spawnSplash(this.whalePos.x + 32, this.whalePos.y + 32, 18, '#b2ebf2');
    soundFX?.playPop?.(0.75);
    game.camera?.shake?.(0.28, 6);

    const islandNames = {
      ilha_glacial: 'Ilha Glacial',
      ilha_vulcanica: 'Ilha Vulcânica',
      ilha_tempestade: 'Ilha Tempestuosa'
    };
    const label = islandNames[targetIsland] || 'esta ilha';
    game.showToast?.(
      `A Baleia Guardiã dos Mares trouxe você de volta! ${label} ainda está bloqueada: ${reason}`,
      5200
    );
  }

  update(dtSec) {
    const game = this.game;
    if (!game || game.mode !== 'play' || !game.player || !game.tileMap || !game.storyManager) return;

    this._updateParticles(dtSec);

    // Não interfere em interiores, viagens oficiais de balsa, batalhas ou puzzles Lua
    if (
      game.indoorSceneManager?.isInIndoorScene?.() ||
      game.ferryVoyage?.active ||
      game.battleArena?.isActive?.() ||
      game.luaPuzzleManager?.isActive?.()
    ) {
      return;
    }

    const player = game.player;
    const dm = game.dragonManager;
    const ts = game.tileMap.tileSize || 64;

    if (this.active) {
      this.timer += dtSec;

      if (this.phase === 'emerge') {
        const t = Math.min(1, this.timer / 0.85);
        const ease = 1 - Math.pow(1 - t, 3);
        this.whaleScale = 0.25 + ease * 0.75;
        this.whaleAlpha = Math.min(1, t * 1.4);
        this.whalePos.x = this.startPos.x + (this.whaleFacingRight ? -150 : 150) * (1 - ease * 0.55);
        this.whalePos.y = this.startPos.y + 42 * (1 - ease);

        if (t >= 1) {
          this.phase = 'swallow';
          this.timer = 0;
          this._spawnSplash(this.startPos.x + 32, this.startPos.y + 32, 22, '#e0f7fa');
          soundFX?.playPop?.(1.1);
          game.camera?.shake?.(0.2, 5);
        }
      } else if (this.phase === 'swallow') {
        const t = Math.min(1, this.timer / 0.65);
        const ease = t * t * (3 - 2 * t);
        const fromX = this.startPos.x + (this.whaleFacingRight ? -68 : 68);
        this.whalePos.x = fromX + (this.startPos.x - fromX) * ease;
        this.whalePos.y = this.startPos.y - Math.sin(t * Math.PI) * 18;
        this.whaleScale = 1.0 + Math.sin(t * Math.PI) * 0.14;
        this.whaleAlpha = 1;

        if (t >= 0.45 && !this.playerHidden) {
          this.playerHidden = true;
          this._spawnSplash(this.startPos.x + 32, this.startPos.y + 32, 16, '#ffffff');
        }

        if (t >= 1) {
          this.phase = 'travel';
          this.timer = 0;
          this._spawnSplash(this.whalePos.x + 32, this.whalePos.y + 32, 14, '#80deea');
        }
      } else if (this.phase === 'travel') {
        const t = Math.min(1, this.timer / 1.05);
        const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const curX = this.startPos.x + (this.returnPos.x - this.startPos.x) * ease;
        const curY = this.startPos.y + (this.returnPos.y - this.startPos.y) * ease;

        this.whalePos.x = curX;
        this.whalePos.y = curY + Math.sin(t * Math.PI * 2) * 14;
        this.whaleScale = 0.85 - Math.sin(t * Math.PI) * 0.2;
        this.whaleAlpha = 0.92 - Math.sin(t * Math.PI) * 0.35;

        player.x = curX;
        player.y = curY;
        if (dm) {
          dm.x = curX;
          dm.y = curY;
          if (dm.mode === 'mounted') {
            dm.flightAltitude = 0;
            dm.targetFlightAltitude = 0;
          }
        }

        if (Math.random() < 0.35) {
          this._spawnSplash(curX + 32, curY + 32, 2, '#b2ebf2');
        }

        if (t >= 1) {
          this.phase = 'release';
          this.timer = 0;
          this.playerHidden = false;
          player.x = this.returnPos.x;
          player.y = this.returnPos.y;
          if (dm) {
            dm.x = this.returnPos.x;
            dm.y = this.returnPos.y;
            dm.flightAltitude = 0;
            dm.targetFlightAltitude = 0;
          }
          this._spawnSplash(this.returnPos.x + 32, this.returnPos.y + 32, 22, '#e0f7fa');
          soundFX?.playPop?.(1.3);
          game.camera?.shake?.(0.18, 4);
        }
      } else if (this.phase === 'release') {
        const t = Math.min(1, this.timer / 0.75);
        this.whaleScale = 0.95 * (1 - t * 0.65);
        this.whaleAlpha = Math.max(0, 1 - t);
        this.whalePos.y = this.returnPos.y + t * 44;

        if (t >= 1) {
          this.active = false;
          this.phase = 'idle';
          this.playerHidden = false;
          this.cooldownUntil = Date.now() + 3200;
        }
      }
      return;
    }

    // Monitoramento passivo: salva último tile firme seguro e verifica invasão de ilha bloqueada
    const wx = player.x + 32;
    const wy = player.y + 32;
    const tx = Math.floor(wx / ts);
    const ty = Math.floor(wy / ts);
    const currentIsland = this._getIslandByTile(tx, ty);

    const ctx = {
      blocklySystem: game.blocklySystem,
      dragonManager: game.dragonManager
    };

    const isWater = typeof game.tileMap.isWaterAt === 'function' && game.tileMap.isWaterAt(wx, wy, game.assetLoader);
    const isMagma = typeof game.tileMap.isMagmaAt === 'function' && game.tileMap.isMagmaAt(wx, wy, game.assetLoader);
    const isFlying = Boolean(dm?.isMounted?.() && (dm.flightAltitude || 0) > 8);

    if (!isWater && !isMagma && !isFlying) {
      const curAccess = game.storyManager.isIslandUnlocked(currentIsland, ctx);
      if (curAccess.unlocked) {
        this.lastSafeShorePos = { x: player.x, y: player.y, island: currentIsland };
      }
    }

    if (Date.now() < this.cooldownUntil) return;

    const approaching = this._detectBlockedIslandApproach(tx, ty);
    if (!approaching) return;

    const access = game.storyManager.isIslandUnlocked(approaching, ctx);
    if (!access.unlocked) {
      this.triggerRescue(approaching, access.reason);
    }
  }

  render(ctx) {
    if (!ctx) return;
    if (!this.active && this.particles.length === 0) return;

    ctx.save();

    // Partículas de água e espuma
    for (const p of this.particles) {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = alpha * 0.9;
      ctx.fillStyle = p.tint;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.active && this.whaleAlpha > 0.01) {
      const cx = this.whalePos.x + 32;
      const cy = this.whalePos.y + 24;

      // Onda circular sob a baleia
      ctx.globalAlpha = this.whaleAlpha * 0.55;
      ctx.strokeStyle = '#e0f7fa';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 44, 118 * this.whaleScale, 34 * this.whaleScale, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.translate(cx, cy);
      if (this.whaleFacingRight) {
        // Sprite original olha para a esquerda; inverte horizontalmente quando nada para a direita
        ctx.scale(-this.whaleScale, this.whaleScale);
      } else {
        ctx.scale(this.whaleScale, this.whaleScale);
      }
      ctx.globalAlpha = this.whaleAlpha;

      if (this.spriteLoaded && this.sprite) {
        const drawW = 280;
        const drawH = (this.sprite.height / this.sprite.width) * drawW;
        ctx.drawImage(this.sprite, -drawW / 2, -drawH / 2, drawW, drawH);
      } else {
        // Fallback vetorial suave enquanto o PNG carrega
        ctx.fillStyle = '#3f5194';
        ctx.beginPath();
        ctx.ellipse(0, 0, 110, 56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f8ebd9';
        ctx.beginPath();
        ctx.ellipse(-18, 22, 74, 24, 0, 0, Math.PI);
        ctx.fill();
      }
    }

    ctx.restore();
  }
}

export default OceanWhaleGuardian;
