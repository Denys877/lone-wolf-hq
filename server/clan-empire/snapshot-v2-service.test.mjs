import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {createCharacterApi} from "./character-api.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
import {buildAtomicSnapshotV2,createSnapshotV2Service,SNAPSHOT_V2_SQL} from "./snapshot-v2-service.mjs";
const proof="a".repeat(43),identity={provider:"telegram",subject:"123"},now=Date.parse("2026-12-23T12:00:00Z");
const raw=()=>({character:{gameId:"00000000-0000-4000-8000-000000000001",nickname:"Wolf",form:"black",totalXp:0,health:100,healthAt:now,energy:50,energyAt:now,now,rules:DEFAULT_RULES},wallet:{gold:80,crystals:0},items:[],materials:{bone:4},potions:{health:2},daily:{utcDay:"2026-12-23",lastClaim:{day:"2026-12-22",step:2,gold:15}},questProgress:{daily:{hunts:3,wins:2},weekly:{hunts:3,wins:2},claimed:["daily_hunts"]},achievements:["first_win"]});
test("extended snapshot normalizes absent resources without altering raw values or v1",()=>{
 const value=raw(),s=buildAtomicSnapshotV2(value);
 assert.equal(s.version,2);assert.equal(s.character.serverTime,now);
 assert.deepEqual(s.materials,{hide:0,bone:4,fang:0,ore:0,essence:0});
 assert.deepEqual(s.potions,{health:2,energy:0});assert.deepEqual(s.daily,value.daily);
 assert.deepEqual(value.materials,{bone:4});
 assert.equal(s.quests[0].claimed,true);assert.equal(s.quests[0].progress,3);assert.deepEqual(s.achievements,["first_win"]);
 assert.equal(buildAtomicSnapshotV2({...raw(),daily:{utcDay:"2026-12-23",lastClaim:null}}).daily.lastClaim,null);
});
test("invalid resource IDs, quantities, days and rewards fail the entire extended snapshot",()=>{
 for(const bad of [{materials:{unknown:1}},{materials:{bone:-1}},{materials:{bone:2.5}},{materials:{bone:Number.MAX_SAFE_INTEGER+1}},{materials:null},{potions:{health:11}},{potions:{health:"1"}},{daily:{utcDay:"2026-12-22",lastClaim:null}},{daily:{utcDay:"2026-12-23",lastClaim:{day:"2026-12-24",step:1,gold:10}}},{daily:{utcDay:"2026-12-23",lastClaim:{day:"2026-02-30",step:1,gold:10}}},{daily:{utcDay:"2026-12-23",lastClaim:{day:"2026-12-23",step:1,gold:60}}}]){
  assert.throws(()=>buildAtomicSnapshotV2({...raw(),...bad}),/invalid_snapshot/);
 }
});
test("v2 adapter binds verified subject and token, rejects revoked session and never falls back to v1",async()=>{
 let queries=0;
 const read=createSnapshotV2Service({verifySession:async p=>{assert.equal(p,proof);return identity;},query:async(sql,params)=>{
  queries++;assert.equal(sql,SNAPSHOT_V2_SQL);assert.deepEqual(params,[createHash("sha256").update(proof).digest("hex"),"123"]);
  return {rows:[{snapshot:raw()}]};
 }});
 await assert.rejects(read("bad"),/invalid_credentials/);assert.equal(queries,0);
 assert.equal((await read(proof)).version,2);assert.equal(queries,1);
 const rejected=createSnapshotV2Service({verifySession:async()=>identity,query:async()=>({rows:[{snapshot:null}]})});
 await assert.rejects(rejected(proof),/invalid_credentials/);
 const foreign=createSnapshotV2Service({verifySession:async()=>({provider:"web",subject:"123"}),query:async()=>assert.fail("unauthorized SQL")});
 await assert.rejects(foreign(proof),/invalid_credentials/);
});


test("quest progression, claim and achievement validation rejects inconsistent state",()=>{
 for(const bad of [{questProgress:{daily:{hunts:1,wins:2},weekly:{hunts:3,wins:2},claimed:[]}},{questProgress:{daily:{hunts:0,wins:0},weekly:{hunts:0,wins:0},claimed:["daily_hunts"]}},{achievements:["unknown"]},{achievements:["first_win","first_win"]}])assert.throws(()=>buildAtomicSnapshotV2({...raw(),...bad}),/invalid_snapshot/);
});

