#!/usr/bin/env node
/**
 * buildElementalIslands.mjs
 * Reconstrói de forma determinística as 3 ilhas elementais (Glacial, Vulcânica e Tempestade)
 * em src/data/defaultWorldMap.json (e sincroniza server/data/global_world_map.json),
 * preservando 100% intacta a Ilha Lua e todo o oceano fora das 3 regiões.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DEFAULT_MAP_PATH = path.join(ROOT, 'src/data/defaultWorldMap.json');
const SERVER_MAP_PATH = path.join(ROOT, 'server/data/global_world_map.json');
const MANIFEST_PATH = path.join(ROOT, 'assets/ilha-lua/manifesto.json');

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));

// Mapa tileId -> [gridW, gridH]
const TILE_SIZES = new Map();
for (const entry of Object.values(manifest)) {
  if (!entry?.cenario) continue;
  for (const v of entry.cenario) {
    TILE_SIZES.set(v.variante, v.grade || [1, 1]);
  }
}

const REGIONS = {
  ilha_glacial: { minX: -8, maxX: 74, minY: 46, maxY: 120 },
  ilha_vulcanica: { minX: -112, maxX: -24, minY: -44, maxY: 34 },
  ilha_tempestade: { minX: 94, maxX: 152, minY: -28, maxY: 22 }
};

function keyOf(x, y) {
  return `${x},${y}`;
}

function inRect(x, y, r) {
  return x >= r.minX && x <= r.maxX && y >= r.minY && y <= r.maxY;
}

function clearRegion(layers, region) {
  for (const layerName of Object.keys(layers)) {
    const layer = layers[layerName];
    if (!layer || typeof layer !== 'object') continue;
    for (const k of Object.keys(layer)) {
      const [x, y] = k.split(',').map(Number);
      if (inRect(x, y, region)) {
        delete layer[k];
      }
    }
  }
}

function setCell(layers, layerName, x, y, tileId, opts = {}) {
  const [gw, gh] = opts.size || TILE_SIZES.get(tileId) || [1, 1];
  const rotation = opts.rotation || 0;
  const flipX = Boolean(opts.flipX);
  for (let dy = 0; dy < gh; dy++) {
    for (let dx = 0; dx < gw; dx++) {
      const tx = x + dx;
      const ty = y + dy;
      const isRoot = (dx === 0 && dy === 0);
      const cell = {
        tileId,
        isRoot,
        rootX: x,
        rootY: y,
        rotation,
        flipX
      };
      if (opts.collider) cell.collider = opts.collider;
      if (isRoot && opts.extra) Object.assign(cell, opts.extra);
      layers[layerName][keyOf(tx, ty)] = cell;
    }
  }
}

function setInvisibleCollider(layers, x, y, tileId = 'invisible-collider') {
  const presets = {
    'invisible-collider': { enabled: true, x: 0, y: 0, w: 64, h: 64 },
    'invisible-collider-top': { enabled: true, x: 0, y: 0, w: 64, h: 20 },
    'invisible-collider-bottom': { enabled: true, x: 0, y: 44, w: 64, h: 20 },
    'invisible-collider-left': { enabled: true, x: 0, y: 0, w: 20, h: 64 },
    'invisible-collider-right': { enabled: true, x: 44, y: 0, w: 20, h: 64 }
  };
  layers.colliders[keyOf(x, y)] = {
    tileId,
    isRoot: true,
    rootX: x,
    rootY: y,
    rotation: 0,
    flipX: false,
    collider: presets[tileId] || presets['invisible-collider']
  };
}

/**
 * Pinta o chão com auto-tiling de bordas e cantos orgânicos a partir de uma máscara booleana `isLand(x, y)`.
 */
function paintOrganicLand(layers, region, isLandFn, biomePrefix) {
  const landSet = new Set();
  for (let y = region.minY; y <= region.maxY; y++) {
    for (let x = region.minX; x <= region.maxX; x++) {
      if (isLandFn(x, y)) landSet.add(keyOf(x, y));
    }
  }

  const has = (x, y) => landSet.has(keyOf(x, y));

  for (let y = region.minY; y <= region.maxY; y++) {
    for (let x = region.minX; x <= region.maxX; x++) {
      if (!has(x, y)) {
        setCell(layers, 'ground', x, y, 'water-wind-waker');
        continue;
      }

      const n = has(x, y - 1);
      const s = has(x, y + 1);
      const w = has(x - 1, y);
      const e = has(x + 1, y);

      let tileId = biomePrefix;
      let rotation = 0;

      // Outer corners (2 lados adjacentes são água)
      if (!n && !w && s && e) {
        tileId = `${biomePrefix}_outer_corner`;
        rotation = 0;
      } else if (!n && !e && s && w) {
        tileId = `${biomePrefix}_outer_corner`;
        rotation = 90;
      } else if (!s && !e && n && w) {
        tileId = `${biomePrefix}_outer_corner`;
        rotation = 180;
      } else if (!s && !w && n && e) {
        tileId = `${biomePrefix}_outer_corner`;
        rotation = 270;
      } else if (!n && s) {
        tileId = `${biomePrefix}_edge`;
        rotation = 0;
      } else if (!e && w) {
        tileId = `${biomePrefix}_edge`;
        rotation = 90;
      } else if (!s && n) {
        tileId = `${biomePrefix}_edge`;
        rotation = 180;
      } else if (!w && e) {
        tileId = `${biomePrefix}_edge`;
        rotation = 270;
      }

      setCell(layers, 'ground', x, y, tileId, { rotation });
    }
  }

  return landSet;
}

/**
 * Constrói um platô elevado:
 * - Paredão `cliffTileId` ao longo da borda sul (`y = rect.maxY + 1`), exceto nos pontos de escada (`stairsXs`).
 * - Colisores invisíveis nas bordas Leste, Oeste e Norte para impedir atravessar o desnível a pé sem usar escada/rampa.
 */
function buildPlateau(layers, rect, cliffTileId, { stairsXs = [], openEastYs = [], openWestYs = [], openNorthXs = [] } = {}) {
  const stairSet = new Set(stairsXs);
  const openE = new Set(openEastYs);
  const openW = new Set(openWestYs);
  const openN = new Set(openNorthXs);

  // Paredão sul (visual + colisor nativo do tile_cliff_*)
  for (let x = rect.minX; x <= rect.maxX; x++) {
    if (stairSet.has(x)) {
      setCell(layers, 'ground', x, rect.maxY + 1, 'struct_stairs_wood_north');
    } else {
      setCell(layers, 'solid', x, rect.maxY + 1, cliffTileId);
    }
  }

  // Borda norte do platô (colisor top para manter sensação de altitude)
  for (let x = rect.minX; x <= rect.maxX; x++) {
    if (!openN.has(x)) {
      setInvisibleCollider(layers, x, rect.minY, 'invisible-collider-top');
    }
  }

  // Bordas laterais do platô
  for (let y = rect.minY; y <= rect.maxY; y++) {
    if (!openW.has(y)) {
      setInvisibleCollider(layers, rect.minX, y, 'invisible-collider-left');
    }
    if (!openE.has(y)) {
      setInvisibleCollider(layers, rect.maxX, y, 'invisible-collider-right');
    }
  }
}

function paintPath(layers, coords, tileId = 'tile_ground_cobblestone') {
  for (const [x, y] of coords) {
    setCell(layers, 'ground', x, y, tileId);
  }
}

function paintLine(layers, x1, y1, x2, y2, tileId) {
  let x = x1;
  let y = y1;
  setCell(layers, 'ground', x, y, tileId);
  while (x !== x2 || y !== y2) {
    if (x < x2) x++;
    else if (x > x2) x--;
    else if (y < y2) y++;
    else if (y > y2) y--;
    setCell(layers, 'ground', x, y, tileId);
  }
}

// ============================================================================
// 1. ILHA GLACIAL v2 (Ato 2) — Geleira Cristalina Estilo Zelda / Celeste (4 Níveis)
//    Costa Escalonada Estanque + Vila Polar de 3 Iglus + Lago Congelado + Cachoeiras
// ============================================================================
function paintSteppedGlacialCoast(layers, region, isLandFn) {
  const landSet = new Set();
  for (let y = region.minY; y <= region.maxY; y++) {
    for (let x = region.minX; x <= region.maxX; x++) {
      if (isLandFn(x, y)) landSet.add(keyOf(x, y));
    }
  }
  const has = (x, y) => landSet.has(keyOf(x, y));
  const inNorthBay = (x, y) => x >= 29 && x <= 36 && y >= 48 && y <= 54;

  for (let y = region.minY; y <= region.maxY; y++) {
    for (let x = region.minX; x <= region.maxX; x++) {
      if (!has(x, y)) {
        setCell(layers, 'ground', x, y, 'water-wind-waker');
        continue;
      }

      const n = has(x, y - 1);
      const s = has(x, y + 1);
      const w = has(x - 1, y);
      const e = has(x + 1, y);
      const nw = has(x - 1, y - 1);
      const ne = has(x + 1, y - 1);
      const sw = has(x - 1, y + 1);
      const se = has(x + 1, y + 1);

      let tileId = 'tile_ground_snow';
      let rotation = 0;

      // Borda Sul com falésia de iceberg costeira: mantém neve cheia embaixo para encaixe 100% rente!
      if (!s) {
        if (!w) { tileId = 'tile_ground_snow_edge'; rotation = 270; }
        else if (!e) { tileId = 'tile_ground_snow_edge'; rotation = 90; }
        else { tileId = 'tile_ground_snow'; rotation = 0; }
        setCell(layers, 'ground', x, y, tileId, { rotation });
        continue;
      }

      // Junções estanques de canto interno com a falésia costeira sul
      if (!e && ne && s && !inNorthBay(x + 1, y - 1)) {
        setCell(layers, 'ground', x, y, 'tile_ground_snow_coast_join_e', { rotation: 0 });
        continue;
      }
      if (!w && nw && s && !inNorthBay(x - 1, y - 1)) {
        setCell(layers, 'ground', x, y, 'tile_ground_snow_coast_join_w', { rotation: 0 });
        continue;
      }

      if (!n && !w && s && e) { tileId = 'tile_ground_snow_outer_corner'; rotation = 0; }
      else if (!n && !e && s && w) { tileId = 'tile_ground_snow_outer_corner'; rotation = 90; }
      else if (!s && !e && n && w) { tileId = 'tile_ground_snow_outer_corner'; rotation = 180; }
      else if (!s && !w && n && e) { tileId = 'tile_ground_snow_outer_corner'; rotation = 270; }
      else if (!n && s) { tileId = 'tile_ground_snow_edge'; rotation = 0; }
      else if (!e && w) { tileId = 'tile_ground_snow_edge'; rotation = 90; }
      else if (!s && n) { tileId = 'tile_ground_snow_edge'; rotation = 180; }
      else if (!w && e) { tileId = 'tile_ground_snow_edge'; rotation = 270; }
      else if (n && s && w && e) {
        if (!nw) { tileId = 'tile_ground_snow_inner_corner'; rotation = 0; }
        else if (!ne) { tileId = 'tile_ground_snow_inner_corner'; rotation = 90; }
        else if (!se) { tileId = inNorthBay(x + 1, y) ? 'tile_ground_snow_inner_corner' : 'tile_ground_snow'; rotation = inNorthBay(x + 1, y) ? 180 : 0; }
        else if (!sw) { tileId = inNorthBay(x - 1, y) ? 'tile_ground_snow_inner_corner' : 'tile_ground_snow'; rotation = inNorthBay(x - 1, y) ? 270 : 0; }
      }

      setCell(layers, 'ground', x, y, tileId, { rotation });
    }
  }

  // Falésia de iceberg contínua em TODA a borda sul sobre water-wind-waker
  for (let y = region.minY; y <= region.maxY; y++) {
    for (let x = region.minX; x <= region.maxX; x++) {
      if (!has(x, y) || has(x, y + 1)) continue;
      const wy = y + 1;
      if (wy <= region.maxY && !has(x, wy)) {
        setCell(layers, 'ground', x, wy, 'water-wind-waker');
        const w = has(x - 1, y);
        const e = has(x + 1, y);
        let coastTile = 'tile_cliff_glacial_coast_s';
        if (!w && e) coastTile = 'tile_cliff_glacial_coast_sw';
        else if (!e && w) coastTile = 'tile_cliff_glacial_coast_se';
        setCell(layers, 'solid', x, wy, coastTile);
      }
    }
  }

  return landSet;
}

