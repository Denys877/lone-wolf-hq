import {createHash} from "node:crypto";
import {CLAN,ROLES,TASK_IDS,isChatPath,isClanName,isKey} from "../../../release/clan-empire-preview/clan-world.mjs";
import {isCell} from "../../../release/clan-empire-preview/map-world.mjs";
import {allowedNickname} from "../nickname.mjs";
import {levelOf} from "./map.mjs";
import {clanForts,readForts} from "./forts.mjs";
// Clans live in tables of their own. Every change passes through one database
// function inside the transaction that already holds the player's row.
export const CLAN_SQL="select clan_empire.read_clan_v1($1::text,$2::text) as clan";
export const CLAN_WORK_SQL="select clan_empire.read_clan_work_v1($1::text,$2::text) as work";
// Look-alike letters and signs are folded, so one name cannot imitate another.
const twins={a:"а",b:"в",c:"с",e:"е",h:"н",k:"к",m:"м",o:"о",p:"р",t:"т",x:"х",y:"у",i:"і",0:"о",3:"з","ё":"е"};
export const clanKey=name=>[...name.toLowerCase()].filter(c=>!" _-".includes(c)).map(c=>twins[c]??c).join("");
// "clan-found:CREST:CRYSTALS:NAME" | "clan-ask:CLAN" | "clan-unask" | "clan-join:CLAN" | "clan-decline:CLAN" |
// "clan-invite:CELL" | "clan-take|refuse|kick|raise|lower|lead:KEY" | "clan-give:GOLD.WOOD" |
// "clan-link:PATH" (or "-" for none) | "clan-leave" | "clan-grow:LEVEL" |
// "clan-move" (one more free move of the lair, once for a wolf) |
// "clan-help" (every construction of the clan at once) | "clan-prize:WEEK.TASK"
export function parseClan(command){
 const [,action,arg]=/^clan-([a-z]+)(?::(.+))?$/su.exec(command)??[];
 if(["unask","leave","help","move"].includes(action))return arg===undefined?{action,data:{}}:null;
 if(!arg)return null;
 if(action==="found"){
  // Without the price (an older page) the server refuses, instead of charging unseen crystals.
  const [,crest,price,name]=/^([1-9]):(?:(\d{1,4}):)?(.+)$/su.exec(arg)??[];
  return Number(crest)<=CLAN.crests&&isClanName(name)?{action,price:price===undefined?null:Number(price),data:{name,key:clanKey(name),crest:Number(crest)}}:null;
 }
 if(["ask","join","decline"].includes(action))return isKey(arg)?{action,data:{clan:arg}}:null;
 if(["take","refuse","kick","raise","lower","lead"].includes(action))return isKey(arg)?{action,data:{key:arg}}:null;
 if(action==="invite")return isCell(Number(arg))&&String(Number(arg))===arg?{action,data:{cell:arg}}:null;
 if(action==="link")return arg==="-"?{action,data:{link:null}}:isChatPath(arg)?{action,data:{link:arg}}:null;
 if(action==="grow")return /^[2-5]$/.test(arg)?{action,data:{level:Number(arg)}}:null;
 if(action==="prize"){
  const [,week,task]=/^([1-9]\d{3})\.([a-z]+)$/.exec(arg)??[];
  return TASK_IDS.includes(task)?{action,data:{week:Number(week),task}}:null;
 }
 if(action!=="give"||!/^(0|[1-9]\d{0,6})\.(0|[1-9]\d{0,6})$/.test(arg))return null;
 const [gold,wood]=arg.split(".").map(Number);
 return gold+wood>0&&gold<=CLAN.gift&&wood<=CLAN.gift?{action,data:{gold,wood}}:null;
}
export const politeClan=({action,data})=>action!=="found"||allowedNickname(data.name)&&!/^\d*$/.test(data.key);
const list=v=>{if(!Array.isArray(v))throw Error("invalid_database_response");return v;};
// earned: what the strongholds have brought since the treasury was last written.
export function clanPage(raw,earned=null){
 const wolf=r=>({key:r.key,name:String(r.name),level:levelOf(r,raw.now)});
 const clans=list(raw.clans).map(({id,name,crest,size,level,leader})=>({id,name,crest,size,level:level??1,...(leader?{leader:String(leader)}:{})})),m=raw.mine;
 return {mine:m?{name:m.name,crest:m.crest,level:m.level??1,link:m.link??null,gold:m.gold+(earned?.gold??0),wood:m.wood+(earned?.wood??0),...(earned?{forts:earned.held}:{}),role:m.role,
   members:list(m.members).map(r=>({...wolf(r),role:r.role,gold:r.gold,wood:r.wood,...(r.me===true?{me:true}:{})})).sort((a,b)=>ROLES.indexOf(a.role)-ROLES.indexOf(b.role)),
   asks:list(m.offers).filter(o=>o.kind==="ask").map(wolf),invited:list(m.offers).filter(o=>o.kind==="invite").map(wolf)}:null,
  asked:raw.asked??null,invites:list(raw.invites).map(id=>clans.find(c=>c.id===id)).filter(Boolean).map(c=>{const by=raw.hosts?.[c.id];return by?{...c,by:{name:String(by.name),role:by.role}}:c;}),clans:clans.slice(0,50)};
}
async function read(query,sql,proof,subject){
 const result=await query(sql,[createHash("sha256").update(proof).digest("hex"),subject]);
 if(result?.rows?.length!==1)throw Error("invalid_database_response");
 const value=Object.values(result.rows[0])[0];
 if(value===null)throw Error("invalid_credentials");
 return value;
}
export function createClanService({verifySession,query,forts=async()=>false,work=async()=>false}){
 if(typeof verifySession!=="function"||typeof query!=="function")throw Error("invalid_configuration");
 return async({proof})=>{
  const identity=await verifySession(proof);
  if(identity?.provider!=="telegram"||typeof identity.subject!=="string")throw Error("invalid_credentials");
  const page=await read(query,CLAN_SQL,proof,identity.subject);
  const shown=clanPage(page,page.mine&&await forts()?clanForts(await readForts(query,proof,identity.subject),page.now):null);
  if(!shown.mine||!await work())return shown;
  // Whoever has just left the clan has no work to see.
  const rows=(await query(CLAN_WORK_SQL,[createHash("sha256").update(proof).digest("hex"),identity.subject]))?.rows,team=rows?.[0]?.work;
  return team?{...shown,mine:{...shown.mine,team:{now:page.now,works:team.works,weeks:team.weeks}}}:shown;
 };
}
