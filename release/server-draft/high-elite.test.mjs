import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
const core=readFileSync("js/core.js","utf8");
const ctx=vm.createContext({document:{documentElement:{lang:"ru"}}});
vm.runInContext(core.slice(core.indexOf("function lwDisplayRank"),core.indexOf("function lwInsignia")),ctx);
const rank=ctx.lwDisplayRank,progress=ctx.lwRankProgress;
for(const [points,want] of [[600,"ELITA"],[4999,"ELITA"],[5000,"HIGH_ELITE"],[5001,"HIGH_ELITE"]])assert.equal(rank({rank:"ELITA",points}),want);
for(const r of ["ALPHA","OFFICER","RECRUE","VÉTÉRAN"])assert.equal(rank({rank:r,points:9000}),r);
assert.equal(rank({rank:"OFFICER",command_title:"WOLF_SECRETARY",points:9000}),"WOLF_SECRETARY");
assert.equal(progress({rank:"ELITA",points:4999}).target,5000);
assert.equal(progress({rank:"ELITA",points:5000}).target,0);
assert.equal(progress({rank:"ELITA",points:600}).base,600);
assert.equal(progress({rank:"VÉTÉRAN",points:100}).target,600);
for(const [lang,title] of [["ru","ВЫСШАЯ ЭЛИТА"],["uk","ВИЩА ЕЛІТА"],["en","HIGH ELITE"]]){ctx.document.documentElement.lang=lang;assert.equal(ctx.rankTitle("HIGH_ELITE"),title);}
for(const [lang,title] of [["ru","ЗАМЕСТИТЕЛЬ КОМАНДИРА"],["uk","ЗАСТУПНИК КОМАНДИРА"],["en","DEPUTY COMMANDER"]]){ctx.document.documentElement.lang=lang;assert.equal(ctx.rankTitle(rank({rank:"OFFICER",command_title:"WOLF_SECRETARY"})),title);assert.notEqual(ctx.rankTitle(rank({rank:"OFFICER"})),title);assert.notEqual(ctx.rankTitle(rank({rank:"RECRUE",command_title:"WOLF_SECRETARY"})),title);}
assert.equal(ctx.lwRankKey("WOLF_SECRETARY"),"secretary");
assert.equal(ctx.lwRankKey("HIGH_ELITE"),"high-elite");
const html=readFileSync("index.html","utf8");assert.ok(html.indexOf('data-high-elite-description')<html.indexOf('🏅 ELITA'));
console.log("PASS rank threshold, command roles, progress, three languages, hierarchy");
