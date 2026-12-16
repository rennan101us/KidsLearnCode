import { ring, ringDistance } from './KrekaRing.js';
/**
 * OceanWhaleGuardian.js - Takuna (Ilha Lua)
 * Barreira oceânica viva e acolhedora: quando o jogador tenta cruzar o mar aberto
 * para uma ilha bloqueada ou atinge os limites externos do oceano (voando ou nadando),
 * o Baleio emerge verticalmente de baixo da água de boca aberta, engole
 * suavemente o jogador e mergulha de volta. Em seguida, executa um fade-out -> teleporte
 * para a costa segura da ilha atual -> fade-in e abre o diálogo do Baleio
 * avisando que, por conta de Takuna, é perigoso voar fora das ilhas.
 */

import { soundFX } from './SoundFX.js';

const WHALE_OPEN_SVG = 'assets/ilha-lua/cenario/whale_guardian_emerge_open.svg';
const WHALE_CLOSED_SVG = 'assets/ilha-lua/cenario/whale_guardian_emerge_closed.svg';
const WHALE_PORTRAIT_SVG = 'assets/ilha-lua/icones/whale_guardian_portrait.svg';

const ISLAND_DOCK_DROP_OFFS = {
  ilha_lua: { tx: 28, ty: 0 },
  ilha_glacial: { tx: 32, ty: 53 },
  ilha_vulcanica: { tx: -36, ty: -2 },
  ilha_tempestade: { tx: 99, ty: 0 }
};

// Limite externo suave quando o jogador voa livremente montado na Astra
// (mantém folga generosa além das 4 ilhas e da Arena de Kreka ao norte).
const ASTRA_SOFT_WORLD_BOUNDS = {
  minTx: -125,
  maxTx: 192,
  minTy: -92,
  maxTy: 136
};

export class OceanWhaleGuardian {
  constructor(game) {
    this.game = game;
    this.active = false;
    // 'idle' | 'emerge' | 'swallow' | 'submerge' | 'transition'
    this.phase = 'idle';
    this.timer = 0;
    this.cooldownUntil = 0;

    this.lastSafeIsland = null; // 'ilha_lua' | 'ilha_glacial' | 'ilha_vulcanica' | 'ilha_tempestade'
    this.startPos = { x: 0, y: 0 };
    this.returnPos = { x: 0, y: 0 };
    this.capturedFlightAltitude = 0;
    this.waterLineY = 0;
    this.whaleEmergeProgress = 0; // 0 = totalmente submersa, 1 = cabeça/boca totalmente fora da água
    this.whaleMouthOpen = true;
    this.whaleFacingRight = true;
    this.playerHidden = false;
    this.targetIsland = null;
    this.rescueReason = '';
    this.wasOuterBoundary = false;
    this.particles = [];
    this.ripples = [];

    // Fallback fade caso IndoorSceneManager esteja indisponível
    this.localFadeAlpha = 0;
    this.localFadeStage = null; // 'fade_out' | 'hold' | 'fade_in' | null
    this.localFadeHold = 0;

    this.spriteOpen = null;
    this.spriteClosed = null;
    this.spritesLoaded = false;
    this._loadSprites();
  }

  _loadSprites() {
    if (typeof Image === 'undefined') return;
    let loadedCount = 0;
    const onLoad = () => {
      loadedCount += 1;
      if (loadedCount >= 2) this.spritesLoaded = true;
    };

    const imgOpen = new Image();
    imgOpen.onload = () => {
      this.spriteOpen = imgOpen;
      onLoad();
    };
    imgOpen.src = WHALE_OPEN_SVG;

    const imgClosed = new Image();
    imgClosed.onload = () => {
      this.spriteClosed = imgClosed;
      onLoad();
    };
    imgClosed.src = WHALE_CLOSED_SVG;
  }

  isActive() {
    return this.active;
  }

  isPlayerHidden() {
    // During the ascent the rescue pass draws the rider and mount together.
    return this.active && (this.playerHidden || (this.phase === 'emerge' && this.whaleEmergeProgress > 0.01));
  }

  _hasAstraUnlocked(game = this.game) {
    return Boolean(game?.storyManager?.astraAwakened || game?.dragonManager?.getAstraDragon?.());
  }

