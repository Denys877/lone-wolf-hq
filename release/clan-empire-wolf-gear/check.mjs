import {readFileSync as read,existsSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {slots,layers,suit} from './layers.mjs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const m=JSON.parse(read('manifest.json'));
assert.equal(m.sets.length,6);
let tests=0;
for(const form of Object.keys(m.forms))for(const s of m.sets){
 for(const k of slots)assert(existsSync(s.icons[k]));
 for(const p of ['hall','camp']){
  for(const o of Object.values((form==='marked'?s:s.forms[form])[p])){
   assert.equal(read(o.path).toString('ascii',8,12),'WEBP');
   assert(o.x>=0&&o.y>=-60&&o.x+o.width<=m[p][0]&&o.y+o.height<=m[p][1],o.path);
  }
  for(let mask=0;mask<128;mask++){
   const sel=suit(s.id);
   for(let j=0;j<7;j++)if(mask&(1<<j))delete sel[slots[j]];
   const stack=layers(m,p,sel,{form,campHelmet:true});
   for(const a of stack)assert(existsSync(a.path),a.path);
   assert.equal(stack.some(a=>a.path.match(/[/_-]weapon[_.-]/)),!!sel.weapon);
   assert.equal(stack.some(a=>a.path.match(/[/_-]shield[_.-]/)),!!sel.shield);
   assert.equal(stack.some(a=>a.path.match(/[/_-]helmet[_.-]/)),!!sel.helmet);
   tests++;
  }
 }
}
console.log(tests,'layer configurations OK');
for(const form of Object.keys(m.forms)){
 for(const pose of ['hall','camp']){
  for(const s of m.sets){
   const native=layers(m,pose,suit(s.gameId),{form});
   assert.deepEqual(native,layers(m,pose,suit(s.id),{form}));
   const bare=layers(m,pose,{},{form});
   assert(bare.some(o=>o.path.endsWith(form==='marked'?'/body.webp':form+'-body.webp' )||o.path.endsWith('/'+form+'/body.webp')));
  }
 }
}
