import {ENEMIES} from "./demo-rules/hunt.mjs";
import {DEFAULT_RULES} from "./demo-rules/rules.mjs";
// Display hints only. Eligibility and energy debits are checked on the server.
const enemies=[
 ["forest_beast","Лесной зверь","Лісовий звір","Forest beast"],
 ["wild_wolf","Дикий волк","Дикий вовк","Wild wolf"],
 ["dark_hunter","Тёмный охотник","Темний мисливець","Dark hunter"],
 ["pack_leader","Вожак стаи","Ватажок зграї","Pack leader"],
 ["ancient_predator","Древний хищник","Стародавній хижак","Ancient predator"]
];
export function forestActions(snapshot,language="ru"){
 if(!snapshot?.character)return [];
 const index={ru:1,uk:2,en:3,fr:3}[language]??1;
 const {level,energy,health}=snapshot.character;
 const cost=DEFAULT_RULES.costs.hunt;
 const [levelLabel,energyLabel]=({ru:["Ур.","энергии"],uk:["Рів.","енергії"],en:["Lv.","energy"],fr:["Niv.","énergie"]})[language]??["Lv.","energy"];
 return enemies.map(e=>{
  const id=e[0],min=ENEMIES[id].minLevel;
  const locked=!Number.isSafeInteger(level)||level<min;
  const label=e[index]+" · "+(locked?levelLabel+" "+min:cost+" "+energyLabel);
  return {kind:"hunt",args:[id],label,disabled:locked||!(health>0&&energy>=cost)};
 });
}
