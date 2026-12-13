import { drawAstraSparkles } from './vfx/AstraSparkles.js';
import { loadDragonFrames, dragonPortraitPath, dragonStampPath } from './DragonSprites.js';
import { DragonSkillVFX } from './vfx/DragonSkillVFX.js';
import { soundFX } from './SoundFX.js';

export const SKILL_UNLOCK_LEVELS = [1, 6, 12, 3]; // Slot 1 (Básica): Nv.1 | Slot 2 (Área): Nv.6 | Slot 3 (Suprema): Nv.12 | Slot 4 (Esquiva): Nv.3

export const DRAGON_FOOD_ITEMS = {
  item_energy_berry: { name: 'Fruta Energética', hpPct: 0.55, energy: 45, duration: 8 },
  sea_bass: { name: 'Robalo Fresco', hpPct: 0.65, energy: 35, duration: 8 },
  magic_flower: { name: 'Flor Astral', hpPct: 0.50, energy: 40, duration: 8 },
  seed_berry_bush: { name: 'Frutas Silvestres', hpPct: 0.35, energy: 25, duration: 8 },
  soft_hay: { name: 'Feno Fresco', hpPct: 0.30, energy: 20, duration: 8 }
};

/**
 * Dragon Manager - Sprint 5 Complete System
 * Catálogo dos 10 Dragões Oficiais, 4 Skills Elementais (Teclas 1 a 4),
 * Escalonamento de Alcance por Nível (1 Tile até a Tela Toda),
 * Interação com o Terreno (Destruir Árvores/Pedras, Congelar/Evaporar Água, Poças, Vento),
 * HUD Lateral de Formação (4 Slots), Drag & Drop e Pet Follow/Mount AI.
 */

// Lateral values align the seated avatar with the saddle in the east-facing art.
const mountProfiles = {
  dragon_water_frost: { side: 176, front: 120, x: 0, y: 0, bob: 10 },
  dragon_water_abyss: { side: 176, front: 120, x: 0, y: -6, bob: 10 },
  dragon_mythic_lua: { side: 158, front: 120, x: 8, y: 5 },
  dragon_fly_storm: { side: 148, front: 116, x: -5, y: 1, bob: 10 },
  dragon_fly_zephyr: { side: 148, front: 116, x: 6, y: 2, bob: 10 },
  dragon_fly_solar: { side: 158, front: 120, x: -8, y: 5 },
  dragon_land_boulder: { side: 158, front: 120, x: -14, y: -1, bob: 10 },
  dragon_land_magma: { side: 158, front: 120, x: -10, y: 1, bob: 10 },
  dragon_land_forest: { side: 168, front: 120, x: -3, y: 6, bob: 10 },
  dragon_water_coral: { side: 176, front: 120, x: 19, y: -2, bob: 10 }
};

// SVG canvas width, canvas height, visible height and baseline in source pixels.
const dragonArtworkBounds = {
  dragon_mythic_lua: { side: [440, 440, 327, 384], south: [440, 480, 375, 429], north: [440, 480, 374, 428] },
  dragon_fly_storm: { side: [440, 440, 339, 389], south: [440, 480, 383, 432], north: [440, 480, 383, 432] },
  dragon_fly_zephyr: { side: [440, 440, 381, 411], south: [440, 480, 404, 442], north: [440, 480, 403, 440] },
  dragon_fly_solar: { side: [440, 440, 375, 407], south: [440, 480, 407, 444], north: [440, 480, 407, 444] },
  dragon_land_boulder: { side: [440, 440, 371, 405], south: [440, 480, 383, 428], north: [440, 480, 393, 438] },
  dragon_land_magma: { side: [440, 440, 367, 404], south: [440, 480, 387, 434], north: [440, 480, 386, 433] },
  dragon_land_forest: { side: [440, 440, 347, 388], south: [440, 480, 391, 435], north: [440, 480, 390, 433] },
  dragon_water_coral: { side: [440, 440, 239, 341], south: [440, 480, 375, 428], north: [440, 480, 380, 433] },
  dragon_water_abyss: { side: [440, 440, 326, 381], south: [440, 480, 374, 423], north: [440, 480, 387, 435] },
  dragon_water_frost: { side: [440, 440, 313, 385], south: [440, 480, 390, 434], north: [440, 480, 389, 433] }
};

function dragonMountProfile(id) {
  return mountProfiles[id] || mountProfiles.dragon_water_coral;
}

export const ISLAND_COMBAT_TIERS = {
  ilha_lua: { min: 1, max: 4 },
  ilha_glacial: { min: 3, max: 6 },
  ilha_vulcanica: { min: 6, max: 10 },
  ilha_tempestade: { min: 9, max: 14 },
  terran_boss: { min: 12, max: 18 }
};

export function computeBalancedWildLevel(tx, ty, tileId, refLevel = 1) {
  const spread = ((Math.abs(tx * 31 + ty * 17) % 4) - 1); // -1, 0, +1, +2
  let tier = ISLAND_COMBAT_TIERS.ilha_lua;
  if (tileId === 'dragon_land_boulder' && tx > -24 && ty < 42 && tx < 85) {
    tier = ISLAND_COMBAT_TIERS.terran_boss;
  } else if (tx <= -24) {
    tier = ISLAND_COMBAT_TIERS.ilha_vulcanica;
  } else if (ty >= 42) {
    tier = ISLAND_COMBAT_TIERS.ilha_glacial;
  } else if (tx >= 85) {
    tier = ISLAND_COMBAT_TIERS.ilha_tempestade;
  }
  const raw = Math.max(1, (refLevel || 1) + spread);
  return Math.max(tier.min, Math.min(tier.max, raw));
}

export function getDragonSpriteLayout(id, direction, mounted = false) {
  const view = direction === 'north' || direction === 'south' ? direction : 'side';
  const bounds = dragonArtworkBounds[id];
  const profile = dragonMountProfile(id);
  const mountedAdjustment = mounted ? 0.9 : 1;
  if (!bounds) {
    const size = (mounted ? profile.front : 104) * mountedAdjustment;
    return { left: -size / 2, top: -size / 2, width: size, height: size };
  }

  const [, sideHeight, sideVisibleHeight, sideBaseline] = bounds.side;
  const [width, height, visibleHeight, baseline] = bounds[view];
  // Normaliza todos os ângulos (perfil, frente e costas) pela mesma altura visível
  const targetVisibleHeight = profile.front * 0.77 * mountedAdjustment;
  const scale = targetVisibleHeight / visibleHeight;
  const sideScale = targetVisibleHeight / sideVisibleHeight;
  return {
    left: -width * scale / 2,
    top: (sideBaseline - sideHeight / 2) * sideScale - baseline * scale,
    width: width * scale,
    height: height * scale
  };
}

export function getDragonMountLayout(id, direction, time = 0) {
  const profile = dragonMountProfile(id);
  const side = direction !== 'north' && direction !== 'south';
  const sprite = getDragonSpriteLayout(id, direction, true);
  // Follow the saddle at the same discrete 10 fps as the eight SVG frames.
  const frame = Math.floor(time * 10) % 8;
  const bob = (profile.bob || 0) * Math.sin(frame * Math.PI / 4);
  const originalY = side ? profile.y : direction === 'north' ? 8 : -3;
  const originalSize = side ? profile.side : profile.front;
  return {
    sprite,
    x: side ? profile.x * sprite.width / originalSize * (direction === 'west' ? -1 : 1) : 0,
    y: sprite.top + sprite.height * (0.5 + originalY / originalSize + bob / (side ? 440 : 480)),
    scale: 1.03
  };
}

function drawAstraFlight(ctx, sprite, frame, time, direction) {
  if (direction === 'north' || direction === 'south') {
    drawAstraSparkles(ctx, sprite, frame, time, direction);
  } else {
    drawAstraSparkles(ctx, sprite, frame, time, 'back');
    drawAstraSparkles(ctx, sprite, frame, time, 'front');
  }
}

export const DRAGON_CATALOG = [
  {
    id: 'dragon_fly_zephyr',
    name: 'Zephyra, o Dragão dos Ventos',
    category: 'fly',
    element: 'Ar / Vento',
    color: '#38bdf8',
    secondaryColor: '#fef08a',
    icon: 'Ar',
    iconPath: 'assets/Dragon/dragon_fly_zephyr/flying_south_front/zephyr_flying_south_frame_1.svg',
    image: 'assets/Dragon/dragon_fly_zephyr/flying_south_front/zephyr_flying_south_frame_1.svg',
    fieldMove: 'Voo Livre sobre Penhascos e Rios',
    mountSpeedMultiplier: 1.8,
    socketOffset: { x: 0, y: -18 },
    desc: 'Dragão alado ágil de escamas celestes e asas emplumadas. Permite voar sobre a água.',
    skills: [
      {
        id: 'zephyr_s1',
        name: 'Lâmina de Vento',
        key: '1',
        type: 'attack',
        element: 'wind',
        cooldown: 1.2,
        energyCost: 8,
        baseDamage: 24,
        terrainAction: 'vegetation',
        desc: 'Rajada cortante de vento que destrói vegetação e corta inimigos.'
      },
      {
        id: 'zephyr_s2',
        name: 'Vendaval Propulsor',
        key: '2',
        type: 'terrain',
        element: 'wind',
        cooldown: 3.5,
        energyCost: 18,
        baseDamage: 18,
        knockback: 180,
        terrainAction: 'wind_push',
        desc: 'Cone de vento poderoso que empurra alvos e objetos para trás.'
      },
      {
        id: 'zephyr_s3',
        name: 'Ciclone Devastador',
        key: '3',
        type: 'ultimate',
        element: 'wind',
        cooldown: 8.0,
        energyCost: 40,
        baseDamage: 70,
        knockback: 250,
        terrainAction: 'vegetation_rock_push',
        desc: 'Vórtice colossal que suga, destrói obstáculos e atordoa alvos em grande área.'
      },
      {
        id: 'zephyr_s4',
        name: 'Salto Aéreo',
        key: '4',
        type: 'dodge',
        element: 'wind',
        cooldown: 3.0,
        energyCost: 12,
        invulnDuration: 0.8,
        desc: 'Salto acrobático no ar que garante invulnerabilidade e esquiva rápida.'
      }
    ]
  },
  {
    id: 'dragon_fly_storm',
    name: 'Volt, o Dragão do Trovão',
    category: 'fly',
    element: 'Elétrico',
    color: '#818cf8',
    secondaryColor: '#22d3ee',
    icon: 'Trovão',
    iconPath: 'assets/Dragon/dragon_fly_storm/flying/dragon_flying_frame_1.svg',
    image: 'assets/Dragon/dragon_fly_storm/flying/dragon_flying_frame_1.svg',
    fieldMove: 'Iluminação por Faíscas e Voo Elétrico',
    mountSpeedMultiplier: 1.9,
    socketOffset: { x: 0, y: -18 },
    desc: 'Escamas roxo-índigo com chifrinhos de raio azul. Pisca em velocidade impressionante.',
    skills: [
      {
        id: 'volt_s1',
        name: 'Centelha Rápida',
        key: '1',
        type: 'attack',
        element: 'electric',
        cooldown: 1.0,
        energyCost: 10,
        baseDamage: 28,
        terrainAction: 'electric_shock',
        desc: 'Dardo elétrico veloz de alta chance crítica.'
      },
      {
        id: 'volt_s2',
        name: 'Descarga Terrestre',
        key: '2',
        type: 'terrain',
        element: 'electric',
        cooldown: 3.2,
        energyCost: 20,
        baseDamage: 32,
        terrainAction: 'rock',
        desc: 'Pulso de choque condutivo que fragmenta rochas e pedras frágeis.'
      },
      {
        id: 'volt_s3',
        name: 'Tempestade de Raios',
        key: '3',
        type: 'ultimate',
        element: 'electric',
        cooldown: 7.5,
        energyCost: 45,
        baseDamage: 85,
        terrainAction: 'rock_electric',
        desc: 'Raios múltiplos que caem do céu iluminando a tela e destruindo o solo.'
      },
      {
        id: 'volt_s4',
        name: 'Piscar Relâmpago',
        key: '4',
        type: 'dodge',
        element: 'electric',
        cooldown: 2.8,
        energyCost: 14,
        invulnDuration: 0.75,
        desc: 'Teleporte instantâneo em linha reta com descarga de faíscas protetora.'
      }
    ]
  },
  {
    id: 'dragon_fly_solar',
    iconPath: dragonPortraitPath('dragon_fly_solar'),
    image: dragonPortraitPath('dragon_fly_solar'),
    name: 'Sol, o Dragão da Aurora',
    category: 'fly',
    element: 'Luz Solar',
    color: '#fbbf24',
    secondaryColor: '#f97316',
    icon: 'Solar',
    fieldMove: 'Acelera Cultivos e Clima Solar',
    mountSpeedMultiplier: 1.75,
    socketOffset: { x: 0, y: -18 },
    desc: 'Crista em leque como raios solares e escamas degradê amarelo e laranja.',
    skills: [
      {
        id: 'solar_s1',
        name: 'Raio da Aurora',
        key: '1',
        type: 'attack',
        element: 'solar',
        cooldown: 1.3,
        energyCost: 9,
        baseDamage: 26,
        terrainAction: 'vegetation',
        desc: 'Feixe de luz solar focado que queima folhagens e ilumina o ambiente.'
      },
      {
        id: 'solar_s2',
        name: 'Onda de Calor',
        key: '2',
        type: 'terrain',
        element: 'solar',
        cooldown: 3.5,
        energyCost: 22,
        baseDamage: 24,
        terrainAction: 'evaporate_water',
        desc: 'Calor intenso que evapora poças e água rasa em terra firme seca.'
      },
      {
        id: 'solar_s3',
        name: 'Supernova Solar',
        key: '3',
        type: 'ultimate',
        element: 'solar',
        cooldown: 8.5,
        energyCost: 48,
        baseDamage: 90,
        terrainAction: 'evaporate_vegetation',
        desc: 'Explosão estelar colossal que cega, queima e evapora toda a água ao redor.'
      },
      {
        id: 'solar_s4',
        name: 'Clarão Protetor',
        key: '4',
        type: 'dodge',
        element: 'solar',
        cooldown: 3.0,
        energyCost: 12,
        invulnDuration: 0.85,
        desc: 'Luz solar ofuscante que concede invulnerabilidade e repele agressores.'
      }
    ]
  },
  {
    id: 'dragon_land_boulder',
    iconPath: dragonPortraitPath('dragon_land_boulder'),
    image: dragonPortraitPath('dragon_land_boulder'),
    name: 'Terran, o Dragão de Rocha',
    category: 'land',
    element: 'Terra / Rocha',
    color: '#78716c',
    secondaryColor: '#84cc16',
    icon: 'Rocha',
    fieldMove: 'Quebra de Rochas e Mineração Rápida',
    mountSpeedMultiplier: 1.45,
    socketOffset: { x: 0, y: -14 },
    desc: 'Dragão robusto com carapaça de pedra polida e placas de musgo verde no dorso.',
    skills: [
      {
        id: 'terran_s1',
        name: 'Garras de Pedra',
        key: '1',
        type: 'attack',
        element: 'earth',
        cooldown: 1.1,
        energyCost: 7,
        baseDamage: 30,
        terrainAction: 'rock_vegetation',
        desc: 'Golpe pesado de garras de granito que corta troncos e quebra pedras.'
      },
      {
        id: 'terran_s2',
        name: 'Impacto Sísmico',
        key: '2',
        type: 'terrain',
        element: 'earth',
        cooldown: 3.0,
        energyCost: 18,
        baseDamage: 38,
        terrainAction: 'rock',
        desc: 'Esmagamento de solo que destrói rochas, minérios e abre caminhos.'
      },
      {
        id: 'terran_s3',
        name: 'Terremoto Rochoso',
        key: '3',
        type: 'ultimate',
        element: 'earth',
        cooldown: 8.0,
        energyCost: 44,
        baseDamage: 80,
        terrainAction: 'rock_all',
        desc: 'Faz brotar estacas afiadas de rocha do chão em uma vasta onda sísmica.'
      },
      {
        id: 'terran_s4',
        name: 'Carapaça Blindada',
        key: '4',
        type: 'dodge',
        element: 'earth',
        cooldown: 3.0,
        energyCost: 10,
        invulnDuration: 0.9,
        desc: 'Postura defensiva pétrea impenetrável que absorve todo o impacto.'
      }
    ]
  },
  {
    id: 'dragon_land_magma',
    iconPath: dragonPortraitPath('dragon_land_magma'),
    image: dragonPortraitPath('dragon_land_magma'),
    name: 'Ignis, o Dragão de Lava',
    category: 'land',
    element: 'Fogo Vulcânico',
    color: '#ef4444',
    secondaryColor: '#f97316',
    icon: 'Fogo',
    fieldMove: 'Derrete Gelo e Acende Tochas Noturnas',
    mountSpeedMultiplier: 1.6,
    socketOffset: { x: 0, y: -15 },
    desc: 'Obsidiana escura com barriga cor de brasa incandescente e rastro de calor.',
    skills: [
      {
        id: 'ignis_s1',
        name: 'Presas de Brasa',
        key: '1',
        type: 'attack',
        element: 'fire',
        cooldown: 1.2,
        energyCost: 9,
        baseDamage: 28,
        terrainAction: 'vegetation',
        desc: 'Mordida incandescente que incendeia árvores e folhagens transformando-as em cinzas.'
      },
      {
        id: 'ignis_s2',
        name: 'Bafo de Magma',
        key: '2',
        type: 'terrain',
        element: 'fire',
        cooldown: 3.4,
        energyCost: 22,
        baseDamage: 36,
        terrainAction: 'evaporate_rock_vegetation',
        desc: 'Jato de lava derretida que evapora água, quebra rochas e incendeia obstáculos.'
      },
      {
        id: 'ignis_s3',
        name: 'Erupção Vulcânica',
        key: '3',
        type: 'ultimate',
        element: 'fire',
        cooldown: 8.2,
        energyCost: 50,
        baseDamage: 95,
        terrainAction: 'fire_all',
        desc: 'Pilares gigantes de fogo vulcânico e magma cobrindo o campo de batalha.'
      },
      {
        id: 'ignis_s4',
        name: 'Explosão de Cinzas',
        key: '4',
        type: 'dodge',
        element: 'fire',
        cooldown: 2.9,
        energyCost: 12,
        invulnDuration: 0.8,
        desc: 'Nuvem de fumaça preta e brasas com salto evasivo para trás.'
      }
    ]
  },
  {
    id: 'dragon_land_forest',
    iconPath: dragonPortraitPath('dragon_land_forest'),
    image: dragonPortraitPath('dragon_land_forest'),
    name: 'Sylva, a Guardiã da Floresta',
    category: 'land',
    element: 'Natureza',
    color: '#10b981',
    secondaryColor: '#f472b6',
    icon: 'Flora',
    fieldMove: 'Germina Flores e Aumenta Colheita',
    mountSpeedMultiplier: 1.5,
    socketOffset: { x: 0, y: -14 },
    desc: 'Escamas verde-menta com chifrinhos de galho floridos e cauda de samambaia.',
    skills: [
      {
        id: 'sylva_s1',
        name: 'Chicote de Cipó',
        key: '1',
        type: 'attack',
        element: 'nature',
        cooldown: 1.0,
        energyCost: 8,
        baseDamage: 25,
        terrainAction: 'vegetation',
        desc: 'Chicote de espinhos vegetais que poda arbustos e atinge alvos com precisão.'
      },
      {
        id: 'sylva_s2',
        name: 'Raízes Vivas',
        key: '2',
        type: 'terrain',
        element: 'nature',
        cooldown: 3.3,
        energyCost: 20,
        baseDamage: 26,
        terrainAction: 'nature_root',
        desc: 'Brota raízes do solo que imobilizam inimigos e colhem recursos florestais.'
      },
      {
        id: 'sylva_s3',
        name: 'Fúria da Floresta',
        key: '3',
        type: 'ultimate',
        element: 'nature',
        cooldown: 7.8,
        energyCost: 42,
        baseDamage: 78,
        terrainAction: 'nature_all',
        desc: 'Tormenta de pétalas afiadas e vinhas gigantes em área expansível.'
      },
      {
        id: 'sylva_s4',
        name: 'Manto de Folhas',
        key: '4',
        type: 'dodge',
        element: 'nature',
        cooldown: 2.8,
        energyCost: 10,
        invulnDuration: 0.8,
        desc: 'Giro evasivo que deixa um toco ilusório e camufla com folhas caindo.'
      }
    ]
  },
  {
    id: 'dragon_water_coral',
    iconPath: dragonPortraitPath('dragon_water_coral'),
    image: dragonPortraitPath('dragon_water_coral'),
    name: 'Coralis, a Serpente dos Recifes',
    category: 'water',
    element: 'Água Marinha',
    color: '#06b6d4',
    secondaryColor: '#f43f5e',
    icon: 'Oceano',
    fieldMove: 'Navegação em Águas Profundas e Pesca',
    mountSpeedMultiplier: 1.7,
    socketOffset: { x: 0, y: -12 },
    desc: 'Corpo serpentino azul-turquesa com barbatanas de coral rosa-pastel.',
    skills: [
      {
        id: 'coralis_s1',
        name: 'Jato de Bolhas',
        key: '1',
        type: 'attack',
        element: 'water',
        cooldown: 1.1,
        energyCost: 8,
        baseDamage: 24,
        terrainAction: 'water_splash',
        desc: 'Disparo veloz de esferas d\'água pressurizadas.'
      },
      {
        id: 'coralis_s2',
        name: 'Torrente dos Recifes',
        key: '2',
        type: 'terrain',
        element: 'water',
        cooldown: 3.2,
        energyCost: 18,
        baseDamage: 28,
        terrainAction: 'create_puddle',
        desc: 'Enxurrada marinha que molha o solo criando poças transitáveis com reflexos.'
      },
      {
        id: 'coralis_s3',
        name: 'Maelstrom Oceânico',
        key: '3',
        type: 'ultimate',
        element: 'water',
        cooldown: 8.0,
        energyCost: 46,
        baseDamage: 82,
        terrainAction: 'puddle_water_all',
        desc: 'Turbilhão de água gigante que suga alvos e inunda a área ao redor.'
      },
      {
        id: 'coralis_s4',
        name: 'Mergulho Rápido',
        key: '4',
        type: 'dodge',
        element: 'water',
        cooldown: 2.9,
        energyCost: 12,
        invulnDuration: 0.85,
        desc: 'Submerge no solo ou água deixando um splash e reaparecendo com segurança.'
      }
    ]
  },
  {
    id: 'dragon_water_frost',
    iconPath: dragonPortraitPath('dragon_water_frost'),
    image: dragonPortraitPath('dragon_water_frost'),
    name: 'Glacius, o Dragão dos Icebergs',
    category: 'water',
    element: 'Gelo Glacial',
    color: '#bae6fd',
    secondaryColor: '#38bdf8',
    icon: 'Gelo',
    fieldMove: 'Congela a Água Criando Pontes de Gelo',
    mountSpeedMultiplier: 1.65,
    socketOffset: { x: 0, y: -14 },
    desc: 'Escamas brancas como neve com espinhos de cristal de gelo translúcidos.',
    skills: [
      {
        id: 'glacius_s1',
        name: 'Lança de Gelo',
        key: '1',
        type: 'attack',
        element: 'ice',
        cooldown: 1.2,
        energyCost: 9,
        baseDamage: 27,
        terrainAction: 'frost',
        desc: 'Estalactite afiada de gelo que perfura alvos causando lentidão.'
      },
      {
        id: 'glacius_s2',
        name: 'Sopro Congelante',
        key: '2',
        type: 'terrain',
        element: 'ice',
        cooldown: 3.5,
        energyCost: 20,
        baseDamage: 25,
        terrainAction: 'freeze_water',
        desc: 'Jato glacial que congela a água criando pontes sólidas de gelo para caminhar.'
      },
      {
        id: 'glacius_s3',
        name: 'Nevasca Absoluta',
        key: '3',
        type: 'ultimate',
        element: 'ice',
        cooldown: 8.5,
        energyCost: 48,
        baseDamage: 88,
        terrainAction: 'freeze_all',
        desc: 'Nevasca glacial que congela toda a água visível e paralisa alvos na tela.'
      },
      {
        id: 'glacius_s4',
        name: 'Escudo Glacial',
        key: '4',
        type: 'dodge',
        element: 'ice',
        cooldown: 3.0,
        energyCost: 14,
        invulnDuration: 0.9,
        desc: 'Barreira protetora de cristais de gelo que estilhaça ao esquivar.'
      }
    ]
  },
  {
    id: 'dragon_water_abyss',
    iconPath: dragonPortraitPath('dragon_water_abyss'),
    image: dragonPortraitPath('dragon_water_abyss'),
    name: 'Nox, o Dragão Abissal',
    category: 'water',
    element: 'Sombra Abissal',
    color: '#312e81',
    secondaryColor: '#06b6d4',
    icon: 'Abismo',
    fieldMove: 'Visão Noturna no Fundo do Mar e Baús Ocultos',
    mountSpeedMultiplier: 1.6,
    socketOffset: { x: 0, y: -14 },
    desc: 'Azul-marinho escuro com pintas neon ciano brilhantes e lanterninha luminescente.',
    skills: [
      {
        id: 'nox_s1',
        name: 'Orbe da Penumbra',
        key: '1',
        type: 'attack',
        element: 'shadow',
        cooldown: 1.1,
        energyCost: 9,
        baseDamage: 27,
        terrainAction: 'shadow',
        desc: 'Esfera concentrada de sombra abissal que drena energia do alvo.'
      },
      {
        id: 'nox_s2',
        name: 'Maré Negra',
        key: '2',
        type: 'terrain',
        element: 'shadow',
        cooldown: 3.4,
        energyCost: 20,
        baseDamage: 30,
        terrainAction: 'create_puddle',
        desc: 'Onda de água escura abissal que apaga tochas e umedece o terreno.'
      },
      {
        id: 'nox_s3',
        name: 'Chamado das Profundezas',
        key: '3',
        type: 'ultimate',
        element: 'shadow',
        cooldown: 8.2,
        energyCost: 46,
        baseDamage: 86,
        terrainAction: 'shadow_all',
        desc: 'Tentáculos sombrios que emergem do solo em grande área devorando a luz.'
      },
      {
        id: 'nox_s4',
        name: 'Névoa Bioluminescente',
        key: '4',
        type: 'dodge',
        element: 'shadow',
        cooldown: 2.8,
        energyCost: 12,
        invulnDuration: 0.8,
        desc: 'Dispersão de tinta abissal neon com esquiva invisível momentânea.'
      }
    ]
  },
  {
    id: 'dragon_mythic_lua',
    iconPath: dragonPortraitPath('dragon_mythic_lua'),
    image: dragonPortraitPath('dragon_mythic_lua'),
    name: 'Astra, o Dragão Guardião da Lua',
    category: 'mythic',
    element: 'Arcano / Estelar',
    color: '#e0e7ff',
    secondaryColor: '#fbbf24',
    icon: 'Lua',
    fieldMove: 'Voo Supremo, Travessia Terrestre e Aquática',
    mountSpeedMultiplier: 2.1,
    socketOffset: { x: 0, y: -20 },
    desc: 'O dragão sagrado da Ilha Lua. Escamas prateadas, chifres de lua crescente e runas amarelas.',
    skills: [
      {
        id: 'astra_s1',
        name: 'Feixe Estelar',
        key: '1',
        type: 'attack',
        element: 'stellar',
        cooldown: 1.0,
        energyCost: 10,
        baseDamage: 34,
        terrainAction: 'stellar',
        desc: 'Raio de energia cósmica lunar que desintegra obstáculos.'
      },
      {
        id: 'astra_s2',
        name: 'Eclipse Elemental',
        key: '2',
        type: 'terrain',
        element: 'stellar',
        cooldown: 3.2,
        energyCost: 24,
        baseDamage: 38,
        terrainAction: 'evaporate_freeze_push',
        desc: 'Harmoniza os elementos em um pulso que transforma terrenos ao redor.'
      },
      {
        id: 'astra_s3',
        name: 'Meteoro Lunar',
        key: '3',
        type: 'ultimate',
        element: 'stellar',
        cooldown: 9.0,
        energyCost: 55,
        baseDamage: 110,
        terrainAction: 'stellar_all',
        desc: 'Invoca um meteoro de cristal colossal que impacta a tela toda em explosão estelar.'
      },
      {
        id: 'astra_s4',
        name: 'Dobra Temporal',
        key: '4',
        type: 'dodge',
        element: 'stellar',
        cooldown: 3.2,
        energyCost: 16,
        invulnDuration: 1.2,
        desc: 'Dobra a gravidade e o tempo, desacelerando o mundo ao redor durante a esquiva.'
      }
    ]
  }
];

