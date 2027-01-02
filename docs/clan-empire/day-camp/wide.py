# The wide day painting (3000 x 1000) without the wolf, the backpack; then its four looks.
import sys;sys.argv=['x'];sys.path.insert(0,'court')
import numpy as np,cv2,time,torch
from PIL import Image
from clean import lama,dil
torch.set_num_threads(4)
im=np.asarray(Image.open('day/w0.png').convert('RGB')).copy();src=im.copy();H,W=im.shape[:2];t=time.time()
yy,xx=np.mgrid[:H,:W]
def ss(a,b,x):q=np.clip((x-a)/(b-a),0,1);return q*q*(3-2*q)
def poly(p,k=1):
    m=np.zeros((H,W),'u1');cv2.fillPoly(m,[np.int32([(x*k,y*k) for x,y in p])],1);return m
def go(a,m,p=150):
    ys,xs=np.nonzero(m);y0,y1,x0,x1=max(0,ys.min()-p),min(H,ys.max()+p),max(0,xs.min()-p),min(W,xs.max()+p);a=a.copy();a[y0:y1,x0:x1]=lama(a[y0:y1,x0:x1],m[y0:y1,x0:x1]);return a
WOLF=[(1257,392),(1272,416),(1300,396),(1308,430),(1322,480),(1314,494),(1347,505),(1356,535),(1358,590),(1378,610),(1390,650),(1414,680),(1416,725),(1404,755),(1385,790),(1388,830),(1412,870),(1432,897),(1370,905),(1345,880),(1335,830),(1300,830),(1292,910),(1284,910),(1265,880),(1264,910),(1198,914),(1195,880),(1170,878),(1120,830),(1085,772),(1056,772),(1058,740),(1088,670),(1108,640),(1130,570),(1116,540),(1122,508),(1165,472),(1208,458),(1213,430),(1240,408)]
BAG=[(1820,752),(1828,733),(1911,718),(1924,727),(1922,744),(1940,752),(1954,786),(1968,834),(1964,870),(1905,892),(1850,890),(1840,858),(1824,842),(1822,800),(1836,778)]
body=poly([(1088,768),(1420,753),(1420,862),(1088,886)])
im=go(im,dil(poly(BAG),7),130)
leg=im[494:590,1063:1091].copy();lm=np.zeros((H,W),'u1');im[486:582,1211:1239]=leg;lm[486:582,1213:1237]=1
m=np.clip(np.maximum(dil(poly(WOLF),10),poly([(1170,745),(1412,745),(1412,912),(1170,912)]))*(1-lm.astype(int)),0,1).astype('u1')
# the ground first, with the whole log out of the way and at half size, so that large shapes come out calm; then the log again
LOG=dil(poly([(1036,800),(1040,770),(1068,764),(1096,768),(1432,748),(1458,780),(1462,850),(1440,864),(1092,890),(1066,908),(1040,870)]),5);m2=np.clip(m+LOG,0,1).astype('u1')
y0,y1,x0,x1=340,1000,860,1660;sm=cv2.resize(im[y0:y1,x0:x1],None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA);sk=(cv2.resize(m2[y0:y1,x0:x1],None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)>0).astype('u1');big=cv2.resize(lama(sm,dil(sk,2)),(x1-x0,y1-y0),interpolation=cv2.INTER_CUBIC)
q=cv2.GaussianBlur(dil(m2,2).astype('f4'),(0,0),1.6)[y0:y1,x0:x1,None];g1=im.copy();g1[y0:y1,x0:x1]=(im[y0:y1,x0:x1]*(1-q)+big*q).clip(0,255)
im=go(im,m,190);keepl=cv2.GaussianBlur((cv2.erode(LOG,np.ones((11,11),'u1'))*(1-0)).astype('f4'),(0,0),.9)[...,None];im=(g1*(1-keepl)+im*keepl).clip(0,255).astype('u1')
z=src[505:665,1490:1880].copy();zm=np.zeros(z.shape[:2],'u1');zm[545-505:620-505,1530-1490:1785-1490]=1;zm=zm*((cv2.GaussianBlur(z,(0,0),9).astype(int).sum(2)-z.astype(int).sum(2))>26).astype('u1');z=lama(z,dil(zm,4))
M=cv2.getPerspectiveTransform(np.float32([(1535-1490,535-505),(1790-1490,551-505),(1790-1490,634-505),(1535-1490,607-505)]),np.float32([(1090,768),(1420,754),(1420,862),(1090,886)]))
bark=cv2.warpPerspective(z,M,(W,H),flags=cv2.INTER_CUBIC).astype('f4');ref=src[775:850,1408:1446].reshape(-1,3).astype('f4');now=bark[780:860,1140:1390].reshape(-1,3);bark=cv2.GaussianBlur(bark,(0,0),.7);bark=((bark-now.mean(0))/now.std(0)*ref.std(0)*.7+ref.mean(0)*np.float32([1.02,1.,.98])).clip(0,255)
t01=lambda a,b_,x:np.clip((x-a)/(b_-a),0,1)
k=body.astype('f4')*t01(1108,1122,xx)*(1-t01(1400,1416,xx));k=cv2.GaussianBlur(k,(0,0),1.1)[...,None];im=(im*(1-k)+bark*k).clip(0,255).astype('u1')
d=yy-(886-(xx-1090)*24/330);s=np.exp(-np.clip(d,0,99)/12)*(d>-3)*((xx>1072)&(xx<1445));s=cv2.GaussianBlur(s.astype('f4'),(0,0),2.2)[...,None];im=(im*(1-.62*s)).astype('u1')
# the grain of real ground, patches laid at random with soft edges
rng=np.random.default_rng(8);P0=[(1400,500),(1390,590),(1440,760),(1420,870),(1560,775)];G=np.zeros((H,W,3),'f4');N=np.zeros((H,W,1),'f4')+1e-3;h,w=84,96;win=np.outer(np.hanning(h+2)[1:-1],np.hanning(w+2)[1:-1]).astype('f4')[...,None]
hp=src.astype('f4')-cv2.GaussianBlur(src.astype('f4'),(0,0),5)
for y in range(560,930,34):
    for x in range(1000,1470,38):
        a_,b_=P0[rng.integers(5)];a_+=int(rng.integers(-12,12));b_+=int(rng.integers(-8,8));pz=hp[b_:b_+h,a_:a_+w];G[y:y+h,x:x+w][:pz.shape[0],:pz.shape[1]]+=(pz*win)[:min(h,H-y),:min(w,W-x)];N[y:y+h,x:x+w]+=(win**2)[:min(h,H-y),:min(w,W-x)]
