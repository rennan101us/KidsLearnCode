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

// 1. Pull latest live Firestore map so ALL user edits across all 4 islands are preserved 100%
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

const g = map.layers.ground;
const s = map.layers.solid;
const d = map.layers.decor;
const key = (x, y) => `${x},${y}`;

const setGround = (x, y, tileId) => {
  g[key(x, y)] = { tileId, isRoot: true, rootX: x, rootY: y, rotation: 0, flipX: false };
};
const clearSolidDecor = (x, y) => {
  const k = key(x, y);
  // Don't delete cliffs, caves, chests, tents, or NPCs
  if (s[k] && !/cliff|cave|chest|tent|ferry|forge|brazier/i.test(s[k].tileId || '')) delete s[k];
  if (d[k] && !/campfire|pier/i.test(d[k].tileId || '')) delete d[k];
};
const placeBoulder = (x, y, grp) => {
  clearSolidDecor(x, y);
  s[key(x, y)] = {
    tileId: 'struct_volcanic_push_boulder',
    isRoot: true, rootX: x, rootY: y, rotation: 0, flipX: false,
    puzzleGroup: grp
  };
};
const placeTotem = (x, y, grp, origins) => {
  clearSolidDecor(x, y);
  s[key(x, y)] = {
    tileId: 'struct_volcanic_reset_totem',
    isRoot: true, rootX: x, rootY: y, rotation: 0, flipX: false,
    puzzleGroup: grp,
    boulderOrigins: origins
  };
};

// =========================================================================
// PUZZLE 1: TRAVESSIA SUL (Tutorial — 2 pedras na lava em x=-63..-62, y=12..13)
// =========================================================================
// Clear top 2 rows of south bridge into open magma-stylized (keep y=14..16 stub!)
for (const bx of [-63, -62]) {
  for (const by of [12, 13]) {
    clearSolidDecor(bx, by);
    setGround(bx, by, 'magma-stylized');
  }
}
// Ensure clean walkable basalt approach at x=-66..-59, y=6..11 (keep stairs at y=10!)
for (let y = 6; y <= 11; y++) {
  for (let x = -65; x <= -60; x++) {
    clearSolidDecor(x, y);
    if (!g[key(x, y)] || g[key(x, y)].tileId === 'magma-stylized') {
      setGround(x, y, 'tile_ground_basalt');
    }
  }
}
const p1Origins = [[-63, 8], [-61, 7]];
for (const [bx, by] of p1Origins) placeBoulder(bx, by, 'volc_sokoban_south');
placeTotem(-65, 8, 'volc_sokoban_south', p1Origins);
console.log('Puzzle 1 (Travessia Sul) placed: 2 boulders + Reset Totem at (-65, 8).');

// =========================================================================
// PUZZLE 2: TRAVESSIA CENTRAL / OESTE (Sokoban Clássico — 3 pedras em x=-80..-78, y=1..2)
// =========================================================================
// Replace eastern 3 columns of central bridge with open magma-stylized (keep -83..-81 stub!)
for (let bx = -80; bx <= -78; bx++) {
  for (const by of [1, 2]) {
    clearSolidDecor(bx, by);
    setGround(bx, by, 'magma-stylized');
  }
}
// Clear Sokoban courtyard on eastern basalt bank (x=-77..-70, y=-2..4)
for (let y = -2; y <= 4; y++) {
  for (let x = -77; x <= -70; x++) {
    clearSolidDecor(x, y);
    if (!g[key(x, y)] || g[key(x, y)].tileId === 'magma-stylized') {
      setGround(x, y, 'tile_ground_basalt');
    }
  }
}
// Add 2 volcanic rock pillars creating classic Sokoban lanes
s[key(-75, 0)] = { tileId: 'nature_rock_volcanic', isRoot: true, rootX: -75, rootY: 0, rotation: 0, flipX: false };
s[key(-75, 2)] = { tileId: 'nature_rock_volcanic', isRoot: true, rootX: -75, rootY: 2, rotation: 0, flipX: false };

const p2Origins = [[-76, 1], [-73, -1], [-73, 3]];
for (const [bx, by] of p2Origins) placeBoulder(bx, by, 'volc_sokoban_central');
placeTotem(-71, 4, 'volc_sokoban_central', p2Origins);
console.log('Puzzle 2 (Travessia Central) placed: 3 boulders + Sokoban pillars + Reset Totem at (-71, 4).');

