# Retomada — 5 clipes com emoção corrigida (cutscene Takuna)

Estado em 18/12/2026 à noite: rascunho completo de 108s montado e enviado a Rennan
(720p em `assets/videos/takuna-destino-intro-720.mp4`, branch `monstrinho/takuna-cutscene-rodada4`),
aguardando avaliação dele de ritmo/montagem/transições. As 5 cenas abaixo ainda estão
na emoção antiga no rascunho porque o limite semanal de geração de vídeo foi atingido
(`video_daily_budget_exhausted`, janela de 7 dias). Briefs e keyframes verificados e salvos.

Arco emocional travado (skill `rennan-animation`): felicidade só no "terra à vista";
mapa = desconfiança; mar violento = desespero se segurando; Kreka emerge com todos os
tentáculos; destruição = medo, queda com gravidade real (nunca flutuar), cair no mar e
afundar inconsciente; mergulho final afunda sem chegar ao fundo do mar.

## Clipes pendentes → segmento a substituir em `docs/takuna/destino/segments/`

| Cena | Brief + keyframe salvos | Segmento |
|---|---|---|
| Mesa do mapa (desconfiança, 9s) | `docs/takuna/destino/briefs-pendentes/mapa-desconfianca.md` + `docs/takuna/destino/keyframes/mapa.png` | `intro-mapa.mp4` |
| Proa (desespero, 9s) | `docs/takuna/destino/briefs-pendentes/proa-desespero.md` + `docs/takuna/destino/intro-proa.png` | `intro-proa.mp4` |
| Kreka emergindo, todos os tentáculos (6s) | `docs/takuna/destino/briefs-pendentes/kreka-emergindo.md` + `docs/takuna/destino/keyframes/kreka2.png` | `intro-kreka2.mp4` |
| Destruição (medo + gravidade, 11s) | `docs/takuna/destino/briefs-pendentes/ataque-medo-gravidade.md` + `docs/takuna/destino/keyframes/intro-attack-keyframe-v3.png` | `intro-attack.mp4` |
| Mergulho v3 (sem fundo do mar, 6s) | `docs/takuna/destino/briefs-pendentes/mergulho-sem-fundo.md` + `docs/takuna/destino/intro-dive.png` | `intro-dive.mp4` |

## Ao retomar

1. Confirmar com o histórico se Rennan já avaliou o rascunho ou pediu mudanças novas;
   incorporar o feedback dele antes de gerar.
2. Gerar os 5 clipes pelos briefs salvos, sem redirecionar as cenas.
3. Inspecionar cada clipe quadro a quadro (emoção, identidade, plantinha só na frente,
   costas lisas na proa, Vlad e Carmilla animados sem redesenho, gravidade na queda,
   mergulho sem fundo/rochas/silhuetas).
4. Substituir os segmentos de mesmo nome e remontar:
   `python3 docs/takuna/destino/render.py intro --segments docs/takuna/destino/segments`
5. Verificar 108s/24fps, áudio original, legendas, sem trechos pretos/congelamentos;
   rodar testes do prólogo (esperado: 6 passam, 2 em timeout de backend).
6. Enviar o 720p completo para aprovação de Rennan antes de mergear na `main`
   (push na `main` dispara deploy de produção na Vercel / takuna.com.br).
