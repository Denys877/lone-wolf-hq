// Explicit, independently configured persistent alpha entry. Never installs SQL.
// Exact Render service and private runtime login only; fail closed before listening.
import {createReferral} from "./invites.mjs";
import {createNpcs} from "./npc/wire.mjs";
import {isNpcSubject} from "./npc/settings.mjs";
import {createAccess,inviteCode,PLAYERS_SQL} from "./access.mjs";
import {createMemoryRateLimiter} from "./memory-rate-limiter.mjs";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {createHash} from "node:crypto";
import {validateRenderService,RENDER_ORIGIN,RENDER_DB_HOST} from "./render-alpha-install.mjs";
import {DATABASE,LOGIN} from "./render-alpha-provision.mjs";
import {createRenderAlphaDriver,ALPHA_ROLE_SQL} from "./closed-alpha-driver.mjs";
import {createPost} from "./alarm.mjs";
import {createClosedAlpha} from "./closed-alpha.mjs";
import {createRenderAlphaServer} from "./render-alpha.mjs";
import {verifyTelegramInitData} from "./telegram-auth.mjs";
import {SESSION_SQL} from "./telegram-session.mjs";
import {prepareTestLaunch} from "./test-launch.mjs";

const botUsername="LoneWolfClanEmpireTestBot";
const secretPattern=/^[A-Za-z0-9_-]{32,128}$/;
const botPattern=/^[1-9][0-9]{5,15}:[A-Za-z0-9_-]{30,100}$/;
const forbidden=["ALPHA_OWNER_INTERNAL_URL","ALPHA_PROVISION_CONFIRM","ALPHA_POTIONS_UPGRADE_CONFIRM","DATABASE_URL","SUPABASE_URL","SUPABASE_SERVICE_ROLE_KEY","SUPABASE_DB_URL","BOT_TOKEN","TELEGRAM_BOT_TOKEN"];
const roles=["clan_empire_runtime","clan_empire_snapshot_runtime","clan_empire_snapshot_v2_runtime","clan_empire_shop_runtime","render_alpha_hunt","render_alpha_inventory","render_alpha_craft","render_alpha_daily","render_alpha_training","render_alpha_potion"];
export const MAX_TESTERS=50;
export function renderRuntimeConfig(env){
 const port=validateRenderService(env);
 if(forbidden.some(name=>Object.hasOwn(env,name)))throw Error("unexpected_privileged_config");
 if(env.ALPHA_ENABLE_GAME!=="ENABLE_CLOSED_ALPHA"||!secretPattern.test(env.ALPHA_RUNTIME_PASSWORD??"")||
    !secretPattern.test(env.ALPHA_RATE_SECRET??"")||env.ALPHA_RUNTIME_PASSWORD===env.ALPHA_RATE_SECRET||
    !botPattern.test(env.ALPHA_BOT_TOKEN??""))throw Error("missing_runtime_config");
 const ids=(env.ALPHA_ALLOWED_TELEGRAM_IDS??"").split(",").map(s=>s.trim());
 if(ids.length>MAX_TESTERS||new Set(ids).size!==ids.length)throw Error("invalid_testers");
 // Additional testers are managed separately so operators can extend a
 // redacted primary list without reading or replacing its existing values.
 const additional=env.ALPHA_ADDITIONAL_TELEGRAM_IDS?.trim();
 if(additional){
  for(const id of additional.split(",").map(value=>value.trim())){
   if(!ids.includes(id))ids.push(id);
  }
  if(ids.length>MAX_TESTERS)throw Error("invalid_testers");
 }
 // Blocking wins over both lists; the player loses access at the next request.
 const refused=new Set();
 const blocked=env.ALPHA_BLOCKED_TELEGRAM_IDS?.trim();
 if(blocked)for(const id of blocked.split(",").map(value=>value.trim())){
  if(!/^[1-9][0-9]{0,15}$/.test(id))throw Error("invalid_testers");
  refused.add(id);const i=ids.indexOf(id);if(i>=0)ids.splice(i,1);
 }
 // Who may open the panel of the wolves of the server. Absent: nobody.
 const admins=(env.ALPHA_ADMIN_TELEGRAM_IDS??"").split(",").map(value=>value.trim()).filter(Boolean);
 if(admins.length>10||admins.some(id=>!/^[1-9][0-9]{0,15}$/.test(id)||isNpcSubject(id)))throw Error("invalid_testers");
 // "off" closes the invite link; any other new value replaces it.
 const version=env.ALPHA_INVITE_VERSION?.trim()||"1";
 if(!/^[A-Za-z0-9]{1,32}$/.test(version))throw Error("missing_runtime_config");
 const invite=version==="off"?null:inviteCode(env.ALPHA_RATE_SECRET,version);
 const launch=prepareTestLaunch({approvedHost:new URL(RENDER_ORIGIN).hostname,appUrl:RENDER_ORIGIN+"/clan-empire-test/",botUsername,telegramIds:ids});
 return {port,launch,invite,admins,npcs:env.ALPHA_NPC?.trim()!=="off",blocked:id=>refused.has(id)||isNpcSubject(id),botToken:env.ALPHA_BOT_TOKEN,rateSecret:env.ALPHA_RATE_SECRET,
  db:{host:RENDER_DB_HOST,port:5432,database:DATABASE,username:LOGIN,password:env.ALPHA_RUNTIME_PASSWORD,ssl:"require",prepare:false,max:4,connect_timeout:10,idle_timeout:15,onnotice(){}}};
}
// Telegram may be slow or busy for a moment: only silence, 429 and 5xx are asked again.
// A clear answer about a wrong bot or token ends the start at once.
const PAUSES=[1000,2000,4000];
export async function verifyTestBot(token,fetchImpl=fetch,wait=ms=>new Promise(r=>setTimeout(r,ms))){
 if(!botPattern.test(token??""))throw Error("test_bot_unverified");
 for(let n=0;;n++){
  let reply;
  try{
   const r=await fetchImpl("https://api.telegram.org/bot"+token+"/getMe",{method:"POST",redirect:"error",signal:AbortSignal.timeout(10000)});
   if(r.ok)reply=await r.json();
   else if(r.status!==429&&r.status<500)reply=null;
  }catch{}
  if(reply!==undefined){
   if(reply?.ok===true&&reply.result?.is_bot===true&&reply.result.username?.toLowerCase()===botUsername.toLowerCase()&&String(reply.result.id)===token.split(":")[0])return;
   throw Error("test_bot_unverified");
  }
  if(n>=PAUSES.length)throw Error("test_bot_unverified");
  console.log("TELEGRAM_CHECK_RETRY "+(n+1));await wait(PAUSES[n]);
 }
}
const names=roles.map(s=>"'"+s+"'").join(",");
const auditSql=`select current_setting('server_version_num')::int as version,
 (select ssl from pg_catalog.pg_stat_ssl where pid=pg_backend_pid()) as tls,
 (select count(*)::int from pg_catalog.pg_auth_members m join pg_catalog.pg_roles a on a.oid=m.roleid join pg_catalog.pg_roles b on b.oid=m.member where b.rolname=session_user and a.rolname in (${names}) and not m.inherit_option and m.set_option and not m.admin_option and not(a.rolcanlogin or a.rolsuper or a.rolcreaterole or a.rolcreatedb or a.rolreplication or a.rolbypassrls)) as expected_memberships,
 (select count(*)::int from pg_catalog.pg_auth_members m join pg_catalog.pg_roles b on b.oid=m.member where b.rolname=session_user) as memberships,
 (select count(*)::int from pg_catalog.pg_roles where rolname not in (session_user,${names}) and pg_has_role(session_user,oid,'MEMBER')) as other_memberships,
 (select count(*)::int from pg_catalog.pg_namespace where nspname not in ('pg_catalog','information_schema','public','clan_empire') and nspname not like 'pg_toast%' and nspname not like 'pg_temp_%') as foreign_schemas,
 (select count(*)::int from pg_catalog.pg_extension where extname not in ('plpgsql','pg_stat_statements')) as foreign_extensions,
 (select count(*)::int from pg_catalog.pg_foreign_server) as foreign_servers,
 (select count(*)::int from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('r','p','f','v','m','S') and not exists(select 1 from pg_catalog.pg_depend d join pg_catalog.pg_extension e on e.oid=d.refobjid where d.classid='pg_catalog.pg_class'::regclass and d.objid=c.oid and d.deptype='e' and e.extname='pg_stat_statements')) as public_objects,
 (select count(*)::int from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and not exists(select 1 from pg_catalog.pg_depend d join pg_catalog.pg_extension e on e.oid=d.refobjid where d.classid='pg_catalog.pg_proc'::regclass and d.objid=p.oid and d.deptype='e' and e.extname='pg_stat_statements')) as public_functions,
 (select count(*)::int from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='clan_empire' and c.relkind in ('r','p')) as tables,
 (select count(*)::int from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='clan_empire' and c.relkind in ('r','p') and not c.relrowsecurity) as missing_rls,
 (select count(*)::int from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='clan_empire' and c.relkind='r' and c.relname in ('clans','clan_members','clan_offers','clan_helps','clan_weeks','clan_prizes')) as clan_tables,
 (select count(*)::int from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='clan_empire' and c.relkind='r' and c.relname='friends') as friend_tables,
 (select count(*)::int from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='clan_empire' and c.relkind='r' and c.relname in ('referrals','referral_answers')) as invite_tables,
 (select count(*)::int from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='clan_empire' and c.relkind='r' and c.relname in ('wolf_memories','clan_events')) as fire_tables,
 (select count(*)::int from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='clan_empire' and c.relkind='r' and c.relname='forts') as fort_tables,
 (select count(*)::int from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='clan_empire' and c.relkind='r' and c.relname='market_lots') as market_tables,
 (select count(*)::int from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='clan_empire' and c.relkind='r' and c.relname in ('districts','map_taken','map_before')) as district_tables,
 (select count(*)::int from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='clan_empire' and c.relkind='r' and c.relname in ('npc_settings','npc_profiles','npc_memory','npc_action_logs','npc_attack_limits')) as npc_tables,
 (select count(*)::int from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='clan_empire' and c.relkind in ('r','p') and (has_table_privilege(session_user,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') or has_any_column_privilege(session_user,c.oid,'SELECT,INSERT,UPDATE'))) as direct_grants,
 (select count(*)::int from pg_catalog.pg_namespace n where n.nspname='clan_empire' and has_schema_privilege(session_user,n.oid,'USAGE,CREATE')) as direct_schema_grants,
 (select count(*)::int from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='read_atomic_snapshot_v2' and has_function_privilege('clan_empire_snapshot_v2_runtime',p.oid,'EXECUTE') and not has_function_privilege('anon',p.oid,'EXECUTE') and not has_function_privilege('authenticated',p.oid,'EXECUTE')) as private_snapshot`;
