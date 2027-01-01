import {sectionDisclosure} from "./inventory-view.mjs";
import {FORMS,labels} from "./appearance.mjs";
import {wolfLayers,portraitWolf} from "./wolf-gear.mjs";
import {duration,woodNow,words as timeWords} from "./lair-view.mjs";
import {materialName} from "./materials.mjs";
import {resourceArt} from "./resource-art.mjs";
import {DUST,DUST_MAX,HASTE_SIGN,HASTE_IDS,hasteKind,hasteMs,dustSize,HORN_DAY} from "./dust-world.mjs";
// Services paid with crystals: another place for the lair, another name, another
// look. Prices, checks and payments belong to the server; the page only shows
// the price it was given and sends it back with the order.
const words={
 ru:{title:"Услуги",speedTitle:"Ускорения",have:"Баланс",cost:"Цена",free:"бесплатно, один раз",lack:"Недостаточно кристаллов",no:"Отмена",pay:"Подтвердить",back:"Назад",wait:"Подожди…",
  move:"Перемещение логова",moveText:"Перенеси своё логово в другое свободное место на карте мира.",pick:"Выбрать место",hut:"Сначала построй логово.",
  here:"Перенести сюда",moveAsk:"Перенести логово на выбранное место?",calm:"Здания, воины и запасы останутся с тобой. Новые набеги на соседей можно начать через",
  name:"Новое имя",nameText:"Имя сменится везде: в лагере, на карте и в клане.",changeName:"Изменить имя",nameRule:"От 2 до 32 знаков, без грубых слов.",same:"Это твоё нынешнее имя.",nameAsk:"Сменить имя на",
  form:"Новый облик",formText:"Уровень, вещи и всё остальное сохранятся.",changeForm:"Изменить облик",now:"Сейчас",formAsk:"Сменить облик:",
  named:"Готово. Теперь тебя зовут",formed:"Готово. Твой новый облик:",rejected:"Такое имя не подходит. Попробуй другое. Кристаллы не списаны.",failed:"Сейчас не получилось. Кристаллы не списаны.",
  goods:"Ресурсы за кристаллы",health:"Полное здоровье",energy:"Полная энергия",gold:"Золото",wood:"Дерево",buy:"Купить",how:"Сколько купить?",full:"Уже полностью",fight:"Идёт охота",stock:"Склад полон",have2:"Есть",got:"Куплено",later:"Следующая сегодня",dust:"Лунная пыль",rain:"Лунный дождь",rainText:"Тушит пожар в логове после набега",burns:"Логово горит, осталось",horn:"Волчий рог",feather:"Перо ворона",min:"15 мин",hour:"ч",hornText:"Ускоряет путь отряда туда или домой до {n} раз в сутки",featherText:"Ускоряет лечение всех раненых",dustText:"Ускоряет стройку или обучение",much:"Больше не поместится"},
 uk:{title:"Послуги",speedTitle:"Прискорення",have:"Баланс",cost:"Ціна",free:"безкоштовно, один раз",lack:"Недостатньо кристалів",no:"Скасувати",pay:"Підтвердити",back:"Назад",wait:"Зачекай…",
  move:"Переміщення лігва",moveText:"Перенеси своє лігво в інше вільне місце на карті світу.",pick:"Вибрати місце",hut:"Спершу збудуй лігво.",
  here:"Перенести сюди",moveAsk:"Перенести лігво на вибране місце?",calm:"Будівлі, воїни й запаси залишаться з тобою. Нові набіги на сусідів можна почати через",
  name:"Нове ім’я",nameText:"Ім’я зміниться всюди: у таборі, на карті та в клані.",changeName:"Змінити ім’я",nameRule:"Від 2 до 32 знаків, без грубих слів.",same:"Це твоє теперішнє ім’я.",nameAsk:"Змінити ім’я на",
  form:"Новий вигляд",formText:"Рівень, речі та все інше збережеться.",changeForm:"Змінити вигляд",now:"Зараз",formAsk:"Змінити вигляд:",
  named:"Готово. Тепер тебе звати",formed:"Готово. Твій новий вигляд:",rejected:"Таке ім’я не підходить. Спробуй інше. Кристали не списано.",failed:"Зараз не вийшло. Кристали не списано.",
  goods:"Ресурси за кристали",health:"Повне здоров’я",energy:"Повна енергія",gold:"Золото",wood:"Деревина",buy:"Купити",how:"Скільки купити?",full:"Вже повністю",fight:"Триває полювання",stock:"Склад повний",have2:"Є",got:"Куплено",later:"Наступна сьогодні",dust:"Місячний пил",rain:"Місячний дощ",rainText:"Гасить пожежу в лігві після набігу",burns:"Лігво горить, залишилось",horn:"Вовчий ріг",feather:"Перо ворона",min:"15 хв",hour:"год",hornText:"Прискорює шлях загону туди або додому до {n} разів на добу",featherText:"Прискорює лікування всіх поранених",dustText:"Прискорює будівництво чи навчання",much:"Більше не вміститься"},
 en:{title:"Services",speedTitle:"Speed-ups",have:"Balance",cost:"Price",free:"free, once",lack:"Not enough crystals",no:"Cancel",pay:"Confirm",back:"Back",wait:"One moment…",
  move:"Move the lair",moveText:"Carry your lair to another free place on the world map.",pick:"Choose a place",hut:"Build your lair first.",
  here:"Move here",moveAsk:"Move the lair to the chosen place?",calm:"Buildings, warriors and stock stay with you. New raids on neighbours can start in",
  name:"New name",nameText:"The name changes everywhere: in the camp, on the map and in the clan.",changeName:"Change name",nameRule:"2 to 32 characters, no rude words.",same:"This is your name already.",nameAsk:"Change your name to",
  form:"New look",formText:"Your level, items and everything else stay.",changeForm:"Change look",now:"Now",formAsk:"Change your look:",
  named:"Done. Your name is now",formed:"Done. Your new look:",rejected:"This name does not fit. Try another. No crystals were taken.",failed:"It did not work now. No crystals were taken.",
  goods:"Resources for crystals",health:"Full health",energy:"Full energy",gold:"Gold",wood:"Wood",buy:"Buy",how:"How much to buy?",full:"Already full",fight:"On a hunt",stock:"The storehouse is full",have2:"You have",got:"Bought",later:"The next one today",dust:"Moon dust",rain:"Moon rain",rainText:"Puts out the fire in the lair after a raid",burns:"The lair is burning, left",horn:"Wolf horn",feather:"Raven feather",min:"15 min",hour:"h",hornText:"Speeds up travel either way, up to {n} uses daily",featherText:"Speeds up healing for all wounded warriors",dustText:"Speeds up construction or training",much:"No room for more"},
 ar:{title:"الخدمات",speedTitle:"التسريع",have:"الرصيد",cost:"الثمن",free:"مرة مجانًا",lack:"البلورات لا تكفي",no:"إلغاء",pay:"تأكيد",back:"رجوع",wait:"انتظر لحظة...",
  move:"نقل العرين",moveText:"انقل العرين إلى مكان خالٍ آخر على خريطة العالم.",pick:"اختيار المكان",hut:"أسس عرينًا أولًا.",
  here:"النقل إلى هنا",moveAsk:"نقل العرين إلى المكان المختار؟",calm:"تبقى لك الأبنية والمحاربون والمؤن. الإغارة على الجيران متاحة بعد",
  name:"اسم جديد",nameText:"يتغير الاسم في كل مكان: في المخيم وعلى الخريطة وفي العشيرة.",changeName:"تغيير الاسم",nameRule:"من 2 إلى 32 حرفًا، بلا كلمات بذيئة.",same:"هذا هو اسمك الآن.",nameAsk:"تغيير الاسم إلى",
  form:"مظهر جديد",formText:"يبقى مستواك وأغراضك وكل شيء آخر كما هو.",changeForm:"تغيير المظهر",now:"الآن",formAsk:"تغيير المظهر:",
  named:"تم. اسمك الآن",formed:"تم. مظهرك الجديد:",rejected:"هذا الاسم غير مناسب. جرّب غيره. لم تؤخذ بلورات.",failed:"لم ينجح الأمر هذه المرة. لم تؤخذ بلورات.",
  goods:"موارد مقابل البلورات",health:"صحة كاملة",energy:"طاقة كاملة",gold:"ذهب",wood:"خشب",buy:"شراء",how:"كم تشتري؟",full:"ممتلئ",fight:"الصيد جارٍ",stock:"المستودع ممتلئ",have2:"لديك",got:"تم الشراء",later:"التالي اليوم",dust:"غبار القمر",rain:"مطر القمر",rainText:"يطفئ حريق العرين بعد الغارة",burns:"العرين يحترق، باقٍ",horn:"بوق الذئب",feather:"ريشة الغراب",min:"15 د",hour:"س",hornText:"يسرّع الرحلة ذهابًا أو إيابًا حتى {n} مرات يوميًا",featherText:"يسرّع علاج جميع الجرحى",dustText:"يسرّع البناء أو التدريب",much:"لا مكان للمزيد"},
 zh:{title:"服务",speedTitle:"加速",have:"余额",cost:"价格",free:"免费一次",lack:"水晶不足",no:"取消",pay:"确认",back:"返回",wait:"请稍候……",
  move:"搬迁巢穴",moveText:"把巢穴搬到世界地图上另一块空地。",pick:"选择地点",hut:"请先建造巢穴。",
  here:"搬到这里",moveAsk:"把巢穴搬到选好的地点？",calm:"建筑、战士和储备都归你。可以再次突袭邻居还需",
  name:"新名字",nameText:"所有地方的名字都会改变：营地、地图和氏族。",changeName:"改名",nameRule:"2到32个字符，不能有脏话。",same:"这已经是你的名字。",nameAsk:"把名字改成",
  form:"新外形",formText:"你的等级、物品和其他一切都不变。",changeForm:"更换外形",now:"现在",formAsk:"更换外形：",
  named:"完成。你现在叫",formed:"完成。你的新外形：",rejected:"这个名字不合适，请换一个。没有扣水晶。",failed:"这次没有成功。没有扣水晶。",
  goods:"用水晶换资源",health:"生命全满",energy:"体力全满",gold:"金币",wood:"木材",buy:"购买",how:"买多少？",full:"已经满了",fight:"正在狩猎",stock:"仓库已满",have2:"你有",got:"已购买",later:"今天下一次",dust:"月尘",rain:"月雨",rainText:"突袭后浇灭巢穴的火",burns:"巢穴正在燃烧，还剩",horn:"狼号角",feather:"渡鸦羽毛",min:"15分钟",hour:"小时",hornText:"加快去程或返程，每天最多{n}次",featherText:"加快所有伤员治疗",dustText:"加快建造或训练",much:"放不下了"},
 fr:{title:"Services",speedTitle:"Accélérations",have:"Solde",cost:"Prix",free:"gratuit, une fois",lack:"Pas assez de cristaux",no:"Annuler",pay:"Confirmer",back:"Retour",wait:"Un instant…",
  move:"Déplacer le repaire",moveText:"Emmène ton repaire vers un autre lieu libre de la carte du monde.",pick:"Choisir un lieu",hut:"Bâtis d’abord ton repaire.",
  here:"Déplacer ici",moveAsk:"Déplacer le repaire vers le lieu choisi ?",calm:"Bâtiments, guerriers et réserves restent à toi. De nouveaux raids contre les voisins seront possibles dans",
  name:"Nouveau nom",nameText:"Le nom change partout : au camp, sur la carte et dans le clan.",changeName:"Changer de nom",nameRule:"De 2 à 32 caractères, sans gros mots.",same:"C’est déjà ton nom.",nameAsk:"Changer ton nom en",
  form:"Nouvelle apparence",formText:"Ton niveau, tes objets et tout le reste ne changent pas.",changeForm:"Changer d’apparence",now:"Maintenant",formAsk:"Changer ton apparence :",
  named:"C’est fait. Tu t’appelles maintenant",formed:"C’est fait. Ta nouvelle apparence :",rejected:"Ce nom ne convient pas. Essaies-en un autre. Aucun cristal n’a été pris.",failed:"Ça n’a pas marché. Aucun cristal n’a été pris.",
  goods:"Ressources contre des cristaux",health:"Santé pleine",energy:"Énergie pleine",gold:"Or",wood:"Bois",buy:"Acheter",how:"Combien en acheter ?",full:"Déjà au maximum",fight:"À la chasse",stock:"L’entrepôt est plein",have2:"Tu as",got:"Acheté",later:"Le prochain aujourd’hui",dust:"Poussière de lune",rain:"Pluie de lune",rainText:"Éteint l’incendie du repaire après un raid",burns:"Le repaire brûle, reste",horn:"Cor du loup",feather:"Plume de corbeau",min:"15 min",hour:"h",hornText:"Accélère le trajet aller ou retour, jusqu’à {n} fois par jour",featherText:"Accélère les soins de tous les blessés",dustText:"Accélère la construction ou la formation",much:"Plus de place"}
};
export const serviceWords=language=>words[language]??words.ru;
export const calmText=(language,ms)=>serviceWords(language).calm+" "+duration(ms,({ru:{d:"д",h:"ч",m:"мин"},uk:{d:"д",h:"год",m:"хв"},en:{d:"d",h:"h",m:"min"},ar:{d:"ي",h:"س",m:"د"},zh:{d:"天",h:"小时",m:"分钟"},fr:{d:"j",h:"h",m:"min"}})[language]??{d:"д",h:"ч",m:"мин"})+".";
const maker=doc=>(tag,cls,text,to)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined&&text!==null)n.textContent=text;to.append(n);return n;};
export function openDialog(doc,cls){
 const dialog=maker(doc)("dialog","sale-confirm "+cls,null,doc.body);
 dialog.addEventListener("close",()=>dialog.remove(),{once:true});
 return dialog;
}
// One question before every payment: what it is, what it costs, what you have.
export function confirmPay(doc,{title,lines=[],price,extra="",crystals,language,freeAction,labels={},run}){
 const t=serviceWords(language),dialog=openDialog(doc,"pay-confirm"),el=maker(doc),poor=crystals<price;
 el("h3","",title,dialog);for(const line of lines)el("p","",line,dialog);
 const free=price===0&&freeAction;
 if(!free)el("p","pay-sum",t.cost+": "+extra+price+"\u{a0}💎 · "+t.have+": "+crystals+"\u{a0}💎",dialog);
 const no=el("button","",labels.no??t.no,dialog),yes=el("button","",poor?t.lack:free||(labels.yes??t.pay)+" · "+extra+price+"\u{a0}💎",dialog);no.type=yes.type="button";yes.disabled=true;
 // A second tap of a hurried finger must not land on the answer.
 if(!poor)setTimeout(()=>{yes.disabled=false;},500);
 no.autofocus=true;
 no.onclick=()=>dialog.close();
 yes.onclick=()=>{if(yes.disabled)return;yes.disabled=true;dialog.close();run();};
 dialog.showModal();
}
function portrait(doc,form,items,to){
 const frame=maker(doc)("span","hero-face",null,to);
 // A helmet would hide the very face that is being chosen.
 for(const l of wolfLayers(items.filter(i=>i.slot!=="helmet")).filter(l=>l.name)){const img=maker(doc)("img","",null,frame);img.alt="";img.src=portraitWolf(form,l.name);img.onerror=()=>{img.hidden=true;};}
 return frame;
}
// The one form for the name and the look, opened from the profile and the shop.
// run(command) answers null when all is well or the reason of a refusal.
export function openHeroForm(doc,{kind,snapshot,language,run}){
 const prices=snapshot?.wilds?.hero;if(!prices||doc.querySelector(".hero-form"))return;
 const t=serviceWords(language),el=maker(doc),dialog=openDialog(doc,"hero-form"),price=prices[kind],crystals=snapshot.wallet.crystals,{nickname,form}=snapshot.character,looks=labels(language),poor=crystals<price;
 let value=kind==="name"?"":FORMS.find(id=>id!==form),busy=false;
 dialog.addEventListener("cancel",e=>{if(busy)e.preventDefault();});
 const buttons=(noText,no,yesText,yes)=>{const a=el("button","",noText,dialog),b=el("button","",yesText,dialog);a.type=b.type="button";a.onclick=no;b.onclick=()=>{if(!b.disabled)yes(a,b);};return b;};
 const sum=()=>el("p","pay-sum",t.cost+": "+price+" 💎 · "+t.have+": "+crystals+" 💎",dialog);
 function choose(why=""){
  dialog.replaceChildren();el("h3","",t[kind],dialog);
  if(why)el("p","sale-notice",why,dialog).setAttribute("role","alert");
  let check=()=>{};
  if(kind==="name"){
   el("p","",t.nameText,dialog);
   const input=el("input","hero-name",null,dialog),hint=el("p","hero-hint",t.nameRule,dialog);
   Object.assign(input,{type:"text",maxLength:64,value,placeholder:nickname,autocomplete:"off"});input.setAttribute("aria-label",t.name);
   check=()=>{value=input.value;const name=value.trim(),size=[...name].length,same=name===nickname;hint.textContent=same?t.same:t.nameRule;go.disabled=poor||same||size<2||size>32;};
   input.oninput=()=>check();
  }else{
   el("p","",t.formText,dialog);
   const row=el("div","hero-looks",null,dialog);
   for(const id of FORMS){
    const b=el("button","hero-look",null,row);b.type="button";b.disabled=id===form;b.setAttribute("aria-pressed",String(id===value));
    b.onclick=()=>{value=id;for(const x of row.children)x.setAttribute("aria-pressed",String(x===b));};
    portrait(doc,id,snapshot.inventory.items,b);el("span","",looks[id]+(id===form?"\n"+t.now:""),b);
   }
  }
  sum();
  const go=buttons(t.no,()=>dialog.close(),poor?t.lack:t[kind==="name"?"changeName":"changeForm"]+" · "+price+" 💎",()=>{if(kind==="name")value=value.trim();ask();});
  go.disabled=poor;check();
 }
 function ask(){
  dialog.replaceChildren();el("h3","",t[kind],dialog);
  el("p","",kind==="name"?t.nameAsk+" «"+value+"»?":t.formAsk+" "+looks[value]+"?",dialog);sum();
  buttons(t.back,()=>choose(),t.pay+" · "+price+" 💎",async(no,yes)=>{
   no.disabled=yes.disabled=busy=true;yes.textContent=t.wait;
   let why=null;try{why=await run("wild:hero:"+(kind==="name"?"n":"f")+price+"."+value);}finally{busy=false;}
   if(why&&dialog.isConnected)choose(why==="name_rejected"?t.rejected:t.failed);else dialog.close();
  });
 }
 choose();dialog.showModal();
}
const done=(result,language)=>{const t=serviceWords(language);return result?.hero?(result.hero==="name"?t.named+" «"+result.value+"».":t.formed+" "+labels(language)[result.value]+"."):"";};
// Two buttons under the portrait. Hidden until the server sells the service.
export function renderHeroServices(root,{snapshot,state,language,run}){
 if(!root)return;
 root.replaceChildren();root.hidden=!snapshot?.wilds?.hero;if(root.hidden)return;
 const t=serviceWords(language),doc=root.ownerDocument,el=maker(doc),off=!!(state.busy||state.pending||state.refreshRequired),text=done(state.result,language);
 if(text)el("p","sale-notice",text,root).setAttribute("role","status");
 for(const [kind,label] of [["name",t.changeName],["form",t.changeForm]]){const b=el("button","",label,root);b.type="button";b.dataset.hero=kind;b.disabled=off;b.onclick=()=>openHeroForm(doc,{kind,snapshot,language,run});}
}
export function renderServices(root,{snapshot,state,language="ru",run,onMove,onBuy,onError}){
 const hero=run&&snapshot.wilds?.hero,price=onMove&&snapshot.lair?.prices?.move,crystals=snapshot.wallet.crystals;
 const boosts=onBuy?Object.keys(snapshot.lair?.prices?.speed??{}).filter(isBoost):[];
 if(!hero&&!price&&!boosts.length)return;
 const t=serviceWords(language),doc=root.ownerDocument,el=maker(doc),off=!!(state.busy||state.pending||state.refreshRequired),body=sectionDisclosure(root,"services",t.title);
 root.prepend(body.parentElement);
 el("p","shop-balance",t.have+": "+crystals+" 💎",body);
 const text=isBoost(state.result?.bought)?boughtText(state.result,language):done(state.result,language);if(text)el("p","sale-notice",text,body).setAttribute("role","status");
 const grid=el("div","shop-grid",null,body);
 const card=(id,title,about,cost,art,label,disabled,go)=>{
  const c=el("article","shop-item service-"+id,null,grid);art(el("div","item-artwork",null,c));
  el("h3","shop-name",title,c);el("p","shop-description",about,c);el("p","shop-price",cost,c);
  const b=el("button","shop-buy",label,c);b.type="button";b.dataset.service=id;b.disabled=off||disabled;b.onclick=()=>{if(!b.disabled)go();};
 };
 if(price){
  // The first move has always been free, so it stays a gift here too.
  const map=snapshot.lair.map,gift=!!map&&map.moved!==true,poor=!gift&&crystals<price;
  card("move",t.move,snapshot.lair.founded?t.moveText:t.moveText+" "+t.hut,gift?t.free:price+" 💎",to=>{const img=el("img","",null,to);img.alt="";img.loading="lazy";img.src=new URL("./assets/scenes/move.webp",import.meta.url).href;},poor?t.lack:t.pick,!map||poor,onMove);
 }
 const other=snapshot.character.form==="marked"?"shadow":"marked",items=snapshot.inventory.items;
 for(const [kind,label,about,face] of hero?[["name",t.changeName,t.nameText,snapshot.character.form],["form",t.changeForm,t.formText,other]]:[])
  card(kind,label,about,hero[kind]+" 💎",to=>portrait(doc,face,items,to),crystals<hero[kind]?t.lack:label,crystals<hero[kind],()=>openHeroForm(doc,{kind,snapshot,language,run}));
 if(!boosts.length)return;
 el("h3","shop-title","⏩ "+t.speedTitle,body);
 for(const kind of ["horn","dust","feather"]){
  const ids=boosts.filter(id=>boostKind(id)===kind);
  if(!ids.length)continue;
  const panel=el("article","shop-item speed-service",null,body);
  el("h3","shop-name",signs[ids[0]]+" "+t[kind],panel);
  el("p","shop-description",t[kind+"Text"].replace("{n}",HORN_DAY),panel);
  const sizes=el("div","speed-sizes",null,panel);
  for(const id of ids){
   const [pack,cost]=snapshot.lair.prices.speed[id],have=speedHave(snapshot,id);
   const full=have+pack>DUST_MAX,poor=crystals<cost;
   const ms=kind==="dust"?DUST[dustSize[id]]:hasteMs(id);
   const b=el("button","shop-buy",null,sizes);
   b.type="button";b.dataset.service=id;b.disabled=off||full||poor;
   el("b","",duration(ms,timeWords[language]??timeWords.ru),b);
   el("span","",cost+" 💎",b);
   el("small","",full?t.much:t.have2+" "+have,b);
   b.setAttribute("aria-label",goodName(id,t,language)+" · "+cost+" 💎 · "+(full?t.much:poor?t.lack:t.buy));
   b.onclick=()=>{if(!b.disabled)openSpeed(doc,id,{snapshot,language,run:onBuy,onError});};
  }
 }

}
// Health, energy and every resource for crystals. What a pack holds and costs
// comes with the snapshot; the order carries the price that was shown.
const signs={health:"❤️",energy:"⚡",gold:"🪙",...Object.fromEntries(Object.keys(dustSize).map(id=>[id,"🌙"])),...Object.fromEntries(HASTE_IDS.map(id=>[id,HASTE_SIGN[hasteKind(id)]]))};
function goodName(id,t,language){
 const size=dustSize[id],kind=hasteKind(id),clock=timeWords[language]??timeWords.ru;
 if(size)return t.dust+" · "+duration(DUST[size],clock);
 if(kind==="horn"||kind==="feather")return t[kind]+" · "+duration(hasteMs(id),clock);
 return t[id]??materialName(id,language);
}
export const boughtText=(r,language)=>{const t=serviceWords(language);return r?.bought?t.got+": "+(dustSize[r.bought]||HASTE_IDS.includes(r.bought)?signs[r.bought]+" "+goodName(r.bought,t,language):signs[r.bought]??goodName(r.bought,t,language))+" +"+r.amount+".":"";};
export function restoreOffers(doc,{snapshot,state,language,run,onError=()=>{}}){
 const prices=snapshot.lair?.prices?.restore,c=snapshot.character,crystals=snapshot.wallet.crystals;
 if(!prices)return [];
 const t=serviceWords(language),hunting=!!(state.result?.ongoing||snapshot.wilds?.run);
 return [["health",c.maxHealth],["energy",c.maxEnergy]].map(([id,max])=>{
  const price=prices[id],why=hunting?t.fight:c[id]>=max?t.full:crystals<price?t.lack:"";
  return {id,price,why,off:!!why,label:signs[id]+" "+(c[id]>=max?t.full:t[id])+" · "+price+"\u{a0}💎",
   go:()=>confirmPay(doc,{title:signs[id]+" "+t[id],lines:[c[id]+" → "+max,...(id==="energy"&&prices.next>price?[t.later+": "+prices.next+"\u{a0}💎"]:[])],price,crystals,language,run:()=>{Promise.resolve(run("buy:"+id+".1:"+price)).catch(onError);}})};
 });
}
function openGoods(doc,{id,pack,price,have,limit,crystals,language,run}){
 const t=serviceWords(language),el=maker(doc),dialog=openDialog(doc,"goods-form"),name=goodName(id,t,language);
 let n=1,ready=false;
 el("h3","",name,dialog);el("p","",t.have2+": "+have,dialog);el("p","",t.how,dialog);
 const row=el("div","goods-packs",null,dialog),sum=el("p","pay-sum","",dialog),no=el("button","",t.no,dialog),yes=el("button","","",dialog);
 const max=Math.min(20,limit,Math.floor(crystals/price));
 const minus=el("button","","−",row),count=el("output","","",row),plus=el("button","","+",row);
 minus.type=plus.type="button";el("i","",null,row).hidden=true;count.setAttribute("aria-live","polite");
 minus.onclick=()=>{if(n>1){n--;show();}};
 plus.onclick=()=>{if(n<max){n++;show();}};
 const show=()=>{
  minus.disabled=n<=1;plus.disabled=n>=max;count.textContent=String(n*pack);
  const cost=n*price,poor=crystals<cost;sum.textContent=t.cost+": "+cost+"\u{a0}💎 · "+t.have+": "+crystals+"\u{a0}💎";
  yes.textContent=poor?t.lack:t.buy+" +"+n*pack+" · "+cost+"\u{a0}💎";yes.disabled=poor||!ready||n>max;
 };
 no.type=yes.type="button";no.autofocus=true;no.onclick=()=>dialog.close();
 yes.onclick=()=>{if(yes.disabled||!ready||n>max)return;yes.disabled=true;dialog.close();run("buy:"+id+"."+n+":"+n*price);};
 // The same guard against a hurried second tap as before every payment.
 setTimeout(()=>{ready=true;show();},500);
 show();dialog.showModal();
}
// Horns and moon dust: the same order window from the shop and from the squad.
export function openSpeed(doc,id,{snapshot,language,run,onError=()=>{}}){
 const [pack,price]=snapshot.lair.prices.speed[id],have=speedHave(snapshot,id);
 openGoods(doc,{id,pack,price,have,limit:Math.floor((DUST_MAX-have)/pack),crystals:snapshot.wallet.crystals,language,run:command=>{Promise.resolve(run(command)).catch(onError);}});
}
// The same button on the map and in the lair: one in stock is used at once, otherwise it opens the order.
export function rainOffer(doc,until,{snapshot,language,run,onError=()=>{}}){
 const n=snapshot.lair.haste?.rain,price=snapshot.lair.prices?.speed?.rain;if(n===undefined||!price)return null;
 return {label:HASTE_SIGN.rain+" "+serviceWords(language).rain+" · "+(n?"×"+n:price[1]+"\u{a0}💎"),go:()=>{if(n)Promise.resolve(run("haste:rain:"+until)).catch(onError);else openSpeed(doc,"rain",{snapshot,language,run,onError});}};
}
const boostKind=id=>dustSize[id]?"dust":hasteKind(id);
const isBoost=id=>["horn","dust","feather"].includes(boostKind(id));
const speedHave=({lair:l},id)=>(dustSize[id]?l.dust?.[dustSize[id]]:l.haste?.[id])??0;
export function renderGoods(root,{snapshot,state,language="ru",now,run,onError=()=>{}}){
 const goods=snapshot.lair?.prices?.goods,crystals=snapshot.wallet.crystals;if(!goods)return;
 const t=serviceWords(language),doc=root.ownerDocument,el=maker(doc),off=!!(state.busy||state.pending||state.refreshRequired),body=sectionDisclosure(root,"goods",t.goods);
 root.prepend(body.parentElement);
 el("p","shop-balance",t.have+": "+crystals+" 💎",body);
 const text=isBoost(state.result?.bought)?"":boughtText(state.result,language);if(text)el("p","sale-notice",text,body).setAttribute("role","status");
 const grid=el("div","shop-grid",null,body);
 const card=(id,title,about,cost,label,disabled,go)=>{
  const c=el("article","shop-item goods-item",null,grid);
  if(signs[id])el("span","potion-icon",signs[id],c).setAttribute("aria-hidden","true");else c.append(resourceArt(doc,id));
  el("h3","shop-name",title,c);el("p","",about,c);el("p","shop-price",cost+" 💎",c);
  const b=el("button","shop-buy",label,c);b.type="button";b.dataset.goods=id;b.disabled=off||disabled;b.onclick=()=>{if(!b.disabled)go();};
 };
 const send=command=>{Promise.resolve(run(command)).catch(onError);};
 for(const o of restoreOffers(doc,{snapshot,state,language,run,onError}))card(o.id,t[o.id],snapshot.character[o.id]+" / "+snapshot.character[o.id==="health"?"maxHealth":"maxEnergy"],o.price,o.why||t.buy,o.off,o.go);
 for(const [id,[pack,price]] of Object.entries(snapshot.lair.prices.speed??{})){
  if(isBoost(id))continue;
  const have=speedHave(snapshot,id),full=have+pack>DUST_MAX,poor=crystals<price,kind=dustSize[id]?"dust":hasteKind(id);
  const about=t[kind+"Text"].replace("{n}",HORN_DAY)+". ";
  card(id,goodName(id,t,language)+(pack>1?" ×"+pack:""),about+t.have2+": "+have,price,full?t.much:poor?t.lack:t.buy,full||poor,()=>openSpeed(doc,id,{snapshot,language,run,onError}));
 }
 for(const [id,[pack,price]] of Object.entries(goods)){
  const wood=id==="wood",have=id==="gold"?snapshot.wallet.gold:wood?woodNow(snapshot,now):snapshot.materials?.[id]??0,limit=wood?Math.ceil((snapshot.lair.cap-have)/pack):Infinity,poor=crystals<price;
  card(id,goodName(id,t,language)+" +"+pack,t.have2+": "+have,price,limit<1?t.stock:poor?t.lack:t.buy,poor||limit<1,()=>openGoods(doc,{id,pack,price,have,limit,crystals,language,run:send}));
 }
}
