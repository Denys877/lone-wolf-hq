import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {ENERGY_PRICES,GOODS,SPEED,HEALTH_PRICE,MAX_PACKS,parseBuy,restorePrices} from "./prices.mjs";
import {RECIPES} from "./crafting.mjs";
import {POTIONS} from "./potions.mjs";
import {saleGold} from "./shop-catalog.mjs";
import {createLairService} from "./lair/service.mjs";
import {HORN,HORN_DAY,DUST} from "../../release/clan-empire-preview/dust-world.mjs";
import {emptyArmy} from "./lair/army.mjs";
import {newLair,cleanLair,lairView,speedCost,WOOD_CAP} from "./lair/rules.mjs";
import {DEFAULT_RULES,progression} from "./rules.mjs";
import {validateLair} from "../../release/clan-empire-preview/lair-view.mjs";
import {resourceArt} from "../../release/clan-empire-preview/resource-art.mjs";
const T=1800000000000,rate=GOODS.gold[0]/GOODS.gold[1];
function world({crystals=500,energy=30,health=50,run=null}={}){
 const max=progression(10500,DEFAULT_RULES).stats.health;
 const w={now:T,max,crystals,gold:0,stock:{},events:[],lair:{...newLair(T),army:emptyArmy()},state:{totalXp:10500,health,healthAt:T,energy,energyAt:T}};
 const tx={lockCharacter:async()=>({state:{...w.state},rules:DEFAULT_RULES}),serverTime:async()=>w.now,readLair:async()=>structuredClone(w.lair),saveLair:async v=>{w.lair=JSON.parse(JSON.stringify(v));},
  readWild:async()=>({run}),saveState:async v=>{w.state=v;},
  debitCrystals:async(k,n)=>{if(w.crystals<n)throw Error("insufficient_crystals");w.crystals-=n;w.events.push(k);},creditGold:async(k,n)=>{w.gold+=n;w.events.push(k);},gainMaterial:async(id,n)=>{w.stock[id]=(w.stock[id]??0)+n;}};
 const act=createLairService({random:()=>0,verifySession:async()=>({provider:"telegram",subject:"7"}),store:{transaction:(_,fn)=>fn(tx)}});
 w.act=(command,requestId=randomUUID())=>act({proof:"p",command,requestId});return w;
}
test("crystals never turn into more gold through the forge, the camp or the potions",()=>{
 for(const r of RECIPES){const crystals=Object.entries(r.cost).reduce((n,[id,k])=>n+k*GOODS[id][1]/GOODS[id][0],0);assert.ok(crystals*rate>saleGold(r.id),r.id);}
 // The camp gives 40 gold and 4 for each level of the hunter for a trophy.
 assert.ok(GOODS.trophy[1]*rate>40+100*4);
 for(const id of ["health","energy"])assert.equal(restorePrices(undefined,T)[id]*rate,POTIONS[id].gold*100/POTIONS[id].percent);
});
test("only whole orders with a known thing, size and price are read",()=>{
 assert.deepEqual(parseBuy("buy:gold.5:25"),{id:"gold",n:5,price:25,amount:2500,cost:25});
 for(const bad of ["buy:gold.0:5","buy:gold.21:105","buy:gold.05:25","buy:energy.2:8","buy:crystals.1:1","buy:toString.1:1","buy:gold.1","buy:gold.1:0","buy:gold.1:5:1"," buy:gold.1:5"])assert.equal(parseBuy(bad),null,bad);
 assert.equal(parseBuy(`buy:gold.${MAX_PACKS}:100`).amount,10000);
});
test("every good is delivered once for the shown price",async()=>{
 const w=world();let left=500;
 for(const [id,[pack,price]] of Object.entries(GOODS)){
  if(id==="wood")continue;
  const key=randomUUID(),order=`buy:${id}.2:${price*2}`,r=await w.act(order,key);assert.deepEqual(await w.act(order,key),r);
  assert.deepEqual([r.bought,r.amount,r.crystals],[id,pack*2,price*2]);left-=price*2;assert.equal(w.crystals,left);
  assert.equal(id==="gold"?w.gold:w.stock[id],pack*2);
 }
 assert.equal(new Set(w.events).size,w.events.length);
 await assert.rejects(w.act("buy:gold.1:4"),/lair_unavailable/);assert.equal(w.crystals,left);
 w.crystals=4;await assert.rejects(w.act("buy:gold.1:5"),/insufficient_crystals/);assert.equal(w.gold,1000);
});
test("wood fills the storehouse and only the last pack may rise above it",async()=>{
 const w=world();w.lair.levels.store=2;w.lair.wood=60;const cap=WOOD_CAP[1];
 await assert.rejects(w.act("buy:wood.5:5"),/lair_unavailable/);assert.equal(w.crystals,500);
 await w.act("buy:wood.1:1");await w.act("buy:wood.1:1");assert.equal(w.lair.wood,260);assert.ok(w.lair.wood>=cap);
 await assert.rejects(w.act("buy:wood.1:1"),/lair_unavailable/);assert.equal(w.crystals,498);
});
test("health and energy are filled to the brim, but not in a fight and not twice",async()=>{
 const w=world();assert.equal((await w.act("buy:energy.1:4")).amount,DEFAULT_RULES.maxEnergy-30);
 assert.deepEqual([w.state.energy,w.state.health,w.crystals],[DEFAULT_RULES.maxEnergy,50,496]);
 await w.act("buy:health.1:2");assert.deepEqual([w.state.health,w.crystals],[w.max,494]);
 await assert.rejects(w.act("buy:health.1:2"),/already_full/);assert.equal(w.crystals,494);
 const busy=world({run:{}});await assert.rejects(busy.act("buy:energy.1:4"),/lair_unavailable/);assert.equal(busy.crystals,500);
});
test("every next energy of the day is dearer, the next day starts from the first price",async()=>{
 const w=world(),drain=()=>{w.state={...w.state,energy:10,energyAt:w.now};},price=()=>lairView(w.lair,w.now,15).prices.restore;
 assert.deepEqual(ENERGY_PRICES,[4,8,15,25]);
 for(const cost of [4,8,15,25,25]){
  drain();const had=w.crystals,key=randomUUID(),order="buy:energy.1:"+cost;assert.equal(price().energy,cost);
  if(cost!==4){await assert.rejects(w.act("buy:energy.1:4"),/lair_unavailable/);assert.equal(w.crystals,had);}
  await w.act(order,key);await w.act(order,key);assert.equal(w.crystals,had-cost);assert.equal(w.state.energy,DEFAULT_RULES.maxEnergy);
 }
 assert.deepEqual([price().health,price().next],[HEALTH_PRICE,25]);
 w.now+=86400000;assert.deepEqual([price().energy,price().next],[4,8]);drain();await w.act("buy:energy.1:4");assert.equal(w.lair.vigor.n,1);
 w.lair={...w.lair,vigor:{d:-1,n:0}};await assert.rejects(w.act("rest"),/invalid_lair_state/);
});
test("the page receives the prices and has a picture for every material",()=>{
 const p=validateLair(lairView({...newLair(T),army:emptyArmy()},T,15)).prices;assert.deepEqual([p.goods,p.restore],[GOODS,restorePrices(undefined,T)]);
 const node=()=>({setAttribute(){},append(){}}),doc={createElementNS:node};
 for(const id of Object.keys(GOODS))if(id!=="gold")assert.ok(resourceArt(doc,id));
});

