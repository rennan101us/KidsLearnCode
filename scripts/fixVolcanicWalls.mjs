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

// 1. Pull latest live Firestore map so Admin edits & other islands are 100% preserved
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
} else {
  console.log(`Using local map v${map.worldVersion} (live Firestore is v${liveVer})`);
}

const g = map.layers.ground;
const s = map.layers.solid;
const d = map.layers.decor;
const key = (x, y) => `${x},${y}`;

const setG = (x, y, tileId) => { g[key(x, y)] = { tileId, isRoot: true, rootX: x, rootY: y, rotation: 0, flipX: false }; };
const setS = (x, y, tileId) => { s[key(x, y)] = { tileId, isRoot: true, rootX: x, rootY: y, rotation: 0, flipX: false }; };
const isLand = (x, y) => {
  const c = g[key(x, y)];
  return c && c.tileId && !c.tileId.includes('water');
};
const isTop = (id) => id === 'tile_cliff_volcanic_top' || id === 'tile_cliff_volcanic_left_top' || id === 'tile_cliff_volcanic_right_top';
const isBase = (id) => id === 'tile_cliff_volcanic_base' || id === 'tile_cliff_volcanic_left_base' || id === 'tile_cliff_volcanic_right_base';

// =========================================================================
// STEP 0: RESET SOLVED PUZZLE LAVA BRIDGES & BOULDERS TO FRESH UNSOLVED STATE
// =========================================================================
for (const [k, c] of Object.entries(g)) {
  const [x, y] = k.split(',').map(Number);
  if (x <= -24 && c && c.tileId === 'tile_ground_basalt_cooled') {
    setG(x, y, 'magma-stylized');
  }
}
for (const [k, c] of Object.entries(s)) {
  const [x] = k.split(',').map(Number);
  if (x <= -24 && c && c.tileId === 'struct_volcanic_push_boulder') {
    delete s[k];
  }
}
const puzzleBoulders = [
  ['volc_p1_camp_gate', [[-47, -1], [-46, 1]]],
  ['volc_p2_south_moat', [[-63, 8], [-61, 7]]],
  ['volc_p3_west_river', [[-76, 1], [-73, -1], [-73, 3]]],
  ['volc_p4_east_terrace', [[-64, -8], [-66, -5], [-61, -5]]],
  ['volc_p5_cave_trench', [[-70, -19], [-67, -20], [-67, -16]]],
  ['volc_p6_caldera_summit', [[-68, -20], [-66, -18], [-70, -16], [-66, -15]]]
];
for (const [grp, coords] of puzzleBoulders) {
  for (const [bx, by] of coords) {
    s[key(bx, by)] = { tileId: 'struct_volcanic_push_boulder', isRoot: true, rootX: bx, rootY: by, rotation: 0, flipX: false, puzzleGroup: grp };
  }
}

// =========================================================================
// STEP 1: REPLACE VERTICAL STACKED CLIFF DIVIDERS WITH NATURAL MAGMA RIVERS
// =========================================================================
// 1a. Camp Barrier along x = -50..-49 (y = -36..24)
for (let y = -36; y <= 24; y++) {
  for (const bx of [-50, -49]) {
    const k = key(bx, y);
    if (s[k] && (isTop(s[k].tileId) || isBase(s[k].tileId))) {
      delete s[k];
    }
    if (isLand(bx, y)) {
      if (!g[k]?.tileId?.includes('magma')) {
        setG(bx, y, 'magma-stylized');
      }
      if (d[k]) delete d[k];
    }
  }
}

// 1b. Caldera / East Flank Divider along x = -60 (y = -42..-24)
for (let y = -42; y <= -24; y++) {
  const k = key(-60, y);
  if (s[k] && (isTop(s[k].tileId) || isBase(s[k].tileId))) {
    delete s[k];
  }
  if (isLand(-60, y)) {
    if (!g[k]?.tileId?.includes('magma')) {
      setG(-60, y, 'magma-stylized');
    }
    if (d[k]) delete d[k];
  }
}

