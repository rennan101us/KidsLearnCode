import mlx.core as mx
import numpy as np
import soundfile as sf
from mlx_audio.tts.utils import load_model

model = load_model('/tmp/takbase')
ref = mx.array(sf.read('referencia.wav')[0].astype(np.float32))
ref_text = 'Já imaginou explorar uma ilha nas costas de um dragão? Aqui você escolhe o seu visual e parte pra aventura! Vem jogar com a gente!'
lines = {
    'duelo': 'Bora pro duélo? Agora é a sua vez! Capricha no ataque!',
    'final': 'Vem para Tacuna! Jogue agora! Acesse: dáblio, dáblio, dáblio ponto Tacuna ponto com ponto bê erre!'
}
for key, line in lines.items():
    mx.random.seed(46)
    result = next(model.generate(text=line, lang_code='auto', ref_audio=ref, ref_text=ref_text, temperature=.45, max_tokens=220))
    sf.write(f'{key}.wav', np.asarray(result.audio).flatten(), result.sample_rate)
    print(key, len(result.audio.flatten())/result.sample_rate, flush=True)