f=cv2.GaussianBlur((m2*(1-LOG)).astype('f4'),(0,0),5)*t01(590,650,yy);im=(im+G/np.sqrt(N)*f[...,None]*.85).clip(0,255).astype('u1')
# The filled corner of the board is calmed: no red grain on the post and on the parchment.
cx0,cy0,cx1,cy1=1160,392,1242,492;q=im[cy0:cy1,cx0:cx1].copy();s_=cv2.bilateralFilter(cv2.medianBlur(q,9),9,34,7).astype('f4')
g_=cv2.GaussianBlur((m2[cy0:cy1,cx0:cx1]>0).astype('f4'),(0,0),2.5)[...,None];tone=s_.mean(2,keepdims=True);s_=tone+(s_-tone)*np.float32([.92,.98,1.0]);im[cy0:cy1,cx0:cx1]=(q*(1-g_)+s_*g_).clip(0,255).astype('u1')
# The edge of the board: the berry on a thread and the blur beside the post go under a living bush from the left of the same painting.
bm=np.zeros((H,W),'u1');cv2.ellipse(bm,(1236,361),(9,15),0,0,360,1,-1);im=go(im,bm,70)
BX,BY,BW,BH=1222,352,128,112;bush=im[372:372+BH,866:866+BW][:,::-1].astype('f4');lum=bush.mean(2);det=(lum-cv2.GaussianBlur(lum,(0,0),9))/26
bp=np.zeros((BH,BW),'u1');cv2.fillPoly(bp,[np.array([(1231,374),(1246,366),(1262,374),(1284,392),(1304,408),(1318,430),(1306,446),(1262,458),(1234,458)])-(BX,BY)],1)
bs=cv2.GaussianBlur(bp.astype('f4'),(0,0),6);bs=ss(.34,.62,bs+.16*det*(bs>.05)*(bs<.95));bs[:,:1231-BX+1]=0;bs=cv2.GaussianBlur(bs.astype('f4'),(0,0),.8)[...,None]
fall=(np.linspace(.60,.74,BW)[None,:]*np.linspace(1.06,.86,BH)[:,None])[...,None];q=im[BY:BY+BH,BX:BX+BW];im[BY:BY+BH,BX:BX+BW]=(q*(1-bs)+bush*fall*bs).clip(0,255).astype('u1')
Image.fromarray(im).save('day/w-clean.png');print('clean',round(time.time()-t))
HALL=[(876,188),(880,178),(925,124),(953,111),(957,87),(964,84),(966,48),(975,48),(1004,64),(1000,76),(976,76),(981,99),(1040,60),(1041,44),(1052,38),(1064,50),(1086,48),(1088,62),(1074,74),(1146,168),(1141,180),(1131,177),(1131,220),(1182,222),(1182,252),(1162,254),(1164,293),(1150,299),(1050,299),(1038,287),(928,262),(928,215)]
FL=[(752,168),(930,183),(930,292),(905,292),(862,287),(850,252),(752,238)];FR=[(1126,163),(1230,140),(1300,136),(1312,170),(1205,286),(1164,292)]
CLAN=[(1176,121),(1179,133),(1193,132),(1196,150),(1199,252),(1211,238),(1222,254),(1234,241),(1245,252),(1254,228),(1268,234),(1267,119),(1284,112),(1284,98),(1266,101),(1232,107),(1231,86),(1215,86),(1217,111)]
TENT=[(1312,158),(1320,164),(1342,190),(1400,235),(1476,274),(1483,290),(1545,385),(1440,402),(1160,372),(1164,350),(1212,282),(1204,272),(1216,258),(1255,240),(1288,203)]
BAR=[(1123,312),(1147,306),(1149,298),(1165,298),(1167,281),(1203,281),(1206,320),(1195,346),(1123,336)]
GUIDE=[(690,65),(716,64),(725,29),(749,29),(752,72),(776,76),(852,88),(864,91),(864,101),(852,103),(846,188),(832,176),(800,182),(764,162),(763,112),(753,112),(752,184),(738,184),(738,140),(718,140),(702,230),(662,402),(640,402),(690,130)]
BOARD=[(698,206),(718,199),(735,212),(803,217),(808,206),(828,222),(828,395),(812,395),(806,330),(725,330),(726,396),(703,396)]
keep=np.zeros((H,W),'u1')
for p in (CLAN,TENT,BAR,GUIDE,BOARD):keep|=poly(p,1.5)
P=(poly(HALL,1.5)|poly(FL,1.5)|poly(FR,1.5))&(1-keep)
top=P.copy();top[300:]=0;a=go(im,dil(top,9)&(1-keep),130)
w=np.asarray(Image.open('day/2332.png').convert('RGB'));F=w[0:760,3000:4000].astype('f4');blue=ss(10,40,F[...,2]-F[...,1])*ss(150,185,F[...,2]);cl=ss(178,205,F.min(2));sky=cv2.morphologyEx(np.maximum(blue,cl)*(np.arange(760)[:,None]<330),cv2.MORPH_CLOSE,np.ones((5,5)));al=1-cv2.GaussianBlur(sky,(0,0),1)
def forest(x,line,k,flip,x0,x1,soft=26):
    f=F[:,x0:x1];g=al[:,x0:x1]
    if flip:f=f[:,::-1];g=g[:,::-1]
    h,n=int(760*k),int((x1-x0)*k);f=cv2.resize(f,(n,h),interpolation=cv2.INTER_AREA);g=cv2.resize(g,(n,h),interpolation=cv2.INTER_AREA);y=int(line-655*k)
    g=g*ss(0,soft,np.minimum(np.arange(n),np.arange(n)[::-1]))[None]*ss(h,h-44*k-8,np.arange(h))[:,None]
    A=np.zeros((H,W),'f4');C=np.zeros((H,W,3),'f4');X0,X1,Y0,Y1=max(0,x),min(W,x+n),max(0,y),min(H,y+h);A[Y0:Y1,X0:X1]=g[Y0-y:Y1-y,X0-x:X1-x];C[Y0:Y1,X0:X1]=f[Y0-y:Y1-y,X0-x:X1-x];return A,C
