# The pictures of the yard by night: the same pictures under the moon, with the light of their own windows, lanterns and torches.
import sys,os,numpy as np,cv2
from PIL import Image
A='empire/release/clan-empire-preview/assets/hall/';M='empire/release/clan-empire-preview/assets/map/'
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def G(a,s):return cv2.GaussianBlur(a,(0,0),s)
lab=lambda c:cv2.cvtColor((c/255).astype('f4'),cv2.COLOR_RGB2LAB)
rgb=lambda l:cv2.cvtColor(l.astype('f4'),cv2.COLOR_LAB2RGB).clip(0,1)*255
# Lights in pixels of the picture: w = window, l = lantern, t = torch.
L={'hall-wood':'w108,222 w137,222 w517,223 w546,223 l269,212 l393,212','hall-stone':'','club-wood':'','club-stone':'','ward-wood':'','ward-stone':'','saw-wood':'','saw-stone':'','range-wood':'','range-stone':'','well-wood':'','well-stone':'','bar-wood':'','bar-stone':'','store1':'','store2':'','store3':'','market1':'','market2':'','market3':'','market4':'','market5':'','fence-wood':'','fence-stone':''}
# where the light lies, read by eye from a sheet of all pictures shown 1792 wide
K=2000/1792
SHEET={'club-wood':('w653,142 w673,142 w686,143 w795,142 l726,140 l783,142'),'club-stone':'w967,144 w988,144 w1172,132 l1040,138 l1100,138','ward-wood':'w1287,151 l1318,155 l1371,160','ward-stone':'w1550,158 l1577,154 l1643,155',
 'saw-stone':'w402,460 w415,460','range-wood':'t641,617 t764,617','range-stone':'t1096,608 t1210,609','bar-wood':'w395,937 w421,937 w583,937 w609,937 l469,935 l542,935','bar-stone':'w820,944 w846,944 w1007,944 w1032,943 l889,940 l965,940',
 'store2':'w1391,841 w1411,841 w1569,841 w1588,841 l1434,834 l1544,834','store3':'t53,1227 t143,1229','market1':'w418,1136 w503,1136 l381,1198 l539,1197 w485,1217',
 'market2':'l672,1126 l731,1138 l808,1152 w690,1133 l950,1141','market3':'l1031,1128 l1104,1142 l1130,1137 l1152,1132 l1225,1120 l1268,1128 l1341,1135 w1200,1138','market4':'w111,1409 w283,1416 w73,1439 w144,1449 w175,1448 w190,1449 w212,1453 w258,1453 w276,1453 w320,1446 l348,1437 l43,1502 w120,1506 l142,1515 l203,1519 w247,1516 w275,1516 l377,1499 l69,1551 l286,1548',
 'market5':'w521,1447 w820,1447 w540,1449 w590,1447 w645,1447 w703,1449 w733,1449 w499,1400 w795,1406 l540,1506 l515,1517 l566,1577 l643,1582 l770,1501 l803,1520 w587,1478 w630,1484 w690,1478 w740,1477 w580,1500 w630,1502 w680,1500 l555,1525 l745,1538','fence-wood':'t1047,1485 t1267,1483','fence-stone':'t159,1783 t403,1786'}
def place():     # the same rows as in lights.py
    from PIL import Image as I
    N=list(L);N=[n for n in N if n not in('hall-stone','fence-wood','fence-stone')];N=N+['fence-wood','fence-stone'];x=y=r=0;o={}
    for n in N:
        w,h=I.open(A+n+'.webp').size
        if n.startswith('fence'):off=int(w*.40);w=int(w*.60)-off
        else:off=0
        if x+w>2000:x=0;y+=r+4;r=0
        o[n]=(x-off,y);x+=w+4;r=max(r,h)
    return o
AT=place()
def lights(n):
    if n=='hall-stone':return [('w',s[0],s[1]) for s in HS['w']]+[('l',*s) for s in HS['l']]
    o=[]
    for s in (L[n] or SHEET.get(n,'')).split():
        x,y=map(float,s[1:].split(','))
        if not L[n]:x,y=x*K-AT[n][0],y*K-AT[n][1]
        o.append((s[0],x,y))
    return o
