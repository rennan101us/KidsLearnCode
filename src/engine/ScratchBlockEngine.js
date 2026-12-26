/**
 * ScratchBlockEngine - KidsLearnCode
 * Engine de Blocos Visuais de Quebra-Cabeça (Drag & Drop estilo Code Kit / Blockly).
 * Permite arrastar peças com encaixes puzzle para a mesa de montagem,
 * aninhar blocos de repetição e condição, e ver a transformação do código Lua em tempo real ao lado.
 * Todas as legendas, dicas (mouse hover) e interações são 100% em Português Brasileiro (PT-BR).
 */

import { soundFX } from './SoundFX.js';
import { ISLAND_ART_DIR } from './IslandArt.js';

export const BLOCK_CATEGORIES = {
  variables: { 
    id: 'variables', 
    name: 'Variáveis (local)', 
    color: '#EA580C', 
    darkColor: '#C2410C', 
    accentColor: '#ffedd5',
    description: 'Guarde dados e materiais em variáveis usando local (ex: local material = "carvalho").'
  },
  actions: { 
    id: 'actions', 
    name: 'Ações', 
    color: '#0284C7', 
    darkColor: '#0369A1', 
    accentColor: '#e0f2fe',
    description: 'Chame funções para fabricar móveis, forjar equipamentos, plantar e construir na ilha.'
  },
  conditions: { 
    id: 'conditions', 
    name: 'Condições (if / else)', 
    color: '#059669', 
    darkColor: '#047857', 
    accentColor: '#d1fae5',
    description: 'Verifique uma condição com if ... then (e opcionalmente else) antes de executar uma ação.'
  },
  loops: { 
    id: 'loops', 
    name: 'Repetição (for / while)', 
    color: '#7C3AED', 
    darkColor: '#6D28D9', 
    accentColor: '#ede9fe',
    description: 'Repita comandos automaticamente usando for ... do ou while ... do.'
  },
  functions: { 
    id: 'functions', 
    name: 'Funções (function)', 
    color: '#DB2777', 
    darkColor: '#BE185D', 
    accentColor: '#fce7f3',
    description: 'Agrupe passos em uma função reutilizável com function ... end e return.'
  }
};

/**
 * Dicionário PT-BR de Nomes e Descrições para Itens, Materiais e Ações
 */
export const PT_BR_DICTIONARY = {
  // Materiais & Madeiras
  material: { name: 'material', desc: 'Variável que guarda o material a usar.' },
  metal: { name: 'metal', desc: 'Variável que guarda o metal a usar.' },
  tampo: { name: 'tampo', desc: 'Variável que guarda o material do tampo.' },
  azul: { name: 'Azul', desc: 'Amostra de cor azul.' },
  vermelho: { name: 'Vermelho', desc: 'Amostra de cor vermelha.' },
  carvalho: { name: 'Carvalho', desc: 'Madeira nobre e resistente da floresta.' },
  pinheiro: { name: 'Pinheiro', desc: 'Madeira perfumada das colinas boreais.' },
  madeira_macica: { name: 'Madeira Maciça', desc: 'Blocos espessos para tampos e estruturas fortes.' },
  ferro: { name: 'Ferro', desc: 'Metal fundido para lâminas e ferramentas.' },
  ferro_puro: { name: 'Ferro Puro', desc: 'Lingote de ferro puro de alta resistência.' },
  ouro: { name: 'Ouro', desc: 'Metal precioso reluzente para adornos reais.' },
  cobre: { name: 'Cobre', desc: 'Metal flexível ideal para regadores e fivelas.' },
  cristal: { name: 'Cristal Astral', desc: 'Gema mística com canalização de energia.' },
  veio_mineral: { name: 'Veio Mineral', desc: 'Rocha rica em minérios e metais preciosos.' },
  palha: { name: 'Palha Seca', desc: 'Fibras vegetais confortáveis para esteiras e camas.' },
  veludo: { name: 'Veludo Nobre', desc: 'Tecido macio de alta nobreza para camas com dossel.' },
  linha_seda: { name: 'Linha de Seda', desc: 'Fio forte e resistente para varas de pesca.' },
  bambu_flexivel: { name: 'Bambu Flexível', desc: 'Haste natural curvável para pesca artesanal.' },
  fina_encantada: { name: 'Malha Encantada', desc: 'Rede mágica para capturar pequenos insetos.' },
  esmeralda: { name: 'Verde Esmeralda', desc: 'Pigmento botânico das copas de pinheiros.' },
  petala_azul: { name: 'Pétala Azul', desc: 'Flores silvestres azuis para gramados.' },
  petala_amarela: { name: 'Pétala Dourada', desc: 'Flores campestres amarelas.' },
  geometrico_azul: { name: 'Geométrico Azul', desc: 'Padrão nobre de ardósia azul e mármore.' },
  rocha_solida: { name: 'Rocha Sólida', desc: 'Casca mineralizada para choque de ovos de dragão.' },
  perola_azul: { name: 'Pérola Azul', desc: 'Gema marinha brilhante das marés.' },
  espuma_mar: { name: 'Espuma do Mar', desc: 'Essência aquática das ondas oceânicas.' },
  celeste: { name: 'Elemento Celeste', desc: 'Ventos etéreos para dragões alados.' },
  terra_dourada: { name: 'Terra Dourada', desc: 'Chão batido aconchegante para trilhas.' },
  articulado: { name: 'Trinco Articulado', desc: 'Dobradiça reforçada com fechamento suave.' },

  // Forja de Ferro, Metal, Fogo & Glacial
  training_dummy_straw: { name: 'Boneco de Treino Reforçado', desc: 'Alvo reforçado em ferro para treinar as habilidades dos dragões.' },
  item_portable_warmer: { name: 'Aquecedor Portátil de Metal', desc: 'Aquecedor forjado em metal para reaquecer ovos de dragão.' },
  struct_magma_brazier: { name: 'Braseiro de Magma', desc: 'Braseiro de ferro e fogo vulcânico para iluminar e aquecer acampamentos.' },
  item_energy_berry: { name: 'Fruta Energética', desc: 'Fruta mágica que restaura a energia dos dragões em campo.' },
  tile_ground_ice: { name: 'Piso de Gelo Translúcido', desc: 'Piso glacial brilhante moldado nos mares do sul.' },
  nature_pine_snow: { name: 'Pinheiro Nevado', desc: 'Pinheiro coberto de neve típico da Ilha Glacial.' },
  feature_lua_terminal: { name: 'Grimório & Terminal Lua', desc: 'Terminal ancestral para execução de magias e códigos.' },
  dragon_whistle_call: { name: 'Apito de Dragão', desc: 'Apito sagrado para invocar e montar seu dragão.' },

  // Móveis & Estruturas
  prop_chair_wood: { name: 'Cadeira de Madeira', desc: 'Assento confortável de carvalho para interiores e jardins.' },
  prop_table_crafting: { name: 'Mesa de Estudos', desc: 'Mesa espaçosa de 4 pernas para projetos e alquimia.' },
  prop_3d_printer: { name: 'Impressora 3D da Ilha', desc: 'Imprime criações programadas em Lua, uma unidade por vez.' },
  prop_bed_straw: { name: 'Cama Rústica de Palha', desc: 'Cama de palha e peles para descanso dos aventureiros.' },
  prop_bed_canopy: { name: 'Cama Real com Dossel', desc: 'Cama nobre ornada com cortinas de veludo.' },
  prop_tent_adventurer: { name: 'Tenda de Acampamento', desc: 'Abrigo de lona fixado com 4 estacas resistentes.' },
  prop_house_cottage: { name: 'Casa Pequena de Enxaimel', desc: 'Casa aconchegante com alvenaria e vigas de madeira.' },
  struct_fence_wood_segment: { name: 'Cerca de Madeira Rústica', desc: 'Módulo de cerca para delimitar áreas e proteger jardins.' },
  struct_fence_wood_gate: { name: 'Portão de Cerca de Madeira', desc: 'Portão articulado com trinco de segurança.' },
  struct_bridge_wood_horiz: { name: 'Ponte de Madeira (Horizontal)', desc: 'Ponte resistente para atravessar rios leste-oeste.' },
  struct_wooden_pier: { name: 'Cais de Madeira', desc: 'Cais resistente para embarcar no Baleio.' },
  struct_bridge_wood_vert: { name: 'Ponte de Madeira (Vertical)', desc: 'Ponte resistente para travessias norte-sul.' },
  struct_lantern_post: { name: 'Poste de Iluminação Medieval', desc: 'Poste com lanterna a óleo para iluminar caminhos noturnos.' },
  struct_water_well: { name: 'Poço de Pedra da Vila', desc: 'Reservatório comunitário de água potável límpida.' },
  struct_stairs_wood: { name: 'Escada de Madeira Nobre', desc: 'Escada de 4 degraus para subir colinas e desníveis.' },
  struct_ramp_stone: { name: 'Rampa de Pedra / Acesso', desc: 'Rampa suave para transporte e subida em colinas.' },
  prop_dragon_incubator: { name: 'Ninho Incubador de Dragão', desc: 'Ninho térmico para chocar ovos sagrados.' },
  prop_animated_campfire: { name: 'Fogueira de Acampamento', desc: 'Fogueira acesa com chamas vivas para aquecer noites frias.' },

  // Natureza & Pisos
  seed_wheat_packet: { name: 'Sementes de Trigo Dourado', desc: 'Pacote de sementes nutritivas para agricultura.' },
  nature_berry_bush: { name: 'Arbusto com Frutas Vermelhas', desc: 'Arbusto fértil que brota amoras silvestres doces.' },
  nature_oak_tree: { name: 'Carvalho Antigo', desc: 'Árvore majestosa de copa ampla para sombra e madeira.' },
  nature_pine_tree: { name: 'Pinheiro Nórdico', desc: 'Árvore perene verde-esmeralda típica de montanhas.' },
  nature_rock_boulder: { name: 'Formação de Rocha Mineral', desc: 'Rocha sólida rica em depósitos minerais.' },
  tile_ground_dirt_track: { name: 'Trilha de Terra Batida', desc: 'Piso de terra batida para estradas da vila.' },
  tile_ground_cobblestone: { name: 'Caminho de Paralelepípedo', desc: 'Pavimento clássico de pedras assentadas com musgo.' },
  tile_ground_wood_planks: { name: 'Tabuado de Madeira Rústica', desc: 'Piso de tábuas de carvalho para interiores e decks.' },
  tile_ground_flower_grass: { name: 'Grama Florida Silvestre', desc: 'Gramado verdejante decorado com pétalas coloridas.' },
  tile_ground_sand_beach: { name: 'Areia Dourada de Praia', desc: 'Areia fina litorânea para margens e praias.' },
  tile_ground_stone_mosaic: { name: 'Mosaico Real de Pedra', desc: 'Piso luxuoso com mosaico geométrico refinado.' },
  tile_animated_water_flow: { name: 'Ladrilho de Água Cristalina', desc: 'Água corrente animada com ondas límpidas.' },
  tile_animated_waterfall: { name: 'Queda d\'Água / Cachoeira', desc: 'Cachoeira vertical com espuma e borrifos de água.' },
  tile_animated_lava_bubble: { name: 'Ladrilho de Lava Vulcânica', desc: 'Magma incandescente com bolhas borbulhantes.' },
  dragon_egg_earth: { name: 'Ovo de Dragão Terrestre', desc: 'Ovo pesado protegido por casca de rocha mineral.' },
  dragon_egg_tide: { name: 'Ovo de Dragão Aquático', desc: 'Ovo encantado pelas marés com brilho perolado.' },
  dragon_egg_wind: { name: 'Ovo de Dragão Voador', desc: 'Ovo consagrado aos céus que canaliza rajadas de vento.' }
};

const BLOCK_ART_IDS = {
  carvalho: 'wood_log',
  madeira: 'wood_log',
  wood: 'wood_log',
  pinheiro: 'wood_pine',
  pine: 'wood_pine',
  madeira_macica: 'wood_solid',
  ferro: 'iron_ingot',
  ferro_puro: 'iron_ingot',
  iron: 'iron_ingot',
  ouro: 'gold_ingot',
  gold: 'gold_ingot',
  cobre: 'copper_ingot',
  cristal: 'astral_crystal',
  veio_mineral: 'nature_rock_boulder',
  palha: 'soft_hay',
  veludo: 'velvet',
  linha_seda: 'silk_thread',
  bambu_flexivel: 'flexible_bamboo',
  fina_encantada: 'enchanted_mesh',
  petala_azul: 'petal_blue',
  petala_amarela: 'petal_gold',
  geometrico_azul: 'tile_ground_stone_mosaic',
  rocha_solida: 'stone',
  perola_azul: 'blue_pearl',
  espuma_mar: 'sea_foam',
  celeste: 'celestial_essence',
  terra_dourada: 'tile_ground_dirt_track',
  articulado: 'gate_latch',
  'flower-magic': 'magic_flower'
};

