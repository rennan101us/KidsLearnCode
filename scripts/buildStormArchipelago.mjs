#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const MAP_PATH = path.join(ROOT, 'src/data/defaultWorldMap.json');
const SERVER_MAP_PATH = path.join(ROOT, 'server/data/global_world_map.json');

const map = JSON.parse(fs.readFileSync(MAP_PATH, 'utf8'));

// Ensure all layers exist
for (const l of ['ground', 'decor', 'solid', 'characters', 'overhead', 'colliders']) {
  map.layers[l] = map.layers[l] || {};
}

const key = (x, y) => `${x},${y}`;

// 1. Surgically clear ONLY the Storm Archipelago region (x >= 88) — NEVER touch Ilha Lua, Vulcânica, or Glacial!
let clearedCount = 0;
for (const layerName of Object.keys(map.layers)) {
  const layer = map.layers[layerName];
  for (const k of Object.keys(layer)) {
    const [x] = k.split(',').map(Number);
    if (x >= 88) {
      delete layer[k];
      clearedCount++;
    }
  }
}
console.log(`Cleared ${clearedCount} old tiles in Storm region (x >= 88). Ilha Lua, Vulcânica & Glacial preserved 100%.`);

// Helpers
const setGround = (x, y, tileId, rot = 0) => {
  map.layers.ground[key(x, y)] = { tileId, isRoot: true, rootX: x, rootY: y, rotation: rot, flipX: false };
};

const setDecor = (x, y, tileId, gw = 1, gh = 1, extra = {}) => {
  for (let dy = 0; dy < gh; dy++) {
    for (let dx = 0; dx < gw; dx++) {
      const isRoot = dx === 0 && dy === 0;
      map.layers.decor[key(x + dx, y + dy)] = {
        tileId,
        isRoot,
        rootX: x,
        rootY: y,
        rotation: 0,
        flipX: false,
        ...(isRoot ? extra : {})
      };
    }
  }
};

const setSolid = (x, y, tileId, gw = 1, gh = 1, extra = {}) => {
  for (let dy = 0; dy < gh; dy++) {
    for (let dx = 0; dx < gw; dx++) {
      const isRoot = dx === 0 && dy === 0;
      map.layers.solid[key(x + dx, y + dy)] = {
        tileId,
        isRoot,
        rootX: x,
        rootY: y,
        rotation: extra.rotation || 0,
        flipX: false,
        ...(isRoot ? extra : {})
      };
    }
  }
};

const setChar = (x, y, tileId) => {
  map.layers.characters[key(x, y)] = {
    tileId,
    isRoot: true,
    rootX: x,
    rootY: y,
    rotation: 0,
    flipX: false,
    isCharacter: true
  };
};

// 2. Fill Archipelago Ocean backdrop (x: 88..178, y: -34..30)
for (let y = -34; y <= 30; y++) {
  for (let x = 88; x <= 178; x++) {
    setGround(x, y, 'water-wind-waker');
  }
}

// Track all land cells across the 6 islets for automatic organic coastline & sea-rock placement
const landSet = new Set();

function carveIslet(x0, y0, x1, y1, notches = []) {
  const notchSet = new Set(notches.map(([nx, ny]) => key(nx, ny)));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (notchSet.has(key(x, y))) continue;
      // Round the 4 extreme corners slightly for organic island silhouette
      const isCorner = (x === x0 || x === x1) && (y === y0 || y === y1);
      if (isCorner) continue;
      landSet.add(key(x, y));
    }
  }
}

// --- Carve the 6 Islets ---
// Ilhota 1: Porto & Acampamento (x: 98..116, y: -8..8)
carveIslet(98, -8, 116, 8, [
  [98, -7], [99, -8], [115, -8], [116, -7],
  [98, 7], [116, 7], [115, 8], [116, 0], [116, -1]
]);

// Ilhota 2: Gerador I - Circuito Sul (x: 120..138, y: 0..18)
carveIslet(120, 0, 138, 18, [
  [120, 1], [121, 0], [137, 0], [138, 1],
  [120, 17], [121, 18], [137, 18], [138, 17]
]);

// Ilhota 3: Gerador II - Circuito Leste (x: 143..163, y: 1..19)
carveIslet(143, 1, 163, 19, [
  [143, 2], [144, 1], [162, 1], [163, 2],
  [143, 18], [144, 19], [162, 19], [163, 18]
]);

