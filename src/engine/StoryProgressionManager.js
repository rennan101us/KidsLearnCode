import { isStoryHero } from './StoryHeroes.js';
/**
 * StoryProgressionManager.js - Takuna (Ilha Lua)
 * Gerencia os 4 Cristais de Código (Harmonia, Gelo, Magma, Trovão),
 * as 8 Side Quests dos Heróis Secundários (4 diurnas e 4 noturnas),
 * e o Clímax do Ato 5 (Eclipse de Takuna & Despertar de Astra).
 */

export const CODE_CRYSTALS = [
  { id: 'crystal_code_harmony', name: 'Cristal da Harmonia', island: 'ilha_lua', boss: 'Terran' },
  { id: 'crystal_code_ice', name: 'Cristal de Gelo', island: 'ilha_glacial', boss: 'Glacius' },
  { id: 'crystal_code_magma', name: 'Cristal de Magma', island: 'ilha_vulcanica', boss: 'Ignis' },
  { id: 'crystal_code_thunder', name: 'Cristal do Trovão', island: 'ilha_tempestade', boss: 'Volt' }
];

export const ACT1_CORE_LESSONS = [
  'bambu_01_chair',
  'bambu_02_table',
  'casco_01_incubator',
  'flora_01_energy_berry',
  'cromos_01_dirt_track',
  'barnabe_03_bridge_h'
];

export const ISLAND_MASTERS = {
  ilha_lua: [
    'npc_monkey_builder',
    'npc_turtle_elder',
    'npc_rabbit_farmer',
    'npc_chameleon_magician',
    'npc_alligator_ferryman'
  ],
  ilha_glacial: ['npc_penguin_angler'],
  ilha_vulcanica: ['npc_bull_blacksmith', 'npc_owl_professor'],
  ilha_tempestade: ['npc_shark_surfer']
};

export const MASTER_DISPLAY_NAMES = {
  npc_monkey_builder: 'Bambu, o Engenheiro',
  npc_turtle_elder: 'Mestre Casco',
  npc_rabbit_farmer: 'Flora dos Brotos',
  npc_chameleon_magician: 'Cromos, o Tecelão de Cores',
  npc_alligator_ferryman: 'Barnabé, o Barqueiro',
  npc_penguin_angler: 'Pingo dos Icebergs',
  npc_bull_blacksmith: 'Brutus da Bigorna',
  npc_owl_professor: 'Dr. Arquimedes',
  npc_shark_surfer: 'Kai, o Tubarão das Ondas'
};

