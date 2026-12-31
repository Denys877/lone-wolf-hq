import {createHash} from "node:crypto";
import {isPlayerKey,isPlayerPage,isYard} from "../../release/clan-empire-preview/players-world.mjs";
import {pitView} from "../../release/clan-empire-preview/camp-pits.mjs";
import {GEAR} from "../../release/clan-empire-preview/wolf-gear.mjs";
import {levelOf} from "./lair/map.mjs";
import {LEADERS_SQL} from "./invites.mjs";
import {DEFAULT_RULES,progression} from "./rules.mjs";
// The panel of players in the camp. Others see a name, a level, the wolf, its
// clan and the place on the map; strength, stock and ids never leave the server.
export const PLAYERS_SQL="select clan_empire.read_players_v1($1::text,$2::text,$3::text) as players";
export const FRIEND_SQL="select clan_empire.change_friend_v1($1::text,$2::text,$3::text,$4::text::boolean) as friend";
export const YARD_SQL="select clan_empire.read_yard_v1($1::text,$2::text,$3::text) as yard";
// The camp of another wolf. Only what a visitor can see: no stock, no warriors.
const places=["den","sawmill","store","barracks"];
export function yardPage(key,raw){
 if(!Number.isSafeInteger(raw?.now)||!Array.isArray(raw.worn))throw Error("invalid_database_response");
 const b=raw.build,done=b?.end<=raw.now&&places.includes(b.id)?{[b.id]:b.to}:{};
 const page={key,form:raw.form,pit:pitView(raw.pit).on,worn:raw.worn.filter(i=>GEAR.includes(i.slot)).map(i=>({slot:i.slot,rarity:i.rarity})),
  levels:raw.levels?Object.fromEntries(places.map(id=>[id,done[id]??raw.levels[id]??0])):null};
 if(!isYard(page))throw Error("invalid_database_response");
 return page;
}
export function playerPage(raw,leaders=[],yards=false){
 if(!Number.isSafeInteger(raw?.now)||!Number.isSafeInteger(raw.total)||!Array.isArray(raw.players))throw Error("invalid_database_response");
 const page={total:raw.total,...(yards?{yards:true}:{}),players:raw.players.map(r=>({key:r.key,name:String(r.name),form:r.form,
  level:progression(r.xp,{...DEFAULT_RULES,xpBase:r.base,maxLevel:r.max}).level,
  ...(r.armor?{armor:r.armor}:{}),...(r.me===true?{me:true}:{}),...(r.friend===true?{friend:true}:{}),...(r.online===true?{online:true}:{}),
  ...(leaders.includes(r.key)?{leader:true}:{}),...(r.clan?{clan:{name:r.clan.name,crest:r.clan.crest}}:{}),...(Number.isInteger(r.home)?{home:r.home,den:levelOf(r,raw.now)}:{})}))};
 if(!isPlayerPage(page))throw Error("invalid_database_response");
 return page;
}
const hash=proof=>createHash("sha256").update(proof).digest("hex");
export function createPlayerService({verifySession,read,change,online,leaders=async()=>false,yards=async()=>false,people=null}){
 if([verifySession,read,change,online,leaders,yards].some(f=>typeof f!=="function"))throw Error("invalid_configuration");
 const subjectOf=async proof=>{
  const identity=await verifySession(proof);
  if(identity?.provider!=="telegram"||typeof identity.subject!=="string")throw Error("invalid_credentials");
  return identity.subject;
 };
 const one=result=>{
  if(result?.rows?.length!==1)throw Error("invalid_database_response");
  const value=Object.values(result.rows[0])[0];
  if(value===null)throw Error("invalid_credentials");
  return value;
 };
 return Object.freeze({
  async list({proof}){
   const subject=await subjectOf(proof),marks=async()=>await leaders()?one(await read(LEADERS_SQL,[hash(proof),subject])):[];
   const [page,packs]=await Promise.all([read(PLAYERS_SQL,[hash(proof),subject,JSON.stringify(online())]),marks()]);
   // Wolves led by the server stay in the list but are never counted as people.
   const raw=one(page);
   return playerPage(people?{...raw,total:await people()??raw.total}:raw,packs,await yards());
  },
  async yard({proof,key}){
   if(!isPlayerKey(key))throw Error("invalid_action");
   if(!await yards())throw Error("players_unavailable");
   const subject=await subjectOf(proof),r=one(await read(YARD_SQL,[hash(proof),subject,key]));
   if(r.error==="player_unavailable")throw Error(r.error);
   return yardPage(key,r);
  },
  async friend({proof,key,on}){
   if(!isPlayerKey(key)||!["yes","no"].includes(on))throw Error("invalid_action");
   const subject=await subjectOf(proof),r=one(await change(FRIEND_SQL,[hash(proof),subject,key,String(on==="yes")]));
   if(["player_unavailable","friends_full"].includes(r.error))throw Error(r.error);
   if(r.friend!==(on==="yes"))throw Error("invalid_database_response");
   return {key,friend:r.friend};
  }
 });
}
