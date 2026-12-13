
function show(id){
document.querySelectorAll('section').forEach(
s=>s.classList.remove('active')
);
document.getElementById(id).classList.add('active');
window.scrollTo(0,0);
}

const tg=window.Telegram?.WebApp;
if(tg){
tg.ready();
tg.expand();
}
const translations=[["Добро пожаловать","Вітаємо"],["Боец LONE WOLF","Боєць LONE WOLF"],["Участники*","Учасники*"],["Штаб клана","Штаб клану"],["Личный состав","Особовий склад"],["Рейтинг бойцов","Рейтинг бійців"],["Воинские звания","Військові звання"],["Устав клана","Статут клану"],["Турниры","Турніри"],["Командование","Командування"],["Предварительный состав","Попередній склад"],["Рейтинговый сезон","Рейтинговий сезон"],["Система баллов готовится к запуску.","Система балів готується до запуску."],["Иерархия клана","Ієрархія клану"],["Командир клана","Командир клану"],["Офицер командования","Офіцер командування"],["Опытный участник","Досвідчений учасник"],["Новый участник","Новий учасник"],["Уважение к участникам.","Повага до учасників."],["Дисциплина и командная игра.","Дисципліна та командна гра."],["Стремление к развитию.","Прагнення до розвитку."],["Запрет оскорблений и спама.","Заборона образ і спаму."],["Соблюдение правил клана.","Дотримання правил клану."],["Расписание пока не опубликовано.","Розклад ще не опубліковано."],["Панель находится в разработке.","Панель у розробці."],["Управление будет доступно после подключения защищённой базы данных.","Керування буде доступне після підключення захищеної бази даних."],["Демонстрационные данные","Демонстраційні дані"],["Состав","Склад"],["Админ","Адмін"]];
const nodes=[];const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(walker.nextNode()){const n=walker.currentNode;if(!n.parentElement.closest('script,style,#lang-uk,#lang-ru'))nodes.push([n,n.nodeValue]);}
function applyLanguage(lang){document.documentElement.lang=lang;for(const [n,original] of nodes){let value=original;if(lang==='uk')for(const [ru,uk] of translations)value=value.replaceAll(ru,uk);n.nodeValue=value;}for(const l of ['uk','ru']){const b=document.getElementById('lang-'+l);b.style.borderColor=l===lang?'#d4af37':'#594923';b.setAttribute('aria-pressed',String(l===lang));}try{localStorage.setItem('lw-language',lang)}catch{}}
const api="https://ncbsueoengjrqeovushl.supabase.co/functions/v1/mini-app-api";
let state=null,busy=false;
const tr=(ru,uk)=>document.documentElement.lang==="uk"?uk:ru;
function rankTitle(rank){return rank==="ALPHA"?"НАЧАЛЬНИК":rank;}
function renderProfile(){
 const m=state?.me;
 const put=(id,v)=>document.getElementById(id).textContent=v;
 const date=v=>v?new Date(v).toLocaleDateString(document.documentElement.lang==="uk"?"uk-UA":"ru-RU",{timeZone:"Europe/Paris"}):tr("Не указана","Не вказана");
 put("profile-name",m?.name??"—");put("profile-rank",rankTitle(m?.rank??"—"));put("profile-points",m?m.points+" pts":"—");
 put("profile-joined",tr("Дата вступления: ","Дата вступу: ")+date(m?.joined_at));
 put("profile-position",tr("Место в рейтинге: ","Місце в рейтингу: ")+(m?state.members.findIndex(x=>x.id===m.id)+1:"—"));
 const bar=document.getElementById("profile-progress");const target=m?.rank==="RECRUE"?100:m?.rank==="VÉTÉRAN"?600:0;const base=m?.rank==="VÉTÉRAN"?100:0;
 bar.hidden=!target;bar.value=target?Math.max(0,Math.min(100,(m.points-base)/(target-base)*100)):0;
 put("profile-next",!m?"—":target?tr("До звания ","До звання ")+(target===100?"VÉTÉRAN":"ELITA")+": "+Math.max(0,target-m.points)+" pts":m.rank==="ELITA"?tr("Высшее звание по очкам","Найвище звання за балами"):tr("Командное звание","Командне звання"));
 const el=document.getElementById("profile-history");el.replaceChildren();
 const history=state?.history??[];
 if(!history.length)el.textContent=m?tr("История пока пуста","Історія поки порожня"):"—";
 for(const h of history){const row=document.createElement("div");row.style.cssText="padding:12px 0;border-bottom:1px solid #333;overflow-wrap:anywhere";const amount=document.createElement("strong");amount.style.color=h.points>=0?"#81c995":"#f28b82";amount.textContent=(h.points>0?"+":"")+h.points+" pts";const reason=document.createElement("p");reason.textContent=h.reason??"—";const meta=document.createElement("small");meta.textContent=date(h.created_at)+" · "+(h.actor_name??"—");row.append(amount,reason,meta);el.append(row);}
}
const awardKinds=[["week","🏆 Боец недели","🏆 Боєць тижня"],["month","👑 Боец месяца","👑 Боєць місяця"],["loyalty","🎖 Верность клану","🎖 Вірність клану"],["combat","⚔️ Боевые заслуги","⚔️ Бойові заслуги"],["team","🛡 Командный дух","🛡 Командний дух"]];
function awardTitle(k){const a=awardKinds.find(x=>x[0]===k);return a?tr(a[1],a[2]):k;}
function renderAwards(){for(const id of ["profile-awards","hall-awards"]){const el=document.getElementById(id);el.replaceChildren();const list=(state?.awards??[]).filter(a=>id==="hall-awards"||a.member_id===state?.me.id);if(!list.length)el.textContent=tr("Наград пока нет","Нагород поки немає");for(const a of list){const row=document.createElement("div");row.style.cssText="padding:12px 0;border-bottom:1px solid #333;overflow-wrap:anywhere";const h=document.createElement("strong");h.className="gold";h.textContent=awardTitle(a.kind)+(id==="hall-awards"?" · "+(state.members.find(m=>m.id===a.member_id)?.name??"—"):"");const p=document.createElement("p");p.textContent=a.reason;const meta=document.createElement("small");meta.textContent=new Date(a.created_at).toLocaleDateString(document.documentElement.lang==="uk"?"uk-UA":"ru-RU")+" · "+a.actor_name;row.append(h,p,meta);el.append(row);}}}
let commandBusy=false,pendingCommand=null;
function renderCommand(){
 const el=document.getElementById("command-panel");el.replaceChildren();
 if(!state||!["ALPHA","OFFICER"].includes(state.me.rank))return;
 const alpha=state.me.rank==="ALPHA";
 const label=(ru,uk)=>tr(ru,uk);
 const make=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
 const action=make("select");action.style.cssText="width:100%;padding:12px;background:#19191c;color:#eee";
 const actions=[["points","Очки","Бали"],...(alpha?[["award","Выдать награду","Видати нагороду"],["revokeaward","Отозвать награду","Відкликати нагороду"],["addmember","Добавить участника","Додати учасника"],["removemember","Исключить","Виключити"],["restore","Восстановить","Відновити"],["bind","Привязать Telegram","Прив’язати Telegram"],["unbind","Отвязать Telegram","Відв’язати Telegram"],["promote","Назначить офицера","Призначити офіцера"],["demote","Снять офицера","Зняти офіцера"]]:[])];
 for(const [v,ru,uk] of actions){const o=make("option",label(ru,uk));o.value=v;action.append(o);}
 const fields=make("div");const submit=make("button",label("Подтвердить операцию","Підтвердити операцію"));
 el.append(action,fields,submit);
 let member,delta,reason,name,telegram,kind,award;
 function input(placeholder,type="text"){const i=make("input");i.type=type;i.placeholder=placeholder;i.style.cssText="width:100%;padding:12px;margin:6px 0;background:#19191c;color:#eee;border:1px solid #594923;border-radius:8px";fields.append(i);return i;}
 function draw(){
 fields.replaceChildren();const a=action.value;
 if(a==="revokeaward"){award=make("select");award.style.cssText=action.style.cssText;for(const x of state.awards??[]){const o=make("option",awardTitle(x.kind)+" · "+(state.members.find(m=>m.id===x.member_id)?.name??"—")+" · #"+x.id);o.value=String(x.id);award.append(o);}fields.append(award);return;}
 if(a==="addmember"){name=input(label("Имя участника","Ім’я учасника"));name.maxLength=50;return;}
 member=make("select");member.style.cssText=action.style.cssText;
 let list=a==="restore"?(state.archive??[]):state.members;
 list=list.filter(m=>a==="award"?true:a==="points"?(alpha||!["ALPHA","OFFICER"].includes(m.rank)):m.rank!=="ALPHA"&&(a!=="promote"||m.rank!=="OFFICER")&&(a!=="demote"||m.rank==="OFFICER"));
 for(const m of list){const o=make("option",m.name+" · "+rankTitle(m.rank)+" · "+m.points);o.value=String(m.id);member.append(o);}fields.append(member);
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
 if(!confirm(action.selectedOptions[0].textContent+" — "+(a==="addmember"?c.name:a==="revokeaward"?award.selectedOptions[0].textContent:member.selectedOptions[0].textContent)+(a==="award"?" / "+awardTitle(c.kind)+" / "+c.reason:a==="points"?" / "+c.delta+" pts / "+c.reason:a==="bind"?" / "+c.telegram_id:"")+"?"))return;
 pendingCommand??={key,id:crypto.randomUUID()};
 commandBusy=true;submit.disabled=true;const status=document.getElementById("command-status");
 try{const r=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData:tg.initData,command:{...c,request_id:pendingCommand.id}})});const d=await r.json();if(!r.ok){if(r.status===400||r.status===403)pendingCommand=null;throw Error(d.error??"server");}pendingCommand=null;status.textContent="";show("home");const toast=document.createElement("div");toast.setAttribute("role","status");toast.style.cssText="position:fixed;bottom:calc(85px + env(safe-area-inset-bottom));left:16px;right:16px;z-index:1000;background:#171719;color:#81c995;border:1px solid #594923;border-radius:12px;padding:16px;text-align:center;pointer-events:none";toast.textContent=label("✅ Операция выполнена","✅ Операцію виконано");document.body.append(toast);setTimeout(()=>toast.remove(),3000);await load();}
 catch(e){status.textContent=pendingCommand?label("Результат неизвестен. Повторите те же данные.","Результат невідомий. Повторіть ті самі дані."):label("Операция отклонена. Проверьте права и данные.","Операцію відхилено. Перевірте права та дані.");}
 finally{commandBusy=false;submit.disabled=false;}
 };
}
function renderStats54(){
 const t=tr;const el=document.getElementById("stats54-body");const sel=document.getElementById("stats54-period");[t("Неделя","Тиждень"),t("Месяц","Місяць"),t("Всё время","Увесь час")].forEach((v,i)=>sel.options[i].textContent=v);document.getElementById("stats54-button").textContent="📊 "+t("Статистика","Статистика");const stats=state?.statistics;if(!stats){el.textContent="—";return;}const rows=stats.periods[sel.value]??[];const fmt=r=>"+"+r.earned+" / −"+r.lost+" · "+t("итог","підсумок")+" "+(r.earned-r.lost);const sum=k=>rows.reduce((a,r)=>a+Number(r[k]),0);const top=rows.filter(r=>r.earned>0).slice(0,5);const own=rows.find(r=>r.id===state.me.id);const candidate=k=>stats.periods[k]?.find(r=>r.earned>0)?.name??"—";el.textContent="\n"+t("Начислено","Нараховано")+": +"+sum("earned")+"\n"+t("Списано","Списано")+": −"+sum("lost")+"\n"+t("Операции","Операції")+": "+sum("operations")+"\n\n🏆 TOP 5\n"+(top.map((r,i)=>(i+1)+". "+r.name+" · "+fmt(r)).join("\n")||"—")+"\n\n"+t("Моя динамика","Моя динаміка")+"\n"+(own?fmt(own):"—")+"\n\n"+t("Кандидат недели","Кандидат тижня")+": "+candidate("week")+"\n"+t("Кандидат месяца","Кандидат місяця")+": "+candidate("month")+"\n\n"+t("Звания","Звання")+"\n"+["ALPHA","OFFICER","ELITA","VÉTÉRAN","RECRUE"].map(k=>rankTitle(k)+": "+rows.filter(r=>r.rank===k).length).join("\n")+"\n\n"+t("Динамика клана (30 дней)","Динаміка клану (30 днів)")+"\n"+(stats.daily.map(r=>r.activity_date+": "+(r.net>0?"+":"")+r.net).join("\n")||"—")+(stats.command?"\n\n"+t("Операции командования (всё время)","Операції командування (увесь час)")+"\n"+stats.command.map(r=>r.actor_name+": "+r.operations).join("\n"):"");
}

