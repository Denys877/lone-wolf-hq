import test from "node:test";
import assert from "node:assert/strict";
import {createClosedAlphaDriver,ALPHA_ROLE_SQL,ALPHA_ACTIVE_ROLE_SQL} from "./closed-alpha-driver.mjs";
import {HUNT_SQL} from "./hunt-store.mjs";
import {TRAINING_SQL} from "./training-store.mjs";
import {PURCHASE_SQL} from "./shop-purchase-adapter.mjs";
import {RATE_SQL} from "./runtime.mjs";
const account="00000000-0000-4000-8000-000000000001",other="00000000-0000-4000-8000-000000000002",hash="a".repeat(64);
function fixture({admin=false,missing=false}={}){
 const calls=[];let begins=0;
 const sql={async begin(fn){
  begins++;let role="ci_alpha_login";
  const tx={async unsafe(s,p=[]){
   calls.push([s,p]);
   if(s===ALPHA_ROLE_SQL)return [{login:"ci_alpha_login",role,db:"empire_ci",rolsuper:admin,rolinherit:false,rolcreaterole:false,rolcreatedb:false,rolreplication:false,rolbypassrls:false,rolcanlogin:true}];
   if(s.startsWith("set local role ")){role=s.slice(15);return [];}
   if(s===ALPHA_ACTIVE_ROLE_SQL)return [{role}];
   if(s.startsWith("select subject from clan_empire.telegram_sessions"))return missing?[]:[{subject:"123"}];
   if(s.startsWith("select account_id from clan_empire.identities"))return [{account_id:account}];
   return [];
  }};
  return fn(tx);
 }};
 return {driver:createClosedAlphaDriver({sql,loginRole:"ci_alpha_login",database:"empire_ci"}),calls,begins:()=>begins};
}
test("CI driver refuses admin credentials and unknown roles or statements",async()=>{
 assert.throws(()=>createClosedAlphaDriver({sql:{begin(){}},loginRole:"postgres",database:"empire_ci"}),/isolated_ci_required/);
 const admin=fixture({admin:true});
 await assert.rejects(admin.driver.roleQuery("clan_empire_runtime",RATE_SQL,[hash]),/unsafe_alpha_login/);
 const f=fixture();
 await assert.rejects(f.driver.roleQuery("postgres",RATE_SQL,[hash]),/unexpected_sql/);
 await assert.rejects(f.driver.roleQuery("clan_empire_runtime","select 1",[]),/unexpected_sql/);
 await assert.rejects(f.driver.transaction("postgres",()=>{}),/unsupported_role/);
 assert.equal(f.begins(),0);
});
test("mutation lock binds exact identity and account, and forbids other SQL even within a role",async()=>{
 const f=fixture();
 await f.driver.transaction("hunt",async({lock,query})=>{
  await assert.rejects(query(HUNT_SQL.lock,["telegram","123"]),/unexpected_sql/);
  assert.equal(await lock(hash),"123");
  await assert.rejects(lock(hash),/invalid_credentials/);
  await assert.rejects(query(HUNT_SQL.lock,["telegram","124"]),/identity_scope_denied/);
  await assert.rejects(query(HUNT_SQL.save,[other,5,100,90,0,0]),/account_scope_denied/);
  await assert.rejects(query(TRAINING_SQL.save,[account,5,95,0]),/unexpected_sql/);
  await query(HUNT_SQL.lock,["telegram","123"]);
  await query(HUNT_SQL.save,[account,20,90,90,0,0]);
 });
 assert.ok(f.calls.some(([s,p])=>s.includes("alpha_account")&&p[0]===account&&p[1]==="123"));
 assert.ok(f.calls.some(([s])=>s==="set local role ci_alpha_hunt"));
 assert.equal(f.calls.filter(([s])=>s===HUNT_SQL.save).length,1);
});
test("missing session never exposes mutation role, shop validates subject",async()=>{
 const f=fixture({missing:true});
 await f.driver.transaction("shop",async({lock,query})=>{
  assert.equal(await lock(hash),null);
  await assert.rejects(query(PURCHASE_SQL,["telegram","123","weapon_common",account]),/unexpected_sql/);
 });
 assert.ok(!f.calls.some(([s])=>s==="set local role clan_empire_shop_runtime"));
 const valid=fixture();
 await valid.driver.transaction("shop",async({lock,query})=>{
  await lock(hash);
  await assert.rejects(query(PURCHASE_SQL,["telegram","456","weapon_common",account]),/identity_scope_denied/);
  await query(PURCHASE_SQL,["telegram","123","weapon_common",account]);
 });
 assert.equal(valid.calls.filter(([s])=>s===PURCHASE_SQL).length,1);
});
