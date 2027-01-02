# The tall day painting without the wolf, the backpack and the flame: those are alive in the game.
import sys;sys.argv=['x'];sys.path.insert(0,'court')
import numpy as np,cv2,time,torch
from PIL import Image
from clean import lama,dil
torch.set_num_threads(3)
im=np.asarray(Image.open('day/234.jpg').convert('RGB')).copy();src=im.copy();H,W=im.shape[:2]
def poly(*p):
    m=np.zeros((H,W),'u1');cv2.fillPoly(m,[np.int32(q) for q in p],1);return m
WOLF=[(232,690),(243,666),(262,690),(285,690),(300,670),(306,712),(316,770),(312,785),(345,800),(354,830),(352,905),(378,935),(390,990),(406,1005),(424,1020),(424,1055),(414,1080),(396,1150),(402,1185),(434,1225),(438,1246),(350,1252),(338,1190),(330,1130),(300,1130),(287,1258),(276,1258),(250,1250),(246,1262),(182,1260),(180,1220),(150,1222),(90,1150),(70,1090),(33,1102),(33,1060),(78,960),(112,880),(98,850),(104,812),(135,778),(200,745),(204,712)]
BAG=[(850,1090),(852,1060),(870,1048),(935,1040),(960,1050),(962,1070),(985,1085),(998,1130),(1002,1205),(975,1222),(890,1228),(872,1210),(860,1215),(852,1180),(860,1120)]
def go(m,p=170):
    global im
    ys,xs=np.nonzero(m);y0,y1,x0,x1=max(0,ys.min()-p),min(H,ys.max()+p),max(0,xs.min()-p),min(W,xs.max()+p);im[y0:y1,x0:x1]=lama(im[y0:y1,x0:x1],m[y0:y1,x0:x1])
t=time.time();w=dil(poly(WOLF),11);b=dil(poly(BAG),7)
go(b,130)
def quad(s,d,size=(W,H)):return cv2.getPerspectiveTransform(np.float32(s),np.float32(d))
# the second leg of the board stands behind the wolf
leg=im[772:884,44:76].copy();legm=np.zeros((H,W),'u1');im[758:870,190:222]=leg;legm[758:870,193:219]=1
body=poly([(74,1094),(440,1082),(440,1210),(74,1238)])
m=np.clip(np.maximum(w,poly([(165,1060),(425,1060),(425,1262),(165,1262)]))*(1-legm.astype(int)),0,1).astype('u1')
go(m,190);print('up',round(time.time()-t))
# bark of the log with the notches, the notches healed, laid on the log of the wolf between its two own ends
z=src[790:970,500:890].copy();zm=np.zeros(z.shape[:2],'u1');zm[846-790:920-790,552-500:808-500]=1;zm=zm*(((cv2.GaussianBlur(z,(0,0),9).astype(int).sum(2)-z.astype(int).sum(2))>26).astype('u1'));zm=dil(zm,4)
z=lama(z,zm);Image.fromarray(z).save('day/bark.png')
M=quad([(560-500,830-790),(815-500,842-790),(815-500,934-790),(560-500,903-790)],[(80,1095),(440,1081),(440,1212),(80,1238)])
bark=cv2.warpPerspective(z,M,(W,H),flags=cv2.INTER_CUBIC).astype('f4')
ref=src[1100:1200,412:460].reshape(-1,3).astype('f4');now=bark[1100:1200,120:400].reshape(-1,3);bark=cv2.GaussianBlur(bark,(0,0),.8);bark=((bark-now.mean(0))/now.std(0)*ref.std(0)*.66+ref.mean(0)*np.float32([1.02,1.0,.98])).clip(0,255)
xx,yy=np.meshgrid(np.arange(W),np.arange(H));t01=lambda a,b_,x:np.clip((x-a)/(b_-a),0,1)
k=body.astype('f4')*t01(100,116,xx)*(1-t01(404,424,xx));k=cv2.GaussianBlur(k,(0,0),1.2)[...,None]
im=(im*(1-k)+bark*k).clip(0,255).astype('u1')
# the shade under the log
d=yy-(1238-(xx-80)*(1238-1212)/360);s=np.exp(-np.clip(d,0,99)/13)*(d>-3)*((xx>60)&(xx<455));s=cv2.GaussianBlur(s.astype('f4'),(0,0),2.5)[...,None];im=(im*(1-.62*s)).astype('u1')
# the healed ground gets the grain of the true one
g=src[1100:1290,520:700].astype('f4');g=g-cv2.GaussianBlur(g,(0,0),7);g=np.hstack([g,g[:,::-1]]);g=np.vstack([g,g[::-1]]);g=np.tile(g,(5,4,1))[:H,:W]
f=cv2.GaussianBlur((m*(1-body)).astype('f4'),(0,0),9)*t01(880,960,yy);im=(im+g*f[...,None]*.9).clip(0,255).astype('u1')
Image.fromarray(im).save('day/t-clean1.png');print(round(time.time()-t))
