# Packs the shots of places.cjs: one picture per level for the near view, one small picture of all twenty for the far one.
import json,sys
import numpy as np
from PIL import Image,ImageFilter
SRC,OUT=sys.argv[1],sys.argv[2];KINDS='mine wood ruins vault beast'.split();U=220;FAR=92;W=2.5;PX=1100;k=U*W/PX
def pic(n):
    i=Image.open(f'{SRC}/{n}.png').convert('RGBA');a=np.asarray(i).astype(float);a[...,:3]*=a[...,3:]/255  # premultiplied: no dark or light rims after scaling
    return a
def small(a,k):
    h,w=a.shape[:2];s=(round(w*k),round(h*k));return np.dstack([np.asarray(Image.fromarray(a[...,c].astype('float32')).resize(s,Image.LANCZOS)) for c in range(4)]).clip(0,255)
def out(a):
    al=a[...,3:];c=np.where(al>0,a[...,:3]*255/np.maximum(al,1e-3),0);return Image.fromarray(np.dstack([c,al]).clip(0,255).round().astype('uint8'),'RGBA')
def box(a,t=6):
    m=a[...,3]>t;y=np.where(m.any(1))[0];x=np.where(m.any(0))[0];return x[0],y[0],x[-1]+1,y[-1]+1
def over(b,t):return t+b*(1-t[...,3:]/255)
class Sheet:
    def __init__(s,w):s.w=w;s.l=[]
    def add(s,key,i,ox,oy):s.l.append((key,i,ox,oy))
    def save(s,name,q):
        x=y=row=0;c={};pos=[]
        for key,i,ox,oy in sorted(s.l,key=lambda t:-t[1].height):
            if x+i.width+2>s.w:x=0;y+=row+2;row=0
            pos.append((i,x,y));c[key]=[x,y,i.width,i.height,round(ox),round(oy)];x+=i.width+2;row=max(row,i.height)
        m=Image.new('RGBA',(s.w,y+row));[m.paste(i,(a,b)) for i,a,b in pos];m.save(f'{OUT}/{name}.webp',quality=q,method=6,alpha_quality=88,exact=False);print(name,m.size);return c
# the middle of the ground on a shot, in shares of its size
import math
mid=.52;e=math.radians(34);CX,CY=.5,.5+(mid*math.cos(e))/3
def put(sh,key,a,u,kk):
    x0,y0,x1,y1=box(a);h,w=a.shape[:2];sh.add(key,out(a[y0:y1,x0:x1]),x0-CX*w,y0-CY*h)
def glow(on,off):
    d=np.clip(on[...,:3]-off[...,:3],0,255);al=d.max(2);al[al<5]=0;return np.dstack([d,al])
cells={}
for A in ('','b'):
    far=Sheet(1100)
    for l in range(1,5):
        sh=Sheet(1500)
        for n in KINDS:
            if n=='vault' and l<3:continue  # the quiet edge has no treasuries
            base=pic(f'{n}{l}{A}-bare-off' if n=='wood' else f'{n}{l}{A}-off');on,off=pic(f'{n}{l}{A}-on'),pic(f'{n}{l}{A}-off');g=glow(on,off);put(sh,n,small(base,k),U,k)
            gs=small(g,k/2);x0,y0,x1,y1=box(gs,4);h,w=gs.shape[:2];sh.add(n+'+',out(gs[y0:y1,x0:x1]),(x0-CX*w)*2,(y0-CY*h)*2)
            full=on
            if n=='mine':
                c=pic(f'mine{1 if l<3 else 4}-cart-on');c=c[:,::-1] if A else c;put(sh,'cart',small(c,k),U,k);r=json.load(open(f'{SRC}/mine{l}{A}.json'))['rail'];t=.62;dx=round((r[0][0]+(r[1][0]-r[0][0])*t-CX)*PX);dy=round((r[0][1]+(r[1][1]-r[0][1])*t-CY)*PX*1.2);full=over(on,np.roll(c,(dy,dx),(0,1)))
            if n=='wood':
                fr=[pic(f'wood{l}{A}-{i}-off') for i in range(6)];b=pic(f'wood{l}{A}-bare-off');d=np.max([np.abs(f-b).max(2) for f in fr],0)>14;m=json.load(open(f'{SRC}/wood{l}{A}.json'));sx=int((m['saw'][0][0]*.45+m['wheel'][0][0]*.55)*PX)
                for name,lo,hi in((('wheel',0,sx),('saw',sx,PX)) if A else (('saw',0,sx),('wheel',sx,PX))):
                    q=d.copy();q[:,:lo]=False;q[:,hi:]=False;q=np.asarray(Image.fromarray((q*255).astype('uint8')).filter(ImageFilter.MedianFilter(5)))>0;ys=np.where(q.any(1))[0];xs=np.where(q.any(0))[0];x0,x1=(xs[0]-3)//2*2,(xs[-1]+5)//2*2;y0,y1=(ys[0]-3)//2*2,(ys[-1]+5)//2*2
                    x0,x1=max(x0,0),min(x1,PX);parts=[small(f[y0:y1,x0:x1],k) for f in fr];s=np.concatenate(parts,1);sh.add(name,out(s),x0*k-CX*PX*k,y0*k-CY*PX*1.2*k)
            put(far,n[0]+str(l),small(full,FAR*W/PX),FAR,0)
        if True:
            w=Image.open('../empire/release/clan-empire-preview/assets/map/palace-statue.webp').convert('RGBA').crop((0,0,150,135));a=np.asarray(w).astype(float);yy=np.linspace(0,1,135)[:,None];a[...,3]*=np.clip((1-yy)/.35,0,1)*np.clip((1-np.linspace(0,1,150)[None])/.2,0,1)
            g=a[...,:3].mean(2,keepdims=True);a[...,:3]=np.clip((g-40)*.42,0,90)*np.array([[[.95,.95,1.1]]]);sh.add('wolf',Image.fromarray(a.clip(0,255).astype('uint8'),'RGBA'),0,0)
        cells[str(l)+A]=sh.save(f'places-{l}{A}',80)
    cells['0'+A]=far.save('places'+(A and '-b'),82)
marks={}
for A in ('','b'):
  for l in range(1,5):
    for n in KINDS:
        if n=='vault' and l<3:continue
        m=json.load(open(f'{SRC}/{n}{l}{A}.json'));marks[n+str(l)+A]={a:[[round((x-CX)*W*114),round((y-CY)*W*1.2*114)] for x,y in b] for a,b in m.items() if a in('rail','mouth','saw','smoke') or a=='fire' and n!='wood'}
json.dump({'cells':cells,'marks':marks},open('places-cells.json','w'),separators=(',',':'))
