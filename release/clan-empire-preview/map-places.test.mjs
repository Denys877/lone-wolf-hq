import test from "node:test";import assert from "node:assert/strict";
import {CELLS,MARKS,roomOf,wideOf} from "./map-places.mjs";
import {KINDS,SECTORS,placesAt} from "./map-world.mjs";
import {middle} from "./map-ground.mjs";
const seen=[];for(let n=0;n<8;n++)seen.push(...placesAt(Date.UTC(2026,11,31)+n*3*36e5,Array(SECTORS).fill(30)));
test("every place the map can show has a look of its own level, near and far",()=>{
 const all=new Set(seen.map(p=>p.kind+"."+p.level));assert.equal(new Set(seen.map(p=>p.kind)).size,Object.keys(KINDS).length);
 for(const id of all){const [kind,level]=id.split(".");assert.ok(CELLS[0][kind[0]+level],id);assert.ok(CELLS[level][kind]&&CELLS[level][kind+"+"],id);assert.ok(MARKS[kind+level],id);}
 for(const l of [1,2,3,4])for(const part of ["cart","saw","wheel","wolf"])assert.ok(CELLS[l][part],part+l);
});
test("places grew by half and more, stay smaller than the palace and make room at the water",()=>{
 let full=0;for(const p of seen.slice(0,1500)){const q={...p,...middle(p.cell)},w=wideOf(q)/roomOf(q);assert.ok(w>=215&&w<=290,p.kind+p.level+" "+w);if(roomOf(q)===1)full++;}
 assert.ok(full>1200,"full size "+full);
});
