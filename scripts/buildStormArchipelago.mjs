#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const MAP_PATH = path.join(ROOT, 'src/data/defaultWorldMap.json');
const SERVER_MAP_PATH = path.join(ROOT, 'server/data/global_world_map.json');

const map = JSON.parse(fs.readFileSync(MAP_PATH, 'utf8'));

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

const landSet = new Set();

function carveIslet(x0, y0, x1, y1) {
  // Clean rectangular-rounded footprints with flat southern coastlines so coastal cliffs snap 100% seamlessly!
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      // Round only northern corners (south corners connect flush into coast_sw / coast_se!)
      if (y === y0 && (x === x0 || x === x1)) continue;
      landSet.add(key(x, y));
    }
  }
}

// --- Carve the 6 Islets ---
carveIslet(98, -8, 116, 7);     // Ilhota 1: Porto & Acampamento
carveIslet(120, 0, 138, 17);    // Ilhota 2: Gerador I - Circuito Sul
carveIslet(143, 1, 163, 18);    // Ilhota 3: Gerador II - Circuito Leste
carveIslet(140, -23, 164, -5);  // Ilhota 4: Gerador III - Caverna Elétrica
carveIslet(112, -28, 135, -9);  // Ilhota 5: Pico do Farol Principal
carveIslet(167, 9, 175, 18);    // Ilhota 6: Ilhota Secreta de Ferro & Tesouro

// 3. Paint Storm Slate interior ground + seamless coastline edges + flush south coastal cliffs!
const hasLand = (x, y) => landSet.has(key(x, y));

for (const k of landSet) {
  const [x, y] = k.split(',').map(Number);
  const n = hasLand(x, y - 1);
  const s = hasLand(x, y + 1);
  const w = hasLand(x - 1, y);
  const e = hasLand(x + 1, y);

  if (n && s && w && e) {
    const hash = Math.abs((x * 73856093) ^ (y * 19349663)) % 11;
    setGround(x, y, hash < 3 ? 'tile_ground_storm_moss' : 'tile_ground_storm_stone');
  } else if (!n && !w && s && e) {
    setGround(x, y, 'tile_ground_storm_stone_outer_corner', 0);
  } else if (!n && !e && s && w) {
    setGround(x, y, 'tile_ground_storm_stone_outer_corner', 90);
  } else if (!s && n && !w && e) {
    // SW corner above coast_sw: use west edge (rot 270 -> fills x=18..64 all the way to y=64, flush with coast_sw!)
    setGround(x, y, 'tile_ground_storm_stone_edge', 270);
  } else if (!s && n && !e && w) {
    // SE corner above coast_se: use east edge (rot 90 -> fills x=0..46 all the way to y=64, flush with coast_se!)
    setGround(x, y, 'tile_ground_storm_stone_edge', 90);
  } else if (!s && n) {
    // South shore above coast_s: FULL solid slate tile (y=0..64) so it connects flush to coast_s with ZERO gap!
    setGround(x, y, 'tile_ground_storm_stone');
  } else if (!n && s) {
    setGround(x, y, 'tile_ground_storm_stone_edge', 0);
  } else if (!e && w) {
    setGround(x, y, 'tile_ground_storm_stone_edge', 90);
  } else if (!w && e) {
    setGround(x, y, 'tile_ground_storm_stone_edge', 270);
  } else {
    setGround(x, y, 'tile_ground_storm_stone');
  }

  // Place flush south coastal cliff directly below southern shore tiles!
  if (!s && n) {
    if (!w && e) {
      setSolid(x, y + 1, 'tile_cliff_storm_coast_sw');
    } else if (!e && w) {
      setSolid(x, y + 1, 'tile_cliff_storm_coast_se');
    } else {
      setSolid(x, y + 1, 'tile_cliff_storm_coast_s');
    }
  }
}

// Helper: Build a 2-tile-tall inland Storm Slate plateau with beveled rims and stairs
function buildStormPlateau(x0, y0, x1, y1, stairXs = []) {
  const stairSet = new Set(stairXs);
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

// Helper: Paint existing polished stone / cobblestone path
function paintPath(x0, y0, x1, y1, tileId = 'tile_ground_stone_mosaic') {
  for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) {
      if (hasLand(x, y)) setGround(x, y, tileId);
    }
  }
}

