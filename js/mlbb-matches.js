/* Release 9.0 draft. No network requests until authenticated API is integrated. */
function lwMatchPayload(fields) {
 return {
  battle_id:fields.battle.value.trim(),
  hero:fields.hero.value.trim() || "UNKNOWN",
  kills:Number(fields.kills.value),
  deaths:Number(fields.deaths.value),
  assists:Number(fields.assists.value),
  win:fields.win.checked,
  mvp:fields.mvp.checked
 };
}
function lwMountMatchForm(container) {
 if (!container || container.querySelector("[data-lw-match-form]")) return;
 const form=document.createElement("form");
 form.dataset.lwMatchForm="1";
 const heading=document.createElement("h3"); heading.className="gold"; heading.textContent="MLBB · "+tr("Результат матча","Результат матчу");
 form.append(heading);
 const fields={};
 function field(key,label,type,attrs={}) {
  const l=document.createElement("label"); l.textContent=label;
  const input=document.createElement("input"); input.type=type;
  for(const [k,v] of Object.entries(attrs)) input.setAttribute(k,v);
  l.append(input); form.append(l); fields[key]=input;
 }
 field("evidence",tr("Скриншот","Скриншот"),"file",{accept:"image/png,image/jpeg,image/webp",required:""});
 const hint=document.createElement("p"); hint.textContent=tr("Автораспознавание пока недоступно. Ручной ввод — резервный режим.","Авторозпізнавання поки недоступне. Ручне введення — резервний режим."); form.append(hint);
 field("battle",tr("ID матча","ID матчу"),"text",{inputmode:"numeric",maxlength:"30",required:"",pattern:"[0-9]{1,30}"});
 field("hero",tr("Герой (необязательно)","Герой (необов’язково)"),"text",{maxlength:"80",placeholder:tr("Не определён","Не визначено")});
 for(const key of ["kills","deaths","assists"]) field(key,key.toUpperCase(),"number",{min:"0",max:"999",step:"1",required:""});
 field("win",tr("Победа","Перемога"),"checkbox");
 field("mvp","MVP","checkbox");

 const status=document.createElement("p"); status.setAttribute("role","status");
 const button=document.createElement("button"); button.type="submit"; button.textContent=tr("Проверить форму","Перевірити форму");
 form.append(button,status);
 form.addEventListener("submit",event=>{
  event.preventDefault();
  const file=fields.evidence.files?.[0];
  if(!file || file.size<12 || file.size>5242880 || !["image/png","image/jpeg","image/webp"].includes(file.type)){
   status.textContent=tr("Выбери PNG, JPEG или WebP до 5 МиБ","Обери PNG, JPEG або WebP до 5 МіБ"); return;
  }
  if(!/^[0-9]{1,30}$/.test(fields.battle.value)||!form.checkValidity()){
   status.textContent=tr("Проверь данные матча","Перевір дані матчу"); return;
  }
  const payload=lwMatchPayload(fields);
  if(payload.hero.length>80 || ![payload.kills,payload.deaths,payload.assists].every(n=>Number.isInteger(n)&&n>=0&&n<=999)) { status.textContent=tr("Проверь данные матча","Перевір дані матчу"); return; }
  status.textContent=tr("Форма проверена. Отправка пока отключена.","Форму перевірено. Надсилання поки вимкнено.");
 });
 container.append(form);
}
