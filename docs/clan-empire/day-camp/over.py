# More day sky over the tall painting: rows -426..0 of it, for a screen taller than the picture.
import numpy as np,cv2
from PIL import Image
im=np.asarray(Image.open('day/234.jpg').convert('RGB')).astype('f4');W=1024;N=426
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def leaf(a):
    k=ss(-4,16,a[...,1]-a[...,2])*ss(262,225,a.min(2));return cv2.GaussianBlur(cv2.morphologyEx(k,cv2.MORPH_CLOSE,np.ones((3,3))),(0,0),.7)
def cloud(a):   # whiteness over the blue of the sky
    return ss(.10,.55,1-(a.max(2)-a.min(2))/np.maximum(a.max(2),1)/.72)*ss(120,215,a.min(2))
yy,xx=np.mgrid[:N,:W].astype('f4')
# the blue of the top rows goes on and deepens
L=leaf(im);q=((1-L[:16])*(1-cloud(im[:16]))*(np.arange(W)>330)).sum(0);S=lambda a:cv2.GaussianBlur(a.reshape(1,-1).astype('f4'),(0,0),70,borderType=cv2.BORDER_REPLICATE)[0]
blue=np.stack([S((im[:16,:,c]*(1-L[:16])*(1-cloud(im[:16]))*(np.arange(W)>330)).sum(0))/np.maximum(S(q),1e-4) for c in range(3)],1);far=np.arange(W)<300;blue[far]=blue[300];blue=blue[None];deep=blue*np.float32([.66,.80,.91])
u=ss(0,1,(N-yy)/N)[...,None];out=blue*(1-u)+deep*u
# a little lighter towards the sun on the left
g=np.exp(-((xx+40)/330)**2-((N+70-yy)/330)**2)[...,None];out=out*(1-.55*g)+np.float32([236,232,206])*.55*g
rng=np.random.default_rng(4)
def lay(src,x,y,w,h,flip=False,k=1.,al=cloud,tone=1.):
    global out
    s=src[:,::-1] if flip else src;s=cv2.resize(s,(w,h),interpolation=cv2.INTER_CUBIC);a=al(s)*(1-leaf(s) if al is cloud else 1)
    if al is cloud:
        e=np.minimum.outer(np.minimum(np.arange(h),np.arange(h)[::-1]),np.full(w,1e9));f=np.minimum(np.arange(w),np.arange(w)[::-1])[None];a=a*ss(0,h*.2,e)*ss(0,w*.16,f)
    X0,Y0=max(0,x),max(0,y);X1,Y1=min(W,x+w),min(N,y+h)
    if X1<=X0 or Y1<=Y0:return
    a=(a*k)[Y0-y:Y1-y,X0-x:X1-x,None];s=s[Y0-y:Y1-y,X0-x:X1-x]
    out[Y0:Y1,X0:X1]=out[Y0:Y1,X0:X1]*(1-a)+s*tone*a
big=im[60:262,545:1024];small=im[85:150,420:500];mid=im[225:290,430:600]
lay(big,300,60,620,250,True,.85);lay(mid,640,-6,250,92,False,.7);lay(mid,90,150,230,84,True,.75);lay(small,800,250,150,110,True,.6);lay(small,470,330,120,84,False,.65)
# the last rows melt into the true top of the painting
m=im[:130][::-1].copy();lm=L[:130][::-1]
k=(ss(60,4,N-yy[N-60:]))[...,None];out[N-60:]=out[N-60:]*(1-k)+cv2.GaussianBlur(im[:60][::-1],(0,0),2)*k*(1-lm[130-60:,:,None])+out[N-60:]*k*lm[130-60:,:,None]
# the crown of the near tree: its branch mirrored at the edge, then more of the same leaves, thinner to the right
a=lm[...,None];out[N-130:]=out[N-130:]*(1-a)+m*a
B=np.vstack([m,im[:130]]);A=np.vstack([lm,L[:130]]);B=B[:,:345];A=A[:,:345].copy();h0=260;r=np.arange(260)[:,None];xs=np.arange(345)[None]
A*=ss(0,26,np.minimum(r,259-r)+rng.random((260,345))*0)*ss(345,328,xs)
rag=cv2.GaussianBlur(rng.random((260,345)).astype('f4'),(0,0),5);rag=(rag-rag.mean())/rag.std();A*=ss(-.1,.35,np.minimum(r,259-r)/46+rag*.22-.25*(xs<120))
def put(x,y,s,f,tone=1.):
    global out
    w,h=int(345*s),int(260*s);b=cv2.resize(B[::-1] if f else B,(w,h),interpolation=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC);a=cv2.resize(A[::-1] if f else A,(w,h),interpolation=cv2.INTER_LINEAR)
    X0,Y0=max(0,x),max(0,y);X1,Y1=min(W,x+w),min(N,y+h);a=a[Y0-y:Y1-y,X0-x:X1-x,None];b=b[Y0-y:Y1-y,X0-x:X1-x];out[Y0:Y1,X0:X1]=out[Y0:Y1,X0:X1]*(1-a)+b*tone*a
for x,y,s,f,t in ((-120,-70,1.1,1,.84),(-60,8,.96,0,.88),(-150,90,1.,1,.9),(-105,N-262,.82,1,.96),(-165,N-215,.8,0,.97)):put(x,y,s,f,t)
Image.fromarray(out.clip(0,255).astype('u1')).save('day/t-over.png')
v=np.vstack([out.clip(0,255),im]).astype('u1');Image.fromarray(v[:1000]).save('day/g4.png')
