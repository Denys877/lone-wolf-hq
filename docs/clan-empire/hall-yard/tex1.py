import sys;sys.path.insert(0,'court')
from tex import *
def poly(ps):
    m=np.zeros((1303,1738),'u1')
    for p in ps:cv2.fillPoly(m,[np.int32(p)],1)
    return m>0
R=lambda x0,y0,x1,y1:[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
GRASS=[R(955,400,1090,725),R(1485,420,1585,735),R(180,755,780,985),R(930,755,1590,985),R(735,620,790,735),R(300,1185,520,1215),R(960,1140,1200,1185),R(560,345,740,378),R(950,345,1140,372),R(1580,340,1630,470),R(230,560,300,700),R(390,330,470,365),R(150,420,230,700)]
EARTH=[R(790,620,930,1000),R(300,725,780,760),R(950,725,1500,760),R(260,795,700,940),R(1010,795,1500,945),R(560,378,1000,412),R(90,520,170,700),R(1580,500,1650,700),R(760,1150,960,1300),R(80,830,150,960)]
def level(im,r=34):
    f=im.astype('f4');l=f@np.float32([.3,.59,.11]);low=cv2.GaussianBlur(l,(0,0),r);return f*np.clip(1/np.maximum(low,8)*60,.5,2.4)[...,None]
def sources(kind):
    S,V=[],[]
    for n in ('wood','stone'):
        if kind=='earth' and n=='stone':continue
        if kind=='cobble' and n=='wood':continue
        im=load(n);b=buildings(n);h=cv2.cvtColor(cv2.GaussianBlur(im,(0,0),3),cv2.COLOR_RGB2HSV).astype(int);H,Sa,Va=h[...,0],h[...,1],h[...,2]
        if kind=='grass':v=poly(GRASS)&(H>=23)&(H<=52)&(Sa>80)&(Va>30)
        elif kind=='plot':v=poly([R(260,795,700,940),R(1010,795,1500,945)])&(H<=24)
        else:v=poly(EARTH[:3]+EARTH[5:])&(H<=22 if kind=='earth' else H<=40)
        v&=~b;v=cv2.morphologyEx(v.astype('u1'),cv2.MORPH_CLOSE,np.ones((9,9),'u1'))
        if kind in('earth','cobble'):v=cv2.erode(v,np.ones((7,7),'u1'))
        S.append(level(im));V.append(v)
    return S,V
def show(a,n):Image.fromarray(a.clip(0,255).astype('u1')).save(n)
if __name__=='__main__':
    kind,W,H,B,O,seed=sys.argv[1],*map(int,sys.argv[2:7]);t=time.time();S,V=sources(kind)
    q=quilt(S,V,W,H,B,O,seed,tol=.3,level=True);np.save(f'court/q-{kind}.npy',q.astype('f2'));show(q,f'court/q-{kind}.png');print(kind,q.shape,round(time.time()-t))
