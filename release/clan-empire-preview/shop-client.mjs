import {apiBase} from "./api-base.mjs";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const template=/^(helmet|armor|weapon|gloves|shield|boots|amulet|ring|artifact)_(common|uncommon|rare|epic|legendary)$/;
const integer=(n,min=0)=>Number.isSafeInteger(n)&&n>=min;
export function parseShopCatalog(rows){
 if(!Array.isArray(rows)||rows.length!==45)throw Error("invalid_response");
 const seen=new Set();
 return Object.freeze(rows.map(r=>{
 if(!r||typeof r.templateId!=="string"||!template.test(r.templateId)||seen.has(r.templateId)||!integer(r.minLevel,1)||r.minLevel>100||!integer(r.gold,1))throw Error("invalid_response");
 seen.add(r.templateId);return Object.freeze({templateId:r.templateId,minLevel:r.minLevel,gold:r.gold,...(integer(r.saleGold,1)&&r.saleGold<=Math.floor(r.gold/4)?{saleGold:r.saleGold}:{})});
 }));
}
export function createShopClient({apiOrigin,getCredentials,fetchImpl=fetch}){
 const base=apiBase(apiOrigin);
 if(typeof getCredentials!=="function"||typeof fetchImpl!=="function")throw Error("invalid_configuration");
 async function request(action,body){
 const c=await getCredentials();
 if(c?.provider!=="telegram_session"||typeof c.proof!=="string"||!c.proof||c.proof.length>16384)throw Error("authentication_required");
 let r;try{r=await fetchImpl(base+"/v1/shop/"+action,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({proof:c.proof,...body}),credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});}catch{throw Error("service_unavailable");}
 if(r.status===401)throw Error("authentication_required");
 if(r.status===429)throw Error("rate_limited");
 if(r.status===409){let error;try{error=(await r.json())?.error;}catch{}if(["insufficient_gold","bag_full","item_unavailable"].includes(error))throw Error("purchase_rejected");throw Error("purchase_conflict");}
 if(!r.ok)throw Error("service_unavailable");
 let d;try{d=await r.json();}catch{throw Error("invalid_response");}
 if(action==="catalog")return parseShopCatalog(d?.catalog);
 const p=d?.purchase;
 if(!p||typeof p.itemId!=="string"||!uuid.test(p.itemId)||!integer(p.goldPaid,1)||!integer(p.goldAfter))throw Error("invalid_response");
 return Object.freeze({itemId:p.itemId,goldPaid:p.goldPaid,goldAfter:p.goldAfter});
 }
 return Object.freeze({catalog:()=>request("catalog",{}),purchase(templateId,requestId){
 if(typeof templateId!=="string"||!template.test(templateId)||typeof requestId!=="string"||!uuid.test(requestId))throw Error("invalid_request");
 // Caller owns requestId and must reuse it after ambiguous failures.
 return request("purchase",{templateId,requestId:requestId.toLowerCase()});
 }});
}
