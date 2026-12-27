import test from "node:test";
import assert from "node:assert/strict";
import {TALES,COMMON,WISH,BLESS,PICKS,wishes,blessing,flameView,flameChoice,flameGift,isFlameView,isFlameResult} from "./flame.mjs";
import {flameText} from "./flame-text.mjs";
import {guestText} from "./guest-text.mjs";
import {flameLeft,flameGiftLine,mountFlame} from "./camp-flame.mjs";
const DAY=86400000;
test("fourteen tales, whole in three languages, short and for any wolf",()=>{
 assert.equal(TALES.length,14);
 const ui=Object.keys(flameText("ru").ui);
 for(const lang of ["ru","uk","en"]){
  const t=flameText(lang);assert.equal(t.stories.length,14);assert.deepEqual(Object.keys(t.ui),ui);
  assert.equal(new Set([...t.stories,...guestText(lang).stories].map(s=>s.title)).size,14+guestText(lang).stories.length,"no title of the night guest again");
  for(const [i,s] of t.stories.entries()){
   const where=lang+(i+1);
   assert.ok(s.title.length<=34&&s.picks.length===3&&s.start.length>60&&s.start.length<=300,where);
   for(const [label,end] of s.picks)assert.ok(label.length<=34&&end.length>30&&end.length<=170,where+" "+label+" "+label.length+" "+end.length);
   assert.doesNotMatch(JSON.stringify(s),/(^|[^а-яёіїє])ти?ы? [а-яёіїє]+(л|ла|лся|лась|в|вся)(?![а-яёіїє])/iu,where);
  }
 }
 for(const list of TALES)assert.equal(new Set(list.map(g=>Object.keys(g)[0])).size,3);
});
test("one tale a day in order, and after the last the fire begins again",()=>{
 let saved,now=9*DAY+5;
 for(let n=1;n<=16;n++){
  const v=flameView(saved,now),story=(n-1)%14+1;assert.ok(isFlameView(v));assert.equal(v.tale,story);
  assert.equal(flameChoice(saved,"t"+(story%14+1)+"a",now),null);
  const made=flameChoice(saved,"t"+story+PICKS[n%3],now);assert.deepEqual(made.gift,TALES[story-1][n%3]);assert.ok(isFlameResult(made.result));
  saved=made.saved;assert.equal(flameView(saved,now).tale,null);assert.equal(flameChoice(saved,"t"+(story%14+1)+"a",now),null);
  now+=DAY*(n%5===0?4:1);
 }
});
test("a wish names its reward beforehand and comes true once a day",()=>{
 for(let d=0;d<4;d++){
  const now=d*DAY+DAY-1,v=flameView(undefined,now);assert.equal(v.wish,COMMON[d]);assert.deepEqual(Object.keys(wishes(now)),["gold","xp",COMMON[d]]);
  assert.deepEqual(wishes(v.next-1),wishes(now),"the page counts the same wishes");
  const made=flameChoice(undefined,"w"+COMMON[d],now);assert.deepEqual(made.gift,{[COMMON[d]]:WISH.material});
  assert.equal(flameChoice(undefined,"w"+COMMON[(d+1)%4],now),null);assert.equal(flameChoice(made.saved,"wgold",now),null);assert.ok(flameChoice(made.saved,"wgold",now+1));
 }
});
test("a blessing lasts its time, never twice a day and never two at once",()=>{
 const late=5*DAY-3600000,made=flameChoice(undefined,"mgold",late);
 assert.deepEqual(made.result.bless,{id:"gold",until:late+BLESS.ms});assert.ok(isFlameResult(made.result));
 assert.equal(flameChoice(made.saved,"mxp",late+1),null);
 assert.equal(flameView(made.saved,5*DAY).moon,false,"the next day waits for the end of the old one");
 assert.equal(flameView(made.saved,late+BLESS.ms).moon,true);assert.equal(blessing(made.saved,late+BLESS.ms),null);
 assert.match(flameLeft({bless:made.result.bless},late,"ru"),/\+10% золота, ещё 2 ч$/);assert.equal(flameLeft({bless:made.result.bless},late+BLESS.ms,"ru"),"");
 const win={gold:34,xp:41,materials:{hide:2,essence:1,trophy:1}};
 assert.deepEqual(flameGift(null,win,()=>0),{...win,add:null});
 assert.deepEqual(flameGift({id:"gold"},win),{...win,gold:37,add:{gold:3}});assert.deepEqual(flameGift({id:"xp"},win),{...win,xp:45,add:{xp:4}});
 assert.deepEqual(flameGift({id:"material"},win,()=>0),{...win,materials:{hide:4,essence:1,trophy:1},add:{hide:2}});
 assert.deepEqual(flameGift({id:"material"},win,()=>.5),{...win,add:null});
 assert.match(flameGiftLine({gold:3},"uk"),/принесло: Золото \+3/);
});
test("damaged requests and answers are refused",()=>{
 for(const bad of ["","t0a","t15a","t1d","t01a","w","wfang","wtoString","m","mall","x","mgold "])assert.equal(flameChoice(undefined,bad,DAY),null,bad);
 for(const bad of [{flame:"tale",tale:15,pick:"a",gift:{gold:1}},{flame:"wish",gift:{crystals:5}},{flame:"wish",gift:{gold:1,xp:1}},{flame:"moon",bless:{id:"all",until:1}},{flame:"x"}])assert.equal(isFlameResult(bad),false);
});
test("the answer is shown even though the page forgets the last one while it waits",()=>{
 const sent=[],log=[];let flashes=0;const node=(tag,text)=>{const n={tag,text,setAttribute(){}};log.push(n);return n;},page=()=>{log.length=0;if(f.key()!==null)(f.inside()?f.draw:f.list)(node);return log.map(n=>n.text).filter(Boolean);};
 const press=text=>{const i=log.findIndex(n=>n.text===text);(log[i].onclick?log[i]:log[i-1]).onclick();page();};
 const f=mountFlame({act:c=>sent.push(c),flash:()=>flashes++,redraw:()=>{}}),t=flameText("ru").ui,old={flame:"tale",tale:1,pick:"a",gift:{gold:15}};
 const fresh=flameView(undefined,DAY),used=flameView({wish:{day:1}},DAY);
 f.show(fresh,DAY,{result:old},"ru");page();press(t.wish);press("Золото +15");press(t.wishYes);assert.deepEqual(sent,["wild:flame:wgold"]);
 f.show(fresh,DAY,{busy:true,result:null},"ru");assert.ok(page().includes(t.wishSure));
 f.show(used,DAY,{busy:true,result:null},"ru");assert.equal(f.key(),null,"the card waits for the ending");
 f.show(used,DAY,{result:{flame:"wish",gift:{gold:15}}},"ru");assert.ok(page().includes(t.wishDone)&&log.some(n=>n.text==="Получено: Золото +15"));assert.equal(flashes,1);
 f.show(used,DAY,{result:{flame:"wish",gift:{gold:15}}},"ru");
 press(t.back);assert.equal(f.inside(),false);press(t.moon);assert.equal(f.inside(),true);
 f.show({...used,moon:false},DAY,{},"ru");assert.equal(f.inside(),false,"used on another phone");
});
