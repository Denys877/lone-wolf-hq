// The stones and logs under the camp fire. A bought pit is for ever and only a
// look: no strength, loot, speed or reward depends on it. Shared by the server
// (prices, purchases) and the page. art is where a pit lies on the 1024 x 1536
// painting; the common pit is part of the painting itself.
const pit=(crystals,art=null)=>Object.freeze({crystals,art:art&&Object.freeze(art)});
export const PITS=Object.freeze({common:pit(0),elders:pit(3,[412,900,688,1128]),moon:pit(5,[412,920,688,1128])});
// The flame stands a little higher on the thick logs of a bought pit.
export const RAISE=16;
const known=id=>typeof id==="string"&&Object.hasOwn(PITS,id);
// saved: {own:[bought ids], on: id}
export function pitView(saved){
 const own=["common",...Object.keys(PITS).filter(id=>id!=="common"&&saved?.own?.includes(id))];
 return {own,on:own.includes(saved?.on)?saved.on:"common"};
}
// arg: bmoon = buy, smoon = set. Setting is always free.
export function pitChoice(saved,arg){
 const {own,on}=pitView(saved),id=arg.slice(1);
 if(!known(id))return null;
 if(arg[0]==="b"&&!own.includes(id))return {gift:{},cost:{crystals:PITS[id].crystals},result:{pit:"bought",id},saved:{own:[...own.slice(1),id],on}};
 if(arg[0]==="s"&&own.includes(id)&&on!==id)return {gift:{},result:{pit:"set",id},saved:{own:own.slice(1),on:id}};
 return null;
}
export const isPitView=v=>v!==null&&typeof v==="object"&&Array.isArray(v.own)&&v.own[0]==="common"&&v.own.every(known)&&new Set(v.own).size===v.own.length&&v.own.includes(v.on);
export const isPitResult=r=>["bought","set"].includes(r.pit)&&known(r.id);
