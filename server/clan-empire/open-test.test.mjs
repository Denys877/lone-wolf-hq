import test from "node:test";
import assert from "node:assert/strict";
import {createMemoryRateLimiter,PLAYER_LIMIT,GLOBAL_LIMIT} from "./memory-rate-limiter.mjs";
import {allowedNickname} from "./nickname.mjs";
import {guideSteps} from "../../release/clan-empire-preview/guide-view.mjs";
test("limits: one noisy player never uses up the others' share",async()=>{
 let t=0;const l=createMemoryRateLimiter({now:()=>t});
 for(let i=0;i<PLAYER_LIMIT;i++)assert.equal(await l({key:"a"}),true);
 for(let i=0;i<GLOBAL_LIMIT;i++)assert.equal(await l({key:"a"}),false);
 assert.equal(await l({key:"b"}),true);
 t=60000;assert.equal(await l({key:"a"}),true);
 const g=createMemoryRateLimiter({now:()=>0,global:3});
 assert.deepEqual(await Promise.all(["a","b","c","d"].map(key=>g({key}))),[true,true,true,false]);
});
test("names: insults and impostors are refused, ordinary names are not",()=>{
 for(const n of ["Волк","Барсук","Корабля","Рубля","Застрахуй","Оскорблять","Хлеб","Серебро","Мудрец","Херсон","Wolf CI","Silver CI","Scunny","Dickens","Cockatoo","Adminton","Тень 77","Ночной Клык","Lone Wolf","Сірий Вовк","Требуха","Потребитель","Употреблять","Учеба","Хулиган","Шерхан","🐺 Wolf","Butch","Небо","Команда","Подстрахуй","Хлебать","Погребальный","Употреблять","Nigeria","Себастьян","Ослаблять"])assert.equal(allowedNickname(n),true,n);
 for(const n of ["хуй","ХУЙло","Пи3да","пиииизда","ебать","заебал","ниггер".replace("ниггер","niggger"),"блять","fuck","F.U.C.K","fuuuck","fvck".replace("v","u"),"xуй","Сука","cyka","блядь","Admin","админ","Аdmin","moderator","a","  ","--","Wo\u202elf","Wo\u200blf",null,"x".repeat(33)])assert.equal(allowedNickname(n),false,String(n));
});
test("guide follows real progress",()=>{
 const s={character:{totalXp:0},inventory:{items:[]}};
 assert.deepEqual(guideSteps(s),[false,false]);
 assert.deepEqual(guideSteps({character:{totalXp:5},inventory:{items:[{equipped:true}]},lair:{founded:true,army:{barracks:{level:1},used:3}}}),[true,true,true,true,true]);
 assert.deepEqual(guideSteps({...s,lair:{founded:false}}),[false,false,false,false,false]);
});
