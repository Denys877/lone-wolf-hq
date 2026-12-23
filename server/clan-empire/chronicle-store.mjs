const TYPES=new Set(["hunt_win","hunt_loss","boss_win","boss_loss","level_up","title_unlock","craft","forge","achievement","quest_claim","daily_claim","equipment_equipped"]);
export const CHRONICLE_SQL=Object.freeze({
 insert:"insert into clan_empire.character_chronicle(account_id,event_key,event_type,details) values($1,$2,$3,$4::jsonb) on conflict(account_id,event_key) do nothing returning event_key",
 existing:"select event_type,details=$3::jsonb as same_details from clan_empire.character_chronicle where account_id=$1 and event_key=$2",
 // Bind the cursor as text so the driver cannot round it to JS milliseconds.
 list:"select event_key,event_type,details,created_at::text as created_at from clan_empire.character_chronicle where account_id=$1 and ($2::text::timestamptz is null or (created_at,event_key)<($2::text::timestamptz,$3::text)) order by created_at desc,event_key desc limit $4"
});
// Internal transaction helper: never expose arbitrary event writes to clients.
export async function recordChronicle({query,accountId,eventKey,eventType,details={}}){
 if(typeof query!=="function"||typeof accountId!=="string"||!accountId||typeof eventKey!=="string"||!eventKey||eventKey.length>128||!TYPES.has(eventType)||!details||typeof details!=="object"||Array.isArray(details))throw Error("invalid_chronicle_event");
 const rows=await query(CHRONICLE_SQL.insert,[accountId,eventKey,eventType,details]);
 if(rows.length===1)return true;
 if(rows.length!==0)throw Error("unexpected_row_count");
 const prior=await query(CHRONICLE_SQL.existing,[accountId,eventKey,details]);
 if(prior.length!==1||prior[0].event_type!==eventType||prior[0].same_details!==true)throw Error("event_conflict");
 return false;
}
export async function listChronicle({query,accountId,limit=20,cursor=null}){
 if(typeof query!=="function"||typeof accountId!=="string"||!accountId||!Number.isInteger(limit)||limit<1||limit>50)throw Error("invalid_chronicle_query");
 if(cursor!==null&&(typeof cursor.createdAt!=="string"||!Number.isFinite(Date.parse(cursor.createdAt))||typeof cursor.eventKey!=="string"||!cursor.eventKey||cursor.eventKey.length>128))throw Error("invalid_cursor");
 const rows=await query(CHRONICLE_SQL.list,[accountId,cursor?.createdAt??null,cursor?.eventKey??null,limit+1]);
 const items=rows.slice(0,limit).map(r=>({eventKey:r.event_key,eventType:r.event_type,details:r.details,createdAt:r.created_at}));
 const last=items.at(-1);
 return {items,nextCursor:rows.length>limit?{createdAt:last.createdAt,eventKey:last.eventKey}:null};
}
