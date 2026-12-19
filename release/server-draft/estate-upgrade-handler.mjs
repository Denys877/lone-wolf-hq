import {authorizeEstate,reply} from "./estate-read-handler.mjs";
const origin="https://denys877.github.io";
const buildings=new Set(["alpha-throne","fang-barracks","hunters-den","pack-treasury","fang-forge","watchtower","wolf-supplies","brotherhood-hall"]);
const errors=new Set(["stale_level","price_changed","price_unconfigured","insufficient_fangs","event_conflict"]);
export async function handleEstateUpgrade(req,deps){
 if(req.headers.has("origin")&&req.headers.get("origin")!==origin)return reply(403,{ok:false});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:reply(200,{}).headers});
 if(req.method!=="POST")return reply(405,{ok:false});
 if(new URL(req.url).search||!req.headers.get("content-type")?.startsWith("application/json"))return reply(400,{ok:false});
 const auth=await authorizeEstate(req,deps);
 if(auth.status!==200)return reply(auth.status,{ok:false});
 if(auth.member.rank!=="ALPHA")return reply(403,{ok:false});
 let input;
 try{
  const reader=req.body?.getReader();if(!reader)throw Error();
  const decoder=new TextDecoder("utf-8",{fatal:true});let raw="",size=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2048){void reader.cancel();throw Error();}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}finally{reader.releaseLock();}
  input=JSON.parse(raw);
 }catch{return reply(400,{ok:false});}
 if(!input||Object.keys(input).sort().join(",")!=="building,cost,event,level"||!buildings.has(input.building)||!Number.isInteger(input.level)||input.level<1||input.level>4||!Number.isInteger(input.cost)||input.cost<1||input.cost>2147483647||typeof input.event!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(input.event))return reply(400,{ok:false});
 try{
  const result=await deps.upgrade(auth.member.id,input);
  if(result!==input.level+1)return reply(503,{ok:false});
  return reply(200,{ok:true,level:result});
 }catch(e){const code=e?.message;if(code==="upgrade_denied")return reply(403,{ok:false});if(errors.has(code))return reply(409,{ok:false,error:code});return reply(503,{ok:false});}
}
