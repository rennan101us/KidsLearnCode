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
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now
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

// 1. Pull latest live Firestore map so we NEVER overwrite Admin edits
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
  console.log(`Pulled newer live Firestore map v${map.worldVersion}!`);
} else {
  console.log(`Using local map v${map.worldVersion} (live Firestore is v${liveVer}).`);
}

const ground = map.layers.ground || {};
const solid = map.layers.solid || {};
const decor = map.layers.decor || {};
const key = (x, y) => `${x},${y}`;
const isWater = (c) => !c || c.tileId === 'water-wind-waker' || c.tileId === 'water-animated';

// 2. Collect Storm land cells (x >= 88)
const land = new Set();
for (const [k, c] of Object.entries(ground)) {
  const [x] = k.split(',').map(Number);
  if (x >= 88 && !isWater(c)) land.add(k);
}

// 3. Eliminate any multi-diagonal pinch cells or 1-tile thin anomalies so every border case is geometrically clean
for (let iter = 0; iter < 8; iter++) {
  let changed = false;
  for (const k of Array.from(land)) {
    const [x, y] = k.split(',').map(Number);
    const n = land.has(key(x, y - 1));
    const s = land.has(key(x, y + 1));
    const w = land.has(key(x - 1, y));
    const e = land.has(key(x + 1, y));
    const nw = land.has(key(x - 1, y - 1));
    const ne = land.has(key(x + 1, y - 1));
    const sw = land.has(key(x - 1, y + 1));
    const se = land.has(key(x + 1, y + 1));

    // If an interior tile has 2+ missing diagonals, fill the first missing diagonal (unless occupied by a bridge/ferry)
    if (n && s && w && e) {
      const missingDiags = [];
      if (!nw) missingDiags.push([x - 1, y - 1]);
      if (!ne) missingDiags.push([x + 1, y - 1]);
      if (!sw) missingDiags.push([x - 1, y + 1]);
      if (!se) missingDiags.push([x + 1, y + 1]);
      if (missingDiags.length >= 2) {
        for (const [dx, dy] of missingDiags) {
          const dk = key(dx, dy);
          const sc = solid[dk];
          const dc = decor[dk];
          const isBridgeOrFerry = (sc && (sc.tileId?.includes('bridge') || sc.tileId?.includes('ferry'))) || (dc && dc.tileId?.includes('bridge'));
          if (!isBridgeOrFerry) {
            land.add(dk);
            changed = true;
            break;
          }
        }
      }
    }
  }
  // Also fill any 1-tile ocean notch surrounded by 3+ land neighbors
  const check = new Set();
  for (const k of land) {
    const [x, y] = k.split(',').map(Number);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) check.add(key(x + dx, y + dy));
  }
  for (const k of check) {
    if (land.has(k)) continue;
    const [x, y] = k.split(',').map(Number);
    const deg = (land.has(key(x, y - 1)) ? 1 : 0) + (land.has(key(x, y + 1)) ? 1 : 0) + (land.has(key(x - 1, y)) ? 1 : 0) + (land.has(key(x + 1, y)) ? 1 : 0);
    if (deg >= 3) {
      const sc = solid[k];
      const dc = decor[k];
      const isBridgeOrFerry = (sc && (sc.tileId?.includes('bridge') || sc.tileId?.includes('ferry'))) || (dc && dc.tileId?.includes('bridge'));
      if (!isBridgeOrFerry) {
        land.add(k);
        changed = true;
      }
    }
  }
  if (!changed) break;
}

// 4. Clear old Storm coastal cliffs (x >= 88) so they are regenerated cleanly
for (const [k, c] of Object.entries(solid)) {
  const [x] = k.split(',').map(Number);
  if (x >= 88 && c.tileId && c.tileId.startsWith('tile_cliff_storm_coast_')) {
    delete solid[k];
  }
}

const isCustomPath = (c) => c && c.tileId && (
  c.tileId === 'tile_ground_storm_path' ||
  c.tileId.includes('stairs') ||
  c.tileId.includes('cobble') ||
  c.tileId.includes('mosaic')
);