// =========================================================================
// STEP 2: REMOVE MISPLACED / FLOATING CLIFF TOPS ON NORTH & MID RIDGES
// =========================================================================
// 2a. North Ridge west of -91 (x = -102..-92, y = -24): replace floating tops over lava/rim with magma-stylized
for (let x = -102; x <= -92; x++) {
  const k = key(x, -24);
  if (s[k] && (isTop(s[k].tileId) || isBase(s[k].tileId))) delete s[k];
  if (isLand(x, -24) && !g[k]?.tileId?.includes('magma')) {
    setG(x, -24, 'magma-stylized');
  }
}
// 2b. North Ridge over Mid-Terrace Magma River (x = -74..-72, y = -24): connect magma river cleanly
for (let x = -74; x <= -72; x++) {
  const k = key(x, -24);
  if (s[k] && (isTop(s[k].tileId) || isBase(s[k].tileId))) delete s[k];
  if (isLand(x, -24)) setG(x, -24, 'magma-stylized');
}
// 2c. Mid Ridge over Central-West Magma River (x = -80..-78, y = -10): keep magma river open
for (let x = -80; x <= -78; x++) {
  const k = key(x, -10);
  if (s[k] && (isTop(s[k].tileId) || isBase(s[k].tileId))) delete s[k];
  if (isLand(x, -10)) setG(x, -10, 'magma-stylized');
}
// 2d. Mid Ridge behind outer rim (x = -54..-51, y = -10) & above Camp tents/trees (x = -48..-42, y = -10)
for (let x = -54; x <= -42; x++) {
  const k = key(x, -10);
  if (s[k] && (isTop(s[k].tileId) || isBase(s[k].tileId))) delete s[k];
}
// 2e. Replace old blocked stairs under West Mid Ridge (-91..-90, -10..-9) with clean basalt so cliff sits cleanly
for (const x of [-91, -90]) {
  for (const y of [-10, -9]) {
    if (g[key(x, y)]?.tileId === 'struct_stairs_volcanic_north') {
      setG(x, y, 'tile_ground_basalt');
    }
  }
}

// =========================================================================
// STEP 3: NORMALIZE EVERY HORIZONTAL CLIFF SEGMENT INTO COMPLETE 2-TILE ZELDA CLIFFS
// =========================================================================
const topRows = new Map();
for (const [k, c] of Object.entries(s)) {
  const [x, y] = k.split(',').map(Number);
  if (x <= -24 && c && isTop(c.tileId)) {
    if (!topRows.has(y)) topRows.set(y, []);
    topRows.get(y).push(x);
  }
}

for (const [y, xs] of topRows.entries()) {
  xs.sort((a, b) => a - b);
  // Group contiguous horizontal runs
  const runs = [];
  for (const x of xs) {
    if (!runs.length || x > runs[runs.length - 1][1] + 1) {
      runs.push([x, x]);
    } else {
      runs[runs.length - 1][1] = x;
    }
  }
  for (const [xStart, xEnd] of runs) {
    const len = xEnd - xStart + 1;
    if (len < 2) {
      // Remove any 1-tile isolated cliff pillar
      delete s[key(xStart, y)];
      if (isBase(s[key(xStart, y + 1)]?.tileId)) delete s[key(xStart, y + 1)];
      continue;
    }
    for (let x = xStart; x <= xEnd; x++) {
      const topId = x === xStart
        ? 'tile_cliff_volcanic_left_top'
        : x === xEnd
          ? 'tile_cliff_volcanic_right_top'
          : 'tile_cliff_volcanic_top';
      const baseId = x === xStart
        ? 'tile_cliff_volcanic_left_base'
        : x === xEnd
          ? 'tile_cliff_volcanic_right_base'
          : 'tile_cliff_volcanic_base';

      setS(x, y, topId);
      setS(x, y + 1, baseId);
      // Clear any stray decor under the cliff face
      if (d[key(x, y)]) delete d[key(x, y)];
      if (d[key(x, y + 1)]) delete d[key(x, y + 1)];
    }
  }
}

