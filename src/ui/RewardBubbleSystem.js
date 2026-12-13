/**
 * RewardBubbleSystem - Comemoração de recompensas no mapa com bolhas de sabão
 * Substitui modais de recompensa por uma fila sequencial:
 * - Personagem ergue os braços e toca fanfarra de conquista
 * - Bolhas de sabão surgem acima do personagem (itens, XP e moedas)
 * - Após a fanfarra, cada bolha voa uma por vez até o indicador/slot real
 * - Em sequências longas, os voos aceleram gradualmente
 * - Na chegada: estouro estilo clique + blop + balançada gelatinosa + incremento no HUD
 */

import { soundFX } from '../engine/SoundFX.js';
import { spawnDockSparkles } from './DockSparkles.js';

const XP_ICON_SVG = `
  <svg class="reward-bubble-svg reward-svg-xp" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
  </svg>
`;

const GOLD_ICON_SVG = `
  <svg class="reward-bubble-svg reward-svg-gold" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9"></circle>
    <path d="M12 7v10M15 9.5a2.5 2.5 0 0 0-5 0c0 3 5 2 5 5a2.5 2.5 0 0 1-5 0"></path>
  </svg>
`;

/**
 * Divide um ganho de XP ou moedas em bolhas de 10.
 * - Ganho <= 0: []
 * - Ganho < 10: [total] (uma única bolha com o valor total)
 * - Ganho >= 10: cada 10 gera uma bolha; resto é somado à última bolha do mesmo tipo
 *   Ex: 150 -> 15x10; 75 -> 6x10 + 1x15.
 */
export function splitRewardIntoBubbles(amount) {
  const total = Math.floor(Number(amount) || 0);
  if (total <= 0) return [];
  if (total < 10) return [total];

  const fullCount = Math.floor(total / 10);
  const remainder = total % 10;
  const chunks = new Array(fullCount).fill(10);
  if (remainder > 0) {
    chunks[chunks.length - 1] += remainder;
  }
  return chunks;
}

export class RewardBubbleSystem {
  constructor(options = {}) {
    this.getPlayer = options.getPlayer || (() => null);
    this.getCamera = options.getCamera || (() => null);
    this.getCanvas = options.getCanvas || (() => null);
    this.getInventorySystem = options.getInventorySystem || (() => null);
    this.getItemVisual = options.getItemVisual || (() => '');
    this.getConfirmedBalances = options.getConfirmedBalances || (() => ({ xp: 0, gold: 0 }));
    this.onDisplayUpdate = options.onDisplayUpdate || (() => {});

    this.queue = [];
    this.isPlaying = false;
    this.pendingXP = 0;
    this.pendingGold = 0;

    this._runToken = 0;
    this._activeTimers = new Set();
    this._activeRafs = new Set();
    this._activeElements = new Set();
    this._previewEl = null;
    this._previewHideTimer = null;

    this._overlayEl = null;
    this._bindLifecycleEvents();
  }