low=cv2.GaussianBlur(dil(P,2).astype('f4'),(0,0),2.2)*(1-cv2.GaussianBlur(keep.astype('f4'),(0,0),.8));low=np.minimum(low,1-keep);b=a.astype('f4')
for x,line,k,fl,x0,x1 in ((1050,384,.45,True,300,960),(1655,402,.48,True,300,1000),(1618,392,.42,False,70,475),(1470,389,.44,True,70,475),(1298,391,.48,False,40,475)):
    A,C=forest(x,line,k,fl,x0,x1);q=(A*low)[...,None];b=b*(1-q)+C*q
b=b.clip(0,255).astype('u1')
foot=(poly([(920,258),(1045,265),(1180,265),(1184,296),(1160,301),(1045,302),(1020,296),(930,284)],1.5)|poly([(752,222),(862,246),(862,256),(752,236)],1.5))&(1-keep);b=go(b,dil(foot,3)&(1-keep),120)
Image.fromarray(b).save('day/w-0.png');print('meadow',round(time.time()-t))
def lay(a,p,x,y,k,mask,shade,bottom,tone=(.93,.92,.90)):
    o=np.asarray(Image.open(p).convert('RGBA')).astype('f4');o=np.dstack([o[...,:3]*o[...,3:]/255,o[...,3]]);o=cv2.resize(o,None,fx=k,fy=k,interpolation=cv2.INTER_AREA);o[...,:3]/=np.maximum(o[...,3:]/255,1e-3);o=o.clip(0,255);h,w=o.shape[:2];A=np.zeros((H,W),'f4');C=np.zeros((H,W,3),'f4');A[y:y+h,x:x+w]=o[...,3]/255;C[y:y+h,x:x+w]=o[...,:3]*np.float32(tone)
    rag=cv2.GaussianBlur(np.random.default_rng(3).random((H,W)).astype('f4'),(0,0),2.2);rag=(rag-rag.mean())/rag.std();A*=1-ss(-3,5,yy-bottom+rag*3.2)
    s=A*(yy>bottom-60);s=np.maximum(cv2.GaussianBlur(s,(0,0),5),np.roll(cv2.GaussianBlur(s,(0,0),11),(7,16),(0,1)));s=np.clip(s*1.1,0,1)*shade*(1-mask);a=a.astype('f4')*(1-s[...,None]);A=(A*(1-mask))[...,None];return (a*(1-A)+C*A).clip(0,255).astype('u1')
