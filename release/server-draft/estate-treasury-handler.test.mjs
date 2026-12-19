import test from "node:test";
import assert from "node:assert/strict";
import {handleEstateTreasury} from "./estate-treasury-handler.mjs";
const event="00000000-0000-4000-8000-000000000001";
const contribution={action:"contribute",amount:20,event};
const upgrade={action:"upgrade",building:"alpha-throne",level:1,cost:30,event};
const request=(body=contribution,auth="signed")=>new Request("https://example.test/estate-treasury",{method:"POST",headers:{origin:"https://denys877.github.io","content-type":"application/json","x-telegram-init-data":auth,"x-lw-session":"a".repeat(64)},body:JSON.stringify(body)});
function fixture(rank="RECRUE"){const calls=[];return {calls,deps:{verifyIdentity:async raw=>{if(raw!=="signed")throw Error();return 123;},checkSession:async()=>true,lookupMember:async()=>({id:7,rank,is_active:true}),checkAccess:async()=>200,contribute:async(id,data)=>{calls.push([id,data]);return true;},upgrade:async(id,data)=>{calls.push([id,data]);return 2;}}};}
test("member can contribute from own verified account",async()=>{const {calls,deps}=fixture();assert.equal((await handleEstateTreasury(request(),deps)).status,200);assert.deepEqual(calls,[[7,contribution]]);});
test("duplicate contribution returns confirmed replay",async()=>{const {deps}=fixture();deps.contribute=async()=>false;const r=await handleEstateTreasury(request(),deps);assert.deepEqual(await r.json(),{ok:true,applied:false});});
for(const [name,body] of [["injected actor",{...contribution,actor_id:99}],["negative amount",{...contribution,amount:-1}],["fractional amount",{...contribution,amount:1.5}],["oversized amount",{...contribution,amount:2147483648}],["invalid event",{...contribution,event:"fake"}],["unknown action",{...contribution,action:"withdraw"}],["unknown building",{...upgrade,building:"fake"}],["oversized body",{...contribution,extra:"x".repeat(2000)}]])test(name,async()=>{const {calls,deps}=fixture("ALPHA");assert.equal((await handleEstateTreasury(request(body),deps)).status,400);assert.equal(calls.length,0);});
test("only Alpha can spend treasury",async()=>{const {calls,deps}=fixture();assert.equal((await handleEstateTreasury(request(upgrade),deps)).status,403);assert.equal(calls.length,0);});
test("Alpha upgrade forwards verified actor and exact quote",async()=>{const {calls,deps}=fixture("ALPHA");assert.equal((await handleEstateTreasury(request(upgrade),deps)).status,200);assert.deepEqual(calls,[[7,upgrade]]);});
test("forged identity denied",async()=>{const {calls,deps}=fixture();assert.equal((await handleEstateTreasury(request(contribution,"fake"),deps)).status,401);assert.equal(calls.length,0);});
test("insufficient funds returns conflict",async()=>{const {deps}=fixture();deps.contribute=async()=>{throw Error("insufficient_fangs");};assert.equal((await handleEstateTreasury(request(),deps)).status,409);});
test("unexpected errors hidden",async()=>{const {deps}=fixture();deps.contribute=async()=>{throw Error("private database detail");};const r=await handleEstateTreasury(request(),deps);assert.equal(r.status,503);assert.ok(!(await r.text()).includes("private"));});
