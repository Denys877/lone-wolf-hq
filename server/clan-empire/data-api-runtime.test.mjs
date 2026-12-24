import test from "node:test";
import assert from "node:assert/strict";
import {createHmac,createHash} from "node:crypto";
import {createDataApiRuntime} from "./data-api-runtime.mjs";
import {createDataApiRpc} from "./data-api-snapshot.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
const origin="https://muuljcthjwwcmahyryry.supabase.co", app="https://alpha.example.com",now=1700000000;
const actorId="10000000-0000-4000-8000-000000000001",botToken="synthetic-bot-token";
const token="e30."+Buffer.from(JSON.stringify({sub:actorId,role:"authenticated",iss:origin+"/auth/v1",exp:now+60})).toString("base64url")+".test";
const config={origin,enabled:true,publishableKey:"sb_publishable_synthetic_only_123456",actorId,getAccessToken:async()=>token,nowSeconds:()=>now,botToken,rateSecret:"synthetic-rate-secret-do-not-use".repeat(2),allowSubject:s=>s==="123",allowedOrigins:[app]};
function proof(id,nonce){
 const p=new URLSearchParams({auth_date:String(now),query_id:nonce,user:JSON.stringify({id})});
 const key=createHmac("sha256","WebAppData").update(botToken).digest();
 p.set("hash",createHmac("sha256",key).update([...p.entries()].sort().map(([k,v])=>k+"="+v).join("\n")).digest("hex"));
 return p.toString();
}
test("exact new RPC allowlist, no client SQL, subject injection or secret role",async()=>{
 let calls=0;
 const rpc=createDataApiRpc({...config,fetchImpl:async()=>{calls++;return Response.json(true);}});
 for(const [name,args] of [["delete",{p_key:"a".repeat(64)}],["constructor",{}],["character_read",{p_token_hash:"a".repeat(64),p_subject:"123"}],["character_register",{p_token_hash:"a".repeat(64),p_nickname:"Wolf",p_form:"admin"}],["issue_session",{p_token_hash:"a".repeat(64),p_proof_hash:"b".repeat(64),p_subject:"9999999999999999",p_auth_date:now}]])await assert.rejects(rpc(name,args),/unexpected_data_api_query/);
 assert.equal(calls,0);
 assert.equal(await rpc("consume_limit",{p_key:"a".repeat(64)}),true);
 assert.equal(calls,1);
});
test("signed login, registration, two independent sessions, revocation and no mutation fallback (mock HTTP)",async()=>{
 const sessions=new Map(),proofs=new Set();let row=null,allowed=true;
 const state={gameId:"00000000-0000-4000-8000-000000000001",nickname:"Wolf",form:"black",totalXp:0,health:100,energy:50,energyAt:1000,now:301000,rules:DEFAULT_RULES};
 const fetchImpl=async(url,opts)=>{
  assert.ok(url.startsWith(origin+"/rest/v1/rpc/"));
  const body=JSON.parse(opts.body);
  const name=url.split("/").at(-1);
  let result;
  if(name==="consume_limit"){assert.match(body.p_key,/^[a-f0-9]{64}$/);result=allowed;}
  else if(name==="issue_session"){assert.equal(body.p_subject,"123");assert.match(body.p_token_hash,/^[a-f0-9]{64}$/);if(proofs.has(body.p_proof_hash))result=null;else{proofs.add(body.p_proof_hash);sessions.set(body.p_token_hash,body.p_subject);result=new Date((now+28800)*1000).toISOString();}}
  else if(name==="session_subject")result=sessions.get(body.p_token_hash)??null;
  else if(name==="character_read"){assert.ok(sessions.has(body.p_token_hash));result=row;}
  else if(name==="character_register"){assert.ok(sessions.has(body.p_token_hash));row??={...state,nickname:body.p_nickname,form:body.p_form};result=row;}
  else if(name==="revoke_session"){sessions.delete(body.p_token_hash);result=true;}
  else assert.fail("unexpected RPC "+name);
  return Response.json(result);
 };
 for(const x of [{enabled:false},{allowSubject:undefined},{rateSecret:"short"}])assert.throws(()=>createDataApiRuntime({...config,fetchImpl,...x}),/disabled/);
 const handler=createDataApiRuntime({...config,fetchImpl});
 const post=(path,body,from=app)=>handler(new Request(app+path,{method:"POST",headers:{origin:from,"Content-Type":"application/json"},body:JSON.stringify(body)}),{rateKey:"trusted-fixture"});
 const login=async p=>{const r=await post("/v1/session/login",{proof:p});assert.equal(r.status,200);return (await r.json()).session.token;};
 const p1=proof(123,"one"),p2=proof(123,"two");
 assert.equal((await post("/v1/session/login",{proof:proof(456,"other")})).status,401);
 assert.equal((await post("/v1/session/login",{proof:p1+"x"})).status,401);
 const a=await login(p1),b=await login(p2);assert.notEqual(a,b);
 assert.ok(sessions.has(createHash("sha256").update(a).digest("hex")));
 assert.equal((await post("/v1/session/login",{proof:p1})).status,409);
 const cred=t=>({provider:"telegram_session",proof:t});
 const reg=await post("/v1/character/register",{...cred(a),nickname:" Wolf ",form:"black"});
 assert.equal(reg.status,200);assert.equal((await reg.json()).character.gameId,state.gameId);
 const r=await post("/v1/character/read",cred(b));assert.equal(r.status,200);assert.equal((await r.json()).character.nickname,"Wolf");
 assert.equal((await post("/v1/character/read",{...cred(b),provider:"web"})).status,401);
 assert.equal((await post("/v1/session/logout",{proof:a})).status,200);
 assert.equal((await post("/v1/character/read",cred(a))).status,401);
 assert.equal((await post("/v1/character/read",cred(b))).status,200);
 assert.equal((await post("/v1/hunt/resolve",{proof:b})).status,404);
 assert.equal((await post("/v1/character/read",cred(b),"https://other.example.com")).status,403);
 allowed=false;assert.equal((await post("/v1/character/read",cred(b))).status,429);
});

