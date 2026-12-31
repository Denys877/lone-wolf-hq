# Packs the mountains and the bridges of the map: relief.py PEAKS_DIR BRIDGES_DIR FOREST.webp OUT_DIR [REEDS_DIR [PEAKS_DIR of larger pictures: only the near ones are made]]
import sys
from PIL import Image,ImageFilter
import numpy as np
P,B,F,OUT=sys.argv[1:5];forest=Image.open(F).convert("RGBA");TREE={"a1":[0,0,144,272],"a2":[146,0,119,272],"a3":[267,0,160,272],"b1":[429,0,195,272],"b3":[784,0,178,272],"c1":[0,274,201,210],"d1":[825,376,115,108],"d2":[942,390,128,94]}
def grade(m,lo,hi,sat,cast,foot=0):
    a=np.asarray(m).astype(float);rgb,al=a[...,:3],a[...,3:];l=rgb@[.3,.59,.11];s=al[...,0]>200;p,q=np.percentile(l[s],[2,99]);f=(np.clip((l-p)/(q-p),0,1.1)*(hi-lo)+lo)/np.maximum(l,4);rgb=np.clip(rgb*f[...,None],0,255);g=(rgb@[.3,.59,.11])[...,None];rgb=np.clip(g+(rgb-g)*sat,0,255)*cast
    if foot:rgb*=1-foot*np.clip((np.linspace(0,1,m.height)[:,None,None]-.78)/.22,0,1)
    return Image.fromarray(np.dstack([np.clip(rgb,0,255),al]).astype("uint8")).filter(ImageFilter.UnsharpMask(.8,70,2))
# name, width of the cell, trees at the foot: cell, place in shares of the picture, height in shares of its width
ROWS=[[("p1",600,"a1 .07 .95 .12,a2 .12 .98 .09,b1 .92 .95 .11,d1 .3 1 .04,d2 .7 1 .04,a3 .84 .98 .08"),("p2",600,"a3 .06 .95 .11,a1 .5 .99 .1,a2 .55 1 .08,d2 .25 1 .04,b3 .94 .93 .11"),("p3",600,"b1 .06 .95 .11,a2 .8 .98 .1,a1 .86 .95 .12,d1 .5 1 .04,a3 .17 .98 .08")],
[("p4",560,"a2 .04 .92 .12,a1 .1 .97 .1,c1 .86 .97 .1,d2 .4 1 .04"),("f1",640,"a1 .04 .95 .11,a2 .97 .94 .11,b1 .91 .99 .09,d1 .13 1 .04"),("f2",640,"b1 .05 .96 .11,a1 .95 .94 .12,a3 .11 1 .08,d2 .87 1 .04")],
[("r1",500,"a1 .3 .97 .13,a3 .36 .99 .1,b1 .95 .92 .13,d1 .62 1 .05"),("g1",500,"a1 .5 .75 .13,a2 .43 .86 .1,b3 .56 .88 .12,d1 .48 .98 .05,d2 .9 1 .05"),("r2",480,"a2 .08 .95 .13,c1 .9 .95 .12,d1 .4 1 .05")],
[("r3",380,"a1 .1 .93 .16,d2 .8 .98 .07"),("r4",380,"a2 .92 .93 .17,a1 .84 .99 .13,d1 .12 .98 .07"),("c1",260,"a3 .9 .95 .24,d1 .15 .98 .1")]]
def place(rows,src,make):
    y=0;parts=[];cells={}
    for row in rows:
        x=0;h=0
        for r in row:
            m=make(src,*r);parts.append((m,x,y));cells[r[0]]=[x,y,m.width,m.height];x+=m.width+2;h=max(h,m.height)
        y+=h+2
    im=Image.new("RGBA",(max(x+m.width for m,x,_ in parts),y));[im.paste(m,(x,y)) for m,x,y in parts];return im,cells