function buildZeldaGlacialMountain(layers, rect, {
  stairsXs = [],
  waterfallXs = [],
  cave = null,
  skipNorthFromX = null,
  skipNorthToX = null
} = {}) {
  const stairSet = new Set(stairsXs);
  const waterSet = new Set(waterfallXs);
  const skipN = (x) => skipNorthFromX !== null && skipNorthToX !== null && x >= skipNorthFromX && x <= skipNorthToX;

  for (let y = rect.minY; y <= rect.maxY; y++) {
    for (let x = rect.minX; x <= rect.maxX; x++) {
      setCell(layers, 'ground', x, y, 'tile_ground_snow');
    }
  }

  const northY = rect.minY - 1;
  if (!skipN(rect.minX - 1)) {
    setCell(layers, 'ground', rect.minX - 1, northY, 'tile_ground_snow');
    setCell(layers, 'solid', rect.minX - 1, northY, 'tile_cliff_glacial_rim_nw');
  }
  for (let x = rect.minX; x <= rect.maxX; x++) {
    if (skipN(x)) continue;
    setCell(layers, 'ground', x, northY, 'tile_ground_snow');
    setCell(layers, 'solid', x, northY, 'tile_cliff_glacial_rim_n');
  }
  if (!skipN(rect.maxX + 1)) {
    setCell(layers, 'ground', rect.maxX + 1, northY, 'tile_ground_snow');
    setCell(layers, 'solid', rect.maxX + 1, northY, 'tile_cliff_glacial_rim_ne');
  }

  for (let y = rect.minY; y <= rect.maxY; y++) {
    setCell(layers, 'ground', rect.minX - 1, y, 'tile_ground_snow');
    setCell(layers, 'solid', rect.minX - 1, y, 'tile_cliff_glacial_rim_w');
    setCell(layers, 'ground', rect.maxX + 1, y, 'tile_ground_snow');
    setCell(layers, 'solid', rect.maxX + 1, y, 'tile_cliff_glacial_rim_e');
  }

  const topY = rect.maxY + 1;
  const baseY = rect.maxY + 2;
  const shadowY = rect.maxY + 3;

  setCell(layers, 'ground', rect.minX - 1, topY, 'tile_ground_snow');
  setCell(layers, 'ground', rect.minX - 1, baseY, 'tile_ground_snow');
  setCell(layers, 'solid', rect.minX - 1, topY, 'tile_cliff_glacial_left_top');
  setCell(layers, 'solid', rect.minX - 1, baseY, 'tile_cliff_glacial_left_base');

  setCell(layers, 'ground', rect.maxX + 1, topY, 'tile_ground_snow');
  setCell(layers, 'ground', rect.maxX + 1, baseY, 'tile_ground_snow');
  setCell(layers, 'solid', rect.maxX + 1, topY, 'tile_cliff_glacial_right_top');
  setCell(layers, 'solid', rect.maxX + 1, baseY, 'tile_cliff_glacial_right_base');

  for (let x = rect.minX; x <= rect.maxX; x++) {
    setCell(layers, 'ground', x, topY, 'tile_ground_snow');
    setCell(layers, 'ground', x, baseY, 'tile_ground_snow');

    if (cave && x === cave.x) {
      setCell(layers, 'solid', x, topY, cave.tileId, { extra: { indoorTarget: cave.indoorTarget } });
      continue;
    }
    if (cave && x === cave.x + 1) continue;

    if (stairSet.has(x)) {
      delete layers.solid[keyOf(x, topY)];
      delete layers.solid[keyOf(x, baseY)];
      setCell(layers, 'ground', x, topY, 'struct_stairs_glacial_north');
      continue;
    }

    setCell(layers, 'solid', x, topY, 'tile_cliff_glacial_top');
    setCell(layers, 'solid', x, baseY, 'tile_cliff_glacial_base');

    if (waterSet.has(x)) {
      setCell(layers, 'overhead', x, topY, 'tile_animated_waterfall_topo');
      setCell(layers, 'overhead', x, baseY, 'tile_animated_waterfall_corpo');
      setCell(layers, 'decor', x, shadowY, 'tile_animated_waterfall_base');
    } else {
      setCell(layers, 'decor', x, shadowY, 'tile_decor_cliff_shadow');
    }
  }
}

/**
 * Constrói um Puzzle de Ice Sliding com solução ÚNICA (validado via BFS):
 * - Cerca a pista W×H com parede indestrutível de gelo (`tile_cliff_glacial`), abrindo apenas 1 entrada e 1 saída.
 * - Os pilares internos também usam `tile_cliff_glacial` (não quebráveis por Terran!).
 */
function buildIceSlidingPuzzle(layers, originX, originY, { W, H, start, goal, pillars, entrySide, exitSide }) {
  // 1. Limpa e preenche a pista de gelo W×H
  for (let dy = 0; dy < H; dy++) {
    for (let dx = 0; dx < W; dx++) {
      const tx = originX + dx;
      const ty = originY + dy;
      delete layers.solid[keyOf(tx, ty)];
      delete layers.decor[keyOf(tx, ty)];
      delete layers.characters[keyOf(tx, ty)];
      setCell(layers, 'ground', tx, ty, 'tile_ground_ice');
    }
  }

  // 2. Parede perimetral indestrutível de gelo cercando toda a pista
  const entryX = originX + start[0] + (entrySide === 'W' ? -1 : entrySide === 'E' ? 1 : 0);
  const entryY = originY + start[1] + (entrySide === 'N' ? -1 : entrySide === 'S' ? 1 : 0);
  const exitX = originX + goal[0] + (exitSide === 'W' ? -1 : exitSide === 'E' ? 1 : 0);
  const exitY = originY + goal[1] + (exitSide === 'N' ? -1 : exitSide === 'S' ? 1 : 0);

  for (let dy = -1; dy <= H; dy++) {
    for (let dx = -1; dx <= W; dx++) {
      if (dx >= 0 && dx < W && dy >= 0 && dy < H) continue;
      const tx = originX + dx;
      const ty = originY + dy;
      if ((tx === entryX && ty === entryY) || (tx === exitX && ty === exitY)) {
        delete layers.solid[keyOf(tx, ty)];
        setCell(layers, 'ground', tx, ty, 'tile_ground_glacial_path');
        continue;
      }
      setCell(layers, 'solid', tx, ty, 'tile_cliff_glacial');
    }
  }

  // 3. Pilares-guia internos indestrutíveis (garantem solução única!)
  for (const [px, py] of pillars) {
    setCell(layers, 'solid', originX + px, originY + py, 'tile_cliff_glacial');
  }

  // 4. Marca visualmente a saída com chão de neve firme (para o jogador parar ao chegar na saída!)
  setCell(layers, 'ground', exitX, exitY, 'tile_ground_glacial_path');
  setCell(layers, 'ground', entryX, entryY, 'tile_ground_glacial_path');
}

