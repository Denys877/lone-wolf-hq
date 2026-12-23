import {huntMaterials} from "./materials.mjs";
import {huntReward} from "./economy.mjs";
import {resolveHuntCycle} from "./hunt-cycle.mjs";
// Store contract: one transaction, lock character before reading ledger,
// commit character and immutable receipt together; rollback on any error.
export function createHuntService({verifySession,store,enableRewards=false,enableLoot=false,enableEquipment=false,enableMaterials=false,enableAchievements=false,enableChronicle=false}){
 if(typeof verifySession!=="function"||typeof store?.transaction!=="function")throw Error("invalid_configuration");
 return async function hunt({proof,requestId,enemyId}){
  if(typeof requestId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(requestId)||typeof enemyId!=="string")throw Error("invalid_request");
  const identity=await verifySession(proof);
  if(identity?.provider!=="telegram"||typeof identity.subject!=="string")throw Error("invalid_credentials");
  return store.transaction(identity,async tx=>{
   const character=await tx.lockCharacter();
   if(!character)throw Error("character_not_found");
   const previous=await tx.readReceipt(requestId);
   if(previous){if(previous.enemyId!==enemyId)throw Error("request_conflict");return enableLoot?{...previous,lootItemId:await tx.readLoot(requestId)}:previous;}
   const bonuses=enableEquipment?await tx.readEquipmentBonuses():undefined;
   const result=resolveHuntCycle(character.state,enemyId,await tx.serverTime(),character.rules,bonuses);
   await tx.saveState(result.state);
   if(enableRewards){const reward=huntReward(result);if(reward.gold||reward.crystals)await tx.creditReward(requestId,reward);result.reward=reward;}
   if(enableMaterials)result.materials=huntMaterials(result);
   await tx.insertReceipt(requestId,result);
   if(enableMaterials)await tx.creditMaterials(requestId,result.materials);
   if(enableChronicle)await tx.recordHuntChronicle(requestId,result,character.rules);
   if(enableAchievements)await tx.recordAchievement(requestId,result,character.rules,enableChronicle);
   if(enableLoot)return {...result,lootItemId:await tx.awardLoot(requestId,result.level)};
   return result;
  });
 };
}
