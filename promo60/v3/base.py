import mlx.core as mx,numpy as np,soundfile as sf,sys
from mlx_audio.tts.utils import load_model
lines=[
'Já imaginou sobrevoar uma ilha nas costas de um dragão?',
'Em Tacuna, cada aventura tem a sua cara!',
'Explore a ilha, faça amizades e descubra o poder do gelo!',
'Na hora do duelo, escolha a habilidade certa e entre em ação!',
'E pra criar uma cadeira de madeira? É só programar!',
'Encaixe os blocos, confira o código em Lua e veja o resultado!',
'No caminho, resolva desafios com código. Você dá os comandos e o dragão se move!',
'E os pais acompanham tudo de pertinho! Dá pra ver as lições concluídas, conferir o tempo de jogo e escolher um limite por dia.',
'Vem pra Tacuna! Jogue agora!']
m=load_model(sys.argv[1])
ref=mx.array(sf.read('guia.wav')[0].astype(np.float32))
for i in map(int,sys.argv[3:]):
 mx.random.seed(int(sys.argv[2]))
 a=next(m.generate(text=lines[i],lang_code='auto',ref_audio=ref,ref_text='Já imaginou explorar uma ilha nas costas de um dragão? Em Tacuna, você escolhe o seu visual e parte pra aventura!',temperature=.65,max_tokens=235))
 print(i,len(a.audio.flatten())/a.sample_rate,flush=True)
 sf.write(f'br{sys.argv[2]}-{i}.wav',np.asarray(a.audio).flatten(),a.sample_rate)
