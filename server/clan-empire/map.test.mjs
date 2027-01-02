import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {newLair,cleanLair,lairView} from "./lair/rules.mjs";
import {emptyArmy,squadPower,UNITS,UNIT} from "./lair/army.mjs";
import {createLairService} from "./lair/service.mjs";
import {cleanMap,spendDay,createDistrictMemory,createMapService,parseArea,reopens} from "./lair/map.mjs";
import {districtRows,districtTx,memoryOf} from "./district-fixture.mjs";
import {movedHome,movedLair,oldPoint} from "./lair/old-map.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
import {validateLair} from "../../release/clan-empire-preview/lair-view.mjs";
import {nextDay,sideBySide,sideHomes,staggered,SIZE,DAY,WAVE,GAP,CAPACITY,SECTORS,SLOTS,PALACE,BOSS_SPOTS,bossCell,bossCells,KINDS,DAILY,NEED,placesAt,isLive,goneAt,pointOf,canLive,isOpen,blockOf,pickHome,tooClose,fitHome,near,openIn,groundOf,sectorOf,crowdOf,zone,walk,at,marchOffer,headGold,leftToday,squadOf} from "../../release/clan-empire-preview/map-world.mjs";
import {homeClash} from "../../release/clan-empire-preview/map-rules.mjs";
import {moonOf,moonRoad} from "../../release/clan-empire-preview/moon.mjs";
const T=1800000000000,army=(units,extra={})=>({...emptyArmy(),units:{scout:0,guard:0,fang:0,...units},...extra});
const at2=at;
const find=(kind,level=1,now=T)=>placesAt(now).find(p=>p.kind===kind&&p.level===level);
// Rows of all players come from their saved lairs, exactly as in the SQL.
function world(n=1){
 const w={now:T,roll:0,players:Array.from({length:n},()=>({lair:null,gold:1000,energy:50,stock:{}}))};
 w.players.forEach((p,i)=>{
  const tx={lockCharacter:async()=>({state:{totalXp:0,health:100,healthAt:T,energy:p.energy,energyAt:w.now},rules:DEFAULT_RULES}),serverTime:async()=>w.now,readLair:async()=>structuredClone(p.lair),
   saveLair:async v=>{assert.ok(JSON.stringify(v).length<4096);p.lair=JSON.parse(JSON.stringify(v));},saveState:async s=>{p.energy=s.energy;},readEquipmentBonuses:async()=>({strength:0,defense:0,endurance:0}),
   creditGold:async(k,g)=>{assert.match(k,/^lair:/);p.gold+=g;},gainMaterial:async(k,g)=>{p.stock[k]=(p.stock[k]??0)+g;},
   ...districtTx(w,p),readMates:async()=>p.mates??[]};
  if(w.closed)delete tx.lockHomes;
  const act=createLairService({random:()=>w.roll,verifySession:async()=>({provider:"telegram",subject:"7"}),store:{transaction:(_,fn)=>fn(tx)}});
  p.act=(command,requestId=randomUUID())=>act({proof:"p",command,requestId});
  p.start=async units=>{await p.act("found");p.lair.levels.barracks=5;p.lair.army=army(units);await p.act("settle");};
 });
 return w;
}
const seeded=(n=1)=>()=>(n=n*48271%2147483647)/2147483647,everySector=[...Array(SECTORS).keys()];
test("the land never changes under the homes of players",()=>{
 // Different numbers means places moved: extend the map, do not reshuffle it. Those on a road stepped aside once.
 assert.deepEqual([0,9,18,27].map(s=>[groundOf(s).belt,groundOf(s).rocks[0].cell,groundOf(s).sites[0][0]]),[["green",4611,210],["green",5229,5239],["yellow",10465,13870],["red",15683,15296]]);
 const all=[];
 for(const s of everySector){
  const {belt,rocks,sites}=groundOf(s),cells=[...rocks.map(r=>r.cell),...sites.flat()];all.push(...cells);
  assert.ok(cells.every(c=>sectorOf(c)===s&&zone(c)===belt&&!canLive(c)));
 }
 assert.equal(new Set([...all,...PALACE.cells,...BOSS_SPOTS.flatMap(bossCells)]).size,all.length+24+36);
 assert.deepEqual(["green","yellow","red"].map(b=>everySector.filter(s=>groundOf(s).belt===b).length),[48,12,4]);
});
test("places move in waves, never stand on each other, and grow with the district",()=>{
 const none=Array(SECTORS).fill(0),full=everySector.map(s=>groundOf(s).belt==="green"?21:0);
 assert.ok(placesAt(T,none).length>=500);const many=placesAt(T,full);assert.ok(many.length>=1700&&many.length<=1900,String(many.length));
 assert.ok(everySector.every(s=>openIn(s,0,0)>=8&&openIn(s,99,CAPACITY)<=SLOTS[groundOf(s).belt].length));
 for(let i=0;i<30;i++){
  const now=T+i*WAVE/4,live=placesAt(now,full),next=placesAt(now+WAVE,full);
  assert.equal(new Set(live.map(p=>p.cell)).size,live.length);assert.equal(live.length,many.length);
  for(const p of live){
   assert.ok(isLive(p.id,now)&&goneAt(p.id)>now&&goneAt(p.id)<=now+WAVE&&!canLive(p.cell));assert.deepEqual(pointOf(p.id),p);
   assert.equal(isLive(p.id,goneAt(p.id)-1),true);assert.equal(isLive(p.id,goneAt(p.id)),false);
   const z=zone(p.cell);assert.ok(z==="green"?p.level<3&&p.kind!=="vault":p.level===(z==="red"?4:3));
  }
  const at0=new Set(live.map(p=>p.cell));assert.ok(next.every(p=>!at0.has(p.cell)));
 }
 for(const id of ["s64.0.1","s0.27.1","s01.0.1","s1.0.01","s1.0.-1","s1.0.1000000","s1.0","w1.1","p5","x5.1.7","x1.5.7","x1.1.40000","",null])assert.equal(pointOf(id),null,String(id));
 assert.equal(isLive("x1.1.700",T),false);assert.equal(goneAt("x1.1.700"),0);
});
test("a squad that left on the small map comes home with its loot",async()=>{
 const w=world(),[a]=w.players;await a.start({scout:5});const p=oldPoint("p1");
 a.lair.map.home=700;a.lair.map.used=[["p3",T+5]];a.lair.army.march={p:"p1",units:{scout:4,guard:0,fang:0},start:T-9,there:T-5,leave:T+5,end:T+9,chance:100,loot:{gold:7,wood:0,materials:{}}};a.lair.army.units.scout=1;
 const {map,army,...rest}=structuredClone(a.lair);a.lair=movedLair(a.lair);
 assert.deepEqual([a.lair.map.home,a.lair.map.used,pointOf(a.lair.army.march.p).kind,pointOf(a.lair.army.march.p).level],[movedHome(700),[],p.kind,p.level]);
 assert.deepEqual([{...a.lair,map:0,army:0},{...a.lair.army.march,p:0},a.lair.army.units],[{...rest,map:0,army:0},{...army.march,p:0},army.units],"only coordinates change");
 cleanLair(a.lair);w.now=T+9;const back=await a.act("collect");assert.equal(back.loot.gold,7);assert.equal(a.lair.army.units.scout,5);
});
test("every cell of the small map finds a free place, far enough from the others",()=>{
 const homes=[];for(let c=0;c<900;c++){const x=c%30,y=Math.floor(c/30);if(Math.min(x,y,29-x,29-y)<8)homes.push(movedHome(c));}
 assert.ok(homes.every(isOpen));for(let i=0;i<homes.length;i++)for(let j=0;j<i;j++)assert.ok(near(homes[i],homes[j])>=GAP);
});
test("a thousand players find homes of their own with work nearby, and the next one is told the district is full",()=>{
 const homes=[],random=seeded(5);
 for(let i=0;i<CAPACITY;i++){const c=pickHome(homes,random);assert.ok(canLive(c)&&!tooClose(c,homes),String(i));homes.push(c);}
 const crowd=crowdOf(homes),green=everySector.filter(s=>groundOf(s).belt==="green").map(s=>crowd[s]);assert.ok(Math.max(...green)-Math.min(...green)<=6,green.join());
 const places=placesAt(T,crowd);for(const h of homes)assert.ok(places.some(p=>walk(h,p.cell)<=180000));
 assert.equal(pickHome(homes,random),null);
 // Each covers four open cells with its own among them, and no two lairs share one.
 const blocks=homes.map(blockOf);assert.ok(blocks.every((b,i)=>b.free&&b.cells.includes(homes[i])&&b.cells.every(isOpen)));assert.equal(new Set(blocks.flatMap(b=>b.cells)).size,4*CAPACITY);
 for(let i=0;i<homes.length;i++)for(let j=0;j<i;j++)assert.ok(near(homes[i],homes[j])>=GAP);
});
test("players may build wall to wall, but two lairs never share a cell",()=>{
 const homes=[];for(let c=3*SIZE+3;homes.length<300;c++){if(c%SIZE>40){c+=SIZE-38;continue;}if(canLive(c)&&!tooClose(c,homes))homes.push(c);}
 const blocks=homes.map(blockOf);assert.equal(new Set(blocks.flatMap(b=>b.cells)).size,4*homes.length);
 assert.ok(homes.filter((h,i)=>blocks.some((b,j)=>j!==i&&b.cells.some(c=>blocks[i].cells.some(o=>near(o,c)===1&&(at(o).x===at(c).x||at(o).y===at(c).y))))).length>200,"most of them touch");
 assert.ok(homes.every(h=>tooClose(h,[h])));
 // A tap on free land finds the square that covers it and touches nobody's.
 let found=0;for(let c=0;c<20*SIZE;c++){const f=fitHome(c,homes);if(f===null)continue;found++;assert.ok(canLive(f)&&!tooClose(f,homes)&&blockOf(f).cells.includes(c));}
 assert.ok(found>500);const random=seeded(9),next=pickHome(homes,random);assert.ok(homes.every(h=>near(h,next)>=GAP),"a newcomer still gets room");
});
test("the page counts a squad exactly like the server",()=>{
 for(const units of [{scout:3,guard:7,fang:2},{scout:3,guard:0,fang:2,raider:9}]){const bonus={attack:13,defense:9};
 assert.deepEqual(squadOf(UNITS.map(id=>({n:units[id]??0,...UNIT[id]})),bonus),squadPower(units,bonus));}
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
 await assert.rejects(b.act(`march:${p.id}:5.0.0`),/place_taken/);
 await assert.rejects(a.act("collect"),/lair_unavailable/);
 w.now=m.end;const wood=a.lair.wood,back=await a.act("collect");
 assert.equal(back.won,true);assert.equal(back.wounded,0);assert.equal(back.loot.wood,m.loot.wood);assert.ok(m.loot.wood>0&&a.lair.wood>=wood+m.loot.wood);
 assert.deepEqual([a.lair.army.units.scout,a.lair.army.march],[10,null]);
 await assert.rejects(a.act("collect"),/lair_unavailable/);
 assert.equal(reopens(m),goneAt(p.id));
 for(const now of [w.now,goneAt(p.id)-1,goneAt(p.id)]){w.now=now;for(const x of [a,b])await assert.rejects(x.act(`march:${p.id}:5.0.0`),/lair_unavailable|place_taken/);}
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
 for(const c of ["march:p99:3.0.0","march:w1.5:3.0.0","march:x1.1.700:3.0.0","march:s1.1.9999999:3.0.0",`march:${p}:3.0`,`march:${p}:03.0.0`,`march:${p}:-3.0.0`,"move:40000","move:07","move:","move:5:","move:5:x","move:5:05000","settle:1","collect:x"])await assert.rejects(a.act(c),/invalid_request/,c);
 for(const c of [`march:${p}:2.0.0`,`march:${find("mine",1,T+WAVE).id}:3.0.0`,`march:s1.1.999999:3.0.0`,`march:${p}:5.0.0`,`march:${p}:3.1.0`,"move:"+PALACE.cell,"move:"+find("mine").cell])await assert.rejects(a.act(c),/lair_unavailable/,c);
 for(const c of [b.lair.map.home,[-1,1,-SIZE,SIZE,SIZE+1,-SIZE-1].map(n=>b.lair.map.home+n).find(c=>canLive(c)&&tooClose(c,[b.lair.map.home]))])await assert.rejects(a.act("move:"+c),/cell_taken/);
 assert.equal(JSON.stringify(a.lair),before);
 const free=pickHome([a.lair.map.home,b.lair.map.home],seeded(3));
 assert.equal((await a.act("move:"+free)).home,free);
 const next=pickHome([a.lair.map.home,b.lair.map.home],seeded(8));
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
 const day={d:Math.floor(T/DAY),gold:500,wood:800,items:20,ore:20};
 assert.deepEqual(leftToday(day,T),{gold:0,wood:0,items:0,ore:0});assert.deepEqual(leftToday(day,T+DAY),DAILY);
 assert.deepEqual(marchOffer(find("wood"),0,power,leftToday(day,T)).loot,{gold:0,wood:0,materials:{}});
 assert.equal(NEED.length,5);
});
test("the view shows the asked part of the district, hides strength and survives a damaged neighbour",async()=>{
 const p=find("mine"),m={p:p.id,start:T,there:T+10,leave:T+20,end:T+30,units:{scout:9},chance:44,loot:{gold:7}},none={shield:null,struck:null,march:null,strike:null,squad:null,boss:null,clan:null,role:null};
 const row=(key,subject,name,home,more)=>({...none,key,subject,name,den:2,build:null,home,...more});
 const players=[row("a","7","A",2020,{den:3,build:{id:"den",to:4,end:T-1},march:m,clan:"c",role:"leader"}),row("b","8","B",2030,{clan:"c",role:"member"}),row("d","9","D",39000,{clan:"c",role:"member"}),row("e","10","E",39100),row("f","11","F",-4)];
 const world={now:T,players,clans:{c:{name:"Стая",crest:1}},forts:{me:null,clan:null,forts:[1,2,3,4].map(id=>({id,state:{}})),clans:[],members:[]},taken:[[p.id,T+99],["s0.1.1",T-1]]};
 let reads=0,at=0;const waits=[],memory=createDistrictMemory({clock:()=>at,wait:async ms=>{waits.push(ms);at+=ms;},query:async()=>{reads++;return {rows:[{world}]};}}),verifySession=async()=>({provider:"telegram",subject:"7"}),read=createMapService({verifySession,memory});
 const {y}=at2(p.cell),area=`0.0.99.${Math.min(99,y+20)}`,v=await read({proof:"x",area:area+":all"}),flag={name:"Стая",crest:1,mine:true};
 assert.deepEqual(v.players,[{name:"A",home:2020,level:4,clan:flag,me:true,march:{p:p.id,start:T,there:T+10,leave:T+20,end:T+30}},{name:"B",home:2030,level:2,clan:flag}]);
 assert.deepEqual([v.mates.map(x=>x.name),v.homes,v.crowd.reduce((a,n)=>a+n,0)],[["B","D"],[2020,2030,39000,39100],4]);
 assert.deepEqual(v.closed,at2(p.cell).x<100&&y<100?[[p.id,T+99]]:[]);assert.ok(!JSON.stringify(v).includes('"subject"')&&!JSON.stringify(v).includes('"key"'));
 // One reading serves everybody for four seconds; an order asks for a fresh one after a second.
 at=3999;const later=await read({proof:"y",area});assert.deepEqual([reads,later.now,later.homes],[1,T+3999,undefined]);
 at=4000;await Promise.all([read({proof:"x",area}),read({proof:"y",area})]);assert.equal(reads,2);
 // Whoever gave an order waits for a reading made after it; the others keep the common one.
 at=4500;memory.stale("x");await read({proof:"y",area});assert.deepEqual([reads,waits],[2,[]]);await read({proof:"x",area});assert.deepEqual([reads,waits,at],[3,[500],5000]);await read({proof:"x",area});assert.equal(reads,3);
 for(const bad of [undefined,"","0.0.200.5","5.0.4.9","0.0.100.0","0.0.1","0.0.1.1:x"]){assert.equal(parseArea(bad),null);await assert.rejects(read({proof:"x",area:bad}),/invalid_request/);}
 await assert.rejects(createMapService({verifySession,memory:memoryOf(()=>null)})({proof:"x",area}),/invalid_credentials/);
});
test("old lairs open unchanged and the map stays hidden until the database has it",async()=>{
 const old=newLair(T);assert.equal(cleanLair(old).map,null);
 assert.equal(lairView(old,T,1).map,undefined);
 assert.deepEqual(validateLair(lairView(old,T,1,undefined,undefined,{map:true})).map,{home:null});
 const w=world();await w.players[0].start({scout:5});await w.players[0].act(`march:${find("mine").id}:4.0.0`);
 const v=validateLair(lairView(w.players[0].lair,T,1,undefined,undefined,{map:true}));
 assert.deepEqual([v.army.march.n,v.army.used,v.map.moved],[4,5,false]);
 const x=world();x.closed=true;assert.throws(()=>cleanLair({...old,map:{home:99999}}),/invalid_lair_state/);
});
test("only palace holders can move into yellow and newcomers always start in green",async()=>{
 const {landOf}=await import("../../release/clan-empire-preview/fort-world.mjs");let inside=0;
 for(let c=0;c<SIZE*SIZE;c++)if(landOf(c)){
  inside++;assert.equal(canLive(c),false);
  if(canLive(c,true))for(const n of blockOf(c).cells){
   assert.equal(zone(n),"yellow");assert.ok(!groundOf(sectorOf(n)).solid.has(n));
  }
 }
 assert.equal(inside,10000);for(let i=0;i<100;i++)assert.equal(landOf(pickHome([],seeded(i+1))),0);
});

