import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync('index.html','utf8');
const main=readFileSync('js/main.js','utf8');
const controller=html.match(/<script id="lw-splash-controller">([\s\S]*?)<\/script>/)[1];
const startup=main.slice(main.indexOf('if(window.LWSplash)window.LWSplash.begin();'),main.indexOf('window.addEventListener("online"'));
function fixture(){
 const splash={hidden:false};const events={};let timer,cleared=false;
 const ctx=vm.createContext({window:{},document:{getElementById:()=>splash,addEventListener:(name,fn)=>events[name]=fn},setTimeout:(fn,ms)=>{assert.equal(ms,20000);timer=fn;return 1},clearTimeout:()=>{cleared=true}});
 vm.runInContext(controller,ctx);
 return {ctx,splash,events,timeout:()=>timer(),cleared:()=>cleared};
}
test('first successful or failed load hides splash immediately, not DOM ready',async()=>{
 for(const outcome of [true,false,'reject']){
  const f=fixture();let settle,fail;f.ctx.load=()=>new Promise((res,rej)=>{settle=res;fail=rej});
  vm.runInContext(startup,f.ctx);f.events.DOMContentLoaded();assert.equal(f.splash.hidden,false);
  if(outcome==='reject')fail(Error('network'));else settle(outcome);
  await Promise.resolve();await Promise.resolve();
  assert.equal(f.splash.hidden,true);assert.equal(f.cleared(),true);
 }
});
test('missing startup and hung startup fail open; finish is idempotent',()=>{
 const a=fixture();a.events.DOMContentLoaded();assert.equal(a.splash.hidden,true);
 const b=fixture();b.ctx.window.LWSplash.begin();b.events.DOMContentLoaded();assert.equal(b.splash.hidden,false);b.timeout();assert.equal(b.splash.hidden,true);b.ctx.window.LWSplash.finish();assert.equal(b.splash.hidden,true);
});
test('splash markup is inline, mobile-safe, reduced-motion aware and versioned',()=>{
 assert.match(html,/<style id="lw-splash-style">/);assert.match(html,/prefers-reduced-motion:reduce/);assert.match(html,/<div id="lw-splash" role="status"/);assert.match(html,/<noscript><style>#lw-splash/);assert.match(html,/main\.js\?v=[^"]*splash1/);assert.ok(html.indexOf('id="lw-splash"')<html.indexOf('src="js/main.js'));
});
