// Private service; no public endpoint or database grants yet.
export function createInventoryService({verifySession,store}){
 if(typeof verifySession!=="function"||typeof store?.change!=="function")throw Error("invalid_configuration");
 return Object.freeze({
 async change(proof,itemId,action){
 if(typeof proof!=="string"||!proof||proof.length>16384)throw Error("invalid_credentials");
 const i=await verifySession(proof);
 if(i?.provider!=="telegram"||typeof i.subject!=="string"||!i.subject)throw Error("invalid_credentials");
 if(typeof itemId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(itemId))throw Error("invalid_item_id");
 if(action!=="equip"&&action!=="unequip")throw Error("invalid_action");
 return store.change({provider:i.provider,subject:i.subject},itemId,action);
 }
 });
}