// Ilhota 4: Gerador III - Caverna Elétrica & Verticalidade (x: 140..164, y: -23..-4)
carveIslet(140, -23, 164, -4, [
  [140, -22], [141, -23], [163, -23], [164, -22],
  [140, -5], [141, -4], [163, -4], [164, -5]
]);

// Ilhota 5: Pico do Farol Principal (x: 112..135, y: -28..-8)
carveIslet(112, -28, 135, -8, [
  [112, -27], [113, -28], [134, -28], [135, -27],
  [112, -9], [113, -8], [134, -8], [135, -9]
]);

// Ilhota 6: Ilhota Secreta de Ferro & Tesouro (x: 167..175, y: 9..19)
carveIslet(167, 9, 175, 19, [
  [167, 10], [168, 9], [174, 9], [175, 10],
  [167, 18], [168, 19], [174, 19], [175, 18]
]);

// 3. Paint Storm Slate interior ground + moss accents + seamless organic coastline edges/corners + south coastal cliffs
const hasLand = (x, y) => landSet.has(key(x, y));

for (const k of landSet) {
  const [x, y] = k.split(',').map(Number);
  const n = hasLand(x, y - 1);
  const s = hasLand(x, y + 1);
  const w = hasLand(x - 1, y);
  const e = hasLand(x + 1, y);

  // Interior vs coastline edge/corner
  if (n && s && w && e) {
    const hash = Math.abs((x * 73856093) ^ (y * 19349663)) % 11;
    setGround(x, y, hash < 3 ? 'tile_ground_storm_moss' : 'tile_ground_storm_stone');
  } else if (!n && !w && s && e) {
    setGround(x, y, 'tile_ground_storm_stone_outer_corner', 0);
  } else if (!n && !e && s && w) {
    setGround(x, y, 'tile_ground_storm_stone_outer_corner', 90);
  } else if (!s && !e && n && w) {
    setGround(x, y, 'tile_ground_storm_stone_outer_corner', 180);
  } else if (!s && !w && n && e) {
    setGround(x, y, 'tile_ground_storm_stone_outer_corner', 270);
  } else if (!n && s) {
    setGround(x, y, 'tile_ground_storm_stone_edge', 0);
  } else if (!e && w) {
    setGround(x, y, 'tile_ground_storm_stone_edge', 90);
  } else if (!s && n) {
    setGround(x, y, 'tile_ground_storm_stone_edge', 180);
  } else if (!w && e) {
    setGround(x, y, 'tile_ground_storm_stone_edge', 270);
  } else {
    setGround(x, y, 'tile_ground_storm_stone');
  }

  // Add south coastal cliff face directly in the water row below southern shores (giving 3D island elevation!)
  if (!s && n) {
    const swLand = hasLand(x - 1, y);
    const seLand = hasLand(x + 1, y);
    if (!swLand && seLand) {
      setSolid(x, y + 1, 'tile_cliff_storm_coast_sw');
    } else if (!seLand && swLand) {
      setSolid(x, y + 1, 'tile_cliff_storm_coast_se');
    } else {
      setSolid(x, y + 1, 'tile_cliff_storm_coast_s');
    }
  }
}

// Helper: Build a 2-tile-tall inland Storm Slate plateau with beveled rims and optional stairs opening
function buildStormPlateau(x0, y0, x1, y1, stairXs = []) {
  const stairSet = new Set(stairXs);
  // Top surface & rims
  for (let y = y0; y <= y1 - 2; y++) {
    for (let x = x0; x <= x1; x++) {
      setGround(x, y, 'tile_ground_storm_stone');
      if (y === y0 && x === x0) setSolid(x, y, 'tile_cliff_storm_rim_nw');
      else if (y === y0 && x === x1) setSolid(x, y, 'tile_cliff_storm_rim_ne');
      else if (y === y0) setSolid(x, y, 'tile_cliff_storm_rim_n');
      else if (x === x0) setSolid(x, y, 'tile_cliff_storm_rim_w');
      else if (x === x1) setSolid(x, y, 'tile_cliff_storm_rim_e');
    }
  }
  // 2-tile-tall south cliff wall (y1 - 1 = top, y1 = base)
  for (let x = x0; x <= x1; x++) {
    if (stairSet.has(x)) {
      delete map.layers.solid[key(x, y1 - 1)];
      delete map.layers.solid[key(x, y1)];
      setGround(x, y1 - 1, 'struct_stairs_wood_north');
      setGround(x, y1, 'struct_stairs_wood_north');
    } else if (x === x0) {
      setSolid(x, y1 - 1, 'tile_cliff_storm_left_top');
      setSolid(x, y1, 'tile_cliff_storm_left_base');
    } else if (x === x1) {
      setSolid(x, y1 - 1, 'tile_cliff_storm_right_top');
      setSolid(x, y1, 'tile_cliff_storm_right_base');
    } else {
      setSolid(x, y1 - 1, 'tile_cliff_storm_top');
      setSolid(x, y1, 'tile_cliff_storm_base');
    }
  }
}

