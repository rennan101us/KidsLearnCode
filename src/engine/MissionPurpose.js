/**
 * MissionPurpose.js - Takuna (Ilha Lua)
 * Propósito obrigatório de cada objeto de missão (grill de 26/12/2026):
 * a missão só conclui depois de colocar/inserir/usar o objeto onde o
 * mestre pediu. Zona válida sinalizada para móveis/plantas/tiles;
 * ponto exato só onde a posição importa (tenda, cais).
 * Bússola, lanterna, bolsa e mapa ficam fora deste sistema.
 */
import { HOUSING_PLOT, HOUSING_TENT_ROOT } from './PlayerHousing.js';

export const PRINTER_ASSET_ID = 'prop_3d_printer';
export const PRINTER_NAME = 'Impressora 3D da Ilha';
export const PIER_POINT = { tx: 29, ty: -1 }; // LUA_PIER em FixedWorldStructures
export const OWN_DWELLING_SCENES = ['house', 'player_tent', 'player_tent_reinforced'];

const p = (verb, zone, objective, extra = {}) => ({ verb, zone, objective, ...extra });

// verbo: colocar | inserir | plantar | assentar | usar
// zona: moradia | fora | lote | mestre | ponto | iglu | ninho | altar | acao
export const LESSON_PURPOSES = {
  bambu_01_chair: p('inserir', 'ponto', 'Insira sua Tenda na área amarela ao norte da praça', { point: HOUSING_TENT_ROOT }),
  bambu_02_table: p('inserir', 'fora', 'Insira a Impressora 3D fora da moradia, onde você quiser na Ilha Lua'),
  bambu_03_straw_bed: p('colocar', 'moradia', 'Coloque a Cama Rústica de Palha dentro da sua moradia'),
  bambu_04_canopy_bed: p('colocar', 'moradia', 'Coloque a Cama Real com Dossel dentro da sua moradia'),
  bambu_05_tent: p('usar', 'acao', 'Vá até sua tenda e interaja com ela para reforçá-la', { action: 'moradia' }),
  bambu_06_cottage: p('usar', 'acao', 'Vá até sua tenda e interaja com ela para expandi-la para casa', { action: 'moradia' }),
  brutus_01_training_dummy: p('colocar', 'mestre', 'Coloque o Boneco de Treino perto da forja do Brutus'),
  brutus_02_warmer: p('inserir', 'iglu', 'Insira o Aquecedor Portátil dentro do Iglu do Pingo', { scene: 'igloo_pingo' }),
  brutus_03_brazier: p('colocar', 'mestre', 'Coloque o Braseiro de Magma perto da forja do Brutus'),
  brutus_04_boulder: p('colocar', 'mestre', 'Coloque a Formação de Rocha Mineral perto da forja do Brutus'),
  flora_01_energy_berry: p('usar', 'acao', 'Use a Fruta Energética para alimentar seu dragão', { action: 'alimentar_dragao' }),
  flora_02_wheat: p('plantar', 'mestre', 'Plante as Sementes de Trigo Dourado no canteiro da Flora'),
  flora_03_berry_bush: p('plantar', 'mestre', 'Plante o Arbusto de Frutas Vermelhas perto da horta da Flora'),
  flora_04_oak_tree: p('plantar', 'mestre', 'Plante o Carvalho Antigo perto da horta da Flora'),
  flora_05_pine_tree: p('plantar', 'mestre', 'Plante o Pinheiro Nórdico perto da horta da Flora'),
  barnabe_01_fence: p('colocar', 'lote', 'Coloque a Cerca de Madeira ao redor do lote da sua moradia'),
  barnabe_02_gate: p('colocar', 'lote', 'Coloque o Portão de Cerca no lote da sua moradia'),
  barnabe_03_bridge_h: p('inserir', 'ponto', 'Insira o Cais de Madeira no ponto marcado da margem, junto ao Baleio', { point: PIER_POINT }),
  pingo_01_ice_tile: p('assentar', 'mestre', 'Assente o Piso de Gelo perto do iglu do Pingo'),
  pingo_02_snow_pine: p('plantar', 'mestre', 'Plante o Pinheiro Nevado perto do iglu do Pingo'),
  pingo_03_water_flow: p('assentar', 'mestre', 'Assente o Ladrilho de Água Cristalina perto do iglu do Pingo'),
  pingo_04_waterfall: p('inserir', 'ponto', 'Insira o Poço de Pedra no ponto marcado da vila glacial', { point: { tx: 46, ty: 58 } }),
  cromos_01_dirt_track: p('assentar', 'lote', 'Assente a Trilha de Terra Batida perto da sua moradia'),
  cromos_02_cobblestone: p('assentar', 'lote', 'Assente o Caminho de Paralelepípedo perto da sua moradia'),
  cromos_03_wood_planks: p('assentar', 'lote', 'Assente o Tabuado de Madeira perto da sua moradia'),
  cromos_04_flower_grass: p('assentar', 'lote', 'Assente a Grama Florida perto da sua moradia'),
  cromos_05_sand_beach: p('assentar', 'lote', 'Assente a Areia Dourada perto da sua moradia'),
  cromos_06_stone_mosaic: p('assentar', 'lote', 'Assente o Mosaico Real de Pedra perto da sua moradia'),
  kai_01_lantern_post: p('colocar', 'mestre', 'Coloque o Poste de Iluminação perto do Kai'),
  kai_02_water_well: p('colocar', 'mestre', 'Coloque o Poço de Pedra da Vila perto do Kai'),
  kai_03_stairs_wood: p('colocar', 'mestre', 'Coloque a Escada de Madeira Nobre perto do Kai'),
  kai_04_ramp_stone: p('colocar', 'mestre', 'Coloque a Rampa de Pedra perto do Kai'),
  arquimedes_01_terminal: p('colocar', 'moradia', 'Coloque o Terminal & Grimório Lua dentro da sua moradia'),
  arquimedes_02_campfire: p('colocar', 'mestre', 'Coloque a Fogueira de Acampamento perto da tenda do Dr. Arquimedes'),
  arquimedes_03_lava: p('assentar', 'mestre', 'Assente o Ladrilho de Lava Vulcânica perto da tenda do Dr. Arquimedes'),
  casco_01_incubator: p('colocar', 'mestre', 'Coloque o Ninho Incubador perto do Mestre Casco'),
  casco_02_whistle: p('usar', 'acao', 'Use o Apito de Chamado junto do seu dragão (interaja com ele)', { action: 'apito' }),
  casco_03_egg_earth: p('inserir', 'ninho', 'Insira o Ovo de Dragão Terrestre no Ninho Incubador'),
  casco_04_egg_tide: p('inserir', 'ninho', 'Insira o Ovo de Dragão Aquático no Ninho Incubador'),
  casco_05_egg_wind: p('inserir', 'ninho', 'Insira o Ovo de Dragão Voador no Ninho Incubador'),
  takuna_final_harmony: p('usar', 'acao', 'Interaja com o Altar da Lua para despertar Astra', { action: 'altar' })
};

