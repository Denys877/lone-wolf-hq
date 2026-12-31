import {craftActions} from "./closed-alpha-craft.mjs";
import {alphaActions} from "./alpha-actions.mjs";
import {renderAlphaRegistration} from "./alpha-registration.mjs";
import {createGameEntry} from "./game-entry.mjs";
import {mountPresence} from "./presence.mjs";
import {mountServerGame} from "./server-game-view.mjs";
const testOrigin="https://muuljcthjwwcmahyryry.supabase.co/functions/v1/clan-empire-alpha";
export async function startAlpha(options){
 if(options.enabled!==true||options.apiOrigin!==testOrigin)throw Error("alpha_disabled");
 return startConfiguredAlpha(options);
}
// Deliberately separate gate: no Supabase, HQ, cross-origin API or preview fallback.
export async function startIsolatedAlpha(options){
 const location=options.doc?.location;
 if(options.enabled!==true||location?.protocol!=="https:"||location.pathname!=="/clan-empire-test/"||options.apiOrigin!==location.origin||location.hostname==="supabase.co"||location.hostname?.endsWith(".supabase.co"))throw Error("alpha_disabled");
 return startConfiguredAlpha({...options,lifecycle:options.doc.defaultView,enableTraining:true,enableDaily:true,enableBosses:false,enablePresence:true,enableAtomicSnapshotV2:true,getActions:craftActions});
}
export const COMPLAINT_MS=6000;
async function startConfiguredAlpha({doc,lifecycle,enableTraining=false,enableDaily=false,enableBosses=false,enablePresence=false,enableAtomicSnapshot=false,enableAtomicSnapshotV2=false,apiOrigin,getTelegramProof,storage,fetchImpl=fetch,getActions=()=>[]}){
 const status=doc.getElementById("alpha-status"),lang=doc.getElementById("lang");
 let view=null,presence=null,closed=false;
 // The word about a failed tap leaves by itself: the game has long moved on.
 let leaving=null;
 function complain(text){
  status.textContent=text;clearTimeout(leaving);
  leaving=setTimeout(()=>{if(!closed&&status.textContent===text)status.textContent="";},COMPLAINT_MS);leaving?.unref?.();
 }
 const entry=createGameEntry({apiOrigin,getTelegramProof,fetchImpl,enableV04:true,enableTraining,enableAtomicSnapshot,enableAtomicSnapshotV2,onState:s=>{
  if(closed)return;
  status.textContent=["ready","new","idle"].includes(s.phase)?"":
   (({ru:{loading:"Загрузка…",error:"Не удалось войти"},uk:{loading:"Завантаження…",error:"Не вдалося увійти"},fr:{loading:"Chargement…",error:"Connexion impossible"},zh:{loading:"加载中……",error:"无法登录"},ar:{loading:"جارٍ التحميل...",error:"تعذر الدخول"}})[lang?.value]??{loading:"Loading…",error:"Could not sign in"})[s.phase]??"";
  if(s.phase!=="ready"&&view){view.close();view=null;presence?.close();presence=null;}
 }});
 const registrationRoot=doc.getElementById("registration-panel");
 let handle;
 function drawRegistration(){if(handle&&entry.getState().phase==="new")renderAlphaRegistration(registrationRoot,{session:handle,language:lang.value});}
 const onLanguage=()=>{view?.setLanguage(lang.value);presence?.setLanguage(lang.value);if(!registrationRoot.querySelector("button:disabled"))drawRegistration();};
 lang.addEventListener("change",onLanguage);
 async function mountReady(){
  if(!closed&&!view&&entry.getState().phase==="ready"){
   view=mountServerGame({doc,entry,storage,inventoryRoot:doc.getElementById("inventory-panel"),actionRoot:doc.getElementById("action-panel"),language:lang.value,getActions:(snapshot,language)=>[...alphaActions(snapshot,language,{enableDaily,enableBosses}),...getActions(snapshot,language)],onError:()=>complain(({ru:"Не получилось. Попробуй ещё раз",uk:"Не вийшло. Спробуй ще раз",en:"Action failed",ar:"تعذر تنفيذ العملية",zh:"操作失败",fr:"L’action a échoué"})[lang.value]??"Action failed")});
   if(enablePresence)presence=mountPresence({doc,root:doc.getElementById("online"),language:lang.value,ping:entry.v04?.online,onInvite:code=>{const b=doc.getElementById("invite");if(b)b.dataset.code=code??"";},onCount:n=>view?.setOnline?.(n),ready:()=>!entry.retryAfterSeconds()});
   await view.refresh();
  }
 }
 // A cached page may resume. Only revoke on final departure, never on backgrounding.
 function onHide(event){if(!event.persisted)void close().catch(()=>{});}
 async function close(){
  if(closed)return;
  closed=true;
  lifecycle?.removeEventListener("pagehide",onHide);
  lang.removeEventListener("change",onLanguage);
  const revoke=entry.logout();
  try{registrationRoot.replaceChildren();registrationRoot.hidden=true;view?.close();presence?.close();}
  finally{await revoke;}
 }
 lifecycle?.addEventListener("pagehide",onHide);
 try{
  handle=Object.freeze({getState:entry.getState,loaded:()=>!!view?.loaded(),
   // The same signed-in session asks again: Telegram's proof works only once.
   async retry(){
    if(closed)throw Error("authentication_required");
    if(entry.getState().phase==="error")await entry.enter();
    if(view)await view.refresh();else await mountReady();
    if(!closed)drawRegistration();
   },canRetry:()=>!closed&&entry.hasSession(),
   async register(nickname,form){if(closed||entry.getState().phase!=="new")throw Error("registration_unavailable");await entry.register(nickname,form);await mountReady();return entry.getState();},close});
  await entry.enter();
  if(lifecycle&&entry.getState().phase==="error"&&!entry.hasSession()){
   const failed=entry.getState();
   await close();
   return Object.freeze({getState:()=>failed,close});
  }
  await mountReady();
  if(!closed)drawRegistration();
  return handle;
 }catch(e){await close().catch(()=>{});throw e;}

}
