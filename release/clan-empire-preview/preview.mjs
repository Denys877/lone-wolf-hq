import {renderCharacter} from "./character.mjs";
const sample=Object.freeze({gameId:"00000000-0000-4000-8000-000000000001",nickname:"Lone Wolf",level:1,health:100,maxHealth:100,energy:100,maxEnergy:100,xpIntoLevel:0,xpToNext:100,strength:10,defense:5,endurance:10});
const lang=document.getElementById("lang");
lang.addEventListener("change",()=>renderCharacter(document,sample,lang.value));
renderCharacter(document,sample,lang.value);
