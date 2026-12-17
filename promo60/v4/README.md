# Takuna • Trailer para famílias • Edição 4

As duas composições têm 60 segundos a 30 fps. Os vídeos foram gravados em sessões locais do jogo com estados preparados para cada cena. Os clipes usam o canvas em 1280 × 696 ou a janela em 1280 × 720, ampliados na exportação. O painel traz dados fictícios da Misty em duas larguras.

## Editar e exportar

Com Node.js e npm, execute `npm ci` e depois `npx remotion studio index.jsx`. Para renderizar os dois formatos, execute `bash render.sh`. Cada linha de timeline.json contém início, fim, nome do clipe, ponto de entrada em segundos e centro horizontal relativo. As linhas do painel também incluem deslocamentos para desktop e celular. O arquivo index.jsx acompanha as ações e separa cenário e comandos na vertical.

## Cenas

- 0–9 s • Voo do Koda e personalização da Misty. A Misty usa o perfil de scripts/generate-character-stamps.mjs. O Koda é uma caracterização criada no editor modular do jogo para o trailer.
- 9–18 s • Koda explora e conversa com Bambu. Misty demonstra gelo.
- 18–24 s • Duelo contra o dragão de Ragnar. Os ataques e os danos são calculados pelo jogo.
- 24–35 s • Encaixe assistido da missão da cadeira, prévia Lua, execução e recompensa.
- 35–44 s • Prévia das rochas vulcânicas e solução do gelo deslizante com três comandos. Apenas o segundo puzzle aparece até a conclusão.
- 44–55 s • A família acompanha as lições, o tempo na semana e o limite diário.
- 55–60 s • Voo da Misty e convite para jogar.

## Áudio

O projeto inclui as nove tomadas em português brasileiro, a narração isolada e a mixagem. A locução foi sintetizada pelo Qwen3-TTS Base com uma referência sintética em português brasileiro gerada localmente pelo Kokoro (pf_dora, pt-br). Para ajustar a mixagem, instale numpy, scipy e soundfile, substitua as tomadas desejadas e execute `python3 mix.py`. A música é sintetizada pelo script e os efeitos vêm do jogo. O arquivo public/mix.wav já está pronto para uso.
