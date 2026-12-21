import test from "node:test";
import assert from "node:assert/strict";
import {createWebVerifier} from "./web-auth.mjs";
import {createLinkService} from "./link-service.mjs";
import {createHash} from "node:crypto";
const projectUrl="https://synthetic.supabase.co",uid="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",sid="bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",now=1800000000;
const claims={sub:uid,session_id:sid,iss:projectUrl+"/auth/v1",role:"authenticated",aud:"authenticated",is_anonymous:false,iat:now-5,exp:now+60};
const user={id:uid,is_anonymous:false,email_confirmed_at:"2026-01-01"};
const jwt=(overrides={})=>"e30."+Buffer.from(JSON.stringify({...claims,...overrides})).toString("base64url")+".synthetic";
const make=({u=user,active=true,ok=true,fetchImpl}={})=>createWebVerifier({projectUrl,publishableKey:"synthetic",now:()=>now,sessionIsActive:async(id,s)=>active&&id===uid&&s===sid,fetchImpl:fetchImpl??(async()=>({ok,json:async()=>u}))});
test("verified web identity",async()=>assert.deepEqual(await make()(jwt()),{provider:"web",subject:uid,sessionId:sid}));
test("auth rejection",async()=>assert.rejects(make({ok:false})(jwt()),/invalid_web_credentials/));
test("revoked session",async()=>assert.rejects(make({active:false})(jwt()),/invalid_web_credentials/));
test("anonymous user",async()=>assert.rejects(make({u:{...user,is_anonymous:true}})(jwt()),/invalid_web_credentials/));
test("unconfirmed contact",async()=>assert.rejects(make({u:{...user,email_confirmed_at:null}})(jwt()),/invalid_web_credentials/));
for(const [name,override] of Object.entries({expired:{exp:now},wrongIssuer:{iss:"https://other.supabase.co/auth/v1"},wrongRole:{role:"service_role"},wrongSubject:{sub:sid},anonymousClaim:{is_anonymous:true},wrongAudience:{aud:"anon"},missingSession:{session_id:null},future:{iat:now+31}})){
  test(name,async()=>assert.rejects(make()(jwt(override)),/invalid_web_credentials/));
}
test("request fixed to configured Auth endpoint",async()=>{
  const token=jwt();
  let request;
  const verifier=make({fetchImpl:async(url,options)=>{
    request={url,options};
    return {ok:true,json:async()=>user};
  }});
  const identity=await verifier(token);
  assert.equal(identity.subject,uid);
  assert.ok(request,"Auth request was not made");
  assert.equal(request.url,projectUrl+"/auth/v1/user");
  assert.equal(request.options.method,"GET");
  assert.equal(request.options.headers.Authorization,"Bearer "+token);
  assert.equal(request.options.headers.apikey,"synthetic");
  assert.equal(request.options.redirect,"error");
  assert.equal(request.options.cache,"no-store");
});
test("Auth network failure is rejected",async()=>{
  await assert.rejects(make({fetchImpl:async()=>{throw new Error("network unavailable");}})(jwt()),/invalid_web_credentials/);
});
test("invalid Auth response is rejected",async()=>{
  await assert.rejects(make({fetchImpl:async()=>({ok:true,json:async()=>{throw new Error("invalid JSON");}})})(jwt()),/invalid_web_credentials/);
});
test("link token hashed, both proofs rechecked, explicit consent",async()=>{
  let webCalls=0,tgCalls=0,issued,confirmed;
  const s=createLinkService({verifyWeb:async()=>{webCalls++;return {provider:"web",subject:uid,sessionId:sid};},verifyTelegram:async()=>{tgCalls++;return {provider:"telegram",subject:"123"};},store:{issue:async(x)=>{issued=x;},confirm:async(x)=>{confirmed=x;return "account";}}});
  const input={webToken:"test",telegramInitData:"test"};
  const a=await s.issue(input);
  assert.equal(a.challenge.length,43);assert.equal(a.expiresInSeconds,300);
  assert.equal(issued.hash,createHash("sha256").update(a.challenge).digest("hex"));
  assert.equal(issued.session,sid);
  await assert.rejects(s.confirm({...input,challenge:a.challenge,consent:false}),/confirmation_required/);
  assert.equal(await s.confirm({...input,challenge:a.challenge,consent:true}),"account");
  assert.deepEqual(confirmed,issued);assert.equal(webCalls,2);assert.equal(tgCalls,2);
});
test("invalid proof cannot create challenge",async()=>{
  const s=createLinkService({verifyWeb:async()=>{throw new Error("bad");},verifyTelegram:async()=>{throw new Error("not called");},store:{issue:async()=>assert.fail("store called"),confirm:async()=>assert.fail("store called")}});
  await assert.rejects(s.issue({}),/bad/);
});
