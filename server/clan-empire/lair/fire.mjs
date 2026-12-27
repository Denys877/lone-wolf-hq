import {createHash} from "node:crypto";
import {MEMORIES,VOICES,VOICE_LIMIT} from "../../../release/clan-empire-preview/fire-world.mjs";
import {cleanLair,settleLair} from "./rules.mjs";
// The memories of a wolf and the voices of its clan. The database wrote them
// down when they happened; here they are only read, and nothing is rewarded.
export const FIRE_SQL="select clan_empire.read_fire_v1($1::text,$2::text) as fire";
const list=v=>{if(!Array.isArray(v))throw Error("invalid_database_response");return v;};
export function firePage(raw){
 const {now}=raw,rows=list(raw.memories),before=rows.some(r=>r.kind==="before"),known=new Map(rows.filter(r=>MEMORIES.includes(r.kind)).map(r=>[r.kind,{kind:r.kind,detail:String(r.detail),at:r.at,first:!before||!["raid","world"].includes(r.kind)}]));
 // Older deeds are certain from the lair itself, but their day is not.
 let saved=null;
 try{saved=cleanLair(raw.lair);}catch{console.error("LAIR_STATE_INVALID");}
 if(saved){
  const den=saved.levels.den,ready=settleLair(saved,now).levels.den,leaders=Object.keys(saved.army?.leaders??{});
  if(!known.has("den")&&ready>1)known.set("den",{kind:"den",detail:den>1?"":String(ready),at:den>1?null:saved.build.end,first:true});
  if(!known.has("leader")&&leaders.length)known.set("leader",{kind:"leader",detail:leaders.length===1?leaders[0]:"",at:null,first:true});
 }
 const clan=typeof raw.clan==="string"?raw.clan:null;
 return {memories:[...known.values()].sort((a,b)=>(a.at??0)-(b.at??0)||MEMORIES.indexOf(a.kind)-MEMORIES.indexOf(b.kind)),clan,
  voices:clan===null?[]:list(raw.voices).filter(v=>VOICES.includes(v.kind)).map(v=>({name:String(v.name),kind:v.kind,detail:String(v.detail),at:v.at})).slice(0,VOICE_LIMIT)};
}
export function createFireService({verifySession,query}){
 if(typeof verifySession!=="function"||typeof query!=="function")throw Error("invalid_configuration");
 return async({proof})=>{
  const identity=await verifySession(proof);
  if(identity?.provider!=="telegram"||typeof identity.subject!=="string")throw Error("invalid_credentials");
  const result=await query(FIRE_SQL,[createHash("sha256").update(proof).digest("hex"),identity.subject]);
  if(result?.rows?.length!==1)throw Error("invalid_database_response");
  if(result.rows[0].fire===null)throw Error("invalid_credentials");
  return firePage(result.rows[0].fire);
 };
}
