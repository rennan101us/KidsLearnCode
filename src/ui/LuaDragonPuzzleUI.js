/**
 * LuaDragonPuzzleUI - KidsLearnCode
 * Painel lateral direito no padrão Animal Island UI para montar a função Lua
 * `comandar_dragao()` com blocos visuais encaixáveis e prévia de código Lua ao vivo (somente leitura).
 * 100% SVGs inline (zero emojis), tipografia Nunito/Outfit + JetBrains Mono.
 */

import { soundFX } from '../engine/SoundFX.js';

const ICONS = {
  up: `<svg class="ldp-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg>`,
  down: `<svg class="ldp-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M19 12l-7 7-7-7"/></svg>`,
  left: `<svg class="ldp-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>`,
  right: `<svg class="ldp-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5l7 7-7 7"/></svg>`,
  rotate: `<svg class="ldp-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>`,
  repeat: `<svg class="ldp-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`,
  play: `<svg class="ldp-svg" viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="6 4 20 12 6 20 6 4"/></svg>`,
  reset: `<svg class="ldp-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`,
  trash: `<svg class="ldp-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>`,
  close: `<svg class="ldp-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  code: `<svg class="ldp-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
  chevUp: `<svg class="ldp-svg-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>`,
  chevDown: `<svg class="ldp-svg-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`,
  minus: `<svg class="ldp-svg-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  plus: `<svg class="ldp-svg-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`
};

const DIR_LABELS = {
  up: { label: 'mover_cima', fn: 'mover_cima' },
  down: { label: 'mover_baixo', fn: 'mover_baixo' },
  left: { label: 'mover_esquerda', fn: 'mover_esquerda' },
  right: { label: 'mover_direita', fn: 'mover_direita' }
};

export class LuaDragonPuzzleUI {
  constructor() {
    this.manager = null;
    this.puzzle = null;
    this.blocks = [];
    this.selectedRepeatId = null; // Se selecionado, novos blocos entram dentro deste laço 'para'
    this.activeBlockId = null;
    this.isRunning = false;
    this.statusKind = 'info';
    this.statusMessage = '';
    this._idSeq = 1;

    this.rootEl = null;
    this._injectStyles();
    this._buildDOM();
  }

  getPanelWidth() {
    if (!this.rootEl || !this.rootEl.classList.contains('ldp-open')) return 0;
    return this.rootEl.getBoundingClientRect().width || 400;
  }

  open(puzzle, manager) {
    this.puzzle = puzzle;
    this.manager = manager;
    this.blocks = [];
    this.selectedRepeatId = null;
    this.activeBlockId = null;
    this.isRunning = false;
    this.statusKind = 'info';
    this.statusMessage = puzzle.subtitle || 'Monte os blocos Lua para comandar o dragão.';

    this._renderAll();
    this.rootEl.classList.add('ldp-open');
  }

  close() {
    this.rootEl?.classList.remove('ldp-open');
    this.puzzle = null;
    this.isRunning = false;
    this.activeBlockId = null;
  }

  updateExecutionState({ isRunning, activeBlockId, statusKind, statusMessage }) {
    this.isRunning = Boolean(isRunning);
    this.activeBlockId = activeBlockId || null;
    if (statusKind) this.statusKind = statusKind;
    if (statusMessage !== undefined) this.statusMessage = statusMessage;
    this._renderWorkspace();
    this._renderLuaPreview();
    this._renderStatusAndFooter();
  }

  _nextId() {
    return `ldp_blk_${this._idSeq++}`;
  }

  _addBlock(template) {
    if (this.isRunning) return;
    const block = {
      id: this._nextId(),
      ...template
    };
    if (block.type === 'repeat' || block.type === 'if_sensor') {
      block.children = [];
      this.blocks.push(block);
      this.selectedRepeatId = block.id;
    } else if (this.selectedRepeatId) {
      const parent = this.blocks.find(b => b.id === this.selectedRepeatId && (b.type === 'repeat' || b.type === 'if_sensor'));
      if (parent) {
        parent.children.push(block);
      } else {
        this.selectedRepeatId = null;
        this.blocks.push(block);
      }
    } else {
      this.blocks.push(block);
    }

    soundFX?.playPop?.(1.1);
    this._renderWorkspace();
    this._renderLuaPreview();
  }

  _removeBlock(blockId, parentRepeatId = null) {
    if (this.isRunning) return;
    if (parentRepeatId) {
      const parent = this.blocks.find(b => b.id === parentRepeatId);
      if (parent && Array.isArray(parent.children)) {
        parent.children = parent.children.filter(c => c.id !== blockId);
      }
    } else {
      this.blocks = this.blocks.filter(b => b.id !== blockId);
      if (this.selectedRepeatId === blockId) this.selectedRepeatId = null;
    }
    soundFX?.playPop?.(0.82);
    this._renderWorkspace();
    this._renderLuaPreview();
  }

