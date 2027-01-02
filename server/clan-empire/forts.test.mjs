import {PRICES} from "./prices.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {newLair,cleanLair,lairView} from "./lair/rules.mjs";
import {UNIT,emptyArmy,headcount,squadPower} from "./lair/army.mjs";
import {NO_FORTS,districtRows,districtTx,freeCells,memoryOf} from "./district-fixture.mjs";
import {createLairService} from "./lair/service.mjs";
import {createMapService} from "./lair/map.mjs";
import {heraldsOf,newsOf,clanForts,fortWorld,fortsView,guardsOf,settleForts} from "./lair/forts.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
import {validateLair} from "../../release/clan-empire-preview/lair-view.mjs";
import {FORT,FORTS,FORT_PRIZE,fortWalk,gatherings,isForts,landOf,siegeForecast,siegeHurt} from "../../release/clan-empire-preview/fort-world.mjs";
import {PALACE,BOSS_SPOTS,bossCell,bossCells,at,SECTORS,SIZE,blockOf,fitHome,canLive,groundOf,placesAt,marchOffer,leftToday,zone} from "../../release/clan-empire-preview/map-world.mjs";
const T=1800000000000,HOUR=3600000,MINUTE=60000,cells=freeCells(),A=randomUUID(),B=randomUUID();
// Everything the database keeps; players only through the real service.
function world(clans){
 const w={now:T,rows:[1,2,3,4].map(id=>({id,state:{}})),clans:[{id:A,name:"Серые",crest:1,gold:0,wood:0},{id:B,name:"Reds",crest:2,gold:0,wood:0}],locks:0};
 w.raw=p=>structuredClone({me:p?.key,clan:p?.clan??null,forts:w.rows,clans:w.clans.map(({id,name,crest})=>({id,name,crest})),members:w.players.filter(o=>o.clan).map(o=>({k:o.key,c:o.clan,n:o.name}))});
 w.players=clans.map((clan,i)=>{
  const p={key:randomUUID(),clan,name:"W"+i,energy:100,crystals:60,lair:{...newLair(T),levels:{den:3,sawmill:1,store:1,barracks:5},army:{...emptyArmy(),units:{scout:0,guard:20,fang:20}},map:{home:cells[i*7],moved:true,day:null,used:[]}}};
  const tx={lockCharacter:async()=>({state:{totalXp:0,health:100,healthAt:T,energy:p.energy,energyAt:w.now},rules:DEFAULT_RULES}),serverTime:async()=>w.now,readLair:async()=>structuredClone(p.lair),
   saveLair:async v=>{assert.ok(JSON.stringify(v).length<4096);p.lair=JSON.parse(JSON.stringify(v));},saveState:async s=>{p.energy=s.energy;},readEquipmentBonuses:async()=>({strength:0,defense:0,endurance:0}),
   debitCrystals:async(_,n)=>{if(p.crystals<n)throw Error("insufficient_crystals");p.crystals-=n;},
   ...districtTx(w,p),readForts:async lock=>{if(lock)w.locks++;return w.raw(p);},
   saveForts:async({forts,income})=>{assert.equal(forts.length,4);w.rows=JSON.parse(JSON.stringify(forts));for(const i of income){const c=w.clans.find(x=>x.id===i.c);c.gold+=i.gold;c.wood+=i.wood;}}};
  if(w.closed)delete tx.readForts;
  const act=createLairService({random:()=>.5,verifySession:async()=>({provider:"telegram",subject:"7"}),store:{transaction:(_,fn)=>fn(tx)}});
  p.paid=[];tx.creditPrize=async(...x)=>{p.paid.push(x);};p.tx=tx;p.act=(command,requestId=randomUUID())=>act({proof:"p",command,requestId});
  p.arrive=()=>{w.now=Math.max(w.now,p.lair.army.fort.there);};
  p.view=()=>fortsView(w.raw(p),w.now);
  return p;
 });
 return w;
}
const all="0.20.20";
test("one palace stands in the very middle, the boss walks around it, nothing else touches either",()=>{
 assert.equal(FORTS.length,1);assert.equal(PALACE.cells.length,PALACE.wide*PALACE.deep);
 const p=PALACE.cells.map(at),mid=k=>(Math.min(...p.map(c=>c[k]))+Math.max(...p.map(c=>c[k]))+1)/2;assert.deepEqual([mid("x"),mid("y")],[SIZE/2,SIZE/2]);
 const all=[...PALACE.cells,...BOSS_SPOTS.flatMap(bossCells)],busy=new Set(Array.from({length:SECTORS},(_,s)=>groundOf(s)).flatMap(g=>[...g.sites.flat(),...g.rocks.map(r=>r.cell)]));
 assert.equal(new Set(all).size,24+4*9);for(const c of all)assert.ok(landOf(c)===1&&!busy.has(c)&&!canLive(c));
 assert.deepEqual([0,1,2,3,4].map(bossCell),[...BOSS_SPOTS,BOSS_SPOTS[0]]);
 assert.ok(cells.every(c=>landOf(c)===0));assert.ok(placesAt(T).filter(p=>zone(p.cell)!=="green").every(p=>landOf(p.cell)===1));
});
test("a pack takes a stronghold, reinforces it, earns for the treasury and comes home whole",async()=>{
 const w=world([A,A,B]),[a,b]=w.players;
 assert.equal(a.view().list[0].guards,FORT.guards);assert.equal(a.view().me,null);
 const id=randomUUID(),sent=await a.act("fort-send:1:"+all,id);assert.deepEqual(await a.act("fort-send:1:"+all,id),sent);
 assert.equal(sent.end,T+fortWalk(a.lair.map.home,FORTS[0].cell));assert.equal(a.energy,100-FORT.energy);assert.equal(headcount(a.lair.army),40);
 await assert.rejects(a.act("fort-send:1:0.3.0"),/lair_unavailable/);await assert.rejects(a.act("fort-back"),/lair_unavailable/);await assert.rejects(a.act("fort-home"),/lair_unavailable/);
 assert.deepEqual([a.view().me.phase,a.view().moving.length,a.view().list[0].coming[0].clan.mine],["going",1,true]);
 a.arrive();const v=a.view();assert.ok(isForts(v));assert.deepEqual([v.me.phase,v.list[0].owner.name,v.list[0].owner.mine,v.list[0].squads.length],["in","Серые",true,1]);assert.equal(v.list[0].truce,w.now+FORT.truce);assert.equal(w.players[2].view().list[0].owner.mine,undefined);
 for(const x of [a.key,A,B])assert.ok(!JSON.stringify(v).includes(x));
 await b.act("fort-send:1:"+all);b.arrive();const took=v.list[0].truce-FORT.truce;assert.equal(a.view().list[0].squads.length,2);
 w.now=took+10*HOUR+5;assert.deepEqual(clanForts(w.raw(a),w.now),{gold:10*FORT.gold,wood:10*FORT.wood,held:[1]});
 await assert.rejects(a.act("fort-home"),/lair_unavailable/);const back=await a.act("fort-back");assert.deepEqual([w.clans[0].gold,w.clans[0].wood],[800,1200]);
 assert.equal(clanForts(w.raw(a),w.now).gold,0,"paid once");
 assert.equal(a.view().me.phase,"back");await assert.rejects(a.act("fort-home"),/lair_unavailable/);w.now=back.end;
 const home=await a.act("fort-home");assert.deepEqual([home.why,home.wounded],["recall",Math.floor(40*siegeHurt(280,FORT.guards)/100)]);assert.equal(headcount(a.lair.army),40);assert.equal(a.lair.army.fort,null);assert.equal(a.view().me,null);
 // The last squad leaves, the stronghold is free again and its guards return.
 await b.act("fort-back");assert.deepEqual([a.view().list[0].owner,a.view().list[0].guards],[null,FORT.guards]);
});
test("a lost attack still wears the guards down, and half of the wounded never come back",async()=>{
 const w=world([A]),[a]=w.players;await a.act("fort-send:1:0.20.0");a.arrive();
 const v=a.view();assert.equal(v.list[0].owner,null);assert.equal(v.list[0].guards,FORT.guards*FORT.tired);assert.deepEqual([v.me.phase,v.me.why,v.list[0].log[0].won],["back","lost",false]);
 w.now=v.me.at;const home=await a.act("fort-home");assert.deepEqual([home.wounded,home.dead],[4,3]);assert.equal(headcount(a.lair.army),37);
});
test("a squad on its way before the change, or sent to defend, loses nobody",async()=>{
 const w=world([A]),[a]=w.players;await a.act("fort-send:1:0.20.0");assert.equal(a.lair.army.fort.mortal,true);delete a.lair.army.fort.mortal;a.arrive();
 w.now=a.view().me.at;const home=await a.act("fort-home");assert.deepEqual([home.wounded,home.dead],[7,undefined]);assert.equal(headcount(a.lair.army),40);
 const x=world([A,A]),[p,q]=x.players;await p.act("fort-send:1:"+all);p.arrive();await q.act("fort-send:1:0.3.0");assert.equal(q.lair.army.fort.mortal,undefined);
});
test("another clan waits for the truce, then beats everybody inside at once",async()=>{
 const w=world([A,A,B,B]),[a,b,c,d]=w.players;await a.act("fort-send:1:"+all);a.arrive();const truce=w.now+FORT.truce;
 await assert.rejects(c.act("fort-send:1:"+all),/lair_unavailable/);assert.equal(c.lair.army.fort??null,null);
 await b.act("fort-send:1:0.20.0");b.arrive();w.now=truce;
 // One squad of 280 against 249 + 200: too little. Two of them arrive within the same minutes: one army.
 const inside=a.view().list[0].squads.reduce((n,s)=>n+s.defense,0);assert.ok(inside>280&&inside<560);
 await c.act("fort-send:1:"+all);w.now+=MINUTE;await d.act("fort-send:1:"+all);d.arrive();c.arrive();const v=c.view();
 assert.deepEqual([v.list[0].owner.name,v.list[0].owner.mine,v.list[0].squads.length,v.list[0].log[0].won,v.list[0].log.length],["Reds",true,2,true,2]);
 for(const p of [a,b]){assert.equal(p.view().me.why,"driven");w.now=Math.max(w.now,p.view().me.at);}
 assert.equal((await a.act("fort-home")).wounded,Math.floor(40*(FORT.hurt.lost+siegeHurt(280,FORT.guards))/100));assert.equal(headcount(a.lair.army),40,"a defender loses nobody");await b.act("fort-home");assert.equal(headcount(b.lair.army),40);
});
test("the four strongholds of old are closed: paid until now, everybody home unhurt, the palace is free",async()=>{
 const w=world([A,A,B,B]),[a,b,c,d]=w.players,u={scout:0,guard:20,fang:20},squad=(p,start,there,f=0)=>({k:p.key,c:p.clan,n:p.name,h:p.lair.map.home,u,a:100,d:100,start,there,r:5,f});
 for(const [p,f] of [[a,2],[b,3],[c,4],[d,1]]){p.lair.army.units={scout:0,guard:0,fang:0};p.lair.army.fort={f,units:u,start:T-9*HOUR,there:p===b?T+HOUR:T-8*HOUR};}
 const old=(clan,x)=>({clan,since:T-8*HOUR,paid:T-3*HOUR-5,truce:0,tired:0,squads:[],coming:[],gone:[],log:[],...x});
 w.rows=[{id:1,state:old(null,{gone:[{k:d.key,n:d.name,h:d.lair.map.home,at:T-2*HOUR,road:HOUR,hurt:50,why:"limit"}]})},{id:2,state:old(A,{squads:[squad(a,T-9*HOUR,T-8*HOUR,3)]})},{id:3,state:old(null,{coming:[squad(b,T-HOUR,T+HOUR)]})},{id:4,state:old(B,{squads:[squad(c,T-9*HOUR,T-8*HOUR)]})}];
 const v=a.view();assert.ok(isForts(v));assert.deepEqual([v.list.length,v.list[0].owner,v.list[0].guards,v.me.phase,v.me.why,v.moving.length],[1,null,FORT.guards,"back","recall",0]);
 assert.equal(validateLair(lairView(a.lair,T,1,undefined,undefined,{map:true})).army.fort.f,1);
 for(const [p,why,hurt] of [[a,"recall",0],[b,"recall",0],[c,"recall",0],[d,"left",20]]){const r=await p.act("fort-home");assert.deepEqual([r.why,r.wounded],[why,hurt]);assert.equal(headcount(p.lair.army),40);assert.equal(p.view().me,null);}
 assert.deepEqual(w.clans.map(x=>[x.gold,x.wood]),[[60,90],[60,90]]);assert.deepEqual(w.rows.slice(1).map(r=>r.state),[{},{},{}]);
 await a.act("fort-send:1:"+all);a.arrive();assert.equal(a.view().list[0].owner.name,"Серые");await assert.rejects(a.act("fort-send:2:"+all),/invalid_request/);
});
test("whoever leaves the clan leaves the stronghold, a closed clan loses it, nobody loses warriors",async()=>{
 const w=world([A,B]),[a,b]=w.players;await a.act("fort-send:1:"+all);a.arrive();
 a.clan=null;assert.deepEqual([a.view().me.phase,a.view().me.why,a.view().list[0].owner],["back","left",null]);w.now=a.view().me.at;assert.equal((await a.act("fort-home")).why,"left");
 await b.act("fort-send:1:"+all);b.arrive();assert.equal(b.view().list[0].owner.name,"Reds");w.clans=w.clans.filter(c=>c.id!==B);b.clan=null;assert.equal(b.view().list[0].owner,null);assert.equal(b.view().me.why,"left");
 // Damaged or lost rows: the squad simply walks home.
 w.rows=[1,2,3,4].map(id=>({id,state:id===1?{squads:"x"}:{}}));const err=console.error;console.error=()=>{};try{assert.equal((await b.act("fort-home")).wounded,0);}finally{console.error=err;}assert.equal(headcount(b.lair.army),40);
});
test("bad orders are refused before anything is saved",async()=>{
 const w=world([A,null,A]),[a,b,c]=w.players,before=JSON.stringify([a.lair,b.lair,w.rows]);
 for(const x of ["fort-send:0:0.3.0","fort-send:2:0.3.0","fort-send:1","fort-send:1:3.0","fort-send:01:0.3.0","fort-back:1","fort-home:x"])await assert.rejects(a.act(x),/invalid_request/,x);
 for(const x of ["fort-send:1:0.2.0","fort-send:1:1.3.0","fort-home","fort-back"])await assert.rejects(a.act(x),/lair_unavailable/,x);
 await assert.rejects(b.act("fort-send:1:"+all),/lair_unavailable/);
 c.lair.levels.den=2;await assert.rejects(c.act("fort-send:1:"+all),/lair_unavailable/);c.lair.levels.den=3;c.energy=19;await assert.rejects(c.act("fort-send:1:"+all),/insufficient_energy/);
 assert.equal(JSON.stringify([a.lair,b.lair,w.rows]),before);
 delete a.tx.readForts;await assert.rejects(a.act("fort-send:1:"+all),/lair_unavailable/);
 await c.act("move:"+cells[100]).catch(()=>{});
});
test("the land of the own stronghold gives a quarter more, within the daily limit",async()=>{
 const w=world([A,A,B]),[a,b,c]=w.players;await a.act("fort-send:1:"+all);a.arrive();
 const p=placesAt(w.now).find(x=>landOf(x.cell)===1&&["mine","wood"].includes(x.kind));
 const power={attack:20*4+200,defense:280,carry:40},want=bonus=>marchOffer(p,b.lair.map.home,power,leftToday(null,w.now),40,w.now,bonus).loot;
 await b.act(`march:${p.id}:${all}`);assert.deepEqual(b.lair.army.march.loot,want(FORT.bonus));assert.ok(want(FORT.bonus).gold+want(FORT.bonus).wood>want(0).gold+want(0).wood);
 assert.equal(c.view().list[0].owner.mine,undefined);
 const rich=marchOffer(p,0,{attack:1,defense:1,carry:99999},leftToday(null,w.now),9999,w.now,25).loot;assert.ok(rich.gold<=500&&rich.wood<=800);
});
test("the snapshot and the map answer pass the checks of the page; old saves open unchanged",async()=>{
 const w=world([A]),[a]=w.players;assert.equal(cleanLair(newLair(T)).army.fort,null);
 await a.act("fort-send:1:0.3.0");assert.deepEqual(validateLair(lairView(a.lair,w.now,1,undefined,undefined,{map:true})).army.fort,{f:1,n:3,units:[0,3,0],start:T,there:a.lair.army.fort.there});
 const read=createMapService({verifySession:async()=>({provider:"telegram",subject:"7"}),memory:memoryOf(()=>({...districtRows(w),forts:w.raw(a)}))});
 assert.ok(isForts((await read({proof:"x",area:"75.75.124.124"})).forts));assert.throws(()=>fortWorld({}),/invalid_database_response/);
 assert.throws(()=>cleanLair({...a.lair,army:{...a.lair.army,fort:{f:9}}}),/invalid_lair_state/);
 // A long siege keeps the rows small: twenty squads and a full log.
 const big=fortWorld(w.raw(a));assert.equal(guardsOf(big.forts[0]),150);assert.equal(settleForts(big,T).income.size,0);
});
test("a squad on its way to the palace is seen in the middle even when its lair is far away",async()=>{
 const {createMapService}=await import("./lair/map.mjs"),home=[...cells].sort((a,b)=>a-b)[0],key="k1",A1="11111111-1111-4111-8111-aaaaaaaaaaaa",u={scout:0,guard:0,fang:9};
 const squad={k:key,c:A1,n:"Z",h:home,u,a:9,d:9,start:T-60000,there:T+60000,r:5,f:0},state={palace:true,clan:null,since:0,paid:0,truce:0,tired:0,squads:[],coming:[squad],gone:[],log:[]};
 const w={now:T,from:T,rows:[{key,name:"Z",home,den:3,subject:"9"}],crowd:[1],homes:[home],taken:new Map(),struck:new Map(),banner:()=>null,raw:{forts:{forts:[{id:1,state},...[2,3,4].map(id=>({id,state:{}}))],clans:[{id:A1,name:"A",crest:1}],members:[{k:key,c:A1,n:"Z"}]}}};
 const read=area=>createMapService({verifySession:async()=>({provider:"telegram",subject:"1"}),memory:{read:async()=>w}})({proof:"x",area});
 assert.deepEqual((await read("95.95.105.105")).players.map(p=>p.home),[home]);
 state.coming=[];assert.deepEqual((await read("95.95.105.105")).players,[]);
});
test("every wolf of the clan that took the palace gets the prize once in a lifetime, within a week",async()=>{
 const w=world([A,A,B,A,null]),[a,b,c,late,alone]=w.players;
 await assert.rejects(b.act("fort-prize"),/lair_unavailable/);await a.act("fort-send:1:"+all);await assert.rejects(a.act("fort-prize"),/lair_unavailable/);a.arrive();
 const took=w.now;assert.equal(b.view().prize,took+FORT_PRIZE.wait);assert.ok(isForts(b.view()));assert.equal(c.view().prize,undefined);
 const id=randomUUID(),wood=b.lair.wood,r=await b.act("fort-prize",id);assert.deepEqual(await b.act("fort-prize",id),r);
 assert.deepEqual(b.paid,[["palace:first",1000,15]]);assert.ok(b.lair.wood-wood>=100);assert.equal(cleanLair(b.lair).palace,true);assert.equal(lairView(b.lair,w.now,1,{strength:1,defense:1,endurance:1}).palace,true);
 await assert.rejects(b.act("fort-prize"),/lair_unavailable/);for(const p of [c,alone])await assert.rejects(p.act("fort-prize"),/lair_unavailable/);
 // The other clan takes it: its own wolves are paid, and the first clan keeps its week.
 w.now=took+FORT.truce;await c.act("fort-send:1:"+all);c.arrive();assert.equal(c.view().list[0].owner.mine,true);await c.act("fort-prize");assert.equal(c.paid.length,1);
 await a.act("fort-prize");assert.equal(a.paid.length,1);
 w.now=took+FORT_PRIZE.wait;assert.equal(late.view().prize,undefined);await assert.rejects(late.act("fort-prize"),/lair_unavailable/);
 // Taken again: whoever has been paid already gets nothing more.
 await b.act("fort-send:1:"+all);b.arrive();assert.equal(b.view().list[0].owner.mine,true);await assert.rejects(b.act("fort-prize"),/lair_unavailable/);await late.act("fort-prize");assert.equal(late.paid.length,1);
 await assert.rejects(a.act("fort-prize:1"),/invalid_request/);
});
test("part of the squad goes home, the rest hold the palace, and nobody is lost on the way",async()=>{
 const w=world([A]),[a]=w.players;
 await assert.rejects(a.act("fort-part:0.1.0"),/lair_unavailable/);
 await a.act("fort-send:1:"+all);await assert.rejects(a.act("fort-part:0.1.0"),/lair_unavailable/,"still on the way");a.arrive();
 const before=a.view().list[0].squads[0].defense,saved=JSON.stringify(a.lair),{d:strong,a:force}=w.rows[0].state.coming[0];
 for(const bad of ["fort-part:0.0.0","fort-part:0.21.0","fort-part:1.0.0","fort-part:0.20.18","fort-part:0.20.20"])await assert.rejects(a.act(bad),/lair_unavailable/,bad);
 for(const bad of ["fort-part","fort-part:1.2","fort-part:01.0.0","fort-part:0.1.0:0"])await assert.rejects(a.act(bad),/invalid_request/,bad);
 assert.equal(JSON.stringify(a.lair),saved);
 const id=randomUUID(),out=await a.act("fort-part:0.5.15",id);assert.deepEqual(await a.act("fort-part:0.5.15",id),out,"sent once");
 assert.equal(out.end,w.now+fortWalk(a.lair.map.home,FORTS[0].cell));
 // 20 guards and 20 fangs: 280 of defense; 15 and 5 of them: 170. One fight is behind them.
 const v=a.view().list[0];assert.equal(v.squads[0].n,20);assert.equal(v.squads[0].defense,Math.floor(Math.floor(strong*170/280)*(100-siegeHurt(force,FORT.guards))/100));assert.ok(v.squads[0].defense<before&&v.owner.mine);
 assert.deepEqual(a.lair.army.fort.units,{scout:0,guard:15,fang:5});assert.equal(headcount(a.lair.army),40);
 const l=validateLair(JSON.parse(JSON.stringify(lairView(a.lair,w.now,1,undefined,undefined,{map:true}))));assert.deepEqual(l.army.fort.units,[0,15,5]);assert.deepEqual([l.army.parts[0].n,l.army.parts[0].end,l.army.used],[20,out.end,40]);
 // At the gate the healthy are free at once, the one with a wound lies down.
 w.now=out.end;const army=lairView(a.lair,w.now,1,undefined,undefined,{map:true}).army;
 assert.equal(army.parts,undefined);assert.equal(army.units.reduce((n,u)=>n+u.ready,0),18);assert.equal(army.units.reduce((n,u)=>n+u.hurt,0),2);assert.equal(army.used,40);assert.ok(army.healAt>w.now);
 // Only five groups may be on the road, then the rest are called home as before.
 for(let i=0;i<5;i++)await a.act("fort-part:0.1.0");await assert.rejects(a.act("fort-part:0.1.0"),/lair_unavailable/);
 const back=await a.act("fort-back");assert.equal(a.view().list[0].owner,null);w.now=back.end;await a.act("fort-home");assert.equal(headcount(a.lair.army),40);assert.equal(a.lair.army.parts,undefined);
});
test("up to three squads of one wolf help the palace and come home by themselves",async()=>{
 const w=world([A,B]),[a,b]=w.players;
 const walk=()=>a.lair.army.fort.there-a.lair.army.fort.start;
 await a.act("fort-send:1:0.5.15");a.arrive();assert.equal(a.energy,80);
 const first=await a.act("fort-send:1:0.10.0");assert.equal(a.lair.army.more.length,1);assert.deepEqual(a.view().mine.map(x=>[x.w,x.phase]),[[0,"in"],[1,"going"]]);
 await a.act("fort-send:1:0.0.5");await assert.rejects(a.act("fort-send:1:0.5.0"),/lair_unavailable/,"three at most");assert.equal(a.energy,40);assert.equal(headcount(a.lair.army),40);
 w.now=first.end;let v=a.view().list[0];assert.deepEqual(v.squads.map(s=>[s.n,s.me]),[[20,true],[10,true],[5,true]]);assert.ok(isForts(a.view()));
 const shown=validateLair(lairView(a.lair,w.now,1,undefined,undefined,{map:true,clans:true})).army;assert.deepEqual([shown.fort.n,...shown.more.map(k=>[k.w,k.n])],[20,[1,10],[2,5]]);
 // A part leaves the first squad that can spare it; all are called home together.
 await a.act("fort-part:0.3.0");assert.equal(a.lair.army.fort.units.guard,2);
 const back=await a.act("fort-back");assert.equal(a.view().list[0].owner,null);await assert.rejects(a.act("fort-home"),/lair_unavailable/);
 // While those walk home there is no place for a fourth, but when they are back all are counted.
 await assert.rejects(a.act("fort-send:1:0.3.0"),/lair_unavailable/);w.now=back.end;await a.act("fort-home");
 assert.equal(headcount(a.lair.army),40);assert.equal(a.lair.army.fort,null);assert.equal(a.lair.army.more,undefined);assert.equal(a.view().mine,undefined);assert.ok(walk);
});
test("a new squad sets out while the beaten one is still walking home, and each keeps its own wounds",async()=>{
 const w=world([A,B]),[a,b]=w.players;await a.act("fort-send:1:0.10.0");a.arrive();assert.equal(a.view().mine[0].why,"lost");
 await a.act("fort-send:1:0.0.20");assert.deepEqual(a.view().mine.map(x=>[x.w,x.phase]),[[0,"back"],[1,"going"]]);
 w.now=a.lair.army.more[0].there;assert.equal(a.view().list[0].owner.mine,true);
 const home=await a.act("fort-home");assert.deepEqual([home.why,home.wounded>0,home.dead>0],["lost",true,true]);
 assert.equal(a.lair.army.fort.w,1);assert.equal(a.lair.army.more,undefined);assert.equal(headcount(a.lair.army),40-home.dead);assert.equal(a.view().me.phase,"in");assert.ok(b);
 const id=randomUUID(),sent=await a.act("fort-send:1:0.3.0",id);assert.deepEqual(await a.act("fort-send:1:0.3.0",id),sent);assert.equal(a.lair.army.more[0].w,undefined);
});
test("the report tells both clans who fought, with what strength and what it cost",async()=>{
 const w=world([A,A,B,null]),[a,a2,b,c]=w.players;await a.act("fort-send:1:"+all);a.arrive();
 let r=a.view().list[0].log[0].report;assert.deepEqual([r.side,r.foe,r.n,r.duels.length,r.duels[0].d,r.duels[0].won],["atk",null,40,1,FORT.guards,true]);
 await a2.act("fort-send:1:0.3.0");a2.arrive();w.now=a.view().list[0].truce;await b.act("fort-send:1:0.20.10");b.arrive();
 // Whoever was beaten off sees the own squads only; the defenders see both sides.
 r=b.view().list[0].log[0].report;assert.deepEqual([r.side,r.foe,r.hidden,r.duels,r.left,r.d,r.rest],["atk","Серые",true,[],0,undefined,undefined]);assert.deepEqual([r.hurt,r.dead,r.force],[10,5,[{name:"W2",n:30,a:r.a,hurt:10,dead:5}]]);
 {const own=a.view().list[0].log[0].report;assert.equal(own.hidden,undefined);assert.deepEqual(own.duels.map(d=>[d.name,d.won]),[["W0",false],["W1",false]]);assert.ok(r.a>=180&&r.a<=own.d);assert.equal(own.d,own.duels[0].d+own.duels[1].d);}
 assert.equal(a.view().list[0].log[0].report.side,"def");assert.equal(a.view().list[0].log[0].report.left,2);assert.equal(c.view().list[0].log[0].report,undefined);assert.ok(isForts(b.view())&&isForts(c.view()));
 const text=JSON.stringify([a.view(),b.view()]);for(const p of w.players)assert.ok(!text.includes(p.key));for(const id of [A,B])assert.ok(!text.includes(id));
 const home=b.view().me.at;w.now=home;const out=await b.act("fort-home");assert.deepEqual([out.wounded+(out.dead??0)>=r.hurt,out.dead],[true,r.dead]);
});
test("the clans hear of a battle once, and whoever has said no hears nothing",async()=>{
 const w=world([A,A,B]),[a,a2,b]=w.players;await a.act("herald:uk");await a2.act("herald:off");assert.equal(a.lair.herald,"uk");
 assert.equal(lairView(a.lair,w.now,1,undefined,undefined,{map:true,clans:true}).herald,"uk");await assert.rejects(a.act("herald:xx"),/invalid_request/);
 const now=()=>settleForts(fortWorld(w.raw(a)),w.now).world;assert.deepEqual(heraldsOf(now(),A),[{k:a.key,l:"uk"}]);assert.deepEqual(heraldsOf(now(),B),[{k:b.key,l:"ru"}]);
 await a.act("fort-send:1:"+all);a.arrive();const got=newsOf(now(),w.now,HOUR/2);assert.equal(got.news.length,1);assert.equal(newsOf(got.world,w.now,HOUR/2),null);assert.equal(newsOf(now(),w.now+HOUR,HOUR/2),null);
});

