import {renderShop} from "./shop-view.mjs";
// Offline visual preview only: no credentials, network or purchases.
import {catalog} from "./preview-catalog.mjs";
const lang=document.getElementById("lang"),root=document.getElementById("shop");
const words={ru:["Демонстрация — покупки отключены, данные условные","Назад к персонажу"],uk:["Демонстрація — покупки вимкнені, дані умовні","Назад до персонажа"],en:["Preview — purchases disabled, sample data","Back to character"]};
let category="all";
function draw(){
 const language=lang.value,w=words[language]??words.ru;
 document.documentElement.lang=language;document.getElementById("demo").textContent=w[0];document.getElementById("back").textContent=w[1];
 renderShop(root,{catalog,level:25,gold:2500,bagCount:0,language,category,busy:true,onCategory:value=>{category=value;draw();}});
}
lang.addEventListener("change",draw);draw();
