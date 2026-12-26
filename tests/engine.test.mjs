import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { storyHeroAvatar, siblingLetter } from '../src/engine/StoryHeroes.js';
import { InventorySystem } from '../src/engine/InventorySystem.js';
import { CraftingSystem } from '../src/engine/CraftingSystem.js';
import { UndoRedoManager } from '../src/engine/UndoRedoManager.js';
import { FeatureUnlockManager, FEATURE_MILESTONES } from '../src/engine/FeatureUnlockManager.js';
import {
  StoryProgressionManager,
  CODE_CRYSTALS,
  HERO_SIDE_QUESTS,
} from '../src/engine/StoryProgressionManager.js';
import {
  DRAGON_CATALOG,
  getDragonSpriteLayout,
  getDragonMountLayout,
  ISLAND_COMBAT_TIERS,
  computeBalancedWildLevel,
} from '../src/engine/DragonManager.js';
import { LuaDragonPuzzleManager } from '../src/engine/LuaDragonPuzzleManager.js';
import { BlocklyLuaSystem, LUA_LESSONS } from '../src/engine/BlocklyLuaSystem.js';
import { ScratchBlockEngine } from '../src/engine/ScratchBlockEngine.js';
import { EclipseWorldFX } from '../src/engine/EclipseWorldFX.js';
import { FarmingSystem } from '../src/engine/FarmingSystem.js';
import { FarmLuaAutomationUI } from '../src/ui/FarmLuaAutomationUI.js';
import {
  getStoryBeatDialogue,
  getReactiveMasterGreeting,
  HERO_SIDE_QUEST_DIALOGUES,
} from '../src/engine/StoryNarrativeScript.js';
import { getMobileDialogueCameraFraming, SPEAKER_BODY } from '../src/engine/DialogueAndChatSystem.js';
import { pointInRects, roundedRectPath, spotlightPath } from '../src/engine/TutorialSpotlight.js';
import { NPCManager, NPCEntity } from '../src/engine/NPCManager.js';
import { centeredHoverTile } from '../src/engine/TileMap.js';
import { TutorialManager } from '../src/engine/TutorialManager.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

// ============================================================================
// 1. InventorySystem
// ============================================================================
test('InventorySystem: adds, stacks, consolidates, separates quest items, and removes items', () => {
  const inv = new InventorySystem();
  assert.equal(inv.getItems().length, 0);

  let notifyCount = 0;
  inv.listeners.push(() => { notifyCount++; });

  const r1 = inv.addItem('wood_log', 3, { name: 'Tora', category: 'resource' });
  assert.equal(r1.success, true);
  assert.equal(r1.isNew, true);
  assert.equal(inv.getItemCount('wood_log'), 3);

  // Adding same item stacks onto existing slot
  const r2 = inv.addItem('wood_log', 2);
  assert.equal(r2.isNew, false);
  assert.equal(inv.getItemCount('wood_log'), 5);
  assert.equal(inv.getItems().length, 1);

  // Instance-timestamped IDs consolidate cleanly
  inv.addItem('crate_1733142000000', 1);
  inv.addItem('crate_1733142009999', 2);
  assert.equal(inv.getItems().length, 2);

  // Quest items are separated from regular pocket slots
  inv.addItem('crystal_code_harmony', 1, { name: 'Cristal da Harmonia' });
  assert.equal(inv.getQuestItems().length, 1);
  assert.equal(inv.getRegularItems().length, 2);
  assert.equal(inv.getPocketSlots(20).length, 20);

  // Partial and full removal
  assert.equal(inv.hasItem('wood_log', 5), true);
  assert.equal(inv.removeItem('wood_log', 2), true);
  assert.equal(inv.getItemCount('wood_log'), 3);
  assert.equal(inv.removeItem('wood_log', 3), true);
  assert.equal(inv.getItemCount('wood_log'), 0);
  assert.equal(inv.removeItem('non_existent', 1), false);
  assert.ok(notifyCount > 0);
});

test('InventorySystem: warms dragon eggs up to hatching threshold', () => {
  const inv = new InventorySystem();
  inv.eggs.push({ id: 'egg_1', name: 'Ovo Solar', warmth: 50, maxWarmth: 100 });

  const notFound = inv.warmEgg('egg_missing', 25);
  assert.equal(notFound.success, false);

  const step1 = inv.warmEgg('egg_1', 25);
  assert.equal(step1.success, true);
  assert.equal(Boolean(step1.hatched), false);
  assert.equal(inv.eggs[0].warmth, 75);

  const step2 = inv.warmEgg('egg_1', 40);
  assert.equal(step2.success, true);
  assert.equal(step2.hatched, true);
  assert.equal(inv.eggs[0].warmth, 100);
});

// ============================================================================
// 2. CraftingSystem
// ============================================================================
test('CraftingSystem: validates materials, crafts items, deducts resources, and refunds', () => {
  const inv = new InventorySystem();
  const crafting = new CraftingSystem(inv);

  // Unknown recipe
  const bad = crafting.craftItem('recipe_does_not_exist');
  assert.equal(bad.success, false);

  // Insufficient materials
  const noMats = crafting.craftItem('prop_wood_stump');
  assert.equal(noMats.success, false);

  // Add enough wood_log (prop_wood_stump requires 2)
  inv.addItem('wood_log', 5);
  let craftedAnimMs = 0;
  let poofPos = null;
  const mockPlayer = {
    x: 128,
    y: 256,
    startCraftAnimation(ms) { craftedAnimMs = ms; },
  };

  const ok = crafting.craftItem('prop_wood_stump', mockPlayer, (pos) => { poofPos = pos; });
  assert.equal(ok.success, true);
  assert.equal(ok.item.id, 'prop_wood_stump');
  assert.equal(inv.getItemCount('wood_log'), 3);
  assert.equal(craftedAnimMs, 1800);
  assert.deepEqual(poofPos, { x: 128, y: 256 });

  // Refund restores exact materials
  crafting.refundMaterials(ok.item);
  assert.equal(inv.getItemCount('wood_log'), 5);

  // Unlocking a locked recipe
  assert.equal(crafting.isRecipeUnlocked('struct_lantern_post'), false);
  crafting.unlockRecipe('struct_lantern_post');
  assert.equal(crafting.isRecipeUnlocked('struct_lantern_post'), true);
});

