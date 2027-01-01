"""Archival first-pass forest-wing generator (1088 x 1536, mirror-based).
Do not overwrite the shipped 1408 x 1536 hand-retouched desktop wings with its output.
The final wings use 384px artistically retouched, feathered overlaps (see SIZES.md).
"""
import cv2,numpy as np,random,sys
from PIL import Image,ImageFilter,ImageDraw
SC='empire/release/clan-empire-preview/assets/scenes/';W=1024;H=1536;OV=64
def blur(a,r):return cv2.GaussianBlur(a.astype("f4"),(0,0),r,borderType=cv2.BORDER_REFLECT)
def ramp(x,a,b):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
T={}
def tree(n):
    if n not in T:
        m=Image.open(f'cast/wing/{n}m.png').convert('RGBA');f=Image.open(f'cast/wing/{n}f.png').convert('RGBA');b=m.getbbox();T[n]=(m.crop(b),f.crop(b))
    return T[n]
YY,XX=np.mgrid[0:H,0:W+OV].astype('f4')
D=[2,13,2,1]
def roof(S,k):
    # The painted top may stand a little before the edge; the roof is turned over there, the counter at the edge.
    d=D[k];yy,xx=np.mgrid[0:H,0:W].astype('f4');pk=[523,541,530,513][k]
    return cv2.remap(S,W-1-xx-2*d*(1-ramp(yy,pk+30,pk+130)),yy,cv2.INTER_LINEAR)
