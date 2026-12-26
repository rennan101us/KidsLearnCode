/**
 * BlocklyLuaSystem - Educational Coding Engine
 * Gerencia as trilhas de desafios de programação (Blockly e Lua) para todos os 9 NPCs da Ilha Lua.
 * Cada desafio desbloqueia um objeto/ferramenta/prop/tile específico para construção da ilha.
 */

export const LUA_LESSONS = [
  // =========================================================================
  // 1. BAMBU, O ENGENHEIRO (npc_monkey_builder) - Mobílias, Decorações & Casas
  // =========================================================================
  {
    id: 'bambu_01_chair',
    npcId: 'npc_monkey_builder',
    title: 'Bambu 1: Sua Tenda na Ilha',
    concept: 'Variáveis (local)',
    mentor: 'Bambu, o Engenheiro',
    mentorRole: 'Mestre Construtor',
    unlockedAssetId: 'prop_tent_adventurer',
    unlockedAssetName: 'Tenda de Acampamento',
    unlockedCategory: 'furniture',
    description: "Passo 1: Encaixe o bloco `local material = \"carvalho\"`.\nPasso 2: Encaixe abaixo o bloco `fabricar_movel` e o Bambu entrega sua Tenda pronta para morar na Ilha!",
    starterBlocks: [
      { type: 'set_var', name: 'material', value: 'carvalho' },
      { type: 'call_action', action: 'fabricar_movel', param: '"prop_tent_adventurer", material' }
    ],
    starterLua: '-- Bambu 1: Declare o material e receba sua tenda\nlocal material = "carvalho"\nfabricar_movel("prop_tent_adventurer", material)',
    expectedOutput: ['movel_fabricado:prop_tent_adventurer:carvalho'],
    rewardXP: 100,
    rewardGold: 50,
    rewardDesc: '+100 XP, +50 Moedas e sua Tenda de Acampamento pronta'
  },
  {
    id: 'bambu_02_table',
    npcId: 'npc_monkey_builder',
    title: 'Bambu 2: Impressora 3D da Ilha',
    concept: 'Variáveis e Parâmetros (local)',
    mentor: 'Bambu, o Engenheiro',
    mentorRole: 'Mestre Construtor',
    unlockedAssetId: 'prop_3d_printer',
    unlockedAssetName: 'Impressora 3D da Ilha',
    extraUnlockedAssetIds: ['prop_table_crafting', 'prop_chair_wood'],
    unlockedCategory: 'furniture',
    description: "Passo 1: Encaixe o bloco `local filamento = \"madeira_macica\"`.\nPasso 2: Encaixe abaixo o bloco `programar_impressora(filamento, 4)` para ligar a Impressora 3D! Depois insira ela fora da moradia, onde você quiser: é nela que você programa e imprime suas criações.",
    starterBlocks: [
      { type: 'set_var', name: 'filamento', value: 'madeira_macica' },
      { type: 'call_action', action: 'programar_impressora', param: 'filamento, 4' }
    ],
    starterLua: '-- Bambu 2: Configure o filamento e ligue a Impressora 3D\nlocal filamento = "madeira_macica"\nprogramar_impressora(filamento, 4)',
    expectedOutput: ['impressora_programada:madeira_macica:4'],
    rewardXP: 120,
    rewardGold: 60,
    rewardDesc: '+120 XP, +60 Moedas, sua Impressora 3D pronta e Receitas: Mesa de Trabalho e Cadeira de Madeira'
  },
  {
    id: 'bambu_03_straw_bed',
    npcId: 'npc_monkey_builder',
    title: 'Bambu 3: Cama Rústica de Palha',
    concept: 'Condicional (if / then)',
    mentor: 'Bambu, o Engenheiro',
    mentorRole: 'Mestre Construtor',
    unlockedAssetId: 'prop_bed_straw',
    unlockedAssetName: 'Cama Rústica de Palha e Peles',
    unlockedCategory: 'furniture',
    description: "Passo 1: Encaixe o bloco condicional `if palha >= 5 then`.\nPasso 2: Encaixe dentro dele a ação `fabricar_cama(\"prop_bed_straw\")` para montar uma Cama Rústica de Palha!",
    starterBlocks: [
      { type: 'if_cond', condition: 'palha >= 5', thenAction: 'fabricar_cama("prop_bed_straw")', elseAction: 'coletar_palha()' }
    ],
    starterLua: '-- Bambu 3: Verifique se temos palha suficiente\nif palha >= 5 then\n  fabricar_cama("prop_bed_straw")\nend',
    expectedOutput: ['cama_fabricada:prop_bed_straw'],
    rewardXP: 150,
    rewardGold: 75,
    rewardDesc: '+150 XP, +75 Moedas e Receita: Cama Rústica de Palha e Peles'
  },
  {
    id: 'bambu_04_canopy_bed',
    npcId: 'npc_monkey_builder',
    title: 'Bambu 4: Cama Real com Dossel',
    concept: 'Condicional Composta (if / and / else)',
    mentor: 'Bambu, o Engenheiro',
    mentorRole: 'Mestre Construtor',
    unlockedAssetId: 'prop_bed_canopy',
    unlockedAssetName: 'Cama Real com Dossel',
    unlockedCategory: 'furniture',
    description: "Passo 1: Encaixe o bloco `if madeira >= 8 and veludo >= 2 then`.\nPasso 2: Encaixe `fabricar_cama_nobre(\"prop_bed_canopy\")` dentro do `if`.\nPasso 3: Encaixe `coletar_tecidos()` dentro do `else`!",
    starterBlocks: [
      { type: 'if_cond', condition: 'madeira >= 8 and veludo >= 2', thenAction: 'fabricar_cama_nobre("prop_bed_canopy")', elseAction: 'coletar_tecidos()' }
    ],
    starterLua: '-- Bambu 4: Combine madeira nobre e veludo\nif madeira >= 8 and veludo >= 2 then\n  fabricar_cama_nobre("prop_bed_canopy")\nelse\n  coletar_tecidos()\nend',
    expectedOutput: ['cama_nobre_fabricada:prop_bed_canopy'],
    rewardXP: 200,
    rewardGold: 100,
    rewardDesc: '+200 XP, +100 Moedas e Receita: Cama Real com Dossel'
  },
  {
    id: 'bambu_05_tent',
    npcId: 'npc_monkey_builder',
    title: 'Bambu 5: Reforço da Sua Tenda',
    concept: 'Laço de Repetição (for / do)',
    mentor: 'Bambu, o Engenheiro',
    mentorRole: 'Mestre Construtor',
    unlockedAssetId: 'prop_tent_adventurer',
    unlockedAssetName: 'Tenda de Acampamento',
    unlockedCategory: 'furniture',
    description: "Passo 1: Encaixe o laço `for i = 1, 4 do`.\nPasso 2: Encaixe `fixar_estaca(i)` dentro do `for`.\nPasso 3: Encaixe `erguer_lona()` logo abaixo para reforçar sua tenda e ganhar mais espaço dentro dela!",
    starterBlocks: [
      { type: 'for_loop', count: 4, action: 'fixar_estaca(i)' },
      { type: 'call_action', action: 'erguer_lona', param: '""' }
    ],
    starterLua: '-- Bambu 5: Fixe as 4 estacas e reforce sua tenda\nfor i = 1, 4 do\n  fixar_estaca(i)\nend\nerguer_lona()',
    expectedOutput: ['estaca_fixada:1', 'estaca_fixada:2', 'estaca_fixada:3', 'estaca_fixada:4', 'tenda_erguida:prop_tent_adventurer'],
    rewardXP: 250,
    rewardGold: 120,
    rewardDesc: '+250 XP, +120 Moedas, tenda reforçada com mais espaço e Receita: Tenda de Acampamento'
  },
  {
    id: 'bambu_06_cottage',
    npcId: 'npc_monkey_builder',
    title: 'Bambu 6: Expandir a Tenda para Casa',
    concept: 'Função Modular (function / end)',
    mentor: 'Bambu, o Engenheiro',
    mentorRole: 'Mestre Construtor',
    unlockedAssetId: 'prop_house_cottage',
    unlockedAssetName: 'Casa Pequena de Enxaimel',
    unlockedCategory: 'furniture',
    description: "Passo 1: Encaixe o bloco `function construir_casa(estilo)`.\nPasso 2: Encaixe dentro dela `erguer_fundacao()`, `assentar_tijolos()` e `montar_telhado(estilo)`.\nPasso 3: Encaixe abaixo a chamada `construir_casa(\"enxaimel\")` para expandir sua tenda e virar uma casa de verdade!",
    starterBlocks: [
      { type: 'def_func', name: 'construir_casa', param: 'estilo' },
      { type: 'call_func', name: 'construir_casa', param: '"enxaimel"' }
    ],
    starterLua: '-- Bambu 6: Expanda sua tenda para uma casa de verdade\nfunction construir_casa(estilo)\n  erguer_fundacao()\n  assentar_tijolos()\n  montar_telhado(estilo)\nend\n\nconstruir_casa("enxaimel")',
    expectedOutput: ['fundacao_erguida', 'tijolos_assentados', 'casa_concluida:prop_house_cottage'],
    rewardXP: 350,
    rewardGold: 180,
    rewardDesc: '+350 XP, +180 Moedas e sua tenda vira a Casa Pequena de Enxaimel'
  },

  // =========================================================================
  // 2. BRUTUS DA BIGORNA (npc_bull_blacksmith) - Forja de Ferro, Metal & Fogo
  // =========================================================================
  {
    id: 'brutus_01_training_dummy',
    npcId: 'npc_bull_blacksmith',
    title: 'Brutus 1: Boneco de Treino Reforçado',
    concept: 'Variáveis de Metais (local)',
    mentor: 'Brutus da Bigorna',
    mentorRole: 'Ferreiro Real',
    unlockedAssetId: 'training_dummy_straw',
    unlockedAssetName: 'Boneco de Treino Reforçado',
    unlockedCategory: 'dragons',
    description: "Passo 1: Encaixe o bloco `local metal = \"ferro_puro\"`.\nPasso 2: Encaixe abaixo o bloco `forjar_equipamento` para criar o Boneco de Treino Reforçado em ferro!",
    starterBlocks: [
      { type: 'set_var', name: 'metal', value: 'ferro_puro' },
      { type: 'call_action', action: 'forjar_equipamento', param: '"training_dummy_straw", metal' }
    ],
    starterLua: '-- Brutus 1: Forje um boneco de treino reforçado em ferro\nlocal metal = "ferro_puro"\nforjar_equipamento("training_dummy_straw", metal)',
    expectedOutput: ['equipamento_forjado:training_dummy_straw:ferro_puro'],
    rewardXP: 110,
    rewardGold: 55,
    rewardDesc: '+110 XP, +55 Moedas e Estrutura: Boneco de Treino Reforçado'
  },
  {
    id: 'brutus_02_warmer',
    npcId: 'npc_bull_blacksmith',
    title: 'Brutus 2: Aquecedor Portátil de Metal',
    concept: 'Condicional de Temperatura (if / then)',
    mentor: 'Brutus da Bigorna',
    mentorRole: 'Ferreiro Real',
    unlockedAssetId: 'item_portable_warmer',
    unlockedAssetName: 'Aquecedor Portátil de Metal',
    unlockedCategory: 'dragons',
    description: "Passo 1: Encaixe o bloco condicional `if calor_metal >= 3 then`.\nPasso 2: Encaixe dentro dele `forjar_aquecedor(\"item_portable_warmer\")` para criar o Aquecedor Portátil!",
    starterBlocks: [
      { type: 'if_cond', condition: 'calor_metal >= 3', thenAction: 'forjar_aquecedor("item_portable_warmer")', elseAction: 'ajustar_fornalha()' }
    ],
    starterLua: '-- Brutus 2: Valide o calor da fornalha para o aquecedor\nif calor_metal >= 3 then\n  forjar_aquecedor("item_portable_warmer")\nend',
    expectedOutput: ['aquecedor_forjado:item_portable_warmer'],
    rewardXP: 140,
    rewardGold: 70,
    rewardDesc: '+140 XP, +70 Moedas e Item: Aquecedor Portátil de Metal'
  },
  {
    id: 'brutus_03_brazier',
    npcId: 'npc_bull_blacksmith',
    title: 'Brutus 3: Braseiro de Magma',
    concept: 'Condicional (if / else)',
    mentor: 'Brutus da Bigorna',
    mentorRole: 'Ferreiro Real',
    unlockedAssetId: 'struct_magma_brazier',
    unlockedAssetName: 'Braseiro de Magma',
    unlockedCategory: 'structures',
    description: "Passo 1: Encaixe o bloco `if ferro >= 5 then`.\nPasso 2: Encaixe `forjar_braseiro(\"struct_magma_brazier\")` dentro do `if`.\nPasso 3: Encaixe `fundir_minerios()` dentro do `else`!",
    starterBlocks: [
      { type: 'if_cond', condition: 'ferro >= 5', thenAction: 'forjar_braseiro("struct_magma_brazier")', elseAction: 'fundir_minerios()' }
    ],
    starterLua: '-- Brutus 3: Forje o braseiro de ferro e fogo vulcânico\nif ferro >= 5 then\n  forjar_braseiro("struct_magma_brazier")\nelse\n  fundir_minerios()\nend',
    expectedOutput: ['braseiro_forjado:struct_magma_brazier'],
    rewardXP: 180,
    rewardGold: 90,
    rewardDesc: '+180 XP, +90 Moedas e Estrutura: Braseiro de Magma'
  },
  {
    id: 'brutus_04_boulder',
    npcId: 'npc_bull_blacksmith',
    title: 'Brutus 4: Formação de Rocha Mineral',
    concept: 'Variáveis de Elementos (local)',
    mentor: 'Brutus da Bigorna',
    mentorRole: 'Ferreiro Real',
    unlockedAssetId: 'nature_rock_boulder',
    unlockedAssetName: 'Formação de Rocha Mineral',
    unlockedCategory: 'nature',
    description: "Passo 1: Encaixe o bloco `local tipo_rocha = \"veio_mineral\"`.\nPasso 2: Encaixe abaixo `materializar_rocha(\"nature_rock_boulder\", tipo_rocha)` para criar formações de rocha mineral!",
    starterBlocks: [
      { type: 'set_var', name: 'tipo_rocha', value: 'veio_mineral' },
      { type: 'call_action', action: 'materializar_rocha', param: '"nature_rock_boulder", tipo_rocha' }
    ],
    starterLua: '-- Brutus 4: Posicione rochas minerais no mapa\nlocal tipo_rocha = "veio_mineral"\nmaterializar_rocha("nature_rock_boulder", tipo_rocha)',
    expectedOutput: ['rocha_materializada:nature_rock_boulder:veio_mineral'],
    rewardXP: 220,
    rewardGold: 110,
    rewardDesc: '+220 XP, +110 Moedas e Objeto: Formação de Rocha Mineral'
  },

  // =========================================================================
  // 3. FLORA DOS BROTOS (npc_rabbit_farmer) - Agricultura, Sementes & Árvores
  // =========================================================================
  {
    id: 'flora_01_energy_berry',
    npcId: 'npc_rabbit_farmer',
    title: 'Flora 1: Fruta Energética',
    concept: 'Variáveis Numéricas (local)',
    mentor: 'Flora dos Brotos',
    mentorRole: 'Herbalista da Vila',
    unlockedAssetId: 'item_energy_berry',
    unlockedAssetName: 'Fruta Energética',
    unlockedCategory: 'nature',
    description: "Passo 1: Encaixe o bloco `local energia = 10`.\nPasso 2: Encaixe abaixo `cultivar_fruta_energetica(\"item_energy_berry\", energia)` para colher frutas que revigoram seus dragões!",
    starterBlocks: [
      { type: 'set_var', name: 'energia', value: 10 },
      { type: 'call_action', action: 'cultivar_fruta_energetica', param: '"item_energy_berry", energia' }
    ],
    starterLua: '-- Flora 1: Cultive a fruta mágica que cura dragões\nlocal energia = 10\ncultivar_fruta_energetica("item_energy_berry", energia)',
    expectedOutput: ['fruta_cultivada:item_energy_berry:10'],
    rewardXP: 100,
    rewardGold: 50,
    rewardDesc: '+100 XP, +50 Moedas e Item: Fruta Energética'
  },
  {
    id: 'flora_02_wheat',
    npcId: 'npc_rabbit_farmer',
    title: 'Flora 2: Sementes de Trigo Dourado',
    concept: 'Listas e Tabelas (local)',
    mentor: 'Flora dos Brotos',
    mentorRole: 'Herbalista da Vila',
    unlockedAssetId: 'seed_wheat_packet',
    unlockedAssetName: 'Saco de Sementes de Trigo',
    unlockedCategory: 'nature',
    description: "Passo 1: Encaixe o bloco `local pacote = {\"seed_wheat_packet\", \"nutritivo\"}`.\nPasso 2: Encaixe abaixo `embalar_sementes(pacote[1])` para preparar o Saco de Sementes de Trigo!",
    starterBlocks: [
      { type: 'set_var', name: 'pacote', value: '{"seed_wheat_packet", "nutritivo"}' },
      { type: 'call_action', action: 'embalar_sementes', param: 'pacote[1]' }
    ],
    starterLua: '-- Flora 2: Embale as sementes de trigo\nlocal pacote = {"seed_wheat_packet", "nutritivo"}\nembalar_sementes(pacote[1])',
    expectedOutput: ['sementes_embaladas:seed_wheat_packet'],
    rewardXP: 130,
    rewardGold: 65,
    rewardDesc: '+130 XP, +65 Moedas e Item: Saco de Sementes de Trigo'
  },
  {
    id: 'flora_03_berry_bush',
    npcId: 'npc_rabbit_farmer',
    title: 'Flora 3: Arbusto de Frutas Vermelhas',
    concept: 'Laço de Repetição (for / do)',
    mentor: 'Flora dos Brotos',
    mentorRole: 'Herbalista da Vila',
    unlockedAssetId: 'nature_berry_bush',
    unlockedAssetName: 'Arbusto com Frutas Vermelhas',
    unlockedCategory: 'nature',
    description: "Passo 1: Encaixe o laço `for i = 1, 3 do`.\nPasso 2: Encaixe `brotar_amora(i)` dentro do `for`.\nPasso 3: Encaixe `plantar_arbusto(\"nature_berry_bush\")` logo abaixo para cultivar o Arbusto de Frutas!",
    starterBlocks: [
      { type: 'for_loop', count: 3, action: 'brotar_amora(i)' },
      { type: 'call_action', action: 'plantar_arbusto', param: '"nature_berry_bush"' }
    ],
    starterLua: '-- Flora 3: Faça brotar amoras docinhas\nfor i = 1, 3 do\n  brotar_amora(i)\nend\nplantar_arbusto("nature_berry_bush")',
    expectedOutput: ['amora_brotada:1', 'amora_brotada:2', 'amora_brotada:3', 'arbusto_plantado:nature_berry_bush'],
    rewardXP: 170,
    rewardGold: 85,
    rewardDesc: '+170 XP, +85 Moedas e Plantação: Arbusto com Frutas Vermelhas'
  },
  {
    id: 'flora_04_oak_tree',
    npcId: 'npc_rabbit_farmer',
    title: 'Flora 4: Árvore de Carvalho Antigo',
    concept: 'Função com Parâmetro (function / end)',
    mentor: 'Flora dos Brotos',
    mentorRole: 'Herbalista da Vila',
    unlockedAssetId: 'nature_oak_tree',
    unlockedAssetName: 'Árvore de Carvalho (Adulta)',
    unlockedCategory: 'nature',
    description: "Passo 1: Encaixe o bloco `function plantar_carvalho(estagio)`.\nPasso 2: Encaixe `expandir_copa(estagio)` dentro da `function`.\nPasso 3: Encaixe abaixo a chamada `plantar_carvalho(3)` para cultivar o Carvalho Antigo!",
    starterBlocks: [
      { type: 'def_func', name: 'plantar_carvalho', param: 'estagio' },
      { type: 'call_func', name: 'plantar_carvalho', param: '3' }
    ],
    starterLua: '-- Flora 4: Erga um majestoso carvalho antigo\nfunction plantar_carvalho(estagio)\n  expandir_copa(estagio)\nend\n\nplantar_carvalho(3)',
    expectedOutput: ['copa_expandida:3', 'arvore_cultivada:nature_oak_tree'],
    rewardXP: 230,
    rewardGold: 115,
    rewardDesc: '+230 XP, +115 Moedas e Árvore: Carvalho Antigo'
  },
  {
    id: 'flora_05_pine_tree',
    npcId: 'npc_rabbit_farmer',
    title: 'Flora 5: Pinheiro Nórdico',
    concept: 'Chamada de Função com Parâmetros',
    mentor: 'Flora dos Brotos',
    mentorRole: 'Herbalista da Vila',
    unlockedAssetId: 'nature_pine_tree',
    unlockedAssetName: 'Pinheiro Nórdico (Adulto)',
    unlockedCategory: 'nature',
    description: "Passo 1: Encaixe o bloco `plantar_pinheiro(\"nature_pine_tree\", \"esmeralda\", 4)` para reflorestar as colinas com Pinheiros Nórdicos!",
    starterBlocks: [
      { type: 'call_action', action: 'plantar_pinheiro', param: '"nature_pine_tree", "esmeralda", 4' }
    ],
    starterLua: '-- Flora 5: Plante pinheiros verde-esmeralda\nplantar_pinheiro("nature_pine_tree", "esmeralda", 4)',
    expectedOutput: ['pinheiro_plantado:nature_pine_tree:esmeralda:4'],
    rewardXP: 280,
    rewardGold: 140,
    rewardDesc: '+280 XP, +140 Moedas e Árvore: Pinheiro Nórdico'
  },

  // =========================================================================
  // 4. BARNABÉ, O BARQUEIRO (npc_alligator_ferryman) - Cercados, Portão & Cais
  // =========================================================================
  {
    id: 'barnabe_01_fence',
    npcId: 'npc_alligator_ferryman',
    title: 'Barnabé 1: Cerca de Madeira Rústica',
    concept: 'Laço de Repetição (for / do)',
    mentor: 'Barnabé, o Barqueiro',
    mentorRole: 'Mestre dos Canais',
    unlockedAssetId: 'struct_fence_wood_segment',
    unlockedAssetName: 'Cerca de Madeira Rústica',
    unlockedCategory: 'structures',
    description: "Passo 1: Encaixe o laço `for i = 1, 4 do`.\nPasso 2: Encaixe `fincar_cerca(\"struct_fence_wood_segment\", i)` dentro do `for` para alinhar os 4 módulos da Cerca de Madeira!",
    starterBlocks: [
      { type: 'for_loop', count: 4, action: 'fincar_cerca("struct_fence_wood_segment", i)' }
    ],
    starterLua: '-- Barnabé 1: Alinhe 4 módulos de cerca\nfor i = 1, 4 do\n  fincar_cerca("struct_fence_wood_segment", i)\nend',
    expectedOutput: ['cerca_fincada:struct_fence_wood_segment:1', 'cerca_fincada:struct_fence_wood_segment:2', 'cerca_fincada:struct_fence_wood_segment:3', 'cerca_fincada:struct_fence_wood_segment:4'],
    rewardXP: 120,
    rewardGold: 60,
    rewardDesc: '+120 XP, +60 Moedas e Estrutura: Cerca de Madeira Rústica'
  },
  {
    id: 'barnabe_02_gate',
    npcId: 'npc_alligator_ferryman',
    title: 'Barnabé 2: Portão de Cerca de Madeira',
    concept: 'Condicional de Acesso (if / then)',
    mentor: 'Barnabé, o Barqueiro',
    mentorRole: 'Mestre dos Canais',
    unlockedAssetId: 'struct_fence_wood_gate',
    unlockedAssetName: 'Portão de Cerca de Madeira',
    unlockedCategory: 'structures',
    description: "Passo 1: Encaixe o bloco condicional `if trinco == \"articulado\" then`.\nPasso 2: Encaixe dentro dele `montar_portao(\"struct_fence_wood_gate\")` para criar um Portão de Cerca seguro!",
    starterBlocks: [
      { type: 'if_cond', condition: 'trinco == "articulado"', thenAction: 'montar_portao("struct_fence_wood_gate")', elseAction: 'ajustar_dobradica()' }
    ],
    starterLua: '-- Barnabé 2: Monte o portão articulado com trinco\nif trinco == "articulado" then\n  montar_portao("struct_fence_wood_gate")\nend',
    expectedOutput: ['portao_montado:struct_fence_wood_gate'],
    rewardXP: 150,
    rewardGold: 75,
    rewardDesc: '+150 XP, +75 Moedas e Estrutura: Portão de Cerca de Madeira'
  },
  {
    id: 'barnabe_03_bridge_h',
    npcId: 'npc_alligator_ferryman',
    title: 'Barnabé 3: Cais de Madeira',
    concept: 'Função (function / end)',
    mentor: 'Barnabé, o Barqueiro',
    mentorRole: 'Mestre dos Canais',
    unlockedAssetId: 'struct_wooden_pier',
    unlockedAssetName: 'Cais de Madeira',
    unlockedCategory: 'structures',
    description: "Passo 1: Encaixe o bloco `function construir_cais(largura)`.\nPasso 2: Encaixe `montar_cais(\"struct_wooden_pier\", largura)` dentro da `function`.\nPasso 3: Encaixe abaixo a chamada `construir_cais(2)` para construir o cais da Ilha Lua!",
    starterBlocks: [
      { type: 'def_func', name: 'construir_cais', param: 'largura' },
      { type: 'call_func', name: 'construir_cais', param: '2' }
    ],
    starterLua: '-- Barnabé 3: Construa o cais de embarque do Baleio\nfunction construir_cais(largura)\n  montar_cais("struct_wooden_pier", largura)\nend\n\nconstruir_cais(2)',
    expectedOutput: ['cais_construido:struct_wooden_pier:2'],
    rewardXP: 220,
    rewardGold: 110,
    rewardDesc: '+220 XP, +110 Moedas e Estrutura: Cais de Madeira'
  },
  // =========================================================================
  // 5. PINGO DOS ICEBERGS (npc_penguin_angler) - Terreno Glacial & Águas
  // =========================================================================
  {
    id: 'pingo_01_ice_tile',
    npcId: 'npc_penguin_angler',
    title: 'Pingo 1: Piso de Gelo Translúcido',
    concept: 'Listas e Índices (local)',
    mentor: 'Pingo dos Icebergs',
    mentorRole: 'Guia Glacial',
    unlockedAssetId: 'tile_ground_ice',
    unlockedAssetName: 'Piso de Gelo Translúcido',
    unlockedCategory: 'ground',
    description: "Passo 1: Encaixe o bloco `local cristais = {\"neve_fofa\", \"gelo_puro\"}`.\nPasso 2: Encaixe abaixo `congelar_piso(\"tile_ground_ice\", cristais[2])` para moldar o Piso de Gelo Translúcido!",
    starterBlocks: [
      { type: 'set_var', name: 'cristais', value: '{"neve_fofa", "gelo_puro"}' },
      { type: 'call_action', action: 'congelar_piso', param: '"tile_ground_ice", cristais[2]' }
    ],
    starterLua: '-- Pingo 1: Molde um piso de gelo translúcido\nlocal cristais = {"neve_fofa", "gelo_puro"}\ncongelar_piso("tile_ground_ice", cristais[2])',
    expectedOutput: ['piso_congelado:tile_ground_ice:gelo_puro'],
    rewardXP: 120,
    rewardGold: 60,
    rewardDesc: '+120 XP, +60 Moedas e Piso: Piso de Gelo Translúcido'
  },
  {
    id: 'pingo_02_snow_pine',
    npcId: 'npc_penguin_angler',
    title: 'Pingo 2: Pinheiro Nevado',
    concept: 'Variáveis de Bioma (local)',
    mentor: 'Pingo dos Icebergs',
    mentorRole: 'Guia Glacial',
    unlockedAssetId: 'nature_pine_snow',
    unlockedAssetName: 'Pinheiro Nevado',
    unlockedCategory: 'nature',
    description: "Passo 1: Encaixe o bloco `local clima = \"glacial\"`.\nPasso 2: Encaixe abaixo `plantar_pinheiro_nevado(\"nature_pine_snow\", clima)` para cultivar árvores da Ilha Glacial!",
    starterBlocks: [
      { type: 'set_var', name: 'clima', value: 'glacial' },
      { type: 'call_action', action: 'plantar_pinheiro_nevado', param: '"nature_pine_snow", clima' }
    ],
    starterLua: '-- Pingo 2: Cultive o pinheiro nevado dos icebergs\nlocal clima = "glacial"\nplantar_pinheiro_nevado("nature_pine_snow", clima)',
    expectedOutput: ['pinheiro_nevado_plantado:nature_pine_snow:glacial'],
    rewardXP: 160,
    rewardGold: 80,
    rewardDesc: '+160 XP, +80 Moedas e Natureza: Pinheiro Nevado'
  },
  {
    id: 'pingo_03_water_flow',
    npcId: 'npc_penguin_angler',
    title: 'Pingo 3: Ladrilho de Água Cristalina',
    concept: 'Laço de Animação (for / do)',
    mentor: 'Pingo dos Icebergs',
    mentorRole: 'Pescador Polar',
    unlockedAssetId: 'tile_animated_water_flow',
    unlockedAssetName: 'Ladrilho de Água Cristalina',
    unlockedCategory: 'animated',
    description: "Passo 1: Encaixe o laço `for i = 1, 8 do`.\nPasso 2: Encaixe `animar_ondulacao(\"tile_animated_water_flow\", i)` dentro do `for` para criar o Ladrilho de Água Cristalina animado!",
    starterBlocks: [
      { type: 'for_loop', count: 8, action: 'animar_ondulacao("tile_animated_water_flow", i)' }
    ],
    starterLua: '-- Pingo 3: Anime os 8 frames da correnteza do rio\nfor i = 1, 8 do\n  animar_ondulacao("tile_animated_water_flow", i)\nend',
    expectedOutput: ['agua_animada:tile_animated_water_flow:8'],
    rewardXP: 220,
    rewardGold: 110,
    rewardDesc: '+220 XP, +110 Moedas e Tile Animado: Ladrilho de Água Cristalina'
  },
  {
    id: 'pingo_04_waterfall',
    npcId: 'npc_penguin_angler',
    title: 'Pingo 4: Poço de Pedra',
    concept: 'Função com Parâmetro (function / end)',
    mentor: 'Pingo dos Icebergs',
    mentorRole: 'Pescador Polar',
    unlockedAssetId: 'struct_water_well',
    unlockedAssetName: 'Poço de Pedra da Vila',
    unlockedCategory: 'structures',
    description: "Passo 1: Encaixe o bloco `function construir_poco(largura)`.\nPasso 2: Encaixe `montar_poco(\"struct_water_well\", largura)` dentro da `function`.\nPasso 3: Encaixe abaixo a chamada `construir_poco(2)` para construir o poço da Ilha Glacial!",
    starterBlocks: [
      { type: 'def_func', name: 'construir_poco', param: 'largura' },
      { type: 'call_func', name: 'construir_poco', param: '2' }
    ],
    starterLua: '-- Pingo 4: Construa o poço de pedra da vila glacial\nfunction construir_poco(largura)\n  montar_poco("struct_water_well", largura)\nend\n\nconstruir_poco(2)',
    expectedOutput: ['poco_construido:struct_water_well:2'],
    rewardXP: 300,
    rewardGold: 150,
    rewardDesc: '+300 XP, +150 Moedas e Estrutura: Poço de Pedra da Vila'
  },

  // =========================================================================
  // 6. CROMOS, O TECELÃO DE CORES (npc_chameleon_magician) - Pisos & Terrenos
  // =========================================================================
  {
    id: 'cromos_01_dirt_track',
    npcId: 'npc_chameleon_magician',
    title: 'Cromos 1: Trilha de Terra Batida',
    concept: 'Variável de Terreno (local)',
    mentor: 'Cromos, o Tecelão de Cores',
    mentorRole: 'Mestre dos Pisos',
    unlockedAssetId: 'tile_ground_dirt_track',
    unlockedAssetName: 'Trilha de Terra Batida',
    unlockedCategory: 'ground',
    description: "Passo 1: Encaixe o bloco `local solo = \"terra_dourada\"`.\nPasso 2: Encaixe abaixo `assentar_piso` para liberar a Trilha de Terra Batida!",
    starterBlocks: [
      { type: 'set_var', name: 'solo', value: 'terra_dourada' },
      { type: 'call_action', action: 'assentar_piso', param: '"tile_ground_dirt_track", solo' }
    ],
    starterLua: '-- Cromos 1: Pinte trilhas rurais de terra batida\nlocal solo = "terra_dourada"\nassentar_piso("tile_ground_dirt_track", solo)',
    expectedOutput: ['piso_assentado:tile_ground_dirt_track:terra_dourada'],
    rewardXP: 100,
    rewardGold: 50,
    rewardDesc: '+100 XP, +50 Moedas e Piso: Trilha de Terra Batida'
  },
  {
    id: 'cromos_02_cobblestone',
    npcId: 'npc_chameleon_magician',
    title: 'Cromos 2: Caminho de Paralelepípedo',
    concept: 'Laço de Repetição (for / do)',
    mentor: 'Cromos, o Tecelão de Cores',
    mentorRole: 'Mestre dos Pisos',
    unlockedAssetId: 'tile_ground_cobblestone',
    unlockedAssetName: 'Caminho de Paralelepípedo',
    unlockedCategory: 'ground',
    description: "Passo 1: Encaixe o laço `for i = 1, 4 do`.\nPasso 2: Encaixe `encaixar_paralelepipedo(\"tile_ground_cobblestone\", i)` dentro do `for` para criar o Caminho de Paralelepípedo!",
    starterBlocks: [
      { type: 'for_loop', count: 4, action: 'encaixar_paralelepipedo("tile_ground_cobblestone", i)' }
    ],
    starterLua: '-- Cromos 2: Pavimente ruas com paralelepípedos com musgo\nfor i = 1, 4 do\n  encaixar_paralelepipedo("tile_ground_cobblestone", i)\nend',
    expectedOutput: ['paralelepipedo_encaixado:tile_ground_cobblestone:4'],
    rewardXP: 130,
    rewardGold: 65,
    rewardDesc: '+130 XP, +65 Moedas e Piso: Caminho de Paralelepípedo'
  },
  {
    id: 'cromos_03_wood_planks',
    npcId: 'npc_chameleon_magician',
    title: 'Cromos 3: Tabuado de Madeira Rústica',
    concept: 'Condicional de Acabamento (if / then)',
    mentor: 'Cromos, o Tecelão de Cores',
    mentorRole: 'Mestre dos Pisos',
    unlockedAssetId: 'tile_ground_wood_planks',
    unlockedAssetName: 'Tabuado de Madeira Rústica',
    unlockedCategory: 'ground',
    description: "Passo 1: Encaixe o bloco condicional `if tipo_madeira == \"carvalho\" then`.\nPasso 2: Encaixe dentro dele `pregar_tabuado(\"tile_ground_wood_planks\")` para liberar o Tabuado de Madeira Rústica!",
    starterBlocks: [
      { type: 'if_cond', condition: 'tipo_madeira == "carvalho"', thenAction: 'pregar_tabuado("tile_ground_wood_planks")', elseAction: 'lixar_madeira()' }
    ],
    starterLua: '-- Cromos 3: Pregue pisos de madeira para decks e interiores\nif tipo_madeira == "carvalho" then\n  pregar_tabuado("tile_ground_wood_planks")\nend',
    expectedOutput: ['tabuado_pregado:tile_ground_wood_planks'],
    rewardXP: 160,
    rewardGold: 80,
    rewardDesc: '+160 XP, +80 Moedas e Piso: Tabuado de Madeira Rústica'
  },
  {
    id: 'cromos_04_flower_grass',
    npcId: 'npc_chameleon_magician',
    title: 'Cromos 4: Grama Florida Silvestre',
    concept: 'Tabelas Associativas (local)',
    mentor: 'Cromos, o Tecelão de Cores',
    mentorRole: 'Mestre dos Pisos',
    unlockedAssetId: 'tile_ground_flower_grass',
    unlockedAssetName: 'Grama Florida Silvestre',
    unlockedCategory: 'ground',
    description: "Passo 1: Encaixe o bloco `local flores = { azul = \"petala_azul\", ouro = \"petala_amarela\" }`.\nPasso 2: Encaixe abaixo `semear_grama_florida(\"tile_ground_flower_grass\", flores.azul)` para florir os campos!",
    starterBlocks: [
      { type: 'set_var', name: 'flores', value: '{ azul = "petala_azul", ouro = "petala_amarela" }' },
      { type: 'call_action', action: 'semear_grama_florida', param: '"tile_ground_flower_grass", flores.azul' }
    ],
    starterLua: '-- Cromos 4: Salpique flores coloridas no gramado\nlocal flores = { azul = "petala_azul", ouro = "petala_amarela" }\nsemear_grama_florida("tile_ground_flower_grass", flores.azul)',
    expectedOutput: ['grama_florida_semeada:tile_ground_flower_grass:petala_azul'],
    rewardXP: 200,
    rewardGold: 100,
    rewardDesc: '+200 XP, +100 Moedas e Piso: Grama Florida Silvestre'
  },
  {
    id: 'cromos_05_sand_beach',
    npcId: 'npc_chameleon_magician',
    title: 'Cromos 5: Areia Dourada de Praia',
    concept: 'Função Simples (function / end)',
    mentor: 'Cromos, o Tecelão de Cores',
    mentorRole: 'Mestre dos Pisos',
    unlockedAssetId: 'tile_ground_sand_beach',
    unlockedAssetName: 'Areia Dourada de Praia',
    unlockedCategory: 'ground',
    description: "Passo 1: Encaixe o bloco `function criar_praia()`.\nPasso 2: Encaixe `espalhar_areia_dourada(\"tile_ground_sand_beach\")` dentro da `function`.\nPasso 3: Encaixe abaixo a chamada `criar_praia()` para liberar a Areia Dourada de Praia!",
    starterBlocks: [
      { type: 'def_func', name: 'criar_praia', param: '' },
      { type: 'call_func', name: 'criar_praia', param: '""' }
    ],
    starterLua: '-- Cromos 5: Crie praias paradisíacas\nfunction criar_praia()\n  espalhar_areia_dourada("tile_ground_sand_beach")\nend\n\ncriar_praia()',
    expectedOutput: ['praia_criada:tile_ground_sand_beach'],
    rewardXP: 250,
    rewardGold: 125,
    rewardDesc: '+250 XP, +125 Moedas e Piso: Areia Dourada de Praia'
  },
  {
    id: 'cromos_06_stone_mosaic',
    npcId: 'npc_chameleon_magician',
    title: 'Cromos 6: Mosaico Real de Pedra',
    concept: 'Variável de Padrão (local)',
    mentor: 'Cromos, o Tecelão de Cores',
    mentorRole: 'Mestre dos Pisos',
    unlockedAssetId: 'tile_ground_stone_mosaic',
    unlockedAssetName: 'Mosaico Real de Pedra',
    unlockedCategory: 'ground',
    description: "Passo 1: Encaixe o bloco `local padrao = \"geometrico_azul\"`.\nPasso 2: Encaixe abaixo `polir_mosaico(\"tile_ground_stone_mosaic\", padrao)` para assentar o Mosaico Real de Pedra!",
    starterBlocks: [
      { type: 'set_var', name: 'padrao', value: 'geometrico_azul' },
      { type: 'call_action', action: 'polir_mosaico', param: '"tile_ground_stone_mosaic", padrao' }
    ],
    starterLua: '-- Cromos 6: Pavimente praças nobres com ardósia azul e mármore\nlocal padrao = "geometrico_azul"\npolir_mosaico("tile_ground_stone_mosaic", padrao)',
    expectedOutput: ['mosaico_polido:tile_ground_stone_mosaic:geometrico_azul'],
    rewardXP: 320,
    rewardGold: 160,
    rewardDesc: '+320 XP, +160 Moedas e Piso: Mosaico Real de Pedra'
  },

  // =========================================================================
  // 7. KAI, O TUBARÃO DAS ONDAS (npc_shark_surfer) - Infraestrutura & Relevo
  // =========================================================================
  {
    id: 'kai_01_lantern_post',
    npcId: 'npc_shark_surfer',
    title: 'Kai 1: Poste de Iluminação Medieval',
    concept: 'Condicional de Horário (if / then)',
    mentor: 'Kai, o Tubarão das Ondas',
    mentorRole: 'Mestre da Vila',
    unlockedAssetId: 'struct_lantern_post',
    unlockedAssetName: 'Poste de Iluminação Medieval',
    unlockedCategory: 'structures',
    description: "Passo 1: Encaixe o bloco condicional `if horario >= 18 then`.\nPasso 2: Encaixe dentro dele `acender_poste(\"struct_lantern_post\")` para iluminar as noites com o Poste Medieval!",
    starterBlocks: [
      { type: 'if_cond', condition: 'horario >= 18', thenAction: 'acender_poste("struct_lantern_post")', elseAction: 'apagar_poste()' }
    ],
    starterLua: '-- Kai 1: Ilumine os caminhos e ruas à noite\nif horario >= 18 then\n  acender_poste("struct_lantern_post")\nend',
    expectedOutput: ['poste_aceso:struct_lantern_post'],
    rewardXP: 130,
    rewardGold: 65,
    rewardDesc: '+130 XP, +65 Moedas e Estrutura: Poste de Iluminação Medieval'
  },
  {
    id: 'kai_02_water_well',
    npcId: 'npc_shark_surfer',
    title: 'Kai 2: Poço de Pedra da Vila',
    concept: 'Função Simples (function / end)',
    mentor: 'Kai, o Tubarão das Ondas',
    mentorRole: 'Mestre da Vila',
    unlockedAssetId: 'struct_water_well',
    unlockedAssetName: 'Poço de Pedra da Vila',
    unlockedCategory: 'structures',
    description: "Passo 1: Encaixe o bloco `function cavar_poco()`.\nPasso 2: Encaixe `erguer_poco_pedra(\"struct_water_well\")` dentro da `function`.\nPasso 3: Encaixe abaixo a chamada `cavar_poco()` para construir o Poço de Pedra!",
    starterBlocks: [
      { type: 'def_func', name: 'cavar_poco', param: '' },
      { type: 'call_func', name: 'cavar_poco', param: '""' }
    ],
    starterLua: '-- Kai 2: Construa o poço comunitário de pedra\nfunction cavar_poco()\n  erguer_poco_pedra("struct_water_well")\nend\n\ncavar_poco()',
    expectedOutput: ['poco_erguido:struct_water_well'],
    rewardXP: 180,
    rewardGold: 90,
    rewardDesc: '+180 XP, +90 Moedas e Estrutura: Poço de Pedra da Vila'
  },
  {
    id: 'kai_03_stairs_wood',
    npcId: 'npc_shark_surfer',
    title: 'Kai 3: Escada de Madeira Nobre',
    concept: 'Laço de Repetição (for / do)',
    mentor: 'Kai, o Tubarão das Ondas',
    mentorRole: 'Mestre da Vila',
    unlockedAssetId: 'struct_stairs_wood',
    unlockedAssetName: 'Escada de Madeira Nobre',
    unlockedCategory: 'structures',
    description: "Passo 1: Encaixe o laço `for i = 1, 4 do`.\nPasso 2: Encaixe `talhar_degrau(\"struct_stairs_wood\", i)` dentro do `for` para entalhar os 4 degraus da Escada de Madeira Nobre!",
    starterBlocks: [
      { type: 'for_loop', count: 4, action: 'talhar_degrau("struct_stairs_wood", i)' }
    ],
    starterLua: '-- Kai 3: Entalhe os degraus de carvalho\nfor i = 1, 4 do\n  talhar_degrau("struct_stairs_wood", i)\nend',
    expectedOutput: ['degraus_entalhados:struct_stairs_wood:4'],
    rewardXP: 220,
    rewardGold: 110,
    rewardDesc: '+220 XP, +110 Moedas e Estrutura: Escada de Madeira Nobre'
  },
  {
    id: 'kai_04_ramp_stone',
    npcId: 'npc_shark_surfer',
    title: 'Kai 4: Rampa de Pedra / Acesso a Colinas',
    concept: 'Função com Parâmetros (function / end)',
    mentor: 'Kai, o Tubarão das Ondas',
    mentorRole: 'Mestre da Vila',
    unlockedAssetId: 'struct_ramp_stone',
    unlockedAssetName: 'Rampa de Pedra / Acesso',
    unlockedCategory: 'structures',
    description: "Passo 1: Encaixe o bloco `function nivelar_rampa(origem, destino)`.\nPasso 2: Encaixe `esculpir_rampa(\"struct_ramp_stone\", origem, destino)` dentro da `function`.\nPasso 3: Encaixe abaixo a chamada `nivelar_rampa(0, 1)`!",
    starterBlocks: [
      { type: 'def_func', name: 'nivelar_rampa', param: 'origem, destino' },
      { type: 'call_func', name: 'nivelar_rampa', param: '0, 1' }
    ],
    starterLua: '-- Kai 4: Conecte colinas e desníveis com rampas de pedra\nfunction nivelar_rampa(origem, destino)\n  esculpir_rampa("struct_ramp_stone", origem, destino)\nend\n\nnivelar_rampa(0, 1)',
    expectedOutput: ['rampa_esculpida:struct_ramp_stone:0:1'],
    rewardXP: 290,
    rewardGold: 145,
    rewardDesc: '+290 XP, +145 Moedas e Estrutura: Rampa de Pedra / Acesso'
  },

  // =========================================================================
  // 8. DR. ARQUIMEDES (npc_owl_professor) - Grimório, Fogo & Lava
  // =========================================================================
  {
    id: 'arquimedes_01_terminal',
    npcId: 'npc_owl_professor',
    title: 'Dr. Arquimedes 1: Terminal & Grimório Lua',
    concept: 'Variável Numérica (local)',
    mentor: 'Dr. Arquimedes',
    mentorRole: 'Grão-Mestre da Academia',
    unlockedAssetId: 'feature_lua_terminal',
    unlockedAssetName: 'Grimório & Terminal Lua',
    unlockedCategory: 'magic',
    description: "Passo 1: Encaixe o bloco `local energia_astral = 100`.\nPasso 2: Encaixe abaixo `canalizar(energia_astral)` para despertar o Grimório & Terminal Lua!",
    starterBlocks: [
      { type: 'set_var', name: 'energia_astral', value: 100 },
      { type: 'call_action', action: 'canalizar', param: 'energia_astral' }
    ],
    starterLua: '-- Dr. Arquimedes 1: Desperte o terminal de códigos da ilha\nlocal energia_astral = 100\ncanalizar(energia_astral)',
    expectedOutput: ['energia_canalizada:100'],
    rewardXP: 100,
    rewardGold: 50,
    rewardDesc: '+100 XP, +50 Moedas e Acesso ao Grimório & Terminal Lua'
  },
  {
    id: 'arquimedes_02_campfire',
    npcId: 'npc_owl_professor',
    title: 'Dr. Arquimedes 2: Fogueira de Acampamento',
    concept: 'Laço de Repetição (for / do)',
    mentor: 'Dr. Arquimedes',
    mentorRole: 'Grão-Mestre da Academia',
    unlockedAssetId: 'prop_animated_campfire',
    unlockedAssetName: 'Fogueira de Acampamento',
    unlockedCategory: 'animated',
    description: "Passo 1: Encaixe o laço `for i = 1, 6 do`.\nPasso 2: Encaixe `acender_chama(\"prop_animated_campfire\", i)` dentro do `for` para acender as chamas da Fogueira de Acampamento!",
    starterBlocks: [
      { type: 'for_loop', count: 6, action: 'acender_chama("prop_animated_campfire", i)' }
    ],
    starterLua: '-- Dr. Arquimedes 2: Aqueça o acampamento com chamas vivas\nfor i = 1, 6 do\n  acender_chama("prop_animated_campfire", i)\nend',
    expectedOutput: ['fogueira_acesa:prop_animated_campfire:6'],
    rewardXP: 160,
    rewardGold: 80,
    rewardDesc: '+160 XP, +80 Moedas e Prop Animado: Fogueira de Acampamento'
  },
  {
    id: 'arquimedes_03_lava',
    npcId: 'npc_owl_professor',
    title: 'Dr. Arquimedes 3: Ladrilho de Lava Vulcânica',
    concept: 'Condicional de Temperatura (if / then)',
    mentor: 'Dr. Arquimedes',
    mentorRole: 'Grão-Mestre da Academia',
    unlockedAssetId: 'tile_animated_lava_bubble',
    unlockedAssetName: 'Ladrilho de Lava Vulcânica',
    unlockedCategory: 'animated',
    description: "Passo 1: Encaixe o bloco condicional `if temperatura >= 1000 then`.\nPasso 2: Encaixe dentro dele `borbulhar_magma(\"tile_animated_lava_bubble\")` para ativar o Ladrilho de Lava Vulcânica animado!",
    starterBlocks: [
      { type: 'if_cond', condition: 'temperatura >= 1000', thenAction: 'borbulhar_magma("tile_animated_lava_bubble")', elseAction: 'esfriar_rocha()' }
    ],
    starterLua: '-- Dr. Arquimedes 3: Programe magma incandescente\nif temperatura >= 1000 then\n  borbulhar_magma("tile_animated_lava_bubble")\nend',
    expectedOutput: ['magma_borbulhante:tile_animated_lava_bubble'],
    rewardXP: 250,
    rewardGold: 125,
    rewardDesc: '+250 XP, +125 Moedas e Tile Animado: Ladrilho de Lava Vulcânica'
  },

  // =========================================================================
  // 9. MESTRE CASCO (npc_turtle_elder) - Dragões, Ovos & Ninhos
  // =========================================================================
  {
    id: 'casco_01_incubator',
    npcId: 'npc_turtle_elder',
    title: 'Mestre Casco 1: Ninho Incubador de Dragão',
    concept: 'Função Simples (function / end)',
    mentor: 'Mestre Casco',
    mentorRole: 'Guardião Ancestral',
    unlockedAssetId: 'prop_dragon_incubator',
    unlockedAssetName: 'Ninho Incubador de Dragão',
    unlockedCategory: 'furniture',
    description: "Passo 1: Encaixe o bloco `function criar_ninho()`.\nPasso 2: Encaixe `tecer_ninho_aquecido(\"prop_dragon_incubator\")` dentro da `function`.\nPasso 3: Encaixe abaixo a chamada `criar_ninho()` para forjar o Ninho Incubador!",
    starterBlocks: [
      { type: 'def_func', name: 'criar_ninho', param: '' },
      { type: 'call_func', name: 'criar_ninho', param: '""' }
    ],
    starterLua: '-- Mestre Casco 1: Prepare o ninho aquecido para ovos\nfunction criar_ninho()\n  tecer_ninho_aquecido("prop_dragon_incubator")\nend\n\ncriar_ninho()',
    expectedOutput: ['ninho_aquecido_criado:prop_dragon_incubator'],
    rewardXP: 150,
    rewardGold: 75,
    rewardDesc: '+150 XP, +75 Moedas, Ninho Incubador e 1º Dragão: Sylva (Floresta)!'
  },
  {
    id: 'casco_02_whistle',
    npcId: 'npc_turtle_elder',
    title: 'Mestre Casco 2: Apito de Chamado de Dragão',
    concept: 'Variável Numérica (local)',
    mentor: 'Mestre Casco',
    mentorRole: 'Guardião Ancestral',
    unlockedAssetId: 'dragon_whistle_call',
    unlockedAssetName: 'Apito de Chamado de Dragão',
    unlockedCategory: 'dragons',
    description: "Passo 1: Encaixe o bloco `local frequencia = 440`.\nPasso 2: Encaixe abaixo `entalhar_apito(\"dragon_whistle_call\", frequencia)` para criar o Apito de Chamado de Dragão!",
    starterBlocks: [
      { type: 'set_var', name: 'frequencia', value: 440 },
      { type: 'call_action', action: 'entalhar_apito', param: '"dragon_whistle_call", frequencia' }
    ],
    starterLua: '-- Mestre Casco 2: Entalhe o apito ancestral em osso sagrado\nlocal frequencia = 440\nentalhar_apito("dragon_whistle_call", frequencia)',
    expectedOutput: ['apito_entalhado:dragon_whistle_call:440'],
    rewardXP: 200,
    rewardGold: 100,
    rewardDesc: '+200 XP, +100 Moedas e Item Mágico: Apito de Chamado de Dragão'
  },
  {
    id: 'casco_03_egg_earth',
    npcId: 'npc_turtle_elder',
    title: 'Mestre Casco 3: Ovo de Dragão Terrestre',
    concept: 'Condicional (if / then)',
    mentor: 'Mestre Casco',
    mentorRole: 'Guardião Ancestral',
    unlockedAssetId: 'dragon_egg_earth',
    unlockedAssetName: 'Ovo de Dragão Terrestre',
    unlockedCategory: 'dragons',
    description: "Passo 1: Encaixe o bloco condicional `if casca == \"rocha_solida\" then`.\nPasso 2: Encaixe dentro dele `imbuir_cristal_terra(\"dragon_egg_earth\")` para chocar o Ovo de Dragão Terrestre!",
    starterBlocks: [
      { type: 'if_cond', condition: 'casca == "rocha_solida"', thenAction: 'imbuir_cristal_terra("dragon_egg_earth")', elseAction: 'aguardar_energia()' }
    ],
    starterLua: '-- Mestre Casco 3: Desperte o ovo de dragão terrestre\nif casca == "rocha_solida" then\n  imbuir_cristal_terra("dragon_egg_earth")\nend',
    expectedOutput: ['ovo_desperto:dragon_egg_earth'],
    rewardXP: 260,
    rewardGold: 130,
    rewardDesc: '+260 XP, +130 Moedas e Ovo de Dragão Terrestre'
  },
  {
    id: 'casco_04_egg_tide',
    npcId: 'npc_turtle_elder',
    title: 'Mestre Casco 4: Ovo de Dragão Aquático',
    concept: 'Listas e Tabelas (local)',
    mentor: 'Mestre Casco',
    mentorRole: 'Guardião Ancestral',
    unlockedAssetId: 'dragon_egg_tide',
    unlockedAssetName: 'Ovo de Dragão Aquático',
    unlockedCategory: 'dragons',
    description: "Passo 1: Encaixe o bloco `local escamas = {\"perola_azul\", \"espuma_mar\"}`.\nPasso 2: Encaixe abaixo `polir_ovo_tide(\"dragon_egg_tide\", escamas[1])` para despertar o Ovo de Dragão Aquático!",
    starterBlocks: [
      { type: 'set_var', name: 'escamas', value: '{"perola_azul", "espuma_mar"}' },
      { type: 'call_action', action: 'polir_ovo_tide', param: '"dragon_egg_tide", escamas[1]' }
    ],
    starterLua: '-- Mestre Casco 4: Encante o ovo das marés oceânicas\nlocal escamas = {"perola_azul", "espuma_mar"}\npolir_ovo_tide("dragon_egg_tide", escamas[1])',
    expectedOutput: ['ovo_desperto:dragon_egg_tide:perola_azul'],
    rewardXP: 320,
    rewardGold: 160,
    rewardDesc: '+320 XP, +160 Moedas e Ovo de Dragão Aquático'
  },
  {
    id: 'casco_05_egg_wind',
    npcId: 'npc_turtle_elder',
    title: 'Mestre Casco 5: Ovo de Dragão Voador',
    concept: 'Função com Parâmetro (function / end)',
    mentor: 'Mestre Casco',
    mentorRole: 'Guardião Ancestral',
    unlockedAssetId: 'dragon_egg_wind',
    unlockedAssetName: 'Ovo de Dragão Voador',
    unlockedCategory: 'dragons',
    description: "Passo 1: Encaixe o bloco `function despertar_vento(tipo)`.\nPasso 2: Encaixe `canalizar_voo_sagrado(\"dragon_egg_wind\", tipo)` dentro da `function`.\nPasso 3: Encaixe abaixo a chamada `despertar_vento(\"celeste\")` para consagrar o Ovo de Dragão Voador!",
    starterBlocks: [
      { type: 'def_func', name: 'despertar_vento', param: 'tipo' },
      { type: 'call_func', name: 'despertar_vento', param: '"celeste"' }
    ],
    starterLua: '-- Mestre Casco 5: A consagração final dos céus\nfunction despertar_vento(tipo)\n  canalizar_voo_sagrado("dragon_egg_wind", tipo)\nend\n\ndespertar_vento("celeste")',
    expectedOutput: ['ovo_sagrado_desperto:dragon_egg_wind:celeste'],
    rewardXP: 450,
    rewardGold: 250,
    rewardDesc: '+450 XP, +250 Moedas e Ovo de Dragão Voador'
  },
  // =========================================================================
  // ATO 5: CLÍMAX — SCRIPT MESTRE DA LUA PLENA (TAKUNA & ASTRA)
  // =========================================================================
  {
    id: 'takuna_final_harmony',
    npcId: 'npc_turtle_elder',
    title: 'Ato Final: Script Mestre da Lua Plena',
    concept: 'Script Completo (local, for, if / then)',
    mentor: 'Mestre Casco',
    mentorRole: 'Guardião Ancestral',
    unlockedAssetId: 'dragon_mythic_lua',
    unlockedAssetName: 'Astra, o Dragão Guardião da Lua',
    unlockedCategory: 'dragons',
    description: "Passo 1: Defina `local cristais = 4` e use `for i = 1, cristais do` com `ativar_cristal(i)` dentro do laço.\nPasso 2: Abaixo, use `if cristais >= 4 then` com `restaurar_lua(\"astra\")` dentro para encerrar o Eclipse e despertar Astra!",
    starterBlocks: [
      { type: 'for_loop', count: 4, action: 'ativar_cristal(i)' },
      { type: 'call_action', action: 'restaurar_lua', param: '"astra"' }
    ],
    starterLua: '-- Ato Final: Ative os 4 Cristais e desperte Astra\nlocal cristais = 4\nfor i = 1, cristais do\n  ativar_cristal(i)\nend\nif cristais >= 4 then\n  restaurar_lua("astra")\nend',
    expectedOutput: ['cristal_ativado:1', 'cristal_ativado:2', 'cristal_ativado:3', 'cristal_ativado:4', 'lua_restaurada:astra'],
    rewardXP: 1000,
    rewardGold: 500,
    rewardDesc: '+1000 XP, +500 Moedas e Despertar de Astra, o Dragão Guardião da Lua!'
  }
];

