// Independent, opt-in command queue. Never modifies upload or PTS.
(()=>{
"use strict";
const endpoint="https://ncbsueoengjrqeovushl.supabase.co/functions/v1/fang-review";
const auth=()=>window.Telegram?.WebApp?.initData||"";
const enabled=()=>document.getElementById("admin")?.dataset.fangReviewEnabled==="true";
let busy=false,version=0;
function node(tag,text){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;}
function words(){const l=document.documentElement.lang;return l==="en"?["Reward queue","Load / refresh","No pending reports","Single screenshot","Five-match report","Unique screenshot","Joint match","Pending","Awarded","Declined","Award","Decline","More reports remain. Resolve this page and refresh.","Queue unavailable."]:l==="uk"||l==="ua"?["Черга нагород","Завантажити / оновити","Немає звітів для розгляду","Один скриншот","Звіт п’яти матчів","Унікальний скриншот","Спільний матч","Очікує","Нагороджено","Відхилено","Нагородити","Відхилити","Є ще звіти. Розгляньте цю сторінку та оновіть.","Черга недоступна."]:["Очередь наград","Загрузить / обновить","Нет отчётов для рассмотрения","Один скриншот","Отчёт пяти матчей","Уникальный скриншот","Совместный матч","Ожидает","Награждён","Отклонён","Наградить","Отклонить","Есть ещё отчёты. Рассмотрите эту страницу и обновите.","Очередь недоступна."];}
function root(){return document.getElementById("lw-fang-queue");}
function reset(){const el=root();if(!el)return;version++;el.hidden=!enabled();el.replaceChildren();if(!enabled())return;const l=words(),b=node("button",l[1]);b.type="button";b.onclick=load;el.append(node("h3",l[0]),b);}
async function load(){
 const el=root(),identity=auth(),session=window.LWMultiSession;
 if(!el||!enabled()||!identity||!session||busy)return;
 busy=true;const requestVersion=++version,l=words(),controller=new AbortController();let timer;
 try{
  await Promise.race([session.start(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("timeout")),12000);})]);clearTimeout(timer);
  if(!enabled()||auth()!==identity||version!==requestVersion)return;
  timer=setTimeout(()=>controller.abort(),15000);
  const res=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json","x-telegram-init-data":identity,"x-lw-session":session.credential()},body:JSON.stringify({action:"queue"}),cache:"no-store",signal:controller.signal});
  const data=await res.json();if(!enabled()||auth()!==identity||version!==requestVersion)return;
  const q=data.queue;if(!res.ok||data.ok!==true||!Array.isArray(q?.reports)||q.reports.length>50)throw Error("queue");
  reset();const pageVersion=version;
  if(!q.reports.length)el.append(node("p",l[2]));
  for(const r of q.reports){
   const card=node("article");card.className="lw-fang-queue-item";card.append(node("strong",r.member_name),node("p",l[r.source==="single"?3:4]+" · "+new Date(r.created_at).toLocaleDateString()+" · "+r.report.slice(-8)));
   const lang=document.documentElement.lang;
   const declaration=r.joint_match_declared===true?0:r.joint_match_declared===false?1:2;
   const declarationWords=lang==="en"?["Player reports joint match","Player reports no joint match","Joint match not specified"]:lang==="uk"||lang==="ua"?["Гравець заявив спільний матч","Гравець не заявив спільний матч","Спільний матч не вказано"]:["Игрок указал совместный матч","Игрок указал, что совместного матча нет","Совместный матч не указан"];
   card.append(node("p",declarationWords[declaration]));
   for(const kind of ["unique","joint"]){
    const status=r[kind+"_status"],line=node("div"),amount=q[kind+"_amount"];
    line.append(node("p",l[kind==="unique"?5:6]+" · "+amount+" · "+l[status==="awarded"?8:status==="declined"?9:7]));
    if(status==="pending")for(const decline of [false,true]){
     const b=node("button",l[decline?11:10]);b.type="button";
     b.onclick=async()=>{if(busy||!enabled()||auth()!==identity||version!==pageVersion||!window.lwFangQueueDecide)return;busy=true;let result;try{result=await window.lwFangQueueDecide({source:r.source,report:r.report,kind:decline?"decline_"+kind:kind});}finally{busy=false;}if(auth()!==identity||!enabled()||version!==pageVersion)return;if(result?.done)await load();else if(result?.message)line.append(node("p",result.message));};
     line.append(b);
    }
    card.append(line);
   }
   el.append(card);
  }
  if(q.has_more)el.append(node("p",l[12]));
 }catch{if(enabled()&&auth()===identity&&version===requestVersion){reset();el.append(node("p",l[13]));}}
 finally{clearTimeout(timer);busy=false;}
}
function init(){reset();const admin=document.getElementById("admin");if(admin)new MutationObserver(reset).observe(admin,{attributes:true,attributeFilter:["class","data-fang-review-enabled"]});document.addEventListener("visibilitychange",reset);new MutationObserver(reset).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
