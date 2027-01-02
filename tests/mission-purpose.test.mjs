import test from 'node:test';
import assert from 'node:assert/strict';

import {
  PRINTER_ASSET_ID,
  LESSON_PURPOSES,
  SIDE_QUEST_PURPOSES,
  purposeForLesson,
  isPurposeZoneValid,
  footprintInsideRooms,
  isAllowedIndoors,
  needsPrinterMigration,
  findInvalidIndoorObjects,
  extractPlacedPrinters,
  PRINTER_RETURN_BEAT
} from '../src/engine/MissionPurpose.js';
import { registerIslandArt, getIslandItemImage } from '../src/engine/IslandArt.js';
import { readFileSync } from 'node:fs';
import { BlocklyLuaSystem, LUA_LESSONS } from '../src/engine/BlocklyLuaSystem.js';
import { CraftingSystem } from '../src/engine/CraftingSystem.js';
import { InventorySystem } from '../src/engine/InventorySystem.js';
import { StoryProgressionManager, HERO_SIDE_QUESTS } from '../src/engine/StoryProgressionManager.js';
import { INDOOR_TEMPLATES, IndoorSceneManager } from '../src/engine/IndoorSceneManager.js';

test('toda lição tem propósito e a ponte não existe mais', () => {
  assert.equal(LUA_LESSONS.length, 41);
  assert.equal(LUA_LESSONS.some(l => l.id === 'barnabe_04_bridge_v'), false);
  for (const lesson of LUA_LESSONS) {
    assert.ok(purposeForLesson(lesson.id), `sem propósito: ${lesson.id}`);
  }
  assert.equal(Object.keys(LESSON_PURPOSES).length, 41);
  const barnabe = LUA_LESSONS.filter(l => l.npcId === 'npc_alligator_ferryman').map(l => l.id);
  assert.deepEqual(barnabe, ['barnabe_01_fence', 'barnabe_02_gate', 'barnabe_03_bridge_h']);
});

test('side quests com item têm propósito, exceto a bússola', () => {
  for (const quest of HERO_SIDE_QUESTS) {
    if (!quest.rewardItem || quest.rewardItem.id === 'item_obsidian_compass') continue;
    assert.ok(SIDE_QUEST_PURPOSES[quest.id], `sem propósito: ${quest.id}`);
  }
});

test('Bambu 2 é a impressora 3D e mesa/cadeira continuam receitas', () => {
  const lesson = LUA_LESSONS.find(l => l.id === 'bambu_02_table');
  assert.equal(lesson.unlockedAssetId, PRINTER_ASSET_ID);
  assert.deepEqual(lesson.extraUnlockedAssetIds, ['prop_table_crafting', 'prop_chair_wood']);
  assert.equal(purposeForLesson('bambu_02_table').zone, 'fora');
});

test('missão só conclui após o propósito: código certo adia a conclusão', () => {
  const bs = new BlocklyLuaSystem();
  bs.setLesson('bambu_03_straw_bed');
  const lesson = bs.getCurrentLesson();
  const res = bs.runScript(lesson.starterLua, {}, { deferCompletion: true });
  assert.equal(res.success, true);
  assert.equal(res.pendingPurpose, true);
  assert.equal(bs.completedLessons.has('bambu_03_straw_bed'), false);
  assert.equal(bs.playerXP, 0);
  // próxima lição continua sendo a mesma até cumprir o propósito
  assert.equal(bs.getNpcNextLesson('npc_monkey_builder').id, 'bambu_01_chair');
  const done = bs.finalizeLesson('bambu_03_straw_bed');
  assert.ok(done);
  assert.equal(bs.completedLessons.has('bambu_03_straw_bed'), true);
  assert.equal(bs.playerXP, lesson.rewardXP);
  assert.equal(bs.finalizeLesson('bambu_03_straw_bed'), null);
});

