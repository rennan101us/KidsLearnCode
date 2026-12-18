/**
 * MobileTouchControls.js - KidsLearnCode
 * Gerencia controles multi-touch completos para smartphones:
 * - Analógico virtual flutuante (4 direções cardeais + Sprint automático na borda externa)
 * - Arco de ações RPG no canto direito (Skills 1-4 / Troca de Dragão, Montar, Voar, Interagir)
 * - Toque direto no canvas para interagir com NPCs, baús, objetos e plantações
 * - Gesto de pinça (2 dedos) para Zoom da câmera
 * - Botões rápidos mobile de Mochila e Chat
 *
 * Padrão Animal Island UI: zero emojis, SVGs inline, Pointer IDs independentes.
 */

import { getDragonSkillIconSvg } from '../ui/DragonSkillIcons.js';
import { getDragonAvatarSvg } from './DragonManager.js';

export class MobileTouchControls {
  constructor(app) {
    this.app = app;
    this.enabled = false;

    // DOM refs
    this.layerEl = document.getElementById('mobile-touch-layer');
    this.joystickZoneEl = document.getElementById('mobile-joystick-zone');
    this.joystickBaseEl = document.getElementById('mobile-joystick-base');
    this.joystickKnobEl = document.getElementById('mobile-joystick-knob');
    this.flightControlsEl = document.getElementById('mobile-flight-controls');
    this.btnFlyUp = document.getElementById('btn-mobile-fly-up');
    this.btnFlyDown = document.getElementById('btn-mobile-fly-down');
    this.btnInteract = document.getElementById('btn-mobile-interact');
    this.interactLabelEl = document.getElementById('mobile-interact-label');
    this.btnMount = document.getElementById('btn-mobile-mount');
    this.mountLabelEl = document.getElementById('mobile-mount-label');
    this.skillButtons = Array.from(document.querySelectorAll('#mobile-skill-arc .mobile-skill-btn'));
    this.placementBarEl = document.getElementById('mobile-placement-bar');
    this.placementHintEl = document.getElementById('mobile-placement-hint');
    this.btnPlacementStash = document.getElementById('btn-mobile-placement-stash');
    this.btnPlacementCancel = document.getElementById('btn-mobile-placement-cancel');

    // Multi-touch state
    this.joystickPointerId = null;
    this.joystickCenter = { x: 0, y: 0 };
    this.joystickMaxRadius = 46;
    this.joystickDeadzone = 0.16;
    this.joystickSprintThreshold = 0.78;
    this.currentDir = null;
    this.currentSprint = false;

    // Canvas direct tap & 2-finger pinch-to-zoom state
    this.canvasPointers = new Map();
    this.pinchStartDist = 0;
    this.pinchStartZoom = 1.0;
    this.wasPinching = false;

    // Nearby contextual target cache
    this._nearbyTarget = null;
    this._lastSyncTime = 0;
    this._lastSkillRenderHash = '';
    this._flightInterval = null;

    if (this.app?.mobileEnv?.isMobile) {
      this.init();
    }
  }

  init() {
    if (this.enabled) return;
    this.enabled = true;

    this._bindJoystickEvents();
    this._bindActionButtons();
    this._bindCanvasGestures();
    this._bindMobileHeaderQuickButtons();

    if (this.layerEl) {
      this.layerEl.style.display = 'block';
      this.layerEl.setAttribute('aria-hidden', 'false');
    }
  }

