import {sectionDisclosure} from "./inventory-view.mjs";
// First steps, ticked off from what the server already knows about the player.
const texts={
 ru:{title:"Как играть",next:"Дальше",done:"Первые шаги пройдены!",
  steps:[["Сходи на охоту","Нажми в лагере на глаза зверей в лесу за волком. Выбери зверя: за победу дают опыт, золото и иногда вещи."],
   ["Надень первую вещь","Нажми в лагере на рюкзак, открой предмет и нажми «Надеть». Вещи дают силу, защиту и выносливость."],
   ["Построй логово","Нажми в лагере на поле за костром. Основать логово его можно бесплатно, а лесопилка сама приносит дерево."],
   ["Построй казармы","Улучши логово до 2 уровня, потом нажми на место казарм на картинке."],
   ["Найми 3 воинов","Нажми «Казармы», вкладка «Воины». Троих уже можно отправить на вылазку за добычей."]],
  tips:["❤️ Здоровье тратится в бою и медленно восстанавливается само. Быстрее: отдых в логове или лечебное зелье.",
   "⚡ Энергия нужна для охоты и тоже восстанавливается со временем. Зелье энергии сразу возвращает половину запаса.",
   "🧪 Зелья откроются, если нажать на волка, купить их можно в палатке магазина. Во время боя их пить нельзя.",
   "🎁 Заходи каждый день и забирай подарок у бревна с зарубками: награда растёт до 7 дня, пропуск начинает серию заново."]},
 uk:{title:"Як грати",next:"Далі",done:"Перші кроки пройдено!",
  steps:[["Сходи на полювання","Натисни в таборі на очі звірів у лісі за вовком. Обери звіра: за перемогу дають досвід, золото й іноді речі."],
   ["Одягни першу річ","Натисни в таборі на рюкзак, відкрий предмет і натисни «Одягнути». Речі дають силу, захист і витривалість."],
   ["Збудуй лігво","Натисни в таборі на поле за багаттям. Заснувати лігво його можна безкоштовно, а лісопилка сама приносить дерево."],
   ["Збудуй казарми","Покращ лігво до 2 рівня, потім натисни на місце казарм на картинці."],
   ["Найми 3 воїнів","Натисни «Казарми», вкладка «Воїни». Трьох уже можна відправити на вилазку по здобич."]],
  tips:["❤️ Здоров’я витрачається в бою й повільно відновлюється саме. Швидше: відпочинок у лігві або лікувальне зілля.",
   "⚡ Енергія потрібна для полювання й теж відновлюється з часом. Зілля енергії одразу повертає половину запасу.",
   "🧪 Зілля відкриються, якщо натиснути на вовка, купити їх можна в наметі магазину. Під час бою їх пити не можна.",
   "🎁 Заходь щодня й забирай подарунок біля колоди із зарубками: нагорода росте до 7 дня, пропуск починає серію спочатку."]},
 en:{title:"How to play",next:"Next",done:"First steps complete!",
  steps:[["Go hunting","In the camp, tap the eyes of the beasts in the wood behind the wolf. Pick a beast: victories give experience, gold and sometimes gear."],
   ["Wear your first item","In the camp, tap the backpack, open an item and equip it. Gear adds strength, defense and endurance."],
   ["Found your lair","In the camp, tap the field behind the fire. It is free, and the sawmill brings wood by itself."],
   ["Build the barracks","Upgrade the den to level 2, then tap the barracks site in the picture."],
   ["Hire 3 warriors","Tap the barracks and open Warriors. Three are enough for a first raid."]],
  tips:["❤️ Health is spent in battle and slowly returns by itself. Faster: rest in the lair or drink a health potion.",
   "⚡ Energy is needed to hunt and also returns with time. An energy potion restores half of it at once.",
   "🧪 Tap the wolf to find your potions; the shop sells them. They cannot be used during a battle.",
   "🎁 Come back daily and take the gift at the notched log: the reward grows until day 7, and a missed day restarts the streak."]}
};
export function guideSteps(snapshot){
 const lair=snapshot.lair,army=lair?.army;
 return [snapshot.character.totalXp>0,snapshot.inventory.items.some(i=>i.equipped),
  ...(lair?[lair.founded===true,(army?.barracks?.level??0)>0,(army?.used??0)>=3]:[])];
}
export function renderGuide(root,snapshot,language="ru"){
 if(!root)return;
 root.replaceChildren();root.hidden=!snapshot?.character||!snapshot?.inventory;
 if(root.hidden)return;
 const t=texts[language]??texts.ru,done=guideSteps(snapshot),current=done.indexOf(false),doc=root.ownerDocument;
 const add=(to,tag,text,cls)=>{const n=doc.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;to.append(n);return n;};
 // Opened for newcomers; afterwards it is one quiet line.
 const body=sectionDisclosure(root,"guide","❓ "+t.title+(current<0?"":" · "+done.filter(Boolean).length+"/"+done.length),root,current>=0&&done.filter(Boolean).length<3);
 if(current<0)add(body,"p","✅ "+t.done);
 else{
  const list=add(body,"ol","","guide-steps");
  done.forEach((ok,i)=>{
   const li=add(list,"li","",ok?"guide-done":i===current?"guide-now":"");
   add(li,"b",(ok?"✓ ":i===current?"➤ ":"")+t.steps[i][0]);
   if(i===current){li.setAttribute("aria-current","step");add(li,"p",t.steps[i][1]);}
  });
 }
 for(const tip of t.tips)add(body,"p",tip,"guide-tip");
}
