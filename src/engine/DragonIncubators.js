const MINUTE = 60_000;
const HATCH_TIME = 10 * MINUTE;
const ANIMATION_TIME = 2700;
const NEARBY = 10 * 64;
const COLLISION_SIZE = { x: 20, y: 43, w: 24, h: 14 };

export function moveWildDragon(dragon, dx, dy, tileMap, assets) {
  if (!dragon.incubator) {
    dragon.x += dx;
    dragon.y += dy;
    return;
  }
  const box = COLLISION_SIZE;
  if (!tileMap.checkCollision(dragon.x + dx + box.x, dragon.y + box.y, box.w, box.h, assets, true)) {
    dragon.x += dx;
  }
  if (!tileMap.checkCollision(dragon.x + box.x, dragon.y + dy + box.y, box.w, box.h, assets, true)) {
    dragon.y += dy;
  }
}

function nearby(nest, dragon) {
  return Math.hypot(dragon.x - nest.x, dragon.y - nest.y) <= NEARBY;
}

export class DragonIncubators {
  constructor(manager) {
    this.manager = manager;
    this.nests = new Map();
    this.savedRecords = new Map();
    this.nextSave = 0;
    this.nextScan = 0;
  }

  save(now = Date.now()) {
    if (!this.storageKey) return;
    const records = [...this.nests.values()].map(({ key, phase, progress, serial, dragons }) => ({
      key, phase, progress, serial,
      dragons: dragons.map(({ key, x, y, role, direction }) => ({ key, x, y, role, direction }))
    }));
    try {
      localStorage.setItem(this.storageKey, JSON.stringify({ at: now, records }));
    } catch (error) {
      if (!this.saveFailed) console.warn('Falha ao salvar incubadoras:', error);
      this.saveFailed = true;
    }
    this.nextSave = now + 5000;
  }

  suspend() {
    if (this.lastUpdate == null) return;
    this.savedAt = this.lastUpdate;
    this.save(this.savedAt);
    this.lastUpdate = null;
  }

  open(storageKey, now) {
    this.storageKey = storageKey;
    for (const nest of this.nests.values()) this.removeDragons(nest);
    this.nests.clear();
    this.savedRecords = new Map();
    this.savedAt = now;
    this.lastUpdate = null;
    this.nextScan = 0;
    try {
      const data = JSON.parse(localStorage.getItem(storageKey));
      if (Array.isArray(data?.records) && Number.isFinite(data.at)) {
        this.savedRecords = new Map(data.records.map(nest => [nest.key, nest]));
        this.savedAt = Math.min(now, data.at);
      }
    } catch (error) {
      console.warn('Falha ao carregar incubadoras:', error);
    }
  }

  removeDragons(nest) {
    for (const dragon of nest.dragons) this.manager.wildDragons.delete(dragon.key);
  }

  update(tileMap, assets, storageKey, now, player) {
    if (this.storageKey !== storageKey) this.open(storageKey, now);
    const offline = this.lastUpdate === null;
    const elapsed = Math.max(0, now - (this.lastUpdate ?? this.savedAt));
    if (offline || this.tileMap !== tileMap || now >= this.nextScan) {
      this.syncPlacements(tileMap, assets);
      this.tileMap = tileMap;
      this.nextScan = now + 250;
    }

    const active = this.manager.mode !== 'none' && this.manager.getActiveDragon();
    const companion = this.manager.isMounted() ? player : this.manager;
    for (const nest of this.nests.values()) {
      if (!nest.newPlacement && (!offline || !nest.playerOwned)) {
        const accelerated = !offline && nest.fast;
        this.advance(nest, elapsed, (accelerated ? 5 : 30) * MINUTE, tileMap, assets);
      }
      nest.newPlacement = false;
      nest.fast = !nest.playerOwned && (
        (active?.hp > 0 && nearby(nest, companion)) ||
        [...this.manager.wildDragons.values()].some(dragon => dragon.hp > 0 && nearby(nest, dragon))
      );
    }
    this.lastUpdate = now;
    if (now >= this.nextSave) this.save(now);
  }

