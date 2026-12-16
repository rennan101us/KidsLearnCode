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
  const west = !vertical && (left?.tileId === 'struct_wooden_pier' ||
    (right?.tileId !== 'struct_wooden_pier' && flipX));
  const facing = north ? 'north' : south ? 'south' : west ? 'west' : 'east';
  const board = vertical ? (north ? above : below) : (west ? left : right);
  const attached = board?.tileId?.startsWith('struct_wooden_pier');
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
    x, y, width, height, west, facing, vertical, dx, dy,
    cx: attached ? cx : (x + (vertical ? 1.5 : 2.5)) * ts,
    cy: attached ? cy : (y + (vertical ? 2 : 1.5)) * ts,
    entryX: edgeX - dx * ts * 0.55,
    entryY: edgeY - dy * ts * 0.55,
    lipX: edgeX, lipY: edgeY,
    mouthX: edgeX + dx * ts * 1.12,
    mouthY: edgeY + dy * ts * 0.88 - (vertical ? 0 : ts * 0.35),
    direction: north ? 'south' : south ? 'north' : west ? 'east' : 'west'
  };
}

export function nearestDock(map, player) {
  const ts = map.tileSize;
  let best = 10 * ts;
  let dock = null;
  for (const cell of map.layers.solid.values()) {
    if (!cell.isRoot || !cell.tileId?.startsWith('struct_barnabe_ferry')) continue;
    const pose = dockPose(map, cell.rootX, cell.rootY, cell.flipX, cell.tileId);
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
