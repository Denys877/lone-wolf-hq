import {labels} from "./appearance.mjs";
import {renderCharacter} from "./character.mjs";
const sample=Object.freeze({gameId:"00000000-0000-4000-8000-000000000001",nickname:"Lone Wolf",level:1,health:100,maxHealth:100,energy:100,maxEnergy:100,xpIntoLevel:0,xpToNext:100,strength:10,defense:5,endurance:10});
const lang=document.getElementById("lang");
const form=document.getElementById("demo-form");
function draw(){const t=labels(lang.value);document.getElementById("demo-form-label").textContent=t.choose;for(const option of form.options)option.textContent=t[option.value];renderCharacter(document,{...sample,form:form.value},lang.value);}
lang.addEventListener("change",draw);form.addEventListener("change",draw);draw();
