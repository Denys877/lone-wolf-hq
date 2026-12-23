// Store only operation arguments and IDs, never session credentials.
// Storage failures must prevent a new mutation from being dispatched.
export function createPendingOperation({storage,gameId}){
 if(!storage||typeof gameId!=="string"||!gameId.trim())throw Error("invalid_configuration");
 const key="clan-empire:v04:pending:"+encodeURIComponent(gameId);
 const kinds=new Set(["training","purchase","hunt","boss","potion","forge","craft","daily"]);
 function validate(p){
  if(!p||!kinds.has(p.kind)||!Array.isArray(p.args)||!p.args.every(a=>typeof a==="string"||Number.isSafeInteger(a))||
   (p.kind==="daily"?p.requestId!==null:typeof p.requestId!=="string"||!p.requestId))throw Error("invalid_pending_operation");
  return Object.freeze({kind:p.kind,args:Object.freeze([...p.args]),requestId:p.requestId});
 }
 function read(){
  const raw=storage.getItem(key);
  return raw===null?null:validate(JSON.parse(raw));
 }
 function save(operation){
  const next=validate(operation),previous=read();
  if(previous&&JSON.stringify(previous)!==JSON.stringify(next))throw Error("action_pending");
  storage.setItem(key,JSON.stringify(next));
  return next;
 }
 function clear(operation){
  const expected=validate(operation),previous=read();
  if(previous&&JSON.stringify(previous)===JSON.stringify(expected))storage.removeItem(key);
 }
 return Object.freeze({read,save,clear});
}