test('pegada inteira dentro do piso: casa, tenda e iglu recusam parede/preto/saída', () => {
  for (const sceneId of ['house', 'player_tent', 'player_tent_reinforced', 'igloo_pingo']) {
    const tpl = INDOOR_TEMPLATES[sceneId];
    const rooms = [{ x0: tpl.originX || 0, y0: tpl.originY || 0, w: tpl.width, h: tpl.height }];
    const exit = { tx: tpl.exitTx, ty: tpl.exitTy, width: tpl.exitWidth || 1 };
    const x0 = tpl.originX || 0;
    const y0 = tpl.originY || 0;
    // mesa 2x1 encostada na parede direita: segunda célula fora do piso
    assert.equal(footprintInsideRooms(rooms, [], exit, x0 + tpl.width - 1, y0, 2, 1), false, sceneId);
    // mesa 2x1 totalmente dentro
    assert.equal(footprintInsideRooms(rooms, [], exit, x0, y0, 2, 1), true, sceneId);
    // área preta fora do cômodo
    assert.equal(footprintInsideRooms(rooms, [], exit, x0 - 1, y0, 1, 1), false, sceneId);
    assert.equal(footprintInsideRooms(rooms, [], exit, x0, y0 - 1, 1, 1), false, sceneId);
    // saída bloqueada
    assert.equal(footprintInsideRooms(rooms, [], exit, tpl.exitTx, tpl.exitTy, 1, 1), false, sceneId);
  }
  // alas da casa: vão de porta vale, parede entre cômodos não
  const mgr = new IndoorSceneManager();
  mgr.houseWings.left = 1;
  const { rooms, doorways } = mgr.getHouseRoomsLayout();
  assert.equal(footprintInsideRooms(rooms, doorways, null, 11, 13, 1, 1), true);
  assert.equal(footprintInsideRooms(rooms, doorways, null, 11, 10, 1, 1), false);
});

test('mesa de trabalho/estudos entra na moradia; impressora não entra em interior', () => {
  assert.equal(isAllowedIndoors('prop_table_crafting', 'Mesa de Trabalho / Estudos', 'Structures'), true);
  assert.equal(isAllowedIndoors('prop_chair_wood', 'Cadeira', 'Structures'), true);
  assert.equal(isAllowedIndoors('prop_bed_straw', 'Cama', 'Structures'), true);
  assert.equal(isAllowedIndoors(PRINTER_ASSET_ID, 'Impressora 3D', 'furniture'), false);
  assert.equal(isAllowedIndoors('nature_oak_tree', 'Carvalho', 'Nature'), false);
  assert.equal(isAllowedIndoors('struct_wooden_pier', 'Cais', 'Structures'), false);
});

test('zonas do propósito: moradia, fora, lote, mestre, ponto, iglu, ninho, altar', () => {
  const moradia = purposeForLesson('bambu_03_straw_bed');
  assert.equal(isPurposeZoneValid(moradia, 1, 1, { isIndoor: true, sceneId: 'player_tent' }), true);
  assert.equal(isPurposeZoneValid(moradia, 1, 1, { isIndoor: true, sceneId: 'igloo_pingo' }), false);
  assert.equal(isPurposeZoneValid(moradia, 20, -5, { isIndoor: false }), false);

  const impressora = purposeForLesson('bambu_02_table');
  assert.equal(isPurposeZoneValid(impressora, 20, -5, { isIndoor: false }), true);
  assert.equal(isPurposeZoneValid(impressora, 1, 1, { isIndoor: true, sceneId: 'house' }), false);
  assert.equal(isPurposeZoneValid(impressora, 1, 1, { isIndoor: true, sceneId: 'player_tent' }), false);
  assert.equal(isPurposeZoneValid(impressora, 1, 1, { isIndoor: true, sceneId: 'igloo_vlad' }), false);

  const cerca = purposeForLesson('barnabe_01_fence');
  assert.equal(isPurposeZoneValid(cerca, 18, -7, { isIndoor: false }), true);
  assert.equal(isPurposeZoneValid(cerca, 60, 60, { isIndoor: false }), false);

  const dummy = purposeForLesson('brutus_01_training_dummy');
  assert.equal(isPurposeZoneValid(dummy, 12, 12, { isIndoor: false, npcTile: { tx: 10, ty: 10 } }), true);
  assert.equal(isPurposeZoneValid(dummy, 40, 40, { isIndoor: false, npcTile: { tx: 10, ty: 10 } }), false);

  const cais = purposeForLesson('barnabe_03_bridge_h');
  assert.equal(isPurposeZoneValid(cais, 29, -1, { isIndoor: false }), true);
  assert.equal(isPurposeZoneValid(cais, 28, -1, { isIndoor: false }), false);

  const aquecedor = purposeForLesson('brutus_02_warmer');
  assert.equal(isPurposeZoneValid(aquecedor, 4, 3, { isIndoor: true, sceneId: 'igloo_pingo' }), true);
  assert.equal(isPurposeZoneValid(aquecedor, 4, 3, { isIndoor: true, sceneId: 'igloo_vlad' }), false);

  const ovo = purposeForLesson('casco_03_egg_earth');
  assert.equal(isPurposeZoneValid(ovo, 11, 10, { isIndoor: false, incubatorTiles: [{ tx: 10, ty: 10 }] }), true);
  assert.equal(isPurposeZoneValid(ovo, 20, 20, { isIndoor: false, incubatorTiles: [{ tx: 10, ty: 10 }] }), false);

  const essencia = SIDE_QUEST_PURPOSES.sq_zephyr_sky_winds;
  assert.equal(isPurposeZoneValid(essencia, 30, -30, { isIndoor: false, altarTile: { tx: 30, ty: -31 } }), true);
  assert.equal(isPurposeZoneValid(essencia, 0, 0, { isIndoor: false, altarTile: { tx: 30, ty: -31 } }), false);
});

