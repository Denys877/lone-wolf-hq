import {recordLevelChange} from "./achievement-store.mjs";
import {recordChronicle} from "./chronicle-store.mjs";
import {int,rules} from "./db-rules.mjs";
import {HUNT_SQL} from "./hunt-store.mjs";
import {QUESTS} from "./quests.mjs";
import {progression} from "./rules.mjs";
// Rewards of the camp board in the closed alpha: gold and experience only, on
// the owner's decision. The database counts, checks and pays; a repeated
// request finds the same claim of the same period and gives nothing twice.
export const QUEST_REWARD_SQL=Object.freeze({
 lock:HUNT_SQL.lock,
 claim:"select clan_empire.claim_quest_v1($1::uuid,$2) as result"
});
export function createQuestReward({verifySession,driver}){
 if(typeof verifySession!=="function"||typeof driver?.transaction!=="function")throw Error("invalid_configuration");
 return async function claim(proof,questId){
  if(!QUESTS.some(q=>q.id===questId))throw Error("unknown_quest");
  const identity=await verifySession(proof);
  if(identity?.provider!=="telegram"||typeof identity.subject!=="string"||!identity.subject)throw Error("invalid_credentials");
  return driver.transaction(async query=>{
   const [hero,...more]=await query(QUEST_REWARD_SQL.lock,[identity.provider,identity.subject]);
   if(!hero)throw Error("unknown_character");
   if(more.length)throw Error("unexpected_row_count");
   const accountId=hero.account_id,rows=await query(QUEST_REWARD_SQL.claim,[accountId,questId]),r=rows[0]?.result;
   if(rows.length!==1||typeof r?.alreadyClaimed!=="boolean"||int(r.reward?.crystals)!==0)throw Error("invalid_database_response");
   const reward={gold:int(r.reward.gold),crystals:0,xp:int(r.reward.xp),...(r.reward.dust?{dust:r.reward.dust}:{})},start=int(r.startMs);
   if(!r.alreadyClaimed){
    const table=rules(hero.rules),xp=int(hero.total_xp);
    await recordChronicle({query,accountId,eventKey:"quest:"+questId+":"+start,eventType:"quest_claim",details:{questId,periodStart:new Date(start).toISOString()}});
    await recordLevelChange({query,accountId,source:"quest",id:questId+":"+start,from:progression(xp,table).level,to:progression(xp+reward.xp,table).level,enableChronicle:true,enableAchievements:true});
   }
   return {questId,alreadyClaimed:r.alreadyClaimed,reward};
  });
 };
}
