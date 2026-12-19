import test from "node:test";
import assert from "node:assert/strict";
import {handleProfileCosmetics} from "./profile-cosmetics-handler.mjs";
const buy={action:"buy",item:"frame-bronze",cost:25,event:"00000000-0000-4000-8000-000000000001"};
const equip={action:"equip",category:"frame",item:"frame-bronze"};
const request=(body=buy,auth="signed",origin="https://denys877.github.io")=>new Request("https://example.test/profile-cosmetics",{method:"POST",headers:{origin,"content-type":"application/json","x-telegram-init-data":auth,"x-lw-session":"a".repeat(64)},body:JSON.stringify(body)});
function fixture(){const calls=[];return {calls,deps:{verifyIdentity:async raw=>{if(raw!=="signed")throw Error();return 123;},checkSession:async()=>true,lookupMember:async()=>({id:7,rank:"RECRUE",is_active:true}),checkAccess:async()=>200,buy:async(id,data)=>{calls.push([id,data]);return true;},equip:async(id,data)=>{calls.push([id,data]);return true;}}};}
for(const [name,input] of [["purchase",buy],["equip",equip],["unequip",{...equip,item:null}]])test(name+" uses verified actor",async()=>{const {calls,deps}=fixture();assert.equal((await handleProfileCosmetics(request(input),deps)).status,200);assert.deepEqual(calls,[[7,input]]);});
test("duplicate purchase is successful replay",async()=>{const {deps}=fixture();deps.buy=async()=>false;assert.deepEqual(await (await handleProfileCosmetics(request(),deps)).json(),{ok:true,applied:false});});
for(const [name,input] of [["actor injection",{...buy,member_id:99}],["rank purchase",{...buy,item:"rank-alpha"}],["negative price",{...buy,cost:-1}],["fractional price",{...buy,cost:1.5}],["bad event",{...buy,event:"fake"}],["wrong category",{...equip,category:"crest"}],["unknown category",{...equip,category:"rank",item:null}],["oversized body",{...buy,extra:"x".repeat(2000)}]])test(name,async()=>{const {calls,deps}=fixture();assert.equal((await handleProfileCosmetics(request(input),deps)).status,400);assert.equal(calls.length,0);});
test("forged identity",async()=>{const {calls,deps}=fixture();assert.equal((await handleProfileCosmetics(request(buy,"fake"),deps)).status,401);assert.equal(calls.length,0);});
test("foreign origin",async()=>{const {calls,deps}=fixture();assert.equal((await handleProfileCosmetics(request(buy,"signed","https://evil.test"),deps)).status,403);assert.equal(calls.length,0);});
test("unowned item rejected",async()=>{const {deps}=fixture();deps.equip=async()=>{throw Error("not_owned");};assert.equal((await handleProfileCosmetics(request(equip),deps)).status,409);});
test("changed price rejected",async()=>{const {deps}=fixture();deps.buy=async()=>{throw Error("price_changed");};assert.equal((await handleProfileCosmetics(request(),deps)).status,409);});
test("database details hidden",async()=>{const {deps}=fixture();deps.buy=async()=>{throw Error("private detail");};const r=await handleProfileCosmetics(request(),deps);assert.equal(r.status,503);assert.ok(!(await r.text()).includes("private"));});
