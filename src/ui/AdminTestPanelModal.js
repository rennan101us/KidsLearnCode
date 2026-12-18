import { GLACIAL_WELL, buildFixedStructure } from '../engine/FixedWorldStructures.js';
import { buildLuaPier } from '../engine/WhaleDock.js';
import { CODE_CRYSTALS } from '../engine/StoryProgressionManager.js';
import { DRAGON_CATALOG } from '../engine/DragonManager.js';
import { LUA_LESSONS } from '../engine/BlocklyLuaSystem.js';
import { soundFX } from '../engine/SoundFX.js';
import { getCoinIconHtml } from './CoinIcon.js';
import {
  firestoreDb,
  doc,
  setDoc,
  updateDoc,
  serverTimestamp
} from '../config/firebase.js';

const CHAPTER_PRESETS = [
  {
    id: 'ch0_fresh',
    label: 'Capítulo 0 — Save Novo (Início na Ilha Lua)',
    desc: 'Zera cristais, aulas-chave, Astra, Kreka e bússola. Ideal para testar a jornada desde o começo.'
  },
  {
    id: 'ch1_act1_done',
    label: 'Capítulo 1 — Ato 1 Concluído (Ilha Glacial liberada)',
    desc: 'Conclui Bambu 1–2, Mestre Casco (Sylva), Flora 1, Cromos 1, constrói o cais com Barnabé, entrega a Bússola do Barnabé e libera a Ilha Glacial.'
  },
  {
    id: 'ch2_glacial_done',
    label: 'Capítulo 2 — Ato 2 Concluído (Cristal de Gelo + Ilha Vulcânica)',
    desc: 'Inclui Ato 1 + aulas do Pingo + Cristal de Gelo (Glacius) e libera a Ilha Vulcânica.'
  },
  {
    id: 'ch3_volcanic_done',
    label: 'Capítulo 3 — Ato 3 Concluído (Cristal de Magma + Ilha Tempestuosa)',
    desc: 'Inclui Atos 1–2 + Brutus e Dr. Arquimedes + Cristal de Magma (Ignis) e libera a Ilha Tempestuosa.'
  },
  {
    id: 'ch4_storm_done',
    label: 'Capítulo 4 — Ato 4 Concluído (Cristal do Trovão + Terran despertado)',
    desc: 'Inclui Atos 1–3 + Kai + Cristal do Trovão (Volt). Terran pronto na Ilha Lua.'
  },
  {
    id: 'ch5_ready_altar',
    label: 'Capítulo 5 — 4 Cristais Coletados (Pronto para encaixar no Altar)',
    desc: 'Conclui Terran (Cristal da Harmonia). Todos os 4 Cristais prontos para encaixar no Altar da Lua.'
  },
  {
    id: 'ch6_ready_astra',
    label: 'Capítulo 6 — 4 Cristais Encaixados (Pronto para despertar Astra)',
    desc: 'Todos os 4 Cristais já encaixados no Altar da Lua, pronto para executar o Script Mestre.'
  },
  {
    id: 'ch7_ready_kreka',
    label: 'Capítulo 7 — Astra Despertado (Pronto para Batalha Final do Kreka)',
    desc: 'Astra despertado e na equipe! Voe ao norte da Ilha Lua até os 8 pilares para enfrentar Kreka.'
  },
  {
    id: 'ch8_postgame',
    label: 'Capítulo 8 — Pós-Jogo Completo (Kreka Derrotado)',
    desc: 'Campanha concluída, Kreka derrotado (revanche liberada), Luna já reconheceu a bússola.'
  }
];

const QUICK_RESOURCES = [
  { id: 'wood_log', count: 10, name: 'Tora de Madeira', category: 'nature', iconKey: 'wood', desc: 'Madeira de teste (Admin QA).' },
  { id: 'stone', count: 10, name: 'Pedra', category: 'nature', iconKey: 'stone', desc: 'Pedra de teste (Admin QA).' },
  { id: 'iron_ore', count: 10, name: 'Minério de Ferro', category: 'nature', iconKey: 'iron', desc: 'Minério de ferro de teste (Admin QA).' },
  { id: 'item_energy_berry', count: 5, name: 'Fruta Energética', category: 'nature', iconKey: 'berry', desc: 'Recupera energia dos dragões.' },
  { id: 'blue_pearl', count: 3, name: 'Pérola Azul', category: 'nature', iconKey: 'pearl', desc: 'Pérola rara do arquipélago.' },
  { id: 'celestial_essence', count: 3, name: 'Essência Celestial', category: 'nature', iconKey: 'crystal', desc: 'Essência lunar rara.' }
];

