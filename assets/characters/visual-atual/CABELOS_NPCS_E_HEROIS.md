# Catálogo de Cabelos e Cores — NPCs e Heróis (Baseado no Rework)

> **Fonte de Referência:** [GUIA_COMPLETO_E_REWORK.md](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/assets/characters/visual-atual/GUIA_COMPLETO_E_REWORK.md)  
> **Escopo:** Descrição do estilo de cabelo, ID da base (`head_XX`), paleta de cores (base e sombra 2-tons do rework) e estrutura de camadas (frente/trás) para todos os **9 NPCs Mestres** e **9 Heróis** (8 Heróis Dia/Noite + 1 Avatar Padrão).

---

## 1. Visão Geral Rápida

### 1.1. NPCs Mestres da Ilha Lua (9)

| # | Personagem (`ID`) | Base (`head_XX`) | Estilo de Cabelo | Cor Base (Hex) | Cor de Sombra (Hex) | Camada Traseira |
| :-: | :--- | :---: | :--- | :---: | :---: | :---: |
| 1 | **Bambu, o Engenheiro** (`npc_monkey_builder`) | `head_07` | Curto despojado em camadas | Castanho médio (`#684022`) | `#452611` | Não |
| 2 | **Brutus da Bigorna** (`npc_bull_blacksmith`) | `head_14` | Penteado robusto e espesso | Preto ônix (`#1f242b`) | `#101317` | Sim |
| 3 | **Flora dos Brotos** (`npc_rabbit_farmer`) | `head_12` | Longo ondulado | Ruivo acobreado (`#a63a1e`) | `#74200b` | Sim |
| 4 | **Barnabé, o Barqueiro** (`npc_alligator_ferryman`) | `head_03` | Curto alinhado / arrumado | Castanho escuro (`#3d2314`) | `#241208` | Não |
| 5 | **Pingo dos Icebergs** (`npc_penguin_angler`) | `head_02` | Curto fofo / volumoso | Azul oceano (`#2563eb`) | `#1d4ed8` | Não |
| 6 | **Cromos, o Tecelão de Cores** (`npc_chameleon_magician`) | `head_16` | Espetado excêntrico / fofo | Lavanda (`#a855f7`) | `#7e22ce` | Não |
| 7 | **Kai, o Tubarão das Ondas** (`npc_shark_surfer`) | `head_04` | Praiano despojado / ao vento | Loiro dourado (`#f3c457`) | `#c49429` | Não |
| 8 | **Dr. Arquimedes** (`npc_owl_professor`) | `head_09` | Erudito com mechas / repartido | Cinza prata (`#94a3b8`) | `#64748b` | Não |
| 9 | **Mestre Casco** (`npc_turtle_elder`) | `head_01` | Clássico macio ancestral | Platinado ancestral (`#faeed1`) | `#c9ba9b` | Não |

---

### 1.2. Heróis da Ilha & Avatar Padrão (9)

| # | Personagem (`ID` / Turno) | Base (`head_XX`) | Estilo de Cabelo | Cor Base (Hex) | Camada Traseira |
| :-: | :--- | :---: | :--- | :---: | :---: |
| 10 | **Ragnar, o Caçador** (`char_wolf_hunter_m` — Dia) | `head_08` | Arrepiado / aventureiro | Castanho escuro (`#3d2314`) | Não |
| 11 | **Lyra, a Rastreadora** (`char_wolf_hunter_f` — Dia) | `head_05` | Penteado com trança | Castanho médio (`#684022`) | Não |
| 12 | **Vlad, o Andarilho Noturno** (`char_bat_vampire_m` — Noite) | `head_10` | Liso elegante repartido | Preto ônix (`#1f242b`) | Não |
| 13 | **Carmilla, a Dama das Sombras** (`char_bat_vampire_f` — Noite) | `head_15` | Cachos góticos volumosos | Preto ônix (`#1f242b`) | Sim (rework) |
| 14 | **Zephyr, o Vigia dos Ventos** (`char_eagle_archer_m` — Dia) | `head_04` | Despojado soprado pelo vento | Loiro dourado (`#f3c457`) | Não |
| 15 | **Astra, a Franco-Atiradora** (`char_eagle_archer_f` — Dia) | `head_12` | Longo fluido | Platinado (`#faeed1`) | Sim |
| 16 | **Merlin, o Arcanista** (`char_cat_mage_m` — Noite) | `head_09` | Com mechas e franja repartida suave | Cinza prata (`#94a3b8`) | Não |
| 17 | **Luna, a Mística Lunar** (`char_cat_witch_f` — Noite) | `head_16` | Mágico fofo / espetado | Lavanda (`#a855f7`) | Não |
| 18 | **Aventureiro Padrão** (`hero_default`) | `head_01` | Curto clássico alinhado | Castanho escuro (`#3d2314`) | Não |

