import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
import {resolve,sep} from "node:path";

// One reviewed empty-database transaction, not automatic startup migrations.
// This module has no network connection, credentials or side effects at import.
export const DATABASE="empire_alpha_test",OWNER="empire_alpha_owner",LOGIN="render_alpha_login";
const root=fileURLToPath(new URL("../..",import.meta.url));
const manifestPath=new URL("./render-alpha-migrations.json",import.meta.url);
const roles=["anon","authenticated","service_role","clan_empire_runtime","clan_empire_hunt_runtime","clan_empire_training_runtime","clan_empire_shop_runtime","clan_empire_shop_owner","clan_empire_snapshot_owner","clan_empire_snapshot_runtime","clan_empire_snapshot_v2_owner","clan_empire_snapshot_v2_runtime","render_alpha_hunt","render_alpha_inventory","render_alpha_craft","render_alpha_daily","render_alpha_training",LOGIN];
const allowedMemberships=["clan_empire_runtime","clan_empire_snapshot_runtime","clan_empire_snapshot_v2_runtime","clan_empire_shop_runtime","render_alpha_hunt","render_alpha_inventory","render_alpha_craft","render_alpha_daily","render_alpha_training"];
const transfers={
 "release/sql-draft/clan-empire-v03-shop-owner-rules-access.sql":["purchase_shop_item(text,text,text,uuid)","clan_empire_shop_owner"],
 "release/sql-draft/clan-empire-v04-snapshot.sql":["read_atomic_snapshot(text,text)","clan_empire_snapshot_owner"],
 "release/sql-draft/clan-empire-v04-snapshot-v2.sql":["read_atomic_snapshot_v2(text,text)","clan_empire_snapshot_v2_owner"]
};
const sha=s=>createHash("sha256").update(s).digest("hex");
function unwrap(source,path){
 // All reviewed mutations have exactly one top-level BEGIN; / COMMIT;.
 // Read-only shop activation assertions have neither; no other transaction
 // commands may escape the outer postgres.js transaction.
 let s=source;
 if(path.endsWith("clan-empire-v03-shop-activation-gate.sql")){
  if(/^\s*(begin|commit|rollback)\b[^\n]*;/im.test(s))throw Error("unexpected_migration_transaction");
 }else{
  const starts=[...s.matchAll(/^begin;[ \t]*$/gim)],ends=[...s.matchAll(/^commit;[ \t]*$/gim)];
  if(starts.length!==1||ends.length!==1||starts[0].index>=ends[0].index||s.slice(ends[0].index+ends[0][0].length).trim())throw Error("unexpected_migration_transaction");
  s=s.slice(0,starts[0].index)+s.slice(starts[0].index+starts[0][0].length,ends[0].index);
 }
 const target=transfers[path];
 if(target){
  const [signature,role]=target,line=`alter function clan_empire.${signature} owner to ${role};`;
  if(s.split(line).length!==2)throw Error("unexpected_function_owner_transfer");
  // PG17 managed owner is CREATEROLE, not superuser. Transfer requires SET
  // membership and new owner CREATE on this schema. Only the trusted schema
  // owner temporarily grants CREATE and immediately revokes it.
  s=s.replace(line,()=>`grant ${role} to current_user with inherit true, set true;\ngrant create on schema clan_empire to ${role};\n${line}\nrevoke create on schema clan_empire from ${role};`);
 }
 return s;
}
export async function loadRenderMigrations(){
 const manifest=JSON.parse(await readFile(manifestPath,"utf8"));
 if(!Array.isArray(manifest)||manifest.length!==40||new Set(manifest.map(x=>x[0])).size!==40||manifest.at(-1)?.[0]!=="server/clan-empire/render-alpha-roles.sql")throw Error("invalid_migration_manifest");
 return Promise.all(manifest.map(async([path,digest])=>{
  if(typeof path!=="string"||!(path==="server/clan-empire/render-alpha-roles.sql"||/^release\/sql-draft\/clan-empire-v0[1-4]-[a-z0-9-]+\.sql$/.test(path))||! /^[0-9a-f]{64}$/.test(digest))throw Error("invalid_migration_manifest");
  const full=resolve(root,path);if(!full.startsWith(resolve(root)+sep))throw Error("invalid_migration_path");
  const content=await readFile(full,"utf8");if(sha(content)!==digest)throw Error("migration_digest_mismatch");
  return Object.freeze({path,sql:unwrap(content,path)});
 }));
}
const preflight=`select current_database() as db,session_user as login,current_user as role,
 current_setting('server_version_num')::int as version,
 r.rolcreaterole,r.rolsuper,r.rolbypassrls,
 (select count(*)::int from pg_catalog.pg_namespace where nspname not in ('pg_catalog','information_schema','public') and nspname not like 'pg_toast%' and nspname not like 'pg_temp_%') as foreign_schemas,
 (select count(*)::int from pg_catalog.pg_extension where extname not in ('plpgsql','pg_stat_statements')) as foreign_extensions,
 (select count(*)::int from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('r','p','f','v','m','S') and not exists(select 1 from pg_catalog.pg_depend d join pg_catalog.pg_extension e on e.oid=d.refobjid where d.classid='pg_catalog.pg_class'::regclass and d.objid=c.oid and d.deptype='e' and e.extname='pg_stat_statements')) as public_objects,
 (select count(*)::int from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and not exists(select 1 from pg_catalog.pg_depend d join pg_catalog.pg_extension e on e.oid=d.refobjid where d.classid='pg_catalog.pg_proc'::regclass and d.objid=p.oid and d.deptype='e' and e.extname='pg_stat_statements')) as public_functions,
 (select count(*)::int from pg_catalog.pg_foreign_server) as foreign_servers,
 (select count(*)::int from pg_catalog.pg_roles where rolname in (select jsonb_array_elements_text($1::jsonb)) or left(rolname,12)='clan_empire_' or left(rolname,13)='render_alpha_') as conflicting_roles
 from pg_catalog.pg_roles r where r.rolname=session_user`;
