import test from 'node:test';
import assert from 'node:assert/strict';
import { encounter, strike } from '../src/engine/KrekaArena.js';
import Story from '../src/engine/StoryProgressionManager.js';

test('Kreka resiste até o último afundamento e a runa dobra o dano', () => {
  const state = encounter();
  assert.equal(state.arms.length, 8);
  assert.equal(new Set(state.arms.map(a => a.type)).size, 4);
  const hp = state.head.hp;
  for (const arm of state.arms) {
    strike(state, state.head, true);
    assert.equal(state.head.hp, hp);
    assert.equal(arm.hp, 5);
    for (let i = 0; i < 5; i++) strike(state, arm);
    assert.equal(arm.hp, 0);
  }
  strike(state, state.head);
  assert.equal(state.head.hp, hp);
  state.time = state.fury;
  strike(state, state.head);
  strike(state, state.head, true);
  assert.equal(state.head.hp, hp - 3);
});

test('Vitória persiste e saves antigos com Astra liberam o encontro', () => {
  const story = new Story();
  story.importState({astraAwakened:true});
  assert.equal(story.krekaDefeated, false);
  story.krekaDefeated = true;
  const restored = new Story();
  restored.importState(story.exportState());
  assert.equal(restored.krekaDefeated, true);
});

import { ring, vertices, ringDistance } from '../src/engine/KrekaRing.js';
import { OceanWhaleGuardian } from '../src/engine/OceanWhaleGuardian.js';

test('Os oito pilares ficam no mar ao norte do altar, dentro do limite de voo', () => {
  const guardian = new OceanWhaleGuardian();
  assert.equal(vertices.length, 8);
  for (const [dx,dy] of vertices) {
    const x = ring.x + dx*ring.rx;
    const y = ring.y + dy*ring.ry;
    assert.ok(y < -46);
    assert.ok(Math.abs(ringDistance(x,y,1)-1) < 1e-8);
    assert.equal(guardian._isAtOuterOceanLimit(Math.floor(x),Math.floor(y)),false);
  }
  assert.ok(ringDistance(39.5,-44,1)>1);
  assert.equal(guardian._isAtOuterOceanLimit(0,-52),true);
  assert.equal(guardian._isAtOuterOceanLimit(39,-63),true);
});
