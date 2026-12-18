// Disabled until the new server endpoint is deployed and verified.
(()=>{
"use strict";
const endpoint="https://ncbsueoengjrqeovushl.supabase.co/functions/v1/estate-read";
let pending=null,lastAttempt=0,lastIdentity=null;
function enabled(){return document.getElementById("lw-estates")?.dataset.readEnabled==="true";}
async function deadline(promise,ms){
 let timer;
 try{return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("timeout")),ms);})]);}
 finally{clearTimeout(timer);}
}
async function load(auth){
 const session=window.LWMultiSession;
 if(!auth||!session){window.lwEstateApplyReadModel(null);return false;}
 try{
  await deadline(session.start(),12000);
  if(!enabled()||window.Telegram?.WebApp?.initData!==auth)throw Error("stale_identity");
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),15000);
  try{
   const response=await fetch(endpoint,{method:"POST",headers:{"x-telegram-init-data":auth,"x-lw-session":session.credential()},cache:"no-store",signal:controller.signal});
   if(!response.ok)throw Error("read_denied");
   const result=await response.json();
   if(window.Telegram?.WebApp?.initData!==auth||!enabled()||result.ok!==true)throw Error("stale_identity");
   return window.lwEstateApplyReadModel(result.snapshot);
  }finally{clearTimeout(timer);}
 }catch{window.lwEstateApplyReadModel(null);return false;}
}
window.lwEstateRefresh=()=>{
 const auth=window.Telegram?.WebApp?.initData||null;
 if(auth!==lastIdentity){lastIdentity=auth;lastAttempt=0;window.lwEstateApplyReadModel(null);}
 if(!enabled()||!auth){window.lwEstateApplyReadModel(null);return Promise.resolve(false);}
 if(pending)return pending;
 if(Date.now()-lastAttempt<5000)return Promise.resolve(false);
 lastAttempt=Date.now();
 pending=load(auth).finally(()=>{pending=null;});
 return pending;
};
// Separate opt-in: purchases remain disabled even when read-only rollout starts.
let purchasePending=false, retryQuote=null;
window.lwEstatePurchaseAvailable=()=>enabled()&&document.getElementById("lw-estates")?.dataset.upgradeEnabled==="true"&&!purchasePending;
window.lwEstatePurchase=async(building,level,cost)=>{
 if(!window.lwEstatePurchaseAvailable())return false;
 const auth=window.Telegram?.WebApp?.initData,session=window.LWMultiSession;
 if(!auth||!session||!Number.isInteger(level)||level<1||level>4||!Number.isInteger(cost)||cost<1)return false;
 const lang=document.documentElement.lang;
 const msg=lang==="en"?["Confirm upgrade for "," fangs?","Result unknown. Refresh before retrying.","Upgrade rejected. Refresh and check the price."]:lang==="uk"||lang==="ua"?["Підтвердити покращення за "," іклів?","Результат невідомий. Оновіть дані перед повтором.","Покращення відхилено. Перевірте ціну."]:["Подтвердить улучшение за "," клыков?","Результат неизвестен. Обновите данные перед повтором.","Улучшение отклонено. Проверьте цену."];
 if(!window.confirm(msg[0]+cost+msg[1]))return false;
 const key=JSON.stringify([auth,building,level,cost]);
 if(!retryQuote||retryQuote.key!==key)retryQuote={key,event:crypto.randomUUID()};
 const event=retryQuote.event;
 purchasePending=true;window.lwEstateRender?.();
 let success=false;
 try{
  await deadline(session.start(),12000);
  if(window.Telegram?.WebApp?.initData!==auth||!enabled()||document.getElementById("lw-estates")?.dataset.upgradeEnabled!=="true")throw Error("stale");
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
  try{
   const response=await fetch(endpoint.replace(/estate-read$/,"estate-upgrade"),{method:"POST",headers:{"Content-Type":"application/json","x-telegram-init-data":auth,"x-lw-session":session.credential()},body:JSON.stringify({building,level,cost,event}),cache:"no-store",signal:controller.signal});
   const data=await response.json();
   if(window.Telegram?.WebApp?.initData!==auth)throw Error("stale");
   if(response.ok&&data.ok===true&&data.level===level+1){success=true;retryQuote=null;}
   else if(response.status===409||response.status===403||response.status===400){retryQuote=null;window.alert(msg[3]);}
   else throw Error("unknown");
  }finally{clearTimeout(timer);}
 }catch{window.alert(msg[2]);}
 finally{
  window.lwEstateApplyReadModel(null);
  if(pending)await pending;
  lastAttempt=0;await window.lwEstateRefresh();
  purchasePending=false;window.lwEstateRender?.();
 }
 return success;
};
function init(){
 if(!enabled())return;
 void window.lwEstateRefresh();
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)void window.lwEstateRefresh();});
 window.addEventListener("online",()=>void window.lwEstateRefresh());
 for(const id of ["home","profile"]){
  const el=document.getElementById(id);
  if(el)new MutationObserver(()=>{if(el.classList.contains("active"))void window.lwEstateRefresh();}).observe(el,{attributes:true,attributeFilter:["class"]});
 }
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