function buildGlacialIsland(layers) {
  const r = REGIONS.ilha_glacial;
  clearRegion(layers, r);

  // Silhueta escalonada limpa (~82x74) sem degraus diagonais de 1 tile!
  const isLand = (x, y) => {
    const northVillageBay = (x >= 24 && x <= 52 && y >= 50 && y <= 68);
    const mainGlacier = (x >= 0 && x <= 60 && y >= 62 && y <= 108);
    const westIcePeak = (x >= -4 && x <= 38 && y >= 52 && y <= 98);
    const eastNoxPromontory = (x >= 52 && x <= 68 && y >= 72 && y <= 108);
    const southLakeShelf = (x >= 10 && x <= 54 && y >= 108 && y <= 114);

    // Baía abrigada do porto do Barnabé ao norte (desembarque fixo em 32, 54)
    const pierCove = (x >= 30 && x <= 35 && y >= 50 && y <= 52);
    if (pierCove) return false;

    return northVillageBay || mainGlacier || westIcePeak || eastNoxPromontory || southLakeShelf;
  };

  const landSet = paintSteppedGlacialCoast(layers, r, isLand);
  const hasLand = (x, y) => landSet.has(keyOf(x, y));
  const placeIfFree = (layer, x, y, tileId, opts = {}) => {
    const [gw, gh] = opts.size || TILE_SIZES.get(tileId) || [1, 1];
    for (let dy = 0; dy < gh; dy++) {
      for (let dx = 0; dx < gw; dx++) {
        const tx = x + dx, ty = y + dy;
        if (!hasLand(tx, ty)) return false;
        const k = keyOf(tx, ty);
        if (layers.solid[k] || layers.characters[k]) return false;
        const g = layers.ground[k]?.tileId;
        if (g === 'water-wind-waker' || g === 'tile_ground_ice' || g === 'tile_ground_glacial_path' || g === 'struct_stairs_glacial_north') return false;
      }
    }
    setCell(layers, layer, x, y, tileId, opts);
    return true;
  };

  // ==========================================================================
  // NÍVEL 0 (Baía Norte): PORTO DO BARNABÉ & VILA POLAR DEDICADA (3 IGLUS)
  // ==========================================================================
  setCell(layers, 'solid', 31, 51, 'struct_wooden_pier');
  setCell(layers, 'solid', 34, 50, 'struct_barnabe_ferry');

  // Praça central da Vila Polar (x: 38..48, y: 54..64) + estrada do píer
  paintLine(layers, 32, 54, 42, 54, 'tile_ground_glacial_path');
  paintLine(layers, 42, 54, 42, 62, 'tile_ground_glacial_path');
  for (let y = 55; y <= 62; y++) {
    for (let x = 39; x <= 47; x++) {
      setCell(layers, 'ground', x, y, 'tile_ground_glacial_path');
    }
  }
  // Estrada da Vila Polar descendo pelo leste até a base do Nível 1 (x=50, y=62..97)
  paintLine(layers, 47, 60, 50, 60, 'tile_ground_glacial_path');
  paintLine(layers, 50, 60, 50, 97, 'tile_ground_glacial_path');
  paintLine(layers, 50, 97, 42, 97, 'tile_ground_glacial_path');

  // Fogueira central, poço, lanternas, boneco de neve, caixotes e placa
  setCell(layers, 'decor', 43, 58, 'prop_animated_campfire');
  setCell(layers, 'solid', 46, 58, 'struct_water_well');
  setCell(layers, 'solid', 40, 55, 'struct_lantern_post');
  setCell(layers, 'solid', 46, 62, 'struct_lantern_post');
  setCell(layers, 'solid', 40, 62, 'prop_glacial_snowman');
  setCell(layers, 'solid', 37, 55, 'prop_glacial_crate');
  setCell(layers, 'solid', 38, 55, 'prop_glacial_crate');
  setCell(layers, 'solid', 48, 59, 'prop_glacial_sign');

  // Iglu 1: Pingo dos Icebergs
  setCell(layers, 'solid', 40, 51, 'struct_polar_igloo');
  setCell(layers, 'characters', 42, 56, 'npc_penguin_angler');

  // Iglu 2: Vlad (Herói Noturno)
  setCell(layers, 'solid', 47, 52, 'struct_polar_igloo');
  setCell(layers, 'characters', 46, 56, 'char_bat_vampire_m');

  // Iglu 3: Carmilla (Heroína Noturna)
  setCell(layers, 'solid', 47, 62, 'struct_polar_igloo');
  setCell(layers, 'characters', 44, 61, 'char_bat_vampire_f');

  // ==========================================================================
  // MACIÇO DOS ICEBERGS EM 3 TERRAÇOS ELEVADOS (NÍVEIS 1 -> 2 -> 3)
  // Apenas 1 escada por nível para garantir progressão 100% fechada pelos 5 puzzles!
  // ==========================================================================

  // NÍVEL 1 (Terraço Inferior da Geleira): minX=4..maxX=48, minY=82..maxY=94
  // Paredão sul de 2 tiles em y=95..96 | Escada única (42..43) | Cachoeira dupla (28..29)
  buildZeldaGlacialMountain(layers, { minX: 4, maxX: 48, minY: 82, maxY: 94 }, {
    stairsXs: [42, 43],
    waterfallXs: [28, 29],
    skipNorthFromX: 5,
    skipNorthToX: 45
  });

  // NÍVEL 2 (Encosta da Caverna dos Icebergs): minX=6..maxX=44, minY=69..maxY=79
  // Paredão sul de 2 tiles em y=80..81 | Escada única (36..37) | Cachoeira (18)
  buildZeldaGlacialMountain(layers, { minX: 6, maxX: 44, minY: 69, maxY: 79 }, {
    stairsXs: [36, 37],
    waterfallXs: [18],
    skipNorthFromX: 7,
    skipNorthToX: 35
  });

  // NÍVEL 3 (Cume — Pico dos Icebergs & Boss Glacius): minX=8..maxX=34, minY=56..maxY=66
  // Paredão sul em y=67..68 | Caverna dos Icebergs ESCAVADA no paredão (20..21) | Escada única do Cume (32..33) | Cachoeira (14)
  buildZeldaGlacialMountain(layers, { minX: 8, maxX: 34, minY: 56, maxY: 66 }, {
    stairsXs: [32, 33],
    waterfallXs: [14],
    cave: { x: 20, tileId: 'struct_cave_glacial', indoorTarget: 'cave_glacial' }
  });

  // ==========================================================================
  // LAGOS DE GELO ESPELHADO (BORDAS AUTOMÁTICAS 8-VIZINHOS!) & BACIAS DE CACHOEIRA
  // ==========================================================================

  // 1) Nascente de água no Nível 3 alimentando a cachoeira em x=14
  for (let y = 64; y <= 66; y++) {
    for (let x = 13; x <= 15; x++) setCell(layers, 'ground', x, y, 'water-wind-waker');
  }

  // 2) Lagoa Gelada no Nível 2 (recebe cachoeira em 14,69 e alimenta cachoeira em 18,80!)
  for (let y = 69; y <= 73; y++) {
    for (let x = 12; x <= 17; x++) setCell(layers, 'ground', x, y, 'tile_ground_ice');
  }
  for (let y = 69; y <= 70; y++) {
    for (let x = 13; x <= 15; x++) setCell(layers, 'ground', x, y, 'water-wind-waker');
  }
  for (let y = 77; y <= 79; y++) {
    for (let x = 17; x <= 19; x++) setCell(layers, 'ground', x, y, 'water-wind-waker');
  }

  // 3) Lago Congelado Intermediário no Nível 1 (recebe cachoeira em 18,82 e alimenta cachoeira dupla em 28..29!)
  for (let y = 82; y <= 90; y++) {
    for (let x = 16; x <= 23; x++) setCell(layers, 'ground', x, y, 'tile_ground_ice');
  }
  setCell(layers, 'ground', 18, 82, 'water-wind-waker');
  setCell(layers, 'ground', 19, 82, 'water-wind-waker');
  for (let y = 92; y <= 94; y++) {
    for (let x = 27; x <= 30; x++) setCell(layers, 'ground', x, y, 'water-wind-waker');
  }

  // 4) GRANDE LAGO CONGELADO CENTRAL (Nível 0 Sul: x=14..46, y=99..110) + ILHOTA DO NINHO DE GLACIUS!
  for (let y = 99; y <= 110; y++) {
    for (let x = 15; x <= 45; x++) {
      if ((y === 99 || y === 110) && (x < 19 || x > 41)) continue;
      setCell(layers, 'ground', x, y, 'tile_ground_ice');
    }
  }
  // Bacia de água viva recebendo a cachoeira dupla em (28..29, 97..99)
  for (let y = 97; y <= 99; y++) {
    for (let x = 27; x <= 30; x++) setCell(layers, 'ground', x, y, 'water-wind-waker');
  }
  // Ilhota nevada central (x=28..33, y=102..106) com o Ninho de Glacius!
  for (let y = 102; y <= 106; y++) {
    for (let x = 28; x <= 33; x++) setCell(layers, 'ground', x, y, 'tile_ground_snow');
  }
  setCell(layers, 'solid', 30, 103, 'struct_dragon_nest_frost');
  setCell(layers, 'solid', 28, 102, 'prop_glacial_crystal_cyan');
  setCell(layers, 'solid', 33, 102, 'prop_glacial_crystal_cyan');
  // Rochas-guia no lago congelado
  for (const [rx, ry] of [[21, 102], [23, 107], [38, 102], [37, 108], [18, 105], [42, 105]]) {
    setCell(layers, 'solid', rx, ry, 'nature_rock_ice');
  }

  // ==========================================================================
  // TRILHAS, ARENA DO BOSS GLACIUS, ROTAS QUEBRÁVEIS & CÂMARA DE GELO ETERNO
  // ==========================================================================

  // Trilhas Nível 1: Escada (42..43, 94) -> Escada Nível 2 (36..37, 82) + rota oeste até Atalho Quebrável
  paintLine(layers, 42, 94, 42, 86, 'tile_ground_glacial_path');
  paintLine(layers, 43, 94, 43, 86, 'tile_ground_glacial_path');
  paintLine(layers, 42, 86, 36, 86, 'tile_ground_glacial_path');
  paintLine(layers, 36, 86, 36, 82, 'tile_ground_glacial_path');
  paintLine(layers, 37, 86, 37, 82, 'tile_ground_glacial_path');
  paintLine(layers, 36, 91, 10, 91, 'tile_ground_glacial_path');
  paintLine(layers, 10, 94, 10, 82, 'tile_ground_glacial_path');
  paintLine(layers, 11, 94, 11, 82, 'tile_ground_glacial_path');

  // ROTA QUEBRÁVEL #1 (Atalho Oeste Nível 1): barreira de rochas de gelo quebráveis!
  for (let x = 7; x <= 13; x++) {
    setCell(layers, 'solid', x, 87, 'nature_rock_ice_boulder');
  }
  setCell(layers, 'solid', 14, 87, 'nature_rock_ice');
  setCell(layers, 'solid', 6, 87, 'nature_rock_ice');
  setCell(layers, 'solid', 13, 89, 'prop_glacial_sign');

  // Trilhas Nível 2: Escada (36..37, 79) -> Caverna dos Icebergs (20..21, 69) & Escada do Cume (28..29, 69)
  paintLine(layers, 36, 79, 36, 74, 'tile_ground_glacial_path');
  paintLine(layers, 37, 79, 37, 74, 'tile_ground_glacial_path');
  paintLine(layers, 36, 74, 20, 74, 'tile_ground_glacial_path');
  paintLine(layers, 20, 74, 20, 69, 'tile_ground_glacial_path');
  paintLine(layers, 21, 74, 21, 69, 'tile_ground_glacial_path');
  paintLine(layers, 28, 74, 28, 69, 'tile_ground_glacial_path');
  paintLine(layers, 29, 74, 29, 69, 'tile_ground_glacial_path');
  paintLine(layers, 10, 79, 10, 74, 'tile_ground_glacial_path');
  paintLine(layers, 10, 74, 20, 74, 'tile_ground_glacial_path');

  // ROTA QUEBRÁVEL #2 (Alcova Secreta de Cristais Aurora — Leste do Nível 2, x=40..44, y=70..78)
  for (let y = 72; y <= 76; y++) {
    setCell(layers, 'solid', 39, y, 'nature_rock_ice_boulder');
  }
  setCell(layers, 'solid', 39, 71, 'nature_rock_ice');
  setCell(layers, 'solid', 39, 77, 'nature_rock_ice');
  setCell(layers, 'solid', 42, 74, 'struct_treasure_chest_rare', {
    extra: { chestId: 'chest_glacial_aurora', rewardGold: 300, rewardItem: { id: 'glacial_crystal', name: 'Cristal Glacial', count: 2 } }
  });
  setCell(layers, 'solid', 41, 71, 'prop_glacial_crystal_aurora');
  setCell(layers, 'solid', 43, 76, 'prop_glacial_crystal_cyan');

  // NÍVEL 3 — ARENA DO PICO DOS ICEBERGS (Boss Glacius em 15,61 — atrás do Puzzle 5!)
  for (let y = 58; y <= 64; y++) {
    for (let x = 11; x <= 21; x++) {
      setCell(layers, 'ground', x, y, 'tile_ground_glacial_path');
    }
  }
  for (const [lx, ly] of [[11, 58], [21, 58], [11, 64], [21, 64]]) {
    setCell(layers, 'solid', lx, ly, 'struct_lantern_post');
  }
  setCell(layers, 'characters', 15, 61, 'dragon_water_frost'); // Boss Glacius no topo!

  // PROMONTÓRIO LESTE — ENSEADA SOMBRIA DO NOX + CÂMARA DE GELO ETERNO (Backtracking com Ignis!)
  paintLine(layers, 50, 84, 58, 84, 'tile_ground_glacial_path');
  paintLine(layers, 58, 84, 58, 96, 'tile_ground_glacial_path');
  // Parede de Gelo Eterno selando a Câmara Secreta no extremo sudeste (y=98, x=59..62)
  for (let x = 58; x <= 62; x++) {
    setCell(layers, 'solid', x, 98, 'struct_eternal_ice_wall');
  }
  for (let y = 99; y <= 104; y++) {
    setCell(layers, 'solid', 57, y, 'nature_rock_ice');
    setCell(layers, 'solid', 63, y, 'nature_rock_ice');
  }
  for (let x = 58; x <= 62; x++) {
    setCell(layers, 'solid', x, 104, 'nature_rock_ice');
  }
  setCell(layers, 'solid', 60, 101, 'struct_treasure_chest_rare', {
    extra: { chestId: 'chest_glacial_overworld', rewardGold: 350, rewardItem: { id: 'blue_pearl', name: 'Pérola Azul', count: 3 } }
  });
  setCell(layers, 'solid', 58, 101, 'prop_glacial_crystal_aurora');
  setCell(layers, 'solid', 62, 101, 'prop_glacial_crystal_cyan');

  // Baú raro na Enseada Sombria do Nox
  setCell(layers, 'solid', 64, 78, 'struct_treasure_chest_rare', {
    extra: { chestId: 'chest_glacial_nox_cove', rewardGold: 260, rewardItem: { id: 'blue_pearl', name: 'Pérola Azul', count: 2 } }
  });

  // ==========================================================================
  // 5 PUZZLES OBRIGATÓRIOS DE ICE SLIDING EM CADEIA 100% VEDADA (0 BRECHAS!)
  // Todos validados via BFS com 1 ÚNICA solução ótima + auditoria flood-fill!
  // ==========================================================================

  // --- VEDAÇÃO DA ZONA 0 (Vila Polar & Porto): bloqueia contorno oeste pela costa norte! ---
  for (let y = 50; y <= 55; y++) setCell(layers, 'solid', 29, y, 'tile_cliff_glacial');
  for (let x = 29; x <= 35; x++) setCell(layers, 'solid', x, 55, 'tile_cliff_glacial');
  // Veda fresta entre Nível 3/2 e a entrada do Puzzle 1 (x=35..47, y=67..69)
  for (let x = 35; x <= 47; x++) setCell(layers, 'solid', x, 67, 'tile_cliff_glacial');

  // --- GATE 1 — PUZZLE 1 (Fácil · 5 deslizes: L -> S -> O -> S -> L): Vila Polar -> Zona 1 (Leste & Enseada do Nox) ---
  // Pista 7x7 em x=48..54, y=66..72 | Entrada Norte (51,65) -> Saída Sul (51,73)
  paintLine(layers, 47, 60, 51, 60, 'tile_ground_glacial_path');
  paintLine(layers, 51, 60, 51, 65, 'tile_ground_glacial_path');
  buildIceSlidingPuzzle(layers, 48, 66, {
    W: 7, H: 7, start: [3, 0], goal: [3, 6], entrySide: 'N', exitSide: 'S',
    pillars: [[3, 1], [2, 2], [0, 3], [6, 6], [1, 3], [4, 4], [0, 5], [0, 1]]
  });
  // Veda toda a lateral leste do Puzzle 1 até o mar (x=56..68, y=72) e lateral oeste até Nível 2 (x=45..47, y=72)
  for (let x = 55; x <= 68; x++) if (hasLand(x, 72)) setCell(layers, 'solid', x, 72, 'tile_cliff_glacial');
  for (let x = 45; x <= 47; x++) setCell(layers, 'solid', x, 72, 'tile_cliff_glacial');

  // Trilha na Zona 1: saída do Puzzle 1 (51,73) -> Enseada do Nox (58,84) & Entrada do Puzzle 2 (53,100)
  paintLine(layers, 51, 73, 51, 84, 'tile_ground_glacial_path');
  paintLine(layers, 51, 84, 58, 84, 'tile_ground_glacial_path');
  paintLine(layers, 54, 84, 54, 100, 'tile_ground_glacial_path');

  // --- GATE 2 — PUZZLE 2 (Médio-Fácil · 6 deslizes: O -> N -> O -> S -> O -> S): Zona 1 -> Zona 2 (Lago Sul & Escada Nível 1) ---
  // Pista 8x6 em x=45..52, y=98..103 | Entrada Leste (53,100) -> Saída Oeste (44,100)
  buildIceSlidingPuzzle(layers, 45, 98, {
    W: 8, H: 6, start: [7, 2], goal: [0, 2], entrySide: 'E', exitSide: 'W',
    pillars: [[2, 2], [1, 2], [5, 3], [7, 1], [4, 5], [1, 0], [3, 2], [1, 3], [3, 4], [3, 1]]
  });
  // Veda cima e baixo do Puzzle 2 (entre Nível 1 SE x=49,y=94..97 e abaixo do Puzzle 2 até a costa sul y=104..114)
  for (let y = 94; y <= 97; y++) setCell(layers, 'solid', 49, y, 'tile_cliff_glacial');
  for (let y = 104; y <= 114; y++) if (hasLand(49, y)) setCell(layers, 'solid', 49, y, 'tile_cliff_glacial');
  // Trilha na Zona 2: saída do Puzzle 2 (44,100) -> 1 passo oeste (43,100) -> sobe até Escada do Nível 1 (42..43, 95..96)
  paintLine(layers, 44, 100, 43, 100, 'tile_ground_glacial_path');
  paintLine(layers, 43, 100, 43, 97, 'tile_ground_glacial_path');
  paintLine(layers, 43, 97, 42, 97, 'tile_ground_glacial_path');
  for (let ty = 97; ty <= 100; ty++) delete layers.solid[keyOf(43, ty)];
  delete layers.solid[keyOf(42, 97)];

  // --- GATE 3 — PUZZLE 3 (Médio · 7 deslizes: O -> N -> L -> N -> O -> N -> L): Zona 2 (Nível 1) -> Zona 3 (Escada Nível 2) ---
  // Pista 9x7 em x=35..43, y=85..91 | Entrada Sul (42,92) -> Saída Norte (36,84)
  buildIceSlidingPuzzle(layers, 35, 85, {
    W: 9, H: 7, start: [7, 6], goal: [1, 0], entrySide: 'S', exitSide: 'N',
    pillars: [[2, 4], [1, 1], [0, 4], [3, 4], [2, 1], [4, 0], [8, 1], [1, 4], [5, 2], [6, 5], [7, 5], [6, 3]]
  });
  // Veda 100% leste e oeste do Puzzle 3 no Nível 1
  for (let x = 45; x <= 48; x++) setCell(layers, 'solid', x, 88, 'tile_cliff_glacial');
  for (let x = 4; x <= 34; x++) setCell(layers, 'solid', x, 88, 'tile_cliff_glacial');
  paintLine(layers, 42, 94, 42, 92, 'tile_ground_glacial_path');
  paintLine(layers, 43, 94, 42, 92, 'tile_ground_glacial_path');
  paintLine(layers, 36, 84, 36, 82, 'tile_ground_glacial_path');
  paintLine(layers, 37, 84, 37, 82, 'tile_ground_glacial_path');

  // --- GATE 4 — PUZZLE 4 (Difícil · 9 deslizes: S -> O -> N -> O -> N -> O -> S -> O -> N): Zona 3 (Nível 2) -> Zona 4 (Caverna & Escada Cume) ---
  // Pista 10x7 em x=24..33, y=71..77 | Entrada Leste (34,74) -> Saída Oeste (23,74)
  buildIceSlidingPuzzle(layers, 24, 71, {
    W: 10, H: 7, start: [9, 3], goal: [0, 3], entrySide: 'E', exitSide: 'W',
    pillars: [[6, 0], [5, 4], [8, 0], [3, 3], [3, 0], [3, 6], [1, 5], [2, 3], [0, 1], [4, 5], [6, 6], [7, 3], [2, 2], [0, 6], [8, 2]]
  });
  // Veda 100% norte (y=69..70 em x=34) e sul (y=78..79 em x=34) do Puzzle 4 no Nível 2!
  setCell(layers, 'solid', 34, 69, 'tile_cliff_glacial');
  setCell(layers, 'solid', 34, 70, 'tile_cliff_glacial');
  setCell(layers, 'solid', 34, 78, 'tile_cliff_glacial');
  setCell(layers, 'solid', 34, 79, 'tile_cliff_glacial');
  paintLine(layers, 36, 79, 36, 74, 'tile_ground_glacial_path');
  paintLine(layers, 36, 74, 34, 74, 'tile_ground_glacial_path');
  // Da saída oeste (23,74), trilha livre leva à Caverna dos Icebergs (20..21,69) e à Escada do Cume (32..33,69)!
  paintLine(layers, 23, 74, 21, 74, 'tile_ground_glacial_path');
  paintLine(layers, 21, 74, 21, 69, 'tile_ground_glacial_path');
  paintLine(layers, 20, 74, 20, 69, 'tile_ground_glacial_path');
  paintLine(layers, 21, 69, 33, 69, 'tile_ground_glacial_path');
  delete layers.solid[keyOf(32, 69)];
  delete layers.solid[keyOf(33, 69)];

  // --- GATE 5 — PUZZLE 5 (Mestre · 10 deslizes: O -> S -> L -> N -> O -> N -> O -> N -> O -> S): Zona 4 (Cume) -> Zona 5 (Boss Glacius!) ---
  // Pista 8x7 em x=24..31, y=58..64 | Entrada Leste (32,61) -> Saída Oeste (23,61)
  buildIceSlidingPuzzle(layers, 24, 58, {
    W: 8, H: 7, start: [7, 3], goal: [0, 3], entrySide: 'E', exitSide: 'W',
    pillars: [[5, 1], [1, 5], [7, 0], [3, 4], [1, 6], [4, 3], [4, 4], [2, 3], [7, 4], [4, 0], [4, 2], [4, 6], [0, 4]]
  });
  // Veda 100% norte (y=56..57) e sul (y=65..66) no Cume (x=23) para impedir qualquer desvio ao redor do Puzzle 5!
  setCell(layers, 'solid', 23, 56, 'tile_cliff_glacial');
  setCell(layers, 'solid', 23, 57, 'tile_cliff_glacial');
  setCell(layers, 'solid', 23, 65, 'tile_cliff_glacial');
  setCell(layers, 'solid', 23, 66, 'tile_cliff_glacial');
  paintLine(layers, 32, 66, 32, 61, 'tile_ground_glacial_path');
  paintLine(layers, 33, 66, 33, 61, 'tile_ground_glacial_path');
  paintLine(layers, 23, 61, 21, 61, 'tile_ground_glacial_path');

  // ==========================================================================
  // 12 DRAGÕES GLACIAIS LONGE DA VILA POLAR (Boss Glacius + 5 Glacius + 4 Nox + 2 Coralis)
  // ==========================================================================
  setCell(layers, 'characters', 14, 75, 'dragon_water_frost');  // Glacius jovem no Nível 2 Oeste
  setCell(layers, 'characters', 12, 58, 'dragon_water_frost');  // Glacius guardando o flanco norte do Cume
  setCell(layers, 'characters', 20, 91, 'dragon_water_frost');  // Glacius jovem no Nível 1 Oeste
  setCell(layers, 'characters', 46, 92, 'dragon_water_frost');  // Glacius jovem no Nível 1 Sudeste
  setCell(layers, 'characters', 4, 74, 'dragon_water_frost');   // Glacius patrulhando a encosta extrema oeste
  setCell(layers, 'characters', 61, 84, 'dragon_water_abyss');  // Nox na Enseada Sombria Leste
  setCell(layers, 'characters', 12, 106, 'dragon_water_abyss'); // Nox na margem sudoeste do Lago
  setCell(layers, 'characters', 56, 92, 'dragon_water_abyss');  // Nox vigiando o acesso à Câmara de Gelo Eterno
  setCell(layers, 'characters', 2, 92, 'dragon_water_abyss');   // Nox na sombra do penhasco oeste
  setCell(layers, 'characters', 46, 107, 'dragon_water_coral'); // Coralis na margem sudeste do Lago Congelado
  setCell(layers, 'characters', 22, 111, 'dragon_water_coral'); // Coralis na margem sul do Lago Congelado

  // ==========================================================================
  // COMPLEXIDADE AMBIENTAL: PINHEIROS NEVADOS, PICOS DE ICEBERG, CRISTAIS E ROCHAS
  // ==========================================================================
  const pines = [
    [25, 52], [35, 56], [51, 64], [54, 75], [64, 88], [52, 101],
    [12, 110], [48, 108], [5, 101], [2, 92], [1, 78], [2, 65],
    [32, 83], [44, 83], [24, 76], [9, 60], [31, 58]
  ];
  for (const [px, py] of pines) placeIfFree('solid', px, py, 'nature_pine_snow');

  const iceSpires = [
    [1, 56], [3, 70], [0, 84], [10, 58], [31, 61], [62, 74],
    [64, 94], [52, 90], [24, 89], [33, 70], [45, 102]
  ];
  for (const [sx, sy] of iceSpires) placeIfFree('solid', sx, sy, 'nature_spire_glacial');

  const crystals = [
    [12, 62, 'prop_glacial_crystal_cyan'], [32, 64, 'prop_glacial_crystal_aurora'],
    [16, 77, 'prop_glacial_crystal_cyan'], [32, 76, 'prop_glacial_crystal_aurora'],
    [8, 92, 'prop_glacial_crystal_cyan'], [34, 92, 'prop_glacial_crystal_cyan'],
    [55, 80, 'prop_glacial_crystal_aurora'], [63, 86, 'prop_glacial_crystal_cyan'],
    [14, 109, 'prop_glacial_crystal_cyan'], [46, 111, 'prop_glacial_crystal_aurora']
  ];
  for (const [cx, cy, tid] of crystals) placeIfFree('solid', cx, cy, tid);

  const iceRocks = [
    [26, 59], [52, 70], [56, 76], [62, 81], [54, 94], [48, 99],
    [16, 97], [8, 104], [22, 112], [38, 112], [6, 84], [30, 88],
    [40, 84], [12, 71], [25, 71], [12, 58], [29, 57], [2, 62]
  ];
  for (const [rx, ry] of iceRocks) placeIfFree('solid', rx, ry, 'nature_rock_ice');

  const frostShrubs = [
    [35, 54], [44, 54], [49, 66], [53, 82], [56, 92], [44, 96],
    [38, 88], [29, 85], [15, 92], [23, 75], [33, 73], [14, 63],
    [26, 65], [18, 111], [42, 111], [10, 99]
  ];
  for (const [fx, fy] of frostShrubs) {
    if (hasLand(fx, fy) && !layers.decor[keyOf(fx, fy)] && !layers.solid[keyOf(fx, fy)]) {
      setCell(layers, 'decor', fx, fy, 'tile_decor_frost_shrub');
    }
  }
}

