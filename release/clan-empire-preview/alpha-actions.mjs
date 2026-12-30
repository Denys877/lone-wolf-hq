import {BOSSES,BOSS_ENERGY} from "./demo-rules/boss.mjs";
import {names} from "./boss-names.mjs";

// Explicit private test switches. Only labels and eligibility hints are local.
export function alphaActions(snapshot,language,{enableDaily=false,enableBosses=false}={}){
 const c=snapshot?.character;
 if(!c)return [];
 const actions=[];
 if(enableDaily===true){
  const daily={ru:"Ежедневная награда",uk:"Щоденна нагорода",en:"Daily reward",ar:"المكافأة اليومية",zh:"每日奖励",fr:"Récompense du jour"};
  actions.push({kind:"daily",args:[],label:daily[language]??daily.ru});
 }
 if(enableBosses===true){
  const labels=names[language]??names.ru;
  for(const [index,boss] of Object.values(BOSSES).entries()){
   const locked=!(c.level>=boss.minLevel);
   const detail=locked?labels[7]+" "+boss.minLevel:BOSS_ENERGY+" ⚡";
   actions.push({kind:"boss",args:[boss.id],label:labels[index+1]+" · "+detail,
    disabled:locked||!(c.energy>=BOSS_ENERGY&&c.health>0)});
  }
 }
 return actions;
}
