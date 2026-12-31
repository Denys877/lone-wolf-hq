import {createHash} from "node:crypto";
import {restoreHealth} from "./health.mjs";
import {characterSnapshot} from "./character-service.mjs";
import {kindOf} from "../../release/clan-empire-preview/set-world.mjs";
import {forgeBonuses} from "./forge.mjs";
import {equipmentBonuses} from "./inventory.mjs";
import {combatStats} from "./combat-stats.mjs";
export const SNAPSHOT_SQL="select clan_empire.read_atomic_snapshot($1::text,$2::text) as snapshot";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const safe=n=>Number.isSafeInteger(n)&&n>=0;
export function buildAtomicSnapshot(raw){
 if(!raw?.character||!safe(raw.wallet?.gold)||!safe(raw.wallet?.crystals)||!Array.isArray(raw.items)||raw.items.length>29)throw Error("invalid_snapshot");
 const character=characterSnapshot(raw.character),catalog=new Map();
 // Keep the same authoritative recovery calculation as hunt/potions/bosses.
 character.health=restoreHealth(raw.character,raw.character.now,raw.character.rules).health;
 const items=raw.items.map(row=>{
  if(!uuid.test(row?.id??"")||typeof row.templateId!=="string"||kindOf(row.templateId)?.slot!==row.slot||kindOf(row.templateId).rarity!==row.rarity||!safe(row.upgrade)||row.upgrade>15)throw Error("invalid_snapshot");
  catalog.set(row.id,{slot:row.slot,rarity:row.rarity,minLevel:row.minLevel,bonuses:forgeBonuses(row.templateId,row.upgrade)});
  return {id:row.id,templateId:row.templateId,equipped:row.equipped,upgrade:row.upgrade};
 });
 const bonuses=equipmentBonuses(items.map(i=>({...i,templateId:i.id})),catalog,character.level);
 const stats=combatStats(character.totalXp,bonuses,raw.character.rules);
 return {version:1,character,wallet:{gold:raw.wallet.gold,crystals:raw.wallet.crystals},inventory:{items,bonuses,stats}};
}
export function createSnapshotService({verifySession,query}){
 if(typeof verifySession!=="function"||typeof query!=="function")throw Error("invalid_configuration");
 return async proof=>{
  if(typeof proof!=="string"||!/^[A-Za-z0-9_-]{43}$/.test(proof))throw Error("invalid_credentials");
  const identity=await verifySession(proof);
  if(identity?.provider!=="telegram"||typeof identity.subject!=="string"||! /^[1-9][0-9]{0,15}$/.test(identity.subject))throw Error("invalid_credentials");
  const hash=createHash("sha256").update(proof).digest("hex");
  const result=await query(SNAPSHOT_SQL,[hash,identity.subject]);
  if(result?.rows?.length!==1||!Object.hasOwn(result.rows[0],"snapshot"))throw Error("invalid_database_response");
  if(result.rows[0].snapshot===null)throw Error("invalid_credentials");
  return buildAtomicSnapshot(result.rows[0].snapshot);
 };
}
