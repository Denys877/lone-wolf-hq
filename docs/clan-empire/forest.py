# Packs the twelve trees and bushes of the map into one picture: forest.py SHOTS OUT
import sys
from PIL import Image,ImageEnhance,ImageFilter
import numpy as np
src,out=sys.argv[1:]
# name: height of the cell; two rows
ROWS=[["a1","a2","a3","b1","b2","b3"],["c1","c2","c3","d1","d2","e1"]];H=[272,210];W=1226
# Darkest and lightest tone, saturation, colour of the light.
TONE={"a":((3,122),.6,[.92,1,1.06]),"b":((4,122),.62,[1,1,.98]),"c":((4,130),.72,[1.04,1,.92]),"d":((5,112),.66,[1,1,.95]),"e":((12,118),.7,[1,1,1])}
cells={};x=y=0;im=Image.new("RGBA",(W,sum(H)+2))
for row,h in zip(ROWS,H):
    x=0
    for n in row:
        m=Image.open(f"{src}/{n}.png").convert("RGBA");m=m.crop(m.getchannel("A").point(lambda v:255*(v>40)).getbbox())
        k={"d1":108,"d2":94}.get(n,h)/m.height;m=m.resize((round(m.width*k),round(m.height*k)),Image.LANCZOS)
        a=np.asarray(m).astype(float);rgb,al=a[...,:3],a[...,3]
        lum=rgb@[.3,.59,.11];solid=al>200;lo,hi=np.percentile(lum[solid],[2,98.5]);want,sat,cast=TONE[n[0]]
        f=(np.clip((lum-lo)/(hi-lo),0,1.15)**1.12*(want[1]-want[0])+want[0])/np.maximum(lum,4);rgb=np.clip(rgb*f[...,None],0,255)
        g=(rgb@[.3,.59,.11])[...,None];rgb=np.clip(g+(rgb-g)*sat,0,255)*cast
        # The foot of a tree sinks into the shade of the ground.
        t=np.linspace(0,1,m.height)[:,None,None];rgb*=1-.35*np.clip((t-.8)/.2,0,1)
        al=np.where(al<24,0,al)
        m=Image.fromarray(np.dstack([rgb,al]).astype("uint8")).filter(ImageFilter.UnsharpMask(.9,95,2))
        if x+m.width>W:sys.exit(f"row too wide {n} {x+m.width}")
        im.paste(m,(x,y+h-m.height));cells[n]=[x,y+h-m.height,m.width,m.height];x+=m.width+2
    y+=h+2
im.save(out,quality=74,alpha_quality=70,method=6,exact=False)
print("{"+",".join(f"{k}:{v}".replace(" ","")for k,v in cells.items())+"}")
