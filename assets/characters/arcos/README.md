# Arcos

Abra [studio.html](studio.html) diretamente no navegador. Escolha um dos oito modelos, altere as peças e pause no quadro que deseja exportar. Baixe a pose atual ou o ciclo animado nas quatro vistas em SVG de 1024 × 256. Para a montaria, o estúdio oferece somente a pose fixa. O [catálogo vetorial](catalogo.svg) reúne todos os modelos. A pasta modelos/ contém as pranchas individuais.

## Fontes e uso

- [Guia de arte](../../../docs/art/arcos/README.md)
- [Composição vetorial](../../../src/engine/animation/Arcos.js) com peças, paletas, poses e pontos de encaixe.
- [Materiais do piloto](../../../src/engine/animation/ArcosMaterials.js) com curvas, cores e gradientes por peça.
- [Interface do estúdio](../../../scripts/arcos-studio.html). A versão gerada inclui o módulo para funcionar localmente sem servidor.
- modelos.json guarda os índices das peças. Os índices de campos começam em zero. Preserve a ordem das opções existentes ao acrescentar uma peça.

```js
import {preset, draw, svg, cycle} from './src/engine/animation/Arcos.js'
const avatar = {...preset(0), hair: 4, glasses: 1, top: 5}
const frame = svg(draw(avatar, 'east', 'walk', 0.25))
const animation = svg(cycle(avatar, 'walk').art, 1024, 256)
```

Use svg() para finalizar a composição no mesmo processo. Ele inclui os gradientes usados e seus identificadores locais. Use um prefixo diferente no quarto parâmetro de svg() para cada SVG inserido diretamente no mesmo documento.

O último parâmetro de draw() indica a fração do ciclo entre 0 e 1. As peças são funções de desenho no módulo. Os grupos dos SVGs exportados podem ser editados em um editor vetorial. O módulo usa índices internos e não aceita diretamente o formato de configuração do jogo antigo.

## Ciclos pré-exportados do casal

Abra index.html no navegador para alternar os protagonistas. turnaround.svg contém as quatro vistas em duas linhas. forest.svg demonstra o encaixe lateral com as camadas do primeiro quadro de voo do Forest.

Cada arquivo segue o padrão {azul|amarelo}-{idle|walk|riding}-{south|east|north|west}.svg e tem fundo transparente. Os grupos data-part identificam cabeça, braços, tronco e pernas.

- Célula de 256 × 256. Pivô no chão (128, 244). Para a sela, alinhe (128, 182) ao assento do dragão.
- idle usa 48 quadros em 4,2 s, com duas respirações e uma piscada.
- walk usa 24 quadros em π/4 s, com um passo por pé.
- riding é uma pose fixa. A oscilação deve vir da montaria.
- No navegador os ciclos usam SMIL. Para Canvas, carregue o SVG horizontal em strips/ e use drawImage com recorte (256 * quadro, 0, 256, 256). Para riding use o arquivo estático diretamente.

Os PNGs são registros visuais da revisão e não são regenerados pelo script. O gerador compartilhado fica em scripts/build-arcos.mjs. Execute node scripts/build-arcos.mjs na raiz para regenerar os SVGs e a página. Edite o gerador antes de reconstruir. O pacote é independente do ModularAvatarRenderer atual.

## Peças de perfil

Abra profile-guide.svg em um editor vetorial. A cabeça aponta para a direita. As linhas marcam a origem local e cada área verde contém um centro de encaixe. No arquivo, o grupo da guia amplia as unidades locais em 5 vezes. Edite dentro desse grupo.

- Para olhos, bochechas, nariz, boca e orelha, desenhe a peça em torno de (0,0) e passe o desenho, a largura e a altura a place em headParts, incluindo os traços. Para omitir a peça, use uma string vazia e dimensões positivas. A função place preserva a proporção e reduz peças grandes para caber em slots. O olho aberto e a piscada usam a mesma âncora. Posicione a pupila antes de espelhar.
- Para um penteado, adicione uma variante em hairParts com under (atrás do crânio) e over (volume, franja e costeleta). Respeite a área do olho e deixe a orelha cobrir a costeleta. Um perfil com franja assimétrica pode precisar de arte específica para o lado esquerdo. Hoje o oeste espelha o leste.
- Confira a peça nas duas direções durante a piscada, a caminhada e a montaria. As áreas delimitam tamanho e posição, mas não evitam que um cabelo mal desenhado cubra parte do rosto.
