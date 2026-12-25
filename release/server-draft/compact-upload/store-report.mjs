// Store evidence, then register it. The path contains the image SHA-256, so an
// existing object is this same image, left by an interrupted earlier attempt.
// Never delete it here: a lost insert response may belong to an accepted report.
const duplicate=e=>String(e?.statusCode??e?.status)==="409"||e?.error==="Duplicate"||/already exists/i.test(e?.message??"");
export async function storeCompactReport(db,{memberId,hash,path,bytes,mime,wins,mvp}){
 const up=await db.storage.from("mlbb-evidence").upload(path,bytes,{contentType:mime,upsert:false});
 if(up.error&&!duplicate(up.error))return {created:false,status:503,body:{ok:false,error:"storage_failed"}};
 const added=await db.from("mlbb_compact_report").insert({member_id:memberId,evidence_sha256:hash,evidence_path:path,wins,mvp}).select("id,status").single();
 if(!added.error)return {created:true,status:201,body:{ok:true,id:added.data.id,status:added.data.status}};
 // The insert may have committed, or a parallel request may have won.
 const found=await db.from("mlbb_compact_report").select("id,status").eq("member_id",memberId).eq("evidence_sha256",hash).maybeSingle();
 if(!found.error&&found.data)return {created:false,status:200,body:{ok:true,id:found.data.id,status:found.data.status}};
 return {created:false,status:503,body:{ok:false,error:"registration_failed"}};
}
