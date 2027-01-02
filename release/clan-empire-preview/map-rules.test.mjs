import test from "node:test";
import assert from "node:assert/strict";
import {SECTORS,SIZE,blockOf,canLive,fitHome,groundOf,pickHome,zone} from "./map-world.mjs";
import {natureOf} from "./map-ground.mjs";
import {trail} from "./map-land.mjs";
import {depthAt,waters} from "./map-water.mjs";
import {peaks} from "./map-peaks.mjs";
import {onCourt} from "./map-palace.mjs";
import {movePick} from "./map-view.mjs";
import {homeClash,natureClash,placeClash} from "./map-rules.mjs";
const sectors=[...Array(SECTORS).keys()],cellAt=(x,y)=>Math.floor(y/128)*SIZE+Math.floor(x/128);
test("the control of the land: no loot in water, on a road, a bridge, a mountain or the square of the palace",()=>{
 const tight=[];for(const s of sectors)for(const c of groundOf(s).sites.flat()){
  if(placeClash(c,onCourt))tight.push(c);
  assert.equal(placeClash(c,onCourt,.55),"",c+" "+placeClash(c,onCourt,.55));
 }
 // Near the palace there is little room: a few stand a little nearer to a road or a rock than they should.
 assert.ok(tight.length<=10&&tight.every(c=>zone(c)!=="green"),tight.join());
});
test("the control of the land: no stone and no tree on a road, no stone in the water",()=>{
 let n=0;for(const s of sectors)for(const o of natureOf(s))if(o.k!=="mount"&&o.k!=="lake"){n++;assert.equal(natureClash(o),"",o.k+" "+o.x+" "+o.y);}
 assert.ok(n>20000,String(n));
});
test("a road ends before a mountain",()=>{for(const p of peaks)for(const d of [-.3,0,.3])assert.equal(trail(p.x+d*p.w,p.y-p.w*.1),0);});
test("the rules know water, bridges and roads under a lair",()=>{
 const b=waters().bridges[0];assert.equal(homeClash(cellAt(b.x,b.y)),"bridge");
 const why={};let all=0;for(let c=0;c<SIZE*SIZE;c++)if(canLive(c)){all++;const w=homeClash(c)||"free";why[w]=(why[w]??0)+1;}
 assert.ok(why.free/all>.7&&why.water>500&&why.road>500&&why.bridge>50,JSON.stringify(why));
 assert.ok(depthAt(b.x,b.y)>0);
});
test("nobody is settled and nobody may move onto bad ground, and the page says so",()=>{
 let x=7;const r=()=>(x=x*48271%2147483647)/2147483647,homes=[];
 while(homes.length<700){const h=pickHome(homes,r,c=>homeClash(c)?1:0);assert.notEqual(h,null);assert.equal(homeClash(h),"");homes.push(h);}
 const o={holder:false,choosing:true,first:true,tied:false};let bad=0;
 for(let c=0;c<SIZE*SIZE;c+=7)if(canLive(c)){const p=movePick(c,[],o);if(p.free)assert.equal(homeClash(p.cell),"");else{bad++;assert.ok(p.bad);}}
 assert.ok(bad>100);
 // Where the cell itself is bad, a good square beside it is offered first.
 const near=[...Array(SIZE*SIZE).keys()].find(c=>canLive(c)&&homeClash(c)&&fitHome(c,[],false,n=>!homeClash(n))!==null);
 assert.ok(blockOf(fitHome(near,[],false,n=>!homeClash(n))).cells.includes(near));
});
