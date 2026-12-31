// The fixed statements of the wolves of the server. Every one is a function of the
// database with its own checks; the role behind them can read no table by itself.
export const NPC_SQL=Object.freeze({
 players:"select clan_empire.count_real_players_v1() as value",
 settings:"select clan_empire.npc_settings_v1() as value",
 save:"select clan_empire.npc_save_settings_v1($1::text::jsonb,$2::text) as value",
 create:"select clan_empire.npc_create_v1($1::text::jsonb,$2::integer) as value",
 due:"select clan_empire.npc_due_v1($1::uuid,$2::integer,$3::integer) as value",
 open:"select clan_empire.npc_open_v1($1::uuid,$2::uuid,$3::text,$4::text) as value",
 begin:"select clan_empire.npc_begin_v1($1::uuid,$2::uuid,$3::text::jsonb) as value",
 finish:"select clan_empire.npc_finish_v1($1::uuid,$2::uuid,$3::text::jsonb) as value",
 context:"select clan_empire.npc_context_v1($1::uuid) as value",
 match:"select clan_empire.npc_match_v1($1::uuid,$2::integer) as value",
 claim:"select clan_empire.npc_claim_attack_v1($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::text::jsonb) as value",
 release:"select clan_empire.npc_release_attack_v1($1::uuid,$2::uuid) as value",
 clean:"select clan_empire.npc_clean_v1($1::integer) as value",
 list:"select clan_empire.npc_list_v1() as value",
 view:"select clan_empire.npc_view_v1($1::integer,$2::text) as value",
 edit:"select clan_empire.npc_edit_v1($1::integer,$2::text::jsonb,$3::text) as value"
});
export function createNpcStore(roleQuery){
 if(typeof roleQuery!=="function")throw Error("invalid_configuration");
 const ask=async(name,...params)=>{
  const r=await roleQuery("clan_empire_runtime",NPC_SQL[name],params.map(p=>p!==null&&typeof p==="object"?JSON.stringify(p):p));
  if(r?.rows?.length!==1)throw Error("invalid_database_response");
  return r.rows[0].value;
 };
 return Object.freeze(Object.fromEntries(Object.keys(NPC_SQL).map(name=>[name,(...params)=>ask(name,...params)])));
}