// =========================================================================
// ILHOTA 1: PORTO & ACAMPAMENTO (x: 98..116, y: -8..7)
// =========================================================================
setDecor(96, -1, 'struct_wooden_pier', 2, 2, { collider: { enabled: false } });
setSolid(91, -2, 'struct_barnabe_ferry', 5, 3);
paintPath(98, -1, 110, 0, 'tile_ground_cobblestone');
paintPath(109, 0, 110, 4, 'tile_ground_stone_mosaic');
paintPath(110, 3, 116, 4, 'tile_ground_stone_mosaic');

// Dedicated NPC Camp (3 individual tents for Kai & Eagle Archers)
setSolid(101, -6, 'prop_tent_adventurer', 2, 2);
setSolid(105, -6, 'prop_tent_adventurer', 2, 2);
setSolid(109, -6, 'prop_tent_adventurer', 2, 2);
setDecor(106, -3, 'prop_animated_campfire', 1, 1);
setSolid(112, -4, 'struct_water_well', 1, 1);
setSolid(100, -2, 'struct_lantern_post', 1, 2);
setSolid(113, 1, 'struct_lantern_post', 1, 2);

setChar(102, -3, 'npc_shark_surfer');
setChar(105, -2, 'char_eagle_archer_m');
setChar(110, -3, 'char_eagle_archer_f');

// Rare Chest #1 behind breakable iron_ore & stone (Pedra Polida) on SW cape
setSolid(101, 4, 'iron_ore');
setSolid(102, 5, 'stone');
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

// Existing pine trees (2x3), iron_ore & stone
setSolid(113, -7, 'nature_pine_tree', 2, 3);
setSolid(105, 4, 'nature_pine_tree', 2, 3);
setSolid(108, 6, 'iron_ore');
setSolid(113, 6, 'nature_rock_boulder');

// Starter energized bridge Ilhota 1 -> Ilhota 2 (x: 117..119, y: 3..4)
for (let bx = 117; bx <= 119; bx++) {
  delete map.layers.solid[key(bx, 3)];
  delete map.layers.solid[key(bx, 4)];
  setDecor(bx, 3, 'struct_storm_bridge_on', 1, 1, { collider: { enabled: false } });
  setDecor(bx, 4, 'struct_storm_bridge_on', 1, 1, { collider: { enabled: false } });
}

// =========================================================================
// RANGED CONDUCTIVE PILLAR CIRCUIT HELPER (using existing struct_thunder_pillar!)
// =========================================================================
// Remember: struct_thunder_pillar is 1x2 (root at (x, y), base at (x, y+1))!
// Raycasting originates from base row (y+1) for pillars, and row (y) for 1x1 power sources.
const circuitsToVerify = [];