export class BlocklyLuaSystem {
  constructor() {
    this.lessons = LUA_LESSONS;
    this.activeLessonIndex = 0;
    this.completedLessons = new Set();
    this.unlockedAssets = new Set();
    this.playerXP = 0;
    this.playerGold = 0;
  }

  getCurrentLesson() {
    return this.lessons[this.activeLessonIndex] || this.lessons[0];
  }

  setLesson(index) {
    if (typeof index === 'string') {
      const idx = this.lessons.findIndex(l => l.id === index);
      if (idx !== -1) {
        this.activeLessonIndex = idx;
        return this.getCurrentLesson();
      }
    } else if (index >= 0 && index < this.lessons.length) {
      this.activeLessonIndex = index;
      return this.getCurrentLesson();
    }
    return null;
  }

  getLessonsByNpcId(npcId) {
    return this.lessons.filter(l => l.npcId === npcId);
  }

  getNpcNextLesson(npcId) {
    const npcLessons = this.getLessonsByNpcId(npcId);
    if (npcLessons.length === 0) return null;
    const pending = npcLessons.find(l => !this.completedLessons.has(l.id));
    return pending || npcLessons[npcLessons.length - 1];
  }

  getNpcProgress(npcId) {
    const npcLessons = this.getLessonsByNpcId(npcId);
    const total = npcLessons.length;
    const completed = npcLessons.filter(l => this.completedLessons.has(l.id)).length;
    return {
      completedCount: completed,
      totalCount: total,
      isFinished: total > 0 && completed === total,
      nextLesson: this.getNpcNextLesson(npcId)
    };
  }

