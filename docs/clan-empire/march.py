"""The marching wolves of the map: leader, warrior and standard-bearer, from the front and from
behind, eight steps each. march.py BIG OUT: BIG holds down0-x4.webp and up0-x4.webp (kept in march-src), the painted squad of
the game (down0.webp, up0.webp) enlarged four times with Real-ESRGAN x4plus (BSD-3), sack-x4.webp the same way.
The legs walk on a hip, a knee and a foot; arms, sword, cape, skirt and tail bend by a smooth field."""
import math,sys
import numpy as np,cv2
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance
import pack
BIG,OUT=sys.argv[1:3];U=4;N=8;S=1.25
P=pack.R
ban_down=[(212,1),(215,24),(210,30),(211,38),(207,46),(203,66),(199,98),(194,122),(197,130),(198,142),(192,147),(187,148),(188,160),(193,167),(199,176),(194,181),(185,176),(182,176),(176,184),(168,176),(161,193),(157,184),(162,178),(167,172),(163,167),(152,161),(150,150),(146,130),(142,122),(147,110),(152,107),(158,100),(163,93),(168,97),(176,96),(179,93),(181,103),(184,118),(188,121),(192,104),(196,86),(201,62),(203,46),(198,38),(192,40),(188,51),(184,46),(185,37),(178,38),(181,30),(190,26),(200,32),(206,32),(203,22)]
ban_up=[(191,1),(196,24),(192,31),(195,37),(191,46),(191,107),(197,116),(195,126),(200,138),(197,148),(193,150),(199,162),(194,163),(192,172),(182,180),(174,176),(167,184),(158,176),(161,168),(157,163),(155,155),(154,142),(147,136),(150,127),(147,122),(150,114),(158,108),(163,102),(168,96),(173,100),(180,99),(183,108),(186,107),(186,46),(182,41),(176,41),(174,54),(170,47),(170,39),(163,43),(163,36),(168,31),(175,28),(184,33),(188,31),(183,22)]
R={
 'lead_down':dict(P['lead_down'],bend=[([(30,60),(54,60),(66,74),(116,120),(114,142),(90,138),(42,102),(32,90)],(42,62),5,0),([(98,46),(108,54),(121,64),(120,78),(108,78),(98,64)],(97,50),8,.5)],flow=[((30,60),(8,100),26,3.4),((88,86),(100,116),17,2.2)]),
 'lead_up':dict(P['lead_up'],bend=[([(60,66),(82,62),(98,92),(136,140),(130,162),(102,152),(70,112),(58,98)],(71,64),-6,0)],flow=[((50,55),(6,104),26,3.4),((52,88),(20,132),20,3)]),
 'spear_down':dict(P['spear_down'],bend=[([(2,80),(24,80),(32,104),(56,146),(52,166),(30,162),(8,126),(-2,110)],(14,84),6,0),([(56,72),(68,76),(86,94),(82,110),(70,110),(58,94)],(59,79),8,.5)],flow=[((54,108),(64,138),16,2.2),((16,112),(12,140),12,2)]),
 'spear_up':dict(P['spear_up'],bend=[([(40,98),(60,96),(66,114),(92,130),(92,154),(58,148),(42,142),(36,124)],(48,102),-6,0)],flow=[((26,104),(0,126),18,2.6),((28,124),(5,158),17,3)]),
 'ban_down':dict(src='down0',at=(0,0),head=(1,.45),body=ban_down,shin=P['spear_down']['shin'],knee=P['spear_down']['knee'],foot=P['spear_down']['foot'],limb=('down0',(0,40)),hips=((180,160),(168,160)),tint=(62,64,92),bend=[],flow=[((190,158),(199,180),14,2.2),((168,160),(161,193),14,2.4)]),
 'ban_up':dict(src='up0',at=(0,0),head=(1,-.45),body=ban_up,shin=P['spear_up']['shin'],knee=P['spear_up']['knee'],foot=P['spear_up']['foot'],limb=('up0',(0,60)),hips=((170,158),(181,158)),tint=(62,64,92),bend=[],flow=[((172,155),(167,184),14,2.4),((188,150),(196,164),12,2)]),
}
W,H=pack.W,pack.H
def sheet(name):return Image.open(f'{BIG}/{name}-x4.webp').convert('RGBA')
def crop(name,at,h=215):
    i=sheet(name);x,y=at;o=Image.new('RGBA',(230*U,250*U));o.paste(i.crop((x*U,y*U,min(i.width,(x+230)*U),min(i.height,(y+h)*U))),(0,0));return o
def mask(poly,size,blur):
    m=Image.new('L',size,0);ImageDraw.Draw(m).polygon([(x*U,y*U) for x,y in poly],fill=255);return np.asarray(m.filter(ImageFilter.GaussianBlur(blur))).astype('f4')/255
