# Walkthrough Completo & Bíblia de Gameplay — Takuna (Ilha Lua)

> **Jogo:** **Takuna** (*KidsLearnCode — Ilha Lua*)  
> **Inspiração Mitológica:** *Takuna* — o lendário dragão-serpente marinho gigante da mitologia filipina, conhecido por emergir dos oceanos para "engolir" a Lua durante os eclipses.  
> **Documento Mestre de Narrativa, Progressão, Core Loop e Sistemas**  
> **Público-alvo:** Crianças e jovens estudantes (6 a 14 anos)  
> **Gênero:** Cozy RPG 2D Educativo / Aventura de Dragões / Programação em Blocos para **Lua**  
> **Direção Visual:** Animal Island UI (tons acolhedores de pergaminho, madeira e menta-teal, sem emojis na UI)

---

## 1. Visão Geral & Novo Core Loop (Sem AP)

**Takuna** deixa para trás o formato de "quiz isolado para ganhar um item" e adota um **Core Loop de Causa → Código → Transformação Visível no Mundo → Nova Descoberta**.

### 1.1. Remoção Oficial do AP e das Ferramentas Manuais
- **Sem AP (Pontos de Ação):** Programar, construir e explorar nunca têm limite diário artificial. O controle saudável de tempo de tela fica no **Portal de Pais e Educadores** (`ParentPortal`).
- **Sem Ferramentas Manuais (Pá, Machado, Picareta, Regador, Vara, Rede):** Todo o ciclo de coleta é movido pelos **poderes (*Field Moves* / Skills) dos Dragões** (quebrar rochas/minerar com `Terran`, derrubar árvores e germinar plantas com `Sylva`/`Zephyra`/`Ignis`, pescar e navegar com `Coralis`/`Glacius`, revelar tesouros com `Nox`).
- **Início 100% Zerado com Desbloqueio Progressivo de HUD:** O jogador começa sem itens nem sobrecarga visual; **Mochila, Moedas, Bancada DIY, Loja do Cromos, Formação de Dragões e Convidar Amigos (Multiplayer)** são desbloqueados gradualmente durante as missões do Ato 1.

### 1.2. Arquitetura do Mundo (Overworld Contínuo + Interiores)
- **1 Único Overworld Contínuo:** As 4 ilhas (Ilha Lua, Glacial, Vulcânica e Tempestade) existem no mesmo mapa aberto separadas pelo oceano, permitindo voar de dragão entre elas sem tela de loading — com *chunk culling*, streaming otimizado de CPU/GPU/memória e transição suave de shaders climáticos por região.
- **Carregamento apenas em *Indoors*:** Transições de tela acontecem somente ao entrar em **interiores de casas, cavernas ou fundo do mar**.

### 1.2. Micro-Loop (Ciclos de 2 a 5 minutos)

```mermaid
flowchart LR
    A["1. Explorar e Encontrar Obstáculo ou Desejo no Mapa"] --> B["2. Programar Solução em Blocos -> Lua"]
    B --> C["3. Ver o Código Transformar o Mundo ao Vivo"]
    C --> D["4. Agir com Ferramentas, Dragões e Duelos de Sintonia"]
    D --> E["5. Coletar, Construir Casa e Comprar na Loja do Cromos"]
    E --> A
```

1. **Explorar e Encontrar um Obstáculo Real:** Uma ponte quebrada impede atravessar o rio; uma rocha bloqueia a caverna; um ninho está frio; um dragão selvagem agitado bloqueia o farol.
2. **Programar a Solução (Blocos → Lua):** A criança monta os blocos no Estúdio de Código e vê a tradução real em **Lua**.
3. **Transformação ao Vivo no Cenário:** Ao rodar o código com sucesso, o efeito acontece diante dos olhos dela — um laço `para i = 1, 4` faz 4 tábuas da ponte surgirem em sequência sobre o rio; um `se temperatura >= 38` faz o ovo tremer e rachar no ninho.
4. **Agir com Dragões:** Atravessar a área liberada, coletar recursos usando os poderes (*Field Moves* / Skills) dos dragões e enfrentar **Duelos de Sintonia**.
5. **Coletar, Construir e Comprar:** Usar recursos unificados na Bancada DIY para decorar a Ilha Lua / interior da casa (e acampamentos pontuais nas ilhas elementais) e gastar **Moedas da Ilha** no **Empório & Ateliê do Cromos** (roupas, reposição de roupas rasgadas, trajes climáticos e materiais).

### 1.3. Meta-Loop (Progressão de Longo Prazo)

```mermaid
flowchart TD
    I1["Ato 1: Ilha Lua (Vila, Floresta & Costa)"] --> I2["Ato 2: Ilha Glacial (Pico dos Icebergs)"]
    I2 --> I3["Ato 3: Ilha Vulcânica (Forja de Magma)"]
    I3 --> I4["Ato 4: Ilha da Tempestade (Arquipélago dos Trovões)"]
    I4 --> I5["Ato 5: Santuário Lunar (Despertar de Astra)"]
    I5 --> END["Endgame Cozy & Multiplayer (Casa, Loja, 100% Grimório & Dragonpédia)"]
```

