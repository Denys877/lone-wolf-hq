// Evidence cleanup eligibility; timestamps are server-generated ISO strings.
export function cleanupPlan(rows,now){
 if(!Array.isArray(rows)||!Number.isSafeInteger(now))throw Error("invalid_input");
 const day=86400000;
 return rows.flatMap(r=>{
 if(!r||!r.evidence_sha256||r.evidence_deleted_at||!/^\d{1,19}$/.test(String(r.member_id))||!/^[a-f0-9]{64}$/.test(r.evidence_sha256))return [];
 const reviewed=Date.parse(r.reviewed_at),created=Date.parse(r.created_at);
 if(r.status==="pending"&&Number.isFinite(created)&&now-created>=7*day)return [{id:r.id,action:"expire_first"}];
 if(!["approved","rejected"].includes(r.status)||!Number.isFinite(reviewed)||now-reviewed<3*day)return [];
 return [{id:r.id,action:"delete_evidence",path:String(r.member_id)+"/"+r.evidence_sha256}];
 });
}
