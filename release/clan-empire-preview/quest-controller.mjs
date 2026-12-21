// Ignore stale responses after logout or character changes.
export function createQuestController({client,onState}){
 if(typeof client?.list!=="function"||typeof client?.claim!=="function"||typeof onState!=="function")throw Error("invalid_configuration");
 let epoch=0,state={quests:[],busy:false,error:false};
 function publish(next){state=next;onState(state);}
 async function load(){
 if(state.busy)return;
 const g=epoch;publish({...state,busy:true,error:false});
 try{const quests=await client.list();if(g===epoch)publish({quests,busy:false,error:false});}
 catch{if(g===epoch)publish({quests:[],busy:false,error:true});}
 }
 async function claim(id){
 if(state.busy||state.error||!state.quests.some(q=>q.id===id&&q.complete&&!q.claimed))return;
 const g=epoch;publish({...state,busy:true,error:false});
 try{await client.claim(id);if(g!==epoch)return;const quests=await client.list();if(g===epoch)publish({quests,busy:false,error:false});}
 catch{if(g===epoch)publish({quests:[],busy:false,error:true});}
 }
 function reset(){epoch++;publish({quests:[],busy:false,error:false});}
 return Object.freeze({load,claim,reset,getState:()=>state});
}
