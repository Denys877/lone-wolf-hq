import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {DEFAULT_RULES} from "./rules.mjs";
import {buildAtomicSnapshot,createSnapshotService,SNAPSHOT_SQL} from "./snapshot-service.mjs";
import {createCharacterApi} from "./character-api.mjs";
const proof="a".repeat(43),identity={provider:"telegram",subject:"123"};
const raw=()=>({character:{gameId:"00000000-0000-4000-8000-000000000001",nickname:"Wolf",form:"black",totalXp:0,health:100,healthAt:1000,energy:50,energyAt:1000,now:301000,rules:DEFAULT_RULES},wallet:{gold:80,crystals:0},items:[{id:"00000000-0000-4000-8000-000000000002",templateId:"weapon_common",slot:"weapon",rarity:"common",minLevel:1,equipped:true,upgrade:1}]});
test("atomic snapshot builds authoritative upgraded stats and energy at one server time",()=>{
 const s=buildAtomicSnapshot(raw());
 assert.equal(s.version,1);assert.equal(s.character.energy,51);
 assert.equal(s.character.serverTime,301000);
 assert.equal(s.inventory.items[0].upgrade,1);
 assert.equal(s.inventory.stats.strength,s.character.strength+s.inventory.bonuses.strength);
 assert.ok(s.inventory.bonuses.strength>0);
 for(const bad of [{...raw(),wallet:{gold:-1,crystals:0}},{...raw(),items:Array(30).fill(raw().items[0])},{...raw(),items:[...raw().items,...raw().items]}])assert.throws(()=>buildAtomicSnapshot(bad));
});
test("snapshot service resolves verified subject and rechecks token via parameterized query",async()=>{
 let calls=0;
 const read=createSnapshotService({verifySession:async p=>{assert.equal(p,proof);return identity;},query:async(sql,params)=>{
  calls++;assert.equal(sql,SNAPSHOT_SQL);assert.deepEqual(params,[createHash("sha256").update(proof).digest("hex"),"123"]);return {rows:[{snapshot:raw()}]};
 }});
 await assert.rejects(read("bad"),/invalid_credentials/);assert.equal(calls,0);
 assert.equal((await read(proof)).wallet.gold,80);assert.equal(calls,1);
 const revoked=createSnapshotService({verifySession:async()=>identity,query:async()=>({rows:[{snapshot:null}]})});
 await assert.rejects(revoked(proof),/invalid_credentials/);
});
test("snapshot endpoint disabled by default; origin, rate and exact proof body enforced",async()=>{
 const origin="https://alpha.example.com";let calls=0,allow=true;
 const base={service:{get:async()=>null,register:async()=>null},allowedOrigins:[origin],rateLimit:async()=>allow};
 const post=(handler,body,from=origin)=>handler(new Request(origin+"/v1/snapshot/read",{method:"POST",headers:{origin:from,"Content-Type":"application/json"},body:JSON.stringify(body)}),{rateKey:"test"});
 assert.equal((await post(createCharacterApi(base),{proof})).status,404);
 const handler=createCharacterApi({...base,snapshotService:async p=>{calls++;assert.equal(p,proof);return buildAtomicSnapshot(raw());}});
 assert.equal((await post(handler,{proof,accountId:"other"})).status,400);
 assert.equal((await post(handler,{proof},"https://other.example.com")).status,403);
 allow=false;assert.equal((await post(handler,{proof})).status,429);
 assert.equal(calls,0);allow=true;
 const result=await post(handler,{proof});assert.equal(result.status,200);assert.equal(result.headers.get("cache-control"),"no-store");
 assert.equal((await result.json()).snapshot.wallet.gold,80);assert.equal(calls,1);
});

test("recovered health in snapshot matches hunt eligibility without changing stored HP",()=>{
 const value=raw();
 value.character.health=0;
 value.character.healthAt=value.character.now-60000;
 const snapshot=buildAtomicSnapshot(value);
 assert.equal(snapshot.character.health,1);
 assert.equal(value.character.health,0);
 assert.equal(value.character.healthAt,value.character.now-60000);
 const future=raw();future.character.healthAt=future.character.now+1;
 assert.throws(()=>buildAtomicSnapshot(future),/invalid_health_state/);
});
