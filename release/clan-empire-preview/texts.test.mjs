import test from "node:test";
import assert from "node:assert/strict";
import {liveModules,read} from "./live-files.mjs";
import {localReset} from "./local-time.mjs";
// The text checker. The rules are explained in .claude/agents/clan-texts.md.
const rules={
 "contrast (not X but Y)":/, а не [\p{L}]|(?<!\p{L})[Нн]е (?:просто|только) |(?<!\p{L})[Нн]е [^.!?|«»]{2,40}, а |(?<!\p{L})[Нн]е тільки |(?<!\p{L})not (?:just|only|merely) |, not (?:the|at|on|in|a|their|after|before) /u,
 "technical word":/\bUTC\b|\bAPI\b|\bCLOSED ALPHA\b|операци|операці|запрос(?!и)|[Лл]имит|[Лл]іміт|сеанс|[Хх]ранилище недо|[Дд]анн(?:ые|ых)|(?<!\p{L})[Дд]ані(?!\p{L})|your data/u,
 "formal address":/(?<!\p{L})[Вв]аш\p{L}*|\p{L}(?:ь|й)те(?!\p{L})/u
};
async function strings(){
 const out=[];
 for(const file of [...await liveModules(),"closed-alpha.html"]){
  const source=(await read(file)).replace(/^\s*\/\/.*$/gm,"");
  if(file.endsWith(".html")){for(const m of source.matchAll(/>([^<]*\p{L}[^<]*)</gu))out.push([file,m[1]]);continue;}
  for(const m of source.matchAll(/"((?:[^"\\\n]|\\.)*)"|`([^`]*)`/g)){const text=m[1]??m[2];if(/[а-яіїєґ]/i.test(text)||/[a-z] [a-z]/i.test(text))for(const part of text.split("\n"))out.push([file,part]);}
 }
 return out;
}
const lines=await strings();
for(const [name,rule] of Object.entries(rules))test("no text of the game has a "+name,()=>{
 assert.ok(lines.length>3000);
 assert.deepEqual(lines.filter(([,text])=>rule.test(text)&&!text.startsWith("ДЕМОНСТРА")).map(l=>l.join(": ").slice(0,160)),[]);
});
test("resets are told in the player's own time",()=>{
 const now=Date.UTC(2026,11,28,3),kyiv="Europe/Kyiv";
 assert.equal(localReset("ru",false,now,kyiv),"02:00");
 assert.match(localReset("ru",true,now,kyiv),/^понедельник.*02:00$/);
 assert.match(localReset("en",true,now,"America/New_York"),/^Sunday.*19:00$/);
 assert.equal(localReset("uk",false,Date.UTC(2027,6,1,9),kyiv),"03:00");
});
test("every text that speaks Ukrainian speaks French, Chinese and Arabic too",async()=>{
 for(const file of await liveModules()){
  const source=await read(file),count=lang=>[...source.matchAll(new RegExp("(?<![\\p{L}\\d_])"+lang+":(?!:)","gu"))].length;
  assert.equal(count("fr"),count("uk"),file);assert.equal(count("zh"),count("uk"),file);assert.equal(count("ar"),count("uk"),file);
 }
});
test("the forest beasts have their own names in every language",async()=>{
 const {forestActions}=await import("./forest-actions.mjs"),snapshot={character:{level:60,energy:100,health:100}};
 const names=["ru","uk","en","fr","zh","ar"].map(l=>forestActions(snapshot,l).map(a=>a.label).join());
 assert.equal(new Set(names).size,6);assert.doesNotMatch(names[4],/[A-Za-zА-я]/);assert.ok(!names.some(n=>/undefined/.test(n)));
});