test("a horn preserves work time, the return leg and the reserved harvest",async()=>{
 const w=world(),[a]=w.players;await a.start({scout:5});
 a.lair.haste={horn:2,feather:0,rain:0,d:0,n:0};
 await a.act("march:"+find("mine").id+":5.0.0");
 const m=a.lair.army.march;
 await a.act("haste:horn:take-out:"+m.there);
 const k=a.lair.army.march;
 assert.equal(k.leave-k.there,m.leave-m.there);assert.equal(k.end-k.leave,m.end-m.leave);
 w.now=k.there;await assert.rejects(a.act("haste:horn:take-back:"+k.end),/lair_unavailable/);
 w.now=k.leave;await a.act("haste:horn:take-back:"+k.end);
 w.now=a.lair.army.march.end;assert.deepEqual((await a.act("collect")).loot,m.loot);
});
test("only BASTET returns once from the test row to her original free lot",async()=>{
 const {payLairRewards,restoreCandidate}=await import("./lair/service.mjs");
 const map={home:13922,aligned:true,moved:true,day:null,used:[],calm:T};
 const before={...newLair(T),map,last:{id:"old"}};
 let state=before;
 const forts=n=>({me:"a",members:[{k:"a",n,c:"A"}],clans:[],forts:[]});
 const tx={lockCharacter:async()=>true,readLair:async()=>state,saveLair:async v=>{state=v;},serverTime:async()=>T,
  readForts:async()=>forts("BASTET"),lockHomes:async()=>[14322,14722],readStrikes:async()=>[]};
 assert.ok(restoreCandidate(map,"BASTET"));
 for(const home of [14717,14322,14722,13923])assert.ok(!restoreCandidate({...map,home},"BASTET"));
 for(const name of ["WolfQueen","-Centurion-"])assert.ok(!restoreCandidate(map,name));
 assert.ok(!restoreCandidate({...map,aligned:false},"BASTET"));
 for(const change of [{readForts:async()=>forts("WolfQueen")},{lockHomes:async()=>[14718]},{readStrikes:async()=>[{}]}]){
  assert.equal(await payLairRewards({...tx,...change},false,true),false);
  assert.equal(state,before);
 }
 assert.equal(await payLairRewards(tx,false,true),true);
 assert.deepEqual(state,{...before,map:{...map,home:14717,testReturned:true}});
 state.map.home=13922;
 assert.equal(await payLairRewards({...tx,saveLair:assert.fail},false,true),false);
});

