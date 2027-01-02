# The ground of the yard by night: the painting of the game itself, its light taken from the night references.
import numpy as np,cv2,sys,os
from PIL import Image
A='empire/release/clan-empire-preview/assets/hall/'
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def G(a,s):return cv2.GaussianBlur(a,(0,0),s,borderType=cv2.BORDER_REFLECT)
lab=lambda rgb:cv2.cvtColor((rgb/255).astype('f4'),cv2.COLOR_RGB2LAB)
rgb=lambda l:cv2.cvtColor(l.astype('f4'),cv2.COLOR_LAB2RGB).clip(0,1)*255
def stats(x,w):
    x=x.reshape(-1,3).astype('f8');w=w.reshape(-1).astype('f8');w=w/w.sum();m=(x*w[:,None]).sum(0);d=x-m;return m,(d*w[:,None]).T@d+np.eye(3)*.3
def root(c):v,e=np.linalg.eigh(c);return e@np.diag(np.sqrt(np.maximum(v,1e-6)))@e.T
def move(sm,sc,tm,tc):   # the gentlest linear map of one colour cloud to another
    r=root(sc);i=np.linalg.inv(r);return sm,i@root(r@tc@r)@i,tm
def put(x,m):return (x-m[0])@m[1].T+m[2]
out={}
for kind,ref in (('wood','238'),('stone','237')):
    d=np.asarray(Image.open(A+f'yard-{kind}.webp').convert('RGB')).astype('f4');H,W=d.shape[:2];yy,xx=np.mgrid[:H,:W].astype('f4')
    L=lab(d)
    # The golden rays at the top left go: brightness and colour there become those of the same row elsewhere.
    low=G(L,26);ray=ss(430,560,xx)*(1-ss(900,1040,xx))*(1-ss(330,420,yy));far=(ray<.02)&(yy<440)
    row=np.stack([np.array([np.median(low[y,far[y],c]) if far[y].any() else 0 for y in range(440)]) for c in range(3)],1);row=cv2.GaussianBlur(row.astype('f4'),(0,0),8) if 0 else np.stack([np.convolve(np.pad(row[:,c],20,'edge'),np.ones(41)/41,'valid') for c in range(3)],1)
    want=np.zeros_like(low);want[:440]=row[:,None,:];hot=np.clip((low[...,0]-want[...,0])/8,0,1)*ray
    L2=L.copy();L2[...,0]=L[...,0]*(1-hot)+(L[...,0]-low[...,0]+want[...,0]+1.5)*hot*1.0;L2[...,1:]=L[...,1:]*(1-hot[...,None]*.9)+(L[...,1:]-low[...,1:]+want[...,1:])*(hot[...,None]*.9)
    L2[...,0]=np.maximum(L2[...,0],1)
    lo=G(L2[...,0],16);z=np.exp(-(((xx-672)/70)**2+((yy-250)/75)**2)**2);g=np.clip(1-np.clip(lo-9,0,None)*z/np.maximum(lo,1),.3,1);L2[...,0]*=g;L2[...,1:]*=(1-.5*z*(g<.95))[...,None]
    r=np.asarray(Image.open(f'nighty/{ref}.jpg').convert('RGB')).astype('f4');R=lab(r);h,w=r.shape[:2];ry,rx=np.mgrid[:h,:w].astype('f4')
    # zones: forest at the top, the lawn with its roads below; buildings, lights and the wall of the reference are left out
    warm=(R[...,2]>18)&(R[...,0]>28);warm=cv2.dilate(warm.astype('u1'),np.ones((25,25)))>0
    block=np.zeros((h,w),bool)
    for a,b,c,e in ((285,160,490,335),(500,160,700,335),(735,110,1100,350),(1110,150,1270,330),(1290,185,1440,315),(520,350,800,565),(825,345,1005,475),(1050,340,1310,565),(1495,535,1665,680),(0,640,1864,844)):block[b:e,a:c]=1
    ok=~(warm|block);top=ok&(ry<150);mid=ok&(ry>190)&(ry<640)
    dt=(yy<300);dm=(yy>430)&(yy<1000)
    mt=move(*stats(L2,dt),*stats(R,top));mm=move(*stats(L2,dm),*stats(R,mid))
    print(kind,'top',mt[0].round(1),mt[2].round(1),'mid',mm[0].round(1),mm[2].round(1))
    np.savez(f'nighty/map-{kind}.npz',a=mm[0],b=mm[1],c=mm[2])
    t=1-ss(300,470,yy)[...,None]
    N=put(L2,mt)*t+put(L2,mm)*(1-t);N[...,0]=np.clip(N[...,0]*(1.13*t[...,0]+1.10*(1-t[...,0]))+.6,0,100)
    u=N[...,1];N[...,1]=u-2.6*ss(.5,4,u)*(1-ss(9,15,u))      # bare earth is grey-brown under the moon, red bushes stay
    o=rgb(N);out[kind]=o;Image.fromarray(o.round().astype('u1')).save(f'nighty/g0-{kind}.png')
os.makedirs(A+'night',exist_ok=True)
for k in out:
    Image.fromarray(out[k].round().astype('u1')).save(A+f'night/yard-{k}.webp',quality=76,method=6,use_sharp_yuv=True);print(k,os.path.getsize(A+f'night/yard-{k}.webp')//1024,'KB')
s=Image.new('RGB',(1864,927+500));s.paste(Image.fromarray(out['stone'].round().astype('u1')).resize((1864,927),1),(0,0));s.paste(Image.fromarray(out['wood'].round().astype('u1')).crop((300,60,1232,310)).resize((1864,500),1),(0,927));s.save('nighty/g1.png')
