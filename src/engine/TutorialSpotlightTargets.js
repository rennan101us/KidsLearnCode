/**
 * TutorialSpotlightTargets.js - KidsLearnCode
 *
 * Resolve, a cada frame, qual é o alvo travado/guiado do tutorial
 * conforme o passo atual, no mobile (toque) e no PC (mouse/teclado).
 * Separado do overlay para manter os arquivos enxutos; quem desenha
 * e bloqueia é o TutorialSpotlight.
 */

import { HOUSING_PLOT } from './PlayerHousing.js';

export const elRect = (el, pad = 8) => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return null;
  return { x: r.left - pad, y: r.top - pad, w: r.width + pad * 2, h: r.height + pad * 2, r: 18 };
};
export const centerOf = (rect) => rect ? { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 } : null;
export const isShown = (el) => Boolean(el && el.getClientRects().length && el.style.display !== 'none');

const isPc = (spot) => spot.mode === 'pc';
const verb = (spot) => isPc(spot) ? 'Clique' : 'Toque';

function mentorNpc(spot) {
  const entities = spot.game?.npcManager?.entities;
  if (!entities) return null;
  for (const npc of entities.values()) {
    if (npc?.id === spot.tutorial.targetNpcId) return npc;
  }
  return null;
}

function walkSpec(spot) {
  if (isPc(spot)) {
    const npc = mentorNpc(spot);
    const player = spot.game?.player;
    const camera = spot.game?.camera;
    const canvas = spot.game?.canvas;
    if (npc && player && camera && canvas &&
        Math.hypot(npc.x - player.x, npc.y - player.y) <= 76) {
      const rect = canvas.getBoundingClientRect();
      const pos = camera.worldToScreen(npc.x + 32, npc.y + 16);
      const cx = rect.left + pos.x;
      const cy = rect.top + pos.y;
      const w = 156;
      const h = 206;
      const hole = {
        x: Math.max(4, Math.min(window.innerWidth - w - 4, cx - w / 2)),
        y: Math.max(4, Math.min(window.innerHeight - h - 4, cy - h / 2)),
        w, h, r: 22
      };
      return spot._lockRectSpec('walk-talk-pc', [hole],
        'Você achou o Bambu! Aperte E ou clique nele!', 'Passo 3 de 5',
        { keys: ['e'], hand: { at: { x: cx + 26, y: cy - 72 } } });
    }
    const compass = document.getElementById('tutorial-guide-arrow');
    return spot._guideSpec('walk-pc',
      [compass, document.getElementById('tutorial-card')], compass, null,
      'Siga a ponta vermelha da bússola para encontrar o Bambu na praça central!',
      { counter: 'Passo 3 de 5', allowMovement: true });
  }

  const btn = document.getElementById('btn-mobile-interact');
  const target = spot.game?.mobileControls?._nearbyTarget;
  if (isShown(btn) && target?.kind === 'npc' && target.npc?.id === spot.tutorial.targetNpcId) {
    return spot._lockSpec('walk-talk', [btn],
      'Você achou o Bambu! Toque no botão Falar acima dele.', 'Passo 3 de 5');
  }
  const joystickZone = document.getElementById('mobile-joystick-zone');
  const compass = document.getElementById('tutorial-guide-arrow');
  return spot._guideSpec('walk', [joystickZone, compass], compass, null,
    'Siga a ponta vermelha da bússola para encontrar o Bambu na praça central!',
    { counter: 'Passo 3 de 5' });
}

function dialogueSpec(spot) {
  const modal = document.getElementById('ac-dialogue-modal');
  if (!isShown(modal)) return null;
  const choices = [...document.querySelectorAll('#ac-dialogue-choices .ac-choice-btn')];
  const accept = choices.find(b => /^(aceitar|iniciar)\b/i.test(b.innerText.trim()));
  if (accept) {
    return spot._lockSpec('dialogue-accept', [accept],
      `${verb(spot)} em Aceitar para começar a primeira missão!`, 'Passo 3 de 5');
  }
  const box = document.getElementById('ac-dialogue-box');
  const next = choices.find(b => b.classList.contains('ac-continue-btn'));
  return spot._guideSpec('dialogue-read', [box], next, centerOf(elRect(next, 0)),
    `Ouça as orientações do Bambu e ${verb(spot).toLowerCase()} em Próximo.`,
    { counter: 'Passo 3 de 5', keys: ['e', ' ', 'enter'] });
}

