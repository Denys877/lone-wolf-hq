// Names other players may see. Short words match whole words only, so that
// ordinary names containing the same letters stay allowed.
const roots=["хуй","хуев","хуес","хуйл","пизд","долбоеб","бляд","мудак","мудил","гандон","пидор","пидар","пидр","шлюх","залуп","дроч","курва","гитлер","свастик",
 "fuck","cunt","nigger","nigga","bitch","whore","faggot","hitler","pussy","porn"];
const words=new Set(["сука","суки","бля","блять","блят","хер","чмо","dick","cock","shit","slut","nazi","нацист",
 "admin","administrator","админ","администратор","адмін","модератор","moderator","support","поддержка","підтримка"]);
// Checked at the start of a word: "хлебать" and "погребать" are fine.
const rude=/^(?:за|вы|у|на|от|до|про|съ|подъ|разъ)?еб(?:а|у|л|и)/u;
const cyrillic={a:"а",b:"в",c:"с",e:"е",k:"к",m:"м",h:"н",o:"о",p:"р",t:"т",x:"х",y:"у",i:"и",u:"и",r:"р",d:"д",l:"л",z:"з",n:"н",0:"о",3:"з",4:"ч",6:"б",1:"и","@":"а"};
const latin={0:"o",1:"i",3:"e",4:"a",5:"s",7:"t","@":"a","$":"s","!":"i"};
const squeeze=(s,to="$1")=>s.replace(/(.)\1+/gu,to);
const rudeWord=p=>{
 const word=p.replaceAll("страхуй","");
 return rude.test(squeeze(word))||roots.some(r=>word.includes(r)||squeeze(word,/(.)\1/u.test(r)?"$1$1":"$1").includes(r));
};
// This mark belongs to the wolves of the server; no player may look like one.
const mark=/^(?:npc|нпс|нрс)/u;
export function allowedNickname(value){
 if(typeof value!=="string")return false;
 const name=value.trim(),size=[...name].length;
 // Invisible and direction-changing characters can imitate another name.
 if(size<2||size>32||/[\u0000-\u001f\u007f-\u009f\u00ad\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/.test(name)||!/[\p{L}\p{N}]/u.test(name))return false;
 const plain=name.normalize("NFKC").toLowerCase().replaceAll("ё","е").replaceAll("і","и").replaceAll("ї","и");
 for(const map of [{},cyrillic,latin]){
  const text=[...plain].map(c=>map[c]??c).join("");
  const parts=text.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if(parts.some(p=>words.has(p)||words.has(squeeze(p))))return false;
  // Letters spelled one by one ("f.u.c.k") are read together.
  const spelled=parts.length>2&&parts.every(p=>[...p].length===1)?[parts.join("")]:[];
  if([...parts,...spelled].some(p=>words.has(p)||mark.test(p)||rudeWord(p)))return false;
 }
 return true;
}
