// One pending mutation per controller. Retry the same request ID after ambiguous failure.
export function createV04Controller({client,remote,onState,journal=null,newId=()=>crypto.randomUUID(),assertCurrent=()=>{}}){
 if(typeof remote?.mutate!=="function"||typeof remote?.refresh!=="function"||typeof onState!=="function"||typeof newId!=="function"||typeof assertCurrent!=="function"||!["boss","potion","forge","craft","daily",...(typeof client.hunt==="function"?["hunt"]:[]),...(typeof client.purchase==="function"?["purchase"]:[]),...(typeof client.training==="function"?["training"]:[]),...(typeof client.lair==="function"?["lair"]:[]),...(typeof client.quest==="function"?["quest"]:[])].every(k=>typeof client?.[k]==="function"))throw Error("invalid_configuration");
 if(journal&&!["read","save","clear"].every(k=>typeof journal[k]==="function"))throw Error("invalid_configuration");
 function journalError(e){
  return ["action_pending","invalid_pending_operation","authentication_required"].includes(e?.message)?e.message:"storage_unavailable";
 }
 function restore(){
  try{return {pending:journal.read(),error:null};}
  catch(e){return {pending:null,error:journalError(e)};}
 }
 const restored=journal?restore():{pending:null,error:null};
 let epoch=0,state=Object.freeze({busy:false,...restored,result:null,refreshRequired:!!(restored.pending||restored.error)});
 function publish(next){state=Object.freeze(next);onState(state);}
 function edit(fn){return journal.exclusive?journal.exclusive(fn):fn();}
 async function execute(kind,...args){
 if(state.busy||state.refreshRequired)return;
 if(!["boss","potion","forge","craft","daily",...(typeof client.hunt==="function"?["hunt"]:[]),...(typeof client.purchase==="function"?["purchase"]:[]),...(typeof client.training==="function"?["training"]:[]),...(typeof client.lair==="function"?["lair"]:[]),...(typeof client.quest==="function"?["quest"]:[])].includes(kind))throw Error("invalid_action");
 if(state.pending&&(state.pending.kind!==kind||JSON.stringify(state.pending.args)!==JSON.stringify(args)))throw Error("action_pending");
 const pending=state.pending??Object.freeze({kind,args:Object.freeze([...args]),requestId:newId()});
 const g=epoch;
 if(journal){
  const before=state;
  publish({...before,busy:true});
  try{
   await edit(()=>{
    if(g!==epoch)return;
    // The account lock may have waited while login was replaced.
    // Revalidate immediately before writing any pending operation.
    assertCurrent();
    // Do not recreate a completed operation from stale in-memory state.
    if(before.pending&&!journal.read())throw Error("action_pending");
    journal.save(pending);
   });
  }catch(e){
   if(g===epoch)publish({...before,refreshRequired:true,error:journalError(e)});
   throw e;
  }
  if(g!==epoch)return;
 }
 async function clear(){
  if(!journal)return;
  try{await edit(()=>journal.clear(pending));}
  catch(e){throw Error(journalError(e));}
 }
 publish({busy:true,pending,result:null,error:null,refreshRequired:false});
 try{
 const result=await remote.mutate(()=>client[kind](...pending.args,...(pending.requestId?[pending.requestId]:[])));
 if(g!==epoch)return;
 await clear();
 if(g===epoch)publish({busy:false,pending:null,result,error:null,refreshRequired:false});
 }catch(e){
 if(g!==epoch)return;
 const error=e?.message??"service_unavailable";
 const rejected={quest:["quest_incomplete","quests_unavailable"],lair:["lair_unavailable","cell_taken","place_taken","district_full","clan_treasury_low","lot_gone","trade_limit","insufficient_energy","insufficient_gold","insufficient_crystals","insufficient_materials","already_full","clan_name_taken","clan_name_rude","clan_full"],forge:["upgrade_unavailable","insufficient_gold","insufficient_materials"],potion:["potion_limit","potion_unavailable","potion_in_battle","already_full","insufficient_gold"],craft:["craft_unavailable","bag_full","insufficient_gold"],boss:["boss_unavailable","character_recovering","insufficient_energy"]};
 let completed=error==="action_completed_refresh_required"||(error==="authentication_required"&&e?.actionCompleted===true)||(kind==="training"&&error==="insufficient_energy")||(kind==="hunt"&&["hunt_unavailable","name_rejected"].includes(error))||(kind==="purchase"&&error==="purchase_rejected")||!!rejected[kind]?.includes(error);
 if(completed&&journal){try{await clear();}catch(e){if(g===epoch)publish({busy:false,pending,result:null,error:e.message,refreshRequired:true});return;}}
 if(g!==epoch)return;
 publish({busy:false,pending:completed?null:pending,result:null,error,refreshRequired:true});
 }
 }
 async function refresh(){
 if(state.busy)return;
 const g=epoch;publish({...state,busy:true});
 try{
  const snapshot=await remote.refresh();
  if(g!==epoch)return;
  let restored=journal?restore():{pending:state.pending,error:null};
  // Legacy daily entries have no stable identity. Refresh the wallet and
  // retire them without issuing a claim for a possibly different UTC day.
  if(snapshot&&restored.pending?.kind==="daily"&&restored.pending.requestId===null){
   try{
    await edit(()=>journal.clear(restored.pending));
    restored=restore();
   }catch(e){restored={pending:null,error:journalError(e)};}
   if(g!==epoch)return;
  }
  publish({...state,...restored,busy:false,refreshRequired:!snapshot||!!restored.error,
   error:snapshot?restored.error:"authentication_required"});
 }
 catch(e){if(g===epoch)publish({...state,busy:false,refreshRequired:true,error:e?.message??"service_unavailable"});}
 }
 function retry(){if(state.pending)return execute(state.pending.kind,...state.pending.args);}
 function reset(){epoch++;remote.clear();const pending=journal?state.pending:null;publish({busy:false,pending,result:null,error:null,refreshRequired:!!pending});}
 function requireRefresh(){if(!state.busy)publish({...state,refreshRequired:true,error:"action_pending"});}
 return Object.freeze({execute,retry,refresh,reset,requireRefresh,getState:()=>state});
}
