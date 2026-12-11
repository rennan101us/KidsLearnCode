/**
 * CromosShopModal.js - Empório & Ateliê do Cromos (Takuna - Ilha Lua)
 * Modal no padrão visual Animal Island UI (sem emojis, apenas SVGs limpos).
 * 4 Abas: Roupas & Trajes Climáticos, Materiais & Dragões, Decoração, Vender Recursos.
 * Inclui proteção anti-softlock (Camiseta Reserva da Vila gratuita se sem roupa e sem moedas).
 */

export const SHOP_CATALOG = {
  outfits: [
    { id: 'top_tee', name: 'Camiseta Reserva da Vila', price: 25, freeWhenUndressedAndBroke: true, icon: 'assets/ilha-lua/icones/velvet.svg', desc: 'Camiseta confortável da Ilha Lua. Restaura sua roupa imediatamente.' },
    { id: 'top_sweater', name: 'Suéter Aconchegante', price: 60, icon: 'assets/ilha-lua/icones/silk_thread.svg', desc: 'Suéter macio tecido pelo Cromos.' },
    { id: 'top_cupcake_dress', name: 'Vestido Festivo da Ilha', price: 85, icon: 'assets/ilha-lua/icones/velvet.svg', desc: 'Traje colorido de celebração da vila.' },
    { id: 'top_climate_polar', name: 'Casaco Polar (Ilha Glacial)', price: 140, icon: 'assets/ilha-lua/icones/top_climate_polar.svg', desc: 'Protege contra nevascas na Ilha Glacial (remove lentidão do frio).' },
    { id: 'top_climate_volcanic', name: 'Capa Ignífuga (Ilha Vulcânica)', price: 180, icon: 'assets/ilha-lua/icones/top_climate_volcanic.svg', desc: 'Protege contra o calor extremo na Forja de Magma.' },
    { id: 'top_climate_storm', name: 'Capa Corta-Vento (Tempestade)', price: 220, icon: 'assets/ilha-lua/icones/top_climate_storm.svg', desc: 'Estabiliza o passo sob ventos e chuvas da Ilha da Tempestade.' },
    { id: 'top_climate_lunar', name: 'Manto Lunar de Astra', price: 320, icon: 'assets/ilha-lua/icones/top_climate_lunar.svg', desc: 'Traje cerimonial tecido com fios estelares do Santuário Lunar.' }
  ],
  materials: [
    { id: 'wood_log', name: 'Tora de Madeira', price: 12, count: 2, category: 'resource', icon: 'assets/ilha-lua/icones/wood_log.svg', desc: 'Madeira firme para receitas da Bancada DIY.' },
    { id: 'iron_ore', name: 'Minério de Ferro', price: 18, count: 2, category: 'resource', icon: 'assets/ilha-lua/icones/iron_ore.svg', desc: 'Ferro bruto para peças da forja do Brutus.' },
    { id: 'soft_hay', name: 'Palha Macia', price: 10, count: 2, category: 'resource', icon: 'assets/ilha-lua/icones/soft_hay.svg', desc: 'Palha seca para camas, ninhos e frutas.' },
    { id: 'leather', name: 'Couro Curtido', price: 22, count: 2, category: 'resource', icon: 'assets/ilha-lua/icones/leather.svg', desc: 'Couro resistente para tendas e selas.' },
    { id: 'fire_stone', name: 'Pedra de Fogo', price: 45, count: 1, category: 'resource', icon: 'assets/ilha-lua/icones/fire_stone.svg', desc: 'Brasa mineral rara para braseiros e aquecedores.' },
    { id: 'item_energy_berry', name: 'Fruta Energética', price: 30, count: 1, category: 'nature', icon: 'assets/ilha-lua/icones/item_energy_berry.svg', desc: 'Revigora a energia do seu dragão em campo.' },
    { id: 'item_portable_warmer', name: 'Aquecedor Portátil de Metal', price: 65, count: 1, category: 'dragons', icon: 'assets/ilha-lua/icones/item_portable_warmer.svg', desc: 'Reaquece rapidamente ovos protetores após batalhas.' }
  ],
  decor: [
    { id: 'struct_lantern_post', name: 'Poste de Iluminação Medieval', price: 75, count: 1, category: 'structures', icon: 'assets/ilha-lua/icones/struct_lantern_post.svg', desc: 'Ilumina trilhas e praças da Ilha Lua à noite.' },
    { id: 'struct_water_well', name: 'Poço de Pedra da Vila', price: 110, count: 1, category: 'structures', icon: 'assets/ilha-lua/icones/struct_water_well.svg', desc: 'Decoração clássica para o centro da sua ilha.' },
    { id: 'prop_bed_canopy', name: 'Cama Real com Dossel', price: 150, count: 1, category: 'furniture', icon: 'assets/ilha-lua/icones/prop_bed_canopy.svg', desc: 'Cama nobre para o interior da sua casa.' }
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
    this.ownedOutfits = new Set(['top_tee']);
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

  getEffectiveOutfitPrice(item) {
    const isUndressed = this.game.player?.clothingState === 'undressed';
    if (item.freeWhenUndressedAndBroke && isUndressed && this.getGold() < item.price) {
      return 0;
    }
    return item.price;
  }

  buyOrEquipOutfit(outfitId) {
    const item = SHOP_CATALOG.outfits.find(o => o.id === outfitId);
    if (!item) return { success: false, reason: 'Traje não encontrado.' };

    const alreadyOwned = this.ownedOutfits.has(outfitId);
    const needsReplacement = this.game.player?.clothingState !== 'intact';
    const price = (alreadyOwned && !needsReplacement) ? 0 : this.getEffectiveOutfitPrice(item);

    if (this.getGold() < price) {
      return { success: false, reason: `Você precisa de ${price} Moedas da Ilha.` };
    }

    if (price > 0) this.setGold(this.getGold() - price);
    this.ownedOutfits.add(outfitId);

    if (this.game.player) {
      if (this.game.player.customAvatarConfig) {
        this.game.player.customAvatarConfig.topStyle = outfitId;
      }
      this.game.player.restoreClothing?.();
      this.game.player.spawnCraftPoof?.();
    }

    this.game.triggerAutoSave?.();
    return {
      success: true,
      price,
      message: price === 0
        ? `${item.name} equipado! Você está bem vestido novamente.`
        : `${item.name} comprado e equipado (-${price} Moedas)!`
    };
  }

  buyItem(itemId, tab = 'materials') {
    const list = SHOP_CATALOG[tab] || [];
    const item = list.find(i => i.id === itemId);
    if (!item) return { success: false, reason: 'Item não encontrado.' };
    if (this.getGold() < item.price) {
      return { success: false, reason: `Moedas insuficientes (precisa de ${item.price}).` };
    }
    const addRes = this.game.inventorySystem?.addItem(item.id, item.count || 1, {
      name: item.name,
      category: item.category || 'misc',
      desc: item.desc
    });
    if (!addRes?.success) {
      return { success: false, reason: addRes?.reason || 'Sua mochila está cheia!' };
    }
    this.setGold(this.getGold() - item.price);
    this.game.triggerAutoSave?.();
    return { success: true, message: `+${item.count || 1} ${item.name} guardado na Mochila!` };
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
    return Array.from(this.ownedOutfits);
  }

  importState(list) {
    this.ownedOutfits = new Set(['top_tee']);
    if (Array.isArray(list)) {
      for (const id of list) this.ownedOutfits.add(id);
    }
  }

  ensureDOM() {
    if (typeof document === 'undefined' || this.modalEl) return;
    const overlay = document.createElement('div');
    overlay.id = 'cromos-shop-modal';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:9600;display:none;align-items:center;justify-content:center;background:rgba(42,30,18,0.55);font-family:Nunito,Outfit,sans-serif;';
    overlay.innerHTML = `
      <div style="width:min(760px,94vw);max-height:86vh;background:#fdfbf7;border:4px solid #7a583e;border-radius:24px;box-shadow:0 12px 0 #5c3c26;display:flex;flex-direction:column;overflow:hidden;color:#794f27;">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:16px 22px;background:#f7f3df;border-bottom:2px solid #c4b89e;">
          <div>
            <h3 style="margin:0;font-family:Cinzel,serif;font-size:1.25rem;color:#794f27;">Empório & Ateliê do Cromos</h3>
            <span id="cromos-shop-subtitle" style="font-size:0.84rem;color:#8a7b66;font-weight:700;">Roupas, trajes climáticos e materiais da Ilha Lua</span>
          </div>
          <div style="display:flex;align-items:center;gap:12px;">
            <span id="cromos-shop-gold" style="background:#fef3c7;border:2px solid #f59e0b;border-radius:50px;padding:6px 14px;font-weight:800;color:#92400e;">0 Moedas</span>
            <button id="btn-close-cromos-shop" style="background:#ea580c;color:#fdfbf7;border:none;border-radius:50px;width:36px;height:36px;cursor:pointer;box-shadow:0 3px 0 #9a3412;display:flex;align-items:center;justify-content:center;" aria-label="Fechar Loja">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
        </div>
        <div id="cromos-shop-tabs" style="display:flex;gap:8px;padding:12px 20px;background:#f8f8f0;border-bottom:2px solid #e5dcc5;flex-wrap:wrap;"></div>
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
      { id: 'outfits', label: 'Roupas & Clima' },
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

    const gridEl = this.modalEl.querySelector('#cromos-shop-grid');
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

    const list = SHOP_CATALOG[this.activeTab] || [];
    gridEl.innerHTML = list.map(item => {
      const isOutfit = this.activeTab === 'outfits';
      const price = isOutfit ? this.getEffectiveOutfitPrice(item) : item.price;
      const owned = isOutfit && this.ownedOutfits.has(item.id) && this.game.player?.clothingState === 'intact';
      const btnText = owned ? 'Equipar' : (price === 0 ? 'Pegar Grátis' : `Comprar (${price})`);
      return `
        <div style="background:#f8f8f0;border:2px solid #c4b89e;border-radius:18px;padding:12px;display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <img src="${item.icon}" alt="${item.name}" style="width:42px;height:42px;object-fit:contain;" />
            <strong style="font-size:0.92rem;color:#794f27;">${item.name}</strong>
          </div>
          <p style="margin:0;font-size:0.78rem;color:#725d42;line-height:1.35;">${item.desc}</p>
          <button data-buy-id="${item.id}" style="margin-top:auto;padding:8px 12px;border-radius:50px;border:none;background:#19c8b9;color:#fdfbf7;font-weight:800;cursor:pointer;box-shadow:0 3px 0 #0f8e83;">${btnText}</button>
        </div>
      `;
    }).join('');

    gridEl.querySelectorAll('[data-buy-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = this.activeTab === 'outfits'
          ? this.buyOrEquipOutfit(btn.dataset.buyId)
          : this.buyItem(btn.dataset.buyId, this.activeTab);
        this.game.showToast?.(res.message || res.reason);
        this.render();
      });
    });
  }
}

export default CromosShopModal;
