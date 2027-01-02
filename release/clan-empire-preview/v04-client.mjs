import {isForgeReceipt} from "./forge-world.mjs";
import {isGift} from "./dust-world.mjs";
import {apiBase} from "./api-base.mjs";
import {isMarketPage,parseMarket} from "./market-world.mjs";
import {isBanner,isClanPage,ROLES} from "./clan-world.mjs";
import {isCirclePay,GIFTS,isInvitePage,parsePack,samePay} from "./invite-world.mjs";
import {isFirePage} from "./fire-world.mjs";
import {isPlayerPage,isYard} from "./players-world.mjs";
import {isForts,FORT_WHY} from "./fort-world.mjs";
import {SECTORS,isBoss,isCell,isSpy,pointOf} from "./map-world.mjs";
// Private alpha transport only; never falls back to local rewards.
export function createV04Client({apiOrigin,getCredentials,fetchImpl=fetch}){
 const base=apiBase(apiOrigin);
 if(typeof getCredentials!=="function"||typeof fetchImpl!=="function")throw Error("invalid_configuration");
 async function call(path,key,args={}){
 const credentials=await getCredentials();
 if(credentials?.provider!=="telegram_session"||typeof credentials.proof!=="string"||!credentials.proof)throw Error("authentication_required");
 let response;
 try{response=await fetchImpl(base+"/v1/"+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...args,proof:credentials.proof}),credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});}catch{throw Error("service_unavailable");}
 if(response.status===401)throw Error("authentication_required");
 if(response.status===429)throw Error("rate_limited");
 let data;try{data=await response.json();}catch{throw Error("invalid_response");}
 if(!response.ok){
  if(key==="npc"&&response.status<500)throw Error("npc_refused");
  if(response.status===409&&conflicts.has(data?.error)){
   // A refused clan command or move was rolled back as a whole: the shown data still holds.
   throw Object.assign(Error(data.error),/^(clan-|market-|pack-|move:|buy:|haste:|chest:|week:)/.test(args.command)?{refused:true}:{});
  }
  throw Error("service_unavailable");
 }
 if(response.status!==200||!validReceipt(key,data?.[key],args))throw Error("invalid_response");
 return data[key];
 }
 return Object.freeze({
 boss:(bossId,requestId)=>call("boss/resolve","boss",{bossId,requestId}),
 potion:(id,action,requestId)=>call("potion/change","potion",{id,action,requestId}),
 // One word for the journal: what to do and with which thing.
 forge:(order,requestId)=>{const [action,itemId]=String(order).split("@");return call("forge/act","forge",{action,itemId,requestId});},
 craft:(templateId,requestId)=>call("craft/create","craft",{templateId,requestId}),
 lair:(command,requestId)=>call("lair/act","lair",{command,requestId}),
 quest:(questId,requestId)=>call("quests/claim","claim",{questId}),
 map:area=>call("map/read","map",{area}),
 clan:()=>call("clan/read","clan"),
 market:()=>call("market/read","market"),
 fire:()=>call("fire/read","fire"),
 players:()=>call("players/read","players"),
 yard:key=>call("players/yard","yard",{key}),
 friend:(key,on)=>call("players/friend","friend",{key,on:on?"yes":"no"}),
 invites:()=>call("invites/read","invites"),
 inviter:key=>call("invites/answer","answer",{key}),
 npc:(action,data={})=>call("npc/admin","npc",{action,data:JSON.stringify(data)}),
 online:()=>call("presence/ping","presence"),
 daily:requestId=>call("daily/claim","daily",{requestId}),
 chronicle:(limit=20,cursor=null)=>call("chronicle/list","chronicle",{limit,cursor})
 });
}

