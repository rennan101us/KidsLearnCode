/**
 * StoryNarrativeScript.js - Takuna (Ilha Lua)
 * Roteiro narrativo linear da campanha "Takuna e o Eclipse do Código Lunar":
 * - Prólogo de chegada à Ilha Lua
 * - Cenas narrativas nos marcos de cada Ato (Sylva, Ato 1, Cristais de Gelo/Magma/Trovão/Harmonia e Clímax de Astra)
 * - Saudações reativas dos 9 Mestres de acordo com o progresso da história
 * - Diálogos narrativos completos (introdução, conclusão e pós-missão) das 8 Side Quests dos Heróis
 */

export const HERO_POST_GAME_GREETINGS = {
  char_wolf_hunter_m: 'Quando a Lua voltou, ouvi os uivos chegarem à forja. Eram os nossos, celebrando você e Astra!',
  char_wolf_hunter_f: 'Hoje as trilhas brilham até a praça. Quem vier da floresta vai saber onde comemoramos a sua vitória.',
  char_bat_vampire_m: 'O gelo devolveu cada estrela ao céu. Nunca vi uma noite tão bonita quanto a que você nos devolveu.',
  char_bat_vampire_f: 'Pingo acendeu a primeira lanterna. Guardamos as outras para receber quem cruzar o mar em paz.',
  char_eagle_archer_m: 'O primeiro voo depois da tempestade foi tão calmo que ouvi a festa na areia lá de cima!',
  char_eagle_archer_f: 'Vi a outra Astra rasgar as últimas nuvens. Da próxima vez, vamos cruzar esse céu aberto juntos.',
  char_cat_mage_m: 'A constelação que o Eclipse escondeu voltou. Desenhei seu caminho entre as estrelas para lembrar desta noite.',
  char_cat_witch_f: 'A cada vez que o luar bate na velha bússola, lembro de como você levou todos nós de volta para casa.'
};

