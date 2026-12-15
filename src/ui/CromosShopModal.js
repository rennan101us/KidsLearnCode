/**
 * CromosShopModal.js - Empório & Ateliê do Cromos (Takuna - Ilha Lua)
 * Modal no padrão visual Animal Island UI (sem emojis, apenas SVGs limpos).
 * 4 Abas: Roupas (mesmo catálogo de Personalizar Personagem), Materiais, Decoração, Vender.
 * - Comprar roupa envia a peça diretamente para a tela Personalizar Personagem.
 * - Comprar outros itens envia cada item para o inventário correto (Itens, Ovos ou Dragões).
 * - Inclui proteção anti-softlock caso o jogador fique sem roupa e sem moedas.
 */

import {
  STARTER_CLOTHING_IDS,
  normalizeTopId
} from './CharacterCreatorAssets.js';
import {
  playerFields,
  playerLook,
  defaultAdventurerLook
} from '../engine/animation/ArcosPlayer.js';
import { showOptionIcon } from './ArcosOptions.js';

const ARCOS_STARTER_TOP_INDICES = new Set([0, 39]);
const ARCOS_STARTER_TROUSERS_INDICES = new Set([0]);
const ARCOS_STARTER_LACES_INDICES = new Set([0, 1]);

const ARCOS_STARTER_OUTFIT_IDS = [
  ...STARTER_CLOTHING_IDS,
  'arcos_top_0',
  'arcos_top_39',
  'arcos_trousers_0',
  'arcos_laces_0',
  'arcos_laces_1'
];

function getArcosTopTier(index) {
  if (index <= 7) return { price: 35, minLevel: 1, minMissions: 0 };
  if (index <= 15) return { price: 50, minLevel: 2, minMissions: 2 };
  if (index <= 21) return { price: 65, minLevel: 3, minMissions: 4 };
  if (index <= 30) return { price: 85, minLevel: 4, minMissions: 6 };
  return { price: 110, minLevel: 6, minMissions: 10 };
}

function getArcosTrousersTier(index) {
  if (index <= 2) return { price: 40, minLevel: 1, minMissions: 0 };
  if (index <= 4) return { price: 55, minLevel: 2, minMissions: 2 };
  return { price: 65, minLevel: 4, minMissions: 6 };
}

function getArcosLacesTier(index) {
  if (index <= 3) return { price: 40, minLevel: 1, minMissions: 0 };
  if (index <= 4) return { price: 55, minLevel: 2, minMissions: 2 };
  return { price: 70, minLevel: 4, minMissions: 6 };
}

const SHOP_CLOTHING_ITEMS = [
  ...playerFields.top.slice(1).map((name, index) => {
    if (ARCOS_STARTER_TOP_INDICES.has(index)) return null;
    const tier = getArcosTopTier(index);
    return {
      id: `arcos_top_${index}`,
      name,
      price: tier.price,
      clothingSlot: 'top',
      arcosKey: 'top',
      arcosIndex: index,
      minLevel: tier.minLevel,
      minMissions: tier.minMissions,
      desc: `${name} do catálogo atual. Vai para Personalizar Personagem.`
    };
  }).filter(Boolean),
  ...playerFields.trousers.slice(1).map((name, index) => {
    if (ARCOS_STARTER_TROUSERS_INDICES.has(index)) return null;
    const tier = getArcosTrousersTier(index);
    return {
      id: `arcos_trousers_${index}`,
      name,
      price: tier.price,
      clothingSlot: 'bottom',
      arcosKey: 'trousers',
      arcosIndex: index,
      minLevel: tier.minLevel,
      minMissions: tier.minMissions,
      desc: `${name} do catálogo atual. Vai para Personalizar Personagem.`
    };
  }).filter(Boolean),
  ...playerFields.laces.slice(1).map((name, index) => {
    if (ARCOS_STARTER_LACES_INDICES.has(index)) return null;
    const tier = getArcosLacesTier(index);
    return {
      id: `arcos_laces_${index}`,
      name,
      price: tier.price,
      clothingSlot: 'shoes',
      arcosKey: 'laces',
      arcosIndex: index,
      minLevel: tier.minLevel,
      minMissions: tier.minMissions,
      desc: `${name} do catálogo atual. Vai para Personalizar Personagem.`
    };
  }).filter(Boolean)
];

