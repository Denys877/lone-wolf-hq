# Four looks of the tall day painting: meadow, hut, hall, fortress. Rows are those of the delivered picture; the game gets them 26 lower.
import sys;sys.argv=['x'];sys.path.insert(0,'court')
import numpy as np,cv2,time,torch
from PIL import Image
from clean import lama,dil
torch.set_num_threads(4)
im=np.asarray(Image.open('day/t-clean1.png').convert('RGB')).copy();src=im.copy();H,W=im.shape[:2];t=time.time()
def ss(a,b,x):q=np.clip((x-a)/(b-a),0,1);return q*q*(3-2*q)
def poly(*p):
    m=np.zeros((H,W),'u1');cv2.fillPoly(m,[np.int32(q) for q in p],1);return m
def go(a,m,p=150):
    ys,xs=np.nonzero(m);y0,y1,x0,x1=max(0,ys.min()-p),min(H,ys.max()+p),max(0,xs.min()-p),min(W,xs.max()+p);a=a.copy();a[y0:y1,x0:x1]=lama(a[y0:y1,x0:x1],m[y0:y1,x0:x1]);return a
HALL=[(322,548),(335,522),(402,432),(405,424),(468,402),(468,320),(478,314),(532,345),(530,362),(502,368),(504,384),(598,338),(598,312),(622,306),(642,324),(668,320),(670,346),(644,366),(750,520),(740,538),(724,530),(724,588),(802,588),(802,700),(772,714),(606,716),(592,690),(424,650),(424,560)]
FL=[(128,545),(132,522),(430,535),(430,700),(330,694),(300,690),(292,640),(128,604)]
FR=[(716,512),(1024,440),(1024,720),(790,706)]
CLAN=[(797,436),(798,446),(822,444),(822,560),(828,640),(836,646),(848,620),(862,640),(880,650),(896,622),(905,618),(916,592),(930,612),(938,596),(938,430),(960,418),(958,398),(932,402),(908,410),(884,412),(882,380),(860,380),(858,418)]
TENT=[(1024,495),(1008,512),(985,560),(950,595),(915,625),(850,655),(842,668),(850,690),(796,780),(764,815),(770,835),(1024,960)]
BAR=[(716,742),(742,738),(744,728),(774,722),(774,696),(786,690),(826,692),(834,700),(834,760),(800,810),(716,800)]
BOARD=[(0,800),(30,600),(36,590),(60,570),(80,572),(86,590),(190,596),(206,584),(232,600),(232,760),(222,880),(190,880),(190,780),(80,780),(80,900),(0,900)]
GUIDE=[(12,345),(60,318),(66,288),(110,290),(108,360),(150,362),(272,380),(300,388),(300,408),(276,408),(270,552),(250,540),(232,530),(210,540),(190,520),(140,520),(112,548),(92,548),(98,470),(70,560),(64,600),(30,600),(36,500)]
keep=poly(CLAN)|poly(TENT)|poly(BAR)|poly(BOARD)|poly(GUIDE)
P=(poly(HALL)|poly(FL)|poly(FR))&(1-keep)
# sky and mountains behind the roof
top=P.copy();top[520:]=0;a=go(im,dil(top,9)&(1-keep),130);print('sky',round(time.time()-t))
# the forest of the wide painting behind the meadow
w=np.asarray(Image.open('day/2332.png').convert('RGB'));F=w[0:760,3000:4000].astype('f4');blue=ss(10,40,F[...,2]-F[...,1])*ss(150,185,F[...,2]);cl=ss(178,205,F.min(2));sky=cv2.morphologyEx(np.maximum(blue,cl)*(np.arange(760)[:,None]<330),cv2.MORPH_CLOSE,np.ones((5,5)));al=1-cv2.GaussianBlur(sky,(0,0),1)
def forest(a,x,line,k,flip,x0,x1,soft=26):
    f=F[:,x0:x1];g=al[:,x0:x1]
    if flip:f=f[:,::-1];g=g[:,::-1]
    h,n=int(760*k),int((x1-x0)*k);f=cv2.resize(f,(n,h),interpolation=cv2.INTER_AREA);g=cv2.resize(g,(n,h),interpolation=cv2.INTER_AREA);y=int(line-655*k)
    e=ss(0,soft,np.minimum(np.arange(n),np.arange(n)[::-1]))[None]*ss(h,h-44*k-8,np.arange(h))[:,None];g=g*e
    A=np.zeros((H,W),'f4');C=np.zeros((H,W,3),'f4');X0,X1,Y0,Y1=max(0,x),min(W,x+n),max(0,y),min(H,y+h);A[Y0:Y1,X0:X1]=g[Y0-y:Y1-y,X0-x:X1-x];C[Y0:Y1,X0:X1]=f[Y0-y:Y1-y,X0-x:X1-x]
    return A,C
