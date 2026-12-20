/**
 * TutorialSpotlightTargets.js - KidsLearnCode
 *
 * Resolve, a cada frame, qual é o alvo travado/guiado do tutorial
 * conforme o passo atual, no mobile (toque) e no PC (mouse/teclado).
 * Separado do overlay para manter os arquivos enxutos; quem desenha
 * e bloqueia é o TutorialSpotlight.
 */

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
        'Você achou o Bambu! Aperte E ou clique nele!', 'Passo 2 de 4',
        { keys: ['e'], hand: { at: { x: cx + 26, y: cy - 72 } } });
    }
    const compass = document.getElementById('tutorial-guide-arrow');
    return spot._guideSpec('walk-pc',
      [compass, document.getElementById('tutorial-card')], compass, null,
      'Siga a ponta vermelha da bússola para encontrar o Bambu na ilha!',
      { counter: 'Passo 2 de 4', allowMovement: true });
  }

  const btn = document.getElementById('btn-mobile-interact');
  const target = spot.game?.mobileControls?._nearbyTarget;
  if (isShown(btn) && target?.kind === 'npc' && target.npc?.id === spot.tutorial.targetNpcId) {
    return spot._lockSpec('walk-talk', [btn],
      'Você achou o Bambu! Toque no botão Falar acima dele.', 'Passo 2 de 4');
  }
  const joystickZone = document.getElementById('mobile-joystick-zone');
  const compass = document.getElementById('tutorial-guide-arrow');
  return spot._guideSpec('walk', [joystickZone, compass], compass, null,
    'Siga a ponta vermelha da bússola para encontrar o Bambu na ilha!',
    { counter: 'Passo 2 de 4' });
}

function dialogueSpec(spot) {
  const modal = document.getElementById('ac-dialogue-modal');
  if (!isShown(modal)) return null;
  const choices = [...document.querySelectorAll('#ac-dialogue-choices .ac-choice-btn')];
  const accept = choices.find(b => /^(aceitar|iniciar)\b/i.test(b.innerText.trim()));
  if (accept) {
    return spot._lockSpec('dialogue-accept', [accept],
      `${verb(spot)} em Aceitar para começar a primeira missão!`, 'Passo 2 de 4');
  }
  const box = document.getElementById('ac-dialogue-box');
  const next = choices.find(b => b.classList.contains('ac-continue-btn'));
  return spot._guideSpec('dialogue-read', [box], next, centerOf(elRect(next, 0)),
    `Ouça as orientações do Bambu e ${verb(spot).toLowerCase()} em Próximo.`,
    { counter: 'Passo 2 de 4', keys: ['e', ' ', 'enter'] });
}