  _bindJoystickEvents() {
    if (!this.joystickZoneEl || !this.joystickBaseEl || !this.joystickKnobEl) return;

    this.joystickZoneEl.addEventListener('pointerdown', (e) => {
      if (!this.enabled || this._isUiBlocked()) return;
      if (e.target && e.target.closest('#mobile-flight-controls')) return;
      if (this.joystickPointerId !== null) return;

      e.preventDefault();
      e.stopPropagation();

      this.joystickPointerId = e.pointerId;
      try {
        this.joystickZoneEl.setPointerCapture(e.pointerId);
      } catch (_) {}

      const zoneRect = this.joystickZoneEl.getBoundingClientRect();
      const pad = 62;
      const localX = Math.max(pad, Math.min(zoneRect.width - pad, e.clientX - zoneRect.left));
      const localY = Math.max(pad, Math.min(zoneRect.height - pad, e.clientY - zoneRect.top));

      this.joystickCenter = {
        x: zoneRect.left + localX,
        y: zoneRect.top + localY
      };

      this.joystickBaseEl.style.left = `${localX}px`;
      this.joystickBaseEl.style.top = `${localY}px`;
      this.joystickBaseEl.style.bottom = 'auto';
      this.joystickBaseEl.classList.add('active');

      // Faz as setas de voo acompanharem o lado direito do analógico
      if (this.flightControlsEl) {
        this.flightControlsEl.style.left = `${localX + 70}px`;
        this.flightControlsEl.style.top = `${localY}px`;
        this.flightControlsEl.style.bottom = 'auto';
        this.flightControlsEl.classList.add('following-joystick');
      }

      this._updateJoystickFromPoint(e.clientX, e.clientY);
    }, { passive: false });

    this.joystickZoneEl.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.joystickPointerId) return;
      e.preventDefault();
      this._updateJoystickFromPoint(e.clientX, e.clientY);
    }, { passive: false });

    const releaseJoystick = (e) => {
      if (e.pointerId !== this.joystickPointerId) return;
      this.resetJoystick();
    };

    this.joystickZoneEl.addEventListener('pointerup', releaseJoystick);
    this.joystickZoneEl.addEventListener('pointercancel', releaseJoystick);
    this.joystickZoneEl.addEventListener('lostpointercapture', releaseJoystick);
  }

  _updateJoystickFromPoint(clientX, clientY) {
    const dx = clientX - this.joystickCenter.x;
    const dy = clientY - this.joystickCenter.y;
    const dist = Math.hypot(dx, dy);
    const maxR = this.joystickMaxRadius;
    const clampedDist = Math.min(dist, maxR);
    const norm = clampedDist / maxR;

    const angle = Math.atan2(dy, dx);
    const knobX = dist > 0 ? Math.cos(angle) * clampedDist : 0;
    const knobY = dist > 0 ? Math.sin(angle) * clampedDist : 0;

    if (this.joystickKnobEl) {
      this.joystickKnobEl.style.transform = `translate3d(${knobX.toFixed(1)}px, ${knobY.toFixed(1)}px, 0)`;
    }

    let nextDir = null;
    if (norm >= this.joystickDeadzone) {
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      // Pequena histerese (12%) para evitar troca tremida nas diagonais exatas
      const bias = 1.12;
      if (this.currentDir === 'east' || this.currentDir === 'west') {
        if (absY > absX * bias) {
          nextDir = dy < 0 ? 'north' : 'south';
        } else {
          nextDir = dx < 0 ? 'west' : 'east';
        }
      } else if (this.currentDir === 'north' || this.currentDir === 'south') {
        if (absX > absY * bias) {
          nextDir = dx < 0 ? 'west' : 'east';
        } else {
          nextDir = dy < 0 ? 'north' : 'south';
        }
      } else {
        if (absX >= absY) {
          nextDir = dx < 0 ? 'west' : 'east';
        } else {
          nextDir = dy < 0 ? 'north' : 'south';
        }
      }
    }

    const nextSprint = Boolean(nextDir && norm >= this.joystickSprintThreshold);
    this.currentDir = nextDir;
    this.currentSprint = nextSprint;

    if (this.joystickBaseEl) {
      this.joystickBaseEl.classList.toggle('sprinting', nextSprint);
      this.joystickBaseEl.dataset.dir = nextDir || '';
    }

    this.app?.player?.setAnalogInput?.(nextDir, nextSprint);
    if (nextDir) {
      this.app?.tutorialManager?.onAnalogMove?.(nextDir);
    }
  }

  resetJoystick() {
    this.joystickPointerId = null;
    this.currentDir = null;
    this.currentSprint = false;
    this.app?.player?.setAnalogInput?.(null, false);

    if (this.joystickKnobEl) {
      this.joystickKnobEl.style.transform = 'translate3d(0px, 0px, 0)';
    }
    if (this.joystickBaseEl) {
      this.joystickBaseEl.classList.remove('active', 'sprinting');
      this.joystickBaseEl.dataset.dir = '';
      this.joystickBaseEl.style.left = '';
      this.joystickBaseEl.style.top = '';
      this.joystickBaseEl.style.bottom = '';
    }
    if (this.flightControlsEl) {
      this.flightControlsEl.classList.remove('following-joystick');
      this.flightControlsEl.style.left = '';
      this.flightControlsEl.style.top = '';
      this.flightControlsEl.style.bottom = '';
    }
  }

  _bindActionButtons() {
    // 1. Botão principal: Montar / Desmontar Dragão
    if (this.btnMount) {
      this.btnMount.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (this._isUiBlocked()) return;
        this.btnMount.classList.add('pressed');

        if (this.app.battleArena?.isActive?.()) {
          this.app.showToast?.('Você está em batalha na arena! Vença o duelo antes de desmontar.', 2200);
          return;
        }
        this.app.toggleQuickMount?.();
        // Atualiza imediatamente visibilidade das setas de voo ao montar/desmontar
        this._lastSyncTime = 0;
        requestAnimationFrame(() => this.syncUI(performance.now()));
      }, { passive: false });

      const unpressMount = () => this.btnMount.classList.remove('pressed');
      this.btnMount.addEventListener('pointerup', unpressMount);
      this.btnMount.addEventListener('pointercancel', unpressMount);
    }

    // 2. Botão contextual: Interagir / Coletar
    if (this.btnInteract) {
      this.btnInteract.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (this._isUiBlocked()) return;
        this.btnInteract.classList.add('pressed');
        this._triggerContextualInteraction();
      }, { passive: false });

      const unpressInteract = () => this.btnInteract.classList.remove('pressed');
      this.btnInteract.addEventListener('pointerup', unpressInteract);
      this.btnInteract.addEventListener('pointercancel', unpressInteract);
    }

    // 3. 4 Botões em arco: Skills 1-4 (montado/batalha) ou Troca de Dragão 1-4 (a pé)
    this.skillButtons.forEach((btn) => {
      const slotIndex = parseInt(btn.dataset.slot || '0', 10);
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (this._isUiBlocked()) return;
        btn.classList.add('pressed');
        this._triggerSkillOrDragonSlot(slotIndex);
      }, { passive: false });

      const unpress = () => btn.classList.remove('pressed');
      btn.addEventListener('pointerup', unpress);
      btn.addEventListener('pointercancel', unpress);
    });

    // 4. Botões de Voo (Subir / Descer) com suporte a manter pressionado
    const bindFlightBtn = (btn, key, actionFn) => {
      if (!btn) return;
      const startFlight = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (this._isUiBlocked()) return;
        btn.classList.add('pressed');
        this.app?.player?.handleKeyDown?.(key);
        actionFn();
        clearInterval(this._flightInterval);
        this._flightInterval = setInterval(actionFn, 110);
      };
      const stopFlight = () => {
        btn.classList.remove('pressed');
        clearInterval(this._flightInterval);
        this._flightInterval = null;
        this.app?.player?.handleKeyUp?.(key);
      };
      btn.addEventListener('pointerdown', startFlight, { passive: false });
      btn.addEventListener('pointerup', stopFlight);
      btn.addEventListener('pointercancel', stopFlight);
      btn.addEventListener('pointerleave', stopFlight);
    };

    bindFlightBtn(this.btnFlyUp, 'e', () => {
      if (this.app.dragonManager?.isMounted?.() && this.app.dragonManager?.canActiveDragonFly?.()) {
        this.app.dragonManager.ascendFlight(25);
      }
    });
    bindFlightBtn(this.btnFlyDown, 'q', () => {
      if (this.app.dragonManager?.isMounted?.() && this.app.dragonManager?.canActiveDragonFly?.()) {
        this.app.dragonManager.descendFlight(25);
      }
    });
  }

  _triggerSkillOrDragonSlot(slotIndex) {
    const dm = this.app.dragonManager;
    if (!dm) return;

    const isMountedOrCombat = Boolean(
      this.app.player?.isMounted ||
      dm.isMounted?.() ||
      dm.state === 'combat' ||
      this.app.battleArena?.isActive?.()
    );

    if (isMountedOrCombat) {
      const res = dm.castSkill(slotIndex, this.app.player, this.app.tileMap, this.app.camera);
      if (res?.success) {
        if (res.message) this.app.showToast?.(res.message);
        this.app.updateDragonSkillBar?.();
      } else if (res?.reason) {
        this.app.showToast?.(res.reason);
      }
    } else {
      const switchRes = dm.switchActiveDragonFromSlot(slotIndex);
      if (switchRes?.success) {
        this.app.soundSystem?.playClickSound?.();
        this.app.updateDragonQuickHUD?.();
        this.app.updateDragonSkillBar?.();
        const dName = switchRes.dragon.name.split(',')[0];
        this.app.showToast?.(`${dName} agora está te acompanhando!`);
      } else if (switchRes?.reason) {
        this.app.showToast?.(`Slot ${slotIndex + 1} da formação está vazio.`, 'warning');
      }
    }
  }

  _triggerContextualInteraction() {
    if (!this.app || this.app.isParentVisitorMode) return;

    // 1. Primeiro tenta coletar item no chão próximo (mesmo fluxo da tecla F)
    const pickupRes = this.app.tileMap?.pickupNearbyGroundItem?.(
      this.app.player.x,
      this.app.player.y,
      this.app.inventorySystem,
      null
    );
    if (pickupRes && pickupRes.bagFull) {
      this.app.showToast?.(pickupRes.reason || 'Sua mochila está cheia!');
      return;
    }
    if (pickupRes && pickupRes.success) {
      this.app.showToast?.(`+${pickupRes.item.count} ${pickupRes.item.name} coletado!`);
      if (pickupRes.inventoryResult?.success) {
        this.app.grantReward?.({
          xp: 0,
          gold: 0,
          alreadyAddedItems: [pickupRes.inventoryResult]
        });
      }
      this.app.triggerAutoSave?.();
      return;
    }

    // 2. Se houver alvo interativo próximo (NPC / Baú / Objeto), dispara clique no mundo sobre ele
    if (this._nearbyTarget && this.app.camera && this.app.canvas) {
      const screenPos = this.app.camera.worldToScreen(this._nearbyTarget.worldX, this._nearbyTarget.worldY);
      const rect = this.app.canvas.getBoundingClientRect();
      const clientX = rect.left + screenPos.x;
      const clientY = rect.top + screenPos.y;
      this._dispatchCanvasTap(clientX, clientY);
    }
  }

  _bindCanvasGestures() {
    const canvas = this.app?.canvas;
    if (!canvas) return;

    canvas.addEventListener('pointerdown', (e) => {
      if (!this.enabled || e.pointerType === 'mouse') return;
      if (this._isUiBlocked()) return;

      const activePlacement = Boolean(this.app.playModeInteraction?.activeMode);
      const pointerRec = {
        startX: e.clientX,
        startY: e.clientY,
        x: e.clientX,
        y: e.clientY,
        startTime: performance.now(),
        moved: false,
        worldDragging: false,
        placementTouch: activePlacement,
        holdTimer: null
      };
      this.canvasPointers.set(e.pointerId, pointerRec);

      if (this.canvasPointers.size === 2) {
        for (const rec of this.canvasPointers.values()) {
          clearTimeout(rec.holdTimer);
          rec.holdTimer = null;
        }
        const pts = Array.from(this.canvasPointers.values());
        this.pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this.pinchStartZoom = this.app.camera?.zoom || 1.0;
        this.wasPinching = true;
        return;
      }

      // Caso A: já está posicionando um item da mochila ou movendo objeto -> atualiza preview no ponto tocado
      if (activePlacement) {
        this._dispatchCanvasMouseEvent('mousemove', e.clientX, e.clientY, window);
        return;
      }

      // Caso B: segurar (~190ms) sobre objeto movível do mapa ou móvel dentro da casa inicia arraste
      if (this._isTouchOverDraggableWorldObject(e.clientX, e.clientY)) {
        pointerRec.holdTimer = setTimeout(() => {
          if (!this.canvasPointers.has(e.pointerId) || this.wasPinching || this.canvasPointers.size !== 1) return;
          if (pointerRec.worldDragging) return;
          pointerRec.worldDragging = true;
          this._dispatchCanvasTap(pointerRec.startX, pointerRec.startY);
          this._dispatchCanvasMouseEvent('mousemove', pointerRec.x, pointerRec.y, window);
        }, 190);
      }
    }, { passive: true });

    canvas.addEventListener('pointermove', (e) => {
      if (!this.enabled || !this.canvasPointers.has(e.pointerId)) return;
      const p = this.canvasPointers.get(e.pointerId);
      p.x = e.clientX;
      p.y = e.clientY;
      const moveDist = Math.hypot(p.x - p.startX, p.y - p.startY);
      if (moveDist > 12) {
        p.moved = true;
      }

      if (this.canvasPointers.size === 2 && this.pinchStartDist > 10 && this.app.camera) {
        e.preventDefault();
        const pts = Array.from(this.canvasPointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const ratio = dist / this.pinchStartDist;
        const nextZoom = Math.max(0.45, Math.min(1.6, this.pinchStartZoom * ratio));
        if (typeof this.app.setPlatformPlayCameraZoom === 'function') {
          this.app.setPlatformPlayCameraZoom(nextZoom);
        } else {
          this.app.camera.zoom = nextZoom;
        }
        return;
      }

      // Se iniciou sobre objeto movível e arrastou > 10px, inicia arraste imediatamente sem esperar o holdTimer
      if (!p.worldDragging && !p.placementTouch && p.holdTimer && moveDist > 10) {
        clearTimeout(p.holdTimer);
        p.holdTimer = null;
        p.worldDragging = true;
        this._dispatchCanvasTap(p.startX, p.startY);
      }

      if (p.worldDragging || p.placementTouch || this.app.playModeInteraction?.activeMode || this.app._pendingHouseDrag) {
        e.preventDefault();
        this._dispatchCanvasMouseEvent('mousemove', e.clientX, e.clientY, window);
      }
    }, { passive: false });

    // Previne zoom/scroll nativo no Safari iOS durante pinça ou arraste de objetos no canvas
    canvas.addEventListener('touchmove', (e) => {
      if (!this.enabled) return;
      if (
        (e.touches && e.touches.length >= 2) ||
        this.app.playModeInteraction?.activeMode ||
        this.app._pendingHouseDrag || this.app._pendingWorldDrag
      ) {
        e.preventDefault();
      }
    }, { passive: false });

    const endCanvasPointer = (e) => {
      if (!this.canvasPointers.has(e.pointerId)) return;
      const p = this.canvasPointers.get(e.pointerId);
      clearTimeout(p.holdTimer);
      p.holdTimer = null;
      this.canvasPointers.delete(e.pointerId);

      const elapsed = performance.now() - p.startTime;
      if (e.type === 'pointercancel') {
        this.app._pendingWorldDrag = null;
        this.app._pendingHouseDrag = null;
        if (p.worldDragging) this.app.cancelPlayModeInteraction?.();
      } else if (p.worldDragging) {
        this._dispatchCanvasMouseEvent('mousemove', e.clientX, e.clientY, window);
        this._dispatchCanvasMouseEvent('mouseup', e.clientX, e.clientY, window);
      } else if (p.placementTouch && this.app.playModeInteraction?.activeMode) {
        this._dispatchCanvasMouseEvent('mousemove', e.clientX, e.clientY, window);
        if (this.app.playModeInteraction.isDragging) {
          this._dispatchCanvasMouseEvent('mouseup', e.clientX, e.clientY, window);
        } else {
          this._dispatchCanvasTap(e.clientX, e.clientY);
        }
      } else if (!this.wasPinching && !p.moved && elapsed < 360 && this.canvasPointers.size === 0) {
        this._dispatchCanvasTap(e.clientX, e.clientY);
        if (this.app.playModeInteraction?.activeMode === 'move_object' || this.app._pendingHouseDrag || this.app._pendingWorldDrag) {
          this._dispatchCanvasMouseEvent('mouseup', e.clientX, e.clientY, window);
        }
      }

      if (this.canvasPointers.size < 2) {
        this.pinchStartDist = 0;
        if (this.canvasPointers.size === 0) {
          this.wasPinching = false;
        }
      }
    };

    canvas.addEventListener('pointerup', endCanvasPointer, { passive: true });
    canvas.addEventListener('pointercancel', endCanvasPointer, { passive: true });
  }

  _isTouchOverDraggableWorldObject(clientX, clientY) {
    const canvas = this.app?.canvas;
    const camera = this.app?.camera;
    const tileMap = this.app?.tileMap;
    if (!canvas || !camera || !tileMap) return false;
    const rect = canvas.getBoundingClientRect();
    const worldPos = camera.screenToWorld(clientX - rect.left, clientY - rect.top);

    // Dentro da casa própria: qualquer móvel em solid/decor (exceto portas/paredes)
    const inOwnHouse = Boolean(this.app.indoorSceneManager?.isInIndoorScene?.() && this.app.indoorSceneManager.activeSceneId === 'house');
    if (inOwnHouse) {
      const ts = tileMap.tileSize || 64;
      const tx = Math.floor(worldPos.x / ts);
      const ty = Math.floor(worldPos.y / ts);
      for (const ln of ['solid', 'decor']) {
        const cell = tileMap.getTile(ln, tx, ty);
        if (!cell || !cell.tileId || this.app.isTileUnderConstruction(ln, tx, ty, cell)) continue;
        const tid = String(cell.tileId).toLowerCase();
        if (tid.includes('door') || tid.includes('exit') || tid.includes('wall') || tid.includes('collider')) continue;
        return true;
      }
      return false;
    }

    // No overworld: objeto movível dentro do raio de alcance do jogador
    if (typeof this.app.findMovableObjectAt === 'function' && this.app.player) {
      const movable = this.app.findMovableObjectAt(worldPos.x, worldPos.y);
      if (movable) {
        const pCenterX = this.app.player.x + 32;
        const pCenterY = this.app.player.y + 32;
        const targetCenterX = movable.tx * 64 + 32;
        const targetCenterY = movable.ty * 64 + 32;
        const maxDist = this.app.playModeInteraction?.maxInteractionDistancePx || 192;
        if (Math.hypot(targetCenterX - pCenterX, targetCenterY - pCenterY) <= maxDist) {
          return true;
        }
      }
    }
    return false;
  }

  _dispatchCanvasMouseEvent(type, clientX, clientY, target = null) {
    const dest = target || this.app?.canvas;
    if (!dest) return;
    const evt = new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX,
      clientY,
      button: 0,
      buttons: type === 'mouseup' ? 0 : 1
    });
    dest.dispatchEvent(evt);
  }

  _dispatchCanvasTap(clientX, clientY) {
    this._dispatchCanvasMouseEvent('mousedown', clientX, clientY, this.app?.canvas);
  }

  _bindMobileHeaderQuickButtons() {
    const btnBackpack = document.getElementById('btn-mobile-backpack');
    if (btnBackpack && !btnBackpack.dataset.mobileBound) {
      btnBackpack.dataset.mobileBound = '1';
      btnBackpack.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (
          this.app?.battleArena?.isActive?.() ||
          this.app?.player?.isMounted ||
          this.app?.dragonManager?.isMounted?.()
        ) {
          return;
        }
        const modal = document.getElementById('backpack-modal');
        const isOpen = Boolean(
          modal?.classList.contains('state-compact') ||
          modal?.dataset?.dockState === 'compact' ||
          modal?.classList.contains('state-expanded') ||
          modal?.dataset?.dockState === 'expanded'
        );
        if (typeof this.app?.setInventoryDockState === 'function') {
          this.app.setInventoryDockState(isOpen ? 'collapsed' : 'compact', true);
        }
      });
    }

    const btnChat = document.getElementById('btn-mobile-chat');
    if (btnChat && !btnChat.dataset.mobileBound) {
      btnChat.dataset.mobileBound = '1';
      btnChat.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const chatEl = document.getElementById('game-chat-bar');
        if (!chatEl) return;
        const open = !chatEl.classList.contains('mobile-chat-open');
        chatEl.classList.toggle('mobile-chat-open', open);
        chatEl.style.display = open ? 'flex' : 'none';
        btnChat.classList.toggle('active', open);
        if (open) {
          const input = document.getElementById('game-chat-input');
          setTimeout(() => input?.focus(), 40);
        }
      });

      // Fecha a barra de chat mobile automaticamente ao enviar mensagem
      const btnSendChat = document.getElementById('btn-send-chat');
      btnSendChat?.addEventListener('click', () => {
        if (!this.enabled) return;
        const chatEl = document.getElementById('game-chat-bar');
        chatEl?.classList.remove('mobile-chat-open');
        if (chatEl) chatEl.style.display = 'none';
        btnChat.classList.remove('active');
      });
    }

    // Permite tocar em qualquer área do minimapa compacto para abrir o Mapa Mundi sem ativar o analógico
    const minimapHud = document.getElementById('minimap-hud');
    if (minimapHud && !minimapHud.dataset.mobileBound) {
      minimapHud.dataset.mobileBound = '1';
      minimapHud.addEventListener('pointerdown', (e) => {
        if (!this.enabled) return;
        e.stopPropagation();
      });
      minimapHud.addEventListener('click', (e) => {
        if (!this.enabled) return;
        // Se clicou no botão interno de expandir, deixa o handler nativo abrir sem alternar 2x
        if (e.target?.closest?.('#btn-minimap-expand')) return;
        e.preventDefault();
        e.stopPropagation();
        this.app?.minimap?.setExpanded?.(true);
      });
    }

    // Botões mobile do Estúdio de Códigos (#coding-modal)
    const btnToggleLuaCode = document.getElementById('btn-mobile-toggle-lua-code');
    if (btnToggleLuaCode && !btnToggleLuaCode.dataset.mobileBound) {
      btnToggleLuaCode.dataset.mobileBound = '1';
      btnToggleLuaCode.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const codingModal = document.getElementById('coding-modal');
        if (!codingModal) return;
        const showing = codingModal.classList.toggle('mobile-show-code');
        btnToggleLuaCode.classList.toggle('active', showing);
        const label = btnToggleLuaCode.querySelector('span');
        if (label) label.textContent = showing ? 'Blocos' : 'Lua';
      });
    }

    const btnMobileRunLua = document.getElementById('btn-mobile-run-lua');
    if (btnMobileRunLua && !btnMobileRunLua.dataset.mobileBound) {
      btnMobileRunLua.dataset.mobileBound = '1';
      btnMobileRunLua.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        document.getElementById('btn-run-lua')?.click();
      });
    }

    // Barra flutuante de posicionamento de objeto (Guardar / Cancelar)
    if (this.btnPlacementStash && !this.btnPlacementStash.dataset.mobileBound) {
      this.btnPlacementStash.dataset.mobileBound = '1';
      this.btnPlacementStash.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.app?.stashHeldWorldObjectInInventory?.(window.innerWidth / 2, window.innerHeight / 2);
      });
    }
    if (this.btnPlacementCancel && !this.btnPlacementCancel.dataset.mobileBound) {
      this.btnPlacementCancel.dataset.mobileBound = '1';
      this.btnPlacementCancel.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.app?.cancelPlayModeInteraction?.();
      });
    }
  }

  _isUiBlocked() {
    if (!this.app) return true;
    if (this.app.mode !== 'play') return true;
    if (this.app.mobileEnv?.isPortrait) return true;
    if (this.app.isAnyModalOpen?.()) return true;
    if (document.getElementById('npc-dialogue-box')?.classList.contains('active')) return true;
    return false;
  }

  _findNearbyInteractiveTarget() {
    const player = this.app?.player;
    const tileMap = this.app?.tileMap;
    if (!player || !tileMap) return null;

    const px = player.x + 32;
    const py = player.y + 44;

    // 1. Itens caídos no chão (precisa estar encostado — escolhe o estritamente mais próximo)
    const groundDrops = tileMap.groundItems || tileMap.groundDrops || [];
    let bestDrop = null;
    let bestDropDist = 72;
    for (let i = 0; i < groundDrops.length; i++) {
      const item = groundDrops[i];
      if (!item) continue;
      const ix = (item.x ?? (item.tx * (tileMap.tileSize || 64) + 32));
      const iy = (item.y ?? (item.ty * (tileMap.tileSize || 64) + 32));
      const d = Math.hypot(ix - px, iy - py);
      if (d <= bestDropDist) {
        bestDropDist = d;
        bestDrop = { kind: 'pickup', label: 'Coletar', worldX: ix, worldY: iy };
      }
    }
    if (bestDrop) return bestDrop;

    // 2. NPCs vivos encostados (estritamente mais próximo)
    const npcEntities = this.app.npcManager?.entities;
    if (npcEntities) {
      let bestNpc = null;
      let bestDist = 74;
      for (const npc of npcEntities.values()) {
        if (!npc) continue;
        const d = Math.hypot((npc.x + 32) - px, (npc.y + 32) - py);
        if (d < bestDist) {
          bestDist = d;
          bestNpc = npc;
        }
      }
      if (bestNpc) {
        return { kind: 'npc', label: 'Falar', worldX: bestNpc.x + 32, worldY: bestNpc.y + 32 };
      }
    }

    return null;
  }

  /**
   * Chamado no gameLoop (throttled ~8x/s) para manter botões mobile sincronizados
   * sem gerar alocação pesada por frame.
   */
  syncUI(now = performance.now()) {
    if (!this.enabled) return;
    if (now - this._lastSyncTime < 120) return;
    this._lastSyncTime = now;

    const blocked = this._isUiBlocked();
    if (this.layerEl) {
      this.layerEl.style.display = blocked ? 'none' : 'block';
    }
    if (blocked) {
      if (this.joystickPointerId !== null || this.currentDir !== null) {
        this.resetJoystick();
      }
      if (this.placementBarEl) {
        this.placementBarEl.style.display = 'none';
        this.placementBarEl.setAttribute('aria-hidden', 'true');
      }
      return;
    }

    const dm = this.app.dragonManager;
    const isMounted = Boolean(this.app.player?.isMounted || dm?.isMounted?.());
    const inCombat = Boolean(this.app.battleArena?.isActive?.() || dm?.state === 'combat');
    const activeDragon = dm?.getActiveDragon?.();
    const canFly = Boolean(
      isMounted &&
      (dm?.canActiveDragonFly?.() || activeDragon?.category === 'fly' || activeDragon?.category === 'mythic')
    );

    // Montar / Desmontar
    if (this.btnMount) {
      const hasDragon = Boolean(dm?.getActiveDragon?.());
      this.btnMount.style.display = (hasDragon && !inCombat) ? 'flex' : 'none';
      this.btnMount.classList.toggle('is-mounted', isMounted);
      if (this.mountLabelEl) {
        this.mountLabelEl.textContent = isMounted ? 'Descer' : 'Montar';
      }
    }

    // Controles de voo (Subir/Descer)
    if (this.flightControlsEl) {
      this.flightControlsEl.style.display = (canFly && !inCombat) ? 'flex' : 'none';
    }

    // Botão contextual de Interagir / Coletar
    this._nearbyTarget = inCombat ? null : this._findNearbyInteractiveTarget();
    if (this.btnInteract) {
      if (this._nearbyTarget) {
        this.btnInteract.style.display = 'flex';
        if (this.interactLabelEl) {
          this.interactLabelEl.textContent = this._nearbyTarget.label;
        }
      } else {
        this.btnInteract.style.display = 'none';
      }
    }

    // Barra flutuante de posicionamento/arraste de objeto no mobile
    if (this.placementBarEl) {
      const mode = this.app.playModeInteraction?.activeMode || null;
      const showBar = Boolean(mode && !blocked);
      this.placementBarEl.style.display = showBar ? 'flex' : 'none';
      this.placementBarEl.setAttribute('aria-hidden', showBar ? 'false' : 'true');
      if (showBar) {
        if (this.btnPlacementStash) {
          this.btnPlacementStash.style.display = mode === 'move_object' ? 'inline-flex' : 'none';
        }
        if (this.placementHintEl) {
          this.placementHintEl.textContent = mode === 'move_object'
            ? 'Arraste para mover ou toque no local'
            : 'Arraste ou toque no chão para colocar';
        }
      }
    }

    // Arco de 4 Skills / Troca rápida de dragão
    this._syncSkillArc(dm, isMounted || inCombat);
  }

  _syncSkillArc(dm, isSkillMode) {
    if (!dm || this.skillButtons.length === 0) return;

    const activeDragon = dm.getActiveDragon?.();
    const skills = isSkillMode && activeDragon ? (dm.getActiveDragonSkills?.() || activeDragon.skills || []) : [];
    const formation = !isSkillMode ? (dm.getFormationSlots?.() || dm.formation || []) : [];

    let hash = `${isSkillMode ? 'S' : 'D'}|${activeDragon?.id || ''}|`;
    this.skillButtons.forEach((btn, idx) => {
      const iconEl = btn.querySelector('.mobile-skill-icon');
      const cdEl = btn.querySelector('.mobile-skill-cd');
      const badgeEl = btn.querySelector('.mobile-skill-badge');

      if (isSkillMode) {
        const skill = skills[idx];
        btn.style.display = skill ? 'flex' : 'none';
        if (!skill) return;

        const cdLeft = dm.getSkillCooldownRemaining?.(idx) || 0;
        const onCd = cdLeft > 0.05;
        btn.classList.toggle('on-cooldown', onCd);
        btn.classList.add('mode-skill');
        btn.classList.remove('mode-dragon');
        if (cdEl) {
          cdEl.textContent = onCd ? `${Math.ceil(cdLeft)}` : '';
        }
        if (badgeEl) badgeEl.textContent = String(idx + 1);
        hash += `${skill.id || idx}:${onCd ? Math.ceil(cdLeft) : 0}|`;

        if (iconEl && iconEl.dataset.renderedKey !== `s_${skill.id || idx}`) {
          iconEl.dataset.renderedKey = `s_${skill.id || idx}`;
          iconEl.innerHTML = getDragonSkillIconSvg(skill, 22);
        }
      } else {
        const slotDragon = formation[idx];
        btn.style.display = slotDragon ? 'flex' : 'none';
        if (!slotDragon) return;

        const isCurrent = activeDragon && (slotDragon.uid === activeDragon.uid || slotDragon.id === activeDragon.id);
        btn.classList.toggle('is-active-dragon', Boolean(isCurrent));
        btn.classList.remove('on-cooldown', 'mode-skill');
        btn.classList.add('mode-dragon');
        if (cdEl) cdEl.textContent = '';
        if (badgeEl) badgeEl.textContent = String(idx + 1);
        hash += `${slotDragon.id || idx}:${isCurrent ? 1 : 0}|`;

        if (iconEl && iconEl.dataset.renderedKey !== `d_${slotDragon.id || idx}`) {
          iconEl.dataset.renderedKey = `d_${slotDragon.id || idx}`;
          iconEl.innerHTML = getDragonAvatarSvg ? getDragonAvatarSvg(slotDragon, 26) : '';
        }
      }
    });
    this._lastSkillRenderHash = hash;
  }
}
