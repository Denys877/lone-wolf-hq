// Aggregate only approved matches, deduplicated by battle ID per member.
export function playerStats(matches){
 const seen=new Set();let games=0,wins=0,kills=0,deaths=0,assists=0,mvp=0;
 for(const m of matches){
 if(m.status!=="approved")continue;
 if(typeof m.battle_id!=="string"||!/^\d{1,30}$/.test(m.battle_id)||typeof m.win!=="boolean"||typeof m.mvp!=="boolean"||![m.kills,m.deaths,m.assists].every(n=>Number.isInteger(n)&&n>=0&&n<=999))throw Error("invalid_match");
 if(seen.has(m.battle_id))continue;seen.add(m.battle_id);
 games++;wins+=Number(m.win);mvp+=Number(m.mvp);kills+=m.kills;deaths+=m.deaths;assists+=m.assists;
 }
 return {games,wins,losses:games-wins,kills,deaths,assists,mvp,win_rate:games?100*wins/games:null,kda:games?(kills+assists)/Math.max(1,deaths):null};
}
