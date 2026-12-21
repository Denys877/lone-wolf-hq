function renderProfile(){
 const m=state?.me;
 const panel=document.getElementById("profile-name").closest(".card");panel.dataset.rank=lwRankKey(lwDisplayRank(m));panel.classList.add("lw-identity");panel.querySelector(".lw-insignia")?.remove();if(m)panel.prepend(lwInsignia(lwDisplayRank(m)));
 const put=(id,v)=>document.getElementById(id).textContent=v;
 const date=v=>v?new Date(v).toLocaleDateString(document.documentElement.lang==="uk"?"uk-UA":"ru-RU",{timeZone:"Europe/Paris"}):tr("Не указана","Не вказана");
 put("profile-name",m?.name??"—");put("profile-rank",rankTitle(lwDisplayRank(m)??"—"));put("profile-points",m?m.points+" pts":"—");
 const fangRowId="profile-fangs";let fangRow=document.getElementById(fangRowId);
 if(!fangRow){fangRow=document.createElement("p");fangRow.id=fangRowId;fangRow.style.cssText="display:flex;align-items:center;justify-content:center;gap:8px;color:#e4c487;font-family:Georgia,serif;text-align:center";document.getElementById("profile-points").after(fangRow);}
 const fangIcon=document.createElementNS("http://www.w3.org/2000/svg","svg");fangIcon.setAttribute("viewBox","0 0 32 32");fangIcon.setAttribute("width","24");fangIcon.setAttribute("height","24");fangIcon.setAttribute("aria-hidden","true");const fangPath=document.createElementNS("http://www.w3.org/2000/svg","path");fangPath.setAttribute("d","M5 3 Q15 0 25 5 Q26 20 7 30 Q15 17 5 3Z");fangPath.setAttribute("fill","#e5d6b3");fangPath.setAttribute("stroke","#998363");fangIcon.append(fangPath);
 const fangText=document.createElement("span");const lang=document.documentElement.lang;const fangLabel=lang==="en"?"Wolf fangs":lang==="uk"||lang==="ua"?"Вовчі ікла":"Волчьи клыки";fangText.setAttribute("data-estate-fang-balance","");const fangBalance=m?window.lwEstateBalance?.():null;fangText.textContent=fangLabel+": "+(Number.isSafeInteger(fangBalance)&&fangBalance>=0?fangBalance.toLocaleString():"—");fangRow.replaceChildren(fangIcon,fangText);
 let contribution=document.getElementById("profile-estate-contribution");if(!contribution){contribution=document.createElement("p");contribution.id="profile-estate-contribution";contribution.setAttribute("data-estate-contributed","");fangRow.after(contribution);}const treasury=m?window.lwEstateTreasury?.():null;contribution.hidden=!treasury;contribution.textContent=treasury?(lang==="en"?"Your contributions":lang==="uk"||lang==="ua"?"Ваші внески":"Ваши взносы")+": "+treasury.contributed.toLocaleString():"";
 put("profile-joined",tr("Дата вступления: ","Дата вступу: ")+date(m?.joined_at));
 put("profile-position",tr("Место в рейтинге: ","Місце в рейтингу: ")+(m?state.members.findIndex(x=>x.id===m.id)+1:"—"));
 const bar=document.getElementById("profile-progress");const {target,base,next}=lwRankProgress(m);
 bar.hidden=!target;bar.value=target?Math.max(0,Math.min(100,(m.points-base)/(target-base)*100)):0;
 put("profile-next",!m?"—":target?lwPresenceLabel("До звания ","До звання ","Until rank ")+rankTitle(next)+": "+Math.max(0,target-m.points)+" pts":lwDisplayRank(m)==="HIGH_ELITE"?lwPresenceLabel("Высшее звание по очкам","Найвище звання за балами","Highest points-based rank"):tr("Командное звание","Командне звання"));
 const el=document.getElementById("profile-history");el.replaceChildren();
 const history=state?.history??[];
 if(!history.length)el.textContent=m?tr("История пока пуста","Історія поки порожня"):"—";
 for(const h of history){const row=document.createElement("div");row.style.cssText="position:relative;isolation:isolate;display:grid;grid-template-columns:minmax(58px,auto) minmax(0,1fr) 25px;align-items:center;gap:3px 9px;padding:12px 15px;margin:9px 0;color:#392719;overflow-wrap:anywhere;min-height:44px";const art=document.createElement("span");art.setAttribute("aria-hidden","true");art.style.cssText="position:absolute;inset:0;z-index:-1;pointer-events:none";art.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 68" preserveAspectRatio="none" style="width:100%;height:100%;display:block"><defs><linearGradient id="lwPaper" x2=".8" y2="1"><stop stop-color="#b99b6a"/><stop offset=".25" stop-color="#ead9b5"/><stop offset=".7" stop-color="#dfc89c"/><stop offset="1" stop-color="#a48350"/></linearGradient><linearGradient id="lwFold"><stop stop-color="#76522f"/><stop offset=".55" stop-color="#d7bb83"/><stop offset="1" stop-color="#947043"/></linearGradient></defs><path d="M12 9 Q50 3 98 8 L230 7 Q292 2 328 10 L321 27 L328 55 Q280 63 240 57 L94 59 Q42 64 12 55 L18 33Z" fill="#000" opacity=".5" transform="translate(0 4)"/><path d="M12 9 Q50 3 98 8 L230 7 Q292 2 328 10 L321 27 L328 55 Q280 63 240 57 L94 59 Q42 64 12 55 L18 33Z" fill="url(#lwPaper)" stroke="#927344"/><path d="M22 14 Q80 9 110 13 L315 14 L315 50 Q220 54 110 53 L23 50Z" fill="none" stroke="#947344" stroke-width=".7"/><path d="M12 9 Q1 0 5 17 Q9 23 18 18 L28 8 Q19 13 12 9 M328 55 Q339 65 335 48 Q331 42 322 46 L312 57 Q321 51 328 55" fill="url(#lwFold)" stroke="#8d6a3e"/></svg>';const amount=document.createElement("strong");amount.style.cssText="font: bold 14px Georgia,serif;grid-row:span 2;white-space:nowrap;border-right:1px solid #a78b5c;padding-right:7px;color:"+(h.points>=0?"#345438":"#862e28");amount.textContent=(h.points>0?"+":"")+h.points;const reason=document.createElement("p");reason.textContent=h.reason??"—";reason.style.cssText="margin:0;font:13px/1.3 Georgia,serif;color:#392719";const meta=document.createElement("small");meta.textContent=date(h.created_at)+" · "+(h.actor_name??"—");meta.style.cssText="grid-column:2;font-size:10px;line-height:1.2;color:#60482e";const seal=document.createElement("span");seal.setAttribute("aria-hidden","true");seal.textContent="⚜";seal.style.cssText="grid-column:3;grid-row:1 / span 2;width:24px;height:24px;display:grid;place-items:center;border-radius:48% 52% 46% 54%;background:radial-gradient(circle,#8c3d30,#62221e 70%);border:2px solid #984b38;box-shadow:1px 2px 3px #44201266,inset 0 0 0 2px #62221e;color:#d29870;font-size:15px";row.append(art,amount,reason,meta,seal);el.append(row);}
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
 for(const m of d.members){const row=document.createElement("div");row.className="lw-award";const h=document.createElement("strong");h.className="gold";h.textContent=m.name+" · "+rankTitle(lwDisplayRank(m));const p=document.createElement("p");p.textContent=m.birthday?"🎂 "+String(m.birthday.day).padStart(2,"0")+"."+String(m.birthday.month).padStart(2,"0")+" · "+next(m.birthday)+tr(" дн."," дн."):tr("Дата не указана","Дата не вказана");const info=document.createElement("p");info.textContent=m.identity?(m.identity.nickname||"—")+" · "+m.identity.player_id+" ("+m.identity.server_id+")":tr("MLBB ID не указан","MLBB ID не вказано");row.append(h,p,info);if(m.identity){const btn=document.createElement("button");btn.textContent=tr("Копировать ID","Копіювати ID");btn.onclick=async()=>{try{await navigator.clipboard.writeText(m.identity.player_id+" ("+m.identity.server_id+")");btn.textContent=tr("Скопировано","Скопійовано");}catch{btn.textContent=tr("Скопируй ID вручную","Скопіюй ID вручну");}};row.append(btn);}el.append(row);}
 }catch(e){el.textContent=tr("Ошибка: ","Помилка: ")+e.message;}
}
