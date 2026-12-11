/**
 * IndoorSceneManager.js - Takuna (Ilha Lua)
 * Gerencia transições suaves de tela (fade-out / fade-in) exclusivamente para áreas
 * indoor (interior de casas, cavernas e fundo do mar) e eventos de transição completa
 * (como o desmaio do jogador retornando ao spawn da Ilha Lua).
 */

export const INDOOR_TEMPLATES = {
  house: {
    id: 'house',
    name: 'Interior da Casa',
    floorTile: 'tile_ground_wood_planks',
    wallTile: 'struct_fence_wood_segment',
    width: 10,
    height: 8,
    spawnTx: 5,
    spawnTy: 6,
    exitTx: 5,
    exitTy: 7,
    allowBuilding: true
  },
  cave_glacial: {
    id: 'cave_glacial',
    name: 'Caverna dos Icebergs',
    floorTile: 'tile_ground_ice',
    wallTile: 'nature_rock_ice',
    width: 12,
    height: 10,
    spawnTx: 6,
    spawnTy: 8,
    exitTx: 6,
    exitTy: 9,
    allowBuilding: false
  },
  cave_volcanic: {
    id: 'cave_volcanic',
    name: 'Caldeira Vulcânica',
    floorTile: 'tile_ground_basalt',
    wallTile: 'nature_rock_volcanic',
    width: 12,
    height: 10,
    spawnTx: 6,
    spawnTy: 8,
    exitTx: 6,
    exitTy: 9,
    allowBuilding: false
  },
  underwater: {
    id: 'underwater',
    name: 'Fundo do Mar Lunar',
    floorTile: 'tile_ground_sand_beach',
    wallTile: 'nature_rock_boulder',
    width: 14,
    height: 10,
    spawnTx: 7,
    spawnTy: 8,
    exitTx: 7,
    exitTy: 9,
    allowBuilding: false
  }
};

export class IndoorSceneManager {
  constructor() {
    this.isIndoor = false;
    this.activeSceneId = null;
    this.activeSceneMeta = null;

    // Snapshot do Overworld salvo ao entrar em um interior
    this.savedOverworldJSON = null;
    this.savedReturnPos = null;

    // Layouts personalizados salvos por cena indoor (ex.: casa do jogador)
    this.savedIndoorMaps = new Map();

    // Estado de transição suave (fade-out -> troca de cena -> fade-in)
    this.transition = {
      active: false,
      phase: 'idle', // 'fade_out' | 'hold' | 'fade_in' | 'idle'
      alpha: 0,
      speed: 2.8,
      holdTimer: 0,
      message: '',
      onMidpoint: null,
      onComplete: null
    };
  }

  isInIndoorScene() {
    return this.isIndoor;
  }

  isTransitioning() {
    return this.transition.active;
  }

  /**
   * Executa uma transição suave de fade-out -> callback no escuro -> fade-in.
   * Reutilizável tanto para entradas/saídas indoor quanto para desmaio -> spawn da Ilha Lua.
   */
  playFadeTransition(onMidpoint, options = {}) {
    if (this.transition.active) return false;
    this.transition.active = true;
    this.transition.phase = 'fade_out';
    this.transition.alpha = 0;
    this.transition.speed = options.speed || 2.8;
    this.transition.holdTimer = options.holdSeconds || 0.22;
    this.transition.message = options.message || '';
    this.transition.onMidpoint = onMidpoint || null;
    this.transition.onComplete = options.onComplete || null;
    return true;
  }

  buildIndoorMapJSON(sceneId) {
    if (this.savedIndoorMaps.has(sceneId)) {
      return this.savedIndoorMaps.get(sceneId);
    }

    const tpl = INDOOR_TEMPLATES[sceneId] || INDOOR_TEMPLATES.house;
    const ground = {};
    const solid = {};

    for (let y = 0; y < tpl.height; y++) {
      for (let x = 0; x < tpl.width; x++) {
        const key = `${x},${y}`;
        ground[key] = { tileId: tpl.floorTile, isRoot: true, rootX: x, rootY: y, rotation: 0, flipX: false };
        const isBorder = (x === 0 || y === 0 || x === tpl.width - 1 || y === tpl.height - 1);
        const isExitDoor = (x === tpl.exitTx && y === tpl.exitTy);
        if (isBorder && !isExitDoor) {
          solid[key] = { tileId: tpl.wallTile, isRoot: true, rootX: x, rootY: y, rotation: 0, flipX: false };
        }
      }
    }

    return {
      version: 3,
      spawnPoint: { x: tpl.spawnTx * 64, y: tpl.spawnTy * 64 },
      layers: { ground, decor: {}, solid, characters: {}, overhead: {}, colliders: {} }
    };
  }

