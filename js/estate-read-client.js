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