export class AdminTestPanelModal {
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

  getCurrentChapterIndex() {
    const sm = this.game.storyManager;
    if (!sm) return 0;
    if (sm.krekaDefeated) return 8;
    if (sm.astraAwakened) return 7;
    if (sm.canTriggerTakunaClimax?.()) return 6;
    if ((sm.collectedCrystals?.size || 0) >= 4) return 5;
    if (sm.hasCrystal?.('crystal_code_thunder')) return 4;
    if (sm.hasCrystal?.('crystal_code_magma')) return 3;
    if (sm.hasCrystal?.('crystal_code_ice')) return 2;
    if (sm.isAct1Ready?.(this.game.blocklySystem, this.game.dragonManager)?.ready) return 1;
    return 0;
  }

  applyChapterPreset(chapterId) {
    const idx = CHAPTER_PRESETS.findIndex(c => c.id === chapterId);
    if (idx < 0) return;

    const sm = this.game.storyManager;
    const bs = this.game.blocklySystem;
    const dm = this.game.dragonManager;
    const inv = this.game.inventorySystem;
    if (!sm) return;

    // 1. Limpa estado de campanha antes de reconstruir exatamente até o capítulo escolhido
    sm.collectedCrystals.clear();
    sm.insertedCrystals.clear();
    sm.seenStoryBeats.clear();
    sm.astraAwakened = false;
    sm.astraTrialPending = false;
    sm.astraAltarRemoved = false;
    sm.krekaDefeated = false;
    sm.takunaEclipseActive = false;
    sm.compassReceived = idx >= 1;
    sm.compassOwnerFound = idx >= 8;
    sm.lanternReceived = idx >= 4;
    sm.mapReceived = idx >= 1;

    const lessons = bs?.completedLessons;
    const addLessonsForNpc = (npcId, limit = Infinity) => {
      if (!lessons) return;
      const list = LUA_LESSONS.filter(l => l.npcId === npcId).slice(0, limit);
      for (const l of list) lessons.add(l.id);
    };

    if (idx === 0 && lessons) {
      lessons.clear();
    }

    if (idx >= 1) {
      sm.markStoryBeatSeen('prologue_eclipse');
      sm.markStoryBeatSeen('beat_sylva_awakened');
      sm.markStoryBeatSeen('beat_act1_ready');
      if (lessons) {
        ['bambu_01_chair', 'bambu_02_table', 'casco_01_incubator', 'flora_01_energy_berry', 'cromos_01_dirt_track', 'barnabe_01_fence', 'barnabe_02_gate', 'barnabe_03_bridge_h']
          .forEach(id => lessons.add(id));
      }
      buildLuaPier(this.game.tileMap, this.game.indoorSceneManager?.isIndoor ? this.game.indoorSceneManager.savedOverworldJSON : null);
      this.ensureDragonOwned('dragon_land_leaf');
    }
    if (idx >= 2) {
      addLessonsForNpc('npc_penguin_angler');
      buildFixedStructure(this.game.tileMap, GLACIAL_WELL, this.game.indoorSceneManager?.isIndoor ? this.game.indoorSceneManager.savedOverworldJSON : null);
      sm.grantCrystal('crystal_code_ice');
      sm.markStoryBeatSeen('beat_crystal_ice');
    }
    if (idx >= 3) {
      addLessonsForNpc('npc_bull_blacksmith');
      addLessonsForNpc('npc_owl_professor');
      sm.grantCrystal('crystal_code_magma');
      sm.markStoryBeatSeen('beat_crystal_magma');
    }
    if (idx >= 4) {
      addLessonsForNpc('npc_shark_surfer');
      sm.grantCrystal('crystal_code_thunder');
      sm.markStoryBeatSeen('beat_crystal_thunder');
    }
    if (idx >= 5) {
      sm.grantCrystal('crystal_code_harmony');
      sm.markStoryBeatSeen('beat_crystal_harmony');
    }
    if (idx >= 6) {
      for (const c of CODE_CRYSTALS) {
        sm.grantCrystal(c.id);
        sm.insertCrystal(c.id);
      }
    }
    if (idx >= 7) {
      sm.astraAwakened = true;
      sm.astraTrialPending = false;
      sm.astraAltarRemoved = true;
      sm.takunaEclipseActive = false;
      sm.markStoryBeatSeen('beat_takuna_climax');
      this.ensureDragonOwned('dragon_mythic_lua');
    }
    if (idx >= 8) {
      sm.krekaDefeated = true;
    }

    // Sincroniza desbloqueios de UI (mochila, loja, multiplayer) com as aulas concluídas
    if (this.game.featureUnlockManager) {
      if (idx === 0) {
        this.game.featureUnlockManager.unlocked?.clear?.();
      } else if (typeof this.game.featureUnlockManager.syncWithCompletedLessons === 'function') {
        this.game.featureUnlockManager.syncWithCompletedLessons(lessons || new Set());
      }
      this.game.featureUnlockManager.applyToDOM?.();
    }

    // Garante moedas mínimas para viagem de barco quando pulando para atos avançados
    if (idx >= 1 && inv && typeof this.game.getGold === 'function' && typeof this.game.setGold === 'function') {
      if (this.game.getGold() < 200) this.game.setGold(200);
    }

    // Sincroniza itens de cristal na mochila de missões
    if (inv) {
      for (const c of CODE_CRYSTALS) {
        const shouldHold = sm.hasCrystal(c.id) && !sm.hasInsertedCrystal(c.id);
        const currentQty = inv.getItemCount?.(c.id) || 0;
        if (shouldHold && currentQty === 0) {
          inv.addItem(c.id, 1, {
            name: c.name,
            category: 'quest',
            iconKey: 'crystal',
            desc: `Cristal de Código restaurado (${c.boss}).`
          });
        } else if (!shouldHold && currentQty > 0) {
          inv.removeItem?.(c.id, currentQty);
        }
      }
    }

    this.game.updateDragonQuickHUD?.();
    this.game.updateMinimapVisibility?.();
    this.game.refreshBackpackUI?.();
    this.game.triggerAutoSave?.();
    soundFX.playSuccess?.();
    this.game.showToast?.(`Estado alterado para: ${CHAPTER_PRESETS[idx].label} (salvo localmente).`, 4200);
    this.open();
  }

