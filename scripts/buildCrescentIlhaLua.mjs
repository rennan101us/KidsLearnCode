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

// 2. Surgically clear ONLY Ilha Lua region (-20..76, -42..36) — NEVER touch Glacial, Volcanic, or Storm!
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

// 4. Carve the classic East-facing Crescent Moon ("C" shape!)
const land = new Set();
const innerBayDist = (x, y) => ((x - 47.5) / 18.5) ** 2 + ((y + 4) / 17.0) ** 2;

for (let y = -32; y <= 24; y++) {
  for (let x = 2; x <= 62; x++) {
    const ripple = 0.03 * Math.sin(x * 0.34 + y * 0.27) + 0.02 * Math.cos(x * 0.22 - y * 0.41);
    const outerD = ((x - 33) / 27) ** 2 + ((y + 4) / 25) ** 2;
    const innerD = innerBayDist(x, y);
    if (outerD <= 1.0 + ripple && innerD >= 1.0 - ripple * 0.8) {
      land.add(key(x, y));
    }
  }
}

// Guarantee clean pads for elevated North Sanctuary plateau & South Crescent Tip
const addPad = (x0, y0, x1, y1) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) land.add(key(x, y));
};
addPad(32, -28, 46, -18); // North Crescent Tip (Lunar Sanctuary Plateau)

// 5. Strict Geometric Cleanup: eliminate 1-tile slivers, notches, and multi-diagonal tip pinches!
for (let iter = 0; iter < 12; iter++) {
  let changed = false;
  const box = new Set();
  for (const k of land) {
    const [x, y] = k.split(',').map(Number);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) box.add(key(x + dx, y + dy));
  }
  for (const k of box) {
    const [x, y] = k.split(',').map(Number);
    const n = land.has(key(x, y - 1));
    const so = land.has(key(x, y + 1));
    const w = land.has(key(x - 1, y));
    const e = land.has(key(x + 1, y));
    const deg = (n ? 1 : 0) + (so ? 1 : 0) + (w ? 1 : 0) + (e ? 1 : 0);
    if (!land.has(k) && deg >= 3) {
      land.add(k);
      changed = true;
    } else if (land.has(k) && (deg <= 1 || (!n && !so) || (!w && !e))) {
      land.delete(k);
      changed = true;
    }
  }
  // Eliminate multi-diagonal interior pinches AND south-edge dual-diagonal pinches at tips!
  for (const k of Array.from(land)) {
    const [x, y] = k.split(',').map(Number);
    const n = land.has(key(x, y - 1)), so = land.has(key(x, y + 1)), w = land.has(key(x - 1, y)), e = land.has(key(x + 1, y));
    const nw = land.has(key(x - 1, y - 1)), ne = land.has(key(x + 1, y - 1)), sw = land.has(key(x - 1, y + 1)), se = land.has(key(x + 1, y + 1));
    if (n && so && w && e) {
      const missing = [];
      if (!nw) missing.push([x - 1, y - 1]);
      if (!ne) missing.push([x + 1, y - 1]);
      if (!sw) missing.push([x - 1, y + 1]);
      if (!se) missing.push([x + 1, y + 1]);
      if (missing.length >= 2) {
        land.add(key(missing[0][0], missing[0][1]));
        changed = true;
      }
    } else if (!so && n && w && e && !nw && !ne) {
      // Tip pinch: fill nw so only 1 inner corner remains
      land.add(key(x - 1, y - 1));
      changed = true;
    }
  }
  if (!changed) break;
}

// 6. Auto-tile Ilha Lua ground: classic grass-006 interior + zero-gap Lua SVG coastline + earth coastal cliffs!
const stats = { grass: 0, edge: 0, outerCorner: 0, innerN: 0, innerSW: 0, innerSE: 0, edgeWJoin: 0, edgeEJoin: 0, coast: 0 };

