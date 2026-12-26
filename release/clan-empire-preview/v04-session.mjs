import {createV04Controller} from "./v04-controller.mjs";
import {createRemoteState} from "./remote-state.mjs";
import {createPendingOperation} from "./pending-operation.mjs";
// Construct only after authenticated entry has completed.
export function createV04Session({entry,storage,onSnapshot,onState,newId,onEquipmentSettled=()=>{},mutationLocks=globalThis.window?.navigator?.locks}){
 const initial=entry.getState();
 if(initial.phase!=="ready"||!initial.character?.gameId||!entry.v04)throw Error("authentication_required");
 const gameId=initial.character.gameId;
 // A replacement login can resolve to the same character. A retained panel
 // must not start operations under that replacement session.
 const stamp=entry.sessionStamp?.();
 if(!entry.hasSession()||(entry.sessionStamp&&!stamp))throw Error("authentication_required");
 let closed=false,equipmentBusy=false,mutationBusy=false;
 function viewState(s){return Object.freeze({...s,busy:s.busy||equipmentBusy});}
 function guard(){
  const s=entry.getState();
  if(closed||s.phase!=="ready"||s.character?.gameId!==gameId||!entry.hasSession()||entry.sessionStamp?.()!==stamp)throw Error("authentication_required");
  return s;
 }
 const remote=createRemoteState({
  ...(typeof entry.readSnapshot==="function"?{atomicVersion:entry.snapshotVersion??1,atomicRead:async()=>{guard();const snapshot=await entry.readSnapshot();guard();if(snapshot.character.gameId!==gameId)throw Error("authentication_required");return snapshot;}}:{}),
  character:{read:async()=>{guard();const character=await entry.readCharacter();guard();return character;}},
  wallet:{read:async()=>{guard();const w=await entry.wallet.read();guard();return w;}},
  inventory:{list:async()=>{guard();const i=await entry.inventory.list();guard();return i;}},
  onChange:s=>{if(!closed)onSnapshot(s);}
 });
 const client=Object.fromEntries(["boss","potion","forge","craft","daily"].map(k=>[k,async(...args)=>{guard();const result=await entry.v04[k](...args);guard();return result;}]));
 if(typeof entry.hunt?.hunt==="function")client.hunt=async(...args)=>{guard();const result=await (entry.hunt.resolve??entry.hunt.hunt)(...args);guard();return result;};
 if(typeof entry.shop?.purchase==="function")client.purchase=async(...args)=>{guard();const result=await entry.shop.purchase(...args);guard();return result;};
 if(typeof entry.training?.train==="function")client.training=async(...args)=>{guard();const result=await entry.training.train(...args);guard();return result;};
 if(typeof entry.v04.lair==="function")client.lair=async(...args)=>{guard();const result=await entry.v04.lair(...args);guard();return result;};
 const controller=createV04Controller({client,remote,assertCurrent:guard,journal:createPendingOperation({storage,gameId:String(gameId)}),onState:s=>{if(!closed)onState(viewState(s));},...(newId?{newId}:{})});
 // The journal lock serializes short edits, but localStorage visibility
 // across renderer processes is not guaranteed by Web Locks. Hold a separate,
 // non-queued lock across the mutation and receipt settlement. A competing
 // tab must refresh rather than issue a new UUID from a stale journal.
 function withMutation(fn,{rejectBusy=false}={}){
  if(!mutationLocks)return fn();
  if(mutationBusy){if(rejectBusy)throw Error("action_pending");return;}
  mutationBusy=true;
  return (async()=>{
   try{
    return await mutationLocks.request("clan-empire:v04:mutation:"+encodeURIComponent(String(gameId)),{mode:"exclusive",ifAvailable:true},async lock=>{
     guard();
     if(!lock){controller.requireRefresh();throw Error("action_pending");}
     return fn();
    });
   }finally{mutationBusy=false;}
  })();
 }
 return Object.freeze({
  execute:(...args)=>{guard();if(equipmentBusy)throw Error("action_pending");return withMutation(()=>controller.execute(...args));},
  async changeEquipment(id,action){return withMutation(async()=>{
   guard();const s=controller.getState();if(equipmentBusy||s.busy||s.pending||s.refreshRequired)throw Error("action_pending");
   equipmentBusy=true;let attempted=false;
   try{onState(viewState(s));return await remote.mutate(async()=>{guard();attempted=true;const result=await entry.inventory.change(id,action);guard();return result;});}
   catch(e){if(!closed){remote.clear();await controller.refresh();}throw e;}
   finally{
    equipmentBusy=false;
    if(!closed){
     onState(viewState(controller.getState()));
     // A lost response may follow a committed equip. Prompt peer tabs to
     // read progress, never to repeat the operation.
     if(attempted)try{onEquipmentSettled();}catch{}
    }
   }
  },{rejectBusy:true});},
  retry:()=>{guard();if(equipmentBusy)throw Error("action_pending");return withMutation(()=>controller.retry());},
  refresh:async()=>{guard();if(equipmentBusy)throw Error("action_pending");if(mutationBusy)return;return controller.refresh();},
  getState:()=>{guard();return viewState(controller.getState());},
  close(){if(!closed){closed=true;controller.reset();}}
 });
}

