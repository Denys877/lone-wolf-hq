import sys;sys.path.insert(0,'nighty')
from fort import *
S='empire/release/clan-empire-preview/assets/scenes/'
n=np.asarray(Image.open('nighty/camp-3n.png').convert('RGB')).astype('f4');was=np.asarray(Image.open('nighty/was-camp-3.webp').convert('RGB')).astype('f4');m=np.load('nighty/nmask.npz');keep,hole=m['keep'],m['hole'].astype('f4');H,W=n.shape[:2]
ca=np.zeros((H,W),'f4');k=np.asarray(Image.open('day/castle-n.png'))[...,3]/255.;h,w=k.shape;ca[180:180+h,279:279+w]=k[:,:W-279]
im=Image.open('nighty/camp-3n.png');im.save(S+'camp-3.webp',quality=87,method=6);o=np.asarray(Image.open(S+'camp-3.webp').convert('RGB')).astype('f4');print('camp-3',np.abs(o-n).mean().round(2))
import os;print(os.path.getsize('nighty/was-camp-3.webp')//1024,'->',os.path.getsize(S+'camp-3.webp')//1024,'KB')
# the land at the right repeats the painting from x = 640 on
r=np.asarray(Image.open('nighty/was-right.webp').convert('RGBA')).astype('f4').copy();ov=r[:,:384,:3];d=np.abs(ov-was[:,640:]).mean(2);al=r[:,:384,3]>250;print('side differs from the painting by',d[al].mean().round(2))
ch=np.abs(n-was).max(2)>6;chg=G(cv2.dilate(ch.astype('u1'),np.ones((5,5))).astype('f4'),1.2)[:,640:,None];r[:,:384,:3]=ov*(1-chg)+n[:,640:]*chg;Image.fromarray(r.clip(0,255).round().astype('u1'),'RGBA').save(S+'camp-3-right.webp',quality=82,alpha_quality=90,method=6)
print('right',os.path.getsize('nighty/was-right.webp')//1024,'->',os.path.getsize(S+'camp-3-right.webp')//1024)
# open sky behind the towers
s=np.asarray(Image.open('nighty/was-sky.webp').convert('RGBA')).astype('f4').copy();c=s[:,1176:1568];yy,xx=np.mgrid[:400,:392].astype('f4');big=n[:400,608:1000];hh=hole[:400,608:1000];lum=big.mean(2);cloud=np.clip((G(lum,2)-58)/45,0,1)
A=(1-.7*cloud)*np.clip((398-yy)/60,0,1)*np.clip(xx/24,0,1)*np.clip((391-xx)/24,0,1)*255;q=G(hh,2);a0=c[...,3]
blue=G(((big[...,2]-big[...,0]>17)&(big[...,2]>34)).astype('f4'),2);A=A*ss(.35,.75,blue);a1=a0*(1-q)+A*q;stand=G(cv2.dilate(ca[:400,608:1000],np.ones((3,3))),.9);a1=a1*(1-stand)*(1-G(cv2.dilate(keep[:400,608:1000],np.ones((3,3))).astype('f4'),1))
hs=hh[...,None];c[...,:3]=c[...,:3]*(1-hs)+big*hs;c[...,3]=a1;Image.fromarray(s.clip(0,255).round().astype('u1'),'RGBA').save(S+'sky.webp',quality=88,alpha_quality=90,method=6,exact=True)
# what moves in the wind
v=np.asarray(Image.open('nighty/was-wind.webp').convert('RGB')).astype('f4').copy();cell=cv2.resize(v[:,1536:],(1024,528),interpolation=cv2.INTER_LINEAR);f=np.zeros((H,W,3),'f4');f[152:680]=cell
f[...,0]*=1-G(cv2.dilate(ca,np.ones((9,9))),4);near=G(cv2.dilate(keep,np.ones((7,7))).astype('f4'),1.5);f[:,700:,1]*=near[:,700:];f[:,560:740,1]=0;f[...,2]=0;yy,xx=np.mgrid[:H,:W].astype('f4')
b=np.zeros((H,W),'u1');cv2.fillPoly(b,[np.int32([(616,362),(690,362),(690,478),(653,489),(616,478)])],1);f[...,1]+=G(b.astype('f4'),1.2)*ss(362,489,yy)*.5*255
for x0,x1,y0,y1 in ((575,652,177,226),(390,450,292,336),(879,938,292,336)):
    e=ss(y0,y0+6,yy)*(1-ss(y1-6,y1,yy))*np.clip((xx-x0)/(x1-x0),0,1)*(xx<x1+8)*(1-ss(x1+2,x1+8,xx));f[...,2]=np.maximum(f[...,2],e*255)
v[:,1536:]=cv2.resize(f[152:680],(512,264),interpolation=cv2.INTER_AREA);z=Image.fromarray(v.clip(0,255).round().astype('u1'));z.save('nighty/wind-n.png');z.save(S+'wind.webp',quality=86,method=6)
P=Image.new('RGB',(1600,1000));P.paste(Image.fromarray((n[152:680]*.6+f[152:680]*.5).clip(0,255).astype('u1')),(0,0));P.paste(Image.open(S+'sky.webp').crop((1176,0,1568,400)).getchannel('A'),(1040,0));P.paste(Image.fromarray(np.asarray(Image.open(S+'camp-3-right.webp').convert('RGBA'))[...,:3]).resize((704,768)).crop((0,0,500,460)),(1040,420));P.paste(im.convert('RGB').crop((200,430,760,760)).resize((840,495)),(0,520));P.save('nighty/g1.png')