test('CraftingSystem: all recipes have unique IDs and valid positive material requirements', () => {
  const crafting = new CraftingSystem(new InventorySystem());
  const recipes = crafting.getRecipes();
  assert.ok(recipes.length > 0);

  const ids = new Set();
  for (const r of recipes) {
    assert.ok(r.id && typeof r.id === 'string');
    assert.equal(ids.has(r.id), false, `Duplicate recipe id: ${r.id}`);
    ids.add(r.id);
    assert.ok(Array.isArray(r.materials) && r.materials.length > 0, `Recipe ${r.id} has no materials`);
    for (const m of r.materials) {
      assert.ok(m.item && typeof m.item === 'string');
      assert.ok(Number.isInteger(m.count) && m.count > 0, `Invalid material count in ${r.id}`);
    }
  }
});

// ============================================================================
// 3. UndoRedoManager
// ============================================================================
test('UndoRedoManager: records states, undoes/redoes, truncates branch, and caps at 50', () => {
  let state = { tiles: ['a'] };
  const mockMap = {
    toJSON: () => structuredClone(state),
    fromJSON: (snap) => { state = structuredClone(snap); },
  };

  const restored = [];
  const mgr = new UndoRedoManager(mockMap, (snap) => restored.push(snap));

  assert.equal(mgr.canUndo(), false);
  assert.equal(mgr.canRedo(), false);

  // Duplicate state should not push a new history entry
  mgr.recordState();
  assert.equal(mgr.history.length, 1);

  state = { tiles: ['a', 'b'] };
  mgr.recordState();
  state = { tiles: ['a', 'b', 'c'] };
  mgr.recordState();

  assert.equal(mgr.canUndo(), true);
  assert.equal(mgr.undo(), true);
  assert.deepEqual(state, { tiles: ['a', 'b'] });
  assert.equal(mgr.canRedo(), true);

  // Recording a new state after undo truncates the redo branch
  state = { tiles: ['a', 'b', 'd'] };
  mgr.recordState();
  assert.equal(mgr.canRedo(), false);

  // Cap at maxHistory (50)
  for (let i = 0; i < 60; i++) {
    state = { tiles: [`step_${i}`] };
    mgr.recordState();
  }
  assert.equal(mgr.history.length, 50);

  mgr.reset();
  assert.equal(mgr.history.length, 1);
  assert.equal(mgr.canUndo(), false);
  assert.ok(restored.length >= 1);
});

// ============================================================================
// 4. FeatureUnlockManager
// ============================================================================
test('FeatureUnlockManager: progressive lesson unlocks, legacy sync, and state import/export', () => {
  const callbacks = [];
  const fum = new FeatureUnlockManager({
    onUnlock: (id, meta) => callbacks.push({ id, name: meta.name }),
  });

  assert.equal(fum.isUnlocked('backpack'), false);

  const newly = fum.onLessonCompleted('bambu_01_chair');
  assert.equal(newly.length, 1);
  assert.equal(newly[0].id, 'backpack');
  assert.equal(fum.isUnlocked('backpack'), true);
  assert.equal(callbacks.length, 1);

  // Completing same lesson again is idempotent
  assert.equal(fum.onLessonCompleted('bambu_01_chair').length, 0);

  // Legacy save sync unlocks crafting when player already has gold
  const inv = new InventorySystem();
  inv.addItem('wood_log', 1);
  fum.syncFromProgress({ completedLessons: new Set(), playerGold: 50 }, inv, { getParty: () => [{ id: 'd1' }] }, true);
  assert.equal(fum.isUnlocked('crafting'), true);
  assert.equal(fum.isUnlocked('dragons'), true);

  // Roundtrip export/import
  const exported = fum.exportState();
  const fum2 = new FeatureUnlockManager();
  fum2.importState(exported);
  assert.deepEqual(fum2.exportState().sort(), exported.sort());

  fum2.unlockAll(true);
  assert.equal(fum2.exportState().length, FEATURE_MILESTONES.length);
});

// ============================================================================
// 5. StoryProgressionManager
// ============================================================================
test('StoryProgressionManager: crystal lifecycle, Takuna climax, Astra awakening, and side quests', () => {
  const story = new StoryProgressionManager();

  // Cannot insert crystal before collecting it
  assert.equal(story.insertCrystal('crystal_code_harmony'), false);
  assert.equal(story.grantCrystal('invalid_crystal'), false);

  for (const c of CODE_CRYSTALS) {
    assert.equal(story.grantCrystal(c.id), true);
    assert.equal(story.grantCrystal(c.id), false); // no double grant
    assert.equal(story.insertCrystal(c.id), true);
  }

  assert.equal(story.canTriggerTakunaClimax(), true);
  assert.equal(story.takunaEclipseActive, true);

  let adoptedDragonId = null;
  const climax = story.completeTakunaClimax({
    adoptHatchedDragon: (id) => {
      adoptedDragonId = id;
      return { id };
    },
  });

  assert.equal(climax.success, true);
  assert.equal(adoptedDragonId, 'dragon_mythic_lua');
  assert.equal(story.astraAwakened, true);
  assert.equal(story.takunaEclipseActive, false);
  assert.equal(story.completeTakunaClimax().alreadyCompleted, true);

  // Verify Side Quest predicates
  const inv = new InventorySystem();
  const ragnarQuest = HERO_SIDE_QUESTS.find((q) => q.id === 'sq_ragnar_volcanic_ore');
  assert.equal(ragnarQuest.checkComplete({ inventorySystem: inv }), false);
  inv.addItem('iron_ore', 3);
  assert.equal(ragnarQuest.checkComplete({ inventorySystem: inv }), true);

  const lunaQuest = HERO_SIDE_QUESTS.find((q) => q.id === 'sq_luna_eclipse_lore');
  assert.equal(lunaQuest.checkComplete({ storyManager: story }), true);
});

// ============================================================================
// 6. Dragon Catalog & Sprite Layouts
// ============================================================================
test('DragonManager: all 10 catalog dragons have valid skills, layouts, and existing assets', () => {
  assert.equal(DRAGON_CATALOG.length, 10, 'Expected 10 official dragons in DRAGON_CATALOG');

  const ids = new Set();
  for (const d of DRAGON_CATALOG) {
    assert.equal(ids.has(d.id), false, `Duplicate dragon id: ${d.id}`);
    ids.add(d.id);
    assert.ok(Array.isArray(d.skills) && d.skills.length === 4, `Dragon ${d.id} must have 4 skills`);

    if (d.iconPath) {
      assert.ok(fs.existsSync(path.join(ROOT, d.iconPath)), `Missing dragon iconPath: ${d.iconPath}`);
    }
    if (d.image) {
      assert.ok(fs.existsSync(path.join(ROOT, d.image)), `Missing dragon image: ${d.image}`);
    }

    for (const dir of ['north', 'south', 'east', 'west']) {
      const spriteLayout = getDragonSpriteLayout(d.id, dir, false);
      assert.ok(Number.isFinite(spriteLayout.width) && spriteLayout.width > 0);
      assert.ok(Number.isFinite(spriteLayout.height) && spriteLayout.height > 0);

      const mountLayout = getDragonMountLayout(d.id, dir);
      assert.ok(Number.isFinite(mountLayout.x) && Number.isFinite(mountLayout.y));
    }
  }
});

