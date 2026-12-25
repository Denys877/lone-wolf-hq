import test from "node:test";
import assert from "node:assert/strict";
import {createHuntClient,validateHunt} from "../../release/clan-empire-preview/hunt-client.mjs";
const enemy="forest_beast",id="00000000-0000-4000-8000-000000000001";
const result={enemyId:enemy,victory:true,xp:20,level:1,rounds:[{turn:1,dealt:35,received:0,health:100,enemyHealth:0}]};
test("hunt transport sends only authenticated request fields and preserves retry id",async()=>{
 const bodies=[];
 const client=createHuntClient({apiOrigin:"https://example.com",getCredentials:()=>({provider:"telegram_session",proof:"test-token"}),fetchImpl:async(url,opts)=>{
 assert.ok(url.endsWith("/v1/hunt/resolve"));assert.equal(opts.credentials,"omit");assert.equal(opts.redirect,"error");
 bodies.push(JSON.parse(opts.body));return {ok:true,json:async()=>({hunt:result})};
 }});
 assert.deepEqual(await client.hunt(enemy,id),result);
 await client.hunt(enemy,id);
 const strike={proof:"test-token",enemyId:enemy,requestId:id,move:"strike",turn:1};
 assert.deepEqual(bodies,[strike,strike]);
 await client.hunt(enemy+":4:1",id);
 assert.deepEqual(bodies[2],{...strike,move:"scout"});
});
test("invalid combat reports rejected",()=>{
 for(const bad of [{...result,enemyId:"wild_wolf"},{...result,xp:-1},{...result,victory:false},{...result,rounds:[]},{...result,rounds:[{...result.rounds[0],turn:2}]},{...result,rounds:[{...result.rounds[0],health:"100"}]}])assert.throws(()=>validateHunt(bad,enemy),/invalid_response/);
 assert.ok(Object.isFrozen(validateHunt(result,enemy).rounds[0]));
});
test("invalid credentials and request never reach network",async()=>{
 const client=createHuntClient({apiOrigin:"https://example.com",getCredentials:()=>null,fetchImpl:()=>assert.fail("network called")});
 await assert.rejects(client.hunt(enemy,id),/authentication_required/);
 await assert.rejects(client.hunt(enemy,"bad"),/invalid_request/);
});
