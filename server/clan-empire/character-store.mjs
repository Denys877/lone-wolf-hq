// Private PostgreSQL adapter. query must be a trusted parameterized DB driver.
// Never use this adapter in the browser or expose the private schema through REST.
export const READ_SQL="select clan_empire.read_verified_character($1::text,$2::text) as character";
export const REGISTER_SQL="select clan_empire.register_verified_identity($1::text,$2::text,$3::text,$4::text) as account_id";
export function createCharacterStore(query){
  if(typeof query!=="function")throw new Error("invalid_server_configuration");
  return Object.freeze({
    async read({provider,subject}){
      const result=await query(READ_SQL,[provider,subject]);
      if(result?.rows?.length!==1||!("character" in result.rows[0]))throw new Error("invalid_database_response");
      return result.rows[0].character;
    },
    async register({provider,subject,nickname,form}){
      const result=await query(REGISTER_SQL,[provider,subject,nickname,form]);
      if(result?.rows?.length!==1||typeof result.rows[0].account_id!=="string")throw new Error("invalid_database_response");
    }
  });
}