// ============================================================================
// 2. ILHA VULCÂNICA (Ato 3) — Piloto Estilo Zelda ALttP / Minish Cap (Death Mountain)
//    Pirâmide de 3 Níveis + Falésias Costeiras + Caverna na Montanha + Lavafalls Contidas
// ============================================================================
function buildZeldaVolcanicMountain(layers, rect, {
  stairsXs = [],
  lavafallXs = [],
  cave = null, // { x, tileId, indoorTarget } -> 2x2 embedded in south wall (maxY+1..maxY+2)
  skipNorthFromX = null,
  skipNorthToX = null,
  skipWest = false,
  skipEast = false,
  openEastYs = [],
  openWestYs = []
} = {}) {
  const stairSet = new Set(stairsXs);
  const lavaSet = new Set(lavafallXs);
  const openE = new Set(openEastYs);
  const openW = new Set(openWestYs);

  // 1. Pinta o topo do platô com basalto limpo
  for (let y = rect.minY; y <= rect.maxY; y++) {
    for (let x = rect.minX; x <= rect.maxX; x++) {
      setCell(layers, 'ground', x, y, 'tile_ground_basalt');
    }
  }

  // 2. Borda Norte chanfrada (y = rect.minY - 1)
  const northY = rect.minY - 1;
  const skipN = (x) => skipNorthFromX !== null && skipNorthToX !== null && x >= skipNorthFromX && x <= skipNorthToX;
  if (!skipWest && !skipN(rect.minX - 1)) {
    setCell(layers, 'ground', rect.minX - 1, northY, 'tile_ground_basalt');
    setCell(layers, 'solid', rect.minX - 1, northY, 'tile_cliff_volcanic_rim_nw');
  }
  for (let x = rect.minX; x <= rect.maxX; x++) {
    if (skipN(x)) continue;
    setCell(layers, 'ground', x, northY, 'tile_ground_basalt');
    setCell(layers, 'solid', x, northY, 'tile_cliff_volcanic_rim_n');
  }
  if (!skipEast && !skipN(rect.maxX + 1)) {
    setCell(layers, 'ground', rect.maxX + 1, northY, 'tile_ground_basalt');
    setCell(layers, 'solid', rect.maxX + 1, northY, 'tile_cliff_volcanic_rim_ne');
  }

  // 3. Bordas Laterais chanfradas (Oeste e Leste)
  for (let y = rect.minY; y <= rect.maxY; y++) {
    if (!skipWest && !openW.has(y)) {
      setCell(layers, 'ground', rect.minX - 1, y, 'tile_ground_basalt');
      setCell(layers, 'solid', rect.minX - 1, y, 'tile_cliff_volcanic_rim_w');
    }
    if (!skipEast && !openE.has(y)) {
      setCell(layers, 'ground', rect.maxX + 1, y, 'tile_ground_basalt');
      setCell(layers, 'solid', rect.maxX + 1, y, 'tile_cliff_volcanic_rim_e');
    }
  }

  // 4. Paredão Frontal Sul de 2 Tiles de Altura (y = rect.maxY + 1 TOPO, y = rect.maxY + 2 BASE)
  const topY = rect.maxY + 1;
  const baseY = rect.maxY + 2;
  const shadowY = rect.maxY + 3;

  // Canto esquerdo do paredão
  if (!skipWest) {
    setCell(layers, 'ground', rect.minX - 1, topY, 'tile_ground_basalt');
    setCell(layers, 'ground', rect.minX - 1, baseY, 'tile_ground_basalt');
    setCell(layers, 'solid', rect.minX - 1, topY, 'tile_cliff_volcanic_left_top');
    setCell(layers, 'solid', rect.minX - 1, baseY, 'tile_cliff_volcanic_left_base');
  }

  // Canto direito do paredão
  if (!skipEast) {
    setCell(layers, 'ground', rect.maxX + 1, topY, 'tile_ground_basalt');
    setCell(layers, 'ground', rect.maxX + 1, baseY, 'tile_ground_basalt');
    setCell(layers, 'solid', rect.maxX + 1, topY, 'tile_cliff_volcanic_right_top');
    setCell(layers, 'solid', rect.maxX + 1, baseY, 'tile_cliff_volcanic_right_base');
  }

  // Faixa central do paredão (rocha 2-tiles, escadas esculpidas, caverna embutida ou lavafalls)
  for (let x = rect.minX; x <= rect.maxX; x++) {
    setCell(layers, 'ground', x, topY, 'tile_ground_basalt');
    setCell(layers, 'ground', x, baseY, 'tile_ground_basalt');

    if (cave && x === cave.x) {
      setCell(layers, 'solid', x, topY, cave.tileId, {
        extra: { indoorTarget: cave.indoorTarget }
      });
      continue;
    }
    if (cave && x === cave.x + 1) {
      continue; // Segunda coluna da caverna 2x2
    }

    if (stairSet.has(x)) {
      delete layers.solid[keyOf(x, topY)];
      delete layers.solid[keyOf(x, baseY)];
      setCell(layers, 'ground', x, topY, 'struct_stairs_volcanic_north');
      continue;
    }

    setCell(layers, 'solid', x, topY, 'tile_cliff_volcanic_top');
    setCell(layers, 'solid', x, baseY, 'tile_cliff_volcanic_base');

    if (lavaSet.has(x)) {
      // Cascata de lava 3-segmentos: topo e corpo em 'overhead' (por cima do paredão 'solid')
      // e base em 'decor' desaguando diretamente na piscina/rio de magma em shadowY
      setCell(layers, 'overhead', x, topY, 'tile_animated_lavafall_topo');
      setCell(layers, 'overhead', x, baseY, 'tile_animated_lavafall_corpo');
      setCell(layers, 'decor', x, shadowY, 'tile_animated_lavafall_base');
    } else {
      // Sombra suave projetada na base do paredão
      setCell(layers, 'decor', x, shadowY, 'tile_decor_cliff_shadow');
    }
  }
}

