// The six looks of a lair, from tents to an imperial fortress. The middle of the square of land lies at 0,0;
// it is 2.1 wide and 2.1 deep, the camera looks from above, so depth takes a little more than half of its length.
const {PI,cos,sin,atan2,hypot}=Math;
export function homes(k,l){
 const {T,V,s,R,block,put,beam,log,pile,wall,arch,column,roof:roof0,model,torch,brazier,lantern,rocks,wolf,glowMat,fence,mark,add,skull,tusk,crystal,ground,flame,boards,glyph}=k;
 // Old timber is greyer than the fresh planks of a sawmill.
 const mute=(c,k=.5)=>"#"+new T.Color(c).lerp(new T.Color("#8d8a86"),k).getHexString(),M={...k.M,wood:c=>k.M.wood(mute(c??"#a8805c")),plank:c=>k.M.plank(mute(c??"#d9b088",.42)),slate:c=>{const m=k.M.slate(c);m.color.multiplyScalar(1.9);return m;}};
 const lamp=(x,y,z,c,q=1,reach=1.1)=>k.lamp(x,y,z,c==="#ff9e48"||c==="#ff9a48"?"#ffb878":c,q*(l<4?.5:.8),reach);
 const wood=c=>M.wood(c),pale=["#8b9098","#7a7f88","#979aa0","#6f747d"],warm=["#a5a09a","#948f8a","#b3aea6","#86817c"],dark=["#666b78","#575c69","#747987","#4d525e"];
 const tones=[0,pale,pale,pale,pale,dark,warm][l];
 const roof=(x,y,z,w,len,rise,o={})=>roof0(x,y,z,w,len,rise,{tones:["#8f7f70","#7d6e61","#a08f7e","#6d6057"],slates:l>5?["#6a86b8","#5a74a2","#7a96c6","#637eb0"]:l>4?["#8a82ae","#7a729c","#9a92be","#827aa6"]:["#8794b4","#7480a0","#97a4c4","#7d8aaa"],...o});
 // ---- small parts
 const window=(x,y,z,w,h,t=0,pointed=true)=>{const q=new T.Shape();q.moveTo(-w/2,0);q.lineTo(-w/2,h*.62);if(pointed){q.quadraticCurveTo(-w/2,h*.85,0,h);q.quadraticCurveTo(w/2,h*.85,w/2,h*.62);}else{q.lineTo(-w/2,h);q.lineTo(w/2,h);}q.lineTo(w/2,0);
  const g=new T.Group(),a=new T.Mesh(new T.ShapeGeometry(q,8),glowMat("#ffae3c",2.1));a.position.z=.004;g.add(a);const f=new T.Mesh(new T.ShapeGeometry(q,8),M.wood("#33251c"));f.scale.set(1.5,1.22,1);f.position.set(0,-h*.08,.001);g.add(f);
  const bar=new T.Mesh(new T.BoxGeometry(w*.12,h*.95,.006),M.wood("#2b1f17"));bar.position.set(0,h*.46,.007);g.add(bar);const c2=new T.Mesh(new T.BoxGeometry(w,h*.06,.006),M.wood("#2b1f17"));c2.position.set(0,h*.42,.007);g.add(c2);
  g.position.set(x,y,z);g.rotation.y=t;put.to.add(g);};
 const stakes=(x0,z0,x1,z1,h,q=.034,c="#8a6a50")=>{const L=hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/(q*1.9)));for(let i=0;i<=n;i++){const f=i/n,H=h*R(.92,1.07),x=x0+(x1-x0)*f,z=z0+(z1-z0)*f,m=wood(["#8a6a50","#7a5c45","#99775a"][Math.floor(R(0,3))]),g=new T.Mesh(new T.CylinderGeometry(q,q*1.08,H,8),m);put(g,x,H/2,z,R(0,3),R(-.02,.02),R(-.02,.02));put(new T.Mesh(new T.ConeGeometry(q,q*3,8),M.wood("#c29a72")),x,H+q*1.45,z,R(0,3));}
  const m=h*.7,dx=(z1-z0)/L*q*1.2,dz=-(x1-x0)/L*q*1.2;beam([x0-dx,m,z0-dz],[x1-dx,m,z1-dz],q*.9,wood("#6f5340"));};
 // A wall of whole trunks with a walk on top: the wooden fortress.
 const logwall=(x0,z0,x1,z1,h)=>{const n=Math.round(h/.085);for(let i=0;i<n;i++)log([x0,.045+i*.082,z0],[x1,.045+i*.082,z1],.046);const L=hypot(x1-x0,z1-z0),m=Math.round(L/.12);for(let i=0;i<m;i++){const f=(i+.5)/m;put(block(.085,.12,.05,wood("#8a6447"),.006),x0+(x1-x0)*f,h+.09,z0+(z1-z0)*f,atan2(-(z1-z0),x1-x0));}beam([x0,h+.02,z0],[x1,h+.02,z1],.05,wood("#7a583f"));};
 const crenel=(x0,z0,x1,z1,y,d,h=.075,m=pale)=>{const L=hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/.135)),t=atan2(-(z1-z0),x1-x0);for(let i=0;i<n;i++){const f=(i+.5)/n;put(block(.078,h,d,M.stone(m[i%m.length]),.008,.8),x0+(x1-x0)*f,y+h/2,z0+(z1-z0)*f,t);}};
 // Stone between two points, with a walk and teeth.
 const curtain=(x0,z0,x1,z1,h,d=.13)=>{const t=atan2(-(z1-z0),x1-x0),L=hypot(x1-x0,z1-z0),x=(x0+x1)/2,z=(z0+z1)/2;wall(x,0,z,L,h,d,{turn:t,tones,c:.085});put(block(L,.03,d*1.25,M.stone(tones[2]),.008),x,h+.012,z,t);const nx=sin(t)*d*.5,nz=cos(t)*d*.5;crenel(x0+nx,z0+nz,x1+nx,z1+nz,h+.02,.045,.075,tones);};
 // A round tower of cut stones: courses of blocks around a dark core.
 const tower=(x,z,q,h,o={})=>{const c=.085,n=Math.round(h/c),y0=o.y??0;const core=new T.Mesh(new T.CylinderGeometry(q*.95,q*1.0,h,24),M.stone("#3f434b"));put(core,x,y0+h/2,z);
  for(let i=0;i<n;i++){const f=i/n,r=q*(1.1-.1*Math.min(1,f*3)),m=Math.max(9,Math.round(r*2*PI/.15));for(let j=0;j<m;j++){const a=(j+(i%2)/2)/m*2*PI;if(sin(a)<-.35)continue;const b=block(r*2*PI/m-.006,h/n-.006,.05,M.stone(tones[Math.floor(R(0,4))]),.009,.8);put(b,x+cos(a)*(r-.02),y0+(i+.5)*h/n,z+sin(a)*(r-.02),PI/2-a);}}
  const top=y0+h,R2=q*1.16;for(let j=0;j<Math.round(R2*2*PI/.11);j++){const a=j/Math.round(R2*2*PI/.11)*2*PI;put(block(.045,.07,.07,M.stone(tones[1]),.006),x+cos(a)*q*1.02,top-.02,z+sin(a)*q*1.02,PI/2-a);}
  put(new T.Mesh(new T.CylinderGeometry(R2,R2,.05,28),M.stone(tones[2])),x,top+.03,z);
  if(o.cone){const H=o.cone,y=top+(o.open?.2:.055);if(o.open)for(let j=0;j<8;j++){const a=j/8*2*PI+.2;put(block(.04,.17,.04,M.stone(tones[2]),.004),x+cos(a)*q*.92,top+.13,z+sin(a)*q*.92,PI/2-a);}if(o.open){const g=new T.Mesh(new T.CylinderGeometry(q*.6,q*.6,.15,16),glowMat("#ff9a34",1.5));put(g,x,top+.13,z).castShadow=false;}
   const rows=Math.round(H/.06),C=o.gold?["#c98f2c","#b07a22","#dba63c"]:o.tint??["#56607a","#48526b","#64708c"];put(new T.Mesh(new T.ConeGeometry(R2*1.0,H*.98,28),M.slate("#333a4a")),x,y+H/2,z);
   for(let i=0;i<rows;i++){const f=i/rows,r=R2*1.09*Math.pow(1-f,1.08)+.004,m=Math.max(5,Math.round(r*2*PI/.07));if(r<.02)break;for(let j=0;j<m;j++){const a=(j+(i%2)/2)/m*2*PI;if(sin(a)<-.5)continue;const b=block(r*2*PI/m-.003,H/rows*1.45,.013,M.slate(C[Math.floor(R(0,3))]),.003,.6);b.rotation.order="YXZ";b.rotation.set(-Math.atan2(R2,H),PI/2-a,0);b.position.set(x+cos(a)*r,y+f*H+H/rows*.4,z+sin(a)*r);add(b,put.to);}}
   put(new T.Mesh(new T.ConeGeometry(.018,.16,8),o.gold||o.tip?M.gold():M.iron()),x,y+H+.05,z);if(o.flag)pole(x,y+H+.02,z,o.flag);}
  else{const m=Math.round(R2*2*PI/.13);for(let j=0;j<m;j++){const a=j/m*2*PI;put(block(.07,.085,.05,M.stone(tones[j%4]),.008),x+cos(a)*(R2-.02),top+.095,z+sin(a)*(R2-.02),PI/2-a);}if(o.flag)pole(x,top+.03,z,o.flag);if(o.fire)brazier(x,top+.05,z,.8);}
  for(const [a,y] of o.win??[])window(x+cos(a)*q*1.02,y0+y,z+sin(a)*q*1.02,o.ww??.055,o.wh??.13,PI/2-a);};
 // Where the live flags fly: the pole is painted, the cloth is drawn by the game in the colours of the clan.
 const pole=(x,y,z,h=.3)=>{put(new T.Mesh(new T.CylinderGeometry(.009,.011,h,8),wood("#6b4c36")),x,y+h/2,z);put(new T.Mesh(new T.SphereGeometry(.018,10,8),l>3?M.gold():M.iron()),x,y+h+.01,z);mark("flag",x,y+h-.01,z);};
 const banner=(x,y,z,w,h)=>{put(new T.Mesh(new T.CylinderGeometry(.009,.009,w*1.25,8),l>4?M.gold():wood("#6b4c36")),x,y,z,0,0,PI/2);mark("banner",x-w/2,y,z);mark("banner",x+w/2,y-h,z);};
 const door=(x,y,z,w,h)=>{const n=7;for(let i=0;i<n;i++){const u=(i+.5)/n*2-1,H=h*(1-.28*u*u);put(block(w/n-.004,H,.03,M.plank(["#8c6547","#7a563c","#9a7252"][i%3]),.004),x+u*w/2*.98,y+H/2,z);}for(const f of [.22,.62])put(block(w*.96,.028,.012,M.iron(),.001),x,y+h*f,z+.02);for(const e of [-1,1])for(const f of [.22,.62])for(let i=0;i<3;i++)put(new T.Mesh(new T.SphereGeometry(.009,6,6),l>5?M.gold():M.iron()),x+e*(w*.1+i*w*.13),y+h*f,z+.028);};
 const gatehouse=(z,w,h,d,q={})=>{const g=w*.5,p=w*.62;for(const e of [-1,1])wall(e*(g+w*.5)/1,0,z,w*.52,h,d,{tones,c:.085});wall(0,h*.86,z,w*1.0,h*.34,d*.98,{tones,c:.085});arch(0,h*.5,z+.012,g*.94,.085,d*1.06,i=>M.stone(tones[(i+1)%4]),0,PI,11);
  const m=k.mouth(0,0,z+d*.3,g*1.9,h*.98,.5,"#0b0705");delete k.marks.mouth;door(0,0,z+d*.36,g*1.72,h*.88);
  const W=w*.5+w*.52+.0;put(block(W*2.02,.035,d*1.2,M.stone(tones[2]),.008),0,h*1.2,z);crenel(-W,z+d*.5,W,z+d*.5,h*1.22,.05,.085,tones);mark("gate",0,0,z+d*.6);};
 const chimney=(x,y,z,h)=>{wall(x,y,z,.085,h,.085,{tones:pale,c:.06});mark("smoke",x,y+h+.02,z);};
 // A hall with a steep roof: walls of logs, planks or stone.
 const hall=(x,y,z,w,d,h,rise,o={})=>{const was=put.to,g=new T.Group();put.to=g;
  if(o.kind==="log"){const n=Math.round(h/.08);for(let i=0;i<n;i++){for(const b of [-1,1])log([-w/2-.05,.04+i*.079,b*d/2],[w/2+.05,.04+i*.079,b*d/2],.043);for(const a of [-1,1])log([a*w/2,.04+i*.079,-d/2-.05],[a*w/2,.04+i*.079,d/2+.05],.043);}}
  else if(o.kind==="stone"){wall(0,0,d/2,w,h,.06,{tones,c:.08});wall(0,0,-d/2,w,h,.06,{tones,c:.08});for(const a of [-1,1])wall(a*w/2,0,0,d,h,.06,{tones,c:.08,turn:PI/2});}
  else{put(block(w,h,d,M.plank("#a88768"),.006),0,h/2,0);for(const a of [-1,-.34,.34,1])beam([a*w/2,0,d/2+.01],[a*w/2,h,d/2+.01],.04,wood("#6d4f39"));beam([-w/2,h*.98,d/2+.01],[w/2,h*.98,d/2+.01],.045,wood("#6d4f39"));for(const a of [-1,1])beam([a*w/2,0,-d/2],[a*w/2,h,-d/2],.04,wood("#6d4f39"));}
  const n=Math.max(3,Math.round(w/.07));for(let i=0;i<n;i++){const a=(i+.5)/n*2-1,q=rise*(1-Math.abs(a))*.95;if(q>.02)put(block(w/n-.004,q,.03,o.kind==="stone"?M.stone(tones[i%4]):M.plank(["#a98765","#bb9872","#95755a"][i%3]),.004),a*w/2,h+q/2,d/2-.005);}
  roof(0,h,0,w+.16,d+.18,rise,{slate:o.slate,turn:PI/2});for(const a of [-1,1])beam([a*(w/2+.08),h-.03,d/2+.1],[-a*.05,h+rise+.09,d/2+.1],.036,o.gold?M.gold():wood("#7a583f"));
  if(o.door!==false){door(0,0,d/2+.035,Math.min(.2,w*.32),Math.min(.27,h*.8));}
  for(const u of o.win??[])window(u*w/2,h*.34,d/2+.04,.07,.13);
  if(o.round!==false&&rise>.18)window(0,h+rise*.18,d/2+.03,.07,.12);
  put.to=was;g.position.set(x,y,z);g.rotation.y=o.turn??0;add(g,was);lamp(x+sin(o.turn??0)*(d/2+.2),y+h*.6,z+cos(o.turn??0)*(d/2+.2),"#ff9e48",.75,.9);};
 // A tent of hides: ribs, a skin that sags between them, an open flap.
 const hide=c=>{const m=M.pale(c);m.bumpScale=6;m.side=T.DoubleSide;return m;};
 const tent=(x,z,q,h,t,c="#a78d6d",o={})=>{const g=new T.Group(),n=9,U=54,H=14,p=[],uv=[],ix=[],open=.34;for(let j=0;j<=H;j++)for(let i=0;i<=U;i++){const a=open+(2*PI-2*open)*i/U,f=j/H,sag=1-.1*Math.pow(Math.abs(sin((a-open)/(2*PI-2*open)*n*PI)),.8)*(1-f)-.05*sin(f*PI),r=q*(1-f*.93)*sag;p.push(sin(a)*r,h*f,cos(a)*r);uv.push(i/U*3,f*1.4);}
  for(let j=0;j<H;j++)for(let i=0;i<U;i++){const a=j*(U+1)+i;ix.push(a,a+1,a+U+1,a+1,a+U+2,a+U+1);}const G=new T.BufferGeometry();G.setAttribute("position",new T.Float32BufferAttribute(p,3));G.setAttribute("uv",new T.Float32BufferAttribute(uv,2));G.setIndex(ix);G.computeVertexNormals();const was=put.to;put.to=g;add(new T.Mesh(G,hide(c)),g);
  for(let i=0;i<=n;i++){const a=open+(2*PI-2*open)*i/n;beam([sin(a)*q*1.02,0,cos(a)*q*1.02],[-sin(a)*q*.13,h*1.17,-cos(a)*q*.13],.02,wood("#7d5d44"));}
  const in1=new T.Mesh(new T.ConeGeometry(q*.86,h*.86,20),glowMat("#7a3c14",.75));put(in1,0,h*.43,-.02).castShadow=false;
  for(const f of [.16,.6])put(new T.Mesh(new T.TorusGeometry(q*(1-f*.93)*.985,.009,6,40,2*PI-2*open),wood("#4e3626")),0,h*f,0,0,PI/2,0).rotation.set(PI/2,0,PI/2+open);
  put.to=was;g.position.set(x,0,z);g.rotation.y=t;add(g,was);lamp(x+sin(t)*q*.7,h*.3,z+cos(t)*q*.7,"#ff9a48",.6,.8);};
 const campfire=(x,z,q=1)=>{for(let i=0;i<9;i++){const a=i/9*2*PI;put(new T.Mesh(new T.DodecahedronGeometry(.045*q,1),M.stone(["#7f8388","#6c7077"][i%2])),x+cos(a)*.13*q,.02,z+sin(a)*.13*q,R(0,3),R(0,3)).scale.set(1,.7,1);}for(let i=0;i<5;i++){const a=i/5*2*PI;log([x+cos(a)*.11*q,.02,z+sin(a)*.11*q],[x-cos(a)*.02,.12*q,z-sin(a)*.02],.017*q);}flame(x,.05,z,.24*q,.36*q);flame(x+.04,.05,z+.02,.15*q,.24*q);flame(x-.05,.05,z+.02,.13*q,.2*q);lamp(x,.24*q,z+.08,"#ff9a48",2.6*q,1.7);mark("fire",x,.1,z);mark("smoke",x,.36*q,z);};
 const watch=(x,z,h,o={})=>{const a=.13;for(const i of [-1,1])for(const j of [-1,1])beam([x+i*a*1.15,0,z+j*a*1.15],[x+i*a*.85,h,z+j*a*.85],.036,wood("#80603f"));for(const f of [.32,.68]){for(const j of [-1,1])beam([x-a,h*f-.12,z+j*a],[x+a,h*f+.12,z+j*a],.022,wood("#7a583f"));beam([x+a,h*f-.12,z-a],[x+a,h*f+.12,z+a],.022,wood("#7a583f"));}
  put(block(.36,.03,.36,M.plank("#a88768"),.004),x,h,z);for(const j of [-1,1]){beam([x-.16,h+.11,z+j*.16],[x+.16,h+.11,z+j*.16],.022);beam([x+j*.16,h+.11,z-.16],[x+j*.16,h+.11,z+.16],.022);}for(let i=-2;i<3;i++)beam([x+i*.075,h,z+.16],[x+i*.075,h+.12,z+.16],.02);for(const i of [-1,1])for(const j of [-1,1])beam([x+i*.15,h,z+j*.15],[x+i*.15,h+.3,z+j*.15],.026);
  roof(x,h+.29,z,.46,.46,.2,{slate:o.slate,turn:PI/2});lantern(x,h+.04,z+.09,.14);if(o.flag)pole(x,h+.5,z,o.flag);};
 const head=(x,y,z,q)=>wolf(x,y,z,q);
 const statue=(x,z,q,flip,gold)=>{wall(x,0,z,q*.62,q*.36,q*.5,{tones,c:.07});put(block(q*.72,.03,q*.6,gold?M.gold():M.stone(tones[2]),.004),x,q*.37,z);k.wolf(x,q*.36,z+.02,q,flip);};
 const stones=(list,q)=>rocks(list,{gain:.6,...q});
 // ---- the six stages
 if(l===1){ground(1.04,1.0,"n_soil","#a08a70");
  tent(-.36,-.36,.42,.72,.5,"#b59a78");tent(.5,-.52,.33,.56,-.4,"#94795c");
  hall(.56,0,.2,.44,.38,.24,.22,{kind:"log",turn:-.42});
  campfire(-.02,.26,1.12);log([-.3,.05,.5],[-.02,.05,.62],.05);log([-.42,.05,.1],[-.3,.05,.34],.05);pile(-.72,.22,3,.34,.045,.5);model("tree_stump_01",.24,0,.52,.16,1);model("wooden_axe",.25,.07,.52,.22,.6,0,-.6);model("wine_barrel_01",.86,0,.42,.17);
  skull(-.8,0,.52,.09,.6);pole(.08,0,-.5,1.0);banner(-.86,.6,-.1,.0001,.0001);k.marks.banner=[];beam([-.86,0,-.1],[-.86,.62,-.1],.03);beam([-.98,.6,-.1],[-.72,.6,-.1],.02);banner(-.85,.59,-.08,.2,.3);
  fence([[-1,-.3],[-.98,-.62],[-.72,-.84],[-.36,-.94]],.2);fence([[.5,-.94],[.84,-.76],[1,-.42]],.2);stones([["namaqualand_boulder_02",-.92,-.05,.28,.3,.3,.28,1],["namaqualand_boulder_05",.94,-.05,-.12,.3,.3,.26,2]],{moss:.4});
  // Hides dry on a frame.
  beam([.12,0,-.8],[.12,.36,-.8],.025);beam([.36,0,-.86],[.36,.36,-.86],.025);mark("gate",.0,0,.72);
 }
 if(l===2){ground(1.07,1.04,"n_soil","#9b866c");
  const a=.98,b=.95;stakes(-a,-b,a,-b,.34);stakes(-a,-b,-a,b*.86,.34);stakes(a,-b,a,b*.86,.34);
  hall(-.1,0,-.42,.72,.5,.32,.34,{kind:"log",win:[-.62,.62]});chimney(.2,.42,-.55,.32);hall(.62,0,-.2,.36,.32,.22,.2,{turn:-.35});tent(-.66,-.02,.27,.46,.5,"#a78d6d");tent(.66,.28,.24,.4,-.6,"#94795c");
  campfire(-.02,.26,.8);pile(-.62,.42,3,.34,.045,.2);model("wine_barrel_01",.34,0,.02,.16);model("wooden_crate_01",.4,0,.16,.17,.4,0,0,"#b89a78");
  stakes(-a,b*.86,-.3,b,.32);stakes(.3,b,a,b*.86,.32);
  for(const e of [-1,1]){beam([e*.26,0,b],[e*.26,.62,b],.07,wood("#80603f"));watch(e*.8,.68,.56,{flag:e>0?.26:0});torch(e*.34,.12,b+.06,.9);}
  beam([-.36,.58,b],[.36,.58,b],.065,wood("#80603f"));for(const e of [-1,1])door(e*.115,0,b,.21,.4);beam([-.3,.66,b],[-.2,.84,b],.03);beam([.3,.66,b],[.2,.84,b],.03);wolf(0,.62,b+.02,.26);banner(-.52,.4,b+.03,.18,.28);banner(.52,.4,b+.03,.18,.28);mark("gate",0,0,b+.06);
  stones([["namaqualand_boulder_02",-1,-.05,.78,.3,.28,.26,1],["namaqualand_boulder_05",1.02,-.05,.5,.28,.3,.26,2]],{moss:.4});
 }
 if(l===3){ground(1.09,1.07,"n_soil","#957f66");
  const a=.93,b=.92,h=.42;logwall(-a,-b,a,-b,h);logwall(-a,-b,-a,b,h);logwall(a,-b,a,b,h);
  hall(0,.0,-.4,.94,.62,.46,.48,{win:[-.7,-.4,.4,.7],slate:false});chimney(.34,.62,-.62,.36);hall(-.6,0,.12,.4,.4,.26,.24,{turn:.35,win:[]});hall(.6,0,.1,.4,.42,.26,.24,{turn:-.35,win:[]});chimney(.66,.36,.0,.24);
  // Carved wolf heads cross on the ridge.
  for(const e of [-1,1])beam([e*-.06,.9,-.0],[e*.13,1.13,-.0],.034,wood("#8a6447"));
  const sq=(x,z,H,f)=>{const n=Math.round(H/.085);for(let i=0;i<n;i++)for(const e of [-1,1]){log([x-.2,.045+i*.082,z+e*.16],[x+.2,.045+i*.082,z+e*.16],.045);log([x+e*.16,.045+i*.082,z-.2],[x+e*.16,.045+i*.082,z+.2],.045);}put(block(.5,.04,.5,M.plank("#a88768"),.005),x,H+.01,z);for(const e of [-1,1]){for(const j of [-1,1])beam([x+e*.2,H,z+j*.2],[x+e*.2,H+.27,z+j*.2],.036);beam([x-.22,H+.13,z+e*.22],[x+.22,H+.13,z+e*.22],.028);beam([x+e*.22,H+.13,z-.22],[x+e*.22,H+.13,z+.22],.028);}for(let i=-2;i<3;i++)beam([x+i*.1,H,z+.22],[x+i*.1,H+.13,z+.22],.024);roof(x,H+.27,z,.58,.56,.28,{turn:PI/2});lantern(x,H+.05,z+.12,.16);window(x,H*.45,z+.215,.06,.13);if(f)pole(x,H+.54,z,f);};
  sq(-a,-b+.1,.66,.26);sq(a,-b+.1,.66,.26);logwall(-a,b,-.4,b,h);logwall(.4,b,a,b,h);sq(-a+.02,b-.04,.56,0);sq(a-.02,b-.04,.56,0);
  // The gate between two thick posts under a roof of its own.
  for(const e of [-1,1]){for(let i=0;i<3;i++)log([e*(.3+i*.075),0,b+.02],[e*(.3+i*.075),.62,b+.02],.05);torch(e*.44,.14,b+.12,1);banner(e*.62,.4,b+.07,.18,.3);}roof(0,.64,b+.02,.42,.86,.18,{});door(0,0,b+.03,.46,.5);wolf(0,.84,b+.1,.3);mark("gate",0,0,b+.08);
  campfire(0,.36,.62);pile(-.4,.5,2,.26,.04,0);model("wine_barrel_01",.3,0,.6,.15);
  stones([["namaqualand_boulder_02",-1.05,-.05,.5,.32,.3,.3,1],["namaqualand_boulder_05",1.06,-.05,.4,.3,.32,.3,2],["namaqualand_boulder_02",.7,-.06,1.04,.28,.24,.2,3]],{moss:.4});
 }
 if(l===4){ground(1.1,1.08,"n_soil","#958470");
  const a=.86,b=.84,h=.46;curtain(-a,-b,a,-b,h);curtain(-a,-b,-a,b,h);curtain(a,-b,a,b,h);
  wall(0,0,-.36,1.02,.1,.74,{tones,c:.08});hall(0,.1,-.36,.86,.6,.52,.52,{kind:"stone",slate:true,win:[-.68,-.38,.38,.68]});chimney(-.3,.82,-.6,.32);tower(.52,-.62,.15,1.12,{cone:.4,flag:.24,win:[[PI/2,.84],[PI/2,.6]]});
  hall(-.56,0,.24,.38,.36,.26,.24,{turn:.3,slate:true,win:[]});hall(.56,0,.24,.38,.36,.26,.24,{turn:-.3,slate:true,win:[]});chimney(-.62,.36,.14,.24);
  tower(-a,-b,.18,.78,{flag:.32});tower(a,-b,.18,.78,{flag:.32});
  curtain(-a,b,-.36,b,h);curtain(.36,b,a,b,h);tower(-a,b,.2,.66,{fire:true,win:[[PI/2,.34]]});tower(a,b,.2,.66,{fire:true,win:[[PI/2,.34]]});
  gatehouse(b,.36,.52,.24);for(const e of [-1,1]){torch(e*.27,.18,b+.16,1);banner(e*.6,.4,b+.1,.17,.29);statue(e*.42,b+.26,.3,e>0);}head(0,.66,b+.16,.2);
  stones([["namaqualand_boulder_02",-1.06,-.05,.66,.3,.3,.3,1],["namaqualand_boulder_05",1.07,-.05,.6,.3,.32,.3,2],["namaqualand_boulder_02",-1.04,-.05,-.3,.28,.3,.3,4]],{moss:.4});
 }
 if(l===5){ground(1.11,1.1,"n_soil","#8b8076");
  const a=.88,b=.86,h=.5;curtain(-a,-b,a,-b,h);curtain(-a,-b,-a,b,h);curtain(a,-b,a,b,h);
  // The second ring stands higher, the keep above it.
  put(block(1.3,.34,1.0,M.stone("#5b606c"),.01),0,.17,-.3);wall(0,0,.21,1.32,.4,.1,{tones,c:.085});for(const e of [-1,1])wall(e*.66,0,-.28,1,.4,.1,{tones,c:.085,turn:PI/2});crenel(-.66,.25,.66,.25,.4,.05,.075,tones);
  for(let i=0;i<5;i++)put(block(.34,.075,.075,M.stone(tones[2]),.006),0,.36-i*.075,.27+i*.07);
  hall(0,.38,-.34,.66,.52,.62,.6,{kind:"stone",slate:true,win:[-.62,.62]});window(0,.86,-.03,.15,.3);window(-.17,.92,-.03,.06,.2);window(.17,.92,-.03,.06,.2);
  const V4=["#544d72","#474062","#625a80"];tower(-.44,-.52,.14,1.34,{cone:.5,open:true,tint:V4,tip:1,flag:.2,win:[[PI/2,1.0],[PI/2,.72]]});tower(.44,-.52,.14,1.34,{cone:.5,open:true,tint:V4,tip:1,flag:.2,win:[[PI/2,1.0],[PI/2,.72]]});tower(-.6,.18,.12,.74,{cone:.36,tint:V4,win:[[PI/2,.5]]});tower(.6,.18,.12,.74,{cone:.36,tint:V4,win:[[PI/2,.5]]});
  tower(-a,-b,.17,.86,{cone:.42,tint:V4});tower(a,-b,.17,.86,{cone:.42,tint:V4});
  curtain(-a,b,-.38,b,h);curtain(.38,b,a,b,h);tower(-a,b,.2,.78,{cone:.46,open:true,tint:V4,tip:1,win:[[PI/2,.42]]});tower(a,b,.2,.78,{cone:.46,open:true,tint:V4,tip:1,win:[[PI/2,.42]]});
  gatehouse(b,.36,.56,.26);for(const e of [-1,1]){tower(e*.36,b+.02,.11,.8,{cone:.34,tint:V4,win:[[PI/2,.52]]});torch(e*.2,.18,b+.19,.95);banner(e*.63,.44,b+.1,.18,.32);statue(e*.44,b+.28,.32,e>0);brazier(e*.24,0,b+.28,.6);}head(0,.72,b+.17,.24);chimney(.2,1.05,-.5,.36);
  for(let i=0;i<5;i++)glyph((i-2)*.09,.63,b+.15,.026,i,"#b58cff");
  stones([["namaqualand_boulder_02",-1.08,-.05,.6,.3,.34,.3,1],["namaqualand_boulder_05",1.09,-.05,.56,.3,.36,.3,2],["namaqualand_boulder_02",1.06,-.05,-.3,.28,.34,.3,4],["namaqualand_boulder_02",-1.06,-.05,-.36,.28,.34,.3,5]],{moss:.3});
 }
 if(l===6){ground(1.12,1.12,"n_stone","#8d8880");
  const a=.88,b=.86,h=.54,G=["#7b2f2b","#6b2624","#8d3a33"],B=["#3a5078","#304468","#465e88"];curtain(-a,-b,a,-b,h);curtain(-a,-b,-a,b,h);curtain(a,-b,a,b,h);
  put(block(1.36,.4,1.02,M.stone("#7b766f"),.01),0,.2,-.32);wall(0,0,.2,1.38,.46,.1,{tones,c:.085});for(const e of [-1,1])wall(e*.69,0,-.3,1.02,.46,.1,{tones,c:.085,turn:PI/2});put(block(1.44,.03,.14,M.gold(),.002),0,.465,.21);crenel(-.69,.24,.69,.24,.48,.05,.08,tones);
  for(let i=0;i<6;i++)put(block(.4-.0*i,.077,.07,M.stone(tones[2]),.005),0,.42-i*.075,.26+i*.065);
  put(block(.9,.26,.7,M.stone("#8a857d"),.01),0,.53,-.42);wall(0,.42,-.06,.92,.28,.07,{tones,c:.08});
  hall(0,.66,-.42,.62,.52,.58,.56,{kind:"stone",slate:true,gold:true,door:false,win:[]});window(0,.76,-.1,.17,.36);for(const e of [-1,1]){window(e*.17,.8,-.1,.07,.24);column(e*.27,-.08,.5,.032,false,.66);}
  for(const e of [-1,1]){tower(e*.4,-.44,.13,1.5,{cone:.5,open:true,tint:B,tip:1,flag:.2,win:[[PI/2,1.22],[PI/2,.94]]});tower(e*.62,.14,.13,.86,{cone:.38,open:true,tint:B,tip:1,win:[[PI/2,.6]]});}
  // The great tower with a golden roof.
  tower(0,-.7,.2,1.5,{cone:.5,open:true,gold:true,flag:.26,win:[[PI/2,1.5]]});
  for(const e of [-1,1]){tower(e*a,-b,.18,.98,{cone:.46,tint:B,tip:1,flag:0});}
  curtain(-a,b,-.42,b,h);curtain(.42,b,a,b,h);for(const e of [-1,1]){tower(e*a,b,.21,.84,{cone:.5,open:true,tint:B,tip:1,win:[[PI/2,.46]]});tower(e*.4,b+.02,.13,.88,{cone:.36,gold:true,open:true,win:[[PI/2,.56]]});}
  gatehouse(b,.38,.6,.28);put(block(.8,.028,.32,M.gold(),.002),0,.7,b);head(0,.76,b+.17,.28);
  for(const e of [-1,1]){torch(e*.21,.18,b+.2,1);banner(e*.645,.5,b+.12,.2,.38);statue(e*.5,b+.27,.4,e>0,true);brazier(e*.27,0,b+.3,.7);}banner(-.55,.44,.28,.13,.22);banner(.55,.44,.28,.13,.22);
  for(let i=0;i<7;i++)glyph((i-3)*.085,.645,b+.165,.026,i,"#ffd46a");
 }
}