HS={'w':[(104,216),(135,216),(527,216),(557,216)],'l':[(272,200),(400,200)]}
ONE=dict(w=(9,11,.34,10,.16,30),l=(9,12,.95,15,.40,46),t=(11,15,1.05,18,.46,58))      # half width and height of the light itself; near and far glow: strength, size
RED={'store2':.78,'market1':.8};WARM=np.float32((1.0,.56,.20));SMALL={'market2':.8,'market3':.75,'market4':.72,'market5':.6}
def night(n,im,ls,wood,keep=1.):
    d=np.asarray(im.convert('RGBA')).astype('f4');c,al=d[...,:3],d[...,3]/255;H,W=al.shape;yy,xx=np.mgrid[:H,:W].astype('f4')
    l=lab(c);hue=ss(38,58,l[...,2])*ss(40,55,l[...,0])                                  # gold and light keep their colour
    k=.76 if wood else .74;N=l.copy();N[...,0]=l[...,0]*k-1.5
    tint=(-.5,-6.4,.70) if wood else (-.4,-8.2,.50)
    N[...,1]=l[...,1]*(.82 if wood else .8)+tint[0];N[...,2]=l[...,2]*tint[2]+tint[1];N[...,1:]=N[...,1:]*(1-hue[...,None]*.75)+l[...,1:]*hue[...,None]*.75
    # slates and shingles lie open to the moon and turn blue
    ch=np.hypot(l[...,1],l[...,2]);f=(G(ss(24,13,ch),1.6) if wood else G(ss(6.5,1.5,l[...,2]),1.6))*(1-hue)*ss(6,16,l[...,0]);f=(f*(.9 if wood else .8)).astype('f4')
    N[...,1]=N[...,1]*(1-f)+(-.6+.25*l[...,1])*f;N[...,2]=N[...,2]*(1-f)+(-12.5+.35*l[...,2])*f;N[...,0]+=1.2*f
    # grass and bare earth under the walls take the night of the ground around them
    m=np.load('nighty/map-'+('wood' if wood else 'stone')+'.npz');Q=(l-m['a'])@m['b'].T.astype('f4')+m['c'].astype('f4');Q[...,0]=Q[...,0]*1.10+.6;u=Q[...,1];Q[...,1]=u-2.6*ss(.5,4,u)*(1-ss(9,15,u))
    g=ss(5,0,l[...,1])*ss(9,15,l[...,2])*ss(60,48,l[...,0])
    if n.startswith('range'):g=np.maximum(g,.9*(1-hue))
    g=G(g.astype('f4'),.8)[...,None];N=N*(1-g)+Q*g
    if n.startswith('well'):w=ss(2,-5,l[...,2])[...,None];N=N*(1-w)+(l*np.float32((.92,1,1.25))+np.float32((2,-2,-7)))*w       # the water shines
    o=rgb(N);o=255*(o/255)**1.04
    E=np.zeros((H,W),'f4');near=np.zeros((H,W),'f4');far=np.zeros((H,W),'f4');z=SMALL.get(n,1)
    for t,x,y in ls:
        rx,ry,a,s,b,q=ONE[t];rx,ry,s,q=rx*z,ry*z,s*z,q*z;r=((xx-x)/rx)**2+((yy-y)/ry)**2
        E=np.maximum(E,(1-ss(.7,1.9,r)))
        near+=a*np.exp(-((xx-x)**2+(yy-y)**2)/(2*s*s));far+=b*np.exp(-((xx-x)**2+((yy-y-q*.25)/1.1)**2)/(2*q*q))
    bright=ss(42,62,l[...,0])*ss(24,44,l[...,2])*ss(-2,10,l[...,1]);E=(E*bright)[...,None]
    al3=(c/255)**.9;shine=1-np.exp(-(near+far));o=o+255*al3*WARM*shine[...,None]*1.55
    o=o if n not in RED else rgb(lab(o)*np.float32((1,RED[n],RED[n]))+0)
    hot=np.clip(c*np.float32((1.12,1.08,.98))+np.float32((14,8,0)),0,255);o=o*(1-E)+hot*E
    halo=G(E[...,0],3.2*z)*.9+G(E[...,0],9*z)*.9;o=o+np.float32((255,140,48))*(halo*(1-E[...,0]))[...,None]*.34
    return np.dstack([o.clip(0,255),d[...,3]]),shine
def save(n,a,q=84):
    f=A+'night/'+n+'.webp';Image.fromarray(a.round().astype('u1'),'RGBA').save(f,quality=q,method=6,alpha_quality=92);return os.path.getsize(f)//1024
if __name__=='__main__':
    kb={}
    for n in L:
        wood='stone' not in n and n not in('store3','market5');a,_=night(n,Image.open(A+n+'.webp'),lights(n),wood);kb[n]=save(n,a,80 if n.startswith('fence') else 84)
    for n in ('wind','granite','snarl','sage'):a,_=night(n,Image.open(A+n+'.webp'),[],True);kb[n]=save(n,a)
    a,_=night('down0',Image.open(M+'down0.webp'),[],True);kb['down0']=save('down0',a);print(sum(kb.values()),kb)
