"""Fighting wolves: poses of two bones and a wrist, blended into frames."""
import sys,math
sys.path.insert(0,'.')
import battle_parts as P,pack
M=P.M;F=P.F;U=4
import numpy as np,cv2
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance
CW_,CH_=300,300;OX,OY=100,80
def poly(im,p,b=1.3):
    m=(M.mask(p,im.size,b)*255).astype('u1');o=im.copy();o.putalpha(Image.fromarray(np.minimum(np.asarray(im.getchannel('A')),m)));return o
def pm(im):
    a=np.asarray(im).astype('f4')/255;a[...,:3]*=a[...,3:];return a
def over(o,p,a=1):
    p=p*a;o[...]=p+o*(1-p[...,3:]);return o
def warp(p,A):return cv2.warpAffine(p,np.float32(A),(CW_*U,CH_*U),flags=cv2.INTER_AREA if abs(np.linalg.det(np.float32(A)[:,:2]))<.8 else cv2.INTER_CUBIC,borderValue=0).clip(0,1)
def bone(p0,p1,q0,q1,wide=1):
    """The part whose bone runs from p0 to p1 is laid from q0 to q1 (units of the picture -> canvas)."""
    a=math.atan2(p1[1]-p0[1],p1[0]-p0[0]);b=math.atan2(q1[1]-q0[1],q1[0]-q0[0]);k=math.dist(q0,q1)/math.dist(p0,p1)
    ca,sa,cb,sb=math.cos(a),math.sin(a),math.cos(b),math.sin(b)
    L=np.array([[cb,-sb],[sb,cb]])@np.diag([k,wide])@np.array([[ca,sa],[-sa,ca]])
    t=np.array([(q0[0]+OX)*U,(q0[1]+OY)*U])-L@np.array([p0[0]*U,p0[1]*U]);return np.column_stack([L,t])
def turn(p,q,deg,s=1):
    a=math.radians(deg);L=np.array([[math.cos(a),-math.sin(a)],[math.sin(a),math.cos(a)]])*s
    t=np.array([(q[0]+OX)*U,(q[1]+OY)*U])-L@np.array([p[0]*U,p[1]*U]);return np.column_stack([L,t])
C={}
def spear():
    """The painted spear, laid flat to the right: the tip at the end, the shaft made longer out of itself."""
    s=M.crop('down0',(0,40),225);t=poly(s,[(83,1),(61,23),(65,29),(61,32),(53,50),(57,51),(68,35),(72,32),(77,31),(83,4)],1)
    a=math.degrees(math.atan2(3-50,81-55.5));A=turn((55.5,50),(0,0),-a);p=cv2.warpAffine(pm(t),np.float32(A),(CW_*U,CH_*U),flags=cv2.INTER_CUBIC).clip(0,1)
    x0,y0=OX*U,OY*U;row=p[y0-14*U:y0+14*U,x0:x0+56*U];tip=row[:,17*U:54*U];sh=row[:,3*U:17*U]
    # A straight shaft of even thickness, lit from above.
    n=7;long=np.hstack([sh if i%2 else sh[:,::-1] for i in range(n)]);H,W=long.shape[:2];Y=(np.arange(H)-H/2+.5)/U;w=1.75
    col=long[...,:3].sum((0,1))/long[...,3].sum();v=(long[...,:3].sum(0)/np.maximum(long[...,3].sum(0),1e-3)[:,None]);v=cv2.GaussianBlur(v[None],(0,0),3)[0]
    lit=(1.35-.55*np.clip((Y+w)/(2*w),0,1)**.8*1.2)[:,None,None];al=np.clip((w-abs(Y))*U*.6+.5,0,1)[:,None,None]
    long=np.concatenate([(v[None]*1.25*lit).clip(0,1)*al,np.repeat(al,W,1)],2)
    o=np.concatenate([long,tip],1).astype('f4');return o
