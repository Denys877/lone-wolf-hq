# The delivered fortress, day and night, cut from white; lay() sets it on the ground of a painting.
import numpy as np,cv2
from PIL import Image
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def G(a,s):return cv2.GaussianBlur(a,(0,0),s)
def outer(im,lim):
    near=(im.min(2)>lim).astype('u1');n,l,st,_=cv2.connectedComponentsWithStats(near,connectivity=4);edge=set(np.unique(np.r_[l[0],l[-1],l[:,0],l[:,-1]]))-{0}
    fg=(~np.isin(l,list(edge))).astype('u1');k,l,st,_=cv2.connectedComponentsWithStats(fg);return (l==1+st[1:,4].argmax()).astype('u1')
rd=lambda p:np.asarray(Image.open(p).convert('RGB'))[:1100].astype('f4')
day,night=rd('nighty/235.jpg'),rd('nighty/236.jpg');md,mn=outer(day,228),outer(night,214);night=np.roll(night,1,0);mn=np.roll(mn,1,0)
X0,Y0,X1,Y1=21,35,1409,1090
def cut(im,fg):
    fg=cv2.erode(fg,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(3,3)));far=cv2.erode(fg,np.ones((5,5),'u1')).astype('f4')
    q=G(im*far[...,None],3)/np.maximum(G(far,3),1e-3)[...,None];return im*far[...,None]+q*(1-far[...,None]),G(fg.astype('f4'),.8)
# one outline for both lights, so nothing jumps when the light changes
both=cv2.morphologyEx(md|mn,cv2.MORPH_OPEN,np.ones((2,2),'u1'))&md
def sprite(time,k):
    c,a=cut(*((day,md) if time=='day' else (night,mn)));_,a=cut(day,md)
    if time!='day':
        inside=cv2.erode(mn,np.ones((7,7),'u1')).astype('f4');q=G(night*inside[...,None],3)/np.maximum(G(inside,3),1e-3)[...,None];c=np.where(cv2.erode(mn,np.ones((5,5),'u1'))[...,None]>0,night,q)
    c=c[Y0:Y1,X0:X1];a=a[Y0:Y1,X0:X1];w,h=round((X1-X0)*k),round((Y1-Y0)*k);p=cv2.resize(np.dstack([c*a[...,None],a]),(w,h),interpolation=cv2.INTER_AREA);al=p[...,3:]
    col=p[...,:3]/np.maximum(al,1e-3);col=np.clip(col+.35*(col-G(col,.9)),0,255);return col,al[...,0]
def lay(bg,time,k,x,y,keep,shade,light=lambda c:c,grass=5.,seed=5):
    """bg with the fortress: x, y = its upper left corner; keep = 1 where things stand before it."""
    H,W=bg.shape[:2];c,a=sprite(time,k);h,w=a.shape;A=np.zeros((H,W),'f4');C=np.zeros((H,W,3),'f4');w=min(w,W-x);A[y:y+h,x:x+w]=a[:,:w];C[y:y+h,x:x+w]=light(c)[:,:w]
    solid=A>.5;f=np.where(solid.any(0),H-1-solid[::-1].argmax(0),-1).astype('f4');ok=f>y+h*.82;f=np.interp(np.arange(W),np.nonzero(ok)[0],f[ok]).astype('f4')
    r=np.random.default_rng(seed);b=cv2.GaussianBlur(r.random((1,W)).astype('f4'),(0,0),1.1);b=(b-b.mean())/b.std();s=cv2.GaussianBlur(r.random((1,W)).astype('f4'),(0,0),14);s=(s-s.mean())/s.std();yy,xx=np.mgrid[:H,:W].astype('f4')
    gx=(xx-x)/w*(w/((X1-X0)*k));steps=ss(.415,.45,gx)*(1-ss(.595,.62,gx)*0-ss(.655,.68,gx))
    tall=np.clip(grass*(.55+.45*b+.35*s),.3,None);A*=1-ss(-1.1,.6,yy-(f[None]-tall*(1-steps)))*ok[None]
    under=((yy>f[None]-26)&(A>.4)).astype('f4');sh=np.maximum(G(under,4),np.roll(G(under,11),(6,15),(0,1)));sh=np.clip(sh*1.15,0,1)*shade*(1-keep);A=(A*(1-keep))[...,None]
    return bg*(1-sh[...,None])*(1-A)+C*A
