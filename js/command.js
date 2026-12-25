let commandBusy=false,pendingCommand=null;
// Keep the request ID of an unconfirmed command across restarts. A repeat with
// the same ID cannot be applied twice; a new ID could grant points again.
const lwCommandJournal={
 key:()=>state?.me?.id==null?null:"lw:command:pending:v1:"+state.me.id,
 read(){
  try{
   const p=JSON.parse(localStorage.getItem(this.key())||"null");
   if(!p||typeof p.key!=="string"||typeof p.title!=="string"||!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(p.id))return null;
   const c=JSON.parse(p.key);
   return c&&typeof c.action==="string"?{key:p.key,id:p.id,title:p.title}:null;
  }catch{return null;}
 },
 save(p){
  try{const k=this.key(),raw=JSON.stringify(p);if(!k)return false;localStorage.setItem(k,raw);return localStorage.getItem(k)===raw;}catch{return false;}
 },
 clear(){try{const k=this.key();if(k)localStorage.removeItem(k);}catch{}}
};
function renderCommand(){
 const el=document.getElementById("command-panel");el.replaceChildren();
 if(!state||!["ALPHA","OFFICER"].includes(state.me.rank))return;
 pendingCommand=lwCommandJournal.read()??pendingCommand;
 const alpha=state.me.rank==="ALPHA";
 const label=(ru,uk)=>tr(ru,uk);
 const make=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
 const action=make("select");action.style.cssText="width:100%;padding:12px;background:#19191c;color:#eee";
 const actions=[["points","Очки","Бали"],...(alpha?[["award","Выдать награду","Видати нагороду"],["revokeaward","Отозвать награду","Відкликати нагороду"],["addmember","Добавить участника","Додати учасника"],["removemember","Исключить","Виключити"],["restore","Восстановить","Відновити"],["bind","Привязать Telegram","Прив’язати Telegram"],["unbind","Отвязать Telegram","Відв’язати Telegram"],["promote","Назначить офицера","Призначити офіцера"],["demote","Снять офицера","Зняти офіцера"]]:[])];
 for(const [v,ru,uk] of actions){const o=make("option",label(ru,uk));o.value=v;action.append(o);}
 const fields=make("div");const submit=make("button",label("Подтвердить операцию","Підтвердити операцію"));
 el.append(action,fields,submit);if(alpha){const b=make('button',label('📢 Автоматические сообщения','📢 Автоматичні повідомлення'));b.onclick=()=>broadcastPanel(el);el.append(b);}
 const review=make("button",label("⚔ Проверка матчей MLBB","⚔ Перевірка матчів MLBB"));review.onclick=()=>lwReviewPanel(el);el.append(review);
 if(pendingCommand&&!commandBusy){
  const box=make("div");box.className="card";
  const repeat=make("button",label("Повторить безопасно","Повторити безпечно")),forget=make("button",label("Забыть операцию","Забути операцію"));
  box.append(make("strong",label("Неподтверждённая операция","Непідтверджена операція")),make("p",pendingCommand.title),make("small",label("Повтор не начислит очки второй раз.","Повтор не нарахує бали вдруге.")),repeat,forget);
  repeat.onclick=()=>{if(!commandBusy&&!busy&&pendingCommand)void send(JSON.parse(pendingCommand.key));};
  forget.onclick=()=>{if(commandBusy||!confirm(label("Сначала проверьте историю: операция могла выполниться. Забыть её?","Спочатку перевірте історію: операція могла виконатися. Забути її?")))return;pendingCommand=null;lwCommandJournal.clear();renderCommand();};
  el.prepend(box);
 }
 let member,delta,reason,name,telegram,kind,award;
 function input(placeholder,type="text"){const i=make("input");i.type=type;i.placeholder=placeholder;i.style.cssText="width:100%;padding:12px;margin:6px 0;background:#19191c;color:#eee;border:1px solid #594923;border-radius:8px";fields.append(i);return i;}
 function draw(){
 fields.replaceChildren();const a=action.value;
 if(a==="revokeaward"){award=make("select");award.style.cssText=action.style.cssText;for(const x of (state.awards??[]).filter(x=>x.kind!=="croix_du_loup")){const o=make("option",awardTitle(x.kind)+" · "+(state.members.find(m=>m.id===x.member_id)?.name??"—")+" · #"+x.id);o.value=String(x.id);award.append(o);}fields.append(award);return;}
 if(a==="addmember"){name=input(label("Имя участника","Ім’я учасника"));name.maxLength=50;return;}
 member=make("select");member.style.cssText=action.style.cssText;
 let list=a==="restore"?(state.archive??[]):state.members;
 list=list.filter(m=>a==="award"?true:a==="points"?(alpha||!["ALPHA","OFFICER"].includes(m.rank)):m.rank!=="ALPHA"&&(a!=="promote"||m.rank!=="OFFICER")&&(a!=="demote"||m.rank==="OFFICER"));
 for(const m of list){const o=make("option",m.name+" · "+rankTitle(lwDisplayRank(m))+" · "+m.points);o.value=String(m.id);member.append(o);}fields.append(member);
 if(a==="points"){delta=input(label("Очки: +100 или -50","Бали: +100 або -50"),"number");delta.step="1";reason=input(label("Причина","Причина"));reason.maxLength=500;}
 if(a==="award"){kind=make("select");kind.style.cssText=action.style.cssText;for(const [v,ru,uk] of awardKinds){const o=make("option",label(ru,uk));o.value=v;kind.append(o);}fields.append(kind);reason=input(label("Причина награждения","Причина нагородження"));reason.maxLength=500;}
 if(a==="bind")telegram=input("Telegram ID","text");
 }
 action.onchange=draw;draw();
 submit.onclick=async()=>{
 if(commandBusy||busy)return;
 const a=action.value;const c={action:a};
 if(a==="addmember"){c.name=name.value.trim();if(c.name.length<2||c.name.length>50)return alert(label("Введите имя (2–50 символов)","Введіть ім’я (2–50 символів)"));}
 else if(a==="revokeaward"){c.award_id=Number(award.value);if(!Number.isSafeInteger(c.award_id)||c.award_id<=0)return;}
 else{c.member_id=Number(member.value);if(!Number.isSafeInteger(c.member_id)||c.member_id<=0)return;}
 if(a==="award"){c.kind=kind.value;c.reason=reason.value.trim();if(!c.reason)return alert(label("Укажите причину","Вкажіть причину"));}
 if(a==="points"){c.delta=Number(delta.value);c.reason=reason.value.trim();if(!Number.isInteger(c.delta)||!c.delta||Math.abs(c.delta)>2147483647||!c.reason)return alert(label("Проверьте очки и причину","Перевірте бали та причину"));}
 if(a==="bind"){c.telegram_id=Number(telegram.value);if(!Number.isSafeInteger(c.telegram_id)||c.telegram_id<=0)return alert("Invalid Telegram ID");}
 const key=JSON.stringify(c);
 if(pendingCommand&&pendingCommand.key!==key)return alert(label("Сначала повторите предыдущую операцию с теми же данными.","Спочатку повторіть попередню операцію з тими самими даними."));
 const title=action.selectedOptions[0].textContent+" — "+(a==="addmember"?c.name:a==="revokeaward"?award.selectedOptions[0].textContent:member.selectedOptions[0].textContent)+(a==="award"?" / "+awardTitle(c.kind)+" / "+c.reason:a==="points"?" / "+c.delta+" pts / "+c.reason:a==="bind"?" / "+c.telegram_id:"");
 if(!confirm(title+"?"))return;
 const next=pendingCommand??{key,id:crypto.randomUUID(),title};
 if(!lwCommandJournal.save(next))return alert(label("Телефон не сохранил операцию, поэтому она не отправлена. Перезапустите штаб.","Телефон не зберіг операцію, тому її не надіслано. Перезапустіть штаб."));
 pendingCommand=next;
 await send(c);
 };
 async function send(c){
 commandBusy=true;submit.disabled=true;const status=document.getElementById("command-status");
 try{const r=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData:tg.initData,command:{...c,request_id:pendingCommand.id}})});const d=await r.json();if(!r.ok){if(r.status===400||r.status===403){pendingCommand=null;lwCommandJournal.clear();}throw Error(d.error??"server");}pendingCommand=null;lwCommandJournal.clear();const a=c.action;window.LWAudio?.play(a==="award"?"medal":a==="points"?(c.delta>0?"points":"remove"):a==="promote"?"rank":"success");status.textContent="";show("home");const toast=document.createElement("div");toast.setAttribute("role","status");toast.style.cssText="position:fixed;bottom:calc(85px + env(safe-area-inset-bottom));left:16px;right:16px;z-index:1000;background:#171719;color:#81c995;border:1px solid #594923;border-radius:12px;padding:16px;text-align:center;pointer-events:none";toast.textContent=label("✅ Операция выполнена","✅ Операцію виконано");document.body.append(toast);setTimeout(()=>toast.remove(),3000);await load();}
 catch(e){window.LWAudio?.play("error");status.textContent=pendingCommand?label("Результат неизвестен. Повторите те же данные.","Результат невідомий. Повторіть ті самі дані."):label("Операция отклонена. Проверьте права и данные.","Операцію відхилено. Перевірте права та дані.");}
 finally{commandBusy=false;submit.disabled=false;}
 }
}
async function broadcastPanel(el){if(state?.me?.rank!=="ALPHA")return;el.replaceChildren();const make=(tag,t)=>{const x=document.createElement(tag);if(t)x.textContent=t;el.append(x);return x;};make("h3",tr("Автоматические сообщения","Автоматичні повідомлення"));const back=make("button","⬅️");back.onclick=renderCommand;const status=make("p","…");const request=async a=>{const r=await fetch("https://ncbsueoengjrqeovushl.supabase.co/functions/v1/mini-app-api",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData:tg.initData,broadcast:a})});const d=await r.json();if(!r.ok)throw Error(d.error||"server");return d.broadcast;};try{const d=await request({type:"get"});status.textContent=tr("Время Франции","Час Франції");const enabled=make("input");enabled.type="checkbox";enabled.checked=d.enabled;make("span",tr(" Рассылка включена"," Розсилку увімкнено"));const time=make("input");time.type="time";time.value=d.send_at.slice(0,5);const msg=make("textarea");msg.value=d.greeting;msg.maxLength=2000;msg.style.cssText="width:100%;min-height:120px;background:#19191c;color:#eee";const save=make("button",tr("Сохранить","Зберегти"));save.onclick=async()=>{if(!confirm(tr("Сохранить настройки рассылки?","Зберегти налаштування розсилки?")))return;save.disabled=true;try{await request({type:"save",enabled:enabled.checked,send_at:time.value,greeting:msg.value});status.textContent="✓ "+tr("Сохранено","Збережено");}catch(e){status.textContent=e.message;}finally{save.disabled=false;}};}catch(e){status.textContent=e.message;}}

