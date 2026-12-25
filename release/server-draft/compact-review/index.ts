import {notifyReview} from "./review-notification.mjs";
import {createClient} from "npm:@supabase/supabase-js@2.49.4";
import {verifyTelegramIdentity} from "./telegram-auth.ts";
Deno.serve(async req=>{
const headers={"Access-Control-Allow-Origin":"https://denys877.github.io","Access-Control-Allow-Headers":"authorization,apikey,content-type,x-telegram-init-data,x-lw-session","Access-Control-Allow-Methods":"POST,OPTIONS","Cache-Control":"no-store"};
const reply=(status:number,data:object)=>Response.json(data,{status,headers});
if(req.headers.get("origin")&&req.headers.get("origin")!=="https://denys877.github.io")return reply(403,{ok:false});
if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
if(req.method!=="POST")return reply(405,{ok:false});
try{let uid;try{uid=await verifyTelegramIdentity(req.headers.get("x-telegram-init-data")??"",Deno.env.get("TELEGRAM_BOT_TOKEN")!);}catch{return reply(401,{ok:false});}
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const m=await db.from("Members").select("id,rank").eq("telegram_id",uid).eq("is_active",true).single();if(m.error)return reply(403,{ok:false});
const st=req.headers.get("x-lw-session")??"";const sh=/^[a-f0-9]{64}$/.test(st)?Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(st))),x=>x.toString(16).padStart(2,"0")).join(""):"";const sg=await db.rpc("multi_session_check",{p_account:uid,p_hash:sh,p_voice:false});if(sg.error)return reply(503,{ok:false});if(!sg.data)return reply(401,{ok:false,error:"session_required"});

const cfg=await db.from("mlbb_review_config").select("officer_id,secretary_id").eq("id",1).single();if(cfg.error)return reply(503,{ok:false});
const alpha=m.data.rank==="ALPHA";if(!alpha&&!(m.data.rank==="OFFICER"&&[cfg.data.officer_id,cfg.data.secretary_id].some(id=>id!==null&&String(id)===String(m.data.id))))return reply(403,{ok:false});
const gate=await db.rpc("mini_security_gate",{p_member_id:m.data.id});if(gate.error||typeof gate.data!=="number"||gate.data>60)return reply(429,{ok:false});
const lock=await db.from("fortress_state").select("locked").eq("id",1).single();if(lock.error||lock.data.locked!==false)return reply(423,{ok:false});
if(!alpha){const block=await db.from("fortress_blocks").select("until_at").eq("member_id",m.data.id).gt("until_at",new Date().toISOString()).limit(1);if(block.error||block.data.length)return reply(403,{ok:false});}
const raw=await req.text();if(raw.length>16000)return reply(400,{ok:false});const body=JSON.parse(raw);
if(body.action==="list"){
const authors=await db.from("Members").select("id,name,rank").eq("is_active",true).neq("id",m.data.id);if(authors.error)return reply(503,{ok:false});
const eligible=authors.data;if(!eligible.length)return reply(200,{ok:true,items:[]});
let q=db.from("mlbb_compact_report").select("id,member_id,created_at,wins,mvp,verified_rows,evidence_path,officer_id").eq("status","pending").in("member_id",eligible.map(a=>a.id));

const batches=await q.order("created_at").limit(20);if(batches.error)return reply(503,{ok:false});
const items=await Promise.all(batches.data.map(async b=>{const signed=await db.storage.from("mlbb-evidence").createSignedUrl(b.evidence_path,120);return {id:b.id,author:eligible.find(a=>String(a.id)===String(b.member_id))?.name,created_at:b.created_at,wins:b.wins,mvp:b.mvp,rows:b.verified_rows,image:signed.error?null:signed.data.signedUrl};}));return reply(200,{ok:true,items});}
if(body.action==="review"&&typeof body.approve==="boolean"&&typeof body.id==="string"&&/^[0-9a-f-]{36}$/i.test(body.id)){if(body.approve&&(!Number.isSafeInteger(body.points)||body.points<0||body.points>500))return reply(400,{ok:false,error:"invalid_points"});const result=await db.rpc("mlbb_compact_manual_review",{p_id:body.id,p_actor:m.data.id,p_approve:body.approve,p_points:body.approve?body.points:null});if(result.error)return reply(409,{ok:false,error:"review_failed"});
await notifyReview(db,"mlbb_compact_report",body.id,result.data,Deno.env.get("TELEGRAM_BOT_TOKEN"));
return reply(200,{ok:true,result:result.data});}
return reply(400,{ok:false});
}catch{return reply(400,{ok:false});}
});