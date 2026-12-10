// DragonSkillVFX.js
// Manages KanaWorks SAKUGA VFX (Canvas2D) flipbook effects for all 10 dragons' skills.
// Credits: VFX: KanaWorks_AI (@KanaWorks_AI) - KanaWorks_AI VFX Asset License.

import { load } from './sakuga-player.js';
import { SakugaFx, loadShared } from './sakuga-fx.js';

const SAKUGA_ROOT = 'assets/vfx/sakuga';

/**
 * Mapping of dragon skill elements and skill types (attack, terrain, ultimate, dodge)
 * to KanaWorks SAKUGA VFX flipbook IDs.
 */
export const DRAGON_SKILL_VFX_MAP = {
  wind: {
    attack:   { path: 'wind/wind_slash_01/wind_slash_01.flipbook.json', size: 0.95, speed: 1.15 },
    terrain:  { path: 'wind/wind_impact_02/wind_impact_02.flipbook.json', size: 1.15, speed: 1.05 },
    ultimate: { path: 'wind/wind_vortex_02/wind_vortex_02.flipbook.json', size: 1.55, speed: 1.0, maxDuration: 2.2 },
    dodge:    { path: 'wind/wind_shield_01/wind_shield_01.flipbook.json', size: 0.9, speed: 1.2, maxDuration: 0.95 }
  },
  electric: {
    attack:   { path: 'thunder/thunder_slash_01/thunder_slash_01.flipbook.json', size: 0.95, speed: 1.2 },
    terrain:  { path: 'thunder/thunder_impact_03/thunder_impact_03.flipbook.json', size: 1.2, speed: 1.1 },
    ultimate: { path: 'thunder/thunder_strike_02/thunder_strike_02.flipbook.json', size: 1.55, speed: 1.05 },
    dodge:    { path: 'thunder/thunder_shield_01/thunder_shield_01.flipbook.json', size: 0.9, speed: 1.25, maxDuration: 0.9 }
  },
  solar: {
    attack:   { path: 'light/light_slash_01/light_slash_01.flipbook.json', size: 0.95, speed: 1.15, color: '#fbbf24' },
    terrain:  { path: 'light/light_column_01/light_column_01.flipbook.json', size: 1.15, speed: 1.05, color: '#f97316' },
    ultimate: { path: 'light/light_column_03/light_column_03.flipbook.json', size: 1.55, speed: 1.0, color: '#fbbf24' },
    dodge:    { path: 'light/light_shield_01/light_shield_01.flipbook.json', size: 0.9, speed: 1.2, color: '#fde047', maxDuration: 0.95 }
  },
  earth: {
    attack:   { path: 'rock/rock_slash_01/rock_slash_01.flipbook.json', size: 0.95, speed: 1.1 },
    terrain:  { path: 'rock/rock_column_01/rock_column_01.flipbook.json', size: 1.15, speed: 1.05 },
    ultimate: { path: 'rock/rock_impact_03/rock_impact_03.flipbook.json', size: 1.5, speed: 1.0 },
    dodge:    { path: 'rock/rock_shield_01/rock_shield_01.flipbook.json', size: 0.9, speed: 1.15, maxDuration: 0.95 }
  },
  fire: {
    attack:   { path: 'fire/fire_slash_01/fire_slash_01.flipbook.json', size: 0.95, speed: 1.15 },
    terrain:  { path: 'fire/fire_impact_01/fire_impact_01.flipbook.json', size: 1.2, speed: 1.05 },
    ultimate: { path: 'fire/fire_impact_03/fire_impact_03.flipbook.json', size: 1.55, speed: 1.0 },
    dodge:    { path: 'fire/fire_shield_01/fire_shield_01.flipbook.json', size: 0.9, speed: 1.2, maxDuration: 0.95 }
  },
  nature: {
    attack:   { path: 'poison/poison_slash_01/poison_slash_01.flipbook.json', size: 0.95, speed: 1.15 },
    terrain:  { path: 'wind/wind_impact_03/wind_impact_03.flipbook.json', size: 1.2, speed: 1.05 },
    ultimate: { path: 'wind/wind_vortex_03/wind_vortex_03.flipbook.json', size: 1.5, speed: 1.0, maxDuration: 2.0 },
    dodge:    { path: 'poison/poison_shield_01/poison_shield_01.flipbook.json', size: 0.9, speed: 1.2, maxDuration: 0.95 }
  },
  water: {
    attack:   { path: 'water/water_slash_01/water_slash_01.flipbook.json', size: 0.95, speed: 1.15 },
    terrain:  { path: 'water/water_impact_02/water_impact_02.flipbook.json', size: 1.2, speed: 1.05 },
    ultimate: { path: 'water/water_column_02/water_column_02.flipbook.json', size: 1.5, speed: 1.0 },
    dodge:    { path: 'water/water_shield_01/water_shield_01.flipbook.json', size: 0.9, speed: 1.2, maxDuration: 0.95 }
  },
  ice: {
    attack:   { path: 'ice/ice_slash_01/ice_slash_01.flipbook.json', size: 0.95, speed: 1.15 },
    terrain:  { path: 'ice/ice_impact_02/ice_impact_02.flipbook.json', size: 1.2, speed: 1.05 },
    ultimate: { path: 'ice/ice_impact_03/ice_impact_03.flipbook.json', size: 1.5, speed: 1.0 },
    dodge:    { path: 'ice/ice_shield_01/ice_shield_01.flipbook.json', size: 0.9, speed: 1.2, maxDuration: 0.95 }
  },
  shadow: {
    attack:   { path: 'dark/dark_slash_01/dark_slash_01.flipbook.json', size: 0.95, speed: 1.15 },
    terrain:  { path: 'dark/dark_impact_02/dark_impact_02.flipbook.json', size: 1.2, speed: 1.05 },
    ultimate: { path: 'dark/dark_impact_03/dark_impact_03.flipbook.json', size: 1.55, speed: 1.0 },
    dodge:    { path: 'dark/dark_shield_01/dark_shield_01.flipbook.json', size: 0.9, speed: 1.2, maxDuration: 0.95 }
  },
  stellar: {
    attack:   { path: 'light/light_impact_01/light_impact_01.flipbook.json', size: 0.95, speed: 1.15, color: '#a855f7' },
    terrain:  { path: 'light/light_column_02/light_column_02.flipbook.json', size: 1.2, speed: 1.05, color: '#38bdf8' },
    ultimate: { path: 'light/light_impact_03/light_impact_03.flipbook.json', size: 1.6, speed: 1.0, color: '#c084fc' },
    dodge:    { path: 'light/light_aura_01/light_aura_01.flipbook.json', size: 0.95, speed: 1.2, color: '#e879f9', maxDuration: 0.95 }
  }
};

