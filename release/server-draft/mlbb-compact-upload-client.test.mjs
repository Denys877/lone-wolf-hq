import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const ctx=vm.createContext({window:{Telegram:{WebApp:{initData:'fresh'}}},AbortController,setTimeout,clearTimeout});
for(const f of ['js/mlbb-evidence.js','js/mlbb-compact-form.js'])vm.runInContext(readFileSync(f,'utf8'),ctx);
// Real JPEG signature, created in the page realm like a browser File would be.
const bytes=vm.runInContext('Uint8Array.from({length:20},(_,i)=>[255,216,255][i]??42).buffer',ctx);
const file={size:20,type:'image/jpeg',arrayBuffer:async()=>bytes};
const cfg={endpoint:'https://example.test',publicJwt:'test',initData:'old'};
test('five-match upload preserves bytes, fresh identity and receipt',async()=>{
 const result=await ctx.lwCompactSubmit(cfg,file,{wins:5,losses:0,mvp:0},async(u,o)=>{
  assert.equal(o.body,bytes);assert.equal(o.headers['x-telegram-init-data'],'fresh');assert.equal(JSON.parse(decodeURIComponent(o.headers['x-match-data'])).wins,5);
  return {ok:true,json:async()=>({ok:true,id:'test-id',status:'pending'})};
 });assert.equal(result.id,'test-id');
});
test('503 and non-JSON failures never report success',async()=>{
 await assert.rejects(ctx.lwCompactSubmit(cfg,file,{wins:5,losses:0,mvp:0},async()=>({ok:false,status:503,json:async()=>{throw Error()}})),/503/);
 assert.match(ctx.lwCompactError('503','ru'),/не подтвердил/);
 assert.match(ctx.lwCompactError('session_required','uk'),/Сеанс/);
});
