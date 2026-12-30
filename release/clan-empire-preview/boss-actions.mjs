import {BOSSES,BOSS_ENERGY} from "./demo-rules/boss.mjs";
import {names} from "./boss-names.mjs";
// Display hints only. Offered only when the server reports trophy counts,
// so an older database never shows a fight it cannot settle.
export function bossActions(snapshot,language="ru"){
 const c=snapshot?.character,wins=snapshot?.bosses;
 if(!c||!wins)return [];
 const t=names[language]??names.ru;
 const energy=({ru:"энергии",uk:"енергії",en:"energy",ar:"طاقة",zh:"体力",fr:"énergie"})[language]??"энергии";
 return Object.values(BOSSES).map((boss,i)=>{
  const locked=!(c.level>=boss.minLevel);
  return {kind:"hunt",group:"boss",args:[boss.id],
   label:[t[i+1],locked?t[7]+" "+boss.minLevel:BOSS_ENERGY+" "+energy,...(wins[boss.id]?["🏆 "+wins[boss.id]]:[])].join(" · "),
   disabled:locked||!(c.health>0&&c.energy>=BOSS_ENERGY)};
 });
}