// Helper: Paint copper-inlaid storm path
function paintPath(x0, y0, x1, y1) {
  for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) {
      if (hasLand(x, y)) setGround(x, y, 'tile_ground_storm_path');
    }
  }
}

// =========================================================================
// ILHOTA 1: PORTO & ACAMPAMENTO (x: 98..116, y: -8..8)
// =========================================================================
// West Pier (walkable!) + Barnabé Ferry
setDecor(96, -1, 'struct_wooden_pier', 2, 2, { collider: { enabled: false } });
setSolid(91, -2, 'struct_barnabe_ferry', 5, 3);
// Connect shore to pier cleanly
setGround(98, -1, 'tile_ground_storm_path');
setGround(98, 0, 'tile_ground_storm_path');
paintPath(98, 0, 110, 0);
paintPath(109, 0, 110, 4);
paintPath(110, 3, 116, 4);

// Dedicated NPC Camp (3 individual tents for Kai & Eagle Archers)
setSolid(101, -6, 'prop_tent_adventurer', 2, 2);
setSolid(105, -6, 'prop_tent_adventurer', 2, 2);
setSolid(109, -6, 'prop_tent_adventurer', 2, 2);
setDecor(106, -3, 'prop_animated_campfire', 1, 1);
setSolid(112, -4, 'struct_water_well', 1, 1);
setSolid(100, -1, 'struct_lantern_post', 1, 1);
setSolid(113, 2, 'struct_lantern_post', 1, 1);

// Camp NPCs
setChar(102, -3, 'npc_shark_surfer');
setChar(105, -2, 'char_eagle_archer_m');
setChar(110, -3, 'char_eagle_archer_f');

// Rare Chest #1 behind breakable iron boulder on SW cape
setSolid(101, 4, 'nature_iron_vein_boulder');
setSolid(102, 5, 'nature_rock_storm_boulder');
setSolid(100, 6, 'struct_treasure_chest_rare', 1, 1, {
  chestId: 'storm_chest_camp_reef',
  chestReward: {
    gold: 180,
    xp: 120,
    items: [
      { id: 'iron_ore', name: 'Minério de Ferro', count: 5 },
      { id: 'iron_ingot', name: 'Barra de Ferro', count: 2 }
    ]
  }
});

// Camp scenery
setSolid(113, -7, 'nature_tree_storm_pine', 2, 2);
setSolid(105, 5, 'nature_tree_storm_pine', 2, 2);
setSolid(108, 6, 'nature_iron_vein_boulder');
setSolid(113, 6, 'nature_rock_storm_boulder');

// Wooden starter bridge from Ilhota 1 -> Ilhota 2 (x: 117..119, y: 3..4)
for (let bx = 117; bx <= 119; bx++) {
  delete map.layers.solid[key(bx, 3)];
  delete map.layers.solid[key(bx, 4)];
  setDecor(bx, 3, 'struct_storm_bridge_on', 1, 1, { collider: { enabled: false } });
  setDecor(bx, 4, 'struct_storm_bridge_on', 1, 1, { collider: { enabled: false } });
}

// =========================================================================
// ELECTRIC CIRCUIT HELPER + BFS VERIFIER
// =========================================================================
const circuitsToVerify = [];

function placeCircuit(name, nodes, generatorSpec) {
  // nodes: [{ x, y, tileId, solvedRot, startRot }]
  for (const n of nodes) {
    setSolid(n.x, n.y, n.tileId, 1, 1, {
      rotation: n.startRot,
      puzzleGroup: name,
      charged: n.tileId === 'struct_storm_power_source'
    });
  }
  if (generatorSpec) {
    setSolid(generatorSpec.x, generatorSpec.y, generatorSpec.tileId, generatorSpec.gw, generatorSpec.gh, {
      puzzleGroup: name,
      bridgeGroup: generatorSpec.bridgeGroup,
      unlockMessage: generatorSpec.unlockMessage,
      charged: false
    });
  }
  circuitsToVerify.push({ name, nodes, generatorSpec });
}