// ============================================================================
// 7. LuaDragonPuzzleManager on Real World Map
// ============================================================================
test('LuaDragonPuzzleManager: scans defaultWorldMap.json and detects elemental island puzzles', () => {
  const rawMap = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/defaultWorldMap.json'), 'utf8'));
  const mockTileMap = {
    tileSize: rawMap.tileSize || 64,
    layers: {
      ground: new Map(Object.entries(rawMap.layers.ground || {})),
      decor: new Map(Object.entries(rawMap.layers.decor || {})),
      solid: new Map(Object.entries(rawMap.layers.solid || {})),
      characters: new Map(Object.entries(rawMap.layers.characters || {})),
      overhead: new Map(Object.entries(rawMap.layers.overhead || {})),
      colliders: new Map(Object.entries(rawMap.layers.colliders || {})),
    },
  };

  const puzzleManager = new LuaDragonPuzzleManager(null);
  puzzleManager.scanPuzzles(mockTileMap);

  assert.ok(puzzleManager.puzzles.length > 0, 'Expected puzzles to be discovered on defaultWorldMap.json');

  const byType = puzzleManager.puzzles.reduce((acc, p) => {
    acc[p.type] = (acc[p.type] || 0) + 1;
    return acc;
  }, {});

  assert.ok((byType.ice || 0) >= 7, `Expected >= 7 ice puzzles, found: ${JSON.stringify(byType)}`);
  assert.ok((byType.volcano || 0) >= 7, `Expected >= 7 volcanic puzzles, found: ${JSON.stringify(byType)}`);
  assert.ok((byType.storm || 0) >= 4, `Expected >= 4 storm puzzles, found: ${JSON.stringify(byType)}`);
});

// ============================================================================
// 8. Act/Island Progression, Master Gating, Ferry Unlocks & Legacy Migration
// ============================================================================
test('StoryProgressionManager: Act 1 pacing, island gating, master availability, and legacy save compatibility', () => {
  const story = new StoryProgressionManager();
  const blockly = { completedLessons: new Set() };
  const dragonMgr = { getParty: () => [] };

  // Brand new player: only Bambu is unlocked; Glacial/Volcano/Storm are locked
  assert.equal(story.canInteractWithMaster('npc_monkey_builder', blockly, dragonMgr).allowed, true);
  assert.equal(story.canInteractWithMaster('npc_turtle_elder', blockly, dragonMgr).allowed, false);
  assert.equal(story.canInteractWithMaster('npc_rabbit_farmer', blockly, dragonMgr).allowed, false);
  assert.equal(story.canInteractWithMaster('npc_penguin_angler', blockly, dragonMgr).allowed, false);
  assert.equal(story.isIslandUnlocked('ilha_lua', { blocklySystem: blockly, dragonManager: dragonMgr }).unlocked, true);
  assert.equal(story.isIslandUnlocked('ilha_glacial', { blocklySystem: blockly, dragonManager: dragonMgr }).unlocked, false);

  // After Bambu 1-2: Mestre Casco unlocks to grant Sylva (dragon_land_forest)
  blockly.completedLessons.add('bambu_01_chair');
  blockly.completedLessons.add('bambu_02_table');
  assert.equal(story.canInteractWithMaster('npc_turtle_elder', blockly, dragonMgr).allowed, true);
  assert.equal(story.canInteractWithMaster('npc_rabbit_farmer', blockly, dragonMgr).allowed, false);

  // After Mestre Casco 1: Flora, Cromos, and Barnabé unlock in parallel on Ilha Lua
  blockly.completedLessons.add('casco_01_incubator');
  const dragonMgrWithSylva = { getParty: () => [{ id: 'dragon_land_forest' }] };
  assert.equal(story.canInteractWithMaster('npc_rabbit_farmer', blockly, dragonMgrWithSylva).allowed, true);
  assert.equal(story.canInteractWithMaster('npc_chameleon_magician', blockly, dragonMgrWithSylva).allowed, true);
  assert.equal(story.canInteractWithMaster('npc_alligator_ferryman', blockly, dragonMgrWithSylva).allowed, true);
  assert.equal(story.isIslandUnlocked('ilha_glacial', { blocklySystem: blockly, dragonManager: dragonMgrWithSylva }).unlocked, false);

  // After Flora 1 + Cromos 1, the pier mission completes Act 1 and unlocks Glacial.
  blockly.completedLessons.add('flora_01_energy_berry');
  blockly.completedLessons.add('cromos_01_dirt_track');
  assert.equal(story.isAct1Ready(blockly, dragonMgrWithSylva).ready, false);
  blockly.completedLessons.add('barnabe_03_bridge_h');
  assert.equal(story.isAct1Ready(blockly, dragonMgrWithSylva).ready, true);
  assert.equal(story.isIslandUnlocked('ilha_glacial', { blocklySystem: blockly, dragonManager: dragonMgrWithSylva }).unlocked, true);
  assert.equal(story.canInteractWithMaster('npc_penguin_angler', blockly, dragonMgrWithSylva).allowed, true);
  assert.equal(story.isIslandUnlocked('ilha_vulcanica', { blocklySystem: blockly, dragonManager: dragonMgrWithSylva }).unlocked, false);

  // After Ice Crystal: Ilha Vulcânica + Brutus & Arquimedes unlock
  story.grantCrystal('crystal_code_ice');
  assert.equal(story.isIslandUnlocked('ilha_vulcanica', { blocklySystem: blockly, dragonManager: dragonMgrWithSylva }).unlocked, true);
  assert.equal(story.canInteractWithMaster('npc_bull_blacksmith', blockly, dragonMgrWithSylva).allowed, true);
  assert.equal(story.canInteractWithMaster('npc_owl_professor', blockly, dragonMgrWithSylva).allowed, true);
  assert.equal(story.isIslandUnlocked('ilha_tempestade', { blocklySystem: blockly, dragonManager: dragonMgrWithSylva }).unlocked, false);

  // After Magma Crystal: Ilha Tempestuosa + Kai unlock
  story.grantCrystal('crystal_code_magma');
  assert.equal(story.isIslandUnlocked('ilha_tempestade', { blocklySystem: blockly, dragonManager: dragonMgrWithSylva }).unlocked, true);
  assert.equal(story.canInteractWithMaster('npc_shark_surfer', blockly, dragonMgrWithSylva).allowed, true);

  // Legacy save compatibility: player with crystal_code_ice but empty lesson set stays unlocked
  const legacyStory = new StoryProgressionManager();
  legacyStory.grantCrystal('crystal_code_ice');
  const emptyBlockly = { completedLessons: new Set() };
  assert.equal(legacyStory.isAct1Ready(emptyBlockly, dragonMgr).ready, true);
  assert.equal(legacyStory.isIslandUnlocked('ilha_glacial', { blocklySystem: emptyBlockly }).unlocked, true);
  assert.equal(legacyStory.isIslandUnlocked('ilha_vulcanica', { blocklySystem: emptyBlockly }).unlocked, true);

  // Whale sprite asset must exist on disk
  assert.ok(
    fs.existsSync(path.join(ROOT, 'assets/ilha-lua/cenario/ocean_guardian_whale.png')),
    'Missing generated ocean_guardian_whale.png sprite'
  );
});

