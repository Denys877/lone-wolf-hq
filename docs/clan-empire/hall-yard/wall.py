# One wall over the whole front: the middle of the concept goes on to both sides with other stretches of the same wall.
import numpy as np,cv2
from PIL import Image
Wm=np.load('court/wall.npz');B=np.load('court/masks.npz');Y0,Y1=722,974;W=3138
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
FILL={'wood':[[(1036,1800),(1036,1700),(1044,1706),(1050,1690),(1060,1678),(1069,1700),(1080,1692),(1090,1700),(1090,1800)],[(1820,1800),(1820,1700),(1836,1676),(1847,1700),(1856,1674),(1870,1698),(1870,1800)]],
 'stone':[[(1572,1584),(1612,1584),(1614,1614),(1652,1614),(1652,1760),(1560,1760),(1560,1614),(1572,1614)],[(1264,1588),(1300,1588),(1302,1616),(1350,1616),(1350,1760),(1240,1760),(1240,1616),(1264,1616)]]}
for n in ('wood','stone'):
    im=np.asarray(Image.open(f'court/{n}2.png').convert('RGB')).astype('f4');H=2*(Y1-Y0);al=np.zeros((2172,2896),'f4')
    for k,x0 in (('L',56),('R',926)):
        m=Wm[n+k]>0;m[:2*24]=0;m=cv2.morphologyEx(m.astype('u1'),cv2.MORPH_CLOSE,np.ones((7,5),'u1'));m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((1,7),'u1'));top=np.where(m.any(0),m.argmax(0),60);top=np.minimum(top,2*56)
        yy=np.arange(m.shape[0])[:,None];al[1600:1600+m.shape[0],2*x0:2*x0+m.shape[1]]=yy>=top[None]
    g=cv2.resize(cv2.GaussianBlur(B[n+'gate'].astype('f4'),(0,0),.8),(2896,2172),interpolation=cv2.INTER_CUBIC)>.5;c,_=cv2.findContours(g.astype('u1'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);g=g.astype('u1').copy();cv2.drawContours(g,[i for i in c if cv2.contourArea(i)>900],-1,1,-1)
    al[:,1040:1852]=np.maximum(al[:,1040:1852]*(np.arange(2172)[:,None]>1700),g[:,1040:1852]);al[1800:,1008:1874]=1;al[:,1000:1040]=np.maximum(al[:,1000:1040],g[:,1000:1040]);al[:,1852:1880]=np.maximum(al[:,1852:1880],g[:,1852:1880])
    al[1700:1800,1260:1640]=np.maximum(al[1700:1800,1260:1640],g[1700:1800,1260:1640])
    for p in FILL[n]:cv2.fillPoly(al,[np.int32(p)],1)
    o=np.dstack([im,al*255])[2*Y0:2*Y1]
    L,R=o[:,168:1030],o[:,1862:2650];mid=o[:,168:2650]
    def add(a,b):                               # b goes on where a ends: the best place inside its first stretch
        w=28;e=a[150:400,-w:,:3];bd=None
        for x in range(0,170,1):
            for dy in range(-5,6):
                d=np.abs(e-b[150+dy:400+dy,x:x+w,:3]).mean()
                if bd is None or d<bd[0]:bd=(d,x,dy)
        d,x,dy=bd;b=np.roll(b,-dy,0)[:,x:];t=np.linspace(0,1,w)[None,:,None];print(n,'joint',round(d,1),x,dy)
        return np.concatenate([a[:,:-w],a[:,-w:]*(1-t)+b[:,:w]*t,b[:,w:]],1)
    f=lambda a:a[:,::-1]
    need=2*(W-(700+1325*1.2))/1.2;r=mid;q=[L[:,:820],f(R[:,70:]),f(L[:,:800]),R[:,70:]]
    while r.shape[1]-mid.shape[1]<need+8:r=add(r,q.pop(0))
    need=2*(700+84*1.2)/1.2;l=f(mid);q=[f(R[:,70:]),L[:,:800],R[:,70:],f(L[:,:800])]
    while l.shape[1]-mid.shape[1]<need+8:l=add(l,q.pop(0))
    left=f(l)[:,:l.shape[1]-mid.shape[1]];full=np.concatenate([left,r],1)
    sc=.6;h=round(H*sc);full[...,:3]*=full[...,3:]/255;full=cv2.resize(full,(round(full.shape[1]*sc),h),interpolation=cv2.INTER_AREA);x0=round(left.shape[1]*sc-(700+84*1.2));full=full[:,x0:x0+W];print(n,full.shape)
    a=full[...,3]/255;c=full[...,:3]/np.maximum(a,1e-3)[...,None]
    y=Y0+np.arange(h)[:,None]/1.2;nz=cv2.GaussianBlur(np.random.default_rng(4).random((1,W)).astype('f4'),(0,0),9)[0];nz=(nz-nz.mean())/nz.std()
    x=np.arange(W)[None];a=a*(1-ss(950,968,y+2.4*nz[None]))
    c=c*(1-.34*ss(.80,1.25,np.abs(x-W/2)/(W*.62)))[...,None]
    Image.fromarray(np.dstack([c,a*255]).clip(0,255).round().astype('u1'),'RGBA').save(f'court/s-wall-{n}.png')