// =========================================================================
// ILHOTA 2: GERADOR I - CIRCUITO SUL (x: 120..138, y: 0..18)
// =========================================================================
paintPath(120, 3, 124, 4);
paintPath(124, 4, 134, 4);
paintPath(134, 4, 138, 9);

// Circuit 1: Source(123,7) -> E(124,7) -> E(125,7) -> S(126,7) -> S(126,8) -> S(126,9) -> E(126,10) -> E(127..131,10) -> Generator(132,10, 2x2)
// Wait: let's keep it crisp and compact (7 rotatable lamp posts)!
// Source (124,7) -> (125,7)[E-W] -> (126,7)[W-S:180] -> (126,8)[N-S:0] -> (126,9)[N-S:0] -> (126,10)[N-E:0] -> (127,10)[E-W:90] -> (128,10)[E-W:90] -> Generator(129,10, 2x2)
placeCircuit('storm_gen_1', [
  { x: 124, y: 7, tileId: 'struct_storm_power_source', solvedRot: 0, startRot: 0 },
  { x: 125, y: 7, tileId: 'struct_storm_lamp_straight', solvedRot: 90, startRot: 0 },
  { x: 126, y: 7, tileId: 'struct_storm_lamp_corner', solvedRot: 180, startRot: 90 },
  { x: 126, y: 8, tileId: 'struct_storm_lamp_straight', solvedRot: 0, startRot: 90 },
  { x: 126, y: 9, tileId: 'struct_storm_lamp_straight', solvedRot: 0, startRot: 0 },
  { x: 126, y: 10, tileId: 'struct_storm_lamp_corner', solvedRot: 0, startRot: 270 },
  { x: 127, y: 10, tileId: 'struct_storm_lamp_straight', solvedRot: 90, startRot: 0 },
  { x: 128, y: 10, tileId: 'struct_storm_lamp_straight', solvedRot: 90, startRot: 0 }
], {
  x: 129, y: 10, tileId: 'struct_storm_generator', gw: 2, gh: 2,
  bridgeGroup: 'storm_bridge_1',
  unlockMessage: 'Gerador I energizado! A ponte elétrica para a Ilhota Leste foi ativada!'
});

// Scenery, iron veins & dragon on Ilhota 2
setSolid(122, 13, 'nature_tree_storm_pine', 2, 2);
setSolid(134, 14, 'nature_tree_storm_pine', 2, 2);
setSolid(122, 10, 'nature_iron_vein_boulder');
setSolid(129, 14, 'nature_iron_vein_boulder');
setSolid(133, 6, 'nature_rock_storm_boulder');
setSolid(135, 11, 'nature_rock_storm_boulder');
setChar(126, 15, 'dragon_fly_zephyr');

// Electric Bridge 1 (Ilhota 2 -> Ilhota 3, x: 139..142, y: 8..9) — LOCKED until Generator 1 is powered!
for (let bx = 139; bx <= 142; bx++) {
  delete map.layers.solid[key(bx, 8)];
  delete map.layers.solid[key(bx, 9)];
  setSolid(bx, 8, 'struct_storm_bridge_off', 1, 1, { bridgeGroup: 'storm_bridge_1' });
  setSolid(bx, 9, 'struct_storm_bridge_off', 1, 1, { bridgeGroup: 'storm_bridge_1' });
}

// =========================================================================
// ILHOTA 3: GERADOR II - CIRCUITO LESTE EM T (x: 143..163, y: 1..19)
// =========================================================================
paintPath(143, 8, 153, 9);
paintPath(151, 1, 152, 9);
paintPath(157, 13, 163, 14);

// Elevated NE Overlook Plateau with Rare Chest #2
buildStormPlateau(155, 2, 161, 7, [157, 158]);
setSolid(159, 4, 'struct_treasure_chest_rare', 1, 1, {
  chestId: 'storm_chest_gen2_cliff',
  chestReward: {
    gold: 220,
    xp: 160,
    items: [
      { id: 'iron_ore', name: 'Minério de Ferro', count: 6 },
      { id: 'iron_ingot', name: 'Barra de Ferro', count: 3 }
    ]
  }
});