def noise(H,W,s,seed):
    r=G(np.random.default_rng(seed).random((H,W)).astype('f4'),s);return (r-r.mean())/r.std()
def path(bg,poly,src,keep,edge=7.,tone=1.,seed=3,blades=0):
    """A trodden way: the ground of src (x, y = where it starts) inside a polygon with ragged edges."""
    H,W=bg.shape[:2];m=np.zeros((H,W),'u1');cv2.fillPoly(m,[np.int32(poly)],1);d=cv2.distanceTransform(m,2,5)-cv2.distanceTransform(1-m,2,5)
    q=ss(-edge*.5,edge*.7,d+edge*.55*noise(H,W,3,seed)+edge*.5*noise(H,W,9,seed+1))*(1-keep)
    x0,y0=np.int32(poly).min(0);sx,sy,sw,sh=src;t=bg[sy:sy+sh,sx:sx+sw];t=np.vstack([t,t[::-1]]);t=np.hstack([t,t[:,::-1]]);ty=(np.arange(H)-y0)%t.shape[0];tx=(np.arange(W)-x0)%t.shape[1]
    return bg*(1-q[...,None])+t[ty][:,tx]*tone*q[...,None]
def bushes(out,bg,time_foot,span,up,keep,seed=8,hi=70,lo=34):
    """The growth at the foot of the wall stands before it: the strip under the foot, moved up, its leaves over the stone."""
    H,W=out.shape[:2];s=np.roll(bg,-up,0);l=G(s.mean(2),.7);yy,xx=np.mgrid[:H,:W].astype('f4');f=time_foot[None]
    n=.5+.5*np.clip(cv2.GaussianBlur(np.random.default_rng(seed).random((1,W)).astype('f4'),(0,0),9)*0+noise(4,W,9,seed)[1:2],-1,1.6)
    a=ss(lo,hi,l+14*noise(H,W,1.6,seed))*ss(f-up*n-2,f-up*n+3,yy)*(1-ss(f+2,f+up,yy));e=np.zeros(W,'f4')
    for p,q in span:e=np.maximum(e,ss(p,p+14,np.arange(W))*(1-ss(q-14,q,np.arange(W))))
    a=(G(a.astype('f4'),.6)*e[None]*(1-keep))[...,None];return out*(1-a)+s*.96*a
def foot_of(time,k,x,y,W):
    _,a=sprite(time,k);h,w=a.shape;w=min(w,W-x);s=a[:,:w]>.5;f=np.full(W,-1,'f4');f[x:x+w]=np.where(s.any(0),y+h-1-s[::-1].argmax(0),-1);ok=f>y+h*.82;return np.interp(np.arange(W),np.nonzero(ok)[0],f[ok]).astype('f4')
def growth(out,bg,f,parts,keep,seed=8,tone=1.,lo=40,hi=78):
    """Living growth of the painting before the foot of the wall. parts: x0, x1 = where; sx, sy = where it is taken from (mirrored); h = its height; up = how far it rises over the stone."""
    H,W=out.shape[:2];yy,xx=np.mgrid[:H,:W].astype('f4')
    for x0,x1,sx,sy,h,up in parts:
        w=x1-x0;src=bg[sy:sy+h,sx:sx+w][:,::-1];n=noise(4,W,8,seed)[1];top=(f-up*(.62+.38*np.clip(n,-1.2,1.2)))[x0:x1]
        c=np.zeros((H,w,3),'f4');v=yy[:,x0:x1]-(f[x0:x1]-up)[None];mp=np.clip(v,0,h-1);c=cv2.remap(src.astype('f4'),np.repeat(np.arange(w,dtype='f4')[None],H,0),mp,cv2.INTER_LINEAR)
        l=G(c.mean(2),.6);t=yy[:,x0:x1]-top[None];solid=ss(.30*up,1.1*up,t);a=np.maximum(solid,ss(lo,hi,l+8*noise(H,w,1.5,seed+2))*ss(0,4,t))*(1-ss(h-18,h-2,v+5*noise(H,w,3,seed+3)))
        a*=ss(0,16,xx[:,x0:x1]-x0)*(1-ss(x1-16,x1,xx[:,x0:x1]));a=(G(a.astype('f4'),.5)*(1-keep[:,x0:x1]))[...,None];out[:,x0:x1]=out[:,x0:x1]*(1-a)+c*tone*a
    return out