  syncPlacements(tileMap, assets) {
    const placed = new Set();
    for (const [layerName, layer] of Object.entries(tileMap.layers)) {
      if (layerName === 'colliders') continue;
      for (const [coord, cell] of layer) {
        if (cell?.isRoot === false) continue;
        const tileId = cell?.tileId ?? cell;
        if (typeof tileId !== 'string' || !/nest|incubator/.test(tileId)) continue;
        const meta = assets.getTileMetadata(tileId);
        if (!meta?.isNest && !meta?.isIncubator) continue;

        const key = `${layerName}:${coord}:${tileId}`;
        placed.add(key);
        if (this.nests.has(key)) continue;
        const [tx, ty] = coord.split(',').map(Number);
        const saved = this.savedRecords.get(key);
        const species = this.manager.dragonCatalog.find(dragon => dragon.id === (meta.eggType || 'dragon_fly_solar'));
        if (!species) continue;
        const nest = {
          key, x: tx * 64, y: ty * 64,
          playerOwned: !meta.isNest, species,
          color: meta.eggColor || species.color,
          phase: saved?.phase || 'empty',
          progress: saved?.progress || 0,
          serial: saved?.serial || 0,
          dragons: []
        };
        for (const record of saved?.dragons || []) {
          this.addDragon(nest, record.role, tileMap, assets, record);
        }
        if (!nest.playerOwned && !nest.dragons.some(dragon => dragon.role === 'guard')) {
          this.addDragon(nest, 'guard', tileMap, assets);
        }
        this.nests.set(key, nest);
        nest.newPlacement = !saved;
      }
    }

    for (const [key, nest] of this.nests) {
      if (!placed.has(key)) {
        this.removeDragons(nest);
        this.nests.delete(key);
      }
    }
    this.savedRecords.clear();
  }

  addDragon(nest, role, tileMap, assets, record = null) {
    let x = nest.x;
    let y = nest.y;
    if (record) {
      ({ x, y } = record);
    } else {
      const offsets = role === 'guard' ? [[0, 64], [64, 0], [-64, 0], [0, -64]] :
        [[-64, 0], [64, 0], [0, -64], [0, 64], [-64, 64], [64, 64]];
      const box = COLLISION_SIZE;
      const free = offsets.find(([dx, dy]) =>
        !nest.dragons.some(dragon => Math.hypot(dragon.x - x - dx, dragon.y - y - dy) < 32) &&
        !tileMap.checkCollision(x + dx + box.x, y + dy + box.y, box.w, box.h, assets, true));
      if (free) {
        x += free[0];
        y += free[1];
      }
    }
    const key = record?.key || `incubator:${nest.key}:${++nest.serial}`;
    const dragon = this.manager.createWildDragon(key, nest.species, x, y, 1);
    Object.assign(dragon, {
      incubator: nest,
      role,
      direction: record?.direction || 'south',
      stateTimer: role === 'hatchling' ? 3 : 1,
      personality: 'neutral'
    });
    nest.dragons.push(dragon);
    this.manager.wildDragons.set(key, dragon);
    return dragon;
  }

  advance(nest, elapsed, respawnTime, tileMap, assets) {
    while (elapsed > 0) {
      if (nest.phase === 'ready' || (nest.playerOwned && nest.phase === 'empty')) return;
      const duration = nest.phase === 'empty' ? respawnTime : nest.phase === 'egg' ? HATCH_TIME : ANIMATION_TIME;
      const remaining = (1 - nest.progress) * duration;
      if (remaining - elapsed > 0.000001) {
        nest.progress += elapsed / duration;
        return;
      }
      elapsed = Math.max(0, elapsed - remaining);
      nest.progress = 0;
      if (nest.phase === 'empty') {
        nest.phase = 'egg';
      } else if (nest.phase === 'egg') {
        nest.phase = 'hatching';
      } else if (nest.playerOwned) {
        nest.phase = 'ready';
      } else {
        const baby = this.addDragon(nest, 'hatchling', tileMap, assets);
        nest.phase = 'empty';
        const young = nest.dragons.filter(dragon => dragon.role === 'hatchling' && nearby(nest, dragon));
        if (young.length >= 3) {
          const oldGuard = nest.dragons.find(dragon => dragon.role === 'guard');
          oldGuard.role = 'explorer';
          oldGuard.fsmState = 'idle';
          oldGuard.stateTimer = 0;
          const nextGuard = young.find(dragon => dragon !== baby);
          nextGuard.role = 'guard';
          nextGuard.fsmState = 'idle';
        }
      }
    }
  }

