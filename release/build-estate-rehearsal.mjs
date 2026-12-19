// Builds a disposable rehearsal package. Does not connect to or deploy anything.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from "node:fs";
import {resolve,join} from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
const root=fileURLToPath(new URL("../",import.meta.url));
const out=resolve(process.argv[2]||"estate-rehearsal-output");
if(existsSync(out))throw Error("Output directory must not exist");
const sqlDir=join(root,"release/sql-draft"),serverDir=join(root,"release/server-draft");
const order=["estate-economy-staging","estate-read-model","estate-read-gateway","estate-upgrade-gateway","fang-review-rewards","fang-review-gateway","estate-price-policy","estate-treasury","estate-treasury-read","profile-cosmetics","profile-cosmetics-read","estate-write-gateways","fang-review-queue"];
const slugs=["estate-read","estate-upgrade","estate-treasury","profile-cosmetics","fang-review"];
const parts=order.map(name=>{
 const raw=readFileSync(join(sqlDir,name+".sql"),"utf8");
 const begins=[...raw.matchAll(/^BEGIN;\s*$/gm)],ends=[...raw.matchAll(/^ROLLBACK;\s*$/gm)];
 if(begins.length!==1||ends.length!==1||begins[0].index>=ends[0].index||raw.slice(ends[0].index+ends[0][0].length).trim())throw Error("Unexpected draft transaction: "+name);
 return "-- Source: "+name+".sql\n"+raw.slice(begins[0].index+begins[0][0].length,ends[0].index).trim()+"\n";
});
const guard=`-- DISPOSABLE CI REHEARSAL ONLY. NOT A PRODUCTION MIGRATION.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'estate_release_test' THEN RAISE EXCEPTION 'rehearsal_database_required'; END IF;
 IF to_regnamespace('lw_internal') IS NOT NULL OR to_regclass('public.lw_fang_ledger') IS NOT NULL THEN RAISE EXCEPTION 'rehearsal_database_not_empty'; END IF;
END $$;
`;
const audit=readFileSync(join(sqlDir,"estate-access-audit.sql"),"utf8");
const disabled=`DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM public.lw_fang_reward_policy WHERE enabled) OR EXISTS(SELECT 1 FROM lw_internal.treasury_control WHERE enabled) OR EXISTS(SELECT 1 FROM lw_internal.cosmetic_control WHERE enabled) THEN RAISE EXCEPTION 'policy_enabled_at_install'; END IF;
 IF EXISTS(SELECT 1 FROM public.lw_fang_ledger) OR EXISTS(SELECT 1 FROM public.lw_estate_levels WHERE level<>1) THEN RAISE EXCEPTION 'nonempty_install'; END IF;
END $$;`;
mkdirSync(out,{recursive:true});
const manifest={purpose:"disposable-rehearsal-only",database:"estate_release_test",functions:slugs,sqlOrder:order,files:{}};
function put(path,body){
 const target=join(out,path);mkdirSync(resolve(target,".."),{recursive:true});writeFileSync(target,body,{flag:"wx"});
 manifest.files[path]=createHash("sha256").update(body).digest("hex");
}
put("install-rehearsal.sql",guard+parts.join("\n")+audit+"\n"+disabled+"\nCOMMIT;\n");
for(const slug of slugs){
 const files=[["index.ts",slug+"-index.ts"],[slug+"-handler.mjs",slug+"-handler.mjs"],["telegram-auth.ts","telegram-auth.ts"]];
 if(slug!=="estate-read")files.push(["estate-read-handler.mjs","estate-read-handler.mjs"]);
 for(const [target,source] of files)put("functions/"+slug+"/"+target,readFileSync(join(serverDir,source),"utf8"));
}
put("README.txt","Disposable rehearsal only. No secrets, no deployment configuration, no production migration. The SQL refuses other database names. Edge bundles require independent staging configuration.\n");
writeFileSync(join(out,"manifest.json"),JSON.stringify(manifest,null,2)+"\n",{flag:"wx"});
console.log("Prepared "+Object.keys(manifest.files).length+" files in "+out);
