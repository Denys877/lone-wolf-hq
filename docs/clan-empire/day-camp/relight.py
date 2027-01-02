# The hut and the fortress of the night paintings in the light of the day.
import numpy as np,cv2
from PIL import Image
A='empire/release/clan-empire-preview/assets/scenes/'
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def cutout(stage,pts,k,off,grow=6):
    im=np.asarray(Image.open(A+f'camp-{stage}.webp').convert('RGB'));H,W=im.shape[:2]
    p=np.int32([(off[0]+x/k,off[1]+y/k) for x,y in pts]);m=np.zeros((H,W),'u1');cv2.fillPoly(m,[p],1)
    e=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*grow+1,)*2);inner=cv2.erode(m,e);outer=cv2.dilate(m,e);g=np.full((H,W),cv2.GC_BGD,'u1');g[outer>0]=cv2.GC_PR_BGD;g[m>0]=cv2.GC_PR_FGD;g[inner>0]=cv2.GC_FGD
    return im,m,g
def soft(M):return np.clip((cv2.GaussianBlur(M.astype('f4'),(0,0),1.1)-.42)/.5,0,1)
def day(im,m,clothes,green,wood=False):
    """Takes the night and the torches out of the walls and lights them from the upper left."""
    f=im.astype('f4')/255;lin=f**2.2;lab=cv2.cvtColor(f,cv2.COLOR_RGB2LAB);Y=(lin@np.float32([.2126,.7152,.0722]))+.002;l=np.log(Y)
    w=cv2.GaussianBlur(m.astype('f4'),(0,0),1);blur=lambda a,s:cv2.GaussianBlur(a*w,(0,0),s)/np.maximum(cv2.GaussianBlur(w,(0,0),s),1e-3)
    g=l.astype('f4');base=.5*blur(g,16)+.5*blur(g,42);fine=g-base
    mean=(base*m).sum()/m.sum();l2=(np.log(.125 if not wood else .118)+(base-mean)*.26+fine*(.98 if not wood else .95))
    # colour: what the torches and the sky laid over is taken back to the colour of the stone
    a,b=lab[...,1],lab[...,2];A0,B0=blur(a,14),blur(b,14);ta,tb=(2.2,9.) if not wood else (7.,19.)
    a2=ta+(a-A0)*.8+(A0-A0.mean())*.03;b2=tb+(b-B0)*.8
    Y2=np.exp(l2);L2=np.where(Y2>.008856,116*np.cbrt(Y2)-16,903.3*Y2)
    g=np.clip(green,0,1);a2=a2*(1-g)+(-13+(a-A0)*.5)*g;b2=b2*(1-g)+(24+(b-B0)*.5)*g;L2=L2*(1-g)+np.clip(L2*.80,0,62)*g
    o=cv2.cvtColor(np.dstack([np.clip(L2,0,97),a2,b2]).astype('f4'),cv2.COLOR_LAB2RGB).clip(0,1)
    # cloth, fire and lit windows keep colours of their own
    k=np.clip(clothes,0,1)[...,None];cl=(f**.74*np.float32([1.22,1.12,1.12])).clip(0,1);o=o*(1-k)+cl*k
    hot=ss(.66,.97,f[...,0])*ss(.24,.52,f[...,0]-f[...,2]);hot=cv2.GaussianBlur(hot,(0,0),.9)[...,None]*(1-k);o=o*(1-hot)+(f*np.float32([1.02,1.02,1.05])).clip(0,1)*hot
    return o*255
