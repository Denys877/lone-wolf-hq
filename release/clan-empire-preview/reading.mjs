// Arabic is read from right to left. Numbers with a sign, a slash or dashes would be turned
// around with it ("240 / 60"), so each of them is wrapped to be read as everywhere else.
const NUMBER=/[+−×-]?\d[\d.,:]*%?(?: ?\/ ?\d[\d.,]*)+|(?<![\w.])[+−×-]\d[\d.,]*%?|[0-9a-f]{8}(?:-[0-9a-f]{4,12}){4}/g;
export const isolate=text=>text.replace(/[\u2066\u2069]/g,"").replace(NUMBER,"\u2066$&\u2069");
export function mountReading(select){
 const doc=select.ownerDocument,page=doc?.documentElement;
 if(!page)return ()=>{};
 const fix=node=>{
  if(node.nodeType===3){const next=isolate(node.data);if(next!==node.data)node.data=next;return;}
  for(const child of node.childNodes)fix(child);
 };
 let eye=null;
 return ()=>{
  const back=select.value==="ar";page.dir=back?"rtl":"ltr";
  if(back&&!eye&&doc.body&&doc.defaultView?.MutationObserver){
   eye=new doc.defaultView.MutationObserver(list=>{for(const m of list)if(m.type==="characterData")fix(m.target);else m.addedNodes.forEach(fix);});
   eye.observe(doc.body,{childList:true,characterData:true,subtree:true});fix(doc.body);
  }else if(!back&&eye){eye.disconnect();eye=null;}
 };
}
