# Plano de Execução Completo — Takuna (Ilha Lua)

> **Objetivo:** Transformar o walkthrough aprovado ([GAME_WALKTHROUGH.md](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/GAME_WALKTHROUGH.md)) em um jogo completo, coeso, performático (60fps) e jogável do Prólogo ao Endgame.  
> **Decisões Arquiteturais Fechadas (via `/grill-me`):**
> 1. **Overworld Contínuo:** 1 único mapa contínuo com as 4 ilhas (Ilha Lua, Glacial, Vulcânica, Tempestade) separadas por mar aberto + otimização por *chunk culling* e transição suave de clima; telas de carregamento apenas para **interiores** (casas, cavernas, fundo do mar).
> 2. **Sem AP & Sem Ferramentas Manuais:** Coleta 100% via poderes (*Field Moves* / Skills) dos Dragões; controle de tempo de tela no Portal dos Pais.
> 3. **Início Zerado + HUD Progressiva:** Mochila, Moedas, Bancada DIY, Loja, Formação de Dragões e Convidar Amigos desbloqueados gradualmente no Ato 1.
> 4. **Código Lua Híbrido:** Missões-chave transformam o mapa ao vivo; receitas extras vão para a Bancada DIY/Mochila.
> 5. **Dano na Roupa em 3 Golpes & Desmaio:** A pé, 1º golpe = roupa rasgada; 2º golpe = sem roupa (NPCs recusam diálogo e mandam se vestir no Cromos); 3º golpe = desmaio com *fade-out* completo para o Spawn da Ilha Lua.
> 6. **Progressão Semi-Aberta + Side Quests:** Ato 1 linear guiado; após Balsa/Voo, ordem recomendada (Glacial → Vulcânica → Tempestade) com liberdade de exploração. Os 8 Heróis Secundários dão Side Quests diurnas/noturnas.
> 7. **Construção & Co-op:** Save pessoal por jogador (Firestore/IndexedDB); edição livre em toda a Ilha Lua + interior da casa + acampamentos pontuais nas ilhas elementais; amigos convidados no Multiplayer podem modificar a ilha do host.

---

## Arquitetura de Execução em 7 Fases

```mermaid
flowchart TD
    F0["Fase 0: Limpeza de Core (Remover AP, Remover Ferramentas, Unificar Inventário)"] --> F1["Fase 1: Motor de Overworld Contínuo, Chunks, Clima & Interiores"]
    F1 --> F2["Fase 2: Progressão de HUD, Ato 1 Guiado & Código Lua ao Vivo no Mapa"]
    F2 --> F3["Fase 3: Coleta via Dragões, Duelos de Sintonia, Dano na Roupa & Desmaio"]
    F3 --> F4["Fase 4: Economia In-Game & Empório/Ateliê do Cromos"]
    F4 --> F5["Fase 5: Ilhas Elementais (Atos 2, 3, 4), Side Quests & Ato 5 (Takuna + Astra)"]
    F5 --> F6["Fase 6: Multiplayer Co-op na Ilha do Host, Persistência & QA Final"]
```

---

## Fase 0 — Fundação & Limpeza do Core Loop
**Meta:** Eliminar redundâncias antigas (AP, ferramentas manuais, estoques duplicados) para o novo loop nascer limpo.

- [x] **Remover AP (Pontos de Ação):**
  - Limpar `consumeAction` / `canPerformAction` / textos de `-AP` em [DayNightSystem.js](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/src/engine/DayNightSystem.js), [CraftingSystem.js](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/src/engine/CraftingSystem.js) e HUD em [play.html](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/play.html) / [src/main.js](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/src/main.js).
  - Manter o **Relógio Dia/Noite (Horário de Brasília)** intacto para aparição dos 8 Heróis diurnos/noturnos e iluminação ambiente.
