import {pendingKey} from "./pending-operation.mjs";

// Refresh only on lifecycle or account journal changes. Never replay actions
// automatically. Signals arriving during a mutation trigger one later read.
export function watchProgress({doc,gameId,storage,busy,refresh,onError}){
 const win=doc.defaultView,key=pendingKey(gameId);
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
  try{if(event.storageArea===storage||storage.matches?.(event.storageArea))signal();}
  catch{signal();}
 }
 const listeners=[[win,"online",signal],[win,"pageshow",restored],[win,"storage",changed],[doc,"visibilitychange",visible]];
 for(const [target,name,fn] of listeners)target?.addEventListener?.(name,fn);
 return {resume,close(){
  closed=true;
  for(const [target,name,fn] of listeners)target?.removeEventListener?.(name,fn);
 }};
}
