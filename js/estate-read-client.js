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
function renderEconomy(){window.lwEstateRender?.();window.lwCosmeticsRender?.();}
window.lwEstatePurchaseAvailable=()=>enabled()&&document.getElementById("lw-estates")?.dataset.upgradeEnabled==="true"&&!purchasePending&&!window.lwEstateTreasury?.();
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
 purchasePending=true;renderEconomy();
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
  purchasePending=false;renderEconomy();
 }
 return success;
};
// Treasury writes are separately disabled until the trusted server is deployed.
let treasuryRetry=null;
const treasuryStorageKey=auth=>{
 try{const id=JSON.parse(new URLSearchParams(auth).get("user")||"null")?.id;return Number.isSafeInteger(id)&&id>0?"lw:treasury:pending:v1:"+id:null;}catch{return null;}
};
function validTreasuryRecord(r){
 if(!r||typeof r.event!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(r.event)||!r.input)return false;
 const x=r.input,keys=Object.keys(x).sort().join(","),positive=n=>Number.isInteger(n)&&n>0&&n<=2147483647;
 return x.action==="contribute"?keys==="action,amount"&&positive(x.amount):x.action==="upgrade"&&keys==="action,building,cost,level"&&window.LWEstateCatalog?.some(b=>b.id===x.building)&&Number.isInteger(x.level)&&x.level>=1&&x.level<=4&&positive(x.cost);
}
function restoreTreasury(auth){
 if(treasuryRetry?.auth===auth)return treasuryRetry;
 const key=treasuryStorageKey(auth);if(!key)return null;
 try{const r=JSON.parse(window.localStorage.getItem(key)||"null");return validTreasuryRecord(r)?{...r,auth}:null;}catch{return null;}
}
function persistTreasury(record){
 const key=treasuryStorageKey(record.auth);if(!key)return false;
 try{window.localStorage.setItem(key,JSON.stringify({input:record.input,event:record.event}));return true;}catch{return false;}
}
function clearTreasury(auth){
 const key=treasuryStorageKey(auth);
 try{if(key)window.localStorage.removeItem(key);}catch{}
 treasuryRetry=null;
}
const treasuryEnabled=()=>enabled()&&document.getElementById("lw-estates")?.dataset.treasuryWriteEnabled==="true";
window.lwEstateTreasuryAvailable=()=>treasuryEnabled()&&!purchasePending&&!!window.lwEstateTreasury?.();
window.lwEstateTreasuryRetry=()=>{const r=restoreTreasury(window.Telegram?.WebApp?.initData);return r?{...r.input}:null;};
window.lwEstateTreasurySubmit=async(input)=>{
 if(!window.lwEstateTreasuryAvailable())return false;
 const auth=window.Telegram?.WebApp?.initData,session=window.LWMultiSession;
 if(!auth||!session||!input)return false;
 const old=window.lwEstateTreasuryRetry();
 const retry=old&&JSON.stringify(old)===JSON.stringify(input);
 if(old&&!retry)return false;
 if(input.action==="contribute"){
  if(!Number.isInteger(input.amount)||input.amount<1||input.amount>2147483647||(!retry&&input.amount>window.lwEstateBalance()))return false;
 }else if(input.action==="upgrade"){
  if(!window.LWEstateCatalog?.some(b=>b.id===input.building)||!Number.isInteger(input.level)||input.level<1||input.level>4||!Number.isInteger(input.cost)||input.cost<1||input.cost>2147483647||(!retry&&input.cost>window.lwEstateTreasury().balance))return false;
 }else return false;
 const lang=document.documentElement.lang;
 const l=lang==="en"?["Confirm treasury operation: "," fangs?","Result unknown. Retry the same operation.","Operation rejected. Check balance."]:lang==="uk"||lang==="ua"?["Підтвердити операцію казни: "," іклів?","Результат невідомий. Повторіть ту саму операцію.","Операцію відхилено. Перевірте баланс."]:["Подтвердить операцию казны: "," клыков?","Результат неизвестен. Повторите ту же операцию.","Операция отклонена. Проверьте баланс."];
 if(!window.confirm(l[0]+(input.amount??input.cost)+l[1]))return false;
 if(retry)treasuryRetry=restoreTreasury(auth);
 else treasuryRetry={auth,input:{...input},event:crypto.randomUUID()};
 if(!persistTreasury(treasuryRetry)){treasuryRetry=null;window.alert(lang==="en"?"Local recovery storage unavailable. Operation not sent.":lang==="uk"||lang==="ua"?"Сховище відновлення недоступне. Операцію не надіслано.":"Хранилище восстановления недоступно. Операция не отправлена.");return false;}
 const event=treasuryRetry.event;
 purchasePending=true;renderEconomy();let success=false;
 try{
  await deadline(session.start(),12000);
  if(!treasuryEnabled()||window.Telegram?.WebApp?.initData!==auth)throw Error("stale");
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
  try{
   const res=await fetch(endpoint.replace(/estate-read$/,"estate-treasury"),{method:"POST",headers:{"Content-Type":"application/json","x-telegram-init-data":auth,"x-lw-session":session.credential()},body:JSON.stringify({...input,event}),cache:"no-store",signal:controller.signal});
   const data=await res.json();
   if(window.Telegram?.WebApp?.initData!==auth||!treasuryEnabled())throw Error("stale");
   if(res.ok&&data.ok===true&&(input.action==="contribute"?typeof data.applied==="boolean":data.level===input.level+1)){success=true;clearTreasury(auth);}
   else if([400,403,409,423].includes(res.status)){clearTreasury(auth);window.alert(l[3]);}
   else throw Error("unknown");
  }finally{clearTimeout(timer);}
 }catch{window.alert(l[2]);}
 finally{
  window.lwEstateApplyReadModel(null);
  if(pending)await pending;
  lastAttempt=0;await window.lwEstateRefresh();
  purchasePending=false;renderEconomy();
 }
 return success;
};
// Personal cosmetics share the same in-flight currency lock as treasury and estates.
let cosmeticRetry=null;
const cosmeticStorageKey=auth=>treasuryStorageKey(auth)?.replace("lw:treasury:","lw:cosmetic:")??null;
function validCosmeticRecord(r){
 const x=r?.input;
 return !!x&&Object.keys(x).sort().join(",")==="action,cost,item"&&x.action==="buy"&&typeof x.item==="string"&&["frame-bronze","frame-silver","frame-gold","crest-moon","crest-forest","ornament-rune"].includes(x.item)&&Number.isInteger(x.cost)&&x.cost>0&&x.cost<=2147483647&&typeof r.event==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(r.event);
}
function restoreCosmetic(auth){
 if(cosmeticRetry?.auth===auth)return cosmeticRetry;
 const key=cosmeticStorageKey(auth);if(!key)return null;
 try{const r=JSON.parse(window.localStorage.getItem(key)||"null");return validCosmeticRecord(r)?{...r,auth}:null;}catch{return null;}
}
function persistCosmetic(r){
 const key=cosmeticStorageKey(r.auth);if(!key||!validCosmeticRecord(r))return false;
 try{window.localStorage.setItem(key,JSON.stringify({input:r.input,event:r.event}));return true;}catch{return false;}
}
function clearCosmetic(auth){
 const key=cosmeticStorageKey(auth);try{if(key)window.localStorage.removeItem(key);}catch{}
 cosmeticRetry=null;
}
window.lwCosmeticsRetry=()=>{const r=restoreCosmetic(window.Telegram?.WebApp?.initData);return r?{...r.input}:null;};
const cosmeticsEnabled=()=>enabled()&&document.getElementById("lw-profile-cosmetics")?.dataset.enabled==="true"&&document.getElementById("lw-profile-cosmetics")?.dataset.writeEnabled==="true";
window.lwCosmeticsAvailable=()=>cosmeticsEnabled()&&!purchasePending&&window.lwEstateBalance()!==null;
window.lwCosmeticsSubmit=async(input)=>{
 if(!window.lwCosmeticsAvailable()||!input)return false;
 const auth=window.Telegram?.WebApp?.initData,session=window.LWMultiSession;
 if(!auth||!session)return false;
 const old=restoreCosmetic(auth);
 const retry=!!old&&input.action==="buy"&&input.item===old.input.item&&input.cost===old.input.cost&&Object.keys(input).sort().join(",")==="action,cost,item";
 if(old&&!retry)return false;
 if(!retry&&!window.lwCosmeticsAllows?.(input))return false;
 const lang=document.documentElement.lang.replace(/^ua$/,"uk").split("-")[0];
 const l=lang==="en"?["Buy for "," fangs?","Result unknown. Refresh or retry.","Operation rejected."]:lang==="uk"?["Купити за "," іклів?","Результат невідомий. Оновіть або повторіть.","Операцію відхилено."]:["Купить за "," клыков?","Результат неизвестен. Обновите или повторите.","Операция отклонена."];
 let body={...input};
 if(input.action==="buy"){
  if((!retry&&input.cost>window.lwEstateBalance())||!window.confirm(l[0]+input.cost+l[1]))return false;
  cosmeticRetry=retry?old:{auth,input:{action:"buy",item:input.item,cost:input.cost},event:crypto.randomUUID()};
  if(!persistCosmetic(cosmeticRetry)){cosmeticRetry=null;window.alert(lang==="en"?"Recovery storage unavailable. Purchase not sent.":lang==="uk"?"Сховище відновлення недоступне. Покупку не надіслано.":"Хранилище восстановления недоступно. Покупка не отправлена.");return false;}
  body={...cosmeticRetry.input,event:cosmeticRetry.event};
 }
 purchasePending=true;renderEconomy();let success=false;
 try{
  await deadline(session.start(),12000);
  if(!cosmeticsEnabled()||window.Telegram?.WebApp?.initData!==auth)throw Error("stale");
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
  try{
   const res=await fetch(endpoint.replace(/estate-read$/,"profile-cosmetics"),{method:"POST",headers:{"Content-Type":"application/json","x-telegram-init-data":auth,"x-lw-session":session.credential()},body:JSON.stringify(body),cache:"no-store",signal:controller.signal});
   const data=await res.json();
   if(window.Telegram?.WebApp?.initData!==auth||!cosmeticsEnabled())throw Error("stale");
   if(res.ok&&data.ok===true&&(input.action==="equip"||typeof data.applied==="boolean")){success=true;if(input.action==="buy")clearCosmetic(auth);}
   else if([400,403,409,423].includes(res.status)){if(input.action==="buy")clearCosmetic(auth);window.alert(l[3]);}
   else throw Error("unknown");
  }finally{clearTimeout(timer);}
 }catch{window.alert(l[2]);}
 finally{
  window.lwEstateApplyReadModel(null);
  if(pending)await pending;
  lastAttempt=0;await window.lwEstateRefresh();
  purchasePending=false;renderEconomy();
 }
 return success;
};
function init(){
 if(!enabled())return;
 void window.lwEstateRefresh();
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)void window.lwEstateRefresh();});
 window.addEventListener("online",()=>void window.lwEstateRefresh());
 for(const id of ["home","profile","estates"]){
  const el=document.getElementById(id);
  if(el)new MutationObserver(()=>{if(el.classList.contains("active"))void window.lwEstateRefresh();}).observe(el,{attributes:true,attributeFilter:["class"]});
 }
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
