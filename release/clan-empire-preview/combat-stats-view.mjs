const labels=Object.freeze({
 ru:["Здоровье","Сила","Защита","Выносливость","Снижение урона от экипировки"],
 uk:["Здоров’я","Сила","Захист","Витривалість","Зменшення шкоди від спорядження"],
 en:["Health","Strength","Defense","Endurance","Equipment damage reduction"],
 ar:["الصحة","القوة","الدفاع","التحمل","تخفيض الضرر من العتاد"],
 zh:["生命","力量","防御","耐力","装备减伤"],
 fr:["Santé","Force","Défense","Endurance","Réduction des dégâts par l’équipement"]
});
export function combatStatsRows(snapshot,language="ru"){
 const stats=snapshot?.stats;
 if(!stats)return [];
 const keys=["health","strength","defense","endurance","mitigationPercent"];
 if(keys.some(k=>!Number.isSafeInteger(stats[k])||stats[k]<0)||stats.mitigationPercent>20)return [];
 const names=Object.hasOwn(labels,language)?labels[language]:labels.ru;
 return keys.map((key,i)=>({key,label:names[i],value:String(stats[key])+(key==="mitigationPercent"?"%":"")}));
}
