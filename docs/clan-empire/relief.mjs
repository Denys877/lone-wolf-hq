// Lays rivers, ridges and bridges over the map once and writes them down for the phone:
//   node docs/clan-empire/relief.mjs [--json FILE]     (the second one is for a drawing of it)
// It keeps clear of every place where loot may ever stand, of the bosses and of the palace.
import {writeFileSync} from "node:fs";
import {groundOf,SIZE,SECTORS,canLive,at,BOSS_SPOTS,HALF,GREEN} from "../../release/clan-empire-preview/map-world.mjs";
import {CELL} from "../../release/clan-empire-preview/map-ground.mjs";
import {noise,trail} from "../../release/clan-empire-preview/map-land.mjs";
let seed=20261231;const rnd=()=>(seed=seed*48271%2147483647)/2147483647;
const mid=c=>{const p=at(c);return [(p.x+.5)*CELL,(p.y+.5)*CELL];},sites=[],mounts=[],lakes=[],bosses=BOSS_SPOTS.map(mid);
for(let s=0;s<SECTORS;s++){const g=groundOf(s);sites.push(...g.sites.flat().map(mid));for(const r of g.rocks)(r.kind==="lake"?lakes:mounts).push(mid(r.cell));}
const G=512,bins=l=>{const m=new Map();for(const p of l){const k=Math.floor(p[0]/G)+","+Math.floor(p[1]/G);if(!m.has(k))m.set(k,[]);m.get(k).push(p);}return m;};
const nearest=m=>(x,y)=>{let d=G;const i=Math.floor(x/G),j=Math.floor(y/G);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const p of m.get((i+a)+","+(j+b))??[])d=Math.min(d,Math.hypot(p[0]-x,p[1]-y));return d;};
const site=nearest(bins(sites)),mount=nearest(bins(mounts)),lake=nearest(bins(lakes)),boss=(x,y)=>Math.min(...bosses.map(p=>Math.hypot(p[0]-x,p[1]-y))),W=SIZE*CELL,C=W/2;
// The palace, its square and its road.
const court=(x,y)=>Math.hypot(Math.max(0,Math.abs(x-C)-700),Math.max(0,Math.abs(y-C-250)-900));
// How much water half a river may take here: loot places keep 84 around themselves.
const room=(x,y)=>Math.min(site(x,y)-88,mount(x,y)-105,boss(x,y)-330,court(x,y)-90);
// A picture of a mountain reaches up from its foot: no place of the map may lie behind it.
const clear=(x,y,w)=>!sites.some(p=>Math.abs(p[0]-x)<w*.46+52&&p[1]>y-w*.84-46&&p[1]<y+w*.12+60)&&boss(x,y-w*.3)>w*.5+250&&court(x,y-w*.3)>w*.5+60;
const S=64,N=W/S,FALL=390;
function way(from,to,wild,rock){
 const cost=new Float64Array(N*N).fill(Infinity),back=new Int32Array(N*N).fill(-1),id=([x,y])=>Math.floor(y/S)*N+Math.floor(x/S),a=id(from),b=id(to),heap=[[0,a]];cost[a]=0;
 const put=v=>{let i=heap.push(v)-1;while(i){const p=(i-1)>>1;if(heap[p][0]<=v[0])break;heap[i]=heap[p];i=p;}heap[i]=v;},take=()=>{const t=heap[0],v=heap.pop();if(heap.length){let i=0;for(;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=v[0])break;heap[i]=heap[c];i=c;}heap[i]=v;}return t;};
 while(heap.length){const [f,n]=take();if(n===b)break;if(f>cost[n])continue;const x=n%N,y=Math.floor(n/N);
  for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){const X=x+dx,Y=y+dy;if(!dx&&!dy||X<0||Y<0||X>=N||Y>=N)continue;
   const px=(X+.5)*S,py=(Y+.5)*S,r=room(px,py),q=Y*N+X;if(r<16&&q!==b)continue;
   // A river runs away from the rock it falls from, never around it.
   if(rock&&Math.abs(px-rock[0])<230&&py<rock[1]+50&&py>rock[1]-330)continue;
   const c=f+Math.hypot(dx,dy)*(1+Math.max(0,60-r)/16+wild*Math.abs(noise(X/7+wild*31,Y/7)-.5)*9+(canLive(Math.floor(py/CELL)*SIZE+Math.floor(px/CELL))?1.2:0)+(lake(px,py)<110?-.6:0));
   if(c<cost[q]){cost[q]=c;back[q]=n;put([c,q]);}}}
 const p=[];for(let n=b;n!==-1;n=back[n])p.push([(n%N+.5)*S,(Math.floor(n/N)+.5)*S]);p.reverse();return p.length>2?p:null;
}
const round=p=>{for(let k=0;k<3;k++){const q=[p[0]];for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1];q.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]);}q.push(p.at(-1));p=q.filter((_,i)=>k<2||i%2===0||i===q.length-1);}return p;};
// The river leans to and fro between its banks as far as there is room.
const sway=(p,k)=>p.map((q,i)=>{const a=p[Math.max(0,i-3)],b=p[Math.min(p.length-1,i+3)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,s=(noise(i/9+k*17,k*5+.5)-.5)*2*Math.min(90,Math.max(0,room(...q)-46))*Math.min(1,i/10,(p.length-1-i)/10);return [q[0]-(b[1]-a[1])/l*s,q[1]+(b[0]-a[0])/l*s];});
// A bend that came too near to a place or a rock steps aside.
const shy=p=>{for(let t=0;t<60;t++)p=p.map(([x,y],i)=>{if(!i||i===p.length-1||room(x,y)>=26)return [x,y];const e=6,gx=room(x+e,y)-room(x-e,y),gy=room(x,y+e)-room(x,y-e),l=Math.hypot(gx,gy)||1;return [x+gx/l*3,y+gy/l*3];});return p;};
const slim=p=>{const keep=[0];const go=(a,b)=>{let w=0,k=-1;const [x,y]=p[a],[X,Y]=p[b],l=Math.hypot(X-x,Y-y)||1;for(let i=a+1;i<b;i++){const d=Math.abs((X-x)*(p[i][1]-y)-(Y-y)*(p[i][0]-x))/l;if(d>w){w=d;k=i;}}if(w>7||b-a>26){k=k<0?(a+b)>>1:w>7?k:(a+b)>>1;go(a,k);go(k,b);}else keep.push(b);};go(0,p.length-1);return p.filter((_,i)=>keep.includes(i));};
const rivers=[],c=(x,y)=>[(x+.5)*CELL,(y+.5)*CELL];
// A place for a fall: a cliff 300 wide with a pool in front of it.
const spring=(x,y)=>{let best=null;for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++){const p=c(x+i,y+j),r=Math.min(room(p[0],p[1])-95,room(p[0]-90,p[1]-90)-40,room(p[0]+90,p[1]-90)-40,room(p[0],p[1]+110)-30)-Math.hypot(i,j)*4-(clear(p[0],p[1]+4,FALL)?0:500);if(!best||r>best.r)best={p,r};}return best.p;};
function river(from,to,w0,w1,wild,{fall=true,into=null}={}){
 const start=spring(...from),end=into?into:c(...to);
 const head=fall?[start,[start[0],start[1]+96]]:[start],p=way(head.at(-1),end,wild,fall?start:null);if(!p){console.error("no way",from,to);return null;}
 const pts=slim(shy(sway(round([...head,...p.slice(1),...(into?[]:[])]),rivers.length)));
 let run=0;const r={fall:fall?1:0,into:into?1:0,p:pts.map(([x,y],i)=>{const t=i/(pts.length-1),want=(w0+(w1-w0)*t**.8)*1.08;run+=i?Math.hypot(x-pts[i-1][0],y-pts[i-1][1]):0;return [Math.round(x/4),Math.round(y/4),Math.round(Math.max(13,Math.min(want*(.5+1.05*noise(run/330+rivers.length*9,4)),room(x,y)))) ];})};
 rivers.push(r);return r;
}
const joint=(r,k)=>{const q=r.p[Math.floor(r.p.length*k)];return [q[0]*4,q[1]*4];};
const A=river([63,60],[72,199],24,66,1.2),B=river([139,62],[199,142],22,64,1.5),D=river([134,138],[122,199],24,56,1.1),E=river([64,136],[0,146],20,46,1.4),F=river([112,63],[118,0],20,48,1.3),H=river([57,72],[0,58],18,42,1.6);
if(A){river([92,68],null,14,34,1.2,{into:joint(A,.3)});river([58,112],null,13,26,1.4,{into:joint(A,.52)});river([96,142],null,14,28,1.3,{into:joint(A,.72)});}
if(B){river([143,92],null,14,30,1.3,{into:joint(B,.45)});river([150,118],null,13,24,1.6,{into:joint(B,.75)});}
if(D)river([110,136],null,14,26,1.2,{into:joint(D,.3)});
river([30,30],[0,22],14,26,1.5,{fall:false});river([168,34],[199,40],14,28,1.4,{fall:false});river([24,170],[34,199],14,26,1.5,{fall:false});river([170,172],[199,176],14,28,1.3,{fall:false});
// Dense points of a river, the way the phone sees it.
const flow=r=>{const q=r.p.map(([x,y,w])=>[x*4,y*4,w]),o=[];for(let i=0;i<q.length-1;i++){const [a,b,d,e]=[q[Math.max(0,i-1)],q[i],q[i+1],q[Math.min(q.length-1,i+2)]],n=Math.max(1,Math.round(Math.hypot(d[0]-b[0],d[1]-b[1])/16));for(let k=0;k<n;k++){const t=k/n;o.push([0,1,2].map(j=>j===2?b[2]+(d[2]-b[2])*t:.5*(2*b[j]+(d[j]-a[j])*t+(2*a[j]-5*b[j]+4*d[j]-e[j])*t*t+(3*b[j]-a[j]-3*d[j]+e[j])*t*t*t)));}}return o;};
const dense=rivers.map(flow),wet=nearest(bins(dense.flat()));
// Bridges: where an old path comes to the water and the river runs straight in one of four directions.
const bridges=[];
dense.forEach((p,n)=>{let last=-1e9;for(let i=24;i<p.length-24;i++){
 const [x,y,w]=p[i];if((i-last)*16<1500)continue;const a=p[i-6],b=p[i+6],t=Math.atan2(b[1]-a[1],b[0]-a[0]),ways=[-3,3].map(k=>Math.atan2(p[i+k+3][1]-p[i+k-3][1],p[i+k+3][0]-p[i+k-3][0]));
 const cross=(t+Math.PI/2+Math.PI*4)%Math.PI,q=Math.round(cross/(Math.PI/4))%4,off=Math.abs(((cross-q*Math.PI/4+Math.PI/2)%Math.PI+Math.PI)%Math.PI-Math.PI/2);
 if(off>.2||ways.some(v=>Math.abs(Math.sin(v-t))>.3)||court(x,y)<150)continue;
 const len=w+(w>30?70:46),dir=[Math.cos(q*Math.PI/4),Math.sin(q*Math.PI/4)],ends=[1,-1].map(s=>[x+dir[0]*s*len,y+dir[1]*s*len]);
 // Both ends stand on dry land, also where the river bends or meets another one.
 const feet=[1,-1].map(s=>[x+dir[0]*s*(w+(w>30?36:32)),y+dir[1]*s*(w+(w>30?36:32))]);
 if([...ends,...feet].some(e=>dense.some(r=>r.some(v=>Math.hypot(v[0]-e[0],v[1]-e[1])<v[2]+16))||lakes.some(l=>Math.hypot(l[0]-e[0],(l[1]-46-e[1])/.62)<235)))continue;
 if(ends.some(e=>site(...e)<150||mount(...e)<150)||site(x,y)<190)continue;
 // Each end must find a path of the land within reach.
 const roads=ends.map((e,k)=>{const s=k?-1:1;let best=null;for(let r=60;r<520&&!best;r+=20)for(let u=-1.1;u<=1.1;u+=.1){const g=q*Math.PI/4+(k?Math.PI:0)+u,X=e[0]+Math.cos(g)*r,Y=e[1]+Math.sin(g)*r;if(trail(X,Y)>.8&&wet(X,Y)>90&&site(X,Y)>130&&mount(X,Y)>120){best=[X,Y,e[0]+dir[0]*s*r*.45,e[1]+dir[1]*s*r*.45];break;}}return best;});
 if(roads.some(r=>!r))continue;
 last=i;bridges.push([x/4,y/4,q,w,...roads.flat().map(v=>v/4)].map(Math.round));
}});
// Lakes of every size: each one grows as far as the land around it allows, and bays grow out of its sides.
const falls=rivers.filter(r=>r.fall).map(r=>[r.p[0][0]*4,r.p[0][1]*4]);
const oval=l=>{const m=bins(l);return (x,y)=>{let d=520;const i=Math.floor(x/G),j=Math.floor(y/G);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const p of m.get((i+a)+","+(j+b))??[])d=Math.min(d,Math.hypot(p[0]-x,(p[1]-y)/.62));return d;};};
const paths=bridges.flatMap(([x,y,q,w,...e])=>{const l=w+75,o=[];for(const s of [-1,0,1])o.push([x*4+Math.cos(q*Math.PI/4)*l*s,y*4+Math.sin(q*Math.PI/4)*l*s]);for(let k=0;k<2;k++)o.push([e[k*4]*4,e[k*4+1]*4],[e[k*4+2]*4,e[k*4+3]*4]);return o;});
const nearSite=oval(sites),nearMount=oval(mounts),nearPath=oval(paths),nearFall=oval(falls.flatMap(([x,y])=>[-150,-75,0,75,150].map(d=>[x+d,y-60])));
const free=(x,y)=>Math.min(nearSite(x,y)-108,boss(x,y)-330,court(x,y)-70,nearMount(x,y)-118,nearPath(x,y)-72,nearFall(x,y)-110,Math.min(x,y,W-x,W-y)+60);
const pools=[],isles=[];
for(const [x,y] of lakes){
 const Y=y-46,far=Math.min(x,Y,W-x,W-Y)>(GREEN+1)*CELL,want=(far?190+170*rnd():130+90*rnd())*(rnd()<.2?.6:1);let best=null;
 for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){const X=x+i*34,Z=Y+j*24,r=Math.min(want,free(X,Z)),off=Math.hypot(X-x,(Z-Y)/.62);if(off<r*.5&&(!best||r-off*.15>best[3]))best=[X,Z,r,r-off*.15];}
 if(!best||best[2]<52){pools.push([x,Y,52]);continue;}
 const [X,Z,r]=best,turn=rnd()*6.283;pools.push([X,Z,r]);
 for(let k=0;k<4;k++){const g=turn+k*1.57+(rnd()-.5)*.9,q=r*(.62+.45*rnd()),a=X+Math.cos(g)*q,b=Z+Math.sin(g)*q*.62,u=Math.min(r*(.42+.42*rnd()),free(a,b));if(u>=44)pools.push([a,b,u]);}
 // A small island, away from the middle the squads know.
 if(r>165&&rnd()<.75){const u=46+22*rnd()+(r>250?14:0);for(let t=0;t<12;t++){const g=rnd()*6.283,a=X+Math.cos(g)*r*.42,b=Z+Math.sin(g)*r*.26;if(Math.hypot(a-x,(b-Y)/.62)>u+48){isles.push([a,b,-u]);break;}}}
}
for(const [x,y] of falls)pools.push([x,y+46,Math.max(66,Math.min(112,nearSite(x,y+46)-108,nearPath(x,y+46)-72))]);
// A brook of the plain comes out of a small lake.
for(const r of rivers.filter(r=>!r.fall))pools.push([r.p[0][0]*4,r.p[0][1]*4,Math.max(52,Math.min(190,free(r.p[0][0]*4,r.p[0][1]*4)))]);
// Mountains.
const inner=(x,y)=>Math.min(x,y,W-x,W-y)>(GREEN+1.5)*CELL,dry=(x,y,w)=>[-.42,-.2,0,.2,.42].every(k=>wet(x+k*w,y-w*.1)>84&&wet(x+k*w,y+10)>84)&&pools.every(p=>Math.abs(p[0]-x)>p[2]+w*.45||Math.abs(p[1]-y+w*.12)>p[2]*.62+w*.2);
const peaks=[],SNOW=[0,1,2,3],ROCK=[4,5,6,7,8],put=(x,y,w,look,solid)=>peaks.push([Math.round(x/4),Math.round(y/4),Math.round(w),look,solid]);
let last=[];const pick=l=>{const o=l.filter(v=>!last.includes(v));const v=o[Math.floor(rnd()*o.length)];last=[v,...last].slice(0,3);return v;};
for(const [x,y] of falls)put(x,y+4,FALL,10+(peaks.length&1),2);
// Every rock of the land itself keeps its place; it is as large as the ground around it allows.
for(const [x,y] of mounts){let w=inner(x,y)?360+130*rnd():220+100*rnd();while(w>130&&!(clear(x,y+16,w)&&dry(x,y+16,w*.8)))w-=10;put(x,y+16,w,w<165?9:pick(w>250&&inner(x,y)?SNOW:rnd()<.3?SNOW:ROCK),1);}
// Where nobody settles, ridges grow from them.
for(const [x,y] of [...falls,...mounts.filter(m=>inner(...m))]){
 const isFall=falls.some(f=>f[0]===x&&f[1]===y),turn=(noise(x/900,y/900)-.5)*1.6;
 for(const side of [1,-1]){let px=isFall?x+side*70:x,py=isFall?y-60:y+16,g=turn+(side<0?Math.PI:0);
  for(let k=0;k<6;k++){g+=(rnd()-.5)*.6;let w=440-k*36+100*rnd(),X,Y,ok=false;for(;w>=150&&!ok;w-=20){X=px+Math.cos(g)*w*.52;Y=py+Math.sin(g)*w*.34;ok=clear(X,Y,w)&&dry(X,Y,w)&&inner(X,Y)&&!peaks.some(q=>Math.hypot(q[0]*4-X,(q[1]*4-Y)*1.7)<(q[2]+w)*.2);}
   if(!ok)break;w+=20;put(X,Y,w,pick(w>230?[...SNOW,...SNOW,...ROCK]:ROCK),0);px=X;py=Y;
   // A second row stands behind or in front of the first one, so the ridge is wide and not a wall.
   for(const v of [-1,1]){const u=w*(v<0?.95:.6),A=X+(rnd()-.5)*w*.6,Z=Y+v*w*(v<0?.26:.17);if(rnd()<.62&&clear(A,Z,u)&&dry(A,Z,u)&&inner(A,Z)&&!peaks.some(q=>Math.hypot(q[0]*4-A,(q[1]*4-Z)*2.2)<(q[2]+u)*.17))put(A,Z,u,pick(u>230?SNOW:ROCK),0);}}}
}
peaks.sort((a,b)=>a[1]-b[1]);
const near=dense.map((r,n)=>r.map(p=>[site(p[0],p[1])-p[2],n,Math.round(p[0]/128),Math.round(p[1]/128)])).flat().sort((a,b)=>a[0]-b[0]);console.error("closest",near.slice(0,3).join(" | "));
console.error("rivers",rivers.length,"points",rivers.reduce((a,r)=>a+r.p.length,0),"bridges",bridges.length,"stone",bridges.filter(b=>b[3]>30).length,"peaks",peaks.length,"on homes",dense.flat().filter(p=>canLive(Math.floor(p[1]/CELL)*SIZE+Math.floor(p[0]/CELL))).length,"/",dense.flat().length,"lakes",pools.map(p=>Math.round(p[2])).sort((a,b)=>a-b).filter((_,i)=>i%30===0).join(),"islands",isles.length,"least room",Math.min(...dense.flat().map(p=>site(p[0],p[1])-p[2])).toFixed(0));
const json=process.argv.indexOf("--json");if(json>0)writeFileSync(process.argv[json+1],JSON.stringify({W,rivers:dense,bridges,peaks,sites,mounts,lakes:pools,bosses}));
writeFileSync(new URL("../../release/clan-empire-preview/map-relief.mjs",import.meta.url),`// Made by docs/clan-empire/relief.mjs, do not edit by hand. Lengths are in fours of the map.
// A river: does it fall from a rock, does it run into another one, then x, y and half of its width.
export const RIVERS=${JSON.stringify(rivers.map(r=>[r.fall,r.into,r.p.flat().join(" ")]))};
// x, y, direction in eighths of a turn, half of the water, then the two paths: where they end and where they bend.
export const BRIDGES=${JSON.stringify(bridges.map(b=>b.join(" ")))};
// x, y, half of the width; below zero for an island in a lake.
export const LAKES=${JSON.stringify([...pools,...isles].map(p=>[p[0]/4,p[1]/4,p[2]].map(Math.round)).flat().join(" "))};
// x, y, width, look; 1 for a rock squads go around, 2 for one with a waterfall.
export const PEAKS=${JSON.stringify(peaks.flat().join(" "))};
`);
