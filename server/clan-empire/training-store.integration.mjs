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
 fail=false;
 // A rejected request must neither consume energy nor create a receipt.
 await sql`update clan_empire.characters set energy=4,energy_at=clock_timestamp() where account_id=${id}`;
 const low=await read();
 const retry={...req,requestId:"00000000-0000-4000-8000-000000000003"};
 await assert.rejects(train(retry),/insufficient_energy/);
 assert.deepEqual(await read(),low);
 const [rejected]=await sql`select count(*) as n from clan_empire.training_receipts where account_id=${id} and request_id=${retry.requestId}::uuid`;
 assert.equal(Number(rejected.n),0);
 // Simulate restored energy in disposable CI only; retry the same request.
 await sql`update clan_empire.characters set energy=10,energy_at=clock_timestamp() where account_id=${id}`;
 const recovered=await train(retry);
 assert.equal(recovered.energy,5);assert.equal(recovered.xp,5);
 assert.deepEqual(await train(retry),recovered);
 const after=await read();assert.equal(Number(after.total_xp),10);assert.equal(after.energy,5);
 console.log("Training persistence: concurrency, rollback and insufficient-energy recovery passed");
}finally{await sql.end({timeout:5});}