const voiceRooms=[["general","Общий канал","Загальний канал",30],["command","Командование","Командування",10],["alpha","Отряд ALPHA","Загін ALPHA",10],["bravo","Отряд BRAVO","Загін BRAVO",10],["charlie","Отряд CHARLIE","Загін CHARLIE",10],["training","Тренировочная","Тренувальна",10],["afk","AFK","AFK",30]];
let voiceRoom=null,voiceId=null,voiceBusy=false;
const voiceStatus=v=>document.getElementById("voice-status").textContent=v;
function voiceRender(){
 const el=document.getElementById("voice-rooms");el.replaceChildren();
 for(const [id,ru,uk,cap] of voiceRooms){if(id==="command"&&!["ALPHA","OFFICER"].includes(state?.me?.rank))continue;const b=document.createElement("button");b.textContent=(id==="command"?"🔒 ":"🔊 ")+tr(ru,uk)+" · "+cap;b.disabled=voiceBusy||voiceId===id;b.onclick=()=>voiceJoin(id);el.append(b);const ext=document.createElement("button");ext.textContent="🌐 Safari · "+tr(ru,uk);ext.disabled=voiceBusy;ext.onclick=()=>voiceExternal(id);el.append(ext);}
 const mic=document.getElementById("voice-mic");mic.disabled=!voiceRoom||voiceBusy||voiceId==="afk";mic.style.background=voiceRoom?.localParticipant.isMicrophoneEnabled?"#214b32":"#332323";mic.textContent=voiceRoom?.localParticipant.isMicrophoneEnabled?"🎙 "+tr("Выключить микрофон","Вимкнути мікрофон"):"🔇 "+tr("Включить микрофон","Увімкнути мікрофон");
 const people=document.getElementById("voice-people");people.replaceChildren();if(voiceRoom){for(const p of [voiceRoom.localParticipant,...voiceRoom.remoteParticipants.values()]){const e=document.createElement("p");e.textContent=(p.isSpeaking?"🟢 ":"⚪ ")+(p.name||p.identity)+(p.isMicrophoneEnabled?" 🎙":" 🔇");people.append(e);}}
}
async function voiceDisconnect(){const r=voiceRoom;voiceRoom=null;voiceId=null;if(r)await r.disconnect();document.getElementById("voice-audio").replaceChildren();}
async function voiceLeave(){if(voiceBusy)return;voiceBusy=true;try{await voiceDisconnect();voiceStatus(tr("Отключено","Відключено"));}finally{voiceBusy=false;voiceRender();}}
async function voiceJoin(id){if(voiceBusy)return;voiceBusy=true;voiceRender();try{
 await voiceDisconnect();voiceStatus(tr("Подключение…","Підключення…"));
 if(!window.LivekitClient)throw Error("sdk");
 const res=await fetch("https://ncbsueoengjrqeovushl.supabase.co/functions/v1/voice-api",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData:tg.initData,room:id})});const d=await res.json();if(!res.ok)throw Error(d.error||"server");
 const L=window.LivekitClient;const r=new L.Room();voiceRoom=r;voiceId=id;
 r.on(L.RoomEvent.TrackSubscribed,(track)=>{if(track.kind==="audio"){const el=track.attach();el.autoplay=true;document.getElementById("voice-audio").append(el);}});
 r.on(L.RoomEvent.TrackUnsubscribed,track=>track.detach().forEach(e=>e.remove()));
 for(const event of [L.RoomEvent.ParticipantConnected,L.RoomEvent.ParticipantDisconnected,L.RoomEvent.ActiveSpeakersChanged,L.RoomEvent.TrackMuted,L.RoomEvent.TrackUnmuted,L.RoomEvent.LocalTrackPublished,L.RoomEvent.LocalTrackUnpublished])r.on(event,voiceRender);
 r.on(L.RoomEvent.Disconnected,()=>{if(voiceRoom===r){voiceRoom=null;voiceId=null;document.getElementById("voice-audio").replaceChildren();voiceStatus(tr("Связь завершена","Зв’язок завершено"));voiceRender();}});
 await r.connect(d.url,d.token);try{await r.startAudio();}catch{}voiceStatus(tr("Подключено · микрофон выключен","Підключено · мікрофон вимкнено"));
 }catch(e){await voiceDisconnect();voiceStatus(tr("Ошибка подключения: ","Помилка підключення: ")+String(e.message).slice(0,120));}finally{voiceBusy=false;voiceRender();}}