def bow(pull):
    """A yew bow with a leather grip seen a little from the side; pull 0..1 bends it and draws the string. Grip at 0,0, string towards -x."""
    w,h=70,130;im=Image.new('RGBA',(w*U,h*U));d=ImageDraw.Draw(im);gx,gy=48,65;half=44-6*pull;back=13+9*pull;pts=[]
    for i in range(-40,41):
        t=i/40;y=half*math.sin(t*1.25)/math.sin(1.25);x=-back*(abs(t)**1.9)+(3.2*max(0,abs(t)-.86)/.14);pts.append((gx+x,gy+y,1.9*(1-.62*abs(t)**1.4)+.35))
    for dx,k in ((0,(38,22,16)),(-.35,(92,54,32)),(-.75,(150,98,58))):
        r=1 if dx==0 else .72 if dx==-.35 else .3
        for a,b in zip(pts,pts[1:]):d.line([((a[0]+dx)*U,(a[1])*U),((b[0]+dx)*U,(b[1])*U)],fill=k+(255,),width=max(1,round(2*a[2]*r*U)))
    for t in (12,20,60,68):
        x,y,q=pts[t];d.line([((x-q-.3)*U,y*U),((x+q+.3)*U,y*U)],fill=(196,164,110,255),width=5)
    a,b=pts[0],pts[-1];n=(gx-back-1-26*pull,gy)
    for p,q in ((a,n),(n,b)):d.line([(p[0]*U,p[1]*U),(q[0]*U,q[1]*U)],fill=(226,214,188,255),width=3)
    return pm(im.filter(ImageFilter.GaussianBlur(.7))),(gx,gy),(n[0]-gx,0)
def arrow():
    im=Image.new('RGBA',(46*U,8*U));d=ImageDraw.Draw(im);y=4*U
    d.line([(3*U,y),(40*U,y)],fill=(120,82,50,255),width=5);d.line([(3*U,y-1),(40*U,y-1)],fill=(186,140,92,255),width=2)
    d.polygon([(39*U,y-6),(46*U-2,y),(39*U,y+6),(40*U,y)],fill=(206,210,222,255))
    for s in (-1,1):d.polygon([(2*U,y+s*9),(9*U,y+s*9),(12*U,y),(5*U,y)],fill=(196,44,38,255) if s<0 else (150,28,28,255))
    return pm(im.filter(ImageFilter.GaussianBlur(.6)))
def disc(back):
    """A round war shield: planks, iron rim with rivets, a boss. back: its inner side with the strap."""
    n=64*U;Y,X=np.mgrid[0:n,0:n].astype('f4');x,y=(X-n/2)/(n/2),(Y-n/2)/(n/2);r=np.hypot(x,y);R=.94
    rng=np.random.default_rng(5);noise=cv2.GaussianBlur(rng.random((n,n)).astype('f4'),(0,0),1)*1.0;grain=cv2.resize(cv2.GaussianBlur(rng.random((8,n)).astype('f4'),(0,0),1.2),(n,n));grain=(grain-grain.mean())/grain.std()
    pl=(x+1)*3.5;gap=np.exp(-((pl-np.round(pl))/.045)**2);tone=np.array([.92,1.06,.88,1.1,.97,1.04,.9,1])[np.clip(pl.astype(int),0,7)]
    wood=np.dstack([np.full((n,n),v,'f4') for v in ((40,62,116) if not back else (104,72,50))])*(tone*(1+.07*grain)*(1-.65*gap))[...,None]
    N=np.dstack([x*.55,y*.55,np.sqrt(np.clip(1-.3*(x*x+y*y),0,1))]);L=np.array([-.5,-.68,.55]);lit=.42+.75*np.clip(N@L,0,1)
    o=wood*lit[...,None]
    def metal(o,m,nx,ny,base):
        nz=np.sqrt(np.clip(1-nx*nx-ny*ny,0,1));k=np.clip(nx*L[0]+ny*L[1]+nz*L[2],0,1);v=(.28+.62*k+.9*k**14)*(.93+.14*noise);c=np.array(base,'f4')[None,None]*v[...,None];return o*(1-m[...,None])+c*m[...,None]
    e=lambda d:np.clip(d*n/2+.5,0,1);t=(r-.85)/.09;m=e(r-.76)*e(R-r);ux,uy=x/np.maximum(r,1e-3),y/np.maximum(r,1e-3);o=o*(1-.55*np.clip(1-abs(r-.75)/.05,0,1)[...,None]);o=metal(o,m,ux*np.clip(t,-1,1)*.85,uy*np.clip(t,-1,1)*.85,(176,178,196))
    for i in range(12):
        a=i*math.pi/6+.2;q=np.hypot(x-.85*math.cos(a),y-.85*math.sin(a));o=metal(o,e(.045-q),(x-.85*math.cos(a))/.05*.8,(y-.85*math.sin(a))/.05*.8,(214,186,130))
    if not back:
        for a in (math.pi/4,3*math.pi/4):
            u=x*math.cos(a)+y*math.sin(a);v=-x*math.sin(a)+y*math.cos(a);o=metal(o,e(.075-abs(v))*e(.77-abs(u)),-math.sin(a)*v/.09,math.cos(a)*v/.09,(150,150,168))
        q=np.hypot(x,y);o=o*(1-.6*np.clip(1-abs(q-.31)/.07,0,1)[...,None]);o=metal(o,e(.31-q),x/.32*.95,y/.32*.95,(205,190,160))
    else:
        o=metal(o,e(.09-abs(y-.05))*e(.74-abs(x)),0*x,(y-.05)/.1*.7,(120,78,48))
    return np.dstack([o.clip(0,255)/255*e(R-r)[...,None],e(R-r)]).astype('f4')
