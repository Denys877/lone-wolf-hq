import sys;sys.path.insert(0,'ld')
import numpy as np,cv2
from sam import Sam
from PIL import Image
out={}
for n in ('wood','stone'):
    im=np.asarray(Image.open(f'court/{n}2.png').convert('RGB'));v=im.copy()
    for k,(x0,x1) in {'L':(56,520),'R':(926,1350)}.items():
        y0,y1=800,972;c=np.ascontiguousarray(im[2*y0:2*y1,2*x0:2*x1]);s=Sam(c);w=2*(x1-x0)
        pos=[(w*f,2*(880-y0)) for f in (.06,.25,.45,.65,.85,.95)]+[(w*f,2*(905-y0)) for f in (.15,.5,.8)];neg=[(w*f,2*(818-y0)) for f in (.1,.5,.9)]+[(w*f,2*(966-y0)) for f in (.1,.5,.9)]
        m=s(pos,neg,(2,2*(832-y0),w-2,2*(950-y0)));out[n+k]=m.astype('f4');e=cv2.morphologyEx((m>0).astype('u1'),cv2.MORPH_GRADIENT,np.ones((3,3),'u1'))>0;v[2*y0:2*y1,2*x0:2*x1][e]=(255,0,255)
    Image.fromarray(v[1600:1944]).resize((1448,172)).save(f'court/wm-{n}.png');Image.fromarray(v[1600:1944,100:1060]).save(f'court/wmz-{n}.png')
np.savez_compressed('court/wall.npz',**out)