// =========================================================================
// PUZZLE 3: ACESSO À CALDEIRA NORTE & CAVERNA VULCÂNICA (Desafio Mestre — 4 pedras!)
// =========================================================================
// Find exact stair X coordinates along the northern Caldera cliff wall at y=-24
const calderaStairXs = [];
for (let x = -80; x <= -58; x++) {
  const sc = s[key(x, -24)];
  const gc = g[key(x, -24)];
  if (!sc && gc && !String(gc.tileId || '').includes('magma') && !String(gc.tileId || '').includes('water')) {
    calderaStairXs.push(x);
  }
}
const gateX = calderaStairXs.length > 0 ? calderaStairXs[0] : -68;
console.log('Detected Caldera north stair opening at X:', calderaStairXs, '-> anchoring Puzzle 3 at X =', gateX);

// Carve a 3-tile-deep magma trench right in front of the Caldera stairs (y=-22..-20, x=gateX-2 .. gateX+3)
for (let y = -22; y <= -20; y++) {
  for (let x = gateX - 2; x <= gateX + 3; x++) {
    clearSolidDecor(x, y);
    setGround(x, y, 'magma-stylized');
  }
}
// Seal left/right flanks of the trench with volcanic rocks so player must bridge across the magma
s[key(gateX - 3, -21)] = { tileId: 'nature_rock_volcanic', isRoot: true, rootX: gateX - 3, rootY: -21, rotation: 0, flipX: false };
s[key(gateX - 3, -22)] = { tileId: 'nature_rock_volcanic', isRoot: true, rootX: gateX - 3, rootY: -22, rotation: 0, flipX: false };
s[key(gateX + 4, -21)] = { tileId: 'nature_rock_volcanic', isRoot: true, rootX: gateX + 4, rootY: -21, rotation: 0, flipX: false };
s[key(gateX + 4, -22)] = { tileId: 'nature_rock_volcanic', isRoot: true, rootX: gateX + 4, rootY: -22, rotation: 0, flipX: false };

// Clear Sokoban courtyard south of the trench (y=-19..-13, x=gateX-4 .. gateX+4)
for (let y = -19; y <= -13; y++) {
  for (let x = gateX - 4; x <= gateX + 4; x++) {
    clearSolidDecor(x, y);
    if (!g[key(x, y)] || g[key(x, y)].tileId === 'magma-stylized') {
      setGround(x, y, 'tile_ground_basalt');
    }
  }
}
// Strategic Sokoban obstacle rocks in courtyard
s[key(gateX - 1, -17)] = { tileId: 'nature_rock_volcanic', isRoot: true, rootX: gateX - 1, rootY: -17, rotation: 0, flipX: false };
s[key(gateX + 2, -17)] = { tileId: 'nature_rock_volcanic', isRoot: true, rootX: gateX + 2, rootY: -17, rotation: 0, flipX: false };

const p3Origins = [
  [gateX, -18],
  [gateX - 2, -16],
  [gateX + 1, -15],
  [gateX + 3, -16]
];
for (const [bx, by] of p3Origins) placeBoulder(bx, by, 'volc_sokoban_caldera');
placeTotem(gateX + 4, -15, 'volc_sokoban_caldera', p3Origins);
console.log(`Puzzle 3 (Caldeira Norte) placed: 4 boulders + Reset Totem at (${gateX + 4}, -15).`);

// Bump worldVersion, save locally & sync to Firestore!
map.worldVersion = (map.worldVersion || 52) + 1;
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
    updatedBy: { stringValue: 'Volcanic Sokoban Lava Puzzles (v53)' }
  }
});
const metaRes = execFileSync('curl', ['-s', '-X', 'PATCH', baseUrl, '-H', `Authorization: Bearer ${token}`, '-H', 'Content-Type: application/json', '--data-binary', '@-'], { input: metaBody, encoding: 'utf8' });
if (metaRes.includes('"error"')) throw new Error(`Meta failed: ${metaRes}`);
console.log(`SUCCESS! Synced Volcanic Sokoban Puzzles worldVersion=${map.worldVersion} (${chunks.length} chunks) to Firestore!`);