  blocksApproach(current, next) {
    for (const nest of this.nests.values()) {
      if (nest.playerOwned || !['egg', 'hatching'].includes(nest.phase)) continue;
      const distance = box => Math.hypot(box.x + box.w / 2 - nest.x - 32, box.y + box.h / 2 - nest.y - 35);
      const nextDistance = distance(next);
      if (nextDistance < 64 && nextDistance < distance(current)) return true;
    }
    return false;
  }

  removeRecruited(key) {
    const dragon = this.manager.wildDragons.get(key);
    if (!dragon?.incubator || dragon.role === 'guard') return;
    const nest = dragon.incubator;
    nest.dragons = nest.dragons.filter(member => member !== dragon);
    this.manager.wildDragons.delete(key);
    this.save(this.lastUpdate ?? Date.now());
  }

  collect(nest) {
    if (this.nests.get(nest.key) === nest && nest.phase === 'ready') {
      nest.phase = 'empty';
      nest.progress = 0;
      this.save(this.lastUpdate ?? Date.now());
    }
  }

  interact(key, inventory) {
    const nest = this.nests.get(key);
    if (!nest?.playerOwned) return { message: 'Este ninho selvagem choca o ovo automaticamente.' };
    if (nest.phase === 'ready') return { species: nest.species, nest };
    if (nest.phase === 'empty') {
      const egg = inventory.getEggs().find(item => item.speciesId === nest.species.id);
      if (!egg) return { message: 'Você precisa do ovo correspondente a esta incubadora.' };
      inventory.removeEgg(egg.id);
      nest.phase = 'egg';
      nest.progress = 0;
      this.save(this.lastUpdate ?? Date.now());
    }
    const remaining = Math.max(1, Math.ceil((1 - nest.progress) * 10));
    return { message: nest.phase === 'hatching' ? 'O ovo está chocando!' : `Ovo incubando · ${remaining} min restantes.` };
  }

  render(ctx, now) {
    for (const nest of this.nests.values()) {
      if (nest.phase === 'empty') continue;
      const phase = nest.phase === 'hatching' ? nest.progress : 0;
      const showDragon = nest.phase === 'ready' || (phase > 0.48 && Math.floor((phase - 0.48) * 17) % 2 === 1);
      ctx.save();
      const glow = Math.max(0, (phase - 0.32) / 0.68);
      if (glow > 0) {
        const halo = ctx.createRadialGradient(nest.x + 32, nest.y + 26, 4, nest.x + 32, nest.y + 26, 34);
        halo.addColorStop(0, `rgba(255,245,185,${0.65 * glow})`);
        halo.addColorStop(1, 'rgba(255,245,185,0)');
        ctx.fillStyle = halo;
        ctx.fillRect(nest.x - 2, nest.y - 8, 68, 68);
      }
      if (showDragon) {
        this.manager.renderWildDragonEntityBody(ctx, {
          x: nest.x, y: nest.y - 8, direction: 'south', animTimer: 0,
          catalog: nest.species, color: nest.species.color, secondaryColor: nest.species.secondaryColor
        });
      } else {
        ctx.translate(nest.x + 32, nest.y + 33);
        ctx.rotate(phase ? Math.sin(phase * 65) * 0.25 * (1 - phase) : Math.sin(now / 700) * 0.025);
        ctx.fillStyle = nest.color;
        ctx.strokeStyle = '#76472f';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, -6, 10, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.65)';
        ctx.beginPath();
        ctx.ellipse(-4, -12, 2.5, 4, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
