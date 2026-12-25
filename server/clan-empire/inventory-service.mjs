// Private service; no public endpoint or database grants yet.
export function createInventoryService({verifySession,store,enableSale=false}){
 if(typeof verifySession!=="function"||typeof store?.change!=="function")throw Error("invalid_configuration");
 async function identity(proof){
 if(typeof proof!=="string"||!proof||proof.length>16384)throw Error("invalid_credentials");
 const i=await verifySession(proof);
 if(i?.provider!=="telegram"||typeof i.subject!=="string"||!i.subject)throw Error("invalid_credentials");
 return {provider:i.provider,subject:i.subject};
 }
 return Object.freeze({
 async list(proof){const i=await identity(proof);if(typeof store.list!=="function")throw Error("inventory_unavailable");return store.list(i);},
 async change(proof,itemId,action){
 if(typeof proof!=="string"||!proof||proof.length>16384)throw Error("invalid_credentials");
 const i=await verifySession(proof);
 if(i?.provider!=="telegram"||typeof i.subject!=="string"||!i.subject)throw Error("invalid_credentials");
 if(typeof itemId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(itemId))throw Error("invalid_item_id");
 if(action!=="equip"&&action!=="unequip"&&!(enableSale&&action==="sell"))throw Error("invalid_action");
 return store.change({provider:i.provider,subject:i.subject},itemId,action);
 }
 });
}
