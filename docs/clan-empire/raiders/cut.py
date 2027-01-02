# The wolf raiders: two sheets of the owner (three wolves each, from the front and from behind) cut into separate
# wolves without the white. The originals stay with the owner and are not in the repository.
#   python3 cut.py FOLDER   reads FOLDER/243.jpg (front) and FOLDER/242.jpg (back), writes FOLDER/f-a.png ... b-c-shot.png
# a stands and draws, b has just let go, c kneels and draws. Every wolf keeps its own look: no wolf is a frame of another.
# "-shot" is the same wolf without the arrow and with the string at rest, so the flying arrow is never seen twice.
import sys,numpy as np,cv2
from PIL import Image,ImageDraw
D=sys.argv[1]
# quivers, bows and everything to the right of them: left, top, right, bottom
SHARP={'243':[(145,85,235,190),(385,0,600,667),(745,85,835,190),(975,0,1365,667),(1472,205,1560,310),(1700,0,2000,667)],
 '242':[(185,105,275,195),(340,0,600,667),(770,110,855,205),(945,0,1365,667),(1535,215,1620,310),(1705,0,2000,667)]}
def air(name):
    """RGBA of a sheet: white becomes air, thin edges keep the colour of what they belong to."""
    a=np.asarray(Image.open(f'{D}/{name}.jpg').convert('RGB')).astype('f4');lo=a.min(2);sat=a.max(2)-lo
    w=((lo>238)&(sat<8)).astype('u1');n,l,st,_=cv2.connectedComponentsWithStats(w,connectivity=4)
    edge=set(np.unique(np.r_[l[0],l[-1],l[:,0],l[:,-1]]));bg=np.isin(l,[i for i in range(1,n) if i in edge or st[i,4]>40])
    hard=np.zeros(lo.shape,bool)
    for x0,y0,x1,y1 in SHARP[name]:hard[y0:y1,x0:x1]=True
    # crumbs of white between the rags of a cloak, the hairs of a tail or the arrows of a quiver are air too
    w=((lo>228)&(sat<14)&~bg).astype('u1');n,l,st,_=cv2.connectedComponentsWithStats(w,connectivity=8);by=cv2.dilate(bg.astype('u1'),np.ones((9,9),'u1'))>0
    far=cv2.dilate(bg.astype('u1'),np.ones((27,27),'u1'))>0;m=np.maximum(np.bincount(l.ravel(),minlength=n),1);bright=np.bincount(l.ravel(),lo.ravel(),n)/m;q=np.zeros_like(hard)
    for x0,y0,x1,y1 in SHARP[name][::2]:q[y0:y1,x0:x1]=True
    bg|=np.isin(l,[i for i in np.unique(np.r_[l[by],l[far&~hard],l[q]]) if i and bright[i]>236 and m[i]>2])
    solid=(~bg).astype('u1');n,l,st,_=cv2.connectedComponentsWithStats(solid);solid=np.isin(l,[i for i in range(1,n) if st[i,4]>900]).astype('u1')
    dist=cv2.distanceTransform(solid,cv2.DIST_L2,5);soft=cv2.medianBlur(a.astype('u1'),3).astype('f4')
    def body(deep):
        """The colour of the nearest safe pixel, and how much of a pixel it fills over the white."""
        deep=deep.astype('u1');_,lab=cv2.distanceTransformWithLabels(1-deep,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);ys,xs=np.nonzero(deep);look=np.zeros((lab.max()+1,2),'i4');look[lab[ys,xs]]=np.c_[ys,xs];n=look[lab]
        F=soft[n[...,0],n[...,1]];V=255-F;return F,np.clip(((255-a)*V).sum(2)/np.maximum((V*V).sum(2),1),0,1)
    # fur and rags fade into the white over many pixels, feathers, bow and arrows end at once
    F,al=body(dist>=3.4);G,bl=body(dist>=9)
    F=np.where(hard[...,None],F,G);al=np.where(hard,al,bl);ramp=np.clip((dist-4)/5,0,1);full=np.where(hard,dist>=3.4,dist>=9)
    un=np.clip((a-(1-al[...,None])*255)/np.maximum(al[...,None],.05),0,255);t=np.clip((al-.55)/.4,0,1)[...,None]
    col=np.where(full[...,None],a,un*t+F*(1-t));col=np.where((full|~hard)[...,None],col,np.minimum(col,F*1.12+8))
    al=np.where(full,1,np.where(hard,al,np.maximum(al,ramp)))*cv2.dilate(solid,np.ones((3,3),'u1'));al[al<.07]=0
    return np.dstack([col,al*255]).clip(0,255).astype('u1')
