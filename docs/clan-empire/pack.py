"""Cuts two warriors out of the painted squad of the map and gives them a real step:
two legs with a hip, a knee and a foot that leaves the ground. Writes pack.webp."""
import math,sys
from PIL import Image,ImageChops,ImageDraw,ImageFilter,ImageEnhance
A=sys.argv[1]; OUT=sys.argv[2]; U=4; N=6
R={
 'lead_down':dict(src='down0',at=(45,105),head=(1,.45),
  body=[(33,50),(36,38),(41,32),(48,22),(56,15),(68,10),(74,9),(84,13),(92,9),(95,13),(93,22),(97,28),(103,36),(104,46),(101,50),(106,57),(112,62),(118,66),(118,71),(113,77),(105,72),(99,62),(96,68),(92,72),(97,80),(101,90),(104,96),(109,106),(105,113),(98,116),(103,130),(92,125),(74,111),(63,103),(62,107),(57,104),(52,107),(47,102),(43,114),(41,104),(30,108),(20,100),(20,88),(10,87),(13,79),(30,68),(36,58)],
  shin=[(68,104),(76,111),(84,117),(84,125),(82,134),(86,141),(95,147),(96,153),(82,157),(74,150),(74,141),(76,137),(71,128),(67,118)],knee=(75,112),foot=(86,151),hips=((72,84),(60,84)),tint=(58,58,82)),
 'lead_up':dict(src='up0',at=(70,105),head=(1,-.45),
  body=[(49,22),(53,14),(52,7),(58,13),(64,14),(71,10),(72,20),(79,29),(78,34),(71,36),(80,41),(84,50),(86,60),(81,71),(80,80),(86,93),(84,97),(88,98),(84,107),(122,147),(110,141),(80,110),(74,119),(71,108),(69,128),(64,118),(60,112),(56,116),(51,117),(40,122),(32,126),(20,137),(16,125),(18,118),(12,128),(5,115),(0,101),(10,92),(16,82),(10,72),(9,62),(16,59),(16,50),(22,40),(28,30),(40,24)],
  shin=[(42,121),(52,118),(62,128),(54,138),(45,146),(42,152),(40,165),(36,171),(27,170),(24,160),(26,148),(30,142),(36,137),(40,130)],knee=(52,124),foot=(33,163),hips=((52,96),(62,96)),tint=(58,58,82)),
 'spear_down':dict(src='down0',at=(0,40),head=(1,.45),
  body=[(82,2),(75,31),(69,29),(66,36),(58,50),(58,58),(59,66),(61,80),(67,83),(75,92),(80,96),(79,105),(73,108),(64,99),(58,98),(58,105),(62,115),(67,130),(62,138),(54,128),(51,134),(42,133),(42,153),(37,150),(25,133),(13,140),(16,128),(8,130),(6,122),(4,115),(0,108),(2,104),(7,107),(8,92),(14,87),(13,72),(22,65),(32,56),(39,53),(38,47),(46,51),(52,52),(60,38),(64,28),(61,24),(70,12)],
  shin=[(43,136),(46,133),(51,139),(51,152),(52,163),(61,172),(61,178),(50,180),(42,172),(43,165),(39,155),(43,153)],knee=(45,138),foot=(52,175),hips=((44,112),(33,112)),tint=(62,64,92)),
 'spear_up':dict(src='up0',at=(0,60),head=(1,-.45),
  body=[(80,6),(77,34),(71,35),(66,42),(60,58),(57,62),(64,66),(62,72),(57,73),(62,80),(65,92),(58,97),(55,108),(60,113),(62,122),(56,121),(57,128),(72,134),(77,140),(67,140),(54,134),(50,141),(52,140),(50,150),(46,155),(40,150),(36,152),(30,146),(20,150),(7,158),(4,148),(8,138),(20,133),(9,134),(14,126),(0,127),(8,112),(24,104),(20,98),(13,92),(13,83),(17,75),(28,66),(40,56),(40,47),(46,52),(53,53),(56,51),(62,38),(64,28),(70,15)],
  shin=[(20,155),(30,150),(39,155),(33,163),(23,170),(20,178),(19,190),(12,192),(3,187),(4,172),(8,165),(13,163)],knee=(34,153),foot=(11,185),hips=((35,124),(46,124)),tint=(62,64,92)),
}
def cut(im,poly):
    m=Image.new('L',im.size,0);ImageDraw.Draw(m).polygon([(x*U,y*U) for x,y in poly],fill=255)
    m=m.filter(ImageFilter.GaussianBlur(1.6));o=im.copy();a=o.getchannel('A');o.putalpha(ImageChops.multiply(a,m));return o
