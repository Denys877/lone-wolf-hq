// Actual local PostgREST signature/claim enforcement, no remote access.
import assert from "node:assert/strict";
import {createHmac} from "node:crypto";
import {setTimeout as delay} from "node:timers/promises";
const origin=process.env.DATA_API_CI_ORIGIN,secret=process.env.PGRST_JWT_SECRET;
if(!/^http:\/\/127\.0\.0\.1:[0-9]+$/.test(origin??"")||! /^[a-f0-9]{64}$/.test(secret??""))throw Error("disposable_gateway_required");
const actor="10000000-0000-4000-8000-000000000001",now=Math.floor(Date.now()/1000);
const b64=x=>Buffer.from(JSON.stringify(x)).toString("base64url");
function jwt(over={},key=secret){
 const data=b64({alg:"HS256",typ:"JWT"})+"."+b64({role:"authenticated",sub:actor,aud:"authenticated",exp:now+120,...over});
 return data+"."+createHmac("sha256",key).update(data).digest("base64url");
}
async function request(path,token,body,profile="clan_empire_data_api"){
 return fetch(origin+path,{method:"POST",headers:{"Content-Type":"application/json","Content-Profile":profile,...(token?{Authorization:"Bearer "+token}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(3000),redirect:"error"});
}
const body={p_token_hash:"d".repeat(64),p_subject:"990092000001"};
const token=jwt();
let ok;
for(let i=0;i<30;i++){
 try{const r=await request("/rpc/snapshot_v2",token,body);if(r.ok){ok=await r.json();break;}}catch{}
 await delay(1000);
}
assert.ok(ok?.character?.gameId,"gateway did not serve authenticated snapshot");
const peer=await request("/rpc/snapshot_v2",token,{...body,p_token_hash:"e".repeat(64)});
assert.equal(peer.status,200);assert.equal((await peer.json()).character.gameId,ok.character.gameId);
for(const b of [{...body,p_subject:"990092000002"},{p_token_hash:"f".repeat(64),p_subject:"990092000002"}]){
 const r=await request("/rpc/snapshot_v2",token,b);assert.equal(r.status,200);assert.equal(await r.json(),null);
}
for(const t of [undefined,jwt({sub:"10000000-0000-4000-8000-000000000002"}),jwt({aud:"wrong"}),jwt({exp:now-120}),jwt({},"other-signature-secret-123456789012345")]){
 const r=await request("/rpc/snapshot_v2",t,body);assert.ok(r.status===401||r.status===403,"unexpected denial status "+r.status);
}
for(const profile of ["clan_empire","net","public"]){
 const r=await request("/rpc/snapshot_v2",token,body,profile);assert.equal(r.status,406);
}
const hidden=await fetch(origin+"/data_api_actor",{headers:{Authorization:"Bearer "+token,"Accept-Profile":"clan_empire_data_api"}});
assert.ok(hidden.status===404||hidden.status===403);
console.log("PASS actual local PostgREST JWT signature, audience, expiry, actor, account, revoked session and private-schema denial");

const call=(name,args,t=token)=>request("/rpc/"+name,t,args);
async function result(name,args,status=200,t=token){
 const r=await call(name,args,t);assert.equal(r.status,status,name+" returned "+r.status);
 return r.json();
}
const fresh={p_token_hash:"7".repeat(64),p_proof_hash:"8".repeat(64),p_subject:"990093000001",p_auth_date:Math.floor(Date.now()/1000)};
assert.equal(typeof await result("issue_session",fresh),"string");
assert.equal(await result("issue_session",{...fresh,p_token_hash:"9".repeat(64)}),null);
await result("issue_session",{...fresh,p_subject:"990093000099"},403);
await result("character_read",{p_token_hash:fresh.p_token_hash},403,jwt({sub:"10000000-0000-4000-8000-000000000002"}));
const hash1={p_token_hash:fresh.p_token_hash};
assert.equal(await result("session_subject",hash1),fresh.p_subject);
assert.equal(await result("character_read",hash1),null);
const registrations=await Promise.all([
 result("character_register",{...hash1,p_nickname:"Gateway Wolf",p_form:"black"}),
 result("character_register",{...hash1,p_nickname:"Gateway Wolf Two",p_form:"silver"})
]);
assert.ok(registrations[0]?.gameId);
assert.equal(registrations[0].gameId,registrations[1].gameId);
const hash2={p_token_hash:"0".repeat(64)},hash3={p_token_hash:"1".repeat(64)};
assert.equal(typeof await result("issue_session",{...fresh,...hash2,p_proof_hash:"2".repeat(64)}),"string");
assert.equal(typeof await result("issue_session",{...fresh,...hash3,p_proof_hash:"3".repeat(64),p_subject:"990093000002"}),"string");
assert.equal((await result("character_read",hash2)).gameId,registrations[0].gameId);
const other=await result("character_register",{...hash3,p_nickname:"Other Gateway Wolf",p_form:"silver"});
assert.notEqual(other.gameId,registrations[0].gameId);
assert.equal(await result("revoke_session",hash1),true);
assert.equal(await result("session_subject",hash1),null);
await result("character_read",hash1,403);
await result("character_register",{...hash1,p_nickname:"Revoked",p_form:"black"},403);
assert.equal(await result("snapshot_v2",{...hash1,p_subject:fresh.p_subject}),null);
assert.equal((await result("character_read",hash2)).gameId,registrations[0].gameId);
assert.equal((await result("snapshot_v2",{...hash2,p_subject:fresh.p_subject})).character.gameId,registrations[0].gameId);
assert.equal(typeof await result("consume_limit",{p_key:"c".repeat(64)}),"boolean");
await result("consume_limit",{p_key:"c".repeat(64)},403,jwt({sub:"10000000-0000-4000-8000-000000000002"}));
console.log("PASS account RPC PostgREST allowlist, replay denial, concurrent registration, independent accounts and sessions, revocation and rate-limit RPC");

const requestId="00000000-0000-4000-8000-000000000041";
const trainArgs=h=>({p_token_hash:h,p_request_id:requestId});
const trained=await Promise.all(Array.from({length:8},(_,i)=>result("training_resolve",trainArgs((i%2?"d":"e").repeat(64)))));
assert.ok(trained.every(r=>r.xp===5&&r.level===1&&r.energy===95));
for(const h of ["d","e"]){
 const s=await result("snapshot_v2",{p_token_hash:h.repeat(64),p_subject:"990092000001"});
 assert.equal(s.character.totalXp,5);assert.equal(s.character.energy,95);
}
const otherBefore=await result("character_read",hash3);
assert.equal(otherBefore.totalXp,0);
assert.deepEqual(await result("training_resolve",trainArgs(hash3.p_token_hash)),{xp:5,level:1,energy:95});
assert.equal((await result("character_read",hash3)).totalXp,5);
await result("training_resolve",trainArgs(hash1.p_token_hash),403);
await result("training_resolve",trainArgs("d".repeat(64)),403,jwt({sub:"10000000-0000-4000-8000-000000000002"}));
await result("training_resolve",{...trainArgs("d".repeat(64)),p_request_id:"00000000-0000-0000-0000-000000000041"},400);
assert.equal((await result("character_read",{p_token_hash:"e".repeat(64)})).totalXp,5);
console.log("PASS training RPC 8 concurrent replays across two sessions, shared snapshot, other account, revoked/wrong actor and malformed UUID denial");
