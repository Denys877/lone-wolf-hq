import {prepareUpload} from "./prepare-upload.ts";
import type {SupabaseClient} from "npm:@supabase/supabase-js@2.49.4";

// Server only. memberId must come from verified Telegram identity, never request metadata.
export async function storeUpload(db:SupabaseClient,memberId:number,input:unknown,bytes:Uint8Array,mime:string){
 if(!Number.isSafeInteger(memberId)||memberId<=0)throw Error("invalid_member");
 const p=await prepareUpload(input,bytes,mime);
 const {data:o,error}=await db.rpc("mlbb_begin_upload",{p_member:memberId,p_bytes:p.byte_count});
 if(error||!o?.id||o.object_path!==memberId+"/"+o.id)throw Error("reservation_failed");
 async function transition(from:string,to:string){
  const r=await db.rpc("mlbb_upload_transition",{p_member:memberId,p_operation:o.id,p_expected:from,p_next:to});
  if(r.error||r.data!==true)throw Error("transition_failed");
 }
 // On failure leave the journal intact for the recovery worker.
 await transition("RESERVED","UPLOADING");
 const bucket=db.storage.from("mlbb-evidence");
 const upload=await bucket.upload(o.object_path,p.evidence,{contentType:p.mime,upsert:false});
 if(upload.error)throw Error("storage_failed");
 await transition("UPLOADING","STORED");
 const m=p.match;
 const result=await db.rpc("mlbb_finalize_upload",{p_member:memberId,p_operation:o.id,p_battle_id:m.battle_id,p_hero:m.hero,p_kills:m.kills,p_deaths:m.deaths,p_assists:m.assists,p_win:m.win,p_mvp:m.mvp,p_hash:p.evidence_sha256});
 if(result.error||typeof result.data!=="string")throw Error("registration_failed");
 return {match_id:result.data,status:"pending"};
}
