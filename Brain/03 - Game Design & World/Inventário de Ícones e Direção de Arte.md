# Inventário de ícones e direção de arte da Ilha Lua

Lista de produção para mochila, barra rápida, bancada, Estúdio de Código e recompensas. O lote principal cobre **53 IDs únicos**, reunindo os 13 itens, ferramentas e ovos iniciais, 22 receitas e 41 recompensas das lições. Receitas e lições que entregam o mesmo ID compartilham a arte. Materiais, objetos recolhíveis, ativos de incubação e sementes previstas no catálogo aparecem nas seções seguintes.

## Por que aparece tanta caixa

| Superfície | Resultado atual |
| --- | --- |
| Itens da mochila, detalhe, barra rápida e bolhas de recompensa | A busca tenta primeiro o sprite do próprio ID, depois um ID de posicionamento no mapa. A posição retorna `crate` para vários IDs e oculta os mapeamentos próprios de ícone. No teste com o catálogo inicial do carregador, **49 dos 53 IDs principais** retornaram `crate.png` quando passados ao renderizador da mochila. Os quatro demais retornaram pedra, minério, broto e flor pequena. |
| Abas e barra rápida de ferramentas e ovos | Usam SVGs de ferramenta ou ovo diretamente. O mesmo ID pode ter SVG aqui e virar caixa ao entrar na aba de itens como recompensa. |
| Bancada | Usa SVG por categoria ou chave inferida. Mobílias e estruturas compartilham pictogramas. Ferramentas de receita com chaves ausentes, escada, rampa, incubador e apito recebem o pacote. |
| Estúdio de Código | Lições enviam o ID final diretamente ao catálogo SVG. **40 das 41 recompensas** caem no pacote nessa prévia. O regador tem chave SVG própria. Desafios personalizados também podem inferir um ícone de categoria. |
| Pop-up de novo item | A função existente usa o ID bruto no catálogo SVG. O fluxo atual de conclusão das lições exibe bolhas de recompensa. |

`gold_coin` chega ao caixote pelo mapa direto de sprites, pois o ID intermediário `chest` está ausente do catálogo inicial. O sprite `crate.png` é válido para a caixa real `crate`. Caso exista um baú com ID `chest` em conteúdo adicional, usar um baú baixo de madeira com tampa arredondada e fecho metálico. Para um ID desconhecido, a proposta é um SVG neutro de item com interrogação.

