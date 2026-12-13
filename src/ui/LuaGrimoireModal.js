/**
 * LuaGrimoireModal.js - Takuna (Ilha Lua)
 * Grimório Lua de Maestria (Animal Island UI, 100% SVGs inline, zero emojis).
 * Exibe os 6 pilares oficiais de programação Lua dominados pela criança,
 * além do progresso nos Puzzles de Dragão e Estrelas de Eficiência.
 */

import { soundFX } from '../engine/SoundFX.js';

export class LuaGrimoireModal {
  constructor(game) {
    this.game = game;
    this.isOpen = false;
    this.overlay = null;
  }

  open() {
    if (this.isOpen) return;
    if (typeof document === 'undefined') return;
    this.isOpen = true;
    soundFX?.playPop?.(1.12);
    this._render();
  }

  close() {
    this.isOpen = false;
    if (this.overlay) {
      this.overlay.remove();
      this.overlay = null;
    }
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }

  _render() {
    if (this.overlay) this.overlay.remove();

    const report = this.game?.blocklySystem?.getLuaMasteryReport?.(this.game?.luaPuzzleManager) || {
      totalLessons: 42,
      completedLessons: 0,
      overallPercent: 0,
      rank: 'Aprendiz das Estrelas',
      pillars: [],
      puzzles: { solvedCount: 0, efficiencyStarsCount: 0 }
    };

    const overlay = document.createElement('div');
    overlay.id = 'lua-grimoire-modal';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:9940;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(42,30,18,0.62);font-family:Nunito,Outfit,sans-serif;box-sizing:border-box;';

    const pillarsHtml = report.pillars.map(p => {
      const isMaster = p.percent >= 100;
      const badgeBg = isMaster ? '#e6f9f6' : '#f7f3df';
      const badgeColor = isMaster ? '#0f8e83' : '#8a7b66';
      const borderColor = isMaster ? '#19c8b9' : '#d8ccb6';
      return `
        <div style="background:#fdfbf7;border:2.5px solid ${borderColor};border-radius:18px;padding:12px 14px;display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span style="font-weight:900;font-size:0.9rem;color:#794f27;">${p.name}</span>
            <span style="padding:2px 9px;border-radius:50px;background:${badgeBg};color:${badgeColor};font-size:0.72rem;font-weight:900;">${p.status}</span>
          </div>
          <code style="display:block;padding:4px 8px;border-radius:10px;background:#f7f3df;color:#5c3c26;font-family:'JetBrains Mono',monospace;font-size:0.72rem;">${p.syntaxExample}</code>
          <div style="display:flex;align-items:center;gap:8px;margin-top:2px;">
            <div style="flex:1;height:10px;border-radius:50px;background:#ebe3d3;overflow:hidden;">
              <div style="width:${p.percent}%;height:100%;border-radius:50px;background:linear-gradient(90deg,#19c8b9,#3dd4c6);transition:width 0.3s ease;"></div>
            </div>
            <span style="font-size:0.76rem;font-weight:900;color:#725d42;min-width:44px;text-align:right;">${p.completed}/${p.total}</span>
          </div>
        </div>
      `;
    }).join('');

    overlay.innerHTML = `
      <div style="width:min(760px,96vw);max-height:90vh;overflow-y:auto;background:#fdfbf7;border:4px solid #7a583e;border-radius:24px;box-shadow:0 12px 0 rgba(92,60,38,0.34);padding:20px 24px;color:#794f27;box-sizing:border-box;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <div style="width:42px;height:42px;border-radius:50px;background:#e6f9f6;border:2px solid #3dd4c6;display:flex;align-items:center;justify-content:center;color:#0f8e83;">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
            </div>
            <div>
              <h2 style="margin:0;font-size:1.3rem;font-weight:900;color:#794f27;">Grimório Lua de Maestria</h2>
              <div style="font-size:0.82rem;font-weight:800;color:#0f8e83;">Título Atual: ${report.rank}</div>
            </div>
          </div>
          <button id="btn-close-lua-grimoire" type="button" aria-label="Fechar" style="width:36px;height:36px;border-radius:50px;border:none;background:#ea580c;color:#fdfbf7;cursor:pointer;box-shadow:0 3px 0 #9a3412;display:flex;align-items:center;justify-content:center;">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:16px;">
          <div style="background:#f7f3df;border:2px solid #d8ccb6;border-radius:16px;padding:10px 12px;text-align:center;">
            <div style="font-size:0.74rem;font-weight:800;color:#8a7b66;text-transform:uppercase;">Lições Lua</div>
            <div style="font-size:1.25rem;font-weight:900;color:#794f27;">${report.completedLessons} / ${report.totalLessons}</div>
          </div>
          <div style="background:#f7f3df;border:2px solid #d8ccb6;border-radius:16px;padding:10px 12px;text-align:center;">
            <div style="font-size:0.74rem;font-weight:800;color:#8a7b66;text-transform:uppercase;">Puzzles de Dragão</div>
            <div style="font-size:1.25rem;font-weight:900;color:#0f8e83;">${report.puzzles.solvedCount}</div>
          </div>
          <div style="background:#fef3c7;border:2px solid #f59e0b;border-radius:16px;padding:10px 12px;text-align:center;">
            <div style="font-size:0.74rem;font-weight:800;color:#92400e;text-transform:uppercase;">Estrelas de Eficiência</div>
            <div style="font-size:1.25rem;font-weight:900;color:#b45309;">${report.puzzles.efficiencyStarsCount}</div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:10px;">
          ${pillarsHtml}
        </div>

        <div style="margin-top:14px;text-align:center;font-size:0.78rem;font-weight:700;color:#8a7b66;">
          Dica: Pressione [G] a qualquer momento no mapa para abrir ou fechar seu Grimório Lua.
        </div>
      </div>
    `;

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        soundFX?.playPop?.(0.9);
        this.close();
      }
    });
    overlay.querySelector('#btn-close-lua-grimoire')?.addEventListener('click', () => {
      soundFX?.playPop?.(0.9);
      this.close();
    });

    document.body.appendChild(overlay);
    this.overlay = overlay;
  }
}

export default LuaGrimoireModal;