  /**
   * Classifica cada lição no ciclo pedagógico Teach -> Test -> Twist (Bug Hunt):
   * - Lição 1 de cada Mestre = 'teach' (guiada)
   * - Lições intermediárias = 'test' (ajustar valores/parâmetros)
   * - Última lição de cada Mestre (e clímax final) = 'twist' (Caça ao Bug com código quebrado)
   */
  getLessonPedagogyMode(lessonOrId) {
    const lesson = typeof lessonOrId === 'string'
      ? this.lessons.find(l => l.id === lessonOrId)
      : lessonOrId;
    if (!lesson) {
      return { mode: 'teach', label: 'Aprender (Teach)', color: '#0f8e83', bg: '#e6f9f6', hint: 'Encaixe os blocos na ordem certa e veja o código Lua surgir ao lado!' };
    }
    if (lesson.id === 'takuna_final_harmony') {
      return { mode: 'twist', label: 'Caça ao Bug (Twist)', color: '#c2410c', bg: '#ffedd5', hint: 'O Script Mestre está com um bug! Encontre o erro e conserte para despertar Astra.' };
    }
    const npcLessons = this.getLessonsByNpcId(lesson.npcId).filter(l => l.id !== 'takuna_final_harmony');
    const idx = npcLessons.findIndex(l => l.id === lesson.id);
    if (idx <= 0) {
      return { mode: 'teach', label: 'Aprender (Teach)', color: '#0f8e83', bg: '#e6f9f6', hint: 'Encaixe os blocos e observe como cada peça vira código Lua real!' };
    }
    if (idx === npcLessons.length - 1 && npcLessons.length >= 2) {
      return { mode: 'twist', label: 'Caça ao Bug (Twist)', color: '#c2410c', bg: '#ffedd5', hint: 'Caça ao Bug! O código na mesa tem um defeito — descubra o que está errado e conserte!' };
    }
    return { mode: 'test', label: 'Praticar (Test)', color: '#b45309', bg: '#fef3c7', hint: 'Atenção aos detalhes! Leia o objetivo e ajuste os valores dos blocos antes de executar.' };
  }