// Circuit 2 (T-junction + bends):
// Source(146,12) -> (147,12)[E-W:90] -> (148,12)[Tee N-E-W:0] -> goes N to (148,11)[S-E:90] -> (149,11)[E-W:90] -> (150,11)[W-S:180] -> (150,12)[N-E:0] -> (151,12)[E-W:90] -> (152,12)[E-W:90] -> Generator(153,12, 2x2)
// Plus decoy branch at (148,13) to make the Tee meaningful!
placeCircuit('storm_gen_2', [
  { x: 146, y: 12, tileId: 'struct_storm_power_source', solvedRot: 0, startRot: 0 },
  { x: 147, y: 12, tileId: 'struct_storm_lamp_straight', solvedRot: 90, startRot: 0 },
  { x: 148, y: 12, tileId: 'struct_storm_lamp_tee', solvedRot: 0, startRot: 180 },
  { x: 148, y: 11, tileId: 'struct_storm_lamp_corner', solvedRot: 90, startRot: 270 },
  { x: 149, y: 11, tileId: 'struct_storm_lamp_straight', solvedRot: 90, startRot: 0 },
  { x: 150, y: 11, tileId: 'struct_storm_lamp_corner', solvedRot: 180, startRot: 0 },
  { x: 150, y: 12, tileId: 'struct_storm_lamp_corner', solvedRot: 0, startRot: 180 },
  { x: 151, y: 12, tileId: 'struct_storm_lamp_straight', solvedRot: 90, startRot: 0 },
  { x: 152, y: 12, tileId: 'struct_storm_lamp_straight', solvedRot: 90, startRot: 0 }
], {
  x: 153, y: 12, tileId: 'struct_storm_generator', gw: 2, gh: 2,
  bridgeGroup: 'storm_bridge_2',
  unlockMessage: 'Gerador II energizado! As pontes para a Ilhota da Caverna e a Ilhota de Ferro foram ativadas!'
});

// Scenery, iron veins & Storm Dragon on Ilhota 3
setSolid(145, 3, 'nature_tree_storm_pine', 2, 2);
setSolid(145, 16, 'nature_iron_vein_boulder');
setSolid(147, 17, 'nature_iron_vein_boulder');
setSolid(159, 10, 'nature_rock_storm_boulder');
setSolid(160, 16, 'nature_tree_storm_pine', 2, 2);
setChar(156, 16, 'dragon_fly_storm');

// Electric Bridge 2 (North: Ilhota 3 -> Ilhota 4, x: 151..152, y: -3..0)
for (let by = -3; by <= 0; by++) {
  delete map.layers.solid[key(151, by)];
  delete map.layers.solid[key(152, by)];
  setSolid(151, by, 'struct_storm_bridge_off', 1, 1, { bridgeGroup: 'storm_bridge_2' });
  setSolid(152, by, 'struct_storm_bridge_off', 1, 1, { bridgeGroup: 'storm_bridge_2' });
}

// Electric Bridge 2b (East: Ilhota 3 -> Ilhota 6 Secret Iron Islet, x: 164..166, y: 13..14)
for (let bx = 164; bx <= 166; bx++) {
  delete map.layers.solid[key(bx, 13)];
  delete map.layers.solid[key(bx, 14)];
  setSolid(bx, 13, 'struct_storm_bridge_off', 1, 1, { bridgeGroup: 'storm_bridge_2' });
  setSolid(bx, 14, 'struct_storm_bridge_off', 1, 1, { bridgeGroup: 'storm_bridge_2' });
}

// =========================================================================
// ILHOTA 4: GERADOR III - CAVERNA ELÉTRICA & VERTICALIDADE (x: 140..164, y: -23..-4)
// =========================================================================
paintPath(151, -14, 152, -4);
paintPath(140, -13, 152, -12);

// Mountain ridge on northern half with embedded struct_cave_storm (2x2)!
buildStormPlateau(143, -22, 162, -15, [157, 158]);
// Embed Cave Storm cleanly into the south cliff face at (150, -16) (2x2 spanning y=-16..-15)
delete map.layers.solid[key(150, -16)];
delete map.layers.solid[key(151, -16)];
delete map.layers.solid[key(150, -15)];
delete map.layers.solid[key(151, -15)];
setSolid(150, -16, 'struct_cave_storm', 2, 2);
setSolid(150, -13, 'struct_storm_ruin_arch', 2, 2);

// Rare Chest #3 on upper cliff terrace
setSolid(159, -20, 'struct_treasure_chest_rare', 1, 1, {
  chestId: 'storm_chest_cave_overlook',
  chestReward: {
    gold: 260,
    xp: 200,
    items: [
      { id: 'iron_ore', name: 'Minério de Ferro', count: 8 },
      { id: 'iron_ingot', name: 'Barra de Ferro', count: 3 }
    ]
  }
});