export class DragonSkillVFX {
  constructor() {
    this.sharedPromise = null;
    this.shared = null;
    this.sourceCache = new Map();
    this.activeEffects = [];
    this.ppm = 48; // pixels per metre tuned for KidsLearnCode 40px tile scale
  }

  async ensureShared() {
    if (this.shared) return this.shared;
    if (!this.sharedPromise) {
      this.sharedPromise = loadShared(`${SAKUGA_ROOT}/_shared/`)
        .then((s) => {
          this.shared = s;
          return s;
        })
        .catch(() => null);
    }
    return this.sharedPromise;
  }

  async loadSource(relPath) {
    if (this.sourceCache.has(relPath)) {
      return this.sourceCache.get(relPath);
    }
    const url = `${SAKUGA_ROOT}/${relPath}`;
    const promise = load(url).catch((err) => {
      console.warn(`[DragonSkillVFX] Failed to load ${url}:`, err);
      this.sourceCache.delete(relPath);
      return null;
    });
    this.sourceCache.set(relPath, promise);
    return promise;
  }

  getRecipe(element, skillType) {
    const elKey = (element || 'wind').toLowerCase();
    const elMap = DRAGON_SKILL_VFX_MAP[elKey] || DRAGON_SKILL_VFX_MAP.wind;
    const typeKey = (skillType || 'attack').toLowerCase();
    return elMap[typeKey] || elMap.attack;
  }

