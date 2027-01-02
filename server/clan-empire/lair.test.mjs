import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {newLair,settleLair,lairView,cleanLair,nextCost,BUILDINGS,COSTS,WOOD_CAP,WOOD_RATE,HOUR,REST_COOLDOWN,YOUNG_REST,firstShield,CRYSTAL_MS} from "./lair/rules.mjs";
import {createLairService} from "./lair/service.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
import {validateLair,duration} from "../../release/clan-empire-preview/lair-view.mjs";
const T=1800000000000;
test("wood grows with server time, keeps unfinished logs and stops at the storehouse",()=>{
 let s=newLair(T);
 for(let i=1;i<=60;i++)s=settleLair(s,T+i*60000);
 assert.equal(s.wood,50+WOOD_RATE[0]);
 assert.equal(settleLair(s,T-HOUR).wood,s.wood);
 s=settleLair(s,T+1000*HOUR);assert.equal(s.wood,WOOD_CAP[0]);
 s=settleLair({...s,wood:0},T+1000*HOUR+1);assert.equal(s.wood,0);
});
test("a building finished offline counts only from its own completion",()=>{
 const s={...newLair(T),wood:0,build:{id:"sawmill",to:2,start:T,end:T+5*HOUR}};
 assert.equal(settleLair(s,T+5*HOUR-1).levels.sawmill,1);
 const done=settleLair(s,T+8*HOUR);
 assert.deepEqual([done.levels.sawmill,done.build,done.wood],[2,null,5*WOOD_RATE[0]+3*WOOD_RATE[1]]);
 const storeDone=settleLair({...newLair(T),build:{id:"store",to:2,start:T,end:T+100*HOUR}},T+101*HOUR);
 assert.equal(storeDone.wood,WOOD_CAP[0]+WOOD_RATE[0]);
});
test("every price fits the storehouse available at that step",()=>{
 for(const id of BUILDINGS)for(const [i,c] of COSTS[id].entries())assert.ok(c.wood<=WOOD_CAP[Math.min(i,4)],id+i);
 for(const k of ["gold","wood","ms","hero"])COSTS.den.reduce((a,c)=>{assert.ok(c[k]>a,k);return c[k];},0);
 assert.equal(COSTS.den.length,9);
});
test("damaged state is refused and the client accepts every real view",()=>{
 for(const bad of [[],{v:2},{...newLair(T),wood:-1},{...newLair(T),levels:{den:11,sawmill:1,store:1}},{...newLair(T),levels:{den:10,sawmill:6,store:1}},{...newLair(T),build:{id:"den",to:3,start:T,end:T}}])assert.throws(()=>cleanLair(bad),/invalid_lair_state/);
 assert.deepEqual(validateLair(lairView({},T,1)),{founded:false});
 for(let den=1;den<=10;den++)for(const build of [null,...(den<10?[{id:"den",to:den+1,start:T,end:T+HOUR}]:[])])validateLair(lairView({...newLair(T),levels:{den,sawmill:Math.min(den,5),store:1},build},T,100));
 assert.throws(()=>validateLair({...lairView(newLair(T),T,1),wood:-1}),/invalid_response/);
 const u={d:"д",h:"ч",m:"мин"};
 assert.deepEqual([1,3600000,5*60000+1,26*HOUR].map(n=>duration(n,u)),["1 мин","1 ч","6 мин","1 д 2 ч"]);
});
function world({gold=1000,crystals=0,xp=100000,health=10,stock={hide:50,bone:50,fang:50,ore:50}}={}){
 const w={now:T,gold,crystals,stock:{...stock},lair:null,wild:null,classic:false,state:{totalXp:xp,health,healthAt:T,energy:50,energyAt:T}};
 const tx={lockCharacter:async()=>({state:w.state,rules:DEFAULT_RULES}),serverTime:async()=>w.now,readLair:async()=>structuredClone(w.lair),saveLair:async v=>{w.lair=JSON.parse(JSON.stringify(v));},
  readStock:async()=>w.stock,readEquipmentBonuses:async()=>({strength:0,defense:0,endurance:0}),creditGold:async(_,n)=>{w.gold+=n;},gainMaterial:async(k,n)=>{w.stock[k]=(w.stock[k]??0)+n;},spendMaterial:async(k,n)=>{w.stock[k]-=n;},readWild:async()=>w.wild,saveState:async s=>{w.state=s;},
  debitCrystals:async(key,n)=>{assert.match(key,/^lair:/);if(w.crystals<n)throw Error("insufficient_crystals");w.crystals-=n;},
  debitGold:async(key,n)=>{assert.match(key,/^lair:/);if(w.gold<n)throw Error("insufficient_gold");w.gold-=n;}};
 const act=createLairService({random:()=>w.roll??0,verifySession:async()=>({provider:"telegram",subject:"7"}),store:{transaction:(_,fn)=>fn(tx)},classicActive:async()=>w.classic});
 w.act=(command,requestId=randomUUID())=>act({proof:"p",command,requestId});
 return w;
}
test("founding is free and a second device keeps the same lair",async()=>{
 const w=world();
 await assert.rejects(w.act("build:den:2"),/lair_unavailable/);
 await w.act("found");const first=structuredClone(w.lair);w.now+=HOUR;
 assert.equal((await w.act("found")).founded,true);assert.deepEqual(w.lair,first);assert.equal(w.gold,1000);
});
test("an upgrade is paid once however often it is sent",async()=>{
 const w=world(),id=randomUUID(),price=COSTS.den[0];
 await w.act("found");
 const paid=await w.act("build:den:2",id);
 assert.deepEqual(await w.act("build:den:2",id),paid);
 await assert.rejects(w.act("rest",id),/request_conflict/);
 await assert.rejects(w.act("build:den:2"),/lair_unavailable/);
 await assert.rejects(w.act("build:store:2"),/lair_unavailable/);
 assert.deepEqual([w.gold,w.stock.hide,w.lair.wood],[1000-price.gold,50-price.materials.hide,50-price.wood]);
 w.now+=price.ms;
 await assert.rejects(w.act("build:den:2"),/lair_unavailable/);
 w.lair.wood=100;await w.act("build:sawmill:2");
 assert.equal(w.lair.levels.den,2);assert.equal(w.gold,1000-price.gold-COSTS.sawmill[0].gold);
});
test("missing gold, wood, materials, hero level or den level change nothing",async()=>{
 for(const [options,command,error] of [[{gold:99},"build:den:2","insufficient_gold"],[{stock:{}},"build:den:2","insufficient_materials"],[{xp:0},"build:den:2","lair_unavailable"],[{},"build:store:2","lair_unavailable"],[{},"build:den:3","lair_unavailable"]]){
  const w=world(options);await w.act("found");const before=JSON.stringify([w.lair,w.gold,w.stock]);
  await assert.rejects(w.act(command),new RegExp(error));assert.equal(JSON.stringify([w.lair,w.gold,w.stock]),before);
 }
 for(const command of ["build:den:1","build:den:11","build:den:06","build:sawmill:6","build:store:10","build:tower:2","rest:1","build:den:2:3",""])await assert.rejects(world().act(command),/invalid_request/);
});
test("crystals finish exactly the named construction, once, and cost less as it nears the end",async()=>{
 const w=world({crystals:3,gold:5000}),id=randomUUID();await w.act("found");
 await assert.rejects(w.act("speed:den:2"),/lair_unavailable/);
 w.lair.levels.den=3;w.lair.levels.store=3;w.lair.wood=600;await w.act("build:den:4");
 const end=w.lair.build.end;
 await assert.rejects(w.act("speed:den:4"),/insufficient_crystals/);assert.equal(w.lair.build.end,end);assert.equal(w.crystals,3);
 for(const bad of ["speed:den:5","speed:store:4"])await assert.rejects(w.act(bad),/lair_unavailable/);
 for(const bad of ["speed:den","speed:den:1","speed:cave:2"])await assert.rejects(w.act(bad),/invalid_request/);
 w.now=end-CRYSTAL_MS-1;const paid=await w.act("speed:den:4",id);
 assert.deepEqual(paid,{command:"speed:den:4",end:w.now,crystals:2});
 assert.deepEqual(await w.act("speed:den:4",id),paid);assert.equal(w.crystals,1);
 assert.deepEqual([w.lair.levels.den,w.lair.build],[4,null]);
 await assert.rejects(w.act("speed:den:4"),/lair_unavailable/);assert.equal(w.crystals,1);
});
test("the den climbs to the fortress at ten while the other buildings stop at five",async()=>{
 const w=world({gold:1e6,xp:2e6,stock:{hide:999,bone:999,fang:999,ore:999,essence:999}});await w.act("found");
 w.lair.levels={den:5,sawmill:5,store:5};
 for(let to=6;to<=10;to++){w.lair.wood=2500;const before=w.gold;await w.act("build:den:"+to);assert.equal(before-w.gold,COSTS.den[to-2].gold);w.now+=COSTS.den[to-2].ms;}
 const view=validateLair(lairView(w.lair,w.now,100));
 assert.deepEqual([view.buildings[0].level,view.buildings[0].block,view.buildings[1].block],[10,"max","max"]);
 await assert.rejects(w.act("build:den:11"),/invalid_request/);
 const low=world({gold:1e6,xp:30000});await low.act("found");low.lair.levels={den:5,sawmill:5,store:5};low.lair.wood=2500;
 await assert.rejects(low.act("build:den:6"),/lair_unavailable/);
});
test("rest heals once per cooldown and never during a hunt",async()=>{
 const w=world();await w.act("found");
 w.wild={run:{}};await assert.rejects(w.act("rest"),/lair_unavailable/);w.wild=null;
 w.classic=true;await assert.rejects(w.act("rest"),/lair_unavailable/);w.classic=false;
 w.state={...w.state,energy:50,energyAt:w.now};const {healed,energy}=await w.act("rest");
 assert.ok(healed>0);assert.equal(w.state.health,10+healed);assert.equal(energy,20);assert.equal(w.state.energy,70);
 await assert.rejects(w.act("rest"),/lair_unavailable/);
 w.now+=REST_COOLDOWN;w.state={...w.state,health:0,healthAt:w.now};await w.act("rest");
 w.now+=REST_COOLDOWN+1000*HOUR;await assert.rejects(w.act("rest"),/already_full/);
 // A healthy but tired wolf may rest; energy never passes its maximum.
 w.state={...w.state,energy:91,energyAt:w.now};assert.deepEqual((({healed,energy})=>[healed,energy])(await w.act("rest")),[0,9]);
 assert.equal(w.state.energy,100);assert.equal(w.state.energyAt,w.now);
});

