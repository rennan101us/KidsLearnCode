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
  CROMOS_SHOP_TOPS,
  CROMOS_SHOP_BOTTOMS,
  getTopSvg,
  getBottomSvg,
  normalizeTopId
} from './CharacterCreatorAssets.js';

const TOP_PRICE_BY_BASE = {
  top_tee: 35,
  top_sleeveless: 40,
  top_crop_top: 45,
  top_long_sleeve: 55,
  top_sweater: 65,
  top_puffy_sleeve: 75,
  top_cupcake_dress: 90
};

const BOTTOM_PRICE_BY_ID = {
  shorts_esporte: 40,
  shorts_praia: 40,
  skinny_jeans: 55,
  wide_leg: 60,
  calca_jogger: 60,
  saia_longa: 65
};

const SHOP_CLOTHING_ITEMS = [
  ...CROMOS_SHOP_TOPS.map(top => ({
    id: top.id,
    baseId: top.baseId,
    name: top.name,
    price: TOP_PRICE_BY_BASE[top.baseId] || 50,
    clothingSlot: 'top',
    desc: `${top.desc}. Vai para Personalizar Personagem.`
  })),
  ...CROMOS_SHOP_BOTTOMS.map(bottom => ({
    id: bottom.id,
    name: bottom.name,
    price: BOTTOM_PRICE_BY_ID[bottom.id] || 50,
    clothingSlot: 'bottom',
    desc: `${bottom.desc}. Vai para Personalizar Personagem.`
  }))
];