  _buildHumanDiff(lesson, logs) {
    const expected = Array.isArray(lesson?.expectedOutput) ? lesson.expectedOutput : [];
    const missing = expected.filter(e => !logs.includes(e));
    const actualSummary = logs.length === 0
      ? 'Nenhuma ação foi executada (talvez faltou chamar a função ou conectar a ação).'
      : `Executou ${logs.length} evento(s): ${logs.slice(0, 4).join(', ')}${logs.length > 4 ? '...' : ''}`;
    const expectedSummary = expected.length > 0
      ? `Esperava ${expected.length} resultado(s): ${expected.slice(0, 4).join(', ')}${expected.length > 4 ? '...' : ''}`
      : 'Execução válida sem erros.';

    let diagnosis = 'Revise os valores escolhidos nos blocos e verifique se a sequência está completa.';
    if (logs.length === 0) {
      diagnosis = 'Seu código rodou sem disparar nenhuma ação! Verifique se chamou a função ou encaixou o bloco de ação.';
    } else if (missing.length > 0 && expected.length > 1 && logs.length < expected.length) {
      diagnosis = `Faltaram repetições! Seu código gerou ${logs.length} passo(s), mas a missão precisa de ${expected.length}. Verifique o número no laço \`for\`.`;
    } else if (missing.length > 0) {
      diagnosis = `O valor passado para a ação está diferente do esperado pela receita (faltou: ${missing[0]}). Ajuste os campos dos blocos!`;
    }

    return {
      expected,
      actual: logs,
      missing,
      actualSummary,
      expectedSummary,
      diagnosis
    };
  }