function placeRangedCircuit(name, sourceSpec, pillars, generatorSpec) {
  setSolid(sourceSpec.x, sourceSpec.y, 'struct_storm_power_source', 1, 1, {
    puzzleGroup: name,
    beamDir: sourceSpec.beamDir,
    charged: true
  });
  for (const p of pillars) {
    setSolid(p.x, p.y, 'struct_thunder_pillar', 1, 2, {
      puzzleGroup: name,
      ...(p.startDirs ? { beamDirs: [...p.startDirs] } : { beamDir: p.startDir }),
      charged: false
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
  circuitsToVerify.push({ name, sourceSpec, pillars, generatorSpec });
}

// =========================================================================
// ILHOTA 2: GERADOR I - CIRCUITO SUL (x: 120..138, y: 0..17)
// =========================================================================
paintPath(120, 3, 134, 4, 'tile_ground_stone_mosaic');
paintPath(134, 4, 138, 9, 'tile_ground_stone_mosaic');

// Source(122,7) fires E -> Pillar1(125,6 -> base 125,7) [already receives live bolt!]
// Pillar1(125,6) solved: S -> Pillar2(125,10 -> base 125,11)
// Pillar2(125,10) solved: E -> Pillar3(129,10 -> base 129,11)
// Pillar3(129,10) solved: E -> Generator1(133,10, 2x2 occupies 133..134, 10..11)!
placeRangedCircuit(
  'storm_gen_1',
  { x: 122, y: 7, beamDir: 'E' },
  [
    { x: 125, y: 6, startDir: 'N', solvedDir: 'S' },
    { x: 125, y: 10, startDir: 'W', solvedDir: 'E' },
    { x: 129, y: 10, startDir: 'S', solvedDir: 'E' }
  ],
  {
    x: 133, y: 10, tileId: 'struct_storm_generator', gw: 2, gh: 2,
    bridgeGroup: 'storm_bridge_1',
    unlockMessage: 'Gerador I energizado! A ponte elétrica para a Ilhota Leste foi ativada!'
  }
);

setSolid(121, 13, 'nature_pine_tree', 2, 3);
setSolid(135, 13, 'nature_pine_tree', 2, 3);
setSolid(122, 10, 'iron_ore');
setSolid(129, 14, 'iron_ore');
setSolid(133, 6, 'stone');
setSolid(136, 7, 'nature_rock_boulder');
setChar(126, 15, 'dragon_fly_zephyr');

// Electric Bridge 1 (Ilhota 2 -> Ilhota 3, x: 139..142, y: 8..9)
for (let bx = 139; bx <= 142; bx++) {
  delete map.layers.solid[key(bx, 8)];
  delete map.layers.solid[key(bx, 9)];
  setSolid(bx, 8, 'struct_storm_bridge_off', 1, 1, { bridgeGroup: 'storm_bridge_1' });
  setSolid(bx, 9, 'struct_storm_bridge_off', 1, 1, { bridgeGroup: 'storm_bridge_1' });
}

// =========================================================================
// ILHOTA 3: GERADOR II - CIRCUITO LESTE (x: 143..163, y: 1..18)
// =========================================================================
paintPath(143, 8, 153, 9, 'tile_ground_stone_mosaic');
paintPath(151, 1, 152, 9, 'tile_ground_stone_mosaic');
paintPath(157, 13, 163, 14, 'tile_ground_stone_mosaic');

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

// Circuit 2 (4 pillars with a 2-beam splitter!):
// Source(145,12) fires E -> Pillar1(148,11 -> base 148,12) [live bolt!]
// Pillar1(148,11) solved: S -> Pillar2(148,15 -> base 148,16)
// Pillar2(148,15) solved: E -> Pillar3(153,15 -> base 153,16)
// Pillar3(153,15) solved: N -> Generator2(153,11, 2x2 occupies 153..154, 11..12)!
placeRangedCircuit(
  'storm_gen_2',
  { x: 145, y: 12, beamDir: 'E' },
  [
    { x: 148, y: 11, startDir: 'N', solvedDir: 'S' },
    { x: 148, y: 15, startDir: 'W', solvedDir: 'E' },
    { x: 153, y: 15, startDir: 'E', solvedDir: 'N' }
  ],
  {
    x: 153, y: 11, tileId: 'struct_storm_generator', gw: 2, gh: 2,
    bridgeGroup: 'storm_bridge_2',
    unlockMessage: 'Gerador II energizado! As pontes para a Ilhota da Caverna e a Ilhota de Ferro foram ativadas!'
  }
);

setSolid(145, 3, 'nature_pine_tree', 2, 3);
setSolid(145, 16, 'iron_ore');
setSolid(147, 17, 'iron_ore');
setSolid(159, 10, 'stone');
setSolid(160, 15, 'nature_pine_tree', 2, 3);
setChar(156, 16, 'dragon_fly_storm');

// Electric Bridge 2 (North: Ilhota 3 -> Ilhota 4, x: 151..152, y: -4..0)
// Clear south coastal cliffs at (151..152, -4) where bridge connects!
for (let by = -4; by <= 0; by++) {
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
// ILHOTA 4: GERADOR III - CAVERNA ELÉTRICA & VERTICALIDADE (x: 140..164, y: -23..-5)
// =========================================================================
paintPath(151, -14, 152, -5, 'tile_ground_stone_mosaic');
paintPath(140, -13, 152, -12, 'tile_ground_stone_mosaic');

buildStormPlateau(143, -22, 162, -15, [157, 158]);
// Embed Cave Storm cleanly into the south cliff face at (150, -16)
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

// Circuit 3 (3 ranged pillars on southern terrace — zero shortcut!):
// Source(150,-6) fires W -> Pillar1(147,-7 -> base 147,-6) [live bolt!]
// Pillar1(147,-7) solved: W -> Pillar2(142,-7 -> base 142,-6)
// Pillar2(142,-7) solved: N -> Pillar3(142,-11 -> base 142,-10)
// Pillar3(142,-11) solved: E -> Generator3(145,-11, 2x2 occupies 145..146, -11..-10)!
placeRangedCircuit(
  'storm_gen_3',
  { x: 150, y: -6, beamDir: 'W' },
  [
    { x: 147, y: -7, startDir: 'S', solvedDir: 'W' },
    { x: 142, y: -7, startDir: 'S', solvedDir: 'N' },
    { x: 142, y: -11, startDir: 'W', solvedDir: 'E' }
  ],
  {
    x: 145, y: -11, tileId: 'struct_storm_generator', gw: 2, gh: 2,
    bridgeGroup: 'storm_bridge_3',
    unlockMessage: 'Gerador III energizado! A Grande Ponte para o Pico do Farol Principal foi ativada!'
  }
);

setSolid(159, -11, 'iron_ore');
setSolid(161, -10, 'nature_pine_tree', 2, 3);
setSolid(146, -20, 'iron_ore');
setSolid(154, -20, 'stone');
setChar(158, -7, 'dragon_fly_zephyr');
setChar(147, -19, 'dragon_fly_storm');

// Grand Electric Bridge 3 (West: Ilhota 4 -> Ilhota 5 Lighthouse Peak, x: 136..139, y: -13..-12)
for (let bx = 136; bx <= 139; bx++) {
  delete map.layers.solid[key(bx, -13)];
  delete map.layers.solid[key(bx, -12)];
  setSolid(bx, -13, 'struct_storm_bridge_off', 1, 1, { bridgeGroup: 'storm_bridge_3' });
  setSolid(bx, -12, 'struct_storm_bridge_off', 1, 1, { bridgeGroup: 'storm_bridge_3' });
}

// =========================================================================
// ILHOTA 5: PICO DO FAROL PRINCIPAL (x: 112..135, y: -28..-9)
// =========================================================================
paintPath(122, -13, 135, -12, 'tile_ground_stone_mosaic');

buildStormPlateau(114, -27, 133, -15, [122, 123]);

// Towering Main Lighthouse (4x6 at 121,-26 -> occupies x:121..124, y:-26..-21)
setSolid(121, -26, 'struct_storm_lighthouse', 4, 6, { puzzleGroup: 'storm_lighthouse_circuit', charged: false });
setSolid(122, -18, 'struct_storm_ruin_arch', 2, 2);

// Final Master Circuit on the Summit Sanctuary feeding directly into the Main Lighthouse!
// Source(131,-18) fires W -> Pillar1(128,-19 -> base 128,-18) [live bolt!]
// Pillar1(128,-19) solved: N -> Pillar2(128,-22 -> base 128,-21)
// Pillar2(128,-22) solved: W -> Pillar3(126,-22 -> base 126,-21)
// Pillar3(126,-22) solved: W -> Lighthouse(124,-21)!
placeRangedCircuit(
  'storm_lighthouse_circuit',
  { x: 131, y: -18, beamDir: 'W' },
  [
    { x: 128, y: -19, startDir: 'S', solvedDir: 'N' },
    { x: 128, y: -22, startDir: 'E', solvedDir: 'W' },
    { x: 126, y: -22, startDir: 'N', solvedDir: 'W' }
  ],
  null
);

setSolid(116, -25, 'nature_pine_tree', 2, 3);
setSolid(129, -26, 'nature_pine_tree', 2, 3);
setSolid(117, -19, 'iron_ore');
setSolid(116, -13, 'nature_pine_tree', 2, 3);
setSolid(130, -11, 'iron_ore');
setSolid(119, -11, 'stone');
setChar(118, -21, 'dragon_fly_storm');   // Boss Volt guardando o Farol!
setChar(117, -13, 'dragon_fly_zephyr');

// =========================================================================
// ILHOTA 6: ILHOTA SECRETA DE FERRO & TESOURO (x: 167..175, y: 9..18)
// =========================================================================
paintPath(167, 13, 171, 14, 'tile_ground_cobblestone');
const ironCoords = [
  [169, 11], [171, 11], [173, 12],
  [169, 16], [172, 16], [173, 15],
  [170, 17], [168, 12]
];
for (const [ix, iy] of ironCoords) {
  setSolid(ix, iy, 'iron_ore');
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
  [93, -7], [95, -5], [91, 4], [94, 7], [96, 10], [92, -11],
  [103, -12], [107, -14], [109, -10], [105, -18], [108, -22],
  [102, 12], [108, 13], [114, 12], [117, 16], [123, 21], [130, 22], [136, 21], [141, 16],
  [120, -4], [125, -4], [131, -4], [137, -2], [139, 3], [141, -1],
  [146, 22], [154, 23], [162, 22], [169, 22], [175, 21],
  [167, 5], [171, 6], [176, 11], [177, 16], [170, 2], [166, -2],
  [114, -31], [121, -31], [129, -31], [137, -28], [142, -26],
  [149, -27], [157, -26], [165, -25], [168, -19], [168, -12], [167, -7],
  [137, -18], [137, -22], [138, -8]
];

let seaRockCount = 0;
for (let i = 0; i < seaDecorCoords.length; i++) {
  const [sx, sy] = seaDecorCoords[i];
  const k = key(sx, sy);
  if (hasLand(sx, sy)) continue;
  if (map.layers.solid[k] || map.layers.decor[k]) continue;
  setSolid(sx, sy, i % 2 === 0 ? 'nature_sea_iron_reef' : 'nature_sea_rock_storm');
  seaRockCount++;
}
console.log(`Placed ${seaRockCount} sea rocks & iron reefs around the Storm Archipelago.`);

// =========================================================================
// AUTOMATED BFS VERIFICATION OF ALL 4 RANGED LIGHTNING CIRCUITS
// =========================================================================
function simulateRanged(useSolved) {
  const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
  const dirOverride = new Map();
  if (useSolved) {
    for (const c of circuitsToVerify) {
      for (const p of c.pillars) {
        dirOverride.set(key(p.x, p.y), p.solvedDirs || [p.solvedDir]);
      }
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
  let boltCount = 0;
  while (q.length) {
    const [rx, ry, cell] = q.shift();
    const ox = rx;
    const oy = cell.tileId === 'struct_thunder_pillar' ? (ry + 1) : ry;
    const dirs = dirOverride.has(key(rx, ry))
      ? dirOverride.get(key(rx, ry))
      : (cell.beamDirs || (cell.beamDir ? [cell.beamDir] : []));
    for (const dir of dirs) {
      const [dx, dy] = DIRS[dir];
      for (let step = 1; step <= 6; step++) {
        const tx = ox + dx * step, ty = oy + dy * step;
        const hit = solid[key(tx, ty)];
        if (!hit) continue;
        const hRx = hit.rootX ?? tx, hRy = hit.rootY ?? ty;
        if (hRx === rx && hRy === ry) continue;
        if (hit.tileId === 'struct_thunder_pillar' || hit.tileId === 'struct_storm_generator' || hit.tileId === 'struct_storm_lighthouse') {
          boltCount++;
          const rKey = key(hRx, hRy);
          const root = solid[rKey] || hit;
          if (root.tileId === 'struct_storm_generator' || root.tileId === 'struct_storm_lighthouse') {
            poweredGroups.add(root.puzzleGroup);
          } else if (!vis.has(rKey)) {
            vis.add(rKey);
            q.push([hRx, hRy, root]);
          }
          break;
        }
        if (hit.tileId && hit.tileId.startsWith('tile_cliff_')) break;
      }
    }
  }
  return { poweredGroups, boltCount };
}

const init = simulateRanged(false);
const solved = simulateRanged(true);
console.log('BFS Ranged Check -> Initial powered:', Array.from(init.poweredGroups), '| Live initial bolts visible:', init.boltCount);
console.log('BFS Ranged Check -> Solved powered:', Array.from(solved.poweredGroups), '| Total solved bolts:', solved.boltCount);

if (init.poweredGroups.size !== 0) {
  throw new Error('Circuit verification failed: some circuit starts already solved!');
}
if (init.boltCount < 4) {
  throw new Error(`Expected >= 4 live initial lightning bolts, got ${init.boltCount}`);
}
if (solved.poweredGroups.size !== 4) {
  throw new Error(`Circuit verification failed: expected 4 solvable circuits, got ${solved.poweredGroups.size}`);
}

map.worldVersion = (map.worldVersion || 29) + 1;
fs.writeFileSync(MAP_PATH, JSON.stringify(map));
if (fs.existsSync(path.dirname(SERVER_MAP_PATH))) {
  fs.writeFileSync(SERVER_MAP_PATH, JSON.stringify(map));
}
console.log(`SUCCESS! Wrote updated Storm Archipelago (existing assets + seamless cliffs + ranged lightning bolts) worldVersion=${map.worldVersion}.`);
