// One-time start command ONLY for the existing private Render alpha.
// Never calls the empty-database installer and never serves gameplay as owner.
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {renderInstallConfig} from "./render-alpha-install.mjs";
import {LOGIN} from "./render-alpha-provision.mjs";
import {auditRenderRuntime} from "./render-alpha-runtime.mjs";
import {createRenderAlphaServer} from "./render-alpha.mjs";
export const CONFIRM="UPGRADE_EXISTING_EMPIRE_ALPHA_POTIONS";
const digest="39db769189c926fb1f36ac21a1997e628e726a14b56950134d11c88c823c0cb2";
export function renderPotionUpgradeConfig(env){
 if(env.ALPHA_POTIONS_UPGRADE_CONFIRM!==CONFIRM||Object.hasOwn(env,"ALPHA_PROVISION_CONFIRM"))throw Error("missing_upgrade_confirmation");
 // Reuse the installer's exact service/host/DB/owner/TLS credential validator.
 // This does not invoke provisioning or accept its confirmation flag from env.
 return renderInstallConfig({...env,ALPHA_PROVISION_CONFIRM:"INITIALIZE_EMPTY_EMPIRE_ALPHA_TEST"});
}
export async function applyPotionUpgrade(sql){
 // Guarded SQL itself checks session_user, current database, memberships, RLS,
 // and a transaction advisory lock, with no writes to existing player rows.
 const source=await readFile(new URL("./render-alpha-potions-upgrade.sql",import.meta.url),"utf8");
 if(createHash("sha256").update(source).digest("hex")!==digest)throw Error("migration_digest_mismatch");
 const match=source.match(/^begin;\r?\n([\s\S]+)\r?\ncommit;\s*$/m);
 if(!match)throw Error("migration_transaction_missing");
 return sql.begin(async tx=>{
  await tx.unsafe(match[1]);
  return true;
 });
}
async function run(){
 const c=renderPotionUpgradeConfig(process.env);
 const {default:postgres}=await import("postgres");
 const owner=postgres(c.db);
 const runtime=postgres({...c.db,username:LOGIN,password:c.runtimePassword});
 try{
  // Restarts after a successful upgrade must not reapply the migration.
  const [check]=await owner.unsafe("select current_database() as db, session_user as login, current_user as role, exists(select 1 from pg_catalog.pg_roles where rolname='render_alpha_potion') as applied");
  if(check?.db!==c.db.database||check?.login!==c.db.username||check?.role!==c.db.username)throw Error("wrong_database_identity");
  if(!check.applied)await applyPotionUpgrade(owner);
  // Independently verify all ten least-privilege memberships, RLS and TLS.
  await auditRenderRuntime(runtime);
  console.log("RENDER_ALPHA_POTIONS_UPGRADE_OK: runtime audited; game disabled. Remove owner URL and upgrade confirmation; restore normal start command.");
 }finally{
  await Promise.all([owner.end({timeout:5}),runtime.end({timeout:5})]);
 }
 const server=createRenderAlphaServer();
 server.listen(c.port,"0.0.0.0",()=>console.log("Clan Empire test gateway listening; game disabled"));
 for(const signal of ["SIGTERM","SIGINT"])process.once(signal,()=>server.close(()=>process.exit(0)));
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 run().catch(error=>{
  const message=error?.message??"";
  const safe=/^(wrong_render_service|invalid_port|missing_upgrade_confirmation|missing_install_confirmation|wrong_internal_database_url|wrong_database_identity|migration_digest_mismatch|migration_transaction_missing|runtime_audit_failed)$/.test(message)?message:"upgrade_refused";
  console.error("RENDER_ALPHA_POTIONS_UPGRADE_FAILED: "+safe);
  process.exitCode=1;
 });
}
