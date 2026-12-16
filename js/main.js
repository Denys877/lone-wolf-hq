var lwPresenceMap=null,lwPresenceAt=0,lwPresenceBusy=false;
function lwPresenceLabel(ru,uk,en){return document.documentElement.lang==="en"?en:tr(ru,uk);}
function lwPresencePaint(){const fresh=lwPresenceMap&&Date.now()-lwPresenceAt<70000;const count=document.getElementById("lw-presence-count");if(count)count.textContent="● "+(fresh?Object.values(lwPresenceMap).filter(x=>x==="online").length:"—")+" "+lwPresenceLabel("онлайн","онлайн","online");document.querySelectorAll("[data-lw-presence]").forEach(el=>{const status=fresh?(lwPresenceMap[el.dataset.lwPresence]||"offline"):"unknown";el.style.color=status==="online"?"#4ade80":status==="recent"?"#d4af37":"#9ca3af";el.textContent="● "+(status==="online"?lwPresenceLabel("В штабе","У штабі","In HQ"):status==="recent"?lwPresenceLabel("Недавно активен","Нещодавно активний","Recently active"):status==="offline"?lwPresenceLabel("Не в сети","Не в мережі","Offline"):"—");});}
async function lwPresenceTick(){if(document.hidden||!state?.me||!tg?.initData||lwPresenceBusy)return;lwPresenceBusy=true;try{const r=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},signal:AbortSignal.timeout(8000),body:JSON.stringify({initData:tg.initData,presence:true})});if(!r.ok)throw Error();const d=await r.json();if(!Array.isArray(d.presence))throw Error();lwPresenceMap=Object.fromEntries(d.presence.map(x=>[String(x.id),x.status]));lwPresenceAt=Date.now();}catch{}finally{lwPresenceBusy=false;lwPresencePaint();}}
setInterval(lwPresenceTick,30000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)lwPresenceTick();});
function render(){
 const matchPanel=document.getElementById("mlbb-match-panel");if(matchPanel){const allowed=!!state?.me;matchPanel.hidden=!allowed;if(allowed)matchPanel.style.removeProperty("display");else matchPanel.style.setProperty("display","none","important");}

 const securityButton=document.getElementById("security58button");document.getElementById("birthday-admin").hidden=state?.me.rank!=="ALPHA";if(state?.me.rank!=="ALPHA")document.getElementById("birthday-list").replaceChildren();
 securityButton.hidden=state?.me.rank!=="ALPHA";securityButton.style.display=state?.me.rank==="ALPHA"?"block":"none";
 if(state?.me.rank!=="ALPHA")document.getElementById("security58events").replaceChildren();
 voiceRender();
 renderStats54();
 renderCommand();
 renderProfile();renderAwards();
 document.getElementById("count").textContent=state?.members.length??"—";
 document.getElementById("total").textContent=state?state.members.reduce((a,m)=>a+m.points,0):"—";
 document.getElementById("username").textContent=state?state.me.name:"—";
 const meta=document.getElementById("lw-player-meta");meta.textContent=state?rankTitle(state.me.rank)+" · "+state.me.points+" "+tr("баллов","балів"):"";const badge=document.getElementById("lw-player-badge");badge.replaceChildren();if(state)badge.append(lwInsignia(state.me.rank));
 for(const [id,ranked] of [["roster",false],["ranking",true]]){
 const el=document.getElementById(id);el.replaceChildren();
 const members=state?[...state.members]:[];if(!ranked)members.sort((a,b)=>a.name.localeCompare(b.name));
 members.forEach((m,i)=>{const row=document.createElement("div");row.className="member lw-member";row.dataset.rank=lwRankKey(m.rank);const name=document.createElement("span");name.textContent=(ranked?(i+1)+". ":"")+m.name;const info=document.createElement("span");info.className="gold";info.textContent=rankTitle(m.rank)+" · "+m.points+" pts";const identity=document.createElement("div");identity.className="lw-member-name";identity.append(lwInsignia(m.rank),name);if(!ranked){const dot=document.createElement("small");dot.dataset.lwPresence=String(m.id);dot.style.cssText="display:block;font-size:11px";name.append(dot);}row.append(identity,info);el.append(row);});
 }
 lwPresencePaint();
 const admin=state&&["ALPHA","OFFICER"].includes(state.me.rank);
 document.querySelectorAll('button[onclick="show(\'admin\')"]').forEach(b=>b.hidden=!admin);
}
async function load(language){
 if(busy)return false;busy=true;document.querySelectorAll("#lang-uk,#lang-ru,#lang-en,#refresh").forEach(b=>b.disabled=true);
 const status=document.getElementById("status");status.textContent=tr("Загрузка…","Завантаження…");
 try{
 if(!tg?.initData)throw Error("telegram_auth");
 const r=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},signal:AbortSignal.timeout(12000),body:JSON.stringify({initData:tg.initData,...(language?{language}:{})})});
 const d=await r.json();if(!r.ok)throw Error(d.error??"server");
 state=d;void lwPresenceTick();applyLanguage(localStorage.getItem('lw-language')==='en'?'en':d.language);render();if(document.getElementById('profile').classList.contains('active')){mlbbIdentity();birthdayProfile();}if(new URLSearchParams(location.search).get('arena')==='1'&&!window.lwArenaOpened){window.lwArenaOpened=true;LWOnline.open();}status.textContent=tr("Данные обновлены","Дані оновлено");setTimeout(()=>{if(status.textContent===tr("Данные обновлены","Дані оновлено"))status.textContent="";},2200);return true;
 }catch(e){if(!state)render();status.textContent=e.message==="not_linked"?tr("Привяжите Telegram к профилю через командира.","Прив’яжіть Telegram до профілю через командира."):e.message==="telegram_auth"?tr("Откройте приложение из Telegram заново.","Відкрийте застосунок із Telegram знову."):tr("Не удалось загрузить данные. Повторите попытку.","Не вдалося завантажити дані. Спробуйте ще раз.");return false;}
 finally{busy=false;document.querySelectorAll("#lang-uk,#lang-ru,#lang-en,#refresh").forEach(b=>b.disabled=false);}
}
function setLanguage(lang){if(busy)return;if(lang==='en'){applyLanguage('en');render();return;}applyLanguage(lang);load(lang);}
translations.push(["Зал славы","Зала слави"],["Награды","Нагороди"],["Мой профиль","Мій профіль"],["Профиль","Профіль"],["Прогресс звания","Прогрес звання"],["История очков","Історія балів"],["Последние 30 операций","Останні 30 операцій"],["Всего очков","Усього балів"],["Участники","Учасники"],["Обновить","Оновити"],["От 600 очков","Від 600 балів"],["от 100 очков","від 100 балів"],["от 0 очков","від 0 балів"],["Управление очками пока доступно в чат-боте.","Керування балами поки доступне в чат-боті."]);
applyLanguage(localStorage.getItem("lw-language")==="en"?"en":tg?.initDataUnsafe?.user?.language_code?.startsWith("uk")?"uk":"ru");render();load();

async function lwRefreshProfile(button){if(button.disabled)return;button.disabled=true;button.textContent=tr("Обновление…","Оновлення…");try{const ok=await load();button.textContent=ok?tr("✓ Данные обновлены","✓ Дані оновлено"):tr("Не удалось обновить","Не вдалося оновити");}catch{button.textContent=tr("Ошибка обновления","Помилка оновлення");}finally{button.disabled=false;setTimeout(()=>{if(!button.disabled)button.textContent="↻ "+tr("Обновить","Оновити");},2500);}}
