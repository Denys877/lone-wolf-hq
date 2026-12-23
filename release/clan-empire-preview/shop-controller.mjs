// Isolated controller. A pending purchase is scoped to the verified account by
// the caller; never reuse this controller after an account switch.
export function createShopController({client,refresh,render,newId=()=>crypto.randomUUID()}){
 if(typeof client?.purchase!=="function"||typeof client?.catalog!=="function"||typeof refresh!=="function"||typeof render!=="function"||typeof newId!=="function")throw Error("invalid_configuration");
 let state={catalog:[],category:"all",busy:false,pending:null,error:null,snapshot:null};
 const publish=patch=>{state={...state,...patch};render({...state,pending:state.pending&&{...state.pending}});};
 async function load(){
 if(state.busy)return false;
 publish({busy:true,error:null});
 try{const [catalog,snapshot]=await Promise.all([client.catalog(),refresh()]);publish({catalog,snapshot});return true;}
 catch(e){publish({error:e.message});return false;}
 finally{publish({busy:false});}
 }
 async function purchase(templateId){
 if(state.busy||!state.catalog.some(i=>i.templateId===templateId)||state.pending&&state.pending.templateId!==templateId)return false;
 const pending=state.pending??{templateId,requestId:newId()};
 publish({busy:true,pending,error:null});
 try{
 await client.purchase(pending.templateId,pending.requestId);
 // The purchase is confirmed. Never repeat it merely because refresh fails.
 publish({pending:null,snapshot:null});
 try{publish({snapshot:await refresh()});}catch{publish({error:"refresh_required"});}
 return true;
 }catch(e){
 // A conflict or network error may follow a committed purchase; preserve ID.
 publish({error:e.message,snapshot:null,...(e.message==="purchase_rejected"?{pending:null}:{})});return false;
 }finally{publish({busy:false});}
 }
 return Object.freeze({load,purchase,category(value){if(value==="all"||state.catalog.some(i=>i.templateId.split("_")[0]===value))publish({category:value});}});
}
