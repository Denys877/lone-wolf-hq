// Only finalized, cleaned matches are eligible for archival.
export function archiveEligible(r,now){
 return Number.isSafeInteger(now)&&!!r&&["approved","rejected"].includes(r.status)&&!!r.evidence_deleted_at&&Number.isFinite(Date.parse(r.reviewed_at))&&now-Date.parse(r.reviewed_at)>=90*86400000;
}
// Aggregate approved records only. Persistence must atomically deduplicate and archive.
export function archiveDelta(r){
 if(r.status!=="approved")return null;
 if(typeof r.win!=="boolean"||typeof r.mvp!=="boolean"||![r.kills,r.deaths,r.assists].every(v=>Number.isInteger(v)&&v>=0&&v<=999))throw Error("invalid_match");
 const d=new Date(r.reviewed_at);if(!Number.isFinite(d.getTime()))throw Error("invalid_date");
 return {member_id:r.member_id,month:d.toISOString().slice(0,7),games:1,wins:Number(r.win),losses:Number(!r.win),kills:r.kills,deaths:r.deaths,assists:r.assists,mvp:Number(r.mvp)};
}
