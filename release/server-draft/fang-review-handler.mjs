import {authorizeEstate,reply} from "./estate-read-handler.mjs";
const origin="https://denys877.github.io";
export async function handleFangReview(req,deps){
 if(req.headers.has("origin")&&req.headers.get("origin")!==origin)return reply(403,{ok:false});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:reply(200,{}).headers});
 if(req.method!=="POST")return reply(405,{ok:false});
 if(new URL(req.url).search||!req.headers.get("content-type")?.startsWith("application/json"))return reply(400,{ok:false});
 const auth=await authorizeEstate(req,deps);
 if(auth.status!==200)return reply(auth.status,{ok:false});
 if(!["ALPHA","OFFICER"].includes(auth.member.rank))return reply(403,{ok:false});
 let input;
 try{
  const reader=req.body?.getReader();if(!reader)throw Error();
  const decoder=new TextDecoder("utf-8",{fatal:true});let raw="",size=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1024){void reader.cancel();throw Error();}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}finally{reader.releaseLock();}
  input=JSON.parse(raw);
 }catch{return reply(400,{ok:false});}
 if(!input||Object.keys(input).sort().join(",")!=="kind,report,source"||!["single","compact"].includes(input.source)||!["unique","joint"].includes(input.kind)||typeof input.report!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.report))return reply(400,{ok:false});
 try{
  const awarded=await deps.confirmReward(auth.member.id,input);
  if(typeof awarded!=="boolean")return reply(503,{ok:false});
  return reply(200,{ok:true,awarded});
 }catch(e){
  if(["reward_denied","inactive_member"].includes(e?.message))return reply(403,{ok:false});
  if(e?.message==="locked")return reply(423,{ok:false});
  if(["ineligible_report","rewards_disabled"].includes(e?.message))return reply(409,{ok:false,error:e.message});
  return reply(503,{ok:false});
 }
}
