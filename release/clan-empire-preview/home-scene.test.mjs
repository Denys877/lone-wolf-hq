import test from "node:test";
import assert from "node:assert/strict";
import {access,readFile} from "node:fs/promises";
import {SCENE,SPOTS,GLOWS,SIDES,campFrame,campGlow,campHome,campStage,denLevel,mountSides} from "./camp-scene.mjs";
import {renderQuestBoard} from "./quest-view.mjs";
import {TRAIL} from "./camp-guest.mjs";
import {wolfLayers,campLayers,campSeat,campWolf,campBag,portraitWolf,fightLayers,fightWolf} from "./wolf-gear.mjs";
import {homeBadges,mountHome,showView} from "./home-scene.mjs";
import {setupBackButton} from "./closed-alpha-bootstrap.mjs";
test("badges point at a waiting gift, an unfinished hunt and open first steps",()=>{
 const daily={utcDay:"2026-12-26",lastClaim:null};
 assert.deepEqual(homeBadges({snapshot:{daily},state:{},claimed:false,steps:[true,false]}),{hero:"",clan:"",lair:"",daily:"🎁",quests:"",guide:"!",map:"",fire:"",hunt:""});
 assert.deepEqual(homeBadges({snapshot:{daily,wilds:{run:{}}},state:{},claimed:true,steps:[true]}),{hero:"",clan:"",lair:"",daily:"",quests:"",guide:"",map:"",fire:"",hunt:"!"});
 assert.equal(homeBadges({snapshot:{},state:{result:{ongoing:true}},claimed:false,steps:[]}).hunt,"!");
 assert.equal(homeBadges({snapshot:{},state:{},claimed:false,steps:[],clan:true}).clan,"!");
 assert.equal(homeBadges({snapshot:{},state:{},claimed:false,steps:[]}).daily,"");
 const note=(q,on=true)=>homeBadges({snapshot:{quests:[q],wilds:on?{quests:true}:{}},state:{},claimed:true,steps:[]}).quests;
 assert.deepEqual([note({complete:true,claimed:false}),note({complete:true,claimed:true}),note({complete:false,claimed:false}),note({complete:true,claimed:false},false)],["🎁","","",""]);
 const lair=(l,now)=>homeBadges({snapshot:{lair:l},state:{},claimed:true,steps:[],now}).lair;
 assert.equal(lair({founded:false}),"!");assert.equal(lair({founded:true,army:{raid:null}},5),"");
 assert.equal(lair({founded:true,army:{raid:{end:9}}},5),"");assert.equal(lair({founded:true,army:{raid:{end:9}}},9),"!");
});
test("pages without the home markup keep working; unknown windows are ignored",()=>{
 assert.equal(mountHome({doc:{getElementById:()=>null}}),null);
 const doc={body:{dataset:{}},querySelector:()=>null};showView(doc,"shop");assert.equal(doc.body.dataset.view,undefined);
 doc.body.dataset.view="home";showView(doc,"toString");assert.equal(doc.body.dataset.view,"home");
});
test("Telegram Back leads from a window to the scene and is hidden there",()=>{
 const on={};let click,visible=null;
 const doc={body:{dataset:{view:"home"}},querySelector:()=>null,querySelectorAll:()=>[{open:true}],addEventListener:(k,f)=>{on[k]=f;},dispatchEvent:e=>on[e.type]?.(e),defaultView:{Event:class{constructor(type){this.type=type;}},scrollTo(){}}};
 setupBackButton(doc,{isVersionAtLeast:()=>true,BackButton:{show(){visible=true;},hide(){visible=false;},onClick(f){click=f;}}});
 on.toggle();assert.equal(visible,false);
 showView(doc,"shop");assert.equal(visible,true);
 click();assert.equal(doc.body.dataset.view,"home");assert.equal(visible,false);
});