// Circuit 3 (Advanced winding path around the southern terrace):
// Source(158,-7) -> (157,-7)[E-W:90] -> (156,-7)[E-N:0] -> (156,-8)[N-S:0] -> (156,-9)[S-W:180] -> (155,-9)[E-W:90] -> (154,-9)[E-W:90] -> (153,-9)[E-S:90? Wait: E & S = 90!] -> (153,-8)[N-W:270] -> (152,-8) wait let's keep it away from path at 151..152!
// Let's place Circuit 3 cleanly on the WEST half (x: 142..150, y: -11..-6):
// Source(149,-6) -> (148,-6)[E-W:90] -> (147,-6)[E-N:0] -> (147,-7)[N-S:0] -> (147,-8)[S-W:180] -> (146,-8)[E-W:90] -> (145,-8)[E-N:0] -> (145,-9)[N-S:0] -> Generator(144,-11, 2x2 occupies 144..145, -11..-10)!
placeCircuit('storm_gen_3', [
  { x: 149, y: -6, tileId: 'struct_storm_power_source', solvedRot: 0, startRot: 0 },
  { x: 148, y: -6, tileId: 'struct_storm_lamp_straight', solvedRot: 90, startRot: 0 },
  { x: 147, y: -6, tileId: 'struct_storm_lamp_corner', solvedRot: 0, startRot: 180 },
  { x: 147, y: -7, tileId: 'struct_storm_lamp_straight', solvedRot: 0, startRot: 90 },
  { x: 147, y: -8, tileId: 'struct_storm_lamp_tee', solvedRot: 180, startRot: 0 },
  { x: 146, y: -8, tileId: 'struct_storm_lamp_straight', solvedRot: 90, startRot: 0 },
  { x: 145, y: -8, tileId: 'struct_storm_lamp_corner', solvedRot: 0, startRot: 90 },
  { x: 145, y: -9, tileId: 'struct_storm_lamp_straight', solvedRot: 0, startRot: 90 }
], {
  x: 144, y: -11, tileId: 'struct_storm_generator', gw: 2, gh: 2,
  bridgeGroup: 'storm_bridge_3',
  unlockMessage: 'Gerador III energizado! A Grande Ponte para o Pico do Farol Principal foi ativada!'
});

// Scenery, iron veins & 2 dragons on Ilhota 4
setSolid(142, -8, 'nature_iron_vein_boulder');
setSolid(142, -6, 'nature_rock_storm_boulder');
setSolid(159, -11, 'nature_iron_vein_boulder');
setSolid(161, -9, 'nature_tree_storm_pine', 2, 2);
setSolid(146, -20, 'nature_iron_vein_boulder');
setSolid(154, -20, 'nature_rock_storm_boulder');
setChar(159, -7, 'dragon_fly_zephyr');
setChar(147, -19, 'dragon_fly_storm');

// Grand Electric Bridge 3 (West: Ilhota 4 -> Ilhota 5 Lighthouse Peak, x: 136..139, y: -13..-12)
for (let bx = 136; bx <= 139; bx++) {
  delete map.layers.solid[key(bx, -13)];
  delete map.layers.solid[key(bx, -12)];
  setSolid(bx, -13, 'struct_storm_bridge_off', 1, 1, { bridgeGroup: 'storm_bridge_3' });
  setSolid(bx, -12, 'struct_storm_bridge_off', 1, 1, { bridgeGroup: 'storm_bridge_3' });
}

// =========================================================================
// ILHOTA 5: PICO DO FAROL PRINCIPAL (x: 112..135, y: -28..-8)
// =========================================================================
paintPath(122, -13, 135, -12);

// Upper Sanctuary Plateau (x: 114..133, y: -27..-15) with central grand staircase at x=122..123
buildStormPlateau(114, -27, 133, -15, [122, 123]);

// Towering Main Lighthouse (4x6 at 121,-26 -> occupies x:121..124, y:-26..-21)
setSolid(121, -26, 'struct_storm_lighthouse', 4, 6, { puzzleGroup: 'storm_lighthouse_circuit', charged: false });
setSolid(122, -18, 'struct_storm_ruin_arch', 2, 2);

