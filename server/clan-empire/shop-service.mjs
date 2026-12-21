import {SHOP_CATALOG} from "./shop-catalog.mjs";
// Private service; do not expose until database permissions and integration tests pass.
export function createShopService({verifySession,store}){
 if(typeof verifySession!=="function"||typeof store?.purchase!=="function")throw Error("invalid_configuration");
 async function identity(proof){
 if(typeof proof!=="string"||!proof||proof.length>16384)throw Error("invalid_credentials");
 const i=await verifySession(proof);
 if(i?.provider!=="telegram"||typeof i.subject!=="string"||!i.subject)throw Error("invalid_credentials");
 return {provider:i.provider,subject:i.subject};
 }
 return Object.freeze({
 async catalog(proof){await identity(proof);return SHOP_CATALOG;},
 async purchase(proof,input){
 const i=await identity(proof);
 if(!input||typeof input!=="object"||Array.isArray(input)||Object.keys(input).length!==2||!Object.hasOwn(input,"templateId")||!Object.hasOwn(input,"requestId"))throw Error("invalid_purchase");
 const {templateId,requestId}=input;
 if(typeof templateId!=="string"||!SHOP_CATALOG.some(x=>x.templateId===templateId))throw Error("item_unavailable");
 if(typeof requestId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestId))throw Error("invalid_request_id");
 return store.purchase(i,templateId,requestId.toLowerCase());
 }
 });
}
