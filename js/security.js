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