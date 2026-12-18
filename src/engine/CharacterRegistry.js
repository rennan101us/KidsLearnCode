/**
 * Character Registry - KidsLearnCode
 * Gerencia os 8 heróis jogáveis e os 9 NPCs mestres de construção e desafios de código.
 */

import { MASTER_NPC_CONFIGS, generateNPCAppearance } from './animation/NPCAppearanceGenerator.js';

// 8 Heróis da Ilha Lua com aparências modulares completas e horários de aparição
export const PLAYABLE_HEROES = [
  {
    id: "char_wolf_hunter_m",
    name: "Ragnar, o Caçador",
    role: "Guardião da Floresta & Rastreador",
    category: "hunter",
    timeOfDay: "day", // Aparece de dia / manhã
    avatarConfig: MASTER_NPC_CONFIGS.char_wolf_hunter_m,
    greeting: "Saudações. A brisa da manhã sempre traz pistas novas pela mata — fique de olho nas trilhas."
  },
  {
    id: "char_wolf_hunter_f",
    name: "Lyra, a Rastreadora",
    role: "Exploradora de Trilhas Selvagens",
    category: "hunter",
    timeOfDay: "day", // Aparece de dia / manhã
    avatarConfig: MASTER_NPC_CONFIGS.char_wolf_hunter_f,
    greeting: "Oi! Adoro essa hora em que o sol bate nas folhas. Cada pegada na terra conta uma historinha."
  },
  {
    id: "char_bat_vampire_m",
    name: "Vlad, o Andarilho Noturno",
    role: "Guardião das Sombras & Noite",
    category: "vampire",
    timeOfDay: "night", // Aparece apenas à noite
    avatarConfig: MASTER_NPC_CONFIGS.char_bat_vampire_m,
    greeting: "A noite esconde muita coisa... mas só fala com quem sabe ficar em silêncio."
  },
  {
    id: "char_bat_vampire_f",
    name: "Carmilla, a Dama das Sombras",
    role: "Erudita da Meia-Noite",
    category: "vampire",
    timeOfDay: "night", // Aparece apenas à noite
    avatarConfig: MASTER_NPC_CONFIGS.char_bat_vampire_f,
    greeting: "Boa noite. O luar deixa a ilha bem mais honesta do que a luz do dia, não acha?"
  },
  {
    id: "char_eagle_archer_m",
    name: "Gael, o Vigia dos Ventos",
    role: "Sentinela Celeste & Arqueiro",
    category: "archer",
    timeOfDay: "day", // Aparece de dia / manhã
    avatarConfig: MASTER_NPC_CONFIGS.char_eagle_archer_m,
    greeting: "Vento bom hoje! Lá de cima das falésias dá pra ver quase o arquipélago inteiro."
  },
  {
    id: "char_eagle_archer_f",
    name: "Mira, a Franco-Atiradora",
    role: "Vigia das Alturas",
    category: "archer",
    timeOfDay: "day", // Aparece de dia / manhã
    avatarConfig: MASTER_NPC_CONFIGS.char_eagle_archer_f,
    greeting: "Bom dia. Respiração calma e olho firme — é tudo que a gente precisa pra acertar o alvo."
  },
  {
    id: "char_cat_mage_m",
    name: "Merlin, o Arcanista",
    role: "Estudioso dos Astros Noturnos",
    category: "mage",
    timeOfDay: "night", // Aparece apenas à noite
    avatarConfig: MASTER_NPC_CONFIGS.char_cat_mage_m,
    greeting: "Hmm... se essa estrela mover dois graus pra esquerda... Ah! Oi! Desculpa, tava calculando uma constelação."
  },
  {
    id: "char_cat_witch_f",
    name: "Luna, a Mística Lunar",
    role: "Tecelã de Feitiços Lunares",
    category: "witch",
    timeOfDay: "night", // Aparece apenas à noite
    avatarConfig: MASTER_NPC_CONFIGS.char_cat_witch_f,
    greeting: "Hihi! Pelo brilho da Lua, eu senti que alguém especial ia passar por aqui hoje!"
  }
];

export const SECONDARY_HERO_NPCS = PLAYABLE_HEROES;