export const HERO_SIDE_QUESTS = [
  // 4 Side Quests Diurnas
  {
    id: 'sq_ragnar_volcanic_ore',
    heroId: 'char_wolf_hunter_m',
    heroName: 'Ragnar, o Caçador',
    timeOfDay: 'day',
    title: 'Veios da Forja Antiga',
    objectiveText: 'Reúna 3 Minérios de Ferro usando seu dragão e mostre para Ragnar.',
    checkComplete: ({ inventorySystem }) => (inventorySystem?.getItemCount('iron_ore') || 0) >= 3,
    rewardGold: 120,
    rewardItem: { id: 'item_obsidian_compass', name: 'Bússola de Obsidiana', count: 1 }
  },
  {
    id: 'sq_lyra_wild_tracks',
    heroId: 'char_wolf_hunter_f',
    heroName: 'Lyra, a Rastreadora',
    timeOfDay: 'day',
    title: 'Trilhas da Floresta',
    objectiveText: 'Colete 4 Toras de Madeira derrubando árvores com seu dragão.',
    checkComplete: ({ inventorySystem }) => (inventorySystem?.getItemCount('wood_log') || 0) >= 4,
    rewardGold: 100,
    rewardItem: { id: 'item_energy_berry', name: 'Fruta Energética', count: 2 }
  },
  {
    id: 'sq_zephyr_sky_winds',
    heroId: 'char_eagle_archer_m',
    heroName: 'Gael, o Vigia dos Ventos',
    timeOfDay: 'day',
    title: 'Asas da Tempestade',
    objectiveText: 'Tenha pelo menos 1 dragão voador em sua equipe.',
    checkComplete: ({ dragonManager }) => (dragonManager?.getParty() || []).some(d => d.category === 'fly' || d.category === 'mythic'),
    rewardGold: 140,
    rewardItem: { id: 'celestial_essence', name: 'Essência Celestial', count: 1 }
  },
  {
    id: 'sq_astra_archer_beacon',
    heroId: 'char_eagle_archer_f',
    heroName: 'Mira, a Franco-Atiradora',
    timeOfDay: 'day',
    title: 'Sinalizador do Horizonte',
    objectiveText: 'Desbloqueie a receita do Poste de Iluminação Medieval com Kai.',
    checkComplete: ({ craftingSystem }) => Boolean(craftingSystem?.isRecipeUnlocked('struct_lantern_post')),
    rewardGold: 110,
    rewardItem: { id: 'blue_pearl', name: 'Pérola Azul', count: 1 }
  },
  // 4 Side Quests Noturnas
  {
    id: 'sq_vlad_ice_cave',
    heroId: 'char_bat_vampire_m',
    heroName: 'Vlad, o Andarilho Noturno',
    timeOfDay: 'night',
    title: 'Segredos Sob o Gelo',
    objectiveText: 'Restaure o Cristal de Gelo na Ilha Glacial.',
    checkComplete: ({ storyManager }) => Boolean(storyManager?.hasCrystal('crystal_code_ice')),
    rewardGold: 130,
    rewardItem: { id: 'item_portable_warmer', name: 'Aquecedor Portátil de Metal', count: 1 }
  },
  {
    id: 'sq_carmilla_shadow_loot',
    heroId: 'char_bat_vampire_f',
    heroName: 'Carmilla, a Dama das Sombras',
    timeOfDay: 'night',
    title: 'Tesouro do Abismo',
    objectiveText: 'Conquiste 1 Pérola Azul nos mares do arquipélago.',
    checkComplete: ({ inventorySystem }) => (inventorySystem?.getItemCount('blue_pearl') || 0) >= 1,
    rewardGold: 160,
    rewardItem: { id: 'celestial_essence', name: 'Essência Celestial', count: 1 }
  },
  {
    id: 'sq_merlin_lunar_stars',
    heroId: 'char_cat_mage_m',
    heroName: 'Merlin, o Arcanista',
    timeOfDay: 'night',
    title: 'Estudioso das Constelações',
    objectiveText: 'Conclua pelo menos 5 lições no Estúdio de Código Lua.',
    checkComplete: ({ blocklySystem }) => (blocklySystem?.completedLessons?.size || 0) >= 5,
    rewardGold: 150,
    rewardItem: { id: 'celestial_essence', name: 'Essência Celestial', count: 1 }
  },
  {
    id: 'sq_luna_eclipse_lore',
    heroId: 'char_cat_witch_f',
    heroName: 'Luna, a Mística Lunar',
    timeOfDay: 'night',
    title: 'Lenda de Takuna',
    objectiveText: 'Restaure pelo menos 2 Cristais de Código do arquipélago.',
    checkComplete: ({ storyManager }) => (storyManager?.collectedCrystals?.size || 0) >= 2,
    rewardGold: 200
  }
];

export class StoryProgressionManager {
  constructor() {
    this.collectedCrystals = new Set();
    this.insertedCrystals = new Set();
    this.completedSideQuests = new Set();
    this.seenStoryBeats = new Set();
    this.metNpcs = new Set();
    this.astraTrialPending = false;
    this.astraAltarRemoved = false;
    this.astraAwakened = false;
    this.krekaDefeated = false;
    this.takunaEclipseActive = false;
    this.compassReceived = false;
    this.compassOwnerFound = false;
    this.lanternReceived = false;
    this.mapReceived = false;
    this.storyHero = null;
    this.rescueCompleted = false;
    this.siblingLetterReceived = false;
    this.siblingLetterRead = false;
    this.housingStage = null; // null = save antigo, migrar no load
    // Propósitos pendentes: objeto ganho, missão aguardando colocar/inserir/usar.
    this.pendingPurposes = []; // [{ kind: 'lesson'|'sidequest', id, assetId }]
  }

  hasSeenStoryBeat(beatId) {
    return this.seenStoryBeats.has(beatId);
  }

  markStoryBeatSeen(beatId) {
    if (!beatId || this.seenStoryBeats.has(beatId)) return false;
    this.seenStoryBeats.add(beatId);
    if (beatId === 'prologue_eclipse') {
      this.metNpcs.add('npc_alligator_ferryman');
    }
    return true;
  }

