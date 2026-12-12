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

// 1. Pull latest live Firestore map so Ilha Lua, Glacial, Storm & Volcanic Camp are 100% preserved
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

// Remove any previous Sokoban boulders/totems/cooled stones so we rebuild all 6 cleanly
for (const [k, c] of Object.entries(s)) {
  const [x] = k.split(',').map(Number);
  if (x <= -24 && c && (c.tileId === 'struct_volcanic_push_boulder' || c.tileId === 'struct_volcanic_reset_totem')) {
    delete s[k];
  }
}
for (const [k, c] of Object.entries(g)) {
  const [x] = k.split(',').map(Number);
  if (x <= -24 && c && c.tileId === 'tile_ground_basalt_cooled') {
    g[k] = { tileId: 'magma-stylized', isRoot: true, rootX: Number(k.split(',')[0]), rootY: Number(k.split(',')[1]), rotation: 0, flipX: false };
  }
}

const setG = (x, y, tileId) => { g[key(x, y)] = { tileId, isRoot: true, rootX: x, rootY: y, rotation: 0, flipX: false }; };
const setS = (x, y, tileId, extra = {}) => { s[key(x, y)] = { tileId, isRoot: true, rootX: x, rootY: y, rotation: 0, flipX: false, ...extra }; };
const isLand = (x, y) => {
  const c = g[key(x, y)];
  return c && c.tileId && !c.tileId.includes('water');
};
const clearForPuzzle = (x, y) => {
  const k = key(x, y);
  if (s[k] && !/cave|chest|tent|ferry|forge|brazier/i.test(s[k].tileId || '')) delete s[k];
  if (d[k] && !/campfire|pier/i.test(d[k].tileId || '')) delete d[k];
};
const fillBasaltArea = (x0, y0, x1, y1) => {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      clearForPuzzle(x, y);
      if (!g[key(x, y)] || g[key(x, y)].tileId === 'magma-stylized' || g[key(x, y)].tileId.includes('bridge')) {
        setG(x, y, 'tile_ground_basalt');
      }
    }
  }
};
const placeBoulder = (x, y, grp) => {
  clearForPuzzle(x, y);
  setS(x, y, 'struct_volcanic_push_boulder', { puzzleGroup: grp });
};
const placeTotem = (x, y, grp, origins) => {
  clearForPuzzle(x, y);
  setS(x, y, 'struct_volcanic_reset_totem', { puzzleGroup: grp, boulderOrigins: origins });
};
const sealCliffWall = (x, y) => {
  if (!isLand(x, y)) return;
  if (s[key(x, y)] && /cave|chest|tent|ferry|forge/i.test(s[key(x, y)].tileId || '')) return;
  setS(x, y, 'tile_cliff_volcanic_top');
};

// =========================================================================
// STEP A: SEAL ALL BYPASS CORRIDORS CLEANLY WITH VOLCANIC CLIFFS & MAGMA!
// =========================================================================

// 1. Seal Camp Barrier along x = -50..-49 from north coast to south coast (ONLY crossing is Puzzle 1 at y=-1..0!)
for (let y = -36; y <= 24; y++) {
  if (y === -1 || y === 0) continue;
  for (const bx of [-50, -49]) {
    if (isLand(bx, y)) {
      if (y >= -9 && y <= 9) setG(bx, y, 'magma-stylized');
      else sealCliffWall(bx, y);
    }
  }
}

// 2. Seal South Moat Barrier along y = 12..16 from west coast to east coast (ONLY crossing is Puzzle 2 at x=-63..-62!)
for (let x = -105; x <= -42; x++) {
  if (x === -63 || x === -62) continue;
  for (let y = 12; y <= 14; y++) {
    if (isLand(x, y)) {
      clearForPuzzle(x, y);
      setG(x, y, 'magma-stylized');
    }
  }
}

// 3. Seal Central-West River along x = -80..-78 from y=-10 to y=11 (ONLY crossing is Puzzle 3 at y=1..2!)
for (let y = -10; y <= 11; y++) {
  if (y === 1 || y === 2) continue;
  for (let x = -80; x <= -78; x++) {
    if (isLand(x, y)) {
      clearForPuzzle(x, y);
      setG(x, y, 'magma-stylized');
    }
  }
}

// 4. Seal Mid-North Horizontal Wall along y = -10 from west coast to east coast (ONLY crossing is Puzzle 4 at x=-64..-63!)
for (let x = -110; x <= -42; x++) {
  if (x === -64 || x === -63) continue;
  if (isLand(x, -10)) {
    clearForPuzzle(x, -10);
    setS(x, -10, 'tile_cliff_volcanic_top');
  }
  if (isLand(x, -9) && x !== -64 && x !== -63 && x !== -50 && x !== -49 && x < -77) {
    // Keep clean 2-tile look on west flank
  }
}