test('impressão: programa errado não consome; certo consome e gera 1 unidade', () => {
  const inv = new InventorySystem();
  inv.addItem('wood_log', 5, { name: 'Tora', category: 'resource' });
  const crafting = new CraftingSystem(inv);
  const bs = new BlocklyLuaSystem();
  const expected = ['movel_fabricado:prop_table_crafting:carvalho'];

  const wrong = bs.runScript('local material = "carvalho"\nfabricar_movel("prop_chair_wood", material)',
    {}, { expectedOutput: expected });
  assert.equal(wrong.success, false);
  assert.equal(inv.getItemCount('wood_log'), 5);

  const right = bs.runScript('local material = "carvalho"\nfabricar_movel("prop_table_crafting", material)',
    {}, { expectedOutput: expected });
  assert.equal(right.success, true);
  assert.equal(inv.getItemCount('wood_log'), 5); // consumo é da impressão, não do programa

  const printed = crafting.craftItem('prop_table_crafting', null);
  assert.equal(printed.success, true);
  assert.equal(inv.getItemCount('wood_log'), 0);
  const add = inv.addItem('prop_table_crafting', 1, { name: 'Mesa de Trabalho / Estudos' });
  assert.equal(add.success, true);
  assert.equal(inv.getItemCount('prop_table_crafting'), 1);

  // sem material não imprime nada
  const again = crafting.craftItem('prop_table_crafting', null);
  assert.equal(again.success, false);
  assert.equal(inv.getItemCount('prop_table_crafting'), 1);
  // receitas de ponte não existem mais na impressora
  assert.equal(crafting.recipes.some(r => r.id.includes('bridge')), false);
});

test('migração: Bambu 2 feito recebe impressora; sem retroagir quem já tem', () => {
  assert.equal(needsPrinterMigration({
    completedLessons: new Set(['bambu_01_chair', 'bambu_02_table']),
    pendingIds: [], inventoryIds: [], printerPlaced: false
  }), true);
  assert.equal(needsPrinterMigration({
    completedLessons: new Set(['bambu_02_table']),
    pendingIds: [], inventoryIds: [PRINTER_ASSET_ID], printerPlaced: false
  }), false);
  assert.equal(needsPrinterMigration({
    completedLessons: new Set(['bambu_02_table']),
    pendingIds: [], inventoryIds: [], printerPlaced: true
  }), false);
  assert.equal(needsPrinterMigration({
    completedLessons: new Set(['bambu_01_chair']),
    pendingIds: [], inventoryIds: [], printerPlaced: false
  }), false);
});

test('objeto salvo em parede/preto é detectado para voltar à bolsa', () => {
  const tpl = INDOOR_TEMPLATES.player_tent; // 7x5, origem 0,0, saída 3,4
  const rooms = [{ x0: 0, y0: 0, w: tpl.width, h: tpl.height }];
  const exit = { tx: tpl.exitTx, ty: tpl.exitTy, width: 1 };
  const layers = {
    solid: {
      '6,0': { tileId: 'prop_table_crafting', rootX: 6, rootY: 0, isRoot: true, extraProps: { placedByPlayer: true } },
      '7,0': { tileId: 'prop_table_crafting', rootX: 6, rootY: 0, isRoot: false },
      '1,1': { tileId: 'prop_chair_wood', rootX: 1, rootY: 1, isRoot: true, extraProps: { placedByPlayer: true } },
      '3,4': { tileId: 'prop_chair_wood', rootX: 3, rootY: 4, isRoot: true, extraProps: { placedByPlayer: true } }
    },
    decor: {}
  };
  const gridOf = (id) => id === 'prop_table_crafting' ? { w: 2, h: 1 } : { w: 1, h: 1 };
  const invalid = findInvalidIndoorObjects(layers, rooms, [], exit, gridOf);
  assert.deepEqual(invalid.map(i => i.tileId).sort(), ['prop_chair_wood', 'prop_table_crafting']);
});

