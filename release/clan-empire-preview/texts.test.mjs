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
test("the lore is whole in three languages, short, and for any wolf",async()=>{
 const {loadText,pick}=await import("./wilds/text.mjs"),{ITEM_CATALOG}=await import("./demo-rules/item-catalog.mjs");
 const paths=(v,at="")=>v!==null&&typeof v==="object"?Object.entries(v).flatMap(([k,x])=>paths(x,at+"/"+k)):[[at,v]],shape=[];
 for(const lang of ["ru","uk","en"]){
  const {lore,...t}=await loadText(lang),all=paths(lore);shape.push(all.map(([at])=>at));
  for(const [at,text] of all){
   assert.ok(text.trim()===text&&text.length>=8&&text.length<=(at.startsWith("/saga")?260:170),lang+at+" "+text.length);
   assert.doesNotMatch(text,/(?<!\p{L})т[ыи] (?:\p{L}+ )?\p{L}+(?:л|лся|в|вся)(?!\p{L})/iu,lang+at);
  }
  assert.equal(new Set(all.map(([,x])=>x)).size,all.length,lang);
  for(const {id} of ITEM_CATALOG){const [slot,rarity]=id.split("_");assert.ok(lore.items[slot][["common","uncommon","rare","epic","legendary"].indexOf(rarity)],id);}
  for(const id of Object.keys(lore.notes))assert.ok(t.notes[id],id);for(const id of Object.keys(lore.ends))assert.ok(t.outcomes[id],id);
 }
 assert.deepEqual(shape[1],shape[0]);assert.deepEqual(shape[2],shape[0]);
 const list=["a","b","c"];assert.equal(pick(list,"x1"),pick(list,"x1"));assert.equal(new Set(Array.from({length:40},(_,i)=>pick(list,"run"+i))).size,3);
});