- **Grimório Lua:** Registro visual de todos os conceitos dominados (Variáveis, Condicionais, Loops, Listas, Funções e Eventos) — sincronizado com o Portal dos Pais.
- **Dragonpédia:** Coleção das **10 espécies oficiais de dragões** (ovos descobertos, treinados, evoluídos e libertados).
- **Evolução da Moradia & Ilha:** Da Tenda de Acampamento (`prop_tent_adventurer`) até a Casa de Enxaimel (`prop_house_cottage`) e vila personalizada.

---

## 2. História & Narrativa: "Takuna e o Eclipse do Código Lunar"

Há muito tempo, o **Arquipélago Lunar** vivia em equilíbrio perfeito sob o brilho da Lua. No coração da **Ilha Lua**, o lendário guardião **Astra (`dragon_mythic_lua`)** mantinha em harmonia os **4 Cristais de Código** que regulavam a natureza das ilhas:
1. **Cristal da Harmonia** (Ilha Lua — florestas, rios e vila)
2. **Cristal de Gelo** (Ilha Glacial — correntes frias e mares do sul)
3. **Cristal de Magma** (Ilha Vulcânica — calor subterrâneo e forjas)
4. **Cristal do Trovão** (Ilha da Tempestade — ventos, nuvens e chuvas)

Nas lendas antigas do arquipélago, existe **Takuna** — um dragão-serpente marinho colossal, nascido nas profundezas do oceano, fascinado pela luz da Lua e conhecido por emergir das águas durante os eclipses para tentar **engoli-la**.

Em uma noite de eclipse raro, **Takuna emergiu dos mares** e envolveu a Lua em sua sombra, desencadeando o **Eclipse de Código**:
- Sem o brilho pleno da Lua para manter as linhas do Código Ancestral em ordem, os **4 Cristais Elementais** entraram em desequilíbrio, isolando as rotas marítimas e aéreas entre as ilhas.
- **Astra** usou o resto de sua energia estelar para impedir que Takuna engolisse a Lua por completo, mas acabou entrando em sono profundo no **Santuário Lunar**.
- Os **dragões selvagens** das ilhas elementais ficaram sobrecarregados pela energia do eclipse: agitados, confusos e territoriais, congelando portos, rachando estradas com magma e disparando raios sem parar.

**O papel do jogador:** Você é o novo **Aprendiz de Código** que acaba de desembarcar na **Ilha Lua**. Com a ajuda dos **9 Mestres da Vila**, dos **8 Heróis Batedores** e da sua equipe de dragões companheiros, você vai aprender a linguagem **Lua** passo a passo, reconstruir a vila, navegar e voar até cada ilha elemental, acalmar os dragões em **Duelos de Sintonia**, restaurar os 4 Cristais, despertar **Astra** e encerrar o **Eclipse de Takuna** para devolver a luz da Lua ao arquipélago.

---

## 3. Elenco Existente Integrado à Narrativa

### 3.1. Os 9 NPCs Mestres (`VILLAGE_NPCS`)

| NPC (`id`) | Papel na História | Ilha Principal | Trilha Lua (41 Lições) |
| :--- | :--- | :--- | :--- |
| **Bambu, o Engenheiro** (`npc_monkey_builder`) | Primeiro mentor no tutorial; guia a construção de móveis, tenda e casa do jogador. | Ilha Lua | `bambu_01_chair` a `bambu_06_cottage` (6 lições) |
| **Brutus da Bigorna** (`npc_bull_blacksmith`) | Ferreiro Real; ensina a forjar ferramentas de ferro e acompanha a expedição por minérios vulcânicos. | Ilha Lua → Ilha Vulcânica | `brutus_01_shovel` a `brutus_04_boulder` (4 lições) |
| **Flora dos Brotos** (`npc_rabbit_farmer`) | Herbalista; ensina agricultura, rega, reflorestamento e compra colheitas excedentes. | Ilha Lua | `flora_01_watering_can` a `flora_05_pine_tree` (5 lições) |
| **Barnabé, o Barqueiro** (`npc_alligator_ferryman`) | Construtor de cercas e pontes; capitão da **Balsa Real** que leva o jogador às ilhas vizinhas. | Ilha Lua (Cais) | `barnabe_01_fence` a `barnabe_04_bridge_v` (4 lições) |
| **Cromos, o Tecelão de Cores** (`npc_chameleon_magician`) | Mestre de pisos/mosaicos e **dono do Empório & Ateliê da Vila** (Loja de roupas, trajes climáticos e materiais). | Ilha Lua (Praça / Loja) | `cromos_01_dirt_track` a `cromos_06_stone_mosaic` (6 lições) |
| **Pingo dos Icebergs** (`npc_penguin_angler`) | Pescador e guia nativo dos mares do sul; lidera a expedição na Ilha Glacial. | Ilha Lua → Ilha Glacial | `pingo_01_fishing_rod` a `pingo_04_waterfall` (4 lições) |
| **Dr. Arquimedes** (`npc_owl_professor`) | Grão-Mestre da Academia; guardião do Grimório Lua e pesquisador da Caldeira Vulcânica. | Ilha Lua → Ilha Vulcânica | `arquimedes_01_terminal` a `arquimedes_03_lava` (3 lições) |
| **Kai, o Tubarão das Ondas** (`npc_shark_surfer`) | Engenheiro de infraestrutura (postes, poços, escadas, rampas) e líder da expedição na Ilha da Tempestade. | Ilha Lua → Ilha da Tempestade | `kai_01_lantern_post` a `kai_04_ramp_stone` (4 lições) |
| **Mestre Casco** (`npc_turtle_elder`) | Guardião Ancestral dos Dragões; cuida do **Ninho Incubador Central**, dos ovos e do Santuário Lunar. | Ilha Lua (Santuário) | `casco_01_incubator` a `casco_05_egg_wind` (5 lições) |

