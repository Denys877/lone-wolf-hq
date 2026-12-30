import {PITS} from "./camp-pits.mjs";
import {sectionDisclosure} from "./inventory-view.mjs";
// Shop, decor, fire pits. The server keeps the prices and what is bought.
const words={
 ru:{decor:"Декор",title:"Кострища",about:"Меняют только вид костра. Купленное остаётся навсегда, менять можно бесплатно.",have:"Кристаллы",free:"Бесплатно",buy:"Купить",set:"Установить",on:"Установлено",lack:"Не хватает кристаллов",ask:"Купить навсегда?",no:"Отмена",bought:"Куплено. Теперь можно установить.",done:"Установлено. Загляни к костру.",names:{common:"Обычное кострище",elders:"Кострище предков",moon:"Лунное кострище"},texts:{common:"Простые камни и сухие поленья.",elders:"Толстые поленья с волчьими рунами.",moon:"Каменные волчьи головы, тёмное серебро и лунные кристаллы."}},
 uk:{decor:"Декор",title:"Вогнища",about:"Змінюють лише вигляд багаття. Куплене лишається назавжди, змінювати можна безкоштовно.",have:"Кристали",free:"Безкоштовно",buy:"Купити",set:"Встановити",on:"Встановлено",lack:"Бракує кристалів",ask:"Купити назавжди?",no:"Скасувати",bought:"Куплено. Тепер можна встановити.",done:"Встановлено. Зазирни до багаття.",names:{common:"Звичайне вогнище",elders:"Вогнище предків",moon:"Місячне вогнище"},texts:{common:"Прості камені та сухі поліна.",elders:"Товсті поліна з вовчими рунами.",moon:"Кам’яні вовчі голови, темне срібло та місячні кристали."}},
 en:{decor:"Decor",title:"Fire pits",about:"They only change how the fire looks. What you buy is yours for ever, and swapping is free.",have:"Crystals",free:"Free",buy:"Buy",set:"Place",on:"Placed",lack:"Not enough crystals",ask:"Buy it for ever?",no:"Cancel",bought:"Bought. Now you can place it.",done:"Placed. Take a look at the fire.",names:{common:"Common fire pit",elders:"Pit of the ancestors",moon:"Moon fire pit"},texts:{common:"Plain stones and dry logs.",elders:"Thick logs carved with wolf runes.",moon:"Stone wolf heads, dark silver and moon crystals."}},
 ar:{decor:"الزينة",title:"مواقد النار",about:"تغيّر شكل النار فقط. الموقد المشترى لك إلى الأبد، والتبديل مجاني.",have:"بلورات",free:"مجاني",buy:"شراء",set:"وضع",on:"موضوع",lack:"البلورات لا تكفي",ask:"شراء إلى الأبد؟",no:"إلغاء",bought:"تم الشراء. يمكنك وضعه الآن.",done:"وُضع. ألقِ نظرة على النار.",names:{common:"موقد عادي",elders:"موقد الأسلاف",moon:"موقد القمر"},texts:{common:"حجارة بسيطة وحطب جاف.",elders:"جذوع سميكة عليها رموز الذئاب.",moon:"رؤوس ذئاب من حجر وفضة داكنة وبلورات القمر."}},
 zh:{decor:"装饰",title:"火坑",about:"它们只改变火堆的模样。买下就永远归你，更换免费。",have:"水晶",free:"免费",buy:"购买",set:"摆放",on:"已摆放",lack:"水晶不足",ask:"永久购买？",no:"取消",bought:"已购买。现在可以摆放了。",done:"已摆放。去看看火堆吧。",names:{common:"普通火坑",elders:"祖先火坑",moon:"月之火坑"},texts:{common:"普通的石头和干木柴。",elders:"刻着狼符文的粗木。",moon:"石雕狼头、暗银和月之水晶。"}},
 fr:{decor:"Décor",title:"Foyers",about:"Ils changent seulement l’allure du feu. Ce que tu achètes est à toi pour toujours, et changer est gratuit.",have:"Cristaux",free:"Gratuit",buy:"Acheter",set:"Installer",on:"Installé",lack:"Pas assez de cristaux",ask:"L’acheter pour toujours ?",no:"Annuler",bought:"Acheté. Tu peux maintenant l’installer.",done:"Installé. Va voir le feu.",names:{common:"Foyer simple",elders:"Foyer des ancêtres",moon:"Foyer lunaire"},texts:{common:"De simples pierres et des bûches sèches.",elders:"D’épaisses bûches gravées de runes de loup.",moon:"Des têtes de loup en pierre, de l’argent sombre et des cristaux de lune."}}
};
export const pitWords=language=>words[language]??words.ru;
export function renderPits(root,{view,crystals,result=null,busy=false,language="ru",act}){
 if(!view)return;
 const t=pitWords(language),doc=root.ownerDocument,body=sectionDisclosure(root,"decor",t.decor);
 const el=(tag,cls,text,to)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;to.append(n);return n;};
 el("h3","shop-title",t.title,body);el("p","",t.about,body);el("p","shop-balance",t.have+": "+crystals+" 💎",body);
 if(result?.pit)el("p","sale-notice",t.names[result.id]+". "+t[result.pit==="set"?"done":"bought"],body).setAttribute("role","status");
 const grid=el("div","shop-grid",null,body);
 for(const [id,{crystals:price}] of Object.entries(PITS)){
  const card=el("article","shop-item",null,grid),art=el("div","item-artwork",null,card),img=el("img","",null,art),own=view.own.includes(id),on=view.on===id;
  img.alt="";img.loading="lazy";img.src=new URL("./assets/scenes/pit/"+id+"-shop.webp",import.meta.url).href;
  el("h3","shop-name",t.names[id],card);el("p","shop-description",t.texts[id],card);
  if(!own||!price)el("p","shop-price",price?price+" 💎":t.free,card);
  const b=el("button","shop-buy",on?"✓ "+t.on:own?t.set:crystals<price?t.lack:t.buy+" · "+price+" 💎",card);
  b.type="button";b.dataset.pit=id;b.disabled=busy||on||!own&&crystals<price;
  b.onclick=()=>{if(b.disabled)return;if(own){b.disabled=true;act("wild:pit:s"+id);}else confirm(id,price,b);};
 }
 function confirm(id,price,from){
  const dialog=el("dialog","sale-confirm",null,doc.body);
  el("p","",t.names[id]+" · "+price+" 💎",dialog);el("p","",t.ask,dialog);
  const no=el("button","",t.no,dialog),yes=el("button","",t.buy+" · "+price+" 💎",dialog);no.type=yes.type="button";
  dialog.addEventListener("close",()=>dialog.remove(),{once:true});
  no.onclick=()=>dialog.close();
  yes.onclick=()=>{if(yes.disabled)return;yes.disabled=true;dialog.close();if(!from.isConnected||from.disabled)return;from.disabled=true;act("wild:pit:b"+id);};
  dialog.showModal();
 }
}