  _isRidingAstra(game = this.game) {
    const player = game?.player;
    const dm = game?.dragonManager;
    if (!player?.isMounted || !dm?.isMounted?.()) return false;
    const activeDragon = dm.getActiveDragon?.();
    return activeDragon?.id === 'dragon_mythic_lua';
  }

  _clampPlayerToSoftWorldBounds(game, ts) {
    const player = game?.player;
    const dm = game?.dragonManager;
    if (!player) return;

    const minX = ASTRA_SOFT_WORLD_BOUNDS.minTx * ts;
    const maxX = ASTRA_SOFT_WORLD_BOUNDS.maxTx * ts;
    const minY = ASTRA_SOFT_WORLD_BOUNDS.minTy * ts;
    const maxY = ASTRA_SOFT_WORLD_BOUNDS.maxTy * ts;

    let clamped = false;
    if (player.x < minX) { player.x = minX; clamped = true; }
    else if (player.x > maxX) { player.x = maxX; clamped = true; }

    if (player.y < minY) { player.y = minY; clamped = true; }
    else if (player.y > maxY) { player.y = maxY; clamped = true; }

    if (clamped && dm) {
      dm.x = player.x;
      dm.y = player.y;
    }
  }

  _getIslandByTile(tx, ty) {
    if (tx <= -24) return 'ilha_vulcanica';
    if (ty >= 42) return 'ilha_glacial';
    if (tx >= 85) return 'ilha_tempestade';
    return 'ilha_lua';
  }

  _detectBlockedIslandApproach(tx, ty) {
    if (ty >= 34 && tx > -14 && tx < 78) return 'ilha_glacial';
    if (tx <= -14 && ty < 36) return 'ilha_vulcanica';
    if (tx >= 72 && ty < 36) return 'ilha_tempestade';
    return null;
  }

  _isIslandLandTile(tileMap, tx, ty, assetLoader = null) {
    if (!tileMap?.layers) return false;
    const key = typeof tileMap.getKey === 'function' ? tileMap.getKey(tx, ty) : `${tx},${ty}`;

    const isWaterTileId = (tileId) => {
      const id = String(tileId || '').toLowerCase();
      if (id === 'water-wind-waker' || id === 'water-animated' || id.includes('water') || id.includes('ocean') || id.includes('river')) {
        return true;
      }
      if (assetLoader && typeof assetLoader.getTileMetadata === 'function') {
        const meta = assetLoader.getTileMetadata(tileId);
        if (meta && (meta.category === 'Water' || meta.isWater)) return true;
      }
      return false;
    };

    const groundCell = tileMap.layers.ground?.get(key);
    if (groundCell && groundCell.tileId && !isWaterTileId(groundCell.tileId)) {
      return true;
    }

    const upperLayers = ['solid', 'decor', 'top'];
    for (const layerName of upperLayers) {
      const cell = tileMap.layers[layerName]?.get(key);
      if (!cell || !cell.tileId) continue;
      const id = String(cell.tileId).toLowerCase();
      if (id.includes('waterfall') || id.startsWith('tile_decor_') || id.startsWith('flower') || id === 'tall-grass' || id.startsWith('mushroom')) {
        continue;
      }
      if (!isWaterTileId(cell.tileId)) {
        return true;
      }
    }

    return false;
  }

