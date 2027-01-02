// Disposable CI PostgreSQL only. No runtime grants or hosted credentials.
import postgres from "postgres";
import assert from "node:assert/strict";
import {createBossStore} from "./boss-store.mjs";
import {createBossService} from "./boss-service.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,max:4,prepare:false});
const subject="987659999771";
const store=createBossStore({transaction:fn=>sql.begin(tx=>fn(async(statement,params)=>Array.from(await tx.unsafe(statement,params,{prepare:false}))))},{enableChronicle:true});
const fight=createBossService({verifySession:async()=>({provider:"telegram",subject}),store});
try{
 const [{id}]=await sql`select clan_empire.register_verified_identity('telegram',${subject},'CI boss hunter','black') as id`;
 await sql`update clan_empire.characters set total_xp=1890000,health=1000,energy=100,energy_at=clock_timestamp(),health_at=clock_timestamp() where account_id=${id}`;
 const req={proof:"synthetic",requestId:"00000000-0000-4000-8000-000000000771",bossId:"forest_guardian"};
 const results=await Promise.all(Array.from({length:8},()=>fight(req)));
 assert.ok(results.every(r=>r.victory&&r.reward.gold===45));
 const [receipt]=await sql`select count(*)::int as n from clan_empire.boss_receipts where account_id=${id}`;
 assert.equal(receipt.n,1);
 const [character]=await sql`select energy from clan_empire.characters where account_id=${id}`;
 assert.equal(character.energy,80);
 const materials=await sql`select material_id,quantity from clan_empire.material_stock where account_id=${id} order by material_id`;
 assert.deepEqual(materials.map(r=>[r.material_id,Number(r.quantity)]),[["essence",1],["fang",1]]);
 const [event]=await sql`select count(*)::int as n from clan_empire.character_chronicle where account_id=${id} and event_type='boss_win'`;
 assert.equal(event.n,1);
 console.log("Boss persistence, concurrent replay and chronicle passed");
}finally{await sql.end({timeout:5});}
