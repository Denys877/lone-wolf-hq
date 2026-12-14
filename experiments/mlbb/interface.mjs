// Standalone offline UI. Inject authenticated request adapter only after server tests.
export function mountBattle(root,{request,me,language="ru",prepareImage,analyzeImage}){
 const uk=language==="uk", t=(ru,ua)=>uk?ua:ru;
 const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
 const button=(text,fn)=>{const b=el("button",text);b.type="button";b.onclick=fn;return b};
 root.replaceChildren();root.classList.add("battle-panel");
 const title=el("h2",t("История сражений","Історія боїв")),status=el("p"),history=el("div"),queue=el("div"),form=el("form");
 status.setAttribute("role","status");root.append(title,status);
 const inputs={};
 for(const [key,label,type] of [["battle_id",t("ID матча","ID матчу"),"text"],["hero",t("Герой","Герой"),"text"],["kills","K","number"],["deaths","D","number"],["assists","A","number"]]){
  const l=el("label",label),i=el("input");i.type=type;i.required=true;i.name=key;
  if(type==="number"){i.min="0";i.max="999";i.step="1";i.value=""}else{i.maxLength=key==="hero"?80:30;if(key==="battle_id"){i.pattern="[0-9]{1,30}";i.inputMode="numeric"}}
  inputs[key]=i;l.append(i);form.append(l);
 }
 const result=el("select");result.required=true;const blank=el("option",t("Выберите результат","Оберіть результат"));blank.value="";result.append(blank);for(const [v,label] of [["win",t("Победа","Перемога")],["loss",t("Поражение","Поразка")]]){const o=el("option",label);o.value=v;result.append(o)}
 const rl=el("label",t("Результат","Результат"));rl.append(result);form.append(rl);
 const mvp=el("input");mvp.type="checkbox";const ml=el("label","MVP");ml.append(mvp);form.append(ml);
 let evidence=null,revision=0;
 const file=el("input");file.type="file";file.accept="image/png,image/jpeg,image/webp";file.required=true;
 const confirm=el("input");confirm.type="checkbox";confirm.required=true;
 const cl=el("label",t("Я проверил все данные по скриншоту","Я перевірив усі дані за скриншотом"));cl.append(confirm);
 const notice=el("p");notice.setAttribute("role","status");
 form.prepend(file,notice);form.append(cl);
 form.addEventListener("input",()=>{confirm.checked=false});
 file.onchange=async()=>{
  const token=++revision;evidence=null;confirm.checked=false;
  for(const i of Object.values(inputs))i.value="";
  result.value="";mvp.checked=false;
  if(!file.files?.[0])return;
  notice.textContent=t("Обработка изображения…","Обробка зображення…");
  try{
   const prepared=await prepareImage(file.files[0]);
   if(token!==revision)return;
   evidence=prepared;
   const a=await analyzeImage(prepared);
   if(token!==revision)return;
   for(const k of ["battle_id","kills","deaths","assists"])if(a[k]!=null&&inputs[k].value==="")inputs[k].value=String(a[k]);
   if(typeof a.win==="boolean"&&result.value==="")result.value=a.win?"win":"loss";
   if(a.mvp===true)mvp.checked=true;
   confirm.checked=false;notice.textContent=t("Проверьте данные вручную","Перевірте дані вручну");
  }catch{if(token===revision)notice.textContent=t("Ошибка обработки. Проверьте файл и данные.","Помилка обробки. Перевірте файл і дані.")}
 };
 const submit=el("button",t("Отправить на проверку","Надіслати на перевірку"));submit.type="submit";form.append(submit);
 const admin=["ALPHA","OFFICER"].includes(me.rank);let busy=false;
 const labels={pending:t("На проверке","На перевірці"),approved:t("Подтверждён","Підтверджено"),rejected:t("Отклонён","Відхилено")};
 async function run(fn){if(busy)return;busy=true;root.setAttribute("aria-busy","true");try{await fn();status.textContent=""}catch{status.textContent=t("Ошибка. Повторите или обновите штаб.","Помилка. Повторіть або оновіть штаб.")}finally{busy=false;root.removeAttribute("aria-busy")}}
 async function call(a){const r=await request(a);if(!r||r.error)throw Error("request failed");return r}
 function render(target,rows,review=false){target.replaceChildren();if(!rows.length)target.append(el("p",t("Нет записей","Немає записів")));for(const r of rows){const c=el("article");c.append(el("strong",r.hero+" · "+(r.win?t("Победа","Перемога"):t("Поражение","Поразка"))),el("p",r.kills+"/"+r.deaths+"/"+r.assists+(r.mvp?" · MVP":"")),el("p",labels[r.status]||"—"),el("small","#"+r.battle_id));if(review){c.append(el("p",t("Участник №","Учасник №")+r.member_id));if(r.member_id!==me.id)for(const [s,l] of [["approved",t("Подтвердить","Підтвердити")],["rejected",t("Отклонить","Відхилити")]])c.append(button(l,()=>run(async()=>{await call({type:"review",id:r.id,status:s});await load()})))}target.append(c)}}
 async function load(){render(history,(await call({type:"list"})).battles);if(admin)render(queue,(await call({type:"queue"})).battles,true)}
 form.onsubmit=e=>{e.preventDefault();run(async()=>{if(!evidence||!confirm.checked||!form.reportValidity())throw Error("confirmation required");await call({type:"submit",evidence,battle_id:inputs.battle_id.value,hero:inputs.hero.value,kills:Number(inputs.kills.value),deaths:Number(inputs.deaths.value),assists:Number(inputs.assists.value),win:result.value==="win",mvp:mvp.checked});revision++;evidence=null;form.reset();notice.textContent="";await load()})};
 root.append(form,button(t("Обновить","Оновити"),()=>run(load)),history);if(admin)root.append(el("h3",t("Очередь проверки","Черга перевірки")),queue);return run(load);
}
