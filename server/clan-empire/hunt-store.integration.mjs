// CI-only owner connection to disposable loopback DB. Not a hosted driver.
import postgres from "postgres";
import assert from "node:assert/strict";
import {createHuntStore,HUNT_SQL} from "./hunt-store.mjs";
import {createHuntService} from "./hunt-service.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,max:8,prepare:false});
const allowed=new Set(Object.values(HUNT_SQL));
let fail=false;
const store=createHuntStore({transaction:fn=>sql.begin(async tx=>{if(process.env.HUNT_RESTRICTED_ROLE==="1")await tx.unsafe("set local role clan_empire_hunt_runtime");return fn(async(statement,params)=>{if(!allowed.has(statement))throw Error("unexpected_sql");if(fail&&statement===HUNT_SQL.insert)throw Error("forced_failure");return Array.from(await tx.unsafe(statement,params,{prepare:false}));});})});
const restricted=process.env.HUNT_RESTRICTED_ROLE==="1";
const rewards=process.env.HUNT_REWARDS==="1";
const subject=rewards?"987654333":restricted?"987654330":"987654329";
const service=createHuntService({verifySession:async proof=>{assert.equal(proof,"synthetic");return {provider:"telegram",subject};},store,enableRewards:rewards});
try{
 const [{id}]=await sql`select clan_empire.register_verified_identity('telegram',${subject},'CI hunter','black') as id`;
 const req={proof:"synthetic",requestId:"00000000-0000-4000-8000-000000000001",enemyId:"forest_beast"};
 const results=await Promise.all(Array.from({length:8},()=>service(req)));
 assert.ok(results.every(r=>r.xp===20&&r.victory));
 const read=async()=>{const [r]=await sql`select total_xp,energy,health from clan_empire.characters where account_id=${id}`;return r;};
 const before=await read();assert.equal(Number(before.total_xp),20);assert.equal(before.energy,90);
 const [{n}]=await sql`select count(*) as n from clan_empire.hunt_receipts where account_id=${id}`;assert.equal(Number(n),1);
 fail=true;await assert.rejects(service({...req,requestId:"00000000-0000-4000-8000-000000000002"}),/forced_failure/);assert.deepEqual(await read(),before);
 if(rewards){const [w]=await sql`select gold,crystals from clan_empire.wallets where account_id=${id}`;assert.equal(Number(w.gold),10);assert.equal(Number(w.crystals),0);const [e]=await sql`select count(*) as n from clan_empire.wallet_events where account_id=${id}`;assert.equal(Number(e.n),1);assert.ok(results.every(r=>r.reward.gold===10));}
 console.log("Hunt persistence: concurrency and rollback passed");
}finally{await sql.end({timeout:5});}