  hasMetNpc(npcId) {
    if (!npcId) return false;
    if (this.metNpcs.has(npcId)) return true;
    if (npcId === 'npc_alligator_ferryman' && (this.seenStoryBeats.has('prologue_eclipse') || this.compassReceived)) {
      return true;
    }
    return false;
  }

  markNpcMet(npcId) {
    if (!npcId || this.metNpcs.has(npcId)) return false;
    this.metNpcs.add(npcId);
    return true;
  }

  grantCrystal(crystalId) {
    if (!CODE_CRYSTALS.some(c => c.id === crystalId)) return false;
    if (this.collectedCrystals.has(crystalId)) return false;
    this.collectedCrystals.add(crystalId);
    return true;
  }

  hasCrystal(crystalId) {
    return this.collectedCrystals.has(crystalId);
  }

  insertCrystal(crystalId) {
    if (!CODE_CRYSTALS.some(c => c.id === crystalId)) return false;
    if (!this.collectedCrystals.has(crystalId)) return false;
    if (this.insertedCrystals.has(crystalId)) return false;
    this.insertedCrystals.add(crystalId);
    if (this.canTriggerTakunaClimax()) {
      this.takunaEclipseActive = true;
    }
    return true;
  }

  hasInsertedCrystal(crystalId) {
    return this.insertedCrystals.has(crystalId);
  }

  /**
   * Verifica se o jogador concluiu os marcos essenciais de preparação do Ato 1 (Ilha Lua)
   * para liberar o Multiplayer e a viagem à Ilha Glacial.
   * Mantém compatibilidade retroativa com saves antigos que já tenham cristais elementais.
   */
  isAct1Ready(blocklySystem = null, dragonManager = null) {
    const hasLegacyProgress =
      this.hasCrystal('crystal_code_ice') ||
      this.hasCrystal('crystal_code_magma') ||
      this.hasCrystal('crystal_code_thunder') ||
      this.astraAwakened;

    if (hasLegacyProgress) {
      return { ready: true, missingLessons: [], missingDragon: false };
    }

    const completed = blocklySystem?.completedLessons || new Set();
    const missingLessons = ACT1_CORE_LESSONS.filter(id => !completed.has(id));
    const hasDragon = !dragonManager || (dragonManager.getParty?.()?.length || 0) > 0;
    const missingDragon = !hasDragon && !completed.has('casco_01_incubator');

    return {
      ready: missingLessons.length === 0 && !missingDragon,
      missingLessons,
      missingDragon
    };
  }

  /**
   * Fonte única de verdade para o desbloqueio das 4 ilhas (usada pela Balsa Real e pela Baleia Guardiã).
   */
  isIslandUnlocked(islandId, ctx = {}) {
    if (!islandId || islandId === 'ilha_lua') {
      return { unlocked: true, reason: '' };
    }

    const { blocklySystem = null, dragonManager = null } = ctx;

    if (islandId === 'ilha_glacial') {
      const act1 = this.isAct1Ready(blocklySystem, dragonManager);
      if (act1.ready) return { unlocked: true, reason: '' };
      return {
        unlocked: false,
        reason: 'Ainda falta se ajeitar na Ilha Lua com o pessoal da vila antes de encarar o mar.'
      };
    }

    if (islandId === 'ilha_vulcanica') {
      if (
        this.hasCrystal('crystal_code_ice') ||
        this.hasCrystal('crystal_code_magma') ||
        this.hasCrystal('crystal_code_thunder') ||
        this.astraAwakened
      ) {
        return { unlocked: true, reason: '' };
      }
      return {
        unlocked: false,
        reason: 'A nevasca da Ilha Glacial ainda bloqueia essa rota. Passe lá primeiro.'
      };
    }

    if (islandId === 'ilha_tempestade') {
      if (
        this.hasCrystal('crystal_code_magma') ||
        this.hasCrystal('crystal_code_thunder') ||
        this.astraAwakened
      ) {
        return { unlocked: true, reason: '' };
      }
      return {
        unlocked: false,
        reason: 'O mar até lá ainda está agitado demais. Resolva o que está acontecendo na Ilha Vulcânica primeiro.'
      };
    }

    return { unlocked: true, reason: '' };
  }

