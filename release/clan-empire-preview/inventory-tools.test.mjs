import {test} from "node:test";
import assert from "node:assert/strict";
import {filterBag,freshItems,isLocked,itemBonuses,itemPower,lockKey,sortBag} from "./inventory-view.mjs";
import {cardWords,compareRows} from "./item-card.mjs";
import {ITEM_CATALOG} from "../../server/clan-empire/item-catalog.mjs";
import {forgeBonuses} from "../../server/clan-empire/forge.mjs";
const item=(n,templateId,upgrade=0,equipped=false)=>{const [slot,rarity]=templateId.split("_");return {id:String(n).padStart(8,"0")+"-0000-4000-8000-000000000000",templateId,slot,rarity,upgrade,equipped};};
const bag=[item(1,"weapon_rare",5),item(2,"helmet_epic",2),item(3,"boots_common"),item(4,"weapon_legendary"),item(5,"weapon_epic",0,true)],ids=list=>list.map(i=>Number(i.id.slice(0,8)));
test("the phone counts the numbers of a thing exactly as the server does",()=>{
 for(const {id} of ITEM_CATALOG)for(let rank=0;rank<=5;rank++)assert.deepEqual(itemBonuses(item(1,id,rank)),forgeBonuses(id,rank),id+rank);
});
test("a thing is found by its name in the language of the game",()=>{
 assert.deepEqual(ids(filterBag(bag,"all","all"," ВЕЧН ")),[4]);
 assert.deepEqual(ids(filterBag(bag,"all","all","оружие")),[1,4]);
 assert.deepEqual(ids(filterBag(bag,"weapon","rare","клинок")),[1]);
 assert.deepEqual(ids(filterBag(bag,"all","all","blade","en")),[1,4]);
 assert.deepEqual(filterBag(bag,"all","all","дракон"),[]);
});
test("the order of the backpack",()=>{
 const own=filterBag(bag);
 assert.deepEqual(ids(sortBag(own,"new",new Set([bag[2].id]))),[3,4,2,1]);
 assert.deepEqual(ids(sortBag(own,"rarity")),[4,2,1,3]);
 assert.deepEqual(ids(sortBag(own,"rank")),[1,2,4,3]);
 assert.deepEqual(ids(sortBag(own,"power")),[...own].sort((a,b)=>itemPower(b)-itemPower(a)).map(i=>Number(i.id.slice(0,8))));
 assert.deepEqual(ids(own),[1,2,3,4],"the list of the server stays as it is");
});
test("the comparison names a gain, a loss and an equal thing",()=>{
 const worn=bag[4];
 assert.deepEqual(compareRows(bag[3],worn),[{key:"strength",value:60,delta:30}]);
 assert.deepEqual(compareRows(item(6,"weapon_common"),worn),[{key:"strength",value:3,delta:-27}]);
 assert.deepEqual(compareRows(item(7,"weapon_epic"),worn),[{key:"strength",value:30,delta:0}]);
 assert.deepEqual(compareRows(bag[2],undefined),[{key:"endurance",value:3,delta:3}]);
 assert.equal(compareRows(worn,worn)[0].delta,null);
});
test("new things are remembered on the phone for each player apart",()=>{
 const kept=new Map(),doc={defaultView:{localStorage:{getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,v)}}};
 assert.equal(freshItems(doc,"a",bag).size,0,"the first visit");
 const more=[...bag,item(9,"ring_rare")];
 assert.deepEqual([...freshItems(doc,"a",more)],[more[5].id]);
 assert.equal(freshItems(doc,"b",more).size,0);
 assert.equal(freshItems({defaultView:{}},"c",more).size,0,"without a store nothing breaks");
});
test("a lock is known by the first signs of the number",()=>{
 assert.equal(lockKey(bag[0].id),"00000001");assert.ok(isLocked(bag[0],["00000001"]));assert.ok(!isLocked(bag[1],["00000001"]));assert.ok(!isLocked(bag[1],undefined));
 assert.equal(new Set(["ru","uk","en","fr","zh","ar"].map(l=>cardWords(l).join())).size,6);
});