### 3.2. Os 8 Heróis Secundários (`PLAYABLE_HEROES` / Batedores de Campo)

Os 8 heróis aparecem respeitando o ciclo **Dia / Noite** (`DayNightSystem`), dando dicas de exploração, localização de ovos e recompensas extras:
- **Diurnos (`day`):**
  - **Ragnar, o Caçador** (`char_wolf_hunter_m`) e **Lyra, a Rastreadora** (`char_wolf_hunter_f`): batedores de trilhas e cavernas na **Ilha Lua** e na **Ilha Vulcânica** (indicam veios de minério e pegadas de ovos).
  - **Zephyr, o Vigia dos Ventos** (`char_eagle_archer_m`) e **Astra, a Franco-Atiradora** (`char_eagle_archer_f`): vigias das alturas e penhascos na **Ilha da Tempestade** (orientam correntes de vento e rotas de voo).
- **Noturnos (`night`):**
  - **Vlad, o Andarilho Noturno** (`char_bat_vampire_m`) e **Carmilla, a Dama das Sombras** (`char_bat_vampire_f`): exploradores de cavernas geladas e baús ocultos na **Ilha Glacial** (dão pistas sobre `Nox`).
  - **Merlin, o Arcanista** (`char_cat_mage_m`) e **Luna, a Mística Lunar** (`char_cat_witch_f`): guardiões noturnos das ruínas do **Santuário Lunar** na Ilha Lua (explicam a história de `Astra`).

### 3.3. Os 10 Dragões Oficiais (`DRAGON_CATALOG`)

| Dragão (`id`) | Categoria & Elemento | Field Move / Interação no Cenário | Ilha de Origem |
| :--- | :--- | :--- | :--- |
| **Sylva, a Guardiã da Floresta** (`dragon_land_forest`) | Terra · Natureza | Germina flores e acelera colheitas na ilha | Ilha Lua (Bosque) |
| **Terran, o Dragão de Rocha** (`dragon_land_boulder`) | Terra · Rocha | Quebra rochas grandes e acelera mineração | Ilha Lua (Colinas) |
| **Coralis, a Serpente dos Recifes** (`dragon_water_coral`) | Água · Marinha | Navega em águas profundas e auxilia na pesca | Ilha Lua (Recifes) |
| **Sol, o Dragão da Aurora** (`dragon_fly_solar`) | Voo · Luz Solar | Evapora poças, ilumina áreas e acelera cultivos | Ilha Lua (Pico do Sol) |
| **Glacius, o Dragão dos Icebergs** (`dragon_water_frost`) | Água · Gelo | Congela água formando pontes de gelo; resfria magma | **Ilha Glacial** |
| **Nox, o Dragão Abissal** (`dragon_water_abyss`) | Água · Sombra | Visão noturna em cavernas/mar e revela baús ocultos | **Ilha Glacial** (Fossa/Noite) |
| **Ignis, o Dragão de Lava** (`dragon_land_magma`) | Terra · Fogo Vulcânico | Derrete paredes de gelo eterno, acende tochas e cruza magma | **Ilha Vulcânica** |
| **Zephyra, o Dragão dos Ventos** (`dragon_fly_zephyr`) | Voo · Ar/Vento | Voo livre sobre penhascos/rios e dispersa névoa densa | **Ilha da Tempestade** |
| **Volt, o Dragão do Trovão** (`dragon_fly_storm`) | Voo · Elétrico | Iluminação por faíscas, voo veloz e quebra rochas condutivas | **Ilha da Tempestade** |
| **Astra, o Dragão Guardião da Lua** (`dragon_mythic_lua`) | Mítico · Arcano/Estelar | Voo supremo + travessia terrestre e aquática; restaura ruínas | **Santuário Lunar** (Ato 5) |

---

## 4. Walkthrough Completo: Ato por Ato

### Prólogo — Chegada à Ilha Lua (Minutos 0 a 10)
1. **Criação do Avatar (`CharacterCreator`):** A criança personaliza rosto, cabelo, olhos e roupa inicial (`AvatarConfig.js`).
2. **Desembarque na Praça Central:** **Dr. Arquimedes** apresenta a **Ilha Lua** e conta a lenda de **Takuna** e do **Eclipse de Código** que adormeceu Astra e isolou o arquipélago.
3. **Tutorial Interativo (`TutorialManager`):**
   - **Passo 1 (Movimento):** Andar com `WASD` ou Setas pela praça.
   - **Passo 2 (Mentor):** Seguir a seta direcional 360° até **Bambu, o Engenheiro**.
   - **Passo 3 (Primeiro Código):** Resolver `bambu_01_chair` (*Variáveis Simples*: `local material = "carvalho"` → `fabricar_movel`). A cadeira é criada com efeito visual e vai para a Mochila.
   - **Passo 4 (Decoração):** Abrir a Mochila (`B`/`I`) e arrastar a **Cadeira de Madeira Rústica** (`prop_chair_wood`) para o terreno.

