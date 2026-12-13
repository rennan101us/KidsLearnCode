import { soundFX } from './SoundFX.js';

/**
 * Catálogo oficial de sementes da Agricultura da Ilha Lua (Horta da Flora).
 * Usa os ícones SVG existentes em assets/ilha-lua/icones/.
 */
export const FARM_SEEDS = {
  seed_wheat_packet: {
    id: 'seed_wheat_packet',
    name: 'Semente de Trigo',
    cropName: 'Trigo Dourado',
    icon: 'assets/ilha-lua/icones/seed_wheat_packet.svg',
    growSeconds: 45,
    harvestItemId: 'soft_hay',
    harvestItemName: 'Trigo Dourado',
    harvestCount: 2,
    xp: 15,
    primaryColor: '#eab308',
    accentColor: '#fef08a',
    category: 'nature',
    desc: 'Cresce rápido quando regada com skills de água. Rende Trigo Dourado.'
  },
  seedbag_turnip: {
    id: 'seedbag_turnip',
    name: 'Semente de Nabo',
    cropName: 'Nabo da Ilha',
    icon: 'assets/ilha-lua/icones/seedbag-turnip.svg',
    growSeconds: 60,
    harvestItemId: 'item_turnip',
    harvestItemName: 'Nabo da Ilha',
    harvestCount: 2,
    xp: 22,
    primaryColor: '#a855f7',
    accentColor: '#f3e8ff',
    category: 'nature',
    desc: 'Raiz nutritiva valorizada no Empório do Cromos.'
  },
  seed_berry_bush: {
    id: 'seed_berry_bush',
    name: 'Semente de Fruta Energética',
    cropName: 'Fruta Energética',
    icon: 'assets/ilha-lua/icones/seed_berry_bush.svg',
    growSeconds: 75,
    harvestItemId: 'item_energy_berry',
    harvestItemName: 'Fruta Energética',
    harvestCount: 2,
    xp: 28,
    primaryColor: '#ec4899',
    accentColor: '#fbcfe8',
    category: 'nature',
    desc: 'Frutas revigorantes que curam seus dragões em campo e em batalha.'
  },
  pumpkin_seed: {
    id: 'pumpkin_seed',
    name: 'Semente de Abóbora Lunar',
    cropName: 'Abóbora Lunar',
    icon: 'assets/ilha-lua/icones/pumpkin_seed.svg',
    growSeconds: 90,
    harvestItemId: 'item_pumpkin',
    harvestItemName: 'Abóbora Lunar',
    harvestCount: 1,
    xp: 40,
    primaryColor: '#f97316',
    accentColor: '#fed7aa',
    category: 'nature',
    desc: 'Colheita nobre da Ilha Lua com alto valor em moedas no Cromos.'
  }
};

/**
 * Canteiros pré-preparados da Horta da Flora na Ilha Lua (logo abaixo da Flora em 14,1).
 * Dois blocos organizados (3x3 à esquerda e 3x3 à direita, em x=14..19, y=2..4 — 18 canteiros férteis).
 */
export const DEFAULT_ILHA_LUA_FARM_PLOTS = (() => {
  const coords = [];
  for (let ty = 2; ty <= 4; ty++) {
    for (let tx = 14; tx <= 19; tx++) {
      coords.push({ tx, ty });
    }
  }
  return coords;
})();

export class FarmingSystem {
  constructor() {
    this.plots = new Map(); // key "tx,ty" -> plot state
    this.particles = [];
    this.animTimer = 0;
    this.hasClaimedStarterSeeds = false;
    this._initDefaultPlots();
  }

  getKey(tx, ty) {
    return `${tx},${ty}`;
  }

  _initDefaultPlots() {
    for (const { tx, ty } of DEFAULT_ILHA_LUA_FARM_PLOTS) {
      const key = this.getKey(tx, ty);
      if (!this.plots.has(key)) {
        this.plots.set(key, {
          tx,
          ty,
          seedId: null,
          growth: 0,        // 0..1
          stage: 0,         // 0=semente, 1=broto, 2=jovem, 3=madura
          waterTimer: 0,    // segundos restantes de solo úmido
          maxWaterTime: 120
        });
      }
    }
  }

  getPlotAtTile(tx, ty) {
    return this.plots.get(this.getKey(tx, ty)) || null;
  }

  getPlotAtWorld(worldX, worldY, tileSize = 64) {
    const tx = Math.floor(worldX / tileSize);
    const ty = Math.floor(worldY / tileSize);
    return this.getPlotAtTile(tx, ty);
  }

