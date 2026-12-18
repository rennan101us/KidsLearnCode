import { getStoryBeatDialogue } from './StoryNarrativeScript.js';
import { getDragonSpriteLayout } from './DragonManager.js';
import { soundFX } from './SoundFX.js';

const ASTRA_PORTRAIT_URL = 'assets/Dragon/stamps/dragon_mythic_lua.svg';
const ASTRA_EGG_URL = 'assets/ilha-lua/cenario/item_dragon_egg_lunar.svg';

function drawFourPointStar(ctx, x, y, radius, color, alpha = 1, rotation = 0) {
  if (radius <= 0.4 || alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  if (rotation) ctx.rotate(rotation);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.quadraticCurveTo(0, 0, radius, 0);
  ctx.quadraticCurveTo(0, 0, 0, radius);
  ctx.quadraticCurveTo(0, 0, -radius, 0);
  ctx.quadraticCurveTo(0, 0, 0, -radius);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export class AstraAwakeningController {
  constructor(game) {
    this.game = game;
    this.phase = 'idle'; // 'idle' | 'egg_reveal' | 'hatching' | 'astra_revealed' | 'victory_dialogue'
    this.time = 0;
    this.phaseTimer = 0;
    this.hatchDuration = 2.65;
    this.explosionFlash = 0;
    this.burstStars = [];

    // Cached world position of the Altar da Lua (preserved even after altar is permanently removed)
    this.altarAnchor = null; // { x, y, moonX, moonY, rootX, rootY }
    this._savedZoom = null;

    // Preload Egg + Astra front fallback images
    this.eggImg = typeof Image !== 'undefined' ? new Image() : null;
    if (this.eggImg) this.eggImg.src = ASTRA_EGG_URL;

    this.astraFallbackImg = typeof Image !== 'undefined' ? new Image() : null;
    if (this.astraFallbackImg) this.astraFallbackImg.src = ASTRA_PORTRAIT_URL;
  }

  isCutsceneActive() {
    return this.phase !== 'idle';
  }

  isInputLocked() {
    return this.phase !== 'idle';
  }

  isWaitingAtAltarSpot() {
    const sm = this.game?.storyManager;
    if (!sm) return false;
    return Boolean(sm.astraTrialPending && !sm.astraAwakened);
  }

  /**
   * Locates and caches the Altar da Lua world center before it is ever removed.
   */
  resolveAltarAnchor(tileMap = this.game?.tileMap) {
    if (tileMap?.layers) {
      const ts = tileMap.tileSize || 64;
      for (const layerName of ['solid', 'decor', 'overhead']) {
        const layer = tileMap.layers[layerName];
        if (!layer) continue;
        for (const [key, cell] of layer.entries()) {
          if (cell && cell.isRoot === false) continue;
          const id = (typeof cell === 'object' && cell !== null) ? cell.tileId : cell;
          if (id === 'struct_lunar_altar') {
            const [tx, ty] = key.split(',').map(Number);
            this.altarAnchor = {
              rootX: tx,
              rootY: ty,
              x: tx * ts + ts * 1.5,
              y: ty * ts + ts * 1.5,
              moonX: tx * ts + 96,
              moonY: ty * ts + 62
            };
            return this.altarAnchor;
          }
        }
      }
    }
    if (this.altarAnchor) return this.altarAnchor;

    // Fallback 1: procura a coordenada canônica no mapa oficial (quando o altar já foi removido do TileMap ativo)
    const canonical = this.game?._canonicalWorldMap;
    if (canonical?.layers) {
      const ts = tileMap?.tileSize || 64;
      for (const layerName of ['solid', 'decor', 'overhead']) {
        const layer = canonical.layers[layerName];
        if (!layer) continue;
        const entries = layer instanceof Map ? layer.entries() : Object.entries(layer);
        for (const [key, cell] of entries) {
          if (cell && cell.isRoot === false) continue;
          const id = (typeof cell === 'object' && cell !== null) ? cell.tileId : cell;
          if (id === 'struct_lunar_altar') {
            const [tx, ty] = key.split(',').map(Number);
            this.altarAnchor = {
              rootX: tx,
              rootY: ty,
              x: tx * ts + ts * 1.5,
              y: ty * ts + ts * 1.5,
              moonX: tx * ts + 96,
              moonY: ty * ts + 62
            };
            return this.altarAnchor;
          }
        }
      }
    }

    // Fallback 2: coordenada canônica do Altar da Lua no Monte Lunar (39, -45)
    const ts = tileMap?.tileSize || 64;
    const defaultTx = 39;
    const defaultTy = -45;
    this.altarAnchor = {
      rootX: defaultTx,
      rootY: defaultTy,
      x: defaultTx * ts + ts * 1.5,
      y: defaultTy * ts + ts * 1.5,
      moonX: defaultTx * ts + 96,
      moonY: defaultTy * ts + 62
    };
    return this.altarAnchor;
  }

  /**
   * Ensures the Altar da Lua is removed from the live map if story state says it was already removed.
   * Always caches altarAnchor first so Astra knows where to hover!
   */
  syncAltarStateWithStory() {
    const sm = this.game?.storyManager;
    const tileMap = this.game?.tileMap;
    if (!sm || !tileMap) return;
    this.resolveAltarAnchor(tileMap);
    if (sm.astraAltarRemoved || sm.astraTrialPending || sm.astraAwakened) {
      this.removeAltarFromMap(false);
    }
  }

  /**
   * Permanently removes `struct_lunar_altar` cells from the live TileMap.
   */
  removeAltarFromMap(spawnFx = true) {
    const tileMap = this.game?.tileMap;
    if (!tileMap?.layers) return false;
    this.resolveAltarAnchor(tileMap);
    let removedAny = false;
    for (const layerName of ['solid', 'decor', 'overhead']) {
      const layer = tileMap.layers[layerName];
      if (!layer) continue;
      for (const [key, cell] of Array.from(layer.entries())) {
        const id = (typeof cell === 'object' && cell !== null) ? cell.tileId : cell;
        if (id === 'struct_lunar_altar') {
          layer.delete(key);
          removedAny = true;
        }
      }
    }
    if (removedAny) {
      tileMap.invalidateSpatialCaches?.();
      if (spawnFx && this.altarAnchor) {
        this._spawnStarBurst(this.altarAnchor.x, this.altarAnchor.y - 20, 22, 175);
      }
    }
    return removedAny;
  }

  _enterCutsceneUI() {
    if (typeof document !== 'undefined') {
      document.body.classList.add('astra-cutscene-active');
    }
    const p = this.game?.player;
    if (p) {
      p.isDialogueActive = true;
      p.resetKeys?.();
    }
    if (this.game?.camera && this._savedZoom === null) {
      this._savedZoom = this.game.camera.zoom || this.game.getPlatformPlayCameraZoom?.() || 1.0;
    }
    // Collapse backpack if open
    const dock = typeof document !== 'undefined' ? document.getElementById('backpack-modal') : null;
    if (dock && dock.dataset.dockState && dock.dataset.dockState !== 'collapsed') {
      this.game?.setInventoryDockState?.('collapsed', false);
    }
  }

  _exitCutsceneUI(restoreZoom = true) {
    if (typeof document !== 'undefined') {
      document.body.classList.remove('astra-cutscene-active');
    }
    const p = this.game?.player;
    if (p) {
      p.isDialogueActive = false;
      p.resetKeys?.();
    }
    if (restoreZoom && this.game?.camera) {
      const targetZoom = this._savedZoom ?? this.game.getPlatformPlayCameraZoom?.() ?? 1.0;
      this.game.camera.zoom = targetZoom;
    }
    this._savedZoom = null;
  }

  _getDialogueAnchor(offsetY = -44) {
    const a = this.resolveAltarAnchor();
    if (!a) return null;
    // DialogueAndChatSystem adds +32 to worldX and -46 to worldY
    return {
      id: 'dragon_mythic_lua',
      name: 'Astra — Guardiã da Lua',
      worldX: a.moonX - 32,
      worldY: a.moonY + offsetY
    };
  }

  _getPlayerName() {
    return this.game?.getLocalPlayerName?.() || this.game?.player?.customAvatarConfig?.name || 'Aventureiro';
  }

  _spawnStarBurst(cx, cy, count = 28, maxSpeed = 230) {
    const colors = ['#ffffff', '#fef9c3', '#bae6fd', '#5eead4', '#fde047'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const speed = maxSpeed * (0.35 + Math.random() * 0.75);
      this.burstStars.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        size: 5 + Math.random() * 7,
        color: colors[i % colors.length],
        life: 0,
        maxLife: 0.75 + Math.random() * 0.55,
        rot: Math.random() * Math.PI
      });
    }
  }

  /**
   * Starts the full Astra Awakening cutscene right after completing `takuna_final_harmony`.
   */
  startAwakeningSequence() {
    if (this.phase !== 'idle') return false;
    const sm = this.game?.storyManager;
    const ds = this.game?.dialogueSystem;
    if (!sm || !ds) return false;

    const anchor = this.resolveAltarAnchor();
    if (!anchor) return false;

    this.phase = 'egg_reveal';
    this.phaseTimer = 0;
    this.explosionFlash = 0;
    this.burstStars = [];
    this._enterCutsceneUI();

    // Preload Astra battle sprites right away so front-facing sprite is ready for hatching morph
    this.game?.dragonManager?.ensureDragonSpritesLoaded?.('dragon_mythic_lua');

    // Make player face north toward the altar
    if (this.game?.player) {
      this.game.player.direction = 'north';
    }

    soundFX.playSuccess?.();
    this._spawnStarBurst(anchor.moonX, anchor.moonY, 18, 120);

    const beat = getStoryBeatDialogue('beat_takuna_climax', this._getPlayerName(), this.game?.storyManager?.storyHero);
    if (!beat || !Array.isArray(beat.pages)) {
      this._finishIntoBattle();
      return true;
    }

    const hatchIdx = Number.isInteger(beat.hatchAfterPageIndex) ? beat.hatchAfterPageIndex : 1;
    const part1Pages = beat.pages.slice(0, hatchIdx + 1);
    const part2Pages = beat.pages.slice(hatchIdx + 1);

    const speakerMeta = {
      name: beat.speakerName || 'Astra — Guardiã da Lua',
      portraitUrl: beat.portraitUrl || ASTRA_PORTRAIT_URL,
      pitch: 560
    };

    // Wait briefly (0.85s) so the player sees the Moon transform into the glowing Egg before Astra speaks
    setTimeout(() => {
      if (this.phase !== 'egg_reveal') return;
      const dialogueAnchor = this._getDialogueAnchor(-22);
      ds.activeNpc = dialogueAnchor;
      ds.startNPCDialogue(
        speakerMeta,
        part1Pages,
        [
          {
            label: 'Continuar',
            action: () => {
              ds.closeNPCDialogue();
              this._startHatchingAnimation(speakerMeta, part2Pages, beat.buttonLabel || 'Aceitar o Teste de Astra!');
            }
          }
        ],
        null,
        dialogueAnchor
      );
    }, 850);

    return true;
  }

  _startHatchingAnimation(speakerMeta, part2Pages, finalBtnLabel) {
    this.phase = 'hatching';
    this.phaseTimer = 0;
    this.explosionFlash = 0;
    this._pendingPart2 = { speakerMeta, part2Pages, finalBtnLabel };
    this._explodedInHatch = false;
    soundFX.playPop?.(1.35);
  }

  _openPart2Dialogue() {
    const ds = this.game?.dialogueSystem;
    const pending = this._pendingPart2;
    this._pendingPart2 = null;
    this.phase = 'astra_revealed';
    this.phaseTimer = 0;

    if (!ds || !pending || !pending.part2Pages?.length) {
      this._finishIntoBattle();
      return;
    }

    const dialogueAnchor = this._getDialogueAnchor(-34);
    ds.activeNpc = dialogueAnchor;
    ds.startNPCDialogue(
      pending.speakerMeta,
      pending.part2Pages,
      [
        {
          label: pending.finalBtnLabel,
          action: () => {
            ds.closeNPCDialogue();
            this._finishIntoBattle();
          }
        }
      ],
      null,
      dialogueAnchor
    );
  }

  _finishIntoBattle() {
    const sm = this.game?.storyManager;
    if (sm) {
      sm.markStoryBeatSeen('beat_takuna_climax');
      sm.beginAstraTrial();
    }
    this.removeAltarFromMap(true);
    this.phase = 'idle';
    this.phaseTimer = 0;
    this._exitCutsceneUI(true);
    this.game?.triggerAutoSave?.();
    this.startAstraBattle();
  }

  /**
   * Launches the test battle against Astra at the former Moon Altar spot.
   */
  startAstraBattle() {
    const game = this.game;
    if (!game?.battleArena || !game?.player || !game?.dragonManager) return false;
    if (!game.dragonManager.getActiveDragon?.()) {
      game.showToast?.('Você precisa de um dragão para entrar em batalha!', 3200);
      return false;
    }
    const anchor = this.resolveAltarAnchor();
    const spawnX = (anchor?.x ?? (game.player.x + 32)) - 32;
    const spawnY = (anchor?.y ?? (game.player.y - 128)) - 42;

    return game.battleArena.startAstraTrialBattle(
      { x: spawnX, y: spawnY },
      game.player,
      game.dragonManager,
      game.camera
    );
  }

  /**
   * Opens the rematch dialogue when the player interacts with Astra waiting at the former altar spot.
   */
  openRematchDialogue() {
    if (this.phase !== 'idle') return false;
    if (!this.isWaitingAtAltarSpot()) return false;
    if (this.game?.battleArena?.isActive?.()) return false;
    const ds = this.game?.dialogueSystem;
    if (!ds) return false;

    const beat = getStoryBeatDialogue('astra_trial_rematch', this._getPlayerName());
    const dialogueAnchor = this._getDialogueAnchor(-34);
    const speakerMeta = {
      name: beat?.speakerName || 'Astra — Guardiã da Lua',
      portraitUrl: beat?.portraitUrl || ASTRA_PORTRAIT_URL,
      pitch: 560
    };

    if (this.game?.player) {
      this.game.player.isDialogueActive = true;
      this.game.player.resetKeys?.();
    }

    ds.activeNpc = dialogueAnchor;
    ds.startNPCDialogue(
      speakerMeta,
      beat?.pages || ['Quer testar sua força contra mim novamente?'],
      [
        {
          label: 'Aceitar o Teste!',
          action: () => {
            ds.closeNPCDialogue();
            if (this.game?.player) this.game.player.isDialogueActive = false;
            this.startAstraBattle();
          }
        },
        {
          label: 'Vou me preparar',
          action: () => {
            ds.closeNPCDialogue();
            if (this.game?.player) this.game.player.isDialogueActive = false;
          }
        }
      ],
      null,
      dialogueAnchor
    );
    return true;
  }

  /**
   * Checks if the player is near Astra waiting at the former altar spot (for E key or click).
   */
  isPlayerNearWaitingAstra(maxTiles = 3.2) {
    if (!this.isWaitingAtAltarSpot()) return false;
    if (this.game?.indoorSceneManager?.isInIndoorScene?.()) return false;
    const anchor = this.resolveAltarAnchor();
    const p = this.game?.player;
    if (!anchor || !p) return false;
    const dist = Math.hypot((p.x + 32) - anchor.x, (p.y + 32) - (anchor.y - 16));
    return dist <= maxTiles * 64;
  }

  tryClickWaitingAstra(worldX, worldY) {
    if (!this.isWaitingAtAltarSpot() || this.phase !== 'idle') return false;
    if (this.game?.battleArena?.isActive?.()) return false;
    if (this.game?.indoorSceneManager?.isInIndoorScene?.()) return false;
    const anchor = this.resolveAltarAnchor();
    if (!anchor) return false;
    const distToClick = Math.hypot(worldX - anchor.x, worldY - (anchor.y - 24));
    if (distToClick > 82) return false;
    if (this.isPlayerNearWaitingAstra(3.6)) {
      this.openRematchDialogue();
    } else {
      this.game?.showToast?.('Aproxime-se de Astra para conversar!', 2800);
    }
    return true;
  }

  /**
   * Triggered when the player defeats Astra in the test battle.
   */
  startVictorySequence() {
    const game = this.game;
    const ds = game?.dialogueSystem;
    if (!ds) {
      this._completeRecruitmentAndRevealSlot();
      return;
    }

    const anchor = this.resolveAltarAnchor();
    this.phase = 'victory_dialogue';
    this.phaseTimer = 0;
    this._enterCutsceneUI();

    if (anchor && game.player) {
      game.player.direction = 'north';
    }

    const beat = getStoryBeatDialogue('astra_trial_victory', this._getPlayerName());
    const speakerMeta = {
      name: beat?.speakerName || 'Astra — Guardiã da Lua',
      portraitUrl: beat?.portraitUrl || ASTRA_PORTRAIT_URL,
      pitch: 560
    };
    const dialogueAnchor = this._getDialogueAnchor(-34);

    setTimeout(() => {
      if (this.phase !== 'victory_dialogue') return;
      ds.activeNpc = dialogueAnchor;
      ds.startNPCDialogue(
        speakerMeta,
        beat?.pages || ['Eu reconheço sua bravura! Vou me juntar a você para derrotar Kreka!'],
        [
          {
            label: beat?.buttonLabel || 'Receber Astra na Equipe!',
            action: () => {
              ds.closeNPCDialogue();
              this._completeRecruitmentAndRevealSlot();
            }
          }
        ],
        null,
        dialogueAnchor
      );
    }, 350);
  }

  _completeRecruitmentAndRevealSlot() {
    const game = this.game;
    const sm = game?.storyManager;
    const dm = game?.dragonManager;

    this.phase = 'idle';
    this.phaseTimer = 0;
    this._exitCutsceneUI(true);

    if (sm) {
      const climaxRes = sm.completeTakunaClimax(dm);
      if (climaxRes?.message) {
        game.showToast?.(climaxRes.message, 6000);
      }
    }

    // Equip Astra immediately and spawn celebratory particles on player
    if (dm) {
      dm.setActiveDragon?.('dragon_mythic_lua');
      const astra = dm.getActiveDragon?.();
      if (astra && game.player) {
        dm.spawnSummonParticles?.(game.player.x, game.player.y, astra);
      }
    }

    soundFX.playSuccess?.();
    if (game) {
      game._astraSlotRevealPending = true;
      game.inventorySystem?.notify?.();
      game.updateDragonQuickHUD?.(true);
      game.updateDragonSkillBar?.();
      game.triggerAutoSave?.();
    }
  }

  update(dtSec) {
    const dt = Math.min(0.1, Math.max(0, dtSec || 0));
    this.time += dt;

    // Update burst stars
    for (let i = this.burstStars.length - 1; i >= 0; i--) {
      const s = this.burstStars[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= Math.pow(0.22, dt);
      s.vy *= Math.pow(0.22, dt);
      s.rot += dt * 3.2;
      if (s.life >= s.maxLife) {
        this.burstStars.splice(i, 1);
      }
    }

    if (this.explosionFlash > 0) {
      this.explosionFlash = Math.max(0, this.explosionFlash - dt * 1.9);
    }

    if (this.phase === 'idle') return;

    this.phaseTimer += dt;

    // Smooth cinematic camera focus + gentle zoom on the Altar / Astra
    const cam = this.game?.camera;
    const anchor = this.resolveAltarAnchor();
    const isDialoguePhase = this.phase === 'egg_reveal' || this.phase === 'astra_revealed' || this.phase === 'victory_dialogue';
    if (cam && anchor) {
      const baseZoom = this._savedZoom ?? this.game.getPlatformPlayCameraZoom?.() ?? 1.0;
      const defaultTargetZoom = baseZoom * 1.18;
      if (isDialoguePhase && this.game?.dialogueSystem?.getDialogueCameraFraming) {
        const framing = this.game.dialogueSystem.getDialogueCameraFraming(
          cam,
          null,
          null,
          { baseZoom: defaultTargetZoom, minZoom: Math.min(1.0, baseZoom) }
        );
        cam.zoom += (framing.zoom - cam.zoom) * Math.min(1, dt * 3.2);
        cam.follow(framing.x, framing.y, Math.min(1, dt * 4.5));
      } else {
        cam.zoom += (defaultTargetZoom - cam.zoom) * Math.min(1, dt * 3.2);
        cam.follow(anchor.x, anchor.y - 36, Math.min(1, dt * 4.5));
      }
    }

    // Keep dialogue balloon cleanly anchored above the Altar / Astra
    if (isDialoguePhase) {
      this.game?.dialogueSystem?.updateDialoguePosition?.(cam);
    }

    // Hatching progression
    if (this.phase === 'hatching') {
      const prog = Math.min(1, this.phaseTimer / this.hatchDuration);
      if (prog > 0.15 && prog < 0.78 && cam?.shake) {
        // Light escalating camera tremor while egg shakes and morphs
        const intensity = 1.5 + prog * 5.5;
        if (Math.random() < 0.35) cam.shake(0.08, intensity);
      }
      if (prog >= 0.78 && !this._explodedInHatch) {
        this._explodedInHatch = true;
        this.explosionFlash = 1.0;
        soundFX.playBattleVictory?.();
        if (cam?.shake) cam.shake(0.35, 9);
        if (anchor) {
          this._spawnStarBurst(anchor.moonX, anchor.moonY - 8, 34, 290);
        }
      }
      if (this.phaseTimer >= this.hatchDuration) {
        this._openPart2Dialogue();
      }
    }
  }

  _getAstraFrontImage() {
    const dm = this.game?.dragonManager;
    const spriteSet = dm?.dragonSpriteFrames?.dragon_mythic_lua;
    if (spriteSet) {
      const frames = spriteSet.flying_south?.length
        ? spriteSet.flying_south
        : (spriteSet.flying_side || spriteSet.flying);
      if (frames?.length) {
        const frame = frames[Math.floor((this.time * 9) % frames.length)];
        if (frame && frame.complete && frame.naturalWidth > 0) {
          return { img: frame, isSpriteFrame: true };
        }
      }
    }
    if (this.astraFallbackImg && this.astraFallbackImg.complete && this.astraFallbackImg.naturalWidth > 0) {
      return { img: this.astraFallbackImg, isSpriteFrame: false };
    }
    return null;
  }

  _drawAstraSprite(ctx, cx, cy, scale = 1.0, alpha = 1.0, brightnessBoost = 0) {
    const resolved = this._getAstraFrontImage();
    if (!resolved) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    if (brightnessBoost > 0.05) {
      ctx.filter = `brightness(${(1 + brightnessBoost * 2.5).toFixed(2)})`;
    }
    if (resolved.isSpriteFrame) {
      const sp = getDragonSpriteLayout('dragon_mythic_lua', 'south', true);
      ctx.drawImage(resolved.img, sp.left, sp.top, sp.width, sp.height);
    } else {
      ctx.drawImage(resolved.img, -56, -56, 112, 112);
    }
    ctx.restore();
  }

  _drawEggSprite(ctx, cx, cy, scale = 1.0, rotation = 0, alpha = 1.0, brightnessBoost = 0) {
    if (!this.eggImg || !this.eggImg.complete || this.eggImg.naturalWidth === 0) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotation);
    ctx.scale(scale, scale);
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    if (brightnessBoost > 0.05) {
      ctx.filter = `brightness(${(1 + brightnessBoost * 2.8).toFixed(2)})`;
    }
    ctx.drawImage(this.eggImg, -34, -40, 68, 80);
    ctx.restore();
  }

  _drawOrbitingStars(ctx, cx, cy, radiusX, radiusY, count = 12, speed = 1.1) {
    for (let i = 0; i < count; i++) {
      const angle = this.time * speed + (Math.PI * 2 * i) / count;
      const pulse = 0.55 + 0.45 * Math.sin(this.time * 4.2 + i * 1.7);
      const sx = cx + Math.cos(angle) * radiusX;
      const sy = cy + Math.sin(angle) * radiusY - Math.sin(this.time * 2.4 + i) * 6;
      const color = i % 3 === 0 ? '#ffffff' : (i % 3 === 1 ? '#fef08a' : '#7dd3fc');
      drawFourPointStar(ctx, sx, sy, (4.5 + (i % 3) * 2.2) * pulse, color, 0.92 * pulse, angle * 0.5);
    }
  }

  _drawLightBeams(ctx, cx, cy, intensity, maxLength, rayCount = 12) {
    if (intensity <= 0.01) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < rayCount; i++) {
      const baseAngle = (Math.PI * 2 * i) / rayCount + this.time * (0.65 + intensity * 1.1) * (i % 2 === 0 ? 1 : -0.7);
      const halfSpread = (0.055 + (i % 3) * 0.025) * (0.7 + intensity * 0.5);
      const len = maxLength * (0.65 + 0.35 * Math.sin(this.time * 9 + i * 2.1));
      const grad = ctx.createLinearGradient(0, 0, Math.cos(baseAngle) * len, Math.sin(baseAngle) * len);
      grad.addColorStop(0, `rgba(255, 255, 255, ${(0.88 * intensity).toFixed(3)})`);
      grad.addColorStop(0.35, `rgba(254, 240, 138, ${(0.55 * intensity).toFixed(3)})`);
      grad.addColorStop(0.75, `rgba(125, 211, 252, ${(0.24 * intensity).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(baseAngle - halfSpread) * len, Math.sin(baseAngle - halfSpread) * len);
      ctx.lineTo(Math.cos(baseAngle + halfSpread) * len, Math.sin(baseAngle + halfSpread) * len);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Renders the World-Space FX (Egg on Altar, Hatching Light Explosion, or Floating Astra).
   */
  renderWorld(ctx) {
    if (!ctx) return;
    if (this.game?.indoorSceneManager?.isInIndoorScene?.()) return;

    const anchor = this.resolveAltarAnchor();
    if (!anchor) return;

    const cx = anchor.moonX;
    const cy = anchor.moonY - 8;

    // 1. Cutscene: Egg Reveal
    if (this.phase === 'egg_reveal') {
      const morphT = Math.min(1, this.phaseTimer / 0.9);
      const bob = Math.sin(this.time * 3.2) * 5;

      // Radiant lunar halo behind the egg
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glowR = 72 + Math.sin(this.time * 4.5) * 10;
      const g = ctx.createRadialGradient(cx, cy + bob, 6, cx, cy + bob, glowR);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
      g.addColorStop(0.45, 'rgba(254, 240, 138, 0.45)');
      g.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy + bob, glowR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Moon-to-egg initial flash
      if (morphT < 1) {
        this._drawLightBeams(ctx, cx, cy, Math.sin(morphT * Math.PI) * 0.9, 130, 8);
      }

      this._drawEggSprite(ctx, cx, cy + bob, 0.72 + 0.32 * morphT, Math.sin(this.time * 2.2) * 0.04, morphT, (1 - morphT) * 0.8);
      this._drawOrbitingStars(ctx, cx, cy + bob, 56, 36, 12, 1.3);
    }

    // 2. Cutscene: Egg Hatching (Shake -> Light Beams -> Accelerating Egg<->Astra Morph -> Light Explosion)
    else if (this.phase === 'hatching') {
      const prog = Math.min(1, this.phaseTimer / this.hatchDuration);
      const bob = Math.sin(this.time * 5) * 3;

      if (prog < 0.78) {
        const pre = prog / 0.78;
        const beamIntensity = Math.min(1, 0.25 + pre * 0.95);
        this._drawLightBeams(ctx, cx, cy + bob, beamIntensity, 120 + pre * 210, 14);

        // Glowing core
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const coreR = 54 + pre * 85;
        const cg = ctx.createRadialGradient(cx, cy + bob, 6, cx, cy + bob, coreR);
        cg.addColorStop(0, `rgba(255, 255, 255, ${(0.6 + pre * 0.4).toFixed(3)})`);
        cg.addColorStop(0.5, `rgba(254, 240, 138, ${(0.35 + pre * 0.45).toFixed(3)})`);
        cg.addColorStop(1, 'rgba(94, 234, 212, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cx, cy + bob, coreR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        const shakeAmp = (4 + pre * 14);
        const shakeX = Math.sin(this.time * (28 + pre * 40)) * shakeAmp;
        const shakeRot = Math.sin(this.time * (22 + pre * 32)) * (0.14 + pre * 0.16);

        if (prog < 0.36) {
          // Pure shaking egg with light leaking out
          this._drawEggSprite(ctx, cx + shakeX, cy + bob, 1.04 + pre * 0.12, shakeRot, 1, pre * 0.5);
        } else {
          // Accelerating alternation between Egg and front-facing Astra!
          const u = (prog - 0.36) / (0.78 - 0.36); // 0 -> 1
          const cyclePhase = (u * 3.0 + u * u * 15.0) * Math.PI * 2;
          const showAstra = Math.sin(cyclePhase) >= 0;
          const boost = 0.45 + u * 0.55;
          if (showAstra) {
            this._drawAstraSprite(ctx, cx + shakeX * 0.4, cy + bob - 6, 0.85 + u * 0.25, 1, boost);
          } else {
            this._drawEggSprite(ctx, cx + shakeX, cy + bob, 1.08 + u * 0.14, shakeRot, 1, boost);
          }
        }
        this._drawOrbitingStars(ctx, cx, cy + bob, 64 + pre * 36, 42 + pre * 22, 16, 2.4 + pre * 3.2);
      } else {
        // Post-explosion (0.78 -> 1.0): expanding shockwave + full Astra revealed, egg gone!
        const post = (prog - 0.78) / 0.22;
        const inv = 1 - post;

        // Expanding radial shockwave ring
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(255, 255, 255, ${(inv * 0.95).toFixed(3)})`;
        ctx.lineWidth = 10 * inv + 2;
        ctx.beginPath();
        ctx.arc(cx, cy - 6, 30 + post * 260, 0, Math.PI * 2);
        ctx.stroke();

        // Residual light beams fading out
        this._drawLightBeams(ctx, cx, cy - 6, inv * 0.9, 280, 14);
        ctx.restore();

        this._drawAstraSprite(ctx, cx, cy - 10 + bob, 1.05 + inv * 0.12, 1, inv * 0.85);
        this._drawOrbitingStars(ctx, cx, cy - 10, 82, 50, 14, 1.4);
      }
    }

    // 3. Cutscene: Astra Revealed (Part 2) OR Victory Dialogue OR Waiting at former Altar Spot
    else if (
      this.phase === 'astra_revealed' ||
      this.phase === 'victory_dialogue' ||
      (this.isWaitingAtAltarSpot() && !this.game?.battleArena?.isActive?.())
    ) {
      const bob = Math.sin(this.time * 2.8) * 7;
      const ax = anchor.x;
      const ay = anchor.y - 28 + bob;

      // Ground lunar shadow
      ctx.save();
      ctx.fillStyle = 'rgba(30, 27, 75, 0.28)';
      ctx.beginPath();
      ctx.ellipse(ax, anchor.y + 22, 32, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Lunar aura behind Astra
      ctx.globalCompositeOperation = 'lighter';
      const glowR = 76 + Math.sin(this.time * 3.1) * 8;
      const g = ctx.createRadialGradient(ax, ay, 8, ax, ay, glowR);
      g.addColorStop(0, 'rgba(254, 249, 195, 0.55)');
      g.addColorStop(0.5, 'rgba(94, 234, 212, 0.25)');
      g.addColorStop(1, 'rgba(94, 234, 212, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ax, ay, glowR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      this._drawAstraSprite(ctx, ax, ay, 1.04, 1, 0);
      this._drawOrbitingStars(ctx, ax, ay, 62, 38, 10, 1.1);

      // Subtle Animal Island UI interaction pill when player is nearby in free play
      if (this.phase === 'idle' && this.isPlayerNearWaitingAstra(3.4)) {
        ctx.save();
        const label = 'E · Falar com Astra';
        ctx.font = '800 13px Nunito, Outfit, sans-serif';
        const tw = ctx.measureText(label).width;
        const pw = tw + 24;
        const ph = 28;
        const px = ax - pw / 2;
        const py = ay - 78;
        ctx.fillStyle = '#fdfbf7';
        ctx.strokeStyle = '#7a583e';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(px, py, pw, ph, 14);
        else ctx.rect(px, py, pw, ph);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#794f27';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, ax, py + ph / 2);
        ctx.restore();
      }
    }

    // 4. Burst 4-point stars
    for (const s of this.burstStars) {
      const inv = 1 - Math.min(1, s.life / s.maxLife);
      drawFourPointStar(ctx, s.x, s.y, s.size * (0.4 + 0.6 * inv), s.color, inv, s.rot);
    }
  }

  /**
   * Renders screen-space light explosion flash over the canvas.
   */
  renderScreenOverlay(ctx, width, height) {
    if (!ctx || this.explosionFlash <= 0.01) return;
    ctx.save();
    ctx.fillStyle = `rgba(255, 253, 240, ${(this.explosionFlash * 0.92).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

export default AstraAwakeningController;
