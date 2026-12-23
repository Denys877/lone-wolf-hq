// Unwired v2 draft adapter; no runtime/edge route or hosted database access.
import {createHash} from "node:crypto";
import {buildAtomicSnapshot} from "./snapshot-service.mjs";
export const SNAPSHOT_V2_SQL="select clan_empire.read_atomic_snapshot_v2($1::text,$2::text) as snapshot";
const materialKeys=["hide","bone","fang","ore","essence"],potionKeys=["health","energy"];
const rewards=[10,15,20,25,30,40,60];
const plain=x=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const date=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
function stock(raw,keys,max){
 if(!plain(raw)||Object.keys(raw).some(k=>!keys.includes(k)))throw Error("invalid_snapshot");
 return Object.fromEntries(keys.map(k=>{
  const n=Object.hasOwn(raw,k)?raw[k]:0;
  if(!Number.isSafeInteger(n)||n<0||n>max)throw Error("invalid_snapshot");
  return [k,n];
 }));
}
export function buildAtomicSnapshotV2(raw){
 const base=buildAtomicSnapshot(raw);
 const daily=raw.daily;
 if(!plain(daily)||Object.keys(daily).length!==2||!Object.hasOwn(daily,"lastClaim")||
    !date(daily.utcDay)||daily.utcDay!==new Date(base.character.serverTime).toISOString().slice(0,10))throw Error("invalid_snapshot");
 const claim=daily.lastClaim;
 if(claim!==null&&(!plain(claim)||Object.keys(claim).length!==3||
    !date(claim.day)||claim.day>daily.utcDay||!Number.isInteger(claim.step)||claim.step<1||claim.step>7||
    claim.gold!==rewards[claim.step-1]))throw Error("invalid_snapshot");
 return {...base,version:2,materials:stock(raw.materials,materialKeys,Number.MAX_SAFE_INTEGER),
  potions:stock(raw.potions,potionKeys,10),
  daily:{utcDay:daily.utcDay,lastClaim:claim===null?null:{day:claim.day,step:claim.step,gold:claim.gold}}};
}
export function createSnapshotV2Service({verifySession,query}){
 if(typeof verifySession!=="function"||typeof query!=="function")throw Error("invalid_configuration");
 return async proof=>{
  if(typeof proof!=="string"||!/^[A-Za-z0-9_-]{43}$/.test(proof))throw Error("invalid_credentials");
  const identity=await verifySession(proof);
  if(identity?.provider!=="telegram"||typeof identity.subject!=="string"||! /^[1-9][0-9]{0,15}$/.test(identity.subject))throw Error("invalid_credentials");
  const hash=createHash("sha256").update(proof).digest("hex");
  const result=await query(SNAPSHOT_V2_SQL,[hash,identity.subject]);
  if(result?.rows?.length!==1||!Object.hasOwn(result.rows[0],"snapshot"))throw Error("invalid_database_response");
  if(result.rows[0].snapshot===null)throw Error("invalid_credentials");
  return buildAtomicSnapshotV2(result.rows[0].snapshot);
 };
}