test("a thing goes under lock and back, and the lock survives other commands",async()=>{
 const w=world(),n=k=>k.toString(16).padStart(8,"0");
 await assert.rejects(w.act("lock:0000000a:on"),/lair_unavailable/);
 await w.act("found");
 assert.deepEqual(await w.act("lock:0000000a:on"),{command:"lock:0000000a:on",lock:"0000000a",on:true});
 await w.act("lock:0000000a:on");await w.act("lock:0000000b:on");
 assert.deepEqual(validateLair(lairView(cleanLair(w.lair),T,1)).locks,["0000000a","0000000b"]);
 await w.act("lock:0000000a:off");assert.equal(w.lair.locks,"0000000b");
 await w.act("lock:0000000b:off");assert.equal(w.lair.locks,undefined);
 for(let i=0;i<29;i++)await w.act("lock:"+n(i)+":on");
 await assert.rejects(w.act("lock:"+n(99)+":on"),/lair_unavailable/);assert.equal(w.lair.locks.length,232);
 for(const bad of ["lock:","lock:0000000a","lock:0000000A:on","lock:0000000a:yes","lock:0000000a:on:1","lock:abc:on"])await assert.rejects(w.act(bad),/invalid_request/);
 for(const bad of ["","0000000","0000000g",["0000000a"],"0".repeat(240)])assert.throws(()=>cleanLair({...newLair(T),locks:bad}),/invalid_lair_state/);
});

