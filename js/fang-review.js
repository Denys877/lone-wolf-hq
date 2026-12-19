// Post-approval command controls. Existing match approval and upload stay independent.
(()=>{
"use strict";
const enabled=()=>document.getElementById("admin")?.dataset.fangReviewEnabled==="true";
const endpoint="https://ncbsueoengjrqeovushl.supabase.co/functions/v1/fang-review";
const identity=()=>window.Telegram?.WebApp?.initData||"";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const valid=x=>!!x&&Object.keys(x).sort().join(",")==="kind,report,source"&&["single","compact"].includes(x.source)&&["unique","joint","decline_unique","decline_joint"].includes(x.kind)&&typeof x.report==="string"&&uuid.test(x.report);
const key=auth=>{try{const id=JSON.parse(new URLSearchParams(auth).get("user")||"null")?.id;return Number.isSafeInteger(id)&&id>0?"lw:fang-review:pending:v1:"+id:null;}catch{return null;}};
const same=(a,b)=>a&&b&&a.source===b.source&&a.report===b.report&&a.kind===b.kind;
function read(auth){try{const k=key(auth),x=k?JSON.parse(window.localStorage.getItem(k)||"null"):null;return valid(x)?x:null;}catch{return null;}}
function save(auth,x){try{const k=key(auth);if(!k||!valid(x))return false;window.localStorage.setItem(k,JSON.stringify(x));return true;}catch{return false;}}
function clear(auth,x){try{const k=key(auth);if(k&&same(read(auth),x))window.localStorage.removeItem(k);}catch{}}
function labels(){
 const lang=document.documentElement.lang;
 return lang==="en"?["Confirm unique screenshot","Confirm joint match","Reward granted","Already granted","Not confirmed. Retry if needed.","Confirm reward?","Unconfirmed reward","Retry confirmation","Recovery storage unavailable. Request not sent.","Resolve the previous confirmation first.","Single screenshot","Five-match report"]:lang==="uk"||lang==="ua"?["Підтвердити унікальний скриншот","Підтвердити спільний матч","Нагороду нараховано","Вже нараховано","Не підтверджено. За потреби повторіть.","Підтвердити нагороду?","Непідтверджена нагорода","Повторити підтвердження","Сховище відновлення недоступне. Запит не надіслано.","Спочатку завершіть попереднє підтвердження.","Один скриншот","Звіт п’яти матчів"]:["Подтвердить уникальный скриншот","Подтвердить совместный матч","Награда начислена","Уже начислено","Не подтверждено. При необходимости повторите.","Подтвердить награду?","Неподтверждённая награда","Повторить подтверждение","Хранилище восстановления недоступно. Запрос не отправлен.","Сначала завершите предыдущее подтверждение.","Один скриншот","Отчёт пяти матчей"];
}
function decisionLabel(kind){
 const l=labels(),lang=document.documentElement.lang;
 const base=l[kind.endsWith("unique")?0:1];
 return kind.startsWith("decline_")?(lang==="en"?"Decline: ":lang==="uk"||lang==="ua"?"Відхилити: ":"Отклонить: ")+base:base;
}
let inFlight=false;
async function submit(auth,input){
 const l=labels(),session=window.LWMultiSession;
 if(inFlight||!enabled()||!auth||identity()!==auth||!session||!valid(input))return {message:l[4]};
 const old=read(auth);if(old&&!same(old,input))return {message:l[9]};
 if(!save(auth,input))return {message:l[8]};
 inFlight=true;renderRecovery();
 const controller=new AbortController();let timer;
 try{
  await Promise.race([session.start(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("timeout")),12000);})]);clearTimeout(timer);
  if(!enabled()||identity()!==auth)throw Error("identity");
  timer=setTimeout(()=>controller.abort(),15000);
  const res=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json","x-telegram-init-data":auth,"x-lw-session":session.credential()},body:JSON.stringify(input),cache:"no-store",signal:controller.signal});
  const d=await res.json();if(!enabled()||identity()!==auth)throw Error("unconfirmed");
  if(res.status===409&&d?.ok===false){
   const lang=document.documentElement.lang;
   const messages={
    ineligible_report:["Отчёт не подходит для награды: проверьте дату запуска, статус и скриншот. Клыки не начислены.","Звіт не відповідає умовам нагороди: перевірте дату запуску, статус і скриншот. Ікла не нараховано.","Report is not eligible: check launch date, status and screenshot. No fangs granted."],
    already_awarded:["Награда уже начислена. Отменить её этим действием нельзя.","Нагороду вже нараховано. Скасувати її цією дією неможливо.","Reward already granted. This action cannot reverse it."],
    already_declined:["Награда ранее отклонена. Повторное начисление запрещено.","Нагороду раніше відхилено. Повторне нарахування заборонено.","Reward was declined. Re-awarding is not allowed."]
   };
   if(Object.prototype.hasOwnProperty.call(messages,d.error)){
    clear(auth,input);
    return {terminal:true,message:messages[d.error][lang==="en"?2:lang==="uk"||lang==="ua"?1:0]};
   }
  }
  if(!res.ok||d.ok!==true||typeof d[input.kind.startsWith("decline_")?"declined":"awarded"]!=="boolean")throw Error("unconfirmed");
  clear(auth,input);
  const lang=document.documentElement.lang;
  return {done:true,message:input.kind.startsWith("decline_")?(lang==="en"?"Decline recorded":lang==="uk"||lang==="ua"?"Відмову записано":"Отказ сохранён"):d.awarded?l[2]:l[3]};
 }catch{return {message:l[4]};}
 finally{clearTimeout(timer);inFlight=false;renderRecovery();}
}
function node(tag,text){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;}
function renderRecovery(){
 const root=document.getElementById("lw-fang-recovery");if(!root)return;
 const auth=identity(),input=enabled()&&auth?read(auth):null;root.hidden=!input;root.replaceChildren();if(!input)return;
 const l=labels(),label=decisionLabel(input.kind);
 const status=node("p");status.setAttribute("role","status");
 const b=node("button",l[7]);b.type="button";b.disabled=inFlight;
 b.onclick=async()=>{if(inFlight||identity()!==auth||!enabled()||!same(read(auth),input)||!window.confirm(label+" — "+l[5]))return;const result=await submit(auth,input);if(identity()===auth){if(result.done||result.terminal){root.hidden=false;root.replaceChildren(node("p",result.message));}else{const current=root.children[root.children.length-1];if(current)current.textContent=result.message;}}};
 const lang=document.documentElement.lang;
 const discardLabels=lang==="en"?["Remove recovery record","Remove only the local recovery record? This does not cancel a reward already granted."]:lang==="uk"||lang==="ua"?["Видалити запис відновлення","Видалити лише локальний запис? Це не скасовує вже нараховану нагороду."]:["Удалить запись восстановления","Удалить только локальную запись? Это не отменяет уже начисленную награду."];
 const discard=node("button",discardLabels[0]);discard.type="button";discard.disabled=inFlight;
 discard.onclick=()=>{if(inFlight||identity()!==auth||!enabled()||!same(read(auth),input)||!window.confirm(discardLabels[1]))return;clear(auth,input);renderRecovery();};
 root.append(node("strong",l[6]),node("p",l[input.source==="single"?10:11]+" · "+input.report.slice(-8)+" · "+label),b,discard,status);
}
window.lwFangRecoveryRender=renderRecovery;
window.lwFangQueueDecide=async(input)=>{
 const auth=identity();
 if(!valid(input)||!enabled()||!auth||inFlight||!window.confirm(decisionLabel(input.kind)+" — "+labels()[5]))return null;
 return submit(auth,input);
};
window.lwMountFangReview=(parent,source,report)=>{
 if(!enabled()||!valid({source,report,kind:"unique"}))return false;
 const auth=identity(),l=labels(),box=node("div");box.className="lw-fang-review";
 const status=node("p");status.setAttribute("role","status");let busy=false;const buttons=[];
 for(const [kind,label] of [["unique",l[0]],["joint",l[1]]]){
  const button=node("button",label);button.type="button";
  button.onclick=async()=>{
   if(busy||inFlight||button.disabled||button.dataset.fangDone==="true"||!enabled()||identity()!==auth||!window.confirm(label+" — "+l[5]))return;
   busy=true;for(const b of buttons)b.disabled=true;
   try{const result=await submit(auth,{source,report,kind});status.textContent=result.message;if(result.done||result.terminal){button.dataset.fangDone="true";button.textContent=label+" · "+result.message;}}
   finally{busy=false;for(const b of buttons)b.disabled=b.dataset.fangDone==="true";}
  };
  buttons.push(button);box.append(button);
 }
 box.append(status);parent.append(box);return true;
};
function init(){renderRecovery();const admin=document.getElementById("admin");if(admin)new MutationObserver(renderRecovery).observe(admin,{attributes:true,attributeFilter:["class","data-fang-review-enabled"]});document.addEventListener("visibilitychange",renderRecovery);new MutationObserver(renderRecovery).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