// Final Master Circuit on the Summit Sanctuary feeding directly into the Lighthouse base (y=-21)!
// Source(129,-18) -> (128,-18)[E-W:90] -> (127,-18)[E-N:0] -> (127,-19)[N-S:0] -> (127,-20)[S-W:180] -> (126,-20)[E-W:90] -> (125,-20)[E-N:0] -> (125,-21)[S-W:180] -> Lighthouse(124,-21)!
placeCircuit('storm_lighthouse_circuit', [
  { x: 129, y: -18, tileId: 'struct_storm_power_source', solvedRot: 0, startRot: 0 },
  { x: 128, y: -18, tileId: 'struct_storm_lamp_straight', solvedRot: 90, startRot: 0 },
  { x: 127, y: -18, tileId: 'struct_storm_lamp_corner', solvedRot: 0, startRot: 90 },
  { x: 127, y: -19, tileId: 'struct_storm_lamp_straight', solvedRot: 0, startRot: 90 },
  { x: 127, y: -20, tileId: 'struct_storm_lamp_tee', solvedRot: 180, startRot: 90 },
  { x: 126, y: -20, tileId: 'struct_storm_lamp_straight', solvedRot: 90, startRot: 0 },
  { x: 125, y: -20, tileId: 'struct_storm_lamp_corner', solvedRot: 0, startRot: 270 },
  { x: 125, y: -21, tileId: 'struct_storm_lamp_corner', solvedRot: 180, startRot: 90 }
], null);

// Lighthouse Summit scenery, iron veins & Boss Volt (dragon_fly_storm)
setSolid(116, -24, 'nature_tree_storm_pine', 2, 2);
setSolid(129, -25, 'nature_tree_storm_pine', 2, 2);
setSolid(117, -19, 'nature_iron_vein_boulder');
setSolid(116, -12, 'nature_tree_storm_pine', 2, 2);
setSolid(130, -10, 'nature_iron_vein_boulder');
setSolid(119, -10, 'nature_rock_storm_boulder');
setChar(118, -21, 'dragon_fly_storm');   // Boss Volt guardando o Farol!
setChar(117, -13, 'dragon_fly_zephyr');

// =========================================================================
// ILHOTA 6: ILHOTA SECRETA DE FERRO & TESOURO (x: 167..175, y: 9..19)
// =========================================================================
paintPath(167, 13, 171, 14);
const ironCoords = [
  [169, 11], [171, 11], [173, 12],
  [169, 16], [172, 17], [173, 15],
  [170, 17], [168, 12]
];
for (const [ix, iy] of ironCoords) {
  setSolid(ix, iy, 'nature_iron_vein_boulder');
}
setSolid(172, 13, 'struct_treasure_chest_rare', 1, 1, {
  chestId: 'storm_chest_secret_iron_isle',
  chestReward: {
    gold: 350,
    xp: 260,
    items: [
      { id: 'iron_ore', name: 'Minério de Ferro', count: 12 },
      { id: 'iron_ingot', name: 'Barra de Ferro', count: 5 },
      { id: 'celestial_essence', name: 'Essência Celestial', count: 1 }
    ]
  }
});

// =========================================================================
// OCEAN SEA ROCKS & IRON REEFS AROUND THE ARCHIPELAGO
// =========================================================================
const seaDecorCoords = [
  // West ocean approach (around port, clear of ferry 91..95,-2..0)
  [93, -7], [95, -5], [91, 4], [94, 7], [96, 10], [92, -11],
  // Between Ilhota 1 & Ilhota 5
  [103, -12], [107, -14], [109, -10], [105, -18], [108, -22],
  // South ocean below Ilhota 1 & 2
  [102, 12], [108, 13], [114, 12], [117, 16], [123, 22], [130, 23], [136, 22], [141, 16],
  // Between Ilhota 2 & Ilhota 4/5
  [120, -4], [125, -4], [131, -4], [137, -2], [139, 3], [141, -1],
  // South & East ocean around Ilhota 3 & 6
  [146, 23], [154, 24], [162, 23], [169, 23], [175, 22],
  [167, 5], [171, 6], [176, 11], [177, 16], [170, 2], [166, -2],
  // North ocean above Ilhota 4 & 5
  [114, -31], [121, -31], [129, -31], [137, -28], [142, -26],
  [149, -27], [157, -26], [165, -25], [168, -19], [168, -12], [167, -7],
  // Channel rocks between Ilhota 4 & 5
  [137, -18], [137, -22], [138, -8]
];

