import test from "node:test";
import assert from "node:assert/strict";
import {createCharacterApi} from "./character-api.mjs";
const origin="https://example.com";
const body={proof:"test-proof",enemyId:"forest_beast",requestId:"12345678-1234-4123-8123-123456789abc"};
const request=(data=body)=>new Request(origin+"/v1/hunt/resolve",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify(data)});
const config={service:{get:async()=>null,register:async()=>null},allowedOrigins:[origin],rateLimit:async()=>true};
const run=(api,data)=>api(request(data),{rateKey:"test"});
test("hunt route is disabled without explicit service",async()=>assert.equal((await run(createCharacterApi(config))).status,404));
test("hunt route forwards only verified-service inputs and rejects forged stats",async()=>{
 let calls=0;
 const api=createCharacterApi({...config,huntService:async input=>{calls++;assert.deepEqual(input,body);return {victory:true};}});
 assert.equal((await run(api,{...body,xp:99999})).status,400);
 assert.equal((await run(api,{...body,requestId:"invalid"})).status,400);
 assert.equal(calls,0);
 const result=await run(api);assert.equal(result.status,200);assert.deepEqual(await result.json(),{hunt:{victory:true}});assert.equal(calls,1);
});
test("hunt route preserves authentication and rate limits",async()=>{
 const api=createCharacterApi({...config,huntService:async()=>{throw Error("invalid_credentials");}});
 assert.equal((await run(api)).status,401);
 const limited=createCharacterApi({...config,rateLimit:async()=>false,huntService:async()=>{assert.fail("must not execute");}});
 assert.equal((await run(limited)).status,429);
});

test("turn commands forward only provided validated fields",async()=>{
 const calls=[];
 const api=createCharacterApi({...config,huntService:async input=>{calls.push(input);return {victory:true};}});
 const scout={...body,move:"scout",turn:1};
 const guard={...body,move:"guard",turn:2,fight:body.requestId};
 assert.equal((await run(api,scout)).status,200);
 assert.equal((await run(api,guard)).status,200);
 assert.equal((await run(api,{...guard,damage:999})).status,400);
 assert.equal((await run(api,{...scout,fight:body.requestId})).status,400);
 assert.equal((await run(api,{...guard,move:"super"})).status,400);
 assert.deepEqual(calls,[scout,guard]);
});
