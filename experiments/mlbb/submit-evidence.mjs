// Server orchestration; dependencies must be trusted server implementations.
export async function submitEvidence({db,memberId,match,bytes,validateEvidence,decodeImage,storeEvidence}){
 const {battle_id,hero,kills,deaths,assists,win,mvp}=match;
 if(typeof battle_id!=="string"||!/^\d{1,30}$/.test(battle_id)||typeof hero!=="string"||!hero.trim()||hero.length>80||![kills,deaths,assists].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=999)||typeof win!=="boolean"||typeof mvp!=="boolean")throw Error("invalid_match");
 const identity=await db.from("mlbb_identity").select("member_id").eq("member_id",memberId).maybeSingle();
 if(identity.error||!identity.data)throw Error("identity_required");
 const meta=await validateEvidence(bytes);
 const dimensions=await decodeImage(bytes,meta.mime);
 if(!Number.isSafeInteger(dimensions.width)||!Number.isSafeInteger(dimensions.height)||dimensions.width<1||dimensions.height<1||dimensions.width*dimensions.height>16000000)throw Error("invalid_dimensions");
 await storeEvidence(db,memberId,bytes,meta);
 const result=await db.from("mlbb_battles").insert({member_id:memberId,battle_id,hero:hero.trim(),kills,deaths,assists,win,mvp,status:"pending",evidence_sha256:meta.sha256}).select("id,status").single();
 // Do not delete uploaded evidence on uncertain DB outcome; reconcile orphan files separately.
 if(result.error)throw Error(result.error.code==="23505"?"duplicate":"submission_failed");
 return result.data;
}