test("the server accepts a full edge in all four directions and protects active sites",async()=>{
 const {sideHomes}=await import("../../release/clan-empire-preview/map-world.mjs");
 const w=world(2),[a,b]=w.players;await a.start({});await b.start({});
 b.lair.map.home=621;a.mates=["k1"];
 const before=a.lair;
 for(const cell of sideHomes(621,[621])){
  a.lair=before;assert.equal((await a.act("move:"+cell)).home,cell);
 }
 a.lair=before;
 let site;
 for(let h=500;h<4000&&!site;h++)if(canLive(h)){
  for(const c of sideHomes(h,[h]))if(c!==null&&blockOf(c).seasonal&&!homeClash(c)){
   const times=Array.from({length:36},(_,i)=>T+i*WAVE);
   const live=t=>placesAt(t).some(p=>blockOf(c).cells.includes(p.cell)&&isLive(p.id,t,8));
   const on=times.find(live),off=times.find(t=>!placesAt(t).some(p=>blockOf(c).cells.includes(p.cell)));
   if(on&&off){site={h,c,on,off};break;}
  }
 }
 assert.ok(site);b.lair.map.home=site.h;w.now=site.on;
 await assert.rejects(a.act("move:"+site.c),/cell_taken/);
 w.now=site.off;a.mates=[];await assert.rejects(a.act("move:"+site.c),/lair_unavailable/);
 a.mates=["k1"];assert.equal((await a.act("move:"+site.c)).home,site.c);
 // The river: free land by the old rules, closed by the new ones.
 const river=[...Array(9000).keys()].find(c=>canLive(c)&&homeClash(c)==="water");
 a.lair=before;await assert.rejects(a.act("move:"+river),/cell_taken/);assert.equal(a.lair,before);
});

