export const LUA_PIER_LESSON_ID = 'barnabe_03_bridge_h';
export const LUA_PIER_TILE_ID = 'struct_wooden_pier';
export const LUA_PIER_WORLD_VERSION = 105;
const LUA_PIER = { tx: 29, ty: -1, width: 2, height: 2 };

// The first three rows are a swim cycle. The last row opens the jaw.
const DOCK_SHEET = 'assets/ilha-lua/animacoes/whale_dock.svg?v=4';

export const DOCK_SHEETS = {
  east: DOCK_SHEET, west: DOCK_SHEET,
  north: 'assets/ilha-lua/animacoes/whale_dock_north.svg',
  south: 'assets/ilha-lua/animacoes/whale_dock_south.svg'
};

// Piers occupy two tiles. Pin the open lip to the last board, not the whale's map cell.
export function dockPose(map, x, y, flipX, id = 'struct_barnabe_ferry') {
  const ts = map.tileSize;
  const pier = (dx, dy) => map.layers.decor.get(map.getKey(x + dx, y + dy));
  const above = pier(1, -1);
  const rows = id === 'struct_barnabe_ferry' ? 3 : 4;
  const below = pier(1, rows);
  const north = id.endsWith('_north') || above?.tileId === 'struct_wooden_pier_north';
  const south = !north && (id.endsWith('_south') || below?.tileId === 'struct_wooden_pier_north');
  const vertical = north || south;
  const left = pier(-1, 1);
  const right = pier(5, 1);
  const luaBerth = x === LUA_PIER.tx + LUA_PIER.width && y === LUA_PIER.ty - 1;
  const west = !vertical && (left?.tileId === LUA_PIER_TILE_ID ||
    (right?.tileId !== LUA_PIER_TILE_ID && (flipX || luaBerth)));
  const facing = north ? 'north' : south ? 'south' : west ? 'west' : 'east';
  const board = vertical ? (north ? above : below) : (west ? left : right);
  const attached = Boolean(board?.tileId?.startsWith(LUA_PIER_TILE_ID));
  const width = (vertical ? 6 : 10) * ts;
  const height = (vertical ? 8 : 5.625) * ts;
  const dx = vertical ? 0 : west ? 1 : -1;
  const dy = vertical ? (north ? 1 : -1) : 0;
  const edgeX = vertical ? ((board?.rootX ?? x + 1) + 1) * ts : (x + (west ? 0 : 5)) * ts;
  const edgeY = vertical
    ? (y + (north ? -0.04 : rows + 0.12)) * ts
    : (y + 1.84) * ts;
  // The horizontal tongue begins at (43,230) in the 832 × 468 profile.
  const cx = vertical ? edgeX : edgeX + dx * width * 375 / 832;
  const cy = vertical ? edgeY + dy * height * 155 / 320 : edgeY - height * 35 / 468;
  return {
    x, y, width, height, west, facing, vertical, dx, dy, attached,
    cx: attached || luaBerth ? cx : (x + (vertical ? 1.5 : 2.5)) * ts,
    cy: attached || luaBerth ? cy : (y + (vertical ? 2 : 1.5)) * ts,
    entryX: edgeX - dx * ts * 0.55,
    entryY: edgeY - dy * ts * 0.55,
    lipX: edgeX, lipY: edgeY,
    mouthX: edgeX + dx * ts * 1.12,
    mouthY: edgeY + dy * ts * 0.88 - (vertical ? 0 : ts * 0.35),
    direction: north ? 'south' : south ? 'north' : west ? 'east' : 'west'
  };
}