async function voiceCopy(){
 const field=document.getElementById("voice-copy-field");if(!field.value)return;
 try{await navigator.clipboard.writeText(field.value);voiceStatus("Ссылка скопирована. Откройте Safari вручную в течение 90 секунд.");}
 catch{field.hidden=false;field.style.display="block";field.focus();field.select();voiceStatus("Скопируйте ссылку из поля вручную.");}
}
async function voiceExternal(id){
 if(voiceBusy)return;voiceBusy=true;voiceRender();
 try{await voiceDisconnect();const res=await fetch("https://ncbsueoengjrqeovushl.supabase.co/functions/v1/voice-api",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData:tg.initData,room:id,external:true})});const d=await res.json();if(!res.ok)throw Error(d.error);
 const a=document.getElementById("voice-external-link");a.href="https://denys877.github.io/lone-wolf-hq/voice.html#"+encodeURIComponent(d.pass);a.hidden=false;const copy=document.getElementById("voice-copy");copy.hidden=false;copy.style.display="block";const field=document.getElementById("voice-copy-field");field.value=a.href;field.hidden=true;field.style.display="none";a.onclick=e=>{e.preventDefault();tg.openLink(a.href);a.hidden=true;a.removeAttribute("href");};voiceStatus(tr("Пропуск готов на 90 секунд. Нажмите открыть браузер.","Перепустка готова на 90 секунд. Відкрийте браузер."));
 }catch(e){voiceStatus("External voice: "+e.message);}finally{voiceBusy=false;voiceRender();}
}
async function voiceTestMic(){
 const el=document.getElementById("voice-diagnostic");
 if(voiceBusy)return;
 if(voiceRoom?.localParticipant.isMicrophoneEnabled){el.textContent="Выключите микрофон перед тестом";return;}
 voiceBusy=true;voiceRender();
 let stream;
 try{
 el.textContent="HTTPS: "+window.isSecureContext+"\nMediaDevices: "+Boolean(navigator.mediaDevices?.getUserMedia)+"\n";
 if(!navigator.mediaDevices?.getUserMedia)throw Error("getUserMedia unavailable");
 stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
 el.textContent+="OK: "+stream.getAudioTracks().length+" audio track(s).";
 }catch(e){el.textContent+=(e.name||"Error")+": "+e.message;}
 finally{stream?.getTracks().forEach(t=>t.stop());voiceBusy=false;voiceRender();}
}
async function voiceMic(){if(!voiceRoom||voiceBusy||voiceId==="afk")return;voiceBusy=true;voiceRender();try{await voiceRoom.localParticipant.setMicrophoneEnabled(!voiceRoom.localParticipant.isMicrophoneEnabled);voiceStatus(voiceRoom.localParticipant.isMicrophoneEnabled?tr("Микрофон включён","Мікрофон увімкнено"):tr("Микрофон выключен","Мікрофон вимкнено"));}catch(e){voiceStatus(tr("Ошибка микрофона: ","Помилка мікрофона: ")+String(e?.message||e).slice(0,150));}finally{voiceBusy=false;voiceRender();}}
async function voiceAudio(){try{await voiceRoom?.startAudio();}catch{voiceStatus(tr("Не удалось включить звук","Не вдалося увімкнути звук"));}}

