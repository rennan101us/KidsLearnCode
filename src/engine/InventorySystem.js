/**
 * InventorySystem - Sistema de Bolsa e Bolsos estilo Animal Crossing (20 Slots)
 * Totalmente livre de emojis, utilizando metadados de ícones vetoriais SVG e controle de bolsos.
 */

export class InventorySystem {
  constructor() {
    this.maxSlots = Infinity; // Mochila infinita: cresce automaticamente conforme o jogador coleta itens

    // Início 100% zerado: tudo é conquistado durante o Ato 1 e coletado via poderes dos dragões.
    this.items = [];
    this.eggs = [];

    this.listeners = [];
  }

  isQuestItem(item) {
    if (!item) return false;
    if (item.isQuestItem === true || item.category === 'quest') return true;
    const id = String(item.id || item.tileId || '').toLowerCase();
    return (
      id.startsWith('crystal_') ||
      id.includes('quest_') ||
      id.includes('_key') ||
      id.includes('relic') ||
      id.includes('passport') ||
      id.includes('pass_ferry')
    );
  }

  getItems() {
    return this.items;
  }

  getQuestItems() {
    return this.items.filter(it => this.isQuestItem(it));
  }

  getRegularItems() {
    return this.items.filter(it => !this.isQuestItem(it));
  }

  getPocketSlots(minSlots = 20) {
    const regular = this.getRegularItems();
    const slots = [];
    const totalSlots = Math.max(minSlots, Math.ceil(Math.max(1, regular.length + 1) / 5) * 5);
    for (let i = 0; i < totalSlots; i++) {
      slots.push(regular[i] || null);
    }
    return slots;
  }

  getEggs() {
    return this.eggs;
  }

  getStackKey(itemId, metadata = {}) {
    const raw = (metadata.assetId || metadata.tileId || itemId || '').toString().trim().toLowerCase();
    // Remove sufixos numéricos/timestamps de instância (ex: crate_1733142000 -> crate)
    return raw.replace(/[_-]\d{10,}$/, '');
  }

  consolidateStacks() {
    const merged = [];
    const byKey = new Map();
    for (const item of this.items) {
      if (!item) continue;
      const key = this.getStackKey(item.id, item);
      const existing = byKey.get(key);
      if (existing) {
        existing.count = (existing.count || 1) + (item.count || 1);
      } else {
        const clone = { ...item, count: item.count || 1 };
        byKey.set(key, clone);
        merged.push(clone);
      }
    }
    this.items = merged;
  }

  getSlotIndexForItem(itemId, metadata = {}) {
    const stackKey = this.getStackKey(itemId, metadata);
    return this.items.findIndex(i =>
      i && (
        i.id === itemId ||
        this.getStackKey(i.id, i) === stackKey ||
        (metadata.name && i.name === metadata.name && i.category === (metadata.category || i.category))
      )
    );
  }

  isAstraEntry(entryOrId, metadata = {}) {
    const ids = [
      typeof entryOrId === 'string' ? entryOrId : entryOrId?.id,
      entryOrId?.assetId,
      entryOrId?.tileId,
      entryOrId?.speciesId,
      metadata?.assetId,
      metadata?.tileId,
      metadata?.speciesId
    ].filter(Boolean).map(v => String(v).toLowerCase());
    return ids.some(id =>
      id === 'dragon_mythic_lua' ||
      id === 'item_dragon_egg_lunar' ||
      id.includes('dragon_mythic_lua')
    );
  }

  addItem(itemId, count = 1, metadata = {}) {
    if (this.isAstraEntry(itemId, metadata)) {
      return { success: false, blocked: true, reason: 'Astra pertence à aba Dragões da Mochila!', slotIndex: -1, isNew: false, addedCount: 0 };
    }
    const safeCount = Math.max(1, Number(count) || 1);
    const existingIdx = this.getSlotIndexForItem(itemId, metadata);
    let slotIndex = existingIdx;
    let isNew = false;
    let previousCount = 0;
    let targetItem = null;

    if (existingIdx !== -1) {
      targetItem = this.items[existingIdx];
      previousCount = targetItem.count || 1;
      targetItem.count = previousCount + safeCount;
    } else {
      if (this.items.length >= this.maxSlots) {
        return { success: false, reason: 'Sua bolsa está cheia!', slotIndex: -1, isNew: false, addedCount: 0 };
      }
      targetItem = {
        id: itemId,
        assetId: metadata.assetId || metadata.tileId || itemId,
        name: metadata.name || itemId,
        iconKey: metadata.iconKey || this.inferIconKey(itemId),
        count: safeCount,
        category: metadata.category || 'misc',
        desc: metadata.desc || 'Item fabricado ou coletado na ilha.'
      };
      this.items.push(targetItem);
      slotIndex = this.items.length - 1;
      isNew = true;
    }

    this.notify();
    return {
      success: true,
      item: targetItem,
      slotIndex,
      isNew,
      addedCount: safeCount,
      previousCount
    };
  }

