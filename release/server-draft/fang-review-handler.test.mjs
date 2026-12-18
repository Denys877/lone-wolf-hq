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