/**
 * Pinta o contorno escalonado 100% fechado da Ilha Vulcânica:
 * - Usa blocos ortogonais escalonados (mínimo 5 tiles por segmento) para evitar 100% os degraus diagonais de 1 tile.
 * - Aplica inner_corner, outer_corner e edge perfeitamente alinhados nas bordas N/L/O.
 * - Aplica falésia costeira de basalto (tile_cliff_volcanic_coast_*) 100% rente em TODA a borda sul (exceto na enseada do píer).
 */
function paintSteppedVolcanicCoast(layers, region, isLandFn) {
  const landSet = new Set();
  for (let y = region.minY; y <= region.maxY; y++) {
    for (let x = region.minX; x <= region.maxX; x++) {
      if (isLandFn(x, y)) landSet.add(keyOf(x, y));
    }
  }
  const has = (x, y) => landSet.has(keyOf(x, y));
  const inPierCove = (x, y) => x >= -36 && y >= -6 && y <= 1;

  for (let y = region.minY; y <= region.maxY; y++) {
    for (let x = region.minX; x <= region.maxX; x++) {
      if (!has(x, y)) {
        setCell(layers, 'ground', x, y, 'water-wind-waker');
        continue;
      }

      const n = has(x, y - 1);
      const s = has(x, y + 1);
      const w = has(x - 1, y);
      const e = has(x + 1, y);
      const nw = has(x - 1, y - 1);
      const ne = has(x + 1, y - 1);
      const sw = has(x - 1, y + 1);
      const se = has(x + 1, y + 1);

      let tileId = 'tile_ground_basalt';
      let rotation = 0;

      // Borda Sul com falésia costeira: mantém o tile de terra cheio na parte inferior para encaixe 100% rente!
      if (!s && !inPierCove(x, y)) {
        if (!w) { tileId = 'tile_ground_basalt_edge'; rotation = 270; }
        else if (!e) { tileId = 'tile_ground_basalt_edge'; rotation = 90; }
        else { tileId = 'tile_ground_basalt'; rotation = 0; }
        setCell(layers, 'ground', x, y, tileId, { rotation });
        continue;
      }

      // Junção estanque quando uma borda lateral (Leste/Oeste) encontra uma falésia costeira sul adjacente!
      if (!e && ne && s && !inPierCove(x + 1, y - 1)) {
        setCell(layers, 'ground', x, y, 'tile_ground_basalt_coast_join_e', { rotation: 0 });
        continue;
      }
      if (!w && nw && s && !inPierCove(x - 1, y - 1)) {
        setCell(layers, 'ground', x, y, 'tile_ground_basalt_coast_join_w', { rotation: 0 });
        continue;
      }

      // Cantos externos (2 lados adjacentes são água)
      if (!n && !w && s && e) { tileId = 'tile_ground_basalt_outer_corner'; rotation = 0; }
      else if (!n && !e && s && w) { tileId = 'tile_ground_basalt_outer_corner'; rotation = 90; }
      else if (!s && !e && n && w) { tileId = 'tile_ground_basalt_outer_corner'; rotation = 180; }
      else if (!s && !w && n && e) { tileId = 'tile_ground_basalt_outer_corner'; rotation = 270; }
      // Bordas retas N/L/S/O
      else if (!n && s) { tileId = 'tile_ground_basalt_edge'; rotation = 0; }
      else if (!e && w) { tileId = 'tile_ground_basalt_edge'; rotation = 90; }
      else if (!s && n) { tileId = 'tile_ground_basalt_edge'; rotation = 180; }
      else if (!w && e) { tileId = 'tile_ground_basalt_edge'; rotation = 270; }
      // Cantos internos (todos 4 lados são terra, mas 1 diagonal é água!)
      // Se a diagonal sul tem uma falésia costeira logo abaixo, mantém basalto cheio para vedar 100%!
      else if (n && s && w && e) {
        if (!nw) { tileId = 'tile_ground_basalt_inner_corner'; rotation = 0; }
        else if (!ne) { tileId = 'tile_ground_basalt_inner_corner'; rotation = 90; }
        else if (!se) { tileId = inPierCove(x + 1, y) ? 'tile_ground_basalt_inner_corner' : 'tile_ground_basalt'; rotation = inPierCove(x + 1, y) ? 180 : 0; }
        else if (!sw) { tileId = inPierCove(x - 1, y) ? 'tile_ground_basalt_inner_corner' : 'tile_ground_basalt'; rotation = inPierCove(x - 1, y) ? 270 : 0; }
      }

      setCell(layers, 'ground', x, y, tileId, { rotation });
    }
  }

  // Falésia costeira contínua em TODA a borda sul sobre water-wind-waker (sem nenhuma fresta!)
  for (let y = region.minY; y <= region.maxY; y++) {
    for (let x = region.minX; x <= region.maxX; x++) {
      if (!has(x, y) || inPierCove(x, y)) continue;
      if (!has(x, y + 1)) {
        const wy = y + 1;
        if (wy <= region.maxY && !has(x, wy)) {
          setCell(layers, 'ground', x, wy, 'water-wind-waker');
          const w = has(x - 1, y);
          const e = has(x + 1, y);
          let coastTile = 'tile_cliff_volcanic_coast_s';
          if (!w && e) coastTile = 'tile_cliff_volcanic_coast_sw';
          else if (!e && w) coastTile = 'tile_cliff_volcanic_coast_se';
          setCell(layers, 'solid', x, wy, coastTile);
        }
      }
    }
  }

  return landSet;
}

