// Disposable loopback CI only.
import postgres from "postgres";
import assert from "node:assert/strict";
import {createTrainingStore,TRAINING_SQL} from "./training-store.mjs";
import {createTrainingService} from "./training-service.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,max:8,prepare:false});
const allowed=new Set(Object.values(TRAINING_SQL));
let fail=false;
const store=createTrainingStore({transaction:fn=>sql.begin(async tx=>{
 await tx.unsafe("set local role clan_empire_training_runtime");
 return fn(async(statement,params)=>{if(!allowed.has(statement))throw Error("unexpected_sql");if(fail&&statement===TRAINING_SQL.insert)throw Error("forced_failure");return Array.from(await tx.unsafe(statement,params,{prepare:false}));});
})});
// Reserve a distinct synthetic identity; hunt-loot uses 987654399 in the same CI database.
const subject="987654398123456";
const train=createTrainingService({verifySession:async proof=>{assert.equal(proof,"synthetic");return {provider:"telegram",subject};},store});
try{
 const [{id}]=await sql`select clan_empire.register_verified_identity('telegram',${subject},'CI trainee','black') as id`;
 const req={proof:"synthetic",requestId:"00000000-0000-4000-8000-000000000001"};
 const results=await Promise.all(Array.from({length:8},()=>train(req)));
 assert.ok(results.every(r=>r.xp===5&&r.level===1&&r.energy===95));
 const read=async()=>{const [r]=await sql`select total_xp,energy,health from clan_empire.characters where account_id=${id}`;return r;};
 const before=await read();assert.equal(Number(before.total_xp),5);assert.equal(before.energy,95);
 const [{n}]=await sql`select count(*) as n from clan_empire.training_receipts where account_id=${id}`;assert.equal(Number(n),1);
 fail=true;await assert.rejects(train({...req,requestId:"00000000-0000-4000-8000-000000000002"}),/forced_failure/);assert.deepEqual(await read(),before);
 console.log("Training persistence: concurrency and rollback passed");
}finally{await sql.end({timeout:5});}