  inferIconKey(itemId) {
    if (itemId.startsWith('prop_chair') || itemId.startsWith('prop_table') || itemId.startsWith('prop_bed') || itemId.startsWith('prop_tent') || itemId.startsWith('prop_house')) return 'furniture';
    if (itemId.startsWith('struct_fence') || itemId.startsWith('struct_bridge') || itemId.startsWith('struct_gate') || itemId.startsWith('struct_lantern') || itemId.startsWith('struct_well')) return 'structure';
    if (itemId.startsWith('tile_ground')) return 'tile';
    if (itemId.startsWith('egg_') || itemId.startsWith('dragon_egg')) return 'egg_solar';
    if (itemId.includes('seed')) return 'seed';
    if (itemId.includes('fish') || itemId.includes('bass')) return 'fish';
    if (itemId.includes('flower')) return 'flower';
    if (itemId.includes('wood')) return 'wood';
    if (itemId.includes('ore') || itemId.includes('iron')) return 'iron_ore';
    if (itemId.includes('stone') || itemId.includes('rock')) return 'stone';
    return 'package';
  }

  removeItem(itemId, count = 1) {
    const idx = this.items.findIndex(i => i.id === itemId);
    if (idx !== -1) {
      const item = this.items[idx];
      if (item.count <= count) {
        this.items.splice(idx, 1);
      } else {
        item.count -= count;
      }
      this.notify();
      return true;
    }
    return false;
  }

  getItemCount(itemId) {
    const item = this.items.find(i => i.id === itemId);
    return item ? (item.count || 0) : 0;
  }

  hasItem(itemId, count = 1) {
    const item = this.items.find(i => i.id === itemId);
    return item ? item.count >= count : false;
  }

  warmEgg(eggId, amount = 25) {
    const egg = this.eggs.find(e => e.id === eggId);
    if (!egg) return { success: false, reason: 'Ovo não encontrado.' };

    egg.warmth = Math.min(egg.maxWarmth, egg.warmth + amount);
    this.notify();

    if (egg.warmth >= egg.maxWarmth) {
      return { success: true, hatched: true, egg };
    }
    return { success: true, hatched: false, warmth: egg.warmth };
  }

  removeEgg(eggId) {
    this.eggs = this.eggs.filter(e => e.id !== eggId);
    this.notify();
  }

  addEggFromDragon(dragon) {
    if (!dragon || dragon.id === 'dragon_mythic_lua') return null;
    let iconKey = 'egg_solar';
    if (dragon.element?.includes('Gelo') || dragon.element?.includes('Água') || dragon.id?.includes('water') || dragon.id?.includes('frost')) {
      iconKey = 'egg_frost';
    } else if (dragon.element?.includes('Fogo') || dragon.id?.includes('fire') || dragon.id?.includes('ignis')) {
      iconKey = 'egg_solar';
    } else if (dragon.element?.includes('Terra') || dragon.id?.includes('land') || dragon.id?.includes('boulder')) {
      iconKey = 'egg_solar';
    }

    const egg = {
      id: `egg_${dragon.id}_${Date.now()}`,
      name: `Ovo de ${dragon.name.split(',')[0]}`,
      iconKey,
      speciesId: dragon.id,
      dragonLevel: dragon.level || 1,
      warmth: 0,
      maxWarmth: 100,
      desc: `Ovo místico de ${dragon.name}. O dragão descansou após a batalha e retornou à forma de ovo. Aqueça-o no ninho para chocá-lo novamente!`
    };

    this.eggs.push(egg);
    this.notify();
    return egg;
  }

  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  notify() {
    this.listeners.forEach(fn => fn(this));
  }
}

