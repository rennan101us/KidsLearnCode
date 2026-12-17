"""Align each narration to the relevant gameplay shot and create the mix."""
import json
import math
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.ndimage import gaussian_filter1d, maximum_filter1d
from scipy.signal import resample_poly

ROOT = Path(__file__).resolve().parent
FPS = 30
R = 48000
rng = np.random.default_rng(1234)
shots, cues, entries = [], [], []
cursor = 0

def audio(name):
    samples, sr = sf.read(ROOT / "locucao" / f"{name}.wav", always_2d=True)
    samples = samples.mean(1)
    # Trim only excess space before/after each utterance.
    window = max(1, round(sr * 0.015))
    envelope = np.sqrt(np.convolve(samples**2, np.ones(window)/window, mode="same"))
    voiced = np.flatnonzero(envelope > max(0.002, envelope.max() * 0.045))
    if voiced.size:
        samples = samples[max(0, voiced[0] - round(sr*.09)):min(len(samples), voiced[-1] + round(sr*.14))]
    factor = math.gcd(R, sr)
    samples = resample_poly(samples, R//factor, sr//factor)
    return samples / max(1e-8, np.sqrt(np.mean(samples**2)))

def start_shot(id, source_start, source_end, focus, narration, caption, minimum=None, offset=.16, panel=None):
    global cursor
    speech = audio(narration)
    length = max(minimum or source_end-source_start, offset+len(speech)/R+.23)
    frames = math.ceil(length*FPS)
    length = frames/FPS
    beginning = cursor/FPS
    shot = dict(id=id, fromFrame=cursor, frames=frames, sourceStart=source_start,
                rate=min(1,(source_end-source_start)/length), focus=focus)
    if panel is not None:
        shot["panel"] = panel
    shots.append(shot)
    entries.append((beginning+offset,speech))
    cues.append(dict(text=caption,startMs=round((beginning+offset)*1000),
                     endMs=round((beginning+offset+len(speech)/R)*1000)))
    cursor += frames

# The supplied voice clips and cuts share this timing. Source windows reflect the actual
# animation and UI change, including the distinct lava and ice puzzles.
start_shot("koda",0,5,.36,"voo","Já imaginou sobrevoar uma ilha\nnas costas de um dragão?",4.8)
start_shot("avatar",0,4,.16,"avatar","Em Takuna, cada aventura\ntem a sua cara!",3.8)
start_shot("caminho",.35,3.8,.46,"explorar","Explore a ilha!",2.8)
start_shot("conversa",.35,2.95,.5,"amizades","Faça amizades!",2.5)
start_shot("gelo",.3,3.95,.43,"gelo","Olha só o poder do gelo!",3.6)
start_shot("duelo",.4,6.95,.45,"batalha-revisada","É hora do duelo!\nAgora é a sua vez! Capricha no ataque!",6.5)
start_shot("blocos",0,2.8,.5,"cadeira","E pra fazer uma cadeira?\nBora usar a programação!",3.8)
start_shot("blocos",2.8,5.08,.5,"encaixe","Encaixe os blocos!",2.6)
start_shot("blocos",5.08,7.9,.5,"codigo","Olha só! O código em Lua tá pronto!",3.8)
start_shot("blocos",7.9,11,.5,"teste","E pronto! Sua criação ganhou vida!",3.1)
start_shot("lava",0,4,.34,"lava","Com código, seu dragão atravessa a lava!",4.0)
start_shot("puzzle",0,9,.34,"puzzle","No gelo, você comanda o seu dragão!",8.8,offset=.25)
start_shot("familia",0,2.8,.5,"familia","E tem diversão pra família toda!",2.8,panel=[0,30])
start_shot("licoes",0,3,.5,"licoes","Os pais acompanham as lições.",3,panel=[1590,2220])
start_shot("tempo",0,3,.5,"tempo","Conferem o tempo de jogo.",3,panel=[755,910])
start_shot("limite",0,3,.5,"limite","Escolhem um limite diário.",3,panel=[130,170])

# Closing card starts with the approved CTA. The web address has its own cadence.
cta, site = audio("cta-agil"), audio("site")
outro_begin = cursor/FPS
cta_start = outro_begin+.38
site_start = cta_start + len(cta)/R + .30
end = site_start + len(site)/R + 1.0
outro_frames = math.ceil((end-outro_begin)*FPS)
shots.append(dict(id="final",fromFrame=cursor,frames=outro_frames,sourceStart=.4,
                  rate=min(1,5.6/(outro_frames/FPS)),focus=.62))
entries.extend([(cta_start,cta),(site_start,site)])
cues.extend([
    dict(text="Vem para Takuna! Jogue agora!",startMs=round(cta_start*1000),endMs=round((site_start-.06)*1000)),
    dict(text="Acesse: takuna.com.br",startMs=round(site_start*1000),endMs=round(end*1000)),
])
cursor += outro_frames
duration = cursor/FPS
config=dict(frames=cursor,shots=shots,captions=cues,outroFrame=shots[-1]["fromFrame"],logoFrame=round(cta_start*FPS),siteFrame=round(site_start*FPS))
(ROOT/"timeline.json").write_text(json.dumps(config,ensure_ascii=False,indent=2)+"\n")

# Recreate the instrumental bed and sound effects against the new timeline.
n=round(duration*R)
v=np.zeros(n); m=np.zeros(n)
def add(dst,t,x,vol):
    i=round(t*R); count=min(len(x),len(dst)-i)
    if count>0: dst[i:i+count]+=x[:count]*vol
for t,speech in entries:
    add(v,t,speech,.121)
v=np.tanh(v*1.16)
sf.write(ROOT/"Narracao.wav",v,R,subtype="PCM_24")

def tone(t,note,d,g,style):
    x=np.arange(round(d*R))/R;p=2*np.pi*440*2**((note-69)/12)*x
    if style=="strings":
        y=sum(np.sin(p*k*(1+b)+.18*np.sin(x*31))/k**1.4 for k in range(1,6) for b in [-.003,0,.004])/2
        env=np.minimum(1,x*6)*np.minimum(1,(d-x)*4)
    elif style=="bell":
        y=np.sin(p)+.32*np.sin(p*2.002)+.13*np.sin(p*3.99);env=np.exp(-6*x)*np.minimum(1,x*130)
    else:
        y=np.sin(p)+.26*np.sin(2*p);env=np.exp(-4*x)*np.minimum(1,x*95)
    add(m,t,y*env*np.minimum(1,(d-x)*80),g)
chords=[[50,57,62,66,69],[45,52,61,64,69],[47,54,59,62,66],[43,50,59,62,67]]
bars=math.ceil(duration/2)
parent_start=next(s["fromFrame"]/FPS for s in shots if s["id"]=="familia")
for bar in range(bars):
    t=bar*2;c=chords[0 if bar==bars-1 else bar%4];soft=parent_start<=t<outro_begin
    for note in c[1:]: tone(t,note,2.2,.011 if soft else .016,"strings")
    for k in range(8):
        if not soft or k%2==0: tone(t+k*.25,c[[2,3,4,3,1,3,4,3][k]]+12,.66,.015 if soft else .024,"bell")
    for k in range(4):
        if bar==bars-1 and k>0: break
        s=t+k*.5;tone(s,c[0]-12,.49,.038,"bass")
        x=np.arange(R//4)/R
        if not soft and bar>0:
            add(m,s,np.sin(2*np.pi*(52*x-2.3*np.exp(-37*x)))*np.exp(-16*x),.115)
            if k%2:add(m,s,rng.normal(size=len(x))*np.exp(-25*x),.039)
            add(m,s+.25,np.diff(rng.normal(size=len(x)+1))*np.exp(-60*x),.009)
effects={"koda":[(0,"wind_cast")],"avatar":[(0,"light_cast")],"gelo":[(1.65,"ice_cast")],
         "duelo":[(.7,"fire_cast"),(1.8,"ice_impact"),(2.8,"fire_impact"),(4.0,"ice_cast")],
         "lava":[(1,"fire_cast")],"puzzle":[(4.5,"ice_cast"),(5.7,"light_impact")],"final":[(.2,"wind_cast"),(1,"light_cast")]}
for shot in shots:
    for offset,name in effects.get(shot["id"],[]):
        samples,sr=sf.read(ROOT/"sfx"/f"{name}.wav",always_2d=True)
        g=math.gcd(R,sr); samples=resample_poly(samples.mean(1),R//g,sr//g)
        samples=samples/max(1e-8,np.sqrt(np.mean(samples**2)))
        add(m,shot["fromFrame"]/FPS+offset,samples,.014)
windows=math.ceil(n/480)
padded=np.pad(v,(0,windows*480-n))
duck=gaussian_filter1d(maximum_filter1d((abs(padded).reshape(-1,480).max(1)>.025).astype(float),34),9)
m*=np.repeat(1.5-.83*duck,480)[:n]
m[-R:]*=np.linspace(1,0,R)
sf.write(ROOT/"public"/"mix.wav",np.tanh(np.stack([m+v,m*.89+v+np.roll(m,899)*.19],1)),R,subtype="PCM_24")
print(f"Final: {duration:.2f}s | {cursor} frames")