  ensureDragonOwned(speciesId) {
    const dm = this.game.dragonManager;
    if (!dm) return false;
    const party = dm.getParty?.() || [];
    const storage = dm.getStorage?.() || [];
    const already = [...party, ...storage].some(d => d && (d.id === speciesId || d.speciesId === speciesId));
    if (already) return true;
    if (typeof dm.adoptHatchedDragon === 'function') {
      dm.adoptHatchedDragon(speciesId);
      return true;
    }
    return false;
  }

  grantCrystal(crystalId, insertInAltar = false) {
    const sm = this.game.storyManager;
    const inv = this.game.inventorySystem;
    const meta = CODE_CRYSTALS.find(c => c.id === crystalId);
    if (!sm || !meta) return;
    sm.grantCrystal(crystalId);
    if (insertInAltar) {
      sm.insertCrystal(crystalId);
      const qty = inv?.getItemCount?.(crystalId) || 0;
      if (qty > 0) inv.removeItem?.(crystalId, qty);
    } else if (inv && (inv.getItemCount?.(crystalId) || 0) === 0) {
      inv.addItem(crystalId, 1, {
        name: meta.name,
        category: 'quest',
        iconKey: 'crystal',
        desc: `Cristal de Código (${meta.boss}).`
      });
    }
    this.game.refreshBackpackUI?.();
    this.game.triggerAutoSave?.();
    soundFX.playPop?.(1.3);
    this.game.showToast?.(`${meta.name} ${insertInAltar ? 'encaixado no Altar!' : 'adicionado à mochila!'}`, 2800);
    this.open();
  }

