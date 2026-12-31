import {allowedNickname} from "../nickname.mjs";
import {isFreeForm} from "../../../release/clan-empire-preview/appearance.mjs";
// Everything the owner can change about the wolves of the server. The database keeps
// only what differs from these numbers, and an empty row means: switched off.
export const NPC_PREFIX="NPC ";
// The numbers of such wolves; Telegram gives them to nobody and a login with one is refused.
const FROM=4503599627369000;
export const isNpcSubject=s=>typeof s==="string"&&/^[1-9][0-9]{15}$/.test(s)&&Number(s)>FROM&&Number(s)<=4503599627370495;
export const isNpcName=name=>typeof name==="string"&&name.startsWith(NPC_PREFIX);
export const SWITCHES=Object.freeze({enabled:false,dryRun:true,farm:true,build:true,equipment:true,expeditions:true,attackNpc:true,attackPlayers:false,revenge:true,clan:true});
// name:[default,least,most]
export const NUMBERS=Object.freeze({initial:[10,1,100],most:[10,1,100],minMinutes:[5,1,240],maxMinutes:[15,1,480],tick:[30,10,600],batch:[3,1,10],
 newbieHours:[72,72,720],attacks:[3,0,10],targetAttacks:[1,0,3],minPower:[80,50,100],maxPower:[120,100,200],restHours:[8,0,16],logDays:[14,1,90]});
export function npcSettings(raw={}){
 const s={};
 for(const [k,v] of Object.entries(SWITCHES))s[k]=typeof raw?.[k]==="boolean"?raw[k]:v;
 for(const [k,[v,min,max]] of Object.entries(NUMBERS))s[k]=Number.isInteger(raw?.[k])&&raw[k]>=min&&raw[k]<=max?raw[k]:v;
 if(s.maxMinutes<s.minMinutes)s.maxMinutes=s.minMinutes;
 return Object.freeze(s);
}
// One change of the panel, or null. Nothing unknown ever reaches the database.
export function settingsPatch(patch){
 if(patch===null||typeof patch!=="object"||Array.isArray(patch)||!Object.keys(patch).length)return null;
 for(const [k,v] of Object.entries(patch)){
  if(Object.hasOwn(SWITCHES,k)?typeof v!=="boolean":!Object.hasOwn(NUMBERS,k)||!Number.isInteger(v)||v<NUMBERS[k][1]||v>NUMBERS[k][2])return null;
 }
 return patch;
}
// What a nature cares about, times the common sense of brain.mjs.
const nature=(hunt,den,wood,store,barracks,wall,train,gear,march,raid,strike,clan)=>Object.freeze({hunt,den,wood,store,barracks,wall,train,gear,march,raid,strike,clan});
export const NATURES=Object.freeze({
 conqueror:nature(1,1,.7,.7,1.5,.8,1.6,1.1,.9,1,1.6,.7),
 hunter:nature(1.6,.9,.7,.7,1.1,.6,1.1,1.1,1.4,1.4,1.4,.6),
 farmer:nature(.9,1.2,1.7,1.5,.7,1,.6,.8,1.4,.9,.3,.9),
 gatherer:nature(1,1,1.2,1.2,.9,.7,.9,.7,1.8,1.5,.4,.8),
 avenger:nature(1.1,1,.8,.8,1.4,1.3,1.4,1.1,.9,.8,1.1,.7),
 guardian:nature(.9,1.1,.9,1,1.2,1.8,1.3,1,.8,.7,.4,1.2),
 supplier:nature(1.1,1,1.1,1.2,.9,.8,.8,1.7,1.4,1.2,.5,1.1),
 chief:nature(1.1,1.4,1,1,1.2,1.1,1.1,1,1,1,1,1.8)
});
export const FOCUS=Object.freeze(["army","hunt","economy","gather","defense","gear","clan"]);
const FOCUS_HELPS={army:["barracks","train"],hunt:["hunt","raid"],economy:["den","wood","store"],gather:["march","raid"],defense:["wall","train"],gear:["gear"],clan:["clan","den"]};
export const weightOf=(wolf,what)=>(NATURES[wolf.nature]??NATURES.gatherer)[what]*(FOCUS_HELPS[wolf.focus]?.includes(what)?1.25:1);
export const PACK="black",PACK_CLAN=Object.freeze({name:"Чёрная стая",crest:4});
// wakes: the hour (UTC) the day of the wolf begins; every one lives by its own clock.
const wolf=(slug,name,form,kind,aggression,caution,focus,wakes)=>Object.freeze({slug,name,form,nature:kind,aggression,caution,focus,schedule:Object.freeze({wakes})});
export const ROSTER=Object.freeze([
 wolf("ragnar","Рагнар Завоеватель","black","conqueror",90,20,"army",6),
 wolf("fenrir","Фенрир Охотник","silver","hunter",85,30,"hunt",15),
 wolf("bjorn","Бьёрн Фермер","black","farmer",15,75,"economy",4),
 wolf("eirik","Эйрик Фермер","silver","farmer",10,85,"economy",9),
 wolf("halvard","Хальвард Фермер","black","farmer",20,70,"economy",12),
 wolf("sven","Свен Собиратель","silver","gatherer",20,60,"gather",7),
 wolf("torvald","Торвальд Мститель","black","avenger",65,45,"defense",17),
 wolf("ulf","Ульф Защитник","silver","guardian",30,65,"defense",19),
 wolf("sigurd","Сигурд Снабженец","black","supplier",25,60,"gear",11),
 wolf("valgar","Вальгар Вожак","black","chief",70,40,"clan",5)
]);
export const LEADER_SLUG="valgar";
const whole=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const FIELDS={name:v=>typeof v==="string"&&v.trim()===v&&allowedNickname(v)&&[...v].length<=32-NPC_PREFIX.length,nature:v=>Object.hasOwn(NATURES,v),focus:v=>FOCUS.includes(v),
 aggression:v=>whole(v,0,100),caution:v=>whole(v,0,100),pack:v=>typeof v==="string"&&/^[a-z]{3,16}$/.test(v),schedule:v=>!!v&&typeof v==="object"&&Object.keys(v).length===1&&whole(v.wakes,0,23)};
// What the panel may change in a wolf, or null.
export function wolfPatch(patch){
 if(patch===null||typeof patch!=="object"||Array.isArray(patch)||!Object.keys(patch).length||Object.entries(patch).some(([k,v])=>!Object.hasOwn(FIELDS,k)||!FIELDS[k](v)))return null;
 return patch.name===undefined?patch:{...patch,name:NPC_PREFIX+patch.name};
}
// A whole new wolf: the roster and the panel use the same check.
export function newWolf({slug,form,...rest},wait){
 const fields=wolfPatch({pack:PACK,...rest});
 if(!fields||Object.keys(FIELDS).some(k=>fields[k]===undefined)||typeof slug!=="string"||!/^[a-z][a-z0-9-]{1,23}$/.test(slug)||!isFreeForm(form))return null;
 return {slug,form,...fields,wait:Math.max(1000,Math.round(wait))};
}