export class DragonManager {
  constructor() {
    this.dragonCatalog = DRAGON_CATALOG;

    // Player Bag B (Party up to 6 dragons)
    // Início zerado: nenhum dragão na bolsa. Dragões surgem de ovos chocados.
    this.dragonParty = [];

    // 4-Slot Battle Formation (Slots 0, 1, 2, 3)
    this.activeFormation = [null, null, null, null];

    // Active state: companion (follows player) or mount (player rides)
    this.activeDragonId = null;
    this.mode = 'none'; // 'follow', 'mounted', 'none'
    
    // Skill Cooldown Timers for Slots [1], [2], [3], [4]
    this.skillCooldowns = [0, 0, 0, 0];
    this.skillMaxCooldowns = [2.0, 3.0, 8.0, 3.0];

    // Pet Follow Position and Physics
    this.x = 320;
    this.y = 320;
    this.targetX = 320;
    this.targetY = 320;
    this.direction = 'south';
    this.floatTimer = 0;
    this.state = 'idle'; // 'idle', 'follow', 'mounted', 'combat', 'dodge', 'field_move'

    // Flight Altitude System (Q: Descend/Land, E: Ascend/Fly higher)
    this.flightAltitude = 0; // Current altitude in pixels (0 to 120)
    this.targetFlightAltitude = 0; // Target altitude
    this.maxFlightAltitude = 120; // Max flight height

    // Tactical Dodge State
    this.isDodging = false;
    // Lua Dragon Puzzle Control Lock (pauses Pet Follow AI while Lua commands drive the dragon)
    this.puzzleControlActive = false;
    this.dodgeDuration = 0.8;
    this.dodgeTimer = 0;
    this.dodgeCooldown = 3.0;
    this.dodgeCooldownTimer = 0;

    // Callbacks de Fase 3 (dano no jogador a pé & desmaio)
    this.onPlayerHit = null;
    this.onPlayerFaint = null;

    // Combat Entities & Particle Systems
    this.combatParticles = [];
    this.sakugaVfx = new DragonSkillVFX();
    this.pendingTerrainActions = [];
    this.damageNumbers = [];
    this.defeatAnimations = [];
    this.onDragonDefeated = null;
    this.onWildDragonDefeated = null;
    this.combatCooldown = 0;

    // Training Targets in World (placed dynamically by ADM in Edit Mode)
    this.trainingTargets = [];

    // Wild Dragon Nests in World (placed dynamically by ADM in Edit Mode)
    this.wildNests = [];

    // Autonomous Wild Dragons FSM Map (placed by ADM in Edit Mode)
    this.wildDragons = new Map();

    // Cel-Shade Aquatic Wake & Wave Trails
    this.waterWakeNodes = [];
    this.waterWakeSplashes = [];
    this.wakeSpawnTimer = 0;

    // Out of Combat Timer for Gradual HP Regeneration
    this.outOfCombatTimer = 0; // When > 0, dragon is in battle

    // Battle Arena, Camera, NPC Manager & Farming System references (injected by main.js)
    this.battleArena = null;
    this.camera = null;
    this.npcManager = null;
    this.farmingSystem = null;

    // Animated Sprite Assets Loader & Cache
    this.dragonSpriteFrames = {};
    this.loadDragonSpriteFrames();
  }

  // Load and cache SVG frame animation assets for dragons
  loadDragonSpriteFrames() {
    this.dragonSpriteFrames = loadDragonFrames();
  }

  // Trigger Combat Activity (resets out-of-battle timer)
  triggerCombatActivity(duration = 5.0) {
    this.outOfCombatTimer = Math.max(this.outOfCombatTimer, duration);
  }

  // Check if player's dragon is currently in battle
  isInCombat() {
    return this.outOfCombatTimer > 0 || this.state === 'combat';
  }

  // Formation Management Methods (4 Slots)
  getFormation() {
    return this.activeFormation.map((id, index) => {
      if (!id) return null;
      return this.dragonParty.find(d => d.id === id) || null;
    });
  }

  setFormationSlot(slotIndex, dragonId) {
    if (slotIndex < 0 || slotIndex >= 4) return false;
    // Check if dragon exists in party
    if (dragonId !== null && !this.dragonParty.some(d => d.id === dragonId)) {
      return false;
    }
    // Remove if duplicate in another slot
    if (dragonId !== null) {
      for (let i = 0; i < 4; i++) {
        if (i !== slotIndex && this.activeFormation[i] === dragonId) {
          this.activeFormation[i] = null;
        }
      }
    }
    this.activeFormation[slotIndex] = dragonId;
    return true;
  }

  swapFormation(fromIndex, toIndex) {
    if (fromIndex < 0 || fromIndex >= 4 || toIndex < 0 || toIndex >= 4) return false;
    const temp = this.activeFormation[fromIndex];
    this.activeFormation[fromIndex] = this.activeFormation[toIndex];
    this.activeFormation[toIndex] = temp;
    return true;
  }

  switchActiveDragonFromSlot(slotIndex) {
    if (slotIndex < 0 || slotIndex >= 4) return { success: false, reason: 'Slot inválido!' };
    const targetId = this.activeFormation[slotIndex];
    if (!targetId) return { success: false, reason: 'Nenhum dragão neste slot da formação!' };
    
    if (this.activeDragonId === targetId) {
      return { success: true, alreadyActive: true, dragon: this.getActiveDragon() };
    }

    const dragon = this.dragonParty.find(d => d.id === targetId);
    if (!dragon) return { success: false, reason: 'Dragão não encontrado!' };

    // Spawn summoning magical poof particle FX
    this.spawnSummonParticles(this.x, this.y, dragon);

    this.activeDragonId = targetId;
    return { success: true, switched: true, dragon };
  }

  /**
   * Vantagem Elemental (+35% dano) para Duelos de Sintonia.
   */
  getElementalMultiplier(attackerElement = '', defenderElement = '') {
    const atk = String(attackerElement || '').toLowerCase();
    const def = String(defenderElement || '').toLowerCase();
    const isWaterIce = (s) => s.includes('água') || s.includes('agua') || s.includes('gelo') || s.includes('sombra');
    const isFireSolar = (s) => s.includes('fogo') || s.includes('magma') || s.includes('solar') || s.includes('luz');
    const isEarthNature = (s) => s.includes('terra') || s.includes('rocha') || s.includes('natureza');
    const isElectricWind = (s) => s.includes('elétrico') || s.includes('eletrico') || s.includes('trov') || s.includes('vento') || s.includes('ar');

    if (isWaterIce(atk) && isFireSolar(def)) return 1.35;
    if (isFireSolar(atk) && (isEarthNature(def) || def.includes('gelo'))) return 1.35;
    if (isEarthNature(atk) && isElectricWind(def)) return 1.35;
    if (isElectricWind(atk) && isWaterIce(def)) return 1.35;
    return 1.0;
  }

  getParty() {
    return this.dragonParty;
  }

  getActiveDragon() {
    return this.dragonParty.find(d => d.id === this.activeDragonId) || this.dragonParty[0] || null;
  }

  setActiveDragon(dragonId) {
    const dragon = this.dragonParty.find(d => d.id === dragonId);
    if (dragon) {
      this.activeDragonId = dragon.id;
      return { success: true, dragon };
    }
    return { success: false, reason: 'Dragão não encontrado na Bag B!' };
  }

  setMode(mode) {
    if (['follow', 'mounted', 'none'].includes(mode)) {
      this.mode = mode;
      return true;
    }
    return false;
  }

  isMounted() {
    return this.mode === 'mounted';
  }

  isFollowing() {
    return this.mode === 'follow';
  }

  canActiveDragonFly() {
    if (typeof window !== 'undefined' && window.game?.indoorSceneManager?.isIndoor) {
      return false;
    }
    const active = this.getActiveDragon();
    // Apenas dragões voadores ('fly') e míticos ('mythic') possuem asas e capacidade de voo.
    // Dragões terrestres ('land') e aquáticos ('water') não podem voar.
    return !!(active && (active.category === 'fly' || active.category === 'mythic'));
  }

  ascendFlight(amount = 25) {
    if (!this.canActiveDragonFly() || this.mode !== 'mounted') return false;
    if (this.isFlightBlockedByBlizzard) {
      if (typeof this.onFlightBlocked === 'function') this.onFlightBlocked('blizzard');
      return false;
    }
    this.targetFlightAltitude = Math.min(this.maxFlightAltitude, this.targetFlightAltitude + amount);
    return true;
  }

  descendFlight(amount = 25, player = null, tileMap = null) {
    if (!this.canActiveDragonFly() || this.mode !== 'mounted') return false;
    const activePlayer = player || (typeof window !== 'undefined' ? window.game?.player : null);
    const activeMap = tileMap || this.currentTileMap || (typeof window !== 'undefined' ? window.game?.tileMap : null);
    const nextAlt = Math.max(0, this.targetFlightAltitude - amount);

    if (activePlayer && activeMap && typeof activeMap.isPointOverGiantWhale === 'function') {
      const footX = activePlayer.x + 32;
      const footY = activePlayer.y + 56;
      if (nextAlt < 35 && activeMap.isPointOverGiantWhale(footX, footY, 22)) {
        if (typeof window !== 'undefined' && window.game?.showToast) {
          window.game.showToast('Você não pode descer do voo em cima da Baleia Guardiã!', 2400);
        }
        return false;
      }
    }

    this.targetFlightAltitude = nextAlt;
    return true;
  }

  canDismountAt(player, tileMap, assetLoader) {
    if (!player || !tileMap) return true;
    const footX = player.x + 32;
    const footY = player.y + 56;
    if (typeof tileMap.isPointOverGiantWhale === 'function' && tileMap.isPointOverGiantWhale(footX, footY, 22)) {
      return false;
    }
    if (tileMap.isWaterAt(footX, footY, assetLoader)) {
      return false;
    }
    if (tileMap.isMagmaAt(footX, footY, assetLoader)) {
      return false;
    }
    return true;
  }

  toggleMount(player = null, tileMap = null, assetLoader = null) {
    const active = this.getActiveDragon();
    if (!active) return { success: false, reason: 'Nenhum dragão ativo selecionado!' };
    if (this.mode !== 'mounted' && typeof window !== 'undefined' && window.game?.indoorSceneManager?.isIndoor) {
      return { success: false, blocked: true, reason: 'Não é possível montar ou voar dentro de casas e tendas!' };
    }

    if (this.mode === 'mounted') {
      const currentMap = tileMap || this.currentTileMap;
      if (player && currentMap && !this.canDismountAt(player, currentMap, assetLoader)) {
        const overWhale = typeof currentMap.isPointOverGiantWhale === 'function' &&
          currentMap.isPointOverGiantWhale(player.x + 32, player.y + 56, 22);
        return { 
          success: false, 
          blocked: true, 
          reason: overWhale
            ? 'Você não pode descer do dragão em cima da Baleia Guardiã!'
            : 'Você não pode descer do dragão sobre a água ou magma!' 
        };
      }
      this.mode = 'follow';
      this.targetFlightAltitude = 0;
      this.flightAltitude = 0;
      return { success: true, mounted: false, dragon: active };
    } else {
      this.mode = 'mounted';
      this.sakugaVfx?.preloadDragon(active);
      return { success: true, mounted: true, dragon: active };
    }
  }

  // Get dragon's visual center and mouth/snout emission point in world space
  getDragonEmissionPoint(player = null, dir = 'south') {
    const isMounted = this.mode === 'mounted';
    const alt = isMounted ? (this.flightAltitude || 0) : 0;
    const bounce = isMounted ? Math.sin(this.floatTimer * (alt > 10 ? 8 : 4)) * (alt > 10 ? 6 : 4) : 0;

    // Dragon body base coordinates
    const baseWorldX = isMounted ? (player ? player.x : this.x) : this.x;
    const baseWorldY = isMounted ? (player ? player.y : this.y) : this.y;

    const dragonCenterX = baseWorldX + 32;
    const dragonCenterY = baseWorldY + bounce - alt + 28;

    // Mouth / snout emission point offsets for all 4 directions
    let mouthX = dragonCenterX;
    let mouthY = dragonCenterY;

    if (dir === 'south') {
      mouthX = dragonCenterX;
      mouthY = dragonCenterY + 26; // Snout pointing down (frente)
    } else if (dir === 'north') {
      mouthX = dragonCenterX;
      mouthY = dragonCenterY - 26; // Snout pointing up (costas)
    } else if (dir === 'east') {
      mouthX = dragonCenterX + 32; // Snout pointing right (lado direito)
      mouthY = dragonCenterY + 2;
    } else if (dir === 'west') {
      mouthX = dragonCenterX - 32; // Snout pointing left (lado esquerdo)
      mouthY = dragonCenterY + 2;
    }

    return {
      dragonCenterX,
      dragonCenterY,
      mouthX,
      mouthY,
      altitude: alt,
      groundX: baseWorldX + 32,
      groundY: baseWorldY + 44
    };
  }

  // Calculate Level-Scaled AoE Affected Tiles (Always aligned to 64x64 TileMap grid)
  calculateSkillAoETiles(dragon, slotIndex, player) {
    const level = dragon.level || 1;
    const dir = player ? (player.direction || 'south') : (this.direction || 'south');
    const tileSize = 64;

    let fwdX = 0, fwdY = 1;
    let rightX = 1, rightY = 0;
    if (dir === 'north') { fwdX = 0; fwdY = -1; rightX = 1; rightY = 0; }
    else if (dir === 'south') { fwdX = 0; fwdY = 1; rightX = 1; rightY = 0; }
    else if (dir === 'east') { fwdX = 1; fwdY = 0; rightX = 0; rightY = 1; }
    else if (dir === 'west') { fwdX = -1; fwdY = 0; rightX = 0; rightY = 1; }

    const isUltimate = (slotIndex === 2);
    const isTerrain = (slotIndex === 1);

    // Grid tile where the dragon/player is standing
    const baseWorldX = (this.mode === 'mounted' && player) ? player.x : this.x;
    const baseWorldY = (this.mode === 'mounted' && player) ? player.y : this.y;
    const startTx = Math.floor((baseWorldX + 32) / tileSize);
    const startTy = Math.floor((baseWorldY + 44) / tileSize);

    // Reach in tiles in the direction of the attack — proportional to dragon level with explicit max caps!
    let reach = 2;
    if (slotIndex === 0) {
      // Skill 1 (Básica): 2 tiles at Lv.1 -> max 6 tiles at Lv.41+
      reach = Math.max(2, Math.min(6, 2 + Math.floor((level - 1) / 10)));
    } else if (slotIndex === 1) {
      // Skill 2 (Área / Terreno): 3 tiles at Lv.1 -> max 8 tiles at Lv.46+
      reach = Math.max(3, Math.min(8, 3 + Math.floor((level - 1) / 9)));
    } else if (slotIndex === 2) {
      // Skill 3 (Suprema): 4 tiles at Lv.1 -> max 10 tiles at Lv.49+
      reach = Math.max(4, Math.min(10, 4 + Math.floor((level - 1) / 8)));
    }

    const tileMap = new Map();
    const addTile = (tx, ty, dist) => {
      const key = `${tx},${ty}`;
      if (!tileMap.has(key)) {
        tileMap.set(key, {
          tx,
          ty,
          x: tx * tileSize + 32,
          y: ty * tileSize + 32,
          dist: dist || 1
        });
      }
    };

    // 1. Direct forward beam / line of tiles (from tile 1 to reach)
    for (let r = 1; r <= reach; r++) {
      const targetTx = startTx + fwdX * r;
      const targetTy = startTy + fwdY * r;
      addTile(targetTx, targetTy, r);

      // Width expansion for cone / terrain / ultimate
      if (isTerrain && r >= 2) {
        addTile(targetTx + rightX, targetTy + rightY, r);
        addTile(targetTx - rightX, targetTy - rightY, r);
      }
      if (isUltimate) {
        const spread = r >= 4 ? 2 : 1;
        for (let s = 1; s <= spread; s++) {
          addTile(targetTx + rightX * s, targetTy + rightY * s, r);
          addTile(targetTx - rightX * s, targetTy - rightY * s, r);
        }
      }
    }

    return Array.from(tileMap.values());
  }

  getSkillRequiredLevel(slotIndex) {
    return SKILL_UNLOCK_LEVELS[slotIndex] || 1;
  }

  isSkillUnlocked(dragon, slotIndex) {
    const lvl = dragon?.level || 1;
    return lvl >= this.getSkillRequiredLevel(slotIndex);
  }

