# Como desenhar, animar e exportar os dragões da Ilha Lua

O jogo exibe oito SVGs estáticos em sequência, a 10 quadros por segundo. Um ciclo dura 0,8 s. O [perfil do Sol](dragon_fly_solar/flying/dragon_flying_frame_1.svg) é a referência aprovada de acabamento. Abra também os quadros 1 e 6 de [Zephyr](dragon_fly_zephyr/flying/) e [Storm](dragon_fly_storm/flying/) para comparar os extremos da batida de asas.

## Desenhar as três vistas

1. Use a prancha da espécie para desenhar frente, perfil voltado à direita e costas. Compare primeiro as proporções de cabeça, focinho, pescoço, corpo e cauda. Mantenha legíveis os traços próprios, como o musgo de Terran, as fissuras de Ignis, a folhagem de Sylva e os corais de Coralis.
2. Desenhe volumes fechados com curvas Bézier e poucos nós. Use áreas de cor contínuas, uma sombra principal por volume e luz onde ela ajuda a distinguir a forma. Desenhe a pupila com preenchimento preto sólido e preserve o branco do olho ao redor. Nas vistas traseiras de Sylva e Coralis, a cauda tem um tom mais claro que o corpo.
3. Organize a arte em grupos de tronco, pescoço, cabeça, cauda, patas, asas ou nadadeiras e sela. Prolongue cada peça sob a vizinha até cobrir a junta nas duas poses extremas. Vincule crista, chifres e olhos à cabeça. Vincule a sela ao dorso.
4. Mantenha fundo transparente. Nos cinco conjuntos novos, o perfil e suas camadas usam uma tela de 440 × 440, e frente e costas usam 440 × 480. Escolha uma escala por vista, considerando os oito quadros. Reserve espaço para asas abertas e ponta da cauda.

## Construir o ciclo

Preserve os caminhos do desenho entre os quadros. Anime grupos em torno de pontos anatômicos. Em SVG, um grupo externo pode controlar o balanço do dragão e um grupo interno pode girar a asa ao redor da articulação. Este é um exemplo de rotação de uma peça do Sol, em coordenadas do desenho original.

```svg
<g id="near_wing" transform="rotate(-22 263 243)">
  <!-- Caminhos da asa próxima, incluindo a parte oculta sob o ombro. -->
</g>
```

Para gerar as poses, duplique a composição vetorial oito vezes ou use um laço de exportação. Para cada índice de 0 a 7, calcule a fase como `2π × índice / 8`. No perfil do Sol, o deslocamento vertical é `10 × sen(fase)` e a inclinação é `−2,5° × sen(fase)`. Aplique esse movimento a todas as peças em conjunto. Para reproduzir o gesto, consulte em cada [quadro de Zephyr](dragon_fly_zephyr/flying/) as rotações de asa próxima, asa distante, patas, cabeça e cauda e transfira os ângulos para as juntas da nova espécie. Use a anatomia e os apêndices visíveis na sua prancha.

No perfil, componha primeiro cauda, membros distantes, dorso e sela. Sobre essa camada o jogo desenha o cavaleiro. À frente entram os membros próximos, a asa próxima e a cabeça, conforme a anatomia. Para cada índice, exporte a composição completa e as duas camadas com o mesmo enquadramento, transformação global e índice. O motor espelha as três imagens para oeste.

## Exportar os 40 arquivos

Use a pasta do ID da arte dentro de `assets/Dragon/`. Substitua `N` por 1 a 8, sem zero à esquerda. Salve cada quadro como um SVG independente. Quando uma peça usa gradientes ou filtros, inclua no arquivo as definições referenciadas.

| Série | Arquivo relativo à pasta da arte |
|---|---|
| Perfil completo, leste | `flying/dragon_flying_frame_N.svg` |
| Perfil atrás do cavaleiro | `flying_side_layers/back_N.svg` |
| Perfil à frente do cavaleiro | `flying_side_layers/front_N.svg` |
| Frente, sul | `flying_south_front/dragon_flying_south_frame_N.svg` |
| Costas, norte | `flying_north_back/dragon_flying_north_back_frame_N.svg` |

O registro compartilhado resolve a arte pelo ID de jogo e conserva a nomenclatura histórica de Zephyr. Ao adicionar uma espécie, registre seu ID e a pasta de arte nesse módulo. O editor, o jogo local, os personagens remotos e os retratos consultam o mesmo registro. Glacius e Nox compartilham o conjunto de Coralis. Astra compartilha o conjunto de Sol. [Registro de sprites](../../src/engine/DragonSprites.js)

## Conferir antes de publicar

- Reproduza o ciclo a 10 quadros por segundo, ampliado e no tamanho de jogo (cerca de 104–118 px). Confira o retorno de 8 para 1 e compare com a prancha e com o voo do Sol.
- Pause nas poses extremas sobre fundos claro e escuro. Procure frestas no ombro e no quadril, mudanças na silhueta do rosto, detalhes que piscam ou pontas que encostam na borda da tela.
- Sobreponha as duas camadas de cada pose e compare com o perfil completo. Depois intercale um cavaleiro e confira sela, cabeça e asa nos dois sentidos.
- Confira a seleção no editor, a criatura no mapa, o companheiro, a montaria local e remota, o avatar do HUD e a animação da ficha. Verifique se todos os caminhos carregam com a capitalização correta.
