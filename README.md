<div align="center">

<img src="assets/homepage/hero-poster.jpg" alt="Takuna — Ilha Lua" width="100%" />

# Takuna — Ilha Lua

**RPG 2D educacional onde crianças aprendem programação real em Lua explorando um arquipélago vivo, resolvendo missões com blocos visuais, voando com dragões e construindo o próprio mundo.**

[![Jogar Agora em takuna.com.br](https://img.shields.io/badge/Jogar%20Agora-takuna.com.br-0f8e83?style=for-the-badge&logo=vercel&logoColor=white)](https://www.takuna.com.br)
[![Linguagem Lua](https://img.shields.io/badge/Linguagem%20Ensinada-Lua-2C2D72?style=for-the-badge&logo=lua&logoColor=white)](#principais-funcionalidades)
[![Engine Canvas 2D + WebGL](https://img.shields.io/badge/Engine-Canvas%202D%20%2B%20WebGL-19c8b9?style=for-the-badge&logo=webgl&logoColor=white)](#arquitetura-do-projeto)
[![Firebase & WebRTC P2P](https://img.shields.io/badge/Cloud-Firebase%20%2B%20WebRTC%20P2P-f59e0b?style=for-the-badge&logo=firebase&logoColor=white)](#tecnologias-utilizadas)

[Jogar Agora (takuna.com.br)](https://www.takuna.com.br) · [Gameplay em Ação](#gameplay-em-ação) · [Funcionalidades](#principais-funcionalidades) · [Controles](#controles-do-jogo) · [Como Executar](#como-executar-localmente)

</div>

---

## Sobre o Projeto

**Takuna** é uma plataforma web interativa que transforma o aprendizado de lógica de programação e **Lua** (linguagem criada no Brasil) em uma aventura 2D acolhedora com estética **Animal Island UI**.

Em vez de exercícios abstratos, a criança vive a campanha **Takuna e o Eclipse do Código Lunar**: explora a **Ilha Lua** e ilhas vizinhas (Glacial, Vulcânica e Tempestuosa), conversa com 9 mestres autônomos (como **Bambu**, **Barnabé**, **Flora** e **Mestre Casco**), monta algoritmos com blocos visuais traduzidos em tempo real para **código Lua**, fabrica móveis para decorar sua casa e ilha, cria seu avatar modular e voa com dragões evolutivos — tudo em um ambiente seguro com **Portal da Família** e conformidade com o **ECA**.

---

## Gameplay em Ação

Capturas reais gravadas diretamente na engine do jogo:

| Exploração da Ilha Viva | Estúdio de Blocos & Lua em Tempo Real |
| :---: | :---: |
| <img src="assets/readme/gameplay-explore.gif" alt="Exploração da Ilha Viva" width="100%" /> | <img src="assets/readme/gameplay-lua.gif" alt="Estúdio de Código Lua" width="100%" /> |
| *Explore ilhas com água em shader WebGL, ciclo dia/noite, NPCs vivos e bússola de missões.* | *Conecte blocos visuais e veja a tradução instantânea para código Lua real para fabricar itens.* |

| Voo e Aventura com Dragões | Personalização e Construção na Ilha |
| :---: | :---: |
| <img src="assets/readme/gameplay-dragon-fly.gif" alt="Voo com Dragões" width="100%" /> | <img src="assets/readme/gameplay-customize.gif" alt="Personalização na Ilha" width="100%" /> |
| *Adote ovos, forme sua equipe de dragões, monte e sobrevoe o arquipélago com altitude dinâmica.* | *Abra a mochila em 3 estados, arraste itens para o terreno e decore sua própria ilha.* |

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

| Koda & Misty — Protagonistas | Mestres da Ilha Lua | Dragões Companheiros |
| :---: | :---: | :---: |
| <img src="assets/readme/char-koda-misty.jpg" alt="Koda e Misty, protagonistas do Takuna" width="220" /> | <img src="assets/readme/char-mestre-casco.jpg" alt="Misty conversando com o Mestre Casco" width="220" /> | <img src="assets/readme/char-dragao-companheiro.jpg" alt="Dragão companheiro do Takuna" width="220" /> |
| *Escolha seu destino entre Koda e Misty e personalize o visual do seu herói.* | *Aprenda com mestres como Bambu, Barnabé, Flora e Mestre Casco, cada um com suas missões.* | *Sistema de ovos, equipe, montaria, voo, habilidades e batalhas.* |

</div>

---

## Principais Funcionalidades

- **Estúdio de Código Visual + Lua Real**: Paleta de blocos estilo quebra-cabeça (`ScratchBlockEngine` + `BlocklyLuaSystem`) que gera código **Lua** em tempo real e transforma a solução em itens reais no inventário, além de automação de horta em Lua e **Grimório Lua**.
- **Campanha Narrativa Completa**: História progressiva através de múltiplos atos e ilhas, com cutscenes, diálogos estilo Animal Crossing (com cor temática e animação labial sincronizada) e batalhas de chefe.
- **Mochila / Inventário em 3 Estados**: Dock inferior no padrão visual **Animal Island UI** (pílula minimizada, barra rápida horizontal e inventário completo) com suporte a arrastar e soltar entre o mundo e a mochila.
- **Engine 2D + Shaders WebGL**: Renderização em Canvas 2D com `WebGLWaterShader`, `WebGLMagmaShader`, reflexos na água, espuma na costa, nuvens em movimento, clima dinâmico e ciclo dia/noite (`DayNightSystem`).
- **Desktop & Mobile**: Suporte completo a teclado/mouse no desktop e joystick analógico adaptativo em dispositivos móveis.
- **Multiplayer P2P Seguro**: Sessões entre amigos via WebRTC P2P com código de sala (`P2PManager`), sem chat aberto com desconhecidos.
- **Portal da Família**: Área dedicada para pais e responsáveis (`/parent-portal.html`) com acompanhamento de progresso pedagógico, controle de tempo diário de uso e gestão de conta.

---

## Controles do Jogo

| Tecla / Ação | Função |
| :--- | :--- |
| `W` `A` `S` `D` ou `Setas` | Mover o personagem pela ilha *(ou joystick analógico no mobile)* |
| `Shift` | Correr (Sprint) |
| `E` | Interagir com mentores/NPCs e subir altitude em voo |
| `Q` | Descer altitude durante o voo |
| `Espaço` | Montar / desmontar do dragão |
| `B` ou `I` | Abrir / minimizar a Mochila |
| `Tab` | Abrir / consultar a Bússola de Missões |
| `G` | Abrir o Grimório Lua |
| `P` | Abrir o Perfil do Jogador |
| `1` – `4` | Selecionar dragões da formação |
| `Clique / Arrastar` | Posicionar ou recolher objetos diretamente no mapa |

---

## Arquitetura do Projeto

```text
KidsLearnCode/
├── index.html                  # Landing page institucional do Takuna
├── play.html                   # Aplicação principal do jogo (Play Mode & World Editor)
├── parent-portal.html          # Portal da Família (pais e responsáveis)
├── api/                        # Vercel Serverless Functions (Firebase config, e-mail, Pix, TURN)
├── css/                        # Estilos modulares (Animal Island UI, HUDs, modais, mobile)
├── assets/
│   ├── homepage/               # Imagens e ilustrações da landing page
│   ├── readme/                 # GIFs otimizados para documentação
│   ├── videos/                 # Clipes de gameplay e cutscenes
│   └── characters/             # Componentes modulares de personagens
├── server/                     # Servidor auxiliar de desenvolvimento / multiplayer local
└── src/
    ├── main.js                 # Orquestrador principal da engine, HUDs e game loop
    ├── home.js                 # Interações e animações da landing page
    ├── config/                 # Configuração do Firebase Web SDK e origens autorizadas
    ├── editor/                 # Controlador do World Editor integrado
    ├── ui/                     # Criador de personagem, Portal da Família, Prólogo e Onboarding
    └── engine/
        ├── DialogueAndChatSystem.js # Balões orgânicos, cor temática e animação labial
        ├── StoryNarrativeScript.js  # Roteiro da campanha e falas dos 9 Mestres
        ├── TutorialManager.js       # Tutorial guiado e seta direcional em tempo real
        ├── InventorySystem.js       # Inventário, ferramentas, ovos e dragões
        ├── BlocklyLuaSystem.js      # Lições, desafios e tradução para Lua
        ├── NPCManager.js            # IA autônoma de NPCs (FSM)
        ├── DragonManager.js         # Sistema de dragões, voo e combate
        ├── TileMap.js               # Mapa em camadas e colisão
        ├── WebGLWaterShader.js      # Shader WebGL de água e efeitos atmosféricos
        └── animation/               # Renderizador modular de avatares SVG
```

---

## Tecnologias Utilizadas

- **Frontend & Engine**: HTML5 Canvas 2D, WebGL (GLSL Shaders), CSS3 (Animal Island UI), JavaScript (ES Modules)
- **Áudio**: Web Audio API procedural (`SoundFX.js`) + trilha sonora dinâmica (`MusicManager.js`)
- **Backend & Cloud**: Vercel Serverless Functions, Firebase Authentication & Cloud Firestore, WebRTC P2P (Cloudflare TURN)
- **Deploy**: [www.takuna.com.br](https://www.takuna.com.br) (hospedado na Vercel)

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
- Portal da Família: `http://localhost:8000/parent-portal.html`

---

## Produção

A versão oficial do jogo está publicada em:

**[https://www.takuna.com.br](https://www.takuna.com.br)**

---

## Créditos & Licenças

Este projeto utiliza bibliotecas e recursos de código aberto, respeitando suas respectivas licenças:

- **[@vladmandic/human](https://github.com/vladmandic/human)** — Biblioteca de visão computacional client-side carregada via CDN em [src/lib/HumanEngine.js](src/lib/HumanEngine.js) (Licença MIT).
- **[ws](https://github.com/websockets/ws)** & **[Nodemailer](https://nodemailer.com/)** — Dependências Node.js para servidor auxiliar e notificações (Licença MIT).
- **Tipografia ([Google Fonts](https://fonts.google.com/))** — `Nunito`, `Outfit` e `JetBrains Mono` (SIL Open Font License 1.1).
- **Tileset Overworld (`RPG-overworld-tileset/`)** — **[Vector RPG Overworld](https://rhosgfx.itch.io/vector-rpg-overworld-demo)** por **[RhosGFX](https://rhosgfx.itch.io/)**. Os sprites e tilesets dessa pasta permanecem sob a licença original do autor e **não** são redistribuídos sob a licença MIT do código-fonte.

### Licença do Projeto

O código-fonte deste projeto é distribuído sob a licença **MIT** (veja [LICENSE](LICENSE)). Assets gráficos de terceiros permanecem sob suas respectivas licenças originais.

---

<div align="center">
  Feito com carinho para inspirar a próxima geração de criadores e programadores em <strong>Takuna — Ilha Lua</strong>.
</div>