/**
 * Pinta um conjunto de células de Magma Cel-Shaded.
 * As bordas orgânicas 8-vizinhos (todos os 256 casos, cantos externos/internos, canais estreitos e bicos de lavafall)
 * são renderizadas automaticamente em tempo real por TileMap.renderMagmaBanks().
 */
function paintOrganicMagma(layers, magmaCoords) {
  for (const [x, y] of magmaCoords) {
    setCell(layers, 'ground', x, y, 'magma-animated');
  }
}

function buildVolcanicIsland(layers) {
  const r = REGIONS.ilha_vulcanica;
  clearRegion(layers, r);

  // Silhueta escalonada limpa (~88x78) sem degraus diagonais de 1 tile — encaixe 100% perfeito!
  const isLand = (x, y) => {
    const mainMassif = (x >= -102 && x <= -46 && y >= -35 && y <= 16);
    const northCrown = (x >= -94 && x <= -56 && y >= -40 && y <= -35);
    const westOutcrop = (x >= -108 && x <= -102 && y >= -20 && y <= 6);
    const eastNpcCamp = (x >= -46 && x <= -34 && y >= -12 && y <= 10);
    const southSpur = (x >= -92 && x <= -50 && y >= 16 && y <= 26);

    // Enseada abrigada do píer do Barnabé a leste
    const eastCove = (x >= -35 && x <= -34 && y >= -5 && y <= 0);
    if (eastCove) return false;

    return mainMassif || northCrown || westOutcrop || eastNpcCamp || southSpur;
  };

  const landSet = paintSteppedVolcanicCoast(layers, r, isLand);
  const hasLand = (x, y) => landSet.has(keyOf(x, y));
  const placeIfFree = (layer, x, y, tileId, opts = {}) => {
    const [gw, gh] = opts.size || TILE_SIZES.get(tileId) || [1, 1];
    for (let dy = 0; dy < gh; dy++) {
      for (let dx = 0; dx < gw; dx++) {
        const tx = x + dx, ty = y + dy;
        if (!hasLand(tx, ty)) return false;
        const k = keyOf(tx, ty);
        if (layers.solid[k] || layers.characters[k]) return false;
        const g = layers.ground[k]?.tileId;
        if (g === 'magma-animated' || g === 'water-wind-waker' || g === 'tile_ground_volcanic_path' || g === 'struct_stairs_volcanic_north') return false;
      }
    }
    setCell(layers, layer, x, y, tileId, opts);
    return true;
  };

  // ==========================================================================
  // NÍVEL 0 (Leste): PORTO DO BARNABÉ & ACAMPAMENTO DEDICADO DOS 4 NPCs
  // ==========================================================================
  setCell(layers, 'solid', -34, -3, 'struct_wooden_pier');
  setCell(layers, 'solid', -32, -3, 'struct_barnabe_ferry');

  // Praça central do Acampamento dos NPCs (cada um com sua própria tenda!)
  for (let y = -5; y <= 3; y++) {
    for (let x = -44; x <= -37; x++) {
      setCell(layers, 'ground', x, y, 'tile_ground_volcanic_path');
    }
  }
  paintLine(layers, -36, -2, -37, -2, 'tile_ground_volcanic_path');
  paintLine(layers, -44, -1, -48, -1, 'tile_ground_volcanic_path');
  paintLine(layers, -48, -1, -48, 12, 'tile_ground_volcanic_path');
  paintLine(layers, -48, 12, -55, 12, 'tile_ground_volcanic_path');

  // Fogueira central, lanternas, barris e placa de trilha
  setCell(layers, 'decor', -41, -1, 'prop_animated_campfire');
  setCell(layers, 'solid', -37, -4, 'struct_lantern_post');
  setCell(layers, 'solid', -44, 1, 'struct_lantern_post');
  setCell(layers, 'solid', -38, -1, 'prop_volcanic_barrel');
  setCell(layers, 'solid', -43, 0, 'prop_volcanic_barrel');
  setCell(layers, 'solid', -46, -2, 'prop_volcanic_sign');

  // Tenda 1: Dr. Arquimedes (Norte-Leste)
  setCell(layers, 'solid', -39, -9, 'prop_tent_adventurer');
  setCell(layers, 'characters', -39, -4, 'npc_owl_professor');

  // Tenda 2: Brutus da Bigorna + Forja de Expedição (Norte-Oeste)
  setCell(layers, 'solid', -45, -10, 'prop_tent_adventurer');
  setCell(layers, 'solid', -45, -5, 'struct_forge_ruin');
  setCell(layers, 'characters', -43, -3, 'npc_bull_blacksmith');

  // Tenda 3: Ragnar, o Caçador (Sul-Oeste)
  setCell(layers, 'solid', -45, 5, 'prop_tent_adventurer');
  setCell(layers, 'characters', -43, 2, 'char_wolf_hunter_m');

  // Tenda 4: Lyra, a Rastreadora (Sul-Leste)
  setCell(layers, 'solid', -39, 5, 'prop_tent_adventurer');
  setCell(layers, 'characters', -38, 2, 'char_wolf_hunter_f');

  // ==========================================================================
  // NÍVEL 1 (Campos de Basalto & Pontes sobre Magma): minX=-98..maxX=-52, minY=-8..maxY=9
  // Paredão sul de 2 tiles em y=10..11 | Escada principal em x=-55..-54
  // ==========================================================================
  buildZeldaVolcanicMountain(layers, { minX: -98, maxX: -52, minY: -8, maxY: 9 }, {
    stairsXs: [-55, -54],
    lavafallXs: [-72, -71],
    skipNorthFromX: -95,
    skipNorthToX: -55
  });

  // ==========================================================================
  // NÍVEL 2 (Encosta da Caverna Vulcânica): minX=-94..maxX=-56, minY=-22..maxY=-11
  // Paredão sul de 2 tiles em y=-10..-9 | Escada principal (-64..-63) + Atalho Oeste (-91..-90)
  // ==========================================================================
  buildZeldaVolcanicMountain(layers, { minX: -94, maxX: -56, minY: -22, maxY: -11 }, {
    stairsXs: [-64, -63, -91, -90],
    lavafallXs: [-82],
    skipNorthFromX: -91,
    skipNorthToX: -61
  });

  // ==========================================================================
  // NÍVEL 3 (Cume da Caldeira do Vulcão — Boss Ignis): minX=-90..maxX=-62, minY=-36..maxY=-25
  // Paredão sul em y=-24..-23 | Caverna ESCAVADA no paredão (-78..-77) | Escada Cume (-68..-67)
  // ==========================================================================
  buildZeldaVolcanicMountain(layers, { minX: -90, maxX: -62, minY: -36, maxY: -25 }, {
    stairsXs: [-68, -67],
    lavafallXs: [-84],
    cave: { x: -78, tileId: 'struct_cave_volcanic', indoorTarget: 'cave_volcanic' }
  });

  // ==========================================================================
  // MAGMA CEL-SHADED ORGÂNICO + PONTES DE PEDRAS VULCÂNICAS + LAVAFALLS EM CASCATA
  // ==========================================================================

  // 1) Fonte de Magma no Nível 3 (Cume) alimentando Lavafall em x=-84 (sem borda sul em -84,-25 para fluir contínuo!)
  const tier3Magma = [
    [-86, -28], [-85, -28], [-84, -28], [-83, -28],
    [-86, -27], [-85, -27], [-84, -27], [-83, -27],
    [-86, -26], [-85, -26], [-84, -26], [-83, -26],
    [-85, -25], [-84, -25], [-83, -25]
  ];
  paintOrganicMagma(layers, tier3Magma, new Set([keyOf(-84, -25)]));

  // 2) Piscina & Canal de Magma no Nível 2 (recebe Lavafall em -84,-22 e molda o caminho até -82,-11!)
  const tier2Magma = [];
  for (let y = -22; y <= -18; y++) {
    for (let x = -87; x <= -81; x++) tier2Magma.push([x, y]);
  }
  for (let y = -15; y <= -11; y++) {
    for (let x = -84; x <= -81; x++) tier2Magma.push([x, y]);
  }
  paintOrganicMagma(layers, tier2Magma, new Set([keyOf(-84, -22), keyOf(-82, -11)]));

  // 3) Rios de Magma Cel-Shaded no Nível 1 moldando os caminhos (canal oeste + lagoa leste!)
  const tier1Magma = [];
  for (let y = -8; y <= -4; y++) {
    for (let x = -85; x <= -78; x++) tier1Magma.push([x, y]);
  }
  for (let y = -3; y <= 6; y++) {
    for (let x = -83; x <= -78; x++) tier1Magma.push([x, y]);
  }
  // Bacia que alimenta a lavafall dupla sul em x=-72..-71 (sem borda sul nos bicos de saída!)
  for (let y = 5; y <= 9; y++) {
    for (let x = -75; x <= -69; x++) tier1Magma.push([x, y]);
  }
  // Lagoa de magma leste moldando a curva da trilha no Nível 1 (x=-61..-57, y=-6..-2)
  for (let y = -6; y <= -2; y++) {
    for (let x = -61; x <= -57; x++) tier1Magma.push([x, y]);
  }
  paintOrganicMagma(layers, tier1Magma, new Set([keyOf(-82, -8), keyOf(-72, 9), keyOf(-71, 9)]));

  // Ponte de Pedras Vulcânicas Horizontal atravessando o Canal de Magma do Nível 1 (y=1..2)!
  for (let x = -83; x <= -78; x++) {
    delete layers.decor[keyOf(x, 1)];
    delete layers.decor[keyOf(x, 2)];
    setCell(layers, 'ground', x, 1, 'struct_bridge_volcanic_horiz');
    setCell(layers, 'ground', x, 2, 'struct_bridge_volcanic_horiz');
  }
  // Pico Vulcânico emergindo da lava no Nível 1!
  setCell(layers, 'solid', -82, -7, 'nature_spire_lava');

  // 4) Grande Rio de Magma no Nível 0 (Sul: y=12..16, x=-96..-52) recebendo a Lavafall dupla (-72..-71, 12)!
  const tier0Magma = [];
  for (let y = 12; y <= 16; y++) {
    for (let x = -94; x <= -56; x++) {
      // Recorte orgânico nas pontas do rio
      if ((y === 12 || y === 16) && (x < -91 || x > -58)) continue;
      tier0Magma.push([x, y]);
    }
  }
  paintOrganicMagma(layers, tier0Magma, new Set([keyOf(-72, 12), keyOf(-71, 12)]));

  // Ponte de Pedras Vulcânicas Vertical cruzando o Grande Rio de Magma para o Esporão Sul (x=-63..-62)!
  for (let y = 12; y <= 16; y++) {
    delete layers.decor[keyOf(-63, y)];
    delete layers.decor[keyOf(-62, y)];
    setCell(layers, 'ground', -63, y, 'struct_bridge_volcanic_vert');
    setCell(layers, 'ground', -62, y, 'struct_bridge_volcanic_vert');
  }
  // Picos Vulcânicos emergindo da lava no Grande Rio!
  setCell(layers, 'solid', -86, 13, 'nature_spire_lava');
  setCell(layers, 'solid', -77, 13, 'nature_spire_lava');

  // 5) Magma Cel-Shaded na Parte Superior OESTE (flanco noroeste da montanha: x=-100..-93, y=-33..-14)
  const upperWestMagma = [];
  for (let y = -33; y <= -24; y++) {
    for (let x = -100; x <= -95; x++) upperWestMagma.push([x, y]);
  }
  for (let y = -23; y <= -14; y++) {
    for (let x = -101; x <= -97; x++) upperWestMagma.push([x, y]);
  }
  paintOrganicMagma(layers, upperWestMagma);
  setCell(layers, 'solid', -98, -29, 'nature_spire_lava');

  // 6) Magma Cel-Shaded na Parte Superior LESTE (flanco nordeste da montanha: x=-54..-48, y=-33..-14)
  const upperEastMagma = [];
  for (let y = -33; y <= -23; y++) {
    for (let x = -54; x <= -48; x++) upperEastMagma.push([x, y]);
  }
  for (let y = -22; y <= -14; y++) {
    for (let x = -52; x <= -48; x++) upperEastMagma.push([x, y]);
  }
  paintOrganicMagma(layers, upperEastMagma);
  setCell(layers, 'solid', -52, -28, 'nature_spire_lava');

  // ==========================================================================
  // TRILHAS PRINCIPAIS, ARENA DO BOSS & 3 ROTAS BLOQUEADAS POR PEDRAS QUEBRÁVEIS
  // ==========================================================================

  // Trilhas no Nível 1: Escada Sul (-55..-54, 9) -> Escada Nível 2 (-64..-63, -8) & Ponte de Lava -> Atalho Oeste
  paintLine(layers, -55, 9, -55, 1, 'tile_ground_volcanic_path');
  paintLine(layers, -54, 9, -54, 1, 'tile_ground_volcanic_path');
  paintLine(layers, -55, 1, -77, 1, 'tile_ground_volcanic_path');
  paintLine(layers, -64, 1, -64, -8, 'tile_ground_volcanic_path');
  paintLine(layers, -63, 1, -63, -8, 'tile_ground_volcanic_path');
  paintLine(layers, -84, 1, -91, 1, 'tile_ground_volcanic_path');
  paintLine(layers, -91, 1, -91, -8, 'tile_ground_volcanic_path');
  paintLine(layers, -90, 1, -90, -8, 'tile_ground_volcanic_path');

  // ROTA QUEBRÁVEL #1 (Atalho Oeste no Nível 1): barreira de rochas vulcânicas quebráveis bloqueando o atalho!
  for (let x = -94; x <= -89; x++) {
    setCell(layers, 'solid', x, -2, 'nature_rock_volcanic_boulder');
  }
  setCell(layers, 'solid', -88, -2, 'nature_rock_volcanic');
  setCell(layers, 'solid', -95, -2, 'nature_rock_volcanic');
  setCell(layers, 'solid', -86, 0, 'prop_volcanic_sign');

  // Trilhas no Nível 2: Escada (-64..-63, -11) -> Caverna (-78..-77, -22) & Escada do Cume (-68..-67, -22)
  paintLine(layers, -64, -11, -64, -18, 'tile_ground_volcanic_path');
  paintLine(layers, -63, -11, -63, -18, 'tile_ground_volcanic_path');
  paintLine(layers, -64, -18, -77, -18, 'tile_ground_volcanic_path');
  paintLine(layers, -78, -18, -78, -22, 'tile_ground_volcanic_path');
  paintLine(layers, -77, -18, -77, -22, 'tile_ground_volcanic_path');
  paintLine(layers, -68, -18, -68, -22, 'tile_ground_volcanic_path');
  paintLine(layers, -67, -18, -67, -22, 'tile_ground_volcanic_path');
  // Conexão do Atalho Oeste no Nível 2
  paintLine(layers, -91, -11, -91, -16, 'tile_ground_volcanic_path');
  paintLine(layers, -91, -16, -78, -16, 'tile_ground_volcanic_path');

  // ROTA QUEBRÁVEL #2 (Mirante Secreto do Ninho de Obsidiana — Leste do Nível 2, x=-61..-57, y=-21..-12)
  for (let y = -16; y <= -13; y++) {
    setCell(layers, 'solid', -61, y, 'nature_rock_volcanic_boulder');
  }
  setCell(layers, 'solid', -61, -17, 'nature_rock_volcanic');
  setCell(layers, 'solid', -61, -12, 'nature_rock_volcanic');
  setCell(layers, 'ground', -58, -19, 'tile_ground_magma_cracks');
  setCell(layers, 'solid', -58, -18, 'struct_dragon_nest_magma');
  setCell(layers, 'solid', -58, -15, 'prop_volcanic_crystal_purple');
  setCell(layers, 'solid', -57, -19, 'prop_volcanic_crystal_red');

  // Nível 3 — Arena Monumental da Cratera do Boss Ignis!
  for (let y = -33; y <= -27; y++) {
    for (let x = -81; x <= -69; x++) {
      setCell(layers, 'ground', x, y, 'tile_ground_volcanic_path');
    }
  }
  for (let x = -81; x <= -69; x++) {
    setCell(layers, 'ground', x, -34, 'tile_ground_magma_cracks');
  }
  paintLine(layers, -68, -25, -68, -27, 'tile_ground_volcanic_path');
  paintLine(layers, -67, -25, -67, -27, 'tile_ground_volcanic_path');
  for (const [bx, by] of [[-82, -33], [-68, -33], [-82, -27], [-68, -27]]) {
    setCell(layers, 'solid', bx, by, 'struct_magma_brazier');
  }
  setCell(layers, 'characters', -75, -30, 'dragon_land_magma'); // Boss Ignis no Cume!

  // Dragões Vulcânicos adicionais patrulhando longe do acampamento dos NPCs (Níveis 0, 1 e 2)
  setCell(layers, 'characters', -92, 5, 'dragon_land_boulder');  // Terran patrulhando o campo oeste (Nível 1)
  setCell(layers, 'characters', -68, -4, 'dragon_land_boulder'); // Terran próximo às pontes de lava (Nível 1)
  setCell(layers, 'characters', -88, -14, 'dragon_land_magma');  // Ignis jovem vigiando a encosta oeste (Nível 2)
  setCell(layers, 'characters', -82, 23, 'dragon_land_boulder'); // Terran guardando a Clareira de Cristais (Nível 0)

  // Esporão Sul (Nível 0) + ROTA QUEBRÁVEL #3 (Clareira Secreta de Cristais & Baú Raro!)
  paintLine(layers, -55, 12, -55, 18, 'tile_ground_volcanic_path');
  paintLine(layers, -55, 18, -62, 18, 'tile_ground_volcanic_path');
  paintLine(layers, -62, 17, -62, 21, 'tile_ground_volcanic_path');
  paintLine(layers, -62, 21, -76, 21, 'tile_ground_volcanic_path');
  setCell(layers, 'characters', -67, 20, 'dragon_land_boulder'); // Patrulha de Terran

  // Barreira de rochas quebráveis fechando a Clareira de Cristais no extremo sudoeste (x=-77, y=19..23)
  for (let y = 19; y <= 23; y++) {
    setCell(layers, 'solid', -77, y, 'nature_rock_volcanic_boulder');
  }
  setCell(layers, 'solid', -77, 18, 'nature_rock_volcanic');
  setCell(layers, 'solid', -77, 24, 'nature_rock_volcanic');
  setCell(layers, 'solid', -84, 21, 'struct_treasure_chest_rare', {
    extra: { chestId: 'chest_volcanic_ridge', rewardGold: 300, rewardItem: { id: 'iron_ore', name: 'Minério de Ferro', count: 5 } }
  });
  setCell(layers, 'solid', -87, 20, 'prop_volcanic_crystal_blue');
  setCell(layers, 'solid', -82, 19, 'prop_volcanic_crystal_red');
  setCell(layers, 'solid', -85, 23, 'prop_volcanic_crystal_purple');

  // ==========================================================================
  // COMPLEXIDADE AMBIENTAL: ÁRVORES MORTAS, PICOS, ROCHAS, CRISTAIS, CRÂNIOS E CAPIM SECO
  // ==========================================================================
  const deadTrees = [
    [-48, -10], [-48, 4], [-36, 7], [-52, 21], [-70, 22], [-88, 19],
    [-68, 4], [-94, 5], [-88, -14], [-72, -14], [-88, -33], [-65, -34],
    [-105, -14], [-105, 0]
  ];
  for (const [tx, ty] of deadTrees) placeIfFree('solid', tx, ty, 'nature_tree_dead_volcanic');

  const rockSpires = [
    [-49, -22], [-50, -30], [-98, -32], [-99, -22], [-106, -6],
    [-95, -5], [-60, 5], [-89, -20], [-87, -29], [-65, -30], [-74, 23]
  ];
  for (const [sx, sy] of rockSpires) placeIfFree('solid', sx, sy, 'nature_spire_volcanic');

  const skulls = [
    [-58, 3], [-74, -4], [-86, -12], [-72, 19], [-82, -29], [-47, 8]
  ];
  for (const [kx, ky] of skulls) placeIfFree('solid', kx, ky, 'prop_volcanic_skull');

  const crystals = [
    [-93, 6, 'prop_volcanic_crystal_purple'], [-75, 5, 'prop_volcanic_crystal_red'],
    [-59, -5, 'prop_volcanic_crystal_blue'], [-92, -19, 'prop_volcanic_crystal_red'],
    [-85, -34, 'prop_volcanic_crystal_blue'], [-64, -34, 'prop_volcanic_crystal_purple'],
    [-52, 23, 'prop_volcanic_crystal_red'], [-73, 22, 'prop_volcanic_crystal_blue']
  ];
  for (const [cx, cy, tid] of crystals) placeIfFree('solid', cx, cy, tid);

  const scatteredRocks = [
    [-47, -6], [-49, 1], [-51, 8], [-58, 7], [-66, 7], [-68, -2], [-75, -6],
    [-88, 5], [-95, 2], [-96, -7], [-92, -13], [-74, -12], [-66, -14],
    [-87, -31], [-65, -26], [-80, -35], [-72, -35], [-57, 22], [-64, 23],
    [-71, 18], [-80, 23], [-89, 23], [-103, -18], [-104, -10], [-103, 3],
    [-49, -16], [-52, -25], [-97, -28], [-37, -11], [-42, -11], [-36, 9]
  ];
  for (const [rx, ry] of scatteredRocks) placeIfFree('solid', rx, ry, 'nature_rock_volcanic');

  const burntGrass = [
    [-42, -7], [-37, 1], [-47, 3], [-57, 4], [-61, -3], [-70, 2], [-86, 4],
    [-93, -5], [-74, -16], [-65, -15], [-84, -30], [-67, -28], [-60, 20],
    [-70, 21], [-81, 20], [-51, 19], [-49, -4], [-58, -6], [-90, -18]
  ];
  for (const [gx, gy] of burntGrass) {
    if (hasLand(gx, gy) && !layers.decor[keyOf(gx, gy)] && !layers.solid[keyOf(gx, gy)]) {
      setCell(layers, 'decor', gx, gy, 'tile_decor_burnt_grass');
    }
  }
}