async function lwReviewPanel(el){
 el.replaceChildren();
 const add=(tag,t,parent=el)=>{const x=document.createElement(tag);x.textContent=t;parent.append(x);return x;};
 add("h3","MLBB · "+tr("Проверка матчей","Перевірка матчів"));
 add("button","←").onclick=renderCommand;
 const status=add("p","…");
 const request=async a=>{const r=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData:tg.initData,match_review:a})});const d=await r.json();if(!r.ok)throw Error(d.error==="telegram_auth"?label("Сессия истекла. Закройте и заново откройте HQ в Telegram.","Сесія завершилася. Закрийте та знову відкрийте HQ у Telegram."):d.error||"server");return d;};
 try{
 const d=await request({type:"list"});let remaining=d.matches.length;const updateCount=()=>status.textContent=tr("Ожидают проверки: ","Очікують перевірки: ")+remaining;updateCount();
 for(const m of d.matches){
 const c=add("div","");c.className="card";
 add("h3",m.name+" · "+m.battle_id,c);
 add("p",m.hero+" · "+m.kills+"/"+m.deaths+"/"+m.assists+" · "+(m.win?tr("Победа","Перемога"):tr("Поражение","Поразка"))+(m.mvp?" · MVP":""),c);
 const msg=add("p","",c);const view=add("button",tr("Скриншот","Скриншот"),c);
 const approve=add("button",tr("Подтвердить","Підтвердити"),c);approve.disabled=true;
 const reject=add("button",tr("Отклонить","Відхилити"),c);
 view.onclick=async()=>{view.disabled=true;try{const d=await request({type:"evidence",id:m.id});const img=document.createElement("img");img.style.maxWidth="100%";img.style.cursor="zoom-in";img.alt=tr("Скриншот матча","Скриншот матчу");img.onclick=()=>{const overlay=document.createElement("div");overlay.style.cssText="position:fixed;inset:0;z-index:9999;background:#000e;overflow:auto;display:flex;flex-direction:column;align-items:center;padding:12px";const close=document.createElement("button");close.textContent=tr("Закрыть","Закрити");close.onclick=()=>overlay.remove();const big=img.cloneNode();big.style.cssText="width:160%;max-width:none;align-self:flex-start;";overlay.append(close,big);document.body.append(overlay);};img.onload=()=>{approve.disabled=false;};img.onerror=()=>{msg.textContent=tr("Скриншот недоступен","Скриншот недоступний");view.disabled=false;};img.src=d.url;c.append(img);}catch(e){msg.textContent=e.message;view.disabled=false;}};
 for(const [b,decision] of [[approve,"approved"],[reject,"rejected"]])b.onclick=async()=>{if(!confirm(b.textContent+" — "+m.name+"?"))return;const was=approve.disabled;approve.disabled=reject.disabled=true;try{const d=await request({type:"decide",id:m.id,decision});window.LWAudio?.play(decision==="approved"?"success":"remove");msg.textContent=decision==="approved"?tr("✓ Матч подтверждён","✓ Матч підтверджено")+" · +"+d.result.points+" pts":tr("Матч отклонён","Матч відхилено");view.disabled=true;remaining=Math.max(0,remaining-1);updateCount();if(decision==="approved"){try{window.lwMountFangReview?.(c,"single",m.id);}catch{/* Existing PTS approval has already succeeded. */}}}catch(e){window.LWAudio?.play("error");msg.textContent=e.message;approve.disabled=was;reject.disabled=false;}};
 }
 }catch(e){status.textContent=e.message;}
}
