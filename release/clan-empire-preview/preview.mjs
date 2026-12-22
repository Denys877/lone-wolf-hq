import {renderEquipment,renderTerritories} from "./rpg-preview-panels.mjs";
import {renderNavigation} from "./game-navigation.mjs";
import {labels} from "./appearance.mjs";
import {renderCharacter} from "./character.mjs";
const sample=Object.freeze({gameId:"00000000-0000-4000-8000-000000000001",nickname:"Lone Wolf",wallet:Object.freeze({gold:10,crystals:0}),level:1,health:100,maxHealth:100,energy:100,maxEnergy:100,xpIntoLevel:0,xpToNext:100,strength:10,defense:5,endurance:10});
const lang=document.getElementById("lang");
const form=document.getElementById("demo-form");
const levelSelect=document.getElementById("demo-stage");
let active="home";
const battleText={ru:["Лес и охота","Интерфейс охоты пока не подключён к серверу."],uk:["Ліс і полювання","Інтерфейс полювання ще не підключений до сервера."],en:["Forest and hunting","Hunting interface is not connected to the server yet."]};
function draw(){const t=labels(lang.value);document.getElementById("demo-form-label").textContent=t.choose;for(const option of form.options)option.textContent=t[option.value];const level=Number(levelSelect.value),n=level-1;document.getElementById("demo-stage-label").textContent=t.stage;renderCharacter(document,{...sample,form:form.value,level,health:100+10*n,maxHealth:100+10*n,strength:10+2*n,defense:5+n,endurance:10+n,xpToNext:level===100?null:100*level},lang.value);const battle=active==="battles";document.getElementById("character-panel").hidden=battle;const panel=document.getElementById("battle-panel");panel.hidden=!battle;const [title,notice]=battleText[lang.value]??battleText.ru;const heading=document.createElement("h2");heading.textContent=title;const message=document.createElement("p");message.textContent=notice;panel.replaceChildren(heading,message);renderEquipment(document,document.getElementById("equipment-layout"),lang.value,active==="character");renderTerritories(document,panel,level,lang.value);const nav=document.getElementById("game-nav");nav.setAttribute("aria-label",({ru:"Игровая навигация",uk:"Ігрова навігація",en:"Game navigation"})[lang.value]??"Game navigation");renderNavigation(nav,{language:lang.value,active,onSelect:id=>{active=id;draw();nav.querySelector("[aria-current=page]")?.focus();}});}
lang.addEventListener("change",draw);form.addEventListener("change",draw);levelSelect.addEventListener("change",draw);draw();
