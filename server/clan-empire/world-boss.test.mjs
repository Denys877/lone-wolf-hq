import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {newLair,lairView,cleanLair} from "./lair/rules.mjs";
import {emptyArmy,total} from "./lair/army.mjs";
import {newHome} from "./lair/map.mjs";
import {bossView,isBossRecord} from "./lair/world-boss.mjs";
import {districtTx,freeCells} from "./district-fixture.mjs";
import {createLairService} from "./lair/service.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
import {validateLair} from "../../release/clan-empire-preview/lair-view.mjs";
import {BOSS,BOSS_HEALTH,bossRound,bossStage,bossReward,bossWounds,isBoss} from "../../release/clan-empire-preview/map-world.mjs";
const HOUR=3600000,R=bossRound(1800000000000),T=R.from+HOUR,cells=freeCells();
function world(...squads){
 const w={now:T,roll:.5,players:[]};
 w.players=squads.map((units,i)=>({name:"P"+i,gold:0,energy:100,stock:{},lair:JSON.parse(JSON.stringify({...newLair(T),levels:{den:1,sawmill:1,store:1,barracks:5},army:{...emptyArmy(),units:{scout:0,guard:0,fang:0,...units}},map:newHome(cells[i])}))}));
 w.view=p=>{const v=bossView(w.players.filter(o=>o.lair.map.boss).map(o=>({name:o.name,me:o===p,home:o.lair.map.home,boss:structuredClone(o.lair.map.boss),squad:o.lair.army.boss??null})),w.now);assert.ok(isBoss(v.boss));return v;};
 w.players.forEach(p=>{
  const tx={lockCharacter:async()=>({state:{totalXp:0,health:100,healthAt:T,energy:p.energy,energyAt:w.now},rules:DEFAULT_RULES}),serverTime:async()=>w.now,readLair:async()=>structuredClone(p.lair),
   saveLair:async v=>{assert.ok(JSON.stringify(v).length<4096);p.lair=JSON.parse(JSON.stringify(v));},saveState:async s=>{p.energy=s.energy;},readEquipmentBonuses:async()=>({strength:0,defense:0,endurance:0}),
   creditGold:async(k,g)=>{p.gold+=g;},gainMaterial:async(k,g)=>{p.stock[k]=(p.stock[k]??0)+g;},...districtTx(w,p),
   readHunters:async()=>w.players.filter(o=>o!==p&&o.lair.map.boss).map(o=>structuredClone(o.lair.map.boss))};
  const act=createLairService({random:()=>w.roll,verifySession:async()=>({provider:"telegram",subject:"7"}),store:{transaction:(_,fn)=>fn(p.old?{...tx,readHunters:undefined}:tx)}});
  p.act=(command,requestId=randomUUID())=>act({proof:"p",command,requestId});
  p.lairView=()=>validateLair(lairView(cleanLair(p.lair),w.now,1,undefined,undefined,{map:true,bosses:true}));
 });
 return w;
}
test("the boss keeps its timetable",()=>{
 assert.equal(new Date(R.from).getUTCHours(),6);assert.equal(R.next-R.from,48*HOUR);assert.equal(R.until-R.from,36*HOUR);
 assert.equal(bossRound(R.next).n,R.n+1);assert.equal(bossRound(R.next-1).n,R.n);
});
test("a blow counts on arrival, once, and the squad comes home with wounded only",async()=>{
 const w=world({fang:20,guard:10}),[a]=w.players,id=randomUUID();
 const sent=await a.act("hunt:0.10.20",id);assert.deepEqual(await a.act("hunt:0.10.20",id),sent);assert.equal(a.energy,80);
 const h=a.lair.army.boss;assert.equal(h.dmg,346);assert.equal(h.leave-h.there,BOSS.fight);
 assert.equal(w.view(a).boss.damage,0);assert.equal(a.lairView().army.boss.dmg,346);assert.equal(a.lairView().army.used,30);
 await assert.rejects(a.act("hunt:0.0.3"),/lair_unavailable/);await assert.rejects(a.act("rally"),/lair_unavailable/);await assert.rejects(a.act("move:"+cells[99]),/lair_unavailable/);
 w.now=h.there;assert.deepEqual([w.view(a).boss.damage,w.view(a).boss.mine,w.view(a).squads.size],[346,346,1]);
 w.now=h.end;const back=await a.act("rally");assert.deepEqual([back.dmg,back.wounded],[346,h.hurt]);assert.ok(back.wounded>0&&back.wounded<12);
 assert.equal(total(a.lair.army.units)+back.wounded,30);await assert.rejects(a.act("rally"),/lair_unavailable/);assert.equal(w.view(a).boss.damage,346);
});
test("guards keep a squad healthier and somebody is always scratched",()=>{
 assert.ok(bossWounds({attack:40,defense:100},10)<bossWounds({attack:100,defense:40},10));assert.equal(bossWounds({attack:1,defense:900},3),1);
});
test("five marches a round, none too late, and energy is required",async()=>{
 const w=world({fang:200}),[a]=w.players;
 for(let i=0;i<BOSS.tries;i++){a.energy=100;a.lair.army.units.fang=5;await a.act("hunt:0.0.5");w.now=a.lair.army.boss.end;await a.act("rally");}
 a.energy=100;a.lair.army.units.fang=5;await assert.rejects(a.act("hunt:0.0.5"),/lair_unavailable/);
 w.now=R.next;a.energy=BOSS.energy-1;await assert.rejects(a.act("hunt:0.0.5"),/insufficient_energy/);
 a.energy=100;await a.act("hunt:0.0.5");assert.equal(a.lair.map.boss.hits.length,1);assert.equal(a.lair.map.boss.prev.hits.length,5);
 const late=world({fang:5});late.now=R.until-1;await assert.rejects(late.players[0].act("hunt:0.0.5"),/lair_unavailable/);
 late.now=R.until+HOUR;await assert.rejects(late.players[0].act("hunt:0.0.5"),/lair_unavailable/);
});
test("the reward opens when the boss leaves, is paid once and waits for one more round",async()=>{
 const w=world({fang:30},{fang:90},{}),[a,b,c]=w.players;
 await a.act("hunt:0.0.30");await b.act("hunt:0.0.90");w.now=a.lair.army.boss.end+HOUR;
 await assert.rejects(a.act("trophy:"+R.n),/lair_unavailable/);assert.equal(w.view(a).boss.reward,null);assert.equal(a.lairView().map.boss.reward,false);
 w.now=R.until;const seen=w.view(a).boss.reward;assert.deepEqual(seen,{n:R.n,stage:1,own:378});assert.equal(a.lairView().map.boss.reward,true);
 const id=randomUUID(),won=await a.act("trophy:"+R.n,id);assert.deepEqual(won.loot,bossReward(1,378));assert.deepEqual(await a.act("trophy:"+R.n,id),won);
 assert.deepEqual([a.gold,a.stock],[87,{fang:1,ore:1,essence:1}]);await assert.rejects(a.act("trophy:"+R.n),/lair_unavailable/);
 await assert.rejects(c.act("trophy:"+R.n),/lair_unavailable/);
 // The others already hunt in the next round; the old sum still stands.
 w.now=R.next+HOUR;await a.act("rally");a.energy=100;await a.act("hunt:0.0.10");
 await b.act("rally");b.lair.army.units.fang=90;b.energy=100;await b.act("hunt:0.0.9");
 assert.equal((await b.act("trophy:"+R.n)).stage,1);assert.equal(b.lair.map.boss.prev.paid,true);assert.equal(b.lair.map.boss.hits.length,1);
 const x=world({fang:30});await x.players[0].act("hunt:0.0.30");x.now=R.next+BOSS.period;await assert.rejects(x.players[0].act("trophy:"+R.n),/lair_unavailable/);assert.equal(x.players[0].lairView().map.boss.reward,false);
});
test("a fallen boss pays at once and nobody marches to it any more",async()=>{
 const w=world({fang:30},{fang:5},{fang:5}),[a,b,c]=w.players;await b.act("hunt:0.0.5");
 a.lair.map.boss={n:R.n,hits:[[T,BOSS_HEALTH]],paid:false};
 assert.deepEqual([w.view(a).boss.dead,w.view(a).boss.stage],[true,5]);await assert.rejects(c.act("hunt:0.0.5"),/lair_unavailable/);
 await assert.rejects(b.act("trophy:"+R.n),/lair_unavailable/);
 assert.equal((await a.act("trophy:"+R.n)).loot.gold,600);
 w.now=b.lair.army.boss.there;assert.equal((await b.act("trophy:"+R.n)).loot.essence,undefined);assert.equal(b.stock.essence,6);
});
test("bad orders and damaged records are refused, and old servers keep it hidden",async()=>{
 const w=world({fang:9}),[a]=w.players,before=JSON.stringify(a.lair);
 for(const c of ["hunt:0.0","hunt:0.0.03","hunt:-1.0.5","trophy:","trophy:x","trophy:01","rally:1"])await assert.rejects(a.act(c),/invalid_request/,c);
 for(const c of ["hunt:0.0.2","hunt:0.0.10","hunt:1.0.3","rally","trophy:"+R.n,"trophy:0"])await assert.rejects(a.act(c),/lair_unavailable/,c);
 a.old=true;await assert.rejects(a.act("hunt:0.0.5"),/lair_unavailable/);assert.equal(JSON.stringify(a.lair),before);
 for(const bad of [{n:-1,hits:[],paid:false},{n:1,hits:[[1]],paid:false},{n:1,hits:Array(6).fill([1,1]),paid:false},{n:1,hits:[],paid:false,prev:3}])assert.equal(isBossRecord(bad),false);
 assert.equal(validateLair(lairView(cleanLair(a.lair),T,1,undefined,undefined,{map:true})).map.boss,undefined);
 assert.equal(bossView([{name:"X",boss:{n:"?"}},{name:"Y",boss:{n:R.n,hits:[[T,50]],paid:false}}],T).boss.damage,50);
 assert.deepEqual([0,999,1000,29999,30000].map(bossStage),[0,0,1,4,5]);
});

test("a horn moves the existing boss blow without duplicating damage",async()=>{
 const w=world({fang:20,guard:10}),[a]=w.players;
 a.lair.haste={horn:2,feather:0,rain:0,d:0,n:0};
 await a.act("hunt:0.10.20");
 const h=a.lair.army.boss;
 await a.act("haste:horn:boss-out:"+h.there);
 const k=a.lair.army.boss;
 w.now=k.there;assert.equal(w.view(a).boss.damage,h.dmg);
 assert.equal(k.leave-k.there,BOSS.fight);
 assert.equal(k.end-k.leave,h.end-h.leave);
 w.now=k.leave;await a.act("haste:horn:boss-back:"+k.end);
 w.now=h.end;assert.equal(w.view(a).boss.damage,h.dmg);
});
