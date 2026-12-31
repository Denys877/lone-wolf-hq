import {readFileSync as read,existsSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {slots,layers,suit} from './layers.mjs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const m=JSON.parse(read('manifest.json'));
assert.equal(m.sets.length,6);
let tests=0;
for(const s of m.sets){
 for(const k of slots)assert(existsSync(s.icons[k]));
 for(const p of ['hall','camp']){
  for(const o of Object.values(s[p])){
   assert.equal(read(o.path).toString('ascii',8,12),'WEBP');
   assert(o.x>=0&&o.y>=-60&&o.x+o.width<=m[p][0]&&o.y+o.height<=m[p][1],o.path);
  }
  for(let mask=0;mask<128;mask++){
   const sel=suit(s.id);
   for(let j=0;j<7;j++)if(mask&(1<<j))delete sel[slots[j]];
   const stack=layers(m,p,sel,{campHelmet:true});
   for(const a of stack)assert(existsSync(a.path),a.path);
   assert.equal(stack.some(a=>a.path.includes('/weapon')),!!sel.weapon);
   assert.equal(stack.some(a=>a.path.includes('/shield')),!!sel.shield);
   assert.equal(stack.some(a=>a.path.includes('/helmet')),!!sel.helmet);
   tests++;
  }
 }
}
console.log(tests,'layer configurations OK');
