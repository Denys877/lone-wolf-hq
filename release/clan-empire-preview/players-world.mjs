// What the server may tell about other players; anything else is refused before it is drawn.
import {artOf,isLook} from "./set-world.mjs";
import {FORMS,isForm} from "./appearance.mjs";
import {isBanner} from "./clan-world.mjs";
import {isCell} from "./map-world.mjs";
import {PITS} from "./camp-pits.mjs";
import {GEAR} from "./wolf-gear.mjs";
export const TABS=Object.freeze(["friends","online","server"]);
export const FRIENDS=100;
const ARMOR=["common","uncommon","rare","epic","legendary"];
export const isPlayerKey=v=>typeof v==="string"&&/^[0-9a-f]{32}$/.test(v);
const flag=v=>v===undefined||v===true,count=v=>Number.isSafeInteger(v)&&v>=0;
const isPlayer=p=>!!p&&typeof p==="object"&&isPlayerKey(p.key)&&typeof p.name==="string"&&p.name.length>0&&p.name.length<=64&&isForm(p.form)&&count(p.level)&&p.level>0
 &&(p.armor===undefined||isLook(p.armor))&&flag(p.me)&&flag(p.friend)&&flag(p.leader)&&flag(p.online)&&(p.clan===undefined||isBanner(p.clan))&&(p.home===undefined?p.den===undefined:isCell(p.home)&&count(p.den));
export const isPlayerPage=p=>!!p&&typeof p==="object"&&count(p.total)&&Array.isArray(p.players)&&p.players.length<=500&&p.players.every(isPlayer);
// The camp of another wolf; levels is null until its lair is founded.
const level=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
export const isYard=y=>!!y&&typeof y==="object"&&isPlayerKey(y.key)&&isForm(y.form)&&Object.hasOwn(PITS,y.pit)
 &&(y.levels===null||!!y.levels&&level(y.levels.den,1,10)&&level(y.levels.sawmill,1,5)&&level(y.levels.store,1,5)&&level(y.levels.barracks,0,5))
 &&Array.isArray(y.worn)&&y.worn.length<=GEAR.length&&y.worn.every(i=>GEAR.includes(i?.slot)&&isLook(i.rarity));
// One spelling for the search: case, spaces and ё do not matter.
const plain=s=>s.toLowerCase().replaceAll("ё","е").replace(/[\s_-]+/g,"");
export function pickPlayers(players,tab,search=""){
 const word=plain(search);
 // A search always looks through the whole server.
 if(word)return players.filter(p=>plain(p.name).includes(word));
 return tab==="friends"?players.filter(p=>p.friend):tab==="online"?players.filter(p=>p.online):players;
}
// Place of the portrait in assets/players/wolves.webp: six columns, a row for every look.
export const portrait=p=>[p.armor?ARMOR.indexOf(artOf("armor",p.armor))+1:0,FORMS.indexOf(p.form)];
// The clanmates of the reader. A clan has a name of its own on the whole server.
export const matesOf=players=>{const own=players.find(p=>p.me)?.clan?.name;return p=>!!own&&!p.me&&p.clan?.name===own;};
