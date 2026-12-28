// Loads one language on demand. Story format, shared by all languages:
//  @quest Title      opening scene of a quest
//  @@name            next scene of the same quest
//  @!event           random interlude
//  next line         description
//  - label | on success | on failure
const cache=new Map();
export function parseStories(source){
 const scenes={},titles={};let quest="",scene=null;
 for(const raw of source.trim().split("\n")){
  const line=raw.trim();
  if(!line)continue;
  const head=/^(@@|@!|@)([a-z_]+)\s*(.*)$/.exec(line);
  if(head){
   const [,mark,id,title]=head;
   if(mark==="@"){quest=id;titles[id]=title;}
   scene=scenes[mark==="@"?id+"/start":mark==="@@"?quest+"/"+id:"!"+id]={text:"",choices:[]};
  }else if(line.startsWith("- ")){
   const [label,ok,fail=""]=line.slice(2).split("|").map(s=>s.trim());
   scene.choices.push({label,ok,fail});
  }else scene.text+=(scene.text?" ":"")+line;
 }
 return {scenes,titles};
}
export const getText=language=>cache.get(language)??null;
// The lore of a language, or null until its file has arrived.
export const loreOf=language=>getText(language)?.lore??null;
// The same event always tells the same line, on every redraw and device.
export function pick(list,seed){
 let n=0;for(const c of String(seed))n=n*31+c.charCodeAt(0)>>>0;
 return list[n%list.length];
}
export const itemLore=(id,language)=>{const [slot,tier]=String(id).split("_");return loreOf(language)?.items[slot]?.[["common","uncommon","rare","epic","legendary"].indexOf(tier)]??"";};
export async function loadText(language){
 if(!cache.has(language)){
  const [m,lore]=await Promise.all(language==="uk"?[import("./text-uk.mjs"),import("./lore-uk.mjs")]:language==="en"?[import("./text-en.mjs"),import("./lore-en.mjs")]:[import("./text-ru.mjs"),import("./lore-ru.mjs")]);
  cache.set(language,Object.freeze({...m.default,...parseStories(m.default.stories),lore:lore.default}));
 }
 return cache.get(language);
}
