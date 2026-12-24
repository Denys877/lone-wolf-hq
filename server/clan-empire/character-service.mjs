import {isForm,stage} from "../../release/clan-empire-preview/appearance.mjs";
// Trusted server only. No endpoint, credentials, or live database connection.
import {progression,restoreEnergy} from "./rules.mjs";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export function characterSnapshot(row){
  if(!row||typeof row.gameId!=="string"||!uuid.test(row.gameId)||typeof row.nickname!=="string"||!row.rules||!isForm(row.form))throw new Error("invalid_character_state");
  const p=progression(row.totalXp,row.rules);
  const e=restoreEnergy({energy:row.energy,energyAt:row.energyAt},row.now,row.rules);
  if(!Number.isSafeInteger(row.health)||row.health<0||row.health>p.stats.health)throw new Error("invalid_character_health");
  // Cosmetic ID is derived only from server-owned XP and rules.
  return {
    gameId:row.gameId,nickname:row.nickname,form:row.form,appearanceStage:stage(p.level),level:p.level,totalXp:p.totalXp,
    xpIntoLevel:p.xpIntoLevel,xpToNext:p.xpToNext,
    health:row.health,maxHealth:p.stats.health,energy:e.energy,maxEnergy:row.rules.maxEnergy,
    strength:p.stats.strength,defense:p.stats.defense,endurance:p.stats.endurance,
    nextEnergyInMs:e.energy===row.rules.maxEnergy?null:row.rules.regenMs-(row.now-e.energyAt),
    serverTime:row.now
  };
}
export function createCharacterService({verifyTelegram,verifyWeb,verifyTelegramSession,store}){
  if(typeof verifyTelegram!=="function"||typeof verifyWeb!=="function"||typeof store?.read!=="function"||typeof store?.register!=="function")throw new Error("invalid_server_configuration");
  async function identity(credentials){
    let verified;
    if(credentials?.provider==="telegram")verified=await verifyTelegram(credentials.proof);
    else if(credentials?.provider==="telegram_session"&&typeof verifyTelegramSession==="function")verified=await verifyTelegramSession(credentials.proof);
    else if(credentials?.provider==="web")verified=await verifyWeb(credentials.proof);
    else throw new Error("invalid_credentials");
    if(!verified||verified.provider!==(credentials.provider==="telegram_session"?"telegram":credentials.provider)||typeof verified.subject!=="string")throw new Error("invalid_credentials");
    return {provider:verified.provider,subject:verified.subject};
  }
  async function read(ids){
    const row=await store.read(ids);
    return row==null?null:characterSnapshot(row);
  }
  return Object.freeze({
    async get(credentials){return await read(await identity(credentials));},
    async register(credentials,nickname,form){
      const ids=await identity(credentials);
      if(typeof nickname!=="string"||[...nickname.trim()].length<2||[...nickname.trim()].length>32||/[\u0000-\u001f\u007f-\u009f]/.test(nickname))throw new Error("invalid_nickname");
      if(!isForm(form))throw Error("invalid_form");
      await store.register({...ids,nickname:nickname.trim(),form});
      const result=await read(ids);
      if(!result)throw new Error("missing_character");
      return result;
    }
  });
}
