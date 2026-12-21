// Disposable CI PostgreSQL only.
import postgres from "postgres";
import assert from "node:assert/strict";
import {createHuntStore,HUNT_SQL} from "./hunt-store.mjs";
import {LOOT_SQL} from "./loot-store.mjs";
import {createHuntService} from "./hunt-service.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,max:8,prepare:false});
const allowed=new Set([...Object.values(HUNT_SQL),...Object.values(LOOT_SQL)]);
let fail=false;
const store=createHuntStore({transaction:fn=>sql.begin(tx=>fn(async(statement,params)=>{
 if(!allowed.has(statement))throw Error("unexpected_sql");
 if(fail&&statement===LOOT_SQL.record)throw Error("forced_loot_failure");
 return Array.from(await tx.unsafe(statement,params,{prepare:false}));
}))},{random:()=>0});
const subject="987654399";
const service=createHuntService({verifySession:async()=>({provider:"telegram",subject}),store,enableRewards:true,enableLoot:true});
try{
 const [{id}]=await sql`select clan_empire.register_verified_identity('telegram',${subject},'CI loot hunter','black') as id`;
 const req={proof:"synthetic",requestId:"00000000-0000-4000-8000-000000000001",enemyId:"forest_beast"};
 const results=await Promise.all(Array.from({length:8},()=>service(req)));
 assert.ok(results[0].lootItemId);assert.ok(results.every(r=>r.lootItemId===results[0].lootItemId));
 const snapshot=async()=>{const [r]=await sql`select c.total_xp,c.energy,w.gold,(select count(*) from clan_empire.inventory_items where account_id=c.account_id) as items,(select count(*) from clan_empire.hunt_loot_receipts where account_id=c.account_id) as loot,(select count(*) from clan_empire.hunt_receipts where account_id=c.account_id) as hunts from clan_empire.characters c join clan_empire.wallets w using(account_id) where c.account_id=${id}`;return r;};
 const before=await snapshot();
 assert.equal(Number(before.items),1);assert.equal(Number(before.loot),1);assert.equal(Number(before.hunts),1);assert.equal(Number(before.total_xp),20);assert.equal(before.energy,90);assert.equal(Number(before.gold),10);
 fail=true;await assert.rejects(service({...req,requestId:"00000000-0000-4000-8000-000000000002"}),/forced_loot_failure/);assert.deepEqual(await snapshot(),before);
 console.log("Hunt loot concurrency and rollback passed");
}finally{await sql.end({timeout:5});}
