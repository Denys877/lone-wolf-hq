import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {storeCompactReport} from './compact-upload/store-report.mjs';
const input={memberId:7,hash:'h',path:'compact/7/h',bytes:new Uint8Array(1),mime:'image/png',wins:3,mvp:0};
function fake({upload=null,insert=null,commits=!insert,readError=null}={}){
 const files=new Set(),rows=[],calls=[];
 const query={select:()=>query,eq:()=>query,maybeSingle:async()=>({data:rows[0]??null,error:readError})};
 return {files,rows,calls,storage:{from:()=>({upload:async p=>{calls.push('upload');if(files.has(p))return {error:{statusCode:'409',error:'Duplicate',message:'The resource already exists'}};if(upload)return {error:upload};files.add(p);return {error:null};},remove:async()=>{calls.push('remove');files.clear();return {error:null};}})},
  from:()=>({...query,insert:()=>({select:()=>({single:async()=>{if(commits&&!rows.length)rows.push({id:'r1',status:'pending'});return insert?{error:insert}:{data:rows[0],error:null};}})})})};
}
test('normal upload registers once',async()=>{const db=fake();assert.deepEqual(await storeCompactReport(db,input),{created:true,status:201,body:{ok:true,id:'r1',status:'pending'}});});
test('retry after an interrupted upload reuses the stored image',async()=>{const db=fake();db.files.add(input.path);assert.equal((await storeCompactReport(db,input)).status,201);});
test('lost response of a committed insert returns the report and keeps evidence',async()=>{const db=fake({insert:{message:'connection lost'},commits:true});const r=await storeCompactReport(db,input);assert.equal(r.status,200);assert.equal(r.body.id,'r1');assert.equal(r.created,false);assert.ok(db.files.has(input.path));});
test('failed or unverifiable insert never deletes evidence and stays retryable',async()=>{for(const readError of [null,{message:'down'}]){const db=fake({insert:{message:'x'},readError});assert.equal((await storeCompactReport(db,input)).status,503);assert.ok(!db.calls.includes('remove'));}});
test('real storage failure does not register a report',async()=>{const db=fake({upload:{statusCode:'500',message:'down'}});assert.equal((await storeCompactReport(db,input)).status,503);assert.equal(db.rows.length,0);});
test('five-match award limit is identical in the client and the server draft',()=>{const c=readFileSync('js/mlbb-compact-review.js','utf8'),s=readFileSync('release/server-draft/compact-review/index.ts','utf8');assert.match(c,/points\.max="500"/);assert.match(c,/n>500\)/);assert.match(s,/body\.points>500\)/);assert.doesNotMatch(c+s,/2147483647/);});
