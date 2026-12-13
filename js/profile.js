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