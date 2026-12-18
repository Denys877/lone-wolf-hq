(()=>{"use strict";
const levels=[0,1000,5000,10000,25000],roman=["I","II","III","IV","V"];
const names={ru:["Волчий лагерь","Форпост","Крепость","Цитадель","Империя LONE WOLF"],uk:["Вовчий табір","Форпост","Фортеця","Цитадель","Імперія LONE WOLF"],en:["Wolf Camp","Outpost","Fortress","Citadel","LONE WOLF Empire"]};
const labels={ru:["Развитие крепости","Следующий уровень","Высший уровень","Данные недоступны"],uk:["Розвиток фортеці","Наступний рівень","Найвищий рівень","Дані недоступні"],en:["Citadel development","Next level","Maximum level","Data unavailable"]};
let xp=null;
function render(){const root=document.getElementById("lw-citadel");if(!root)return;const lang=document.documentElement.lang==="ua"?"uk":document.documentElement.lang;const n=names[lang]||names.ru,l=labels[lang]||labels.ru;const i=xp===null?0:levels.reduce((a,v,j)=>xp>=v?j:a,0);const max=i===4;const p=xp===null?0:max?100:Math.min(100,(xp-levels[i])/(levels[i+1]-levels[i])*100);
root.querySelector("h3").textContent=l[0];root.querySelector("[data-stage]").textContent=xp===null?"—":roman[i]+" — "+n[i];root.querySelector("[data-xp]").textContent=xp===null?l[3]:xp.toLocaleString()+" XP"+(max?"":" / "+levels[i+1].toLocaleString()+" XP");root.querySelector("progress").value=p;root.querySelector("[data-next]").textContent=xp===null?"":max?l[2]:l[1]+": "+n[i+1];root.querySelector("ol").replaceChildren(...n.map((s,j)=>{const li=document.createElement("li");li.textContent=roman[j]+" — "+s+" · "+levels[j].toLocaleString()+" XP";return li;}));}
window.lwCitadelSetXP=value=>{if(typeof value==="number"&&Number.isSafeInteger(value)&&value>=0){xp=value;render();}};
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});render();
})();