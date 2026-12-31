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
// A tablet or a computer has room for open cards; the numbers are those of desk.css.
export const ROOMY="(min-width:768px) and (min-height:601px),(min-width:768px) and (hover:hover) and (pointer:fine),(min-width:1200px)";
export const roomy=doc=>doc?.defaultView?.matchMedia?.(ROOMY)?.matches===true;
export const isOpen=(doc,key,open=false)=>all(doc).get(key)??open;
export function remember(doc,key,open){
 all(doc).set(key,open);
 try{store(doc)?.setItem(KEY,JSON.stringify(Object.fromEntries(saved)));}catch{/* It still holds until the game is closed. */}
}
// head is a child of box; everything else in box hides. Returns the button that carries the heading.
export function foldCard(box,head,key,wide=false){
 const doc=box.ownerDocument,button=doc.createElement("button"),label=doc.createElement("span");
 button.type="button";button.className="fold-key";label.textContent=head.textContent;button.append(label);
 if(box.dataset)box.dataset.fold=key;
 head.replaceChildren(button);head.classList.add("fold-head");
 const show=open=>{box.classList.toggle("folded",!open);button.setAttribute("aria-expanded",String(open));};
 button.onclick=()=>{const open=box.classList.contains("folded");show(open);remember(doc,key,open);};
 show(isOpen(doc,key,wide&&roomy(doc)));
 return label;
}
// The card of a thing: on a computer it stands beside the backpack or the forge and the
// next thing is chosen without closing it; everywhere else it is a question over the window.
export function showCard(dialog,view){
 const doc=dialog.ownerDocument,win=doc.defaultView,body=doc.body;
 if(body.dataset?.view!==view||!win.matchMedia?.("(min-width:1200px)").matches||!["m","l","xl"].includes(doc.documentElement.dataset.room)){dialog.showModal();return;}
 const shut=()=>{if(body.dataset.view!==view)dialog.close();};
 dialog.classList.add("docked");body.dataset.docked="";doc.addEventListener("clan-view",shut);
 dialog.addEventListener("close",()=>{doc.removeEventListener("clan-view",shut);if(!doc.querySelector("dialog.docked[open]"))delete body.dataset.docked;},{once:true});
 dialog.show();
}
