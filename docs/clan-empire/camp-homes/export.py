import sys;sys.path.insert(0,'docs/clan-empire/camp-homes')
from home import *
D=R+'home/';os.makedirs(D,exist_ok=True)
def save(a,f,q,**k):Image.fromarray(np.clip(a,0,255).astype('u1')).save(f,quality=q,method=6,**k);print(f.split('scenes/')[1],a.shape[1],a.shape[0],os.path.getsize(f)//1024,'KB')
edge=np.minimum(np.minimum(ss(0,22,xx),ss(0,22,W-1-xx)),ss(0,34,H-1-yy))      # nothing ends at the border of the layer
for name in PUT:
    for time in LAND:
        C,A,al,M=layer(name,time);col=C/np.maximum(A,.02)[...,None];a=np.where(A<.012,0,A)*np.maximum(edge,al);_,lab=cv2.distanceTransformWithLabels((a<.05).astype('u1'),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
        save(np.dstack([col,a*255]),D+f'{name}-{time}.webp',76,alpha_quality=85)
    m=(bl(al.astype('f4'),2.)>.5).astype('u1');m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9),'u1'));m=(bl(m.astype('f4'),4)>.5).astype('u1')
    d=cv2.distanceTransform(1-m,cv2.DIST_L2,5)+cv2.distanceTransform(m,cv2.DIST_L2,5);a=np.maximum(np.maximum(np.exp(-(d/2.6)**2),.42*np.exp(-d/11)),.13*m)*edge;k=np.exp(-(d/2.6)**2)[...,None]
    save(np.dstack([np.float32([255,214,130])*(1-k)+np.float32([255,232,170])*k,a*255]),D+name+'-lit.webp',70,alpha_quality=70)
# The air over the clearing: leaves and banners of the empty one, and the smoke of the hut in the cell of the hut.
old=lambda n:np.asarray(Image.open(n).convert('RGB')).astype('f4')
n=old('work/wind-old.webp');b=n[:,512:1024,2].copy();full=np.zeros((1536,1024),'f4');full[152:680]=cv2.resize(b,(1024,528),interpolation=cv2.INTER_LINEAR)
ys,xs=np.nonzero(full>40);print('old smoke',xs.min(),xs.max(),ys.min(),ys.max(),'foot x',xs[ys>ys.max()-12].mean());dx=623-xs[ys>ys.max()-12].mean();dy=452-ys.max()
T=cv2.warpAffine(full,np.float32([[1,0,dx],[0,1,dy]]),(1024,1536))
def put(sheet,x0,y0,h,w,b,src):sheet[y0:y0+h,x0:x0+w]=np.dstack([src[...,0],src[...,1],b])
n[:,512:1024]=np.dstack([n[:,:512,0],n[:,:512,1],cv2.resize(T[152:680],(512,264),interpolation=cv2.INTER_AREA)]);save(n,R+'wind.webp',86)
t=old('work/wind-tall-old.webp');t[:,512:1024]=np.dstack([t[:,:512,0],t[:,:512,1],cv2.resize(T[152:680],(512,264),interpolation=cv2.INTER_AREA)]);save(t,R+'day/wind-tall.webp',82)
w=old('work/wind-wide-old.webp');x,y,k=WIDE;q=cv2.warpAffine(T,np.float32([[k,0,x-BOX[0]*k],[0,k,y-BOX[1]*k]]),(3000,1000))[0:460,600:2640];w[:230,1020:]=np.dstack([w[:230,:1020,0],w[:230,:1020,1],cv2.resize(q,(1020,230),interpolation=cv2.INTER_AREA)]);save(w,R+'day/wind-wide.webp',82)
o=Image.new('RGB',(2048,1000));o.paste(Image.fromarray(n.clip(0,255).astype('u1')),(0,0));o.paste(Image.fromarray(t.clip(0,255).astype('u1')),(0,270));o.paste(Image.fromarray(w.clip(0,255).astype('u1')),(0,540));o.save('nighty/g2.png')
