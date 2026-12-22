import test from "node:test";
import assert from "node:assert/strict";
import {createCharacterApi} from "./character-api.mjs";
import {createHuntService} from "./hunt-service.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
test("HTTP hunt retry preserves experience, energy and reward exactly once",async()=>{
 let state={totalXp:0,health:100,healthAt:0,energy:100,energyAt:0},receipt=null,credits=0;
 const huntService=createHuntService({enableRewards:true,verifySession:async proof=>{if(proof!=="valid")throw Error("invalid_credentials");return {provider:"telegram",subject:"123"};},store:{transaction:async(identity,fn)=>{
 assert.equal(identity.subject,"123");
 let next={...state},saved=receipt,paid=credits;
 const result=await fn({lockCharacter:async()=>({state:next,rules:DEFAULT_RULES}),readReceipt:async()=>saved,serverTime:async()=>0,saveState:async s=>{next=s;},creditReward:async()=>{paid++;},insertReceipt:async(id,r)=>{saved=r;}});
 state=next;receipt=saved;credits=paid;return result;
 }}});
 const origin="https://example.com",api=createCharacterApi({service:{get:async()=>null,register:async()=>null},allowedOrigins:[origin],rateLimit:async()=>true,huntService});
 const body={proof:"valid",enemyId:"forest_beast",requestId:"12345678-1234-4123-8123-123456789abc"};
 const call=data=>api(new Request(origin+"/v1/hunt/resolve",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify(data)}),{rateKey:"test"});
 const first=await call(body);assert.equal(first.status,200);const result=await first.json();assert.equal(result.hunt.victory,true);assert.equal(result.hunt.xp,20);
 const retry=await call(body);assert.equal(retry.status,200);assert.deepEqual(await retry.json(),result);
 assert.equal(state.totalXp,20);assert.equal(state.energy,90);assert.equal(credits,1);
 assert.equal((await call({...body,enemyId:"wild_wolf"})).status,409);
 assert.equal((await call({...body,proof:"invalid"})).status,401);
 assert.equal(state.totalXp,20);assert.equal(credits,1);
});
