// Rewards for invited wolves, shared by the server and the screen.
import {isPlayerKey} from "./players-world.mjs";
const loot=(gold,wood=0,materials={})=>Object.freeze({gold,wood,materials:Object.freeze(materials)});
export const REWARDS=Object.freeze({5:loot(150,100),15:loot(300,0,{ore:3})});
export const GIFTS=Object.freeze({1:loot(100),5:loot(100)});
export const LIMIT=Object.freeze({day:3,total:30,leader:5});
// A wolf brought by a friend, or by a friend of a friend, pays once at level 5.
export const CIRCLE=Object.freeze({gold:50,level:5,day:10,total:100});
export const circlePay=n=>loot(CIRCLE.gold*n);
export const isCirclePay=v=>record(v)&&Number.isSafeInteger(v.gold/CIRCLE.gold)&&v.gold>0&&v.gold<=CIRCLE.gold*CIRCLE.day&&samePay(v,loot(v.gold));
export const circleDue=p=>p.circles?Math.max(0,Math.min(p.circles.ready,CIRCLE.day-p.circles.today,CIRCLE.total-p.circles.total)):0;
// "pack-circles" takes all of that at once. "pack-gift:LEVEL" is the own gift of an invited wolf, "pack-reward:KEY:LEVEL" the inviter's.
export function parsePack(command){
 const [,key,level]=/^pack-reward:([0-9a-f]{32}):(5|15)$/.exec(command)??[];
 if(key)return {key,level:Number(level),loot:REWARDS[level]};
 const own=/^pack-gift:(1|5)$/.exec(command)?.[1];
 return own?{key:null,level:Number(own),loot:GIFTS[own]}:null;
}
// Personal link: the invite code of the game and, after it, the inviter.
export const inviterOf=start=>/^[A-Za-z0-9_-]{16}-([0-9a-f]{32})$/.exec(start??"")?.[1]??null;
const count=n=>Number.isSafeInteger(n)&&n>=0,record=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const name=v=>typeof v==="string"&&v.length>0&&v.length<=64,paid=(v,levels)=>Array.isArray(v)&&v.every(x=>levels.includes(x));
export const isInvitePage=p=>record(p)&&["count","grown","today","total"].every(k=>count(p[k]))&&(p.link===undefined||inviterOf(p.link)!==null)
 &&Array.isArray(p.friends)&&p.friends.length<=100&&p.friends.every(f=>record(f)&&isPlayerKey(f.key)&&name(f.name)&&count(f.level)&&f.level>0&&paid(f.paid,[5,15]))
 &&(p.gift===undefined||record(p.gift)&&name(p.gift.name)&&typeof p.gift.grown==="boolean"&&paid(p.gift.paid,[1,5]))
 &&(p.ask===undefined||record(p.ask)&&count(p.ask.until)&&Array.isArray(p.ask.wolves)&&p.ask.wolves.length>0&&p.ask.wolves.length<=500&&p.ask.wolves.every(w=>record(w)&&isPlayerKey(w.key)&&name(w.name)&&count(w.level)&&w.level>0))
 &&(p.circles===undefined||record(p.circles)&&["count","ready","today","total"].every(k=>count(p.circles[k])));
export const left=p=>Math.max(0,Math.min(LIMIT.day-p.today,LIMIT.total-p.total));
export const dueOf=f=>[5,15].filter(n=>f.level>=n&&!f.paid.includes(n));
export const giftsOf=g=>g?[1,5].filter(n=>!g.paid.includes(n)&&(n===1||g.grown)):[];
export const hasReward=p=>giftsOf(p.gift).length>0||circleDue(p)>0||left(p)>0&&p.friends.some(f=>dueOf(f).length>0);
// A repeated answer comes from the database, where the order of keys may differ.
export const samePay=(a,b)=>record(a)&&record(a.materials)&&a.gold===b.gold&&a.wood===b.wood&&Object.keys(a.materials).length===Object.keys(b.materials).length&&Object.entries(b.materials).every(([k,n])=>a.materials[k]===n);