// Remove any orphaned base tiles without a matching top at y-1
for (const [k, c] of Object.entries(s)) {
  const [x, y] = k.split(',').map(Number);
  if (x <= -24 && c && isBase(c.tileId)) {
    if (!isTop(s[key(x, y - 1)]?.tileId)) {
      delete s[k];
    }
  }
}

// =========================================================================
// STEP 4: CLEAN ALL STRAY DECOR OVERLAYS SITTING ON MAGMA TILES
// =========================================================================
let cleanedDecorOverMagma = 0;
for (const [k, dc] of Object.entries(d)) {
  const [x] = k.split(',').map(Number);
  const gc = g[k];
  if (x <= -24 && gc && gc.tileId && gc.tileId.includes('magma')) {
    delete d[k];
    cleanedDecorOverMagma++;
  }
}

// =========================================================================
// VERIFIER 1: VOLCANIC WALL COHERENCE AUDIT
// =========================================================================
let topWithoutBase = 0;
let baseWithoutTop = 0;
let verticalStackTop = 0;
let unclosedLeftEnd = 0;
let unclosedRightEnd = 0;
let decorOverMagma = 0;

for (const [k, c] of Object.entries(s)) {
  const [x, y] = k.split(',').map(Number);
  if (x > -24 || !c) continue;
  const id = c.tileId;
  if (isTop(id)) {
    const below = s[key(x, y + 1)]?.tileId;
    if (!isBase(below)) topWithoutBase++;
    if (isTop(below) || isTop(s[key(x, y - 1)]?.tileId)) verticalStackTop++;
    const left = s[key(x - 1, y)]?.tileId;
    const right = s[key(x + 1, y)]?.tileId;
    if (!isTop(left) && id !== 'tile_cliff_volcanic_left_top') unclosedLeftEnd++;
    if (!isTop(right) && id !== 'tile_cliff_volcanic_right_top') unclosedRightEnd++;
  }
  if (isBase(id)) {
    const above = s[key(x, y - 1)]?.tileId;
    if (!isTop(above)) baseWithoutTop++;
  }
}
for (const [k] of Object.entries(d)) {
  const [x] = k.split(',').map(Number);
  if (x <= -24 && g[k]?.tileId?.includes('magma')) decorOverMagma++;
}

const audit = {
  topWithoutBase,
  baseWithoutTop,
  verticalStackTop,
  unclosedLeftEnd,
  unclosedRightEnd,
  decorOverMagma,
  cleanedDecorOverMagma
};
console.log('VOLCANIC WALL COHERENCE AUDIT:', audit);
if (topWithoutBase || baseWithoutTop || verticalStackTop || unclosedLeftEnd || unclosedRightEnd || decorOverMagma) {
  throw new Error('VOLCANIC WALL AUDIT FAILED: ' + JSON.stringify(audit));
}

// =========================================================================
// VERIFIER 2: 7-STAGE BFS ZERO-BYPASS PROOF FOR ALL 6 SOKOBAN PUZZLES
// =========================================================================
const puzzleBridgeCells = {
  p1: [[-49, -1], [-50, -1]],
  p2: [[-63, 12], [-63, 13]],
  p3: [[-78, 1], [-79, 1], [-80, 1]],
  p4: [[-64, -10], [-64, -11], [-64, -12]],
  p5: [[-72, -19], [-73, -19], [-74, -19]],
  p6: [[-68, -22], [-68, -23], [-68, -24]]
};

