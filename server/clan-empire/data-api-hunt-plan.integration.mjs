// SQL vs existing server rules. Loopback disposable PostgreSQL only.
import assert from "node:assert/strict";
import postgres from "postgres";
import {buildHuntParityCases,expectedHunt} from "./data-api-hunt-parity.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(process.env.GITHUB_ACTIONS!=="true"||!Number.isInteger(port)||port<1||port>65535)throw Error("disposable_ci_required");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,max:4,prepare:false});
try{
 const [priv]=await sql`select current_database() as db,
  has_function_privilege('authenticated','clan_empire.plan_data_hunt(jsonb,text,bigint,jsonb,jsonb)','EXECUTE') as auth,
  has_function_privilege('anon','clan_empire.plan_data_hunt(jsonb,text,bigint,jsonb,jsonb)','EXECUTE') as anon,
  has_function_privilege('service_role','clan_empire.plan_data_hunt(jsonb,text,bigint,jsonb,jsonb)','EXECUTE') as service,
  has_function_privilege('clan_empire_hunt_runtime','clan_empire.plan_data_hunt(jsonb,text,bigint,jsonb,jsonb)','EXECUTE') as hunt,
  (select provolatile='i' and not prosecdef from pg_proc where oid='clan_empire.plan_data_hunt(jsonb,text,bigint,jsonb,jsonb)'::regprocedure) as pure`;
 assert.deepEqual({...priv},{db:"empire_ci",auth:false,anon:false,service:false,hunt:true,pure:true});
 let passed=0,denied=0;
 for(const [i,c] of buildHuntParityCases().entries()){
  const expected=expectedHunt(c);
  const run=()=>sql.begin(async tx=>{
   await tx.unsafe("set local role clan_empire_hunt_runtime");
   const [r]=await tx`select clan_empire.plan_data_hunt(${JSON.stringify(c.state)}::jsonb,${c.enemy}::text,${c.now}::bigint,${JSON.stringify(c.rules)}::jsonb,${JSON.stringify(c.bonuses)}::jsonb) as result`;
   return r.result;
  });
  if(expected.error){await assert.rejects(run(),{message:expected.error,code:"22023"},"case "+i);denied++;}
  else{assert.deepEqual(await run(),expected.result,"case "+i);passed++;}
 }
 console.log("PASS hunt plan SQL/JS parity: "+passed+" outcomes, "+denied+" expected denials; no state writes or exposed RPC");
}finally{await sql.end({timeout:5});}