export const VILLAGE_NPCS = [
  {
    id: "npc_monkey_builder",
    name: "Bambu, o Engenheiro",
    role: "Mestre Construtor, Mobília & Casas",
    category: "furniture",
    avatarConfig: MASTER_NPC_CONFIGS.npc_monkey_builder,
    questIds: [
      'bambu_01_chair',
      'bambu_02_table',
      'bambu_03_straw_bed',
      'bambu_04_canopy_bed',
      'bambu_05_tent',
      'bambu_06_cottage'
    ],
    greeting: "E aí, beleza? Eu sou o Bambu! A propósito, aquela casinha ali na ilha agora é sua — pode entrar e decorar do seu jeito! E olha a dica: sempre que você se sentir perdido no que fazer, dá uma olhada na caixa de correios na frente dela. Agora bora botar a mão na massa?",
    masterDialogue: "Show de bola! Você zerou todas as minhas plantas! Agora é só criar e montar a ilha do seu jeito."
  },
  {
    id: "npc_bull_blacksmith",
    name: "Brutus da Bigorna",
    role: "Ferreiro Real, Metal & Fogo",
    category: "forge",
    avatarConfig: MASTER_NPC_CONFIGS.npc_bull_blacksmith,
    questIds: [
      'brutus_01_training_dummy',
      'brutus_02_warmer',
      'brutus_03_brazier',
      'brutus_04_boulder'
    ],
    greeting: "Hmph. Chega perto da forja só se aguentar o calor. Sou Brutus. Aqui o ferro só respeita conta bem feita.",
    masterDialogue: "Hmph... Nada mal. Você pegou o jeito da bigorna. Todas as minhas receitas são suas."
  },
  {
    id: "npc_rabbit_farmer",
    name: "Flora dos Brotos",
    role: "Herbalista, Frutas & Flora da Ilha",
    category: "nature",
    avatarConfig: MASTER_NPC_CONFIGS.npc_rabbit_farmer,
    questIds: [
      'flora_01_energy_berry',
      'flora_02_wheat',
      'flora_03_berry_bush',
      'flora_04_oak_tree',
      'flora_05_pine_tree'
    ],
    greeting: "Oi, meu bem! Eu sou a Flora. Tava aqui conversando com os brotinhos — quer aprender a fazer o jardim florescer com Lua?",
    masterDialogue: "Ai, que lindeza! A ilha inteira tá mais verdinha por sua causa. Pode plantar tudo o que seu coração quiser!"
  },
  {
    id: "npc_alligator_ferryman",
    name: "Barnabé, o Barqueiro",
    role: "Cercados, Portões & Cais de Madeira",
    category: "structures",
    avatarConfig: MASTER_NPC_CONFIGS.npc_alligator_ferryman,
    questIds: [
      'barnabe_01_fence',
      'barnabe_02_gate',
      'barnabe_03_bridge_h',
      'barnabe_04_bridge_v'
    ],
    greeting: "Ora, chegou em boa hora. Sou Barnabé. Se o assunto for rio, ponte ou travessia, é comigo mesmo.",
    masterDialogue: "Serviço limpo e firme, do jeito que eu gosto. Nosso cais e nossas pontes agora aguentam qualquer maré."
  },
  {
    id: "npc_penguin_angler",
    name: "Pingo dos Icebergs",
    role: "Guia Glacial, Gelo & Elementos Aquáticos",
    category: "animated",
    avatarConfig: MASTER_NPC_CONFIGS.npc_penguin_angler,
    questIds: [
      'pingo_01_ice_tile',
      'pingo_02_snow_pine',
      'pingo_03_water_flow',
      'pingo_04_waterfall'
    ],
    greeting: "Brrr! Oiê! Eu sou o Pingo! Não repara no friozinho não — bora brincar com gelo, neve e água cristalina?",
    masterDialogue: "UHUUL! Você mandou super bem! Agora a ilha toda pode ter gelinho, pinheiros nevados e um poço cheio de água cristalina!"
  },
  {
    id: "npc_chameleon_magician",
    name: "Cromos, o Tecelão de Cores",
    role: "Pisos, Pavimentações & Terrenos",
    category: "ground",
    avatarConfig: MASTER_NPC_CONFIGS.npc_chameleon_magician,
    questIds: [
      'cromos_01_dirt_track',
      'cromos_02_cobblestone',
      'cromos_03_wood_planks',
      'cromos_04_flower_grass',
      'cromos_05_sand_beach',
      'cromos_06_stone_mosaic'
    ],
    greeting: "Olá, estrela! Sou Cromos. Olha esse chão sem graça... vamos dar um toque de estilo e cor nessa ilha?",
    masterDialogue: "Um arraso absoluto! Que paleta, que bom gosto! A ilha inteira virou uma passarela digna de você."
  },
  {
    id: "npc_shark_surfer",
    name: "Kai, o Tubarão das Ondas",
    role: "Infraestrutura da Vila, Desníveis & Poços",
    category: "structures",
    avatarConfig: MASTER_NPC_CONFIGS.npc_shark_surfer,
    questIds: [
      'kai_01_lantern_post',
      'kai_02_water_well',
      'kai_03_stairs_wood',
      'kai_04_ramp_stone'
    ],
    greeting: "E aí, fera! Sou o Kai. Bora dar um trato nessa ilha com luzes, poços e umas rampas iradas?",
    masterDialogue: "Mandou bem demais! A ilha ficou no capricho, toda conectada. Valeu pela moral!"
  },
  {
    id: "npc_owl_professor",
    name: "Dr. Arquimedes",
    role: "Grão-Mestre da Academia, Fogo & Terminal",
    category: "magic",
    avatarConfig: MASTER_NPC_CONFIGS.npc_owl_professor,
    questIds: [
      'arquimedes_01_terminal',
      'arquimedes_02_campfire',
      'arquimedes_03_lava'
    ],
    greeting: "Saudações. Sou o Dr. Arquimedes. Se busca compreender os fundamentos da lógica Lua — e até o calor vulcânico —, comece por aqui.",
    masterDialogue: "Excelente dedução e domínio técnico. Concluiu todo o meu currículo com louvor."
  },
  {
    id: "npc_turtle_elder",
    name: "Mestre Casco",
    role: "Guardião Ancestral, Ovos & Ninhos de Dragão",
    category: "dragons",
    avatarConfig: MASTER_NPC_CONFIGS.npc_turtle_elder,
    questIds: [
      'casco_01_incubator',
      'casco_02_whistle',
      'casco_03_egg_earth',
      'casco_04_egg_tide',
      'casco_05_egg_wind'
    ],
    greeting: "Chegue sem pressa... Eu sou o Mestre Casco. A terra guarda a memória dos dragões — sente aqui que eu te mostro como escutá-los.",
    masterDialogue: "Os ventos e os dragões já reconhecem seus passos. Seu caminho com os antigos está completo."
  }
];

