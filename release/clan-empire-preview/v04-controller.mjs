// One pending mutation per controller. Retry the same request ID after ambiguous failure.
export function createV04Controller({client,remote,onState,journal=null,newId=()=>crypto.randomUUID()}){
 if(typeof remote?.mutate!=="function"||typeof remote?.refresh!=="function"||typeof onState!=="function"||typeof newId!=="function"||!["boss","potion","forge","craft","daily",...(typeof client.hunt==="function"?["hunt"]:[]),...(typeof client.purchase==="function"?["purchase"]:[]),...(typeof client.training==="function"?["training"]:[])].every(k=>typeof client?.[k]==="function"))throw Error("invalid_configuration");
 if(journal&&!["read","save","clear"].every(k=>typeof journal[k]==="function"))throw Error("invalid_configuration");
 const restored=journal?.read()??null;
 let epoch=0,state=Object.freeze({busy:false,pending:restored,result:null,error:null,refreshRequired:!!restored});
 function publish(next){state=Object.freeze(next);onState(state);}
 async function execute(kind,...args){
 if(state.busy||state.refreshRequired)return;
 if(!["boss","potion","forge","craft","daily",...(typeof client.hunt==="function"?["hunt"]:[]),...(typeof client.purchase==="function"?["purchase"]:[]),...(typeof client.training==="function"?["training"]:[])].includes(kind))throw Error("invalid_action");
 if(state.pending&&(state.pending.kind!==kind||JSON.stringify(state.pending.args)!==JSON.stringify(args)))throw Error("action_pending");
 const pending=state.pending??Object.freeze({kind,args:Object.freeze([...args]),requestId:kind==="daily"?null:newId()});
 const g=epoch;
 if(journal?.exclusive){
  const before=state;
  publish({...before,busy:true});
  try{
   await journal.exclusive(()=>{
    if(g!==epoch)return;
    // Another tab may have completed this operation since our last refresh.
    if(before.pending&&!journal.read())throw Error("action_pending");
    journal.save(pending);
   });
  }catch(e){
   if(g===epoch)publish({...before,refreshRequired:true,error:e?.message??"service_unavailable"});
   throw e;
  }
  if(g!==epoch)return;
 }else journal?.save(pending);
 function clear(){
  if(journal?.exclusive)return journal.exclusive(()=>journal.clear(pending));
  journal?.clear(pending);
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
 const rejected={forge:["upgrade_unavailable","insufficient_gold"],potion:["potion_limit","potion_unavailable","already_full","insufficient_gold"],craft:["craft_unavailable","bag_full","insufficient_gold"],boss:["boss_unavailable","character_recovering","insufficient_energy"]};
 let completed=error==="action_completed_refresh_required"||(kind==="training"&&error==="insufficient_energy")||(kind==="hunt"&&error==="hunt_unavailable")||(kind==="purchase"&&error==="purchase_rejected")||!!rejected[kind]?.includes(error);
 if(completed&&journal){try{await clear();}catch{completed=false;}}
 if(g!==epoch)return;
 publish({busy:false,pending:completed?null:pending,result:null,error,refreshRequired:true});
 }
 }
 async function refresh(){
 if(state.busy)return;
 const g=epoch;publish({...state,busy:true});
 try{const snapshot=await remote.refresh();if(g===epoch)publish({...state,pending:journal?journal.read():state.pending,busy:false,refreshRequired:!snapshot,error:snapshot?null:"authentication_required"});}
 catch(e){if(g===epoch)publish({...state,busy:false,refreshRequired:true,error:e?.message??"service_unavailable"});}
 }
 function retry(){if(state.pending)return execute(state.pending.kind,...state.pending.args);}
 function reset(){epoch++;remote.clear();const pending=journal?state.pending:null;publish({busy:false,pending,result:null,error:null,refreshRequired:!!pending});}
 return Object.freeze({execute,retry,refresh,reset,getState:()=>state});
}
