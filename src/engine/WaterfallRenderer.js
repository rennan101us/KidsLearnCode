export const WATERFALL_SEGMENTS = ['topo', 'corpo', 'base'];

export function waterfallSegment(row, height) {
  if (row === 0) return 'topo';
  return row === height - 1 ? 'base' : 'corpo';
}

export function isWaterfallTile(tileId) {
  return /^tile_(?:animated_(?:waterfall|lavafall)|procedural_waterfall)(?:_|$)/.test(tileId);
}

// Canvas coordinates are normalized to one tile so the same art works in the drawer and on the map.
export function drawWaterfall(ctx, x, y, size, segment, timeMs, palette, lava, mist = true) {
  const time = timeMs / 1000;
  const dark = lava ? palette.crustDark : palette.deep;
  const body = lava ? palette.coolingCrimson : palette.base;
  const bright = lava ? palette.lavaOrange : palette.shallow;
  const crest = lava ? palette.lavaGold : palette.crest;
  const highlight = lava ? palette.coreHot : palette.foam;
  const top = segment === 'topo';
  const base = segment === 'base';

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 64, size / 64);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(8, -1);
  ctx.lineTo(56, -1);
  if (base) {
    ctx.bezierCurveTo(56, 28, 53, 43, 62, 49);
    ctx.bezierCurveTo(68, 66, -4, 66, 2, 49);
    ctx.bezierCurveTo(11, 43, 8, 28, 8, -1);
  } else {
    ctx.lineTo(56, 65);
    ctx.lineTo(8, 65);
  }
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = dark;
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = lava ? bright : body;
  ctx.fillRect(11, 0, 42, 64);
  ctx.fillStyle = lava ? crest : bright;
  ctx.fillRect(17, 0, 29, 64);

  if (lava) {
    // Magma Cel-Shaded small cellular crust flecks & glowing gold veins flowing downward
    for (let i = 0; i < 8; i++) {
      const colX = 14 + (i % 4) * 11 + (i >= 4 ? 3 : 0);
      const offset = (time * 52 + i * 19) % 64;
      const rx = 2.1 + (i % 2) * 1.1;
      const ry = 3.0 + (i % 3) * 1.2;
      for (const cy of [offset - 64, offset]) {
        ctx.fillStyle = highlight;
        ctx.beginPath();
        ctx.ellipse(colX, cy, rx + 1.3, ry + 1.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.ellipse(colX, cy, rx + 0.5, ry + 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = dark;
        ctx.beginPath();
        ctx.ellipse(colX, cy, rx - 0.4, ry - 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // The falling streaks repeat every tile and cross both sides of each seam in phase.
    for (let i = 0; i < 7; i++) {
      const column = 12 + i * 6;
      const offset = (time * 112 + i * 29) % 64;
      const length = 15 + (i * 11) % 23;
      ctx.fillStyle = i % 3 === 0 ? body : crest;
      for (const start of [offset - 64, offset]) {
        ctx.beginPath();
        ctx.moveTo(column, start);
        ctx.quadraticCurveTo(column + 5, start + length * 0.38, column + 1, start + length);
        ctx.quadraticCurveTo(column - 2, start + length * 0.56, column, start);
        ctx.fill();
      }
    }
  }

  if (top) {
    ctx.strokeStyle = crest;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(8, 9);
    ctx.quadraticCurveTo(28, 3 + Math.sin(time * 4) * 3, 56, 9);
    ctx.stroke();
  }
  if (base) {
    ctx.fillStyle = crest;
    ctx.beginPath();
    ctx.ellipse(32, 52, 30, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = highlight;
    ctx.beginPath();
    ctx.ellipse(32, 50, 21, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (base && mist && !lava) {
    const opacity = ctx.globalAlpha;
    for (let i = 0; i < 9; i++) {
      const phase = (time * (lava ? 0.54 : 0.8) + i / 9) % 1;
      const drift = (i % 2 ? 1 : -1) * (9 + i * 2);
      const px = 32 + drift * phase;
      const py = 49 - phase * (lava ? 31 : 13);
      const radius = 4 + phase * (lava ? 12 : 15);
      const gradient = ctx.createRadialGradient(px, py, 0, px, py, radius);
      gradient.addColorStop(0, lava ? crest : highlight);
      gradient.addColorStop(0.5, lava ? dark : highlight);
      gradient.addColorStop(1, 'transparent');
      ctx.globalAlpha = opacity * Math.sin(Math.PI * phase) * 0.46;
      ctx.fillStyle = gradient;
      ctx.fillRect(px - radius, py - radius, radius * 2, radius * 2);
    }
  }
  ctx.restore();
}
