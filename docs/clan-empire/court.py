"""Everything around the palace, made once: the old road, the guards, the lantern and the name plate.
court.py ASSETS TEXTURES LAMP.png OUT — the stone is «Grey Stone Path», the cage of the lantern «Street Lamp 01» (Poly Haven, CC0)."""
import sys,math
import numpy as np
from PIL import Image,ImageFilter,ImageEnhance,ImageDraw
import pack
A,TX,LAMP,OUT=sys.argv[1:5];rng=np.random.default_rng(7)
def noise(h,w,cell):
    g=rng.random((h//cell+3,w//cell+3)).astype('f4');return np.asarray(Image.fromarray(g).resize((w,h),Image.BICUBIC))
smooth=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
save=lambda im,name,q=82:im.save(f'{OUT}/{name}.webp',quality=q,method=6,alpha_quality=85)
lamp=Image.open(LAMP).convert('RGBA');lamp=lamp.crop(lamp.getbbox());LH=300;lamp=lamp.resize((round(lamp.width*LH/lamp.height),LH),Image.LANCZOS)
# --- the road: 720 x 860 units of the map from 200 below the gate
P=.75;W,H=int(720*P),int(860*P);yy,xx=np.mgrid[0:H,0:W].astype('f4');y=yy/P+200;x=xx/P-360
soft=lambda v:sum(np.interp(y+d,[200,460,610,790,1060],v) for d in range(-60,61,12))/11
mid=soft([0,0,48,4,-26])
half=soft([256,190,122,114,110])
tw,th=int(400*P),int(250*P)
tile=np.asarray(Image.open(f'{TX}/grey_stone_path_d.img').convert('RGB').resize((tw,th),Image.LANCZOS)).astype('f4')
hi=Image.open(f'{TX}/grey_stone_path_h.img');hi=np.asarray(hi).astype('f4');hi=hi if hi.ndim==2 else hi[...,0]
hi=np.asarray(Image.fromarray(hi).resize((tw,th),Image.BILINEAR));hi=(hi-np.percentile(hi,3))/(np.percentile(hi,97)-np.percentile(hi,3));hi=np.clip(hi,0,1)
u=((x+360-mid)*P).astype(int)%tw;v=yy.astype(int)%th
rgb,z=tile[v,u],hi[v,u]
rgb=(rgb-rgb.mean((0,1)))*1.25+np.array([80,78,80]);patch=noise(H,W,60);rgb*=(.78+.42*patch)[...,None]
rgb+=np.array([26,17,6])*smooth(.55,.9,noise(H,W,70))[...,None]
dy=np.roll(z,2,0)-np.roll(z,-2,0);rgb*=np.clip(1-dy*.55,.55,1.5)[...,None]
e=np.abs(x-mid)/half+(noise(H,W,34)-.5)*.34+(noise(H,W,12)-.5)*.16;e=np.maximum(e,(y-850)/190+(noise(H,W,30)-.5)*.5+.15)
moss=smooth(.45,.95,e)*(1-smooth(.25,.7,z))*.8;rgb=rgb*(1-moss[...,None])+np.array([58,62,30])*moss[...,None]
a=smooth(.0,.35,(1-e)*1.9+z-.62)
earth=smooth(1.35,.7,e)*.5;al=a+earth*(1-a);rgb=(rgb*a[...,None]+np.array([38,31,22])*(earth*(1-a))[...,None])/np.maximum(al,1e-3)[...,None]
al*=smooth(200,300,y)
road=Image.fromarray(np.dstack([np.clip(rgb,0,255),al*255]).astype('u1'),'RGBA')
# Shadows of the four lanterns fall the way the shadows of the towers do.
hgt=175;k=hgt*P/LH
for lx,ly in ((-222,452),(222,452),(-150,770),(160,770)):
    ox,oy=(lx+360)*P,(ly-200)*P;sh=Image.new('L',(W,H))
    # from the road back to the lantern: up the lantern is to the right and away
    m=lamp.getchannel('A').transform((W,H),Image.AFFINE,(1/k,2/k,lamp.width/2-ox/k-2*oy/k,0,1/(.24*k),LH-oy/(.24*k)),Image.BICUBIC).filter(ImageFilter.GaussianBlur(2.2))
    d=ImageDraw.Draw(m);d.ellipse([ox-17,oy-9,ox+20,oy+3],fill=255);m=m.filter(ImageFilter.GaussianBlur(2))
    dark=Image.new('RGBA',(W,H),(14,10,18,0));dark.putalpha(m.point(lambda v:int(v*.5)));road.alpha_composite(dark)
save(road,'palace-road',74);save(lamp,'palace-lamp',86)
# --- the guards: the swordsman stands, then ten steps, from the front and from behind; the spearman stands
pack.N=10;C=(146,196)
def cells(r,stand=False):
    fs,g=pack.frames(r,stand);x=r['hips'][0][0]+pack.OX-pack.LEFT-6;y=g+pack.OY-pack.TOP
    return [f.transform((C[0]*4,C[1]*4),Image.AFFINE,(1,0,x*4,0,1,y*4)).resize(C,Image.LANCZOS) for f in (fs[:1] if stand else fs)]
s=Image.new('RGBA',(C[0]*12,C[1]*2))
for j,n in enumerate(('lead_down','lead_up')):
    for i,f in enumerate(cells(pack.R[n],True)+cells(pack.R[n])):s.alpha_composite(f,(i*C[0],j*C[1]))
s.alpha_composite(cells(pack.R['spear_down'],True)[0],(11*C[0],0));save(s,'palace-guard',74)
# --- the plate: the frame of the menu in gold on dark metal, and the ring for the crest
def gild(im,lift=1.):
    a=np.asarray(im.convert('RGBA')).astype('f4');c=a[...,:3];l=c.max(-1);sat=(l-c.min(-1))/np.maximum(l,1)
    t=np.clip(l/255*lift,0,1)[...,None];ramp=np.array([[14,11,12],[74,46,18],[176,120,46],[236,190,98],[255,240,196]],'f4');q=np.clip(t[...,0]*4,0,3.999);i=q.astype(int);f=(q-i)[...,None]
    g=ramp[i]*(1-f)+ramp[i+1]*f;return Image.fromarray(np.dstack([g,a[...,3]]).clip(0,255).astype('u1'),'RGBA')
dock=Image.open(A+'/../ui/dock.webp').convert('RGBA');w,h=dock.size;plate=gild(dock,1.12);px=np.asarray(plate).astype('f4').copy()
Y,X=np.mgrid[0:h,0:w].astype('f4')
# Dark brushed metal inside the frame; the black corners around it go away.
dark=Image.fromarray(((np.asarray(dock).astype('f4')[...,:3].max(-1)>46)&(np.asarray(dock)[...,3]>40)).astype('u1')*255).filter(ImageFilter.MaxFilter(3))
def flood(x,y):
    q=dark.copy();ImageDraw.floodfill(q,(x,y),128);return np.asarray(Image.fromarray(((np.asarray(q)==128)*255).astype('u1')).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.5))).astype('f4')/255