  _isInsideIsland(tileMap, tx, ty, assetLoader = null) {
    if (!tileMap) return false;

    // 1. Sobre terra/ilha, magma, ponte, cais ou imediatamente na margem (raio de 1 tile)
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (this._isIslandLandTile(tileMap, tx + dx, ty + dy, assetLoader)) {
          return true;
        }
      }
    }

    // 2. Lagos, lagoas ou rios cercados por terra dentro de uma ilha
    const maxRay = 24;
    let north = false;
    let south = false;
    let east = false;
    let west = false;
    for (let d = 2; d <= maxRay; d++) {
      if (!north && this._isIslandLandTile(tileMap, tx, ty - d, assetLoader)) north = true;
      if (!south && this._isIslandLandTile(tileMap, tx, ty + d, assetLoader)) south = true;
      if (!east && this._isIslandLandTile(tileMap, tx + d, ty, assetLoader)) east = true;
      if (!west && this._isIslandLandTile(tileMap, tx - d, ty, assetLoader)) west = true;
      if (north && south && east && west) return true;
    }

    return false;
  }

  _isAtOuterOceanLimit(tx, ty) {
    // Bordas externas do arquipélago ou cantos de mar aberto sem ilhas
    if (ringDistance(tx + 0.5, ty + 0.5, 1) <= 2.4) return false;
    // Corredor seguro ao norte da Ilha Lua até a Arena de Kreka
    const inKrekaNorthCorridor =
      Math.abs((tx + 0.5) - ring.x) <= ring.rx + 8 &&
      (ty + 0.5) >= (ring.y - ring.ry - 10) &&
      ty <= -40;
    if (inKrekaNorthCorridor) return false;
    if (ty <= -52 || ty >= 120 || tx <= -114 || tx >= 181) return true;
    if (ty >= 36 && (tx <= -14 || tx >= 78)) return true;
    return false;
  }

  _spawnSplash(x, y, count = 16, tint = '#e0f7fa', upwardBoost = 90) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = 55 + Math.random() * 140;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 76,
        y: y + (Math.random() - 0.5) * 18,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.65 - upwardBoost - Math.random() * 70,
        r: 4 + Math.random() * 7.5,
        life: 0.45 + Math.random() * 0.55,
        maxLife: 1.0,
        tint
      });
    }
  }

  _spawnRipple(x, y, startR = 36, maxR = 195) {
    this.ripples.push({
      x,
      y,
      r: startR,
      maxR,
      life: 0,
      maxLife: 0.9
    });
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
      p.vy += 240 * dt;
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.life += dt;
      if (rp.life >= rp.maxLife) {
        this.ripples.splice(i, 1);
        continue;
      }
      const p = rp.life / rp.maxLife;
      rp.r = 36 + (rp.maxR - 36) * (1 - Math.pow(1 - p, 2));
    }
  }

  triggerRescue(targetIsland, reason = '', isOuterBoundary = false) {
    const game = this.game;
    const player = game?.player;
    const dm = game?.dragonManager;
    const ts = game?.tileMap?.tileSize || 64;
    if (!player || this.active) return;

    // Nunca permite que o Baleio engula o jogador dentro das ilhas
    const checkTx = Math.floor((player.x + 32) / ts);
    const checkTy = Math.floor((player.y + 32) / ts);
    if (this._isInsideIsland(game.tileMap, checkTx, checkTy, game.assetLoader)) {
      return;
    }

    this.active = true;
    this.phase = 'emerge';
    this.timer = 0;
    this.targetIsland = targetIsland;
    this.rescueReason = reason || '';
    this.wasOuterBoundary = Boolean(isOuterBoundary);
    this.playerHidden = false;
    this.whaleMouthOpen = true;
    this.whaleEmergeProgress = 0;

    if (player.keys) {
      Object.keys(player.keys).forEach(k => { player.keys[k] = false; });
    }
    if (Array.isArray(player.moveStack)) player.moveStack.length = 0;

    this.startPos = { x: player.x, y: player.y };
    const isMounted = Boolean(player.isMounted && dm);
    this.capturedFlightAltitude = isMounted ? Math.max(0, dm.flightAltitude || 0) : 0;
    // Linha d'água logo abaixo da sombra do player/dragão
    this.waterLineY = this.startPos.y + 62;

    const curTx = Math.floor((player.x + 32) / ts);
    const curTy = Math.floor((player.y + 32) / ts);
    const currentIsland = this._getIslandByTile(curTx, curTy);
    const curAccess = game.storyManager?.isIslandUnlocked?.(currentIsland, {
      blocklySystem: game.blocklySystem,
      dragonManager: game.dragonManager
    });
    const safeIsland = this.lastSafeIsland || (curAccess?.unlocked ? currentIsland : 'ilha_lua');
    const dockPos = ISLAND_DOCK_DROP_OFFS[safeIsland] || ISLAND_DOCK_DROP_OFFS.ilha_lua;
    this.returnPos = { x: dockPos.tx * ts, y: dockPos.ty * ts };

    this.whaleFacingRight = (this.returnPos.x - this.startPos.x) >= 0;

    this._spawnSplash(this.startPos.x + 32, this.waterLineY, 24, '#e0f7fa', 135);
    this._spawnRipple(this.startPos.x + 32, this.waterLineY, 44, 210);
    soundFX?.playPop?.(0.72);
    game.camera?.shake?.(0.32, 7);
  }

  _teleportPlayerToSafeShore() {
    const game = this.game;
    const player = game?.player;
    const dm = game?.dragonManager;
    if (!player) return;

    player.x = this.returnPos.x;
    player.y = this.returnPos.y;
    this.playerHidden = false;

    if (dm) {
      dm.x = this.returnPos.x;
      dm.y = this.returnPos.y;
      dm.flightAltitude = 0;
      dm.targetFlightAltitude = 0;
      if (dm.mode === 'mounted') {
        dm.mode = 'follow';
      }
    }
    player.isMounted = false;

    game.camera?.follow?.(player.x + 32, player.y + 32, 1.0);
  }

  _openWhaleWarningDialogue() {
    const game = this.game;
    if (!game) return;

    const islandNames = {
      ilha_glacial: 'Ilha Glacial',
      ilha_vulcanica: 'Ilha Vulcânica',
      ilha_tempestade: 'Ilha Tempestuosa'
    };

    const hasAstra = this._hasAstraUnlocked(game);
    const pages = hasAstra
      ? [
          'Ei, pequeno explorador! As correntes do mar aberto ainda estão fortes demais para cruzar sem a Astra.',
          'Te trouxe de volta pra perto do cais. Monte na Astra quando quiser voar livre até a arena de Kreka!'
        ]
      : [
          'Ei, pequeno explorador! As correntes lá fora estão agitadas demais pra nadar ou voar sozinho.',
          'Sempre que você chegar longe demais no mar aberto, eu te trago de volta em segurança pra perto do cais.'
        ];

    if (!hasAstra) {
      if (!this.wasOuterBoundary && this.targetIsland && this.rescueReason) {
        const label = islandNames[this.targetIsland] || 'essa ilha';
        pages.push(`Ainda não dá pra alcançar a ${label}: ${this.rescueReason} Quando estiver pronto, fale com o Barnabé no cais que eu te levo!`);
      } else {
        pages.push('Quando quiser visitar outra ilha, é só chamar o Barnabé no cais — eu te levo sem susto!');
      }
    }

    if (game.dialogueSystem?.startNPCDialogue) {
      game.dialogueSystem.startNPCDialogue(
        {
          name: 'Baleio',
          portraitUrl: WHALE_PORTRAIT_SVG
        },
        pages,
        [{ label: 'Obrigado, Baleio!', value: 'ok' }],
        null,
        {
          id: 'ocean_whale_guardian',
          name: 'Baleio',
          worldX: game.player?.x ?? this.returnPos.x,
          worldY: game.player?.y ?? this.returnPos.y
        }
      );
    } else {
      game.showToast?.(pages[0], 5200);
    }
  }

  _beginFadeReturn() {
    const game = this.game;
    this.phase = 'transition';
    this.timer = 0;

    const finishAfterFadeIn = () => {
      this.active = false;
      this.phase = 'idle';
      this.playerHidden = false;
      this.whaleEmergeProgress = 0;
      this.cooldownUntil = Date.now() + 3400;
      soundFX?.playPop?.(1.15);
      this._openWhaleWarningDialogue();
    };

    // Usa o sistema nativo de fade-out -> midpoint (teleporte) -> fade-in
    const started = game?.indoorSceneManager?.playFadeTransition?.(
      () => {
        this._teleportPlayerToSafeShore();
      },
      {
        speed: 2.5,
        holdSeconds: 0.28,
        onComplete: finishAfterFadeIn
      }
    );

    if (!started) {
      // Fallback local na ordem exata: fade_out -> hold (teleporte) -> fade_in -> diálogo
      this.localFadeStage = 'fade_out';
      this.localFadeAlpha = 0;
      this.localFadeHold = 0.28;
      this._localOnComplete = finishAfterFadeIn;
    }
  }

  update(dtSec) {
    const game = this.game;
    if (!game || game.mode !== 'play' || !game.player || !game.tileMap || !game.storyManager) return;

    this._updateParticles(dtSec);

    // Atualiza fallback de fade local se ativo
    if (this.localFadeStage) {
      const speed = 2.5;
      if (this.localFadeStage === 'fade_out') {
        this.localFadeAlpha = Math.min(1, this.localFadeAlpha + dtSec * speed);
        if (this.localFadeAlpha >= 1) {
          this._teleportPlayerToSafeShore();
          this.localFadeStage = 'hold';
        }
      } else if (this.localFadeStage === 'hold') {
        this.localFadeHold -= dtSec;
        if (this.localFadeHold <= 0) {
          this.localFadeStage = 'fade_in';
        }
      } else if (this.localFadeStage === 'fade_in') {
        this.localFadeAlpha = Math.max(0, this.localFadeAlpha - dtSec * speed);
        if (this.localFadeAlpha <= 0) {
          this.localFadeStage = null;
          const cb = this._localOnComplete;
          this._localOnComplete = null;
          if (cb) cb();
        }
      }
    }

    // Não interfere em interiores, viagens oficiais, batalhas (inclusive Kreka) ou puzzles Lua
    if (
      game.krekaActive ||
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
        // Baleia sobe verticalmente de baixo da água com a boca aberta até alcançar o player
        const t = Math.min(1, this.timer / 0.72);
        const ease = t * t * (3 - 2 * t);
        this.whaleEmergeProgress = ease;
        this.whaleMouthOpen = true;

        if (Math.random() < 0.45) {
          this._spawnSplash(this.startPos.x + 32, this.waterLineY, 3, '#e0f7fa', 85);
        }

        if (t >= 1) {
          this.phase = 'swallow';
          this.timer = 0;
          this.whaleMouthOpen = false;
          this.playerHidden = true;
          this._spawnSplash(
            this.startPos.x + 32,
            this.startPos.y - this.capturedFlightAltitude - 115,
            26,
            '#ffffff',
            120
          );
          this._spawnRipple(this.startPos.x + 32, this.waterLineY, 52, 230);
          soundFX?.playPop?.(1.05);
          game.camera?.shake?.(0.24, 6);
        }
      } else if (this.phase === 'swallow') {
        // Breve pausa no pico com a boca fechada e o player engolido (desaparecido)
        const t = Math.min(1, this.timer / 0.36);
        this.whaleEmergeProgress = 1.0 - t * 0.06;
        this.whaleMouthOpen = false;

        if (t >= 1) {
          this.phase = 'submerge';
          this.timer = 0;
          this._spawnSplash(this.startPos.x + 32, this.waterLineY, 20, '#b2ebf2', 95);
          this._spawnRipple(this.startPos.x + 32, this.waterLineY, 48, 220);
        }
      } else if (this.phase === 'submerge') {
        // Baleia volta para baixo da água com o player dentro até desaparecer sob a superfície
        const t = Math.min(1, this.timer / 0.78);
        const ease = t * t * (3 - 2 * t);
        this.whaleEmergeProgress = Math.max(0, 0.94 * (1 - ease));
        this.whaleMouthOpen = false;

        if (Math.random() < 0.38) {
          this._spawnSplash(this.startPos.x + 32, this.waterLineY, 3, '#b2ebf2', 65);
        }

        if (t >= 1) {
          this.whaleEmergeProgress = 0;
          this._spawnRipple(this.startPos.x + 32, this.waterLineY, 56, 240);
          this._beginFadeReturn();
        }
      }
      // Em 'transition', o fade-out -> teleporte -> fade-in cuida de encerrar a sequência
      return;
    }

    // Monitoramento passivo: salva último tile firme seguro e verifica limites do mar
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
        this.lastSafeIsland = currentIsland;
      }
    }

    // Montado na Astra: imune ao resgate do Baleio em todo o oceano,
    // protegido apenas por um limite externo suave distante do arquipélago e da Arena de Kreka.
    if (this._isRidingAstra(game)) {
      this._clampPlayerToSoftWorldBounds(game, ts);
      return;
    }

    if (Date.now() < this.cooldownUntil) return;

    // Nunca aciona o Baleio quando o jogador está dentro de qualquer ilha (terra, margem ou lagos internos)
    if (this._isInsideIsland(game.tileMap, tx, ty, game.assetLoader)) return;

    // 1. Verifica limites externos do oceano (voando ou nadando)
    if (this._isAtOuterOceanLimit(tx, ty)) {
      this.triggerRescue(null, '', true);
      return;
    }

    // 2. Verifica aproximação de ilha elemental ainda bloqueada
    const approaching = this._detectBlockedIslandApproach(tx, ty);
    if (!approaching) return;

    const access = game.storyManager.isIslandUnlocked(approaching, ctx);
    if (!access.unlocked) {
      this.triggerRescue(approaching, access.reason, false);
    }
  }

  render(ctx) {
    if (!ctx) return;
    if (!this.active && this.particles.length === 0 && this.ripples.length === 0 && this.localFadeAlpha <= 0.001) {
      return;
    }

    ctx.save();

    const cx = this.startPos.x + 32;
    const waterY = this.waterLineY;

    // 1. Anéis de onda na linha d'água
    ctx.save();
    for (const rp of this.ripples) {
      const alpha = Math.max(0, 1 - rp.life / rp.maxLife) * 0.65;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#e0f7fa';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();

    // 2. Cabeça e boca gigante da Baleia emergindo verticalmente de baixo da água
    if (this.active && this.phase !== 'transition' && this.whaleEmergeProgress > 0.01) {
      const p = this.whaleEmergeProgress;
      const drawW = 340;
      const drawH = drawW * 380 / 360;
      // Topo da boca alcança acima do player (mesmo voando alto)
      const peakTopY = (this.startPos.y - this.capturedFlightAltitude) - 212;
      const submergedTopY = waterY + 12;
      const currentTopY = submergedTopY + (peakTopY - submergedTopY) * p;

      // Sombra profunda submersa sob a linha d'água
      ctx.save();
      ctx.globalAlpha = Math.min(0.42, p * 0.55);
      ctx.fillStyle = '#183a52';
      ctx.beginPath();
      ctx.ellipse(cx, waterY + 6, 138 * (0.55 + p * 0.45), 36 * (0.55 + p * 0.45), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Recorte rigoroso na superfície da água para a baleia sair de baixo d'água para cima!
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx - drawW, currentTopY - 80, drawW * 2, (waterY + 10) - (currentTopY - 80));
      ctx.clip();

      const img = this.whaleMouthOpen ? this.spriteOpen : this.spriteClosed;
      ctx.translate(cx, currentTopY + drawH / 2);
      if (!this.whaleFacingRight) {
        ctx.scale(-1, 1);
      }

      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      } else {
        // Fallback vetorial enquanto SVG carrega
        ctx.fillStyle = '#415693';
        ctx.beginPath();
        ctx.ellipse(0, 0, 120, 150, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // The open jaw is centered 96 units below the top of the 360 × 380 SVG.
      if (this.phase === 'emerge') {
        const { player, dragonManager, assetLoader } = this.game;
        const originalY = this.startPos.y + 28 - this.capturedFlightAltitude;
        const mouthY = currentTopY + drawH * 96 / 380;
        const t = Math.max(0, Math.min(1, (this.timer / 0.72 - 0.32) / 0.68));
        const capture = t * t * (3 - 2 * t);
        const size = 1 - capture;
        ctx.save();
        ctx.translate(cx, originalY + (mouthY - originalY) * capture);
        ctx.scale(size, size);
        ctx.translate(-cx, -originalY);
        if (player.isMounted && dragonManager?.isMounted()) {
          dragonManager.renderMountedUnified(ctx, assetLoader, player);
        } else {
          player.render(ctx, assetLoader, false);
        }
        ctx.restore();
      }

      // Colarinho de espuma na linha d'água na frente do corpo emergindo
      ctx.save();
      ctx.globalAlpha = Math.min(0.92, p * 1.3);
      ctx.fillStyle = '#e6f9f6';
      for (let i = -3; i <= 3; i++) {
        const fx = cx + i * 32;
        const fy = waterY + Math.sin(this.timer * 10 + i * 1.4) * 4;
        const fr = (22 - Math.abs(i) * 3) * (0.65 + p * 0.35);
        ctx.beginPath();
        ctx.ellipse(fx, fy, fr * 1.35, fr * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Partículas de água e espuma
    for (const pt of this.particles) {
      const alpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      ctx.globalAlpha = alpha * 0.92;
      ctx.fillStyle = pt.tint;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  renderScreenOverlay(ctx, canvasWidth, canvasHeight) {
    if (!ctx || this.localFadeAlpha <= 0.001) return;
    ctx.save();
    ctx.fillStyle = `rgba(12, 22, 34, ${this.localFadeAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    ctx.restore();
  }
}

export default OceanWhaleGuardian;
