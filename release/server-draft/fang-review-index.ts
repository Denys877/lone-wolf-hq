// Deployment entrypoint for a NEW fang-review Edge Function. Not deployed.
import {createClient} from "npm:@supabase/supabase-js@2.49.4";
import {verifyTelegramIdentity} from "./telegram-auth.ts";
import {handleFangReview} from "./fang-review-handler.mjs";
const url=Deno.env.get("SUPABASE_URL");
const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const token=Deno.env.get("TELEGRAM_BOT_TOKEN");
if(!url||!key||!token)throw Error("missing configuration");
const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const checked=<T>(r:{data:T,error:unknown}):T=>{if(r.error)throw Error("database_unavailable");return r.data;};
Deno.serve(req=>handleFangReview(req,{
 verifyIdentity:(raw:string)=>verifyTelegramIdentity(raw,token),
 checkSession:async(uid:number,hash:string)=>checked(await db.rpc("multi_session_check",{p_account:uid,p_hash:hash,p_voice:false})),
 lookupMember:async(uid:number)=>checked(await db.from("Members").select("id,rank,is_active").eq("telegram_id",uid).eq("is_active",true).maybeSingle()),
 checkAccess:async(member:{id:number,rank:string})=>{
  const rate=checked(await db.rpc("mini_security_gate",{p_member_id:member.id}));
  if(typeof rate!=="number")return 503;
  if(rate>60)return 429;
  const lock=checked(await db.from("fortress_state").select("locked").eq("id",1).single());
  if(lock?.locked!==false)return 423;
  if(member.rank!=="ALPHA"){
   const blocks=checked(await db.from("fortress_blocks").select("member_id").eq("member_id",member.id).gt("until_at",new Date().toISOString()).limit(1));
   if(!Array.isArray(blocks)||blocks.length)return 403;
  }
  return 200;
 },
 queue:async(id:number)=>{
  const result=await db.rpc("lw_fang_queue_server",{p_actor:id});
  if(result.error)throw Error(result.error.message);
  return result.data;
 },
 confirmReward:async(id:number,input:{source:string,report:string,kind:string})=>{
  const result=await db.rpc("lw_fang_review_server",{p_actor:id,p_source:input.source,p_report:input.report,p_kind:input.kind});
  if(result.error)throw Error(result.error.message);
  return result.data;
 }
}));
