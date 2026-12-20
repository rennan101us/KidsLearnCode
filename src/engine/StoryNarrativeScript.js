import { siblingOf } from './StoryHeroes.js';
/**
 * StoryNarrativeScript.js - Takuna (Ilha Lua)
 * Roteiro narrativo da campanha "Takuna e o Eclipse do Código Lunar":
 * - Descoberta gradual da lore ao longo dos Atos (sem exposition dump no prólogo)
 * - Vozes autorais para cada um dos 9 Mestres, 8 Heróis Secundários e Astra
 * - Diálogos 100% diegéticos (sem rótulos de sistema, números de missão ou descrições óbvias)
 */

export const HERO_POST_GAME_GREETINGS = {
  char_wolf_hunter_m: 'Quando a Lua voltou, a mata inteira respondeu com um uivo só. Bom trabalho, companheiro.',
  char_wolf_hunter_f: 'As trilhas estão brilhando até a praça hoje. Até os brotos parecem mais tranquilos.',
  char_bat_vampire_m: 'O gelo devolveu cada estrela ao céu... Fazia eras que a noite não ficava tão silenciosa.',
  char_bat_vampire_f: 'A primeira lanterna já brilha no cais. Esta noite merece ser lembrada em verso.',
  char_eagle_archer_m: 'O primeiro voo depois da tempestade foi absurdo de limpo! Dava pra ouvir a festa lá de cima.',
  char_eagle_archer_f: 'Vi a Astra cortar as últimas nuvens. Na próxima, quero cruzar esse céu aberto com você.',
  char_cat_mage_m: 'A constelação desaparecida voltou pro lugar exato! Já anotei seu trajeto no meu mapa estelar.',
  char_cat_witch_f: 'Pelo brilho da Lua Plena! Toda vez que o luar toca aquela bússola, meu coração dispara lembrando da sua vitória!'
};

