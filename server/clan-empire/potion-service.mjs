import {SIPS} from "../../release/clan-empire-preview/flame.mjs";
import {POTION_IDS,REMEDY_IDS} from "../../release/clan-empire-preview/remedies.mjs";
import {restoreHealth} from "./health.mjs";
import {buyPotion,usePotion} from "./potions.mjs";
// Private service; transaction adapter must lock character, wallet and stock,
// persist state and receipt atomically, and resolve verified identity.
export function createPotionService({verifySession,store,hasActiveHunt=async()=>false,remedies=false}){
 if(typeof verifySession!=="function"||typeof store?.transaction!=="function")throw Error("invalid_configuration");
 return async function potion({proof,requestId,id,action}){
 if(typeof proof!=="string"||!proof||proof.length>16384)throw Error("invalid_credentials");
 if(typeof requestId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(requestId)||!POTION_IDS.includes(id)||!["buy","use"].includes(action))throw Error("invalid_request");
 const identity=await verifySession(proof);
 if(identity?.provider!=="telegram"||typeof identity.subject!=="string"||!identity.subject)throw Error("invalid_credentials");
 return store.transaction({provider:identity.provider,subject:identity.subject},async tx=>{
 const locked=await tx.lockState();if(!locked)throw Error("unknown_character");
 const prior=await tx.readReceipt(requestId);
 if(prior){if(prior.id!==id||prior.action!==action)throw Error("request_conflict");return prior;}
 // The five healing potions wait for their place in the database; with them the shop stops selling the former one.
 if(remedies?action==="buy"&&id==="health":REMEDY_IDS.includes(id))throw Error("potion_unavailable");
 const now=action==="use"?await tx.serverTime():null;
 if(action==="use"&&(await hasActiveHunt(identity.subject,now,id=>tx.readHuntReceipt(id),tx.readBattle)||(await tx.readWild?.())?.run))throw Error("potion_in_battle");
 // The bag may be full of them, but only two energy potions a day still work.
 if(action==="use"&&id==="energy"&&await tx.readSips(now)>=SIPS)throw Error("potion_unavailable");
 const next=action==="buy"?buyPotion(locked.state,id,locked.rules):usePotion(locked.state,id,now,locked.rules);
 await tx.saveState(next,requestId);
 const result={id,action,stock:next.potions[id],wallet:next.wallet,health:next.health,energy:next.energy,
  ...(action==="use"&&id!=="energy"?{healed:next.health-restoreHealth(locked.state,now,locked.rules).health}:{})};
 await tx.insertReceipt(requestId,result);
 return result;
 });
 };
}
