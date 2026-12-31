import test from "node:test";
import assert from "node:assert/strict";
import {createCharacterApi} from "./character-api.mjs";
const origin="https://alpha.example.com",requestId="00000000-0000-4000-8000-000000000001";
const cases=[
 ["training/resolve","trainingService","training",{proof:"session",requestId}],
 ["potion/change","potionService","potion",{proof:"session",id:"health",action:"buy",requestId}],
 ["forge/upgrade","forgeService","forge",{proof:"session",itemId:requestId,requestId}],
 ["forge/act","forgeWorkService","forge",{proof:"session",action:"upgrade:0",itemId:requestId,requestId}],
 ["craft/create","craftingService","craft",{proof:"session",templateId:"weapon_common",requestId}],
 ["daily/claim","dailyLoginService","daily",{proof:"session"}],
 ["boss/resolve","bossService","boss",{proof:"session",bossId:"forest_guardian",requestId}],
 ["chronicle/list","chronicleService","chronicle",{proof:"session",limit:10}]
];
const config={service:{get:async()=>null,register:async()=>null},allowedOrigins:[origin],rateLimit:async()=>true};
function req(path,body,from=origin){return new Request("https://api.example.com/v1/"+path,{method:"POST",headers:{origin:from,"content-type":"application/json"},body:JSON.stringify(body)});}
for(const [path,key,result,body] of cases)test(path+" is opt-in and rejects spoofed fields",async()=>{
 let calls=0;
 const closed=createCharacterApi(config);
 assert.equal((await closed(req(path,body),{rateKey:"test"})).status,404);
 const handle=createCharacterApi({...config,[key]:async args=>{calls++;assert.equal(result==="daily"?args:args.proof,"session");return {ok:true};}});
 assert.equal((await handle(req(path,{...body,accountId:"other"}),{rateKey:"test"})).status,400);
 assert.equal((await handle(req(path,body,"https://other.example.com"),{rateKey:"test"})).status,403);
 assert.equal(calls,0);
 const response=await handle(req(path,body),{rateKey:"test"});
 assert.equal(response.status,200);assert.deepEqual(await response.json(),{[result]:{ok:true}});assert.equal(calls,1);
});

test("training API rejects invalid request IDs and maps insufficient energy",async()=>{
 let calls=0;
 const handle=createCharacterApi({...config,trainingService:async()=>{calls++;throw Error("insufficient_energy");}});
 const body={proof:"session",requestId};
 assert.equal((await handle(req("training/resolve",{...body,requestId:"bad"}),{rateKey:"test"})).status,400);
 assert.equal(calls,0);
 const response=await handle(req("training/resolve",body),{rateKey:"test"});
 assert.equal(response.status,409);assert.deepEqual(await response.json(),{error:"insufficient_energy"});
 const limited=createCharacterApi({...config,rateLimit:async()=>false,trainingService:async()=>{throw Error("unexpected_call");}});
 assert.equal((await limited(req("training/resolve",body),{rateKey:"test"})).status,429);
});

test("daily accepts an optional stable UUID and never a client-supplied claim date",async()=>{
 const calls=[];
 const handle=createCharacterApi({...config,dailyLoginService:async(...args)=>{calls.push(args);return {};}});
 const send=extra=>handle(req("daily/claim",{proof:"session",...extra}),{rateKey:"test"});
 for(const extra of [{requestId:null},{requestId:"bad"},{requestId,day:"2026-01-01"},{requestId,gold:100}]){
  assert.equal((await send(extra)).status,400);
 }
 assert.equal((await send({requestId})).status,200);
 assert.deepEqual(calls,[["session",requestId]]);
});
