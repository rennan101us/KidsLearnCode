"""Extrai as sete camadas da pose de referência, sem alterar o epílogo."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'epilogo'))
from animate_moon import Moon, cv2, np

m=Moon()
for i,a in enumerate(m.actors):
    layer=np.zeros((941,1672,4),np.uint8)
    layer[a.area]=np.dstack((a.source,np.uint8(255*a.alpha)))
    if i==1:
        layer[m.staff_mask,:3]=m.bg[m.staff_mask]
        layer[m.staff_mask,3]=255
        layer[:82,:1084,3]=0
    cv2.imwrite(f'ator{i}.png',layer)
