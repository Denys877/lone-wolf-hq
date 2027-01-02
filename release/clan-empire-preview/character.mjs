import {renderAppearance} from "./appearance.mjs";
import {countdownText,healthNow,perMinute} from "./remedies.mjs";
// UI renderer only. All displayed game values come from the supplied snapshot.
const translations={
 ru:{gold:"Золото",crystals:"Кристаллы",demo:"ДЕМОНСТРАЦИЯ · тестовые данные",level:"Уровень",health:"Здоровье",energy:"Энергия",xp:"Опыт",strength:"Сила",defense:"Защита",endurance:"Выносливость",id:"Номер волка",max:"Максимум",notice:"Это предварительный интерфейс. Не подключён к игровому серверу."},
 uk:{gold:"Золото",crystals:"Кристали",demo:"ДЕМОНСТРАЦІЯ · тестові дані",level:"Рівень",health:"Здоров’я",energy:"Енергія",xp:"Досвід",strength:"Сила",defense:"Захист",endurance:"Витривалість",id:"Номер волка",max:"Максимум",notice:"Це попередній інтерфейс. Не підключений до ігрового сервера."},
 en:{gold:"Gold",crystals:"Crystals",demo:"DEMO · sample data",level:"Level",health:"Health",energy:"Energy",xp:"Experience",strength:"Strength",defense:"Defense",endurance:"Endurance",id:"Character ID",max:"Maximum",notice:"This is a preview. It is not connected to the game server."},
 ar:{gold:"ذهب",crystals:"بلورات",demo:"عرض DEMO · بيانات تجريبية",level:"المستوى",health:"الصحة",energy:"الطاقة",xp:"الخبرة",strength:"القوة",defense:"الدفاع",endurance:"التحمل",id:"رقم الشخصية",max:"الحد الأعلى",notice:"هذا عرض أولي غير متصل بخادم اللعبة."},
 zh:{gold:"金币",crystals:"水晶",demo:"演示 DEMO · 示例数据",level:"等级",health:"生命",energy:"体力",xp:"经验",strength:"力量",defense:"防御",endurance:"耐力",id:"角色编号",max:"最高",notice:"这是预览，没有连接游戏服务器。"},
 fr:{gold:"Or",crystals:"Cristaux",demo:"DÉMO · données d’exemple",level:"Niveau",health:"Santé",energy:"Énergie",xp:"Expérience",strength:"Force",defense:"Défense",endurance:"Endurance",id:"Numéro du personnage",max:"Maximum",notice:"Ceci est un aperçu. Il n’est pas relié au serveur du jeu."}
};
export function renderCharacter(doc,p,lang="ru",{demo=true,inventory=null,mend=false}={}){
 const t=translations[lang]??translations.ru;
 const el=id=>doc.getElementById(id);
 const node=(tag,text)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 doc.documentElement.lang=lang in translations?lang:"ru";
 el("demo").textContent=demo?t.demo:"";el("notice").textContent=demo?t.notice:"";
 renderAppearance(doc,el("appearance"),p.form,p.level,lang,{server:!demo,appearanceStage:p.appearanceStage,gameId:p.gameId,...(demo?{}:{gear:inventory?.items??[]})});
 el("name").textContent=p.nickname;el("level").textContent=t.level+" "+p.level;
 const meters=[];let mended=null;
 for(const [key,value,max] of [["health",p.health,p.maxHealth],["energy",p.energy,p.maxEnergy],["xp",p.xpIntoLevel,p.xpToNext===null?null:p.xpIntoLevel+p.xpToNext]]){
   const wrap=node("div");wrap.className="meter "+key;
   const label=node("label",t[key]);const bar=node("progress");bar.id="meter-"+key;label.htmlFor=bar.id;
   label.append(node("span",max===null?t.max:value+" / "+max));
   if(key==="health"&&mend){const line=node("p");line.className="mend";mended=line;}
   bar.max=max===null?1:Math.max(1,max);bar.value=max===null?1:Math.max(0,Math.min(value,max));wrap.append(label,bar);if(key==="health"&&mended)wrap.append(mended);meters.push(wrap);
 }
 el("bars").replaceChildren(...meters);
 const effective=inventory?.stats;
 const valid=effective&&["strength","defense","endurance"].every(k=>Number.isSafeInteger(effective[k])&&effective[k]>=0);
 el("stats").replaceChildren(...["strength","defense","endurance"].map(k=>{const n=node("div");n.className="stat";n.append(node("dt",t[k]),node("dd",String(valid?effective[k]:p[k])));return n;}));
 if(p.wallet&&["gold","crystals"].every(k=>Number.isSafeInteger(p.wallet[k])&&p.wallet[k]>=0)){
  const wallet=node("div");wallet.className="wallet-preview";
  for(const k of ["gold","crystals"]){const item=node("div");item.className="stat wallet-"+k;item.append(node("dt",t[k]),node("dd",String(p.wallet[k])));wallet.append(item);}
  el("stats").append(wallet);
 }
 el("gameid").textContent=t.id+": "+p.gameId;
}
// How fast the wolf recovers and how long until it is whole; called every second.
const mends={ru:["Восстановление","в минуту","До полного"],uk:["Відновлення","на хвилину","До повного"],en:["Recovery","a minute","Full in"],ar:["التعافي","في الدقيقة","يكتمل بعد"],zh:["恢复","每分钟","回满还需"],fr:["Récupération","par minute","Pleine dans"]};
export function renderMend(doc,snapshot,language="ru",now){
 const line=doc.querySelector?.("#bars .mend");if(!line||!snapshot?.character)return;
 const [speed,unit,full]=mends[language]??mends.ru,c=snapshot.character,{health,left}=healthNow(snapshot,now),bar=doc.getElementById("meter-health");
 line.textContent="❤️ "+speed+": +"+perMinute(c.maxHealth,language)+" "+unit+(left?"\n⏳ "+full+": "+countdownText(left):"");
 if(bar){bar.value=health;bar.previousSibling.lastChild.textContent=health+" / "+c.maxHealth;}
}