const setG = (x, y, tileId, rotation = 0) => {
  const k = key(x, y);
  if (isCustomPath(ground[k])) return;
  ground[k] = { tileId, isRoot: true, rootX: x, rootY: y, rotation, flipX: false };
};

// 5. Re-tile every Storm land cell with 100% seamless unified + transition tiles!
const stats = { innerSW: 0, innerSE: 0, edgeWJoin: 0, edgeEJoin: 0, innerN: 0, outerCorner: 0, edge: 0, coast: 0 };

for (const k of land) {
  const [x, y] = k.split(',').map(Number);
  const n = land.has(key(x, y - 1));
  const s = land.has(key(x, y + 1));
  const w = land.has(key(x - 1, y));
  const e = land.has(key(x + 1, y));
  const nw = land.has(key(x - 1, y - 1));
  const ne = land.has(key(x + 1, y - 1));
  const sw = land.has(key(x - 1, y + 1));
  const se = land.has(key(x + 1, y + 1));

  if (n && s && w && e) {
    if (!nw) {
      setG(x, y, 'tile_ground_storm_stone_inner_corner', 0);
      stats.innerN++;
    } else if (!ne) {
      setG(x, y, 'tile_ground_storm_stone_inner_corner', 90);
      stats.innerN++;
    } else if (!sw) {
      // SW concave bay above south cliff -> ZERO 18x18 hole!
      setG(x, y, 'tile_ground_storm_inner_sw_cliff', 0);
      stats.innerSW++;
    } else if (!se) {
      // SE concave bay above south cliff -> ZERO 18x18 hole!
      setG(x, y, 'tile_ground_storm_inner_se_cliff', 0);
      stats.innerSE++;
    } else {
      const h = Math.abs((x * 73856093) ^ (y * 19349663)) % 11;
      setG(x, y, h < 3 ? 'tile_ground_storm_moss' : 'tile_ground_storm_stone', 0);
    }
  } else if (!n && !w && s && e) {
    setG(x, y, 'tile_ground_storm_stone_outer_corner', 0);
    stats.outerCorner++;
  } else if (!n && !e && s && w) {
    setG(x, y, 'tile_ground_storm_stone_outer_corner', 90);
    stats.outerCorner++;
  } else if (!s && n && !w && e) {
    // SW corner above coast_sw: if NW is land (so left neighbor has a south cliff!), join it seamlessly!
    if (nw) {
      setG(x, y, 'tile_ground_storm_edge_w_cliff_join', 0);
      stats.edgeWJoin++;
    } else {
      setG(x, y, 'tile_ground_storm_stone_edge', 270);
      stats.edge++;
    }
  } else if (!s && n && !e && w) {
    // SE corner above coast_se: if NE is land (so right neighbor has a south cliff!), join it seamlessly!
    if (ne) {
      setG(x, y, 'tile_ground_storm_edge_e_cliff_join', 0);
      stats.edgeEJoin++;
    } else {
      setG(x, y, 'tile_ground_storm_stone_edge', 90);
      stats.edge++;
    }
  } else if (!s && n) {
    // South shore above coast_s: solid slate down to y=64
    setG(x, y, 'tile_ground_storm_stone', 0);
  } else if (!n && s) {
    setG(x, y, 'tile_ground_storm_stone_edge', 0);
    stats.edge++;
  } else if (!e && w) {
    // East edge: if NE is land (so East neighbor (x+1,y) holds a south cliff directly below (x+1,y-1)!), use cliff-join tile!
    if (ne) {
      setG(x, y, 'tile_ground_storm_edge_e_cliff_join', 0);
      stats.edgeEJoin++;
    } else {
      setG(x, y, 'tile_ground_storm_stone_edge', 90);
      stats.edge++;
    }
  } else if (!w && e) {
    // West edge: if NW is land (so West neighbor (x-1,y) holds a south cliff directly below (x-1,y-1)!), use cliff-join tile!
    if (nw) {
      setG(x, y, 'tile_ground_storm_edge_w_cliff_join', 0);
      stats.edgeWJoin++;
    } else {
      setG(x, y, 'tile_ground_storm_stone_edge', 270);
      stats.edge++;
    }
  } else {
    setG(x, y, 'tile_ground_storm_stone', 0);
  }

  // Place flush south coastal cliff in water row directly below southern shore tiles!
  if (!s && n) {
    const ck = key(x, y + 1);
    if (!solid[ck] && !decor[ck] && !land.has(ck)) {
      const cliffId = (!w && e) ? 'tile_cliff_storm_coast_sw' : (!e && w) ? 'tile_cliff_storm_coast_se' : 'tile_cliff_storm_coast_s';
      solid[ck] = { tileId: cliffId, isRoot: true, rootX: x, rootY: y + 1, rotation: 0, flipX: false };
      stats.coast++;
    }
  }
}

