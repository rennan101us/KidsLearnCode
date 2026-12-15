import {
  MASTER_NPC_CONFIGS,
  NPC_ASSET_SLUGS,
  applyNpcAppearanceOverrides,
  resetNpcAppearance,
  resetAllNpcAppearances,
  loadAdminNpcDrafts,
  saveAdminNpcDrafts,
  clearAdminNpcDrafts,
  buildNpcAppearancesExportPayload,
  loadBundledNpcAppearances
} from '../engine/animation/NPCAppearanceGenerator.js';
import { arcosHeadPortrait, playerLook } from '../engine/animation/ArcosPlayer.js';
import { soundFX } from '../engine/SoundFX.js';

export class AdminNpcEditorModal {
  constructor(game) {
    this.game = game;
    this.overlay = null;
  }

  open() {
    if (!this.game?.isAdminUser?.()) {
      this.game?.showToast?.('Acesso restrito ao Administrador.', 3000);
      return;
    }
    this.close();
    this.render();
  }

  close() {
    if (this.overlay) {
      this.overlay.remove();
      this.overlay = null;
    }
  }

  editCharacter(npcId, reopenPickerAfter = true) {
    if (!this.game?.isAdminUser?.()) return;
    const profile = MASTER_NPC_CONFIGS[npcId];
    if (!profile || !this.game.characterCreator) return;

    this.close();
    const initialConfig = {
      ...profile,
      name: profile.name,
      arcos: playerLook(profile.arcos)
    };

    this.game.characterCreator.open(initialConfig, {
      npcEditMode: { id: npcId, name: profile.name },
      onSave: (savedConfig) => {
        const cleanArcos = playerLook(savedConfig.arcos);
        const drafts = loadAdminNpcDrafts();
        drafts[npcId] = cleanArcos;
        saveAdminNpcDrafts(drafts);
        applyNpcAppearanceOverrides({ [npcId]: cleanArcos });
        this.game.npcManager?.refreshAppearancesFromRegistry?.();
        soundFX.playSuccess?.();
        this.game.showToast?.(`Rascunho de ${profile.name} salvo localmente! Use "Baixar npcAppearances.json" ao finalizar.`, 4200);
      },
      onClose: () => {
        if (reopenPickerAfter) {
          this.open();
        }
      }
    });
  }

