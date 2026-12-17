# Takuna • Trailer de 60 segundos

As composições Horizontal e Vertical usam a mesma montagem a 30 quadros por segundo. A cena de programação mostra a fabricação de uma cadeira. O Portal da Família foi capturado localmente em duas larguras com dados de demonstração, sem usar uma conta real.

## Editar

Com Node.js e npm instalados, rode `npm ci` e `npx remotion studio index.jsx`. Em timeline.json, cada linha indica início, fim, captura, ponto de entrada, foco horizontal relativo e, no painel, os deslocamentos em pixels para desktop e celular. index.jsx controla as mudanças de enquadramento e velocidade. Os vídeos de origem ficam em public e têm resolução inferior a Full HD. O áudio original das capturas está desativado.

Para exportar, execute `bash render.sh`. O Remotion pode baixar o navegador na primeira execução. O projeto inclui a mixagem pronta em public/mix.wav e a voz isolada em Narracao.wav. Os MP4 finais foram montados a partir do vídeo do Remotion e da mixagem em AAC de 256 kb/s com FFmpeg.

## Som

Para refazer a mixagem, instale numpy, scipy e soundfile e execute `python3 mix.py`. A trilha instrumental é sintetizada pelo script. Os efeitos são do próprio jogo. Os arquivos WAV numerados são as tomadas selecionadas. Para ajustar uma frase, substitua seu WAV e confira a duração antes de gerar a mixagem.

A locução foi sintetizada com mlx-audio e mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-4bit em Apple Silicon. O modelo não acompanha o projeto. A grafia fonética Tacuna foi usada apenas na síntese.

## Locução por tomada

- 00,38 • voz0 • Já imaginou explorar uma ilha nas costas de um dragão?
- 05,04 • voz1 • Em Takuna, você escolhe o seu visual e parte pra aventura!
- 11,48 • alt2 • Descubra novos caminhos, converse com os moradores e descubra o poder do gelo!
- 20,28 • alt3 • E quando a batalha começar, prepare a sua melhor jogada!
- 25,48 • alt4 • E sabe como transformar madeira numa cadeira? Com programação!
- 31,12 • alt5 • Encaixe os blocos e veja o seu código ganhar forma em Lua.
- 37,12 • voz6 • Teste a solução e veja o que acontece no jogo!
- 43,23 • alt7 • E a família participa também! No painel dos pais, dá pra acompanhar as lições, conferir o tempo de jogo e definir um limite diário.
- 56,82 • fim1 • Venha pra Takuna, jogue agora!

Para sintetizar de novo uma ou mais tomadas num Mac com MLX, instale mlx-audio e execute, por exemplo, `python voz.py mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-4bit 0 8`. Os índices vão de 0 a 8 na ordem acima. Isso substitui as tomadas indicadas. O timbre e a duração podem variar.
