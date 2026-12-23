import {createRequestWindow} from "./request-window.mjs";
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
 const requests=createRequestWindow({fetchImpl,now});
 const session=createTelegramSessionClient({apiOrigin,getTelegramProof,fetchImpl:requests.request,now});
 let state=Object.freeze({phase:"idle",character:null,error:null}),epoch=0,entering=false,leaving=false;
 function publish(next){state=Object.freeze({...next});onState(state);}
 const transport={apiOrigin,getCredentials:session.getCredentials,async fetchImpl(url,options){
  const {proof}=JSON.parse(options.body);
  // Individual clients await credentials before dispatch. Logout or expiry
  // can happen in that gap, so never send a captured stale bearer.
  if(leaving||typeof proof!=="string"||session.getCredentials()?.proof!==proof)throw Error("authentication_required");
  const response=await requests.request(url,options);
  if(response.status===401)session.invalidate(proof);
  return response;
 }};
 const controller=createRegistrationController({client:createCharacterClient(transport),onState:publish});
 async function enter(){
  if(entering||leaving||state.phase==="loading")return;
  const g=epoch;entering=true;publish({phase:"loading",character:null,error:null});
  try{if(requests.seconds()>0)throw Error("rate_limited");await session.login();if(g===epoch)await controller.load();}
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
 // A new login can belong to the same character. Bind outstanding calls
 // to the session as well as the character so old replies cannot leak through.
 function scoped(client){
  return Object.freeze(Object.fromEntries(Object.entries(client).map(([key,call])=>[key,async(...args)=>{
   const g=epoch,gameId=state.character?.gameId,proof=session.getCredentials()?.proof;
   function check(){
    if(!proof||g!==epoch||entering||leaving||state.phase!=="ready"||state.character.gameId!==gameId||
       session.getCredentials()?.proof!==proof)throw Error("authentication_required");
   }
   check();
   try{return await call(...args);}finally{check();}
  }])));
 }
 const inventory=scoped(createInventoryClient(transport));
 const wallet=scoped(createWalletClient(transport));
 const characterReader=scoped(createCharacterClient(transport));
 const questTransport=scoped(createQuestClient(transport));
 const quests=Object.freeze({list:questTransport.list,async claim(id){
  const result=await questTransport.claim(id);
  await readCharacter();
  return result;
 }});
 const huntTransport=scoped(createHuntClient(transport));
 // The server game session refreshes the entire snapshot after a mutation.
 // Legacy hunt panels still need the character-only refresh below.
 const hunt=Object.freeze({resolve:huntTransport.hunt,async hunt(enemyId,requestId){
  if(state.phase!=="ready"||entering||leaving)throw Error("authentication_required");
  const g=epoch,gameId=state.character.gameId;
  const result=await huntTransport.hunt(enemyId,requestId);
  if(g!==epoch||entering||leaving||state.phase!=="ready"||state.character.gameId!==gameId)throw Error("authentication_required");
  // A committed battle must not be reported as failed solely because refresh failed.
  try{const character=await characterReader.read();if(g===epoch&&!entering&&!leaving&&state.phase==="ready"&&character?.gameId===gameId)publish({...state,character});}catch{}
  if(g!==epoch||entering||leaving||state.phase!=="ready"||state.character.gameId!==gameId)throw Error("authentication_required");
  return result;
 }});
 const shop=scoped(createShopClient(transport));
 const v04=enableV04===true?scoped(createV04Client(transport)):null;
 const training=enableTraining===true?scoped(createTrainingClient(transport)):null;
 async function readCharacter(){
  if(state.phase!=="ready"||entering||leaving)throw Error("authentication_required");
  const g=epoch,gameId=state.character.gameId;
  const character=await characterReader.read();
  if(g!==epoch||entering||leaving||state.phase!=="ready"||character?.gameId!==gameId||state.character.gameId!==gameId)throw Error("authentication_required");
  publish({...state,character});return character;
 }
 return Object.freeze({retryAfterSeconds:requests.seconds,readCharacter,inventory,wallet,quests,shop,hunt,...(v04?{v04}:{}),...(training?{training}:{}),enter,refresh:enter,logout,register:(name,form)=>{if(!entering&&!leaving)return controller.register(name,form);},hasSession:()=>!!session.getCredentials(),sessionStamp:session.getSessionStamp,getState:()=>state});
}
