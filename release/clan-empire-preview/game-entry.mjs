import {createTrainingClient} from "./training-client.mjs";
import {createV04Client} from "./v04-client.mjs";
import {createHuntClient} from "./hunt-client.mjs";
import {createShopClient} from "./shop-client.mjs";
import {createInventoryClient} from "./inventory-client.mjs";
import {createWalletClient} from "./wallet-client.mjs";
import {createQuestClient} from "./quest-client.mjs";
import {createTelegramSessionClient} from "./telegram-session-client.mjs";
import {createCharacterClient} from "./character-client.mjs";
import {createRegistrationController} from "./registration-controller.mjs";
const known=new Set(["authentication_required","rate_limited","invalid_response","service_unavailable"]);
export function createGameEntry({apiOrigin,getTelegramProof,fetchImpl=fetch,now=Date.now,onState,enableV04=false,enableTraining=false}){
 if(typeof onState!=="function")throw Error("invalid_configuration");
 const session=createTelegramSessionClient({apiOrigin,getTelegramProof,fetchImpl,now});
 let state=Object.freeze({phase:"idle",character:null,error:null}),epoch=0,entering=false,leaving=false;
 function publish(next){state=Object.freeze({...next});onState(state);}
 const controller=createRegistrationController({client:createCharacterClient({apiOrigin,fetchImpl,getCredentials:session.getCredentials}),onState:publish});
 async function enter(){
  if(entering||leaving||state.phase==="loading")return;
  const g=epoch;entering=true;publish({phase:"loading",character:null,error:null});
  try{await session.login();if(g===epoch)await controller.load();}
  catch(e){if(g===epoch)publish({phase:"error",character:null,error:known.has(e?.message)?e.message:"service_unavailable"});}
  finally{if(g===epoch)entering=false;}
 }
 async function logout(){
  if(leaving)return;
  leaving=true;epoch++;entering=false;
  // Session clears its token synchronously, before any network wait.
  const revocation=session.logout();controller.reset();
  publish({phase:"loading",character:null,error:null});
  try{await revocation;publish({phase:"idle",character:null,error:null});}
  catch{publish({phase:"error",character:null,error:"logout_unconfirmed"});}
  finally{leaving=false;}
 }
 const inventoryTransport=createInventoryClient({apiOrigin,fetchImpl,getCredentials:session.getCredentials});
 const inventory=Object.freeze(Object.fromEntries(["list","change"].map(key=>[key,async(...args)=>{
  if(state.phase!=="ready"||entering||leaving)throw Error("authentication_required");
  const g=epoch,gameId=state.character.gameId;
  const result=await inventoryTransport[key](...args);
  if(g!==epoch||entering||leaving||state.phase!=="ready"||state.character.gameId!==gameId)throw Error("authentication_required");
  return result;
 }])));
 const wallet=createWalletClient({apiOrigin,fetchImpl,getCredentials:session.getCredentials});
 const questTransport=createQuestClient({apiOrigin,fetchImpl,getCredentials:session.getCredentials});
 const characterReader=createCharacterClient({apiOrigin,fetchImpl,getCredentials:session.getCredentials});
 const quests=Object.freeze({list:questTransport.list,async claim(id){
  const g=epoch;const result=await questTransport.claim(id);
  if(g===epoch&&!entering&&!leaving&&state.phase==="ready"){
   const character=await characterReader.read();
   if(g===epoch&&!entering&&!leaving&&state.phase==="ready"&&character?.gameId===state.character.gameId)publish({...state,character});
  }
  return result;
 }});
 const huntTransport=createHuntClient({apiOrigin,fetchImpl,getCredentials:session.getCredentials});
 const hunt=Object.freeze({async hunt(enemyId,requestId){
  if(state.phase!=="ready"||entering||leaving)throw Error("authentication_required");
  const g=epoch,gameId=state.character.gameId;
  const result=await huntTransport.hunt(enemyId,requestId);
  if(g!==epoch||entering||leaving||state.phase!=="ready"||state.character.gameId!==gameId)throw Error("authentication_required");
  // A committed battle must not be reported as failed solely because refresh failed.
  try{const character=await characterReader.read();if(g===epoch&&!entering&&!leaving&&state.phase==="ready"&&character?.gameId===gameId)publish({...state,character});}catch{}
  if(g!==epoch||entering||leaving||state.phase!=="ready"||state.character.gameId!==gameId)throw Error("authentication_required");
  return result;
 }});
 const shopTransport=createShopClient({apiOrigin,fetchImpl,getCredentials:session.getCredentials});
 const shop=Object.freeze({async catalog(){if(state.phase!=="ready"||entering||leaving)throw Error("authentication_required");return shopTransport.catalog();},async purchase(templateId,requestId){if(state.phase!=="ready"||entering||leaving)throw Error("authentication_required");return shopTransport.purchase(templateId,requestId);}});
 const v04Transport=enableV04===true?createV04Client({apiOrigin,fetchImpl,getCredentials:session.getCredentials}):null;
 const v04=v04Transport?Object.freeze(Object.fromEntries(["boss","potion","forge","craft","daily","chronicle"].map(key=>[key,async(...args)=>{
  if(state.phase!=="ready"||entering||leaving)throw Error("authentication_required");
  const g=epoch,gameId=state.character.gameId;
  const result=await v04Transport[key](...args);
  if(g!==epoch||entering||leaving||state.phase!=="ready"||state.character.gameId!==gameId)throw Error("authentication_required");
  return result;
 }]))):null;
 const trainingTransport=enableTraining===true?createTrainingClient({apiOrigin,fetchImpl,getCredentials:session.getCredentials}):null;
 const training=trainingTransport?Object.freeze({async train(requestId){
  if(state.phase!=="ready"||entering||leaving)throw Error("authentication_required");
  const g=epoch,gameId=state.character.gameId;
  const result=await trainingTransport.train(requestId);
  if(g!==epoch||entering||leaving||state.phase!=="ready"||state.character.gameId!==gameId)throw Error("authentication_required");
  return result;
 }}):null;
 async function readCharacter(){
  if(state.phase!=="ready"||entering||leaving)throw Error("authentication_required");
  const g=epoch,gameId=state.character.gameId;
  const character=await characterReader.read();
  if(g!==epoch||entering||leaving||state.phase!=="ready"||character?.gameId!==gameId||state.character.gameId!==gameId)throw Error("authentication_required");
  publish({...state,character});return character;
 }
 return Object.freeze({readCharacter,inventory,wallet,quests,shop,hunt,...(v04?{v04}:{}),...(training?{training}:{}),enter,refresh:enter,logout,register:(name,form)=>{if(!entering&&!leaving)return controller.register(name,form);},hasSession:()=>!!session.getCredentials(),getState:()=>state});
}
