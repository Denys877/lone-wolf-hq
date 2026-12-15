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
 const hint=document.createElement("p"); hint.textContent=tr("Проверь распознанные данные. Ручной ввод — резервный режим.","Перевір розпізнані дані. Ручне введення — резервний режим."); form.append(hint);const identityHint=document.createElement("p");identityHint.setAttribute("role","status");form.append(identityHint);
 field("battle",tr("ID матча","ID матчу"),"text",{inputmode:"numeric",maxlength:"30",required:"",pattern:"[0-9]{1,30}"});
 field("hero",tr("Герой (необязательно)","Герой (необов’язково)"),"text",{maxlength:"80",placeholder:tr("Не определён","Не визначено")});
 for(const key of ["kills","deaths","assists"]) field(key,key.toUpperCase(),"number",{min:"0",max:"999",step:"1",required:""});
 const resultLabel=document.createElement("label");resultLabel.textContent=tr("Результат","Результат");
 const result=document.createElement("select");result.required=true;
 for(const [value,label] of [["",tr("Выбери результат","Обери результат")],["win",tr("Победа","Перемога")],["loss",tr("Поражение","Поразка")]]){const option=document.createElement("option");option.value=value;option.textContent=label;result.append(option);}
 resultLabel.append(result);form.append(resultLabel);fields.result=result;
 const statsHint=document.createElement("p");statsHint.textContent=tr("Процент побед рассчитывается только по загруженным и подтверждённым матчам. Загружай также поражения.","Відсоток перемог розраховується лише за завантаженими й підтвердженими матчами. Завантажуй також поразки.");form.append(statsHint);
 field("mvp","MVP","checkbox");

 const status=document.createElement("p"); status.setAttribute("role","status");
 const button=document.createElement("button"); button.type="submit"; button.textContent=testConfig?tr("Отправить результат","Надіслати результат"):tr("Проверить форму","Перевірити форму");
 form.append(button,status);
 let generation=0, recognizing=false, sending=false;
 fields.evidence.addEventListener("change",async()=>{
  const current=++generation;identityHint.textContent="";
  fields.battle.value="";fields.hero.value="";fields.result.value="";fields.mvp.checked=false;for(const key of ["kills","deaths","assists"])fields[key].value="";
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
   const id=recognized.id;if(recognized.result&&!fields.result.value)fields.result.value=recognized.result;
   if(id && fields.battle.value===initial) fields.battle.value=id;
   try{const res=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData:tg.initData,mlbb:{type:"get"}}),signal:AbortSignal.timeout(5000)});const d=await res.json();if(current===generation){const nick=res.ok?d.identity?.nickname:null;const ownKda=lwPlayerKda(recognized.lines,nick);if(ownKda&&["kills","deaths","assists"].every(k=>fields[k].value===""))["kills","deaths","assists"].forEach((k,i)=>fields[k].value=String(ownKda[i]));identityHint.textContent=nick?(lwNicknameSeen(recognized.lines,nick)?tr("Твой никнейм найден: ","Твій нікнейм знайдено: ")+nick+tr(" · требуется проверка командованием"," · потрібна перевірка командуванням"):tr("Твой никнейм не распознан. Проверь принадлежность скриншота.","Твій нікнейм не розпізнано. Перевір належність скриншота.")):tr("Профиль MLBB не найден. Проверь привязку.","Профіль MLBB не знайдено. Перевір прив’язку.");}}catch{identityHint.textContent=tr("Не удалось проверить никнейм.","Не вдалося перевірити нікнейм.");}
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
   if(response.status===408){status.textContent=tr("Истекло время загрузки. Попробуй снова.","Час завантаження вичерпано. Спробуй знову.");return;}
   if(response.status===422){const code=String(result.error||"upload_not_completed");const messages={invalid_battle_id:tr("Проверь боевой ID","Перевір бойовий ID"),invalid_hero:tr("Проверь имя героя","Перевір ім’я героя"),invalid_kda:tr("Проверь KDA","Перевір KDA"),image_decode_failed:tr("Не удалось прочитать изображение. Попробуй JPEG или PNG.","Не вдалося прочитати зображення. Спробуй JPEG або PNG."),invalid_image_signature:tr("Формат файла не соответствует изображению.","Формат файлу не відповідає зображенню.")};status.textContent=(messages[code]||tr("Сервер отклонил загрузку","Сервер відхилив завантаження"))+" ("+code+")";return;}
   if(!response.ok||result.ok!==true||typeof result.match_id!=="string"||result.status!=="pending")throw Error("upload_not_confirmed");
   form.reset();status.textContent=tr("Матч отправлен на проверку офицеру.","Матч надіслано на перевірку офіцеру.");
  }catch{status.textContent=tr("Отправка не подтверждена. Проверь статус перед повтором.","Надсилання не підтверджено. Перевір статус перед повтором.");}
  finally{sending=false;button.disabled=false;fields.evidence.disabled=false;}
 });
 const historyButton=document.createElement("button");historyButton.type="button";historyButton.textContent=tr("Мои матчи · проверить статус","Мої матчі · перевірити статус");const history=document.createElement("div");history.setAttribute("role","status");historyButton.onclick=async()=>{historyButton.disabled=true;history.textContent=tr("Загрузка…","Завантаження…");try{const r=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData:tg.initData,my_matches:true}),signal:AbortSignal.timeout(10000)});const d=await r.json();if(!r.ok||!Array.isArray(d.matches))throw Error();history.replaceChildren();if(!d.matches.length)history.textContent=tr("Матчей пока нет","Матчів поки немає");for(const b of d.matches){const item=document.createElement("p");const label=b.status==="approved"?tr("Подтверждён","Підтверджено"):b.status==="rejected"?tr("Отклонён","Відхилено"):tr("На проверке","На перевірці");item.textContent=b.battle_id+" · "+b.hero+" · "+b.kills+"/"+b.deaths+"/"+b.assists+" · "+label;history.append(item);}}catch{history.textContent=tr("Не удалось получить историю. Повтори позже.","Не вдалося отримати історію. Повтори пізніше.");}finally{historyButton.disabled=false;}};const clanButton=document.createElement("button");clanButton.type="button";clanButton.textContent=tr("История матчей клана","Історія матчів клану");const clanHistory=document.createElement("div");clanHistory.setAttribute("role","status");clanButton.onclick=async()=>{clanButton.disabled=true;clanHistory.textContent=tr("Загрузка…","Завантаження…");try{const r=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData:tg.initData,clan_matches:true}),signal:AbortSignal.timeout(10000)});const d=await r.json();if(!r.ok||!Array.isArray(d.matches))throw Error();clanHistory.replaceChildren();if(d.matches.length){const filter=document.createElement("select");const all=document.createElement("option");all.value="";all.textContent=tr("Все игроки","Усі гравці");filter.append(all);for(const n of [...new Set(d.matches.map(b=>b.name))].sort()){const o=document.createElement("option");o.value=n;o.textContent=n;filter.append(o);}const summary=document.createElement("p");const refreshSummary=()=>{const rows=d.matches.filter(b=>!filter.value||b.name===filter.value);const wins=rows.filter(b=>b.win).length;const mvps=rows.filter(b=>b.mvp).length;const points=rows.reduce((n,b)=>n+(typeof b.points==="number"?b.points:0),0);summary.textContent=tr("По загруженной истории: ","За завантаженою історією: ")+rows.length+tr(" матчей · "," матчів · ")+wins+tr(" побед · "," перемог · ")+(rows.length?Math.round(wins*100/rows.length):0)+"% · MVP "+mvps+" · "+points+" pts"+(rows.some(b=>b.points===null)?tr(" (неполные данные очков)"," (неповні дані очок)"):"");};filter.onchange=()=>{for(const row of clanHistory.querySelectorAll("[data-clan-player]"))row.hidden=!!filter.value&&row.dataset.clanPlayer!==filter.value;refreshSummary();};clanHistory.append(filter,summary);refreshSummary();}if(!d.matches.length)clanHistory.textContent=tr("Нет подтверждённых матчей","Немає підтверджених матчів");for(const b of d.matches){const item=document.createElement("div");item.className="lw-award";item.dataset.clanPlayer=b.name;const name=document.createElement("strong");name.textContent=b.name+" · "+b.hero;const info=document.createElement("p");info.textContent=b.kills+"/"+b.deaths+"/"+b.assists+" · "+(b.win?tr("Победа","Перемога"):tr("Поражение","Поразка"))+(b.mvp?" · MVP":"")+" · "+(b.points===null?"—":"+"+b.points+" pts");const date=document.createElement("small");date.textContent=new Date(b.created_at).toLocaleString();item.append(name,info,date);clanHistory.append(item);}}catch{clanHistory.textContent=tr("Не удалось получить историю","Не вдалося отримати історію");}finally{clanButton.disabled=false;}};container.append(form,historyButton,history,clanButton,clanHistory);
}
