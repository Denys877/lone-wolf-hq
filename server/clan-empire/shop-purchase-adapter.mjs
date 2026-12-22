import {createShopService} from "./shop-service.mjs";
export const PURCHASE_SQL="select clan_empire.purchase_shop_item($1::text,$2::text,$3::text,$4::uuid) as purchase";
// Server-only adapter; caller must supply dedicated restricted query capability.
// Not wired to the hosted runtime until privilege and identity audits pass.
export function createSessionShop({sessions,query}){
 if(typeof sessions?.verify!=="function"||typeof query!=="function")throw Error("invalid_configuration");
 return createShopService({verifySession:proof=>sessions.verify(proof),store:{
 async purchase(identity,templateId,requestId){
 const result=await query(PURCHASE_SQL,[identity.provider,identity.subject,templateId,requestId]);
 const p=result?.rows?.[0]?.purchase;
 if(result?.rows?.length!==1||typeof p?.itemId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(p.itemId)||!Number.isSafeInteger(p.goldPaid)||p.goldPaid<=0||!Number.isSafeInteger(p.goldAfter)||p.goldAfter<0)throw Error("invalid_database_response");
 return {itemId:p.itemId,goldPaid:p.goldPaid,goldAfter:p.goldAfter};
 }
 }});
}