test("yellow moves require the current palace holder, even on paid confirmation",async()=>{
 const w=world([A,A,B,null]),[a,b,c,d]=w.players;
 for(const p of w.players)p.lair.map.moved=false;
 const target=x=>{let cell=SIZE*50+x;while(!canLive(cell,true))cell++;assert.equal(zone(cell),"yellow");return cell;};
 const first=target(53),next=target(80),last=target(120);
 assert.equal(fitHome(first,[]),null);
 assert.equal(fitHome(first,[],true),first);
 assert.ok(blockOf(first).cells.every(n=>zone(n)==="yellow"));
 assert.equal(fitHome(first,[first],true),null);
 await assert.rejects(b.act("move:"+first),/lair_unavailable/);
 await a.act("fort-send:1:"+all);a.arrive();
 for(const p of [c,d])await assert.rejects(p.act("move:"+first),/lair_unavailable/);
 await assert.rejects(b.act("move:"+PALACE.cell),/lair_unavailable/);
 assert.equal((await b.act("move:"+first)).home,first);
 const charges=[];b.tx.debitCrystals=async(key,n)=>charges.push(n);
 assert.equal((await b.act("move:"+next+":"+PRICES.move)).home,next);
 await a.act("fort-back");
 await assert.rejects(b.act("move:"+last+":"+PRICES.move),/lair_unavailable/);
 assert.deepEqual(charges,[PRICES.move]);assert.equal(b.lair.map.home,next);
 assert.equal((await b.act("move:"+cells[25]+":"+PRICES.move)).home,cells[25]);
});

