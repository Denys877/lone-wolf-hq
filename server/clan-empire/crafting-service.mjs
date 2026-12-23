import {craftItem} from "./crafting.mjs";
export function createCraftingService({verifySession,store,newItemId}){
 if(typeof verifySession!=="function"||typeof store?.transaction!=="function"||typeof newItemId!=="function")throw Error("invalid_configuration");
 return async function craft({proof,requestId,templateId}){
 if(typeof requestId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(requestId)||typeof templateId!=="string")throw Error("invalid_request");
 const identity=await verifySession(proof);
 if(identity?.provider!=="telegram"||typeof identity.subject!=="string"||!identity.subject)throw Error("invalid_credentials");
 return store.transaction({provider:identity.provider,subject:identity.subject},async tx=>{
 const locked=await tx.lockState();if(!locked)throw Error("unknown_character");
 const prior=await tx.readReceipt(requestId);
 if(prior){if(prior.templateId!==templateId)throw Error("request_conflict");return prior;}
 const itemId=await newItemId();
 if(typeof itemId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(itemId))throw Error("invalid_item_id");
 const next=craftItem(locked.state,templateId,itemId,locked.rules);
 const item=next.items.at(-1);
 await tx.saveCraft(next.materials,item);
 const result={templateId,item,materials:next.materials};
 await tx.insertReceipt(requestId,result);
 return result;
 });
 };
}