---

## 2. Detalhamento Individual — NPCs Mestres (9)

### 1. Bambu, o Engenheiro (`npc_monkey_builder`)
- **Base:** `head_07`
- **Estilo:** Cabelo curto despojado com mechas em camadas.
- **Cor:** Castanho médio (`#684022`), com sombra tonal `#452611`.
- **Observação de Rework:** Leva um lápis de carpinteiro preso atrás da orelha.

### 2. Brutus da Bigorna (`npc_bull_blacksmith`)
- **Base:** `head_14` (possui volume traseiro em `backSvgContent`)
- **Estilo:** Penteado robusto, grosso e marcante.
- **Cor:** Preto ônix (`#1f242b`), com sombra tonal `#101317`.

### 3. Flora dos Brotos (`npc_rabbit_farmer`)
- **Base:** `head_12` (par frente + trás: `head_12_front` / `head_12_back`)
- **Estilo:** Cabelo longo e ondulado caindo atrás dos ombros.
- **Cor:** Ruivo acobreado (`#a63a1e`), com sombra tonal `#74200b`.
- **Observação de Rework:** Adornado com presilha de folhas e flor creme.

### 4. Barnabé, o Barqueiro (`npc_alligator_ferryman`)
- **Base:** `head_03`
- **Estilo:** Cabelo curto e bem alinhado.
- **Cor:** Castanho escuro (`#3d2314`), com sombra tonal `#241208`.
- **Observação de Rework:** Usado sob o quepe de marinheiro.

### 5. Pingo dos Icebergs (`npc_penguin_angler`)
- **Base:** `head_02`
- **Estilo:** Cabelo curto fofo e macio.
- **Cor:** Azul oceano (`#2563eb`), com sombra tonal `#1d4ed8`.
- **Observação de Rework:** Compatível com gorro com pompom opcional.

### 6. Cromos, o Tecelão de Cores (`npc_chameleon_magician`)
- **Base:** `head_16`
- **Estilo:** Cabelo espetado excêntrico e estilizado.
- **Cor:** Lavanda (`#a855f7`), com sombra tonal `#7e22ce`.
- **Observação de Rework:** Compatível com boina de pintor opcional.

### 7. Kai, o Tubarão das Ondas (`npc_shark_surfer`)
- **Base:** `head_04`
- **Estilo:** Cabelo praiano despojado, com textura queimada de sol.
- **Cor:** Loiro dourado (`#f3c457`), com sombra tonal `#c49429`.

### 8. Dr. Arquimedes (`npc_owl_professor`)
- **Base:** `head_09`
- **Estilo:** Cabelo erudito com mechas laterais.
- **Cor:** Cinza prata (`#94a3b8`), com sombra tonal `#64748b`.

### 9. Mestre Casco (`npc_turtle_elder`)
- **Base:** `head_01`
- **Estilo:** Cabelo curto clássico e macio.
- **Cor:** Platinado ancestral (`#faeed1`), com sombra tonal `#c9ba9b`.

---

## 3. Detalhamento Individual — Heróis da Ilha & Avatar Padrão (9)

### 10. Ragnar, o Caçador (`char_wolf_hunter_m` — Dia)
- **Base:** `head_08`
- **Estilo:** Cabelo arrepiado de visual aventureiro.
- **Cor:** Castanho escuro (`#3d2314`).