  _moveBlock(blockId, delta, parentRepeatId = null) {
    if (this.isRunning) return;
    const list = parentRepeatId
      ? (this.blocks.find(b => b.id === parentRepeatId)?.children || [])
      : this.blocks;
    const idx = list.findIndex(b => b.id === blockId);
    if (idx === -1) return;
    const target = idx + delta;
    if (target < 0 || target >= list.length) return;
    const [item] = list.splice(idx, 1);
    list.splice(target, 0, item);
    soundFX?.playPop?.(1.0);
    this._renderWorkspace();
    this._renderLuaPreview();
  }

  _adjustBlockValue(blockId, delta, parentRepeatId = null) {
    if (this.isRunning) return;
    const list = parentRepeatId
      ? (this.blocks.find(b => b.id === parentRepeatId)?.children || [])
      : this.blocks;
    const blk = list.find(b => b.id === blockId);
    if (!blk) return;

    if (blk.type === 'move') {
      blk.steps = Math.max(1, Math.min(20, (blk.steps || 1) + delta));
    } else if (blk.type === 'rotate') {
      blk.times = Math.max(1, Math.min(3, (blk.times || 1) + delta));
    } else if (blk.type === 'repeat') {
      blk.count = Math.max(2, Math.min(12, (blk.count || 2) + delta));
    }
    soundFX?.playPop?.(delta > 0 ? 1.15 : 0.92);
    this._renderWorkspace();
    this._renderLuaPreview();
  }

  _clearBlocks() {
    if (this.isRunning) return;
    this.blocks = [];
    this.selectedRepeatId = null;
    soundFX?.playPop?.(0.8);
    this._renderWorkspace();
    this._renderLuaPreview();
  }

  _buildDOM() {
    const existing = document.getElementById('lua-dragon-puzzle-panel');
    if (existing) existing.remove();

    const el = document.createElement('aside');
    el.id = 'lua-dragon-puzzle-panel';
    el.className = 'ldp-panel';
    el.innerHTML = `
      <div class="ldp-header">
        <div class="ldp-header-text">
          <span class="ldp-badge" id="ldp-badge">Desafio Lua</span>
          <h2 class="ldp-title" id="ldp-title">Comandar Dragão</h2>
        </div>
        <button type="button" class="ldp-exit-btn" id="ldp-exit-btn" title="Sair do Puzzle e voltar ao WASD">
          ${ICONS.close}
          <span>Sair</span>
        </button>
      </div>

      <div class="ldp-status ldp-status-info" id="ldp-status"></div>
      <div class="ldp-par-bar" id="ldp-par-bar" style="display:flex;align-items:center;justify-content:space-between;padding:6px 12px;margin:0 14px 8px;border-radius:50px;background:#fef3c7;border:1.5px solid #f59e0b;color:#92400e;font-size:0.76rem;font-weight:800;">
        <span style="display:inline-flex;align-items:center;gap:5px;">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="#f59e0b" stroke="#92400e" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
          <span id="ldp-par-label">Meta Ouro: até 5 blocos (+50% bônus)</span>
        </span>
        <span id="ldp-par-count">0 / 5</span>
      </div>

      <div class="ldp-section">
        <div class="ldp-section-label">Blocos de Comando</div>
        <div class="ldp-palette" id="ldp-palette"></div>
      </div>

      <div class="ldp-section ldp-workspace-section">
        <div class="ldp-workspace-head">
          <span class="ldp-section-label">Montagem da Função</span>
          <span class="ldp-target-hint" id="ldp-target-hint">Inserindo na função</span>
        </div>
        <div class="ldp-fn-box" id="ldp-fn-box">
          <div class="ldp-fn-cap ldp-fn-cap-top">function comandar_dragao()</div>
          <div class="ldp-block-list" id="ldp-block-list"></div>
          <div class="ldp-fn-cap ldp-fn-cap-bottom">end</div>
        </div>
      </div>

      <div class="ldp-section ldp-code-section">
        <div class="ldp-section-label ldp-code-label">
          ${ICONS.code}
          <span>Prévia Lua (ao vivo)</span>
        </div>
        <pre class="ldp-lua-preview" id="ldp-lua-preview"></pre>
      </div>

      <div class="ldp-footer">
        <button type="button" class="ldp-btn ldp-btn-run" id="ldp-run-btn">
          ${ICONS.play}
          <span>Executar</span>
        </button>
        <button type="button" class="ldp-btn ldp-btn-reset" id="ldp-reset-btn">
          ${ICONS.reset}
          <span>Reiniciar</span>
        </button>
        <button type="button" class="ldp-btn ldp-btn-clear" id="ldp-clear-btn" title="Limpar todos os blocos">
          ${ICONS.trash}
        </button>
      </div>
    `;

    document.body.appendChild(el);
    this.rootEl = el;

    // Impede que eventos de teclado/mouse no painel vazem para o canvas do jogo
    el.addEventListener('mousedown', e => e.stopPropagation());
    el.addEventListener('wheel', e => e.stopPropagation());

    el.querySelector('#ldp-exit-btn').addEventListener('click', () => {
      this.manager?.exitPuzzle({ solved: false });
    });
    el.querySelector('#ldp-run-btn').addEventListener('click', () => {
      if (this.isRunning) return;
      this.manager?.executeBlocks(this.blocks);
    });
    el.querySelector('#ldp-reset-btn').addEventListener('click', () => {
      this.manager?.resetCurrentPuzzle();
    });
    el.querySelector('#ldp-clear-btn').addEventListener('click', () => {
      this._clearBlocks();
    });
  }

