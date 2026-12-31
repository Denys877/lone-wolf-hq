import {wolfName} from "./map-world.mjs";
import {MARKET,TRADE_IDS,cartOf,netOf,priceRange,roadMs} from "./market-world.mjs";
import {confirmPay,openDialog,serviceWords} from "./services.mjs";
import {duration} from "./lair-view.mjs";
import {materialName} from "./materials.mjs";
import {resourceArt} from "./resource-art.mjs";
// The counter of the outer market in the sheet of its building. Lots, prices and
// limits belong to the server; the page repeats them only to explain a button.
const words={
 ru:{tabs:{buy:"Купить",sell:"Продать",mine:"Сделки"},load:"Загружаем рынок…",offline:"Не удалось загрузить рынок. Повторяю…",home:"Сначала поселись на карте мира.",none:"Пока никто ничего не продаёт.",nothing:"У тебя нет товаров на рынке.",
  cart:"В одном лоте до",road:"в пути",from:"от",yours:"У тебя",buys:"Покупок сегодня",posts:"Выставлено сегодня",lots:"Лотов сейчас",gold:"Не хватает золота",amount:"Количество",price:"Цена",get:"Ты получишь",fee:"рынок берёт",each:"за штуку",shop:"в лавке",
  sell:"Выставить",buy:"Купить",arrives:"Товар приедет через",take:"Забрать",back:"Снять с продажи",left:"продаётся ещё",over:"не продано",sold:"продано",comes:"приедет через",here:"доставлено",paid:"Золото уйдёт сразу.",
  all:"Все",full:"Свободных мест на прилавке нет",day:"На сегодня всё, приходи завтра",
  done:{sell:"Товар выставлен",buy:"Куплено. Обоз уже в пути",goods:"Получено",gold:"Получено за товар"},errors:{lot_gone:"Этого лота уже нет: его купили или сняли.",trade_limit:"На сегодня предел сделок или прилавок занят.",lair_unavailable:"Сейчас это недоступно.",insufficient_gold:"Не хватает золота.",insufficient_materials:"Не хватает товара."}},
 uk:{tabs:{buy:"Купити",sell:"Продати",mine:"Угоди"},load:"Завантажуємо ринок…",offline:"Не вдалося завантажити ринок. Повторюю…",home:"Спершу оселися на мапі світу.",none:"Поки ніхто нічого не продає.",nothing:"У тебе немає товарів на ринку.",
  cart:"В одному лоті до",road:"у дорозі",from:"від",yours:"У тебе",buys:"Покупок сьогодні",posts:"Виставлено сьогодні",lots:"Лотів зараз",gold:"Бракує золота",amount:"Кількість",price:"Ціна",get:"Ти отримаєш",fee:"ринок бере",each:"за штуку",shop:"у крамниці",
  sell:"Виставити",buy:"Купити",arrives:"Товар приїде через",take:"Забрати",back:"Зняти з продажу",left:"продається ще",over:"не продано",sold:"продано",comes:"приїде через",here:"доставлено",paid:"Золото піде одразу.",
  all:"Усі",full:"Вільних місць на прилавку немає",day:"На сьогодні все, приходь завтра",
  done:{sell:"Товар виставлено",buy:"Куплено. Обоз уже в дорозі",goods:"Отримано",gold:"Отримано за товар"},errors:{lot_gone:"Цього лота вже немає: його купили або зняли.",trade_limit:"На сьогодні межа угод або прилавок зайнято.",lair_unavailable:"Зараз це недоступно.",insufficient_gold:"Бракує золота.",insufficient_materials:"Бракує товару."}},
 en:{tabs:{buy:"Buy",sell:"Sell",mine:"Deals"},load:"Loading the market…",offline:"The market did not load. Trying again…",home:"Settle on the world map first.",none:"Nobody sells anything yet.",nothing:"You have no goods on the market.",
  cart:"One lot holds up to",road:"on the road",from:"from",yours:"You have",buys:"Bought today",posts:"Listed today",lots:"Lots now",gold:"Not enough gold",amount:"Amount",price:"Price",get:"You get",fee:"the market takes",each:"each",shop:"in the shop",
  sell:"List",buy:"Buy",arrives:"The goods arrive in",take:"Take",back:"Withdraw",left:"on sale for",over:"not sold",sold:"sold",comes:"arrives in",here:"delivered",paid:"The gold leaves at once.",
  all:"All",full:"No free place on the counter",day:"That is all for today, come back tomorrow",
  done:{sell:"The goods are listed",buy:"Bought. The cart is on its way",goods:"Received",gold:"Received for the goods"},errors:{lot_gone:"This lot is gone: bought or withdrawn.",trade_limit:"The limit of deals for today, or the counter is full.",lair_unavailable:"Not available right now.",insufficient_gold:"Not enough gold.",insufficient_materials:"Not enough goods."}},
 ar:{tabs:{buy:"شراء",sell:"بيع",mine:"الصفقات"},load:"جارٍ تحميل السوق...",offline:"لم يُحمّل السوق. أحاول مجددًا...",home:"اسكن على خريطة العالم أولًا.",none:"لا أحد يبيع شيئًا الآن.",nothing:"ليس لديك بضاعة في السوق.",
  cart:"حتى في العرض الواحد",road:"في الطريق",from:"ابتداءً من",yours:"لديك",buys:"مشتريات اليوم",posts:"عروض اليوم",lots:"العروض الآن",gold:"الذهب لا يكفي",amount:"الكمية",price:"الثمن",get:"ستنال",fee:"يأخذ السوق",each:"للقطعة",shop:"ثمن المتجر",
  sell:"عرض للبيع",buy:"شراء",arrives:"تصل البضاعة بعد",take:"أخذ",back:"سحب",left:"معروضة لمدة",over:"لم تُبع",sold:"بيعت",comes:"الوصول بعد",here:"وصلت",paid:"يُدفع الذهب فورًا.",
  all:"الكل",full:"لا مكان على الطاولة",day:"هذا يكفي لليوم، نكمل غدًا",
  done:{sell:"البضاعة على الطاولة",buy:"تم الشراء. العربة في الطريق",goods:"وصلك",gold:"ثمن البضاعة"},errors:{lot_gone:"لم يعد العرض موجودًا: بيع أو سُحب.",trade_limit:"هذا يكفي لليوم من الصفقات، أو الطاولة ممتلئة.",lair_unavailable:"غير متاح الآن.",insufficient_gold:"الذهب لا يكفي.",insufficient_materials:"البضاعة لا تكفي."}},
 zh:{tabs:{buy:"购买",sell:"出售",mine:"交易"},load:"正在加载集市……",offline:"集市加载失败，正在重试……",home:"请先在世界地图上安家。",none:"现在还没有人卖东西。",nothing:"你在集市上没有货物。",
  cart:"每份最多",road:"运送中",from:"起价",yours:"你有",buys:"今天已买",posts:"今天已上架",lots:"现有货位",gold:"金币不足",amount:"数量",price:"价格",get:"你将得到",fee:"集市收取",each:"每件",shop:"商店价",
  sell:"上架",buy:"购买",arrives:"货物到达还需",take:"领取",back:"撤下",left:"出售时间还剩",over:"未售出",sold:"已售出",comes:"到达还需",here:"已送达",paid:"金币会立刻支付。",
  all:"全部",full:"柜台没有空位",day:"今天就到这里，明天再来",
  done:{sell:"货物已上架",buy:"已购买。货车在路上",goods:"已收到",gold:"卖货收入"},errors:{lot_gone:"这份货没有了：已被买走或撤下。",trade_limit:"今天的交易次数已满，或柜台满了。",lair_unavailable:"现在不可用。",insufficient_gold:"金币不足。",insufficient_materials:"货物不足。"}},
 fr:{tabs:{buy:"Acheter",sell:"Vendre",mine:"Affaires"},load:"Chargement du marché…",offline:"Le marché ne se charge pas. Nouvel essai…",home:"Installe-toi d’abord sur la carte du monde.",none:"Personne ne vend rien pour l’instant.",nothing:"Tu n’as rien au marché.",
  cart:"Un lot contient jusqu’à",road:"en route",from:"de",yours:"Tu as",buys:"Achats aujourd’hui",posts:"Lots mis en vente aujourd’hui",lots:"Lots en cours",gold:"Pas assez d’or",amount:"Quantité",price:"Prix",get:"Tu reçois",fee:"le marché garde",each:"pièce",shop:"à la boutique",
  sell:"Mettre en vente",buy:"Acheter",arrives:"La marchandise arrive dans",take:"Prendre",back:"Retirer",left:"en vente encore",over:"pas vendu",sold:"vendu",comes:"arrive dans",here:"livré",paid:"L’or part aussitôt.",
  all:"Tout",full:"Plus de place au comptoir",day:"C’est tout pour aujourd’hui, reviens demain",
  done:{sell:"La marchandise est en vente",buy:"Acheté. La charrette est en route",goods:"Reçu",gold:"Reçu pour la marchandise"},errors:{lot_gone:"Ce lot n’est plus là : acheté ou retiré.",trade_limit:"Trop d’affaires pour aujourd’hui, ou le comptoir est plein.",lair_unavailable:"Impossible pour l’instant.",insufficient_gold:"Pas assez d’or.",insufficient_materials:"Pas assez de marchandise."}}
};
const wordsFor=language=>words[language]??words.ru;
export const marketError=(error,language)=>wordsFor(language).errors[error]??"";
const views=new WeakMap(),FRESH=20000,sign="\u{a0}💰";
const tradeName=(id,t,language)=>id==="wood"?t.wood:materialName(id,language);
export function marketMessage(r,language,t){
 const w=wordsFor(language);if(!r?.trade)return "";
 return "⚖️ "+w.done[r.trade]+(r.trade==="gold"?": +"+r.gold+sign:": "+tradeName(r.item,t,language)+" ×"+r.n);
}
// How many go into the lot and what they cost together.
function openSale(doc,id,{have,limit,language,t,run}){
 const w=wordsFor(language),s=serviceWords(language),dialog=openDialog(doc,"goods-form"),step=id==="wood"?10:1,max=Math.floor(Math.min(have,limit)/step)*step;
 const el=(tag,text,to=dialog)=>{const n=doc.createElement(tag);if(text)n.textContent=text;to.append(n);return n;};
 let ready=false,share=.5;el("h3",w.sell+": "+tradeName(id,t,language));el("p",w.yours+": "+have);
 const slider=(label,by)=>{
  const row=el("div"),text=el("span","",row),less=el("button","−",row),input=el("input","",row),more=el("button","+",row);row.className="unit-steps";
  // The skin paints the last button of a row as the answer.
  el("i","",row).hidden=true;input.type="range";input.setAttribute("aria-label",label);
  for(const [b,d] of [[less,-1],[more,1]]){b.type="button";b.setAttribute("aria-label",label+" "+(d<0?"−":"+"));b.onclick=()=>{input.value=Number(input.value)+d*by();input.oninput();};}
  return {text,input,less,more};
 };
 const amount=slider(w.amount,()=>step),price=slider(w.price,()=>Math.max(1,Math.round((price.input.max-price.input.min)/20)));
 amount.input.min=amount.input.step=step;amount.input.max=max;amount.input.value=max;
 const sum=el("p");sum.className="pay-sum";
 const no=el("button",s.no),yes=el("button",w.sell);no.type=yes.type="button";no.autofocus=true;yes.dataset.sell=id;
 const show=()=>{
  const n=Number(amount.input.value),cost=Number(price.input.value);
  amount.text.textContent=w.amount+": "+n+" / "+max;price.text.textContent=w.price+": "+cost+sign+" · "+Math.round(cost/n*100)/100+" "+w.each;
  for(const r of [amount,price]){r.less.disabled=Number(r.input.value)<=Number(r.input.min);r.more.disabled=Number(r.input.value)>=Number(r.input.max);}
  sum.textContent=w.get+": "+netOf(cost)+sign+" ("+w.fee+" "+MARKET.fee+"%)";yes.disabled=!ready;
 };
 // Another amount keeps the chosen place between the lowest and the highest price.
 const fit=()=>{const [low,high]=priceRange(id,Number(amount.input.value));price.input.min=low;price.input.max=high;price.input.value=Math.round(low+(high-low)*share);show();};
 amount.input.oninput=fit;
 price.input.oninput=()=>{const low=Number(price.input.min),high=Number(price.input.max);share=high>low?(price.input.value-low)/(high-low):.5;show();};
 no.onclick=()=>dialog.close();
 yes.onclick=()=>{if(yes.disabled)return;yes.disabled=true;dialog.close();run("market-sell:"+id+"."+amount.input.value+":"+price.input.value);};
 setTimeout(()=>{ready=true;show();},500);
 fit();dialog.showModal();
}
export function renderMarket(kit,root,{snapshot,state,now,language,onBuy:act,onMarket:read,onError=()=>{}},redraw){
 const m=snapshot.lair.market,w=wordsFor(language),{t,add}=kit,doc=root.ownerDocument,home=snapshot.lair.map?.home;
 if(!m.level||!read||!act)return;
 const view=views.get(root)??{tab:"buy",item:""};views.set(root,view);
 add("p","🛒 "+w.cart+": "+cartOf(m.level,"ore")+" · "+t.wood+" "+cartOf(m.level,"wood"),"lair-note");
 if(!Number.isInteger(home)){add("p",w.home);return;}
 const load=async()=>{
  if(view.loading)return;view.loading=true;view.asked=Date.now();
  try{view.page=await read();view.failed=false;}catch(e){view.failed=true;if(e?.message==="authentication_required")onError(e);}
  finally{view.loading=false;if(root.isConnected&&root.querySelector(".market"))redraw();}
 };
 const run=async command=>{
  view.why="";let why=null;
  try{why=await act(command);}catch(e){onError(e);}
  view.why=why??"";view.asked=0;redraw();
 };
 if((!view.asked||Date.now()-view.asked>FRESH)&&!doc.hidden&&(doc.body?.dataset.view??"lair")==="lair")void load();
 const box=add("div",undefined,"market"),off=!!(state.busy||state.pending||state.refreshRequired);
 if(view.why)add("p",marketError(view.why,language)||w.errors.lair_unavailable,"trail-event",box).setAttribute("role","status");
 const press=(label,go,to,{key,disabled=false}={})=>{const b=add("button",label,"",to);b.type="button";if(key)b.dataset.key=key;b.disabled=off||disabled;b.onclick=()=>{if(!b.disabled)go(b);};return b;};
 const p=view.page,waiting=p?p.mine.filter(l=>l.sold||l.until<=now).length+p.coming.filter(l=>l.arrives<=now).length:m.due;
 const tabs=add("div",undefined,"army-tabs",box);
 for(const id of ["buy","sell","mine"]){const b=press(w.tabs[id]+(id==="mine"&&waiting?" · "+waiting:""),()=>{view.tab=id;redraw();},tabs,{key:"market:"+id});b.disabled=false;b.setAttribute("aria-pressed",String(view.tab===id));}
 if(view.failed)add("p",w.offline,"",box);
 if(!p){if(!view.failed)add("p",w.load,"",box);return;}
 const row=(id,title,more)=>{const r=add("article",undefined,"market-row",box);r.append(resourceArt(doc,id));const text=add("div",undefined,"",r);add("b",title,"",text);for(const line of more)add("span",line,"",text);return r;};
 const called=l=>tradeName(l.item,t,language)+" ×"+l.n;
 if(view.tab==="buy"){
  const spent=p.buys>=MARKET.buys;
  add("p",w.buys+": "+p.buys+" / "+MARKET.buys+(spent?". "+w.day+".":""),"lair-note",box);
  const kinds=TRADE_IDS.filter(id=>p.lots.some(l=>l.item===id));
  if(!kinds.includes(view.item))view.item="";
  if(kinds.length>1){const chips=add("div",undefined,"market-kinds",box);for(const id of ["",...kinds]){const b=press(id?tradeName(id,t,language):w.all,()=>{view.item=id;redraw();},chips,{key:"kind:"+id});b.disabled=false;b.setAttribute("aria-pressed",String(view.item===id));}}
  const lots=p.lots.filter(l=>l.until>now&&(!view.item||l.item===view.item)).sort((a,b)=>a.price/a.n-b.price/b.n||a.id-b.id);
  if(!lots.length)add("p",w.none,"",box);
  for(const l of lots){
   const road=duration(roadMs(l.home,home),t),poor=snapshot.wallet.gold<l.price;
   const r=row(l.item,called(l),[l.price+sign,w.from+" "+wolfName(l.name)+" · "+w.road+" "+road]);
   press(poor?w.gold:w.buy,()=>confirmPay(doc,{title:called(l),lines:[w.price+": "+l.price+sign+" · "+w.yours+": "+snapshot.wallet.gold+sign,w.arrives+" "+road,w.paid],price:0,crystals:0,language,freeAction:w.buy+" · "+l.price+sign,run:()=>void run("market-buy:"+l.id+":"+l.price)}),r,{key:"lot:"+l.id,disabled:poor||spent});
  }
 }else if(view.tab==="sell"){
  const room=MARKET.lots[m.level-1],open=p.mine.filter(l=>!l.sold).length,why=p.posts>=MARKET.posts?w.day:open>=room?w.full:"";
  add("p",w.lots+": "+open+" / "+room+" · "+w.posts+": "+p.posts+" / "+MARKET.posts+(why?". "+why+".":""),"lair-note",box);
  for(const id of TRADE_IDS){
   const have=id==="wood"?kit.wood:snapshot.materials[id]??0,least=id==="wood"?10:1,[low,high]=priceRange(id,least);
   const r=row(id,tradeName(id,t,language),[w.yours+": "+have,low+"–"+high+sign+(least>1?" ×"+least:"")]);
   press(w.sell,()=>openSale(doc,id,{have,limit:cartOf(m.level,id),language,t,run:c=>void run(c)}),r,{key:"sell:"+id,disabled:!!why||have<least});
  }
 }else{
  if(!p.mine.length&&!p.coming.length)add("p",w.nothing,"",box);
  for(const l of p.coming){
   const left=l.arrives-now,r=row(l.item,"🛒 "+called(l),[w.from+" "+wolfName(l.name),left>0?w.comes+" "+duration(left,t):"✓ "+w.here]);
   if(left<=0)press(w.take,()=>void run("market-take:"+l.id),r,{key:"take:"+l.id}).className="market-take";
   else{const bar=add("progress",undefined,"",r);bar.max=Math.max(1,l.arrives-l.start);bar.value=Math.max(0,now-l.start);bar.setAttribute("aria-hidden","true");}
  }
  for(const l of p.mine){
   const left=l.until-now,r=row(l.item,called(l),[l.price+sign,l.sold?"✓ "+w.sold:left>0?w.left+" "+duration(left,t):w.over]);
   const b=press(l.sold?w.take+" "+l.net+sign:left>0?w.back:w.take,()=>void run("market-take:"+l.id),r,{key:"take:"+l.id});if(l.sold||left<=0)b.className="market-take";
  }
 }
}
