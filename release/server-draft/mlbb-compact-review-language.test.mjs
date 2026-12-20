import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source=fs.readFileSync('js/mlbb-compact-review.js','utf8');
test('compact review localizes labels and preserves manual confirmation and PTS',async()=>{
 class Node{
  constructor(tag){this.tag=tag;this.children=[];this.handlers={};this.style={removeProperty(){}};this.isConnected=true;this.value='';this.textContent='';}
  append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}
  replaceChildren(...nodes){this.children=[];this.append(...nodes);}
  contains(n){return this===n||this.children.some(c=>c.contains(n));}
  setAttribute(){}
  addEventListener(k,f){this.handlers[k]=f;}
  querySelectorAll(tag){return this.children.flatMap(n=>[...(n.tag===tag?[n]:[]),...n.querySelectorAll(tag)]);}
  closest(){return null;}
  remove(){this.parent.children=this.parent.children.filter(x=>x!==this);}
 }
 const root=new Node('root'),html={lang:'ru'},calls=[];let observe;
 const document={documentElement:html,createElement:t=>new Node(t),createTextNode:()=>new Node('#text')};
 const window={lwMountFangReview:()=>true};
 const fetch=async(url,opt)=>{const body=JSON.parse(opt.body);calls.push(body);return {ok:true,json:async()=>body.action==='list'?{ok:true,items:[{id:'report',author:'Wolf',created_at:'2026-12-19T00:00:00Z',image:'https://ncbsueoengjrqeovushl.supabase.co/test'}]}:{ok:true}};};
 vm.runInNewContext(source,{window,document,fetch,URL,MutationObserver:class{constructor(f){observe=f;}observe(){}disconnect(){}}});
 window.lwMountCompactReview(root,{endpoint:'test',publicJwt:'test',initData:'test'});
 await new Promise(setImmediate);
 const img=root.querySelectorAll('img')[0];img.naturalWidth=100;img.handlers.load();
 const points=root.querySelectorAll('input')[0];points.value='45';
 const label=root.querySelectorAll('label')[0].children[0];
 assert.equal(label.nodeValue,'Количество PTS');
 html.lang='uk';observe();assert.equal(label.nodeValue,'Кількість PTS');
 const approve=root.querySelectorAll('button')[1];assert.equal(approve.textContent,'Підтвердити');
 await approve.handlers.click();assert.equal(calls.length,1);assert.match(approve.textContent,/Нарахувати 45 PTS/);
 html.lang='en';observe();assert.equal(approve.textContent,'Award 45 PTS — confirm');
 await approve.handlers.click();assert.deepEqual(calls[1],{action:'review',id:'report',approve:true,points:45});
 assert.equal(points.disabled,true);assert.ok(root.querySelectorAll('p').some(p=>p.textContent==='Report approved · 45 PTS'));
 html.lang='uk';observe();assert.ok(root.querySelectorAll('p').some(p=>p.textContent==='Заявку підтверджено · 45 PTS'));
});
