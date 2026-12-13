/**
 * TutorialManager.js - KidsLearnCode
 * 
 * Interactive, playable step-by-step onboarding tutorial designed specifically for young children.
 * Guides children through basic movement (WASD), NPC interaction, first code challenge with
 * full mentor dialogue tour, backpack usage and object placement with animated visual pointers.
 */

import { soundFX } from './SoundFX.js';

export class TutorialManager {
  constructor(game) {
    this.game = game;
    this.currentStep = 0; // 0 = not started, 1 = movement, 2 = mentor, 3 = coding, 4 = backpack, 5 = finished
    this.movementKeysPressed = { w: false, a: false, s: false, d: false };
    this.isCompleted = false;
    this.tutorialOverlay = null;
    this.guideArrow = null;
    this.targetNpcId = 'npc_monkey_builder';
    this.codingCoachStep = 0;
    this.codingStudioTourStep = 0; // 0 = none, 1 = palette, 2 = workspace, 3 = code, 4 = craft

    this.init();
  }

  init() {
    // Load completion state from local storage
    const saved = localStorage.getItem('kidslearncode_tutorial_completed');
    if (saved === 'true') {
      this.isCompleted = true;
      this.currentStep = 5;
    }

    this.createTutorialDOM();
    this.setupListeners();
    this.setupCodingStudioTourEvents();
  }