  spawnCartoonPoof(cx, cy) {
    // Play crisp cartoon "poof" sound
    try { soundFX?.playPoof?.(); } catch (_) {}

    // 14 expanding fluffy cartoon smoke clouds
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const spd = 28 + Math.random() * 68;
      this.combatParticles.push({
        type: 'poof_cloud',
        x: cx + Math.cos(ang) * (6 + Math.random() * 10),
        y: cy + Math.sin(ang) * (6 + Math.random() * 10),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 14,
        drag: 0.90,
        size: 13 + Math.random() * 11,
        growth: 16,
        color: i % 3 === 0 ? '#f8f8f0' : '#fdfbf7',
        strokeColor: '#64748b',
        alpha: 1.0,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.25
      });
    }
    // Central big cartoon puff
    this.combatParticles.push({
      type: 'poof_cloud',
      x: cx,
      y: cy - 4,
      vx: 0,
      vy: -8,
      drag: 0.92,
      size: 22,
      growth: 24,
      color: '#ffffff',
      strokeColor: '#64748b',
      alpha: 1.0,
      life: 0,
      maxLife: 0.72
    });
    // 6 popping golden cartoon stars
    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2 + 0.25;
      const spd = 70 + Math.random() * 45;
      this.combatParticles.push({
        type: 'star_spark',
        x: cx,
        y: cy - 4,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 18,
        drag: 0.92,
        size: 6 + Math.random() * 3,
        color: s % 2 === 0 ? '#fde047' : '#ffffff',
        angle: Math.random() * Math.PI,
        rotSpeed: 6,
        alpha: 1.0,
        life: 0,
        maxLife: 0.55
      });
    }
  }

  spawnPetHearts(cx, cy) {
    try { soundFX?.playPetHearts?.(); } catch (_) {}
    for (let i = 0; i < 9; i++) {
      this.combatParticles.push({
        type: 'heart_float',
        x: cx + (Math.random() - 0.5) * 44,
        y: cy - 10 + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 18,
        vy: -(34 + Math.random() * 26),
        swayPhase: Math.random() * Math.PI * 2,
        size: 8 + Math.random() * 5,
        color: i % 3 === 0 ? '#f472b6' : '#ef4444',
        delay: i * 0.06,
        alpha: 1.0,
        life: 0,
        maxLife: 1.15 + Math.random() * 0.35
      });
    }
  }

  spawnFoodChompAnimation(itemId, iconSrc = null) {
    const src = iconSrc || `assets/ilha-lua/icones/${itemId}.svg`;
    const img = new Image();
    img.src = src;
    this.activeFoodChomp = {
      itemId,
      img,
      timer: 0,
      duration: 1.45,
      biteStage: 0,
      biteTimes: [0.18, 0.58, 0.98]
    };
  }

  feedActiveDragon(itemId, inventorySystem = null) {
    const dragon = this.getActiveDragon();
    if (!dragon) return { success: false, reason: 'Nenhum dragão ativo na equipe para alimentar!' };
    const food = DRAGON_FOOD_ITEMS[itemId];
    if (!food) return { success: false, reason: 'Este item não pode ser dado como alimento ao dragão.' };

    const maxHp = dragon.maxHp || 100;
    const maxEnergy = dragon.maxEnergy || 100;
    if ((dragon.hp ?? maxHp) >= maxHp && (dragon.energy ?? maxEnergy) >= maxEnergy) {
      return { success: false, reason: `${dragon.name} já está com HP e energia cheios!` };
    }

    if (inventorySystem && typeof inventorySystem.removeItem === 'function') {
      const removed = inventorySystem.removeItem(itemId, 1);
      if (!removed) {
        return { success: false, reason: `Você não possui ${food.name} na mochila!` };
      }
    }

    const totalHeal = Math.max(15, Math.round(maxHp * food.hpPct));
    dragon.hpRegenRemaining = (dragon.hpRegenRemaining || 0) + totalHeal;
    dragon.hpRegenRate = Math.max(totalHeal / (food.duration || 8), 4);
    dragon.hpRegenTickAccum = 0.85;
    dragon.energy = Math.min(maxEnergy, (dragon.energy ?? maxEnergy) + food.energy);

    try { soundFX?.playPop?.(1.3); } catch (_) {}
    const fxX = (this.mode === 'mounted' && typeof window !== 'undefined' && window.game?.player)
      ? window.game.player.x + 32 : this.x + 32;
    const fxY = (this.mode === 'mounted' && typeof window !== 'undefined' && window.game?.player)
      ? window.game.player.y + 18 : this.y + 18;
    this.damageNumbers.push({
      x: fxX,
      y: fxY,
      text: `Alimentado! +${totalHeal} HP`,
      color: '#10b981',
      alpha: 1.0,
      life: 0,
      maxLife: 1.3
    });

    return {
      success: true,
      foodName: food.name,
      totalHeal,
      message: `${dragon.name} comeu ${food.name} e está recuperando +${totalHeal} HP gradualmente!`
    };
  }

  getAoEDescription(dragon) {
    const level = dragon?.level || 1;
    if (level <= 15) return '3-4 Tiles Frontal';
    if (level <= 39) return '5-6 Tiles Cone';
    if (level <= 79) return '8-10 Tiles Swath';
    return 'Tela Toda (Mega AoE)';
  }

  // 4 Skills Combat & Field System (Keys 1 to 4)
  castSkill(slotIndex, player, tileMap, camera = null) {
    const dragon = this.getActiveDragon();
    if (!dragon) return { success: false, reason: 'Nenhum dragão ativo selecionado!' };

    // Skills can ONLY be cast when mounted or in combat
    const canCast = (this.mode === 'mounted') || (this.state === 'combat');
    if (!canCast) {
      return { 
        success: false, 
        reason: 'Habilidades só podem ser utilizadas em montaria [R] ou em batalha!' 
      };
    }

    if (slotIndex < 0 || slotIndex >= 4) {
      return { success: false, reason: 'Slot de habilidade inválido!' };
    }

    const skills = dragon.skills || DRAGON_CATALOG.find(d => d.id === dragon.id)?.skills || [];
    const skill = skills[slotIndex];
    if (!skill) {
      return { success: false, reason: 'Habilidade não disponível!' };
    }

    const reqLevel = this.getSkillRequiredLevel(slotIndex);
    if ((dragon.level || 1) < reqLevel) {
      return {
        success: false,
        reason: `${skill.name} bloqueada! Requer dragão Nível ${reqLevel} (atual: Nv.${dragon.level || 1}).`
      };
    }

    // Cooldown check
    if (this.skillCooldowns[slotIndex] > 0) {
      return { 
        success: false, 
        reason: `${skill.name} em recarga! (${this.skillCooldowns[slotIndex].toFixed(1)}s)` 
      };
    }

    // Energy check
    if (dragon.energy < (skill.energyCost || 0)) {
      return { success: false, reason: 'Energia insuficiente!' };
    }

    // Deduct energy & set cooldown
    dragon.energy = Math.max(0, dragon.energy - (skill.energyCost || 0));
    this.skillCooldowns[slotIndex] = skill.cooldown || 2.0;
    this.skillMaxCooldowns[slotIndex] = skill.cooldown || 2.0;
    soundFX?.playDragonSkill?.(skill);

    const level = dragon.level || 1;
    const dir = player ? (player.direction || 'south') : (this.direction || 'south');
    const emission = this.getDragonEmissionPoint(player, dir);

    // Slot 4 (index 3): Universal Tactical Dodge
    if (skill.type === 'dodge' || slotIndex === 3) {
      this.isDodging = true;
      this.dodgeTimer = skill.invulnDuration || 0.8;
      this.sakugaVfx.spawnSkillEffect({
        element: skill.element,
        skillType: 'dodge',
        level,
        emission,
        affectedTiles: [],
        dir,
        dragon
      });
      if (camera && dragon.level >= 20) {
        camera.shake(0.15, 3);
      }
      return {
        success: true,
        isDodge: true,
        skill,
        message: `Esquiva Tática! ${skill.name}`
      };
    }

    // Slots 1, 2, 3: Offensive & Terrain Skills trigger in-battle state
    this.triggerCombatActivity(5.0);

    // Slots 1, 2, 3: Calculate Level-Scaled AoE Tiles in facing direction
    const affectedTiles = this.calculateSkillAoETiles(dragon, slotIndex, player);

    // 1. Terrain Interaction on affected tiles (synchronized with Sakuga VFX cascade arrival)
    if (tileMap) {
      const waveSpeed = this.sakugaVfx?.waveSpeed || 420;
      const action = skill.terrainAction || '';
      const elem = (skill.element || '').toLowerCase();
      const cat = (dragon.category || '').toLowerCase();
      for (const tile of affectedTiles) {
        const delay = ((tile.dist || 1) * 64) / waveSpeed;
        this.pendingTerrainActions.push({
          delay,
          tileMap,
          x: tile.x,
          y: tile.y,
          action,
          elem,
          cat,
          level
        });
      }
    }

    // 2. Damage & Combat Hit on Targets and Hostile / Wild Dragons
    const baseDmg = skill.baseDamage || 25;
    const finalDamage = Math.floor(baseDmg * (1 + (level - 1) * 0.22));

    let kx = 0, ky = 1;
    if (dir === 'north') { kx = 0; ky = -1; }
    else if (dir === 'south') { kx = 0; ky = 1; }
    else if (dir === 'east') { kx = 1; ky = 0; }
    else if (dir === 'west') { kx = -1; ky = 0; }

    const knockbackDist = skill.knockback || (level >= 80 ? 180 : (level >= 20 ? 80 : 30));

    // Check training targets in AoE
    for (const target of this.trainingTargets) {
      if (target.hp <= 0) continue;
      for (const tile of affectedTiles) {
        if (Math.hypot(target.x + 20 - tile.x, target.y + 20 - tile.y) < 48) {
          target.hp = Math.max(0, target.hp - finalDamage);
          target.hitTimer = 0.35;
          target.isAggro = true;
          target.x += kx * knockbackDist * 0.5;
          target.y += ky * knockbackDist * 0.5;

          this.damageNumbers.push({
            x: target.x + 16,
            y: target.y - 12,
            text: `-${finalDamage}`,
            color: dragon.color || '#f59e0b',
            alpha: 1.0,
            life: 0,
            maxLife: 1.0
          });
          break;
        }
      }
    }

    // Check wild dragons in AoE (Damage, Smooth Physical Knockback, Hitstop, Hit-Flash & Arena Battle Trigger)
    const isHeavySkill = slotIndex === 1 || slotIndex === 2 || skill.type === 'ultimate' || skill.type === 'terrain';
    let hitAnyWild = false;
    for (const wild of this.wildDragons.values()) {
      if (wild.fsmState === 'respawning' || wild.hp <= 0) continue;
      // During an active arena duel, ignore wild dragons outside the duel
      if (this.battleArena?.isActive() && (this.battleArena.opponentType !== 'wild' || this.battleArena.opponentWild !== wild)) {
        continue;
      }
      for (const tile of affectedTiles) {
        if (Math.hypot(wild.x + 32 - tile.x, wild.y + 32 - tile.y) < 58) {
          hitAnyWild = true;
          const elMult = this.getElementalMultiplier(dragon.element, wild.element);
          const effectiveDmg = Math.max(4, Math.round(finalDamage * elMult));
          const isSuper = elMult > 1.0;
          wild.hp = Math.max(0, (wild.hp !== undefined ? wild.hp : (wild.maxHp || 100)) - effectiveDmg);
          wild.hitFlashTimer = 0.34;

          // Smooth physical knockback (velocity-based) + recoil
          const kbForce = skill.knockback || (slotIndex === 2 ? 240 : (slotIndex === 1 ? 165 : 75));
          if (this.battleArena) {
            this.battleArena.applyKnockbackToEntity(wild, kx, ky, kbForce);
            this.battleArena.spawnHitBurst(wild.x + 32, wild.y + 24, dragon.color || '#f59e0b', isHeavySkill, isSuper);
          } else {
            wild.x += kx * Math.min(64, knockbackDist);
            wild.y += ky * Math.min(64, knockbackDist);
          }

          soundFX.playHitImpact(isHeavySkill, isSuper);
          if (camera?.shake) {
            camera.shake(isHeavySkill ? 0.34 : 0.18, isSuper ? 12 : (isHeavySkill ? 9 : 5), kx, ky);
          }

          this.damageNumbers.push({
            x: wild.x + 32,
            y: wild.y - 16,
            text: isSuper ? `SUPER! -${effectiveDmg}` : `HIT! -${effectiveDmg}`,
            color: isSuper ? '#f59e0b' : (dragon.color || '#38bdf8'),
            alpha: 1.0,
            life: 0,
            maxLife: 1.05
          });

          if (wild.hp <= 0) {
            // Dragão selvagem derrotado: hitstop dramático de KO + fumaça cartoon + respawn de 5 min!
            this.battleArena?.triggerHitstop(0.14);
            if (camera?.shake) camera.shake(0.42, 14, kx, ky);
            if (typeof this.addExperienceToActive === 'function') {
              this.addExperienceToActive(60);
            }
            if (typeof this.onWildDragonDefeated === 'function') {
              this.onWildDragonDefeated(wild, dragon);
            }
            if (this.battleArena?.isActive() && this.battleArena.opponentWild === wild) {
              this.battleArena.handleOpponentDefeated(player, this);
            }
            this.spawnCartoonPoof(wild.x + 32, wild.y + 32);
            wild.fsmState = 'respawning';
            wild.respawnTimer = 300.0; // 5 minutos para respawn
            wild.hp = 0;
            wild.emote = null;
          } else {
            this.battleArena?.triggerHitstop(isSuper || isHeavySkill ? 0.095 : 0.05);
            // Provocar ou acertar dragão selvagem inicia a Arena de Batalha!
            if (this.battleArena && !this.battleArena.isActive()) {
              this.battleArena.startWildBattle(wild, player, this, camera || this.camera);
            } else if (wild.personality === 'timid' && !this.battleArena?.isActive()) {
              wild.fsmState = 'flee';
              wild.stateTimer = 5.0;
              wild.emote = { type: 'flee', timer: 2.5 };
            } else {
              wild.fsmState = 'chase';
              wild.stateTimer = 12.0;
              wild.emote = { type: 'battle', timer: 2.5 };
            }
          }
          break;
        }
      }
    }

    // 2b. Hero NPC Battle Hit OR Provocation (Hero NPCs char_* only)
    if (this.battleArena) {
      if (this.battleArena.isActive() && this.battleArena.opponentType === 'npc_hero') {
        this.battleArena.onPlayerSkillCast(skill, slotIndex, affectedTiles, player, this, camera || this.camera);
      } else if (!this.battleArena.isActive() && !hitAnyWild && this.npcManager?.entities) {
        for (const npc of this.npcManager.entities.values()) {
          if (!npc || !npc.id || !npc.id.startsWith('char_') || npc.inBattle) continue;
          if (this.battleArena.isNpcOnCooldown(npc.id)) continue;
          const hitNpc = affectedTiles.some(t => Math.hypot((npc.x + 32) - t.x, (npc.y + 32) - t.y) < 56);
          if (hitNpc) {
            this.battleArena.startNpcHeroBattle(npc, player, this, camera || this.camera);
            break;
          }
        }
      }
    }

    // 3. Spawn Sakuga Visual FX for Skill Element, Level & Facing Direction (100% Sakuga)
    this.sakugaVfx.spawnSkillEffect({
      element: skill.element,
      skillType: skill.type,
      level,
      emission,
      affectedTiles,
      dir,
      dragon
    });

    // 4. Camera Screen Shake (cast feedback)
    if (camera?.shake) {
      const shakeIntensity = (level >= 80 ? 10 : (level >= 40 ? 6 : (slotIndex === 2 ? 6 : (slotIndex === 1 ? 4 : 2))));
      const shakeDuration = (level >= 80 ? 0.38 : 0.20);
      camera.shake(shakeDuration, shakeIntensity, kx, ky);
    }

    return {
      success: true,
      skill,
      affectedTilesCount: affectedTiles.length,
      message: `${dragon.name} usou ${skill.name}!`
    };
  }

  spawnSummonParticles(x, y, dragon) {
    for (let i = 0; i < 24; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 100;
      this.combatParticles.push({
        x: x + 24,
        y: y + 24,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: i % 2 === 0 ? '#19c8b9' : (dragon?.color || '#fef08a'),
        size: 5 + Math.random() * 6,
        life: 0,
        maxLife: 0.7,
        alpha: 1.0,
        type: 'summon'
      });
    }
  }

  spawnSkillParticles(dragonMouth, element, skillType, level, affectedTiles, dir = 'south', dragon = null) {
    const isUltra = level >= 80;
    const originX = dragonMouth ? dragonMouth.mouthX : (this.x + 32);
    const originY = dragonMouth ? dragonMouth.mouthY : (this.y + 28);

    // 1. Direction Vectors & Base Orientation
    let fwdX = 0, fwdY = 1;
    let rightX = 1, rightY = 0;
    let baseAngle = Math.PI * 0.5; // south (frente)

    if (dir === 'north') {
      fwdX = 0; fwdY = -1; rightX = 1; rightY = 0;
      baseAngle = -Math.PI * 0.5; // costas
    } else if (dir === 'south') {
      fwdX = 0; fwdY = 1; rightX = 1; rightY = 0;
      baseAngle = Math.PI * 0.5; // frente
    } else if (dir === 'east') {
      fwdX = 1; fwdY = 0; rightX = 0; rightY = 1;
      baseAngle = 0; // lado direito
    } else if (dir === 'west') {
      fwdX = -1; fwdY = 0; rightX = 0; rightY = 1;
      baseAngle = Math.PI; // lado esquerdo
    }

    // Palette per element
    let pColor = dragon?.color || '#38bdf8';
    let pSecondary = dragon?.secondaryColor || '#fef08a';
    const elem = (element || '').toLowerCase();

    if (elem.includes('fire') || elem.includes('magma')) {
      pColor = '#ef4444'; pSecondary = '#f97316';
    } else if (elem.includes('ice') || elem.includes('frost')) {
      pColor = '#38bdf8'; pSecondary = '#e0f2fe';
    } else if (elem.includes('electric') || elem.includes('trovão')) {
      pColor = '#facc15'; pSecondary = '#818cf8';
    } else if (elem.includes('earth') || elem.includes('rocha')) {
      pColor = '#78716c'; pSecondary = '#84cc16';
    } else if (elem.includes('nature') || elem.includes('flora')) {
      pColor = '#10b981'; pSecondary = '#f472b6';
    } else if (elem.includes('water') || elem.includes('maré')) {
      pColor = '#06b6d4'; pSecondary = '#3b82f6';
    } else if (elem.includes('solar') || elem.includes('aurora')) {
      pColor = '#fbbf24'; pSecondary = '#f97316';
    } else if (elem.includes('shadow') || elem.includes('sombra')) {
      pColor = '#6366f1'; pSecondary = '#06b6d4';
    } else if (elem.includes('stellar') || elem.includes('lua')) {
      pColor = '#e0e7ff'; pSecondary = '#fbbf24';
    } else if (elem.includes('wind') || elem.includes('ar')) {
      pColor = '#38bdf8'; pSecondary = '#fef08a';
    }

    // Reach distance in pixels to travel the full line
    const maxDist = (Math.max(1, ...affectedTiles.map(t => t.dist || 1))) * 64;
    const waveSpeed = 420;
    const waveLife = Math.max(0.35, (maxDist + 32) / waveSpeed);

    // 2. High-Visibility Traveling Slash / Breath Wave Projectiles (Leaves mouth -> travels full distance)
    const numWaves = skillType === 'ultimate' ? 3 : (skillType === 'terrain' ? 2 : 1);
    for (let w = 0; w < numWaves; w++) {
      const waveOffset = (w - (numWaves - 1) / 2) * 16;
      this.combatParticles.push({
        x: originX + rightX * waveOffset,
        y: originY + rightY * waveOffset,
        vx: fwdX * waveSpeed,
        vy: fwdY * waveSpeed,
        drag: 0.98,
        angle: baseAngle,
        rotSpeed: 0,
        color: pColor,
        secondaryColor: pSecondary,
        size: (skillType === 'ultimate' ? 36 : 26) + (isUltra ? 14 : 0),
        lineWidth: skillType === 'ultimate' ? 6 : 4,
        life: 0,
        maxLife: waveLife,
        alpha: 1.0,
        type: 'slash_wave'
      });
    }

    // 3. Dense Stream of Breath / Elemental Energy shooting out of Dragon Mouth
    const streamCount = 18 + Math.min(24, affectedTiles.length * 2);
    for (let i = 0; i < streamCount; i++) {
      const spread = (Math.random() - 0.5) * 0.42;
      const pSpeed = 200 + Math.random() * (waveSpeed - 80);
      const angle = baseAngle + spread;
      this.combatParticles.push({
        x: originX + (Math.random() - 0.5) * 12,
        y: originY + (Math.random() - 0.5) * 12,
        vx: Math.cos(angle) * pSpeed,
        vy: Math.sin(angle) * pSpeed,
        drag: 0.96,
        angle: angle,
        rotSpeed: (Math.random() - 0.5) * 6,
        color: i % 2 === 0 ? pColor : pSecondary,
        size: 3.5 + Math.random() * 3.5,
        life: 0,
        maxLife: waveLife * (0.6 + Math.random() * 0.4),
        alpha: 1.0,
        type: (elem.includes('earth') ? 'earth_spike' : (elem.includes('stellar') || elem.includes('electric') ? 'star_spark' : 'generic'))
      });
    }

    // 4. Staggered Impact Shockwaves and Ground Bursts on EACH affected Tile
    for (const tile of affectedTiles) {
      const dist = tile.dist || 1;
      const delay = (dist * 64) / waveSpeed; // Delay matches projectile travel arrival

      this.combatParticles.push({
        x: tile.x,
        y: tile.y,
        vx: fwdX * 16,
        vy: fwdY * 16,
        color: pColor,
        size: 8,
        growth: 44,
        lineWidth: 2.8,
        delay: delay * 0.75,
        life: 0,
        maxLife: 0.42,
        alpha: 1.0,
        type: 'impact_ring'
      });

      // Ground burst sparks & fragments per tile
      const perTile = skillType === 'ultimate' ? 4 : 2;
      for (let s = 0; s < perTile; s++) {
        const burstAngle = baseAngle + (Math.random() - 0.5) * 1.8;
        const burstSpeed = 35 + Math.random() * 90;
        this.combatParticles.push({
          x: tile.x + (Math.random() - 0.5) * 20,
          y: tile.y + (Math.random() - 0.5) * 20,
          vx: Math.cos(burstAngle) * burstSpeed,
          vy: Math.sin(burstAngle) * burstSpeed,
          color: s % 2 === 0 ? pColor : pSecondary,
          size: 3.5 + Math.random() * 3,
          angle: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 8,
          delay: delay * 0.75,
          life: 0,
          maxLife: 0.38 + Math.random() * 0.25,
          alpha: 1.0,
          type: (elem.includes('earth') ? 'earth_spike' : (elem.includes('stellar') || elem.includes('electric') ? 'star_spark' : 'generic'))
        });
      }
    }
  }

  spawnDodgeParticles(dragonMouth, dragon, dir = 'south') {
    let kx = 0, ky = 1;
    if (dir === 'north') { kx = 0; ky = -1; }
    else if (dir === 'south') { kx = 0; ky = 1; }
    else if (dir === 'east') { kx = 1; ky = 0; }
    else if (dir === 'west') { kx = -1; ky = 0; }

    const originX = dragonMouth ? dragonMouth.dragonCenterX : (this.x + 32);
    const originY = dragonMouth ? dragonMouth.dragonCenterY : (this.y + 28);

    for (let i = 0; i < 22; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 70 + Math.random() * 140;
      this.combatParticles.push({
        x: originX + (Math.random() - 0.5) * 20,
        y: originY + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * speed - kx * 120,
        vy: Math.sin(angle) * speed - ky * 120,
        drag: 0.92,
        color: i % 2 === 0 ? (dragon?.color || '#38bdf8') : (dragon?.secondaryColor || '#fef08a'),
        size: 4 + Math.random() * 5,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.25,
        alpha: 1.0,
        type: 'dodge'
      });
    }
  }

  // Dragon Egg Nest Interaction (Warmth & Hatching)
  interactWithNest(nestId, nestData = null) {
    let nest = this.wildNests.find(n => n.id === nestId);
    if (!nest && nestData) {
      nest = {
        id: nestId,
        name: nestData.name || 'Ninho de Dragão',
        eggType: nestData.eggType || 'dragon_fly_solar',
        eggName: nestData.eggName || 'Ovo de Dragão',
        eggIcon: nestData.eggIcon || 'solar',
        warmthProgress: 0,
        hatched: false
      };
      this.wildNests.push(nest);
    }
    if (!nest) return { success: false, reason: 'Ninho não encontrado.' };

    if (nest.hatched) {
      return { success: false, reason: 'Este ninho já foi chocado!' };
    }

    nest.warmthProgress = Math.min(100, nest.warmthProgress + 34);

    if (nest.warmthProgress >= 100) {
      nest.hatched = true;
      const speciesData = this.dragonCatalog.find(d => d.id === nest.eggType) || this.dragonCatalog[0];
      return {
        success: true,
        hatched: true,
        speciesData,
        message: `O ${nest.eggName} chocou! Um adorável ${speciesData.name} nasceu!`
      };
    }

    return {
      success: true,
      hatched: false,
      progress: nest.warmthProgress,
      message: `Você aqueceu o ${nest.eggName}! Incubação: ${nest.warmthProgress}%`
    };
  }

  adoptHatchedDragon(speciesId) {
    const species = this.dragonCatalog.find(d => d.id === speciesId);
    if (!species) return { success: false, reason: 'Espécie de dragão desconhecida.' };

    if (this.dragonParty.length >= 24) {
      return { success: false, reason: 'Bolsa de Dragões cheia! (Máximo 24)' };
    }

    const existingIdx = this.dragonParty.findIndex(d => d.id === species.id);
    let targetDragon;

    if (existingIdx !== -1) {
      // Se já possui o dragão, sobe de nível e restaura HP
      this.dragonParty[existingIdx].level = (this.dragonParty[existingIdx].level || 1) + 1;
      this.dragonParty[existingIdx].hp = this.dragonParty[existingIdx].maxHp || 100;
      targetDragon = this.dragonParty[existingIdx];
    } else {
      const isStarterSylva = species.id === 'dragon_land_forest';
      const startLevel = isStarterSylva ? 2 : 1;
      const startHp = isStarterSylva ? 165 : 110;
      targetDragon = {
        ...species,
        level: startLevel,
        xp: 0,
        maxXp: 100,
        hp: startHp,
        maxHp: startHp,
        energy: 100,
        maxEnergy: 100,
        bond: 50,
        status: 'ready'
      };
      this.dragonParty.push(targetDragon);
    }

    // Auto-insere no primeiro slot livre da formação (Top 4) se houver espaço
    const emptyFormationIdx = this.activeFormation.findIndex(id => id === null || id === undefined);
    if (emptyFormationIdx !== -1 && !this.activeFormation.includes(targetDragon.id)) {
      this.activeFormation[emptyFormationIdx] = targetDragon.id;
    }

    this.setActiveDragon(targetDragon.id);
    return { success: true, dragon: targetDragon };
  }

  recruitWildDragon(speciesData, level = 1) {
    if (!speciesData) return { success: false, reason: 'Dragão inválido' };
    const species = this.dragonCatalog.find(d => d.id === speciesData.id) || speciesData;

    if (this.dragonParty.length >= 24) {
      return { success: false, reason: 'Sua Bolsa de Dragões está cheia! (Máximo 24)' };
    }

    const lvl = Math.max(1, parseInt(level, 10) || 1);
    const calculatedHp = 80 + (lvl - 1) * 20;
    const existingIdx = this.dragonParty.findIndex(d => d.id === species.id);
    let targetDragon;

    if (existingIdx !== -1) {
      this.dragonParty[existingIdx].level = Math.max(this.dragonParty[existingIdx].level || 1, lvl);
      this.dragonParty[existingIdx].hp = this.dragonParty[existingIdx].maxHp || calculatedHp;
      targetDragon = this.dragonParty[existingIdx];
    } else {
      targetDragon = {
        ...species,
        level: lvl,
        xp: 0,
        maxXp: Math.round(100 * Math.pow(1.3, lvl - 1)),
        hp: calculatedHp,
        maxHp: calculatedHp,
        energy: 100,
        maxEnergy: 100,
        bond: 60,
        status: 'ready'
      };
      this.dragonParty.push(targetDragon);
    }

    // Auto-insere no primeiro slot livre da formação (Top 4) se houver espaço
    const emptyFormationIdx = this.activeFormation.findIndex(id => id === null || id === undefined);
    if (emptyFormationIdx !== -1 && !this.activeFormation.includes(targetDragon.id)) {
      this.activeFormation[emptyFormationIdx] = targetDragon.id;
    }

    this.setActiveDragon(targetDragon.id);
    return { success: true, dragon: targetDragon };
  }

  triggerDragonDefeat(dragon, player, inventorySystem = null) {
    if (!dragon) return { success: false };

    const animX = (player && this.mode === 'mounted') ? (player.x + 24) : (this.x + 24);
    const animY = (player && this.mode === 'mounted') ? (player.y + 24) : (this.y + 24);

    // Dismount rider safely if mounted
    if (this.mode === 'mounted') {
      this.mode = 'follow';
      this.flightAltitude = 0;
      this.targetFlightAltitude = 0;
      if (player) {
        player.isMounted = false;
        player.spawnCraftPoof?.();
      }
    }

    // Cartoon smoke poof + "poof" sound: dragon vanishes cleanly on defeat!
    this.spawnCartoonPoof(animX, animY);

    // Convert dragon to Egg and insert into Inventory System
    let egg = null;
    if (inventorySystem && typeof inventorySystem.addEggFromDragon === 'function') {
      egg = inventorySystem.addEggFromDragon(dragon);
    }

    // Remove defeated dragon from player's active party
    this.dragonParty = this.dragonParty.filter(d => d.id !== dragon.id);

    // Clear from active formation slots
    for (let i = 0; i < 4; i++) {
      if (this.activeFormation[i] === dragon.id) {
        this.activeFormation[i] = null;
      }
    }

    // Automatically switch to next available dragon in formation if available
    const nextSlotIndex = this.activeFormation.findIndex(id => !!id);
    if (nextSlotIndex !== -1) {
      this.switchActiveDragonFromSlot(nextSlotIndex);
    } else if (this.dragonParty.length > 0) {
      this.activeDragonId = this.dragonParty[0].id;
    } else {
      this.activeDragonId = null;
      this.mode = 'none';
    }

    // Trigger onDragonDefeated callback
    if (typeof this.onDragonDefeated === 'function') {
      this.onDragonDefeated(dragon, egg);
    }

    return { success: true, transformedToEgg: true, dragon, egg };
  }

  /**
   * Checks whether a dragon feet box at (worldX, worldY) collides with walls, cliffs, buildings or colliders.
   * Mounted high flight (flightAltitude >= 30) freely flies over walls/obstacles.
   */
  isDragonPositionBlocked(worldX, worldY, tileMap, opts = {}) {
    if (!tileMap || typeof tileMap.checkCollision !== 'function') return false;
    // Strict indoor diorama wall boundary for companion dragons!
    const indoorMgr = (typeof window !== 'undefined') ? window.game?.indoorSceneManager : null;
    if (indoorMgr?.isIndoor && indoorMgr?.activeSceneMeta?.isDiorama) {
      const ts = tileMap.tileSize || 64;
      const pts = [
        [worldX + 18, worldY + 42],
        [worldX + 46, worldY + 42],
        [worldX + 18, worldY + 60],
        [worldX + 46, worldY + 60]
      ];
      for (const [px, py] of pts) {
        if (indoorMgr.isWorldPointBlockedByIndoorWall(px, py, ts)) return true;
      }
    }
    const alt = opts.flightAltitude || 0;
    if (alt >= 30) return false;
    const cat = opts.category || 'land';
    const ignoreWater = (cat === 'water' || cat === 'mythic' || alt >= 15);
    return tileMap.checkCollision(worldX + 18, worldY + 42, 28, 18, this.assetLoader, ignoreWater, null, true);
  }

  // Update Game Loop AI & Combat Logic
  update(deltaTime, player, tileMap, inventorySystem = null, activeBounds = null) {
    this._activeBounds = activeBounds;
    const dt = Math.min(deltaTime / 1000, 0.1);
    this.floatTimer += dt;
    this.currentTileMap = tileMap;

    // 0. Synchronize and Update Autonomous Wild Dragons in Scene (FSM)
    if (tileMap) {
      this.syncWildDragonsFromMap(tileMap);
    }
    this.updateWildDragons(dt, player, tileMap);

    // 0b. Check if Active Dragon was Defeated (HP <= 0) -> Cartoon Poof & Vanish
    const activeDragon = this.getActiveDragon();
    if (activeDragon && activeDragon.hp !== undefined && activeDragon.hp <= 0) {
      this.triggerDragonDefeat(activeDragon, player, inventorySystem);
    } else if (activeDragon && activeDragon.hpRegenRemaining > 0) {
      // Gradual HP recovery (HoT) from feeding the player's dragon
      const maxHp = activeDragon.maxHp || 100;
      const healStep = Math.min(activeDragon.hpRegenRemaining, (activeDragon.hpRegenRate || 8) * dt);
      activeDragon.hp = Math.min(maxHp, (activeDragon.hp ?? maxHp) + healStep);
      activeDragon.hpRegenRemaining = Math.max(0, activeDragon.hpRegenRemaining - healStep);
      activeDragon.hpRegenTickAccum = (activeDragon.hpRegenTickAccum || 0) + dt;
      if (activeDragon.hpRegenTickAccum >= 1.0) {
        activeDragon.hpRegenTickAccum -= 1.0;
        const tickAmt = Math.max(1, Math.round(activeDragon.hpRegenRate || 8));
        const fxX = (this.mode === 'mounted' && player) ? player.x + 32 : this.x + 32;
        const fxY = (this.mode === 'mounted' && player) ? player.y + 8 : this.y + 8;
        this.damageNumbers.push({
          x: fxX + (Math.random() - 0.5) * 18,
          y: fxY,
          text: `+${tickAmt} HP`,
          color: '#10b981',
          alpha: 1.0,
          life: 0,
          maxLife: 0.9
        });
        this.combatParticles.push({
          type: 'star_spark',
          x: fxX + (Math.random() - 0.5) * 26,
          y: fxY + 12,
          vx: (Math.random() - 0.5) * 16,
          vy: -26,
          size: 5,
          color: '#34d399',
          alpha: 1.0,
          life: 0,
          maxLife: 0.7
        });
      }
      if (activeDragon.hp >= maxHp) {
        activeDragon.hpRegenRemaining = 0;
      }
    }

    // 0c. Update active defeat & egg transformation animations
    for (let i = this.defeatAnimations.length - 1; i >= 0; i--) {
      const anim = this.defeatAnimations[i];
      anim.timer += dt;

      // Spawn swirling spiral particles converging inward
      if (Math.random() < 0.65) {
        const angle = Math.random() * Math.PI * 2;
        const rad = 24 + Math.random() * 22;
        const pSpeed = 65 + Math.random() * 45;
        this.combatParticles.push({
          x: anim.x + Math.cos(angle) * rad,
          y: anim.y + Math.sin(angle) * rad,
          vx: -Math.cos(angle) * pSpeed,
          vy: -Math.sin(angle) * pSpeed,
          color: Math.random() < 0.5 ? (anim.color || '#38bdf8') : (anim.secondaryColor || '#fef08a'),
          size: 3 + Math.random() * 3.5,
          life: 0,
          maxLife: 0.5,
          alpha: 1.0,
          type: 'spiral'
        });
      }

      if (anim.timer >= anim.duration) {
        this.defeatAnimations.splice(i, 1);
      }
    }

    // Update Skill Cooldowns for Slots 1 to 4
    for (let i = 0; i < 4; i++) {
      if (this.skillCooldowns[i] > 0) {
        this.skillCooldowns[i] = Math.max(0, this.skillCooldowns[i] - dt);
      }
    }

    // Tactical Dodge Timer
    if (this.isDodging) {
      this.dodgeTimer -= dt;
      if (this.dodgeTimer <= 0) {
        this.isDodging = false;
      }
    }

    // Update Flight Altitude System (Q: Descend, E: Ascend)
    const canFly = this.canActiveDragonFly();
    if (this.mode === 'mounted' && canFly) {
      if (player && player.keys) {
        if (player.keys.e || player.keys.KeyE) {
          this.targetFlightAltitude = Math.min(this.maxFlightAltitude, this.targetFlightAltitude + 95 * dt);
        }
        if (player.keys.q || player.keys.KeyQ) {
          this.targetFlightAltitude = Math.max(0, this.targetFlightAltitude - 95 * dt);
        }
      }
      this.flightAltitude += (this.targetFlightAltitude - this.flightAltitude) * Math.min(1.0, 7.0 * dt);
    } else {
      this.targetFlightAltitude = 0;
      this.flightAltitude += (0 - this.flightAltitude) * Math.min(1.0, 10.0 * dt);
    }

    // 0d. Energy & HP Gradual Regeneration System
    this.outOfCombatTimer = Math.max(0, this.outOfCombatTimer - dt);
    const inCombat = this.isInCombat();

    // 1. Energy Regeneration (gradual continuous recovery for all dragons in party)
    const energyRegenRate = 12.0; // 12 points per second
    for (const d of this.dragonParty) {
      if (d.energy !== undefined && d.energy < (d.maxEnergy || 100)) {
        d.energy = Math.min(d.maxEnergy || 100, d.energy + energyRegenRate * dt);
      }
    }

    // 2. HP Regeneration (gradual recovery ONLY when OUT OF BATTLE)
    if (!inCombat) {
      for (const d of this.dragonParty) {
        const maxHp = d.maxHp || 100;
        if (d.hp !== undefined && d.hp > 0 && d.hp < maxHp) {
          // Regenerates ~3.5% max HP per second (~3 to 6 HP/s)
          const hpRegenRate = Math.max(2.5, maxHp * 0.035);
          d.hp = Math.min(maxHp, d.hp + hpRegenRate * dt);

          // Spawn subtle green healing sparkles floating up from active dragon
          if (d.id === this.activeDragonId && Math.random() < 0.12) {
            const hx = (player && this.mode === 'mounted') ? (player.x + 24) : (this.x + 24);
            const hy = (player && this.mode === 'mounted') ? (player.y + 24) : (this.y + 24);
            this.combatParticles.push({
              x: hx + (Math.random() - 0.5) * 32,
              y: hy + (Math.random() - 0.5) * 20,
              vx: (Math.random() - 0.5) * 12,
              vy: -22 - Math.random() * 18,
              color: '#34d399',
              size: 2.2 + Math.random() * 2,
              life: 0,
              maxLife: 0.6,
              alpha: 0.85
            });
          }
        }
      }
    }

    const dragon = this.getActiveDragon();
    if (!dragon || this.mode === 'none') return;

    // 1. Pet Follow AI Logic (paused when LuaDragonPuzzleManager is driving the dragon)
    if (this.puzzleControlActive) {
      // Position, direction and state are driven directly by LuaDragonPuzzleManager
    } else if (this.mode === 'mounted') {
      // Rider is positioned on socket
      this.x = player.x;
      this.y = player.y;
      this.direction = player.direction;
      this.state = 'mounted';
    } else if (this.mode === 'follow') {
      // Follow target anchor point spaced comfortably behind player, avoiding walls/cliffs/colliders!
      const tileSize = (tileMap && tileMap.tileSize) ? tileMap.tileSize : 64;
      const followDist = Math.max(76, tileSize * 1.25);
      const dirOffsets = {
        east:  [[-followDist, 4], [0, -followDist], [0, followDist], [followDist, 4]],
        west:  [[followDist, 4], [0, -followDist], [0, followDist], [-followDist, 4]],
        north: [[0, followDist], [-followDist, 4], [followDist, 4], [0, -followDist]],
        south: [[0, -followDist], [-followDist, 4], [followDist, 4], [0, followDist]]
      };
      const candidates = dirOffsets[player.direction] || dirOffsets.south;
      const checkOpts = { category: dragon.category, flightAltitude: 0 };

      let chosenX = player.x;
      let chosenY = player.y;
      for (const [ox, oy] of candidates) {
        const cx = player.x + ox;
        const cy = player.y + oy;
        if (!this.isDragonPositionBlocked(cx, cy, tileMap, checkOpts)) {
          chosenX = cx;
          chosenY = cy;
          break;
        }
      }

      this.targetX = chosenX;
      this.targetY = chosenY;

      // Smooth exponential lerp with axis-separated wall/collider collision checking
      const lerpSpeed = player.isSprinting ? 12.0 : 8.0;
      const stepFactor = Math.min(1.0, lerpSpeed * dt);
      const nextX = this.x + (this.targetX - this.x) * stepFactor;
      const nextY = this.y + (this.targetY - this.y) * stepFactor;

      const currentlyBlocked = this.isDragonPositionBlocked(this.x, this.y, tileMap, checkOpts);
      if (currentlyBlocked) {
        this.x = this.targetX;
        this.y = this.targetY;
      } else {
        if (!this.isDragonPositionBlocked(nextX, this.y, tileMap, checkOpts)) {
          this.x = nextX;
        }
        if (!this.isDragonPositionBlocked(this.x, nextY, tileMap, checkOpts)) {
          this.y = nextY;
        }
      }

      const dist = Math.hypot(this.targetX - this.x, this.targetY - this.y);
      if (dist > 280) {
        this.x = this.targetX;
        this.y = this.targetY;
      }

      this.state = dist > 8 ? 'follow' : 'idle';
      this.direction = player.direction;
    }

    // 2. Auto-Combat Logic with Targets
    this.combatCooldown += dt;
    for (const target of this.trainingTargets) {
      const dist = Math.hypot(target.x - (this.x + 24), target.y - (this.y + 24));
      if (dist < 140 && target.hp > 0) {
        this.state = 'combat';
        this.triggerCombatActivity(5.0);
        target.isAggro = true;

        // Companion Auto-Attack every 1.2s
        if (this.combatCooldown >= 1.2) {
          this.combatCooldown = 0;
          const isCrit = Math.random() < 0.25;
          const damage = isCrit ? Math.floor(22 + Math.random() * 8) : Math.floor(12 + Math.random() * 6);
          target.hp = Math.max(0, target.hp - damage);
          target.hitTimer = 0.3;

          // Spawn damage floating number
          this.damageNumbers.push({
            x: target.x + 16,
            y: target.y - 10,
            text: isCrit ? `CRIT! -${damage}` : `-${damage}`,
            color: isCrit ? '#f59e0b' : '#ef4444',
            alpha: 1.0,
            life: 0,
            maxLife: 1.0
          });

          // Spawn elemental attack particles toward target
          this.spawnAttackParticles(this.x + 24, this.y + 24, target.x + 16, target.y + 16, dragon);

          // Gain XP on victory
          if (target.hp <= 0) {
            dragon.xp += 40;
            if (dragon.xp >= dragon.maxXp) {
              dragon.level++;
              dragon.xp -= dragon.maxXp;
              dragon.maxXp = Math.round(dragon.maxXp * 1.4);
              dragon.maxHp += 20;
              dragon.hp = dragon.maxHp;
            }
          }
        }
      }
    }

    // 3. Update Combat Particles, Sakuga VFX & Synchronized Tile Terrain Interactions
    this.sakugaVfx.update(dt);
    if (this.activeFoodChomp) {
      const ch = this.activeFoodChomp;
      ch.timer += dt;
      const fxX = (this.mode === 'mounted' && player) ? player.x + 32 : this.x + 32;
      const fxY = (this.mode === 'mounted' && player) ? player.y - 10 : this.y - 10;
      while (ch.biteStage < ch.biteTimes.length && ch.timer >= ch.biteTimes[ch.biteStage]) {
        ch.biteStage++;
        try { soundFX?.playChomp?.(0.95 + ch.biteStage * 0.08); } catch (_) {}
        // Spawn flying food crumbs on each chomp!
        for (let c = 0; c < 6; c++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 38 + Math.random() * 48;
          this.combatParticles.push({
            type: 'crumb',
            x: fxX + (Math.random() - 0.5) * 12,
            y: fxY + (Math.random() - 0.5) * 10,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 28,
            drag: 0.92,
            size: 3 + Math.random() * 2.5,
            color: c % 2 === 0 ? '#f59e0b' : '#fde047',
            alpha: 1.0,
            life: 0,
            maxLife: 0.45
          });
        }
      }
      if (ch.timer >= ch.duration) {
        this.activeFoodChomp = null;
      }
    }
    for (let i = this.pendingTerrainActions.length - 1; i >= 0; i--) {
      const act = this.pendingTerrainActions[i];
      act.delay -= dt;
      if (act.delay > 0) continue;

      const tm = act.tileMap;
      if (tm) {
        if (act.action.includes('rock') || act.action.includes('earth') || act.elem === 'earth' || act.elem === 'rock' || act.cat === 'land' || act.action.includes('stellar_all')) {
          tm.interactStoneDragonAt(act.x, act.y, 40, this.assetLoader);
        }
        if (act.action.includes('wind') || act.action.includes('air') || act.action.includes('vegetation') || act.action.includes('nature') || act.elem === 'wind' || act.elem === 'air' || act.elem === 'nature' || act.cat === 'fly') {
          tm.interactWindDragonAt(act.x, act.y, 40, this.assetLoader);
        }
        if (act.action.includes('evaporate') || act.action.includes('fire') || act.action.includes('magma') || act.action.includes('solar') || act.elem === 'fire' || act.elem === 'magma') {
          tm.evaporateWaterAt(act.x, act.y, 40);
          if (typeof tm.interactFireDragonAt === 'function') {
            tm.interactFireDragonAt(act.x, act.y, 64);
          }
        }
        if (act.action.includes('thunder') || act.action.includes('storm') || act.action.includes('electric') || act.action.includes('volt') || act.elem === 'electric' || act.elem === 'thunder') {
          if (typeof tm.interactElectricDragonAt === 'function') {
            tm.interactElectricDragonAt(act.x, act.y, 64);
          }
        }
        if (act.action.includes('freeze') || act.action.includes('ice') || act.action.includes('frost') || act.elem === 'ice') {
          tm.freezeWaterAt(act.x, act.y, 40, 10 + Math.min(15, act.level * 0.2));
        }
        if (act.action.includes('puddle') || act.action.includes('create_puddle') || act.action.includes('water') || act.elem === 'water') {
          tm.createPuddleAt(act.x, act.y, 40, 14);
          if (this.farmingSystem && typeof this.farmingSystem.waterArea === 'function') {
            const waterRes = this.farmingSystem.waterArea(act.x, act.y, 68, tm.tileSize || 64);
            if (waterRes?.wateredCount > 0) {
              this.damageNumbers.push({
                x: act.x,
                y: act.y - 18,
                text: 'REGADO!',
                color: '#19c8b9',
                alpha: 1.0,
                life: 0,
                maxLife: 0.95
              });
            }
          }
        }
      }
      this.pendingTerrainActions.splice(i, 1);
    }
    for (let i = this.combatParticles.length - 1; i >= 0; i--) {
      const p = this.combatParticles[i];
      if (p.delay && p.delay > 0) {
        p.delay -= dt;
        continue;
      }
      p.life += dt;
      p.x += (p.vx || 0) * dt;
      p.y += (p.vy || 0) * dt;
      if (p.drag) {
        p.vx *= Math.pow(p.drag, dt * 60);
        p.vy *= Math.pow(p.drag, dt * 60);
      }
      if (p.rotSpeed) {
        p.angle = (p.angle || 0) + p.rotSpeed * dt;
      }
      if (p.growth) {
        p.size = (p.size || 4) + p.growth * dt;
      }
      p.alpha = Math.max(0, 1 - (p.life / p.maxLife));
      if (p.life >= p.maxLife) {
        this.combatParticles.splice(i, 1);
      }
    }

    // 4. Update Damage Floating Numbers
    for (let i = this.damageNumbers.length - 1; i >= 0; i--) {
      const d = this.damageNumbers[i];
      d.life += dt;
      d.y -= 25 * dt;
      d.alpha = Math.max(0, 1 - (d.life / d.maxLife));
      if (d.life >= d.maxLife) {
        this.damageNumbers.splice(i, 1);
      }
    }

    // 5. Update Cel-Shade Aquatic Wake & Wave Trails
    this.updateWaterWake(dt, player, tileMap);
  }

  // Update Cel-Shade Water Wake & Wave Trails
  updateWaterWake(dt, player, tileMap) {
    if (!this.waterWakeNodes) this.waterWakeNodes = [];
    if (!this.waterWakeSplashes) this.waterWakeSplashes = [];

    this.wakeSpawnTimer = (this.wakeSpawnTimer || 0) + dt;

    // 1. Process Active Companion / Mounted Dragon
    const activeDragon = this.getActiveDragon();
    if (activeDragon && (this.mode === 'mounted' || this.mode === 'follow')) {
      const isMounted = this.mode === 'mounted';
      const isWaterType = activeDragon.category === 'water';
      const alt = isMounted ? this.flightAltitude : 0;
      
      const currentX = isMounted ? (player ? player.x : this.x) : this.x;
      const currentY = isMounted ? (player ? player.y : this.y) : this.y;
      const centerX = currentX + (isMounted ? 32 : 24);
      const centerY = currentY + (isMounted ? 46 : 38);

      const isOnWater = tileMap ? tileMap.isWaterAt(centerX, centerY) : false;
      const isSwimming = isOnWater && alt <= 6;

      if (isSwimming) {
        let vx = 0;
        let vy = 0;
        let isMoving = false;

        if (isMounted && player) {
          isMoving = player.isMoving || (player.vx !== undefined && (player.vx !== 0 || player.vy !== 0));
          if (isMoving) {
            vx = player.vx || 0;
            vy = player.vy || 0;
            if (vx === 0 && vy === 0) {
              if (player.direction === 'east') vx = 1;
              else if (player.direction === 'west') vx = -1;
              else if (player.direction === 'south') vy = 1;
              else if (player.direction === 'north') vy = -1;
            }
          }
        } else {
          isMoving = this.state === 'follow';
          if (isMoving) {
            vx = (this.targetX - this.x);
            vy = (this.targetY - this.y);
          }
        }

        const vLen = Math.hypot(vx, vy);
        const normVx = vLen > 0.001 ? vx / vLen : (player && player.direction === 'east' ? 1 : player && player.direction === 'west' ? -1 : player && player.direction === 'north' ? 0 : 0);
        const normVy = vLen > 0.001 ? vy / vLen : (player && player.direction === 'south' ? 1 : player && player.direction === 'north' ? -1 : 1);
        const headingAngle = Math.atan2(normVy, normVx);

        // Spawn wake node periodically
        const spawnInterval = isMoving ? 0.08 : 0.65;
        if (this.wakeSpawnTimer >= spawnInterval) {
          this.wakeSpawnTimer = 0;
          this.waterWakeNodes.push({
            x: centerX,
            y: centerY,
            vx: normVx,
            vy: normVy,
            angle: headingAngle,
            isMoving: isMoving,
            speed: isMoving ? (player?.isSprinting ? 2.0 : 1.2) : 0.4,
            life: 0,
            maxLife: isMoving ? 1.4 : 1.0,
            initialRadius: isMoving ? 10 : 8,
            maxRadius: isMoving ? 38 : 26,
            flankSpread: isMoving ? 24 : 10
          });

          // Spawn splash froth beads when moving fast
          if (isMoving && Math.random() < 0.6) {
            const sideAngle = headingAngle + (Math.random() < 0.5 ? Math.PI * 0.5 : -Math.PI * 0.5);
            const pSpeed = 16 + Math.random() * 24;
            this.waterWakeSplashes.push({
              x: centerX + Math.cos(sideAngle) * (8 + Math.random() * 10),
              y: centerY + Math.sin(sideAngle) * (4 + Math.random() * 6),
              vx: Math.cos(sideAngle) * pSpeed * 0.5,
              vy: Math.sin(sideAngle) * pSpeed * 0.3 - 8,
              size: 2.2 + Math.random() * 2.2,
              life: 0,
              maxLife: 0.45 + Math.random() * 0.25,
              color: Math.random() < 0.7 ? '#ffffff' : '#a5f3fc'
            });
          }
        }
      }
    }

    // 2. Process Autonomous Wild Water Dragons
    for (const entity of this.wildDragons.values()) {
      const centerX = entity.x + 32;
      const centerY = entity.y + 46;
      const isOnWater = tileMap ? tileMap.isWaterAt(centerX, centerY) : false;
      const isSwimming = isOnWater && (entity.flightAltitude <= 6);

      if (isSwimming) {
        const isMoving = entity.fsmState === 'roam' || (entity.targetX !== undefined && Math.hypot(entity.targetX - entity.x, entity.targetY - entity.y) > 6);
        if (isMoving && Math.random() < 0.25) {
          let dirAngle = 0;
          if (entity.direction === 'east') dirAngle = 0;
          else if (entity.direction === 'south') dirAngle = Math.PI * 0.5;
          else if (entity.direction === 'west') dirAngle = Math.PI;
          else if (entity.direction === 'north') dirAngle = -Math.PI * 0.5;

          this.waterWakeNodes.push({
            x: centerX,
            y: centerY,
            vx: Math.cos(dirAngle),
            vy: Math.sin(dirAngle),
            angle: dirAngle,
            isMoving: true,
            speed: 1.0,
            life: 0,
            maxLife: 1.3,
            initialRadius: 8,
            maxRadius: 32,
            flankSpread: 18
          });
        }
      }
    }

    // 3. Update Wake Nodes
    for (let i = this.waterWakeNodes.length - 1; i >= 0; i--) {
      const node = this.waterWakeNodes[i];
      node.life += dt;
      if (node.life >= node.maxLife) {
        this.waterWakeNodes.splice(i, 1);
      }
    }

    // 4. Update Wake Splash Froth
    for (let i = this.waterWakeSplashes.length - 1; i >= 0; i--) {
      const s = this.waterWakeSplashes[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.life >= s.maxLife) {
        this.waterWakeSplashes.splice(i, 1);
      }
    }

    // Cap maximum arrays to maintain steady 60fps
    if (this.waterWakeNodes.length > 80) this.waterWakeNodes.splice(0, this.waterWakeNodes.length - 80);
    if (this.waterWakeSplashes.length > 60) this.waterWakeSplashes.splice(0, this.waterWakeSplashes.length - 60);
  }

  // Reference player level for scaling wild dragons proportionally across all islands
  getReferencePlayerLevel() {
    let lvl = 1;
    if (typeof window !== 'undefined') {
      const bLvl = Number(window.game?.blocklySystem?.playerLevel || 0);
      const pLvl = Number(window.game?.player?.level || 0);
      if (bLvl > lvl) lvl = bLvl;
      if (pLvl > lvl) lvl = pLvl;
    }
    const active = this.getActiveDragon?.();
    if (active && Number(active.level) > lvl) lvl = Number(active.level);
    for (const d of (this.party || [])) {
      if (d && Number(d.level) > lvl) lvl = Number(d.level);
    }
    return Math.max(1, Math.min(100, Math.round(lvl)));
  }

  // Synchronize Placed Wild Dragons from TileMap
  syncWildDragonsFromMap(tileMap) {
    if (!tileMap || !tileMap.layers) return;
    const currentKeys = new Set();
    const layersToCheck = ['characters', 'solid', 'decor', 'top', 'ground'];

    for (const layerName of layersToCheck) {
      const layer = tileMap.layers[layerName];
      if (!layer) continue;

      for (const [coordKey, cell] of layer.entries()) {
        const tileId = (typeof cell === 'object' && cell !== null) ? cell.tileId : (typeof cell === 'string' ? cell : null);
        // Apenas dragões oficiais do DRAGON_CATALOG (assets/Dragon) — nunca ninhos, ovos ou incubadoras
        const catalogItem = (tileId && typeof tileId === 'string') ? DRAGON_CATALOG.find(d => d.id === tileId) : null;
        if (catalogItem) {
          // Terran (dragon_land_boulder) só aparece no mundo quando o jogador obtiver os outros 3 cristais
          if (tileId === 'dragon_land_boulder') {
            const sm = (typeof window !== 'undefined' && window.game?.storyManager) || null;
            const hasOther3 = Boolean(
              sm?.hasCrystal?.('crystal_code_ice') &&
              sm?.hasCrystal?.('crystal_code_magma') &&
              sm?.hasCrystal?.('crystal_code_thunder')
            );
            if (!hasOther3) continue;
          }

          const uniqueKey = `${layerName}_${coordKey}`;
          currentKeys.add(uniqueKey);

          const [tx, ty] = coordKey.split(',').map(Number);
          const refLevel = this.getReferencePlayerLevel();
          const scaledLevel = computeBalancedWildLevel(tx, ty, tileId, refLevel);
          const cellFlip = (typeof cell === 'object' && cell?.flipX) ? cell.flipX : false;

          let entity = this.wildDragons.get(uniqueKey);
          if (!entity) {
            const elem = catalogItem.element || '';
            const isAggressive = catalogItem.id.includes('ignis') || catalogItem.id.includes('nox') || catalogItem.id.includes('boulder') || catalogItem.id.includes('volt') || elem.includes('Fogo') || elem.includes('Sombra') || elem.includes('Terra');
            const isTimid = catalogItem.id.includes('hydra') || catalogItem.id.includes('fae') || catalogItem.id.includes('frost') || catalogItem.id.includes('zephyr') || elem.includes('Água') || elem.includes('Natureza') || elem.includes('Gelo');
            const personality = isAggressive ? 'aggressive' : (isTimid ? 'timid' : 'neutral');

            entity = {
              key: uniqueKey,
              tileId,
              layerName,
              coordKey,
              name: catalogItem.name,
              element: catalogItem.element || 'Místico',
              catalog: catalogItem,
              category: catalogItem.category || 'land',
              color: catalogItem.color || '#38bdf8',
              secondaryColor: catalogItem.secondaryColor || '#fef08a',
              level: scaledLevel,
              flipX: cellFlip,
              originX: tx * 64,
              originY: ty * 64,
              x: tx * 64,
              y: ty * 64,
              targetX: tx * 64,
              targetY: ty * 64,
              direction: cellFlip ? 'west' : 'east',
              fsmState: 'idle', // 'idle', 'roam', 'fly_hover', 'curious', 'sleep', 'chase', 'attack', 'flee'
              personality,
              hp: 120 + (scaledLevel - 1) * 30,
              maxHp: 120 + (scaledLevel - 1) * 30,
              energy: 100,
              maxEnergy: 100,
              attackCooldown: 0,
              stateTimer: 2.0 + Math.random() * 3.0,
              flightAltitude: 0,
              targetAltitude: 0,
              animTimer: Math.random() * 10,
              emote: null,
              territoryRadius: 180
            };
            this.wildDragons.set(uniqueKey, entity);
          } else {
            if (entity.level !== scaledLevel) {
              const hpRatio = entity.maxHp > 0 ? (entity.hp / entity.maxHp) : 1;
              entity.level = scaledLevel;
              entity.maxHp = 120 + (scaledLevel - 1) * 30;
              entity.hp = Math.max(1, Math.round(entity.maxHp * hpRatio));
            }
            entity.flipX = cellFlip;
          }
        }
      }
    }

    // Clean up removed dragons
    for (const [key] of this.wildDragons.entries()) {
      if (!currentKeys.has(key)) {
        this.wildDragons.delete(key);
      }
    }
  }

  // Update FSM for all Wild Dragons (Chase, Attack, Flee, Roam, Sleep)
  updateWildDragons(dt, player, tileMap) {
    for (const entity of this.wildDragons.values()) {
      // Handle 5-minute respawn timer for defeated wild dragons
      if (entity.fsmState === 'respawning') {
        entity.respawnTimer = (entity.respawnTimer || 0) - dt;
        if (entity.respawnTimer <= 0) {
          entity.x = entity.originX;
          entity.y = entity.originY;
          entity.targetX = entity.originX;
          entity.targetY = entity.originY;
          entity.hp = entity.maxHp || 120;
          entity.energy = entity.maxEnergy || 100;
          entity.fsmState = 'idle';
          entity.stateTimer = 2.0 + Math.random() * 2.0;
          this.spawnCartoonPoof(entity.x + 32, entity.y + 32);
        }
        continue;
      }

      // Culling de animação e IA: pausa dragões selvagens fora da tela (+4 tiles)
      const ab = this._activeBounds;
      if (ab && (entity.x < ab.minX || entity.x > ab.maxX || entity.y < ab.minY || entity.y > ab.maxY)) {
        continue;
      }

      entity.animTimer += dt;

      // Hit-flash, recoil & skill cooldowns tick
      if (entity.hitFlashTimer > 0) entity.hitFlashTimer = Math.max(0, entity.hitFlashTimer - dt);
      if (entity.recoilX) entity.recoilX *= Math.pow(0.001, dt);
      if (entity.recoilY) entity.recoilY *= Math.pow(0.001, dt);
      if (entity.skillCooldowns) {
        for (let ci = 0; ci < 4; ci++) {
          if (entity.skillCooldowns[ci] > 0) entity.skillCooldowns[ci] = Math.max(0, entity.skillCooldowns[ci] - dt);
        }
      }

      // Isolate non-duel wild dragons while an arena battle is active
      const isArenaActive = Boolean(this.battleArena?.isActive());
      const isArenaOpponent = isArenaActive && this.battleArena.opponentType === 'wild' && this.battleArena.opponentWild === entity;
      if (isArenaActive && !isArenaOpponent) {
        if (entity.fsmState === 'chase' || entity.fsmState === 'attack') {
          entity.fsmState = 'idle';
          entity.stateTimer = 2.0;
        }
        continue;
      }

      // Energy regeneration & Attack Cooldown
      if (entity.energy < (entity.maxEnergy || 100)) {
        entity.energy = Math.min(entity.maxEnergy || 100, entity.energy + 16 * dt);
      }
      if (entity.attackCooldown > 0) {
        entity.attackCooldown = Math.max(0, entity.attackCooldown - dt);
      }

      // Wild Dragon HP Regeneration out of battle (when not chasing or attacking)
      const isWildInCombat = isArenaOpponent || entity.fsmState === 'chase' || entity.fsmState === 'attack';
      if (!isWildInCombat && entity.hp < (entity.maxHp || 100)) {
        const wildHpRegenRate = (entity.fsmState === 'sleep' ? 12 : 3.5);
        entity.hp = Math.min(entity.maxHp || 100, entity.hp + wildHpRegenRate * dt);
      }

      // Update Emote Timer
      if (entity.emote) {
        entity.emote.timer -= dt;
        if (entity.emote.timer <= 0) {
          entity.emote = null;
        }
      }

      // Smooth Altitude transition
      entity.flightAltitude += (entity.targetAltitude - entity.flightAltitude) * Math.min(1.0, 5.0 * dt);

      // Distance to player
      const distToPlayer = player ? Math.hypot((player.x + 24) - (entity.x + 32), (player.y + 24) - (entity.y + 32)) : 999;

      // Aggressive Wild Dragon inside active Battle Arena: relentless pursuit & real skill casting!
      if (isArenaOpponent) {
        if (!this.battleArena.isFighting() || !player) continue;
        const dx = (player.x + 32) - (entity.x + 32);
        const dy = (player.y + 32) - (entity.y + 32);
        const dist = Math.hypot(dx, dy);

        if (!entity.isTelegraphing) {
          entity.direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : (dy > 0 ? 'south' : 'north');
          // Relentless chase & cardinal alignment to line up skills
          if (dist > 115) {
            const speed = entity.category === 'fly' ? 112 : 92;
            const stepX = (dx / (dist || 1)) * speed * dt;
            const stepY = (dy / (dist || 1)) * speed * dt;
            const wOpts = { category: entity.category, flightAltitude: entity.flightAltitude || 0 };
            if (!this.isDragonPositionBlocked(entity.x + stepX, entity.y, tileMap, wOpts)) entity.x += stepX;
            if (!this.isDragonPositionBlocked(entity.x, entity.y + stepY, tileMap, wOpts)) entity.y += stepY;
          } else if (Math.min(Math.abs(dx), Math.abs(dy)) > 36) {
            // Sidestep to align cleanly on row/column
            const speed = 82;
            const alignX = Math.abs(dx) < Math.abs(dy) ? Math.sign(dx) * speed * dt : 0;
            const alignY = Math.abs(dy) <= Math.abs(dx) ? Math.sign(dy) * speed * dt : 0;
            const wOpts = { category: entity.category, flightAltitude: entity.flightAltitude || 0 };
            if (alignX && !this.isDragonPositionBlocked(entity.x + alignX, entity.y, tileMap, wOpts)) entity.x += alignX;
            if (alignY && !this.isDragonPositionBlocked(entity.x, entity.y + alignY, tileMap, wOpts)) entity.y += alignY;
          }

          // Cast real dragon skills whenever off cooldown!
          if (!entity.skillCooldowns) entity.skillCooldowns = [0.5, 2.0, 5.0, 3.0];
          if (entity.attackCooldown <= 0 && dist <= 320) {
            const slot = this.battleArena._pickEnemySkillSlot(entity, dist, false);
            if (slot !== -1) {
              this.battleArena.castEnemyDragonSkill(entity, slot, player, this, this.camera, false);
              entity.attackCooldown = 0.85 + Math.random() * 0.45;
            }
          }
        }
        continue;
      }

      // Proximity reactions based on personality (Aggressive Chase -> auto-starts Battle Arena!)
      if (entity.fsmState !== 'sleep' && entity.fsmState !== 'chase' && entity.fsmState !== 'attack' && entity.fsmState !== 'flee') {
        if (entity.personality === 'aggressive' && distToPlayer < 240) {
          entity.fsmState = 'chase';
          entity.stateTimer = 8.0;
          entity.emote = { type: 'battle', timer: 2.5 };
          if (this.battleArena && !this.battleArena.isActive() && player && !player.isDialogueActive && !player.isFainting) {
            this.battleArena.startWildBattle(entity, player, this, this.camera);
          }
        } else if (entity.personality === 'timid' && distToPlayer < 180) {
          entity.fsmState = 'flee';
          entity.stateTimer = 5.0;
          entity.emote = { type: 'flee', timer: 2.5 };
        } else if (distToPlayer < 90 && entity.fsmState !== 'curious') {
          if (Math.random() < 0.20) {
            entity.fsmState = 'curious';
            entity.stateTimer = 2.5;
            entity.emote = { type: Math.random() < 0.5 ? 'curious' : 'heart', timer: 2.2 };
            entity.direction = (player.x < entity.x) ? 'west' : 'east';
          }
        }
      }

      entity.stateTimer -= dt;

      switch (entity.fsmState) {
        case 'idle':
          // Hover occasionally if flying dragon
          if (entity.category === 'fly') {
            entity.targetAltitude = (Math.sin(entity.animTimer * 0.8) > 0.3) ? 18 : 0;
          } else {
            entity.targetAltitude = 0;
          }

          if (entity.stateTimer <= 0) {
            const roll = Math.random();
            if (roll < 0.60) {
              // Switch to Roam / Flight Hover
              entity.fsmState = (entity.category === 'fly' && Math.random() < 0.6) ? 'fly_hover' : 'roam';
              const angle = Math.random() * Math.PI * 2;
              const dist = 30 + Math.random() * entity.territoryRadius;
              entity.targetX = entity.originX + Math.cos(angle) * dist;
              entity.targetY = entity.originY + Math.sin(angle) * dist;
              entity.stateTimer = 3.0 + Math.random() * 4.0;
            } else if (roll < 0.85) {
              // Continue Idle
              entity.stateTimer = 2.0 + Math.random() * 3.0;
            } else {
              // Take a quick rest / nap
              entity.fsmState = 'sleep';
              entity.stateTimer = 4.0 + Math.random() * 3.0;
              entity.targetAltitude = 0;
              entity.emote = { type: 'zzz', timer: 3.5 };
            }
          }
          break;

        case 'fly_hover':
          entity.targetAltitude = 28 + Math.sin(entity.animTimer * 2) * 8;
          // fall-through to roam movement logic
        case 'roam':
          {
            const dx = entity.targetX - entity.x;
            const dy = entity.targetY - entity.y;
            const dist = Math.hypot(dx, dy);

            if (dist > 6) {
              let speed = 28;
              if (entity.category === 'fly' && entity.flightAltitude > 10) speed = 46;
              else if (entity.category === 'water') speed = 36;

              const stepX = (dx / dist) * speed * dt;
              const stepY = (dy / dist) * speed * dt;
              const wOpts = { category: entity.category, flightAltitude: 0 };
              let moved = false;
              if (!this.isDragonPositionBlocked(entity.x + stepX, entity.y, tileMap, wOpts)) {
                entity.x += stepX;
                moved = true;
              }
              if (!this.isDragonPositionBlocked(entity.x, entity.y + stepY, tileMap, wOpts)) {
                entity.y += stepY;
                moved = true;
              }
              if (!moved) {
                entity.fsmState = 'idle';
                entity.stateTimer = 1.2 + Math.random() * 1.5;
              }

              if (Math.abs(dx) > Math.abs(dy)) {
                entity.direction = dx > 0 ? 'east' : 'west';
              } else {
                entity.direction = dy > 0 ? 'south' : 'north';
              }
            } else {
              entity.fsmState = 'idle';
              entity.stateTimer = 2.0 + Math.random() * 3.0;
            }

            if (entity.stateTimer <= 0) {
              entity.fsmState = 'idle';
              entity.stateTimer = 2.0 + Math.random() * 2.0;
            }
          }
          break;

        case 'chase':
          {
            if (!player || distToPlayer > 360 || entity.stateTimer <= 0) {
              entity.fsmState = 'idle';
              entity.stateTimer = 2.5;
              break;
            }

            const dx = (player.x + 24) - (entity.x + 32);
            const dy = (player.y + 24) - (entity.y + 32);
            const dist = Math.hypot(dx, dy);

            if (Math.abs(dx) > Math.abs(dy)) {
              entity.direction = dx > 0 ? 'east' : 'west';
            } else {
              entity.direction = dy > 0 ? 'south' : 'north';
            }

            if (dist > 65) {
              const speed = (entity.category === 'fly' ? 62 : 48);
              const stepX = (dx / dist) * speed * dt;
              const stepY = (dy / dist) * speed * dt;
              const wOpts = { category: entity.category, flightAltitude: 0 };
              if (!this.isDragonPositionBlocked(entity.x + stepX, entity.y, tileMap, wOpts)) {
                entity.x += stepX;
              }
              if (!this.isDragonPositionBlocked(entity.x, entity.y + stepY, tileMap, wOpts)) {
                entity.y += stepY;
              }
            } else {
              // In attack range
              entity.fsmState = 'attack';
              entity.stateTimer = 1.2;
            }
          }
          break;

        case 'attack':
          {
            if (!player) {
              entity.fsmState = 'idle';
              break;
            }

            const dx = (player.x + 24) - (entity.x + 32);
            const dy = (player.y + 24) - (entity.y + 32);
            entity.direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : (dy > 0 ? 'south' : 'north');

            if (entity.attackCooldown <= 0) {
              this.triggerCombatActivity(5.0);
              this.spawnAttackParticles(entity.x + 32, entity.y + 32, player.x + 24, player.y + 24, entity);

              if (!this.isDodging) {
                const baseDmg = Math.floor(8 + (entity.level || 1) * 2 + Math.random() * 4);
                const active = this.getActiveDragon();
                const isPlayerMounted = Boolean(player?.isMounted && this.isMounted() && active);

                if (isPlayerMounted) {
                  const mult = this.getElementalMultiplier(entity.element, active.element);
                  const dmg = Math.round(baseDmg * mult);
                  active.hp = Math.max(0, active.hp - dmg);

                  this.damageNumbers.push({
                    x: player.x + 24,
                    y: player.y - 18,
                    text: mult > 1 ? `-${dmg}!` : `-${dmg}`,
                    color: '#ef4444',
                    alpha: 1.0,
                    life: 0,
                    maxLife: 1.0
                  });
                } else if (player && typeof player.takeWildDragonHit === 'function') {
                  // Jogador a pé: 1º golpe rasga roupa, 2º fica sem roupa, 3º desmaia!
                  const hitRes = player.takeWildDragonHit();
                  if (!hitRes.ignored) {
                    this.damageNumbers.push({
                      x: player.x + 24,
                      y: player.y - 18,
                      text: hitRes.fainted ? 'DESMAIOU!' : (hitRes.clothingState === 'torn' ? 'RASGOU!' : 'SEM ROUPA!'),
                      color: '#ef4444',
                      alpha: 1.0,
                      life: 0,
                      maxLife: 1.2
                    });
                    if (hitRes.fainted) {
                      this.onPlayerFaint?.(player, entity);
                    } else {
                      this.onPlayerHit?.(player, hitRes, entity);
                    }
                  }
                }
              }

              entity.attackCooldown = 2.2 + Math.random() * 0.6;
              entity.stateTimer = 0.8;
            }

            if (entity.stateTimer <= 0) {
              entity.fsmState = distToPlayer <= 240 ? 'chase' : 'idle';
              entity.stateTimer = 3.0;
            }
          }
          break;

        case 'flee':
          {
            if (!player || distToPlayer > 300 || entity.stateTimer <= 0) {
              entity.fsmState = 'idle';
              entity.stateTimer = 3.0;
              entity.targetAltitude = 0;
              entity.emote = { type: 'heart', timer: 2.0 };
              break;
            }

            // Run in opposite direction from player
            const dx = (entity.x + 32) - (player.x + 24);
            const dy = (entity.y + 32) - (player.y + 24);
            const dist = Math.max(1, Math.hypot(dx, dy));

            const speed = (entity.category === 'fly' ? 68 : 54);
            entity.x += (dx / dist) * speed * dt;
            entity.y += (dy / dist) * speed * dt;

            if (entity.category === 'fly') {
              entity.targetAltitude = 36;
            }

            if (Math.abs(dx) > Math.abs(dy)) {
              entity.direction = dx > 0 ? 'east' : 'west';
            } else {
              entity.direction = dy > 0 ? 'south' : 'north';
            }
          }
          break;

        case 'curious':
          // Look at player
          if (player) {
            entity.direction = (player.x < entity.x) ? 'west' : 'east';
          }
          if (distToPlayer > 120 || entity.stateTimer <= 0) {
            entity.fsmState = 'idle';
            entity.stateTimer = 2.0 + Math.random() * 2.0;
          }
          break;

        case 'sleep':
          entity.targetAltitude = 0;
          if (distToPlayer < 45) {
            // Player startled sleeping dragon
            if (entity.personality === 'aggressive') {
              entity.fsmState = 'chase';
              entity.stateTimer = 6.0;
              entity.emote = { type: 'battle', timer: 2.0 };
            } else if (entity.personality === 'timid') {
              entity.fsmState = 'flee';
              entity.stateTimer = 5.0;
              entity.emote = { type: 'flee', timer: 2.0 };
            } else {
              entity.fsmState = 'curious';
              entity.stateTimer = 2.0;
              entity.emote = { type: 'curious', timer: 1.8 };
            }
          } else if (entity.stateTimer <= 0) {
            entity.fsmState = 'idle';
            entity.stateTimer = 2.0 + Math.random() * 2.0;
          }
          break;
      }
    }
  }

  spawnAttackParticles(fromX, fromY, toX, toY, dragon) {
    for (let i = 0; i < 8; i++) {
      const angle = Math.atan2(toY - fromY, toX - fromX) + (Math.random() - 0.5) * 0.4;
      const speed = 140 + Math.random() * 80;
      this.combatParticles.push({
        x: fromX,
        y: fromY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: dragon.color,
        size: 4 + Math.random() * 4,
        life: 0,
        maxLife: 0.5,
        alpha: 1.0,
        type: 'attack'
      });
    }
  }

  // Render Dragon Underlay (Nests, Targets, Wild Dragons Body/Wings, Companion Body/Wings) - Below Player
  // Render Dragon Underlay (Nests, Targets, Cel-Shade Wakes) - Below Entities
  renderUnderlay(ctx, assetLoader, player = null) {
    // 0. Render Cel-Shade Aquatic Wake & Wave Trails (Under dragons & shadows on water)
    this.renderWaterWake(ctx);

    // 1. Render Wild Dragon Nests
    this.renderWildNests(ctx);

    // 2. Render Training Targets
    this.renderTrainingTargets(ctx);

    // 3. Render Defeat & Reverse Hatch Egg Transformation Animations
    this.renderDefeatEggAnimations(ctx);
  }

  // Render Dragon Overlay (Badges, HP/Energy Bars, Key Prompts, Emotes, Particles, Numbers) - Above Player
  renderOverlay(ctx, assetLoader, player = null, hideActiveDragon = false) {
    // 1. Wild Dragons Overhead UI
    for (const entity of this.wildDragons.values()) {
      this.renderWildDragonEntityOverlay(ctx, entity, player);
    }

    // 2. Active Mount (Foreground acima de solid e overhead se montado)
    const dragon = hideActiveDragon ? null : this.getActiveDragon();
    if (dragon && this.mode === 'mounted' && player) {
      // Voo Montado em Primeiro Plano Absoluto (acima de árvores, telhados, casas, pontes e overhead)
      this.renderMountedUnified(ctx, assetLoader, player);
    }

    // 3. Active Companion Overhead UI
    if (dragon && this.mode !== 'none') {
      this.renderDragonEntityOverlay(ctx, dragon, player);
    }

    // 4. Render Combat Particles
    this.renderParticles(ctx);

    // 5. Render Floating Damage Numbers
    this.renderDamageNumbers(ctx);
  }

  // Render Companion, Targets, Nests, and Combat UI in World Space (Full Combined Pass)
  render(ctx, assetLoader, player = null) {
    this.renderUnderlay(ctx, assetLoader, player);
    this.renderOverlay(ctx, assetLoader, player);
  }

  // Render Autonomous Wild Dragons with FSM Animations, Shadows, Badges, and Emotes
  renderWildDragons(ctx, player, assetLoader) {
    for (const entity of this.wildDragons.values()) {
      this.renderWildDragonEntity(ctx, entity, player);
    }
  }

  renderWildDragonEntity(ctx, entity, player = null) {
    this.renderWildDragonEntityBody(ctx, entity, player);
    this.renderWildDragonEntityOverlay(ctx, entity, player);
  }

  renderWildDragonEntityBody(ctx, entity, player = null) {
    if (entity.fsmState === 'respawning') return;
    ctx.save();

    const dir = entity.direction || 'south';
    const isWest = dir === 'west';
    const alt = entity.flightAltitude || 0;
    const bounce = (entity.fsmState === 'sleep') ? 0 : Math.sin(entity.animTimer * (alt > 10 ? 8 : 4)) * (alt > 10 ? 6 : 4);
    const hitJitter = entity.hitFlashTimer > 0 ? Math.sin(entity.hitFlashTimer * 95) * 4.5 : 0;
    const drawX = Math.round(entity.x + (entity.recoilX || 0) + hitJitter);
    const drawY = Math.round(entity.y + bounce - alt + (entity.recoilY || 0));

    // 1. Ground Shadow (Always on floor terrain)
    ctx.save();
    const shadowScaleX = 20 + (alt * 0.14);
    const shadowScaleY = 8 + (alt * 0.06);
    const shadowAlpha = Math.max(0.12, 0.32 - (alt / 120) * 0.18);
    ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(drawX + 32, entity.y + 52, shadowScaleX, shadowScaleY, 0, 0, Math.PI * 2);
    ctx.fill();
    if (entity.isTelegraphing) {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(drawX + 32, entity.y + 52, 34 + Math.sin(entity.animTimer * 24) * 4, 15, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Hit-flash solid white blink on impact
    if (entity.hitFlashTimer > 0 && (Math.floor(entity.hitFlashTimer * 28) % 2 === 0)) {
      ctx.filter = 'brightness(3.2) contrast(1.2) saturate(0.2)';
    }

    // 1b. Cel-Shade Water Bow Wave & Ripples for Aquatic Dragons
    const isOnWater = this.currentTileMap ? this.currentTileMap.isWaterAt(drawX + 32, entity.y + 52) : false;
    if (isOnWater && alt <= 6) {
      const isMoving = entity.fsmState === 'roam';
      this.renderSwimmingBowWave(ctx, drawX + 32, entity.y + 52, dir, isMoving, entity.animTimer, 1.0);
    }

    // 2. Dragon Drawing (Animated SVG frames for dragons or vector canvas)
    const dragonId = entity.catalog?.id || entity.tileId;
    const spriteSet = this.dragonSpriteFrames[dragonId];

    if (spriteSet) {
      let frames = spriteSet.flying_side || spriteSet.flying;
      if (dir === 'north' && spriteSet.flying_north?.length) {
        frames = spriteSet.flying_north;
      } else if (dir === 'south' && spriteSet.flying_south?.length) {
        frames = spriteSet.flying_south;
      }

      const frameIdx = Math.floor((entity.animTimer * 10) % frames.length);
      const frameImg = frames[frameIdx];

      if (frameImg && frameImg.complete && frameImg.naturalWidth > 0) {
        ctx.save();
        ctx.translate(drawX + 32, drawY + 28);
        if (isWest) {
          ctx.scale(-1, 1);
        }
        const sprite = getDragonSpriteLayout(dragonId, dir);
        ctx.drawImage(frameImg, sprite.left, sprite.top, sprite.width, sprite.height);
        if (dragonId === 'dragon_mythic_lua') {
          drawAstraFlight(ctx, sprite, frameIdx, entity.animTimer, dir);
        }
        ctx.restore();
        ctx.restore();
        return;
      }
    }

    // Vector Canvas Fallback
    ctx.save();
    if (isWest) {
      ctx.translate(drawX + 64, drawY);
      ctx.scale(-1, 1);
    } else {
      ctx.translate(drawX, drawY);
    }

    const bodyColor = entity.color || '#38bdf8';
    const accentColor = entity.secondaryColor || '#fef08a';

    // 2a. Wings / Fins with dynamic flap
    ctx.fillStyle = accentColor;
    const flapFreq = alt > 10 ? 14 : 7;
    const flapAmp = alt > 10 ? 9 : 5;
    const wingFlap = (entity.fsmState === 'sleep') ? 0 : Math.sin(entity.animTimer * flapFreq) * flapAmp;
    // Left wing
    ctx.beginPath();
    ctx.ellipse(14, 26 + wingFlap, 12, 8, -Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    // Right wing
    ctx.beginPath();
    ctx.ellipse(50, 26 - wingFlap, 12, 8, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();

    // 2b. Chubby Body
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.ellipse(32, 34, 18, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2c. Belly Highlight
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.ellipse(32, 36, 11, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2d. Head
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.arc(32, 20, 14, 0, Math.PI * 2);
    ctx.fill();

    // 2e. Horns / Ears
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(24, 12);
    ctx.lineTo(20, 2);
    ctx.lineTo(28, 10);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(40, 12);
    ctx.lineTo(44, 2);
    ctx.lineTo(36, 10);
    ctx.fill();

    // 2f. Eyes (sleeping or open)
    if (entity.fsmState === 'sleep') {
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(27, 20, 3, 0.1 * Math.PI, 0.9 * Math.PI, false);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(37, 20, 3, 0.1 * Math.PI, 0.9 * Math.PI, false);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(27, 19, 3.2, 0, Math.PI * 2);
      ctx.arc(37, 19, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Eye catchlights
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(26, 18, 1.2, 0, Math.PI * 2);
      ctx.arc(36, 18, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rosy cute cheeks
    ctx.fillStyle = 'rgba(244, 114, 182, 0.65)';
    ctx.beginPath();
    ctx.arc(23, 23, 2.5, 0, Math.PI * 2);
    ctx.arc(41, 23, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  renderWildDragonEntityOverlay(ctx, entity, player = null) {
    if (entity.fsmState === 'respawning') return;
    ctx.save();

    const alt = entity.flightAltitude || 0;
    const bounce = (entity.fsmState === 'sleep') ? 0 : Math.sin(entity.animTimer * (alt > 10 ? 8 : 4)) * (alt > 10 ? 6 : 4);
    const drawX = Math.round(entity.x);
    const drawY = Math.round(entity.y + bounce - alt);

    // 3. Overhead Dragon Name, Level Badge & HP/Energy Bars (Animal Island UI Style)
    ctx.save();
    const lvlText = `Nv. ${entity.level || 1} • ${entity.name.split(',')[0]}`;
    ctx.font = 'bold 9px "Nunito", sans-serif';
    const textMetrics = ctx.measureText(lvlText);
    const badgeW = Math.max(46, textMetrics.width + 10);
    const badgeH = 14;
    const badgeX = drawX + 32 - badgeW / 2;
    const badgeY = drawY - 32;

    // Badge shadow 3D
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(badgeX, badgeY + 2, badgeW, badgeH, 50);
    else ctx.rect(badgeX, badgeY + 2, badgeW, badgeH);
    ctx.fill();

    // Badge body
    ctx.fillStyle = '#fffdf5';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 50);
    else ctx.rect(badgeX, badgeY, badgeW, badgeH);
    ctx.fill();

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#7a583e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lvlText, drawX + 32, badgeY + badgeH / 2);

    // 3b. Overhead HP Bar (52px wide)
    const barW = 52;
    const barX = drawX + 32 - barW / 2;
    const hpY = drawY - 14;
    const curHp = (entity.hp !== undefined) ? entity.hp : (entity.maxHp || 100);
    const maxHp = entity.maxHp || 100;
    const hpRatio = Math.max(0, Math.min(1, curHp / maxHp));

    // HP background
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(barX, hpY, barW, 4, 2);
    else ctx.rect(barX, hpY, barW, 4);
    ctx.fill();

    // HP Fill
    const hpColor = hpRatio > 0.5 ? '#10b981' : (hpRatio > 0.25 ? '#f59e0b' : '#ef4444');
    ctx.fillStyle = hpColor;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(barX, hpY, barW * hpRatio, 4, 2);
    else ctx.rect(barX, hpY, barW * hpRatio, 4);
    ctx.fill();

    // HP Border
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // 3c. Overhead Energy Bar (52px wide)
    const energyY = drawY - 8;
    const curEnergy = (entity.energy !== undefined) ? entity.energy : (entity.maxEnergy || 100);
    const maxEnergy = entity.maxEnergy || 100;
    const energyRatio = Math.max(0, Math.min(1, curEnergy / maxEnergy));

    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(barX, energyY, barW, 3, 1.5);
    else ctx.rect(barX, energyY, barW, 3);
    ctx.fill();

    ctx.fillStyle = '#06b6d4';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(barX, energyY, barW * energyRatio, 3, 1.5);
    else ctx.rect(barX, energyY, barW * energyRatio, 3);
    ctx.fill();
    ctx.restore();

    // 4. Emote Balloon above level badge (Animal Island Style)
    if (entity.emote) {
      ctx.save();
      const emoteX = drawX + 32;
      const emoteY = drawY - 50;

      if (entity.emote.type === 'zzz') {
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 12px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        const zOffset = (entity.animTimer * 10) % 15;
        ctx.fillText('Zzz...', emoteX, emoteY - zOffset);
      } else if (entity.emote.type === 'heart') {
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(emoteX, emoteY, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('♥', emoteX, emoteY);
      } else if (entity.emote.type === 'battle') {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(emoteX, emoteY, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fee2e2';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚔', emoteX, emoteY);
      } else if (entity.emote.type === 'flee') {
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(emoteX, emoteY, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fffdf5';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#0f172a';
        ctx.font = '900 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', emoteX, emoteY + 0.5);
      } else if (entity.emote.type === 'curious') {
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(emoteX, emoteY, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', emoteX, emoteY + 0.5);
      }
      ctx.restore();
    }

    // 5. Proximity [R] Keycap Prompt when Player is close (Placed safely above emote or level badge)
    const distToPlayer = player ? Math.hypot((player.x + 24) - (entity.x + 32), (player.y + 24) - (entity.y + 32)) : 999;
    if (distToPlayer < 90 && entity.fsmState !== 'chase' && entity.fsmState !== 'attack') {
      ctx.save();
      const badgeSize = 22;
      const badgeX = drawX + 32 - badgeSize / 2;
      const badgeY = drawY - (entity.emote ? 76 : 56);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(badgeX - 1, badgeY - 1, badgeSize + 2, badgeSize + 2, 6);
      else ctx.rect(badgeX - 1, badgeY - 1, badgeSize + 2, badgeSize + 2);
      ctx.fill();

      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(badgeX, badgeY, badgeSize, badgeSize, 5);
      else ctx.rect(badgeX, badgeY, badgeSize, badgeSize);
      ctx.fill();

      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('R', badgeX + badgeSize / 2, badgeY + badgeSize / 2 + 0.5);

      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(drawX + 29, badgeY + badgeSize);
      ctx.lineTo(drawX + 32, badgeY + badgeSize + 3);
      ctx.lineTo(drawX + 35, badgeY + badgeSize);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Renderização Unificada e Perfeita do Par Dragão + Cavaleiro
   * Garante sobreposição milimétrica de camadas (Sandwich) por direção:
   * - South (de frente): Cavaleiro no dorso atrás da cabeça/corpo frontal do dragão
   * - North (de costas): Cavaleiro no dorso atrás do corpo/asas do dragão
   * - East/West (perfil): Cavaleiro encaixado no socket da sela entre asas
   */
  renderMountedUnified(ctx, assetLoader, player) {
    const dragon = this.getActiveDragon();
    if (!dragon || !player) return;

    ctx.save();

    const dir = player.direction || this.direction || 'south';
    const isWest = dir === 'west';
    const alt = this.flightAltitude || 0;
    const bounce = Math.sin(this.floatTimer * (alt > 10 ? 8 : 4)) * (alt > 10 ? 6 : 4);
    const pFlash = this.battleArena?.playerDragonHitFlash || 0;
    const pJitter = pFlash > 0 ? Math.sin(pFlash * 95) * 4.5 : 0;
    const drawX = Math.round(this.x + (this.battleArena?.playerRecoilX || 0) + pJitter);
    const drawY = Math.round(this.y + bounce - alt + (this.battleArena?.playerRecoilY || 0));

    // 1. Sombra Unificada de Solo no Chão do Terreno
    ctx.save();
    const shadowScaleX = 22 + (alt * 0.14);
    const shadowScaleY = 9 + (alt * 0.06);
    const shadowAlpha = Math.max(0.12, 0.38 - (alt / 120) * 0.20);
    ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(drawX + 32, this.y + 54, shadowScaleX, shadowScaleY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 1b. Ondas Aquáticas para Dragões de Água (Cel-Shade Bow Wave & Ripples)
    const isOnWater = this.currentTileMap ? this.currentTileMap.isWaterAt(drawX + 32, this.y + 54) : false;
    if (isOnWater && alt <= 6) {
      const isMoving = player && (player.isMoving || (player.vx !== undefined && (player.vx !== 0 || player.vy !== 0)));
      this.renderSwimmingBowWave(ctx, drawX + 32, this.y + 54, dir, isMoving, this.floatTimer, 1.1);
    }

    // Piscar de Invulnerabilidade em Esquiva Tática
    if (this.isDodging && Math.floor(this.floatTimer * 20) % 2 === 0) {
      ctx.globalAlpha = 0.4;
    }

    // Flash branco de impacto quando o dragão do jogador é atingido por uma skill!
    if (pFlash > 0 && (Math.floor(pFlash * 28) % 2 === 0)) {
      ctx.filter = 'brightness(3.2) contrast(1.2) saturate(0.2)';
    }

    // Centro Real do Dragão no Mundo
    const dragonCenterX = drawX + 32;
    const dragonCenterY = drawY + 28;

    // Offsets de Socket do Cavaleiro por Direção
    const mount = getDragonMountLayout(dragon.id, dir, this.floatTimer);
    const riderCenterX = dragonCenterX + mount.x;
    const riderCenterY = dragonCenterY + mount.y;
    const riderScale = mount.scale;

    // Renderização com Frames Animados em SVG (dragon_fly_storm, dragon_fly_zephyr, etc.)
    const spriteSet = this.dragonSpriteFrames[dragon.id];
    if (spriteSet) {
      const stormSet = spriteSet;
      let frames = stormSet.flying_side || stormSet.flying;
      if (dir === 'north' && stormSet.flying_north?.length) {
        frames = stormSet.flying_north;
      } else if (dir === 'south' && stormSet.flying_south?.length) {
        frames = stormSet.flying_south;
      }

      const frameIdx = Math.floor((this.floatTimer * 10) % frames.length);
      const frameImg = frames[frameIdx];

      if (frameImg && frameImg.complete && frameImg.naturalWidth > 0) {
        const { left, top, width, height } = mount.sprite;

        if (dir === 'south') {
          // South (voando para o sul / de frente): O Dragão fica NA FRENTE do jogador (jogador atrás do dragão)
          player.renderAsRider(ctx, assetLoader, riderCenterX, riderCenterY, 'south', riderScale);

          ctx.save();
          ctx.translate(dragonCenterX, dragonCenterY);
          ctx.drawImage(frameImg, left, top, width, height);
          if (dragon.id === 'dragon_mythic_lua') drawAstraFlight(ctx, mount.sprite, frameIdx, this.floatTimer, dir);
          ctx.restore();
        } else if (dir === 'north') {
          // North (voando para o norte / de costas): O Jogador fica NA LAYER À FRENTE do dragão (dragão atrás)
          ctx.save();
          ctx.translate(dragonCenterX, dragonCenterY);
          ctx.drawImage(frameImg, left, top, width, height);
          if (dragon.id === 'dragon_mythic_lua') drawAstraFlight(ctx, mount.sprite, frameIdx, this.floatTimer, dir);
          ctx.restore();

          player.renderAsRider(ctx, assetLoader, riderCenterX, riderCenterY, 'north', riderScale);
        } else {
          // East / West (Perfil Lateral 2.5D Real):
          // Camada 1: Asa Traseira, Cauda e Dorso (Atrás do Cavaleiro)
          const backFrames = stormSet.flying_side_back;
          const frontFrames = stormSet.flying_side_front;
          const backImg = (backFrames && backFrames[frameIdx]?.complete && backFrames[frameIdx].naturalWidth > 0) ? backFrames[frameIdx] : null;
          const frontImg = (frontFrames && frontFrames[frameIdx]?.complete && frontFrames[frameIdx].naturalWidth > 0) ? frontFrames[frameIdx] : null;

          if (backImg && frontImg) {
            // 1. Asa Traseira e Dorso (Atrás)
            ctx.save();
            ctx.translate(dragonCenterX, dragonCenterY);
            if (isWest) {
              ctx.scale(-1, 1);
            }
            ctx.drawImage(backImg, left, top, width, height);
            if (dragon.id === 'dragon_mythic_lua') drawAstraSparkles(ctx, mount.sprite, frameIdx, this.floatTimer, 'back');
            ctx.restore();

            // 2. Cavaleiro Montado na Sela (Meio)
            player.renderAsRider(ctx, assetLoader, riderCenterX, riderCenterY, dir, riderScale);

            // 3. Cabeça, Asa Dianteira e Perna Dianteira (Frente)
            ctx.save();
            ctx.translate(dragonCenterX, dragonCenterY);
            if (isWest) {
              ctx.scale(-1, 1);
            }
            ctx.drawImage(frontImg, left, top, width, height);
            if (dragon.id === 'dragon_mythic_lua') drawAstraSparkles(ctx, mount.sprite, frameIdx, this.floatTimer, 'front');
            ctx.restore();
          } else {
            // Fallback se as imagens de camada ainda estiverem carregando
            ctx.save();
            ctx.translate(dragonCenterX, dragonCenterY);
            if (isWest) {
              ctx.scale(-1, 1);
            }
            ctx.drawImage(frameImg, left, top, width, height);
            if (dragon.id === 'dragon_mythic_lua') drawAstraFlight(ctx, mount.sprite, frameIdx, this.floatTimer, dir);
            ctx.restore();

            player.renderAsRider(ctx, assetLoader, riderCenterX, riderCenterY, dir, riderScale);
          }
        }

        ctx.restore();
        return;
      }
    }

    // Renderização Vetorial Fallback para os demais dragões do catálogo
    const bodyColor = dragon.color || '#38bdf8';
    const accentColor = dragon.secondaryColor || '#fef08a';
    const flapFreq = alt > 10 ? 14 : 8;
    const flapAmp = alt > 10 ? 9 : 6;
    const wingFlap = Math.sin(this.floatTimer * flapFreq) * flapAmp;

    if (dir === 'south') {
      // South (voando para o sul / de frente): Jogador atrás, Dragão na frente
      player.renderAsRider(ctx, assetLoader, riderCenterX, riderCenterY, 'south', riderScale);

      ctx.save();
      // Asas
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.ellipse(dragonCenterX - 16, dragonCenterY - 4 + wingFlap, 14, 9, -Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(dragonCenterX + 16, dragonCenterY - 4 - wingFlap, 14, 9, Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();

      // Corpo
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.ellipse(dragonCenterX, dragonCenterY + 8, 18, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.ellipse(dragonCenterX, dragonCenterY + 10, 11, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cabeça
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.arc(dragonCenterX, dragonCenterY - 6, 14, 0, Math.PI * 2);
      ctx.fill();

      // Chifres
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(dragonCenterX - 8, dragonCenterY - 14);
      ctx.lineTo(dragonCenterX - 12, dragonCenterY - 24);
      ctx.lineTo(dragonCenterX - 4, dragonCenterY - 16);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(dragonCenterX + 8, dragonCenterY - 14);
      ctx.lineTo(dragonCenterX + 12, dragonCenterY - 24);
      ctx.lineTo(dragonCenterX + 4, dragonCenterY - 16);
      ctx.fill();

      // Olhos
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(dragonCenterX - 5, dragonCenterY - 7, 3.2, 0, Math.PI * 2);
      ctx.arc(dragonCenterX + 5, dragonCenterY - 7, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(dragonCenterX - 6, dragonCenterY - 8, 1.2, 0, Math.PI * 2);
      ctx.arc(dragonCenterX + 4, dragonCenterY - 8, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

    } else if (dir === 'north') {
      // North (voando para o norte / de costas): Dragão atrás, Jogador na frente
      ctx.save();
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.ellipse(dragonCenterX - 16, dragonCenterY - 4 + wingFlap, 14, 9, -Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(dragonCenterX + 16, dragonCenterY - 4 - wingFlap, 14, 9, Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.ellipse(dragonCenterX, dragonCenterY + 8, 18, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(dragonCenterX, dragonCenterY - 6, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(dragonCenterX - 8, dragonCenterY - 14);
      ctx.lineTo(dragonCenterX - 12, dragonCenterY - 24);
      ctx.lineTo(dragonCenterX - 4, dragonCenterY - 16);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(dragonCenterX + 8, dragonCenterY - 14);
      ctx.lineTo(dragonCenterX + 12, dragonCenterY - 24);
      ctx.lineTo(dragonCenterX + 4, dragonCenterY - 16);
      ctx.fill();
      ctx.restore();

      // Jogador por cima (na frente)
      player.renderAsRider(ctx, assetLoader, riderCenterX, riderCenterY, 'north', riderScale);

    } else {
      // East / West (Perfil Lateral 2.5D): Asa Traseira e Dorso (Atrás) -> Cavaleiro (Meio) -> Cabeça, Corpo e Asa Dianteira (Frente)
      
      // CAMADA 1: Asa Traseira e Dorso Traseiro (Atrás do Jogador)
      ctx.save();
      if (isWest) {
        ctx.translate(dragonCenterX, dragonCenterY);
        ctx.scale(-1, 1);
        ctx.translate(-dragonCenterX, -dragonCenterY);
      }

      // Asa Traseira (Underlay)
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.ellipse(dragonCenterX - 16, dragonCenterY - 8 + wingFlap, 13, 8, -Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();

      // Dorso Traseiro e Cauda
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.ellipse(dragonCenterX - 4, dragonCenterY + 7, 14, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // CAMADA 2: Cavaleiro Montado na Sela (Sentado no Lombo)
      player.renderAsRider(ctx, assetLoader, riderCenterX, riderCenterY, dir, riderScale);

      // CAMADA 3: Corpo Principal, Cabeça, Olho, Chifre e Asa Dianteira (Na Frente do Cavaleiro)
      ctx.save();
      if (isWest) {
        ctx.translate(dragonCenterX, dragonCenterY);
        ctx.scale(-1, 1);
        ctx.translate(-dragonCenterX, -dragonCenterY);
      }

      // Corpo Central e Barriga
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.ellipse(dragonCenterX + 4, dragonCenterY + 6, 15, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.ellipse(dragonCenterX + 6, dragonCenterY + 8, 9, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cabeça e Focinho
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.arc(dragonCenterX + 14, dragonCenterY - 4, 13, 0, Math.PI * 2);
      ctx.fill();

      // Chifres
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(dragonCenterX + 10, dragonCenterY - 12);
      ctx.lineTo(dragonCenterX + 4, dragonCenterY - 22);
      ctx.lineTo(dragonCenterX + 16, dragonCenterY - 14);
      ctx.fill();

      // Olho Expressivo com Brilho
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(dragonCenterX + 17, dragonCenterY - 5, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(dragonCenterX + 16, dragonCenterY - 6, 1.1, 0, Math.PI * 2);
      ctx.fill();

      // Asa Dianteira (Overlay - bate e sobrepõe a sela e a perna dianteira do cavaleiro)
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.ellipse(dragonCenterX + 6, dragonCenterY - 6 - wingFlap, 14, 9, Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    ctx.restore();
  }

  renderDragonEntity(ctx, dragon, player = null) {
    this.renderDragonEntityBody(ctx, dragon, player);
    this.renderDragonEntityOverlay(ctx, dragon, player);
  }

  renderDragonEntityBody(ctx, dragon, player = null) {
    ctx.save();

    const dir = this.direction || 'south';
    const isWest = dir === 'west';
    const isMounted = this.mode === 'mounted';
    const alt = isMounted ? (this.flightAltitude || 0) : 0;
    const bounce = Math.sin(this.floatTimer * (alt > 10 ? 8 : 4)) * (alt > 10 ? 6 : 4);
    const drawX = Math.round(this.x);
    const drawY = Math.round(this.y + bounce - alt);

    // 1. Single Unified Ground Shadow (Always rendered on the terrain floor)
    ctx.save();
    const shadowScaleX = 20 + (alt * 0.14);
    const shadowScaleY = 8 + (alt * 0.06);
    const shadowAlpha = isMounted 
      ? Math.max(0.12, 0.38 - (alt / 120) * 0.20)
      : 0.28;
    ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(drawX + 24, this.y + 44, shadowScaleX, shadowScaleY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 1b. Aquatic Swimming Wave Ripples for Water Dragons
    const isOnWater = this.currentTileMap ? this.currentTileMap.isWaterAt(drawX + 24, this.y + 44) : false;
    if (isOnWater && alt <= 6) {
      const isMoving = this.state === 'follow';
      this.renderSwimmingBowWave(ctx, drawX + 24, this.y + 44, dir, isMoving, this.floatTimer, 0.95);
    }

    // Invulnerability flashing when dodging
    if (this.isDodging && Math.floor(this.floatTimer * 20) % 2 === 0) {
      ctx.globalAlpha = 0.4;
    }

    // 2. Animated SVG Sprite for dragons (Volt, Zephyr, etc.)
    const spriteSet = this.dragonSpriteFrames[dragon.id];
    if (spriteSet) {
      const stormSet = spriteSet;
      let frames = stormSet.flying_side || stormSet.flying;
      if (dir === 'north' && stormSet.flying_north?.length) {
        frames = stormSet.flying_north;
      } else if (dir === 'south' && stormSet.flying_south?.length) {
        frames = stormSet.flying_south;
      }

      const frameIdx = Math.floor((this.floatTimer * 10) % frames.length);
      const frameImg = frames[frameIdx];

      if (frameImg && frameImg.complete && frameImg.naturalWidth > 0) {
        ctx.save();
        ctx.translate(drawX + 24, drawY + 20);
        if (isWest) {
          ctx.scale(-1, 1);
        }
        const sprite = getDragonSpriteLayout(dragon.id, dir);
        ctx.drawImage(frameImg, sprite.left, sprite.top, sprite.width, sprite.height);
        if (dragon.id === 'dragon_mythic_lua') {
          drawAstraFlight(ctx, sprite, frameIdx, this.floatTimer, dir);
        }
        ctx.restore();
        ctx.restore();
        return;
      }
    }

    // 3. Vector Canvas Dragon Fallback
    const bodyColor = dragon.color || '#38bdf8';
    const accentColor = dragon.secondaryColor || '#fef08a';

    // 3a. Dragon Wings / Fins with dynamic flap frequency in flight
    ctx.fillStyle = accentColor;
    const flapFreq = alt > 10 ? 14 : 8;
    const flapAmp = alt > 10 ? 9 : 6;
    const wingFlap = Math.sin(this.floatTimer * flapFreq) * flapAmp;
    // Left wing
    ctx.beginPath();
    ctx.ellipse(drawX + 8, drawY + 16 + wingFlap, 12, 8, -Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    // Right wing
    ctx.beginPath();
    ctx.ellipse(drawX + 40, drawY + 16 - wingFlap, 12, 8, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();

    // 3b. Dragon Chubby Body
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.ellipse(drawX + 24, drawY + 26, 18, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3c. Belly highlight
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.ellipse(drawX + 24, drawY + 28, 11, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3d. Head with cute round snout
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.arc(drawX + 24, drawY + 12, 14, 0, Math.PI * 2);
    ctx.fill();

    // 3e. Cute Horns / Ears
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(drawX + 16, drawY + 4);
    ctx.lineTo(drawX + 12, drawY - 6);
    ctx.lineTo(drawX + 20, drawY + 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(drawX + 32, drawY + 4);
    ctx.lineTo(drawX + 36, drawY - 6);
    ctx.lineTo(drawX + 28, drawY + 2);
    ctx.fill();

    // 3f. Big Expressive Eyes
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(drawX + 19, drawY + 11, 3.2, 0, Math.PI * 2);
    ctx.arc(drawX + 29, drawY + 11, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Eye catchlights (sparkle)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(drawX + 18, drawY + 10, 1.2, 0, Math.PI * 2);
    ctx.arc(drawX + 28, drawY + 10, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Rosy cute cheeks
    ctx.fillStyle = 'rgba(244, 114, 182, 0.6)';
    ctx.beginPath();
    ctx.arc(drawX + 15, drawY + 15, 2.5, 0, Math.PI * 2);
    ctx.arc(drawX + 33, drawY + 15, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  renderDragonEntityOverlay(ctx, dragon, player = null) {
    ctx.save();

    const isMounted = this.mode === 'mounted';
    const alt = isMounted ? (this.flightAltitude || 0) : 0;
    const bounce = Math.sin(this.floatTimer * (alt > 10 ? 8 : 4)) * (alt > 10 ? 6 : 4);
    const drawX = Math.round(this.x);
    const drawY = Math.round(this.y + bounce - alt);

    // 7. Overhead Dragon Name & Level Badge & HP/Energy Bars (APENAS EM BATALHA)
    const inCombat = this.isInCombat();
    if (inCombat) {
      ctx.save();
      const lvlText = `Nv. ${dragon.level || 1} • ${dragon.name.split(',')[0]}`;
      ctx.font = 'bold 9.5px "Nunito", sans-serif';
      const textMetrics = ctx.measureText(lvlText);
      const badgeW = Math.max(50, textMetrics.width + 12);
      const badgeH = 15;
      const badgeX = drawX + 24 - badgeW / 2;
      const badgeY = drawY - (isMounted ? 58 : 44);

      // 3D Level Badge shadow & body
      ctx.fillStyle = '#0f8e83';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(badgeX, badgeY + 2, badgeW, badgeH, 50);
      else ctx.rect(badgeX, badgeY + 2, badgeW, badgeH);
      ctx.fill();

      ctx.fillStyle = '#fffdf5';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 50);
      else ctx.rect(badgeX, badgeY, badgeW, badgeH);
      ctx.fill();

      ctx.strokeStyle = '#19c8b9';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.fillStyle = '#7a583e';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lvlText, drawX + 24, badgeY + badgeH / 2);

      // 7b. Overhead HP Bar (58px wide)
      const barW = 58;
      const barX = drawX + 24 - barW / 2;
      const hpY = drawY - (isMounted ? 40 : 26);
      const curHp = (dragon.hp !== undefined) ? dragon.hp : (dragon.maxHp || 100);
      const maxHp = dragon.maxHp || 100;
      const hpRatio = Math.max(0, Math.min(1, curHp / maxHp));

      // HP background
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(barX, hpY, barW, 6, 2.5);
      else ctx.rect(barX, hpY, barW, 6);
      ctx.fill();

      // HP fill
      const hpColor = hpRatio > 0.5 ? '#10b981' : (hpRatio > 0.25 ? '#f59e0b' : '#ef4444');
      ctx.fillStyle = hpColor;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(barX, hpY, barW * hpRatio, 6, 2.5);
      else ctx.rect(barX, hpY, barW * hpRatio, 6);
      ctx.fill();

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // 7c. Overhead Energy Bar (58px wide)
      const energyY = drawY - (isMounted ? 32 : 19);
      const curEnergy = (dragon.energy !== undefined) ? dragon.energy : (dragon.maxEnergy || 100);
      const maxEnergy = dragon.maxEnergy || 100;
      const energyRatio = Math.max(0, Math.min(1, curEnergy / maxEnergy));

      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(barX, energyY, barW, 4, 1.8);
      else ctx.rect(barX, energyY, barW, 4);
      ctx.fill();

      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(barX, energyY, barW * energyRatio, 4, 1.8);
      else ctx.rect(barX, energyY, barW * energyRatio, 4);
      ctx.fill();

      ctx.restore();
    }

    // 8. Flight Altitude Indicator (Animal Island UI 3D Pill) when flying high
    if (isMounted && this.canActiveDragonFly() && alt > 8) {
      const hudText = `Altitude: ${Math.round(alt)}m [Q ⬇ / E ⬆]`;
      ctx.font = 'bold 10px "Nunito", sans-serif';
      const tw = ctx.measureText(hudText).width;
      const bw = tw + 18;
      const bh = 18;
      const bx = drawX + 24 - bw / 2;
      const by = drawY - 52;

      // 3D Pill shadow
      ctx.fillStyle = '#0f8e83';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by + 2, bw, bh, 50);
      else ctx.rect(bx, by + 2, bw, bh);
      ctx.fill();

      // Pill body
      ctx.fillStyle = '#19c8b9';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 50);
      else ctx.rect(bx, by, bw, bh);
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(hudText, drawX + 24, by + bh / 2 + 0.5);
    }

    ctx.restore();
  }

  renderWildNests(ctx) {
    for (const nest of this.wildNests) {
      ctx.save();
      // Nest Straw Circle
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.ellipse(nest.x + 32, nest.y + 36, 26, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      if (!nest.hatched) {
        // Egg
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.ellipse(nest.x + 32, nest.y + 26, 12, 16, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Warmth Mini Bar
        if (nest.warmthProgress > 0) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
          ctx.fillRect(nest.x + 12, nest.y + 44, 40, 6);

          ctx.fillStyle = '#f97316';
          ctx.fillRect(nest.x + 12, nest.y + 44, 40 * (nest.warmthProgress / 100), 6);
        }

        // Floating Title
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 9px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(nest.name, nest.x + 32, nest.y + 6);
      } else {
        // Hatched Empty Shell
        ctx.fillStyle = '#a1a1aa';
        ctx.font = 'italic 8px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('(Chocado)', nest.x + 32, nest.y + 30);
      }

      ctx.restore();
    }

    // Render Pokémon-style progressive-bite food chomp animation above active dragon
    if (this.activeFoodChomp && this.activeFoodChomp.biteStage < 3) {
      const ch = this.activeFoodChomp;
      const fxX = (this.mode === 'mounted' && typeof window !== 'undefined' && window.game?.player)
        ? window.game.player.x + 32 : this.x + 32;
      const fxY = (this.mode === 'mounted' && typeof window !== 'undefined' && window.game?.player)
        ? window.game.player.y - 16 : this.y - 16;
      const bounce = Math.sin(ch.timer * 18) * 3;
      const drawSize = 40;
      const left = fxX - drawSize / 2;
      const top = fxY - drawSize / 2 + bounce;

      ctx.save();
      // Clipping region with progressive circular bite marks taken out of the food!
      ctx.beginPath();
      ctx.rect(left - 2, top - 2, drawSize + 4, drawSize + 4);
      if (ch.biteStage >= 1) {
        // Bite 1: top-right circular bite removed (counter-clockwise for evenodd cutout)
        ctx.moveTo(left + drawSize * 0.85 + 15, top + drawSize * 0.25);
        ctx.arc(left + drawSize * 0.85, top + drawSize * 0.25, 16, 0, Math.PI * 2, true);
      }
      if (ch.biteStage >= 2) {
        // Bite 2: bottom-right & center-right circular bite removed
        ctx.moveTo(left + drawSize * 0.72 + 18, top + drawSize * 0.72);
        ctx.arc(left + drawSize * 0.72, top + drawSize * 0.72, 18, 0, Math.PI * 2, true);
      }
      ctx.clip('evenodd');

      if (ch.img && ch.img.complete && ch.img.naturalWidth > 0) {
        ctx.drawImage(ch.img, left, top, drawSize, drawSize);
      } else {
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#713c38';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(fxX, fxY + bounce, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  renderTrainingTargets(ctx) {
    for (const target of this.trainingTargets) {
      if (target.hp <= 0) continue;

      ctx.save();
      const isHit = target.hitTimer > 0;
      target.hitTimer = Math.max(0, (target.hitTimer || 0) - 0.016);

      // Dummy Body
      ctx.fillStyle = isHit ? '#ef4444' : '#64748b';
      ctx.beginPath();
      ctx.arc(target.x + 20, target.y + 20, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.stroke();

      // HP Bar above target
      const barW = 44;
      const barH = 5;
      const hpPct = target.hp / target.maxHp;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.fillRect(target.x - 2, target.y - 12, barW, barH);

      ctx.fillStyle = hpPct > 0.4 ? '#10b981' : '#ef4444';
      ctx.fillRect(target.x - 2, target.y - 12, barW * hpPct, barH);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 8px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Lv.${target.level} ${target.name}`, target.x + 20, target.y - 16);

      ctx.restore();
    }

    // Render Pokémon-style progressive-bite food chomp animation above active dragon
    if (this.activeFoodChomp && this.activeFoodChomp.biteStage < 3) {
      const ch = this.activeFoodChomp;
      const fxX = (this.mode === 'mounted' && typeof window !== 'undefined' && window.game?.player)
        ? window.game.player.x + 32 : this.x + 32;
      const fxY = (this.mode === 'mounted' && typeof window !== 'undefined' && window.game?.player)
        ? window.game.player.y - 16 : this.y - 16;
      const bounce = Math.sin(ch.timer * 18) * 3;
      const drawSize = 40;
      const left = fxX - drawSize / 2;
      const top = fxY - drawSize / 2 + bounce;

      ctx.save();
      // Clipping region with progressive circular bite marks taken out of the food!
      ctx.beginPath();
      ctx.rect(left - 2, top - 2, drawSize + 4, drawSize + 4);
      if (ch.biteStage >= 1) {
        // Bite 1: top-right circular bite removed (counter-clockwise for evenodd cutout)
        ctx.moveTo(left + drawSize * 0.85 + 15, top + drawSize * 0.25);
        ctx.arc(left + drawSize * 0.85, top + drawSize * 0.25, 16, 0, Math.PI * 2, true);
      }
      if (ch.biteStage >= 2) {
        // Bite 2: bottom-right & center-right circular bite removed
        ctx.moveTo(left + drawSize * 0.72 + 18, top + drawSize * 0.72);
        ctx.arc(left + drawSize * 0.72, top + drawSize * 0.72, 18, 0, Math.PI * 2, true);
      }
      ctx.clip('evenodd');

      if (ch.img && ch.img.complete && ch.img.naturalWidth > 0) {
        ctx.drawImage(ch.img, left, top, drawSize, drawSize);
      } else {
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#713c38';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(fxX, fxY + bounce, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  renderParticles(ctx) {
    this.sakugaVfx.render(ctx);
    for (const p of this.combatParticles) {
      if (p.delay && p.delay > 0) continue;
      const alpha = typeof p.alpha === 'number' && !isNaN(p.alpha) ? Math.max(0, Math.min(1, p.alpha)) : 1;
      if (alpha <= 0) continue;
      ctx.save();
      ctx.globalAlpha = alpha;

      if (p.type === 'heart_float') {
        // Plump filled Animal Crossing-style floating heart
        const sz = p.size || 10;
        const swayX = Math.sin(p.life * 5.2 + (p.swayPhase || 0)) * 6;
        ctx.save();
        ctx.translate(p.x + swayX, p.y);
        ctx.scale(sz / 12, sz / 12);
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.bezierCurveTo(-12, -4, -12, -14, -5, -14);
        ctx.bezierCurveTo(-1, -14, 0, -10, 0, -9);
        ctx.bezierCurveTo(0, -10, 1, -14, 5, -14);
        ctx.bezierCurveTo(12, -14, 12, -4, 0, 4);
        ctx.closePath();
        ctx.fillStyle = p.color || '#ef4444';
        ctx.fill();
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        // Cute specular dot
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-4.5, -8.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'crumb') {
        ctx.fillStyle = p.color || '#f59e0b';
        ctx.strokeStyle = '#713c38';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size || 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.type === 'poof_cloud') {
        // Fluffy cel-shaded cartoon smoke puff with crisp outline & highlight
        const rad = Math.max(3, p.size || 16);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.fillStyle = p.color || '#fdfbf7';
        ctx.strokeStyle = p.strokeColor || '#64748b';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Soft inner white highlight crescent
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-rad * 0.28, -rad * 0.28, rad * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'slash_wave') {
        // Crescent energy blade traveling forward in facing direction
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle || 0);
        const rad = p.size || 24;

        // Outer glowing crescent aura
        ctx.strokeStyle = p.color || '#38bdf8';
        ctx.lineWidth = Math.max(2, (p.lineWidth || 4) * alpha);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, rad, -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();

        // Inner bright core
        ctx.strokeStyle = p.secondaryColor || '#ffffff';
        ctx.lineWidth = Math.max(1, (p.lineWidth || 4) * 0.45 * alpha);
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1, rad - 2.5), -Math.PI * 0.32, Math.PI * 0.32);
        ctx.stroke();

        ctx.restore();
      } else if (p.type === 'impact_ring') {
        // Expanding shockwave ring on affected tile
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.strokeStyle = p.color || '#38bdf8';
        ctx.lineWidth = Math.max(1, (p.lineWidth || 2.5) * alpha);
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(2, p.size || 16), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (p.type === 'star_spark' || p.type === 'spark') {
        // 4-pointed glittering star spark
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle || 0);
        ctx.fillStyle = p.color || '#ffffff';
        const s = Math.max(1, p.size || 4);
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.3, -s * 0.3);
        ctx.lineTo(s, 0);
        ctx.lineTo(s * 0.3, s * 0.3);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.3, s * 0.3);
        ctx.lineTo(-s, 0);
        ctx.lineTo(-s * 0.3, -s * 0.3);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'earth_spike') {
        // Jagged rock spike
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle || 0);
        ctx.fillStyle = p.color || '#78716c';
        const w = Math.max(2, p.size || 6);
        const h = w * 2.2;
        ctx.beginPath();
        ctx.moveTo(0, -h);
        ctx.lineTo(w, 0);
        ctx.lineTo(-w, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        // Standard circle particle
        ctx.fillStyle = p.color || '#38bdf8';
        ctx.beginPath();
        ctx.arc(p.x || 0, p.y || 0, Math.max(1, p.size || 4), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    // Render Pokémon-style progressive-bite food chomp animation above active dragon
    if (this.activeFoodChomp && this.activeFoodChomp.biteStage < 3) {
      const ch = this.activeFoodChomp;
      const fxX = (this.mode === 'mounted' && typeof window !== 'undefined' && window.game?.player)
        ? window.game.player.x + 32 : this.x + 32;
      const fxY = (this.mode === 'mounted' && typeof window !== 'undefined' && window.game?.player)
        ? window.game.player.y - 16 : this.y - 16;
      const bounce = Math.sin(ch.timer * 18) * 3;
      const drawSize = 40;
      const left = fxX - drawSize / 2;
      const top = fxY - drawSize / 2 + bounce;

      ctx.save();
      // Clipping region with progressive circular bite marks taken out of the food!
      ctx.beginPath();
      ctx.rect(left - 2, top - 2, drawSize + 4, drawSize + 4);
      if (ch.biteStage >= 1) {
        // Bite 1: top-right circular bite removed (counter-clockwise for evenodd cutout)
        ctx.moveTo(left + drawSize * 0.85 + 15, top + drawSize * 0.25);
        ctx.arc(left + drawSize * 0.85, top + drawSize * 0.25, 16, 0, Math.PI * 2, true);
      }
      if (ch.biteStage >= 2) {
        // Bite 2: bottom-right & center-right circular bite removed
        ctx.moveTo(left + drawSize * 0.72 + 18, top + drawSize * 0.72);
        ctx.arc(left + drawSize * 0.72, top + drawSize * 0.72, 18, 0, Math.PI * 2, true);
      }
      ctx.clip('evenodd');

      if (ch.img && ch.img.complete && ch.img.naturalWidth > 0) {
        ctx.drawImage(ch.img, left, top, drawSize, drawSize);
      } else {
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#713c38';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(fxX, fxY + bounce, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  renderDamageNumbers(ctx) {
    for (const d of this.damageNumbers) {
      const alpha = typeof d.alpha === 'number' && !isNaN(d.alpha) ? Math.max(0, Math.min(1, d.alpha)) : 1;
      if (alpha <= 0) continue;
      ctx.save();
      ctx.fillStyle = d.color || '#ffffff';
      ctx.globalAlpha = alpha;
      ctx.font = 'bold 12px "JetBrains Mono", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(d.text, d.x || 0, d.y || 0);
      ctx.restore();
    }

    // Render Pokémon-style progressive-bite food chomp animation above active dragon
    if (this.activeFoodChomp && this.activeFoodChomp.biteStage < 3) {
      const ch = this.activeFoodChomp;
      const fxX = (this.mode === 'mounted' && typeof window !== 'undefined' && window.game?.player)
        ? window.game.player.x + 32 : this.x + 32;
      const fxY = (this.mode === 'mounted' && typeof window !== 'undefined' && window.game?.player)
        ? window.game.player.y - 16 : this.y - 16;
      const bounce = Math.sin(ch.timer * 18) * 3;
      const drawSize = 40;
      const left = fxX - drawSize / 2;
      const top = fxY - drawSize / 2 + bounce;

      ctx.save();
      // Clipping region with progressive circular bite marks taken out of the food!
      ctx.beginPath();
      ctx.rect(left - 2, top - 2, drawSize + 4, drawSize + 4);
      if (ch.biteStage >= 1) {
        // Bite 1: top-right circular bite removed (counter-clockwise for evenodd cutout)
        ctx.moveTo(left + drawSize * 0.85 + 15, top + drawSize * 0.25);
        ctx.arc(left + drawSize * 0.85, top + drawSize * 0.25, 16, 0, Math.PI * 2, true);
      }
      if (ch.biteStage >= 2) {
        // Bite 2: bottom-right & center-right circular bite removed
        ctx.moveTo(left + drawSize * 0.72 + 18, top + drawSize * 0.72);
        ctx.arc(left + drawSize * 0.72, top + drawSize * 0.72, 18, 0, Math.PI * 2, true);
      }
      ctx.clip('evenodd');

      if (ch.img && ch.img.complete && ch.img.naturalWidth > 0) {
        ctx.drawImage(ch.img, left, top, drawSize, drawSize);
      } else {
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#713c38';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(fxX, fxY + bounce, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Render Cel-Shade Front Bow Wave on active swimming dragon
  renderSwimmingBowWave(ctx, x, y, direction, isMoving, timer, scale = 1.0) {
    ctx.save();
    let angle = Math.PI * 0.5; // default south
    if (direction === 'east') angle = 0;
    else if (direction === 'west') angle = Math.PI;
    else if (direction === 'north') angle = -Math.PI * 0.5;

    const wavePulse = Math.sin(timer * 4.5) * 2.5;
    const baseRadius = (isMoving ? 22 : 18) * scale + wavePulse;

    // 1. Foam crescent bow wave in front of swimming dragon
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Outer crisp white bow crest
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, baseRadius, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();

    // Inner bright cyan water outline
    ctx.strokeStyle = '#a5f3fc';
    ctx.lineWidth = 1.4 * scale;
    ctx.beginPath();
    ctx.arc(0, 0, baseRadius - 3.5 * scale, -Math.PI * 0.38, Math.PI * 0.38);
    ctx.stroke();

    // Trailing flank whiskers (V-shaped bow foam)
    if (isMoving) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8 * scale;
      // Top flank
      ctx.beginPath();
      ctx.moveTo(Math.cos(-Math.PI * 0.45) * baseRadius, Math.sin(-Math.PI * 0.45) * baseRadius);
      ctx.lineTo(-baseRadius * 0.6, -baseRadius * 0.95);
      ctx.stroke();
      // Bottom flank
      ctx.beginPath();
      ctx.moveTo(Math.cos(Math.PI * 0.45) * baseRadius, Math.sin(Math.PI * 0.45) * baseRadius);
      ctx.lineTo(-baseRadius * 0.6, baseRadius * 0.95);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Base concentric water surface ripple
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, y, (20 + wavePulse) * scale, (9 + wavePulse * 0.4) * scale, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  // Render Cel-Shade Water Wake & Wave Trails
  renderWaterWake(ctx) {
    if ((!this.waterWakeNodes || this.waterWakeNodes.length === 0) &&
        (!this.waterWakeSplashes || this.waterWakeSplashes.length === 0)) {
      return;
    }

    ctx.save();

    // 1. Render Trailing V-Wake Foam Lines (Kelvin Wake Arms)
    if (this.waterWakeNodes && this.waterWakeNodes.length >= 2) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let i = 0; i < this.waterWakeNodes.length; i++) {
        const node = this.waterWakeNodes[i];
        if (!node.isMoving) continue;

        const progress = Math.min(1.0, node.life / node.maxLife);
        const alpha = Math.max(0, 1.0 - progress);
        if (alpha <= 0.01) continue;

        const spread = node.initialRadius + (node.maxRadius - node.initialRadius) * progress * 1.25;
        const perpX = -node.vy;
        const perpY = node.vx;

        const leftX = node.x + perpX * spread;
        const leftY = node.y + perpY * spread * 0.55;
        const rightX = node.x - perpX * spread;
        const rightY = node.y - perpY * spread * 0.55;

        // Draw left & right flank curved foam stroke
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.9})`;
        ctx.lineWidth = Math.max(1.2, (2.8 * (1.0 - progress * 0.6)));
        ctx.beginPath();
        ctx.arc(leftX, leftY, 2.5 * (1.0 - progress * 0.4), 0, Math.PI * 2);
        ctx.arc(rightX, rightY, 2.5 * (1.0 - progress * 0.4), 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw connecting soft cyan & white V-wake ribbons between adjacent moving nodes
      for (let i = 0; i < this.waterWakeNodes.length - 1; i++) {
        const n1 = this.waterWakeNodes[i];
        const n2 = this.waterWakeNodes[i + 1];
        if (!n1.isMoving || !n2.isMoving) continue;
        const dist = Math.hypot(n1.x - n2.x, n1.y - n2.y);
        if (dist > 55) continue;

        const p1 = Math.min(1.0, n1.life / n1.maxLife);
        const p2 = Math.min(1.0, n2.life / n2.maxLife);
        const alpha = Math.max(0, (1.0 - (p1 + p2) * 0.5) * 0.85);
        if (alpha <= 0.02) continue;

        const s1 = n1.initialRadius + (n1.maxRadius - n1.initialRadius) * p1 * 1.25;
        const s2 = n2.initialRadius + (n2.maxRadius - n2.initialRadius) * p2 * 1.25;

        const l1x = n1.x - n1.vy * s1, l1y = n1.y + n1.vx * s1 * 0.55;
        const l2x = n2.x - n2.vy * s2, l2y = n2.y + n2.vx * s2 * 0.55;

        const r1x = n1.x + n1.vy * s1, r1y = n1.y - n1.vx * s1 * 0.55;
        const r2x = n2.x + n2.vy * s2, r2y = n2.y - n2.vx * s2 * 0.55;

        // Cyan inner glow line
        ctx.strokeStyle = `rgba(165, 243, 252, ${alpha * 0.6})`;
        ctx.lineWidth = 3.2 * (1.0 - p1 * 0.5);
        ctx.beginPath();
        ctx.moveTo(l1x, l1y); ctx.lineTo(l2x, l2y);
        ctx.moveTo(r1x, r1y); ctx.lineTo(r2x, r2y);
        ctx.stroke();

        // White outer crisp line
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.95})`;
        ctx.lineWidth = 2.0 * (1.0 - p1 * 0.5);
        ctx.beginPath();
        ctx.moveTo(l1x, l1y); ctx.lineTo(l2x, l2y);
        ctx.moveTo(r1x, r1y); ctx.lineTo(r2x, r2y);
        ctx.stroke();
      }
    }

    // 2. Render Expanding Foam Wake Rings
    if (this.waterWakeNodes) {
      for (let i = 0; i < this.waterWakeNodes.length; i++) {
        const node = this.waterWakeNodes[i];
        const progress = Math.min(1.0, node.life / node.maxLife);
        const alpha = Math.max(0, 1.0 - progress);
        if (alpha <= 0.01) continue;

        const currentRadius = node.initialRadius + (node.maxRadius - node.initialRadius) * Math.sqrt(progress);
        const rx = currentRadius * 1.15;
        const ry = currentRadius * 0.52;

        // Inner cyan ring
        ctx.strokeStyle = `rgba(165, 243, 252, ${alpha * 0.65})`;
        ctx.lineWidth = 2.4 * (1.0 - progress * 0.5);
        ctx.beginPath();
        ctx.ellipse(node.x, node.y, rx * 0.88, ry * 0.88, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Outer crisp white ring
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.95})`;
        ctx.lineWidth = 2.0 * (1.0 - progress * 0.5);
        ctx.beginPath();
        ctx.ellipse(node.x, node.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 3. Render Wake Splash Froth Droplets (Batched)
    if (this.waterWakeSplashes && this.waterWakeSplashes.length > 0) {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < this.waterWakeSplashes.length; i++) {
        const s = this.waterWakeSplashes[i];
        const alpha = Math.max(0, 1.0 - (s.life / s.maxLife));
        if (alpha <= 0.01) continue;

        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * (1.0 - (s.life / s.maxLife) * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // Render Reverse Hatching / Egg Crystallization Animation when Player's Dragon is Defeated
  renderDefeatEggAnimations(ctx) {
    if (!this.defeatAnimations || this.defeatAnimations.length === 0) return;

    for (const anim of this.defeatAnimations) {
      const { x, y, dragon, timer, duration, color, secondaryColor } = anim;
      const progress = Math.min(1, timer / duration);

      ctx.save();
      ctx.translate(x, y);

      // Phase 1 (0.0s - 1.2s): Dragon collapsing / condensing into light sphere
      if (timer < 1.2) {
        const p1 = timer / 1.2;
        const scale = 1.0 - (p1 * 0.75);
        const pulse = 1.0 + Math.sin(timer * 18) * 0.12;

        // Converging Energy Rings
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = Math.max(0, 1.0 - p1 * 0.5);
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(2, 38 * (1 - p1 * 0.8)), 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = secondaryColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(2, 22 * (1 - p1 * 0.6)), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Shrinking Dragon Silhouette in Element Light
        ctx.save();
        ctx.scale(scale * pulse, scale * pulse);
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.ellipse(0, 0, 18, 14, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = secondaryColor;
        ctx.beginPath();
        ctx.arc(0, -6, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Phase 2 (1.2s - 2.0s): Crystal Egg Formation & Shimmering
      else if (timer < 2.0) {
        const p2 = (timer - 1.2) / 0.8;
        const eggScale = Math.min(1.0, 0.3 + p2 * 0.7);
        const hoverY = Math.sin((timer - 1.2) * 6) * 4;

        ctx.save();
        ctx.translate(0, hoverY);
        ctx.scale(eggScale, eggScale);

        // Rotating Runic Circle
        ctx.save();
        ctx.rotate(timer * 2.5);
        ctx.strokeStyle = secondaryColor;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.7;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Radiant Outer Glow
        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 24);
        grad.addColorStop(0, color);
        grad.addColorStop(0.7, secondaryColor);
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();

        // Crystal Dragon Egg Body
        ctx.globalAlpha = 1.0;
        ctx.fillStyle = '#fdfbf7';
        ctx.beginPath();
        // Draw Egg geometry
        ctx.moveTo(0, -18);
        ctx.bezierCurveTo(12, -18, 14, 12, 0, 16);
        ctx.bezierCurveTo(-14, 12, -12, -18, 0, -18);
        ctx.fill();

        // Egg Shell Contour
        ctx.strokeStyle = '#7a583e';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Elemental Shell Pattern
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(0, 4, 8, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = secondaryColor;
        ctx.beginPath();
        ctx.arc(-2, -6, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(3, 8, 2.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
      // Phase 3 (2.0s - 2.6s): Egg Ascending and Poofing into Inventory Pocket
      else {
        const p3 = (timer - 2.0) / 0.6;
        const ascendY = -p3 * 45;
        const fadeAlpha = Math.max(0, 1.0 - p3);

        ctx.save();
        ctx.translate(0, ascendY);
        ctx.globalAlpha = fadeAlpha;

        // Egg Body floating
        ctx.fillStyle = '#fdfbf7';
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.bezierCurveTo(12, -18, 14, 12, 0, 16);
        ctx.bezierCurveTo(-14, 12, -12, -18, 0, -18);
        ctx.fill();

        ctx.strokeStyle = '#7a583e';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Burst Expansion Ring
        ctx.strokeStyle = secondaryColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 12 + p3 * 30, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
      }

      // Overhead Animal Island UI Badge: "✦ Retornando à forma de Ovo..."
      ctx.save();
      const badgeY = -36 - (timer > 2.0 ? (timer - 2.0) * 20 : 0);
      const text = `✦ ${dragon.name || 'Dragão'} voltou ao Ovo`;
      ctx.font = 'bold 10px Outfit, sans-serif';
      const textW = ctx.measureText(text).width;
      const pillW = textW + 18;
      const pillH = 18;

      ctx.fillStyle = '#fdfbf7';
      ctx.strokeStyle = '#7a583e';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-pillW / 2, badgeY - pillH / 2, pillW, pillH, 9);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#794f27';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 0, badgeY);
      ctx.restore();

      ctx.restore();
    }

    // Render Pokémon-style progressive-bite food chomp animation above active dragon
    if (this.activeFoodChomp && this.activeFoodChomp.biteStage < 3) {
      const ch = this.activeFoodChomp;
      const fxX = (this.mode === 'mounted' && typeof window !== 'undefined' && window.game?.player)
        ? window.game.player.x + 32 : this.x + 32;
      const fxY = (this.mode === 'mounted' && typeof window !== 'undefined' && window.game?.player)
        ? window.game.player.y - 16 : this.y - 16;
      const bounce = Math.sin(ch.timer * 18) * 3;
      const drawSize = 40;
      const left = fxX - drawSize / 2;
      const top = fxY - drawSize / 2 + bounce;

      ctx.save();
      // Clipping region with progressive circular bite marks taken out of the food!
      ctx.beginPath();
      ctx.rect(left - 2, top - 2, drawSize + 4, drawSize + 4);
      if (ch.biteStage >= 1) {
        // Bite 1: top-right circular bite removed (counter-clockwise for evenodd cutout)
        ctx.moveTo(left + drawSize * 0.85 + 15, top + drawSize * 0.25);
        ctx.arc(left + drawSize * 0.85, top + drawSize * 0.25, 16, 0, Math.PI * 2, true);
      }
      if (ch.biteStage >= 2) {
        // Bite 2: bottom-right & center-right circular bite removed
        ctx.moveTo(left + drawSize * 0.72 + 18, top + drawSize * 0.72);
        ctx.arc(left + drawSize * 0.72, top + drawSize * 0.72, 18, 0, Math.PI * 2, true);
      }
      ctx.clip('evenodd');

      if (ch.img && ch.img.complete && ch.img.naturalWidth > 0) {
        ctx.drawImage(ch.img, left, top, drawSize, drawSize);
      } else {
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#713c38';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(fxX, fxY + bounce, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

export function getDragonAvatarSvg(dragon, size = 32) {
  if (!dragon) return '';
  const stamp = dragonStampPath(dragon.id);
  if (stamp) {
    return `<img src="${stamp}" alt="" width="${size}" height="${size}" draggable="false" style="display: block; flex: none; pointer-events: none;" />`;
  }
  const body = dragon.color || '#38bdf8';
  const accent = dragon.secondaryColor || '#fef08a';
  return `
    <div style="width: ${size}px; height: ${size}px; border-radius: 50%; overflow: hidden; position: relative; display: flex; align-items: center; justify-content: center; background: ${body};">
      <svg viewBox="0 0 48 48" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" style="transform: scale(1.3) translateY(3%);">
        <!-- Horns -->
        <polygon points="14,16 7,2 19,13" fill="${accent}" stroke="#5c3c26" stroke-width="1.6" stroke-linejoin="round" />
        <polygon points="34,16 41,2 29,13" fill="${accent}" stroke="#5c3c26" stroke-width="1.6" stroke-linejoin="round" />
        <!-- Head Base -->
        <circle cx="24" cy="24" r="16" fill="${body}" stroke="#5c3c26" stroke-width="2" />
        <!-- Snout -->
        <ellipse cx="24" cy="28" rx="10" ry="7.5" fill="${accent}" stroke="#5c3c26" stroke-width="1.5" />
        <!-- Nostrils -->
        <circle cx="20.5" cy="28" r="1.3" fill="#5c3c26" />
        <circle cx="27.5" cy="28" r="1.3" fill="#5c3c26" />
        <!-- Eyes -->
        <circle cx="17.5" cy="20.5" r="3.8" fill="#0f172a" />
        <circle cx="30.5" cy="20.5" r="3.8" fill="#0f172a" />
        <!-- Catchlights -->
        <circle cx="16.2" cy="19.2" r="1.4" fill="#ffffff" />
        <circle cx="29.2" cy="19.2" r="1.4" fill="#ffffff" />
        <!-- Cheeks -->
        <circle cx="13" cy="27" r="2.5" fill="rgba(244, 114, 182, 0.65)" />
        <circle cx="35" cy="27" r="2.5" fill="rgba(244, 114, 182, 0.65)" />
      </svg>
    </div>
  `;
}