// 6. AUTOMATED GEOMETRIC SEAM VERIFIER
let multiDiag = 0, innerWithSouthGaps = 0, coastEdgeSeams = 0;
for (const k of land) {
  const [x, y] = k.split(',').map(Number);
  const c = ground[k];
  const n = land.has(key(x, y - 1));
  const s = land.has(key(x, y + 1));
  const w = land.has(key(x - 1, y));
  const e = land.has(key(x + 1, y));
  const nw = land.has(key(x - 1, y - 1));
  const ne = land.has(key(x + 1, y - 1));
  const sw = land.has(key(x - 1, y + 1));
  const se = land.has(key(x + 1, y + 1));

  if (n && s && w && e) {
    const miss = (!nw ? 1 : 0) + (!ne ? 1 : 0) + (!sw ? 1 : 0) + (!se ? 1 : 0);
    if (miss > 1) multiDiag++;
  }
  if (c.tileId === 'tile_ground_storm_stone_inner_corner' && (c.rotation === 180 || c.rotation === 270)) {
    innerWithSouthGaps++;
  }
  if (!w && e && nw && !isCustomPath(c) && c.tileId !== 'tile_ground_storm_edge_w_cliff_join') {
    coastEdgeSeams++;
  }
  if (!e && w && ne && !isCustomPath(c) && c.tileId !== 'tile_ground_storm_edge_e_cliff_join') {
    coastEdgeSeams++;
  }
}

console.log('Retile stats:', stats);
console.log('Geometric Seam Audit:', {
  multiDiag,
  innerWithSouthGaps,
  coastEdgeSeams,
  totalMismatches: multiDiag + innerWithSouthGaps + coastEdgeSeams
});

if (multiDiag + innerWithSouthGaps + coastEdgeSeams > 0) {
  throw new Error('Geometric seam verification failed! Found remaining mismatches.');
}

// Save updated map & bump worldVersion
map.worldVersion = (map.worldVersion || 36) + 1;
fs.writeFileSync(MAP_PATH, JSON.stringify(map));
if (fs.existsSync(path.dirname(SERVER_MAP_PATH))) {
  fs.writeFileSync(SERVER_MAP_PATH, JSON.stringify(map));
}
console.log(`SUCCESS! Zero geometric border mismatches. Saved worldVersion=${map.worldVersion}.`);

// 7. Sync straight to Firestore world_maps/global
const raw = fs.readFileSync(MAP_PATH, 'utf8');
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
    updatedBy: { stringValue: 'Storm Coastline Zero-Gap Fix (v37)' }
  }
});
const metaRes = execFileSync('curl', ['-s', '-X', 'PATCH', baseUrl, '-H', `Authorization: Bearer ${token}`, '-H', 'Content-Type: application/json', '--data-binary', '@-'], { input: metaBody, encoding: 'utf8' });
if (metaRes.includes('"error"')) throw new Error(`Meta update failed: ${metaRes}`);
console.log(`Synced worldVersion=${map.worldVersion} (${chunks.length} chunks) to Firestore world_maps/global!`);
