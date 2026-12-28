import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {newLair,cleanLair,lairView} from "./lair/rules.mjs";
import {emptyArmy,headcount} from "./lair/army.mjs";
import {NO_FORTS,districtRows,districtTx,freeCells,memoryOf} from "./district-fixture.mjs";
import {createLairService} from "./lair/service.mjs";
import {createMapService} from "./lair/map.mjs";
import {clanForts,fortWorld,fortsView,guardsOf,settleForts} from "./lair/forts.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
import {validateLair} from "../../release/clan-empire-preview/lair-view.mjs";
import {FORT,FORTS,fortWalk,isForts,landOf} from "../../release/clan-empire-preview/fort-world.mjs";
import {BOSS_CELLS,SECTORS,SIZE,canLive,groundOf,placesAt,marchOffer,leftToday,zone} from "../../release/clan-empire-preview/map-world.mjs";
const T=1800000000000,HOUR=3600000,cells=freeCells(),A=randomUUID(),B=randomUUID();
// Everything the database keeps; players only through the real service.
function world(clans){
 const w={now:T,roll:.5,rows:[1,2,3,4].map(id=>({id,state:{}})),clans:[{id:A,name:"Серые",crest:1,gold:0,wood:0},{id:B,name:"Reds",crest:2,gold:0,wood:0}],locks:0};
 w.raw=p=>structuredClone({me:p?.key,clan:p?.clan??null,forts:w.rows,clans:w.clans.map(({id,name,crest})=>({id,name,crest})),members:w.players.filter(o=>o.clan).map(o=>({k:o.key,c:o.clan,n:o.name}))});
 w.players=clans.map((clan,i)=>{
  const p={key:randomUUID(),clan,name:"W"+i,energy:100,lair:{...newLair(T),levels:{den:3,sawmill:1,store:1,barracks:5},army:{...emptyArmy(),units:{scout:0,guard:20,fang:20}},map:{home:cells[i*7],moved:true,day:null,used:[]}}};
  const tx={lockCharacter:async()=>({state:{totalXp:0,health:100,healthAt:T,energy:p.energy,energyAt:w.now},rules:DEFAULT_RULES}),serverTime:async()=>w.now,readLair:async()=>structuredClone(p.lair),
   saveLair:async v=>{assert.ok(JSON.stringify(v).length<4096);p.lair=JSON.parse(JSON.stringify(v));},saveState:async s=>{p.energy=s.energy;},readEquipmentBonuses:async()=>({strength:0,defense:0,endurance:0}),
   ...districtTx(w,p),readForts:async lock=>{if(lock)w.locks++;return w.raw(p);},
   saveForts:async({forts,income})=>{assert.equal(forts.length,4);w.rows=JSON.parse(JSON.stringify(forts));for(const i of income){const c=w.clans.find(x=>x.id===i.c);c.gold+=i.gold;c.wood+=i.wood;}}};
  if(w.closed)delete tx.readForts;
  const act=createLairService({random:()=>w.roll,verifySession:async()=>({provider:"telegram",subject:"7"}),store:{transaction:(_,fn)=>fn(tx)}});
  p.tx=tx;p.act=(command,requestId=randomUUID())=>act({proof:"p",command,requestId});
  p.arrive=()=>{w.now=Math.max(w.now,p.lair.army.fort.there);};
  p.view=()=>fortsView(w.raw(p),w.now);
  return p;
 });
 return w;
}
// The first number r after the dice is what decides, so 0 always wins and .99.. always loses.
const all="0.20.20";
const winning=chance=>{for(let i=0;;i++){const r=1+i,x=r*48271%2147483647;if(x%100<chance)return i/2147483646;}},losing=(()=>{for(let i=0;;i++){if((1+i)*48271%2147483647%100>=95)return i/2147483646;}})();
test("four strongholds stand in the middle, clear of everything, each with its quarter",()=>{
 assert.equal(FORTS.length,4);assert.deepEqual(FORTS.map(f=>landOf(f.cell)),[1,2,3,4]);
 const busy=new Set([...BOSS_CELLS,...Array.from({length:SECTORS},(_,s)=>groundOf(s)).flatMap(g=>[...g.sites.flat(),...g.rocks.map(r=>r.cell)])]);
 for(const f of FORTS)assert.ok(zone(f.cell)!=="green"&&!busy.has(f.cell));
 assert.ok(cells.every(c=>landOf(c)===0));assert.ok(placesAt(T).filter(p=>zone(p.cell)!=="green").every(p=>landOf(p.cell)>0));
});
test("a pack takes a stronghold, reinforces it, earns for the treasury and comes home whole",async()=>{
 const w=world([A,A,B]),[a,b]=w.players;w.roll=winning(5);
 assert.equal(a.view().list[0].guards,FORT.guards);assert.equal(a.view().me,null);
 const id=randomUUID(),sent=await a.act("fort-send:1:"+all,id);assert.deepEqual(await a.act("fort-send:1:"+all,id),sent);
 assert.equal(sent.end,T+fortWalk(a.lair.map.home,FORTS[0].cell));assert.equal(a.energy,100-FORT.energy);assert.equal(headcount(a.lair.army),40);
 await assert.rejects(a.act("fort-send:2:0.3.0"),/lair_unavailable/);await assert.rejects(a.act("fort-back"),/lair_unavailable/);await assert.rejects(a.act("fort-home"),/lair_unavailable/);
 assert.deepEqual([a.view().me.phase,a.view().moving.length,a.view().list[0].coming[0].clan.mine],["going",1,true]);
 a.arrive();const v=a.view();assert.ok(isForts(v));assert.deepEqual([v.me.phase,v.list[0].owner.name,v.list[0].owner.mine,v.list[0].squads.length],["in","Серые",true,1]);assert.equal(v.list[0].truce,w.now+FORT.truce);assert.equal(w.players[2].view().list[0].owner.mine,undefined);
 for(const x of [a.key,A,B])assert.ok(!JSON.stringify(v).includes(x));
 await b.act("fort-send:1:"+all);b.arrive();const took=v.list[0].truce-FORT.truce;assert.equal(a.view().list[0].squads.length,2);
 w.now=took+10*HOUR+5;assert.deepEqual(clanForts(w.raw(a),w.now),{gold:10*FORT.gold,wood:10*FORT.wood,held:[1]});
 await assert.rejects(a.act("fort-home"),/lair_unavailable/);const back=await a.act("fort-back");assert.deepEqual([w.clans[0].gold,w.clans[0].wood],[200,300]);
 assert.equal(clanForts(w.raw(a),w.now).gold,0,"paid once");
 assert.equal(a.view().me.phase,"back");await assert.rejects(a.act("fort-home"),/lair_unavailable/);w.now=back.end;
 const home=await a.act("fort-home");assert.deepEqual([home.why,home.wounded],["recall",2]);assert.equal(headcount(a.lair.army),40);assert.equal(a.lair.army.fort,null);assert.equal(a.view().me,null);
 // The last squad leaves, the stronghold is free again and its guards return.
 await b.act("fort-back");assert.deepEqual([a.view().list[0].owner,a.view().list[0].guards],[null,FORT.guards]);
});
test("a lost attack still wears the guards down, and the squad only has wounds",async()=>{
 const w=world([A]),[a]=w.players;w.roll=losing;await a.act("fort-send:2:"+all);a.arrive();
 const v=a.view();assert.equal(v.list[1].owner,null);assert.ok(v.list[1].guards<FORT.guards);assert.deepEqual([v.me.phase,v.me.why,v.list[1].log[0].won],["back","lost",false]);
 w.now=v.me.at;const home=await a.act("fort-home");assert.equal(home.wounded,Math.floor(40*.35));assert.equal(headcount(a.lair.army),40);
});
test("another clan waits for the truce, then beats the squads one after another",async()=>{
 const w=world([A,A,B,B]),[a,b,c]=w.players;w.roll=winning(5);await a.act("fort-send:1:"+all);a.arrive();const truce=w.now+FORT.truce;
 await assert.rejects(c.act("fort-send:1:"+all),/lair_unavailable/);assert.equal(c.lair.army.fort??null,null);
 await b.act("fort-send:1:0.3.0");b.arrive();w.now=truce;let dice=0;for(;;dice++){let r=1+dice;const p=()=>(r=r*48271%2147483647)%100;if(p()<5&&p()<5)break;}w.roll=dice/2147483646;
 await c.act("fort-send:1:"+all);c.arrive();const v=c.view();
 assert.deepEqual([v.list[0].owner.name,v.list[0].owner.mine,v.list[0].squads.length,v.list[0].log[0].won],["Reds",true,1,true]);
 for(const p of [a,b]){assert.equal(p.view().me.why,"driven");w.now=Math.max(w.now,p.view().me.at);}
 assert.equal((await a.act("fort-home")).wounded,Math.floor(40*.4));await b.act("fort-home");assert.equal(headcount(b.lair.army),40);
});
test("two strongholds are the most a clan can hold",async()=>{
 const w=world([A,A,A,A]);w.roll=winning(5);const [a,b,c,d]=w.players;
 for(const [p,f] of [[a,1],[b,2],[c,3]])await p.act(`fort-send:${f}:${all}`);
 w.now=Math.max(...[a,b,c].map(p=>p.lair.army.fort.there));const v=d.view();
 assert.equal(v.list.filter(f=>f.owner).length,2);assert.equal([a,b,c].filter(p=>p.view().me.why==="limit").length,1);
 const free=v.list.find(f=>!f.owner).id;await assert.rejects(d.act(`fort-send:${free}:${all}`),/lair_unavailable/);
});
test("whoever leaves the clan leaves the stronghold, a closed clan loses it, nobody loses warriors",async()=>{
 const w=world([A,B]),[a,b]=w.players;w.roll=winning(5);await a.act("fort-send:1:"+all);a.arrive();await b.act("fort-send:2:"+all);
 a.clan=null;assert.deepEqual([a.view().me.phase,a.view().me.why,a.view().list[0].owner],["back","left",null]);w.now=a.view().me.at;assert.equal((await a.act("fort-home")).why,"left");
 b.arrive();w.clans=w.clans.filter(c=>c.id!==B);b.clan=null;assert.equal(b.view().list[1].owner,null);assert.equal(b.view().me.why,"left");
 // Damaged or lost rows: the squad simply walks home.
 w.rows=[1,2,3,4].map(id=>({id,state:id===2?{squads:"x"}:{}}));const err=console.error;console.error=()=>{};try{assert.equal((await b.act("fort-home")).wounded,0);}finally{console.error=err;}assert.equal(headcount(b.lair.army),40);
});
test("bad orders are refused before anything is saved",async()=>{
 const w=world([A,null,A]),[a,b,c]=w.players,before=JSON.stringify([a.lair,b.lair,w.rows]);
 for(const x of ["fort-send:0:0.3.0","fort-send:5:0.3.0","fort-send:1","fort-send:1:3.0","fort-send:01:0.3.0","fort-back:1","fort-home:x"])await assert.rejects(a.act(x),/invalid_request/,x);
 for(const x of ["fort-send:1:0.2.0","fort-send:1:1.3.0","fort-home","fort-back"])await assert.rejects(a.act(x),/lair_unavailable/,x);
 await assert.rejects(b.act("fort-send:1:"+all),/lair_unavailable/);
 c.lair.levels.den=2;await assert.rejects(c.act("fort-send:1:"+all),/lair_unavailable/);c.lair.levels.den=3;c.energy=19;await assert.rejects(c.act("fort-send:1:"+all),/insufficient_energy/);
 assert.equal(JSON.stringify([a.lair,b.lair,w.rows]),before);
 delete a.tx.readForts;await assert.rejects(a.act("fort-send:1:"+all),/lair_unavailable/);
 await c.act("move:"+cells[100]).catch(()=>{});
});
test("the land of the own stronghold gives a quarter more, within the daily limit",async()=>{
 const w=world([A,A,B]),[a,b,c]=w.players;w.roll=winning(5);await a.act("fort-send:1:"+all);a.arrive();
 const p=placesAt(w.now).find(x=>landOf(x.cell)===1&&["mine","wood"].includes(x.kind)),q=placesAt(w.now).find(x=>landOf(x.cell)===2&&["mine","wood"].includes(x.kind));
 const power={attack:20*4+200,defense:280,carry:40},want=bonus=>marchOffer(p,b.lair.map.home,power,leftToday(null,w.now),40,w.now,bonus).loot;
 await b.act(`march:${p.id}:${all}`);assert.deepEqual(b.lair.army.march.loot,want(FORT.bonus));assert.ok(want(FORT.bonus).gold+want(FORT.bonus).wood>want(0).gold+want(0).wood);
 await c.act(`march:${q.id}:${all}`);assert.ok(c.lair.army.march.loot.gold<=500);
 const rich=marchOffer(p,0,{attack:1,defense:1,carry:99999},leftToday(null,w.now),9999,w.now,25).loot;assert.ok(rich.gold<=500&&rich.wood<=800);
});
test("the snapshot and the map answer pass the checks of the page; old saves open unchanged",async()=>{
 const w=world([A]),[a]=w.players;assert.equal(cleanLair(newLair(T)).army.fort,null);
 await a.act("fort-send:4:0.3.0");assert.deepEqual(validateLair(lairView(a.lair,w.now,1,undefined,undefined,{map:true})).army.fort,{f:4,n:3,start:T,there:a.lair.army.fort.there});
 const read=createMapService({verifySession:async()=>({provider:"telegram",subject:"7"}),memory:memoryOf(()=>({...districtRows(w),forts:w.raw(a)}))});
 assert.ok(isForts((await read({proof:"x",area:"75.75.124.124"})).forts));assert.throws(()=>fortWorld({}),/invalid_database_response/);
 assert.throws(()=>cleanLair({...a.lair,army:{...a.lair.army,fort:{f:9}}}),/invalid_lair_state/);
 // A long siege keeps the rows small: twenty squads and a full log.
 const big=fortWorld(w.raw(a));assert.equal(guardsOf(big.forts[0]),150);assert.equal(settleForts(big,T).income.size,0);
});
