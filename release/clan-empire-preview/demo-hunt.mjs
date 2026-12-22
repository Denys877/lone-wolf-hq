import {resolveHunt,ENEMIES} from "./demo-rules/hunt.mjs";
import {progression,xpThreshold} from "./demo-rules/rules.mjs";
export const enemyIds=Object.keys(ENEMIES);
export function resetDemo(level=1){return {totalXp:xpThreshold(level),health:progression(xpThreshold(level)).stats.health,energy:100,energyAt:0};}
export function huntDemo(state,index){return resolveHunt(state,enemyIds[index],0);}
export {progression};