// Read-only, no table data. requireTls=false is available for disposable CI
// fixture only; the executable always uses true, never reads a bypass env.
export async function auditRenderRuntime(sql,{requireTls=true}={}){
 return sql.begin(async tx=>{
  await tx.unsafe("set transaction read only");
  await tx.unsafe("set local statement_timeout='5s'");
  const [r]=await tx.unsafe(ALPHA_ROLE_SQL);
  if(r?.login!==LOGIN||r.role!==LOGIN||r.db!==DATABASE||r.rolcanlogin!==true||
     [r.rolsuper,r.rolinherit,r.rolcreaterole,r.rolcreatedb,r.rolreplication,r.rolbypassrls].some(v=>v!==false))throw Error("runtime_audit_failed");
  const [a]=await tx.unsafe(auditSql);
  if(!a||a.version<170000||a.version>=180000||(requireTls&&a.tls!==true)||a.expected_memberships!==roles.length||a.memberships!==roles.length||![0,3,6].includes(a.clan_tables)||![0,1].includes(a.friend_tables)||![0,1,2].includes(a.invite_tables)||![0,2].includes(a.fire_tables)||![0,1].includes(a.fort_tables)||![0,1].includes(a.market_tables)||![0,3].includes(a.district_tables)||![0,5].includes(a.npc_tables)||a.tables!==29+a.clan_tables+a.friend_tables+a.invite_tables+a.fire_tables+a.fort_tables+a.market_tables+a.district_tables+a.npc_tables||a.private_snapshot!==1||
     [a.other_memberships,a.foreign_schemas,a.foreign_extensions,a.foreign_servers,a.public_objects,a.public_functions,a.missing_rls,a.direct_grants,a.direct_schema_grants].some(n=>n!==0))throw Error("runtime_audit_failed");
  return true;
 });
}
// Fights are stored only after the optional owner migration. The answer is cached
// once positive; before that a running server notices the column by itself.
export function createBattleProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_attribute a join pg_catalog.pg_class c on c.oid=a.attrelid join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='clan_empire' and c.relname='characters' and a.attname='active_hunt' and not a.attisdropped and has_column_privilege('render_alpha_hunt',c.oid,a.attnum,'UPDATE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
// Both parts of the boss migration commit together, so the function proves it.
export function createBossProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='read_hunt_wins_v1' and has_function_privilege('clan_empire_snapshot_v2_runtime',p.oid,'EXECUTE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
// The column and the reader commit together; the reader proves both.
export function createWildProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='read_wild_state_v1' and has_function_privilege('clan_empire_snapshot_v2_runtime',p.oid,'EXECUTE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
export function createLairProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='read_lair_state_v1' and has_function_privilege('clan_empire_snapshot_v2_runtime',p.oid,'EXECUTE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
export function createMapProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='read_district_v1' and has_function_privilege('clan_empire_snapshot_v2_runtime',p.oid,'EXECUTE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
export async function smallMapLeft(sql){
 const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='read_world_v1') as ready");
 return r?.ready===true;
}
export function createStrikeProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='read_world_v2' and has_function_privilege('clan_empire_snapshot_v2_runtime',p.oid,'EXECUTE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
export async function raidLootMissing(sql){
 const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='raid_debit_v1' and has_function_privilege('render_alpha_hunt',p.oid,'EXECUTE')) as ready");
 return r?.ready!==true;
}
export function createWorldBossProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='read_boss_v1' and has_function_privilege('clan_empire_snapshot_v2_runtime',p.oid,'EXECUTE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
export function createPlayerProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='read_players_v1' and has_function_privilege('clan_empire_snapshot_v2_runtime',p.oid,'EXECUTE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
export function createInviteProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='read_pack_leaders_v1' and has_function_privilege('clan_empire_snapshot_v2_runtime',p.oid,'EXECUTE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
export function createInviterProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='read_inviter_question_v1' and has_function_privilege('clan_empire_snapshot_v2_runtime',p.oid,'EXECUTE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
export function createCircleProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='read_circles_v1' and has_function_privilege('clan_empire_snapshot_v2_runtime',p.oid,'EXECUTE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
export function createHeroProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='change_hero_v1' and has_function_privilege('render_alpha_hunt',p.oid,'EXECUTE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
// The game login may not name the table itself, so it is found in the catalog.
export function createLooksProbe(sql){
 return async()=>{
  const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_constraint k join pg_catalog.pg_class c on c.oid=k.conrelid join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='clan_empire' and c.relname='characters' and k.conname='characters_form_check' and pg_catalog.pg_get_constraintdef(k.oid) like '%marked%') as ready");
  return r?.ready===true;
 };
}
export function createQuestProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='claim_quest_v1' and has_function_privilege('render_alpha_training',p.oid,'EXECUTE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
export function createYardProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='read_yard_v1' and has_function_privilege('clan_empire_snapshot_v2_runtime',p.oid,'EXECUTE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
// Both functions of a purchase change together, so one is enough to look at.
export function createPriceProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='purchase_shop_item' and p.prosrc like '%27000%') as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
export function createFireProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='read_fire_v1' and has_function_privilege('clan_empire_snapshot_v2_runtime',p.oid,'EXECUTE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
export function createFortProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='read_forts_v1' and has_function_privilege('clan_empire_snapshot_v2_runtime',p.oid,'EXECUTE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
export function createClanWorkProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='read_clan_work_v1' and has_function_privilege('clan_empire_snapshot_v2_runtime',p.oid,'EXECUTE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
export function createMarketProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='market_act_v1' and has_function_privilege('render_alpha_hunt',p.oid,'EXECUTE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
export function createForgeProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='forge_save_v1' and has_function_privilege('render_alpha_craft',p.oid,'EXECUTE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
export function createSetsProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='forge_make_v1' and has_function_privilege('render_alpha_craft',p.oid,'EXECUTE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
export function createNpcProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='npc_edit_v1' and has_function_privilege('clan_empire_runtime',p.oid,'EXECUTE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
export function createRemedyProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='settle_health_v1') as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
// Read at every start: with the former experience in the database every wolf above
// level 25 would fall, so the game does not start and the former server stays.
export async function curveReady(sql){
 const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='level_of_v1' and p.prosrc like '%v_easy%') as ready");
 return r?.ready===true;
}
export function createClanPerkProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='clan_perk_v1' and has_function_privilege('render_alpha_hunt',p.oid,'EXECUTE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
export function createGuardProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='save_guarded_v1' and has_function_privilege('render_alpha_hunt',p.oid,'EXECUTE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
export function createClanProbe(sql){
 let ready=false;
 return async()=>{
  if(!ready){
   const [r]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='read_banners_v1' and has_function_privilege('clan_empire_snapshot_v2_runtime',p.oid,'EXECUTE')) as ready");
   ready=r?.ready===true;
  }
  return ready;
 };
}
const hash=s=>createHash("sha256").update(s).digest("hex");
// Authenticate the rate key instead of trusting proxy/IP headers or user IDs.
// Every underlying operation still independently verifies the current session.
// Cache only a bounded hash->subject mapping for rate attribution, never data or auth.
export function createRenderAlphaIngress({handle,botToken,origin,allowSubject,admit=async s=>await allowSubject(s)===true?null:"INVITE",roleQuery,refer=async()=>false,now=Date.now}){
 const cache=new Map();let windowStarted=now(),lookups=0,inflight=0;
 const remember=(key,subject)=>{if(cache.size>=2048&&!cache.has(key))cache.delete(cache.keys().next().value);cache.set(key,{subject,until:now()+300000});};
 const reply=(status,error,reason)=>new Response(JSON.stringify({error,...(reason?{reason}:{})}),{status,headers:{"Cache-Control":"no-store","Vary":"Origin","Access-Control-Allow-Origin":origin,"Content-Type":"application/json",...(status===429?{"Retry-After":"60","Access-Control-Expose-Headers":"Retry-After"}:{})}});
 return async request=>{
  if(request.headers.get("origin")!==origin)return reply(403,"origin_denied");
  if(request.method==="OPTIONS")return handle(request,{rateKey:"preflight"});
  if(request.method!=="POST")return reply(405,"method_not_allowed");
  if(request.headers.has("cookie")||request.headers.has("authorization"))return reply(400,"unexpected_credentials");
  if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(request.headers.get("content-type")??""))return reply(415,"json_required");
  let body;try{body=await request.clone().json();}catch{return reply(400,"invalid_request");}
  if(!body||typeof body.proof!=="string"||body.proof.length>16384)return reply(400,"invalid_request");
  let subject,sessionKey;
  const login=new URL(request.url).pathname==="/v1/session/login";
  if(login){
   try{subject=verifyTelegramInitData(body.proof,botToken).subject;}catch{return reply(401,"invalid_credentials");}
  }else{
   if(!/^[A-Za-z0-9_-]{43}$/.test(body.proof))return reply(401,"invalid_credentials");
   const key=hash(body.proof),time=now(),hit=cache.get(key);sessionKey=key;
   if(hit&&hit.until>time)subject=hit.subject;
   else{
    cache.delete(key);
    if(time-windowStarted>=60000){windowStarted=time;lookups=0;}
    if(lookups>=2000||inflight>=256)return reply(429,"rate_limited");
    lookups++;inflight++;
    try{const r=await roleQuery("clan_empire_runtime",SESSION_SQL.read,[key]);if(r?.rows?.length!==1)return reply(503,"service_unavailable");subject=r.rows[0].subject;}
    catch{return reply(503,"service_unavailable");}finally{inflight--;}
    if(typeof subject==="string"){
     try{if(await allowSubject(subject)===true)remember(key,subject);}catch{return reply(503,"service_unavailable");}
    }
   }
  }
  // Telegram has confirmed who this is, so the player may learn why.
  if(typeof subject!=="string")return reply(401,"invalid_credentials");
  try{
   // start_param is covered by the signature verified above.
   const refusal=login?await admit(subject,new URLSearchParams(body.proof).get("start_param")):await allowSubject(subject)===true?null:"";
   if(refusal!==null)return reply(401,"invalid_credentials",refusal||undefined);
  }catch{return reply(503,"service_unavailable");}
  const result=await handle(request,{rateKey:"telegram:"+subject});
  if(login&&result.status===200){
   // A token issued by our trusted handler can be attributed immediately.
   // Do not wait for a cold lookup or let unauthenticated traffic block new sessions.
   try{const t=(await result.clone().json()).session?.token;if(/^[A-Za-z0-9_-]{43}$/.test(t??"")){remember(hash(t),subject);await refer({token:t,subject,start:new URLSearchParams(body.proof).get("start_param")});}}catch{}
  }else if(sessionKey&&result.status===401)cache.delete(sessionKey);
  return result;
 };
}
async function run(){
 const c=renderRuntimeConfig(process.env);
 await verifyTestBot(c.botToken);
 const {default:postgres}=await import("postgres");
 const sql=postgres(c.db);
 try{
  await auditRenderRuntime(sql);
  if(!await curveReady(sql))throw Error("curve_migration_required");
  console.log("CURVE_READY");
  const salesAvailable=async()=>{
   const [capabilities]=await sql.unsafe("select exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='clan_empire' and p.proname='sell_bag_item_v1' and has_function_privilege('render_alpha_inventory',p.oid,'EXECUTE')) as sales");
   return capabilities.sales===true;
  };
  console.log(await salesAvailable()?"BAG_SALE_READY":"BAG_SALE_MIGRATION_REQUIRED");
  const battlesAvailable=createBattleProbe(sql);
  console.log(await battlesAvailable()?"BATTLE_SAVE_READY":"BATTLE_SAVE_MIGRATION_REQUIRED");
  const bossesAvailable=createBossProbe(sql);
  console.log(await bossesAvailable()?"BOSSES_READY":"BOSSES_MIGRATION_REQUIRED");
  const wildsAvailable=createWildProbe(sql);
  console.log(await wildsAvailable()?"WILD_HUNT_READY":"WILD_HUNT_MIGRATION_REQUIRED");
  const lairsAvailable=createLairProbe(sql);
  console.log(await lairsAvailable()?"LAIR_READY":"LAIR_MIGRATION_REQUIRED");
  const mapAvailable=createMapProbe(sql);
  console.log(await mapAvailable()?"MAP_READY":"MAP_MIGRATION_REQUIRED");
  // Old cells would mean other places on the big map: rather not start at all.
  // Render then keeps the previous version running.
  if(await smallMapLeft(sql)&&!await mapAvailable())throw Error("district_migration_required");
  const strikesAvailable=createStrikeProbe(sql);
  console.log(await strikesAvailable()?"STRIKES_READY":"STRIKES_MIGRATION_REQUIRED");
  // A raid that cannot take its gold would lock the lair it reached: rather not start,
  // and Render keeps the previous version running.
  if(await strikesAvailable()&&await raidLootMissing(sql))throw Error("raid_loot_migration_required");
  const worldBossAvailable=createWorldBossProbe(sql);
  console.log(await worldBossAvailable()?"WORLD_BOSS_READY":"WORLD_BOSS_MIGRATION_REQUIRED");
  const clansAvailable=createClanProbe(sql);
  console.log(await clansAvailable()?"CLANS_READY":"CLANS_MIGRATION_REQUIRED");
  const clanWorkAvailable=createClanWorkProbe(sql);
  console.log(await clanWorkAvailable()?"CLAN_WORK_READY":"CLAN_WORK_MIGRATION_REQUIRED");
  const clanPerksAvailable=createClanPerkProbe(sql);
  console.log(await clanPerksAvailable()?"CLAN_PERKS_READY":"CLAN_PERKS_MIGRATION_REQUIRED");
  const guardsAvailable=createGuardProbe(sql);
  console.log(await guardsAvailable()?"GUARDS_READY":"GUARDS_MIGRATION_REQUIRED");
  const marketAvailable=createMarketProbe(sql);
  console.log(await marketAvailable()?"MARKET_READY":"MARKET_MIGRATION_REQUIRED");
  const forgeAvailable=createForgeProbe(sql),setsAvailable=createSetsProbe(sql);
  console.log(await setsAvailable()?"SETS_READY":"SETS_MIGRATION_REQUIRED");
  console.log(await forgeAvailable()?"FORGE_READY":"FORGE_MIGRATION_REQUIRED");
  const fortsAvailable=createFortProbe(sql);
  console.log(await fortsAvailable()?"FORTS_READY":"FORTS_MIGRATION_REQUIRED");
  const playersAvailable=createPlayerProbe(sql);
  console.log(await playersAvailable()?"PLAYERS_READY":"PLAYERS_MIGRATION_REQUIRED");
  const invitesAvailable=createInviteProbe(sql);
  console.log(await invitesAvailable()?"INVITES_READY":"INVITES_MIGRATION_REQUIRED");
  const inviterAvailable=createInviterProbe(sql);
  console.log(await inviterAvailable()?"INVITER_READY":"INVITER_MIGRATION_REQUIRED");
  const circlesAvailable=createCircleProbe(sql);
  console.log(await circlesAvailable()?"CIRCLES_READY":"CIRCLES_MIGRATION_REQUIRED");
  const heroAvailable=createHeroProbe(sql);
  console.log(await heroAvailable()?"HERO_READY":"HERO_MIGRATION_REQUIRED");
  const fireAvailable=createFireProbe(sql);
  console.log(await fireAvailable()?"MEMORIES_READY":"MEMORIES_MIGRATION_REQUIRED");
  const questsAvailable=createQuestProbe(sql);
  console.log(await questsAvailable()?"QUESTS_READY":"QUESTS_MIGRATION_REQUIRED");
  const yardsAvailable=createYardProbe(sql);
  console.log(await yardsAvailable()?"YARDS_READY":"YARDS_MIGRATION_REQUIRED");
  const pricesAvailable=createPriceProbe(sql);
  console.log(await pricesAvailable()?"PRICES_READY":"PRICES_MIGRATION_REQUIRED");
  const remediesAvailable=createRemedyProbe(sql);
  console.log(await remediesAvailable()?"REMEDIES_READY":"REMEDIES_MIGRATION_REQUIRED");
  // Without it the third look is refused and nothing is paid.
  console.log(await createLooksProbe(sql)()?"LOOKS_READY":"LOOKS_MIGRATION_REQUIRED");
  const driver=createRenderAlphaDriver({sql,loginRole:LOGIN,database:DATABASE});
  const npcAvailable=createNpcProbe(sql),npcs=createNpcs({roleQuery:driver.roleQuery,available:npcAvailable,admins:c.admins,origin:c.launch.origin});
  console.log(await npcAvailable()?"NPC_READY":"NPC_MIGRATION_REQUIRED");
  const access=createAccess({listed:c.launch.allowSubject,blocked:c.blocked,invite:c.invite,limit:MAX_TESTERS,roleQuery:driver.roleQuery,
   countPlayers:async()=>await npcs.people()??(await sql.unsafe(PLAYERS_SQL))[0]?.players});
  const handle=createClosedAlpha({npcs:npcs.hooks,remediesAvailable,circlesAvailable,clanWorkAvailable,clanPerksAvailable,guardsAvailable,marketAvailable,forgeAvailable,setsAvailable,fortsAvailable,fireAvailable,questsAvailable,yardsAvailable,pricesAvailable,post:createPost({botToken:c.botToken,url:RENDER_ORIGIN+"/clan-empire-test/"}),enabled:true,botToken:c.botToken,origin:c.launch.origin,allowSubject:async s=>isNpcSubject(s)||access.allow(s),invite:c.invite,rateSecret:c.rateSecret,rateLimit:createMemoryRateLimiter(),...driver,salesAvailable,battlesAvailable,bossesAvailable,wildsAvailable,lairsAvailable,mapAvailable,strikesAvailable,worldBossAvailable,clansAvailable,playersAvailable,invitesAvailable,inviterAvailable,heroAvailable,extended:true});
  const ingress=createRenderAlphaIngress({handle,botToken:c.botToken,origin:c.launch.origin,allowSubject:access.allow,admit:access.admit,roleQuery:driver.roleQuery,refer:createReferral({roleQuery:driver.roleQuery,available:invitesAvailable})});
  const server=createRenderAlphaServer({enabled:true,origin:c.launch.origin,handle:ingress,deriveRateKey:()=> "authenticated-ingress"});
  await new Promise((ok,fail)=>{server.once("error",fail);server.listen(c.port,"0.0.0.0",ok);});
  console.log("RENDER_ALPHA_RUNTIME_OK: private runtime audited; dedicated test bot verified; allowlist enabled.");
  // Switched off in the settings until the owner turns them on; ALPHA_NPC=off does not even look.
  const pack=c.npcs&&await npcAvailable()?npcs.begin(handle):null;pack?.start();
  for(const signal of ["SIGTERM","SIGINT"])process.once(signal,()=>server.close(()=>void Promise.resolve(pack?.stop()).then(()=>sql.end({timeout:5})).finally(()=>process.exit(0))));
 }catch(e){await sql.end({timeout:5});throw e;}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 run().catch(error=>{
  const message=error?.message??"";
  const safe=/^(wrong_render_service|invalid_port|unexpected_privileged_config|missing_runtime_config|invalid_testers|test_bot_unverified|runtime_audit_failed|district_migration_required|raid_loot_migration_required|curve_migration_required)$/.test(message)?message:"runtime_refused";
  console.error("RENDER_ALPHA_RUNTIME_FAILED: "+safe);
  process.exitCode=1;
 });
}
