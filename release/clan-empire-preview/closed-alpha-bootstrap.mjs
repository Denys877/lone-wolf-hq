import {startIsolatedAlpha} from "./alpha-entry.mjs";
// Static assets never carry the bot token, allowlist or a fallback endpoint.
// The actual isolated server must deliberately provide a no-store config.
export async function bootClosedAlpha({doc,telegram,fetchImpl=fetch,start=startIsolatedAlpha}){
 const status=doc.getElementById("alpha-status"),loc=doc.location;
 try{
  if(loc?.protocol!=="https:"||loc.pathname!=="/clan-empire-test/"||loc.hostname==="supabase.co"||loc.hostname?.endsWith(".supabase.co"))throw Error("alpha_disabled");
  const proof=telegram?.initData;
  if(typeof proof!=="string"||!proof||proof.length>16384||!/^[a-f0-9]{64}$/.test(new URLSearchParams(proof).get("hash")??""))throw Error("telegram_required");
  if(typeof fetchImpl!=="function")throw Error("alpha_disabled");
  const response=await fetchImpl(loc.origin+"/clan-empire-test/config.json",{cache:"no-store",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(10000)});
  if(!response.ok||!response.headers.get("content-type")?.startsWith("application/json")||response.url!==loc.origin+"/clan-empire-test/config.json")throw Error("alpha_disabled");
  const config=await response.json();
  if(!config||typeof config!=="object"||Object.keys(config).length!==2||config.enabled!==true||config.apiOrigin!==loc.origin)throw Error("alpha_disabled");
  // Forward API calls only to this origin, never to an arbitrary host.
  const sameOriginFetch=(url,options)=>{
   if(typeof url!=="string"||new URL(url).origin!==loc.origin||!new URL(url).pathname.startsWith("/v1/"))throw Error("alpha_disabled");
   return fetchImpl(url,{...options,credentials:"omit",redirect:"error",cache:"no-store"});
  };
  telegram.ready?.();telegram.expand?.();
  const handle=await start({doc,enabled:true,apiOrigin:loc.origin,getTelegramProof:()=>proof,fetchImpl:sameOriginFetch});
  if(handle.getState().phase==="error")status.textContent="Доступ не подтверждён. Откройте игру заново из тестового бота.";
  return handle;
 }catch{
  status.textContent="Закрытая альфа недоступна. Откройте игру через тестового бота Telegram.";
  return null;
 }
}
if(typeof document!=="undefined")void bootClosedAlpha({doc:document,telegram:globalThis.Telegram?.WebApp});
