// Publish only complete server snapshots; discard results after logout or newer refresh.
export function createRemoteState({character,wallet,inventory,atomicRead,atomicVersion=1,onChange}){
 if(![1,2].includes(atomicVersion)||(atomicRead!==undefined?typeof atomicRead!=="function":typeof character?.read!=="function"||typeof wallet?.read!=="function"||typeof inventory?.list!=="function")||typeof onChange!=="function")throw Error("invalid_configuration");
 let generation=0,current=null,busy=false;
 async function refresh(){
 const ticket=++generation;
 try{
 if(atomicRead){
  const snapshot=await atomicRead();
  if(ticket!==generation)return null;
  if(snapshot?.version!==atomicVersion||!snapshot.character||!snapshot.wallet||!snapshot.inventory||(atomicVersion===2&&(!snapshot.materials||!snapshot.potions||!snapshot.daily||!Array.isArray(snapshot.quests)||!Array.isArray(snapshot.achievements))))throw Error("invalid_response");
  current=Object.freeze(snapshot);onChange(current);return current;
 }
 // A purchase may commit between separate reads. Bracket the character
 // and bag with wallet reads, retrying reads only once if the balance moves.
 let before=await wallet.read();
 for(let attempt=0;attempt<2;attempt++){
  if(ticket!==generation)return null;
  const [c,i]=await Promise.all([character.read(),inventory.list()]);
  if(ticket!==generation)return null;
  if(!c){current=null;onChange(null);return null;}
  const after=await wallet.read();
  if(ticket!==generation)return null;
  if(before.gold===after.gold&&before.crystals===after.crystals){
   current=Object.freeze({character:c,wallet:after,inventory:i});
   onChange(current);return current;
  }
  before=after;
 }
 throw Error("snapshot_changed");
 }catch(error){if(ticket!==generation)return null;current=null;onChange(null);throw error;}
 }
 async function mutate(action){
 if(typeof action!=="function")throw Error("invalid_action");
 if(busy)throw Error("action_pending");
 if(!current)throw Error("snapshot_required");
 busy=true;const ticket=generation;
 try{
 const receipt=await action();
 if(ticket!==generation)throw Error("session_changed");
 // A step inside a wild hunt changes nothing but the hunt, and the answer holds
 // all of it. Skipping the second request keeps quick play under the rate limit.
 if(receipt?.wild&&receipt.ongoing&&receipt.step>0&&current.wilds?.run?.run===receipt.run){
  current=Object.freeze({...current,wilds:Object.freeze({...current.wilds,run:receipt})});onChange(current);return receipt;
 }
 try{if(!await refresh())throw Error("snapshot_required");}
 catch(e){
  // The mutation was acknowledged before this read. Preserve that fact
  // separately from the authorization failure so the UI requires sign-in.
  if(e?.message==="authentication_required")throw Object.assign(Error("authentication_required"),{actionCompleted:true});
  throw Error("action_completed_refresh_required");
 }
 return receipt;
 }catch(error){if(ticket===generation&&error?.refused!==true){current=null;onChange(null);}throw error;}
 finally{busy=false;}
 }
 function clear(){generation++;current=null;onChange(null);}
 return Object.freeze({refresh,mutate,clear,getSnapshot:()=>current});
}
