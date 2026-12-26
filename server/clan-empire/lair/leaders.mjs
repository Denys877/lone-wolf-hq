// Pure rules of the commanders. One leads each raid; they join for good, grow
// by leading and are never bought by chance. Stored as {id: experience}.
const minute=60000,hour=60*minute;
export const LEADER=Object.freeze({
 wind:{gold:300,wood:0,materials:{meat:10},barracks:1,boss:null},
 granite:{gold:600,wood:0,materials:{claw:10},barracks:1,boss:"forest_guardian"},
 snarl:{gold:1200,wood:0,materials:{fang:15},barracks:1,boss:"blood_fang"},
 sage:{gold:1500,wood:0,materials:{trophy:3},barracks:3,boss:null}
});
export const LEADERS=Object.freeze(Object.keys(LEADER));
export const LEVEL_XP=Object.freeze([0,10,35,80,150]);
export const PERCENT=Object.freeze([10,15,20,25,30]);
// Strength in battle grows faster: a modest bonus would barely move the odds.
export const BATTLE_PERCENT=Object.freeze([15,22,30,38,45]);
export const HEAL_MINUTES=Object.freeze([150,130,105,85,60]);
export const leaderLevel=xp=>LEVEL_XP.filter(n=>xp>=n).length;
export const leaderEffect=(id,level)=>id==="sage"?HEAL_MINUTES[level-1]:(id==="wind"?PERCENT:BATTLE_PERCENT)[level-1];
// What a raid gains from its commander; without one nothing changes.
export function leadership(id,xp){
 const n=id?leaderEffect(id,leaderLevel(xp)):0;
 return {attack:id==="snarl"?n:0,defense:id==="granite"?n:0,fewerHurt:id==="granite"?n:0,faster:id==="wind"?n:0,heal:id==="sage"?n*minute:3*hour};
}
// One point per hour of the route for a victory, half for a defeat.
export const raidXp=(ms,won)=>Math.max(1,Math.floor(ms/hour/(won?1:2)));
export function cleanLeaders(raw){
 if(raw===undefined)return {};
 if(raw===null||typeof raw!=="object"||Array.isArray(raw)||!Object.entries(raw).every(([id,xp])=>LEADERS.includes(id)&&Number.isSafeInteger(xp)&&xp>=0))throw Error("invalid_lair_state");
 return raw;
}
// null means the commander can be hired as soon as the price is paid.
export function leaderBlock(id,{leaders,barracks,beaten}){
 if(Object.hasOwn(leaders,id))return "hired";
 if(barracks<LEADER[id].barracks)return "barracks";
 return LEADER[id].boss&&!beaten?"boss":null;
}
// wins: victories per boss from the snapshot, or undefined when unknown.
export function leadersView(leaders,barracks,wins){
 return LEADERS.map(id=>{
  const c=LEADER[id],hired=Object.hasOwn(leaders,id),xp=hired?leaders[id]:0,level=leaderLevel(xp);
  return {id,hired,xp,level:hired?level:0,nextXp:hired&&level<LEVEL_XP.length?LEVEL_XP[level]:0,effect:leaderEffect(id,level),
   best:leaderEffect(id,LEVEL_XP.length),block:leaderBlock(id,{leaders,barracks,beaten:(wins?.[c.boss]??0)>0}),
   gold:c.gold,wood:c.wood,materials:{...c.materials},barracks:c.barracks,boss:c.boss};
 });
}