  findNearestPlot(worldX, worldY, maxDistPx = 110, tileSize = 64) {
    let best = null;
    let bestDist = maxDistPx;
    for (const plot of this.plots.values()) {
      const cx = plot.tx * tileSize + tileSize / 2;
      const cy = plot.ty * tileSize + tileSize / 2;
      const d = Math.hypot(worldX - cx, worldY - cy);
      if (d <= bestDist) {
        bestDist = d;
        best = plot;
      }
    }
    return best;
  }

  getOwnedSeeds(inventorySystem) {
    if (!inventorySystem) return [];
    const list = [];
    for (const seed of Object.values(FARM_SEEDS)) {
      const count = inventorySystem.getItemCount ? inventorySystem.getItemCount(seed.id) : 0;
      if (count > 0) {
        list.push({ ...seed, count });
      }
    }
    return list;
  }

  plantSeedAt(tx, ty, seedId, inventorySystem) {
    const plot = this.getPlotAtTile(tx, ty);
    if (!plot) return { success: false, reason: 'Este local não é um canteiro de agricultura.' };
    if (plot.seedId) return { success: false, reason: 'Este canteiro já possui uma planta cultivada!' };

    const seed = FARM_SEEDS[seedId];
    if (!seed) return { success: false, reason: 'Semente desconhecida.' };

    if (inventorySystem) {
      const count = inventorySystem.getItemCount ? inventorySystem.getItemCount(seedId) : 0;
      if (count <= 0) return { success: false, reason: `Você não tem ${seed.name} na mochila.` };
      inventorySystem.removeItem(seedId, 1);
    }

    plot.seedId = seedId;
    plot.growth = 0;
    plot.stage = 0;

    this._spawnParticles(tx * 64 + 32, ty * 64 + 36, '#a16207', 10, 'soil');
    soundFX.playPlaceObject?.();

    return {
      success: true,
      plot,
      seed,
      message: `${seed.cropName} plantado! Use uma skill de água do seu dragão para regar.`
    };
  }

  /**
   * Rega todos os canteiros atingidos por uma skill de água de dragão!
   */
  waterArea(worldX, worldY, radius = 68, tileSize = 64) {
    let wateredCount = 0;
    const wateredPlots = [];
    for (const plot of this.plots.values()) {
      const cx = plot.tx * tileSize + tileSize / 2;
      const cy = plot.ty * tileSize + tileSize / 2;
      if (Math.hypot(cx - worldX, cy - worldY) <= radius) {
        const wasDry = plot.waterTimer <= 0;
        plot.waterTimer = plot.maxWaterTime || 120;
        // Bonus instant growth kick when watered from dry state so watering feels immediately rewarding!
        if (plot.seedId && plot.stage < 3 && wasDry) {
          plot.growth = Math.min(1, plot.growth + 0.12);
          this._syncStage(plot);
        }
        wateredCount++;
        wateredPlots.push(plot);
        this._spawnParticles(cx, cy, '#38bdf8', 8, 'water');
      }
    }
    if (wateredCount > 0) {
      soundFX.playBlop?.(1.25);
    }
    return { wateredCount, wateredPlots };
  }

  harvestAt(tx, ty, inventorySystem) {
    const plot = this.getPlotAtTile(tx, ty);
    if (!plot || !plot.seedId) return { success: false, reason: 'Não há nada plantado neste canteiro.' };
    if (plot.stage < 3) {
      const pct = Math.round((plot.growth || 0) * 100);
      if (plot.waterTimer <= 0) {
        return { success: false, needsWater: true, reason: `Planta seca (${pct}%)! Use uma skill de água do seu dragão para regar.` };
      }
      return { success: false, reason: `Ainda crescendo (${pct}%). Aguarde ficar madura!` };
    }

    const seed = FARM_SEEDS[plot.seedId];
    if (!seed) return { success: false, reason: 'Cultura inválida.' };

    let addRes = null;
    if (inventorySystem) {
      addRes = inventorySystem.addItem(seed.harvestItemId, seed.harvestCount, {
        name: seed.harvestItemName,
        category: seed.category || 'nature',
        iconKey: seed.harvestItemId === 'item_energy_berry' ? 'flower' : 'seed',
        desc: `Colhido na Horta da Ilha Lua (${seed.cropName}).`
      });
      if (!addRes?.success) {
        return { success: false, reason: addRes?.reason || 'Sua mochila está cheia para colher!' };
      }
    }

    const cx = tx * 64 + 32;
    const cy = ty * 64 + 32;
    this._spawnParticles(cx, cy, seed.primaryColor, 14, 'harvest');
    soundFX.playPickUp?.();

    // Reset plot for next planting (keep remaining soil moisture!)
    plot.seedId = null;
    plot.growth = 0;
    plot.stage = 0;

    return {
      success: true,
      seed,
      itemId: seed.harvestItemId,
      itemName: seed.harvestItemName,
      count: seed.harvestCount,
      xp: seed.xp,
      inventoryResult: addRes,
      message: `Colheu ${seed.harvestCount}x ${seed.harvestItemName}! (+${seed.xp} XP)`
    };
  }