def bend(im,r,q):
    """The painted body at the moment q of the step (0..1)."""
    h,w=im.height,im.width;Y,X=np.mgrid[0:h,0:w].astype('f4');sx,sy=X.copy(),Y.copy()
    for poly,(px,py),deg,off in r['bend']:
        a=math.radians(deg*math.sin(2*math.pi*(q+off)));m=mask(poly,im.size,9);px,py=px*U,py*U
        # Rigid far from the joint, soft at it.
        near=np.clip(np.hypot(X-px,Y-py)/(9*U),0,1);m=m*near;c,s=math.cos(-a),math.sin(-a);dx,dy=X-px,Y-py
        sx+=m*(dx*c-dy*s-dx);sy+=m*(dx*s+dy*c-dy)
    for (x0,y0),(x1,y1),wide,amp in r['flow']:
        L=math.hypot(x1-x0,y1-y0);ux,uy=(x1-x0)/L,(y1-y0)/L;dx,dy=X/U-x0,Y/U-y0;t=dx*ux+dy*uy;n=-dx*uy+dy*ux
        k=np.clip(t/L,0,1.2)**1.4*np.exp(-(n/wide)**4)*(t>0)*np.clip((1.45*L-t)/(.3*L),0,1);v=amp*U*k*np.sin(2*math.pi*(q-t/L*.55))
        sx-=v*-uy;sy-=v*ux
    a=np.asarray(im).astype('f4');al=a[...,3:]/255;pm=np.dstack([a[...,:3]*al,a[...,3]])
    o=cv2.remap(pm,sx.astype('f4'),sy.astype('f4'),cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT).clip(0,255)
    k=np.maximum(o[...,3:]/255,1e-3);return Image.fromarray(np.dstack([(o[...,:3]/k).clip(0,255),o[...,3]]).astype('u1'),'RGBA')
def cut(im,poly):
    m=Image.fromarray((mask(poly,im.size,2)*255).astype('u1'));o=im.copy();o.putalpha(Image.fromarray(np.minimum(np.asarray(im.getchannel('A')),np.asarray(m))));return o
def thigh(o,a,b,t):
    """A round thigh in dark cloth: light from the upper left, a leather strap above the knee."""
    n=24;d=ImageDraw.Draw(o);L=math.dist(a,b);nx,ny=-(b[1]-a[1])/L,(b[0]-a[0])/L
    if nx>0:nx,ny=-nx,-ny
    for w,k,sh in ((7.4,.42,0),(6.2,.7,.6),(4.6,.95,1.5),(2.6,1.22,2.6),(1.2,1.5,3.2)):
        c=tuple(int(min(255,v*k)) for v in t)+(255,);p=[((p[0]+nx*sh)*U,(p[1]+ny*sh)*U) for p in (a,b)];d.line(p,fill=c,width=int(2*w*U))
        for x,y in p:d.ellipse([x-w*U,y-w*U,x+w*U,y+w*U],fill=c)
def frames(name):
    r=R[name];ban=name.startswith('ban');src=crop(r['src'],r['at'],225);body=cut(src,r['body']);limb=crop(*r['limb']) if ban else src;shin=cut(limb,r['shin']).crop((0,0,130*U,215*U))
    hx,hy=r['head'];n=math.hypot(hx,hy);hx,hy=hx/n,hy/n;up=hy<0;ox,oy=pack.OX,pack.OY;Wc,Hc=(260,270) if ban else (W+20,H+10);pack.W,pack.H=Wc,Hc
    ground=r['hips'][0][1]+58+(4 if up else 0)+(2 if ban else 0);out=[]
    for f in range(N):
        q=f/N;bob=-2.4*abs(math.sin(2*math.pi*q));o=Image.new('RGBA',(Wc*U,Hc*U));legs=[]
        for i,hip in enumerate(r['hips']):
            c=(q+i*.5)%1
            if c<.5:s=1-4*c;lift=0
            else:e=(c-.5)*2;s=-math.cos(math.pi*e);lift=math.sin(math.pi*e)
            ft=(hip[0]+2+s*15*hx,ground+s*13*hy-9*lift);h=(hip[0],hip[1]+bob);mid=((h[0]+ft[0])/2,(h[1]+ft[1])/2);b=3+9*lift
            legs.append((i,h,(mid[0]+hx*b,mid[1]+hy*b*.6-3*lift-3),ft))
        for i,h,k,ft in reversed(legs):
            Q=lambda p:(p[0]+ox,p[1]+oy);t=r['tint'];t=t if i==0 else tuple(int(v*.55) for v in t);leg=Image.new('RGBA',o.size);thigh(leg,Q(h),Q(k),t);o.alpha_composite(leg.filter(ImageFilter.GaussianBlur(3)))
            s=pack.place(shin,r['knee'],r['foot'],Q(k),Q(ft))
            if i:s=Image.merge('RGBA',(*ImageEnhance.Brightness(s.convert('RGB')).enhance(.6).split(),s.getchannel('A')))
            o.alpha_composite(s)
        b=bend(body,r,q);o.alpha_composite(b.crop((0,0,min(b.width,(Wc-ox)*U),min(b.height,(Hc-oy)*U))),(ox*U,int((oy+bob)*U)));out.append(o)
    return out,ground
