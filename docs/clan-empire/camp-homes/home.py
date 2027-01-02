# The tent and the hut as layers over the empty clearing: one box for both, day and night.
# Units of the box are pixels of the tall painting; the layers are twice as fine.
import sys,numpy as np,cv2,os
from PIL import Image
R='empire/release/clan-empire-preview/assets/scenes/';BOX=(340,420,800,800);Z=2;W,H=(BOX[2]-BOX[0])*Z,(BOX[3]-BOX[1])*Z
def ss(a,b,x):q=np.clip((x-a)/(b-a),0,1);return q*q*(3-2*q)
bl=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
# name: scale, centre of the picture, where that centre and the lowest stone stand
PUT={'hut':(.33,753,988,576,766),'tent':(.262,748,974,580,766)}
LAND={'day':'day/tall-0.webp','night':'camp-0.webp'}
yy,xx=np.mgrid[:H,:W].astype('f4')
def house(name):
    a=np.asarray(Image.open(f'work/{name}.png')).astype('f4');k,cx,cy,x,y=PUT[name];k*=Z;a[...,:3]*=a[...,3:]/255
    M=np.float32([[k,0,(x-BOX[0])*Z-cx*k],[0,k,(y-BOX[1])*Z-cy*k]]);f=1
    s=cv2.GaussianBlur(a,(0,0),max(.01,.42/k)) if k<1 else a
    o=cv2.warpAffine(s,M,(W,H),flags=cv2.INTER_CUBIC).clip(0,255);al=o[...,3:]/255;c=np.where(al>.004,o[...,:3]/np.maximum(al,.004),0).clip(0,255)
    g=c-bl(c,1.1);c=(c+.35*g*(al>.98)).clip(0,255);return c,al[...,0],M
def at(M,x,y):return M[0,0]*x+M[0,2],M[1,1]*y+M[1,2]
def spot(M,x,y,rx,ry=None):px,py=at(M,x,y);k=M[0,0];return np.exp(-(((xx-px)/(rx*k))**2+((yy-py)/((ry or rx)*k))**2))
def night(name,c,M):
    L=c.mean(2,keepdims=True);b=c/255
    if name=='hut':
        hot=ss(.30,.62,b[...,0]-b[...,2])*ss(.62,.86,b[...,0]);hot=(hot*(spot(M,527,655,95,110)+spot(M,1111,585,50,70))).clip(0,1)
        # the light already painted round the lantern and the window is taken down first, then lit again
        d=b**1.18*np.float32([.37,.385,.47]);d+=.012*np.float32([.5,.7,1.])
        warm=1.05*spot(M,1110,600,120,170)+.5*spot(M,1085,760,210,230)+.55*spot(M,527,660,115,110)+.22*spot(M,980,930,260,120)+.16*spot(M,480,850,260,130)
        d=d+b**1.05*warm[...,None]*np.float32([.90,.585,.27])
        d=d*(1-hot[...,None])+hot[...,None]*np.clip(b**.9*np.float32([1.1,.86,.52])+np.float32([.02,0,0]),0,1)
    else:
        d=b**1.22*np.float32([.41,.43,.53]);d+=.012*np.float32([.5,.7,1.])
        fire=.20*ss(420,900,(yy-M[1,2])/M[1,1])*ss(250,620,(xx-M[0,2])/M[0,0])+.10*spot(M,800,800,330,260);d=d+b**1.1*fire[...,None]*np.float32([.95,.50,.22])
    return (d*255).clip(0,255)
def day(name,c):
    b=c/255;L=b.mean(2,keepdims=True)
    # open daylight: lighter, warm in the light and a little blue in the shade
    d=1-(1-b)**1.18;d*=np.float32([1.05,1.01,.95]);d+=(1-ss(.1,.45,L))*np.float32([.0,.008,.02]);return (d*255).clip(0,255)
def foot(al):      # the lowest opaque row of each column
    on=al>.6;low=np.where(on.any(0),H-1-np.argmax(on[::-1],0),-1);return low