export function getStoryBeatDialogue(beatId, playerName = 'Aventureiro', storyHero = null) {
  const hero = (playerName && String(playerName).trim()) || 'Aventureiro';

  const sibling = siblingOf(storyHero);
  const BEATS = {
    prologue_name: {
      id: 'prologue_name',
      speakerId: 'npc_alligator_ferryman',
      speakerName: 'Barnabé — Guia do Baleio',
      pages: [
        'Ei, finalmente acordou! O velho Baleio encontrou você entre os destroços do barco.',
        'Seja bem-vindo à Ilha Lua! Mas me diga, como você se chama?'
      ],
      buttonLabel: 'Preencher passaporte'
    },
    prologue_sibling: {
      id: 'prologue_sibling', speakerName: hero,
      pages: [`${storyHero === 'misty' ? 'Meu' : 'Minha'} ${sibling.relation} caiu na água comigo! Você sabe onde ${storyHero === 'misty' ? 'ele' : 'ela'} está? Está bem?`],
      buttonLabel: 'Continuar'
    },
    prologue_eclipse: {
      id: 'prologue_eclipse',
      speakerId: 'npc_alligator_ferryman',
      speakerName: 'Barnabé — Guia do Baleio',
      pages: [
        ...(storyHero ? [
          'Todos os sobreviventes que conseguimos resgatar estão aqui na Ilha Lua. Mas as correntes podem ter levado outras pessoas para longe daqui.',
          `Não perca a esperança, ${hero}. Talvez alguém nas outras ilhas tenha notícias de ${sibling.article}.`
        ] : [
          `Ei, ${hero}! Acordou, finalmente! Por um segundo achei que o mar ia levar a gente embora.`,
          'Sorte que o velho Baleio passou por perto e encostou você aqui no cais. Seja bem-vindo à Ilha Lua.'
        ]),
        'Olha o que eu achei no meio dos destroços do barco: uma bússola mágica! Ela ajuda o portador a encontrar seu destino, então fica com ela — vai te guiar pela Ilha Lua.',
        'Agora encontra o Bambu na praça central. Ele te ajuda a se ajeitar na ilha — e a bússola mágica vai te mostrar o caminho.'
      ],
      buttonLabel: 'Entendido!'
    },

    kreka_epilogue_arrival: {
      id: 'kreka_epilogue_arrival',
      speakerId: 'npc_alligator_ferryman',
      speakerName: 'Barnabé — Guia do Baleio',
      pages: [
        `${hero}! Lembra do dia em que o Baleio te trouxe molhado pra este cais? Pois hoje ele voltou cantando. Fazia anos que eu não ouvia aquele som.`,
        'O pessoal das outras ilhas já viu a Lua voltar. Da Glacial até a Tempestuosa, tem gente no cais só esperando pra agradecer a você e à Astra.',
        'As lanternas aqui vão ficar acesas por sua causa. Quando quiser rever o mar em paz, é só dar um pulo lá nos oito pilares.'
      ],
      buttonLabel: 'Continuar no Pós-Jogo'
    },

    beat_sylva_awakened: {
      id: 'beat_sylva_awakened',
      speakerId: 'npc_turtle_elder',
      speakerName: 'Mestre Casco — Guardião Ancestral',
      pages: [
        `Respira fundo, ${hero}... Sente isso? O calor manso do seu código acordou Sylva, a guardiã da mata.`,
        'Ela escolheu caminhar com você. Cuide bem dela, que a floresta sempre devolve o que a gente oferece.',
        'Fazia muito tempo que a ilha não sentia um despertar assim. Os ventos andam inquietos, e os dragões mais antigos estão agitados sem motivo aparente...',
        'Tome este mapa antigo da ilha e do arquipélago — guardei por anos para quem despertasse um guardião. Ele vai te ajudar a enxergar cada trilha e cada ilha no horizonte.',
        ...(storyHero ? [`Com o mapa, você poderá procurar pistas de ${sibling.article} nas outras ilhas quando as rotas abrirem.`] : []),
        'Antes de olhar pro mar aberto, passa lá na Flora pra preparar umas frutas boas e conversa com o Cromos na praça. A gente vai passo por passo.'
      ],
      buttonLabel: 'Vamos nos preparar!'
    },

    beat_act1_ready: {
      id: 'beat_act1_ready',
      speakerId: 'npc_alligator_ferryman',
      speakerName: 'Barnabé — Guia do Baleio',
      pages: [
        `Olha só pra você, ${hero}! Vila arrumada, mochila pronta e um dragão do lado. Agora sim tem cara de quem aguenta mar aberto.`,
        'A nevasca lá pros lados da Ilha Glacial deu uma trégua. O pessoal de lá anda dizendo que tem algo estranho mexendo com o gelo.',
        ...(storyHero ? [`Pergunte ao Pingo pelas correntes do naufrágio. Se algum barco passou por lá, ele deve saber algo sobre ${sibling.article}.`] : []),
        'Quando quiser subir no Baleio, me chama no cais leste. O Pingo já está de olho no horizonte esperando por você.'
      ],
      buttonLabel: 'Rumo à Ilha Glacial!'
    },

    beat_crystal_ice: {
      id: 'beat_crystal_ice',
      speakerId: 'npc_penguin_angler',
      speakerName: 'Pingo dos Icebergs — Guia Glacial',
      pages: [
        `UHUUL! Você acalmou o Glacius, ${hero}! O gelo parou de tremer na mesma hora!`,
        'Ei, olha o que apareceu quando ele sossegou... um Cristal de Gelo! Eu achava que essas pedras brilhantes eram só história de pescador!',
        ...(storyHero ? ['Encontrei tábuas do barco no gelo, mas as correntes seguiram muito além da costa. Mostre essa informação ao Arquimedes.'] : []),
        'A nevasca até abriu caminho pro Baleio! Corre lá falar com o Barnabé: a Ilha Vulcânica tá liberada, e o Dr. Arquimedes vai cair pra trás quando souber desse cristal!'
      ],
      buttonLabel: 'Seguir para a Ilha Vulcânica!'
    },

    beat_crystal_magma: {
      id: 'beat_crystal_magma',
      speakerId: 'npc_owl_professor',
      speakerName: 'Dr. Arquimedes — Grão-Mestre da Academia',
      pages: [
        `Fascinante, ${hero}! Simplesmente extraordinário! Ignis recuperou a estabilidade e o Cristal de Magma voltou a ressoar.`,
        'Com dois cristais em sintonia, minha hipótese se confirma: estamos diante dos quatro selos antigos do arquipélago, mencionados na velha crônica do Eclipse de Takuna.',
        ...(storyHero ? ['As correntes do Eclipse empurraram destroços muito além das quatro ilhas. Kai conhece melhor esses ventos e talvez possa orientar a busca.'] : []),
        'A alteração térmica já abriu a rota marítima a leste. Retorne a Barnabé e siga para a Ilha Tempestuosa — Kai está próximo ao farol e precisará da sua precisão.'
      ],
      buttonLabel: 'Rumo à Ilha Tempestuosa!'
    },

    beat_crystal_thunder: {
      id: 'beat_crystal_thunder',
      speakerId: 'npc_shark_surfer',
      speakerName: 'Kai — Mestre da Tempestade',
      pages: [
        `AÍ SIM, FERA! Mandou bem demais! O Volt sossegou e o Cristal do Trovão já tá na sua mão, ${hero}!`,
        'Antes de zarpar, fica com a minha lanterna. Vim todo equipado pra cá, mas a estática dessa ilha deixa ela maluca — nas cavernas e no escuro das outras ilhas ela salva demais.',
        'Ô, olha lá pro horizonte... Os três cristais deram um baita eco até a Ilha Lua. Senti o chão vibrar daqui — o Terran acordou!',
        ...(storyHero ? [`Ouvi relatos de destroços seguindo rumo a mares distantes. Não sabemos onde ${sibling.article} está, mas não desista!`] : []),
        'Partiu pegar carona no Baleio de volta pra casa! Se você acalmar o Terran, o quarto cristal é seu.'
      ],
      buttonLabel: 'Voltar para a Ilha Lua!'
    },

    beat_crystal_harmony: {
      id: 'beat_crystal_harmony',
      speakerId: 'npc_turtle_elder',
      speakerName: 'Mestre Casco — Guardião Ancestral',
      pages: [
        `Os quatro cristais voltaram a respirar juntos nas suas mãos, ${hero}. Até a terra sob nossos pés ficou mais leve.`,
        'Olha pro céu... As nuvens pesadas desse Eclipse estão finalmente se abrindo pra Lua.',
        'Suba com calma até o altar ao norte da ilha. Coloque os quatro cristais nos pedestais e deixe seu código chamar o que dorme lá em cima.'
      ],
      buttonLabel: 'Ir ao Altar da Lua!'
    },

    beat_takuna_climax: {
      id: 'beat_takuna_climax',
      speakerId: 'dragon_mythic_lua',
      speakerName: 'Astra — Guardiã da Lua',
      portraitUrl: 'assets/Dragon/stamps/dragon_mythic_lua.svg',
      pages: [
        `Por incontáveis luas eu esperei por alguém capaz de ouvir o Código Ancestral... Obrigada, ${hero}. Você quebrou o selo que me prendia.`,
        `O brilho dos quatro cristais atravessou a sombra... A casca do Eclipse está cedendo. Finalmente estou livre.`,
        `As histórias antigas sussurravam o nome "Takuna" com medo, ${hero}, mas Takuna sempre fui eu — Astra, a guardiã da Lua Plena.`,
        `Quem trouxe a escuridão e agitou os mares foi Kreka, o Kraken das Profundezas. Ele ergueu o Eclipse e me selou neste altar para que ninguém cruzasse o oceano contra ele.`,
        ...(storyHero ? [`As ondas de Kreka espalharam o barco por águas distantes. Precisamos acalmar o oceano para que notícias de ${sibling.article} possam chegar até você.`] : []),
        `Agora estou desperta, mas não posso enfrentar Kreka sozinha. Preciso da sua coragem e da sua sintonia, ${hero}, para devolvermos a calma às águas.`,
        `Antes de voarmos juntos contra ele, preciso sentir a sua força de perto. Chame seu dragão — mostre que estamos prontos.`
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
        `Você voltou, ${hero}. Sinto Kreka se movendo sob as ondas, e continuo aqui esperando o momento em que você estiver pronto.`,
        'Quer testar sua sintonia comigo mais uma vez?'
      ]
    },

    astra_trial_victory: {
      id: 'astra_trial_victory',
      speakerId: 'dragon_mythic_lua',
      speakerName: 'Astra — Guardiã da Lua',
      portraitUrl: 'assets/Dragon/stamps/dragon_mythic_lua.svg',
      pages: [
        `Incrível, ${hero}. Sua calma e a confiança dos seus dragões brilham mais forte do que a própria Lua Plena.`,
        'Não há mais dúvida: você é quem o arquipélago esperava.',
        'Eu vou com você. Voe comigo até os oito pilares ao norte da ilha — juntos vamos encerrar o reinado de Kreka.'
      ],
      buttonLabel: 'Receber Astra na Equipe!'
    }
  };

  return BEATS[beatId] || null;
}

