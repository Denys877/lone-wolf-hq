// One in-memory window per game entry. Share only reads that are currently
// in flight. No response cache, credential persistence or automatic retries.
const reads=new Set(["snapshot/read","snapshot/read-v2","character/read","wallet/read","inventory/list","shop/catalog","quests/list","chronicle/list"]);
export function createRequestWindow({fetchImpl,now}){
 let until=0;
 const pending=new Map();
 function seconds(){return Math.max(0,Math.ceil((until-now())/1000));}
 async function request(url,options){
  const route=url.slice(url.lastIndexOf("/v1/")+4);
  const read=reads.has(route)&&(options.method??"POST")==="POST"&&typeof options.body==="string";
  if(!read)pending.clear();
  if(route!=="session/logout"&&seconds()>0){
   return Response.json({error:"rate_limited"},{status:429,headers:{"Retry-After":String(seconds())}});
  }
  // Different identities, pages, endpoints and transport settings must not
  // share a receipt. Keep the key only for the lifetime of the request.
  const key=read?JSON.stringify([url,options.method,options.body,
   [...new Headers(options.headers)],options.credentials,options.cache,options.redirect,options.mode]):null;
  const prior=read?pending.get(key):null;
  if(prior)return (await prior).clone();
  const task=Promise.resolve(fetchImpl(url,options));
  if(read)pending.set(key,task);
  try{
   const response=await task;
   if(response.status===429){
    const value=response.headers?.get?.("Retry-After");
    const delay=/^[1-9]\d{0,3}$/.test(value)?Number(value):60;
    until=Math.max(until,now()+delay*1000);
   }
   return response;
  }finally{
   if(!read)pending.clear();
   else if(pending.get(key)===task)pending.delete(key);
  }
 }
 return {request,seconds};
}
