import {pendingKey} from "./pending-operation.mjs";

// Refresh only on lifecycle, account journal, or equipment invalidation. Never replay actions
// automatically. Signals arriving during a mutation trigger one later read.
export function watchProgress({doc,gameId,storage,busy,refresh,onError}){
 const win=doc.defaultView,key=pendingKey(gameId);
 let journalTimer,channel;
 let closed=false,dirty=false,scheduled=false,reading=false;
 function resume(){
  if(closed||!dirty||reading||scheduled||busy()||doc.hidden)return;
  scheduled=true;
  queueMicrotask(async()=>{
   scheduled=false;
   if(closed||!dirty||busy()||doc.hidden)return;
   dirty=false;reading=true;
   try{await refresh();}
   catch(e){if(!closed)onError(e);}
   finally{reading=false;resume();}
  });
 }
 function signal(){dirty=true;resume();}
 function visible(){if(!doc.hidden)signal();}
 function restored(event){if(event.persisted)signal();}
 function changed(event){
  if(event.key!==key&&event.key!==null)return;
  try{if(event.storageArea!==storage&&!storage.matches?.(event.storageArea))return;}
  catch{signal();return;}
  // A normal action writes and soon clears the journal. Read once on clear,
  // or after a short delay if the originating tab remains offline.
  clearTimeout(journalTimer);
  if(typeof event.newValue==="string")journalTimer=setTimeout(signal,250);
  else signal();
 }
 // Equip/unequip has no mutation journal. Notify only other same-origin
 // tabs for the same account, with a constant invalidation signal.
 const equipmentMessage="equipment_changed";
 function received(event){if(event.data===equipmentMessage)signal();}
 try{
  if(typeof win?.BroadcastChannel==="function"){
   channel=new win.BroadcastChannel(key+":equipment");
   channel.addEventListener("message",received);
  }
 }catch{try{channel?.close();}catch{}channel=undefined;}
 const listeners=[[win,"online",signal],[win,"pageshow",restored],[win,"storage",changed],[doc,"visibilitychange",visible]];
 for(const [target,name,fn] of listeners)target?.addEventListener?.(name,fn);
 return {resume,notifyEquipment(){
  if(!closed)try{channel?.postMessage(equipmentMessage);}catch{}
 },close(){
  closed=true;clearTimeout(journalTimer);
  try{channel?.removeEventListener("message",received);channel?.close();}catch{}
  for(const [target,name,fn] of listeners)target?.removeEventListener?.(name,fn);
 }};
}