/** One personal-search clue per mentor or explorer, alongside their regular lessons. */
export function getSiblingSearchDialogue(npcId, storyManager) {
  if (!storyManager?.storyHero || storyManager.krekaDefeated) return null;
  const sibling = siblingOf(storyManager.storyHero);
  const clues = {
    npc_monkey_builder: `Barnabé me contou sobre ${sibling.article}. Vamos organizar um cantinho seguro para você e preparar sua próxima viagem.`,
    npc_rabbit_farmer: 'Uma viagem pelo arquipélago exige provisões. Aprenda a cultivar frutas comigo e leve algumas quando partir.',
    npc_chameleon_magician: 'Se vai procurar por alguém nas outras ilhas, escolha roupas adequadas ao clima. Quero que volte em segurança!',
    npc_alligator_ferryman: `Sempre que o Baleio voltar de uma viagem, vou perguntar pela pessoa que você procura. Não perca a esperança, ${sibling.name} pode estar em outra ilha.`,
    npc_turtle_elder: 'Os dragões sentem mudanças no mar e na Lua. Aprenda a caminhar ao lado deles e encontrará caminhos que ainda estão fechados.',
    npc_penguin_angler: 'Encontrei pedaços de madeira trazidos pelas correntes. As águas deste arquipélago podem levar um barco muito longe.',
    npc_bull_blacksmith: 'Exploradores viram destroços na costa. Se quer investigar, prepare ferramentas firmes para atravessar essas terras.',
    npc_owl_professor: 'Os mapas antigos mostram correntes que mudaram com o Eclipse. Vou investigar como elas se relacionam com os cristais.',
    npc_shark_surfer: 'Os ventos fortes levam objetos para além do horizonte. Quando a tempestade passar, será mais fácil descobrir de onde vieram.',
    char_wolf_hunter_m: 'Vou ficar de olho nas trilhas e nas praias enquanto patrulho a ilha. Se encontrar algo do barco, aviso você.',
    char_wolf_hunter_f: 'Às vezes uma pista fica escondida em um lugar que ninguém pensa em procurar. Continue explorando com cuidado.',
    char_bat_vampire_m: 'À noite, o vento traz sons curiosos da costa. Talvez as correntes antigas escondam alguma resposta.',
    char_bat_vampire_f: 'Há pequenas lembranças que o mar devolve às praias. Observe as águas quando estiver explorando.',
    char_eagle_archer_m: 'Lá do alto consigo enxergar as rotas entre as ilhas. O horizonte ainda guarda muito que a gente não conhece.',
    char_eagle_archer_f: 'Quando a névoa abrir, vou procurar sinais além do farol. As tempestades esconderam muitas rotas.',
    char_cat_mage_m: 'As constelações sempre apontam um rumo. Quem sabe elas nos ajudem a entender para onde as correntes levaram o barco?',
    char_cat_witch_f: 'Eu também estava naquele barco! Perdi a bússola e me separei dos outros. Talvez a Lua ainda guarde uma pista sobre quem desapareceu.'
  };
  return clues[npcId] || null;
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
    const preKreka = {
      npc_monkey_builder: 'Cara, então a Takuna era a Astra o tempo todo?! Vai lá nos oito pilares com ela e bota esse Kreka pra correr!',
      npc_turtle_elder: 'A verdade veio à tona como água limpa. Voe com Astra até os oito pilares ao norte e acalme o mar.',
      npc_rabbit_farmer: 'Ai, meu coração! Então Astra estava tentando nos proteger! Voe com ela até os oito pilares, querido, estamos torcendo por vocês!',
      npc_chameleon_magician: 'Que reviravolta digna de estreia de gala! Voe com Astra até os oito pilares e devolva o brilho ao céu!',
      npc_alligator_ferryman: 'Um kraken... Eu sabia que aquela maré tinha dedo de bicho grande. Sobe na Astra e segue pros oito pilares ao norte!',
      npc_penguin_angler: 'A Astra tá com você?! Uau! Vai lá nos oito pilares enfrentar o Kreka que eu tô torcendo daqui!',
      npc_bull_blacksmith: 'Hmph. Então o culpado era um kraken. Vá até os oito pilares com Astra e resolva isso.',
      npc_owl_professor: 'Uma descoberta histórica! Takuna era inocente. Siga com Astra até os oito pilares ao norte para neutralizar Kreka!',
      npc_shark_surfer: 'Sinistro demais, fera! A Astra no seu time?! Bora lá nos oito pilares quebrar a onda desse Kreka!'
    };
    return preKreka[npcId] || 'Voe com Astra até os oito pilares ao norte da ilha para enfrentar Kreka!';
  }

  if (astraAwakened) {
    const postGame = {
      npc_monkey_builder: 'A Lua Plena voltou com tudo! Bora levantar a vila mais caprichada que essa ilha já viu!',
      npc_turtle_elder: 'Ver Astra cortando o céu ao seu lado aquece meu velho casco. A ilha voltou a respirar em paz.',
      npc_rabbit_farmer: 'Todas as flores abriram ao mesmo tempo sob a Lua Plena! Que alegria celebrar esse dia com você!',
      npc_chameleon_magician: 'As cores da ilha nunca estiveram tão vibrantes! O Empório é sempre sua passarela, meu bem!',
      npc_alligator_ferryman: 'Mar de almirante no arquipélago inteiro! Pra qual ilha a gente vai hoje, capitão?',
      npc_penguin_angler: 'Os icebergs tão brilhando que nem espelho com a Lua Plena! Você virou lenda aqui no gelo!',
      npc_bull_blacksmith: 'A forja não treme mais. Bom trabalho lá fora.',
      npc_owl_professor: 'Os arquivos da Academia finalmente fazem sentido! Sua lógica reescreveu a história do arquipélago.',
      npc_shark_surfer: 'Céu limpo e onda perfeita na Ilha Tempestuosa! Mandou bem demais, fera!'
    };
    return postGame[npcId] || null;
  }

  if (crystals >= 3 && !storyManager.hasCrystal('crystal_code_harmony')) {
    const terranPhase = {
      npc_monkey_builder: 'Sentiu o chão dar aquela sacudida? Acho que o Terran acordou aqui na ilha!',
      npc_turtle_elder: 'Os três cristais chamaram a terra... Terran despertou aqui na Ilha Lua. Vá até ele com o coração firme.',
      npc_alligator_ferryman: 'Três cristais na bagagem e o chão já tá tremendo. Só falta acalmar o Terran por aqui.'
    };
    if (terranPhase[npcId]) return terranPhase[npcId];
  }

  if (crystals >= 1 && crystals < 3) {
    const midJourney = {
      npc_monkey_builder: 'Fiquei sabendo que você tá mandando bem nas outras ilhas! Se precisar mobiliar a vila, tô na área.',
      npc_turtle_elder: 'Sinto a terra respondendo aos poucos lá do alto do altar. Siga no seu ritmo, sem pressa.',
      npc_rabbit_farmer: 'Olha só, até os brotinhos da horta estão crescendo mais alegres depois das suas viagens!',
      npc_chameleon_magician: 'O ar da ilha já está ganhando mais cor! Passa no Empório se quiser renovar o visual antes da próxima ilha.',
      npc_alligator_ferryman: 'O Baleio tá descansado no cais. O mar tá abrindo novas rotas — é só chamar quando quiser zarpar.'
    };
    if (midJourney[npcId]) return midJourney[npcId];
  }

  if (act1Ready && npcId === 'npc_alligator_ferryman') {
    return 'Tudo ajeitado por aqui! Quando quiser pegar carona no Baleio até a Ilha Glacial, é só falar comigo.';
  }

  return null;
}