export function nearestDock(map, player, requirePier = true) {
  const ts = map.tileSize;
  let best = 10 * ts;
  let dock = null;
  for (const cell of map.layers.solid.values()) {
    if (!cell.isRoot || !cell.tileId?.startsWith('struct_barnabe_ferry')) continue;
    const pose = dockPose(map, cell.rootX, cell.rootY, cell.flipX, cell.tileId);
    if (requirePier && !pose.attached) continue;
    const distance = Math.hypot(player.x + 32 - pose.entryX, player.y + 56 - pose.entryY);
    if (distance < best) {
      best = distance;
      dock = pose;
    }
  }
  return dock;
}

export function drawDockFrame(ctx, sheet, width, height, time, opening) {
  const frame = opening > 0 ? 11 + Math.ceil(4 * opening) : ((Math.floor(time * 6) % 12) + 12) % 12;
  const w = sheet.naturalWidth / 4;
  const h = sheet.naturalHeight / 4;
  ctx.drawImage(sheet, frame % 4 * w, Math.floor(frame / 4) * h, w, h,
    -width / 2, -height / 2, width, height);
}

export function atBoardingEdge(dock, player, tileSize) {
  const x = player.x + 32 - dock.entryX;
  const y = player.y + 56 - dock.entryY;
  const along = x * dock.dx + y * dock.dy;
  const across = Math.abs(x * dock.dy - y * dock.dx);
  return player.direction === dock.direction && player.isMoving &&
    Math.abs(along) <= tileSize * 0.65 && across <= tileSize * (dock.vertical ? 0.75 : 1.08);
}

export function hasLuaPier(map, overworldJSON = null) {
  for (let dy = 0; dy < LUA_PIER.height; dy++) {
    for (let dx = 0; dx < LUA_PIER.width; dx++) {
      const tx = LUA_PIER.tx + dx;
      const ty = LUA_PIER.ty + dy;
      const cell = overworldJSON ? overworldJSON.layers.decor[map.getKey(tx, ty)] : map.getTile('decor', tx, ty);
      if (cell?.tileId !== LUA_PIER_TILE_ID || cell.rootX !== LUA_PIER.tx || cell.rootY !== LUA_PIER.ty || cell.rotation) return false;
    }
  }
  return true;
}

export function buildLuaPier(map, overworldJSON = null) {
  if (hasLuaPier(map, overworldJSON)) return false;
  const { tx, ty, width, height } = LUA_PIER;
  if (overworldJSON) {
    // Uma lição concluída em um interior altera o arquipélago salvo, não o cômodo ativo.
    for (let dy = 0; dy < height; dy++) {
      for (let dx = 0; dx < width; dx++) {
        const isRoot = dx === 0 && dy === 0;
        overworldJSON.layers.decor[map.getKey(tx + dx, ty + dy)] = {
          tileId: LUA_PIER_TILE_ID, isRoot, rootX: tx, rootY: ty, rotation: 0, flipX: false,
          ...(isRoot ? { collider: { enabled: false } } : {})
        };
      }
    }
  } else {
    map.placeMultiTile('decor', tx, ty, { id: LUA_PIER_TILE_ID, gridW: width, gridH: height }, 0, false, { enabled: false });
  }
  return true;
}

// The ferry marker only represents Baleio itself at its berth. All other overlays
// and terrain, including shore edges, decorative tiles and piers, block swimming.
export function isFerryWater(map, x, y, docks = [], clearance = 0) {
  const ts = map.tileSize;
  for (let ty = Math.floor((y - clearance) / ts); ty <= Math.floor((y + clearance) / ts); ty++) {
    for (let tx = Math.floor((x - clearance) / ts); tx <= Math.floor((x + clearance) / ts); tx++) {
      const nearX = Math.max(tx * ts, Math.min((tx + 1) * ts, x));
      const nearY = Math.max(ty * ts, Math.min((ty + 1) * ts, y));
      if (Math.hypot(x - nearX, y - nearY) > clearance) continue;
      const key = map.getKey(tx, ty);
      if (map.temporaryIceTiles?.has(key)) return false;
      const water = map.layers.ground.get(key)?.tileId;
      if (water !== 'water-wind-waker' && water !== 'water-animated') return false;
      for (const [layer, cells] of Object.entries(map.layers)) {
        if (layer === 'ground') continue;
        const cell = cells.get(key);
        if (!cell?.tileId) continue;
        if (layer === 'solid' && cell.tileId.startsWith('struct_barnabe_ferry') &&
            docks.some(dock => dock.x === cell.rootX && dock.y === cell.rootY)) continue;
        return false;
      }
    }
  }
  return true;
}