// The cloth of the live flags and banners, eight moments of the wind; grey, the game dyes it.
export function cloth(k,l){
 const {T,add,spin}=k,flag=l===1,w=flag?1.5:1,h=flag?.86:1.7,U=48,H=40,g=new T.PlaneGeometry(w,h,U,H),p=g.attributes.position,ph=spin*2*PI;
 for(let i=0;i<p.count;i++){const u=Math.min(1,Math.max(0,p.getX(i)/w+.5)),v=Math.min(1,Math.max(0,.5-p.getY(i)/h));let x=p.getX(i),y=p.getY(i),z=0;
  if(flag){const a=Math.pow(u,.7);z=a*(.15*sin(u*8.2-ph)+.05*sin(u*15+v*3-ph*2));y+=a*(.05*sin(u*6.4-ph+.6)-.1*u*u);x-=.1*a*u*(1+.3*cos(u*8-ph));if(u>.55)y+=(v-.5)*(u-.55)*.55;}
  else{const a=Math.pow(v,.8);z=.05*cos(u*17)*(.4+v)+a*(.09*sin(v*5.2-ph)+.05*sin(u*5+v*4-ph));x+=a*.04*sin(v*4-ph);if(v>.62)y+=(v-.62)*1.5*Math.abs(u-.5)*2;}
  p.setXYZ(i,x-(flag?.15:0),y+.6,z);}
 g.computeVertexNormals();const c=document.createElement("canvas");c.width=300;c.height=flag?172:510;const x=c.getContext("2d");x.fillStyle="#d8d8d8";x.fillRect(0,0,c.width,c.height);x.strokeStyle="#ffffff";x.lineWidth=14;x.strokeRect(9,9,c.width-18,c.height-18);x.strokeStyle="#9a9a9a";x.lineWidth=3;x.strokeRect(22,22,c.width-44,c.height-44);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 add(new T.Mesh(g,new T.MeshStandardMaterial({map:t,roughness:.9,side:T.DoubleSide})));
}
