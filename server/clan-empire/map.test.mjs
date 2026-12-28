import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {newLair,cleanLair,lairView} from "./lair/rules.mjs";
import {emptyArmy,squadPower,UNITS,UNIT} from "./lair/army.mjs";
import {createLairService} from "./lair/service.mjs";
import {createMapService,worldRows,closedPoints,reopens} from "./lair/map.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
import {validateLair} from "../../release/clan-empire-preview/lair-view.mjs";
import {SIZE,DAY,WAVE,SITES,ROCKS,BOSS_CELLS,KINDS,DAILY,NEED,placesAt,isLive,goneAt,pointOf,canLive,pickHome,zone,walk,at,marchOffer,headGold,leftToday,squadOf} from "../../release/clan-empire-preview/map-world.mjs";
import {moonOf,moonRoad} from "../../release/clan-empire-preview/moon.mjs";
const T=1800000000000,army=(units,extra={})=>({...emptyArmy(),units:{scout:0,guard:0,fang:0,...units},...extra});
const find=(kind,level=1,now=T)=>placesAt(now).find(p=>p.kind===kind&&p.level===level);
// Rows of all players come from their saved lairs, exactly as in the SQL.
function world(n=1){
 const w={now:T,roll:0,players:Array.from({length:n},()=>({lair:null,gold:1000,energy:50,stock:{}}))};
 w.players.forEach((p,i)=>{
  const tx={lockCharacter:async()=>({state:{totalXp:0,health:100,healthAt:T,energy:p.energy,energyAt:w.now},rules:DEFAULT_RULES}),serverTime:async()=>w.now,readLair:async()=>structuredClone(p.lair),
   saveLair:async v=>{assert.ok(JSON.stringify(v).length<4096);p.lair=JSON.parse(JSON.stringify(v));},saveState:async s=>{p.energy=s.energy;},readEquipmentBonuses:async()=>({strength:0,defense:0,endurance:0}),
   creditGold:async(k,g)=>{assert.match(k,/^lair:/);p.gold+=g;},gainMaterial:async(k,g)=>{p.stock[k]=(p.stock[k]??0)+g;},
   lockWorld:async()=>w.players.filter(o=>o!==p&&o.lair?.map).map(o=>({home:o.lair.map.home,used:o.lair.map.used,march:o.lair.army?.march??null}))};
  if(w.closed)delete tx.lockWorld;
  const act=createLairService({random:()=>w.roll,verifySession:async()=>({provider:"telegram",subject:"7"}),store:{transaction:(_,fn)=>fn(tx)}});
  p.act=(command,requestId=randomUUID())=>act({proof:"p",command,requestId});
  p.start=async units=>{await p.act("found");p.lair.levels.barracks=5;p.lair.army=army(units);await p.act("settle");};
 });
 return w;
}
test("the land never changes under the homes of players",()=>{
 // Different numbers means places moved: extend the map, do not reshuffle it.
 assert.equal(SITES.length,116);assert.equal(ROCKS.length,33);
 assert.deepEqual([pointOf("p0"),pointOf("p64"),ROCKS[0]].map(p=>[p.kind,p.cell]),[["beast",524],["beast",718],["mount",377]]);
 const cells=[...SITES,...ROCKS.map(p=>p.cell)];
 assert.equal(new Set([...cells,...BOSS_CELLS]).size,cells.length+4);
 for(const c of [...cells,...Array.from({length:65},(_,i)=>pointOf("p"+i).cell)])assert.equal(canLive(c),false);
});
test("places move in waves, never stand on each other and most of them are in the middle",()=>{
 assert.deepEqual(placesAt(T).slice(0,2).map(p=>[p.id,p.cell]),[["w0.146",342],["w4.146",346]]);
 for(let i=0;i<200;i++){
  const now=T+i*WAVE/4,live=placesAt(now),next=placesAt(now+WAVE);
  assert.equal(live.length,52);assert.equal(new Set(live.map(p=>p.cell)).size,52);
  assert.equal(live.filter(p=>zone(p.cell)!=="green").length,32);
  for(const p of live){
   assert.ok(SITES.includes(p.cell)&&isLive(p.id,now)&&pointOf(p.id)===p&&goneAt(p.id)>now&&goneAt(p.id)<=now+WAVE);
   assert.equal(isLive(p.id,goneAt(p.id)-1),true);assert.equal(isLive(p.id,goneAt(p.id)),false);
   assert.ok(zone(p.cell)==="green"?p.level<3:p.kind==="vault"?p.level>2:p.level>1);if(zone(p.cell)==="red")assert.equal(p.level,4);
  }
  assert.ok(next.every(p=>!live.some(o=>o.cell===p.cell)));
 }
 for(const id of ["w52.1","w01.1","w1.01","w1.-1","w1.1000000","w1","p65","",null])assert.equal(pointOf(id),null,String(id));
 assert.equal(isLive("p5",T),false);assert.equal(goneAt("p5"),0);
});
test("a squad that left before the places began to move comes home with its loot",async()=>{
 const w=world(),[a]=w.players;await a.start({scout:5});
 a.lair.army.march={p:"p1",units:{scout:4,guard:0,fang:0},start:T-9,there:T-5,leave:T+5,end:T+9,chance:100,loot:{gold:7,wood:0,materials:{}}};a.lair.army.units.scout=1;
 await assert.rejects(a.act("march:p2:3.0.0"),/invalid_request/);
 w.now=T+9;const back=await a.act("collect");assert.equal(back.loot.gold,7);assert.equal(a.lair.army.units.scout,5);
});
test("three hundred players find different homes with work nearby",()=>{
 const homes=[];let s=1;const random=()=>(s=s*48271%2147483647)/2147483647;
 for(let i=0;i<300;i++){const c=pickHome(homes,random);assert.ok(canLive(c)&&!homes.includes(c));homes.push(c);}
 assert.equal(new Set(homes).size,300);
 assert.equal(pickHome([...Array(SIZE*SIZE).keys()],random),null);
});
test("the page counts a squad exactly like the server",()=>{
 const units={scout:3,guard:7,fang:2},bonus={attack:13,defense:9};
 assert.deepEqual(squadOf(UNITS.map(id=>({n:units[id],...UNIT[id]})),bonus),squadPower(units,bonus));
});
test("a march walks, works, returns and is paid once; the place is gone for everybody",async()=>{
 const w=world(2),[a,b]=w.players,p=find("wood"),id=randomUUID();
 await a.start({scout:10,guard:2});w.roll=.5;await b.start({scout:10});
 assert.notEqual(a.lair.map.home,b.lair.map.home);
 const home=a.lair.map.home;await a.act("settle");assert.equal(a.lair.map.home,home);
 const sent=await a.act(`march:${p.id}:8.0.0`,id),m=a.lair.army.march;
 assert.deepEqual(await a.act(`march:${p.id}:8.0.0`,id),sent);
 assert.deepEqual([m.there-m.start,m.leave-m.there,m.end-m.leave],[walk(home,p.cell),KINDS.wood.work,walk(home,p.cell)]);
 assert.deepEqual(a.lair.army.units,{scout:2,guard:2,fang:0});
 await assert.rejects(a.act(`march:${find("mine").id}:0.2.0`),/lair_unavailable/);
 await assert.rejects(b.act(`march:${p.id}:5.0.0`),/lair_unavailable/);
 await assert.rejects(a.act("collect"),/lair_unavailable/);
 w.now=m.end;const wood=a.lair.wood,back=await a.act("collect");
 assert.equal(back.won,true);assert.equal(back.wounded,0);assert.equal(back.loot.wood,m.loot.wood);assert.ok(m.loot.wood>0&&a.lair.wood>=wood+m.loot.wood);
 assert.deepEqual([a.lair.army.units.scout,a.lair.army.march],[10,null]);
 await assert.rejects(a.act("collect"),/lair_unavailable/);
 assert.equal(reopens(m),goneAt(p.id));
 for(const now of [w.now,goneAt(p.id)-1,goneAt(p.id)]){w.now=now;for(const x of [a,b])await assert.rejects(x.act(`march:${p.id}:5.0.0`),/lair_unavailable/);}
 // The next wave brings the same kind of place, on another cell.
 const next=pointOf(p.id.replace(/\d+$/,n=>+n+1));assert.notEqual(next.cell,p.cell);assert.equal(next.kind,p.kind);await b.act(`march:${next.id}:5.0.0`);
});
test("a beast costs energy, a lost fight only wounds, and the raid keeps its own warriors",async()=>{
 const w=world(),[a]=w.players,p=find("beast");
 await a.start({scout:5,guard:5});w.roll=.99;
 await a.act(`march:${p.id}:3.3.0`);assert.equal(a.energy,40);
 await a.act("raid:grove");assert.equal(a.lair.army.raid.units.scout,2);
 w.now=a.lair.army.march.end;const back=await a.act("collect");
 assert.equal(back.won,false);assert.ok(back.wounded>0&&back.wounded<6);
 assert.equal(a.lair.army.units.scout+a.lair.army.units.guard+back.wounded,6);
 a.energy=9;a.lair.army=army({guard:5});w.now+=DAY;a.energy=9;
 await assert.rejects(a.act(`march:${find("beast",1,w.now).id}:0.5.0`),/insufficient_energy/);assert.equal(a.lair.army.march,null);
});
test("bad orders are refused before anything changes",async()=>{
 const w=world(2),[a,b]=w.players;await a.start({scout:4});w.roll=.5;await b.start({});
 const before=JSON.stringify(a.lair),p=find("mine").id;
 for(const c of ["march:p99:3.0.0","march:p1:3.0.0","march:w1.9999999:3.0.0",`march:${p}:3.0`,`march:${p}:03.0.0`,`march:${p}:-3.0.0`,"move:900","move:07","move:","move:5:","move:5:x","move:5:05000","settle:1","collect:x"])await assert.rejects(a.act(c),/invalid_request/,c);
 for(const c of [`march:${p}:2.0.0`,`march:${find("mine",1,T+WAVE).id}:3.0.0`,`march:w1.999999:3.0.0`,`march:${p}:5.0.0`,`march:${p}:3.1.0`,"move:"+b.lair.map.home,"move:"+BOSS_CELLS[0],"move:"+find("mine").cell])await assert.rejects(a.act(c),/lair_unavailable/,c);
 assert.equal(JSON.stringify(a.lair),before);
 const free=pickHome([a.lair.map.home,b.lair.map.home],()=>.3);
 assert.equal((await a.act("move:"+free)).home,free);
 const next=pickHome([a.lair.map.home,b.lair.map.home],()=>.8);
 await assert.rejects(a.act("move:"+next),/lair_unavailable/);
 const closed=world();closed.players[0].lair=null;
});
test("the misty moon shortens marches both ways, the road is fixed at departure",async()=>{
 const fog=[...Array(12).keys()].map(i=>T+i*DAY).find(n=>moonOf(n)==="fog"),w=world(),[a]=w.players;w.now=fog;await a.start({scout:5});
 const p=find("mine",1,fog),road=walk(a.lair.map.home,p.cell);await a.act(`march:${p.id}:5.0.0`);const m=a.lair.army.march;
 assert.equal(m.there-m.start,moonRoad(road,fog));assert.ok(m.there-m.start<road);assert.equal(m.end-m.leave,m.there-m.start);
 assert.equal(marchOffer(p,a.lair.map.home,{attack:1,defense:1,carry:1},leftToday(null,fog),5,fog).walk,m.there-m.start);
});
test("a mine pays for every warrior, whoever is sent",async()=>{
 const left=leftToday(null,T),mine=level=>placesAt(T).find(p=>p.kind==="mine"&&p.level===level),gold=(level,n,l=left)=>marchOffer(mine(level),0,{attack:0,defense:0,carry:n},l,n).loot.gold;
 assert.deepEqual([1,2,3].map(l=>headGold(mine(l))),[3,4,5]);assert.deepEqual([gold(1,3),gold(1,20),gold(2,20),gold(3,20)],[9,60,80,100]);
 assert.deepEqual([gold(1,200),gold(1,20,{...left,gold:40})],[500,40]);assert.equal(headGold(find("wood")),0);
 const w=world(),[a]=w.players;await a.start({scout:4,guard:6});const p=mine(1);
 await a.act(`march:${p.id}:2.5.0`);assert.equal(a.lair.army.march.loot.gold,21);
 w.now=a.lair.army.march.end;const back=await a.act("collect");assert.equal(back.loot.gold,21);assert.equal(back.won,true);
});
test("the daily limit of the map holds and returns the next day",()=>{
 const power={attack:9999,defense:9999,carry:9999},left=leftToday(null,T);
 for(const p of placesAt(T)){const {loot,chance}=marchOffer(p,0,power,left,100);assert.ok(loot.gold<=DAILY.gold&&loot.wood<=DAILY.wood&&Object.values(loot.materials).reduce((a,n)=>a+n,0)<=DAILY.items);assert.equal(chance,KINDS[p.kind].fight?95:100);}
 const day={d:Math.floor(T/DAY),gold:500,wood:800,items:20};
 assert.deepEqual(leftToday(day,T),{gold:0,wood:0,items:0});assert.deepEqual(leftToday(day,T+DAY),DAILY);
 assert.deepEqual(marchOffer(find("wood"),0,power,leftToday(day,T)).loot,{gold:0,wood:0,materials:{}});
 assert.equal(NEED.length,5);
});
test("the shared view hides strength and survives a damaged neighbour",async()=>{
 const m={p:"p1",start:T,there:T+10,leave:T+20,end:T+30,units:{scout:9},chance:44,loot:{gold:7}};
 const players=[{name:"A",me:true,den:3,build:{id:"den",to:4,end:T-1},home:5,used:[["p2",T+99],["p3",T-1]],march:m},{name:"B",me:false,den:2,build:null,home:9,used:[],march:null},{name:"C",home:-4,used:"x"}];
 const read=createMapService({verifySession:async()=>({provider:"telegram",subject:"7"}),query:async()=>({rows:[{world:{now:T,players}}]})});
 const v=await read({proof:"x"});
 assert.deepEqual(v.players,[{name:"A",home:5,level:4,me:true,march:{p:"p1",start:T,there:T+10,leave:T+20,end:T+30}},{name:"B",home:9,level:2}]);
 assert.deepEqual(new Map(v.closed),closedPoints(worldRows(players),T));assert.equal(v.closed.length,2);
 const gone=createMapService({verifySession:async()=>({provider:"telegram",subject:"7"}),query:async()=>({rows:[{world:null}]})});
 await assert.rejects(gone({proof:"x"}),/invalid_credentials/);
});
test("old lairs open unchanged and the map stays hidden until the database has it",async()=>{
 const old=newLair(T);assert.equal(cleanLair(old).map,null);
 assert.equal(lairView(old,T,1).map,undefined);
 assert.deepEqual(validateLair(lairView(old,T,1,undefined,undefined,{map:true})).map,{home:null});
 const w=world();await w.players[0].start({scout:5});await w.players[0].act(`march:${find("mine").id}:4.0.0`);
 const v=validateLair(lairView(w.players[0].lair,T,1,undefined,undefined,{map:true}));
 assert.deepEqual([v.army.march.n,v.army.used,v.map.moved],[4,5,false]);
 const x=world();x.closed=true;assert.throws(()=>cleanLair({...old,map:{home:9999}}),/invalid_lair_state/);
});
test("no lair can stand on the land of the clan war, for any player and any order",async()=>{
 const {landOf}=await import("../../release/clan-empire-preview/fort-world.mjs");let inside=0;
 for(let c=0;c<900;c++)if(landOf(c)){inside++;assert.equal(canLive(c),false);}
 assert.equal(inside,196);for(let i=0;i<200;i++)assert.equal(landOf(pickHome([],()=>i/200)),0);
});