  /**
   * Regras de disponibilidade dos 9 Mestres agrupados por Ilha/Ato:
   * - Bambu: sempre liberado
   * - Mestre Casco: liberado após bambu_02_table (para entregar Sylva cedo!)
   * - Flora, Cromos e Barnabé: livres em paralelo na Ilha Lua após casco_01_incubator
   * - Pingo (Glacial), Brutus & Arquimedes (Vulcânica), Kai (Tempestuosa): liberados com suas respectivas ilhas
   */
  canInteractWithMaster(npcId, blocklySystem = null, dragonManager = null) {
    if (!npcId) return { allowed: true };

    const completed = blocklySystem?.completedLessons || new Set();
    const hasLegacyProgress =
      this.hasCrystal('crystal_code_ice') ||
      this.hasCrystal('crystal_code_magma') ||
      this.hasCrystal('crystal_code_thunder') ||
      this.astraAwakened;

    if (hasLegacyProgress || npcId === 'npc_monkey_builder') {
      return { allowed: true };
    }

    const hasBambuIntro = completed.has('bambu_01_chair') && completed.has('bambu_02_table');
    const hasFirstDragonMilestone = completed.has('casco_01_incubator') || (dragonManager?.getParty?.()?.length || 0) > 0;

    if (npcId === 'npc_turtle_elder') {
      if (hasBambuIntro) return { allowed: true };
      return {
        allowed: false,
        requiredMasterId: 'npc_monkey_builder',
        requiredMasterName: MASTER_DISPLAY_NAMES.npc_monkey_builder,
        reason: 'Sem pressa... Passe primeiro lá na praça com o Bambu pra ajeitar sua mochila e sua bancada. Quando estiver pronto, volte aqui.'
      };
    }

    if (npcId === 'npc_rabbit_farmer' || npcId === 'npc_chameleon_magician' || npcId === 'npc_alligator_ferryman') {
      if (!hasBambuIntro) {
        const bambuLockByNpc = {
          npc_rabbit_farmer: 'Oi, meu bem! Antes de cuidar das mudinhas, passa lá na praça pra falar com o Bambu, tá?',
          npc_chameleon_magician: 'Adorei o entusiasmo, estrela, mas dá um pulinho no Bambu primeiro pra arrumar suas coisas!',
          npc_alligator_ferryman: 'Calma, marinheiro. Fala primeiro com o Bambu na praça — depois a gente conversa sobre travessias.'
        };
        return {
          allowed: false,
          requiredMasterId: 'npc_monkey_builder',
          requiredMasterName: MASTER_DISPLAY_NAMES.npc_monkey_builder,
          reason: bambuLockByNpc[npcId] || 'Dá uma passada lá na praça com o Bambu primeiro!'
        };
      }
      if (!hasFirstDragonMilestone) {
        const cascoLockByNpc = {
          npc_rabbit_farmer: 'Que bom te ver! Antes da horta, vai visitar o Mestre Casco — ele tem algo muito especial esperando por você.',
          npc_chameleon_magician: 'Ainda falta o toque principal do seu visual, meu bem: passa lá no Mestre Casco primeiro!',
          npc_alligator_ferryman: 'Antes de sair por aí, vai dar um alô pro Mestre Casco. Ele tá esperando você.'
        };
        return {
          allowed: false,
          requiredMasterId: 'npc_turtle_elder',
          requiredMasterName: MASTER_DISPLAY_NAMES.npc_turtle_elder,
          reason: cascoLockByNpc[npcId] || 'Visite primeiro o Mestre Casco lá no santuário.'
        };
      }
      return { allowed: true };
    }

    if (npcId === 'npc_penguin_angler') {
      const check = this.isIslandUnlocked('ilha_glacial', { blocklySystem, dragonManager });
      if (check.unlocked) return { allowed: true };
      return {
        allowed: false,
        requiredMasterId: 'npc_monkey_builder',
        requiredMasterName: 'os Mestres da Ilha Lua',
        reason: check.reason
      };
    }

    if (npcId === 'npc_bull_blacksmith' || npcId === 'npc_owl_professor') {
      const check = this.isIslandUnlocked('ilha_vulcanica', { blocklySystem, dragonManager });
      if (check.unlocked) return { allowed: true };
      return {
        allowed: false,
        requiredMasterId: 'npc_penguin_angler',
        requiredMasterName: MASTER_DISPLAY_NAMES.npc_penguin_angler,
        reason: check.reason
      };
    }

    if (npcId === 'npc_shark_surfer') {
      const check = this.isIslandUnlocked('ilha_tempestade', { blocklySystem, dragonManager });
      if (check.unlocked) return { allowed: true };
      return {
        allowed: false,
        requiredMasterId: 'npc_bull_blacksmith',
        requiredMasterName: MASTER_DISPLAY_NAMES.npc_bull_blacksmith,
        reason: check.reason
      };
    }

    return { allowed: true };
  }

