import {energyRules} from "./rules.mjs";
export function int(v){if(typeof v==="string"&&!/^\d+$/.test(v))throw Error("invalid_db_integer");if(typeof v!=="string"&&typeof v!=="number")throw Error("invalid_db_integer");const n=Number(v);if(!Number.isSafeInteger(n)||n<0)throw Error("invalid_db_integer");return n;}
export function rules(r){return {maxEnergy:int(r.max_energy),regenMs:int(r.regen_ms),costs:{hunt:int(r.hunt_cost),pvp:int(r.pvp_cost),training:int(r.training_cost)},xpBase:int(r.xp_base),maxLevel:int(r.max_level),baseStats:Object.fromEntries(["health","strength","defense","endurance"].map(k=>[k,int(r["base_"+k])])),perLevel:Object.fromEntries(["health","strength","defense","endurance"].map(k=>[k,int(r[k+"_per_level"])]))};}

export function characterRules(row){return energyRules(rules(row.rules),row.lair_state,row.wild_state);}
