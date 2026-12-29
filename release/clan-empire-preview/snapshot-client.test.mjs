import test from "node:test";
import assert from "node:assert/strict";
import {createSnapshotClient,parseSnapshot,parseSnapshotV2} from "./snapshot-client.mjs";
import {createRemoteState} from "./remote-state.mjs";
import {createGameEntry} from "./game-entry.mjs";
import {createV04Session} from "./v04-session.mjs";
const now=1000000,token="A".repeat(43),gameId="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const data=(gold=100)=>({snapshot:{version:1,character:{gameId,nickname:"Wolf",form:"black",appearanceStage:1,level:1,totalXp:0,xpIntoLevel:0,xpToNext:100,health:100,maxHealth:100,energy:100,maxEnergy:100,strength:10,defense:5,endurance:10,serverTime:now,nextEnergyInMs:null},wallet:{gold,crystals:0},inventory:{items:[],bonuses:{strength:0,defense:0,endurance:0},stats:{health:100,strength:10,defense:5,endurance:10,mitigationPercent:0}}}});
test("snapshot parser rejects mixed or incomplete or excessive fields, preserves immutable version",()=>{
 const valid=parseSnapshot(data());assert.equal(valid.version,1);assert.ok(Object.isFrozen(valid.inventory));
 for(const change of [
  d=>{d.snapshot.version=2;},d=>{delete d.snapshot.inventory.stats;},d=>{d.snapshot.inventory.stats.strength++;},
  d=>{d.snapshot.wallet.gold=-1;},d=>{d.snapshot.character.subject="unexpected";},d=>{d.snapshot.extra={};},
  d=>{d.snapshot.inventory.items=[{id:gameId,templateId:"weapon_common",equipped:false}];}
 ]){const d=data();change(d);assert.throws(()=>parseSnapshot(d),/invalid_response/);}
});
test("private snapshot client sends only proof; errors fail closed",async()=>{
 let status=200;
 const client=createSnapshotClient({apiOrigin:"https://alpha.example.com",getCredentials:()=>({provider:"telegram_session",proof:token}),fetchImpl:async(url,options)=>{
  assert.ok(url.endsWith("/v1/snapshot/read"));assert.deepEqual(JSON.parse(options.body),{proof:token});assert.equal(options.cache,"no-store");return Response.json(data(),{status});
 }});
 assert.equal((await client.read()).wallet.gold,100);
 for(const [code,error] of [[401,"authentication_required"],[429,"rate_limited"],[404,"service_unavailable"]]){status=code;await assert.rejects(client.read(),new RegExp(error));}
});
test("atomic refresh discards delayed results and never falls back to split reads",async()=>{
 const delayed=Promise.withResolvers();let calls=0;const changes=[];
 const remote=createRemoteState({atomicRead:async()=>++calls===1?delayed.promise:parseSnapshot(data(80)),wallet:{read:()=>assert.fail("fallback")},onChange:s=>changes.push(s)});
 const old=remote.refresh();await remote.refresh();delayed.resolve(parseSnapshot(data(100)));assert.equal(await old,null);
 assert.equal(remote.getSnapshot().wallet.gold,80);assert.equal(changes.length,1);
 let fail=false;
 const failing=createRemoteState({atomicRead:async()=>{if(fail)throw Error("offline");return parseSnapshot(data());},wallet:{read:()=>assert.fail("fallback")},onChange:()=>{}});
 await failing.refresh();fail=true;let writes=0;
 await assert.rejects(failing.mutate(async()=>{writes++;return {ok:true};}),/action_completed_refresh_required/);
 assert.equal(writes,1);assert.equal(failing.getSnapshot(),null);
});
test("opt-in game session uses one atomic read, never separate reads, rejects mismatched account",async()=>{
 const routes=[];let wrong=false;
 const entry=createGameEntry({apiOrigin:"https://alpha.example.com",getTelegramProof:()=>"auth_date=1&hash="+"a".repeat(64),now:()=>now,onState:()=>{},enableAtomicSnapshot:true,enableV04:true,enableTraining:true,fetchImpl:async url=>{
  const route=url.split("/v1/")[1];routes.push(route);
  if(route==="session/login")return Response.json({session:{token,expiresAt:new Date(now+10000).toISOString()}});
  if(route==="character/read")return Response.json({character:data().snapshot.character});
  if(route==="snapshot/read"){const d=data(80);if(wrong)d.snapshot.character.gameId="bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";return Response.json(d);}
  if(route==="training/resolve")return Response.json({training:{level:1,xp:5,energy:95}});
  if(route==="session/logout")return Response.json({ok:true});
  assert.fail("unexpected route "+route);
 }});
 await entry.enter();assert.equal(entry.getState().phase,"ready");
 const mem=new Map(),storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
 let latest;const session=createV04Session({entry,storage,onSnapshot:s=>latest=s,onState:()=>{},newId:()=>gameId});
 await session.refresh();assert.equal(latest.wallet.gold,80);
 await session.execute("training");
 assert.deepEqual(routes,["session/login","character/read","snapshot/read","training/resolve","snapshot/read"]);
 assert.equal(session.getState().pending,null);assert.equal(mem.size,0);
 wrong=true;await session.refresh();assert.equal(latest,null);assert.equal(session.getState().error,"authentication_required");
 session.close();await entry.logout();
});