// Side quests: a bússola de obsidiana fica fora (bússola não muda).
export const SIDE_QUEST_PURPOSES = {
  sq_lyra_wild_tracks: p('usar', 'acao', 'Use a Fruta Energética para alimentar seu dragão', { action: 'alimentar_dragao' }),
  sq_zephyr_sky_winds: p('inserir', 'altar', 'Insira a Essência Celestial no Altar da Lua'),
  sq_astra_archer_beacon: p('inserir', 'altar', 'Insira a Pérola Azul no Altar da Lua'),
  sq_vlad_ice_cave: p('inserir', 'iglu', 'Insira o Aquecedor Portátil dentro do Iglu de Vlad', { scene: 'igloo_vlad' }),
  sq_carmilla_shadow_loot: p('inserir', 'altar', 'Insira a Essência Celestial no Altar da Lua'),
  sq_merlin_lunar_stars: p('inserir', 'altar', 'Insira a Essência Celestial no Altar da Lua')
};

export function purposeForLesson(lessonId) {
  return LESSON_PURPOSES[lessonId] || null;
}

export function purposeForSideQuest(questId) {
  return SIDE_QUEST_PURPOSES[questId] || null;
}

const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

/**
 * A colocação em (tx,ty) cumpre a zona do propósito?
 * ctx: { isIndoor, sceneId, npcTile, incubatorTiles, altarTile }
 */
export function isPurposeZoneValid(purpose, tx, ty, ctx = {}) {
  if (!purpose) return false;
  switch (purpose.zone) {
    case 'moradia':
      return Boolean(ctx.isIndoor && OWN_DWELLING_SCENES.includes(ctx.sceneId));
    case 'iglu':
      return Boolean(ctx.isIndoor && ctx.sceneId === purpose.scene);
    case 'fora':
      return !ctx.isIndoor;
    case 'lote':
      return !ctx.isIndoor &&
        dist(tx, ty, HOUSING_PLOT.tx + 1.5, HOUSING_PLOT.ty + 1.5) <= 11;
    case 'mestre':
      return !ctx.isIndoor && Boolean(ctx.npcTile) &&
        dist(tx, ty, ctx.npcTile.tx, ctx.npcTile.ty) <= 9;
    case 'ponto':
      return !ctx.isIndoor && tx === purpose.point.tx && ty === purpose.point.ty;
    case 'ninho':
      return (ctx.incubatorTiles || []).some(t => dist(tx, ty, t.tx, t.ty) <= 2);
    case 'altar':
      return !ctx.isIndoor && Boolean(ctx.altarTile) &&
        dist(tx, ty, ctx.altarTile.tx, ctx.altarTile.ty) <= 3;
    default:
      return false; // 'acao' se cumpre usando, não colocando
  }
}