test("until the lair may be raided the wolf rests twice as often",async()=>{
 for(const [den,pause] of [[1,YOUNG_REST],[2,YOUNG_REST],[3,REST_COOLDOWN],[10,REST_COOLDOWN]]){
  const w=world();await w.act("found");w.lair.levels.den=den;await w.act("rest");assert.equal(w.lair.restAt,w.now+pause);
  w.now+=pause-1;w.state={...w.state,health:0,healthAt:w.now};await assert.rejects(w.act("rest"),/lair_unavailable/);w.now++;await w.act("rest");
 }
 assert.equal(YOUNG_REST,3*HOUR);
});
test("the first lair of level three is under a shield for two days, once",async()=>{
 const start=async map=>{const w=world({gold:9000,crystals:9});await w.act("found");w.lair.levels={den:2,sawmill:2,store:2};w.lair.wood=250;if(map)w.lair.map=map;return w;},home={home:15,moved:false,day:null,used:[]};
 const w=await start(home),{end}=await w.act("build:den:3");assert.equal(w.lair.map.shield,end+48*HOUR);assert.equal(cleanLair(w.lair).map.shield,end+48*HOUR);
 // Finished for crystals, the lair keeps at least two days; the next level brings nothing.
 await w.act("speed:den:3");assert.equal(w.lair.levels.den,3);assert.ok(w.lair.map.shield>=w.now+48*HOUR);
 w.lair.map.shield=0;w.lair.levels.store=3;w.lair.wood=600;w.state.totalXp=100000;await w.act("build:den:4");assert.equal(w.lair.map.shield,0);
 // A longer shield is never shortened, other buildings give none, and a lair without a place waits for it.
 const long=await start({...home,shield:T+100*HOUR});await long.act("build:den:3");assert.equal(long.lair.map.shield,T+100*HOUR);
 const other=await start(home);await other.act("build:barracks:1");assert.equal(other.lair.map.shield,undefined);
 const lone=await start();const done=(await lone.act("build:den:3")).end;assert.equal(lone.lair.map??null,null);assert.equal(firstShield(lone.lair),done+48*HOUR);
 assert.equal(firstShield(settleLair(lone.lair,done)),done+48*HOUR);assert.equal(firstShield(newLair(T)),0);
});
