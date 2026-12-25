// Read selected file before sending; preserve original bytes for duplicate detection.
async function lwCompactSubmit(config,file,data,fetcher=fetch){
 const initData=window.Telegram?.WebApp?.initData||config.initData;
 if(!initData)throw Error("telegram_auth");
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),60000);
 try{
  const {bytes,mime}=await lwReadEvidence(file);
  const res=await fetcher(config.endpoint,{method:"POST",headers:{authorization:"Bearer "+config.publicJwt,apikey:config.publicJwt,"x-telegram-init-data":initData,"x-match-data":encodeURIComponent(JSON.stringify(data)),"content-type":mime},body:bytes,signal:controller.signal});
  const result=await res.json().catch(()=>({}));
  if(!res.ok||result.ok!==true)throw Error(result.error||String(res.status));
  return result;
 }catch(e){if(controller.signal.aborted)throw Error("timeout");throw e;}
 finally{clearTimeout(timer);}
}
function lwCompactError(code,lang){
 const rows={
 telegram_auth:["Сессия истекла. Закройте и снова откройте штаб.","Сеанс завершився. Закрийте та знову відкрийте штаб.","Session expired. Close and reopen HQ."],
 session_required:["Сессия устройства недоступна. Откройте штаб заново.","Сеанс пристрою недоступний. Відкрийте штаб знову.","Device session unavailable. Reopen HQ."],
 session_revoked:["Устройство отключено. Войдите с разрешённого устройства.","Пристрій відключено. Увійдіть з дозволеного пристрою.","Device revoked. Use an authorized device."],
 device_limit:["Лимит устройств. Отключите одно в центре безопасности.","Ліміт пристроїв. Відключіть один у центрі безпеки.","Device limit. Disconnect one in Security Center."],
 timeout:["Сервер не подтвердил получение. Проверьте у командования, затем повторите с тем же файлом.","Сервер не підтвердив отримання. Перевірте у командування, потім повторіть з тим самим файлом.","Receipt unconfirmed. Check with command, then retry with the same file."],
 already_submitted:["Этот скриншот уже зарегистрирован.","Цей скриншот уже зареєстровано.","This screenshot is already registered."],
 invalid_image:["Не удалось проверить изображение. Выберите исходный JPEG, PNG или WebP.","Не вдалося перевірити зображення. Оберіть оригінальний JPEG, PNG або WebP.","Image validation failed. Select the original JPEG, PNG or WebP."],
 invalid_image_signature:["Файл не является JPEG, PNG или WebP. Выберите исходный скриншот.","Файл не є JPEG, PNG або WebP. Оберіть оригінальний скриншот.","File is not JPEG, PNG or WebP. Select the original screenshot."],
 file_read_failed:["Не удалось прочитать файл. Выберите его снова.","Не вдалося прочитати файл. Оберіть його знову.","Could not read the file. Select it again."],
 invalid_size:["Недопустимый размер файла.","Неприпустимий розмір файлу.","Invalid file size."],
 disabled:["Загрузка временно закрыта.","Завантаження тимчасово закрито.","Uploads temporarily disabled."]
 };
 const aliases={"401":"telegram_auth","503":"timeout","504":"timeout","408":"timeout","session_unavailable":"timeout","session_expired":"session_required","upload_timeout":"timeout","storage_failed":"timeout","registration_failed":"timeout","Failed to fetch":"timeout","Load failed":"timeout","NetworkError when attempting to fetch resource.":"timeout"};
 const key=aliases[code]||code;const row=Object.prototype.hasOwnProperty.call(rows,key)?rows[key]:null;
 return row?row[lang==="uk"||lang==="ua"?1:lang==="en"?2:0]:null;
}
window.lwMountHistoryForm=function(root,config){
const form=document.createElement("form");
const t=(ru,uk,en)=>document.documentElement.lang==="uk"?uk:document.documentElement.lang==="en"?en:ru;
const title=document.createElement("h3");title.className="gold";title.textContent="MLBB · 5 матчей";form.append(title);
function field(parent,label,type,attrs={}){const l=document.createElement("label");l.textContent=label;const el=document.createElement("input");el.type=type;Object.assign(el,attrs);l.append(el);parent.append(l);return el;}
const label=document.createElement("label");const file=document.createElement("input");file.type="file";file.accept=LW_EVIDENCE_ACCEPT;file.style.cssText="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none";const pick=document.createElement("button");pick.type="button";pick.onclick=()=>file.click();const filename=document.createElement("small");filename.style.cssText="display:block;overflow-wrap:anywhere;margin:6px 0";form.append(label,file,pick,filename);
const winsLabel=document.createElement("label"),lossesLabel=document.createElement("label");const wins=document.createElement("input"),losses=document.createElement("input");for(const el of [wins,losses]){el.type="number";el.min="0";el.max="5";el.step="1";el.required=true;el.inputMode="numeric";}form.append(winsLabel,wins,lossesLabel,losses);
const btn=document.createElement("button");btn.type="submit";btn.textContent="Отправить на подтверждение";const status=document.createElement("p");status.setAttribute("role","status");form.append(status,btn);
const refresh=()=>{winsLabel.textContent=t("Количество побед","Кількість перемог","Wins");lossesLabel.textContent=t("Количество поражений","Кількість поразок","Losses");title.textContent=t("MLBB · 5 матчей","MLBB · 5 матчів","MLBB · 5 matches");label.textContent=t("Скриншот пяти игр","Скриншот п’яти ігор","Screenshot of five games");pick.textContent=t("Выбрать файл","Обрати файл","Choose file");filename.textContent=(file.files&&file.files[0]&&file.files[0].name)||t("Файл не выбран","Файл не обрано","No file selected");btn.textContent=t("Отправить на подтверждение","Надіслати на підтвердження","Submit for approval");};file.addEventListener("change",refresh);form.addEventListener("reset",()=>Promise.resolve().then(refresh));root.replaceChildren(form);const observer=new MutationObserver(()=>{if(!form.isConnected){observer.disconnect();return;}refresh();});observer.observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});refresh();
form.addEventListener("submit",async e=>{e.preventDefault();if(btn.disabled)return;btn.disabled=true;try{const f=file.files[0];if(!f||f.size<12||f.size>LW_EVIDENCE_MAX)throw Error(t("Выберите изображение до 5 МБ","Оберіть зображення до 5 МБ","Choose an image up to 5 MB"));const w=Number(wins.value),l=Number(losses.value);if(wins.value===""||losses.value===""||!Number.isInteger(w)||!Number.isInteger(l)||w<0||l<0||w>5||l>5||w+l!==5)throw Error(t("Укажите победы и поражения: сумма должна быть 5.","Вкажіть перемоги та поразки: сума має бути 5.","Enter wins and losses: total must be 5."));const data={wins:w,losses:l,mvp:0};status.textContent=t("Отправка…","Надсилання…","Submitting…");const result=await lwCompactSubmit(config,f,data);status.textContent=t("Заявка зарегистрирована","Заявку зареєстровано","Submission registered")+(result.id?" · "+String(result.id).slice(-8):"");form.reset();}catch(err){status.textContent=lwCompactError(err.message,document.documentElement.lang)||err.message;}finally{btn.disabled=false;}});
};