  enterIndoor(sceneId, tileMap, player, onEntered = null) {
    if (this.isIndoor || !tileMap || !player) return false;
    const tpl = INDOOR_TEMPLATES[sceneId] || INDOOR_TEMPLATES.house;

    return this.playFadeTransition(() => {
      this.savedOverworldJSON = tileMap.toJSON();
      this.savedReturnPos = { x: player.x, y: player.y };

      const indoorJSON = this.buildIndoorMapJSON(tpl.id);
      tileMap.fromJSON(indoorJSON);
      tileMap.invalidateSpatialCaches();

      player.x = tpl.spawnTx * (tileMap.tileSize || 64);
      player.y = tpl.spawnTy * (tileMap.tileSize || 64);

      this.isIndoor = true;
      this.activeSceneId = tpl.id;
      this.activeSceneMeta = tpl;

      if (typeof onEntered === 'function') onEntered(tpl);
    }, { message: tpl.name });
  }

  exitIndoor(tileMap, player, onExited = null) {
    if (!this.isIndoor || !tileMap || !player) return false;

    return this.playFadeTransition(() => {
      // Salva customizações do interior (ex.: móveis da casa do jogador)
      if (this.activeSceneId) {
        this.savedIndoorMaps.set(this.activeSceneId, tileMap.toJSON());
      }

      if (this.savedOverworldJSON) {
        tileMap.fromJSON(this.savedOverworldJSON);
        tileMap.invalidateSpatialCaches();
      }
      if (this.savedReturnPos) {
        player.x = this.savedReturnPos.x;
        player.y = this.savedReturnPos.y + 32;
      }

      const prevScene = this.activeSceneId;
      this.isIndoor = false;
      this.activeSceneId = null;
      this.activeSceneMeta = null;
      this.savedOverworldJSON = null;

      if (typeof onExited === 'function') onExited(prevScene);
    }, { message: 'Voltando ao Arquipélago...' });
  }

  isPlayerAtExit(player, tileSize = 64) {
    if (!this.isIndoor || !this.activeSceneMeta || !player) return false;
    const tx = Math.floor((player.x + 32) / tileSize);
    const ty = Math.floor((player.y + 48) / tileSize);
    return tx === this.activeSceneMeta.exitTx && ty >= this.activeSceneMeta.exitTy;
  }

  exportSavedIndoors() {
    const out = {};
    for (const [id, json] of this.savedIndoorMaps.entries()) {
      out[id] = json;
    }
    return out;
  }

  importSavedIndoors(data) {
    if (!data || typeof data !== 'object') return;
    this.savedIndoorMaps.clear();
    for (const [id, json] of Object.entries(data)) {
      this.savedIndoorMaps.set(id, json);
    }
  }

  update(deltaTimeMs) {
    if (!this.transition.active) return;
    const dt = Math.min(deltaTimeMs / 1000, 0.05);

    if (this.transition.phase === 'fade_out') {
      this.transition.alpha = Math.min(1, this.transition.alpha + dt * this.transition.speed);
      if (this.transition.alpha >= 1) {
        if (typeof this.transition.onMidpoint === 'function') {
          this.transition.onMidpoint();
          this.transition.onMidpoint = null;
        }
        this.transition.phase = 'hold';
      }
    } else if (this.transition.phase === 'hold') {
      this.transition.holdTimer -= dt;
      if (this.transition.holdTimer <= 0) {
        this.transition.phase = 'fade_in';
      }
    } else if (this.transition.phase === 'fade_in') {
      this.transition.alpha = Math.max(0, this.transition.alpha - dt * this.transition.speed);
      if (this.transition.alpha <= 0) {
        this.transition.active = false;
        this.transition.phase = 'idle';
        this.transition.message = '';
        if (typeof this.transition.onComplete === 'function') {
          const cb = this.transition.onComplete;
          this.transition.onComplete = null;
          cb();
        }
      }
    }
  }

  renderOverlay(ctx, viewportW, viewportH) {
    if (!ctx || !this.transition.active || this.transition.alpha <= 0.005) return;
    ctx.save();
    ctx.fillStyle = `rgba(26, 20, 35, ${this.transition.alpha.toFixed(3)})`;
    ctx.fillRect(0, 0, viewportW, viewportH);

    if (this.transition.message && this.transition.alpha > 0.55) {
      const textAlpha = Math.min(1, (this.transition.alpha - 0.55) / 0.45);
      ctx.fillStyle = `rgba(253, 251, 247, ${textAlpha.toFixed(3)})`;
      ctx.font = '700 22px "Cinzel", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.transition.message, viewportW / 2, viewportH / 2);
    }
    ctx.restore();
  }
}

export default IndoorSceneManager;
