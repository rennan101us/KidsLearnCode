/**
 * FeatureUnlockManager.js - Takuna (Ilha Lua)
 * Controla o desbloqueio progressivo das funcionalidades e elementos da HUD durante o Ato 1:
 * Novo jogador começa apenas com movimento (WASD) e interação (E), destravando gradualmente
 * Mochila, Impressora 3D/Moedas, Loja do Cromos, Formação de Dragões e Convidar Amigos.
 */

export const FEATURE_MILESTONES = [
  {
    id: 'backpack',
    name: 'Mochila da Ilha',
    lessonId: 'bambu_01_chair',
    toast: 'Nova Funcionalidade: Mochila desbloqueada! Pressione [B] ou [I] para decorar a ilha.'
  },
  {
    id: 'crafting',
    name: 'Impressora 3D & Moedas',
    lessonId: 'bambu_02_table',
    toast: 'Nova Funcionalidade: Impressora 3D e Moedas da Ilha desbloqueadas! Insira a impressora fora da moradia e interaja com ela para criar.'
  },
  {
    id: 'shop',
    name: 'Empório & Ateliê do Cromos',
    lessonId: 'cromos_01_dirt_track',
    toast: 'Nova Funcionalidade: Loja do Cromos inaugurada! Troque moedas por roupas e materiais.'
  },
  {
    id: 'dragons',
    name: 'Companheiros Dragões',
    lessonId: 'casco_01_incubator',
    toast: 'Nova Funcionalidade: Formação de Dragões e Ninho Incubador desbloqueados!'
  },
  {
    id: 'multiplayer',
    name: 'Convidar Amigos (Co-op)',
    lessonId: 'act1_complete',
    toast: 'Nova Funcionalidade: Balsa para a Ilha Glacial e Jogar com Amigos (Co-op) desbloqueados!'
  }
];

export class FeatureUnlockManager {
  constructor(options = {}) {
    this.unlocked = new Set();
    this.onUnlock = options.onUnlock || null;
  }

  isUnlocked(featureId) {
    return this.unlocked.has(featureId);
  }

  unlock(featureId, silent = false) {
    if (!featureId || this.unlocked.has(featureId)) return false;
    this.unlocked.add(featureId);
    if (!silent && typeof this.onUnlock === 'function') {
      const meta = FEATURE_MILESTONES.find(m => m.id === featureId);
      this.onUnlock(featureId, meta || { id: featureId, name: featureId });
    }
    return true;
  }

  unlockAll(silent = true) {
    for (const m of FEATURE_MILESTONES) {
      this.unlock(m.id, silent);
    }
  }

  /**
   * Sincroniza desbloqueios com o progresso real das lições concluídas e do inventário/dragões.
   */
  syncFromProgress(blocklySystem = null, inventorySystem = null, dragonManager = null, silent = true, storyManager = null) {
    const completed = blocklySystem?.completedLessons || new Set();
    for (const milestone of FEATURE_MILESTONES) {
      if (completed.has(milestone.lessonId)) {
        this.unlock(milestone.id, silent);
      }
    }

    // Multiplayer libera ao concluir os marcos do Ato 1 (ou em saves antigos que já tenham barnabe_03_bridge_h / cristais)
    const act1Ready = storyManager?.isAct1Ready?.(blocklySystem, dragonManager)?.ready;
    if (act1Ready || completed.has('barnabe_03_bridge_h')) {
      this.unlock('multiplayer', silent);
    }

    // Se o jogador já possui itens, moedas ou dragões (save antigo), garante que as HUDs correspondentes apareçam
    if (inventorySystem && (inventorySystem.getItems().length > 0 || inventorySystem.getEggs().length > 0)) {
      this.unlock('backpack', silent);
    }
    if (blocklySystem && (blocklySystem.playerGold || 0) > 0) {
      this.unlock('crafting', silent);
    }
    if (dragonManager && dragonManager.getParty().length > 0) {
      this.unlock('dragons', silent);
    }
  }

  /**
   * Chamado logo após concluir uma lição Lua para celebrar desbloqueios em tempo real.
   */
  onLessonCompleted(lessonId, ctx = {}) {
    const newlyUnlocked = [];
    for (const milestone of FEATURE_MILESTONES) {
      if (milestone.lessonId === lessonId && this.unlock(milestone.id, false)) {
        newlyUnlocked.push(milestone);
      }
    }
    const act1Ready = ctx?.storyManager?.isAct1Ready?.(ctx.blocklySystem, ctx.dragonManager)?.ready;
    if ((act1Ready || lessonId === 'barnabe_03_bridge_h') && this.unlock('multiplayer', false)) {
      const mpMeta = FEATURE_MILESTONES.find(m => m.id === 'multiplayer');
      if (mpMeta) newlyUnlocked.push(mpMeta);
    }
    return newlyUnlocked;
  }

  /**
   * Aplica visibilidade progressiva na HUD em Play Mode (nunca interfere no Editor Mode).
   */
  applyToHUD(mode = 'play') {
    if (typeof document === 'undefined') return;
    const isPlay = mode === 'play';

    const backpackDock = document.getElementById('backpack-modal');
    if (backpackDock) {
      if (isPlay && !this.isUnlocked('backpack')) {
        backpackDock.style.display = 'none';
      } else if (isPlay && !backpackDock.classList.contains('hidden-while-mounted')) {
        backpackDock.style.display = '';
      }
    }

    const friendsBtn = document.getElementById('btn-p2p-friends');
    if (friendsBtn) {
      friendsBtn.style.display = (isPlay && !this.isUnlocked('multiplayer')) ? 'none' : '';
    }

    const mountBtn = document.getElementById('btn-quick-mount');
    if (mountBtn && isPlay && !this.isUnlocked('dragons')) {
      mountBtn.style.display = 'none';
    }

    const dragonQuickHud = document.getElementById('dragon-quick-hud');
    if (dragonQuickHud && isPlay && !this.isUnlocked('dragons')) {
      dragonQuickHud.style.display = 'none';
    }
  }

  exportState() {
    return Array.from(this.unlocked);
  }

  importState(list) {
    this.unlocked.clear();
    if (Array.isArray(list)) {
      for (const id of list) this.unlocked.add(id);
    }
  }
}

export default FeatureUnlockManager;
