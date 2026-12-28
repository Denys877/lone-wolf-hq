// Pictures of the hunt: enemies, bosses and the places of the wild. All of them
// are put together from the painted world of the game. Decoration only.
const single=["forest_beast","wild_wolf","dark_hunter","pack_leader","ancient_predator","forest_guardian","blood_fang","cursed_werewolf","ancient_alpha","dark_lord"];
const places={forest:"firs",thicket:"firs",meadow:"meadow",stream:"lake",swamp:"lake",lake:"lake",rocks:"stones",cave:"forest_beast",hut:"hut",oak:"oak",burnt:"burnt",ruins:"ruins",snow:"mount"};
const dangers=["lake","firs","mount","ancient_predator","dark_lord"];
export const foeArt=id=>single.includes(id)?id:null;
export const placeArt=id=>Object.hasOwn(places,id)?places[id]:null;
export const dangerArt=n=>dangers[n-1]??null;
export function huntPicture(doc,name,cls){
 if(!name)return null;
 const img=doc.createElement("img");img.className=cls;img.alt="";img.decoding="async";img.src="./assets/hunt/"+name+".webp";
 img.onerror=()=>{img.hidden=true;};
 return img;
}
// A target to choose: its picture, its name and, below, the price or what is
// missing. The full line stays the name of the button for screen readers.
export function targetButton(doc,label,art){
 const b=doc.createElement("button"),[name,...rest]=label.split(" · "),picture=huntPicture(doc,art,"target-art");
 b.type="button";
 if(!picture){b.textContent=label;return b;}
 b.className="hunt-target";b.setAttribute("aria-label",label);b.append(picture);
 const text=doc.createElement("span"),title=doc.createElement("b"),note=doc.createElement("small");
 title.textContent=name;note.textContent=rest.join(" · ");text.append(title,note);b.append(text);
 return b;
}
