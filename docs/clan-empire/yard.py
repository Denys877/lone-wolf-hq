"""One picture of the ground before the palace: the paved square, the old road, earth, green and every shadow that
never moves. yard.py ASSETS TEXTURES PLANTS LAMP.png STATUE.png OUT COURT
Units are those of the map: the picture is 1480 wide and begins 410 above the gate."""
import sys,math
import numpy as np
from PIL import Image,ImageFilter,ImageDraw,ImageChops,ImageEnhance
A,TX,PL,LAMP,STATUE,OUT,COURT=sys.argv[1:8]
P=.88;SIDE=1480;W=H=round(SIDE*P);rng=np.random.default_rng(11)
X=lambda x:(x+740)*P
Y=lambda y:(y+410)*P
def noise(cell):
    g=rng.random((H//cell+3,W//cell+3)).astype('f4');return np.asarray(Image.fromarray(g).resize((W,H),Image.BICUBIC))
smooth=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
yy,xx=np.mgrid[0:H,0:W].astype('f4');x=xx/P-740;y=yy/P-410
tex=lambda n,k,w,h:np.asarray(Image.open(f'{TX}/{n}_{k}.img').convert('RGB' if k=='d' else 'F').resize((round(w*P),round(h*P)),Image.LANCZOS)).astype('f4')
def tiled(t,dx=0):return t[yy.astype(int)%t.shape[0],((xx-dx*P).astype(int))%t.shape[1]]
over=lambda base,al,c,a:((base*al[...,None]*(1-a[...,None])+c*a[...,None])/np.maximum(al*(1-a)+a,1e-4)[...,None],al*(1-a)+a)
rgb=np.zeros((H,W,3),'f4');al=np.zeros((H,W),'f4')
line=lambda v:sum(np.interp(y+d,[200,460,610,800,900,1070],v) for d in range(-60,61,12))/11
mid=line([0,0,34,0,0,-14]);half=line([252,165,104,88,88,92])
big,small=noise(46),noise(13)
# Bare earth: around the square, along the road and beyond its last stones.
soil=tiled(tex('stony_dirt_path','d',300,190));soil=(soil-soil.mean((0,1)))*.8+np.array([74,55,38])
ell=np.sqrt((x/668)**2+((y+148)/302)**2)
e=np.abs(x-mid)/(half+42)+(big-.5)*.55+(small-.5)*.25;e=np.maximum(e,(y-930)/150+(big-.5)*.7+.2);e=np.where(y<150,9,e)
trod=smooth(1.12,.55,e)*.92;ring=smooth(1.17,1.0,ell+(big-.5)*.13+(small-.5)*.05)*.62*smooth(-330,-60,y)
rgb,al=over(rgb,al,soil,np.maximum(trod,ring))
# The stones of the road, their cracks, moss in the seams; the last ones lie apart and sink into the earth.
z=tiled(tex('grey_stone_path','h',330,205),0);dx=mid
t=tex('grey_stone_path','d',330,205);hh=tex('grey_stone_path','h',330,205);u=((xx-dx*P).astype(int))%t.shape[1];v=yy.astype(int)%t.shape[0]
c,z=t[v,u],hh[v,u];z=np.clip((z-np.percentile(z,3))/(np.percentile(z,97)-np.percentile(z,3)),0,1)
c=(c-c.mean((0,1)))*1.2+np.array([78,77,81]);c*=(.76+.45*noise(60))[...,None];c+=np.array([22,14,4])*smooth(.55,.9,noise(70))[...,None]
c*=np.clip(1-(np.roll(z,2,0)-np.roll(z,-2,0))*.55,.55,1.5)[...,None]
cr=Image.new('L',(W,H),0);d=ImageDraw.Draw(cr)
for _ in range(70):
    q=[rng.uniform(X(-230),X(230)),rng.uniform(Y(220),Y(1000))];a=rng.uniform(0,6.3);pts=[tuple(q)]
    for _ in range(rng.integers(3,7)):a+=rng.normal(0,.55);q[0]+=math.cos(a)*9;q[1]+=math.sin(a)*6;pts.append(tuple(q))
    d.line(pts,fill=int(rng.uniform(120,210)),width=1)
cr=np.asarray(cr.filter(ImageFilter.GaussianBlur(.6))).astype('f4')/255*(z>.35)
c=c*(1-.75*cr[...,None])+26*np.roll(cr,1,0)[...,None]
e=np.abs(x-mid)/half+(noise(34)-.5)*.3+(noise(12)-.5)*.14;e=np.maximum(e,(y-800)/230+(noise(34)-.5)*.6+.12)
seam=1-smooth(.18,.6,z);moss=np.clip(seam*(.25+.75*smooth(.35,.7,noise(40)))+smooth(.55,1,e)*.35*(noise(16)>.5),0,.9)
c=c*(1-moss[...,None])+np.array([56,64,28])*(.7+.6*noise(6))[...,None]*moss[...,None]
a=smooth(.0,.35,(1-e)*1.6+z-.66)*smooth(200,300,y);rgb,al=over(rgb,al,c,a)
o=Image.fromarray(np.dstack([rgb.clip(0,255),al*255]).astype('u1'),'RGBA')
# The square itself; the end of its paving wears away stone by stone instead of along a line.
# On the map the square has always been 1280 x 720.
court=Image.open(COURT).convert('RGBA').resize((round(1280*P),round(720*P)),Image.LANCZOS);q=np.asarray(court).astype('f4').copy();ch,cw=q.shape[:2];cy=np.mgrid[0:ch,0:cw][0]/P-410
bowls=np.abs(np.mgrid[0:ch,0:cw][1]/P-640)>205
n=noise(26)[:ch,:cw];s2=noise(9)[:ch,:cw];q[...,3]*=np.where(bowls,smooth(309,296,cy),smooth(0,.3,(300-cy)/95+(n-.5)*1.1+(s2-.5)*.5));court=Image.fromarray(q.clip(0,255).astype('u1'),'RGBA')
layer=Image.new('RGBA',(W,H));layer.alpha_composite(court,(round(100*P),0));o.alpha_composite(layer)
# Shadows lie to the right and away, as those of the towers.
def shadow(im,ux,uy,hgt,strength,blur=2):
    k=hgt*P/im.height;ox,oy=X(ux),Y(uy);m=im.getchannel('A').transform((W,H),Image.AFFINE,(1/k,2/k,im.width/2-ox/k-2*oy/k,0,1/(.24*k),im.height-oy/(.24*k)),Image.BICUBIC).filter(ImageFilter.GaussianBlur(blur))
    dark=Image.new('RGBA',(W,H),(14,10,18,0));dark.putalpha(m.point(lambda v:int(v*strength)));o.alpha_composite(dark)
def pool(ux,uy,rx,ry,k=.5):
    m=Image.new('L',(W,H),0);ImageDraw.Draw(m).ellipse([X(ux-rx),Y(uy-ry),X(ux+rx),Y(uy+ry)],fill=int(255*k));dark=Image.new('RGBA',(W,H),(12,9,14,0));dark.putalpha(m.filter(ImageFilter.GaussianBlur(4)));o.alpha_composite(dark)
keep=Image.open(A+'/palace-keep.webp').convert('RGBA');KW,KH=1152,1152*933/1261
for i in (-12,0,12):
    # The keep stands with its foot on 340 of its own shadow sheet, the same numbers the game used.
    k=KW*P/keep.width;ox,oy=(640+100)*P,295*P;fx,fy=(KW/2-i)*P/k,(KH-340-i)*P/k
    m=keep.getchannel('A').transform((W,H),Image.AFFINE,(1/k,.48/(.2025*k),fx-ox/k-.48*oy/(.2025*k),0,1/(.2025*k),fy-oy/(.2025*k)),Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.5))
    dark=Image.new('RGBA',(W,H),(16,12,25,0));dark.putalpha(ImageChops.multiply(m,o.getchannel('A')).point(lambda v:int(v*.17)));o.alpha_composite(dark)
lamp=Image.open(LAMP).convert('RGBA');lamp=lamp.crop(lamp.getbbox());statue=Image.open(STATUE).convert('RGBA')
for lx,ly in ((-222,452),(222,452),(-150,770),(160,770)):pool(lx+2,ly-3,21,9);shadow(lamp,lx,ly,175,.5)
for side in (-1,1):pool(side*362,211,80,20,.6);shadow(statue if side>0 else statue.transpose(Image.FLIP_LEFT_RIGHT),side*362,219,232,.55,3)
# --- green: the bushes and stones of the game, ferns and grass. Nothing grows on the paving or before the gate.
def tone(im,k,tint):
    v=np.asarray(im.convert('RGBA')).astype('f4').copy();g=v[...,:3]@np.array([.3,.59,.11],'f4');v[...,:3]=(v[...,:3]*.62+g[...,None]*.38)*np.array(tint)*k;return Image.fromarray(v.clip(0,255).astype('u1'),'RGBA')
crop=lambda im:im.crop(im.getbbox())
def round_off(im):
    # A piece cut out of a group keeps no straight side.
    w,h=im.size;q=np.mgrid[0:h,0:w].astype('f4');d=(np.abs(q[1]/w*2-1)**3+np.abs(q[0]/h*2-1)**3);v=np.asarray(im).astype('f4').copy();v[...,3]*=smooth(1,.72,d);return crop(Image.fromarray(v.clip(0,255).astype('u1'),'RGBA'))
bush=Image.open('docs/clan-empire/old-woods/bush.webp').convert('RGBA');w,h=bush.size
bushes=[round_off(bush.crop((0,round(h*.28),round(w*.44),h))),round_off(bush.crop((round(w*.37),0,w,round(h*.88))))]
st=Image.open(A+'/stones.webp').convert('RGBA');w,h=st.size
stones=[round_off(st.crop((round(w*a),round(h*b),round(w*c),round(h*d)))) for a,b,c,d in ((.56,.52,.86,.93),(.33,.42,.56,.72),(.65,.18,.88,.44))]
stones=[tone(i,.95,(1.02,.98,.92)) for i in stones]
ferns=[tone(crop(Image.open(f'{PL}/fern_02-{i}.png')),.62,(.86,.98,1.02)) for i in range(4)]
grass=[tone(crop(Image.open(f'{PL}/grass_medium_01-{i}.png')),1.6,(1.0,1.05,.7)) for i in (0,1)]
def road(x,y):return abs(x-float(np.interp(y,[200,460,610,800,900,1070],[0,0,34,0,0,-14])))-float(np.interp(y,[200,460,610,800,900,1070],[262,175,112,96,96,96]))
busy=[(-192,608,96),(192,864,96),(-192,864,96),(320,480,96),(-320,352,92),(192,1248,96)]+[(s*362,205,88) for s in (-1,1)]+[(s*240,240,64) for s in (-1,1)]+[(-222,452,26),(222,452,26),(-150,770,26),(160,770,26)]
def free(x,y,r,b=1):return all(math.hypot(x-a,(y-q)*1.5)>(m+r)*b for a,q,m in busy)
items=[]
# Around the square, in clumps, most of them where its edge turns.
def clump(x,y,n,rich):
    for _ in range(n):
        px,py=x+rng.normal(0,26),y+rng.normal(0,11);r=rng.random()
        kind='grass' if r<.5 else 'fern' if r<.72 else 'stone' if r<.88 or not rich else 'bush'
        items.append((py,px,kind))
for a in np.linspace(.06,math.pi-.06,40):
    a+=rng.normal(0,.03);k=rng.uniform(1.03,1.10);px,py=668*k*math.cos(a),-148+302*k*math.sin(a)
    if abs(px)>300:clump(px,py,rng.integers(3,8),rng.random()<.8)
for a in np.linspace(-.75,-.02,9):
    for s in (0,1):
        t=a if s else math.pi-a;clump(690*math.cos(t),-148+312*math.sin(t),rng.integers(1,4),True)
for py in np.arange(330,1010,38):
    for s in (-1,1):
        m=float(np.interp(py,[200,460,610,800,900,1070],[0,0,34,0,0,-14]));w=float(np.interp(py,[200,460,610,800,900,1070],[262,175,112,96,96,96]))
        clump(m+s*(w+rng.uniform(14,46)),py+rng.uniform(-14,14),rng.integers(1,4),rng.random()<.3)
for s in (-1,1):clump(s*452,262,5,True);clump(s*286,272,3,False)
# Single blades between the stones of the road.
for _ in range(46):
    py=rng.uniform(330,985);m=float(np.interp(py,[200,460,610,800,900,1070],[0,0,34,0,0,-14]));w=float(np.interp(py,[200,460,610,800,900,1070],[230,155,96,84,86,90]));items.append((py,m+rng.uniform(-1,1)*w,'blade'))
count={}
for py,px,kind in sorted(items):
    near=((px/655)**2+((py+148)/290)**2)<1
    if kind!='blade' and (near or py>200 and road(px,py)<(26 if kind=='bush' else 34 if kind!='grass' else 2) or 100<py<=310 and abs(px)<300):continue
    if not free(px,py,{'bush':22,'blade':-30,'grass':-8}.get(kind,4)):continue
    lst,hgt={'bush':(bushes,(38,56)),'stone':(stones,(16,30)),'fern':(ferns,(20,32)),'grass':(grass,(20,34)),'blade':(grass,(9,16))}[kind]
    im=lst[rng.integers(len(lst))];k=rng.uniform(*hgt)*P/im.height;im=im.resize((max(2,round(im.width*k)),max(2,round(im.height*k))),Image.LANCZOS)
    if rng.random()<.5:im=im.transpose(Image.FLIP_LEFT_RIGHT)
    if kind in('bush','stone','fern'):
        m=Image.new('RGBA',(W,H),(10,9,12,0));g=Image.new('L',(W,H),0);r=im.width/2;ImageDraw.Draw(g).ellipse([X(px)-r*.85,Y(py)-r*.32,X(px)+r*1.15,Y(py)+r*.22],fill=120);m.putalpha(g.filter(ImageFilter.GaussianBlur(2.5)));o.alpha_composite(m)
    at=(round(X(px)-im.width/2),round(Y(py)-im.height*.94))
    if at[0]<0 or at[1]<0 or at[0]+im.width>W or at[1]+im.height>H:continue
    o.alpha_composite(im,at);count[kind]=count.get(kind,0)+1
# Nothing may end in a straight line at the edge of the picture.
v=np.asarray(o).astype('f4').copy();v[...,3]*=smooth(0,30,np.minimum(np.minimum(xx,W-1-xx),H-1-yy));o=Image.fromarray(v.clip(0,255).astype('u1'),'RGBA')
o.save(f'{OUT}/palace-yard.webp',quality=80,method=6,alpha_quality=80)
statue.resize((round(statue.width*400/statue.height),400),Image.LANCZOS).save(f'{OUT}/palace-statue.webp',quality=84,method=6)
print(o.size,count,round(statue.width/statue.height,3))
