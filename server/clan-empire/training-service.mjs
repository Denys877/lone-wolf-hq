import {spendEnergy,grantExperience} from "./rules.mjs";
export const TRAINING_XP=5;
// Store must lock the character and atomically persist state and receipt.
export function createTrainingService({verifySession,store}){
 if(typeof verifySession!=="function"||typeof store?.transaction!=="function")throw Error("invalid_configuration");
 return async function train({proof,requestId}){
 if(typeof requestId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(requestId))throw Error("invalid_request");
 const identity=await verifySession(proof);
 if(identity?.provider!=="telegram"||typeof identity.subject!=="string"||!identity.subject)throw Error("invalid_credentials");
 return store.transaction(identity,async tx=>{
 const character=await tx.lockCharacter();
 if(!character)throw Error("character_not_found");
 const prior=await tx.readReceipt(requestId);if(prior)return prior;
 const energy=spendEnergy(character.state,"training",await tx.serverTime(),character.rules);
 const progress=grantExperience(character.state.totalXp,TRAINING_XP,character.rules);
 const state={...character.state,...energy,totalXp:progress.totalXp};
 const receipt={xp:TRAINING_XP,level:progress.level,energy:state.energy};
 await tx.saveState(state);await tx.insertReceipt(requestId,receipt);return receipt;
 });
 };
}
