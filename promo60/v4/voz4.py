import mlx.core as mx,numpy as np,soundfile as sf,sys
from mlx_audio.tts.utils import load_model
lines=[
'Já imaginou sobrevoar uma ilha nas costas de um dragão?',
'Em Tacuna, cada aventura tem a sua cara!',
'Explore a ilha, faça amizades e descubra o poder do gelo!',
'Bora pro duelo? Agora é a sua vez! Capricha no ataque!',
'E pra fazer uma cadeira? Bora usar a programação!',
'É só encaixar os blocos. Olha só! O código em Lua tá pronto!',
'Agora é com você! Programe o caminho do dragão pra cruzar a lava e deslizar no gelo!',
'E a família participa também! No painel, os pais acompanham as lições, conferem o tempo no jogo e escolhem quantos minutos a criança pode jogar por dia.',
'Vem pra Tacuna! Jogue agora!']
m=load_model(sys.argv[1])
ref=mx.array(sf.read('referencia.wav')[0].astype(np.float32))
for seed in [46]:
 for i in [2,7,4,6,0,1,3,5,8]:
  mx.random.seed(seed)
  a=next(m.generate(text=lines[i],lang_code='auto',ref_audio=ref,ref_text='Já imaginou explorar uma ilha nas costas de um dragão? Aqui você escolhe o seu visual e parte pra aventura! Vem jogar com a gente!',temperature=.6,max_tokens=235))
  print(i,len(a.audio.flatten())/a.sample_rate,flush=True)
  sf.write(f'br{seed}-{i}.wav',np.asarray(a.audio).flatten(),a.sample_rate)
