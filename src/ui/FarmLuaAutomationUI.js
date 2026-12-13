/**
 * FarmLuaAutomationUI.js - Takuna (Ilha Lua)
 * Brinquedo programável em Lua (prazer autotélico):
 * Permite programar seu dragão com blocos de Lua real (`for`, `if`, `plantar_canteiro`,
 * `regar_canteiro`, `colher_canteiro`) para cuidar automaticamente dos 18 canteiros da Horta da Flora!
 * 100% Animal Island UI, SVGs inline (zero emojis), Nunito/Outfit + JetBrains Mono.
 */

import { DEFAULT_ILHA_LUA_FARM_PLOTS } from '../engine/FarmingSystem.js';
import { soundFX } from '../engine/SoundFX.js';

export class FarmLuaAutomationUI {
  constructor(game) {
    this.game = game;
    this.isOpen = false;
    this.isRunning = false;
    this.blocks = [];
    this.selectedContainerId = null;
    this._idSeq = 1;
    this._runToken = 0;
    this.overlay = null;
  }

  _nextId() {
    return `farm_blk_${this._idSeq++}`;
  }

  open() {
    if (this.isOpen) return;
    this.isOpen = true;
    this.isRunning = false;

    // Pré-carrega um exemplo divertido de loop `for` se estiver vazio
    if (this.blocks.length === 0) {
      const loopId = this._nextId();
      this.blocks = [
        {
          id: loopId,
          type: 'for_loop',
          count: 6,
          children: [
            { id: this._nextId(), type: 'action', action: 'plantar_canteiro' },
            { id: this._nextId(), type: 'action', action: 'regar_canteiro' }
          ]
        }
      ];
      this.selectedContainerId = loopId;
    }

    this._renderModal();
  }

  close() {
    this._runToken++;
    this.isRunning = false;
    this.isOpen = false;
    if (this.overlay) {
      this.overlay.remove();
      this.overlay = null;
    }
  }

  _addBlock(tpl) {
    if (this.isRunning) return;
    const blk = { id: this._nextId(), ...tpl };
    if (blk.type === 'for_loop' || blk.type === 'if_mature') {
      blk.children = [];
      this.blocks.push(blk);
      this.selectedContainerId = blk.id;
    } else if (this.selectedContainerId) {
      const parent = this._findBlockById(this.blocks, this.selectedContainerId);
      if (parent && (parent.type === 'for_loop' || parent.type === 'if_mature')) {
        parent.children.push(blk);
      } else {
        this.selectedContainerId = null;
        this.blocks.push(blk);
      }
    } else {
      this.blocks.push(blk);
    }
    soundFX?.playPop?.(1.1);
    this._refreshContent();
  }

  _findBlockById(list, id) {
    for (const b of list) {
      if (b.id === id) return b;
      if (Array.isArray(b.children)) {
        const found = this._findBlockById(b.children, id);
        if (found) return found;
      }
    }
    return null;
  }

