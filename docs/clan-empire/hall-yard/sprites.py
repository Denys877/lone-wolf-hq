# Buildings of the concept as layers of their own: the walls cut exactly, the foot with its own grass and shade.
import numpy as np,cv2,sys
from PIL import Image
K=1.2;S=1.2                                   # units of the scene per pixel of the concept; pixels of a picture per unit
B=np.load('court/masks.npz')
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def smooth(m,r=1.0):
    M=cv2.resize(cv2.GaussianBlur(m.astype('f4'),(0,0),.8),(2896,2172),interpolation=cv2.INTER_CUBIC);h=(M>.5).astype('u1');c,_=cv2.findContours(h,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);h[:]=0;cv2.drawContours(h,[i for i in c if cv2.contourArea(i)>900],-1,1,-1);return h
FOOT={'club':(.62,26),'hall':(.66,40),'ward':(.66,26),'saw':(.5,26),'bar':(.62,26),'range':(0,20),'well':(0,16)}
FILL={'woodhall':[[(846,46),(921,44),(925,60),(941,150),(850,150)]],'stonehall':[[(846,46),(921,42),(925,56),(934,118),(936,140),(850,140)]],
 'woodbar':[[(944,372),(962,357),(1155,357),(1172,372),(1172,440),(1200,478),(1204,540),(938,540),(936,478),(944,440)]],'stonebar':[[(960,360),(1158,360),(1162,440),(1204,478),(1204,540),(938,540),(932,478),(962,440)]],
 'woodsaw':[[(1350,82),(1412,134),(1406,188),(1380,214),(1340,160)]],'stonesaw':[[(1352,84),(1413,128),(1414,214),(1360,200)]]}
BANNER={'wood':[[(302,472),(312,472),(313,484),(331,498),(332,505),(326,506),(326,612),(292,612),(291,506),(282,506),(282,498),(301,484)]],
 'stone':[[(303,471),(315,471),(316,484),(330,497),(333,506),(327,506),(327,612),(292,612),(291,506),(283,506),(283,498),(302,483)]]}
for n in ('wood','stone'):
    im=np.asarray(Image.open(f'court/{n}2.png').convert('RGB')).astype('f4')
    for k,(w,r) in FOOT.items():
        m=B[n+k].copy()
        if k=='range':
            m[:,:140]=0;e=np.zeros(m.shape,'u1');cv2.ellipse(e,(342,474),(176,126),0,0,360,1,-1);m|=e>0
        h=smooth(m)
        for p in FILL.get(n+k,[]):cv2.fillPoly(h,[np.int32([(2*x,2*y) for x,y in p])],1)
        if k=='hall':
            g=((im[...,0]>66)&(im[...,0]>im[...,1]*1.13)).astype('u1');z=np.zeros_like(g);z[26:90,880:972]=1;z[26:90,1812:1896]=1;g=cv2.morphologyEx(g&z,cv2.MORPH_CLOSE,np.ones((3,3),'u1'));_,l,st,_=cv2.connectedComponentsWithStats(g);h|=np.isin(l,[i for i in range(1,len(st)) if st[i,4]>60]).astype('u1')
        a=np.clip((cv2.GaussianBlur(h.astype('f4'),(0,0),1.2)-.32)/.5,0,1)
        ys,xs=np.nonzero(h);t,b=ys.min(),ys.max();d=cv2.distanceTransform(1-h,cv2.DIST_L2,5);Y=np.arange(2172)[:,None]
        f=(1-ss(r*.5,2*r,d))*ss(t+(b-t)*w,t+(b-t)*min(.97,w+.14),Y) if w else 1-ss(r*.4,2*r,d)
        if k=='hall':f=f*(1-ss(318,328,Y/2))
        if k=='club':f[2*236:,:2*178]=0;f=cv2.GaussianBlur(f.astype('f4'),(0,0),4)
        if k=='club':
            z=np.zeros_like(h);[cv2.fillPoly(z,[np.int32(p)],1) for p in BANNER[n]];f=np.maximum(f,cv2.GaussianBlur(z.astype('f4'),(0,0),.9))
        A=np.maximum(a,f);ys,xs=np.nonzero(A>.02);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
        # no meadow in the thin rim of the walls above the foot
        core=(cv2.erode(h,np.ones((5,5),'u1'))>0).astype('f4');q=cv2.GaussianBlur(im*core[...,None],(0,0),3);v=cv2.GaussianBlur(core,(0,0),3)[...,None];rim=((1-core)*(1-f)*(v[...,0]>.05))[...,None]*.8
        c=im*(1-rim)+q/np.maximum(v,1e-3)*rim
        o=np.dstack([c,A*255])[y0:y1,x0:x1];W,H=round((x1-x0)/2*K*S),round((y1-y0)/2*K*S)
        pm=np.dstack([o[...,:3]*o[...,3:]/255,o[...,3]]);pm=cv2.resize(pm,(W,H),interpolation=cv2.INTER_AREA);o=np.dstack([pm[...,:3]/np.maximum(pm[...,3:]/255,1e-3),pm[...,3]]).clip(0,255)
        Image.fromarray(o.round().astype('u1'),'RGBA').save(f'court/s-{k}-{n}.png')
        u=lambda v,o:round(o+v/2*K,1);print(n,k,'x',u(x0,700),'y',u(y0,257),'w',round((x1-x0)/2*K),'h',round((y1-y0)/2*K),'foot',u(b,257),'mid',u((np.nonzero(h)[1].min()+np.nonzero(h)[1].max())/2,700))
