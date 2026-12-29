import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {readFile} from "node:fs/promises";
import {createInviteService,createReferral,invitePage,ANSWER_SQL,CIRCLES_SQL,INVITES_SQL,QUESTION_SQL,REFERRAL_SQL} from "./invites.mjs";
import {createAccess,inviteCode} from "./access.mjs";
import {newLair} from "./lair/rules.mjs";
import {createLairService} from "./lair/service.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
import {circleDue,dueOf,isCirclePay,giftsOf,hasReward,inviterOf,isInvitePage,left,parsePack,samePay} from "../../release/clan-empire-preview/invite-world.mjs";
const T=1800000000000,key="a".repeat(32),code=inviteCode("s".repeat(32)),link=code+"-"+key;
const raw=(more={})=>({key,count:1,grown:1,today:0,total:0,gift:null,friends:[{key:"b".repeat(32),name:"Луна",xp:1000,base:100,max:100,five:false,fifteen:false}],...more});
test("only a full personal link names an inviter",()=>{
 assert.equal(inviterOf(link),key);assert.ok(link.length<=64);
 for(const x of [null,undefined,"",code,key,code+key,link+"0",code+"-"+"A".repeat(32),link.slice(1)])assert.equal(inviterOf(x),null);
});
test("a personal link opens the game like the common one, a forged code does not",async()=>{
 const a=createAccess({listed:()=>false,invite:code,limit:9,roleQuery:async()=>({rows:[{character:null}]}),countPlayers:async()=>0});
 assert.equal(await a.admit("7",link),null);assert.equal(await a.admit("8",code),null);
 assert.equal(await a.admit("9","x".repeat(16)+"-"+key),"INVITE");assert.equal(await a.admit("10",code+"-zz"),"INVITE");
});
test("commands are exact",()=>{
 assert.deepEqual([parsePack("pack-gift:1").key,parsePack(`pack-reward:${key}:15`).level],[null,15]);assert.ok(`pack-reward:${key}:15`.length<=64);
 for(const c of ["pack-gift:15","pack-gift:","pack-reward:5",`pack-reward:${key}:1`,`pack-reward:${key}:5 `,"pack-reward:x:5"])assert.equal(parsePack(c),null,c);
 assert.ok(samePay({materials:{ore:3},wood:0,gold:300},parsePack(`pack-reward:${key}:15`).loot));assert.ok(!samePay({materials:{},wood:0,gold:300},parsePack(`pack-reward:${key}:15`).loot));
});
test("the page shows levels and what may be taken",()=>{
 const p=invitePage(raw(),code);assert.equal(p.link,link);assert.equal(p.friends[0].level,5);assert.deepEqual(dueOf(p.friends[0]),[5]);assert.ok(isInvitePage(p)&&hasReward(p));
 assert.equal(invitePage(raw(),null).link,undefined);assert.equal(hasReward(invitePage(raw({today:3}),code)),false);assert.equal(left(invitePage(raw({today:0,total:29}),code)),1);
 const g=o=>giftsOf(invitePage(raw({gift:{name:"X",one:false,five:false,grown:false,...o}})).gift);
 assert.deepEqual([g({}),g({grown:true}),g({one:true}),g({one:true,five:true,grown:true})],[[1],[1,5],[],[]]);
 for(const bad of [{key:"x"},{count:-1},{friends:null},{friends:[{...raw().friends[0],name:""}]}])assert.throws(()=>invitePage(raw(bad),code),/invalid_database_response/);
});
test("the inviter is written down only for a personal link and never blocks the login",async()=>{
 const calls=[];let ready=true,broken=false;const log=console.error;console.error=()=>{};
 const refer=createReferral({available:async()=>ready,roleQuery:async(role,q,a)=>{if(broken)throw Error("db");calls.push([role,q,a.slice(1)]);return {rows:[{recorded:true}]};}});
 try{
  assert.equal(await refer({token:"t",subject:"7",start:link}),true);assert.equal(await refer({token:"t",subject:"7",start:code}),false);assert.equal(await refer({token:"t",subject:"7",start:null}),false);
  ready=false;assert.equal(await refer({token:"t",subject:"7",start:link}),false);ready=broken=true;assert.equal(await refer({token:"t",subject:"7",start:link}),false);
 }finally{console.error=log;}
 assert.deepEqual(calls,[["clan_empire_runtime",REFERRAL_SQL,["7",key]]]);
 const read=createInviteService({verifySession:async()=>({provider:"telegram",subject:"7"}),code,change:async()=>{},read:async(q,a)=>{assert.equal(q,INVITES_SQL);assert.equal(a[1],"7");return {rows:[{invites:raw()}]};}});
 assert.equal((await read.read({proof:"p"})).link,link);
});
test("the question is asked while it is open and answered once",async()=>{
 const wolves=[{key:"c".repeat(32),name:"Фенрир",xp:1000,base:100,max:100}],calls=[];let on=true,ok=true;
 const s=createInviteService({verifySession:async()=>({provider:"telegram",subject:"7"}),code,question:async()=>on,read:async q=>({rows:[q===QUESTION_SQL?{question:{until:T,wolves}}:{invites:raw()}]}),change:async(q,a)=>{calls.push([q,...a.slice(1)]);return {rows:[{answered:ok}]};}});
 const p=await s.read({proof:"p"});assert.deepEqual(p.ask,{until:T,wolves:[{key:"c".repeat(32),name:"Фенрир",level:5}]});assert.ok(isInvitePage(p));on=false;assert.equal((await s.read({proof:"p"})).ask,undefined);
 assert.equal(invitePage(raw(),code,{until:T,wolves:[]}).ask,undefined);
 await s.answer({proof:"p",key});await s.answer({proof:"p",key:"none"});assert.deepEqual(calls,[[ANSWER_SQL,"7",key],[ANSWER_SQL,"7",null]]);
 ok=false;await assert.rejects(s.answer({proof:"p",key}),/answer_unavailable/);await assert.rejects(s.answer({proof:"p",key:"x"}),/invalid_action/);
});
test("a reward pays once, a refusal pays nothing",async()=>{
 const p={gold:0,ore:0,answer:{claimed:true},calls:[],lair:JSON.parse(JSON.stringify(newLair(T)))};
 const tx={lockCharacter:async()=>({state:{totalXp:0,health:100,healthAt:T,energy:100,energyAt:T},rules:DEFAULT_RULES}),serverTime:async()=>T,readLair:async()=>structuredClone(p.lair),saveLair:async v=>{p.lair=JSON.parse(JSON.stringify(v));},
  creditGold:async(_,n)=>{p.gold+=n;},gainMaterial:async(k,n)=>{p[k]+=n;},claimReferral:async(...a)=>{p.calls.push(a);return p.answer;}};
 const make=t=>createLairService({random:()=>.5,verifySession:async()=>({provider:"telegram",subject:"7"}),store:{transaction:(_,fn)=>fn(t)}}),act=(command,requestId=randomUUID(),t=tx)=>make(t)({proof:"p",command,requestId});
 const wood=p.lair.wood,id=randomUUID(),r=await act(`pack-reward:${key}:5`,id);assert.deepEqual(await act(`pack-reward:${key}:5`,id),r);
 assert.deepEqual([p.gold,p.lair.wood-wood,p.calls],[150,100,[[key,5]]]);
 await act(`pack-reward:${key}:15`);await act("pack-gift:1");assert.deepEqual([p.gold,p.ore,p.calls.at(-1)],[550,3,[null,1]]);
 for(const [error,text] of [["reward_limit",/reward_limit/],["reward_unavailable",/lair_unavailable/],["other",/lair_unavailable/]]){p.answer={error};await assert.rejects(act("pack-gift:5"),text);}
 await assert.rejects(act("pack-gift:5",randomUUID(),{...tx,claimReferral:undefined}),/lair_unavailable/);await assert.rejects(act("pack-gift:2"),/invalid_request/);
 p.lair=null;p.answer={claimed:true};await assert.rejects(act("pack-gift:1"),/lair_unavailable/);assert.equal(p.gold,550);
 const found=randomUUID(),welcome=await act("found",found);
 assert.deepEqual(welcome,{command:"found",founded:true,welcome:100});
 assert.deepEqual(await act("found",found),welcome);
 assert.deepEqual(await act("found"),{command:"found",founded:true});
 assert.deepEqual([p.gold,p.calls.at(-1)],[650,[null,1]]);
 p.lair=null;p.answer={error:"reward_unavailable"};
 assert.deepEqual(await act("found"),{command:"found",founded:true});assert.equal(p.gold,650);
});
test("friends of friends pay fifty each within the limits",async()=>{
 const page=c=>invitePage(raw({friends:[]}),code,null,c),of=(ready,today,total)=>page({count:20,ready,today,total});
 assert.deepEqual([of(3,0,0),of(30,4,4),of(5,10,10),of(9,0,97),of(0,0,0)].map(circleDue),[3,6,0,3,0]);
 assert.deepEqual([hasReward(of(1,0,0)),hasReward(of(1,10,10)),hasReward(page(null))],[true,false,false]);assert.throws(()=>of(-1,0,0),/invalid_database_response/);
 for(const [gold,ok] of [[50,true],[500,true],[0,false],[75,false],[550,false],[-50,false]])assert.equal(isCirclePay({gold,wood:0,materials:{}}),ok);
 assert.equal(isCirclePay({gold:50,wood:1,materials:{}}),false);assert.equal(isCirclePay(null),false);
 const asked=[],service=on=>createInviteService({verifySession:async()=>({provider:"telegram",subject:"7"}),code,circles:async()=>on,change:async()=>{},read:async q=>{asked.push(q);return {rows:[q===CIRCLES_SQL?{circles:{count:2,ready:1,today:0,total:0}}:{invites:raw()}]};}});
 assert.equal((await service(false).read({proof:"p"})).circles,undefined);assert.ok(!asked.includes(CIRCLES_SQL));assert.deepEqual((await service(true).read({proof:"p"})).circles,{count:2,ready:1,today:0,total:0});
 let gold=0,answer={claimed:3},lair=JSON.parse(JSON.stringify(newLair(T)));
 const tx={lockCharacter:async()=>({state:{totalXp:0,health:100,healthAt:T,energy:100,energyAt:T},rules:DEFAULT_RULES}),serverTime:async()=>T,readLair:async()=>structuredClone(lair),saveLair:async v=>{lair=JSON.parse(JSON.stringify(v));},creditGold:async(_,n)=>{gold+=n;},claimCircles:async()=>answer};
 const act=(t=tx,requestId=randomUUID())=>createLairService({random:()=>.5,verifySession:async()=>({provider:"telegram",subject:"7"}),store:{transaction:(_,fn)=>fn(t)}})({proof:"p",command:"pack-circles",requestId});
 const id=randomUUID(),r=await act(tx,id);assert.deepEqual(r.loot,{gold:150,wood:0,materials:{}});assert.deepEqual(await act(tx,id),r);assert.equal(gold,150);
 for(const [a,text] of [[{error:"reward_limit"},/reward_limit/],[{error:"reward_unavailable"},/lair_unavailable/],[{claimed:0},/lair_unavailable/],[{claimed:11},/lair_unavailable/]]){answer=a;await assert.rejects(act(),text);}
 await assert.rejects(act({...tx,claimCircles:undefined}),/lair_unavailable/);assert.equal(gold,150);
});
test("the migration only adds",async()=>{
 const old=await readFile(new URL("./render-alpha-inviter.sql",import.meta.url),"utf8");
 assert.doesNotMatch(old,/\b(drop|truncate|delete from|update clan_empire|alter table (?!clan_empire\.referral_answers))/i);
 const wide=await readFile(new URL("./render-alpha-circles.sql",import.meta.url),"utf8");assert.doesNotMatch(wide,/\b(drop|truncate|delete from|create table|alter table (?!clan_empire\.referrals add))/i);
 const sql=await readFile(new URL("./render-alpha-referrals.sql",import.meta.url),"utf8");
 assert.doesNotMatch(sql,/\b(drop|truncate|delete from|alter table (?!clan_empire\.referrals))/i);assert.doesNotMatch(sql,/update clan_empire\.(?!referrals)/i);
});
