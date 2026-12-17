import test from "node:test";
import assert from "node:assert/strict";
import {classifyMedal} from "./medal-template.mjs";
const labels=["mvp_win","mvp_loss","gold","silver","bronze"];
const templates=labels.map((label,i)=>({label,pixels:new Uint8Array(64).fill(i*60)}));
test("exact template",()=>assert.equal(classifyMedal(templates[0].pixels,templates).visualClass,"mvp_win"));
test("missing class",()=>assert.equal(classifyMedal(templates[0].pixels,templates.slice(0,4)),null));
test("ambiguous templates",()=>assert.equal(classifyMedal(templates[0].pixels,[...templates,{label:"gold",pixels:templates[0].pixels}]),null));
test("distant sample",()=>assert.equal(classifyMedal(new Uint8Array(64).fill(30),templates),null));