test('Barnabé: a missão constrói o cais no lugar original e o Baleio navega apenas em água livre', async () => {
  const { TileMap } = await import('../src/engine/TileMap.js');
  const { LiveLuaWorldExecutor } = await import('../src/engine/LiveLuaWorldExecutor.js');
  const { hasLuaPier, nearestDock, findFerryRoute, sampleFerryRoute, isFerryWater } = await import('../src/engine/WhaleDock.js');
  const world = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/defaultWorldMap.json')));
  const map = Object.create(TileMap.prototype);
  map.tileSize = world.tileSize;
  map.layers = Object.fromEntries(Object.entries(world.layers).map(([name, cells]) => [name, new Map(Object.entries(cells))]));
  assert.equal(hasLuaPier(map), false);
  assert.equal(nearestDock(map, { x: 28 * 64, y: 0 }), null);
  const glacial = nearestDock(map, { x: 32 * 64, y: 53 * 64 });
  const luaArrival = nearestDock(map, { x: 28 * 64, y: 0 }, false);
  assert.ok(findFerryRoute(map, glacial, luaArrival), 'O jogador deve poder voltar para a Ilha Lua antes da construção do cais.');
  const lesson = LUA_LESSONS.find(item => item.id === 'barnabe_03_bridge_h');
  assert.equal(lesson.unlockedAssetId, 'struct_wooden_pier');
  const savedOverworld = { layers: { decor: {} } };
  const executor = new LiveLuaWorldExecutor();
  executor.executeForLesson(lesson.id, { tileMap: map, overworldJSON: savedOverworld, player: { x: 0, y: 0 } });
  assert.equal(hasLuaPier(map, savedOverworld), true);
  assert.equal(hasLuaPier(map), false);
  const result = executor.executeForLesson(lesson.id, { tileMap: map, player: { x: 0, y: 0 } });
  assert.equal(result.triggered, true);
  assert.equal(hasLuaPier(map), true);
  assert.deepEqual([map.getTile('decor', 29, -1).rootX, map.getTile('decor', 29, -1).rootY], [29, -1]);

  const positions = [[28, 0], [32, 53], [-36, -2], [99, 0]];
  const docks = positions.map(([tx, ty]) => nearestDock(map, { x: tx * 64, y: ty * 64 }));
  assert.ok(docks.every(Boolean));
  for (let from = 0; from < docks.length; from++) {
    for (let to = from + 1; to < docks.length; to++) {
      const pair = [docks[from], docks[to]];
      const route = findFerryRoute(map, ...pair);
      assert.ok(route, `Sem rota marítima entre ${from} e ${to}`);
      for (let step = 0; step <= 500; step++) {
        const point = sampleFerryRoute(route, step / 500);
        assert.ok(isFerryWater(map, point.x, point.y, pair, 3.3 * map.tileSize), `Rota ${from}-${to} encosta em terra ou objeto`);
      }
    }
  }
  const start = docks[0];
  map.setTile('decor', Math.floor(start.cx / 64), Math.floor(start.cy / 64), 'tile_decor_flower_grass');
  assert.equal(isFerryWater(map, start.cx, start.cy, [start]), false);
});

test('Pingo: a antiga missão da cachoeira constrói o poço nas quatro células originais da vila glacial', async () => {
  const { TileMap } = await import('../src/engine/TileMap.js');
  const { LiveLuaWorldExecutor } = await import('../src/engine/LiveLuaWorldExecutor.js');
  const { GLACIAL_WELL, GLACIAL_WELL_LESSON_ID, hasFixedStructure } = await import('../src/engine/FixedWorldStructures.js');
  const world = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/defaultWorldMap.json')));
  const map = Object.create(TileMap.prototype);
  map.tileSize = world.tileSize;
  map.layers = Object.fromEntries(Object.entries(world.layers).map(([name, cells]) => [name, new Map(Object.entries(cells))]));
  assert.equal(hasFixedStructure(map, GLACIAL_WELL), false);
  assert.equal(map.getTile('solid', 105, -7).tileId, 'struct_water_well');
  const lesson = LUA_LESSONS.find(item => item.id === GLACIAL_WELL_LESSON_ID);
  assert.equal(lesson.unlockedAssetId, GLACIAL_WELL.tileId);
  const executor = new LiveLuaWorldExecutor();
  const savedOverworld = { layers: { solid: {} } };
  const player = { x: 0, y: 0, direction: 'east' };
  executor.executeForLesson(lesson.id, { tileMap: map, overworldJSON: savedOverworld, player });
  assert.equal(hasFixedStructure(map, GLACIAL_WELL, savedOverworld), true);
  assert.equal(hasFixedStructure(map, GLACIAL_WELL), false);
  const result = executor.executeForLesson(lesson.id, { tileMap: map, player });
  assert.equal(result.triggered, true);
  assert.equal(hasFixedStructure(map, GLACIAL_WELL), true);
  for (const [tx, ty] of [[46, 58], [47, 58], [46, 59], [47, 59]]) {
    const cell = map.getTile('solid', tx, ty);
    assert.equal(cell.tileId, 'struct_water_well');
    assert.deepEqual([cell.rootX, cell.rootY], [46, 58]);
  }
  assert.equal(map.getTile('solid', 46, 58).collider, undefined);
});

