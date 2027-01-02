import test from "node:test";
import {PRICES,MOVE_CALM,GOODS,SPEED,restorePrices} from "./prices.mjs";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {newLair,lairView,cleanLair,WOOD_CAP} from "./lair/rules.mjs";
import {emptyArmy,total} from "./lair/army.mjs";
import {newHome,createMapService} from "./lair/map.mjs";
import {applyStrikes,defenders,threatsOf,woodAtRisk} from "./lair/strikes.mjs";
import {districtRows,districtTx,freeCells,memoryOf} from "./district-fixture.mjs";
import {createLairService} from "./lair/service.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
import {TRAPS_PER,WALL_GUARD,caught,isTrapOrder,raidForce,trapCost} from "../../release/clan-empire-preview/wall-world.mjs";
import {COSTS,settleLair} from "./lair/rules.mjs";
import {isDustOrder} from "../../release/clan-empire-preview/dust-world.mjs";
import {validateLair} from "../../release/clan-empire-preview/lair-view.mjs";
import {fallen,strikeHurt,DAILY,STRIKE,strikeWalk,strikeBlock,stronger,homeDefense,exposedWood,tooClose} from "../../release/clan-empire-preview/map-world.mjs";
const T=1800000000000,HOUR=3600000,cells=freeCells();
const warriors=u=>({...emptyArmy(),units:{scout:0,guard:0,fang:0,...u}});
// Players on one shared map; every row is read exactly as the SQL does.
function world(...setups){
 const w={now:T,roll:.5,players:[]};
 w.players=setups.map((x,i)=>({key:randomUUID(),name:"P"+i,gold:1000,energy:100,stock:{},
  lair:JSON.parse(JSON.stringify({...newLair(T),levels:{den:x.den??5,sawmill:1,store:5,barracks:5},wood:x.wood??0,army:warriors(x.units),map:newHome(cells[i])}))}));
 const strikesOn=key=>w.players.filter(o=>o.lair?.army?.strike?.v===key).map(o=>({name:o.name,strike:structuredClone(o.lair.army.strike)}));
 w.players.forEach(p=>{
  const save=(o,v)=>{assert.ok(Buffer.byteLength(JSON.stringify(v))<3900);o.lair=JSON.parse(JSON.stringify(v));};
  const tx={lockCharacter:async()=>({state:{totalXp:0,health:100,healthAt:T,energy:p.energy,energyAt:w.now},rules:DEFAULT_RULES}),serverTime:async()=>w.now,
   readLair:async()=>structuredClone(p.lair),saveLair:async v=>save(p,v),saveState:async s=>{p.energy=s.energy;},readEquipmentBonuses:async()=>({strength:0,defense:0,endurance:0}),
   raidDebit:async(key,at,safe,limit)=>{
    const target=w.players.find(r=>r.key===key);
    const gold=Math.min(limit,Math.floor(Math.max(0,target.gold-safe)*3/10));
    target.gold-=gold;return gold;
   },creditGold:async(k,g)=>{p.gold+=g;},debitGold:async(k,g)=>{if(p.gold<g)throw Error("insufficient_gold");p.gold-=g;},readStock:async()=>({...p.stock}),spendMaterial:async(k,n)=>{p.stock[k]-=n;},gainMaterial:async()=>{},
   debitCrystals:async(k,n)=>{assert.match(k,/^move:/);if((p.crystals??0)<n)throw Error("insufficient_crystals");p.crystals-=n;},
   ...districtTx(w,p),readStrikes:async()=>strikesOn(p.key),
   lockRival:async key=>{const o=w.players.find(q=>q.key===key);return {state:structuredClone(o?.lair??null),strikes:strikesOn(key)};},
   saveRival:async(key,v)=>{const o=w.players.find(q=>q.key===key),k=p.lair.army.strike;assert.ok(k.v===key&&k.there<=w.now);save(o,v);}};
  const act=createLairService({random:()=>w.roll,verifySession:async()=>({provider:"telegram",subject:"7"}),store:{transaction:async(_,fn)=>{
   // SQL rolls back raid debits too if the requested action is rejected.
   const before=w.players.map(q=>q.gold);
   try{return await fn(p.old?{...tx,readStrikes:undefined,lockRival:undefined}:tx);}
   catch(error){w.players.forEach((q,i)=>{q.gold=before[i];});throw error;}
  }}});
  p.act=(command,requestId=randomUUID())=>act({proof:"p",command,requestId});
  p.view=()=>{const rows=strikesOn(p.key);return validateLair(lairView(applyStrikes(cleanLair(p.lair),rows,w.now),w.now,1,undefined,undefined,{map:true,threats:threatsOf(rows,w.now)}));};
 });
 return w;
}
const hit=(b,units)=>`strike:${b.lair.map.home}:${units}`;
test("a raid is counted once, whoever looks first, and both sides get the same report",async()=>{
 for(const first of ["victim","raider"]){
  const w=world({units:{fang:40}},{wood:2000,units:{guard:10}}),[a,b]=w.players,id=randomUUID();
  const sent=await a.act(hit(b,"0.0.40"),id);assert.deepEqual(await a.act(hit(b,"0.0.40"),id),sent);assert.equal(a.energy,80);
  const k=a.lair.army.strike;assert.equal(k.there-k.start,strikeWalk(a.lair.map.home,b.lair.map.home));assert.ok(k.there-k.start>=STRIKE.muster);
  assert.deepEqual(b.view().map.threats,[{name:"P0",there:k.there}]);
  w.now=k.there;const risk=woodAtRisk(cleanLair(b.lair));
  if(first==="victim"){await b.act("train:guard:1").catch(()=>{});await assert.rejects(b.act("collect"));}
  const early=b.view();assert.deepEqual([early.map.log[0].won,early.map.threats.length],[true,0]);
  w.now=k.end;const gold=a.gold,back=await a.act("regroup");
  assert.equal(back.won,true);assert.equal(back.loot.wood,Math.min(risk,80));assert.equal(a.gold-gold,80);assert.equal(back.name,"P1");
  await assert.rejects(a.act("regroup"),/lair_unavailable/);
  const log=b.view().map.log;assert.equal(log.length,1);assert.deepEqual([log[0].wood,log[0].in,log[0].hurt],[back.loot.wood,true,3]);
  assert.equal(total(b.lair.army.units)+b.lair.army.hurt.reduce((n,h)=>n+total(h.units),0),10);
  assert.deepEqual([back.wounded,back.dead],[5,1]);assert.equal(total(a.lair.army.units)+back.wounded+back.dead,40);assert.equal(a.view().map.log[0].dead,1);assert.equal(b.view().map.log[0].dead,undefined);assert.equal(b.lair.map.struck,k.there);
  assert.deepEqual([a.lair.map.log[0].in,a.lair.map.log[0].wood],[false,back.loot.wood]);
 }
});
test("wood neither appears nor disappears between two lairs",async()=>{
 const w=world({units:{fang:60}},{wood:2500}),[a,b]=w.players;a.lair.wood=b.lair.wood=2500;
 await a.act(hit(b,"0.0.60"));w.now=a.lair.army.strike.end;
 const {loot}=await a.act("regroup");assert.equal(loot.wood,128);
 assert.equal(a.lair.wood,2628);assert.equal(b.lair.map.log[0].wood,128);assert.ok(b.lair.wood<=2500&&b.lair.wood>=2372);
});
test("warriors who stayed home beat off a weak raid and nothing is taken",async()=>{
 const w=world({units:{scout:5}},{wood:2500,units:{guard:60}}),[a,b]=w.players;
 await a.act(hit(b,"5.0.0"));w.now=a.lair.army.strike.end;
 const back=await a.act("regroup");assert.deepEqual([back.won,back.loot.gold,back.loot.wood,back.wounded,back.dead],[false,0,0,1,1]);
 assert.deepEqual([b.lair.map.log[0].won,b.lair.map.log[0].wood],[false,0]);assert.ok(b.view().map.shield>w.now);
});
test("newcomers, weak, shielded and already threatened lairs are left alone",async()=>{
 const w=world({den:6,units:{fang:20}},{den:2},{den:3},{den:4},{den:6,units:{fang:20}}),[a,young,weak,fair,c]=w.players;
 for(const o of [young,weak])await assert.rejects(a.act(hit(o,"0.0.5")),/lair_unavailable/);
 for(const o of [young,weak])await assert.rejects(a.act("spy:"+o.lair.map.home),/lair_unavailable/);
 await assert.rejects(young.act(hit(a,"0.0.0")),/lair_unavailable/);
 await a.act(hit(fair,"0.0.5"));await assert.rejects(c.act(hit(fair,"0.0.5")),/lair_unavailable/);
 // The shield starts on arrival, before anybody has counted the battle.
 w.now=a.lair.army.strike.there;await assert.rejects(c.act(hit(fair,"0.0.5")),/lair_unavailable/);
 const safe=w.now+STRIKE.shield;await a.act("found");w.now=a.lair.army.strike.end;await a.act("regroup");
 w.now=safe-1;await assert.rejects(c.act(hit(fair,"0.0.5")),/lair_unavailable/);
 w.now=safe;await c.act(hit(fair,"0.0.5"));
});
test("going to war gives up the own shield, and a second raid must wait for the first",async()=>{
 const w=world({units:{fang:20}},{units:{fang:20}},{}),[a,b,c]=w.players;
 b.lair.map.shield=T+STRIKE.shield;await assert.rejects(a.act(hit(b,"0.0.5")),/lair_unavailable/);
 await b.act(hit(c,"0.0.5"));assert.equal(b.lair.map.shield,0);await assert.rejects(b.act(hit(a,"0.0.5")),/lair_unavailable/);
 await a.act(hit(b,"0.0.5"));
 // Nobody runs away from an attack or while their squad is out.
 for(const x of [a,b])await assert.rejects(x.act("move:"+cells[200]),/lair_unavailable/);
});
test("scouting costs gold and shows only what stands at home",async()=>{
 const w=world({units:{fang:9}},{wood:2000,units:{guard:7}}),[a,b]=w.players;
 const {spy}=await a.act("spy:"+b.lair.map.home);
 assert.deepEqual([a.gold,spy.units,spy.defense],[1000-STRIKE.spy,[0,7,0],homeDefense(5,70)]);assert.equal(spy.wood,exposedWood(2000,WOOD_CAP[4]));
 assert.deepEqual(a.view().map.spy,spy);
 a.gold=STRIKE.spy-1;const before=JSON.stringify(a.lair);await assert.rejects(a.act("spy:"+b.lair.map.home),/insufficient_gold/);assert.equal(JSON.stringify(a.lair),before);
});
test("bad orders change nothing",async()=>{
 const w=world({units:{fang:9}},{}),[a,b]=w.players,before=JSON.stringify(w.players.map(p=>p.lair)),home=b.lair.map.home;
 for(const c of ["strike:40000:0.0.3","strike:x:0.0.3",`strike:${home}:0.3`,`strike:${home}:0.0.03`,"spy:-1","spy:","regroup:1"])await assert.rejects(a.act(c),/invalid_request/,c);
 for(const c of [`strike:${home}:0.0.2`,`strike:${home}:0.0.10`,`strike:${a.lair.map.home}:0.0.3`,`strike:${cells[300]}:0.0.3`,"regroup"])await assert.rejects(a.act(c),/lair_unavailable/,c);
 a.energy=STRIKE.energy-1;await assert.rejects(a.act(hit(b,"0.0.3")),/insufficient_energy/);
 a.energy=100;a.old=true;for(const c of [hit(b,"0.0.3"),"spy:"+home])await assert.rejects(a.act(c),/lair_unavailable/);
 assert.equal(JSON.stringify(w.players.map(p=>p.lair)),before);
});
test("raid transfers leave the daily gathering limit alone and a vanished neighbour sends the squad home",async()=>{
 const w=world({units:{fang:20}},{}),[a,b]=w.players;a.lair.map.day={d:Math.floor(T/86400000),gold:DAILY.gold-10,wood:0,items:0};
 await a.act(hit(b,"0.0.5"));assert.equal(a.lair.map.day.gold,DAILY.gold-10);
 b.lair=null;w.now=a.lair.army.strike.end;const back=await a.act("regroup");
 assert.deepEqual([back.won,back.wounded,a.lair.army.units.fang],[false,0,20]);
});
test("a long absence counts several raids in order and the state stays small",async()=>{
 const w=world({units:{fang:20}},{units:{guard:9},wood:2500},{units:{fang:20}}),[a,b,c]=w.players;
 const long="Ж".repeat(20);a.name=c.name=long;
 await a.act(hit(b,"0.0.9"));w.now=a.lair.army.strike.there+STRIKE.shield;await c.act(hit(b,"0.0.9"));w.now=c.lair.army.strike.there;
 assert.deepEqual(b.view().map.log.map(e=>e.at),[c.lair.army.strike.there,a.lair.army.strike.there]);
 w.now=c.lair.army.strike.end;await c.act("regroup");await a.act("regroup");assert.equal(b.lair.map.log.length,2);
 for(let i=0;i<10;i++){w.now=Math.max(w.now+STRIKE.shield,b.lair.map.shield);a.energy=100;await a.act(hit(b,"0.0.3"));w.now=a.lair.army.strike.end;await a.act("regroup");}
 assert.equal(b.lair.map.log.length,8);assert.equal(b.view().map.log.length,5);
 b.lair.map.used=Array.from({length:20},(_,i)=>["s"+i+".1.999999",w.now+9*HOUR]);await b.act("found").catch(()=>{});await b.act("spy:"+a.lair.map.home);
});
test("the numbers stay fair and the shared map keeps the accounts secret",async()=>{
 assert.deepEqual([stronger(100,100),stronger(101,100),stronger(1,1000),exposedWood(2500,2500),exposedWood(600,2500)],[false,true,false,562,0]);
 assert.equal(strikeBlock(5,{level:7,shield:0,busy:false},T),null);
 const w=world({units:{fang:20}},{},{});const [a,b]=w.players;await a.act(hit(b,"0.0.5"));
 const read=createMapService({verifySession:async()=>({provider:"telegram",subject:"7"}),memory:memoryOf(()=>districtRows(w))});
 const v=await read({proof:"x",area:"0.0.99.99"}),text=JSON.stringify(v);
 for(const p of w.players)assert.ok(!text.includes(p.key));for(const secret of ["roll","units","attack","gold"])assert.ok(!text.includes(secret),secret);
 assert.deepEqual([v.players[0].strike.home,v.players[1].busy,v.players[2].busy],[b.lair.map.home,true,undefined]);
 w.now=a.lair.army.strike.there;assert.equal((await read({proof:"x",area:"0.0.99.99"})).players[1].shield,w.now+STRIKE.shield);
});
test("the first move is free, the next ones cost crystals and hold new raids for a while",async()=>{
 const w=world({units:{fang:20}},{units:{fang:20}},{}),[a,b,c]=w.players,busy=c.lair.map.home;
 for(const x of ["move:"+cells[200]+":5","move:"+busy])await assert.rejects(a.act(x),x==="move:"+busy?/cell_taken/:/lair_unavailable/);
 await assert.rejects(a.act("move:"+[1,-1,200,-200].map(n=>busy+n).find(c=>tooClose(c,[busy]))),/cell_taken|lair_unavailable/);assert.equal(a.lair.map.moved,false,"a refusal keeps the gift");
 await a.act("move:"+cells[200]);assert.equal(a.lair.map.calm,T+MOVE_CALM,"a gift brings the same pause");
 a.crystals=4;const before=JSON.stringify(a.lair);
 await assert.rejects(a.act("move:"+cells[201]+":5"),/insufficient_crystals/);
 a.crystals=12;
 for(const x of ["move:"+cells[201],"move:"+cells[201]+":4","move:"+busy+":5","move:"+cells[200]+":5"])await assert.rejects(a.act(x),x==="move:"+busy+":5"?/cell_taken/:/lair_unavailable/,x);
 assert.equal(JSON.stringify(a.lair),before);assert.equal(a.crystals,12);
 const {last,...rest}=structuredClone(a.lair);await a.act("move:"+cells[201]+":5");
 assert.equal(a.crystals,7);const calm=T+MOVE_CALM,{last:_,...after}=a.lair;assert.deepEqual(after,{...rest,map:{...rest.map,home:cells[201],moved:true,calm}},"only the place changes");
 assert.equal(validateLair(a.view()).map.calm,calm);assert.deepEqual(a.view().prices,{clan:PRICES.clan,move:PRICES.move,calm:MOVE_CALM,goods:GOODS,speed:SPEED,restore:restorePrices(undefined,0)});
 await assert.rejects(a.act(hit(b,"0.0.5")),/lair_unavailable/);await a.act("spy:"+b.lair.map.home);
 // Others may still attack whoever has moved, and then nobody moves away.
 await b.act(hit(a,"0.0.5"));await assert.rejects(a.act("move:"+cells[202]+":5"),/lair_unavailable/);assert.equal(a.crystals,7);
 const d=world({units:{fang:20}},{units:{fang:20}}),[e,g]=d.players;e.lair.map.calm=T+1;await assert.rejects(e.act(hit(g,"0.0.5")),/lair_unavailable/);d.now=T+1;await e.act(hit(g,"0.0.5"));
});
test("the palisade is built like any other building and strengthens the lair",async()=>{
 const w=world({den:4,wood:2000}),[a]=w.players;delete a.lair.levels.wall;assert.deepEqual([a.view().wall.level,a.view().wall.effect,a.view().wall.room],[0,0,0]);
 await assert.rejects(a.act("build:wall:1"),/insufficient_materials/);a.stock.bone=99;
 const {end}=await a.act("build:wall:1");assert.equal(end,T+COSTS.wall[0].ms);assert.equal(a.view().build.id,"wall");assert.equal(isDustOrder("dust:wall.1:q"),true);
 w.now=end;assert.deepEqual([a.view().wall.level,a.view().wall.effect,a.view().wall.next.effect,a.view().wall.room],[1,WALL_GUARD,2*WALL_GUARD,TRAPS_PER]);
 await assert.rejects(a.act("build:wall:1"),/lair_unavailable/);await assert.rejects(a.act("build:wall:6"),/invalid_request/);
 const bare={...cleanLair(a.lair),levels:{...a.lair.levels,wall:0}},full={...bare,levels:{...bare.levels,wall:5}};assert.equal(defenders(full),Math.floor(defenders(bare)*1.3));
 for(const bad of [{traps:11},{traps:-1},{traps:.5},{levels:{...a.lair.levels,wall:6}}])assert.throws(()=>cleanLair({...a.lair,...bad}),/invalid_lair_state/);
 for(const c of COSTS.wall)assert.ok(c.wood<=WOOD_CAP[Math.min(5,c.den)-1]);
 const young=world({den:2,wood:200}).players[0];young.stock.bone=99;await assert.rejects(young.act("build:wall:1"),/lair_unavailable/);
});
test("traps are paid once, never more than there is room for",async()=>{
 const w=world({wood:2000}),[a]=w.players;a.lair.levels.wall=2;a.stock.ore=9;const gold=a.gold,id=randomUUID();
 const r=await a.act("traps:0:3",id);assert.deepEqual(await a.act("traps:0:3",id),r);assert.deepEqual([a.lair.traps,a.lair.wood,gold-a.gold],[3,2000-trapCost(3).wood,trapCost(3).gold]);
 for(const c of ["traps:0:1","traps:3:5","traps:2:4"])await assert.rejects(a.act(c),/lair_unavailable/,c);
 for(const c of ["traps:3:3","traps:4:3","traps:3:11","traps:3","traps:3:4:5","traps:03:4"]){assert.equal(isTrapOrder(c),false);await assert.rejects(a.act(c),/invalid_request/,c);}
 a.stock.ore=0;await assert.rejects(a.act("traps:3:4"),/insufficient_materials/);assert.equal(a.lair.traps,3);
});
test("a raid that set out before the change brings everybody home",async()=>{
 const w=world({units:{scout:5}},{wood:2500,units:{guard:60}}),[a,b]=w.players;await a.act(hit(b,"5.0.0"));assert.equal(a.lair.army.strike.mortal,true);delete a.lair.army.strike.mortal;
 w.now=a.lair.army.strike.end;const back=await a.act("regroup");assert.deepEqual([back.wounded,back.dead],[2,undefined]);
});
test("the promised losses: a defeat and a victory of thirty and of a hundred",()=>{
 const lose=n=>fallen(strikeHurt(n,false),false),win=n=>fallen(strikeHurt(n,true),true);
 assert.deepEqual([10,30,60,100].map(lose),[2,6,12,20]);assert.deepEqual([10,30,60,100].map(win),[0,1,2,3]);
});
test("strength alone decides a raid, however often it is tried and whatever the old dice say",()=>{
 const host=cleanLair({...newLair(T-1e7),levels:{...newLair(T-1e7).levels,den:4},army:{...emptyArmy(),units:{scout:0,guard:20,fang:0}},map:newHome(cells[1])}),hold=defenders(host);
 for(const roll of [0,1,5000,9999])for(const [attack,won] of [[1,false],[hold,false],[hold+1,true],[9*hold,true]]){
  const s=applyStrikes(host,[{name:"A",guards:[],strike:{there:T,units:{scout:0,guard:0,fang:9},attack,carry:1,roll}}],T+1);assert.equal(s.map.log[0].won,won,roll+" "+attack+" "+hold);
 }
});
test("traps catch raiders before the battle, are spent, and both reports tell",async()=>{
 for(const first of ["victim","raider"]){
  const w=world({units:{fang:12}},{wood:2500,units:{guard:9}}),[a,b]=w.players;b.lair.levels.wall=5;b.lair.traps=10;
  const {spy}=await a.act("spy:"+b.lair.map.home);assert.deepEqual([spy.wall,spy.traps],[5,10]);a.view();
  await a.act(hit(b,"0.0.12"));const k=a.lair.army.strike,p=raidForce(k.attack,12,spy.traps);assert.ok(p<raidForce(k.attack,12));
  // The strength the page shows is the strength the server counts with: one short of the lair, then one more.
  k.attack=Math.ceil(spy.defense*12/8);assert.equal(stronger(raidForce(k.attack,12,spy.traps),spy.defense),false);w.now=k.end;if(first==="victim")await b.act("traps:6:7").catch(()=>{});
  const back=await a.act("regroup");assert.deepEqual([back.won,back.traps,back.wounded,back.dead],[false,4,4,3]);
  assert.deepEqual([b.lair.traps,b.view().map.log[0].traps,a.view().map.log[0].traps],[6,4,4]);{const e=b.view().map.log[0],mine=a.view().map.log[0];assert.ok(e.foes>e.traps&&e.attack>0&&e.defense>0);assert.deepEqual([mine.foes,mine.attack,mine.defense],[undefined,undefined,undefined],"the attacker does not learn the defense");}assert.equal(a.lair.army.units.fang,5);
  const x=world({units:{fang:12}},{wood:2500,units:{guard:9}});Object.assign(x.players[1].lair,{traps:10,levels:{...x.players[1].lair.levels,wall:5}});await x.players[0].act(hit(x.players[1],"0.0.12"));
  const y=x.players[0].lair.army.strike;y.attack=Math.ceil((spy.defense+1)*12/8);assert.equal(stronger(raidForce(y.attack,12,spy.traps),spy.defense),true);x.now=y.end;const won=await x.players[0].act("regroup");assert.deepEqual([won.won,won.wounded,won.dead,won.loot.wood<=8*8],[true,4,1,true]);
 }
 assert.deepEqual([caught(2,9),caught(3,9),caught(99,4),caught(99,0)],[0,1,4,0]);
});
