import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {CLAN_SQL,clanKey,clanPage,createClanService,parseClan,politeClan} from "./lair/clan.mjs";
import {newLair,lairView,settleLair,cleanLair,buildMs,giveAway} from "./lair/rules.mjs";
import {emptyArmy} from "./lair/army.mjs";
import {newHome} from "./lair/map.mjs";
import {createLairService} from "./lair/service.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
import {CLAN,chatPath,cleanClanName,isClanName,isClanPage,mayManage} from "../../release/clan-empire-preview/clan-world.mjs";
import {readFile} from "node:fs/promises";
import {helpable,teamNews} from "../../release/clan-empire-preview/clan-team.mjs";
import {GIVE,clanPerks,CLAN_LEVELS,CLAN_TASKS,HELP,TASK_IDS,clanSize,helpMs,taskState} from "../../release/clan-empire-preview/clan-world.mjs";
import {freeCells} from "./district-fixture.mjs";
const T=1800000000000,id=randomUUID(),cells=freeCells();
test("a name is clean, polite and cannot imitate another",()=>{
 for(const n of ["Стая","Red Moon","Клан 77","Їжаки"])assert.ok(isClanName(n),n);
 for(const n of ["ab","7 волков"," Стая","Две  стаи","a:b","<b>Стая","С".repeat(25),"Ст\u200bая",5])assert.ok(!isClanName(n),String(n));
 assert.equal(cleanClanName("  Две   стаи "),"Две стаи");
 assert.equal(clanKey("Ночная стая"),clanKey("НОЧНАЯ-СТАЯ"));assert.equal(clanKey("Мох"),clanKey("Mox"));assert.notEqual(clanKey("Волки"),clanKey("Волк"));
 assert.ok(politeClan(parseClan("clan-found:1:Ночная стая")));assert.ok(!politeClan(parseClan("clan-found:1:хуйня")));
});
test("commands are exact and always fit the journal",()=>{
 assert.deepEqual(parseClan("clan-found:8:3:Стая"),{action:"found",price:3,data:{name:"Стая",key:"стая",crest:8}});assert.equal(parseClan("clan-found:8:Стая").price,null);
 assert.deepEqual(parseClan("clan-give:0.20"),{action:"give",data:{gold:0,wood:20}});assert.deepEqual(parseClan("clan-link:-"),{action:"link",data:{link:null}});
 for(const a of ["ask","join","decline","take","refuse","kick","raise","lower","lead"])assert.ok(parseClan(`clan-${a}:${id}`),a);
 for(const c of ["clan-found:9:Стая","clan-found:1:-3:Стая","clan-found:1:3.0:Стая","clan-found:0:Стая","clan-found:Стая","clan-found:1: Стая","clan-give:0.0","clan-give:-1.5","clan-give:1000001.0","clan-give:01.0","clan-grow:1","clan-grow:6","clan-grow","clan-grow:02","clan-invite:40000","clan-invite:07","clan-leave:"+id,"clan-ask","clan-ask:1","clan-burn:"+id,"clan-link:evil.com/x","clan-"])assert.equal(parseClan(c),null,c);
 assert.ok(("clan-found:8:3:"+"𠮷".repeat(CLAN.max)).length<=64);assert.ok(("clan-link:+"+"a".repeat(47)).length<=64);
});
test("a chat link leads only to Telegram",()=>{
 assert.equal(chatPath("https://t.me/+AbC_12345"),"+AbC_12345");assert.equal(chatPath("t.me/night_pack/"),"night_pack");assert.equal(chatPath("@night_pack"),"night_pack");
 for(const x of ["https://evil.com/abcdef","t.me/a","javascript:alert(1)","t.me/abcde/../x","t.me/abcde?x=1",""])assert.equal(chatPath(x),null,x);
});
test("rights follow the role",()=>{
 assert.ok(mayManage("leader","lead","member")&&mayManage("officer","kick","member")&&mayManage("officer","take"));
 assert.ok(!mayManage("officer","kick","officer")&&!mayManage("officer","raise","member")&&!mayManage("member","take")&&!mayManage("leader","kick","leader"));
});
const raw=()=>({now:T,asked:null,invites:[id,randomUUID()],clans:[{id,name:"Стая",crest:2,size:2}],mine:{name:"Стая",crest:2,link:null,gold:5,wood:0,role:"leader",
 members:[{key:randomUUID(),name:"B",role:"member",gold:0,wood:0,me:false,den:3,build:{id:"den",to:4,end:T-1}},{key:randomUUID(),name:"A",role:"leader",gold:5,wood:0,me:true,den:5,build:null}],
 offers:[{key:randomUUID(),kind:"ask",name:"C",den:1,build:null},{key:randomUUID(),kind:"invite",name:"D",den:2,build:null}]}});