let seaRockCount = 0;
for (let i = 0; i < seaDecorCoords.length; i++) {
  const [sx, sy] = seaDecorCoords[i];
  const k = key(sx, sy);
  if (hasLand(sx, sy)) continue;
  if (map.layers.solid[k] || map.layers.decor[k]) continue;
  // Alternate between jagged slate sea stacks and metallic iron reefs in the sea!
  setSolid(sx, sy, i % 2 === 0 ? 'nature_sea_iron_reef' : 'nature_sea_rock_storm');
  seaRockCount++;
}
console.log(`Placed ${seaRockCount} sea rocks & iron reefs around the Storm Archipelago.`);

// =========================================================================
// AUTOMATED BFS VERIFICATION OF ALL 4 ELECTRIC CIRCUITS
// =========================================================================
function getPorts(tileId, rot) {
  const r = ((rot % 360) + 360) % 360;
  if (tileId === 'struct_storm_power_source' || tileId === 'struct_storm_generator' || tileId === 'struct_storm_lighthouse') {
    return ['N', 'E', 'S', 'W'];
  }
  if (tileId === 'struct_storm_lamp_straight') return (r === 90 || r === 270) ? ['E', 'W'] : ['N', 'S'];
  if (tileId === 'struct_storm_lamp_corner') {
    if (r === 90) return ['E', 'S'];
    if (r === 180) return ['S', 'W'];
    if (r === 270) return ['W', 'N'];
    return ['N', 'E'];
  }
  if (tileId === 'struct_storm_lamp_tee') {
    if (r === 90) return ['N', 'E', 'S'];
    if (r === 180) return ['E', 'S', 'W'];
    if (r === 270) return ['N', 'S', 'W'];
    return ['N', 'E', 'W'];
  }
  return [];
}

function simulateCircuit(useSolved) {
  const DIRS = { N: [0, -1, 'S'], E: [1, 0, 'W'], S: [0, 1, 'N'], W: [-1, 0, 'E'] };
  const rotOverride = new Map();
  if (useSolved) {
    for (const c of circuitsToVerify) {
      for (const n of c.nodes) rotOverride.set(key(n.x, n.y), n.solvedRot);
    }
  }
  const solid = map.layers.solid;
  const q = [];
  const vis = new Set();
  for (const [k, cell] of Object.entries(solid)) {
    if (cell.tileId === 'struct_storm_power_source') {
      const [x, y] = k.split(',').map(Number);
      q.push([x, y, cell]);
      vis.add(k);
    }
  }
  const poweredGroups = new Set();
  while (q.length) {
    const [x, y, cell] = q.shift();
    const rot = rotOverride.has(key(x, y)) ? rotOverride.get(key(x, y)) : (cell.rotation || 0);
    for (const dir of getPorts(cell.tileId, rot)) {
      const [dx, dy, opp] = DIRS[dir];
      const nx = x + dx, ny = y + dy;
      const nk = key(nx, ny);
      if (vis.has(nk)) continue;
      const nc = solid[nk];
      if (!nc) continue;
      const nRot = rotOverride.has(nk) ? rotOverride.get(nk) : (nc.rotation || 0);
      if (!getPorts(nc.tileId, nRot).includes(opp)) continue;
      vis.add(nk);
      if (nc.tileId === 'struct_storm_generator' || nc.tileId === 'struct_storm_lighthouse') {
        const root = solid[key(nc.rootX ?? nx, nc.rootY ?? ny)] || nc;
        poweredGroups.add(root.puzzleGroup);
      } else {
        q.push([nx, ny, nc]);
      }
    }
  }
  return poweredGroups;
}

const initialPowered = simulateCircuit(false);
const solvedPowered = simulateCircuit(true);
console.log('BFS Circuit Check -> Initial powered (should be empty):', Array.from(initialPowered));
console.log('BFS Circuit Check -> Solved powered (should be all 4):', Array.from(solvedPowered));

if (initialPowered.size !== 0) {
  throw new Error('Circuit verification failed: some circuit starts already solved!');
}
if (solvedPowered.size !== 4) {
  throw new Error(`Circuit verification failed: expected 4 solvable circuits, got ${solvedPowered.size}`);
}

// Bump worldVersion cleanly
map.worldVersion = (map.worldVersion || 28) + 1;
fs.writeFileSync(MAP_PATH, JSON.stringify(map));
if (fs.existsSync(path.dirname(SERVER_MAP_PATH))) {
  fs.writeFileSync(SERVER_MAP_PATH, JSON.stringify(map));
}
console.log(`SUCCESS! Wrote 6-Islet Storm Archipelago to defaultWorldMap.json (worldVersion=${map.worldVersion}).`);
