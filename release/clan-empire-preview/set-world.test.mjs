import test from "node:test";import assert from "node:assert/strict";import {existsSync} from "node:fs";
import {ALL_ITEMS,SETS,SET_CATALOG,SET_IDS,SET_SLOTS,artOf,isLook,kindOf,lookOf} from "./set-world.mjs";
import {MYTHIC,NO_ITEM,breakOf,isAnvil,isForgeReceipt,makeTime,recipeOf,saleOf,servesMythic,statAt,stepState,topOf} from "./forge-world.mjs";
import {itemName,setName} from "./item-names.mjs";
import {filterBag,itemPower} from "./inventory-view.mjs";
import {image} from "../../server/clan-empire/render-alpha.mjs";
import {portraitWolf,wolfLayers} from "./wolf-gear.mjs";
import {portrait} from "./players-world.mjs";
const here=p=>new URL(p,import.meta.url);
test("six sets of eight pieces, each a thing of its own",()=>{
 assert.equal(SET_CATALOG.length,48);assert.equal(new Set(ALL_ITEMS.map(i=>i.id)).size,93);
 for(const i of SET_CATALOG){assert.equal(kindOf(i.id),i);assert.equal(lookOf({templateId:i.id,rarity:i.rarity}),i.set);}
 for(const id of ["weapon_mythic","artifact_lord","weapon_fenrir_x","constructor",null])assert.equal(kindOf(id),null);
 assert.equal(isLook("mythic"),false);assert.equal(isLook("constructor"),false);
 const all=new Set();for(const lang of ["ru","uk","en","fr","zh","ar"])for(const s of SET_IDS){assert.ok(setName(s,lang));for(const slot of SET_SLOTS)all.add(lang+itemName(slot+"_"+s,lang));}
 assert.equal(all.size,6*48);assert.equal(itemName("helmet_emperor"),"Корона Императора Волков");assert.equal(itemName("artifact_lord"),null);
});
test("every piece has its pictures and the server gives them out",()=>{
 for(const i of SET_CATALOG){const p="assets/items/"+i.slot+"/"+i.set+".webp";assert.ok(existsSync(here(p)),p);assert.ok(image.test(p),p);}
 for(const form of ["black","silver","shadow","marked"])for(const set of SET_IDS)for(const l of wolfLayers(SET_CATALOG.filter(i=>i.set===set).map(i=>({templateId:i.id,slot:i.slot,rarity:i.rarity,equipped:true}))))if(l.name){const p=portraitWolf(form,l.name).replace(/^\.\//,"");assert.ok(existsSync(here(p)),p);assert.ok(image.test(p),p);}
});
test("a crown leaves the head open, a helmet hides it; the camp and the list borrow a painted look",()=>{
 const wear=set=>SET_CATALOG.filter(i=>i.set===set).map(i=>({templateId:i.id,slot:i.slot,rarity:i.rarity,equipped:true})),armor=set=>wolfLayers(wear(set)).find(l=>l.slot==="armor").name;
 assert.equal(armor("fenrir"),"armor_fenrir-h");assert.equal(armor("emperor"),"armor_emperor");assert.equal(armor("lord"),"armor_lord");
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
