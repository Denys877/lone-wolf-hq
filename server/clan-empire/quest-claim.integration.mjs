// Disposable CI only; never use hosted credentials.
import postgres from "postgres";
import assert from "node:assert/strict";
const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,max:8,prepare:false});
try{
 const [{id}]=await sql`select clan_empire.register_verified_identity('telegram','987654343','CI quest','black') as id`;
 const [before]=await sql`select total_xp from clan_empire.characters where account_id=${id}`;
 await sql`insert into clan_empire.hunt_receipts(account_id,request_id,enemy_id,result) select ${id},gen_random_uuid(),'forest_beast','{"enemyId":"forest_beast","victory":true}'::jsonb from generate_series(1,3)`;
 const results=await Promise.all(Array.from({length:8},async()=>{const [{r}]=await sql`select clan_empire.claim_quest(${id},'daily_hunts') as r`;return r;}));
 assert.equal(results.filter(r=>r.alreadyClaimed===false).length,1);
 assert.equal(results.filter(r=>r.alreadyClaimed===true).length,7);
 const [w]=await sql`select gold,crystals from clan_empire.wallets where account_id=${id}`;
 assert.equal(Number(w.gold),15);assert.equal(Number(w.crystals),0);
 const [after]=await sql`select total_xp from clan_empire.characters where account_id=${id}`;
 assert.equal(Number(after.total_xp),Number(before.total_xp)+30);
 const [{n}]=await sql`select count(*) as n from clan_empire.quest_claims where account_id=${id}`;assert.equal(Number(n),1);
 const [events]=await sql`select count(*) as n from clan_empire.wallet_events where account_id=${id}`;assert.equal(Number(events.n),1);
 console.log("Quest claim concurrency passed");
}finally{await sql.end({timeout:5});}