---

### Ato 1 — Ilha Lua: Raízes do Código (Vila, Floresta & Costa)
> **Objetivo do Ato:** Montar a base do jogador (Bambu 1–2), despertar o **1º Dragão (Sylva, `dragon_land_forest`)** com Mestre Casco, preparar a expedição com Flora (Fruta Energética) e Cromos (Loja) e liberar a **Balsa Real do Barnabé** + **Multiplayer** rumo à Ilha Glacial.
> **Barreira Oceânica Viva:** Caso o jogador tente nadar ou voar para uma ilha elemental antes de desbloquear o Ato correspondente, a **Baleia Guardiã dos Mares** emerge do oceano, engole suavemente o jogador e o devolve em segurança à costa da ilha atual.

1. **Montando seu Acampamento (Bambu):**
   - `bambu_02_table` (Parâmetros) → Mesa de Trabalho (`prop_table_crafting`).
   - `bambu_03_straw_bed` (Condicional `se`) → Cama Rústica (`prop_bed_straw`).
   - `bambu_05_tent` (Laço `para i = 1, 4`) → Tenda de Acampamento (`prop_tent_adventurer`).
   - *(Mais tarde no jogo, ao juntar madeira nobre e ferro, libera `bambu_04_canopy_bed` e `bambu_06_cottage` para evoluir a tenda para a Casa Pequena de Enxaimel.)*
2. **Forjando Ferramentas Reais (Brutus da Bigorna):**
   - `brutus_01_shovel` → **Pá de Ferro** (`tool_shovel_iron`): desenterra pontos brilhantes no solo (onde ficam ovos e tesouros).
   - `brutus_02_axe` → **Machado de Lenhador** (`tool_axe_woodcutter`): corta árvores/troncos para coletar `wood_log` de verdade.
   - `brutus_03_pickaxe` → **Picareta de Mineração** (`tool_pickaxe_miner`): minera pedras e veios de `iron_ore` (`brutus_04_boulder`).
3. **Colheita e Natureza Viva (Flora dos Brotos):**
   - `flora_01_watering_can` → **Regador de Cobre** (`tool_watering_can`).
   - `flora_02_wheat` a `flora_05_pine_tree` → plantar trigo (`soft_hay`), arbustos de frutas (curam dragões!) e árvores de carvalho/pinheiro.
   - O excedente de colheita pode ser vendido para Flora por **Moedas da Ilha**.
4. **Atravessando o Rio da Ilha (Barnabé, o Barqueiro):**
   - O lado leste da Ilha Lua (onde ficam o Cais e o Santuário) está isolado por um rio sem ponte.
   - `barnabe_01_fence` e `barnabe_02_gate` → organizar cercados da vila.
   - `barnabe_03_bridge_h` / `barnabe_04_bridge_v` → o código com laço `para` **constrói a ponte de madeira diretamente sobre o rio ao vivo**, liberando a passagem a pé!
5. **Inaugurando a Loja & Embelezando a Vila (Cromos):**
   - `cromos_01_dirt_track` a `cromos_06_stone_mosaic` → cria caminhos e praças na vila.
   - Libera o **Empório & Ateliê do Cromos**, onde o jogador já pode gastar suas primeiras Moedas em roupas e materiais.
6. **O Grimório e os Primeiros Dragões (Dr. Arquimedes & Mestre Casco):**
   - **Dr. Arquimedes** (`arquimedes_01_terminal`) entrega o **Grimório Lua** (onde o jogador acompanha seus conceitos aprendidos).
   - **Mestre Casco** ensina `casco_01_incubator` (**Ninho Incubador**) e `casco_02_whistle` (**Apito de Chamado**).
   - Usando a **Pá de Ferro**, o jogador encontra os primeiros ovos na Ilha Lua e desbloqueia as lições de ovos (`casco_03_egg_earth`, `casco_04_egg_tide`, `casco_05_egg_wind`):
     - **Sylva** (`dragon_land_forest`) — ajuda a germinar recursos na ilha.
     - **Terran** (`dragon_land_boulder`) — quebra o pedregulho gigante que bloqueava o acesso ao Cais Sul.
     - **Coralis** (`dragon_water_coral`) — permite explorar os recifes costeiros.
     - **Sol** (`dragon_fly_solar`) — primeiro dragão voador de curto alcance/evaporação de poças, encontrado no topo do Pico do Sol.
7. **Fechamento do Ato 1:**
   - Ao concluir os marcos de preparo da Ilha Lua (`bambu_01_chair`, `bambu_02_table`, `casco_01_incubator` com **Sylva**, `flora_01_energy_berry` e `cromos_01_dirt_track`), **Barnabé** libera a **Balsa Real** rumo à **Ilha Glacial (Ato 2)** e o modo **Multiplayer (Co-op)** é desbloqueado.
   - *(Terran, o guardião do Cristal da Harmonia na Ilha Lua, desperta no **Ato 5**, após a restauração dos 3 Cristais Elementais: Gelo, Magma e Trovão!)*