for (const k of land) {
  const [x, y] = k.split(',').map(Number);
  const n = land.has(key(x, y - 1));
  const so = land.has(key(x, y + 1));
  const w = land.has(key(x - 1, y));
  const e = land.has(key(x + 1, y));
  const nw = land.has(key(x - 1, y - 1));
  const ne = land.has(key(x + 1, y - 1));
  const sw = land.has(key(x - 1, y + 1));
  const se = land.has(key(x + 1, y + 1));

  if (n && so && w && e) {
    if (!nw) { setGround(x, y, 'tile_ground_lua_inner_corner', 0); stats.innerN++; }
    else if (!ne) { setGround(x, y, 'tile_ground_lua_inner_corner', 90); stats.innerN++; }
    else if (!sw) { setGround(x, y, 'tile_ground_lua_inner_sw_cliff', 0); stats.innerSW++; }
    else if (!se) { setGround(x, y, 'tile_ground_lua_inner_se_cliff', 0); stats.innerSE++; }
    else { setGround(x, y, 'grass-006', 0); stats.grass++; }
  } else if (!n && !w && so && e) {
    setGround(x, y, 'tile_ground_lua_outer_corner', 0); stats.outerCorner++;
  } else if (!n && !e && so && w) {
    setGround(x, y, 'tile_ground_lua_outer_corner', 90); stats.outerCorner++;
  } else if (!so && n && !w && e) {
    if (nw) { setGround(x, y, 'tile_ground_lua_edge_w_cliff_join', 0); stats.edgeWJoin++; }
    else { setGround(x, y, 'tile_ground_lua_edge', 270); stats.edge++; }
  } else if (!so && n && !e && w) {
    if (ne) { setGround(x, y, 'tile_ground_lua_edge_e_cliff_join', 0); stats.edgeEJoin++; }
    else { setGround(x, y, 'tile_ground_lua_edge', 90); stats.edge++; }
  } else if (!so && n) {
    // CRITICAL TIP FIX: handle concave NW/NE corners along south shores at the tips of the crescent!
    if (w && e && !nw) { setGround(x, y, 'tile_ground_lua_inner_corner', 0); stats.innerN++; }
    else if (w && e && !ne) { setGround(x, y, 'tile_ground_lua_inner_corner', 90); stats.innerN++; }
    else { setGround(x, y, 'grass-006', 0); stats.grass++; }
  } else if (!n && so) {
    setGround(x, y, 'tile_ground_lua_edge', 0); stats.edge++;
  } else if (!e && w) {
    if (ne) { setGround(x, y, 'tile_ground_lua_edge_e_cliff_join', 0); stats.edgeEJoin++; }
    else { setGround(x, y, 'tile_ground_lua_edge', 90); stats.edge++; }
  } else if (!w && e) {
    if (nw) { setGround(x, y, 'tile_ground_lua_edge_w_cliff_join', 0); stats.edgeWJoin++; }
    else { setGround(x, y, 'tile_ground_lua_edge', 270); stats.edge++; }
  } else {
    setGround(x, y, 'grass-006', 0); stats.grass++;
  }

  if (!so && n) {
    const ck = key(x, y + 1);
    if (!land.has(ck)) {
      const cid = (!w && e) ? 'tile_cliff_lua_coast_sw' : (!e && w) ? 'tile_cliff_lua_coast_se' : 'tile_cliff_lua_coast_s';
      setSolid(x, y + 1, cid);
      stats.coast++;
    }
  }
}

// 7. Paint Golden Sandy Beach curving along the inner East Crescent Bay!
const isPureGrass = (x, y) => g[key(x, y)]?.tileId === 'grass-006';
let sandCount = 0;
for (const k of land) {
  const [x, y] = k.split(',').map(Number);
  if (!isPureGrass(x, y)) continue;
  // Smooth golden beach band hugging the entire inner East Crescent Bay!
  const idist = innerBayDist(x, y);
  if (idist <= 1.48 && x >= 24 && y >= -16 && y <= 14) {
    setGround(x, y, 'tile_ground_sand_beach');
    sandCount++;
  }
}
console.log(`Painted ${sandCount} golden sand beach tiles along the inner Crescent Bay!`);

// 8. Build 3 Lush 2-Tile-Tall Inland Plateaus (Verticality!)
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

// Plateau 1: North Lunar Sanctuary (elevated 2 tiles overlooking the Crescent Bay!)
buildLuaPlateau(33, -27, 45, -19, [38, 39]);
// Plateau 2: West Meadow Lookout Hill (scenic verticality behind the village!)
buildLuaPlateau(9, -15, 16, -8, [12, 13]);
// Plateau 3: Southwest Terran Ridge (elevated arena for Terran boss!)
buildLuaPlateau(13, 6, 22, 13, [17, 18]);

// 9. Royal Stone Mosaic ONLY near the Shop/House and near the Lunar Altar!
const paintMosaic = (x0, y0, x1, y1) => {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (isPureGrass(x, y)) setGround(x, y, 'tile_ground_stone_mosaic');
    }
  }
};
paintMosaic(18, -7, 23, -5);    // Cozy stone mosaic terrace right in front of Cromos Shop
paintMosaic(36, -25, 41, -22);  // Sacred stone mosaic right around the Lunar Altar

// 10. Place Key Structures, Mentors, Heroes & Terran (NO nests / incubators on Ilha Lua!)
// Central Village
setSolid(19, -11, 'struct_cromos_shop', 4, 4);
setChar(18, -3, 'npc_monkey_builder');     // Bambu
setChar(23, -6, 'npc_chameleon_magician'); // Cromos
setChar(14, 1, 'npc_rabbit_farmer');       // Flora

// North Elevated Lunar Sanctuary (NO prop_dragon_incubator!)
setSolid(38, -25, 'struct_lunar_altar', 2, 2);
setChar(36, -22, 'npc_turtle_elder');      // Mestre Casco
setChar(35, -24, 'char_cat_mage_m');       // Merlin
setChar(42, -22, 'char_cat_witch_f');      // Luna