async function securityRequest58(payload){const r=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData:tg.initData,...payload})});const d=await r.json();if(!r.ok)throw Error(d.error||"server");return d;}
async function openSecurity58(){
 if(state?.me.rank!=="ALPHA")return;
 show("security58");const el=document.getElementById("security58events");el.textContent="…";
 try{const d=await securityRequest58({security:true});el.replaceChildren();
 const add=(tag,t)=>{const n=document.createElement(tag);n.textContent=t;el.append(n);return n;};
 const action=async a=>{if(!confirm(tr("Подтвердить операцию?","Підтвердити операцію?")))return;try{await securityRequest58({security_action:a});await openSecurity58();}catch(e){alert(e.message);}};
 add("h3",d.locked?"LOCKDOWN ACTIVE":"PROTECTION ACTIVE");
 add("button",d.locked?tr("Снять экстренную блокировку","Зняти екстрене блокування"):"🚨 EMERGENCY LOCKDOWN").onclick=()=>action({type:"lock",locked:!d.locked});
 add("p",tr("События (последние 50): ","Події (останні 50): ")+d.events.length+" · "+tr("Блокировки: ","Блокування: ")+d.blocks.length);
 const member=add("select","");for(const m of d.members.filter(m=>m.rank!=="ALPHA")){const o=document.createElement("option");o.value=m.id;o.textContent=m.name+" · "+m.rank;member.append(o);}
 const duration=add("select","");for(const [v,t] of [[15,"15 min"],[60,"1 h"],[1440,"24 h"],[10080,"7 d"]]){const o=document.createElement("option");o.value=v;o.textContent=t;duration.append(o);}
 add("button",tr("Заблокировать Mini App","Заблокувати Mini App")).onclick=()=>action({type:"block",member_id:Number(member.value),minutes:Number(duration.value)});
 for(const b of d.blocks){const m=d.members.find(m=>m.id===b.member_id);add("p",(m?.name??"#"+b.member_id)+" · "+new Date(b.until_at).toLocaleString());add("button",tr("Разблокировать","Розблокувати")).onclick=()=>action({type:"unblock",member_id:b.member_id});}
 const labels={forbidden:tr("Недостаточно полномочий","Недостатньо повноважень"),command_rejected:tr("Команда отклонена","Команду відхилено"),rate_limit:tr("Превышен лимит","Перевищено ліміт")};
 for(const e of d.events){const m=d.members.find(m=>m.id===e.member_id);add("p",new Date(e.created_at).toLocaleString()+" · "+(m?m.name+" · "+m.rank:"#"+e.member_id)+" · "+(labels[e.event]??e.event));}
 }catch(e){el.textContent=tr("Не удалось загрузить журнал: ","Не вдалося завантажити журнал: ")+e.message;}
}
function render(){
 const securityButton=document.getElementById("security58button");
 securityButton.hidden=state?.me.rank!=="ALPHA";securityButton.style.display=state?.me.rank==="ALPHA"?"block":"none";
 if(state?.me.rank!=="ALPHA")document.getElementById("security58events").replaceChildren();
 voiceRender();
 renderStats54();
 renderCommand();
 renderProfile();renderAwards();
 document.getElementById("count").textContent=state?.members.length??"—";
 document.getElementById("total").textContent=state?state.members.reduce((a,m)=>a+m.points,0):"—";
 document.getElementById("username").textContent=state?state.me.name+" · "+rankTitle(state.me.rank)+" · "+state.me.points+" pts":"—";
 for(const [id,ranked] of [["roster",false],["ranking",true]]){
 const el=document.getElementById(id);el.replaceChildren();
 const members=state?[...state.members]:[];if(!ranked)members.sort((a,b)=>a.name.localeCompare(b.name));
 members.forEach((m,i)=>{const row=document.createElement("div");row.className="member";const name=document.createElement("span");name.textContent=(ranked?(i+1)+". ":"")+m.name;const info=document.createElement("span");info.className="gold";info.textContent=rankTitle(m.rank)+" · "+m.points+" pts";row.append(name,info);el.append(row);});
 }
 const admin=state&&["ALPHA","OFFICER"].includes(state.me.rank);
 document.querySelectorAll('button[onclick="show(\'admin\')"]').forEach(b=>b.hidden=!admin);
}
async function load(language){
 if(busy)return;busy=true;document.querySelectorAll("#lang-uk,#lang-ru,#refresh").forEach(b=>b.disabled=true);
 const status=document.getElementById("status");status.textContent=tr("Загрузка…","Завантаження…");
 try{
 if(!tg?.initData)throw Error("telegram_auth");
 const r=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData:tg.initData,...(language?{language}:{})})});
 const d=await r.json();if(!r.ok)throw Error(d.error??"server");
 state=d;applyLanguage(d.language);render();status.textContent=tr("Данные обновлены","Дані оновлено");
 }catch(e){state=null;render();status.textContent=e.message==="not_linked"?tr("Привяжите Telegram к профилю через командира.","Прив’яжіть Telegram до профілю через командира."):e.message==="telegram_auth"?tr("Откройте приложение из Telegram заново.","Відкрийте застосунок із Telegram знову."):tr("Не удалось загрузить данные. Повторите попытку.","Не вдалося завантажити дані. Спробуйте ще раз.");}
 finally{busy=false;document.querySelectorAll("#lang-uk,#lang-ru,#refresh").forEach(b=>b.disabled=false);}
}
function setLanguage(lang){if(!busy)load(lang);}
translations.push(["Зал славы","Зала слави"],["Награды","Нагороди"],["Мой профиль","Мій профіль"],["Профиль","Профіль"],["Прогресс звания","Прогрес звання"],["История очков","Історія балів"],["Последние 30 операций","Останні 30 операцій"],["Всего очков","Усього балів"],["Участники","Учасники"],["Обновить","Оновити"],["От 600 очков","Від 600 балів"],["от 100 очков","від 100 балів"],["от 0 очков","від 0 балів"],["Управление очками пока доступно в чат-боте.","Керування балами поки доступне в чат-боті."]);
applyLanguage(tg?.initDataUnsafe?.user?.language_code?.startsWith("uk")?"uk":"ru");render();load();