def wing(k,side,S,P,P0):
    """The wing as if it stood on the right: x grows outward from the seam, OV pixels reach into the painting."""
    rnd=random.Random(17+side)
    p,p0=(P,P0) if side else (P[:,::-1],P0[:,::-1])   # the clean painting turned over at the seam
    c=np.zeros((H,W+OV,3),'f4');c[:,OV:]=p;c[:,:OV]=S[:,:OV][:,::-1] if side else S[:,-OV:]
    x=XX-OV
    # The sky of the field camp far from the seam: no towers behind the wood.
    i=np.abs((np.arange(W)+(60 if side else 420))%1400-700);far=np.zeros_like(c);far[:,OV:]=P0[:,i];far[:,:OV]=c[:,:OV]
    t=(ramp(x,20,300 if side else 160)*(1-ramp(YY,560,640)))[...,None];c=c*(1-t)+far*t
    # Light of the ground is levelled and falls off with the distance from the fire.
    lum=c.mean(2);low=blur(lum,55)+3;edge=low[:,OV:OV+30].mean(1)[:,None]
    want=edge*(.62+.38*np.exp(-np.maximum(x,0)/420))+2
    g=ramp(YY,850,930);gain=np.clip(want/low,.25,2.2);gain=1+(gain-1)*ramp(x,0,160)*g
    c=c*gain[...,None]
    cool=(ramp(x,60,760)*g)[...,None];grey=c.mean(2)[...,None]*np.float32([.72,.98,1.12]);c=c*(1-.62*cool)+grey*.62*cool
    # Darkness between the trunks.
    band=(ramp(YY,470,620)*(1-ramp(YY+26*np.sin(x/61)+14*np.sin(x/23+2),840,915))*ramp(x,10,240 if side else 110))[...,None]
    deep=np.float32([9,15,27])*(1+.5*np.exp(-((YY-560)/90)**2))[...,None];c=c*(1-band)+deep*band
    if side==0:                               # no second top of the tent in the land behind it
        e=(ramp(x,0,10)*(1-ramp(x,150,230))*ramp(YY,470,520)*(1-ramp(YY,760,840)))[...,None];c=c*(1-e)+deep*e
    over=np.zeros((H,W+OV),'f4')              # what covers the painting inside the overlap
    fx,fy=-(550 if side else 474),1000
    def put(n,X,base,h,haze=0,front=False,mir=False,dim=1.):
        nonlocal c
        m,f=tree(n);w=max(2,round(m.width*h/m.height*(1.12 if mir else .94)));q=[i.resize((w,round(h)),Image.LANCZOS) for i in (m,f)]
        # The fire stands on the seam's side: lit from the left here, the renders are lit from the right.
        q=[i.transpose(0) for i in q]
        l=int(X+OV-w/2);tp=int(base-h);x0,x1,y0,y1=max(l,0),min(l+w,W+OV),max(tp,0),min(tp+int(round(h)),H)
        if x1<=x0 or y1<=y0:return
        M,F=[np.asarray(i).astype('f4')[y0-tp:y1-tp,x0-l:x1-l] for i in q];a=M[...,3:]/255
        yy,xx=YY[y0:y1,x0:x1],XX[y0:y1,x0:x1]-OV
        d=np.hypot(xx-fx,(yy-fy)*1.15);warm=(1.25*np.exp(-np.maximum(d-420,0)/300))[...,None]
        col=(M[...,:3]*np.float32([1.12,1.0,1.3])*1.35+F[...,:3]*warm*np.float32([1,.86,.7]))*dim
        g1=col.mean(2,keepdims=True);col=col*.6+g1*np.float32([.8,1.0,1.18])*.4
        col=col*((.75 if side else .4)+(.25 if side else .6)*ramp(xx,0,360 if side else 160))[...,None]
        hz=np.float32([20,38,72])*(1+.25*ramp(yy,250,620))[...,None];col=col*(1-haze)+hz*haze
        if front is False:a=a*(XX[y0:y1,x0:x1]>=OV)[...,None]*np.maximum(ramp(xx,4,230 if side else 80),ramp(yy,860,900))[...,None]
        c[y0:y1,x0:x1]=c[y0:y1,x0:x1]*(1-a)+col*a
        if front:over[y0:y1,x0:x1]=np.maximum(over[y0:y1,x0:x1],a[...,0])
    def shade(X,base,rx,ry,p):
        nonlocal c
        e=np.exp(-(((XX-OV-X)/rx)**2+((YY-base)/ry)**2));c=c*(1-p*e*(XX>=OV))[...,None]
    conif=['a1','a2','a3','b2'];leaf=['b1','c1','c3','b3']
    X=18
    while X<W+80:put(rnd.choice(conif),X,rnd.uniform(655,690),rnd.uniform(250,360)*(.9+.0003*X),haze=rnd.uniform(.5,.62));X+=rnd.uniform(34,62)
    X=30
    while X<W+100:put(rnd.choice(conif+['b1']),X,rnd.uniform(735,775),rnd.uniform(340,470)*(.92+.0003*X),haze=rnd.uniform(.22,.34),mir=rnd.random()<.5);X+=rnd.uniform(62,112)
    near=[]
    X=95 if side else 300
    while X<W+120:near.append((X,rnd.uniform(842,890)));X+=rnd.uniform(130,215)
    for i,(X,b) in enumerate(near):shade(X,b,120,20,.55);put(rnd.choice(conif+leaf[:3]) if i%4 else 'b1',X,b,rnd.uniform(520,680)*(.95+.00025*X),haze=.06,mir=rnd.random()<.5)
    if side==0:
        # The tent goes on: its painted half is turned over the middle pole.
        pk=[523,541,530,513][k];q=2*D[k];poly=[(0,pk-14+q),(max(14-q,4),pk+6+q//2),(76-q,pk+88),(182-q,pk+158),(186,700),(150,712),(222,845),(170,862),(158,915),(100,948),(0,965)]
        m=Image.new('L',(W+OV,H));ImageDraw.Draw(m).polygon([(x+OV,y) for x,y in poly],fill=255);m=np.asarray(m.filter(ImageFilter.GaussianBlur(2.2))).astype('f4')[...,None]/255
        t2=np.zeros_like(c);t2[:,OV:]=roof(S,k);t2*=(1-.28*ramp(x,0,220))[...,None];m=m*(XX>=OV)[...,None];c=c*(1-m)+t2*m
    # Undergrowth at the edge of the wood.
    X=60 if side else 285
    while X<W+60:
        b=rnd.uniform(885,935);shade(X,b,95,18,.6);put(rnd.choice(['d1','d2','d2']),X,b,rnd.uniform(95,170),haze=.03,mir=rnd.random()<.5);X+=rnd.uniform(85,170)
    if side:
        # A bush at the foot of the leaning post and a crown over the end of its beam.
        put('c3',-78,905,640,front=False);put('d1',-26+0,926,250,front=True);put('d2',52,948,150,front=True)
    else:put('d1',188,962,170,dim=.8);put('d2',268,950,120)
    # Big dark trees close to the viewer frame the outer end.
    for n,X,b,h in ([('c1',930,1190,900),('d1',760,1215,250),('d2',560,1330,170)] if side else [('b1',960,1180,1010),('d1',740,1230,230),('d2',880,1360,210)]):shade(X,b,190,36,.65);put(n,X,b,h,dim=.72)
    v=(1-.3*ramp(x,560,1024))[...,None]*(1-.35*ramp(YY,1330,1536)*ramp(x,100,500))[...,None];c=c*v
    a=np.where(XX>=OV,255.,np.maximum(over,ramp(x,-18,-5))*255)*(1-ramp(x,W-110,W-4))
    r=np.dstack([c.clip(0,255),a]);return r if side==0 else r[:,::-1]
def main(ks):
    P0=[np.asarray(Image.open(f'wing/p{q}0.png').convert('RGB')).astype('f4') for q in 'll']
    for k in ks:
        S=np.asarray(Image.open(SC+f'camp-{k}.webp').convert('RGB')).astype('f4');o=np.zeros((H,3*W,3),'f4');o[:,W:2*W]=S
        for side in (0,1):
            P=np.asarray(Image.open(f'wing/p{"rl"[side]}{k}.png').convert('RGB')).astype('f4')
            # The plate is turned over at the seam, so nothing jumps there.
            q=wing(k,side,S,P,P0[side])
            Image.fromarray(q.astype('u1'),'RGBA').save(f'wing/w{k}{side}.png')
            z=np.s_[:,2*W-OV:] if side==0 else np.s_[:,:W+OV];a=q[...,3:]/255;o[z]=o[z]*(1-a)+q[...,:3]*a
        Image.fromarray(o.clip(0,255).astype('u1')).save(f'wing/full{k}.png')
main([int(x) for x in sys.argv[1:]])
