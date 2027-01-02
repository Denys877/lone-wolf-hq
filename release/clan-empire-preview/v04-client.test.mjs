import test from "node:test";
import assert from "node:assert/strict";
import {createV04Client} from "./v04-client.mjs";
const apiOrigin="https://alpha.example.com/functions/v1/clan-empire-alpha",requestId="00000000-0000-4000-8000-000000000001";
const getCredentials=()=>({provider:"telegram_session",proof:"session-token"});
const receipts={
 boss:{bossId:"forest_guardian",victory:true,xp:90,gold:45,level:5,reward:{gold:45,crystals:0},rounds:[{turn:1,dealt:100,received:0,health:100,enemyHealth:0}]},
 potion:{id:"health",action:"buy",stock:1,wallet:{gold:0,crystals:0},health:100,energy:100},
 forge:{itemId:requestId,action:"upgrade:0",upgrade:1,until:0,goldPaid:50,materials:{}},
 craft:{templateId:"weapon_common",item:{id:requestId,templateId:"weapon_common"},materials:{bone:0,hide:0}},
 daily:{alreadyClaimed:false,day:"2026-01-01",step:1,gold:10},
 chronicle:{items:[],nextCursor:null}
};
test("all six operations send only intended fields and authenticated proof",async()=>{
 const cases=[
 ["boss/resolve","boss",{bossId:"forest_guardian",requestId},c=>c.boss("forest_guardian",requestId)],
 ["potion/change","potion",{id:"health",action:"buy",requestId},c=>c.potion("health","buy",requestId)],
 ["forge/act","forge",{action:"upgrade:0",itemId:requestId,requestId},c=>c.forge("upgrade:0@"+requestId,requestId)],
 ["craft/create","craft",{templateId:"weapon_common",requestId},c=>c.craft("weapon_common",requestId)],
 ["daily/claim","daily",{requestId},c=>c.daily(requestId)],
 ["chronicle/list","chronicle",{limit:20,cursor:null},c=>c.chronicle()]
 ];
 for(const [path,key,args,invoke] of cases){
 const client=createV04Client({apiOrigin,getCredentials,fetchImpl:async(url,options)=>{
 assert.equal(url,apiOrigin+"/v1/"+path);assert.equal(options.method,"POST");
 assert.equal(options.credentials,"omit");assert.equal(options.redirect,"error");assert.equal(options.cache,"no-store");
 assert.deepEqual(JSON.parse(options.body),{...args,proof:"session-token"});
 return Response.json({[key]:receipts[key]});
 }});
 assert.deepEqual(await invoke(client),receipts[key]);
 }
});
test("no unauthenticated request or local reward fallback",async()=>{
 let calls=0;
 const closed=createV04Client({apiOrigin,getCredentials:()=>null,fetchImpl:async()=>{calls++;}});
 await assert.rejects(closed.daily(),/authentication_required/);assert.equal(calls,0);
 const client=createV04Client({apiOrigin,getCredentials,fetchImpl:async()=>{calls++;throw Error("offline");}});
 await assert.rejects(client.boss("forest_guardian",requestId),/service_unavailable/);assert.equal(calls,1);
});
test("scouts of the palace are paid exactly what was agreed",async()=>{
 const ask=lair=>createV04Client({apiOrigin,getCredentials,fetchImpl:async()=>Response.json({lair})}).lair("fort-spy:25",requestId);
 assert.equal((await ask({command:"fort-spy:25",crystals:25})).crystals,25);
 for(const bad of [{command:"fort-spy:25"},{command:"fort-spy:25",crystals:26},{command:"fort-spy:26",crystals:26}])await assert.rejects(ask(bad),/invalid_response/);
});
test("server rejection and malformed response do not produce success",async()=>{
 for(const [status,body,error] of [[401,{},"authentication_required"],[429,{},"rate_limited"],[409,{error:"insufficient_gold"},"insufficient_gold"],[200,{},"invalid_response"]]){
 const client=createV04Client({apiOrigin,getCredentials,fetchImpl:async()=>Response.json(body,{status})});
 await assert.rejects(client.daily(),new RegExp(error));
 }
});
test("malformed success or foreign receipt cannot confirm an action",async()=>{
 for(const [key,args,wrong] of [
  ["boss",["blood_fang",requestId],receipts.boss],
  ["potion",["health","use",requestId],receipts.potion],
  ["forge",["upgrade:0@other",requestId],receipts.forge],
  ["craft",["ring_common",requestId],receipts.craft],
  ["daily",[],{...receipts.daily,step:8}]
 ]){
  for(const body of [wrong,{},[],null]){
   const client=createV04Client({apiOrigin,getCredentials,fetchImpl:async()=>Response.json({[key]:body})});
   await assert.rejects(client[key](...args),/invalid_response/);
  }
 }
});
test("server error strings cannot signal local completion or a false rejection",async()=>{
 for(const [status,error] of [[409,"action_completed_refresh_required"],[503,"action_completed_refresh_required"],[500,"insufficient_gold"]]){
  const client=createV04Client({apiOrigin,getCredentials,fetchImpl:async()=>Response.json({error},{status})});
  await assert.rejects(client.forge(requestId,requestId),/service_unavailable/);
 }
});

test("inconsistent battle, calendar and crafted item receipts stay unconfirmed",async()=>{
 const boss=receipts.boss;
 for(const [key,args,broken] of [
  ["boss",[boss.bossId,requestId],{...boss,rounds:[null]}],
  ["boss",[boss.bossId,requestId],{...boss,rounds:[{...boss.rounds[0],turn:2}]}],
  ["boss",[boss.bossId,requestId],{...boss,victory:false}],
  ["boss",[boss.bossId,requestId],{...boss,gold:90}],
  ["daily",[requestId],{...receipts.daily,day:"2026-02-29"}],
  ["daily",[requestId],{...receipts.daily,gold:0}],
  ["craft",["weapon_common",requestId],{...receipts.craft,item:{templateId:"weapon_common",id:"wrong"}}]
 ]){
  const c=createV04Client({apiOrigin,getCredentials,fetchImpl:async()=>Response.json({[key]:broken})});
  await assert.rejects(c[key](...args),/invalid_response/);
 }
});
