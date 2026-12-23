import {recordChronicle} from "./chronicle-store.mjs";
import {achievementSnapshot,TITLE_LEVELS} from "./achievements.mjs";
import {int} from "./db-rules.mjs";
export const ACHIEVEMENT_SQL=Object.freeze({
 event:"insert into clan_empire.character_achievement_events(account_id,event_key,event_type) values($1,$2,$3) on conflict(account_id,event_key) do nothing returning event_type",
 existing:"select event_type from clan_empire.character_achievement_events where account_id=$1 and event_key=$2",
 counts:"select count(*) filter(where event_type='hunt_win') as wins,coalesce(bool_or(event_type='equipment_equipped'),false) as ever_equipped from clan_empire.character_achievement_events where account_id=$1",
 unlock:"insert into clan_empire.character_achievements(account_id,achievement_id) values($1,$2) on conflict(account_id,achievement_id) do nothing returning achievement_id"
});
// Called only inside the same transaction as the trusted gameplay event,
// after locking the character and updating its authoritative XP.
export async function recordAchievementEvent({query,accountId,eventKey,eventType,totalXp,rules,enableChronicle=false}){
 if(typeof query!=="function"||typeof accountId!=="string"||!accountId||typeof eventKey!=="string"||!eventKey||eventKey.length>128||!["hunt_win","hunt_loss","equipment_equipped"].includes(eventType))throw Error("invalid_event");
 const inserted=await query(ACHIEVEMENT_SQL.event,[accountId,eventKey,eventType]);
 if(inserted.length===0){const rows=await query(ACHIEVEMENT_SQL.existing,[accountId,eventKey]);if(rows.length!==1||rows[0].event_type!==eventType)throw Error("event_conflict");}
 else if(inserted.length!==1)throw Error("unexpected_row_count");
 const rows=await query(ACHIEVEMENT_SQL.counts,[accountId]);
 if(rows.length!==1)throw Error("unexpected_row_count");
 const snapshot=achievementSnapshot({totalXp,wins:int(rows[0].wins),everEquipped:rows[0].ever_equipped},rules);
 const newlyUnlocked=await unlock({query,accountId,ids:snapshot.unlocked,enableChronicle});
 return {...snapshot,newlyUnlocked};
}
async function unlock({query,accountId,ids,enableChronicle}){
 const newlyUnlocked=[];
 for(const id of ids){const rows=await query(ACHIEVEMENT_SQL.unlock,[accountId,id]);if(rows.length===1){newlyUnlocked.push(id);if(enableChronicle)await recordChronicle({query,accountId,eventKey:"achievement:"+id,eventType:"achievement",details:{achievementId:id}});}else if(rows.length!==0)throw Error("unexpected_row_count");}
 return newlyUnlocked;
}

// Called inside the XP transaction, only for a newly committed action.
// A level change does not add a synthetic hunt or equipment event.
export async function recordLevelChange({query,accountId,source,id,from,to,enableAchievements,enableChronicle}){
 if(!Number.isSafeInteger(from)||!Number.isSafeInteger(to)||from<1||to<from)throw Error("invalid_level_change");
 if(to===from)return;
 const tiers=TITLE_LEVELS.filter(level=>from<level&&level<=to);
 if(enableChronicle){
  await recordChronicle({query,accountId,eventKey:source+"-level:"+id,eventType:"level_up",details:{from,to}});
  for(const level of tiers)await recordChronicle({query,accountId,eventKey:source+"-title:"+id+":"+level,eventType:"title_unlock",details:{level}});
 }
 if(enableAchievements)await unlock({query,accountId,ids:tiers.map(level=>"level_"+level),enableChronicle});
}
