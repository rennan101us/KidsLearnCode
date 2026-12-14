/**
 * TouchDragDropManager.js - KidsLearnCode
 * Motor unificado de Drag & Drop via Pointer Events para telas touch (smartphones/tablets).
 *
 * Recursos:
 * - Compatibilidade transparente com todos os elementos [draggable="true"] da plataforma
 *   (Estúdio de Códigos ScratchBlockEngine, Mochila, Itens de Missão, Formação de Dragões)
 * - Em listas com rolagem, inicia arraste ao segurar (~150ms) OU puxar perpendicularmente ao scroll
 * - Fantasma visual flutuante (.touch-drag-ghost) deslocado acima do dedo para visibilidade total
 * - Auto-scroll suave ao aproximar o dedo das bordas de containers roláveis
 */

class SyntheticDataTransfer {
  constructor() {
    this._store = new Map();
    this.dropEffect = 'move';
    this.effectAllowed = 'all';
    this.files = [];
    this.items = [];
  }

  get types() {
    return Array.from(this._store.keys());
  }

  setData(type, val) {
    this._store.set(String(type), String(val));
  }

  getData(type) {
    return this._store.get(String(type)) || '';
  }

  clearData(type) {
    if (type) this._store.delete(String(type));
    else this._store.clear();
  }

  setDragImage() {}
}

export class TouchDragDropManager {
  constructor(options = {}) {
    this.holdDelayMs = options.holdDelayMs ?? 150;
    this.moveTolerancePx = options.moveTolerancePx ?? 10;
    this.active = false;

    this._pointerId = null;
    this._sourceEl = null;
    this._ghostEl = null;
    this._dataTransfer = null;
    this._lastTarget = null;
    this._scrollParent = null;
    this._holdTimer = null;
    this._isDragging = false;
    this._startX = 0;
    this._startY = 0;
    this._lastX = 0;
    this._lastY = 0;
    this._autoScrollRaf = null;

    this._onPointerDown = (e) => this._handlePointerDown(e);
    this._onPointerMove = (e) => this._handlePointerMove(e);
    this._onPointerUp = (e) => this._handlePointerEnd(e, false);
    this._onPointerCancel = (e) => this._handlePointerEnd(e, true);
    this._onTouchMove = (e) => this._handleTouchMove(e);
    this._onContextMenu = (e) => this._handleContextMenu(e);
  }

  enable() {
    if (this.active) return;
    this.active = true;
    document.addEventListener('pointerdown', this._onPointerDown, { passive: true });
    document.addEventListener('pointermove', this._onPointerMove, { passive: false });
    document.addEventListener('pointerup', this._onPointerUp, { passive: true });
    document.addEventListener('pointercancel', this._onPointerCancel, { passive: true });
    // Crucial on iOS Safari / Android Chrome: pointermove.preventDefault() does NOT stop native
    // scrolling once a touch begins; only a non-passive touchmove listener stops scroll hijacking.
    document.addEventListener('touchmove', this._onTouchMove, { passive: false });
    document.addEventListener('contextmenu', this._onContextMenu, { capture: true, passive: false });
  }

  disable() {
    if (!this.active) return;
    this.active = false;
    this._cleanup();
    document.removeEventListener('pointerdown', this._onPointerDown);
    document.removeEventListener('pointermove', this._onPointerMove);
    document.removeEventListener('pointerup', this._onPointerUp);
    document.removeEventListener('pointercancel', this._onPointerCancel);
    document.removeEventListener('touchmove', this._onTouchMove);
    document.removeEventListener('contextmenu', this._onContextMenu, { capture: true });
  }

  _handleTouchMove(e) {
    if (this._isDragging) {
      e.preventDefault();
    }
  }

  _handleContextMenu(e) {
    if (this._isDragging || this._sourceEl) {
      e.preventDefault();
    }
  }

  _findDraggableAncestor(el) {
    let cur = el;
    while (cur && cur !== document.body) {
      if (cur.getAttribute && cur.getAttribute('draggable') === 'true') {
        return cur;
      }
      cur = cur.parentElement;
    }
    return null;
  }