// ============================================================================
// 3. ILHA DA TEMPESTADE (Ato 4) — Arquipélago de 4 Ilhotas em Penhascos & Farol
// ============================================================================
function buildStormIsland(layers) {
  const r = REGIONS.ilha_tempestade;
  clearRegion(layers, r);

  const isLand = (x, y) => {
    // Ilhota 1: Cais do Kai (Oeste)
    const i1 = Math.hypot((x - 107) / 8.0, (y - 0) / 9.0) <= 1.0;
    // Ilhota 2: Penhasco dos Ventos (Norte-Centro)
    const i2 = Math.hypot((x - 127) / 9.2, (y + 15) / 8.5) <= 1.0;
    // Ilhota 3: Ruínas da Torre Elétrica (Sul-Centro)
    const i3 = Math.hypot((x - 128) / 9.5, (y - 10) / 8.0) <= 1.0;
    // Ilhota 4: Pico do Farol da Tempestade (Extremo Leste)
    const i4 = Math.hypot((x - 144) / 6.8, (y + 5) / 10.5) <= 1.0;

    return i1 || i2 || i3 || i4;
  };

  paintOrganicLand(layers, r, isLand, 'tile_ground_storm_stone');

  // --- Ilhota 1: Cais do Kai (Oeste) ---
  setCell(layers, 'solid', 98, -3, 'struct_wooden_pier');
  setCell(layers, 'solid', 96, -3, 'struct_barnabe_ferry');
  paintLine(layers, 100, -2, 114, -2, 'tile_ground_cobblestone');
  paintLine(layers, 107, -2, 107, 6, 'tile_ground_cobblestone');
  setCell(layers, 'solid', 103, -6, 'prop_tent_adventurer');
  setCell(layers, 'solid', 109, -6, 'struct_water_well');
  setCell(layers, 'solid', 106, -5, 'struct_lantern_post');
  setCell(layers, 'decor', 105, 1, 'prop_animated_campfire');
  setCell(layers, 'characters', 107, -1, 'npc_shark_surfer'); // Kai

  // --- Pontes entre as 4 Ilhotas (caminhos reais sobre o oceano!) ---
  // Ponte 1 -> Ilhota 2 (Norte-Centro) em x: 114..120, y: -7
  for (let bx = 114; bx <= 120; bx += 2) {
    setCell(layers, 'solid', bx, -7, 'struct_bridge_wood_horiz', { collider: { enabled: false } });
  }
  paintLine(layers, 111, -2, 114, -7, 'tile_ground_cobblestone');

  // Ponte 1 -> Ilhota 3 (Sul-Centro) em x: 114..120, y: 6
  for (let bx = 114; bx <= 120; bx += 2) {
    setCell(layers, 'solid', bx, 6, 'struct_bridge_wood_horiz', { collider: { enabled: false } });
  }
  paintLine(layers, 107, 6, 114, 6, 'tile_ground_cobblestone');

  // Ponte 2 -> Ilhota 3 (Vertical) em x: 127, y: -6..1
  for (let by = -6; by <= 1; by += 2) {
    setCell(layers, 'solid', 127, by, 'struct_bridge_wood_vert', { collider: { enabled: false } });
  }

  // Ponte 2 -> Ilhota 4 (Farol) em x: 136..139, y: -11
  for (let bx = 136; bx <= 138; bx += 2) {
    setCell(layers, 'solid', bx, -11, 'struct_bridge_wood_horiz', { collider: { enabled: false } });
  }

  // --- Ilhota 2: Penhasco dos Ventos (Ninho de Zephyra + Zephyr & Astra) ---
  buildPlateau(layers, { minX: 122, maxX: 132, minY: -21, maxY: -15 }, 'tile_cliff_storm', {
    stairsXs: [126, 127]
  });
  paintLine(layers, 121, -7, 126, -13, 'tile_ground_cobblestone');
  setCell(layers, 'characters', 123, -11, 'char_eagle_archer_m'); // Zephyr
  setCell(layers, 'characters', 130, -11, 'char_eagle_archer_f'); // Astra
  setCell(layers, 'solid', 124, -12, 'struct_lantern_post');
  // Topo do Penhasco dos Ventos: Ninho escondido + Zephyra!
  for (let y = -19; y <= -16; y++) {
    for (let x = 125; x <= 129; x++) {
      setCell(layers, 'ground', x, y, 'tile_ground_stone_mosaic');
    }
  }
  setCell(layers, 'solid', 127, -19, 'struct_dragon_nest_generic');
  setCell(layers, 'characters', 127, -17, 'dragon_fly_zephyr');

  // --- Ilhota 3: Ruínas da Torre Elétrica + Entrada de cave_storm ---
  for (let y = 5; y <= 13; y++) {
    for (let x = 123; x <= 133; x++) {
      setCell(layers, 'ground', x, y, 'tile_ground_stone_mosaic');
    }
  }
  setCell(layers, 'solid', 126, 6, 'struct_storm_ruin_arch');
  // Entrada física da Ruína Elétrica Subterrânea (cave_storm)
  setCell(layers, 'solid', 131, 6, 'struct_cave_storm', {
    extra: { indoorTarget: 'cave_storm' }
  });
  // 4 Pilares de Trovão ao redor da praça elétrica
  for (const [px, py] of [[123, 5], [134, 5], [123, 12], [134, 12]]) {
    setCell(layers, 'solid', px, py, 'struct_thunder_pillar');
  }
  // Baú escondido atrás das rochas no extremo sul da ilhota
  setCell(layers, 'solid', 128, 15, 'struct_treasure_chest_rare', {
    extra: { chestId: 'chest_storm_overworld', rewardGold: 300, rewardItem: { id: 'celestial_essence', name: 'Essência Celestial', count: 1 } }
  });

  // --- Ilhota 4: Pico do Farol da Tempestade (Boss Volt no topo) ---
  buildPlateau(layers, { minX: 140, maxX: 149, minY: -13, maxY: -2 }, 'tile_cliff_storm', {
    stairsXs: [144, 145],
    openWestYs: [-11, -10]
  });
  setCell(layers, 'ground', 140, -11, 'struct_ramp_stone_east');
  // Arena do Farol
  for (let y = -7; y <= -3; y++) {
    for (let x = 142; x <= 147; x++) {
      setCell(layers, 'ground', x, y, 'tile_ground_stone_mosaic');
    }
  }
  // Farol Gigante da Tempestade (4x6) no pico norte do platô
  setCell(layers, 'solid', 143, -13, 'struct_storm_lighthouse');
  setCell(layers, 'solid', 141, -6, 'struct_thunder_pillar');
  setCell(layers, 'solid', 148, -6, 'struct_thunder_pillar');
  // Boss Volt guardando o Farol!
  setCell(layers, 'characters', 145, -5, 'dragon_fly_storm');

  // Rochas de tempestade espalhadas
  for (const [rx, ry] of [[102, 5], [111, 3], [121, 13], [135, 14], [142, 2], [147, 1]]) {
    if (isLand(rx, ry)) setCell(layers, 'solid', rx, ry, 'nature_rock_boulder');
  }
}

