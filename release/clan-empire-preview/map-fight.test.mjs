import {readFileSync} from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createTriumph} from "./palace-news.mjs";
import {firstPost,postsAt} from "./fort-view.mjs";
import {STRIKE} from "./map-world.mjs";
import {CELLS,RAIDERS,STAGES,TAIL,arrowsAt,blowOf,createFights,kindsOf,lengthOf,manAt,phaseOf,soundsOf,stageFight,wolfOf} from "./map-fight.mjs";
import {battleWords,createBattles,raidWon,resultOf} from "./battle-watch.mjs";
const fight=(more={})=>({id:"a",x:1000,y:1000,start:0,dur:13000,end:13000,won:true,level:5,palace:false,side:0,atk:{kinds:kindsOf([14,8,4],7),banner:true},def:{kinds:kindsOf(null,3)},...more});
const siege=won=>fight({palace:true,dur:32000,end:32000,won,level:10,atk:{kinds:kindsOf(null,7),banner:true},def:{kinds:["shield","spear","sword","shield","spear","bow","bow"]}});
const raiders=(more={})=>fight({atk:{kinds:kindsOf([2,2,4,12],7),banner:true},def:{kinds:kindsOf([0,2,0,6],4)},...more});
test("a fight lasts as long as it is worth watching",()=>{
 for(let level=1;level<=20;level++){const t=lengthOf({level,n:20});assert.ok(t>=10000&&t<=25000);}
 assert.equal(lengthOf({n:80}),20000);assert.equal(lengthOf({armies:2}),20000);assert.ok(lengthOf({palace:true})>=25000&&lengthOf({palace:true})<=40000);
 const f=fight();assert.deepEqual([100,3000,6000,10000,12500].map(t=>phaseOf(f,t).stage),[0,1,2,3,4]);assert.equal(STAGES.length,5);
 assert.ok(phaseOf(f,13000).over&&!phaseOf(f,13000).done&&phaseOf(f,13000+TAIL).done);
});
test("the weapons follow the warriors of the squad and tell nothing when they are secret",()=>{
 assert.deepEqual(kindsOf([0,0,5],3),["sword","sword","sword"]);assert.deepEqual(kindsOf([4,0,0],2),["bow","bow"]);assert.deepEqual(kindsOf([0,0,0],3),[]);
 assert.deepEqual(kindsOf([0,0,0,6],3),["raider","raider","raider"]);assert.deepEqual(kindsOf([0,0,5,5],4).sort(),["raider","raider","sword","sword"]);assert.ok(!kindsOf(null,8).includes("raider"));
 assert.ok(kindsOf([0,9,0],4).every(k=>["shield","spear"].includes(k)));assert.deepEqual(kindsOf(null,3),kindsOf(null,3));
});
test("nobody jumps, every picture exists and the bodies keep apart in the clash",()=>{
 for(const f of [fight(),fight({won:false}),fight({won:null}),fight({def:{kinds:[]}}),siege(true),siege(false),raiders(),raiders({palace:true,dur:32000,end:32000,level:10}),raiders({won:false,side:1})]){
  const S=stageFight(f);let last=null;
  for(let t=0;t<=f.end+TAIL;t+=20){
   const all=S.men.map(m=>manAt(f,S,m,t));
   for(const [i,q] of all.entries()){
    assert.ok(Number.isFinite(q.x+q.y+q.alpha));const m=S.men[i];
    if(m.kind==="raider")assert.ok(RAIDERS[m.side][wolfOf(m)*2+q.frame]);else if(m.kind!=="banner")assert.ok(CELLS[({lead:[1,0],sword:[3,2],spear:[5,4],shield:[7,6],bow:[9,8]})[m.kind][m.side]][q.frame],m.kind+q.frame);
    if(last)assert.ok(Math.hypot(q.x-last[i].x,q.y-last[i].y)<30,`${m.kind} ${m.side} jumps at ${t}: ${Math.hypot(q.x-last[i].x,q.y-last[i].y)}`);
   }
   if(t>f.dur*.45&&t<f.dur*.64)for(const [i,a] of all.entries())for(const [j,b] of all.entries())if(j>i&&!S.men[i].wall&&!S.men[j].wall)assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>34,`${i} ${j} at ${t}: ${Math.hypot(a.x-b.x,a.y-b.y)}`);
   last=all;
  }
 }
});
test("the losers leave, the winners raise their weapons, and the same moment is always the same",()=>{
 const f=fight(),S=stageFight(f),at=(f,t)=>S.men.map(m=>manAt(f,S,m,t));
 const guards=S.men.flatMap((m,i)=>m.side&&!m.wall?[i]:[]);
 assert.ok(guards.every(i=>at(f,f.end+2500)[i].alpha===0));assert.ok(guards.every(i=>at({...f,won:false},f.end+2500)[i].alpha===1));
 const lead=S.men.findIndex(m=>m.kind==="lead");assert.equal(at(f,f.end+2000)[lead].frame,7);assert.ok(at({...f,won:false},f.end+1500)[lead].go);
 assert.equal(at({...f,won:null},f.end+300)[lead].frame,0);
 assert.deepEqual(at(f,7777),stageFight(f).men.map(m=>manAt(f,stageFight(f),m,7777)));
 for(const k of ["sword","spear","shield"])assert.ok(new Set([0,.36,.45,.9].map(s=>blowOf(k,s))).size>2);
});
test("arrows fly in an arc, land and vanish, and are never many",()=>{
 for(const f of [fight(),siege(true)]){const S=stageFight(f);let seen=0;for(let t=0;t<f.end+4000;t+=50){const l=arrowsAt(f,S,t);seen+=l.length;assert.ok(l.length<=60,String(l.length));if(t<f.dur*.17)assert.equal(l.length,0);}assert.ok(seen);assert.equal(arrowsAt(f,S,f.end+3500).length,0);}
});
test("a raider stays the same wolf, never kneels behind a parapet and has one arrow: on the string or in the air",()=>{
 const f=raiders(),S=stageFight(f),own=S.men.filter(m=>m.kind==="raider");assert.ok(own.some(m=>m.side)&&own.some(m=>!m.side)&&own.some(m=>m.wall)&&own.some(m=>wolfOf(m)===2));
 for(const m of own){
  // Everybody else holds a spear, so every arrow in the air is his.
  const alone={...S,men:S.men.map(x=>x===m?x:{...x,kind:"spear"})},frames=new Set();let shots=0,last=null;assert.ok(!m.wall||wolfOf(m)<2);
  for(let t=.17*f.dur;t<.68*f.dur;t+=10){
   const q=manAt(f,S,m,t),near=arrowsAt(f,alone,t).filter(a=>a.land===null&&Math.hypot(a.x-q.x,a.y-q.y)<90);frames.add(q.frame);assert.ok(near.every(a=>a.own===true));
   if(q.frame===0)assert.equal(near.length,0,"two arrows at "+t);if(last===0&&q.frame===1)shots++;last=q.frame;
  }
  assert.deepEqual([...frames].sort(),[0,1]);assert.ok(shots>=2&&arrowsAt(f,alone,.5*f.dur).length>0);
 }
});
test("the picture of the raiders is fetched once and only for a fight that has them",()=>{
 const g=new Proxy({},{get:(o,k)=>k in o?o[k]:k==="createRadialGradient"?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>{o[k]=v;return true;}}),asked=[],pic={naturalWidth:1,width:1,height:1};
 const fights=createFights({doc:{createElement:()=>({getContext:()=>g})},load:(name,done)=>{asked.push(name);if(name!=="raiders")done(pic);},army:{draw(){}}}),draw=f=>{const items=[];fights.push(items,g,f,6000,6000);for(const i of items)i.f();return items.length;};
 draw(fight());assert.ok(!asked.includes("raiders"));
 // Before the picture comes the archers of the barracks stand there, nobody is missing.
 assert.ok(draw(raiders({id:"b"}))>10);draw(raiders({id:"c"}));assert.equal(asked.filter(n=>n==="raiders").length,1);
});
test("what is heard belongs to the moment and nothing is heard twice",()=>{
 const f=fight(),S=stageFight(f),all=[];for(let t=0;t<f.end+3000;t+=33)all.push(...soundsOf(f,S,t,t+33));
 for(const n of ["horn","howl","steps","cry","shot","steel","rubble","crackle","triumph"])assert.ok(all.includes(n),n);assert.equal(all.filter(n=>n==="horn").length,1);assert.equal(all.filter(n=>n==="triumph").length,1);
});
const there=1000000,k={home:5,start:0,there,leave:there+STRIKE.fight,end:there+3e5};
test("only the server says who has won",()=>{
 const until=there+STRIKE.fire;
 assert.equal(raidWon(k,{fire:until},null,0),true);assert.equal(raidWon(k,{fire:0},null,there+1000),null);assert.equal(raidWon(k,{fire:0},null,there+9000),false);
 assert.equal(raidWon(k,{fire:until+5000},null,there+9000),null);assert.equal(raidWon(k,{fire:until},[{at:there,won:false}],0),false);
});
const world=(more={})=>({now:there+100,read:there+50,name:"Me",clan:"C",log:[],units:[3,4,5],help:0,spy:null,forts:null,crestOf:()=>1,players:[{name:"Me",me:true,home:9,level:4,strike:{...k,n:60,units:[20,20,20]}},{name:"Foe",home:5,level:6}],...more});
test("a raid becomes one fight that a new page finds in the same moment",()=>{
 const a=createBattles(),b=createBattles(),x=world(),[f]=a.update(x);
 assert.equal(a.update(x).length,1);assert.equal(f.start,there);assert.equal(f.atk.n,60);assert.equal(f.def.n,undefined);assert.equal(f.won,null);assert.ok(f.mine);
 const [g]=b.update(world({now:there+7000}));assert.equal(g.start,f.start);assert.equal(g.dur,f.dur);
 // Nobody knows the end: they fight on. The answer ends it, and after the tail only the traces are left.
 a.update(world({now:there+f.dur+4000}));assert.ok(f.end>f.dur&&!phaseOf({...f,dur:f.end},there+f.dur+4000).over);
 const burnt=now=>world({now,read:now,players:[world().players[0],{name:"Foe",home:5,level:6,fire:there+STRIKE.fire}]});
 a.update(burnt(there+f.dur+4100));assert.equal(f.won,true);assert.equal(a.update(burnt(there+f.dur+12000)).length,0);assert.equal(a.traces(there+f.dur+13000).length,1);
 assert.equal(a.traces(there+f.dur+13000)[0].a<=1,true);assert.equal(a.update({...x,now:there+STRIKE.fight+1}).length,0);
});
test("skipping changes only the picture",()=>{
 const a=createBattles(),x=world(),[f]=a.update(x);assert.equal(a.skip(f,x.now),false);f.won=true;
 const strike=JSON.stringify(x.players[0].strike);assert.ok(a.skip(f,x.now));assert.ok(phaseOf({...f,dur:f.end},x.now).over);assert.equal(JSON.stringify(x.players[0].strike),strike);
});
test("numbers of a stranger stay secret, the own defenders are real, an empty lair has none",()=>{
 const raid=(units,more={})=>createBattles().update(world({units,players:[{name:"Me",me:true,home:5,level:4},{name:"Foe",home:9,level:6,strike:k}],...more}))[0];
 const f=raid([0,0,9]);assert.equal(f.atk.n,undefined);assert.equal(f.def.n,9);assert.ok(f.def.kinds.every(k=>k==="sword"));assert.deepEqual(raid([0,0,0]).def.kinds,[]);
 const taken=raid([1,1,1],{log:[{at:there,in:true,name:"Foe",won:true,gold:40,wood:86}]});assert.deepEqual(taken.loot,{gold:-40,wood:-86});assert.equal(raid([1,1,1]).loot,undefined);
 assert.equal(resultOf({...f,won:false},battleWords("ru")),battleWords("ru").held);
});
test("several squads fight side by side",()=>{
 const p=world().players,l=createBattles().update(world({now:there+3000,players:[...p,{name:"Two",home:20,level:5,strike:{...k,there:there+1000}}]}));
 assert.equal(l.length,2);assert.deepEqual(l.map(f=>f.side).sort(),[-1,1]);
});
test("the palace changes hands only when the server says so, and an old fight stays quiet",()=>{
 const red={name:"Red",crest:1},grey={name:"C",crest:2},h=(owner,log,coming=[])=>({list:[{owner,log,coming,squads:[]}]}),b=createBattles();
 assert.equal(b.update(world({now:500,players:[],forts:h(red,[],[{name:"Me",there:600,clan:grey}])})).length,0);
 const [f]=b.update(world({now:700,players:[],forts:h(grey,[{at:600,name:"Me",clan:"C",won:true}])}));assert.ok(f.palace&&f.mine);assert.equal(f.before.name,"Red");assert.equal(f.after.name,"C");assert.equal(f.def.name,"Red");
 assert.equal(createBattles().update(world({now:6e6,players:[],forts:h(grey,[{at:600,name:"Me",clan:"C",won:true}])})).length,0);
});
test("the fights speak all languages and their picture is served",async()=>{
 const flat=o=>Object.entries(o).flatMap(([k,v])=>Array.isArray(v)?v.map((_,i)=>k+i):[k]);for(const l of ["uk","en","fr","zh","ar"]){assert.deepEqual(flat(battleWords(l)),flat(battleWords("ru")));assert.notEqual(battleWords(l).watch,battleWords("ru").watch);}
 const b=await readFile(new URL("./assets/map/battle.webp",import.meta.url)),w=(b.readUIntLE(24,3)&0xffffff)+1,h=(b.readUIntLE(27,3)&0xffffff)+1;
 for(const [x,y,cw,ch] of CELLS.flat())assert.ok(x>=0&&y>=0&&x+cw<=w&&y+ch<=h);
 const r=await readFile(new URL("./assets/map/raiders.webp",import.meta.url)),rw=(r.readUIntLE(24,3)&0xffffff)+1,rh=(r.readUIntLE(27,3)&0xffffff)+1;for(const [x,y,cw,ch] of RAIDERS.flat())assert.ok(x>=0&&y>=0&&x+cw<=rw&&y+ch<=rh);
});
test("every part of a map card is put somewhere: a part without a place broke the card of the own lair",()=>{
 const text=readFileSync(new URL("./map-view.mjs",import.meta.url),"utf8");
 assert.deepEqual(text.match(/[^.\w]make\("[a-z0-9]+"(,"[^"]*")?\)/g)??[],[]);
 assert.match(text,/see\(add\("span"/);
});
test("those who take the palace walk into its gate, and the squads of a raid still go home",()=>{
 const base={id:"p",x:0,y:0,start:0,dur:20000,end:20000,level:10,won:true,palace:true,atk:{kinds:["sword","spear","shield","sword"],banner:true},def:{kinds:["shield","bow"]}},S=stageFight(base);
 for(const m of S.men.filter(m=>!m.side)){const q=manAt(base,S,m,20000+4800);assert.ok(q.alpha<.05&&Math.hypot(q.x-S.gate.x,q.y-S.gate.y)<100);}
 const raid={...base,palace:false,level:5},R=stageFight(raid);assert.ok(R.men.filter(m=>!m.side).every(m=>manAt(raid,R,m,24800).alpha===1));
});
test("the triumph is due once for every taken palace, for the clan that holds it",()=>{
 const T=1800000000000,entry={at:T,name:"W",clan:"Grey",won:true,report:{side:"atk"}},fort={owner:{name:"Grey",mine:true},log:[entry]},kept={};
 const win={localStorage:{getItem:k=>kept[k]??null,setItem:(k,v)=>{kept[k]=v;}}},t=()=>createTriumph({doc:{},root:null,win,report(){}});
 assert.equal(t().due(fort,T+5000),entry);assert.equal(t().due({...fort,owner:{name:"Grey"}},T+5000),null);assert.equal(t().due({...fort,owner:null},T+5000),null);
 assert.equal(t().due({...fort,log:[{...entry,won:false}]},T+5000),null);assert.equal(t().due({...fort,log:[{...entry,report:{side:"def"}}]},T+5000),null);assert.equal(t().due(fort,T+25*3600000),null);
 kept["clan-empire.palace-victory"]=String(T);assert.equal(t().due(fort,T+5000),null);
});
test("the line about the palace speaks of the squad that waits at the gate first",()=>{
 const own=[{f:1,n:9,start:1,there:50},{f:1,w:1,n:5,start:1,there:90},{f:1,w:2,n:4,start:1,there:40}],mine=[{w:0,phase:"in",at:50},{w:1,phase:"going",at:90},{w:2,phase:"back",at:60}];
 const all=postsAt(own,{mine});assert.equal(firstPost(all,70).own.w,2);assert.equal(firstPost(all,55).own.w,1);assert.equal(firstPost(all,55).me.phase,"going");assert.equal(firstPost([],1),null);
 assert.equal(postsAt([own[0]],{me:{f:1,phase:"in",at:50}})[0].me.phase,"in");
});
