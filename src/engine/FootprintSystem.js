/**
 * FootprintSystem.js - KidsLearnCode (Ilha Lua & Ilhas Elementais)
 * Sistema leve de pegadas na neve e na areia para o Jogador e NPCs a pé.
 * Alterna pé esquerdo/direito na direção da caminhada e esmaece suavemente (~5.5s).
 */

export class FootprintSystem {
  constructor(maxPrints = 180) {
    this.prints = [];
    this.maxPrints = maxPrints;
    this.trackers = new Map(); // entityId -> { x, y, distAcc, side }
  }

  /**
   * Detecta se o tile de chão sob (worldX, worldY) é neve ou areia/praia.
   * Retorna 'snow' | 'sand' | null.
   */
  getSurfaceAt(worldX, worldY, tileMap) {
    if (!tileMap || !tileMap.layers?.ground) return null;
    const ts = tileMap.tileSize || 64;
    const tx = Math.floor(worldX / ts);
    const ty = Math.floor(worldY / ts);
    const key = tileMap.getKey ? tileMap.getKey(tx, ty) : `${tx},${ty}`;

    // Verifica primeiro decor (caminhos de areia/neve) e depois ground
    const decorCell = tileMap.layers.decor?.get(key);
    const groundCell = tileMap.layers.ground.get(key);
    const candidates = [decorCell?.tileId, groundCell?.tileId].filter(Boolean);

    for (const rawId of candidates) {
      const id = String(rawId).toLowerCase();
      // Neve (exclui gelo sólido escorregadio tile_ground_ice)
      if (id.includes('snow') || id.includes('neve') || id === 'tile_ground_glacial_path') {
        return 'snow';
      }
      // Areia / praia / bordas arenosas da ilha
      if (
        id.includes('sand') ||
        id.includes('beach') ||
        id.includes('dune') ||
        id.includes('areia') ||
        id.includes('praia') ||
        id.startsWith('dirt-edge-') ||
        id.startsWith('dirt-corner-')
      ) {
        return 'sand';
      }
    }
    return null;
  }

  trackEntity(entityId, footX, footY, direction, tileMap, isEligible = true) {
    if (!isEligible || !tileMap) {
      this.trackers.delete(entityId);
      return;
    }

    let tr = this.trackers.get(entityId);
    if (!tr) {
      this.trackers.set(entityId, { x: footX, y: footY, distAcc: 0, side: 1 });
      return;
    }

    const dx = footX - tr.x;
    const dy = footY - tr.y;
    const step = Math.hypot(dx, dy);

    // Ignora teleporte grande (ex: viagem de barco ou entrada em casa)
    if (step > 96) {
      tr.x = footX;
      tr.y = footY;
      tr.distAcc = 0;
      return;
    }

    if (step < 0.4) return;

    tr.x = footX;
    tr.y = footY;
    tr.distAcc += step;

    const stridePx = 19;
    if (tr.distAcc >= stridePx) {
      tr.distAcc -= stridePx;
      const surface = this.getSurfaceAt(footX, footY, tileMap);
      if (surface) {
        const angle = Math.atan2(dy, dx);
        const perpX = -Math.sin(angle) * 4.2 * tr.side;
        const perpY = Math.cos(angle) * 4.2 * tr.side;
        this.spawnPrint(footX + perpX, footY + perpY, angle, surface, tr.side);
        tr.side *= -1;
      }
    }
  }

  spawnPrint(x, y, angle, surface, side = 1) {
    if (this.prints.length >= this.maxPrints) {
      this.prints.shift();
    }
    this.prints.push({
      x,
      y,
      angle,
      surface,
      side,
      life: 0,
      maxLife: 5.5
    });
  }

  update(dt, player, npcManager, tileMap, isIndoor = false) {
    const sec = Math.min(0.1, Math.max(0, dt || 0));

    // Atualiza esmaecimento das pegadas existentes
    for (let i = this.prints.length - 1; i >= 0; i--) {
      const p = this.prints[i];
      p.life += sec;
      if (p.life >= p.maxLife) {
        this.prints.splice(i, 1);
      }
    }

    if (isIndoor || !tileMap) {
      this.trackers.clear();
      return;
    }

    // 1. Jogador a pé (não montado, não descansando)
    if (player) {
      const onFoot = !player.isMounted && !player.restPose && !player.isFainting;
      this.trackEntity('player', player.x + 32, player.y + 56, player.direction, tileMap, onFoot);
    }

    // 2. NPCs caminhando no mundo
    if (npcManager && npcManager.entities) {
      for (const [key, npc] of npcManager.entities) {
        if (!npc || npc.inBattle) continue;
        const walking = npc.state === 'wander' || npc.state === 'evade';
        this.trackEntity(`npc_${key}`, npc.x + 32, npc.y + 56, npc.direction, tileMap, walking);
      }
    }
  }

  clear() {
    this.prints = [];
    this.trackers.clear();
  }

  render(ctx) {
    if (this.prints.length === 0) return;

    ctx.save();
    for (let i = 0; i < this.prints.length; i++) {
      const p = this.prints[i];
      const progress = p.life / p.maxLife;
      // Mantém visível nos primeiros 35% e esmaece suavemente até sumir
      const fade = progress < 0.35 ? 1.0 : Math.max(0, 1 - (progress - 0.35) / 0.65);
      const alpha = fade * fade;
      if (alpha <= 0.01) continue;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.globalAlpha = alpha;

      if (p.surface === 'snow') {
        // Sombra suave azulada de pegada afundada na neve
        ctx.fillStyle = 'rgba(92, 134, 178, 0.44)';
        ctx.beginPath();
        ctx.ellipse(1.5, 0, 4.2, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Calcanhar sutil
        ctx.fillStyle = 'rgba(71, 108, 148, 0.36)';
        ctx.beginPath();
        ctx.ellipse(-3.2, 0, 2.4, 2.0, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Marca quente de pegada na areia + leve borda clara
        ctx.fillStyle = 'rgba(248, 232, 196, 0.28)';
        ctx.beginPath();
        ctx.ellipse(0.5, 0.7, 5.4, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(138, 96, 56, 0.40)';
        ctx.beginPath();
        ctx.ellipse(1.5, 0, 4.1, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(122, 82, 46, 0.34)';
        ctx.beginPath();
        ctx.ellipse(-3.2, 0, 2.3, 1.9, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
    ctx.restore();
  }
}

export default FootprintSystem;
