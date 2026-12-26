import { ring } from './KrekaRing.js';
/**
 * TutorialManager.js - KidsLearnCode
 * 
 * Interactive, playable step-by-step onboarding tutorial designed specifically for young children.
 * Guides children through basic movement (WASD), NPC interaction, first code challenge with
 * full mentor dialogue tour, backpack usage and object placement with animated visual pointers.
 */

import { soundFX } from './SoundFX.js';
import { TutorialSpotlight } from './TutorialSpotlight.js';
import { HOUSING_PLOT } from './PlayerHousing.js';

export class TutorialManager {
  constructor(game) {
    this.game = game;
    this.currentStep = 0; // 0 = not started, 1 = compass, 2 = movement, 3 = mentor, 4 = coding, 5 = backpack, 6 = finished
    this.movementKeysPressed = { w: false, a: false, s: false, d: false };
    this.isCompleted = false;
    this.tutorialOverlay = null;
    this.compassLayer = null;
    this.guideArrow = null;
    this.questTrackerEl = null;
    this.isQuestTrackerOpen = false;
    this._lastQuestTrackerTitle = '';
    this._isGlidingCompass = false;
    this._mobileHardwareKeyboardDetected = false;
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
      this.currentStep = 6;
    }

    this.createTutorialDOM();
    // Spotlight travado do tutorial mobile (desktop não usa)
    this.spotlight = new TutorialSpotlight(game, this);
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
            <span id="tutorial-step-counter" class="tutorial-step-counter">Passo 1 de 5</span>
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
            <svg class="ac-organic-bg" viewBox="-0.02 -0.04 1.04 1.08" preserveAspectRatio="none" aria-hidden="true">
              <path class="ac-organic-bg-path" d="M0.501,0.005 L0.501,0.005 L0.523,0.005 L0.549,0.006 C0.704,0.01,0.796,0.017,0.825,0.027 L0.827,0.028 C0.872,0.045,0.939,0.044,0.978,0.17 C1,0.254,1,0.365,0.99,0.505 L0.988,0.513 C0.979,0.558,0.971,0.598,0.965,0.633 C0.956,0.689,0.979,0.77,0.964,0.865 C0.953,0.928,0.921,0.966,0.869,0.979 C0.821,0.986,0.773,0.992,0.726,0.995 L0.712,0.996 L0.694,0.997 C0.648,1,0.586,1,0.507,1 L0.501,1 L0.464,1 C0.385,1,0.325,0.998,0.283,0.995 C0.234,0.992,0.184,0.987,0.133,0.979 C0.081,0.966,0.05,0.928,0.039,0.865 C0.023,0.77,0.047,0.689,0.037,0.633 C0.031,0.595,0.023,0.552,0.013,0.505 C-0.006,0.365,-0.002,0.254,0.024,0.17 C0.064,0.045,0.13,0.045,0.174,0.028 L0.175,0.028 C0.204,0.017,0.303,0.009,0.474,0.005 L0.501,0.005 Z" vector-effect="non-scaling-stroke"></path>
            </svg>
            <span id="coach-message">Esta é a sua peça de bloco mágica! Clique nela para adicionar à Mesa de Montagem!</span>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(container);
    this.tutorialOverlay = container;
    this.ensureCompassDOM();
  }

  getBrassCompassSvgMarkup(needleId = 'tutorial-guide-arrow-svg') {
    return `
      <svg viewBox="0 0 48 48" width="44" height="44" style="display:block;width:100%;height:100%;" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#f7f1de" stroke="#8f621f" stroke-width="2.6"/>
        <circle cx="24" cy="24" r="18" fill="none" stroke="#d4a24c" stroke-width="1.4" stroke-dasharray="2 3"/>
        <line x1="24" y1="5" x2="24" y2="9" stroke="#7a583e" stroke-width="2" stroke-linecap="round"/>
        <line x1="24" y1="39" x2="24" y2="43" stroke="#7a583e" stroke-width="2" stroke-linecap="round"/>
        <line x1="5" y1="24" x2="9" y2="24" stroke="#7a583e" stroke-width="2" stroke-linecap="round"/>
        <line x1="39" y1="24" x2="43" y2="24" stroke="#7a583e" stroke-width="2" stroke-linecap="round"/>
        <g id="${needleId}">
          <polygon points="24,8 28.5,24 24,21.5 19.5,24" fill="#dc2626" stroke="#7f1d1d" stroke-width="1" stroke-linejoin="round"/>
          <polygon points="24,40 28.5,24 24,26.5 19.5,24" fill="#d6c6a5" stroke="#7a583e" stroke-width="1" stroke-linejoin="round"/>
          <circle cx="24" cy="24" r="3.2" fill="#f59e0b" stroke="#7a583e" stroke-width="1.2"/>
        </g>
      </svg>`;
  }

  ensureCompassDOM() {
    let layer = document.getElementById('compass-hud-layer');
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'compass-hud-layer';
      layer.className = 'compass-hud-layer';
      layer.innerHTML = `
        <button type="button" id="hud-lantern-btn" class="hud-lantern-btn" style="display: none;" title="Ligar/Desligar Lanterna [L]" aria-label="Lanterna">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="none" aria-hidden="true">
            <rect x="5" y="2" width="14" height="3.2" rx="1.6" fill="currentColor" fill-opacity="0.82"/>
            <path d="M5.5 6.4h13c0 1.9-1.9 2.6-2.2 4.3v9.3a2 2 0 0 1-2 2H9.7a2 2 0 0 1-2-2v-9.3C7.4 9 5.5 8.3 5.5 6.4Zm6.5 5.1a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z" fill="currentColor"/>
          </svg>
        </button>
        <div id="tutorial-guide-arrow" class="tutorial-guide-arrow" style="display: none;" role="button" tabindex="0" title="Bússola de Missões [Tab]" aria-label="Bússola de Missões">
          <div class="tutorial-guide-arrow-icon" id="tutorial-guide-arrow-icon">
            ${this.getBrassCompassSvgMarkup('tutorial-guide-arrow-svg')}
          </div>
        </div>
        <aside id="quest-tracker-hud" class="quest-tracker-hud" aria-live="polite" aria-hidden="true">
          <div class="quest-tracker-header">
            <svg class="quest-tracker-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
              <polygon points="12,2 21,12 12,22 3,12" fill="#f59e0b" stroke="#b45309" stroke-width="2" stroke-linejoin="round"></polygon>
              <polygon points="12,5 17,12 12,12 7,12" fill="#fde047" opacity="0.75"></polygon>
            </svg>
            <span class="quest-tracker-badge">Missões</span>
          </div>
          <p id="quest-tracker-story" class="quest-tracker-story" hidden></p>
          <p id="quest-tracker-text" class="quest-tracker-text"></p>
        </aside>`;
      document.body.appendChild(layer);
      layer.querySelector('#hud-lantern-btn')?.addEventListener('click', () => {
        this.game?.toggleLantern?.();
      });
      layer.querySelector('#tutorial-guide-arrow')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleQuestTracker();
      });
    }
    this.compassLayer = layer;
    this.guideArrow = document.getElementById('tutorial-guide-arrow');
    this.lanternBtn = document.getElementById('hud-lantern-btn');
    this.questTrackerEl = document.getElementById('quest-tracker-hud');
    return this.guideArrow;
  }

  hasCompassUnlocked() {
    const sm = this.game?.storyManager;
    // Bússola visível na tela é clicável: abre/fecha as missões na lateral,
    // no PC e no mobile, inclusive durante o tutorial (passo de andar até
    // o mentor) e em contas resetadas que ainda não receberam a bússola
    // pela história.
    const arrowVisible = this.guideArrow && this.guideArrow.style.display !== 'none';
    return Boolean(sm?.compassReceived || sm?.hasSeenStoryBeat?.('prologue_eclipse') ||
      arrowVisible || this.isTutorialActive() || this.isCompleted);
  }

  toggleQuestTracker(forceState = null) {
    if (!this.hasCompassUnlocked()) return false;
    if (this.shouldHideFieldGadgets() || this.game?.isAnyModalOpen?.()) return false;
    this.ensureCompassDOM();
    this.guideArrow?.classList.remove('is-tutorial-pulse');
    const isCompassStep = this.currentStep === 1 && !this.isCompleted;
    const nextOpen = isCompassStep ? true
      : (typeof forceState === 'boolean' ? forceState : !this.isQuestTrackerOpen);
    this.isQuestTrackerOpen = nextOpen;
    soundFX.playPop?.(nextOpen ? 1.22 : 0.92);
    this.updateQuestTrackerHUD();
    // Passo 1: apertar a bússola abre as missões e só então ensina a andar.
    // As missões ficam abertas até o primeiro movimento, aí fecham sozinhas.
    if (isCompassStep) this.advanceToStep2Movement();
    return this.isQuestTrackerOpen;
  }

  updateQuestTrackerHUD() {
    const tracker = this.questTrackerEl || document.getElementById('quest-tracker-hud');
    if (!tracker) return;
    const canShow = Boolean(
      this.isQuestTrackerOpen &&
      this.hasCompassUnlocked() &&
      !this.shouldHideFieldGadgets() &&
      !this._isGlidingCompass
    );
    if (!canShow) {
      tracker.classList.remove('is-open');
      tracker.setAttribute('aria-hidden', 'true');
      return;
    }

    const obj = this.game?.getCurrentPlayerObjective?.() || null;
    const storyGoal = obj?.storyObjective || '';
    if (storyGoal !== this._lastQuestTrackerStory) {
      this._lastQuestTrackerStory = storyGoal;
      const storyEl = document.getElementById('quest-tracker-story');
      if (storyEl) {
        storyEl.textContent = storyGoal;
        storyEl.hidden = !storyGoal;
      }
    }
    const shortText = String(obj?.title || 'Explorar a Ilha Lua').trim();
    if (shortText !== this._lastQuestTrackerTitle) {
      this._lastQuestTrackerTitle = shortText;
      const textEl = document.getElementById('quest-tracker-text');
      if (textEl) textEl.textContent = shortText;
    }

    const isMobileDevice = document.body.classList.contains('is-mobile-device');
    const minimapEl = document.getElementById('minimap-hud');
    const minimapRect = (minimapEl && minimapEl.style.display !== 'none')
      ? minimapEl.getBoundingClientRect()
      : null;

    if (!isMobileDevice && minimapRect && minimapRect.height > 0 && minimapRect.width > 0) {
      tracker.style.top = `${Math.round(minimapRect.bottom + 10)}px`;
    } else {
      tracker.style.top = isMobileDevice ? '52px' : '76px';
    }

    tracker.classList.add('is-open');
    tracker.setAttribute('aria-hidden', 'false');
  }

  playGadgetBubbleFlight({ kind = 'compass', onDone = null, postLandPauseMs = 0 } = {}) {
    this.ensureCompassDOM();
    if (typeof document === 'undefined') {
      onDone?.();
      return;
    }

    const isLantern = kind === 'lantern';
    const isMap = kind === 'map';
    const isCompass = kind === 'compass';
    const targetDisplay = isMap ? 'block' : 'flex';
    const targetEl = isMap
      ? document.getElementById('minimap-hud')
      : (isLantern
        ? document.getElementById('hud-lantern-btn')
        : document.getElementById('tutorial-guide-arrow'));
    if (!targetEl) {
      onDone?.();
      return;
    }

    // Garante que o elemento alvo já tenha posição calculada (invisível até a bolha chegar)
    this._isGlidingCompass = false;
    targetEl.style.display = targetDisplay;
    targetEl.style.visibility = 'hidden';
    if (isLantern) {
      this.updateLanternButtonState(this.game?.player);
      targetEl.style.display = 'flex';
      targetEl.style.visibility = 'hidden';
    }
    this.updateSafeOverlayPositions();
    const targetRect = targetEl.getBoundingClientRect();
    const endX = targetRect.width > 0 ? targetRect.left + targetRect.width / 2 : window.innerWidth / 2;
    const endY = targetRect.height > 0 ? targetRect.top + targetRect.height / 2 : window.innerHeight - 75;
    if (isCompass) {
      this._isGlidingCompass = true;
    }

    // Origem: acima do jogador na tela (igual RewardBubbleSystem) ou centro da tela
    let startX = window.innerWidth / 2;
    let startY = window.innerHeight * 0.44;
    const player = this.game?.player;
    const camera = this.game?.camera;
    const canvas = this.game?.canvas;
    if (player && camera && canvas && typeof camera.worldToScreen === 'function') {
      const rect = canvas.getBoundingClientRect();
      const pt = camera.worldToScreen(player.x + 32, player.y - 18);
      if (Number.isFinite(pt?.x) && Number.isFinite(pt?.y)) {
        startX = Math.max(56, Math.min(window.innerWidth - 56, rect.left + pt.x));
        startY = Math.max(72, Math.min(window.innerHeight - 120, rect.top + pt.y - 24));
      }
    }

    player?.setCelebrating?.(true);
    const rawFanfare = soundFX.playAchievementFanfare?.() || 900;
    const fanfareMs = isCompass
      ? Math.max(1080, Math.min(1350, rawFanfare))
      : Math.max(700, Math.min(1300, rawFanfare));

    let overlay = document.getElementById('reward-bubble-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'reward-bubble-overlay';
      overlay.className = 'reward-bubble-overlay';
      overlay.setAttribute('aria-hidden', 'true');
      document.body.appendChild(overlay);
    }

    const accentColor = isLantern ? '#f59e0b' : (isMap ? '#d97706' : '#19c8b9');
    const iconMarkup = isMap
      ? `<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="#794f27" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" fill="#fdfbf7"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>`
      : (isLantern
        ? `<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="none"><rect x="5" y="2" width="14" height="3.2" rx="1.6" fill="#794f27" fill-opacity="0.82"/><path d="M5.5 6.4h13c0 1.9-1.9 2.6-2.2 4.3v9.3a2 2 0 0 1-2 2H9.7a2 2 0 0 1-2-2v-9.3C7.4 9 5.5 8.3 5.5 6.4Zm6.5 5.1a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z" fill="#794f27"/></svg>`
        : this.getBrassCompassSvgMarkup('bubble-compass-needle'));

    const bubble = document.createElement('div');
    bubble.className = 'reward-bubble reward-bubble-item';
    bubble.style.cssText = `position:fixed;left:${startX}px;top:${startY}px;width:68px;height:68px;transform:translate(-50%,-50%) scale(0.35);opacity:0;z-index:10095;pointer-events:none;border-radius:50%;background:radial-gradient(circle at 32% 28%, #fffdf5 0%, ${isLantern || isMap ? '#fef3c7' : '#e6f9f6'} 55%, ${accentColor} 100%);border:3px solid #7a583e;box-shadow:0 6px 0 0 #5c3c26, 0 12px 28px rgba(80,50,20,0.28);display:flex;align-items:center;justify-content:center;transition:transform 0.34s cubic-bezier(0.16,1,0.3,1), opacity 0.24s ease;`;
    bubble.innerHTML = `<div style="width:46px;height:46px;display:flex;align-items:center;justify-content:center;">${iconMarkup}</div>`;
    overlay.appendChild(bubble);

    void bubble.offsetWidth;
    bubble.style.opacity = '1';
    bubble.style.transform = 'translate(-50%, -50%) scale(1.12)';

    setTimeout(() => {
      bubble.style.transition = 'none';
      const flightMs = isCompass ? 720 : 560;
      const ctrlX = (startX + endX) * 0.5 + (isLantern ? -42 : 42);
      const ctrlY = Math.min(startY, endY) - 68;
      const startTime = performance.now();

      const step = (now) => {
        const rawT = Math.min(1, (now - startTime) / flightMs);
        const t = 1 - Math.pow(1 - rawT, 3);
        const inv = 1 - t;
        const curX = inv * inv * startX + 2 * inv * t * ctrlX + t * t * endX;
        const curY = inv * inv * startY + 2 * inv * t * ctrlY + t * t * endY;
        const curScale = 1.12 - 0.28 * t;
        bubble.style.left = `${curX.toFixed(1)}px`;
        bubble.style.top = `${curY.toFixed(1)}px`;
        bubble.style.transform = `translate(-50%, -50%) scale(${curScale.toFixed(3)})`;

        if (rawT < 1) {
          requestAnimationFrame(step);
          return;
        }

        bubble.remove();
        player?.setCelebrating?.(false);

        // Anel de pop no encaixe (igual RewardBubbleSystem)
        const ring = document.createElement('div');
        ring.className = 'reward-bubble-pop-ring';
        ring.style.left = `${endX}px`;
        ring.style.top = `${endY}px`;
        ring.style.borderColor = accentColor;
        overlay.appendChild(ring);
        setTimeout(() => ring.remove(), 460);

        if (isCompass) {
          this._isGlidingCompass = false;
        }
        targetEl.style.display = targetDisplay;
        targetEl.style.visibility = 'visible';
        targetEl.classList.remove('reward-jelly-bounce');
        void targetEl.offsetWidth;
        targetEl.classList.add('reward-jelly-bounce');
        setTimeout(() => targetEl.classList.remove('reward-jelly-bounce'), 460);

        soundFX.playPop?.(1.35);
        this.updateSafeOverlayPositions();
        if (postLandPauseMs > 0) {
          setTimeout(() => onDone?.(), postLandPauseMs);
        } else {
          onDone?.();
        }
      };

      requestAnimationFrame(step);
    }, fanfareMs);
  }

  playCompassRevealAnimation(onDone = null, options = {}) {
    const postLandPauseMs = typeof options?.postLandPauseMs === 'number' ? options.postLandPauseMs : 1200;
    this.playGadgetBubbleFlight({ kind: 'compass', onDone, postLandPauseMs });
  }

  playLanternRevealAnimation(onDone = null) {
    this.playGadgetBubbleFlight({ kind: 'lantern', onDone });
  }

  playMapRevealAnimation(onDone = null) {
    this.playGadgetBubbleFlight({ kind: 'map', onDone });
  }

  setupListeners() {
    // Movement key listeners for Step 2
    window.addEventListener('keydown', (e) => {
      if (this.currentStep === 2) {
        if (e.repeat) return; // segurar a tecla não deve repetir efeitos/sons
        if (this.game?.isAnyModalOpen?.()) return;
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
          if (this.isQuestTrackerOpen) this.toggleQuestTracker(false);
          if (document.body.classList.contains('is-mobile-device') && !this._mobileHardwareKeyboardDetected) {
            this._mobileHardwareKeyboardDetected = true;
            this.syncMovementInputModeUI();
          }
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
    this.spotlight?.hide();
    if (this.tutorialOverlay) {
      this.tutorialOverlay.style.display = 'none';
    }
    this.game?.syncToastPosition?.();
    const arrow = document.getElementById('tutorial-guide-arrow');
    if (arrow) arrow.style.display = 'none';
    document.getElementById('mobile-joystick-base')?.classList.remove('tutorial-guide-active');
  }

  isMobileTouchTutorialMode() {
    return Boolean(
      typeof document !== 'undefined' &&
      document.body.classList.contains('is-mobile-device') &&
      !this._mobileHardwareKeyboardDetected
    );
  }

  syncMovementInputModeUI() {
    const text = document.getElementById('tutorial-text');
    const keysVisualizer = document.getElementById('tutorial-movement-keys');
    const joystickBase = document.getElementById('mobile-joystick-base');
    const useTouch = this.isMobileTouchTutorialMode();

    if (useTouch) {
      if (text) text.innerText = 'Arraste o analógico no canto esquerdo para caminhar em todas as direções!';
      if (keysVisualizer) keysVisualizer.style.display = 'none';
      if (joystickBase) joystickBase.classList.add('tutorial-guide-active');
      const dirMap = { north: 'w', south: 's', west: 'a', east: 'd' };
      for (const [dir, key] of Object.entries(dirMap)) {
        document.getElementById(`tut-joy-arrow-${dir}`)?.classList.toggle('is-done', Boolean(this.movementKeysPressed[key]));
      }
    } else {
      if (text) text.innerText = 'Use as teclas [W] [A] [S] [D] ou as Setas do teclado para caminhar pela Ilha!';
      if (keysVisualizer) {
        keysVisualizer.style.opacity = '1';
        keysVisualizer.style.display = 'flex';
      }
      if (joystickBase) joystickBase.classList.remove('tutorial-guide-active');
    }
    this.updateSafeOverlayPositions();
  }

  onAnalogMove(direction) {
    if (this.currentStep !== 2 || !direction) return;
    if (this.game?.isAnyModalOpen?.()) return;
    const map = { north: 'w', south: 's', west: 'a', east: 'd' };
    const key = map[direction];
    if (!key || this.movementKeysPressed[key]) return;
    if (this.isQuestTrackerOpen) this.toggleQuestTracker(false);
    this.movementKeysPressed[key] = true;
    document.getElementById(`tut-key-${key}`)?.classList.add('pressed');
    document.getElementById(`tut-joy-arrow-${direction}`)?.classList.add('is-done');
    this.checkMovementStepCompletion();
  }

  isTutorialActive() {
    return !this.isCompleted && this.currentStep >= 1 && this.currentStep <= 5;
  }

  startTutorial(forceRestart = false) {
    if (forceRestart) {
      this.isCompleted = false;
      this.currentStep = 0;
      this._movementStepCompleting = false;
      this.movementKeysPressed = { w: false, a: false, s: false, d: false };
      localStorage.removeItem('kidslearncode_tutorial_completed');
      localStorage.removeItem('kidslearncode_coding_tour_done');
      ['w', 'a', 's', 'd'].forEach(k => {
        document.getElementById(`tut-key-${k}`)?.classList.remove('pressed');
      });
      ['north', 'south', 'west', 'east'].forEach(dir => {
        document.getElementById(`tut-joy-arrow-${dir}`)?.classList.remove('is-done');
      });
    }
    if (this.isCompleted) return;
    this.currentStep = 1;
    this.showStep1Compass();
  }

  showStep1Compass() {
    if (!this.tutorialOverlay) return;
    this.ensureCompassDOM();
    this.tutorialOverlay.style.transition = 'opacity 0.45s ease';
    this.tutorialOverlay.style.opacity = '0';
    this.tutorialOverlay.style.display = 'block';
    const card = document.getElementById('tutorial-card');
    const text = document.getElementById('tutorial-text');
    const counter = document.getElementById('tutorial-step-counter');
    const keysVisualizer = document.getElementById('tutorial-movement-keys');
    const arrow = document.getElementById('tutorial-guide-arrow');
    if (card) card.style.display = 'flex';
    if (counter) counter.innerText = 'Passo 1 de 5';
    if (text) text.innerText = this.isMobileTouchTutorialMode()
      ? 'Esta é a sua bússola mágica! Toque nela para ver as missões que você precisa fazer!'
      : 'Esta é a sua bússola mágica! Clique nela para ver as missões que você precisa fazer!';
    if (keysVisualizer) keysVisualizer.style.display = 'none';
    document.getElementById('mobile-joystick-base')?.classList.remove('tutorial-guide-active');
    if (arrow) {
      arrow.style.display = 'flex';
      arrow.style.visibility = 'visible';
      arrow.classList.add('is-tutorial-pulse');
    }
    this.updateSafeOverlayPositions();
    this.game?.syncToastPosition?.();
    requestAnimationFrame(() => {
      if (this.tutorialOverlay) this.tutorialOverlay.style.opacity = '1';
    });
  }

  advanceToStep2Movement() {
    this.currentStep = 2;
    this.showStep2Movement();
  }

  showStep2Movement() {
    if (!this.tutorialOverlay) return;
    this.tutorialOverlay.style.transition = 'opacity 0.45s ease';
    this.tutorialOverlay.style.opacity = '0';
    this.tutorialOverlay.style.display = 'block';

    const card = document.getElementById('tutorial-card');
    const text = document.getElementById('tutorial-text');
    const counter = document.getElementById('tutorial-step-counter');
    const keysVisualizer = document.getElementById('tutorial-movement-keys');
    const arrow = document.getElementById('tutorial-guide-arrow');

    if (card) card.style.display = 'flex';
    if (counter) counter.innerText = 'Passo 2 de 5';
    this.syncMovementInputModeUI();
    // Bússola recém-apresentada continua visível durante a movimentação
    if (arrow) arrow.style.display = 'flex';
    this.updateSafeOverlayPositions();
    this.game?.syncToastPosition?.();
    requestAnimationFrame(() => {
      if (this.tutorialOverlay) this.tutorialOverlay.style.opacity = '1';
    });
  }

  checkMovementStepCompletion() {
    const { w, a, s, d } = this.movementKeysPressed;
    if (w && a && s && d) {
      if (this._movementStepCompleting) return;
      this._movementStepCompleting = true;
      soundFX.playSuccess();
      const keysVisualizer = document.getElementById('tutorial-movement-keys');
      if (keysVisualizer) {
        keysVisualizer.style.opacity = '0';
        setTimeout(() => (keysVisualizer.style.display = 'none'), 400);
      }
      document.getElementById('mobile-joystick-base')?.classList.remove('tutorial-guide-active');

      setTimeout(() => {
        this.advanceToStep3NPC();
      }, 600);
    }
  }

  advanceToStep3NPC() {
    this.currentStep = 3;
    const text = document.getElementById('tutorial-text');
    const counter = document.getElementById('tutorial-step-counter');
    const arrow = document.getElementById('tutorial-guide-arrow');

    if (counter) counter.innerText = 'Passo 3 de 5';
    if (text) text.innerText = 'Excelente! Siga a ponta vermelha da bússola para encontrar o Bambu na praça central!';
    if (arrow) {
      arrow.style.display = 'flex';
      // Bússola pulsa chamando atenção; clicar nela abre as missões e
      // para o pulso. O cartão pedindo para seguir a bússola fica.
      arrow.classList.add('is-tutorial-pulse');
    }
    this.updateSafeOverlayPositions();
    this.game?.syncToastPosition?.();
    this.updateGuideArrowDirection(this.game?.player);
  }

  onNPCDialogueOpened(npcId) {
    if (this.currentStep === 3) {
      const arrow = document.getElementById('tutorial-guide-arrow');
      if (arrow) {
        arrow.style.display = 'none';
        arrow.classList.remove('is-tutorial-pulse');
      }

      const text = document.getElementById('tutorial-text');
      if (text) text.innerText = 'Ouça as orientações do mentor e aceite a primeira missão para abrir o Estúdio!';
      this.game?.syncToastPosition?.();
    }
  }

  onCodingModalOpened() {
    // O Estúdio de Códigos agora é 100% autoexplicativo (slots fantasma + pulso na próxima peça)
    localStorage.setItem('kidslearncode_coding_tour_done', 'true');
    if (this.currentStep === 3 || this.currentStep === 4) {
      this.currentStep = 4;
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

    // Advance to Step 5: Backpack
    this.currentStep = 5;
    const card = document.getElementById('tutorial-card');
    const text = document.getElementById('tutorial-text');
    const counter = document.getElementById('tutorial-step-counter');

    if (card) card.style.display = 'flex';
    if (text) text.innerText = this.isMobileTouchTutorialMode()
      ? 'Bambu: Agora vai até o norte da praça e insere sua Tenda na área amarela! Toque na mochila para abrir.'
      : 'Bambu: Agora vai até o norte da praça e insere sua Tenda na área amarela! Pressione [B] para abrir sua Bolsa.';
    if (counter) counter.innerText = 'Passo 5 de 5';
    this.game?.syncToastPosition?.();
    // Anda sozinho até em frente à área amarela (ao sul do lote, olhando
    // para o norte) para a criança saber onde a tenda encaixa.
    const stage = this.game?.storyManager?.housingStage;
    if (!stage || stage === 'none') {
      this._tentAutoWalk = { startedAt: performance.now(), lastAt: performance.now() };
    }
  }

  // Auto-walk do passo 5: reto até o tile ao sul do lote da tenda.
  // Qualquer input manual (tecla/analógico), abrir modal grande ou
  // começar a posicionar a tenda cancela/pausa sem prender o jogador.
  updateTentAutoWalk(player) {
    const walk = this._tentAutoWalk;
    if (!walk || !player) return;
    const stage = this.game?.storyManager?.housingStage;
    const manual = (player.moveStack?.length > 0) || player.analogDir ||
      player.keys?.w || player.keys?.a || player.keys?.s || player.keys?.d ||
      player.keys?.ArrowUp || player.keys?.ArrowDown || player.keys?.ArrowLeft || player.keys?.ArrowRight;
    if (this.currentStep !== 5 || (stage && stage !== 'none') || manual ||
        this.game?.playModeInteraction?.activeMode ||
        performance.now() - walk.startedAt > 15000) {
      this._tentAutoWalk = null;
      player._tutorialAutoWalk = false;
      if (manual) player.isMoving = false;
      return;
    }
    const nowMs = performance.now();
    const dt = Math.min(0.05, Math.max(0, (nowMs - walk.lastAt) / 1000));
    walk.lastAt = nowMs;
    if (this.game?.isAnyModalOpen?.()) return; // pausa com modal aberto
    const ts = this.game?.tileMap?.tileSize || 64;
    const targetX = (HOUSING_PLOT.tx + 1) * ts; // tile 20
    const targetY = (HOUSING_PLOT.ty + HOUSING_PLOT.h + 1) * ts; // tile -6, ao sul do lote
    const dx = targetX - player.x;
    const dy = targetY - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 6) {
      player.x = targetX;
      player.y = targetY;
      player.direction = 'north';
      player.isMoving = false;
      player._tutorialAutoWalk = false;
      this._tentAutoWalk = null;
      return;
    }
    const step = Math.min(dist, (player.baseSpeed || 200) * dt);
    player.x += (dx / dist) * step;
    player.y += (dy / dist) * step;
    player.direction = Math.abs(dx) > Math.abs(dy)
      ? (dx > 0 ? 'east' : 'west')
      : (dy > 0 ? 'south' : 'north');
    player.isMoving = true;
    player._tutorialAutoWalk = true;
  }

  onBackpackOpened() {
    if (this.currentStep === 5) {
      const text = document.getElementById('tutorial-text');
      if (text) text.innerText = this.isMobileTouchTutorialMode()
        ? 'Toque na Tenda dentro da mochila e ande até o norte da praça!'
        : 'Selecione a Tenda no bolso e clique em "Colocar no Chão" para montar na área amarela ao norte da praça!';
    }
  }

  onItemPlacedOnGround() {
    if (this.currentStep === 5) {
      this.finishTutorial();
    }
  }

  finishTutorial() {
    this._tentAutoWalk = null;
    this.currentStep = 6;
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
    this.game?.syncToastPosition?.();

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
    const shell = [...dockEl.querySelectorAll('.ac-dock-shell, .ac-dock-collapsed-pill')]
      .find(element => element.getClientRects().length);
    const rect = (shell || dockEl).getBoundingClientRect();
    const expanded = dockEl.dataset.dockState === 'expanded' || dockEl.classList.contains('state-expanded');
    return {
      visible: rect.width > 0 && rect.height > 0,
      expanded,
      rect,
      top: rect.height > 0 ? rect.top : window.innerHeight - 24
    };
  }

  getDragonSkillBarRect() {
    const skillBar = document.getElementById('dragon-skill-bar');
    if (!skillBar) return null;
    const computed = window.getComputedStyle(skillBar);
    if (computed.display === 'none' || computed.visibility === 'hidden' || parseFloat(computed.opacity) === 0) {
      return null;
    }
    const rect = skillBar.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 ? rect : null;
  }

  getBottomAnchorRect(dock, mobileButton = null) {
    const skillRect = this.getDragonSkillBarRect();
    const dockRect = dock.visible ? dock.rect : null;

    if (skillRect && dockRect) {
      return {
        left: Math.min(skillRect.left, dockRect.left),
        right: Math.max(skillRect.right, dockRect.right),
        top: dock.expanded ? dockRect.top : skillRect.top,
        bottom: dock.expanded ? dockRect.bottom : skillRect.bottom,
        width: Math.max(skillRect.right, dockRect.right) - Math.min(skillRect.left, dockRect.left),
        height: (dock.expanded ? dockRect.bottom : skillRect.bottom) - (dock.expanded ? dockRect.top : skillRect.top)
      };
    }
    if (skillRect) return skillRect;
    if (dockRect) return dockRect;
    if (mobileButton?.getClientRects().length) return mobileButton.getBoundingClientRect();
    return null;
  }

  updateSafeOverlayPositions() {
    const dock = this.getInventoryDockMetrics();
    const arrow = document.getElementById('tutorial-guide-arrow');
    const lanternBtn = document.getElementById('hud-lantern-btn');
    const mobileButton = document.getElementById('btn-mobile-backpack');
    const isMobileDevice = document.body.classList.contains('is-mobile-device');

    const positionMovementKeys = (compassTop = null) => {
      // Step 2: WASD onboarding keys sit centered directly above the compass / inventory dock
      const keysVisualizer = document.getElementById('tutorial-movement-keys');
      if (!keysVisualizer || keysVisualizer.style.display === 'none') return;
      if (dock.visible && dock.expanded) {
        keysVisualizer.style.visibility = 'hidden';
        return;
      }
      keysVisualizer.style.visibility = 'visible';
      let bottomAnchorTop = dock.visible ? dock.top : (window.innerHeight - 48);
      if (typeof compassTop === 'number' && Number.isFinite(compassTop)) {
        bottomAnchorTop = Math.min(bottomAnchorTop, compassTop);
      }
      const safeBottom = Math.max(118, Math.ceil(window.innerHeight - bottomAnchorTop) + 18);
      keysVisualizer.style.bottom = `${safeBottom}px`;
    };

    // No Mobile: embute Lanterna (esquerda) e Bússola (direita) dentro da barra superior ao lado da Mochila
    if (isMobileDevice && mobileButton && mobileButton.parentElement) {
      const headerBar = mobileButton.parentElement;
      if (lanternBtn) {
        lanternBtn.classList.add('is-mobile-docked');
        if (lanternBtn.parentElement !== headerBar) {
          headerBar.insertBefore(lanternBtn, mobileButton);
        }
      }
      if (arrow && !this._isGlidingCompass) {
        arrow.classList.add('is-mobile-docked');
        arrow.classList.remove('is-compact', 'is-side-compact');
        if (arrow.parentElement !== headerBar) {
          mobileButton.insertAdjacentElement('afterend', arrow);
        }
      }
      positionMovementKeys(null);
      return;
    }

    // No Desktop: garante que Lanterna e Bússola voltem para a camada flutuante ao lado do dock inferior
    if (this.compassLayer) {
      if (lanternBtn && lanternBtn.classList.contains('is-mobile-docked')) {
        lanternBtn.classList.remove('is-mobile-docked');
        this.compassLayer.appendChild(lanternBtn);
      }
      if (arrow && arrow.classList.contains('is-mobile-docked')) {
        arrow.classList.remove('is-mobile-docked');
        this.compassLayer.appendChild(arrow);
      }
    }

    if (!arrow || arrow.style.display === 'none' || this._isGlidingCompass) {
      // Ainda posiciona a lanterna mesmo se a bússola estiver oculta (ex: pós-jogo)
      if (lanternBtn && lanternBtn.style.display !== 'none') {
        const anchor = this.getBottomAnchorRect(dock);
        const gap = window.innerWidth <= 540 ? 8 : 12;
        const lw = lanternBtn.offsetWidth || 52;
        const lh = lanternBtn.offsetHeight || 52;
        let lLeft = (window.innerWidth - lw) / 2 - 72;
        let lTop = window.innerHeight - lh - 48;
        if (anchor) {
          lTop = dock.expanded
            ? (anchor.bottom - lh - 6)
            : (anchor.top + anchor.bottom - lh) / 2;
          lLeft = anchor.left >= lw + 2 * gap ? anchor.left - lw - gap : anchor.left;
          if (anchor.left < lw + 2 * gap && anchor.top >= lh + 2 * gap) lTop = anchor.top - lh - gap;
        }
        lanternBtn.style.left = `${Math.round(Math.max(gap, Math.min(lLeft, window.innerWidth - lw - gap)))}px`;
        lanternBtn.style.top = `${Math.round(Math.max(gap, Math.min(lTop, window.innerHeight - lh - gap)))}px`;
      }
      positionMovementKeys(null);
      return;
    }

    const anchor = this.getBottomAnchorRect(dock, mobileButton);
    const gap = window.innerWidth <= 540 ? 8 : 12;

    // Primeiro mede no tamanho normal
    arrow.classList.remove('is-compact', 'is-side-compact');
    let width = arrow.offsetWidth || 54;
    let height = arrow.offsetHeight || 54;
    // Sem mochila/dock ainda: centro inferior na mesma altura do dock (.ac-inventory-dock bottom: 48px)
    let left = (window.innerWidth - width) / 2;
    let top = window.innerHeight - height - 48;

    if (anchor) {
      // Em 2X (mochila expandida), mantém alinhado na parte de baixo igual quando está fechada/1X
      top = dock.expanded
        ? (anchor.bottom - height - 6)
        : (anchor.top + anchor.bottom - height) / 2;
      if (anchor.right + gap + width <= window.innerWidth - gap) {
        // Preferência principal: sempre ao lado direito da mochila (aberta ou fechada)
        left = anchor.right + gap;
      } else if (anchor.left >= width + 2 * gap) {
        // Fallback: lado esquerdo da mochila
        left = anchor.left - width - gap;
      } else if (!dock.expanded && anchor.right + gap + 64 <= window.innerWidth - gap) {
        // Celular estreito com mochila fechada: modo vertical compacto ao lado direito sem estourar a tela
        arrow.classList.add('is-side-compact');
        width = arrow.offsetWidth || 88;
        height = arrow.offsetHeight || 62;
        left = anchor.right + gap;
        top = (anchor.top + anchor.bottom - height) / 2;
      } else if (anchor.top >= height + 2 * gap) {
        // Mochila expandida ocupando quase toda a largura: modo compacto logo acima da borda direita (zero sobreposição nas abas/slots)
        arrow.classList.add('is-compact');
        width = arrow.offsetWidth || 120;
        height = arrow.offsetHeight || 40;
        left = anchor.right - width;
        top = anchor.top - height - gap;
      } else {
        arrow.classList.add('is-compact');
        width = arrow.offsetWidth || 120;
        height = arrow.offsetHeight || 40;
        const close = document.getElementById('btn-close-backpack')?.getBoundingClientRect();
        left = close ? close.left - width - 8 : anchor.right - width - gap;
        top = close ? close.top + (close.height - height) / 2 : anchor.top + 8;
      }
    }
    const clampedTop = Math.round(Math.max(gap, Math.min(top, window.innerHeight - height - gap)));
    arrow.style.left = `${Math.round(Math.max(gap, Math.min(left, window.innerWidth - width - gap)))}px`;
    arrow.style.top = `${clampedTop}px`;
    positionMovementKeys(clampedTop);

    // Posiciona o botão da Lanterna simetricamente ao lado ESQUERDO da mochila (alinhado na base em 2X)
    if (lanternBtn && lanternBtn.style.display !== 'none') {
      const lw = lanternBtn.offsetWidth || 52;
      const lh = lanternBtn.offsetHeight || 52;
      let lLeft = (window.innerWidth - lw) / 2 - 72;
      let lTop = window.innerHeight - lh - 96;
      if (anchor) {
        lTop = dock.expanded
          ? (anchor.bottom - lh - 6)
          : (anchor.top + anchor.bottom - lh) / 2;
        if (anchor.left >= lw + 2 * gap) {
          lLeft = anchor.left - lw - gap;
        } else if (anchor.top >= lh + 2 * gap) {
          lLeft = anchor.left;
          lTop = anchor.top - lh - gap;
        } else {
          lLeft = gap;
          lTop = anchor.top + 8;
        }
      }
      lanternBtn.style.left = `${Math.round(Math.max(gap, Math.min(lLeft, window.innerWidth - lw - gap)))}px`;
      lanternBtn.style.top = `${Math.round(Math.max(gap, Math.min(lTop, window.innerHeight - lh - gap)))}px`;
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

  getIslandForWorldPos(x, y) {
    const ts = this.game?.tileMap?.tileSize || 64;
    const tx = Math.floor(x / ts);
    const ty = Math.floor(y / ts);
    if (tx <= -24) return 'ilha_vulcanica';
    if (ty >= 42) return 'ilha_glacial';
    if (tx >= 85) return 'ilha_tempestade';
    return 'ilha_lua';
  }

  findNearestEntityOrTile(targetId, player, matchPrefix = false, restrictIsland = null) {
    const px = (player?.x || 0) + 32;
    const py = (player?.y || 0) + 32;
    let best = null;
    let bestDist = Infinity;

    const consider = (x, y) => {
      if (restrictIsland && this.getIslandForWorldPos(x, y) !== restrictIsland) return;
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

    if (!best && restrictIsland) {
      return this.findNearestEntityOrTile(targetId, player, matchPrefix, null);
    }

    return best;
  }

  shouldHideFieldGadgets() {
    if (!this.game || this.game.mode !== 'play' || this.game.krekaActive) return true;
    if (this.game.battleArena?.isActive?.()) return true;
    if (typeof document !== 'undefined') {
      if (document.body.classList.contains('battle-mode-active') || document.body.classList.contains('expanded-map-open')) {
        return true;
      }
      if (document.getElementById('npc-dialogue-box')?.classList.contains('active')) return true;
      const blockingSelectors = [
        '#coding-modal',
        '#crafting-modal',
        '#cromos-shop-modal',
        '#character-creator-modal',
        '.lua-puzzle-modal',
        '.lua-grimoire-modal',
        '.farm-lua-modal'
      ];
      for (const sel of blockingSelectors) {
        const el = document.querySelector(sel);
        if (el && el.style.display !== 'none' && el.getClientRects().length > 0) {
          return true;
        }
      }
    }
    if (this.game.dialogueSystem?.isDialogueOpen || this.game.dialogueSystem?.activeNpc || this.game.activeDialogueNpc) {
      return true;
    }
    return false;
  }

  resolveSmartObjectiveTarget(player) {
    if (!this.game || typeof this.game.getCurrentPlayerObjective !== 'function') return null;
    if (this.shouldHideFieldGadgets()) return null;

    const sm = this.game.storyManager;
    const hasCompass = !sm || sm.compassReceived || sm.hasSeenStoryBeat?.('prologue_eclipse') || this.isCompleted;
    if (!hasCompass) return null;

    const obj = this.game.getCurrentPlayerObjective();
    if (!obj || !obj.targetId) return null;

    const size = this.game.tileMap?.tileSize || 64;

    // Propósito de missão: aponta para o centro da zona destacada.
    if (obj.targetType === 'purpose' && Number.isFinite(obj.targetTx) && Number.isFinite(obj.targetTy)) {
      const indoorNow = Boolean(this.game.indoorSceneManager?.isInIndoorScene?.());
      if (indoorNow === Boolean(obj.targetIndoor)) {
        return { x: obj.targetTx * size, y: obj.targetTy * size, label: obj.targetName || 'Objetivo' };
      }
    }

    // Dentro de casa ou caverna com objetivo pendente fora: aponta para a saída
    if (this.game.indoorSceneManager?.isInIndoorScene?.()) {
      const meta = this.game.indoorSceneManager.activeSceneMeta;
      if (meta && typeof meta.exitTx === 'number' && typeof meta.exitTy === 'number') {
        const ew = meta.exitWidth || 1;
        return {
          x: (meta.exitTx + ew * 0.5) * size,
          y: (meta.exitTy + 0.5) * size,
          label: 'Saída (Mapa)'
        };
      }
      return null;
    }

    const currentIsland = this.getPlayerIsland(player);
    if (obj.targetIsland && obj.targetIsland !== currentIsland) {
      // Objetivo em outra ilha: aponta inteligentemente para o Barco / Barnabé mais próximo na ilha atual
      const ferryPos =
        this.findNearestEntityOrTile('npc_alligator_ferryman', player, false, currentIsland) ||
        this.findNearestEntityOrTile('struct_barnabe_ferry', player, true, currentIsland);
      if (ferryPos) {
        return { x: ferryPos.x, y: ferryPos.y, label: 'Baleio (Cais)' };
      }
    }

    if (obj.targetType === 'astra_trial') {
      const astraAnchor = this.game?.astraAwakening?.resolveAltarAnchor?.();
      if (astraAnchor) {
        return { x: astraAnchor.x, y: astraAnchor.y, label: obj.targetName || 'Astra' };
      }
    }

    const targetPos = obj.targetType === 'arena' && obj.targetId === 'kreka'
      ? { x: ring.x * size, y: ring.y * size }
      : this.findNearestEntityOrTile(obj.targetId, player, false, obj.targetIsland || null);
    if (!targetPos) return null;
    return { x: targetPos.x, y: targetPos.y, label: obj.targetName || 'Objetivo' };
  }

  updateSmartObjectiveArrow(player) {
    if (!player) return;
    const arrow = this.ensureCompassDOM();
    const arrowSvg = document.getElementById('tutorial-guide-arrow-svg');
    const labelEl = document.getElementById('tutorial-arrow-label');
    if (!arrow || !arrowSvg) return;

    const target = this.resolveSmartObjectiveTarget(player);
    if (!target) {
      arrow.style.display = 'none';
      this.updateLanternButtonState(player);
      this.updateSafeOverlayPositions();
      this.updateQuestTrackerHUD();
      return;
    }

    const playerCenterX = player.x + (player.width || 64) / 2;
    const playerCenterY = player.y + (player.height || 64) / 2;
    const dx = target.x - playerCenterX;
    const dy = target.y - playerCenterY;
    const dist = Math.hypot(dx, dy);

    arrow.style.display = 'flex';
    if (!this._isGlidingCompass) {
      arrow.style.visibility = 'visible';
    }
    const labelText = dist < 32 ? `${target.label} · Aqui` : target.label;
    arrow.title = labelText;
    arrow.setAttribute('aria-label', labelText);
    const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    arrowSvg.style.transform = `rotate(${angleDeg.toFixed(1)}deg)`;
    this.updateLanternButtonState(player);
    this.updateSafeOverlayPositions();
    this.updateQuestTrackerHUD();
  }

  updateLanternButtonState(player) {
    const btn = document.getElementById('hud-lantern-btn');
    if (!btn) return;
    const sm = this.game?.storyManager;
    const show = Boolean(
      sm?.lanternReceived &&
      !this.shouldHideFieldGadgets()
    );
    if (!show) {
      btn.style.display = 'none';
      return;
    }
    const isStormIsland = !this.game?.indoorSceneManager?.isInIndoorScene?.() && this.getPlayerIsland(player) === 'ilha_tempestade';
    if (isStormIsland && this.game?.isFullLightActive) {
      this.game.isFullLightActive = false;
    }
    btn.style.display = 'flex';
    btn.classList.toggle('is-jammed', isStormIsland);
    btn.classList.toggle('is-lit', !isStormIsland && Boolean(this.game?.isFullLightActive));
    btn.title = isStormIsland
      ? 'Interferência magnética na Ilha Tempestuosa'
      : (this.game?.isFullLightActive ? 'Desligar Lanterna [L]' : 'Ligar Lanterna [L]');
  }

  update(camera, player) {
    this.spotlight?.sync();
    if (!player) return;
    this.updateTentAutoWalk(player);
    if (this.currentStep >= 1 && this.currentStep <= 3) {
      this.updateSafeOverlayPositions();
      if (this.currentStep === 3) {
        this.updateGuideArrowDirection(player);
      } else {
        this.updateSmartObjectiveArrow(player);
      }
      return;
    }
    // Fora do tutorial: bússola permanente ao lado da mochila apontando para o objetivo atual
    this.updateSmartObjectiveArrow(player);
  }
}
