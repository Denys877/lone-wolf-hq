"""A seated stone wolf made from two painted wolves of the game: statue.py EVOLUTION PEDESTAL.png STONE.img OUT.png
The head, the chest with its golden mail and the front legs are those of the wolf of level 51; the back, the haunch
and the tail are the fur of the wolf of level 1, laid down the way a sitting wolf holds them."""
import sys,math
import numpy as np
from PIL import Image,ImageFilter,ImageDraw,ImageChops
E,PED,STONE,OUT=sys.argv[1:5];N=820
load=lambda n:Image.open(f'{E}/wolf_level_{n}.webp').convert('RGBA').resize((N,N),Image.LANCZOS)
fur,mail=load('01'),load('51')
def cut(im,poly,soft=2.5):
    m=Image.new('L',im.size,0);ImageDraw.Draw(m).polygon(poly,fill=255);o=im.copy();o.putalpha(ImageChops.multiply(o.getchannel('A'),m.filter(ImageFilter.GaussianBlur(soft))));return o
def lay(im,frm,to,deg,sx=1,sy=1,flip=False):
    """Turn by deg clockwise and stretch along the axes of the piece, so that the point frm comes to to."""
    a=math.radians(deg);c,s=math.cos(a),math.sin(a);sx=-sx if flip else sx
    # sheet -> piece
    A,B,C,D=c/sx,s/sx,-s/sy,c/sy
    return im.transform((N,N),Image.AFFINE,(A,B,frm[0]-A*to[0]-B*to[1],C,D,frm[1]-C*to[0]-D*to[1]),Image.BICUBIC)
def shade(im,k):
    a=np.asarray(im).astype('f4').copy();a[...,:3]*=k;return Image.fromarray(a.clip(0,255).astype('u1'),'RGBA')
o=Image.new('RGBA',(N,N))
tail=cut(fur,[(600,330),(645,385),(700,455),(740,560),(735,620),(700,655),(650,585),(610,500),(590,420)])
o.alpha_composite(shade(lay(tail,(612,400),(470,655),-52,.95,.9),.85))
back=cut(fur,[(320,215),(400,255),(480,252),(560,280),(625,350),(620,470),(540,500),(480,440),(400,480),(330,480)])
o.alpha_composite(shade(lay(back,(350,245),(338,262),56,1.42,.9),.8))
# The haunch: the thigh of the standing wolf, rounded and lit from the left above.
yy,xx=np.mgrid[0:N,0:N].astype('f4')
th=lay(cut(fur,[(430,270),(590,290),(625,360),(615,470),(560,540),(480,470),(430,440)],6),(530,385),(437,588),18,1.28,1.28)
d=np.hypot((xx-437)/92,(yy-588)/118);m=np.clip((1-d)*14,0,1);t=np.asarray(th).astype('f4').copy()
under=np.array([70,66,64]);al=t[...,3:]/255;t[...,:3]=t[...,:3]*al+under*(1-al)
t[...,:3]*=np.clip(1.28-.75*d*d+.35*(-(xx-437)/92*.5-(yy-588)/118*.8),.25,1.6)[...,None];t[...,3]=m*255
foot=cut(fur,[(395,655),(420,645),(470,640),(500,640),(500,700),(395,705)])
o.alpha_composite(lay(foot,(440,695),(418,716),0,1.5,1.15));o.alpha_composite(Image.fromarray(t.clip(0,255).astype('u1'),'RGBA'))
front=cut(mail,[(90,60),(330,60),(335,170),(345,232),(388,250),(384,290),(352,318),(398,360),(400,424),(375,440),(352,462),(350,740),(120,740),(90,450)],1.5)
# A soft shadow of the front on the haunch.
sh=Image.new('RGBA',(N,N),(8,6,10,0));sh.putalpha(lay(front,(300,500),(318,512),0).getchannel('A').filter(ImageFilter.GaussianBlur(9)).point(lambda v:int(v*.7)));sh.putalpha(ImageChops.multiply(sh.getchannel('A'),o.getchannel('A')))
o.alpha_composite(sh);o.alpha_composite(front)
# --- into old dark stone; gold stays gold
a=np.asarray(o).astype('f4');c=a[...,:3];mx,mn=c.max(-1),c.min(-1);l=c@np.array([.3,.59,.11],'f4')
sat=(mx-mn)/np.maximum(mx,1);warm=(c[...,0]>c[...,2]*1.45)&(c[...,0]>=c[...,1])&(c[...,1]>c[...,2]*1.1)
gold=np.asarray(Image.fromarray(((warm&(sat>.42)&(mx>78)&((xx<345)|(yy<440)|(yy>500)))*255).astype('u1')).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(.8))).astype('f4')/255
blur=lambda v,r:np.asarray(Image.fromarray(np.clip(v,0,255).astype('u1')).filter(ImageFilter.GaussianBlur(r))).astype('f4')
soft=blur(l,1.6);broad=blur(l,34);rel=(soft-broad)*1.05+(broad-70)*.36+86
rock=np.asarray(Image.open(STONE).convert('L').resize((N,N),Image.LANCZOS)).astype('f4');rock=(rock-blur(rock,60))
gx=np.roll(rel,1,1)-np.roll(rel,-1,1);rel=np.clip(rel+rock*.9,20,205)
st=(rel/128)[...,None]*np.array([114,115,126],'f4')
rng=np.random.default_rng(3);ns=np.asarray(Image.fromarray(rng.random((14,14)).astype('f4')).resize((N,N),Image.BICUBIC))
moss=np.clip((ns-.56)*4,0,1)*np.clip((yy-380)/300,0,1)*.55;st=st*(1-moss[...,None])+moss[...,None]*np.array([66,74,38])*(rel/110)[...,None]
gl=np.clip(l*1.25,0,255)[...,None]/255*np.array([255,205,120],'f4')*1.1+np.array([24,12,0])
res=st*(1-gold[...,None])+gl*gold[...,None]
w=Image.fromarray(np.dstack([res,a[...,3]]).clip(0,255).astype('u1'),'RGBA').filter(ImageFilter.UnsharpMask(2,60,2))
# --- on the pedestal
p=Image.open(PED).convert('RGBA');p=p.crop(p.getbbox());K=1.0;PW=640;p=p.resize((PW,round(p.height*PW/p.width)),Image.LANCZOS)
box=w.getbbox();S=Image.new('RGBA',(PW,1200));foot=box[3];top=1200-p.height
S.alpha_composite(p,(0,top));cx=(box[0]+box[2])//2;x=PW//2-cx;y=top+round(p.height*.25)-foot+8
g=Image.new('RGBA',S.size,(6,4,8,0));mm=Image.new('L',S.size,0);ImageDraw.Draw(mm).ellipse([PW//2-250,y+foot-60,PW//2+255,y+foot+14],fill=190);g.putalpha(ImageChops.multiply(mm.filter(ImageFilter.GaussianBlur(14)),S.getchannel('A')));S.alpha_composite(g)
S.alpha_composite(w,(x,y)) if x>=0 else S.alpha_composite(w.crop((-x,0,N,N)),(0,y))
S=S.crop(S.getbbox());S.save(OUT);print('statue',S.size)
