import test from "node:test";
import assert from "node:assert/strict";
import {prepareTestLaunch} from "./test-launch.mjs";
const cfg={approvedHost:"alpha.example.test",appUrl:"https://alpha.example.test/clan-empire-test/",botUsername:"LoneWolfClanEmpireTestBot",telegramIds:["123"]};
test("test launch binds approved origin, bot and verified subjects without putting IDs in URL",()=>{
 const launch=prepareTestLaunch(cfg);
 assert.equal(launch.menu.web_app.url,cfg.appUrl);
 assert.ok(launch.allowSubject("123"));assert.equal(launch.allowSubject("124"),false);
 assert.equal(JSON.stringify(launch).includes("123"),false);
});
test("reject empty access, wrong bot, credentials, query, fragments and foreign host",()=>{
 for(const bad of [{telegramIds:[]},{telegramIds:[123]},{botUsername:"ProductionBot"},{approvedHost:"localhost"},{approvedHost:"example.supabase.co"},
 ...[cfg.appUrl+"?token=abc",cfg.appUrl+"#abc",cfg.appUrl.replace("https","http"),cfg.appUrl.replace("alpha.","user@alpha."),cfg.appUrl.replace("alpha.","other.")].map(appUrl=>({appUrl}))])
 assert.throws(()=>prepareTestLaunch({...cfg,...bad}));
});
