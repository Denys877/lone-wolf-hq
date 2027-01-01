import test from "node:test";import assert from "node:assert/strict";import {existsSync} from "node:fs";
import {ALL_ITEMS,SETS,SET_CATALOG,SET_IDS,SET_SLOTS,artOf,isLook,kindOf,lookOf} from "./set-world.mjs";
import {MYTHIC,NO_ITEM,breakOf,isAnvil,isForgeReceipt,makeTime,recipeOf,saleOf,servesMythic,statAt,stepState,topOf} from "./forge-world.mjs";
import {itemName,setName} from "./item-names.mjs";
import {filterBag,itemPower} from "./inventory-view.mjs";
import {image} from "../../server/clan-empire/render-alpha.mjs";
import {HIDEABLE,campCrest,campLayers,campSeat,campWolf,hiddenGear,hideGear,portraitWolf,shownGear,wolfLayers} from "./wolf-gear.mjs";
import {portrait} from "./players-world.mjs";
const here=p=>new URL(p,import.meta.url);
test("six sets of eight pieces, each a thing of its own",()=>{
 assert.equal(SET_CATALOG.length,48);assert.equal(new Set(ALL_ITEMS.map(i=>i.id)).size,93);
 for(const i of SET_CATALOG){assert.equal(kindOf(i.id),i);assert.equal(lookOf({templateId:i.id,rarity:i.rarity}),i.set);}
 for(const id of ["weapon_mythic","artifact_lord","weapon_fenrir_x","constructor",null])assert.equal(kindOf(id),null);
 assert.equal(isLook("mythic"),false);assert.equal(isLook("constructor"),false);
 const all=new Set();for(const lang of ["ru","uk","en","fr","zh","ar"])for(const s of SET_IDS){assert.ok(setName(s,lang));for(const slot of SET_SLOTS)all.add(lang+itemName(slot+"_"+s,lang));}
 assert.equal(all.size,6*48);assert.equal(itemName("helmet_emperor"),"Корона Императора Волков");assert.equal(itemName("helmet_moon"),"Капюшон Лунного Охотника");assert.equal(itemName("helmet_fenrir"),"Шлем Фенрира");assert.equal(itemName("artifact_lord"),null);
});
test("every piece has its pictures and the server gives them out",()=>{
 for(const i of SET_CATALOG){const p="assets/items/"+i.slot+"/"+i.set+".webp";assert.ok(existsSync(here(p)),p);assert.ok(image.test(p),p);}
 for(const form of ["black","silver","shadow","marked"])for(const set of SET_IDS)for(const l of wolfLayers(SET_CATALOG.filter(i=>i.set===set).map(i=>({templateId:i.id,slot:i.slot,rarity:i.rarity,equipped:true}))))if(l.name){const p=portraitWolf(form,l.name).replace(/^\.\//,"");assert.ok(existsSync(here(p)),p);assert.ok(image.test(p),p);}
});
test("any mix of the pieces, standing and sitting, finds every picture, and the server knows each file",async()=>{
 const looks=[...SET_IDS,"common","legendary",null,null,null],used=new Set(),thing=(slot,look)=>SET_IDS.includes(look)?{templateId:slot+"_"+look,slot,rarity:SETS[look].rarity,equipped:true}:{templateId:slot+"_"+look,slot,rarity:look,equipped:true};
 const see=p=>{p=p.replace(/^\.\//,"");if(used.has(p))return;used.add(p);assert.ok(existsSync(here(p)),p);assert.ok(image.test(p),p);};
 let n=7;const next=k=>(n=n*48271%2147483647)%k;
 for(let turn=0;turn<16000;turn++){
  const items=["armor","amulet","boots","gloves","weapon","helmet","shield"].flatMap(slot=>{const l=looks[next(looks.length)];return l?[thing(slot,l)]:[];}),form=["black","silver","shadow","marked"][turn%4];
  const stand=wolfLayers(items).filter(l=>l.name),sit=campLayers(items).filter(l=>l.name);
  // Changing one thing never changes the look of another: each worn thing keeps its own set in both poses.
  for(const i of items){const look=lookOf(i);assert.ok(stand.some(l=>l.slot===i.slot&&l.name.startsWith(i.slot+"_"+look)));if(!["helmet","shield"].includes(i.slot))assert.ok(sit.some(l=>l.slot===i.slot&&l.name.startsWith(i.slot+"_"+look)));}
  for(const l of stand)see(portraitWolf(form,l.name));for(const l of sit)see(campWolf(form,l.name));see(campSeat(form,items));
  const crest=campCrest(form,items);for(const k of ["lining","helmet","shield"])if(crest[k])see(crest[k].path);
  assert.ok(stand.length<=7&&sit.length<=7);
 }
 // Nothing of the sets lies on the server unused.
 const {readdirSync}=await import("node:fs"),part=new RegExp("_(?:"+SET_IDS.join("|")+")");
 for(const dir of ["assets/scenes/wolf","assets/characters/wolf/gear"])for(const f of readdirSync(here(dir),{recursive:true}))if(part.test(f))assert.ok(used.has(dir+"/"+f),f);
});
test("helmet and shield in the camp: every look on every wolf, each in its place",()=>{
 const looks=[...SET_IDS,"common","uncommon","rare","epic","legendary"],on=(slot,look)=>SET_IDS.includes(look)?{templateId:slot+"_"+look,slot,rarity:SETS[look].rarity,equipped:true}:{slot,rarity:look,equipped:true},num=s=>Number(s.replace("%",""));
 for(const form of ["black","silver","shadow","marked"]){
  assert.deepEqual(campCrest(form,[]),{helmet:null,lining:null,cut:"",shield:null});
  for(const look of looks){
   const {helmet,shield,lining,cut}=campCrest(form,[on("helmet",look),on("shield",look)]);
   for(const p of [helmet.path,shield.path])assert.ok(existsSync(here(p))&&image.test(p.slice(2)),p);
   assert.equal(!!lining,["moon","shade"].includes(look));assert.equal(cut==="",["lord","emperor"].includes(look),look);
   // Closed helmets on she-wolves also cover the nape, but leave the braid and collar below.
   if(cut){const femaleClosed=["silver","shadow"].includes(form)&&!lining;const pts=cut.slice(8,-1).split(",").map(p=>p.split(" ").map(num));assert.ok(pts.every(p=>p.length===2&&p.every(Number.isFinite)));assert.ok(pts.slice(2,-3).every(([x,y])=>x>=(femaleClosed?30.5:41.6)&&x<=67&&y>2&&y<=(femaleClosed?25:21.35)),look);}
   assert.ok(num(helmet.at.top)>=0);assert.equal(num(shield.ground.top),97.5);
   if(look==="shade"){
    assert.equal(shield.path,"./assets/scenes/wolf/shield_shade.webp");
    assert.ok(num(shield.at.left)>=0&&num(shield.at.left)+num(shield.at.width)<33);
    assert.ok(num(shield.at.top)+num(shield.at.height)>97&&num(shield.at.top)+num(shield.at.height)<98);
    assert.equal(portraitWolf(form,"shield_shade"),"./assets/characters/wolf/gear/black/shield_shade.webp");
   }else{assert.ok(num(shield.at.left)<0);assert.match(shield.path,/characters\/wolf\/gear/);}
   if(look==="emperor"){
    assert.equal(helmet.path,"./assets/scenes/wolf/helmet_emperor.webp");
    assert.ok(num(helmet.at.top)>8&&num(helmet.at.top)+num(helmet.at.height)<15);
    assert.ok(num(helmet.at.height)<6);
   }
  }
 }
 assert.equal(campCrest("black",[{...on("helmet","fenrir"),equipped:false}]).helmet,null);
});
test("a hidden helmet stays worn: only the pictures leave it out, and the choice is kept",()=>{
 const kept=new Map(),storage={getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,v),removeItem:k=>kept.delete(k)},win={localStorage:storage};
 const items=[{id:"1",slot:"helmet",rarity:"rare",equipped:true},{id:"2",slot:"shield",rarity:"rare",equipped:true},{id:"3",slot:"helmet",rarity:"epic",equipped:false},{id:"4",slot:"boots",rarity:"epic",equipped:true}],before=structuredClone(items);
 assert.equal(shownGear(items,win),items);
 hideGear(win,"helmet",true);assert.deepEqual(shownGear(items,win).map(i=>i.id),["2","3","4"]);assert.deepEqual(items,before);
 hideGear(win,"boots",true);assert.deepEqual(hiddenGear(win),["helmet"]);
 hideGear(win,"shield",true);assert.deepEqual(hiddenGear({localStorage:storage}),[...HIDEABLE]);
 hideGear(win,"helmet",false);hideGear(win,"shield",false);assert.equal(kept.size,0);assert.equal(shownGear(items,win),items);
 // Without a memory of the device the choice holds for this visit.
 const shut={get localStorage(){throw Error("blocked");}};assert.deepEqual(hiddenGear(shut),[]);hideGear(shut,"shield",true);assert.deepEqual(hiddenGear(shut),["shield"]);assert.deepEqual(hiddenGear(undefined),[]);
});
test("a hood or a crown leaves the face open, a helmet hides it; the fight and the list borrow a painted look",()=>{
 const wear=set=>SET_CATALOG.filter(i=>i.set===set).map(i=>({templateId:i.id,slot:i.slot,rarity:i.rarity,equipped:true})),armor=set=>wolfLayers(wear(set)).find(l=>l.slot==="armor").name;
 assert.equal(armor("fenrir"),"armor_fenrir-h");assert.equal(armor("emperor"),"armor_emperor");assert.equal(armor("lord"),"armor_lord");assert.equal(armor("moon"),"armor_moon");assert.equal(armor("shade"),"armor_shade");assert.equal(armor("north"),"armor_north-h");
 for(const s of SET_IDS)for(const slot of SET_SLOTS)assert.ok(["common","uncommon","rare","epic","legendary"].includes(artOf(slot,s)));
 assert.deepEqual(portrait({armor:"emperor",form:"black"}),portrait({armor:"legendary",form:"black"}));
});
test("prices of the pieces: more recipes and hours; a mythic one out of a legendary piece",()=>{
 assert.deepEqual(recipeOf("weapon_moon"),{bone:24,hide:6,ore:12});assert.deepEqual(recipeOf("weapon_fenrir"),Object.fromEntries(Object.entries(recipeOf("weapon_legendary")).map(([k,n])=>[k,n*4])));
 assert.deepEqual(["moon","north","fenrir","emperor"].map(s=>makeTime("ring_"+s)/36e5),[1,4,12,24]);assert.equal(makeTime("ring_legendary"),0);
 assert.deepEqual(recipeOf("ring_emperor"),{essence:20,trophy:10,shard:60});assert.equal(topOf("ring_emperor"),15);assert.equal(statAt(75,15),180);assert.equal(saleOf("ring_emperor"),4500);
 const base={templateId:"ring_lord",upgrade:MYTHIC.rank,equipped:false};assert.ok(servesMythic(base,"ring_emperor"));
 for(const [i,id] of [[{...base,upgrade:9},"ring_emperor"],[{...base,equipped:true},"ring_emperor"],[base,"boots_emperor"],[base,"ring_fenrir"],[{...base,templateId:"ring_legendary"},"ring_emperor"],[{...base,templateId:"ring_emperor"},"ring_emperor"],[null,"ring_emperor"]])assert.equal(servesMythic(i,id),false);
 // No circle: making and breaking always costs, and the shards of a mythic piece never pay for the next one.
 for(const i of SET_CATALOG){const back=breakOf(i.id,0),cost=recipeOf(i.id);for(const [k,n] of Object.entries(cost))assert.ok((back[k]??0)<n,i.id+k);}
});
test("the anvil with a piece being made",()=>{
 const item="22222222-2222-4222-8222-222222222222";
 for(const a of [{},{sets:true},{item,until:5},{item,until:5,make:true,sets:true}])assert.ok(isAnvil(a));
 for(const a of [{make:true},{until:5},{item},{sets:false},{item,until:0},{other:1}])assert.equal(isAnvil(a),false);
 assert.deepEqual(stepState({forge:{item,until:5,make:true}},{id:item,templateId:"ring_moon",upgrade:0}),{own:true,ready:false});
 assert.ok(isForgeReceipt({itemId:NO_ITEM,action:"make:ring_moon",upgrade:0,until:9,goldPaid:0,materials:{bone:-1}},{action:"make:ring_moon",itemId:NO_ITEM}));
});
test("the backpack finds a set and counts its numbers",()=>{
 const items=[{id:"a",templateId:"ring_moon",slot:"ring",rarity:"rare",equipped:false,upgrade:0},{id:"b",templateId:"ring_rare",slot:"ring",rarity:"rare",equipped:false,upgrade:0}];
 assert.deepEqual(filterBag(items,"all","moon").map(i=>i.id),["a"]);assert.equal(filterBag(items,"all","rare").length,2);assert.equal(itemPower(items[0]),15);assert.equal(Object.keys(SETS).length,6);
});