function studioSpec(spot) {
  const modal = document.getElementById('coding-modal');
  if (!isShown(modal)) return walkSpec(spot);
  const progress = spot.game?.scratchEngine?.getAssemblyProgress?.();
  const counter = 'Passo 4 de 5';
  if (!progress || progress.nextAction?.kind === 'ready') {
    return spot._lockSpec('studio-run', [document.getElementById('btn-run-lua')],
      `Tudo encaixado! ${verb(spot)} em Executar & Fabricar!`, counter);
  }
  const action = progress.nextAction;
  const slot = document.querySelector('.codekit-ghost-slot.is-next-slot') ||
    document.querySelector(`.codekit-ghost-slot[data-ghost-template-id="${action.template?.id || ''}"]`);
  if (action.kind === 'add') {
    const piece = document.querySelector('.palette-block.is-next-piece');
    spot._ensureVisible(piece, `studio-piece-${action.template?.id}`);
    return spot._lockSpec(`studio-piece-${action.template?.id}`, [piece, slot],
      `${verb(spot)} ou arraste a peça brilhando até o encaixe brilhando!`, counter);
  }
  const blockEl = action.block
    ? document.querySelector(`#scratch-workspace [data-instance-id="${action.block.instanceId}"]`)
    : null;
  return spot._lockSpec(`studio-fix-${action.kind}`, [blockEl, slot].filter(Boolean),
    'Ajuste a peça brilhando para encaixar certinho!', counter);
}

function tentItem(spot) {
  const items = spot.game?.inventorySystem?.getItems?.() || [];
  return items.find(it => /tent|tenda/i.test(`${it.id} ${it.name || ''}`));
}

