export const ORE=["#4a505a","#6b4433","#5f6670","#b98524","#3f444d"],RICH=["#c08a22","#4d535d","#d29f34","#4b3d34","#6b4433"];
export const SCENES={
 mine(k,l){const {rocks,beam,wall,arch,mouth,rails,torch,lantern,ore,model,block,put,M,roof,wheel,crystal}=k;
  k.ground([.98,1.02,1.08,1.12][l-1],[.62,.66,.7,.72][l-1]);
  const cols=l>2?RICH:ORE,w=[.44,.48,.52,.6][l-1],h=[.5,.54,.6,.7][l-1],z=-.02;
  const peak=[1,1.16,1.36,1.62][l-1];
  rocks([["boulder_01",-.02,-.05,-.5,1.25,.95*peak,.8,.4],["boulder_01",-.55,-.06,-.3,.85,.72*peak,.75,2.1],["boulder_01",.55,-.06,-.32,.85,.78*peak,.75,4.2],["boulder_01",-.3,-.04,-.42,.7,1.02*peak,.6,1.1],["boulder_01",.3,-.04,-.5,.75,1.12*peak,.6,2.9],["namaqualand_boulder_02",-.72,-.04,.12,.62,.62,.55,.4],["namaqualand_boulder_02",.74,-.04,.1,.6,.6,.55,2.2],["boulder_01",0,h-.04,-.24,.95,.5*peak,.5,3.5],...(l>2?[["boulder_01",-.42,.1,-.62,.85,.98*peak,.6,2.7],["boulder_01",.3,.1,-.7,.95,1.14*peak,.6,.8]]:[])],{moss:.42*peak,...(k.alt?{tint:'1.05,.98,.9',gain:.62}:{})});
  if(k.alt){const x=-.66,z0=.2;for(const a of [-1,1])for(const b of [-1,1])beam([x+a*.18,0,z0+b*.14],[x+a*.18,b>0?.34:.44,z0+b*.14],.036);for(let i=0;i<6;i++)put(block(.085,.02,.42,M.plank(['#a5815f','#8c6c50'][i%2]),.005),x-.22+i*.088,.42,z0,0,.32);model('wooden_crate_01',x-.04,0,z0,.2,.3,0,0,'#b89a78');model('wine_barrel_01',x+.12,0,z0+.02,.15);}
  mouth(0,0,z,w,h,.2,"#0a0706");k.lamp(0,.22,z+.2,"#ffab66",1.1,1);
  const T=[.075,.085,.09,.09][l-1];
  if(l<3){for(const q of l>1?[z+.05,z+.22]:[z+.06]){beam([-w/2-.02,0,q],[-w/2+.03,h,q],T);beam([w/2+.02,0,q],[w/2-.03,h,q],T);beam([-w/2-.12,h+.02,q],[w/2+.12,h+.03,q],T*1.1);beam([-w/2+.03,h*.68,q],[-w/2+.15,h-.01,q],T*.6);beam([w/2-.03,h*.68,q],[w/2-.15,h-.01,q],T*.6);}
   if(l>1)for(let i=0;i<7;i++)put(block(.095,.024,.26,M.plank(),.005),-w/2-.05+i*(w+.1)/6,h+.08,z+.13,0,.06);}
  else{for(const e of [-1,1])wall(e*(w/2+.1),0,z+.08,.2,h*.62,.24,{});arch(0,h*.62,z+.08,w/2,.15,.26,undefined,0,Math.PI,11);
   for(const e of [-1,1])beam([e*(w/2-.03),0,z+.12],[e*(w/2-.03),h*.62,z+.12],.055);beam([-w/2,h*.64,z+.12],[w/2,h*.64,z+.12],.06);}
  rails([0,0,z-.02],[.16,0,.74]);
  ore(-.52,.42,34+l*8,.13+l*.012,cols);model("picke_dirty_01",.44,.02,.3,.36,.4,-.25,-.35);
  if(!k.alt)model("wine_barrel_01",-.42,0,.2,.2,.3);if(l>1){if(!k.alt)model("wine_barrel_01",-.6,0,.24,.19,1.3);model("wooden_crate_01",.62,0,.36,.26,.5,0,0,"#b89a78");ore(.56,.52,18,.09,cols);}
  if(l===1)lantern(w/2-.02,h-.2,z+.13,.15);else{torch(-w/2-.17,.16,z+.24,1.05);torch(w/2+.17,.16,z+.24,1.05);}
  // Veins of ore in the rock.
  for(let i=0;i<6+l*5;i++){const a=k.R(-.8,.8);k.claws.vein=(k.claws.vein??0)+1;}
  if(l>2&&!k.alt){// a hoist over the shaft
   const x=-.62,y=.02,q=.02;for(const [a,b] of [[-.14,-.12],[.14,-.12],[-.14,.14],[.14,.14]])beam([x+a,0,q+b],[x+a*.45,.82,q+b*.4],.05);beam([x-.08,.82,q],[x+.3,.84,q+.02],.05);for(const t of [.3,.56])beam([x-.12,t,q+.12],[x+.12,t,q+.12],.032);wheel(x+.02,.86,q+.08,.13,0,8,.04,false);beam([x+.27,.83,q+.03],[x+.27,.34,q+.06],.012,M.iron());model("wine_barrel_01",x+.27,.2,q+.06,.15);}
  if(l>3){// two watch towers with slate caps
   for(const e of [-1,1]){const x=e*.86,q=-.02;wall(x,0,q,.28,.72,.28,{});put(block(.36,.05,.36,M.wood("#8d6544"),.006),x,.745,q);for(const a of [-1,1])for(const b of [-1,1])beam([x+a*.13,.76,q+b*.13],[x+a*.13,.94,q+b*.13],.035);roof(x,.93,q,.46,.46,.3,{slate:true,turn:Math.PI/2});lantern(x,.77,q+.1,.14);}
   k.wolf(-.0,h+.2,z+.1,.36);crystal(.42,0,.56,.09,"#f0b030");torch(-.3,.0,.62,.9);torch(.52,.0,.6,.9);}
 },
 wood(k,l){const {beam,pile,boards,roof,wall,wheel,blade,model,torch,lantern,fence,block,put,M,log}=k;
  k.ground([.98,1.02,1.08,1.12][l-1],[.62,.66,.7,.72][l-1],"n_soil","#fff3dc");
  const W=[.86,.98,1.1,1.2][l-1],D=[.48,.52,.56,.6][l-1],H=[.46,.5,.54,.6][l-1],x=[.02,.02,.06,.04][l-1],z=-.2,up=l>2?.12:0;
  if(up)wall(x,0,z,W+.08,up,D+.1,{});else for(let i=0;i<8;i++)put(block(W/8-.006,.03,D,M.plank("#a88a6c"),.004),x-W/2+(i+.5)*W/8,.016,z);
  if(up)for(let i=0;i<10;i++)put(block(W/10-.006,.024,D,M.plank("#a88a6c"),.004),x-W/2+(i+.5)*W/10,up+.014,z);
  for(const a of l>2?[-1,-.33,.33,1]:[-1,0,1])for(const b of [-1,1]){if(b>0&&Math.abs(a)<.5)continue;beam([x+a*W/2,up,z+b*D/2],[x+a*W/2,up+H,z+b*D/2],.055);}
  for(const b of [-1,1])beam([x-W/2-.06,up+H,z+b*D/2],[x+W/2+.06,up+H,z+b*D/2],.06);
  for(const a of [-1,1]){beam([x+a*W/2,up+H,z-D/2],[x+a*W/2,up+H,z+D/2],.05);beam([x+a*W/2,up+H*.6,z+D/2],[x+a*(W/2-.13),up+H,z+D/2],.035);}
  for(let i=0;i<Math.round(W/.09);i++)put(block(.084,H*k.R(.9,1),.02,M.plank(["#9c7d61","#b49272","#856a53"][i%3]),.004),x-W/2+(i+.5)*.09,up+H/2,z-D/2-.02);
  if(l>1)for(let i=0;i<Math.round(D/.09);i++)put(block(.02,H*.95,.084,M.plank(["#9c7d61","#b49272"][i%2]),.004),x+W/2+.02,up+H/2,z-D/2+(i+.5)*.09);
  const rise=[.26,.3,.36,.42][l-1],front=z+D/2;if(k.alt)roof(x,up+H+.03,z-.03,D+.34,W+.24,rise*.86,{slate:l>3,tones:['#9c8f7a','#847863','#ab9d86','#756a58']});else roof(x,up+H+.03,z-.03,W+.26,D+.22,rise,{slate:l>2,turn:Math.PI/2});
  // The gable: boards under the slopes and a round window of light.
  if(!k.alt)for(let i=0;i<Math.round(W/.08);i++){const a=(i+.5)/Math.round(W/.08)*2-1,g=rise*(1-Math.abs(a))*.94;if(g>.03)put(block(.076,g,.022,M.plank(["#b08d6b","#c4a079","#9a7a5c"][i%3]),.004),x+a*W/2,up+H+.05+g/2,front+.0);}
  if(!k.alt)for(const a of [-1,1])beam([x+a*(W/2+.1),up+H-.02,front+.04],[x,up+H+rise+.03,front+.04],.045);
  if(l>1)lantern(x,up+H-(k.alt?.17:-.02),front+.06,.15);
  if(l>3&&!k.alt){for(const a of [-1,1])beam([x+a*.16,up+H+rise-.12,front+.06],[x-a*.1,up+H+rise+.16,front+.06],.04);}
  // The saw bench with a log on it.
  const by=up+.16,bz=z+D/2-.02;for(const a of [-.26,.26])for(const b of [-.08,.08])beam([x-.08+a,up,bz+b],[x-.08+a*.94,by,bz+b],.034);put(block(.66,.03,.24,M.plank("#c39c74"),.004),x-.08,by,bz);
  blade(x+.0,by+.045,bz+.03,[.105,.115,.125,.135][l-1],0);log([x-.42,by+.07,bz-.05],[x+.2,by+.07,bz-.05],.05);k.mark("saw",x,by+.05,bz+.05);
  const q=[.2,.27,.36,.42][l-1],wx=x+W/2+[.1,.12,.14,.13][l-1];wheel(wx,q+.03,z+.16,q,-.42,10,.1+.02*l);beam([wx-.25,q+.03,z+.05],[wx+.04,q+.03,z+.17],.05);k.mark("wheel",wx,q,z+.16);
  pile(-.56,.34,[3,3,4,4][l-1],.46,.055,.25);boards(.16,.42,[3,5,6,8][l-1],.46,-.18);
  model("tree_stump_01",-.12,0,.5,.18,1);model("wooden_axe",-.11,.075,.5,.24,.5,0,-.6);
  if(l<2)lantern(x-W/2+.16,up+H-.17,z+D/2+.02,.15);if(l>2){torch(x-W/2-.05,.1,z+D/2+.09,.95);torch(x+W/2-.3,.1,z+D/2+.12,.95);}
  if(l>1){boards(.5,.44,4,.4,.2);model("wine_barrel_01",-.82,0,.06,.19);fence([[-.98,.2],[-.95,.38],[-.8,.54],[-.6,.62]]);}
  if(l>2){pile(-.72,-.08,3,.4,.05,1.4);// a crane for the trunks
   beam([-.88,0,.12],[-.88,.86,.1],.055);beam([-.88,.84,.1],[-.42,.92,.26],.045);beam([-.88,.55,.1],[-.62,.87,.19],.032);beam([-.44,.91,.25],[-.44,.5,.27],.012,M.iron());log([-.62,.46,.22],[-.26,.46,.33],.05);}
  if(l>3){// the sawyer's house and a chimney
   wall(-.86,0,-.4,.4,.46,.36,{});roof(-.86,.46,-.4,.54,.5,.3,{slate:true,turn:Math.PI/2});wall(-.72,.5,-.5,.11,.44,.11,{});const g=new k.T.Mesh(new k.T.PlaneGeometry(.1,.12),k.glowMat("#ffb347",1.8));put(g,-.88,.27,-.21);k.lamp(-.88,.3,-.1,"#ffa040",.6,.7);k.mark("smoke",-.72,.98,-.5);boards(.36,.6,5,.42,-.1);}
 },
 ruins(k,l){const {wall,arch,column,wolf,glyph,rocks,block,put,M,model,crystal}=k;
  k.ground([.98,1.02,1.08,1.12][l-1],[.62,.66,.7,.72][l-1],"n_soil","#cfd6cc");
  const q=[.2,.22,.25,.29][l-1],h=[.44,.5,.58,.68][l-1],st=l>2?.07:0,z=-.22;
  // A paved court of old slabs.
  for(let i=0;i<9;i++)for(let j=0;j<5;j++){if(k.rnd()<.2)continue;const a=(i-4)*.19+k.R(-.02,.02),b=(j-1.2)*.17+k.R(-.02,.02);if(Math.hypot(a/.92,b/.62)>1)continue;put(block(.175,.03,.155,M.stone(["#7d8286","#8c9092","#6d7376"][Math.floor(k.R(0,3))]),.008),a,.008,b,k.R(-.08,.08));}
  if(st){wall(0,0,z,1.25+.2*(l-3),st,.62,{c:.07});wall(0,0,z+.4,.8,st*.55,.2,{c:.06});}
  for(const e of [-1,1])wall(e*(q+.09),st,z,.18,h,.2,{});arch(0,st+h,z,q,.15,.22,undefined,0,l>1&&!k.alt?Math.PI:Math.PI*(l>2?.8:.66),l>1&&!k.alt?11:8);if(k.alt){const c=new k.T.Mesh(new k.T.CylinderGeometry(.06,.065,.62,24),M.stone('#a2a5a8'));put(c,.5,.06,.3,.35,0,Math.PI/2);put(block(.17,.17,.04,M.stone('#9b9ea2'),.006),.84,.08,.2,1.2);model('root_cluster_01',-.5,0,-.05,.5,1);}
  // What is behind the arch glows.
  k.mouth(0,st,z-.1,q*2,h+q*.98,.5,"#071a22");delete k.marks.mouth;k.veil(0,st,z-.07,q*1.98,h+q*.96,"#2489ad",.85);k.veil(0,st+.02,z-.06,q*1.5,h*1.05,"#9be4f5",.45);k.mark("veil",0,st+h*.6,z);
  k.lamp(0,st+.4,z+.3,"#7fd4f0",1.0,1.2);k.lamp(0,st+.3,z-.3,"#7fd4f0",.8,1);
  for(let i=0;i<(l>1&&!k.alt?7:5);i++){const a=Math.PI*(i+1.5)/(l>1?9:9)*(l>1&&!k.alt?1:.72);glyph(Math.cos(a)*(q+.075),st+h+Math.sin(a)*(q+.075),z+.125,.034,i);}
  for(const e of [-1,1])for(let i=0;i<2;i++)glyph(e*(q+.09),st+.16+i*.2,z+.115,.04,i+(e>0?2:0));
  column(-.62,.04,[.5,.62,.74,.86][l-1],.06);column(.62,.04,[.26,.5,.7,.86][l-1],.06,l<3);column(-.84,.3,.2,.055,true);
  if(l>1){column(.86,.3,.3,.055,true);wall(.0,st,z-.22,1.3,.5+.1*l,.13,{broken:.75,phase:2});wall(.34,0,.52,.22,.13,.18);wolf(.34,.13,.52,.34,true);}
  if(l>2){for(const e of [-1,1]){wall(e*.62,st,z-.05,.2,h*.95,.2,{broken:.2,phase:e});arch(e*.36,st+h*.9,z-.02,.15,.1,.16,undefined,0,Math.PI*(e<0?1:.7),8);}column(-.4,.3,.6,.05);wall(-.4,0,.56,.24,.16,.2);wolf(-.4,.16,.56,.38);}
  if(l>3){for(const e of [-1,1]){column(e*.98,-.12,.95,.065);}put(block(.7,.1,.16,M.stone("#8e9399"),.01),-.8,1.1,-.06,-.25);glyph(-.8,1.1,.03,.034,3);crystal(.72,0,.52,.11);crystal(-.78,0,.56,.1);for(let i=0;i<12;i++){const a=i/12*6.283;glyph(Math.cos(a)*.24,.035,.32+Math.sin(a)*.17,.03,i,"#52d8ff",-Math.PI/2);}k.lamp(0,.2,.34,"#7fd4f0",.6,.8);}
  else for(let i=0;i<3+l;i++)glyph((i-(2+l)/2)*.13,.035,.2+(i%2)*.05,.03,i+1,"#52d8ff",-Math.PI/2);
  for(let i=0;i<6+l*2;i++)put(block(k.R(.07,.15),k.R(.05,.1),k.R(.07,.12),M.stone(["#81868c","#92969a"][i%2]),.014),k.R(-.9,.9),.035,k.R(.1,.55),k.R(0,3),k.R(-.3,.3));
  rocks([["namaqualand_boulder_05",-.8,-.05,-.34,.6,.6,.5,.7],["namaqualand_boulder_02",.84,-.04,-.36,.55,.6,.45,2]],{moss:.9});
  for(const [x,y,a] of [[-.7,.42,0],[.72,.44,2],[-.52,-.4,1],[.5,-.42,3],[.95,.1,1]])model("fern_02",x,0,y,.32,a,0,0,"#8fae6a");
 },
 vault(k,l){const {wall,arch,rocks,block,put,M,model,chest,coins,gem,glyph,brazier,torch,roof,column}=k,crystal2=(x,z,q)=>k.crystal(x,0,z,q);
  k.ground([.98,1.02,1.08,1.12][l-1],[.62,.66,.7,.72][l-1],"n_soil","#eee6d8");
  const D=[.62,.72,.84,1][l-1],w=D*.68,z=-.02,st=[0,.05,.08,.1][l-1],q=w/2+.02,side=D*.62-w/2+.02;
  const p=[.85,1,1.18,1.42][l-1];
  rocks([["boulder_01",-.4,-.06,-.42,.95,.8*p,.75,1.2],["boulder_01",.42,-.06,-.44,.95,.84*p,.75,3.4],["boulder_01",.02,-.04,-.55,1.2,1.02*p,.6,5.1],["namaqualand_boulder_02",-.8,-.04,-.06,.55,.6,.5,.3],["namaqualand_boulder_02",.82,-.04,-.08,.55,.62,.5,2.6]],{moss:.95*p});
  if(st)for(let i=0;i<l-1;i++)wall(0,0,z+.2+(l-2-i)*.1,w+.34-i*.02,st*(i+1)/(l-1),.22,{c:.06});
  for(const e of [-1,1])wall(e*(q+side/2),st,z,side,side>.05?D*.66:.1,.26,{});arch(0,st+side+.0+D*.66-side,z,q,.16,.28,undefined);
  model("large_castle_door",0,st,z+.05,D,0,0,0,k.alt?"#7d8795":"#a08468",[1,1,.7]);
  // Golden ornament of the gate.
  const G=M.gold,f=z+.125,ring=(x,y,a,b)=>put(new k.T.Mesh(new k.T.TorusGeometry(a,b,10,40),G()),x,y,f+.01);ring(0,st+D*.5,D*.13,.014);ring(0,st+D*.5,D*.075,.008);for(const e of [-1,1]){for(const y of [.17,.8])put(block(w*.4,.026,.02,G(),.002),e*w*.23,st+D*y,f);if(l>1){put(block(.02,D*.6,.018,G(),.002),e*w*.44,st+D*.38,f);}}
  glyph(0,st+D*.5,f+.03,D*.055,5,"#ffd76a",0,2.2);k.lamp(0,st+D*.5,f+.22,"#ffc04a",1.3,.9);k.mark("gate",0,st+D*.5,f);
  for(let i=0;i<7;i++){const a=Math.PI*(i+1)/8;if(i!==3||l<2)glyph(Math.cos(a)*(q+.08),st+D*.66+Math.sin(a)*(q+.08),z+.155,.036,i,"#4fdcff");}
  k.lamp(0,st+D+.15,z+.35,"#8fdcf4",.4,.9);
  chest(.5,0,.36,.3,-.3);coins(.3,0,.5,90,.13);gem(.36,.09,.5,.028,"#e0344e");gem(.24,.05,.56,.024,"#36b7ff");
  if(l>1){chest(-.52,0,.34,.3,.35);coins(-.34,0,.52,90,.13);gem(-.3,.09,.52,.028,"#3fdc7a");gem(-.44,.05,.6,.024,"#b45cff");}
  if(l>2){chest(.76,0,.2,.27,-.7);for(const e of [-1,1]){column(e*(q+side+.13),z+.12,D*.85,.055,false,0);k.put(new k.T.Mesh(new k.T.SphereGeometry(.06,20,16),G()),e*(q+side+.13),D*.85+.16,z+.12);}coins(0,0,.6,120,.17);}
  if(l<2)torch(-q-side-.07,.1,z+.18,1);else for(const e of [-1,1])brazier(e*(q+side+[0,.13,.02,.06][l-1]),0,z+[0,.3,.36,.4][l-1],[1,.9,1,1.1][l-1]);
  if(k.alt){for(const e of [-1,1]){wall(e*(q+side+.34),0,z-.02,.17,.5+.1*l,.17,{});put(new k.T.Mesh(new k.T.ConeGeometry(.13,.2,4),M.gold()),e*(q+side+.34),.6+.1*l,z-.02,Math.PI/4);crystal2(e*(q+side+.3),z+.3,.12+.02*l);}}
  if(l>3&&!k.alt){// a stone pediment with a golden crest, gems in the steps
   put(block(1.12,.09,.3,M.stone("#9a9da2"),.01),0,st+D*1.13,z);for(const e of [-1,1]){const b=block(.66,.09,.3,M.stone("#8b9096"),.01);put(b,e*.27,st+D*1.13+.17,z,0,0,-e*.5);const c=block(.66,.02,.03,G(),.002);put(c,e*.28,st+D*1.13+.215,z+.16,0,0,-e*.5);}k.wolf(0,st+D*1.13+.05,z+.18,.3);gem(0,st+D*1.13+.42,z,.06,"#36d0ff");
   k.wolf(-.86,.12,.3,.4);wall(-.86,0,.3,.26,.14,.2);k.wolf(.9,.12,.36,.4,true);wall(.9,0,.36,.26,.14,.2);}
 },
 beast(k,l){const {rocks,mouth,skull,ribs,tusk,model,torch,beam,M,claws,brazier}=k;
  k.ground([.98,1.02,1.08,1.12][l-1],[.62,.66,.7,.72][l-1],"n_soil","#b3aaa2");
  const p=[1,1.18,1.4,1.68][l-1],w=[.5,.58,.68,.8][l-1],h=[.42,.5,.6,.72][l-1],z=.02;
  rocks([["boulder_01",0,-.05,-.52,1.35,.9*p,.8,.9],["boulder_01",-.6,-.06,-.24,.8,.8*p,.85,2.6],["boulder_01",.62,-.06,-.26,.8,.74*p,.85,5],["boulder_01",-.38,-.04,-.44,.7,1.15*p,.6,.4],["boulder_01",.34,-.04,-.5,.8,1.02*p,.6,2.2],["boulder_01",0,.05,-.6,.8,1.18*p,.6,1.2],["boulder_01",-w*.3,h*.86,-.08,w*1.1,.34*p,.5,.2],["boulder_01",w*.32,h*.84,-.1,w*1.1,.36*p,.5,3.2],["rock_07",-w*.72,-.05,.08,.42,h*1.5,.42,.8],["rock_07",w*.74,-.05,.08,.42,h*1.42,.42,2.5],["namaqualand_boulder_02",-.8,-.05,.3,.5,.5,.42,1],["namaqualand_boulder_05",.82,-.05,.32,.5,.5,.42,2]],k.alt?{gain:.4,tint:"1.08,.96,.88",moss:.22*p}:{gain:.46,tint:".94,.95,1.04",moss:.5*p});
  mouth(0,0,z+.02,w*1.1,h*1.02,.55,"#050507");k.lamp(0,.2,z+.3,"#f08a62",.4+.08*l,1);
  if(k.alt){for(const [x,z0,s0,t] of [[-.62,.16,.8,0],[.66,.12,.75,2],[.1,-.1,.8,4]])model('root_cluster_01',x,x===.1?h*1.05:0,z0,s0,t,0,0,'#6d5f55');for(let i=0;i<7+l*2;i++){const a=k.R(-1,1);tusk([a*.95,0,.1+k.R(-.05,.3)],[a*1.0,.16,.12+k.R(0,.2)],[a*1.08,k.R(.2,.34),.12+k.R(0,.2)],.02,M.stone('#4a4648'));}}
  // Fangs of stone hang from the top of the hole.
  for(let i=0;i<5+l;i++){const x=(i/(4+l)-.5)*w*.95,d=k.R(.07,.15)*(1+l*.08);tusk([x,h*1.02-Math.abs(x)*.35,z+.1],[x,h-Math.abs(x)*.35-d*.5,z+.1],[x+.01,h-Math.abs(x)*.35-d,z+.11],.026,M.stone("#6d7078"));}
  skull(.42,0,.46,.12,-.4);skull(.56,0,.38,.09,.5);ribs(-.5,.46,4,.2,.3);tusk([.2,.015,.6],[.28,.05,.62],[.38,.015,.58],.02);tusk([-.12,.015,.55],[-.05,.04,.6],[.06,.015,.56],.018);
  claws.push([-.37-l*.012,-.02+l*.035,.2+l*.015,.4]);if(l>1)claws.push([.4,.0+l*.035,.19+l*.015,-.35]);
  if(l>1){skull(.68,0,.52,.13,-.9);skull(-.2,0,.56,.09,.7);for(const e of [-1,1])tusk([e*(w/2+.12),0,z+.26],[e*(w/2+.3),h*.7,z+.3],[e*(w/2-.02),h*1.05,z+.26],.05);}
  if(l>2){ribs(.72,.2,5,.27,-.5);for(const e of [-1,1]){beam([e*.88,0,.36],[e*.86,.52,.36],.035,M.wood("#5d4636"));skull(e*.86,.5,.37,.13,0,.15);}skull(.12,0,.6,.09,-.3);brazier(-.66,0,.34,.8);}
  if(l>3){for(const e of [-1,1]){tusk([e*(w/2+.3),0,z+.2],[e*(w/2+.62),h*.95,z+.24],[e*(w/2+.12),h*1.55,z+.16],.07);brazier(e*.5,0,.5,.85);}for(const [x,y,s] of [[-.36,.56,.1],[-.26,.62,.09],[.3,.6,.1],[-.32,.5,.12]])skull(x,0,y,s,k.R(-1,1));claws.push([.1,.44,.24,.3]);}
 }
};