test('propósitos pendentes persistem no storyProgress', () => {
  const story = new StoryProgressionManager();
  story.addPendingPurpose('lesson', 'bambu_03_straw_bed', 'prop_bed_straw');
  story.addPendingPurpose('lesson', 'bambu_03_straw_bed', 'prop_bed_straw');
  assert.equal(story.pendingPurposes.length, 1);
  const restored = new StoryProgressionManager();
  restored.importState(story.exportState());
  assert.deepEqual(restored.pendingPurposes, [
    { kind: 'lesson', id: 'bambu_03_straw_bed', assetId: 'prop_bed_straw' }
  ]);
  restored.removePendingPurpose('lesson', 'bambu_03_straw_bed');
  assert.equal(restored.pendingPurposes.length, 0);
});

test('impressora 1x1 com visual grande e ícone próprio na bolsa', () => {
  const manifest = JSON.parse(readFileSync(
    new URL('../assets/ilha-lua/manifesto.json', import.meta.url), 'utf8'));
  const entry = manifest[PRINTER_ASSET_ID];
  assert.deepEqual(entry.cenario[0].grade, [1, 1]);
  assert.ok(entry.cenario[0].escala > 1);
  assert.equal(entry.usarIconeNaBolsa, true);

  const loader = {
    islandPlacementIds: new Map(),
    overworldTiles: [],
    islandArt: {},
    getTileMetadata(id) { return this.overworldTiles.find(t => t.id === id) || null; }
  };
  registerIslandArt(loader, { [PRINTER_ASSET_ID]: entry }, new Map());
  const tile = loader.getTileMetadata(PRINTER_ASSET_ID);
  assert.equal(tile.gridW, 1);
  assert.equal(tile.gridH, 1);
  assert.equal(tile.scale, entry.cenario[0].escala);
  // bolsa mostra o ícone dedicado, não a arte do cenário encolhida
  assert.equal(
    getIslandItemImage(loader, { id: PRINTER_ASSET_ID }),
    'assets/ilha-lua/icones/prop_3d_printer.svg');
});

test('migração devolve toda impressora colocada, incl. filhas 2x2 e pilha', () => {
  const solid = new Map([
    ['10,10', { tileId: PRINTER_ASSET_ID, rootX: 10, rootY: 10, isRoot: true }],
    ['11,10', { tileId: PRINTER_ASSET_ID, rootX: 10, rootY: 10, isRoot: false }],
    ['10,11', { tileId: PRINTER_ASSET_ID, rootX: 10, rootY: 10, isRoot: false }],
    ['11,11', { tileId: PRINTER_ASSET_ID, rootX: 10, rootY: 10, isRoot: false }],
    ['12,10', { tileId: 'prop_chair_wood', rootX: 12, rootY: 10, isRoot: true,
      stack: [{ tileId: PRINTER_ASSET_ID }, { tileId: 'prop_table_crafting' }] }]
  ]);
  assert.equal(extractPlacedPrinters({ solid }), 2);
  assert.equal(solid.size, 1);
  assert.deepEqual(solid.get('12,10').stack, [{ tileId: 'prop_table_crafting' }]);
  // segunda passagem é idempotente: nada mais colocado
  assert.equal(extractPlacedPrinters({ solid }), 0);
  // interior salvo (objeto simples) também sai
  const indoor = { solid: { '2,2': { tileId: PRINTER_ASSET_ID, isRoot: true } }, decor: {} };
  assert.equal(extractPlacedPrinters(indoor), 1);
  assert.deepEqual(indoor.solid, {});
});

test('marca da migração da impressora persiste no storyProgress', () => {
  const story = new StoryProgressionManager();
  assert.equal(story.hasSeenStoryBeat(PRINTER_RETURN_BEAT), false);
  story.markStoryBeatSeen(PRINTER_RETURN_BEAT);
  const restored = new StoryProgressionManager();
  restored.importState(story.exportState());
  assert.equal(restored.hasSeenStoryBeat(PRINTER_RETURN_BEAT), true);
});
