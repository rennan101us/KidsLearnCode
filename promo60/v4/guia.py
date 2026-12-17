import soundfile as sf
from kokoro_onnx import Kokoro
k=Kokoro('/tmp/kokoro-v1.0.onnx','/tmp/voices-v1.0.bin')
x,s=k.create('Já imaginou explorar uma ilha nas costas de um dragão? Aqui você escolhe o seu visual e parte pra aventura! Vem jogar com a gente!',voice='pf_dora',speed=1.06,lang='pt-br')
sf.write('referencia.wav',x,s)