test("the page shows the leader first and only valid data",async()=>{
 const p=clanPage(raw());assert.ok(isClanPage(p));assert.deepEqual(p.mine.members.map(w=>[w.name,w.level,!!w.me]),[["A",5,true],["B",4,false]]);
 assert.deepEqual([p.mine.asks.length,p.mine.invited.length,p.invites.length],[1,1,1]);assert.ok(isClanPage(clanPage({...raw(),mine:null})));
 assert.ok(!isClanPage({...p,clans:[{...p.clans[0],crest:9}]}));assert.ok(!isClanPage({...p,mine:{...p.mine,link:"evil.com"}}));
  // An older database names neither the leader nor the wolf who invites.
 assert.ok(!("leader" in p.clans[0])&&!("by" in p.invites[0]));
 const named=clanPage({...raw(),clans:[{...raw().clans[0],leader:"A"}],hosts:{[id]:{name:"O",role:"officer"}}});assert.ok(isClanPage(named));
 assert.deepEqual([named.clans[0].leader,named.invites[0].by,named.clans[0].by],["A",{name:"O",role:"officer"},undefined]);
 assert.ok(!isClanPage({...named,invites:[{...named.invites[0],by:{name:"O",role:"king"}}]}));
 const verifySession=async()=>({provider:"telegram",subject:"7"}),seen=[];
 await createClanService({verifySession,query:async(q,a)=>{seen.push([q,a[1]]);return {rows:[{clan:raw()}]};}})({proof:"p"});assert.deepEqual(seen,[[CLAN_SQL,"7"]]);
 await assert.rejects(createClanService({verifySession,query:async()=>({rows:[{clan:null}]})})({proof:"p"}),/invalid_credentials/);
});
function player({den=3,answer={clan:true},mates=[]}={}){
 const p={gold:1000,crystals:4,calls:[],answer,lair:JSON.parse(JSON.stringify({...newLair(T),levels:{den,sawmill:1,store:3,barracks:5},wood:200,army:{...emptyArmy(),units:{scout:0,guard:0,fang:20}},map:newHome(cells[0])}))};
 const rivals=[{key:id,name:"R",home:cells[9],den:4,build:null,used:[],march:null,strike:null}];
 const tx={lockCharacter:async()=>({state:{totalXp:0,health:100,healthAt:T,energy:100,energyAt:T},rules:DEFAULT_RULES}),serverTime:async()=>T,readLair:async()=>structuredClone(p.lair),saveLair:async v=>{p.lair=JSON.parse(JSON.stringify(v));},
  saveState:async()=>{},readEquipmentBonuses:async()=>({strength:0,defense:0,endurance:0}),debitGold:async(k,n)=>{if(p.gold<n)throw Error("insufficient_gold");p.gold-=n;},debitCrystals:async(k,n)=>{assert.match(k,/^clan:/);if(p.crystals<n)throw Error("insufficient_crystals");p.crystals-=n;},readStrikes:async()=>[],lockTarget:async(_,home)=>{const r=rivals.find(r=>r.home===home);return r?{row:r,strikes:[]}:null;},
  lockRival:async()=>({state:p.lair,strikes:[]}),changeClan:async(a,d)=>{p.calls.push([a,d]);return p.answer;},readMates:async()=>mates};
 const act=createLairService({random:()=>.5,verifySession:async()=>({provider:"telegram",subject:"7"}),store:{transaction:(_,fn)=>fn(p.old?{...tx,changeClan:undefined,readMates:undefined}:tx)}});
 p.act=(command,requestId=randomUUID())=>act({proof:"p",command,requestId});
 return p;
}
test("founding costs gold once and needs a grown lair",async()=>{
 const p=player(),rid=randomUUID(),r=await p.act("clan-found:1:3:Стая",rid);assert.deepEqual(await p.act("clan-found:1:3:Стая",rid),r);
 assert.deepEqual([p.gold,p.crystals,p.calls.length],[500,1,1]);
 for(const c of ["clan-found:1:Стая","clan-found:1:2:Стая","clan-found:1:5:Стая"]){const q=player();await assert.rejects(q.act(c),/lair_unavailable/,"a price the player has not seen");assert.equal(q.calls.length,0);}
 await assert.rejects(p.act("clan-found:1:3:Другая"),/insufficient_crystals/);
 await assert.rejects(player({den:2}).act("clan-found:1:3:Стая"),/lair_unavailable/);await assert.rejects(p.act("clan-found:1:3:хуйня"),/clan_name_rude/);await assert.rejects(p.act("clan-found:1:3:x"),/invalid_request/);
 for(const e of ["clan_name_taken","clan_full"])await assert.rejects(player({answer:{error:e}}).act("clan-found:1:3:Стая"),new RegExp(e));
 await assert.rejects(player({answer:{error:"anything"}}).act("clan-leave"),/lair_unavailable/);
});
test("gifts take gold and wood, never more than there is",async()=>{
 const p=player();await p.act("clan-give:100.150");assert.deepEqual([p.gold,p.lair.wood],[900,50]);
 await assert.rejects(p.act("clan-give:0.51"),/insufficient_materials/);await assert.rejects(p.act("clan-give:901.0"),/insufficient_gold/);assert.deepEqual([p.gold,p.lair.wood],[900,50]);
});
test("clanmates are safe, and nothing works before the migration",async()=>{
 const mate=player({mates:[id]});for(const c of ["spy:"+cells[9],`strike:${cells[9]}:0.0.5`])await assert.rejects(mate.act(c),/lair_unavailable/);
 const free=player();await free.act("spy:"+cells[9]);await free.act(`strike:${cells[9]}:0.0.5`);
 const old=player();old.old=true;await assert.rejects(old.act("clan-leave"),/lair_unavailable/);await old.act("spy:"+cells[9]);
 assert.equal(lairView(newLair(T),T,1).clans,undefined);assert.equal(lairView(null,T,1,undefined,undefined,{clans:true}).clans,true);
});
test("the treasury raises the level, only for the leader, and the strongholds pay first",async()=>{
 assert.deepEqual(parseClan("clan-grow:5"),{action:"grow",data:{level:5}});assert.deepEqual(CLAN_LEVELS.map(l=>l.size),[20,22,24,27,30]);assert.equal(clanSize(5),30);
 assert.ok(mayManage("leader","grow")&&!mayManage("officer","grow")&&!mayManage("member","grow"));
 const p=player();await p.act("clan-grow:2");assert.deepEqual([p.calls,p.gold,p.lair.wood],[[["grow",{level:2}]],1000,200],"the wolf pays nothing");
 await assert.rejects(player({answer:{error:"clan_treasury_low"}}).act("clan-grow:2"),/clan_treasury_low/);
 const page=clanPage({...raw(),clans:[{...raw().clans[0],level:3}],mine:{...raw().mine,level:3}});assert.ok(isClanPage(page));assert.deepEqual([page.mine.level,page.clans[0].level,clanPage(raw()).mine.level],[3,3,1]);
 assert.ok(!isClanPage({...page,mine:{...page.mine,level:6}}));
});
test("help and the tasks of the week",async()=>{
 assert.deepEqual(parseClan("clan-help"),{action:"help",data:{}});assert.deepEqual(parseClan("clan-prize:2973.beasts"),{action:"prize",data:{week:2973,task:"beasts"}});
 for(const c of ["clan-help:1","clan-prize:2973","clan-prize:2973.gold","clan-prize:0.helps","clan-prize:2973.helps.1"])assert.equal(parseClan(c),null,c);
 assert.deepEqual([helpMs({start:0,end:5*60000}),helpMs({start:0,end:480*60000}),helpMs({start:0,end:30*86400000})],[60000,288000,3600000]);
 const sql=await readFile(new URL("./render-alpha-clan-work.sql",import.meta.url),"utf8");
 for(const [task,{each}] of Object.entries(CLAN_TASKS))assert.ok(sql.includes(`when '${task}' then ${each}`),"the database keeps the same goal");
 assert.ok(sql.includes(`>=${HELP.most} then continue`)&&sql.includes(`<=${HELP.least} then continue`));
 const p=player();await assert.rejects(p.act("clan-help"),/lair_unavailable/,"before the migration");
 const team={now:T,works:[{key:id,id:"den",to:4,start:T-1,end:T+9e6,n:2,done:false}],weeks:[0,1].map(n=>({week:2973-n,wolves:3,all:{places:18,beasts:0,helps:20},own:{places:1,beasts:0,helps:0},paid:n?["places"]:[]}))};
 const page=clanPage(raw());page.mine.team=team;assert.ok(isClanPage(page));assert.ok(!isClanPage({...page,mine:{...page.mine,team:{...team,weeks:[team.weeks[0]]}}}));
 assert.deepEqual(TASK_IDS.map(t=>taskState(team.weeks[0],t).ready),[true,false,false],"the goal and an own part");assert.equal(taskState(team.weeks[1],"places").ready,false);
 assert.equal(helpable(page.mine).length,1);assert.ok(teamNews(page.mine));
});
test("the level of the clan helps every lair and a gift is thanked once a day",()=>{
 const H=3600000,at=Math.floor(T/86400000)*86400000,plain=newLair(at),five={...plain,clanLevel:5},two={...plain,clanLevel:2};
 assert.deepEqual([1,2,3,4,5].map(l=>Object.values(clanPerks(l))),[[0,0],[3,5],[6,10],[9,15],[12,20]]);assert.deepEqual(clanPerks(0),{build:0,wood:0});
 assert.deepEqual([buildMs(plain,H),buildMs(two,H),buildMs(five,H)],[H,H*.97,H*.88]);
 const grown=(s,h)=>settleLair(s,at+h*H);
 assert.equal(grown(plain,5).wood-plain.wood,30);assert.equal(grown(five,5).wood-plain.wood,36);assert.ok(Number.isSafeInteger(grown(two,3.3).at));assert.ok(cleanLair(grown(two,3.3)));
 // The unfinished log survives any number of readings.
 let s=two;for(let i=1;i<=100;i++)s=settleLair(s,at+i*H/20);assert.equal(s.wood,grown(two,5).wood);
 let g=giveAway(plain,150,at);assert.equal(g.thanks,false);g=giveAway(g.state,60,at+H);assert.equal(g.thanks,true);g=giveAway(g.state,900,at+2*H);assert.equal(g.thanks,false);
 assert.equal(giveAway(g.state,GIVE.sum,at+25*H).thanks,true);
 // Without the migration the page is as it was.
 assert.equal(lairView(plain,at,1,undefined,undefined,{clans:true}).perks,undefined);
 assert.deepEqual(lairView({...five,gave:{d:at/86400000,n:70}},at,1,undefined,undefined,{clans:true}).perks,{build:12,wood:20,given:70});
 // One more free move: only in a clan, only when the own one is spent, only once.
 const spent={...five,map:{...newHome(7),moved:true}},can=s=>lairView(s,at,1,undefined,undefined,{clans:true,map:true}).perks.move;
 assert.deepEqual([spent,{...spent,clanLevel:0},{...spent,map:newHome(7)},{...spent,clanMove:true}].map(can),[true,undefined,undefined,undefined]);
 assert.deepEqual(parseClan("clan-move"),{action:"move",data:{}});assert.equal(parseClan("clan-move:1"),null);
 assert.throws(()=>cleanLair({...plain,gave:{d:-1,n:0}}),/invalid_lair_state/);
});
test("combined contributions grant one daily set of quarter-hour boosts, even on retry",async()=>{
 const p=player();p.lair.clanLevel=1;
 await p.act("clan-give:100.99");assert.equal(p.lair.haste,undefined);
 const id=randomUUID(),r=await p.act("clan-give:0.1",id);
 assert.deepEqual(await p.act("clan-give:0.1",id),r);
 assert.deepEqual(r.items,["hornq","featherq"]);
 await p.act("clan-give:200.0");
 assert.deepEqual([p.lair.dust.q,p.lair.haste.hornq,p.lair.haste.featherq],[2,1,1]);
});
