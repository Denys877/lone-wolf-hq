// Pure validation for server-extracted MLBB history rows. Never trust client OCR for awards.
export function validateHistory(input, now = new Date()) {
 if (!Array.isArray(input) || input.length < 1 || input.length > 5) throw Error("invalid_count");
 const seen = new Set();
 return input.map((r) => {
  if (!r || typeof r !== "object") throw Error("invalid_row");
  const stats = [r.kills,r.deaths,r.assists];
  if (!stats.every(n=>Number.isInteger(n)&&n>=0&&n<=999)) throw Error("invalid_kda");
  if (typeof r.win !== "boolean" || typeof r.mvp !== "boolean") throw Error("invalid_result");
  if (r.mode !== "ranked") throw Error("invalid_mode");
  if (typeof r.hero !== "string" || !r.hero.trim() || r.hero.length>80) throw Error("invalid_hero");
  if (typeof r.played_at !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00(?:Z|[+-]\d{2}:\d{2})$/.test(r.played_at)) throw Error("invalid_time");
  const time = Date.parse(r.played_at);
  if (!Number.isFinite(time)||time>now.getTime()+60000) throw Error("invalid_time");
  const minute = new Date(time).toISOString();
  if (seen.has(minute)) throw Error("ambiguous_duplicate");
  seen.add(minute);
  return {played_at:minute,hero:r.hero.trim(),kills:r.kills,deaths:r.deaths,assists:r.assists,win:r.win,mvp:r.mvp,mode:r.mode};
 });
}
export function proposedPoints(row) { return (row.win?10:0)+(row.mvp?5:0); }
