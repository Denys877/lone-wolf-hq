import test from "node:test";
import assert from "node:assert/strict";
import {access} from "node:fs/promises";
import {DAY,MOONS,MOON,ORDER,moonOf,moonUntil,moonRoad,moonFury,moonGift,moonLine,moonGiftLine,isMoonGift} from "./moon.mjs";
import {SKY,moonPlace} from "./camp-moon.mjs";
import {SCENE,campFrame} from "./camp-scene.mjs";
import {materialDescription} from "./materials.mjs";
import {validateHunt} from "./hunt-client.mjs";
const day=moon=>ORDER.indexOf(MOONS.indexOf(moon))*DAY+5;
test("one moon a day: each comes three times in twelve days and never twice running",()=>{
 for(const m of MOONS)assert.equal(ORDER.filter(i=>MOONS[i]===m).length,3);
 for(let d=20800;d<20830;d++){assert.notEqual(moonOf(d*DAY),moonOf((d+1)*DAY));assert.equal(moonOf(d*DAY),moonOf(d*DAY+DAY-1));assert.equal(moonUntil(d*DAY+1),(d+1)*DAY);}
});
test("each moon adds only its own gift, never gold",()=>{
 const gain={xp:100,materials:{meat:2,hide:1,trophy:1}},always=()=>0,never=()=>.999;
 assert.deepEqual(moonGift("silver",gain,never),{xp:115,materials:gain.materials,moon:{id:"silver",xp:15}});
 assert.deepEqual(moonGift("blood",gain,always).materials,{meat:2,hide:2,trophy:1});assert.deepEqual(moonGift("blood",gain,never),gain);
 assert.deepEqual(moonGift("blood",{xp:1,materials:{}},always),{xp:1,materials:{}});
 assert.equal(moonGift("dark",gain,()=>.09).materials.essence,1);assert.deepEqual(moonGift("dark",gain,()=>.11),gain);
 assert.equal(moonGift("dark",{xp:9,materials:{essence:3,fang:3}},()=>.49,true).materials.essence,4);
 for(const m of ["silver","blood","fog",null])assert.deepEqual(moonGift(m,gain,always,true),gain);
 assert.deepEqual([moonFury("blood",7),moonFury("blood",8),moonFury("dark",50)],[0,.1,0]);
 assert.equal(moonRoad(120000,day("fog")),102000);assert.equal(moonRoad(120000,day("silver")),120000);assert.equal(moonRoad(5000,undefined),5000);
});
test("the player reads the moon and its gift; a damaged answer is refused",()=>{
 for(const l of ["ru","uk","en","fr","zh","ar"])for(const m of MOONS){assert.ok(moonLine(day(m),l).length>(l==="zh"?12:30));assert.doesNotMatch(moonLine(day(m),l),/undefined|NaN/);}
 assert.equal(moonGiftLine({id:"silver",xp:15},"ru",materialDescription),"🌕 Серебряная луна принесла: опыт +15");
 assert.match(moonGiftLine({id:"dark",material:"essence"},"ru",materialDescription),/^🌑 Тёмная луна принесла: .+\+1$/);
 for(const bad of [null,{},{id:"sun",xp:1},{id:"dark"},{id:"dark",xp:-1},{id:"dark",material:"<b>"}])assert.equal(isMoonGift(bad),false);
 const r={enemyId:"blood_fang",victory:true,xp:1,level:20,rounds:[{turn:1,dealt:1,received:0,health:5,enemyHealth:0}]};
 assert.deepEqual(validateHunt({...r,moon:{id:"dark",material:"essence"}},"blood_fang").moon,{id:"dark",material:"essence"});
 assert.throws(()=>validateHunt({...r,moon:{id:"x"}},"blood_fang"),/invalid_response/);
 assert.equal(MOON.xp,15);
});
test("the moon is seen whole on every screen and never leaves its sky",async()=>{
 for(const [w,h] of [[320,340],[320,348],[360,430],[360,520],[375,470],[390,560],[390,640],[402,703],[430,760],[360,720],[844,330],[1280,640]])for(const stage of [0,1,2,3]){
  const f=campFrame(w,h),top=-f.top/f.scale,{x,y}=moonPlace(stage,top);
  assert.ok(y-44>=top&&y+60<=SKY.box[3],"seen "+w+"x"+h);assert.ok(x>=740&&x<=802);
  assert.ok((x-22/f.scale)*f.scale+f.left>=0&&(x+22/f.scale)*f.scale+f.left<=w);
 }
 assert.deepEqual(moonPlace(1,0),{x:795,y:99.5});assert.ok(SKY.box[2]<=SCENE.width);
 for(const n of ["sky","moons"])await access(new URL("./assets/scenes/"+n+".webp",import.meta.url));
});