  isLessonCompleted(lessonId) {
    return this.completedLessons.has(lessonId);
  }

  isAssetUnlocked(assetId) {
    return this.unlockedAssets.has(assetId);
  }

  syncUnlockedAssetsFromCompletedLessons() {
    this.completedLessons.forEach(lessonId => {
      const lesson = this.lessons.find(l => l.id === lessonId);
      if (lesson?.unlockedAssetId) {
        this.unlockedAssets.add(lesson.unlockedAssetId);
      }
      (lesson?.extraUnlockedAssetIds || []).forEach(id => this.unlockedAssets.add(id));
    });
  }

  /**
   * Gera o relatório consolidado de Maestria em Lua (usado pelo Grimório Lua e pelo Portal dos Pais).
   */
  getLuaMasteryReport(puzzleManager = null) {
    const PILLAR_DEFS = [
      {
        id: 'variables',
        name: 'Variáveis & Dados',
        syntaxExample: 'local material = "carvalho"',
        match: (l) => /\blocal\s+[a-zA-Z_]\w*\s*=/.test(l.starterLua || '') && !/\{/.test(l.starterLua || '')
      },
      {
        id: 'conditionals',
        name: 'Condicionais (if / then)',
        syntaxExample: 'if energia >= 10 then ... end',
        match: (l) => /\bif\s+.+\s+then\b/.test(l.starterLua || '')
      },
      {
        id: 'loops',
        name: 'Laços de Repetição (for)',
        syntaxExample: 'for i = 1, 4 do ... end',
        match: (l) => /\bfor\s+[a-zA-Z_]\w*\s*=/.test(l.starterLua || '')
      },
      {
        id: 'functions',
        name: 'Funções & Retorno',
        syntaxExample: 'function construir(x) ... end',
        match: (l) => /\bfunction\s+[a-zA-Z_]\w*\s*\(/.test(l.starterLua || '')
      },
      {
        id: 'tables',
        name: 'Tabelas & Listas Lua',
        syntaxExample: 'local itens = {"perola", "ouro"}',
        match: (l) => /\{[^}]+\}/.test(l.starterLua || '')
      },
      {
        id: 'debugging',
        name: 'Depuração (Caça ao Bug)',
        syntaxExample: '-- Encontrar e corrigir bugs',
        match: (l) => this.getLessonPedagogyMode(l).mode === 'twist'
      }
    ];

    const pillars = PILLAR_DEFS.map(def => {
      const matching = this.lessons.filter(def.match);
      const total = matching.length;
      const completed = matching.filter(l => this.completedLessons.has(l.id)).length;
      const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
      const status = percent >= 100 ? 'Mestre' : (percent >= 50 ? 'Aprendiz' : 'Iniciante');
      return {
        id: def.id,
        name: def.name,
        syntaxExample: def.syntaxExample,
        completed,
        total,
        percent,
        status
      };
    });

    const totalLessons = this.lessons.length;
    const completedLessons = this.completedLessons.size;
    const overallPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
    const rank = overallPercent >= 90
      ? 'Mestre do Código Lunar'
      : (overallPercent >= 55 ? 'Arquiteto Lua' : (overallPercent >= 20 ? 'Conjurador de Código' : 'Aprendiz das Estrelas'));

    const pStats = puzzleManager?.getStats?.() || {
      solvedCount: puzzleManager?.solvedIds?.size || 0,
      efficiencyStarsCount: puzzleManager?.efficiencyStars?.size || 0
    };

    return {
      totalLessons,
      completedLessons,
      overallPercent,
      rank,
      pillars,
      puzzles: {
        solvedCount: pStats.solvedCount || 0,
        efficiencyStarsCount: pStats.efficiencyStarsCount || 0
      }
    };
  }

  // Transpiles structured visual blocks to clean, authentic Lua code
  transpileBlocksToLua(blocks) {
    let code = '';
    for (const b of blocks) {
      if (b.type === 'set_var') {
        const val = typeof b.value === 'string' && !b.value.startsWith('{') && !b.value.startsWith('"')
          ? `"${b.value}"`
          : b.value;
        code += `local ${b.name} = ${val}\n`;
      } else if (b.type === 'call_action') {
        code += `${b.action}(${b.param})\n`;
      } else if (b.type === 'if_cond') {
        code += `if ${b.condition} then\n  ${b.thenAction}\nelse\n  ${b.elseAction}\nend\n`;
      } else if (b.type === 'for_loop') {
        code += `for i = 1, ${b.count} do\n  ${b.action}\n  avancar()\nend\n`;
      } else if (b.type === 'def_func') {
        code += `function ${b.name}(${b.param})\n  ${b.body || 'canalizar_astral()'}\nend\n`;
      } else if (b.type === 'call_func') {
        code += `${b.name}(${b.param})\n`;
      }
    }
    return code;
  }

  // Format and translate runtime and syntax errors to 100% kid-friendly Brazilian Portuguese (PT-BR)
  translateErrorMessage(err, scriptCode) {
    if (!scriptCode || scriptCode.trim() === '') {
      return 'A mesa de montagem está vazia! Arraste as peças da paleta à esquerda para montar seu código antes de executar.';
    }

    const msg = err?.message || String(err);

    // 1. Variable or function not defined
    const notDefMatch = msg.match(/([a-zA-Z_]\w*)\s+is not defined/i);
    if (notDefMatch) {
      return `A variável ou comando "${notDefMatch[1]}" não foi declarado. Verifique se o nome está correto ou se precisa colocar entre aspas caso seja um texto.`;
    }

    // 2. Syntax / Unexpected identifier / Unexpected token
    if (/Unexpected identifier/i.test(msg)) {
      return 'Texto ou comando não reconhecido na linha. Certifique-se de que palavras de texto estejam entre aspas (ex: "carvalho") e os blocos estejam bem conectados.';
    }
    if (/Unexpected end of input/i.test(msg) || /Unexpected token '\}'/i.test(msg)) {
      return 'Estrutura incompleta no código Lua! Verifique se todos os blocos `for`, `if`, `while` ou `function` terminam com `end`.';
    }
    if (/Unexpected token/i.test(msg)) {
      return `Símbolo ou pontuação inesperada no código. Verifique se não há vírgulas, parênteses ou aspas sobrando ou faltando.`;
    }
    if (/missing \)/i.test(msg)) {
      return 'Faltou fechar o parêntese ")" em uma das ações ou chamadas de função.';
    }
    if (/is not a function/i.test(msg)) {
      const fnMatch = msg.match(/([a-zA-Z_]\w*)\s+is not a function/i);
      const fnName = fnMatch ? fnMatch[1] : 'O comando';
      return `"${fnName}" não é uma ação válida para fabricar ou interagir na ilha.`;
    }
    if (/Cannot read propert/i.test(msg)) {
      return 'Tentativa de acessar um valor ou propriedade que não existe no momento.';
    }
    if (/Invalid left-hand side/i.test(msg)) {
      return 'Atribuição inválida. Para guardar valores, use o padrão: local nome = valor.';
    }

    return `Erro de sintaxe no código: ${msg}. Revise o encaixe das peças e tente novamente!`;
  }

