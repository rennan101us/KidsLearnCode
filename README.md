<div align="center">

<img src="assets/homepage/hero-poster.jpg" alt="KidsLearnCode — Ilha Lua" width="100%" />

# KidsLearnCode — Ilha Lua

**RPG 2D educacional onde crianças aprendem programação real em Lua explorando uma ilha viva, resolvendo missões com blocos visuais, montando dragões e construindo o próprio mundo.**

[![Acessar na Vercel](https://img.shields.io/badge/Jogar%20Agora-Vercel-0f8e83?style=for-the-badge&logo=vercel&logoColor=white)](https://kids-learn-code.vercel.app)
[![JavaScript ES Modules](https://img.shields.io/badge/JavaScript-ES%20Modules-f59e0b?style=for-the-badge&logo=javascript&logoColor=white)](#tecnologias-utilizadas)
[![HTML5 Canvas & WebGL](https://img.shields.io/badge/Engine-Canvas%202D%20%2B%20WebGL-19c8b9?style=for-the-badge&logo=webgl&logoColor=white)](#arquitetura-do-projeto)
[![Lua Coding Studio](https://img.shields.io/badge/Linguagem%20Ensinada-Lua-2C2D72?style=for-the-badge&logo=lua&logoColor=white)](#principais-funcionalidades)

[Demo ao Vivo (Vercel)](https://kids-learn-code.vercel.app) · [Gameplay em Ação](#gameplay-em-ação) · [Funcionalidades](#principais-funcionalidades) · [Controles](#controles-do-jogo) · [Como Executar](#como-executar-localmente)

</div>

---

## Sobre o Projeto

O **KidsLearnCode (Ilha Lua)** é uma plataforma web interativa que transforma o aprendizado de lógica de programação e **Lua** em uma aventura 2D acolhedora inspirada em jogos de exploração de ilha.

Em vez de exercícios abstratos, a criança explora a ilha, conversa com mentores autônomos (como **Bambu, o Engenheiro** e **Arquimedes**), monta algoritmos com peças visuais traduzidas em tempo real para **código Lua**, fabrica móveis e estruturas para decorar a ilha, cria seu avatar modular e voa com dragões evolutivos — tudo acompanhado por um **Portal de Pais e Educadores**.

---

## Gameplay em Ação

Capturas reais gravadas diretamente na engine do jogo:

| Exploração da Ilha Viva | Estúdio de Blocos & Lua em Tempo Real |
| :---: | :---: |
| <img src="assets/readme/gameplay-explore.gif" alt="Exploração da Ilha Viva" width="100%" /> | <img src="assets/readme/gameplay-lua.gif" alt="Estúdio de Código Lua" width="100%" /> |
| *Caminhe pela ilha com água em shader WebGL, ciclo dia/noite, NPCs vivos e seta direcional dinâmica.* | *Conecte blocos visuais e veja a tradução instantânea para código Lua real para fabricar itens.* |

| Voo e Aventura com Dragões | Personalização e Construção na Ilha |
| :---: | :---: |
| <img src="assets/readme/gameplay-dragon-fly.gif" alt="Voo com Dragões" width="100%" /> | <img src="assets/readme/gameplay-customize.gif" alt="Personalização na Ilha" width="100%" /> |
| *Adote ovos, forme sua equipe de dragões, monte e sobrevoe a ilha com altitude dinâmica.* | *Abra a mochila em 3 estados, arraste itens para o terreno e decore sua própria ilha.* |

---

## Telas do Jogo

<div align="center">

| Mundo Aberto 2D & HUD Animal Island | Estúdio de Código Lua & Desafios |
| :---: | :---: |
| <img src="assets/homepage/preview-explore.jpg" alt="Exploração na Ilha Lua" width="100%" /> | <img src="assets/homepage/preview-lua-studio.jpg" alt="Estúdio de Código Lua" width="100%" /> |

</div>

---

## Heróis, Mestres & Dragões

<div align="center">

| Criador de Heróis Modular | Mentores Autônomos (IA Viva) | Dragões Companheiros |
| :---: | :---: | :---: |
| <img src="assets/homepage/char-hero-rennan.png" alt="Herói Personalizável" width="220" /> | <img src="assets/homepage/char-npc-arquimedes.jpg" alt="Mestre Arquimedes" width="220" /> | <img src="assets/homepage/char-dragon-volt.jpg" alt="Dragão Volt" width="220" /> |
| *Espécies, trajes, cores e animações por esqueleto SVG modular.* | *NPCs com máquina de estados (passeio, interação, diálogo e missões).* | *Sistema de ovos, formação, montaria, voo e evolução por XP.* |

</div>

---

## Principais Funcionalidades

- **Estúdio de Código Visual + Lua Real**: Paleta de blocos estilo quebra-cabeça (`ScratchBlockEngine` + `BlocklyLuaSystem`) que gera código **Lua** em tempo real e transforma a solução em itens reais no inventário.
- **Tutorial Interativo para Crianças**: Onboarding guiado passo a passo (`TutorialManager`) com visualizador de teclas, **seta direcional em 360°** apontando em tempo real para o mentor alvo, e tour interativo no Estúdio de Código.
- **Mochila / Inventário em 3 Estados**: Dock inferior no padrão visual **Animal Island UI** que inicia como pílula minimizada, expande para barra rápida horizontal de 1 linha (com controles `2x` e minimizar) e abre o inventário completo com abas de *Itens*, *Ferramentas*, *Ovos* e *Dragões* — com suporte a arrastar e soltar entre o mundo e a mochila.
- **Engine 2D + Shaders WebGL**: Renderização em Canvas 2D com `WebGLWaterShader`, `WebGLMagmaShader`, reflexos na água, espuma na costa, nuvens em movimento, grama alta interativa e ciclo dia/noite (`DayNightSystem`).
- **World Editor Integrado**: Modo de edição para criar terrenos, posicionamento de objetos, histórico Undo/Redo e exportação/persistência do mapa.
- **Multiplayer & Persistência Híbrida**: Suporte a WebSockets/P2P (`MultiplayerClient`, `P2PManager`), armazenamento local via IndexedDB/localStorage (`StorageManager`) e sincronização em nuvem (Supabase/Firebase).
- **Portal de Pais e Educadores**: Área dedicada com acompanhamento de progresso e verificação parental (`ParentPortal`, `ParentDashboardView`).

---

## Controles do Jogo

| Tecla / Ação | Função |
| :--- | :--- |
| `W` `A` `S` `D` ou `Setas` | Mover o personagem pela ilha |
| `Shift` | Correr (Sprint) |
| `E` | Interagir com mentores/NPCs e subir altitude em voo |
| `Q` | Descer altitude durante o voo |
| `Espaço` | Montar / desmontar do dragão |
| `B` ou `I` | Abrir / minimizar a Mochila |
| `1` – `4` | Selecionar dragões da formação |
| `Clique / Arrastar` | Posicionar ou recolher objetos diretamente no mapa |

---

## Arquitetura do Projeto

```text
KidsLearnCode/
├── index.html                  # Landing page institucional da Ilha Lua
├── play.html                   # Aplicação principal do jogo (Play Mode & World Editor)
├── css/                        # Estilos modulares (Animal Island UI, HUDs, modais, home)
├── assets/
│   ├── homepage/               # Imagens e ilustrações da landing page
│   ├── readme/                 # GIFs otimizados para documentação
│   ├── videos/                 # Clipes de gameplay da landing page
│   └── characters/             # Retratos e recursos de personagens
├── server/
│   └── multiplayer-server.js   # Servidor WebSocket para sessões multiplayer
└── src/
    ├── main.js                 # Orquestrador principal da engine, HUDs e game loop
    ├── home.js                 # Interações e animações da landing page
    ├── editor/
    │   └── EditorController.js # Controlador do Editor de Mundos
    ├── ui/                     # Criador de personagem, Portal dos Pais e Onboarding
    └── engine/
        ├── TutorialManager.js  # Tutorial guiado e seta direcional em tempo real
        ├── InventorySystem.js  # Inventário, ferramentas, ovos e dragões
        ├── BlocklyLuaSystem.js # Lições, desafios e tradução para Lua
        ├── ScratchBlockEngine.js
        ├── NPCManager.js       # IA autônoma de NPCs (FSM)
        ├── DragonManager.js    # Sistema de dragões, voo e combate
        ├── TileMap.js          # Mapa em camadas e colisão
        ├── WebGLWaterShader.js # Shader WebGL de água e efeitos atmosféricos
        └── animation/          # Renderizador modular de avatares SVG
```

---

## Tecnologias Utilizadas

- **Frontend & Engine**: HTML5 Canvas 2D, WebGL (GLSL Shaders), CSS3 (Animal Island UI), JavaScript (ES Modules — sem bundler pesado)
- **Áudio**: Web Audio API procedural (`SoundFX.js`)
- **Backend / Realtime**: Node.js, WebSockets (`ws`), Supabase & Firebase (auth/persistência)
- **Deploy**: [Vercel](https://kids-learn-code.vercel.app)

---

## Como Executar Localmente

### Pré-requisitos
- [Node.js](https://nodejs.org/) (v18+)

### Passos

```bash
# 1. Clone o repositório
git clone https://github.com/rennan101us/KidsLearnCode.git
cd KidsLearnCode

# 2. Instale as dependências
npm install

# 3. Inicie o servidor local (porta 8000)
npm run dev
```

Acesse no navegador:
- Landing Page: `http://localhost:8000/`
- Jogo (Ilha Lua): `http://localhost:8000/play.html`

Para executar também o servidor multiplayer local:

```bash
npm run server:multiplayer
```

---

## Deploy em Produção

A versão mais recente do projeto está publicada continuamente na Vercel:

**https://kids-learn-code.vercel.app**

---

## Créditos & Licenças

Este projeto utiliza bibliotecas e recursos de código aberto, respeitando suas respectivas licenças:

- **[pico.js](https://github.com/nenadmarkus/picojs)** — Detecção facial leve em JavaScript, por **Nenad Markuš** (Licença MIT), adaptado para ES Modules em [src/lib/pico.js](src/lib/pico.js).
- **[@vladmandic/human](https://github.com/vladmandic/human)** — Biblioteca de visão computacional client-side carregada via CDN em [src/lib/HumanEngine.js](src/lib/HumanEngine.js) (Licença MIT).
- **[ws](https://github.com/websockets/ws)** & **[Nodemailer](https://nodemailer.com/)** — Dependências Node.js para o servidor multiplayer e notificações (Licença MIT).
- **Tipografia ([Google Fonts](https://fonts.google.com/))** — `Nunito`, `Outfit`, `Cinzel` e `JetBrains Mono` (SIL Open Font License 1.1).
- **Tileset Overworld (`RPG-overworld-tileset/`)** — **[Vector RPG Overworld](https://rhosgfx.itch.io/vector-rpg-overworld-demo)** por **[RhosGFX](https://rhosgfx.itch.io/)**. Os sprites e tilesets dessa pasta permanecem sob a licença original do autor e **não** são redistribuídos sob a licença MIT do código-fonte.

### Licença do Projeto

O código-fonte deste projeto é distribuído sob a licença **MIT** (veja [LICENSE](LICENSE)). Assets gráficos de terceiros permanecem sob suas respectivas licenças originais.

---

<div align="center">
  Feito com carinho para inspirar a próxima geração de criadores e programadores na <strong>Ilha Lua</strong>.
</div>