export function getStoryBeatDialogue(beatId, playerName = 'Aventureiro') {
  const hero = (playerName && String(playerName).trim()) || 'Aventureiro';

  const BEATS = {
    prologue_eclipse: {
      id: 'prologue_eclipse',
      speakerId: 'npc_alligator_ferryman',
      speakerName: 'Barnabé — Guia do Baleio',
      pages: [
        `Ei, ${hero}! Você finalmente acordou! Por um instante achei que o mar tinha levado todos nós…`,
        'Ainda bem que o velho Baleio estava por perto. Ele nos trouxe até este cais. Boas-vindas à Ilha Lua!',
        'Olhe o que encontrei entre os destroços do barco que afundou: esta bússola de latão! Talvez pertença a alguém da tripulação — fique com ela para se guiar pelas ilhas e procure o dono dela quando puder.',
        'O Eclipse de Código desequilibrou os quatro Cristais Elementais. Os dragões estão agitados, e Astra adormeceu no altar ao norte.',
        'Procure Bambu na praça para aprender seus primeiros feitiços em Lua. Depois, Mestre Casco vai ajudar você a despertar seu primeiro dragão!'
      ],
      buttonLabel: 'Começar minha jornada!'
    },

    kreka_epilogue_arrival: {
      id: 'kreka_epilogue_arrival',
      speakerId: 'npc_alligator_ferryman',
      speakerName: 'Barnabé — Guia do Baleio',
      pages: [
        `${hero}! Lembra da primeira vez que o Baleio trouxe você a este cais? Hoje ele voltou cantando. Fazia tempo que eu não ouvia aquele canto.`,
        'O pessoal viu a Lua voltar. Da Glacial à Tempestuosa, já tem gente de olho no mar, esperando pra agradecer a você e à Astra.',
        'As lanternas do cais vão ficar acesas em sua homenagem. Quando quiser rever a festa, é só voltar aos oito pilares, Guardião da Lua Plena!'
      ],
      buttonLabel: 'Continuar no Pós-Jogo'
    },

    beat_sylva_awakened: {
      id: 'beat_sylva_awakened',
      speakerId: 'npc_turtle_elder',
      speakerName: 'Mestre Casco — Guardião Ancestral',
      pages: [
        `Incrível, ${hero}! O calor do seu código Lua despertou Sylva, a Guardiã da Floresta — seu primeiro dragão companheiro!`,
        'Com um dragão ao seu lado, você já pode explorar a Ilha Lua, usar habilidades com [1] a [4] e montar com [F].',
        'Antes de zarpar para a Ilha Glacial, converse com Flora dos Brotos (para preparar Frutas Energéticas) e com Cromos (para inaugurar o Empório da vila)!'
      ],
      buttonLabel: 'Vamos nos preparar!'
    },

    beat_act1_ready: {
      id: 'beat_act1_ready',
      speakerId: 'npc_alligator_ferryman',
      speakerName: 'Barnabé — Guia do Baleio',
      pages: [
        `Ora, ora, ${hero}! Você já tem Mochila, Bancada, Frutas Energéticas, Loja aberta e Sylva ao seu lado!`,
        'A nevasca do Eclipse já permite nossa travessia com o Baleio até a Ilha Glacial. As viagens oceânicas e o modo Jogar com Amigos (Co-op) estão oficialmente liberados!',
        'Me procure no cais leste com 30 moedas quando quiser embarcar. Pingo dos Icebergs está esperando por você nas terras geladas!'
      ],
      buttonLabel: 'Rumo à Ilha Glacial!'
    },

    beat_crystal_ice: {
      id: 'beat_crystal_ice',
      speakerId: 'npc_penguin_angler',
      speakerName: 'Pingo dos Icebergs — Guia Glacial',
      pages: [
        `SPLASH! Você conseguiu acalmar Glacius e restaurou o Cristal de Gelo (1/4), ${hero}!`,
        'A tempestade de neve recuou e o Baleio dos Mares abriu passagem para a próxima ilha do arquipélago.',
        'Volte ao Barnabé no cais: a rota para a Ilha Vulcânica (50 moedas) está liberada! Brutus da Bigorna e Dr. Arquimedes precisam da sua ajuda perto da caldeira de magma.'
      ],
      buttonLabel: 'Seguir para a Ilha Vulcânica!'
    },

    beat_crystal_magma: {
      id: 'beat_crystal_magma',
      speakerId: 'npc_owl_professor',
      speakerName: 'Dr. Arquimedes — Grão-Mestre da Academia',
      pages: [
        `Extraordinário, ${hero}! Ignis recuperou a serenidade e o Cristal de Magma (2/4) voltou a pulsar em harmonia!`,
        'Sinto o código antigo do arquipélago se realinhando. O Baleio liberou a rota marítima para leste: a Ilha Tempestuosa.',
        'Fale com Barnabé no cais (75 moedas) para encontrar Kai, o Tubarão das Ondas, energizar o Farol Principal e acalmar Volt!'
      ],
      buttonLabel: 'Rumo à Ilha Tempestuosa!'
    },

    beat_crystal_thunder: {
      id: 'beat_crystal_thunder',
      speakerId: 'npc_shark_surfer',
      speakerName: 'Kai — Mestre da Tempestade',
      pages: [
        `WOOHOO! Você dominou os raios, acalmou Volt e restaurou o Cristal do Trovão (3/4), ${hero}!`,
        'Antes de zarpar, fique com a minha Lanterna! Eu vim todo preparado para a Ilha Tempestuosa com ela, mas o magnetismo daqui atrapalha a bateria e ela fica inútil nesta ilha — nas outras ilhas e cavernas ela vai iluminar tudo para você!',
        'Olhe para o horizonte: a energia dos três cristais elementais ecoou até a Ilha Lua e despertou Terran, o Guardião da Rocha!',
        'Retorne à Ilha Lua com o Baleio, enfrente Terran em um Duelo de Sintonia para conquistar o 4º Cristal e suba até o Altar da Lua!'
      ],
      buttonLabel: 'Voltar para a Ilha Lua!'
    },

    beat_crystal_harmony: {
      id: 'beat_crystal_harmony',
      speakerId: 'npc_turtle_elder',
      speakerName: 'Mestre Casco — Guardião Ancestral',
      pages: [
        `O Cristal da Harmonia (4/4) finalmente brilha em suas mãos, ${hero}!`,
        'Todos os quatro cristais do Arquipélago Lunar foram restaurados. As nuvens do Eclipse já começam a se abrir diante do brilho da Lua.',
        'Suba até o Altar da Lua no norte da Ilha Lua, encaixe os 4 Cristais nos pedestais e execute o Script Mestre da Lua Plena para despertar Astra!'
      ],
      buttonLabel: 'Ir ao Altar da Lua!'
    },

    beat_takuna_climax: {
      id: 'beat_takuna_climax',
      speakerId: 'dragon_mythic_lua',
      speakerName: 'Astra — Guardiã da Lua',
      portraitUrl: 'assets/Dragon/stamps/dragon_mythic_lua.svg',
      pages: [
        `Por incontáveis luas eu aguardei o escolhido capaz de despertar o Código Ancestral... Obrigada, ${hero}! Você finalmente quebrou o selo que me prendia!`,
        `Sinto o brilho dos quatro cristais atravessando as sombras... A casca do Eclipse está se partindo... Finalmente, estou livre!`,
        `Olhe para os céus, ${hero}: as antigas lendas sussurravam o nome "Takuna" com medo, mas Takuna sempre fui eu — Astra, a guardiã da Lua Plena.`,
        `O verdadeiro culpado por toda a escuridão e pelos problemas nas ilhas é Kreka, o Kraken das Profundezas! Ele dominou o mar, ergueu o Eclipse sombrio e me selou neste altar para que ninguém pudesse detê-lo.`,
        `Agora estou livre, mas não conseguirei derrotar Kreka sozinha. Preciso da sua coragem e da sua sabedoria, ${hero}, para libertarmos os mares de uma vez por todas!`,
        `Mas antes de voarmos juntos contra o terror dos oceanos, preciso testar a sua força. Prepare o seu dragão, ${hero} — mostre-me que você está pronto para enfrentar Kreka!`
      ],
      hatchAfterPageIndex: 1,
      buttonLabel: 'Aceitar o Teste de Astra!'
    },

    astra_trial_rematch: {
      id: 'astra_trial_rematch',
      speakerId: 'dragon_mythic_lua',
      speakerName: 'Astra — Guardiã da Lua',
      portraitUrl: 'assets/Dragon/stamps/dragon_mythic_lua.svg',
      pages: [
        `Você retornou, ${hero}! A força de Kreka cresce sob as ondas, e eu continuo aguardando aqui até que você prove estar pronto(a) para a batalha final.`,
        `Quer testar sua força contra mim novamente?`
      ]
    },

    astra_trial_victory: {
      id: 'astra_trial_victory',
      speakerId: 'dragon_mythic_lua',
      speakerName: 'Astra — Guardiã da Lua',
      portraitUrl: 'assets/Dragon/stamps/dragon_mythic_lua.svg',
      pages: [
        `Incrível, ${hero}! Sua coragem, agilidade e sintonia com seus dragões brilham mais forte do que a própria Lua Plena!`,
        `Eu reconheço a sua bravura. Não há mais dúvida: você é o verdadeiro escolhido das ilhas.`,
        `A partir deste instante, eu me junto a você! Voe comigo até os oito pilares ao norte da Ilha Lua — juntos, vamos derrotar Kreka e devolver a paz ao Arquipélago Lunar!`
      ],
      buttonLabel: 'Receber Astra na Equipe!'
    }
  };

  return BEATS[beatId] || null;
}

