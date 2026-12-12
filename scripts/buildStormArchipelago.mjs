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
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (y === y0 && (x === x0 || x === x1)) continue;
      landSet.add(key(x, y));
    }
  }
}

// --- Carve the 6 Islets ---
carveIslet(98, -8, 116, 7);     // Ilhota 1: Porto & Acampamento
carveIslet(120, 0, 138, 17);    // Ilhota 2: Gerador I (6 pilares + rocha bloqueadora)
carveIslet(143, 1, 163, 18);    // Ilhota 3: Gerador II (Divisor 90° + 2 Geradores Simultâneos)
carveIslet(140, -23, 164, -5);  // Ilhota 4: Gerador III (Divisor 180° + 2 Rochas + 2 Geradores Simultâneos)
carveIslet(112, -28, 135, -9);  // Ilhota 5: Pico do Farol Principal (2 Feixes Simultâneos no Farol!)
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
    setGround(x, y, 'tile_ground_storm_stone_edge', 270);
  } else if (!s && n && !e && w) {
    setGround(x, y, 'tile_ground_storm_stone_edge', 90);
  } else if (!s && n) {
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

  if (!s && n) {
    if (!w && e) setSolid(x, y + 1, 'tile_cliff_storm_coast_sw');
    else if (!e && w) setSolid(x, y + 1, 'tile_cliff_storm_coast_se');
    else setSolid(x, y + 1, 'tile_cliff_storm_coast_s');
  }
}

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

