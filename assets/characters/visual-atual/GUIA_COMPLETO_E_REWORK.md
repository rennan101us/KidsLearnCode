# Guia Completo do Visual Atual & Prompts de Rework dos Personagens (Identidade Visual dos Dragões)

> **Diretório de Referência:** `assets/characters/visual-atual/`  
> **Prancha Visual Atual:** [catalogo-completo.svg](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/assets/characters/visual-atual/catalogo-completo.svg)  
> **Motores de Origem:** `ModularAvatarRenderer.js`, `SkeletonRig.js`, `NPCAppearanceGenerator.js`, `AvatarConfig.js`, `CharacterRegistry.js` e `CharacterTopSvgAssets.js`  
> **Direção do Rework:** Humanoides estilizados no sistema modular/cutout em SVG (vistas Frontal, Costas e Perfil Lateral), elevando o acabamento para a **identidade visual real dos dragões de `assets/Dragon/`** — arte vetorial flat *lineless* (sem contornos pretos pesados), camadas orgânicas com sombreamento tonal suave em 2 tons, olhos grandes expressivos e acessórios temáticos.

---

## Sumário

1. [DNA Visual dos Dragões (Alvo do Rework)](#1-dna-visual-dos-dragões-alvo-do-rework)
2. [Arquitetura Atual: Divisões, Camadas e Animações](#2-arquitetura-atual-divisões-camadas-e-animações)
3. [Aparência Atual e Temática de Todos os Personagens (18)](#3-aparência-atual-e-temática-de-todos-os-personagens-18)
4. [Catálogo Completo de Roupas (`assets/Tops/` — 8 Categorias / 70 Variações)](#4-catálogo-completo-de-roupas-assetstops--8-categorias--70-variações)
5. [Prompts de Rework — Sistema Base, Módulos e Roupas](#5-prompts-de-rework--sistema-base-módulos-e-roupas)
6. [Prompts de Rework Individuais — 9 NPCs Mestres e 9 Heróis](#6-prompts-de-rework-individuais--9-npcs-mestres-e-9-heróis)

---

## 1. DNA Visual dos Dragões (Alvo do Rework)

A análise direta dos SVGs oficiais em `assets/Dragon/` (como `dragon_land_forest`, `dragon_mythic_lua`, `dragon_fly_zephyr`, `dragon_water_abyss` e `dragon_land_magma`) revela a identidade visual real do jogo, que deve guiar todo o rework dos personagens:

| Pilar Visual | Como é nos Dragões (`assets/Dragon/`) | O que muda nos Personagens atuais |
| :--- | :--- | :--- |
| **Traço / Contorno** | **100% Lineless Vector** (formas vetoriais limpas definidas pelo contraste de cor, sem outlines pretos grossos). | Manter *lineless*, mas substituir formas geométricas rígidas (retângulos/círculos puros em calças e sapatos) por curvas Bézier orgânicas e silhuetas ricas. |
| **Sombreamento** | **Cel-shading plano de 2 tons** (cor base + forma de sombra mais escura da mesma matriz tonal em dobras, pescoço, axilas, bainhas e mechas de cabelo). | Hoje o corpo e roupas são quase 100% monocromáticos chapados; o rework adiciona volume suave em 2 tons em todas as camadas. |
| **Olhos** | **Olhos grandes amendoados/ovais** com esclera branca limpa, íris colorida vibrante, pupila azul-marinho/grafite profunda, pálpebra superior fina escura e 1–2 brilhos brancos nítidos. | Evoluir os 20 pares de olhos para a mesma hierarquia de camadas e expressividade dos olhos dos dragões. |
| **Bochechas (Blush)** | **Oval pastel rosado/pêssego suave** posicionado abaixo do canto externo dos olhos. | Padronizar o blush suave sem opacidade agressiva, harmonizado com cada tom de pele. |
| **Detalhes & Acessórios** | Camadas sobrepostas orgânicas (folhas, flores, runas douradas suaves, penas, chifres, selas) que contam a história do elemento sem poluir a silhueta. | Adicionar **camada de acessórios temáticos** (chapéu/tiara/óculos estilizados/capa/avental/ferramenta) para distinguir profissões dos NPCs e classes dos Heróis. |
| **Proporção Chibi** | Cabeça expressiva (~42% a 45% da altura total), membros compactos e arredondados, leitura clara mesmo em zoom afastado no mapa 2D. | Manter a altura base compatível com `Base_char_flat.svg` (canvas `2500x2500`, altura útil ~`1738px`), refinando pescoço, ombros, mãos e calçados. |

---

## 2. Arquitetura Atual: Divisões, Camadas e Animações

### 2.1. Divisão Anatômica e Espaço de Coordenadas (`Base_char_flat.svg`)

Todo personagem é montado sobre o espaço vetorial lógico de **`2500 x 2500` unidades** (escalado dinamicamente no jogo por `scale * (265 / 1738)` com âncora centralizada em `(-1250, -410)`):

| Camada / Parte | Pivô Local (`x, y`) | Origem Atual | Observação Técnica |
| :--- | :---: | :--- | :--- |
| **Sombra no Chão** | `(1250, 2140)` | Procedural (`ellipse 420x130`) | `rgba(0,0,0,0.22)`, escala oscila no `idle` e zera no `riding`. |
| **Cabelo Traseiro** | `(1250, 760)` | `CharacterSvgAssets.js` (`backSvgContent`) | Presente hoje em `head_12`, `head_14`, `head_20`; renderizado atrás do corpo. |
| **Perna + Pé Esquerdo** | `(1145, 1600)` | `Base_char_flat.svg` + procedural | Articula no quadril esquerdo; ocultada no perfil lateral quando `state === 'riding'`. |
| **Perna + Pé Direito** | `(1355, 1600)` | `Base_char_flat.svg` + procedural | Articula no quadril direito. |
| **Pescoço e Tronco** | `(1250, 1450)` | `Base_char_flat.svg` | Pescoço `240x180`, tronco orgânico; recebe a pelve da calça/saia. |
| **Braço + Mão Esq.** | `(-130, -255)` rel. ao tronco | `Base_char_flat.svg` | Mão circular `r=62` em `(-300, 405)`; manga acoplada ao mesmo pivô. |
| **Braço + Mão Dir.** | `(+130, -255)` rel. ao tronco | `Base_char_flat.svg` | Espelhado; manga curta (`short`/`puffy`) ou longa (`long`). |
| **Cabeça + Cabelo Frontal** | `(1250, 760)` | `assets/characters/Heads/` (`20` cabeças) | Em `head_12`, `head_14`, `head_15` aplica `HAIR_CLIP_Y` (`430`/`455`) para o cabelo longo passar atrás dos ombros. |
| **Feições Faciais** | Relativo à cabeça `(0,0)` | `Blush` (`y=135`), `Eyes` (`y=15`), `Nose` (`y=110`), `Mouth` (`y=225`) | Renderizadas somente em `south` e `east` (ocultas em `north`). |
| **Óculos / Acessórios** | Relativo à cabeça `(0,0)` | Procedural (`drawGlasses`) | Estilos: `round_wire`, `square_frame`, `sunglasses_cool`, `monoculo` (e `none`). |
| **Pescoço Frontal + Top** | `(1250, 1450)` | `assets/Tops/` (`torso` ou `full`) | Desenhados *depois* da cabeça nas vistas `south`/`east` para que a gola cubra a base do pescoço e cabelos longos. |

### 2.2. Ordem de Empilhamento (Z-Index) por Direção

```mermaid
flowchart LR
    subgraph SOUTH["Vista Frontal (south) e Lateral (east/west)"]
        S0["0. Sombra + Cabelo Traseiro"] --> S1["1. Pernas, Calças e Calçados"]
        S1 --> S2["2. Pescoço, Tronco e Pelve"]
        S2 --> S3["3. Braços, Mãos e Mangas"]
        S3 --> S4["4. Cabeça, Feições e Óculos"]
        S4 --> S5["4.1 Pescoço Frontal + 4.2 Top/Gola"]
        S5 --> S6["5. Braços na Frente (só em celebrate)"]
    end

    subgraph NORTH["Vista Traseira (north)"]
        N0["0. Sombra"] --> N1["1. Braços (atrás)"]
        N1 --> N2["2. Pernas, Calças e Calçados"]
        N2 --> N3["3. Tronco + Camisa Flat (costas)"]
        N3 --> N4["4. Cabeça (cor do cabelo) + Cabelo Traseiro"]
    end
```

> **Nota Importante para o Rework (Limitação Atual da Vista Lateral):**  
> Hoje, em `renderEast()`, o motor reutiliza `drawHeadBase(ctx, cfg, 'south')` e `drawFaceFeatures(ctx, cfg, 'south')`, exibindo o rosto frontal mesmo quando o personagem anda para os lados. No rework, os prompts preveem **vista lateral verdadeira (perfil 3/4 ou lateral)** para cabeça, olhos, cabelo e tronco, elevando drasticamente a fidelidade ao lado dos dragões (que já possuem `flying/`, `flying_south_front/` e `flying_north_back/`).

### 2.3. Sistema de Animações (`SkeletonRig.js` + `ModularAvatarRenderer.js`)

O motor não usa spritesheets fixos nos personagens; ele anima o esqueleto proceduralmente em tempo real a partir de `state`, `direction` (`south`, `north`, `east`, `west` — sendo `west` o espelhamento horizontal `scale(-1, 1)` de `east`) e `time`:

| Estado (`state`) | Comportamento Procedural no Esqueleto (`SkeletonRig.js`) | Frequência / Curvas |
| :--- | :--- | :--- |
| **`idle`** | Respiração suave do tronco (`root.y ± 0.8`), balanço leve da cabeça (`head.rot ± 0.03 rad`), braços abertos suavemente (`arm_l +0.08`, `arm_r -0.08`, com leve inclinação frontal em `east`), sombra pulsando (`±3%`). | `sin(time * 3.0)` (respiração) e `sin(time * 1.5)` (cabeça). |
| **`walk`** | **Frente/Costas (`south`/`north`):** sem rotação lateral; pernas alternam elevação vertical pura (`hip.y` sobe até `-9` unidades), tronco faz *bob* (`2.0px`), braços oscilam `±0.275 rad`.<br>**Lateral (`east`/`west`):** cabeça e tronco ficam estáticos (`0`), pernas balançam em pêndulo (`±0.55 rad`) com flexão de joelho (`+0.35 rad`) e braços balançam em oposição (`±0.50 rad`). | `walkFreq = 8.0 Hz`. |
| **`run`** | Mesma lógica do `walk`, com amplitude e velocidade maiores (`legAmp = 0.85`, `armAmp = 0.90`, `bobAmp = 3.5`) e leve inclinação corporal (`bodyTilt = 0.22` lateral / `0.08` frontal). | `walkFreq = 14.0 Hz`. |
| **`craft`** | Movimento alegre de bancada (estilo Animal Crossing): tronco e cabeça saltitam rapidamente, braços erguidos à frente (`±0.7 rad`) alternando para cima e para baixo (`±0.35 rad`) com mãos rotacionando (`±0.4 rad`). | `sin(time * 16.0)` (braços) e `sin(time * 8.0)` (cabeça). |
| **`riding`** | Pose sentada estática adaptada ao socket de montaria do dragão: `root.y = 80`, sombra desativada (`scale = 0`). Em `east`: perna distal oculta, perna visível dobrada (`hip +0.98`, `leg -0.75`), braços estendidos segurando rédeas (`-0.48`). Em `south`/`north`: pernas abertas sobre a sela (`±0.55`). | Estática (acompanha o movimento do dragão). |
| **`celebrate`** | Braços levantados acima da cabeça (`±1.8 rad ± 0.24 rad`) desenhados na camada frontal (passo 5, acima da cabeça). | `sin(time * 12.0)`. |
| **Piscar Natural** | `getBlinkFactor(time, seed)` em `ModularAvatarRenderer.js`: cada personagem tem um ciclo único determinístico (`3.2s` a `5.0s`), fechando os olhos por `160ms` (escala vertical `scaleY` até `0.04`) com 25% de chance de piscada dupla. | Independente do `state` (ativo em `south` e `east`). |

### 2.4. Peças Procedurais de Pernas, Calçados e Óculos

- **Bottoms (`bottomStyle` — 9 estilos):** `shorts_denim`, `shorts_bermuda`, `shorts_esporte` (listra branca lateral), `shorts_praia` (cós elástico), `pants_cargo` (bolso lateral `#1d4ed8` e cinto `#1e293b`), `skinny_jeans` (botão dourado `#f59e0b`), `wide_leg` (perna larga reta + botão dourado), `calca_jogger` (cordão branco + punho escuro), `skirt_pleated` (saia plissada com linhas diagonais claras), `saia_longa` (saia longa fluida).
- **Calçados (`shoesStyle` — 3 estilos):** `sneakers_classic` (tênis com sola e biqueira brancas), `boots_hunter` (bota alta com fivela dourada `#f59e0b` e sola `#0f172a`), `sandals_beach` (sandália aberta com tiras brancas em V).
- **Óculos (`glassesStyle` — 4 estilos):** `round_wire` (lentes redondas), `square_frame` (armação quadrada), `sunglasses_cool` (óculos escuros arredondados), `monoculo` (lente única no olho direito com correntinha curva).

---

## 3. Aparência Atual e Temática de Todos os Personagens (18)

### 3.1. NPCs Mestres da Ilha Lua (9)

Todos os 9 NPCs Mestres possuem configurações artesanais fixas em `MASTER_NPC_CONFIGS` (`NPCAppearanceGenerator.js`) e atuam como professores de programação Lua/Blockly em suas respectivas áreas:

| # | ID & Arquivo SVG | Nome & Temática | Aparência Atual (Peças & Paleta Hex) |
| :-: | :--- | :--- | :--- |
| 1 | `npc_monkey_builder` ([SVG](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/assets/characters/visual-atual/npcs/npc_monkey_builder_bambu.svg)) | **Bambu, o Engenheiro** — Mestre Construtor, Mobília & Casas. Personalidade enérgica, prática e acolhedora. | Pele `#ffd0a8` · Cabelo curto despojado `head_07` castanho médio `#684022` · Olhos `olhos_6` âmbar `#d97706` · Nariz `nariz_1` · Boca `boca_2` · Blush `blush_1` · Suéter `top_sweater` terracota `#c2410c` / pêssego `#fed7aa` · Calça cargo `#78350f` · Botas `#78350f` · Óculos redondos `round_wire` `#5c3c26`. |
| 2 | `npc_bull_blacksmith` ([SVG](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/assets/characters/visual-atual/npcs/npc_bull_blacksmith_brutus_da_bigorna.svg)) | **Brutus da Bigorna** — Ferreiro Real, Metal & Fogo. Forte, direto e exigente com precisão. | Pele castanha `#9e5932` · Penteado robusto `head_14` preto ônix `#1f242b` · Olhos `olhos_3` castanho `#8C501D` · Nariz `nariz_3` · Boca séria `boca_4` · Sem blush · Regata `top_sleeveless` couro `#78350f` / `#fed7aa` · Calça cargo carvão `#334155` · Botas `#451a03` · Sem óculos. |
| 3 | `npc_rabbit_farmer` ([SVG](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/assets/characters/visual-atual/npcs/npc_rabbit_farmer_flora_dos_brotos.svg)) | **Flora dos Brotos** — Herbalista, Frutas & Flora da Ilha. Carinhosa, solar e ligada à natureza. | Pele pêssego `#f8b88b` · Cabelo longo ondulado `head_12` ruivo acobreado `#a63a1e` · Olhos `olhos_2` esmeralda `#16a34a` · Nariz `nariz_1` · Boca alegre `boca_1` · Blush/sardas `blush_3` · Manga longa `top_long_sleeve` esmeralda `#059669` / dourado `#fef08a` · Saia plissada `#064e3b` · Botas `#78350f`. |
| 4 | `npc_alligator_ferryman` ([SVG](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/assets/characters/visual-atual/npcs/npc_alligator_ferryman_barnabe.svg)) | **Barnabé, o Barqueiro** — Cercados, Portões, Pontes e Travessia Marítima (presente nos 4 cais). Calmo, experiente e navegador. | Pele bronzeada `#e59e6d` · Cabelo `head_03` castanho escuro `#3d2314` · Olhos `olhos_5` teal `#0d9488` · Nariz `nariz_2` · Boca `boca_3` · Sem blush · Camiseta `top_tee` azul-marinho `#1e3a8a` / celeste `#93c5fd` · Shorts jeans `#172554` · Sandálias `#78350f`. |
| 5 | `npc_penguin_angler` ([SVG](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/assets/characters/visual-atual/npcs/npc_penguin_angler_pingo_dos_icebergs.svg)) | **Pingo dos Icebergs** — Guia Glacial, Gelo & Elementos Aquáticos. Entusiasmado, divertido e polar. | Pele clara quente `#ffd0a8` · Cabelo `head_02` azul oceano `#2563eb` · Olhos `olhos_1` safira `#2563eb` · Nariz `nariz_1` · Boca animada `boca_5` · Blush frio azulado `blush_1` · Suéter `top_sweater` turquesa `#0891b2` / dourado `#fef08a` · Calça cargo `#164e63` · Botas laranja `#ea580c`. |
| 6 | `npc_chameleon_magician` ([SVG](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/assets/characters/visual-atual/npcs/npc_chameleon_magician_cromos.svg)) | **Cromos, o Tecelão de Cores** — Pisos, Pavimentações & Terrenos. Excêntrico, artístico e cromático. | Pele muito clara `#ffdfc4` · Cabelo espetado `head_16` lavanda `#a855f7` · Olhos `olhos_7` ametista `#9333ea` · Nariz `nariz_4` · Boca `boca_2` · Blush lilás `blush_1` · Manga bufante `top_puffy_sleeve` violeta `#7c3aed` / lilás `#fbcfe8` · Calça cargo `#4c1d95` · Tênis menta `#19c8b9` · Óculos redondos dourados `#d97706`. |
| 7 | `npc_shark_surfer` ([SVG](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/assets/characters/visual-atual/npcs/npc_shark_surfer_kai.svg)) | **Kai, o Tubarão das Ondas** — Infraestrutura da Vila, Desníveis & Poços. Descolado, radical e praiano. | Pele morena `#c97d4c` · Cabelo praiano `head_04` loiro `#f3c457` · Olhos `olhos_4` turquesa `#0891b2` · Nariz `nariz_2` · Boca `boca_1` · Blush `blush_1` · Camiseta `top_tee` laranja sunset `#ea580c` / amarelo `#fde047` · Shorts jeans `#2563eb` · Sandálias `#78350f` · Óculos escuros `sunglasses_cool` `#1e293b`. |
| 8 | `npc_owl_professor` ([SVG](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/assets/characters/visual-atual/npcs/npc_owl_professor_dr_arquimedes.svg)) | **Dr. Arquimedes** — Grão-Mestre da Academia, Fogo & Terminal Lua. Erudito, sábio e estelar. | Pele clara quente `#ffd0a8` · Cabelo com mechas `head_09` cinza prata `#94a3b8` · Olhos focados `olhos_13` castanho `#8C501D` · Nariz `nariz_3` · Boca `boca_6` · Sem blush · Manga longa `top_long_sleeve` índigo noturno `#312e81` / ciano `#38bdf8` · Calça cargo `#1e1b4b` · Botas `#0f172a` · Óculos redondos dourados `#d97706`. |
| 9 | `npc_turtle_elder` ([SVG](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/assets/characters/visual-atual/npcs/npc_turtle_elder_mestre_casco.svg)) | **Mestre Casco** — Guardião Ancestral, Ovos & Ninhos de Dragão. Sereno, sábio e guardião das tradições dracônicas. | Pele castanha `#9e5932` · Cabelo `head_01` platinado ancestral `#faeed1` · Olhos serenos `olhos_10` âmbar `#d97706` · Nariz `nariz_1` · Boca `boca_2` · Blush `blush_1` · Suéter `top_sweater` esmeralda `#059669` / dourado `#fef08a` · Calça cargo `#064e3b` · Sandálias `#78350f`. |

### 3.2. Heróis da Ilha & Avatar Padrão (9)

Os 8 Heróis da Ilha aparecem no mundo conforme o ciclo Dia/Noite (`timeOfDay: 'day' | 'night'`) e representam 4 arquétipos em pares (Dia: Caçadores e Arqueiros; Noite: Vampiros e Magos), além do Avatar Padrão do jogador:

| # | ID & Arquivo SVG | Nome, Arquétipo & Turno | Aparência Atual (Peças & Paleta Hex) |
| :-: | :--- | :--- | :--- |
| 10 | `char_wolf_hunter_m` ([SVG](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/assets/characters/visual-atual/herois/char_wolf_hunter_m_ragnar.svg)) | **Ragnar, o Caçador** — Guardião da Floresta & Rastreador (`day`). | Pele bronzeada `#e59e6d` · Cabelo arrepiado `head_08` castanho escuro `#3d2314` · Olhos `olhos_3` âmbar `#d97706` · Nariz `nariz_2` · Boca `boca_4` · Regata `top_sleeveless` couro `#78350f` / `#fed7aa` · Calça cargo `#451a03` · Botas `#3d2314`. |
| 11 | `char_wolf_hunter_f` ([SVG](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/assets/characters/visual-atual/herois/char_wolf_hunter_f_lyra.svg)) | **Lyra, a Rastreadora** — Exploradora de Trilhas Selvagens (`day`). | Pele pêssego `#f8b88b` · Penteado `head_05` castanho médio `#684022` · Olhos `olhos_4` esmeralda `#16a34a` · Nariz `nariz_1` · Boca `boca_1` · Blush/sardas `blush_3` · Manga longa `top_long_sleeve` couro `#78350f` / `#fed7aa` · Shorts `#334155` · Botas `#451a03`. |
| 12 | `char_bat_vampire_m` ([SVG](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/assets/characters/visual-atual/herois/char_bat_vampire_m_vlad.svg)) | **Vlad, o Andarilho Noturno** — Guardião das Sombras & Noite (`night`). | Pele pálida `#ffdfc4` · Penteado elegante `head_10` preto ônix `#1f242b` · Olhos `olhos_14` rubi `#dc2626` · Nariz `nariz_3` · Boca `boca_6` · Suéter `top_sweater` escarlate `#b91c1c` / carvão `#1e293b` · Calça cargo `#0f172a` · Botas `#0f172a`. |
| 13 | `char_bat_vampire_f` ([SVG](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/assets/characters/visual-atual/herois/char_bat_vampire_f_carmilla.svg)) | **Carmilla, a Dama das Sombras** — Erudita da Meia-Noite (`night`). | Pele pálida `#ffdfc4` · Cachos góticos `head_15` preto `#1f242b` · Olhos `olhos_15` ametista `#9333ea` · Nariz `nariz_1` · Boca `boca_3` · Blush lilás `blush_1` · Manga bufante `top_puffy_sleeve` violeta `#7c3aed` / `#1e293b` · Saia plissada `#4c1d95` · Botas `#1e1b4b`. |
| 14 | `char_eagle_archer_m` ([SVG](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/assets/characters/visual-atual/herois/char_eagle_archer_m_zephyr.svg)) | **Zephyr, o Vigia dos Ventos** — Sentinela Celeste & Arqueiro (`day`). | Pele clara quente `#ffd0a8` · Cabelo `head_04` loiro dourado `#f3c457` · Olhos `olhos_8` safira `#2563eb` · Nariz `nariz_2` · Boca `boca_2` · Camiseta `top_tee` azul-marinho `#1e3a8a` / celeste `#93c5fd` · Calça cargo `#172554` · Tênis `#1e3a8a`. |
| 15 | `char_eagle_archer_f` ([SVG](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/assets/characters/visual-atual/herois/char_eagle_archer_f_astra.svg)) | **Astra, a Franco-Atiradora** — Vigia das Alturas (`day`). | Pele clara quente `#ffd0a8` · Cabelo longo `head_12` platinado `#faeed1` · Olhos `olhos_18` turquesa `#0d9488` · Nariz `nariz_1` · Boca `boca_1` · Blush `blush_1` · Manga longa `top_long_sleeve` turquesa `#0891b2` / dourado `#fef08a` · Saia plissada `#164e63` · Botas `#164e63`. |
| 16 | `char_cat_mage_m` ([SVG](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/assets/characters/visual-atual/herois/char_cat_mage_m_merlin.svg)) | **Merlin, o Arcanista** — Estudioso dos Astros Noturnos (`night`). | Pele pêssego `#f8b88b` · Cabelo com mechas `head_09` cinza prata `#94a3b8` · Olhos `olhos_13` ametista `#9333ea` · Nariz `nariz_3` · Boca `boca_6` · Manga longa `top_long_sleeve` índigo `#312e81` / ciano `#38bdf8` · Calça cargo `#1e1b4b` · Botas `#0f172a` · Óculos redondos dourados `#d97706`. |
| 17 | `char_cat_witch_f` ([SVG](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/assets/characters/visual-atual/herois/char_cat_witch_f_luna.svg)) | **Luna, a Mística Lunar** — Tecelã de Feitiços Lunares (`night`). | Pele muito clara `#ffdfc4` · Cabelo mágico `head_16` lavanda `#a855f7` · Olhos `olhos_7` ametista `#9333ea` · Nariz `nariz_1` · Boca `boca_5` · Blush lilás `blush_1` · Manga bufante `top_puffy_sleeve` violeta `#7c3aed` / rosa `#fbcfe8` · Saia plissada `#4c1d95` · Tênis `#a855f7`. |
| 18 | `hero_default` ([SVG](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/assets/characters/visual-atual/herois/hero_default_aventureiro.svg)) | **Aventureiro (Padrão)** — Avatar Inicial do Jogador (`DEFAULT_AVATAR_CONFIG`). | Pele clara quente `#ffd0a8` · Cabelo `head_01` castanho escuro `#3d2314` · Olhos `olhos_1` castanho `#8C501D` · Nariz `nariz_1` · Boca `boca_1` · Blush `blush_1` · Camiseta `top_tee` menta `#19c8b9` / branco `#ffffff` · Shorts jeans `#2563eb` · Tênis laranja `#ea580c`. |

---

## 4. Catálogo Completo de Roupas (`assets/Tops/` — 8 Categorias / 70 Variações)

### 4.1. Como cada roupa é dividida em arquivos SVG

Cada variação em `assets/Tops/<Categoria>/` é recortada em **5 arquivos SVG** para suportar a articulação dos braços:
1. `<id>_full.svg` — Peça completa (usada em pré-visualizações e diretamente no tronco quando `sleeveType === 'none'`).
2. `<id>_torso.svg` — Apenas o tronco/gola (desenhado em `drawTopOnTorsoFront`, alinhado em `x = -fullW/2, y = -280`, escalado por `scaleX = 4.1`, `scaleY = 4.8` para camisetas/mangas normais ou `4.1` para vestidos/crop tops/suéteres).
3. `<id>_sleeves.svg` — Par de mangas isolado (referência/preview).
4. `<id>_sleeve_l.svg` e `<id>_sleeve_r.svg` — Mangas esquerda e direita isoladas. *(No motor atual, `drawArms()` pinta mangas anatômicas vetoriais com `topColorPrimary` seguindo `sleeveType: 'long' | 'short' | 'puffy' | 'none'`, enquanto `getTintedTopImage()` recoloriza dinamicamente `primaryColor` e `secondaryColor` no SVG do torso).*

### 4.2. Resumo das 8 Categorias

| Pasta (`assets/Tops/`) | Qtd | `sleeveType` | Dimensão Base (`w x h`) | Silhueta e Estilo Visual |
| :--- | :-: | :---: | :---: | :--- |
| **`Tee/`** | 10 | `short` | `153 x 105` | Camisetas clássicas de gola redonda e caimento reto até o cós da calça; mistura de cores lisas, golas contrastantes e estampas casuais. |
| **`Long_Sleeve/`** | 10 | `long` | `207 x 103` | Camisas de manga longa com punhos fechados; paleta de aventura, academia e outono (verde menta, rubi, mostarda, índigo noturno, marrom terroso). |
| **`Sweater/`** | 10 | `long` | `209 x 154` | Suéteres de lã/tricô mais longos e aconchegantes cobrindo o quadril; tons quentes, pastéis de inverno e golas acolhedoras. |
| **`Puffy_Sleeve/`** | 10 | `puffy` | `155 x 106` | Blusas de manga bufante volumosa com estética fofa/fantasia pastel (rosas, celeste, creme dourado, lilás e detalhes românticos). |
| **`Sleeveless/`** | 11 | `none` | `103 x 105` | Regatas/coletes sem mangas com alças limpas, deixando ombros e braços livres (usadas em ferreiros, caçadores e visuais de verão). |
| **`Crop_Top/`** | 10 | `short` | `153 x 80` | Tops curtos acima da cintura (`h=80`, `scaleY=4.1`), com paleta pop vibrante (bordô, verde-limão, azul-céu, coral, amarelo e preto). |
| **`Cupcake_Dress/`** | 5 | `short` | `173 x 151` | Vestidos acinturados em formato cupcake com saia rodada (desativa automaticamente a camada de `bottomStyle` na pelve). Paleta doce pastel. |
| **`Climate_Outfits/`** | 4 | `long` | `207 x 103` | Trajes temáticos de proteção climática da Ilha Lua (desbloqueáveis/equipáveis para biomas extremos): **Lunar**, **Polar**, **Tempestade** e **Vulcânico**. |

### 4.3. Inventário Detalhado das 70 Variações

#### `assets/Tops/Climate_Outfits/` (4 trajes climáticos especiais)
- **`top_climate_lunar`** — Túnica estelar lunar: roxo lunar `#6d59a8`, detalhes dourados `#fef08a`, branco `#ffffff` e acabamento `#202020`.
- **`top_climate_polar`** — Casaco térmico polar: azul glacial `#38bdf8`, neve clara `#e0f2fe`, pele/pelúcia creme `#fdfbf7` e contraste `#202020`.
- **`top_climate_storm`** — Jaqueta isolante de tempestade: índigo profundo `#312e81` e `#1e1b4b`, raios ciano `#38bdf8` e amarelo elétrico `#fde047`.
- **`top_climate_volcanic`** — Armadura/túnica vulcânica: basalto escuro `#3f384a`, placas laranja magma `#ea580c` / `#f97316` e brilho brasa `#fde047`.

#### `assets/Tops/Tee/` (10 variações — `153x105`, manga curta)
| ID | Nome | Cor Primária | Cor Secundária |
| :--- | :--- | :---: | :---: |
| `top_tee_01` | Camiseta Clássica 01 | `#FFC453` | `#FFC453` |
| `top_tee_02` | Camiseta Clássica 02 | `#5C790B` | `#5C790B` |
| `top_tee_03` | Camiseta Clássica 03 | `#212121` | `#FF2D5F` |
| `top_tee_04` | Camiseta Clássica 04 | `#212121` | `#FFA63E` |
| `top_tee_05` | Camiseta Clássica 05 | `#212121` | `#FFE27D` |
| `top_tee_06` | Camiseta Clássica 06 | `#FFF4DF` | `#3AEAD5` |
| `top_tee_07` | Camiseta Clássica 07 | `#CD2662` | `#FFCE84` |
| `top_tee_08` | Camiseta Clássica 08 | `#F4F6F8` | `#2C6BCA` |
| `top_tee_09` | Camiseta Clássica 09 | `#F4F6F8` | `#FF78C9` |
| `top_tee_10` | Camiseta Clássica 10 | `#A026FF` | `#FFC453` |

#### `assets/Tops/Long_Sleeve/` (10 variações — `207x103`, manga longa)
| ID | Nome | Cor Primária | Cor Secundária |
| :--- | :--- | :---: | :---: |
| `top_long_sleeve_01` | Camisa Manga Longa 01 | `#ACEACE` | `#202020` |
| `top_long_sleeve_02` | Camisa Manga Longa 02 | `#DF3C3C` | `#FED97B` |
| `top_long_sleeve_03` | Camisa Manga Longa 03 | `#FBCD56` | `#FFF5DD` |
| `top_long_sleeve_04` | Camisa Manga Longa 04 | `#C61D27` | `#C6151F` |
| `top_long_sleeve_05` | Camisa Manga Longa 05 | `#7B853C` | `#626F40` |
| `top_long_sleeve_06` | Camisa Manga Longa 06 | `#FFD1E7` | `#FF9BE3` |
| `top_long_sleeve_07` | Camisa Manga Longa 07 | `#F7F9FF` | `#84ADFF` |
| `top_long_sleeve_08` | Camisa Manga Longa 08 | `#6D280A` | `#601E02` |
| `top_long_sleeve_09` | Camisa Manga Longa 09 | `#322B82` | `#5FF5FF` |
| `top_long_sleeve_10` | Camisa Manga Longa 10 | `#FFF6E4` | `#CCB4FF` |

#### `assets/Tops/Sweater/` (10 variações — `209x154`, manga longa)
| ID | Nome | Cor Primária | Cor Secundária |
| :--- | :--- | :---: | :---: |
| `top_sweater_01` | Suéter de Lã 01 | `#FFA63E` | `#FFA63E` |
| `top_sweater_02` | Suéter de Lã 02 | `#FFE3BA` | `#FFEBCD` |
| `top_sweater_03` | Suéter de Lã 03 | `#8A4C03` | `#C4C4C4` |
| `top_sweater_04` | Suéter de Lã 04 | `#F0F0F0` | `#FED953` |
| `top_sweater_05` | Suéter de Lã 05 | `#9FCC9C` | `#FFF1DB` |
| `top_sweater_06` | Suéter de Lã 06 | `#9D2F1F` | `#EE9090` |
| `top_sweater_07` | Suéter de Lã 07 | `#FFF9E2` | `#FFF9E2` |
| `top_sweater_08` | Suéter de Lã 08 | `#FFEE94` | `#FFEC8C` |
| `top_sweater_09` | Suéter de Lã 09 | `#F1F1FF` | `#4E4E8A` |
| `top_sweater_10` | Suéter de Lã 10 | `#FFECEF` | `#FFF4F6` |

#### `assets/Tops/Puffy_Sleeve/` (10 variações — `155x106`, manga bufante)
| ID | Nome | Cor Primária | Cor Secundária |
| :--- | :--- | :---: | :---: |
| `top_puffy_sleeve_01` | Manga Bufante 01 | `#FFABDD` | `#FFABDD` |
| `top_puffy_sleeve_02` | Manga Bufante 02 | `#BFE4FF` | `#EDF7FF` |
| `top_puffy_sleeve_03` | Manga Bufante 03 | `#FFF8DD` | `#F8CA85` |
| `top_puffy_sleeve_04` | Manga Bufante 04 | `#FF53A5` | `#FFFAF1` |
| `top_puffy_sleeve_05` | Manga Bufante 05 | `#FFFAFA` | `#FFBDB4` |
| `top_puffy_sleeve_06` | Manga Bufante 06 | `#FFABAB` | `#FFC9C9` |
| `top_puffy_sleeve_07` | Manga Bufante 07 | `#FFFDEA` | `#FFF3BC` |
| `top_puffy_sleeve_08` | Manga Bufante 08 | `#FFF2F8` | `#FF58A5` |
| `top_puffy_sleeve_09` | Manga Bufante 09 | `#FFF4B9` | `#FFE790` |
| `top_puffy_sleeve_10` | Manga Bufante 10 | `#FFF0F9` | `#FF527B` |

#### `assets/Tops/Sleeveless/` (11 variações — `103x105`, sem mangas)
| ID | Nome | Cor Primária | Cor Secundária |
| :--- | :--- | :---: | :---: |
| `top_sleeveless_01` | Regata Sem Mangas 01 | `#67A3FD` | `#67A3FD` |
| `top_sleeveless_02` | Regata Sem Mangas 02 | `#FFE072` | `#3B7D24` |
| `top_sleeveless_03` | Regata Sem Mangas 03 | `#F4FBFF` | `#6DBEEC` |
| `top_sleeveless_04` | Regata Sem Mangas 04 | `#FFF2FF` | `#C510C5` |
| `top_sleeveless_05` | Regata Sem Mangas 05 | `#4A4A4A` | `#525252` |
| `top_sleeveless_06` | Regata Sem Mangas 06 | `#0E9152` | `#066A46` |
| `top_sleeveless_07` | Regata Sem Mangas 07 | `#5B5B56` | `#FDFDFD` |
| `top_sleeveless_08` | Regata Sem Mangas 08 | `#FFE68C` | `#EEAC48` |
| `top_sleeveless_09` | Regata Sem Mangas 09 | `#FFFCEA` | `#FF3636` |
| `top_sleeveless_10` | Regata Sem Mangas 10 | `#FFECEC` | `#FFA7A7` |
| `top_sleeveless_11` | Regata Sem Mangas 11 | `#FFA7A7` | `#FFCFCF` |

#### `assets/Tops/Crop_Top/` (10 variações — `153x80`, manga curta)
| ID | Nome | Cor Primária | Cor Secundária |
| :--- | :--- | :---: | :---: |
| `top_crop_top_01` | Top Curto 01 | `#A51C45` | `#A51C45` |
| `top_crop_top_02` | Top Curto 02 | `#C4FF9F` | `#5CA642` |
| `top_crop_top_03` | Top Curto 03 | `#67A3FD` | `#EBF3FF` |
| `top_crop_top_04` | Top Curto 04 | `#585858` | `#FFD029` |
| `top_crop_top_05` | Top Curto 05 | `#FF7D6B` | `#FFF8E0` |
| `top_crop_top_06` | Top Curto 06 | `#FFDD65` | `#8C501D` |
| `top_crop_top_07` | Top Curto 07 | `#D2FFC2` | `#123C14` |
| `top_crop_top_08` | Top Curto 08 | `#373EF8` | `#FFE27B` |
| `top_crop_top_09` | Top Curto 09 | `#303030` | `#303030` |
| `top_crop_top_10` | Top Curto 10 | `#FE274E` | `#FFF1F4` |

#### `assets/Tops/Cupcake_Dress/` (5 variações — `173x151`, manga curta)
| ID | Nome | Cor Primária | Cor Secundária |
| :--- | :--- | :---: | :---: |
| `top_cupcake_dress_01` | Vestido Cupcake 01 | `#F2FFE6` | `#F2FFE5` |
| `top_cupcake_dress_02` | Vestido Cupcake 02 | `#FF9ABE` | `#FFEBF2` |
| `top_cupcake_dress_03` | Vestido Cupcake 03 | `#FFF4CE` | `#DE9F41` |
| `top_cupcake_dress_04` | Vestido Cupcake 04 | `#FFEA79` | `#FFFBED` |
| `top_cupcake_dress_05` | Vestido Cupcake 05 | `#93EBFF` | `#F4FDFF` |

---

## 5. Prompts de Rework — Sistema Base, Módulos e Roupas

### 5.1. Tag de Estilo Universal (Incluir em TODOS os Prompts Visuais)

**Master Style Prompt (Inglês):**
> `2D lineless flat vector game character illustration matching cozy pastel fantasy dragon sprites, adorable chibi storybook proportions (large expressive head ~45% height, compact rounded limbs), crisp Bézier shapes with zero black outlines, soft 2-tone flat cel shading for subtle depth, large expressive almond-oval eyes with white sclera, vibrant iris, deep navy pupil, thin dark upper eyelash rim and crisp white highlight dot, soft oval pastel pink blush cheeks, clean warm cozy fantasy palette, isolated on pure solid white background (#FFFFFF), game asset turnaround sheet`

**Negative Prompt:**
> `pixel art, 3D render, realistic photography, heavy black outlines, thick ink strokes, messy sketch lines, gradients with noisy texture, painterly brushwork, harsh drop shadows, text, watermarks, background scenery, anime sharp chin, realistic human proportions`

### 5.2. Base do Corpo Modular (3 Vistas: Frontal, Costas e Perfil Lateral)

- **Prompt Visual (Inglês):**
  > `Character turnaround base mannequin sheet (front view, side profile view facing right, back view) of a cute stylized chibi humanoid child adventurer, bald neutral mannequin in warm peach skin (#ffd0a8) with subtle soft 2-tone shadow (#e0ae82) under chin, neck and inner arms, wearing simple neutral cream underwear, arms slightly angled away from torso for 2D cutout rigging, clean symmetrical posture, [MASTER STYLE PROMPT]`
- **Especificação Técnica SVG:**
  - Canvas `viewBox="0 0 2500 2500"` (manter pivôs exatos do `SkeletonRig.js`: cabeça `(1250, 760)`, tronco `(1250, 1450)`, ombros `(±130, -255)`, quadris `(1145, 1600)` e `(1355, 1600)`).
  - Separar em `<g>` nomeados: `_01_Orelha_Esq`, `_02_Orelha_Dir`, `_03_Pe_Esq`, `_04_Perna_Esq`, `_05_Pe_Dir`, `_06_Perna_Dir`, `_07_Pescoco` (com sombra curva sob o queixo em `skinShadow`), `_08_Tronco`, `_09_Braco_Esq`, `_10_Mao_Esq`, `_11_Braco_Dir`, `_12_Mao_Dir`.
  - Criar 3 arquivos: `Base_char_south.svg`, `Base_char_north.svg` e `Base_char_east.svg` (o `west` continua sendo espelhado via `scale(-1, 1)`).

### 5.3. Kit Modular Facial & Cabelos (Estilo Dragão)

- **Prompt Visual — Olhos (Inglês):**
  > `Modular 2D game UI sprite sheet of 12 expressive chibi eye pairs in a clean grid, matching lineless pastel dragon eye style: large rounded-almond shapes, crisp white sclera, rich jewel-tone iris with subtle darker top crescent, deep navy-charcoal pupil (#1e2433), thin curved upper lash accent, crisp white sparkle highlight, variety of moods (cheerful, determined, serene, starry, sleepy, focused), isolated on pure white background (#FFFFFF), [MASTER STYLE PROMPT]`
- **Prompt Visual — Cabelos Frente/Trás + Perfil (Inglês):**
  > `Modular 2D game hair asset sheet showing front view, side profile view, and back view for cute chibi humanoid hairstyles (short tousled, wavy long, braided, spiky, curly puffs, wise parted), sculpted in layered lineless flat vector locks with 2-tone hair shading (base color + deeper tonal shadow shapes + soft curved sheen crescent), zero outlines, isolated on pure white background (#FFFFFF), [MASTER STYLE PROMPT]`
- **Especificação Técnica SVG:**
  - Olhos: usar uma cor sentinela substituível (ex.: `#8C501D` para íris base e `#5E3210` para sombra superior da íris) para que `getEyeSvgContent(id, eyeColor)` continue tingindo dinamicamente.
  - Cabelos longos: exportar sempre par `head_XX_front.svg` (franja + coroa) e `head_XX_back.svg` (volume traseiro atrás do pescoço/ombros), eliminando cortes bruscos de `HAIR_CLIP_Y`.

### 5.4. Rework das Roupas (`assets/Tops/` + Bottoms & Calçados)

- **Prompt Visual — Kit de Roupas Superiores (Inglês):**
  > `2D modular paper-doll clothing asset sheet for cute chibi fantasy adventurers, showing front and side views of 8 cozy storybook categories: classic tee, long-sleeve tunic, chunky knit sweater, fantasy puffy-sleeve blouse, explorer sleeveless vest, vibrant crop top, layered cupcake dress, and 4 elemental climate coats (lunar celestial purple with gold moons, polar ice fur-trimmed parka, storm navy lightning jacket, volcanic obsidian ember coat), lineless flat vector with 2-tone fold shading, stitched hems, collars and tiny cozy buttons, isolated on pure white background (#FFFFFF), [MASTER STYLE PROMPT]`
- **Especificação Técnica SVG:**
  - Preservar os 5 recortes por peça (`_full.svg`, `_torso.svg`, `_sleeves.svg`, `_sleeve_l.svg`, `_sleeve_r.svg`) e as cores sentinela (`primaryColor` / `secondaryColor`) para manter a recoloração dinâmica em `getTintedTopImage()`.
  - Evoluir `bottomStyle` e `shoesStyle` de formas retangulares procedurais para paths SVG orgânicos com sombra de 2 tons (dobras no joelho, bainhas arredondadas, sola curva e cadarços/fivelas *lineless*).

---

## 6. Prompts de Rework Individuais — 9 NPCs Mestres e 9 Heróis

Cada personagem abaixo traz: **(A) Prompt Visual em inglês** pronto para geradores de imagem (turnaround 3 vistas: Frontal, Perfil Lateral e Costas) e **(B) Spec Técnica SVG** (paleta hex + camadas + acessório temático exclusivo inspirado no nível de detalhe dos dragões).

### 6.1. Os 9 NPCs Mestres da Ilha Lua

#### 1. Bambu, o Engenheiro (`npc_monkey_builder`)
- **Prompt Visual (Inglês):**
  > `Character turnaround sheet (front, side profile, back) of Bambu, a cheerful chibi humanoid island carpenter and engineer, warm peach skin (#ffd0a8), tousled medium brown layered hair (#684022), big expressive amber eyes (#d97706) behind round tortoiseshell wire glasses (#5c3c26), wearing a cozy terracotta knit sweater (#c2410c) with cream collar (#fed7aa), warm leather tool-belt apron pocket with tiny wooden ruler and pencil, brown cargo pants (#78350f) and sturdy boots, [MASTER STYLE PROMPT]`
- **Spec Técnica SVG:** Pele `#ffd0a8`/`#e0ae82` · Cabelo `head_07` `#684022`/`#452611` · Olhos `#d97706` · Top `top_sweater` `#c2410c`/`#fed7aa` · Acessório temático: lápis atrás da orelha + cinto de carpinteiro em camada `accessory_waist` + óculos com lente translúcida clara (ao invés de escura).

#### 2. Brutus da Bigorna (`npc_bull_blacksmith`)
- **Prompt Visual (Inglês):**
  > `Character turnaround sheet (front, side profile, back) of Brutus, a sturdy confident chibi humanoid royal blacksmith, warm brown skin (#9e5932), thick bold obsidian-black hair (#1f242b), determined warm brown eyes (#8C501D), wearing a sleeveless dark leather forge vest (#78350f) with warm sand trim (#fed7aa) and heavy blacksmith apron with brass buckle, charcoal cargo trousers (#334155), thick dark boots (#451a03) and leather wrist bracers, [MASTER STYLE PROMPT]`
- **Spec Técnica SVG:** Pele `#9e5932`/`#773a15` · Cabelo `head_14` `#1f242b`/`#101317` · Top `top_sleeveless` `#78350f`/`#fed7aa` · Acessório temático: avental de forja com fivela dourada `#f59e0b` e braçadeiras de couro integradas aos antebraços.

#### 3. Flora dos Brotos (`npc_rabbit_farmer`)
- **Prompt Visual (Inglês):**
  > `Character turnaround sheet (front, side profile, back) of Flora, a gentle joyful chibi humanoid island herbalist and gardener, peach skin (#f8b88b) with tiny soft freckles and rosy cheeks, long wavy copper-auburn hair (#a63a1e) adorned with a tiny leaf and cream blossom hairclip matching forest dragon flowers, sparkling emerald eyes (#16a34a), wearing an emerald green long-sleeve tunic (#059669) with golden-yellow collar and botanical embroidery (#fef08a), dark forest pleated skirt (#064e3b) and brown garden boots (#78350f), [MASTER STYLE PROMPT]`
- **Spec Técnica SVG:** Pele `#f8b88b`/`#d69668` · Cabelo `head_12` (frente + trás) `#a63a1e`/`#74200b` · Top `top_long_sleeve` `#059669`/`#fef08a` · Acessório temático: presilha de folhas e flor creme (mesma paleta do `dragon_land_forest`) em `accessory_head`.

#### 4. Barnabé, o Barqueiro (`npc_alligator_ferryman`)
- **Prompt Visual (Inglês):**
  > `Character turnaround sheet (front, side profile, back) of Barnabé, a calm friendly chibi humanoid ferryman and bridge builder, tanned skin (#e59e6d), neat dark brown hair (#3d2314) under a cozy sailor cap with sky-blue ribbon, expressive teal eyes (#0d9488), wearing a navy blue nautical tee (#1e3a8a) with sky-blue sailor neckerchief (#93c5fd), dark denim shorts (#172554) and brown leather beach sandals (#78350f), [MASTER STYLE PROMPT]`
- **Spec Técnica SVG:** Pele `#e59e6d`/`#be7847` · Cabelo `head_03` `#3d2314`/`#241208` · Top `top_tee` `#1e3a8a`/`#93c5fd` · Acessório temático: quepe de marinheiro + lenço náutico celeste no pescoço.

#### 5. Pingo dos Icebergs (`npc_penguin_angler`)
- **Prompt Visual (Inglês):**
  > `Character turnaround sheet (front, side profile, back) of Pingo, an enthusiastic chibi humanoid polar angler and ice guide, warm fair skin (#ffd0a8) with cool rosy-frost cheeks, fluffy ocean-blue hair (#2563eb), bright sapphire eyes (#2563eb), wearing a cozy turquoise knit sweater (#0891b2) with snowflake yoke pattern and golden-cream scarf (#fef08a), deep teal winter cargo pants (#164e63) and bright orange snow boots (#ea580c), [MASTER STYLE PROMPT]`
- **Spec Técnica SVG:** Pele `#ffd0a8`/`#e0ae82` · Cabelo `head_02` `#2563eb`/`#1d4ed8` · Top `top_sweater` `#0891b2`/`#fef08a` · Acessório temático: cachecol amarelo-creme macio + gorro/pompom opcional em `accessory_head`.

#### 6. Cromos, o Tecelão de Cores (`npc_chameleon_magician`)
- **Prompt Visual (Inglês):**
  > `Character turnaround sheet (front, side profile, back) of Cromos, an eccentric artistic chibi humanoid color-weaver and tile painter, very fair skin (#ffdfc4) with soft lilac blush, spiky whimsical lavender hair (#a855f7), sparkling amethyst eyes (#9333ea) behind golden round wire glasses (#d97706), wearing a fantasy violet puffy-sleeve artist blouse (#7c3aed) with pastel pink bow collar (#fbcfe8) and paint-palette brooch, deep purple trousers (#4c1d95) and mint-teal sneakers (#19c8b9), [MASTER STYLE PROMPT]`
- **Spec Técnica SVG:** Pele `#ffdfc4`/`#e5be9e` · Cabelo `head_16` `#a855f7`/`#7e22ce` · Top `top_puffy_sleeve` `#7c3aed`/`#fbcfe8` · Acessório temático: boina de pintor/broche de paleta colorida + óculos dourados com lente clara.

#### 7. Kai, o Tubarão das Ondas (`npc_shark_surfer`)
- **Prompt Visual (Inglês):**
  > `Character turnaround sheet (front, side profile, back) of Kai, a cool upbeat chibi humanoid beach surfer and village builder, warm tan skin (#c97d4c), sun-bleached golden blonde tousled hair (#f3c457), turquoise eyes (#0891b2) with sleek dark sunglasses (#1e293b) resting cleanly on face, wearing a tropical sunset-orange tee (#ea580c) with golden wave stripe (#fde047) and shell necklace, bright blue denim board shorts (#2563eb) and brown beach sandals (#78350f), [MASTER STYLE PROMPT]`
- **Spec Técnica SVG:** Pele `#c97d4c`/`#9e5628` · Cabelo `head_04` `#f3c457`/`#c49429` · Top `top_tee` `#ea580c`/`#fde047` · Acessório temático: colar de concha/dente-de-mar creme + óculos escuros `sunglasses_cool` com brilho diagonal suave.

#### 8. Dr. Arquimedes (`npc_owl_professor`)
- **Prompt Visual (Inglês):**
  > `Character turnaround sheet (front, side profile, back) of Dr. Arquimedes, a wise scholarly chibi humanoid grandmaster of the Lua Academy, warm fair skin (#ffd0a8), silver-gray hair with scholar locks (#94a3b8), focused warm brown eyes (#8C501D) behind round golden spectacles (#d97706), wearing a midnight-indigo academic long-sleeve robe-tunic (#312e81) with glowing cyan star-rune collar trim (#38bdf8), dark navy trousers (#1e1b4b) and sleek dark boots (#0f172a), [MASTER STYLE PROMPT]`
- **Spec Técnica SVG:** Pele `#ffd0a8`/`#e0ae82` · Cabelo `head_09` `#94a3b8`/`#64748b` · Top `top_long_sleeve` `#312e81`/`#38bdf8` · Acessório temático: gola acadêmica com runa celeste (mesma linguagem rúnica do `dragon_mythic_lua`) + óculos redondos dourados com lente translúcida.

#### 9. Mestre Casco (`npc_turtle_elder`)
- **Prompt Visual (Inglês):**
  > `Character turnaround sheet (front, side profile, back) of Mestre Casco, a serene ancient chibi humanoid dragon-egg guardian elder, warm brown skin (#9e5932), soft platinum-white hair (#faeed1), gentle wise amber eyes (#d97706), wearing a cozy emerald-green ceremonial knit sweater (#059669) with golden dragon-crest embroidery (#fef08a) and wooden bead necklace, deep forest trousers (#064e3b) and simple leather sandals (#78350f), [MASTER STYLE PROMPT]`
- **Spec Técnica SVG:** Pele `#9e5932`/`#773a15` · Cabelo `head_01` `#faeed1`/`#c9ba9b` · Top `top_sweater` `#059669`/`#fef08a` · Acessório temático: colar de contas de madeira/âmbar + emblema dourado de ovo de dragão no peito.

---

### 6.2. Os 8 Heróis da Ilha & Avatar Padrão

#### 10. Ragnar, o Caçador (`char_wolf_hunter_m` — Dia)
- **Prompt Visual (Inglês):**
  > `Character turnaround sheet (front, side profile, back) of Ragnar, a brave chibi humanoid forest ranger and tracker, tanned skin (#e59e6d), spiky adventurous dark brown hair (#3d2314), fierce-cute amber eyes (#d97706), wearing a sleeveless rugged leather tunic (#78350f) with warm sand fur-trimmed shoulders (#fed7aa), dark brown cargo pants (#451a03) and tall hunter boots (#3d2314), [MASTER STYLE PROMPT]`
- **Spec Técnica SVG:** Pele `#e59e6d` · Cabelo `head_08` `#3d2314` · Top `top_sleeveless` `#78350f`/`#fed7aa` · Acessório temático: ombreira/gola de pelúcia bege + lenço de rastreador.

#### 11. Lyra, a Rastreadora (`char_wolf_hunter_f` — Dia)
- **Prompt Visual (Inglês):**
  > `Character turnaround sheet (front, side profile, back) of Lyra, an energetic chibi humanoid wilderness scout, peach skin (#f8b88b) with light freckles, medium brown braided hair (#684022), lively emerald eyes (#16a34a), wearing a warm leather long-sleeve ranger tunic (#78350f) with sand trim (#fed7aa) and leaf-pin clasp, slate-gray explorer shorts (#334155) and dark hunter boots (#451a03), [MASTER STYLE PROMPT]`
- **Spec Técnica SVG:** Pele `#f8b88b` · Cabelo `head_05` `#684022` · Top `top_long_sleeve` `#78350f`/`#fed7aa` · Acessório temático: fita na trança + broche de folha dourada.

#### 12. Vlad, o Andarilho Noturno (`char_bat_vampire_m` — Noite)
- **Prompt Visual (Inglês):**
  > `Character turnaround sheet (front, side profile, back) of Vlad, a charming mysterious chibi humanoid night wanderer, pale ivory skin (#ffdfc4), sleek parted obsidian-black hair (#1f242b), glowing ruby-red expressive eyes (#dc2626), wearing a crimson-scarlet knit tunic (#b91c1c) with high charcoal collar (#1e293b) and small silver bat-wing clasp, midnight-black pants (#0f172a) and dark boots (#0f172a), [MASTER STYLE PROMPT]`
- **Spec Técnica SVG:** Pele `#ffdfc4` · Cabelo `head_10` `#1f242b` · Olhos `#dc2626` · Top `top_sweater` `#b91c1c`/`#1e293b` · Acessório temático: gola alta dramática com broche prateado noturno (camada `accessory_neck`).

#### 13. Carmilla, a Dama das Sombras (`char_bat_vampire_f` — Noite)
- **Prompt Visual (Inglês):**
  > `Character turnaround sheet (front, side profile, back) of Carmilla, an elegant cozy-gothic chibi humanoid midnight scholar, pale ivory skin (#ffdfc4) with subtle lavender blush, voluminous curly black hair (#1f242b) with small crescent-moon hair ribbon, piercing amethyst eyes (#9333ea), wearing a rich violet puffy-sleeve blouse (#7c3aed) with dark charcoal lace trim (#1e293b), deep plum pleated skirt (#4c1d95) and dark indigo boots (#1e1b4b), [MASTER STYLE PROMPT]`
- **Spec Técnica SVG:** Pele `#ffdfc4` · Cabelo `head_15` (frente + trás) `#1f242b` · Top `top_puffy_sleeve` `#7c3aed`/`#1e293b` · Acessório temático: laço com meia-lua prateada + renda flat 2-tons na gola.

#### 14. Zephyr, o Vigia dos Ventos (`char_eagle_archer_m` — Dia)
- **Prompt Visual (Inglês):**
  > `Character turnaround sheet (front, side profile, back) of Zephyr, a nimble chibi humanoid sky-sentinel archer, warm fair skin (#ffd0a8), windswept golden-blonde hair (#f3c457), sharp sapphire-blue eyes (#2563eb), wearing a navy-blue wind-runner tee (#1e3a8a) with sky-blue feathered shoulder scarf (#93c5fd), deep navy cargo pants (#172554) and blue agile sneakers (#1e3a8a), [MASTER STYLE PROMPT]`
- **Spec Técnica SVG:** Pele `#ffd0a8` · Cabelo `head_04` `#f3c457` · Top `top_tee` `#1e3a8a`/`#93c5fd` · Acessório temático: lenço azul-celeste com detalhe de pena (harmonizado com `dragon_fly_zephyr`).

#### 15. Astra, a Franco-Atiradora (`char_eagle_archer_f` — Dia)
- **Prompt Visual (Inglês):**
  > `Character turnaround sheet (front, side profile, back) of Astra, a poised chibi humanoid sky-watch marksman, warm fair skin (#ffd0a8), flowing long platinum-blonde hair (#faeed1) with tiny golden wing hairclip, clear turquoise eyes (#0d9488), wearing a turquoise long-sleeve tunic (#0891b2) with golden-yellow trim (#fef08a), deep teal pleated skirt (#164e63) and matching tall boots (#164e63), [MASTER STYLE PROMPT]`
- **Spec Técnica SVG:** Pele `#ffd0a8` · Cabelo `head_12` (frente + trás) `#faeed1` · Top `top_long_sleeve` `#0891b2`/`#fef08a` · Acessório temático: presilha de asinha dourada + punhos dourados.

#### 16. Merlin, o Arcanista (`char_cat_mage_m` — Noite)
- **Prompt Visual (Inglês):**
  > `Character turnaround sheet (front, side profile, back) of Merlin, a curious mystical chibi humanoid star-arcanist, peach skin (#f8b88b), silver-gray hair with soft parted bangs (#94a3b8), bright amethyst eyes (#9333ea) behind round golden glasses (#d97706), wearing a night-indigo long-sleeve mage tunic (#312e81) with glowing cyan constellation trim (#38bdf8), dark indigo pants (#1e1b4b) and dark boots (#0f172a), [MASTER STYLE PROMPT]`
- **Spec Técnica SVG:** Pele `#f8b88b` · Cabelo `head_09` `#94a3b8` · Top `top_long_sleeve` `#312e81`/`#38bdf8` · Acessório temático: broche de estrela ciano + óculos redondos dourados com lente clara.

#### 17. Luna, a Mística Lunar (`char_cat_witch_f` — Noite)
- **Prompt Visual (Inglês):**
  > `Character turnaround sheet (front, side profile, back) of Luna, a playful enchanting chibi humanoid lunar spell-weaver, very fair skin (#ffdfc4) with soft lilac cheeks, fluffy spiky lavender hair (#a855f7) with a cute golden moon-diamond hair ornament matching the Mythic Lua Dragon, sparkling amethyst eyes (#9333ea), wearing a violet puffy-sleeve witch blouse (#7c3aed) with pastel rose collar (#fbcfe8), deep purple pleated skirt (#4c1d95) and lavender sneakers (#a855f7), [MASTER STYLE PROMPT]`
- **Spec Técnica SVG:** Pele `#ffdfc4` · Cabelo `head_16` `#a855f7` · Top `top_puffy_sleeve` `#7c3aed`/`#fbcfe8` · Acessório temático: adorno de losango dourado/lua crescente (ecoando diretamente o `dragon_mythic_lua`).

#### 18. Aventureiro Padrão (`hero_default`)
- **Prompt Visual (Inglês):**
  > `Character turnaround sheet (front, side profile, back) of the default KidsLearnCode chibi humanoid adventurer, warm fair skin (#ffd0a8) with soft peach blush, neat dark brown hair (#3d2314), warm friendly brown eyes (#8C501D), wearing the signature Animal Island mint-teal explorer tee (#19c8b9) with crisp white collar trim (#ffffff), classic blue denim shorts (#2563eb) and vibrant orange sneakers (#ea580c) with white soles, [MASTER STYLE PROMPT]`
- **Spec Técnica SVG:** Pele `#ffd0a8` · Cabelo `head_01` `#3d2314` · Top `top_tee` `#19c8b9`/`#ffffff` · Referência canônica de proporção e contraste contra todos os dragões da Ilha Lua.

---

## 7. Checklist de Produção para o Rework

1. **Validar a Base em 3 Vistas** (`south`, `north`, `east`) ao lado do `dragon_mythic_lua` e `dragon_land_forest` para confirmar proporção e peso visual *lineless*.
2. **Atualizar os Módulos Faciais** começando pelos olhos estilo dragão (mantendo cores sentinela para recoloração dinâmica).
3. **Atualizar `ModularAvatarRenderer.js`** para usar cabeça e face de perfil verdadeiro em `renderEast()` e suportar a nova camada opcional `accessory_head` / `accessory_neck` / `accessory_waist`.
4. **Atualizar as 8 Categorias de `assets/Tops/`** preservando os 5 arquivos por peça (`full`, `torso`, `sleeves`, `sleeve_l`, `sleeve_r`) e adicionando sombreamento plano de 2 tons.
5. **Reexportar a pasta `visual-atual`** executando `node scripts/export-character-svgs.mjs` para comparar o antes e o depois.
