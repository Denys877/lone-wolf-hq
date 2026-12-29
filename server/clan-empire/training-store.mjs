import {recordLevelChange} from "./achievement-store.mjs";
import {progression} from "./rules.mjs";
import {HUNT_SQL} from "./hunt-store.mjs";
import {int,rules,characterRules} from "./db-rules.mjs";
export const TRAINING_SQL=Object.freeze({
 lock:HUNT_SQL.lock,time:HUNT_SQL.time,save:"update clan_empire.characters set total_xp=$2,energy=$3,energy_at=to_timestamp($4::double precision/1000) where account_id=$1 returning account_id",
 receipt:"select result from clan_empire.training_receipts where account_id=$1 and request_id=$2::uuid",
 insert:"insert into clan_empire.training_receipts(account_id,request_id,result) values($1,$2::uuid,$3::jsonb) returning request_id"
});
export function createTrainingStore(driver,{enableChronicle=false,enableAchievements=false}={}){
 if(typeof driver?.transaction!=="function")throw Error("invalid_driver");
 return {transaction(identity,fn){return driver.transaction(async query=>{
 let account=null,from=null;
 function requireAccount(){if(!account)throw Error("character_not_locked");return account;}
 async function one(sql,args){const rows=await query(sql,args);if(!Array.isArray(rows)||rows.length!==1)throw Error("unexpected_row_count");return rows[0];}
 return fn({
 async lockCharacter(){if(account)throw Error("already_locked");const rows=await query(TRAINING_SQL.lock,[identity.provider,identity.subject]);if(!rows.length)return null;if(rows.length!==1)throw Error("unexpected_row_count");const r=rows[0];account=r.account_id;if(enableChronicle||enableAchievements)from=progression(int(r.total_xp),rules(r.rules)).level;return {state:{totalXp:int(r.total_xp),health:int(r.health),energy:int(r.energy),energyAt:int(r.energy_at_ms),healthAt:int(r.health_at_ms)},rules:characterRules(r)};},
 async serverTime(){requireAccount();return int((await one(TRAINING_SQL.time,[])).now_ms);},
 async readReceipt(id){const rows=await query(TRAINING_SQL.receipt,[requireAccount(),id]);if(rows.length>1)throw Error("unexpected_row_count");return rows[0]?.result??null;},
 async saveState(s){await one(TRAINING_SQL.save,[requireAccount(),int(s.totalXp),int(s.energy),int(s.energyAt)]);},
 async insertReceipt(id,result){
  await one(TRAINING_SQL.insert,[requireAccount(),id,result]);
  if(enableChronicle||enableAchievements)await recordLevelChange({query,accountId:account,source:"training",id,
   from,to:result.level,enableChronicle,enableAchievements});
 }
 });
 });}};
}
