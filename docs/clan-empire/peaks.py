# The twelve rocks and mountains: what boulders each of them is made of. peaks.py > peaks.json
import json,random,math
MAIN=["boulder_01"]*5+["namaqualand_boulder_03"];SMALL=["boulder_01","rock_09","namaqualand_boulder_02","namaqualand_boulder_03","rock_07"]
def massif(s,tops,rings=((.38,5,.72),(.72,8,.42),(1.0,10,.2)),foot=8,deep=.55,**k):
    r=random.Random(s);P=[]
    def put(m,x,z,h,w,lean=.22):P.append([m,x,h*.33,z,w,h*1.32,w*r.uniform(.8,1),r.uniform(0,6.3),r.uniform(-lean,lean)])
    for x,h,w in tops:
        put("boulder_01",x,0,h,w*.8,.12);put("boulder_01",x+r.uniform(-.1,.1)*w,-.08*w,h*.93,w*.7,.15)
        for ro,n,q in rings:
            for i in range(n):
                a=2*math.pi*(i+r.uniform(-.35,.35))/n;hh=h*q*r.uniform(.8,1.3)
                put(r.choice(MAIN),x+math.cos(a)*ro*w*.72,math.sin(a)*ro*w*deep,hh,w*r.uniform(.42,.62)*(1.15-ro*.35))
    wide=max(abs(x)+w*.75 for x,h,w in tops)
    for i in range(foot):
        x=r.uniform(-1,1)*wide;q=r.uniform(.08,.17);z=.42*math.sqrt(max(0,1-(x/wide)**2))+r.uniform(0,.08)
        P.append([r.choice(SMALL),x,q*.15,z,q*1.4,q,q,r.uniform(0,6.3),r.uniform(-.3,.3)])
    return dict(parts=[[v if isinstance(v,str) else round(v,3) for v in p] for p in P],**k)
K={"p1":massif(1,[(0,1.3,.85),(-.5,.72,.6),(.55,.6,.5)],snow=.52),
"p2":massif(5,[(-.3,1.15,.72),(.36,.9,.68)],snow=.5),
"p3":massif(9,[(.15,1.4,.7),(-.4,.95,.6),(.62,.72,.45)],snow=.58),
"p4":massif(14,[(-.1,.95,.95),(.55,.72,.5)],snow=.34),
"r1":massif(21,[(-.55,.6,.5),(0,.72,.55),(.55,.56,.5)],green=.3),
"r2":massif(25,[(-.35,.5,.6),(.32,.78,.55)],green=.4),
"r3":massif(33,[(0,.62,.85)],green=.5),
"r4":massif(38,[(-.2,.95,.5),(.35,.5,.5)],green=.25),
"g1":massif(44,[(-.55,.85,.52),(.55,.75,.52)],green=.3,foot=5,snow=.62),
"f1":massif(52,[(-.56,1.0,.56),(.58,.85,.56),(-.2,.98,.3),(.2,.92,.3),(0,.78,.2)],green=.42,foot=0,snow=.62),
"f2":massif(57,[(-.54,.72,.55),(.54,1.08,.58),(-.2,.86,.3),(.2,.98,.3),(0,.74,.2)],green=.42,foot=0,snow=.62),
"c1":massif(63,[(0,.42,.6)],green=.4,foot=6)}
json.dump(K,open("peaks.json","w"))
