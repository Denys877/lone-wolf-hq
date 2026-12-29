import test from "node:test";
import assert from "node:assert/strict";
import {STRIKE} from "./map-world.mjs";
import {blow,hides,shieldOf,underAttack} from "./map-battle.mjs";
const raid=(home,there,more={})=>({name:"A",home:9,strike:{home,start:there-1000,there,leave:there+STRIKE.fight,end:there+STRIKE.fight+1000,...more}});
test("the squads fight only while the raid is on the spot",()=>{
 const p={home:5},list=[p,raid(5,10000)];
 assert.deepEqual([9999,10000,10000+STRIKE.fight-1,10000+STRIKE.fight].map(now=>underAttack(p,list,now)),[false,true,true,false]);
 assert.equal(underAttack({home:6},list,10000),false);
});
test("the dome closes after the fight and lasts as long as the shield of the server",()=>{
 const p={home:5},list=[p,raid(5,10000)];
 assert.deepEqual(shieldOf(p,list,9999),{until:0,since:0});
 assert.deepEqual(shieldOf(p,list,10000),{until:10000+STRIKE.shield,since:10000+STRIKE.fight});
 assert.deepEqual(shieldOf({home:5,shield:77},[],50),{until:77,since:0});
 // Whoever went to war after the raid has given the shield up; a squad sent before it changes nothing.
 assert.equal(shieldOf({home:5,strike:{home:1,start:20000}},list,30000).until,0);
 assert.equal(shieldOf({home:5,strike:{home:1,start:9000}},list,30000).until,10000+STRIKE.shield);
});
test("a blow swings back, strikes and rests, and only trees in front of a fight are seen through",()=>{
 assert.ok(blow(.27)<-.9);assert.equal(blow(.45),1);assert.equal(blow(.9),0);
 for(let f=0;f<1;f+=.01)assert.ok(Math.abs(blow(f)-blow(f+.001))<.05,"jump at "+f);
 const p={x:0,y:0,fight:true};
 assert.deepEqual([{x:50,y:120},{x:50,y:-20},{x:200,y:120}].map(n=>hides(n,p)),[true,false,false]);
 assert.ok(!hides({x:50,y:120},{x:0,y:0,fight:false}));
});