Fontes de implementação: [resolver da mochila](../../src/main.js#L5573), [IDs da mochila](../../src/engine/InventorySystem.js#L10), [bancada](../../src/main.js#L5680), [prévia de recompensa](../../src/main.js#L7632), [bolhas](../../src/ui/RewardBubbleSystem.js#L287).

## Direção visual para o lote

A referência é o **Vector RPG Overworld**, creditado no [README](../../README.md#L186). O cenário tem acabamento de ilustração vetorial 2D em SVG ou PNG rasterizado. As copas das árvores usam massas de verde-lima e esmeralda com contorno verde-petróleo. Caixas e sacos usam âmbar, laranja e marrom quente. Pedras usam faces azul-acinzentadas, sombra roxa e brilho frio. As casas mostram telhado e fachada de frente, com sombra em faixa sob o beiral. O mesmo tratamento deve orientar os objetos novos.

- **Arte de item.** Ilustração vetorial 2D de fantasia aconchegante, com formas fechadas, cores chapadas, curvas limpas, contornos coloridos e sombras desenhadas como formas separadas. Começar com um tom base, uma sombra e um brilho por material. Usar madeira mel e terracota, pedras azul-acinzentadas, folhas verdes e acentos menta ou dourados. Os sprites de [caixa](../../RPG-overworld-tileset/crate.png), [pacote de abóbora](../../RPG-overworld-tileset/seedbag-pumpkin.png), [rocha](../../RPG-overworld-tileset/rock_1.png), [flor](../../RPG-overworld-tileset/flower-blue.png) e [casa](../../RPG-overworld-tileset/house_1.png) dão referência de recorte, contraste e escala de detalhe.
- **Objetos com volume.** Projeção frontal elevada, alinhada à grade. Mostrar a face da frente e a superfície superior quando o volume pedir. Manter portas, postes e paredes verticais e usar a lateral apenas quando a orientação do objeto exigir. Dar profundidade com o topo mais claro, faixas escuras em beirais e recessos e sombra curta junto à base.
- **Ferramentas, peixe e ovos.** Ferramentas alongadas em diagonal ascendente, cabo embaixo à esquerda. Peixe de perfil, cabeça à esquerda e dorso levemente visível. Ovos em pé, com a marca principal na frente e contraste suficiente para distinguir a espécie em tamanho reduzido.
- **Pisos e superfícies.** Vista a 90° para água, lava e pisos. Mostrar uma amostra quadrada com padrão reconhecível. Cascata e fogueira usam vista frontal elevada e um quadro representativo para a miniatura. Manter a orientação original em pontes horizontais e verticais.
- **Entrega proposta.** Manter um mestre vetorial em SVG quando viável e exportar em PNG RGBA transparente. Para miniatura, usar **64 × 64 px**, com cerca de **6 px de margem** e silhueta centralizada. Para o mapa, exportar em múltiplos de **64 px** conforme a ocupação e preservar a posição da base entre quadros. Usar curvas antisserrilhadas no PNG e amostragem suave na miniatura durante a integração. Conferir leitura a **30, 36 e 48 px** sobre creme e menta. Exportar com bordas limpas, sem textura pixelada, granulação, texto, moldura ou cenário incorporado. Nos objetos de mapa, usar sombra de contato quando fizer parte da leitura do volume. A mochila já aplica uma sombra leve por CSS.
- **Símbolos de interface.** Controles, estados, categorias e navegação seguem os SVGs inline da Animal Island UI, `viewBox="0 0 24 24"`, traço simples e sem emojis. As artes da lista representam o conteúdo dos slots e recompensas. O Grimório & Terminal Lua tem um briefing próprio de SVG por ser um desbloqueio de função.

Modelo de prompt para produzir uma peça por vez:

> Ilustração vetorial 2D para o inventário da Ilha Lua, com formas fechadas, curvas limpas, cores chapadas, contornos coloridos, sombra curta e volumes em poucos tons. Representar [item e característica da lista], em [vista indicada], com silhueta clara a 30 px. Objeto isolado e centralizado, com margem livre, fundo transparente, tela de 64 × 64 px, sem texto, cenário ou moldura.

## Lote principal de 53 IDs

A ordem começa pelos recursos e itens iniciais, segue pelos resultados de receitas e termina nos desbloqueios restantes. As especificações de mapa estão no [catálogo de objetos criáveis](<Catalog - Craftable Items, Tiles & Generation Prompts.md>).

### Recursos e itens iniciais

| ID | Direção para a arte |
| --- | --- |
| `wood` | Dois cortes grossos de madeira mel, casca escura e anéis claros na seção. Pode compartilhar arte com `wood_log` após confirmação de que devem representar o mesmo material. |
| `stone` | Pedra Polida, seixo arredondado cinza-azulado com brilho fosco. Reaproveitar `rock_2.png` como base. Também aparece como pedra recolhida no mapa. |
| `iron_ore` | Rocha angulosa escura com veios metálicos prateados bem visíveis. `rock_1.png` serve como referência de volume. |
| `gold_coin` | Duas moedas douradas sobrepostas, com lua crescente em relevo na moeda da frente. |
| `pumpkin_seed` | Reaproveitar `seedbag-pumpkin.png`, pacote âmbar com abóbora na frente. O visual atual é um broto. |
| `sea_bass` | Robalo prateado de perfil, corpo comprido, dorso azul-petróleo e cauda bifurcada. |
| `magic_flower` | Flor Astral, pétalas azul-violeta e centro estrelado claro, duas folhas. Usar `flower-blue.png` como referência. |

### Ferramentas iniciais e de receita

| ID | Direção para a arte |
| --- | --- |
| `tool_axe` | Machado de Ferro, lâmina curta prateada, cabo claro, duas voltas de couro. |
| `tool_pickaxe` | Picareta Mágica, cabeça arqueada e cristal menta no encaixe. |
| `tool_rod` | Vara de Bambu curva, com gomos e boia coral. Pode compartilhar arte com `tool_fishing_rod`. |
| `tool_watering_can` | Corpo de cobre arredondado, alça alta e bico com crivo. Uma arte atende item inicial, receita e lição. |
| `tool_shovel_iron` | Pá de Ferro Rústica, lâmina larga com ponta e cabo de madeira. |
| `tool_axe_woodcutter` | Machado de Lenhador, lâmina larga escura e cabo mais comprido com pega espessa. |
| `tool_pickaxe_miner` | Picareta de Mineração, duas pontas de ferro pesado e cabo de carvalho. |
| `tool_fishing_rod` | Vara de Bambu com linha curta e boia coral, mesma silhueta de `tool_rod`. |
| `tool_bug_net` | Rede de Captura, aro oval de madeira clara, malha creme de baixa densidade e cabo fino. |

### Mobília, construções e acessórios de dragão

| ID | Direção para a arte |
| --- | --- |
| `prop_chair_wood` | Cadeira rústica, encosto de madeira e almofada vermelha. |
| `prop_table_crafting` | Mesa de trabalho, tampo robusto com pergaminho claro e vela dourada. |
| `prop_bed_straw` | Cama baixa, estrado de madeira, palha amarela e manta de pele castanha. |
| `prop_bed_canopy` | Cama alta de quatro postes, dossel azul com acabamento dourado. |
| `prop_tent_adventurer` | Tenda triangular de lona creme, entrada escura à frente, duas estacas. |
| `prop_house_cottage` | Casa de enxaimel, vigas escuras, parede clara, telha terracota e chaminé. |
| `struct_fence_wood_segment` | Cerca com dois postes, ripas horizontais e intervalos visíveis. |
| `struct_fence_wood_gate` | Portão com travessa diagonal e trinco de ferro visível. |
| `struct_bridge_wood_horiz` | Ponte de tábuas leste–oeste, corrimãos de corda nas bordas longas. |
| `struct_bridge_wood_vert` | Ponte norte–sul, tabuleiro comprido na vertical e corrimãos laterais. |
| `struct_lantern_post` | Poste fino em ferro escuro, lanterna de vidro âmbar no topo. |
| `struct_water_well` | Poço circular de alvenaria, telhado baixo e balde suspenso. |
| `struct_stairs_wood` | Degraus de madeira em faixas bem marcadas e balaústres curtos. |
| `struct_ramp_stone` | Plano inclinado de pedra contínuo com contenções laterais em blocos. |
| `prop_dragon_incubator` | Ninho incubador artesanal, anel de galhos e palha com brasas douradas. |
| `dragon_whistle_call` | Apito de osso creme, furo escuro, gravação simples e cordão vermelho. |

### Natureza, terrenos e terminal

| ID | Direção para a arte |
| --- | --- |
| `nature_rock_boulder` | Matacão de base larga, fissura mineral azulada, aparência de formação do mapa. |
| `seed_wheat_packet` | Saco de trigo com espiga dourada na frente. Reaproveitar `seedbag-wheat.png` como base, registrando o ID da lição. |
| `nature_berry_bush` | Arbusto arredondado, folhas em massas largas e três grupos de frutos vermelhos. Referência `bush-red`. |
| `nature_oak_tree` | Carvalho com copa arredondada verde viva e tronco grosso. Referência `tree_2.png`. |
| `nature_pine_tree` | Pinheiro alto, três camadas triangulares verde-escuras. Referência `tree_1.png`. |
| `tile_ground_dirt_track` | Amostra de terra batida em ocre, com cascalho esparso. |
| `tile_ground_cobblestone` | Pedras cinzas irregulares com juntas escuras e poucos pontos de musgo. |
| `tile_ground_wood_planks` | Tábuas horizontais âmbar com emendas e dois pregos grandes. |
| `tile_ground_flower_grass` | Tapete verde com grupos de flores amarelas, azuis e vermelhas. |
| `tile_ground_sand_beach` | Areia dourada clara com ondulações discretas e uma concha. |
| `tile_ground_stone_mosaic` | Mosaico de pedra pálida e ardósia azul com motivo central geométrico. |
| `tile_animated_water_flow` | Água turquesa com duas curvas claras de correnteza, quadro fixo para ícone. |
| `tile_animated_waterfall` | Queda vertical de água azul com espuma branca concentrada na base. |
| `prop_animated_campfire` | Anel de pedras, lenha cruzada e uma chama âmbar em quadro fixo. |
| `tile_animated_lava_bubble` | Magma laranja com bolha clara e crosta de basalto nas bordas. |
| `feature_lua_terminal` | SVG de grimório aberto com chevron e cursor de terminal, com traço Animal Island UI. |

### Ovos iniciais e ovos de lição

| ID | Direção para a arte |
| --- | --- |
| `egg_solar_01` | Ovo Solar da Aurora, casca dourada e marca solar laranja. Usar a mesma arte de item para `egg_solar` e `item_dragon_egg_solar`. |
| `egg_frost_01` | Ovo Glacial dos Icebergs, casca azul-clara facetada, com floco branco. Compartilhar com `egg_frost` e `item_dragon_egg_frost`. |
| `dragon_egg_earth` | Ovo de Terra, casca basáltica pesada e fissuras esmeralda. |
| `dragon_egg_tide` | Ovo de Maré, casca perolada azul-marinho com escamas largas. |
| `dragon_egg_wind` | Ovo de Vento, casca azul-celeste e espiral dourada de vento. Reutilizável para Zephyr. |

## Cenários pendentes de cadastro e arte

O cruzamento entre bancada, lições e `AssetLoader` encontrou **41 IDs únicos de receita ou recompensa**, todos ausentes do cadastro inicial pelo ID exato. **29 descrevem cenários colocáveis** no catálogo de design. Os outros 12 são seis ferramentas, um pacote de sementes, três ovos, um apito e o terminal. O pacote de trigo já tem sprite equivalente. Ferramentas, ovos, apito e terminal seguem seus briefings de item ou função. A escolha de permitir uso no cenário para sementes, ovos ou apito depende da interação prevista para cada item.

Para os cenários abaixo, a conclusão exige uma miniatura e um sprite de mundo registrado com camada, footprint, ponto de apoio e colisão ou efeito apropriado. Os footprints são os previstos no catálogo de design. Quando o equivalente existente tem outra medida, confirmar o encaixe antes de decidir pelo reaproveitamento.

| ID | Footprint previsto | Arte e integração pendentes |
| --- | --- | --- |
| `prop_chair_wood` | 1×1 | Criar cadeira de frente elevada e cadastrar base no piso. |
| `prop_table_crafting` | 1×1 | Criar bancada com tampo e pergaminho, cadastrar área de interação. |
| `prop_bed_straw` | 1×2 | Criar cama simples com cabeceira e coberta. |
| `prop_bed_canopy` | 2×2 | Criar cama com dossel e testar sobreposição das colunas. |
| `prop_tent_adventurer` | 2×2 | Criar tenda de lona e recortar a entrada. |
| `prop_house_cottage` | 4×4 | Adaptar as proporções de `house-1` para a casa de enxaimel prevista, com telhas terracota e fachada clara. |
| `struct_fence_wood_segment` | 1×1 | Criar módulo repetível com pontos de junção nas bordas. |
| `struct_fence_wood_gate` | 1×1 | Criar peça compatível com a cerca e definir estados conforme a interação. |
| `struct_bridge_wood_horiz` | 2×1 | Criar travessia horizontal e alinhar as extremidades às margens. |
| `struct_bridge_wood_vert` | 1×2 | Criar travessia vertical com corrimãos laterais. |
| `struct_lantern_post` | 1×2 | Criar poste com sombra na base e vidro iluminado. |
| `struct_water_well` | 2×2 | Criar poço com abertura circular, balde e cobertura. |
| `struct_stairs_wood` | 1×1 | Reaproveitar ou adaptar `stairs-north`, `stairs-east` e `stairs-south`, com orientação explícita. |
| `struct_ramp_stone` | 1×2 previsto no catálogo | Produzir uma família nova de rampas de pedra em três orientações. Ver a lista de produção abaixo. |
| `prop_dragon_incubator` | 2×2 | Criar ninho artesanal de galhos e brasas, vinculando-o à incubação. A incubadora térmica existente é outro objeto, de 1×1. |
| `nature_rock_boulder` | 1×1 | Usar `rock-1` como base visual e acrescentar veios de minério. |
| `nature_berry_bush` | 1×1 | Reaproveitar `bush-red` via associação explícita se o comportamento for equivalente. |
| `nature_oak_tree` | 2×3 | Reaproveitar a família visual de `tree-2` e cadastrar colisor no tronco. |
| `nature_pine_tree` | 2×3 | Adaptar `tree-1` como base. Diferenciar a copa em camadas se o pinheiro precisar de silhueta própria. |
| `tile_ground_dirt_track` | 1×1 | Reusar a família de terra e caminhos e definir as transições com a grama. |
| `tile_ground_cobblestone` | 1×1 | Criar padrão modular de pedras cinza com juntas e musgo. |
| `tile_ground_wood_planks` | 1×1 | Criar padrão modular de tábuas, com emendas deslocadas. |
| `tile_ground_flower_grass` | 1×1 | Adaptar os tiles de grama com flores de leitura simples. |
| `tile_ground_sand_beach` | 1×1 | Criar superfície de areia e prever bordas de transição com o terreno vizinho. |
| `tile_ground_stone_mosaic` | 1×1 | Criar padrão modular azul e creme, com motivo alinhado às bordas. |
| `tile_animated_water_flow` | 1×1 | Associar a recompensa à água procedural `water-wind-waker`. |
| `tile_animated_waterfall` | 1×3 | Três segmentos empilháveis de 1×1 com oito quadros sincronizados por segmento. Usar a paleta da água procedural, com reflexos alongados nas três partes e espuma branca na base. |
| `prop_animated_campfire` | 1×1 | Criar ciclo da chama com base de pedra estável entre quadros. |
| `tile_animated_lava_bubble` | 1×1 | Associar a recompensa à lava procedural `magma-animated`. |

### Rampas a produzir

Retirar `ramp_east.png`, `ramp_north.png` e `ramp_south.png` do conjunto ativo na integração das substitutas. A família nova segue a linguagem vetorial do cenário, com pedra azul-acinzentada, contorno colorido, superfície contínua e sombras chapadas nas laterais. Usar os tiles de pedra e as bordas do terreno como referência.

| Variante a produzir | Direção da arte |
| --- | --- |
| Rampa de pedra leste | Subida para a direita, com encaixes alinhados nas extremidades leste e oeste. |
| Rampa de pedra norte | Subida para cima na tela, com a base visível no primeiro plano. |
| Rampa de pedra sul | Subida para baixo na tela, com a borda elevada visível no primeiro plano. |

Na troca, conferir os IDs cadastrados, os mapas salvos e a transição de altura nos dois sentidos de cada rampa. As três imagens pertencem ao mesmo desbloqueio `struct_ramp_stone`.

### Cenários e entidades que já têm SVG gerado

| IDs | Estado e direção |
| --- | --- |
| `water-wind-waker`, `magma-animated` | Terrenos base que usam SVG e efeitos da engine. A água está no mapa inicial. Validar a aparência em execução antes de trocar arte, preservando ondas e animação. |
| `struct_egg_incubator` | Incubadora térmica colocável. Redesenhar como objeto do mundo no estilo vetorial, com cúpula azul, base escura e ovo visível. |
| `struct_dragon_nest_solar`, `struct_dragon_nest_magma`, `struct_dragon_nest_frost`, `struct_dragon_nest_forest`, `struct_dragon_nest_generic` | Cinco ninhos com SVG gerado pelo mesmo molde. Criar corpo, base e material próprios por variante conforme os briefings abaixo. |
| `item_dragon_egg_solar`, `item_dragon_egg_frost`, `item_dragon_egg_magma`, `item_dragon_egg_lunar` | Quatro ovos colocáveis com SVG gerado. Usar as artes por espécie e uma versão de mundo se a escala do ovo exigir. |
| `training_dummy_straw` | Espantalho de treino colocável com SVG gerado. Criar boneco de palha com poste e base, preservando a leitura de alvo. |
| `character-spawn` e colisores invisíveis | Marcadores funcionais do editor. Manter pictograma e sobreposição de edição. |
| `dragon_fly_solar`, `dragon_land_boulder`, `dragon_land_magma`, `dragon_land_forest`, `dragon_water_coral`, `dragon_water_frost`, `dragon_water_abyss`, `dragon_mythic_lua` | A gaveta cadastra essas oito espécies com a mesma silhueta de SVG gerada. Usar sprite representativo de cada espécie na miniatura quando disponível. Essa verificação é da gaveta, pois a renderização de dragões em jogo tem caminhos próprios. Storm e Zephyr já usam arquivos específicos na gaveta. |

No catálogo inicial, todos os caminhos de PNG do tileset referenciados nos metadados e nos frames existem em disco. A pendência acima é cadastro de novos IDs, associação a arte existente ou substituição visual dos objetos gerados.

## Materiais de receita

A bancada mantém seis materiais em seu estoque interno. `iron_ore` já está no lote principal. Os outros cinco têm briefings próprios caso ganhem miniaturas na interface.

| ID | Direção para a arte |
| --- | --- |
| `wood_log` | Tora curta com anéis e casca bem marcados, com opção de reutilizar a arte de `wood`. |
| `soft_hay` | Feixe de palha dourada atado ao centro com fibra verde-oliva. O fardo `haybale` serve como referência. |
| `fire_stone` | Pedra vulcânica escura com núcleo incandescente laranja. |
| `leather` | Couro castanho dobrado, borda irregular de recorte. |
| `bronze_buckle` | Fivela bronze com inclinação leve, abertura vazada e pino visível. |

## Objetos recolhíveis com visual existente

O filtro de movimentação aceita **17 IDs** do catálogo inicial do carregador. Os sprites atuais já dão miniaturas fiéis. Reaproveitar e só redesenhar quando o recorte ou legibilidade no slot pedir ajuste. Testar o filtro e o recorte de cada asset novo cadastrado no editor.

| IDs | Arte existente e tratamento |
| --- | --- |
| `crate` | `crate.png`, caixote laranja de madeira com frente marcada. Manter para o próprio objeto. |
| `cabbage` | `cabbage.png`, cabeça de repolho com folhas sobrepostas. |
| `flower-blue`, `flower-red`, `flower-white`, `flower-small-1`, `flower-small-2` | PNGs da família `flower-*`. Preservar cor e tamanho relativo. As duas flores pequenas usam `flower-small_1.png` e `flower-small_2.png`. |
| `mushroom-1`, `mushroom-2`, `mushroom-3` | PNGs `mushroom_1.png` a `mushroom_3.png`. Preservar o formato do chapéu e a cor de cada variante. |
| `seedbag-cabbage`, `seedbag-corn`, `seedbag-pumpkin`, `seedbag-tomato`, `seedbag-turnip` | PNGs homônimos. Usar o motivo da cultura no pacote. O de abóbora também atende `pumpkin_seed`. |
| `sign` | `sign.png`, placa de madeira com suporte. |
| `struct_egg_incubator` | SVG gerado pelo jogo, com cúpula azul translúcida, ovo dentro e base escura. Se ganhar PNG, manter essas três massas. |

## Ovos, ninhos e sementes complementares

O editor já tem quatro ovos avulsos e cinco ninhos em SVG. Solar e Glacial têm arte compartilhada no lote principal. Os outros ovos abaixo completam uma proposta por espécie. Atualmente o retorno do dragão para ovo reusa apenas dois desenhos no inventário. Usar `speciesId` como chave visual para diferenciar as espécies e cobrir IDs de instância.

| Ovo ou espécie | Direção para a arte |
| --- | --- |
| `item_dragon_egg_magma` / `dragon_land_magma` | Ovo de Magma, casca carvão com duas fissuras largas em vermelho e laranja. |
| `item_dragon_egg_lunar` / `dragon_mythic_lua` | Ovo Mítico da Lua, casca perolada lavanda, crescente dourado e manchas azul-escuras. |
| `dragon_land_forest` | Ovo da Floresta, casca verde-musgo e uma nervura de folha clara. |
| `dragon_fly_storm` | Ovo da Tempestade, casca índigo com raio amarelo largo e base acinzentada. |
| `dragon_water_coral` | Ovo de Coral, casca turquesa com leque de coral rosado. |
| `dragon_water_abyss` | Ovo Abissal, casca azul-profunda e três marcas bioluminescentes menta. |
| `dragon_fly_solar`, `dragon_water_frost`, `dragon_fly_zephyr`, `dragon_land_boulder` | Reusar respectivamente as propostas Solar, Glacial, Vento e Terra. Maré permanece um item da lição, com arte própria. |

| ID | Direção para a arte |
| --- | --- |
| `struct_dragon_nest_solar` | Ninho de gravetos castanhos, palha dourada e ovo solar. |
| `struct_dragon_nest_magma` | Ninho de obsidiana e galhos chamuscados, com ovo de magma. |
| `struct_dragon_nest_frost` | Ninho com aro azul de gelo e ovo glacial facetado. |
| `struct_dragon_nest_forest` | Ninho de musgo e folhas largas envolvendo ovo verde. |
| `struct_dragon_nest_generic` | Ninho rústico de gravetos e palha com ovo dos ventos. |
| `seed_oak_sapling` | Bolota castanha com broto de duas folhas. Prevista no catálogo de design. |
| `seed_pine_cone` | Pinha dourada com escamas largas e broto de agulhas. Prevista no catálogo de design. |
| `seed_berry_bush` | Pacote de juta com três frutos vermelhos na face. Previsto no catálogo de design. |

Os retratos dos dragões seguem em produção manual. Os SVGs desta entrega incluem os ovos por espécie e os ninhos.

## Encaixe das imagens no jogo

1. Usar o ID ou alias explícito de arte para resolver miniaturas. Consultar o sprite do próprio objeto como reaproveitamento. Usar o pictograma genérico apenas quando faltar uma arte específica.
2. Aplicar o mesmo resolvedor aos detalhes e slots da mochila, às abas de ferramenta e ovo, à barra rápida, à bancada, à prévia de lição e às bolhas. Manter o tamanho previsto em cada superfície.
3. Resolver o tile colocável pelo ID cadastrado ou por uma associação explícita. Habilitar a colocação somente quando essa resolução devolver metadados válidos. Para cada cenário, verificar prévia de colocação, camada, encaixe, colisão, interação e restauração após salvar e recarregar o mundo.
4. Conferir itens salvos com `assetId`, `tileId` e chaves antigas, ovos com ID gerado por instância, caixa real, regador nos slots, na bancada e na prévia da lição, e imagem ausente. Para conteúdo customizado, consultar o cadastro do mundo ou a recompensa que forneceu o ID.

A cobertura numérica é do conteúdo cadastrado no repositório. Mundos importados, conteúdo cadastrado no editor em tempo de execução, recompensas personalizadas e saves remotos podem acrescentar IDs.