# Cells: the feet of every wolf stand on the same point of its cell.
LEFT,CW=70,148
TOP={'lead':170,'spear':184,'ban':226};DEEP=16
def cells(name):
    fs,g=frames(name);r=R[name];kind=name.split('_')[0];h=TOP[kind]+DEEP;x=r['hips'][0][0]+pack.OX-LEFT-6;y=g+pack.OY-TOP[kind]
    return [f.transform((CW*U,h*U),Image.AFFINE,(1,0,x*U,0,1,y*U)).resize((round(CW*S),round(h*S)),Image.LANCZOS) for f in fs]
def cloth():
    """The painted flag without its wolf and horns, in grey folds: eight moments of the wind. The game dyes it."""
    im=sheet('down0').crop((120*U,34*U,212*U,108*U));a=np.asarray(im).astype('f4');h,w=a.shape[:2];Y,X=np.mgrid[0:h,0:w].astype('f4')
    red=((a[...,0]-np.maximum(a[...,1],a[...,2])>26)&(a[...,3]>120)).astype('u1')
    pole=np.zeros((h,w),'u1');cv2.fillPoly(pole,[np.array([[(203-120)*4,0],[w,0],[w,h],[(192-120)*4,h]])],1)
    n,lab,st,_=cv2.connectedComponentsWithStats(red*(1-pole));keep=(lab==1+st[1:,4].argmax()).astype('u1')
    whole=cv2.morphologyEx(keep,cv2.MORPH_CLOSE,np.ones((9,9),'u1'));c,_=cv2.findContours(whole,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);full=np.zeros_like(whole);cv2.drawContours(full,c,-1,1,-1)
    # The horns cut into the upper edge: there the cloth is made whole again, up to the pole.
    cv2.fillPoly(full,[np.array([[(178-120)*4,(40-34)*4],[(203-120)*4,(39-34)*4],[(197-120)*4,(92-34)*4],[(180-120)*4,(84-34)*4]])],1)
    hole=cv2.dilate(full*(1-cv2.erode(keep,np.ones((5,5),'u1'))),np.ones((7,7),'u1'));lum=a[...,:3]@np.array([.6,.3,.1],'f4')
    g=cv2.inpaint(lum.clip(0,255).astype('u1'),hole,9,cv2.INPAINT_TELEA).astype('f4')
    fold=cv2.GaussianBlur(np.sin(X/21+Y/43)+.6*np.sin(X/37-Y/29),(0,0),4)
    v=cv2.GaussianBlur(hole.astype('f4'),(0,0),5);g=g*(1-v)+(cv2.GaussianBlur(g,(0,0),7)*(1+.13*fold))*v;g=g/np.percentile(g[full>0],70)*178
    al=cv2.GaussianBlur(full*255.,(0,0),1.6);out=[]
    for f in range(N):
        q=f/N;t=np.clip((w*.86-X)/(w*.86),0,1);ph=2*math.pi*(q-t*1.15);dy=26*t**1.1*np.sin(ph);dx=9*t*np.cos(ph+.6)
        m=lambda i:cv2.remap(i.astype('f4'),(X+dx).astype('f4'),(Y+dy-10).astype('f4'),cv2.INTER_CUBIC,borderValue=0)
        lit=1+.24*t**.7*np.cos(ph);o=np.dstack([m(g)*lit]*3+[m(al)]).clip(0,255).astype('u1');out.append(Image.fromarray(o,'RGBA').resize((round(w/U*S),round(h/U*S)),Image.LANCZOS))
    return out
def sack():
    im=np.asarray(Image.open(BIG+'/sack-x4.webp').convert('RGB'));m=np.zeros(im.shape[:2],'u1')
    p=np.array(SACK);cv2.fillPoly(m,[p],255);m=cv2.GaussianBlur(m,(0,0),1.5);o=Image.fromarray(np.dstack([im,m]),'RGBA');o=o.crop(o.getbbox());return o.resize((round(34*S),round(34*S*o.height/o.width)),Image.LANCZOS)
SACK=[(57, 52), (72, 40), (87, 38), (100, 42), (115, 62), (110, 70), (94, 82), (106, 98), (116, 125), (120, 175), (125, 262), (105, 259), (70, 251), (23, 240), (35, 212), (41, 150), (50, 112), (66, 90), (75, 80), (62, 67)]
if __name__=='__main__':
    rows=[(n,cells(n)) for n in R];w=rows[0][1][0].width;o=Image.new('RGBA',(w*N,sum(c[0].height for _,c in rows)));y=0;at={}
    for n,c in rows:
        for i,f in enumerate(c):o.alpha_composite(f,(i*w,y))
        at[n]=(y,c[0].height,round(TOP[n.split('_')[0]]*S));y+=c[0].height
    fl=cloth();b=sack();z=Image.new('RGBA',(fl[0].width*N+b.width,fl[0].height))
    for i,f in enumerate(fl):z.alpha_composite(f,(i*f.width,0))
    z.alpha_composite(b,(fl[0].width*N,0));z.save(OUT+'/march-cloth.png');print('cloth',fl[0].size,'sack',b.size)
    o.save(OUT+'/march.png');print('sheet',o.size,'cell',w,'foot x',round(LEFT*S),at)
