import {recordChronicle} from "./chronicle-store.mjs";
import {recordAchievementEvent,recordLevelChange} from "./achievement-store.mjs";
import {changeMaterials} from "./materials.mjs";
import {forgeBonuses} from "./forge.mjs";
import {int,rules,characterRules} from "./db-rules.mjs";
import {BOSSES} from "./boss.mjs";
import {equipmentBonuses} from "./inventory.mjs";
import {progression} from "./rules.mjs";
import {awardLockedHuntLoot,LOOT_SQL} from "./loot-store.mjs";
// Draft adapter. Requires a dedicated transaction driver and reviewed DB grants.
export const HUNT_SQL=Object.freeze({
 lock:`select to_jsonb(c)->'lair_state' as lair_state,to_jsonb(c)->'wild_state' as wild_state,c.account_id,c.total_xp,c.health,c.energy, floor(extract(epoch from c.energy_at)*1000)::bigint as energy_at_ms,floor(extract(epoch from c.health_at)*1000)::bigint as health_at_ms,to_jsonb(r) as rules from clan_empire.identities i join clan_empire.characters c on c.account_id=i.account_id join clan_empire.rules r on r.version=c.rules_version where i.provider=$1 and i.subject=$2 for update of c`,
 equipment:`select i.id,i.template_id,i.equipped,t.slot,t.rarity,t.min_level,t.strength,t.defense,t.endurance from clan_empire.inventory_items i join clan_empire.item_templates t on t.id=i.template_id and t.slot=i.slot where i.account_id=$1 and i.equipped order by i.id`,
 equipmentForge:`select i.id,i.template_id,i.equipped,i.upgrade_rank,t.slot,t.rarity,t.min_level,t.strength,t.defense,t.endurance from clan_empire.inventory_items i join clan_empire.item_templates t on t.id=i.template_id and t.slot=i.slot where i.account_id=$1 and i.equipped order by i.id`,
 materialReceipt:`insert into clan_empire.material_hunt_receipts(account_id,request_id,reward) values($1,$2::uuid,$3::jsonb) returning request_id`,
 materialCredit:`insert into clan_empire.material_stock(account_id,material_id,quantity) values($1,$2,$3) on conflict(account_id,material_id) do update set quantity=clan_empire.material_stock.quantity+excluded.quantity returning quantity`,
 battle:`select active_hunt from clan_empire.characters where account_id=$1`,
 saveBattle:`update clan_empire.characters set active_hunt=$2::jsonb where account_id=$1 returning account_id`,
 wild:`select wild_state from clan_empire.characters where account_id=$1`,
 saveWild:`update clan_empire.characters set wild_state=$2::jsonb where account_id=$1 returning account_id`,
 lair:`select lair_state from clan_empire.characters where account_id=$1`,
 // The check-in of a day as the chronicle wrote it down in the same transaction.
 login:`select (details->>'step')::integer as step from clan_empire.character_chronicle where account_id=$1 and event_key=$2 and event_type='daily_claim'`,
 saveLair:`update clan_empire.characters set lair_state=$2::jsonb where account_id=$1 returning account_id`,
 homes:`select clan_empire.lock_homes_v1($1::uuid,$2::integer) as homes`,
 crowd:`select clan_empire.count_homes_v1($1::uuid,$2::integer,$3::integer) as crowd`,
 take:`select clan_empire.take_place_v1($1::uuid,$2::integer,$3::text,$4::bigint) as taken`,
 target:`select clan_empire.lock_target_v1($1::uuid,$2::integer,$3::integer) as target`,
 strikes:`select clan_empire.read_strikes_v1($1::uuid) as strikes`,
 raidDebit:`select clan_empire.raid_debit_v1($1::uuid,$2::uuid,$3::bigint,$4::bigint,$5::bigint) as gold`,
 rival:`select clan_empire.lock_rival_v1($1::uuid,$2::uuid) as rival`,
 saveRival:`select clan_empire.save_rival_v1($1::uuid,$2::uuid,$3::jsonb) as saved`,
 saveGuarded:`select clan_empire.save_guarded_v1($1::uuid,$2::uuid,$3::jsonb) as saved`,
 hunters:`select clan_empire.read_hunters_v1($1::uuid) as hunters`,
 changeClan:`select clan_empire.change_clan_v1($1::uuid,$2,$3::jsonb) as answer`,
 clanPerk:`select clan_empire.clan_perk_v1($1::uuid) as level`,
 helpClan:`select clan_empire.help_clan_v1($1::uuid) as helped`,
 clanWork:`select clan_empire.count_clan_work_v1($1::uuid,$2,1) as counted`,
 clanPrize:`select clan_empire.claim_clan_prize_v1($1::uuid,$2::integer,$3) as claimed`,
 market:`select clan_empire.market_act_v1($1::uuid,$2,$3::jsonb) as answer`,
 circles:`select clan_empire.claim_circles_v1($1::uuid) as answer`,
 referral:`select clan_empire.claim_referral_v1($1::uuid,$2,$3::integer) as answer`,
 changeHero:`select clan_empire.change_hero_v1($1::uuid,$2,$3) as changed`,
 mates:`select clan_empire.read_clanmates_v1($1::uuid) as mates`,
 forts:`select clan_empire.lock_forts_v2($1::uuid,$2::boolean) as forts`,
 saveForts:`select clan_empire.save_forts_v1($1::uuid,$2::jsonb) as saved`,
 beaten:`select exists(select 1 from clan_empire.hunt_receipts where account_id=$1 and enemy_id=$2 and result->>'victory'='true') as won`,
 stock:`select material_id,quantity from clan_empire.material_stock where account_id=$1`,
 spendMaterial:`update clan_empire.material_stock set quantity=quantity-$3 where account_id=$1 and material_id=$2 and quantity>=$3 returning quantity`,
 time:`select floor(extract(epoch from clock_timestamp())*1000)::bigint as now_ms`,
 receipt:`select result from clan_empire.hunt_receipts where account_id=$1 and request_id=$2::uuid`,
 save:`update clan_empire.characters set total_xp=$2,health=$3,energy=$4,energy_at=to_timestamp($5::double precision/1000),health_at=to_timestamp($6::double precision/1000) where account_id=$1 returning account_id`,
 reward:`select clan_empire.apply_wallet_event($1::uuid,$2,$3::bigint,$4::bigint) as balance`,
 crystals:`select crystals from clan_empire.wallets where account_id=$1 for update`,
 insert:`insert into clan_empire.hunt_receipts(account_id,request_id,enemy_id,result) values($1,$2::uuid,$3,$4::jsonb) returning request_id`
});
export function createHuntStore(driver,{random,enableForge=false,persistBattles=false,persistWilds=false,persistLairs=false,persistMap=false,persistStrikes=false,persistGuards=false,persistBoss=false,persistClans=false,persistClanWork=false,persistClanPerks=false,persistForts=false,persistMarket=false,persistInvites=false,persistCircles=false,persistHero=false}={}){
 if(typeof driver?.transaction!=="function")throw Error("invalid_driver");
 return {transaction(identity,fn){return driver.transaction(async query=>{
  let account=null,lockedLevel=null;
  const requireAccount=()=>{if(!account)throw Error("character_not_locked");return account;};
  async function one(sql,args){const rows=await query(sql,args);if(!Array.isArray(rows)||rows.length!==1)throw Error("unexpected_row_count");return rows[0];}
  const battles=persistBattles?{
   async readBattle(){return (await one(HUNT_SQL.battle,[requireAccount()])).active_hunt??null;},
   async saveBattle(value){await one(HUNT_SQL.saveBattle,[requireAccount(),value]);}
  }:{};
  const wilds=persistWilds?{
   async readWild(){return (await one(HUNT_SQL.wild,[requireAccount()])).wild_state??null;},
   async saveWild(value){await one(HUNT_SQL.saveWild,[requireAccount(),value]);},
   async gainMaterial(id,n){await one(HUNT_SQL.materialCredit,[requireAccount(),id,int(n)]);},
   async recordLevel(source,id,to){await recordLevelChange({query,accountId:requireAccount(),source,id,from:lockedLevel,to,enableChronicle:true,enableAchievements:true});},
   async debitGold(key,n){await one(HUNT_SQL.reward,[requireAccount(),key,-int(n),0]);},
   async debitCrystals(key,n){
    const [w]=await query(HUNT_SQL.crystals,[requireAccount()]);
    if(int(w?.crystals??0)<int(n))throw Error("insufficient_crystals");
    await one(HUNT_SQL.reward,[requireAccount(),key,0,-n]);
   },
   async readStock(){return Object.fromEntries((await query(HUNT_SQL.stock,[requireAccount()])).map(r=>[r.material_id,int(r.quantity)]));},
   async spendMaterial(id,n){await one(HUNT_SQL.spendMaterial,[requireAccount(),id,int(n)]);}
  }:{};
  const lairs=persistLairs?{
   async readLair(){return (await one(HUNT_SQL.lair,[requireAccount()])).lair_state??null;},
   async saveLair(value){await one(HUNT_SQL.saveLair,[requireAccount(),value]);},
   async readLogin(day){return (await query(HUNT_SQL.login,[requireAccount(),"daily:"+day]))[0]?.step??0;},
   async hasBeaten(boss){return (await one(HUNT_SQL.beaten,[requireAccount(),boss])).won===true;},
   async creditGold(key,n){await one(HUNT_SQL.reward,[requireAccount(),key,int(n),0]);},
   async creditPrize(key,gold,crystals){await one(HUNT_SQL.reward,[requireAccount(),key,int(gold),int(crystals)]);},
   async gainMaterial(id,n){await one(HUNT_SQL.materialCredit,[requireAccount(),id,int(n)]);}
  }:{};
  const map=persistMap?{
   async lockHomes(district){return (await one(HUNT_SQL.homes,[requireAccount(),district])).homes;},
   async countHomes(district,sector){return (await one(HUNT_SQL.crowd,[requireAccount(),district,sector])).crowd;},
   async takePlace(district,place,until){return (await one(HUNT_SQL.take,[requireAccount(),district,place,until])).taken===true;}
  }:{};
  const strikes=persistStrikes?{
   async readStrikes(){return (await one(HUNT_SQL.strikes,[requireAccount()])).strikes;},
   async lockTarget(district,home){return (await one(HUNT_SQL.target,[requireAccount(),district,home])).target;},
   async raidDebit(id,arrival,safe,limit){return int((await one(HUNT_SQL.raidDebit,[requireAccount(),id,arrival,safe,limit])).gold);},
   async lockRival(id){return (await one(HUNT_SQL.rival,[requireAccount(),id])).rival;},
   async saveRival(id,value){if((await one(HUNT_SQL.saveRival,[requireAccount(),id,value])).saved!==true)throw Error("unexpected_row_count");}
  }:{};
  const guards=persistGuards?{async saveGuarded(id,value){if((await one(HUNT_SQL.saveGuarded,[requireAccount(),id,value])).saved!==true)throw Error("unexpected_row_count");}}:{};
  const hunters=persistBoss?{async readHunters(){return (await one(HUNT_SQL.hunters,[requireAccount()])).hunters;}}:{};
  const clans=persistClans?{
   async changeClan(action,data){return (await one(HUNT_SQL.changeClan,[requireAccount(),action,data])).answer;},
   async readMates(){return (await one(HUNT_SQL.mates,[requireAccount()])).mates;}
  }:{};
  const perks=persistClanPerks?{async readClanLevel(){return int((await one(HUNT_SQL.clanPerk,[requireAccount()])).level);}}:{};
  const work=persistClanWork?{
   async helpClan(){return int((await one(HUNT_SQL.helpClan,[requireAccount()])).helped);},
   async countClanWork(task){await one(HUNT_SQL.clanWork,[requireAccount(),task]);},
   async claimClanPrize(week,task){return (await one(HUNT_SQL.clanPrize,[requireAccount(),week,task])).claimed===true;}
  }:{};
  const forts=persistForts?{
   async readForts(lock){return (await one(HUNT_SQL.forts,[requireAccount(),lock===true])).forts;},
   async saveForts(value){if((await one(HUNT_SQL.saveForts,[requireAccount(),value])).saved!==true)throw Error("unexpected_row_count");}
  }:{};
  const market=persistMarket?{async actMarket(action,data){return (await one(HUNT_SQL.market,[requireAccount(),action,data])).answer;}}:{};
  const invites=persistInvites?{async claimReferral(key,level){return (await one(HUNT_SQL.referral,[requireAccount(),key,level])).answer;}}:{};
  const hero=persistHero?{async changeHero(name,form){return (await one(HUNT_SQL.changeHero,[requireAccount(),name,form])).changed===true;}}:{};
  const circles=persistCircles?{async claimCircles(){return (await one(HUNT_SQL.circles,[requireAccount()])).answer;}}:{};
  return fn({...battles,...wilds,...lairs,...map,...strikes,...guards,...hunters,...clans,...perks,...work,...forts,...market,...invites,...circles,...hero,
   async lockCharacter(){if(account)throw Error("already_locked");const rows=await query(HUNT_SQL.lock,[identity.provider,identity.subject]);if(rows.length===0)return null;if(rows.length!==1)throw Error("unexpected_row_count");const r=rows[0];account=r.account_id;lockedLevel=progression(int(r.total_xp),rules(r.rules)).level;return {state:{totalXp:int(r.total_xp),health:int(r.health),energy:int(r.energy),energyAt:int(r.energy_at_ms),healthAt:int(r.health_at_ms)},rules:characterRules(r)};},
   async readEquipmentBonuses(){const rows=await query(enableForge?HUNT_SQL.equipmentForge:HUNT_SQL.equipment,[requireAccount()]);const catalog=new Map(rows.map(r=>[enableForge?r.id:r.template_id,{slot:r.slot,rarity:r.rarity,minLevel:int(r.min_level),bonuses:enableForge?forgeBonuses(r.template_id,int(r.upgrade_rank)):{strength:int(r.strength),defense:int(r.defense),endurance:int(r.endurance)}}]));return equipmentBonuses(rows.map(r=>({id:r.id,templateId:enableForge?r.id:r.template_id,equipped:r.equipped})),catalog,lockedLevel);},
   async serverTime(){requireAccount();return int((await one(HUNT_SQL.time,[])).now_ms);},
   async readReceipt(id){const rows=await query(HUNT_SQL.receipt,[requireAccount(),id]);if(rows.length>1)throw Error("unexpected_row_count");return rows[0]?.result??null;},
   async saveState(s){await one(HUNT_SQL.save,[requireAccount(),int(s.totalXp),int(s.health),int(s.energy),int(s.energyAt),int(s.healthAt)]);},
   async creditReward(id,reward){await one(HUNT_SQL.reward,[requireAccount(),"hunt:"+id,int(reward.gold),int(reward.crystals)]);},
   async creditMaterials(id,reward){const a=requireAccount();const validated=changeMaterials({},reward);await one(HUNT_SQL.materialReceipt,[a,id,validated]);for(const [material,n] of Object.entries(validated).sort(([a],[b])=>a.localeCompare(b)))if(n)await one(HUNT_SQL.materialCredit,[a,material,n]);},
   async recordHuntChronicle(id,result,characterRules){
    const accountId=requireAccount(),level=progression(result.state.totalXp,characterRules).level,boss=Object.hasOwn(BOSSES,result.enemyId);
    await recordChronicle({query,accountId,eventKey:"hunt:"+id,eventType:(boss?"boss":"hunt")+(result.victory?"_win":"_loss"),details:{[boss?"bossId":"enemyId"]:result.enemyId,level}});
    if(level>lockedLevel)await recordChronicle({query,accountId,eventKey:"level:"+id,eventType:"level_up",details:{from:lockedLevel,to:level}});
    for(const tier of [10,25,50,100])if(lockedLevel<tier&&level>=tier)await recordChronicle({query,accountId,eventKey:"title:"+id+":"+tier,eventType:"title_unlock",details:{level:tier}});
   },
   async recordAchievement(id,result,characterRules,enableChronicle=false){return recordAchievementEvent({query,accountId:requireAccount(),eventKey:"hunt:"+id,eventType:result.victory?"hunt_win":"hunt_loss",totalXp:result.state.totalXp,rules:characterRules,enableChronicle});},
   async readLoot(id){const rows=await query(LOOT_SQL.receipt,[requireAccount(),id]);if(rows.length>1)throw Error("unexpected_row_count");return rows[0]?.item_id??null;},
   async awardLoot(id,level){if(typeof random!=="function")throw Error("loot_random_unavailable");return awardLockedHuntLoot({query,accountId:requireAccount(),requestId:id,level,random});},
   async insertReceipt(id,result){await one(HUNT_SQL.insert,[requireAccount(),id,result.enemyId,result]);}
  });
 });}};
}
