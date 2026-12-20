/**
 * TutorialSpotlight.js - KidsLearnCode
 *
 * Tutorial agressivo (mobile e PC): nas ações obrigatórias o resto da tela
 * escurece (~70%) com recorte iluminado, anel pulsante e indicador animado
 * (mãozinha no toque, cursor no PC), e só o alvo aceita toque/clique.
 * No deslocamento o mundo continua visível, mas botões e atalhos que
 * desviam do tutorial ficam bloqueados. Sem botão de pular.
 */

import { soundFX } from './SoundFX.js';
import { resolveTutorialSpotlightSpec, elRect, centerOf } from './TutorialSpotlightTargets.js';

const CURSOR_SVG = `<svg viewBox="0 0 24 24" fill="#fdfbf7" stroke="#7a583e" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 3l7.5 17 2.3-7.2L21 10.5z"></path></svg>`;
const HAND_SVG = `<svg viewBox="0 0 24 24" fill="#fdfbf7" stroke="#7a583e" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2"></path><path d="M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2"></path><path d="M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8"></path><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"></path></svg>`;

export function pointInRects(x, y, rects, pad = 0) {
  return (rects || []).some(r =>
    x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad);
}

export function roundedRectPath(x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  return `M${x + rad},${y} H${x + w - rad} A${rad},${rad} 0 0 1 ${x + w},${y + rad} ` +
    `V${y + h - rad} A${rad},${rad} 0 0 1 ${x + w - rad},${y + h} H${x + rad} ` +
    `A${rad},${rad} 0 0 1 ${x},${y + h - rad} V${y + rad} A${rad},${rad} 0 0 1 ${x + rad},${y} Z`;
}

// Path do escurecimento: tela inteira menos os recortes (even-odd)
export function spotlightPath(width, height, rects) {
  const holes = (rects || []).map(r => roundedRectPath(r.x, r.y, r.w, r.h, r.r ?? 18)).join(' ');
  return `M0,0 H${width} V${height} H0 Z ${holes}`;
}

export class TutorialSpotlight {
  constructor(game, tutorial) {
    this.game = game;
    this.tutorial = tutorial;
    this.spec = null;
    this._key = '';
    this._allowedPointers = new Set();
    this._lastAllowedUp = null;
    this._lastFeedbackAt = 0;
    this._scrolledForKey = '';
    this._buildDom();
    this._bindBlocking();
  }

  _buildDom() {
    const root = document.createElement('div');
    root.id = 'tutorial-spotlight';
    root.className = 'tutorial-spotlight';
    root.style.display = 'none';
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML = `
      <svg class="tut-spotlight-svg" preserveAspectRatio="none"><path fill-rule="evenodd"></path></svg>
      <div class="tut-spotlight-rings"></div>
      <div class="tut-spotlight-hand">${HAND_SVG}</div>`;
    (this.tutorial.tutorialOverlay || document.body).appendChild(root);
    this.root = root;
    this.pathEl = root.querySelector('path');
    this.ringsEl = root.querySelector('.tut-spotlight-rings');
    this.handEl = root.querySelector('.tut-spotlight-hand');
  }

