import {materialName} from "./materials.mjs";
import {resourceArt} from "./resource-art.mjs";
import {woodNow} from "./lair-view.mjs";
// Everything that is gathered, at the top of the backpack. Display only: the
// numbers come from the snapshot and take none of the twenty places.
const text={
 ru:{title:"Ресурсы",hint:"Нажми на ресурс, чтобы узнать, где его взять.",things:"Вещи",wood:"Дерево",food:"Готовая еда",of:"из",about:{
  hide:"Добывают на охоте и в вылазках отряда. Нужна для вещей, логова и стражей.",
  bone:"Добывают на охоте и в вылазках отряда. Нужна для вещей и построек.",
  fang:"Дают кабаны, волки и боссы. Нужен для украшений, воинов и построек.",
  ore:"Копают в руднике на карте мира, приносят из вылазок. Нужна для вещей от необычных и построек.",
  essence:"Дают боссы и самые сильные звери. Нужна для эпических и легендарных вещей и для логова.",
  meat:"Добывают на охоте. Нужно для еды на костре и разведчиков.",
  claw:"Дают хищники на охоте. Нужен, чтобы нанять командира.",
  trophy:"Изредка достаётся от сильных зверей. Нужен, чтобы нанять командира.",
  shard:"Остаются от разбора вещей в кузнице. Нужны для мифических вещей, которые появятся позже.",
  wood:"Пилит лесопилка, приносит отряд. Лежит на складе. Нужно для построек и воинов.",
  food:"Готовят на костре из мяса. Возвращает энергию. Съесть можно ниже, в разделе «Готовая еда», или у костра."}},
 uk:{title:"Ресурси",hint:"Натисни на ресурс, щоб дізнатися, де його взяти.",things:"Речі",wood:"Деревина",food:"Готова їжа",of:"з",about:{
  hide:"Здобувають на полюванні та у вилазках загону. Потрібна для речей, лігва й вартових.",
  bone:"Здобувають на полюванні та у вилазках загону. Потрібна для речей і будівель.",
  fang:"Дають кабани, вовки й боси. Потрібне для прикрас, воїнів і будівель.",
  ore:"Копають у копальні на мапі світу, приносять із вилазок. Потрібна для речей від незвичайних і будівель.",
  essence:"Дають боси й найсильніші звірі. Потрібна для епічних і легендарних речей та для лігва.",
  meat:"Здобувають на полюванні. Потрібне для їжі на багатті й розвідників.",
  claw:"Дають хижаки на полюванні. Потрібен, щоб найняти командира.",
  trophy:"Зрідка дістається від сильних звірів. Потрібен, щоб найняти командира.",
  shard:"Лишаються від розбирання речей у кузні. Потрібні для міфічних речей, які з’являться пізніше.",
  wood:"Пиляє лісопилка, приносить загін. Лежить на складі. Потрібна для будівель і воїнів.",
  food:"Готують на багатті з м’яса. Повертає енергію. З’їсти можна нижче, у розділі «Готова їжа», або біля багаття."}},
 en:{title:"Resources",hint:"Tap a resource to see where to get it.",things:"Items",wood:"Wood",food:"Ready food",of:"of",about:{
  hide:"From hunting and squad raids. Used for gear, the den and guards.",
  bone:"From hunting and squad raids. Used for gear and buildings.",
  fang:"From boars, wolves and bosses. Used for jewellery, warriors and buildings.",
  ore:"Dug in the mine on the world map and brought from raids. Used for uncommon and better gear and for buildings.",
  essence:"From bosses and the strongest beasts. Used for epic and legendary gear and for the den.",
  meat:"From hunting. Used for food on the fire and for scouts.",
  claw:"From predators on a hunt. Used to hire a commander.",
  trophy:"A rare find from strong beasts. Used to hire a commander.",
  shard:"Left from items broken down in the forge. Needed for mythic items that will come later.",
  wood:"Cut by the sawmill, brought by the squad, kept in the storehouse. Used for buildings and warriors.",
  food:"Cooked on the fire from meat. Restores energy. Eat it below, under “Ready food”, or by the fire."}},
 ar:{title:"الموارد",hint:"المس موردًا لتعرف من أين يأتي.",things:"الأغراض",wood:"خشب",food:"الطعام الجاهز",of:"/",about:{
  hide:"من الصيد وحملات الفرقة. للعتاد والعرين الرئيسي والحراس.",
  bone:"من الصيد وحملات الفرقة. للعتاد والأبنية.",
  fang:"من الخنازير البرية والذئاب والزعماء. للحلي والمحاربين والأبنية.",
  ore:"من المناجم على خريطة العالم ومن الحملات. للعتاد الجيد وما فوقه وللأبنية.",
  essence:"من الزعماء وأقوى الوحوش. للعتاد الملحمي والأسطوري وللعرين الرئيسي.",
  meat:"من الصيد. للطبخ على النار ولتجنيد المستكشفين.",
  claw:"من صيد الوحوش المفترسة. لضم القادة.",
  trophy:"تذكار نادر من الوحوش القوية. لضم القادة.",
  shard:"تبقى من تفكيك الأغراض في ورشة الحدادة. ستلزم للأغراض الخرافية التي ستأتي لاحقًا.",
  wood:"تنتجه المنشرة وتجلبه الفرقة ويُحفظ في المستودع. للأبنية والمحاربين.",
  food:"يُطبخ من اللحم على النار ويعيد الطاقة. كُله من «الطعام الجاهز» في الأسفل أو عند النار."}},
 zh:{title:"资源",hint:"点一种资源，看看从哪里获得。",things:"物品",wood:"木材",food:"做好的食物",of:"/",about:{
  hide:"来自狩猎和小队远征。用于装备、主巢和守卫。",
  bone:"来自狩猎和小队远征。用于装备和建筑。",
  fang:"来自野猪、狼和首领。用于首饰、战士和建筑。",
  ore:"在世界地图的矿场开采，也由远征带回。用于优秀以上的装备和建筑。",
  essence:"来自首领和最强的野兽。用于史诗、传说装备和主巢。",
  meat:"来自狩猎。用于火上做菜和招募斥候。",
  claw:"狩猎猛兽获得。用于招募指挥官。",
  trophy:"强大野兽身上的稀有收获。用于招募指挥官。",
  shard:"在铁匠铺分解物品后留下。用于以后推出的神话装备。",
  wood:"锯木厂生产，小队带回，存在仓库。用于建筑和战士。",
  food:"用肉在火上做成，恢复体力。可在下面“做好的食物”里或火边吃。"}},
 fr:{title:"Ressources",hint:"Touche une ressource pour savoir où la trouver.",things:"Objets",wood:"Bois",food:"Plats prêts",of:"sur",about:{
  hide:"Des chasses et des expéditions. Pour l’équipement, la tanière et les gardes.",
  bone:"Des chasses et des expéditions. Pour l’équipement et les bâtiments.",
  fang:"Des sangliers, des loups et des boss. Pour les bijoux, les guerriers et les bâtiments.",
  ore:"De la mine sur la carte du monde et des expéditions. Pour l’équipement peu commun et mieux, et pour les bâtiments.",
  essence:"Des boss et des bêtes les plus fortes. Pour l’équipement épique et légendaire et pour la tanière.",
  meat:"De la chasse. Pour cuisiner sur le feu et pour les pisteurs.",
  claw:"Des prédateurs à la chasse. Pour engager un commandant.",
  trophy:"Une trouvaille rare sur les bêtes fortes. Pour engager un commandant.",
  shard:"Restent des objets démontés à la forge. Pour les objets mythiques qui viendront plus tard.",
  wood:"Coupé par la scierie, rapporté par la troupe, gardé dans l’entrepôt. Pour les bâtiments et les guerriers.",
  food:"Cuisinés sur le feu avec de la viande. Ils rendent de l’énergie. Mange-les plus bas, dans « Plats prêts », ou près du feu."}}
};
const order=["hide","bone","fang","claw","meat","ore","essence","trophy","shard"];
export function resourceRows(snapshot,language="ru",now=snapshot?.character?.serverTime){
 if(!snapshot?.materials)return [];
 const t=text[language]??text.ru,rows=order.filter(id=>Number.isSafeInteger(snapshot.materials[id])).map(id=>({id,name:materialName(id,language),count:snapshot.materials[id]}));
 if(snapshot.lair?.founded)rows.push({id:"wood",name:t.wood,count:woodNow(snapshot,now),cap:snapshot.lair.cap});
 const stock=snapshot.wilds?.flame?.food?.stock;
 if(stock)rows.push({id:"food",name:t.food,count:Object.values(stock).reduce((a,n)=>a+n,0)});
 return rows.map(r=>({...r,about:t.about[r.id]}));
}
// Long numbers stay inside a small tile; the full one is in the line below.
export const shortCount=n=>n<10000?String(n):n<1e6?Math.floor(n/1000)+"K":Math.floor(n/1e5)/10+"M";
const opened=new WeakMap();
export function renderResources(root,body,{snapshot,language="ru",now}){
 const rows=resourceRows(snapshot,language,now);if(!rows.length)return false;
 const d=root.ownerDocument,t=text[language]??text.ru,el=(tag,cls,value,to)=>{const n=d.createElement(tag);n.className=cls;if(value!==undefined)n.textContent=value;to?.append(n);return n;};
 el("h3","resource-title",t.title,body);
 const grid=el("div","resource-grid",undefined,body),info=el("p","resource-info",undefined,body);info.setAttribute("aria-live","polite");
 const tiles=rows.map(r=>{
  const b=el("button","resource-tile"+(r.count?"":" resource-none"),undefined,grid);b.type="button";b.dataset.resource=r.id;
  b.append(resourceArt(d,r.id));el("b","resource-count",shortCount(r.count),b);el("span","resource-name",r.name,b);
  b.setAttribute("aria-label",r.name+": "+r.count);b.onclick=()=>{opened.set(root,opened.get(root)===r.id?null:r.id);show();};
  return b;
 });
 function show(){
  const r=rows.find(x=>x.id===opened.get(root));
  tiles.forEach((b,i)=>b.setAttribute("aria-pressed",String(rows[i]===r)));
  info.replaceChildren();
  if(r){el("strong","",r.name+": "+r.count+(r.cap?" "+t.of+" "+r.cap:""),info);info.append(" · "+r.about);}else info.textContent=t.hint;
 }
 show();el("h3","resource-title",t.things,body);
 return true;
}
