# Takuna · Trailer V6

Duas composições Full HD a 30 fps, com duração definida pela montagem e pela narração. As capturas são as sessões reais de gameplay preparadas para o trailer, incluindo Koda, Misty, duelo, programação e puzzles de lava e gelo. Nenhum dado real de criança aparece no portal dos pais.

A locução final usa as tomadas Qwen3-TTS selecionadas na revisão em português brasileiro. A abertura do duelo foi regravada como “É hora do duelo!”. O encerramento mantém o convite “Vem para Takuna! Jogue agora!” e a fala “Acesse: takuna.com.br”.

## Editar

- Instale as dependências com `npm ci` e abra `npx remotion studio index.jsx`.
- As fontes, capturas, logo animada, efeitos e mixagem são locais ao projeto.
- `timeline.json` registra as cenas e o início e fim de cada legenda. `montar.py` recria a montagem, a narração e a mixagem das tomadas selecionadas em `locucao/`. Requer NumPy, SciPy e SoundFile.
- `index.jsx` usa o mesmo SVG da homepage. O brilho, estrelas e efeito do tentáculo são sincronizados ao quadro da composição.
- Exporte com `bash render.sh`.
- A fonte Nunito 800 é a mesma das legendas das cutscenes. A licença da fonte está junto ao arquivo.

A homepage usa os dois MP4 em `assets/videos/` com controle de orientação. O formato retrato é reservado aos dispositivos móveis em modo retrato.
