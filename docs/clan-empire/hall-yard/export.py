# The pictures of the yard as the game takes them: one pixel per unit of the scene, the ground at 0.8. The storehouse of levels 3-4 and the market of level 1 come from shop.py.
import numpy as np,cv2,sys,os
from PIL import Image
A='empire/release/clan-empire-preview/assets/hall/';M='empire/release/clan-empire-preview/assets/map/'
def save(a,name,q,size=None,sharp=.35):
    i=a if isinstance(a,Image.Image) else Image.fromarray(a)
    if size:
        x=np.asarray(i).astype('f4')
        if x.shape[2]==4:x[...,:3]*=x[...,3:]/255
        x=cv2.resize(x,size,interpolation=cv2.INTER_AREA)
        if x.shape[2]==4:x[...,:3]/=np.maximum(x[...,3:]/255,1e-3)
        b=cv2.GaussianBlur(x[...,:3],(0,0),1);x[...,:3]+=sharp*(x[...,:3]-b);i=Image.fromarray(x.clip(0,255).round().astype('u1'))
    i.save(A+name+'.webp',quality=q,method=6,alpha_quality=88);print(name,i.size,os.path.getsize(A+name+'.webp')//1024)
FLAGS={'market2':[(376,18,432,128)],'market3':[(524,28,574,132)],'market4':[(508,82,566,198)],
 'market5':[(84,138,116,224),(503,142,540,230),(112,6,170,38),(530,6,590,40),(583,178,630,270),(230,168,250,206),(354,172,374,210),(64,306,90,364),(134,320,164,382),(346,330,376,394),(430,324,458,386),(499,312,526,370),(554,286,576,342),(27,206,42,250),(50,174,64,214),(236,288,264,328)],'store3':[(168,3,224,44)]}
def warm(name,src=A):
    p=f'court/old-{name}.webp'
    if not os.path.exists(p):open(p,'wb').write(open(src+name+'.webp','rb').read())
    im=np.asarray(Image.open(p).convert('RGBA')).astype('f4');c=im[...,:3]
    # the black and gold of the other signs
    for x0,y0,x1,y1 in FLAGS.get(name,[]):
        z=c[y0:y1,x0:x1];r,g,b=z[...,0],z[...,1],z[...,2];red=((r>1.45*g)&(r>1.3*b)&(r>38)).astype('u1')
        pad=cv2.morphologyEx(cv2.copyMakeBorder(red,24,24,24,24,cv2.BORDER_CONSTANT),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(29,29)));e=(im[y0:y1,x0:x1,3]>20).astype('u1');hull=pad[24:-24,24:-24]&e
        hull=cv2.GaussianBlur(hull.astype('f4'),(0,0),.7)[...,None];l=z.mean(2,keepdims=True);light=np.clip((np.minimum(np.minimum(r,g),b)-62)/60,0,1)[...,None]
        black=l*np.float32([.56,.5,.48])+4;gold=np.clip(l*1.02,0,255)*np.float32([1.14,.82,.34]);warmer=np.clip((g/np.maximum(r,1)-.62)*8,0,1)[...,None]*(1-light)
        new=black*(1-light)+gold*light;new=new*(1-warmer)+z*warmer;c[y0:y1,x0:x1]=z*(1-hull)+new*hull
    l=c@np.float32([.3,.59,.11]);cool=np.clip((c[...,2]-c[...,0]*.92)/24,0,1)[...,None]       # the blue of the night goes, the fire stays
    w=c*np.float32([1.07,1.0,.84]);grey=l[...,None]*np.float32([1.05,1.0,.90]);c=w*(1-.72*cool)+grey*.72*cool
    return np.dstack([c*1.03,im[...,3]]).clip(0,255).round().astype('u1')
if __name__=='__main__':
    part=sys.argv[1:] or ['ground','build','old']
    for n in ('wood','stone'):
        if 'ground' in part:save(Image.open(f'court/ground-{n}.png').convert('RGB'),'yard-'+n,70,(2510,1248),.25)
        if 'build' in part:
            for k,q in (('hall',80),('club',80),('ward',80),('saw',80),('range',78),('well',80),('bar',80)):
                i=Image.open(f'court/s-{k}-{n}.png');save(i,f'{k}-{n}',q,(round(i.width/1.2),round(i.height/1.2)))
        if 'build' in part or 'wall' in part:
            i=Image.open(f'court/s-wall-{n}.png');save(i,'fence-'+n,72)
    if 'old' in part:
        for n,w in (('market2',420),('market3',440),('market4',470),('market5',500),('store1',205),('store3',330)):
            a=warm(n);h,W=a.shape[:2];save(a,n,82,(w,round(h*w/W)) if w<W else None)
        for n in ('wind','granite','snarl','sage'):
            a=warm(n);h,W=a.shape[:2];print(n,W,h);save(a,n,82,(round(W*118/h),118) if h>118 else None)