  exportJsonFile() {
    const payload = buildNpcAppearancesExportPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2) + '\n'], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'npcAppearances.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    soundFX.playSuccess?.();
    this.game?.showToast?.('npcAppearances.json baixado! Substitua em src/data/npcAppearances.json e rode npm run export:npcs.', 5500);
  }

  render() {
    const drafts = loadAdminNpcDrafts();
    const entries = Object.entries(MASTER_NPC_CONFIGS);
    const masters = entries.filter(([id]) => id.startsWith('npc_'));
    const heroes = entries.filter(([id]) => id.startsWith('char_'));
    const draftCount = Object.keys(drafts).length;

    const renderGroup = (title, list) => `
      <div style="margin-bottom:16px;">
        <div style="font-size:13px;font-weight:900;text-transform:uppercase;letter-spacing:0.05em;color:#8a7b66;margin-bottom:10px;">${title}</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(178px,1fr));gap:12px;">
          ${list.map(([id, profile]) => {
            const isDraft = Object.hasOwn(drafts, id);
            const portrait = profile.arcos ? arcosHeadPortrait(profile.arcos) : '';
            const slug = NPC_ASSET_SLUGS[id] || id;
            return `
              <div data-npc-card="${id}" style="position:relative;background:${isDraft ? '#fffbeb' : '#f7f3df'};border:2.5px solid ${isDraft ? '#f59e0b' : '#c4b89e'};border-radius:18px;padding:12px 10px;display:flex;flex-direction:column;align-items:center;gap:6px;">
                ${isDraft ? '<span style="position:absolute;top:8px;right:8px;background:#f59e0b;color:#fdfbf7;border-radius:50px;padding:2px 8px;font-size:10px;font-weight:900;text-transform:uppercase;">Rascunho</span>' : ''}
                <div style="width:66px;height:66px;border-radius:50%;background:#fdfbf7;border:2.5px solid #7a583e;overflow:hidden;display:flex;align-items:center;justify-content:center;">
                  ${portrait ? `<img src="${portrait}" alt="${profile.name}" style="width:64px;height:64px;object-fit:contain;display:block;">` : ''}
                </div>
                <div style="font-weight:900;font-size:14.5px;color:#794f27;text-align:center;line-height:1.15;">${profile.name}</div>
                <code style="font-family:'JetBrains Mono',monospace;font-size:10.5px;color:#8a7b66;">${slug}.svg</code>
                <div style="display:flex;gap:6px;margin-top:4px;width:100%;">
                  <button type="button" data-edit-npc="${id}" style="flex:1;border:none;border-radius:50px;background:#19c8b9;color:#fdfbf7;padding:7px 10px;font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:12.5px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 3px 0 0 #0f8e83;">Editar</button>
                  ${isDraft ? `<button type="button" data-reset-npc="${id}" title="Restaurar padrão" style="border:none;border-radius:50px;background:#fdfbf7;color:#794f27;border:2px solid #c4b89e;padding:6px 9px;font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:11.5px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 2px 0 0 #c4b89e;">Reset</button>` : ''}
                </div>
              </div>`;
          }).join('')}
        </div>
      </div>`;

    const overlay = document.createElement('div');
    overlay.id = 'admin-npc-editor-modal';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:10080;background:rgba(30,20,12,0.52);display:flex;align-items:center;justify-content:center;padding:18px;';
    overlay.innerHTML = `
      <div style="width:min(96vw, 940px);max-height:90dvh;background:#fdfbf7;border:4px solid #7a583e;border-radius:24px;box-shadow:0 12px 0 0 rgba(92,60,38,0.36);font-family:Nunito,Outfit,sans-serif;color:#794f27;display:flex;flex-direction:column;overflow:hidden;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 22px;border-bottom:2px solid #e7dfc8;background:#f8f8f0;">
          <div style="display:flex;align-items:center;gap:10px;">
            <div style="width:38px;height:38px;border-radius:50%;background:#e6f9f6;border:2.5px solid #19c8b9;color:#0f8e83;display:flex;align-items:center;justify-content:center;">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            </div>
            <div>
              <h2 style="margin:0;font-size:20px;font-weight:900;color:#794f27;">Editor de NPCs e Mestres (Admin)</h2>
              <div style="font-size:12.5px;font-weight:700;color:#725d42;">Personalize os 17 personagens em rascunho local e exporte <code>src/data/npcAppearances.json</code> para gerar os 34 SVGs finais com <code>npm run export:npcs</code>.</div>
            </div>
          </div>
          <button type="button" id="admin-npc-close-btn" aria-label="Fechar" style="width:38px;height:38px;border-radius:50px;border:none;background:#ea580c;color:#fdfbf7;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 3px 0 0 #9a3412;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        <div style="padding:18px 22px;overflow-y:auto;flex:1;">
          ${renderGroup('9 Mestres das Ilhas', masters)}
          ${renderGroup('8 Heróis do Arquipélago', heroes)}
        </div>

        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:14px 22px;border-top:2px solid #e7dfc8;background:#f8f8f0;">
          <div style="font-size:12.5px;font-weight:800;color:#725d42;">
            ${draftCount > 0 ? `${draftCount} personagem(ns) com rascunho local ativo.` : 'Nenhum rascunho pendente — exibindo visuais atuais do repositório.'}
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            ${draftCount > 0 ? `<button type="button" id="admin-npc-clear-all" style="border:none;border-radius:50px;background:#f7f3df;color:#794f27;border:2px solid #c4b89e;padding:9px 16px;font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:13px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 3px 0 0 #c4b89e;">Limpar rascunhos</button>` : ''}
            <button type="button" id="admin-npc-export-json" style="display:inline-flex;align-items:center;gap:7px;border:none;border-radius:50px;background:#19c8b9;color:#fdfbf7;padding:10px 20px;font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:14px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 4px 0 0 #0f8e83;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              Baixar npcAppearances.json
            </button>
          </div>
        </div>
      </div>`;

    overlay.querySelector('#admin-npc-close-btn')?.addEventListener('click', () => {
      soundFX.playPop?.(0.95);
      this.close();
    });
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) this.close();
    });
    overlay.querySelector('#admin-npc-export-json')?.addEventListener('click', () => this.exportJsonFile());
    overlay.querySelector('#admin-npc-clear-all')?.addEventListener('click', async () => {
      clearAdminNpcDrafts();
      resetAllNpcAppearances();
      await loadBundledNpcAppearances();
      this.game.npcManager?.refreshAppearancesFromRegistry?.();
      soundFX.playPop?.(1.0);
      this.game.showToast?.('Todos os rascunhos locais foram limpos!', 3200);
      this.open();
    });

    overlay.querySelectorAll('[data-edit-npc]').forEach(btn => {
      btn.addEventListener('click', () => {
        soundFX.playPop?.(1.1);
        this.editCharacter(btn.dataset.editNpc, true);
      });
    });

    overlay.querySelectorAll('[data-reset-npc]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.resetNpc;
        const currentDrafts = loadAdminNpcDrafts();
        delete currentDrafts[id];
        saveAdminNpcDrafts(currentDrafts);
        resetNpcAppearance(id);
        await loadBundledNpcAppearances();
        applyNpcAppearanceOverrides(currentDrafts);
        this.game.npcManager?.refreshAppearancesFromRegistry?.();
        soundFX.playPop?.(0.95);
        this.open();
      });
    });

    document.body.appendChild(overlay);
    this.overlay = overlay;
  }
}

export default AdminNpcEditorModal;
