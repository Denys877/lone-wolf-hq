import {renderShop} from "./shop-view.mjs";
// Offline visual preview only: no credentials, network or purchases.
const slots=["helmet","armor","weapon","gloves","shield","boots","amulet","ring","artifact"];
const rarities=["common","uncommon","rare","epic","legendary"];
const catalog=slots.flatMap(slot=>rarities.map((rarity,i)=>({templateId:slot+"_"+rarity,minLevel:[1,10,25,50,100][i],gold:[100,350,1200,4500,18000][i]})));
const lang=document.getElementById("lang"),root=document.getElementById("shop");
const words={ru:["Демонстрация — покупки отключены, данные условные","Назад к персонажу"],uk:["Демонстрація — покупки вимкнені, дані умовні","Назад до персонажа"],en:["Preview — purchases disabled, sample data","Back to character"]};
let category="all";
function draw(){
 const language=lang.value,w=words[language]??words.ru;
 document.documentElement.lang=language;document.getElementById("demo").textContent=w[0];document.getElementById("back").textContent=w[1];
 renderShop(root,{catalog,level:25,gold:2500,bagCount:0,language,category,busy:true,onCategory:value=>{category=value;draw();}});
}
lang.addEventListener("change",draw);draw();
