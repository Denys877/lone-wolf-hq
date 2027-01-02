import sys;sys.path.insert(0,'nighty');sys.path.insert(0,'court')
from fort import *
from clean import lama,dil
b=np.asarray(Image.open('day/t0.png').convert('RGB')).astype('f4');m=np.load('day/tmask.npz');keep=m['keep'].astype('f4');kf=np.maximum(G(keep,.9),keep)
K=.5043;x,y=round(268.3+K*X0),round(162+K*Y0)-26;W=1024
z=np.zeros(b.shape[:2],'u1');z[655:700,314:334]=1;c=b[600:760,250:420].astype('u1').copy();b[600:760,250:420]=lama(c,z[600:760,250:420])      # the foot of a post of the hall
b0=b.copy()
tone=lambda c:(c/255)**1.06*255*np.float32((.97,.97,.985))
b=path(b,[(632,668),(766,676),(756,704),(716,728),(690,736),(622,734),(618,716),(630,700)],(350,768,160,80),kf,13)
t=lay(b,'day',K,x,y,kf,.5,tone);f=foot_of('day',K,x,y,W)
t=growth(t,b0,f,[(318,430,318,640,60,26),(418,520,420,642,60,24),(508,634,500,646,56,17),(760,860,640,642,50,14)],kf,tone=1.12)
Image.fromarray(t.clip(0,255).astype('u1')).save('day/t3n.png')
o=Image.open('day/t3n.png');o.crop((200,420,1024,860)).resize((1648,880),3).save('nighty/g3.png')
