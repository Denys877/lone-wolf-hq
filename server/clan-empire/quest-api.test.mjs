import test from "node:test";
import assert from "node:assert/strict";
import {createCharacterApi} from "./character-api.mjs";
const origin="https://example.test";
function setup(enabled=true,limited=false){
 const calls=[];
 const api=createCharacterApi({service:{get:async()=>null,register:async()=>null},allowedOrigins:[origin],rateLimit:async()=>!limited,questService:enabled?{list:async p=>{calls.push(p);if(p==="bad")throw Error("invalid_credentials");return [];},claim:async(p,q)=>{calls.push([p,q]);if(q==="incomplete")throw Error("quest_incomplete");return {alreadyClaimed:false};}}:undefined});
 const send=(path,body,o=origin)=>api(new Request(origin+"/v1/quests/"+path,{method:"POST",headers:{origin:o,"content-type":"application/json"},body:JSON.stringify(body)}),{rateKey:"test"});
 return {send,calls};
}
test("quest list and claim",async()=>{const {send,calls}=setup();let r=await send("list",{proof:"valid"});assert.equal(r.status,200);assert.deepEqual(await r.json(),{quests:[]});r=await send("claim",{proof:"valid",questId:"daily_hunts"});assert.equal(r.status,200);assert.deepEqual(calls,["valid",["valid","daily_hunts"]]);});
test("reject injected account and foreign origin",async()=>{const {send,calls}=setup();assert.equal((await send("claim",{proof:"valid",questId:"daily_hunts",accountId:"other"})).status,400);assert.equal((await send("list",{proof:"valid"},"https://other.test")).status,403);assert.deepEqual(calls,[]);});
test("authentication and incomplete quest errors",async()=>{const {send}=setup();assert.equal((await send("list",{proof:"bad"})).status,401);assert.equal((await send("claim",{proof:"valid",questId:"incomplete"})).status,409);});
test("disabled and rate limited routes",async()=>{assert.equal((await setup(false).send("list",{proof:"valid"})).status,404);const {send,calls}=setup(true,true);assert.equal((await send("list",{proof:"valid"})).status,429);assert.deepEqual(calls,[]);});
