# Escolha o seu Destino

A introdução tem 108 segundos e termina com Koda e Misty submersos. A continuação é interativa e usa as imagens transparentes dos irmãos e de Baleio. A voz de chamada da Lua e o canto de Baleio vêm da mixagem existente do prólogo, sem nova dublagem.

| Material | Trecho |
| --- | --- |
| Introdução | 720p e 1080p, cenas de Koda e Misty no barco, tempestade, naufrágio e mergulho |
| Seleção | Arte submarina, dois irmãos animados e resgate de Baleio |
| Epílogo Koda | 720p e 1080p, Koda montado em Astra |
| Epílogo Misty | 720p e 1080p, Misty montada em Astra |

O prólogo e os epílogos utilizam o vídeo de fundo da hero section como referência oficial de Koda e Misty. Na introdução, Koda veste camiseta teal e Misty camiseta amarela, com a **plantinha verde (broto) apenas na frente** da camisa; as costas são lisas, sem broto (direção final do Rennan: frente com broto em `intro-vigia`, `intro-storm`, `intro-attack` e `intro-dive`, costas lisas em `intro-proa`). O detalhe da bochecha da Misty é igual ao do Koda: linhas rosadas curtas e diagonais. Os dois usam shorts teal e sapatos marrons, sem bolsas ou presilhas. As aparências iniciais no passaporte seguem essas mesmas cores e cortes. Mira tem o visual de cabelo cacheado castanho, pele morena e túnica turquesa, ao lado de Gael.

Na rodada 4, **todos os planos dos 108 segundos** foram refeitos como clipes image-to-video a partir de keyframes aprovados (gerados em 720p, ampliados para 1080p na montagem), com movimento corporal real no nível das cenas animadas originais: braços, cabeça, tronco, cabelo e roupa se movendo com peso, além de água e partículas, chuva, nuvens de tempestade se movendo e se aproximando, relâmpagos, tentáculos do Kreka, bolhas e raios de luz no mergulho, balanço do navio e câmera cinematográfica. Vlad e Carmilla, o casal de morcegos vampiros, são animados como os demais personagens, sem redesenho. Na tempestade, Koda e Misty se seguram se olhando, um ajudando o outro, como Ragnar e Lyra na animação original. No ataque, o tentáculo do Kreka bate no barco, destroços voam com o impacto, todos os personagens caem no mar e Koda e Misty caem de mãos dadas e afundam em transição para o mergulho; o clipe do ataque é cortado aos 9,25s (antes de os dois aparecerem de olhos abertos em pé sob a água), levemente desacelerado e cruzado em fade de 0,5s com o mergulho, também levemente desacelerado. No mergulho final os dois **afundam**, nunca emergem: descem no quadro, a superfície recede para cima e a água escurece com a profundidade.

Estado atual: **rascunho** para avaliação de ritmo, montagem e transições. O arco emocional aprovado é felicidade só no “terra à vista” (vigia), desconfiança na mesa do mapa, desespero no mar violento, Kreka emergindo com todos os tentáculos, medo e queda com gravidade na destruição do barco e mergulho inconsciente sem chegar ao fundo do mar. Cinco clipes ainda estão na emoção anterior e serão trocados quando o limite semanal de geração de vídeo renovar: `intro-mapa.mp4` (desconfiança), `intro-proa.mp4` (desespero se segurando), `intro-kreka2.mp4` (Kreka emergindo com todos os tentáculos), `intro-attack.mp4` (medo, gravidade e afundamento inconsciente) e `intro-dive.mp4` (afundando sem fundo do mar). Para trocar, basta substituir o arquivo de mesmo nome no diretório de segmentos e rodar a montagem de novo; os briefs dos clipes corrigidos estão em `docs/takuna/destino/briefs-pendentes/` e o checklist em `docs/takuna/destino/RETOMADA-5-CLIPES.md`.

Os 12 clipes do rascunho ficam em `docs/takuna/destino/segments/` (keyframes em `docs/takuna/destino/keyframes/`); a montagem usa `render.py intro --segments docs/takuna/destino/segments`, com um arquivo por plano no diretório: `intro-mural1.mp4` (0–11s), `intro-mural2.mp4` (11–22s), `intro-mural-onda.mp4` (22–33s), `intro-velejando.mp4` (33–43s), `intro-vigia.mp4` (43–52s), `intro-mapa.mp4` (52–61s), `intro-proa.mp4` (61–70s), `intro-storm.mp4` (70–79s), `intro-kreka1.mp4` (79–85s), `intro-kreka2.mp4` (85–91s), `intro-attack.mp4` (91–102s) e `intro-dive.mp4` (102–108s). Nesse modo a cinematografia original v19 entra só pelo áudio, copiado integralmente e cortado em 108s, com as legendas preservadas; o áudio ambiente dos clipes é ignorado. Sem `--segments`, `animate.py` anima as cinco artes revisadas como cena recortada 2.5D em idle (cabeça, braços, olhos piscando) sobre a imagem da v19, e `render.py intro --still` volta à ilustração estática. A escolha submersa e o resgate de Baleio continuam interativos depois do vídeo. Os arquivos renderizados ficam em `assets/videos`.

Para reproduzir a montagem usando as origens cinematográficas locais, execute o script com Python (numpy e Pillow; scipy opcional acelera) e FFmpeg (macOS ou Linux; usa `h264_videotoolbox` quando disponível e `libx264` com os mesmos bitrates nos demais casos, sem dependência de OpenCV):

```sh
python3 docs/takuna/destino/render.py intro --segments docs/takuna/destino/segments
python3 docs/takuna/destino/render.py intro
python3 docs/takuna/destino/render.py koda
python3 docs/takuna/destino/render.py misty
```

A edição do áudio da escolha é extraída de 107,7 segundos do prólogo v19 até o fim da cena. As artes da seleção são exportadas para WebP com transparência nos personagens.

O jogador personaliza o avatar no cais, depois de Barnabé perguntar seu nome. A identidade narrativa escolhida permanece no progresso da história. A carta após Kreka confirma a sobrevivência do irmão ou irmã e permanece disponível para releitura na caixa de correio.