---

### Ato 2 — Ilha Glacial: Pico dos Icebergs (Neve & Gelo)
> **Bioma:** Planícies nevadas, lagos parcialmente congelados, cavernas de cristal de gelo e fossas submarinas escuras.  
> **Guia da Expedição:** **Pingo dos Icebergs** (`npc_penguin_angler`) + Batedores noturnos **Vlad & Carmilla**.  
> **Conceitos Lua em foco:** Condicionais compostas (`se ... e ... entao`), listas/vetores e laços de transformação de terreno.

1. **Preparação na Loja do Cromos:**
   - Antes de explorar o interior congelado, Pingo avisa sobre a nevasca: o jogador compra o **Casaco Polar** (`top_sweater` versão polar) e **Botas de Caçador** (`boots_hunter`) no Ateliê do Cromos (ou programa fogueiras com `arquimedes_02_campfire` para aquecer acampamentos).
2. **Missões com Pingo (`pingo_01_fishing_rod` a `pingo_04_waterfall`):**
   - Forja a **Vara de Pescar de Bambu** (`tool_fishing_rod`) e a **Rede de Captura** (`tool_bug_net`) para pescar peixes árticos e capturar vaga-lumes de gelo (que valem boas moedas na loja).
   - Usa código Lua para descongelar a cachoeira bloqueada (`pingo_03_water_flow`, `pingo_04_waterfall`), reativando o fluxo de água da vila polar.
3. **Exploração & Dragões da Ilha:**
   - **O Ovo de Glacius (`dragon_water_frost`):** encontrado numa ilha cercada por água gelada — acessível com **Coralis** ou resolvendo o desafio de congelamento de superfície. Ao eclodir, **Glacius** passa a criar **pontes de gelo** sobre a água.
   - **O Mistério Noturno de Nox (`dragon_water_abyss`):** à noite, **Vlad e Carmilla** apontam cavernas submersas onde brilham baús antigos. Com **Nox**, o jogador ilumina o escuro e coleta cristais raros e moedas.
   - *(Gancho de backtracking: há uma parede de **Gelo Eterno** no fundo da caverna que nem Terran nem Glacius quebram — só poderá ser derretida mais tarde com **Ignis**, da Ilha Vulcânica!)*
4. **Clímax do Ato 2 (Duelo de Sintonia):**
   - No topo do **Pico dos Icebergs**, um **Glacius afetado pelo Eclipse** está congelando toda a rota marítima.
   - O jogador trava um Duelo de Sintonia (usando **Sol** ou **Terran** com vantagem elemental e esquiva na tecla `4`).
   - Vitória: o **Cristal de Gelo** volta à harmonia, a tempestade de neve cessa, o jogador ganha **Cristal Glacial** (material raro) e Barnabé libera a rota para a **Ilha Vulcânica**.

---

### Ato 3 — Ilha Vulcânica: Forja de Magma (Vulcão & Lava)
> **Bioma:** Solo de basalto escuro, rios de lava animada (`WebGLMagmaShader` + `MagmaParticleEmitter`), gêiseres de vapor e ruínas de forja antiga.  
> **Guias da Expedição:** **Dr. Arquimedes** (`npc_owl_professor`) e **Brutus da Bigorna** (`npc_bull_blacksmith`) + Batedores diurnos **Ragnar & Lyra**.  
> **Conceitos Lua em foco:** Funções com parâmetros, operadores numéricos/temperatura e validação de recursos.

1. **Preparação na Loja do Cromos:**
   - O calor próximo à caldeira exige proteção: o jogador compra o **Traje Ignífugo / Capa de Basalto** no Empório do Cromos e estoca frutas de cura para os dragões.
2. **Missões com Arquimedes e Brutus:**
   - `arquimedes_02_campfire` e `arquimedes_03_lava`: escrever condicionais de temperatura para controlar comportas de magma (`se temperatura > 800 entao resfriar_canal()`).
   - **Uso combinado de Field Moves:** usar **Glacius** (conquistado no Ato 2!) para resfriar trechos de lava em pedra transitável, e **Terran** para abrir túneis de basalto ricos em `iron_ore` e `fire_stone`.
   - **Ragnar e Lyra** rastreiam pegadas incandescentes até o **Ninho de Obsidiana** dentro da cratera.
3. **Dragão da Ilha — Ignis (`dragon_land_magma`):**
   - O jogador encontra e choca o ovo de **Ignis, o Dragão de Lava**.
   - Seu *Field Move* permite atravessar terrenos quentes, acender braseiros antigos e **derreter o Gelo Eterno** (permitindo voltar à Ilha Glacial para coletar um baú lendário com roupas raras e moedas!).
4. **Clímax do Ato 3 (Duelo de Sintonia):**
   - Na **Caldeira Central**, um **Ignis sobrecarregado pelo Eclipse** está fazendo o vulcão entrar em erupção constante.
   - Em batalha, dragões aquáticos/glaciais (**Coralis**, **Glacius**, **Nox**) têm vantagem de sintonia.
   - Vitória: o **Cristal de Magma** se estabiliza, o vulcão se acalma em uma forja segura e o jogador recebe a **Bússola de Obsidiana**, abrindo caminho para a **Ilha da Tempestade**.