  _syncStage(plot) {
    if (plot.growth >= 1) {
      plot.growth = 1;
      plot.stage = 3;
    } else if (plot.growth >= 0.66) {
      plot.stage = 2;
    } else if (plot.growth >= 0.30) {
      plot.stage = 1;
    } else {
      plot.stage = 0;
    }
  }

  _spawnParticles(x, y, color, count = 8, kind = 'water') {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (kind === 'harvest' ? 75 : 45) + Math.random() * 65;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 16,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (kind === 'water' ? 35 : 50),
        color,
        size: kind === 'water' ? (2.5 + Math.random() * 2.5) : (3.5 + Math.random() * 3),
        life: 0,
        maxLife: 0.45 + Math.random() * 0.3,
        kind
      });
    }
  }

  update(dt) {
    const sec = Math.min(0.1, Math.max(0, dt || 0));
    this.animTimer += sec;

    for (const plot of this.plots.values()) {
      if (plot.waterTimer > 0) {
        plot.waterTimer = Math.max(0, plot.waterTimer - sec);
        if (plot.seedId && plot.stage < 3) {
          const seed = FARM_SEEDS[plot.seedId];
          const growDuration = seed?.growSeconds || 60;
          plot.growth = Math.min(1, plot.growth + sec / growDuration);
          this._syncStage(plot);
        }
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += sec;
      p.x += p.vx * sec;
      p.y += p.vy * sec;
      p.vy += 120 * sec;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      }
    }
  }

  /**
   * Renderiza a moldura de madeira da Horta da Ilha Lua e o solo arado (seco vs úmido).
   */
  renderFloor(ctx, tileSize = 64) {
    if (this.plots.size === 0) return;

    ctx.save();

    // Moldura acolhedora ao redor dos 18 canteiros da Horta da Flora (x=14..19, y=2..4)
    const minX = 14 * tileSize - 6;
    const minY = 2 * tileSize - 6;
    const width = 6 * tileSize + 12;
    const height = 3 * tileSize + 12;

    // Borda externa de madeira suave (estilo Animal Island)
    ctx.fillStyle = '#8b5e3c';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(minX, minY, width, height, 14);
    else ctx.rect(minX, minY, width, height);
    ctx.fill();

    ctx.fillStyle = '#d9c5a0';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(minX + 5, minY + 5, width - 10, height - 10, 10);
    else ctx.rect(minX + 5, minY + 5, width - 10, height - 10);
    ctx.fill();

    // Solo arado individual de cada canteiro
    for (const plot of this.plots.values()) {
      const px = plot.tx * tileSize;
      const py = plot.ty * tileSize;
      const isWet = plot.waterTimer > 0;

      // Retângulo do canteiro
      ctx.fillStyle = isWet ? '#5c3a21' : '#9c6b43';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(px + 4, py + 4, tileSize - 8, tileSize - 8, 9);
      else ctx.rect(px + 4, py + 4, tileSize - 8, tileSize - 8);
      ctx.fill();

      // Sulcos da terra arada (3 linhas horizontais)
      ctx.strokeStyle = isWet ? '#3f2614' : '#7c5030';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      for (let r = 0; r < 3; r++) {
        const fy = py + 16 + r * 16;
        ctx.beginPath();
        ctx.moveTo(px + 12, fy);
        ctx.lineTo(px + tileSize - 12, fy);
        ctx.stroke();
      }

      // Brilho úmido suave quando regado
      if (isWet) {
        const shimmer = 0.22 + 0.14 * Math.sin(this.animTimer * 3.5 + plot.tx + plot.ty);
        ctx.strokeStyle = `rgba(56, 189, 248, ${shimmer + 0.28})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(px + 5, py + 5, tileSize - 10, tileSize - 10, 8);
        else ctx.rect(px + 5, py + 5, tileSize - 10, tileSize - 10);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  /**
   * Renderiza os 4 estágios das plantações, indicadores de rega/colheita e partículas.
   */
  renderCrops(ctx, tileSize = 64) {
    ctx.save();

    for (const plot of this.plots.values()) {
      if (!plot.seedId) continue;
      const seed = FARM_SEEDS[plot.seedId];
      if (!seed) continue;

      const cx = plot.tx * tileSize + tileSize / 2;
      const cy = plot.ty * tileSize + tileSize / 2 + 4;
      const sway = Math.sin(this.animTimer * 2.8 + plot.tx * 0.9 + plot.ty) * (plot.stage >= 2 ? 2.5 : 1.0);

      ctx.save();
      ctx.translate(cx, cy);

      if (plot.stage === 0) {
        // Estágio 0: Sementes recém-plantadas na terra
        ctx.fillStyle = '#fde68a';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.4;
        for (const [ox, oy] of [[-8, -2], [6, 3], [0, -7]]) {
          ctx.beginPath();
          ctx.ellipse(ox, oy, 3.8, 2.4, 0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (plot.stage === 1) {
        // Estágio 1: Broto verde fofo
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.quadraticCurveTo(sway, -4, sway, -10);
        ctx.stroke();

        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.ellipse(-6 + sway, -9, 6, 3.5, -0.5, 0, Math.PI * 2);
        ctx.ellipse(6 + sway, -9, 6, 3.5, 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (plot.stage === 2) {
        // Estágio 2: Planta jovem frondosa
        ctx.fillStyle = '#16a34a';
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.ellipse(i * 9 + sway, -6 - Math.abs(i) * 2, 9, 6, i * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.ellipse(sway, -14, 7, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Estágio 3: Planta Madura pronta para colheita com brilho dourado pulsante!
        const pulse = 0.5 + 0.5 * Math.sin(this.animTimer * 5.2 + plot.tx);
        ctx.fillStyle = `rgba(250, 204, 21, ${0.18 + pulse * 0.22})`;
        ctx.beginPath();
        ctx.arc(0, -6, 22 + pulse * 3, 0, Math.PI * 2);
        ctx.fill();

        // Folhagem base
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.ellipse(-10 + sway * 0.6, 0, 10, 6, -0.3, 0, Math.PI * 2);
        ctx.ellipse(10 + sway * 0.6, 0, 10, 6, 0.3, 0, Math.PI * 2);
        ctx.fill();

        // Fruto / Colheita característica de cada semente
        if (seed.id === 'seed_wheat_packet') {
          ctx.strokeStyle = '#ca8a04';
          ctx.lineWidth = 3;
          for (const ox of [-7, 0, 7]) {
            ctx.beginPath();
            ctx.moveTo(ox * 0.6, 6);
            ctx.lineTo(ox + sway, -18);
            ctx.stroke();
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.ellipse(ox + sway, -18, 4, 7, 0.15, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (seed.id === 'pumpkin_seed') {
          ctx.fillStyle = '#f97316';
          ctx.strokeStyle = '#9a3412';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, -4, 14, 11, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#15803d';
          ctx.fillRect(-2, -18, 4, 6);
        } else if (seed.id === 'seedbag_turnip') {
          ctx.fillStyle = '#f3e8ff';
          ctx.strokeStyle = '#7e22ce';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, -3, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#a855f7';
          ctx.beginPath();
          ctx.arc(0, -7, 8, Math.PI, 0);
          ctx.fill();
        } else {
          // Fruta Energética (arbusto com frutas rosadas brilhantes)
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.arc(sway * 0.5, -8, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ec4899';
          for (const [bx, by] of [[-6, -10], [5, -12], [0, -4], [7, -4]]) {
            ctx.beginPath();
            ctx.arc(bx + sway * 0.5, by, 3.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Indicador sutil de gota d'água quando a planta está seca (precisa de skill de água)
      if (plot.stage < 3 && plot.waterTimer <= 0) {
        const bob = Math.sin(this.animTimer * 4.5 + plot.tx) * 2.5;
        ctx.save();
        ctx.translate(14, -22 + bob);
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -7);
        ctx.quadraticCurveTo(6, 0, 0, 6);
        ctx.quadraticCurveTo(-6, 0, 0, -7);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }

    // Partículas de solo, água e colheita
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  toJSON() {
    const plotsArr = [];
    for (const p of this.plots.values()) {
      if (p.seedId || p.waterTimer > 0) {
        plotsArr.push({
          tx: p.tx,
          ty: p.ty,
          seedId: p.seedId,
          growth: Number((p.growth || 0).toFixed(3)),
          stage: p.stage || 0,
          waterTimer: Math.round(p.waterTimer || 0)
        });
      }
    }
    return {
      hasClaimedStarterSeeds: Boolean(this.hasClaimedStarterSeeds),
      plots: plotsArr
    };
  }

  fromJSON(data) {
    this._initDefaultPlots();
    if (!data || typeof data !== 'object') return;
    this.hasClaimedStarterSeeds = Boolean(data.hasClaimedStarterSeeds);
    if (Array.isArray(data.plots)) {
      for (const saved of data.plots) {
        const plot = this.getPlotAtTile(saved.tx, saved.ty);
        if (!plot) continue;
        plot.seedId = saved.seedId && FARM_SEEDS[saved.seedId] ? saved.seedId : null;
        plot.growth = Math.max(0, Math.min(1, Number(saved.growth) || 0));
        plot.waterTimer = Math.max(0, Number(saved.waterTimer) || 0);
        this._syncStage(plot);
      }
    }
  }
}

export default FarmingSystem;
