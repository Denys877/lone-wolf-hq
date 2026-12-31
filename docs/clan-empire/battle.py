# The fighters of the map: ten rows of painted wolves in the moments of a blow.
#   python3 docs/clan-empire/battle.py release/clan-empire-preview/assets/map > cells.txt
# The second line of the answer goes into CELLS of map-fight.mjs. The arms are cut off by battle_parts.py
# (needs LaMa for the hole behind them, its result lies in march-src) and moved by battle_pose.py.
from battle_pose import *
S0=dict(lean=0,sway=0,drop=2,la=1,lb=1,w=0)
K=lambda **q:{**S0,**q}
DOWN=dict(
 guard=K(a=-8,b=78,w=-30,feet=(13,2,-12,-2),drop=4,lean=1),
 wind=K(a=-115,b=195,w=-8,feet=(9,0,-15,-3),drop=3,sway=-4,lean=-7),
 swing=K(a=-10,b=120,w=-6,feet=(15,2,-13,-2),drop=4,sway=2,lean=2,la=1.1),
 hit=K(a=62,b=66,w=44,feet=(21,3,-12,-2),drop=7,sway=6,lean=9,la=1.15),
 low=K(a=42,b=30,w=36,feet=(20,3,-12,-2),drop=7,sway=5,lean=8),
 up=K(a=-150,b=184,w=48,feet=(8,0,-8,0),drop=0,lean=-4,la=1.15))
UP=dict(
 guard=K(a=18,b=112,w=-22,feet=(12,-1,-11,2),drop=4,lean=1),
 wind=K(a=-128,b=200,w=-6,feet=(8,0,-14,2),drop=3,sway=-4,lean=-7),
 swing=K(a=-175,b=158,w=-12,feet=(13,-1,-12,2),drop=3,sway=1,lean=1,la=.9),
 hit=K(a=96,b=88,w=8,feet=(18,-2,-12,2),drop=6,sway=6,lean=8),
 low=K(a=70,b=50,w=14,feet=(18,-2,-12,2),drop=6,sway=5,lean=7),
 up=K(a=-168,b=178,w=44,feet=(8,0,-8,0),drop=0,lean=-3))
def sword(k,lead=False):
    g,w,s,h,l,u=(k[x] for x in('guard','wind','swing','hit','low','up'))
    return [g,mix(g,w,.55),w,s,h,l,mix(l,g,.5),u]
SPD=dict(hold=60,far=(6,1.05))
SPEAR={'d':[K(a=-32,b=48,feet=(13,2,-13,-2),drop=4,lean=1,dir=14,hold=62,far=(0,1)),K(a=-75,b=20,feet=(10,1,-15,-3),drop=5,sway=-5,lean=-6,dir=16,hold=70,far=(8,.95)),
 K(a=18,b=66,feet=(18,2,-13,-2),drop=6,sway=3,lean=5,dir=18,hold=56,far=(2,1.02)),K(a=52,b=64,feet=(23,3,-13,-2),drop=9,sway=8,lean=11,dir=20,hold=44,far=(-6,1.1)),K(a=-140,b=-176,feet=(8,0,-8,0),drop=0,lean=-3,dir=-72,hold=56,far=(0,1))],
 'u':[K(a=-22,b=64,feet=(12,-1,-12,2),drop=4,lean=1,dir=-26,hold=62),K(a=-68,b=34,feet=(9,0,-15,2),drop=5,sway=-5,lean=-6,dir=-24,hold=70),
 K(a=30,b=92,feet=(16,-1,-12,2),drop=6,sway=3,lean=5,dir=-26,hold=54),K(a=74,b=98,feet=(20,-2,-13,2),drop=8,sway=8,lean=10,dir=-28,hold=42),K(a=-168,b=176,feet=(8,0,-8,0),drop=0,lean=-3,dir=-82,hold=56)]}
SHIELD={'d':[K(a=-40,b=-8,w=-30,feet=(13,2,-12,-2),drop=6,lean=2,far=(-8,.9),sh=(-6,4,8,.86)),K(a=-58,b=-30,w=-24,feet=(16,2,-13,-2),drop=11,lean=5,sway=2,far=(-34,.95),sh=(-9,3,-4,.9),ss=.78),
 {**DOWN['wind'],'far':(-10,.85),'sh':(-6,4,14,.8)},{**DOWN['swing'],'far':(6,.85),'sh':(-6,4,20,.74)},{**DOWN['hit'],'far':(34,.85),'sh':(-2,2,26,.66)},{**DOWN['up'],'far':(10,.9),'sh':(-4,4,10,.8)}],
 'u':[K(a=8,b=40,w=0,feet=(12,-1,-11,2),drop=6,lean=2,grip=(72,84),sh=(0,0,-8,.8)),K(a=-4,b=26,w=4,feet=(14,-1,-12,2),drop=10,lean=4,sway=2,grip=(74,72),sh=(0,0,-6,.84),ss=.78),
 {**UP['wind'],'grip':(70,86),'sh':(0,0,-8,.78)},{**UP['swing'],'grip':(68,90),'sh':(0,0,-8,.74)},{**UP['hit'],'grip':(62,96),'sh':(0,0,-10,.7)},{**UP['up'],'grip':(70,88),'sh':(0,0,-8,.8)}]}
