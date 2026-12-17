import numpy as np, cv2
from scipy import ndimage as ndi
src='/Users/rennan/.gemini/antigravity/brain/46a2aa7d-ea53-44a9-8c1f-428f7c478fdf/.user_uploaded/media_1797474793681_d581e5e2.jpg'
bgr=cv2.imread(src); H,W=bgr.shape[:2]
hsv=cv2.cvtColor(bgr,cv2.COLOR_BGR2HSV).astype(float)
h=hsv[...,0]*2; s=hsv[...,1]/255; v=hsv[...,2]/255
bg=np.median(bgr[:40,:40].reshape(-1,3),0)
d=np.linalg.norm(bgr.astype(float)-bg,axis=2)
fg=d>28
fg=ndi.binary_opening(fg,iterations=1); fg=ndi.binary_fill_holes(ndi.binary_closing(fg,iterations=2))
# logo: dark outline filled
dark=(v<0.28)
dark=ndi.binary_closing(dark,iterations=2)
lab,n=ndi.label(dark)
sizes=ndi.sum(dark,lab,range(1,n+1))
keep=np.isin(lab,[i+1 for i,sz in enumerate(sizes) if sz>800])
logo=ndi.binary_fill_holes(keep)
# tentacle tail dark purple is dark too; restrict logo to text band
yy,xx=np.mgrid[:H,:W]
rest=fg&~logo
# tentacle: purple/pink, lower region
tent=rest&(yy>600)&(((h>250)&(h<350)&(s>0.15))|(v<0.5))
tent=ndi.binary_closing(tent,iterations=2)
lt,n=ndi.label(tent); sz=ndi.sum(tent,lt,range(1,n+1)); tent=lt==(1+np.argmax(sz))
tent=ndi.binary_fill_holes(tent)
# suckers pink (low sat) inside tentacle hull
hull=ndi.binary_closing(tent,iterations=6)
tent=ndi.binary_fill_holes(hull&rest)|tent
rawfg=ndi.binary_opening(d>28,iterations=1)
w0=ndi.binary_closing(rest&~tent&(yy>600)&(d>15),iterations=2)
hl,hn=ndi.label(~w0);hs=ndi.sum(~w0,hl,range(1,hn+1))
w0|=np.isin(hl,[i+1 for i,z in enumerate(hs) if z<2500])
water=w0&rest&~tent
water=ndi.binary_opening(water,iterations=2)
wl,wn=ndi.label(water);ws=ndi.sum(water,wl,range(1,wn+1));water=np.isin(wl,[i+1 for i,z in enumerate(ws) if z>150])
cloud=rest&~tent&(yy<=600)
# cloud bits above remaining but lower than 600 (left tail): include lavender hues
cloud=ndi.binary_opening(cloud,iterations=3)
cl,cn=ndi.label(cloud);cs=ndi.sum(cloud,cl,range(1,cn+1));cloud=cl==(1+np.argmax(cs))
def save(name,m):
    m=ndi.binary_dilation(m,iterations=1)&fg if name!='logo' else m
    a=cv2.GaussianBlur(m.astype(np.float32),(3,3),0)
    out=np.dstack([bgr,(a*255).astype(np.uint8)])
    cv2.imwrite(name+'.png',out)
for k,m in dict(logo=logo,nuvem=cloud,tentaculo=tent,agua=water).items(): save(k,m)
