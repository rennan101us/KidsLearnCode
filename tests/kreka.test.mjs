import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  encounter,
  strike,
  advance,
  isKrekaVulnerable,
  getVulnerabilityRemainingRatio
} from '../src/engine/KrekaArena.js';
import Story from '../src/engine/StoryProgressionManager.js';
import { ring, vertices, ringDistance } from '../src/engine/KrekaRing.js';
import { OceanWhaleGuardian } from '../src/engine/OceanWhaleGuardian.js';

test('Kreka recebe dano somente nas janelas de vulnerabilidade', () => {
  const state = encounter();
  assert.equal(state.arms.length, 8);
  assert.equal(new Set(state.arms.map(a => a.type)).size, 4);
  const hp = state.head.hp;
  for (const arm of state.arms) {
    assert.equal(strike(state, state.head, true), false);
    assert.equal(state.head.hp, hp);
    assert.equal(arm.hp, 5);
    for (let i = 0; i < 5; i++) assert.equal(strike(state, arm), true);
    assert.equal(arm.hp, 0);
  }
  assert.equal(strike(state, state.head), false);
  assert.equal(state.head.hp, hp);
  state.time = state.fury;
  assert.equal(isKrekaVulnerable(state), false);
  assert.equal(strike(state, state.head), false);
  assert.equal(state.head.hp, hp);
  assert.equal(state.blockedAt, state.time);

  state.time = state.fury + 5;
  assert.equal(isKrekaVulnerable(state), true);
  assert.ok(getVulnerabilityRemainingRatio(state) > 0.99);
  assert.equal(strike(state, state.head), true);
  assert.equal(strike(state, state.head, true), true);
  assert.equal(state.head.hp, hp - 3);

  state.time = state.fury + 9;
  assert.equal(isKrekaVulnerable(state), false);
  assert.equal(strike(state, state.head), false);
  assert.equal(state.head.hp, hp - 3);

  state.time = state.fury + 14;
  assert.equal(isKrekaVulnerable(state), true);
  for (let i = 0; i < hp; i++) strike(state, state.head);
  assert.equal(state.head.hp, 0);
});

test('Fase bullet hell dispara rajadas na fase protegida e limpa projéteis ao abrir vulnerabilidade', () => {
  const state = encounter();
  for (const arm of state.arms) {
    for (let i = 0; i < 5; i++) strike(state, arm);
  }
  state.time = state.fury;
  const r1 = advance(state, 0.05);
  assert.equal(r1.vulnJustOpened, false);
  assert.equal(state.shots.length, 14); // 1º padrão: anel radial de 14 projéteis

  state.time = state.fury + 4.98;
  const r2 = advance(state, 0.05);
  assert.equal(r2.vulnJustOpened, true);
  assert.equal(isKrekaVulnerable(state), true);
  assert.equal(state.shots.length, 0);

  // Ciclo ímpar: leque mirado de 7 projéteis
  state.time = state.fury + 9.0;
  advance(state, 0.05);
  assert.equal(isKrekaVulnerable(state), false);
  assert.equal(state.shots.length, 7);
});

test('Vitória e bússola do Barnabé persistem e saves antigos mantêm compatibilidade', () => {
  const story = new Story();
  story.importState({ astraAwakened: true });
  assert.equal(story.krekaDefeated, false);
  assert.equal(story.compassReceived, true);
  assert.equal(story.compassOwnerFound, false);

  story.krekaDefeated = true;
  story.compassOwnerFound = true;
  const restored = new Story();
  restored.importState(story.exportState());
  assert.equal(restored.krekaDefeated, true);
  assert.equal(restored.compassReceived, true);
  assert.equal(restored.compassOwnerFound, true);
});

test('Os oito pilares ficam no mar ao norte do altar, dentro do limite de voo', () => {
  const guardian = new OceanWhaleGuardian();
  assert.equal(vertices.length, 8);
  for (const [dx, dy] of vertices) {
    const x = ring.x + dx * ring.rx;
    const y = ring.y + dy * ring.ry;
    assert.ok(y < -46);
    assert.ok(Math.abs(ringDistance(x, y, 1) - 1) < 1e-8);
    assert.equal(guardian._isAtOuterOceanLimit(Math.floor(x), Math.floor(y)), false);
  }
  assert.ok(ringDistance(39.5, -44, 1) > 1);
  assert.equal(guardian._isAtOuterOceanLimit(0, -52), true);
  assert.equal(guardian._isAtOuterOceanLimit(39, -63), true);
});

test('Todos os destinos principais da campanha e Luna existem no mapa oficial', () => {
  const map = JSON.parse(fs.readFileSync(new URL('../src/data/defaultWorldMap.json', import.meta.url), 'utf8'));
  const present = new Set();
  for (const layer of Object.values(map.layers || {})) {
    for (const cell of Object.values(layer || {})) {
      if (cell && cell.isRoot === false) continue;
      const id = typeof cell === 'object' && cell ? cell.tileId : cell;
      if (id) present.add(id);
    }
  }
  const required = [
    'npc_monkey_builder', 'npc_turtle_elder', 'npc_rabbit_farmer', 'npc_chameleon_magician',
    'npc_alligator_ferryman', 'npc_penguin_angler', 'dragon_water_frost',
    'npc_bull_blacksmith', 'npc_owl_professor', 'dragon_land_magma',
    'npc_shark_surfer', 'dragon_fly_storm', 'dragon_land_boulder',
    'struct_lunar_altar', 'char_cat_witch_f'
  ];
  for (const id of required) {
    assert.ok(present.has(id), `Destino obrigatório ausente no mapa: ${id}`);
  }
});
