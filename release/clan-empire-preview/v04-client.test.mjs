import test from "node:test";
import assert from "node:assert/strict";
import {createV04Client} from "./v04-client.mjs";
const apiOrigin="https://alpha.example.com/functions/v1/clan-empire-alpha",requestId="00000000-0000-4000-8000-000000000001";
const getCredentials=()=>({provider:"telegram_session",proof:"session-token"});
test("all six operations send only intended fields and authenticated proof",async()=>{
 const cases=[
 ["boss/resolve","boss",{bossId:"forest_guardian",requestId},c=>c.boss("forest_guardian",requestId)],
 ["potion/change","potion",{id:"health",action:"buy",requestId},c=>c.potion("health","buy",requestId)],
 ["forge/upgrade","forge",{itemId:requestId,requestId},c=>c.forge(requestId,requestId)],
 ["craft/create","craft",{templateId:"weapon_common",requestId},c=>c.craft("weapon_common",requestId)],
 ["daily/claim","daily",{},c=>c.daily()],
 ["chronicle/list","chronicle",{limit:20,cursor:null},c=>c.chronicle()]
 ];
 for(const [path,key,args,invoke] of cases){
 const client=createV04Client({apiOrigin,getCredentials,fetchImpl:async(url,options)=>{
 assert.equal(url,apiOrigin+"/v1/"+path);assert.equal(options.method,"POST");
 assert.equal(options.credentials,"omit");assert.equal(options.redirect,"error");assert.equal(options.cache,"no-store");
 assert.deepEqual(JSON.parse(options.body),{...args,proof:"session-token"});
 return Response.json({[key]:{ok:true}});
 }});
 assert.deepEqual(await invoke(client),{ok:true});
 }
});
test("no unauthenticated request or local reward fallback",async()=>{
 let calls=0;
 const closed=createV04Client({apiOrigin,getCredentials:()=>null,fetchImpl:async()=>{calls++;}});
 await assert.rejects(closed.daily(),/authentication_required/);assert.equal(calls,0);
 const client=createV04Client({apiOrigin,getCredentials,fetchImpl:async()=>{calls++;throw Error("offline");}});
 await assert.rejects(client.boss("forest_guardian",requestId),/service_unavailable/);assert.equal(calls,1);
});
test("server rejection and malformed response do not produce success",async()=>{
 for(const [status,body,error] of [[401,{},"authentication_required"],[429,{},"rate_limited"],[409,{error:"insufficient_gold"},"insufficient_gold"],[200,{},"invalid_response"]]){
 const client=createV04Client({apiOrigin,getCredentials,fetchImpl:async()=>Response.json(body,{status})});
 await assert.rejects(client.daily(),new RegExp(error));
 }
});
