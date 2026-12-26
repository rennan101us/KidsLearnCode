import test from 'node:test';
import assert from 'node:assert/strict';

import {
  HOUSING_PLOT,
  migrateHousingStage,
  syncHousingStructure
} from '../src/engine/PlayerHousing.js';
import { pendingPurposeBlocksLesson } from '../src/engine/MissionPurpose.js';
import { BlocklyLuaSystem } from '../src/engine/BlocklyLuaSystem.js';

// Mapa mínimo com a fachada da casa do mapa padrão no lote da moradia.
function mapWithHouseFacade() {
  const solid = new Map();
  for (let dy = 0; dy < 4; dy++) {
    for (let dx = 0; dx < 4; dx++) {
      const tx = HOUSING_PLOT.tx + dx;
      const ty = HOUSING_PLOT.ty + dy;
      solid.set(`${tx},${ty}`, {
        tileId: 'struct_cromos_shop',
        isRoot: dx === 0 && dy === 0,
        rootX: HOUSING_PLOT.tx,
        rootY: HOUSING_PLOT.ty
      });
    }
  }
  return {
    layers: { solid },
    getKey: (tx, ty) => `${tx},${ty}`,
    getTile(layer, tx, ty) { return this.layers[layer].get(`${tx},${ty}`) || null; },
    placeMultiTile(layer, tx, ty, meta, rotation, flipX, collider, depth, extraProps) {
      for (let dy = 0; dy < (meta.gridH || 1); dy++) {
        for (let dx = 0; dx < (meta.gridW || 1); dx++) {
          this.layers[layer].set(`${tx + dx},${ty + dy}`, {
            tileId: meta.id, isRoot: dx === 0 && dy === 0,
            rootX: tx, rootY: ty, extraProps
          });
        }
      }
    },
    invalidateSpatialCaches() {}
  };
}

const plotTileIds = (map) => [...map.layers.solid.values()].map(c => c.tileId);

test('conta zerada começa sem moradia e sem casa no lote', () => {
  const stage = migrateHousingStage({
    savedStage: null, completedLessons: new Set(), tutorialCompleted: false
  });
  assert.equal(stage, 'none');
  const map = mapWithHouseFacade();
  syncHousingStructure(map, stage);
  assert.deepEqual(plotTileIds(map), []);
});

test('save antigo com housingStage house sem Bambu 6 não mostra casa', () => {
  for (const completed of [new Set(), new Set(['bambu_01_chair']), new Set(['bambu_01_chair', 'bambu_05_tent'])]) {
    const stage = migrateHousingStage({
      savedStage: 'house', completedLessons: completed, tutorialCompleted: true
    });
    assert.notEqual(stage, 'house', `casa sem Bambu 6: ${[...completed]}`);
    const map = mapWithHouseFacade();
    syncHousingStructure(map, stage);
    assert.equal(plotTileIds(map).includes('struct_cromos_shop'), false);
    assert.equal(plotTileIds(map).includes('prop_house_cottage'), false);
  }
  // estágio volta ao que as missões dizem
  assert.equal(migrateHousingStage({
    savedStage: 'house', completedLessons: new Set(['bambu_01_chair', 'bambu_05_tent']), tutorialCompleted: true
  }), 'tent_reinforced');
  assert.equal(migrateHousingStage({
    savedStage: 'house', completedLessons: new Set(), tutorialCompleted: false
  }), 'none');
});

test('casa só com Bambu 6 concluído; reforço só com Bambu 5', () => {
  assert.equal(migrateHousingStage({
    savedStage: 'none',
    completedLessons: new Set(['bambu_01_chair', 'bambu_05_tent', 'bambu_06_cottage']),
    tutorialCompleted: true
  }), 'house');
  assert.equal(migrateHousingStage({
    savedStage: 'tent_reinforced', completedLessons: new Set(['bambu_01_chair']), tutorialCompleted: true
  }), 'tent');
  const map = mapWithHouseFacade();
  syncHousingStructure(map, 'house');
  assert.ok(plotTileIds(map).includes('prop_house_cottage'));
});

test('Bambu 1 de conta zerada é a próxima lição e nada bloqueia programar', () => {
  const bs = new BlocklyLuaSystem();
  assert.equal(bs.getNpcNextLesson('npc_monkey_builder').id, 'bambu_01_chair');
  assert.equal(pendingPurposeBlocksLesson({
    pending: null, lessonId: 'bambu_01_chair', assetId: 'prop_tent_adventurer',
    completedLessons: bs.completedLessons, inventoryIds: [], placedAssetIds: [], housingStage: 'none'
  }), false);
});

test('propósito pendente sem o objeto não trava a programação (auto-cura)', () => {
  // Save inconsistente: pendente da tenda, mas sem tenda na bolsa/cenário
  // e lição não concluída — o jogador ainda não ganhou o objeto.
  assert.equal(pendingPurposeBlocksLesson({
    pending: { kind: 'lesson', id: 'bambu_01_chair', assetId: 'prop_tent_adventurer' },
    lessonId: 'bambu_01_chair', assetId: 'prop_tent_adventurer',
    completedLessons: new Set(), inventoryIds: [], placedAssetIds: [], housingStage: 'none'
  }), false);
  // Lição já concluída com pendente residual também não trava revisão.
  assert.equal(pendingPurposeBlocksLesson({
    pending: { kind: 'lesson', id: 'bambu_01_chair', assetId: 'prop_tent_adventurer' },
    lessonId: 'bambu_01_chair', assetId: 'prop_tent_adventurer',
    completedLessons: new Set(['bambu_01_chair']),
    inventoryIds: [], placedAssetIds: [], housingStage: 'tent'
  }), false);
});

test('propósito pendente com objeto ganho continua bloqueando duplicar', () => {
  const base = {
    pending: { kind: 'lesson', id: 'bambu_01_chair', assetId: 'prop_tent_adventurer' },
    lessonId: 'bambu_01_chair', assetId: 'prop_tent_adventurer',
    completedLessons: new Set(), housingStage: 'none'
  };
  assert.equal(pendingPurposeBlocksLesson({
    ...base, inventoryIds: ['prop_tent_adventurer'], placedAssetIds: []
  }), true);
  assert.equal(pendingPurposeBlocksLesson({
    ...base, inventoryIds: [], placedAssetIds: ['prop_tent_adventurer']
  }), true);
});
