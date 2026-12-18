# Escolha o seu Destino

A introdução tem 108 segundos e termina com Koda e Misty submersos. A continuação é interativa e usa as imagens transparentes dos irmãos e de Baleio. A voz de chamada da Lua e o canto de Baleio vêm da mixagem existente do prólogo, sem nova dublagem.

| Material | Trecho |
| --- | --- |
| Introdução | 720p e 1080p, cenas de Koda e Misty no barco, tempestade, naufrágio e mergulho |
| Seleção | Arte submarina, dois irmãos animados e resgate de Baleio |
| Epílogo Koda | 720p e 1080p, Koda montado em Astra |
| Epílogo Misty | 720p e 1080p, Misty montada em Astra |

O prólogo e os epílogos utilizam o vídeo de fundo da hero section como referência oficial de Koda e Misty. Koda veste camiseta teal com broto verde e Misty camiseta amarela com broto verde. Os dois usam shorts teal e sapatos marrons, sem bolsas ou presilhas. As aparências iniciais no passaporte seguem essas mesmas cores e cortes. Mira tem o visual de cabelo cacheado castanho, pele morena e túnica turquesa, ao lado de Gael. Nos planos revisados, `render.py` mantém cada ilustração estática durante o tempo original do plano. Os demais planos mantêm a animação original, e a faixa de áudio é copiada integralmente. A escolha submersa e o resgate de Baleio continuam interativos depois do vídeo. Os arquivos renderizados ficam em `assets/videos`.

Para reproduzir a montagem usando as origens cinematográficas locais, execute o script com Python, OpenCV e FFmpeg com VideoToolbox:

```sh
python3 docs/takuna/destino/render.py intro
python3 docs/takuna/destino/render.py koda
python3 docs/takuna/destino/render.py misty
```

A edição do áudio da escolha é extraída de 107,7 segundos do prólogo v19 até o fim da cena. As artes da seleção são exportadas para WebP com transparência nos personagens.

O jogador personaliza o avatar no cais, depois de Barnabé perguntar seu nome. A identidade narrativa escolhida permanece no progresso da história. A carta após Kreka confirma a sobrevivência do irmão ou irmã e permanece disponível para releitura na caixa de correio.