  grantDragonEgg(dragon) {
    const inv = this.game.inventorySystem;
    if (!inv || !dragon) return;
    if (dragon.id === 'dragon_mythic_lua') {
      this.grantDragonDirectly(dragon);
      return;
    }
    const egg = {
      id: `egg_${dragon.id}_${Date.now()}`,
      name: `Ovo de ${dragon.name}`,
      iconKey: inv.inferIconKey?.(`egg_${dragon.id}`) || 'egg_solar',
      speciesId: dragon.id,
      dragonLevel: 1,
      warmth: 0,
      maxWarmth: 100,
      desc: `Ovo de ${dragon.name} inserido pelo Painel de Testes (Admin).`
    };
    inv.eggs.push(egg);
    inv.notify?.();
    this.game.refreshBackpackUI?.();
    this.game.triggerAutoSave?.();
    soundFX.playPop?.(1.25);
    this.game.showToast?.(`Ovo de ${dragon.name} adicionado na aba Ovos!`, 2600);
  }

  grantDragonDirectly(dragon) {
    const dm = this.game.dragonManager;
    if (!dm || !dragon) return;
    const res = dm.adoptHatchedDragon?.(dragon.id);
    this.game.updateDragonQuickHUD?.();
    this.game.updateMinimapVisibility?.();
    this.game.refreshBackpackUI?.();
    this.game.triggerAutoSave?.();
    if (res?.success === false) {
      soundFX.playErrorBuzz?.();
      this.game.showToast?.(res.reason || 'Bolsa de Dragões cheia!', 3000);
    } else {
      soundFX.playSuccess?.();
      this.game.showToast?.(`${dragon.name} adicionado à sua equipe de dragões!`, 2600);
    }
  }

  grantResource(item) {
    const inv = this.game.inventorySystem;
    if (!inv) return;
    inv.addItem(item.id, item.count, {
      name: item.name,
      category: item.category,
      iconKey: item.iconKey,
      desc: item.desc
    });
    this.game.refreshBackpackUI?.();
    this.game.triggerAutoSave?.();
    soundFX.playPop?.(1.15);
    this.game.showToast?.(`+${item.count} ${item.name} adicionado à mochila!`, 2200);
  }

  addGold(amount = 500) {
    if (typeof this.game.getGold === 'function' && typeof this.game.setGold === 'function') {
      this.game.setGold(this.game.getGold() + amount);
    } else if (this.game.inventorySystem) {
      this.game.inventorySystem.gold = (this.game.inventorySystem.gold || 0) + amount;
      this.game.inventorySystem.notify?.();
    }
    this.game.refreshBackpackUI?.();
    this.game.triggerAutoSave?.();
    soundFX.playPop?.(1.3);
    this.game.showToast?.(`+${amount} Moedas adicionadas!`, 2200);
  }

  clearBackpack() {
    const inv = this.game.inventorySystem;
    if (!inv) return;
    if (Array.isArray(inv.slots)) inv.slots.fill(null);
    if (Array.isArray(inv.questItems)) inv.questItems.length = 0;
    if (Array.isArray(inv.eggs)) inv.eggs.length = 0;
    inv.notify?.();
    this.game.refreshBackpackUI?.();
    this.game.triggerAutoSave?.();
    soundFX.playPop?.(0.9);
    this.game.showToast?.('Mochila (itens e ovos) limpa localmente!', 2800);
  }

