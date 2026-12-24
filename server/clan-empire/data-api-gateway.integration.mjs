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