  /**
   * Spawn a Sakuga VFX for a dragon skill cast.
   */
  spawnSkillEffect({ element, skillType, level = 1, emission, affectedTiles = [], dir = 'south', dragon = null }) {
    const recipe = this.getRecipe(element, skillType);
    if (!recipe) return;

    let fwdX = 0, fwdY = 1;
    let directionRad = Math.PI * 0.5;
    if (dir === 'north') { fwdX = 0; fwdY = -1; directionRad = -Math.PI * 0.5; }
    else if (dir === 'south') { fwdX = 0; fwdY = 1; directionRad = Math.PI * 0.5; }
    else if (dir === 'east') { fwdX = 1; fwdY = 0; directionRad = 0; }
    else if (dir === 'west') { fwdX = -1; fwdY = 0; directionRad = Math.PI; }

    const originX = emission ? (skillType === 'dodge' ? emission.dragonCenterX : emission.mouthX) : 0;
    const originY = emission ? (skillType === 'dodge' ? emission.dragonCenterY : emission.mouthY) : 0;

    // Level-based visual scaling (gentle growth from Lv.1 to Lv.100)
    const levelScale = 1 + Math.min(0.45, Math.max(0, level - 1) * 0.005);
    const baseSize = (recipe.size || 1.0) * levelScale;
    const flip = dir === 'west';

    // Determine spawn points based on skill type
    const spawns = [];
    if (skillType === 'dodge') {
      spawns.push({ x: originX, y: originY, size: baseSize, delay: 0 });
    } else if (skillType === 'attack') {
      const targetTile = affectedTiles.length > 0 ? affectedTiles[Math.min(1, affectedTiles.length - 1)] : null;
      const sx = targetTile ? targetTile.x : (originX + fwdX * 42);
      const sy = targetTile ? targetTile.y : (originY + fwdY * 42);
      spawns.push({ x: sx, y: sy, size: baseSize, delay: 0 });
    } else if (skillType === 'terrain') {
      if (affectedTiles.length > 0) {
        const mid = affectedTiles[Math.floor(affectedTiles.length / 2)];
        spawns.push({ x: mid.x, y: mid.y, size: baseSize, delay: 0 });
        if (affectedTiles.length >= 6) {
          const far = affectedTiles[affectedTiles.length - 1];
          spawns.push({ x: far.x, y: far.y, size: baseSize * 0.85, delay: 0.12 });
        }
      } else {
        spawns.push({ x: originX + fwdX * 56, y: originY + fwdY * 56, size: baseSize, delay: 0 });
      }
    } else {
      // ultimate
      if (affectedTiles.length > 0) {
        const mid = affectedTiles[Math.floor(affectedTiles.length / 2)];
        spawns.push({ x: mid.x, y: mid.y, size: baseSize, delay: 0 });
        if (affectedTiles.length >= 9) {
          const first = affectedTiles[0];
          const last = affectedTiles[affectedTiles.length - 1];
          spawns.push({ x: first.x, y: first.y, size: baseSize * 0.72, delay: 0.14 });
          spawns.push({ x: last.x, y: last.y, size: baseSize * 0.78, delay: 0.24 });
        }
      } else {
        spawns.push({ x: originX + fwdX * 72, y: originY + fwdY * 72, size: baseSize, delay: 0 });
      }
    }

    // Load assets asynchronously and enqueue active instances
    Promise.all([this.ensureShared(), this.loadSource(recipe.path)]).then(([shared, source]) => {
      if (!source) return;
      for (const sp of spawns) {
        const fx = new SakugaFx(source, shared, {
          size: sp.size,
          speed: recipe.speed || 1.0,
          color: recipe.color || null,
          direction: directionRad,
          flip,
          sound: false
        });
        fx.play();
        this.activeEffects.push({
          fx,
          x: sp.x,
          y: sp.y,
          delay: sp.delay,
          elapsed: 0,
          maxDuration: recipe.maxDuration || null
        });
      }
    });
  }

  update(dt) {
    for (let i = this.activeEffects.length - 1; i >= 0; i--) {
      const item = this.activeEffects[i];
      if (item.delay > 0) {
        item.delay -= dt;
        continue;
      }
      item.elapsed += dt;
      item.fx.update(dt);
      const expiredByCap = item.maxDuration !== null && item.elapsed >= item.maxDuration;
      if (item.fx.done || expiredByCap) {
        this.activeEffects.splice(i, 1);
      }
    }
  }

  render(ctx) {
    if (this.activeEffects.length === 0) return;
    for (const item of this.activeEffects) {
      if (item.delay > 0) continue;
      ctx.save();
      if (item.maxDuration !== null && item.elapsed > item.maxDuration * 0.75) {
        const remain = Math.max(0, (item.maxDuration - item.elapsed) / (item.maxDuration * 0.25));
        ctx.globalAlpha = remain;
      }
      item.fx.draw(ctx, item.x, item.y, this.ppm);
      ctx.restore();
    }
  }
}