// ============================================================================
// 9. Linear Narrative Script, Reactive Greetings & Hero Side Quest Dialogues
// ============================================================================
test('StoryNarrativeScript: all campaign beats, reactive greetings, side quest scripts, and seenStoryBeats persistence', () => {
  const requiredBeats = [
    'prologue_eclipse',
    'beat_sylva_awakened',
    'beat_act1_ready',
    'beat_crystal_ice',
    'beat_crystal_magma',
    'beat_crystal_thunder',
    'beat_crystal_harmony',
    'beat_takuna_climax',
  ];
  for (const id of requiredBeats) {
    const beat = getStoryBeatDialogue(id, 'Lia');
    assert.ok(beat, `Missing story beat: ${id}`);
    assert.ok(Array.isArray(beat.pages) && beat.pages.length >= 3, `Beat ${id} should have >= 3 pages`);
    assert.ok(beat.pages.some((p) => p.includes('Lia')), `Beat ${id} should personalize player name`);
  }

  // Every HERO_SIDE_QUEST must have full narrative dialogue (intro, complete, after)
  for (const sq of HERO_SIDE_QUESTS) {
    const script = HERO_SIDE_QUEST_DIALOGUES[sq.id];
    assert.ok(script, `Missing side quest narrative dialogue for ${sq.id}`);
    assert.ok(Array.isArray(script.intro) && script.intro.length >= 2);
    assert.ok(Array.isArray(script.complete) && script.complete.length >= 2);
    assert.ok(typeof script.after === 'string' && script.after.length > 10);
  }

  // Reactive greetings evolve with crystals and Astra awakening
  const story = new StoryProgressionManager();
  assert.equal(getReactiveMasterGreeting('npc_monkey_builder', story), null);
  story.grantCrystal('crystal_code_ice');
  const midGreeting = getReactiveMasterGreeting('npc_monkey_builder', story);
  assert.ok(midGreeting && midGreeting.includes('outras ilhas'));

  story.grantCrystal('crystal_code_magma');
  story.grantCrystal('crystal_code_thunder');
  const terranGreeting = getReactiveMasterGreeting('npc_turtle_elder', story);
  assert.ok(terranGreeting && terranGreeting.includes('Terran'));

  story.astraAwakened = true;
  const postGreeting = getReactiveMasterGreeting('npc_owl_professor', story);
  assert.ok(postGreeting && postGreeting.includes('Takuna'));

  // Persistence of seenStoryBeats
  assert.equal(story.hasSeenStoryBeat('prologue_eclipse'), false);
  assert.equal(story.markStoryBeatSeen('prologue_eclipse'), true);
  assert.equal(story.markStoryBeatSeen('prologue_eclipse'), false);
  const exported = story.exportState();
  const story2 = new StoryProgressionManager();
  story2.importState(exported);
  assert.equal(story2.hasSeenStoryBeat('prologue_eclipse'), true);
});