---

### Ato 4 — Ilha da Tempestade: Arquipélago dos Trovões (Vento & Raios)
> **Bioma:** Ilhotas elevadas em penhascos, pontes suspensas quebradas, neblina densa, chuva constante e descargas elétricas no céu.  
> **Guia da Expedição:** **Kai, o Tubarão das Ondas** (`npc_shark_surfer`) + Batedores diurnos **Zephyr & Astra (Arqueira)**.  
> **Conceitos Lua em foco:** Loops de construção vertical, funções com retorno, tabelas associativas e manipulação de eventos.

1. **Preparação na Loja do Cromos:**
   - Compra dos **Óculos de Tempestade** (`vr_headset` / `sunglasses_cool` versão isolante) e **Capa Corta-Vento** no Ateliê do Cromos.
2. **Infraestrutura de Penhascos com Kai (`kai_01_lantern_post` a `kai_04_ramp_stone`):**
   - Programar **Postes de Iluminação / Para-raios** (`struct_lantern_post`) para dissipar a escuridão da tormenta e proteger a trilha.
   - Programar **Poço de Pedra** (`struct_water_well`), **Escadas de Madeira** (`struct_stairs_wood`) e **Rampas de Pedra** (`struct_ramp_stone`) que se materializam ao vivo conectando os platôs dos penhascos.
3. **Dragões da Ilha — Zephyra e Volt:**
   - **Zephyra (`dragon_fly_zephyr`):** encontrada no Ninho dos Penhascos com ajuda de **Zephyr e Astra**. Seu *Field Move* **dispersa a névoa densa** e libera o **Voo Livre** em alta altitude (`E`/`Q`) entre ilhotas sem depender só de pontes!
   - **Volt (`dragon_fly_storm`):** guardado nas ruínas da Torre Elétrica; seu *Field Move* carrega pilares condutivos e quebra rochas energizadas.
4. **Clímax do Ato 4 (Duelo de Sintonia):**
   - No topo do **Farol da Tempestade**, um **Volt sobrecarregado pelo Eclipse** gera ciclones que impedem o voo até o Santuário Lunar.
   - Vitória (usando **Terran** — resistência elétrica — ou **Zephyra** em combate aéreo): o céu se abre, o **Cristal do Trovão** é restaurado e a aurora lunar surge sobre o arquipélago.

---

### Ato 5 — Clímax: O Fim do Eclipse de Takuna & Despertar de Astra (Endgame)
> **Local:** Ruínas Elevadas no centro/norte da **Ilha Lua**, acessíveis agora com voo de alta altitude ou ponte completa.  
> **Mentores:** **Mestre Casco**, **Dr. Arquimedes**, **Merlin & Luna** (especialmente brilhante à noite).

1. **Altar dos 4 Cristais:** O jogador encaixa os Cristais de **Harmonia, Gelo, Magma e Trovão**, enquanto a silhueta colossal de **Takuna** cruza o mar ao redor da ilha tentando completar o eclipse.
2. **O Desafio Final de Lua (Script Mestre da Lua Plena):**
   - Um desafio integrador no Estúdio de Código que reúne tudo o que a criança aprendeu: **variável** (lista dos 4 cristais) + **laço `para`** (ativar cada cristal em ressonância) + **condicional `se`** (checar a sintonia lunar) + **função** (`restaurar_lua("astra")`).
3. **O Despertar de Astra (`dragon_mythic_lua`) e a Paz com Takuna:**
   - O código executa em um feixe de luz estelar que atravessa o céu; **Astra, o Dragão Guardião da Lua** desperta, devolve o brilho pleno à Lua e acalma **Takuna**, que mergulha pacificamente de volta às profundezas do oceano (assim como na tradição dos antigos povos que faziam som e luz para espantar o eclipse sem destruir a criatura mítica).
   - **Astra** reconhece o jogador como **Guardião do Código Lunar** e se junta à sua equipe com voo supremo e travessia total.
4. **Endgame Cozy & Multiplayer:**
   - Evoluir a moradia até a **Casa Pequena de Enxaimel** (e futuras expansões), decorar livremente toda a Ilha Lua.
   - Completar **100% do Grimório Lua** (todas as 41 lições + desafios bônus) e **100% da Dragonpédia** (10 espécies, escolhendo treinar ou **libertar na natureza** por sementes/itens raros).
   - Visitar amigos no multiplayer, exibir roupas raras do Ateliê do Cromos e voar em grupo pelos céus do arquipélago.

---

## 5. Batalha de Dragões, Desmaio do Jogador & Derrota