  _findScrollableParent(el) {
    let cur = el?.parentElement;
    while (cur && cur !== document.body) {
      const style = window.getComputedStyle(cur);
      const canScrollY = (style.overflowY === 'auto' || style.overflowY === 'scroll') && cur.scrollHeight > cur.clientHeight + 4;
      const canScrollX = (style.overflowX === 'auto' || style.overflowX === 'scroll') && cur.scrollWidth > cur.clientWidth + 4;
      if (canScrollY || canScrollX) {
        return { el: cur, canScrollY, canScrollX };
      }
      cur = cur.parentElement;
    }
    return null;
  }

  _isInteractiveChild(target) {
    if (!target || !target.closest) return false;
    return Boolean(target.closest('button, input, select, textarea, a, .block-delete-btn, .codekit-dropdown-trigger, .codekit-dropdown-menu'));
  }

  _handlePointerDown(e) {
    if (e.pointerType === 'mouse' || this._pointerId !== null) return;
    if (this._isInteractiveChild(e.target)) return;

    const draggableEl = this._findDraggableAncestor(e.target);
    if (!draggableEl) return;

    this._pointerId = e.pointerId;
    this._sourceEl = draggableEl;
    this._scrollParent = this._findScrollableParent(draggableEl);
    this._startX = e.clientX;
    this._startY = e.clientY;
    this._lastX = e.clientX;
    this._lastY = e.clientY;
    this._isDragging = false;

    clearTimeout(this._holdTimer);
    this._holdTimer = setTimeout(() => {
      if (this._pointerId === e.pointerId && this._sourceEl && !this._isDragging) {
        this._beginDrag(this._lastX, this._lastY);
      }
    }, this.holdDelayMs);
  }

  _handlePointerMove(e) {
    if (e.pointerId !== this._pointerId || !this._sourceEl) return;

    this._lastX = e.clientX;
    this._lastY = e.clientY;
    const dx = e.clientX - this._startX;
    const dy = e.clientY - this._startY;
    const dist = Math.hypot(dx, dy);

    if (!this._isDragging) {
      if (dist < this.moveTolerancePx) return;

      // Se o container só rola na vertical e o usuário puxou na horizontal (perpendicular), inicia arraste imediatamente!
      if (this._scrollParent) {
        const pulledPerpendicular =
          (this._scrollParent.canScrollY && !this._scrollParent.canScrollX && Math.abs(dx) > Math.abs(dy) * 1.35) ||
          (this._scrollParent.canScrollX && !this._scrollParent.canScrollY && Math.abs(dy) > Math.abs(dx) * 1.35);

        if (pulledPerpendicular) {
          clearTimeout(this._holdTimer);
          this._beginDrag(e.clientX, e.clientY);
        } else {
          // Usuário está rolando a lista: cancela tentativa de arraste
          this._cleanup();
          return;
        }
      } else {
        clearTimeout(this._holdTimer);
        this._beginDrag(e.clientX, e.clientY);
      }
    }

    if (this._isDragging) {
      e.preventDefault();
      const targetY = this._getVisualTargetY(e.clientY);
      this._updateGhostPosition(e.clientX, e.clientY);
      this._dispatchDragOverAt(e.clientX, targetY);
    }
  }

  _handlePointerEnd(e, isCancel) {
    if (e.pointerId !== this._pointerId) return;

    if (this._isDragging && this._sourceEl) {
      const targetY = this._getVisualTargetY(e.clientY);
      if (!isCancel) {
        const dropTarget = this._getElementUnderPoint(e.clientX, targetY);
        if (dropTarget) {
          this._dispatchSyntheticEvent(dropTarget, 'drop', e.clientX, targetY);
          this._dispatchSyntheticEvent(dropTarget, 'dragleave', e.clientX, targetY);
        }
      } else if (this._lastTarget) {
        this._dispatchSyntheticEvent(this._lastTarget, 'dragleave', e.clientX, targetY);
      }

      this._dispatchSyntheticEvent(this._sourceEl, 'dragend', e.clientX, targetY);
      // Mark briefly so a trailing synthetic click on the source element won't double-fire
      document.body.dataset.lastTouchDragEnd = String(Date.now());
    }

    this._cleanup();
  }

  _getVisualTargetY(clientY) {
    return Math.max(8, clientY - 28);
  }

