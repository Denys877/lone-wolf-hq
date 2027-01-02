// Balance check by hand, not a test: a day and a two hour visit of hunters of five levels under
// three rules: "old" is one point a minute with a potion of half the maximum, "percent" is one percent of the
// maximum a minute with the five potions, "now" is one point a minute with the five potions.
const R="./";
const E=await import(R+"wilds/engine.mjs"),{TIERS}=await import(R+"wilds/animals.mjs"),{progression,xpThreshold,DEFAULT_RULES:rules}=await import(R+"rules.mjs"),{huntMove}=await import(R+"npc/brain.mjs"),{createWildService}=await import(R+"wilds/service.mjs"),{createEncounters}=await import(R+"hunt-encounter.mjs"),{REMEDIES}=await import("../../release/clan-empire-preview/remedies.mjs");
import {randomUUID} from "node:crypto";
const MIN=6e4,rank=l=>l<5?0:l<10?2:l<20?5:l<30?8:10,gearOf=l=>({strength:Math.round(l*1.6+5),defense:Math.round(l*1.3+4),endurance:Math.round(l*.8+2)});
async function hunt(level,tier,health){
 const max=progression(xpThreshold(level)).stats.health,now=1.7e12;let wild={xp:E.rankXp(rank(level)),kills:{}},st={energy:100,energyAt:now,health,healthAt:now,totalXp:xpThreshold(level)},gold=0;
 const tx=new Proxy({lockCharacter:async()=>({rules,state:st}),serverTime:async()=>now,readEquipmentBonuses:async()=>gearOf(level),readWild:async()=>wild,saveWild:async w=>{wild=w;},saveState:async s=>{st=s;},creditReward:async(_,r)=>{gold+=r.gold;},creditGold:async(_,g)=>{gold+=g;},readStock:async()=>({meat:0,claw:0,trophy:0}),readReceipt:async()=>null,readBattle:async()=>null},{get:(t,k)=>t[k]??(k==="then"?undefined:async()=>0)});
 const s=createWildService({random:Math.random,verifySession:async()=>({provider:"telegram",subject:"1"}),store:{transaction:(_,f)=>f(tx)}}),act=(action,arg,x={})=>s({proof:"p",action,arg,requestId:randomUUID(),...x});
 let v=await act("start",String(tier));for(let k=0;k<40&&v.ongoing;k++)v=await act(huntMove(v).action,huntMove(v).arg,{step:v.step,run:v.run});
 return {health:st.health,gold:v.reward?.gold??gold,out:v.outcome};
}
async function day(level,tier,rule,potions,hours){
 const max=progression(xpThreshold(level)).stats.health,cost=TIERS[tier-1].energy,rate=rule==="percent"?max/100:1;let hp=max,en=100,t=0,n=0,loss=0,win=0,gold=0,spent=0,used=0,wait=0;
 while(t<hours*60){
  if(en>=cost&&hp>=max*.6){const r=await hunt(level,tier,Math.floor(hp));hp=r.health;en-=cost;n++;gold+=r.gold;loss+=r.out==="loss";win+=r.out==="win";t+=1;hp=Math.min(max,hp+rate);en=Math.min(100,en+1/3);continue;}
  if(en>=cost&&potions){
   if(rule==="old"){hp=Math.min(max,hp+Math.ceil(max/2));spent+=100;used++;continue;}
   const need=max-hp,own=Object.values(REMEDIES).filter(p=>p.level<=level),p=own.filter(p=>p.heal<=need*1.1).at(-1)??own[0];hp=Math.min(max,hp+p.heal);spent+=p.gold;used++;continue;}
  if(en>=cost)wait++;
  t++;hp=Math.min(max,hp+rate);en=Math.min(100,en+1/3);
 }
 return [n,win/n,loss/n,gold,used,spent,wait];
}
const avg=async(k,f)=>{const a=await Promise.all(Array.from({length:k},f));return a[0].map((_,i)=>a.reduce((s,r)=>s+r[i],0)/k);};
for(const level of [1,5,10,20,30]){
 const tier=TIERS.filter(t=>level>=t.level&&rank(level)>=t.rank).at(-1).id;
 for(const [hours,pot] of [[24,false],[24,true],[2,false],[2,true]])for(const rule of ["old","percent","now"]){
  const r=await avg(hours===24?12:60,()=>day(level,tier,rule,pot,hours));
  console.log(`L${level} t${tier} ${hours}h ${pot?"potions":"no-pot "} ${rule} hunts ${r[0].toFixed(1)} win ${(r[1]*100).toFixed(0)}% loss ${(r[2]*100).toFixed(1)}% gold ${r[3].toFixed(0)} potions ${r[4].toFixed(1)} spent ${r[5].toFixed(0)} net ${(r[3]-r[5]).toFixed(0)} waitHP ${r[6].toFixed(0)}min`);
 }
}
// Classic animals and the five bosses: what one fight costs in health.
const adv=createEncounters(Math.random);
async function classic(level,id,boss){const max=progression(xpThreshold(level)).stats.health;let st={energy:100,energyAt:0,health:max,healthAt:0,totalXp:xpThreshold(level)},battle=null,intent="strike",fight,turn=1,res;const subject=randomUUID();
 for(;;){const move=turn===1?"strike":intent==="open"?"power":intent==="rush"?"guard":"strike";const requestId=randomUUID();
  const r=await adv({subject,tx:{readReceipt:async()=>null,serverTime:async()=>1e6,readBattle:async()=>battle,saveBattle:async b=>{battle=b;}},character:{state:{...st,healthAt:1e6,energyAt:1e6},rules},enemyId:id,requestId,move,fight,turn,bonuses:gearOf(level),allowBosses:true});
  res=r.pending??r.result;fight??=requestId;if(r.result)break;intent=res.intent;turn++;}
 return [(max-res.rounds.at(-1).health)/max,+res.victory,+(res.rounds.at(-1).health===0)];}
for(const [level,id,b] of [[1,"forest_beast"],[10,"dark_hunter"],[20,"dark_hunter"],[30,"pack_leader"],[5,"forest_guardian",1],[10,"forest_guardian",1],[20,"blood_fang",1],[30,"blood_fang",1],[30,"cursed_werewolf",1]])try{const r=await avg(400,()=>classic(level,id,b));console.log(`L${level} ${b?"boss":"classic"} ${id}: hp ${(r[0]*100).toFixed(0)}% win ${(r[1]*100).toFixed(0)}% defeat ${(r[2]*100).toFixed(0)}%`);}catch(e){console.log(level,id,e.message);}
