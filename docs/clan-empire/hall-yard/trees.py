# Whole trees from the halves the concept shows at its edges: two different halves meet at the trunk.
import numpy as np,cv2,os
from PIL import Image,ImageDraw
Z=np.load('court/veg.npz')
from functools import lru_cache
@lru_cache(None)
def src(n):
    f=f'court/{n}2.png'
    im=Image.open(f if os.path.exists(f) else f'court/{n}.jpg').convert('RGB');return np.asarray(im.resize((2896,2172),Image.LANCZOS)).astype('f4')
def cutout(k,n='wood',shrink=.6):
    m=Z[n+k].astype('f4');c,l,s,_=cv2.connectedComponentsWithStats((m>0).astype('u1'));big=1+s[1:,4].argmax();m=np.where((l==big)|(m<=0),m,-9)
    M=cv2.resize(m,(2896,2172),interpolation=cv2.INTER_CUBIC);h=(M>0).astype('u1');co,_=cv2.findContours(h,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);h[:]=0;cv2.drawContours(h,co,-1,1,-1)
    a=cv2.GaussianBlur(cv2.erode(h,np.ones((3,3),'u1')).astype('f4'),(0,0),1.1);a=np.clip((a-.35)/.55,0,1)
    im=src(n).copy();core=(cv2.erode(h,np.ones((9,9),'u1'))>0).astype('f4')
    # the rim takes its colour from the leaves inside, never from the meadow behind
    b=cv2.GaussianBlur(im*core[...,None],(0,0),5);w=cv2.GaussianBlur(core,(0,0),5)[...,None];rim=(1-core)[...,None]*.75
    im=im*(1-rim)+(b/np.maximum(w,1e-3))*rim*(w>.02)+im*rim*(w<=.02)
    if k[:3] in('fir','tre'):                   # planks of the old fence seen between the branches
        l=im.mean(2);q=((im[...,0]>im[...,1]*1.24)&(im[...,2]>im[...,0]*.42)&(l>40)).astype('u1');q=cv2.GaussianBlur(cv2.dilate(q,np.ones((5,5),'u1')).astype('f4'),(0,0),1.5)[...,None];im=im*(1-q)+np.float32([24,30,13])*(.6+.8*l/255)[...,None]*q
    return np.dstack([im,a*255])
def half(k,n,ax,y0,y1,side):                   # side 1: the right half is real
    c=cutout(k,n)[2*y0:2*y1];ax*=2
    return c[:,ax:ax+340] if side>0 else c[:,max(0,ax-340):ax][:,::-1]
def fit(h,H,w=1.):return cv2.resize(h,(max(2,int(h.shape[1]*H/h.shape[0]*w)),H),interpolation=cv2.INTER_AREA if H<h.shape[0] else cv2.INTER_CUBIC)
def bend(h,a,f,p):
    H,W=h.shape[:2];y,x=np.mgrid[0:H,0:W].astype('f4');return cv2.remap(h,x*(1+.05*np.sin(y/H*5+p)),y+a*np.sin(y/H*f+p)*np.clip(x/W*3,0,1),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)
def join(L,R,H,wl=1.,wr=1.,p=0.):
    tone=lambda h:(h[...,:3].mean(2)*h[...,3]).sum()/h[...,3].sum()
    a,b=tone(L),tone(R);g=(a*b)**.5;L,R=L.copy(),R.copy();L[...,:3]*=(g/a)**.9;R[...,:3]*=(g/b)**.9
    L,R=bend(fit(L,H,wl),9,9,p),bend(fit(R,H,wr),7,7,p+2);W=max(L.shape[1],R.shape[1])+4;f=10
    o=np.zeros((H,2*W,4),'f4');l=np.zeros_like(o);r=np.zeros_like(o);l[:,W-L.shape[1]:W]=L[:,::-1];r[:,W:W+R.shape[1]]=R
    l[:,W:W+f]=L[:,:f];r[:,W-f:W]=R[:,:f][:,::-1];t=np.clip((np.arange(2*W)-(W-f))/(2*f),0,1)[None,:,None]
    a=l[...,3:]*(1-t)+r[...,3:]*t;c=(l[...,:3]*l[...,3:]*(1-t)+r[...,:3]*r[...,3:]*t)/np.maximum(a,1e-3);o=np.dstack([c,a])
    return o
def save(o,name):
    o=o.clip(0,255).astype('u1');i=Image.fromarray(o,'RGBA');b=i.getchannel('A').point(lambda v:255*(v>20)).getbbox();i.crop(b).save(f'court/t/{name}.png')
def grounded(o,d=60):                          # the foot of a tree cut by the frame sinks into shade and grass
    H=o.shape[0];y=np.arange(H)[:,None,None]/H;k=np.clip((1-y)*H/d,0,1);o=o.copy();o[...,:3]*=.45+.55*k;n=np.random.default_rng(3).random(o.shape[1]);n=cv2.GaussianBlur(n[None].astype('f4'),(0,0),4)[0];n=(n-n.min())/(n.max()-n.min())
    o[...,3]*=np.clip((H-np.arange(H)[:,None]-n[None]*26)/8,0,1);return o
if __name__=='__main__':
    A=lambda n:half('firA',n,22,842,1086,1);B=lambda n:half('firB',n,1438,738,1086,-1);D=lambda n:half('firD',n,1430,176,462,-1);C=lambda n:half('firC',n,16,196,360,1)
    I=lambda n:half('treeI',n,13,586,848,1);Ht=lambda n:half('treeH',n,13,356,620,1);M=lambda n:half('treeM',n,1438,640,786,-1)
    w,s='wood','stone'
    for name,o in {'fir1':join(B(w),A(s),640,1,1.15,0),'fir2':join(A(w),B(s),600,1.1,.95,1),'fir3':join(D(w),D(s),560,1.15,1,2),'fir4':join(B(s),D(w),620,.9,1.25,3),'fir5':join(A(s),D(s),540,.95,1.2,4),'fir6':join(D(s),A(w),500,1.25,.85,5),
      'oak1':join(I(w),Ht(s),560,1,1.05,0),'oak2':join(Ht(w),I(s),600,1.1,.95,2),'oak3':join(Ht(s),Ht(w),560,1.15,1.,3),'oak4':join(I(w),I(s),520,.95,1.1,5)}.items():save(grounded(o),name)
    for k in ('firE','bushF','bushG','red1','red2'):
        for n,t in ((w,''),(s,'b')):save(grounded(cutout(k,n)[2*{'firE':976,'bushF':960,'bushG':970,'red1':1002,'red2':596}[k]:][:{'firE':220,'bushF':252,'bushG':184,'red1':168,'red2':132}[k]],40),k+t)
    for k in ('rock1','rock2','rock4','rock5','rock6','rock7','rock8','rock9'):save(cutout(k),k)
    fs=sorted(os.listdir('court/t'));o=Image.new('RGB',(1500,1250),(70,80,52));x=y=0;rh=0
    for f in fs:
        i=Image.open('court/t/'+f);i=i.resize((int(i.width*.62),int(i.height*.62)),3)
        if x+i.width>1500:x=0;y+=rh+6;rh=0
        o.paste(i,(x,y),i);x+=i.width+4;rh=max(rh,i.height)
    o.save('cast/trees.png')
