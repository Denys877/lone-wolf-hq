# From the cleaned paintings to the files of the game (assets/scenes/day).
import sys;ONLY=sys.argv[1:];sys.argv=['x'];sys.path.insert(0,'court')
import numpy as np,cv2,os
from PIL import Image
R='empire/release/clan-empire-preview/assets/scenes/';D=R+'day/';os.makedirs(D+'glow',exist_ok=True)
def ss(a,b,x):q=np.clip((x-a)/(b-a),0,1);return q*q*(3-2*q)
rd=lambda p:np.asarray(Image.open(p).convert('RGB'))
def save(a,n,q,**k):Image.fromarray(np.clip(a,0,255).astype('u1')).save(D+n,quality=q,method=6,**k);print(n,a.shape[1],a.shape[0],os.path.getsize(D+n)//1024,'KB')
over=rd('day/t-over.png');T=[np.vstack([over[400:],rd(p)[:1510]]) for p in ('day/t0.png','day/t1.png','day/t-clean1.png','day/t3n.png')];Wd=[rd(f'day/w-{i}.png') for i in range(3)]+[rd('day/w-3n.png')]
want=lambda n:not ONLY or n in ONLY
if want('art'):
    for i in range(4):save(T[i],f'tall-{i}.webp',(75,75,75,71)[i],use_sharp_yuv=True);save(Wd[i],f'wide-{i}.webp',72,use_sharp_yuv=True)
    save(over[:400],'tall-over.webp',80)
def sky(a,top):   # 1 = open sky
    f=a.astype('f4');b=ss(6,30,f[...,2]-f[...,1]+.25*(f[...,2]-f[...,0]))*ss(120,160,f[...,2]);w=ss(185,212,f.min(2));k=np.maximum(b,w);k=cv2.morphologyEx(k,cv2.MORPH_CLOSE,np.ones((5,5)));k=cv2.erode(k,np.ones((3,3)));k[top:]=0
    n,l,st,_=cv2.connectedComponentsWithStats((k>.5).astype('u1'));big=np.isin(l,[i for i in range(1,n) if st[i,4]>900]);k=k*cv2.GaussianBlur(big.astype('f4'),(0,0),1);return cv2.GaussianBlur(k,(0,0),.8)
SK={'tall':(608,0,1000,400),'wide':(1560,0,1910,240)}
if want('sky'):
    for v,P in (('tall',T),('wide',Wd)):
        x0,y0,x1,y1=SK[v];c=[]
        for a in P:m=sky(a,y1+20)[y0:y1,x0:x1];c.append(np.dstack([np.full(m.shape+(3,),255,'f4'),m*255]))
        save(np.hstack(c),f'sky-{v}.webp',50,alpha_quality=60)
# the pit without its flame, for the flame that moves
FB={'tall':(464,848,656,1072),'wide':(1453,515,1634.5,726.7)}
def noflame(a,box):
    from clean import lama,dil
    x0,y0,x1,y1=[int(round(v)) for v in box];p=110;c=a[y0-p:min(a.shape[0],y1+p),x0-p:x1+p].copy();f=c.astype('f4');m=(ss(150,185,f[...,0])*ss(55,90,f[...,0]-f[...,2])*ss(1.25,1.45,f[...,0]/np.maximum(f[...,1],1))+ss(200,225,f[...,0])*ss(60,95,f[...,0]-f[...,2]))>.35
    z=np.zeros(m.shape,bool);h,w=y1-y0,x1-x0;z[p+int(h*.10):p+int(h*.885),p+int(w*.03):p+int(w*.97)]=1;m=(m&z).astype('u1');m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((2,2),'u1'))
    q=np.zeros_like(m);cv2.fillPoly(q,[np.int32([(p+u*w,p+v*h) for u,v in ((.20,.80),(.22,.70),(.24,.62),(.30,.50),(.30,.38),(.40,.32),(.52,.34),(.60,.50),(.66,.60),(.72,.66),(.74,.78),(.60,.80),(.50,.775),(.40,.80))])],1);m=np.maximum(m,q)
    low=np.zeros(m.shape,bool);low[p+int(h*.79):]=1;hot=dil(m,2);hot[low]=m[low];g=lama(c,hot);return c,g,hot,p