const nowV2=Date.parse("2026-12-23T12:00:00Z");
function v2(gold=100){
 const {snapshot:s}=data(gold);s.character.serverTime=nowV2;s.version=2;
 s.materials={hide:0,bone:4,fang:0,ore:0,essence:0};s.potions={health:2,energy:0};
 s.daily={utcDay:"2026-12-23",lastClaim:{day:"2026-12-23",step:1,gold:10}};
 s.achievements=["first_win"];
 const day=Date.parse("2026-12-23"),week=Date.parse("2026-12-21");
 s.quests=[["daily_hunts",3,15,0,30],["daily_wins",2,20,0,40],["weekly_hunts",20,100,1,150],["weekly_wins",15,150,2,200]].map(([id,target,gold,crystals,xp])=>{
  const daily=id.startsWith("daily"),startMs=daily?day:week;
  return {id,startMs,endMs:startMs+(daily?1:7)*86400000,progress:0,target,complete:false,reward:{gold,crystals,xp},eventKey:"quest:"+id+":"+startMs,claimed:false};
 });
 return {snapshot:s};
}
test("v2 parser validates exact resource catalog, daily clock, quest windows and achievement list",()=>{
 const s=parseSnapshotV2(v2());assert.equal(s.version,2);assert.equal(s.materials.bone,4);assert.equal(s.quests.length,4);assert.ok(Object.isFrozen(s.achievements));
 for(const mutate of [s=>delete s.materials.bone,s=>s.potions.health=11,s=>s.daily.utcDay="2026-12-24",s=>s.daily.lastClaim.gold=60,s=>s.quests[0].claimed=true,s=>s.quests[0].startMs++,s=>s.quests[0].reward.gold++,s=>s.achievements.push("first_win"),s=>s.quests[1]=null]){
  const d=v2();mutate(d.snapshot);assert.throws(()=>parseSnapshotV2(d),/invalid_response/);
 }
 assert.throws(()=>parseSnapshotV2(data()),/invalid_response/);assert.throws(()=>parseSnapshot(v2()),/invalid_response/);
});
test("v2 opt-in session reads one versioned route, fails closed on mixed version and never falls back",async()=>{
 const routes=[];let downgrade=false,wrong=false;
 const entry=createGameEntry({apiOrigin:"https://alpha.example.com",getTelegramProof:()=>"auth_date=1&hash="+"a".repeat(64),now:()=>nowV2,onState:()=>{},enableAtomicSnapshotV2:true,enableV04:true,fetchImpl:async url=>{
  const route=url.split("/v1/")[1];routes.push(route);
  if(route==="session/login")return Response.json({session:{token,expiresAt:new Date(nowV2+10000).toISOString()}});
  if(route==="character/read")return Response.json({character:v2().snapshot.character});
  if(route==="snapshot/read-v2"){const d=downgrade?data():v2(80);if(wrong)d.snapshot.character.gameId="bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";return Response.json(d);}
  assert.fail("unexpected route "+route);
 }});
 await entry.enter();assert.equal(entry.getState().phase,"ready");
 const mem=new Map(),storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
 let latest;const session=createV04Session({entry,storage,onSnapshot:s=>latest=s,onState:()=>{}});
 await session.refresh();assert.equal(latest.version,2);assert.equal(latest.materials.bone,4);
 downgrade=true;await session.refresh();assert.equal(latest,null);assert.equal(session.getState().error,"invalid_response");
 downgrade=false;wrong=true;await session.refresh();assert.equal(latest,null);assert.equal(session.getState().error,"authentication_required");
 assert.deepEqual(routes,["session/login","character/read","snapshot/read-v2","snapshot/read-v2","snapshot/read-v2"]);session.close();
});
test("energy deadline survives the client parser; negative durations do not",()=>{
 const d=v2(),c=d.snapshot.character;
 Object.assign(c,{energy:75,nextEnergyInMs:120000,fullEnergyInMs:4440000});
 assert.equal(parseSnapshotV2(d).character.fullEnergyInMs,4440000);
 c.fullEnergyInMs=-1;
 assert.throws(()=>parseSnapshotV2(d),/invalid_response/);
});