  createTutorialDOM() {
    // Main Tutorial Container
    const container = document.createElement('div');
    container.id = 'tutorial-hud-container';
    container.className = 'tutorial-hud-container';
    container.style.display = 'none';

    container.innerHTML = `
      <!-- Tutorial Banner Card (Top Center) -->
      <div id="tutorial-card" class="tutorial-card">
        <div class="tutorial-mentor-avatar">
          <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
          </svg>
        </div>
        <div class="tutorial-content">
          <div class="tutorial-title-row">
            <span class="tutorial-badge">Aprenda a Jogar</span>
            <span id="tutorial-step-counter" class="tutorial-step-counter">Passo 1 de 4</span>
          </div>
          <p id="tutorial-text" class="tutorial-text">Use as teclas [W] [A] [S] [D] ou as Setas do teclado para caminhar pela Ilha!</p>
        </div>
      </div>

      <!-- Step 1: Animated Movement Keys Visualizer -->
      <div id="tutorial-movement-keys" class="tutorial-movement-keys" style="display: none;">
        <div class="tutorial-key-row">
          <div class="tut-key" id="tut-key-w">W</div>
        </div>
        <div class="tutorial-key-row">
          <div class="tut-key" id="tut-key-a">A</div>
          <div class="tut-key" id="tut-key-s">S</div>
          <div class="tut-key" id="tut-key-d">D</div>
        </div>
        <span class="tut-keys-hint">Pressione as teclas para dar seus primeiros passos!</span>
      </div>

      <!-- Directional Guide Arrow pointing to NPC -->
      <div id="tutorial-guide-arrow" class="tutorial-guide-arrow" style="display: none;">
        <div class="tutorial-guide-arrow-icon" id="tutorial-guide-arrow-icon">
          <svg id="tutorial-guide-arrow-svg" viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="12" y1="19" x2="12" y2="5"></line>
            <polyline points="5 12 12 5 19 12"></polyline>
          </svg>
        </div>
        <span id="tutorial-arrow-label">Siga até Bambu</span>
      </div>

      <!-- Interactive Coding Challenge Coach Overlay -->
      <div id="tutorial-coding-coach" class="tutorial-coding-coach" style="display: none;">
        <div id="tutorial-coach-pointer" class="tutorial-coach-pointer">
          <div class="coach-hand">
            <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="#7a583e" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 11V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v0"></path>
              <path d="M14 10V4a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v2"></path>
              <path d="M10 10.5V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v8"></path>
              <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"></path>
            </svg>
          </div>
          <div id="coach-speech-bubble" class="coach-speech-bubble">
            <span id="coach-message">Esta é a sua peça de bloco mágica! Clique nela para adicionar à Mesa de Montagem!</span>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(container);
    this.tutorialOverlay = container;
  }

  setupListeners() {
    // Movement key listeners for Step 1
    window.addEventListener('keydown', (e) => {
      if (this.currentStep === 1) {
        const key = e.key.toLowerCase();
        let changed = false;

        if (key === 'w' || key === 'arrowup') {
          this.movementKeysPressed.w = true;
          document.getElementById('tut-key-w')?.classList.add('pressed');
          changed = true;
        } else if (key === 'a' || key === 'arrowleft') {
          this.movementKeysPressed.a = true;
          document.getElementById('tut-key-a')?.classList.add('pressed');
          changed = true;
        } else if (key === 's' || key === 'arrowdown') {
          this.movementKeysPressed.s = true;
          document.getElementById('tut-key-s')?.classList.add('pressed');
          changed = true;
        } else if (key === 'd' || key === 'arrowright') {
          this.movementKeysPressed.d = true;
          document.getElementById('tut-key-d')?.classList.add('pressed');
          changed = true;
        }

        if (changed) {
          this.checkMovementStepCompletion();
        }
      }
    });

    // Keep onboarding overlays cleanly above the inventory dock on viewport resize
    window.addEventListener('resize', () => {
      this.updateSafeOverlayPositions();
    });
  }

  setupCodingStudioTourEvents() {
    const btnNext = document.getElementById('btn-tutorial-next');
    const btnSkip = document.getElementById('btn-tutorial-skip');

    btnNext?.addEventListener('click', () => {
      soundFX.playPop(1.1);
      this.advanceCodingStudioTour();
    });

    btnSkip?.addEventListener('click', () => {
      soundFX.playPop(0.8);
      this.closeCodingStudioTour();
    });
  }

  hideTutorial() {
    if (this.tutorialOverlay) {
      this.tutorialOverlay.style.display = 'none';
    }
    const arrow = document.getElementById('tutorial-guide-arrow');
    if (arrow) arrow.style.display = 'none';
  }

  startTutorial(forceRestart = false) {
    if (forceRestart) {
      this.isCompleted = false;
      this.currentStep = 0;
      this.movementKeysPressed = { w: false, a: false, s: false, d: false };
      localStorage.removeItem('kidslearncode_tutorial_completed');
      localStorage.removeItem('kidslearncode_coding_tour_done');
      ['w', 'a', 's', 'd'].forEach(k => {
        document.getElementById(`tut-key-${k}`)?.classList.remove('pressed');
      });
    }
    if (this.isCompleted) return;
    this.currentStep = 1;
    this.showStep1Movement();
  }

  showStep1Movement() {
    if (!this.tutorialOverlay) return;
    this.tutorialOverlay.style.opacity = '1';
    this.tutorialOverlay.style.display = 'block';

    const card = document.getElementById('tutorial-card');
    const text = document.getElementById('tutorial-text');
    const counter = document.getElementById('tutorial-step-counter');
    const keysVisualizer = document.getElementById('tutorial-movement-keys');
    const arrow = document.getElementById('tutorial-guide-arrow');

    if (card) card.style.display = 'flex';
    if (counter) counter.innerText = 'Passo 1 de 4';
    if (text) text.innerText = 'Use as teclas [W] [A] [S] [D] ou as Setas do teclado para caminhar pela Ilha!';
    if (keysVisualizer) {
      keysVisualizer.style.opacity = '1';
      keysVisualizer.style.display = 'flex';
    }
    if (arrow) arrow.style.display = 'none';
    this.updateSafeOverlayPositions();
  }

  checkMovementStepCompletion() {
    const { w, a, s, d } = this.movementKeysPressed;
    if (w && a && s && d) {
      soundFX.playSuccess();
      const keysVisualizer = document.getElementById('tutorial-movement-keys');
      if (keysVisualizer) {
        keysVisualizer.style.opacity = '0';
        setTimeout(() => (keysVisualizer.style.display = 'none'), 400);
      }

      setTimeout(() => {
        this.advanceToStep2NPC();
      }, 600);
    }
  }

  advanceToStep2NPC() {
    this.currentStep = 2;
    const text = document.getElementById('tutorial-text');
    const counter = document.getElementById('tutorial-step-counter');
    const arrow = document.getElementById('tutorial-guide-arrow');

    if (counter) counter.innerText = 'Passo 2 de 4';
    if (text) text.innerText = 'Excelente! Encontre Bambu, o Engenheiro na Ilha e pressione [E] para falar com ele!';
    if (arrow) arrow.style.display = 'flex';
    this.updateSafeOverlayPositions();
    this.updateGuideArrowDirection(this.game?.player);
  }

  onNPCDialogueOpened(npcId) {
    if (this.currentStep === 2) {
      const arrow = document.getElementById('tutorial-guide-arrow');
      if (arrow) arrow.style.display = 'none';

      const text = document.getElementById('tutorial-text');
      if (text) text.innerText = 'Ouça as orientações do mentor e aceite a primeira missão para abrir o Estúdio!';
    }
  }

  onCodingModalOpened() {
    // When code studio opens, start the guided mentor tour
    const tourAlreadyDone = localStorage.getItem('kidslearncode_coding_tour_done') === 'true';
    if (!tourAlreadyDone || this.currentStep === 2 || this.currentStep === 3) {
      this.currentStep = 3;
      this.startCodingStudioTour();
    }
  }

  startCodingStudioTour() {
    this.codingStudioTourStep = 1;
    const overlay = document.getElementById('coding-tutorial-overlay');
    if (overlay) overlay.style.display = 'block';
    this.renderCodingStudioTourStep();
  }

  advanceCodingStudioTour() {
    this.codingStudioTourStep++;
    if (this.codingStudioTourStep > 4) {
      this.closeCodingStudioTour();
    } else {
      this.renderCodingStudioTourStep();
    }
  }

  renderCodingStudioTourStep() {
    const tag = document.getElementById('coding-tutorial-step-tag');
    const msg = document.getElementById('coding-tutorial-text');
    const btnNext = document.getElementById('btn-tutorial-next');

    // Clear previous spotlights
    document.querySelectorAll('.tutorial-spotlight-panel').forEach(el => el.classList.remove('tutorial-spotlight-panel'));

    const paletteCol = document.querySelector('.codekit-palette-col');
    const workspaceCol = document.querySelector('.codekit-workspace-col');
    const codeCol = document.querySelector('.codekit-code-col');
    const craftBtn = document.getElementById('btn-run-lua');

    if (this.codingStudioTourStep === 1) {
      if (tag) tag.innerText = 'Passo 1 de 4: Paleta de Peças';
      if (msg) msg.innerText = 'À esquerda fica a Paleta de Peças: aqui você encontra as peças mágicas de variáveis, ações e feitiços!';
      if (btnNext) btnNext.innerText = 'Próximo';
      if (paletteCol) paletteCol.classList.add('tutorial-spotlight-panel');
    } else if (this.codingStudioTourStep === 2) {
      if (tag) tag.innerText = 'Passo 2 de 4: Mesa de Montagem';
      if (msg) msg.innerText = 'No centro fica a Mesa de Montagem: arraste ou clique nas peças da paleta para conectá-las como um quebra-cabeça!';
      if (btnNext) btnNext.innerText = 'Próximo';
      if (workspaceCol) workspaceCol.classList.add('tutorial-spotlight-panel');
    } else if (this.codingStudioTourStep === 3) {
      if (tag) tag.innerText = 'Passo 3 de 4: Código Lua em Tempo Real';
      if (msg) msg.innerText = 'À direita fica o Código Lua: cada bloco que você conecta é traduzido na mesma hora para código de programação real!';
      if (btnNext) btnNext.innerText = 'Próximo';
      if (codeCol) codeCol.classList.add('tutorial-spotlight-panel');
    } else if (this.codingStudioTourStep === 4) {
      if (tag) tag.innerText = 'Passo 4 de 4: Montar e Fabricar';
      if (msg) msg.innerText = 'Quando as peças estiverem encaixadas, clique em "Montar & Fabricar Item" para dar vida à sua criação na Ilha!';
      if (btnNext) btnNext.innerText = 'Vamos Começar!';
      if (craftBtn) craftBtn.classList.add('tutorial-spotlight-panel');
    }
  }

  closeCodingStudioTour() {
    this.codingStudioTourStep = 0;
    localStorage.setItem('kidslearncode_coding_tour_done', 'true');
    document.querySelectorAll('.tutorial-spotlight-panel').forEach(el => el.classList.remove('tutorial-spotlight-panel'));
    const overlay = document.getElementById('coding-tutorial-overlay');
    if (overlay) overlay.style.display = 'none';
  }

  onBlockAddedToWorkspace() {
    soundFX.playSnap();
  }

  onCodingChallengeCompleted() {
    this.closeCodingStudioTour();
    document.querySelectorAll('.tut-highlight').forEach(el => el.classList.remove('tut-highlight'));

    // Advance to Step 4: Backpack
    this.currentStep = 4;
    const card = document.getElementById('tutorial-card');
    const text = document.getElementById('tutorial-text');
    const counter = document.getElementById('tutorial-step-counter');

    if (card) card.style.display = 'flex';
    if (text) text.innerText = 'Você fabricou a Cadeira! Pressione [B] para abrir sua Bolsa e ver seu novo item!';
    if (counter) counter.innerText = 'Passo 4 de 4';
  }

  onBackpackOpened() {
    if (this.currentStep === 4) {
      const text = document.getElementById('tutorial-text');
      if (text) text.innerText = 'Selecione o item no bolso e clique em "Colocar no Chão" para decorar a Ilha!';
    }
  }

  onItemPlacedOnGround() {
    if (this.currentStep === 4) {
      this.finishTutorial();
    }
  }

  finishTutorial() {
    this.currentStep = 5;
    this.isCompleted = true;
    localStorage.setItem('kidslearncode_tutorial_completed', 'true');
    if (this.game?.player) {
      this.game.player.tutorialCompleted = true;
      this.game.saveGameToStorage?.(true);
    }

    const card = document.getElementById('tutorial-card');
    const text = document.getElementById('tutorial-text');
    const counter = document.getElementById('tutorial-step-counter');

    if (counter) counter.innerText = 'Tutorial Concluído!';
    if (text) text.innerText = 'Parabéns, Jovem Engenheiro! Explore a Ilha Lua, converse com outros mentores e crie o que quiser!';

    soundFX.playSuccess();
    if (this.game && this.game.showToast) {
      this.game.showToast('Tutorial Concluído! A Ilha Lua agora é sua!', 4000);
    }

    setTimeout(() => {
      if (this.tutorialOverlay) {
        this.tutorialOverlay.style.opacity = '0';
        this.tutorialOverlay.style.transition = 'opacity 0.6s ease';
        setTimeout(() => {
          this.tutorialOverlay.style.display = 'none';
        }, 600);
      }
    }, 4500);
  }

  getInventoryDockMetrics() {
    const dockEl = document.getElementById('backpack-modal');
    if (!dockEl || dockEl.classList.contains('is-hidden')) {
      return { visible: false, expanded: false, top: window.innerHeight - 24 };
    }
    const computed = window.getComputedStyle(dockEl);
    if (computed.display === 'none' || computed.visibility === 'hidden') {
      return { visible: false, expanded: false, top: window.innerHeight - 24 };
    }
    const rect = dockEl.getBoundingClientRect();
    const expanded = dockEl.dataset.dockState === 'expanded' || dockEl.classList.contains('state-expanded');
    return {
      visible: rect.width > 0 && rect.height > 0,
      expanded,
      top: rect.height > 0 ? rect.top : window.innerHeight - 24
    };
  }

  updateSafeOverlayPositions() {
    const dock = this.getInventoryDockMetrics();

    // Step 1: WASD onboarding keys must never overlap the inventory dock
    const keysVisualizer = document.getElementById('tutorial-movement-keys');
    if (keysVisualizer && keysVisualizer.style.display !== 'none') {
      if (dock.visible && dock.expanded) {
        keysVisualizer.style.visibility = 'hidden';
      } else {
        keysVisualizer.style.visibility = 'visible';
        const safeBottom = dock.visible
          ? Math.max(168, Math.ceil(window.innerHeight - dock.top) + 20)
          : 80;
        keysVisualizer.style.bottom = `${safeBottom}px`;
      }
    }

    // Step 2: Directional guide arrow must also stay cleanly above the inventory dock
    const arrow = document.getElementById('tutorial-guide-arrow');
    if (arrow && arrow.style.display !== 'none') {
      if (dock.visible && dock.expanded) {
        arrow.style.visibility = 'hidden';
      } else {
        arrow.style.visibility = 'visible';
        const arrowW = arrow.offsetWidth || 140;
        const arrowH = arrow.offsetHeight || 72;
        const screenX = (window.innerWidth - arrowW) / 2;
        const safeTop = dock.visible
          ? Math.max(148, Math.min(window.innerHeight - arrowH - 24, Math.floor(dock.top - arrowH - 20)))
          : window.innerHeight - 110;
        arrow.style.left = `${Math.round(screenX)}px`;
        arrow.style.top = `${Math.round(safeTop)}px`;
      }
    }
  }

  setGuideTarget(npcId = 'npc_monkey_builder', label = null) {
    this.targetNpcId = npcId;
    if (label) {
      const labelEl = document.getElementById('tutorial-arrow-label');
      if (labelEl) labelEl.innerText = label;
    }
  }

  getTargetNPCPosition(npcId = this.targetNpcId) {
    if (!npcId || !this.game) return null;

    // 1. Live NPCEntity from NPCManager (includes autonomous wander movement)
    const entities = this.game.npcManager?.entities;
    if (entities) {
      for (const entity of entities.values()) {
        if (entity && entity.id === npcId) {
          return typeof entity.getCenter === 'function'
            ? entity.getCenter()
            : { x: entity.x + 32, y: entity.y + 32 };
        }
      }
    }

    // 2. Fallback: scan TileMap layers if NPCManager hasn't spawned the entity yet
    const tileMap = this.game.tileMap;
    if (tileMap && tileMap.layers) {
      const tileSize = tileMap.tileSize || 64;
      for (const layerName of ['characters', 'solid', 'decor']) {
        const layer = tileMap.layers[layerName];
        if (!layer) continue;
        for (const [key, cell] of layer.entries()) {
          if (cell && cell.isRoot === false) continue;
          const tileId = (typeof cell === 'object' && cell !== null) ? cell.tileId : cell;
          if (tileId === npcId) {
            const [tx, ty] = key.split(',').map(Number);
            return { x: tx * tileSize + tileSize / 2, y: ty * tileSize + tileSize / 2 };
          }
        }
      }
    }

    return null;
  }

  updateGuideArrowDirection(player) {
    if (!player) return;
    const arrow = document.getElementById('tutorial-guide-arrow');
    const arrowSvg = document.getElementById('tutorial-guide-arrow-svg');
    if (!arrow || !arrowSvg || arrow.style.display === 'none') return;

    const targetPos = this.getTargetNPCPosition(this.targetNpcId);
    if (!targetPos) return;

    const playerCenterX = player.x + (player.width || 64) / 2;
    const playerCenterY = player.y + (player.height || 64) / 2;
    const dx = targetPos.x - playerCenterX;
    const dy = targetPos.y - playerCenterY;

    if (Math.hypot(dx, dy) < 1) return;

    const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    arrowSvg.style.transform = `rotate(${angleDeg.toFixed(1)}deg)`;
  }

  getPlayerIsland(player) {
    const ts = this.game?.tileMap?.tileSize || 64;
    const tx = Math.floor(((player?.x || 0) + 32) / ts);
    const ty = Math.floor(((player?.y || 0) + 32) / ts);
    if (tx <= -24) return 'ilha_vulcanica';
    if (ty >= 42) return 'ilha_glacial';
    if (tx >= 85) return 'ilha_tempestade';
    return 'ilha_lua';
  }

  findNearestEntityOrTile(targetId, player, matchPrefix = false) {
    const px = (player?.x || 0) + 32;
    const py = (player?.y || 0) + 32;
    let best = null;
    let bestDist = Infinity;

    const consider = (x, y) => {
      const d = Math.hypot(x - px, y - py);
      if (d < bestDist) {
        bestDist = d;
        best = { x, y };
      }
    };

    const npcManager = this.game?.npcManager;
    if (npcManager?.entities) {
      for (const npc of npcManager.entities.values()) {
        const id = String(npc.id || npc.tileId || '');
        if (matchPrefix ? id.startsWith(targetId) : id === targetId) {
          consider(npc.x + 32, npc.y + 32);
        }
      }
    }

    const dm = this.game?.dragonManager;
    if (dm?.wildDragons) {
      for (const wd of dm.wildDragons.values()) {
        const id = String(wd.tileId || wd.speciesId || wd.catalog?.id || '');
        if (matchPrefix ? id.startsWith(targetId) : id === targetId) {
          consider(wd.x + 32, wd.y + 32);
        }
      }
    }

    const tileMap = this.game?.tileMap;
    if (!best && tileMap?.layers) {
      const ts = tileMap.tileSize || 64;
      for (const layerName of ['characters', 'solid', 'decor', 'overhead']) {
        const layer = tileMap.layers[layerName];
        if (!layer) continue;
        for (const [key, cell] of layer.entries()) {
          if (cell && cell.isRoot === false) continue;
          const id = String((typeof cell === 'object' && cell !== null) ? (cell.tileId || '') : (cell || ''));
          if (matchPrefix ? id.startsWith(targetId) : id === targetId) {
            const [tx, ty] = key.split(',').map(Number);
            consider(tx * ts + ts * 0.5, ty * ts + ts * 0.5);
          }
        }
      }
    }

    return best;
  }

  resolveSmartObjectiveTarget(player) {
    if (!this.game || typeof this.game.getCurrentPlayerObjective !== 'function') return null;
    if (this.game.mode !== 'play' || this.game.indoorSceneManager?.isInIndoorScene?.()) return null;
    const obj = this.game.getCurrentPlayerObjective();
    if (!obj || !obj.targetId) return null;

    const currentIsland = this.getPlayerIsland(player);
    if (obj.targetIsland && obj.targetIsland !== currentIsland) {
      // Objetivo em outra ilha: aponta inteligentemente para o Barco / Barnabé mais próximo na ilha atual
      const ferryPos =
        this.findNearestEntityOrTile('npc_alligator_ferryman', player, false) ||
        this.findNearestEntityOrTile('struct_barnabe_ferry', player, true);
      if (ferryPos) {
        return { x: ferryPos.x, y: ferryPos.y, label: 'Baleia Guardiã (Cais)' };
      }
    }

    const targetPos = this.findNearestEntityOrTile(obj.targetId, player, false);
    if (!targetPos) return null;
    return { x: targetPos.x, y: targetPos.y, label: obj.targetName || 'Objetivo' };
  }

  updateSmartObjectiveArrow(player) {
    if (!player) return;
    if (!document.getElementById('tutorial-guide-arrow') && typeof this.injectOverlayDOM === 'function') {
      this.injectOverlayDOM();
    }
    const arrow = document.getElementById('tutorial-guide-arrow');
    const arrowSvg = document.getElementById('tutorial-guide-arrow-svg');
    const labelEl = document.getElementById('tutorial-arrow-label');
    if (!arrow || !arrowSvg) return;

    const target = this.resolveSmartObjectiveTarget(player);
    if (!target) {
      arrow.style.display = 'none';
      return;
    }

    const playerCenterX = player.x + (player.width || 64) / 2;
    const playerCenterY = player.y + (player.height || 64) / 2;
    const dx = target.x - playerCenterX;
    const dy = target.y - playerCenterY;
    const dist = Math.hypot(dx, dy);

    if (dist < 140) {
      arrow.style.display = 'none';
      return;
    }

    arrow.style.display = 'flex';
    arrow.style.visibility = 'visible';
    if (labelEl) labelEl.textContent = target.label;
    const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    arrowSvg.style.transform = `rotate(${angleDeg.toFixed(1)}deg)`;
    this.updateSafeOverlayPositions();
  }

  update(camera, player) {
    if (!player) return;
    if (this.currentStep === 1 || this.currentStep === 2) {
      this.updateSafeOverlayPositions();
      if (this.currentStep === 2) {
        this.updateGuideArrowDirection(player);
      }
      return;
    }
    // Fora do tutorial: seta inteligente permanente apontando para o objetivo atual
    this.updateSmartObjectiveArrow(player);
  }
}