// ============================================================================
// 10. Authentic Lua Curriculum, Strict Loop/If Validation & Distractors
// ============================================================================
test('BlocklyLuaSystem & ScratchBlockEngine: all 41 lessons use authentic Lua and strict loop/conditional validation', () => {
  const sys = new BlocklyLuaSystem();
  const scratch = new ScratchBlockEngine();

  // 1. Every lesson in LUA_LESSONS must use authentic Lua (no Portugol keywords) and pass runScript()
  for (const lesson of LUA_LESSONS) {
    assert.ok(lesson.starterLua && lesson.starterLua.trim().length > 0, `Empty starterLua in ${lesson.id}`);
    const codeWithoutComments = lesson.starterLua.replace(/--.*$/gm, '');
    assert.equal(/\b(se|entao|senao|para|faca|funcao|retornar|fim)\b/.test(codeWithoutComments), false, `Found Portugol keyword in ${lesson.id}: ${codeWithoutComments}`);

    sys.setLesson(lesson.id);
    const res = sys.runScript(lesson.starterLua);
    assert.equal(res.success, true, `Lesson ${lesson.id} failed starterLua execution: ${res.message}`);

    const derived = scratch.deriveLessonBlocks(lesson);
    assert.ok(derived.length > 0, `No blocks derived for ${lesson.id}`);
    assert.equal(/\b(Definir |Para i =|Se .+ Ent[ãa]o|Fun[çc][ãa]o )/.test(lesson.description || ''), false, `Found Portuguese block keyword in description of ${lesson.id}: ${lesson.description}`);
    for (const blk of derived) {
      assert.equal(/^(Definir |Se |Repetir \(|Para |Retornar |Executar |Imprimir )/.test(blk.label || ''), false, `Found Portuguese block label in ${lesson.id}: ${blk.label}`);
    }
    const hasDistractor = derived.some((b) => b.isDistractor);
    if (lesson.id === 'bambu_01_chair') {
      assert.equal(hasDistractor, false, 'Tutorial lesson bambu_01_chair should stay distractor-free');
    } else {
      assert.equal(hasDistractor, true, `Post-tutorial lesson ${lesson.id} should include a didactic distractor`);
    }
  }

  // 1b. Lessons with `else` in starterLua derive hasElse=true and transpile both branches; default catalog has `while`
  const elseLesson = LUA_LESSONS.find(l => l.id === 'brutus_03_brazier');
  const elseDerived = scratch.deriveLessonBlocks(elseLesson);
  const ifElseTmpl = elseDerived.find(b => b.category === 'conditions');
  assert.equal(ifElseTmpl?.hasElse, true, 'brutus_03_brazier should derive an if/else container block');
  const ifInst = scratch.instantiateBlock(ifElseTmpl);
  const thenTmpl = elseDerived.find(b => b.id.includes('forjar_braseiro'));
  const elseTmpl = elseDerived.find(b => b.id.includes('fundir_minerios'));
  ifInst.children.push(scratch.instantiateBlock(thenTmpl));
  ifInst.elseChildren.push(scratch.instantiateBlock(elseTmpl));
  scratch.blocksInWorkspace = [ifInst];
  const generatedIfElse = scratch.generateLuaCode();
  assert.ok(generatedIfElse.includes('if ferro >= 5 then') && generatedIfElse.includes('\nelse\n') && generatedIfElse.includes('fundir_minerios()'), `Unexpected if/else Lua: ${generatedIfElse}`);

  scratch.initDefaultBlockCatalog();
  assert.ok(scratch.availableBlocks.some(b => b.id === 'loop_while' && b.label === 'while [COND] do'), 'Default catalog should include while [COND] do block');
  assert.ok(scratch.availableBlocks.some(b => b.id === 'cond_if_else' && b.hasElse === true), 'Default catalog should include if/else block');

  // 2. Strict loop validation: 1 iteration must FAIL a lesson expecting 8 iterations (pingo_03_water_flow)
  sys.setLesson('pingo_03_water_flow');
  const cheatLoop = sys.runScript('for i = 1, 1 do\n  animar_ondulacao("tile_animated_water_flow", i)\nend');
  assert.equal(cheatLoop.success, false, '1-iteration loop must not pass 8-iteration lesson');

  // 3. Strict conditional validation: calling action without `if` must FAIL (bambu_03_straw_bed)
  sys.setLesson('bambu_03_straw_bed');
  const bypassIf = sys.runScript('fabricar_cama("prop_bed_straw")');
  assert.equal(bypassIf.success, false, 'Bypassing `if` condition must fail multi-case validation');
  assert.ok(bypassIf.message.includes('if'), 'Failure message should guide student to use `if ... then ... end`');
});

// ============================================================================
// 11. The 5 Golden Levers (Teach-Test-Twist, Diff, Puzzle Par/If, Eclipse FX, Farm Lua)
// ============================================================================
test('5 Golden Levers: Teach/Test/Twist Bug Hunt, Diff diagnostics, Puzzle Par/Sensors, EclipseWorldFX & Farm Lua Automation', async () => {
  // 1. Teach / Test / Twist classification + Bug Hunt starter blocks + Diff
  const sys = new BlocklyLuaSystem();
  const scratch = new ScratchBlockEngine();

  assert.equal(sys.getLessonPedagogyMode('bambu_01_chair').mode, 'teach');
  assert.equal(sys.getLessonPedagogyMode('bambu_03_straw_bed').mode, 'test');
  assert.equal(sys.getLessonPedagogyMode('bambu_06_cottage').mode, 'twist');
  assert.equal(sys.getLessonPedagogyMode('takuna_final_harmony').mode, 'twist');

  const twistLesson = LUA_LESSONS.find(l => l.id === 'bambu_06_cottage');
  scratch.loadLessonBlocks(null, twistLesson.starterLua, twistLesson, 'twist');
  assert.ok(scratch.blocksInWorkspace.length > 0, 'Twist (Bug Hunt) should pre-populate buggy starter blocks');
  const buggyCode = scratch.generateLuaCode();
  sys.setLesson('bambu_06_cottage');
  const buggyRes = sys.runScript(buggyCode);
  assert.equal(buggyRes.success, false, 'Pre-loaded Bug Hunt code must initially fail so the student can debug it');
  assert.ok(buggyRes.diff && typeof buggyRes.diff.diagnosis === 'string', 'Failed runScript must include educational diff');

  // 2. Puzzle Par & `if` Sensor evaluation
  const pm = new LuaDragonPuzzleManager({
    tileMap: {
      getTile: (_layer, tx, ty) => (tx === 11 && ty === 10 ? { tileId: 'struct_volcanic_push_boulder' } : null),
    },
    dragonManager: { direction: 'east' },
  });
  pm.dragonGridPos = { tx: 10, ty: 10 };
  assert.equal(pm.evaluateSensor('rocha_a_frente'), true);
  assert.equal(pm.countBlocks([{ type: 'repeat', count: 3, children: [{ type: 'move' }] }]), 2);

  // 3. EclipseWorldFX: 4 orbs + Takuna silhouette in Act 5
  const story = new StoryProgressionManager();
  const fx = new EclipseWorldFX();
  assert.equal(fx.isTakunaVisible(story), false);
  story.grantCrystal('crystal_code_ice');
  story.grantCrystal('crystal_code_magma');
  story.grantCrystal('crystal_code_thunder');
  assert.equal(fx.isTakunaVisible(story), true, 'Takuna silhouette should appear once 3 crystals are collected');
  story.insertCrystal('crystal_code_ice');
  assert.equal(fx.getAltarOrbStates(story).filter(o => o.inserted).length, 1);
  story.astraAwakened = true;
  assert.equal(fx.isTakunaVisible(story), false, 'Takuna silhouette should disappear once Astra awakens');

  // 4. Autotelic Farm Lua Automation (for + plantar + regar + if canteiro_maduro -> colher)
  const farming = new FarmingSystem();
  const inv = new InventorySystem();
  inv.addItem('seed_wheat_packet', 4, { name: 'Semente de Trigo', category: 'nature' });
  const farmUI = new FarmLuaAutomationUI({ farmingSystem: farming, inventorySystem: inv });

  const farmBlocks = [
    {
      id: 'l1',
      type: 'for_loop',
      count: 3,
      children: [
        { id: 'a1', type: 'action', action: 'plantar_canteiro' },
        { id: 'a2', type: 'action', action: 'regar_canteiro' },
      ],
    },
  ];
  const luaPreview = farmUI.generateLuaCode(farmBlocks);
  assert.ok(luaPreview.includes('for i = 1, 3 do') && luaPreview.includes('regar_canteiro(i)'));

  const stats = await farmUI.executeBlocks(farmBlocks, { instant: true });
  assert.equal(stats.planted, 3, 'Should plant 3 plots via Lua for loop');
  assert.equal(stats.watered, 3, 'Should water 3 plots via Lua for loop');
});

// ============================================================================
// 12. Lua Grimoire Mastery Report & Island Combat Curve Balance
// ============================================================================
test('Grimoire Mastery Report & Balanced Combat Tiers', () => {
  const sys = new BlocklyLuaSystem();
  sys.completedLessons.add('bambu_01_chair');
  sys.completedLessons.add('bambu_03_straw_bed');
  sys.completedLessons.add('bambu_05_tent');
  sys.completedLessons.add('bambu_06_cottage');

  const pm = new LuaDragonPuzzleManager(null);
  pm.solvedIds.add('ice_1_1');
  pm.efficiencyStars.add('ice_1_1');

  const report = sys.getLuaMasteryReport(pm);
  assert.equal(report.totalLessons, 41);
  assert.equal(report.completedLessons, 4);
  assert.equal(report.pillars.length, 6);
  assert.equal(report.puzzles.solvedCount, 1);
  assert.equal(report.puzzles.efficiencyStarsCount, 1);
  assert.ok(report.pillars.find(p => p.id === 'debugging').completed >= 1);

  // Combat curve per island tier
  const glacialLvl = computeBalancedWildLevel(20, 60, 'dragon_water_frost', 1);
  assert.ok(glacialLvl >= ISLAND_COMBAT_TIERS.ilha_glacial.min && glacialLvl <= ISLAND_COMBAT_TIERS.ilha_glacial.max);

  const volcLvl = computeBalancedWildLevel(-50, -10, 'dragon_land_magma', 2);
  assert.ok(volcLvl >= ISLAND_COMBAT_TIERS.ilha_vulcanica.min && volcLvl <= ISLAND_COMBAT_TIERS.ilha_vulcanica.max);

  const stormLvl = computeBalancedWildLevel(110, -5, 'dragon_fly_storm', 4);
  assert.ok(stormLvl >= ISLAND_COMBAT_TIERS.ilha_tempestade.min && stormLvl <= ISLAND_COMBAT_TIERS.ilha_tempestade.max);

  const terranLvl = computeBalancedWildLevel(17, 9, 'dragon_land_boulder', 5);
  assert.ok(terranLvl >= ISLAND_COMBAT_TIERS.terran_boss.min && terranLvl <= ISLAND_COMBAT_TIERS.terran_boss.max);
});


test('Story heroes keep the selected sibling separate from customization and persist the letter', () => {
  for (const [id, sibling] of [['koda', 'Misty'], ['misty', 'Koda']]) {
    const story = new StoryProgressionManager();
    const avatar = storyHeroAvatar(id);
    assert.equal(avatar.arcos.top, id === 'koda' ? 0 : 1);
    assert.equal(avatar.arcos.topHex, id === 'koda' ? '#079ba6' : '#f5bf28');
    assert.equal(avatar.arcos.trousers, 0);
    assert.equal(avatar.arcos.bag, 0);
    assert.equal(avatar.arcos.hat, 0);
    avatar.name = 'Meu aventureiro';
    story.storyHero = id;
    story.rescueCompleted = true;
    story.siblingLetterReceived = true;
    story.siblingLetterRead = true;
    const restored = new StoryProgressionManager();
    restored.importState(story.exportState());
    assert.equal(restored.storyHero, id);
    assert.equal(restored.rescueCompleted, true);
    assert.equal(restored.siblingLetterReceived, true);
    assert.equal(restored.siblingLetterRead, true);
    assert.equal(siblingLetter(restored.storyHero, avatar.name).from, sibling);
    assert.match(getStoryBeatDialogue('prologue_sibling', avatar.name, id).pages[0],
      id === 'koda' ? /Minha irmã/ : /Meu irmão/);
    assert.notEqual(storyHeroAvatar(id).name, avatar.name);
  }
  const legacy = new StoryProgressionManager();
  legacy.importState({ crystals: [], seenStoryBeats: ['prologue_eclipse'] });
  assert.equal(legacy.storyHero, null);
  assert.equal(legacy.siblingLetterReceived, false);
});

test('Mobile dialogue framing centers the speaker above the bottom balloon', () => {
  const screenY = (framing, speakerY, offset, viewportHeight = 390) =>
    viewportHeight / 2 + (speakerY + offset - framing.y) * framing.zoom;

  // Balão curto: mantém o zoom atual (1.48) como teto.
  const short = getMobileDialogueCameraFraming({
    speakerX: 1000, speakerY: 2000, viewportHeight: 390, freeTop: 72, balloonTop: 272
  });
  assert.equal(short.x, 1032);
  assert.equal(short.zoom, 1.48);
  assert.ok(screenY(short, 2000, SPEAKER_BODY.top) >= 72);
  assert.ok(screenY(short, 2000, SPEAKER_BODY.bottom) <= 272 - 16);
  const shortCenter = screenY(short, 2000, (SPEAKER_BODY.top + SPEAKER_BODY.bottom) / 2);
  assert.ok(Math.abs(shortCenter - (72 + 272 - 16) / 2) < 0.001);

  // Balão alto (escolhas): o zoom recua só o necessário e o corpo segue inteiro.
  const tall = getMobileDialogueCameraFraming({
    speakerX: 500, speakerY: 800, viewportHeight: 390, freeTop: 72, balloonTop: 232
  });
  assert.equal(tall.x, 532);
  assert.ok(tall.zoom < 1.48);
  assert.ok(screenY(tall, 800, SPEAKER_BODY.top) >= 72);
  assert.ok(screenY(tall, 800, SPEAKER_BODY.bottom) <= 232 - 16);
});

test('Tutorial spotlight: recortes e área permitida do toque', () => {
  const piece = { x: 40, y: 80, w: 180, h: 52, r: 16 };
  const slot = { x: 420, y: 120, w: 220, h: 52, r: 16 };
  // Toque na peça e no encaixe passa; toque no escuro não passa
  assert.equal(pointInRects(100, 100, [piece, slot], 6), true);
  assert.equal(pointInRects(500, 140, [piece, slot], 6), true);
  assert.equal(pointInRects(320, 300, [piece, slot], 6), false);
  // Path cobre a tela e abre os dois recortes arredondados
  const d = spotlightPath(844, 390, [piece, slot]);
  assert.ok(d.startsWith('M0,0 H844 V390 H0 Z '));
  assert.ok(d.includes(roundedRectPath(40, 80, 180, 52, 16)));
  assert.ok(d.includes(roundedRectPath(420, 120, 220, 52, 16)));
  // Raio maior que a metade do alvo é limitado
  assert.ok(roundedRectPath(0, 0, 40, 20, 99).includes('A10,10'));
});

import { migrateHousingStage, syncHousingStructure } from '../src/engine/PlayerHousing.js';
import { INDOOR_TEMPLATES } from '../src/engine/IndoorSceneManager.js';

test('Moradia tenda->casa: migração, estrutura no lote e interiores menores', () => {
  assert.equal(migrateHousingStage({ savedStage: null, completedLessons: new Set(), tutorialCompleted: false }), 'none');
  // Save antigo com tutorial feito volta para a tenda até a última missão do Bambu
  assert.equal(migrateHousingStage({ savedStage: null, completedLessons: new Set(['bambu_01_chair']), tutorialCompleted: true }), 'tent');
  assert.equal(migrateHousingStage({ savedStage: 'tent', completedLessons: new Set(['bambu_05_tent']), tutorialCompleted: true }), 'tent_reinforced');
  assert.equal(migrateHousingStage({ savedStage: 'tent', completedLessons: new Set(['bambu_06_cottage']), tutorialCompleted: true }), 'house');

  const cells = new Map();
  const map = {
    layers: { solid: cells },
    getKey: (x, y) => `${x},${y}`,
    getTile: (layer, x, y) => cells.get(`${x},${y}`),
    placeMultiTile: (layer, x, y, meta, rot, flip, collider, depth, extraProps) => {
      for (let j = 0; j < meta.gridH; j++) for (let i = 0; i < meta.gridW; i++) {
        cells.set(`${x + i},${y + j}`, { tileId: meta.id, rootX: x, rootY: y, extraProps });
      }
    },
    invalidateSpatialCaches() {}
  };
  // Lote da casa atual, ao norte da praça (19-22 x -11..-8): a estrutura
  // struct_cromos_shop que estava lá sai enquanto não é a casa expandida
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    cells.set(`${19 + i},${-11 + j}`, { tileId: 'struct_cromos_shop', rootX: 19, rootY: -11 });
  }
  syncHousingStructure(map, 'tent');
  assert.equal(cells.get('20,-10').tileId, 'prop_tent_adventurer');
  assert.equal([...cells.values()].some(c => c.tileId === 'struct_cromos_shop'), false);
  syncHousingStructure(map, 'house');
  assert.equal(cells.get('19,-11').tileId, 'prop_house_cottage');
  assert.equal(cells.size, 12);
  syncHousingStructure(map, 'none');
  assert.equal(cells.size, 0);

  assert.ok(INDOOR_TEMPLATES.player_tent.width < INDOOR_TEMPLATES.house.width);
  assert.ok(INDOOR_TEMPLATES.player_tent.height < INDOOR_TEMPLATES.house.height);
  assert.ok(INDOOR_TEMPLATES.player_tent_reinforced.width > INDOOR_TEMPLATES.player_tent.width);
  assert.equal(INDOOR_TEMPLATES.player_tent.allowBuilding, true);

  const bambu1 = LUA_LESSONS.find(l => l.id === 'bambu_01_chair');
  const bambu2 = LUA_LESSONS.find(l => l.id === 'bambu_02_table');
  assert.equal(bambu1.unlockedAssetId, 'prop_tent_adventurer');
  assert.equal(bambu2.unlockedAssetId, 'prop_3d_printer');
  assert.deepEqual(bambu2.extraUnlockedAssetIds, ['prop_table_crafting', 'prop_chair_wood']);
});

