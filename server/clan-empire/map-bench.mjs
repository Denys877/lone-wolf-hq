// A tool for the developer, never served and never part of the tests: it opens the real page in
// Chromium with a made-up world on this computer and measures or photographs the map.
//   node server/clan-empire/map-bench.mjs --mode canvas|webgl --scene mine|crowd [--root DIR] [--runs 3] [--seconds 60]
//        [--size 390x844] [--dpr 2] [--cpu 1] [--shots DIR] [--job frames|cold|memory|shots|open]
// --root points at another checkout (for example the version before the change).
import {healthClock} from "./health.mjs";
import {createRequire} from "node:module";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
const need=createRequire(import.meta.url),playwright=(()=>{try{return need("playwright");}catch{return need(process.env.PLAYWRIGHT??"/opt/node-tools/node_modules/playwright");}})();
const arg=(k,d)=>{const i=process.argv.indexOf("--"+k);return i<0?d:process.argv[i+1];};
const root=resolve(arg("root",new URL("../../",import.meta.url).pathname)),mode=arg("mode","canvas"),scene=arg("scene","mine"),job=arg("job","frames"),runs=Number(arg("runs",3)),seconds=Number(arg("seconds",60)),dpr=Number(arg("dpr",2)),cpu=Number(arg("cpu",1)),[width,height]=arg("size","390x844").split("x").map(Number),lang=arg("lang","ru"),shots=arg("shots",".");
const load=f=>import(pathToFileURL(root+"/"+f).href),srv="server/clan-empire/",app="release/clan-empire-preview/";
const [{createRenderAlphaServer},{createMapService,newHome},{newLair,lairView,cleanLair},{emptyArmy},{memoryOf},{createLairService},{SHOP_CATALOG},{DEFAULT_RULES,progression,energyClock,energyRules},{hunterView},MW,G]=await Promise.all(["render-alpha.mjs","lair/map.mjs","lair/rules.mjs","lair/army.mjs","district-fixture.mjs","lair/service.mjs","shop-catalog.mjs","rules.mjs","wilds/view.mjs"].map(f=>load(srv+f)).concat(load(app+"map-world.mjs"),load(app+"map-ground.mjs")));
const O="https://bench.invalid",MIN=60000,origin=Date.now();
// The world: one lair and, in the crowd, neighbours whose squads all cross the first screen.
const home=MW.pickHome([],()=>.37),near=(a,b)=>{const p=MW.at(a),q=MW.at(b);return Math.max(Math.abs(p.x-q.x),Math.abs(p.y-q.y));};
const spots=MW.placesAt?MW.placesAt(origin):[],closest=kind=>spots.filter(p=>!kind||p.kind===kind).sort((a,b)=>near(a.cell,home)-near(b.cell,home));
const mine=closest("mine")[0],others=[];
if(scene==="crowd"){
 const h=MW.at(home),cells=[];for(let y=-9;y<=9;y+=3)for(let x=-6;x<=6;x+=3){const X=h.x+x,Y=h.y+y;if(X<1||Y<1||X>=MW.SIZE-1||Y>=MW.SIZE-1)continue;const c=Y*MW.SIZE+X;if((x||y)&&MW.canLive(c)&&!MW.tooClose(c,[home,...cells]))cells.push(c);}
 // --marches N: exactly so many squads on the road at the same moment.
 const want=Number(arg("marches",0));if(want){for(let y=-10;y<=10;y+=2)for(let x=-7;x<=7;x+=2){const X=h.x+x,Y=h.y+y,c=Y*MW.SIZE+X;if(X>0&&Y>0&&X<MW.SIZE-1&&Y<MW.SIZE-1&&cells.length<want&&(x||y)&&MW.canLive(c)&&!MW.tooClose(c,[home,...cells]))cells.push(c);}}
 cells.slice(0,want||22).forEach((c,i)=>others.push({key:"k"+i,name:"Wolf"+i,home:c,den:1+i%10}));
 others.forEach((o,i)=>{
  if(want&&i%2){const v=others[(i+1)%others.length],k=(i*.37)%1;o.strike={v:v.key,home:v.home,start:origin-k*60*MIN,there:origin+(1-k)*60*MIN,leave:origin+(1-k)*60*MIN+MIN,end:origin+121*MIN};}
  else if(i%5===4){const v=others[(i+1)%others.length];o.strike={v:v.key,home:v.home,start:origin-10*MIN,there:origin-1000,leave:origin+30*MIN,end:origin+60*MIN};}
  else{const p=closest()[i%Math.min(24,spots.length)],back=i%3===2;o.march={p:p.id,start:origin-(back?40:10)*MIN,there:back?origin-20*MIN:origin+30*MIN,leave:back?origin-10*MIN:origin+50*MIN,end:origin+90*MIN};}
  if(i%4===0)o.shield=origin+99*MIN;if(i%6===1)o.fire=origin+99*MIN;
 });
}
let lair=JSON.parse(JSON.stringify({...newLair(origin),levels:{den:3,sawmill:2,store:2,barracks:5}})),energy=80;
lair.army={...emptyArmy(),units:{scout:14,guard:8,fang:4}};lair.map={...newHome(home),moved:true};
// Where the squad is, in shares of its way: out, work, back, done.
export function phase(name,share=.5){
 const now=Date.now(),road=10*MIN,work=20*MIN,start={out:now-road*share,work:now-road-work*share,back:now-road-work-road*share,done:now-2*road-work-1000}[name];
 lair.army.march=name==="none"?null:{p:mine.id,units:{scout:6,guard:4,fang:2},chance:100,loot:{gold:40,wood:0,materials:{ore:1}},start:Math.round(start),there:Math.round(start+road),leave:Math.round(start+road+work),end:Math.round(start+2*road+work)};
}
// The palace: nobody's, or held by a clan with a crest. --palace 0..8, --clan NAME, --battle 1 for a fresh fight.
const crest={n:Number(arg("palace",0)),battle:!!Number(arg("battle",0))};
function forts(){
 const now=Date.now(),army=(k,c,h,start,there)=>({k,c,n:k==="me"?"Wolf":k,h,u:{scout:3,guard:4,fang:3},a:k==="me"?Number(arg("strength",60)):60,d:80,start,there,r:Number(arg("roll",7)),f:0});
 return {me:"me",clan:"ours",forts:[1,2,3,4].map(id=>({id,state:id>1?{}:{palace:true,clan:crest.n?"held":null,since:now-5*36e5,paid:now,truce:0,tired:0,squads:crest.n?[army("k0","held",others[0]?.home??home,now-9e6,now-8e6)]:[],
  coming:mates.siege?[army("me","ours",home,mates.siege.start,mates.siege.there),...(mates.more??[]).map((m,i)=>({...army("me","ours",home,m.start,m.there),w:i+1}))]:scene==="crowd"?others.slice(1,5).map((o,i)=>army(o.key,i%2?"held":"ours",o.home,now-(4+i)*MIN,now+(1+i)*MIN)):[],gone:[],log:crest.battle?[{at:now-30000,name:"Wolf1",clan:"Red Fang",won:true}]:[]}})),
  clans:[{id:"held",name:arg("clan","Red Fang"),crest:crest.n||1},{id:"ours",name:"Grey Moon",crest:2}],members:[...others.slice(0,5).map((o,i)=>({k:o.key,c:i%2?"ours":"held",n:o.name})),{k:"me",c:"ours",n:"Wolf"}]};
}
// Banners of the clans; a scene may fill them in.
const mates={me:null,clans:{}};
const requests={},refused=[];let acts=[];
const tx={lockCharacter:async()=>({rules:DEFAULT_RULES,state:{energy,energyAt:Date.now(),health:240,healthAt:Date.now(),totalXp:10500}}),serverTime:()=>Date.now(),readReceipt:()=>null,insertReceipt:()=>{},saveState:()=>{},readEquipmentBonuses:async()=>({strength:0,defense:0,endurance:0}),readLair:async()=>structuredClone(lair),saveLair:async v=>{lair=structuredClone(v);},readStrikes:async()=>[],readStock:async()=>({}),creditGold:async()=>{},gainMaterial:async()=>{},debitGold:async()=>{},debitCrystals:async()=>{},takePlace:async()=>true,lockWorld:async()=>[],lockHomes:async()=>others.map(o=>o.home),countHomes:async()=>({here:1,all:1})};
const act=createLairService({random:()=>.42,verifySession:async()=>({provider:"telegram",subject:"1"}),store:{transaction:(_,f)=>f(tx)}});
const world=createMapService({verifySession:async()=>({provider:"telegram",subject:"1"}),memory:memoryOf(()=>({now:Date.now(),players:[...others.map(o=>({...o,subject:o.key,build:null,struck:null,squad:null,boss:null,clan:o.clan??null,role:null,march:o.march??null,strike:o.strike??null,shield:o.shield??null,fire:o.fire??0})),{key:"me",subject:"1",name:"Wolf",den:3,build:null,home,shield:null,struck:null,fire:lair.map.fire??0,march:lair.army.march,strike:null,squad:null,boss:null,clan:mates.me??null,role:mates.me?"member":null}],clans:mates.clans,taken:[],forts:forts()}))});
function snapshot(){
 const now=Date.now(),D=864e5,day=Math.floor(now/D),week=day-((day+3)%7),p=progression(10500);
 const character={gameId:"11111111-1111-4111-8111-111111111111",form:"black",nickname:"Wolf",appearanceStage:[1,11,21,31,41,51,61,71,81,91,100].filter(x=>x<=p.level).length,level:p.level,energy,maxEnergy:100,health:Math.min(200,p.stats.health),maxHealth:p.stats.health,totalXp:10500,xpIntoLevel:p.xpIntoLevel,xpToNext:p.xpToNext,strength:p.stats.strength,defense:p.stats.defense,endurance:p.stats.endurance,serverTime:now,...(({nextEnergyInMs,fullEnergyInMs})=>({nextEnergyInMs,fullEnergyInMs}))(energyClock({energy,energyAt:now-60000},now,energyRules(DEFAULT_RULES,{levels:{den:3}})))};
 const quests=[["daily_hunts",3,15,0,30],["daily_wins",2,20,0,40],["weekly_hunts",20,100,1,150],["weekly_wins",15,150,2,200]].map(([id,target,gold,crystals,xp])=>{const d=id.startsWith("daily"),s=(d?day:week)*D;return {id,startMs:s,endMs:s+(d?1:7)*D,progress:0,target,complete:false,reward:{gold,crystals,xp},eventKey:"quest:"+id+":"+s,claimed:false};});
 const mats={hide:20,bone:9,fang:3,ore:0,essence:0,meat:12,claw:3,trophy:1};
 return {character,snapshot:{version:2,character,wallet:{gold:900,crystals:5},inventory:{items:[],bonuses:{strength:0,defense:0,endurance:0},stats:{health:p.stats.health,strength:p.stats.strength,defense:p.stats.defense,endurance:p.stats.endurance,mitigationPercent:0}},materials:mats,potions:{health:0,energy:0},daily:{utcDay:new Date(now).toISOString().slice(0,10),lastClaim:null},quests,achievements:[],bosses:{forest_guardian:0,blood_fang:0,cursed_werewolf:0,ancient_alpha:0,dark_lord:0},wilds:{...hunterView({xp:130,kills:{}},mats),mend:healthClock({health:Math.min(200,p.stats.health),healthAt:now,totalXp:10500},now).fullHealthInMs,remedies:{health_small:3,health_medium:1,health_large:0,health_great:0,health_imperial:0}},lair:lairView(cleanLair(lair),now,p.level,{strength:18,defense:8,endurance:14},undefined,{map:true,threats:[],defense:()=>({own:45,help:300})})}};
}
const files=createRenderAlphaServer({enabled:true,origin:"https://fixture.onrender.com",handle:async()=>new Response("{}"),deriveRateKey:()=>"x"});
await new Promise(r=>files.listen(0,"127.0.0.1",r));const base="http://127.0.0.1:"+files.address().port;
export const browser=await playwright.chromium.launch({headless:job!=="open",args:["--enable-unsafe-swiftshader","--enable-precise-memory-info","--js-flags=--expose-gc"]});
export const missing=[],errors=[];let offline=false;
export async function visit({calm=false,size={width,height},webgl=true,use=mode,delay=0,scale=dpr,video}={}){
 const context=await browser.newContext({viewport:size,hasTouch:true,isMobile:true,deviceScaleFactor:scale,reducedMotion:calm?"reduce":"no-preference",...(video?{recordVideo:{dir:video,size}}:{})}),page=await context.newPage();page.setDefaultTimeout(8000);
 page.on("pageerror",e=>errors.push(e.message));
 await page.addInitScript(({lang,use,webgl})=>{
  try{localStorage.setItem("clan-empire.language",lang);localStorage.setItem("clan-empire:map-render",JSON.stringify(use==="webgl"?"webgl":""));}catch{/* no storage */}
  window.Telegram={WebApp:new Proxy({initData:"user=x&hash="+"a".repeat(64),isFullscreen:false,isVersionAtLeast:()=>true},{get:(o,k)=>k in o?o[k]:typeof k==="string"?()=>{}:undefined})};
  const get=HTMLCanvasElement.prototype.getContext;window.__canvases=[];HTMLCanvasElement.prototype.getContext=function(kind,...a){if(!webgl&&/webgl/.test(kind))return null;const c=get.call(this,kind,...a);if(!this.__seen){this.__seen=true;window.__canvases.push(new WeakRef(this));}return c;};
  // One picture of the map begins with its background; the interval between two of them is what the player sees.
  window.__paints=[];window.__work=[];window.__land=[];let now=false;
  for(const name of ["fillRect","clearRect"]){const old=CanvasRenderingContext2D.prototype[name];CanvasRenderingContext2D.prototype[name]=function(x,y,w,h){if(!now&&!x&&!y&&w>300&&this.canvas.className==="world-land"){now=true;window.__paints.push(performance.now());}return old.call(this,x,y,w,h);};}
  const raf=window.requestAnimationFrame;window.requestAnimationFrame=f=>raf(t=>{const a=performance.now();now=false;f(t);if(now)window.__work.push(performance.now()-a);});
 },{lang,use,webgl});
 await page.route("**/*",async r=>{
  const u=new URL(r.request().url()),x=u.pathname,J=(o,status=200)=>r.fulfill({status,contentType:"application/json",body:JSON.stringify(o)});
  if(u.origin!==O||offline)return r.abort();if(delay)await new Promise(f=>setTimeout(f,delay));
  if(x.endsWith("/config.json"))return J({enabled:true,apiOrigin:O});
  if(x.startsWith("/v1/")){
   requests[x]=(requests[x]??0)+1;const body=r.request().postDataJSON?.()??{};
   try{
    if(x.endsWith("login"))return J({session:{token:"X".repeat(43),expiresAt:new Date(Date.now()+36e5).toISOString()}});
    if(x.endsWith("presence/ping"))return J({presence:{online:7,invite:"Abc_123-xyzABCDE"}});
    if(x.endsWith("character/read"))return J({character:snapshot().character});
    if(x.endsWith("read-v2"))return J({snapshot:snapshot().snapshot});
    if(x.endsWith("shop/catalog"))return J({catalog:SHOP_CATALOG});
    if(x.endsWith("map/read"))return J({map:await world({proof:"x",area:body.area})});
    if(x.endsWith("lair/act")){acts.push(body);return J({lair:await act(body)});}
   }catch(e){refused.push(e.message);return J({error:e.message},409);}
   return J({ok:true});
  }
  const f=await fetch(base+x);if(!f.ok)missing.push(x);let data=Buffer.from(await f.arrayBuffer());
  if(x.endsWith("/map-view.mjs"))data=Buffer.from(String(data).replace(/if\(land\.draw\((.*?)\)\)dirty=true;/,"{const _a=performance.now();if(land.draw($1))dirty=true;window.__land.push(performance.now()-_a);}"));
  return r.fulfill({status:f.status,body:data,contentType:f.headers.get("content-type"),headers:{"content-security-policy":f.headers.get("content-security-policy")??""}});
 });
 if(cpu>1)await (await context.newCDPSession(page)).send("Emulation.setCPUThrottlingRate",{rate:cpu});
 const began=Date.now();await page.goto(O+"/clan-empire-test/",{waitUntil:"commit"});
 await page.waitForFunction(()=>document.querySelector("#splash")?.hidden!==false&&document.querySelector("#home-dock button")?.checkVisibility(),null,{timeout:25000}).catch(async e=>{console.log(await page.evaluate(()=>document.body.innerText.slice(0,300)),errors,missing,requests);throw e;});
 return {context,page,camp:Date.now()-began};
}
export const openMap=async page=>{const a=Date.now();await page.evaluate(()=>{window.__paints.length=0;document.querySelector("#home-dock button").click();});await page.waitForFunction(()=>window.__paints.length>0,null,{timeout:60000,polling:16});const first=Date.now()-a;return first;};
export const settled=async page=>{await page.waitForTimeout(1200);await page.waitForFunction(()=>{const n=window.__land.slice(-6);return n.length>5&&Math.max(...n)<4;},null,{timeout:20000,polling:200}).catch(()=>{});};
export const world0={mates,crest,home,mine,others,acts,requests,refused,G,MW,setOffline:v=>{offline=v;},lair:()=>lair,origin:O};
const pick=(l,p)=>l.length?[...l].sort((a,b)=>a-b)[Math.min(l.length-1,Math.floor(l.length*p))]:0,r1=n=>Math.round(n*10)/10;
// The same road for the camera every time: circles under a finger, and the zoom goes in and out.
export const drive=(page,ms)=>page.evaluate(ms=>new Promise(done=>{
 const c=document.querySelector("canvas.world-land"),b=c.getBoundingClientRect(),cx=b.left+b.width/2,cy=b.top+b.height/2;
 const send=(type,x,y)=>c.dispatchEvent(new PointerEvent(type,{pointerId:7,clientX:x,clientY:y,bubbles:true}));
 window.__paints.length=window.__work.length=window.__land.length=0;const t0=performance.now();let last=0;send("pointerdown",cx+90,cy);
 (function go(){const t=performance.now()-t0;if(t>ms){send("pointercancel",cx,cy);done({paints:window.__paints.slice(),work:window.__work.slice(),land:window.__land.slice()});return;}
  const a=t/1400;send("pointermove",cx+Math.cos(a)*90+Math.sin(t/9000)*50,cy+Math.sin(a)*110);
  if(t-last>100){last=t;c.dispatchEvent(new WheelEvent("wheel",{deltaY:Math.sin(t/4000*Math.PI)*22,clientX:cx,clientY:cy,bubbles:true,cancelable:true}));}
  requestAnimationFrame(go);})();
}),ms);
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 const print=o=>console.log(JSON.stringify({mode,scene,size:`${width}x${height}`,dpr,cpu,...o}));
 phase("out");
 if(job==="open"){const {page}=await visit();await openMap(page);console.log("The map is open. Close the window to finish.");await page.waitForEvent("close",{timeout:0});}
 if(job==="frames"){
  const {page,context}=await visit();await openMap(page);await settled(page);await drive(page,8000);
  for(let i=0;i<runs;i++){const d=await drive(page,seconds*1000),gaps=d.paints.slice(1).map((t,i)=>t-d.paints[i]);print({run:i+1,frames:gaps.length,median:r1(pick(gaps,.5)),p95:r1(pick(gaps,.95)),worst:r1(Math.max(...gaps)),paint50:r1(pick(d.work,.5)),paint95:r1(pick(d.work,.95)),land50:r1(pick(d.land,.5)),land95:r1(pick(d.land,.95)),sharp:await page.evaluate(()=>{const c=document.querySelector("canvas.world-land");return c.width/c.clientWidth;}),webgl:await page.evaluate(()=>!!document.querySelector(".world-floor"))});}
  // At rest: how often the picture is drawn without a finger.
  await page.evaluate(()=>{window.__paints.length=0;});await page.waitForTimeout(5000);print({job:"rest",paintsPerSecond:r1(await page.evaluate(()=>window.__paints.length)/5)});await context.close();
 }
 if(job==="cold"){const camp=[],map=[],files=[];for(let i=0;i<runs;i++){const v=await visit({delay:Number(arg("delay",0))});camp.push(v.camp);files.push(await v.page.evaluate(()=>performance.getEntriesByType("resource").filter(e=>/mjs/.test(e.name)).length));if(Number(arg("wait",0)))await v.page.waitForTimeout(Number(arg("wait")));map.push(await openMap(v.page));await v.context.close();}print({job,camp:pick(camp,.5),map:pick(map,.5),files:files[0],all:[camp,map]});}
 if(job==="memory"){
  const {page,context}=await visit(),cdp=await context.newCDPSession(page),look=async()=>{await page.evaluate(()=>window.gc?.());await cdp.send("HeapProfiler.collectGarbage");const m=Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(x=>[x.name,x.value]));return {heapMB:r1(m.JSHeapUsedSize/1048576),listeners:m.JSEventListeners,nodes:m.Nodes,...await page.evaluate(()=>{const l=window.__canvases.map(w=>w.deref()).filter(Boolean);return {canvases:l.length,canvasMB:Math.round(l.reduce((n,c)=>n+c.width*c.height*4,0)/1048576),floors:document.querySelectorAll(".world-floor").length};})};};
  await cdp.send("Performance.enable");const cycle=async()=>{await openMap(page);await page.waitForTimeout(700);await page.evaluate(()=>document.querySelector("#home-dock button").click());await page.waitForTimeout(200);};
  for(let i=0;i<3;i++)await cycle();print({after:3,...await look()});for(let i=0;i<20;i++)await cycle();print({after:23,...await look()});await context.close();
 }
 if(errors.length||missing.length)console.log(JSON.stringify({errors:errors.slice(0,5),missing:missing.slice(0,5)}));
 await browser.close();files.close();process.exit(0);
}
export const finish=async()=>{await browser.close();files.close();};
