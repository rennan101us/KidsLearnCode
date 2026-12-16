/**
 * EclipseWorldFX.js - Takuna (Ilha Lua)
 * Harmonia ludonarrativa ("Show, Don't Tell"):
 * 1. Altar da Lua Vivo: renderiza os 4 Cristais Elementais orbitando/acendendo fisicamente
 *    ao redor de `struct_lunar_altar` conforme são encaixados + aura de Eclipse que clareia de 0/4 a 4/4.
 * 2. Silhueta Colossal de Takuna: no Ato 5 (>= 3 Cristais coletados e antes de despertar Astra),
 *    a lendária serpente-dragão marinha Takuna nada de forma sinuosa sob as águas ao norte da Ilha Lua.
 */

const CRYSTAL_ORBS = [
  { id: 'crystal_code_harmony', color: '#19c8b9', glow: 'rgba(25, 200, 185, 0.55)', dx: -92, dy: -22 },
  { id: 'crystal_code_ice', color: '#38bdf8', glow: 'rgba(56, 189, 248, 0.55)', dx: -44, dy: -74 },
  { id: 'crystal_code_magma', color: '#f97316', glow: 'rgba(249, 115, 22, 0.55)', dx: 44, dy: -74 },
  { id: 'crystal_code_thunder', color: '#f59e0b', glow: 'rgba(245, 158, 11, 0.55)', dx: 92, dy: -22 }
];

export class EclipseWorldFX {
  constructor(game = null) {
    this.game = game;
    this.time = 0;
    this.altarPos = null; // { x, y } em coordenadas de mundo
    this._scannedMapRef = null;
  }

  _findAltarPosition(tileMap) {
    if (!tileMap?.layers) return null;
    if (this._scannedMapRef === tileMap && this.altarPos) return this.altarPos;
    this._scannedMapRef = tileMap;

    const ts = tileMap.tileSize || 64;
    for (const layerName of ['solid', 'decor', 'overhead']) {
      const layer = tileMap.layers[layerName];
      if (!layer) continue;
      for (const [key, cell] of layer.entries()) {
        if (cell && cell.isRoot === false) continue;
        const id = (typeof cell === 'object' && cell !== null) ? cell.tileId : cell;
        if (id === 'struct_lunar_altar') {
          const [tx, ty] = key.split(',').map(Number);
          this.altarPos = { x: tx * ts + ts * 1.5, y: ty * ts + ts * 1.5 };
          return this.altarPos;
        }
      }
    }
    return null;
  }

  isTakunaVisible(storyManager = this.game?.storyManager) {
    if (!storyManager || storyManager.astraAwakened) return false;
    return (storyManager.collectedCrystals?.size || 0) >= 3;
  }

  getAltarOrbStates(storyManager = this.game?.storyManager) {
    return CRYSTAL_ORBS.map(orb => ({
      ...orb,
      inserted: Boolean(storyManager?.hasInsertedCrystal?.(orb.id)),
      collected: Boolean(storyManager?.hasCrystal?.(orb.id))
    }));
  }

  update(dtSec) {
    this.time += Math.min(0.1, Math.max(0, dtSec || 0));
  }

  render(ctx, tileMap = this.game?.tileMap, storyManager = this.game?.storyManager) {
    if (!ctx || !tileMap || !storyManager) return;
    if (this.game?.indoorSceneManager?.isInIndoorScene?.()) return;

    const altar = this._findAltarPosition(tileMap);
    if (!altar) return;

    const orbs = this.getAltarOrbStates(storyManager);
    const insertedCount = orbs.filter(o => o.inserted).length;
    const astraAwakened = Boolean(storyManager.astraAwakened);

    ctx.save();

    // 1. Silhueta Colossal de Takuna nadando sob as águas ao norte do Altar no Ato 5
    if (this.isTakunaVisible(storyManager)) {
      this._renderTakunaSilhouette(ctx, altar.x, altar.y - 290);
    }

    // 2. Aura sutil do Eclipse / Lua Plena centralizada no Santuário do Altar (os 4 cristais reais + feixes são renderizados em TileMap.js)
    const eclipseIntensity = astraAwakened ? 0 : Math.max(0.08, 0.34 - insertedCount * 0.07);
    const auraGrad = ctx.createRadialGradient(altar.x, altar.y - 16, 18, altar.x, altar.y - 16, 195);
    if (astraAwakened) {
      auraGrad.addColorStop(0, 'rgba(224, 242, 254, 0.30)');
      auraGrad.addColorStop(0.55, 'rgba(25, 200, 185, 0.14)');
      auraGrad.addColorStop(1, 'rgba(25, 200, 185, 0)');
    } else {
      auraGrad.addColorStop(0, `rgba(49, 46, 129, ${eclipseIntensity.toFixed(3)})`);
      auraGrad.addColorStop(0.6, `rgba(30, 27, 75, ${(eclipseIntensity * 0.5).toFixed(3)})`);
      auraGrad.addColorStop(1, 'rgba(30, 27, 75, 0)');
    }
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(altar.x, altar.y - 16, 195, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _renderTakunaSilhouette(ctx, centerX, centerY) {
    const orbitAngle = this.time * 0.28;
    const headX = centerX + Math.cos(orbitAngle) * 260;
    const headY = centerY + Math.sin(orbitAngle) * 65;

    ctx.save();
    // Corpo sinuoso submerso (10 segmentos fluindo na água)
    const segments = 10;
    for (let i = segments - 1; i >= 0; i--) {
      const segAngle = orbitAngle - i * 0.14;
      const sx = centerX + Math.cos(segAngle) * 260;
      const sy = centerY + Math.sin(segAngle) * 65 + Math.sin(this.time * 2.8 - i * 0.7) * 8;
      const radius = Math.max(10, 34 - i * 2.3);

      // Espuma d'água suave ao redor do corpo
      ctx.fillStyle = `rgba(186, 230, 253, ${(0.18 - i * 0.012).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(sx, sy + 4, radius * 1.45, radius * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();

      // Silhueta índigo-lunar submersa de Takuna
      ctx.fillStyle = `rgba(30, 41, 92, ${(0.42 - i * 0.025).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(sx, sy, radius * 1.15, radius * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Olhos lunares brilhando suavemente sob a água na cabeça de Takuna
    ctx.fillStyle = 'rgba(224, 242, 254, 0.78)';
    ctx.beginPath();
    ctx.arc(headX - 8, headY - 4, 3.5, 0, Math.PI * 2);
    ctx.arc(headX + 8, headY - 4, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

export default EclipseWorldFX;