if __name__=='__main__':
    C=[(912,450),(935,450),(937,472),(965,478),(965,290),(1000,262),(1030,262),(1033,198),(1037,198),(1102,240),(1037,242),(1037,265),(1090,262),(1113,290),(1113,350),(1122,350),(1122,285),(1135,240),(1148,290),(1160,312),(1165,230),(1150,210),(1148,150),(1165,120),(1255,110),(1256,33),(1262,33),(1362,66),(1320,82),(1262,78),(1262,110),(1350,115),(1375,140),(1372,200),(1365,220),(1440,218),(1460,225),(1475,250),(1492,193),(1515,250),(1517,275),(1552,310),(1552,340),(1590,342),(1590,310),(1577,285),(1600,262),(1652,250),(1653,183),(1660,183),(1728,212),(1660,222),(1660,245),(1742,265),(1742,300),(1736,358),(1660,378),(1655,335),(1630,335),(1630,390),(1545,412),(1548,435),(1586,432),(1590,560),(1600,690),(1606,700),(1590,742),(1480,742),(1340,738),(1290,716),(1180,730),(1040,700),(960,705),(912,690)]
    im,m,g=cutout(3,[(x-910,y) for x,y in C],1.2941,(300,140),5)
    cv2.grabCut(im,g,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK);M=((g==1)|(g==3)).astype('u1');M=cv2.morphologyEx(M,cv2.MORPH_OPEN,np.ones((2,2),'u1'));n,l,st,_=cv2.connectedComponentsWithStats(M);M=np.isin(l,[i for i in range(1,n) if st[i,4]>40]).astype('u1')
    f=im.astype('f4');Q=lambda *a:np.int32([(300+(x-910)/1.2941,140+y/1.2941) for x,y in a]);red=np.zeros(M.shape,'u1');P=[Q((1318,284),(1412,290),(1412,432),(1364,458),(1318,425)),Q((1176,428),(1222,428),(1222,575),(1198,598),(1176,580)),Q((1516,428),(1562,428),(1562,575),(1540,598),(1516,580)),Q((1258,38),(1364,66),(1262,82)),Q((1034,204),(1102,240),(1034,238)),Q((1654,188),(1730,212),(1656,224))]
    cv2.fillPoly(red,P,1);red=cv2.GaussianBlur(red.astype('f4'),(0,0),.9)
    grn=np.zeros(M.shape,'u1');cv2.fillPoly(grn,[Q((1070,470),(1082,520),(1118,560),(1176,600),(1172,640),(1040,640),(1000,700),(965,700),(1010,610),(1040,560)),Q((1060,640),(1212,655),(1212,712),(1050,690)),Q((1520,655),(1600,640),(1606,742),(1525,742)),Q((1226,712),(1290,712),(1300,742),(1215,742)),Q((1560,560),(1592,565),(1592,632),(1560,632))],1)
    dark=ss(64,44,f.max(2));grn=cv2.GaussianBlur(grn.astype('f4'),(0,0),4)*cv2.GaussianBlur(dark,(0,0),2.2)
    pole=np.zeros_like(M);[cv2.line(pole,tuple(map(int,Q(a)[0])),tuple(map(int,Q(b)[0])),1,2) for a,b in (((1259,36),(1259,112)),((1034,200),(1034,265)),((1655,185),(1655,250)))];M=np.maximum(M,pole);o=day(im,M,red,grn);Image.fromarray(np.dstack([o,soft(M)*255]).astype('u1')[100:780,280:1000]).save('day/castle0.png')
    # the whole fortress for the wide picture: what the banner and the tent hid is the left side mirrored
    k=np.asarray(Image.open('day/castle0.png')).astype('f4');F=np.zeros((700,760,4),'f4');F[:680,:720]=k;pm=lambda q:np.dstack([q[...,:3]*q[...,3:]/255,q[...,3:]])
    px=lambda x,y:(int(20+(x-910)/1.2941),int(40+y/1.2941))
    x0,y0=px(965,300);x1,y1=px(1113,735);tw=pm(F)[y0:y1,x0-34:x1+4][:,::-1].copy();h,w=tw.shape[:2];cx=px(1660,0)[0];X=cx-(w-34)//2-2;G=np.zeros_like(F);G[y0:y1,X:X+w]=tw;t=ss(y0+6,y0+22,np.arange(700))[:,None,None];G*=t
    G[...]*=ss(760,742,np.arange(760))[None,:,None]
    cw=pm(F)[px(0,345)[1]:px(0,735)[1],px(1113,0)[0]:px(1230,0)[0]][:,::-1];a0=px(1478,0)[0];C2=np.zeros_like(F);C2[px(0,345)[1]:px(0,735)[1],a0:a0+cw.shape[1]]=cw
    zz=np.zeros(F.shape[:2],'f4');zz[px(0,325)[1]:,px(1500,0)[0]:]=1;F[...,3]=F[...,3]*(1-zz)+cv2.GaussianBlur(cv2.erode(F[...,3],np.ones((9,9))),(0,0),1.5)*zz;o2=C2;o2=G+o2*(1-G[...,3:]/255);P0=pm(F);o2=P0+o2*(1-P0[...,3:]/255);Image.fromarray(np.dstack([o2[...,:3]/np.maximum(o2[...,3:]/255,1e-3),o2[...,3]]).clip(0,255).astype('u1')).save('day/castle1.png')
    U=[(66,420),(235,240),(232,224),(490,178),(485,108),(565,98),(570,145),(612,138),(618,160),(604,195),(772,405),(745,416),(712,402),(712,540),(780,545),(782,632),(738,640),(742,662),(640,662),(636,678),(520,674),(420,690),(300,664),(236,662),(140,652),(100,640),(122,590),(122,428)]
    im,m,g=cutout(1,U,1.9565,(360,420),4)
    cv2.grabCut(im,g,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK);M=((g==1)|(g==3)).astype('u1');M=np.maximum(M,cv2.erode(m,np.ones((7,7),'u1')))
    Z=np.zeros(M.shape,'f4');o=day(im,M,Z,Z,True);Image.fromarray(np.dstack([o,soft(M)*255]).astype('u1')[440:800,380:780]).save('day/hut0.png')
    t=Image.new('RGB',(1560,700),(120,165,215));
    for n_,x in (('castle1',0),('hut0',740)):
        i=Image.open(f'day/{n_}.png');i=i if n_=='castle1' else i.resize((800,720),3);t.paste(i,(x,0),i)
    t.save('day/g5.png')