export function findFerryRoute(map, departure, arrival) {
  if (!departure || !arrival) return null;
  const ts = map.tileSize;
  const docks = [departure, arrival];
  const clearance = 3.5 * ts;
  const start = { x: departure.cx, y: departure.cy };
  const end = { x: arrival.cx, y: arrival.cy };
  const isClear = (x, y) => isFerryWater(map, x, y, docks, clearance);
  const segmentClear = (a, b) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (ts / 4)));
    for (let i = 0; i <= steps; i++) {
      if (!isClear(a.x + (b.x - a.x) * i / steps, a.y + (b.y - a.y) * i / steps)) return false;
    }
    return true;
  };
  if (!isClear(start.x, start.y) || !isClear(end.x, end.y)) return null;
  if (segmentClear(start, end)) return [start, end];

  const center = (tx, ty) => ({ x: (tx + 0.5) * ts, y: (ty + 0.5) * ts });
  const findGridAnchor = point => {
    const tx = Math.floor(point.x / ts), ty = Math.floor(point.y / ts);
    const candidates = [];
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const candidate = center(tx + dx, ty + dy);
        candidates.push({ tx: tx + dx, ty: ty + dy, point: candidate,
          distance: Math.hypot(candidate.x - point.x, candidate.y - point.y) });
      }
    }
    candidates.sort((a, b) => a.distance - b.distance);
    return candidates.find(candidate => segmentClear(point, candidate.point));
  };
  const firstAnchor = findGridAnchor(start);
  const lastAnchor = findGridAnchor(end);
  if (!firstAnchor || !lastAnchor) return null;
  const first = { tx: firstAnchor.tx, ty: firstAnchor.ty, previous: null };
  const queue = [first];
  const visited = new Set([map.getKey(first.tx, first.ty)]);
  const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let next = 0; next < queue.length; next++) {
    const node = queue[next];
    if (node.tx === lastAnchor.tx && node.ty === lastAnchor.ty) {
      const path = [end];
      for (let current = node; current; current = current.previous) path.push(center(current.tx, current.ty));
      path.push(start);
      path.reverse();
      const route = [start];
      for (let i = 0; i < path.length - 1;) {
        let j = path.length - 1;
        while (j > i && !segmentClear(path[i], path[j])) j--;
        if (j === i) return null;
        route.push(path[j]);
        i = j;
      }
      return route;
    }
    for (const [dx, dy] of directions) {
      const tx = node.tx + dx, ty = node.ty + dy;
      const key = map.getKey(tx, ty);
      if (visited.has(key)) continue;
      visited.add(key);
      const point = center(tx, ty);
      if (!isClear(point.x, point.y)) continue;
      queue.push({ tx, ty, previous: node });
    }
  }
  return null;
}

export function sampleFerryRoute(route, progress) {
  const distances = route.slice(1).map((point, i) => Math.hypot(point.x - route[i].x, point.y - route[i].y));
  let remaining = Math.max(0, Math.min(1, progress)) * distances.reduce((sum, distance) => sum + distance, 0);
  for (let i = 0; i < distances.length; i++) {
    if (remaining <= distances[i] || i === distances.length - 1) {
      const t = distances[i] ? remaining / distances[i] : 1;
      return { x: route[i].x + (route[i + 1].x - route[i].x) * t,
        y: route[i].y + (route[i + 1].y - route[i].y) * t };
    }
    remaining -= distances[i];
  }
  return route[0];
}
