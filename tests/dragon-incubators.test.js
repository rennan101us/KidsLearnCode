import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AssetLoader } from '../src/engine/AssetLoader.js';
import { DragonManager } from '../src/engine/DragonManager.js';
import { moveWildDragon } from '../src/engine/DragonIncubators.js';
import { TileMap } from '../src/engine/TileMap.js';

const minute = 60_000;
const hatchAnimation = 2700;
globalThis.Image = class {};
globalThis.document = { createElement: () => ({ getContext: () => null }) };
const storage = new Map();
globalThis.localStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value)
};

function setup(key) {
  const manager = new DragonManager();
  manager.mode = 'none';
  const assets = new AssetLoader();
  const map = new TileMap();
  map.setTile('decor', 0, 0, 'struct_dragon_nest_frost');
  map.setTile('decor', 30, 0, 'struct_egg_incubator');
  const player = { x: 8000, y: 8000 };
  const update = now => manager.incubators.update(map, assets, key, now, player);
  manager.syncWildDragonsFromMap(map);
  assert.equal(manager.wildDragons.size, 0);
  update(0);
  const wild = manager.incubators.nests.get('decor:0,0:struct_dragon_nest_frost');
  const owned = manager.incubators.nests.get('decor:30,0:struct_egg_incubator');
  assert.equal(wild.species.id, 'dragon_water_frost');
  return { manager, assets, map, update, wild, owned };
}

test('preserves respawn progress across the ten-tile boundary, then hatches facing south', () => {
  const { update, wild } = setup('rate');
  const guard = wild.dragons[0];
  guard.x = 641;
  guard.y = 0;
  update(0);
  update(15 * minute);
  assert.equal(wild.progress, 0.5);
  guard.x = 640;
  update(15 * minute);
  update(17.5 * minute);
  assert.equal(wild.phase, 'egg');
  update(27.5 * minute - 1);
  assert.equal(wild.phase, 'egg');
  update(27.5 * minute);
  assert.equal(wild.phase, 'hatching');
  update(27.5 * minute + hatchAnimation);
  assert.equal(wild.phase, 'empty');
  assert.equal(wild.dragons[1].role, 'hatchling');
  assert.equal(wild.dragons[1].direction, 'south');
  assert.equal(wild.dragons[1].tileId, 'dragon_water_frost');
});

test('uses the slow wild rate while closed and pauses the player timer across reloads', () => {
  const key = 'offline';
  const { manager, assets, map, update, wild, owned } = setup(key);
  const inventory = {
    getEggs: () => [{ id: 'solar', speciesId: 'dragon_fly_solar' }],
    removeEgg: id => assert.equal(id, 'solar')
  };
  manager.incubators.interact(owned.key, inventory);
  update(minute);
  assert.equal(wild.progress, 0.2);
  assert.equal(owned.progress, 0.1);
  manager.incubators.suspend();

  const returning = new DragonManager();
  returning.mode = 'none';
  returning.incubators.update(map, assets, key, 36 * minute, { x: 8000, y: 8000 });
  const returnedWild = returning.incubators.nests.get(wild.key);
  const returnedOwned = returning.incubators.nests.get(owned.key);
  assert.equal(returnedWild.dragons.filter(d => d.role === 'hatchling').length, 1);
  assert.equal(returnedWild.phase, 'empty');
  assert.equal(returnedOwned.phase, 'egg');
  assert.equal(returnedOwned.progress, 0.1);
  returning.syncWildDragonsFromMap(map);
  assert.equal(returning.wildDragons.size, 2);
});

test('promotes a hatchling after three births and starts the next respawn', () => {
  const { manager, update, wild } = setup('promotion');
  const oldGuard = wild.dragons[0];
  const cycle = 15 * minute + hatchAnimation;
  update(3 * cycle);
  assert.equal(oldGuard.role, 'explorer');
  assert.equal(wild.dragons.filter(d => d.role === 'guard').length, 1);
  assert.equal(wild.dragons.filter(d => d.role === 'hatchling').length, 2);
  update(3 * cycle + 5 * minute);
  assert.equal(wild.phase, 'egg');
  assert.equal(manager.wildDragons.size, 4);
});

test('guard skills hit at overlap and explorers stop at real map colliders', () => {
  const { manager, map, assets, wild } = setup('guard');
  const guard = wild.dragons[0];
  const player = { x: guard.x + 8, y: guard.y + 8 };
  wild.phase = 'egg';
  manager.updateWildDragons(0.016, player, map, assets);
  assert.ok(guard.attackCooldown > 0);
  assert.equal(manager.damageNumbers.length, 1);
  assert.ok(manager.combatParticles.length > 0);

  map.setTile('colliders', 1, 0, 'invisible-collider-left');
  const explorer = { x: 20, y: 0, incubator: wild };
  moveWildDragon(explorer, 5, 0, map, assets);
  assert.equal(explorer.x, 20);
});
