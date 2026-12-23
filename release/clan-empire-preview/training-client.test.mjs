import test from "node:test";
import assert from "node:assert/strict";
import {createTrainingClient} from "./training-client.mjs";
const id="12345678-1234-4234-8234-123456789abc";
const apiOrigin="https://example.com";
test("training sends only authenticated request identity and accepts server result",async()=>{
 const client=createTrainingClient({apiOrigin,getCredentials:()=>({provider:"telegram_session",proof:"session"}),fetchImpl:async(url,options)=>{
 assert.equal(url,apiOrigin+"/v1/training/resolve");
 assert.deepEqual(JSON.parse(options.body),{proof:"session",requestId:id});
 return {ok:true,status:200,json:async()=>({training:{xp:5,level:2,energy:90}})};
 }});
 assert.deepEqual(await client.train(id),{xp:5,level:2,energy:90});
});
test("training rejects unauthenticated and malformed responses",async()=>{
 const noAuth=createTrainingClient({apiOrigin,getCredentials:()=>null,fetchImpl:()=>{throw Error("unexpected_network");}});
 await assert.rejects(noAuth.train(id),/authentication_required/);
 await assert.rejects(noAuth.train("bad"),/invalid_request/);
 const malformed=createTrainingClient({apiOrigin,getCredentials:()=>({provider:"telegram_session",proof:"session"}),fetchImpl:async()=>({ok:true,status:200,json:async()=>({training:{xp:-5,level:2,energy:90}})})});
 await assert.rejects(malformed.train(id),/invalid_response/);
});

test("training distinguishes confirmed insufficient energy from ambiguous failure",async()=>{
 const client=createTrainingClient({apiOrigin,getCredentials:()=>({provider:"telegram_session",proof:"session"}),fetchImpl:async()=>({ok:false,status:409,json:async()=>({error:"insufficient_energy"})})});
 await assert.rejects(client.train(id),/insufficient_energy/);
});
