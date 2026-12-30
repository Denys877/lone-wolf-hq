import test from "node:test";
import assert from "node:assert/strict";
import {picture} from "./map-palace.mjs";
import {through,castle,wallAt,gateway,natureOf,bossAt,palace,route,size,wallsOf,WORLD,CELL,heart,middle} from "./map-ground.mjs";
import {YARD,SECTORS,groundOf,inYard,placesIn,near,at,WAVE,BOSS_SPOTS,PALACE,SIZE,pickHome,placesAt,canLive,tooClose} from "./map-world.mjs";
const own={x0:YARD.x*CELL,y0:YARD.y*CELL,x1:(YARD.x+YARD.size)*CELL,y1:(YARD.y+YARD.size)*CELL};
test("the palace covers its cells, keeps its shape and is the largest thing on the map",()=>{
 assert.ok(PALACE.wide>=4&&PALACE.deep>=4);assert.ok(Math.abs(picture.w/picture.h-1261/933)<1e-6);assert.equal(palace.x,WORLD/2);
 assert.ok(PALACE.wide*CELL>size.boss*2&&size.boss>size.den3&&size.den3>size.den0);
 // Neighbours stand wall to wall, so a lair keeps to its own square.
 assert.ok(size.den3<=2*CELL*1.1&&size.den2<=2*CELL*1.1);
 // With its flag it stays on its own land, in the middle of it.
 assert.ok(picture.tip.y-112>own.y0&&picture.y+picture.h<own.y1&&picture.x>own.x0&&picture.x+picture.w<own.x1);assert.equal(castle.x0+castle.x1,WORLD);assert.equal((castle.x1-castle.x0)/CELL,9);
 assert.deepEqual([0,1,2,3,4].map(n=>bossAt(n).cell),[...BOSS_SPOTS,BOSS_SPOTS[0]]);
});
test("no squad walks through the palace, the boss or a lair, near or far",()=>{
 let seed=11;const random=()=>(seed=seed*48271%2147483647)/2147483647,homes=[];while(homes.length<300)homes.push(pickHome(homes,random));
 const walls=wallsOf(homes),gate=h=>{const p=heart(h);return {x:p.x,y:p.y+80};},inside=(x,y)=>walls.some(q=>Math.abs(x-q.x)<q.w-2&&Math.abs(y-q.y)<q.h-2),places=placesAt(Date.UTC(2027,0,5));
 let roads=0;const look=(r,name)=>{roads++;for(let i=1;i<r.p.length;i++)for(let k=0;k<=8;k++){const [a,b]=[r.p[i-1],r.p[i]],x=a[0]+(b[0]-a[0])*k/8,y=a[1]+(b[1]-a[1])*k/8;assert.ok(!inside(x,y),name+" "+i+"/"+r.p.length+" "+Math.round(x)+" "+Math.round(y));}};
 for(let i=0;i<24;i++){
  const h=homes[i],n=homes[(i*7+30)%300];
  {const r=route(gate(h),gateway,walls),t=through(r);look(r,"palace");assert.deepEqual(t.p.at(-1),[palace.x+4,castle.y1+4]);assert.ok(Math.abs(r.p.at(-1)[0]-palace.x)<1&&t.length>r.length&&t.d.length===t.p.length);}look(route(gate(h),{x:middle(BOSS_SPOTS[i%4]).x,y:middle(BOSS_SPOTS[i%4]).y+175},walls),"boss");look(route(gate(h),gate(n),walls),"raid");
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
test("the land of the palace is ten by ten cells and nobody settles or hunts there",()=>{
 assert.deepEqual([own.x0+own.x1,own.y0+own.y1,own.x1-own.x0],[WORLD,WORLD,10*CELL]);assert.ok(PALACE.cells.every(inYard));
 for(let s=0;s<SECTORS;s++){const g=groundOf(s),all=[...g.sites.flat(),...g.rocks.map(r=>r.cell)];assert.equal(new Set(all).size,all.length);
  for(const c of all){const {x,y}=at(c);assert.ok(x<YARD.x-1||x>YARD.x+YARD.size||y<YARD.y-1||y>YARD.y+YARD.size);assert.ok(all.every(d=>d===c||near(c,d)>1));}}
 for(const s of [27,28,35,36])for(let w=0;w<40;w++)assert.ok(placesIn(s,Date.UTC(2027,0,3)+w*WAVE,36).every(p=>!inYard(p.cell)));
});
test("woods come up to the palace, but no tree stands in it or before its gate",()=>{
 let around=0;
 for(const s of [27,28,35,36])for(const n of natureOf(s)){
  if(n.x>own.x0&&n.x<own.x1&&n.y>own.y0&&n.y<own.y1)around++;
  const low=wallAt(n.x);assert.ok(low===null||n.y<castle.y0||n.y>low+20,n.k+" "+Math.round(n.x-WORLD/2)+" "+Math.round(n.y-WORLD/2));
  assert.ok(Math.hypot(n.x-gateway.x,(n.y-gateway.y)*1.2)>200);
 }
 assert.ok(around>12,"trees "+around);
 assert.equal(wallAt(castle.x0-1),null);assert.equal(wallAt(WORLD/2),castle.y1);
});

import {createPalace,siege} from "./map-palace.mjs";
test("the map loads only the keep once and draws it at the gate",()=>{
 const files=[],calls=[],keep=createPalace({load:name=>{files.push(name);return {naturalWidth:945};}});
 const ctx={drawImage:(...args)=>calls.push(args)};
 assert.deepEqual(files,[]);
 for(const z of [.16,1.6])assert.equal(keep.draw(ctx,z,null),true);
 assert.deepEqual(files,["palace-keep"]);
 const [,x,y,w,h]=calls[0];
 assert.equal(x+w/2,palace.x);assert.equal(y+h*.99,castle.y1);
});
test("scorch marks follow a recorded battle only and fade away",()=>{
 const battle={log:[{at:10000}]};
 assert.equal(siege({log:[]},10000),0);
 assert.deepEqual([9000,10000,160000,310000,500000].map(t=>siege(battle,t)),[0,1,.5,0,0]);
});
