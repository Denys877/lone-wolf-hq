import {huntMaterials} from "./materials.mjs";
import {huntReward} from "./economy.mjs";
import {bossReward} from "./boss.mjs";
import {resolveHuntCycle} from "./hunt-cycle.mjs";
import {huntValue} from "./hunt-encounter.mjs";
import {progression} from "./rules.mjs";
import {moonOf,moonGift} from "../../release/clan-empire-preview/moon.mjs";
// Store contract: one transaction, lock character before reading ledger,
// commit character and immutable receipt together; rollback on any error.
export function createHuntService({encounter,verifySession,store,enableRewards=false,enableLoot=false,enableEquipment=false,enableMaterials=false,enableAchievements=false,enableChronicle=false,enableBosses=false,random=null,moonAt=moonOf}){
 if(typeof verifySession!=="function"||typeof store?.transaction!=="function")throw Error("invalid_configuration");
 return async function hunt({proof,requestId,enemyId,move,fight,turn}){
  if(typeof requestId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(requestId)||typeof enemyId!=="string")throw Error("invalid_request");
  const identity=await verifySession(proof);
  if(identity?.provider!=="telegram"||typeof identity.subject!=="string")throw Error("invalid_credentials");
  return store.transaction(identity,async tx=>{
   const character=await tx.lockCharacter();
   if(!character)throw Error("character_not_found");
   const readBonuses=async()=>enableEquipment?await tx.readEquipmentBonuses():undefined;
   const step=encounter?await encounter({subject:identity.subject,tx,character,enemyId,requestId,move,fight,turn,readBonuses,allowBosses:enableBosses}):null;
   if(step?.pending)return step.pending;
   if(step)requestId=step.id;
   const previous=step?step.receipt:await tx.readReceipt(requestId);
   if(previous){if(previous.enemyId!==enemyId)throw Error("request_conflict");return enableLoot?{...previous,lootItemId:await tx.readLoot(requestId)}:previous;}
   const result=step?.result??resolveHuntCycle(character.state,enemyId,await tx.serverTime(),character.rules,await readBonuses());
   // Read before saving: a level gained by this very hunt must not change its price.
   const level=progression(character.state.totalXp,character.rules).level;
   await tx.saveState(result.state);
   const boss=bossReward(result);
   if(enableRewards){const reward=boss?{gold:boss.gold,crystals:0}:huntReward(result);if(step&&!boss)reward.gold=huntValue(reward.gold,level);if(reward.gold||reward.crystals)await tx.creditReward(requestId,reward);result.reward=reward;}
   if(enableMaterials)result.materials=boss?.materials??huntMaterials(result);
   if(boss&&result.victory&&enableMaterials&&random){const gift=moonGift(moonAt(await tx.serverTime()),result,random,true);if(gift.moon){result.materials=gift.materials;result.moon=gift.moon;}}
   await tx.insertReceipt(requestId,result);
   if(enableMaterials)await tx.creditMaterials(requestId,result.materials);
   if(result.escaped)return result;
   if(enableChronicle)await tx.recordHuntChronicle(requestId,result,character.rules);
   if(enableAchievements)await tx.recordAchievement(requestId,result,character.rules,enableChronicle);
   if(enableLoot)return {...result,lootItemId:await tx.awardLoot(requestId,result.level)};
   return result;
  });
 };
}