  async resetProgressToFirstTime() {
    if (!this.game?.isAdminUser?.()) return;
    if (!window.confirm('Resetar TODO o progresso (local e nuvem) desta conta Admin e reiniciar o jogo do zero voltando para o vídeo de introdução?')) {
      return;
    }

    const sm = this.game.storyManager;
    const bs = this.game.blocklySystem;
    const inv = this.game.inventorySystem;
    const dm = this.game.dragonManager;
    const sp = this.game.tileMap?.spawnPoint || { x: 1792, y: 0 };
    const uid = this.game.supabaseClient?.user?.id || this.game.supabaseClient?.user?.uid || null;
    const resetNonce = Date.now();

    // 0. Bloqueia qualquer auto-save/pagehide antes do reload para não regravar o mapa sujo no IndexedDB
    this.game._suspendAutoSave = true;
    clearTimeout(this.game.saveTimeout);

    // 1. Limpa todas as flags de onboarding, tutorial, avatar, puzzles e save no localStorage
    try {
      if (uid) {
        localStorage.removeItem(`kidslearn_onboarding_done_${uid}`);
        localStorage.removeItem(`kidslearn_reset_nonce_${uid}`);
      }
      localStorage.removeItem('kidslearncode_tutorial_completed');
      localStorage.removeItem('kidslearncode_coding_tour_done');
      localStorage.removeItem('kidslearn_active_hero');
      localStorage.removeItem('kidslearn_custom_avatar');
      localStorage.removeItem('kidslearn_rpg_active_save');
      localStorage.removeItem('kidslearncode_solved_lua_puzzles_v1');
      localStorage.removeItem('kidslearncode_lua_puzzle_stars_v1');
      sessionStorage.setItem('kidslearn_force_prologue_replay', '1');
    } catch {
      // ignore storage errors
    }

    // 2. Zera todo o estado em memória
    if (sm) {
      sm.collectedCrystals?.clear?.();
      sm.insertedCrystals?.clear?.();
      sm.completedSideQuests?.clear?.();
      sm.seenStoryBeats?.clear?.();
      sm.metNpcs?.clear?.();
      sm.astraAwakened = false;
      sm.krekaDefeated = false;
      sm.takunaEclipseActive = false;
      sm.compassReceived = false;
      sm.compassOwnerFound = false;
      sm.lanternReceived = false;
      sm.mapReceived = false;
    }
    this.game.updateMinimapVisibility?.();
    this.game.storyProgressionManager?.fromJSON?.({});
    bs?.completedLessons?.clear?.();
    this.game.featureUnlockManager?.unlocked?.clear?.();
    if (this.game.luaDragonPuzzleManager) {
      this.game.luaDragonPuzzleManager.solvedIds?.clear?.();
      this.game.luaDragonPuzzleManager.efficiencyStars?.clear?.();
    }
    if (this.game.tutorialManager) {
      this.game.tutorialManager.completed = false;
    }
    if (inv) {
      if (Array.isArray(inv.slots)) inv.slots.fill(null);
      if (Array.isArray(inv.questItems)) inv.questItems.length = 0;
      if (Array.isArray(inv.eggs)) inv.eggs.length = 0;
      inv.gold = 0;
    }
    if (dm) {
      if (Array.isArray(dm.party)) dm.party.length = 0;
      if (Array.isArray(dm.storage)) dm.storage.length = 0;
      dm.activeDragonId = null;
    }
    if (this.game.player) {
      this.game.player.x = sp.x;
      this.game.player.y = sp.y;
      this.game.player.level = 1;
      this.game.player.xp = 0;
      this.game.player.onboardingCompleted = false;
      this.game.player.tutorialCompleted = false;
      this.game.player.clothingState = 'naked';
      this.game.player.customAvatarConfig = null;
    }
    if (this.game.tileMap) {
      this.game.tileMap.groundItems = [];
    }
    this.game.indoorSceneManager?.savedIndoorMaps?.clear?.();
    this.game.isFullLightActive = false;

    // 3. Monta save limpo com resetNonce novo e map: null para restaurar o visual inicial oficial da ilha
    const freshSave = {
      userId: uid,
      resetNonce,
      savedAt: resetNonce,
      map: null,
      player: {
        x: sp.x,
        y: sp.y,
        level: 1,
        xp: 0,
        gold: 0,
        onboardingCompleted: false,
        tutorialCompleted: false,
        clothingState: 'naked'
      },
      inventory: { slots: Array(20).fill(null), questItems: [], eggs: [], gold: 0 },
      dragons: { party: [], storage: [], activeDragonId: null },
      codingProgress: { completedLessons: [], unlockedAssets: [] },
      ownedOutfits: [],
      placedObjects: [],
      indoorMaps: {},
      storyProgress: sm ? sm.exportState() : null,
      farming: null,
      customAvatar: null,
      activeHero: 'custom_avatar'
    };

    // 4. Salva localmente (IndexedDB / localStorage)
    try {
      if (this.game.storageManager?.saveGame) {
        await this.game.storageManager.saveGame(freshSave);
      } else {
        localStorage.setItem('kidslearn_rpg_active_save', JSON.stringify(freshSave));
      }
    } catch (err) {
      console.warn('Admin reset local save warning:', err);
    }

    // 5. Zera também o save na nuvem (Firestore game_saves + stats de progresso em users)
    if (uid && firestoreDb) {
      try {
        await setDoc(doc(firestoreDb, 'game_saves', uid), {
          ...freshSave,
          updatedAt: serverTimestamp()
        });
        await updateDoc(doc(firestoreDb, 'users', uid), {
          level: 1,
          xp: 0,
          gold: 0,
          dragonsCount: 0,
          challengesCompleted: 0,
          customAvatar: null,
          updatedAt: serverTimestamp()
        }).catch(() => {});
      } catch (cloudErr) {
        console.warn('Admin reset cloud save warning:', cloudErr);
      }
    }

    soundFX.playPop?.(0.95);
    this.close();
    window.location.reload();
  }