  _removeBlock(list, id) {
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].id === id) {
        list.splice(i, 1);
        if (this.selectedContainerId === id) this.selectedContainerId = null;
        return true;
      }
      if (Array.isArray(list[i].children) && this._removeBlock(list[i].children, id)) {
        return true;
      }
    }
    return false;
  }

  generateLuaCode(blocks = this.blocks, indent = '') {
    const lines = [];
    for (const b of blocks) {
      if (b.type === 'for_loop') {
        lines.push(`${indent}for i = 1, ${b.count || 6} do`);
        if (b.children?.length) {
          lines.push(this.generateLuaCode(b.children, indent + '  '));
        } else {
          lines.push(`${indent}  -- encaixe ações da horta`);
        }
        lines.push(`${indent}end`);
      } else if (b.type === 'if_mature') {
        lines.push(`${indent}if canteiro_maduro(i) then`);
        if (b.children?.length) {
          lines.push(this.generateLuaCode(b.children, indent + '  '));
        } else {
          lines.push(`${indent}  colher_canteiro(i)`);
        }
        lines.push(`${indent}end`);
      } else if (b.type === 'action') {
        lines.push(`${indent}${b.action}(i)`);
      }
    }
    return lines.join('\n');
  }

  /**
   * Executa um script da horta de forma determinística (usável tanto no jogo quanto em testes unitários!).
   */
  async executeBlocks(blocks = this.blocks, { instant = false } = {}) {
    const game = this.game;
    const farming = game?.farmingSystem;
    const inventory = game?.inventorySystem;
    if (!farming) return { planted: 0, watered: 0, harvested: 0 };

    this._runToken++;
    const myToken = this._runToken;
    this.isRunning = true;
    const stats = { planted: 0, watered: 0, harvested: 0 };

    const totalPlots = DEFAULT_ILHA_LUA_FARM_PLOTS.length;
    const ts = game?.tileMap?.tileSize || 64;
    const dm = game?.dragonManager;

    const runList = async (list, currentPlotIndex) => {
      for (const b of list) {
        if (this._runToken !== myToken) return;

        if (b.type === 'for_loop') {
          const maxI = Math.max(1, Math.min(totalPlots, parseInt(b.count, 10) || 1));
          for (let i = 1; i <= maxI; i++) {
            await runList(b.children || [], i);
            if (this._runToken !== myToken) return;
          }
        } else if (b.type === 'if_mature') {
          const coord = DEFAULT_ILHA_LUA_FARM_PLOTS[Math.max(0, Math.min(totalPlots - 1, currentPlotIndex - 1))];
          const plot = coord ? farming.getPlotAtTile(coord.tx, coord.ty) : null;
          if (plot && plot.seedId && plot.stage >= 3) {
            await runList(b.children || [], currentPlotIndex);
          }
        } else if (b.type === 'action') {
          const coord = DEFAULT_ILHA_LUA_FARM_PLOTS[Math.max(0, Math.min(totalPlots - 1, currentPlotIndex - 1))];
          if (!coord) continue;
          const plot = farming.getPlotAtTile(coord.tx, coord.ty);
          const wx = coord.tx * ts + ts * 0.5;
          const wy = coord.ty * ts + ts * 0.5;

          if (!instant && dm && dm.getActiveDragon?.()) {
            dm.mode = 'follow';
            dm.x = coord.tx * ts;
            dm.y = coord.ty * ts;
            await new Promise(r => setTimeout(r, 140));
            if (this._runToken !== myToken) return;
          }

          if (b.action === 'plantar_canteiro' && plot && !plot.seedId && inventory) {
            const owned = farming.getOwnedSeeds(inventory);
            if (owned.length > 0) {
              const res = farming.plantSeedAt(coord.tx, coord.ty, owned[0].id, inventory);
              if (res?.success) stats.planted++;
            }
          } else if (b.action === 'regar_canteiro' && plot) {
            const res = farming.waterArea(wx, wy, 40, ts);
            if (res?.wateredCount > 0) stats.watered += res.wateredCount;
          } else if (b.action === 'colher_canteiro' && plot && plot.seedId && plot.stage >= 3 && inventory) {
            const res = farming.harvestAt(coord.tx, coord.ty, inventory);
            if (res?.success) {
              stats.harvested++;
              game?.grantReward?.({
                xp: res.xp || 20,
                gold: 0,
                alreadyAddedItems: res.inventoryResult ? [res.inventoryResult] : []
              });
            }
          }
        }
      }
    };

    await runList(blocks, 1);

    if (this._runToken !== myToken) return stats;
    this.isRunning = false;
    game?.triggerAutoSave?.();

    if (!instant) {
      soundFX?.playSuccess?.();
      this._refreshContent(
        `Concluído! Plantados: ${stats.planted} | Regados: ${stats.watered} | Colhidos: ${stats.harvested}`
      );
      game?.showToast?.(
        `Automação da Horta concluída! Plantados: ${stats.planted}, Regados: ${stats.watered}, Colhidos: ${stats.harvested}.`,
        4200
      );
    }

    return stats;
  }

  _renderModal() {
    if (typeof document === 'undefined') return;
    if (this.overlay) this.overlay.remove();

    const el = document.createElement('aside');
    el.id = 'farm-lua-automation-panel';
    el.style.cssText = 'position:fixed;top:76px;right:18px;width:min(390px,92vw);max-height:calc(100vh - 104px);overflow-y:auto;z-index:9850;background:#fdfbf7;border:4px solid #7a583e;border-radius:24px;box-shadow:0 10px 0 rgba(92,60,38,0.32);padding:16px 18px;font-family:Nunito,Outfit,sans-serif;color:#794f27;box-sizing:border-box;';

    el.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;">
        <div>
          <span style="display:inline-block;padding:2px 10px;border-radius:50px;background:#e6f9f6;color:#0f8e83;border:1.5px solid #3dd4c6;font-size:0.72rem;font-weight:900;text-transform:uppercase;">Horta Programável Lua</span>
          <h3 style="margin:4px 0 0;font-size:1.1rem;font-weight:900;color:#794f27;">Automatizar Canteiros</h3>
        </div>
        <button id="farm-lua-close" type="button" aria-label="Fechar" style="width:34px;height:34px;border-radius:50px;border:none;background:#ea580c;color:#fdfbf7;cursor:pointer;box-shadow:0 3px 0 #9a3412;display:flex;align-items:center;justify-content:center;">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <div id="farm-lua-status" style="padding:8px 12px;border-radius:14px;background:#f7f3df;border:1.5px solid #d8ccb6;font-size:0.8rem;font-weight:700;margin-bottom:10px;">
        Programe seu dragão para cuidar dos 18 canteiros da Horta da Flora!
      </div>
      <div id="farm-lua-palette" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;"></div>
      <div id="farm-lua-blocks" style="display:flex;flex-direction:column;gap:6px;padding:10px;border-radius:16px;background:#f8f5ec;border:2px dashed #c4b89e;margin-bottom:10px;"></div>
      <pre id="farm-lua-preview" style="margin:0 0 12px;padding:10px 12px;border-radius:14px;background:#1e293b;color:#e2e8f0;font-family:'JetBrains Mono',monospace;font-size:0.76rem;line-height:1.5;overflow-x:auto;"></pre>
      <div style="display:flex;gap:8px;">
        <button id="farm-lua-run" type="button" style="flex:1;padding:11px 16px;border-radius:50px;border:none;background:#19c8b9;color:#fdfbf7;font-family:Nunito,sans-serif;font-weight:900;font-size:0.92rem;cursor:pointer;box-shadow:0 4px 0 #0f8e83;">Executar na Horta</button>
        <button id="farm-lua-clear" type="button" style="padding:11px 14px;border-radius:50px;border:2px solid #c4b89e;background:#f7f3df;color:#794f27;font-family:Nunito,sans-serif;font-weight:800;font-size:0.84rem;cursor:pointer;">Limpar</button>
      </div>
    `;

    el.addEventListener('mousedown', e => e.stopPropagation());
    el.querySelector('#farm-lua-close').addEventListener('click', () => {
      soundFX?.playPop?.(0.9);
      this.close();
    });
    el.querySelector('#farm-lua-run').addEventListener('click', () => {
      if (this.isRunning) return;
      this.executeBlocks(this.blocks);
    });
    el.querySelector('#farm-lua-clear').addEventListener('click', () => {
      if (this.isRunning) return;
      this.blocks = [];
      this.selectedContainerId = null;
      soundFX?.playPop?.(0.8);
      this._refreshContent();
    });

    document.body.appendChild(el);
    this.overlay = el;
    this._renderPalette();
    this._refreshContent();
  }

  _renderPalette() {
    const pal = this.overlay?.querySelector('#farm-lua-palette');
    if (!pal) return;
    const items = [
      { label: 'for i = 1, 6 do', bg: '#7c3aed', tpl: { type: 'for_loop', count: 6 } },
      { label: 'if canteiro_maduro(i)', bg: '#059669', tpl: { type: 'if_mature' } },
      { label: 'plantar_canteiro(i)', bg: '#0284c7', tpl: { type: 'action', action: 'plantar_canteiro' } },
      { label: 'regar_canteiro(i)', bg: '#0284c7', tpl: { type: 'action', action: 'regar_canteiro' } },
      { label: 'colher_canteiro(i)', bg: '#d97706', tpl: { type: 'action', action: 'colher_canteiro' } }
    ];
    pal.innerHTML = '';
    for (const item of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = item.label;
      btn.style.cssText = `padding:6px 10px;border-radius:50px;border:none;background:${item.bg};color:#ffffff;font-family:'JetBrains Mono',monospace;font-size:0.72rem;font-weight:700;cursor:pointer;`;
      btn.addEventListener('click', () => this._addBlock(item.tpl));
      pal.appendChild(btn);
    }
  }

  _refreshContent(statusMsg = null) {
    if (!this.overlay) return;
    const statusEl = this.overlay.querySelector('#farm-lua-status');
    const blocksEl = this.overlay.querySelector('#farm-lua-blocks');
    const previewEl = this.overlay.querySelector('#farm-lua-preview');

    if (statusEl && statusMsg) statusEl.textContent = statusMsg;
    if (previewEl) {
      previewEl.textContent = this.blocks.length > 0
        ? this.generateLuaCode(this.blocks)
        : '-- Clique nos blocos acima para montar seu script da Horta!';
    }

    if (!blocksEl) return;
    blocksEl.innerHTML = '';
    if (this.blocks.length === 0) {
      blocksEl.innerHTML = '<div style="font-size:0.78rem;color:#8a7b66;text-align:center;padding:8px;">Nenhum bloco adicionado.</div>';
      return;
    }

    const renderList = (list, container, depth = 0) => {
      for (const b of list) {
        const row = document.createElement('div');
        const isSelected = this.selectedContainerId === b.id;
        row.style.cssText = `margin-left:${depth * 14}px;padding:6px 10px;border-radius:12px;background:${isSelected ? '#e6f9f6' : '#ffffff'};border:2px solid ${isSelected ? '#19c8b9' : '#d8ccb6'};display:flex;align-items:center;justify-content:space-between;gap:8px;font-family:'JetBrains Mono',monospace;font-size:0.76rem;`;

        const label = b.type === 'for_loop'
          ? `for i = 1, ${b.count} do`
          : (b.type === 'if_mature' ? 'if canteiro_maduro(i) then' : `${b.action}(i)`);

        const left = document.createElement('span');
        left.textContent = label;
        left.style.cursor = (b.type === 'for_loop' || b.type === 'if_mature') ? 'pointer' : 'default';
        if (b.type === 'for_loop' || b.type === 'if_mature') {
          left.addEventListener('click', () => {
            this.selectedContainerId = isSelected ? null : b.id;
            this._refreshContent();
          });
        }

        const right = document.createElement('span');
        right.style.cssText = 'display:inline-flex;align-items:center;gap:4px;';
        if (b.type === 'for_loop') {
          const dec = document.createElement('button');
          dec.type = 'button';
          dec.textContent = '-';
          dec.style.cssText = 'width:22px;height:22px;border-radius:50px;border:1px solid #c4b89e;background:#f7f3df;cursor:pointer;font-weight:900;';
          dec.addEventListener('click', () => {
            b.count = Math.max(1, (b.count || 6) - 1);
            this._refreshContent();
          });
          const inc = document.createElement('button');
          inc.type = 'button';
          inc.textContent = '+';
          inc.style.cssText = 'width:22px;height:22px;border-radius:50px;border:1px solid #c4b89e;background:#f7f3df;cursor:pointer;font-weight:900;';
          inc.addEventListener('click', () => {
            b.count = Math.min(DEFAULT_ILHA_LUA_FARM_PLOTS.length, (b.count || 6) + 1);
            this._refreshContent();
          });
          right.appendChild(dec);
          right.appendChild(inc);
        }

        const del = document.createElement('button');
        del.type = 'button';
        del.textContent = 'x';
        del.style.cssText = 'width:22px;height:22px;border-radius:50px;border:none;background:#fee2e2;color:#b91c1c;cursor:pointer;font-weight:900;';
        del.addEventListener('click', () => {
          this._removeBlock(this.blocks, b.id);
          this._refreshContent();
        });
        right.appendChild(del);

        row.appendChild(left);
        row.appendChild(right);
        container.appendChild(row);

        if (Array.isArray(b.children) && b.children.length > 0) {
          renderList(b.children, container, depth + 1);
        }
      }
    };

    renderList(this.blocks, blocksEl, 0);
  }
}

export default FarmLuaAutomationUI;