def blue(p,n):
    """The cloth of the defenders: the painted reds turn blue, the mouth keeps its colour."""
    a=p[...,3:];rgb=p[...,:3]/np.maximum(a,1e-3);h=cv2.cvtColor(rgb.clip(0,1).astype('f4'),cv2.COLOR_RGB2HSV);H,S_,V=h[...,0],h[...,1],h[...,2];d=np.minimum(abs(H-0),abs(360-H))
    k=np.clip((15-d)/5,0,1)*np.clip((S_-.38)/.14,0,1)*np.clip((V-.06)/.08,0,1)
    if n=='lead_down':k=k*(1-M.mask([(78,30),(97,30),(97,52),(80,50)],(p.shape[1],p.shape[0]),1.5))
    k=cv2.GaussianBlur(k,(0,0),1)[...,None];to=cv2.cvtColor(np.dstack([np.full_like(H,216+np.clip(d,0,10)),S_*.8,np.clip(V*.98,0,1)]).astype('f4'),cv2.COLOR_HSV2RGB)
    return np.concatenate([(rgb*(1-k)+to*k)*a,a],2).astype('f4')
def load():
    if C:return
    for n,f in F.items():
        r=M.R[n];s=M.crop(r['src'],r['at'],225);C[n]={k:pm(poly(s,P.TIGHT.get(n,f[k]) if k=='hand' else f[k],1 if k=='hand' else 1.3)) for k in ('up','fore','hand')};C[n]['body']=pm(Image.open(f'{P.HERE}/march-src/body-{n}.webp').convert('RGBA'));C[n]['shin']=M.cut(s,r['shin']).crop((0,0,130*U,215*U))
        if n.endswith('down'):
            for k in ('body','up','fore'):C[n][k]=blue(C[n][k],n)
        b=C[n]['body']
        if 'far' in f:
            m=M.mask(f['far'],(b.shape[1],b.shape[0]),1.3)[...,None];C[n]['far']=b*m
        if n.startswith('spear'):
            m=M.mask([(48,-5),(90,-5),(90,40),(66,47),(57,57 if n=='spear_up' else 52),(53,51)],(b.shape[1],b.shape[0]),1)[...,None];C[n]['nospear']=b*(1-m)
    # A closed fist without its weapon, and the whole sword of the leader for the warrior seen from behind.
    s=M.crop('up0',(0,60),225);C['spear_up']['fist']=pm(poly(s,[(41,121),(51,122),(50,133),(44,135),(39,131)]))
    s=M.crop('up0',(70,105),225);C['sword']=pm(poly(s,[(57,93),(61,91),(67,96),(75,102),(81,103),(86,95),(89,98),(85,105),(89,107),(115,132),(123,148),(110,142),(79,113),(75,119),(72,118),(78,109),(70,107),(57,97)]))
    s=M.crop('down0',(0,40),225);C['spear_down']['fist']=pm(poly(s,[(5,109),(16,109),(17,114),(13,118),(7,119),(4,114)]))
    C['spear']=spear();C['bow']={};C['arrow']=arrow();C['disc']=[disc(False),disc(True)]
