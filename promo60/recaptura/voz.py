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
'Venha pra Tacuna, jogue agora!']
for i in map(int,sys.argv[2:]):
 first=i in (0,1,6)
 mx.random.seed(123 if first else 311 if i==8 else 42)
 name='fim1' if i==8 else ('voz' if first else 'alt')+str(i)
 energy="very " if first else ""
 out=next(m.generate(text=lines[i],lang_code='portuguese',instruct=f'A young adult female game presenter from São Paulo, Brazil speaking native Brazilian Portuguese. Bright clear smiling voice, {energy}enthusiastic, playful, energetic and warm. Brisk lively pace, crisp articulation.',temperature=None if first else 0.7 if i==8 else 0.55,max_tokens=245))
 a=np.asarray(out.audio).flatten();print(i,len(a)/out.sample_rate,flush=True);sf.write(f'{name}.wav',a,out.sample_rate)
