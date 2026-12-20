/**
 * TutorialSpotlightTargets.js - KidsLearnCode
 *
 * Resolve, a cada frame, qual é o alvo travado/guiado do tutorial mobile
 * conforme o passo atual. Separado do overlay para manter os arquivos
 * enxutos; quem desenha e bloqueia é o TutorialSpotlight.
 */

export const elRect = (el, pad = 8) => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return null;
  return { x: r.left - pad, y: r.top - pad, w: r.width + pad * 2, h: r.height + pad * 2, r: 18 };
};
export const centerOf = (rect) => rect ? { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 } : null;
export const isShown = (el) => Boolean(el && el.getClientRects().length && el.style.display !== 'none');

function walkSpec(spot) {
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
      'Toque em Aceitar para começar a primeira missão!', 'Passo 2 de 4');
  }
  const box = document.getElementById('ac-dialogue-box');
  const next = choices.find(b => b.classList.contains('ac-continue-btn'));
  return spot._guideSpec('dialogue-read', [box], next, centerOf(elRect(next, 0)),
    'Ouça as orientações do Bambu e toque em Próximo.', { counter: 'Passo 2 de 4' });
}

function studioSpec(spot) {
  const modal = document.getElementById('coding-modal');
  if (!isShown(modal)) return walkSpec(spot);
  const progress = spot.game?.scratchEngine?.getAssemblyProgress?.();
  const counter = 'Passo 3 de 4';
  if (!progress || progress.nextAction?.kind === 'ready') {
    return spot._lockSpec('studio-run', [document.getElementById('btn-run-lua')],
      'Tudo encaixado! Toque em Executar & Fabricar!', counter);
  }
  const action = progress.nextAction;
  const slot = document.querySelector('.codekit-ghost-slot.is-next-slot') ||
    document.querySelector(`.codekit-ghost-slot[data-ghost-template-id="${action.template?.id || ''}"]`);
  if (action.kind === 'add') {
    const piece = document.querySelector('.palette-block.is-next-piece');
    spot._ensureVisible(piece, `studio-piece-${action.template?.id}`);
    return spot._lockSpec(`studio-piece-${action.template?.id}`, [piece, slot],
      'Toque ou arraste a peça brilhando até o encaixe brilhando!', counter);
  }
  const blockEl = action.block
    ? document.querySelector(`#scratch-workspace [data-instance-id="${action.block.instanceId}"]`)
    : null;
  return spot._lockSpec(`studio-fix-${action.kind}`, [blockEl, slot].filter(Boolean),
    'Ajuste a peça brilhando para encaixar certinho!', counter);
}

function backpackSpec(spot) {
  const counter = 'Passo 4 de 4';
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
    const spec = spot._guideSpec('place-ground',
      [canvas, document.getElementById('mobile-joystick-zone')], null, handAt,
      'Toque no chão para colocar a Cadeira e decorar a Ilha!');
    if (spec && ring) spec.rects = [ring];
    if (spec) spec.counter = counter;
    return spec;
  }

  const pillBtn = document.querySelector('#ac-mobile-action-pill.visible .ac-mobile-action-pill-btn');
  if (isShown(pillBtn)) {
    return spot._lockSpec('place-pill', [pillBtn],
      'Toque em Colocar no mapa para posicionar a Cadeira!', counter);
  }

  const dock = document.getElementById('backpack-modal');
  const dockOpen = dock?.dataset.dockState === 'compact' || dock?.dataset.dockState === 'expanded';
  if (dockOpen) {
    const items = spot.game?.inventorySystem?.getItems?.() || [];
    const chair = items.find(it => /chair|cadeira/i.test(`${it.id} ${it.name || ''}`));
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

  const backpackBtn = document.getElementById('btn-mobile-backpack');
  const target = isShown(backpackBtn) ? backpackBtn : document.getElementById('ac-dock-collapsed-pill');
  return spot._lockSpec('backpack-open', [target],
    'Você fabricou a Cadeira! Toque na mochila para abrir.', counter);
}

export function resolveTutorialSpotlightSpec(spot) {
  const tutorial = spot.tutorial;
  if (!tutorial.isMobileTouchTutorialMode() || !tutorial.isTutorialActive()) return null;
  if (spot.game?.mode !== 'play') return null;

  switch (tutorial.currentStep) {
    case 1: {
      const zone = document.getElementById('mobile-joystick-zone');
      const base = document.getElementById('mobile-joystick-base');
      return spot._guideSpec('move', [zone], base, centerOf(elRect(base, 0)));
    }
    case 2:
      return dialogueSpec(spot) || walkSpec(spot);
    case 3:
      return dialogueSpec(spot) || studioSpec(spot);
    case 4:
      return backpackSpec(spot);
    default:
      return null;
  }
}
