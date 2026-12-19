Original prompt: Continuar o trabalho da cutscene de introdução do Takuna: manter a cinematografia v19, Koda e Misty substituindo o encapuzado e também Ragnar e Flora, Mira ao lado de Gael, sem folha/broto na camisa de Koda e Misty, qualidade nível cinema, render 1080p/720p e testes do prólogo. Sem push/PR; mudanças locais.

## 2026-12-18 — Monstrinho
- Mapeados quadros da v19 e da introdução atual (contact sheets). Nos 5 planos substituídos (vigia 43–52s, proa 61–70s, tempestade 70–79s, ataque 91–102s, mergulho 102–108s) Koda/Misty já ocupam o primeiro plano; Gael/Mira no cesto/cordas.
- Ambiguidade registrada: o casal escuro ao fundo (mapa 52–61s, tempestade, ataque) não foi identificado com certeza como Ragnar/Flora (catálogo: Ragnar/Lyra são lobos caçadores; Flora é a coelha herbalista). Como Koda/Misty já estão em primeiro plano nesses planos, não foram duplicados ao fundo. Aguardando confirmação do Rennan sobre quem é esse casal.
- Broto verde removido das camisas de Koda (teal lisa) e Misty (amarela lisa) nas 5 artes intro-*; verificado visualmente.
- render.py reescrito sem OpenCV: ffmpeg puro, overlay por janela de frames, h264_videotoolbox no macOS e libx264 (preset slow, mesmos bitrates) no Linux.
- README de docs/takuna/destino atualizado (sem broto; planos e render multiplataforma).
- Backups fora do repo: ~/workspace/projects/KidsLearnCode-backups/ (vídeos destino-intro anteriores e artes-antes/).
- TODO: confirmar identidade do casal escuro ao fundo; se forem Ragnar/Flora, criar planos substitutos 52–61s etc. Epílogos mantêm o visual anterior (não alterados).
- Ponytail (full) aplicado: menor mudança completa, reuso do pipeline existente, sem dependências novas (sem OpenCV), validação/testes mantidos. Pulado: planos novos para o casal escuro ao fundo (identidade ambígua) e alteração dos epílogos.
- Render concluído (libx264 slow): destino-intro 1080p 55,7 MB e 720p 26,8 MB, ambos 108,01s, 24fps, h264+aac. Sem trechos pretos >=0,5s (blackdetect). Quadros finais verificados visualmente sem broto.
- Testes Playwright do prólogo: 6 passaram (desktop, mobile 720p, mídia ausente, escolha salva, epílogos Koda/Misty); 2 falharam por timeout de 60s carregando o jogo ("Conectando à Ilha Lua... 0%", screenshot inspecionado) — sem relação aparente com o vídeo; provável dependência de rede/backend neste ambiente.

## Rodada 2 (2026-12-18, correções do Rennan)
- Vlad e Carmilla identificados e intocados; broto só na frente da camisa (costas lisas na proa).
- Ataque: Koda e Misty afundando juntinhos como Vlad/Carmilla na tempestade (referência v19 70–78s).
- Mergulho: arte original restaurada (broto na frente); edição de pose bloqueada pela ferramenta de imagem.
- Renders 1080p/720p refeitos, 6 testes do prólogo passando.

## Rodada 3 (2026-12-18, animação das cenas estáticas)
- Nova arte da tempestade: Koda e Misty se segurando e se olhando, um ajudando o outro, como Ragnar/Lyra na v19; resto intacto (Vlad/Carmilla, Gael/Mira, broto só na frente).
- Novo docs/takuna/destino/animate.py: animação 2.5D recortada dos 5 planos (movers elípticos suaves sobre a arte: cabeça, braços, corpo, olhos piscando; água/partículas, chuva, spray, nuvens derivando e se aproximando, relâmpagos, tentáculos, bolhas/raios no mergulho, roll do navio, push-in). numpy+Pillow, scipy opcional, fallback numpy. render.py intro anima por padrão; --still mantém o comportamento antigo. Epílogos seguem estáticos.
- Renders animados: 1080p 60,3 MB e 720p 28,5 MB, 108,01s, 24fps, h264+aac, blackdetect limpo. Movimento medido no 720p final (diff médio entre quadros 6s apartados): vigia 26,4; proa 24,4; tempestade 46,8; ataque 32,6; mergulho 15,2.
- Testes do prólogo: 6 passaram (grep-invert "game arrival", que segue com timeout de backend conhecido).
- Limite honesto: é idle 2.5D recortado (deformação suave por regiões + partículas), não animação quadro a quadro; sem segmentação real de camadas, amplitudes são sutis para não rasgar a arte.

## Rodada 4 (2026-12-18, image-to-video em todos os planos)
- Imagens aprovadas por Rennan; idle 2.5D por deformação suave rejeitado. Todos os 12 planos dos 108s refeitos como clipes image-to-video com movimento corporal real, a partir de keyframes aprovados, e montados como rascunho completo (1080p/720p, áudio e legendas originais).
- Correções aplicadas: mergulho afundando (nunca emergindo), bochecha da Misty igual à do Koda, ataque com tentáculo batendo no barco, destroços voando, todos caindo no mar e Koda/Misty afundando em transição.
- Arco emocional corrigido por Rennan: felicidade só no "terra à vista"; mapa = desconfiança; mar violento = desespero se segurando; Kreka emergindo com todos os tentáculos; destruição = medo e queda com gravidade real, afundando inconscientes; mergulho sem chegar ao fundo do mar.
- 5 clipes com emoção corrigida pendentes por limite semanal de geração de vídeo: mapa, proa, kreka2, ataque e mergulho. Briefs em docs/takuna/destino/briefs-pendentes/, checklist em docs/takuna/destino/RETOMADA-5-CLIPES.md, segmentos atuais em docs/takuna/destino/segments/, keyframes em docs/takuna/destino/keyframes/.
- Estado: rascunho para avaliação de ritmo/montagem/transições, na branch monstrinho/takuna-cutscene-rodada4. Não mergear na main sem aprovação de Rennan (main dispara deploy de produção na Vercel).
