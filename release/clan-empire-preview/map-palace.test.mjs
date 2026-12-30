import test from "node:test";
import assert from "node:assert/strict";
import {picture} from "./map-palace.mjs";
import {FENCE,through,yard,gateway,natureOf,bossAt,palace,route,size,wallsOf,WORLD,CELL,heart,middle} from "./map-ground.mjs";
import {YARD,SECTORS,groundOf,inYard,placesIn,near,at,WAVE,BOSS_SPOTS,PALACE,SIZE,pickHome,placesAt,canLive,tooClose} from "./map-world.mjs";
test("the palace covers its cells, keeps its shape and is the largest thing on the map",()=>{
 assert.ok(PALACE.wide>=4&&PALACE.deep>=4);assert.ok(Math.abs(picture.w/picture.h-1424/1298)<1e-6);assert.equal(palace.x,WORLD/2);
 assert.ok(PALACE.wide*CELL>size.boss*2&&size.boss>size.den3&&size.den3>size.den0);
 // Neighbours stand wall to wall, so a lair keeps to its own square.
 assert.ok(size.den3<=2*CELL*1.1&&size.den2<=2*CELL*1.1);
 // With its flag it stays inside the yard.
 assert.ok(palace.y+picture.tip.y-112>yard.y0&&palace.y+picture.y+picture.h<yard.y1&&palace.x+picture.x>yard.x0&&palace.x+picture.x+picture.w<yard.x1);
 assert.deepEqual([0,1,2,3,4].map(n=>bossAt(n).cell),[...BOSS_SPOTS,BOSS_SPOTS[0]]);
});
test("no squad walks through the palace, the boss or a lair, near or far",()=>{
 let seed=11;const random=()=>(seed=seed*48271%2147483647)/2147483647,homes=[];while(homes.length<300)homes.push(pickHome(homes,random));
 const walls=wallsOf(homes),gate=h=>{const p=heart(h);return {x:p.x,y:p.y+80};},inside=(x,y)=>walls.some(q=>Math.abs(x-q.x)<q.w-2&&Math.abs(y-q.y)<q.h-2),places=placesAt(Date.UTC(2027,0,5));
 let roads=0;const look=(r,name)=>{roads++;for(let i=1;i<r.p.length;i++)for(let k=0;k<=8;k++){const [a,b]=[r.p[i-1],r.p[i]],x=a[0]+(b[0]-a[0])*k/8,y=a[1]+(b[1]-a[1])*k/8;assert.ok(!inside(x,y),name+" "+i+"/"+r.p.length+" "+Math.round(x)+" "+Math.round(y));}};
 for(let i=0;i<24;i++){
  const h=homes[i],n=homes[(i*7+30)%300];
  {const r=route(gate(h),gateway,walls),t=through(r);look(r,"palace");assert.deepEqual(t.p.at(-1),[palace.x-46,palace.y+330]);assert.ok(Math.abs(r.p.at(-1)[0]-palace.x)<1&&t.length>r.length&&t.d.length===t.p.length);}look(route(gate(h),{x:middle(BOSS_SPOTS[i%4]).x,y:middle(BOSS_SPOTS[i%4]).y+175},walls),"boss");look(route(gate(h),gate(n),walls),"raid");
  const p=[...places].sort((a,b)=>Math.hypot(a.cell%SIZE-h%SIZE,(a.cell-h)/SIZE)-Math.hypot(b.cell%SIZE-h%SIZE,(b.cell-h)/SIZE))[2];look(route(gate(h),middle(p.cell),walls),"place");
 }
 assert.equal(roads,96);
});
test("squads leave a crowd of lairs along the seams between them",()=>{
 const homes=[];for(let c=3*SIZE+3;homes.length<200;c++){if(c%SIZE>40){c+=SIZE-38;continue;}if(canLive(c)&&!tooClose(c,homes))homes.push(c);}
 const walls=wallsOf(homes),gate=h=>{const p=heart(h);return {x:p.x,y:p.y+80};};let deepest=0,all=0,bad=0;
 for(let i=0;i<60;i++){
  const r=route(gate(homes[i*3]),i%2?gateway:gate(homes[(i*41+90)%200]),walls);
  for(const [x,y] of r.p){all++;const d=Math.max(...walls.map(q=>Math.min(q.w-Math.abs(x-q.x),q.h-Math.abs(y-q.y))));deepest=Math.max(deepest,d);if(d>40)bad++;}
 }
 assert.ok(bad/all<.01,bad+" of "+all+", deepest "+Math.round(deepest));
});
test("the yard is ten by ten cells around the palace and nothing stands in it or at its fence",()=>{
 assert.deepEqual([yard.x0+yard.x1,yard.y0+yard.y1,yard.x1-yard.x0,yard.y1-yard.y0],[WORLD,WORLD,10*CELL,10*CELL]);assert.ok(PALACE.cells.every(inYard));
 for(let s=0;s<SECTORS;s++){const g=groundOf(s),all=[...g.sites.flat(),...g.rocks.map(r=>r.cell)];assert.equal(new Set(all).size,all.length);
  for(const c of all){const {x,y}=at(c);assert.ok(x<YARD.x-1||x>YARD.x+YARD.size||y<YARD.y-1||y>YARD.y+YARD.size);assert.ok(all.every(d=>d===c||near(c,d)>1));}}
 for(const s of [27,28,35,36]){for(const n of natureOf(s))assert.ok(n.x<yard.x0||n.x>yard.x1||n.y<yard.y0||n.y>yard.y1,n.k);for(let w=0;w<40;w++)assert.ok(placesIn(s,Date.UTC(2027,0,3)+w*WAVE,36).every(p=>!inYard(p.cell)));}
});
test("the fence is closed on every side but the gate",()=>{
 const gap=(list,from,to)=>{let x=from;for(const [a,b] of list.sort((p,q)=>p[0]-q[0])){assert.ok(a<=x+.01);x=Math.max(x,b);}assert.ok(x>=to-.01);},rows=y=>FENCE.filter(q=>q.k==="rail"&&q.y===y).map(q=>[q.x-q.w/2,q.x+q.w/2]);
 gap(rows(yard.y0),yard.x0,yard.x1);for(const x of [yard.x0,yard.x1])gap(FENCE.filter(q=>q.k==="side"&&q.x===x).map(q=>[q.y-CELL/2,q.y+CELL/2]),yard.y0,yard.y1);
 gap(rows(yard.y1).filter(r=>r[1]<WORLD/2),yard.x0,WORLD/2-96);gap(rows(yard.y1).filter(r=>r[0]>WORLD/2),WORLD/2+96,yard.x1);
 assert.equal(FENCE.filter(q=>q.k==="gate").length,1);assert.deepEqual(FENCE.filter(q=>q.k==="pier").map(q=>q.x),[WORLD/2-96,WORLD/2+96]);
});
