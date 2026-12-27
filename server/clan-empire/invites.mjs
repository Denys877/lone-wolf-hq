import {createHash} from "node:crypto";
import {inviterOf,isInvitePage} from "../../release/clan-empire-preview/invite-world.mjs";
import {isPlayerKey} from "../../release/clan-empire-preview/players-world.mjs";
import {DEFAULT_RULES,progression} from "./rules.mjs";
// A tap on "invite" is worth nothing: only a new Telegram account that arrives
// by a personal link counts, and it pays after its wolf has grown.
export const REFERRAL_SQL="select clan_empire.record_referral_v1($1::text,$2::text,$3::text) as recorded";
export const INVITES_SQL="select clan_empire.read_referrals_v1($1::text,$2::text) as invites";
export const LEADERS_SQL="select clan_empire.read_pack_leaders_v1($1::text,$2::text) as leaders";
export function invitePage(raw,code){
 if(!isPlayerKey(raw?.key)||!Array.isArray(raw.friends))throw Error("invalid_database_response");
 const page={...(code?{link:code+"-"+raw.key}:{}),count:raw.count,grown:raw.grown,today:raw.today,total:raw.total,
  friends:raw.friends.map(f=>({key:f.key,name:String(f.name),level:progression(f.xp,{...DEFAULT_RULES,xpBase:f.base,maxLevel:f.max}).level,
   paid:[...(f.five===true?[5]:[]),...(f.fifteen===true?[15]:[])]})),
  ...(raw.gift?{gift:{name:String(raw.gift.name),grown:raw.gift.grown===true,paid:[...(raw.gift.one===true?[1]:[]),...(raw.gift.five===true?[5]:[])]}}:{})};
 if(!isInvitePage(page))throw Error("invalid_database_response");
 return page;
}
export function createInviteService({verifySession,read,code=null}){
 if(typeof verifySession!=="function"||typeof read!=="function")throw Error("invalid_configuration");
 return async function invites({proof}){
  const identity=await verifySession(proof);
  if(identity?.provider!=="telegram"||typeof identity.subject!=="string")throw Error("invalid_credentials");
  const r=await read(INVITES_SQL,[createHash("sha256").update(proof).digest("hex"),identity.subject]);
  if(r?.rows?.length!==1)throw Error("invalid_credentials");
  return invitePage(r.rows[0].invites,code);
 };
}
// Called after a login that Telegram has signed, before the wolf is created.
// The game must open even when this fails, so the failure is only logged.
export function createReferral({roleQuery,available}){
 return async function refer({token,subject,start}){
  const key=inviterOf(start);
  if(!key)return false;
  try{
   if(!await available())return false;
   const r=await roleQuery("clan_empire_runtime",REFERRAL_SQL,[createHash("sha256").update(token).digest("hex"),subject,key]);
   return r?.rows?.[0]?.recorded===true;
  }catch{console.error("REFERRAL_NOT_RECORDED");return false;}
 };
}