W,H=180,215;OX,OY=26,14
def place(limb,p0,p1,q0,q1):
    """Similarity that carries p0,p1 of the picture to q0,q1 on the sheet."""
    a=math.atan2(p1[1]-p0[1],p1[0]-p0[0]);b=math.atan2(q1[1]-q0[1],q1[0]-q0[0]);t=b-a
    k=math.dist(q0,q1)/math.dist(p0,p1);wide=.5+.5*k
    # inverse: from sheet to picture, along the bone by k, across it by wide
    ca,sa,cb,sb=math.cos(a),math.sin(a),math.cos(b),math.sin(b)
    def inv(dx,dy):
        u=(dx*cb+dy*sb)/k;v=(-dx*sb+dy*cb)/wide;return u*ca-v*sa,u*sa+v*ca
    ax,ay=inv(1,0);bx,by=inv(0,1);o=inv(-q0[0]*U,-q0[1]*U)
    return limb.transform((W*U,H*U),Image.AFFINE,(ax,bx,o[0]+p0[0]*U,ay,by,o[1]+p0[1]*U),Image.BICUBIC)
def frames(r,stand=False):
    im=Image.open(f'{A}/{r["src"]}.webp').convert('RGBA');x,y=r['at'];im=im.crop((x,y,x+130,min(im.height,y+215)))
    big=Image.new('RGBA',(130,215));big.paste(im,(0,0));big=big.resize((130*U,215*U),Image.LANCZOS)
    body,shin=cut(big,r['body']),cut(big,r['shin']);out=[];hx,hy=r['head'];n=math.hypot(hx,hy*1.0);hx,hy=hx/n,hy/n
    up=hy<0
    ground=r['hips'][0][1]+58+(4 if up else 0)
    for f in range(N):
        o=Image.new('RGBA',(W*U,H*U));q=f/N;bob=0 if stand else -2.2*abs(math.sin(2*math.pi*q))
        legs=[]
        for i,hip in enumerate(r['hips']):
            c=(q+i*.5)%1
            # half of the time the foot stands and slides back under the body, then it swings forward
            if c<.5: s=1-4*c;lift=0
            else: e=(c-.5)*2;s=-math.cos(math.pi*e);lift=math.sin(math.pi*e)
            if stand: s=.5-i;lift=0
            foot=(hip[0]+2+s*15*hx,ground+s*13*hy-9*lift);h=(hip[0],hip[1]+bob)
            mid=((h[0]+foot[0])/2,(h[1]+foot[1])/2);b=3+9*lift
            knee=(mid[0]+hx*b,mid[1]+hy*b*.6-3*lift-3);legs.append((i,h,knee,foot))
        for i,h,k,ft in reversed(legs):
            P=lambda p:(p[0]+OX,p[1]+OY);w=6.6*U;t=r['tint'];t=t if i==0 else tuple(int(v*.6) for v in t)
            a,b=P(h),P(k);leg=Image.new('RGBA',o.size);d=ImageDraw.Draw(leg)
            d.line([(a[0]*U,a[1]*U),(b[0]*U,b[1]*U)],fill=t+(255,),width=int(2*w));d.ellipse([b[0]*U-w,b[1]*U-w,b[0]*U+w,b[1]*U+w],fill=t+(255,))
            leg=leg.filter(ImageFilter.GaussianBlur(2));o.alpha_composite(leg)
            s=place(shin,r['knee'],r['foot'],P(k),P(ft))
            if i: s=Image.merge('RGBA',(*ImageEnhance.Brightness(s.convert('RGB')).enhance(.62).split(),s.getchannel('A')))
            o.alpha_composite(s)
        o.alpha_composite(body,(OX*U,int((OY+bob)*U)));out.append(o)
    return out,ground
# One cell of the sheet: the feet of every wolf stand on the same point of it.
LEFT,TOP,CW,CH,S=66,178,146,196,.75
if __name__=='__main__':
    w,h=round(CW*S),round(CH*S);sheet=Image.new('RGBA',(w*N,h*4))
    for j,r in enumerate(R.values()):
        fs,g=frames(r);x=r['hips'][0][0]+OX-LEFT-6;y=g+OY-TOP
        for i,f in enumerate(fs):sheet.alpha_composite(f.transform((CW*U,CH*U),Image.AFFINE,(1,0,x*U,0,1,y*U)).resize((w,h),Image.LANCZOS),(i*w,j*h))
    sheet.save(OUT,quality=82,method=6,alpha_quality=90) if OUT.endswith('webp') else sheet.save(OUT)
    print(sheet.size,'cell',w,h)