test("one horn targets one palace wave, partial and full returns keep their own clocks",async()=>{
 const w=world([A]),[a]=w.players;
 a.lair.haste={horn:3,feather:0,rain:0,d:0,n:0};
 await a.act("fort-send:1:"+all);
 const post=a.lair.army.fort,road=post.there-post.start;
 const cmd="haste:horn:fort-out:"+post.there;
 await a.act(cmd);assert.equal(a.lair.army.fort.there,w.now);
 assert.equal(a.view().me.phase,"in");
 await assert.rejects(a.act(cmd),/lair_unavailable/);
 const part=await a.act("fort-part:0.3.0");
 assert.equal(part.end,w.now+road);
 await a.act("haste:horn:part0-back:"+part.end);
 const back=await a.act("fort-back");assert.equal(back.end,w.now+road);
 await a.act("haste:horn:fort-back:"+back.end);
 assert.equal(a.view().me.at,w.now);
 await a.act("fort-home");assert.equal(headcount(a.lair.army),40);assert.equal(a.lair.haste.horn,0);
});

test("the horn selects the correct palace squad even with identical arrival times",async()=>{
 const w=world([A]),[a]=w.players;
 a.lair.haste={horn:1,feather:0,rain:0,d:0,n:0};
 await a.act("fort-send:1:0.5.15");a.arrive();
 const {end}=await a.act("fort-send:1:0.5.0");
 await a.act("fort-send:1:0.0.5");
 await a.act("haste:horn:fort2-out:"+end);
 assert.deepEqual(a.lair.army.more.map(q=>q.there),[end,w.now]);
 assert.deepEqual(a.view().mine.map(q=>[q.w,q.phase]),[[0,"in"],[1,"going"],[2,"in"]]);
});