  render() {
    const currentIdx = this.getCurrentChapterIndex();
    const sm = this.game.storyManager;

    const overlay = document.createElement('div');
    overlay.id = 'admin-test-panel-modal';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:10085;background:rgba(30,20,12,0.52);display:flex;align-items:center;justify-content:center;padding:18px;';
    overlay.innerHTML = `
      <div style="width:min(96vw, 900px);max-height:90dvh;background:#fdfbf7;border:4px solid #7a583e;border-radius:24px;box-shadow:0 12px 0 0 rgba(92,60,38,0.36);font-family:Nunito,Outfit,sans-serif;color:#794f27;display:flex;flex-direction:column;overflow:hidden;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 22px;border-bottom:2px solid #e7dfc8;background:#f8f8f0;">
          <div style="display:flex;align-items:center;gap:10px;">
            <div style="width:38px;height:38px;border-radius:50%;background:#fef9c3;border:2.5px solid #f59e0b;color:#92400e;display:flex;align-items:center;justify-content:center;">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
            </div>
            <div>
              <h2 style="margin:0;font-size:20px;font-weight:900;color:#794f27;">Painel de Testes — Campanha & Mochila (Admin)</h2>
              <div style="font-size:12.5px;font-weight:700;color:#725d42;">Salva apenas localmente para testes (não sobrescreve a nuvem automaticamente).</div>
            </div>
          </div>
          <button type="button" id="admin-qa-close" aria-label="Fechar" style="width:38px;height:38px;border-radius:50px;border:none;background:#ea580c;color:#fdfbf7;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 3px 0 0 #9a3412;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        <div style="padding:18px 22px;overflow-y:auto;flex:1;display:flex;flex-direction:column;gap:20px;">
          <!-- Seção 1: Pular para o Capítulo -->
          <section style="background:#f7f3df;border:2.5px solid #c4b89e;border-radius:18px;padding:16px;">
            <div style="font-size:13px;font-weight:900;text-transform:uppercase;letter-spacing:0.05em;color:#8a7b66;margin-bottom:8px;">1. Pular para o Capítulo da Campanha</div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
              <select id="admin-qa-chapter-select" style="flex:1;min-width:260px;padding:10px 16px;border-radius:50px;border:2.5px solid #7a583e;background:#fdfbf7;color:#794f27;font-family:Nunito,Outfit,sans-serif;font-weight:800;font-size:14px;cursor:var(--animal-cursor-pointer,pointer);">
                ${CHAPTER_PRESETS.map((ch, i) => `<option value="${ch.id}" ${i === currentIdx ? 'selected' : ''}>${ch.label}</option>`).join('')}
              </select>
              <button type="button" id="admin-qa-apply-chapter" style="border:none;border-radius:50px;background:#19c8b9;color:#fdfbf7;padding:10px 22px;font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:14px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 4px 0 0 #0f8e83;">Aplicar Capítulo</button>
            </div>
            <p id="admin-qa-chapter-desc" style="margin:10px 0 0;font-size:13px;font-weight:700;color:#725d42;">${CHAPTER_PRESETS[currentIdx].desc}</p>
          </section>

          <!-- Seção 2: Cristais de Código -->
          <section>
            <div style="font-size:13px;font-weight:900;text-transform:uppercase;letter-spacing:0.05em;color:#8a7b66;margin-bottom:10px;">2. Cristais de Código</div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(195px,1fr));gap:10px;">
              ${CODE_CRYSTALS.map(c => {
                const owned = Boolean(sm?.hasCrystal?.(c.id));
                const inserted = Boolean(sm?.hasInsertedCrystal?.(c.id));
                const status = inserted ? 'Encaixado no Altar' : (owned ? 'Na Mochila' : 'Não coletado');
                return `
                  <div style="background:#f7f3df;border:2px solid ${inserted ? '#19c8b9' : (owned ? '#f59e0b' : '#c4b89e')};border-radius:16px;padding:12px;display:flex;flex-direction:column;gap:6px;">
                    <div style="font-weight:900;font-size:14px;color:#794f27;">${c.name}</div>
                    <div style="font-size:11.5px;font-weight:800;color:${inserted ? '#0f8e83' : '#8a7b66'};">${status} · ${c.boss}</div>
                    <div style="display:flex;gap:6px;margin-top:2px;">
                      <button type="button" data-qa-crystal="${c.id}" data-qa-insert="0" style="flex:1;border:none;border-radius:50px;background:#19c8b9;color:#fdfbf7;padding:6px 8px;font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:12px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 3px 0 0 #0f8e83;">+ Mochila</button>
                      <button type="button" data-qa-crystal="${c.id}" data-qa-insert="1" style="flex:1;border:none;border-radius:50px;background:#f59e0b;color:#fdfbf7;padding:6px 8px;font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:12px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 3px 0 0 #b45309;">Encaixar</button>
                    </div>
                  </div>`;
              }).join('')}
            </div>
          </section>

          <!-- Seção 3: Ovos e Dragões -->
          <section>
            <div style="font-size:13px;font-weight:900;text-transform:uppercase;letter-spacing:0.05em;color:#8a7b66;margin-bottom:10px;">3. Ovos de Dragão & Equipe</div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(195px,1fr));gap:10px;">
              ${DRAGON_CATALOG.map(d => `
                <div style="background:#f7f3df;border:2px solid #c4b89e;border-radius:16px;padding:10px 12px;display:flex;flex-direction:column;gap:6px;">
                  <div style="font-weight:900;font-size:13.5px;color:#794f27;">${d.name}</div>
                  <div style="font-size:11px;font-weight:800;color:#8a7b66;">${d.element || d.category || 'Dragão'}</div>
                  <div style="display:flex;gap:6px;">
                    ${d.id !== 'dragon_mythic_lua' ? `<button type="button" data-qa-egg="${d.id}" style="flex:1;border:none;border-radius:50px;background:#19c8b9;color:#fdfbf7;padding:6px 8px;font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:11.5px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 3px 0 0 #0f8e83;">+ Ovo</button>` : ''}
                    <button type="button" data-qa-dragon="${d.id}" style="flex:1;border:none;border-radius:50px;background:#7a583e;color:#fdfbf7;padding:6px 8px;font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:11.5px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 3px 0 0 #5c3c26;">${d.id === 'dragon_mythic_lua' ? '+ Aba Dragões' : '+ Equipe'}</button>
                  </div>
                </div>
              `).join('')}
            </div>
          </section>

          <!-- Seção 4: Recursos, Consumíveis e Moedas -->
          <section>
            <div style="font-size:13px;font-weight:900;text-transform:uppercase;letter-spacing:0.05em;color:#8a7b66;margin-bottom:10px;">4. Recursos, Consumíveis e Moedas</div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              <button type="button" id="admin-qa-add-gold" style="border:none;border-radius:50px;background:#f59e0b;color:#fdfbf7;padding:8px 16px;font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:13px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 3px 0 0 #b45309;">${getCoinIconHtml(16)} +500 Moedas</button>
              <button type="button" id="admin-qa-toggle-lantern" style="border:none;border-radius:50px;background:${sm?.lanternReceived ? '#0f8e83' : '#19c8b9'};color:#fdfbf7;padding:8px 16px;font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:13px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 3px 0 0 #0f8e83;">${sm?.lanternReceived ? 'Remover Lanterna' : '+ Dar Lanterna'}</button>
              <button type="button" id="admin-qa-toggle-map" style="border:none;border-radius:50px;background:${sm?.mapReceived ? '#0f8e83' : '#19c8b9'};color:#fdfbf7;padding:8px 16px;font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:13px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 3px 0 0 #0f8e83;">${sm?.mapReceived ? 'Remover Mapa' : '+ Dar Mapa'}</button>
              ${QUICK_RESOURCES.map((r, idx) => `
                <button type="button" data-qa-res="${idx}" style="border:none;border-radius:50px;background:#fdfbf7;color:#794f27;border:2px solid #c4b89e;padding:7px 14px;font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:12.5px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 3px 0 0 #c4b89e;">+${r.count} ${r.name}</button>
              `).join('')}
              <button type="button" id="admin-qa-clear-bag" style="border:none;border-radius:50px;background:#ea580c;color:#fdfbf7;padding:8px 16px;font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:13px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 3px 0 0 #9a3412;">Limpar Mochila</button>
              <button type="button" id="admin-qa-reset-first-time" style="border:none;border-radius:50px;background:#b91c1c;color:#fdfbf7;padding:8px 16px;font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:13px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 3px 0 0 #7f1d1d;">Resetar Progresso (1ª Vez)</button>
            </div>
          </section>
        </div>
      </div>`;

    overlay.querySelector('#admin-qa-close')?.addEventListener('click', () => {
      soundFX.playPop?.(0.95);
      this.close();
    });
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) this.close();
    });

    const selectEl = overlay.querySelector('#admin-qa-chapter-select');
    const descEl = overlay.querySelector('#admin-qa-chapter-desc');
    selectEl?.addEventListener('change', () => {
      const found = CHAPTER_PRESETS.find(c => c.id === selectEl.value);
      if (found && descEl) descEl.textContent = found.desc;
    });
    overlay.querySelector('#admin-qa-apply-chapter')?.addEventListener('click', () => {
      if (selectEl?.value) this.applyChapterPreset(selectEl.value);
    });

    overlay.querySelectorAll('[data-qa-crystal]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.grantCrystal(btn.dataset.qaCrystal, btn.dataset.qaInsert === '1');
      });
    });

    overlay.querySelectorAll('[data-qa-egg]').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = DRAGON_CATALOG.find(item => item.id === btn.dataset.qaEgg);
        if (d) this.grantDragonEgg(d);
      });
    });

    overlay.querySelectorAll('[data-qa-dragon]').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = DRAGON_CATALOG.find(item => item.id === btn.dataset.qaDragon);
        if (d) this.grantDragonDirectly(d);
      });
    });

    overlay.querySelectorAll('[data-qa-res]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = QUICK_RESOURCES[Number(btn.dataset.qaRes)];
        if (item) this.grantResource(item);
      });
    });

    overlay.querySelector('#admin-qa-add-gold')?.addEventListener('click', () => this.addGold(500));
    overlay.querySelector('#admin-qa-toggle-lantern')?.addEventListener('click', () => {
      if (!this.game.storyManager) return;
      this.game.storyManager.lanternReceived = !this.game.storyManager.lanternReceived;
      if (!this.game.storyManager.lanternReceived) this.game.isFullLightActive = false;
      this.game.triggerAutoSave?.();
      soundFX.playPop?.(1.2);
      this.game.showToast?.(this.game.storyManager.lanternReceived ? 'Lanterna desbloqueada para testes!' : 'Lanterna removida.', 2400);
      this.open();
    });
    overlay.querySelector('#admin-qa-toggle-map')?.addEventListener('click', () => {
      if (!this.game.storyManager) return;
      this.game.storyManager.mapReceived = !this.game.storyManager.mapReceived;
      this.game.updateMinimapVisibility?.();
      this.game.triggerAutoSave?.();
      soundFX.playPop?.(1.2);
      this.game.showToast?.(this.game.storyManager.mapReceived ? 'Mapa da Ilha desbloqueado para testes!' : 'Mapa da Ilha removido.', 2400);
      this.open();
    });
    overlay.querySelector('#admin-qa-clear-bag')?.addEventListener('click', () => this.clearBackpack());
    overlay.querySelector('#admin-qa-reset-first-time')?.addEventListener('click', () => this.resetProgressToFirstTime());

    document.body.appendChild(overlay);
    this.overlay = overlay;
  }
}

export default AdminTestPanelModal;
