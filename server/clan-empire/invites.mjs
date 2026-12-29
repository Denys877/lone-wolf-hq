import {createHash} from "node:crypto";
import {inviterOf,isInvitePage} from "../../release/clan-empire-preview/invite-world.mjs";
import {isPlayerKey} from "../../release/clan-empire-preview/players-world.mjs";
import {DEFAULT_RULES,progression} from "./rules.mjs";
// A tap on "invite" is worth nothing: only a new Telegram account that arrives
// by a personal link counts, and it pays after its wolf has grown.
export const REFERRAL_SQL="select clan_empire.record_referral_v1($1::text,$2::text,$3::text) as recorded";
export const INVITES_SQL="select clan_empire.read_referrals_v1($1::text,$2::text) as invites";
export const LEADERS_SQL="select clan_empire.read_pack_leaders_v1($1::text,$2::text) as leaders";
// Players from before the personal links say once who invited them.
export const QUESTION_SQL="select clan_empire.read_inviter_question_v1($1::text,$2::text) as question";
export const ANSWER_SQL="select clan_empire.answer_inviter_v1($1::text,$2::text,$3::text) as answered";
// How many wolves their friends brought, and how many of those may be paid for.
export const CIRCLES_SQL="select clan_empire.read_circles_v1($1::text,$2::text) as circles";
const levelOf=r=>progression(r.xp,{...DEFAULT_RULES,xpBase:r.base,maxLevel:r.max}).level;
export function invitePage(raw,code,question=null,circles=null){
 if(!isPlayerKey(raw?.key)||!Array.isArray(raw.friends))throw Error("invalid_database_response");
 const page={...(code?{link:code+"-"+raw.key}:{}),count:raw.count,grown:raw.grown,today:raw.today,total:raw.total,
  friends:raw.friends.map(f=>({key:f.key,name:String(f.name),level:levelOf(f),paid:[...(f.five===true?[5]:[]),...(f.fifteen===true?[15]:[])]})),
  ...(raw.gift?{gift:{name:String(raw.gift.name),grown:raw.gift.grown===true,paid:[...(raw.gift.one===true?[1]:[]),...(raw.gift.five===true?[5]:[])]}}:{}),
  ...(question?.wolves?.length?{ask:{until:question.until,wolves:question.wolves.map(w=>({key:w.key,name:String(w.name),level:levelOf(w)}))}}:{}),
  ...(circles?{circles:{count:circles.count,ready:circles.ready,today:circles.today,total:circles.total}}:{})};
 if(!isInvitePage(page))throw Error("invalid_database_response");
 return page;
}
export function createInviteService({verifySession,read,change,question=async()=>false,circles=async()=>false,code=null}){
 if([verifySession,read,change,question,circles].some(f=>typeof f!=="function"))throw Error("invalid_configuration");
 const who=async proof=>{
  const identity=await verifySession(proof);
  if(identity?.provider!=="telegram"||typeof identity.subject!=="string")throw Error("invalid_credentials");
  return [createHash("sha256").update(proof).digest("hex"),identity.subject];
 };
 return Object.freeze({
  async read({proof}){
   const args=await who(proof),[r,q,c]=await Promise.all([read(INVITES_SQL,args),question().then(on=>on?read(QUESTION_SQL,args):null),circles().then(on=>on?read(CIRCLES_SQL,args):null)]);
   if(r?.rows?.length!==1)throw Error("invalid_credentials");
   return invitePage(r.rows[0].invites,code,q?.rows?.[0]?.question,c?.rows?.[0]?.circles);
  },
  async answer({proof,key}){
   if(key!=="none"&&!isPlayerKey(key))throw Error("invalid_action");
   const r=await change(ANSWER_SQL,[...await who(proof),key==="none"?null:key]);
   if(r?.rows?.[0]?.answered!==true)throw Error("answer_unavailable");
   return {key};
  }
 });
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
