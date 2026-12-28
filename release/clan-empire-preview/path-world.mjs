// The trails of the wolf: one point for every fourth level, and never enough
// points for everything. The same numbers for the server and the page.
export const PATH_MAX=5,PATH_EVERY=4,PATH_REST=7*86400000;
// Per cent for each step.
export const PATHS=Object.freeze({
 gather:Object.freeze({back:3,builder:2}),
 lead:Object.freeze({fury:2,teacher:4}),
 guard:Object.freeze({ward:4,herbs:6})
});
export const SKILLS=Object.freeze(Object.assign({},...Object.values(PATHS)));
export const pathPoints=level=>Math.floor(level/PATH_EVERY);
export const isPathOrder=c=>/^path:[a-z]+:[1-5]$/.test(c)&&Object.hasOwn(SKILLS,c.split(":")[1]);
const int=n=>Number.isSafeInteger(n)&&n>=0;
export const isPaths=p=>p!==null&&typeof p==="object"&&int(p.points)&&int(p.used)&&int(p.resetAt)&&p.levels!==null&&typeof p.levels==="object"&&
 Object.keys(p.levels).length===Object.keys(SKILLS).length&&Object.keys(SKILLS).every(id=>int(p.levels[id])&&p.levels[id]<=PATH_MAX);
