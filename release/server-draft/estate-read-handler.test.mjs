import test from "node:test";
import assert from "node:assert/strict";
import {handleEstateRead} from "./estate-read-handler.mjs";
const origin="https://denys877.github.io";
const request=(options={})=>new Request("https://example.test/estate-read"+(options.query||""),{method:options.method||"POST",headers:{origin:options.origin||origin,"x-telegram-init-data":options.auth??"signed","x-lw-session":options.session??"a".repeat(64)},body:options.body});
const fixture=()=>{
 const calls=[];
 const deps={
  verifyIdentity:async raw=>{if(raw!=="signed")throw Error("bad signature");return 123;},
  checkSession:async(uid,hash)=>{assert.equal(uid,123);assert.match(hash,/^[a-f0-9]{64}$/);assert.notEqual(hash,"a".repeat(64));return true;},
  lookupMember:async uid=>{assert.equal(uid,123);return {id:7,is_active:true};},
  checkAccess:async()=>200,
  readSnapshot:async id=>{calls.push(id);return {fang_balance:70,levels:{"alpha-throne":2},costs:[]};}
 };return {calls,deps};
};
test("verified identity determines member, never client input",async()=>{
 const {calls,deps}=fixture();const res=await handleEstateRead(request(),deps);
 assert.equal(res.status,200);assert.deepEqual(calls,[7]);assert.equal((await res.json()).snapshot.fang_balance,70);assert.match(res.headers.get("cache-control"),/no-store/);
});
for(const [name,opts,status] of [["bad origin",{origin:"https://evil.test"},403],["GET",{method:"GET"},405],["forged identity",{auth:"forged"},401],["missing session",{session:""},401],["member override",{query:"?member_id=99"},400],["body override",{body:'{"member_id":99}'},400],["preflight",{method:"OPTIONS"},204]]){
 test(name,async()=>{const {calls,deps}=fixture();assert.equal((await handleEstateRead(request(opts),deps)).status,status);assert.deepEqual(calls,[]);});
}
for(const [name,overrides,status] of [["revoked session",{checkSession:async()=>false},401],["inactive member",{lookupMember:async()=>({id:7,is_active:false})},403],["not a member",{lookupMember:async()=>null},403],["fortress locked",{checkAccess:async()=>423},423],["rate limit",{checkAccess:async()=>429},429],["blocked member",{checkAccess:async()=>403},403],["database error",{checkSession:async()=>{throw Error("secret database error");}},503]]){
 test(name,async()=>{const {calls,deps}=fixture();const res=await handleEstateRead(request(),{...deps,...overrides});assert.equal(res.status,status);assert.deepEqual(calls,[]);assert.ok(!(await res.text()).includes("secret database error"));});
}

test("treasury mode suppresses personal upgrade permission even for Alpha",async()=>{
 const {deps}=fixture();deps.lookupMember=async()=>({id:7,is_active:true,rank:"ALPHA"});
 deps.readSnapshot=async()=>({fang_balance:70,levels:{"alpha-throne":2},costs:[],treasury:{enabled:true,balance:50,contributed:20}});
 const res=await handleEstateRead(request(),deps);assert.equal(res.status,200);const d=await res.json();assert.equal(d.snapshot.can_upgrade,false);assert.equal(d.snapshot.treasury.balance,50);
});
test("invalid treasury data is rejected",async()=>{
 const {deps}=fixture();deps.readSnapshot=async()=>({fang_balance:70,levels:{"alpha-throne":2},costs:[],treasury:{enabled:true,balance:-1,contributed:20}});
 assert.equal((await handleEstateRead(request(),deps)).status,503);
});

test("gateway empty body stream allows authorized read",async()=>{
 const {calls,deps}=fixture();
 const req=request({body:""});
 assert.notEqual(req.body,null);
 const res=await handleEstateRead(req,deps);
 assert.equal(res.status,200);assert.deepEqual(calls,[7]);
});
test("gateway empty body still requires identity",async()=>{
 const {calls,deps}=fixture();
 assert.equal((await handleEstateRead(request({body:"",auth:"forged"}),deps)).status,401);
 assert.deepEqual(calls,[]);
});
test("whitespace payload is rejected, not treated as empty",async()=>{
 const {calls,deps}=fixture();
 assert.equal((await handleEstateRead(request({body:" "}),deps)).status,400);
 assert.deepEqual(calls,[]);
});
