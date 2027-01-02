import {POTION_IDS} from "./remedies.mjs";
// Store only operation arguments and IDs, never session credentials.
// Storage failures must prevent a new mutation from being dispatched.
export const pendingKey=gameId=>"clan-empire:v04:pending:"+encodeURIComponent(gameId);
export function createPendingOperation({storage,gameId,locks=globalThis.window?.navigator?.locks}){
 if(!storage||typeof gameId!=="string"||!gameId.trim())throw Error("invalid_configuration");
 const key=pendingKey(gameId);
 // The controller appends requestId after args. An extra argument could
 // otherwise displace the journaled ID when the transport is called.
 const arity={training:0,purchase:1,hunt:1,boss:1,potion:2,forge:1,craft:1,lair:1,quest:1,daily:0};
 function validate(p){
  if(!p||typeof p.kind!=="string"||!Object.hasOwn(arity,p.kind)||!Array.isArray(p.args)||
   p.args.length!==arity[p.kind]||![...p.args].every(a=>typeof a==="string"&&a.length>0&&a.length<=96)||
   (p.kind==="potion"&&(!POTION_IDS.includes(p.args[0])||!["buy","use"].includes(p.args[1])))||
   (!(p.kind==="daily"&&p.requestId===null)&&(typeof p.requestId!=="string"||!p.requestId)))throw Error("invalid_pending_operation");
  return Object.freeze({kind:p.kind,args:Object.freeze([...p.args]),requestId:p.requestId});
 }
 function read(){
  const raw=storage.getItem(key);
  if(raw===null)return null;
  try{return validate(JSON.parse(raw));}
  catch{throw Error("invalid_pending_operation");}
 }
 function save(operation){
  const next=validate(operation),previous=read();
  if(previous&&JSON.stringify(previous)!==JSON.stringify(next))throw Error("action_pending");
  if(previous)return previous;
  const raw=JSON.stringify(next);
  storage.setItem(key,raw);
  if(storage.getItem(key)!==raw)throw Error("storage_unavailable");
  return next;
 }
 function clear(operation){
  const expected=validate(operation),previous=read();
  if(previous&&JSON.stringify(previous)===JSON.stringify(expected)){
   storage.removeItem(key);
   if(storage.getItem(key)!==null)throw Error("storage_unavailable");
  }
 }
 // Lock only synchronous journal edits, never the network request. A closed
 // webview releases its lock automatically. Keep older WebViews compatible.
 function exclusive(edit){return locks.request(key,{mode:"exclusive"},edit);}
 return Object.freeze({read,save,clear,...(locks?{exclusive}:{})});
}