# left and right edge of every wolf, the ends of the bow, the visible parts of string and arrow: (width, points...)
WOLVES={
 'f':dict(src='243',a=dict(x=(40,590),tips=((399,30),(433,392)),lines=[(7,(398,33),(290,190)),(7,(293,232),(431,391)),(20,(302,205),(340,204)),(8,(338,203),(500,199)),(8,(519,199),(545,198)),(24,(545,198),(580,198))]),
  b=dict(x=(630,1180),nock=(1033,198)),
  c=dict(x=(1370,1930),tips=((1733,138),(1773,502)),lines=[(7,(1732,139),(1654,309)),(7,(1660,354),(1676,394),(1693,426)),(5,(1730,447),(1772,502)),(4,(1712,446),(1721,462)),(5,(1700,414),(1714,431)),(21,(1671,320),(1704,319)),(8,(1703,318),(1830,313)),(8,(1852,312),(1880,311)),(24,(1880,311),(1916,310))])),
 'b':dict(src='242',a=dict(x=(50,590),tips=((398,34),(428,393)),lines=[(7,(397,36),(343,119)),(7,(368,317),(427,392)),(8,(385,193),(488,192)),(8,(509,192),(530,191)),(24,(530,191),(568,191))]),
  b=dict(x=(630,1180),nock=(1043,188)),
  c=dict(x=(1395,1940),tips=((1759,152),(1788,509)),lines=[(7,(1758,156),(1716,240)),(7,(1713,418),(1726,433)),(7,(1774,492),(1787,508)),(8,(1738,312),(1853,310)),(8,(1876,309),(1900,308)),(24,(1898,308),(1937,308))]))}
def without(im,lines):
    """The same wolf with the lines taken out: painted over inside the body, air outside."""
    def mask(more):
        m=Image.new('L',(im.shape[1],im.shape[0]),0);d=ImageDraw.Draw(m)
        for w,*p in lines:d.line(p,fill=255,width=w+more)
        return np.asarray(m)
    thin,wide=mask(0),mask(7);col=cv2.inpaint(im[...,:3].copy(),thin,5,cv2.INPAINT_TELEA);al=im[...,3].copy()
    # nothing that thin belongs to the body: what an opening keeps does
    body=cv2.morphologyEx((al>110).astype('u1'),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)));body=cv2.GaussianBlur(body*255.,(0,0),.8)
    al=np.where(thin>0,body,np.where(wide>0,np.minimum(al,cv2.dilate(body,np.ones((5,5),'u1'))),al))
    for w,*p in lines:                                # the point of the arrow is always in the air
        if w==24:(x0,y0),(x1,y1)=p;al[y1-15:y0+15,x0-1:x1+6]=0
    return np.dstack([col,al.clip(0,255).astype('u1')])
def under(im,draw):
    """What is drawn behind the wolf."""
    k=4;h,w=im.shape[:2];o=Image.new('RGBA',(w*k,h*k));draw(ImageDraw.Draw(o),k);o=o.resize((w,h),Image.LANCZOS);o.alpha_composite(Image.fromarray(im));return np.asarray(o)
def rest(tips,bow=17):
    (x0,y0),(x1,y1)=tips;p=[(x0+(x1-x0)*t-4*bow*t*(1-t),y0+(y1-y0)*t) for t in np.linspace(0,1,41)]
    return lambda d,k:d.line([(x*k,y*k) for x,y in p],fill=(92,72,60,255),width=3*k,joint='curve')
if __name__=='__main__':
    for v,W in WOLVES.items():
        sheet=air(W['src'])
        q=sheet[150:230,1185:1430].copy();q[:,:1233-1185]=0;ys,xs=np.nonzero(q[...,3]>12);arrow=q[ys.min():ys.max()+1,xs.min():xs.max()+1]
        a=Image.fromarray(arrow).rotate(np.degrees(np.arctan2(-9 if v=='b' else -14,170)),Image.BICUBIC,expand=True);a=a.crop(a.getbbox());a.save(f'{D}/{v}-arrow.png')
        for k in 'abc':
            w=W[k];x0,x1=w['x'];one=sheet.copy();one[:,:x0]=0;one[:,x1:]=0
            n,l,st,_=cv2.connectedComponentsWithStats((one[...,3]>0).astype('u1'));big=1+np.argmax(st[1:,4]);near=cv2.dilate((l==big).astype('u1'),np.ones((9,9),'u1'));one[~np.isin(l,np.unique(l[near>0]))]=0
            if k=='b':
                shot=one;long=a.resize((250,round(a.height*250/a.width)),Image.LANCZOS);nx,ny=w['nock'];s=Image.new('RGBA',(one.shape[1],one.shape[0]))
                s.paste(long,(nx,ny-long.height//2),long);s.alpha_composite(Image.fromarray(one));drawn=np.asarray(s)
                if v=='f':                            # seen from the front the arrow lies before the bow, over the fist
                    s=Image.fromarray(one);piece=Image.new('RGBA',s.size);piece.paste(long,(nx,ny-long.height//2),long);p=np.asarray(piece).copy();p[:,:1128]=0;p[206:]=0;s.alpha_composite(Image.fromarray(p));t=Image.new('RGBA',s.size);t.paste(long,(nx,ny-long.height//2),long);t.alpha_composite(s);drawn=np.asarray(t)
            else:drawn=one;shot=under(without(one,w['lines']),rest(w['tips']))
            for tail,im in(('',drawn),('-shot',shot)):Image.fromarray(im).save(f'{D}/{v}-{k}{tail}.png')
