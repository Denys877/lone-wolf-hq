import {ENEMIES} from "./demo-rules/hunt.mjs";
import {DEFAULT_RULES} from "./demo-rules/rules.mjs";
// Display hints only. Eligibility and energy debits are checked on the server.
const enemies=[
 ["forest_beast","Лесной зверь","Лісовий звір","Forest beast","Bête des bois","林中野兽","وحش الغابة"],
 ["wild_wolf","Дикий волк","Дикий вовк","Wild wolf","Loup sauvage","野狼","ذئب بري"],
 ["dark_hunter","Тёмный охотник","Темний мисливець","Dark hunter","Chasseur sombre","黑暗猎人","الصياد المظلم"],
 ["pack_leader","Вожак стаи","Ватажок зграї","Pack leader","Chef de meute","狼群首领","قائد القطيع"],
 ["ancient_predator","Древний хищник","Стародавній хижак","Ancient predator","Prédateur ancien","远古猛兽","المفترس القديم"]
];
export function forestActions(snapshot,language="ru"){
 if(!snapshot?.character)return [];
 const index={ru:1,uk:2,en:3,fr:4,zh:5,ar:6}[language]??1;
 const {level,energy,health}=snapshot.character;
 const cost=DEFAULT_RULES.costs.hunt;
 const [levelLabel,energyLabel]=({ru:["Ур.","энергии"],uk:["Рів.","енергії"],en:["Lv.","energy"],ar:["المستوى","طاقة"],zh:["等级","体力"],fr:["Niv.","énergie"]})[language]??["Lv.","energy"];
 return enemies.map(e=>{
  const id=e[0],min=ENEMIES[id].minLevel;
  const locked=!Number.isSafeInteger(level)||level<min;
  const label=e[index]+" · "+(locked?levelLabel+" "+min:cost+" "+energyLabel);
  return {kind:"hunt",args:[id],label,disabled:locked||!(health>0&&energy>=cost)};
 });
}
