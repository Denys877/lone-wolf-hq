// A present from the owner of the game to one wolf: a small amount of one
// resource. The wolf is named only in the Render environment, never in the
// code: ALPHA_GIFT="<wolf number> <resource> <amount>". The wallet journal
// remembers the present by a pair of entries that cancel out, so a restarted
// server does not give it twice.
import {DATABASE,OWNER} from "./render-alpha-provision.mjs";
import {MATERIALS} from "./materials.mjs";
const pattern=/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})[ :]+([a-z]{3,20})[ :]+([1-9][0-9]?)$/;
export function giftOrder(value){
 const m=pattern.exec(String(value??"").trim().toLowerCase());
 if(!m||!MATERIALS.includes(m[2]))throw Error("gift_invalid");
 return {wolf:m[1],material:m[2],amount:Number(m[3])};
}
// Answers "given" or "already_given". Any error leaves the database as it was.
export async function giveGift(sql,{wolf,material,amount}){
 return sql.begin(async tx=>{
  const [id]=await tx.unsafe("select current_database() as db,session_user as login,current_user as role");
  if(id?.db!==DATABASE||id.login!==OWNER||id.role!==OWNER)throw Error("wrong_database_identity");
  await tx.unsafe("set local lock_timeout='15s'");
  // The same lock as every action of the player.
  const rows=await tx.unsafe("select c.account_id from clan_empire.characters c join clan_empire.accounts a on a.id=c.account_id where a.game_id=$1::uuid for update of c",[wolf]);
  if(rows.length!==1)throw Error("gift_unknown_wolf");
  const account=rows[0].account_id,key="gift:"+material+":"+amount;
  const [seen]=await tx.unsafe("select 1 as ok from clan_empire.wallet_events where account_id=$1 and event_key=$2",[account,key]);
  if(seen)return "already_given";
  await tx.unsafe("select clan_empire.apply_wallet_event($1::uuid,$2,1,0)",[account,key]);
  await tx.unsafe("select clan_empire.apply_wallet_event($1::uuid,$2,-1,0)",[account,key+":mark"]);
  await tx.unsafe("insert into clan_empire.material_stock(account_id,material_id,quantity) values($1,$2,$3::bigint) on conflict(account_id,material_id) do update set quantity=clan_empire.material_stock.quantity+excluded.quantity",[account,material,amount]);
  return "given";
 });
}