function main() {
  const data = JSON.parse(fs.readFileSync(DEFAULT_MAP_PATH, 'utf8'));
  const args = new Set(process.argv.slice(2));
  const onlyArg = process.argv.find(a => a.startsWith('--only='))?.split('=')[1] || null;

  // Snapshots de integridade para garantir 100% intactas Ilha Lua e Ilha Vulcânica editada pelo Admin
  const countRegionGround = (minX, maxX, minY, maxY) => Object.keys(data.layers.ground).filter(k => {
    const [x, y] = k.split(',').map(Number);
    return x >= minX && x <= maxX && y >= minY && y <= maxY;
  }).length;

  const luaCountBefore = countRegionGround(0, 70, -25, 20);
  const volcanicCountBefore = countRegionGround(-112, -24, -44, 34);

  if (!onlyArg || onlyArg === 'glacial') buildGlacialIsland(data.layers);
  if (onlyArg === 'volcanic' || args.has('--include-volcanic')) buildVolcanicIsland(data.layers);
  if (onlyArg === 'storm') buildStormIsland(data.layers);

  const luaCountAfter = countRegionGround(0, 70, -25, 20);
  const volcanicCountAfter = countRegionGround(-112, -24, -44, 34);

  if (luaCountBefore !== luaCountAfter) {
    throw new Error(`Integridade violada! Ilha Lua mudou de ${luaCountBefore} para ${luaCountAfter}`);
  }
  if (!args.has('--include-volcanic') && onlyArg !== 'volcanic' && volcanicCountBefore !== volcanicCountAfter) {
    throw new Error(`Integridade violada! Ilha Vulcânica do Admin mudou de ${volcanicCountBefore} para ${volcanicCountAfter}`);
  }

  // Sobe worldVersion para atualizar automaticamente saves locais e Firestore
  data.worldVersion = Math.max(Number(data.worldVersion) || 2, 2) + 1;

  const serialized = JSON.stringify(data);
  fs.writeFileSync(DEFAULT_MAP_PATH, serialized, 'utf8');
  console.log(`Updated ${DEFAULT_MAP_PATH} (worldVersion=${data.worldVersion}, Ilha Lua intact: ${luaCountAfter} tiles)`);

  if (fs.existsSync(SERVER_MAP_PATH)) {
    fs.writeFileSync(SERVER_MAP_PATH, serialized, 'utf8');
    console.log(`Synced ${SERVER_MAP_PATH}`);
  }

  // Resumo por ilha
  for (const [name, region] of Object.entries(REGIONS)) {
    let ground = 0, solid = 0, decor = 0, chars = 0, colliders = 0;
    for (const [k, v] of Object.entries(data.layers.ground)) {
      const [x, y] = k.split(',').map(Number);
      if (inRect(x, y, region) && v.tileId !== 'water-wind-waker') ground++;
    }
    for (const [k, v] of Object.entries(data.layers.solid)) {
      const [x, y] = k.split(',').map(Number);
      if (inRect(x, y, region) && v.isRoot) solid++;
    }
    for (const [k, v] of Object.entries(data.layers.decor)) {
      const [x, y] = k.split(',').map(Number);
      if (inRect(x, y, region) && v.isRoot) decor++;
    }
    for (const [k, v] of Object.entries(data.layers.characters)) {
      const [x, y] = k.split(',').map(Number);
      if (inRect(x, y, region) && v.isRoot) chars++;
    }
    for (const [k, v] of Object.entries(data.layers.colliders)) {
      const [x, y] = k.split(',').map(Number);
      if (inRect(x, y, region) && v.isRoot) colliders++;
    }
    console.log(`  ${name}: land=${ground}, solidRoots=${solid}, decorRoots=${decor}, characters=${chars}, colliders=${colliders}`);
  }
}

main();
