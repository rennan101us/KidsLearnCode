// Crafting System (Workbench interaction, recipes, poof cloud particles)

export const CRAFTING_MATERIAL_NAMES = {
  wood_log: 'Tora',
  wood_pine: 'Madeira de Pinheiro',
  iron_ore: 'Minério de ferro',
  soft_hay: 'Palha',
  fire_stone: 'Pedra de fogo',
  leather: 'Couro',
  bronze_buckle: 'Fivela de bronze'
};

export class CraftingSystem {
  constructor(inventorySystem) {
    // Fonte única de materiais: o mesmo InventorySystem usado pela Mochila.
    this.inventorySystem = inventorySystem;
    this.unlockedRecipeIds = new Set([
      'prop_wood_stump',
      'prop_park_bench',
      'prop_mailbox_wood',
      'prop_garden_planter',
      'prop_dining_table',
      'prop_fireplace_lit',
      'prop_indoor_plant',
      'prop_kitchen_stove'
    ]);

    this.recipes = [
      // 1. Mobílias & Habitação (Bambu)
      {
        id: 'prop_wood_stump',
        assetId: 'prop_wood_stump',
        name: 'Cepo de Madeira',
        category: 'furniture',
        materials: [{ item: 'wood_log', count: 2 }],
        description: 'Cepo de madeira para decorar a ilha.'
      },
      {
        id: 'prop_chair_wood',
        assetId: 'prop_chair_wood',
        name: 'Cadeira de Madeira Rústica',
        category: 'furniture',
        materials: [{ item: 'wood_log', count: 3 }],
        description: 'Móvel confortável de carvalho para descansar o avatar.'
      },
      {
        id: 'prop_table_crafting',
        assetId: 'prop_table_crafting',
        name: 'Mesa de Trabalho / Estudos',
        category: 'furniture',
        materials: [{ item: 'wood_log', count: 5 }],
        description: 'Mesa robusta de estudos com espaço para mapas e pergaminhos.'
      },
      {
        id: 'prop_bed_straw',
        assetId: 'prop_bed_straw',
        name: 'Cama Rústica de Palha e Peles',
        category: 'furniture',
        materials: [{ item: 'wood_log', count: 4 }, { item: 'soft_hay', count: 4 }],
        description: 'Cama aconchegante para recuperar energia durante a noite.'
      },
      {
        id: 'prop_bed_canopy',
        assetId: 'prop_bed_canopy',
        name: 'Cama Real com Dossel',
        category: 'furniture',
        materials: [{ item: 'wood_log', count: 8 }, { item: 'leather', count: 4 }],
        description: 'Cama nobre espaçosa com cortinas de veludo e acabamento refinado.'
      },
      {
        id: 'prop_tent_adventurer',
        assetId: 'prop_tent_adventurer',
        name: 'Tenda de Acampamento',
        category: 'furniture',
        materials: [{ item: 'wood_log', count: 6 }, { item: 'leather', count: 6 }],
        description: 'Acampamento móvel para erguer em qualquer bioma da ilha.'
      },
      {
        id: 'prop_house_cottage',
        assetId: 'prop_house_cottage',
        name: 'Casa Pequena de Enxaimel',
        category: 'furniture',
        materials: [{ item: 'wood_log', count: 12 }, { item: 'iron_ore', count: 6 }],
        description: 'Residência medieval completa com telhado de barro e lareira.'
      },
      {
        id: 'prop_park_bench',
        assetId: 'prop_park_bench',
        name: 'Banco de Praça de Madeira',
        category: 'furniture',
        materials: [{ item: 'wood_log', count: 3 }, { item: 'iron_ore', count: 1 }],
        description: 'Banco aconchegante de carvalho para praças e jardins da Ilha Lua.'
      },
      {
        id: 'prop_mailbox_wood',
        assetId: 'prop_mailbox_wood',
        name: 'Caixa de Correio da Vila',
        category: 'furniture',
        materials: [{ item: 'wood_log', count: 2 }, { item: 'iron_ore', count: 1 }],
        description: 'Caixa de correio pintada para colocar na entrada da sua casa.'
      },
      {
        id: 'prop_garden_planter',
        assetId: 'prop_garden_planter',
        name: 'Vaso de Jardim Florido',
        category: 'nature',
        materials: [{ item: 'wood_log', count: 2 }, { item: 'soft_hay', count: 2 }],
        description: 'Floreira de barro repleta de flores coloridas para trilhas e fachadas.'
      },
      {
        id: 'prop_dining_table',
        assetId: 'prop_dining_table',
        name: 'Mesa de Jantar Rústica',
        category: 'furniture',
        materials: [{ item: 'wood_log', count: 5 }],
        description: 'Mesa espaçosa com trilho bordado e bule de chá para a sua casa.'
      },
      {
        id: 'prop_fireplace_lit',
        assetId: 'prop_fireplace_lit',
        name: 'Lareira de Pedra Acesa',
        category: 'furniture',
        materials: [{ item: 'iron_ore', count: 4 }, { item: 'fire_stone', count: 1 }, { item: 'wood_log', count: 2 }],
        description: 'Lareira acolhedora com fogo aceso que ilumina e aquece o ambiente.'
      },
      {
        id: 'prop_indoor_plant',
        assetId: 'prop_indoor_plant',
        name: 'Planta em Vaso de Cerâmica',
        category: 'furniture',
        materials: [{ item: 'soft_hay', count: 2 }, { item: 'wood_log', count: 1 }],
        description: 'Vaso artesanal com folhagem verde para alegrar os cantos da casa.'
      },
      {
        id: 'prop_kitchen_stove',
        assetId: 'prop_kitchen_stove',
        name: 'Fogão e Bancada de Cozinha',
        category: 'furniture',
        materials: [{ item: 'wood_log', count: 4 }, { item: 'iron_ore', count: 3 }, { item: 'fire_stone', count: 1 }],
        description: 'Bancada de pedra com forno aquecido e panela de cobre fumegante.'
      },

      // 2. Forja de Dragões, Natureza & Glacial (Brutus, Flora & Pingo)
      {
        id: 'training_dummy_straw',
        assetId: 'training_dummy_straw',
        name: 'Boneco de Treino Reforçado',
        category: 'dragons',
        materials: [{ item: 'wood_log', count: 2 }, { item: 'iron_ore', count: 2 }],
        description: 'Alvo reforçado em ferro para treinar as habilidades dos seus dragões.'
      },
      {
        id: 'item_portable_warmer',
        assetId: 'item_portable_warmer',
        name: 'Aquecedor Portátil de Metal',
        category: 'dragons',
        materials: [{ item: 'iron_ore', count: 3 }, { item: 'fire_stone', count: 1 }],
        description: 'Aquecedor forjado em metal para reaquecer ovos de dragão rapidamente.'
      },
      {
        id: 'struct_magma_brazier',
        assetId: 'struct_magma_brazier',
        name: 'Braseiro de Magma',
        category: 'structures',
        materials: [{ item: 'iron_ore', count: 4 }, { item: 'fire_stone', count: 2 }],
        description: 'Braseiro de ferro com chama vulcânica que ilumina e aquece acampamentos.'
      },
      {
        id: 'item_energy_berry',
        assetId: 'item_energy_berry',
        name: 'Fruta Energética',
        category: 'nature',
        materials: [{ item: 'soft_hay', count: 2 }],
        description: 'Fruta mágica cultivada que restaura a energia dos dragões em campo.'
      },
      {
        id: 'tile_ground_ice',
        assetId: 'tile_ground_ice',
        name: 'Piso de Gelo Translúcido',
        category: 'ground',
        materials: [{ item: 'iron_ore', count: 1 }],
        description: 'Piso glacial brilhante inspirado nos mares gelados de Pingo.'
      },
      {
        id: 'nature_pine_snow',
        assetId: 'nature_pine_snow',
        name: 'Pinheiro Nevado',
        category: 'nature',
        materials: [{ item: 'wood_log', count: 3 }],
        description: 'Pinheiro coberto de neve típico da Ilha Glacial.'
      },

      // 3. Estruturas (Barnabé & Kai)
      {
        id: 'struct_fence_wood_segment',
        assetId: 'struct_fence_wood_segment',
        name: 'Cerca de Madeira Rústica',
        category: 'structures',
        materials: [{ item: 'wood_log', count: 2 }],
        description: 'Delimita áreas, caminhos e protege quintais na vila.'
      },
      {
        id: 'struct_fence_wood_gate',
        assetId: 'struct_fence_wood_gate',
        name: 'Portão de Cerca de Madeira',
        category: 'structures',
        materials: [{ item: 'wood_log', count: 2 }],
        description: 'Portão articulado com trinco para cercados.'
      },
      {
        id: 'struct_lantern_post',
        assetId: 'struct_lantern_post',
        name: 'Poste de Iluminação Medieval',
        category: 'structures',
        materials: [{ item: 'iron_ore', count: 2 }, { item: 'fire_stone', count: 1 }],
        description: 'Poste de ferro com candeeiro luminoso para clarear a noite.'
      },
      {
        id: 'struct_water_well',
        assetId: 'struct_water_well',
        name: 'Poço de Pedra da Vila',
        category: 'structures',
        materials: [{ item: 'iron_ore', count: 4 }, { item: 'wood_log', count: 4 }],
        description: 'Ponto de encontro comunitário com água pura.'
      },
      {
        id: 'struct_stairs_wood',
        assetId: 'struct_stairs_wood',
        name: 'Escada de Madeira Nobre',
        category: 'structures',
        materials: [{ item: 'wood_log', count: 4 }],
        description: 'Conecta andares, varandas e desníveis com degraus firmes.'
      },
      {
        id: 'struct_ramp_stone',
        assetId: 'struct_ramp_stone',
        name: 'Rampa de Pedra / Acesso',
        category: 'structures',
        materials: [{ item: 'iron_ore', count: 6 }],
        description: 'Rampa de subida em pedra talhada para conectar colinas.'
      },

      // 4. Dragões & Ninhos (Mestre Casco)
      {
        id: 'prop_dragon_incubator',
        assetId: 'prop_dragon_incubator',
        name: 'Ninho Incubador de Dragão',
        category: 'dragons',
        materials: [{ item: 'soft_hay', count: 5 }, { item: 'fire_stone', count: 1 }],
        description: 'Estrutura aquecida essencial para chocar ovos de dragão.'
      },
      {
        id: 'dragon_whistle_call',
        assetId: 'dragon_whistle_call',
        name: 'Apito de Chamado de Dragão',
        category: 'dragons',
        materials: [{ item: 'leather', count: 2 }, { item: 'bronze_buckle', count: 2 }],
        description: 'Apito esculpido para invocar seu companheiro dragão.'
      }
,
      // 5. Impressora 3D: tiles, plantas e estruturas das lições dos mestres.
      // Cada impressão gera 1 unidade de uso único (colocou, consumiu).
      { id: 'seed_wheat_packet', assetId: 'seed_wheat_packet', name: 'Saco de Sementes de Trigo', category: 'nature',
        materials: [{ item: 'soft_hay', count: 2 }], description: 'Sementes douradas para plantar no canteiro.' },
      { id: 'nature_berry_bush', assetId: 'nature_berry_bush', name: 'Arbusto com Frutas Vermelhas', category: 'nature',
        materials: [{ item: 'soft_hay', count: 3 }, { item: 'wood_log', count: 1 }], description: 'Arbusto frutífero para o jardim.' },
      { id: 'nature_oak_tree', assetId: 'nature_oak_tree', name: 'Carvalho Antigo', category: 'nature',
        materials: [{ item: 'wood_log', count: 4 }, { item: 'soft_hay', count: 2 }], description: 'Árvore de sombra generosa.' },
      { id: 'nature_pine_tree', assetId: 'nature_pine_tree', name: 'Pinheiro Nórdico', category: 'nature',
        materials: [{ item: 'wood_log', count: 3 }, { item: 'soft_hay', count: 1 }], description: 'Pinheiro alto das colinas.' },
      { id: 'nature_rock_boulder', assetId: 'nature_rock_boulder', name: 'Formação de Rocha Mineral', category: 'nature',
        materials: [{ item: 'iron_ore', count: 3 }], description: 'Rocha mineral moldada na forja.' },
      { id: 'struct_wooden_pier', assetId: 'struct_wooden_pier', name: 'Cais de Madeira', category: 'structures',
        materials: [{ item: 'wood_log', count: 6 }], description: 'Cais firme para o Baleio atracar.' },
      { id: 'tile_animated_water_flow', assetId: 'tile_animated_water_flow', name: 'Ladrilho de Água Cristalina', category: 'ground',
        materials: [{ item: 'iron_ore', count: 1 }], description: 'Água cristalina em movimento.' },
      { id: 'tile_ground_dirt_track', assetId: 'tile_ground_dirt_track', name: 'Trilha de Terra Batida', category: 'ground',
        materials: [{ item: 'soft_hay', count: 1 }], description: 'Trilha rústica de terra.' },
      { id: 'tile_ground_cobblestone', assetId: 'tile_ground_cobblestone', name: 'Caminho de Paralelepípedo', category: 'ground',
        materials: [{ item: 'iron_ore', count: 1 }], description: 'Caminho clássico de vila.' },
      { id: 'tile_ground_wood_planks', assetId: 'tile_ground_wood_planks', name: 'Tabuado de Madeira Rústica', category: 'ground',
        materials: [{ item: 'wood_log', count: 2 }], description: 'Piso de tábuas aconchegante.' },
      { id: 'tile_ground_flower_grass', assetId: 'tile_ground_flower_grass', name: 'Grama Florida Silvestre', category: 'ground',
        materials: [{ item: 'soft_hay', count: 2 }], description: 'Grama salpicada de flores.' },
      { id: 'tile_ground_sand_beach', assetId: 'tile_ground_sand_beach', name: 'Areia Dourada de Praia', category: 'ground',
        materials: [{ item: 'soft_hay', count: 1 }], description: 'Areia dourada de praia.' },
      { id: 'tile_ground_stone_mosaic', assetId: 'tile_ground_stone_mosaic', name: 'Mosaico Real de Pedra', category: 'ground',
        materials: [{ item: 'iron_ore', count: 2 }], description: 'Mosaico digno de galeria.' },
      { id: 'prop_animated_campfire', assetId: 'prop_animated_campfire', name: 'Fogueira de Acampamento', category: 'decor',
        materials: [{ item: 'wood_log', count: 3 }, { item: 'fire_stone', count: 1 }], description: 'Fogueira estável para acampar.' },
      { id: 'tile_animated_lava_bubble', assetId: 'tile_animated_lava_bubble', name: 'Ladrilho de Lava Vulcânica', category: 'ground',
        materials: [{ item: 'fire_stone', count: 1 }, { item: 'iron_ore', count: 1 }], description: 'Lava borbulhante controlada.' },
      { id: 'feature_lua_terminal', assetId: 'feature_lua_terminal', name: 'Terminal & Grimório Lua', category: 'furniture',
        materials: [{ item: 'wood_log', count: 3 }, { item: 'iron_ore', count: 2 }], description: 'Terminal de estudos do Grimório Lua.' }
    ];

  }

