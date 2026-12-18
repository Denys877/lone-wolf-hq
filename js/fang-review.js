// Post-approval command controls. Existing match approval and upload stay independent.
(()=>{
"use strict";
const enabled=()=>document.getElementById("admin")?.dataset.fangReviewEnabled==="true";
const endpoint="https://ncbsueoengjrqeovushl.supabase.co/functions/v1/fang-review";
window.lwMountFangReview=(parent,source,report)=>{
 if(!enabled()||!["single","compact"].includes(source)||typeof report!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(report))return false;
 const lang=document.documentElement.lang;
 const l=lang==="en"?["Confirm unique screenshot","Confirm joint match","Reward granted","Already granted","Not confirmed. Retry if needed.","Confirm reward?"]:lang==="uk"||lang==="ua"?["Підтвердити унікальний скриншот","Підтвердити спільний матч","Нагороду нараховано","Вже нараховано","Не підтверджено. За потреби повторіть.","Підтвердити нагороду?"]:["Подтвердить уникальный скриншот","Подтвердить совместный матч","Награда начислена","Уже начислено","Не подтверждено. При необходимости повторите.","Подтвердить награду?"];
 const box=document.createElement("div");box.className="lw-fang-review";
 const status=document.createElement("p");status.setAttribute("role","status");let busy=false;const buttons=[];
 for(const [kind,label] of [["unique",l[0]],["joint",l[1]]]){
  const button=document.createElement("button");button.type="button";button.textContent=label;
  button.onclick=async()=>{
   if(busy||button.disabled||button.dataset.fangDone==="true"||!enabled()||!window.confirm(label+" — "+l[5]))return;
   const auth=window.Telegram?.WebApp?.initData,session=window.LWMultiSession;
   if(!auth||!session){status.textContent=l[4];return;}
   busy=true;for(const b of buttons)b.disabled=true;
   const controller=new AbortController();let timer;
   try{
    await Promise.race([session.start(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("timeout")),12000);})]);clearTimeout(timer);
    if(!enabled()||window.Telegram?.WebApp?.initData!==auth)throw Error("identity");
    timer=setTimeout(()=>controller.abort(),15000);
    const res=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json","x-telegram-init-data":auth,"x-lw-session":session.credential()},body:JSON.stringify({source,report,kind}),cache:"no-store",signal:controller.signal});
    const d=await res.json();if(!enabled()||!res.ok||d.ok!==true||typeof d.awarded!=="boolean"||window.Telegram?.WebApp?.initData!==auth)throw Error("unconfirmed");
    button.dataset.fangDone="true";button.textContent=label+" · "+(d.awarded?l[2]:l[3]);status.textContent=d.awarded?l[2]:l[3];
   }catch{status.textContent=l[4];}
   finally{clearTimeout(timer);busy=false;for(const b of buttons)b.disabled=b.dataset.fangDone==="true";}
  };
  buttons.push(button);box.append(button);
 }
 box.append(status);parent.append(box);return true;
};
})();
