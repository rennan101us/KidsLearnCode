import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  HOUSING_PLOT,
  HOUSING_TENT_ROOT,
  syncHousingStructure,
  shouldShowHousingPlot,
  housingFrontDoorScene
} from '../src/engine/PlayerHousing.js';
import { splitDialoguePages, DIALOGUE_PAGE_MAX_CHARS } from '../src/engine/DialogueAndChatSystem.js';

// Mapa mínimo fiel ao TileMap real: placeMultiTile só grava extraProps
// na célula raiz — era isso que fazia a sincronização apagar o resto
// da pegada da tenda e a porta frontal sumir.
function emptyMap() {
  const solid = new Map();
  return {
    layers: { solid },
    getKey: (tx, ty) => `${tx},${ty}`,
    getTile(layer, tx, ty) { return this.layers[layer].get(`${tx},${ty}`) || null; },
    placeMultiTile(layer, tx, ty, meta, rotation, flipX, collider, depth, extraProps) {
      for (let dy = 0; dy < (meta.gridH || 1); dy++) {
        for (let dx = 0; dx < (meta.gridW || 1); dx++) {
          const isRoot = dx === 0 && dy === 0;
          this.layers[layer].set(`${tx + dx},${ty + dy}`, {
            tileId: meta.id, isRoot, rootX: tx, rootY: ty,
            extraProps: isRoot ? extraProps : null
          });
        }
      }
    },
    invalidateSpatialCaches() {}
  };
}

function tentCells(map) {
  return [...map.layers.solid.values()].filter(c => c.tileId === 'prop_tent_adventurer');
}

test('tenda inserida mantém a pegada inteira após sincronizar e entra pela porta', () => {
  const map = emptyMap();
  // Jogador insere a tenda no lote (como confirmPlayModePlacement faz)
  map.placeMultiTile('solid', HOUSING_TENT_ROOT.tx, HOUSING_TENT_ROOT.ty,
    { id: 'prop_tent_adventurer', gridW: 2, gridH: 2 }, 0, false, null, null,
    { placedByPlayer: true, playerHousing: 'tent' });
  syncHousingStructure(map, 'tent');
  assert.equal(tentCells(map).length, 4, 'pegada 2x2 completa, nada apagado');

  const frontRow = map.getTile('solid', HOUSING_TENT_ROOT.tx, HOUSING_TENT_ROOT.ty + 1);
  assert.equal(housingFrontDoorScene({
    stage: 'tent',
    playerTx: HOUSING_TENT_ROOT.tx,
    playerTy: HOUSING_TENT_ROOT.ty + 2,
    cellNorth: frontRow
  }), 'player_tent');
});

test('save antigo com só a raiz da tenda é curado para a pegada completa', () => {
  const map = emptyMap();
  map.layers.solid.set(`${HOUSING_TENT_ROOT.tx},${HOUSING_TENT_ROOT.ty}`, {
    tileId: 'prop_tent_adventurer', isRoot: true,
    rootX: HOUSING_TENT_ROOT.tx, rootY: HOUSING_TENT_ROOT.ty,
    extraProps: { playerHousing: 'tent', placedByPlayer: true, constructionSite: { finishAt: Date.now() + 30000 } }
  });
  syncHousingStructure(map, 'tent');
  assert.equal(tentCells(map).length, 4);
  const root = map.getTile('solid', HOUSING_TENT_ROOT.tx, HOUSING_TENT_ROOT.ty);
  assert.equal(root.extraProps.constructionSite, undefined, 'sem canteiro bloqueando a porta');
});

test('porta frontal: reforçada e casa resolvem, laterais e costas não entram', () => {
  const cell = (stage, rx, ry) => ({
    tileId: stage === 'house' ? 'prop_house_cottage' : 'prop_tent_adventurer',
    rootX: rx, rootY: ry, extraProps: { playerHousing: stage }
  });
  assert.equal(housingFrontDoorScene({
    stage: 'tent_reinforced', playerTx: 21, playerTy: -8,
    cellNorth: cell('tent_reinforced', 20, -10)
  }), 'player_tent_reinforced');
  assert.equal(housingFrontDoorScene({
    stage: 'house', playerTx: 20, playerTy: -8,
    cellNorth: cell('house', 19, -11)
  }), 'house');
  // Lateral (oeste) e costas (norte) não entram
  assert.equal(housingFrontDoorScene({
    stage: 'tent', playerTx: 19, playerTy: -9,
    cellNorth: cell('tent', 20, -10)
  }), null);
  assert.equal(housingFrontDoorScene({
    stage: 'tent', playerTx: 20, playerTy: -11,
    cellNorth: cell('tent', 20, -10)
  }), null);
  // Tenda de NPC fora do lote não vira moradia do jogador
  assert.equal(housingFrontDoorScene({
    stage: 'tent', playerTx: 5, playerTy: 8,
    cellNorth: { tileId: 'prop_tent_adventurer', rootX: 5, rootY: 6, extraProps: null }
  }), null);
});

test('área amarela só depois de ganhar a tenda, some ao inserir', () => {
  assert.equal(shouldShowHousingPlot('none', []), false, 'antes da missão: lote limpo');
  assert.equal(shouldShowHousingPlot(null, []), false);
  assert.equal(shouldShowHousingPlot('none', [{ kind: 'lesson', id: 'bambu_02_table' }]), false);
  assert.equal(shouldShowHousingPlot('none', [{ kind: 'lesson', id: 'bambu_01_chair' }]), true,
    'ganhou a tenda: área aparece');
  assert.equal(shouldShowHousingPlot('tent', [{ kind: 'lesson', id: 'bambu_01_chair' }]), false,
    'inseriu: área some');
});

test('fala longa pagina em partes legíveis, inclusive vinda em lista', () => {
  const longSentence = 'Você chegou sem teto, então vamos resolver isso agora mesmo: montei uma tenda pronta para você morar na Ilha Lua enquanto aprende a programar comigo todos os dias.';
  const pages = splitDialoguePages([longSentence, 'Depois da missão, vai até o norte da praça e insere ela na área amarela. Bora começar?']);
  assert.ok(pages.length >= 3, `paginou em ${pages.length} partes`);
  for (const page of pages) {
    assert.ok(page.length <= DIALOGUE_PAGE_MAX_CHARS, `página com ${page.length} chars cabe no balão`);
  }
  assert.equal(pages.join(' ').replace(/\s+/g, ' '),
    `${longSentence} Depois da missão, vai até o norte da praça e insere ela na área amarela. Bora começar?`,
    'nenhum trecho se perde na paginação');
  assert.deepEqual(splitDialoguePages('Oi!'), ['Oi!'], 'fala curta continua uma página');
});

test('balão do mestre não tem mais botão de pedir dica', () => {
  const src = readFileSync(new URL('../src/engine/DialogueAndChatSystem.js', import.meta.url), 'utf8');
  assert.ok(!src.includes('Pedir uma dica'));
});

test('toast do tutorial some durante a colocação e volta depois', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.ok(main.includes("classList.toggle('placement-active'"),
    'main liga a classe enquanto arrasta/insere');
  const css = readFileSync(new URL('../css/modals.css', import.meta.url), 'utf8');
  assert.ok(css.includes('body.placement-active #rpg-toast'));
  assert.ok(css.includes('body.placement-active .tutorial-card'));
  const mobile = readFileSync(new URL('../css/mobile.css', import.meta.url), 'utf8');
  assert.ok(!mobile.includes('max-height: 17dvh'), 'sem rolagem escondida no balão mobile');
});