### 5.1. Por que os Dragões Batalham?
As batalhas nunca são "luta por violência". Elas existem por **4 razões claras de gameplay e narrativa**:
1. **Duelos de Sintonia (História):** Acalmar dragões selvagens agitados pela energia do **Eclipse de Takuna** para liberar portos, faróis, cavernas e Cristais Elementais.
2. **Proteção durante a Exploração:** Nas ilhas elementais (Glacial, Vulcânica e Tempestade), dragões selvagens agitados patrulham rotas de recursos raros e ovos.
3. **Evolução de Alcance e Poder:** Vencer duelos concede **XP ao dragão**, aumentando seu nível e expandindo o alcance em área (AoE) das suas 4 skills (`1`–`4`) — de 1 tile até grandes áreas do mapa (`DragonManager.calculateSkillAoETiles`).
4. **Coleta de Essências & Recompensas:** Duelos concedem **Moedas da Ilha** e materiais elementais (Cristal Glacial, Pedra de Fogo, Faísca Estelar) usados na Bancada DIY e na Loja.

### 5.2. Mecânica de Combate (Montado vs. A Pé)
- **Formação de 4 Slots:** O jogador carrega até 4 dragões prontos na barra lateral (`1`–`4` para alternar fora de combate; durante combate/montado, `1`–`4` disparam as 4 skills do dragão ativo: **1 = Ataque**, **2 = Terreno/Field Move**, **3 = Ultimate**, **4 = Esquiva com invulnerabilidade**).
- **Vantagem Elemental Intuitiva:**
  - Água/Gelo (`Coralis`, `Glacius`, `Nox`) são fortes contra Fogo/Magma (`Ignis`).
  - Fogo/Magma (`Ignis`) e Luz (`Sol`) são fortes contra Gelo/Natureza.
  - Terra/Rocha (`Terran`) resiste bem a Elétrico (`Volt`).
  - Vento (`Zephyra`) e Mítico (`Astra`) oferecem alta mobilidade e versatilidade.

### 5.3. O que Acontece na Derrota (Dragão e Jogador)

```mermaid
flowchart TD
    HIT["Ataque de Dragão Selvagem"] --> CHK{"Jogador está montado em um Dragão?"}
    CHK -->|"Sim"| DHP["Dano vai para o HP do Dragão Ativo"]
    DHP --> DZERO{"HP do Dragão chegou a 0?"}
    DZERO -->|"Não"| CONT["Continua o Duelo (usar Esquiva tecla 4)"]
    DZERO -->|"Sim"| REV["Reverse Hatch: Dragão desmonta o herói com segurança e vira Ovo Protetor na Mochila"]
    REV --> NEXT{"Há outro dragão na formação (slots 1-4)?"}
    NEXT -->|"Sim"| SWAP["Troca automática para o próximo dragão da equipe"]
    NEXT -->|"Não"| ONFOOT["Jogador fica a pé no mapa"]

    CHK -->|"Não (A Pé)"| PHP["Ataque atinge o Jogador (Energia / Corações do Herói)"]
    ONFOOT --> PHP
    PHP --> PZERO{"Energia do Jogador chegou a 0?"}
    PZERO -->|"Não"| RUN["Jogador pode montar outro dragão, fugir ou curar"]
    PZERO -->|"Sim"| FAINT["Jogador DESMAIA!"]
    FAINT --> FADE["Toda a tela esmaece suavemente (Fade-out completo)"]
    FADE --> SPAWN["Transição automática para o Spawn Point da Ilha Lua (Vila Central / Ninho Incubador)"]
```

- **Regra 1 — Derrota do Dragão (*Reverse Hatch*, já implementado em `DragonManager.triggerDragonDefeat`):**
  - Nenhum dragão morre ou é perdido. Ao zerar o HP, ele se envolve em luz mágica, desmonta o herói com segurança e retorna à forma de **Ovo Protetor** na Mochila, preservando **todo seu nível e XP**.
  - Para trazê-lo de volta à equipe, basta levá-lo ao **Ninho Incubador** (na Ilha Lua ou portátil) ou usar um **Aquecedor / Fruta Solar** da Loja.
- **Regra 2 — Dano na Roupa & Desmaio do Jogador (A Pé, sem barra de corações):**
  - Se o jogador **não estiver montado** em um dragão, o dano de dragões selvagens é 100% visual no avatar:
    1. **1º Golpe:** o jogador pisca em vermelho e sua **roupa fica rasgada**.
    2. **2º Golpe:** o jogador pisca em vermelho e **fica sem roupa** (traje básico neutro estilo desenho animado). Nesse estado, **nenhum NPC conversa com o jogador** — todos pedem com bom humor que ele vá se vestir decentemente na **Loja do Cromos** (o único que sempre atende, com venda rápida de recursos / opção básica acessível para evitar *softlock*).
    3. **3º Golpe:** o jogador **desmaia** — o controle trava suavemente, **toda a tela esmaece** em *fade-out* completo e transiciona de volta ao **Spawn Point da Ilha Lua**, sem perder itens, moedas, ovos ou progresso.
- **Regra 3 — Construção & Multiplayer Co-op:**
  - Cada jogador possui seu próprio save de mundo (Firestore/IndexedDB).
  - É possível construir e modificar livremente **toda a Ilha Lua + interior da casa**, além de **acampamentos pontuais** nas ilhas elementais.
  - No Multiplayer (desbloqueado no Ato 1), **amigos convidados podem construir e modificar a ilha do host** em tempo real.

---

## 6. A Loja da Ilha: Empório & Ateliê do Cromos

