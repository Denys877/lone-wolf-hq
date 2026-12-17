// Conservative bridge to legacy matches without played_at.
// A matching KDA/result is a possible duplicate, not proof of identity.
export function legacyCandidates(row,legacy){
 return legacy.filter(old=>["kills","deaths","assists","win","mvp"].every(k=>old[k]===row[k]));
}
