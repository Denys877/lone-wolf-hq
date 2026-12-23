import {apiBase} from "./api-base.mjs";
// In-memory only. No raw initData or bearer in storage, URL or logs.
const tokenPattern=/^[A-Za-z0-9_-]{43}$/;
export function createTelegramSessionClient({apiOrigin,getTelegramProof,fetchImpl=fetch,now=Date.now}){
 const base=apiBase(apiOrigin);
 if(typeof getTelegramProof!=="function"||typeof fetchImpl!=="function")throw Error("invalid_configuration");
 let current=null,pending=null,generation=0;
 const used=new Set();
 async function request(action,proof){
  let r;try{r=await fetchImpl(base+"/v1/session/"+action,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({proof}),credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});}catch{throw Error("service_unavailable");}
  if(r.status===401||r.status===409)throw Error("authentication_required");
  if(r.status===429)throw Error("rate_limited");
  if(!r.ok)throw Error("service_unavailable");
  try{return await r.json();}catch{throw Error("invalid_response");}
 }
 function getCredentials(){
  if(!current||current.expiresAt<=now()){current=null;return null;}
  return {provider:"telegram_session",proof:current.token};
 }
 async function login(){
  if(getCredentials())return;
  if(pending)return pending;
  const g=generation;
  const task=(async()=>{
   const proof=await getTelegramProof();
   if(g!==generation)throw Error("authentication_required");
   if(typeof proof!=="string"||!proof||proof.length>16384)throw Error("authentication_required");
   const key=new URLSearchParams(proof).get("hash");
   if(!/^[a-f0-9]{64}$/.test(key??"")||used.has(key))throw Error("authentication_required");
   // Do not automatically retry even if the response is lost.
   used.add(key);
   let data;
   try{data=await request("login",proof);}
   catch(e){
    // The private API returns 429 before parsing or accepting the proof.
    // Permit a later explicit login only after this definite rejection.
    // Network failures, other responses and cancelled sessions stay single-use.
    if(g===generation&&e?.message==="rate_limited")used.delete(key);
    throw e;
   }
   const session=data?.session;
   const expiresAt=Date.parse(session?.expiresAt);
   if(!tokenPattern.test(session?.token??"")||!Number.isFinite(expiresAt)||expiresAt<=now())throw Error("invalid_response");
   if(g!==generation){try{await request("logout",session.token);}catch{}throw Error("authentication_required");}
   current={token:session.token,expiresAt,stamp:Symbol("session")};
  })();
  pending=task;
  try{await task;}finally{if(pending===task)pending=null;}
 }
 async function logout(){
  generation++;const old=current;current=null;pending=null;
  if(old){const result=await request("logout",old.token);if(result?.ok!==true)throw Error("invalid_response");}
 }
 // A late 401 must never clear a replacement token.
 function invalidate(proof){if(current&&current.token===proof)current=null;}
 // Opaque per-login identity; never exposes the token to view controllers.
 function getSessionStamp(){return getCredentials()?current.stamp:null;}
 return Object.freeze({login,getCredentials,getSessionStamp,logout,invalidate});
}