function paintPath(x0, y0, x1, y1, tileId = 'tile_ground_storm_path') {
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
paintPath(98, -1, 110, 0);
paintPath(109, 0, 110, 4);
paintPath(110, 3, 116, 4);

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

setSolid(113, -7, 'nature_pine_tree', 2, 3);
setSolid(105, 4, 'nature_pine_tree', 2, 3);
setSolid(108, 6, 'iron_ore');
setSolid(113, 6, 'nature_rock_boulder');

for (let bx = 117; bx <= 119; bx++) {
  delete map.layers.solid[key(bx, 3)];
  delete map.layers.solid[key(bx, 4)];
  setDecor(bx, 3, 'struct_storm_bridge_on', 1, 1, { collider: { enabled: false } });
  setDecor(bx, 4, 'struct_storm_bridge_on', 1, 1, { collider: { enabled: false } });
}

// =========================================================================
// RANGED RELAY + SPLITTER + BLOCKING-ROCK CIRCUIT HELPER
// =========================================================================
const circuitsToVerify = [];
const blockingRocks = [];

function placePuzzle(name, sourceSpec, pillars, generators, blockers = []) {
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
  for (const g of generators) {
    setSolid(g.x, g.y, g.tileId, g.gw, g.gh, {
      puzzleGroup: name,
      ...(g.bridgeGroup ? { bridgeGroup: g.bridgeGroup } : {}),
      ...(g.unlockMessage ? { unlockMessage: g.unlockMessage } : {}),
      ...(g.requireBeams ? { requireBeams: g.requireBeams } : {}),
      charged: false
    });
  }
  for (const b of blockers) {
    setSolid(b.x, b.y, b.tileId || 'nature_rock_boulder');
    blockingRocks.push(key(b.x, b.y));
  }
  circuitsToVerify.push({ name, sourceSpec, pillars, generators, blockers });
}

// =========================================================================
// ILHOTA 2: PUZZLE I - RELÉS + ROCHA BLOQUEADORA (6 pilares!)
// =========================================================================
paintPath(120, 3, 134, 4);
paintPath(134, 4, 138, 8);

// Source(122,6) -> E -> P1(125,5 base 125,6) [live bolt!]
// P1(125,5) solved S -> P2(125,9 base 125,10)
// P2(125,9) solved E -> [BLOCKER rock at 127,10!] -> P3(129,9 base 129,10)
// P3(129,9) solved S -> P4(129,13 base 129,14)
// P4(129,13) solved E -> P5(134,13 base 134,14)
// P5(134,13) solved N -> Generator1(133,9 2x2 occupies 133..134, 9..10)!
// + Decoy P6(125,13 base 125,14)
placePuzzle(
  'storm_gen_1',
  { x: 122, y: 6, beamDir: 'E' },
  [
    { x: 125, y: 5, startDir: 'N', solvedDir: 'S' },
    { x: 125, y: 9, startDir: 'W', solvedDir: 'E' },
    { x: 129, y: 9, startDir: 'E', solvedDir: 'S' },
    { x: 129, y: 13, startDir: 'S', solvedDir: 'E' },
    { x: 134, y: 13, startDir: 'E', solvedDir: 'N' },
    { x: 125, y: 13, startDir: 'E', solvedDir: 'E' } // Decoy
  ],
  [
    {
      x: 133, y: 9, tileId: 'struct_storm_generator', gw: 2, gh: 2,
      bridgeGroup: 'storm_bridge_1',
      unlockMessage: 'Gerador I energizado! A ponte elétrica para a Ilhota Leste foi ativada!'
    }
  ],
  [
    { x: 127, y: 10, tileId: 'nature_rock_boulder' }
  ]
);

setSolid(121, 13, 'nature_pine_tree', 2, 3);
setSolid(135, 14, 'nature_pine_tree', 2, 3);
setSolid(122, 10, 'iron_ore');
setSolid(131, 6, 'stone');
setChar(127, 15, 'dragon_fly_zephyr');

for (let bx = 139; bx <= 142; bx++) {
  delete map.layers.solid[key(bx, 8)];
  delete map.layers.solid[key(bx, 9)];
  setSolid(bx, 8, 'struct_storm_bridge_off', 1, 1, { bridgeGroup: 'storm_bridge_1' });
  setSolid(bx, 9, 'struct_storm_bridge_off', 1, 1, { bridgeGroup: 'storm_bridge_1' });
}

// =========================================================================
// ILHOTA 3: PUZZLE II - DIVISOR 90° + 2 GERADORES SIMULTÂNEOS!
// =========================================================================
paintPath(143, 8, 148, 9);
paintPath(151, 1, 152, 7);
paintPath(158, 13, 163, 14);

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

// Source(145,12) -> E -> P1_SPLIT(148,11 base 148,12) [90° Splitter: startDirs N,W -> solved E,S]
//   Branch A (E): P2(151,11 base 151,12) -> solved N -> Gen2A(150,8 2x2 occupies 150..151, 8..9)
//   Branch B (S): P3(148,15 base 148,16) -> solved E -> [BLOCKER iron_ore at 151,16!] -> P4(153,15 base 153,16) -> solved E -> P5(157,15 base 157,16) -> solved N -> Gen2B(156,11 2x2 occupies 156..157, 11..12)
// + Decoy P6(153,11 base 153,12)
placePuzzle(
  'storm_gen_2',
  { x: 145, y: 12, beamDir: 'E' },
  [
    { x: 148, y: 11, startDirs: ['N', 'W'], solvedDirs: ['E', 'S'] }, // 90° Splitter!
    { x: 151, y: 11, startDir: 'S', solvedDir: 'N' },
    { x: 148, y: 15, startDir: 'W', solvedDir: 'E' },
    { x: 153, y: 15, startDir: 'S', solvedDir: 'E' },
    { x: 157, y: 15, startDir: 'E', solvedDir: 'N' },
    { x: 153, y: 11, startDir: 'E', solvedDir: 'E' } // Decoy
  ],
  [
    {
      x: 150, y: 8, tileId: 'struct_storm_generator', gw: 2, gh: 2,
      bridgeGroup: 'storm_bridge_2',
      unlockMessage: 'Ambos os Geradores II energizados! As pontes para a Caverna Elétrica e a Ilhota de Ferro foram ativadas!'
    },
    {
      x: 156, y: 11, tileId: 'struct_storm_generator', gw: 2, gh: 2,
      bridgeGroup: 'storm_bridge_2',
      unlockMessage: 'Ambos os Geradores II energizados! As pontes para a Caverna Elétrica e a Ilhota de Ferro foram ativadas!'
    }
  ],
  [
    { x: 151, y: 16, tileId: 'iron_ore' }
  ]
);

setSolid(145, 3, 'nature_pine_tree', 2, 3);
setSolid(145, 16, 'iron_ore');
setSolid(159, 9, 'stone');
setSolid(160, 15, 'nature_pine_tree', 2, 3);
setChar(159, 11, 'dragon_fly_storm');

for (let by = -4; by <= 0; by++) {
  delete map.layers.solid[key(151, by)];
  delete map.layers.solid[key(152, by)];
  setSolid(151, by, 'struct_storm_bridge_off', 1, 1, { bridgeGroup: 'storm_bridge_2' });
  setSolid(152, by, 'struct_storm_bridge_off', 1, 1, { bridgeGroup: 'storm_bridge_2' });
}

for (let bx = 164; bx <= 166; bx++) {
  delete map.layers.solid[key(bx, 13)];
  delete map.layers.solid[key(bx, 14)];
  setSolid(bx, 13, 'struct_storm_bridge_off', 1, 1, { bridgeGroup: 'storm_bridge_2' });
  setSolid(bx, 14, 'struct_storm_bridge_off', 1, 1, { bridgeGroup: 'storm_bridge_2' });
}

// =========================================================================
// ILHOTA 4: PUZZLE III - DIVISOR 180° + 2 ROCHAS + 2 GERADORES SIMULTÂNEOS!
// =========================================================================
paintPath(151, -14, 152, -5);
paintPath(140, -13, 152, -12);

buildStormPlateau(143, -22, 162, -15, [157, 158]);
delete map.layers.solid[key(150, -16)];
delete map.layers.solid[key(151, -16)];
delete map.layers.solid[key(150, -15)];
delete map.layers.solid[key(151, -15)];
setSolid(150, -16, 'struct_cave_storm', 2, 2);
setSolid(150, -13, 'struct_storm_ruin_arch', 2, 2);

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

// Source(152,-9) fires S -> P1_SPLIT(152,-7 base 152,-6) [180° T-Splitter: startDirs N,S -> solved W,E!]
//   West Branch (W): P2(147,-7 base 147,-6) -> solved W -> [BLOCKER rock at 144,-6] -> P3(142,-7 base 142,-6) -> solved N -> P4(142,-11 base 142,-10) -> solved E -> Gen3A(145,-11 2x2 occupies 145..146,-11..-10)
//   East Branch (E): P5(157,-7 base 157,-6) -> solved E -> P6(161,-7 base 161,-6) -> solved N -> [BLOCKER iron_ore at 161,-8] -> P7(161,-11 base 161,-10) -> solved W -> Gen3B(156,-11 2x2 occupies 156..157,-11..-10)
placePuzzle(
  'storm_gen_3',
  { x: 152, y: -9, beamDir: 'S' },
  [
    { x: 152, y: -7, startDirs: ['N', 'S'], solvedDirs: ['W', 'E'] }, // 180° Splitter!
    { x: 147, y: -7, startDir: 'S', solvedDir: 'W' },
    { x: 142, y: -7, startDir: 'S', solvedDir: 'N' },
    { x: 142, y: -11, startDir: 'W', solvedDir: 'E' },
    { x: 157, y: -7, startDir: 'S', solvedDir: 'E' },
    { x: 161, y: -7, startDir: 'E', solvedDir: 'N' },
    { x: 161, y: -11, startDir: 'N', solvedDir: 'W' }
  ],
  [
    {
      x: 145, y: -11, tileId: 'struct_storm_generator', gw: 2, gh: 2,
      bridgeGroup: 'storm_bridge_3',
      unlockMessage: 'Ambos os Geradores III energizados! A Grande Ponte para o Pico do Farol Principal foi ativada!'
    },
    {
      x: 156, y: -11, tileId: 'struct_storm_generator', gw: 2, gh: 2,
      bridgeGroup: 'storm_bridge_3',
      unlockMessage: 'Ambos os Geradores III energizados! A Grande Ponte para o Pico do Farol Principal foi ativada!'
    }
  ],
  [
    { x: 144, y: -6, tileId: 'nature_rock_boulder' },
    { x: 161, y: -8, tileId: 'iron_ore' }
  ]
);

setSolid(146, -20, 'iron_ore');
setSolid(154, -20, 'stone');
setChar(159, -8, 'dragon_fly_zephyr');
setChar(147, -19, 'dragon_fly_storm');

for (let bx = 136; bx <= 139; bx++) {
  delete map.layers.solid[key(bx, -13)];
  delete map.layers.solid[key(bx, -12)];
  setSolid(bx, -13, 'struct_storm_bridge_off', 1, 1, { bridgeGroup: 'storm_bridge_3' });
  setSolid(bx, -12, 'struct_storm_bridge_off', 1, 1, { bridgeGroup: 'storm_bridge_3' });
}

// =========================================================================
// ILHOTA 5: PUZZLE FINAL - 2 FEIXES SIMULTÂNEOS NOS 2 LADOS DO FAROL!
// =========================================================================
paintPath(122, -13, 135, -12);
buildStormPlateau(114, -27, 133, -15, [122, 123]);

// Source(126,-17) fires E -> P_SPLIT(129,-18 base 129,-17) [90° Splitter: startDirs S,E -> solved N,W!]
//   East Wing (N): [BLOCKER iron_ore at 129,-19] -> P_E1(129,-22 base 129,-21) -> solved W -> hits Lighthouse East (124,-21)!
//   West Wing (W): P_W1(124,-18 base 124,-17) -> solved W -> P_W2(119,-18 base 119,-17) -> solved W -> P_W3(116,-18 base 116,-17) -> solved N -> [BLOCKER rock at 116,-19] -> P_W4(116,-22 base 116,-21) -> solved E -> hits Lighthouse West (121,-21)!
placePuzzle(
  'storm_lighthouse_circuit',
  { x: 126, y: -17, beamDir: 'E' },
  [
    { x: 129, y: -18, startDirs: ['S', 'E'], solvedDirs: ['N', 'W'] }, // 90° Splitter!
    { x: 129, y: -22, startDir: 'E', solvedDir: 'W' },
    { x: 124, y: -18, startDir: 'S', solvedDir: 'W' },
    { x: 119, y: -18, startDir: 'N', solvedDir: 'W' },
    { x: 116, y: -18, startDir: 'W', solvedDir: 'N' },
    { x: 116, y: -22, startDir: 'N', solvedDir: 'E' }
  ],
  [
    {
      x: 121, y: -26, tileId: 'struct_storm_lighthouse', gw: 4, gh: 6,
      requireBeams: 2
    }
  ],
  [
    { x: 129, y: -19, tileId: 'iron_ore' },
    { x: 116, y: -19, tileId: 'nature_rock_boulder' }
  ]
);

setSolid(115, -26, 'nature_pine_tree', 2, 3);
setSolid(130, -26, 'nature_pine_tree', 2, 3);
setSolid(116, -13, 'nature_pine_tree', 2, 3);
setSolid(130, -11, 'iron_ore');
setSolid(119, -11, 'stone');
setChar(118, -22, 'dragon_fly_storm');   // Boss Volt guardando o Farol!
setChar(117, -13, 'dragon_fly_zephyr');

// =========================================================================
// ILHOTA 6: ILHOTA SECRETA DE FERRO & TESOURO (x: 167..175, y: 9..18)
// =========================================================================
paintPath(167, 13, 171, 14);
const ironCoords = [
  [169, 11], [171, 11], [173, 12],
  [169, 16], [172, 16], [173, 15],
  [170, 17], [168, 12]
];
for (const [ix, iy] of ironCoords) setSolid(ix, iy, 'iron_ore');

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
// AUTOMATED BFS VERIFICATION (Initial, Solved-with-Rocks-Intact, Solved-Rocks-Broken)
// =========================================================================
function simulate(useSolvedDirs, breakRocks) {
  const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
  const dirOverride = new Map();
  if (useSolvedDirs) {
    for (const c of circuitsToVerify) {
      for (const p of c.pillars) dirOverride.set(key(p.x, p.y), p.solvedDirs || [p.solvedDir]);
    }
  }
  const brokenSet = new Set(breakRocks ? blockingRocks : []);
  const solid = map.layers.solid;
  const isBlocker = (id) => {
    if (!id) return false;
    const l = id.toLowerCase();
    return l.startsWith('tile_cliff_') || l === 'nature_rock_boulder' || l === 'stone' || l === 'iron_ore' || l === 'nature_pine_tree';
  };

  const bridgeGroups = {};
  let lhReq = 1;
  for (const [, c] of Object.entries(solid)) {
    if (c.tileId === 'struct_storm_generator' && c.isRoot !== false && c.bridgeGroup) {
      bridgeGroups[c.bridgeGroup] = bridgeGroups[c.bridgeGroup] || { total: 0, powered: 0 };
      bridgeGroups[c.bridgeGroup].total++;
    }
    if (c.tileId === 'struct_storm_lighthouse' && c.isRoot !== false && c.requireBeams) lhReq = c.requireBeams;
  }

  const q = [];
  const vis = new Set();
  const poweredGens = new Set();
  const lhSources = new Set();
  let connectedBolts = 0;

  for (const [k, cell] of Object.entries(solid)) {
    if (cell.tileId === 'struct_storm_power_source') {
      const [x, y] = k.split(',').map(Number);
      q.push([x, y, cell]);
      vis.add(k);
    }
  }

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
        const tk = key(tx, ty);
        if (brokenSet.has(tk)) continue;
        const hit = solid[tk];
        if (!hit) continue;
        const hRx = hit.rootX ?? tx, hRy = hit.rootY ?? ty;
        if (hRx === rx && hRy === ry) continue;
        if (hit.tileId === 'struct_thunder_pillar' || hit.tileId === 'struct_storm_generator' || hit.tileId === 'struct_storm_lighthouse') {
          connectedBolts++;
          const rKey = key(hRx, hRy);
          const root = solid[rKey] || hit;
          if (root.tileId === 'struct_storm_generator') {
            if (!poweredGens.has(rKey)) {
              poweredGens.add(rKey);
              if (root.bridgeGroup && bridgeGroups[root.bridgeGroup]) bridgeGroups[root.bridgeGroup].powered++;
            }
          } else if (root.tileId === 'struct_storm_lighthouse') {
            lhSources.add(`${rx},${ry}`);
          } else if (!vis.has(rKey)) {
            vis.add(rKey);
            q.push([hRx, hRy, root]);
          }
          break;
        }
        if (isBlocker(hit.tileId)) break;
      }
    }
  }

  const unlockedBridges = Object.entries(bridgeGroups).filter(([, v]) => v.powered >= v.total).map(([k]) => k);
  const lighthouseLit = lhSources.size >= lhReq;
  return { unlockedBridges, lighthouseLit, lhBeams: lhSources.size, connectedBolts };
}

const sInit = simulate(false, false);
const sBlocked = simulate(true, false);
const sSolved = simulate(true, true);
console.log('1) Initial state:', sInit);
console.log('2) Solved dirs WITH blocking rocks intact (must NOT solve any!):', sBlocked);
console.log('3) Solved dirs AFTER breaking blocking rocks (must solve ALL 3 bridges + Lighthouse!):', sSolved);

if (sInit.unlockedBridges.length !== 0 || sInit.lighthouseLit) throw new Error('Initial state already solved!');
if (sBlocked.unlockedBridges.length !== 0 || sBlocked.lighthouseLit) throw new Error('Blocking rocks were bypassed!');
if (sSolved.unlockedBridges.length !== 3 || !sSolved.lighthouseLit) throw new Error('Final solved state incomplete!');

map.worldVersion = (map.worldVersion || 30) + 1;
fs.writeFileSync(MAP_PATH, JSON.stringify(map));
if (fs.existsSync(path.dirname(SERVER_MAP_PATH))) fs.writeFileSync(SERVER_MAP_PATH, JSON.stringify(map));
console.log(`SUCCESS! Wrote challenging multi-pillar Storm Archipelago (worldVersion=${map.worldVersion}).`);