/**
 * Diálogos narrativos completos para as 8 Side Quests dos Heróis Secundários (Dia e Noite).
 * Sem rótulos de sistema ("Missão — ...") dentro das falas.
 */
export const HERO_SIDE_QUEST_DIALOGUES = {
  sq_ragnar_volcanic_ore: {
    intro: [
      'Saudações. Os veios de ferro nas colinas estão agitados nos últimos dias.',
      'Se conseguir reunir 3 minérios de ferro com seu dragão, traga para mim. Em troca, passo minha Bússola de Obsidiana adiante.'
    ],
    complete: [
      'Ferro de primeira. Você e seu dragão sabem mesmo trabalhar juntos.',
      'Palavra dada é palavra cumprida: fique com estas moedas e com a minha Bússola de Obsidiana.'
    ],
    after: 'Com essa bússola, nenhuma trilha escondida escapa de você. Quer testar sua equipe num duelo?'
  },
  sq_lyra_wild_tracks: {
    intro: [
      'Shhh... ouviu? As árvores estão crescendo rápido demais e fechando as trilhas da mata.',
      'Se puder recolher 4 toras de madeira com seu dragão para abrir passagem, eu separo umas frutas energéticas bem fresquinhas pra você.'
    ],
    complete: [
      'As trilhas voltaram a respirar! A floresta agradece, e eu também.',
      'Toma aqui umas moedas e duas frutas energéticas pra revigorar seus dragões.'
    ],
    after: 'A mata está bem mais calma agora. Topa um duelo amigável pra aquecer os reflexos?'
  },
  sq_zephyr_sky_winds: {
    intro: [
      'Lá de cima dos penhascos dá pra sentir o vento mudando de direção o tempo todo.',
      'Quero ver se você já encara as alturas: aparece aqui com um dragão voador na sua equipe que eu tenho uma coisa rara dos ventos pra te dar.'
    ],
    complete: [
      'Aí sim! Ver um dragão alado do seu lado dá até vontade de levantar voo agora mesmo!',
      'Toma aqui umas moedas e uma Essência Celestial que guardei das nuvens.'
    ],
    after: 'O vento tá soprando a seu favor hoje! Bora ver quem é mais rápido na arena?'
  },
  sq_astra_archer_beacon: {
    intro: [
      'As noites andam escuras demais perto das falésias. Precisamos de pontos de luz firmes na vila.',
      'Quando cruzar com o Kai lá na Ilha Tempestuosa, aprenda a fazer o Poste de Iluminação Medieval e venha me contar.'
    ],
    complete: [
      'Perfeito. Agora dá pra enxergar o horizonte inteiro mesmo no escuro.',
      'Fique com estas moedas e uma Pérola Azul pelo apoio.'
    ],
    after: 'A luz dos postes alcança o topo das rochas. Quer treinar precisão num duelo?'
  },
  sq_vlad_ice_cave: {
    intro: [
      'A noite sussurra coisas curiosas... Dizem que o frio lá da Ilha Glacial está congelando até as correntes antigas.',
      'Se um dia você acalmar o que dorme sob aquele gelo... volte aqui sob o luar. Tenho algo útil guardado.'
    ],
    complete: [
      'Interessante... Senti o vento gelado mudar de tom daqui mesmo.',
      'Você mereceu. Leve estas moedas e este aquecedor portátil — o frio não costuma perdoar.'
    ],
    after: 'O gelo finalmente repousa em silêncio... Deseja testar seu dragão contra as sombras?'
  },
  sq_carmilla_shadow_loot: {
    intro: [
      'As marés da meia-noite costumam esconder pérolas raras, com um brilho que lembra noites mais serenas.',
      'Se encontrar uma Pérola Azul pelo arquipélago, traga para que eu possa vê-la sob o luar. Saberei retribuir.'
    ],
    complete: [
      'Que reflexo puro... Parece guardar um pedaço da Lua antes de toda essa sombra.',
      'Aceite estas moedas e uma Essência Celestial como agradecimento.'
    ],
    after: 'A noite está elegante hoje. Aceita um duelo sereno sob o luar?'
  },
  sq_merlin_lunar_stars: {
    intro: [
      'Psiu! Já reparou que as estrelas formam padrões iguais aos do Código Lua? Quase derrubei minha luneta quando percebi!',
      'Pratique pelo menos 5 lições no Estúdio e volta aqui pra gente conversar — quero testar uma teoria com você!'
    ],
    complete: [
      'Brilhante! Exatamente como eu suspeitava — sua mente já lê o ritmo das constelações!',
      'Toma aqui umas moedas e uma Essência Celestial que colhi no observatório!'
    ],
    after: 'Sua lógica está ficando afiada! Que tal um duelo estratégico sob as estrelas?'
  },
  sq_luna_eclipse_lore: {
    intro: [
      'Pelo brilho das estrelas! Você já ouviu os sussurros sobre a antiga Lenda de Takuna? Todo mundo acha que é uma história assustadora, mas meu coração lunar sente que falta um pedaço!',
      'Quando dois daqueles cristais antigos brilharem nas suas mãos, corre aqui pra me mostrar! Vou te recompensar com moedas para comprar seu visual no Cromos!'
    ],
    complete: [
      'KYAA! Eu sabia!! Dá pra ouvir os cristais cantando daqui! O destino lunar está se alinhando!',
      'Pelo poder do luar, estas moedas agora são suas para brilhar ainda mais!'
    ],
    after: 'Os cristais estão com um brilho cósmico! Vamos duelar sob o brilho das estrelas?'
  }
};