low=cv2.GaussianBlur(dil(P,2).astype('f4'),(0,0),2.2)*(1-cv2.GaussianBlur(keep.astype('f4'),(0,0),.8));low=np.minimum(low,1-keep)
b=a.astype('f4')
for x,line,k,fl,x0,x1 in ((60,640,.47,True,300,960),(690,668,.50,True,300,1000),(652,654,.44,False,70,475),(498,650,.46,True,70,475),(318,652,.50,False,40,475)):
    A,C=forest(a,x,line,k,fl,x0,x1);q=(A*low)[...,None];b=b*(1-q)+C*q
b=b.clip(0,255).astype('u1');Image.fromarray(b).save('day/t0-a.png')
# the foot of the hall and of the fence becomes meadow
foot=(poly([(415,655),(600,668),(810,668),(810,716),(775,722),(600,724),(560,712),(420,690)])|poly([(128,596),(300,632),(300,646),(128,620)]))&(1-keep)
b=go(b,dil(foot,3)&(1-keep),120);print('foot',round(time.time()-t))
Image.fromarray(b).save('day/t0.png');np.savez_compressed('day/tmask.npz',P=P,keep=keep,clan=poly(CLAN),tent=poly(TENT),guide=poly(GUIDE),board=poly(BOARD),bar=poly(BAR))

def lay(a,p,x,y,mask,shade,bottom,tone=(.93,.92,.90)):
    """A building on the meadow: its own soft shade to the lower right, then the picture, its foot melting into the grass."""
    o=np.asarray(Image.open(p).convert('RGBA')).astype('f4')[:,:W-x];h,w=o.shape[:2];A=np.zeros((H,W),'f4');C=np.zeros((H,W,3),'f4');A[y:y+h,x:x+w]=o[...,3]/255;C[y:y+h,x:x+w]=o[...,:3]*np.float32(tone)
    yy=np.arange(H)[:,None];rag=cv2.GaussianBlur(np.random.default_rng(3).random((H,W)).astype('f4'),(0,0),2.2);rag=(rag-rag.mean())/rag.std();A*=1-ss(-3,5,yy-bottom+rag*3.2)
    s=A*(yy>bottom-60);s=np.maximum(cv2.GaussianBlur(s,(0,0),5),np.roll(cv2.GaussianBlur(s,(0,0),11),(7,16),(0,1)));s=np.clip(s*1.1,0,1)*shade*(1-mask)
    a=a.astype('f4')*(1-s[...,None]);A=(A*(1-mask))[...,None];return (a*(1-A)+C*A).clip(0,255).astype('u1')
kf=cv2.GaussianBlur(keep.astype('f4'),(0,0),.9);kf=np.maximum(kf,keep)
Image.fromarray(lay(b,'day/hut0.png',381,414-32,kf,.55,716)).save('day/t1.png')
# the bush of the hall grows before the fortress too
f=im.astype('f4');leaf=ss(2,12,f[...,1]-f[...,2])*ss(-10,0,f[...,1]-f[...,0]);bush=poly([(338,706),(346,650),(372,612),(420,606),(446,634),(486,626),(520,648),(566,676),(590,700),(600,735),(420,735)]);bush=cv2.GaussianBlur(cv2.morphologyEx((leaf*bush).astype('f4'),cv2.MORPH_CLOSE,np.ones((5,5))),(0,0),.8)
o=np.asarray(Image.open('day/castle1.png')).copy();h,w=o.shape[:2];Y,X=np.mgrid[:h,:w];o[...,3]=(o[...,3]*(1-ss(576,586,Y)*ss(238,250,X)*ss(312,304,X))).astype('u1');Image.fromarray(o).save('day/castle3.png')
c3=lay(b,'day/castle3.png',281,74,kf,.5,690);c3=(c3*(1-bush[...,None])+f*bush[...,None]).astype('u1');Image.fromarray(c3).save('day/t3.png')
o=Image.new('RGB',(1560,1170))
for i,n in enumerate((b,np.asarray(Image.open('day/t1.png')),im,c3)):o.paste(Image.fromarray(n).crop((0,90,1024,880)).resize((778,600),3),((i%2)*782,(i//2)*585))
o.save('day/g7.png')
