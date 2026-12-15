import type {SupabaseClient} from "npm:@supabase/supabase-js@2.49.4";
import {verifyTelegramIdentity} from "./telegram-auth.ts";
import {storeUpload} from "./store-upload.ts";
const limit=5242880;
export async function handleUpload(req:Request,db:SupabaseClient,token:string):Promise<Response>{
 const reply=(status:number,body:object)=>Response.json(body,{status});
 if(req.method!=="POST")return reply(405,{ok:false,error:"method_not_allowed"});
 let user:number;
 try{user=await verifyTelegramIdentity(req.headers.get("x-telegram-init-data")??"",token);}catch{return reply(401,{ok:false,error:"unauthorized"});}
 const member=await db.from("Members").select("id,rank").eq("telegram_id",user).eq("is_active",true).maybeSingle();
 if(member.error)return reply(503,{ok:false,error:"membership_unavailable"});
 if(!member.data)return reply(403,{ok:false,error:"inactive_member"});
 const rollout=await db.from("mlbb_rollout_control").select("mode").eq("id",1).single();
 if(rollout.error||!["disabled","alpha_only","enabled"].includes(rollout.data?.mode))return reply(503,{ok:false,error:"rollout_unavailable"});
 if(rollout.data.mode==="disabled")return reply(503,{ok:false,error:"mlbb_disabled"});
 if(rollout.data.mode==="alpha_only"&&member.data.rank!=="ALPHA")return reply(403,{ok:false,error:"alpha_only"});
 const gate=await db.rpc("mini_security_gate",{p_member_id:member.data.id});
 if(gate.error||typeof gate.data!=="number")return reply(503,{ok:false,error:"security_unavailable"});
 if(gate.data>60)return reply(429,{ok:false,error:"rate_limit"});
 const lock=await db.from("fortress_state").select("locked").eq("id",1).single();
 if(lock.error||typeof lock.data?.locked!=="boolean")return reply(503,{ok:false,error:"security_unavailable"});
 if(lock.data.locked)return reply(423,{ok:false,error:"lockdown"});
 if(member.data.rank!=="ALPHA"){
 const block=await db.from("fortress_blocks").select("until_at").eq("member_id",member.data.id).gt("until_at",new Date().toISOString()).maybeSingle();
 if(block.error)return reply(503,{ok:false,error:"security_unavailable"});
 if(block.data)return reply(403,{ok:false,error:"temporarily_blocked"});
 }
 let metadata:unknown;
 try{const raw=req.headers.get("x-match-data")??"";if(raw.length>4096)throw Error();metadata=JSON.parse(decodeURIComponent(raw));}catch{return reply(400,{ok:false,error:"invalid_match"});}
 const mime=req.headers.get("content-type")??"";
 if(!["image/png","image/jpeg","image/webp"].includes(mime))return reply(415,{ok:false,error:"invalid_format"});
 const length=req.headers.get("content-length");
 if(length!==null&&(!/^\d+$/.test(length)||Number(length)>limit))return reply(413,{ok:false,error:"file_too_large"});
 if(!req.body)return reply(400,{ok:false,error:"missing_file"});
 const reader=req.body.getReader();const bytes=new Uint8Array(limit);let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;if(size+value.length>limit){await reader.cancel();return reply(413,{ok:false,error:"file_too_large"});}bytes.set(value,size);size+=value.length;}}catch{return reply(400,{ok:false,error:"read_failed"});}finally{reader.releaseLock();}
 try{const result=await storeUpload(db,Number(member.data.id),metadata,bytes.subarray(0,size),mime);return reply(201,{ok:true,...result});}catch{return reply(422,{ok:false,error:"upload_not_completed"});}
}
