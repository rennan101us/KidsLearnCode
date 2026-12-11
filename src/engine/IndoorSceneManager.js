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
    width: 16,
    height: 12,
    spawnTx: 7,
    spawnTy: 10,
    exitTx: 7,
    exitTy: 11,
    allowBuilding: false
  },
  cave_volcanic: {
    id: 'cave_volcanic',
    name: 'Caldeira Vulcânica',
    floorTile: 'tile_ground_basalt',
    wallTile: 'nature_rock_volcanic',
    width: 16,
    height: 12,
    spawnTx: 7,
    spawnTy: 10,
    exitTx: 7,
    exitTy: 11,
    allowBuilding: false
  },
  cave_storm: {
    id: 'cave_storm',
    name: 'Ruína Elétrica Subterrânea',
    floorTile: 'tile_ground_storm_stone',
    wallTile: 'tile_cliff_storm',
    width: 16,
    height: 12,
    spawnTx: 7,
    spawnTy: 10,
    exitTx: 7,
    exitTy: 11,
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
    const decor = {};
    const solid = {};
    const characters = {};

    for (let y = 0; y < tpl.height; y++) {
      for (let x = 0; x < tpl.width; x++) {
        const key = `${x},${y}`;
        let floor = tpl.floorTile;
        // Caverna Gelada: puzzle completo estilo Ice Path + câmara secreta do Gelo Eterno
        if (tpl.id === 'cave_glacial') {
          const isSecretRoom = (x >= 11 && x <= 14 && y >= 1 && y <= 2);
          floor = (y === 1 || y >= 9 || isSecretRoom) ? 'tile_ground_snow' : 'tile_ground_ice';
        }
        ground[key] = { tileId: floor, isRoot: true, rootX: x, rootY: y, rotation: 0, flipX: false };
        const isBorder = (x === 0 || y === 0 || x === tpl.width - 1 || y === tpl.height - 1);
        const isExitDoor = (x === tpl.exitTx && y === tpl.exitTy);
        if (isBorder && !isExitDoor) {
          solid[key] = { tileId: tpl.wallTile, isRoot: true, rootX: x, rootY: y, rotation: 0, flipX: false };
        }
      }
    }

    // Caverna dos Icebergs: Puzzle Ice Path 100% solucionável + Câmara Secreta atrás do Gelo Eterno
    // Solução: (7,9) -> N até (7,6) -> L até (11,6) -> N até (11,3) -> O até (4,3) -> N até neve (4,1)!
    if (tpl.id === 'cave_glacial') {
      const iceRocks = [
        [7, 5], [12, 6], [11, 2], [3, 3],
        [2, 7], [5, 7], [9, 7], [13, 4], [12, 2], [13, 2], [14, 2]
      ];
      for (const [rx, ry] of iceRocks) {
        solid[`${rx},${ry}`] = { tileId: 'nature_rock_ice', isRoot: true, rootX: rx, rootY: ry, rotation: 0, flipX: false };
      }
      // Parede de Gelo Eterno selando a câmara secreta (derretida por Ignis no backtracking do Ato 3!)
      solid['10,1'] = { tileId: 'struct_eternal_ice_wall', isRoot: true, rootX: 10, rootY: 1, rotation: 0, flipX: false };
      solid['10,2'] = { tileId: 'struct_eternal_ice_wall', isRoot: true, rootX: 10, rootY: 2, rotation: 0, flipX: false };

      // Ninho Glacial no destino do puzzle Ice Path + Baú Lendário na câmara secreta
      solid['5,1'] = { tileId: 'struct_dragon_nest_frost', isRoot: true, rootX: 5, rootY: 1, rotation: 0, flipX: false };
      solid['13,1'] = {
        tileId: 'struct_treasure_chest_rare', isRoot: true, rootX: 13, rootY: 1, rotation: 0, flipX: false,
        chestId: 'chest_glacial_eternal', rewardGold: 350, rewardItem: { id: 'celestial_essence', name: 'Essência Celestial', count: 2 }
      };
      decor['2,9'] = { tileId: 'prop_animated_campfire', isRoot: true, rootX: 2, rootY: 9, rotation: 0, flipX: false };
      solid['12,1'] = { tileId: 'struct_dragon_nest_abyss', isRoot: true, rootX: 12, rootY: 1, rotation: 0, flipX: false, eggOverride: 'dragon_water_abyss' };
    }

    // Caldeira Vulcânica: fosso de magma + 2 braseiros que solidificam a ponte central (ou Glacius/Arquimedes)
    if (tpl.id === 'cave_volcanic') {
      for (let y = 4; y <= 6; y++) {
        for (let x = 1; x <= 14; x++) {
          ground[`${x},${y}`] = { tileId: 'magma-animated', isRoot: true, rootX: x, rootY: y, rotation: 0, flipX: false };
        }
      }
      // Fendas de magma decorativas ao redor da sala
      for (const [mx, my] of [[2, 8], [3, 8], [12, 8], [13, 8], [5, 2], [10, 2]]) {
        ground[`${mx},${my}`] = { tileId: 'tile_ground_magma_cracks', isRoot: true, rootX: mx, rootY: my, rotation: 0, flipX: false };
      }
      // Braseiros do puzzle no salão sul (acender ambos com E ou Ignis cria a ponte de basalto em x=7..8, y=4..6)
      solid['4,8'] = { tileId: 'struct_magma_brazier', isRoot: true, rootX: 4, rootY: 8, rotation: 0, flipX: false, puzzleGroup: 'volcanic_caldera', lit: false };
      solid['11,8'] = { tileId: 'struct_magma_brazier', isRoot: true, rootX: 11, rootY: 8, rotation: 0, flipX: false, puzzleGroup: 'volcanic_caldera', lit: false };
      // Braseiros ornamentais no santuário norte
      solid['3,2'] = { tileId: 'struct_magma_brazier', isRoot: true, rootX: 3, rootY: 2, rotation: 0, flipX: false, lit: true };
      solid['12,2'] = { tileId: 'struct_magma_brazier', isRoot: true, rootX: 12, rootY: 2, rotation: 0, flipX: false, lit: true };
      // Ninho de Obsidiana + Baú da Forja Antiga no santuário norte
      solid['7,1'] = { tileId: 'struct_dragon_nest_magma', isRoot: true, rootX: 7, rootY: 1, rotation: 0, flipX: false };
      solid['10,1'] = {
        tileId: 'struct_treasure_chest_rare', isRoot: true, rootX: 10, rootY: 1, rotation: 0, flipX: false,
        chestId: 'chest_volcanic_forge', rewardGold: 300, rewardItem: { id: 'fire_stone', name: 'Pedra de Fogo', count: 3 }
      };
    }

    // Ruína Elétrica Subterrânea: 4 Pilares Condutivos abrem a barreira central do santuário de Volt
    if (tpl.id === 'cave_storm') {
      for (let x = 1; x <= 14; x++) {
        if (x === 7 || x === 8) {
          solid[`${x},4`] = { tileId: 'struct_thunder_pillar', isRoot: true, rootX: x, rootY: 4, rotation: 0, flipX: false, barrierGroup: 'storm_ruin' };
        } else {
          solid[`${x},4`] = { tileId: 'tile_cliff_storm', isRoot: true, rootX: x, rootY: 4, rotation: 0, flipX: false };
        }
      }
      // 4 Pilares Condutivos no salão sul (ativar todos com E ou Volt libera a barreira central!)
      for (const [px, py] of [[3, 8], [12, 8], [4, 6], [11, 6]]) {
        solid[`${px},${py}`] = { tileId: 'struct_thunder_pillar', isRoot: true, rootX: px, rootY: py, rotation: 0, flipX: false, puzzleGroup: 'storm_ruin', charged: false };
      }
      // Mosaico de pedra no centro do santuário norte
      for (let x = 5; x <= 10; x++) {
        ground[`${x},2`] = { tileId: 'tile_ground_stone_mosaic', isRoot: true, rootX: x, rootY: 2, rotation: 0, flipX: false };
      }
      // Ninho Elétrico + Baú da Tempestade no santuário norte
      solid['6,1'] = { tileId: 'struct_dragon_nest_generic', isRoot: true, rootX: 6, rootY: 1, rotation: 0, flipX: false, eggOverride: 'dragon_fly_storm' };
      solid['9,1'] = {
        tileId: 'struct_treasure_chest_rare', isRoot: true, rootX: 9, rootY: 1, rotation: 0, flipX: false,
        chestId: 'chest_storm_ruin', rewardGold: 400, rewardItem: { id: 'celestial_essence', name: 'Essência Celestial', count: 2 }
      };
    }

    return {
      version: 3,
      spawnPoint: { x: tpl.spawnTx * 64, y: tpl.spawnTy * 64 },
      layers: { ground, decor, solid, characters, overhead: {}, colliders: {} }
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

      // Desmonta automaticamente qualquer dragão ao entrar em interiores (garante puzzles justos sem voo)
      if (player.isMounted && player.dragonManager) {
        player.isMounted = false;
        player.dragonManager.mode = 'follow';
        player.dragonManager.flightAltitude = 0;
        player.dragonManager.targetFlightAltitude = 0;
      }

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
