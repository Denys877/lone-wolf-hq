# Packs the mountains and the bridges of the map: relief.py PEAKS_DIR BRIDGES_DIR FOREST.webp OUT_DIR
import sys
from PIL import Image,ImageFilter
import numpy as np
P,B,F,OUT=sys.argv[1:];forest=Image.open(F).convert("RGBA");TREE={"a1":[0,0,144,272],"a2":[146,0,119,272],"a3":[267,0,160,272],"b1":[429,0,195,272],"b3":[784,0,178,272],"c1":[0,274,201,210],"d1":[825,376,115,108],"d2":[942,390,128,94]}
def grade(m,lo,hi,sat,cast,foot=0):
    a=np.asarray(m).astype(float);rgb,al=a[...,:3],a[...,3:];l=rgb@[.3,.59,.11];s=al[...,0]>200;p,q=np.percentile(l[s],[2,99]);f=(np.clip((l-p)/(q-p),0,1.1)*(hi-lo)+lo)/np.maximum(l,4);rgb=np.clip(rgb*f[...,None],0,255);g=(rgb@[.3,.59,.11])[...,None];rgb=np.clip(g+(rgb-g)*sat,0,255)*cast
    if foot:rgb*=1-foot*np.clip((np.linspace(0,1,m.height)[:,None,None]-.78)/.22,0,1)
    return Image.fromarray(np.dstack([np.clip(rgb,0,255),al]).astype("uint8")).filter(ImageFilter.UnsharpMask(.8,70,2))
# name, width of the cell, trees at the foot: cell, place in shares of the picture, height in shares of its width
W=1290
ROWS=[[("p1",430,"a1 .1 .93 .17,a2 .17 .97 .13,b1 .9 .95 .15,d1 .3 1 .05,d2 .7 1 .05"),("p2",430,"a3 .06 .95 .15,a1 .5 .99 .13,a2 .56 1 .1,d2 .25 1 .05,b3 .94 .93 .15"),("p3",424,"b1 .07 .95 .15,a2 .8 .98 .14,a1 .86 .95 .17,d1 .5 1 .05")],
[("p4",420,"a2 .04 .92 .15,a1 .12 .97 .12,c1 .84 .97 .13,d2 .4 1 .05"),("r1",430,"a1 .3 .97 .15,a3 .36 .99 .11,b1 .95 .92 .15,d1 .62 1 .05"),("g1",430,"a1 .5 .72 .15,a2 .43 .84 .12,b3 .56 .86 .14,d1 .48 .98 .05,d2 .9 1 .05")],
[("f1",440,"a1 .05 .93 .15,a2 .95 .93 .15,b1 .88 .98 .12,d1 .16 1 .05"),("f2",440,"b1 .05 .95 .15,a1 .93 .93 .16,a3 .12 1 .11,d2 .84 1 .05"),("r2",400,"a2 .08 .95 .15,c1 .9 .95 .14,d1 .4 1 .05")],
[("r3",300,"a1 .1 .93 .18,d2 .8 .98 .07"),("r4",300,"a2 .92 .93 .2,a1 .84 .99 .15,d1 .12 .98 .07"),("c1",220,"a3 .9 .95 .24,d1 .15 .98 .1")]]
def place(rows,src,make):
    y=0;parts=[];cells={}
    for row in rows:
        x=0;h=0
        for r in row:
            m=make(src,*r);parts.append((m,x,y));cells[r[0]]=[x,y,m.width,m.height];x+=m.width+2;h=max(h,m.height)
        y+=h+2
    im=Image.new("RGBA",(max(x+m.width for m,x,_ in parts),y));[im.paste(m,(x,y)) for m,x,y in parts];return im,cells
def peak(src,n,w,trees):
    m=Image.open(f"{src}/{n}.png").convert("RGBA");m=m.crop(m.getchannel("A").point(lambda v:255*(v>40)).getbbox());m=m.resize((w,round(m.height*w/m.width)),Image.LANCZOS);m=grade(m,4,212 if n[0]=="p" else 132,.95,np.array([.99,1,.99]),.3);a=np.asarray(m).astype(float);l=a[...,:3].mean(2,keepdims=True);a[...,:3]*=np.where(l<150,.8+.2*l/150,1);m=Image.fromarray(np.clip(a,0,255).astype("uint8"))
    top=round(w*.09);o=Image.new("RGBA",(w,m.height+top));o.paste(m,(0,top));a=np.asarray(o).copy();a[...,3][a[...,3]<20]=0;o=Image.fromarray(a)
    for t in sorted(trees.split(","),key=lambda t:float(t.split()[2])):
        c,x,y,h=t.split();u,v,p,q=TREE[c];H=round(float(h)*w);t=forest.crop((u,v,u+p,v+q)).resize((round(p*H/q),H),Image.LANCZOS);X=min(max(round(float(x)*w-t.width/2),0),w-t.width);Y=min(round(top+float(y)*m.height-H),o.height-H);l=Image.new("RGBA",o.size);l.paste(t,(X,Y));o=Image.alpha_composite(o,l)
    return o.crop((0,o.getbbox()[1],w,o.height))
def bridge(src,n,k):
    m=Image.open(f"{src}/{n}.png").convert("RGBA");b=m.getchannel("A").point(lambda v:255*(v>14)).getbbox();g=grade(m.crop(b),6,176 if n[0]=="s" else 140,.85,np.array([1,1,1]))
    a=np.asarray(g).copy();a[...,3][a[...,3]<14]=0;s=g=Image.fromarray(a);g=g.resize((round(g.width*k),round(g.height*k)),Image.LANCZOS);mid[n]=[round((450-b[0])*k,1),round((510-b[1])*k,1)];return g
mid={};im,c=place(ROWS,P,peak);im.save(OUT+"/peaks.webp",quality=66,alpha_quality=60,method=6);print(im.size,"{"+",".join(f"{k}:{v}".replace(" ","") for k,v in c.items())+"}")
im,c=place([[("s0",.62),("s1",.62),("s2",.62),("s3",.62)],[("w0",.62),("w1",.62),("w2",.62),("w3",.62)]],B,bridge);im.save(OUT+"/bridges.webp",quality=76,alpha_quality=70,method=6);print(im.size,"{"+",".join(f"{k}:{v+mid[k]}".replace(" ","") for k,v in c.items())+"}")
