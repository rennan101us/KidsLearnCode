import mlx.core as mx,numpy as np,soundfile as sf,sys
from mlx_audio.tts.utils import load_model
lines=[
'Já imaginou sobrevoar uma ilha nas costas de um dragão?',
'Em Tacuna, cada aventura tem a sua cara!',
'Explore a ilha, faça amizades e descubra o poder do gelo!',
'Chegou a hora do duelo! Qual vai ser o seu próximo golpe?',
'Que tal construir uma cadeira? Bora programar!',
'Encaixe os blocos. Olha só o código em Lua! Agora é só testar!',
'Agora é com você! Programe o caminho do dragão pra cruzar a lava e deslizar no gelo!',
'E a família? Pelo painel dos pais, você acompanha as lições, confere quanto tempo a criança jogou e escolhe um limite por dia!',
'Vem pra Tacuna! Jogue agora!']
m=load_model(sys.argv[1])
ref=mx.array(sf.read('guia.wav')[0].astype(np.float32))
for i in map(int,sys.argv[3:]):
 mx.random.seed(int(sys.argv[2]))
 a=next(m.generate(text=lines[i],lang_code='auto',ref_audio=ref,ref_text='Já imaginou explorar uma ilha nas costas de um dragão? Em Tacuna, você escolhe o seu visual e parte pra aventura!',temperature=.65,max_tokens=235))
 print(i,len(a.audio.flatten())/a.sample_rate,flush=True)
 sf.write(f'br{sys.argv[2]}-{i}.wav',np.asarray(a.audio).flatten(),a.sample_rate)
