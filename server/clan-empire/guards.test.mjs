import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {cleanLair,lairView,newLair} from "./lair/rules.mjs";
import {emptyArmy,headcount,total} from "./lair/army.mjs";
import {newHome} from "./lair/map.mjs";
import {applyStrikes,defenders,defenseView,guarded,guardsAt,guardRows,guardsView,strikeRows,threatsOf} from "./lair/strikes.mjs";
import {districtTx,freeCells} from "./district-fixture.mjs";
import {createLairService} from "./lair/service.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
import {validateLair} from "../../release/clan-empire-preview/lair-view.mjs";
import {GUARD,STRIKE,helpedDefense,strikeWalk} from "../../release/clan-empire-preview/map-world.mjs";
const T=1800000000000,HOUR=3600000,cells=freeCells(),warriors=u=>({...emptyArmy(),units:{scout:0,guard:0,fang:0,...u}});
// Player 0 raids, player 1 is the host, the others are clanmates of the host.
function world(...setups){
 const w={now:T,roll:.5,players:[]};
 w.players=setups.map((x,i)=>({key:randomUUID(),name:"P"+i,clan:i?"c":null,gold:1000,energy:100,lair:JSON.parse(JSON.stringify({...newLair(T),levels:{den:x.den??5,sawmill:1,store:5,barracks:5},wood:x.wood??0,army:warriors(x.units),map:newHome(cells[i])}))}));
 const at=key=>{const o=w.players.find(p=>p.key===key);return structuredClone([...w.players.filter(q=>q.lair.army.strike?.v===key).map(q=>({name:q.name,strike:q.lair.army.strike})),...w.players.filter(q=>q.lair.army.guard?.v===key&&q.clan&&q.clan===o.clan).map(q=>({name:q.name,guard:q.lair.army.guard}))]);};
 w.players.forEach(p=>{
  const save=(o,v)=>{assert.ok(Buffer.byteLength(JSON.stringify(v))<3900);o.lair=JSON.parse(JSON.stringify(v));},of=key=>w.players.find(q=>q.key===key);
  const tx={lockCharacter:async()=>({state:{totalXp:0,health:100,healthAt:T,energy:p.energy,energyAt:w.now},rules:DEFAULT_RULES}),serverTime:async()=>w.now,readLair:async()=>structuredClone(p.lair),saveLair:async v=>save(p,v),saveState:async s=>{p.energy=s.energy;},
   readEquipmentBonuses:async()=>({strength:0,defense:0,endurance:0}),raidDebit:async(key,at,safe,limit)=>{
    const target=w.players.find(r=>r.key===key);
    const gold=Math.min(limit,Math.floor(Math.max(0,target.gold-safe)*3/10));
    target.gold-=gold;return gold;
   },creditGold:async(k,g)=>{p.gold+=g;},debitGold:async(k,g)=>{p.gold-=g;},readStock:async()=>({}),gainMaterial:async()=>{},...districtTx(w,p),readStrikes:async()=>at(p.key),
   readMates:async()=>p.clan?w.players.filter(q=>q!==p&&q.clan===p.clan).map(q=>q.key):[],lockRival:async key=>({state:structuredClone(of(key)?.lair??null),strikes:at(key)}),
   saveRival:async(key,v)=>{assert.ok(p.lair.army.strike.v===key&&p.lair.army.strike.there<=w.now);save(of(key),v);},saveGuarded:async(key,v)=>{assert.ok(p.lair.army.guard.v===key&&p.lair.army.guard.end<=w.now);save(of(key),v);}};
  const act=createLairService({random:()=>w.roll,verifySession:async()=>({provider:"telegram",subject:"7"}),store:{transaction:(_,fn)=>fn(p.old?{...tx,saveGuarded:undefined}:tx)}});
  p.act=(command,requestId=randomUUID())=>act({proof:"p",command,requestId});
  p.view=()=>{const raw=at(p.key),rows=strikeRows(raw);return validateLair(lairView(applyStrikes(cleanLair(p.lair),rows,w.now),w.now,1,undefined,undefined,{map:true,threats:threatsOf(rows,w.now),guards:s=>guardsView(s,guardRows(raw),w.now),defense:s=>defenseView(s,guardRows(raw),w.now)}));};
  p.sum=()=>total(p.lair.army.units)+p.lair.army.hurt.reduce((n,h)=>n+total(h.units),0)+(p.lair.army.guard?total(p.lair.army.guard.units):0);
 });
 return w;
}
const to=(b,units,kind="guard")=>`${kind}:${b.lair.map.home}:${units}`,lose=/lair_unavailable/;
test("a squad goes, protects, comes home, whoever counts the raid first",async()=>{
 for(const first of ["host","raider","helper"]){
  const w=world({units:{fang:40}},{wood:2000,units:{guard:20}},{units:{guard:40}}),[a,b,c]=w.players,id=randomUUID();
  const sent=await c.act(to(b,"0.40.0"),id);assert.deepEqual(await c.act(to(b,"0.40.0"),id),sent);assert.equal(c.energy,100);
  assert.equal(sent.end-T,strikeWalk(c.lair.map.home,b.lair.map.home));assert.equal(headcount(c.lair.army),40);
  assert.deepEqual(b.view().map.guards,[{name:"P2",n:40,there:sent.end}]);assert.equal(c.view().army.guard.name,"P1");
  w.now=sent.end;const own=defenders(cleanLair(b.lair)),spy=(await a.act("spy:"+b.lair.map.home)).spy;assert.deepEqual([spy.help,spy.defense],[40,helpedDefense(own,400)]);assert.ok(spy.defense<=2*own&&spy.units[1]===20);
  // Forty fangs beat this lair alone, and lose to it with help: 400 against own defense.
  await a.act(to(b,"0.0.40","strike"));const k=a.lair.army.strike;
  w.roll=.9;w.now=k.there+1;
  if(first==="host")await b.act("dust-day");
  await c.act("guard-back");await assert.rejects(c.act("guard-back"),lose);await assert.rejects(c.act("guard-home"),lose);
  w.now=Math.max(k.end,c.lair.army.guard.end);
  const raid=async()=>a.act("regroup"),home=async()=>c.act("guard-home");
  const [r,h]=first==="helper"?[await home(),await raid()].reverse():[await raid(),await home()];
  const log=b.view().map.log[0];assert.equal(log.help,40);assert.equal(b.lair.map.log.length,1);
  assert.equal(h.wounded,Math.floor(40*(log.won?.3:.1)));assert.equal(r.won,log.won);assert.deepEqual(b.lair.map.helped,{});assert.equal(c.lair.army.guard,null);
  assert.deepEqual([a,b,c].map(p=>p.sum()),[40-(r.dead??0),20,40],"nobody appears or disappears");assert.deepEqual(b.view().map.guards,[]);
  await assert.rejects(c.act("guard-home"),lose);
 }
});
test("help turns a lost battle and doubles a defense at most",async()=>{
 const fight=async helpers=>{
  const w=world({units:{fang:60}},{wood:2000,units:{guard:20}},...Array(helpers).fill({units:{guard:60}})),[a,b,...c]=w.players;w.roll=.5;
  for(const p of c)await p.act(to(b,"0.60.0"));w.now=T+3*HOUR;await a.act(to(b,"0.0.60","strike"));w.now=a.lair.army.strike.end;return (await a.act("regroup")).won;
 };
 assert.equal(await fight(0),true);assert.equal(await fight(1),false);assert.deepEqual([helpedDefense(100,40),helpedDefense(100,900)],[140,200]);
});
test("a squad counts only while it stands there and belongs to the clan",async()=>{
 for(const how of ["late","gone","left"]){
  const w=world({units:{fang:40}},{units:{guard:10}},{units:{guard:20}}),[a,b,c]=w.players;
  if(how==="late"){await a.act(to(b,"0.0.40","strike"));w.now=T+1000;await c.act(to(b,"0.20.0"));if(c.lair.army.guard.there<=a.lair.army.strike.there)c.lair.army.guard.there=a.lair.army.strike.there+1;}
  else{await c.act(to(b,"0.20.0"));w.now=T+3*HOUR;await a.act(to(b,"0.0.40","strike"));if(how==="gone")await c.act("guard-back");else c.clan=null;}
  w.now=T+9*HOUR;await a.act("regroup");assert.equal(b.view().map.log[0].help,undefined,how);
  if(c.lair.army.guard.end===undefined)await c.act("guard-back");w.now=T+20*HOUR;assert.equal((await c.act("guard-home")).wounded,0);assert.equal(c.sum(),20);
 }
});
test("many raids wear a squad down, never below nothing",async()=>{
 const w=world({units:{fang:60}},{wood:2500,units:{guard:10}},{units:{guard:10}}),[a,b,c]=w.players;w.roll=0;
 await c.act(to(b,"0.10.0"));w.now=T+2*HOUR;
 for(let i=0;i<9;i++){a.energy=100;a.lair.army.units.fang=60;a.lair.army.hurt=[];a.lair.map.day=null;await a.act(to(b,"0.0.60","strike"));w.now=a.lair.army.strike.end;await a.act("regroup");w.now+=9*HOUR;}
 assert.equal(b.lair.map.log.length,8);const left=b.view().map.guards[0].n;assert.ok(left>0&&left<10);
 await c.act("guard-back");w.now+=3*HOUR;assert.equal((await c.act("guard-home")).wounded,10-left);assert.equal(c.sum(),10);
});
test("refusals cost nothing",async()=>{
 const w=world({units:{guard:20}},{units:{guard:5}},...Array(5).fill({units:{guard:20}}),{den:2,units:{}}),[a,b,c,d,e,f,g,young]=w.players;
 await assert.rejects(a.act(to(b,"0.5.0")),lose,"not a clanmate");for(const u of ["0.2.0","0.21.0","1.5.0"])await assert.rejects(c.act(to(b,u)),lose,u);
 await assert.rejects(c.act(to(young,"0.5.0")),lose);await assert.rejects(c.act(to(c,"0.5.0")),lose);await assert.rejects(c.act("guard:"+(b.lair.map.home+1)+":0.5.0"),lose);
 for(const x of ["guard:1","guard:01:0.5.0","guard:-1:0.5.0","guard:5:0.5","guard-away"])await assert.rejects(c.act(x),/invalid_request/,x);
 for(const p of [c,d,e])await p.act(to(b,"0.5.0"));assert.equal(GUARD.most,3);await assert.rejects(f.act(to(b,"0.5.0")),/clan_full/);await assert.rejects(c.act(to(d,"0.5.0")),lose,"one squad at a time");
 await assert.rejects(c.act("move:"+cells[40]),lose,"no move while a squad is away");
 await e.act("guard-back");await f.act(to(b,"0.5.0"));
 c.clan=null;await assert.rejects(c.act(to(b,"0.0.5","strike")),lose,"never against the lair it guards");assert.equal(c.lair.army.units.guard,15);
 g.old=true;await assert.rejects(g.act(to(b,"0.5.0")),lose,"before the migration");
 // A host whose lair cannot be read never keeps somebody else's squad.
 await d.act("guard-back");w.now=T+5*HOUR;const good=b.lair;b.lair={...good,v:9};assert.equal((await d.act("guard-home")).wounded,0);assert.equal(d.sum(),20);assert.equal(b.lair.v,9);
 assert.equal(STRIKE.den,3);
});

