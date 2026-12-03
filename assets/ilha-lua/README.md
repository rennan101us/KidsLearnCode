# Artes vetoriais da Ilha Lua

Os SVGs usam formas vetoriais editáveis, com cores chapadas, contornos coloridos e perspectiva frontal elevada. A base visual é o tileset Vector RPG Overworld usado no cenário. O [plano de arte](../../Brain/03%20-%20Game%20Design%20%26%20World/Invent%C3%A1rio%20de%20%C3%8Dcones%20e%20Dire%C3%A7%C3%A3o%20de%20Arte.md) descreve os itens e os encaixes.

- `icones/` contém miniaturas dos itens, cenários e criaturas de inventário. As miniaturas de objetos usam 64 × 64. Os pictogramas do terminal e do item desconhecido usam 24 × 24.
- `cenario/` contém os sprites na escala do mapa, com 64 px por célula. Inclui rampas e escadas por orientação, portão fechado e aberto a 90° e transições de terra e areia. A rampa leste ocupa 2 × 1 células. Norte e sul ocupam 1 × 2.
- `animacoes/` contém folhas horizontais de quadros vetoriais para cascata e fogueira. A cascata ocupa três células de altura e usa três folhas independentes de 512 × 64 px, uma para cada segmento de 64 × 64 px. Empilhar topo, corpo e base e reproduzir as três folhas com o mesmo índice de quadro. Cada folha tem oito quadros.
- Água e lava usam os renderizadores do gameplay sob os IDs `water-wind-waker` e `magma-animated`. A cascata segue a paleta cel-shaded diurna padrão do shader da água. Seus SVGs têm cores fixas.
- `manifesto.json` associa os IDs do jogo às miniaturas, variantes, ovos, animações e renderizadores. Os caminhos são relativos a esta pasta. IDs que mostram a mesma arte apontam para o mesmo SVG. As dimensões de `grade` estão em células do mapa.

## Escala visual

Uma célula do mapa tem 64 × 64 px. As dimensões do SVG preservam a ocupação do objeto na grade. A silhueta dentro do SVG segue a escala de cada objeto. O carvalho novo mede cerca de 122 × 153 px de arte visível, próximo ao carvalho do tileset. O pinheiro é mais alto e estreito. A casa ocupa quase toda a área de 4 × 4 células. Ovos, ninhos, fogueira e cadeira ocupam frações menores de suas células.

A caixa de miniatura continua quadrada e a silhueta varia por item. No manifesto, `areaVisivelPx` registra `[x, y, largura, altura]` do sprite desenhado. `areaVisivelIconePx` usa o mesmo formato para a miniatura. Essas medidas incluem as áreas de sombra visíveis e servem para conferir escala e recorte. Defina colisores pela base física durante a integração.

Pisos e segmentos da cascata conservam as junções originais. As rampas preenchem o comprimento da travessia. O portão aberto e o fechado compartilham a mesma origem e os mesmos postes. Os seis quadros da fogueira usam a mesma escala.

O jogo lê o manifesto na inicialização e usa as artes na mochila, na bancada, no Estúdio de Código e nas recompensas. A gaveta do editor oferece a cascata inteira e os segmentos independentes, além dos estados e orientações dos demais objetos. Para mapas antigos, os IDs de rampa anteriores mantêm a ocupação 1 × 1 com o SVG novo. Para novas colocações, use as rampas de duas células da gaveta.