// The palace with given squads: each {k, c, a, d, there, n}; nothing is saved between the looks unless told so.
const hold=({clan=null,squads=[],coming=[],more={}})=>{
 const squad=(s,i)=>({k:s.k??"p"+i,c:s.c,n:s.k??"p"+i,h:cells[i],u:{scout:0,guard:0,fang:s.n??20},a:s.a??1,d:s.d??1,start:(s.there??T-HOUR)-1000000,there:s.there??T-HOUR,r:1,f:s.f??0,...(s.b===undefined?{}:{b:s.b}),...(s.w?{w:s.w}:{})});
 const list=[...squads,...coming],state={palace:true,clan,since:clan?T-HOUR:0,paid:clan?T-HOUR:0,truce:0,tired:0,squads:squads.map(squad),coming:coming.map((s,i)=>squad(s,i+squads.length)),gone:[],log:[],...more};
 const raw=rows=>({me:"p0",clan:A,clans:[{id:A,name:"A",crest:1},{id:B,name:"B",crest:2}],members:list.map((s,i)=>({k:s.k??"p"+i,c:s.c,n:s.k??"p"+i})),forts:rows});
 return {at:(now,rows=[{id:1,state}])=>settleForts(fortWorld(raw(rows)),now).world,raw,state};
};
test("strength alone decides: one squad never beats three that stand together, however often it is asked",()=>{
 // The battle that asked for this rule: 266 against 364, 175 and 211.
 const inside=[{k:"Den",c:B,n:42,d:364},{k:"Queen",c:B,n:17,d:175},{k:"Bastet",c:B,n:26,d:211}],one={k:"Dark",c:A,n:26,a:266,there:T};
 for(let i=0;i<300;i++){const f=hold({clan:B,squads:inside,coming:[one]}).at(T+i).forts[0];assert.deepEqual([f.clan,f.squads.length,f.log[0].won,f.log[0].a,f.log[0].d],[B,3,false,266,750]);}
 const f=hold({clan:B,squads:inside,coming:[one]}).at(T).forts[0];
 // The attackers go home with 35 per cent of wounds; inside everybody is hurt by the strength of the enemy.
 assert.deepEqual([f.gone[0].why,f.gone[0].hurt,siegeHurt(750,266)],["lost",35,7]);assert.deepEqual(f.squads.map(s=>s.b),[7,7,7]);
 // Exactly as strong is not stronger.
 assert.equal(hold({clan:B,squads:inside,coming:[{...one,a:750}]}).at(T).forts[0].clan,B);assert.equal(hold({clan:B,squads:inside,coming:[{...one,a:751}]}).at(T).forts[0].clan,A);
});
test("squads of a clan that come within minutes strike as one army when the last of them is there",()=>{
 const inside=[{c:B,d:700}],mates=[{k:"x",c:A,a:300,there:T},{k:"y",c:A,a:300,there:T+3*MINUTE},{k:"z",c:A,a:200,there:T+FORT.join}],late={k:"l",c:A,a:900,there:T+FORT.join+1};
 const h=hold({clan:B,squads:inside,coming:mates});
 // The first waits at the walls: no battle yet, nobody walks home, the map keeps it at the gate.
 const wait=h.at(T+MINUTE).forts[0];assert.deepEqual([wait.coming.length,wait.log.length],[3,0]);
 const v=fortsView(h.raw([{id:1,state:h.state}]),T+MINUTE);assert.ok(isForts(v));assert.deepEqual(v.list[0].coming.map(s=>[s.till??null,s.attack]),[[T+FORT.join,300],[T+FORT.join,300],[null,200]]);
 assert.ok(v.moving.every(m=>m.leave===T+FORT.join&&m.end===m.leave+m.there-m.start));
 const f=h.at(T+FORT.join).forts[0];assert.deepEqual([f.clan,f.since,f.squads.length,f.log.length,f.log[0].a,f.log[0].force.map(x=>x.name),f.log[0].with.length],[A,T+FORT.join,3,1,800,["x","y","z"],2]);
 // Whoever is later than that is on its own, or simply walks in.
 assert.deepEqual(gatherings([late,...mates]).map(g=>g.length),[3,1]);
 const won=hold({clan:B,squads:inside,coming:[...mates,late]}).at(T+HOUR).forts[0];assert.deepEqual([won.clan,won.squads.length,won.log.length],[A,4,1]);
 const weak=hold({clan:B,squads:[{c:B,d:850}],coming:[...mates,late]}).at(T+HOUR).forts[0];assert.deepEqual(weak.log.map(e=>[e.won,e.a]),[[true,900],[false,800]]);
 // Two clans never fight side by side, and the second finds the shield of the first.
 const two=hold({coming:[{k:"x",c:A,a:200,there:T},{k:"y",c:B,a:200,there:T+1}]}).at(T+HOUR).forts[0];assert.deepEqual([two.clan,two.log.length,two.gone[0].why],[A,1,"truce"]);
 // A squad that waits while another clan takes the palace turns back before the new shield, and not before it was raised.
 const shut=hold({coming:[{k:"x",c:A,a:200,there:T},{k:"y",c:A,a:200,there:T+4*MINUTE},{k:"z",c:B,a:200,there:T+MINUTE}]}).at(T+HOUR).forts[0];
 assert.deepEqual([shut.clan,shut.gone.map(g=>[g.k,g.why,g.at])],[B,[["x","truce",T+MINUTE],["y","truce",T+4*MINUTE]]]);
});
test("help that walks in while the enemy gathers counts, and every look at the palace tells the same story",()=>{
 const game=hold({clan:B,squads:[{c:B,d:300}],coming:[{k:"x",c:A,a:200,there:T},{k:"y",c:A,a:200,there:T+4*MINUTE},{k:"h",c:B,d:150,there:T+2*MINUTE}]});
 const once=game.at(T+HOUR);assert.deepEqual([once.forts[0].clan,once.forts[0].log[0].d],[B,450]);
 let rows=[{id:1,state:game.state}];for(let t=T-MINUTE;t<=T+HOUR;t+=30000){const {id,...state}=game.at(t,rows).forts[0];rows=JSON.parse(JSON.stringify([{id,state}]));}
 const {paid:p1,...a}=rows[0].state,{id,paid:p2,...b}=once.forts[0];assert.deepEqual(a,JSON.parse(JSON.stringify(b)));assert.equal(p1,p2);assert.equal(id,1);
});
test("wounds follow the strength of the enemy, never pass the most and wear a palace down without luck",()=>{
 assert.deepEqual([siegeHurt(100,100),siegeHurt(100,50),siegeHurt(1000,10),siegeHurt(10,1000)],[FORT.hurt.won,FORT.hurt.won/2,0,FORT.hurt.won]);
 // Three wolves are no siege: they scratch nobody.
 assert.equal(hold({clan:B,squads:[{c:B,d:750}],coming:[{c:A,a:12,n:3,there:T}]}).at(T).forts[0].squads[0].b,0);
 // The same assault again and again: weaker each time, until the palace falls or the most is reached.
 const waves=Array.from({length:12},(_,i)=>({k:"w"+i,c:A,a:600,there:T+i*10*MINUTE})),f=hold({clan:B,squads:[{c:B,d:750}],coming:waves}).at(T+3*HOUR).forts[0];assert.equal(f.clan,A);assert.deepEqual(f.log.filter(e=>e.c===A).map(e=>e.won).reverse().slice(0,3),[false,false,true]);
 const held=hold({clan:B,squads:[{c:B,d:3000}],coming:Array.from({length:12},(_,i)=>({k:"w"+i,c:A,a:1190,there:T+i*10*MINUTE}))}).at(T+3*HOUR).forts[0];assert.equal(held.squads[0].b,FORT.hurt.most);assert.equal(held.clan,B);assert.equal(held.log.length,8);
 // Squads saved before this rule count five per cent for each of their fights.
 const old=hold({clan:A,squads:[{c:A,d:200,f:3}]});assert.equal(fortsView(old.raw([{id:1,state:old.state}]),T).list[0].squads[0].defense,170);
});
test("a siege of a hundred squads still leaves a small row, and the report names the strongest",()=>{
 const army=(c,n,k)=>Array.from({length:n},(_,i)=>({k:k+i,c,a:10+i,d:10+i,there:T+i}));
 const f=hold({clan:B,squads:army(B,100,"d").map(({there,...s})=>s),coming:army(A,100,"a")}).at(T+HOUR).forts[0],{id,...state}=f,log=f.log[0];
 assert.deepEqual([log.force.length,log.more,log.duels.length,log.rest,log.force[0].name,log.duels[0].name],[12,88,12,88,"a99","d99"]);assert.ok(JSON.stringify({...state,log:Array(8).fill(log)}).length<80000);assert.equal(id,1);
});
test("who stands in the palace is known to its clan and to paid scouts only",async()=>{
 const w=world([A,A,B,null]),[a,a2,b,c]=w.players;
 // The guards of an empty palace are no secret, and nobody pays to see them.
 assert.deepEqual([b.view().list[0].guards,b.view().list[0].hidden],[FORT.guards,undefined]);await assert.rejects(b.act("fort-spy:"+FORT.scout),/lair_unavailable/);
 await a.act("fort-send:1:"+all);a.arrive();await a2.act("fort-send:1:0.20.0");const help=a2.lair.army.fort.there;
 for(const p of [b,c]){const v=p.view(),f=v.list[0],text=JSON.stringify(v.list);assert.ok(isForts(v));assert.deepEqual([f.hidden,f.squads,f.coming,f.owner.name],[true,[],[],"Серые"]);assert.ok(!text.includes("defense")&&!text.includes("W1"),text);}
 assert.deepEqual([a.view().list[0].hidden,a.view().list[0].squads.length,a.view().list[0].coming.length],[undefined,1,1]);
 // The price must be the one the page has shown, and it is paid once for one answer.
 for(const bad of ["fort-spy:"+(FORT.scout-1),"fort-spy:0"])await assert.rejects(b.act(bad),/lair_unavailable/,bad);for(const bad of ["fort-spy","fort-spy:025","fort-spy:25:1","fort-spy:-25"])await assert.rejects(b.act(bad),/invalid_request/,bad);
 assert.equal(b.crystals,60);const id=randomUUID(),paid=await b.act("fort-spy:"+FORT.scout,id);assert.deepEqual(await b.act("fort-spy:"+FORT.scout,id),paid);assert.equal(b.crystals,60-FORT.scout);
 const shown=validateLair(lairView(b.lair,w.now,1,undefined,undefined,{map:true,threats:[]})).map.scout,real=a.view().list[0].squads;assert.deepEqual(shown,{at:w.now,clan:"Серые",n:1,wolves:40,defense:real[0].defense,fangs:50});
 // A later look costs again and sees the help that has come.
 w.now=help;await b.act("fort-spy:"+FORT.scout);assert.deepEqual([b.lair.map.scout.n,b.lair.map.scout.wolves,b.crystals],[2,60,60-2*FORT.scout]);
 const before=JSON.stringify(b.lair);await assert.rejects(b.act("fort-spy:"+FORT.scout),/insufficient_crystals/);assert.equal(JSON.stringify(b.lair),before);
 // Not for the own palace, nor without a clan or with a small lair.
 for(const p of [a,c])await assert.rejects(p.act("fort-spy:"+FORT.scout),/lair_unavailable/);
 b.crystals=60;b.lair.levels.den=2;await assert.rejects(b.act("fort-spy:"+FORT.scout),/lair_unavailable/);b.lair.levels.den=3;assert.equal(b.crystals,60);
 // It is forgotten after a day.
 w.now+=HOUR;await b.act("herald:uk");assert.ok(b.lair.map.scout);w.now+=24*HOUR;await b.act("herald:ru");assert.equal(b.lair.map.scout,undefined);
});
test("the card of the palace counts with what the scouts saw until the palace changes hands",async()=>{
 const {oddsText,scoutOf}=await import("../../release/clan-empire-preview/fort-view.mjs"),f={owner:{name:"Reds"},log:[{at:5,won:true},{at:20,won:false}]},seen={at:10,clan:"Reds",n:1,wolves:5,defense:300};
 assert.equal(scoutOf(f,seen),seen);assert.equal(scoutOf({...f,log:[{at:11,won:true}]},seen),null);assert.equal(scoutOf({...f,owner:{name:"Blues"}},seen),null);assert.equal(scoutOf({...f,owner:null},seen),null);assert.equal(scoutOf(f,undefined),null);
 assert.match(oddsText("ru",200,300,101),/200 \+ 101 = 301 · 🛡 300 · сил хватит/);assert.match(oddsText("ru",300,300),/300 · 🛡 300 · сил мало/);
 // The raiders are shown apart, on both sides; without them the line stays as it was.
 assert.match(oddsText("ru",357,192,0,67),/⚔️ 357 \+ 🏹 67 = 424 · 🛡 192 · сил хватит/);assert.match(oddsText("ru",300,290,0,0,20),/🛡 290 \+ 🏹 20 = 310 · сил мало/);assert.doesNotMatch(oddsText("ru",300,290),/🏹/);
 for(const l of ["ru","uk","en","fr","zh","ar"])assert.match(oddsText(l,300),/🛡 \? · \S/u);
});
test("raiders against the fangs of a palace: one army, the share of fangs, the same count as on the page",async()=>{
 const pack=(p,units)=>{p.lair.army.units={scout:0,guard:0,fang:0,...units};},rows=u=>["scout","guard","fang","raider"].map(id=>({id,n:u[id]??0,...UNIT[id]}));
 for(const [inside,outside,mate] of [[{fang:40},{raider:60},null],[{fang:20,guard:20},{raider:60},null],[{guard:40},{raider:60},null],[{fang:40},{raider:40},{raider:30}],[{raider:60},{fang:60},null],[{raider:40,fang:20},{fang:40,raider:20},{fang:30}]]){
  const w=world([A,B,B]),[a,b,c]=w.players,line=u=>["scout","guard","fang","raider"].map(id=>u[id]??0).join(".");for(const [p,u] of [[a,inside],[b,outside],[c,mate]])if(u)pack(p,u);
  await a.act("fort-send:1:"+line(inside));a.arrive();w.now+=FORT.truce;const spy=await b.act("fort-spy:"+FORT.scout),scout=validateLair(lairView(b.lair,w.now,1,undefined,undefined,{map:true,threats:[]})).map.scout;assert.ok(spy);
  if(mate)await c.act("fort-send:1:"+line(mate));const coming=b.view().list[0].coming,own=squadPower(b.lair.army.units,{attack:5,defense:0}).attack,guess=siegeForecast(rows(outside),own,coming,scout);
  await b.act("fort-send:1:"+line(outside));w.now=Math.max(b.lair.army.fort.there,c.lair.army.fort?.there??0)+FORT.join;
  const e=b.view().list[0].log[0],r=e.report,mine=a.view().list[0].log[0].report;assert.ok(isForts(b.view())&&isForts(a.view()));
  assert.deepEqual([mine.edge??0,mine.held??0],[guess.edge,guess.held]);assert.equal(mine.a,own+coming.reduce((n,s)=>n+s.attack,0)+guess.edge);assert.equal(mine.d,scout.defense+guess.held);assert.equal(e.won,mine.a>mine.d);
  // Beaten attackers learn neither the defense nor what it was made of.
  if(!e.won){assert.deepEqual([r.hidden,r.d,r.held,r.edge],[true,undefined,undefined,undefined]);assert.equal(r.a,mine.a-guess.edge);}else assert.deepEqual([r.edge??0,r.held??0],[guess.edge,guess.held]);
  const fangs=(inside.fang??0)/Object.values(inside).reduce((n,x)=>n+x,0);if(!mate&&outside.raider===60)assert.equal(guess.edge,Math.floor(own*.3*fangs));
 }
});
