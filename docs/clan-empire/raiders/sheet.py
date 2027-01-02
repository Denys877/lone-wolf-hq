# The wolves of cut.py as the game takes them.
#   python3 sheet.py FOLDER ASSETS   writes ASSETS/map/raiders.webp, ASSETS/hall/raider.webp (the card), ASSETS/hall/archers.webp
# (the yard: a column for each of two wolves; drawn, just shot, the arrow alone) and its twin in ASSETS/hall/night.
# Prints CELLS of map-raiders.mjs: [x,y,w,h,foot x,foot y] of every picture, attackers (from behind) first, then defenders.
import sys,json,numpy as np
from PIL import Image
D,A=sys.argv[1:3];S=.345
FOOT={'f-a':(315,640),'f-b':(905,642),'f-c':(1620,632),'b-a':(300,652),'b-b':(890,654),'b-c':(1650,642)}   # the middle between the feet, on the ground
def small(name,s,box=None):
    im=Image.open(f'{D}/{name}.png');w,h=round(im.width*s),round(im.height*s);p=np.asarray(im).astype('f4');al=p[...,3:]/255
    q=np.dstack([p[...,:3]*al,p[...,3:]]);q=np.dstack([np.asarray(Image.fromarray(q[...,i]).resize((w,h),Image.LANCZOS)) for i in range(4)]);al=np.maximum(q[...,3:]/255,1e-3)
    o=np.dstack([q[...,:3]/al,q[...,3:]]).clip(0,255).round().astype('u1');o[o[...,3]<5]=0;im=Image.fromarray(o);b=im.getbbox();return im.crop(b),b
if __name__=='__main__':
    cells=[];pics=[]
    for v in 'bf':
        row=[]
        for k in 'abc':
            for t in ('','-shot'):
                im,b=small(f'{v}-{k}{t}',S);x,y=FOOT[f'{v}-{k}'];row.append((im,round(x*S-b[0]),round(y*S-b[1])))
        a,_=small(f'{v}-arrow',.3);p=np.asarray(a).astype('f4');p[...,:3]=p[...,:3]*1.35+22;a=Image.fromarray(p.clip(0,255).round().astype('u1'))   # light enough to be seen in the air
        row.append((a,a.width,a.height//2));cells.append(row)
    flat=sorted(((im.height,i,j) for i,r in enumerate(cells) for j,(im,_,_) in enumerate(r)),reverse=True);at={};X=Y=H=0;W=1180
    for h,i,j in flat:
        w=cells[i][j][0].width
        if X+w>W:X=0;Y+=H+2;H=0
        at[i,j]=(X,Y);X+=w+2;H=max(H,h)
    o=Image.new('RGBA',(W,Y+H))
    for (i,j),p in at.items():o.paste(cells[i][j][0],p)
    o.save(f'{A}/map/raiders.webp',quality=78,method=6,alpha_quality=90)
    print(o.size);print(json.dumps([[[*at[i,j],im.width,im.height,x,y] for j,(im,x,y) in enumerate(r)] for i,r in enumerate(cells)],separators=(',',':')))
    im,_=small('f-a',.62);im.save(f'{A}/hall/raider.webp',quality=80,method=6,alpha_quality=92);print('card',im.size)
    # the yard: cells of one size, the ground at the bottom, the middle between the feet in the same place
    K=.24;CW,CH,FX=134,164,62;BOW={'a':192,'c':309};BACK={'a':385,'c':1752}
    o=Image.new('RGBA',(CW*2,CH*3))
    for i,k in enumerate('ac'):
        x,y=FOOT[f'b-{k}']
        for j,t in enumerate(('','-shot')):
            im,b=small(f'b-{k}{t}',K);o.alpha_composite(im,(round(i*CW+FX-x*K+b[0]),round((j+1)*CH-4-y*K+b[1])))
        im=Image.open(f'{D}/b-arrow.png');im=im.resize((round(185*K),5),Image.LANCZOS);o.alpha_composite(im,(round(i*CW+FX+(BACK[k]-x)*K),round(3*CH-4-(y-BOW[k])*K-3)))
    o.save(f'{A}/hall/archers.webp',quality=80,method=6,alpha_quality=90);print('yard',o.size)
    p=np.asarray(o).astype('f4');g=p[...,:3].mean(2,keepdims=True);n=(p[...,:3]*.72+g*.28)*np.float32((.56,.64,.84))-np.float32((3,2,-3))
    Image.fromarray(np.dstack([n,p[...,3]]).clip(0,255).round().astype('u1')).save(f'{A}/hall/night/archers.webp',quality=80,method=6,alpha_quality=90)
