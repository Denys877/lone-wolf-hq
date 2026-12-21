export function createInventoryController({client,onState}){
 if(typeof client?.list!=="function"||typeof client?.change!=="function"||typeof onState!=="function")throw Error("invalid_configuration");
 let epoch=0,state={inventory:null,busy:false,error:false};
 function publish(next){state=next;onState(state);}
 async function load(){
 if(state.busy)return;
 const g=epoch;publish({...state,busy:true,error:false});
 try{const inventory=await client.list();if(g===epoch)publish({inventory,busy:false,error:false});}
 catch{if(g===epoch)publish({inventory:null,busy:false,error:true});}
 }
 async function change(id,action){
 if(state.busy||state.error||!["equip","unequip"].includes(action))return;
 const item=state.inventory?.items.find(i=>i.id===id);
 if(!item||item.equipped===(action==="equip"))return;
 const g=epoch;publish({...state,busy:true,error:false});
 try{const inventory=await client.change(id,action);if(g===epoch)publish({inventory,busy:false,error:false});}
 catch{if(g===epoch)publish({inventory:null,busy:false,error:true});}
 }
 function reset(){epoch++;publish({inventory:null,busy:false,error:false});}
 return Object.freeze({load,change,reset,getState:()=>state});
}