test("opt-in training validates receipt, handles energy denial, never dispatches when disabled or revoked",async()=>{
 const id="00000000-0000-4000-8000-000000000001",p="a".repeat(43),calls=[];
 let response={xp:5,level:1,energy:95},subject="123";
 const fetchImpl=async(url,opts)=>{
  const name=url.split("/").at(-1),body=JSON.parse(opts.body);
  calls.push(name);
  if(name==="consume_limit")return Response.json(true);
  if(name==="session_subject")return Response.json(subject);
  assert.equal(name,"training_resolve");
  assert.deepEqual(body,{p_token_hash:createHash("sha256").update(p).digest("hex"),p_request_id:id});
  return Response.json(response);
 };
 const post=(handler,body)=>handler(new Request(app+"/v1/training/resolve",{method:"POST",headers:{origin:app,"Content-Type":"application/json"},body:JSON.stringify(body)}),{rateKey:"trusted-fixture"});
 const request={proof:p,requestId:id};
 assert.equal((await post(createDataApiRuntime({...config,fetchImpl}),request)).status,404);
 assert.equal(calls.length,0);
 const handler=createDataApiRuntime({...config,fetchImpl,enableTraining:true});
 assert.equal((await post(handler,{...request,experience:500})).status,400);
 assert.ok(!calls.includes("training_resolve"));
 const ok=await post(handler,request);assert.equal(ok.status,200);assert.deepEqual((await ok.json()).training,response);
 response={error:"insufficient_energy"};assert.equal((await post(handler,request)).status,409);
 response={error:"private raw error"};assert.equal((await post(handler,request)).status,503);
 response={xp:500,level:1,energy:95};assert.equal((await post(handler,request)).status,503);
 subject=null;const before=calls.filter(x=>x==="training_resolve").length;
 assert.equal((await post(handler,request)).status,401);
 assert.equal(calls.filter(x=>x==="training_resolve").length,before);
});