function backpackSpec(spot) {
  const counter = 'Passo 5 de 5';
  const pc = isPc(spot);
  if (spot.game?.playModeInteraction?.activeMode) {
    const canvas = spot.game?.canvas;
    const player = spot.game?.player;
    const camera = spot.game?.camera;
    let ring = null;
    let handAt = null;
    if (player && camera && canvas) {
      const rect = canvas.getBoundingClientRect();
      const ts = spot.game?.tileMap?.tileSize || 64;
      const tl = camera.worldToScreen(HOUSING_PLOT.tx * ts, HOUSING_PLOT.ty * ts);
      const br = camera.worldToScreen((HOUSING_PLOT.tx + HOUSING_PLOT.w) * ts, (HOUSING_PLOT.ty + HOUSING_PLOT.h) * ts);
      ring = { x: rect.left + tl.x - 8, y: rect.top + tl.y - 8,
        w: Math.max(60, br.x - tl.x + 16), h: Math.max(60, br.y - tl.y + 16), r: 22 };
      handAt = { x: ring.x + ring.w / 2, y: ring.y + ring.h / 2 };
    }
    const allowEls = pc ? [canvas] : [canvas, document.getElementById('mobile-joystick-zone')];
    const spec = spot._guideSpec('place-ground', allowEls, null, handAt,
      `Ande até a área amarela ao norte da praça e ${verb(spot).toLowerCase()} nela para montar sua Tenda!`,
      { allowCanvas: true, allowMovement: true, counter });
    if (spec && ring) spec.rects = [ring];
    return spec;
  }

  if (pc) {
    const placeBtn = document.getElementById('btn-pocket-place');
    if (isShown(placeBtn)) {
      return spot._lockSpec('place-ground-btn', [placeBtn],
        'Clique em Colocar no Chão para posicionar a Tenda!', counter);
    }
  } else {
    const pillBtn = document.querySelector('#ac-mobile-action-pill.visible .ac-mobile-action-pill-btn');
    if (isShown(pillBtn)) {
      return spot._lockSpec('place-pill', [pillBtn],
        'Ande até a área amarela ao norte da praça e toque em Colocar no mapa para posicionar a Tenda!', counter,
        { allowEls: [document.getElementById('mobile-joystick-zone')], allowMovement: true });
    }
  }

  const dock = document.getElementById('backpack-modal');
  const dockState = dock?.dataset.dockState;
  if (dockState === 'expanded') {
    const tent = tentItem(spot);
    const slot = (tent && document.querySelector(
      `#backpack-items-grid .ac-pocket-slot[data-item-id="${tent.id}"]`)) ||
      document.querySelector('#backpack-items-grid .ac-pocket-slot.filled');
    if (slot && isShown(slot)) {
      spot._ensureVisible(slot, 'backpack-tent');
      return spot._lockSpec('backpack-tent', [slot],
        `${verb(spot)} na Tenda dentro da mochila!`, counter);
    }
    const itemsTab = document.querySelector('.backpack-tab[data-tab="items"]');
    return spot._lockSpec('backpack-tab', [itemsTab],
      `${verb(spot)} na aba Itens para achar a Tenda!`, counter);
  }
  if (dockState === 'compact') {
    if (pc) {
      return spot._lockSpec('backpack-expand',
        [document.getElementById('btn-dock-toggle-expand')],
        'Clique para expandir a mochila e achar a Tenda!', counter,
        { keys: ['b', 'i'] });
    }
    const tent = tentItem(spot);
    const slot = (tent && document.querySelector(`.ac-dock-slot[data-item-id="${tent.id}"]`)) ||
      document.querySelector('.ac-dock-slot.filled');
    const walkOpts = {
      allowEls: [document.getElementById('mobile-joystick-zone')],
      allowMovement: true
    };
    if (slot) {
      spot._ensureVisible(slot, 'backpack-tent');
      return spot._lockSpec('backpack-tent', [slot],
        'Toque na Tenda e ande até o norte da praça! Você pode andar com a bolsa aberta.', counter, walkOpts);
    }
    return spot._lockSpec('backpack-tab', [document.getElementById('btn-dock-cycle-tab')],
      'Toque para trocar de aba e achar a Tenda!', counter, walkOpts);
  }

  if (pc) {
    return spot._lockSpec('backpack-open-pc',
      [document.getElementById('ac-dock-collapsed-pill')],
      'O Bambu te deu uma Tenda pronta! Aperte B ou clique na mochila para abrir.',
      counter, { keys: ['b', 'i'] });
  }
  const backpackBtn = document.getElementById('btn-mobile-backpack');
  const target = isShown(backpackBtn) ? backpackBtn : document.getElementById('ac-dock-collapsed-pill');
  return spot._lockSpec('backpack-open', [target],
    'O Bambu te deu uma Tenda pronta! Toque na mochila para abrir.', counter);
}

export function resolveTutorialSpotlightSpec(spot) {
  const tutorial = spot.tutorial;
  if (!tutorial.isTutorialActive()) return null;
  if (spot.game?.mode !== 'play') return null;
  spot.mode = tutorial.isMobileTouchTutorialMode() ? 'touch' : 'pc';

  let spec = null;
  switch (tutorial.currentStep) {
    case 1: {
      const compass = document.getElementById('tutorial-guide-arrow');
      spec = spot._lockSpec('compass-first', [compass],
        `${verb(spot)} na bússola mágica para ver suas missões!`, 'Passo 1 de 5',
        isPc(spot) ? { keys: ['tab'] } : {});
      break;
    }
    case 2:
      if (isPc(spot)) {
        const keys = document.getElementById('tutorial-movement-keys');
        // Sem cursor sobre o WASD: o anel nas teclas já guia (pedido de Rennan)
        spec = spot._guideSpec('move-pc',
          [document.getElementById('tutorial-card')], keys,
          null, null, { allowMovement: true });
      } else {
        const zone = document.getElementById('mobile-joystick-zone');
        const base = document.getElementById('mobile-joystick-base');
        spec = spot._guideSpec('move', [zone], base, centerOf(elRect(base, 0)));
      }
      break;
    case 3:
      spec = dialogueSpec(spot) || walkSpec(spot);
      break;
    case 4:
      spec = dialogueSpec(spot) || studioSpec(spot);
      break;
    case 5:
      spec = backpackSpec(spot);
      break;
    default:
      spec = null;
  }
  if (spec) spec.inputMode = spot.mode;
  return spec;
}
