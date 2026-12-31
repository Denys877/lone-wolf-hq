// The rules of the forge, one copy for the server and for the screen.
// Upgrades never fail: the price is known before, the result is always given.
import {ALL_RARITIES,kindOf} from "./set-world.mjs";
const RARE=ALL_RARITIES,PRICE=[100,350,1200,4500,18000,18000],TOP=[5,5,10,15,15,15],SHARDS=[1,2,5,12,30,30],HOUR=3600000;
const BASE={helmet:{hide:3,bone:2},armor:{hide:5,bone:2},weapon:{bone:4,hide:1},gloves:{hide:3,bone:1},shield:{hide:4,bone:3},boots:{hide:4,bone:1},amulet:{bone:3,fang:2},ring:{bone:2,fang:2},artifact:{bone:5,fang:3}};
// Essence joins the price after this step.
export const DEEP=10;
// The first steps are made at once; every later one takes the anvil for hours.
export const QUICK=5,HIGHEST=15;
const part=id=>{const kind=kindOf(id);if(!kind)throw Error("upgrade_unavailable");return {slot:kind.slot,k:RARE.indexOf(kind.rarity),set:kind.set};};
// A piece of a set takes several recipes of its rarity and lies on the anvil; a mythic
// one is made from the same piece of a legendary set, and keeps its upgrades.
const TIMES=[0,0,2,3,4],HOURS=[0,0,1,4,12,24];
export const MYTHIC=Object.freeze({rank:DEEP,cost:Object.freeze({essence:20,trophy:10,shard:60})});
export const TOPS=Object.freeze(Object.fromEntries(RARE.map((r,i)=>[r,TOP[i]])));
// Three steps of light: from +5, +10 and +15.
export const glowOf=rank=>rank>=15?3:rank>=DEEP?2:rank>=QUICK?1:0;
// A thing is sold for a quarter of the price of its rarity.
export const saleOf=id=>PRICE[part(id).k]/4;
export const topOf=id=>TOP[part(id).k];
// One number of a thing at a rank: a fifth of it for each quick step, then four parts of a hundred.
export const statAt=(v,rank)=>v+Math.min(rank,QUICK)*Math.max(1,Math.floor(v/5))+Math.ceil(Math.max(0,rank-QUICK)*v/25);
export function stepOf(id,rank){
 const {k}=part(id);
 if(!Number.isInteger(rank)||rank<0||rank>=TOP[k])throw Error("upgrade_unavailable");
 const n=rank+1,late=n-QUICK,deep=n-DEEP;
 if(late<=0)return {to:n,gold:Math.ceil(PRICE[k]*n/2),materials:{},ms:0};
 return {to:n,gold:PRICE[k]/10,materials:{ore:late*(k+1),...(deep>0?{essence:deep*(k-2)}:{})},ms:late*HOUR/(k===2?2:1)};
}
export function recipeOf(id){
 const {slot,k,set}=part(id);
 if(k===5)return {...MYTHIC.cost};
 const cost=Object.fromEntries(Object.entries(BASE[slot]).map(([m,n])=>[m,n*(k+1)]));
 if(k>=1)cost.ore=k*3;
 if(k>=3)cost.essence=k-2;
 if(set)for(const m of Object.keys(cost))cost[m]*=TIMES[k];
 return cost;
}
export const makeTime=id=>{const {k,set}=part(id);return set?HOURS[k]*HOUR:0;};
// The thing a mythic piece is made from: spare, of a legendary set, for the same place, upgraded far enough.
export const servesMythic=(item,id)=>{const old=kindOf(item?.templateId),next=kindOf(id);return next?.rarity==="mythic"&&old?.set!==undefined&&old.rarity==="legendary"&&old.slot===next.slot&&item.upgrade>=MYTHIC.rank&&!item.equipped;};
export const NO_ITEM="00000000-0000-0000-0000-000000000000";
// What a broken thing gives back: half of its recipe, half of the ore and essence
// of its long upgrades, and shards by its rarity. Gold never comes back.
export function breakOf(id,rank=0){
 const {k}=part(id),{shard:_,...spent}=recipeOf(id);
 if(!Number.isInteger(rank)||rank<0||rank>TOP[k])throw Error("upgrade_unavailable");
 for(let r=QUICK;r<rank;r++)for(const [m,n] of Object.entries(stepOf(id,r).materials))spent[m]=(spent[m]??0)+n;
 return {...Object.fromEntries(Object.entries(spent).map(([m,n])=>[m,Math.floor(n/2)]).filter(([,n])=>n)),shard:SHARDS[k]};
}
// A squad feels the gear in full up to a limit, then a third of it, and never more than the cap.
export const GEAR_LIMIT=Object.freeze({full:360,cap:440});
export const armyShare=n=>Math.min(GEAR_LIMIT.cap,n<=GEAR_LIMIT.full?n:GEAR_LIMIT.full+Math.floor((n-GEAR_LIMIT.full)/3));
export const armyGear=b=>Object.fromEntries(["strength","defense","endurance"].map(k=>[k,armyShare(b?.[k]??0)]));
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const plain=x=>x!==null&&typeof x==="object"&&!Array.isArray(x),int=n=>Number.isSafeInteger(n)&&n>=0;
// The anvil in the snapshot: empty, or one thing and the moment it is ready.
// make: it is being made, not upgraded. sets: the server can make pieces of sets.
export const isAnvil=a=>plain(a)&&Object.keys(a).every(k=>["item","until","make","sets"].includes(k))&&[a.make,a.sets].every(v=>v===undefined||v===true)
 &&(a.item===undefined?a.until===undefined&&a.make===undefined:uuid.test(a.item)&&int(a.until)&&a.until>0);
export const isForgeReceipt=(r,args)=>plain(r)&&r.itemId===args.itemId&&r.action===args.action&&int(r.upgrade)&&r.upgrade<=HIGHEST&&int(r.until)&&int(r.goldPaid)&&plain(r.materials)&&Object.entries(r.materials).every(([k,n])=>/^[a-z]{3,20}$/.test(k)&&Number.isSafeInteger(n)&&n!==0);
// What stands between a thing and its next step, for the screen; the server checks everything again.
export function stepState(snapshot,item){
 const top=topOf(item.templateId),rank=item.upgrade??0,own=snapshot.forge?.item===item.id;
 if(own&&snapshot.forge.make)return {own,ready:false};
 if(rank>=top)return {top:true};
 const step=stepOf(item.templateId,rank),taken=step.ms>0&&!!snapshot.forge?.item;
 const need=[["gold",step.gold,snapshot.wallet.gold],...Object.entries(step.materials).map(([k,n])=>[k,n,snapshot.materials[k]??0])].map(([id,need,have])=>({id,need,have}));
 return {step,own,taken,need,ready:!own&&!taken&&need.every(n=>n.have>=n.need)};
}
