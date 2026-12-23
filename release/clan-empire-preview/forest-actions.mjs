const enemies=[
 ["forest_beast","Лесной зверь","Лісовий звір","Forest beast"],
 ["wild_wolf","Дикий волк","Дикий вовк","Wild wolf"],
 ["dark_hunter","Тёмный охотник","Темний мисливець","Dark hunter"],
 ["pack_leader","Вожак стаи","Ватажок зграї","Pack leader"],
 ["ancient_predator","Древний хищник","Стародавній хижак","Ancient predator"]
];
export function forestActions(snapshot,language="ru"){
 if(!snapshot?.character)return [];
 const index={ru:1,uk:2,en:3}[language]??1;
 return enemies.map(e=>({kind:"hunt",args:[e[0]],label:e[index],disabled:snapshot.character.health<=0||snapshot.character.energy<=0}));
}