test("places that stepped off the roads leave every lair its footprint and nobody settles on them",()=>{
 let came=0,empty=0;
 for(const s of everySector){
  const g=groundOf(s),stands=new Set(g.sites.flat());came+=g.came.size;
  for(const c of g.left){assert.ok(g.solid.has(c)&&!stands.has(c)&&!canLive(c));}
  for(const c of g.came){assert.ok(!g.solid.has(c)&&stands.has(c)&&!canLive(c,true));const b=blockOf(c);if(zone(c)!=="red"&&!b.seasonal)empty++;}
 }
 assert.ok(came>700&&came<1000,String(came));assert.ok(empty<came*.2,String(empty));
});
test("a newcomer is kept away from bad ground",()=>{
 const shun=c=>at(c).x%2;let odd=0;for(let n=1;n<=40;n++)odd+=at(pickHome([],seeded(n),shun)).x%2;assert.ok(odd<=2,String(odd));
});

test("a lair in a river, on a bridge or on a road steps aside once, by itself and for free",async()=>{
 const {firmGround,payLairRewards,shaky}=await import("./lair/service.mjs"),all=[...Array(SIZE*SIZE).keys()],quiet={army:0},tx={lockHomes:async()=>[],readStrikes:async()=>[]};
 const far=(a,b)=>{const p=at(blockOf(a).cells[0]),q=at(blockOf(b).cells[0]);return Math.hypot(p.x-q.x,p.y-q.y);};
 let n=0,sum=0,most=0,stay=0;for(const home of all.filter(c=>canLive(c,true)&&homeClash(c)).filter((_,i)=>i%29===0)){
  const map={home,moved:false,calm:5},next=await firmGround(tx,map,quiet);n++;if(next===map){stay++;continue;}
  assert.ok(canLive(next.home,true)&&!shaky(next)&&zone(next.home)===zone(home));assert.deepEqual({...next,home},map);sum+=far(home,next.home);most=Math.max(most,far(home,next.home));
  assert.equal(await firmGround(tx,next,quiet),next);
 }
 assert.ok(n>150&&stay===0&&sum/n<4,JSON.stringify({n,stay,mean:sum/n,most}));
 const home=all.find(c=>canLive(c)&&homeClash(c)==="water"),map={home};
 for(const k of ["march","strike","boss","guard","fort"])assert.equal(await firmGround(tx,map,{[k]:{}}),map);
 assert.equal(await firmGround({...tx,readStrikes:async()=>[{}]},map,quiet),map);
 const good={home:621};assert.equal(await firmGround({},good,quiet),good);assert.equal(shaky(null),false);assert.equal(shaky({home:null}),false);
 // Somebody already lives on the nearest square.
 const first=(await firmGround(tx,map,quiet)).home,second=(await firmGround({...tx,lockHomes:async()=>[first]},map,quiet)).home;assert.ok(!tooClose(second,[first]));
 // Beside a clanmate it stays beside them when there is good ground.
 let kept=0,pairs=0;for(const h of all.filter(c=>canLive(c)&&homeClash(c)).filter((_,i)=>i%40===0)){
  const mate=sideHomes(h,[h]).find(c=>c!==null&&!homeClash(c));if(mate===undefined)continue;
  const next=await firmGround({...tx,lockHomes:async()=>[mate],readMates:async()=>["m"],lockTarget:async()=>({row:{key:"m"}})},{home:h},quiet);pairs++;kept+=sideBySide(next.home,mate);assert.ok(!staggered(next.home,[mate]));}
 assert.ok(pairs>20&&kept/pairs>.6,kept+"/"+pairs);
 // The whole way, as the server does it when the owner opens the game.
 let state={...newLair(T),map:{home,aligned:true,moved:true,day:null,used:[],calm:T}},saved=0;
 const full={...tx,lockCharacter:async()=>true,readLair:async()=>state,saveLair:async v=>{state=v;saved++;},serverTime:async()=>T,readForts:async()=>({me:"a",members:[{k:"a",n:"W",c:"A"}],clans:[],forts:[]})};
 assert.equal(await payLairRewards(full,false,true),true);assert.equal(state.map.home,first);assert.equal(await payLairRewards(full,false,true),false);assert.equal(saved,1);
});
test("ore has a daily count of its own: hides and meat never take its place, and it never passes its limit",()=>{
 const d=Math.floor(T/DAY),day=x=>({d,gold:148,wood:0,items:DAILY.items,...x}),find=kind=>placesAt(T).find(p=>p.kind===kind&&p.level===4),power={attack:210,defense:234,carry:56},offer=(kind,x,now=T)=>marchOffer(find(kind),0,power,leftToday(x,now),36,now).loot;
 // A day saved before the change has no ore in it: the whole count is free.
 assert.deepEqual(offer("mine",day()),{gold:216,wood:0,materials:{ore:4}});assert.deepEqual(offer("beast",day()).materials,{});
 assert.deepEqual(offer("mine",day({items:0,ore:DAILY.ore})),{gold:216,wood:0,materials:{}});assert.deepEqual(offer("mine",day({ore:DAILY.ore-3})).materials,{ore:3});assert.ok(offer("beast",day({items:0,ore:DAILY.ore})).materials.hide>0);
 // Ten marches in turn: every kind stops at its own limit.
 let now=null;for(let i=0;i<10;i++)for(const kind of ["beast","mine"])now=spendDay(now,offer(kind,now),T);
 assert.deepEqual([now.items,now.ore],[DAILY.items,DAILY.ore]);
 const next=nextDay(T);assert.ok(next>T&&next-T<=DAY&&next%DAY===0);assert.equal(leftToday(now,next-1).ore,0);assert.deepEqual(leftToday(now,next),DAILY);assert.equal(nextDay(next),next+DAY);
 const s={home:4040,moved:true,day:now,used:[]};assert.deepEqual(cleanMap(s).day,now);assert.deepEqual(cleanMap({...s,day:day()}).day,day());assert.throws(()=>cleanMap({...s,day:{...now,ore:-1}}));
});
