import {CHEST,WEEK} from "../../../release/clan-empire-preview/dust-world.mjs";
import {addDust,addHaste} from "./dust.mjs";
// Gifts for coming often, kept inside the lair state: {at: when the last chest
// was opened, d and n: the day and how many that day, w: the day of the last week gift}.
const DAY=86400000,whole=n=>Number.isSafeInteger(n)&&n>=0;
export const today=now=>Math.floor(now/DAY);
const none={at:0,d:0,n:0,w:0};
export function cleanGifts(g){if(g!==undefined&&(g===null||typeof g!=="object"||![g.at,g.d,g.n,g.w].every(whole)))throw Error("invalid_lair_state");}
const opened=(g,now)=>g.d===today(now)?g.n:0;
const nextChest=(g,now)=>Math.max(g.at?g.at+CHEST.ms:0,opened(g,now)>=CHEST.day?(today(now)+1)*DAY:0);
// Weight and what is inside; plain things grow with the den.
const PLAIN=[[20,{wood:50}],[14,{gold:30}],[14,{materials:{hide:3}}],[14,{materials:{bone:3}}],[12,{materials:{ore:2}}],[12,{dust:{q:1}}],[6,{dust:{h:1}}],[3,{haste:"horn"}],[3,{haste:"feather"}],[2,{haste:"rain"}]];
const BEST=[[35,{dust:{h:2}}],[20,{haste:"horn"}],[20,{haste:"feather"}],[15,{materials:{ore:4}}],[10,{materials:{essence:1}}]];
export function draw(list,random){
 let left=random()*list.reduce((n,[w])=>n+w,0);
 for(const [w,gift] of list)if((left-=w)<0)return gift;
 return list.at(-1)[1];
}
const richer=(gift,den)=>{const k=1+Math.floor(den/3);return {...gift,...(gift.gold?{gold:gift.gold*k}:{}),...(gift.wood?{wood:gift.wood*k}:{}),...(gift.materials&&!gift.materials.essence?{materials:Object.fromEntries(Object.entries(gift.materials).map(([id,n])=>[id,n*k]))}:{})};};
// at names the chest that was opened before, so a doubled press opens one.
export function openChest(s,at,now,random){
 const g=s.gifts??none,n=opened(g,now);if(g.at!==at||nextChest(g,now)>now)return null;
 const gifts=[richer(draw(PLAIN,random),s.levels.den),...(n+1===CHEST.day?[richer(draw(BEST,random),s.levels.den)]:[])];
 return {state:{...s,gifts:{...g,at:now,d:today(now),n:n+1}},gifts};
}
// step comes from the check-in of this day, never from the page.
export function weekGift(s,day,step,level,now){
 const g=s.gifts??none;if(day!==today(now)||g.w===day||!WEEK[step-1])return null;
 return {state:{...s,gifts:{...g,w:day}},gifts:[{...WEEK[step-1],gold:level*step}]};
}
// Everything that lives in the lair; gold and materials are left to the caller.
export function stow(s,gifts){
 for(const g of gifts){if(g.dust)s=addDust(s,g.dust);if(g.haste)s=addHaste(s,g.haste);if(g.wood)s={...s,wood:s.wood+g.wood};}
 return s;
}
export const giftsView=(s,now)=>{const g=s.gifts??none;return {at:g.at,next:nextChest(g,now),n:opened(g,now),week:g.w===today(now)};};