  transpileLuaToJs(scriptCode) {
    let jsCode = String(scriptCode || '').replace(/--.*$/gm, '');

    // Key-value tables { k1 = v1, k2 = v2 } BEFORE converting blocks to JS { }
    jsCode = jsCode.replace(/\{\s*([a-zA-Z_]\w*\s*=\s*[^}]+)\s*\}/g, (_match, content) => {
      const pairs = content.split(',').map(pair => {
        const parts = pair.split('=').map(s => s.trim());
        return parts.length === 2 ? `${parts[0]}: ${parts[1]}` : pair;
      });
      return `{ ${pairs.join(', ')} }`;
    });

    // Lua 1-based array tables { "a", "b" } -> [null, "a", "b"]
    jsCode = jsCode.replace(/\{\s*([^=:]+?)\s*\}/g, (_match, content) => {
      const items = content.split(',').map(s => s.trim());
      return `[null, ${items.join(', ')}]`;
    });

    // Lua operators (~=, .., #tbl)
    jsCode = jsCode
      .replace(/~=/g, '!==')
      .replace(/\.\./g, '+')
      .replace(/#([a-zA-Z_]\w*)/g, '($1 ? $1.length - 1 : 0)');

    // Authentic Lua keywords (plus legacy PT-BR fallback for backwards compatibility)
    jsCode = jsCode
      .replace(/\blocal\s+/g, 'let ')
      .replace(/\bfor\s+([a-zA-Z_]\w*)\s*=\s*([^,\s]+)\s*,\s*([^,\s]+)\s+do\b/g, 'for (let $1 = $2; $1 <= $3; $1++) {')
      .replace(/\bpara\s+([a-zA-Z_]\w*)\s*=\s*([^,\s]+)\s*,\s*([^,\s]+)\s+faca\b/g, 'for (let $1 = $2; $1 <= $3; $1++) {')
      .replace(/\bwhile\s+(.+?)\s+do\b/g, 'while ($1) {')
      .replace(/\belseif\s+(.+?)\s+then\b/g, '} else if ($1) {')
      .replace(/\bif\s+(.+?)\s+then\b/g, 'if ($1) {')
      .replace(/\bse\s+(.+?)\s+entao\b/g, 'if ($1) {')
      .replace(/\belse\b/g, '} else {')
      .replace(/\bsenao\b/g, '} else {')
      .replace(/\breturn\s+(.+)/g, 'return $1;')
      .replace(/\bretornar\s+(.+)/g, 'return $1;')
      .replace(/\bfunction\s+([a-zA-Z_]\w*)\s*\((.*?)\)/g, 'function $1($2) {')
      .replace(/\bfuncao\s+([a-zA-Z_]\w*)\s*\((.*?)\)/g, 'function $1($2) {')
      .replace(/\bend\b/g, '}')
      .replace(/\bfim\b/g, '}')
      .replace(/\band\b/g, '&&')
      .replace(/\bor\b/g, '||')
      .replace(/\bnot\b/g, '!')
      .replace(/\b(e)\b/g, '&&')
      .replace(/\b(ou)\b/g, '||')
      .replace(/\b(nao)\b/g, '!');

    return jsCode;
  }

