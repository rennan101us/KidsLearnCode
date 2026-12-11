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
  ilha_glacial: { minX: 6, maxX: 62, minY: 46, maxY: 96 },
  ilha_vulcanica: { minX: -84, maxX: -25, minY: -28, maxY: 22 },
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
// 1. ILHA GLACIAL (Ato 2) — Fiorde em Meia-Lua + Lago Congelado + Pico dos Icebergs
// ============================================================================
function buildGlacialIsland(layers) {
  const r = REGIONS.ilha_glacial;
  clearRegion(layers, r);

  const isLand = (x, y) => {
    // Corpo principal em meia-lua / fiorde orgânico
    const dx = (x - 34) / 24;
    const dy = (y - 72) / 21;
    const mainOval = (dx * dx + dy * dy) <= 1.0;

    // Baía abrigada do porto ao norte (recorte orgânico no fiorde)
    const bayDx = (x - 33) / 6.2;
    const bayDy = (y - 49) / 4.2;
    const inNorthBay = (bayDx * bayDx + bayDy * bayDy) < 1.0 && y <= 52;

    // Península oeste (Pico dos Icebergs)
    const westDx = (x - 18) / 9.5;
    const westDy = (y - 62) / 13.5;
    const inWestPeninsula = (westDx * westDx + westDy * westDy) <= 1.0;

    // Promontório leste (Caverna e Cachoeira)
    const eastDx = (x - 50) / 9.0;
    const eastDy = (y - 64) / 11.5;
    const inEastPromontory = (eastDx * eastDx + eastDy * eastDy) <= 1.0;

    // Ilhota Glacial do Sudeste (separada por um canal estreito de água)
    const seDx = (x - 51) / 6.5;
    const seDy = (y - 86) / 5.5;
    const inSeIslet = (seDx * seDx + seDy * seDy) <= 1.0;

    // Canal entre o corpo principal e a ilhota SE
    const inSeChannel = (x >= 44 && x <= 57 && y >= 78 && y <= 80);

    if (inSeIslet) return true;
    if (inSeChannel) return false;
    if (inNorthBay) return false;
    return mainOval || inWestPeninsula || inEastPromontory;
  };

  paintOrganicLand(layers, r, isLand, 'tile_ground_snow');

  // --- Lago Congelado central (Mini-puzzle Ice Slide no overworld) + Ilhota do Ninho de Glacius ---
  for (let y = 70; y <= 81; y++) {
    for (let x = 23; x <= 41; x++) {
      const dist = Math.hypot((x - 32) / 9.5, (y - 75.5) / 6.0);
      if (dist <= 1.0) {
        setCell(layers, 'ground', x, y, 'tile_ground_ice');
      }
    }
  }
  // Ilhota nevada central (x: 30..34, y: 74..77)
  for (let y = 74; y <= 77; y++) {
    for (let x = 30; x <= 34; x++) {
      setCell(layers, 'ground', x, y, 'tile_ground_snow');
    }
  }
  // Rochas-guia do puzzle de gelo no overworld (entrada por norte (32,69) -> desliza até (32,74)!)
  // Mais rochas laterais para dar sensação de lago glacial esculpido
  for (const [rx, ry] of [[26, 73], [28, 78], [37, 73], [36, 79], [25, 76], [39, 76]]) {
    setCell(layers, 'solid', rx, ry, 'nature_rock_ice');
  }
  // Ninho escondido de Glacius na ilhota central!
  setCell(layers, 'solid', 32, 75, 'struct_dragon_nest_frost');

  // --- Porto do Barnabé na Baía Norte ---
  setCell(layers, 'solid', 31, 51, 'struct_wooden_pier');
  setCell(layers, 'solid', 34, 49, 'struct_barnabe_ferry');

  // --- Acampamento Polar do Pingo (Tier 0, x: 26..38, y: 54..62) ---
  paintLine(layers, 32, 53, 32, 68, 'tile_ground_cobblestone');
  paintLine(layers, 22, 68, 46, 68, 'tile_ground_cobblestone');
  paintLine(layers, 32, 60, 44, 60, 'tile_ground_cobblestone');
  setCell(layers, 'solid', 27, 56, 'struct_polar_igloo');
  setCell(layers, 'solid', 35, 56, 'struct_polar_igloo');
  setCell(layers, 'decor', 31, 59, 'prop_animated_campfire');
  setCell(layers, 'solid', 30, 56, 'struct_lantern_post');
  setCell(layers, 'solid', 34, 59, 'struct_water_well');
  setCell(layers, 'characters', 32, 57, 'npc_penguin_angler');

  // --- Tier 1 (Leste): Platô da Caverna dos Icebergs & Cachoeira Glacial ---
  buildPlateau(layers, { minX: 43, maxX: 55, minY: 57, maxY: 69 }, 'tile_cliff_glacial', {
    stairsXs: [45, 46]
  });
  // Cachoeira glacial caindo do paredão leste em x=51, y=69..71
  setCell(layers, 'decor', 51, 69, 'tile_animated_waterfall_topo');
  setCell(layers, 'decor', 51, 70, 'tile_animated_waterfall_corpo');
  setCell(layers, 'decor', 51, 71, 'tile_animated_waterfall_base');
  // Poça de água na base da cachoeira
  for (let wx = 50; wx <= 52; wx++) {
    setCell(layers, 'ground', wx, 72, 'water-wind-waker');
    setCell(layers, 'ground', wx, 73, 'water-wind-waker');
  }
  // Entrada física da Caverna dos Icebergs (2x2) conectada ao IndoorSceneManager
  setCell(layers, 'solid', 48, 59, 'struct_cave_glacial', {
    extra: { indoorTarget: 'cave_glacial' }
  });
  paintLine(layers, 45, 69, 49, 62, 'tile_ground_cobblestone');
  // Heróis noturnos Vlad & Carmilla perto da caverna
  setCell(layers, 'characters', 46, 63, 'char_bat_vampire_m');
  setCell(layers, 'characters', 52, 63, 'char_bat_vampire_f');
  setCell(layers, 'decor', 47, 62, 'prop_animated_campfire');

  // --- Tier 2 (Oeste): Pico dos Icebergs (Arena do Boss Glacius) ---
  buildPlateau(layers, { minX: 12, maxX: 24, minY: 54, maxY: 65 }, 'tile_cliff_glacial', {
    stairsXs: [21, 22]
  });
  // Arena de mosaico no topo do Pico
  for (let y = 57; y <= 62; y++) {
    for (let x = 15; x <= 21; x++) {
      setCell(layers, 'ground', x, y, 'tile_ground_stone_mosaic');
    }
  }
  paintLine(layers, 21, 65, 18, 62, 'tile_ground_cobblestone');
  setCell(layers, 'solid', 14, 57, 'struct_lantern_post');
  setCell(layers, 'solid', 22, 57, 'struct_lantern_post');
  setCell(layers, 'characters', 18, 59, 'dragon_water_frost'); // Boss Glacius no topo!

  // --- Ponte para Ilhota SE + Câmara secreta de Gelo Eterno (Backtracking com Ignis) ---
  for (let by = 78; by <= 80; by += 2) {
    setCell(layers, 'solid', 48, by, 'struct_bridge_wood_vert', { collider: { enabled: false } });
  }
  // Parede de Gelo Eterno protegendo um tesouro raro no extremo SE
  setCell(layers, 'solid', 51, 84, 'struct_eternal_ice_wall');
  setCell(layers, 'solid', 52, 84, 'struct_eternal_ice_wall');
  setCell(layers, 'solid', 50, 85, 'nature_rock_ice');
  setCell(layers, 'solid', 53, 85, 'nature_rock_ice');
  setCell(layers, 'solid', 50, 86, 'nature_rock_ice');
  setCell(layers, 'solid', 53, 86, 'nature_rock_ice');
  setCell(layers, 'solid', 51, 87, 'nature_rock_ice');
  setCell(layers, 'solid', 52, 87, 'nature_rock_ice');
  setCell(layers, 'solid', 51, 86, 'struct_treasure_chest_rare', {
    extra: { chestId: 'chest_glacial_overworld', rewardGold: 250, rewardItem: { id: 'blue_pearl', name: 'Pérola Azul', count: 2 } }
  });
  // Nox patrulhando a enseada escura do sul
  setCell(layers, 'characters', 46, 85, 'dragon_water_abyss');

  // --- Floresta de Pinheiros Nevados & Rochas de Gelo (com espaçamento para 2x3) ---
  const pines = [
    [14, 71], [17, 74], [19, 80], [24, 84], [30, 86], [37, 86],
    [40, 54], [44, 52], [13, 50], [21, 50], [54, 73]
  ];
  for (const [px, py] of pines) {
    if (isLand(px, py) && isLand(px + 1, py + 2)) {
      setCell(layers, 'solid', px, py, 'nature_pine_snow');
    }
  }
  const extraIceRocks = [
    [15, 68], [26, 65], [39, 64], [21, 77], [43, 74], [34, 88], [27, 88]
  ];
  for (const [rx, ry] of extraIceRocks) {
    if (isLand(rx, ry)) setCell(layers, 'solid', rx, ry, 'nature_rock_ice');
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

function buildVolcanicIsland(layers) {
  const r = REGIONS.ilha_vulcanica;
  clearRegion(layers, r);

  // Silhueta orgânica vulcânica com maciço NW, enseada leste abrigada e esporão sul
  const isLand = (x, y) => {
    const mainBody = Math.hypot((x + 58) / 21.5, (y + 3.5) / 20.5) <= 1.0;
    const nwMassif = Math.hypot((x + 63) / 16.5, (y + 14.5) / 12.5) <= 1.0;
    const eastLanding = Math.hypot((x + 39) / 7.2, (y + 1.5) / 9.5) <= 1.0;
    const southSpur = Math.hypot((x + 58) / 14.5, (y - 10.5) / 7.8) <= 1.0;

    // Enseada abrigada do píer do Barnabé a leste
    const eastCove = (x >= -34 && x <= -27 && y >= -5 && y <= 1);
    if (eastCove) return false;

    return mainBody || nwMassif || eastLanding || southSpur;
  };

  const landSet = paintOrganicLand(layers, r, isLand, 'tile_ground_basalt');
  const hasLand = (x, y) => landSet.has(keyOf(x, y));

  // --- Costa com Relevo estilo Zelda: falésia de basalto rente à costa sul (sem frestas nas diagonais) ---
  for (let y = r.minY; y <= r.maxY; y++) {
    for (let x = r.minX; x <= r.maxX; x++) {
      if (!hasLand(x, y)) continue;
      // Mantém a enseada do porto (x >= -37, y entre -6 e 2) como praia baixa acessível
      if (x >= -37 && y >= -6 && y <= 2) continue;

      const s = hasLand(x, y + 1);
      const w = hasLand(x - 1, y);
      const e = hasLand(x + 1, y);
      const sw = hasLand(x - 1, y + 1);
      const se = hasLand(x + 1, y + 1);
      const wy = y + 1;

      // Só aplica falésia costeira em segmentos horizontais contínuos da costa sul (evita blocos soltos nas diagonais)
      if (!s && w && e && wy <= r.maxY && !hasLand(x, wy)) {
        // Fecha a borda sul do tile de terra com basalto cheio para encaixar 100% rente à falésia abaixo
        setCell(layers, 'ground', x, y, 'tile_ground_basalt');
        setCell(layers, 'ground', x, wy, 'water-wind-waker');
        let coastTile = 'tile_cliff_volcanic_coast_s';
        if (sw && !se) coastTile = 'tile_cliff_volcanic_coast_s';
        else if (!hasLand(x - 2, y) && !sw) coastTile = 'tile_cliff_volcanic_coast_sw';
        else if (!hasLand(x + 2, y) && !se) coastTile = 'tile_cliff_volcanic_coast_se';
        setCell(layers, 'solid', x, wy, coastTile);
      }
    }
  }

  // --- Porto do Barnabé na Enseada Leste (Coordenada fixa de desembarque: -36, -2) ---
  setCell(layers, 'solid', -34, -3, 'struct_wooden_pier');
  setCell(layers, 'solid', -32, -3, 'struct_barnabe_ferry');

  // --- Nível 0 (Leste): Acampamento de Expedição do Dr. Arquimedes ---
  paintLine(layers, -35, -2, -41, -2, 'tile_ground_volcanic_path');
  paintLine(layers, -41, -2, -41, 7, 'tile_ground_volcanic_path');
  paintLine(layers, -41, 7, -50, 7, 'tile_ground_volcanic_path');
  paintLine(layers, -49, 7, -49, 6, 'tile_ground_volcanic_path');
  paintLine(layers, -50, 7, -50, 6, 'tile_ground_volcanic_path');
  setCell(layers, 'solid', -40, -7, 'prop_tent_adventurer');
  setCell(layers, 'decor', -40, -4, 'prop_animated_campfire');
  setCell(layers, 'solid', -37, -5, 'struct_lantern_post');
  setCell(layers, 'characters', -39, -3, 'npc_owl_professor'); // Dr. Arquimedes

  // --- Nível 1 (Encosta / Platô da Forja Antiga): minX=-73..maxX=-46, minY=-10..maxY=3 ---
  // Paredão sul de 2 tiles em y=4..5, escada esculpida em x=-50..-49, lavafall dupla em x=-64..-63
  buildZeldaVolcanicMountain(layers, { minX: -73, maxX: -46, minY: -10, maxY: 3 }, {
    stairsXs: [-50, -49],
    lavafallXs: [-64, -63],
    skipNorthFromX: -73,
    skipNorthToX: -51
  });

  // --- Nível 2 (Cume / Cratera do Vulcão): minX=-72..maxX=-52, minY=-22..maxY=-13 ---
  // Paredão sul de 2 tiles em y=-12..-11 (ergue-se direto da metade norte do Nível 1!)
  // Entrada da Caverna Vulcânica (2x2) ESCAVADA na parede da montanha em x=-66..-65, y=-12..-11!
  // Escada esculpida subindo para a Cratera em x=-56..-55, y=-12..-11!
  // Lavafall da Cratera em x=-70, caindo numa bacia de magma contida em y=-10..-9!
  buildZeldaVolcanicMountain(layers, { minX: -72, maxX: -52, minY: -22, maxY: -13 }, {
    stairsXs: [-56, -55],
    lavafallXs: [-70],
    cave: { x: -66, tileId: 'struct_cave_volcanic', indoorTarget: 'cave_volcanic' }
  });

  // --- Bacia de Magma Contida no Nível 1 (recebe a Lavafall do Cume em -70,-10) ---
  for (let y = -10; y <= -8; y++) {
    for (let x = -71; x <= -69; x++) {
      setCell(layers, 'ground', x, y, 'magma-animated');
    }
  }
  // Canal estreito de fendas quentes alimentando a lavafall do Nível 1 (x=-64..-63, y=2..3)
  for (let y = 2; y <= 3; y++) {
    setCell(layers, 'ground', -64, y, 'magma-animated');
    setCell(layers, 'ground', -63, y, 'magma-animated');
  }

  // --- Pátio da Forja Antiga no Nível 1 (Brutus, Ragnar, Lyra + caminhos para Caverna e Cume) ---
  for (let y = -5; y <= 1; y++) {
    for (let x = -61; x <= -52; x++) {
      setCell(layers, 'ground', x, y, 'tile_ground_volcanic_path');
    }
  }
  // Fendas de magma decorativas ao redor da forja
  for (const [mx, my] of [[-62, -4], [-62, -3], [-62, -2], [-51, -4], [-51, -3], [-61, 2], [-60, 2]]) {
    setCell(layers, 'ground', mx, my, 'tile_ground_magma_cracks');
  }
  // Trilhas ligando Escada Sul -> Forja -> Caverna (x=-65,-10) e Escada do Cume (x=-56,-10)
  paintLine(layers, -50, 3, -50, -1, 'tile_ground_volcanic_path');
  paintLine(layers, -50, -1, -52, -1, 'tile_ground_volcanic_path');
  paintLine(layers, -56, -5, -56, -10, 'tile_ground_volcanic_path');
  paintLine(layers, -55, -5, -55, -10, 'tile_ground_volcanic_path');
  paintLine(layers, -56, -8, -65, -8, 'tile_ground_volcanic_path');
  paintLine(layers, -65, -8, -65, -10, 'tile_ground_volcanic_path');
  paintLine(layers, -66, -8, -66, -10, 'tile_ground_volcanic_path');

  setCell(layers, 'solid', -58, -5, 'struct_forge_ruin');
  setCell(layers, 'solid', -61, -4, 'struct_magma_brazier');
  setCell(layers, 'solid', -53, -4, 'struct_magma_brazier');
  setCell(layers, 'characters', -56, -2, 'npc_bull_blacksmith'); // Brutus
  setCell(layers, 'characters', -60, 0, 'char_wolf_hunter_m'); // Ragnar
  setCell(layers, 'characters', -53, 0, 'char_wolf_hunter_f'); // Lyra

  // --- Arena da Cratera no Nível 2 (Boss Ignis + Ninho de Obsidiana + Braseiros) ---
  for (let y = -20; y <= -15; y++) {
    for (let x = -65; x <= -57; x++) {
      setCell(layers, 'ground', x, y, 'tile_ground_volcanic_path');
    }
  }
  // Moldura de fendas incandescentes na borda da arena
  for (let x = -65; x <= -57; x++) {
    setCell(layers, 'ground', x, -21, 'tile_ground_magma_cracks');
  }
  paintLine(layers, -56, -13, -56, -15, 'tile_ground_volcanic_path');
  paintLine(layers, -55, -13, -55, -15, 'tile_ground_volcanic_path');
  // Fonte de lava no topo oeste alimentando a lavafall em x=-70
  setCell(layers, 'ground', -70, -14, 'magma-animated');
  setCell(layers, 'ground', -70, -13, 'magma-animated');

  for (const [bx, by] of [[-66, -20], [-56, -20], [-66, -15], [-56, -15]]) {
    setCell(layers, 'solid', bx, by, 'struct_magma_brazier');
  }
  // Ninho de Obsidiana escondido na aba oeste da cratera
  setCell(layers, 'ground', -70, -19, 'tile_ground_magma_cracks');
  setCell(layers, 'solid', -70, -18, 'struct_dragon_nest_magma');
  // Boss Ignis no centro da Cratera!
  setCell(layers, 'characters', -61, -17, 'dragon_land_magma');

  // --- Nível 0 (Sul): Rio de Magma Contido (recebe Lavafall #2 em -64,6 e -63,6!) ---
  for (let x = -71; x <= -55; x++) {
    const ry = 6 + (x < -66 ? 1 : 0);
    for (let dy = 0; dy <= 2; dy++) {
      if (hasLand(x, ry + dy)) {
        setCell(layers, 'ground', x, ry + dy, 'magma-animated');
      }
    }
  }
  // Margem de basalto trincado emoldurando o rio de magma
  for (let x = -70; x <= -55; x++) {
    const sy = 9 + (x < -66 ? 1 : 0);
    if (hasLand(x, sy)) {
      setCell(layers, 'ground', x, sy, 'tile_ground_magma_cracks');
    }
  }
  // Travessia natural de pedra vulcânica para o Esporão Sul (x=-54..-53)
  for (let y = 6; y <= 11; y++) {
    setCell(layers, 'ground', -54, y, 'tile_ground_volcanic_path');
    setCell(layers, 'ground', -53, y, 'tile_ground_volcanic_path');
  }
  paintLine(layers, -53, 7, -50, 7, 'tile_ground_volcanic_path');

  // --- Esporão Sul (Patrulha de Terran + Baú Escondido) ---
  setCell(layers, 'characters', -58, 12, 'dragon_land_boulder');
  setCell(layers, 'solid', -65, 13, 'struct_treasure_chest_rare', {
    extra: { chestId: 'chest_volcanic_ridge', rewardGold: 250, rewardItem: { id: 'iron_ore', name: 'Minério de Ferro', count: 4 } }
  });

  // --- Rochas vulcânicas posicionadas com intenção (enquadrando caminhos e bordas) ---
  const volcanicRocks = [
    [-44, -10], [-47, -14], [-49, -18], [-44, 1], [-44, 5],
    [-47, 10], [-51, 13], [-62, 14], [-68, 13], [-68, 11],
    [-38, -8], [-39, 3], [-48, -9], [-68, -6], [-68, -2]
  ];
  for (const [rx, ry] of volcanicRocks) {
    if (hasLand(rx, ry) && !layers.solid[keyOf(rx, ry)] && !layers.characters[keyOf(rx, ry)]) {
      setCell(layers, 'solid', rx, ry, 'nature_rock_volcanic');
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

  // Snapshot rápido da Ilha Lua para garantir integridade 100%
  const luaCountBefore = Object.keys(data.layers.ground).filter(k => {
    const [x, y] = k.split(',').map(Number);
    return x >= 0 && x <= 70 && y >= -25 && y <= 20;
  }).length;

  buildGlacialIsland(data.layers);
  buildVolcanicIsland(data.layers);
  buildStormIsland(data.layers);

  const luaCountAfter = Object.keys(data.layers.ground).filter(k => {
    const [x, y] = k.split(',').map(Number);
    return x >= 0 && x <= 70 && y >= -25 && y <= 20;
  }).length;

  if (luaCountBefore !== luaCountAfter) {
    throw new Error(`Integridade violada! Ilha Lua ground tiles mudou de ${luaCountBefore} para ${luaCountAfter}`);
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
