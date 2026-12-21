import {QUESTS} from "./quests.mjs";
// Private service contract. Store must resolve verified identity server-side.
export function createQuestService({verifySession,store}){
 if(typeof verifySession!=="function"||typeof store?.list!=="function"||typeof store?.claim!=="function")throw Error("invalid_configuration");
 async function identity(proof){
  if(typeof proof!=="string"||!proof||proof.length>16384)throw Error("invalid_credentials");
  const i=await verifySession(proof);
  if(i?.provider!=="telegram"||typeof i.subject!=="string"||!i.subject)throw Error("invalid_credentials");
  return {provider:i.provider,subject:i.subject};
 }
 return Object.freeze({
  async list(proof){return store.list(await identity(proof));},
  async claim(proof,questId){
   const i=await identity(proof);
   if(!QUESTS.some(q=>q.id===questId))throw Error("unknown_quest");
   return store.claim(i,questId);
  }
 });
}