/**
 * Retorna uma saudação reativa ao momento atual da campanha para cada um dos 9 Mestres.
 */
export function getReactiveMasterGreeting(npcId, storyManager = null, blocklySystem = null) {
  if (!storyManager) return null;

  const crystals = storyManager.collectedCrystals?.size || 0;
  const astraAwakened = Boolean(storyManager.astraAwakened);
  const act1Ready = storyManager.isAct1Ready?.(blocklySystem)?.ready;

  if (astraAwakened && !storyManager.krekaDefeated) {
    return 'Takuna é Astra! Kreka ainda ronda o arquipélago! Voe com Astra até os oito pilares ao norte da Ilha Lua para enfrentar o kraken.';
  }
  if (astraAwakened) {
    const postGame = {
      npc_monkey_builder: 'A Lua Plena voltou a brilhar! Com o Eclipse encerrado, vamos construir a vila mais incrível que a Ilha Lua já viu!',
      npc_turtle_elder: 'Ver Astra voando ao seu lado aquece meu velho casco! O Arquipélago Lunar está em paz graças à sua maestria em Lua.',
      npc_rabbit_farmer: 'As flores abriram todas ao mesmo tempo sob a Lua Plena! Que alegria celebrar essa vitória com você!',
      npc_chameleon_magician: 'As cores da ilha nunca brilharam tanto! O Empório está sempre aberto para o Guardião da Lua Plena!',
      npc_alligator_ferryman: 'Águas calmas em todo o arquipélago! Para qual ilha vamos navegar hoje, grande capitão?',
      npc_penguin_angler: 'Os icebergs refletem a luz da Lua Plena! Você sempre será herói aqui na Ilha Glacial!',
      npc_bull_blacksmith: 'A forja vulcânica nunca trabalhou em tanta harmonia! Excelente trabalho acalmando o arquipélago!',
      npc_owl_professor: 'Os registros da Academia foram reescritos hoje! Jamais esqueceremos como você revelou a inocência de Takuna e afastou o Eclipse de Kreka com a lógica Lua!',
      npc_shark_surfer: 'Céu limpo e ventos perfeitos na Ilha Tempestuosa! Manda ver, Guardião da Lua!'
    };
    return postGame[npcId] || null;
  }

  if (crystals >= 3 && !storyManager.hasCrystal('crystal_code_harmony')) {
    const terranPhase = {
      npc_monkey_builder: 'Você sentiu o chão tremer? Com 3 Cristais restaurados, Terran despertou aqui na Ilha Lua!',
      npc_turtle_elder: 'Terran despertou na Ilha Lua com o chamado dos três cristais! Acalme-o para conquistar o Cristal da Harmonia e despertar Astra!',
      npc_alligator_ferryman: 'Três cristais já brilham na sua mochila! Falta só o Terran aqui na Ilha Lua para encerrarmos o Eclipse de Takuna!'
    };
    if (terranPhase[npcId]) return terranPhase[npcId];
  }

  if (crystals >= 1 && crystals < 3) {
    const midJourney = {
      npc_monkey_builder: `Já ouvi falar da sua coragem nas ilhas elementais (${crystals}/4 Cristais)! Sempre que quiser novas mobílias, conte comigo!`,
      npc_turtle_elder: `Os cristais já começam a ressoar no Altar da Lua (${crystals}/4). Continue fortalecendo sua equipe de dragões!`,
      npc_rabbit_farmer: `Com ${crystals} Cristal(is) restaurado(s), até os brotos da horta estão crescendo mais felizes!`,
      npc_chameleon_magician: `As cores estão voltando ao arquipélago (${crystals}/4 Cristais)! Precisa de novos trajes no Empório antes da próxima ilha?`,
      npc_alligator_ferryman: `O Baleio está pronto no cais! Com ${crystals}/4 Cristais restaurados, o mar já se abriu para novas rotas!`
    };
    if (midJourney[npcId]) return midJourney[npcId];
  }

  if (act1Ready && npcId === 'npc_alligator_ferryman') {
    return 'Tudo pronto na Ilha Lua! Já podemos zarpar para a Ilha Glacial onde Pingo aguarda — ou praticar mais projetos aqui no canal!';
  }

  return null;
}

