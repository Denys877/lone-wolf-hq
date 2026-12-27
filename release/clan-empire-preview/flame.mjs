// What the camp fire offers once a UTC day: a tale, a wish and a blessing of the
// moon flame. Shared by the server and the page. Whether the fire burns or only
// glows is a look (camp-hearth.mjs) and never matters here.
const DAY=86400000;
export const PICKS=Object.freeze(["a","b","c"]);
// What each choice of a tale brings, in the order of the buttons in flame-text.mjs.
export const TALES=Object.freeze([
 [{gold:15},{xp:20},{hide:1}],
 [{fang:1},{meat:2},{claw:2}],
 [{gold:15},{xp:20},{ore:1}],
 [{xp:20},{meat:2},{bone:1}],
 [{ore:1},{gold:15},{xp:20}],
 [{bone:1},{hide:1},{claw:2}],
 [{meat:2},{gold:15},{xp:20}],
 [{ore:1},{fang:1},{xp:20}],
 [{meat:2},{bone:1},{gold:15}],
 [{fang:1},{xp:20},{hide:1}],
 [{gold:15},{xp:20},{ore:1}],
 [{hide:1},{claw:2},{xp:20}],
 [{claw:2},{gold:15},{bone:1}],
 [{xp:20},{gold:15},{fang:1}]
].map(list=>Object.freeze(list.map(Object.freeze))));
// The common materials take turns, so the third wish differs from day to day.
export const COMMON=Object.freeze(["hide","bone","meat","claw"]);
export const WISH=Object.freeze({gold:15,xp:20,material:1});
// Percent and time of a blessing. It helps Wild hunt victories and nothing else.
export const BLESS=Object.freeze({percent:10,ms:7200000,ids:Object.freeze(["gold","xp","material"])});
// Food: one pot over the fire, three dishes a day, and a finished dish keeps.
// It costs game, not crystals, and gives less energy than a potion at a time.
export const DISHES=Object.freeze({
 roast:Object.freeze({meat:4,gold:0,ms:600000,energy:10}),
 stew:Object.freeze({meat:4,gold:25,ms:1800000,energy:20}),
 baked:Object.freeze({meat:8,gold:0,ms:7200000,energy:30})
});
export const KITCHEN=Object.freeze({day:3,shelf:6});
const today=now=>Math.floor(now/DAY),fresh=(part,now)=>!part||today(now)>part.day;
export function wishes(now){const id=COMMON[today(now)%COMMON.length];return {gold:{gold:WISH.gold},xp:{xp:WISH.xp},[id]:{[id]:WISH.material}};}
export const blessing=(saved,now)=>saved?.moon&&now<saved.moon.until?{id:saved.moon.id,until:saved.moon.until}:null;
// saved: {tale:{n: tales told, day}, wish:{day}, moon:{day,id,until}}. After the
// last tale the fire begins again, so another choice can be tried.
// {cook:{day,n}, pot:{id,ready}, food:{roast:2}} are the kitchen.
const shelf=food=>Object.values(food??{}).reduce((a,n)=>a+n,0);
export function foodView(saved,now){
 const left=KITCHEN.day-(fresh(saved?.cook,now)?0:saved.cook.n);
 return {left,pot:saved?.pot??null,stock:saved?.food??{},full:shelf(saved?.food)>=KITCHEN.shelf};
}
function kitchen(saved,arg,now){
 const {left,pot,stock,full}=foodView(saved,now),day=today(now),id=arg.slice(1);
 if(arg==="take"){
  if(!pot||now<pot.ready)return null;
  return {gift:{},result:{flame:"take",dish:pot.id},saved:{...saved,pot:null,food:{...stock,[pot.id]:(stock[pot.id]??0)+1}}};
 }
 if(!Object.hasOwn(DISHES,id))return null;
 const dish=DISHES[id];
 if(arg[0]==="c"){
  if(pot||full||left<1)return null;
  const ready=now+dish.ms;
  return {gift:{},cost:{meat:dish.meat,gold:dish.gold},result:{flame:"cook",dish:id,ready},saved:{...saved,cook:{day,n:KITCHEN.day-left+1},pot:{id,ready}}};
 }
 if(!stock[id])return null;
 const {[id]:had,...rest}=stock;
 return {gift:{},energy:dish.energy,result:{flame:"eat",dish:id},saved:{...saved,food:had>1?{...rest,[id]:had-1}:rest}};
}
export function flameView(saved,now){
 const bless=blessing(saved,now);
 return {tale:fresh(saved?.tale,now)?(saved?.tale?.n??0)%TALES.length+1:null,wish:fresh(saved?.wish,now)?Object.keys(wishes(now))[2]:null,moon:!bless&&fresh(saved?.moon,now),bless,food:foodView(saved,now),next:(today(now)+1)*DAY};
}
// arg: t3b = tale 3, second choice; wgold = a wish; mxp = a blessing;
// cstew = cook, take = from the fire, estew = eat. The number
// and the material are part of the request, so midnight never swaps the choice.
export function flameChoice(saved,arg,now){
 const view=flameView(saved,now),day=today(now),[,number,pick]=/^t([1-9]\d?)([abc])$/.exec(arg)??[],id=arg.slice(1);
 if(pick){
  if(view.tale!==Number(number))return null;
  const gift=TALES[view.tale-1][PICKS.indexOf(pick)];
  return {gift,result:{flame:"tale",tale:view.tale,pick,gift},saved:{...saved,tale:{n:(saved?.tale?.n??0)+1,day}}};
 }
 if(arg==="take"||arg[0]==="c"||arg[0]==="e")return kitchen(saved,arg,now);
 if(arg[0]==="w"){
  const list=wishes(now);
  if(!view.wish||!Object.hasOwn(list,id))return null;
  return {gift:list[id],result:{flame:"wish",gift:list[id]},saved:{...saved,wish:{day}}};
 }
 if(arg[0]!=="m"||!view.moon||!BLESS.ids.includes(id))return null;
 const bless={id,until:now+BLESS.ms};
 return {gift:{},result:{flame:"moon",bless},saved:{...saved,moon:{day,...bless}}};
}
// What a blessing adds to a victory: {gold,xp,materials} and add, which tells the player.
export function flameGift(bless,{gold,xp,materials},random){
 const share=n=>n>0?Math.max(1,Math.round(n*BLESS.percent/100)):0,add={};
 if(bless?.id==="gold"&&share(gold))add.gold=share(gold);
 if(bless?.id==="xp"&&share(xp))add.xp=share(xp);
 if(bless?.id==="material")for(const id of COMMON)for(let i=0;i<(materials[id]??0);i++)if(random()<BLESS.percent/100)add[id]=(add[id]??0)+1;
 const {gold:g=0,xp:x=0,...more}=add,all={...materials};
 for(const id in more)all[id]+=more[id];
 return {gold:gold+g,xp:xp+x,materials:all,add:Object.keys(add).length?add:null};
}
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v),count=n=>Number.isSafeInteger(n)&&n>=0;
const GIFT=["gold","xp","hide","bone","fang","ore","meat","claw"];
export const isFlameGift=(g,max=1)=>plain(g)&&Object.keys(g).length>=1&&Object.keys(g).length<=max&&Object.entries(g).every(([id,n])=>GIFT.includes(id)&&count(n)&&n>0);
const isBless=b=>plain(b)&&BLESS.ids.includes(b.id)&&count(b.until);
const isTale=n=>count(n)&&n>=1&&n<=TALES.length;
const isDish=id=>typeof id==="string"&&Object.hasOwn(DISHES,id);
const isFood=f=>plain(f)&&count(f.left)&&f.left<=KITCHEN.day&&typeof f.full==="boolean"&&(f.pot===null||plain(f.pot)&&isDish(f.pot.id)&&count(f.pot.ready))&&plain(f.stock)&&Object.entries(f.stock).every(([id,n])=>isDish(id)&&count(n)&&n>0);
export const isFlameView=v=>plain(v)&&(v.tale===null||isTale(v.tale))&&(v.wish===null||COMMON.includes(v.wish))&&typeof v.moon==="boolean"&&(v.bless===null||isBless(v.bless))&&(v.food===undefined||isFood(v.food))&&count(v.next);
export const isFlameResult=r=>r.flame==="tale"?isTale(r.tale)&&PICKS.includes(r.pick)&&isFlameGift(r.gift):r.flame==="wish"?isFlameGift(r.gift):r.flame==="moon"?isBless(r.bless):
 ["cook","take","eat"].includes(r.flame)&&isDish(r.dish)&&(r.flame!=="cook"||count(r.ready))&&(r.flame!=="eat"||count(r.energy)&&r.energy>0);
