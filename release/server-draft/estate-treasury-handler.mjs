import {authorizeEstate,reply} from "./estate-read-handler.mjs";
const origin="https://denys877.github.io";
const buildings=new Set(["alpha-throne","fang-barracks","hunters-den","pack-treasury","fang-forge","watchtower","wolf-supplies","brotherhood-hall"]);
const conflict=new Set(["insufficient_fangs","insufficient_treasury","event_conflict","stale_level","price_changed","price_unconfigured","treasury_disabled"]);
const positive=n=>Number.isInteger(n)&&n>0&&n<=2147483647;
export async function handleEstateTreasury(req,deps){
 if(req.headers.has("origin")&&req.headers.get("origin")!==origin)return reply(403,{ok:false});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:reply(200,{}).headers});
 if(req.method!=="POST")return reply(405,{ok:false});
 if(new URL(req.url).search||!req.headers.get("content-type")?.startsWith("application/json"))return reply(400,{ok:false});
 const auth=await authorizeEstate(req,deps);
 if(auth.status!==200)return reply(auth.status,{ok:false});
 let input;
 try{
  const reader=req.body?.getReader();if(!reader)throw Error();
  const decoder=new TextDecoder("utf-8",{fatal:true});let raw="",size=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1024){void reader.cancel();throw Error();}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}finally{reader.releaseLock();}
  input=JSON.parse(raw);
 }catch{return reply(400,{ok:false});}
 if(!input||typeof input.event!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(input.event))return reply(400,{ok:false});
 const keys=Object.keys(input).sort().join(",");
 try{
  if(input.action==="contribute"){
   if(keys!=="action,amount,event"||!positive(input.amount))return reply(400,{ok:false});
   const applied=await deps.contribute(auth.member.id,input);
   if(typeof applied!=="boolean")return reply(503,{ok:false});
   return reply(200,{ok:true,applied});
  }
  if(input.action==="upgrade"){
   if(keys!=="action,building,cost,event,level"||!buildings.has(input.building)||!Number.isInteger(input.level)||input.level<1||input.level>4||!positive(input.cost))return reply(400,{ok:false});
   if(auth.member.rank!=="ALPHA")return reply(403,{ok:false});
   const level=await deps.upgrade(auth.member.id,input);
   if(level!==input.level+1)return reply(503,{ok:false});
   return reply(200,{ok:true,level});
  }
  return reply(400,{ok:false});
 }catch(e){const code=e?.message;if(code==="treasury_denied")return reply(403,{ok:false});if(code==="locked")return reply(423,{ok:false});if(conflict.has(code))return reply(409,{ok:false,error:code});return reply(503,{ok:false});}
}
