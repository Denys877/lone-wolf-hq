import type {SupabaseClient} from "npm:@supabase/supabase-js@2.49.4";
import {verifyTelegramIdentity} from "./telegram-auth.ts";
import {canReview} from "./review-policy.ts";
const reply=(status:number,data:unknown)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function handleReview(req:Request,db:SupabaseClient,token:string):Promise<Response>{
 if(req.method!=="POST")return reply(405,{ok:false});
 let user:number;
 try{user=await verifyTelegramIdentity(req.headers.get("x-telegram-init-data")??"",token);}catch{return reply(401,{ok:false});}
 const {data:actor,error:ae}=await db.from("Members").select("id,rank,is_active").eq("telegram_id",user).eq("is_active",true).maybeSingle();
 if(ae)return reply(503,{ok:false});
 if(!actor||!["ALPHA","OFFICER"].includes(actor.rank))return reply(403,{ok:false});
 const {data:gate,error:ge}=await db.from("mlbb_rollout_control").select("mode").eq("id",1).single();
 if(ge||!gate||!["alpha_only","enabled"].includes(gate.mode))return reply(503,{ok:false});
 const {data:rate,error:re}=await db.rpc("mini_security_gate",{p_member_id:actor.id});
 if(re||typeof rate!=="number")return reply(503,{ok:false});
 if(rate>60)return reply(429,{ok:false});
 const {data:fort,error:fe}=await db.from("fortress_state").select("locked").eq("id",1).single();
 if(fe||fort?.locked!==false)return reply(423,{ok:false});
 if(actor.rank!=="ALPHA"){
 const {data:blocks,error:be}=await db.from("fortress_blocks").select("member_id").eq("member_id",actor.id).gt("until_at",new Date().toISOString()).limit(1);
 if(be)return reply(503,{ok:false});
 if(blocks?.length)return reply(403,{ok:false});
 }
 const {data:config,error:ce}=await db.from("mlbb_review_config").select("officer_id").eq("id",1).single();
 if(ce||!config)return reply(503,{ok:false});
 const action=req.headers.get("x-review-action");
 const id=req.headers.get("x-match-id")??"";
 if(!["approve","reject","evidence","list"].includes(action??""))return reply(400,{ok:false});
 if(action!=="list"&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return reply(400,{ok:false});
 let q=db.from("mlbb_battles").select("id,member_id,battle_id,hero,kills,deaths,assists,win,mvp,created_at").eq("status","pending").neq("member_id",actor.id);
 if(action!=="list")q=q.eq("id",id);
 const {data:rows,error:qe}=await q.order("created_at").limit(100);
 if(qe)return reply(503,{ok:false});
 const ids=[...new Set((rows??[]).map(r=>r.member_id))];
 if(!ids.length)return action==="list"?reply(200,{ok:true,matches:[]}):reply(404,{ok:false});
 const {data:members,error:me}=await db.from("Members").select("id,name,rank,is_active").in("id",ids);
 if(me)return reply(503,{ok:false});
 const allowed=(rows??[]).flatMap(r=>{const m=members?.find(x=>x.id===r.member_id);return m&&canReview(actor,m,config.officer_id)&&(gate.mode==="enabled"||actor.rank==="ALPHA"||m.rank==="ALPHA")?[{...r,name:m.name}]:[];});
 if(action==="list")return reply(200,{ok:true,matches:allowed});
 if(!allowed.length)return reply(403,{ok:false});
 if(action==="evidence"){
 const {data:object,error:oe}=await db.rpc("mlbb_review_evidence_path",{p_actor:actor.id,p_match:id});
 if(oe||typeof object!=="string"||!new RegExp("^"+allowed[0].member_id+"/[0-9a-f-]{36}$").test(object))return reply(404,{ok:false});
 const {data:file,error:se}=await db.storage.from("mlbb-evidence").download(object);
 if(se||!file||file.size<12||file.size>5242880)return reply(404,{ok:false});
 if(!["image/png","image/jpeg","image/webp"].includes(file.type))return reply(415,{ok:false});
 return new Response(file,{headers:{"Content-Type":file.type,"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
 }
 const {data,error}=await db.rpc("mlbb_review_match",{p_actor:actor.id,p_match:id,p_decision:action==="approve"?"approved":"rejected"});
 if(error)return reply(409,{ok:false,error:"review_denied"});
 return reply(200,{ok:true,result:data});
}
