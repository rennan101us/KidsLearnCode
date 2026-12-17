import mlx.core as mx,numpy as np,soundfile as sf,sys
from mlx_audio.tts.utils import load_model
lines=[
'Gente, que demais! Já imaginou voar de dragão? Aqui você escolhe o seu jeito de jogar e ainda aprende a programar. Bora nessa?',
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
for i in map(int,sys.argv[3:]):
 mx.random.seed(int(sys.argv[2]))
 a=next(m.generate(text=lines[i],lang_code='auto',instruct='Fale em português brasileiro, com sotaque brasileiro de São Paulo. Voz feminina jovem, natural, clara e sorridente. Narre com entusiasmo e alegria, como uma apresentadora brasileira de jogos. Native Brazilian Portuguese, warm lively female voice, smooth confident delivery.',temperature=.72,max_tokens=235))
 print(i,len(a.audio.flatten())/a.sample_rate,flush=True)
 sf.write(f'ref{sys.argv[2]}-{i}.wav',np.asarray(a.audio).flatten(),a.sample_rate)
