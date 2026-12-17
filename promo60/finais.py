from mlx_audio.tts.utils import load_model
import soundfile as sf, numpy as np, mlx.core as mx, sys
m=load_model(sys.argv[1])
lines=[
'Já imaginou explorar uma ilha nas costas de um dragão?',
'Em Tacuna, você escolhe o seu visual e parte pra aventura!',
'Descubra novos caminhos, converse com os moradores e descubra o poder do gelo!',
'E quando a batalha começar, prepare a sua melhor jogada!',
'E sabe como transformar madeira numa cadeira? Com programação!',
'Encaixe os blocos e veja o seu código ganhar forma em Lua.',
'Teste a solução e veja o que acontece no jogo!',
'E a família participa também! No painel dos pais, dá pra acompanhar as lições, conferir o tempo de jogo e definir um limite diário.',
'A aventura é sua! Tacuna. Jogue agora!']
for i in map(int,sys.argv[2:]):
 mx.random.seed(i+310)
 out=next(m.generate(text='Venha pra Tacuna, jogue agora!',lang_code='portuguese',instruct='A young adult female game presenter from São Paulo, Brazil speaking native Brazilian Portuguese. Bright clear smiling voice, enthusiastic, playful, energetic and warm. Brisk lively pace, crisp articulation.',temperature=0.7,max_tokens=245))
 a=np.asarray(out.audio).flatten();print(i,len(a)/out.sample_rate,flush=True);sf.write(f'fim{i}.wav',a,out.sample_rate)