- [x] **Remover Ferramentas Manuais:**
  - Remover a aba/seção `tools` e `equippedToolId` do [InventorySystem.js](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/src/engine/InventorySystem.js) e da UI da Mochila.
  - Adaptar as lições de ferramentas de **Brutus**, **Flora** e **Pingo** em [BlocklyLuaSystem.js](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/src/engine/BlocklyLuaSystem.js) para desbloquearem **estruturas, receitas de forja/plantio e poderes de coleta de dragões** (mantendo intacta a curva pedagógica de Variáveis → Condicionais → Loops → Funções).
- [x] **Unificar Inventário & Início Zerado:**
  - Remover os itens/ovos/moedas pré-populados do construtor de [InventorySystem.js](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/src/engine/InventorySystem.js) para novos jogadores (começar zerado).
  - Remover o `Map` interno duplicado de [CraftingSystem.js](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/src/engine/CraftingSystem.js) para que a Bancada DIY leia e desconte materiais **diretamente** do `InventorySystem`.

---

## Fase 1 — Overworld Contínuo Otimizado (60fps) + Sistema de Interiores (*Indoors*)
**Meta:** Suportar as 4 ilhas em 1 único mapa contínuo sem queda de FPS e adicionar carregamento apenas para interiores.

- [x] **Spatial Chunking no `TileMap.js`:**
  - Dividir o grid esparso em **chunks de 16×16 tiles** (`Map<chunkKey, ChunkData>`) para renderizar e testar colisões apenas nos chunks visíveis no viewport + margem de 1 chunk.
  - Pré-compilar cache offscreen de tiles estáticos de chão por chunk (reduzindo draw calls de CPU/GPU).
- [x] **Zonas de Bioma & Transição Suave de Clima:**
  - Definir retângulos/polígonos de bioma no overworld: `ilha_lua` (centro), `ilha_glacial` (sul), `ilha_vulcanica` (oeste/noroeste), `ilha_tempestade` (leste/nordeste) e `mar_aberto`.
  - Criar `BiomeWeatherController.js` para interpolar suavemente partículas (neve, brasas/cinzas, chuva/raios), tintura de iluminação e efeitos climáticos (ex.: lentidão leve na nevasca sem Casaco Polar; aviso de calor no vulcão sem Capa Ignífuga).
- [x] **Sistema de Interiores (*Indoor Transitions*):**
  - Criar `IndoorSceneManager.js` com fade-out/fade-in curto ao entrar em portas de casas (`prop_house_cottage`), entradas de cavernas (Glacial/Vulcânica) ou mergulhos no fundo do mar (`Coralis`/`Nox`).
  - Salvar layout interno da casa do jogador no mesmo perfil de save.

---

## Fase 2 — Desbloqueio Progressivo de HUD, Ato 1 Guiado & Código Lua ao Vivo
**Meta:** Fazer os primeiros 30 minutos de jogo serem mágicos, claros e sem sobrecarga visual.

- [x] **Progressão de Desbloqueio de Features (`FeatureUnlockManager`):**
  - Novo jogador começa só com **Movimento (`WASD`) + Interação (`E`)**.
  - Conforme conclui marcos do Ato 1, desbloqueia com animação de celebração:
    1. `bambu_01_chair` → desbloqueia **Mochila (`B`/`I`)** e posicionamento no chão.
    2. `bambu_02_table` → desbloqueia **Bancada DIY (`C`)** e **Moedas da Ilha**.
    3. `cromos_01_dirt_track` → inaugura o **Empório & Ateliê do Cromos** (Loja).
    4. `casco_01_incubator` → desbloqueia **Ninho Incubador**, **Ovos** e **Formação de Dragões (`1`–`4` / `Espaço`)**.
    5. `barnabe_03_bridge_h` → desbloqueia **Balsa Real** e **Convidar Amigos (Multiplayer)**.