// 5. Seal Mid-Terrace Vertical Magma Divider along x = -74..-72 from y=-23 to y=-11 (ONLY crossing is Puzzle 5 at y=-19..-18!)
//    This separates the East Mid Terrace (Puzzle 4 -> East Chest) from the West Mid Terrace (Volcanic Cave)!
for (let y = -23; y <= -11; y++) {
  if (y === -19 || y === -18) continue;
  for (let x = -74; x <= -72; x++) {
    if (isLand(x, y)) {
      clearForPuzzle(x, y);
      setG(x, y, 'magma-stylized');
    }
  }
}

// 6. Seal Northern Caldera Wall along y = -24 from x=-108 to x=-50 (ONLY crossing is Puzzle 6 at x=-68..-67; East Chest -57,-31 stays reachable via East Terrace x=-58..-52!)
for (let x = -108; x <= -60; x++) {
  if (x === -68 || x === -67) continue;
  if (s[key(x, -24)]?.tileId === 'struct_cave_volcanic') continue;
  if (isLand(x, -24)) {
    clearForPuzzle(x, -24);
    setS(x, -24, 'tile_cliff_volcanic_top');
  }
}
// Separate East Flank Chest (-57,-31) from the Ignis Caldera along x = -60 from y=-40 to y=-24!
for (let y = -42; y <= -24; y++) {
  if (isLand(-60, y)) {
    clearForPuzzle(-60, y);
    setS(-60, y, 'tile_cliff_volcanic_top');
  }
}
// Ensure East Chest (-57,-31) is cleanly reachable from East Mid Terrace (x=-58..-54, y=-24..-31)
fillBasaltArea(-58, -32, -54, -12);

// Ensure West Chest (-107,-8) is cleanly reachable from West Bank (-84,1)
fillBasaltArea(-106, -9, -81, 3);

// Ensure South Chest (-84,21) is cleanly reachable from South Moat landing (-63,17)
fillBasaltArea(-84, 17, -61, 21);

// Ensure Cave Volcanic (-78,-24) is cleanly reachable from West Mid Terrace (-75,-19)
fillBasaltArea(-80, -23, -75, -17);

// Ensure Ignis (-75,-30) & North Crown Chest (-81,-39) are cleanly reachable from Caldera summit (-68,-26)
fillBasaltArea(-82, -39, -67, -25);

// =========================================================================
// STEP B: BUILD ALL 6 PROGRESSIVE SOKOBAN-INTO-LAVA PUZZLES!
// =========================================================================
const puzzleBridgeCells = {};

// --- PUZZLE 1: PORTÃO DO ACAMPAMENTO (Camp -> Central Plain, 2 boulders!) ---
// Magma gate at x=-50..-49, y=-1..0
for (const bx of [-50, -49]) for (const by of [-1, 0]) { clearForPuzzle(bx, by); setG(bx, by, 'magma-stylized'); }
fillBasaltArea(-54, -2, -51, 1); // Clean landing corridor into Central Plain!
fillBasaltArea(-48, -3, -44, 2); // Clean push arena on Camp side
const p1Origins = [[-47, -1], [-46, 1]];
for (const [x, y] of p1Origins) placeBoulder(x, y, 'volc_p1_camp_gate');
placeTotem(-45, -3, 'volc_p1_camp_gate', p1Origins);
puzzleBridgeCells.p1 = [[-49, -1], [-50, -1]];

// --- PUZZLE 2: TRAVESSIA SUL (Central Plain -> South Chest, 2 boulders!) ---
// Magma gap at x=-63..-62, y=12..13 (with y=14..16 bridge stub intact)
for (const bx of [-63, -62]) {
  for (const by of [12, 13]) { clearForPuzzle(bx, by); setG(bx, by, 'magma-stylized'); }
  for (const by of [14, 15, 16]) { clearForPuzzle(bx, by); setG(bx, by, 'struct_bridge_volcanic_vert'); }
}
fillBasaltArea(-65, 6, -60, 11);
const p2Origins = [[-63, 8], [-61, 7]];
for (const [x, y] of p2Origins) placeBoulder(x, y, 'volc_p2_south_moat');
placeTotem(-65, 8, 'volc_p2_south_moat', p2Origins);
puzzleBridgeCells.p2 = [[-63, 12], [-63, 13]];