test("moon dust never costs less than finishing at once, horns and feathers are stocked without loss",async()=>{
 for(const [id,size] of [["dustquarter","q"],["dustm","m"],["dusth","h"]])assert.equal(SPEED[id][1],speedCost({end:DUST[size]*SPEED[id][0]},0));
 assert.equal(parseBuy("buy:duste.1:15"),null);
 const w=world();await w.act("buy:dustquarter.5:5");await w.act("buy:dustm.1:1");await w.act("buy:horn.1:3");await w.act("buy:feather.20:60");
 assert.deepEqual([w.lair.dust.q,w.lair.dust.m,w.lair.haste.horn,w.lair.haste.feather,w.crystals],[5,1,1,20,431]);
 w.lair.haste.feather=98;const had=w.crystals;await assert.rejects(w.act("buy:feather.5:15"),/lair_unavailable/);assert.equal(w.crystals,had);
 assert.deepEqual(validateLair(lairView(w.lair,T,15)).haste,{horn:1,feather:98,rain:0,left:HORN_DAY});
 w.lair.haste.horn=-1;assert.throws(()=>cleanLair(w.lair),/invalid_lair_state/);
});
test("a horn takes an hour off this very expedition, three times a day",async()=>{
 const w=world(),HOUR=3600000,raid=(start,ms)=>({id:"ruins",units:{scout:3,guard:0,fang:0},start,end:start+ms,chance:50,loot:{gold:1,wood:1,materials:{}}});
 w.lair.haste={horn:9,feather:0,rain:0,d:0,n:0};w.lair.army.raid=raid(T,8*HOUR);
 const id=randomUUID(),r=await w.act("haste:horn:"+T,id);assert.deepEqual(await w.act("haste:horn:"+T,id),r);assert.equal(r.end,T+8*HOUR-HORN);assert.equal(w.lair.haste.horn,8);
 await assert.rejects(w.act("haste:horn:"+(T-1)),/lair_unavailable/);
 await w.act("haste:horn:"+T);w.lair.army.raid=raid(T,HOUR/2);assert.equal((await w.act("haste:horn:"+T)).end,T);
 await assert.rejects(w.act("haste:horn:"+T),/lair_unavailable/);
 w.lair.army.raid=raid(T,8*HOUR);assert.equal(lairView(w.lair,T,15).haste.left,0);await assert.rejects(w.act("haste:horn:"+T),/lair_unavailable/);assert.equal(w.lair.haste.horn,6);
 w.now+=86400000;w.lair.army.raid=raid(w.now,8*HOUR);await w.act("haste:horn:"+w.now);assert.equal(w.lair.haste.horn,5);
 for(const bad of ["haste:horn","haste:wing:1","haste:horn:01","haste:horn:-1"])await assert.rejects(w.act(bad),/invalid_request/,bad);
});
test("horns speed up both legs of a strike without skipping combat",async()=>{
 const w=world(),m=60000,strike={v:"11111111-1111-4111-8111-111111111111",name:"B",home:15,level:3,start:T-20*m,there:T+m,leave:T+2*m,end:T+30*m,units:{scout:3,guard:0,fang:0},attack:80,carry:1,roll:0,gold:0};
 w.lair.haste={horn:2,feather:0,rain:0,d:0,n:0};w.lair.army.strike=strike;
 await assert.rejects(w.act("haste:feather:"+strike.there),/lair_unavailable/);
 const cmd="haste:horn:raid-out:"+strike.there;
 await w.act(cmd);assert.equal(w.lair.army.strike.there,T);
 assert.equal(w.lair.army.strike.leave,T+m);
 await assert.rejects(w.act(cmd),/lair_unavailable/);
 const back="haste:horn:raid-back:"+w.lair.army.strike.end;
 await assert.rejects(w.act(back),/lair_unavailable/);
 assert.equal(w.lair.haste.horn,1);w.now=T+5*m;await w.act(back);
 assert.deepEqual([w.lair.army.strike.end,w.lair.haste.horn,w.lair.haste.feather],[w.now,0,0]);
});

