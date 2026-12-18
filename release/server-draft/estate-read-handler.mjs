// Read-only endpoint. All identity and authorization decisions are server-side.
const origin="https://denys877.github.io";
const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-telegram-init-data, x-lw-session","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
const reply=(status,data)=>Response.json(data,{status,headers});
export async function handleEstateRead(req,deps){
 if(req.headers.has("origin")&&req.headers.get("origin")!==origin)return reply(403,{ok:false});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply(405,{ok:false});
 if(new URL(req.url).search||req.body!==null)return reply(400,{ok:false});
 let uid;
 try{uid=await deps.verifyIdentity(req.headers.get("x-telegram-init-data")||"");}catch{return reply(401,{ok:false});}
 if(!Number.isSafeInteger(uid)||uid<=0)return reply(401,{ok:false});
 const token=req.headers.get("x-lw-session")||"";
 if(!/^[a-f0-9]{64}$/.test(token))return reply(401,{ok:false,error:"session_required"});
 try{
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token))),x=>x.toString(16).padStart(2,"0")).join("");
  if(await deps.checkSession(uid,hash)!==true)return reply(401,{ok:false,error:"session_required"});
  const member=await deps.lookupMember(uid);
  if(!member||member.is_active!==true||!Number.isSafeInteger(member.id)||member.id<=0)return reply(403,{ok:false});
  const access=await deps.checkAccess(member);
  if(access!==200)return reply([403,423,429].includes(access)?access:503,{ok:false});
  const snapshot=await deps.readSnapshot(member.id);
  if(!snapshot||!Number.isSafeInteger(snapshot.fang_balance)||snapshot.fang_balance<0||!snapshot.levels||!Array.isArray(snapshot.costs))return reply(503,{ok:false});
  return reply(200,{ok:true,snapshot});
 }catch{return reply(503,{ok:false});}
}
