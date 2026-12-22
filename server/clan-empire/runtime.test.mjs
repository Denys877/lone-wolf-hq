import test from "node:test";
import assert from "node:assert/strict";
import {createGameRuntime,ROLE_SQL,RATE_SQL} from "./runtime.mjs";
const origin="https://preview.example",secret="synthetic-rate-key-only-32-characters";
const opts={botToken:"synthetic",rateSecret:secret,allowedOrigins:[origin]};
const request=(provider="telegram_session")=>new Request("https://api.example/v1/character/read",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify({provider,proof:"x"})});
test("rejects privileged or wrong database role at startup",async()=>{for(const role of ["postgres","service_role","authenticated"])await assert.rejects(createGameRuntime({...opts,query:async()=>({rows:[{role}]})}),/invalid_database_role/);});
test("shared limiter receives only keyed hash and rejects before auth",async()=>{const calls=[];const handle=await createGameRuntime({...opts,query:async(sql,params)=>{calls.push([sql,params]);return {rows:[sql===ROLE_SQL?{role:"clan_empire_runtime"}:{allowed:false}]};}});const r=await handle(request(),{rateKey:"192.0.2.1"});assert.equal(r.status,429);assert.equal(calls[1][0],RATE_SQL);assert.match(calls[1][1][0],/^[a-f0-9]{64}$/);assert.notEqual(calls[1][1][0],"192.0.2.1");});
test("limiter failure fails closed",async()=>{const handle=await createGameRuntime({...opts,query:async sql=>{if(sql===ROLE_SQL)return {rows:[{role:"clan_empire_runtime"}]};throw Error("private DB error");}});const r=await handle(request(),{rateKey:"test"});assert.equal(r.status,503);assert.deepEqual(await r.json(),{error:"service_unavailable"});});
test("raw Telegram and web credentials cannot access alpha runtime",async()=>{const handle=await createGameRuntime({...opts,query:async sql=>({rows:[sql===ROLE_SQL?{role:"clan_empire_runtime"}:{allowed:true}]})});assert.equal((await handle(request("telegram"),{rateKey:"test"})).status,400);assert.equal((await handle(request("web"),{rateKey:"test"})).status,401);});

test("optional shop rejects wrong or privileged database roles",async()=>{
 const query=async()=>({rows:[{role:"clan_empire_runtime"}]});
 for(const role of ["postgres","service_role","clan_empire_runtime","authenticated"]){
  await assert.rejects(createGameRuntime({...opts,query,shopQuery:async()=>({rows:[{role}]})}),/invalid_shop_database_role/);
 }
 await assert.rejects(createGameRuntime({...opts,query,shopQuery:null}),/invalid_shop_configuration/);
});
test("restricted shop startup only probes its role and does not purchase",async()=>{
 const calls=[];
 const query=async()=>({rows:[{role:"clan_empire_runtime"}]});
 const handle=await createGameRuntime({...opts,query,shopQuery:async(sql,params)=>{calls.push([sql,params]);return {rows:[{role:"clan_empire_shop_runtime"}]};}});
 assert.equal(typeof handle,"function");
 assert.deepEqual(calls,[[ROLE_SQL,[]]]);
});
