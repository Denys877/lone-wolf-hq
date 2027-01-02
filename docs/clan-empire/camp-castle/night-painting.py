import sys;sys.path.insert(0,'nighty')
from fort import *
a=np.asarray(Image.open('nighty/was-camp-3.webp').convert('RGB')).astype('f4');b=np.asarray(Image.open('nighty/n-bg.png').convert('RGB')).astype('f4');m=np.load('nighty/nmask.npz');keep=m['keep'].astype('f4');kf=np.maximum(G(keep,.9),keep);lamp=m['lamp'].astype('f4');H,W=b.shape[:2]
c0=np.asarray(Image.open('empire/release/clan-empire-preview/assets/scenes/camp-0.webp').convert('RGB')).astype('f4')
yy,xx=np.mgrid[:H,:W].astype('f4');q=(ss(252,264,xx)*(1-ss(296,312,xx))*ss(470,520,yy)*(1-ss(640,668,yy))*(1-kf)*.85)[...,None];b=b*(1-q)+c0*np.float32((.8,.86,.95))*q      # the forest instead of the side tower
K=.5043;x,y=round(268.3+K*X0),round(162+K*Y0)
tone=lambda c:(c/255)**1.02*255*np.float32((1,.99,.98))
t=lay(b,'night',K,x,y,kf,.6,tone);f=foot_of('day',K,x,y,W)
t=growth(t,c0,f,[(318,436,300,655,52,22),(424,530,300,655,48,20),(516,634,360,662,44,14),(764,850,700,668,44,13)],kf,tone=1.0,lo=26,hi=58)
lf=G(lamp,.6)[...,None];d=np.hypot(xx-303,yy-655);t=t+np.float32((120,62,14))*(np.exp(-(d/16)**2)*.5+np.exp(-(d/42)**2)*.22)[...,None]*(1-kf[...,None]);t=t*(1-lf)+a*lf
Image.fromarray(t.clip(0,255).round().astype('u1')).save('nighty/camp-3n.png')
i=Image.open('nighty/camp-3n.png');i.crop((0,130,1024,1100)).resize((1536,1455),3).save('nighty/g1.png');i.crop((200,440,1024,800)).resize((1648,720),3).save('nighty/g2.png')
_,al=sprite('day',K);h,w=al.shape;Image.fromarray(np.dstack([np.zeros((h,w,3),'f4'),al*255]).round().astype('u1')).save('day/castle-n.png')
