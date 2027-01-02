import test from "node:test";
import assert from "node:assert/strict";
import {upgradeConfig,gameEnv,loadMigration,applyAlphaUpgrade,MIGRATIONS,CONFIRM} from "./render-alpha-upgrade.mjs";
import {RENDER_ORIGIN,RENDER_DB_HOST} from "./render-alpha-install.mjs";
const env={RENDER:"true",IS_PULL_REQUEST:"false",RENDER_SERVICE_ID:"srv-dcmirim8bjmc738e5un0",RENDER_SERVICE_TYPE:"web",RENDER_EXTERNAL_URL:RENDER_ORIGIN,RENDER_GIT_BRANCH:"feature/clan-empire-v0.1",RENDER_GIT_REPO_SLUG:"Denys877/lone-wolf-hq",PORT:"10000",ALPHA_UPGRADE_CONFIRM:CONFIRM,ALPHA_DB_PRIVATE_ACK:"BLOCKED_EXTERNAL_IPS",ALPHA_RUNTIME_PASSWORD:"a".repeat(32),ALPHA_OWNER_INTERNAL_URL:"postgresql://empire_alpha_owner:synthetic%21@"+RENDER_DB_HOST+"/empire_alpha_test"};
test("combined upgrade accepts only the exact test service, database and confirmation",()=>{
 assert.equal(upgradeConfig(env).db.ssl,"require");
 for(const bad of [{ALPHA_UPGRADE_CONFIRM:"yes"},{ALPHA_PROVISION_CONFIRM:"x"},{ALPHA_DB_PRIVATE_ACK:""},{RENDER_GIT_BRANCH:"main"},{RENDER_SERVICE_ID:"wrong"},
  {ALPHA_OWNER_INTERNAL_URL:env.ALPHA_OWNER_INTERNAL_URL.replace(RENDER_DB_HOST,"prod.supabase.co")},{ALPHA_OWNER_INTERNAL_URL:undefined}])assert.throws(()=>upgradeConfig({...env,...bad}));
});
test("the game process never receives the owner secret",()=>{
 const clean=gameEnv(env);
 assert.deepEqual(Object.keys(env).filter(k=>!Object.hasOwn(clean,k)).sort(),["ALPHA_DB_PRIVATE_ACK","ALPHA_OWNER_INTERNAL_URL","ALPHA_UPGRADE_CONFIRM"]);
 assert.equal(Object.hasOwn(gameEnv({...env,ALPHA_GIFT:"x"}),"ALPHA_GIFT"),false);
});
test("all reviewed migrations match their digests and leave the transaction to the caller",async()=>{
 assert.deepEqual(MIGRATIONS.map(m=>m.name),["potions","sale","battle","bosses","wilds","lair","map","strikes","world-boss","clans","friends","referrals","inviter","welcome","raid-loot","circles","hero","memories","looks","quests","yard","prices","marked","forts","district","clan-levels","clan-work","guards","burning","clan-hosts","market","forge","sets","npc","remedies","curve"]);
 for(const m of MIGRATIONS)assert.doesNotMatch(await loadMigration(m),/^(begin|commit|rollback);/mi);
 await assert.rejects(loadMigration({...MIGRATIONS[0],digest:"0"}),/migration_digest_mismatch/);
});
test("a foreign database is refused before any lock or change",async()=>{
 const seen=[];
 const sql={begin:async f=>f({unsafe:async q=>{seen.push(q);return [{db:"postgres",login:"postgres",role:"postgres"}];}})};
 await assert.rejects(applyAlphaUpgrade(sql),/wrong_database_identity/);assert.equal(seen.length,1);
});