Localizada na Praça Central da **Ilha Lua** e operada por **Cromos, o Tecelão de Cores** (`npc_chameleon_magician`), a Loja fecha a economia de **Moedas da Ilha** (`gold_coin`) com 4 abas no padrão **Animal Island UI**:

### 6.1. Aba 1 — Roupas & Acessórios (`AvatarConfig.js` + Trajes Climáticos)
- **Guarda-Roupa Base Desbloqueável:**
  - *Partes de cima:* `top_cupcake_dress`, `top_sweater`, `top_long_sleeve`, `top_puffy_sleeve`, `top_sleeveless`, `top_crop_top`.
  - *Partes de baixo:* `pants_cargo`, `skirt_pleated`, `shorts_bermuda`, `shorts_esporte`, `skinny_jeans`, `wide_leg`, `saia_longa`, `calca_jogger`, `shorts_praia`.
  - *Calçados:* `boots_hunter`, `sandals_beach`.
  - *Óculos & Máscaras:* `round_wire`, `sunglasses_cool`, `vr_headset`, `square_frame`, `monoculo`, `mask_persona`.
  - *Paletas de Cores:* Desbloqueio das 16 paletas em `CLOTH_PALETTES` (Teal, Esmeralda & Dourado, Sakura, Índigo Noturno, etc.).
- **Conjuntos Climáticos de Expedição (dão conforto visual e bônus nas ilhas):**
  - **Conjunto Polar (Ilha Glacial):** Casaco Polar + Botas de Caçador (evita lentidão na nevasca).
  - **Conjunto Ignífugo (Ilha Vulcânica):** Capa de Basalto + Luvas da Forja (protege contra o calor próximo à lava).
  - **Conjunto Tempestade (Ilha da Tempestade):** Capa Corta-Vento + Óculos Isolantes (melhora visibilidade na chuva/névoa).
  - **Manto Lunar (Endgame):** Conjunto cerimonial de Astra desbloqueado no Ato 5.

### 6.2. Aba 2 — Materiais & Consumíveis
- **Materiais de Construção (`CraftingSystem`):** `wood_log` (Tora), `iron_ore` (Minério de Ferro), `soft_hay` (Palha), `leather` (Couro), `bronze_buckle` (Fivela de Bronze), `fire_stone` (Pedra de Fogo — liberada no Ato 3).
- **Cuidado com Dragões:** Frutas Vermelhas/Energéticas (recuperam HP do dragão em campo), **Aquecedor Portátil** (re-incuba rápido um Ovo Protetor após *Reverse Hatch*) e **Sementes Raras**.

### 6.3. Aba 3 — Decoração & Upgrades da Ilha
- Móveis exclusivos de temporada (tapetes, quadros, luminárias elementais).
- **Escritura de Expansão da Casa** (desbloqueia interior maior e novos slots na Mochila).

### 6.4. Aba 4 — Vender Recursos (Fechando o Fluxo de Moedas)
- O jogador pode vender excesso de madeira, minérios, peixes pescados com a vara do Pingo, insetos da rede, colheitas da Flora e cristais extras por **Moedas da Ilha**.

---

## 7. Mapeamento Técnico: O que Já Existe vs. Próximos Passos

| Sistema / Recurso | Status Atual no Código | O que Precisa para Completar este Walkthrough |
| :--- | :--- | :--- |
| **9 NPCs + 8 Heróis + IA de Passeio** | Pronto (`CharacterRegistry.js`, `NPCManager.js`) | Distribuir âncoras/instâncias por ilha quando o sistema multi-ilha entrar. |
| **41 Lições Lua + Estúdio de Blocos** | Pronto (`BlocklyLuaSystem.js`, `ScratchBlockEngine.js`) | Fazer missões-chave (ex.: ponte, ninho, comporta de lava) aplicarem efeito direto no `TileMap` ao vivo. |
| **10 Dragões + 4 Skills + Voo + Reverse Hatch** | Pronto (`DragonManager.js`) | Adicionar tabela de vantagem elemental simples e fluxo visual de re-incubação do Ovo Protetor. |
| **Desmaio do Jogador a Pé + Fade-Out → Spawn** | **Novo** | Adicionar HP/Energia do `Player` quando `!player.isMounted`, dano de dragões selvagens, overlay de fade-out e teleporte ao spawn da Ilha Lua. |
| **Remoção do AP** | **Ajuste** | Remover checagens/textos de AP de `DayNightSystem.js`, `CraftingSystem.js` e HUD (mantendo o relógio Dia/Noite intacto). |
| **Unificação de Inventário e Coleta Real** | **Ajuste** | Conectar `CraftingSystem.js` diretamente ao `InventorySystem.js` e ativar coleta real ao usar Pá, Machado, Picareta, Regador, Vara e Rede. |
| **Loja do Cromos (Roupas + Materiais)** | **Novo** | Criar modal Animal Island UI da Loja ligado ao `gold_coin`, `AvatarConfig.js` e `InventorySystem.js`. |
| **Multi-Ilhas (Glacial, Vulcânica, Tempestade)** | **Novo** | Criar presets de mapa JSON + sistema de viagem via Balsa do Barnabé (ou voo) com transição de cena e shaders de bioma (neve, magma, chuva/raios). |
