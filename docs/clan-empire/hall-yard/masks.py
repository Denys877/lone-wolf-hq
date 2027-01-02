import sys;sys.path.insert(0,'ld')
import numpy as np,cv2
from sam import Sam
from PIL import Image
# box, positive points, negative points, in the pixels of the concept
O={'club':((125,60,388,278),[(260,180),(160,165),(270,90),(255,255)],[(300,290),(100,240)]),
'hall':((445,2,945,322),[(705,100),(500,90),(890,90),(705,280),(500,250),(900,250),(595,130),(810,130)],[(420,200),(960,100),(705,335)]),
'ward':((968,52,1190,290),[(1080,130),(1080,250),(1010,230),(1150,230)],[(1200,250),(1000,300)]),
'saw':((1230,74,1416,246),[(1320,120),(1315,190),(1380,215),(1260,190)],[(1230,260)]),
'range':((150,325,534,612),[(350,400),(170,480),(520,480),(340,545),(240,580)],[]),
'well':((575,322,818,490),[(697,420),(600,470),(800,370),(697,350)],[]),
'bar':((888,308,1240,600),[(1065,450),(930,500),(1205,500),(930,350),(1180,350),(1070,560)],[(860,500),(1260,500)]),
'gate':((515,725,930,960),[(725,880),(575,860),(870,860),(575,760),(870,760)],[(450,960),(725,970)])}
out={}
for n in ('wood','stone'):
    im=np.asarray(Image.open(f'court/{n}.jpg').convert('RGB'));s=Sam(im);v=im.copy()
    for i,(k,(b,p,q)) in enumerate(O.items()):
        m=s(p,q,b)>0;c,l,st,_=cv2.connectedComponentsWithStats(m.astype('u1'));m=np.isin(l,[j for j in range(1,c) if st[j,4]>300])
        out[n+k]=m;e=cv2.morphologyEx(m.astype('u1'),cv2.MORPH_GRADIENT,np.ones((3,3)))>0
        v[~m]=v[~m] if 0 else v[~m];v[e]=(255,0,255) if i%2 else (0,255,255)
    Image.fromarray(v).save(f'court/m-{n}.png')
np.savez_compressed('court/masks.npz',**out)