// --- PUZZLE 3: RIO CENTRAL (Central Plain -> West Outcrop & West Chest, 3 boulders!) ---
for (let bx = -80; bx <= -78; bx++) for (const by of [1, 2]) { clearForPuzzle(bx, by); setG(bx, by, 'magma-stylized'); }
for (let bx = -83; bx <= -81; bx++) for (const by of [1, 2]) { clearForPuzzle(bx, by); setG(bx, by, 'struct_bridge_volcanic_horiz'); }
fillBasaltArea(-77, -2, -70, 4);
setS(-75, 0, 'nature_rock_volcanic');
setS(-75, 2, 'nature_rock_volcanic');
const p3Origins = [[-76, 1], [-73, -1], [-73, 3]];
for (const [x, y] of p3Origins) placeBoulder(x, y, 'volc_p3_west_river');
placeTotem(-71, 4, 'volc_p3_west_river', p3Origins);
puzzleBridgeCells.p3 = [[-78, 1], [-79, 1], [-80, 1]];

// --- PUZZLE 4: SUBIDA LESTE (Central Plain -> East Mid Terrace & East Chest, 3 boulders!) ---
// 3-tile magma trench at x=-64..-63, y=-12..-10
for (const bx of [-64, -63]) for (let by = -12; by <= -10; by++) { clearForPuzzle(bx, by); setG(bx, by, 'magma-stylized'); }
fillBasaltArea(-67, -9, -60, -3);
setS(-65, -7, 'nature_rock_volcanic');
setS(-62, -7, 'nature_rock_volcanic');
const p4Origins = [[-64, -8], [-66, -5], [-61, -5]];
for (const [x, y] of p4Origins) placeBoulder(x, y, 'volc_p4_east_terrace');
placeTotem(-60, -4, 'volc_p4_east_terrace', p4Origins);
puzzleBridgeCells.p4 = [[-64, -10], [-64, -11], [-64, -12]];

// --- PUZZLE 5: TRINCHEIRA DA CAVERNA (East Mid Terrace -> Volcanic Cave, 3 boulders!) ---
// 3-tile magma gap at x=-74..-72, y=-19..-18
for (let bx = -74; bx <= -72; bx++) for (const by of [-19, -18]) { clearForPuzzle(bx, by); setG(bx, by, 'magma-stylized'); }
fillBasaltArea(-71, -21, -64, -13);
setS(-69, -20, 'nature_rock_volcanic');
setS(-69, -17, 'nature_rock_volcanic');
const p5Origins = [[-70, -19], [-67, -20], [-67, -16]];
for (const [x, y] of p5Origins) placeBoulder(x, y, 'volc_p5_cave_trench');
placeTotem(-65, -14, 'volc_p5_cave_trench', p5Origins);
puzzleBridgeCells.p5 = [[-72, -19], [-73, -19], [-74, -19]];

// --- PUZZLE 6: PONTE DA CALDEIRA (Mid Terrace -> Ignis Boss & North Crown Chest, 4 boulders!) ---
// 3-tile magma trench right in front of Caldera stairs at x=-68..-67, y=-24..-22
for (const bx of [-68, -67]) for (let by = -24; by <= -22; by++) { clearForPuzzle(bx, by); setG(bx, by, 'magma-stylized'); }
// Clear small Sokoban courtyard on East Mid Terrace right below (-68,-21..-15)
const p6Origins = [[-68, -20], [-66, -18], [-70, -16], [-66, -15]];
for (const [x, y] of p6Origins) placeBoulder(x, y, 'volc_p6_caldera_summit');
placeTotem(-64, -18, 'volc_p6_caldera_summit', p6Origins);
puzzleBridgeCells.p6 = [[-68, -22], [-68, -23], [-68, -24]];

// =========================================================================
// STEP C: 7-STAGE AUTOMATED BFS ZERO-BYPASS PROOF!
// =========================================================================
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
    cave: near(-78, -24),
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

// Strict Zero-Bypass Assertions!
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

// Bump worldVersion, save locally & sync to Firestore!
map.worldVersion = (map.worldVersion || 55) + 1;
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
    updatedBy: { stringValue: 'Volcanic 6 Zero-Bypass Sokoban Puzzles (v56)' }
  }
});
const metaRes = execFileSync('curl', ['-s', '-X', 'PATCH', baseUrl, '-H', `Authorization: Bearer ${token}`, '-H', 'Content-Type: application/json', '--data-binary', '@-'], { input: metaBody, encoding: 'utf8' });
if (metaRes.includes('"error"')) throw new Error(`Meta failed: ${metaRes}`);
console.log(`SUCCESS! Synced 6 Zero-Bypass Volcanic Puzzles worldVersion=${map.worldVersion} (${chunks.length} chunks) to Firestore!`);
