import {createV04Controller} from "./v04-controller.mjs";
import {createRemoteState} from "./remote-state.mjs";
import {createPendingOperation} from "./pending-operation.mjs";
// Construct only after authenticated entry has completed.
export function createV04Session({entry,storage,onSnapshot,onState,newId}){
 const initial=entry.getState();
 if(initial.phase!=="ready"||!initial.character?.gameId||!entry.v04)throw Error("authentication_required");
 const gameId=initial.character.gameId;
 let closed=false;
 function guard(){
  const s=entry.getState();
  if(closed||s.phase!=="ready"||s.character?.gameId!==gameId||!entry.hasSession())throw Error("authentication_required");
  return s;
 }
 const remote=createRemoteState({
  character:{read:async()=>guard().character},
  wallet:{read:async()=>{guard();const w=await entry.wallet.read();guard();return w;}},
  inventory:{list:async()=>{guard();const i=await entry.inventory.list();guard();return i;}},
  onChange:s=>{if(!closed)onSnapshot(s);}
 });
 const client=Object.fromEntries(["boss","potion","forge","craft","daily"].map(k=>[k,async(...args)=>{guard();const result=await entry.v04[k](...args);try{guard();await entry.refresh();guard();}catch{throw Error("action_completed_refresh_required");}return result;}]));
 const controller=createV04Controller({client,remote,journal:createPendingOperation({storage,gameId:String(gameId)}),onState:s=>{if(!closed)onState(s);},...(newId?{newId}:{})});
 return Object.freeze({
  execute:(...args)=>{guard();return controller.execute(...args);},
  retry:()=>{guard();return controller.retry();},
  refresh:async()=>{guard();await entry.refresh();guard();return controller.refresh();},
  getState:()=>{guard();return controller.getState();},
  close(){if(!closed){closed=true;controller.reset();}}
 });
}
