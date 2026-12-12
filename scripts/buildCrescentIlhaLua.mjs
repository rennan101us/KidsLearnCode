#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const MAP_PATH = path.join(ROOT, 'src/data/defaultWorldMap.json');
const SERVER_MAP_PATH = path.join(ROOT, 'server/data/global_world_map.json');
const SA_PATH = path.join(ROOT, 'serviceAccountKey.json');

function getFirestoreToken() {
  const sa = JSON.parse(fs.readFileSync(SA_PATH, 'utf8'));
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const claim = Buffer.from(JSON.stringify({
    iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token', exp: now + 3600, iat: now
  })).toString('base64url');
  const sign = crypto.createSign('RSA-SHA256');
  sign.update(`${header}.${claim}`);
  const jwt = `${header}.${claim}.${sign.sign(sa.private_key, 'base64url')}`;
  const tokResp = JSON.parse(execFileSync('curl', [
    '-s', '-X', 'POST', 'https://oauth2.googleapis.com/token',
    '-H', 'Content-Type: application/x-www-form-urlencoded',
    '-d', `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`
  ], { encoding: 'utf8' }));
  return { token: tokResp.access_token, projectId: sa.project_id };
}

// 1. Pull latest live Firestore map so Glacial, Volcanic & Storm are 100% preserved
const { token, projectId } = getFirestoreToken();
const baseUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/world_maps/global`;
const metaDoc = JSON.parse(execFileSync('curl', ['-s', '-H', `Authorization: Bearer ${token}`, baseUrl], { encoding: 'utf8' }));
const liveVer = Number(metaDoc.fields?.worldVersion?.integerValue || metaDoc.fields?.worldVersion?.doubleValue || 0);
const chunkCount = Number(metaDoc.fields?.chunkCount?.integerValue || 0);

let map = JSON.parse(fs.readFileSync(MAP_PATH, 'utf8'));
if (liveVer > (map.worldVersion || 0) && chunkCount > 0) {
  let fullJson = '';
  for (let i = 0; i < chunkCount; i++) {
    const cid = String(i).padStart(4, '0');
    const cdoc = JSON.parse(execFileSync('curl', ['-s', '-H', `Authorization: Bearer ${token}`, `${baseUrl}/chunks/${cid}`], { encoding: 'utf8' }));
    fullJson += cdoc.fields?.data?.stringValue || '';
  }
  map = JSON.parse(fullJson);
  console.log(`Pulled live Firestore map v${map.worldVersion}`);
}

for (const l of ['ground', 'decor', 'solid', 'characters', 'overhead', 'colliders']) {
  map.layers[l] = map.layers[l] || {};
}

const key = (x, y) => `${x},${y}`;

// 2. Surgically clear ONLY Ilha Lua region (-20..76, -42..36)
let cleared = 0;
for (const layerName of Object.keys(map.layers)) {
  const layer = map.layers[layerName];
  for (const k of Object.keys(layer)) {
    const [x, y] = k.split(',').map(Number);
    if (x >= -20 && x <= 76 && y >= -42 && y <= 36) {
      delete layer[k];
      cleared++;
    }
  }
}
console.log(`Cleared ${cleared} Ilha Lua tiles. Glacial, Volcanic & Storm preserved 100%.`);

const g = map.layers.ground;
const d = map.layers.decor;
const s = map.layers.solid;
const ch = map.layers.characters;

const setGround = (x, y, tileId, rotation = 0) => {
  g[key(x, y)] = { tileId, isRoot: true, rootX: x, rootY: y, rotation, flipX: false };
};
const setDecor = (x, y, tileId, gw = 1, gh = 1, extra = {}) => {
  for (let dy = 0; dy < gh; dy++) {
    for (let dx = 0; dx < gw; dx++) {
      d[key(x + dx, y + dy)] = {
        tileId, isRoot: dx === 0 && dy === 0, rootX: x, rootY: y, rotation: 0, flipX: false,
        ...(dx === 0 && dy === 0 ? extra : {})
      };
    }
  }
};
const setSolid = (x, y, tileId, gw = 1, gh = 1, extra = {}) => {
  for (let dy = 0; dy < gh; dy++) {
    for (let dx = 0; dx < gw; dx++) {
      s[key(x + dx, y + dy)] = {
        tileId, isRoot: dx === 0 && dy === 0, rootX: x, rootY: y, rotation: 0, flipX: false,
        ...(dx === 0 && dy === 0 ? extra : {})
      };
    }
  }
};
const setChar = (x, y, tileId) => {
  ch[key(x, y)] = { tileId, isRoot: true, rootX: x, rootY: y, rotation: 0, flipX: false, isCharacter: true };
};

// 3. Fill surrounding ocean (-20..76, -42..36)
for (let y = -42; y <= 36; y++) {
  for (let x = -20; x <= 76; x++) {
    setGround(x, y, 'water-wind-waker');
  }
}

// 4. Carve the classic East-facing Crescent Moon ("C" shape!) — SAND BASE (sandSet)
const sandSet = new Set();
const innerBayDist = (x, y) => ((x - 47.5) / 18.5) ** 2 + ((y + 4) / 17.0) ** 2;

for (let y = -32; y <= 24; y++) {
  for (let x = 2; x <= 62; x++) {
    const outerD = ((x - 33) / 27) ** 2 + ((y + 4) / 25) ** 2;
    const innerD = innerBayDist(x, y);
    if (outerD <= 1.0 && innerD >= 1.0) {
      sandSet.add(key(x, y));
    }
  }
}

// Guarantee clean pads for North Sanctuary plateau
for (let y = -28; y <= -18; y++) for (let x = 32; x <= 46; x++) sandSet.add(key(x, y));

// Clean sandSet: no 1-tile thin tips or notches so native dirt-edge-001..010 snaps cleanly!
function smoothMask(set) {
  for (let iter = 0; iter < 10; iter++) {
    let changed = false;
    const box = new Set();
    for (const k of set) {
      const [x, y] = k.split(',').map(Number);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) box.add(key(x + dx, y + dy));
    }
    for (const k of box) {
      const [x, y] = k.split(',').map(Number);
      const n = set.has(key(x, y - 1)), so = set.has(key(x, y + 1)), w = set.has(key(x - 1, y)), e = set.has(key(x + 1, y));
      const deg = (n ? 1 : 0) + (so ? 1 : 0) + (w ? 1 : 0) + (e ? 1 : 0);
      if (!set.has(k) && deg >= 3) { set.add(k); changed = true; }
      else if (set.has(k) && (deg <= 1 || (!n && !so) || (!w && !e))) { set.delete(k); changed = true; }
    }
    if (!changed) break;
  }
}
smoothMask(sandSet);

// 5. Auto-tile Layer 1: Native Sand-to-Water (dirt-edge-001..010)
const sandStats = { solid: 0, edge: 0, corner: 0 };
for (const k of sandSet) {
  const [x, y] = k.split(',').map(Number);
  const n = sandSet.has(key(x, y - 1));
  const so = sandSet.has(key(x, y + 1));
  const w = sandSet.has(key(x - 1, y));
  const e = sandSet.has(key(x + 1, y));

  if (!n && !w && so && e) { setGround(x, y, 'dirt-edge-001'); sandStats.corner++; }      // NW outer corner
  else if (!n && !e && so && w) { setGround(x, y, 'dirt-edge-010'); sandStats.corner++; } // NE outer corner
  else if (!so && !w && n && e) { setGround(x, y, 'dirt-edge-007'); sandStats.corner++; } // SW outer corner
  else if (!so && !e && n && w) { setGround(x, y, 'dirt-edge-009'); sandStats.corner++; } // SE outer corner
  else if (!n && so) { setGround(x, y, 'dirt-edge-002'); sandStats.edge++; }              // N edge
  else if (!so && n) { setGround(x, y, 'dirt-edge-008'); sandStats.edge++; }              // S edge
  else if (!w && e) { setGround(x, y, 'dirt-edge-004'); sandStats.edge++; }               // W edge
  else if (!e && w) { setGround(x, y, 'dirt-edge-006'); sandStats.edge++; }               // E edge
  else { setGround(x, y, 'dirt-edge-005'); sandStats.solid++; }                           // Solid native sand!
}

// 6. Carve Layer 2: Native Grass-over-Sand (grassSet) nested cleanly inside sandSet,
//    leaving a 1-2 tile sandy shore all around the outside and a wide 3-5 tile sandy BEACH in the East Crescent Bay!
const grassSet = new Set();
for (const k of sandSet) {
  const [x, y] = k.split(',').map(Number);
  // Must be strictly interior to sandSet (all 8 neighbors are sand!)
  let allSand = true;
  for (let dy = -1; dy <= 1 && allSand; dy++) {
    for (let dx = -1; dx <= 1 && allSand; dx++) {
      if (!sandSet.has(key(x + dx, y + dy))) allSand = false;
    }
  }
  if (!allSand) continue;
  // Pull back 3-4 tiles from the inner East Crescent Bay so a gorgeous golden beach hugs the bay & pier!
  if (innerBayDist(x, y) < 1.38 && x >= 24 && y >= -15 && y <= 13) continue;
  grassSet.add(key(x, y));
}
// Ensure North Sanctuary plateau & West/SW plateaus stay lush grass
for (let y = -27; y <= -19; y++) for (let x = 33; x <= 45; x++) if (sandSet.has(key(x, y))) grassSet.add(key(x, y));
smoothMask(grassSet);

// Auto-tile Grass-over-Sand using native dirt-corner-001..016 + grass-006!
const grassStats = { solid: 0, edge: 0, corner: 0 };
for (const k of grassSet) {
  const [x, y] = k.split(',').map(Number);
  const n = grassSet.has(key(x, y - 1));
  const so = grassSet.has(key(x, y + 1));
  const w = grassSet.has(key(x - 1, y));
  const e = grassSet.has(key(x + 1, y));

  if (!n && !w && so && e) { setGround(x, y, 'dirt-corner-001'); grassStats.corner++; }      // NW grass over sand
  else if (!n && !e && so && w) { setGround(x, y, 'dirt-corner-004'); grassStats.corner++; } // NE grass over sand
  else if (!so && !w && n && e) { setGround(x, y, 'dirt-corner-013'); grassStats.corner++; } // SW grass over sand
  else if (!so && !e && n && w) { setGround(x, y, 'dirt-corner-016'); grassStats.corner++; } // SE grass over sand
  else if (!n && so) { setGround(x, y, 'dirt-corner-002'); grassStats.edge++; }              // N grass over sand
  else if (!so && n) { setGround(x, y, 'dirt-corner-014'); grassStats.edge++; }              // S grass over sand
  else if (!w && e) { setGround(x, y, 'dirt-corner-005'); grassStats.edge++; }               // W grass over sand
  else if (!e && w) { setGround(x, y, 'dirt-corner-008'); grassStats.edge++; }               // E grass over sand
  else { setGround(x, y, 'grass-006'); grassStats.solid++; }                                 // Solid grass-006!
}

// 7. Build 3 Lush 2-Tile-Tall Inland Plateaus (Verticality!)
function buildLuaPlateau(x0, y0, x1, y1, stairXs = []) {
  const stairSet = new Set(stairXs);
  for (let y = y0; y <= y1 - 2; y++) {
    for (let x = x0; x <= x1; x++) {
      setGround(x, y, 'grass-006');
      if (y === y0 && x === x0) setSolid(x, y, 'tile_cliff_lua_rim_nw');
      else if (y === y0 && x === x1) setSolid(x, y, 'tile_cliff_lua_rim_ne');
      else if (y === y0) setSolid(x, y, 'tile_cliff_lua_rim_n');
      else if (x === x0) setSolid(x, y, 'tile_cliff_lua_rim_w');
      else if (x === x1) setSolid(x, y, 'tile_cliff_lua_rim_e');
    }
  }
  for (let x = x0; x <= x1; x++) {
    if (stairSet.has(x)) {
      delete s[key(x, y1 - 1)];
      delete s[key(x, y1)];
      setGround(x, y1 - 1, 'struct_stairs_wood_north');
      setGround(x, y1, 'struct_stairs_wood_north');
    } else if (x === x0) {
      setSolid(x, y1 - 1, 'tile_cliff_lua_left_top');
      setSolid(x, y1, 'tile_cliff_lua_left_base');
    } else if (x === x1) {
      setSolid(x, y1 - 1, 'tile_cliff_lua_right_top');
      setSolid(x, y1, 'tile_cliff_lua_right_base');
    } else {
      setSolid(x, y1 - 1, 'tile_cliff_lua_top');
      setSolid(x, y1, 'tile_cliff_lua_base');
    }
  }
}

buildLuaPlateau(33, -27, 45, -19, [38, 39]); // Plateau 1: North Lunar Sanctuary
buildLuaPlateau(9, -15, 16, -8, [12, 13]);   // Plateau 2: West Meadow Overlook
buildLuaPlateau(13, 6, 22, 13, [17, 18]);    // Plateau 3: Southwest Terran Ridge

// 8. Royal Stone Mosaic ONLY near Cromos Shop and near the Lunar Altar!
const isPureGrass = (x, y) => g[key(x, y)]?.tileId === 'grass-006';
const paintMosaic = (x0, y0, x1, y1) => {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (isPureGrass(x, y)) setGround(x, y, 'tile_ground_stone_mosaic');
    }
  }
};
paintMosaic(18, -7, 23, -5);    // Front of Cromos Shop
paintMosaic(36, -25, 41, -22);  // Around Lunar Altar

// 9. Place Key Structures, Mentors, Heroes & Terran (NO nests on Ilha Lua!)
setSolid(19, -11, 'struct_cromos_shop', 4, 4);
setChar(18, -3, 'npc_monkey_builder');     // Bambu
setChar(23, -6, 'npc_chameleon_magician'); // Cromos
setChar(14, 1, 'npc_rabbit_farmer');       // Flora

setSolid(38, -25, 'struct_lunar_altar', 2, 2);
setChar(36, -22, 'npc_turtle_elder');      // Mestre Casco
setChar(35, -24, 'char_cat_mage_m');       // Merlin
setChar(42, -22, 'char_cat_witch_f');      // Luna

// Barnabé's Pier & Ferry right on the golden sandy bay beach!
setDecor(29, -1, 'struct_wooden_pier', 2, 2, { collider: { enabled: false } });
setSolid(31, -2, 'struct_barnabe_ferry', 5, 3);
setChar(27, -2, 'npc_alligator_ferryman'); // Barnabé on the sandy beach!
setChar(17, 9, 'dragon_land_boulder');     // Terran atop Southwest Ridge

map.spawnPoint = { x: 20 * 64, y: -3 * 64 };

// 10. Populate lush flora (trees, rocks, mushrooms, berry bushes, tall grass & flowers!)
const reserved = new Set();
const reserveBox = (x0, y0, x1, y1) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) reserved.add(key(x, y));
};
reserveBox(17, -12, 24, 2);    // Village & open player building meadow
reserveBox(25, -4, 36, 3);     // Sandy beach pier approach & Barnabé
reserveBox(33, -27, 45, -18);  // Lunar Sanctuary plateau
reserveBox(15, 7, 20, 14);     // Terran plateau stairs & arena
reserveBox(11, -9, 14, -6);    // West Hill stairs

const hash = (x, y, salt = 0) => {
  let h = (x * 374761393 + y * 668265263 + salt * 1442695041) ^ 0x5bf03635;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const canPlaceSolid = (x, y, gw = 1, gh = 1) => {
  for (let dy = 0; dy < gh; dy++) {
    for (let dx = 0; dx < gw; dx++) {
      const tx = x + dx, ty = y + dy;
      const tk = key(tx, ty);
      if (!isPureGrass(tx, ty) || reserved.has(tk) || s[tk] || d[tk] || ch[tk]) return false;
    }
  }
  return true;
};

const floraCounts = { trees: 0, rocks: 0, bushes: 0, mushrooms: 0, flowers: 0, tallGrass: 0 };

for (let y = -28; y <= 18; y++) {
  for (let x = 5; x <= 55; x++) {
    const r = hash(x, y, 1);
    if (r < 0.044 && canPlaceSolid(x, y, 2, 3)) {
      setSolid(x, y, hash(x, y, 2) < 0.6 ? 'nature_oak_tree' : 'nature_pine_tree', 2, 3);
      reserveBox(x - 1, y - 1, x + 2, y + 3);
      floraCounts.trees++;
    } else if (r >= 0.044 && r < 0.072 && canPlaceSolid(x, y, 2, 3)) {
      setSolid(x, y, hash(x, y, 3) < 0.65 ? 'tree-1' : 'tree-2', 2, 3);
      reserveBox(x - 1, y - 1, x + 2, y + 3);
      floraCounts.trees++;
    }
  }
}

for (let y = -28; y <= 18; y++) {
  for (let x = 5; x <= 55; x++) {
    if (!canPlaceSolid(x, y, 1, 1)) continue;
    const r = hash(x, y, 4);
    if (r < 0.032) {
      const r2 = hash(x, y, 5);
      setSolid(x, y, r2 < 0.4 ? 'rock-1' : (r2 < 0.75 ? 'rock-2' : 'nature_rock_boulder'));
      floraCounts.rocks++;
    } else if (r >= 0.032 && r < 0.056) {
      setSolid(x, y, 'nature_berry_bush');
      floraCounts.bushes++;
    }
  }
}

const flowers = ['flower-blue', 'flower-red', 'flower-white', 'flower-small-1', 'flower-small-2', 'magic_flower'];
const mushrooms = ['mushroom-1', 'mushroom-2', 'mushroom-3'];
for (let y = -28; y <= 18; y++) {
  for (let x = 5; x <= 55; x++) {
    const tk = key(x, y);
    if (!isPureGrass(x, y) || s[tk] || d[tk] || ch[tk]) continue;
    const r = hash(x, y, 7);
    if (r < 0.036) {
      setDecor(x, y, mushrooms[Math.floor(hash(x, y, 8) * mushrooms.length)]);
      floraCounts.mushrooms++;
    } else if (r < 0.12) {
      setDecor(x, y, flowers[Math.floor(hash(x, y, 9) * flowers.length)]);
      floraCounts.flowers++;
    } else if (r < 0.17 && !reserved.has(tk)) {
      setDecor(x, y, 'tall-grass');
      floraCounts.tallGrass++;
    }
  }
}

console.log('Native Sand Base:', sandStats, '| Native Grass-over-Sand:', grassStats);
console.log('Flora Populated:', floraCounts);

// 11. Bump worldVersion, save locally & sync to Firestore!
map.worldVersion = (map.worldVersion || 46) + 1;
const raw = JSON.stringify(map);
fs.writeFileSync(MAP_PATH, raw);
if (fs.existsSync(path.dirname(SERVER_MAP_PATH))) fs.writeFileSync(SERVER_MAP_PATH, raw);

const chunkSize = 350000;
const chunks = [];
for (let i = 0; i < raw.length; i += chunkSize) chunks.push(raw.slice(i, i + chunkSize));
for (let i = 0; i < chunks.length; i++) {
  const cid = String(i).padStart(4, '0');
  const body = JSON.stringify({ fields: { index: { integerValue: String(i) }, data: { stringValue: chunks[i] } } });
  const res = execFileSync('curl', ['-s', '-X', 'PATCH', `${baseUrl}/chunks/${cid}`, '-H', `Authorization: Bearer ${token}`, '-H', 'Content-Type: application/json', '--data-binary', '@-'], { input: body, encoding: 'utf8' });
  if (res.includes('"error"')) throw new Error(`Chunk ${cid} failed: ${res}`);
}
const metaBody = JSON.stringify({
  fields: {
    worldVersion: { integerValue: String(map.worldVersion) },
    chunkCount: { integerValue: String(chunks.length) },
    chunked: { booleanValue: true },
    updatedAt: { stringValue: new Date().toISOString() },
    updatedBy: { stringValue: 'Native 2-Layer Sand & Grass Crescent Ilha Lua (v47)' }
  }
});
const metaRes = execFileSync('curl', ['-s', '-X', 'PATCH', baseUrl, '-H', `Authorization: Bearer ${token}`, '-H', 'Content-Type: application/json', '--data-binary', '@-'], { input: metaBody, encoding: 'utf8' });
if (metaRes.includes('"error"')) throw new Error(`Meta failed: ${metaRes}`);

console.log(`SUCCESS! Synced Native 2-Layer Crescent Ilha Lua v${map.worldVersion} (${chunks.length} chunks) to Firestore!`);