test("every camp object stays inside the picture and opens a real window",async()=>{
 const source=await readFile(new URL("./home-scene.mjs",import.meta.url),"utf8");
 for(const s of SPOTS){
  const [l,t,r,b]=s.box;
  assert.ok(l>=0&&t>=0&&l<r&&t<b&&r<=SCENE.width&&b<=SCENE.height,s.id);
  // Every object is wide and tall enough for a finger on the smallest phone (292 px of camp above the players).
  const least=44/campFrame(320,292).scale;assert.ok(r-l>=least&&b-t>=least,s.id+" is big enough to tap");
  if(s.at){
   // Low screens show only this band of the painting: every mark must be in it.
   const [x,y]=s.at;assert.ok(x%32===0&&y%32===0,s.id+" is on the grid");
   assert.ok(x>0&&x<SCENE.width&&y-30>=SCENE.top&&y+30<=SCENE.top+SCENE.visible,s.id);
  }
  if(s.id!=="fire")assert.match(source,new RegExp("const views=\\[.*\""+s.id+"\""),s.id);
  if(!["hero","bag"].includes(s.id))for(const name of ["lair","shop","craft","clan"].includes(s.id)?[0,2,3].map(n=>s.id+"-"+n):[s.id]){assert.equal(GLOWS[name].length,4);await access(new URL(campGlow(name),import.meta.url));}
 }
 await access(new URL(campGlow("eyes"),import.meta.url));
 // A mark may only sit on an object that shows one.
 for(const id of Object.keys(homeBadges({snapshot:{},state:{},claimed:true,steps:[]})))assert.ok(SPOTS.find(s=>s.id===id).at,id);
 assert.equal(new Set(SPOTS.map(s=>s.id)).size,SPOTS.length);
});
test("the painting follows the den and fits any screen; the wolf wears exactly what is equipped",async()=>{
 const den=level=>({founded:true,buildings:[{id:"den",level}]});
 assert.deepEqual([undefined,{founded:false},den(1),den(2),den(3),den(4),den(9),den(10)].map(campStage),[0,0,0,0,0,2,2,3]);
 // Nothing stands there before the lair is founded; a founded one always has a roof.
 assert.deepEqual([undefined,{founded:false},{founded:true},den(1),den(2),den(3),den(4)].map(campHome),[null,null,"tent","tent","hut","hut",null]);assert.equal(denLevel({founded:false,buildings:[{id:"den",level:1}]}),0);
 for(const [w,h] of [[320,340],[360,520],[390,640],[402,703],[430,760],[360,720],[844,330],[1280,640]]){
  const f=campFrame(w,h),bottom=f.top+SCENE.height*f.scale;
  assert.ok(f.top<=SCENE.over*f.scale+.01&&bottom>=h-.01,"no gap "+w+"x"+h);
  assert.ok(f.top>=-SCENE.top*f.scale-.01&&(SCENE.top+SCENE.visible)*f.scale+f.top<=h+.01,"band visible "+w+"x"+h);
 }
 const slots=["armor","amulet","boots","gloves","weapon","helmet","shield"],worn=rarity=>slots.map(slot=>({slot,rarity,equipped:true}));
 assert.deepEqual(wolfLayers([]).map(l=>l.name),["body",null,null,null,"hand",null,null]);
 assert.deepEqual(wolfLayers([...worn("rare").map(i=>({...i,equipped:false})),{slot:"weapon",rarity:"epic",equipped:true},{slot:"ring",rarity:"epic",equipped:true},{slot:"boots",rarity:"../x",equipped:true}]).map(l=>l.name),["body",null,null,null,"weapon_epic",null,null]);
 const helmet={slot:"helmet",rarity:"rare",equipped:true};
 assert.equal(wolfLayers([helmet])[0].name,"body-h");assert.equal(wolfLayers(worn("epic"))[0].name,"armor_epic-h");assert.equal(campLayers([helmet])[0].name,"body");
 await access(new URL(portraitWolf("black","body-h"),import.meta.url));await access(new URL(portraitWolf("silver","body-h"),import.meta.url));
 for(const form of ["black","silver","shadow","marked"])for(const set of [[],...["common","uncommon","rare","epic","legendary"].map(worn)])for(const {name} of wolfLayers(set))if(name)await access(new URL(portraitWolf(form,name),import.meta.url));
 // Gloves put steel on both hands, with or without a sword; without them both are paws.
 const hold=(...on)=>wolfLayers(worn("rare").filter(i=>on.includes(i.slot))).find(l=>l.slot==="weapon").name;
 assert.equal(hold("weapon"),"weapon_rare");assert.equal(hold("weapon","helmet"),"weapon_rare");assert.equal(hold("weapon","gloves"),"weapon_rare-g");assert.equal(hold("weapon","armor"),"weapon_rare");assert.equal(hold("armor"),"hand");assert.equal(hold("gloves"),"hand-g");
 for(const form of ["black","silver","shadow","marked"])assert.equal(portraitWolf(form,"hand-g"),"./assets/characters/wolf/gear/black/hand-g.webp");
 assert.deepEqual(campLayers([]).map(l=>l.name),["body",null,null,null,null,null,null]);
 assert.deepEqual(campLayers(worn("epic")).map(l=>l.name),["armor_epic-bh","amulet_epic","boots_epic","lap-armor_epic-g","weapon_epic","gloves_epic-h","top-armor_epic"]);
 // Without a sword the wolf keeps its plain gloves and nothing is drawn over them.
 assert.deepEqual(campLayers(worn("rare").filter(i=>i.slot!=="weapon")).map(l=>l.name),["armor_rare-bg","amulet_rare","boots_rare",null,null,"gloves_rare",null]);
 assert.equal(campLayers(worn("rare").filter(i=>i.slot!=="gloves")).at(-1).name,null);
 for(const form of ["black","silver","shadow","marked"])for(const rarity of ["common","uncommon","rare","epic","legendary"])for(let set=0;set<128;set++)
  for(const {name} of campLayers(worn(rarity).filter((_,i)=>set>>i&1)))if(name)await access(new URL(campWolf(form,name),import.meta.url));
 // The log lies under the wolf as a picture of its own, so the light never takes it in.
 assert.equal(campSeat("marked",[]),"./assets/scenes/wolf/black-log-body.webp");assert.equal(campSeat("shadow",worn("epic")),"./assets/scenes/wolf/silver-log-armor_epic.webp");
 for(const form of ["black","silver","shadow","marked"])for(const set of [[],...["common","uncommon","rare","epic","legendary"].map(worn)])await access(new URL(campSeat(form,set),import.meta.url));
 const scene=await readFile(new URL("./camp-scene.mjs",import.meta.url),"utf8"),css=await readFile(new URL("./home.css",import.meta.url),"utf8");
 assert.match(css,/\.camp-wolf>div\{position:absolute;inset:0\}/,"the line of a helmet needs a sheet of full size");
 assert.match(scene,/hero:\[figure,guard\]/);assert.ok(scene.indexOf('"camp-seat"')<scene.indexOf('"camp-wolf"'));assert.doesNotMatch(css,/camp-seat[^{]*\.camp-(?:lit|hello)/);
 for(const n of [0,2,3])for(const path of ["./assets/scenes/camp-"+n+".webp",campBag])await access(new URL(path,import.meta.url));
});

test("the click flash of ordinary buttons never frames an object of the camp",async()=>{
 const code=await readFile(new URL("./closed-alpha-bootstrap.mjs",import.meta.url),"utf8");
 assert.match(code,/if\(!control\.matches\("\.camp-spot,\.fold-key"\)\)control\.animate/);
 assert.equal(code.split("control.animate").length,2);
});

test("beside the camp lies more land, fetched only by a screen that has room for it",async()=>{
 const source=await readFile(new URL("camp-scene.mjs",import.meta.url),"utf8"),css=await readFile(new URL("desk.css",import.meta.url),"utf8"),home=await readFile(new URL("home.css",import.meta.url),"utf8");
 for(const stage of [0,2,3])for(const side of SIDES){
  const art=await readFile(new URL("assets/scenes/camp-"+stage+"-"+side+".webp",import.meta.url));
  assert.equal(art.toString("ascii",12,16),"VP8X");assert.ok(art[20]&16,"feathered alpha overlap");
  assert.deepEqual([art.readUIntLE(24,3)+1,art.readUIntLE(27,3)+1],[1408,SCENE.height]);assert.ok(art.length<300*1024,"desktop wing remains lightweight");
 }
 const asked=[],nodes=[],doc={createElement:tag=>{const n={tag,kids:[],replaceChildren(...k){n.kids=k;}};if(tag==="img")Object.defineProperty(n,"src",{set(v){asked.push(v.split("/").pop());nodes.push(n);}});return n;}};
 const marks={},sides=mountSides({doc,track:{classList:{toggle:(k,on)=>{marks[k]=on;}}},back:{after(){}}});
 // An upright phone with open panels is filled by the painting alone; with the
 // panels folded it shows the same width of the camp and more sky over it.
 for(const [w,h] of [[320,340],[360,520],[390,580]]){sides.at(2);sides.frame(campFrame(w,h));}
 assert.deepEqual(asked,[]);
 for(const [w,h] of [[360,660],[390,640],[402,703],[430,760]]){const f=campFrame(w,h);assert.ok(f.left===0&&f.top>1&&f.scale===w/SCENE.width,w+"x"+h);sides.frame(f);}
 assert.deepEqual(asked.splice(0),["camp-2-over.webp"]);nodes.splice(0)[0].onload();
 for(const stage of [0,2,3]){
  const art=await readFile(new URL("assets/scenes/camp-"+stage+"-over.webp",import.meta.url));
  assert.equal(art.toString("ascii",12,16),"VP8 ");assert.deepEqual([art.readUInt16LE(26)&16383,art.readUInt16LE(28)&16383],[SCENE.width,SCENE.over]);assert.ok(art.length<20*1024);
 }
 assert.equal(marks["camp-narrow"],false);assert.equal(marks["camp-wide"],false);
 const wide=campFrame(1440,644);sides.frame(wide);
 assert.deepEqual(asked.sort(),["camp-2-left.webp","camp-2-right.webp"]);assert.equal(marks["camp-narrow"],true);
 nodes[0].onload();assert.equal(marks["camp-narrow"],true);assert.equal(marks["camp-wide"],false);nodes[1].onload();assert.equal(marks["camp-narrow"],false);assert.equal(marks["camp-wide"],true);
 sides.frame(wide);assert.equal(asked.length,2);
 // A resize back to a phone must not cover the original art with the broad feather.
 sides.frame(campFrame(390,640));assert.equal(marks["camp-wide"],false);assert.equal(marks["camp-narrow"],false);
 sides.frame(wide);assert.equal(marks["camp-wide"],true);assert.equal(asked.length,2);
 // Do not show wings of the old stage while the new stage is fetched.
 sides.at(3);assert.equal(marks["camp-wide"],false);assert.equal(marks["camp-narrow"],true);assert.equal(asked.length,4);
 nodes[2].onload();assert.equal(marks["camp-wide"],false);
 sides.at(2);assert.equal(marks["camp-wide"],true);nodes[3].onload();assert.equal(marks["camp-wide"],true);
 sides.at(3);assert.equal(asked.length,6);assert.equal(marks["camp-wide"],false);
 nodes[4].onload();nodes[5].onload();assert.equal(marks["camp-wide"],true);
 assert.match(home,/\.camp-side\{[^}]*width:137\.5%[^}]*display:none/);assert.match(home,/\.camp-wide \.camp-side\{display:block\}/);
 // The land reaches the edges of an ordinary computer screen under the strip of players.
 for(const [w,h] of [[1200,664],[1440,764],[1920,944],[2560,1304]])assert.ok(campFrame(w,h).left<=SCENE.width*campFrame(w,h).scale,w+"x"+h);
 assert.match(css,/body\[data-view=home\][^{]*#camp/);assert.match(source,/sides\.frame\(f\)/);
});

test("the tracks of the night guest lie on free ground every phone shows",()=>{
 const [l,t,r,b]=TRAIL.box,least=44/campFrame(320,292).scale;
 assert.ok(r-l>=least&&b-t>=least&&b<=SCENE.top+SCENE.visible);
 for(const s of SPOTS)assert.ok(s.box[2]<=l||s.box[0]>=r||s.box[3]<=t||s.box[1]>=b,"clear of "+s.id);
 assert.ok(TRAIL.at.every(n=>n%32===0));
});

test("the camp board has two buttons that never share a point; the notes pay only what is ready",async()=>{
 const [map,quests]=["map","quests"].map(id=>SPOTS.find(s=>s.id===id).box);
 assert.ok(map[3]<=quests[1]&&map[0]===quests[0]&&map[2]===quests[2]);
 const node=tag=>({tag,children:[],textContent:"",append(...n){this.children.push(...n);},replaceChildren(...n){this.children=n;},setAttribute(){}}),root={...node("section"),ownerDocument:{createElement:node}};
 const all=n=>[n,...n.children.flatMap(all)],list=[["daily_hunts",3,3],["daily_wins",0,2],["weekly_hunts",7,20],["weekly_wins",1,15]].map(([id,progress,target])=>({id,progress,target,reward:{gold:15,crystals:2,xp:30}}));
 for(const lang of ["ru","uk","en","fr","zh","ar"]){
  renderQuestBoard(root,list,lang);const nodes=all(root);
  assert.equal(root.hidden,false);assert.equal(nodes.filter(n=>n.tag==="progress").length,4);assert.equal(nodes.filter(n=>n.tag==="button").length,0);
  assert.equal(nodes.filter(n=>n.className==="quest-full").length,1);
  const ran=[];renderQuestBoard(root,list,lang,{run:id=>ran.push(id)});const [take,...none]=all(root).filter(n=>n.tag==="button");assert.equal(none.length,0);take.onclick();take.onclick();assert.deepEqual(ran,["daily_hunts"]);
  assert.ok(!all(root).some(n=>/Крист|Крис|rystal|💎/.test(n.textContent)));
  for(const claim of [{run(){},fighting:true},{run(){},disabled:true}]){renderQuestBoard(root,list,lang,claim);assert.equal(all(root).find(n=>n.tag==="button").disabled,true);}
  assert.ok(!all(root).some(n=>/🌙/.test(n.textContent)));renderQuestBoard(root,list,lang,{run(){},dust:true});assert.equal(all(root).filter(n=>/🌙 (15|1)( |分|小)/.test(n.textContent)).length,list.length);
  renderQuestBoard(root,list.map(q=>({...q,claimed:true})),lang,{run(){}});assert.equal(all(root).filter(n=>n.tag==="button").length,0);assert.ok(!nodes.some(n=>/Крист|Крис|Crystal/.test(n.textContent)));
 }
 renderQuestBoard(root,undefined,"ru");assert.equal(root.hidden,true);assert.equal(root.children.length,0);
});
test("no moving part of the camp takes a name of the shared shader head",async()=>{
 // A clash stops the whole shader, and without an error on the screen: the wind once stood still for that reason.
 const {noise}=await import("./camp-motion.mjs"),{readFile,readdir}=await import("node:fs/promises");
 const shared=[...noise.matchAll(/(?:uniform|varying) \w+ ([^;]+);/g)].flatMap(m=>m[1].split(","));assert.deepEqual(shared,["p","t","g","on","w","own"]);
 let seen=0;const here=new URL(".",import.meta.url);
 for(const file of await readdir(here)){
  if(!/^camp-.*\.mjs$/.test(file)||file==="camp-motion.mjs")continue;
  for(const [,list] of (await readFile(new URL(file,here),"utf8")).matchAll(/uniform \w+ ([^;]+);/g)){seen++;for(const n of list.split(","))assert.ok(!shared.includes(n.trim()),file+": "+n);}
 }
 assert.equal(seen,2);
});
test("a free track of the wolf shows a mark, and the trails have words in every language",async()=>{
 const {pathWords}=await import("./paths-view.mjs"),{SKILLS}=await import("./path-world.mjs"),{wardWords}=await import("./ward-view.mjs");
 const hero=(points,used)=>homeBadges({snapshot:{lair:{founded:true,paths:{points,used}}},state:{},claimed:true,steps:[]}).hero;
 assert.deepEqual([hero(2,1),hero(2,2),hero(0,0)],["!","",""]);
 for(const l of ["ru","uk","en","fr","zh","ar"]){assert.deepEqual(Object.keys(pathWords(l)).sort(),Object.keys(pathWords("ru")).sort());for(const id of Object.keys(SKILLS))assert.equal(pathWords(l)[id].length,2);assert.deepEqual(Object.keys(wardWords(l)),Object.keys(wardWords("ru")));}
});
test("in a fight the wolf stands in a stance of its own, dressed in what is equipped",async()=>{
 const worn=(rarity,...slots)=>slots.map(slot=>({slot,rarity,equipped:true})),all=["armor","boots","helmet","shield","weapon","gloves"];
 for(const form of ["black","silver","shadow","marked"])for(const set of [[],...["common","uncommon","rare","epic","legendary"].flatMap(r=>[worn(r,...all),worn(r,"gloves")])])for(const {name} of fightLayers(form,set))await access(new URL(fightWolf(name),import.meta.url));
 assert.deepEqual(fightLayers("black",worn("epic",...all)).map(l=>l.name),["armor_epic","boots_epic","helmet_epic","shield_epic","weapon_epic","gloves_epic"]);
 assert.deepEqual(fightLayers("silver",[]).map(l=>l.name),["she_armor_common","she_paws_silver","she_boots_common","she_head_silver","she_fist_common","she_gloves_common"]);
 assert.deepEqual(fightLayers("shadow",[...worn("rare","helmet"),...worn("epic","weapon")]).map(l=>l.name),["she_armor_common","she_paws_shadow","she_boots_common","she_nape_shadow","she_helmet_rare","she_ears_shadow","she_fist_common","she_weapon_epic","she_gloves_common"]);
 // The she-wolves have helmets of their own, with a shield as well as without.
 for(const form of ["silver","shadow"])assert.deepEqual(fightLayers(form,worn("rare",...all)).map(l=>l.name),["armor_rare","boots_rare","her_nape_"+form,"her_helmet_rare","her_ears_"+form,"shield_rare","weapon_rare","gloves_rare"]);
 for(const form of ["black","marked"])assert.ok(fightLayers(form,worn("rare",...all)).some(l=>l.name==="helmet_rare"));
 // A he-wolf without a shield raises his own bent arm, the she-wolves have a painting of their own; with a shield all stand as before.
 for(const form of ["black","marked"])assert.deepEqual(fightLayers(form,[...worn("rare","armor"),...worn("epic","gloves")]).map(l=>l.name).slice(0,4),["armor_rare","arm_cut","arm_rare","fist_epic"]);
 for(const form of ["silver","shadow"])assert.ok(!fightLayers(form,[]).some(l=>/^(arm|fist)_/.test(l.name)));
 for(const form of ["black","silver","shadow","marked"])assert.ok(!fightLayers(form,worn("rare",...all)).some(l=>/^(arm|fist|she)_/.test(l.name)));
 assert.deepEqual(fightLayers("black",[{slot:"weapon",rarity:"rare",equipped:false}]).filter(l=>l.slot==="weapon"),[]);
});
test("the bar of players goes down behind its arrow and the choice is kept",async()=>{
 const {readFile}=await import("node:fs/promises"),read=f=>readFile(new URL(f,import.meta.url),"utf8"),[code,css]=await Promise.all([read("./players-panel.mjs"),read("./home.css")]);
 assert.equal(code.match(/fold:"[^"]+",unfold:"[^"]+"/g).length,6);
 assert.match(code,/isOpen\(doc,"camp-players",true\)/);assert.match(code,/remember\(doc,"camp-players"/);
 assert.match(css,/body\[data-players-folded\]\{--pl-bar:0px\}/);assert.match(css,/\.pl-folded>:not\(\.pl-fold\)\{display:none\}/);
 assert.match(css,/body\[data-view=home\] #camp\{min-height:168px\}/);
});
test("a phone held sideways gets the top panel in one row",async()=>{
 const {readFile}=await import("node:fs/promises"),css=await readFile(new URL("./home.css",import.meta.url),"utf8");
 const at=css.indexOf("@media (orientation:landscape) and (max-height:600px) and (min-width:568px) and (pointer:coarse){");assert.ok(at>0);
 const rule=css.slice(at,css.indexOf("\n}\n",at));assert.match(rule,/#home-hud:not\(\[hidden\]\)\{display:flex/);assert.match(rule,/#home-info\{flex:1;display:flex/);
});
test("square keys are small, keep a full touch area, and an open card covers no other frame",async()=>{
 const {readFile}=await import("node:fs/promises"),[home,skin,lair]=await Promise.all(["./home.css","./skin.css","./lair-screen.mjs"].map(f=>readFile(new URL(f,import.meta.url),"utf8")));
 assert.match(home,/#home-rail button\{[^}]*width:44px;height:44px;[^}]*key\.webp\) center\/36px 36px/);assert.match(skin,/\.world-home\)\{[^}]*key\.webp\) center\/36px 36px/);
 assert.match(home,/#world:has\(\.world-card:not\(\[hidden\]\)\) :is\(\.world-log,\.world-aside,\.world-home\)/);assert.match(lair,/lair-cut/);
});
test("the yard fills a phone held sideways, and a finger needs no arrows",async()=>{
 const {readFile}=await import("node:fs/promises"),[home,character]=await Promise.all(["./home.css","./character.css"].map(f=>readFile(new URL(f,import.meta.url),"utf8")));
 const low=home.slice(home.indexOf("@media (orientation:landscape) and (max-height:600px)"));
 assert.match(low,/body\[data-view=lair\] #home-stage\{width:100%\}/);assert.match(low,/\.lair-scene\{aspect-ratio:3138\/1560\}\n\.lair-land\{width:100%\}/);
 assert.match(character,/@media not all and \(hover:hover\) and \(pointer:fine\)\{body\[data-view\] \.lair-panel \.lair-turn\{display:none\}\}/);
});
test("a visited camp hangs the same moon as the own one, with nothing to tap",async()=>{
 const yard=await (await import("node:fs/promises")).readFile(new URL("./camp-yard.mjs",import.meta.url),"utf8");
 assert.match(yard,/moon=mountMoon\(\{doc,track,card:doc\.createElement\("section"\),spot:doc\.createElement\("button"\),sky:eye\.view\.sky\}\)/);
 for(const call of ["moon.picture(stage)","moon.frame(f)","moon.show(now","moon.hide()"])assert.ok(yard.includes(call),call);
});
test("the top panel folds to one line on a phone and the choice is kept",async()=>{
 const {readFile}=await import("node:fs/promises"),[code,css]=await Promise.all(["./home-scene.mjs","./home.css"].map(f=>readFile(new URL(f,import.meta.url),"utf8")));
 assert.equal(code.match(/fold:"[^"]+",unfold:"[^"]+"/g).length,6);assert.match(code,/isOpen\(doc,"camp-hud",true\)/);assert.match(code,/remember\(doc,"camp-hud",!folded\)/);
 assert.match(code,/classList\.toggle\("hud-folded",folded&&!wide\)/);assert.match(css,/\.hud-folded :is\(#home-rail,\.home-who,progress,\.energy-countdown\)\{display:none!important\}/);
});
test("the glow of the tent is whole where the land beside the painting shows, and so is its tap",async()=>{
 const {readFile}=await import("node:fs/promises"),[code,css]=await Promise.all(["./camp-scene.mjs","./home.css"].map(f=>readFile(new URL(f,import.meta.url),"utf8")));
 const shop=SPOTS.find(s=>s.id==="shop");
 for(const n of [0,2,3]){const [l,t,r,b]=GLOWS["shop-"+n];assert.ok(l<800&&r>1300&&r<SCENE.width+SCENE.width/3&&t>=500&&b<=1000);assert.ok(shop.wide.box[2]<=r+32);}
 assert.deepEqual(shop.wide.box.slice(0,2),shop.box.slice(0,2));assert.match(code,/if\(s\.wide\)cut\(b,f\.left>=96\?s\.wide:s\)/);assert.match(css,/\.camp-narrow\{clip-path:inset\(0\)\}/);
});
