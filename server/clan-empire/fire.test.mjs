import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {FIRE_SQL,createFireService,firePage} from "./lair/fire.mjs";
import {newLair} from "./lair/rules.mjs";
import {emptyArmy} from "./lair/army.mjs";
import {BOSSES} from "./boss.mjs";
import {BOSS} from "../../release/clan-empire-preview/map-world.mjs";
import {MEMORIES,VOICES,isFirePage} from "../../release/clan-empire-preview/fire-world.mjs";
import {memoryTitle,memoryWords,mountMemories,voiceLine} from "../../release/clan-empire-preview/camp-memories.mjs";
const T=1800000000000,row=(kind,detail="",at=T)=>({kind,detail,at}),raw=(x={})=>({now:T,lair:{},memories:[],clan:null,voices:[],...x});
const lair=(levels,x={})=>({...newLair(T-9e8),levels:{den:1,sawmill:1,store:1,barracks:1,...levels},...x});
test("only what is known is told: a date, or honestly none",()=>{
 assert.deepEqual(firePage(raw()),{memories:[],clan:null,voices:[]});
 const old=firePage(raw({lair:lair({den:4},{army:{...emptyArmy(),leaders:{wind:3,granite:0}}}),memories:[row("hunt","wolf",T-5)]}));
 assert.deepEqual(old.memories.map(m=>[m.kind,m.at,m.detail]),[["den",null,""],["leader",null,""],["hunt",T-5,"wolf"]]);
 const ready=firePage(raw({lair:lair({},{build:{id:"den",to:2,start:T-1000,end:T-10}})}));assert.deepEqual(ready.memories,[{kind:"den",detail:"2",at:T-10,first:true}]);
 assert.deepEqual(firePage(raw({lair:lair({},{build:{id:"den",to:2,start:T-10,end:T+10}})})).memories,[]);
 // Expeditions before the records: the day is true, "the first" would be a guess.
 const seen=firePage(raw({memories:[row("before"),row("raid","pass"),row("world"),row("boss","blood_fang")]}));
 assert.deepEqual(seen.memories.map(m=>[m.kind,m.first]),[["raid",false],["boss",true],["world",false]]);
 assert.equal(memoryTitle(seen.memories[0],"ru"),"Удачная вылазка");
 for(const p of [old,ready,seen])assert.ok(isFirePage(p));
 assert.equal(firePage(raw({lair:{broken:1}})).memories.length,0,"a damaged lair does not silence the fire");
});
test("voices need a clan, stay few and carry no ids",()=>{
 const voices=[...Array(14)].map((_,i)=>({name:"W"+i,kind:i?"joined":"unknown",detail:"",at:T-i,account_id:"secret"}));
 assert.deepEqual(firePage(raw({voices})).voices,[]);
 const p=firePage(raw({clan:"Стая",voices}));assert.equal(p.voices.length,10);assert.ok(!JSON.stringify(p).includes("secret"));assert.ok(isFirePage(p));
 for(const bad of [{...p,clan:null},{...p,extra:1},{...p,voices:[{...p.voices[0],key:"x"}]},{...p,memories:[{kind:"crown",detail:"",at:T,first:true}]},null])assert.ok(!isFirePage(bad));
});
test("every kind has its words in three languages",()=>{
 for(const l of ["ru","uk","en","fr","zh","ar"]){const t=memoryWords(l);for(const k of MEMORIES)assert.ok(t.names[k]&&t.tales[k],l+k);for(const k of VOICES)assert.ok(voiceLine({kind:k,detail:""},l),l+k);}
 assert.equal(voiceLine({kind:"gift",detail:"100.0"},"ru"),"Дар в казну: Золото 100");assert.equal(voiceLine({kind:"raid",detail:"pass"},"ru"),"Удачная вылазка: Горный перевал");
 assert.equal(voiceLine({kind:"den",detail:"5"},"ru"),"Логово улучшено, уровень 5");assert.equal(voiceLine({kind:"beast",detail:"blood_fang"},"en"),"Boss defeated: Blood Fang");assert.equal(voiceLine({kind:"leader",detail:"toString"},"ru"),"Новый командир");
});
test("the session is checked and the damaged answer refused",async()=>{
 const calls=[],make=(fire,rows=[{fire}])=>createFireService({verifySession:async()=>({provider:"telegram",subject:"7"}),query:async(...a)=>{calls.push(a);return {rows};}});
 assert.deepEqual((await make(raw())({proof:"p"})).memories,[]);assert.equal(calls[0][0],FIRE_SQL);assert.equal(calls[0][1][1],"7");assert.notEqual(calls[0][1][0],"p");
 await assert.rejects(make(null)({proof:"p"}),/invalid_credentials/);await assert.rejects(make(null,[])({proof:"p"}),/invalid_database_response/);
});
test("the migration knows the bosses and the last stage of the game",async()=>{
 const sql=await readFile(new URL("./render-alpha-memories.sql",import.meta.url),"utf8"),list="array['"+Object.keys(BOSSES).join("','")+"']";
 assert.equal(sql.split(list).length,4);assert.ok(sql.includes("'{last,result,stage}'='"+BOSS.stages.length+"'"));
});
test("the pages ask once, survive a lost connection and lead to the clan",async()=>{
 let answer=Promise.reject(Error("service_unavailable")),reads=0,log=[];const opened=[],add=(tag,text)=>{const n={tag,text,setAttribute(){}};log.push(n);return n;};answer.catch(()=>{});
 const m=mountMemories({read:()=>{reads++;return answer;},open:id=>opened.push(id),redraw(){}}),draw=page=>{log=[];m.draw(page,add,"ru",()=>opened.push("leave"));return log.map(n=>n.text).filter(Boolean).join(" | ");},press=text=>{const i=log.findIndex(n=>n.text===text);(log[i].onclick?log[i]:log[i-1]).onclick();};
 m.enter();assert.match(draw("past"),/вспоминает/);await new Promise(setImmediate);assert.match(draw("past"),/Проверь связь/);
 answer=Promise.resolve({memories:[{kind:"den",detail:"",at:null,first:true},{kind:"raid",detail:"pass",at:T,first:false}],clan:null,voices:[]});press("Попробовать ещё раз");await new Promise(setImmediate);
 assert.match(draw("past"),/Первое улучшение логова \| Когда-то давно \| Удачная вылазка \| 15 января 2027.*Ещё впереди: первая удачная охота/);press("Удачная вылазка");
 assert.match(draw("past"),/Место: Горный перевал \| До этого дня костёр/);press("Назад");assert.match(draw("past"),/Воспоминания волка/);
 m.enter();assert.equal(reads,2,"fresh news are not asked for again");assert.match(draw("voices"),/Вступи в стаю/);press("Найти стаю");press("Назад");assert.deepEqual(opened,["clan","leave"]);
});