export const MASTER_SEQUENCE_IDS = [
  'npc_monkey_builder',
  'npc_turtle_elder',
  'npc_rabbit_farmer',
  'npc_chameleon_magician',
  'npc_alligator_ferryman',
  'npc_penguin_angler',
  'npc_bull_blacksmith',
  'npc_owl_professor',
  'npc_shark_surfer'
];

export function getNPCData(npcId) {
  const found = VILLAGE_NPCS.find(n => n.id === npcId) || 
                SECONDARY_HERO_NPCS.find(n => n.id === npcId) ||
                PLAYABLE_HEROES.find(n => n.id === npcId);
  if (found) return found;
  if (MASTER_NPC_CONFIGS[npcId]) {
    return {
      id: npcId,
      name: MASTER_NPC_CONFIGS[npcId].name || npcId,
      role: 'Herói da Ilha',
      category: 'hero',
      avatarConfig: MASTER_NPC_CONFIGS[npcId]
    };
  }
  return {
    id: npcId,
    name: npcId,
    role: 'Morador da Ilha',
    category: 'villager',
    avatarConfig: generateNPCAppearance(npcId, 'villager')
  };
}

/**
 * Returns true if and only if this NPC has a quest available to be done right now.
 */
export function hasAvailableQuestForNpc(npcId, blocklySystem = null) {
  if (!blocklySystem && typeof window !== 'undefined') {
    blocklySystem = window.gameBlocklySystem;
  }
  if (!blocklySystem) return false;

  const npcData = getNPCData(npcId);
  if (!npcData || !npcData.questIds || npcData.questIds.length === 0) {
    return false;
  }

  const prog = blocklySystem.getNpcProgress(npcId);
  if (!prog || prog.totalCount === 0 || prog.isFinished) {
    return false;
  }

  // Act/Island-based progression check (aligned with StoryProgressionManager)
  const storyManager = typeof window !== 'undefined' ? window.game?.storyManager : null;
  const dragonManager = typeof window !== 'undefined' ? window.game?.dragonManager : null;
  if (storyManager && typeof storyManager.canInteractWithMaster === 'function') {
    const access = storyManager.canInteractWithMaster(npcId, blocklySystem, dragonManager);
    if (access && !access.allowed) return false;
    return true;
  }

  // Fallback when StoryProgressionManager is not mounted yet (e.g., isolated tests)
  const completed = blocklySystem.completedLessons || new Set();
  if (npcId === 'npc_monkey_builder') return true;
  const hasBambuIntro = completed.has('bambu_01_chair') && completed.has('bambu_02_table');
  if (npcId === 'npc_turtle_elder') return hasBambuIntro;
  if (npcId === 'npc_rabbit_farmer' || npcId === 'npc_chameleon_magician' || npcId === 'npc_alligator_ferryman') {
    return hasBambuIntro && completed.has('casco_01_incubator');
  }
  return true;
}

export const CharacterRegistry = {
  PLAYABLE_HEROES,
  VILLAGE_NPCS,
  SECONDARY_HERO_NPCS,
  MASTER_SEQUENCE_IDS,
  getNPCData,
  hasAvailableQuestForNpc
};

export default CharacterRegistry;
