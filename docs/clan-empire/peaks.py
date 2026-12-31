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
K={"p1":massif(1,[(0,1.85,.8),(-.5,.95,.6),(.55,.75,.5),(-.2,1.3,.5)],snow=.68),
"p2":massif(5,[(-.3,1.65,.7),(.36,1.2,.66)],snow=.62),
"p3":massif(9,[(.15,1.95,.68),(-.4,1.3,.58),(.62,.9,.45)],snow=.72),
"p4":massif(14,[(-.1,1.35,.9),(.55,.95,.5)],snow=.46),
"r1":massif(21,[(-.55,.75,.5),(0,1.0,.55),(.55,.7,.5)],green=.34),
"r2":massif(25,[(-.35,.6,.6),(.32,1.05,.55)],green=.45),
"r3":massif(33,[(0,.7,.85)],green=.5),
"r4":massif(38,[(-.2,1.3,.5),(.35,.6,.5)],green=.3),
"g1":massif(44,[(-.55,1.2,.52),(.55,1.0,.52)],green=.35,foot=5,snow=.9),
"f1":massif(52,[(-.56,1.7,.5),(.57,1.45,.5),(-.22,1.5,.32),(.22,1.42,.32),(0,1.25,.24)],green=.5,foot=3,snow=1.15),
"f2":massif(57,[(-.56,1.3,.5),(.56,1.75,.5),(-.22,1.35,.32),(.22,1.5,.32),(0,1.2,.24)],green=.5,foot=3,snow=1.1),
"c1":massif(63,[(0,.42,.6)],green=.4,foot=6),
"b1":massif(71,[(0,.62,.5)],foot=5,green=.3),"b2":massif(74,[(-.1,.45,.45),(.35,.3,.3)],foot=6,green=.2),"b3":massif(77,[(0,.36,.55)],foot=5,green=.15),"b4":massif(81,[(-.25,.55,.35),(.25,.4,.4)],foot=4,green=.4)}
json.dump(K,open("peaks.json","w"))
