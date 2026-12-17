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
import {
  createKrekaWorldState,
  isWorldKrekaVulnerable,
  applyWorldKrekaDamage,
  stepKrekaWorldState
} from '../src/engine/KrekaWorldBattle.js';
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
  assert.equal(guardian._isAtOuterOceanLimit(39, -63), false);
  assert.equal(guardian._isAtOuterOceanLimit(39, -100), true);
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

test('KrekaWorldBattle progride pelas 4 fases, solta orbes de cura e conclui afundamento automático', () => {
  const s = createKrekaWorldState(12, 64);
  assert.equal(s.phase, 1);
  assert.equal(s.arms.length, 8);
  assert.ok(s.head.maxHp > 5000);

  // Fase 1: cabeça protegida enquanto houver tentáculos
  const blocked = applyWorldKrekaDamage(s, s.head, 200);
  assert.equal(blocked.blocked, true);

  // Derrota os 8 tentáculos da Fase 1 -> cada um solta orbe lunar e libera Fase 2
  for (const arm of s.arms) {
    const r = applyWorldKrekaDamage(s, arm, arm.maxHp);
    assert.equal(r.hit, true);
    assert.equal(r.tentacleDefeated, true);
  }
  assert.equal(s.healOrbs.length, 8);
  assert.equal(s.phase, 2);

  // Avança para a janela de vulnerabilidade da Fase 2
  s.time = s.cycleAnchor + 5.4;
  assert.equal(isWorldKrekaVulnerable(s), true);

  // Dano até 50% -> ativa Fase 3 (4 Tentáculos de Elite + 2 Redemoinhos)
  const p3 = applyWorldKrekaDamage(s, s.head, Math.ceil(s.head.maxHp * 0.52));
  assert.equal(p3.phaseChangedTo, 3);
  assert.equal(s.phase, 3);
  assert.equal(s.arms.length, 12);
  assert.equal(s.whirlpools.length, 2);

  // Avança para janela de vulnerabilidade da Fase 3 e reduz até <= 25% -> Fase 4
  s.time = s.cycleAnchor + 5.2;
  assert.equal(isWorldKrekaVulnerable(s), true);
  const p4 = applyWorldKrekaDamage(s, s.head, Math.ceil(s.head.maxHp * 0.28));
  assert.equal(p4.phaseChangedTo, 4);
  assert.equal(s.phase, 4);

  // Durante janela protegida da Fase 4, ativa laser giratório
  s.time = s.cycleAnchor + 0.1;
  stepKrekaWorldState(s, 0.05, { x: s.cx, y: s.cy + 160 }, false);
  assert.ok(s.laser);

  // Avança para vulnerabilidade da Fase 4 e derrota Kreka -> inicia afundamento automático
  s.time = s.cycleAnchor + 5.0;
  assert.equal(isWorldKrekaVulnerable(s), true);
  const ko = applyWorldKrekaDamage(s, s.head, s.head.hp);
  assert.equal(ko.bossDefeated, true);
  assert.equal(s.sinking, true);
  assert.equal(s.shots.length, 0);
  assert.equal(s.whirlpools.length, 0);
  assert.equal(s.laser, null);

  // Após sinkingDuration, stepKrekaWorldState sinaliza sinkingDone = true para carregar cutscene automaticamente
  const sinkEnd = stepKrekaWorldState(s, s.sinkingDuration + 0.1, { x: s.cx, y: s.cy + 160 }, false);
  assert.equal(sinkEnd.sinkingDone, true);
});
