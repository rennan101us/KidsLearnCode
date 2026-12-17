import subprocess
for i in range(9):
 subprocess.run(['ffmpeg','-y','-v','error','-i',f'br46-{i}.wav','-af','asetrate=27360,aresample=24000,atempo=0.875',f'ptBR-{i}.wav'],check=True)
