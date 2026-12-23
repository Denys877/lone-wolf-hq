import {apiBase} from "./api-base.mjs";
// Proposed alpha contract; server route must be implemented and verified before wiring UI.
export function createTrainingClient({apiOrigin,getCredentials,fetchImpl=fetch}){
 const base=apiBase(apiOrigin);
 if(typeof getCredentials!=="function"||typeof fetchImpl!=="function")throw Error("invalid_configuration");
 return Object.freeze({async train(requestId){
 if(typeof requestId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(requestId))throw Error("invalid_request");
 const c=await getCredentials();
 if(c?.provider!=="telegram_session"||typeof c.proof!=="string"||!c.proof||c.proof.length>16384)throw Error("authentication_required");
 let r;try{r=await fetchImpl(base+"/v1/training/resolve",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({proof:c.proof,requestId}),credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});}catch{throw Error("service_unavailable");}
 if(r.status===401)throw Error("authentication_required");
 if(r.status===429)throw Error("rate_limited");
 if(r.status===409){let body;try{body=await r.json();}catch{}if(body?.error==="insufficient_energy")throw Error("insufficient_energy");}
 if(!r.ok)throw Error("service_unavailable");
 let d;try{d=(await r.json())?.training;}catch{throw Error("invalid_response");}
 if(!d||!Number.isSafeInteger(d.xp)||d.xp<0||!Number.isSafeInteger(d.level)||d.level<1||d.level>100||!Number.isSafeInteger(d.energy)||d.energy<0)throw Error("invalid_response");
 return Object.freeze({xp:d.xp,level:d.level,energy:d.energy});
 }});
}