const BLOCK_SWATCHES = { azul: '#568bc4', vermelho: '#cf6457', esmeralda: '#319471' };
const HTML_ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => HTML_ENTITIES[char]);
}

function blockArtId(value) {
  return Object.hasOwn(BLOCK_ART_IDS, value) ? BLOCK_ART_IDS[value] : value;
}

function getBlockArt(value, manifest) {
  const icon = manifest[blockArtId(value)]?.icone;
  if (icon) {
    const name = PT_BR_DICTIONARY[value]?.name || value.replaceAll('_', ' ');
    return `<img class="codekit-option-art" src="${escapeHtml(ISLAND_ART_DIR + icon)}" alt="${escapeHtml(name)}" title="${escapeHtml(name)}" draggable="false">`;
  }
  const swatch = Object.hasOwn(BLOCK_SWATCHES, value) && BLOCK_SWATCHES[value];
  return swatch ? `<span class="codekit-option-swatch" style="--option-color: ${swatch}" aria-hidden="true"></span>` : '';
}

export function getBlockOptionVisual(value, manifest = {}) {
  const text = String(value ?? '').trim();
  const key = text.replace(/^["']|["']$/g, '').toLowerCase();
  const entry = PT_BR_DICTIONARY[key];
  const label = entry?.name || text.replaceAll('_', ' ');
  const desc = entry?.desc || (text ? `Opção: ${label}` : 'Valor padrão');
  const tokens = new Set(text.toLowerCase().match(/[a-z_][\w-]*/g) || []);
  const icon = getBlockArt(key, manifest) || [...tokens].map(token => getBlockArt(token, manifest)).join('');
  return { icon, label, title: label ? `${label}: ${desc}` : 'Opção padrão', desc };
}

export class ScratchBlockEngine {
  constructor(options = {}) {
    this.assetLoader = options.assetLoader;
    this.workspaceEl = options.workspaceEl || null;
    this.paletteEl = options.paletteEl || null;
    this.codeOutputEl = options.codeOutputEl || null;
    this.syntaxDisplayEl = options.syntaxDisplayEl || null;
    this.blocksInWorkspace = []; // Array of top-level block objects or nested trees
    this.draggedBlockTemplate = null;
    this.draggedWorkspaceBlockId = null;
    this.dragDropTarget = null;
    this.onCodeChange = options.onCodeChange || null;
    this.activeCategory = 'all';

    this.availableBlocks = [];
    this.initDefaultBlockCatalog();
  }

  initDefaultBlockCatalog() {
    this.availableBlocks = [
      // 1. Variáveis (local)
      {
        id: 'var_material',
        category: 'variables',
        type: 'statement',
        label: 'local material = [VAL]',
        title: 'Variável (local): Define o material base para fabricações e construções.',
        defaultValues: { VAL: 'carvalho' },
        options: { VAL: ['carvalho', 'pinheiro', 'madeira_macica', 'ferro_puro', 'cobre', 'veio_mineral'] },
        toLua: (b) => `local material = "${b.values.VAL || 'carvalho'}"`
      },
      {
        id: 'var_custom',
        category: 'variables',
        type: 'statement',
        label: 'local [NAME] = [VAL]',
        title: 'Variável Customizada (local): Cria uma variável com nome e valor à sua escolha.',
        defaultValues: { NAME: 'quantidade', VAL: '5' },
        toLua: (b) => {
          const v = b.values.VAL !== undefined ? b.values.VAL : '0';
          const isNum = !isNaN(Number(v)) && String(v).trim() !== '';
          return `local ${b.values.NAME || 'var'} = ${isNum ? v : `"${v}"`}`;
        }
      },

      // 2. Ações
      {
        id: 'act_fabricar_movel',
        category: 'actions',
        type: 'statement',
        label: 'fabricar_movel([ITEM], [MAT])',
        title: 'Ação: Constrói móveis artesanais combinando o modelo do item e o material escolhido.',
        defaultValues: { ITEM: 'prop_chair_wood', MAT: 'material' },
        options: {
          ITEM: ['prop_chair_wood', 'prop_table_crafting', 'prop_bed_straw', 'prop_bed_canopy', 'prop_tent_adventurer', 'prop_house_cottage'],
          MAT: ['material', '"carvalho"', '"pinheiro"', '"madeira_macica"', '"ferro"']
        },
        toLua: (b) => {
          const mat = b.values.MAT || 'material';
          return `fabricar_movel("${b.values.ITEM || 'prop_chair_wood'}", ${mat})`;
        }
      },
      {
        id: 'act_forjar_equipamento',
        category: 'actions',
        type: 'statement',
        label: 'forjar_equipamento([EQUIP])',
        title: 'Ação de Ferraria: Forja peças de ferro, metal e fogo para apoiar seus dragões.',
        defaultValues: { EQUIP: 'training_dummy_straw' },
        options: { EQUIP: ['training_dummy_straw', 'item_portable_warmer', 'struct_magma_brazier'] },
        toLua: (b) => `forjar_equipamento("${b.values.EQUIP || 'training_dummy_straw'}", "ferro_puro")`
      },
      {
        id: 'act_plantar_arbusto',
        category: 'actions',
        type: 'statement',
        label: 'plantar_arbusto([ARBUSTO])',
        title: 'Ação Botânica: Cultiva arbustos, flores e árvores na ilha.',
        defaultValues: { ARBUSTO: 'nature_berry_bush' },
        options: { ARBUSTO: ['nature_berry_bush', 'nature_oak_tree', 'nature_pine_tree', 'flower-magic'] },
        toLua: (b) => `plantar_arbusto("${b.values.ARBUSTO || 'nature_berry_bush'}")`
      },
      {
        id: 'act_fincar_cerca',
        category: 'actions',
        type: 'statement',
        label: 'fincar_cerca([POS])',
        title: 'Ação Estrutural: Finca mourões de cerca para delimitar pastos e jardins.',
        defaultValues: { POS: 'i' },
        toLua: (b) => `fincar_cerca("struct_fence_wood_segment", ${b.values.POS || 'i'})`
      },
      {
        id: 'act_assentar_piso',
        category: 'actions',
        type: 'statement',
        label: 'assentar_piso([PISO])',
        title: 'Ação de Pavimentação: Pinta e assenta novos tipos de pisos e terrenos no mapa.',
        defaultValues: { PISO: 'tile_ground_dirt_track' },
        options: { PISO: ['tile_ground_dirt_track', 'tile_ground_cobblestone', 'tile_ground_wood_planks', 'tile_ground_flower_grass', 'tile_ground_sand_beach', 'tile_ground_stone_mosaic'] },
        toLua: (b) => `assentar_piso("${b.values.PISO || 'tile_ground_dirt_track'}")`
      },

      // 3. Condicionais (if / else)
      {
        id: 'cond_if_simple',
        category: 'conditions',
        type: 'container',
        label: 'if [COND] then',
        title: 'Condicional (if ... then ... end): Executa os blocos internos apenas se a condição for verdadeira.',
        defaultValues: { COND: 'palha >= 5' },
        options: { COND: ['palha >= 5', 'ferro >= 5', 'madeira >= 8', 'ouro >= 10', 'amizade >= 50'] },
        children: [],
        toLua: (b, engine) => {
          const inner = engine.transpileBlockList(b.children || [], '  ');
          return `if ${b.values.COND || 'true'} then\n${inner ? inner + '\n' : '  -- encaixe uma acao aqui\n'}end`;
        }
      },
      {
        id: 'cond_if_else',
        category: 'conditions',
        type: 'container',
        hasElse: true,
        label: 'if [COND] then',
        title: 'Condicional com senão (if ... then ... else ... end): Escolhe entre dois caminhos conforme a condição.',
        defaultValues: { COND: 'ferro >= 5' },
        options: { COND: ['ferro >= 5', 'madeira >= 8 and veludo >= 2', 'palha >= 5', 'ouro >= 10'] },
        children: [],
        elseChildren: [],
        toLua: (b, engine) => {
          const inner = engine.transpileBlockList(b.children || [], '  ');
          const elseInner = engine.transpileBlockList(b.elseChildren || [], '  ');
          return `if ${b.values.COND || 'true'} then\n${inner ? inner + '\n' : '  -- encaixe a acao do if aqui\n'}else\n${elseInner ? elseInner + '\n' : '  -- encaixe a acao do else aqui\n'}end`;
        }
      },

      // 4. Loops & Repetição (for / while)
      {
        id: 'loop_for',
        category: 'loops',
        type: 'container',
        label: 'for i = 1, [COUNT] do',
        title: 'Laço de Repetição (for ... do ... end): Repete os blocos internos o número de vezes configurado.',
        defaultValues: { COUNT: '4' },
        children: [],
        toLua: (b, engine) => {
          const inner = engine.transpileBlockList(b.children || [], '  ');
          return `for i = 1, ${b.values.COUNT || 4} do\n${inner ? inner + '\n' : '  -- encaixe uma acao aqui\n'}end`;
        }
      },
      {
        id: 'loop_while',
        category: 'loops',
        type: 'container',
        label: 'while [COND] do',
        title: 'Laço Condicional (while ... do ... end): Repete os blocos internos enquanto a condição for verdadeira.',
        defaultValues: { COND: 'energia > 0' },
        options: { COND: ['energia > 0', 'palha < 5', 'ferro < 5', 'calor_metal < 3'] },
        children: [],
        toLua: (b, engine) => {
          const inner = engine.transpileBlockList(b.children || [], '  ');
          return `while ${b.values.COND || 'false'} do\n${inner ? inner + '\n' : '  -- encaixe uma acao aqui\n'}end`;
        }
      },

      // 5. Funções (function)
      {
        id: 'func_define',
        category: 'functions',
        type: 'container',
        label: 'function [NAME]()',
        title: 'Função (function ... end): Cria um bloco de código reutilizável.',
        defaultValues: { NAME: 'construir_estrutura' },
        children: [],
        toLua: (b, engine) => {
          const inner = engine.transpileBlockList(b.children || [], '  ');
          return `function ${b.values.NAME || 'minha_funcao'}()\n${inner ? inner + '\n' : '  -- acoes da funcao\n'}end`;
        }
      }
    ];
  }

  setPaletteContainer(el) {
    this.paletteEl = el;
    this.renderPalette();
  }

  setWorkspaceContainer(el) {
    this.workspaceEl = el;
    this.setupWorkspaceEvents();
    this.renderWorkspace();
  }

  setCodeOutputContainer(editorEl, syntaxDisplayEl = null) {
    this.codeOutputEl = editorEl;
    this.syntaxDisplayEl = syntaxDisplayEl;
    this.updateCodePreview();
  }

  setFilterCategory(catId) {
    this.activeCategory = catId;
    this.renderPalette();
  }

  // Load modular CodeKit blocks for an NPC lesson (supports Teach / Test / Twist-BugHunt)
  loadLessonBlocks(customBlockDefs = null, starterLua = null, lesson = null, pedagogyMode = 'teach') {
    this.currentPedagogyMode = pedagogyMode || 'teach';
    if (customBlockDefs && customBlockDefs.length > 0) {
      this.availableBlocks = [...customBlockDefs];
    } else if (lesson) {
      this.availableBlocks = this.deriveLessonBlocks(lesson, this.currentPedagogyMode);
    } else {
      this.initDefaultBlockCatalog();
    }

    // Em modo 'twist' (Caça ao Bug), pré-carrega um código com bug para o aluno depurar!
    if (this.currentPedagogyMode === 'twist' && lesson) {
      this.blocksInWorkspace = this.buildBuggyStarterBlocks(lesson);
    } else {
      this.blocksInWorkspace = [];
    }

    this.renderPalette();
    this.renderWorkspace();
    this.updateCodePreview();
  }

  /**
   * Constrói um código inicial propositalmente quebrado para desafios 'twist' (Caça ao Bug).
   * Mantém o bug claro, justo e solucionável ajustando 1 valor ou encaixe!
   */
  buildBuggyStarterBlocks(lesson) {
    const required = (this.availableBlocks || []).filter(b => !b.isDistractor);
    if (required.length === 0) return [];

    // 1. Se houver laço `for`: coloca o bloco interno dentro do laço, mas com COUNT = 1 (bug de repetição)
    const loopTmpl = required.find(b => b.category === 'loops' && b.type === 'container');
    if (loopTmpl) {
      const loopInst = this.instantiateBlock(loopTmpl, { COUNT: '1' });
      const others = required.filter(b => b.id !== loopTmpl.id);
      if (others.length > 0) {
        loopInst.children.push(this.instantiateBlock(others[0]));
      }
      const result = [loopInst];
      for (let i = 1; i < others.length; i++) {
        result.push(this.instantiateBlock(others[i]));
      }
      return result;
    }

    // 2. Se houver condicional `if`: coloca o `if` vazio e a ação FORA dele (bug de escopo condicional)
    const ifTmpl = required.find(b => b.category === 'conditions' && b.type === 'container');
    if (ifTmpl) {
      const ifInst = this.instantiateBlock(ifTmpl);
      const others = required.filter(b => b.id !== ifTmpl.id).map(b => this.instantiateBlock(b));
      return [ifInst, ...others];
    }

    // 3. Se houver definição de função: monta o corpo da função, mas OMITE a chamada final (bug: função nunca chamada!)
    const funcTmpl = required.find(b => b.category === 'functions' && b.type === 'container');
    if (funcTmpl) {
      const funcInst = this.instantiateBlock(funcTmpl);
      const bodyBlocks = required.filter(b => b.id !== funcTmpl.id && !b.id.startsWith(`call_${funcTmpl.defaultValues?.NAME}`));
      for (const bodyTmpl of bodyBlocks) {
        funcInst.children.push(this.instantiateBlock(bodyTmpl));
      }
      return [funcInst];
    }

    // 4. Se houver variável + ação: preenche a variável com valor alternativo errado
    const varTmpl = required.find(b => b.category === 'variables');
    if (varTmpl) {
      const altVal = Array.isArray(varTmpl.options?.VAL) && varTmpl.options.VAL.length > 1
        ? varTmpl.options.VAL[1]
        : (typeof varTmpl.defaultValues?.VAL === 'string' && !isNaN(Number(varTmpl.defaultValues.VAL)) ? '0' : 'pinheiro');
      return required.map(b => b.id === varTmpl.id
        ? this.instantiateBlock(b, { VAL: altVal })
        : this.instantiateBlock(b)
      );
    }

    return [this.instantiateBlock(required[0])];
  }

  // Intelligent block derivation for all 42 NPC lessons (+ builds exact expectedPlan AST)
  deriveLessonBlocks(lesson, pedagogyMode = 'teach') {
    const starterLua = lesson.starterLua || '';
    const lines = starterLua.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('--'));

    const derived = [];
    const seenBlockIds = new Set();
    const expectedPlan = [];
    const planStack = [{ node: null, list: expectedPlan }];

    const parseLine = (line, idx) => {
      // 1. Variable definition: local name = "val", local name = 10, local name = { ... }
      const varMatch = line.match(/^local\s+([a-zA-Z_]\w*)\s*=\s*(.*)$/);
      if (varMatch) {
        const varName = varMatch[1];
        let rawVal = varMatch[2].trim();
        const isTable = rawVal.startsWith('{');
        const isStringLiteral = !isTable && (rawVal.startsWith('"') || rawVal.startsWith("'"));
        const isVarReference = !isTable && !isStringLiteral && /^[a-zA-Z_]\w*$/.test(rawVal);
        const cleanVal = isStringLiteral ? rawVal.replace(/^["']|["']$/g, '') : rawVal;

        const blockId = `var_${varName}_${idx}`;
        if (!seenBlockIds.has(blockId)) {
          seenBlockIds.add(blockId);
          const varVisual = getBlockOptionVisual(cleanVal);
          const varLabelPT = PT_BR_DICTIONARY[varName]?.name || varName.replace(/_/g, ' ');

          derived.push({
            id: blockId,
            category: 'variables',
            type: 'statement',
            label: isVarReference ? `local [NAME] = ${cleanVal}` : 'local [NAME] = [VAL]',
            title: `Variável (local): Define o valor de "${varLabelPT}" para ${varVisual.label || cleanVal}.`,
            defaultValues: { NAME: varName, VAL: cleanVal },
            readOnlyFields: isTable ? ['VAL'] : [],
            options: isStringLiteral ? {
              VAL: [cleanVal, 'carvalho', 'pinheiro', 'madeira_macica', 'ferro_puro', 'ouro', 'cobre', 'cristal', 'azul', 'vermelho', 'esmeralda', 'celeste']
            } : {},
            toLua: (b) => {
              const name = b.values.NAME || varName;
              if (isTable) {
                return `local ${name} = ${cleanVal}`;
              }
              if (isVarReference) {
                return `local ${name} = ${b.values.VAL !== undefined ? b.values.VAL : cleanVal}`;
              }
              const val = b.values.VAL !== undefined ? b.values.VAL : cleanVal;
              const isNum = !isNaN(Number(val)) && String(val).trim() !== '';
              return `local ${name} = ${isNum ? val : `"${val}"`}`;
            }
          });
        }
        return;
      }

      // 2. Return statement: return res / retornar res
      const retMatch = line.match(/^(?:return|retornar)\s+(.*)$/);
      if (retMatch) {
        const expr = retMatch[1].trim();
        const blockId = `ret_${idx}`;
        if (!seenBlockIds.has(blockId)) {
          seenBlockIds.add(blockId);
          derived.push({
            id: blockId,
            category: 'functions',
            type: 'statement',
            label: 'return [VAL]',
            title: `Retorno de Função (return): Devolve o valor calculado "${expr}" como resultado final.`,
            defaultValues: { VAL: expr },
            toLua: (b) => `return ${b.values.VAL || expr}`
          });
        }
        return;
      }

      // 3. Conditional: if condition then / se condition entao (detects optional else branch)
      const ifMatch = line.match(/^(?:if\s+(.+)\s+then|se\s+(.+)\s+entao)$/);
      if (ifMatch) {
        const condStr = (ifMatch[1] || ifMatch[2] || '').trim();
        let hasElse = false;
        let depth = 0;
        for (let k = idx + 1; k < lines.length; k++) {
          const nextLine = lines[k];
          if (/^(?:if\s+.+\s+then|se\s+.+\s+entao|for\s+.+\s+do|para\s+.+\s+faca|while\s+.+\s+do|enquanto\s+.+\s+faca|function\s+|funcao\s+)/.test(nextLine)) {
            depth++;
          } else if (nextLine === 'end' || nextLine === 'fim') {
            if (depth === 0) break;
            depth--;
          } else if ((nextLine === 'else' || nextLine === 'senao') && depth === 0) {
            hasElse = true;
            break;
          }
        }
        const blockId = `cond_if_${idx}`;
        if (!seenBlockIds.has(blockId)) {
          seenBlockIds.add(blockId);
          derived.push({
            id: blockId,
            category: 'conditions',
            type: 'container',
            hasElse,
            label: 'if [COND] then',
            title: hasElse
              ? `Condição Lógica Lua (if ... then ... else ... end): Verifica "${condStr}" e escolhe o bloco do if ou do else.`
              : `Condição Lógica Lua (if ... then ... end): Verifica se "${condStr}" antes de executar.`,
            defaultValues: { COND: condStr },
            options: {
              COND: [condStr, 'palha >= 5', 'ferro >= 5', 'madeira >= 8', 'ouro >= 10', 'energia >= 20', 'amizade >= 50', 'horario >= 18', 'temperatura >= 1000']
            },
            children: [],
            elseChildren: [],
            toLua: (b, engine) => {
              const inner = engine.transpileBlockList(b.children || [], '  ');
              if (b.hasElse) {
                const elseInner = engine.transpileBlockList(b.elseChildren || [], '  ');
                return `if ${b.values.COND || condStr} then\n${inner ? inner + '\n' : '  -- encaixe a acao do if aqui\n'}else\n${elseInner ? elseInner + '\n' : '  -- encaixe a acao do else aqui\n'}end`;
              }
              return `if ${b.values.COND || condStr} then\n${inner ? inner + '\n' : '  -- encaixe sua acao aqui\n'}end`;
            }
          });
        }
        return;
      }

      // 4. Loop: for i = 1, N do / para i = 1, N faca (suporta número ou variável como `cristais`)
      const forMatch = line.match(/^(?:for|para)\s+([a-zA-Z_]\w*)\s*=\s*([^,\s]+)\s*,\s*([^\s]+)\s+(?:do|faca)$/);
      if (forMatch) {
        const varI = forMatch[1];
        const countStart = forMatch[2];
        const countEnd = forMatch[3];
        const blockId = `loop_for_${idx}`;
        if (!seenBlockIds.has(blockId)) {
          seenBlockIds.add(blockId);
          derived.push({
            id: blockId,
            category: 'loops',
            type: 'container',
            label: `for ${varI} = ${countStart}, [COUNT] do`,
            title: `Laço de Repetição Lua (for ... do ... end): Repete as ações internas automaticamente.`,
            defaultValues: { COUNT: (pedagogyMode === 'test' && /^\d+$/.test(countEnd) && Number(countEnd) > 1) ? '1' : countEnd },
            expectedValues: { COUNT: countEnd },
            children: [],
            toLua: (b, engine) => {
              const inner = engine.transpileBlockList(b.children || [], '  ');
              return `for ${varI} = ${countStart}, ${b.values.COUNT || countEnd} do\n${inner ? inner + '\n' : '  -- acao do laco\n'}end`;
            }
          });
        }
        return;
      }

      // 4b. Loop: while condition do / enquanto condition faca
      const whileMatch = line.match(/^(?:while\s+(.+)\s+do|enquanto\s+(.+)\s+faca)$/);
      if (whileMatch) {
        const condStr = (whileMatch[1] || whileMatch[2] || '').trim();
        const blockId = `loop_while_${idx}`;
        if (!seenBlockIds.has(blockId)) {
          seenBlockIds.add(blockId);
          derived.push({
            id: blockId,
            category: 'loops',
            type: 'container',
            label: 'while [COND] do',
            title: `Laço Condicional Lua (while ... do ... end): Repete as ações enquanto "${condStr}" for verdadeiro.`,
            defaultValues: { COND: condStr },
            children: [],
            toLua: (b, engine) => {
              const inner = engine.transpileBlockList(b.children || [], '  ');
              return `while ${b.values.COND || condStr} do\n${inner ? inner + '\n' : '  -- acao do while\n'}end`;
            }
          });
        }
        return;
      }

      // 5. Function definition: function name(param) / funcao name(param)
      const funcDefMatch = line.match(/^(?:function|funcao)\s+([a-zA-Z_]\w*)\s*\((.*?)\)$/);
      if (funcDefMatch) {
        const fName = funcDefMatch[1];
        const fParam = funcDefMatch[2];
        const blockId = `func_def_${fName}_${idx}`;
        const fNamePT = fName.replace(/_/g, ' ');
        if (!seenBlockIds.has(blockId)) {
          seenBlockIds.add(blockId);
          derived.push({
            id: blockId,
            category: 'functions',
            type: 'container',
            label: fParam ? `function ${fName}([PARAM])` : `function ${fName}()`,
            title: `Definição de Função Lua (function ... end): Agrupa os passos de ${fNamePT}.`,
            defaultValues: { NAME: fName, PARAM: fParam },
            children: [],
            toLua: (b, engine) => {
              const inner = engine.transpileBlockList(b.children || [], '  ');
              return `function ${fName}(${b.values.PARAM !== undefined ? b.values.PARAM : fParam})\n${inner ? inner + '\n' : '  -- acoes da funcao\n'}end`;
            }
          });
        }
        return;
      }

      // 6. Function / Action call: action(args)
      const callMatch = line.match(/^([a-zA-Z_]\w*)\s*\((.*?)\)$/);
      if (callMatch) {
        const actName = callMatch[1];
        const rawArgs = callMatch[2].trim();
        const blockId = `call_${actName}_${idx}`;
        if (!seenBlockIds.has(blockId)) {
          seenBlockIds.add(blockId);

          if (actName === 'fabricar_movel') {
            const parts = rawArgs.split(',').map(s => s.trim());
            const itemVal = parts[0] ? parts[0].replace(/^["']|["']$/g, '') : (lesson.unlockedAssetId || 'prop_chair_wood');
            const matVal = parts[1] || 'material';

            derived.push({
              id: blockId,
              category: 'actions',
              type: 'statement',
              label: 'fabricar_movel([ITEM], [MAT])',
              title: `Ação de Carpintaria: Constrói a peça de mobília "${PT_BR_DICTIONARY[itemVal]?.name || itemVal}" usando ${matVal}.`,
              defaultValues: { ITEM: itemVal, MAT: matVal },
              options: {
                ITEM: [itemVal, 'prop_chair_wood', 'prop_table_crafting', 'prop_bed_straw', 'prop_bed_canopy', 'prop_tent_adventurer', 'prop_house_cottage'],
                MAT: [matVal, 'material', 'carvalho', 'pinheiro', 'madeira_macica', 'ferro']
              },
              toLua: (b) => {
                const it = b.values.ITEM || itemVal;
                const mt = b.values.MAT || matVal;
                return `fabricar_movel("${it}", ${mt})`;
              }
            });
          } else if (actName === 'fabricar_mesa') {
            const parts = rawArgs.split(',').map(s => s.trim());
            const tampoVal = parts[0] || 'tampo';
            const pernasVal = parts[1] || '4';

            derived.push({
              id: blockId,
              category: 'actions',
              type: 'statement',
              label: 'fabricar_mesa([TAMPO], [PERNAS])',
              title: `Ação de Carpintaria: Fabrica uma mesa de estudos com 4 pernas e tampo de madeira maciça.`,
              defaultValues: { TAMPO: tampoVal, PERNAS: pernasVal },
              options: {
                TAMPO: [tampoVal, 'tampo', 'madeira_macica', 'carvalho', 'pinheiro'],
                PERNAS: ['4', '3', '6']
              },
              toLua: (b) => {
                const tp = b.values.TAMPO || tampoVal;
                const pr = b.values.PERNAS || pernasVal;
                return `fabricar_mesa(${tp}, ${pr})`;
              }
            });
          } else if (actName === 'forjar_equipamento') {
            const parts = rawArgs.split(',').map(s => s.trim());
            const equipVal = parts[0] ? parts[0].replace(/^["']|["']$/g, '') : 'training_dummy_straw';
            const matVal = parts[1] || 'metal';

            derived.push({
              id: blockId,
              category: 'actions',
              type: 'statement',
              label: 'forjar_equipamento([EQUIP], [MAT])',
              title: `Ação de Ferraria: Forja "${PT_BR_DICTIONARY[equipVal]?.name || equipVal}" em ferro e fogo na bigorna.`,
              defaultValues: { EQUIP: equipVal, MAT: matVal },
              options: {
                EQUIP: [equipVal, 'training_dummy_straw', 'item_portable_warmer', 'struct_magma_brazier'],
                MAT: [matVal, 'metal', 'ferro_puro', 'ouro', 'cobre']
              },
              toLua: (b) => `forjar_equipamento("${b.values.EQUIP || equipVal}", ${b.values.MAT || matVal})`
            });
          } else if (actName === 'assentar_piso') {
            const parts = rawArgs.split(',').map(s => s.trim());
            const pisoVal = parts[0] ? parts[0].replace(/^["']|["']$/g, '') : 'tile_ground_dirt_track';
            const soloVal = parts[1] || '';

            derived.push({
              id: blockId,
              category: 'actions',
              type: 'statement',
              label: soloVal ? 'assentar_piso([PISO], [SOLO])' : 'assentar_piso([PISO])',
              title: `Ação de Pavimentação: Assenta o piso "${PT_BR_DICTIONARY[pisoVal]?.name || pisoVal}" no terreno.`,
              defaultValues: { PISO: pisoVal, SOLO: soloVal },
              options: {
                PISO: [pisoVal, 'tile_ground_dirt_track', 'tile_ground_cobblestone', 'tile_ground_wood_planks', 'tile_ground_flower_grass', 'tile_ground_sand_beach', 'tile_ground_stone_mosaic']
              },
              toLua: (b) => {
                const p = b.values.PISO || pisoVal;
                const s = b.values.SOLO || soloVal;
                return s ? `assentar_piso("${p}", ${s})` : `assentar_piso("${p}")`;
              }
            });
          } else {
            // General function or action call
            const actNamePT = PT_BR_DICTIONARY[actName]?.name || actName.replace(/_/g, ' ');
            derived.push({
              id: blockId,
              category: 'actions',
              type: 'statement',
              label: rawArgs ? `${actName}([ARGS])` : `${actName}()`,
              title: `Ação: Chama e executa o comando "${actNamePT}".`,
              defaultValues: { ARGS: rawArgs },
              toLua: (b) => {
                const args = b.values.ARGS !== undefined ? b.values.ARGS : rawArgs;
                return `${actName}(${args})`;
              }
            });
          }
        }
        return;
      }
    };

    lines.forEach((line, idx) => {
      if (line === 'fim' || line === 'end') {
        if (planStack.length > 1) planStack.pop();
        return;
      }
      if (line === 'senao' || line === 'else') {
        const top = planStack[planStack.length - 1];
        if (top && top.node) {
          top.list = top.node.elseChildren;
        }
        return;
      }

      const prevLen = derived.length;
      parseLine(line, idx);
      if (derived.length > prevLen) {
        const tmpl = derived[derived.length - 1];
        const planNode = {
          templateId: tmpl.id,
          template: tmpl,
          expectedValues: { ...(tmpl.expectedValues || tmpl.defaultValues || {}) },
          children: [],
          elseChildren: []
        };
        planStack[planStack.length - 1].list.push(planNode);
        if (tmpl.type === 'container') {
          planStack.push({ node: planNode, list: planNode.children });
        }
      }
    });

    // Fallback: If no blocks were derived, provide standard recipe block
    if (derived.length === 0) {
      const varTmpl = {
        id: `var_${lesson.id || 'mat'}`,
        category: 'variables',
        type: 'statement',
        label: 'local material = [VAL]',
        title: 'Variável (local): Define o material base para o desafio.',
        defaultValues: { VAL: 'carvalho' },
        options: { VAL: ['carvalho', 'pinheiro', 'madeira_macica', 'ferro_puro', 'ouro'] },
        toLua: (b) => `local material = "${b.values.VAL || 'carvalho'}"`
      };
      const actTmpl = {
        id: `act_${lesson.id || 'craft'}`,
        category: 'actions',
        type: 'statement',
        label: `fabricar_movel("${lesson.unlockedAssetId || 'prop_chair_wood'}", material)`,
        title: `Ação: Fabrica o item ${lesson.unlockedAssetName || 'Item Especial'}.`,
        defaultValues: {},
        toLua: () => `fabricar_movel("${lesson.unlockedAssetId || 'prop_chair_wood'}", material)`
      };
      derived.push(varTmpl, actTmpl);
      expectedPlan.push(
        { templateId: varTmpl.id, template: varTmpl, expectedValues: { VAL: 'carvalho' }, children: [], elseChildren: [] },
        { templateId: actTmpl.id, template: actTmpl, expectedValues: {}, children: [], elseChildren: [] }
      );
    }

    this.expectedPlan = expectedPlan;

    // Em lições pós-tutorial, adiciona 1 bloco distrator didático para incentivar leitura consciente
    if (lesson?.id && lesson.id !== 'bambu_01_chair' && derived.length > 0) {
      derived.push({
        id: `distractor_print_${lesson.id}`,
        category: 'actions',
        type: 'statement',
        isDistractor: true,
        label: 'print([MSG])',
        title: 'Ação Auxiliar Lua (print): Exibe uma mensagem no terminal para depuração.',
        defaultValues: { MSG: 'Testando codigo Lua!' },
        toLua: (b) => `print("${b.values.MSG || 'Testando codigo Lua!'}")`
      });
    }

    return derived;
  }

  parseStarterLuaToBlocks(luaCode) {
    const lines = (luaCode || '').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('--'));
    this.blocksInWorkspace = [];

    let currentContainer = null;
    let inElseBranch = false;

    lines.forEach((line) => {
      if (line === 'fim' || line === 'end') {
        currentContainer = null;
        inElseBranch = false;
        return;
      }

      if (line === 'else' || line === 'senao') {
        if (currentContainer && currentContainer.type === 'container') {
          currentContainer.hasElse = true;
          inElseBranch = true;
        }
        return;
      }

      const block = this.createBlockFromLuaLine(line);
      if (block) {
        if (currentContainer && currentContainer.type === 'container') {
          if (inElseBranch) {
            currentContainer.elseChildren = currentContainer.elseChildren || [];
            currentContainer.elseChildren.push(block);
          } else {
            currentContainer.children = currentContainer.children || [];
            currentContainer.children.push(block);
          }
        } else {
          this.blocksInWorkspace.push(block);
          if (block.type === 'container') {
            currentContainer = block;
            inElseBranch = false;
          }
        }
      }
    });
  }

  createBlockFromLuaLine(line) {
    // 1. local name = "val" or num or table
    const varMatch = line.match(/^local\s+([a-zA-Z_]\w*)\s*=\s*(.*)$/);
    if (varMatch) {
      const name = varMatch[1];
      let val = varMatch[2].trim();
      const isTable = val.startsWith('{');
      const cleanVal = isTable ? val : val.replace(/^["']|["']$/g, '');
      const tmpl = this.availableBlocks.find(b => b.category === 'variables' && (b.id.includes(name) || !b.id.includes('custom'))) || this.availableBlocks.find(b => b.category === 'variables') || this.availableBlocks[0];
      return this.instantiateBlock(tmpl, { NAME: name, VAL: cleanVal });
    }

    // 2. Loop for
    const forMatch = line.match(/^(?:for|para)\s+([a-zA-Z_]\w*)\s*=\s*([^,\s]+)\s*,\s*([^\s]+)\s+(?:do|faca)$/);
    if (forMatch) {
      const tmpl = this.availableBlocks.find(b => b.category === 'loops' && b.id.includes('for')) || this.availableBlocks.find(b => b.category === 'loops') || this.availableBlocks[0];
      return this.instantiateBlock(tmpl, { COUNT: forMatch[3] });
    }

    // 2b. Loop while
    const whileMatch = line.match(/^(?:while\s+(.+)\s+do|enquanto\s+(.+)\s+faca)$/);
    if (whileMatch) {
      const tmpl = this.availableBlocks.find(b => b.id.includes('while')) || this.availableBlocks.find(b => b.category === 'loops') || this.availableBlocks[0];
      return this.instantiateBlock(tmpl, { COND: (whileMatch[1] || whileMatch[2] || '').trim() });
    }

    // 3. Condition if / se
    const ifMatch = line.match(/^(?:if\s+(.+)\s+then|se\s+(.+)\s+entao)$/);
    if (ifMatch) {
      const tmpl = this.availableBlocks.find(b => b.category === 'conditions') || this.availableBlocks[0];
      return this.instantiateBlock(tmpl, { COND: (ifMatch[1] || ifMatch[2] || '').trim() });
    }

    // 4. Function definition
    const funcDefMatch = line.match(/^(?:function|funcao)\s+([a-zA-Z_]\w*)\s*\((.*?)\)$/);
    if (funcDefMatch) {
      const fName = funcDefMatch[1];
      const fParam = funcDefMatch[2];
      const tmpl = this.availableBlocks.find(b => b.category === 'functions' && b.type === 'container') || this.availableBlocks[0];
      return this.instantiateBlock(tmpl, { NAME: fName, PARAM: fParam });
    }

    // 5. Return statement
    const retMatch = line.match(/^(?:return|retornar)\s+(.*)$/);
    if (retMatch) {
      const tmpl = this.availableBlocks.find(b => b.id.includes('ret') || (b.category === 'functions' && b.type === 'statement')) || this.availableBlocks[0];
      return this.instantiateBlock(tmpl, { VAL: retMatch[1].trim() });
    }

    // 6. Function / Action call
    const actionMatch = line.match(/^([a-zA-Z_]\w*)\s*\((.*?)\)$/);
    if (actionMatch) {
      const actName = actionMatch[1];
      const args = actionMatch[2];
      const tmpl = this.availableBlocks.find(b => b.id === `call_${actName}` || b.id.includes(`call_${actName}`) || (b.category === 'actions' && b.id.includes(actName))) ||
                   this.availableBlocks.find(b => b.category === 'actions') || this.availableBlocks[0];

      const parts = args.split(',').map(s => s.trim());
      const itemVal = parts[0] ? parts[0].replace(/^["']|["']$/g, '') : '';
      const matVal = parts[1] ? parts[1].replace(/^["']|["']$/g, '') : 'material';

      return this.instantiateBlock(tmpl, {
        ARGS: args,
        ITEM: itemVal,
        MAT: matVal,
        TAMPO: parts[0] ? parts[0].replace(/^["']|["']$/g, '') : 'tampo',
        PERNAS: parts[1] ? parts[1].replace(/^["']|["']$/g, '') : '4',
        TOOL: itemVal,
        ARBUSTO: itemVal,
        PISO: itemVal,
        SOLO: parts[1] || '',
        VAL: itemVal
      });
    }

    return null;
  }

  instantiateBlock(template, initialValues = {}) {
    if (!template) return null;
    return {
      instanceId: `block_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      templateId: template.id,
      category: template.category,
      type: template.type || 'statement',
      label: template.label,
      title: template.title || 'Bloco de Programação',
      values: { ...(template.defaultValues || {}), ...initialValues },
      options: template.options || {},
      readOnlyFields: template.readOnlyFields || [],
      hasElse: Boolean(template.hasElse),
      toLua: template.toLua,
      children: [],
      elseChildren: []
    };
  }

  // Visual droplet splash on snap across the full block width (Animal Island Checkbox Style)
  spawnSnapDroplets(element) {
    if (!element || typeof document === 'undefined') return;
    const rect = element.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const container = document.createElement('div');
    container.className = 'animal-snap-droplet-container';

    // Animal Island mint, cyan, turquoise and warm golden accent palette
    const colors = ['#19c8b9', '#3dd4c6', '#0f8e83', '#5eead4', '#2dd4bf', '#f59e0b', '#38bdf8'];
    const numPoints = Math.max(10, Math.min(22, Math.round(rect.width / 24)));

    // Top Edge Droplets
    for (let i = 0; i <= numPoints; i++) {
      const t = i / numPoints;
      const x = rect.left + t * rect.width;
      const y = rect.top + 2;

      const droplet = document.createElement('div');
      droplet.className = 'animal-snap-droplet';
      droplet.style.left = `${x}px`;
      droplet.style.top = `${y}px`;

      const angle = (-135 + t * 90) * (Math.PI / 180);
      const distance = 26 + Math.random() * 24;
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;
      const size = 8 + Math.random() * 6;
      const delay = Math.random() * 0.08;

      droplet.style.width = `${size}px`;
      droplet.style.height = `${size}px`;
      droplet.style.setProperty('--splash-dx', `${dx.toFixed(1)}px`);
      droplet.style.setProperty('--splash-dy', `${dy.toFixed(1)}px`);
      droplet.style.background = colors[i % colors.length];
      droplet.style.animationDelay = `${delay.toFixed(3)}s`;

      container.appendChild(droplet);
    }

    // Bottom Edge Droplets
    const bottomPoints = Math.max(6, Math.round(numPoints * 0.7));
    for (let i = 0; i <= bottomPoints; i++) {
      const t = i / bottomPoints;
      const x = rect.left + t * rect.width;
      const y = rect.bottom - 2;

      const droplet = document.createElement('div');
      droplet.className = 'animal-snap-droplet';
      droplet.style.left = `${x}px`;
      droplet.style.top = `${y}px`;

      const angle = (135 - t * 90) * (Math.PI / 180);
      const distance = 22 + Math.random() * 20;
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;
      const size = 7 + Math.random() * 5;
      const delay = 0.02 + Math.random() * 0.08;

      droplet.style.width = `${size}px`;
      droplet.style.height = `${size}px`;
      droplet.style.setProperty('--splash-dx', `${dx.toFixed(1)}px`);
      droplet.style.setProperty('--splash-dy', `${dy.toFixed(1)}px`);
      droplet.style.background = colors[(i + 2) % colors.length];
      droplet.style.animationDelay = `${delay.toFixed(3)}s`;

      container.appendChild(droplet);
    }

    document.body.appendChild(container);
    element.classList.add('snap-glow-active');

    setTimeout(() => {
      element.classList.remove('snap-glow-active');
      container.remove();
    }, 1150);
  }

  // Helper to collect all template IDs currently in workspace
  getUsedTemplateIds() {
    const used = [];
    const collect = (blocks) => {
      if (!blocks || !Array.isArray(blocks)) return;
      blocks.forEach(b => {
        if (b.templateId) used.push(b.templateId);
        if (b.children && b.children.length > 0) collect(b.children);
        if (b.elseChildren && b.elseChildren.length > 0) collect(b.elseChildren);
      });
    };
    collect(this.blocksInWorkspace);
    return used;
  }

  // Render the Block Palette (Left Column) with Portuguese Tooltips
  renderPalette() {
    if (!this.paletteEl) return;
    this.paletteEl.innerHTML = '';

    const usedTemplateIds = this.getUsedTemplateIds();
    const usedCounts = {};
    usedTemplateIds.forEach(id => {
      usedCounts[id] = (usedCounts[id] || 0) + 1;
    });

    const pool = this.activeCategory === 'all'
      ? this.availableBlocks
      : this.availableBlocks.filter(b => b.category === this.activeCategory);

    const seenInPool = {};
    const blocksToShow = pool.filter(tmpl => {
      const tmplId = tmpl.id;
      seenInPool[tmplId] = (seenInPool[tmplId] || 0) + 1;
      const alreadyUsed = usedCounts[tmplId] || 0;
      return seenInPool[tmplId] > alreadyUsed;
    });

    const progress = this.getAssemblyProgress();
    const nextTemplateId = (progress.nextAction?.kind === 'add') ? progress.nextAction.template?.id : null;
    const countBadge = document.getElementById('codekit-palette-count');
    if (countBadge) {
      countBadge.textContent = String(blocksToShow.filter(b => !b.isDistractor).length);
    }

    if (blocksToShow.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'codekit-empty-palette';
      empty.setAttribute('title', 'Todas as peças necessárias já foram encaixadas na mesa de montagem!');
      empty.innerHTML = `
        <svg class="ui-icon" style="width: 30px; height: 30px; color: var(--animal-primary, #19c8b9); margin-bottom: 6px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
        <span>Tudo encaixado! Aperte Executar &amp; Fabricar.</span>
      `;
      this.paletteEl.appendChild(empty);
      return;
    }

    blocksToShow.forEach((tmpl) => {
      const cat = BLOCK_CATEGORIES[tmpl.category] || BLOCK_CATEGORIES.actions;
      const card = document.createElement('div');
      const isNext = Boolean(nextTemplateId && tmpl.id === nextTemplateId);
      card.className = `codekit-block palette-block block-${tmpl.category} ${tmpl.type || 'statement'}${isNext ? ' is-next-piece' : ''}`;
      card.dataset.templateId = tmpl.id;
      card.style.setProperty('--block-color', cat.color);
      card.style.setProperty('--block-dark', cat.darkColor);
      card.setAttribute('draggable', 'true');
      card.setAttribute('title', tmpl.title || `Toque ou arraste para a mesa: ${cat.name}`);

      let displayLabel = tmpl.label;
      const phMatches = tmpl.label.match(/\[([A-Z_]+)\]/g) || [];
      phMatches.forEach((ph) => {
        const fieldKey = ph.replace(/\[|\]/g, '');
        const defaultVal = tmpl.defaultValues?.[fieldKey] !== undefined ? tmpl.defaultValues[fieldKey] : '';
        const optList = tmpl.options && tmpl.options[fieldKey];
        const vis = getBlockOptionVisual(defaultVal, this.assetLoader?.islandArt);
        const label = escapeHtml((optList ? vis.label : defaultVal) || '●');
        const title = escapeHtml(vis.title);
        const content = vis.icon
          ? `<span class="codekit-palette-icon-badge" title="${title}">${vis.icon}</span>`
          : `<span class="codekit-palette-text-badge" title="${title}">${label}</span>`;
        displayLabel = displayLabel.replace(ph, () => content);
      });

      card.innerHTML = `
        <div class="puzzle-tab" title="Encaixe superior da peça"></div>
        <div class="codekit-block-header">
          <span class="codekit-block-cat-dot" style="background: ${cat.accentColor};" title="${cat.name}"></span>
          <span class="codekit-block-label">${displayLabel}</span>
        </div>
        <div class="puzzle-notch" title="Encaixe inferior da peça"></div>
      `;

      card.addEventListener('dragstart', (e) => {
        soundFX.playPickUp();
        this.draggedBlockTemplate = tmpl;
        this.draggedWorkspaceBlockId = null;
        e.dataTransfer.setData('text/plain', tmpl.id);
        card.classList.add('is-dragging');
      });

      card.addEventListener('dragend', () => {
        card.classList.remove('is-dragging');
        this.draggedBlockTemplate = null;
      });

      // Clique ou toque simples (desktop e mobile) encaixa automaticamente no próximo slot certo
      card.addEventListener('click', (e) => {
        if (document.body.classList.contains('is-touch-dragging')) return;
        const lastDragEnd = Number(document.body.dataset.lastTouchDragEnd || 0);
        if (Date.now() - lastDragEnd < 350) return;
        e.preventDefault();
        this.smartSnapPaletteBlock(tmpl);
      });

      this.paletteEl.appendChild(card);
    });
  }

  _findBlockById(blocks, instanceId) {
    if (!Array.isArray(blocks) || !instanceId) return null;
    for (const b of blocks) {
      if (!b) continue;
      if (b.instanceId === instanceId) return b;
      const inChildren = this._findBlockById(b.children, instanceId);
      if (inChildren) return inChildren;
      const inElse = this._findBlockById(b.elseChildren, instanceId);
      if (inElse) return inElse;
    }
    return null;
  }

  _extractBlockById(blocks, instanceId) {
    if (!Array.isArray(blocks) || !instanceId) return null;
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (!b) continue;
      if (b.instanceId === instanceId) {
        blocks.splice(i, 1);
        return b;
      }
      const inChildren = this._extractBlockById(b.children, instanceId);
      if (inChildren) return inChildren;
      const inElse = this._extractBlockById(b.elseChildren, instanceId);
      if (inElse) return inElse;
    }
    return null;
  }

  setupWorkspaceEvents() {
    if (!this.workspaceEl) return;

    this.workspaceEl.addEventListener('click', (e) => {
      if (e.target === this.workspaceEl) {
        if (this.selectedContainerTarget) {
          this.selectedContainerTarget = null;
          this.renderWorkspace();
        }
      }
    });

    this.workspaceEl.addEventListener('dragover', (e) => {
      e.preventDefault();
      this.workspaceEl.classList.add('drag-over-workspace');
    });

    this.workspaceEl.addEventListener('dragleave', () => {
      this.workspaceEl.classList.remove('drag-over-workspace');
    });

    this.workspaceEl.addEventListener('drop', (e) => {
      e.preventDefault();
      this.workspaceEl.classList.remove('drag-over-workspace');

      if (this.draggedBlockTemplate) {
        const newBlock = this.instantiateBlock(this.draggedBlockTemplate);
        this.blocksInWorkspace.push(newBlock);
        if (newBlock.type === 'container') {
          this.selectedContainerTarget = { blockId: newBlock.instanceId, propName: 'children' };
        }
        this.renderWorkspace();
        this.renderPalette();
        this.updateCodePreview();
        soundFX.playSnap();

        const lastBlockEl = this.workspaceEl?.querySelector('.codekit-block:last-child');
        if (lastBlockEl) this.spawnSnapDroplets(lastBlockEl);

        if (this.onBlockAdded) this.onBlockAdded(newBlock);
      } else if (this.draggedWorkspaceBlockId) {
        const moved = this._extractBlockById(this.blocksInWorkspace, this.draggedWorkspaceBlockId);
        if (moved) {
          this.blocksInWorkspace.push(moved);
          this.renderWorkspace();
          this.renderPalette();
          this.updateCodePreview();
          soundFX.playSnap();
        }
      }
    });
  }

  // Render the Workspace (Center Canvas) with Numbered Ghost Slots
  renderWorkspace() {
    if (!this.workspaceEl) return;
    this.workspaceEl.innerHTML = '';
    this.removeGhostOverlay();

    const progress = this.getAssemblyProgress();
    const nextAction = progress.nextAction;
    const plan = Array.isArray(this.expectedPlan) ? this.expectedPlan : [];

    const tree = document.createElement('div');
    tree.className = 'codekit-block-tree';

    // Map root expected nodes to already-placed root blocks
    const matchedRootBlocks = new Set();
    const matchedPlanNodes = new Map();
    const findPlanMatch = (planList, actualList) => {
      const usedActual = new Set();
      planList.forEach((pNode) => {
        const match = (actualList || []).find(b => b && b.templateId === pNode.templateId && !usedActual.has(b.instanceId));
        if (match) {
          usedActual.add(match.instanceId);
          matchedPlanNodes.set(pNode, match);
          matchedRootBlocks.add(match.instanceId);
        }
      });
    };
    findPlanMatch(plan, this.blocksInWorkspace);

    // 1. Render all blocks currently placed on root (preserving user order)
    this.blocksInWorkspace.forEach((block, index) => {
      const pNode = plan.find(n => matchedPlanNodes.get(n)?.instanceId === block.instanceId) || null;
      const blockEl = this.createWorkspaceBlockElement(block, this.blocksInWorkspace, index, pNode, nextAction);
      tree.appendChild(blockEl);
    });

    // 2. Render numbered ghost slots for any root expected nodes not yet placed
    plan.forEach((pNode) => {
      if (matchedPlanNodes.has(pNode)) return;
      const stepNum = progress.stepMap.get(pNode) || 1;
      const isNext = Boolean(nextAction?.kind === 'add' && nextAction.planNode === pNode);
      const ghostEl = this.createGhostSlotElement(pNode, stepNum, isNext, null, null);
      tree.appendChild(ghostEl);
    });

    this.workspaceEl.appendChild(tree);
  }

  getFriendlyGhostLabel(tmpl) {
    if (!tmpl) return 'Peça da missão';
    let label = tmpl.label || tmpl.id;
    const phMatches = label.match(/\[([A-Z_]+)\]/g) || [];
    phMatches.forEach((ph) => {
      const key = ph.replace(/\[|\]/g, '');
      const val = tmpl.expectedValues?.[key] ?? tmpl.defaultValues?.[key] ?? '';
      const nice = PT_BR_DICTIONARY[val]?.name || val || '...';
      label = label.replace(ph, nice);
    });
    return label;
  }

  createGhostSlotElement(planNode, stepNumber, isNextSlot, targetContainerBlock = null, propName = null) {
    const tmpl = planNode.template;
    const cat = BLOCK_CATEGORIES[tmpl?.category] || BLOCK_CATEGORIES.actions;
    const slot = document.createElement('div');
    slot.className = `codekit-ghost-slot${isNextSlot ? ' is-next-slot' : ''}${targetContainerBlock ? ' is-nested-slot' : ''}`;
    slot.dataset.ghostTemplateId = tmpl?.id || '';
    slot.innerHTML = `
      <span class="codekit-ghost-step-num">${stepNumber}</span>
      <span class="codekit-ghost-cat-dot" style="background: ${cat.color};"></span>
      <span class="codekit-ghost-label">${escapeHtml(this.getFriendlyGhostLabel(tmpl))}</span>
      ${isNextSlot ? '<span class="codekit-ghost-action-hint">Encaixe aqui</span>' : ''}
    `;

    // Clicking a ghost slot pulses the matching block in the palette to guide the child
    slot.addEventListener('click', (e) => {
      e.stopPropagation();
      const matchCard = this.paletteEl?.querySelector(`.palette-block[data-template-id="${CSS.escape(tmpl?.id || '')}"]`);
      if (matchCard) {
        soundFX.playPop(1.05);
        matchCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        matchCard.classList.remove('codekit-block-fix-flash');
        void matchCard.offsetWidth;
        matchCard.classList.add('codekit-block-fix-flash');
      }
    });

    // Direct drag-and-drop onto a ghost slot snaps into that exact container/root
    slot.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.stopPropagation();
      slot.classList.add('drag-over-slot');
    });
    slot.addEventListener('dragleave', () => {
      slot.classList.remove('drag-over-slot');
    });
    slot.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      slot.classList.remove('drag-over-slot');
      if (this.draggedBlockTemplate) {
        const newBlock = this.instantiateBlock(this.draggedBlockTemplate);
        if (targetContainerBlock && propName) {
          targetContainerBlock[propName] = targetContainerBlock[propName] || [];
          targetContainerBlock[propName].push(newBlock);
        } else {
          this.blocksInWorkspace.push(newBlock);
          if (newBlock.type === 'container') {
            this.selectedContainerTarget = { blockId: newBlock.instanceId, propName: 'children' };
          }
        }
        this.renderWorkspace();
        this.renderPalette();
        this.updateCodePreview();
        soundFX.playSnap();
        this.spawnSnapDroplets(slot);
        if (this.onBlockAdded) this.onBlockAdded(newBlock);
      } else if (this.draggedWorkspaceBlockId) {
        if (targetContainerBlock && this.draggedWorkspaceBlockId === targetContainerBlock.instanceId) return;
        const candidate = this._findBlockById(this.blocksInWorkspace, this.draggedWorkspaceBlockId);
        if (targetContainerBlock && candidate && (this._findBlockById(candidate.children, targetContainerBlock.instanceId) || this._findBlockById(candidate.elseChildren, targetContainerBlock.instanceId))) {
          return;
        }
        const moved = this._extractBlockById(this.blocksInWorkspace, this.draggedWorkspaceBlockId);
        if (moved) {
          if (targetContainerBlock && propName) {
            targetContainerBlock[propName] = targetContainerBlock[propName] || [];
            targetContainerBlock[propName].push(moved);
          } else {
            this.blocksInWorkspace.push(moved);
          }
          this.renderWorkspace();
          this.renderPalette();
          this.updateCodePreview();
          soundFX.playSnap();
        }
      }
    });

    return slot;
  }

  // Computes exact progress & the next required step across root + nested containers
  getAssemblyProgress() {
    const plan = Array.isArray(this.expectedPlan) ? this.expectedPlan : [];
    const stepMap = new Map();
    let stepSeq = 0;

    const assignSteps = (list) => {
      for (const node of list) {
        stepSeq++;
        stepMap.set(node, stepSeq);
        if (node.children?.length) assignSteps(node.children);
        if (node.elseChildren?.length) assignSteps(node.elseChildren);
      }
    };
    assignSteps(plan);

    const total = stepSeq;
    if (total === 0) {
      return { filled: 0, total: 0, percent: 0, isReady: false, nextAction: { kind: 'ready' }, stepMap };
    }

    let filled = 0;
    let nextAction = null;

    const findAnywhereByTemplateId = (blocks, templateId, excludeIds) => {
      for (const b of (blocks || [])) {
        if (!b) continue;
        if (b.templateId === templateId && !excludeIds.has(b.instanceId)) return b;
        const inC = findAnywhereByTemplateId(b.children, templateId, excludeIds);
        if (inC) return inC;
        const inE = findAnywhereByTemplateId(b.elseChildren, templateId, excludeIds);
        if (inE) return inE;
      }
      return null;
    };

    const globallyMatchedIds = new Set();

    const walk = (planList, actualList, parentInstanceId, propName) => {
      const locallyUsed = new Set();
      let lastMatchedIdx = -1;
      for (let planIdx = 0; planIdx < planList.length; planIdx++) {
        const pNode = planList[planIdx];
        const stepNumber = stepMap.get(pNode) || 1;
        const matchIdx = (actualList || []).findIndex(b => b && b.templateId === pNode.templateId && !locallyUsed.has(b.instanceId));
        const match = matchIdx >= 0 ? actualList[matchIdx] : null;

        if (!match) {
          if (!nextAction) {
            const misplaced = findAnywhereByTemplateId(this.blocksInWorkspace, pNode.templateId, globallyMatchedIds);
            if (misplaced) {
              nextAction = { kind: 'move', block: misplaced, planNode: pNode, template: pNode.template, parentInstanceId, propName, targetIndex: planIdx, stepNumber };
            } else {
              nextAction = { kind: 'add', planNode: pNode, template: pNode.template, parentInstanceId, propName, targetIndex: planIdx, stepNumber };
            }
          }
          continue;
        }

        if (matchIdx < lastMatchedIdx) {
          if (!nextAction) {
            nextAction = { kind: 'move', block: match, planNode: pNode, template: pNode.template, parentInstanceId, propName, targetIndex: planIdx, stepNumber };
          }
          locallyUsed.add(match.instanceId);
          globallyMatchedIds.add(match.instanceId);
          continue;
        }
        lastMatchedIdx = matchIdx;

        locallyUsed.add(match.instanceId);
        globallyMatchedIds.add(match.instanceId);

        // Verify expected values (important for 'test' and 'twist' modes)
        let valueMismatchKey = null;
        let expectedVal = null;
        if (pNode.expectedValues) {
          for (const [k, expV] of Object.entries(pNode.expectedValues)) {
            if (expV === undefined || expV === '') continue;
            const curV = match.values?.[k];
            if (String(curV ?? '').trim() !== String(expV).trim()) {
              valueMismatchKey = k;
              expectedVal = expV;
              break;
            }
          }
        }

        if (valueMismatchKey) {
          if (!nextAction) {
            nextAction = { kind: 'fix_value', block: match, key: valueMismatchKey, expectedValue: expectedVal, planNode: pNode, template: pNode.template, stepNumber };
          }
        } else {
          filled++;
        }

        if (pNode.children?.length) {
          walk(pNode.children, match.children || [], match.instanceId, 'children');
        }
        if (pNode.elseChildren?.length) {
          walk(pNode.elseChildren, match.elseChildren || [], match.instanceId, 'elseChildren');
        }
      }
    };

    walk(plan, this.blocksInWorkspace, null, null);

    if (!nextAction) {
      nextAction = { kind: 'ready' };
    }

    const percent = Math.round((filled / total) * 100);
    return {
      filled,
      total,
      percent,
      isReady: filled >= total && nextAction.kind === 'ready',
      nextAction,
      stepMap
    };
  }

  // Click/Tap smart snap: places the clicked palette block into its exact matching container or root
  smartSnapPaletteBlock(tmpl) {
    if (!tmpl) return null;
    const progress = this.getAssemblyProgress();
    const newBlock = this.instantiateBlock(tmpl);
    let inserted = false;

    // 1. If it matches the exact next expected action, put it in that exact container
    if (progress.nextAction?.kind === 'add' && progress.nextAction.template?.id === tmpl.id) {
      if (progress.nextAction.parentInstanceId && progress.nextAction.propName) {
        const parentBlk = this._findBlockById(this.blocksInWorkspace, progress.nextAction.parentInstanceId);
        if (parentBlk) {
          parentBlk[progress.nextAction.propName] = parentBlk[progress.nextAction.propName] || [];
          parentBlk[progress.nextAction.propName].push(newBlock);
          inserted = true;
        }
      } else {
        this.blocksInWorkspace.push(newBlock);
        inserted = true;
      }
    }

    // 2. Otherwise check if this template belongs inside an already-placed container in expectedPlan
    if (!inserted && newBlock.type !== 'container') {
      const findOwnerContainer = (planList, actualList) => {
        for (const pNode of (planList || [])) {
          const match = (actualList || []).find(b => b && b.templateId === pNode.templateId);
          if (!match) continue;
          if (pNode.children?.some(c => c.templateId === tmpl.id) && !(match.children || []).some(c => c.templateId === tmpl.id)) {
            return { parent: match, propName: 'children' };
          }
          if (pNode.elseChildren?.some(c => c.templateId === tmpl.id) && !(match.elseChildren || []).some(c => c.templateId === tmpl.id)) {
            return { parent: match, propName: 'elseChildren' };
          }
          const deeperC = findOwnerContainer(pNode.children, match.children);
          if (deeperC) return deeperC;
          const deeperE = findOwnerContainer(pNode.elseChildren, match.elseChildren);
          if (deeperE) return deeperE;
        }
        return null;
      };
      const owner = findOwnerContainer(this.expectedPlan, this.blocksInWorkspace);
      if (owner) {
        owner.parent[owner.propName] = owner.parent[owner.propName] || [];
        owner.parent[owner.propName].push(newBlock);
        inserted = true;
      }
    }

    // 3. Fallback to selected container or root
    if (!inserted && this.selectedContainerTarget && newBlock.type !== 'container') {
      const targetBlk = this._findBlockById(this.blocksInWorkspace, this.selectedContainerTarget.blockId);
      if (targetBlk && targetBlk.type === 'container') {
        const prop = this.selectedContainerTarget.propName || 'children';
        targetBlk[prop] = targetBlk[prop] || [];
        targetBlk[prop].push(newBlock);
        inserted = true;
      } else {
        this.selectedContainerTarget = null;
      }
    }

    if (!inserted) {
      this.blocksInWorkspace.push(newBlock);
      if (newBlock.type === 'container') {
        this.selectedContainerTarget = { blockId: newBlock.instanceId, propName: 'children' };
      }
    }

    this.renderWorkspace();
    this.renderPalette();
    this.updateCodePreview();
    soundFX.playSnap();

    const placedEl = this.workspaceEl?.querySelector(`[data-instance-id="${CSS.escape(newBlock.instanceId)}"]`);
    if (placedEl) this.spawnSnapDroplets(placedEl);
    if (this.onBlockAdded) this.onBlockAdded(newBlock);
    return newBlock;
  }

  removeGhostOverlay() {
    const existing = document.getElementById('tutorial-ghost-actor-overlay');
    if (existing) existing.remove();
  }

  ensureGhostOverlay(cat, ghostLabel) {
    let overlay = document.getElementById('tutorial-ghost-actor-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'tutorial-ghost-actor-overlay';
      overlay.className = 'tutorial-ghost-actor';
      document.body.appendChild(overlay);
    }
    overlay.innerHTML = `
      <div class="codekit-block ghost-demonstration-card" style="background: ${cat.color}; box-shadow: inset 0 -3px 0 ${cat.darkColor}, 0 8px 24px rgba(0,0,0,0.35);" title="Demonstração: Arraste a peça">
        <div class="puzzle-tab"></div>
        <div class="codekit-block-header">
          <span class="codekit-block-cat-dot" style="background: ${cat.accentColor};"></span>
          <span class="codekit-block-label">${ghostLabel}</span>
        </div>
        <div class="puzzle-notch"></div>
      </div>
      <div class="tutorial-ghost-hand">
        <svg class="tutorial-hand-svg" viewBox="0 0 24 24" fill="currentColor">
          <path d="M9 11.24V7.5a2.5 2.5 0 0 1 5 0v3.74c1.21-.81 2-2.18 2-3.74a4.5 4.5 0 0 0-9 0c0 1.56.79 2.93 2 3.74zm9.84 4.63-4.54-2.26A2 2 0 0 0 13.4 13.5H13v-6a1.5 1.5 0 0 0-3 0v10.74l-3.44-.72a1.5 1.5 0 0 0-1.57.65l-.79 1.18 5.4 5.4c.56.56 1.33.88 2.12.88H18a3 3 0 0 0 3-3v-4.24a2 2 0 0 0-1.16-1.82z"/>
        </svg>
        <span class="tutorial-hand-tip">Encaixar Bloco</span>
      </div>
    `;
    this.updateGhostAnimationCoordinates();
  }

  updateGhostAnimationCoordinates() {
    const ghostActor = document.getElementById('tutorial-ghost-actor-overlay');
    const targetSlot = this.workspaceEl?.querySelector('.tutorial-ghost-target-zone');
    const paletteBlock = this.paletteEl?.querySelector('.palette-block');

    if (!ghostActor || !targetSlot) {
      if (ghostActor && (!targetSlot || this.blocksInWorkspace.length > 0)) {
        this.removeGhostOverlay();
      }
      return;
    }

    const codingModal = document.getElementById('coding-modal') || document.getElementById('coding-studio-modal');
    if (codingModal && (codingModal.style.display === 'none' || getComputedStyle(codingModal).display === 'none')) {
      this.removeGhostOverlay();
      return;
    }

    const paletteRect = paletteBlock ? paletteBlock.getBoundingClientRect() : (this.paletteEl ? this.paletteEl.getBoundingClientRect() : null);
    const targetRect = targetSlot.getBoundingClientRect();

    if (paletteRect && paletteRect.width > 0 && targetRect.width > 0) {
      const startX = paletteRect.left + (paletteRect.width / 2) - 80;
      const startY = paletteRect.top + (paletteRect.height / 2) - 20;

      const endX = targetRect.left + (targetRect.width / 2) - 80;
      const endY = targetRect.top + (targetRect.height / 2) - 20;

      ghostActor.style.setProperty('--start-x', `${Math.round(startX)}px`);
      ghostActor.style.setProperty('--start-y', `${Math.round(startY)}px`);
      ghostActor.style.setProperty('--end-x', `${Math.round(endX)}px`);
      ghostActor.style.setProperty('--end-y', `${Math.round(endY)}px`);
    }
  }

  // Mentor help auto-snap assistant — 100% accurate using expectedPlan AST (add, move, or fix value)
  snapNextBlockWithAnimation(onComplete = null) {
    const progress = this.getAssemblyProgress();
    const action = progress.nextAction;
    if (!action || action.kind === 'ready') {
      if (onComplete) onComplete({ kind: 'ready', progress });
      return;
    }

    // Case 1: Block is already in workspace, just has a wrong dropdown/input value
    if (action.kind === 'fix_value' && action.block) {
      action.block.values[action.key] = action.expectedValue;
      this.renderWorkspace();
      this.renderPalette();
      this.updateCodePreview();
      soundFX.playSnap();
      const fixedEl = this.workspaceEl?.querySelector(`[data-instance-id="${CSS.escape(action.block.instanceId)}"]`);
      if (fixedEl) {
        fixedEl.classList.add('codekit-block-fix-flash');
        this.spawnSnapDroplets(fixedEl);
      }
      if (onComplete) onComplete({ ...action, progress: this.getAssemblyProgress() });
      return;
    }

    // Case 2: Block is already in workspace, but placed in the wrong container/position
    if (action.kind === 'move' && action.block) {
      const moved = this._extractBlockById(this.blocksInWorkspace, action.block.instanceId);
      if (moved) {
        let targetList = this.blocksInWorkspace;
        if (action.parentInstanceId && action.propName) {
          const parentBlk = this._findBlockById(this.blocksInWorkspace, action.parentInstanceId);
          if (parentBlk) {
            parentBlk[action.propName] = parentBlk[action.propName] || [];
            targetList = parentBlk[action.propName];
          }
        }
        const insertAt = typeof action.targetIndex === 'number'
          ? Math.max(0, Math.min(action.targetIndex, targetList.length))
          : targetList.length;
        targetList.splice(insertAt, 0, moved);
        this.renderWorkspace();
        this.renderPalette();
        this.updateCodePreview();
        soundFX.playSnap();
        const movedEl = this.workspaceEl?.querySelector(`[data-instance-id="${CSS.escape(moved.instanceId)}"]`);
        if (movedEl) {
          movedEl.classList.add('codekit-block-fix-flash');
          this.spawnSnapDroplets(movedEl);
        }
        if (onComplete) onComplete({ ...action, progress: this.getAssemblyProgress() });
      }
      return;
    }

    // Case 3: Missing block — fly from its exact palette card to its exact ghost slot and snap into exact target!
    const nextTmpl = action.template;
    if (!nextTmpl) {
      if (onComplete) onComplete({ kind: 'ready', progress });
      return;
    }

    const cat = BLOCK_CATEGORIES[nextTmpl.category] || BLOCK_CATEGORIES.actions;
    const ghostLabel = escapeHtml(this.getFriendlyGhostLabel(nextTmpl));

    const startCard = this.paletteEl?.querySelector(`.palette-block[data-template-id="${CSS.escape(nextTmpl.id)}"]`)
      || this.paletteEl?.querySelector('.palette-block');
    const targetSlot = this.workspaceEl?.querySelector(`.codekit-ghost-slot[data-ghost-template-id="${CSS.escape(nextTmpl.id)}"]`)
      || this.workspaceEl?.querySelector('.codekit-ghost-slot');

    const startRect = startCard ? startCard.getBoundingClientRect() : { left: 120, top: 220, width: 180, height: 44 };
    const targetRect = targetSlot
      ? targetSlot.getBoundingClientRect()
      : (this.workspaceEl ? this.workspaceEl.getBoundingClientRect() : { left: 450, top: 220, width: 260, height: 48 });

    const flyingGhost = document.createElement('div');
    flyingGhost.className = 'tutorial-fly-ghost';
    flyingGhost.style.left = `${startRect.left}px`;
    flyingGhost.style.top = `${startRect.top}px`;
    flyingGhost.innerHTML = `
      <div class="codekit-block ghost-flying-card" style="background: ${cat.color}; box-shadow: inset 0 -3px 0 ${cat.darkColor}, 0 8px 24px rgba(0,0,0,0.3);" title="O Mestre está encaixando a peça...">
        <div class="puzzle-tab"></div>
        <div class="codekit-block-header">
          <span class="codekit-block-cat-dot" style="background: ${cat.accentColor};"></span>
          <span class="codekit-block-label">${ghostLabel}</span>
        </div>
        <div class="puzzle-notch"></div>
      </div>
    `;
    document.body.appendChild(flyingGhost);
    soundFX.playPickUp();

    requestAnimationFrame(() => {
      flyingGhost.style.transition = 'all 0.52s cubic-bezier(0.25, 1, 0.5, 1)';
      flyingGhost.style.left = `${targetRect.left}px`;
      flyingGhost.style.top = `${targetRect.top}px`;
      flyingGhost.style.transform = 'scale(1.03)';
    });

    setTimeout(() => {
      flyingGhost.remove();
      const newBlock = this.instantiateBlock(nextTmpl, action.planNode?.expectedValues || {});
      if (action.parentInstanceId && action.propName) {
        const parentBlk = this._findBlockById(this.blocksInWorkspace, action.parentInstanceId);
        if (parentBlk) {
          parentBlk[action.propName] = parentBlk[action.propName] || [];
          parentBlk[action.propName].push(newBlock);
        } else {
          this.blocksInWorkspace.push(newBlock);
        }
      } else {
        this.blocksInWorkspace.push(newBlock);
      }

      this.renderWorkspace();
      this.renderPalette();
      this.updateCodePreview();
      soundFX.playSnap();

      const placedEl = this.workspaceEl?.querySelector(`[data-instance-id="${CSS.escape(newBlock.instanceId)}"]`);
      if (placedEl) {
        placedEl.classList.add('codekit-block-fix-flash');
        this.spawnSnapDroplets(placedEl);
      }

      if (this.onBlockAdded) this.onBlockAdded(newBlock);
      if (onComplete) onComplete({ ...action, block: newBlock, progress: this.getAssemblyProgress() });
    }, 540);
  }

  createWorkspaceBlockElement(block, parentArray, index, planNode = null, nextAction = null) {
    const cat = BLOCK_CATEGORIES[block.category] || BLOCK_CATEGORIES.actions;
    const el = document.createElement('div');
    el.className = `codekit-block workspace-block block-${block.category} ${block.type}`;
    el.dataset.instanceId = block.instanceId;
    el.style.setProperty('--block-color', cat.color);
    el.style.setProperty('--block-dark', cat.darkColor);
    el.setAttribute('draggable', 'true');
    el.setAttribute('title', block.title || `Bloco de ${cat.name}: Arraste para reposicionar.`);

    let labelHtml = block.label;
    const placeholderMatches = block.label.match(/\[([A-Z_]+)\]/g) || [];

    placeholderMatches.forEach((ph) => {
      const fieldKey = ph.replace(/\[|\]/g, '');
      const currentVal = block.values[fieldKey] !== undefined ? block.values[fieldKey] : '';
      const optList = block.options && block.options[fieldKey];

      if (optList && optList.length > 0) {
        const curVis = getBlockOptionVisual(currentVal, this.assetLoader?.islandArt);
        let optOptionsHtml = '';
        for (const opt of new Set(optList)) {
          const optVis = getBlockOptionVisual(opt, this.assetLoader?.islandArt);
          optOptionsHtml += `
            <button type="button" class="codekit-select-opt-btn ${opt === currentVal ? 'is-active' : ''}" data-val="${escapeHtml(opt)}" title="${escapeHtml(optVis.title)}" aria-pressed="${opt === currentVal}">
              ${optVis.icon}
              <span>${escapeHtml(optVis.label)}</span>
            </button>
          `;
        }

        const selectHtml = `
          <div class="codekit-custom-select" data-field="${fieldKey}">
            <button type="button" class="codekit-select-trigger" title="${escapeHtml(curVis.title)}">
              ${curVis.icon}
              <span>${escapeHtml(curVis.label)}</span>
              <svg class="codekit-select-caret" viewBox="0 0 24 24" width="9" height="9" fill="none" stroke="currentColor" stroke-width="3"><polyline points="6 9 12 15 18 9"></polyline></svg>
            </button>
            <div class="codekit-select-menu" style="display: none;">
              ${optOptionsHtml}
            </div>
          </div>
        `;
        labelHtml = labelHtml.replace(ph, () => selectHtml);
      } else if (block.readOnlyFields?.includes(fieldKey)) {
        const vis = getBlockOptionVisual(currentVal, this.assetLoader?.islandArt);
        labelHtml = labelHtml.replace(ph, () => `<span class="codekit-inline-art">${vis.icon}</span>${escapeHtml(currentVal)}`);
      } else {
        const isNumeric = (fieldKey === 'COUNT' || fieldKey === 'START' || fieldKey === 'END' || fieldKey === 'POS' || (!isNaN(Number(currentVal)) && String(currentVal).trim() !== '' && !isNaN(parseFloat(currentVal))));
        if (isNumeric) {
          labelHtml = labelHtml.replace(ph, `<input type="number" step="1" min="1" class="block-input-text block-input-number" data-field="${fieldKey}" value="${escapeHtml(currentVal)}" title="Digite o número desejado" />`);
        } else {
          const vis = getBlockOptionVisual(currentVal, this.assetLoader?.islandArt);
          const preview = `<span class="codekit-inline-art">${vis.icon}</span>`;
          labelHtml = labelHtml.replace(ph, () => `${preview}<input type="text" class="block-input-text" data-field="${fieldKey}" value="${escapeHtml(currentVal)}" title="Digite o texto ou nome da variável" />`);
        }
      }
    });

    if (block.type === 'container') {
      const elseMarkup = block.hasElse
        ? `
        <div class="codekit-container-divider" title="Senão (else): executa quando a condição do if for falsa">
          <span>else</span>
        </div>
        <div class="codekit-container-jaw drop-slot-else" title="Encaixe ações do else aqui dentro"></div>`
        : '';

      el.innerHTML = `
        <div class="puzzle-tab" title="Encaixe superior"></div>
        <div class="codekit-block-header">
          <div class="codekit-block-content">${labelHtml}</div>
          <button class="block-delete-btn" title="Remover este bloco da mesa de montagem"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
        </div>
        <div class="codekit-container-jaw drop-slot-inner" title="Encaixe ações ou comandos aqui dentro"></div>${elseMarkup}
        <div class="codekit-container-footer" title="Fim do bloco (end)">
          <span>end</span>
        </div>
        <div class="puzzle-notch" title="Encaixe inferior"></div>
      `;
    } else {
      el.innerHTML = `
        <div class="puzzle-tab" title="Encaixe superior"></div>
        <div class="codekit-block-header">
          <div class="codekit-block-content">${labelHtml}</div>
          <button class="block-delete-btn" title="Remover este bloco da mesa de montagem"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
        </div>
        <div class="puzzle-notch" title="Encaixe inferior"></div>
      `;
    }

    // Input change events
    el.querySelectorAll('.block-input-text').forEach((input) => {
      const updateValue = () => {
        block.values[input.dataset.field] = input.value;
        const preview = input.previousElementSibling;
        if (preview?.classList.contains('codekit-inline-art')) {
          preview.innerHTML = getBlockOptionVisual(input.value, this.assetLoader?.islandArt).icon;
        }
        this.updateCodePreview();
      };
      input.addEventListener('input', updateValue);
      input.addEventListener('change', updateValue);
      input.addEventListener('mousedown', (e) => e.stopPropagation());
    });

    // Custom Visual Dropdown events
    el.querySelectorAll('.codekit-custom-select').forEach((selectWrapper) => {
      const fieldKey = selectWrapper.dataset.field;
      const trigger = selectWrapper.querySelector('.codekit-select-trigger');
      const menu = selectWrapper.querySelector('.codekit-select-menu');

      trigger?.addEventListener('click', (e) => {
        e.stopPropagation();
        soundFX.playPop(1.1);
        document.querySelectorAll('.codekit-select-menu').forEach(m => {
          if (m !== menu) m.style.display = 'none';
        });
        menu.style.display = (menu.style.display === 'none' || !menu.style.display) ? 'flex' : 'none';
      });

      menu?.querySelectorAll('.codekit-select-opt-btn').forEach((optBtn, index) => {
        optBtn.addEventListener('mouseenter', () => soundFX.playPop(0.95 + (index % 5) * 0.04));
        optBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const chosenVal = optBtn.dataset.val;
          block.values[fieldKey] = chosenVal;
          soundFX.playPop(1.2);
          menu.style.display = 'none';
          this.renderWorkspace();
          this.updateCodePreview();
        });
      });

      selectWrapper.addEventListener('mousedown', (e) => e.stopPropagation());
    });

    // Delete button returns block to palette
    const deleteBtn = el.querySelector('.block-delete-btn');
    deleteBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      parentArray.splice(index, 1);
      this.renderWorkspace();
      this.renderPalette();
      this.updateCodePreview();
      soundFX.playPop(0.85);
    });

    // Drag events for workspace reordering
    el.addEventListener('dragstart', (e) => {
      e.stopPropagation();
      soundFX.playPickUp();
      this.draggedWorkspaceBlockId = block.instanceId;
      this.draggedBlockTemplate = null;
      e.dataTransfer.setData('text/plain', block.instanceId);
      el.classList.add('is-dragging');
    });

    el.addEventListener('dragend', () => {
      el.classList.remove('is-dragging');
      this.draggedWorkspaceBlockId = null;
    });

    // Nested children in C-block (then / body + optional else)
    if (block.type === 'container') {
      const bindInnerSlot = (slotEl, propName) => {
        if (!slotEl) return;
        const isSelectedSlot = Boolean(
          this.selectedContainerTarget &&
          this.selectedContainerTarget.blockId === block.instanceId &&
          (this.selectedContainerTarget.propName || 'children') === propName
        );
        slotEl.classList.toggle('is-selected-drop-target', isSelectedSlot);

        slotEl.addEventListener('click', (e) => {
          if (e.target.closest('button, input, select, .codekit-custom-select, .codekit-block')) return;
          e.stopPropagation();
          const already = (
            this.selectedContainerTarget &&
            this.selectedContainerTarget.blockId === block.instanceId &&
            (this.selectedContainerTarget.propName || 'children') === propName
          );
          this.selectedContainerTarget = already ? null : { blockId: block.instanceId, propName };
          this.renderWorkspace();
        });

        slotEl.addEventListener('dragover', (e) => {
          e.preventDefault();
          e.stopPropagation();
          slotEl.classList.add('drag-over-inner');
        });

        slotEl.addEventListener('dragleave', () => {
          slotEl.classList.remove('drag-over-inner');
        });

        slotEl.addEventListener('drop', (e) => {
          e.preventDefault();
          e.stopPropagation();
          slotEl.classList.remove('drag-over-inner');

          if (this.draggedBlockTemplate) {
            const childBlock = this.instantiateBlock(this.draggedBlockTemplate);
            block[propName] = block[propName] || [];
            block[propName].push(childBlock);
            this.renderWorkspace();
            this.renderPalette();
            this.updateCodePreview();
            soundFX.playSnap();
            this.spawnSnapDroplets(slotEl);
            if (this.onBlockAdded) this.onBlockAdded(childBlock);
          } else if (this.draggedWorkspaceBlockId && this.draggedWorkspaceBlockId !== block.instanceId) {
            const candidate = this._findBlockById(this.blocksInWorkspace, this.draggedWorkspaceBlockId);
            // Evita ciclos (não mover um bloco pai para dentro de si mesmo)
            if (candidate && !this._findBlockById(candidate.children, block.instanceId) && !this._findBlockById(candidate.elseChildren, block.instanceId)) {
              const moved = this._extractBlockById(this.blocksInWorkspace, this.draggedWorkspaceBlockId);
              if (moved) {
                block[propName] = block[propName] || [];
                block[propName].push(moved);
                this.renderWorkspace();
                this.renderPalette();
                this.updateCodePreview();
                soundFX.playSnap();
                this.spawnSnapDroplets(slotEl);
              }
            }
          }
        });

        const expectedNested = (propName === 'elseChildren')
          ? (planNode?.elseChildren || [])
          : (planNode?.children || []);
        const actualNested = block[propName] || [];
        const matchedNestedPlan = new Map();
        const usedNested = new Set();
        expectedNested.forEach((childPlan) => {
          const m = actualNested.find(c => c && c.templateId === childPlan.templateId && !usedNested.has(c.instanceId));
          if (m) {
            usedNested.add(m.instanceId);
            matchedNestedPlan.set(childPlan, m);
          }
        });

        if (actualNested.length > 0) {
          actualNested.forEach((child, cIdx) => {
            const childPlan = expectedNested.find(p => matchedNestedPlan.get(p)?.instanceId === child.instanceId) || null;
            const childEl = this.createWorkspaceBlockElement(child, actualNested, cIdx, childPlan, nextAction);
            slotEl.appendChild(childEl);
          });
        }

        // Render nested ghost slots for any expected children still missing inside this container
        if (expectedNested.length > 0) {
          const progress = this.getAssemblyProgress();
          expectedNested.forEach((childPlan) => {
            if (matchedNestedPlan.has(childPlan)) return;
            const stepNum = progress.stepMap.get(childPlan) || 1;
            const isNext = Boolean(nextAction?.kind === 'add' && nextAction.planNode === childPlan);
            const ghostEl = this.createGhostSlotElement(childPlan, stepNum, isNext, block, propName);
            slotEl.appendChild(ghostEl);
          });
        }
      };

      bindInnerSlot(el.querySelector('.drop-slot-inner'), 'children');
      if (block.hasElse) {
        bindInnerSlot(el.querySelector('.drop-slot-else'), 'elseChildren');
      }
    }

    return el;
  }

  // Transpile visual workspace blocks to clean Lua code
  transpileBlockList(blocks, indent = '') {
    return blocks.map((b) => {
      if (typeof b.toLua === 'function') {
        const res = b.toLua(b, this);
        return res ? indent + res : '';
      }
      return '';
    }).filter(Boolean).join('\n');
  }

  generateLuaCode() {
    return this.transpileBlockList(this.blocksInWorkspace, '');
  }

  updateCodePreview() {
    const code = this.generateLuaCode();
    if (this.codeOutputEl) {
      this.codeOutputEl.value = code;
    }
    if (this.syntaxDisplayEl) {
      this.syntaxDisplayEl.innerHTML = this.renderSyntaxHighlightedLua(code);
    }
    if (this.onCodeChange) {
      this.onCodeChange(code);
    }
    if (this.onWorkspaceStateChanged) {
      this.onWorkspaceStateChanged(this.getAssemblyProgress());
    }
  }

  renderSyntaxHighlightedLua(rawCode) {
    if (!rawCode || rawCode.trim() === '') {
      return `<div class="codekit-code-line"><span class="codekit-line-num">1</span><span class="codekit-line-code"><span class="tok-comment">-- Monte as peças na mesa de montagem para gerar o código Lua</span></span></div>`;
    }

    const lines = rawCode.split('\n');
    return lines.map((line, idx) => {
      let lineHtml = line
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

      // Comments
      if (lineHtml.trim().startsWith('--')) {
        lineHtml = `<span class="tok-comment">${lineHtml}</span>`;
      } else {
        // Strings
        lineHtml = lineHtml.replace(/(["'])(.*?)\1/g, '<span class="tok-string">$1$2$1</span>');

        // Authentic Lua Keywords (plus legacy PT-BR fallback)
        const keywords = [
          'local', 'if', 'then', 'else', 'elseif', 'end', 'for', 'do', 'while', 'function', 'return',
          'true', 'false', 'nil', 'and', 'or', 'not',
          'se', 'entao', 'senao', 'fim', 'para', 'faca', 'funcao', 'enquanto', 'retorne', 'retornar'
        ];
        keywords.forEach(kw => {
          const reg = new RegExp(`\\b${kw}\\b`, 'g');
          lineHtml = lineHtml.replace(reg, `<span class="tok-keyword">${kw}</span>`);
        });

        // Function Calls
        lineHtml = lineHtml.replace(/\b([a-zA-Z_]\w*)\s*(?=\()/g, '<span class="tok-fn">$1</span>');

        // Numbers
        lineHtml = lineHtml.replace(/\b(\d+)\b/g, '<span class="tok-num">$1</span>');
      }

      return `<div class="codekit-code-line"><span class="codekit-line-num">${idx + 1}</span><span class="codekit-line-code">${lineHtml}</span></div>`;
    }).join('');
  }

  clearWorkspace() {
    this.blocksInWorkspace = [];
    this.renderWorkspace();
    this.renderPalette();
    this.updateCodePreview();
    soundFX.playPop(0.75);
  }
}

export default ScratchBlockEngine;