test('NPC em evidência para falar: para, olha para o jogador e libera ao afastar', () => {
  const mgr = new NPCManager(null, null);
  const npc = new NPCEntity('npc_monkey_builder', 10, 10);
  npc.state = 'wander';
  npc.targetX = npc.x + 200;
  npc.targetY = npc.y;
  npc.direction = 'east';
  mgr.entities.set(npc.id, npc);
  const player = { x: npc.x - 64, y: npc.y, getFeetBox: () => ({ x: npc.x - 46, y: npc.y + 48, w: 28, h: 16 }) };
  const before = { x: npc.x, y: npc.y };
  mgr.update(100, player);
  assert.equal(mgr.talkFocusNpc, npc);
  assert.equal(npc.x, before.x);
  assert.equal(npc.y, before.y);
  assert.equal(npc.direction, 'west');
  player.x = npc.x + 600;
  mgr.update(100, player);
  assert.equal(mgr.talkFocusNpc, null);
});

test('Arrastar item: hover centrado no meio da mão (cursor/dedo)', () => {
  // Item 1x1 com o ponteiro no centro do tile 5,-3
  assert.deepEqual(centeredHoverTile(5.5 * 64, -2.5 * 64, 64, 1, 1), { tx: 5, ty: -3 });
  // Tenda 2x2 centrada na raiz 20,-10: ponteiro no centro da pegada
  assert.deepEqual(centeredHoverTile(21 * 64, -9 * 64, 64, 2, 2), { tx: 20, ty: -10 });
  // Casa 4x3: centro da pegada devolve a raiz
  assert.deepEqual(centeredHoverTile(21 * 64, -9.5 * 64, 64, 4, 3), { tx: 19, ty: -11 });
});

