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
const ch = map.layers.characters;
const key = (x, y) => `${x},${y}`;

function isWalkableLand(x, y) {
  const k = key(x, y);
  const gc = g[k]?.tileId || '';
  if (!gc || gc.includes('water') || gc.includes('magma')) return false;
  if (s[k] || ch[k]) return false;
  return true;
}

function placeNpcNearest(tx, ty, tileId, label, maxR = 4) {
  // Check if already placed nearby
  for (let dy = -5; dy <= 5; dy++) {
    for (let dx = -5; dx <= 5; dx++) {
      if (ch[key(tx + dx, ty + dy)]?.tileId === tileId) {
        console.log(`${label}: ${tileId} already present at (${tx + dx}, ${ty + dy})`);
        return;
      }
    }
  }
  for (let r = 0; r <= maxR; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const x = tx + dx, y = ty + dy;
        if (isWalkableLand(x, y)) {
          ch[key(x, y)] = { tileId, isRoot: true, rootX: x, rootY: y, rotation: 0, flipX: false, isCharacter: true };
          console.log(`${label}: Placed ${tileId} at (${x}, ${y})`);
          return;
        }
      }
    }
  }
  console.warn(`Could not place ${tileId} near (${tx}, ${ty})`);
}

// 1. Ensure Barnabé (npc_alligator_ferryman) is at ALL 4 island piers!
placeNpcNearest(27, -2, 'npc_alligator_ferryman', 'Ilha Lua Pier');
placeNpcNearest(30, 54, 'npc_alligator_ferryman', 'Ilha Glacial Pier');
placeNpcNearest(-36, -3, 'npc_alligator_ferryman', 'Ilha Vulcânica Pier');
placeNpcNearest(98, -2, 'npc_alligator_ferryman', 'Ilha Tempestuosa Pier');

// 2. Annotate existing signs with clear directional text
if (s['48,59']) s['48,59'].signText = 'Leste: Vila dos Exploradores • Sul: Pistas de Gelo Deslizante e Caverna Glacial';
if (s['13,89']) s['13,89'].signText = 'Norte: Caverna Glacial • Leste: Muro de Gelo Eterno e Santuário de Glacius';

// 3. Place helpful directional signs at key crossroads (only on free grass/basalt/storm ground)
function placeSignNearest(tx, ty, tileId, signText, maxR = 3) {
  for (let dy = -3; dy <= 3; dy++) {
    for (let dx = -3; dx <= 3; dx++) {
      const ex = s[key(tx + dx, ty + dy)];
      if (ex && /sign/i.test(ex.tileId || '')) {
        ex.signText = signText;
        console.log(`Updated existing sign at (${tx + dx}, ${ty + dy})`);
        return;
      }
    }
  }
  for (let r = 0; r <= maxR; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const x = tx + dx, y = ty + dy;
        if (isWalkableLand(x, y)) {
          s[key(x, y)] = { tileId, isRoot: true, rootX: x, rootY: y, rotation: 0, flipX: false, signText };
          console.log(`Placed ${tileId} at (${x}, ${y}): ${signText}`);
          return;
        }
      }
    }
  }
}

placeSignNearest(25, -2, 'sign', 'Leste: Cais do Barnabé (Viagens de Barco) • Norte: Altar da Lua • Oeste: Praça Central e Empório');
placeSignNearest(36, -18, 'sign', 'Norte: Altar dos 4 Cristais (Santuário Lunar) • Sul: Vila da Ilha Lua');
placeSignNearest(-45, 0, 'prop_volcanic_sign', 'Oeste: Planície de Magma (Empurre as pedras na lava!) • Leste: Acampamento e Cais do Barnabé');
placeSignNearest(-63, -2, 'prop_volcanic_sign', 'Norte: Terraço Leste, Caverna Vulcânica e Caldeira de Ignis • Sul: Fosso de Lava • Oeste: Rio Central');
placeSignNearest(106, 1, 'sign', 'Leste: Ilhotas Elétricas e Geradores • Nordeste: Farol Principal e Caverna da Tempestade');

// Bump worldVersion, save locally & sync to Firestore
map.worldVersion = Math.max(liveVer, map.worldVersion || 71) + 1;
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
    updatedBy: { stringValue: `Barnabé on all 4 piers + directional signposts (v${map.worldVersion})` }
  }
});
const metaRes = execFileSync('curl', ['-s', '-X', 'PATCH', baseUrl, '-H', `Authorization: Bearer ${token}`, '-H', 'Content-Type: application/json', '--data-binary', '@-'], { input: metaBody, encoding: 'utf8' });
if (metaRes.includes('"error"')) throw new Error(`Meta failed: ${metaRes}`);
console.log(`SUCCESS! Synced Barnabé & Signs worldVersion=${map.worldVersion} (${chunks.length} chunks) to Firestore!`);
