import {labels} from "./appearance.mjs";
import {renderCharacter} from "./character.mjs";
const sample=Object.freeze({gameId:"00000000-0000-4000-8000-000000000001",nickname:"Lone Wolf",wallet:Object.freeze({gold:10,crystals:0}),level:1,health:100,maxHealth:100,energy:100,maxEnergy:100,xpIntoLevel:0,xpToNext:100,strength:10,defense:5,endurance:10});
const lang=document.getElementById("lang");
const form=document.getElementById("demo-form");
const levelSelect=document.getElementById("demo-stage");
function draw(){const t=labels(lang.value);document.getElementById("demo-form-label").textContent=t.choose;for(const option of form.options)option.textContent=t[option.value];const level=Number(levelSelect.value),n=level-1;document.getElementById("demo-stage-label").textContent=t.stage;renderCharacter(document,{...sample,form:form.value,level,health:100+10*n,maxHealth:100+10*n,strength:10+2*n,defense:5+n,endurance:10+n,xpToNext:level===100?null:100*level},lang.value);}
lang.addEventListener("change",draw);form.addEventListener("change",draw);levelSelect.addEventListener("change",draw);draw();
