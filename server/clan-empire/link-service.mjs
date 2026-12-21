import {randomBytes,createHash} from "node:crypto";
const digest=token=>createHash("sha256").update(token,"utf8").digest("hex");
const tokenPattern=/^[A-Za-z0-9_-]{43}$/;
// Both credentials must be supplied anew for each operation. The HTTP layer must
// enforce exact Origin allowlist, JSON-only POST, no ambient cookies, and rate limits.
// store.issue and store.confirm must call the private SQL functions in one transaction each.
export function createLinkService({verifyWeb,verifyTelegram,store}){
  if(typeof verifyWeb!=="function"||typeof verifyTelegram!=="function"||typeof store?.issue!=="function"||typeof store?.confirm!=="function")throw new Error("invalid_server_configuration");
  async function identities(input){
    const w=await verifyWeb(input.webToken);
    const t=await verifyTelegram(input.telegramInitData);
    if(w.provider!=="web"||t.provider!=="telegram"||!w.sessionId)throw new Error("invalid_credentials");
    return {web:w.subject,session:w.sessionId,telegram:t.subject};
  }
  return Object.freeze({
    async issue(input){
      const ids=await identities(input);
      const token=randomBytes(32).toString("base64url");
      await store.issue({...ids,hash:digest(token)});
      return {challenge:token,expiresInSeconds:300};
    },
    async confirm(input){
      if(input?.consent!==true||typeof input.challenge!=="string"||!tokenPattern.test(input.challenge))throw new Error("confirmation_required");
      const ids=await identities(input);
      return await store.confirm({...ids,hash:digest(input.challenge)});
    }
  });
}
