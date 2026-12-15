function renderProfile(){
 const m=state?.me;
 const panel=document.getElementById("profile-name").closest(".card");panel.dataset.rank=lwRankKey(m?.rank);panel.classList.add("lw-identity");panel.querySelector(".lw-insignia")?.remove();if(m)panel.prepend(lwInsignia(m.rank));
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
 for(const h of history){const row=document.createElement("div");row.style.cssText="display:grid;grid-template-columns:minmax(64px,auto) minmax(0,1fr);align-items:center;gap:3px 10px;padding:8px 10px;margin:6px 0;border:1px solid #a68a50;border-radius:6px;background:radial-gradient(ellipse at center,#f0dfb8 0%,#e0c99a 65%,#b99a65 100%);box-shadow:inset 0 0 8px #78542b55;color:#39291b;overflow-wrap:anywhere";const amount=document.createElement("strong");amount.style.color=h.points>=0?"#285b35":"#982f26";amount.textContent=(h.points>0?"+":"")+h.points+" pts";amount.style.cssText+=";font-size:13px;grid-row:span 2;align-self:center;white-space:nowrap";const reason=document.createElement("p");reason.textContent=h.reason??"—";reason.style.cssText="margin:0;font-size:13px;line-height:1.3;color:#39291b";const meta=document.createElement("small");meta.textContent=date(h.created_at)+" · "+(h.actor_name??"—");meta.style.cssText="font-size:11px;line-height:1.2;color:#60482e";row.style.position="relative";row.style.paddingLeft="19px";row.style.paddingRight="19px";row.style.margin="9px 5px";for(const side of ["left","right"]){const curl=document.createElement("span");curl.setAttribute("aria-hidden","true");curl.style.cssText="pointer-events:none;position:absolute;top:-3px;bottom:-3px;width:11px;"+side+":-5px;border-radius:5px / 8px;background:linear-gradient(90deg,#74502c,#b58d50 20%,#f4dfae 48%,#c6a36a 72%,#80603b);box-shadow:1px 2px 3px #0005,inset 0 2px 2px #fff5;border:1px solid #98703c";row.append(curl);}row.append(amount,reason,meta);el.append(row);}
}
let mlbbBusy=false;
async function mlbbIdentity(save=false){
 if(mlbbBusy)return;const el=id=>document.getElementById(id);const status=el("mlbb-status");if(!state?.me)return;
 mlbbBusy=true;el("mlbb-save").disabled=true;el("mlbb-load").disabled=true;
 try{const a=save?{type:"save",player_id:el("mlbb-player").value.trim(),server_id:el("mlbb-server").value.trim(),nickname:el("mlbb-nick").value.trim()}:{type:"get"};
 const res=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData:tg.initData,mlbb:a})});const d=await res.json();
 if(!res.ok){status.textContent=d.error==="invalid"?tr("Проверь Player ID и Server ID: только цифры","Перевір Player ID та Server ID: лише цифри"):d.error==="duplicate"?tr("Этот ID уже привязан","Цей ID вже прив’язаний"):tr("Ошибка: ","Помилка: ")+d.error;return;}
 const x=d.identity;el("mlbb-player").value=x?.player_id??"";el("mlbb-server").value=x?.server_id??"";el("mlbb-nick").value=x?.nickname??"";
 status.textContent=x?tr("ID сохранён · владение не подтверждено","ID збережено · володіння не підтверджено"):tr("Аккаунт не привязан","Акаунт не прив’язаний");
 }catch{status.textContent=tr("Ошибка соединения","Помилка з’єднання");}finally{mlbbBusy=false;el("mlbb-save").disabled=false;el("mlbb-load").disabled=false;}
}

let birthdayBusy=false;
async function birthdayRequest(a){const r=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData:tg.initData,birthday:a})});const d=await r.json();if(!r.ok)throw Error(d.error||"server");return d;}
async function birthdayProfile(save=false){
 if(birthdayBusy||!state?.me)return;birthdayBusy=true;
 const day=document.getElementById("birthday-day"),month=document.getElementById("birthday-month"),status=document.getElementById("birthday-status"),button=document.getElementById("birthday-save");
 button.disabled=true;day.disabled=true;month.disabled=true;
 try{const a=save?{type:"save",day:day.value?Number(day.value):null,month:month.value?Number(month.value):null}:{type:"get"};const d=await birthdayRequest(a);day.value=d.birthday?.day??"";month.value=d.birthday?.month??"";status.textContent=save?tr("Сохранено","Збережено"):"";}
 catch(e){status.textContent=e.message==="invalid"?tr("Проверь день и месяц","Перевір день та місяць"):tr("Ошибка: ","Помилка: ")+e.message;}finally{birthdayBusy=false;button.disabled=false;day.disabled=false;month.disabled=false;}
}
async function birthdayDirectory(){
 if(state?.me.rank!=="ALPHA")return;
 show("birthdays");const el=document.getElementById("birthday-list");el.textContent="…";
 try{const d=await birthdayRequest({type:"list"});if(state?.me.rank!=="ALPHA")return;el.replaceChildren();
 const now=new Date(new Date().toLocaleDateString("en-CA",{timeZone:"Europe/Paris"})+"T12:00:00Z");
 const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Paris",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());const v=Object.fromEntries(parts.map(x=>[x.type,x.value]));const base=Date.UTC(+v.year,+v.month-1,+v.day);
 const next=b=>{if(!b)return Infinity;for(let y=+v.year;y<=+v.year+1;y++){const t=Date.UTC(y,b.month-1,Math.min(b.day,new Date(Date.UTC(y,b.month,0)).getUTCDate()));if(t>=base)return (t-base)/86400000;}return Infinity;};
 d.members.sort((a,b)=>next(a.birthday)-next(b.birthday)||a.name.localeCompare(b.name));
 for(const m of d.members){const row=document.createElement("div");row.className="lw-award";const h=document.createElement("strong");h.className="gold";h.textContent=m.name+" · "+rankTitle(m.rank);const p=document.createElement("p");p.textContent=m.birthday?"🎂 "+String(m.birthday.day).padStart(2,"0")+"."+String(m.birthday.month).padStart(2,"0")+" · "+next(m.birthday)+tr(" дн."," дн."):tr("Дата не указана","Дата не вказана");const info=document.createElement("p");info.textContent=m.identity?(m.identity.nickname||"—")+" · "+m.identity.player_id+" ("+m.identity.server_id+")":tr("MLBB ID не указан","MLBB ID не вказано");row.append(h,p,info);if(m.identity){const btn=document.createElement("button");btn.textContent=tr("Копировать ID","Копіювати ID");btn.onclick=async()=>{try{await navigator.clipboard.writeText(m.identity.player_id+" ("+m.identity.server_id+")");btn.textContent=tr("Скопировано","Скопійовано");}catch{btn.textContent=tr("Скопируй ID вручную","Скопіюй ID вручну");}};row.append(btn);}el.append(row);}
 }catch(e){el.textContent=tr("Ошибка: ","Помилка: ")+e.message;}
}
