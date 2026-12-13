/**
 * IndoorSceneManager.js - Takuna (Ilha Lua)
 * Gerencia transições suaves de tela (fade-out / fade-in) exclusivamente para áreas
 * indoor (interior de casas, cavernas e fundo do mar) e eventos de transição completa
 * (como o desmaio do jogador retornando ao spawn da Ilha Lua).
 */

export const HOUSE_EXPANSION_TIERS = [
  { level: 1, name: 'Casa do Jogador', width: 10, height: 8, cost: 0 },
  { level: 2, name: 'Casa Ampliada', width: 14, height: 10, cost: 250 },
  { level: 3, name: 'Mansão da Ilha Lua', width: 18, height: 12, cost: 600 }
];

export const INDOOR_TEMPLATES = {
  house: {
    id: 'house',
    name: 'Casa do Jogador',
    floorTile: 'tile_ground_wood_planks',
    wallTile: 'struct_fence_wood_segment',
    isDiorama: true,
    dioramaTheme: 'house',
    width: 10,
    height: 8,
    spawnTx: 5,
    spawnTy: 6,
    exitTx: 5,
    exitTy: 7,
    allowBuilding: true
  },
  tent_arquimedes: {
    id: 'tent_arquimedes',
    name: 'Tenda do Prof. Arquimedes',
    floorTile: 'tile_ground_wood_planks',
    wallTile: 'struct_fence_wood_segment',
    isDiorama: true,
    dioramaTheme: 'tent_scholar',
    width: 9,
    height: 7,
    spawnTx: 4,
    spawnTy: 5,
    exitTx: 4,
    exitTy: 6,
    allowBuilding: false
  },
  tent_brutus: {
    id: 'tent_brutus',
    name: 'Tenda do Ferreiro Brutus',
    floorTile: 'tile_ground_basalt',
    wallTile: 'nature_rock_volcanic',
    isDiorama: true,
    dioramaTheme: 'tent_forge',
    width: 9,
    height: 7,
    spawnTx: 4,
    spawnTy: 5,
    exitTx: 4,
    exitTy: 6,
    allowBuilding: false
  },
  tent_ragnar: {
    id: 'tent_ragnar',
    name: 'Tenda do Caçador Ragnar',
    floorTile: 'tile_ground_wood_planks',
    wallTile: 'struct_fence_wood_segment',
    isDiorama: true,
    dioramaTheme: 'tent_hunter',
    width: 9,
    height: 7,
    spawnTx: 4,
    spawnTy: 5,
    exitTx: 4,
    exitTy: 6,
    allowBuilding: false
  },
  tent_lyra: {
    id: 'tent_lyra',
    name: 'Tenda da Rastreadora Lyra',
    floorTile: 'tile_ground_wood_planks',
    wallTile: 'struct_fence_wood_segment',
    isDiorama: true,
    dioramaTheme: 'tent_nature',
    width: 9,
    height: 7,
    spawnTx: 4,
    spawnTy: 5,
    exitTx: 4,
    exitTy: 6,
    allowBuilding: false
  },
  tent_adventurer: {
    id: 'tent_adventurer',
    name: 'Tenda de Acampamento',
    floorTile: 'tile_ground_wood_planks',
    wallTile: 'struct_fence_wood_segment',
    isDiorama: true,
    dioramaTheme: 'tent_scholar',
    width: 9,
    height: 7,
    spawnTx: 4,
    spawnTy: 5,
    exitTx: 4,
    exitTy: 6,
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
    this.houseRoomLevel = 1;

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

  getHouseTierMeta(level = this.houseRoomLevel) {
    return HOUSE_EXPANSION_TIERS.find(t => t.level === level) || HOUSE_EXPANSION_TIERS[0];
  }

  getNextHouseExpansion() {
    return HOUSE_EXPANSION_TIERS.find(t => t.level === this.houseRoomLevel + 1) || null;
  }

  getEffectiveTemplate(sceneId) {
    const base = INDOOR_TEMPLATES[sceneId] || INDOOR_TEMPLATES.house;
    if (base.id !== 'house') return base;
    const tier = this.getHouseTierMeta(this.houseRoomLevel);
    return {
      ...base,
      name: tier.name,
      width: tier.width,
      height: tier.height,
      spawnTx: Math.floor(tier.width / 2),
      spawnTy: tier.height - 2,
      exitTx: Math.floor(tier.width / 2),
      exitTy: tier.height - 1
    };
  }

  expandHouse(tileMap, player, blocklySystem = null) {
    const next = this.getNextHouseExpansion();
    if (!next) return { success: false, reason: 'Sua casa já está no tamanho máximo (Mansão)!' };
    const gold = blocklySystem?.playerGold || 0;
    if (gold < next.cost) {
      return { success: false, reason: `Moedas insuficientes! Expandir para ${next.name} custa ${next.cost} moedas.` };
    }
    if (blocklySystem) {
      blocklySystem.playerGold = Math.max(0, gold - next.cost);
    }

    const prevJSON = (this.isIndoor && this.activeSceneId === 'house' && tileMap)
      ? tileMap.toJSON()
      : this.savedIndoorMaps.get('house');

    const prevTier = this.getHouseTierMeta(this.houseRoomLevel);
    this.houseRoomLevel = next.level;
    const newTpl = this.getEffectiveTemplate('house');
    this.savedIndoorMaps.delete('house');
    const expandedJSON = this.buildIndoorMapJSON('house');

    if (prevJSON?.layers) {
      const copyLayer = (layerName) => {
        const src = prevJSON.layers[layerName] || {};
        const dst = expandedJSON.layers[layerName] || {};
        for (const [k, cell] of Object.entries(src)) {
          const [x, y] = k.split(',').map(Number);
          if (x <= 0 || y <= 0 || x >= prevTier.width - 1 || y >= prevTier.height - 1) continue;
          if (!cell || cell.tileId === prevTier.wallTile) continue;
          dst[k] = cell;
        }
      };
      expandedJSON.layers.solid = Object.fromEntries(
        Object.entries(expandedJSON.layers.solid).filter(([k]) => {
          const [x, y] = k.split(',').map(Number);
          return x === 0 || y === 0 || x === newTpl.width - 1 || y === newTpl.height - 1;
        })
      );
      expandedJSON.layers.decor = {};
      copyLayer('solid');
      copyLayer('decor');
    }

    this.savedIndoorMaps.set('house', expandedJSON);
    if (this.isIndoor && this.activeSceneId === 'house' && tileMap) {
      tileMap.fromJSON(expandedJSON);
      tileMap.invalidateSpatialCaches();
      this.activeSceneMeta = newTpl;
      if (player) {
        player.x = Math.min(player.x, (newTpl.width - 2) * 64);
        player.y = Math.min(player.y, (newTpl.height - 2) * 64);
      }
    }
    return { success: true, tier: next, message: `Parabéns! Sua casa foi expandida para ${next.name} (${next.width}×${next.height})!` };
  }

  buildIndoorMapJSON(sceneId) {
    const tpl = this.getEffectiveTemplate(sceneId);
    if (this.savedIndoorMaps.has(tpl.id)) {
      return this.savedIndoorMaps.get(tpl.id);
    }

    const ground = {};
    const decor = {};
    const solid = {};
    const characters = {};

    const place = (layer, x, y, tileId, w = 1, h = 1) => {
      for (let oy = 0; oy < h; oy++) {
        for (let ox = 0; ox < w; ox++) {
          layer[`${x + ox},${y + oy}`] = {
            tileId, isRoot: ox === 0 && oy === 0, rootX: x, rootY: y, rotation: 0, flipX: false
          };
        }
      }
    };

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

    // Starter cozy furniture inside Player's House (all movable/customizable!)
    if (tpl.id === 'house') {
      place(decor, 4, 3, 'prop_round_rug', 2, 2);
      place(solid, 1, 1, 'prop_bed_straw', 1, 2);
      place(solid, 2, 1, 'prop_table_lamp', 1, 1);
      place(solid, 7, 1, 'prop_bookshelf_wood', 1, 2);
      place(solid, 8, 5, 'prop_indoor_plant', 1, 1);
    }

    // Personalized NPC Tent Interiors!
    if (tpl.id === 'tent_arquimedes') {
      place(decor, 3, 3, 'prop_round_rug', 2, 2);
      place(solid, 1, 1, 'prop_bookshelf_wood', 1, 2);
      place(solid, 3, 1, 'prop_table_crafting', 2, 1);
      place(solid, 5, 2, 'prop_chair_wood', 1, 1);
      place(solid, 7, 1, 'prop_table_lamp', 1, 1);
      place(solid, 7, 4, 'prop_indoor_plant', 1, 1);
    } else if (tpl.id === 'tent_brutus') {
      place(solid, 3, 1, 'prop_fireplace_lit', 2, 2);
      place(solid, 1, 1, 'struct_magma_brazier', 1, 1);
      place(solid, 6, 1, 'prop_table_crafting', 2, 1);
      place(solid, 1, 4, 'prop_volcanic_barrel', 1, 1);
      place(solid, 7, 4, 'prop_volcanic_barrel', 1, 1);
    } else if (tpl.id === 'tent_ragnar') {
      place(solid, 1, 1, 'prop_bed_straw', 1, 2);
      place(solid, 6, 1, 'training_dummy_straw', 1, 1);
      place(solid, 4, 2, 'prop_dining_table', 2, 1);
      place(solid, 4, 3, 'prop_chair_wood', 1, 1);
      place(solid, 7, 4, 'prop_volcanic_barrel', 1, 1);
    } else if (tpl.id === 'tent_lyra') {
      place(decor, 3, 3, 'prop_round_rug', 2, 2);
      place(solid, 1, 1, 'prop_bed_straw', 1, 2);
      place(solid, 3, 1, 'prop_dining_table', 2, 1);
      place(solid, 6, 1, 'prop_garden_planter', 1, 1);
      place(solid, 7, 1, 'prop_indoor_plant', 1, 1);
      place(solid, 7, 4, 'prop_table_lamp', 1, 1);
    } else if (tpl.id === 'tent_adventurer') {
      place(decor, 3, 3, 'prop_round_rug', 2, 2);
      place(solid, 1, 1, 'prop_bed_straw', 1, 2);
      place(solid, 6, 1, 'prop_table_lamp', 1, 1);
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
    const tpl = this.getEffectiveTemplate(sceneId);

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
    const out = { __houseRoomLevel: this.houseRoomLevel };
    for (const [id, json] of this.savedIndoorMaps.entries()) {
      out[id] = json;
    }
    return out;
  }

  importSavedIndoors(data) {
    if (!data || typeof data !== 'object') return;
    if (typeof data.__houseRoomLevel === 'number') {
      this.houseRoomLevel = Math.max(1, Math.min(3, data.__houseRoomLevel));
    }
    this.savedIndoorMaps.clear();
    for (const [id, json] of Object.entries(data)) {
      if (id === '__houseRoomLevel') continue;
      this.savedIndoorMaps.set(id, json);
    }
  }

  /**
   * Renders Animal Crossing-style 3D Diorama walls (back plaster/canvas wall, wainscoting,
   * windows with curtains, cutaway wooden rim, and exit doormat) in world space!
   */
  renderDioramaWalls(ctx, tileSize = 64) {
    if (!this.isIndoor || !this.activeSceneMeta?.isDiorama) return;
    const tpl = this.activeSceneMeta;
    const wPx = tpl.width * tileSize;
    const hPx = tpl.height * tileSize;
    const wallH = 112;

    const themes = {
      house: { wall: '#fdf6e3', stripe: '#f5ead0', wainscot: '#c77341', trim: '#713c38', curtain: '#19c8b9', curtainDark: '#0f8e83' },
      tent_scholar: { wall: '#f7ecd4', stripe: '#ebd9b5', wainscot: '#a86034', trim: '#5c3c26', curtain: '#d97706', curtainDark: '#92400e' },
      tent_forge: { wall: '#d6cbc0', stripe: '#c4b5a6', wainscot: '#52667d', trim: '#3c5063', curtain: '#ea580c', curtainDark: '#9a3412' },
      tent_hunter: { wall: '#efe2c6', stripe: '#e0ceab', wainscot: '#8f5232', trim: '#5c3c26', curtain: '#db5b58', curtainDark: '#991b1b' },
      tent_nature: { wall: '#eef7ec', stripe: '#dcecd8', wainscot: '#99603a', trim: '#2a7243', curtain: '#45a853', curtainDark: '#214b34' }
    };
    const th = themes[tpl.dioramaTheme] || themes.house;

    ctx.save();
    // 1. Cozy floating diorama drop shadow beneath the entire room box
    ctx.fillStyle = 'rgba(15, 10, 8, 0.42)';
    ctx.beginPath();
    ctx.roundRect(-14, -wallH + 14, wPx + 28, hPx + wallH + 14, 18);
    ctx.fill();

    // 2. North Back Wall (full diorama elevation)
    ctx.fillStyle = th.wall;
    ctx.fillRect(0, -wallH, wPx, wallH);

    // Subtle vertical wallpaper stripes or tent canvas ribs
    ctx.fillStyle = th.stripe;
    for (let sx = 0; sx < wPx; sx += 32) {
      ctx.fillRect(sx, -wallH, 14, wallH - 28);
    }

    // Wooden wainscoting along bottom of back wall
    ctx.fillStyle = th.wainscot;
    ctx.fillRect(0, -30, wPx, 30);
    ctx.fillStyle = th.trim;
    ctx.fillRect(0, -33, wPx, 4);
    ctx.fillRect(0, -wallH, wPx, 8);

    // Cozy framed windows on the back wall (house gets 2-3 sunlit windows)
    if (tpl.dioramaTheme === 'house') {
      const winPositions = tpl.width >= 14 ? [wPx * 0.22, wPx * 0.5, wPx * 0.78] : [wPx * 0.28, wPx * 0.72];
      for (const wx of winPositions) {
        const ww = 66, wh = 48;
        const x0 = wx - ww / 2, y0 = -wallH + 22;
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(x0, y0, ww, wh);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(x0 + 4, y0 + 4, ww - 8, wh * 0.45);
        ctx.strokeStyle = th.trim;
        ctx.lineWidth = 4;
        ctx.strokeRect(x0, y0, ww, wh);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(wx, y0); ctx.lineTo(wx, y0 + wh);
        ctx.moveTo(x0, y0 + wh / 2); ctx.lineTo(x0 + ww, y0 + wh / 2);
        ctx.stroke();
        ctx.fillStyle = th.curtain;
        ctx.strokeStyle = th.curtainDark;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(x0 - 8, y0 - 4, 15, wh + 8, 5);
        ctx.roundRect(x0 + ww - 7, y0 - 4, 15, wh + 8, 5);
        ctx.fill();
        ctx.stroke();
      }
    }

    // 3. Outer 3D Diorama Wooden Cutaway Border Frame around the whole room
    ctx.strokeStyle = th.trim;
    ctx.lineWidth = 8;
    ctx.strokeRect(-4, -wallH - 4, wPx + 8, hPx + wallH + 8);

    // 4. Cozy Welcome Exit Doormat at (exitTx, exitTy)
    const ex = tpl.exitTx * tileSize;
    const ey = tpl.exitTy * tileSize;
    ctx.fillStyle = '#db5b58';
    ctx.strokeStyle = '#713c38';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(ex + 6, ey + 14, tileSize - 12, tileSize - 24, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fdfbf7';
    ctx.font = '800 10px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SAÍDA', ex + tileSize / 2, ey + tileSize / 2 + 2);
    ctx.restore();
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
