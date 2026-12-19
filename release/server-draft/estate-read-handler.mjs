// Read-only endpoint. All identity and authorization decisions are server-side.
const origin="https://denys877.github.io";
const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-telegram-init-data, x-lw-session","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
export const reply=(status,data)=>Response.json(data,{status,headers});
export async function authorizeEstate(req,deps){
 let uid;
 try{uid=await deps.verifyIdentity(req.headers.get("x-telegram-init-data")||"");}catch{return {status:401};}
 if(!Number.isSafeInteger(uid)||uid<=0)return {status:401};
 const token=req.headers.get("x-lw-session")||"";
 if(!/^[a-f0-9]{64}$/.test(token))return {status:401,error:"session_required"};
 try{
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token))),x=>x.toString(16).padStart(2,"0")).join("");
  if(await deps.checkSession(uid,hash)!==true)return {status:401,error:"session_required"};
  const member=await deps.lookupMember(uid);
  if(!member||member.is_active!==true||!Number.isSafeInteger(member.id)||member.id<=0)return {status:403};
  const access=await deps.checkAccess(member);
  if(access!==200)return {status:[403,423,429].includes(access)?access:503};
  return {status:200,member};
 }catch{return {status:503};}
}
// Some hosted gateways represent a zero-byte POST as an empty ReadableStream.
// Accept only zero bytes, never parse or buffer a client-supplied payload.
async function emptyReadBody(req){
 if(req.body===null)return true;
 const reader=req.body.getReader();
 try{
  for(let i=0;i<8;i++){
   const {done,value}=await reader.read();
   if(done)return true;
   if(value?.byteLength>0)return false;
  }
  return false;
 }catch{return false;}
 finally{void reader.cancel().catch(()=>{});reader.releaseLock();}
}
export async function handleEstateRead(req,deps){
 if(req.headers.has("origin")&&req.headers.get("origin")!==origin)return reply(403,{ok:false});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply(405,{ok:false});
 if(new URL(req.url).search||!await emptyReadBody(req))return reply(400,{ok:false});
 const auth=await authorizeEstate(req,deps);
 if(auth.status!==200)return reply(auth.status,{ok:false,...(auth.error?{error:auth.error}:{})});
 try{
  const member=auth.member;
  const snapshot=await deps.readSnapshot(member.id);
  if(!snapshot||!Number.isSafeInteger(snapshot.fang_balance)||snapshot.fang_balance<0||!snapshot.levels||!Array.isArray(snapshot.costs))return reply(503,{ok:false});
  const treasury=snapshot.treasury;
  if(treasury!==undefined&&(!treasury||typeof treasury.enabled!=="boolean"||(treasury.enabled&&(!Number.isSafeInteger(treasury.balance)||treasury.balance<0||!Number.isSafeInteger(treasury.contributed)||treasury.contributed<0))))return reply(503,{ok:false});
  return reply(200,{ok:true,snapshot:{...snapshot,can_upgrade:member.rank==="ALPHA"&&treasury?.enabled!==true,can_spend_treasury:member.rank==="ALPHA"&&treasury?.enabled===true}});
 }catch{return reply(503,{ok:false});}
}
