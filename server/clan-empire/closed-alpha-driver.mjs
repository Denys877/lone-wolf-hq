// Private adapter for a separate, isolated PostgreSQL alpha.
// All SQL statements are fixed server-owned strings; never accept SQL from HTTP.
import {READ_SQL,REGISTER_SQL} from "./character-store.mjs";
import {SESSION_SQL} from "./telegram-session.mjs";
import {RATE_SQL} from "./runtime.mjs";
import {SNAPSHOT_SQL} from "./snapshot-service.mjs";
import {SNAPSHOT_V2_SQL,HUNT_WINS_SQL,WILD_STATE_SQL,LAIR_STATE_SQL} from "./snapshot-v2-service.mjs";
import {DISTRICT_SQL} from "./lair/map.mjs";
import {MARKET_SQL} from "./lair/market.mjs";
import {CLAN_SQL,CLAN_WORK_SQL} from "./lair/clan.mjs";
import {FORTS_SQL} from "./lair/forts.mjs";
import {FIRE_SQL} from "./lair/fire.mjs";
import {NPC_SQL} from "./npc/store.mjs";
import {ANSWER_SQL,CIRCLES_SQL,INVITES_SQL,LEADERS_SQL,QUESTION_SQL,REFERRAL_SQL} from "./invites.mjs";
import {FRIEND_SQL,PLAYERS_SQL,YARD_SQL} from "./players.mjs";
import {LAIR_STRIKES_SQL} from "./lair/strikes.mjs";
import {PURCHASE_SQL} from "./shop-purchase-adapter.mjs";
import {HUNT_SQL} from "./hunt-store.mjs";
import {LOOT_SQL} from "./loot-store.mjs";
import {INVENTORY_SQL} from "./inventory-store.mjs";
import {CRAFT_SQL} from "./crafting-store.mjs";
import {FORGE_STATE_SQL,SETS_STATE_SQL,FORGE_WORK_SQL} from "./forge-work.mjs";
import {DAILY_SQL} from "./daily-login-store.mjs";
import {POTION_SQL} from "./potion-store.mjs";
import {QUEST_REWARD_SQL} from "./quest-reward.mjs";
import {TRAINING_SQL} from "./training-store.mjs";
import {CHRONICLE_SQL} from "./chronicle-store.mjs";
import {ACHIEVEMENT_SQL} from "./achievement-store.mjs";
const statements=(...groups)=>new Set(groups.flatMap(g=>Object.values(g)));
const reads=new Map([
 ["clan_empire_runtime",new Set([READ_SQL,REGISTER_SQL,RATE_SQL,FRIEND_SQL,REFERRAL_SQL,ANSWER_SQL,...Object.values(SESSION_SQL),...Object.values(NPC_SQL)])],
 ["clan_empire_snapshot_runtime",new Set([SNAPSHOT_SQL])],
 ["clan_empire_snapshot_v2_runtime",new Set([SNAPSHOT_V2_SQL,HUNT_WINS_SQL,WILD_STATE_SQL,LAIR_STATE_SQL,DISTRICT_SQL,LAIR_STRIKES_SQL,CLAN_SQL,CLAN_WORK_SQL,MARKET_SQL,FORTS_SQL,FIRE_SQL,PLAYERS_SQL,YARD_SQL,INVITES_SQL,LEADERS_SQL,QUESTION_SQL,CIRCLES_SQL,FORGE_STATE_SQL,SETS_STATE_SQL])]
]);
const progress={event:ACHIEVEMENT_SQL.event,existing:ACHIEVEMENT_SQL.existing,counts:ACHIEVEMENT_SQL.counts,unlock:ACHIEVEMENT_SQL.unlock};
const chronicle={insert:CHRONICLE_SQL.insert,existing:CHRONICLE_SQL.existing};
const actions=new Map([
 ["hunt",["ci_alpha_hunt",statements(HUNT_SQL,LOOT_SQL,progress,chronicle)]],
 ["inventory",["ci_alpha_inventory",statements(INVENTORY_SQL,progress,chronicle)]],
 ["craft",["ci_alpha_craft",statements(CRAFT_SQL,FORGE_WORK_SQL,chronicle)]],
 ["daily",["ci_alpha_daily",statements(DAILY_SQL,chronicle)]],
 ["potion",["ci_alpha_potion",statements(POTION_SQL)]],
 ["training",["ci_alpha_training",statements(TRAINING_SQL,QUEST_REWARD_SQL,{unlock:ACHIEVEMENT_SQL.unlock},chronicle)]],
 ["shop",["clan_empire_shop_runtime",new Set([PURCHASE_SQL])]]
]);
const subjectPattern=/^[1-9][0-9]{0,15}$/;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const identitySql=new Set([HUNT_SQL.lock,INVENTORY_SQL.account,CRAFT_SQL.lock,FORGE_WORK_SQL.lock,DAILY_SQL.account,POTION_SQL.lock,POTION_SQL.sips,PURCHASE_SQL]);
const unscopedSql=new Set([HUNT_SQL.time,POTION_SQL.time,INVENTORY_SQL.rules,INVENTORY_SQL.catalog]);
export const ALPHA_ROLE_SQL="select session_user as login,current_user as role,current_database() as db,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolreplication,rolbypassrls,rolcanlogin from pg_catalog.pg_roles where rolname=session_user";
export const ALPHA_ACTIVE_ROLE_SQL="select current_user as role";
export function createClosedAlphaDriver({sql,loginRole,database}={}){
 if(loginRole!=="ci_alpha_login"||database!=="empire_ci"||typeof sql?.begin!=="function")throw Error("isolated_ci_required");
 return buildDriver({sql,loginRole,database,render:false});
}
export function createRenderAlphaDriver({sql,loginRole,database}={}){
 if(loginRole!=="render_alpha_login"||database!=="empire_alpha_test"||typeof sql?.begin!=="function")throw Error("isolated_render_required");
 return buildDriver({sql,loginRole,database,render:true});
}
// Only after a refused Render login, while the issuer still holds the subject lock.
// Return no hashes, identifiers, session counts or absolute timestamps.
const refusedLoginSQL=`with limits as (
 select bool_or(proof_hash=$2) as reused,
 (array_agg(issued_at order by issued_at desc))[5]+interval '10 minutes' as recent,
 (array_agg(expires_at order by expires_at desc) filter(where revoked_at is null))[5] as active
 from clan_empire.telegram_sessions where subject=$1
)
select reused,active>statement_timestamp() as full,
 ceil(extract(epoch from (recent-statement_timestamp()))/60)::int as minutes
 from limits`;
