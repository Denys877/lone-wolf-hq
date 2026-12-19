import test from "node:test";
import assert from "node:assert/strict";
import {handleFangReview} from "./fang-review-handler.mjs";
const input={source:"single",kind:"joint",report:"00000000-0000-4000-8000-000000000001"};
const request=(body=input)=>new Request("https://example.test/fang-review",{method:"POST",headers:{origin:"https://denys877.github.io","content-type":"application/json","x-telegram-init-data":"signed","x-lw-session":"a".repeat(64)},body:JSON.stringify(body)});
function fixture(){const calls=[];return {calls,deps:{verifyIdentity:async()=>123,checkSession:async()=>true,lookupMember:async()=>({id:7,rank:"OFFICER",is_active:true}),checkAccess:async()=>200,confirmReward:async(id,data)=>{calls.push([id,data]);return true;}}};}
test("verified officer sends only report and reward kind",async()=>{const {calls,deps}=fixture();const r=await handleFangReview(request(),deps);assert.equal(r.status,200);assert.equal((await r.json()).awarded,true);assert.deepEqual(calls,[[7,input]]);});
for(const [name,body] of [["injected amount",{...input,amount:9999}],["injected actor",{...input,actor:1}],["bad source",{...input,source:"history"}],["bad kind",{...input,kind:"other"}],["bad report",{...input,report:"fake"}]])test(name,async()=>{const {calls,deps}=fixture();assert.equal((await handleFangReview(request(body),deps)).status,400);assert.equal(calls.length,0);});
test("ordinary member denied",async()=>{const {calls,deps}=fixture();deps.lookupMember=async()=>({id:7,rank:"RECRUE",is_active:true});assert.equal((await handleFangReview(request(),deps)).status,403);assert.equal(calls.length,0);});
test("duplicate is successful without another reward",async()=>{const {deps}=fixture();deps.confirmReward=async()=>false;const r=await handleFangReview(request(),deps);assert.equal(r.status,200);assert.equal((await r.json()).awarded,false);});
test("disabled policy rejected",async()=>{const {deps}=fixture();deps.confirmReward=async()=>{throw Error("rewards_disabled");};assert.equal((await handleFangReview(request(),deps)).status,409);});
test("private database errors hidden",async()=>{const {deps}=fixture();deps.confirmReward=async()=>{throw Error("private detail");};const r=await handleFangReview(request(),deps);assert.equal(r.status,503);assert.ok(!(await r.text()).includes("private"));});

test("queue derives actor from session and strips private fields",async()=>{
 const {deps}=fixture();deps.queue=async id=>{assert.equal(id,7);return {unique_amount:5,joint_amount:10,has_more:false,reports:[{source:"single",report:input.report,member_name:"Wolf",created_at:"2026-12-19T10:00:00Z",unique_status:"awarded",joint_status:"pending",evidence_sha256:"secret"}]};};
 const r=await handleFangReview(request({action:"queue"}),deps);assert.equal(r.status,200);const d=await r.json();assert.equal(d.queue.reports[0].joint_status,"pending");assert.equal("evidence_sha256" in d.queue.reports[0],false);
});
test("queue rejects injected actor and ordinary member",async()=>{
 const {deps}=fixture();deps.queue=async()=>{throw Error("must not call");};
 assert.equal((await handleFangReview(request({action:"queue",actor:1}),deps)).status,400);
 deps.lookupMember=async()=>({id:7,rank:"RECRUE",is_active:true});assert.equal((await handleFangReview(request({action:"queue"}),deps)).status,403);
});
test("decline is a distinct decision and cannot change an awarded reward",async()=>{
 const {deps,calls}=fixture();const decline={...input,kind:"decline_joint"};const r=await handleFangReview(request(decline),deps);assert.deepEqual(await r.json(),{ok:true,declined:true});assert.deepEqual(calls,[[7,decline]]);
 deps.confirmReward=async()=>{throw Error("already_awarded");};assert.equal((await handleFangReview(request(decline),deps)).status,409);
});
test("malformed queue is rejected",async()=>{
 const {deps}=fixture();deps.queue=async()=>({reports:[{}],unique_amount:5,joint_amount:10,has_more:false});assert.equal((await handleFangReview(request({action:"queue"}),deps)).status,503);
});

test("queue exposes declaration only to command; does not award",async()=>{
 const {deps,calls}=fixture();
 const row={source:"single",report:input.report,member_name:"Wolf",created_at:"2026-12-19T10:00:00Z",unique_status:"pending",joint_status:"pending"};
 for(const value of [true,false,null]){
  deps.queue=async()=>({unique_amount:5,joint_amount:10,has_more:false,reports:[{...row,joint_match_declared:value,evidence_sha256:"secret"}]});
  const res=await handleFangReview(request({action:"queue"}),deps);
  assert.equal(res.status,200);const d=await res.json();assert.equal(d.queue.reports[0].joint_match_declared,value);assert.equal("evidence_sha256" in d.queue.reports[0],false);
 }
 deps.queue=async()=>({unique_amount:5,joint_amount:10,has_more:false,reports:[{...row,joint_match_declared:"true"}]});
 assert.equal((await handleFangReview(request({action:"queue"}),deps)).status,503);
 assert.equal(calls.length,0);
});
