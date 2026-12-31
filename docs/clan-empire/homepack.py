# Packs the shots of the lairs: homes-1..6.webp for the near view, homes.webp with all six and the live cloth for the far one.
import json,sys,math,re
import numpy as np
from PIL import Image
sys.argv=[sys.argv[0],'pl','plo'];src=open(__file__.replace('homepack','placepack')).read().split('def put')[0];exec(src)
W=2.8;NEAR=250;FAR=112;CX=.5;CY=.5+(.74*math.cos(e))/3.36
def put(sh,key,a,m=1):
    x0,y0,x1,y1=box(a);h,w=a.shape[:2];sh.add(key,out(a[y0:y1,x0:x1]),(x0-CX*w)*m,(y0-CY*h)*m)
def glow(on,off):
    d=np.clip(on[...,:3]-off[...,:3],0,255);al=d.max(2);al[al<5]=0;return np.dstack([d,al])
far=Sheet(1000);cells=[None];marks=[None]
for l in range(1,7):
    on,off=pic(f'home{l}-on'),pic(f'home{l}-off');sh=Sheet(1300);k=NEAR*W/PX
    put(sh,'base',small(off,k));put(sh,'glow',small(glow(on,off),k/2),2);cells.append(sh.save(f'homes-{l}',82));put(far,str(l),small(on,FAR*W/PX))
    m=json.load(open(f'{SRC}/home{l}.json'));marks.append({a:[[round((x-CX)*W,3),round((y-CY)*3.36,3)] for x,y in b] for a,b in m.items() if a in('flag','banner','fire','smoke','gate') and b})
for l,name,q in((1,'flag',.17),(2,'cloth',.14)):
    fr=[pic(f'cloth{l}-{i}-off') for i in range(8)];b=[box(f) for f in fr];x0,y0,x1,y1=min(t[0] for t in b),min(t[1] for t in b),max(t[2] for t in b),max(t[3] for t in b)
    parts=[small(f[y0:y1,x0:x1],q*.92) for f in fr];w=max(p.shape[1] for p in parts);far.add(name,out(np.concatenate(parts,1)),0,0)
cells[0]=far.save('homes',84);j=lambda o:re.sub(r'"([A-Za-z]\w*)":',r'\1:',json.dumps(o,separators=(',',':')))
open('homes-cells.txt','w').write('export const CELLS='+j(cells)+';\nexport const MARKS='+j(marks)+';')