  _bindBlocking() {
    window.addEventListener('pointerdown', (e) => {
      if (!this.spec) return;
      if (this._isAllowed(e)) {
        this._allowedPointers.add(e.pointerId);
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      this._feedback();
    }, { capture: true, passive: false });

    const release = (e) => {
      if (this._allowedPointers.delete(e.pointerId)) {
        this._lastAllowedUp = { x: e.clientX, y: e.clientY, at: performance.now() };
      }
    };
    window.addEventListener('pointerup', release, { capture: true });
    window.addEventListener('pointercancel', release, { capture: true });

    // O clique sintético depois de um toque bloqueado também não passa;
    // o clique de um toque permitido (arrastar e soltar) passa.
    window.addEventListener('click', (e) => {
      if (!this.spec || this._isAllowed(e)) return;
      const up = this._lastAllowedUp;
      if (up && performance.now() - up.at < 700 &&
          Math.hypot(e.clientX - up.x, e.clientY - up.y) < 90) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    }, { capture: true });

    window.addEventListener('contextmenu', (e) => {
      if (this.spec) e.preventDefault();
    }, { capture: true });

    // PC: atalhos que desviam do tutorial (Esc, B fora de hora, F...) não
    // passam; WASD/setas só nos passos de deslocamento e a tecla do momento
    // (E para falar, B para a mochila) só quando ela é o alvo.
    window.addEventListener('keydown', (e) => {
      const spec = this.spec;
      if (!spec || spec.inputMode !== 'pc') return;
      if (this.game?.mode === 'edit' && this.game?.isAdminUser?.()) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^F\d+$/.test(e.key)) return;
      const tag = e.target?.tagName;
      if ((tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) && e.key !== 'Escape') return;
      const key = e.key.toLowerCase();
      const movement = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];
      if (spec.allowMovement && movement.includes(key)) return;
      if ((spec.keys || []).includes(key)) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      this._feedback();
    }, { capture: true });
  }

  _isAllowed(e) {
    if (e.target?.closest?.('#tutorial-card')) return true;
    // Conta admin nunca fica presa no tutorial: o seletor Jogar/Editor
    // sempre responde e, dentro do editor, nada do tutorial trava.
    if (this.game?.isAdminUser?.()) {
      if (this.game.mode === 'edit') return true;
      if (e.target?.closest?.('#mode-toggle')) return true;
    }
    const spec = this.spec;
    if (!spec) return true;
    if ((spec.allowEls || []).some(el => el && (el === e.target || el.contains(e.target)))) return true;
    if (pointInRects(e.clientX, e.clientY, spec.rects || [], 6)) return true;
    if (spec.allowCanvas && e.target === this.game?.canvas) return true;
    // Ponto dentro da área guiada não libera botão de HUD por cima dela
    if (e.target?.closest?.('button, a, input, select, textarea, [role="button"]')) return false;
    return pointInRects(e.clientX, e.clientY, spec.allowRects || [], 6);
  }

  hide() {
    this.spec = null;
    this._key = '';
    if (this.root) this.root.style.display = 'none';
    document.body.classList.remove('tut-spotlight-active');
  }

  _feedback() {
    const now = performance.now();
    if (now - this._lastFeedbackAt < 380) return;
    this._lastFeedbackAt = now;
    soundFX.playBlop?.(0.75);
    this.root.classList.remove('is-nudge');
    void this.root.offsetWidth;
    this.root.classList.add('is-nudge');
    this.handEl.classList.add('is-urgent');
    setTimeout(() => {
      this.root.classList.remove('is-nudge');
      this.handEl.classList.remove('is-urgent');
    }, 1600);
  }

  // Chamado a cada frame pelo TutorialManager.update()
  sync() {
    if (this.game?.mode === 'edit' && this.game?.isAdminUser?.()) {
      this.spec = null;
      this._key = '';
      if (this.root && this.root.style.display !== 'none') this.root.style.display = 'none';
      document.body.classList.remove('tut-spotlight-active');
      return;
    }
    const spec = resolveTutorialSpotlightSpec(this);
    this.spec = spec;
    if (!spec) {
      if (this.root.style.display !== 'none') this.root.style.display = 'none';
      document.body.classList.remove('tut-spotlight-active');
      this._key = '';
      return;
    }
    document.body.classList.add('tut-spotlight-active');
    this.root.style.display = 'block';
    const isCursor = spec.inputMode === 'pc';
    if (this._indicatorIsCursor !== isCursor) {
      this._indicatorIsCursor = isCursor;
      this.handEl.innerHTML = isCursor ? CURSOR_SVG : HAND_SVG;
      this.handEl.classList.toggle('is-cursor', isCursor);
    }
    this.root.classList.toggle('is-guide', spec.mode === 'guide');

    if (spec.key !== this._key) {
      this._key = spec.key;
      if (spec.text) {
        const text = document.getElementById('tutorial-text');
        if (text) text.innerText = spec.text;
      }
      if (spec.counter) {
        const counter = document.getElementById('tutorial-step-counter');
        if (counter) counter.innerText = spec.counter;
      }
      this.game?.syncToastPosition?.();
    }
    this._render(spec);
  }

  _render(spec) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (spec.mode === 'lock') {
      this.pathEl.setAttribute('d', spotlightPath(w, h, spec.rects));
    }
    // Anéis pulsantes ao redor de cada alvo
    const rects = spec.rects || [];
    while (this.ringsEl.children.length < rects.length) {
      const ring = document.createElement('div');
      ring.className = 'tut-spotlight-ring';
      this.ringsEl.appendChild(ring);
    }
    [...this.ringsEl.children].forEach((ring, i) => {
      const r = rects[i];
      ring.style.display = r ? 'block' : 'none';
      if (!r) return;
      ring.style.left = `${r.x}px`;
      ring.style.top = `${r.y}px`;
      ring.style.width = `${r.w}px`;
      ring.style.height = `${r.h}px`;
      ring.style.borderRadius = `${r.r ?? 20}px`;
    });
    this._renderHand(spec);
  }

  _renderHand(spec) {
    const hand = spec.hand;
    if (!hand) {
      this.handEl.style.display = 'none';
      return;
    }
    this.handEl.style.display = 'block';
    const now = performance.now();
    const urgent = this.handEl.classList.contains('is-urgent');
    let x;
    let y;
    let scale = 1;
    let opacity = 1;
    if (hand.from && hand.to) {
      // Arrastar: mãozinha faz o trajeto origem -> destino e repete
      const cycle = urgent ? 1100 : 1700;
      const t = (now % cycle) / cycle;
      const move = Math.min(1, Math.max(0, (t - 0.12) / 0.62));
      const eased = move < 0.5 ? 2 * move * move : 1 - Math.pow(-2 * move + 2, 2) / 2;
      x = hand.from.x + (hand.to.x - hand.from.x) * eased;
      y = hand.from.y + (hand.to.y - hand.from.y) * eased;
      scale = t < 0.12 ? 1 - t : 0.88;
      opacity = t > 0.88 ? Math.max(0, 1 - (t - 0.88) / 0.12) : 1;
    } else if (hand.at) {
      const cycle = urgent ? 520 : 950;
      const t = (now % cycle) / cycle;
      x = hand.at.x;
      y = hand.at.y + Math.sin(t * Math.PI * 2) * 4;
      scale = 1 - Math.sin(t * Math.PI) * 0.16;
    } else {
      this.handEl.style.display = 'none';
      return;
    }
    this.handEl.style.opacity = String(opacity);
    const anchor = this._indicatorIsCursor ? 'translate(-12%, -6%)' : 'translate(-32%, -18%)';
    this.handEl.style.transform =
      `translate(${Math.round(x)}px, ${Math.round(y)}px) ${anchor} scale(${scale.toFixed(3)})`;
  }

  _ensureVisible(el, key) {
    if (!el || this._scrolledForKey === key) return;
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) {
      this._scrolledForKey = key;
      el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    }
  }

  _lockSpec(key, els, text, counter = null, opts = {}) {
    const rects = els.map(el => elRect(el)).filter(Boolean);
    return this._lockRectSpec(key, rects, text, counter, opts);
  }

  _lockRectSpec(key, rects, text, counter = null, opts = {}) {
    if (!rects.length) return null; // alvo sumiu: nunca prender a criança
    const hand = opts.hand || (rects.length > 1
      ? { from: centerOf(rects[0]), to: centerOf(rects[1]) }
      : { at: centerOf(rects[0]) });
    return {
      mode: 'lock', key, rects, hand, text, counter,
      keys: opts.keys || [], allowMovement: Boolean(opts.allowMovement),
      allowEls: (opts.allowEls || []).filter(Boolean)
    };
  }

  _guideSpec(key, allowEls, ringEl, handAt, text = null, opts = {}) {
    const els = (allowEls || []).filter(Boolean);
    const allowRects = els.map(el => elRect(el, 0)).filter(Boolean);
    if (!allowRects.length) return null;
    const ring = ringEl ? elRect(ringEl, 6) : null;
    return {
      mode: 'guide', key, allowRects, allowEls: els,
      allowCanvas: Boolean(opts.allowCanvas),
      counter: opts.counter || null,
      keys: opts.keys || [],
      allowMovement: Boolean(opts.allowMovement),
      rects: ring ? [ring] : [],
      hand: handAt ? { at: handAt } : null,
      text
    };
  }

}