if want('fire'):
    sheet=[np.asarray(Image.open(R+'fire.webp').convert('RGBA'))[:,:192]];show=[]
    for v,a in (('tall',T[2]),('wide',Wd[2])):
        c,g,hot,p=noflame(a,FB[v]);x0,y0,x1,y1=FB[v];w,h=x1-x0,y1-y0;M=np.float32([[w/192,0,p+(x0-round(x0))],[0,h/224,p+(y0-round(y0))]]);cell=cv2.warpAffine(g,M,(192,224),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP);sheet.append(np.dstack([cell,np.full((224,192),255,'u1')]));show+=[cv2.warpAffine(c,M,(192,224),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP),cell]
    s=np.hstack(sheet);Image.fromarray(s).save(D+'fire.webp',quality=88,method=6,alpha_quality=90);print('fire',s.shape,os.path.getsize(D+'fire.webp')//1024)
    f=s[:,:192].astype('f4');fl=[(x*(1-f[...,3:]/255)+f[...,:3]*f[...,3:]/255).astype('u1') for x in (show[1],show[3])];Image.fromarray(np.hstack([show[0],show[1],fl[0],show[2],show[3],fl[1]])).resize((1440,280),3).save('day/g1.png')
U=lambda pts:[(x*1.5,y*1.5) for x,y in pts]
HALL=[(876,188),(880,178),(925,124),(953,111),(957,87),(964,84),(966,48),(975,48),(1004,64),(1000,76),(976,76),(981,99),(1040,60),(1041,44),(1052,38),(1064,50),(1086,48),(1088,62),(1074,74),(1146,168),(1141,180),(1131,177),(1131,220),(1182,222),(1182,252),(1162,254),(1164,293),(1150,299),(1050,299),(1038,287),(928,262),(928,215)]
HOUSE=[(876,188),(880,178),(925,124),(953,111),(957,87),(981,86),(981,99),(1040,60),(1041,44),(1052,38),(1064,50),(1086,48),(1088,62),(1074,74),(1146,168),(1141,180),(1131,177),(1131,218),(1178,222),(1178,250),(1162,254),(1164,293),(1150,299),(1050,299),(1038,287),(928,262),(928,215),(903,193)]
CLAN=[(1176,121),(1179,133),(1193,132),(1196,150),(1199,252),(1211,238),(1222,254),(1234,241),(1245,252),(1254,228),(1268,234),(1267,119),(1284,112),(1284,98),(1266,101),(1232,107),(1231,86),(1215,86),(1217,111)]
POST=[(690,65),(716,64),(725,29),(749,29),(752,72),(776,76),(852,88),(864,91),(864,101),(852,103),(846,188),(832,176),(800,182),(764,162),(763,112),(753,112),(752,184),(738,184),(738,140),(718,140),(702,230),(662,402),(640,402),(690,130)]
BOARD=[(698,206),(718,199),(735,212),(803,217),(808,206),(828,222),(828,395),(703,395)]
TENT=[(1974,237),(1985,246),(2013,285),(2100,352),(2214,411),(2225,435),(2317,578),(2160,603),(2052,600),(2042,632),(1985,640),(1915,628),(1905,598),(1850,605),(1832,570),(1740,558),(1746,525),(1818,423),(1806,408),(1824,387),(1882,360),(1932,304)]
def mask(shape,*polys):
    m=np.zeros(shape,'u1')
    for p in polys:cv2.fillPoly(m,[np.int32(p)],1)
    return m
def onto(shape,png,x,y,k=1.):
    a=np.asarray(Image.open(png))[...,3];a=cv2.resize(a,None,fx=k,fy=k,interpolation=cv2.INTER_AREA);m=np.zeros(shape,'f4');h,w=a.shape;h=min(h,shape[0]-y);w=min(w,shape[1]-x);m[y:y+h,x:x+w]=a[:h,:w];return (m>128).astype('u1')
tk=np.load('day/tmask.npz');up=lambda m:np.vstack([np.zeros((26,1024),'u1'),m[:1510]])
Ts=up(tk['keep']);hallT=up(tk['P']);hutT=onto((1536,1024),'day/hut0.png',381,408);casT=onto((1536,1024),'day/castle-n.png',279,180)
Ws=mask((1000,3000),U(CLAN),U(POST),U(BOARD),TENT);hallW=mask((1000,3000),U(HALL),U([(752,168),(930,183),(930,292),(905,292),(862,287),(850,252),(752,238)]),U([(1126,163),(1230,140),(1300,136),(1312,170),(1205,286),(1164,292)]));hutW=onto((1000,3000),'day/hut0.png',1358,138,.94);casW=onto((1000,3000),'day/castle-n.png',1281,28,.79)
WB={'tall':(0,152,1024,680),'wide':(600,0,2640,460)};nw=np.asarray(Image.open('nighty/wind-n.png').convert('RGB')).astype('f4')/255
def leaves(a,static,y1,y2,lim):
    f=a.astype('f4');L=ss(4,16,f[...,1]-f[...,2])*ss(26,12,f[...,0]-f[...,1])*ss(250,225,f.min(2));L=(cv2.GaussianBlur(L,(0,0),5)>.42).astype('u1');L=cv2.morphologyEx(L,cv2.MORPH_CLOSE,np.ones((15,15)));L[lim:]=0
    n,l,st,_=cv2.connectedComponentsWithStats(L);L=np.isin(l,[i for i in range(1,n) if st[i,4]>1500]).astype('u1');L=cv2.dilate(L,np.ones((9,9)))
    d=cv2.distanceTransform(1-static,cv2.DIST_L2,5);H,W=L.shape;yy,xx=np.mgrid[:H,:W];return cv2.GaussianBlur(L.astype('f4'),(0,0),5)*ss(7,34,d)*ss(y2,y1,yy)*ss(6,26,np.minimum(xx,W-1-xx))*ss(-1,18,yy)
def ramp(shape,p,y0,y1,x0=None):m=cv2.GaussianBlur(mask(shape,p).astype('f4'),(0,0),1.5);return m*np.clip((np.mgrid[:shape[0],:1][0]-y0)/(y1-y0),0,1)
if want('wind'):
    cells={'tall':[],'wide':[]}
    for i in range(4):
        st=np.maximum(Ts,(0*Ts,hutT,hallT,casT)[i]);r=leaves(T[i],st,420,620,640)[152:680];n_=cv2.resize(nw[:,512*i:512*i+512],(1024,528),interpolation=cv2.INTER_LINEAR);b=n_[...,2]
        if i==1:b=np.vstack([b[32:],np.zeros((32,1024),'f4')])
        cells['tall'].append(cv2.resize(np.dstack([r,n_[...,1],b]).astype('f4'),(512,264),interpolation=cv2.INTER_AREA))
        S=(1000,3000);st=np.maximum(Ws,(0*Ws,hutW,hallW,casW)[i]);r=leaves(Wd[i],st,250,440,460);g=ramp(S,U([(764,104),(850,112),(846,188),(832,176),(800,182),(764,162)]),170,285)+ramp(S,U([(1193,132),(1267,119),(1268,234),(1254,228),(1245,252),(1222,254),(1199,252)]),195,375)
        # smoke, pennants and the banner of the gate come from the tall picture at the size they have here
        full=np.zeros((1536,1024,2),'f4');full[152:680]=np.dstack([n_[...,1]*(np.abs(np.arange(1024)-(620 if i==2 else 630))<60),b]);k,tx,ty=((1,0,0),(.94,1358-.94*381,138-.94*408),(.94,0,0),(.79,1283-.79*281,1-.79*146))[i]
        if i==2:k=.94;tx=966*1.5-.94*486;ty=48*1.5-.94*340
        q=cv2.warpAffine(full,np.float32([[k,0,tx],[0,k,ty]]),(3000,1000));g=np.maximum(g,q[...,0]);x0,y0,x1,y1=WB['wide'];cells['wide'].append(cv2.resize(np.dstack([r,g,q[...,1]]).astype('f4')[y0:y1,x0:x1],(1020,230),interpolation=cv2.INTER_AREA))
    for v in cells:
        s=np.hstack(cells[v])
        if v=='wide':s=np.vstack([np.hstack(cells[v][:2]),np.hstack(cells[v][2:])])
        save(s*255,f'wind-{v}.webp',82)
    o=Image.new('RGB',(1560,1000))
    for i in range(4):
        x0,y0,x1,y1=WB['tall'];a=T[i][y0:y1,x0:x1]*.45+cv2.resize(cells['tall'][i],(1024,528))*140;o.paste(Image.fromarray(a.clip(0,255).astype('u1')).resize((512,264)),((i%3)*520,(i//3)*270))
        x0,y0,x1,y1=WB['wide'];a=Wd[i][y0:y1,x0:x1]*.45+cv2.resize(cells['wide'][i],(2040,460))*140;o.paste(Image.fromarray(a.clip(0,255).astype('u1')).resize((776,175)),((i%2)*780,560+(i//2)*180))
    o.save('day/g1.png')
OUT={'guide':U([(758,75),(776,76),(852,88),(864,91),(864,101),(852,103),(846,188),(832,176),(800,182),(764,162),(763,112),(756,104)]),
 'map':U([(700,207),(704,204),(706,196),(718,198),(720,208),(735,212),(803,217),(806,205),(818,206),(822,216),(829,220),(826,276),(703,276)]),
 'quests':U([(703,279),(827,279),(832,322),(829,332),(828,394),(813,394),(808,331),(726,331),(727,394),(704,394),(703,330),(694,324),(700,312)]),
 'daily':[(1540,530),(1800,552),(1825,570),(1830,606),(1817,640),(1790,642),(1560,614),(1520,606),(1507,582),(1512,548)],
 'fire':[(1430,712),(1436,700),(1470,682),(1490,676),(1497,650),(1512,640),(1518,612),(1530,597),(1542,620),(1556,650),(1572,672),(1600,684),(1628,700),(1641,722),(1632,742),(1600,752),(1555,757),(1490,752),(1450,742)],
 'craft':[(1670,659),(1725,654),(1839,658),(1843,670),(1808,690),(1805,711),(1824,718),(1826,732),(1850,734),(1836,800),(1848,858),(1780,866),(1725,876),(1690,846),(1640,838),(1577,838),(1636,811),(1657,739),(1698,728),(1719,704),(1715,687),(1680,676)],
 'shop':TENT,'clan':U(CLAN)}
def glow(m,name,smooth=2.):
    m=(cv2.GaussianBlur(cv2.resize(m.astype('f4'),None,fx=2,fy=2),(0,0),smooth)>.5).astype('u1');ys,xs=np.nonzero(m);p=24;k=32
    b=[int((xs.min()-p)//k*k),int((ys.min()-p)//k*k),int(-(-(xs.max()+p)//k)*k),int(-(-(ys.max()+p)//k)*k)];b[1]=max(0,b[1]);b[0]=max(0,b[0]);c=m[b[1]:b[3],b[0]:b[2]];c=cv2.copyMakeBorder(c,0,b[3]-b[1]-c.shape[0],0,b[2]-b[0]-c.shape[1],cv2.BORDER_CONSTANT,value=0)
    d=cv2.distanceTransform(1-c,cv2.DIST_L2,5)+cv2.distanceTransform(c,cv2.DIST_L2,5);a=np.maximum(np.maximum(np.exp(-(d/2.6)**2),.42*np.exp(-d/11)),.13*c);col=np.float32([255,214,130])*(1-np.exp(-(d/2.6)**2))[...,None]+np.float32([255,232,170])*np.exp(-(d/2.6)**2)[...,None]
    Image.fromarray(np.dstack([col,a*255]).clip(0,255).astype('u1')).save(D+'glow/'+name+'.webp',quality=70,method=6,alpha_quality=70);return [v//2 for v in b]
if want('glow'):
    S=(1000,3000);B={}
    for n,p in OUT.items():B[n]=glow(mask(S,p),n)
    B['lair-0']=B['lair-1']=glow(hutW*(1-Ws),'lair-1',5);B['lair-2']=glow(mask(S,U(HOUSE)),'lair-2');c=cv2.morphologyEx(casW,cv2.MORPH_OPEN,np.ones((9,9),'u1'));B['lair-3']=glow(c*(1-Ws),'lair-3',5)
    nk=np.load('nighty/nmask.npz')['keep'];D0=D;D=R;B['night lair-3']=glow(cv2.morphologyEx(casT,cv2.MORPH_OPEN,np.ones((9,9),'u1'))*(1-nk),'lair-3',5);D=D0
    print(B);print({f:os.path.getsize(D+'glow/'+f)//1024 for f in sorted(os.listdir(D+'glow'))})