function studioSpec(spot) {
  const modal = document.getElementById('coding-modal');
  if (!isShown(modal)) return walkSpec(spot);
  const progress = spot.game?.scratchEngine?.getAssemblyProgress?.();
  const counter = 'Passo 3 de 4';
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

function chairItem(spot) {
  const items = spot.game?.inventorySystem?.getItems?.() || [];
  return items.find(it => /chair|cadeira/i.test(`${it.id} ${it.name || ''}`));
}

function backpackSpec(spot) {
  const counter = 'Passo 4 de 4';
  const pc = isPc(spot);
  if (spot.game?.playModeInteraction?.activeMode) {
    const canvas = spot.game?.canvas;
    const player = spot.game?.player;
    const camera = spot.game?.camera;
    let ring = null;
    let handAt = null;
    if (player && camera && canvas) {
      const rect = canvas.getBoundingClientRect();
      const pos = camera.worldToScreen(player.x + 32, player.y + 32);
      const cx = rect.left + pos.x;
      const cy = rect.top + pos.y;
      ring = { x: cx - 86, y: cy - 86, w: 172, h: 172, r: 86 };
      handAt = { x: cx + 44, y: cy + 40 };
    }
    const allowEls = pc ? [canvas] : [canvas, document.getElementById('mobile-joystick-zone')];
    const spec = spot._guideSpec('place-ground', allowEls, null, handAt,
      `${verb(spot)} no chão para colocar a Cadeira e decorar a Ilha!`,
      { allowCanvas: true, allowMovement: true, counter });
    if (spec && ring) spec.rects = [ring];
    return spec;
  }

  if (pc) {
    const placeBtn = document.getElementById('btn-pocket-place');
    if (isShown(placeBtn)) {
      return spot._lockSpec('place-ground-btn', [placeBtn],
        'Clique em Colocar no Chão para posicionar a Cadeira!', counter);
    }
  } else {
    const pillBtn = document.querySelector('#ac-mobile-action-pill.visible .ac-mobile-action-pill-btn');
    if (isShown(pillBtn)) {
      return spot._lockSpec('place-pill', [pillBtn],
        'Toque em Colocar no mapa para posicionar a Cadeira!', counter);
    }
  }

  const dock = document.getElementById('backpack-modal');
  const dockState = dock?.dataset.dockState;
  if (dockState === 'expanded') {
    const chair = chairItem(spot);
    const slot = (chair && document.querySelector(
      `#backpack-items-grid .ac-pocket-slot[data-item-id="${chair.id}"]`)) ||
      document.querySelector('#backpack-items-grid .ac-pocket-slot.filled');
    if (slot && isShown(slot)) {
      spot._ensureVisible(slot, 'backpack-chair');
      return spot._lockSpec('backpack-chair', [slot],
        `${verb(spot)} na Cadeira dentro da mochila!`, counter);
    }
    const itemsTab = document.querySelector('.backpack-tab[data-tab="items"]');
    return spot._lockSpec('backpack-tab', [itemsTab],
      `${verb(spot)} na aba Itens para achar a Cadeira!`, counter);
  }
  if (dockState === 'compact') {
    if (pc) {
      return spot._lockSpec('backpack-expand',
        [document.getElementById('btn-dock-toggle-expand')],
        'Clique para expandir a mochila e achar a Cadeira!', counter,
        { keys: ['b', 'i'] });
    }
    const chair = chairItem(spot);
    const slot = (chair && document.querySelector(`.ac-dock-slot[data-item-id="${chair.id}"]`)) ||
      document.querySelector('.ac-dock-slot.filled');
    if (slot) {
      spot._ensureVisible(slot, 'backpack-chair');
      return spot._lockSpec('backpack-chair', [slot],
        'Toque na Cadeira dentro da mochila!', counter);
    }
    return spot._lockSpec('backpack-tab', [document.getElementById('btn-dock-cycle-tab')],
      'Toque para trocar de aba e achar a Cadeira!', counter);
  }

  if (pc) {
    return spot._lockSpec('backpack-open-pc',
      [document.getElementById('ac-dock-collapsed-pill')],
      'Você fabricou a Cadeira! Aperte B ou clique na mochila para abrir.',
      counter, { keys: ['b', 'i'] });
  }
  const backpackBtn = document.getElementById('btn-mobile-backpack');
  const target = isShown(backpackBtn) ? backpackBtn : document.getElementById('ac-dock-collapsed-pill');
  return spot._lockSpec('backpack-open', [target],
    'Você fabricou a Cadeira! Toque na mochila para abrir.', counter);
}

export function resolveTutorialSpotlightSpec(spot) {
  const tutorial = spot.tutorial;
  if (!tutorial.isTutorialActive()) return null;
  if (spot.game?.mode !== 'play') return null;
  spot.mode = tutorial.isMobileTouchTutorialMode() ? 'touch' : 'pc';

  let spec = null;
  switch (tutorial.currentStep) {
    case 1:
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
    case 2:
      spec = dialogueSpec(spot) || walkSpec(spot);
      break;
    case 3:
      spec = dialogueSpec(spot) || studioSpec(spot);
      break;
    case 4:
      spec = backpackSpec(spot);
      break;
    default:
      spec = null;
  }
  if (spec) spec.inputMode = spot.mode;
  return spec;
}
