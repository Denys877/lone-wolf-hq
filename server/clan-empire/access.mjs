import {createHmac,timingSafeEqual} from "node:crypto";
import {inviterOf} from "../../release/clan-empire-preview/invite-world.mjs";
import {READ_SQL} from "./character-store.mjs";
// Who may play: the owner's list, everybody who already has a wolf, and
// newcomers whose signed Telegram launch carries the current invite code.
export const PENDING_MS=3600000,DENIED_MS=10000;
// Derived, so there is nothing to configure and nothing to publish by mistake.
// Another version makes another code; players who already joined stay.
export function inviteCode(secret,version="1"){
 return createHmac("sha256",secret).update("clan-empire:invite:"+version).digest("base64url").slice(0,16);
}
export const PLAYERS_SQL="select greatest(s.n_live_tup,c.reltuples::bigint,0)::int as players from pg_catalog.pg_stat_all_tables s join pg_catalog.pg_class c on c.oid=s.relid where s.schemaname='clan_empire' and s.relname='identities'";
export function createAccess({listed,blocked=()=>false,invite=null,limit,roleQuery,countPlayers,now=Date.now}){
 const members=new Set(),pending=new Map(),denied=new Map();
 const hasWolf=async subject=>{
  const r=await roleQuery("clan_empire_runtime",READ_SQL,["telegram",subject]);
  if(r?.rows?.length!==1)throw Error("invalid_database_response");
  return r.rows[0].character!==null;
 };
 async function allow(subject){
  if(blocked(subject))return false;
  if(listed(subject)||members.has(subject))return true;
  if(await hasWolf(subject)){members.add(subject);pending.delete(subject);return true;}
  return (pending.get(subject)??0)>now();
 }
 // A personal link carries its inviter after the code.
 const matches=start=>{
  if(!invite||typeof start!=="string")return false;
  const code=inviterOf(start)?start.slice(0,16):start;
  const a=Buffer.from(code),b=Buffer.from(invite);
  return a.length===b.length&&timingSafeEqual(a,b);
 };
 // Returns null when the player may enter, otherwise the reason to show.
 async function admit(subject,code){
  if(blocked(subject))return "INVITE";
  const invited=matches(code),t=now();
  if(!invited&&(denied.get(subject)??0)>t)return "INVITE";
  if(await allow(subject))return null;
  if(!invited){
   if(denied.size>=256)denied.clear();
   denied.set(subject,t+DENIED_MS);return "INVITE";
  }
  const saved=await countPlayers();
  for(const [k,until] of pending)if(until<=t)pending.delete(k);
  // Unknown is treated as full. A held place is freed if no wolf is created.
  if(!Number.isSafeInteger(saved)||Math.max(saved,members.size)+pending.size>=limit)return "FULL";
  pending.set(subject,t+PENDING_MS);return null;
 }
 return Object.freeze({allow,admit,invite});
}
