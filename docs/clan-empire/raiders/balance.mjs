// The wolf raiders in thousands of raids, counted by the code of the server itself: node docs/clan-empire/raiders/balance.mjs
// Equal budget means equal gold at the prices of UNIT. Every battle is a raid on a lair; both sides are tried on both roles.
import {newLair,cleanLair} from "../../../server/clan-empire/lair/rules.mjs";
import {UNIT,emptyArmy,squadPower} from "../../../server/clan-empire/lair/army.mjs";
import {applyStrikes} from "../../../server/clan-empire/lair/strikes.mjs";
import {STRIKE} from "../../../release/clan-empire-preview/map-world.mjs";
const T=1800000000000,HOUR=3600000,id="00000000-0000-4000-8000-000000000001",none={scout:0,guard:0,fang:0};
const gold=u=>Object.entries(u).reduce((n,[k,x])=>n+x*UNIT[k].gold,0);
// A squad of these shares for this much gold: {raider:1} or {raider:.5,guard:.5}.
const squad=(mix,money)=>Object.fromEntries(Object.entries(mix).map(([k,share])=>[k,Math.floor(money*share/UNIT[k].gold)]));
export function won(out,home,{den=5,wall=0,traps=0,bonus=5}){
 const s=cleanLair({...newLair(T),levels:{den,sawmill:1,store:5,barracks:5,wall},wood:0,traps,army:{...emptyArmy(),units:{...none,...home}},map:{home:1603,moved:true,day:null,used:[]}});
 const units={...none,...out},{attack,carry}=squadPower(units,{attack:bonus,defense:0}),k={v:id,home:1603,name:"A",level:den,units,start:T,there:T+HOUR,leave:T+HOUR+STRIKE.fight,end:T+2*HOUR,attack,carry,roll:5000,gold:0,plunder:true,mortal:true};
 return applyStrikes(s,[{name:"A",strike:k}],T+HOUR).map.log[0].won;
}
const DENS=[3,5,7,10],WALLS=[[0,0],[2,4],[5,10]],BONUS=[5,20,40],MONEY=[600,1200,1800,2700,3600,4800];
// Share of battles that "a" wins against "b": a attacks, then a defends.
export function series(a,b,{more=1,ahead=0}={}){
 let out=0,home=0,n=0;
 for(const den of DENS)for(const [wall,traps] of WALLS)for(const bonus of BONUS)for(const money of MONEY){
  const A=squad(a,money*more),B=squad(b,money);if(Object.values(A).reduce((x,y)=>x+y,0)<3)continue;n++;
  const up=Math.max(1,Math.min(10,den-ahead));if(won(A,B,{den:up,wall,traps,bonus}))out++;if(!won(B,A,{den,wall,traps,bonus}))home++;
 }
 const p=x=>(100*x/n).toFixed(1).padStart(5);return `${((out+home)*50/n).toFixed(1).padStart(5)} %   (attack ${p(out)}, defense ${p(home)})   ${2*n} battles`;
}
const R={raider:1},F={fang:1},G={guard:1},S={scout:1};
const show=(name,...x)=>console.log(name.padEnd(58),series(...x));
if(process.argv[1]?.endsWith("balance.mjs")){
 console.log("UNIT",JSON.stringify(Object.fromEntries(Object.entries(UNIT).map(([k,u])=>[k,[u.attack,u.defense,u.gold]]))),"attack, defense, gold\n");
 show("raiders : fangs",R,F);show("raiders : half fangs, half guards",R,{fang:.5,guard:.5});show("raiders + guards : fangs",{raider:.5,guard:.5},F);show("raiders + guards : fangs + guards",{raider:.5,guard:.5},{fang:.5,guard:.5});
 console.log();show("raiders : guards",R,G);show("fangs   : guards",F,G);show("raiders : pathfinders",R,S);show("fangs   : pathfinders",F,S);show("guards  : raiders",G,R);show("pathfinders : raiders",S,R);show("raiders : raiders",R,R);show("fangs   : fangs",F,F);
 console.log();for(const more of [.33,.5,.75,1.5,2])show(`raiders : fangs, raiders have ${more} of the gold`,R,F,{more});
 console.log();for(const ahead of [-2,2])show(`raiders : fangs, the lair they attack is ${Math.abs(ahead)} levels ${ahead>0?"lower":"higher"}`,R,F,{ahead});
}
