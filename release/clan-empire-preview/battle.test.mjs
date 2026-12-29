import test from "node:test";
import assert from "node:assert/strict";
import {access,readFile} from "node:fs/promises";
import {FOES,MOVES,foeOf,moveOf,placeOf} from "./battle-cast.mjs";
import {rigs} from "./battle-rigs.mjs";
import {bend} from "./battle-rig.mjs";
import {addBattle,canBattle} from "./battle-view.mjs";
import {ENEMIES} from "./demo-rules/hunt.mjs";
import {BOSSES} from "./demo-rules/boss.mjs";
import {ANIMALS,INTENTS,PLACES} from "../../server/clan-empire/wilds/animals.mjs";
const here=p=>access(new URL(p,import.meta.url));
test("every enemy of the server has its own picture, joints and movement",async()=>{
 const ids=[...Object.keys(ANIMALS),...Object.keys(ENEMIES),...Object.keys(BOSSES)];assert.equal(ids.length,34);
 for(const id of ids){
  assert.ok(Object.hasOwn(FOES,id),id);const foe=foeOf(id);await here(foe.src);
  assert.ok(rigs[id].w>0&&rigs[id].legs.length>=2,id);
  assert.equal(!!foe.boss,Object.hasOwn(BOSSES,id),id);
 }
 // Something unseen, or a beast added later, is shown as a shadow.
 assert.equal(foeOf("later").name,"unknown");await here(foeOf("later").src);assert.equal(foeOf("toString").name,"unknown");
});
test("every place has a background and bosses fight in their own lairs",async()=>{
 for(const place of Object.keys(PLACES))await here(placeOf("hare",place));
 const lairs=Object.keys(BOSSES).map(id=>placeOf(id));assert.equal(new Set(lairs).size,5);for(const l of lairs)await here(l);
 await here(placeOf("hare","later"));
});
test("every habit of the server is a movement that starts and ends at rest",()=>{
 for(const [intent,rule] of Object.entries(INTENTS)){
  const m=moveOf(foeOf("hare"),intent,1);assert.ok(MOVES[intent]||["call","decree"].includes(intent),intent);
  if(rule.d>=1)assert.ok(m.hits.length,intent+" must land");
 }
 for(const [name,m] of Object.entries(MOVES)){
  assert.ok(m.time>=500&&m.time<=1200,name);assert.ok(m.hits.every(h=>h>.2&&h<.9),name);
  for(const k of [0,1]){const p=m.pose(k,100);assert.ok(Math.abs(p.x??0)<13&&Math.abs(p.y??0)<1&&Math.abs(p.rot??0)<.01&&(p.alpha??1)>.98,name+" at "+k);}
 }
 for(const id of [...Object.keys(ENEMIES),...Object.keys(BOSSES)]){assert.notEqual(moveOf(foeOf(id),"rush",1),moveOf(foeOf(id),"strike",1),id);assert.equal(moveOf(foeOf(id),"open",0),MOVES.stagger);}
});
test("a figure at rest is exactly the painting, and its feet stay on the ground",()=>{
 for(const [id,rig] of Object.entries(rigs)){
  const [x,y]=bend(rig,{},.3,.4);assert.deepEqual([x,y],[.3,.4],id);
  const foot=bend(rig,{breath:.02,crouch:.1},.3,1);assert.ok(Math.abs(foot[1]-1)<.001,id);
 }
});
test("without a canvas the hunt keeps its text and pictures",()=>{
 assert.equal(canBattle({defaultView:null}),false);assert.equal(addBattle({},null,{}),false);
});
test("the stage only shows: it neither decides nor sends anything",async()=>{
 for(const f of ["battle-stage","battle-view","battle-rig","battle-cast","battle-sound"]){
  const code=await readFile(new URL(f+".mjs",import.meta.url),"utf8");
  assert.doesNotMatch(code,/session\.|fetch\(|execute\(|sessionStorage/,f);
 }
});

test("everyone stands on the ground and the wolves keep their eyes on the player",()=>{
 for(const id of Object.keys(FOES)){
  const {rig,faces}=foeOf(id);
  assert.ok(rig.feet.length>0,id);
  for(const [x,y,w] of rig.feet)assert.ok(x>0&&x<1&&y>.9&&y<=1&&w>0,id);
  if(/wolf$|fox$|alpha$|leader$|fang$|king$/.test(id)&&id!=="cursed_werewolf"){assert.equal(faces,1,id);assert.ok(rig.head[0]<.25&&rig.mouth[0]<.1,id+" is seen from the side");}
 }
 assert.ok(!Object.values(FOES).some(f=>f.mood.hover));
});
test("the measures of the fight are those of the owner, a third of his 1200",async()=>{
 const stage=await readFile(new URL("battle-stage.mjs",import.meta.url),"utf8");
 assert.match(stage,/GROUND=273,HERO=196,HX=100,FX=300/);
 const tall={black_wolf:[400,430],forest_wolf:[400,430],white_wolf:[410,440],wolf_king:[500,530],red_fox:[300,330],black_fang:[430,460],elk:[520,550],blood_fang:[440,470]};
 // The painting has a thin empty border: about .98 of its height is the animal.
 for(const [id,[low,high]] of Object.entries(tall)){const h=foeOf(id).size*3*.982;assert.ok(h>=low&&h<=high,id+" "+h);}
});
test("a fighter who lost pictures or canvases is put together again",async()=>{
 const stage=await readFile(new URL("battle-stage.mjs",import.meta.url),"utf8");
 // Asked for again, and a figure with a hole does not count as dressed.
 assert.match(stage,/--left\?win\.setTimeout\(\(\)=>picture\(src,left\)/);assert.match(stage,/all\.includes\(null\)\)heroKey=""/);
 // Every sheet is sealed, and the seals are looked at while the fight is on the screen.
 assert.match(stage,/return seal\(c\)/);assert.match(stage,/hero\.arm,hero\.shield,hero\.figure\.source\]\.every\(whole\)/);assert.match(stage,/seenAt=now;mend\(\)/);
});
