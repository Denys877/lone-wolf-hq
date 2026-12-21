import test from "node:test";
import assert from "node:assert/strict";
import {createCharacterApi} from "./character-api.mjs";
const origin="https://example.test",id="00000000-0000-4000-8000-000000000001";
const options={service:{get(){},register(){}},allowedOrigins:[origin],rateLimit:async()=>true};
function req(path,body){return new Request(origin+"/v1/shop/"+path,{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify(body)});}
test("shop routes disabled by default",async()=>{
 assert.equal((await createCharacterApi(options)(req("catalog",{proof:"p"}),{rateKey:"k"})).status,404);
});
test("shop route delegates only exact input and rejects forged price",async()=>{
 const calls=[];const handle=createCharacterApi({...options,shopService:{catalog:async()=>[],purchase:async(...a)=>{calls.push(a);return {itemId:id};}}});
 const body={proof:"p",templateId:"weapon_common",requestId:id};
 assert.equal((await handle(req("purchase",{...body,price:0}),{rateKey:"k"})).status,400);
 assert.equal((await handle(req("purchase",body),{rateKey:"k"})).status,200);
 assert.deepEqual(calls,[["p",{templateId:"weapon_common",requestId:id}]]);
});
test("shop authentication and conflict errors",async()=>{
 const handle=createCharacterApi({...options,shopService:{catalog:async()=>{throw Error("invalid_credentials");},purchase:async()=>{throw Error("request_conflict");}}});
 assert.equal((await handle(req("catalog",{proof:"p"}),{rateKey:"k"})).status,401);
 assert.equal((await handle(req("purchase",{proof:"p",templateId:"weapon_common",requestId:id}),{rateKey:"k"})).status,409);
});
