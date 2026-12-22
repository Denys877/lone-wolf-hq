// Preview controller. Server remains authoritative; no hosted route activation.
export function createHuntController({client,onState,newId=()=>crypto.randomUUID()}){
 if(typeof client?.hunt!=="function"||typeof onState!=="function"||typeof newId!=="function")throw Error("invalid_configuration");
 let epoch=0,state=Object.freeze({busy:false,pending:null,result:null,error:null});
 function publish(next){state=Object.freeze(next);onState(state);}
 async function attack(enemyId){
 if(state.busy||state.pending&&state.pending.enemyId!==enemyId)return;
 const pending=state.pending??Object.freeze({enemyId,requestId:newId()});
 const g=epoch;
 publish({busy:true,pending,result:null,error:null});
 try{
 const result=await client.hunt(pending.enemyId,pending.requestId);
 if(g===epoch)publish({busy:false,pending:null,result,error:null});
 }catch(e){
 if(g!==epoch)return;
 const error=e?.message??"service_unavailable";
 // Ambiguous transport failures must retain the original request ID.
 const terminal=["hunt_unavailable","invalid_request"].includes(error);
 publish({busy:false,pending:terminal?null:pending,result:null,error});
 }
 }
 function retry(){if(state.pending)return attack(state.pending.enemyId);}
 function reset(){epoch++;publish({busy:false,pending:null,result:null,error:null});}
 return Object.freeze({attack,retry,reset,getState:()=>state});
}
