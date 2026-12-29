import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {fitModel,readModel} from "./map-palace.mjs";
import {bossAt,palace,route,size,wallsOf,WORLD,CELL,heart,middle} from "./map-ground.mjs";
import {BOSS_SPOTS,PALACE,SIZE,pickHome,placesAt} from "./map-world.mjs";
const file=await readFile(new URL("./assets/map/palace.glb",import.meta.url)),model=readModel(file.buffer.slice(file.byteOffset,file.byteOffset+file.length));
test("the model is whole: every triangle and material, its bounding box and its highest point",()=>{
 assert.equal(model.parts.reduce((n,p)=>n+p.count/3,0),78484);assert.equal(model.parts.length,10);
 [[-71,-1,-20],[71,43.34,68]].forEach((want,i)=>model.box[i?"max":"min"].forEach((v,k)=>assert.ok(Math.abs(v-want[k])<.01)));
 assert.ok(Math.abs(model.tip[1]-43.34)<.01&&Math.abs(model.tip[0])<.1);assert.throws(()=>readModel(new ArrayBuffer(64)),/bad_model/);
});
test("the palace fills its cells with one scale for all sides and is the largest thing on the map",()=>{
 const f=fitModel(model,PALACE.wide*CELL,PALACE.deep*CELL);assert.ok(PALACE.wide>=4&&PALACE.deep>=4);
 assert.ok(Math.abs(f.width-PALACE.wide*CELL)<1&&f.depth<=PALACE.deep*CELL);assert.ok(Math.abs(f.width/f.depth-142/88)<.001);
 assert.ok(f.width>size.boss*2&&size.boss>size.den3&&size.den3>size.den0);assert.equal(palace.x,WORLD/2);
 assert.deepEqual([0,1,2,3,4].map(n=>bossAt(n).cell),[...BOSS_SPOTS,BOSS_SPOTS[0]]);
});
test("no squad walks through the palace, the boss or a lair, near or far",()=>{
 let seed=11;const random=()=>(seed=seed*48271%2147483647)/2147483647,homes=[];while(homes.length<300)homes.push(pickHome(homes,random));
 const walls=wallsOf(homes),gate=h=>{const p=heart(h);return {x:p.x,y:p.y+80};},inside=(x,y)=>walls.some(q=>Math.abs(x-q.x)<q.w-2&&Math.abs(y-q.y)<q.h-2),places=placesAt(Date.UTC(2027,0,5));
 let roads=0;const look=(r,name)=>{roads++;for(let i=1;i<r.p.length;i++)for(let k=0;k<=8;k++){const [a,b]=[r.p[i-1],r.p[i]],x=a[0]+(b[0]-a[0])*k/8,y=a[1]+(b[1]-a[1])*k/8;assert.ok(!inside(x,y),name+" "+i+"/"+r.p.length+" "+Math.round(x)+" "+Math.round(y));}};
 for(let i=0;i<24;i++){
  const h=homes[i],n=homes[(i*7+30)%300];
  look(route(gate(h),{x:palace.x,y:palace.y+165},walls),"palace");look(route(gate(h),{x:middle(BOSS_SPOTS[i%4]).x,y:middle(BOSS_SPOTS[i%4]).y+175},walls),"boss");look(route(gate(h),gate(n),walls),"raid");
  const p=[...places].sort((a,b)=>Math.hypot(a.cell%SIZE-h%SIZE,(a.cell-h)/SIZE)-Math.hypot(b.cell%SIZE-h%SIZE,(b.cell-h)/SIZE))[2];look(route(gate(h),middle(p.cell),walls),"place");
 }
 assert.equal(roads,96);
});