test("the owner sees the defense in the numbers of the battle: help counts up to the own one",()=>{
 const T=1e12,g=(id,defense,there,extra={})=>({id,name:id,units:{scout:0,guard:defense/10,fang:0},defense,there,...extra}),lair=(guard)=>({...newLair(T),levels:{den:3,sawmill:1,store:1,barracks:5},army:{...emptyArmy(),units:{scout:0,guard,fang:0}},map:{home:1,moved:true}});
 for(const [n,rows,own,help] of [[0,[g("a",300,T)],45,300],[30,[g("a",300,T)],435,300],[0,[],45,0],[0,[g("a",300,T+1)],45,0],[0,[g("a",300,T-9,{gone:T})],45,0]]){
  const s=lair(n),v=defenseView(s,rows,T);assert.deepEqual(v,{own,help});assert.equal(v.own+Math.min(v.own,v.help),guarded(s,guardsAt(s,rows,T)));
 }
});
test("the receipt of a raid holds the numbers that decided it, and nothing tells them before",()=>{
 const T=1e12,lair={...newLair(T),levels:{den:3,sawmill:1,store:1,barracks:5},traps:2,army:{...emptyArmy(),units:{scout:0,guard:30,fang:0}},map:{...newHome(1),moved:true}};
 const strike={v:randomUUID(),home:1,name:"b",level:3,units:{scout:0,guard:0,fang:20},start:T,there:T+10,leave:T+20,end:T+30,attack:200,carry:10,roll:9999,gold:0};
 const raw=[{name:"a",strike}],rows=strikeRows(raw);assert.equal(rows.length,1);
 assert.deepEqual(threatsOf(rows,T),[{name:"a",there:T+10}]);
 const e=applyStrikes(lair,rows,T+10).map.log[0];assert.deepEqual([e.foes,e.attack,e.defense,e.traps],[20,180,435,2]);
});

test("a horn speeds up reinforcements without giving a free return",async()=>{
 const w=world({},{},{units:{guard:40}}),[,b,c]=w.players;
 c.lair.haste={horn:2,feather:0,rain:0,d:0,n:0};
 const sent=await c.act(to(b,"0.40.0"));
 await c.act("haste:horn:aid-out:"+sent.end);
 assert.equal(b.view().map.guards[0].there,T);
 const back=await c.act("guard-back");assert.equal(back.end,sent.end);
 await c.act("haste:horn:aid-back:"+back.end);
 await c.act("guard-home");assert.equal(c.sum(),40);
});