### 11. Lyra, a Rastreadora (`char_wolf_hunter_f` — Dia)
- **Base:** `head_05`
- **Estilo:** Penteado com trança.
- **Cor:** Castanho médio (`#684022`).
- **Observação de Rework:** Traz fita amarrada na trança.

### 12. Vlad, o Andarilho Noturno (`char_bat_vampire_m` — Noite)
- **Base:** `head_10`
- **Estilo:** Penteado liso elegante e repartido.
- **Cor:** Preto ônix (`#1f242b`).

### 13. Carmilla, a Dama das Sombras (`char_bat_vampire_f` — Noite)
- **Base:** `head_15` (frente + trás no rework)
- **Estilo:** Cachos góticos volumosos.
- **Cor:** Preto ônix (`#1f242b`).
- **Observação de Rework:** Adornado com laço de cabelo com meia-lua prateada.

### 14. Zephyr, o Vigia dos Ventos (`char_eagle_archer_m` — Dia)
- **Base:** `head_04`
- **Estilo:** Cabelo despojado com movimento soprado pelo vento.
- **Cor:** Loiro dourado (`#f3c457`).

### 15. Astra, a Franco-Atiradora (`char_eagle_archer_f` — Dia)
- **Base:** `head_12` (par frente + trás)
- **Estilo:** Cabelo longo e fluido.
- **Cor:** Platinado (`#faeed1`).
- **Observação de Rework:** Adornado com presilha de asinha dourada.

### 16. Merlin, o Arcanista (`char_cat_mage_m` — Noite)
- **Base:** `head_09`
- **Estilo:** Cabelo com mechas e franja repartida suave.
- **Cor:** Cinza prata (`#94a3b8`).

### 17. Luna, a Mística Lunar (`char_cat_witch_f` — Noite)
- **Base:** `head_16`
- **Estilo:** Cabelo mágico fofo e espetado.
- **Cor:** Lavanda (`#a855f7`).
- **Observação de Rework:** Adornado com losango dourado / lua crescente.

### 18. Aventureiro Padrão (`hero_default`)
- **Base:** `head_01`
- **Estilo:** Cabelo curto clássico e arrumado.
- **Cor:** Castanho escuro (`#3d2314`).

---

## 4. Resumo de Paleta e Reuso de Bases (`head_XX`)

### Paleta Oficial de Cores de Cabelo (8 Tons)
- **Castanho escuro (`#3d2314` / sombra `#241208`):** Barnabé, Ragnar, Aventureiro Padrão.
- **Preto ônix (`#1f242b` / sombra `#101317`):** Brutus, Vlad, Carmilla.
- **Castanho médio (`#684022` / sombra `#452611`):** Bambu, Lyra.
- **Loiro dourado (`#f3c457` / sombra `#c49429`):** Kai, Zephyr.
- **Cinza prata (`#94a3b8` / sombra `#64748b`):** Dr. Arquimedes, Merlin.
- **Platinado (`#faeed1` / sombra `#c9ba9b`):** Mestre Casco, Astra.
- **Lavanda (`#a855f7` / sombra `#7e22ce`):** Cromos, Luna.
- **Ruivo acobreado (`#a63a1e` / sombra `#74200b`):** Flora.
- **Azul oceano (`#2563eb` / sombra `#1d4ed8`):** Pingo.

### Bases de Cabelo Compartilhadas (13 modelos usados entre 18 personagens)
- **`head_01`:** Mestre Casco, Aventureiro Padrão
- **`head_02`:** Pingo
- **`head_03`:** Barnabé
- **`head_04`:** Kai, Zephyr
- **`head_05`:** Lyra
- **`head_07`:** Bambu
- **`head_08`:** Ragnar
- **`head_09`:** Dr. Arquimedes, Merlin
- **`head_10`:** Vlad
- **`head_12` (frente + trás):** Flora, Astra
- **`head_14` (frente + trás):** Brutus
- **`head_15` (frente + trás):** Carmilla
- **`head_16`:** Cromos, Luna
