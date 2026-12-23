import {recordLevelChange} from "./achievement-store.mjs";
import {int,rules} from "./db-rules.mjs";
import {progression} from "./rules.mjs";
import {recordChronicle} from "./chronicle-store.mjs";
import {QUESTS,questStatus,questWindow} from "./quests.mjs";
// Draft only. Requires reviewed private runtime grants.
export const QUEST_SQL=Object.freeze({
 account:"select c.account_id from clan_empire.identities i join clan_empire.characters c on c.account_id=i.account_id where i.provider=$1 and i.subject=$2 for update of c",
 time:"select floor(extract(epoch from clock_timestamp())*1000)::bigint as now_ms",
 counts:"select clan_empire.quest_counts($1::uuid,to_timestamp($2::double precision/1000),to_timestamp($3::double precision/1000)) as counts",
 claimed:"select quest_id from clan_empire.quest_claims where account_id=$1 and period_start=to_timestamp($2::double precision/1000)",
 period:"select (extract(epoch from q.period_start)*1000)::bigint as start_ms,c.total_xp,to_jsonb(r) as rules from clan_empire.quest_claims q join clan_empire.characters c using(account_id) join clan_empire.rules r on r.version=c.rules_version where q.account_id=$1 and q.quest_id=$2 order by q.period_start desc limit 1",
 claim:"select clan_empire.claim_quest($1::uuid,$2) as result"
});
export function createQuestStore(driver,{enableChronicle=false,enableAchievements=false}={}){
 if(typeof driver?.transaction!=="function")throw Error("invalid_driver");
 const run=(identity,fn)=>driver.transaction(async query=>{
  const rows=await query(QUEST_SQL.account,[identity.provider,identity.subject]);
  if(rows.length!==1)throw Error("unknown_character");
  return fn(query,rows[0].account_id);
 });
 return {
  list(identity){return run(identity,async(query,id)=>{
   const [clock]=await query(QUEST_SQL.time,[]);
   const now=Number(clock.now_ms);
   const result=[];
   for(const period of ["daily","weekly"]){
    const w=questWindow(period,now);
    const [row]=await query(QUEST_SQL.counts,[id,w.startMs,w.endMs]);
    const claimed=await query(QUEST_SQL.claimed,[id,w.startMs]);
    for(const q of QUESTS.filter(q=>q.period===period)){
     const status=questStatus(q.id,row.counts,now);
     result.push({...status,claimed:claimed.some(c=>c.quest_id===q.id)});
    }
   }
   return result;
  });},
  claim(identity,questId){return run(identity,async(query,id)=>{
   const rows=await query(QUEST_SQL.claim,[id,questId]);
   if(rows.length!==1)throw Error("unexpected_row_count");
   const result=rows[0].result;
   if((enableChronicle||enableAchievements)&&result.alreadyClaimed===false){
    const claims=await query(QUEST_SQL.period,[id,questId]);
    const start=Number(claims[0]?.start_ms);
    if(claims.length!==1||!Number.isSafeInteger(start)||start<0)throw Error("missing_quest_claim");
    if(enableChronicle)await recordChronicle({query,accountId:id,eventKey:"quest:"+questId+":"+start,eventType:"quest_claim",
     details:{questId,periodStart:new Date(start).toISOString()}});
    const xp=int(claims[0].total_xp),r=rules(claims[0].rules);
    await recordLevelChange({query,accountId:id,source:"quest",id:questId+":"+start,
     from:progression(xp-int(result.reward.xp),r).level,to:progression(xp,r).level,enableChronicle,enableAchievements});
   }
   return result;
  });}
 };
}
