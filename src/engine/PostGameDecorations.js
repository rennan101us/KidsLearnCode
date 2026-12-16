// The restored harbors and the forge keep their celebration lights after the epilogue.
const LANTERNS = [
  [27, 1, '#ffdd83'], [29, 1, '#ffdd83'],
  [31, 53, '#9eedff'], [33, 53, '#9eedff'],
  [-44, -4, '#ffb35d'], [-41, -4, '#ffb35d'],
  [99, -1, '#f6ce86'], [101, -1, '#f6ce86']
];
const PENNANT_COLORS = ['#dfab57', '#6ed0ce', '#ab8be5', '#dc8577'];

export function drawPostGameDecorations(ctx, camera, tileMap, time) {
  const tileSize = tileMap.tileSize;
  const zoom = camera.zoom;
  ctx.save();
  for (const [tx, ty, color] of LANTERNS) {
    if (!tileMap.getTile('ground', tx, ty)) continue;
    const { x, y } = camera.worldToScreen((tx + 0.5) * tileSize, (ty + 0.5) * tileSize);
    if (x < -80 || y < -80 || x > ctx.canvas.width + 80 || y > ctx.canvas.height + 80) continue;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(zoom, zoom);
    ctx.fillStyle = '#594451';
    ctx.fillRect(-2, -24, 4, 33);
    const halo = ctx.createRadialGradient(0, -24, 1, 0, -24, 28 + 2 * Math.sin(time * 3 + tx));
    halo.addColorStop(0, color + 'b0');
    halo.addColorStop(1, color + '00');
    ctx.fillStyle = halo;
    ctx.fillRect(-32, -56, 64, 64);
    ctx.fillStyle = '#51404e';
    ctx.fillRect(-7, -34, 14, 19);
    ctx.fillStyle = color;
    ctx.fillRect(-5, -31, 10, 13);
    ctx.restore();
  }

  if (tileMap.getTile('ground', 99, -1) && tileMap.getTile('ground', 101, -1)) {
    const start = camera.worldToScreen(99.5 * tileSize, -0.5 * tileSize - 36);
    const end = camera.worldToScreen(101.5 * tileSize, -0.5 * tileSize - 36);
    if (end.x > 0 && start.x < ctx.canvas.width && start.y > -30 && start.y < ctx.canvas.height) {
      const sag = 9 * zoom;
      ctx.strokeStyle = '#8b6574';
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.quadraticCurveTo((start.x + end.x) / 2, start.y + sag * 2, end.x, end.y);
      ctx.stroke();
      for (let i = 1; i < 8; i++) {
        const t = i / 8;
        const x = start.x + (end.x - start.x) * t;
        const y = start.y + 4 * sag * t * (1 - t);
        ctx.fillStyle = PENNANT_COLORS[i % PENNANT_COLORS.length];
        ctx.beginPath();
        ctx.moveTo(x - 6 * zoom, y);
        ctx.lineTo(x + 6 * zoom, y);
        ctx.lineTo(x + Math.sin(time * 4 + i) * 3 * zoom, y + 10 * zoom);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}
