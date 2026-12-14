// Server-only adapter; call after verified Telegram authorization and full image decode.
export function evidencePath(memberId,sha){
 if(!/^[1-9][0-9]{0,18}$/.test(String(memberId))||!/^[a-f0-9]{64}$/.test(sha))throw Error("invalid_path");
 return String(memberId)+"/"+sha;
}
export async function storeEvidence(db,memberId,bytes,meta){
 if(!(bytes instanceof Uint8Array)||bytes.length!==meta.size||!["image/png","image/jpeg","image/webp"].includes(meta.mime))throw Error("invalid_evidence");
 const path=evidencePath(memberId,meta.sha256);
 const {error}=await db.storage.from("mlbb-evidence").upload(path,bytes,{contentType:meta.mime,upsert:false,cacheControl:"0"});
 if(error)throw Error("storage_upload_failed");
 return path;
}