/**
 * Apresentação diegética (na voz autoral de cada Mestre) para cada lição do Estúdio,
 * usada nos balões de diálogo do mundo enquanto o Estúdio mantém as instruções técnicas passo a passo.
 */
export const MASTER_LESSON_PITCHES = {
  // Bambu — empolgado, prático, gírias leves de oficina
  bambu_01_chair: 'Você chegou sem teto, então vamos resolver isso: montei uma tenda pronta pra você! Depois da missão, vai até o norte da praça e insere ela na área amarela. Bora?',
  bambu_02_table: 'Agora sim! Toda oficina precisa de uma boa mesa de trabalho. Vamos riscar essa planta no código?',
  bambu_03_straw_bed: 'Dormir no chão não dá, né? Vamos montar uma cama simples de palha pra dar aquele descanso caprichado.',
  bambu_04_canopy_bed: 'Que tal subir o nível? Tenho o projeto de uma cama com dossel que é puro conforto. Topa o desafio?',
  bambu_05_tent: 'Sua tenda já aguentou bem, mas dá pra reforçar as estacas e ganhar mais espaço dentro. Bora prender tudo no código?',
  bambu_06_cottage: 'Chegou a hora do projeto grande: expandir sua tenda para uma casa inteirinha no mesmo lugar! Mão na massa?',

  // Brutus — durão de poucas palavras, coração mole
  brutus_01_training_dummy: 'Treino sem alvo não presta. Vamos forjar um boneco de ferro que aguente pancada.',
  brutus_02_warmer: 'O frio das ilhas não tem dó de ninguém. Vou te ensinar a forjar um aquecedor portátil.',
  brutus_03_brazier: 'Um braseiro de magma mantém qualquer praça acesa. Mostra se você sabe dosar o ferro.',
  brutus_04_boulder: 'Rocha mineral boa não nasce sozinha. Presta atenção e vamos moldar um veio firme.',

  // Flora — bem doce, carinhosa, encantada com a natureza
  flora_01_energy_berry: 'As frutinhas energéticas deixam qualquer dragão animadinho num piscar de olhos! Quer cultivar umas comigo?',
  flora_02_wheat: 'Olha que cheirinho bom de campo... Vamos preparar um saquinho de sementes de trigo dourado?',
  flora_03_berry_bush: 'Nada deixa a vila mais alegre do que um arbusto cheio de frutinhas vermelhas! Vamos plantar um juntinhos?',
  flora_04_oak_tree: 'Um carvalho antigo dá sombra boa pra todo mundo descansar. Quer ajudar um a crescer?',
  flora_05_pine_tree: 'Os pinheiros deixam as colinas tão bonitas... Vamos trazer um pouquinho desse verde pra ilha?',

  // Barnabé — velho lobo-do-mar bonachão e pé no chão
  barnabe_01_fence: 'Cerca bem alinhada evita dor de cabeça na vila. Vamos erguer uma do jeito certo?',
  barnabe_02_gate: 'Cerca sem portão não deixa ninguém passar. Bora encaixar esse fecho no código?',
  barnabe_03_bridge_h: 'Pra embarcar com segurança no Baleio, precisamos construir um cais de madeira bem firme. Vamos nessa?',
  barnabe_04_bridge_v: 'Agora falta ligar a outra margem com uma ponte firme na vertical. Topa?',

  // Pingo — animado, tagarela e fofo do frio
  pingo_01_ice_tile: 'Bora deixar o chão bem geladinho?! Vou te mostrar como fazer um piso de gelo super brilhante!',
  pingo_02_snow_pine: 'Pinheiro com neve nos galhos é a coisa mais fofa do mundo! Vamos fazer um agora?',
  pingo_03_water_flow: 'Oba, água cristalina! Dá pra criar riachinhos lindos pela ilha inteira — bora testar?',
  pingo_04_waterfall: 'Agora vamos construir um poço de pedra para ter água cristalina na nossa vila glacial!',

  // Cromos — estiloso, fashion, cheio de charme
  cromos_01_dirt_track: 'Todo grande visual começa pela base, meu bem. Vamos desenhar uma trilha de terra cheia de charme?',
  cromos_02_cobblestone: 'Paralelepípedo clássico nunca sai de moda! Vamos dar um ar de vila elegante pra esse chão?',
  cromos_03_wood_planks: 'Um tabuado rústico bem assentado traz um aconchego sem igual. Vamos compor esse look?',
  cromos_04_flower_grass: 'Grama lisa é tão básica... Que tal salpicar flores silvestres pra dar vida à paleta?',
  cromos_05_sand_beach: 'Areia dourada combina com tudo! Vamos trazer aquele clima de praia chique pra ilha?',
  cromos_06_stone_mosaic: 'A peça de fechamento da coleção: um mosaico de pedra digno de galeria. Pronto pra brilhar?',

  // Kai — informal, surfista, cheio de gírias
  kai_01_lantern_post: 'A noite por aqui fica escura pra caramba, né? Bora programar uns postes irados pra iluminar a vila!',
  kai_02_water_well: 'Toda galera precisa de água fresca por perto. Partiu levantar um poço de pedra maneiro?',
  kai_03_stairs_wood: 'Subir morro pulando cansa demais! Bora talhar uma escada de madeira caprichada?',
  kai_04_ramp_stone: 'Pra fechar no estilo: uma rampa de pedra lisinha pra descer e subir as colinas sem estresse. Bora?',

  // Dr. Arquimedes — professor formal, acadêmico
  arquimedes_01_terminal: 'Comecemos pelos fundamentos: vamos calibrar o Terminal do Grimório Lua com precisão.',
  arquimedes_02_campfire: 'A combustão controlada exige repetição exata. Observe como estruturar uma fogueira estável em Lua.',
  arquimedes_03_lava: 'Agora, um estudo avançado de termodinâmica: controlar o fluxo de lava sob condições precisas.',

  // Mestre Casco — tranquilão e indígena
  casco_01_incubator: 'Um ovo de dragão só escuta o chamado quando sente calor de casa. Sente aqui que eu te mostro como tecer o ninho.',
  casco_02_whistle: 'O som certo atravessa a mata e o vento. Vamos entalhar um apito para chamar seu dragão de longe.',
  casco_03_egg_earth: 'A terra guarda força paciente dentro da rocha. Vamos despertar um ovo nascido do chão firme.',
  casco_04_egg_tide: 'As águas têm memória própria. Quando estiver sereno, vamos acordar um ovo das marés.',
  casco_05_egg_wind: 'O vento não se prende, mas responde a quem sabe ouvir. Vamos despertar um ovo nascido do céu.'
};

