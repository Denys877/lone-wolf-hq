# The whole yard: the middle of the concept, the side lands with the old layout, one forest and one light around them.
import numpy as np,cv2,sys,os,time
from PIL import Image
n=sys.argv[1];W,H=3138,1560;OX,OY,K=700,257,1.2;rng=np.random.default_rng(11)
P=lambda x,y:(OX+x*K,OY+y*K)
def G(a,s):return cv2.GaussianBlur(a.astype('f4'),(0,0),s,borderType=cv2.BORDER_REFLECT)
def noise(s,seed):
    a=np.random.default_rng(seed).random((int(H/s)+4,int(W/s)+4)).astype('f4');a=cv2.resize(a,(W+int(3*s),H+int(3*s)),interpolation=cv2.INTER_CUBIC)[int(s):H+int(s),int(s):W+int(s)];return a-.5
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
Y,X=np.mgrid[0:H,0:W].astype('f4')
N1,N2,N3=noise(90,1),noise(26,2),noise(9,3)
q=lambda k:np.load(f'court/q-{k}.npy').astype('f4')
def spread(a,seed):                            # a big field from one quilt: turned copies never stand side by side at the same place
    h,w=a.shape[:2];o=np.zeros((H,W,3),'f4');y=0
    o[:]=np.tile(np.hstack([a,a[:,::-1]]),(H//h+1,W//(2*w)+1,1))[:H,:W];return o
clean=np.asarray(Image.open(f'court/clean-{n}.png').convert('RGB').resize((1738,1303),Image.LANCZOS)).astype('f4')
if os.path.exists(f'court/{n}2.png'):         # sharper where the concept itself is seen
    hd=np.asarray(Image.open(f'court/{n}2.png').convert('RGB').resize((1738,1303),Image.LANCZOS)).astype('f4');lo=np.asarray(Image.open(f'court/{n}.jpg').convert('RGB').resize((1738,1303),Image.LANCZOS)).astype('f4')
    own=(np.abs(np.asarray(Image.open(f'court/clean-{n}.png').convert('RGB')).astype(int)-np.asarray(Image.open(f'court/{n}.jpg').convert('RGB')).astype(int)).max(2)<3).astype('u1');own=G(cv2.resize(cv2.erode(own,np.ones((3,3),'u1')),(1738,1303),interpolation=cv2.INTER_LINEAR),1.5)[...,None]
    clean=clean*(1-own)+hd*own
C=np.zeros((H,W,3),'f4');C[OY:OY+1303,OX:OX+1738]=clean
def poly(pts,blur=0,ref=True):
    m=np.zeros((H,W),'f4');cv2.fillPoly(m,[np.int32([P(*p) if ref else p for p in pts])],1.,cv2.LINE_AA);return G(m,blur) if blur else m
def rough(m,a=.55,lo=.38,hi=.62):return ss(lo,hi,m+a*N3+a*.7*N2)
# --- ground
grass=q('grass')[:H,:W];plot=spread(q('plot'),2);road=spread(q('earth' if n=='wood' else 'cobble'),3)
lum=lambda a:a@np.float32([.3,.59,.11])
gm=lambda a,m:(a*m[...,None]).sum((0,1))/m.sum()
hv=cv2.cvtColor(C.clip(0,255).astype('u1'),cv2.COLOR_RGB2HSV).astype(int);own=((hv[...,0]>26)&(hv[...,0]<52)&(hv[...,1]>90)&(hv[...,2]>34)).astype('f4')
ref=own*np.maximum.reduce([poly(a) for a in ([(130,632),(650,632),(650,662),(130,662)],[(780,632),(1310,632),(1310,662),(780,662)],[(775,350),(880,350),(880,590),(775,590)],[(1245,380),(1305,380),(1305,590),(1245,590)])])
mean=gm(C,ref);print('meadow',mean,grass.reshape(-1,3).mean(0));grass*=(mean/grass.reshape(-1,3).mean(0)).astype('f4')
# the few flowers of a small meadow are too many for a big one
pale=np.clip((lum(grass)-lum(mean)*1.75)/20,0,1)*(N1+.35*N2>-.04);grass=grass*(1-pale[...,None])+mean.astype('f4')*1.15*pale[...,None]
rm=poly([(665,500),(760,500),(760,780),(665,780)]);road*=(gm(C,rm)/road.reshape(-1,3).mean(0)).astype('f4')
pm=poly([(230,660),(580,660),(580,790),(230,790)]);plot*=(gm(C,pm)/plot.reshape(-1,3).mean(0)).astype('f4')
LX,RX=0,OX+1738
SLOT=[(314,518,139,68),(452,725,164,78),(219,901,128,71),(516,1108,192,86),(RX+247,715,158,77),(RX+396,517,141,70),(RX+491,890,144,77),(RX+211,1096,200,88),(655,538,158,64)]
def trail(pts,w):
    m=np.zeros((H,W),'f4');p=np.float32(pts);t=np.linspace(0,1,80)
    # a smooth line through the points
    from numpy import interp
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];d/=d[-1];l=np.stack([interp(t,d,p[:,0]),interp(t,d,p[:,1])],1);k=np.ones(21)/21
    e=np.pad(l,((10,10),(0,0)),mode='edge');e[:10]=2*l[0]-l[10:0:-1];e[-10:]=2*l[-1]-l[-2:-12:-1];l=np.stack([np.convolve(e[:,i],k,'valid') for i in (0,1)],1)
    cv2.polylines(m,[np.int32(l*8)],False,1.,w,cv2.LINE_AA,3);return m
paths=[trail([(314,545),(350,630),(430,700)],46),trail([(452,725),(600,770),(700,822),(800,838)],58),trail([(219,901),(300,1000),(440,1070)],46),trail([(516,1108),(660,1148),(810,1150)],60),
 trail([(655,545),(740,556),(840,545)],60),trail([(2330,838),(2450,800),(2560,745),(RX+247,715)],58),trail([(RX+247,715),(RX+330,620),(RX+396,540)],46),trail([(2345,1150),(2480,1140),(RX+211,1096)],60),trail([(RX+211,1096),(RX+360,1010),(RX+491,900)],46)]
pm=np.max([G(p,7) for p in paths],0)
base=grass.copy()
def lay(tex,m,edge=.28):                       # darker, trodden grass along the edge
    global base
    k=G(m,9);rim=np.clip(4*k*(1-k),0,1)*(1-m);base=base*(1-edge*rim[...,None]);base=base*(1-m[...,None])+tex*m[...,None]
slots=np.zeros((H,W),'f4')
for x,y,a,b in SLOT:
    d=np.hypot((X-x)/a,(Y-y)/b);slots=np.maximum(slots,1-ss(.66,1.16,d+.24*N2+.16*N1+.14*N3))
# the two kinds of edge: a path has a border, a lot fades out as on the concept
lay(road*(.9+.35*N2[...,None]),ss(.28,.72,G(pm,4)+.26*N3+.16*N2)*.95,.34);lay(plot*1.06,np.clip(slots*1.04+.5*slots*(1-slots)*N3,0,1),.12)
# --- the middle of the concept, cut along the outer side of the ring road
mid=[(0,-5),(0,150),(30,190),(52,235),(62,262),(66,300),(70,345),(54,420),(52,500),(66,560),(84,612),(84,660),(60,705),(48,765),(66,815),(92,836),(104,850),(112,950),(160,972),(150,1000),(140,1100),(1322,1100),(1316,995),(1290,972),(1340,950),(1352,850),(1374,836),(1396,765),(1390,705),(1360,655),(1352,612),(1376,560),(1388,500),(1380,440),(1374,350),(1404,310),(1412,250),(1420,200),(1448,150),(1448,-5)]
mk=ss(.25,.75,poly(mid,16)+.35*N2+.2*N3)
strip=poly([(-800,846),(2400,846),(2400,952),(-800,952)],5);gate=poly([(655,776),(777,776),(792,990),(640,990)],6)
holes={'club':[(128,165),(390,160),(392,285),(290,290),(135,262)],'hall':[(436,175),(560,150),(850,150),(950,175),(950,296),(800,318),(620,318),(445,300)],'ward':[(965,170),(1200,165),(1196,255),(1120,292),(1040,292),(975,268)],'saw':[(1230,165),(1425,150),(1425,262),(1330,262),(1238,225)],'bar':[(900,338),(1215,338),(1262,420),(1270,520),(1235,612),(890,606),(866,560),(880,420)]}
fill=np.zeros((H,W),'f4')
for k,p in holes.items():fill=np.maximum(fill,poly(p,30 if k=='bar' else 16))
# light of the concept's own meadow carried under the buildings
hv=cv2.cvtColor(C.clip(0,255).astype('u1'),cv2.COLOR_RGB2HSV).astype(int);ok=((hv[...,0]>22)&(hv[...,0]<52)&(hv[...,1]>70)&(hv[...,2]>30)).astype('f4')*(1-np.clip(fill*3,0,1))*(1-np.clip(strip*3,0,1))*(X>OX)*(X<OX+1738)*(Y>OY+150*K)
Lw=G(lum(C)*ok,48)/np.maximum(G(ok,48),1e-3);light=np.where(G(ok,48)>.02,Lw/lum(mean),1.);light=np.clip(G(light,20),.6,1.25)[...,None]
Cc=C.copy();gf=grass*light;rg=ss(.35,.65,poly([(160,350),(540,350),(540,612),(160,612)],14)+.2*N3)
el=1-ss(.86,1.02,np.hypot((X-P(342,474)[0])/(196*K),(Y-P(342,474)[1])/(146*K)));f=np.maximum(ss(.35,.65,fill+.22*N3),el)[...,None]
Cc=Cc*(1-f)+gf*f
# a worn earth apron before the doors
for (cx,cy,a,b) in ((705,316,150,26),(262,272,70,22),(1080,284,62,20),(1310,236,92,26),(1068,600,90,26)):
    x,y=P(cx,cy);d=np.hypot((X-x)/(a*K),(Y-y)/(b*K));m=(1-ss(.5,1.1,d+.5*N2+.2*N3))[...,None]*.85;Cc=Cc*(1-m)+plot*1.05*m
# the place of the fountain
m=ss(.35,.65,poly([(572,345),(824,345),(824,498),(572,498)],10)+.1*N3)[...,None];Cc=Cc*(1-m)+road*m
# under the wall: meadow, the road along it and the road through the gate
band=poly([(100,812),(1352,812),(1352,846),(100,846)],9);s=ss(.3,.7,strip+.15*N3)[...,None];Cc=Cc*(1-s)+grass*.95*s
m=ss(.3,.7,np.maximum(poly([(596,778),(650,778),(646,842),(596,842)],9),poly([(786,778),(842,778),(842,842),(790,842)],9))+.15*N3)[...,None];Cc=Cc*(1-m)+grass*m
m=ss(.35,.65,poly([(96,834),(1356,834),(1330,862),(120,862)],9)+.35*N3+.25*N2)[...,None]*.9;Cc=Cc*(1-m)+road*m
m=ss(.35,.65,np.maximum(gate,0)+.18*N3)[...,None]*ss(OY+772*K,OY+800*K,Y+10*N3)[...,None];Cc=Cc*(1-m)+road*m
out=base*(1-mk[...,None])+Cc*mk[...,None]
# --- light: open in the middle of every land, dark at the forest
edge=np.minimum(np.minimum(X,W-X)/260,1);top=ss(140,470,Y)
g=(.60+.40*ss(0,1,edge))*(.45+.55*top)*(1+.16*N1);g=np.where(mk>0,g*(1-mk)+mk*(1-.0*N1),g);out*=G(g,6)[...,None]
# --- forest
T={};
def spr(k):
    if k not in T:T[k]=np.asarray(Image.open(f'court/t/{k}.png').convert('RGBA')).astype('f4')
    return T[k]
def put(k,x,y,h,flip=False,dim=1.,haze=0.,tint=(1,1,1),shade=.55,soft=0):
    """x: middle of the foot, y: the foot, h: height in units of the scene."""
    global out
    s=spr(k);w=max(2,round(s.shape[1]*h/s.shape[0]));s=cv2.resize(s,(w,int(h)),interpolation=cv2.INTER_AREA if h<s.shape[0] else cv2.INTER_CUBIC).clip(0,255)
    if flip:s=s[:,::-1]
    if shade:
        rx,ry=w*.50,max(7,w*.13);x0,x1,y0,y1=[int(v) for v in (max(0,x-2*rx),min(W,x+2*rx),max(0,y-3*ry),min(H,y+3*ry))]
        if x1>x0 and y1>y0:d=np.hypot((X[y0:y1,x0:x1]-x-4)/rx,(Y[y0:y1,x0:x1]-y+ry*.3)/ry);out[y0:y1,x0:x1]*=(1-shade*(1-ss(.35,1.5,d)))[...,None]
    l,t=int(x-w/2),int(y-h);a0,b0,a1,b1=max(0,l),max(0,t),min(W,l+w),min(H,t+int(h))
    if a1<=a0 or b1<=b0:return
    c=s[b0-t:b1-t,a0-l:a1-l];a=c[...,3:]/255
    if soft:a=a*np.clip((y-Y[b0:b1,a0:a1])/soft,0,1)[...,None]
    col=c[...,:3]*np.float32(tint)*dim;col=col*(1-haze)+HZ[b0:b1,a0:a1]*haze
    out[b0:b1,a0:a1]=out[b0:b1,a0:a1]*(1-a)+col*a
glow=np.exp(-np.hypot((X-850)/300,(Y-270)/170)**2)[...,None]*.55;HZ=np.float32([17,22,14])+glow*np.float32([150,120,52])
# the dark between the trunks; the concept's own forest keeps its place below
cx=ss(OX-60,OX+120,X)*(1-ss(OX+1738-120,OX+1738+60,X));lim=(250+30*N1+20*N2)*(1-cx)*1.35+(OY+26+18*N2)*cx
dark=(1-ss(lim-60,lim+60,Y))[...,None];out=out*(1-dark)+HZ*(.75+.5*(Y/320).clip(0,1)[...,None])*dark
firs=['fir1','fir2','fir3','fir4','fir5','fir6'];oaks=['oak1','oak2','oak3','oak4'];bush=['bushF','bushFb','bushG','bushGb','firE','firEb'];R=np.random.default_rng(5)
def row(y,step,h,pool,dim,haze,jy=14,x0=-60,x1=W+60,cut=None,soft=0,shade=0):
    x=x0
    while x<x1:
        yy=y+R.uniform(-jy,jy);hh=h*R.uniform(.82,1.2)
        if not cut or not cut(x):put(pool[R.integers(len(pool))],x,yy,hh,R.random()<.5,dim*R.uniform(.85,1.12),haze,soft=soft,shade=shade)
        x+=step*R.uniform(.7,1.3)
mixed=firs*2+oaks
row(120,95,300,mixed,.42,.55,soft=60);row(175,105,320,mixed,.52,.38,soft=60);row(225,110,330,mixed,.64,.22,soft=50)
hallx=lambda x:1215<x<1865
row(296,112,310,mixed,.74,.12,jy=12,x0=690,x1=2450,cut=hallx,soft=90)
row(330,120,260,firs+oaks[:2],.55,.25,jy=8,x0=1230,x1=1860,soft=60)
objs=[]
for x,y,h,k in ((1232,446,84,'bushG'),(1300,440,92,'firE'),(1378,436,80,'bushGb'),(1700,438,88,'bushG'),(1776,442,98,'firEb'),(1850,448,80,'bushGb'),(1480,420,120,'firE'),(1600,424,110,'bushG')):objs.append((y,(k,x,y,h),dict(dim=.62,haze=.06)))
def o(*a,**k):objs.append((a[2],a,k))
# the edge of the wood over the side lands
for s,f in ((0,1),(W,-1)):
    for d,y,h,k in ((60,330,300,'fir1'),(190,322,270,'oak2'),(300,352,280,'fir4'),(420,338,260,'fir5'),(520,362,250,'oak1'),(640,352,270,'fir2'),(-10,430,300,'fir3'),(55,500,270,'oak3'),(-20,600,290,'fir2'),(38,690,260,'fir5'),(-16,790,280,'oak4'),(30,870,260,'fir6'),(-24,985,300,'fir1'),(60,1060,260,'oak1'),(8,1160,290,'fir4'),(104,1185,240,'fir3'),(30,1262,270,'fir2')):
        o(k,s+f*d,y+R.uniform(-8,8),h*.92,f<0,dim=R.uniform(.8,1.))
# groves between the lands and the ring road
for a in (('fir4',756,768,150),('oak1',702,742,136),('fir5',806,782,138),('bushG',640,752,62),('fir2',742,1000,250),('oak2',690,965,215),('fir3',800,1040,215),('bushF',640,985,92),('red1',842,985,78),('bushG',856,1062,70),('fir1',610,945,205),('fir5',735,1268,185),('bushG',640,1262,70),
 ('oak4',560,905,150),('red2',515,930,56),('rock7',590,1004,40),('rock4',395,935,58),('rock9',150,668,62),('bushF',115,640,84),('rock2',540,600,34),('bushGb',500,395,66),('red1b',470,420,60),('firE',835,450,110),('bushFb',560,420,90),
 ('oak3',760,452,215),('fir6',700,440,235),('fir3',640,425,215),
 ('fir2',RX+30,760,0),('oak2',2450,768,165),('fir1',2400,752,150),('fir5',2498,724,150),('fir3',2396,1038,235),('oak1',2452,1000,215),('fir4',2530,985,230),('bushF',2500,1030,90),('red2',2586,1000,60),('bushGb',2618,958,74),('rock8',2560,1052,58),('fir5',2402,1262,185),('bushGb',2470,1262,66),
 ('fir2',RX+470,1262,250),('oak3',RX+560,1235,240),('fir3',RX+400,1268,205),('fir1',RX+610,1120,240),('bushFb',RX+500,1265,92),('red1',RX+545,1062,74),('rock5',RX+440,1150,54),('rock4',RX+395,660,52),('bushG',RX+446,806,64),('fir6',2500,452,235),('oak4',2580,436,205),('fir2',2440,440,240),('bushF',2640,420,84),('red2',2560,470,56),('fir4',2350,392,210),('firEb',2690,452,110),('fir5',RX+70,600,175),('bushFb',RX+120,610,78),('rock6',RX+170,598,32)):
    if a[3]:o(*a,flip=R.random()<.5,dim=R.uniform(.86,1.04))
# small things outside the wall
for a in (('firE',500,1500,118),('bushF',610,1540,92),('rock4',330,1520,62),('bushGb',230,1540,80),('red1',420,1550,80),('fir5',120,1530,0),('rock2',720,1500,36),('bushG',770,1545,76),('rock5',2380,1508,48),('bushFb',2440,1548,96),('firEb',2540,1525,124),('red2',2620,1510,58),('rock7',2740,1512,46),('bushG',2860,1545,82),('rock4',2980,1540,58),('bushF',3080,1548,92),('bushF',60,1550,96),('bushFb',846,1556,104),('bushG',905,1566,70),('bushF',2300,1558,100),('bushGb',2232,1568,70),('bushG',560,1452,44),('red2b',1010,1470,0)):
    if a[3]:o(*a,flip=R.random()<.5)
for _,a,k in sorted(objs,key=lambda e:e[0]):put(*a,**k)
# shafts of the evening sun over the club, and the rim of the picture
shaft=np.zeros((H,W),'f4')
for x,w,a in ((760,26,.5),(840,44,.8),(925,30,.6),(990,18,.35)):
    d=(X-x)+(Y-60)*.42;shaft+=a*np.exp(-(d/w)**2)
shaft=G(shaft*ss(0,120,Y)*(1-ss(250,430,Y)),3)[...,None];out+=shaft*np.float32([70,56,26])*.55
v=np.clip(np.hypot((X-W/2)/(W*.62),(Y-H*.56)/(H*.80)),0,2);out*=(1-.34*ss(.72,1.25,v))[...,None]
out=out.clip(0,255);Image.fromarray(out.astype('u1')).save(f'court/ground-{n}.png');Image.fromarray((mk*255).astype('u1')).save('court/mk.png')
