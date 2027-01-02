# The storehouse and the market of wood from pictures on white: cut clean, put on the same light and the same grass as their neighbours.
import numpy as np,cv2,os,sys
from PIL import Image
A='empire/release/clan-empire-preview/assets/hall/'
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def cut(f):
    im=np.asarray(Image.open(f).convert('RGB')).astype('f4');near=(im.min(2)>226).astype('u1');n,l,st,_=cv2.connectedComponentsWithStats(near,connectivity=4)
    edge=set(np.unique(np.r_[l[0],l[-1],l[:,0],l[:,-1]]))-{0}
    bg=np.isin(l,list(edge)).astype('u1')
    for i in range(1,n):                                    # white seen through a gap of the walls
        if i not in edge and st[i,4]>40 and np.median(im[l==i].min(1))>=244:bg[l==i]=1;print('gap',st[i])
    fg=1-bg;k,l,st,_=cv2.connectedComponentsWithStats(fg);fg=(l==1+st[1:,4].argmax()).astype('u1')
    fg=cv2.erode(fg,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))           # the rim that took the white in
    far=cv2.erode(fg,np.ones((5,5),'u1')).astype('f4')[...,None]                   # colour for the edge comes from inside
    q=cv2.GaussianBlur(im*far,(0,0),3)/np.maximum(cv2.GaussianBlur(far,(0,0),3)[...,None] if far.ndim==2 else cv2.GaussianBlur(far[...,0],(0,0),3)[...,None],1e-3)
    c=im*far+q*(1-far);a=cv2.GaussianBlur(fg.astype('f4'),(0,0),.8)
    ys,xs=np.nonzero(fg);return c,a,(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
S=1.2                                                      # pixels of the picture per unit of the yard
def build(src,name,width,light,seed,pad=(16,10,16,18)):
    c,a,(x0,y0,x1,y1)=cut(src);k=width*S/(x1-x0);w,h=round((x1-x0)*k),round((y1-y0)*k);a=a[y0:y1,x0:x1];c=c[y0:y1,x0:x1]
    pm=cv2.resize(np.dstack([c*a[...,None],a]),(w,h),interpolation=cv2.INTER_AREA);L,T,R,D=[round(p*S) for p in pad];W,H=w+L+R,h+T+D
    o=np.zeros((H,W,4),'f4');o[T:T+h,L:L+w]=pm;al=o[...,3:];col=o[...,:3]/np.maximum(al,1e-3)
    g=cv2.GaussianBlur(col,(0,0),1);col=np.clip(col+.35*(col-g),0,255);col=(col/255)**light[3]*255*np.float32(light[:3])
    rng=np.random.default_rng(seed);yy,xx=np.mgrid[:H,:W].astype('f4')
    # where the walls meet the ground: the lowest wall of every column, smoothed
    solid=al[...,0]>.5;foot=np.where(solid.any(0),H-1-solid[::-1].argmax(0),-1).astype('f4');ok=foot>H-D-.34*h;f=np.interp(np.arange(W),np.nonzero(ok)[0],foot[ok])
    # the shade under the walls and to the right of them, as the light falls in the yard
    base=np.zeros((H,W),'f4');m=(yy>f[None]-10*S)&(yy<f[None]+1.5*S)&ok[None];base[m]=1
    sh=np.maximum(cv2.GaussianBlur(base,(0,0),2.2*S)*1.0,np.roll(cv2.GaussianBlur(base,(0,0),5.5*S),(round(3*S),round(4*S)),(0,1))*.95);sh=np.clip(sh,0,1)*.74*(1-ss(H-7*S,H-1,yy))*ss(0,8*S,xx)*(1-ss(W-8*S,W-1,xx))
    # grass of the yard with a torn edge, thicker at the corners
    q=np.load('court/q-grass.npy') if os.path.exists('court/q-grass.npy') else np.asarray(Image.open('court/q-grass.png').convert('RGB'));q=np.asarray(q)[200:200+H,300+seed*400:300+seed*400+W].astype('f4')
    n=cv2.GaussianBlur(rng.random((H,W)).astype('f4'),(0,0),2.2*S);n=(n-n.mean())/n.std()
    under=(1-ss(.45,1,np.hypot((xx-W/2)/(W*.5),(yy-(H-D-3*S))/(19*S))+.10*n))*(1-ss(H-9*S,H-1,yy))
    blade=cv2.GaussianBlur(rng.random((1,W)).astype('f4'),(0,0),1.3);blade=(blade-blade.mean())/blade.std();tall=(2.2+1.5*blade)*S*(.5+.9*np.abs(np.linspace(-1,1,W)))[None]
    front=ss(0,1.2,yy-(f[None]-tall))*ok[None]*(1-ss(.3*S,5*S,yy-f[None]+1.6*S*n))
    lawn=q*.9
    # ground with the shade, then the house, then the blades in front of it
    ga=np.clip(under*.7,0,1);ca=np.maximum(ga,sh);cc=lawn*(1-sh[...,None]/np.maximum(ca,1e-3)[...,None]*.93)
    out=cc*ca[...,None]*(1-al)+col*al;oa=ca*(1-al[...,0])+al[...,0]
    door=np.ones((H,W),'f4')
    for l,r in DOOR.get(name,[]):door*=1-ss(l*W-6,l*W+6,xx)*(1-ss(r*W-6,r*W+6,xx))
    bl=(front*door*.9)[...,None];out=out*(1-bl)+q*.72*bl;oa=oa*(1-bl[...,0])+bl[...,0]
    oa[oa<.012]=0;res=np.dstack([out/np.maximum(oa,1e-3)[...,None],oa*255]).clip(0,255).round().astype('u1')
    Image.fromarray(res,'RGBA').save(A+name+'.webp',quality=84,method=6,alpha_quality=92,exact=False);print(name,'picture',(W,H),'units',(round(W/S),round(H/S)),'kb',os.path.getsize(A+name+'.webp')//1024,'foot',round((H-T-h-0)/S))
DOOR={'store2':[(.29,.62)]}
if __name__=='__main__':
    build('shop/232.jpg','store2',326,(.90,.90,.88,1.10),1);build('shop/231.jpg','market1',268,(.88,.88,.86,1.10),2)