export const SHOP_CATALOG = {
  outfits: SHOP_CLOTHING_ITEMS,
  materials: [
    { id: 'wood_log', name: 'Tora de Madeira', price: 12, count: 2, category: 'resource', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/wood_log.svg', desc: 'Madeira firme para receitas da Bancada DIY.' },
    { id: 'iron_ore', name: 'Minério de Ferro', price: 18, count: 2, category: 'resource', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/iron_ore.svg', desc: 'Ferro bruto para peças da forja do Brutus.' },
    { id: 'soft_hay', name: 'Palha Macia', price: 10, count: 2, category: 'resource', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/soft_hay.svg', desc: 'Palha seca para camas, ninhos e frutas.' },
    { id: 'leather', name: 'Couro Curtido', price: 22, count: 2, category: 'resource', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/leather.svg', desc: 'Couro resistente para tendas e selas.' },
    { id: 'fire_stone', name: 'Pedra de Fogo', price: 45, count: 1, category: 'resource', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/fire_stone.svg', desc: 'Brasa mineral rara para braseiros e aquecedores.' },
    { id: 'item_energy_berry', name: 'Fruta Energética', price: 30, count: 1, category: 'nature', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/item_energy_berry.svg', desc: 'Revigora a energia do seu dragão em campo.' },
    { id: 'item_portable_warmer', name: 'Aquecedor Portátil de Metal', price: 65, count: 1, category: 'dragons', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/item_portable_warmer.svg', desc: 'Reaquece rapidamente ovos protetores após batalhas.' }
  ],
  decor: [
    { id: 'struct_lantern_post', name: 'Poste de Iluminação Medieval', price: 75, count: 1, category: 'structure', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/struct_lantern_post.svg', desc: 'Ilumina trilhas e praças da Ilha Lua à noite.' },
    { id: 'struct_water_well', name: 'Poço de Pedra da Vila', price: 110, count: 1, category: 'structure', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/struct_water_well.svg', desc: 'Decoração clássica para o centro da sua ilha.' },
    { id: 'struct_stone_fountain', name: 'Fonte de Pedra da Praça', price: 180, count: 1, category: 'structure', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/struct_stone_fountain.svg', desc: 'Fonte esculpida com água cristalina para a praça.' },
    { id: 'struct_floral_arch', name: 'Arco Floral de Jardim', price: 125, count: 1, category: 'structure', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/struct_floral_arch.svg', desc: 'Arco de madeira com trepadeiras e flores para entradas.' },
    { id: 'prop_bed_canopy', name: 'Cama Real com Dossel', price: 150, count: 1, category: 'furniture', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/prop_bed_canopy.svg', desc: 'Cama nobre para o interior da sua casa.' },
    { id: 'prop_cozy_sofa', name: 'Sofá Aconchegante', price: 140, count: 1, category: 'furniture', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/prop_cozy_sofa.svg', desc: 'Sofá macio com almofadas coloridas para a sala.' },
    { id: 'prop_round_rug', name: 'Tapete Redondo Aconchegante', price: 85, count: 1, category: 'furniture', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/prop_round_rug.svg', desc: 'Tapete tecido artesanal para aquecer o piso da casa.' },
    { id: 'prop_bookshelf_wood', name: 'Estante de Livros', price: 120, count: 1, category: 'furniture', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/prop_bookshelf_wood.svg', desc: 'Estante de carvalho repleta de grimórios de Lua.' },
    { id: 'prop_wardrobe_wood', name: 'Guarda-Roupas de Carvalho', price: 135, count: 1, category: 'furniture', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/prop_wardrobe_wood.svg', desc: 'Armário com espelho para guardar seus visuais.' },
    { id: 'prop_table_lamp', name: 'Abajur de Mesa Aconchegante', price: 65, count: 1, category: 'furniture', inventoryTarget: 'items', icon: 'assets/ilha-lua/icones/prop_table_lamp.svg', desc: 'Criado-mudo com abajur que ilumina a casa à noite.' }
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
  item_energy_berry: 12
};

export class CromosShopModal {
  constructor(game) {
    this.game = game;
    this.activeTab = 'outfits';
    this.outfitFilter = 'all'; // 'all' | 'top' | 'bottom'
    this.ownedOutfits = new Set(STARTER_CLOTHING_IDS);
    this.modalEl = null;
  }

  getGold() {
    return this.game.blocklySystem?.playerGold || 0;
  }

  setGold(value) {
    if (this.game.blocklySystem) {
      this.game.blocklySystem.playerGold = Math.max(0, Math.round(value));
    }
    this.game.updateGlobalWalletPills?.();
  }

  ensureEquippedClothesOwned(avatarConfig) {
    if (!avatarConfig) return;
    if (avatarConfig.topStyle) {
      this.ownedOutfits.add(normalizeTopId(avatarConfig.topStyle));
    }
    if (avatarConfig.bottomStyle) {
      this.ownedOutfits.add(avatarConfig.bottomStyle);
    }
  }

  getOwnedClothes() {
    this.ensureEquippedClothesOwned(this.game.player?.customAvatarConfig);
    return this.ownedOutfits;
  }

  restoreFreeEmergencyOutfit() {
    if (!this.game.player) return { success: false, reason: 'Jogador indisponível.' };
    this.game.player.restoreClothing?.();
    this.game.player.spawnCraftPoof?.();
    this.game.triggerAutoSave?.();
    return {
      success: true,
      price: 0,
      message: 'Sua roupa foi restaurada gratuitamente pelo Cromos!'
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
      const targetCategory = item.clothingSlot === 'bottom' ? 'bottom' : 'top';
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

  sellInventoryItem(itemId, count = 1) {
    const inv = this.game.inventorySystem;
    if (!inv || !inv.hasItem(itemId, count)) {
      return { success: false, reason: 'Você não tem esse item na mochila.' };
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
    this.ownedOutfits = new Set(STARTER_CLOTHING_IDS);
    if (Array.isArray(list)) {
      for (const id of list) {
        if (!id) continue;
        this.ownedOutfits.add(id);
        this.ownedOutfits.add(normalizeTopId(id));
      }
    }
    this.ensureEquippedClothesOwned(this.game.player?.customAvatarConfig);
  }

  getClothingPreviewHtml(item) {
    if (item.clothingSlot === 'bottom') {
      const color = this.game.player?.customAvatarConfig?.bottomColor || '#2563eb';
      return getBottomSvg(item.id, color);
    }
    return getTopSvg(item.id);
  }

  ensureDOM() {
    if (typeof document === 'undefined' || this.modalEl) return;
    const overlay = document.createElement('div');
    overlay.id = 'cromos-shop-modal';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:9600;display:none;align-items:center;justify-content:center;background:rgba(42,30,18,0.55);font-family:Nunito,Outfit,sans-serif;';
    overlay.innerHTML = `
      <style>
        #cromos-shop-modal .cc-preview-icon { width: 100%; height: 100%; object-fit: contain; display: block; }
      </style>
      <div style="width:min(820px,94vw);max-height:88vh;background:#fdfbf7;border:4px solid #7a583e;border-radius:24px;box-shadow:0 12px 0 #5c3c26;display:flex;flex-direction:column;overflow:hidden;color:#794f27;">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:16px 22px;background:#f7f3df;border-bottom:2px solid #c4b89e;">
          <div>
            <h3 style="margin:0;font-family:Cinzel,serif;font-size:1.25rem;color:#794f27;">Empório & Ateliê do Cromos</h3>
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
    if (goldEl) goldEl.textContent = `${this.getGold()} Moedas`;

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
      const filters = [
        { id: 'all', label: `Todas (${SHOP_CATALOG.outfits.length})` },
        { id: 'top', label: `Camisas (${topsCount})` },
        { id: 'bottom', label: `Calças & Shorts (${bottomsCount})` }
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
      const items = this.game.inventorySystem?.getItems() || [];
      if (items.length === 0) {
        gridEl.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:#8a7b66;font-weight:700;">Sua mochila está vazia. Colete recursos usando os poderes dos dragões para vender aqui!</p>`;
        return;
      }
      gridEl.innerHTML = items.map(it => {
        const price = SELL_PRICE_MAP[it.id] || 8;
        return `
          <div style="background:#f8f8f0;border:2px solid #c4b89e;border-radius:18px;padding:12px;display:flex;flex-direction:column;gap:8px;">
            <strong style="color:#794f27;">${it.name} (x${it.count})</strong>
            <span style="font-size:0.8rem;color:#8a7b66;">Valor: +${price} Moedas cada</span>
            <button data-sell-id="${it.id}" style="margin-top:auto;padding:8px 12px;border-radius:50px;border:none;background:#f59e0b;color:#fdfbf7;font-weight:800;cursor:pointer;box-shadow:0 3px 0 #b45309;">Vender 1 (+${price})</button>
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
    const list = this.activeTab === 'outfits' && this.outfitFilter !== 'all'
      ? rawList.filter(item => item.clothingSlot === this.outfitFilter)
      : rawList;

    const needsEmergencyRestore = this.activeTab === 'outfits' && this.game.player?.clothingState === 'undressed';
    const emergencyBanner = needsEmergencyRestore ? `
      <div style="grid-column:1/-1;background:#fef3c7;border:2px solid #f59e0b;border-radius:18px;padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <div style="font-size:0.86rem;color:#794f27;font-weight:700;">Sua roupa rasgou na aventura! Cromos pode costurar sua roupa atual de graça.</div>
        <button id="btn-cromos-free-restore" style="padding:8px 16px;border-radius:50px;border:none;background:#19c8b9;color:#fdfbf7;font-weight:800;cursor:pointer;box-shadow:0 3px 0 #0f8e83;">Restaurar Roupa (Grátis)</button>
      </div>
    ` : '';

    gridEl.innerHTML = emergencyBanner + list.map(item => {
      const isOutfit = this.activeTab === 'outfits';
      const price = isOutfit ? this.getEffectiveOutfitPrice(item) : item.price;
      const owned = isOutfit && this.ownedOutfits.has(item.id);
      const btnText = owned ? 'Em Personalizar' : `Comprar (${price})`;
      const btnBg = owned ? '#7a583e' : '#19c8b9';
      const btnShadow = owned ? '#5c3c26' : '#0f8e83';
      const previewHtml = isOutfit
        ? `<div style="width:52px;height:52px;flex-shrink:0;background:#fdfbf7;border:2px solid #e5dcc5;border-radius:14px;display:flex;align-items:center;justify-content:center;overflow:hidden;padding:4px;">${this.getClothingPreviewHtml(item)}</div>`
        : `<img src="${item.icon}" alt="${item.name}" style="width:42px;height:42px;object-fit:contain;flex-shrink:0;" />`;
      const slotBadge = isOutfit
        ? `<span style="display:inline-block;font-size:0.7rem;font-weight:800;padding:2px 8px;border-radius:50px;background:${item.clothingSlot === 'bottom' ? '#e6f9f6' : '#f7f3df'};color:${item.clothingSlot === 'bottom' ? '#0f8e83' : '#794f27'};border:1px solid ${item.clothingSlot === 'bottom' ? '#19c8b9' : '#c4b89e'};">${item.clothingSlot === 'bottom' ? 'Calça / Shorts' : 'Camisa'}</span>`
        : '';

      return `
        <div style="background:#f8f8f0;border:2px solid ${owned ? '#19c8b9' : '#c4b89e'};border-radius:18px;padding:12px;display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;align-items:center;gap:10px;">
            ${previewHtml}
            <div style="min-width:0;">
              <strong style="display:block;font-size:0.9rem;color:#794f27;line-height:1.25;">${item.name}</strong>
              ${slotBadge}
            </div>
          </div>
          <p style="margin:0;font-size:0.78rem;color:#725d42;line-height:1.35;">${item.desc}</p>
          <button data-buy-id="${item.id}" style="margin-top:auto;padding:8px 12px;border-radius:50px;border:none;background:${btnBg};color:#fdfbf7;font-weight:800;cursor:pointer;box-shadow:0 3px 0 ${btnShadow};">${btnText}</button>
        </div>
      `;
    }).join('');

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