- [x] **Execução de Código Lua ao Vivo no Mapa (Missões-Chave):**
  - Criar `LiveLuaWorldExecutor.js` para que missões-chave animem o resultado passo a passo no `TileMap`:
    - Ponte do Barnabé (`for i = 1, 4`): cada iteração do loop posiciona 1 segmento de `struct_bridge_wood_horiz` sobre o rio com som e partículas.
    - Ninho do Mestre Casco (`if temperatura >= 38`): acende o ninho e inicia animação de eclosão.
    - Comporta de Lava do Arquimedes (`if temp > 800`): resfria tiles de magma em basalto.
    - Script Mestre da Lua Plena (Ato 5): acende os 4 Cristais no `struct_lunar_altar` e invoca o despertar de **Astra**.

---

## Fase 3 — Coleta via Dragões, Duelos de Sintonia, Dano na Roupa & Desmaio
**Meta:** Conectar dragões a TODA a gameplay (exploração, coleta, combate e risco/recompensa).

- [x] **Coleta de Recursos pelos Poderes dos Dragões (`DragonManager.js`):**
  - Ao usar skills de terreno (`castSkill`), tiles destrutíveis/coletáveis dropam recursos diretamente (ou voam em bolha para a Mochila):
    - `nature_rock_boulder` / `nature_rock_volcanic` / `nature_rock_ice` → `stone`, `iron_ore`, `fire_stone`.
    - `nature_oak_tree` / `nature_pine_tree` / `nature_pine_snow` → `wood_log`, `wood_pine`.
    - `nature_berry_bush` / água com `Coralis`/`Glacius` → `item_energy_berry`, `sea_bass`, `blue_pearl`.
    - `struct_eternal_ice_wall` → derretida apenas por `dragon_land_magma` (**Ignis**).
  - Recursos coletáveis regeneram após um tempo configurável (ex.: 3 minutos) para nunca faltar material na ilha.
- [x] **Duelos de Sintonia & Chefes de Ilha:**
  - Implementar tabela de **vantagem elemental (+35% dano)** em `DragonManager.js`.
  - Criar 4 encontros de Chefe de Ilha (Terran no Cais, Glacius no Pico dos Icebergs, Ignis na Caldeira, Volt no Farol) com barra de Sintonia dedicada, recompensas de Cristal de Código e desbloqueio de área.
- [x] **Dano Progressivo na Roupa (3 Golpes) & Desmaio do Jogador a Pé:**
  - Adicionar `clothingState: 'intact' | 'torn' | 'undressed'` no `Player.js` e no `ModularAvatarRenderer.js`:
    - **1º golpe a pé:** flash vermelho + invulnerabilidade breve (1.2s) + `clothingState = 'torn'` (overlay visual de rasgos na roupa).
    - **2º golpe a pé:** flash vermelho + `clothingState = 'undressed'` (traje básico neutro de desenho animado).
    - **3º golpe a pé:** dispara `triggerPlayerFaint()` → trava input, **fade-out completo da tela** (`#1a1423`), mensagem acolhedora, teleporte ao **Spawn Point da Ilha Lua**, restaura estado de desmaio e faz **fade-in**.
  - **Bloqueio bem-humorado de NPCs:** em `DialogueAndChatSystem.js`, se `player.clothingState === 'undressed'` e o NPC não for `npc_chameleon_magician` (Cromos), o NPC responde pedindo para o jogador ir se vestir no Cromos.

---

## Fase 4 — Economia In-Game & Empório/Ateliê do Cromos
**Meta:** Criar um ciclo econômico prazeroso onde Moedas da Ilha têm alto valor percebido.

- [x] **Modal da Loja do Cromos (Animal Island UI, sem emojis):**
  - Acessível interagindo com **Cromos** ou com a fachada `struct_cromos_shop`.
  - **4 Abas:**
    1. **Roupas & Trajes Climáticos:** todos os `Tops`, calças, sapatos, óculos e paletas de `AvatarConfig.js` + os 4 conjuntos climáticos (`top_climate_polar`, `top_climate_volcanic`, `top_climate_storm`, `top_climate_lunar`). Comprar ou equipar uma roupa restaura `clothingState = 'intact'`.
    2. **Materiais & Cuidado de Dragões:** `wood_log`, `iron_ore`, `soft_hay`, `leather`, `fire_stone`, `item_energy_berry`, `item_portable_warmer`.
    3. **Decoração & Upgrades:** móveis raros e expansões da casa/mochila.
    4. **Vender Recursos:** converte excedentes de coleta/pesca em `gold_coin`.
  - **Proteção Anti-Softlock:** se o jogador estiver `undressed` e com menos moedas que o preço da camiseta mais barata, o Cromos oferece uma **Camiseta Reserva da Vila (grátis)** ou compra qualquer recurso da mochila.

