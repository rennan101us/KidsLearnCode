# Catálogo de Roupas e Acessórios — NPCs e Heróis (Baseado no Rework)

> **Fonte de Referência:** [GUIA_COMPLETO_E_REWORK.md](file:///Volumes/SSD%20FN501%20PRO/KidsLearnCode/assets/characters/visual-atual/GUIA_COMPLETO_E_REWORK.md)  
> **Escopo:** Detalhamento de **Top**, **Bottom**, **Calçado** e **Acessórios** (óculos, chapéus, lenços, aventais, cintos, colares, broches, entre outros) para todos os **9 NPCs Mestres** e **9 Heróis** (8 Heróis Dia/Noite + 1 Avatar Padrão).

---

## 1. Visão Geral Rápida

### 1.1. NPCs Mestres da Ilha Lua (9)

| # | Personagem (`ID`) | Top | Bottom | Calçado | Acessórios |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | **Bambu, o Engenheiro** (`npc_monkey_builder`) | Suéter tricô terracota (`top_sweater`, `#c2410c` / `#fed7aa`) | Calça cargo marrom (`pants_cargo`, `#78350f`) | Botas robustas (`boots_hunter`, `#78350f`) | Óculos redondos tartaruga (`round_wire`, `#5c3c26`), lápis atrás da orelha, cinto/bolso de carpinteiro com régua de madeira |
| 2 | **Brutus da Bigorna** (`npc_bull_blacksmith`) | Regata/colete de couro sem mangas (`top_sleeveless`, `#78350f` / `#fed7aa`) | Calça cargo carvão (`pants_cargo`, `#334155`) | Botas escuras grossas (`boots_hunter`, `#451a03`) | Avental pesado de forja com fivela de latão/dourada (`#f59e0b`), braçadeiras de couro nos antebraços |
| 3 | **Flora dos Brotos** (`npc_rabbit_farmer`) | Túnica manga longa esmeralda (`top_long_sleeve`, `#059669` / `#fef08a`) com bordado botânico | Saia plissada verde-floresta (`skirt_pleated`, `#064e3b`) | Botas de jardim marrons (`boots_hunter`, `#78350f`) | Presilha de cabelo de folhas e flor creme (paleta do Dragão da Floresta) |
| 4 | **Barnabé, o Barqueiro** (`npc_alligator_ferryman`) | Camiseta náutica azul-marinho (`top_tee`, `#1e3a8a` / `#93c5fd`) | Shorts jeans escuro (`shorts_denim`, `#172554`) | Sandálias de couro (`sandals_beach`, `#78350f`) | Quepe de marinheiro com fita azul-celeste, lenço náutico celeste (`#93c5fd`) no pescoço |
| 5 | **Pingo dos Icebergs** (`npc_penguin_angler`) | Suéter tricô turquesa com estampa de floco de neve (`top_sweater`, `#0891b2` / `#fef08a`) | Calça cargo teal inverno (`pants_cargo`, `#164e63`) | Botas de neve laranja (`boots_hunter`, `#ea580c`) | Cachecol macio amarelo-creme (`#fef08a`), gorro com pompom (opcional) |
| 6 | **Cromos, o Tecelão de Cores** (`npc_chameleon_magician`) | Blusa manga bufante violeta (`top_puffy_sleeve`, `#7c3aed` / `#fbcfe8`) com gola de laço rosa pastel | Calça cargo roxo-escuro (`pants_cargo`, `#4c1d95`) | Tênis verde-menta (`sneakers_classic`, `#19c8b9`) | Óculos redondos dourados (`round_wire`, `#d97706`), broche de paleta de tinta colorida, boina de pintor (opcional) |
| 7 | **Kai, o Tubarão das Ondas** (`npc_shark_surfer`) | Camiseta laranja sunset com faixa de onda dourada (`top_tee`, `#ea580c` / `#fde047`) | Shorts jeans azul vibrante (`shorts_denim`, `#2563eb`) | Sandálias de praia marrons (`sandals_beach`, `#78350f`) | Óculos escuros (`sunglasses_cool`, `#1e293b`), colar de concha/dente-de-mar creme |
| 8 | **Dr. Arquimedes** (`npc_owl_professor`) | Túnica/robe acadêmico manga longa índigo (`top_long_sleeve`, `#312e81` / `#38bdf8`) | Calça cargo azul-noite (`pants_cargo`, `#1e1b4b`) | Botas escuras elegantes (`boots_hunter`, `#0f172a`) | Óculos redondos dourados (`round_wire`, `#d97706`), gola acadêmica com runa celeste brilhante (`#38bdf8`) |
| 9 | **Mestre Casco** (`npc_turtle_elder`) | Suéter cerimonial esmeralda com brasão dourado de dragão (`top_sweater`, `#059669` / `#fef08a`) | Calça cargo verde-floresta (`pants_cargo`, `#064e3b`) | Sandálias de couro simples (`sandals_beach`, `#78350f`) | Colar de contas de madeira/âmbar, emblema dourado de ovo de dragão no peito |

---

### 1.2. Heróis da Ilha & Avatar Padrão (9)

| # | Personagem (`ID` / Turno) | Top | Bottom | Calçado | Acessórios |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 10 | **Ragnar, o Caçador** (`char_wolf_hunter_m` — Dia) | Túnica/regata rústica de couro (`top_sleeveless`, `#78350f` / `#fed7aa`) | Calça cargo marrom-escuro (`pants_cargo`, `#451a03`) | Botas altas de caçador (`boots_hunter`, `#3d2314`) | Ombreira/gola de pelúcia bege areia (`#fed7aa`), lenço de rastreador |
| 11 | **Lyra, a Rastreadora** (`char_wolf_hunter_f` — Dia) | Túnica manga longa de couro (`top_long_sleeve`, `#78350f` / `#fed7aa`) | Shorts exploradora cinza-ardósia (`#334155`) | Botas escuras de caçadora (`boots_hunter`, `#451a03`) | Fita na trança, broche/fecho de folha dourada |
| 12 | **Vlad, o Andarilho Noturno** (`char_bat_vampire_m` — Noite) | Suéter/túnica tricô escarlate (`top_sweater`, `#b91c1c` / `#1e293b`) | Calça cargo preto meia-noite (`pants_cargo`, `#0f172a`) | Botas escuras (`boots_hunter`, `#0f172a`) | Gola alta dramática carvão (`#1e293b`), pequeno broche prateado em formato de asa de morcego |
| 13 | **Carmilla, a Dama das Sombras** (`char_bat_vampire_f` — Noite) | Blusa manga bufante violeta (`top_puffy_sleeve`, `#7c3aed` / `#1e293b`) | Saia plissada ameixa escura (`skirt_pleated`, `#4c1d95`) | Botas índigo escuro (`boots_hunter`, `#1e1b4b`) | Laço de cabelo com meia-lua prateada, acabamento de renda carvão flat na gola |
| 14 | **Zephyr, o Vigia dos Ventos** (`char_eagle_archer_m` — Dia) | Camiseta azul-marinho (`top_tee`, `#1e3a8a` / `#93c5fd`) | Calça cargo azul-marinho escuro (`pants_cargo`, `#172554`) | Tênis ágeis azuis (`sneakers_classic`, `#1e3a8a`) | Lenço de ombro azul-celeste (`#93c5fd`) com detalhe de pena |
| 15 | **Astra, a Franco-Atiradora** (`char_eagle_archer_f` — Dia) | Túnica manga longa turquesa (`top_long_sleeve`, `#0891b2` / `#fef08a`) com detalhes dourados | Saia plissada teal escuro (`skirt_pleated`, `#164e63`) | Botas altas combinando (`boots_hunter`, `#164e63`) | Presilha de cabelo de asinha dourada, punhos dourados |
| 16 | **Merlin, o Arcanista** (`char_cat_mage_m` — Noite) | Túnica de mago manga longa índigo (`top_long_sleeve`, `#312e81` / `#38bdf8`) com detalhe de constelação | Calça cargo índigo escuro (`pants_cargo`, `#1e1b4b`) | Botas escuras (`boots_hunter`, `#0f172a`) | Óculos redondos dourados (`round_wire`, `#d97706`), broche de estrela ciano |
| 17 | **Luna, a Mística Lunar** (`char_cat_witch_f` — Noite) | Blusa de bruxa manga bufante violeta (`top_puffy_sleeve`, `#7c3aed` / `#fbcfe8`) com gola rosa pastel | Saia plissada roxo-escuro (`skirt_pleated`, `#4c1d95`) | Tênis lavanda (`sneakers_classic`, `#a855f7`) | Adorno de cabelo de losango dourado / lua crescente (ecoando o Dragão Mítico Lua) |
| 18 | **Aventureiro Padrão** (`hero_default`) | Camiseta explorador verde-menta (`top_tee`, `#19c8b9` / `#ffffff`) com gola branca | Shorts jeans azul clássico (`shorts_denim`, `#2563eb`) | Tênis laranja vibrante com sola branca (`sneakers_classic`, `#ea580c`) | Nenhum acessório obrigatório (base limpa canônica) |

---

## 2. Detalhamento Completo — NPCs Mestres (9)

### 1. Bambu, o Engenheiro (`npc_monkey_builder`)
- **Top:** Suéter de tricô aconchegante (`top_sweater`), cor primária terracota (`#c2410c`) e gola/detalhe pêssego-creme (`#fed7aa`).
- **Bottom:** Calça cargo (`pants_cargo`) marrom terroso (`#78350f`).
- **Calçado:** Botas robustas (`boots_hunter`) marrons (`#78350f`).
- **Acessórios:**
  - **Rosto:** Óculos redondos de armação fina tartaruga (`round_wire`, `#5c3c26`) com lentes translúcidas claras.
  - **Cabeça:** Lápis de carpinteiro preso atrás da orelha.
  - **Cintura (`accessory_waist`):** Cinto/avental de ferramentas de couro com bolso carregando régua de madeira miniatura.

### 2. Brutus da Bigorna (`npc_bull_blacksmith`)
- **Top:** Regata/colete de forja sem mangas (`top_sleeveless`), couro marrom-escuro (`#78350f`) com acabamento areia quente (`#fed7aa`).
- **Bottom:** Calça cargo (`pants_cargo`) cinza-carvão (`#334155`).
- **Calçado:** Botas grossas escuras (`boots_hunter`, `#451a03`).
- **Acessórios:**
  - **Tronco/Cintura (`accessory_waist`):** Avental pesado de ferreiro com fivela de latão/dourada (`#f59e0b`).
  - **Braços:** Braçadeiras de couro integradas aos antebraços.
  - **Óculos:** Nenhum.

### 3. Flora dos Brotos (`npc_rabbit_farmer`)
- **Top:** Túnica de manga longa (`top_long_sleeve`) verde-esmeralda (`#059669`) com gola amarelo-dourado (`#fef08a`) e bordado botânico.
- **Bottom:** Saia plissada (`skirt_pleated`) verde-floresta escuro (`#064e3b`).
- **Calçado:** Botas de jardim (`boots_hunter`) marrons (`#78350f`).
- **Acessórios:**
  - **Cabeça (`accessory_head`):** Presilha de folhas e flor creme (mesma paleta botânica do `dragon_land_forest`).
  - **Óculos:** Nenhum.

### 4. Barnabé, o Barqueiro (`npc_alligator_ferryman`)
- **Top:** Camiseta náutica (`top_tee`) azul-marinho (`#1e3a8a`) com detalhes azul-celeste (`#93c5fd`).
- **Bottom:** Shorts jeans (`shorts_denim`) azul-marinho escuro (`#172554`).
- **Calçado:** Sandálias de praia em couro (`sandals_beach`, `#78350f`).
- **Acessórios:**
  - **Cabeça (`accessory_head`):** Quepe de marinheiro com fita azul-celeste.
  - **Pescoço (`accessory_neck`):** Lenço náutico azul-celeste (`#93c5fd`).
  - **Óculos:** Nenhum.

### 5. Pingo dos Icebergs (`npc_penguin_angler`)
- **Top:** Suéter de tricô (`top_sweater`) turquesa (`#0891b2`) com padronagem de flocos de neve no peito/ombros e detalhe amarelo-creme (`#fef08a`).
- **Bottom:** Calça cargo de inverno (`pants_cargo`) teal profundo (`#164e63`).
- **Calçado:** Botas de neve (`boots_hunter`) laranja vibrante (`#ea580c`).
- **Acessórios:**
  - **Pescoço (`accessory_neck`):** Cachecol macio amarelo-creme (`#fef08a`).
  - **Cabeça (`accessory_head`):** Gorro de lã com pompom (opcional no rework).
  - **Óculos:** Nenhum.

### 6. Cromos, o Tecelão de Cores (`npc_chameleon_magician`)
- **Top:** Blusa artística de manga bufante (`top_puffy_sleeve`) violeta (`#7c3aed`) com gola de laço rosa pastel (`#fbcfe8`).
- **Bottom:** Calça cargo (`pants_cargo`) roxo-profundo (`#4c1d95`).
- **Calçado:** Tênis clássico (`sneakers_classic`) verde-menta (`#19c8b9`).
- **Acessórios:**
  - **Rosto:** Óculos redondos de armação dourada (`round_wire`, `#d97706`) com lente clara.
  - **Tronco/Pescoço:** Broche de paleta de tintas colorida.
  - **Cabeça (`accessory_head`):** Boina de pintor (opcional no rework).

### 7. Kai, o Tubarão das Ondas (`npc_shark_surfer`)
- **Top:** Camiseta tropical (`top_tee`) laranja sunset (`#ea580c`) com faixa de onda dourada (`#fde047`).
- **Bottom:** Shorts jeans / bermuda de praia (`shorts_denim`) azul vibrante (`#2563eb`).
- **Calçado:** Sandálias de praia (`sandals_beach`) marrons (`#78350f`).
- **Acessórios:**
  - **Rosto:** Óculos escuros estilosos (`sunglasses_cool`, `#1e293b`) com brilho diagonal suave.
  - **Pescoço (`accessory_neck`):** Colar de concha / dente-de-mar creme.

### 8. Dr. Arquimedes (`npc_owl_professor`)
- **Top:** Túnica/robe acadêmico de manga longa (`top_long_sleeve`) índigo noturno (`#312e81`) com acabamento ciano (`#38bdf8`).
- **Bottom:** Calça cargo (`pants_cargo`) azul-marinho noturno (`#1e1b4b`).
- **Calçado:** Botas escuras elegantes (`boots_hunter`, `#0f172a`).
- **Acessórios:**
  - **Rosto:** Óculos redondos dourados (`round_wire`, `#d97706`) com lente translúcida.
  - **Pescoço (`accessory_neck`):** Gola acadêmica com detalhe de runas estelares ciano (`#38bdf8`, mesma linguagem rúnica do `dragon_mythic_lua`).

### 9. Mestre Casco (`npc_turtle_elder`)
- **Top:** Suéter cerimonial de tricô (`top_sweater`) verde-esmeralda (`#059669`) com bordado dourado (`#fef08a`).
- **Bottom:** Calça cargo (`pants_cargo`) verde-floresta profundo (`#064e3b`).
- **Calçado:** Sandálias simples de couro (`sandals_beach`, `#78350f`).
- **Acessórios:**
  - **Pescoço (`accessory_neck`):** Colar de contas de madeira/âmbar.
  - **Tronco:** Emblema dourado de brasão/ovo de dragão no peito.
  - **Óculos:** Nenhum.

---

## 3. Detalhamento Completo — Heróis da Ilha & Avatar Padrão (9)

### 10. Ragnar, o Caçador (`char_wolf_hunter_m` — Dia)
- **Top:** Túnica/regata rústica de couro sem mangas (`top_sleeveless`, `#78350f` / `#fed7aa`).
- **Bottom:** Calça cargo (`pants_cargo`) marrom-escuro (`#451a03`).
- **Calçado:** Botas altas de caçador (`boots_hunter`, `#3d2314`).
- **Acessórios:**
  - **Pescoço/Ombros (`accessory_neck`):** Ombreira/gola com acabamento de pelúcia bege areia (`#fed7aa`) e lenço de rastreador.

### 11. Lyra, a Rastreadora (`char_wolf_hunter_f` — Dia)
- **Top:** Túnica de rastreadora manga longa (`top_long_sleeve`) em couro quente (`#78350f`) com acabamento areia (`#fed7aa`).
- **Bottom:** Shorts de exploradora cinza-ardósia (`#334155`).
- **Calçado:** Botas escuras de caçadora (`boots_hunter`, `#451a03`).
- **Acessórios:**
  - **Cabeça (`accessory_head`):** Fita amarrada na trança.
  - **Tronco/Pescoço:** Broche/fecho de folha dourada.

### 12. Vlad, o Andarilho Noturno (`char_bat_vampire_m` — Noite)
- **Top:** Suéter/túnica de tricô (`top_sweater`) vermelho-escarlate (`#b91c1c`) com acabamento carvão (`#1e293b`).
- **Bottom:** Calça cargo (`pants_cargo`) preto meia-noite (`#0f172a`).
- **Calçado:** Botas escuras (`boots_hunter`, `#0f172a`).
- **Acessórios:**
  - **Pescoço (`accessory_neck`):** Gola alta dramática carvão (`#1e293b`) presa por um pequeno broche prateado em formato de asa de morcego.

### 13. Carmilla, a Dama das Sombras (`char_bat_vampire_f` — Noite)
- **Top:** Blusa de manga bufante (`top_puffy_sleeve`) violeta rico (`#7c3aed`) com detalhe de renda carvão (`#1e293b`).
- **Bottom:** Saia plissada (`skirt_pleated`) ameixa escura (`#4c1d95`).
- **Calçado:** Botas índigo escuro (`boots_hunter`, `#1e1b4b`).
- **Acessórios:**
  - **Cabeça (`accessory_head`):** Laço de cabelo com adorno de meia-lua prateada.
  - **Pescoço (`accessory_neck`):** Acabamento de renda flat 2-tons na gola.

### 14. Zephyr, o Vigia dos Ventos (`char_eagle_archer_m` — Dia)
- **Top:** Camiseta de corredor dos ventos (`top_tee`) azul-marinho (`#1e3a8a`) com detalhe azul-celeste (`#93c5fd`).
- **Bottom:** Calça cargo (`pants_cargo`) azul-marinho escuro (`#172554`).
- **Calçado:** Tênis ágeis (`sneakers_classic`) azul-marinho (`#1e3a8a`).
- **Acessórios:**
  - **Pescoço/Ombros (`accessory_neck`):** Lenço de ombro azul-celeste (`#93c5fd`) com detalhe de pena (harmonizado com o `dragon_fly_zephyr`).

### 15. Astra, a Franco-Atiradora (`char_eagle_archer_f` — Dia)
- **Top:** Túnica de manga longa (`top_long_sleeve`) turquesa (`#0891b2`) com detalhes amarelo-dourado (`#fef08a`).
- **Bottom:** Saia plissada (`skirt_pleated`) teal profundo (`#164e63`).
- **Calçado:** Botas altas combinando (`boots_hunter`, `#164e63`).
- **Acessórios:**
  - **Cabeça (`accessory_head`):** Presilha de cabelo de asinha dourada.
  - **Braços:** Punhos dourados nos pulsos.

### 16. Merlin, o Arcanista (`char_cat_mage_m` — Noite)
- **Top:** Túnica de mago manga longa (`top_long_sleeve`) índigo noturno (`#312e81`) com acabamento de constelação ciano (`#38bdf8`).
- **Bottom:** Calça cargo (`pants_cargo`) índigo escuro (`#1e1b4b`).
- **Calçado:** Botas escuras (`boots_hunter`, `#0f172a`).
- **Acessórios:**
  - **Rosto:** Óculos redondos dourados (`round_wire`, `#d97706`) com lente clara.
  - **Tronco/Pescoço:** Broche de estrela ciano.

### 17. Luna, a Mística Lunar (`char_cat_witch_f` — Noite)
- **Top:** Blusa de bruxa manga bufante (`top_puffy_sleeve`) violeta (`#7c3aed`) com gola rosa pastel (`#fbcfe8`).
- **Bottom:** Saia plissada (`skirt_pleated`) roxo-profundo (`#4c1d95`).
- **Calçado:** Tênis clássico (`sneakers_classic`) lavanda (`#a855f7`).
- **Acessórios:**
  - **Cabeça (`accessory_head`):** Adorno de losango dourado / lua crescente (ecoando diretamente o `dragon_mythic_lua`).

### 18. Aventureiro Padrão (`hero_default`)
- **Top:** Camiseta explorador (`top_tee`) verde-menta Animal Island (`#19c8b9`) com gola branca (`#ffffff`).
- **Bottom:** Shorts jeans (`shorts_denim`) azul clássico (`#2563eb`).
- **Calçado:** Tênis clássico (`sneakers_classic`) laranja vibrante (`#ea580c`) com sola branca.
- **Acessórios:** Nenhum (referência base limpa para o avatar inicial do jogador).

---

## 4. Resumo de Peças e Camadas de Acessórios no Rework

- **Estilos de Top utilizados:** `top_tee` (4), `top_long_sleeve` (5), `top_sweater` (4), `top_puffy_sleeve` (3), `top_sleeveless` (2).
- **Estilos de Bottom utilizados:** `pants_cargo` (10), `skirt_pleated` (4), `shorts_denim` / shorts (4).
- **Estilos de Calçado utilizados:** `boots_hunter` (11), `sneakers_classic` (4), `sandals_beach` (3).
- **Camadas de Acessórios previstas no Rework:**
  - **Rosto / Óculos:** `round_wire` (Bambu, Cromos, Dr. Arquimedes, Merlin) e `sunglasses_cool` (Kai).
  - **Cabeça (`accessory_head`):** Presilha de folha e flor (Flora), quepe de marinheiro (Barnabé), gorro com pompom (Pingo), boina de pintor (Cromos), lápis atrás da orelha (Bambu), fita na trança (Lyra), laço com meia-lua (Carmilla), presilha de asinha dourada (Astra), adorno de losango/lua crescente (Luna).
  - **Pescoço / Ombros (`accessory_neck`):** Lenço náutico (Barnabé), cachecol (Pingo), colar de concha (Kai), gola rúnica (Dr. Arquimedes), colar de contas (Mestre Casco), ombreira de pelúcia e lenço (Ragnar), gola alta com broche de morcego (Vlad), renda na gola (Carmilla), lenço com pena (Zephyr).
  - **Cintura / Tronco (`accessory_waist` e peito):** Cinto/bolso de carpinteiro com régua (Bambu), avental de forja com fivela (Brutus), broche de paleta (Cromos), emblema de ovo de dragão (Mestre Casco), broche de folha dourada (Lyra), broche de estrela ciano (Merlin).
  - **Braços:** Braçadeiras de couro (Brutus) e punhos dourados (Astra).
