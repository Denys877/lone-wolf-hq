import test from "node:test";
import assert from "node:assert/strict";
import {renderV04ActionPanel} from "./v04-action-panel.mjs";
function fixture(){
 const node=()=>({dataset:{},children:[],append(...nodes){this.children.push(...nodes);},setAttribute(){},isConnected:true});
 const root=node();root.ownerDocument={createElement:node,createDocumentFragment:node};
 root.replaceChildren=f=>{root.children=f.children;};
 return root;
}
test("pending action disables new purchases and requires refresh before retry",async()=>{
 const root=fixture(),calls=[];
 const session={refresh:async()=>calls.push("refresh"),retry:async()=>calls.push("retry"),execute:async(...a)=>calls.push(a)};
 const actions=[{kind:"forge",args:["item"],label:"Upgrade"}];
 renderV04ActionPanel(root,{session,state:{pending:{},refreshRequired:true},actions,language:"en"});
 assert.equal(root.children[1].textContent,"Refresh data");
 assert.equal(root.children[2].disabled,true);
 assert.equal(root.children[3].disabled,true);
 await root.children[1].onclick();assert.deepEqual(calls,["refresh"]);
 renderV04ActionPanel(root,{session,state:{pending:{},refreshRequired:false},actions,language:"uk"});
 assert.equal(root.children[1].textContent,"Повторити запит");
 await root.children[1].onclick();assert.deepEqual(calls,["refresh","retry"]);
});
test("ready action forwards only descriptor arguments",async()=>{
 const root=fixture(),calls=[];
 renderV04ActionPanel(root,{session:{execute:async(...a)=>calls.push(a)},state:{},actions:[{kind:"boss",args:["boss-1"],label:"Fight"}]});
 await root.children[1].onclick();assert.deepEqual(calls,[["boss","boss-1"]]);
});
test("training receipt cannot replace current energy or level from another device",()=>{
 const root=fixture();
 renderV04ActionPanel(root,{state:{result:{xp:5,level:1,energy:95}},snapshot:{character:{level:2,energy:80}},actions:[],language:"en"});
 assert.equal(root.children[1].textContent,"Training complete · +5 XP · Level: 2 · Energy: 80");
});
test("expired sessions direct players to Telegram instead of retrying with an invalid token",()=>{
 for(const language of ["ru","uk","en"]){
  const root=fixture();
  renderV04ActionPanel(root,{state:{error:"authentication_required",pending:{},refreshRequired:true},actions:[],language});
  assert.equal(root.children.length,1);
  assert.match(root.children[0].textContent,/Telegram/);
 }
});

test("daily replays show the actual UTC date without suggesting another credit",()=>{
 for(const [language,label] of [["ru","Награда уже получена"],["uk","Нагороду вже отримано"],["en","Reward already claimed"]]){
  const root=fixture();
  const result={day:"2026-12-31",step:7,alreadyClaimed:true,gold:60};
  renderV04ActionPanel(root,{state:{result},actions:[],language});
  const text=root.children[1].textContent;
  assert.ok(text.includes(label)&&text.includes("2026-12-31 UTC")&&text.includes("7/7")&&text.includes("60"));
  assert.ok(!text.includes("+60"));
 }
});

test("confirmed actions with throttled refresh do not offer a mutation retry",()=>{
 for(const [language,completed] of [["ru","Действие выполнено"],["uk","Дію виконано"],["en","Action completed"]]){
  const root=fixture();
  renderV04ActionPanel(root,{state:{refreshRequired:true,wait:60,error:"action_completed_refresh_required"},actions:[],language});
  assert.equal(root.children.length,2);
  assert.ok(root.children[0].textContent.includes(completed));
  assert.ok(root.children[0].textContent.includes("60"));
  assert.equal(root.children[1].disabled,true);
 }
});

test("alpha groups actions independently across refreshes and language changes",async()=>{
 const root=fixture(),calls=[];
 root.ownerDocument.body={classList:{contains:name=>name==="closed-alpha"}};
 const actions=["hunt","training","daily","craft","hunt"].map((kind,i)=>({kind,args:[kind==="hunt"?(i===0?"forest_beast":"wild_wolf"):i],label:String(i)}));
 const draw=language=>renderV04ActionPanel(root,{language,actions,state:{},session:{execute:(...args)=>calls.push(args)}});
 draw("ru");
 const groups=root.children.slice(1,4);
 assert.deepEqual(groups.map(g=>g.children[0].textContent),["Охота","Крафт","Тренировка"]);
 assert.ok(groups.every(g=>!g.open));
 groups[0].open=groups[1].open=true;
 groups[0].open=false;
 groups[2].open=true;
 draw("en");
 const [,hunt,craft,training,daily]=root.children;
 assert.deepEqual([hunt.open,craft.open,training.open],[false,true,true]);
 assert.equal(craft.children[0].textContent,"Crafting");
 assert.equal(hunt.children[1].children.length,2);
 for(const group of [craft,training,hunt])await group.children[1].children[0].onclick();
 await daily.onclick();
 assert.deepEqual(calls,[["craft",3],["training",1],["hunt","forest_beast:4:1"],["daily",2]]);
});
