import {BOSSES,resolveBossCycle} from "./boss.mjs";
export function createBossService({verifySession,store}){
 if(typeof verifySession!=="function"||typeof store?.transaction!=="function")throw Error("invalid_configuration");
 return async function fight({proof,requestId,bossId}){
 if(typeof proof!=="string"||!proof||proof.length>16384)throw Error("invalid_credentials");
 if(typeof requestId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(requestId)||typeof bossId!=="string"||!Object.hasOwn(BOSSES,bossId))throw Error("invalid_request");
 const identity=await verifySession(proof);
 if(identity?.provider!=="telegram"||typeof identity.subject!=="string"||!identity.subject)throw Error("invalid_credentials");
 return store.transaction({provider:identity.provider,subject:identity.subject},async tx=>{
 const character=await tx.lockCharacter();
 if(!character)throw Error("unknown_character");
 const previous=await tx.readReceipt(requestId);
 if(previous){if(previous.bossId!==bossId)throw Error("request_conflict");return previous;}
 const result=resolveBossCycle(character.state,bossId,await tx.serverTime(),character.rules,await tx.readEquipmentBonuses());
 const count=Object.keys(BOSSES).indexOf(bossId)+1;
 result.reward={gold:result.gold,crystals:0};
 result.materials=result.victory?{essence:count,fang:count}:{};
 await tx.saveState(result.state);
 await tx.insertReceipt(requestId,result);
 if(result.victory){await tx.creditReward(requestId,result.reward);await tx.creditMaterials(requestId,result.materials);}
 if(tx.recordChronicle)await tx.recordChronicle(requestId,result,character);
 return result;
 });
 };
}
