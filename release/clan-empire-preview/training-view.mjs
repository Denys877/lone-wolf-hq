import {DEFAULT_RULES,spendEnergy,grantExperience} from "./demo-rules/rules.mjs";
import {recoverDemo} from "./demo-hunt.mjs";
export const TRAINING_XP=5;
export function trainDemo(state,now){const s=recoverDemo(state,now);return {...s,...spendEnergy(s,"training",now),totalXp:grantExperience(s.totalXp,TRAINING_XP).totalXp};}
export function renderTraining(root,state,lang,onTrain){const d=root.ownerDocument,t=({ru:["Тренировочный лагерь","Тренировка"],uk:["Тренувальний табір","Тренування"],en:["Training camp","Train"]})[lang]??["Training camp","Train"];const section=d.createElement("section");section.className="home-summary";const h=d.createElement("h2");h.textContent=t[0];const b=d.createElement("button");b.type="button";b.textContent=t[1]+" · "+DEFAULT_RULES.costs.training+" ⚡ · +"+TRAINING_XP+" XP";b.disabled=state.energy<DEFAULT_RULES.costs.training;b.onclick=onTrain;section.append(h,b);root.append(section);}