test("v2 route is disabled by default; opted-in handler enforces origin, rate and exact credentials body",async()=>{
 const origin="https://alpha.example.com";let calls=0,allow=true;
 const base={service:{get:async()=>null,register:async()=>null},allowedOrigins:[origin],rateLimit:async()=>allow};
 const post=(handler,body,from=origin)=>handler(new Request(origin+"/v1/snapshot/read-v2",{method:"POST",headers:{origin:from,"Content-Type":"application/json"},body:JSON.stringify(body)}),{rateKey:"test"});
 assert.equal((await post(createCharacterApi(base),{proof})).status,404);
 const handler=createCharacterApi({...base,snapshotV2Service:async p=>{calls++;assert.equal(p,proof);return buildAtomicSnapshotV2(raw());}});
 assert.equal((await post(handler,{proof,accountId:"foreign"})).status,400);
 assert.equal((await post(handler,{proof},"https://other.example.com")).status,403);
 allow=false;assert.equal((await post(handler,{proof})).status,429);assert.equal(calls,0);
 allow=true;const res=await post(handler,{proof});assert.equal(res.status,200);assert.equal(res.headers.get("cache-control"),"no-store");assert.equal((await res.json()).snapshot.version,2);assert.equal(calls,1);
});
import {WILD_STATE_SQL,LAIR_STATE_SQL} from "./snapshot-v2-service.mjs";
import {newLair} from "./lair/rules.mjs";
import {BLESS} from "../../release/clan-empire-preview/flame.mjs";
import {parseSnapshotV2} from "../../release/clan-empire-preview/snapshot-client.mjs";
test("the HUD sees a boosted offline clock with the original database preset",async()=>{
 const data=raw(),lair=newLair(now-3600000);
 lair.levels.den=10;
 data.character.rules={...DEFAULT_RULES,regenMs:300000};
 data.character.energyAt=now-3600000;
 const wild={flame:{moon:{id:"gold",day:Math.floor(now/86400000),until:now-3600000+BLESS.ms}}};
 const read=createSnapshotV2Service({verifySession:async()=>identity,wildsAvailable:async()=>true,lairsAvailable:async()=>true,
  query:async sql=>{
   if(sql===SNAPSHOT_V2_SQL)return {rows:[{snapshot:data}]};
   assert.ok([WILD_STATE_SQL,LAIR_STATE_SQL].includes(sql));
   return {rows:[{state:sql===WILD_STATE_SQL?wild:lair}]};
  }});
 const snapshot=await read(proof),c=parseSnapshotV2({snapshot}).character;
 assert.equal(c.energy,77);
 assert.equal(c.nextEnergyInMs,Math.ceil(28*18000000/138)-3600000);
 assert.equal(c.fullEnergyInMs,Math.ceil(50*18000000/138)-3600000);
});

import {payLairRewards} from "./lair/service.mjs";
test("automatic rewards use locked state and reread the wallet once, including a second construction",async()=>{
 const data=raw(),start=now-5000,wall={id:"wall",to:1,start,end:now};
 let lair={...newLair(start),build:{id:"store",to:2,start,end:now+60000},second:wall,last:{id:"receipt"}};
 lair.levels.den=5;
 let due=true,clock=now-1;
 const events=[],claims=new Set([1]);
 const tx={lockCharacter:async()=>({}),readLair:async()=>structuredClone(lair),serverTime:async()=>clock,
  saveLair:async state=>{lair=state;},
  creditPrize:async(key,gold,n)=>{events.push(key);data.wallet.crystals+=n;},
  creditGold:async(key,n)=>{events.push(key);data.wallet.gold+=n;},
  claimReferral:async(key,n)=>{
   assert.equal(key,null);
   if(claims.has(n))return {error:"reward_unavailable"};
   claims.add(n);due=false;return {claimed:true};
  }};
 const read=createSnapshotV2Service({verifySession:async()=>identity,lairsAvailable:async()=>true,
  reconcileLair:(_,gift)=>payLairRewards(tx,gift),
  query:async sql=>{
   data.character.now=clock;
   if(sql===SNAPSHOT_V2_SQL)return {rows:[{snapshot:structuredClone(data)}]};
   assert.equal(sql,LAIR_STATE_SQL);return {rows:[{state:{...lair,welcomeDue:due}}]};
  }});
 data.character.healthAt=data.character.energyAt=start;
 data.character.totalXp=1000;
 assert.deepEqual((await read(proof)).wallet,{gold:180,crystals:0});
 clock=now;
 assert.deepEqual((await read(proof)).wallet,{gold:180,crystals:2});
 assert.deepEqual(lair.last,{id:"receipt"});assert.deepEqual(lair.second,wall);
 await payLairRewards(tx,true);
 lair.levels.wall=3;lair.second=null;
 assert.deepEqual((await read(proof)).wallet,{gold:180,crystals:2});
 assert.deepEqual(events,["lair:welcome:5","lair:wall:first"]);
});
test("an existing upgraded palisade earns two crystals once without an invitation",async()=>{
 let lair=newLair(now),balance=0;lair.levels.wall=5;
 const tx={lockCharacter:async()=>({}),readLair:async()=>lair,serverTime:async()=>now,
  saveLair:async s=>{lair=s;},creditPrize:async(_,gold,n)=>{assert.equal(gold,0);balance+=n;}};
 await payLairRewards(tx,false);await payLairRewards(tx,false);
 assert.equal(balance,2);
});
