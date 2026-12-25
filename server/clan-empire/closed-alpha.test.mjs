import test from "node:test";
import assert from "node:assert/strict";
import {createClosedAlpha} from "./closed-alpha.mjs";
import {createHash} from "node:crypto";
const origin="https://closed.example.test",proof="A".repeat(43),requestId="00000000-0000-4000-8000-000000000001";
test("closed alpha rejects disabled configuration, revoked and unlisted sessions before gameplay SQL",async()=>{
 assert.throws(()=>createClosedAlpha(),/alpha_disabled/);
 let subject=null,queries=0,locks=0;
 const handle=createClosedAlpha({enabled:true,extended:true,origin,botToken:"fixture",allowSubject:s=>s==="123",rateSecret:"x".repeat(40),
 roleQuery:async()=>({rows:[{allowed:true}]}),
 transaction:async(name,fn)=>fn({lock:async hash=>{locks++;assert.equal(hash,createHash("sha256").update(proof).digest("hex"));return subject;},query:async()=>{queries++;throw Error("unexpected");}})});
 const post=(path,b)=>handle(new Request(origin+"/v1/"+path,{method:"POST",headers:{origin,"Content-Type":"application/json"},body:JSON.stringify({proof,...b})}),{rateKey:"fixture"});
 for(subject of [null,"456"]){
  for(const [path,b] of [["hunt/resolve",{enemyId:"forest_beast",requestId}],["training/resolve",{requestId}],["craft/create",{templateId:"weapon_common",requestId}],["daily/claim",{requestId}],["potion/change",{id:"health",action:"buy",requestId}],["shop/catalog",{}],["inventory/list",{}]]){
   assert.equal((await post(path,b)).status,401,path);
  }
 }
 assert.equal(queries,0);assert.equal(locks,14);
 subject="123";assert.equal((await post("shop/catalog",{})).status,200);
 assert.equal((await post("hunt/resolve",{enemyId:"forest_beast",requestId,xp:500})).status,400);
 assert.equal(queries,0);
});
