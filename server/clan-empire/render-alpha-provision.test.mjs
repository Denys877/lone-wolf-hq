import test from "node:test";
import assert from "node:assert/strict";
import {loadRenderMigrations,provisionRenderAlpha} from "./render-alpha-provision.mjs";
test("manifest is exact, digest-checked, transaction-contained and only applies approved ownership transfers",async()=>{
 const m=await loadRenderMigrations();assert.equal(m.length,40);
 assert.equal(m.filter(x=>x.sql.includes("grant create on schema clan_empire to")).length,3);
 for(const a of m)assert.doesNotMatch(a.sql,/^(begin|commit|rollback);/im);
 assert.ok(m.at(-1).sql.includes("current_database()<>'empire_alpha_test'"));
 assert.ok(m.at(-1).sql.includes("render_alpha_login"));
 assert.ok(!m.at(-1).sql.includes('public."Members"'));
});
test("no provision call without explicit confirmation or invalid runtime password",async()=>{
 let calls=0;const sql={begin(){calls++;}};
 for(const options of [{sql,runtimePassword:"a".repeat(32)},{sql,runtimePassword:"a",confirmed:true},{sql,runtimePassword:"'".repeat(32),confirmed:true}])await assert.rejects(provisionRenderAlpha(options),/provision_not_confirmed/);
 assert.equal(calls,0);
});
test("preflight denies wrong DB/owner, existing schema and unsupported PostgreSQL before DDL",async()=>{
 const row={db:"empire_alpha_test",login:"empire_alpha_owner",role:"empire_alpha_owner",version:170000,rolcreaterole:true,rolsuper:false,rolbypassrls:false,foreign_schemas:0,foreign_extensions:0,public_objects:0,public_functions:0,foreign_servers:0,conflicting_roles:0};
 for(const change of [{db:"postgres"},{login:"postgres"},{rolsuper:true},{foreign_schemas:1},{foreign_extensions:1},{public_objects:1},{public_functions:1},{conflicting_roles:1},{version:180000}]){
  let calls=[];const sql={begin:fn=>fn({unsafe:async statement=>{calls.push(statement);return statement.includes("current_database() as db")?[{...row,...change}]:[];}})};
  await assert.rejects(provisionRenderAlpha({sql,runtimePassword:"a".repeat(32),confirmed:true}),/unsafe_or_nonempty_render_database/);
  assert.equal(calls.length,4);assert.ok(!calls.some(s=>s.includes("create role")));
 }
});