def peak(src,n,w,trees):
    m=Image.open(f"{src}/{n}.png").convert("RGBA");m=m.crop(m.getchannel("A").point(lambda v:255*(v>40)).getbbox());m=m.resize((w,round(m.height*w/m.width)),Image.LANCZOS);m=grade(m,3,224 if n[0]=="p" else 146,.95,np.array([.99,1,.99]),.3);a=np.asarray(m).astype(float);l=a[...,:3].mean(2,keepdims=True);a[...,:3]*=np.where(l<150,.8+.2*l/150,1);m=Image.fromarray(np.clip(a,0,255).astype("uint8"))
    top=round(w*.09);o=Image.new("RGBA",(w,m.height+top));o.paste(m,(0,top));a=np.asarray(o).copy();a[...,3][a[...,3]<20]=0;o=Image.fromarray(a)
    for t in sorted(trees.split(","),key=lambda t:float(t.split()[2])):
        c,x,y,h=t.split();u,v,p,q=TREE[c];H=round(float(h)*w);t=forest.crop((u,v,u+p,v+q)).resize((round(p*H/q),H),Image.LANCZOS);X=min(max(round(float(x)*w-t.width/2),0),w-t.width);Y=min(round(top+float(y)*m.height-H),o.height-H);l=Image.new("RGBA",o.size);l.paste(t,(X,Y));o=Image.alpha_composite(o,l)
    return o.crop((0,o.getbbox()[1],w,o.height))
def bridge(src,n,k):
    m=Image.open(f"{src}/{n}.png").convert("RGBA");b=m.getchannel("A").point(lambda v:255*(v>14)).getbbox();g=grade(m.crop(b),6,184 if n[0]=="s" else 158,.85,np.array([1,1,1]))
    a=np.asarray(g).copy();a[...,3][a[...,3]<14]=0;s=g=Image.fromarray(a);g=g.resize((round(g.width*k),round(g.height*k)),Image.LANCZOS);mid[n]=[round((450-b[0])*k,1),round((510-b[1])*k,1)];return g
mid={};NEAR=1.5
if len(sys.argv)>6:P=sys.argv[6];im,c=place([[(n,round(w*NEAR),t) for n,w,t in r] for r in ROWS],P,peak);im.save(OUT+"/peaks-near.webp",quality=52,alpha_quality=40,method=6);print(im.size,"{"+",".join(f"{k}:{v}".replace(" ","") for k,v in c.items())+"}");sys.exit()
im,c=place(ROWS,P,peak);im.save(OUT+"/peaks.webp",quality=62,alpha_quality=50,method=6);print(im.size,"{"+",".join(f"{k}:{v}".replace(" ","") for k,v in c.items())+"}")
k=.86;im,c=place([[("s0",k),("s1",k)],[("s2",k),("s3",k),("w2",k)],[("w0",k),("w1",k),("w3",k)],[(n+"r",.4) for n in ("s0","s1","s2","s3","w0","w1","w2","w3")]],B,bridge);im.save(OUT+"/bridges.webp",quality=70,alpha_quality=60,method=6);print(im.size,"{"+",".join(f"{k}:{v+mid[k]}".replace(" ","") for k,v in c.items())+"}")
# Reeds, water lilies and boulders of the shores
R=sys.argv[5] if len(sys.argv)>5 else "re"
def plant(src,n,h):
    m=Image.open(f"{R if n[0] in 'kl' else P}/{n}.png").convert("RGBA");m=m.crop(m.getchannel("A").point(lambda v:255*(v>40)).getbbox());m=m.resize((round(m.width*h/m.height),h),Image.LANCZOS)
    m=grade(m,6,{"k":150,"l":168}.get(n[0],138),.8,np.array([.97,1,.95]) if n[0]!="b" else np.array([.98,1,1]),0 if n[0]=="l" else .35);a=np.asarray(m).copy();a[...,3][a[...,3]<20]=0;return Image.fromarray(a)
im,c=place([[("k1",190),("k2",160),("k3",190),("k4",120)],[("b1",130),("b2",120),("b3",110),("b4",125)],[("l1",96),("l2",84)]],None,plant);im.save(OUT+"/shore.webp",quality=72,alpha_quality=60,method=6);print(im.size,"{"+",".join(f"{k}:{v}".replace(" ","") for k,v in c.items())+"}")