// The issuer holds its per-subject advisory lock until transaction end.
// Lock live rows too so a concurrent logout can free the slot first.
const rotateOldestSQL=`with live as materialized (
 select token_hash,issued_at from clan_empire.telegram_sessions
 where subject=$1 and revoked_at is null and expires_at>statement_timestamp()
 order by issued_at,token_hash for update
)
update clan_empire.telegram_sessions set revoked_at=clock_timestamp()
 where subject=$1 and revoked_at is null and (select count(*) from live)=5
 and token_hash=(select token_hash from live order by issued_at,token_hash limit 1)`;

async function replaceFullSession(tx,params){
 const failure=Error("session_unavailable");
 const [subject,proof]=[params[2],params[1]];
 const [d]=await tx.unsafe(refusedLoginSQL,[subject,proof]);
 if(d.reused===true){
  failure.reason="REPLAY";
 }else if(Number.isInteger(d.minutes)&&d.minutes>0&&d.minutes<=10){
  failure.reason="WINDOW";
  failure.minutes=d.minutes;
 }else if(d.full===true&&d.reused===false){
  await tx.unsafe(rotateOldestSQL,[subject]);
  // Use the original issuer for every check, including proof uniqueness and
  // freshness. Throw inside sql.begin on refusal to roll back revocation.
  const rows=Array.from(await tx.unsafe(SESSION_SQL.issue,params));
  if(rows.length===1&&rows[0].expires_at!=null)return {rows};
 }
 throw failure;
}
function buildDriver({sql,loginRole,database,render}){
 async function start(tx){
  const [r]=await tx.unsafe(ALPHA_ROLE_SQL,[]);
  if(r?.login!==loginRole||r.role!==loginRole||r.db!==database||r.rolcanlogin!==true||
     [r.rolsuper,r.rolinherit,r.rolcreaterole,r.rolcreatedb,r.rolreplication,r.rolbypassrls].some(v=>v!==false))throw Error("unsafe_alpha_login");
  await tx.unsafe("set local statement_timeout='5s'");
 }
 async function role(tx,name){
  // name originates exclusively from reads/actions above.
  await tx.unsafe("set local role "+name);
  const [r]=await tx.unsafe(ALPHA_ACTIVE_ROLE_SQL,[]);
  if(r?.role!==name)throw Error("unexpected_database_role");
 }
 async function roleQuery(name,statement,params){
  if(!reads.get(name)?.has(statement)||!Array.isArray(params))throw Error("unexpected_sql");
  return sql.begin(async tx=>{await start(tx);await role(tx,name);
   const rows=Array.from(await tx.unsafe(statement,params));
   if(render&&statement===SESSION_SQL.issue&&rows.length===1&&rows[0].expires_at===null){
    return replaceFullSession(tx,params);
   }
   return {rows};});
 }
 async function transaction(name,fn){
  const selected=actions.get(name);
  if(!selected||typeof fn!=="function")throw Error("unsupported_role");
  return sql.begin(async tx=>{
   await start(tx);await role(tx,"clan_empire_runtime");
   let checked=false,subject,account;
   const lock=async hash=>{
    if(checked||typeof hash!=="string"||! /^[0-9a-f]{64}$/.test(hash))throw Error("invalid_credentials");
    checked=true;
    const rows=await tx.unsafe("select subject from clan_empire.telegram_sessions where token_hash=$1 and revoked_at is null and expires_at>clock_timestamp() for share",[hash]);
    if(rows.length!==1||typeof rows[0].subject!=="string"||!subjectPattern.test(rows[0].subject)||Number(rows[0].subject)>4503599627370495)return null;
    subject=rows[0].subject;
    const found=await tx.unsafe("select account_id from clan_empire.identities where provider='telegram' and subject=$1",[subject]);
    if(found.length>1||(found.length===1&&!uuid.test(found[0].account_id)))throw Error("invalid_database_response");
    account=found[0]?.account_id??"";
    await tx.unsafe("select pg_catalog.set_config('clan_empire.alpha_account',$1,true),pg_catalog.set_config('clan_empire.alpha_subject',$2,true)",[account,subject]);
    await role(tx,render&&selected[0].startsWith("ci_alpha_")?"render_alpha_"+selected[0].slice(9):selected[0]);
    return subject;
   };
   const query=async(statement,params)=>{
    if(!subject||!selected[1].has(statement)||!Array.isArray(params))throw Error("unexpected_sql");
    if(identitySql.has(statement)){
     if(params[0]!=="telegram"||params[1]!==subject)throw Error("identity_scope_denied");
    }else if(!unscopedSql.has(statement)){
     // CRAFT_SQL.item starts with a server-generated item UUID; account is second.
     const supplied=params[statement===CRAFT_SQL.item?1:0];
     if(!account||supplied!==account)throw Error("account_scope_denied");
    }
    return Array.from(await tx.unsafe(statement,params));
   };
   return fn({lock,query});
  });
 }
 return Object.freeze({roleQuery,transaction});
}