const finalAudit=`select (select count(*)::int from clan_empire.accounts) as accounts,
 (select count(*)::int from clan_empire.characters) as characters,
 (select count(*)::int from clan_empire.item_templates) as templates,
 (select count(*)::int from pg_catalog.pg_auth_members m join pg_catalog.pg_roles a on a.oid=m.roleid join pg_catalog.pg_roles b on b.oid=m.member where b.rolname='render_alpha_login' and a.rolname in (select jsonb_array_elements_text($1::jsonb)) and not m.inherit_option and m.set_option and not m.admin_option) as expected_memberships,
 (select count(*)::int from pg_catalog.pg_auth_members m join pg_catalog.pg_roles b on b.oid=m.member where b.rolname='render_alpha_login') as memberships,
 (select count(*)::int from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='clan_empire' and c.relkind in ('r','p') and (has_table_privilege('render_alpha_login',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') or has_any_column_privilege('render_alpha_login',c.oid,'SELECT,INSERT,UPDATE'))) as direct_grants,
 (select count(*)::int from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='clan_empire' and c.relkind in ('r','p') and not c.relrowsecurity) as missing_rls,
 has_function_privilege('clan_empire_snapshot_v2_runtime','clan_empire.read_atomic_snapshot_v2(text,text)','EXECUTE') as snapshot_enabled,
 has_function_privilege('anon','clan_empire.read_atomic_snapshot_v2(text,text)','EXECUTE') as anon_snapshot,
 has_function_privilege('authenticated','clan_empire.read_atomic_snapshot_v2(text,text)','EXECUTE') as authenticated_snapshot`;
export async function provisionRenderAlpha({sql,runtimePassword,confirmed=false}={}){
 if(confirmed!==true||typeof sql?.begin!=="function"||typeof runtimePassword!=="string"||! /^[A-Za-z0-9_-]{32,128}$/.test(runtimePassword))throw Error("provision_not_confirmed");
 const migrations=await loadRenderMigrations();
 return sql.begin(async tx=>{
  await tx.unsafe("set local statement_timeout='30s'");
  await tx.unsafe("set local lock_timeout='3s'");
  await tx.unsafe("select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empire_alpha_test:provision:v1',0))");
  const rows=await tx.unsafe(preflight,[JSON.stringify(roles)]),r=rows[0];
  if(rows.length!==1||r.db!==DATABASE||r.login!==OWNER||r.role!==OWNER||r.version<170000||r.version>=180000||r.rolcreaterole!==true||r.rolsuper!==false||r.rolbypassrls!==false||[r.foreign_schemas,r.foreign_extensions,r.public_objects,r.public_functions,r.foreign_servers,r.conflicting_roles].some(n=>n!==0))throw Error("unsafe_or_nonempty_render_database");
  // Compatibility role names required by reviewed drafts; no privileges outside
  // clan_empire and no login, no bypass RLS; there is no Supabase connection.
  for(const name of roles.slice(0,3))await tx.unsafe("create role "+name+" nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls");
  for(const {path,sql:statement} of migrations){
   try{await tx.unsafe(statement);}catch(e){const code=/^[0-9A-Z]{5}$/.test(e?.code??"")?e.code:"unknown";throw Error("migration_failed:"+path+":"+code);}
  }
  const [a]=await tx.unsafe(finalAudit,[JSON.stringify(allowedMemberships)]);
  if(a?.accounts!==0||a.characters!==0||a.templates!==45||a.expected_memberships!==allowedMemberships.length||a.memberships!==allowedMemberships.length||a.direct_grants!==0||a.missing_rls!==0||a.snapshot_enabled!==true||a.anon_snapshot!==false||a.authenticated_snapshot!==false)throw Error("render_alpha_audit_failed");
  // Never interpolate into SQL until the value is restricted to this alphabet.
  // Avoid printing credentials or raw database errors anywhere.
  await tx.unsafe("alter role render_alpha_login password '"+runtimePassword+"'");
  return Object.freeze({installed:true,migrations:migrations.length,accounts:0,templates:45});
 });
}