  _beginDrag(clientX, clientY) {
    if (!this._sourceEl || this._isDragging) return;
    this._isDragging = true;
    this._dataTransfer = new SyntheticDataTransfer();

    const ok = this._dispatchSyntheticEvent(this._sourceEl, 'dragstart', clientX, clientY);
    if (!ok) {
      this._cleanup();
      return;
    }

    // Cria fantasma visual leve
    const rect = this._sourceEl.getBoundingClientRect();
    const ghost = this._sourceEl.cloneNode(true);
    ghost.classList.add('touch-drag-ghost');
    ghost.style.width = `${Math.max(48, Math.min(rect.width, 280))}px`;
    ghost.style.height = `${Math.max(36, Math.min(rect.height, 120))}px`;
    document.body.appendChild(ghost);
    this._ghostEl = ghost;
    this._sourceEl.classList.add('touch-drag-source');
    document.body.classList.add('is-touch-dragging');

    this._updateGhostPosition(clientX, clientY);
    this._startAutoScrollLoop();
  }

  _updateGhostPosition(clientX, clientY) {
    if (!this._ghostEl) return;
    // Desloca ligeiramente acima do dedo para o jogador ver o item/bloco com clareza
    this._ghostEl.style.transform = `translate3d(${Math.round(clientX)}px, ${Math.round(clientY - 28)}px, 0) translate(-50%, -50%) scale(1.04)`;
  }

  _getElementUnderPoint(clientX, clientY) {
    const els = document.elementsFromPoint(clientX, clientY);
    for (let i = 0; i < els.length; i++) {
      const el = els[i];
      if (!el) continue;
      if (this._ghostEl && (el === this._ghostEl || this._ghostEl.contains(el))) continue;
      return el;
    }
    return null;
  }

  _dispatchDragOverAt(clientX, clientY) {
    const target = this._getElementUnderPoint(clientX, clientY);
    if (target !== this._lastTarget) {
      if (this._lastTarget) {
        this._dispatchSyntheticEvent(this._lastTarget, 'dragleave', clientX, clientY);
      }
      if (target) {
        this._dispatchSyntheticEvent(target, 'dragenter', clientX, clientY);
      }
      this._lastTarget = target;
    }
    if (target) {
      this._dispatchSyntheticEvent(target, 'dragover', clientX, clientY);
    }
  }

  _dispatchSyntheticEvent(target, type, clientX, clientY) {
    const evt = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperty(evt, 'dataTransfer', { value: this._dataTransfer });
    Object.defineProperty(evt, 'clientX', { value: clientX });
    Object.defineProperty(evt, 'clientY', { value: clientY });
    Object.defineProperty(evt, 'pageX', { value: clientX + (window.scrollX || 0) });
    Object.defineProperty(evt, 'pageY', { value: clientY + (window.scrollY || 0) });
    return target.dispatchEvent(evt);
  }

  _startAutoScrollLoop() {
    cancelAnimationFrame(this._autoScrollRaf);
    const step = () => {
      if (!this._isDragging) return;
      const target = this._getElementUnderPoint(this._lastX, this._lastY);
      const scrollInfo = target ? this._findScrollableParent(target) : null;
      if (scrollInfo && scrollInfo.el) {
        const rect = scrollInfo.el.getBoundingClientRect();
        const edge = 36;
        const speed = 7;
        if (scrollInfo.canScrollY) {
          if (this._lastY < rect.top + edge) scrollInfo.el.scrollTop -= speed;
          else if (this._lastY > rect.bottom - edge) scrollInfo.el.scrollTop += speed;
        }
        if (scrollInfo.canScrollX) {
          if (this._lastX < rect.left + edge) scrollInfo.el.scrollLeft -= speed;
          else if (this._lastX > rect.right - edge) scrollInfo.el.scrollLeft += speed;
        }
      }
      this._autoScrollRaf = requestAnimationFrame(step);
    };
    this._autoScrollRaf = requestAnimationFrame(step);
  }

  _cleanup() {
    clearTimeout(this._holdTimer);
    this._holdTimer = null;
    cancelAnimationFrame(this._autoScrollRaf);
    this._autoScrollRaf = null;

    if (this._ghostEl && this._ghostEl.parentNode) {
      this._ghostEl.parentNode.removeChild(this._ghostEl);
    }
    if (this._sourceEl) {
      this._sourceEl.classList.remove('touch-drag-source');
    }
    document.body.classList.remove('is-touch-dragging');

    this._ghostEl = null;
    this._sourceEl = null;
    this._dataTransfer = null;
    this._lastTarget = null;
    this._scrollParent = null;
    this._pointerId = null;
    this._isDragging = false;
  }
}
