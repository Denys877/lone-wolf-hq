// The outer market, the same numbers for the server and the page.
import {isCell} from "./map-world.mjs";
const MIN=60000,HOUR=60*MIN;
// What a resource costs in the shop, in gold: 1 crystal is a hundred gold (see prices.mjs).
export const WORTH=Object.freeze({wood:1,hide:50,bone:50,fang:100,ore:100,meat:20,claw:200});
export const TRADE_IDS=Object.freeze(Object.keys(WORTH));
// lots: how many lie on the counter at once; cart: how much fits into one of them. Index 0 is level one.
export const MARKET=Object.freeze({lots:Object.freeze([1,2,3,4,6]),cart:Object.freeze([10,20,30,40,60]),low:25,high:75,fee:10,keep:24*HOUR,posts:10,buys:5,load:0,road:0});
// Wood is cheap and travels in bundles of ten.
export const cartOf=(level,item)=>(MARKET.cart[level-1]??0)*(item==="wood"?10:1);
export const priceRange=(item,n)=>[Math.max(1,Math.ceil(WORTH[item]*n*MARKET.low/100)),Math.max(1,Math.floor(WORTH[item]*n*MARKET.high/100))];
export const netOf=price=>Math.floor(price*(100-MARKET.fee)/100);
// A new purchase is delivered inside the same transaction, regardless of distance.
export const roadMs=()=>0;
// "market-sell:ITEM.N:GOLD" | "market-buy:LOT:GOLD" | "market-take:LOT" (goods that came or came back, gold of a sold lot)
export function parseMarket(command){
 const [,action,rest]=/^market-(sell|buy|take):(.+)$/.exec(command)??[];
 if(action==="sell"){
  const [,item,n,price]=/^([a-z]+)\.([1-9]\d{0,3}):([1-9]\d{0,5})$/.exec(rest)??[];
  if(!Object.hasOwn(WORTH,item??""))return null;
  const [low,high]=priceRange(item,Number(n));
  return Number(price)>=low&&Number(price)<=high?{action,item,n:Number(n),price:Number(price)}:null;
 }
 const [,lot,price]=/^([1-9]\d{0,14})(?::([1-9]\d{0,5}))?$/.exec(rest??"")??[];
 return !lot||(action==="buy")!==(price!==undefined)?null:{action,lot:Number(lot),...(price?{price:Number(price)}:{})};
}
const int=n=>Number.isSafeInteger(n)&&n>=0,plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const goods=l=>plain(l)&&int(l.id)&&l.id>0&&TRADE_IDS.includes(l.item)&&int(l.n)&&l.n>0&&int(l.price)&&l.price>0;
// What /v1/market/read may answer; anything else is refused before it is drawn.
export const isMarketPage=p=>plain(p)&&[p.now,p.posts,p.buys].every(int)&&[p.lots,p.mine,p.coming].every(Array.isArray)&&
 p.lots.every(l=>goods(l)&&isCell(l.home)&&int(l.until)&&typeof l.name==="string")&&
 p.mine.every(l=>goods(l)&&int(l.net)&&int(l.until)&&typeof l.sold==="boolean")&&
 p.coming.every(l=>goods(l)&&int(l.start)&&int(l.arrives)&&typeof l.name==="string");
