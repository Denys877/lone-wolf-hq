// Tracks of the night guest: one short story a UTC day, told in order, so a story
// that continues an earlier one always finds it. Shared by the server and the page.
const DAY=86400000;
export const PICKS=Object.freeze(["a","b","c"]);
// What each choice brings, in the order of the buttons in guest-text.mjs. All three
// are worth about the same, and nothing is ever taken from the player.
export const GIFTS=Object.freeze([
 [{gold:20},{xp:25},{fang:1}],
 [{xp:25},{meat:3},{gold:20}],
 [{ore:1},{gold:20},{xp:25}],
 [{gold:20},{xp:25},{ore:1}],
 [{hide:2},{meat:3},{xp:25}],
 [{xp:25},{bone:2},{meat:3}],
 [{xp:25},{fang:1},{meat:3}],
 [{hide:2},{xp:25},{claw:2}],
 [{fang:1},{xp:25},{hide:2}],
 [{ore:1},{xp:25},{meat:3}],
 [{bone:2},{claw:2},{xp:25}],
 [{hide:2},{xp:25},{ore:1}],
 [{xp:25},{fang:1},{bone:2}],
 [{claw:4},{fang:2},{xp:50}]
].map(list=>Object.freeze(list.map(Object.freeze))));
export const STORIES=GIFTS.length;
// These begin differently after what was chosen in the earlier story.
export const FOLLOWS=Object.freeze({4:1,11:6,14:9});
const today=now=>Math.floor(now/DAY);
// saved: {n: stories already told, day: the UTC day of the last one, picks}
export function guestView(saved,now){
 const n=saved?.n??0;
 if(n>=STORIES)return {story:null,next:null};
 if(n&&today(now)<=saved.day)return {story:null,next:(saved.day+1)*DAY};
 const story=n+1,before=FOLLOWS[story];
 return {story,after:before?saved.picks[before]:null};
}
export function guestChoice(saved,arg,now){
 const [,number,pick]=/^([1-9]\d?)([abc])$/.exec(arg)??[],view=guestView(saved,now);
 if(!pick||view.story!==Number(number))return null;
 const picks={...saved?.picks};
 if(Object.values(FOLLOWS).includes(view.story))picks[view.story]=pick;
 return {story:view.story,pick,gift:GIFTS[view.story-1][PICKS.indexOf(pick)],saved:{n:view.story,day:today(now),picks}};
}
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v),count=n=>Number.isSafeInteger(n)&&n>=0;
export const isGuestView=g=>plain(g)&&(g.story===null?g.next===null||count(g.next):count(g.story)&&g.story>=1&&g.story<=STORIES&&(FOLLOWS[g.story]?PICKS.includes(g.after):g.after===null));
export const isGuestResult=r=>count(r.guest)&&r.guest>=1&&r.guest<=STORIES&&PICKS.includes(r.pick)&&plain(r.gift)&&Object.keys(r.gift).length===1&&
 Object.entries(r.gift).every(([id,n])=>["gold","xp","hide","bone","fang","ore","meat","claw"].includes(id)&&count(n)&&n>0);