  canTriggerTakunaClimax() {
    return CODE_CRYSTALS.every(c => this.insertedCrystals.has(c.id)) && !this.astraAwakened && !this.astraTrialPending;
  }

  beginAstraTrial() {
    this.astraTrialPending = true;
    this.astraAltarRemoved = true;
    return { success: true };
  }

  completeTakunaClimax(dragonManager = null) {
    if (this.astraAwakened) return { alreadyCompleted: true };
    this.astraTrialPending = false;
    this.astraAltarRemoved = true;
    this.astraAwakened = true;
    this.takunaEclipseActive = false;
    let adopted = null;
    if (dragonManager && typeof dragonManager.adoptHatchedDragon === 'function') {
      adopted = dragonManager.adoptHatchedDragon('dragon_mythic_lua');
    }
    return {
      success: true,
      dragonId: 'dragon_mythic_lua',
      adopted,
      message: 'Astra reconheceu sua bravura e se juntou à sua equipe! Voe até os oito pilares ao norte da Ilha Lua para enfrentar Kreka.'
    };
  }

  getSideQuestForHero(heroId) {
    return HERO_SIDE_QUESTS.find(q => q.heroId === heroId) || null;
  }

  tryClaimSideQuest(heroId, ctx = {}) {
    const quest = this.getSideQuestForHero(heroId);
    if (!quest) return { found: false };
    if (this.completedSideQuests.has(quest.id)) {
      return { found: true, completed: true, alreadyClaimed: true, quest };
    }

    const ready = Boolean(quest.checkComplete({ ...ctx, storyManager: this }));
    if (!ready) {
      return {
        found: true,
        completed: false,
        quest,
        message: `${quest.heroName} — Missão "${quest.title}": ${quest.objectiveText}`
      };
    }

    const rewardGold = Math.max(0, Math.floor(Number(quest.rewardGold) || 0));
    const rewardItem = quest.rewardItem
      ? { ...quest.rewardItem, count: quest.rewardItem.count || 1 }
      : null;
    const rewardItems = rewardItem ? [{
      id: rewardItem.id,
      count: rewardItem.count,
      metadata: { name: rewardItem.name, category: 'misc' }
    }] : [];

    if (typeof ctx.grantReward === 'function') {
      // Entrega única pelo fluxo oficial de recompensas (bolhas + mochila + moedas).
      const granted = ctx.grantReward({
        xp: 0,
        gold: rewardGold,
        items: rewardItems,
        alreadyCreditedCurrency: false,
        originWorldPos: ctx.originWorldPos || null
      });
      const refused = Array.isArray(granted?.refusedItems) ? granted.refusedItems : [];
      if (refused.length > 0 && ctx.inventorySystem) {
        for (const entry of refused) {
          const req = entry.request || {};
          ctx.inventorySystem.addItem(req.id, req.count || 1, req.metadata || { name: rewardItem?.name || req.id, category: 'misc' });
        }
      }
    } else {
      if (ctx.blocklySystem && rewardGold > 0) {
        ctx.blocklySystem.playerGold = (ctx.blocklySystem.playerGold || 0) + rewardGold;
      }
      if (ctx.inventorySystem && rewardItem) {
        ctx.inventorySystem.addItem(rewardItem.id, rewardItem.count, {
          name: rewardItem.name,
          category: 'misc'
        });
      }
    }

    this.completedSideQuests.add(quest.id);
    return {
      found: true,
      completed: true,
      alreadyClaimed: false,
      quest,
      message: `Missão "${quest.title}" concluída! Recompensa: +${rewardGold} Moedas${rewardItem ? ` e ${rewardItem.name}` : ''}!`
    };
  }

  addPendingPurpose(kind, id, assetId) {
    if (!id || this.pendingPurposes.some(e => e.kind === kind && e.id === id)) return false;
    this.pendingPurposes.push({ kind, id, assetId: assetId || null });
    return true;
  }

