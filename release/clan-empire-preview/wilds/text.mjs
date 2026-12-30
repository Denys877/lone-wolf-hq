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
export async function loadText(language){
 if(!cache.has(language)){
  const m=language==="uk"?await import("./text-uk.mjs"):language==="fr"?await import("./text-fr.mjs"):language==="zh"?await import("./text-zh.mjs"):language==="ar"?await import("./text-ar.mjs"):language==="en"?await import("./text-en.mjs"):await import("./text-ru.mjs");
  cache.set(language,Object.freeze({...m.default,...parseStories(m.default.stories)}));
 }
 return cache.get(language);
}
