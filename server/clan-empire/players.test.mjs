import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createPlayerService,playerPage,yardPage,FRIEND_SQL,PLAYERS_SQL,YARD_SQL} from "./players.mjs";
import {createPresence,ONLINE_MS} from "./presence.mjs";
import {isPlayerPage,matesOf,pickPlayers,portrait} from "../../release/clan-empire-preview/players-world.mjs";
const key=n=>String(n).padStart(32,"a"),row=(n,more={})=>({key:key(n),name:"Волк "+n,form:"black",xp:0,base:100,max:100,me:false,friend:false,online:false,armor:null,home:null,den:null,build:null,clan:null,...more});
const raw=()=>({now:1e12,total:3,players:[row(1,{me:true,online:true,xp:300}),row(2,{name:"Ёжик Луна",form:"silver",friend:true,armor:"epic",home:5,den:3,build:{id:"den",to:4,end:1},clan:{name:"Стая",crest:2}}),row(3,{secret:"x",subject:"77"})]});
test("the page tells looks and place only",()=>{
 const p=playerPage(raw());assert.ok(isPlayerPage(p));
 assert.deepEqual(p.players[0],{key:key(1),name:"Волк 1",form:"black",level:3,me:true,online:true});
 assert.deepEqual(p.players[1],{key:key(2),name:"Ёжик Луна",form:"silver",level:1,armor:"epic",friend:true,clan:{name:"Стая",crest:2},home:5,den:4});
 assert.deepEqual(p.players[2],{key:key(3),name:"Волк 3",form:"black",level:1});
 for(const bad of [{armor:"../x"},{key:"1"},{form:"red"},{clan:{name:"x",crest:99}},{home:99999,den:1},{name:""}])assert.throws(()=>playerPage({...raw(),players:[row(1,bad)]}),/invalid_database_response/);
 assert.deepEqual(p.players.map(portrait),[[0,0],[4,1],[0,0]]);assert.deepEqual(portrait({...p.players[1],form:"shadow"}),[4,2]);
});
test("tabs and search pick the right wolves",()=>{
 const {players}=playerPage(raw()),names=(...a)=>pickPlayers(players,...a).map(p=>p.key);
 assert.deepEqual(names("friends"),[key(2)]);assert.deepEqual(names("online"),[key(1)]);assert.equal(names("server").length,3);
 assert.deepEqual(names("online","ежик"),[key(2)]);assert.deepEqual(names("friends"," ЛУНА "),[key(2)]);assert.deepEqual(names("server","никто"),[]);assert.equal(names("server","  ").length,3);
});
test("the service sends only fixed queries and exact answers",async()=>{
 const calls=[];let answer={friend:true};
 const s=createPlayerService({verifySession:async p=>{if(p!=="p")throw Error("invalid_credentials");return {provider:"telegram",subject:"7"};},online:()=>["7","8"],
  read:async(q,a)=>{calls.push([q,a.slice(1)]);return {rows:[{players:raw()}]};},change:async(q,a)=>{calls.push([q,a.slice(1)]);return {rows:[{friend:answer}]};}});
 await s.list({proof:"p"});assert.deepEqual(await s.friend({proof:"p",key:key(2),on:"yes"}),{key:key(2),friend:true});
 assert.deepEqual(calls,[[PLAYERS_SQL,["7",'["7","8"]']],[FRIEND_SQL,["7",key(2),"true"]]]);
 for(const a of [{key:"x",on:"yes"},{key:key(2),on:"maybe"}])await assert.rejects(s.friend({proof:"p",...a}),/invalid_action/);
 for(const e of ["friends_full","player_unavailable"]){answer={error:e};await assert.rejects(s.friend({proof:"p",key:key(2),on:"yes"}),new RegExp(e));}
 answer={friend:true};await assert.rejects(s.friend({proof:"p",key:key(2),on:"no"}),/invalid_database_response/);answer=null;await assert.rejects(s.friend({proof:"p",key:key(2),on:"no"}),/invalid_credentials/);
 await assert.rejects(s.list({proof:"q"}),/invalid_credentials/);assert.equal(calls.filter(c=>c[0]===PLAYERS_SQL).length,1);
});
test("who is online is known to the server only and fades",async()=>{
 let t=1e6;const p=createPresence({now:()=>t,verifySession:async x=>({subject:x[0]})});
 await p.ping({proof:"7a"});await p.ping({proof:"7b"});await p.ping({proof:"8a"});assert.deepEqual(p.subjects().sort(),["7","8"]);
 t+=ONLINE_MS+1;assert.deepEqual(p.subjects(),[]);
});
test("the migration only adds",async()=>{
 const sql=await readFile(new URL("./render-alpha-friends.sql",import.meta.url),"utf8");
 assert.doesNotMatch(sql,/\b(drop|truncate|alter table (?!clan_empire\.friends))/i);assert.doesNotMatch(sql,/update clan_empire/i);assert.equal((sql.match(/delete from/gi)??[]).length,1);
});
test("a visitor sees the camp of any wolf, never its stock or warriors",async()=>{
 const yard=(more={})=>({now:100,form:"shadow",levels:{den:3,sawmill:2,store:1,barracks:0,wood:9},build:{id:"barracks",to:1,start:1,end:99},pit:{own:["moon"],on:"moon"},worn:[{slot:"armor",rarity:"epic",id:"x"},{slot:"ring",rarity:"rare"}],wood:777,...more});
 assert.deepEqual(yardPage(key(2),yard()),{key:key(2),form:"shadow",pit:"moon",worn:[{slot:"armor",rarity:"epic"}],levels:{den:3,sawmill:2,store:1,barracks:1}});
 assert.equal(yardPage(key(2),yard({build:{id:"den",to:4,end:101}})).levels.den,3);
 const bare=yardPage(key(2),yard({levels:null,build:null,pit:null,worn:[]}));assert.deepEqual([bare.levels,bare.pit,bare.worn],[null,"common",[]]);
 for(const bad of [{form:"red"},{levels:{den:11,sawmill:1,store:1}},{worn:[{slot:"armor",rarity:"../x"}]},{worn:null},{now:"1"}])assert.throws(()=>yardPage(key(2),yard(bad)),/invalid_database_response/);
 let open=false,answer=yard();const calls=[],s=createPlayerService({verifySession:async()=>({provider:"telegram",subject:"7"}),online:()=>[],change:async()=>{},yards:async()=>open,read:async(q,a)=>{calls.push([q,a.slice(1)]);return {rows:[{r:q===PLAYERS_SQL?raw():answer}]};}});
 await assert.rejects(s.yard({proof:"p",key:key(2)}),/players_unavailable/);assert.equal((await s.list({proof:"p"})).yards,undefined);assert.equal(calls.length,1);
 open=true;assert.equal((await s.list({proof:"p"})).yards,true);assert.equal((await s.yard({proof:"p",key:key(2)})).pit,"moon");assert.deepEqual(calls.at(-1),[YARD_SQL,["7",key(2)]]);
 await assert.rejects(s.yard({proof:"p",key:"x"}),/invalid_action/);answer={error:"player_unavailable"};await assert.rejects(s.yard({proof:"p",key:key(2)}),/player_unavailable/);answer=null;await assert.rejects(s.yard({proof:"p",key:key(2)}),/invalid_credentials/);
});
test("clanmates are told apart by the clan of the reader, and nobody without a clan is one",()=>{
 const me=clan=>({me:true,...(clan?{clan}:{})}),a={name:"Стая",crest:2},b={name:"Клыки",crest:2};
 const look=own=>[me(own),{clan:a},{clan:b},{}].map((p,_,l)=>matesOf([l[0]])(p));
 assert.deepEqual(look(a),[false,true,false,false]);assert.deepEqual(look(null),[false,false,false,false]);assert.equal(matesOf([])({clan:a}),false);
});
