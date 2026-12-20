/**
 * IndoorSceneManager.js - Takuna (Ilha Lua)
 * Gerencia transições suaves (fade-out / fade-in), Diorama 3D estilo Animal Crossing,
 * expansão modular de cômodos (Esquerda, Direita, Cima — Pequeno 6x6 -> Grande 10x8),
 * iluminação volumétrica (godrays nas janelas + luz solar na porta de saída),
 * e tendas personalizadas para cada NPC.
 */

export const WING_COSTS = {
  buildSmall: 250,   // Novo cômodo pequeno (6x6)
  expandFull: 400    // Expandir cômodo para tamanho completo (10x8)
};

export const INDOOR_TEMPLATES = {
  house: {
    id: 'house',
    name: 'Casa do Jogador',
    floorTile: 'tile_ground_wood_planks',
    wallTile: null, // Sem cercas! Colisão rígida pelas paredes do diorama
    isDiorama: true,
    dioramaTheme: 'house',
    width: 10,
    height: 8,
    originX: 12,
    originY: 10,
    spawnTx: 16,
    spawnTy: 15,
    exitTx: 16,
    exitTy: 17,
    exitWidth: 2,
    allowBuilding: true
  },
  tent_arquimedes: {
    id: 'tent_arquimedes',
    name: 'Tenda do Prof. Arquimedes',
    floorTile: 'tile_ground_wood_planks',
    wallTile: null,
    isDiorama: true,
    dioramaTheme: 'tent_scholar',
    width: 9,
    height: 7,
    originX: 0,
    originY: 0,
    spawnTx: 4,
    spawnTy: 5,
    exitTx: 4,
    exitTy: 6,
    exitWidth: 1,
    allowBuilding: false
  },
  tent_brutus: {
    id: 'tent_brutus',
    name: 'Tenda do Ferreiro Brutus',
    floorTile: 'tile_ground_basalt',
    wallTile: null,
    isDiorama: true,
    dioramaTheme: 'tent_forge',
    width: 9,
    height: 7,
    originX: 0,
    originY: 0,
    spawnTx: 4,
    spawnTy: 5,
    exitTx: 4,
    exitTy: 6,
    exitWidth: 1,
    allowBuilding: false
  },
  tent_ragnar: {
    id: 'tent_ragnar',
    name: 'Tenda do Caçador Ragnar',
    floorTile: 'tile_ground_wood_planks',
    wallTile: null,
    isDiorama: true,
    dioramaTheme: 'tent_hunter',
    width: 9,
    height: 7,
    originX: 0,
    originY: 0,
    spawnTx: 4,
    spawnTy: 5,
    exitTx: 4,
    exitTy: 6,
    exitWidth: 1,
    allowBuilding: false
  },
  tent_lyra: {
    id: 'tent_lyra',
    name: 'Tenda da Rastreadora Lyra',
    floorTile: 'tile_ground_wood_planks',
    wallTile: null,
    isDiorama: true,
    dioramaTheme: 'tent_nature',
    width: 9,
    height: 7,
    originX: 0,
    originY: 0,
    spawnTx: 4,
    spawnTy: 5,
    exitTx: 4,
    exitTy: 6,
    exitWidth: 1,
    allowBuilding: false
  },
  tent_adventurer: {
    id: 'tent_adventurer',
    name: 'Tenda de Acampamento',
    floorTile: 'tile_ground_wood_planks',
    wallTile: null,
    isDiorama: true,
    dioramaTheme: 'tent_scholar',
    width: 9,
    height: 7,
    originX: 0,
    originY: 0,
    spawnTx: 4,
    spawnTy: 5,
    exitTx: 4,
    exitTy: 6,
    exitWidth: 1,
    allowBuilding: true
  },
  player_tent: {
    id: 'player_tent',
    name: 'Sua Tenda',
    floorTile: 'tile_ground_wood_planks',
    wallTile: null,
    isDiorama: true,
    dioramaTheme: 'tent_scholar',
    width: 7,
    height: 5,
    originX: 0,
    originY: 0,
    spawnTx: 3,
    spawnTy: 3,
    exitTx: 3,
    exitTy: 4,
    exitWidth: 1,
    allowBuilding: true
  },
  player_tent_reinforced: {
    id: 'player_tent_reinforced',
    name: 'Sua Tenda Reforçada',
    floorTile: 'tile_ground_wood_planks',
    wallTile: null,
    isDiorama: true,
    dioramaTheme: 'tent_scholar',
    width: 8,
    height: 6,
    originX: 0,
    originY: 0,
    spawnTx: 3,
    spawnTy: 4,
    exitTx: 3,
    exitTy: 5,
    exitWidth: 1,
    allowBuilding: true
  },
  igloo_pingo: {
    id: 'igloo_pingo',
    name: 'Iglu do Pescador Pingo',
    floorTile: 'tile_ground_snow',
    wallTile: null,
    isDiorama: true,
    dioramaTheme: 'igloo_frost',
    width: 9,
    height: 7,
    originX: 0,
    originY: 0,
    spawnTx: 4,
    spawnTy: 5,
    exitTx: 4,
    exitTy: 6,
    exitWidth: 1,
    allowBuilding: false
  },
  igloo_vlad: {
    id: 'igloo_vlad',
    name: 'Iglu de Vlad',
    floorTile: 'tile_ground_snow',
    wallTile: null,
    isDiorama: true,
    dioramaTheme: 'igloo_twilight',
    width: 9,
    height: 7,
    originX: 0,
    originY: 0,
    spawnTx: 4,
    spawnTy: 5,
    exitTx: 4,
    exitTy: 6,
    exitWidth: 1,
    allowBuilding: false
  },
  igloo_carmilla: {
    id: 'igloo_carmilla',
    name: 'Iglu de Carmilla',
    floorTile: 'tile_ground_snow',
    wallTile: null,
    isDiorama: true,
    dioramaTheme: 'igloo_twilight',
    width: 9,
    height: 7,
    originX: 0,
    originY: 0,
    spawnTx: 4,
    spawnTy: 5,
    exitTx: 4,
    exitTy: 6,
    exitWidth: 1,
    allowBuilding: false
  },
  igloo_polar: {
    id: 'igloo_polar',
    name: 'Iglu Polar',
    floorTile: 'tile_ground_snow',
    wallTile: null,
    isDiorama: true,
    dioramaTheme: 'igloo_frost',
    width: 9,
    height: 7,
    originX: 0,
    originY: 0,
    spawnTx: 4,
    spawnTy: 5,
    exitTx: 4,
    exitTy: 6,
    exitWidth: 1,
    allowBuilding: false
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
    // Expansão modular por ala: 0 = não construído, 1 = cômodo pequeno (6x6), 2 = cômodo grande (10x8)
    this.houseWings = { left: 0, right: 0, north: 0 };

    // Estado de transição suave (fade-out -> troca de cena -> fade-in)
    this.transition = {
      active: false,
      phase: 'idle',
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

  getHouseRoomsLayout() {
    const rooms = [
      { id: 'main', label: 'Sala Principal', x0: 12, y0: 10, w: 10, h: 8 }
    ];
    const doorways = [];

    if (this.houseWings.left === 1) {
      rooms.push({ id: 'left', label: 'Ala Oeste', x0: 5, y0: 11, w: 6, h: 6 });
      doorways.push({ x: 11, y: 13 }, { x: 11, y: 14 });
    } else if (this.houseWings.left >= 2) {
      rooms.push({ id: 'left', label: 'Ala Oeste (Ampliada)', x0: 1, y0: 10, w: 10, h: 8 });
      doorways.push({ x: 11, y: 13 }, { x: 11, y: 14 });
    }

    if (this.houseWings.right === 1) {
      rooms.push({ id: 'right', label: 'Ala Leste', x0: 23, y0: 11, w: 6, h: 6 });
      doorways.push({ x: 22, y: 13 }, { x: 22, y: 14 });
    } else if (this.houseWings.right >= 2) {
      rooms.push({ id: 'right', label: 'Ala Leste (Ampliada)', x0: 23, y0: 10, w: 10, h: 8 });
      doorways.push({ x: 22, y: 13 }, { x: 22, y: 14 });
    }

    if (this.houseWings.north === 1) {
      rooms.push({ id: 'north', label: 'Ala Norte', x0: 14, y0: 3, w: 6, h: 6 });
      doorways.push({ x: 16, y: 9 }, { x: 17, y: 9 });
    } else if (this.houseWings.north >= 2) {
      rooms.push({ id: 'north', label: 'Ala Norte (Ampliada)', x0: 12, y0: 1, w: 10, h: 8 });
      doorways.push({ x: 16, y: 9 }, { x: 17, y: 9 });
    }

    return { rooms, doorways };
  }

  getActiveDioramaRooms() {
    if (!this.isIndoor || !this.activeSceneMeta?.isDiorama) return { rooms: [], doorways: [] };
    if (this.activeSceneId === 'house') {
      return this.getHouseRoomsLayout();
    }
    const tpl = this.activeSceneMeta;
    return {
      rooms: [{ id: tpl.id, label: tpl.name, x0: tpl.originX || 0, y0: tpl.originY || 0, w: tpl.width, h: tpl.height }],
      doorways: []
    };
  }

  isTileInsideWalkableDiorama(tx, ty) {
    const { rooms, doorways } = this.getActiveDioramaRooms();
    for (const r of rooms) {
      if (tx >= r.x0 && tx < r.x0 + r.w && ty >= r.y0 && ty < r.y0 + r.h) return true;
    }
    for (const d of doorways) {
      if (tx === d.x && ty === d.y) return true;
    }
    return false;
  }

  /**
   * Strict wall collision check for BOTH player and companion dragon inside diorama rooms!
   */
  isWorldPointBlockedByIndoorWall(worldX, worldY, tileSize = 64) {
    if (!this.isIndoor || !this.activeSceneMeta?.isDiorama) return false;
    const tx = Math.floor(worldX / tileSize);
    const ty = Math.floor(worldY / tileSize);
    return !this.isTileInsideWalkableDiorama(tx, ty);
  }

  canExpandAnyWing() {
    return this.houseWings.left < 2 || this.houseWings.right < 2 || this.houseWings.north < 2;
  }

  expandHouseWing(direction, tileMap, player, blocklySystem = null) {
    if (!['left', 'right', 'north'].includes(direction)) {
      return { success: false, reason: 'Direção inválida.' };
    }
    const curLevel = this.houseWings[direction] || 0;
    if (curLevel >= 2) {
      return { success: false, reason: 'Este cômodo já está no tamanho máximo!' };
    }
    const cost = curLevel === 0 ? WING_COSTS.buildSmall : WING_COSTS.expandFull;
    const gold = blocklySystem?.playerGold || 0;
    if (gold < cost) {
      return { success: false, reason: `Moedas insuficientes! Você precisa de ${cost} moedas.` };
    }
    if (blocklySystem) {
      blocklySystem.playerGold = Math.max(0, gold - cost);
    }

    // Preserve all player-placed furniture/decor from current house before rebuilding floor
    const prevJSON = (this.isIndoor && this.activeSceneId === 'house' && tileMap)
      ? tileMap.toJSON()
      : this.savedIndoorMaps.get('house');

    this.houseWings[direction] = curLevel + 1;
    this.savedIndoorMaps.delete('house');
    const expandedJSON = this.buildIndoorMapJSON('house');

    // Restore player furniture & strip any legacy fences
    if (prevJSON?.layers) {
      expandedJSON.layers.solid = {};
      expandedJSON.layers.decor = {};
      for (const layerName of ['solid', 'decor']) {
        for (const [k, cell] of Object.entries(prevJSON.layers[layerName] || {})) {
          if (!cell || cell.tileId === 'struct_fence_wood_segment') continue;
          expandedJSON.layers[layerName][k] = cell;
        }
      }
    }

    this.savedIndoorMaps.set('house', expandedJSON);
    if (this.isIndoor && this.activeSceneId === 'house' && tileMap) {
      tileMap.fromJSON(expandedJSON);
      tileMap.invalidateSpatialCaches();
    }

    const dirLabel = direction === 'left' ? 'Esquerda' : (direction === 'right' ? 'Direita' : 'Cima');
    const actionLabel = curLevel === 0
      ? `Novo cômodo (6×6) construído à ${dirLabel}!`
      : `Cômodo à ${dirLabel} ampliado para tamanho completo (10×8)!`;
    return { success: true, direction, newLevel: curLevel + 1, cost, message: actionLabel };
  }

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
    const tpl = INDOOR_TEMPLATES[sceneId] || INDOOR_TEMPLATES.house;
    if (this.savedIndoorMaps.has(tpl.id)) {
      const saved = this.savedIndoorMaps.get(tpl.id);
      // Clean any legacy fences out of saved house maps automatically!
      if (tpl.id === 'house' && saved?.layers?.solid) {
        for (const [k, c] of Object.entries(saved.layers.solid)) {
          if (c?.tileId === 'struct_fence_wood_segment') delete saved.layers.solid[k];
        }
      }
      return saved;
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

    if (tpl.id === 'house') {
      const { rooms, doorways } = this.getHouseRoomsLayout();
      for (const r of rooms) {
        for (let y = r.y0; y < r.y0 + r.h; y++) {
          for (let x = r.x0; x < r.x0 + r.w; x++) {
            ground[`${x},${y}`] = { tileId: tpl.floorTile, isRoot: true, rootX: x, rootY: y, rotation: 0, flipX: false };
          }
        }
      }
      for (const d of doorways) {
        ground[`${d.x},${d.y}`] = { tileId: tpl.floorTile, isRoot: true, rootX: d.x, rootY: d.y, rotation: 0, flipX: false };
      }

      // Cozy starter furniture inside the Main Room (ZERO fences!)
      place(decor, 16, 13, 'prop_round_rug', 2, 2);
      place(solid, 13, 10, 'prop_bed_straw', 1, 2);
      place(solid, 14, 10, 'prop_table_lamp', 1, 1);
      place(solid, 19, 10, 'prop_bookshelf_wood', 1, 2);
      place(solid, 20, 15, 'prop_indoor_plant', 1, 1);
    } else if (tpl.isDiorama) {
      // NPC Tents (no fences, cozy diorama walls!)
      for (let y = 0; y < tpl.height; y++) {
        for (let x = 0; x < tpl.width; x++) {
          ground[`${x},${y}`] = { tileId: tpl.floorTile, isRoot: true, rootX: x, rootY: y, rotation: 0, flipX: false };
        }
      }
      if (tpl.id === 'tent_arquimedes') {
        place(decor, 3, 3, 'prop_round_rug', 2, 2);
        place(solid, 1, 0, 'prop_bookshelf_wood', 1, 2);
        place(solid, 3, 0, 'prop_table_crafting', 2, 1);
        place(solid, 5, 1, 'prop_chair_wood', 1, 1);
        place(solid, 7, 0, 'prop_table_lamp', 1, 1);
        place(solid, 7, 4, 'prop_indoor_plant', 1, 1);
      } else if (tpl.id === 'tent_brutus') {
        place(solid, 3, 0, 'prop_fireplace_lit', 2, 2);
        place(solid, 1, 0, 'struct_magma_brazier', 1, 1);
        place(solid, 6, 0, 'prop_table_crafting', 2, 1);
        place(solid, 1, 4, 'prop_volcanic_barrel', 1, 1);
        place(solid, 7, 4, 'prop_volcanic_barrel', 1, 1);
      } else if (tpl.id === 'tent_ragnar') {
        place(solid, 1, 0, 'prop_bed_straw', 1, 2);
        place(solid, 6, 0, 'training_dummy_straw', 1, 1);
        place(solid, 4, 2, 'prop_dining_table', 2, 1);
        place(solid, 4, 3, 'prop_chair_wood', 1, 1);
        place(solid, 7, 4, 'prop_volcanic_barrel', 1, 1);
      } else if (tpl.id === 'tent_lyra') {
        place(decor, 3, 3, 'prop_round_rug', 2, 2);
        place(solid, 1, 0, 'prop_bed_straw', 1, 2);
        place(solid, 3, 0, 'prop_dining_table', 2, 1);
        place(solid, 6, 0, 'prop_garden_planter', 1, 1);
        place(solid, 7, 0, 'prop_indoor_plant', 1, 1);
        place(solid, 7, 4, 'prop_table_lamp', 1, 1);
      } else if (tpl.id === 'tent_adventurer') {
        place(decor, 3, 3, 'prop_round_rug', 2, 2);
        place(solid, 1, 0, 'prop_bed_straw', 1, 2);
        place(solid, 6, 0, 'prop_table_lamp', 1, 1);
      } else if (tpl.id === 'igloo_pingo') {
        place(decor, 3, 3, 'prop_round_rug', 2, 2);
        place(solid, 3, 0, 'prop_fireplace_lit', 2, 2);
        place(solid, 1, 0, 'prop_bed_straw', 1, 2);
        place(solid, 6, 0, 'prop_glacial_crate', 1, 1);
        place(solid, 7, 0, 'prop_glacial_crate', 1, 1);
        place(solid, 7, 4, 'prop_table_lamp', 1, 1);
      } else if (tpl.id === 'igloo_vlad') {
        place(decor, 3, 3, 'prop_round_rug', 2, 2);
        place(solid, 1, 0, 'prop_bookshelf_wood', 1, 2);
        place(solid, 3, 0, 'prop_bed_canopy', 2, 2);
        place(solid, 6, 0, 'prop_table_lamp', 1, 1);
        place(solid, 7, 4, 'prop_chair_wood', 1, 1);
      } else if (tpl.id === 'igloo_carmilla') {
        place(decor, 3, 3, 'prop_round_rug', 2, 2);
        place(solid, 1, 0, 'prop_wardrobe_wood', 1, 2);
        place(solid, 3, 0, 'prop_cozy_sofa', 2, 1);
        place(solid, 6, 0, 'prop_table_lamp', 1, 1);
        place(solid, 7, 0, 'prop_indoor_plant', 1, 1);
      } else if (tpl.id === 'igloo_polar') {
        place(decor, 3, 3, 'prop_round_rug', 2, 2);
        place(solid, 3, 0, 'prop_fireplace_lit', 2, 2);
        place(solid, 1, 0, 'prop_bed_straw', 1, 2);
        place(solid, 7, 0, 'prop_table_lamp', 1, 1);
      }
    } else {
      // Caves & Underwater scenes
      for (let y = 0; y < tpl.height; y++) {
        for (let x = 0; x < tpl.width; x++) {
          const key = `${x},${y}`;
          let floor = tpl.floorTile;
          if (tpl.id === 'cave_glacial') {
            const isSecretRoom = (x >= 11 && x <= 14 && y >= 1 && y <= 2);
            floor = (y === 1 || y >= 9 || isSecretRoom) ? 'tile_ground_snow' : 'tile_ground_ice';
          }
          ground[key] = { tileId: floor, isRoot: true, rootX: x, rootY: y, rotation: 0, flipX: false };
          const isBorder = (x === 0 || y === 0 || x === tpl.width - 1 || y === tpl.height - 1);
          const isExitDoor = (x === tpl.exitTx && y === tpl.exitTy);
          if (isBorder && !isExitDoor && tpl.wallTile) {
            solid[key] = { tileId: tpl.wallTile, isRoot: true, rootX: x, rootY: y, rotation: 0, flipX: false };
          }
        }
      }

      if (tpl.id === 'cave_glacial') {
        const iceRocks = [
          [7, 5], [12, 6], [11, 2], [3, 3],
          [2, 7], [5, 7], [9, 7], [13, 4], [12, 2], [13, 2], [14, 2]
        ];
        for (const [rx, ry] of iceRocks) {
          solid[`${rx},${ry}`] = { tileId: 'nature_rock_ice', isRoot: true, rootX: rx, rootY: ry, rotation: 0, flipX: false };
        }
        solid['10,1'] = { tileId: 'struct_eternal_ice_wall', isRoot: true, rootX: 10, rootY: 1, rotation: 0, flipX: false };
        solid['10,2'] = { tileId: 'struct_eternal_ice_wall', isRoot: true, rootX: 10, rootY: 2, rotation: 0, flipX: false };
        solid['5,1'] = { tileId: 'struct_dragon_nest_frost', isRoot: true, rootX: 5, rootY: 1, rotation: 0, flipX: false };
        solid['13,1'] = {
          tileId: 'struct_treasure_chest_rare', isRoot: true, rootX: 13, rootY: 1, rotation: 0, flipX: false,
          chestId: 'chest_glacial_eternal', rewardGold: 350, rewardItem: { id: 'celestial_essence', name: 'Essência Celestial', count: 2 }
        };
        decor['2,9'] = { tileId: 'prop_animated_campfire', isRoot: true, rootX: 2, rootY: 9, rotation: 0, flipX: false };
        solid['12,1'] = { tileId: 'struct_dragon_nest_abyss', isRoot: true, rootX: 12, rootY: 1, rotation: 0, flipX: false, eggOverride: 'dragon_water_abyss' };
      }

      if (tpl.id === 'cave_volcanic') {
        for (let y = 4; y <= 6; y++) {
          for (let x = 1; x <= 14; x++) {
            ground[`${x},${y}`] = { tileId: 'magma-animated', isRoot: true, rootX: x, rootY: y, rotation: 0, flipX: false };
          }
        }
        for (let y = 4; y <= 6; y++) {
          ground[`7,${y}`] = { tileId: 'tile_ground_magma_cracks', isRoot: true, rootX: 7, rootY: y, rotation: 0, flipX: false };
          ground[`8,${y}`] = { tileId: 'tile_ground_magma_cracks', isRoot: true, rootX: 8, rootY: y, rotation: 0, flipX: false };
        }
        solid['4,8'] = { tileId: 'struct_magma_brazier', isRoot: true, rootX: 4, rootY: 8, rotation: 0, flipX: false, puzzleGroup: 'volcanic_caldera', lit: false };
        solid['11,8'] = { tileId: 'struct_magma_brazier', isRoot: true, rootX: 11, rootY: 8, rotation: 0, flipX: false, puzzleGroup: 'volcanic_caldera', lit: false };
        solid['3,2'] = { tileId: 'struct_magma_brazier', isRoot: true, rootX: 3, rootY: 2, rotation: 0, flipX: false, lit: true };
        solid['12,2'] = { tileId: 'struct_magma_brazier', isRoot: true, rootX: 12, rootY: 2, rotation: 0, flipX: false, lit: true };
        solid['7,2'] = { tileId: 'struct_dragon_nest_magma', isRoot: true, rootX: 7, rootY: 2, rotation: 0, flipX: false };
        solid['13,2'] = {
          tileId: 'struct_treasure_chest_rare', isRoot: true, rootX: 13, rootY: 2, rotation: 0, flipX: false,
          chestId: 'chest_volcanic_caldera', rewardGold: 420, rewardItem: { id: 'fire_stone', name: 'Pedra de Fogo', count: 3 }
        };
      }

      if (tpl.id === 'cave_storm') {
        solid['4,7'] = { tileId: 'struct_thunder_pillar', isRoot: true, rootX: 4, rootY: 7, rotation: 0, flipX: false, puzzleGroup: 'storm_ruins', charged: false };
        solid['11,7'] = { tileId: 'struct_thunder_pillar', isRoot: true, rootX: 11, rootY: 7, rotation: 0, flipX: false, puzzleGroup: 'storm_ruins', charged: false };
        solid['7,5'] = { tileId: 'struct_thunder_pillar', isRoot: true, rootX: 7, rootY: 5, rotation: 0, flipX: false, puzzleGroup: 'storm_ruins', charged: false };
        for (let x = 6; x <= 9; x++) {
          solid[`${x},3`] = { tileId: 'tile_cliff_storm', isRoot: true, rootX: x, rootY: 3, rotation: 0, flipX: false, stormGate: true };
        }
        solid['7,1'] = { tileId: 'struct_dragon_nest_generic', isRoot: true, rootX: 7, rootY: 1, rotation: 0, flipX: false, eggOverride: 'dragon_fly_storm' };
        solid['13,1'] = {
          tileId: 'struct_treasure_chest_rare', isRoot: true, rootX: 13, rootY: 1, rotation: 0, flipX: false,
          chestId: 'chest_storm_ruins', rewardGold: 500, rewardItem: { id: 'celestial_essence', name: 'Essência Celestial', count: 3 }
        };
      }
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

      // Desmonta automaticamente qualquer dragão ao entrar em interiores
      if (player.isMounted && player.dragonManager) {
        player.isMounted = false;
        player.dragonManager.mode = 'follow';
        player.dragonManager.flightAltitude = 0;
        player.dragonManager.targetFlightAltitude = 0;
      }

      const ts = tileMap.tileSize || 64;
      player.x = tpl.spawnTx * ts;
      player.y = tpl.spawnTy * ts;

      // Posiciona o dragão companheiro dentro da sala junto ao jogador
      if (player.dragonManager) {
        player.dragonManager.x = player.x - 42;
        player.dragonManager.y = player.y - 12;
      }

      this.isIndoor = true;
      this.activeSceneId = tpl.id;
      this.activeSceneMeta = tpl;

      if (typeof onEntered === 'function') onEntered(tpl);
    });
  }

  exitIndoor(tileMap, player, onExited = null) {
    if (!this.isIndoor || !tileMap || !player) return false;

    return this.playFadeTransition(() => {
      if (this.activeSceneId) {
        this.savedIndoorMaps.set(this.activeSceneId, tileMap.toJSON());
      }

      if (this.savedOverworldJSON) {
        tileMap.fromJSON(this.savedOverworldJSON);
        tileMap.invalidateSpatialCaches();
      }
      if (this.savedReturnPos) {
        player.x = this.savedReturnPos.x;
        player.y = this.savedReturnPos.y + 36;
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
    const ty = Math.floor((player.y + 54) / tileSize);
    const ew = this.activeSceneMeta.exitWidth || 1;
    const inExitX = tx >= this.activeSceneMeta.exitTx && tx < this.activeSceneMeta.exitTx + ew;
    return inExitX && ty >= this.activeSceneMeta.exitTy;
  }

  exportSavedIndoors() {
    const out = { __houseSchemaV2: true, __houseWings: { ...this.houseWings } };
    for (const [id, json] of this.savedIndoorMaps.entries()) {
      out[id] = json;
    }
    return out;
  }

  importSavedIndoors(data) {
    if (!data || typeof data !== 'object') return;
    // Automatically migrate legacy single-room/fenced houses (v1) to the new multi-room Diorama default (without expansion)
    if (!data.__houseSchemaV2) {
      this.houseWings = { left: 0, right: 0, north: 0 };
      this.savedIndoorMaps.clear();
      for (const [id, json] of Object.entries(data)) {
        if (id.startsWith('__') || id === 'house') continue;
        this.savedIndoorMaps.set(id, json);
      }
      return;
    }
    if (data.__houseWings && typeof data.__houseWings === 'object') {
      this.houseWings = {
        left: Math.max(0, Math.min(2, Number(data.__houseWings.left || 0))),
        right: Math.max(0, Math.min(2, Number(data.__houseWings.right || 0))),
        north: Math.max(0, Math.min(2, Number(data.__houseWings.north || 0)))
      };
    } else {
      this.houseWings = { left: 0, right: 0, north: 0 };
    }
    this.savedIndoorMaps.clear();
    for (const [id, json] of Object.entries(data)) {
      if (id.startsWith('__')) continue;
      this.savedIndoorMaps.set(id, json);
    }
  }

  /**
   * Renders Animal Crossing-style 3D Diorama back walls, windows, and cutaway borders
   * for EVERY room in the house (Main Room + Left/Right/North Wings) or NPC Tent!
   */
  renderDioramaWalls(ctx, tileSize = 64) {
    if (!this.isIndoor || !this.activeSceneMeta?.isDiorama) return;
    const tpl = this.activeSceneMeta;
    const { rooms, doorways } = this.getActiveDioramaRooms();
    const wallH = 104;

    const themes = {
      house: { wall: '#fdf6e3', stripe: '#f5ead0', wainscot: '#c77341', trim: '#713c38', curtain: '#19c8b9', curtainDark: '#0f8e83' },
      tent_scholar: { wall: '#f7ecd4', stripe: '#ebd9b5', wainscot: '#a86034', trim: '#5c3c26', curtain: '#d97706', curtainDark: '#92400e' },
      tent_forge: { wall: '#d6cbc0', stripe: '#c4b5a6', wainscot: '#52667d', trim: '#3c5063', curtain: '#ea580c', curtainDark: '#9a3412' },
      tent_hunter: { wall: '#efe2c6', stripe: '#e0ceab', wainscot: '#8f5232', trim: '#5c3c26', curtain: '#db5b58', curtainDark: '#991b1b' },
      tent_nature: { wall: '#eef7ec', stripe: '#dcecd8', wainscot: '#99603a', trim: '#2a7243', curtain: '#45a853', curtainDark: '#214b34' },
      igloo_frost: { wall: '#e0f2fe', stripe: '#bae6fd', wainscot: '#7dd3fc', trim: '#0284c7', curtain: '#38bdf8', curtainDark: '#0369a1' },
      igloo_twilight: { wall: '#e0e7ff', stripe: '#c7d2fe', wainscot: '#6366f1', trim: '#312e81', curtain: '#a855f7', curtainDark: '#581c87' }
    };
    const th = themes[tpl.dioramaTheme] || themes.house;

    ctx.save();
    // Draw each room box (North wing first so Main Room's back wall overlaps cleanly!)
    const sortedRooms = [...rooms].sort((a, b) => a.y0 - b.y0);
    for (const r of sortedRooms) {
      const rx = r.x0 * tileSize;
      const ry = r.y0 * tileSize;
      const rw = r.w * tileSize;
      const rh = r.h * tileSize;

      // Floating diorama shadow
      ctx.fillStyle = 'rgba(12, 8, 6, 0.45)';
      ctx.beginPath();
      ctx.roundRect(rx - 10, ry - wallH + 10, rw + 20, rh + wallH + 12, 14);
      ctx.fill();

      // North Back Wall
      ctx.fillStyle = th.wall;
      ctx.fillRect(rx, ry - wallH, rw, wallH);

      // Subtle vertical wallpaper stripes
      ctx.fillStyle = th.stripe;
      for (let sx = rx; sx < rx + rw; sx += 32) {
        ctx.fillRect(sx, ry - wallH, 14, wallH - 28);
      }

      // Wainscoting & crown trim
      ctx.fillStyle = th.wainscot;
      ctx.fillRect(rx, ry - 28, rw, 28);
      ctx.fillStyle = th.trim;
      ctx.fillRect(rx, ry - 31, rw, 4);
      ctx.fillRect(rx, ry - wallH, rw, 8);

      // Framed sunlit windows on the back wall (skip center if North doorway opens there!)
      if (tpl.dioramaTheme === 'house') {
        const hasNorthDoorHere = r.id === 'main' && this.houseWings.north > 0;
        const winPositions = r.w >= 10
          ? [rx + rw * 0.24, rx + rw * 0.76]
          : [rx + rw * 0.5];
        for (const wx of winPositions) {
          if (hasNorthDoorHere && Math.abs(wx - (rx + rw * 0.5)) < 80) continue;
          const ww = 64, wh = 46;
          const x0 = wx - ww / 2, y0 = ry - wallH + 20;
          ctx.fillStyle = '#bae6fd';
          ctx.fillRect(x0, y0, ww, wh);
          ctx.fillStyle = '#e0f2fe';
          ctx.fillRect(x0 + 4, y0 + 4, ww - 8, wh * 0.45);
          ctx.strokeStyle = th.trim;
          ctx.lineWidth = 4;
          ctx.strokeRect(x0, y0, ww, wh);
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(wx, y0); ctx.lineTo(wx, y0 + wh);
          ctx.moveTo(x0, y0 + wh / 2); ctx.lineTo(x0 + ww, y0 + wh / 2);
          ctx.stroke();
          ctx.fillStyle = th.curtain;
          ctx.strokeStyle = th.curtainDark;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(x0 - 8, y0 - 4, 14, wh + 8, 5);
          ctx.roundRect(x0 + ww - 6, y0 - 4, 14, wh + 8, 5);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Cutaway wooden border frame around this room
      ctx.strokeStyle = th.trim;
      ctx.lineWidth = 8;
      ctx.strokeRect(rx - 4, ry - wallH - 4, rw + 8, rh + wallH + 8);
    }

    // Draw clean wooden archway thresholds on all active doorways between rooms
    for (const d of doorways) {
      const dx = d.x * tileSize;
      const dy = d.y * tileSize;
      ctx.fillStyle = '#995334';
      ctx.fillRect(dx, dy, tileSize, tileSize);
      ctx.strokeStyle = th.trim;
      ctx.lineWidth = 3;
      ctx.strokeRect(dx + 2, dy + 2, tileSize - 4, tileSize - 4);
    }
    ctx.restore();
  }

  /**
   * Volumetric Golden Godrays from Back-Wall Windows + Warm Outside Sunlight Spilling Through the Exit Door!
   * Rendered in world space AFTER floor & furniture.
   */
  renderIndoorLightingOverlay(ctx, tileSize = 64) {
    if (!this.isIndoor || !this.activeSceneMeta?.isDiorama) return;
    const tpl = this.activeSceneMeta;
    const { rooms } = this.getActiveDioramaRooms();
    const wallH = 104;
    const t = performance.now() * 0.001;

    ctx.save();
    // 1. Diagonal volumetric godrays from every house window!
    if (tpl.dioramaTheme === 'house') {
      for (const r of rooms) {
        const rx = r.x0 * tileSize;
        const ry = r.y0 * tileSize;
        const rw = r.w * tileSize;
        const winPositions = r.w >= 10
          ? [rx + rw * 0.24, rx + rw * 0.76]
          : [rx + rw * 0.5];

        for (let wi = 0; wi < winPositions.length; wi++) {
          const wx = winPositions[wi];
          const topY = ry - wallH + 22;
          const beamLen = 190;
          const slant = 42;
          const pulse = 0.88 + 0.12 * Math.sin(t * 1.4 + wi * 1.7);

          const grad = ctx.createLinearGradient(wx, topY, wx + slant, topY + beamLen);
          grad.addColorStop(0, `rgba(254, 249, 195, ${(0.28 * pulse).toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(253, 224, 71, ${(0.14 * pulse).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(254, 249, 195, 0)');

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(wx - 30, topY);
          ctx.lineTo(wx + 30, topY);
          ctx.lineTo(wx + 54 + slant, topY + beamLen);
          ctx.lineTo(wx - 22 + slant, topY + beamLen);
          ctx.closePath();
          ctx.fill();

          // Soft sunlit dust motes drifting inside the godray
          ctx.fillStyle = 'rgba(255, 253, 230, 0.55)';
          for (let m = 0; m < 4; m++) {
            const prog = ((t * 0.14 + m * 0.25 + wi * 0.3) % 1);
            const mx = wx - 12 + prog * (slant + 24) + Math.sin(t * 1.8 + m * 2) * 8;
            const my = topY + 26 + prog * (beamLen - 40);
            ctx.beginPath();
            ctx.arc(mx, my, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    // 2. Warm Outside Sunlight Spilling Through the Main Room's Exit Doorway!
    const ew = (tpl.exitWidth || 1) * tileSize;
    const ex = tpl.exitTx * tileSize;
    const ey = (tpl.exitTy + 1) * tileSize; // South wall threshold edge
    const sunPulse = 0.88 + 0.12 * Math.sin(t * 2.1);

    const doorGrad = ctx.createLinearGradient(ex + ew / 2, ey, ex + ew / 2, ey - 108);
    doorGrad.addColorStop(0, `rgba(255, 251, 210, ${(0.72 * sunPulse).toFixed(3)})`);
    doorGrad.addColorStop(0.38, `rgba(253, 230, 138, ${(0.36 * sunPulse).toFixed(3)})`);
    doorGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');

    ctx.fillStyle = doorGrad;
    ctx.beginPath();
    ctx.moveTo(ex + 6, ey);
    ctx.lineTo(ex + ew - 6, ey);
    ctx.lineTo(ex + ew + 22, ey - 105);
    ctx.lineTo(ex - 22, ey - 105);
    ctx.closePath();
    ctx.fill();

    // Bright sunlit threshold strip right at the open doorway edge
    ctx.fillStyle = `rgba(255, 253, 232, ${(0.88 * sunPulse).toFixed(3)})`;
    ctx.beginPath();
    ctx.roundRect(ex + 8, ey - 10, ew - 16, 10, 4);
    ctx.fill();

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
      ctx.font = '800 22px "Nunito", "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.transition.message, viewportW / 2, viewportH / 2);
    }
    ctx.restore();
  }
}

export default IndoorSceneManager;
