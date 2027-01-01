import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {ALL_BUILDINGS,newLair,cleanLair,lairView,settleLair,startBuild,buildBlock,WOOD_RATE} from "./lair/rules.mjs";
import {emptyArmy} from "./lair/army.mjs";
import {addDust,dailyDust,foundDust,hurry} from "./lair/dust.mjs";
import {createLairService} from "./lair/service.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
import {validateLair} from "../../release/clan-empire-preview/lair-view.mjs";
import {DUST,DUST_DAY,DUST_MAP,DUST_MAX,bossDust,dustText,isDustOrder} from "../../release/clan-empire-preview/dust-world.mjs";
const T=1800000000000,H=3600000,DAY=24*H,units=(scout,guard,fang)=>({scout,guard,fang});
const lair=(den=4,more={})=>({...newLair(T),wood:1000,levels:{den,sawmill:1,store:3,barracks:3},army:{...emptyArmy(),units:units(0,5,5)},...more});
function world(den=4,more){
 const w={now:T,crystals:50,lair:lair(den,more)};
 const tx={lockCharacter:async()=>({state:{totalXp:1e8,health:100,healthAt:T,energy:100,energyAt:T},rules:DEFAULT_RULES}),serverTime:async()=>w.now,readLair:async()=>structuredClone(w.lair),
  saveLair:async v=>{const s=JSON.stringify(v);assert.ok(s.length<4096);w.lair=JSON.parse(s);cleanLair(w.lair);},readEquipmentBonuses:async()=>({strength:0,defense:0,endurance:0}),
  readStock:async()=>({hide:99,bone:99,fang:99,ore:99,essence:99}),spendMaterial:async()=>{},debitGold:async()=>{},creditGold:async()=>{},gainMaterial:async()=>{},debitCrystals:async(_,n)=>{w.crystals-=n;}};
 const act=createLairService({random:()=>0,verifySession:async()=>({provider:"telegram",subject:"7"}),store:{transaction:(_,fn)=>fn(tx)}});
 w.act=(command,requestId=randomUUID())=>act({proof:"p",command,requestId});w.view=()=>validateLair(lairView(w.lair,w.now,100));return w;
}
test("the second construction opens with the den of level four, never for the same building",async()=>{
 const young=world(3);await young.act("build:sawmill:2");assert.equal(buildBlock(young.lair,"store",100),"busy");await assert.rejects(young.act("build:barracks:4"),/lair_unavailable/);
 const w=world();const a=await w.act("build:sawmill:2");await assert.rejects(w.act("build:sawmill:3"),/lair_unavailable/);
 const b=await w.act("build:barracks:4");assert.deepEqual([w.view().build.id,w.view().second.id],["sawmill","barracks"]);
 await assert.rejects(w.act("build:store:4"),/lair_unavailable/);assert.ok(w.view().buildings.every(x=>x.block==="busy"||x.block==="max"));
 w.now=a.end;assert.deepEqual([w.view().build.id,w.view().second,w.view().buildings[1].level],["barracks",undefined,2]);
 w.now=b.end;assert.deepEqual([w.view().build,w.view().army.barracks.level],[null,4]);
});
test("the den takes the first place, crystals finish either, and the order of finishing does not matter",async()=>{
 const job=(id,to,end)=>({id,to,start:T,end});
 assert.deepEqual(startBuild(lair(4,{build:job("store",4,T+H)}),job("den",5,T+DAY)),lair(4,{build:job("den",5,T+DAY),second:job("store",4,T+H)}));
 const w=world(4,{build:job("den",5,T+DAY),second:job("sawmill",2,T+H),wood:0});
 const s=settleLair(cleanLair(w.lair),T+3*H);assert.deepEqual([s.levels.sawmill,s.levels.den,s.build.id,s.second,s.wood],[2,4,"den",null,WOOD_RATE[0]+2*WOOD_RATE[1]]);
 const all=settleLair(cleanLair(w.lair),T+2*DAY);assert.deepEqual([all.levels.den,all.levels.sawmill,all.build,all.second],[5,2,null,null]);
 const r=await w.act("speed:sawmill:2");assert.equal(r.crystals,2);assert.deepEqual([w.lair.build.id,w.lair.second,w.lair.levels.sawmill],["den",null,2]);
 for(const bad of [{second:job("den",5,T+H)},{build:job("den",5,T+H),second:job("den",5,T+H)},{build:job("den",5,T+H),second:job("store",5,T+H)}])assert.throws(()=>cleanLair(lair(4,bad)),/invalid_lair_state/);
});
test("the dust of the day comes once a day and a repeated press spends one",async()=>{
 const w=world();assert.equal(w.view().dust.day,true);await w.act("dust-day");assert.deepEqual([w.view().dust.q,w.view().dust.day],[DUST_DAY,false]);
 await assert.rejects(w.act("dust-day"),/lair_unavailable/);w.now+=DAY;await w.act("dust-day");assert.equal(w.lair.dust.q,2*DUST_DAY);
 const {end}=await w.act("build:barracks:4"),id=randomUUID(),r=await w.act("dust:barracks.4:q",id);assert.deepEqual(await w.act("dust:barracks.4:q",id),r);
 assert.deepEqual([w.lair.build.end,w.lair.dust.q],[end-DUST.q,3]);
 for(const bad of ["dust:barracks.4:h","dust:barracks.3:q","dust:den.5:q","dust:train:q"])await assert.rejects(w.act(bad),/lair_unavailable/,bad);assert.equal(w.lair.dust.q,3);
 for(const bad of ["dust:heal:q","dust:barracks.4","dust:barracks.4:x","dust:heal.1:q","dust-day:1","dust:train:q:q"]){assert.equal(isDustOrder(bad),false);await assert.rejects(w.act(bad),/invalid_request/,bad);}
});
test("dust hurries training and feathers heal everybody in the infirmary; a finished work never goes into the past",async()=>{
 const w=world(4,{dust:{q:9,h:9,e:9,day:0,d:0,n:0}});w.lair.army.hurt=[{units:units(0,1,0),from:T,until:T+H/2},{units:units(0,2,0),until:T+3*H}];
 w.lair.haste={horn:3,feather:2,rain:0,d:Math.floor(T/DAY),n:3};
 const cmd="haste:feather:"+(T+3*H),id=randomUUID(),first=await w.act(cmd,id);
 assert.deepEqual(await w.act(cmd,id),first);
 await assert.rejects(w.act(cmd),/lair_unavailable/);
 assert.deepEqual([first.end,w.lair.haste.feather,w.lair.haste.horn,w.lair.dust.h],[T+2*H,1,3,81]);
 assert.deepEqual([w.lair.army.units.guard,w.lair.army.hurt.map(h=>h.until)],[6,[T+2*H]]);
 await w.act("train:guard:5");const r=await w.act("dust:train:h");assert.deepEqual([r.end,w.lair.army.train,w.lair.army.units.guard],[T,null,11]);
 await w.act("build:barracks:4");for(let i=0;i<24;i++)await w.act("dust:barracks.4:h");assert.deepEqual([w.lair.levels.barracks,w.lair.build,w.lair.dust.h,w.lair.dust.e],[4,null,56,undefined]);
 assert.ok(validateLair(lairView(cleanLair(w.lair),w.now,100)));
});
test("the map gives dust from level three, a little a day; the boss more for a better result",()=>{
 let s=lair();assert.equal(foundDust(s,2,T).gain,null);let sum=0;for(let i=0;i<9;i++){const f=foundDust(s,4,T);s=f.state;sum+=f.gain?.q??0;}assert.equal(sum,DUST_MAP);assert.equal(foundDust(s,3,T+DAY).gain.q,1);
 assert.equal(addDust(s,{q:500}).dust.q,DUST_MAX);assert.equal(dailyDust(dailyDust(s,T),T),null);assert.equal(hurry(s,"heal","q",T),null);
 for(let i=0;i<=5;i++)assert.ok(Object.keys(bossDust(i)).length);assert.match(dustText({q:1,h:2},{h:"ч",m:"мин"}),/15 мин ×1.*1 ч ×2/);
 for(const bad of [{},{q:1,h:0,e:0},{q:-1,h:0,e:0,day:0,d:0,n:0},{q:100,h:0,e:0,day:0,d:0,n:0}])assert.throws(()=>cleanLair(lair(4,{dust:bad})),/invalid_lair_state/);
});
test("moon dust targets every building in either slot without touching the other timer",async()=>{
 for(const id of ALL_BUILDINGS)for(const slot of ["build","second"]){
  const w=world(4,{dust:{q:1,h:0,e:0,day:0,d:0,n:0}}),other=slot==="build"?"second":"build";
  const job=name=>({id:name,to:(w.lair.levels[name]??0)+1,start:T,end:T+H});
  w.lair[slot]=job(id);w.lair[other]=job(id==="store"?"sawmill":"store");
  await w.act("dust:"+id+"."+w.lair[slot].to+":q");
  assert.deepEqual([w.lair[slot].end,w.lair[other].end,w.lair.dust.q],[T+H-DUST.q,T+H,0],id+" "+slot);
 }
});
test("retired dust becomes hours once, even above the purchase cap",async()=>{
 const w=world(4,{dust:{q:4,h:98,e:2,day:0,d:0,n:0}});
 assert.equal(w.view().dust.h,114);assert.equal(w.view().dust.e,undefined);
 await assert.rejects(w.act("dust:train:e"),/invalid_request/);
 await w.act("dust-day");assert.equal(w.lair.dust.h,114);
 assert.equal(cleanLair(w.lair).dust.h,114);
 assert.equal(hurry(w.lair,"train","e",T),null);
});
