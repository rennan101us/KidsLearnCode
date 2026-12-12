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

// 1. Pull latest live Firestore map so ALL user/admin edits (v64+) are 100% preserved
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

const setS = (x, y, tileId, extra = {}) => {
  s[key(x, y)] = { tileId, isRoot: true, rootX: x, rootY: y, rotation: 0, flipX: false, ...extra };
};

// Ensure the push courtyard x=-97..-92, y=-8..-3 is clean basalt with no stray blockers
for (let y = -8; y <= -3; y++) {
  for (let x = -97; x <= -92; x++) {
    const k = key(x, y);
    if (s[k] && !/chest|cave|tent|cliff/i.test(s[k].tileId || '')) delete s[k];
    if (d[k]) delete d[k];
  }
}

// Ensure the 3 target lava tiles (-98,-6), (-99,-6), (-100,-6) are magma-stylized
for (const bx of [-98, -99, -100]) {
  g[key(bx, -6)] = { tileId: 'magma-stylized', isRoot: true, rootX: bx, rootY: -6, rotation: 0, flipX: false };
}

// =========================================================================
// PUZZLE 7: TRAVESSIA OESTE (West Courtyard -> Western Treasure Peninsula, 3 boulders!)
// =========================================================================
const p7Group = 'volc_p7_west_rim';
const p7Origins = [[-96, -6], [-94, -7], [-94, -4]];

// 2 volcanic rocks framing the launch chute at (-96, -6)
setS(-96, -7, 'nature_rock_volcanic');
setS(-96, -5, 'nature_rock_volcanic');

// 3 Sokoban push boulders
for (const [bx, by] of p7Origins) {
  setS(bx, by, 'struct_volcanic_push_boulder', { puzzleGroup: p7Group });
}

// 1 Reset Totem right beside the volcanic path
setS(-92, -8, 'struct_volcanic_reset_totem', { puzzleGroup: p7Group, boulderOrigins: p7Origins });

// Give the southern rare chest (-100, 10) a proper chestId & fire_stone reward if unset
const southWestChest = s[key(-100, 10)];
if (southWestChest && southWestChest.tileId?.includes('chest') && !southWestChest.chestId) {
  southWestChest.chestId = 'chest_volcanic_west_cliff_south';
  southWestChest.rewardGold = 220;
  southWestChest.rewardItem = { id: 'fire_stone', name: 'Pedra de Fogo', count: 2 };
}

// =========================================================================
// AUTOMATED BFS VERIFICATION (BEFORE & AFTER PUZZLE 7)
// =========================================================================
function bfsFrom(startX, startY, bridgedCoords) {
  const bridged = new Set(bridgedCoords.map(([x, y]) => key(x, y)));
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
  const vis = new Set([key(startX, startY)]);
  const q = [[startX, startY]];
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < -112 || nx > -84 || ny < -10 || ny > 12) continue;
      const nk = key(nx, ny);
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
    northWestChest: near(-107, -8),
    southWestChest: near(-100, 10)
  };
}

const before = bfsFrom(-92, -6, []);
const after = bfsFrom(-92, -6, [[-98, -6], [-99, -6], [-100, -6]]);
console.log('Before Puzzle 7:', before);
console.log('After Puzzle 7: ', after);

if (before.northWestChest || before.southWestChest) {
  throw new Error('BYPASS DETECTED: Western chests reachable without solving Puzzle 7!');
}
if (!after.northWestChest || !after.southWestChest) {
  throw new Error('BLOCKAGE DETECTED: Puzzle 7 bridge did not unlock both western chests!');
}
console.log('PUZZLE 7 BFS VERIFICATION PASSED 100%!');

// Bump worldVersion, save locally & sync to Firestore
map.worldVersion = Math.max(liveVer, map.worldVersion || 64) + 1;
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
    updatedBy: { stringValue: `Volcanic Puzzle 7 West Rim (v${map.worldVersion})` }
  }
});
const metaRes = execFileSync('curl', ['-s', '-X', 'PATCH', baseUrl, '-H', `Authorization: Bearer ${token}`, '-H', 'Content-Type: application/json', '--data-binary', '@-'], { input: metaBody, encoding: 'utf8' });
if (metaRes.includes('"error"')) throw new Error(`Meta failed: ${metaRes}`);
console.log(`SUCCESS! Synced Volcanic Puzzle 7 worldVersion=${map.worldVersion} (${chunks.length} chunks) to Firestore!`);
