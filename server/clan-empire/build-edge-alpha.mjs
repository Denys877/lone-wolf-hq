// Builds an isolated package, never deploys or reads secrets.
import {mkdir,copyFile,writeFile,readdir} from "node:fs/promises";
import {resolve,dirname,join} from "node:path";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("../../",import.meta.url));
if(!process.argv[2])throw Error("empty output directory required");
const out=resolve(process.argv[2]);await mkdir(out,{recursive:true});
if((await readdir(out)).length)throw Error("output must be empty");
const dir=join(out,"supabase/functions/clan-empire-alpha");
const modules=["edge-alpha.mjs","runtime.mjs","postgres-driver.mjs","character-api.mjs","character-service.mjs","nickname.mjs","character-store.mjs","telegram-session.mjs","telegram-auth.mjs","rules.mjs","shop-purchase-adapter.mjs","shop-service.mjs","shop-catalog.mjs","item-catalog.mjs","inventory.mjs","snapshot-service.mjs","health.mjs","forge.mjs","economy.mjs","combat-stats.mjs","package.json","package-lock.json"];
for(const rel of [...modules.map(x=>"server/clan-empire/"+x),"release/clan-empire-preview/appearance.mjs","release/clan-empire-preview/remedies.mjs","release/clan-empire-preview/wolf-gear.mjs","release/clan-empire-preview/forge-world.mjs","release/clan-empire-preview/set-world.mjs","release/clan-empire-preview/demo-rules/item-catalog.mjs","release/clan-empire-preview/demo-rules/inventory.mjs"]){
 const target=join(dir,rel);await mkdir(dirname(target),{recursive:true});await copyFile(join(root,rel),target);
}
await copyFile(join(root,"server/clan-empire/edge-index.ts.template"),join(dir,"index.ts"));
await writeFile(join(dir,"deno.json"),JSON.stringify({nodeModulesDir:"none",imports:{postgres:"npm:postgres@3.4.7"}},null,2)+"\n");
await writeFile(join(out,"supabase/config.toml"),'project_id = "clan-empire-alpha-local"\n[functions.clan-empire-alpha]\nverify_jwt = false\n');
console.log("Prepared staging-only function package; no deployment performed.");
