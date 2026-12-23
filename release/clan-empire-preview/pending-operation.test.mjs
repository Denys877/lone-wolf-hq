import test from "node:test";
import assert from "node:assert/strict";
import {createPendingOperation} from "./pending-operation.mjs";
function storage(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};}
const op={kind:"forge",args:["item-1"],requestId:"request-1"};
test("recover identical operation after restart",()=>{
 const s=storage();createPendingOperation({storage:s,gameId:"a"}).save(op);
 const j=createPendingOperation({storage:s,gameId:"a"});
 assert.deepEqual(j.read(),op);assert.deepEqual(j.save(op),op);
 assert.throws(()=>j.save({...op,requestId:"other"}),/action_pending/);
 j.clear({...op,requestId:"other"});assert.deepEqual(j.read(),op);
 j.clear(op);assert.equal(j.read(),null);
});
test("isolate accounts",()=>{
 const s=storage();createPendingOperation({storage:s,gameId:"a"}).save(op);
 assert.equal(createPendingOperation({storage:s,gameId:"b"}).read(),null);
});
test("reject malformed operations and propagate storage failures",()=>{
 const s=storage(),j=createPendingOperation({storage:s,gameId:"a"});
 assert.throws(()=>j.save({...op,requestId:null}),/invalid_pending_operation/);
 s.setItem=()=>{throw Error("quota");};
 assert.throws(()=>j.save(op),/quota/);
});
test("malformed arguments cannot replace the request ID on replay",()=>{
 const s=storage(),journal=createPendingOperation({storage:s,gameId:"a"});
 for(const [kind,args] of [["forge",[]],["hunt",["beast","other"]],["training",["other"]],["potion",["health","wrong"]],["boss",[1]],["craft",Array(1)],["constructor",[]]]){
  assert.throws(()=>journal.save({kind,args,requestId:"original"}),/invalid_pending_operation/);
 }
 assert.equal(journal.read(),null);
 s.setItem("clan-empire:v04:pending:a",JSON.stringify({...op,args:["item-1","other"]}));
 assert.throws(()=>journal.read(),/invalid_pending_operation/);
});