/**
 * Diálogos narrativos completos para as 8 Side Quests dos Heróis Secundários (Dia e Noite).
 */
export const HERO_SIDE_QUEST_DIALOGUES = {
  sq_ragnar_volcanic_ore: {
    intro: [
      'Saudações! O Eclipse deixou os veios de ferro agitados pelas colinas e cavernas.',
      'Missão — "Veios da Forja Antiga": Reúna 3 Minérios de Ferro usando seu dragão e volte para me mostrar. Eu te entrego minha Bússola de Obsidiana!'
    ],
    complete: [
      'Excelente minério! Você e seu dragão formam uma dupla digna dos antigos caçadores de Takuna.',
      'Como prometido, fique com +120 Moedas e a Bússola de Obsidiana!'
    ],
    after: 'Com essa Bússola de Obsidiana, nenhum caminho oculto escapará de você. Quer testar sua equipe num duelo?'
  },
  sq_lyra_wild_tracks: {
    intro: [
      'Shhh... escute a floresta! As árvores estão crescendo rápido demais por causa da energia do Eclipse.',
      'Missão — "Trilhas da Floresta": Colete 4 Toras de Madeira usando seu dragão para limpar as trilhas. Tenho Frutas Energéticas como recompensa!'
    ],
    complete: [
      'Trilhas limpas e madeira de primeira! A floresta agradece pela sua ajuda.',
      'Receba +100 Moedas e 2 Frutas Energéticas para revigorar seus dragões!'
    ],
    after: 'As trilhas estão seguras agora. Que tal um duelo amigável para manter os reflexos afiados?'
  },
  sq_zephyr_sky_winds: {
    intro: [
      'Dos penhascos da tempestade eu observo as correntes de ar mudarem sob a sombra de Takuna.',
      'Missão — "Asas da Tempestade": Traga pelo menos 1 dragão voador em sua equipe para provar que você já domina os céus!'
    ],
    complete: [
      'Magnífico! Ver um dragão alado ao seu lado me dá esperança de que o céu voltará a brilhar.',
      'Aceite +140 Moedas e 1 Essência Celestial dos ventos!'
    ],
    after: 'Os ventos sopram a seu favor! Quer ver quem é mais rápido na arena?'
  },
  sq_astra_archer_beacon: {
    intro: [
      'Com o Eclipse escurecendo o horizonte, nossos batedores precisam de pontos de luz confiáveis na vila.',
      'Missão — "Sinalizador do Horizonte": Aprenda a receita do Poste de Iluminação Medieval com Kai, o Tubarão das Ondas!'
    ],
    complete: [
      'Perfeito! Agora nossos caminhos noturnos ficarão iluminados mesmo sob a sombra do Eclipse.',
      'Tome +110 Moedas e 1 Pérola Azul como agradecimento!'
    ],
    after: 'A luz dos postes alcança até o topo das falésias. Vamos praticar pontaria num duelo?'
  },
  sq_vlad_ice_cave: {
    intro: [
      'A noite revela segredos sob o gelo... O Cristal de Gelo na Ilha Glacial está congelando as correntes antigas.',
      'Missão — "Segredos Sob o Gelo": Restaure o Cristal de Gelo na Ilha Glacial e retorne sob o luar!'
    ],
    complete: [
      'Impressionante... Senti o frio sombrio da Ilha Glacial se acalmar daqui.',
      'Você mereceu +130 Moedas e 1 Aquecedor Portátil de Metal!'
    ],
    after: 'O gelo agora repousa em silêncio. Deseja testar seu dragão contra as sombras?'
  },
  sq_carmilla_shadow_loot: {
    intro: [
      'As marés noturnas escondem pérolas raras que brilham com a memória da Lua Plena.',
      'Missão — "Tesouro do Abismo": Conquiste 1 Pérola Azul nos mares do arquipélago e venha me mostrar à noite!'
    ],
    complete: [
      'Que brilho puro! Essa Pérola Azul carrega o reflexo da Lua antes do Eclipse de Takuna.',
      'Fique com +160 Moedas e 1 Essência Celestial!'
    ],
    after: 'A noite está serena. Aceita um duelo elegante sob o luar?'
  },
  sq_merlin_lunar_stars: {
    intro: [
      'As constelações formam algoritmos antigos no céu... Só quem estuda o Código Lua consegue lê-los.',
      'Missão — "Estudioso das Constelações": Conclua pelo menos 5 lições no Estúdio de Código Lua e volte para conversar comigo!'
    ],
    complete: [
      'Brilhante! Sua mente já compreende a lógica que sustenta o Arquipélago Lunar.',
      'Receba +150 Moedas e 1 Essência Celestial dos astros!'
    ],
    after: 'Seu domínio do código cresce a cada noite! Que tal um duelo estratégico?'
  },
  sq_luna_eclipse_lore: {
    intro: [
      'Hihi! Você conhece a antiga Lenda de Takuna nas pinturas rupestres? Todos dizem que o Dragão Lunar engoliu a Lua, mas eu sempre senti que faltava um pedaço escondido naquela pedra...',
      'Missão — "Lenda de Takuna": Restaure pelo menos 2 Cristais de Código do arquipélago e eu lhe entregarei o Manto Lunar de Astra!'
    ],
    complete: [
      'Uau!! Os cristais já estão cantando em harmonia! Astra com certeza está ouvindo no Altar da Lua!',
      'Aqui está sua recompensa especial: +200 Moedas e o exclusivo Manto Lunar de Astra no seu guarda-roupa!'
    ],
    after: 'O Manto Lunar combina perfeitamente com você! Quer duelar sob as estrelas?'
  }
};
