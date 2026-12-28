import {PATH_MAX,PATH_REST,SKILLS,pathPoints} from "../../../release/clan-empire-preview/path-world.mjs";
// The trails live inside the lair state: {s:{skill:level}, at: last reset}.
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
export function cleanPaths(p){
 if(p===undefined)return;
 if(!plain(p)||!plain(p.s)||!Number.isSafeInteger(p.at)||p.at<0||!Object.entries(p.s).every(([id,n])=>Object.hasOwn(SKILLS,id)&&Number.isInteger(n)&&n>=1&&n<=PATH_MAX))throw Error("invalid_lair_state");
}
const used=s=>Object.values(s.paths?.s??{}).reduce((a,b)=>a+b,0);
// Per cent the wolf gets from a skill.
export const talent=(s,id)=>(s?.paths?.s?.[id]??0)*SKILLS[id];
export const quicker=(s,id,ms)=>Math.round(ms*(100-talent(s,id))/100);
// The squad is led by the hero and by what the hero has learned.
export const leading=(s,bonus)=>({...bonus,attack:bonus.attack+talent(s,"fury"),carry:talent(s,"back")});
export function learn(s,id,to,level){
 const own=s.paths?.s?.[id]??0;
 return to!==own+1||to>PATH_MAX||used(s)>=pathPoints(level)?null:{...s,paths:{at:s.paths?.at??0,s:{...s.paths?.s,[id]:to}}};
}
export const forget=(s,now)=>!used(s)||s.paths.at&&now<s.paths.at+PATH_REST?null:{...s,paths:{at:now,s:{}}};
export const pathsView=(s,level)=>({points:pathPoints(level),used:used(s),resetAt:s.paths?.at?s.paths.at+PATH_REST:0,levels:Object.fromEntries(Object.keys(SKILLS).map(id=>[id,s.paths?.s?.[id]??0]))});
