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

// 1. Pull latest live Firestore map so ALL user edits are 100% preserved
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
const ch = map.layers.characters || {};
const key = (x, y) => `${x},${y}`;

function isCellFree(x, y) {
  const k = key(x, y);
  const gc = g[k]?.tileId || '';
  if (!gc || gc.includes('water') || gc.includes('dirt-edge') || gc.includes('sand')) return false;
  if (s[k] || d[k] || ch[k]) return false;
  // Don't block exact spawn tile (20, -3)
  if (x === 20 && y === -3) return false;
  return true;
}

function canPlace(x, y, w, h) {
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      if (!isCellFree(x + dx, y + dy)) return false;
    }
  }
  return true;
}

function placeNearest(targetX, targetY, tileId, w, h, maxRadius = 6) {
  for (let r = 0; r <= maxRadius; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const x = targetX + dx;
        const y = targetY + dy;
        if (canPlace(x, y, w, h)) {
          for (let oy = 0; oy < h; oy++) {
            for (let ox = 0; ox < w; ox++) {
              s[key(x + ox, y + oy)] = {
                tileId,
                isRoot: ox === 0 && oy === 0,
                rootX: x,
                rootY: y,
                rotation: 0,
                flipX: false
              };
            }
          }
          console.log(`Placed ${tileId} (${w}x${h}) at (${x}, ${y})`);
          return { x, y };
        }
      }
    }
  }
  console.warn(`Could not find free spot for ${tileId} near (${targetX}, ${targetY})`);
  return null;
}

// Decorate Ilha Lua Plaza, Empório do Cromos & Lunar Altar!
placeNearest(19, -5, 'struct_stone_fountain', 2, 2);
placeNearest(16, -4, 'prop_park_bench', 2, 1);
placeNearest(23, -3, 'prop_park_bench', 2, 1);
placeNearest(18, -7, 'prop_mailbox_wood', 1, 1);
placeNearest(38, -20, 'struct_floral_arch', 2, 2);
placeNearest(18, -9, 'prop_garden_planter', 1, 1);
placeNearest(23, -9, 'prop_garden_planter', 1, 1);
placeNearest(36, -24, 'prop_garden_planter', 1, 1);
placeNearest(41, -24, 'prop_garden_planter', 1, 1);

// Bump worldVersion, save locally & sync to Firestore
map.worldVersion = Math.max(liveVer, map.worldVersion || 70) + 1;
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
    updatedBy: { stringValue: `Ilha Lua Plaza & Village Decor (v${map.worldVersion})` }
  }
});
const metaRes = execFileSync('curl', ['-s', '-X', 'PATCH', baseUrl, '-H', `Authorization: Bearer ${token}`, '-H', 'Content-Type: application/json', '--data-binary', '@-'], { input: metaBody, encoding: 'utf8' });
if (metaRes.includes('"error"')) throw new Error(`Meta failed: ${metaRes}`);
console.log(`SUCCESS! Synced Ilha Lua Decor worldVersion=${map.worldVersion} (${chunks.length} chunks) to Firestore!`);