// Only server business conflicts may release a pending operation. Never forward
// arbitrary response strings as local controller signals.
const conflicts=new Set(["request_conflict","upgrade_unavailable","potion_limit","potion_unavailable","potion_in_battle",
 "already_full","craft_unavailable","bag_full","insufficient_gold","boss_unavailable",
 "character_recovering","insufficient_energy","insufficient_materials","insufficient_crystals","lair_unavailable","clan_name_taken","clan_name_rude","clan_full","players_unavailable","player_unavailable","friends_full","invites_unavailable","reward_limit","answer_unavailable","quest_incomplete","quests_unavailable","cell_taken","place_taken","district_full","clan_treasury_low","lot_gone","trade_limit"]);
const count=n=>Number.isSafeInteger(n)&&n>=0;
const record=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
function validBattle(r){
 if(!Array.isArray(r.rounds)||r.rounds.length<1||r.rounds.length>100)return false;
 if(!r.rounds.every((round,i)=>round?.turn===i+1&&["dealt","received","health","enemyHealth"].every(k=>count(round[k]))))return false;
 if(r.victory!==(r.rounds.at(-1).enemyHealth===0))return false;
 if(!r.victory&&(r.gold!==0||r.xp!==0))return false;
 return r.reward?.gold===r.gold&&r.reward.crystals===0;
}
function validDay(day){
 if(typeof day!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(day))return false;
 const date=new Date(day+"T00:00:00Z");
 return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===day;
}
const isTrade=(r,o)=>r.trade==="gold"?o.action==="take"&&count(r.gold):r.trade===(o.action==="take"?"goods":o.action)&&typeof r.item==="string"&&count(r.n)&&r.n>0&&(o.action!=="buy"||count(r.arrives));
function validReceipt(key,r,args){
 if(!record(r))return false;
 switch(key){
  case "boss":return r.bossId===args.bossId&&typeof r.victory==="boolean"&&count(r.xp)&&count(r.gold)
   &&count(r.level)&&r.level>=1&&r.level<=100&&validBattle(r);
  case "potion":return r.id===args.id&&r.action===args.action&&count(r.stock)&&r.stock<=10
   &&count(r.wallet?.gold)&&count(r.wallet?.crystals)&&count(r.health)&&count(r.energy);
  case "forge":return isForgeReceipt(r,args);
  case "craft":return r.templateId===args.templateId&&r.item?.templateId===args.templateId
   &&typeof r.item.id==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(r.item.id)&&record(r.materials)&&Object.values(r.materials).every(count);
  case "lair":return r.command===args.command&&(/^(chest|week):/.test(r.command)?Array.isArray(r.gifts)&&r.gifts.length>0&&r.gifts.every(isGift):r.command.startsWith("lock:")?r.command==="lock:"+r.lock+(r.on?":on":":off"):r.command.startsWith("bell:")?r.bell===r.command.slice(5):r.command.startsWith("herald:")?r.herald===r.command.slice(7):r.command.startsWith("haste:")?r.haste===r.command.split(":")[1]&&count(r.end):r.command.startsWith("buy:")?r.bought===r.command.slice(4).split(".")[0]&&count(r.amount)&&r.amount>0&&count(r.crystals)&&r.crystals>0:r.command==="found"?r.founded===true&&(r.welcome===undefined||r.welcome===GIFTS[1].gold):r.command.startsWith("recall:")?r.recalled===true:r.command.startsWith("market-")?isTrade(r,parseMarket(r.command)):r.command==="clan-help"?r.clan===true&&count(r.helped)&&r.helped>0:r.command.startsWith("clan-")?r.clan===true:r.command==="pack-circles"?isCirclePay(r.loot):parsePack(r.command)?samePay(r.loot,parsePack(r.command).loot):r.command==="rest"?count(r.healed)&&(r.energy===undefined||count(r.energy))&&r.healed+(r.energy??0)>0:r.command.startsWith("recruit:")?r.hired===true:r.command.startsWith("disband:")?count(r.disbanded)&&r.disbanded>0:r.command.startsWith("traps:")?count(r.traps)&&r.traps>0:r.command.startsWith("speed:")?count(r.end)&&count(r.crystals)&&r.crystals>0:r.command==="settle"||r.command.startsWith("move:")?isCell(r.home):r.command==="rally"?count(r.dmg)&&count(r.wounded):r.command.startsWith("trophy:")?count(r.stage)&&r.stage<=5&&count(r.loot?.gold)&&count(r.loot.wood)&&record(r.loot.materials)&&Object.values(r.loot.materials).every(count):r.command.startsWith("path")?r.path===true:r.command.startsWith("dust")?r.dust===true:r.command==="guard-home"?count(r.wounded)&&typeof r.name==="string":r.command.startsWith("fort-spy:")?r.crystals===Number(r.command.slice(9)):r.command==="fort-prize"?r.prize===true:r.command==="fort-home"?FORT_WHY.includes(r.why)&&count(r.wounded):r.command.startsWith("spy:")?isSpy(r.spy)&&r.spy.home===Number(r.command.slice(4)):["return","collect","regroup"].includes(r.command)?typeof r.won==="boolean"&&count(r.wounded)&&count(r.loot?.gold)&&count(r.loot.wood)&&record(r.loot.materials)&&Object.values(r.loot.materials).every(count):count(r.end));
  case "claim":return r.questId===args.questId&&typeof r.alreadyClaimed==="boolean"&&count(r.reward?.gold)&&r.reward.crystals===0&&count(r.reward.xp);
  case "npc":return args.action==="view"?Number.isInteger(r.no)&&record(r)&&r.rows!==undefined:record(r.settings)&&record(r.limits)&&record(r.stats)&&Array.isArray(r.wolves);
  case "clan":return isClanPage(r);
  case "market":return isMarketPage(r);
  case "fire":return isFirePage(r);
  case "players":return isPlayerPage(r);
  case "invites":return isInvitePage(r);
  case "answer":return r.key===args.key;
  case "yard":return isYard(r)&&r.key===args.key;
  case "friend":return r.key===args.key&&r.friend===(args.on==="yes");
  case "map":return count(r.now)&&(r.clan===undefined||record(r.clan)&&(r.clan.role===null||ROLES.includes(r.clan.role)))&&(r.boss===undefined||isBoss(r.boss))&&(r.forts===undefined||isForts(r.forts))&&Array.isArray(r.crowd)&&r.crowd.length===SECTORS&&r.crowd.every(count)&&Array.isArray(r.mates)&&r.mates.every(m=>record(m)&&typeof m.name==="string"&&isCell(m.home))&&(r.homes===undefined||Array.isArray(r.homes)&&r.homes.every(isCell))&&Array.isArray(r.closed)&&r.closed.every(c=>Array.isArray(c)&&pointOf(c[0])&&count(c[1]))
   &&Array.isArray(r.players)&&r.players.every(p=>record(p)&&typeof p.name==="string"&&isCell(p.home)&&Number.isInteger(p.level)&&p.level>=1&&p.level<=10
    &&(p.march===undefined||record(p.march)&&pointOf(p.march.p)&&["start","there","leave","end"].every(k=>count(p.march[k])))
    &&(p.hunt===undefined||record(p.hunt)&&["start","there","leave","end"].every(k=>count(p.hunt[k])))&&(p.clan===undefined||isBanner(p.clan))&&[p.shield,p.fire].every(n=>n===undefined||count(n))&&(p.busy===undefined||p.busy===true)
    &&(p.strike===undefined||record(p.strike)&&isCell(p.strike.home)&&["start","there","leave","end"].every(k=>count(p.strike[k]))));
  case "presence":return count(r.online)&&r.online>0&&(r.invite===undefined||typeof r.invite==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(r.invite));
  case "daily":return typeof r.alreadyClaimed==="boolean"&&validDay(r.day)
   &&count(r.step)&&r.step>=1&&r.step<=7&&count(r.gold)&&r.gold>0;
  case "chronicle":return Array.isArray(r.items);
  default:return false;
 }
}