def ground(name,time,al):
    p=np.asarray(Image.open(R+LAND[time]).convert('RGB')).astype('f4');low=foot(al);xs=np.nonzero(low>0)[0];base=np.interp(np.arange(W),xs,low[xs]).astype('f4');base=np.maximum(cv2.GaussianBlur(base[None],(0,0),18)[0],cv2.GaussianBlur(base[None],(0,0),5)[0])
    x0,x1=xs[0],xs[-1];up=34          # the path below goes on up to the wall
    X=xx/Z+BOX[0];shift=(92 if time=='day' else 60)*ss(655,725,X);crop=cv2.remap(p,X-shift,yy/Z+BOX[1]+up,cv2.INTER_CUBIC)   # to the right lie the barrels of the shop: the grass beside them is taken
    rel=yy-base[None];n=cv2.resize(np.random.default_rng(3).random((H//14+2,W//14+2)).astype('f4'),(W,H),interpolation=cv2.INTER_CUBIC)
    m=ss(-60,-22,rel)*(1-ss(10,46,rel+22*(n-.5)))*ss(x0-54,x0+34,xx+44*(n-.5))*(1-ss(x1-34,x1+30,xx+40*(n-.5)))*ss(-58,-20,rel-22*(1-ss(x0,x0+90,xx)*(1-ss(x1-90,x1,xx))))
    sh=np.zeros((H,W),'f4');body=(al*(rel>-46)).astype('f4');T=lambda dx,dy,s,src=body:bl(cv2.warpAffine(src,np.float32([[1,0,dx],[0,1,dy]]),(W,H)),s)
    near=T(-2,5,3.2);far=T(-16,16,13)
    k=(.72,.46) if time=='day' else (.78,.55);sh=1-(1-near*k[0])*(1-far*k[1]);return crop,m.clip(0,1),sh
def tufts(time,al,seed,count):
    p=np.asarray(Image.open(R+LAND[time]).convert('RGB')).astype('f4');G=np.random.default_rng(seed);out=np.zeros((H,W,3),'f4');A=np.zeros((H,W),'f4');low=foot(al);xs=np.nonzero(low>0)[0]
    D=[(470,755,508,777),(566,779,632,803),(646,772,700,796)] if time=='day' else [(560,742,610,772),(498,772,566,802),(700,745,750,775),(470,790,540,815)]
    for i in range(count):
        x0,y0,x1,y1=D[i%len(D)];c=cv2.resize(p[y0:y1,x0:x1],None,fx=Z,fy=Z,interpolation=cv2.INTER_CUBIC);f=c/255;h,w=c.shape[:2]
        if time=='day':g=ss(.035,.085,f[...,1]-.5*(f[...,0]+f[...,2]))*ss(.2,.3,f[...,1])
        else:g=ss(.01,.05,f[...,1]-f[...,0]*.97)*ss(.07,.16,f[...,1])
        v,u=np.mgrid[:h,:w];e=ss(0,.22,u/w)*ss(0,.22,1-u/w)*ss(0,.35,1-v/h)*ss(0,.12,v/h);g=bl(ss(.25,.8,bl(g.astype('f4'),1.2)),.8)*e;g=g.astype('f4')
        if G.random()<.5:c=c[:,::-1];g=g[:,::-1]
        cx=int(G.choice(xs));cy=int(low[cx]+G.integers(3,11));X,Y=cx-w//2,cy-int(h*.62)
        a0,b0=max(0,X),max(0,Y);a1,b1=min(W,X+w),min(H,Y+h)
        if a1<=a0 or b1<=b0:continue
        q=g[b0-Y:b1-Y,a0-X:a1-X,None];out[b0:b1,a0:a1]=out[b0:b1,a0:a1]*(1-q)+c[b0-Y:b1-Y,a0-X:a1-X]*q;A[b0:b1,a0:a1]=1-(1-A[b0:b1,a0:a1])*(1-q[...,0])
    return out,A
def over(C,A,c,a):   # c with alpha a over premultiplied C,A
    a=a[...,None] if a.ndim==2 else a;return C*(1-a)+c*a,A*(1-a[...,0])+a[...,0]
def layer(name,time,doors=None):
    c,al,M=house(name);col=day(name,c) if time=='day' else night(name,c,M);g,m,sh=ground(name,time,al)
    C=np.zeros((H,W,3),'f4');A=np.zeros((H,W),'f4');C,A=over(C,A,g,m);C,A=over(C,A,np.float32([10,12,8]) if time=='day' else np.float32([3,4,8]),sh*(1-.0*m));C,A=over(C,A,col,al)
    if time=='night' and name=='hut':      # the window, the lantern and the door light the ground before them
        pool=(.34*spot(M,1090,1010,230,80)+.20*spot(M,600,1010,230,75))*ss(-4,14,yy-np.interp(np.arange(W),np.nonzero(foot(al)>0)[0],foot(al)[foot(al)>0])[None]);C,A=over(C,A,np.float32([168,98,40]),pool.astype('f4'))
    t,ta=tufts(time,al,(7 if name=='hut' else 11),8 if time=='day' else 7);keep=1-(spot(M,985,955,120,60) if name=='hut' else spot(M,900,900,150,80))*.95;C=C*(1-(ta*keep)[...,None])+t*keep[...,None];A=1-(1-A)*(1-ta*keep)
    return C,A,al,M
WIDE=(1306,136,.93)
def wide(C,A):
    p=np.asarray(Image.open(R+'day/wide-0.webp').convert('RGB')).astype('f4');x,y,k=WIDE;q=cv2.resize(p[y-60:y+420,x-90:x+500],None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC);S=(q.shape[1],q.shape[0]);M=np.float32([[k,0,180],[0,k,120]]);c=cv2.warpAffine(C,M,S,flags=cv2.INTER_AREA);a=cv2.warpAffine(A,M,S,flags=cv2.INTER_AREA);return (q*(1-a[...,None])+c).clip(0,255).astype('u1')
def show(time,C,A,view='tall'):
    p=np.asarray(Image.open(R+LAND[time]).convert('RGB')).astype('f4');x0,y0,x1,y1=BOX;c=cv2.resize(p[y0-60:y1+60,x0-90:x1+90],None,fx=Z,fy=Z,interpolation=cv2.INTER_CUBIC);a,b=90*Z,60*Z;s=c[b:b+H,a:a+W];c[b:b+H,a:a+W]=s*(1-A[...,None])+C;return c.clip(0,255).astype('u1')
if __name__=='__main__':
    os.makedirs('work/out',exist_ok=True);rows=[];ws=[]
    for time in ('day','night'):
        r=[]
        for name in ('tent','hut'):
            C,A,al,M=layer(name,time);np.savez_compressed(f'work/out/{name}-{time}.npz',C=C,A=A,al=al,M=M);r.append(show(time,C,A));ws+=[wide(C,A)] if time=='day' else []
        rows.append(np.hstack(r))
    Image.fromarray(np.vstack(rows)).save('nighty/g1.png');Image.fromarray(np.hstack(ws)).save('nighty/g2.png')
    d,n=rows;Image.fromarray(np.vstack([d[560:900,120:1224],d[560:900,1400:2504],n[560:900,120:1224],n[560:900,1400:2504]])).save('nighty/g3.png')
