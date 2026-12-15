/* Draft parser: no OCR runtime or network dependency yet. */
function lwParseBattleId(text) {
 if(typeof text!=="string" || text.length>100000) return null;
 const matches=new Set();
 const pattern=/(?:^|\n)\s*(?:Battle\s*ID|Match\s*ID|ID\s*матча|ID\s*матчу|ID\s*боя|ID\s*бою)\s*[:：#]?\s*([0-9]{1,30})[ \t]*(?=\r?\n|$)/giu;
 for(const match of text.matchAll(pattern)) matches.add(match[1]);
 return matches.size===1?[...matches][0]:null;
}