  getMaterialCount(itemId) {
    return this.inventorySystem?.getItemCount(itemId) ?? 0;
  }

  // Devolve os materiais de uma receita (ex.: mochila cheia ao receber o item fabricado).
  refundMaterials(recipe) {
    if (!recipe || !this.inventorySystem) return;
    for (const req of recipe.materials) {
      this.inventorySystem.addItem(req.item, req.count, {
        name: CRAFTING_MATERIAL_NAMES[req.item] || req.item,
        category: 'resource'
      });
    }
  }

  getRecipes() {
    return this.recipes;
  }

  unlockRecipe(recipeOrAssetId) {
    this.unlockedRecipeIds.add(recipeOrAssetId);
  }

  isRecipeUnlocked(recipeOrAssetId) {
    if (this.unlockedRecipeIds.has(recipeOrAssetId)) return true;
    const recipe = this.recipes.find(r => r.id === recipeOrAssetId || r.assetId === recipeOrAssetId);
    if (recipe) {
      return this.unlockedRecipeIds.has(recipe.id) || this.unlockedRecipeIds.has(recipe.assetId);
    }
    return false;
  }

  hasMaterials(recipe) {
    for (const req of recipe.materials) {
      if (this.getMaterialCount(req.item) < req.count) return false;
    }
    return true;
  }

  craftItem(recipeId, player, onPoofCallback = null) {
    const recipe = this.recipes.find(r => r.id === recipeId || r.assetId === recipeId);
    if (!recipe) return { success: false, reason: 'Receita não encontrada!' };

    if (!this.hasMaterials(recipe)) {
      return { success: false, reason: 'Materiais insuficientes no inventário!' };
    }

    // Deduct Materials
    for (const req of recipe.materials) {
      this.inventorySystem.removeItem(req.item, req.count);
    }

    // Trigger player standing craft animation (moving arms up and down)
    if (player && player.startCraftAnimation) {
      player.startCraftAnimation(1800);
    }

    if (onPoofCallback) {
      onPoofCallback(player ? { x: player.x, y: player.y } : { x: 0, y: 0 });
    }

    return {
      success: true,
      item: recipe,
      message: `Você fabricou "${recipe.name}" com sucesso!`
    };
  }
}

export default CraftingSystem;
