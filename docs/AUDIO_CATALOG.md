# Catálogo Oficial de Áudio & Músicas — KidsLearnCode

Este documento lista todas as trilhas musicais (`.wav`) e efeitos sonoros (SFX) mapeados na engine (`src/engine/MusicManager.js` e `src/engine/SoundFX.js`).

> **Onde colocar os arquivos `.wav`:**  
> Coloque as trilhas musicais em `public/audio/music/` com os nomes exatos abaixo. Enquanto um arquivo `.wav` não existir na pasta, o `MusicManager` faz fallback silencioso sem gerar erros no jogo.

---

## 1. Músicas de Fundo por Ilha (Exploração — Loop `.wav`)

| Ilha (`biomeId`) | Arquivo `.wav` | BPM | Estilo & Instrumentação (Referência) |
| :--- | :--- | :---: | :--- |
| **Ilha Lua** (`ilha_lua`) | `public/audio/music/island_ilha_lua.wav` | 108 | Aconchegante e aventuresco (Animal Crossing + Pokémon Paldea town): violão acústico, marimba, flauta doce, baixo quente e percussão leve. |
| **Ilha Glacial** (`ilha_glacial`) | `public/audio/music/island_ilha_glacial.wav` | 96 | Cristalino e mágico: celesta, glockenspiel, piano suave, cordas etéreas e sinos de gelo com brisa sutil. |
| **Ilha Vulcânica** (`ilha_vulcanica`) | `public/audio/music/island_ilha_vulcanica.wav` | 118 | Tribal e energético: taiko/percussão vulcânica, marimba grave, metais épicos e guitarra acústica rítmica. |
| **Ilha Tempestuosa** (`ilha_tempestade`) | `public/audio/music/island_ilha_tempestade.wav` | 124 | Misterioso e eletrizante: arpejos de sintetizador, cordas em staccato, baixo pulsante e clima de aventura elétrica. |

---

## 2. Músicas de Batalha — Dragões Selvagens por Ilha (Loop `.wav`)
*Referência: Batalhas modernas de Pokémon (Scarlet/Violet, Sword/Shield) — ritmo alto, linha de baixo marcante, synth lead + orquestra/rock empolgante.*

| Ilha | Arquivo `.wav` | BPM | Prompt / Direção Musical |
| :--- | :--- | :---: | :--- |
| **Ilha Lua (Selvagem)** | `public/audio/music/battle_wild_ilha_lua.wav` | 152 | Modern Pokemon wild battle theme, upbeat orchestral rock + bright synth leads, punchy bassline, energetic drums, heroic adventure vibe, seamless loop, instrumental. |
| **Ilha Glacial (Selvagem)** | `public/audio/music/battle_wild_ilha_glacial.wav` | 148 | Modern Pokemon ice region wild battle theme, fast crystalline arpeggios, electric guitar + dramatic violin, driving electronic drums, crisp icy energy, seamless loop, instrumental. |
| **Ilha Vulcânica (Selvagem)** | `public/audio/music/battle_wild_ilha_vulcanica.wav` | 162 | Modern Pokemon volcano wild battle theme, intense power rock, heavy taiko drums, blazing brass stabs, fiery synth solo, adrenaline-pumping, seamless loop, instrumental. |
| **Ilha Tempestuosa (Selvagem)** | `public/audio/music/battle_wild_ilha_tempestade.wav` | 166 | Modern Pokemon electric storm battle theme, high-voltage EDM rock hybrid, slap bass, razor-sharp synth leads, thunderous percussion, exhilarating pace, seamless loop, instrumental. |

---

## 3. Músicas de Batalha — NPCs Heróis por Arquétipo (Loop `.wav`)
*Cada arquétipo cobre o par masculino/feminino. Também é possível sobrescrever qualquer NPC individual (Heróis ou Mestres) em `MUSIC_MANIFEST.npcIndividualOverrides` no arquivo `src/engine/MusicManager.js`.*