function bfsReachable(solvedKeys) {
  const bridged = new Set();
  for (const pk of solvedKeys) {
    for (const [bx, by] of puzzleBridgeCells[pk]) bridged.add(key(bx, by));
  }
  const isWalk = (x, y) => {
    const k = key(x, y);
    if (bridged.has(k)) return true;
    const gc = g[k];
    if (!gc) return false;
    const gid = gc.tileId || '';
    if (gid.includes('water') || gid.includes('magma')) return false;
    const sc = s[k];
    if (sc && !/pier|bridge_on|push_boulder/i.test(sc.tileId || '')) return false;
    return true;
  };
  const vis = new Set([key(-36, -2)]);
  const q = [[-36, -2]];
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = x + dx, ny = y + dy;
      const nk = key(nx, ny);
      if (nx > -24 || nx < -114 || ny < -46 || ny > 36) continue;
      if (!vis.has(nk) && isWalk(nx, ny)) {
        vis.add(nk);
        q.push([nx, ny]);
      }
    }
  }
  const near = (tx, ty) => {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (vis.has(key(tx + dx, ty + dy))) return true;
    return false;
  };
  return {
    count: vis.size,
    central: near(-60, 0),
    southChest: near(-84, 21),
    westChest: near(-107, -8),
    eastChest: near(-57, -31),
    cave: near(-78, -22),
    ignis: near(-75, -30),
    northChest: near(-81, -39)
  };
}

const s0 = bfsReachable([]);
const s1 = bfsReachable(['p1']);
const s2 = bfsReachable(['p1', 'p2']);
const s3 = bfsReachable(['p1', 'p3']);
const s4 = bfsReachable(['p1', 'p4']);
const s5 = bfsReachable(['p1', 'p4', 'p5']);
const s6 = bfsReachable(['p1', 'p4', 'p5', 'p6']);

console.log('Stage 0 (0 solved - ONLY Camp):', s0);
console.log('Stage 1 (+P1 - Central Plain): ', s1);
console.log('Stage 2 (+P2 - South Chest):   ', s2);
console.log('Stage 3 (+P3 - West Chest):    ', s3);
console.log('Stage 4 (+P4 - East Chest):    ', s4);
console.log('Stage 5 (+P5 - Cave Volcanic): ', s5);
console.log('Stage 6 (+P6 - Ignis & Crown): ', s6);

if (s0.central || s0.southChest || s0.westChest || s0.eastChest || s0.cave || s0.ignis || s0.northChest) {
  throw new Error('BYPASS DETECTED AT STAGE 0!');
}
if (!s1.central || s1.southChest || s1.westChest || s1.eastChest || s1.cave || s1.ignis || s1.northChest) {
  throw new Error('BYPASS OR BLOCKAGE DETECTED AT STAGE 1!');
}
if (!s2.southChest) throw new Error('Puzzle 2 failed to unlock South Chest!');
if (!s3.westChest) throw new Error('Puzzle 3 failed to unlock West Chest!');
if (!s4.eastChest || s4.cave || s4.ignis) throw new Error('Stage 4 mismatch!');
if (!s5.cave || s5.ignis) throw new Error('Stage 5 mismatch!');
if (!s6.ignis || !s6.northChest) throw new Error('Puzzle 6 failed to unlock Ignis & North Crown Chest!');
console.log('ALL 7 BFS ZERO-BYPASS ASSERTIONS PASSED 100%!');

// =========================================================================
// STEP 5: BUMP VERSION, SAVE LOCALLY & SYNC TO FIRESTORE
// =========================================================================
map.worldVersion = Math.max(liveVer, map.worldVersion || 58) + 1;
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
    updatedBy: { stringValue: `Volcanic Walls Coherence & Magma Channels (v${map.worldVersion})` }
  }
});
const metaRes = execFileSync('curl', ['-s', '-X', 'PATCH', baseUrl, '-H', `Authorization: Bearer ${token}`, '-H', 'Content-Type: application/json', '--data-binary', '@-'], { input: metaBody, encoding: 'utf8' });
if (metaRes.includes('"error"')) throw new Error(`Meta failed: ${metaRes}`);
console.log(`SUCCESS! Synced Volcanic Wall Fix worldVersion=${map.worldVersion} (${chunks.length} chunks) to Firestore!`);
