import {canReview} from "./review-policy.mjs";
export async function evidenceAccess(db,actor,matchId,{locked,blocked,designatedOfficerId}){
 if(locked!==false||blocked!==false||actor?.is_active!==true)return {status:403};
 if(typeof matchId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(matchId))return {status:400};
 const r=await db.from("mlbb_battles").select("member_id,evidence_sha256,evidence_deleted_at").eq("id",matchId).maybeSingle();
 if(r.error)throw Error("lookup_failed");
 const b=r.data;
 if(!b||b.evidence_deleted_at||!/^[a-f0-9]{64}$/.test(b.evidence_sha256||""))return {status:404};
 if(String(actor.id)!==String(b.member_id)){
 const t=await db.from("Members").select("id,rank,is_active").eq("id",b.member_id).maybeSingle();
 if(t.error)throw Error("lookup_failed");
 if(!canReview(actor,t.data,designatedOfficerId,locked,blocked))return {status:403};
 }
 if(!/^\d{1,19}$/.test(String(b.member_id)))throw Error("invalid_member");
 const s=await db.storage.from("mlbb-evidence").createSignedUrl(String(b.member_id)+"/"+b.evidence_sha256,60);
 if(s.error||!s.data?.signedUrl)throw Error("sign_failed");
 return {status:200,url:s.data.signedUrl,expires_in:60};
}