inner=flood(w//2,h//2+10);
out=Image.new('L',(w,h),255);ImageDraw.Draw(out).polygon([(4,133),(40,74),(76,58),(96,45),(692,45),(712,58),(748,74),(784,133),(748,193),(712,209),(692,221),(96,221),(76,209),(40,193)],fill=0)
out=np.asarray(out.filter(ImageFilter.GaussianBlur(1))).astype('f4')/255*(np.asarray(dark)==0);px[...,3]*=1-out
grain=np.asarray(Image.fromarray(noise(h,w//40,2)).resize((w,h),Image.BICUBIC))
base=(30+14*np.sin((Y-84)/106*math.pi)+10*(grain-.5)+16*np.exp(-((X-w*.38-(Y-84)*.6)/70)**2))[...,None]*np.array([.98,.95,1.06])
px[...,:3]=px[...,:3]*(1-inner[...,None])+base*inner[...,None]
plate=Image.fromarray(px.clip(0,255).astype('u1'),'RGBA')
ring=gild(Image.open(A+'/../ui/crest.webp'),1.2);R=np.asarray(ring).copy();hh,ww=R.shape[:2];Y,X=np.mgrid[0:hh,0:ww];d=np.hypot((X-ww/2)/(ww/2),(Y-hh/2)/(hh/2));m=smooth(.80,.72,d)[...,None]
R[...,:3]=(R[...,:3]*(1-m)+np.array([24,20,24])*(1.25-.5*d[...,None])*m).clip(0,255);ring=Image.fromarray(R.astype('u1'),'RGBA')
o=Image.new('RGBA',(w+ww+4,h));o.alpha_composite(plate);o.alpha_composite(ring,(w+4,0));print('plate',o.size,'dock',dock.size,'ring',ring.size,'lamp',lamp.size)
save(o,'palace-plate',86)
