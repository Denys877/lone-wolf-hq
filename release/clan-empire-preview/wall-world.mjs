import {strikeChance} from "./map-world.mjs";
// The palisade makes the lair harder to raid, and its traps catch raiders
// before the battle. The same numbers for the server and the page.
export const WALL_PRIZE=2,WALL_GUARD=6,TRAPS_PER=2,WALL_MAX=5,TRAPS_MAX=TRAPS_PER*WALL_MAX;
export const TRAP=Object.freeze({gold:30,wood:20,materials:Object.freeze({ore:1})});
export const trapCost=n=>({gold:TRAP.gold*n,wood:TRAP.wood*n,materials:{ore:TRAP.materials.ore*n}});
// Every trap catches one raider, but never more than a third of the squad.
export const caught=(squad,traps)=>Math.min(traps,Math.floor(squad/3));
// What is left of a strength when some of the squad are caught.
export const uncaught=(power,squad,n)=>Math.floor(power*(squad-n)/Math.max(1,squad));
export const raidChance=(attack,squad,{defense,traps=0})=>strikeChance(uncaught(attack,squad,caught(squad,traps)),defense);
// "traps:FROM:TO" names both numbers, so a late press never pays for other traps.
export function isTrapOrder(c){const m=/^traps:(\d):([1-9]|10)$/.exec(c);return !!m&&Number(m[2])>Number(m[1]);}
