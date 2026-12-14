# Backup — Rework de Arte dos NPCs (Ilha Lua)

Este diretório guarda o backup integral dos novos estilos de arte vetorial (SVGs em camadas) e do renderizador/sistema de animação criado para o rework dos NPCs antes de restaurar o estilo modular original no jogo.

## NPCs Arquivados
1. **Bambu** (`npc_monkey_builder`) — `assets/bambu.svg`
2. **Brutus da Bigorna** (`npc_bull_blacksmith`) — `assets/brutus.svg`
3. **Flora dos Brotos** (`npc_rabbit_farmer`) — `assets/flora.svg`

## Arquivos Incluídos
- `assets/bambu.svg` (origem: `assets/characters/npcs/bambu.svg`)
- `assets/brutus.svg` (origem: `assets/characters/npcs/brutus.svg`)
- `assets/flora.svg` (origem: `assets/characters/npcs/flora.svg`)
- `src/NpcArtworkRenderer.js` (origem: `src/engine/animation/NpcArtworkRenderer.js`)

## Commits de Referência no Histórico Git
- `7f6efa1` — Redesenha e anima o Bambu na Ilha Lua
- `2463488` — Redesenha e anima o Brutus da Bigorna
- `6b760f3` — Redesenha e anima a Flora dos Brotos
- `85adc92` — Ajusta mechas traseiras da Flora

## Como Restaurar no Futuro
1. Copie `assets/*.svg` de volta para `assets/characters/npcs/`.
2. Copie `src/NpcArtworkRenderer.js` de volta para `src/engine/animation/NpcArtworkRenderer.js`.
3. Reaplique os ganchos de integração dos commits acima em:
   - `src/engine/animation/NPCAppearanceGenerator.js` (`artwork: 'bambu' | 'brutus' | 'flora'`)
   - `src/engine/animation/ModularAvatarRenderer.js`
   - `src/engine/NPCManager.js`
   - `src/engine/DialogueAndChatSystem.js`
   - `src/main.js`
