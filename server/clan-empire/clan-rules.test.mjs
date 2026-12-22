import test from "node:test";
import assert from "node:assert/strict";
import {normalizeClanName,canManageClan} from "./clan-rules.mjs";
test("clan names support Cyrillic and Latin",()=>{assert.equal(normalizeClanName("  LONE  WOLF "),"LONE WOLF");assert.equal(normalizeClanName("Срібна стая"),"Срібна стая");for(const v of ["ab","<script>","Wolf\nClan",null])assert.throws(()=>normalizeClanName(v),/invalid_clan_name/);});
test("clan permissions protect leader and officer appointments",()=>{assert.equal(canManageClan("officer","remove","member"),true);assert.equal(canManageClan("officer","remove","leader"),false);assert.equal(canManageClan("officer","promote","member"),false);assert.equal(canManageClan("leader","promote","member"),true);assert.equal(canManageClan("leader","remove","leader"),false);assert.equal(canManageClan("member","invite"),false);});
