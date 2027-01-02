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
// Gold has one face in the whole game: the coin of the clan stands wherever a text says 💰 or 🪙.
// The sign stays in the text, unseen, so texts are compared, copied and read aloud as before.
const COIN=/💰|🪙/u,COINS=/(💰|🪙)/u;
export const coinParts=text=>text.split(COINS).filter(Boolean);
export function mountCoins(doc){
 const win=doc?.defaultView;if(!doc?.body||!win?.MutationObserver)return ()=>{};
 const plain=new Set(["OPTION","TEXTAREA","SCRIPT","STYLE","TITLE","X-COIN"]);
 const mint=node=>{
  const at=node.parentNode;if(!at||!COIN.test(node.data)||plain.has(at.nodeName)||at.namespaceURI!=="http://www.w3.org/1999/xhtml")return;
  const line=doc.createElement("x-gold");
  for(const part of coinParts(node.data))if(COIN.test(part)){const coin=doc.createElement("x-coin"),sign=doc.createElement("x-coin");sign.textContent=part;coin.append(sign);line.append(coin);}else line.append(part);
  at.replaceChild(line,node);
 };
 const look=node=>{
  if(node.nodeType===3)return mint(node);
  if(node.nodeType!==1||!COIN.test(node.textContent))return;
  const list=[],walk=doc.createTreeWalker(node,4);while(walk.nextNode())list.push(walk.currentNode);list.forEach(mint);
 };
 const eye=new win.MutationObserver(list=>{for(const m of list)if(m.type==="characterData")look(m.target);else m.addedNodes.forEach(look);});
 eye.observe(doc.body,{childList:true,characterData:true,subtree:true});look(doc.body);
 return ()=>eye.disconnect();
}