  _bindLifecycleEvents() {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && (this.isPlaying || this.queue.length > 0)) {
        this.flushAndStop();
      }
    });
    window.addEventListener('pagehide', () => {
      if (this.isPlaying || this.queue.length > 0) {
        this.flushAndStop();
      }
    });
  }

  _ensureOverlay() {
    if (typeof document === 'undefined') return null;
    if (this._overlayEl && document.body.contains(this._overlayEl)) {
      return this._overlayEl;
    }
    const layer = document.createElement('div');
    layer.id = 'reward-bubble-overlay';
    layer.className = 'reward-bubble-overlay';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
    this._overlayEl = layer;
    return layer;
  }

  getPendingOffsets() {
    return {
      pendingXP: Math.max(0, this.pendingXP),
      pendingGold: Math.max(0, this.pendingGold)
    };
  }

  /**
   * Enfileira uma recompensa já confirmada no estado do jogo.
   * @param {{ xp?: number, gold?: number, items?: Array<{ item: object, slotIndex?: number, isNew?: boolean, addedCount?: number, previousCount?: number }> }} reward
   */
  enqueue(reward = {}) {
    if (typeof document === 'undefined') return;

    const xp = Math.max(0, Math.floor(Number(reward.xp) || 0));
    const gold = Math.max(0, Math.floor(Number(reward.gold) || 0));
    const items = Array.isArray(reward.items)
      ? reward.items.filter(entry => entry && entry.item)
      : [];

    if (xp <= 0 && gold <= 0 && items.length === 0) {
      return;
    }

    this.pendingXP += xp;
    this.pendingGold += gold;
    this.onDisplayUpdate();

    const originWorldPos = (reward.originWorldPos && typeof reward.originWorldPos.x === 'number' && typeof reward.originWorldPos.y === 'number')
      ? { x: reward.originWorldPos.x, y: reward.originWorldPos.y }
      : null;
    const onComplete = typeof reward.onComplete === 'function' ? reward.onComplete : null;

    this.queue.push({ xp, gold, items, originWorldPos, onComplete });

    if (!this.isPlaying) {
      this._processQueue();
    }
  }

  /**
   * Encerra imediatamente qualquer animação em andamento e sincroniza o HUD com o saldo confirmado.
   */
  flushAndStop() {
    this._runToken += 1;

    for (const timerId of this._activeTimers) {
      clearTimeout(timerId);
    }
    this._activeTimers.clear();

    for (const rafId of this._activeRafs) {
      cancelAnimationFrame(rafId);
    }
    this._activeRafs.clear();

    if (this._previewHideTimer) {
      clearTimeout(this._previewHideTimer);
      this._previewHideTimer = null;
    }

    for (const el of this._activeElements) {
      el?.remove();
    }
    this._activeElements.clear();

    if (this._previewEl) {
      this._previewEl.remove();
      this._previewEl = null;
    }

    const pendingCallbacks = [];
    if (typeof this._activeEventOnComplete === 'function') {
      pendingCallbacks.push(this._activeEventOnComplete);
      this._activeEventOnComplete = null;
    }
    for (const queued of this.queue) {
      if (typeof queued?.onComplete === 'function') {
        pendingCallbacks.push(queued.onComplete);
      }
    }

    this.queue = [];
    this.pendingXP = 0;
    this.pendingGold = 0;
    this.isPlaying = false;

    const player = this.getPlayer();
    player?.setCelebrating?.(false);

    this.onDisplayUpdate();

    for (const cb of pendingCallbacks) {
      try {
        cb();
      } catch (err) {
        console.error('Erro ao finalizar callback onComplete da recompensa:', err);
      }
    }
  }

  _wait(ms, token) {
    return new Promise((resolve) => {
      if (token !== this._runToken) {
        resolve(false);
        return;
      }
      const timerId = setTimeout(() => {
        this._activeTimers.delete(timerId);
        resolve(token === this._runToken);
      }, Math.max(0, ms));
      this._activeTimers.add(timerId);
    });
  }

  async _processQueue() {
    if (this.isPlaying) return;
    this.isPlaying = true;
    const token = this._runToken;

    try {
      while (this.queue.length > 0 && token === this._runToken) {
        const event = this.queue.shift();
        this._activeEventOnComplete = typeof event?.onComplete === 'function' ? event.onComplete : null;
        await this._playEvent(event, token);
        if (token !== this._runToken) return;
        const doneCb = this._activeEventOnComplete;
        this._activeEventOnComplete = null;
        if (typeof doneCb === 'function') {
          try {
            doneCb();
          } catch (err) {
            console.error('Erro no callback onComplete da recompensa:', err);
          }
        }
        if (this.queue.length > 0) {
          const ok = await this._wait(180, token);
          if (!ok) return;
        }
      }
    } finally {
      if (token === this._runToken) {
        this.isPlaying = false;
        this.pendingXP = 0;
        this.pendingGold = 0;
        const player = this.getPlayer();
        player?.setCelebrating?.(false);
        this.onDisplayUpdate();
      }
    }
  }

  _getPlayerHeadScreenPos() {
    const player = this.getPlayer();
    const camera = this.getCamera();
    const canvas = this.getCanvas();

    if (player && camera && canvas && typeof camera.worldToScreen === 'function') {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const screen = camera.worldToScreen(player.x + 32, player.y - 8);
        const rawX = rect.left + screen.x;
        const rawY = rect.top + screen.y;
        return {
          x: Math.max(72, Math.min(window.innerWidth - 72, rawX)),
          y: Math.max(118, Math.min(window.innerHeight - 130, rawY))
        };
      }
    }

    return {
      x: window.innerWidth / 2,
      y: Math.max(150, window.innerHeight * 0.45)
    };
  }

  _buildSequence(event) {
    const xpChunks = splitRewardIntoBubbles(event.xp);
    const goldChunks = splitRewardIntoBubbles(event.gold);
    const sequence = [];

    xpChunks.forEach((amount) => {
      sequence.push({ type: 'xp', amount });
    });

    goldChunks.forEach((amount) => {
      sequence.push({ type: 'gold', amount });
    });

    (event.items || []).forEach((itemEntry) => {
      sequence.push({
        type: 'item',
        item: itemEntry.item,
        slotIndex: itemEntry.slotIndex,
        isNew: Boolean(itemEntry.isNew),
        addedCount: itemEntry.addedCount || 1,
        previousCount: itemEntry.previousCount || 0
      });
    });

    return sequence;
  }

  _createBubbleElement(descriptor, extraClass = '') {
    const el = document.createElement('div');
    el.className = `reward-soap-bubble reward-bubble-${descriptor.type}${extraClass ? ` ${extraClass}` : ''}`;

    let innerHtml = '';
    if (descriptor.type === 'xp') {
      innerHtml = `
        <div class="reward-bubble-icon">${XP_ICON_SVG}</div>
        <span class="reward-bubble-label">+${descriptor.amount}</span>
      `;
    } else if (descriptor.type === 'gold') {
      const visualHtml = this.getItemVisual({ id: 'gold_coin', name: 'Moedas da Ilha' }) || GOLD_ICON_SVG;
      innerHtml = `
        <div class="reward-bubble-icon reward-bubble-coin-visual">${visualHtml}</div>
        <span class="reward-bubble-label">+${descriptor.amount}</span>
      `;
    } else {
      const visualHtml = this.getItemVisual(descriptor.item);
      const countBadge = descriptor.addedCount > 1
        ? `<span class="reward-bubble-label">+${descriptor.addedCount}</span>`
        : '';
      innerHtml = `
        <div class="reward-bubble-icon reward-bubble-item-visual">${visualHtml}</div>
        ${countBadge}
      `;
    }

    el.innerHTML = `<div class="reward-soap-sheen"></div>${innerHtml}`;
    return el;
  }

  _getTriangleOffsets(count) {
    if (count <= 1) {
      return [{ dx: 0, dy: -42 }];
    }
    if (count === 2) {
      return [
        { dx: -36, dy: -34 },
        { dx: 36, dy: -34 }
      ];
    }
    // Grupo de 3: 1 bolha acima e 2 abaixo (formação em triângulo)
    return [
      { dx: 0, dy: -74 },
      { dx: -38, dy: -22 },
      { dx: 38, dy: -22 }
    ];
  }

  _getAnchorScreenPos(originWorldPos = null) {
    if (originWorldPos) {
      const camera = this.getCamera();
      const canvas = this.getCanvas();
      if (camera && canvas && typeof camera.worldToScreen === 'function') {
        const rect = canvas.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const screen = camera.worldToScreen(originWorldPos.x, originWorldPos.y);
          const rawX = rect.left + screen.x;
          const rawY = rect.top + screen.y;
          return {
            x: Math.max(72, Math.min(window.innerWidth - 72, rawX)),
            y: Math.max(118, Math.min(window.innerHeight - 130, rawY))
          };
        }
      }
    }
    return this._getPlayerHeadScreenPos();
  }

  _spawnHoverGroup(groupSteps, overlay, originWorldPos = null) {
    const anchor = this._getAnchorScreenPos(originWorldPos);
    const offsets = this._getTriangleOffsets(groupSteps.length);

    return groupSteps.map((step, idx) => {
      const offset = offsets[idx] || { dx: 0, dy: -42 };
      const x = Math.max(48, Math.min(window.innerWidth - 48, anchor.x + offset.dx));
      const y = Math.max(48, Math.min(window.innerHeight - 64, anchor.y + offset.dy));

      const el = this._createBubbleElement(step, 'is-hovering');
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.style.animationDelay = `${idx * 65}ms`;
      overlay.appendChild(el);
      this._activeElements.add(el);

      return { step, el, x, y };
    });
  }

  _resolveTargetForBubble(step) {
    if (step.type === 'xp') {
      const xpTrack = document.querySelector('.hero-xp-track');
      const heroBtn = document.getElementById('btn-hero-profile');
      const targetEl = (xpTrack && xpTrack.offsetParent !== null) ? xpTrack : heroBtn;
      if (targetEl) {
        const rect = targetEl.getBoundingClientRect();
        return {
          x: rect.left + rect.width * 0.5,
          y: rect.top + rect.height * 0.5,
          wobbleEls: [heroBtn, xpTrack].filter(Boolean),
          color: '#19c8b9',
          usesPreview: false
        };
      }
      return { x: 140, y: 30, wobbleEls: [], color: '#19c8b9', usesPreview: false };
    }

    if (step.type === 'gold') {
      const goldPill = document.getElementById('header-gold-pill');
      const goldIcon = goldPill?.querySelector('.gold-icon-svg');
      const targetEl = (goldIcon && goldIcon.offsetParent !== null) ? goldIcon : goldPill;
      if (targetEl) {
        const rect = targetEl.getBoundingClientRect();
        return {
          x: rect.left + rect.width * 0.5,
          y: rect.top + rect.height * 0.5,
          wobbleEls: [goldPill, goldIcon].filter(Boolean),
          color: '#f59e0b',
          usesPreview: false
        };
      }
      return { x: 250, y: 30, wobbleEls: [], color: '#f59e0b', usesPreview: false };
    }

    // Item bubble -> slot exato na mochila (expandida ou compacta) ou prévia rápida junto ao ícone da mochila
    const inventorySystem = this.getInventorySystem();
    let slotIndex = typeof step.slotIndex === 'number' && step.slotIndex >= 0
      ? step.slotIndex
      : (inventorySystem?.getSlotIndexForItem?.(step.item.id, step.item) ?? 0);

    const dockModal = document.getElementById('backpack-modal');
    const dockState = dockModal?.dataset?.dockState || 'collapsed';

    if (dockState === 'expanded') {
      const slotEl = document.querySelector(`#backpack-items-grid .ac-pocket-slot[data-slot="${slotIndex}"]`);
      if (slotEl && slotEl.offsetParent !== null) {
        const rect = slotEl.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          return {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
            wobbleEls: [slotEl],
            color: '#19c8b9',
            usesPreview: false
          };
        }
      }
    } else if (dockState === 'compact') {
      const slotEl = document.querySelector(`#ac-dock-horizontal-slots .ac-dock-slot[data-slot="${slotIndex}"]`);
      if (slotEl && slotEl.offsetParent !== null) {
        slotEl.scrollIntoView?.({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
        const rect = slotEl.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          return {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
            wobbleEls: [slotEl],
            color: '#19c8b9',
            usesPreview: false
          };
        }
      }
    }

    // Mochila fechada (ou aba diferente aberta): mostra prévia rápida do slot junto ao ícone da mochila
    const preview = this._showCollapsedSlotPreview(step, slotIndex);
    const bagPill = document.getElementById('ac-dock-collapsed-pill');
    const headerBagBtn = document.getElementById('btn-open-backpack');
    const bagEl = (bagPill && bagPill.offsetParent !== null) ? bagPill : headerBagBtn;

    if (preview) {
      const rect = preview.slotEl.getBoundingClientRect();
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        wobbleEls: [preview.slotEl, bagEl].filter(Boolean),
        color: '#19c8b9',
        usesPreview: true,
        preview
      };
    }

    if (bagEl) {
      const rect = bagEl.getBoundingClientRect();
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        wobbleEls: [bagEl],
        color: '#19c8b9',
        usesPreview: false
      };
    }

    return {
      x: window.innerWidth / 2,
      y: window.innerHeight - 44,
      wobbleEls: [],
      color: '#19c8b9',
      usesPreview: false
    };
  }

  _showCollapsedSlotPreview(step, slotIndex) {
    const overlay = this._ensureOverlay();
    if (!overlay) return null;

    if (this._previewHideTimer) {
      clearTimeout(this._previewHideTimer);
      this._previewHideTimer = null;
    }
    if (this._previewEl) {
      this._previewEl.remove();
      this._previewEl = null;
    }

    const bagPill = document.getElementById('ac-dock-collapsed-pill');
    const headerBagBtn = document.getElementById('btn-open-backpack');
    const isBottomPillVisible = Boolean(bagPill && bagPill.offsetParent !== null);
    const anchorEl = isBottomPillVisible ? bagPill : headerBagBtn;

    let anchorX = window.innerWidth / 2;
    let anchorY = window.innerHeight - 78;
    let placement = 'above';

    if (anchorEl) {
      const rect = anchorEl.getBoundingClientRect();
      anchorX = rect.left + rect.width / 2;
      if (isBottomPillVisible) {
        anchorY = rect.top - 14;
        placement = 'above';
      } else {
        anchorY = rect.bottom + 14;
        placement = 'below';
      }
    }

    const card = document.createElement('div');
    card.className = `reward-slot-preview placement-${placement}`;
    card.style.left = `${anchorX}px`;
    card.style.top = `${anchorY}px`;

    const slotEl = document.createElement('div');
    slotEl.className = `ac-dock-slot reward-preview-slot ${step.isNew ? 'empty' : 'filled'}`;
    slotEl.dataset.slot = String(slotIndex);

    if (!step.isNew && step.previousCount > 0) {
      slotEl.innerHTML = `
        <div class="ac-dock-slot-icon">${this.getItemVisual(step.item)}</div>
        ${step.previousCount > 1 ? `<span class="ac-dock-slot-badge">x${step.previousCount}</span>` : ''}
      `;
    }

    const caption = document.createElement('div');
    caption.className = 'reward-preview-caption';
    caption.textContent = step.isNew ? `Bolso ${slotIndex + 1}` : `${step.item.name}`;

    card.appendChild(slotEl);
    card.appendChild(caption);
    overlay.appendChild(card);

    this._previewEl = card;
    this._activeElements.add(card);

    // Força reflow para entrada suave
    void card.offsetWidth;
    card.classList.add('visible');

    return {
      card,
      slotEl,
      settle: () => {
        const totalCount = step.item.count || ((step.previousCount || 0) + (step.addedCount || 1));
        slotEl.classList.remove('empty');
        slotEl.classList.add('filled');
        slotEl.innerHTML = `
          <div class="ac-dock-slot-icon">${this.getItemVisual(step.item)}</div>
          ${totalCount > 1 ? `<span class="ac-dock-slot-badge">x${totalCount}</span>` : ''}
        `;
        caption.textContent = totalCount > 1 ? `${step.item.name} x${totalCount}` : step.item.name;
      }
    };
  }

  _scheduleHidePreview(delayMs = 700, token = this._runToken) {
    if (this._previewHideTimer) {
      clearTimeout(this._previewHideTimer);
    }
    const card = this._previewEl;
    if (!card) return;

    this._previewHideTimer = setTimeout(() => {
      this._previewHideTimer = null;
      if (token !== this._runToken) return;
      card.classList.remove('visible');
      card.classList.add('hiding');
      const removeTimer = setTimeout(() => {
        this._activeTimers.delete(removeTimer);
        card.remove();
        this._activeElements.delete(card);
        if (this._previewEl === card) {
          this._previewEl = null;
        }
      }, 240);
      this._activeTimers.add(removeTimer);
    }, delayMs);
  }

  _triggerJellyBounce(elements) {
    for (const el of elements) {
      if (!el || !el.classList) continue;
      el.classList.remove('reward-jelly-bounce');
      void el.offsetWidth;
      el.classList.add('reward-jelly-bounce');
      const timerId = setTimeout(() => {
        this._activeTimers.delete(timerId);
        el.classList.remove('reward-jelly-bounce');
      }, 460);
      this._activeTimers.add(timerId);
    }
  }

  _spawnPopEffect(x, y, color = '#19c8b9') {
    const overlay = this._ensureOverlay();
    if (overlay) {
      const ring = document.createElement('div');
      ring.className = 'reward-bubble-pop-ring';
      ring.style.left = `${x}px`;
      ring.style.top = `${y}px`;
      ring.style.borderColor = color;
      overlay.appendChild(ring);
      this._activeElements.add(ring);

      const timerId = setTimeout(() => {
        this._activeTimers.delete(timerId);
        ring.remove();
        this._activeElements.delete(ring);
      }, 340);
      this._activeTimers.add(timerId);
    }

    // Reaproveita o efeito de faíscas de clique/dock da plataforma
    spawnDockSparkles(x, y, color);
  }

  _flySingleBubble(step, startX, startY, target, durationMs, token) {
    return new Promise((resolve) => {
      if (token !== this._runToken) {
        resolve(false);
        return;
      }

      const overlay = this._ensureOverlay();
      if (!overlay) {
        resolve(true);
        return;
      }

      const bubbleEl = this._createBubbleElement(step, 'is-flying');
      bubbleEl.style.left = `${startX}px`;
      bubbleEl.style.top = `${startY}px`;
      overlay.appendChild(bubbleEl);
      this._activeElements.add(bubbleEl);

      // Curva parabólica suave para dar sensação leve de bolha de sabão
      const midX = (startX + target.x) / 2 + (target.x >= startX ? -18 : 18);
      const midY = Math.min(startY, target.y) - 36;
      const startTime = performance.now();

      const tick = (now) => {
        if (token !== this._runToken) {
          bubbleEl.remove();
          this._activeElements.delete(bubbleEl);
          resolve(false);
          return;
        }

        const t = Math.min(1, (now - startTime) / Math.max(80, durationMs));
        // Ease in-out cubic leve
        const ease = t < 0.5
          ? 2 * t * t
          : 1 - Math.pow(-2 * t + 2, 2) / 2;

        const inv = 1 - ease;
        const curX = inv * inv * startX + 2 * inv * ease * midX + ease * ease * target.x;
        const curY = inv * inv * startY + 2 * inv * ease * midY + ease * ease * target.y;
        const wobbleX = Math.sin(t * Math.PI * 3) * (1 - t) * 4;
        const scale = t < 0.15
          ? 0.85 + (t / 0.15) * 0.2
          : (t > 0.88 ? 1.05 + ((t - 0.88) / 0.12) * 0.18 : 1.05);

        bubbleEl.style.left = `${curX + wobbleX}px`;
        bubbleEl.style.top = `${curY}px`;
        bubbleEl.style.transform = `translate(-50%, -50%) scale(${scale.toFixed(3)})`;

        if (t < 1) {
          const rafId = requestAnimationFrame(tick);
          this._activeRafs.add(rafId);
        } else {
          bubbleEl.remove();
          this._activeElements.delete(bubbleEl);
          resolve(true);
        }
      };

      const rafId = requestAnimationFrame(tick);
      this._activeRafs.add(rafId);
    });
  }

  async _playEvent(event, token) {
    const overlay = this._ensureOverlay();
    if (!overlay || token !== this._runToken) return;

    const sequence = this._buildSequence(event);
    if (sequence.length === 0) return;

    // 1. Personagem ergue os braços e toca som de conquista
    const player = this.getPlayer();
    player?.setCelebrating?.(true);

    const fanfareDurationMs = soundFX.playAchievementFanfare();

    // 2. Agrupa as bolhas individuais em grupos de 3 (1 acima e 2 abaixo)
    const groups = [];
    for (let idx = 0; idx < sequence.length; idx += 3) {
      groups.push(sequence.slice(idx, idx + 3));
    }

    // Exibe o primeiro grupo de até 3 bolhas individuais durante a fanfarra
    let activeGroupSlots = this._spawnHoverGroup(groups[0], overlay, event.originWorldPos);

    // Aguarda o fim do som de conquista (mesmo se áudio estiver silenciado)
    const afterFanfare = await this._wait(fanfareDurationMs, token);
    if (!afterFanfare) return;

    // 3. Envia cada bolha a partir de sua própria posição no grupo de 3
    const totalSteps = sequence.length;
    let stepIndex = 0;

    for (let g = 0; g < groups.length; g++) {
      if (token !== this._runToken) return;

      if (g > 0) {
        activeGroupSlots = this._spawnHoverGroup(groups[g], overlay, event.originWorldPos);
        const groupAccel = totalSteps > 4
          ? Math.min(1, stepIndex / Math.min(12, totalSteps - 1))
          : 0;
        const groupIntroMs = Math.round(140 - groupAccel * 85); // 140ms -> 55ms
        const groupReady = await this._wait(groupIntroMs, token);
        if (!groupReady) return;
      }

      for (let j = 0; j < activeGroupSlots.length; j++) {
        if (token !== this._runToken) return;

        const slot = activeGroupSlots[j];
        const step = slot.step;
        const i = stepIndex++;

        const startX = slot.x;
        const startY = slot.y;

        // Remove esta bolha flutuante específica no instante em que ela parte em voo
        if (slot.el) {
          slot.el.remove();
          this._activeElements.delete(slot.el);
          slot.el = null;
        }

        // Aceleração gradual para sequências longas
        const accel = totalSteps > 4
          ? Math.min(1, i / Math.min(12, totalSteps - 1))
          : 0;
        const baseFlightMs = Math.round(310 - accel * 195); // 310ms -> 115ms
        const flightMs = step.type === 'item' ? Math.max(270, baseFlightMs) : baseFlightMs;
        const gapMs = Math.round(55 - accel * 43); // 55ms -> 12ms

        const target = this._resolveTargetForBubble(step);

        // Se houver prévia da mochila fechada, dá um respiro curtíssimo para a prévia aparecer antes da chegada
        if (target.usesPreview) {
          const previewReady = await this._wait(70, token);
          if (!previewReady) return;
        }

        const arrived = await this._flySingleBubble(step, startX, startY, target, flightMs, token);
        if (!arrived) return;

        // 4. Estouro na chegada: blop + partículas/anel + balançada gelatinosa + incremento no HUD
        const pitch = 0.94 + Math.min(0.45, i * 0.024);
        soundFX.playBlop(pitch);
        this._spawnPopEffect(target.x, target.y, target.color);

        if (step.type === 'xp') {
          const confirmed = this.getConfirmedBalances();
          const prevDisplayedXP = Math.max(0, confirmed.xp - this.pendingXP);
          const prevLevel = Math.max(1, Math.floor(prevDisplayedXP / 200) + 1);

          this.pendingXP = Math.max(0, this.pendingXP - step.amount);
          this.onDisplayUpdate();

          const nextDisplayedXP = Math.max(0, confirmed.xp - this.pendingXP);
          const nextLevel = Math.max(1, Math.floor(nextDisplayedXP / 200) + 1);

          const wobbleTargets = [...target.wobbleEls];
          if (nextLevel > prevLevel) {
            const levelEl = document.getElementById('header-hero-level');
            if (levelEl) wobbleTargets.push(levelEl);
          }
          this._triggerJellyBounce(wobbleTargets);
        } else if (step.type === 'gold') {
          this.pendingGold = Math.max(0, this.pendingGold - step.amount);
          this.onDisplayUpdate();
          this._triggerJellyBounce(target.wobbleEls);
        } else if (step.type === 'item') {
          if (target.usesPreview && target.preview) {
            target.preview.settle();
            this._triggerJellyBounce(target.wobbleEls);
            this._scheduleHidePreview(720, token);
          } else {
            this._triggerJellyBounce(target.wobbleEls);
          }
        }

        if (i < totalSteps - 1) {
          const nextOk = await this._wait(gapMs, token);
          if (!nextOk) return;
        }
      }
    }

    // Limpa qualquer bolha flutuante remanescente por segurança
    for (const slot of activeGroupSlots) {
      if (slot.el) {
        slot.el.remove();
        this._activeElements.delete(slot.el);
      }
    }
  }
}

export default RewardBubbleSystem;