---

## Fase 5 — Level Design das 4 Ilhas, Side Quests & Clímax (Takuna + Astra)
**Meta:** Montar o mapa contínuo completo e fechar toda a narrativa do Ato 1 ao Ato 5.

- [x] **Montagem do Overworld Contínuo (via World Editor + `defaultWorldMap.json`):**
  - **Ilha Lua (Centro):** Praça Central, Empório do Cromos, Vila dos Mestres, Rio + Ponte quebrada, Cais do Barnabé (`struct_wooden_pier` + `struct_barnabe_ferry`) e Santuário Lunar (`struct_lunar_altar`).
  - **Ilha Glacial (Sul):** `tile_ground_snow`, `tile_ground_ice`, `nature_pine_snow`, `nature_rock_ice`, `struct_eternal_ice_wall` + Caverna Gelada (*indoor*).
  - **Ilha Vulcânica (Oeste):** `tile_ground_basalt`, `tile_ground_magma_cracks`, `nature_rock_volcanic`, `struct_magma_brazier`, rios de magma + Caldeira (*indoor*).
  - **Ilha da Tempestade (Leste):** `tile_ground_storm_stone`, penhascos com rampas/escadas, `struct_thunder_pillar`, `struct_storm_lighthouse`.
- [x] **Side Quests dos 8 Heróis Secundários:**
  - Implementar 8 missões opcionais curtas (4 diurnas: Ragnar, Lyra, Zephyr, Astra Arqueira; 4 noturnas: Vlad, Carmilla, Merlin, Luna) recompensando moedas, ovos raros e paletas exclusivas.
- [x] **Evento Clímax do Ato 5 (Takuna & Astra):**
  - Ao posicionar os 4 Cristais (`crystal_code_harmony`, `ice`, `magma`, `thunder`) no `struct_lunar_altar`, exibir **Takuna** (`takuna_eclipse.svg`) no oceano sob luz de eclipse.
  - Completar o **Script Mestre da Lua Plena** → cutscene leve no canvas despertando **Astra (`dragon_mythic_lua`)**, dissipando o eclipse e liberando Astra como montaria suprema.

---

## Fase 6 — Multiplayer Co-op na Ilha do Host, Persistência & QA Final
**Meta:** Garantir que o co-op, o save pessoal e a performance rodem sem falhas.

- [x] **Save Pessoal + Co-op na Ilha do Host:**
  - Persistir progresso completo no `StorageManager` (IndexedDB + Firestore): mapa pessoal da Ilha Lua, interior da casa, acampamentos, inventário, `clothingState`, roupas compradas, features desbloqueadas, Cristais, Dragonpédia e Grimório Lua.
  - No `MultiplayerClient.js`, permitir que amigos convidados pelo código da sala editem tiles na Ilha Lua do host (sincronizando `tile_place` / `tile_remove` autoritativamente no save do host).
- [x] **Regras de Zona de Construção:**
  - Permitir posicionamento livre em toda a `ilha_lua` e no interior da casa; nas ilhas elementais, restringir a zonas de acampamento (ex.: fogueira, tenda, incubador).
- [x] **Checklist de QA Final:**
  - Testar jornada completa do minuto 0 (avatar zerado) até o Ato 5 (Astra despertado) sem travamentos nem softlocks.
  - Validar 60fps durante voo contínuo entre as 4 ilhas.
  - Validar `find src -name "*.js" -exec node --check {} +` e zero emojis na UI (`GEMINI.md`).
