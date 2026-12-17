from pathlib import Path
import subprocess,hashlib
for src in Path('public').glob('*'):
 if src.name in ['koda.mp4','caminho.mp4','mix.wav']:continue
 assert hashlib.sha256(src.read_bytes()).digest()==hashlib.sha256((Path('../v3')/src).read_bytes()).digest()
print('Outros clipes e painel idênticos à V3')
for name in ['Horizontal','Vertical']:
 file=f'Takuna-{name}.mp4'
 subprocess.run(['ffmpeg','-y','-loglevel','error','-i',file,'-vf',f"select='eq(n,89)+eq(n,322)+eq(n,331)+eq(n,343)',scale={334 if name=='Horizontal' else 160}:-2,tile=2x2",'-frames:v','1',f'/tmp/Koda-{name}.jpg'],check=True)
