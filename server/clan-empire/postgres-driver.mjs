import postgres from "postgres";
import {ROLE_SQL,RATE_SQL} from "./runtime.mjs";
import {READ_SQL,REGISTER_SQL} from "./character-store.mjs";
import {SESSION_SQL} from "./telegram-session.mjs";
const allowed=new Set([ROLE_SQL,RATE_SQL,READ_SQL,REGISTER_SQL,...Object.values(SESSION_SQL)]);
// Only the disposable loopback CI database may use plaintext. Hosted connections
// require a dedicated login, a trusted CA and verified server hostname.
export function createPostgresDriver({host,port=5432,database="postgres",user,password,ca,localTest=false}){
 if(typeof host!=="string"||!host||!Number.isInteger(port)||port<1||port>65535||
 typeof password!=="string"||!password||typeof user!=="string"||
 !(user==="clan_empire_login"||/^clan_empire_login\.[a-z0-9]+$/.test(user)))throw Error("invalid_database_configuration");
 if(localTest){if(host!=="127.0.0.1"||database!=="empire_ci"||user!=="clan_empire_login")throw Error("invalid_local_database");}
 else if(typeof ca!=="string"||!ca.includes("-----BEGIN CERTIFICATE-----")||host==="127.0.0.1"||host==="localhost")throw Error("database_tls_required");
 const sql=postgres({host,port,database,username:user,password,ssl:localTest?false:{ca,rejectUnauthorized:true},
  max:2,prepare:false,connect_timeout:5,idle_timeout:15,max_lifetime:300,
  connection:{application_name:"clan-empire-alpha",statement_timeout:5000},onnotice:()=>{}});
 let closed=false;
 return Object.freeze({
  async query(statement,params=[]){
   if(closed||!allowed.has(statement)||!Array.isArray(params))throw Error("unexpected_sql");
   // Role is set inside each transaction, safe for transaction pooling.
   return sql.begin(async tx=>{
    await tx.unsafe("set local role clan_empire_runtime");
    await tx.unsafe("set local statement_timeout = '5s'");
    await tx.unsafe("set local lock_timeout = '2s'");
    const rows=await tx.unsafe(statement,params,{prepare:false});
    return {rows:Array.from(rows)};
   });
  },
  async close(){if(!closed){closed=true;await sql.end({timeout:5});}}
 });
}
