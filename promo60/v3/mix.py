import numpy as np,soundfile as sf
from scipy.signal import resample_poly
from math import gcd
R=48000
v=np.zeros(60*R); m=v.copy();rng=np.random.default_rng(1234)
def add(dst,t,x,vol):
 i=round(t*R);n=min(len(x),len(dst)-i);dst[i:i+n]+=x[:n]*vol
def wav(f):
 a,s=sf.read(f,always_2d=True);g=gcd(R,s);a=resample_poly(a.mean(1),R//g,s//g)
 return a/np.sqrt(np.mean(a*a)+1e-12)
takes=[17,17,17,63,22,22,87,191,17]
for i,t in enumerate([.20,5.05,10.38,18.03,24.01,27.98,35.1,44.06,55.8]):
 add(v,t,wav(f'br{takes[i]}-{i}.wav'),.124)
v=np.tanh(v*1.22)
sf.write('Narracao.wav',v,R,subtype='PCM_24')
def tone(t,n,d,g,style):
 x=np.arange(round(d*R))/R;p=2*np.pi*440*2**((n-69)/12)*x
 if style=='strings':
  y=sum(np.sin(p*k*(1+b)+.18*np.sin(x*31)) / k**1.4 for k in range(1,6) for b in [-.003,0,.004])/2
  env=np.minimum(1,x*6)*np.minimum(1,(d-x)*4)
 elif style=='bell':
  y=np.sin(p)+.32*np.sin(p*2.002)+.13*np.sin(p*3.99)
  env=np.exp(-6*x)*np.minimum(1,x*130)
 else:
  y=np.sin(p)+.26*np.sin(2*p)
  env=np.exp(-4*x)*np.minimum(1,x*95)
 add(m,t,y*env*np.minimum(1,(d-x)*80),g)
chords=[[50,57,62,66,69],[45,52,61,64,69],[47,54,59,62,66],[43,50,59,62,67]]
for bar in range(30):
 t=bar*2;c=chords[0 if bar==29 else bar%4];soft=21<=bar<27
 for n in c[1:]:tone(t,n,2.2,.011 if soft else .016,'strings')
 for k in range(8):
  if not soft or k%2==0:tone(t+k*.25,c[[2,3,4,3,1,3,4,3][k]]+12,.66,.015 if soft else .024,'bell')
 for k in range(4):
  if bar==29 and k>0:break
  s=t+k*.5;tone(s,c[0]-12,.49,.038,'bass')
  x=np.arange(R//4)/R
  if not soft and bar>0:
   add(m,s,np.sin(2*np.pi*(52*x-2.3*np.exp(-37*x)))*np.exp(-16*x),.115)
   if k%2:add(m,s,rng.normal(size=len(x))*np.exp(-25*x),.039)
   add(m,s+.25,np.diff(rng.normal(size=len(x)+1))*np.exp(-60*x),.009)
for t,name in [(0,'wind_cast'),(5,'light_cast'),(9,'wind_cast'),(16,'ice_cast'),(18.75,'fire_cast'),(19.78,'ice_impact'),(20.85,'fire_impact'),(21.91,'ice_cast'),(23.6,'fire_impact'),(25.88,'light_cast'),(28.32,'light_cast'),(32.45,'light_impact'),(35,'fire_cast'),(40.25,'ice_cast'),(42.5,'light_impact'),(55,'wind_cast'),(58.9,'light_cast')]:
 add(m,t,wav('sfx/'+name+'.wav'),.014)
from scipy.ndimage import maximum_filter1d,gaussian_filter1d
duck=gaussian_filter1d(maximum_filter1d((abs(v).reshape(-1,480).max(1)>.025).astype(float),34),9)
m*=np.repeat(1.5-.83*duck,480);m[-R:]*=np.linspace(1,0,R)
sf.write('public/mix.wav',np.tanh(np.stack([m+v,m*.89+v+np.roll(m,899)*.19],1)),R,subtype='PCM_24')
