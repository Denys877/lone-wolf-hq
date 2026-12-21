import test from "node:test";
import assert from "node:assert/strict";
import {createQuestService} from "./quest-service.mjs";
function setup(){
 const calls=[];
 const service=createQuestService({verifySession:async p=>p==="valid"?{provider:"telegram",subject:"123"}:null,store:{list:async i=>{calls.push(i);return [];},claim:async(i,q)=>{calls.push([i,q]);return {alreadyClaimed:false};}}});
 return {service,calls};
}
test("verified identity only reaches store",async()=>{const {service,calls}=setup();await service.list("valid");await service.claim("valid","daily_hunts");assert.deepEqual(calls,[{provider:"telegram",subject:"123"},[{provider:"telegram",subject:"123"},"daily_hunts"]]);});
test("invalid proof cannot reach store",async()=>{const {service,calls}=setup();await assert.rejects(service.list("bad"),/invalid_credentials/);await assert.rejects(service.claim("bad","daily_hunts"),/invalid_credentials/);assert.deepEqual(calls,[]);});
test("unknown quest rejected",async()=>{const {service,calls}=setup();await assert.rejects(service.claim("valid","fake"),/unknown_quest/);assert.deepEqual(calls,[]);});
