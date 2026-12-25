declare const EdgeRuntime: {waitUntil(promise: Promise<unknown>): void};
import {notifyPending} from "./pending-notification.mjs";
import {createClient} from "npm:@supabase/supabase-js@2.49.4";
import {verifyTelegramIdentity} from "./telegram-auth.ts";
import {validateWithMagick} from "./magick-decoder.ts";
import {readCompactEvidence} from "./read-evidence.mjs";
Deno.serve(async req=>{
const origin=req.headers.get("origin");const h={"Access-Control-Allow-Origin":"https://denys877.github.io","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-telegram-init-data, x-match-data, x-lw-session","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store"};
const reply=(status:number,data:object)=>Response.json(data,{status,headers:h});
if(origin&&origin!=="https://denys877.github.io")return reply(403,{ok:false});
if(req.method==="OPTIONS")return new Response(null,{status:204,headers:h});
if(req.method!=="POST")return reply(405,{ok:false});
let stage="auth";
try{
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
let uid:number;try{uid=await verifyTelegramIdentity(req.headers.get("x-telegram-init-data")??"",Deno.env.get("TELEGRAM_BOT_TOKEN")!);}catch{return reply(401,{ok:false,error:"telegram_auth"});}
const m=await db.from("Members").select("id,rank").eq("telegram_id",uid).eq("is_active",true).single();if(m.error)return reply(403,{ok:false});
 stage="session";
 const sessionToken=req.headers.get("x-lw-session")??"";
 const sessionHash=/^[a-f0-9]{64}$/.test(sessionToken)?Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(sessionToken))),x=>x.toString(16).padStart(2,"0")).join(""):null;
 const sessionGuard=await db.rpc("multi_session_check",{p_account:uid,p_hash:sessionHash,p_voice:false});
 if(sessionGuard.error)return reply(503,{ok:false,error:"session_unavailable"});
 if(!sessionGuard.data)return reply(401,{ok:false,error:"session_required"});

stage="gate";
const c=await db.from("mlbb_history_rollout_control").select("mode").eq("id",1).single();if(c.error||!(c.data.mode==="enabled"||(c.data.mode==="alpha_only"&&m.data.rank==="ALPHA")))return reply(403,{ok:false,error:"disabled"});
const gate=await db.rpc("mini_security_gate",{p_member_id:m.data.id});if(gate.error||typeof gate.data!=="number"||gate.data>60)return reply(429,{ok:false});
const lock=await db.from("fortress_state").select("locked").eq("id",1).single();if(lock.error||lock.data.locked!==false)return reply(423,{ok:false});
if(m.data.rank!=="ALPHA"){const block=await db.from("fortress_blocks").select("member_id").eq("member_id",m.data.id).gt("until_at",new Date().toISOString()).limit(1);if(block.error||block.data.length)return reply(403,{ok:false});}
const raw=req.headers.get("x-match-data")??"";if(raw.length>12000)return reply(400,{ok:false});const report=JSON.parse(decodeURIComponent(raw));if(!report||!Number.isInteger(report.wins)||!Number.isInteger(report.mvp)||report.wins<0||report.wins>5||report.mvp<0||report.mvp>5)return reply(400,{ok:false});
const mime=req.headers.get("content-type")??"";if(!["image/png","image/jpeg","image/webp"].includes(mime)||!req.body)return reply(415,{ok:false});
stage="read";
let bytes:Uint8Array;try{bytes=await readCompactEvidence(req.body);}catch(e){const code=e instanceof Error?e.message:"upload_timeout";console.warn("compact upload read failed",code==="invalid_size"?"size":"timeout");return reply(code==="invalid_size"?413:408,{ok:false,error:code==="invalid_size"?"invalid_size":"upload_timeout"});}
stage="decode";try{await validateWithMagick(bytes,mime);}catch{console.warn("compact upload image validation failed");return reply(422,{ok:false,error:"invalid_image"});}
stage="dedupe";
const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");
const path="compact/"+m.data.id+"/"+hash;
const old=await db.from("mlbb_history_batch").select("id").eq("member_id",m.data.id).eq("evidence_sha256",hash).maybeSingle();if(old.error)return reply(503,{ok:false});if(old.data)return reply(409,{ok:false,error:"already_submitted"});
const existing=await db.from("mlbb_compact_report").select("id,status").eq("member_id",m.data.id).eq("evidence_sha256",hash).maybeSingle();if(existing.error)return reply(503,{ok:false});if(existing.data)return reply(200,{ok:true,...existing.data});
stage="storage";
const up=await db.storage.from("mlbb-evidence").upload(path,bytes,{contentType:mime,upsert:false});if(up.error)return reply(409,{ok:false,error:"storage_failed"});
stage="register";
const result=await db.from("mlbb_compact_report").insert({member_id:m.data.id,evidence_sha256:hash,evidence_path:path,wins:report.wins,mvp:report.mvp}).select("id,status").single();if(result.error){await db.storage.from("mlbb-evidence").remove([path]);return reply(422,{ok:false,error:"registration_failed"});}
try{EdgeRuntime.waitUntil(notifyPending(db,Deno.env.get("TELEGRAM_BOT_TOKEN")!,"compact",m.data.id,result.data.id).catch(()=>console.warn("MLBB review notice failed")));}catch{console.warn("MLBB review notice scheduling failed");}
return reply(201,{ok:true,...result.data});
}catch{console.warn("compact upload failed at",stage);return reply(422,{ok:false,error:"invalid_request"});}
});