test('Tutorial passo 5: auto-walk até ao sul da área amarela e para olhando norte', () => {
  const tm = Object.create(TutorialManager.prototype);
  tm.currentStep = 5;
  tm.game = { storyManager: { housingStage: 'none' }, tileMap: { tileSize: 64 }, isAnyModalOpen: () => false };
  tm._tentAutoWalk = { startedAt: performance.now(), lastAt: performance.now() - 100 };
  const player = { x: 18 * 64, y: -3 * 64, direction: 'south', isMoving: false, baseSpeed: 200, moveStack: [], keys: {} };
  for (let i = 0; i < 200 && tm._tentAutoWalk; i++) {
    tm._tentAutoWalk.lastAt = performance.now() - 50;
    tm.updateTentAutoWalk(player);
  }
  assert.equal(tm._tentAutoWalk, null);
  assert.equal(player.x, 20 * 64);
  assert.equal(player.y, -6 * 64);
  assert.equal(player.direction, 'north');
  assert.equal(player.isMoving, false);
  // Input manual cancela sem prender o jogador
  tm._tentAutoWalk = { startedAt: performance.now(), lastAt: performance.now() };
  player.moveStack = ['west'];
  tm.updateTentAutoWalk(player);
  assert.equal(tm._tentAutoWalk, null);
  assert.equal(player._tutorialAutoWalk, false);
});

test('Tutorial passo 1: apertar a bússola abre missões e avança para movimentação', () => {
  const tm = Object.create(TutorialManager.prototype);
  tm.currentStep = 1;
  tm.isCompleted = false;
  tm.isQuestTrackerOpen = false;
  tm.tutorialOverlay = null;
  tm.guideArrow = null;
  tm.game = {};
  tm.hasCompassUnlocked = () => true;
  tm.shouldHideFieldGadgets = () => false;
  tm.ensureCompassDOM = () => null;
  tm.updateQuestTrackerHUD = () => {};
  assert.equal(tm.toggleQuestTracker(), true);
  assert.equal(tm.isQuestTrackerOpen, true);
  assert.equal(tm.currentStep, 2);
  assert.equal(tm.isTutorialActive(), true);
});
