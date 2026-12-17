import {validateHistory,proposedPoints} from "./history-validation.mjs";
// Planning only; persistence must use a transactional server-side registry.
export function planHistoryBatch(input, existing, now=new Date()){
 const rows=validateHistory(input,now);
 const known=new Map(existing.map(r=>[new Date(r.played_at).toISOString(),r]));
 const fresh=[],duplicates=[],conflicts=[];
 for(const row of rows){
  const old=known.get(row.played_at);
  if(!old){fresh.push(row);continue;}
  const same=["kills","deaths","assists","win","mvp","mode"].every(k=>old[k]===row[k]);
  (same?duplicates:conflicts).push(row);
 }
 return {fresh,duplicates,conflicts,proposed_points:conflicts.length?0:fresh.reduce((s,r)=>s+proposedPoints(r),0),review_required:true};
}
