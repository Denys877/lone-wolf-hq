// Cards that close to their heading. They start closed; what the player opens is remembered
// on this phone. The second key forgets the notes from when cards started open.
const KEY="clan-empire-folds-2";
let saved=null;
const store=doc=>{try{return doc?.defaultView?.localStorage??null;}catch{return null;}};
function all(doc){
 if(!saved){
  let text=null;try{text=store(doc)?.getItem(KEY);}catch{/* A closed storage only means nothing is remembered. */}
  saved=new Map();
  try{for(const [key,open] of Object.entries(JSON.parse(text)??{}))if(typeof open==="boolean")saved.set(key,open);}catch{/* A damaged note is dropped. */}
 }
 return saved;
}
export const isOpen=(doc,key,open=false)=>all(doc).get(key)??open;
export function remember(doc,key,open){
 all(doc).set(key,open);
 try{store(doc)?.setItem(KEY,JSON.stringify(Object.fromEntries(saved)));}catch{/* It still holds until the game is closed. */}
}
// head is a child of box; everything else in box hides. Returns the button that carries the heading.
export function foldCard(box,head,key){
 const doc=box.ownerDocument,button=doc.createElement("button"),label=doc.createElement("span");
 button.type="button";button.className="fold-key";label.textContent=head.textContent;button.append(label);
 head.replaceChildren(button);head.classList.add("fold-head");
 const show=open=>{box.classList.toggle("folded",!open);button.setAttribute("aria-expanded",String(open));};
 button.onclick=()=>{const open=box.classList.contains("folded");show(open);remember(doc,key,open);};
 show(isOpen(doc,key));
 return label;
}
