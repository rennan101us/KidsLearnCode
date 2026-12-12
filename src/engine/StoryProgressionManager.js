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
    heroName: 'Zephyr, o Vigia dos Ventos',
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
    heroName: 'Astra, a Franco-Atiradora',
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
    rewardGold: 200,
    rewardOutfitId: 'top_climate_lunar'
  }
];

export class StoryProgressionManager {
  constructor() {
    this.collectedCrystals = new Set();
    this.insertedCrystals = new Set();
    this.completedSideQuests = new Set();
    this.astraAwakened = false;
    this.takunaEclipseActive = false;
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

  canTriggerTakunaClimax() {
    return CODE_CRYSTALS.every(c => this.insertedCrystals.has(c.id)) && !this.astraAwakened;
  }

  completeTakunaClimax(dragonManager = null) {
    if (this.astraAwakened) return { alreadyCompleted: true };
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
      message: 'A luz da Lua Plena acalmou Takuna! Astra, o Dragão Guardião da Lua, despertou e entrou na sua equipe!'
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

    this.completedSideQuests.add(quest.id);
    if (ctx.blocklySystem && quest.rewardGold) {
      ctx.blocklySystem.playerGold = (ctx.blocklySystem.playerGold || 0) + quest.rewardGold;
    }
    if (ctx.inventorySystem && quest.rewardItem) {
      ctx.inventorySystem.addItem(quest.rewardItem.id, quest.rewardItem.count || 1, {
        name: quest.rewardItem.name,
        category: 'misc'
      });
    }
    if (ctx.cromosShop && quest.rewardOutfitId) {
      ctx.cromosShop.ownedOutfits.add(quest.rewardOutfitId);
    }
    return {
      found: true,
      completed: true,
      alreadyClaimed: false,
      quest,
      message: `Missão "${quest.title}" concluída! Recompensa: +${quest.rewardGold} Moedas${quest.rewardItem ? ` e ${quest.rewardItem.name}` : ''}${quest.rewardOutfitId ? ' e Manto Lunar de Astra!' : '!'}`
    };
  }

  exportState() {
    return {
      crystals: Array.from(this.collectedCrystals),
      insertedCrystals: Array.from(this.insertedCrystals),
      sideQuests: Array.from(this.completedSideQuests),
      astraAwakened: this.astraAwakened,
      takunaEclipseActive: this.takunaEclipseActive
    };
  }

  importState(data) {
    if (!data || typeof data !== 'object') return;
    this.collectedCrystals = new Set(Array.isArray(data.crystals) ? data.crystals : []);
    this.insertedCrystals = new Set(
      Array.isArray(data.insertedCrystals)
        ? data.insertedCrystals
        : (data.astraAwakened ? CODE_CRYSTALS.map(c => c.id) : [])
    );
    this.completedSideQuests = new Set(Array.isArray(data.sideQuests) ? data.sideQuests : []);
    this.astraAwakened = Boolean(data.astraAwakened);
    this.takunaEclipseActive = Boolean(data.takunaEclipseActive);
  }
}

export default StoryProgressionManager;
