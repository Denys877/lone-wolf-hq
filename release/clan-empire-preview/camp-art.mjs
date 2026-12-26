// Hand-made signs and icons, drawn as inline SVG: the page allows no data: images.
// Nothing here takes text from a player; every value is a constant of the game.
const icons={
 home:'<path d="M3 20 12 5l9 15ZM9 20l3-7 3 7M10.4 2.6 12 5l1.6-2.4"/>',
 lair:'<path d="M2 11.5 12 4l10 7.5M4.5 10v10.5h15V10M9.8 20.5V15q2.2-2.6 4.4 0v5.5M12 4V1.5h3.5"/>',
 hero:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M2.2 1 7.5 6.3Q12 4 16.5 6.3L21.8 1 21 11.500Q18.8 16.8 15 19L12 22.8 9 19Q5.2 16.8 3 11.500ZM6.8 10.8 10.5 13 7.5 13.800ZM17.2 10.8 13.5 13 16.5 13.800Z"/>',
 hunt:'<path d="M3.5 2.5 16.5 15.500M20.5 2.5 7.5 15.500M13.3 18.700l6-6M10.7 18.700l-6-6M17 16.300l4 4M7 16.300l-4 4"/>',
 craft:'<path fill="currentColor" d="M2.5 7H16q0 2.6 5.5 3-2 4-7 4.200l.8 3.800h2v2.500H6.500V18h2l.8-3.800Q3.5 13 2.5 7Z"/><path d="M8 3.500h6"/>',
 shop:'<path d="M8.5 7.500Q3 12 4 17q.8 4.5 8 4.500t8-4.500q1-5-4.5-9.500ZM7 2.500l1.8 5h6.400l1.8-5q-2.5 2-5 0-2.5 2-5 0Z"/><circle cx="12" cy="14.5" r="2.8"/>',
 daily:'<path d="M5 4.500v15M9 5v14M13 4.500v15M17 5v14M2.5 16 21 8"/>',
 gift:'<path d="M3 8.500h18v4H3ZM5 12.500V21h14v-8.500M12 8.500V21M12 8.500Q5.5 8 7 4.500T12 8.500Q15.5 1 17 4.500T12 8.5"/>',
 guide:'<path d="M12 6.500Q8 3 2.5 4.500V19q5.5-1.5 9.5 1.5 4-3 9.5-1.500V4.500Q16 3 12 6.500V20"/>',
 quests:'<path d="M7 3.500h11q3 0 3 3.500h-4v11q0 3-3 3H5q-3 0-3-3h4.500V6Q6.5 3.5 4 3.500h3M9.5 9h4.500M9.5 13h4.5"/>',
 pack:'<circle cx="8.5" cy="7.5" r="3.5"/><path d="M2 20.500q0-6.5 6.5-6.500t6.5 6.500ZM15.5 4.300a3.3 3.3 0 0 1 0 6.400M17.5 14.300q4.5.8 4.5 6.2"/>',
 clan:'<path d="M5 22V2M5 3.500h15l-3.5 5 3.5 5H5"/>',
 settings:'<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/><path stroke-width="3" d="M12 2.500V5M12 19v2.500M2.5 12H5M19 12h2.500M5.3 5.3 7 7M17 17l1.7 1.700M18.7 5.3 17 7M7 17l-1.7 1.7"/>',
 bag:'<path d="M5 10q0-5 7-5t7 5v11H5ZM9 5q0-3 3-3t3 3M5 13h14M10 13v3.500h4V13"/>',
 health:'<path fill="currentColor" d="M12 21Q2 14 2.5 8.5 3 4 7.5 4 10.5 4 12 7q1.5-3 4.5-3 4.5 0 5 4.500Q22 14 12 21Z"/>',
 energy:'<path fill="currentColor" d="M13.5 2 5 13.500h5.500L9.5 22 19 9.800h-6Z"/>',
 gold:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6.5 15.5 12 12 17.5 8.5 12Z" fill="currentColor"/>'
};
export const ICONS=Object.freeze(Object.keys(icons));
function svg(doc,markup){return doc.importNode(new doc.defaultView.DOMParser().parseFromString(markup,"image/svg+xml").documentElement,true);}
const head='<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" ';
export function iconNode(doc,id){
 if(!Object.hasOwn(icons,id))throw Error("unknown_icon");
 return svg(doc,head+'class="game-icon icon-'+id+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">'+icons[id]+'</svg>');
}
// Materials: [light, middle, dark, edge]. A sign is made of what it hangs on.
const looks={
 wood:["#6a472a","#4a301b","#2c1b0f","#170d06"],leather:["#71452a","#53301b","#371e10","#1c0e07"],iron:["#575a5e","#3a3c40","#222428","#0e0f11"],
 banner:["#7c2420","#5a1815","#37100e","#1b0706"],cloth:["#cbb48a","#ac9268","#846b47","#3c2d1b"],parchment:["#dcc798","#c3a973","#967a4b","#3f2e19"]
};
export const LOOKS=Object.freeze(Object.keys(looks));
// The shape always contains the whole w x h box: it covers the plate painted there.
export function signMarkup(id,look,w,h){
 let seed=[...id].reduce((n,c)=>n*31+c.charCodeAt(0)|0,7)>>>0||1;
 const rnd=()=>(seed=seed*16807%2147483647)/2147483647,f=n=>n.toFixed(1),[light,mid,dark,edge]=looks[look],g="sign-"+id;
 const ragged=look==="cloth"||look==="banner"||look==="parchment",end=look==="wood"?9:4;
 const pts=[];
 for(let x=0;x<=w;x+=w/7)pts.push([x,-2-rnd()*(ragged?2:3)]);
 for(let i=1;i<6;i++)pts.push([w+2+rnd()*end*(look==="iron"?.2:1),h*i/6]);
 for(let i=0,n=ragged?16:7;i<=n;i++)pts.push([w-w*i/n,h+2+(ragged?(i%2?rnd()*9+2:rnd()*3):rnd()*3)]);
 for(let i=5;i>0;i--)pts.push([-2-rnd()*end*(look==="iron"?.2:1),h*i/6]);
 const shape="M"+pts.map(p=>f(p[0])+" "+f(p[1])).join("L")+"Z";
 let s=`<defs><linearGradient id="${g}" x2="0" y2="1"><stop stop-color="${light}"/><stop offset=".45" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></linearGradient><clipPath id="${g}-c"><path d="${shape}"/></clipPath></defs>`;
 s+=`<path d="${shape}" transform="translate(2 5)" fill="#000" opacity=".5"/><path d="${shape}" fill="url(#${g})" stroke="${edge}" stroke-width="2.5" stroke-linejoin="round"/><g clip-path="url(#${g}-c)" fill="none">`;
 const line=(d,c,o,sw=1)=>`<path d="${d}" stroke="${c}" stroke-width="${sw}" opacity="${o}"/>`;
 if(look==="wood"){
  for(let i=0;i<9;i++){const y=rnd()*h,a=rnd()*w*.5;s+=line(`M${f(a)} ${f(y)}q${f(w*.2)} ${f(rnd()*6-3)} ${f(w*(.25+rnd()*.35))} ${f(rnd()*3-1.5)}`,i%3?edge:light,i%3?.5:.35);}
  const x=w*(.62+rnd()*.25),y=h*(.25+rnd()*.5);s+=`<ellipse cx="${f(x)}" cy="${f(y)}" rx="7" ry="3" stroke="${edge}" opacity=".55"/><ellipse cx="${f(x)}" cy="${f(y)}" rx="3" ry="1.2" fill="${edge}" opacity=".6"/>`;
 }else if(ragged){
  for(let i=0;i<14;i++)s+=line(`M${f(rnd()*w)} -4v${h+16}`,edge,.1);for(let i=0;i<5;i++)s+=line(`M-4 ${f(rnd()*h)}H${w+4}`,light,.18);
  for(let i=0;i<4;i++)s+=`<ellipse cx="${f(rnd()*w)}" cy="${f(rnd()*h)}" rx="${f(8+rnd()*16)}" ry="${f(4+rnd()*7)}" fill="${dark}" opacity=".22"/>`;
 }else for(let i=0;i<12;i++){const x=rnd()*w,y=rnd()*h;s+=line(`M${f(x)} ${f(y)}l${f(rnd()*16-8)} ${f(rnd()*6-3)}`,i%2?light:edge,.3);}
 s+=line(`M0 .5H${w}`,"#fff",.16,1.5)+"</g>";
 const nail=(x,y,r=2.6)=>`<circle cx="${f(x)}" cy="${f(y+1)}" r="${r}" fill="#000" opacity=".6"/><circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="#77746c"/><circle cx="${f(x-.8)}" cy="${f(y-.9)}" r="${f(r*.4)}" fill="#d5d0c2"/>`;
 if(look==="wood"){
  // Forged straps on both ends, bent a little by hand.
  for(const [x,q] of [[-5,1],[w+5,-1]])for(const [y,v] of [[-4,1],[h+4,-1]])s+=`<path d="M${x} ${y}h${q*24}l${q*-5} ${v*7}h${q*-12}v${v*11}l${q*-7} ${v*4}Z" fill="#35353a" stroke="#0f0f11" stroke-width="1.2" stroke-linejoin="round"/><path d="M${x+q} ${y+v}h${q*20}" stroke="#8c8a84" opacity=".55"/>`+nail(x+q*6,y+v*5.5,2.2);
 }else if(look==="leather"){s+=`<rect x="4" y="3.5" width="${w-8}" height="${h-7}" rx="6" fill="none" stroke="#d3ad78" stroke-width="1.5" stroke-dasharray="6 4.5" opacity=".75"/>`;}
 else if(look==="iron"){s+=`<rect x="4" y="3.5" width="${w-8}" height="${h-7}" rx="2" fill="none" stroke="#0f1012" stroke-width="1.5" opacity=".8"/><rect x="5" y="4.5" width="${w-10}" height="${h-9}" rx="2" fill="none" stroke="#8d9095" opacity=".35"/>`;for(const x of [8,w-8])for(const y of [8,h-8])s+=nail(x,y);}
 else if(look==="banner"){s+=`<path d="M0 3.500H${w}M0 ${h-3}H${w}" stroke="#b98d43" stroke-width="1.8" opacity=".85"/>`;}
 else for(const x of [7,w-7])s+=nail(x,6);
 return head+`class="camp-sign" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${s}</svg>`;
}
export const signNode=(doc,id,look,w,h)=>svg(doc,signMarkup(id,look,w,h));