HIP={'lead_down':(66,84),'lead_up':(57,96),'spear_down':(39,112),'spear_up':(40,124)}
def legs(o,name,q,lean):
    """q: near foot dx,dy, far foot dx,dy from their places under the hips; drop: how low the hips are."""
    r=M.R[name];hx,hy=r['head'];n=math.hypot(hx,hy);hx,hy=hx/n,hy/n;up=hy<0;g=r['hips'][0][1]+58+(4 if up else 0);drop=q.get('drop',0);feet=q.get('feet',(9,0,-9,0))
    pack.W,pack.H=CW_,CH_
    for i in (1,0):
        hip=r['hips'][i];fx,fy=feet[2*i],feet[2*i+1];ft=(hip[0]+2+fx,g+fy+(fx*.3 if not up else -fx*.3));h=(hip[0]+q.get('sway',0),hip[1]+drop);b=4+drop*.9+abs(fx)*.12;mid=((h[0]+ft[0])/2,(h[1]+ft[1])/2);k=(mid[0]+hx*b,mid[1]+hy*b*.4-3)
        Q=lambda p:(p[0]+OX,p[1]+OY);t=r['tint'];t=t if i==0 else tuple(int(v*.55) for v in t);leg=Image.new('RGBA',(CW_*U,CH_*U));M.thigh(leg,Q(h),Q(k),t);over(o,pm(leg.filter(ImageFilter.GaussianBlur(3))))
        s=pack.place(C[name]['shin'],r['knee'],r['foot'],Q(k),Q(ft));p=pm(s)
        if i:p[...,:3]*=.6
        over(o,p)
