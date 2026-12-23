import test from "node:test";
import assert from "node:assert/strict";
import {watchProgress} from "./watch-progress.mjs";
import {pendingKey} from "./pending-operation.mjs";

const tick=()=>new Promise(resolve=>setImmediate(resolve));
function fixture(read=async()=>{}){
 const win=new EventTarget(),doc=Object.assign(new EventTarget(),{defaultView:win,hidden:false});
 const storage={},errors=[];
 let busy=false,reads=0;
 const watch=watchProgress({doc,storage,gameId:"a",busy:()=>busy,onError:e=>errors.push(e),
  refresh:async()=>{reads++;await read();}});
 return {doc,watch,errors,reads:()=>reads,setBusy:value=>{busy=value;watch.resume();},
  emit:(type,props={})=>win.dispatchEvent(Object.assign(new Event(type),{storageArea:storage,...props}))};
}

test("online, visibility and restored pages refresh once, without touching unrelated journals",async()=>{
 const f=fixture();
 f.emit("pageshow",{persisted:false});
 f.emit("storage",{key:pendingKey("b")});
 f.emit("storage",{key:pendingKey("a"),storageArea:{}});
 await tick();assert.equal(f.reads(),0);
 f.doc.hidden=true;
 f.emit("online");f.emit("storage",{key:pendingKey("a")});
 await tick();assert.equal(f.reads(),0);
 f.doc.hidden=false;f.doc.dispatchEvent(new Event("visibilitychange"));
 f.emit("online");f.emit("pageshow",{persisted:true});
 await tick();assert.equal(f.reads(),1);
 f.emit("storage",{key:null});await tick();assert.equal(f.reads(),2);
 f.emit("online");f.watch.close();await tick();
 f.emit("online");await tick();assert.equal(f.reads(),2);
});

test("in-flight refresh and mutation defer additional signals until idle",async()=>{
 const gate=Promise.withResolvers(),f=fixture(()=>gate.promise);
 f.setBusy(true);f.emit("online");await tick();assert.equal(f.reads(),0);
 f.setBusy(false);await tick();assert.equal(f.reads(),1);
 f.emit("storage",{key:pendingKey("a")});f.emit("online");
 await tick();assert.equal(f.reads(),1);
 gate.resolve();await tick();assert.equal(f.reads(),2);
});

test("authentication errors surface once without a refresh loop",async()=>{
 const f=fixture(async()=>{throw Error("authentication_required");});
 f.emit("online");await tick();
 assert.equal(f.errors[0].message,"authentication_required");
 assert.equal(f.reads(),1);
});

test("rapid journal save followed by completion costs only one refresh",async()=>{
 const f=fixture(),key=pendingKey("a");
 f.emit("storage",{key,newValue:"pending"});
 await tick();assert.equal(f.reads(),0);
 f.emit("storage",{key,newValue:null});
 await tick();assert.equal(f.reads(),1);
 await new Promise(resolve=>setTimeout(resolve,300));
 assert.equal(f.reads(),1);
 f.watch.close();
});