  _buildSandboxEnv(logs, mockContext = {}) {
    return {
      material: 'carvalho',
      palha: mockContext.palha ?? 10,
      madeira: mockContext.madeira ?? 15,
      veludo: mockContext.veludo ?? 5,
      calor_metal: mockContext.calor_metal ?? 4,
      ferro: mockContext.ferro ?? 10,
      energia: mockContext.energia ?? 10,
      trinco: mockContext.trinco ?? 'articulado',
      tipo_madeira: mockContext.tipo_madeira ?? 'carvalho',
      horario: mockContext.horario ?? 20,
      temperatura: mockContext.temperatura ?? 1200,
      casca: mockContext.casca ?? 'rocha_solida',
      terreno: mockContext.terreno ?? 'mar',

      fabricar_movel: (item, mat) => logs.push(`movel_fabricado:${item}:${mat}`),
      fabricar_mesa: (tampo, pernas) => logs.push(`mesa_fabricada:${tampo}:${pernas}`),
      programar_impressora: (filamento, camadas) => logs.push(`impressora_programada:${filamento}:${camadas}`),
      fabricar_cama: (item) => logs.push(`cama_fabricada:${item}`),
      coletar_palha: () => logs.push('palha_insuficiente'),
      fabricar_cama_nobre: (item) => logs.push(`cama_nobre_fabricada:${item}`),
      coletar_tecidos: () => logs.push('tecidos_insuficientes'),
      fixar_estaca: (i) => logs.push(`estaca_fixada:${i}`),
      erguer_lona: () => logs.push('tenda_erguida:prop_tent_adventurer'),
      erguer_fundacao: () => logs.push('fundacao_erguida'),
      assentar_tijolos: () => logs.push('tijolos_assentados'),
      montar_telhado: (_estilo) => logs.push('casa_concluida:prop_house_cottage'),

      forjar_equipamento: (item, mat) => logs.push(`equipamento_forjado:${item}:${mat}`),
      forjar_aquecedor: (item) => logs.push(`aquecedor_forjado:${item}`),
      ajustar_fornalha: () => logs.push('fornalha_fria'),
      forjar_braseiro: (item) => logs.push(`braseiro_forjado:${item}`),
      fundir_minerios: () => logs.push('minerios_insuficientes'),
      materializar_rocha: (item, tipo) => logs.push(`rocha_materializada:${item}:${tipo}`),

      cultivar_fruta_energetica: (item, en) => logs.push(`fruta_cultivada:${item}:${en}`),
      embalar_sementes: (item) => logs.push(`sementes_embaladas:${item}`),
      brotar_amora: (i) => logs.push(`amora_brotada:${i}`),
      plantar_arbusto: (item) => logs.push(`arbusto_plantado:${item}`),
      expandir_copa: (est) => { logs.push(`copa_expandida:${est}`); logs.push('arvore_cultivada:nature_oak_tree'); },
      plantar_pinheiro: (item, cor, est) => logs.push(`pinheiro_plantado:${item}:${cor}:${est}`),

      fincar_cerca: (item, x) => logs.push(`cerca_fincada:${item}:${x}`),
      montar_portao: (item) => logs.push(`portao_montado:${item}`),
      ajustar_dobradica: () => logs.push('dobradica_ajustada'),
      montar_cais: (item, largura) => logs.push(`cais_construido:${item}:${largura}`),

      congelar_piso: (item, mat) => logs.push(`piso_congelado:${item}:${mat}`),
      plantar_pinheiro_nevado: (item, clima) => logs.push(`pinheiro_nevado_plantado:${item}:${clima}`),
      // Loops agora exigem execução real de todas as iterações (sem atalho na 1ª chamada!)
      animar_ondulacao: (item, f) => logs.push(`agua_animada:${item}:${f}`),
      montar_poco: (item, largura) => logs.push(`poco_construido:${item}:${largura}`),

      assentar_piso: (item, solo) => logs.push(`piso_assentado:${item}:${solo}`),
      encaixar_paralelepipedo: (item, p) => logs.push(`paralelepipedo_encaixado:${item}:${p}`),
      pregar_tabuado: (item) => logs.push(`tabuado_pregado:${item}`),
      lixar_madeira: () => logs.push('madeira_lixada'),
      semear_grama_florida: (item, flor) => logs.push(`grama_florida_semeada:${item}:${flor}`),
      espalhar_areia_dourada: (item) => logs.push(`praia_criada:${item}`),
      polir_mosaico: (item, padrao) => logs.push(`mosaico_polido:${item}:${padrao}`),

      acender_poste: (item) => logs.push(`poste_aceso:${item}`),
      apagar_poste: () => logs.push('poste_apagado'),
      erguer_poco_pedra: (item) => logs.push(`poco_erguido:${item}`),
      talhar_degrau: (item, d) => logs.push(`degraus_entalhados:${item}:${d}`),
      esculpir_rampa: (item, o, d) => logs.push(`rampa_esculpida:${item}:${o}:${d}`),

      canalizar: (val) => logs.push(`energia_canalizada:${val}`),
      acender_chama: (item, f) => logs.push(`fogueira_acesa:${item}:${f}`),
      borbulhar_magma: (item) => logs.push(`magma_borbulhante:${item}`),
      esfriar_rocha: () => logs.push('rocha_esfriada'),

      tecer_ninho_aquecido: (item) => logs.push(`ninho_aquecido_criado:${item}`),
      entalhar_apito: (item, freq) => logs.push(`apito_entalhado:${item}:${freq}`),
      imbuir_cristal_terra: (item) => logs.push(`ovo_desperto:${item}`),
      aguardar_energia: () => logs.push('aguardando_energia'),
      polir_ovo_tide: (item, esc) => logs.push(`ovo_desperto:${item}:${esc}`),
      canalizar_voo_sagrado: (item, tipo) => logs.push(`ovo_sagrado_desperto:${item}:${tipo}`),
      ativar_cristal: (i) => logs.push(`cristal_ativado:${i}`),
      restaurar_lua: (nome) => logs.push(`lua_restaurada:${nome}`),

      avancar: () => logs.push('avanco'),
      print: (...args) => logs.push(args.join(' '))
    };
  }

