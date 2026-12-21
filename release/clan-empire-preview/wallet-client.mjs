import {apiBase} from "./api-base.mjs";
export function createWalletClient({apiOrigin,getCredentials,fetchImpl=fetch}){
 const base=apiBase(apiOrigin);
 if(typeof getCredentials!=="function"||typeof fetchImpl!=="function")throw Error("invalid_configuration");
 return Object.freeze({async read(){
 const c=await getCredentials();
 if(c?.provider!=="telegram_session"||typeof c.proof!=="string"||!c.proof||c.proof.length>16384)throw Error("authentication_required");
 let r;try{r=await fetchImpl(base+"/v1/wallet/read",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({proof:c.proof}),credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});}catch{throw Error("service_unavailable");}
 if(r.status===401)throw Error("authentication_required");
 if(r.status===429)throw Error("rate_limited");
 if(!r.ok)throw Error("service_unavailable");
 let d;try{d=await r.json();}catch{throw Error("invalid_response");}
 const w=d?.wallet;
 if(!w||!["gold","crystals"].every(k=>Number.isSafeInteger(w[k])&&w[k]>=0))throw Error("invalid_response");
 return Object.freeze({gold:w.gold,crystals:w.crystals});
 }});
}
