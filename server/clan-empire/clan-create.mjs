import {normalizeClanName} from "./clan-rules.mjs";

// Pure validation only. Persistence must enforce unique name keys and membership
// atomically; the caller must derive playerId from a verified server session.
export function clanNameKey(value) {
  return normalizeClanName(value).toLowerCase().normalize("NFKC");
}
export function prepareClanCreation({playerId, name, description = ""}) {
  if(typeof playerId !== "string" || !playerId.trim()) throw Error("invalid_player");
  const displayName = normalizeClanName(name);
  const nameKey = clanNameKey(displayName);
  if(nameKey.replace(/[ _-]/g,"") === "lonewolf") throw Error("reserved_clan_name");
  if(typeof description !== "string") throw Error("invalid_clan_description");
  const clean = description.normalize("NFKC").trim();
  if([...clean].length > 500 || /[\p{Cc}\p{Cf}]/u.test(clean)) throw Error("invalid_clan_description");
  return {name:displayName,nameKey,description:clean,founderId:playerId,founderRole:"leader"};
}
