import {int,characterRules} from "./db-rules.mjs";
import {POTION_IDS} from "../../release/clan-empire-preview/remedies.mjs";
export const POTION_SQL=Object.freeze({
 lock:"select c.*,floor(extract(epoch from c.health_at)*1000)::bigint as health_at_ms,floor(extract(epoch from c.energy_at)*1000)::bigint as energy_at_ms,to_jsonb(r) as rules from clan_empire.identities i join clan_empire.characters c on c.account_id=i.account_id join clan_empire.rules r on r.version=c.rules_version where i.provider=$1 and i.subject=$2 for update of c",
 wallet:"select gold,crystals from clan_empire.wallets where account_id=$1 for update",
 stock:"select potion_id,quantity from clan_empire.potion_stock where account_id=$1 for update",
 huntReceipt:"select result from clan_empire.hunt_receipts where account_id=$1 and request_id=$2::uuid",
 battle:"select active_hunt from clan_empire.characters where account_id=$1",
 wild:"select wild_state from clan_empire.characters where account_id=$1",
 receipt:"select result from clan_empire.potion_receipts where account_id=$1 and request_id=$2::uuid",
 // Energy potions drunk since the start of the day, from the receipts that are kept anyway.
 sips:"select count(*)::int as n from clan_empire.potion_receipts p join clan_empire.identities i on i.account_id=p.account_id where i.provider=$1 and i.subject=$2 and p.potion_id='energy' and p.action='use' and p.created_at>=to_timestamp($3::double precision)",
 time:"select floor(extract(epoch from clock_timestamp())*1000)::bigint as now_ms",
 debit:"select clan_empire.apply_wallet_event($1::uuid,$2,$3::bigint,0) as balance",
 save:"update clan_empire.characters set health=$2,energy=$3,health_at=to_timestamp($4::double precision/1000),energy_at=to_timestamp($5::double precision/1000) where account_id=$1 returning account_id",
 upsert:"insert into clan_empire.potion_stock(account_id,potion_id,quantity) values($1,$2,$3) on conflict(account_id,potion_id) do update set quantity=excluded.quantity returning quantity",
 insert:"insert into clan_empire.potion_receipts(account_id,request_id,potion_id,action,result) values($1,$2::uuid,$3,$4,$5::jsonb) returning request_id"
});
const dayStart=now=>Math.floor(now/86400000)*86400;
export async function sipsToday(query,{provider,subject},now){
 const rows=await query(POTION_SQL.sips,[provider,subject,dayStart(now)]);if(rows.length!==1)throw Error("unexpected_row_count");
 return int(rows[0].n);
}
export function createPotionStore(driver,{persistBattles=false,persistWilds=false}={}){
 if(typeof driver?.transaction!=="function")throw Error("invalid_driver");
 return {transaction(identity,fn){return driver.transaction(async query=>{
 let account=null,previous=null;
 const owner=()=>{if(!account)throw Error("character_not_locked");return account;};
 async function one(sql,args){const rows=await query(sql,args);if(rows.length!==1)throw Error("unexpected_row_count");return rows[0];}
 return fn({...(persistBattles?{async readBattle(){return (await one(POTION_SQL.battle,[owner()])).active_hunt??null;}}:{}),...(persistWilds?{async readWild(){return (await one(POTION_SQL.wild,[owner()])).wild_state??null;}}:{}),
 async lockState(){if(account)throw Error("already_locked");const rows=await query(POTION_SQL.lock,[identity.provider,identity.subject]);if(!rows.length)return null;if(rows.length!==1)throw Error("unexpected_row_count");const c=rows[0];account=c.account_id;const w=await query(POTION_SQL.wallet,[account]);if(w.length>1)throw Error("unexpected_row_count");const potions=Object.fromEntries(POTION_IDS.map(id=>[id,0]));for(const p of await query(POTION_SQL.stock,[account]))potions[p.potion_id]=int(p.quantity);previous={totalXp:int(c.total_xp),health:int(c.health),energy:int(c.energy),healthAt:int(c.health_at_ms),energyAt:int(c.energy_at_ms),wallet:{gold:int(w[0]?.gold??0),crystals:int(w[0]?.crystals??0)},potions};return {state:previous,rules:characterRules(c)};},
 async readReceipt(id){const rows=await query(POTION_SQL.receipt,[owner(),id]);if(rows.length>1)throw Error("unexpected_row_count");return rows[0]?.result??null;},
 async readHuntReceipt(id){const rows=await query(POTION_SQL.huntReceipt,[owner(),id]);if(rows.length>1)throw Error("unexpected_row_count");return rows[0]?.result??null;},
 async serverTime(){owner();return int((await one(POTION_SQL.time,[])).now_ms);},
 async saveState(next,id){const a=owner(),delta=next.wallet.gold-previous.wallet.gold;if(delta>0||next.wallet.crystals!==previous.wallet.crystals)throw Error("invalid_wallet_change");if(delta)await one(POTION_SQL.debit,[a,"potion:"+id,delta]);await one(POTION_SQL.save,[a,next.health,next.energy,next.healthAt,next.energyAt]);for(const p of POTION_IDS)if(next.potions[p]!==previous.potions[p])await one(POTION_SQL.upsert,[a,p,next.potions[p]]);},
 async readSips(now){owner();return sipsToday(query,identity,now);},
 async insertReceipt(id,result){await one(POTION_SQL.insert,[owner(),id,result.id,result.action,result]);}
 });
 });}};
}