/** Centro da zona para seta/destaque, em tiles da cena atual (ou null). */
export function purposeZoneCenter(purpose, ctx = {}) {
  if (!purpose) return null;
  if (purpose.zone === 'ponto') return { ...purpose.point, w: 2, h: 2 };
  if (purpose.zone === 'lote') return { tx: HOUSING_PLOT.tx, ty: HOUSING_PLOT.ty, w: HOUSING_PLOT.w, h: HOUSING_PLOT.h };
  if (purpose.zone === 'mestre' && ctx.npcTile) return { tx: ctx.npcTile.tx - 4, ty: ctx.npcTile.ty - 4, w: 9, h: 9 };
  if (purpose.zone === 'altar' && ctx.altarTile) return { tx: ctx.altarTile.tx - 1, ty: ctx.altarTile.ty - 1, w: 3, h: 3 };
  if (purpose.zone === 'ninho' && ctx.incubatorTiles?.[0]) {
    const t = ctx.incubatorTiles[0];
    return { tx: t.tx - 1, ty: t.ty - 1, w: 3, h: 3 };
  }
  if ((purpose.zone === 'moradia' || purpose.zone === 'iglu') && !ctx.isIndoor) {
    // Fora da moradia, guia até o lote; dentro, o piso inteiro é a zona.
    return { tx: HOUSING_PLOT.tx, ty: HOUSING_PLOT.ty, w: HOUSING_PLOT.w, h: HOUSING_PLOT.h };
  }
  return null;
}

/**
 * Pegada inteira dentro do piso: toda célula do objeto precisa estar
 * num cômodo (ou vão de porta) e fora da saída. É a regra que impede
 * móvel em parede/área preta em qualquer caminho de colocação.
 */
export function footprintInsideRooms(rooms, doorways, exit, tx, ty, w = 1, h = 1) {
  const inside = (x, y) =>
    (rooms || []).some(r => x >= r.x0 && x < r.x0 + r.w && y >= r.y0 && y < r.y0 + r.h) ||
    (doorways || []).some(d => d.x === x && d.y === y);
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      const x = tx + dx;
      const y = ty + dy;
      if (!inside(x, y)) return false;
      if (exit && y >= exit.ty && x >= exit.tx && x < exit.tx + (exit.width || 1)) return false;
    }
  }
  return true;
}

// Móveis que entram na moradia. Lista explícita porque a categoria do
// manifesto (Structures) e regex de nome já recusaram mesa de estudos.
const INDOOR_FURNITURE = /^(prop_(bed|chair|table|desk|sofa|wardrobe|bookshelf|round_rug|dining|fireplace|indoor_plant|kitchen|wood_stump|park_bench|garden_planter|dragon_incubator|animated_campfire)|feature_lua_terminal|item_portable_warmer|training_dummy)/;
const INDOOR_BLOCKED = /(house|cottage|shop|ferry|boat|lighthouse|pier|bridge|cave|altar|water_well|fountain|floral_arch|tree|pine|palm|oak|magma|tent|3d_printer)/;

export function isAllowedIndoors(assetId, name = '', category = '') {
  const id = String(assetId || '').toLowerCase();
  if (!id || id === PRINTER_ASSET_ID) return false; // impressora é de fora
  if (INDOOR_FURNITURE.test(id)) return true;
  if (INDOOR_BLOCKED.test(id)) return false;
  const cat = String(category || '').toLowerCase();
  if (cat === 'furniture' || cat === 'decor' || cat === 'decoration' || cat === 'indoor' || cat === 'egg') return true;
  return /(bed|cama|desk|escrivaninha|chair|cadeira|stool|bench|sofa|table|mesa|rug|carpet|tapete|shelf|bookshelf|estante|wardrobe|armario|lamp|abajur|fireplace|lareira|plant|pot|vaso|planter|stove|fogao|chest|bau|crystal|cristal|gem|orb|mirror|espelho|barrel|dummy|terminal|grimorio)/i
    .test(`${id} ${name}`);
}

