import test from "node:test";
import assert from "node:assert/strict";
import {renderInstallConfig,RENDER_ORIGIN,RENDER_DB_HOST} from "./render-alpha-install.mjs";
const env={RENDER:"true",IS_PULL_REQUEST:"false",RENDER_SERVICE_ID:"srv-dcmirim8bjmc738e5un0",RENDER_SERVICE_TYPE:"web",RENDER_EXTERNAL_URL:RENDER_ORIGIN,RENDER_GIT_BRANCH:"feature/clan-empire-v0.1",RENDER_GIT_REPO_SLUG:"Denys877/lone-wolf-hq",PORT:"10000",ALPHA_PROVISION_CONFIRM:"INITIALIZE_EMPTY_EMPIRE_ALPHA_TEST",ALPHA_DB_PRIVATE_ACK:"BLOCKED_EXTERNAL_IPS",ALPHA_RUNTIME_PASSWORD:"a".repeat(32),ALPHA_OWNER_INTERNAL_URL:"postgresql://empire_alpha_owner:synthetic%21@"+RENDER_DB_HOST+"/empire_alpha_test"};
test("explicit install config restricts service, feature branch, exact internal DB and SSL",()=>{
 const c=renderInstallConfig(env);
 assert.equal(c.port,10000);assert.equal(c.db.host,RENDER_DB_HOST);assert.equal(c.db.password,"synthetic!");assert.equal(c.db.ssl,"require");
 for(const bad of [{RENDER:"false"},{IS_PULL_REQUEST:"true"},{RENDER_SERVICE_ID:"srv-else"},{RENDER_SERVICE_TYPE:"worker"},{RENDER_EXTERNAL_URL:"https://another.onrender.com"},{RENDER_GIT_BRANCH:"main"},{RENDER_GIT_REPO_SLUG:"different/repo"},{PORT:"0"}])assert.throws(()=>renderInstallConfig({...env,...bad}));
});
test("reject non-private host, different DB or login, URL query, absent confirmation or reused owner secret",()=>{
 for(const bad of [
  {ALPHA_PROVISION_CONFIRM:""},{ALPHA_DB_PRIVATE_ACK:""},{ALPHA_RUNTIME_PASSWORD:"short"},
  {ALPHA_OWNER_INTERNAL_URL:env.ALPHA_OWNER_INTERNAL_URL.replace(RENDER_DB_HOST,RENDER_DB_HOST+".frankfurt-postgres.render.com")},
  {ALPHA_OWNER_INTERNAL_URL:env.ALPHA_OWNER_INTERNAL_URL.replace(RENDER_DB_HOST,"db.example.supabase.co")},
  {ALPHA_OWNER_INTERNAL_URL:env.ALPHA_OWNER_INTERNAL_URL.replace("/empire_alpha_test","/postgres")},
  {ALPHA_OWNER_INTERNAL_URL:env.ALPHA_OWNER_INTERNAL_URL.replace("empire_alpha_owner","render_alpha_login")},
  {ALPHA_OWNER_INTERNAL_URL:env.ALPHA_OWNER_INTERNAL_URL+"?sslmode=disable"},
  {ALPHA_OWNER_INTERNAL_URL:env.ALPHA_OWNER_INTERNAL_URL.replace("synthetic%21",env.ALPHA_RUNTIME_PASSWORD)}
 ])assert.throws(()=>renderInstallConfig({...env,...bad}));
});
