import {tallHome,spotOf,lookOf} from "./map-homes.mjs";
import {createPieces} from "./map-land.mjs";
// A fight on the map, drawn out of what the server has already decided: who came, when, and who won.
// Nothing here counts anything. The same times always give the same picture, so a page that was closed
// or lost the network comes back into the same moment. Fetched with battle.webp when a fight is near.
// battle.webp (docs/clan-empire/battle.py): rows of [x,y,w,h,foot x,foot y]; the attackers are seen from
// behind, the defenders from the front in blue.
export const CELLS=[[[167,945,136,180,70,168],[400,535,135,206,72,196],[1092,945,187,173,128,164],[537,535,137,205,68,192],[1281,945,168,173,62,156],[951,945,139,174,64,156],[786,945,163,175,66,160],[1234,0,135,236,70,228]],[[252,535,146,206,58,190],[225,299,109,231,60,214],[766,0,146,240,98,222],[111,0,116,287,56,270],[1018,535,238,197,50,180],[0,746,229,197,52,180],[800,535,216,198,54,182],[0,0,109,297,56,284]],[[1166,299,90,217,32,204],[1043,299,121,218,72,208],[870,299,171,219,124,210],[1258,299,93,216,30,202],[111,535,139,208,30,190],[0,535,109,209,30,192],[1353,299,112,213,32,198],[1025,0,106,240,54,232]],[[0,299,114,234,36,220],[1133,0,99,239,45,224],[637,0,127,242,85,226],[1371,0,104,235,35,220],[691,299,177,225,29,210],[498,299,191,226,30,210],[336,299,160,230,33,216],[541,0,94,260,36,250]],[[730,1127,165,161,84,148],[114,1299,169,157,124,146],[1038,1127,162,160,44,146],[1202,1127,180,159,28,140],[312,0,117,266,66,258]],[[1055,746,169,182,36,168],[897,746,156,183,65,166],[1226,746,203,180,32,164],[397,945,230,178,26,162],[229,0,81,287,36,276]],[[0,1299,112,159,46,146],[285,1299,132,153,56,138],[120,1127,177,167,124,158],[305,945,90,179,30,166],[897,1127,139,161,30,144],[914,0,109,240,54,232]],[[0,945,165,180,36,166],[629,945,155,176,34,160],[1258,535,147,194,85,178],[116,299,107,234,35,220],[718,746,177,184,29,168],[431,0,108,260,36,250]],[[299,1127,110,163,32,150],[526,1127,105,162,32,150],[633,1127,95,162,32,150],[411,1127,113,162,52,150],[0,1127,118,170,60,158]],[[582,746,134,185,36,170],[460,746,120,188,36,174],[231,746,115,193,36,178],[676,535,122,200,36,186],[348,746,110,191,36,176]]];
// raiders.webp (docs/clan-empire/raiders): three wolf raiders from behind, then from the front. Each has two pictures of his own, drawn
// and just shot; the last cell of a row is the arrow that flies. Fetched only when somebody brings raiders into a fight.
export const RAIDERS=[[[579,0,173,227,81,224],[416,0,161,227,81,224],[188,0,226,228,87,225],[0,0,186,228,87,225],[523,230,184,189,86,180],[349,230,172,189,86,180],[0,457,57,8,57,4]],[[167,230,180,225,89,219],[0,230,165,225,89,219],[939,0,223,226,92,219],[754,0,183,226,92,219],[885,230,185,184,84,178],[709,230,174,184,84,178],[1072,230,50,8,50,4]]];
const ARCHER=new Set(["bow","raider"]),shoots=m=>ARCHER.has(m.kind);
// Every raider stays the same wolf through the whole fight: two stand, the third shoots from the knee, and nobody kneels behind a parapet.
export const wolfOf=m=>m.wall?m.i%2:[0,2,1][m.i%3];
// Where the arrow of a raider leaves the bow: how far ahead of the feet and how high. On a wall he leans over the edge, so his cloak stays above it.
const BOW=[[48,81],[48,81],[54,59]],LEAN=8,SLIM=.53;
const ROW={lead:[1,0],sword:[3,2],spear:[5,4],shield:[7,6],bow:[9,8]},UNIT=.61;
// The five parts of a fight, in shares of its length: they line up, arrows, the clash, the gate, the end.
export const STAGES=Object.freeze([0,.17,.36,.68,.92]),TAIL=6000;
export const lengthOf=({palace=false,n=0,armies=1,level=1})=>palace?32000:n>=50||armies>1||level>=8?20000:12000+Math.min(3000,level*400);
export function phaseOf(f,now){
 const t=now-f.start,u=t/f.dur;let stage=0;for(const [i,s] of STAGES.entries())if(u>=s)stage=i;
 return {t,u,stage,over:t>=f.dur,done:t>=f.dur+TAIL};
}
const hash=(...n)=>{let h=2166136261;for(const v of n){h^=v|0;h=Math.imul(h,16777619);h^=h>>>13;}return (Math.imul(h,1274126177)>>>0)/4294967296;};
const soft=x=>x<=0?0:x>=1?1:x*x*(3-2*x),mix=(a,b,k)=>a+(b-a)*k;
// Which weapons stand for the warriors of the barracks: pathfinders shoot, guards hold shields and spears, fangs fight with swords.
// units: [pathfinders, guards, fangs, raiders if there are any] when the player may know them, otherwise null: then a plain mixed line that tells nothing.
const PLAIN=["shield","sword","bow","spear","sword","bow","shield","spear"];
export function kindsOf(units,n){
 if(!units)return PLAIN.slice(0,n);
 const all=units.reduce((a,b)=>a+b,0),o=[],left=units.map(u=>u/all);if(!all)return [];
 const given=units.map(()=>0);for(let i=0;i<n;i++){const k=left.map((s,j)=>s*(i+1)-given[j]).reduce((b,v,j,a)=>v>a[b]+1e-9?j:b,0);given[k]++;o.push(k===0?"bow":k===2?"sword":k===3?"raider":given[1]%2?"shield":"spear");}
 return o;
}
// f: {id, x, y – the point of the lair, or the middle of the palace gate; start, dur, won: true, false or null while nobody
//  knows, level, palace, side: 0, -1 or 1 when several armies attack at once,
//  atk/def: {crest, kinds, leader, banner}, from: where every attacker stood when it arrived}
export function stageFight(f){
 const o=[],P=f.palace,step=P?108:104,L=P?118:112,cx=(f.side??0)*132,put=(x,y)=>({x:f.x+cx+x,y:f.y+y});
 const groups=P?3:1,atk=f.atk.kinds,men=[];
 for(let g=0;g<groups;g++){if(f.atk.leader!==false)men.push({kind:"lead",g});if(f.atk.banner)men.push({kind:"banner",g});}
 atk.forEach((kind,i)=>men.push({kind,g:P?i%3:0}));
 const far=m=>shoots(m)||m.kind==="banner",melee=men.filter(m=>!far(m)),most=P?5:f.side?2:3,front=melee.slice(0,most),F=front.length;
 if(P)front.sort((a,b)=>a.g-b.g||(a.kind==="lead"?-1:1)*(a.g===2?-1:1));
 const slot=i=>P?(i-(F-1)/2)*step:F===1?0:F===2?(i?step*.72:-step*.28)*1.1:[0,-step,step][i];
 const back=men.filter(m=>!front.includes(m)),B=back.length,banners=back.filter(m=>m.kind==="banner"),others=back.filter(m=>m.kind!=="banner"),row=[];
 // The banners stand in the middle of the second line, the archers and the reserve on both sides of them.
 {const seats=Array.from({length:B},(_,i)=>(i-(B-1)/2)*(P?88:80)).sort((a,b)=>Math.abs(a)-Math.abs(b));
  if(P&&banners.length===3){const all=seats.sort((a,b)=>a-b),mid=Math.floor(B/2),at=[1,mid,B-2].filter((v,i,a)=>v>=0&&a.indexOf(v)===i);banners.forEach((m,i)=>row.push([m,all[at[i]??i]]));const free=all.filter(x=>!row.some(r=>r[1]===x));others.forEach((m,i)=>row.push([m,free[i]]));}
  else{banners.forEach((m,i)=>row.push([m,seats[i]]));others.forEach((m,i)=>row.push([m,seats[banners.length+i]]));}}
 const foes=[...f.def.kinds],walls=P?[[-292,-222],[-212,-188],[212,-188],[292,-222],[-55,-208],[55,-208]].map(([x,y])=>({x:f.x+x,y:f.y+y,s:.5})):wallsOf(f);
 const line=foes.filter(k=>!ARCHER.has(k)),bows=foes.filter(k=>ARCHER.has(k)),D=f.dur,gateY=P?26:30,none=!foes.length;
 // How far the line moves up to the gate in the fourth part.
 const near=i=>({x:slot(i)*.95,y:none?gateY+34:L-(P?26:22)});
 front.forEach((m,i)=>{
  const x=slot(i),late=hash(i,3)*380,from=f.from?.[men.indexOf(m)]??put(x*.8+(m.g-1)*(P?60:0),P?430+(i%2)*90:192+i*74),foe=line[i]??null,two=near(i);
  const reach=none?{x:x*.8,y:gateY+34}:{x:x-(foe?30:4),y:L+(foe?27:-28)},last=none?reach:{x:two.x-(foe?30:4),y:two.y+(foe?27:-28)};
  o.push({side:0,...m,i,o:hash(i,7),foe:foe?i:null,walls:!foe,from,legs:[[.02*D+late,.1*D+late,put(x-20,L+76)],[(none?.18:.34)*D+late*.5,(none?.27:.4)*D+late*.5,put(reach.x,reach.y)],[.66*D+late,.72*D+late,put(last.x,last.y)]]});
 });
 row.forEach(([m,x],i)=>{
  const late=hash(i,5)*420,from=f.from?.[men.indexOf(m)]??put(x*.9,P?560:290);
  // Raiders with their wide bows leave a gap in the middle; those who kneel do it in front of those who stand.
  const own=m.kind==="raider",X=own?x*1.12+(x<0?-14:14):x,low=own?wolfOf({i:i+20})===2?-16:10:0;
  // The reserve goes to the walls when the gate is attacked.
  const go=!far(m)&&i<(P?4:2);
  o.push({side:0,...m,i:i+20,o:hash(i,9),foe:null,walls:go,late:.7,from,legs:[[.03*D+late,.13*D+late,put(X,L+(P?178:176)+low)],...(go?[[.62*D+late,.7*D+late,put((x<0?-1:1)*(P?46:44)+(i>1?(x<0?-70:70):0),gateY+(P?44:36))]]:[])]});
 });
 line.forEach((kind,i)=>{
  const x=i<F?slot(i):((i-F)%2?1:-1)*(P?150+90*Math.floor((i-F)/2):46+88*Math.floor((i-F)/2)),late=hash(i,11)*300,has=i<F,two=has?near(i):null,home=put(x*.4,gateY-6);
  if(!has&&(i-F)>3)return;
  o.push({side:1,kind,g:0,i,o:hash(i,7),foe:has?i:null,home,from:home,legs:[[.02*D+late,.11*D+late,put(has?x+32:x,has?L-62:gateY+18)],...(has?[[.35*D+late*.5,.4*D+late*.5,put(x+32,L-41)],[.67*D+late,.73*D+late,put(two.x+32,two.y-38)]]:[])]});
 });
 bows.slice(0,P?6:4).forEach((kind,i)=>{
  const w=walls[i];if(w){o.push({side:1,kind,i:i+40,o:hash(i,13),wall:w,from:w,home:w,legs:[]});return;}
  const x=(i%2?1:-1)*(118+30*(i>>1)),home=put(x*.4,gateY-6);o.push({side:1,kind,i:i+40,o:hash(i,13),home,from:home,legs:[[.02*D,.11*D,put(x,gateY+16)]]});
 });
 if(none)for(const m of o)m.walls=!far(m);
 return {men:o,front:F,none,gate:put(0,gateY),walls};
}
// Where archers may stand on each look of a lair: x and the edge of the parapet in the scene of the lair.
const WALLS=[null,[],[[-.8,.0],[.8,.0]],[[-.9,.03],[.9,.03],[-.93,-.99],[.93,-.99]],[[-.86,-.08],[.86,-.08],[-.86,-1.15],[.86,-1.15]],[[-.27,.01],[.27,.01]],[[-.24,.02],[.24,.02]]];
const wallsOf=f=>WALLS[lookOf(f.level)].map(q=>{const [x,y]=spotOf(f.level,q);return {x:f.x+x,y:f.y+y,s:.62};});
// Where a man is at the moment t of the fight, and whether it walks.
function placeAt(m,t,end){
 let p=m.from;
 for(const [a,b,q] of end?[...m.legs,end]:m.legs){
  if(t<a)break;
  if(t<b){const k=soft((t-a)/(b-a));return {x:mix(p.x,q.x,k),y:mix(p.y,q.y,k),go:true,dx:q.x-p.x,dy:q.y-p.y};}
  p=q;
 }
 return {x:p.x,y:p.y,go:false,dx:0,dy:0};
}
// The picture of a blow at the share s of it, and how far the body follows.
export function blowOf(kind,s){
 if(kind==="spear")return s<.34?1:s<.42?2:s<.64?3:s<.76?2:0;
 if(kind==="shield")return s<.34?2:s<.42?3:s<.64?4:0;
 return s<.15?1:s<.34?2:s<.42?3:s<.58?4:s<.72?5:s<.85?6:0;
}
const lunge=s=>s<.3?-soft(s/.3)*.6:s<.42?-.6+1.6*soft((s-.3)/.12):s<.6?1:1-soft((s-.6)/.3);
const RAISED={lead:7,sword:7,spear:4,shield:5,bow:4,raider:1},HIT=.42,BEAT=1900,PULL=1750,FLY=620;
const pairOf=(f,m,t)=>{const x=(t-.4*f.dur)/BEAT+hash(m.i,7);return {n:Math.floor(x),f:x-Math.floor(x)};};
// Everything one man does at the moment t: where he stands, which picture he shows, what his blow meets.
export function manAt(f,S,m,t){
 const D=f.dur,E=f.end??D,over=t>=E,won=f.won,late=m.o*350,front=m.foe!==null,centre=f.x+(f.side??0)*132;
 const end=!over||m.wall?null:m.side?won===true?[E+60+late,E+1700+late,m.home]:[E+3700,E+5300,m.home]:won===true?f.palace?[E+2300+late,E+4300+late,{x:S.gate.x+(m.o-.5)*50,y:S.gate.y-76}]:[E+3800+late,E+TAIL-100,m.from]:[E+100+late,E+2700+late,m.from];
 const p=placeAt(m,t,end),q={x:p.x,y:p.y,go:p.go,dx:p.dx,dy:p.dy,frame:m.kind==="raider"?1:0,lean:0,flip:m.side===1,alpha:1,hit:null,cut:null};
 if(shoots(m)||m.walls&&!front)q.flip=m.side?p.x>centre-(m.wall?0:1):p.x>centre+8;
 if(m.side&&!m.wall)q.alpha=over?won===true?1-soft((t-E-1300-late)/500):1-soft((t-E-5000)/500):soft(t/(.05*D));
 // Those who have taken the palace walk in through its gate.
 if(!m.side&&f.palace&&over&&won===true)q.alpha=1-soft((t-E-3850-late)/450);
 if(m.wall)q.alpha=over?won===true?1-soft((t-E-200-late)/600):1-soft((t-E-5000)/500):soft(t/600);
 if(p.go){
  // The last steps of a charge are made with the weapon raised.
  if(!m.side&&!over&&t>.3*D&&m.kind!=="banner"){q.go=false;q.frame=m.kind==="spear"?0:m.kind==="shield"?1:1;q.lean=.05;q.y-=2*Math.abs(Math.sin(t/70));}
  else if(m.side){q.go=false;q.frame=m.kind==="shield"||m.kind==="raider"?1:0;q.y-=2.5*Math.abs(Math.sin(t/110+m.o*6));}
  return q;
 }
 if(m.kind==="banner")return q;
 if(over){
  const cheer=won===null?false:m.side?won===false&&t>E+300+late&&t<E+3700:won===true&&t<E+(f.palace?2300:3800);
  if(cheer&&(m.kind==="lead"||((t-E)/640+m.o)%1<.66)){q.frame=RAISED[m.kind];q.y-=3*Math.abs(Math.sin((t-E)/170+m.o*5));}
  return q;
 }
 if(m.kind==="lead"&&t>.1*D&&t<.168*D){q.frame=RAISED.lead;return q;}
 if(m.kind==="raider"){
  // Ready, the string drawn back, the shot and a moment of rest; the arrow in the air belongs to arrowsAt.
  const s=shotOf(f,m,t),way=q.flip?-1:1;if(!s||s.rest)return q;q.frame=s.g>=.16&&s.g<.6?0:1;
  q.lean=way*(s.g<.16||s.g>=.88?0:s.g<.6?-.03*soft((s.g-.16)/.2):.045*(1-soft((s.g-.6)/.28)));return q;
 }
 if(m.kind==="bow"){
  const s=shotOf(f,m,t);q.frame=!s||s.rest?0:s.g<.16?0:s.g<.34?1:s.g<.6?2:s.g<.7?3:s.g<.88?4:0;return q;
 }
 if(t<(S.none?.28:.41)*D+(m.late?.29*D:0)+late){if(m.kind==="shield"&&t>.17*D)q.frame=1;q.lean=.012*Math.sin(t/300+m.o*9);return q;}
 const way=q.flip?-1:1,b=pairOf(f,m,t);
 const strike=s=>{const k=lunge(s);q.frame=blowOf(m.kind,s);q.x+=way*k*12;q.y+=(m.side?4:-5)*k;q.lean=.05*k;q.cut=m.kind==="spear"||m.kind==="lead"||m.kind==="sword"||m.kind==="shield"?s:null;if(s>=HIT&&s<HIT+.3)q.hit=(s-HIT)/.3;};
 if(front){
  const mine=m.side?b.f>=.5:b.f<.5,s=b.f*2%1;
  if(mine)strike(s);
  else{const e=s>.36&&s<.75?Math.sin((s-.36)/.39*Math.PI):0;if(m.kind==="shield")q.frame=s>.2&&s<.8?1:0;q.x-=way*e*6;q.lean=-.05*e;}
 }else if(m.walls){if(b.f<.66)strike(b.f/.66);}
 else if(m.kind==="shield")q.frame=1;
 else q.lean=.015*Math.sin(t/260+m.o*9);
 return q;
}
// The shot an archer is busy with: its number and how far it is, g from 0 to 1; the string is let go at .6.
function shotOf(f,m,t){
 const a=.17*f.dur+m.o*900,x=(t-a)/PULL;if(x<0)return null;const n=Math.floor(x),rest=t>.68*f.dur&&hash(m.i,n,5)<.35;return {n,g:x-n,rest,from:a+(n+.6)*PULL};
}
const LANDED=1500;
// Arrows in the air and in the ground: a natural arc from the bow to where they land.
export function arrowsAt(f,S,t,few=false){
 const o=[],E=f.end??f.dur,bows=S.men.filter(shoots),marks=[S.men.filter(m=>m.side===1&&!m.wall),S.men.filter(m=>m.side===0)];
 const add=(side,x0,y0,a,n,id,own=false)=>{
  const age=t-a;if(age<0||age>FLY+LANDED||a>E-200)return;
  const list=marks[side],aim=list.length&&hash(id,n,1)<.8?list[Math.floor(hash(id,n,2)*list.length)]:null,at=aim?placeAt(aim,a+FLY):null,h=hash(id,n,4),wall=!at&&side===0;
  const x1=at?at.x+(h-.5)*30:S.gate.x+(h-.5)*(f.palace?420:150),shield=aim?.kind==="shield"&&h<.75,y1=shield?at.y-46:at?at.y+(hash(id,n,6)-.3)*26:wall?S.gate.y-20-hash(id,n,6)*70:S.gate.y+90;
  const k=Math.min(1,age/FLY),up=46+Math.abs(x1-x0)*.16+Math.abs(y1-y0)*.12,pos=k=>[mix(x0,x1,k),mix(y0,y1,k)-4*up*k*(1-k)],[x,y]=pos(k),[u,v]=pos(Math.max(0,k-.04)),[w,z]=pos(Math.min(1,k+.001));
  o.push({x,y,a:Math.atan2((k<1?y:z)-v,(k<1?x:w)-u),land:age<FLY?null:(age-FLY)/LANDED,shield,wall,ground:Math.max(y0,y1),k,...(own?{own,side}:{})});
 };
 for(const m of bows){const s=shotOf(f,m,t);if(!s)continue;for(const n of [s.n,s.n-1,s.n-2]){if(n<0)continue;const a=.17*f.dur+m.o*900+(n+.6)*PULL;if(a>.68*f.dur&&hash(m.i,n,5)<.35)continue;const p=placeAt(m,a),own=m.kind==="raider",way=manAt(f,S,m,a).flip?-1:1,[u,v]=own?BOW[wolfOf(m)]:[10,62],z=m.wall?m.wall.s:1;add(m.side,p.x+(own?way*(u*z+(m.wall?LEAN:0)):p.x>f.x?-10:10),p.y-(own?m.wall?(v-44)*z:v:m.wall?60*z:62),a,n,m.i+m.side*100,own);}}
 // Over the palace whole volleys fly from both sides.
 if(f.palace)for(const [w,u] of [.175,.225,.28,.33,.46,.56,.74].entries())for(let i=0;i<(few?5:12);i++){
  const side=(w+i)%2,a=u*f.dur+hash(w,i,8)*420,x=(hash(w,i,9)-.5)*620;add(side,f.x+x,side?f.y-190:f.y+330,a,w*20+i,500+side);
 }
 return o;
}
// What is heard between two moments of a fight that somebody watches.
export function soundsOf(f,S,t0,t1){
 const o=[],D=f.dur,E=f.end??D,at=(t,name)=>{if(t0<t&&t<=t1)o.push(name);},every=(from,to,step,name)=>{for(let n=Math.max(0,Math.ceil((t0-from)/step));from+n*step<=Math.min(t1,to);n++)if(from+n*step>t0)o.push(name);};
 at(.105*D,"horn");at(.15*D,"howl");every(.03*D,.13*D,330,"steps");every(.34*D,.4*D,240,"steps");at(.345*D,"cry");every(.68*D,E+3000,900,"crackle");
 for(const m of S.men){
  if(shoots(m)){for(let n=0,a;(a=.17*D+m.o*900+(n+.6)*PULL)<E-200;n++)if(!(a>.68*D&&hash(m.i,n,5)<.35))at(a,"shot");continue;}
  if(m.kind==="banner"||m.wall||m.foe===null&&!m.walls)continue;
  const from=(S.none?.28:.41)*D+(m.late?.29*D:0)+m.o*350,x0=(t0-.4*D)/BEAT+hash(m.i,7),x1=(t1-.4*D)/BEAT+hash(m.i,7),share=m.foe!==null?(m.side?.5:0)+HIT/2:HIT*.66,n=Math.floor(x1-share);
  if(n+share>x0&&t1>from&&t1<E)o.push(m.foe===null?"rubble":S.men.find(q=>q.side!==m.side&&q.foe===m.foe)?.kind==="shield"?"shield":"steel");
 }
 if(f.won!==null&&f.won!==undefined){at(E+250,"triumph");at(E+1300,"howl");}
 return [...new Set(o)];
}
const TAU=Math.PI*2;
export function createFights({doc,load,army}){
 let pic=null,blaze=null,coin=null,hoods=null,asked=false;load("../ui/coin",i=>{coin=i;});load("battle",i=>{pic=i;});load("blaze",i=>{blaze=i;});
 const cut=createPieces(doc,72),shades=new Map(),plans=new Map(),canvas=(w,h)=>{const o=doc.createElement("canvas");o.width=w;o.height=h;return o;};
 const dots=new Map(),dot=(color,edge)=>{let o=dots.get(color);if(!o){o=canvas(32,32);const g=o.getContext("2d"),r=g.createRadialGradient(16,16,1,16,16,16);r.addColorStop(0,color);r.addColorStop(1,edge);g.fillStyle=r;g.fillRect(0,0,32,32);dots.set(color,o);}return o;};
 const dust=()=>dot("#cbb995","#cbb99500"),fire=()=>dot("#ffd08a","#ff7a2000"),cold=()=>dot("#e6f2ff","#5c9dff00");
 // Laid out once for a fight, forgotten with it.
 function plan(f){const key=[f.id,f.dur,f.x,f.y,f.atk.kinds,f.def.kinds,f.side].join("|");let o=plans.get(f.id);if(o?.key!==key){o={key,S:stageFight(f)};plans.set(f.id,o);if(!asked&&o.S.men.some(m=>m.kind==="raider")){asked=true;load("raiders",i=>{hoods=i;});}}return o.S;}
 function shade(row,n,q,from=pic){
  const key=row*16+n;let o=shades.get(key);if(o)return o;const w=Math.ceil(q[2]/5),h=Math.ceil(q[3]/5),s=canvas(w,h),g=s.getContext("2d");g.drawImage(from,q[0],q[1],q[2],q[3],0,0,w,h);g.globalCompositeOperation="source-in";g.fillStyle="#050b12";g.fillRect(0,0,w,h);
  o=canvas(w+4,h+4);const b=o.getContext("2d");b.globalAlpha=.3;for(const [x,y] of [[2,2],[1,2],[3,2],[2,1],[2,3]])b.drawImage(s,x,y);shades.set(key,o);return o;
 }
 function man(c,m,q,few){
  // Until the picture of the raiders is here, the archers of the barracks stand in for them.
  const own=m.kind==="raider"&&hoods?.naturalWidth?hoods:null,row=own?10+m.side:ROW[m.kind==="raider"?"bow":m.kind][m.side],n=own?wolfOf(m)*2+q.frame:q.frame,cell=own?RAIDERS[m.side][n]:CELLS[row][n],unit=own?SLIM:UNIT,s=unit*(m.wall?.s??1),flip=q.flip?-1:1,[,,,,ax,ay]=cell;if(!cell||q.alpha<=0)return;
  c.save();c.globalAlpha*=q.alpha;
  if(m.wall){c.beginPath();c.rect(q.x-120,q.y-160,240,160);c.clip();c.translate(q.x+(own?flip*LEAN:0),q.y+44*m.wall.s);}
  else{
   c.translate(q.x,q.y);
   if(few){c.fillStyle="#0006";c.beginPath();c.ellipse(0,-1,20,7,0,0,7);c.fill();}
   else{const o=shade(row,n,cell,own??pic);c.save();c.transform(1,0,-.72,.46,0,0);c.scale(flip*unit*5,unit*5);c.globalAlpha*=.62;c.drawImage(o,-ax/5-2,-ay/5-2);c.restore();}
  }
  c.scale(flip*s,s);c.rotate(q.lean);c.drawImage(cut(own??pic,cell),-ax,-ay);c.restore();
 }
 // The way of the blade through the air: a thin crescent, for a spear a straight gleam.
 function trail(c,m,q){
  const s=q.cut;if(s===null||s<.35||s>.62)return;
  const k=Math.min(1,(s-.35)/.09),a=1-Math.max(0,(s-.44)/.18),way=q.flip?-1:1;c.save();c.translate(q.x+way*4,q.y-60);c.scale(way,1);c.globalCompositeOperation="lighter";c.lineCap="round";
  if(m.kind==="spear"){for(const [w,o] of [[5,.16],[1.6,.5]]){c.globalAlpha=a*o;c.lineWidth=w;c.strokeStyle="#dfeaff";c.beginPath();const d=m.side?.32:-.42;c.moveTo(18,18+18*d);c.lineTo(18+66*k,18+(18+66*k)*d);c.stroke();}}
  else{const from=m.side?-2.5:-2.7,to=from+(m.side?2.9:2.5)*k;for(const [r,w,o] of [[57,7,.13],[60,3,.28],[62,1.2,.6]]){c.globalAlpha=a*o;c.lineWidth=w;c.strokeStyle="#dfeaff";c.beginPath();c.arc(0,0,r,Math.max(from,to-1.5),to);c.stroke();}}
  c.restore();
 }
 function puffs(c,x,y,e,seed,n=3,wide=1){for(let i=0;i<n;i++){const s=(9+20*e)*wide;c.globalAlpha=.42*(1-e);c.drawImage(dust(),x+(hash(seed,i)-.5)*34*(1+e)-s/2,y-6-9*e*hash(seed,i,2)-s*.35,s,s*.75);}c.globalAlpha=1;}
 // Where the blow lands. steel: sparks, shield: a cold flash and a ring, wall: chips of stone and wood fall down.
 function burst(c,kind,x,y,e,seed,few){
  c.save();c.globalCompositeOperation="lighter";
  const r=(kind==="wall"?11:kind==="shield"?20:16)*(1+e*.6);c.globalAlpha=(1-e)*(kind==="wall"?.5:.95);c.drawImage(kind==="shield"?cold():fire(),x-r,y-r,2*r,2*r);
  if(kind==="shield"){c.globalAlpha=(1-e)*.8;c.strokeStyle="#cfe4ff";c.lineWidth=1.8*(1-e)+.4;c.beginPath();c.ellipse(x,y,6+22*e,8+26*e,0,0,TAU);c.stroke();}
  c.strokeStyle=kind==="shield"?"#e2efff":"#ffe2a0";c.lineWidth=1.4;c.lineCap="round";c.globalAlpha=1-e;c.beginPath();
  for(let n=0;n<(few?4:kind==="wall"?5:10);n++){const a=hash(seed,n)*TAU,v=14+hash(seed,n,1)*26,k=v*e+3,u=Math.cos(a),w=Math.sin(a),g=e*e*22;c.moveTo(x+u*k,y+w*k+g);c.lineTo(x+u*(k+5*(1-e)),y+w*(k+5*(1-e))+g);}
  c.stroke();c.restore();
  if(kind!=="wall")return;
  c.save();for(let n=0;n<(few?4:9);n++){const a=hash(seed,n,3),u=(a-.5)*64*e,v=-34*hash(seed,n,4)*e*2+78*e*e,s=2+3.4*hash(seed,n,5);c.globalAlpha=Math.min(1,(1-e)*2.5);c.save();c.translate(x+u,y+v);c.rotate(a*9+e*9);c.fillStyle=n%3?"#6d6257":"#6a452a";c.fillRect(-s/2,-s/3,s,s*.66);c.fillStyle="#d8c7a866";c.fillRect(-s/2,-s/3,s,.8);c.restore();}
  c.restore();puffs(c,x,y+20,e,seed,2,1.3);
 }
 function arrow(c,q){
  const a=q.land===null?1:1-q.land;if(q.shield&&q.land>.25)return;c.save();c.globalAlpha=a;c.translate(q.x,q.y);c.rotate(q.a);
  // The arrow of a raider is the one cut out of his own picture.
  if(q.own&&hoods?.naturalWidth){
   const d=RAIDERS[q.side][6];if(q.land===null){c.strokeStyle="#e9f0dc";c.lineCap="round";for(const [w,l,o] of [[1.2,46,.28],[2.2,20,.2]]){c.globalAlpha=o*Math.min(1,q.k*5);c.lineWidth=w;c.beginPath();c.moveTo(-40,0);c.lineTo(-40-l,0);c.stroke();}c.globalAlpha=a;}
   c.drawImage(cut(hoods,d),-d[2]*.74,-d[3]*.37,d[2]*.74,d[3]*.74);c.restore();return;
  }
  c.lineCap="round";c.strokeStyle="#1c120c";c.lineWidth=2.4;c.beginPath();c.moveTo(-23,0);c.lineTo(0,0);c.stroke();c.strokeStyle="#b98d5e";c.lineWidth=1.2;c.stroke();
  if(q.land===null){c.fillStyle="#d9dde8";c.beginPath();c.moveTo(4,0);c.lineTo(-3,-2.2);c.lineTo(-3,2.2);c.fill();}
  c.strokeStyle="#d7cfc0";c.lineWidth=1.3;c.beginPath();for(const x of [-23,-20,-17]){c.moveTo(x,0);c.lineTo(x-3,-2.8);c.moveTo(x,0);c.lineTo(x-3,2.8);}c.stroke();c.restore();
 }
 function flame(c,x,y,s,stamp,a,n){
  if(!blaze?.naturalWidth||a<=0)return;const at=stamp/85+n*3.7,i=Math.floor(at)%10,m=at%1;c.save();
  for(let k=0;k<3;k++){const u=(stamp/3800+k/3+n*.21)%1,r=(26+70*u)*(.6+s);c.globalAlpha=Math.min(1,u*5)*(1-u)*.55*a;c.drawImage(blaze,1280,0,160,160,x-r/2+u*22,y-r/2-30*s-u*90,r,r);}
  c.globalCompositeOperation="lighter";c.globalAlpha=.5*a;const r=70*s*(1+.08*Math.sin(stamp/130+n));c.drawImage(fire(),x-r,y-r*.8,2*r,1.4*r);c.globalCompositeOperation="source-over";
  for(const [q,o] of [[i,1],[(i+1)%10,m]]){c.globalAlpha=o*a;c.drawImage(blaze,q*128,0,128,160,x-64*s,y-156*s,128*s,160*s);}
  c.restore();
 }
 return {
  ready:()=>!!pic?.naturalWidth,plan,
  forget(id){plans.delete(id);},
  // Every man, arrow and spark of the fight joins the list of things the map draws from far to near.
  push(items,c,f,now,stamp,{few=false,calm=false,light=false}={}){
   const S=plan(f),t=Math.max(0,now-f.start),{stage,over}=phaseOf({...f,dur:f.end??f.dur},now),spots=[];
   for(const m of S.men){
    const q=manAt(f,S,m,calm?Math.floor(t/1200)*1200:t);spots.push(q);
    if(m.side===0&&(q.go||m.kind==="banner")){const i=m.kind==="lead"?0:m.kind==="banner"?1:2+m.i%6;items.push({y:q.y,f:()=>army.draw(c,{x:q.x,y:q.y,dx:q.go&&Math.abs(q.dx)>6?q.dx:1,dy:q.go?q.dy:-1,i,still:!q.go,...(over&&f.won&&f.loot&&(f.loot.gold||f.loot.wood)&&m.kind!=="lead"&&m.kind!=="banner"?{sack:true}:{})},stamp,{crest:f.atk.crests?.[m.g]??f.atk.crest,few,calm,still:calm})});if(q.go&&!light&&!calm)items.push({y:q.y-1,f:()=>puffs(c,q.x,q.y,(stamp/700+m.o)%1,m.i,2,.8)});continue;}
    items.push({y:m.wall?f.y+34+(m.i%10)*.1:q.y,f:()=>{
     man(c,m,q,few||light);if(calm)return;if(!light)trail(c,m,q);
     if(q.cut!==null&&q.cut>.3&&q.cut<.6&&!light)puffs(c,q.x-(q.flip?-1:1)*8,q.y,(q.cut-.3)/.3,m.i+Math.floor(t/BEAT),2);
    }});
    if(q.hit===null||calm)continue;
    const way=q.flip?-1:1,foe=m.foe===null?null:S.men.find(o=>o.side!==m.side&&o.foe===m.foe),x=q.x+way*(m.kind==="spear"?56:38),y=q.y+(m.side?-40:m.kind==="spear"?-72:-62),e=q.hit,seed=m.i*7+Math.floor(t/BEAT)*13+m.side;
    items.push({y:q.y+34,f:()=>burst(c,foe?foe.kind==="shield"?"shield":"steel":"wall",x,y,e,seed,few||light)});
   }
   if(!calm)for(const a of arrowsAt(f,S,t,few||light)){
    items.push({y:a.land===null?a.ground+40:a.y+(a.wall?60:2),f:()=>arrow(c,a)});
    if(a.land!==null&&a.land<.18)items.push({y:a.ground+41,f:()=>a.shield?burst(c,"shield",a.x,a.y,a.land/.18,a.x|0,true):puffs(c,a.x,a.y+4,a.land/.18,a.x|0,1,.8)});
   }
   // Small fires by the walls from the attack on the gate on.
   const heat=stage<2?0:Math.min(1,(t-(f.palace?.36:.66)*f.dur)/2500)*(over&&f.won===false?Math.max(0,1-(t-(f.end??f.dur))/TAIL):1);
   if(heat>0)for(const [n,[x,y,s]] of (f.palace?[[-150,-28,.62],[166,-36,.7],[-330,-70,.5],[338,-78,.55]]:[[-72,30,.34],[80,26,.3]]).entries())if(!light||n<1)items.push({y:f.y+(f.palace?20:33),f:()=>flame(c,f.x+x,f.y+y,s,calm?0:stamp,heat,n)});
   return {stage,over,men:S.men.length,spots};
  },
  // What was really taken rises over the gate, in the numbers of the server.
  loot(c,f,now,z){
   const t=now-f.start-f.end-500,l=f.loot;if(!l||f.won!==true||t<0||t>3600)return;
   const lines=[["💰",l.gold],["🪵",l.wood]].filter(x=>x[1]),s=Math.max(1,.8/z);c.save();c.globalAlpha=Math.min(1,t/250)*Math.min(1,(3600-t)/700);c.font="700 "+Math.round(20*s)+"px Forum,Georgia,serif";c.textAlign="center";c.lineJoin="round";c.lineWidth=5*s;c.strokeStyle="#140c08";
   lines.forEach(([icon,n],i)=>{const gold=icon==="💰"&&coin,text=(gold?"":icon+" ")+(n>0?"+":"−")+Math.abs(n),x=f.x+(i-(lines.length-1)/2)*96*s,y=f.y-34-t*.016;c.strokeText(text,x,y);c.fillStyle=n>0?"#ffe08a":"#ffb3a1";c.fillText(text,x,y);if(gold){const d=26*s;c.drawImage(coin,x-c.measureText(text).width/2-d-4*s,y-d*.78,d,d);}});c.restore();
  },
  // What a fight leaves by the gate for some minutes: burnt ground, arrows, a broken shaft.
  traces(c,p,seed,a){
   if(a<=0)return;c.save();c.globalAlpha=a*.5;
   for(let n=0;n<4;n++){const x=p.x+(hash(seed,n)-.5)*(p.wide??190),y=p.y+hash(seed,n,1)*52,r=16+hash(seed,n,2)*20;c.save();c.translate(x,y);c.scale(1,.42);c.drawImage(dot("#0b0705","#0b070500"),-r,-r,2*r,2*r);c.restore();}
   for(let n=0;n<7;n++)arrow(c,{x:p.x+(hash(seed,n,3)-.5)*(p.wide??190)*1.2,y:p.y+4+hash(seed,n,4)*70,a:1.2+(hash(seed,n,5)-.5)*1.3,land:1-a,shield:false});
   c.restore();
  },
  close(){plans.clear();shades.clear();dots.clear();}
 };
}
// Two crossed swords over the place of a fight, with the way through it as a ring: the same size at every zoom.
export function drawBadge(c,x,y,z,share,stamp,calm){
 const s=Math.max(.8,Math.min(3.2,.72/z)),beat=calm?1:1+.05*Math.sin(stamp/240);c.save();c.translate(x,y);c.scale(s*beat,s*beat);
 const g=c.createRadialGradient(-5,-7,2,0,0,21);g.addColorStop(0,"#5a1f1a");g.addColorStop(1,"#150908");c.fillStyle=g;c.strokeStyle="#0a0606";c.lineWidth=5;c.beginPath();c.arc(0,0,19,0,TAU);c.fill();c.stroke();
 c.strokeStyle="#8d6a34";c.lineWidth=2.6;c.stroke();if(share>0){c.strokeStyle="#ffd277";c.beginPath();c.arc(0,0,19,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,share));c.stroke();}
 for(const k of [-1,1]){
  c.save();c.scale(k,1);c.rotate(.72);c.fillStyle="#20160f";c.fillRect(-2.6,-15,5.2,24);c.fillStyle="#e9edf6";c.beginPath();c.moveTo(0,-15.5);c.lineTo(1.9,-12);c.lineTo(1.9,5);c.lineTo(-1.9,5);c.lineTo(-1.9,-12);c.fill();c.fillStyle="#8f98ad";c.fillRect(0,-12,1.9,17);
  c.fillStyle="#d9a94e";c.fillRect(-5.5,4.6,11,2.4);c.fillStyle="#5a3420";c.fillRect(-1.3,7,2.6,5);c.fillStyle="#d9a94e";c.beginPath();c.arc(0,13,2,0,TAU);c.fill();c.restore();
 }
 c.restore();
}
