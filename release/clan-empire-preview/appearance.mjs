import {wolfLayers,portraitWolf} from "./wolf-gear.mjs";
// Server and client share the same visual-only progression. Existing form IDs
// select distinct versioned art sets without changing server state or stats.
export const FORMS=Object.freeze(["black","silver","shadow","marked"]);
// A new wolf is created with one of these; the marked wolf is a change of look for crystals.
export const FREE_FORMS=Object.freeze(["black","silver","shadow"]);
export const isFreeForm=f=>FREE_FORMS.includes(f);
const MALE=Object.freeze(["black","marked"]);
// Looks with a painting for every rank. A later look is only drawn in its clothes.
export const PAINTED=Object.freeze(["black","silver"]);
export const STAGES=Object.freeze([1,11,21,31,41,51,61,71,81,91,100]);
export const RARITIES=Object.freeze(["Common","Uncommon","Uncommon","Rare","Rare","Epic","Epic","Legendary","Legendary","Mythic","Eternal"]);
export const isForm=f=>FORMS.includes(f);
export function stage(level){
 if(!Number.isSafeInteger(level)||level<1)throw Error("invalid_level");
 return STAGES.filter(n=>level>=n).length;
}
export function stageImagePath(id,size=724,form="black"){
 if(!Number.isSafeInteger(id)||id<1||id>STAGES.length||![724,512,256].includes(size)||!PAINTED.includes(form))throw Error("invalid_appearance");
 const start=String(STAGES[id-1]).padStart(2,"0");
 return "./assets/characters/wolf/evolution/v2/"+form+"/wolf_level_"+start+(size===724?"":"_"+size)+".webp";
}
export function imagePath(form,level,size=724){
 if(!isForm(form))throw Error("invalid_form");
 return stageImagePath(stage(level),size,form);
}
const names={
 ru:{black:"Чёрный волк",silver:"Серебряная волчица",shadow:"Чёрная волчица",marked:"Меченый волк",choose:"Выбери форму",missing:"Портрет пока недоступен",fallback:"Резервный портрет",unlocked:"Новый облик открыт",risen:"Новое звание",stages:["Одинокий волк","Охотник","Воин","Ветеран","Альфа","Вожак клана","Волчий лорд","Повелитель земель","Живая легенда","Волчий император","Вечный Альфа"]},
 uk:{black:"Чорний вовк",silver:"Срібна вовчиця",shadow:"Чорна вовчиця",marked:"Мічений вовк",choose:"Обери форму",missing:"Портрет поки недоступний",fallback:"Резервний портрет",unlocked:"Новий вигляд відкрито",risen:"Нове звання",stages:["Самотній вовк","Мисливець","Воїн","Ветеран","Альфа","Ватажок клану","Вовчий лорд","Володар земель","Жива легенда","Вовчий імператор","Вічний Альфа"]},
 en:{black:"Black wolf",silver:"Silver she-wolf",shadow:"Black she-wolf",marked:"Marked wolf",choose:"Choose a form",missing:"Portrait not yet available",fallback:"Fallback portrait",unlocked:"New appearance unlocked",risen:"New rank",stages:["Lone Wolf","Hunter","Warrior","Veteran","Alpha","Clan Leader","Wolf Lord","Land Sovereign","Living Legend","Wolf Emperor","Eternal Alpha"]},
 ar:{black:"ذئب أسود",silver:"ذئبة فضية",shadow:"ذئبة سوداء",marked:"ذئب موسوم",choose:"اختر الهيئة",missing:"الصورة غير متاحة بعد",fallback:"صورة بديلة",unlocked:"مظهر جديد متاح",risen:"لقب جديد",stages:["ذئب وحيد","صياد","محارب","محارب قديم","ألفا","زعيم العشيرة","سيد الذئاب","سيد الأراضي","أسطورة حية","إمبراطور الذئاب","الألفا الأبدي"]},
 zh:{black:"黑狼",silver:"银色母狼",shadow:"黑色母狼",marked:"带印记的狼",choose:"选择形态",missing:"肖像暂时没有",fallback:"备用肖像",unlocked:"解锁新外形",risen:"新称号",stages:["孤狼","猎人","战士","老兵","头狼","氏族首席","狼之主","大地之主","活着的传说","狼皇","永恒头狼"]},
 fr:{black:"Loup noir",silver:"Louve argentée",shadow:"Louve noire",marked:"Loup marqué",choose:"Choisis une forme",missing:"Portrait pas encore disponible",fallback:"Portrait de remplacement",unlocked:"Nouvelle apparence débloquée",risen:"Nouveau rang",stages:["Loup solitaire","Chasseur","Guerrier","Vétéran","Alpha","Chef de clan","Seigneur des loups","Souverain des terres","Légende vivante","Empereur des loups","Alpha éternel"]}
};
export const labels=lang=>names[lang]??names.ru;
const femaleStages={
 ru:["Одинокая волчица","Охотница","Воительница","Ветеран","Альфа","Вожак клана","Волчья леди","Повелительница земель","Живая легенда","Волчья императрица","Вечная Альфа"],
 uk:["Самотня вовчиця","Мисливиця","Воїтелька","Ветеранка","Альфа","Ватажок клану","Вовча леді","Володарка земель","Жива легенда","Вовча імператриця","Вічна Альфа"],
 en:["Lone She-Wolf","Huntress","Warrior","Veteran","Alpha","Clan Leader","Wolf Lady","Land Sovereign","Living Legend","Wolf Empress","Eternal Alpha"],
 ar:["ذئبة وحيدة","صيادة","محاربة","محارب قديم","ألفا","زعيم العشيرة","سيدة الذئاب","سيد الأراضي","أسطورة حية","إمبراطورة الذئاب","الألفا الأبدي"],
 zh:["孤身母狼","女猎手","女战士","老兵","头狼","氏族首席","狼夫人","大地之主","活着的传说","狼女皇","永恒头狼"],
 fr:["Louve solitaire","Chasseresse","Guerrière","Vétéran","Alpha","Chef de clan","Dame des loups","Souveraine des terres","Légende vivante","Impératrice des loups","Alpha éternelle"]
};
export function stageName(form,id,lang){
 return (!MALE.includes(form)?(femaleStages[lang]??femaleStages.ru):labels(lang).stages)[id-1];
}
const rendered=new WeakMap();
function setSource(img,id,form){
 img.srcset=[256,512,724].map(size=>stageImagePath(id,size,form)+" "+size+"w").join(", ");
 img.sizes="(max-width: 480px) 65vw, 300px";
 img.src=stageImagePath(id,512,form);
}
function maybePreload(doc,record,level){
 // Only prefetch the next mobile portrait immediately before its unlock.
 if(!record.loaded||record.fallback||record.preloaded||STAGES[record.id]!==level+1||!doc.defaultView?.Image)return;
 record.preloaded=new doc.defaultView.Image();
 record.preloaded.decoding="async";
 record.preloaded.src=stageImagePath(record.id+1,512,record.form);
}
const rarityWords={ru:["Обычный","Необычный","Редкий","Эпический","Легендарный","Мифический","Вечный"],uk:["Звичайний","Незвичайний","Рідкісний","Епічний","Легендарний","Міфічний","Вічний"],fr:["Commun","Peu commun","Rare","Épique","Légendaire","Mythique","Éternel"],zh:["普通","优秀","稀有","史诗","传说","神话","永恒"],ar:["عادي","جيد","نادر","ملحمي","أسطوري","خارق","أبدي"]};
const rarityOrder=["Common","Uncommon","Rare","Epic","Legendary","Mythic","Eternal"];
export const rarityName=(id,language)=>rarityWords[language]?.[rarityOrder.indexOf(RARITIES[id-1])]??RARITIES[id-1];
// The portrait in the clothes the player really wears; the level only gives the title.
function renderDressed(doc,container,form,id,lang,gear,gameId){
 const layers=wolfLayers(gear).filter(l=>l.name),t=labels(lang),previous=rendered.get(container);
 const key=["gear",gameId,form,id,lang,...layers.map(l=>l.name)].join(":");
 if(previous?.key===key&&container.childNodes?.length===2)return;
 const title=doc.createElement("p"),frame=doc.createElement("div"),missing=doc.createElement("span"),name=stageName(form,id,lang);
 title.className="appearance-title";title.textContent=name+" · "+rarityName(id,lang);
 if(gameId&&previous?.dressed===gameId&&previous.form===form&&id>previous.id){title.setAttribute("role","status");title.textContent=t.risen+": "+title.textContent;}
 frame.className="appearance-frame appearance-gear";missing.textContent=t.missing;missing.hidden=true;
 frame.append(missing,...layers.map((l,i)=>{
  const img=doc.createElement("img");img.alt=i?"":name;img.decoding="async";img.src=portraitWolf(form,l.name);
  img.addEventListener("error",()=>{img.hidden=true;if(!i)missing.hidden=false;});
  return img;
 }));
 container.replaceChildren(title,frame);rendered.set(container,{key,id,form,dressed:gameId});
}
export function renderAppearance(doc,container,form,level,lang,{server=false,appearanceStage,gameId,gear}={}){
 if(!container)return;
 if(!isForm(form)||server&&(!Number.isSafeInteger(appearanceStage)||appearanceStage!==stage(level))){
  rendered.delete(container);container.replaceChildren();return;
 }
 const id=server?appearanceStage:stage(level),t=labels(lang);
 if(gear||!PAINTED.includes(form))return renderDressed(doc,container,form,id,lang,gear??[],server?gameId:undefined);
 const previous=rendered.get(container),key=[gameId,form,id,lang,server].join(":");
 if(previous?.key===key&&container.childNodes?.length===2){
  previous.level=level;maybePreload(doc,previous,level);return;
 }
 const advance=server&&previous?.server&&previous.gameId===gameId&&!!gameId&&previous.form===form&&id>previous.id&&container.childNodes?.length===2;
 const title=doc.createElement("p"),frame=doc.createElement("div"),placeholder=doc.createElement("span"),img=doc.createElement("img");
 const name=stageName(form,id,lang);
 title.textContent=name+" · "+rarityName(id,lang);
 title.className="appearance-title";
 if(advance){title.setAttribute("role","status");title.textContent=t.unlocked+": "+title.textContent;}
 frame.className="appearance-frame";placeholder.textContent=t.missing;img.alt=name;img.hidden=true;
 img.decoding="async";
 const old=advance&&previous.loaded&&!previous.fallback?previous.img:null;
 if(old){old.className="appearance-old";placeholder.hidden=true;frame.append(old);}
 frame.append(placeholder,img);container.replaceChildren(title,frame);
 const record={key,id,form,gameId,server,img,level,loaded:false,fallback:false,preloaded:null};
 rendered.set(container,record);
 const current=()=>rendered.get(container)===record;
 img.addEventListener("load",()=>{
  if(!current())return;
  record.loaded=true;img.hidden=false;
  placeholder.hidden=!record.fallback;
  if(record.fallback)placeholder.textContent=t.fallback;
  if(advance&&!record.fallback){
   img.className="appearance-new";
   frame.className="appearance-frame appearance-evolution"+(id===11?" appearance-eternal":"");
   frame.addEventListener("animationend",()=>{old?.remove();frame.className="appearance-frame";img.className="";},{once:true});
  }else old?.remove();
  maybePreload(doc,record,record.level);
 });
 img.addEventListener("error",()=>{
  if(!current())return;
  record.loaded=false;
  if(id!==1&&!record.fallback){record.fallback=true;img.alt=t.fallback;setSource(img,1,form);return;}
  old?.remove();img.hidden=true;placeholder.hidden=false;placeholder.textContent=t.missing;
 });
 setSource(img,id,form);
}
