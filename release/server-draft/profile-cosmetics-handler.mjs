import {authorizeEstate,reply} from "./estate-read-handler.mjs";
const origin="https://denys877.github.io";
const items=new Map([["frame-bronze","frame"],["frame-silver","frame"],["frame-gold","frame"],["crest-moon","crest"],["crest-forest","crest"],["ornament-rune","ornament"]]);
const categories=new Set(["frame","crest","ornament"]);
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const conflicts=new Set(["insufficient_fangs","event_conflict","price_changed","already_owned","item_unavailable","not_owned","cosmetics_disabled"]);
export async function handleProfileCosmetics(req,deps){
 if(req.headers.has("origin")&&req.headers.get("origin")!==origin)return reply(403,{ok:false});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:reply(200,{}).headers});
 if(req.method!=="POST")return reply(405,{ok:false});
 if(new URL(req.url).search||req.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")return reply(400,{ok:false});
 const auth=await authorizeEstate(req,deps);if(auth.status!==200)return reply(auth.status,{ok:false});
 let input;
 try{
  const reader=req.body?.getReader();if(!reader)throw Error();
  const decoder=new TextDecoder("utf-8",{fatal:true});let raw="",size=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1024){void reader.cancel();throw Error();}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}finally{reader.releaseLock();}
  input=JSON.parse(raw);
 }catch{return reply(400,{ok:false});}
 if(!input||typeof input!=="object"||Array.isArray(input))return reply(400,{ok:false});
 const keys=Object.keys(input).sort().join(",");
 try{
  if(input.action==="buy"){
   if(keys!=="action,cost,event,item"||!items.has(input.item)||!Number.isInteger(input.cost)||input.cost<1||input.cost>2147483647||typeof input.event!=="string"||!uuid.test(input.event))return reply(400,{ok:false});
   const applied=await deps.buy(auth.member.id,input);
   return typeof applied==="boolean"?reply(200,{ok:true,applied}):reply(503,{ok:false});
  }
  if(input.action==="equip"){
   if(keys!=="action,category,item"||!categories.has(input.category)||(input.item!==null&&items.get(input.item)!==input.category))return reply(400,{ok:false});
   const applied=await deps.equip(auth.member.id,input);
   return applied===true?reply(200,{ok:true}):reply(503,{ok:false});
  }
  return reply(400,{ok:false});
 }catch(e){const code=e?.message;if(code==="cosmetic_denied")return reply(403,{ok:false});if(code==="locked")return reply(423,{ok:false});if(conflicts.has(code))return reply(409,{ok:false,error:code});return reply(503,{ok:false});}
}