// Barnabé's Pier & Ferry RIGHT NEXT TO THE SANDY CRESCENT BAY BEACH!
// Inner bay water starts at x=30 at y=-1..0; sandy beach is at x=25..28, y=-4..2!
// Place wooden pier at (29, -1) in decor jutting straight into the calm blue bay, with Ferry moored at (31, -2)!
delete s[key(29, -1)]; delete s[key(30, -1)]; delete s[key(29, 0)]; delete s[key(30, 0)];
setDecor(29, -1, 'struct_wooden_pier', 2, 2, { collider: { enabled: false } });
setSolid(31, -2, 'struct_barnabe_ferry', 5, 3);
setChar(27, -2, 'npc_alligator_ferryman'); // Barnabé right on the sandy bay beach!

// Terran (Ato 1 Boss) atop Southwest Ridge Plateau
setChar(17, 9, 'dragon_land_boulder');

// Spawn point right in the cozy village clearing (20, -3)
map.spawnPoint = { x: 20 * 64, y: -3 * 64 };

// 11. Populate Ilha Lua with lush trees, rocks, mushrooms, berry bushes, tall grass & flowers!
const reserved = new Set();
const reserveBox = (x0, y0, x1, y1) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) reserved.add(key(x, y));
};
reserveBox(17, -12, 24, 2);    // Village shop & open player building yard
reserveBox(25, -4, 36, 3);     // Sandy beach pier approach & Barnabé
reserveBox(33, -27, 45, -18);  // Lunar Sanctuary plateau
reserveBox(15, 7, 20, 14);     // Terran boss plateau stairs & arena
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

// Trees (oak, pine, tree-1, tree-2)
for (let y = -28; y <= 18; y++) {
  for (let x = 5; x <= 55; x++) {
    const r = hash(x, y, 1);
    if (r < 0.044 && canPlaceSolid(x, y, 2, 3)) {
      setSolid(x, y, hash(x, y, 2) < 0.6 ? 'nature_oak_tree' : 'nature_pine_tree', 2, 3);
      reserveBox(x - 1, y - 1, x + 2, y + 3);
      floraCounts.trees++;
    } else if (r >= 0.044 && r < 0.072 && canPlaceSolid(x, y, 1, 1)) {
      setSolid(x, y, hash(x, y, 3) < 0.65 ? 'tree-1' : 'tree-2');
      floraCounts.trees++;
    }
  }
}

// Rocks & Berry Bushes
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

// Decor Flora: Mushrooms, Flowers, Magic Flowers & Tall Grass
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

// 12. Strict Automated Geometric Seam Verifier (including south-tip diagonal corners!)
let multiDiag = 0, innerWithSouthGaps = 0, coastEdgeSeams = 0, tipMismatches = 0;
for (const k of land) {
  const [x, y] = k.split(',').map(Number);
  const c = g[k];
  const n = land.has(key(x, y - 1)), so = land.has(key(x, y + 1)), w = land.has(key(x - 1, y)), e = land.has(key(x + 1, y));
  const nw = land.has(key(x - 1, y - 1)), ne = land.has(key(x + 1, y - 1)), sw = land.has(key(x - 1, y + 1)), se = land.has(key(x + 1, y + 1));
  if (n && so && w && e && (((!nw?1:0)+(!ne?1:0)+(!sw?1:0)+(!se?1:0)) > 1)) multiDiag++;
  if (c.tileId === 'tile_ground_lua_inner_corner' && (c.rotation === 180 || c.rotation === 270)) innerWithSouthGaps++;
  if (!w && e && nw && c.tileId !== 'tile_ground_lua_edge_w_cliff_join') coastEdgeSeams++;
  if (!e && w && ne && c.tileId !== 'tile_ground_lua_edge_e_cliff_join') coastEdgeSeams++;
  if (!so && n && w && e && (!nw || !ne) && c.tileId !== 'tile_ground_lua_inner_corner') tipMismatches++;
}

console.log('Crescent Ilha Lua Stats:', stats);
console.log('Flora Populated:', floraCounts);
console.log('Geometric Seam Audit:', { multiDiag, innerWithSouthGaps, coastEdgeSeams, tipMismatches, totalMismatches: multiDiag + innerWithSouthGaps + coastEdgeSeams + tipMismatches });
if (multiDiag + innerWithSouthGaps + coastEdgeSeams + tipMismatches > 0) {
  throw new Error('Ilha Lua geometric seam audit failed!');
}

// 13. Bump worldVersion, save locally & sync to Firestore!
map.worldVersion = (map.worldVersion || 44) + 1;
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
    updatedBy: { stringValue: 'Crescent Ilha Lua Beach, Verticality & Clean Tips (v45)' }
  }
});
const metaRes = execFileSync('curl', ['-s', '-X', 'PATCH', baseUrl, '-H', `Authorization: Bearer ${token}`, '-H', 'Content-Type: application/json', '--data-binary', '@-'], { input: metaBody, encoding: 'utf8' });
if (metaRes.includes('"error"')) throw new Error(`Meta failed: ${metaRes}`);

console.log(`SUCCESS! Synced Crescent Ilha Lua v${map.worldVersion} (${chunks.length} chunks) to Firestore!`);