kf=np.maximum(cv2.GaussianBlur(keep.astype('f4'),(0,0),.9),keep)
c1=lay(b,'day/hut0.png',1358,138,.94,kf,.55,447);Image.fromarray(c1).save('day/w-1.png');Image.fromarray(im).save('day/w-2.png')
f=im.astype('f4');leaf=ss(2,12,f[...,1]-f[...,2])*ss(-10,0,f[...,1]-f[...,0]);bush=cv2.GaussianBlur(cv2.morphologyEx((leaf*poly([(880,292),(884,266),(905,250),(935,246),(958,262),(985,258),(1005,268),(1030,284),(1046,298),(1050,312),(930,314)],1.5)).astype('f4'),cv2.MORPH_CLOSE,np.ones((5,5))),(0,0),.8)
c3=lay(b,'day/castle1.png',1283,-36,.79,kf,.5,432) if False else None
o=Image.open('day/castle1.png');o=o.crop((0,46,760,700));o.save('day/castle2.png');c3=lay(b,'day/castle2.png',1283,1,.79,kf,.5,436);c3=(c3*(1-bush[...,None])+f*bush[...,None]).astype('u1');Image.fromarray(c3).save('day/w-3.png')
print(round(time.time()-t));o=Image.new('RGB',(1560,1060))
for i,n in enumerate((b,c1,im,c3)):o.paste(Image.fromarray(n).crop((930,0,2130,800)).resize((778,519),3),((i%2)*782,(i//2)*530))
o.save('day/g7.png')
