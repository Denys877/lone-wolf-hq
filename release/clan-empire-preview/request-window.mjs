// One in-memory window per game entry. Share only reads that are currently
// in flight. No response cache, credential persistence or automatic retries.
const reads=new Set(["character/read","wallet/read","inventory/list","shop/catalog","quests/list"]);
export function createRequestWindow({fetchImpl,now}){
 let until=0;
 const pending=new Map();
 function seconds(){return Math.max(0,Math.ceil((until-now())/1000));}
 async function request(url,options){
  const route=url.slice(url.lastIndexOf("/v1/")+4);
  const read=reads.has(route);
  if(!read)pending.clear();
  if(route!=="session/logout"&&seconds()>0){
   return Response.json({error:"rate_limited"},{status:429,headers:{"Retry-After":String(seconds())}});
  }
  const prior=pending.get(route);
  if(read&&prior&&prior.body===options.body)return (await prior.task).clone();
  const task=Promise.resolve(fetchImpl(url,options));
  if(read)pending.set(route,{body:options.body,task});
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
   else if(pending.get(route)?.task===task)pending.delete(route);
  }
 }
 return {request,seconds};
}