SHIELD={k:[{'ss':.72,**q} for q in v] for k,v in SHIELD.items()}
BOW={'d':[K(a=-10,b=60,feet=(12,2,-12,-2),drop=2,lean=0,dir=22,pull=0.,far=(2,1),nock=1,ik=1),K(a=-30,b=112,feet=(13,2,-13,-2),drop=3,lean=-1,dir=8,pull=.35,far=(-14,1.05),nock=1,ik=1),K(a=-62,b=106,feet=(13,2,-13,-2),drop=3,lean=-3,dir=2,pull=.8,far=(-22,1.1),nock=1,ik=1),
 K(a=-78,b=70,feet=(13,2,-13,-2),drop=3,lean=-3,dir=2,pull=0.,far=(-20,1.1),nock=0),K(a=-150,b=-120,feet=(12,2,-12,-2),drop=2,lean=0,dir=16,pull=0.,far=(-4,1.05),nock=0)],
 'u':[K(a=10,b=84,feet=(12,-1,-11,2),drop=2,lean=0,dir=-22,pull=0.,grip=(80,88),nock=1,ik=1),K(a=-20,b=128,feet=(12,-1,-12,2),drop=3,lean=-1,dir=-30,pull=.35,grip=(82,74),nock=1,ik=1),K(a=-52,b=122,feet=(12,-1,-12,2),drop=3,lean=-3,dir=-34,pull=.8,grip=(84,66),nock=1,ik=1),
 K(a=-72,b=96,feet=(12,-1,-12,2),drop=3,lean=-3,dir=-34,pull=0.,grip=(84,67),nock=0),K(a=-160,b=-130,feet=(12,-1,-11,2),drop=2,lean=0,dir=-20,pull=0.,grip=(80,80),nock=0)]}
ROWS=[('lead_down','sword',sword(DOWN)),('lead_up','sword',sword(UP)),('spear_down','sword',sword(DOWN)),('spear_up','sword',sword(UP)),('spear_down','spear',SPEAR['d']),('spear_up','spear',SPEAR['u']),('spear_down','shield',SHIELD['d']),('spear_up','shield',SHIELD['u']),('spear_down','bow',BOW['d']),('spear_up','bow',BOW['u'])]
def row(i):
    n,arms,ks=ROWS[i];strip([frame(n,q,arms) for q in ks],f'r{i}.png',8)
S=1.25
def cells(i):
    """Every frame trimmed, with the place of its feet: x, y of the anchor inside it."""
    n,arms,ks=ROWS[i];r=M.R[n];ax=r['hips'][0][0]-6+OX;ay=r['hips'][0][1]+58+(4 if n.endswith('up') else 0)+OY;o=[]
    for q in ks:
        f=pic(frame(n,q,arms)).resize((round(CW_*S),round(CH_*S)),Image.LANCZOS);a=np.asarray(f).copy();a[a[...,3]<6]=0;f=Image.fromarray(a);b=f.getbbox();o.append((f.crop(b),round(ax*S-b[0],1),round(ay*S-b[1],1)))
    return o
if __name__=='__main__':
    from multiprocessing import Pool
    import json
    if len(sys.argv)>2:
        with Pool(4) as p:p.map(row,[int(x) for x in sys.argv[2:]])
        sys.exit()
    with Pool(4) as p:R=p.map(cells,range(len(ROWS)),1)
    W=1480;flat=sorted(((f[0].height,f[0].width,i,j) for i,r in enumerate(R) for j,f in enumerate(r)),reverse=True);at={};shelves=[]
    for h,w,i,j in flat:
        for s in shelves:
            if s[1]+w+2<=W:break
        else:s=[sum(x[2] for x in shelves),0,h+2];shelves.append(s)
        at[i,j]=(s[1],s[0]);s[1]+=w+2
    H=sum(x[2] for x in shelves);o=Image.new('RGBA',(W,H))
    for (i,j),p in at.items():o.paste(R[i][j][0],p)
    o.save(sys.argv[1]+'/battle.webp',quality=72,method=6,alpha_quality=88);print(o.size)
    print(json.dumps([[[*at[i,j],f[0].width,f[0].height,round(f[1]),round(f[2])] for j,f in enumerate(r)] for i,r in enumerate(R)],separators=(',',':')))