  _renderAll() {
    if (!this.puzzle || !this.rootEl) return;

    const badgeMap = {
      ice: 'Ilha Glacial • Ice Sliding',
      volcano: 'Ilha Vulcânica • Move Boulders',
      storm: 'Ilha Tempestuosa • Connect Lightning'
    };
    this.rootEl.querySelector('#ldp-badge').textContent = badgeMap[this.puzzle.type] || 'Desafio Lua';
    this.rootEl.querySelector('#ldp-title').textContent = this.puzzle.title || 'Comandar Dragão';

    this._renderPalette();
    this._renderWorkspace();
    this._renderLuaPreview();
    this._renderStatusAndFooter();
  }

  _renderPalette() {
    const paletteEl = this.rootEl.querySelector('#ldp-palette');
    if (!paletteEl || !this.puzzle) return;

    const isIce = this.puzzle.type === 'ice';
    const isStorm = this.puzzle.type === 'storm';

    const arg = isIce ? '()' : '(1)';
    const items = [
      { key: 'up', label: `mover_cima${arg}`, icon: ICONS.up, cls: 'ldp-pal-move', tpl: { type: 'move', dir: 'up', steps: 1 } },
      { key: 'down', label: `mover_baixo${arg}`, icon: ICONS.down, cls: 'ldp-pal-move', tpl: { type: 'move', dir: 'down', steps: 1 } },
      { key: 'left', label: `mover_esquerda${arg}`, icon: ICONS.left, cls: 'ldp-pal-move', tpl: { type: 'move', dir: 'left', steps: 1 } },
      { key: 'right', label: `mover_direita${arg}`, icon: ICONS.right, cls: 'ldp-pal-move', tpl: { type: 'move', dir: 'right', steps: 1 } }
    ];

    if (isStorm) {
      items.push({
        key: 'rotate',
        label: 'girar_poste(1)',
        icon: ICONS.rotate,
        cls: 'ldp-pal-storm',
        tpl: { type: 'rotate', times: 1 }
      });
    }

    items.push({
      key: 'repeat',
      label: 'for i = 1, 2 do',
      icon: ICONS.repeat,
      cls: 'ldp-pal-loop',
      tpl: { type: 'repeat', count: 2 }
    });

    if (this.puzzle.type === 'volcano') {
      items.push({
        key: 'if_boulder',
        label: 'if rocha_a_frente() then',
        icon: ICONS.code,
        cls: 'ldp-pal-loop',
        tpl: { type: 'if_sensor', sensor: 'rocha_a_frente' }
      });
    } else if (isStorm) {
      items.push({
        key: 'if_pillar',
        label: 'if poste_desligado() then',
        icon: ICONS.code,
        cls: 'ldp-pal-loop',
        tpl: { type: 'if_sensor', sensor: 'poste_desligado' }
      });
    }

    paletteEl.innerHTML = '';
    for (const item of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ldp-pal-btn ${item.cls}`;
      btn.innerHTML = `<span style="font-family: 'JetBrains Mono', monospace; font-size: 0.76rem;">${item.label}</span>`;
      btn.title = isIce && item.tpl.type === 'move'
        ? `Adiciona ${DIR_LABELS[item.tpl.dir].fn}() (desliza até parar)`
        : `Adicionar bloco ${item.label}`;
      btn.addEventListener('click', () => this._addBlock(item.tpl));
      paletteEl.appendChild(btn);
    }
  }

  _renderWorkspace() {
    const listEl = this.rootEl.querySelector('#ldp-block-list');
    const hintEl = this.rootEl.querySelector('#ldp-target-hint');
    if (!listEl || !this.puzzle) return;

    if (this.selectedRepeatId) {
      hintEl.textContent = 'Inserindo dentro do laço (clique fora p/ sair)';
      hintEl.classList.add('ldp-target-loop');
      hintEl.onclick = () => {
        this.selectedRepeatId = null;
        this._renderWorkspace();
      };
    } else {
      hintEl.textContent = 'Clique nos blocos acima para encaixar';
      hintEl.classList.remove('ldp-target-loop');
      hintEl.onclick = null;
    }

    if (this.blocks.length === 0) {
      listEl.innerHTML = `<div class="ldp-empty">Encaixe blocos de movimento acima para construir sua função Lua!</div>`;
    } else {
      listEl.innerHTML = '';
      this.blocks.forEach((blk, idx) => {
        listEl.appendChild(this._createBlockElement(blk, idx, this.blocks.length, null));
      });
    }

    const parLimit = this.puzzle?.parBlocks || 5;
    const used = this.manager?.countBlocks ? this.manager.countBlocks(this.blocks) : this.blocks.length;
    const parLabel = this.rootEl.querySelector('#ldp-par-label');
    const parCount = this.rootEl.querySelector('#ldp-par-count');
    if (parLabel) parLabel.textContent = `Meta Ouro: até ${parLimit} blocos (+50% XP/Moedas)`;
    if (parCount) {
      parCount.textContent = `${used} / ${parLimit}`;
      parCount.style.color = used > parLimit ? '#b91c1c' : '#0f8e83';
    }
  }

  _createBlockElement(blk, idx, total, parentRepeatId) {
    const isIce = this.puzzle?.type === 'ice';

    if (blk.type === 'if_sensor') {
      const wrap = document.createElement('div');
      wrap.className = 'ldp-repeat-block' + (this.selectedRepeatId === blk.id ? ' ldp-repeat-selected' : '');

      const head = document.createElement('div');
      head.className = 'ldp-repeat-head';
      head.style.background = '#059669';
      head.innerHTML = `
        <div class="ldp-blk-main" style="font-family: 'JetBrains Mono', monospace;">
          <span class="ldp-blk-text">if ${blk.sensor}() then</span>
        </div>
        <div class="ldp-blk-actions">
          <button type="button" class="ldp-mini-btn" data-act="up" ${idx === 0 ? 'disabled' : ''}>${ICONS.chevUp}</button>
          <button type="button" class="ldp-mini-btn" data-act="down" ${idx === total - 1 ? 'disabled' : ''}>${ICONS.chevDown}</button>
          <button type="button" class="ldp-mini-btn ldp-mini-del" data-act="del">${ICONS.close}</button>
        </div>
      `;

      head.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        this.selectedRepeatId = (this.selectedRepeatId === blk.id) ? null : blk.id;
        this._renderWorkspace();
      });
      head.querySelector('[data-act="up"]').addEventListener('click', () => this._moveBlock(blk.id, -1, null));
      head.querySelector('[data-act="down"]').addEventListener('click', () => this._moveBlock(blk.id, 1, null));
      head.querySelector('[data-act="del"]').addEventListener('click', () => this._removeBlock(blk.id, null));

      const body = document.createElement('div');
      body.className = 'ldp-repeat-body';
      body.addEventListener('click', (e) => {
        if (e.target === body) {
          this.selectedRepeatId = blk.id;
          this._renderWorkspace();
        }
      });

      const children = Array.isArray(blk.children) ? blk.children : [];
      if (children.length === 0) {
        body.innerHTML = `<div class="ldp-repeat-empty">Clique aqui e adicione comandos para quando for verdadeiro</div>`;
      } else {
        children.forEach((child, cIdx) => {
          body.appendChild(this._createBlockElement(child, cIdx, children.length, blk.id));
        });
      }

      const foot = document.createElement('div');
      foot.className = 'ldp-repeat-foot';
      foot.style.fontFamily = "'JetBrains Mono', monospace";
      foot.textContent = 'end';

      wrap.appendChild(head);
      wrap.appendChild(body);
      wrap.appendChild(foot);
      return wrap;
    }

    if (blk.type === 'repeat') {
      const wrap = document.createElement('div');
      wrap.className = 'ldp-repeat-block' + (this.selectedRepeatId === blk.id ? ' ldp-repeat-selected' : '');

      const head = document.createElement('div');
      head.className = 'ldp-repeat-head';
      head.innerHTML = `
        <div class="ldp-blk-main" style="font-family: 'JetBrains Mono', monospace;">
          <span class="ldp-blk-text">for i = 1,</span>
          <div class="ldp-stepper">
            <button type="button" class="ldp-step-btn" data-act="dec">${ICONS.minus}</button>
            <span class="ldp-step-val">${blk.count || 2}</span>
            <button type="button" class="ldp-step-btn" data-act="inc">${ICONS.plus}</button>
          </div>
          <span class="ldp-blk-text">do</span>
        </div>
        <div class="ldp-blk-actions">
          <button type="button" class="ldp-mini-btn" data-act="up" ${idx === 0 ? 'disabled' : ''}>${ICONS.chevUp}</button>
          <button type="button" class="ldp-mini-btn" data-act="down" ${idx === total - 1 ? 'disabled' : ''}>${ICONS.chevDown}</button>
          <button type="button" class="ldp-mini-btn ldp-mini-del" data-act="del">${ICONS.close}</button>
        </div>
      `;

      head.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        this.selectedRepeatId = (this.selectedRepeatId === blk.id) ? null : blk.id;
        this._renderWorkspace();
      });
      head.querySelector('[data-act="dec"]').addEventListener('click', () => this._adjustBlockValue(blk.id, -1, null));
      head.querySelector('[data-act="inc"]').addEventListener('click', () => this._adjustBlockValue(blk.id, 1, null));
      head.querySelector('[data-act="up"]').addEventListener('click', () => this._moveBlock(blk.id, -1, null));
      head.querySelector('[data-act="down"]').addEventListener('click', () => this._moveBlock(blk.id, 1, null));
      head.querySelector('[data-act="del"]').addEventListener('click', () => this._removeBlock(blk.id, null));

      const body = document.createElement('div');
      body.className = 'ldp-repeat-body';
      body.addEventListener('click', (e) => {
        if (e.target === body) {
          this.selectedRepeatId = blk.id;
          this._renderWorkspace();
        }
      });

      const children = Array.isArray(blk.children) ? blk.children : [];
      if (children.length === 0) {
        body.innerHTML = `<div class="ldp-repeat-empty">Clique aqui e adicione comandos para repetir</div>`;
      } else {
        children.forEach((child, cIdx) => {
          body.appendChild(this._createBlockElement(child, cIdx, children.length, blk.id));
        });
      }

      const foot = document.createElement('div');
      foot.className = 'ldp-repeat-foot';
      foot.style.fontFamily = "'JetBrains Mono', monospace";
      foot.textContent = 'end';

      wrap.appendChild(head);
      wrap.appendChild(body);
      wrap.appendChild(foot);
      return wrap;
    }

    // Bloco simples (move ou rotate)
    const row = document.createElement('div');
    const isMove = blk.type === 'move';
    const isActive = this.activeBlockId === blk.id;
    row.className = `ldp-block ${isMove ? 'ldp-blk-move' : 'ldp-blk-storm'}${isActive ? ' ldp-blk-active' : ''}`;

    const fnName = isMove ? (DIR_LABELS[blk.dir]?.fn || 'mover') : 'girar_poste';
    const showStepper = (isMove && !isIce) || !isMove;
    const valText = isMove ? `${blk.steps || 1}` : `${blk.times || 1}`;

    row.innerHTML = `
      <div class="ldp-blk-main" style="font-family: 'JetBrains Mono', monospace;">
        <span class="ldp-blk-text">${fnName}${showStepper ? '(' : '()'}</span>
        ${showStepper ? `
          <div class="ldp-stepper">
            <button type="button" class="ldp-step-btn" data-act="dec">${ICONS.minus}</button>
            <span class="ldp-step-val">${valText}</span>
            <button type="button" class="ldp-step-btn" data-act="inc">${ICONS.plus}</button>
          </div>
          <span class="ldp-blk-text">)</span>
        ` : ''}
      </div>
      <div class="ldp-blk-actions">
        <button type="button" class="ldp-mini-btn" data-act="up" ${idx === 0 ? 'disabled' : ''}>${ICONS.chevUp}</button>
        <button type="button" class="ldp-mini-btn" data-act="down" ${idx === total - 1 ? 'disabled' : ''}>${ICONS.chevDown}</button>
        <button type="button" class="ldp-mini-btn ldp-mini-del" data-act="del">${ICONS.close}</button>
      </div>
    `;

    if (showStepper) {
      row.querySelector('[data-act="dec"]').addEventListener('click', () => this._adjustBlockValue(blk.id, -1, parentRepeatId));
      row.querySelector('[data-act="inc"]').addEventListener('click', () => this._adjustBlockValue(blk.id, 1, parentRepeatId));
    }
    row.querySelector('[data-act="up"]').addEventListener('click', () => this._moveBlock(blk.id, -1, parentRepeatId));
    row.querySelector('[data-act="down"]').addEventListener('click', () => this._moveBlock(blk.id, 1, parentRepeatId));
    row.querySelector('[data-act="del"]').addEventListener('click', () => this._removeBlock(blk.id, parentRepeatId));

    return row;
  }

  _renderLuaPreview() {
    const pre = this.rootEl.querySelector('#ldp-lua-preview');
    if (!pre || !this.puzzle) return;

    const isIce = this.puzzle.type === 'ice';
    const lines = [];
    lines.push({ html: `<span class="lua-kw">function</span> <span class="lua-fn">comandar_dragao</span>()`, active: false });

    const emitBlocks = (list, indent) => {
      for (const blk of list) {
        const active = this.activeBlockId === blk.id;
        if (blk.type === 'if_sensor') {
          lines.push({
            html: `${indent}<span class="lua-kw">if</span> <span class="lua-fn">${blk.sensor}</span>() <span class="lua-kw">then</span>`,
            active
          });
          if (Array.isArray(blk.children) && blk.children.length > 0) {
            emitBlocks(blk.children, indent + '  ');
          } else {
            lines.push({ html: `${indent}  <span class="lua-cmt">-- adicione comandos</span>`, active: false });
          }
          lines.push({ html: `${indent}<span class="lua-kw">end</span>`, active: false });
        } else if (blk.type === 'repeat') {
          lines.push({
            html: `${indent}<span class="lua-kw">for</span> i = <span class="lua-num">1</span>, <span class="lua-num">${blk.count || 2}</span> <span class="lua-kw">do</span>`,
            active: false
          });
          if (Array.isArray(blk.children) && blk.children.length > 0) {
            emitBlocks(blk.children, indent + '  ');
          } else {
            lines.push({ html: `${indent}  <span class="lua-cmt">-- adicione comandos</span>`, active: false });
          }
          lines.push({ html: `${indent}<span class="lua-kw">end</span>`, active: false });
        } else if (blk.type === 'move') {
          const fn = DIR_LABELS[blk.dir]?.fn || 'mover_direita';
          const arg = isIce ? '' : `<span class="lua-num">${blk.steps || 1}</span>`;
          lines.push({
            html: `${indent}<span class="lua-call">${fn}</span>(${arg})`,
            active
          });
        } else if (blk.type === 'rotate') {
          const times = blk.times || 1;
          const arg = times > 1 ? `<span class="lua-num">${times}</span>` : '';
          lines.push({
            html: `${indent}<span class="lua-call-storm">girar_raio</span>(${arg})`,
            active
          });
        }
      }
    };

    if (this.blocks.length === 0) {
      lines.push({ html: `  <span class="lua-cmt">-- encaixe os blocos acima</span>`, active: false });
    } else {
      emitBlocks(this.blocks, '  ');
    }

    lines.push({ html: `<span class="lua-kw">end</span>`, active: false });
    lines.push({ html: `<span class="lua-fn">comandar_dragao</span>()`, active: false });

    pre.innerHTML = lines.map(l => `<div class="ldp-lua-line${l.active ? ' ldp-lua-line-active' : ''}">${l.html}</div>`).join('');
  }

  _renderStatusAndFooter() {
    const statusEl = this.rootEl.querySelector('#ldp-status');
    const runBtn = this.rootEl.querySelector('#ldp-run-btn');
    const clearBtn = this.rootEl.querySelector('#ldp-clear-btn');

    if (statusEl) {
      statusEl.className = `ldp-status ldp-status-${this.statusKind || 'info'}`;
      statusEl.textContent = this.statusMessage || '';
    }
    if (runBtn) {
      runBtn.disabled = this.isRunning;
      runBtn.querySelector('span').textContent = this.isRunning ? 'Executando...' : 'Executar';
    }
    if (clearBtn) {
      clearBtn.disabled = this.isRunning;
    }
  }

  _injectStyles() {
    if (document.getElementById('lua-dragon-puzzle-styles')) return;
    const style = document.createElement('style');
    style.id = 'lua-dragon-puzzle-styles';
    style.textContent = `
      .ldp-panel {
        position: fixed;
        top: 14px;
        right: 14px;
        bottom: 14px;
        width: 396px;
        max-width: calc(100vw - 28px);
        z-index: 950;
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 16px;
        background: #fdfbf7;
        border: 3px solid #7a583e;
        border-radius: 22px;
        box-shadow: 0 12px 32px rgba(80, 55, 30, 0.25), 0 4px 0 0 #5c3c26;
        font-family: 'Nunito', 'Outfit', sans-serif;
        color: #794f27;
        transform: translateX(440px);
        opacity: 0;
        pointer-events: none;
        transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease;
        box-sizing: border-box;
      }
      .ldp-panel.ldp-open {
        transform: translateX(0);
        opacity: 1;
        pointer-events: auto;
      }
      .ldp-svg {
        width: 16px;
        height: 16px;
        flex-shrink: 0;
      }
      .ldp-svg-xs {
        width: 13px;
        height: 13px;
        flex-shrink: 0;
      }
      .ldp-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 10px;
        padding-bottom: 10px;
        border-bottom: 2px dashed #d8cdb8;
      }
      .ldp-header-text {
        display: flex;
        flex-direction: column;
        gap: 3px;
        min-width: 0;
      }
      .ldp-badge {
        display: inline-flex;
        align-self: flex-start;
        padding: 3px 10px;
        border-radius: 50px;
        background: #e6f9f6;
        border: 1.5px solid #3dd4c6;
        color: #0f8e83;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.02em;
      }
      .ldp-title {
        margin: 0;
        font-family: 'Nunito', 'Outfit', sans-serif;
        font-size: 18px;
        font-weight: 900;
        color: #794f27;
        line-height: 1.2;
      }
      .ldp-exit-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 7px 13px;
        border-radius: 50px;
        border: 2px solid #7a583e;
        background: #f7f3df;
        color: #794f27;
        font-family: 'Nunito', 'Outfit', sans-serif;
        font-size: 13px;
        font-weight: 800;
        cursor: var(--animal-cursor-pointer, pointer);
        box-shadow: 0 3px 0 0 #7a583e;
        transition: transform 0.1s ease, box-shadow 0.1s ease, background 0.15s ease;
        flex-shrink: 0;
      }
      .ldp-exit-btn:hover {
        background: #efe6cc;
      }
      .ldp-exit-btn:active {
        transform: translateY(2px);
        box-shadow: 0 1px 0 0 #7a583e;
      }
      .ldp-status {
        padding: 9px 13px;
        border-radius: 14px;
        font-size: 12.5px;
        font-weight: 700;
        line-height: 1.35;
        border: 2px solid #d8cdb8;
        background: #f7f3df;
        color: #725d42;
      }
      .ldp-status-running {
        background: #e6f9f6;
        border-color: #19c8b9;
        color: #0f8e83;
      }
      .ldp-status-success {
        background: #d1fae5;
        border-color: #10b981;
        color: #065f46;
      }
      .ldp-status-retry {
        background: #ffedd5;
        border-color: #ea580c;
        color: #9a3412;
      }
      .ldp-section {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .ldp-section-label {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: #8a7b66;
      }
      .ldp-palette {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 7px;
      }
      .ldp-pal-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 8px 10px;
        border-radius: 50px;
        border: 2px solid transparent;
        font-family: 'Nunito', 'Outfit', sans-serif;
        font-size: 13px;
        font-weight: 800;
        color: #ffffff;
        cursor: var(--animal-cursor-pointer, pointer);
        transition: transform 0.1s ease, box-shadow 0.1s ease, filter 0.15s ease;
      }
      .ldp-pal-btn:hover {
        filter: brightness(1.06);
      }
      .ldp-pal-btn:active {
        transform: translateY(3px);
      }
      .ldp-pal-move {
        background: #19c8b9;
        border-color: #0f8e83;
        box-shadow: 0 4px 0 0 #0f8e83;
      }
      .ldp-pal-move:active {
        box-shadow: 0 1px 0 0 #0f8e83;
      }
      .ldp-pal-storm {
        background: #f59e0b;
        border-color: #b45309;
        box-shadow: 0 4px 0 0 #b45309;
      }
      .ldp-pal-storm:active {
        box-shadow: 0 1px 0 0 #b45309;
      }
      .ldp-pal-loop {
        background: #7c3aed;
        border-color: #5b21b6;
        box-shadow: 0 4px 0 0 #5b21b6;
      }
      .ldp-pal-loop:active {
        box-shadow: 0 1px 0 0 #5b21b6;
      }
      .ldp-workspace-section {
        flex: 1 1 auto;
        min-height: 140px;
        overflow: hidden;
      }
      .ldp-workspace-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .ldp-target-hint {
        font-size: 11px;
        font-weight: 700;
        color: #8a7b66;
      }
      .ldp-target-hint.ldp-target-loop {
        color: #6d28d9;
        background: #ede9fe;
        padding: 2px 8px;
        border-radius: 50px;
        cursor: var(--animal-cursor-pointer, pointer);
      }
      .ldp-fn-box {
        display: flex;
        flex-direction: column;
        flex: 1 1 auto;
        min-height: 0;
        background: #f7f3df;
        border: 2px solid #c4b89e;
        border-radius: 16px;
        overflow: hidden;
      }
      .ldp-fn-cap {
        padding: 6px 12px;
        background: #7a583e;
        color: #fdfbf7;
        font-family: 'JetBrains Mono', monospace;
        font-size: 12px;
        font-weight: 700;
      }
      .ldp-fn-cap-bottom {
        background: #8d6a4e;
      }
      .ldp-block-list {
        flex: 1 1 auto;
        overflow-y: auto;
        padding: 8px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .ldp-empty {
        padding: 18px 12px;
        text-align: center;
        font-size: 12.5px;
        font-weight: 700;
        color: #8a7b66;
        border: 2px dashed #c4b89e;
        border-radius: 12px;
        background: #fdfbf7;
      }
      .ldp-block {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        padding: 7px 10px;
        border-radius: 50px;
        color: #ffffff;
        font-size: 12.5px;
        font-weight: 800;
        transition: transform 0.12s ease, box-shadow 0.12s ease;
      }
      .ldp-blk-move {
        background: #0284c7;
        border: 2px solid #0369a1;
        box-shadow: 0 3px 0 0 #0369a1;
      }
      .ldp-blk-storm {
        background: #d97706;
        border: 2px solid #b45309;
        box-shadow: 0 3px 0 0 #b45309;
      }
      .ldp-blk-active {
        transform: scale(1.02);
        box-shadow: 0 0 0 3px #fde047, 0 3px 0 0 #7a583e !important;
      }
      .ldp-blk-main {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }
      .ldp-blk-text {
        white-space: nowrap;
      }
      .ldp-stepper {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        background: rgba(255, 255, 255, 0.22);
        border-radius: 50px;
        padding: 2px 4px;
      }
      .ldp-step-btn {
        width: 20px;
        height: 20px;
        border-radius: 50%;
        border: none;
        background: rgba(255, 255, 255, 0.9);
        color: #794f27;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: var(--animal-cursor-pointer, pointer);
        padding: 0;
      }
      .ldp-step-val {
        min-width: 20px;
        text-align: center;
        font-family: 'JetBrains Mono', monospace;
        font-size: 12px;
        font-weight: 800;
        color: #ffffff;
      }
      .ldp-blk-actions {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        flex-shrink: 0;
      }
      .ldp-mini-btn {
        width: 22px;
        height: 22px;
        border-radius: 50%;
        border: none;
        background: rgba(255, 255, 255, 0.24);
        color: #ffffff;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: var(--animal-cursor-pointer, pointer);
        padding: 0;
      }
      .ldp-mini-btn:disabled {
        opacity: 0.35;
        cursor: default;
      }
      .ldp-mini-del:hover {
        background: #ef4444;
      }
      .ldp-repeat-block {
        border: 2px solid #6d28d9;
        border-radius: 16px;
        background: #ede9fe;
        overflow: hidden;
        box-shadow: 0 3px 0 0 #5b21b6;
      }
      .ldp-repeat-selected {
        box-shadow: 0 0 0 3px #f59e0b, 0 3px 0 0 #5b21b6;
      }
      .ldp-repeat-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        padding: 7px 10px;
        background: #7c3aed;
        color: #ffffff;
        font-size: 12.5px;
        font-weight: 800;
        cursor: var(--animal-cursor-pointer, pointer);
      }
      .ldp-repeat-body {
        padding: 7px 8px 7px 14px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-height: 36px;
      }
      .ldp-repeat-empty {
        font-size: 11.5px;
        font-weight: 700;
        color: #6d28d9;
        text-align: center;
        padding: 6px;
        border: 1.5px dashed #a78bfa;
        border-radius: 10px;
        background: rgba(255, 255, 255, 0.65);
      }
      .ldp-repeat-foot {
        padding: 3px 12px;
        background: #6d28d9;
        color: #ede9fe;
        font-family: 'JetBrains Mono', monospace;
        font-size: 11px;
        font-weight: 700;
      }
      .ldp-code-section {
        flex-shrink: 0;
      }
      .ldp-lua-preview {
        margin: 0;
        padding: 10px 12px;
        max-height: 122px;
        overflow-y: auto;
        border-radius: 14px;
        border: 2px solid #7a583e;
        background: #2b2118;
        color: #f8f3e6;
        font-family: 'JetBrains Mono', monospace;
        font-size: 11.5px;
        line-height: 1.48;
      }
      .ldp-lua-line {
        padding: 1px 4px;
        border-radius: 6px;
        white-space: pre;
      }
      .ldp-lua-line-active {
        background: rgba(25, 200, 185, 0.28);
        outline: 1px solid #3dd4c6;
      }
      .lua-kw { color: #f59e0b; font-weight: 700; }
      .lua-fn { color: #3dd4c6; font-weight: 700; }
      .lua-call { color: #7dd3fc; }
      .lua-call-storm { color: #fde047; }
      .lua-num { color: #fca5a5; }
      .lua-cmt { color: #a89878; font-style: italic; }
      .ldp-footer {
        display: flex;
        align-items: center;
        gap: 8px;
        padding-top: 4px;
      }
      .ldp-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 10px 14px;
        border-radius: 50px;
        font-family: 'Nunito', 'Outfit', sans-serif;
        font-size: 14px;
        font-weight: 900;
        cursor: var(--animal-cursor-pointer, pointer);
        transition: transform 0.1s ease, box-shadow 0.1s ease, filter 0.15s ease;
      }
      .ldp-btn:disabled {
        opacity: 0.55;
        cursor: default;
      }
      .ldp-btn-run {
        flex: 1.4;
        background: #19c8b9;
        color: #ffffff;
        border: 2px solid #0f8e83;
        box-shadow: 0 4px 0 0 #0f8e83;
      }
      .ldp-btn-run:not(:disabled):active {
        transform: translateY(3px);
        box-shadow: 0 1px 0 0 #0f8e83;
      }
      .ldp-btn-reset {
        flex: 1;
        background: #f59e0b;
        color: #ffffff;
        border: 2px solid #b45309;
        box-shadow: 0 4px 0 0 #b45309;
      }
      .ldp-btn-reset:not(:disabled):active {
        transform: translateY(3px);
        box-shadow: 0 1px 0 0 #b45309;
      }
      .ldp-btn-clear {
        width: 44px;
        height: 44px;
        padding: 0;
        background: #f7f3df;
        color: #794f27;
        border: 2px solid #7a583e;
        box-shadow: 0 4px 0 0 #7a583e;
        flex-shrink: 0;
      }
      .ldp-btn-clear:not(:disabled):active {
        transform: translateY(3px);
        box-shadow: 0 1px 0 0 #7a583e;
      }
    `;
    document.head.appendChild(style);
  }
}
