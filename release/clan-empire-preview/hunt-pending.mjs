const enemies=new Set(["forest_beast","wild_wolf","dark_hunter","pack_leader","ancient_predator"]);
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
function valid(value){return value&&typeof value==="object"&&enemies.has(value.enemyId)&&typeof value.requestId==="string"&&uuid.test(value.requestId);}
export function createPendingHuntStorage(storage,gameId){
 if(!storage||typeof storage.getItem!=="function"||typeof storage.setItem!=="function"||typeof storage.removeItem!=="function"||typeof gameId!=="string"||!gameId||gameId.length>128)throw Error("invalid_storage");
 const key="clan-empire:hunt:v1:"+encodeURIComponent(gameId);
 return Object.freeze({
  read(){const raw=storage.getItem(key);if(raw===null)return null;let value;try{value=JSON.parse(raw);}catch{throw Error("invalid_pending_hunt");}if(!valid(value))throw Error("invalid_pending_hunt");return Object.freeze({enemyId:value.enemyId,requestId:value.requestId});},
  write(value){if(!valid(value))throw Error("invalid_pending_hunt");storage.setItem(key,JSON.stringify({enemyId:value.enemyId,requestId:value.requestId}));},
  clear(requestId){const raw=storage.getItem(key);if(raw===null)return;const value=JSON.parse(raw);if(!valid(value))throw Error("invalid_pending_hunt");if(value.requestId===requestId)storage.removeItem(key);}
 });
}
