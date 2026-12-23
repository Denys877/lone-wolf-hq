import {progression,DEFAULT_RULES} from "./rules.mjs";
export const ACHIEVEMENT_IDS=Object.freeze(["first_win","ten_wins","level_10","first_equipment","hundred_wins","level_25","level_50","level_100"]);
export const TITLE_LEVELS=Object.freeze([1,10,25,50,100]);
// Inputs must come from persisted character state and authoritative event counts.
export function achievementSnapshot({totalXp,wins,everEquipped},rules=DEFAULT_RULES){
 if(!Number.isSafeInteger(wins)||wins<0||typeof everEquipped!=="boolean")throw Error("invalid_achievement_state");
 const level=progression(totalXp,rules).level;
 const flags=[wins>=1,wins>=10,level>=10,everEquipped,wins>=100,level>=25,level>=50,level>=100];
 const unlocked=ACHIEVEMENT_IDS.filter((_,i)=>flags[i]);
 const tier=TITLE_LEVELS.filter(n=>n<=level).length;
 return {level,unlocked,total:ACHIEVEMENT_IDS.length,titleTier:tier,nextTitleLevel:TITLE_LEVELS[tier]??null};
}
