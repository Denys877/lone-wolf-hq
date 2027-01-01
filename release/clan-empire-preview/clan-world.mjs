// Pure rules of a clan, shared by the server and the screen.
export const CLAN=Object.freeze({den:3,gold:500,size:20,crests:8,min:3,max:24,gift:1000000});
// The size of a clan and what its treasury pays for every level; the database keeps the same numbers.
// build: percent off every construction of a clanmate; saw: percent more from the sawmill.
export const CLAN_LEVELS=Object.freeze([{size:20,build:0,saw:0},{size:22,build:3,saw:5,gold:5000,wood:2000},{size:24,build:6,saw:10,gold:20000,wood:6000},{size:27,build:9,saw:15,gold:60000,wood:15000},{size:30,build:12,saw:20,gold:150000,wood:35000}].map(Object.freeze));
export const clanPerks=level=>{const {build=0,saw=0}=CLAN_LEVELS[level-1]??{};return {build,wood:saw};};
// Whoever gives this much gold and wood in one day takes a gift, once a day.
export const GIVE=Object.freeze({sum:200,dust:Object.freeze({q:2}),items:Object.freeze(["hornq","featherq"])});
export const clanSize=level=>CLAN_LEVELS[level-1]?.size??CLAN.size;
// Clanmates shorten each other's constructions by a hundredth, from a minute to an hour; one wolf helps a construction once.
export const HELP=Object.freeze({most:10,least:60000});
export const helpMs=w=>Math.min(3600000,Math.max(60000,Math.floor((w.end-w.start)/100)));
// Three tasks of the week: "each" is the share of one wolf, the clan does them together.
export const CLAN_TASKS=Object.freeze({places:{each:6,gold:150,wood:100,dust:{}},beasts:{each:3,gold:100,wood:0,dust:{h:1}},helps:{each:5,gold:0,wood:0,dust:{q:3}}});
export const TASK_IDS=Object.freeze(Object.keys(CLAN_TASKS));
export const taskState=(week,id)=>{const goal=CLAN_TASKS[id].each*week.wolves,all=week.all[id],paid=week.paid.includes(id);return {goal,all,own:week.own[id],paid,ready:!paid&&all>=goal&&week.own[id]>0};};
const isLevel=n=>Number.isInteger(n)&&n>=1&&n<=CLAN_LEVELS.length;
export const ROLES=Object.freeze(["leader","officer","member"]);
export const cleanClanName=text=>String(text).normalize("NFKC").trim().replace(/\s+/g," ");
export function isClanName(name){
 const size=typeof name==="string"?[...name].length:0;
 return size>=CLAN.min&&size<=CLAN.max&&cleanClanName(name)===name&&/^\p{L}[\p{L}\p{N} _-]*$/u.test(name);
}
// A chat of the clan can only live in Telegram: the part after t.me/ is kept.
export function chatPath(text){
 const path=String(text).trim().replace(/^(?:https?:\/\/)?(?:www\.)?(?:t|telegram)\.me\//i,"").replace(/^@/,"").replace(/\/$/,"");
 return isChatPath(path)?path:null;
}
export const isChatPath=path=>typeof path==="string"&&/^(?:[A-Za-z][A-Za-z0-9_]{4,31}|\+[A-Za-z0-9_-]{5,47}|joinchat\/[A-Za-z0-9_-]{5,39})$/.test(path);
const count=n=>Number.isSafeInteger(n)&&n>=0;
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const uuid=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const isKey=v=>typeof v==="string"&&uuid.test(v);
const isCrest=n=>Number.isInteger(n)&&n>=1&&n<=CLAN.crests;
export const isBanner=b=>plain(b)&&typeof b.name==="string"&&isCrest(b.crest)&&(b.mine===undefined||b.mine===true);
const isWolf=w=>plain(w)&&isKey(w.key)&&typeof w.name==="string"&&Number.isInteger(w.level)&&w.level>=1&&w.level<=10;
const isWork=w=>plain(w)&&isKey(w.key)&&/^(den|sawmill|store|barracks|wall|market)$/.test(w.id)&&Number.isInteger(w.to)&&count(w.start)&&count(w.end)&&w.end>=w.start&&count(w.n)&&typeof w.done==="boolean";
const isWeek=w=>plain(w)&&count(w.week)&&count(w.wolves)&&w.wolves>=3&&[w.all,w.own].every(o=>plain(o)&&TASK_IDS.every(id=>count(o[id])))&&Array.isArray(w.paid)&&w.paid.every(id=>TASK_IDS.includes(id));
const isTeam=t=>plain(t)&&count(t.now)&&Array.isArray(t.works)&&t.works.every(isWork)&&Array.isArray(t.weeks)&&t.weeks.length===2&&t.weeks.every(isWeek);
const isSign=c=>plain(c)&&isKey(c.id)&&typeof c.name==="string"&&isCrest(c.crest)&&count(c.size)&&isLevel(c.level)&&(c.leader===undefined||typeof c.leader==="string")&&
 (c.by===undefined||plain(c.by)&&typeof c.by.name==="string"&&ROLES.includes(c.by.role));
// What /v1/clan/read may answer; anything else is refused before it is drawn.
export function isClanPage(p){
 const m=p?.mine;
 return plain(p)&&Array.isArray(p.clans)&&p.clans.every(isSign)&&Array.isArray(p.invites)&&p.invites.every(isSign)&&(p.asked===null||isKey(p.asked))&&
  (m===null||plain(m)&&typeof m.name==="string"&&isCrest(m.crest)&&isLevel(m.level)&&(m.link===null||isChatPath(m.link))&&count(m.gold)&&count(m.wood)&&(m.forts===undefined||Array.isArray(m.forts)&&m.forts.every(id=>Number.isInteger(id)&&id>=1&&id<=4))&&ROLES.includes(m.role)&&(m.team===undefined||isTeam(m.team))&&
   Array.isArray(m.members)&&m.members.every(w=>isWolf(w)&&ROLES.includes(w.role)&&count(w.gold)&&count(w.wood))&&
   [m.asks,m.invited].every(list=>Array.isArray(list)&&list.every(isWolf)));
}
// The same rule the database applies: who may do what to whom.
export function mayManage(role,action,target){
 if(action==="kick")return role==="leader"&&target!=="leader"||role==="officer"&&target==="member";
 if(action==="raise")return role==="leader"&&target==="member";
 if(action==="lower")return role==="leader"&&target==="officer";
 if(action==="grow")return role==="leader";
 if(action==="lead")return role==="leader"&&target!=="leader";
 return role==="leader"||role==="officer";
}
