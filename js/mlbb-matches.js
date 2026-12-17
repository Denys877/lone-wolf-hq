async function lwNormalizeEvidence(file){const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();const w=img.naturalWidth,h=img.naturalHeight;if(!w||!h||w*h>8000000||Math.max(w,h)>16000)throw Error();const c=document.createElement("canvas");c.width=w;c.height=h;const ctx=c.getContext("2d");if(!ctx)throw Error();ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);ctx.drawImage(img,0,0);const blob=await new Promise(resolve=>c.toBlob(resolve,"image/png"));if(!blob||blob.type!=="image/png"||blob.size>5242880)throw Error();return blob;}catch{throw Error("normalize_failed");}finally{URL.revokeObjectURL(url);}}
/* Release 9.0: authenticated upload, restricted to explicit project endpoints. */
function lwMatchPayload(fields) {
 return {
  battle_id:fields.battle.value.trim(),
  hero:fields.hero.value.trim() || "UNKNOWN",
  kills:Number(fields.kills.value),
  deaths:Number(fields.deaths.value),
  assists:Number(fields.assists.value),
  win:fields.result.value==="win",
  mvp:fields.mvp.checked
 };
}
function lwMountMatchForm(container, testConfig=null) {
 if (!container || container.querySelector("[data-lw-match-form]")) return;
 const form=document.createElement("form");
 form.dataset.lwMatchForm="1";if(!document.getElementById("lw-match-style")){const style=document.createElement("style");style.id="lw-match-style";style.textContent="[data-lw-match-form]{box-sizing:border-box;padding:14px!important;border:1px solid #9c8050!important;border-radius:12px;background:linear-gradient(155deg,#29271f,#171817 55%,#101211)!important;box-shadow:inset 0 0 0 3px #d4b16a12;color:#e4d8c0}[data-lw-match-form] h3{text-align:center;letter-spacing:1px;border-bottom:1px solid #b99a5c66;padding-bottom:12px;margin:0 0 12px}[data-lw-match-form] label{display:block;min-width:0;margin:8px 0;color:#d9bd82;font-size:13px}[data-lw-match-form] input:not([type=checkbox]),[data-lw-match-form] select{box-sizing:border-box;width:100%;min-width:0;margin-top:5px;background:#101211;color:#f0e5cf;border:1px solid #a68b55;border-radius:7px;padding:10px;font-size:16px}[data-lw-match-form] input[type=file]{font-size:12px;padding:9px 5px}[data-lw-match-form] input::file-selector-button{background:#d2b475;color:#211b13;border:0;border-radius:5px;padding:8px;font-weight:bold}[data-lw-match-form] .lw-kda{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;text-align:center}[data-lw-match-form] .lw-kda input{text-align:center;padding:10px 3px}[data-lw-match-form] .lw-kda label:nth-child(1){color:#d9bd82}[data-lw-match-form] .lw-kda label:nth-child(2){color:#f3a5a5}[data-lw-match-form] .lw-kda label:nth-child(3){color:#e8ce91}[data-lw-match-form] p{font-size:12px;line-height:1.45;margin:8px 0;color:#d0c7b5}[data-lw-match-form] p:empty{display:none}[data-lw-match-form] button[type=submit]{width:100%;background:linear-gradient(135deg,#e4cb91,#a9894e);color:#111b2c;font-weight:bold;border:1px solid #f1d9a0;padding:12px;border-radius:7px}[data-lw-match-form] button:disabled{opacity:.55}[data-lw-match-form] .lw-mvp{display:flex;align-items:center;gap:10px;padding:8px;border:1px solid #a68b55;border-radius:7px;background:#c9a35a12}[data-lw-match-form] .lw-mvp input{width:20px;height:20px;accent-color:#d4b16a}[data-lw-match-form] .lw-result:has(option[value=win]:checked){background:#263b2b;border-color:#83a579}[data-lw-match-form] .lw-result:has(option[value=loss]:checked){background:#542633;border-color:#ce8990}";style.textContent+="[data-lw-match-form] button[type=submit]:not(:disabled){background:linear-gradient(135deg,#f3d99a,#c29a50)!important;color:#101211!important;border-color:#ffe2a1!important;opacity:1!important;box-shadow:0 0 12px #d4af3744!important}[data-lw-match-form] button[type=submit]:disabled{background:#302c24!important;color:#e4cf9d!important;opacity:1!important;border-color:#8e7950!important;box-shadow:none!important}";style.textContent+="[data-lw-match-form]{position:relative;overflow:hidden;background:radial-gradient(ellipse at 50% 0%,#51442b 0%,transparent 48%),linear-gradient(155deg,#29271f,#171817 55%,#101211)!important}[data-lw-match-form]::before,[data-lw-match-form]::after{content:\"\";position:absolute;top:5px;width:27px;height:27px;border-top:2px solid #d5b778;pointer-events:none}[data-lw-match-form]::before{left:5px;border-left:2px solid #d5b778}[data-lw-match-form]::after{right:5px;border-right:2px solid #d5b778}[data-lw-match-form] .lw-match-crest{display:grid;place-items:center;width:42px;height:42px;margin:6px auto 13px;transform:rotate(45deg);border:2px solid #d5b778;background:linear-gradient(135deg,#51432b,#171815);box-shadow:0 0 15px #c5a16a33,inset 0 0 0 3px #171815}[data-lw-match-form] .lw-match-crest span{transform:rotate(-45deg);color:#e8cd90;font-size:23px}[data-lw-match-form] .lw-match-divider{display:flex;align-items:center;gap:8px;margin:14px 0 5px;color:#d9bd82;font-size:10px;letter-spacing:1.5px;text-align:center}[data-lw-match-form] .lw-match-divider::before,[data-lw-match-form] .lw-match-divider::after{content:\"\";flex:1;height:1px;background:linear-gradient(90deg,transparent,#c9a76b,transparent)}[data-lw-match-form] .lw-kda label{background:linear-gradient(180deg,#383329,#171815);border:1px solid #8e784d;padding:8px 4px 5px;border-radius:4px;box-shadow:inset 0 2px 0 #e1c18533}[data-lw-match-form] .lw-kda input{font-size:20px;font-weight:bold}[data-lw-match-form] button[type=submit]{box-shadow:inset 0 2px 0 #fff5,0 3px 0 #66502d,0 5px 12px #0005;letter-spacing:.5px}[data-lw-match-form] .lw-mvp{border:1px solid #c8a667;background:linear-gradient(90deg,#6e542c55,#20211d);font-weight:bold}";document.head.append(style);}
 const heading=document.createElement("h3"); heading.className="gold"; heading.textContent="MLBB · "+tr("Результат матча","Результат матчу");
 const crest=document.createElement("div");crest.className="lw-match-crest";crest.setAttribute("aria-hidden","true");const emblem=document.createElement("span");emblem.textContent="✦";crest.append(emblem);form.append(crest,heading);const divider=(label)=>{const d=document.createElement("div");d.className="lw-match-divider";d.textContent="◆ "+label+" ◆";form.append(d);};divider(tr("БОЕВОЙ ОТЧЁТ","БОЙОВИЙ ЗВІТ"));
 const fields={};let fieldRoot=form;
 function field(key,label,type,attrs={}) {
  const l=document.createElement("label"); l.textContent=label;
  const input=document.createElement("input"); input.type=type;
  for(const [k,v] of Object.entries(attrs)) input.setAttribute(k,v);
  l.append(input); fieldRoot.append(l); fields[key]=input;
 }
 field("evidence",tr("Скриншот","Скриншот"),"file",{accept:"image/png,image/jpeg,image/webp",required:""});
 const hint=document.createElement("p"); hint.textContent=tr("Проверь распознанные данные. Ручной ввод — резервный режим.","Перевір розпізнані дані. Ручне введення — резервний режим."); form.append(hint);const identityHint=document.createElement("p");identityHint.setAttribute("role","status");form.append(identityHint);
 field("battle",tr("ID матча","ID матчу"),"text",{inputmode:"numeric",maxlength:"30",required:"",pattern:"[0-9]{1,30}"});
 for(const key of ["hero","kills","deaths","assists"]){const input=document.createElement("input");input.type="hidden";input.value=key==="hero"?"UNKNOWN":"0";input.defaultValue=input.value;fields[key]=input;form.append(input);}
 divider(tr("ИТОГ СРАЖЕНИЯ","ПІДСУМОК БИТВИ"));const resultLabel=document.createElement("label");resultLabel.textContent=tr("Результат","Результат");
 const result=document.createElement("select");result.required=true;result.className="lw-result";
 const cards=document.createElement("div");cards.style.cssText="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0";
 for(const [value,label] of [["",tr("Выбери результат","Обери результат")],["win",tr("Победа","Перемога")],["loss",tr("Поражение","Поразка")]]){const option=document.createElement("option");option.value=value;option.textContent=label;result.append(option);}
 result.style.cssText="position:absolute;width:1px;height:1px;opacity:0;padding:0;pointer-events:none";
 resultLabel.append(result);form.append(resultLabel,cards);fields.result=result;
 const controls=[];const refreshResult=()=>{for(const [v,el] of controls){const active=result.value===v;el.setAttribute("aria-pressed",String(active));el.style.boxShadow=active?"inset 0 0 0 2px currentColor,0 0 10px #d4af3744":"none";el.style.opacity=active||!result.value?"1":".65";}};
 for(const [v,label,symbol,color,bg] of [["win",tr("Победа","Перемога"),"♜","#8bd5a0","#172b1e"],["loss",tr("Поражение","Поразка"),"⚔","#f09a91","#301b1b"]]){const el=document.createElement("button");el.type="button";el.textContent=symbol+" "+label;el.style.cssText="min-width:0;min-height:80px;padding:8px;border:2px solid #a68b55;border-radius:4px;background:"+bg+";color:"+color+";font-weight:bold;white-space:normal";el.onclick=()=>{result.value=v;result.dispatchEvent(new Event("change",{bubbles:true}));};controls.push([v,el]);cards.append(el);}
 result.addEventListener("change",refreshResult);result.addEventListener("invalid",()=>{controls[0][1].focus();});refreshResult();
 const statsHint=document.createElement("p");statsHint.textContent=tr("Процент побед рассчитывается только по загруженным и подтверждённым матчам. Загружай также поражения.","Відсоток перемог розраховується лише за завантаженими й підтвердженими матчами. Завантажуй також поразки.");form.append(statsHint);
 field("mvp","✦ MVP","checkbox");fields.mvp.parentElement.className="lw-mvp";

 const status=document.createElement("p"); status.setAttribute("role","status");
 const button=document.createElement("button"); button.type="submit"; button.textContent=testConfig?tr("Отправить результат","Надіслати результат"):tr("Проверить форму","Перевірити форму");
 form.append(button,status);const disclaimer=document.createElement("p");disclaimer.textContent=tr("LONE WOLF HQ — независимое фанатское приложение, не связанное с MOONTON.","LONE WOLF HQ — незалежний фанатський застосунок, не пов’язаний з MOONTON.");form.append(disclaimer);
 let generation=0, recognizing=false, sending=false;
 fields.evidence.addEventListener("change",async()=>{
  const current=++generation;identityHint.textContent="";
  fields.battle.value="";fields.hero.value="UNKNOWN";fields.result.value="";refreshResult();fields.mvp.checked=false;for(const key of ["kills","deaths","assists"])fields[key].value="0";
  const file=fields.evidence.files?.[0];
  if(!file || recognizing) {
   status.textContent=tr("Дождись завершения обработки или выбери файл снова","Дочекайся завершення обробки або обери файл знову");
   return;
  }
  recognizing=true; button.disabled=true; fields.evidence.disabled=true;
  const initial=fields.battle.value;
  try {
   if(typeof lwRecognizeBattleId!=="function") throw Error("ocr_unavailable");
   status.textContent=tr("Распознавание…","Розпізнавання…");
   const recognized=await lwRecognizeMatch(file,p=>{
    if(current===generation) status.textContent=tr("Распознавание: ","Розпізнавання: ")+Math.round(p*100)+"%";
   });
   if(current!==generation)return;
   const id=recognized.id;if(recognized.result&&!fields.result.value){fields.result.value=recognized.result;refreshResult();}
   if(id && fields.battle.value===initial) fields.battle.value=id;
   try{const res=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData:tg.initData,mlbb:{type:"get"}}),signal:AbortSignal.timeout(5000)});const d=await res.json();if(current===generation){const nick=res.ok?d.identity?.nickname:null;const ownKda=lwPlayerKda(recognized.lines,nick);if(ownKda)["kills","deaths","assists"].forEach((k,i)=>fields[k].value=String(ownKda[i]));identityHint.textContent=nick?(lwNicknameSeen(recognized.lines,nick)?tr("Твой никнейм найден: ","Твій нікнейм знайдено: ")+nick+tr(" · требуется проверка командованием"," · потрібна перевірка командуванням"):tr("Твой никнейм не распознан. Проверь принадлежность скриншота.","Твій нікнейм не розпізнано. Перевір належність скриншота.")):tr("Профиль MLBB не найден. Проверь привязку.","Профіль MLBB не знайдено. Перевір прив’язку.");}}catch{identityHint.textContent=tr("Не удалось проверить никнейм.","Не вдалося перевірити нікнейм.");}
   status.textContent=id?tr("ID распознан и заполнен. Сверь цифры со скриншотом.","ID розпізнано й заповнено. Звір цифри зі скриншотом."):tr("ID не найден. Можно ввести вручную.","ID не знайдено. Можна ввести вручну.");
  } catch {
   if(current===generation) status.textContent=tr("Распознавание недоступно. Можно ввести ID вручную.","Розпізнавання недоступне. Можна ввести ID вручну.");
  } finally {recognizing=false;button.disabled=false;fields.evidence.disabled=false;}
 });

 form.addEventListener("submit",async event=>{
  event.preventDefault();
  if(sending||recognizing)return;
  const file=fields.evidence.files?.[0];
  if(!file || file.size<12 || file.size>5242880 || !["image/png","image/jpeg","image/webp"].includes(file.type)){
   status.textContent=tr("Выбери PNG, JPEG или WebP до 5 МиБ","Обери PNG, JPEG або WebP до 5 МіБ"); return;
  }
  if(!/^[0-9]{1,30}$/.test(fields.battle.value)||!form.checkValidity()){
   status.textContent=tr("Проверь данные матча","Перевір дані матчу"); return;
  }
  const payload=lwMatchPayload(fields);
  if(payload.hero.length>80 || ![payload.kills,payload.deaths,payload.assists].every(n=>Number.isInteger(n)&&n>=0&&n<=999)) { status.textContent=tr("Проверь данные матча","Перевір дані матчу"); return; }
  if(!testConfig){status.textContent=tr("Тестовая отправка не настроена.","Тестове надсилання не налаштовано.");return;}
  sending=true;button.disabled=true;fields.evidence.disabled=true;
  try{
   if(!["https://muuljcthjwwcmahyryry.supabase.co/functions/v1/mlbb-upload-release9","https://ncbsueoengjrqeovushl.supabase.co/functions/v1/mlbb-upload-release9"].includes(testConfig.endpoint)||!testConfig.publicJwt||!testConfig.initData)throw Error("test_config");
   status.textContent=tr("Отправка…","Надсилання…");
   const sendFile=async(file)=>fetch(testConfig.endpoint,{method:"POST",headers:{"Authorization":"Bearer "+testConfig.publicJwt,"Content-Type":file.type,"x-telegram-init-data":testConfig.initData,"x-match-data":encodeURIComponent(JSON.stringify(payload))},body:file,signal:AbortSignal.timeout(30000)});
   let response=await sendFile(file);let result=await response.json();
   if(response.status===422&&result.error==="image_decode_failed"){status.textContent=tr("Преобразование изображения…","Перетворення зображення…");try{const normalized=await lwNormalizeEvidence(file);response=await sendFile(normalized);result=await response.json();}catch(e){if(e.message==="normalize_failed"){status.textContent=tr("Телефон не смог преобразовать изображение.","Телефон не зміг перетворити зображення.");return;}throw e;}}

   if(response.status===503){status.textContent=tr("Загрузка временно закрыта.","Завантаження тимчасово закрито.");return;}
   if(response.status===403){status.textContent=tr("Доступ к загрузке ограничен.","Доступ до завантаження обмежено.");return;}
   if(response.status===408)throw Error("upload_timeout");
   if(response.status===422){const code=String(result.error||"upload_not_completed");const messages={invalid_battle_id:tr("Проверь боевой ID","Перевір бойовий ID"),invalid_hero:tr("Проверь имя героя","Перевір ім’я героя"),invalid_kda:tr("Проверь KDA","Перевір KDA"),image_decode_failed:tr("Не удалось прочитать изображение. Попробуй JPEG или PNG.","Не вдалося прочитати зображення. Спробуй JPEG або PNG."),invalid_image_signature:tr("Формат файла не соответствует изображению.","Формат файлу не відповідає зображенню.")};status.textContent=(messages[code]||tr("Сервер отклонил загрузку","Сервер відхилив завантаження"))+" ("+code+")";return;}
   if(!response.ok||result.ok!==true||typeof result.match_id!=="string"||result.status!=="pending")throw Error("upload_not_confirmed");
   form.reset();status.textContent=tr("Матч отправлен на проверку офицеру.","Матч надіслано на перевірку офіцеру.");
  }catch{
   status.textContent=tr("Проверяем получение матча сервером…","Перевіряємо отримання матчу сервером…");
   let found=null;
   for(const delay of [0,2000,5000]){
    if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
    try{const check=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData:tg.initData,my_matches:true}),signal:AbortSignal.timeout(10000)});const data=await check.json();if(check.ok&&Array.isArray(data.matches)){found=data.matches.find(m=>String(m.battle_id)===payload.battle_id);if(found)break;}}catch{}
   }
   if(found){form.reset();status.textContent=found.status==="approved"?tr("Матч уже подтверждён.","Матч уже підтверджено."):found.status==="rejected"?tr("Матч получен, но отклонён.","Матч отримано, але відхилено."):tr("Матч получен сервером. Ожидает проверки.","Матч отримано сервером. Очікує перевірки.");}
   else status.textContent=tr("Получение пока не подтверждено. Проверь историю перед повтором.","Отримання поки не підтверджено. Перевір історію перед повтором.");
  }
  finally{sending=false;button.disabled=false;fields.evidence.disabled=false;}
 });
 const historyButton=document.createElement("button");historyButton.type="button";historyButton.textContent=tr("Мои матчи · проверить статус","Мої матчі · перевірити статус");const history=document.createElement("div");history.setAttribute("role","status");historyButton.onclick=async()=>{historyButton.disabled=true;history.textContent=tr("Загрузка…","Завантаження…");try{const r=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData:tg.initData,my_matches:true}),signal:AbortSignal.timeout(10000)});const d=await r.json();if(!r.ok||!Array.isArray(d.matches))throw Error();history.replaceChildren();if(!d.matches.length)history.textContent=tr("Матчей пока нет","Матчів поки немає");for(const b of d.matches){const item=document.createElement("p");const label=b.status==="approved"?tr("Подтверждён","Підтверджено"):b.status==="rejected"?tr("Отклонён","Відхилено"):tr("На проверке","На перевірці");item.textContent=b.battle_id+" · "+b.hero+" · "+b.kills+"/"+b.deaths+"/"+b.assists+" · "+label;history.append(item);}}catch{history.textContent=tr("Не удалось получить историю. Повтори позже.","Не вдалося отримати історію. Повтори пізніше.");}finally{historyButton.disabled=false;}};const clanButton=document.createElement("button");clanButton.type="button";clanButton.textContent=tr("История матчей клана","Історія матчів клану");const clanHistory=document.createElement("div");clanHistory.setAttribute("role","status");clanButton.onclick=async()=>{clanButton.disabled=true;clanHistory.textContent=tr("Загрузка…","Завантаження…");try{const r=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData:tg.initData,clan_matches:true}),signal:AbortSignal.timeout(10000)});const d=await r.json();if(!r.ok||!Array.isArray(d.matches))throw Error();clanHistory.replaceChildren();if(d.matches.length){const filter=document.createElement("select");const all=document.createElement("option");all.value="";all.textContent=tr("Все игроки","Усі гравці");filter.append(all);for(const n of [...new Set(d.matches.map(b=>b.name))].sort()){const o=document.createElement("option");o.value=n;o.textContent=n;filter.append(o);}const summary=document.createElement("p");const refreshSummary=()=>{const rows=d.matches.filter(b=>!filter.value||b.name===filter.value);const wins=rows.filter(b=>b.win).length;const mvps=rows.filter(b=>b.mvp).length;const points=rows.reduce((n,b)=>n+(typeof b.points==="number"?b.points:0),0);summary.textContent=tr("По загруженной истории: ","За завантаженою історією: ")+rows.length+tr(" матчей · "," матчів · ")+wins+tr(" побед · "," перемог · ")+(rows.length?Math.round(wins*100/rows.length):0)+"% · MVP "+mvps+" · "+points+" pts"+(rows.some(b=>b.points===null)?tr(" (неполные данные очков)"," (неповні дані очок)"):"");};filter.onchange=()=>{for(const row of clanHistory.querySelectorAll("[data-clan-player]"))row.hidden=!!filter.value&&row.dataset.clanPlayer!==filter.value;refreshSummary();};clanHistory.append(filter,summary);refreshSummary();}if(!d.matches.length)clanHistory.textContent=tr("Нет подтверждённых матчей","Немає підтверджених матчів");for(const b of d.matches){const item=document.createElement("div");item.className="lw-award";item.dataset.clanPlayer=b.name;const name=document.createElement("strong");name.textContent=b.name+" · "+b.hero;const info=document.createElement("p");info.textContent=b.kills+"/"+b.deaths+"/"+b.assists+" · "+(b.win?tr("Победа","Перемога"):tr("Поражение","Поразка"))+(b.mvp?" · MVP":"")+" · "+(b.points===null?"—":"+"+b.points+" pts");const date=document.createElement("small");date.textContent=new Date(b.created_at).toLocaleString();item.append(name,info,date);clanHistory.append(item);}}catch{clanHistory.textContent=tr("Не удалось получить историю","Не вдалося отримати історію");}finally{clanButton.disabled=false;}};container.append(form,historyButton,history,clanButton,clanHistory);
}
