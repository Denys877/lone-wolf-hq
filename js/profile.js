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
 for(const h of history){const row=document.createElement("div");row.style.cssText="padding:12px 0;border-bottom:1px solid #333;overflow-wrap:anywhere";const amount=document.createElement("strong");amount.style.color=h.points>=0?"#81c995":"#f28b82";amount.textContent=(h.points>0?"+":"")+h.points+" pts";const reason=document.createElement("p");reason.textContent=h.reason??"—";const meta=document.createElement("small");meta.textContent=date(h.created_at)+" · "+(h.actor_name??"—");row.append(amount,reason,meta);el.append(row);}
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