  removePendingPurpose(kind, id) {
    const before = this.pendingPurposes.length;
    this.pendingPurposes = this.pendingPurposes.filter(e => !(e.kind === kind && e.id === id));
    return this.pendingPurposes.length !== before;
  }

  exportState() {
    return {
      crystals: Array.from(this.collectedCrystals),
      insertedCrystals: Array.from(this.insertedCrystals),
      sideQuests: Array.from(this.completedSideQuests),
      seenStoryBeats: Array.from(this.seenStoryBeats),
      metNpcs: Array.from(this.metNpcs),
      astraTrialPending: this.astraTrialPending,
      astraAltarRemoved: this.astraAltarRemoved,
      astraAwakened: this.astraAwakened,
      krekaDefeated: this.krekaDefeated,
      takunaEclipseActive: this.takunaEclipseActive,
      compassReceived: this.compassReceived,
      compassOwnerFound: this.compassOwnerFound,
      lanternReceived: this.lanternReceived,
      mapReceived: this.mapReceived,
      storyHero: this.storyHero,
      rescueCompleted: this.rescueCompleted,
      siblingLetterReceived: this.siblingLetterReceived,
      siblingLetterRead: this.siblingLetterRead,
      housingStage: this.housingStage,
      pendingPurposes: this.pendingPurposes.map(e => ({ ...e }))
    };
  }

  importState(data) {
    if (!data || typeof data !== 'object') return;
    this.storyHero = isStoryHero(data.storyHero) ? data.storyHero : null;
    this.rescueCompleted = Boolean(this.storyHero && data.rescueCompleted);
    this.siblingLetterReceived = Boolean(this.storyHero && data.siblingLetterReceived);
    this.siblingLetterRead = Boolean(this.siblingLetterReceived && data.siblingLetterRead);
    this.collectedCrystals = new Set(Array.isArray(data.crystals) ? data.crystals : []);
    this.insertedCrystals = new Set(
      Array.isArray(data.insertedCrystals)
        ? data.insertedCrystals
        : (data.astraAwakened ? CODE_CRYSTALS.map(c => c.id) : [])
    );
    this.completedSideQuests = new Set(Array.isArray(data.sideQuests) ? data.sideQuests : []);
    this.seenStoryBeats = new Set(Array.isArray(data.seenStoryBeats) ? data.seenStoryBeats : []);
    this.metNpcs = new Set(Array.isArray(data.metNpcs) ? data.metNpcs : []);
    if (this.seenStoryBeats.has('prologue_eclipse')) {
      this.metNpcs.add('npc_alligator_ferryman');
    }
    this.astraAwakened = Boolean(data.astraAwakened);
    this.astraTrialPending = !this.astraAwakened && Boolean(data.astraTrialPending);
    this.astraAltarRemoved = this.astraAwakened || this.astraTrialPending || Boolean(data.astraAltarRemoved);
    this.krekaDefeated = this.astraAwakened && Boolean(data.krekaDefeated);
    this.takunaEclipseActive = Boolean(data.takunaEclipseActive);
    const hasLegacyProgress = this.seenStoryBeats.has('prologue_eclipse') || this.collectedCrystals.size > 0 || this.astraAwakened;
    this.compassReceived = typeof data.compassReceived === 'boolean' ? data.compassReceived : hasLegacyProgress;
    this.compassOwnerFound = Boolean(data.compassOwnerFound);
    const hasLegacyLantern = this.hasCrystal('crystal_code_thunder') || this.astraAwakened;
    this.lanternReceived = typeof data.lanternReceived === 'boolean' ? data.lanternReceived : hasLegacyLantern;
    const hasLegacyMap = this.seenStoryBeats.has('beat_sylva_awakened') || this.collectedCrystals.size > 0 || this.astraAwakened;
    this.mapReceived = typeof data.mapReceived === 'boolean' ? data.mapReceived : hasLegacyMap;
    this.housingStage = ['none', 'tent', 'tent_reinforced', 'house'].includes(data.housingStage)
      ? data.housingStage : null;
    this.pendingPurposes = (Array.isArray(data.pendingPurposes) ? data.pendingPurposes : [])
      .filter(e => e && (e.kind === 'lesson' || e.kind === 'sidequest') && typeof e.id === 'string')
      .map(e => ({ kind: e.kind, id: e.id, assetId: e.assetId || null }));
  }
}

export default StoryProgressionManager;
