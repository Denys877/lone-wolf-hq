import {itemArtwork} from "./item-artwork.mjs";
import {itemName} from "./item-names.mjs";
import {ITEM_LEVELS,inventoryWords,isLocked,itemBonuses,sortBag} from "./inventory-view.mjs";
import {ITEM_CATALOG} from "./demo-rules/item-catalog.mjs";
import {breakOf,glowOf,recipeOf,statAt,stepState} from "./forge-world.mjs";
import {materialName} from "./materials.mjs";
import {resourceArt} from "./resource-art.mjs";
import {duration,words as lairWords} from "./lair-view.mjs";
// The forge: making, upgrading and breaking. Numbers and prices come from the rules
// shared with the server; the server decides, this page only shows and asks.
const words={
 ru:{tabs:["Изготовление","Улучшение","Разбор"],power:"Общая сила",now:"Сразу",time:"Время",up:"Улучшить",take:"Забрать",top:"Предел улучшения",taken:"Наковальня занята",lack:"Не хватает",gives:"Вернётся",apart:"Разобрать",sure:"Вещь исчезнет навсегда.",yes:"Да, разобрать",no:"Отмена",none:"Нет подходящих вещей",level:"Нужен уровень",full:"Рюкзак полон",make:"Создать",gold:"Золото",left:"Осталось",ready:"Готово",close:"Закрыть",anvil:"Наковальня",worn:"Надето",refused:"Не получилось: что-то изменилось, посмотри ещё раз."},
 uk:{tabs:["Виготовлення","Покращення","Розбирання"],power:"Загальна сила",now:"Одразу",time:"Час",up:"Покращити",take:"Забрати",top:"Межа покращення",taken:"Ковадло зайняте",lack:"Не вистачає",gives:"Повернеться",apart:"Розібрати",sure:"Річ зникне назавжди.",yes:"Так, розібрати",no:"Скасувати",none:"Немає відповідних речей",level:"Потрібен рівень",full:"Рюкзак повний",make:"Створити",gold:"Золото",left:"Залишилося",ready:"Готово",close:"Закрити",anvil:"Ковадло",worn:"Одягнено",refused:"Не вийшло: щось змінилося, подивися ще раз."},
 en:{tabs:["Craft","Upgrade","Break down"],power:"Total power",now:"At once",time:"Time",up:"Upgrade",take:"Take",top:"Highest upgrade",taken:"The anvil is taken",lack:"Missing",gives:"You get back",apart:"Break down",sure:"The item will be gone forever.",yes:"Yes, break it",no:"Cancel",none:"No matching items",level:"Level needed",full:"Backpack full",make:"Craft",gold:"Gold",left:"Left",ready:"Ready",close:"Close",anvil:"Anvil",worn:"Worn",refused:"It did not work: something has changed, look again."},
 ar:{tabs:["الصناعة","الترقية","التفكيك"],power:"القوة الكلية",now:"فورًا",time:"الوقت",up:"ترقية",take:"استلام",top:"أعلى ترقية",taken:"السندان مشغول",lack:"ينقصك",gives:"ستسترد",apart:"تفكيك",sure:"سيختفي الغرض إلى الأبد.",yes:"نعم، فككه",no:"إلغاء",none:"لا توجد أغراض مناسبة",level:"المستوى المطلوب",full:"الحقيبة ممتلئة",make:"اصنع",gold:"ذهب",left:"المتبقي",ready:"جاهز",close:"إغلاق",anvil:"السندان",worn:"مرتدى",refused:"لم ينجح الأمر: تغيّر شيء ما، انظر مجددًا."},
 zh:{tabs:["制作","强化","分解"],power:"总战力",now:"立即完成",time:"时间",up:"强化",take:"领取",top:"已达强化上限",taken:"铁砧正在使用",lack:"还缺",gives:"将返还",apart:"分解",sure:"该物品会永久消失。",yes:"确认分解",no:"取消",none:"没有符合的物品",level:"需要等级",full:"背包已满",make:"制作",gold:"金币",left:"剩余",ready:"已完成",close:"关闭",anvil:"铁砧",worn:"已装备",refused:"未成功：情况有变化，请再看一次。"},
 fr:{tabs:["Fabrication","Amélioration","Démontage"],power:"Puissance totale",now:"Tout de suite",time:"Temps",up:"Améliorer",take:"Prendre",top:"Amélioration maximale",taken:"L’enclume est occupée",lack:"Il manque",gives:"Tu récupères",apart:"Démonter",sure:"L’objet disparaîtra pour toujours.",yes:"Oui, démonter",no:"Annuler",none:"Aucun objet trouvé",level:"Niveau requis",full:"Sac à dos plein",make:"Fabriquer",gold:"Or",left:"Reste",ready:"C’est prêt",close:"Fermer",anvil:"Enclume",worn:"Porté",refused:"Ça n’a pas marché : quelque chose a changé, regarde encore."}
};
export const FORGE_TABS=Object.freeze(["make","upgrade","break"]);
export const forgeWords=language=>words[language]??words.ru;
const rarities=["common","uncommon","rare","epic","legendary"],stats=["strength","defense","endurance"];
const short=n=>n<100000?String(n):Math.floor(n/1000)+"K";
// Things that may be broken: neither worn, nor locked, nor on the anvil.
export const breakable=snapshot=>snapshot.inventory.items.filter(i=>!i.equipped&&!isLocked(i,snapshot.lair?.locks)&&snapshot.forge?.item!==i.id);
// order(text) sends "action@thing" and answers why the server refused, or nothing.
export function mountForge(doc,{order,craft,redraw}){
 let context=null,root=null,tab="make",rarity=null,dialog=null,open=null,note="",timer=null;
 const el=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const w=()=>forgeWords(context.language),now=()=>context.now(),label=item=>itemName(item.templateId,context.language)+(item.upgrade>0?" +"+item.upgrade:"");
 const span=ms=>duration(Math.max(0,ms),lairWords[context.language]??lairWords.ru);
 function chip(id,text,cls=""){
  const n=el("span","forge-chip "+cls),name=id==="gold"?w().gold:materialName(id,context.language);
  n.title=name;n.append(id==="gold"?el("i","","🪙"):resourceArt(doc,id),el("b","",text));n.setAttribute("role","img");n.setAttribute("aria-label",name+" "+text);
  return n;
 }
 const price=need=>{const row=el("p","forge-price");for(const {id,need:n,have} of need)row.append(chip(id,short(have)+" / "+n,have<n?"forge-short":""));return row;};
 function left(){
  const f=context?.snapshot.forge;if(!f?.item)return null;
  return Math.max(0,f.until-now());
 }
 // Only the numbers of the clock change by themselves; the end redraws the page once.
 function tick(){
  const ms=left();
  if(ms===null||!root?.isConnected&&!dialog){clearInterval(timer);timer=null;return;}
  if(ms===0){clearInterval(timer);timer=null;redraw();return;}
  for(const n of [...(root?.querySelectorAll(".forge-left")??[]),...(dialog?.querySelectorAll(".forge-left")??[])])n.textContent=w().left+": "+span(ms);
 }
 function watch(){if(left()&&!timer)timer=setInterval(tick,1000);}
 async function send(text,after){
  note="";const why=await order(text);
  if(why)note=w().refused;else after?.();
  draw();
 }
 function tile(item,run){
  const n=el("button","inventory-cell bag-tile"),state=stepState(context.snapshot,item);
  n.type="button";n.dataset.rarity=item.rarity;n.dataset.item=item.id;if(glowOf(item.upgrade))n.dataset.glow=glowOf(item.upgrade);n.setAttribute("aria-label",label(item)+(item.equipped?" · "+w().worn:""));
  n.append(itemArtwork(doc,item.templateId,""),el("b","slot-level",String(ITEM_LEVELS[item.rarity])));
  if(item.upgrade>0)n.append(el("b","slot-rank","+"+item.upgrade));
  if(tab==="upgrade"&&state.ready)n.append(el("b","tile-better","⬆"));
  if(item.equipped)n.append(el("b","tile-lock","✓"));
  n.onclick=run;return n;
 }
 function button(act,text,run,on=true){const b=el("button","",text);b.type="button";b.dataset.act=act;b.disabled=context.busy||!on;b.onclick=()=>{if(!b.disabled)run();};return b;}
 function makeTab(body){
  const {snapshot,language,busy}=context,level=snapshot.character.level,full=snapshot.inventory.items.filter(i=>!i.equipped).length>=20;
  rarity??=rarities.findLast(r=>ITEM_LEVELS[r]<=level)??"common";
  const picks=el("div","forge-rarity");
  rarities.forEach((r,i)=>{const b=el("button","",inventoryWords(language)[17+i]);b.type="button";b.dataset.rarity=r;b.setAttribute("aria-pressed",String(r===rarity));b.onclick=()=>{rarity=r;draw();};picks.append(b);});
  const grid=el("div","craft-grid"),early=ITEM_LEVELS[rarity]>level;
  for(const one of ITEM_CATALOG.filter(i=>i.rarity===rarity)){
   const need=Object.entries(recipeOf(one.id)).map(([id,n])=>({id,need:n,have:snapshot.materials[id]??0})),short=need.some(n=>n.have<n.need),on=!early&&!full&&!short;
   const card=el("article","craft-card"+(on?" craft-ready":"")),gives=el("p","craft-bonus"),name=itemName(one.id,language);
   for(const [i,k] of stats.entries())if(one.bonuses[k])gives.append(el("span","sign-"+k,inventoryWords(language)[13+i]+" +"+one.bonuses[k]));
   const b=el("button","",early?w().level+": "+ITEM_LEVELS[rarity]:full?w().full:short?w().lack:w().make);
   b.type="button";b.disabled=busy||!on;b.setAttribute("aria-label",b.textContent+" · "+name);b.onclick=()=>{if(b.disabled)return;b.disabled=true;void craft(one.id);};
   card.append(itemArtwork(doc,one.id,""),el("h3","",name),gives,price(need),b);grid.append(card);
  }
  body.append(picks,grid);
 }
 function anvil(body){
  const f=context.snapshot.forge,item=f.item&&context.snapshot.inventory.items.find(i=>i.id===f.item);
  if(!item)return;
  const box=el("div","forge-anvil"),ms=left(),text=el("div","");
  text.append(el("strong","",w().anvil),el("span","",itemName(item.templateId,context.language)+" +"+(item.upgrade??0)+" → +"+((item.upgrade??0)+1)),el("span","forge-left",ms?w().left+": "+span(ms):w().ready));
  box.append(itemArtwork(doc,item.templateId,""),text);
  if(!ms){const b=button("take",w().take,()=>void send("collect@"+item.id));box.append(b);}
  body.append(box);
 }
 function listTab(body,items,kind){
  if(!items.length){body.append(el("p","forge-none",w().none));return;}
  const grid=el("div","forge-grid");for(const item of items)grid.append(tile(item,()=>show(kind,item.id)));body.append(grid);
 }
 function draw(){
  if(!context)return;
  if(root){
   const at=root.contains(doc.activeElement)?doc.activeElement.dataset.tab:null;
   const {snapshot}=context,stock=el("p","forge-stock");
   for(const id of ["hide","bone","fang","ore","essence","shard"])stock.append(chip(id,short(snapshot.materials[id]??0)));
   const tabs=el("div","army-tabs forge-tabs");
   FORGE_TABS.forEach((id,i)=>{const b=el("button","",w().tabs[i]);b.type="button";b.dataset.tab=id;b.setAttribute("aria-pressed",String(id===tab));b.onclick=()=>{tab=id;draw();};tabs.append(b);});
   const body=el("div","forge-body");
   if(tab==="make")makeTab(body);
   else if(tab==="upgrade"){anvil(body);listTab(body,sortBag(snapshot.inventory.items,"power").sort((a,b)=>b.equipped-a.equipped),"upgrade");}
   else listTab(body,sortBag(breakable(snapshot),"rarity").reverse(),"break");
   root.replaceChildren(tabs,stock,body);
   if(at)root.querySelector(`[data-tab="${at}"]`)?.focus({preventScroll:true});
  }
  drawDialog();watch();
 }
 function drawDialog(){
  if(!dialog)return;
  const {snapshot,language}=context,item=snapshot.inventory.items.find(i=>i.id===open.id);
  if(!item){dialog.close();return;}
  const at=dialog.contains(doc.activeElement)?doc.activeElement.dataset.act:null,shut=button("close","✕",()=>dialog.close());
  shut.disabled=false;shut.className="card-close";shut.setAttribute("aria-label",w().close);
  dialog.dataset.rarity=item.rarity;dialog.setAttribute("aria-label",label(item));
  const parts=[shut,itemArtwork(doc,item.templateId,""),el("h3","card-name",label(item))],actions=el("div","card-actions");
  if(open.kind==="break"){
   const gives=el("p","forge-price");for(const [id,n] of Object.entries(breakOf(item.templateId,item.upgrade??0)))gives.append(chip(id,"+"+n));
   parts.push(el("p","card-kind",w().gives),gives);
   const free=breakable(snapshot).includes(item),dear=rarities.indexOf(item.rarity)>1;
   if(dear&&open.asked){parts.push(el("p","forge-warning",w().sure));actions.append(button("no",w().no,()=>{open.asked=false;draw();}),button("yes",w().yes,()=>void send("break:"+(item.upgrade??0)+"@"+item.id,()=>dialog?.close()),free));}
   else actions.append(button("apart",w().apart,()=>{if(dear){open.asked=true;draw();}else void send("break:"+(item.upgrade??0)+"@"+item.id,()=>dialog?.close());},free));
  }else{
   const state=stepState(snapshot,item),ms=state.own?left():null;
   if(state.top)parts.push(el("p","card-level",w().top));
   else{
    const rows=el("dl","card-numbers"),row=(name,a,b)=>{const n=el("div",""),sum=el("dd","",String(a));if(b!==a)sum.append(" → ",el("b","delta-positive",String(b)));n.append(el("dt","",name),sum);rows.append(n);};
    const base=ITEM_CATALOG.find(i=>i.id===item.templateId).bonuses,mine=itemBonuses(item),more=Object.entries(base).reduce((n,[k,v])=>n+statAt(v,state.step.to)-mine[k],0);
    parts[2].textContent=itemName(item.templateId,language)+" +"+(item.upgrade??0)+" → +"+state.step.to;
    for(const [k,v] of Object.entries(base))row(inventoryWords(language)[13+stats.indexOf(k)],mine[k],statAt(v,state.step.to));
    // Only worn things count in the power of the wolf.
    if(item.equipped){const all=stats.reduce((n,k)=>n+snapshot.inventory.stats[k],0);row(w().power,all,all+more);}
    parts.push(rows);
    if(state.own){
     parts.push(el("p","forge-left",ms?w().left+": "+span(ms):w().ready));
     actions.append(button("take",w().take,()=>void send("collect@"+item.id),ms===0));
    }else{
     const lacks=state.need.filter(n=>n.have<n.need).map(n=>n.id==="gold"?w().gold:materialName(n.id,language));
     parts.push(price(state.need),el("p","card-kind","⏳ "+(state.step.ms?span(state.step.ms):w().now)));
     if(state.taken)parts.push(el("p","forge-warning",w().taken));else if(lacks.length)parts.push(el("p","forge-warning",w().lack+": "+lacks.join(", ")));
     actions.append(button("upgrade",w().up,()=>void send("upgrade:"+(item.upgrade??0)+"@"+item.id),state.ready));
    }
   }
  }
  if(note)parts.push(el("p","forge-warning",note));
  dialog.replaceChildren(...parts,actions);
  if(at)dialog.querySelector(`[data-act="${at}"]`)?.focus({preventScroll:true});
 }
 function show(kind,id){
  if(!context)return;
  open={kind,id,asked:false};note="";
  if(!dialog){
   dialog=el("dialog","sale-confirm item-card forge-card");doc.body.append(dialog);
   const mine=dialog;mine.addEventListener("close",()=>{mine.remove();if(dialog===mine)dialog=null;},{once:true});
   mine.onclick=e=>{if(e.target!==mine)return;const r=mine.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)mine.close();};
   drawDialog();dialog?.showModal();watch();
  }else drawDialog();
 }
 return Object.freeze({
  // The place of the forge on the page is built anew with every answer of the server.
  render(place,next){root=place??root;context=next;draw();},
  open:show,
  close(){clearInterval(timer);timer=null;dialog?.close();context=null;root=null;}
 });
}