/**
 * Um propósito pendente só bloqueia reabrir a programação da lição se o
 * jogador realmente já ganhou o objeto (bolsa ou cenário). Pendente sem
 * objeto e sem lição concluída é estado inconsistente de save: não pode
 * travar quem ainda nem programou (bug do Bambu 1, 26/12/2026) — o
 * chamador descarta o pendente e abre o Estúdio normalmente.
 */
export function pendingPurposeBlocksLesson({
  pending, lessonId, assetId, completedLessons,
  inventoryIds, placedAssetIds, housingStage
} = {}) {
  if (!pending || pending.kind !== 'lesson' || pending.id !== lessonId) return false;
  const done = completedLessons instanceof Set ? completedLessons : new Set(completedLessons || []);
  if (done.has(lessonId)) return false;
  const target = String(assetId || pending.assetId || '').toLowerCase();
  if (!target) return false;
  const has = (ids) => (ids || []).some(id => String(id || '').toLowerCase() === target);
  if (has(inventoryIds) || has(placedAssetIds)) return true;
  // Reforço/expansão: o "objeto" é a própria moradia já colocada.
  if ((lessonId === 'bambu_05_tent' || lessonId === 'bambu_06_cottage') &&
      ['tent', 'tent_reinforced', 'house'].includes(housingStage)) return true;
  return false;
}

/**
 * Migração sem retroagir: quem já fez o Bambu 2 e não tem impressora
 * (nem na bolsa, nem colocada, nem propósito pendente dela) recebe uma
 * na bolsa com o objetivo de inserir fora da moradia.
 */
export function needsPrinterMigration({ completedLessons, pendingIds, inventoryIds, printerPlaced }) {
  const done = completedLessons instanceof Set ? completedLessons : new Set(completedLessons || []);
  if (!done.has('bambu_02_table')) return false;
  if (printerPlaced) return false;
  if ((inventoryIds || []).includes(PRINTER_ASSET_ID)) return false;
  if ((pendingIds || []).includes('bambu_02_table')) return false;
  return true;
}

// Marca (seenStoryBeats) da migração única que devolve à bolsa toda
// impressora colocada na pegada antiga 2x2 (correção de 02/01/2027).
export const PRINTER_RETURN_BEAT = 'impressora_3d_1x1_retorno_bolsa';

/**
 * Remove toda impressora colocada das camadas dadas (Map do mundo ou
 * objeto simples dos interiores salvos), incluindo as células filhas da
 * pegada antiga 2x2 e entradas de pilha. Retorna quantas raízes saíram;
 * célula filha órfã conta como uma impressora para não sumir com ela.
 */
export function extractPlacedPrinters(layers) {
  let roots = 0;
  let orphans = 0;
  for (const layer of Object.values(layers || {})) {
    if (!layer) continue;
    const entries = layer instanceof Map ? [...layer.entries()] : Object.entries(layer);
    for (const [key, cell] of entries) {
      if (!cell) continue;
      if (Array.isArray(cell.stack)) {
        const before = cell.stack.length;
        cell.stack = cell.stack.filter(item => item?.tileId !== PRINTER_ASSET_ID);
        roots += before - cell.stack.length;
      }
      if (cell.tileId !== PRINTER_ASSET_ID) continue;
      if (layer instanceof Map) layer.delete(key);
      else delete layer[key];
      if (cell.isRoot === false) orphans++;
      else roots++;
    }
  }
  return roots || (orphans ? 1 : 0);
}

/**
 * Objetos salvos num interior com a pegada fora do piso (parede/preto/
 * saída pelo bug antigo): devolve as raízes para voltar à bolsa.
 * layers: { solid: { 'x,y': cell }, decor: {...} }; gridOf(tileId)->{w,h}
 */
export function findInvalidIndoorObjects(layers, rooms, doorways, exit, gridOf) {
  const invalid = [];
  for (const layerName of ['solid', 'decor']) {
    for (const cell of Object.values(layers?.[layerName] || {})) {
      if (!cell?.tileId || cell.isRoot === false) continue;
      const tx = cell.rootX;
      const ty = cell.rootY;
      if (!Number.isInteger(tx) || !Number.isInteger(ty)) continue;
      const { w = 1, h = 1 } = gridOf(cell.tileId) || {};
      const rotated = cell.rotation === 90 || cell.rotation === 270;
      if (!footprintInsideRooms(rooms, doorways, exit, tx, ty, rotated ? h : w, rotated ? w : h)) {
        invalid.push({ layerName, tx, ty, tileId: cell.tileId, cell });
      }
    }
  }
  return invalid;
}
