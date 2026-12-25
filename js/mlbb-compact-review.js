window.lwMountCompactReview=function(root,config){
const words={
 title:["Проверка общих отчётов","Перевірка спільних звітів","Review shared reports"],
 refresh:["Обновить заявки","Оновити заявки","Refresh reports"],
 expired:["Сессия истекла. Закройте и снова откройте штаб.","Сеанс завершився. Закрийте та знову відкрийте штаб.","Session expired. Close and reopen HQ."],
 conflict:["Не удалось обработать заявку. Обновите список.","Не вдалося обробити заявку. Оновіть список.","Could not process the report. Refresh the list."],
 error:["Ошибка операции","Помилка операції","Operation failed"],
 pending:["Ожидают проверки","Очікують перевірки","Awaiting review"],
 empty:["Нет заявок","Немає заявок","No reports"],
 imageMissing:["Скриншот недоступен","Скриншот недоступний","Screenshot unavailable"],
 image:["Скриншот пяти матчей","Скриншот п’яти матчів","Five-match screenshot"],
 points:["Количество PTS","Кількість PTS","PTS amount"],
 approve:["Подтвердить","Підтвердити","Approve"],
 reject:["Отклонить","Відхилити","Reject"],
 invalid:["Проверьте скриншот и укажите целое количество PTS: от 0 до 500","Перевірте скриншот і вкажіть цілу кількість PTS: від 0 до 500","Check the screenshot and enter a whole PTS amount from 0 to 500"],
 grant:["Начислить","Нарахувати","Award"],
 confirm:["подтвердить","підтвердити","confirm"],
 rejectConfirm:["Да, отклонить","Так, відхилити","Yes, reject"],
 again:["Нажмите ещё раз для подтверждения","Натисніть ще раз для підтвердження","Press again to confirm"],
 processing:["Обработка…","Обробка…","Processing…"],
 approved:["Заявка подтверждена","Заявку підтверджено","Report approved"]
};
const lang=()=>{const l=document.documentElement.lang;return l==="en"?2:l==="uk"||l==="ua"?1:0;};
const t=k=>words[k][lang()];
const bindings=new Map();
function bind(el,render){bindings.set(el,render);render();}
function localized(el,render){bind(el,()=>{el.textContent=render();});}
function line(parent,tag,value){const el=document.createElement(tag);el.textContent=value;parent.append(el);return el;}
function textLine(parent,tag,render){const el=line(parent,tag,"");localized(el,render);return el;}
const title=document.createElement("h3");title.className="gold";localized(title,()=>"MLBB · "+t("title"));
const refresh=document.createElement("button");refresh.type="button";localized(refresh,()=>t("refresh"));
const status=document.createElement("p");status.setAttribute("role","status");const list=document.createElement("div");root.replaceChildren(title,refresh,status,list);
const observer=new MutationObserver(()=>{if(!root.isConnected){observer.disconnect();return;}for(const [el,render] of bindings){if(root.contains(el))render();else bindings.delete(el);}});
observer.observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
async function request(body){const res=await fetch(config.endpoint,{method:"POST",headers:{authorization:"Bearer "+config.publicJwt,apikey:config.publicJwt,"x-telegram-init-data":config.initData,"content-type":"application/json"},body:JSON.stringify(body)});const data=await res.json();if(!res.ok||!data.ok){const e=new Error();e.lwKey=res.status===401?"expired":res.status===409?"conflict":"error";e.lwStatus=res.status;throw e;}return data;}
function showError(el,e){localized(el,()=>e?.lwKey?t(e.lwKey)+(e.lwKey==="error"?" ("+e.lwStatus+")":""):t("error"));}
let busy=false;
async function load(){
 if(busy)return;busy=true;refresh.disabled=true;list.replaceChildren();for(const el of bindings.keys())if(!root.contains(el))bindings.delete(el);
 try{
  const data=await request({action:"list"});root.hidden=false;root.style.removeProperty("display");localized(status,()=>data.items.length?t("pending")+": "+data.items.length:t("empty"));
  for(const item of data.items){
   const card=document.createElement("div");card.className="card";line(card,"h4",item.author);textLine(card,"small",()=>new Date(item.created_at).toLocaleString(document.documentElement.lang==="ua"?"uk":document.documentElement.lang||undefined));
   let imageReady=false;
   if(item.image){let url;try{url=new URL(item.image);}catch{}if(url?.origin==="https://ncbsueoengjrqeovushl.supabase.co"){const img=document.createElement("img");let failed=false;bind(img,()=>{img.alt=t(failed?"imageMissing":"image");});img.addEventListener("load",()=>{imageReady=img.naturalWidth>0;});img.addEventListener("error",()=>{imageReady=false;failed=true;img.alt=t("imageMissing");});img.style.cssText="width:100%;height:auto";img.referrerPolicy="no-referrer";img.src=url.href;card.append(img);}}
   const label=line(card,"label","");const labelText=document.createTextNode("");label.append(labelText);bind(labelText,()=>{labelText.nodeValue=t("points");});
   const points=document.createElement("input");points.type="number";points.min="0";points.max="500";points.step="1";points.required=true;label.append(points);
   const feedback=line(card,"p","");feedback.setAttribute("role","status");const controls=[];let selected=null,confirmedPoints=null;
   for(const approve of [true,false]){
    const button=line(card,"button","");button.type="button";controls.push(button);
    const renderButton=()=>selected===approve?(approve?t("grant")+" "+confirmedPoints+" PTS — "+t("confirm"):t("rejectConfirm")):t(approve?"approve":"reject");
    localized(button,renderButton);
    button.addEventListener("click",async()=>{
     if(busy)return;const n=Number(points.value);
     if(approve&&(!imageReady||!points.value.trim()||!Number.isSafeInteger(n)||n<0||n>500)){localized(feedback,()=>t("invalid"));return;}
     if(selected!==approve||(approve&&confirmedPoints!==n)){selected=approve;confirmedPoints=approve?n:null;for(const b of controls)bindings.get(b)?.();localized(feedback,()=>t("again"));return;}
     localized(feedback,()=>t("processing"));busy=true;
     const reviewButtons=[...root.querySelectorAll("button")].filter(b=>!b.closest(".lw-fang-review"));const previousDisabled=reviewButtons.map(b=>b.disabled);for(const b of reviewButtons)b.disabled=true;
     try{
      await request({action:"review",id:item.id,approve,points:approve?n:null});
      const oldButtons=[...card.querySelectorAll("button")];let mounted=false;
      if(approve){try{mounted=window.lwMountFangReview?.(card,"compact",item.id)===true;}catch{mounted=false;}}
      if(mounted){oldButtons.forEach(b=>{bindings.delete(b);b.remove();});points.disabled=true;localized(feedback,()=>t("approved")+" · "+n+" PTS");}
      else{busy=false;await load();}
     }catch(e){showError(feedback,e);selected=null;confirmedPoints=null;for(const b of controls)bindings.get(b)?.();}
     finally{busy=false;reviewButtons.forEach((b,i)=>{b.disabled=previousDisabled[i];});}
    });
   }
   list.append(card);
  }
 }catch(e){showError(status,e);}finally{busy=false;refresh.disabled=false;}
}
refresh.addEventListener("click",load);void load();
};
