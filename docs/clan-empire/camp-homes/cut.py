# the two pictures of the owner stand on white: the white becomes air, thin edges keep their own colour
import numpy as np,cv2
from PIL import Image
def cut(name):
    a=np.asarray(Image.open(f'work/{name}.jpg').convert('RGB')).astype('f4');lo=a.min(2);sat=a.max(2)-lo
    w=((lo>236)&(sat<9)).astype('u1');n,l,st,_=cv2.connectedComponentsWithStats(w,connectivity=4)
    edge=set(np.unique(np.r_[l[0],l[-1],l[:,0],l[:,-1]]));keep=[i for i in range(1,n) if i in edge or st[i,4]>60]
    print(name,[(i in edge,*st[i]) for i in keep if i not in edge][:20]);bg=np.isin(l,keep)
    solid=(~bg).astype('u1');n,l,st,_=cv2.connectedComponentsWithStats(solid);big=1+np.argmax(st[1:,4]);solid=(l==big).astype('u1')   # faint specks in the air go
    d=cv2.distanceTransform(solid,cv2.DIST_L2,5);deep=(d>=3.2).astype('u1')
    # colour of the nearest safe pixel
    _,lab=cv2.distanceTransformWithLabels(1-deep,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);ys,xs=np.nonzero(deep);look=np.zeros((lab.max()+1,2),'i4');look[lab[ys,xs]]=np.c_[ys,xs];near=look[lab]
    soft=cv2.medianBlur(a.astype('u1'),3).astype('f4');F=soft[near[...,0],near[...,1]];V=255-F;al=np.clip(((255-a)*V).sum(2)/np.maximum((V*V).sum(2),1),0,1)
    band=cv2.dilate(solid,np.ones((3,3),'u1'));al=np.where(deep>0,1,al)*band;al=np.where((band>0)&(al<.06),0,al)
    un=(a-(1-al[...,None])*255)/np.maximum(al[...,None],.05);t=np.clip((al-.55)/.4,0,1)[...,None];col=np.where(deep[...,None]>0,a,np.clip(un,0,255)*t+F*(1-t));col=np.minimum(col,np.maximum(F*1.25+12,0)) if 0 else col
    # air keeps the colour of its neighbour, so scaling brings no white
    col=np.where(al[...,None]>0,col,F);out=np.dstack([col,al*255]).clip(0,255).astype('u1');ys,xs=np.nonzero(al>.05);print(name,'box',xs.min(),ys.min(),xs.max()+1,ys.max()+1);Image.fromarray(out).save(f'work/{name}.png');return out
S=[cut('tent'),cut('hut')]
o=Image.new('RGB',(3072,2048))
for k,s in enumerate(S):
    for j,c in enumerate(((52,92,44),(14,20,36))):
        b=Image.new('RGB',(1536,1024),c);i=Image.fromarray(s);b.paste(i,(0,0),i);o.paste(b,(k*1536,j*1024))
o.resize((1536*3//2,1024*3//2),3).save('nighty/g1.png')