| Arquétipo / NPCs | Arquivo `.wav` | BPM | Prompt / Direção Musical |
| :--- | :--- | :---: | :--- |
| **Lobisomem Caçador** (`char_wolf_hunter_m`, `char_wolf_hunter_f`) | `public/audio/music/battle_npc_wolf_hunter.wav` | 158 | Modern Pokemon rival battle theme, fierce wild forest rock, howling electric guitar riff, tribal percussion, energetic brass, competitive spirit, seamless loop, instrumental. |
| **Morcego Vampiro** (`char_bat_vampire_m`, `char_bat_vampire_f`) | `public/audio/music/battle_npc_bat_vampire.wav` | 154 | Modern Pokemon gothic/dark trainer battle theme, harpsichord + modern synthwave rock, dramatic strings, fast slap bass, stylish and thrilling, seamless loop, instrumental. |
| **Águia Arqueira** (`char_eagle_archer_m`, `char_eagle_archer_f`) | `public/audio/music/battle_npc_eagle_archer.wav` | 164 | Modern Pokemon sky ace trainer battle theme, soaring heroic melodies, fast acoustic+electric guitar, sweeping brass and wind instruments, uplifting high-speed beat, seamless loop, instrumental. |
| **Gato Mago** (`char_cat_mage_m`, `char_cat_witch_f`) | `public/audio/music/battle_npc_cat_mage.wav` | 156 | Modern Pokemon champion/mystic trainer battle theme, cosmic orchestral synth-rock, sparkling piano arpeggios, funky bassline, magical and exhilarating climax, seamless loop, instrumental. |

---

## 4. Fanfarras de Batalha (Não-loop `.wav`)
*Ao terminar, o `MusicManager` retorna automaticamente com crossfade para a música da ilha atual.*

| Evento | Arquivo `.wav` | Duração Ideal | Descrição |
| :--- | :--- | :---: | :--- |
| **Vitória** | `public/audio/music/fanfare_victory.wav` | 3–5s | Fanfarra triunfante estilo Pokémon moderno (metais + sinos + acorde final brilhante). |
| **Derrota** | `public/audio/music/fanfare_defeat.wav` | 3–4s | Cadência curta melancólica/encorajadora antes de voltar à ilha. |

---

## 5. Efeitos Sonoros (SFX) — 40 Skills dos 10 Dragões (Web Audio + Override `.wav`)
Todas as 40 skills já possuem assinatura sonora procedural exclusiva em `SoundFX.playDragonSkill(skill)` combinando **10 perfis elementais** (`wind`, `electric`, `solar`, `earth`, `fire`, `nature`, `water`, `ice`, `shadow`, `stellar`) × **4 papéis** (`attack`, `terrain`, `ultimate`, `dodge`).

| Dragão | Elemento | Slot 1 (Attack) | Slot 2 (Terrain) | Slot 3 (Ultimate) | Slot 4 (Dodge) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Zephyra** | `wind` | `zephyr_s1` | `zephyr_s2` | `zephyr_s3` | `zephyr_s4` |
| **Volt** | `electric` | `volt_s1` | `volt_s2` | `volt_s3` | `volt_s4` |
| **Sol** | `solar` | `solar_s1` | `solar_s2` | `solar_s3` | `solar_s4` |
| **Terran** | `earth` | `terran_s1` | `terran_s2` | `terran_s3` | `terran_s4` |
| **Ignis** | `fire` | `ignis_s1` | `ignis_s2` | `ignis_s3` | `ignis_s4` |
| **Sylva** | `nature` | `sylva_s1` | `sylva_s2` | `sylva_s3` | `sylva_s4` |
| **Coralis** | `water` | `coralis_s1` | `coralis_s2` | `coralis_s3` | `coralis_s4` |
| **Glacius** | `ice` | `glacius_s1` | `glacius_s2` | `glacius_s3` | `glacius_s4` |
| **Nox** | `shadow` | `nox_s1` | `nox_s2` | `nox_s3` | `nox_s4` |
| **Astra** | `stellar` | `astra_s1` | `astra_s2` | `astra_s3` | `astra_s4` |

> **Como substituir qualquer skill por um `.wav` customizado:**  
> Chame `soundFX.registerSkillWav('ignis_s3', 'audio/sfx/skills/ignis_s3.wav')`.

---

## 6. Outros SFX já integrados no `SoundFX.js`
- **Combate:** `playBattleStart`, `playSkillTelegraph`, `playHitImpact`, `playBarrierBounce`, `playBattleVictory`, `playBattleDefeat`, `playDragonRoar`
- **Mundo & Interação:** `playFootstep(biomeId)`, `playTallGrassRustle`, `playPlaceObject`, `playStashInBag`, `playPetHearts`, `playChomp`, `playPoof`, `playAchievementFanfare`
- **UI & Blocos de Código:** `playPop`, `playHomeClick`, `playPickUp`, `playSnap`, `playSuccess`, `playDrawerToggle`, `playErrorBuzz`, `playBlop`
