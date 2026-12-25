import test from "node:test";
import assert from "node:assert/strict";
import {renderPotionUpgradeConfig,applyPotionUpgrade,CONFIRM} from "./render-alpha-potions-upgrade.mjs";
import {RENDER_ORIGIN,RENDER_DB_HOST} from "./render-alpha-install.mjs";
const env={RENDER:"true",IS_PULL_REQUEST:"false",RENDER_SERVICE_ID:"srv-dcmirim8bjmc738e5un0",RENDER_SERVICE_TYPE:"web",RENDER_EXTERNAL_URL:RENDER_ORIGIN,RENDER_GIT_BRANCH:"feature/clan-empire-v0.1",RENDER_GIT_REPO_SLUG:"Denys877/lone-wolf-hq",PORT:"10000",ALPHA_POTIONS_UPGRADE_CONFIRM:CONFIRM,ALPHA_DB_PRIVATE_ACK:"BLOCKED_EXTERNAL_IPS",ALPHA_RUNTIME_PASSWORD:"a".repeat(32),ALPHA_OWNER_INTERNAL_URL:"postgresql://empire_alpha_owner:synthetic%21@"+RENDER_DB_HOST+"/empire_alpha_test"};
test("upgrade only accepts exact private existing test service and separate confirmation",()=>{
 const c=renderPotionUpgradeConfig(env);
 assert.equal(c.db.database,"empire_alpha_test");
 assert.equal(c.db.ssl,"require");
 for(const bad of [{ALPHA_POTIONS_UPGRADE_CONFIRM:""},{ALPHA_PROVISION_CONFIRM:"INITIALIZE_EMPTY_EMPIRE_ALPHA_TEST"},{ALPHA_DB_PRIVATE_ACK:""},{RENDER_GIT_BRANCH:"main"},{RENDER_SERVICE_ID:"wrong"},{ALPHA_OWNER_INTERNAL_URL:env.ALPHA_OWNER_INTERNAL_URL.replace(RENDER_DB_HOST,"prod.supabase.co")},{ALPHA_OWNER_INTERNAL_URL:env.ALPHA_OWNER_INTERNAL_URL.replace("empire_alpha_owner","render_alpha_login")},{ALPHA_OWNER_INTERNAL_URL:env.ALPHA_OWNER_INTERNAL_URL+"?sslmode=disable"}])assert.throws(()=>renderPotionUpgradeConfig({...env,...bad}));
});
test("upgrade uses reviewed SQL inside one transaction without installer or explicit commit",async()=>{
 let runs=0;
 const sql={begin:async fn=>fn({unsafe:async statement=>{
  runs++;assert.match(statement,/isolated Render alpha owner only/);assert.match(statement,/create role render_alpha_potion/);
  assert.doesNotMatch(statement,/^begin;|^commit;/mi);
 }})};
 assert.equal(await applyPotionUpgrade(sql),true);assert.equal(runs,1);
});
