import {ITEM_CATALOG} from "./demo-rules/item-catalog.mjs";
import {RARITIES} from "./demo-rules/inventory.mjs";
import {DROP_CHANCE,RARITY_WEIGHTS} from "./demo-rules/loot.mjs";
import {itemArtwork} from "./item-artwork.mjs";
import {itemName} from "./item-names.mjs";
// What a won hunt may bring, with the very rules the server draws by. A look
// and nothing else: the server alone decides what is found.
const words={
 ru:{title:"Что может выпасть",note:"После каждой победы на охоте или над боссом есть шанс найти вещь. Когда рюкзак полон, вещи не выпадают. Найденное лежит в рюкзаке.",from:"Откроется с уровня",odds:"примерно 1 раз за N побед",found:"Найдено",
  rarity:["Обычные","Необычные","Редкие","Эпические","Легендарные"],slots:["Шлем","Доспех","Клинок","Перчатки","Щит","Сапоги","Амулет","Кольцо","Артефакт"]},
 uk:{title:"Що може випасти",note:"Після кожної перемоги на полюванні чи над босом є шанс знайти річ. Коли рюкзак повний, речі не випадають. Знайдене лежить у рюкзаку.",from:"Відкриється з рівня",odds:"приблизно 1 раз за N перемог",found:"Знайдено",
  rarity:["Звичайні","Незвичайні","Рідкісні","Епічні","Легендарні"],slots:["Шолом","Обладунок","Клинок","Рукавиці","Щит","Чоботи","Амулет","Каблучка","Артефакт"]},
 en:{title:"What you may find",note:"Every victory on a hunt or over a boss has a chance to bring an item. Nothing drops while the backpack is full. Finds go to your backpack.",from:"Opens at level",odds:"about once in N victories",found:"Found",
  rarity:["Common","Uncommon","Rare","Epic","Legendary"],slots:["Helmet","Armor","Blade","Gloves","Shield","Boots","Amulet","Ring","Artifact"]},
 ar:{title:"ما يمكن العثور عليه",note:"لكل نصر في الصيد أو على زعيم فرصة لغرض. لا تسقط الأغراض والحقيبة ممتلئة. ما تجده يذهب إلى الحقيبة.",from:"يُتاح عند المستوى",odds:"مرة كل N انتصارات تقريبًا",found:"وُجد",
  rarity:["عادي","جيد","نادر","ملحمي","أسطوري"],slots:["خوذة","درع","نصل","قفازات","ترس","حذاء","تميمة","خاتم","أثر"]},
 zh:{title:"可能找到的东西",note:"每次狩猎或首领战胜利都有机会得到物品。背包满了就不会掉落。找到的东西会进背包。",from:"开放等级",odds:"大约每N次胜利一次",found:"已找到",
  rarity:["普通","优秀","稀有","史诗","传说"],slots:["头盔","护甲","刀刃","手套","盾牌","靴子","护符","戒指","神器"]},
 fr:{title:"Ce que tu peux trouver",note:"Chaque victoire à la chasse ou sur un boss a une chance de rapporter un objet. Rien ne tombe si le sac à dos est plein. Les trouvailles vont dans le sac.",from:"S’ouvre au niveau",odds:"environ une fois en N victoires",found:"Trouvés",
  rarity:["Commun","Peu commun","Rare","Épique","Légendaire"],slots:["Casque","Armure","Lame","Gants","Bouclier","Bottes","Amulette","Anneau","Artefact"]}
};
export const lootWords=language=>words[language]??words.ru;
// Chance of each rarity after one victory; 0 = this level cannot find it yet.
export function lootChances(level){
 const open=RARITIES.map((rarity,i)=>ITEM_CATALOG.some(t=>t.rarity===rarity&&t.minLevel<=level)?RARITY_WEIGHTS[i]:0),all=open.reduce((a,b)=>a+b,0);
 return Object.fromEntries(RARITIES.map((rarity,i)=>[rarity,all?DROP_CHANCE*open[i]/all:0]));
}
export function renderLootList(doc,parent,{level,language}){
 const t=lootWords(language),chances=lootChances(level),add=(tag,text,cls,to=parent)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;to.append(n);return n;};
 add("p",t.note);
 for(const [i,rarity] of RARITIES.entries()){
  const items=ITEM_CATALOG.filter(x=>x.rarity===rarity),chance=chances[rarity],group=add("section",undefined,"loot-group");
  group.dataset.rarity=rarity;if(!chance)group.classList.add("loot-later");
  add("h4",t.rarity[i],"",group);
  add("p",chance?t.odds.replace("N",Math.round(1/chance)):t.from+" "+Math.min(...items.map(x=>x.minLevel)),"loot-odds",group);
  const list=add("ul",undefined,"loot-items",group);
  for(const [k,x] of items.entries()){const li=add("li",undefined,"",list);li.append(itemArtwork(doc,x.id,itemName(x.id,language)));add("span",t.slots[k],"",li);}
 }
}
// The item of this very victory, by name and picture. It may already be sold.
export function renderFound(doc,parent,{id,items,language}){
 const item=items?.find(x=>x.id===id);
 if(!item)return false;
 const line=doc.createElement("div"),text=doc.createElement("p"),name=itemName(item.templateId,language),i=RARITIES.indexOf(item.templateId.split("_")[1]);
 line.className="loot-found";line.dataset.rarity=RARITIES[i];text.textContent=lootWords(language).found+": "+name;
 line.append(itemArtwork(doc,item.templateId,name),text);parent.append(line);return true;
}
