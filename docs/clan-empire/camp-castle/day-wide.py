import sys;sys.path.insert(0,'nighty')
from fort import *
b=np.asarray(Image.open('day/w-0.png').convert('RGB')).astype('f4');H,W=b.shape[:2]
CLAN=[(1176,121),(1179,133),(1193,132),(1196,150),(1199,252),(1211,238),(1222,254),(1234,241),(1245,252),(1254,228),(1268,234),(1267,119),(1284,112),(1284,98),(1266,101),(1232,107),(1231,86),(1215,86),(1217,111)]
import re
src=open('day/wide.py').read();ns={}
for n in ('CLAN','TENT','BAR','GUIDE','BOARD'):exec(re.search(r'^'+n+r'=.*$',src,re.M).group(0),ns)
keep=np.zeros((H,W),'u1')
for n in ('CLAN','TENT','BAR','GUIDE','BOARD'):cv2.fillPoly(keep,[np.int32(np.float32(ns[n])*1.5)],1)
keep=keep.astype('f4');kf=np.maximum(G(keep,.9),keep);np.save('nighty/keepw.npy',keep.astype('u1'))
K=.5043*.79;x,y=1281,28;b0=b.copy()
tone=lambda c:(c/255)**1.06*255*np.float32((.97,.97,.985))
b=path(b,[(1560,436),(1668,444),(1664,462),(1620,476),(1566,474),(1556,462)],(1420,505,150,40),kf,10)
t=lay(b,'day',K,x,y,kf,.5,tone,grass=4);f=foot_of('day',K,x,y,W)
t=growth(t,b0,f,[(1318,1408,1308,392,46,20),(1398,1492,1418,394,46,20),(1482,1552,1470,396,30,13),(1664,1760,1578,392,40,12)],kf,tone=1.05)
Image.fromarray(t.clip(0,255).astype('u1')).save('day/w-3n.png');print(H,W)
Image.open('day/w-3n.png').crop((1000,0,2000,640)).resize((1600,1024),3).save('nighty/g1.png');Image.open('day/w-3n.png').crop((1230,300,1800,560)).resize((1710,780),3).save('nighty/g2.png')