test("the rain puts out this very fire once and is not spent without a fire",async()=>{
 const w=world(),until=T+1800000;await w.act("buy:rain.1:2");
 await assert.rejects(w.act("haste:rain:"+until),/lair_unavailable/);assert.equal(w.lair.haste.rain,1);
 w.lair.map={...w.lair.map??{home:15,moved:true,day:null,used:[]},fire:until};
 await assert.rejects(w.act("haste:rain:"+(until-1)),/lair_unavailable/);
 const id=randomUUID(),r=await w.act("haste:rain:"+until,id);assert.equal(r.haste,"rain");assert.deepEqual([w.lair.map.fire,w.lair.haste.rain],[0,0]);assert.deepEqual(await w.act("haste:rain:"+until,id),r);
 w.lair.haste.rain=1;w.lair.map.fire=until;w.now=until;await assert.rejects(w.act("haste:rain:"+until),/lair_unavailable/);assert.equal(w.lair.haste.rain,1);
});
test("each shop size charges per item and reduces only the selected timer",async()=>{
 for(const [suffix,dust,minutes] of [["q","dustquarter",15],["m","dustm",30],["","dusth",60]]){
  const w=world(),end=T+3*HORN,until=end-minutes*60000,horn="horn"+suffix,feather="feather"+suffix;
  const units={scout:3,guard:0,fang:0};
  w.lair.army.raid={id:"ruins",units,start:T,end,chance:50,loot:{gold:1,wood:1,materials:{}}};
  w.lair.army.hurt=[{units,from:T,until:end}];
  w.lair.build={id:"den",start:T,end,to:2};
  let balance=w.crystals;
  for(const id of [dust,horn,feather]){
   const cost=SPEED[id][1]*3;
   await w.act("buy:"+id+".3:"+cost);balance-=cost;
   assert.equal(w.crystals,balance);
  }
  await w.act("haste:"+horn+":"+T);
  await w.act("haste:"+feather+":"+end);
  await w.act("dust:den.2:"+(suffix||"h"));
  assert.deepEqual([w.lair.army.raid.end,w.lair.army.hurt[0].until,w.lair.build.end],[until,until,until]);
  assert.deepEqual([w.lair.haste[horn],w.lair.haste[feather],w.lair.dust[suffix||"h"],w.lair.haste.n],[2,2,2,1]);
 }
});
