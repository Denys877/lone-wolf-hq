import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const match=readFileSync('js/mlbb-matches.js','utf8');
const session=readFileSync('js/multi-session.js','utf8');
test('full ID, loss, manual fallback, localized auth errors',()=>{
 const ctx=vm.createContext({});vm.runInContext(match,ctx);
 const p=ctx.lwMatchPayload({battle:{value:'1234567890123456789'},hero:{value:''},kills:{value:'0'},deaths:{value:'0'},assists:{value:'0'},result:{value:'loss'},mvp:{checked:false}});
 assert.equal(p.battle_id,'1234567890123456789');assert.equal(p.win,false);assert.equal(p.hero,'UNKNOWN');
 assert.match(ctx.lwMatchAuthMessage('401','uk'),/Telegram/);assert.match(ctx.lwMatchAuthMessage('session_required','ru'),/Сессия/);assert.match(ctx.lwMatchAuthMessage('device_limit','en'),/Device limit/);
});
test('timeout fallback without AbortSignal.timeout',async()=>{
 let options,cleared=false;const ctx=vm.createContext({fetch:async(u,o)=>{options=o;return {ok:true}},AbortController,setTimeout:()=>7,clearTimeout:id=>{cleared=id===7}});
 vm.runInContext(match,ctx);await ctx.lwMatchFetch('url',{method:'POST'},1000);assert.ok(options.signal);assert.ok(cleared);
});
test('upload waits for authorized device and blocks revoked session',async()=>{
 const trace=[];let resolveStart;
 const window={fetch:async(u,o)=>{trace.push(['post',o.headers.get('x-lw-session')]);return 'ok'},LWMultiSession:{start:()=>{trace.push(['start']);return new Promise(r=>resolveStart=r)},credential:()=> 'a'.repeat(64)}};
 const ctx=vm.createContext({window,location:{href:'https://denys877.github.io/lone-wolf-hq/'},URL,Headers});
 vm.runInContext(session.slice(session.indexOf('/* Scoped transport adapter')),ctx);
 const url='https://ncbsueoengjrqeovushl.supabase.co/functions/v1/mlbb-upload-release9';
 const opts={method:'POST',headers:{'x-telegram-init-data':'test'},body:'image'};
 const pending=window.fetch(url,opts);assert.equal(trace.length,1);resolveStart({allowed:true});assert.equal(await pending,'ok');assert.equal(trace[1][1],'a'.repeat(64));
 window.LWMultiSession.start=()=>Promise.reject(Error('session_revoked'));await assert.rejects(window.fetch(url,opts),/session_revoked/);assert.equal(trace.length,2);
});