export const SHOP_CATALOG = {
  outfits: SHOP_CLOTHING_ITEMS,
  materials: [
    { id: 'wood_log', name: 'Tora de Madeira', price: 12, count: 2, minLevel: 1, minMissions: 0, category: 'resource', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/wood_log.svg', desc: 'Madeira firme para receitas da Bancada DIY.' },
    { id: 'soft_hay', name: 'Palha Macia', price: 10, count: 2, minLevel: 1, minMissions: 0, category: 'resource', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/soft_hay.svg', desc: 'Palha seca para camas, ninhos e frutas.' },
    { id: 'iron_ore', name: 'Minério de Ferro', price: 18, count: 2, minLevel: 2, minMissions: 2, category: 'resource', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/iron_ore.svg', desc: 'Ferro bruto para peças da forja do Brutus.' },
    { id: 'leather', name: 'Couro Curtido', price: 22, count: 2, minLevel: 2, minMissions: 2, category: 'resource', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/leather.svg', desc: 'Couro resistente para tendas e selas.' },
    { id: 'item_energy_berry', name: 'Fruta Energética', price: 20, count: 1, minLevel: 1, minMissions: 1, category: 'nature', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/item_energy_berry.svg', desc: 'Revigora a energia do seu dragão em campo.' },
    { id: 'seed_wheat_packet', name: 'Semente de Trigo', price: 10, count: 2, minLevel: 1, minMissions: 0, category: 'nature', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/seed_wheat_packet.svg', desc: 'Plante na Horta da Ilha Lua e regue com skill de água.' },
    { id: 'seedbag_turnip', name: 'Semente de Nabo', price: 16, count: 2, minLevel: 1, minMissions: 0, category: 'nature', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/seedbag-turnip.svg', desc: 'Cresce em Nabos da Ilha valiosos quando regada.' },
    { id: 'seed_berry_bush', name: 'Semente de Fruta Energética', price: 22, count: 1, minLevel: 1, minMissions: 0, category: 'nature', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/seed_berry_bush.svg', desc: 'Cultive suas próprias Frutas Energéticas para batalhas.' },
    { id: 'pumpkin_seed', name: 'Semente de Abóbora Lunar', price: 28, count: 1, minLevel: 2, minMissions: 1, category: 'nature', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/pumpkin_seed.svg', desc: 'Colheita rara de alto valor na Horta da Ilha Lua.' },
    { id: 'fire_stone', name: 'Pedra de Fogo', price: 45, count: 1, minLevel: 4, minMissions: 6, category: 'resource', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/fire_stone.svg', desc: 'Brasa mineral rara para braseiros e aquecedores.' },
    { id: 'item_portable_warmer', name: 'Aquecedor Portátil de Metal', price: 45, count: 1, minLevel: 2, minMissions: 3, category: 'dragons', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/item_portable_warmer.svg', desc: 'Reaquece rapidamente ovos protetores após batalhas.' }
  ],
  decor: [
    { id: 'prop_table_lamp', name: 'Abajur de Mesa Aconchegante', price: 65, count: 1, minLevel: 1, minMissions: 0, category: 'furniture', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/prop_table_lamp.svg', desc: 'Criado-mudo com abajur que ilumina a casa à noite.' },
    { id: 'struct_lantern_post', name: 'Poste de Iluminação Medieval', price: 75, count: 1, minLevel: 1, minMissions: 0, category: 'structure', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/struct_lantern_post.svg', desc: 'Ilumina trilhas e praças da Ilha Lua à noite.' },
    { id: 'prop_round_rug', name: 'Tapete Redondo Aconchegante', price: 85, count: 1, minLevel: 1, minMissions: 0, category: 'furniture', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/prop_round_rug.svg', desc: 'Tapete tecido artesanal para aquecer o piso da casa.' },
    { id: 'struct_water_well', name: 'Poço de Pedra da Vila', price: 110, count: 1, minLevel: 3, minMissions: 4, category: 'structure', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/struct_water_well.svg', desc: 'Decoração clássica para o centro da sua ilha.' },
    { id: 'prop_bookshelf_wood', name: 'Estante de Livros', price: 120, count: 1, minLevel: 3, minMissions: 4, category: 'furniture', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/prop_bookshelf_wood.svg', desc: 'Estante de carvalho repleta de grimórios de Lua.' },
    { id: 'struct_floral_arch', name: 'Arco Floral de Jardim', price: 125, count: 1, minLevel: 3, minMissions: 4, category: 'structure', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/struct_floral_arch.svg', desc: 'Arco de madeira com trepadeiras e flores para entradas.' },
    { id: 'prop_wardrobe_wood', name: 'Guarda-Roupas de Carvalho', price: 135, count: 1, minLevel: 4, minMissions: 6, category: 'furniture', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/prop_wardrobe_wood.svg', desc: 'Armário com espelho para guardar seus visuais.' },
    { id: 'prop_cozy_sofa', name: 'Sofá Aconchegante', price: 140, count: 1, minLevel: 4, minMissions: 6, category: 'furniture', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/prop_cozy_sofa.svg', desc: 'Sofá macio com almofadas coloridas para a sala.' },
    { id: 'prop_bed_canopy', name: 'Cama Real com Dossel', price: 150, count: 1, minLevel: 6, minMissions: 10, category: 'furniture', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/prop_bed_canopy.svg', desc: 'Cama nobre para o interior da sua casa.' },
    { id: 'struct_stone_fountain', name: 'Fonte de Pedra da Praça', price: 180, count: 1, minLevel: 6, minMissions: 10, category: 'structure', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/struct_stone_fountain.svg', desc: 'Fonte esculpida com água cristalina para a praça.' }
  ]
};

export const SELL_PRICE_MAP = {
  wood_log: 5,
  wood_pine: 6,
  stone: 5,
  iron_ore: 9,
  soft_hay: 4,
  fire_stone: 22,
  sea_bass: 18,
  blue_pearl: 40,
  celestial_essence: 55,
  magic_flower: 15,
  item_energy_berry: 12,
  item_turnip: 24,
  item_pumpkin: 52
};

export class CromosShopModal {
  constructor(game) {
    this.game = game;
    this.activeTab = 'outfits';
    this.outfitFilter = 'all'; // 'all' | 'top' | 'bottom' | 'shoes'
    this.ownedOutfits = new Set(ARCOS_STARTER_OUTFIT_IDS);
    this.modalEl = null;
  }

  getGold() {
    return this.game.blocklySystem?.playerGold || 0;
  }

  getPlayerLevel() {
    const xp = this.game.blocklySystem?.playerXP || 0;
    return Math.max(1, Math.floor(xp / 100) + 1);
  }

  getCompletedMissionsCount() {
    const completed = this.game.blocklySystem?.completedLessons;
    if (completed instanceof Set) return completed.size;
    if (Array.isArray(completed)) return completed.length;
    return 0;
  }

  getItemUnlockStatus(item) {
    const minLevel = item?.minLevel || 1;
    const minMissions = item?.minMissions || 0;
    const playerLevel = this.getPlayerLevel();
    const completedMissions = this.getCompletedMissionsCount();
    const levelOk = playerLevel >= minLevel;
    const missionsOk = completedMissions >= minMissions;
    if (levelOk && missionsOk) {
      return { unlocked: true, label: '' };
    }
    const parts = [];
    if (!levelOk) parts.push(`Nv. ${minLevel}`);
    if (!missionsOk) parts.push(`${minMissions} missões`);
    return { unlocked: false, label: parts.join(' e ') };
  }

  getLockIconHtml(size = 14, color = 'currentColor') {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;display:inline-block;" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`;
  }

  setGold(value) {
    if (this.game.blocklySystem) {
      this.game.blocklySystem.playerGold = Math.max(0, Math.round(value));
    }
    this.game.updateGlobalWalletPills?.();
  }

  ensureEquippedClothesOwned(avatarConfig) {
    if (!avatarConfig) return;
    const state = this.game.player?.clothingState;
    if (state === 'undressed' || state === 'torn') return;
    if (avatarConfig.topStyle) {
      this.ownedOutfits.add(normalizeTopId(avatarConfig.topStyle));
    }
    if (avatarConfig.bottomStyle) {
      this.ownedOutfits.add(avatarConfig.bottomStyle);
    }
    if (avatarConfig.arcos) {
      if (Number.isInteger(avatarConfig.arcos.top)) this.ownedOutfits.add(`arcos_top_${avatarConfig.arcos.top}`);
      if (Number.isInteger(avatarConfig.arcos.trousers)) this.ownedOutfits.add(`arcos_trousers_${avatarConfig.arcos.trousers}`);
      if (Number.isInteger(avatarConfig.arcos.laces)) this.ownedOutfits.add(`arcos_laces_${avatarConfig.arcos.laces}`);
    }
  }

  loseEquippedClothes(avatarConfig) {
    if (avatarConfig) {
      if (avatarConfig.topStyle) {
        this.ownedOutfits.delete(avatarConfig.topStyle);
        this.ownedOutfits.delete(normalizeTopId(avatarConfig.topStyle));
      }
      if (avatarConfig.bottomStyle) {
        this.ownedOutfits.delete(avatarConfig.bottomStyle);
      }
      if (avatarConfig.arcos) {
        if (Number.isInteger(avatarConfig.arcos.top)) this.ownedOutfits.delete(`arcos_top_${avatarConfig.arcos.top}`);
        if (Number.isInteger(avatarConfig.arcos.trousers)) this.ownedOutfits.delete(`arcos_trousers_${avatarConfig.arcos.trousers}`);
      }
    }
    if (this.game.player) {
      this.game.player.clothingState = 'undressed';
    }
    if (this.game.characterCreator?.isOpen) {
      this.game.characterCreator.renderCategoryContent?.();
    }
  }

  getOwnedClothes() {
    this.ensureEquippedClothesOwned(this.game.player?.customAvatarConfig);
    return this.ownedOutfits;
  }

  restoreFreeEmergencyOutfit() {
    if (!this.game.player) return { success: false, reason: 'Jogador indisponível.' };
    // Veste a roupa básica rasgada gratuita (permite falar com NPCs e avançar sem devolver a roupa perdida)
    this.game.player.clothingState = 'torn';
    if (this.game.player.customAvatarConfig) {
      this.game.player.customAvatarConfig.topStyle = 'top_tee';
      this.game.player.customAvatarConfig.bottomStyle = 'shorts_esporte';
      if (this.game.player.customAvatarConfig.arcos) {
        this.game.player.customAvatarConfig.arcos.top = 0;
        this.game.player.customAvatarConfig.arcos.trousers = 0;
      }
      this.game.player.setCustomAvatar?.(this.game.player.customAvatarConfig);
    }
    this.game.player.spawnCraftPoof?.();
    this.game.triggerAutoSave?.();
    return {
      success: true,
      price: 0,
      message: 'Você vestiu a Roupa Básica Rasgada gratuita! Compre roupas novas no Cromos quando quiser.'
    };
  }

  getEffectiveOutfitPrice(item) {
    return item.price;
  }

  buyOrEquipOutfit(outfitId) {
    const item = SHOP_CATALOG.outfits.find(o => o.id === outfitId);
    if (!item) return { success: false, reason: 'Roupa não encontrada.' };

    const alreadyOwned = this.ownedOutfits.has(outfitId);
    if (alreadyOwned) {
      if (this.game.player && this.game.player.clothingState !== 'intact') {
        this.game.player.restoreClothing?.();
        this.game.player.spawnCraftPoof?.();
        this.game.triggerAutoSave?.();
      }
      const targetCategory = item.clothingSlot === 'shoes'
        ? 'shoes'
        : (item.clothingSlot === 'bottom' ? 'bottom' : 'top');
      this.close();
      this.game.openCharacterCreator?.(this.game.player?.customAvatarConfig, {
        initialCategory: targetCategory
      });
      return {
        success: true,
        price: 0,
        openedCustomizer: true,
        message: `${item.name} já está disponível em Personalizar Personagem!`
      };
    }

    const unlockStatus = this.getItemUnlockStatus(item);
    if (!unlockStatus.unlocked) {
      return { success: false, reason: `Item bloqueado! Requer ${unlockStatus.label}.` };
    }

    const price = this.getEffectiveOutfitPrice(item);
    if (this.getGold() < price) {
      return { success: false, reason: `Você precisa de ${price} Moedas da Ilha.` };
    }

    if (price > 0) this.setGold(this.getGold() - price);
    this.ownedOutfits.add(item.id);

    if (this.game.player && this.game.player.clothingState !== 'intact') {
      this.game.player.restoreClothing?.();
      this.game.player.spawnCraftPoof?.();
    }

    if (this.game.characterCreator?.isOpen) {
      this.game.characterCreator.renderCategoryContent?.();
    }

    this.game.triggerAutoSave?.();
    return {
      success: true,
      price,
      sentToCustomizer: true,
      message: `${item.name} comprado e enviado para Personalizar Personagem (-${price} Moedas)!`
    };
  }

  buyItem(itemId, tab = 'materials') {
    const list = SHOP_CATALOG[tab] || [];
    const item = list.find(i => i.id === itemId);
    if (!item) return { success: false, reason: 'Item não encontrado.' };

    const unlockStatus = this.getItemUnlockStatus(item);
    if (!unlockStatus.unlocked) {
      return { success: false, reason: `Item bloqueado! Requer ${unlockStatus.label}.` };
    }
    if (this.getGold() < item.price) {
      return { success: false, reason: `Moedas insuficientes (precisa de ${item.price}).` };
    }

    const target = item.inventoryTarget || (
      item.category === 'egg' || item.id.startsWith('egg_')
        ? 'eggs'
        : (item.category === 'dragon' ? 'dragons' : 'items')
    );

    if (target === 'eggs') {
      const inv = this.game.inventorySystem;
      if (!inv) return { success: false, reason: 'Inventário indisponível.' };
      const egg = {
        id: `${item.id}_${Date.now()}`,
        name: item.name,
        iconKey: inv.inferIconKey(item.id),
        speciesId: item.speciesId || item.id,
        dragonLevel: item.dragonLevel || 1,
        warmth: 0,
        maxWarmth: 100,
        desc: item.desc || 'Ovo adquirido no Empório do Cromos.'
      };
      inv.eggs.push(egg);
      inv.notify();
      this.setGold(this.getGold() - item.price);
      this.game.triggerAutoSave?.();
      return { success: true, inventoryTarget: 'eggs', message: `${item.name} guardado na aba Ovos da Mochila!` };
    }

    if (target === 'dragons') {
      const dm = this.game.dragonManager;
      if (!dm || typeof dm.adoptHatchedDragon !== 'function') {
        return { success: false, reason: 'Bolsa de Dragões indisponível.' };
      }
      const adoptRes = dm.adoptHatchedDragon(item.speciesId || item.id);
      if (adoptRes?.success === false) {
        return { success: false, reason: adoptRes.reason || 'Sua Bolsa de Dragões está cheia!' };
      }
      this.setGold(this.getGold() - item.price);
      this.game.triggerAutoSave?.();
      return { success: true, inventoryTarget: 'dragons', message: `${item.name} adicionado à Bolsa de Dragões!` };
    }

    const inv = this.game.inventorySystem;
    const addRes = inv?.addItem(item.id, item.count || 1, {
      assetId: item.assetId || item.id,
      name: item.name,
      category: item.category || 'misc',
      iconKey: inv?.inferIconKey(item.id),
      desc: item.desc
    });
    if (!addRes?.success) {
      return { success: false, reason: addRes?.reason || 'Sua mochila está cheia!' };
    }
    this.setGold(this.getGold() - item.price);
    this.game.triggerAutoSave?.();
    return {
      success: true,
      inventoryTarget: 'items',
      message: `+${item.count || 1} ${item.name} guardado na Mochila (Itens)!`
    };
  }

  isUnsellableItem(itemOrId) {
    const inv = this.game.inventorySystem;
    const item = typeof itemOrId === 'string'
      ? (inv?.getItems?.() || []).find(i => i.id === itemOrId) || { id: itemOrId }
      : itemOrId;
    if (!item) return true;
    if (inv?.isQuestItem?.(item)) return true;
    const id = String(item.id || item.tileId || '').toLowerCase();
    const name = String(item.name || '').toLowerCase();
    return (
      id === 'gold_coin' ||
      id === 'gold' ||
      id.includes('coin') ||
      id.includes('moeda') ||
      name.includes('moeda')
    );
  }

  sellInventoryItem(itemId, count = 1) {
    const inv = this.game.inventorySystem;
    if (!inv || !inv.hasItem(itemId, count)) {
      return { success: false, reason: 'Você não tem esse item na mochila.' };
    }
    if (this.isUnsellableItem(itemId)) {
      return { success: false, reason: 'Este item não pode ser vendido na loja!' };
    }
    const unitPrice = SELL_PRICE_MAP[itemId] || 8;
    const total = unitPrice * count;
    inv.removeItem(itemId, count);
    this.setGold(this.getGold() + total);
    this.game.triggerAutoSave?.();
    return { success: true, earned: total, message: `Vendido por +${total} Moedas da Ilha!` };
  }

  exportState() {
    this.ensureEquippedClothesOwned(this.game.player?.customAvatarConfig);
    return Array.from(this.ownedOutfits);
  }

  importState(list) {
    if (Array.isArray(list)) {
      this.ownedOutfits = new Set();
      for (const id of list) {
        if (!id) continue;
        this.ownedOutfits.add(id);
        this.ownedOutfits.add(normalizeTopId(id));
      }
    } else {
      this.ownedOutfits = new Set(ARCOS_STARTER_OUTFIT_IDS);
    }
    this.ensureEquippedClothesOwned(this.game.player?.customAvatarConfig);
  }

  getArcosPreviewLook(item) {
    const base = this.game.player?.customAvatarConfig?.arcos || defaultAdventurerLook;
    return playerLook({
      ...base,
      [item.arcosKey]: item.arcosIndex
    });
  }

  getCoinIconHtml(size = 15, color = 'currentColor') {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;display:inline-block;" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v10M15 9.5a2.5 2.5 0 0 0-5 0c0 3 5 2 5 5a2.5 2.5 0 0 1-5 0"></path></svg>`;
  }

  getInventoryPreviewHtml(item) {
    if (typeof this.game?.getInventoryItemVisual === 'function') {
      const visual = this.game.getInventoryItemVisual(item);
      if (visual) return visual;
    }
    if (item?.icon) {
      return `<img src="${item.icon}" alt="${item.name || item.id}" />`;
    }
    const meta = this.game?.assetLoader?.getTileMetadata?.(item?.id);
    const metaSrc = meta?.isAnimated && meta?.frames ? meta.frames[0] : meta?.src;
    if (metaSrc) {
      return `<img src="${metaSrc}" alt="${item?.name || item?.id}" />`;
    }
    return `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#8a7b66" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>`;
  }

  ensureDOM() {
    if (typeof document === 'undefined' || this.modalEl) return;
    const overlay = document.createElement('div');
    overlay.id = 'cromos-shop-modal';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:9600;display:none;align-items:center;justify-content:center;background:rgba(42,30,18,0.55);font-family:Nunito,Outfit,sans-serif;';
    overlay.innerHTML = `
      <style>
        #cromos-shop-modal .cc-preview-icon,
        #cromos-shop-modal .cromos-item-preview img,
        #cromos-shop-modal .cromos-item-preview svg { width: 100%; height: 100%; object-fit: contain; display: block; }
      </style>
      <div style="width:min(820px,94vw);max-height:88vh;background:#fdfbf7;border:4px solid #7a583e;border-radius:24px;box-shadow:0 12px 0 #5c3c26;display:flex;flex-direction:column;overflow:hidden;color:#794f27;">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:16px 22px;background:#f7f3df;border-bottom:2px solid #c4b89e;">
          <div>
            <h3 style="margin:0;font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:1.3rem;letter-spacing:-0.01em;color:#794f27;">Empório & Ateliê do Cromos</h3>
            <span id="cromos-shop-subtitle" style="font-size:0.84rem;color:#8a7b66;font-weight:700;">Roupas exclusivas para Personalizar Personagem, materiais e decoração</span>
          </div>
          <div style="display:flex;align-items:center;gap:12px;">
            <span id="cromos-shop-gold" style="background:#fef3c7;border:2px solid #f59e0b;border-radius:50px;padding:6px 14px;font-weight:800;color:#92400e;">0 Moedas</span>
            <button id="btn-close-cromos-shop" style="background:#ea580c;color:#fdfbf7;border:none;border-radius:50px;width:36px;height:36px;cursor:pointer;box-shadow:0 3px 0 #9a3412;display:flex;align-items:center;justify-content:center;" aria-label="Fechar Loja">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
        </div>
        <div id="cromos-shop-tabs" style="display:flex;gap:8px;padding:12px 20px;background:#f8f8f0;border-bottom:2px solid #e5dcc5;flex-wrap:wrap;align-items:center;"></div>
        <div id="cromos-shop-subbar" style="display:none;gap:8px;padding:10px 20px;background:#fdfbf7;border-bottom:1px solid #e5dcc5;flex-wrap:wrap;align-items:center;justify-content:space-between;"></div>
        <div id="cromos-shop-grid" style="padding:18px 20px;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px;"></div>
      </div>
    `;
    document.body.appendChild(overlay);
    this.modalEl = overlay;

    overlay.querySelector('#btn-close-cromos-shop')?.addEventListener('click', () => this.close());
    overlay.addEventListener('click', (e) => { if (e.target === overlay) this.close(); });
  }

  open(initialTab = 'outfits') {
    this.ensureDOM();
    if (!this.modalEl) return;
    this.activeTab = initialTab;
    this.render();
    this.modalEl.style.display = 'flex';
  }

  close() {
    if (this.modalEl) this.modalEl.style.display = 'none';
  }

  render() {
    if (!this.modalEl) return;
    const goldEl = this.modalEl.querySelector('#cromos-shop-gold');
    if (goldEl) {
      goldEl.style.display = 'inline-flex';
      goldEl.style.alignItems = 'center';
      goldEl.style.gap = '6px';
      goldEl.innerHTML = `${this.getCoinIconHtml(16, '#d97706')}<span>${this.getGold()} Moedas</span>`;
    }

    const tabs = [
      { id: 'outfits', label: 'Roupas' },
      { id: 'materials', label: 'Materiais' },
      { id: 'decor', label: 'Decoração' },
      { id: 'sell', label: 'Vender' }
    ];
    const tabsEl = this.modalEl.querySelector('#cromos-shop-tabs');
    tabsEl.innerHTML = tabs.map(t => `
      <button data-shop-tab="${t.id}" style="padding:8px 16px;border-radius:50px;border:2px solid ${t.id === this.activeTab ? '#0f8e83' : '#c4b89e'};background:${t.id === this.activeTab ? '#19c8b9' : '#fdfbf7'};color:${t.id === this.activeTab ? '#fdfbf7' : '#794f27'};font-weight:800;cursor:pointer;box-shadow:0 3px 0 ${t.id === this.activeTab ? '#0f8e83' : '#c4b89e'};">${t.label}</button>
    `).join('');
    tabsEl.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.shopTab;
        this.render();
      });
    });

    const subbarEl = this.modalEl.querySelector('#cromos-shop-subbar');
    const gridEl = this.modalEl.querySelector('#cromos-shop-grid');

    if (this.activeTab === 'outfits') {
      const topsCount = SHOP_CATALOG.outfits.filter(o => o.clothingSlot === 'top').length;
      const bottomsCount = SHOP_CATALOG.outfits.filter(o => o.clothingSlot === 'bottom').length;
      const shoesCount = SHOP_CATALOG.outfits.filter(o => o.clothingSlot === 'shoes').length;
      const filters = [
        { id: 'all', label: `Todas (${SHOP_CATALOG.outfits.length})` },
        { id: 'top', label: `Camisas (${topsCount})` },
        { id: 'bottom', label: `Calças & Shorts (${bottomsCount})` },
        { id: 'shoes', label: `Calçados (${shoesCount})` }
      ];
      subbarEl.style.display = 'flex';
      subbarEl.innerHTML = `
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${filters.map(f => `
            <button data-outfit-filter="${f.id}" style="padding:6px 14px;border-radius:50px;border:2px solid ${this.outfitFilter === f.id ? '#7a583e' : '#d6cbb5'};background:${this.outfitFilter === f.id ? '#7a583e' : '#f8f8f0'};color:${this.outfitFilter === f.id ? '#fdfbf7' : '#794f27'};font-size:0.82rem;font-weight:800;cursor:pointer;">${f.label}</button>
          `).join('')}
        </div>
        <span style="font-size:0.78rem;color:#8a7b66;font-weight:700;">Roupas compradas vão para Personalizar Personagem</span>
      `;
      subbarEl.querySelectorAll('[data-outfit-filter]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.outfitFilter = btn.dataset.outfitFilter;
          this.render();
        });
      });
    } else {
      subbarEl.style.display = 'none';
      subbarEl.innerHTML = '';
    }

    if (this.activeTab === 'sell') {
      const inv = this.game.inventorySystem;
      const items = (inv?.getItems() || []).filter(it => !this.isUnsellableItem(it));
      if (items.length === 0) {
        gridEl.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:#8a7b66;font-weight:700;">Sua mochila está vazia. Colete recursos usando os poderes dos dragões para vender aqui!</p>`;
        return;
      }
      gridEl.innerHTML = items.map(it => {
        const price = SELL_PRICE_MAP[it.id] || 8;
        const previewHtml = this.getInventoryPreviewHtml(it);
        return `
          <div style="background:#f8f8f0;border:2px solid #c4b89e;border-radius:18px;padding:12px;display:flex;flex-direction:column;gap:8px;">
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="cromos-item-preview" style="width:52px;height:52px;flex-shrink:0;background:#fdfbf7;border:2px solid #e5dcc5;border-radius:14px;display:flex;align-items:center;justify-content:center;overflow:hidden;padding:4px;">${previewHtml}</div>
              <div style="min-width:0;">
                <strong style="display:block;font-size:0.9rem;color:#794f27;line-height:1.25;">${it.name}</strong>
                <span style="display:inline-block;font-size:0.72rem;font-weight:800;padding:2px 8px;border-radius:50px;background:#f7f3df;color:#794f27;border:1px solid #c4b89e;">Qtd: x${it.count}</span>
              </div>
            </div>
            <span style="display:inline-flex;align-items:center;gap:4px;font-size:0.8rem;color:#8a7b66;font-weight:700;">Valor: +${this.getCoinIconHtml(14, '#d97706')} ${price} cada</span>
            <button data-sell-id="${it.id}" style="margin-top:auto;padding:8px 12px;border-radius:50px;border:none;background:#f59e0b;color:#fdfbf7;font-weight:800;cursor:pointer;box-shadow:0 3px 0 #b45309;display:inline-flex;align-items:center;justify-content:center;gap:5px;">Vender 1 (+${this.getCoinIconHtml(14, '#fdfbf7')} ${price})</button>
          </div>
        `;
      }).join('');
      gridEl.querySelectorAll('[data-sell-id]').forEach(btn => {
        btn.addEventListener('click', () => {
          const res = this.sellInventoryItem(btn.dataset.sellId, 1);
          this.game.showToast?.(res.message || res.reason);
          this.render();
        });
      });
      return;
    }

    const rawList = SHOP_CATALOG[this.activeTab] || [];
    const filteredList = this.activeTab === 'outfits' && this.outfitFilter !== 'all'
      ? rawList.filter(item => item.clothingSlot === this.outfitFilter)
      : rawList;
    const list = [...filteredList].sort((a, b) => {
      const aUnlocked = (this.activeTab === 'outfits' && this.ownedOutfits.has(a.id)) || this.getItemUnlockStatus(a).unlocked;
      const bUnlocked = (this.activeTab === 'outfits' && this.ownedOutfits.has(b.id)) || this.getItemUnlockStatus(b).unlocked;
      return Number(bUnlocked) - Number(aUnlocked);
    });

    const needsEmergencyRestore = this.activeTab === 'outfits' && this.game.player?.clothingState === 'undressed';
    const emergencyCard = needsEmergencyRestore ? `
      <div style="background:#fef9e7;border:2px solid #f59e0b;border-radius:18px;padding:12px;display:flex;flex-direction:column;gap:8px;box-shadow:0 4px 0 #e5c27a;">
        <div style="display:flex;align-items:center;gap:10px;">
          <div style="width:52px;height:52px;flex-shrink:0;background:#fdfbf7;border:2px solid #f59e0b;border-radius:14px;display:flex;align-items:center;justify-content:center;padding:4px;color:#b45309;">
            <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M20.38 3.46L16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"></path>
              <path d="M9 14l2 2 2-2 2 2"></path>
            </svg>
          </div>
          <div style="min-width:0;">
            <strong style="display:block;font-size:0.9rem;color:#794f27;line-height:1.25;">Roupa Básica Rasgada</strong>
            <span style="display:inline-block;font-size:0.7rem;font-weight:800;padding:2px 8px;border-radius:50px;background:#fef3c7;color:#92400e;border:1px solid #f59e0b;margin-top:2px;">Emergência • Grátis</span>
          </div>
        </div>
        <p style="margin:0;font-size:0.78rem;color:#725d42;line-height:1.35;">Roupa simples e rasgada cedida pelo Cromos para você voltar a explorar e falar com os moradores.</p>
        <button id="btn-cromos-free-restore" style="margin-top:auto;padding:8px 12px;border-radius:50px;border:none;background:#19c8b9;color:#fdfbf7;font-weight:800;cursor:pointer;box-shadow:0 3px 0 #0f8e83;">Vestir Grátis</button>
      </div>
    ` : '';

    gridEl.innerHTML = emergencyCard + list.map(item => {
      const isOutfit = this.activeTab === 'outfits';
      const price = isOutfit ? this.getEffectiveOutfitPrice(item) : item.price;
      const owned = isOutfit && this.ownedOutfits.has(item.id);
      const unlockStatus = owned ? { unlocked: true, label: '' } : this.getItemUnlockStatus(item);
      const isLocked = !unlockStatus.unlocked;
      const btnText = owned
        ? 'Em Personalizar'
        : isLocked
          ? `${this.getLockIconHtml(14, '#fdfbf7')} Requer ${unlockStatus.label}`
          : `Comprar (${this.getCoinIconHtml(14, '#fdfbf7')} ${price})`;
      const btnBg = owned ? '#7a583e' : (isLocked ? '#a89b87' : '#19c8b9');
      const btnShadow = owned ? '#5c3c26' : (isLocked ? '#8a7b66' : '#0f8e83');
      const previewHtml = isOutfit
        ? `<div class="cromos-item-preview" data-arcos-preview-id="${item.id}" style="width:52px;height:52px;flex-shrink:0;background:#fdfbf7;border:2px solid #e5dcc5;border-radius:14px;display:flex;align-items:center;justify-content:center;overflow:hidden;padding:4px;${isLocked ? 'filter:grayscale(0.65);opacity:0.7;' : ''}"></div>`
        : `<div style="width:46px;height:46px;flex-shrink:0;background:#fdfbf7;border:2px solid #e5dcc5;border-radius:14px;display:flex;align-items:center;justify-content:center;overflow:hidden;padding:4px;${isLocked ? 'filter:grayscale(0.65);opacity:0.7;' : ''}"><img src="${item.icon}" alt="${item.name}" style="width:100%;height:100%;object-fit:contain;" /></div>`;
      const slotLabel = item.clothingSlot === 'shoes'
        ? 'Calçado'
        : (item.clothingSlot === 'bottom' ? 'Calça / Shorts' : 'Camisa');
      const slotColors = item.clothingSlot === 'shoes'
        ? { bg: '#fef3c7', text: '#92400e', border: '#f59e0b' }
        : (item.clothingSlot === 'bottom'
          ? { bg: '#e6f9f6', text: '#0f8e83', border: '#19c8b9' }
          : { bg: '#f7f3df', text: '#794f27', border: '#c4b89e' });
      const slotBadge = isOutfit
        ? `<span style="display:inline-block;font-size:0.7rem;font-weight:800;padding:2px 8px;border-radius:50px;background:${slotColors.bg};color:${slotColors.text};border:1px solid ${slotColors.border};">${slotLabel}</span>`
        : '';
      const lockBadge = isLocked
        ? `<span style="display:inline-flex;align-items:center;gap:4px;font-size:0.7rem;font-weight:800;padding:2px 8px;border-radius:50px;background:#fef3c7;color:#92400e;border:1px solid #f59e0b;margin-top:4px;">${this.getLockIconHtml(11, '#92400e')} Desbloqueia: ${unlockStatus.label}</span>`
        : '';

      return `
        <div style="background:${isLocked ? '#f3efe4' : '#f8f8f0'};border:2px solid ${owned ? '#19c8b9' : (isLocked ? '#d6cbb5' : '#c4b89e')};border-radius:18px;padding:12px;display:flex;flex-direction:column;gap:8px;${isLocked ? 'opacity:0.86;' : ''}">
          <div style="display:flex;align-items:center;gap:10px;">
            ${previewHtml}
            <div style="min-width:0;">
              <strong style="display:block;font-size:0.9rem;color:#794f27;line-height:1.25;">${item.name}</strong>
              <div style="display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-top:2px;">
                ${slotBadge}
                ${lockBadge}
              </div>
            </div>
          </div>
          <p style="margin:0;font-size:0.78rem;color:#725d42;line-height:1.35;">${item.desc}</p>
          <button data-buy-id="${item.id}" ${isLocked ? 'disabled' : ''} style="margin-top:auto;padding:8px 12px;border-radius:50px;border:none;background:${btnBg};color:#fdfbf7;font-weight:800;cursor:${isLocked ? 'not-allowed' : 'pointer'};box-shadow:0 3px 0 ${btnShadow};display:inline-flex;align-items:center;justify-content:center;gap:5px;">${btnText}</button>
        </div>
      `;
    }).join('');

    if (this.activeTab === 'outfits') {
      const itemById = new Map(list.map(i => [i.id, i]));
      gridEl.querySelectorAll('[data-arcos-preview-id]').forEach(slotEl => {
        const item = itemById.get(slotEl.dataset.arcosPreviewId);
        if (!item || !item.arcosKey) return;
        showOptionIcon(slotEl, item.arcosKey, item.arcosIndex, this.getArcosPreviewLook(item), item.name);
      });
    }

    gridEl.querySelector('#btn-cromos-free-restore')?.addEventListener('click', () => {
      const res = this.restoreFreeEmergencyOutfit();
      this.game.showToast?.(res.message || res.reason);
      this.render();
    });

    gridEl.querySelectorAll('[data-buy-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = this.activeTab === 'outfits'
          ? this.buyOrEquipOutfit(btn.dataset.buyId)
          : this.buyItem(btn.dataset.buyId, this.activeTab);
        this.game.showToast?.(res.message || res.reason);
        if (!res.openedCustomizer) {
          this.render();
        }
      });
    });
  }
}

export default CromosShopModal;
