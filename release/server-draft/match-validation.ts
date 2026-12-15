// Release 9.0 draft: server-side metadata validation, no database access.
export function validateMatch(input: unknown) {
 if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("invalid_match");
 const m = input as Record<string, unknown>;
 if (typeof m.battle_id !== "string" || !/^[0-9]{1,30}$/.test(m.battle_id) || m.battle_id.trim() !== m.battle_id) throw new Error("invalid_battle_id");
 if (m.hero != null && typeof m.hero !== "string") throw new Error("invalid_hero");
 const hero = (typeof m.hero === "string" ? m.hero.trim() : "") || "UNKNOWN";
 if (hero.length > 80 || /[\u0000-\u001f\u007f]/.test(hero)) throw new Error("invalid_hero");
 const stat = (key: string): number => {
  const n = m[key];
  if (typeof n !== "number" || !Number.isInteger(n) || n < 0 || n > 999) throw new Error("invalid_kda");
  return n;
 };
 if (typeof m.win !== "boolean" || typeof m.mvp !== "boolean") throw new Error("invalid_result");
 return {battle_id:m.battle_id,hero,kills:stat("kills"),deaths:stat("deaths"),assists:stat("assists"),win:m.win,mvp:m.mvp};
}