  /**
   * Conclui a lição de verdade (progresso, desbloqueios, XP/moedas).
   * Com propósito obrigatório, isto só roda depois que o jogador
   * coloca/insere/usa o objeto onde o mestre pediu.
   */
  finalizeLesson(lessonId) {
    const lesson = this.lessons.find(l => l.id === lessonId);
    if (!lesson || this.completedLessons.has(lesson.id)) return null;
    this.completedLessons.add(lesson.id);
    if (lesson.unlockedAssetId) this.unlockedAssets.add(lesson.unlockedAssetId);
    (lesson.extraUnlockedAssetIds || []).forEach(id => this.unlockedAssets.add(id));
    this.playerXP += lesson.rewardXP;
    this.playerGold += lesson.rewardGold;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('asset_unlocked', {
        detail: {
          lessonId: lesson.id,
          npcId: lesson.npcId,
          unlockedAssetId: lesson.unlockedAssetId,
          unlockedAssetName: lesson.unlockedAssetName,
          unlockedCategory: lesson.unlockedCategory,
          rewardXP: lesson.rewardXP,
          rewardGold: lesson.rewardGold
        }
      }));
    }
    return lesson;
  }

  // Safe client-side evaluator for authentic Lua scripts (with multi-case conditional validation)
  runScript(scriptCode, mockContext = {}, options = {}) {
    const logs = [];
    const lesson = this.getCurrentLesson();

    if (!scriptCode || scriptCode.trim() === '') {
      return {
        success: false,
        error: 'Mesa de montagem vazia',
        message: 'A mesa de montagem está vazia! Arraste as peças da paleta à esquerda ou escreva seu código Lua antes de executar.'
      };
    }

    try {
      const jsCode = this.transpileLuaToJs(scriptCode);
      const fn = new Function('env', `with(env) { ${jsCode} }`);
      fn(this._buildSandboxEnv(logs, mockContext));

      // Validate outputs against expected lesson requirements
      // (ou da receita da impressora, quando options.expectedOutput vem)
      const expectedOutput = options.expectedOutput || lesson.expectedOutput;
      let isSuccess = false;
      if (expectedOutput && expectedOutput.length > 0) {
        isSuccess = expectedOutput.every(expected => logs.includes(expected));
      } else {
        isSuccess = true;
      }

      // Validação didática de 2º caso (falso) para lições de condicional `if`
      const isConditionalLesson = !options.expectedOutput && Boolean(lesson?.starterLua && /\bif\s+.+\s+then\b/.test(lesson.starterLua) && lesson.id !== 'takuna_final_harmony');
      if (isSuccess && isConditionalLesson && Object.keys(mockContext).length === 0) {
        const falsyLogs = [];
        const falsyCtx = {
          palha: 0,
          madeira: 0,
          veludo: 0,
          calor_metal: 0,
          ferro: 0,
          trinco: 'quebrado',
          tipo_madeira: 'bambu',
          horario: 10,
          temperatura: 200,
          casca: 'fragil'
        };
        try {
          fn(this._buildSandboxEnv(falsyLogs, falsyCtx));
          const firedWhenFalse = lesson.expectedOutput.some(expected => falsyLogs.includes(expected));
          if (firedWhenFalse) {
            return {
              success: false,
              logs,
              message: 'Atenção! Sua ação executou mesmo quando a condição era falsa. Coloque a ação DENTRO do bloco `if ... then ... end`!'
            };
          }
        } catch (_) {
          // Ignora erro no caso de teste falso se for apenas ramo não usado
        }
      }

      // Propósito obrigatório: código certo entrega o objeto, mas a
      // missão só conclui (finalizeLesson) após colocar/inserir/usar.
      const pendingPurpose = Boolean(
        isSuccess && options.deferCompletion && !this.completedLessons.has(lesson.id)
      );
      if (isSuccess && !pendingPurpose && !options.expectedOutput) {
        if (!this.finalizeLesson(lesson.id)) {
          // Repetição de lição já concluída mantém o comportamento antigo.
          this.playerXP += lesson.rewardXP;
          this.playerGold += lesson.rewardGold;
        }
      }

      const diff = isSuccess ? null : this._buildHumanDiff(lesson, logs);

      return {
        success: isSuccess,
        pendingPurpose,
        lessonId: lesson.id,
        logs,
        diff,
        message: isSuccess
          ? (pendingPurpose
            ? `Código certo! Você ganhou ${lesson.unlockedAssetName}. Agora cumpra o pedido do mestre para concluir a missão.`
            : `Desafio concluído com sucesso! Recompensa: ${lesson.rewardDesc}`)
          : (diff?.diagnosis || `O código foi executado, mas a receita não produziu o item esperado! Verifique se conectou todos os blocos necessários e se os valores estão corretos.`),
        rewardXP: lesson.rewardXP,
        rewardGold: lesson.rewardGold,
        unlockedAssetId: lesson.unlockedAssetId,
        unlockedAssetName: lesson.unlockedAssetName,
        unlockedCategory: lesson.unlockedCategory,
        extraUnlockedAssetIds: lesson.extraUnlockedAssetIds || []
      };
    } catch (err) {
      const friendlyMessage = this.translateErrorMessage(err, scriptCode);
      return {
        success: false,
        error: err.message,
        message: friendlyMessage
      };
    }
  }
}

export default BlocklyLuaSystem;