def frame(name,q,arms='sword'):
    """q: lean (deg), a (upper arm, deg from straight down, + forward), la, b (forearm the same way), w (wrist), far ..."""
    load();f=F[name];c=C[name];o=np.zeros((CH_*U,CW_*U,4),'f4');legs(o,name,q,0);hip=HIP[name];lean=q.get('lean',0);dx,dy=q.get('sway',0),q.get('drop',0);T=turn(hip,(hip[0]+dx,hip[1]+dy),lean)
    def at(p):v=np.array(T)@np.array([p[0]*U,p[1]*U,1]);return (v[0]/U-OX,v[1]/U-OY)
    body=c['nospear'] if arms in('spear','bow','shield') and 'nospear' in c else c['body'];up=name.endswith('up')
    far=None
    if 'far' in c and ('far' in q or arms in('spear','bow','shield')):
        m=M.mask(f['far'],(body.shape[1],body.shape[0]),1)[...,None];body=body*(1-m);S2=(101,54) if name=='lead_down' else (61,82);E2=(113,69) if name=='lead_down' else (75,101)
        fa=q.get('far',(0,1));s2=at(S2);ang=math.atan2(E2[1]-S2[1],E2[0]-S2[0])+math.radians(fa[0]);L=math.dist(S2,E2)*fa[1];e2=(s2[0]+math.cos(ang)*L,s2[1]+math.sin(ang)*L);far=(bone(S2,E2,s2,e2),e2)
    elif up:far=(None,at(q.get('grip',(70,86))))
    # The near arm.
    S,E,W_=f['S'],f['E'],f['W'];s=at(S);dirn=lambda d:(math.sin(math.radians(d)),math.cos(math.radians(d)))
    u,L1,L2=dirn(q['a']+lean*-1),math.dist(S,E)*q.get('la',1),math.dist(E,W_)*q.get('lb',1);e=(s[0]+u[0]*L1,s[1]+u[1]*L1);v=dirn(q['b']);w=(e[0]+v[0]*L2,e[1]+v[1]*L2)
    if 'nock' in q and arms=='bow' and q.get('ik'):
        # The hand holds the string: the elbow follows it.
        a=math.radians(q['dir']);g=far[1];d=-(14+9*q['pull']+26*q['pull'])*.95*q['ik'];tx,ty=g[0]+math.cos(a)*d,g[1]+math.sin(a)*d
        L1,L2=math.dist(S,E),math.dist(E,W_)+4;D=math.dist(s,(tx,ty));k=max(1,D/(L1+L2)*1.02);L1*=k;L2*=k;D=max(D,abs(L1-L2)+.5);A=math.acos(max(-1,min(1,(L1*L1+D*D-L2*L2)/(2*L1*D))));B=math.atan2(ty-s[1],tx-s[0])+A*q.get('bend',1)
        e=(s[0]+math.cos(B)*L1,s[1]+math.sin(B)*L1);t=(L2-4*k)/L2;w=(e[0]+(tx-e[0])*t,e[1]+(ty-e[1])*t)
    base=math.degrees(math.atan2(W_[1]-E[1],W_[0]-E[0]));now=math.degrees(math.atan2(w[1]-e[1],w[0]-e[0]));rot=now-base+q.get('w',0)
    def hand():
        if arms=='sword' or arms=='shield':
            if name=='spear_up':
                # Under the fist: the sword of the leader, a little smaller.
                over(o,warp(C['sword'],turn((71.5,101),fist(),rot-6,.88)));over(o,warp(c['fist'],turn(W_,w,rot)));return
            over(o,warp(c['hand'],turn(W_,w,rot)));return
        over(o,warp(c['fist'],turn(W_,w,rot)))
    def fist():
        a=math.radians(rot);d=(45.5-W_[0],128-W_[1]) if name=='spear_up' else (10.5-W_[0],114-W_[1]);return (w[0]+math.cos(a)*d[0]-math.sin(a)*d[1],w[1]+math.sin(a)*d[0]+math.cos(a)*d[1])
    def thing(img,grip,p,deg,s=1,flat=1):
        a=math.radians(deg);L=np.array([[math.cos(a),-math.sin(a)],[math.sin(a),math.cos(a)]])@np.diag([s*flat,s]);t=np.array([(p[0]+OX)*U,(p[1]+OY)*U])-L@np.array([grip[0]*U,grip[1]*U]);over(o,warp(img,np.column_stack([L,t])))
    def pole():
        h=fist();thing(C['spear'],(q.get('hold',58),14),h,q['dir'])
    def bowed():
        img,g,n=C['bow'].setdefault(round(q['pull'],2),bow(q['pull']));p=far[1];d=q['dir'];thing(img,g,p,d,q.get('bs',.95))
        if q.get('nock',1):a=math.radians(d);n=(p[0]+math.cos(a)*n[0]*.95,p[1]+math.sin(a)*n[0]*.95);thing(C['arrow'],(4,4),n,d,1)
    def shield(back):
        x,y,d,fl=q.get('sh',(0,0,0,.8));p=far[1];thing(C['disc'][1 if back else 0],(32,32),(p[0]+x,p[1]+y),d,q.get('ss',.72),fl)
    if up:
        if arms=='spear' :pole()
        if arms=='bow':bowed()
        if arms=='shield':shield(True)
        over(o,warp(body,T))
        over(o,warp(c['fore'],bone(E,W_,e,w)));hand()
        over(o,warp(c['up'],bone(S,E,s,e,q.get('uw',1))))
    else:
        if far and arms!='bow' and arms!='spear':over(o,warp(c['far'],far[0]))
        over(o,warp(body,T))
        if arms=='bow':bowed();over(o,warp(c['far'],far[0]))
        if arms=='spear':pole();far and over(o,warp(c['far'],far[0]))
        if arms=='shield':shield(False)
        if name=='lead_down':
            over(o,warp(c['up'],bone(S,E,s,e)));over(o,warp(c['fore'],bone(E,W_,e,w)));hand()
            # The fur lies over the shoulder.
            m=M.mask([(34,40),(48,28),(66,40),(66,53),(58,57),(42,56),(36,54)],(body.shape[1],body.shape[0]),1.5)[...,None];over(o,warp(body*m,T))
        else:
            over(o,warp(c['fore'],bone(E,W_,e,w)));hand();over(o,warp(c['up'],bone(S,E,s,e,q.get('uw',1))))
    return o
def pic(o):
    a=o[...,3:];return Image.fromarray(np.dstack([(o[...,:3]/np.maximum(a,1e-3)*255).clip(0,255),a*255]).astype('u1'),'RGBA')
def mix(a,b,t):
    o={}
    for k in set(a)|set(b):
        x,y=a.get(k),b.get(k)
        if x is None or y is None:o[k]=x if y is None else y;continue
        o[k]=tuple(i+(j-i)*t for i,j in zip(x,y)) if isinstance(x,tuple) else x+(y-x)*t
    return o
def strip(fs,path,cols=8):
    s=[pic(f).resize((CW_*2,CH_*2),Image.LANCZOS) for f in fs];c=Image.new('RGBA',(CW_*2,CH_*2),(70,85,60,255));W=360;H=440
    o=Image.new('RGB',(W*min(cols,len(s)),H*((len(s)+cols-1)//cols)))
    for i,f in enumerate(s):
        b=c.copy();b.alpha_composite(f);b=b.crop((120,100,120+440,100+500)).resize((W,round(W*500/440)));o.paste(b.convert('RGB'),((i%cols)*W,(i//cols)*H))
    o.save(path)