export function getMasterLessonPitch(lessonId, fallbackDescription = '') {
  return MASTER_LESSON_PITCHES[lessonId] || fallbackDescription;
}

/**
 * Saudações curtas e rotativas para conversas seguintes (quando o jogador já conheceu o NPC/Mestre).
 * Usa {name} para o nome do jogador e {period} ("essa noite" / "hoje") para toque de dia/noite.
 */
const RETURNING_NPC_GREETINGS = {
  npc_monkey_builder: [
    'E aí, {name}! Chegou na hora certa — minha bancada tá tinindo.',
    'Opa, {name}! Como tá a ilha {period}? Bora botar a mão na massa?',
    'Fala, {name}! Já tava separando madeira nova pensando no nosso próximo projeto.',
    'Olha só quem voltou! Tudo pronto pra mais uma criação, {name}?'
  ],
  npc_bull_blacksmith: [
    'Hmph. Voltou, {name}. A bigorna ainda tá quente.',
    '{name}. Bom ver que você não foge do trabalho pesado {period}.',
    'A forja tá firme, {name}. Vamos direto ao ponto.',
    'Se trouxe foco e paciência, {name}, temos aço pra moldar.'
  ],
  npc_rabbit_farmer: [
    'Oi, {name}! Que alegria te ver passando pela horta {period}!',
    'Olha só, {name}! Os brotinhos até balançaram quando você chegou.',
    'Bem-vindo de volta, {name}! A terra tá fofinha e cheirosa por aqui.',
    'Que bom te ver, {name}! Como andam suas aventuras pela ilha?'
  ],
  npc_alligator_ferryman: [
    'Fala, {name}! Maré boa {period}, hein? O Baleio já tá de olho no horizonte.',
    'E aí, capitão {name}! Precisando de carona ou só curtindo a brisa do cais?',
    'Olha o {name} aí! O cais fica bem mais animado quando você aparece.',
    'Tudo tranquilo nas águas, {name}. É só dar o sinal que a gente zarpa.'
  ],
  npc_penguin_angler: [
    'Opa, {name}! Trouxe casaco? O vento gelado tá gostoso {period}!',
    'E aí, {name}! Os peixinhos quase morderam a isca agora há pouco.',
    'Que legal te ver de novo, {name}! A pesca aqui no gelo nunca cansa.',
    'Oi, {name}! Pronto pra mais uma aventura gelada?'
  ],
  npc_chameleon_magician: [
    'Ora, ora, {name}! Chegou pra dar um toque extra de estilo na ilha {period}?',
    'Meu bem, {name}! Sempre bom te ver desfilando por aqui.',
    'Bem-vindo de volta ao meu pedaço mais colorido da ilha, {name}!',
    'Olha esse brilho, {name}! O Empório sempre tem algo especial pra você.'
  ],
  npc_shark_surfer: [
    'E aí, {name}! As ondas tão sinistras {period}, bora mandar ver?',
    'Fala, fera! {name} na área — já sei que vem coisa boa.',
    'Beleza, {name}? A maré tá no ponto certo pra gente treinar.',
    'Salve, {name}! Tava só esperando você encostar aqui na praia.'
  ],
  npc_owl_professor: [
    'Ah, {name}! Pontual como sempre. Minhas anotações estão prontas.',
    'Excelente vê-lo novamente, {name}. A lógica nunca descansa {period}.',
    'Saudações, {name}. Trouxe a curiosidade afiada?',
    'Bem-vindo de volta, {name}. Vamos avançar nos estudos do arquipélago.'
  ],
  npc_turtle_elder: [
    'A ilha respira calma quando você passa por aqui, {name}.',
    'Que bom te ver novamente, {name}. Sente-se um pouco, sem pressa.',
    'O vento soprou seu nome {period}, {name}. Em que posso ajudar?',
    'Seus passos estão cada vez mais firmes na ilha, {name}.'
  ],
  char_wolf_hunter_m: [
    'Voltou inteiro das colinas, {name}. Bom sinal.',
    'Trilhas firmes {period}, {name}?',
    '{name}. Meu faro já sabia que você vinha vindo.',
    'Se quiser testar sua força ou conversar, {name}, estou por aqui.'
  ],
  char_wolf_hunter_f: [
    'Oi, {name}! Encontrou alguma trilha nova pela ilha {period}?',
    'Ei, {name}! Bom te encontrar de novo por aqui.',
    'Passos leves, {name} — quase não te ouvi chegando!',
    'Como anda a exploração, {name}?'
  ],
  char_bat_vampire_m: [
    'Ora, {name}... nos encontramos novamente {period}.',
    'Sempre curioso, não é, {name}?',
    'A ilha guarda muitos segredos, {name}. Ainda explorando?',
    'Boas vindas novamente, {name}.'
  ],
  char_bat_vampire_f: [
    'Olá novamente, {name}. Que brisa interessante {period}.',
    'Você tem coragem de sobra, {name}. Gosto disso.',
    'Voltou pra me visitar, {name}? Que charme.',
    'As estrelas parecem gostar da sua companhia, {name}.'
  ],
  char_eagle_archer_m: [
    'Bons ventos, {name}! Te avistei lá de longe.',
    'E aí, {name}! Tudo tranquilo pelos céus {period}?',
    'Firme na mira, {name}? Sempre bom cruzar com você.',
    'Voltou pra mais uma rodada de treino, {name}?'
  ],
  char_eagle_archer_f: [
    'Oi, {name}! Ótimo ritmo {period}!',
    'Olha só quem apareceu — pronto pra ação, {name}?',
    'Cada vez mais ágil, {name}! O que manda agora?',
    'Bom te ver de novo, {name}!'
  ],
  char_cat_mage_m: [
    'Ah, {name}! As runas brilharam quando você se aproximou.',
    'Saudações de novo, {name}. Como vão seus feitiços em Lua {period}?',
    'Curioso como sempre, {name}. O que descobriu hoje?',
    'Bem-vindo de volta, {name}. A magia sorri pra quem pratica.'
  ],
  char_cat_witch_f: [
    'Oi, {name}! A bússola tá te guiando direitinho {period}?',
    'Que bom te ver de novo, {name}! Senti uma energia ótima vindo de você.',
    'Ei, {name}! As estrelas estão super brilhantes quando você passa por aqui.',
    'Voltou pra dar um oi, {name}? Adoro quando você aparece!'
  ]
};

export function getReturningNpcGreeting(npcId, {
  playerName = 'Aventureiro',
  isNight = false,
  missionLabel = '',
  talkCount = 1
} = {}) {
  const cleanName = String(playerName || 'Aventureiro').trim() || 'Aventureiro';
  const period = isNight ? 'nesta noite' : 'hoje';
  const pool = RETURNING_NPC_GREETINGS[npcId] || [
    'Oi de novo, {name}! Que bom te ver {period}.',
    'E aí, {name}! Como estão as aventuras pela ilha?',
    'Bem-vindo de volta, {name}! Precisa de alguma coisa?'
  ];
  const idx = Math.abs(Number(talkCount) || 0) % pool.length;
  let line = pool[idx]
    .replace(/\{name\}/g, cleanName)
    .replace(/\{period\}/g, period);

  if (missionLabel) {
    line += ` Bora encarar ${missionLabel}?`;
  }
  return line;
}
