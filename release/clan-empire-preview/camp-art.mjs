// Hand-made icons, drawn as inline SVG: the page allows no data: images.
// Nothing here takes text from a player; every value is a constant of the game.
const icons={
 home:'<path d="M3 20 12 5l9 15ZM9 20l3-7 3 7M10.4 2.6 12 5l1.6-2.4"/>',
 map:'<path d="M2.5 5.5 9 3l6 2.500L21.5 3v15.500L15 21l-6-2.500L2.5 21ZM9 3v15.500M15 5.500V21"/>',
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
 lens:'<circle cx="10" cy="10" r="7"/><path stroke-width="2.6" d="m15.200 15.200 6 6"/>',
 close:'<path d="M5 5l14 14M19 5 5 19"/>',
 list:'<path d="M4 6h.01M4 12h.01M4 18h.01M9 6h12M9 12h12M9 18h12"/>',
 group:'<g fill="currentColor" stroke="none"><circle cx="12" cy="7" r="3.400"/><path d="M6 20.500q0-8.500 6-8.500t6 8.500Z"/><circle cx="4.600" cy="9" r="2.400"/><path d="M0 19.500q0-7 4.600-7 1.300 0 2.200.6-2 2.300-2.200 6.400ZM24 19.500q0-7-4.600-7-1.300 0-2.200.6 2 2.300 2.200 6.400Z"/><circle cx="19.400" cy="9" r="2.400"/></g>',
 bag:'<path d="M5 10q0-5 7-5t7 5v11H5ZM9 5q0-3 3-3t3 3M5 13h14M10 13v3.500h4V13"/>',
 barracks:'<path d="M12 2.500 20.500 5v6.500q0 7-8.500 10-8.500-3-8.500-10V5ZM12 7v9M9 9.500h6"/>',
 market:'<path d="M3 9.500 5 4h14l2 5.500q-1 2.500-3 2.500t-3-2.500q-1 2.500-3 2.500t-3-2.500q-1 2.500-3 2.500T3 9.500ZM5 12v9h14v-9M10 21v-5h4v5"/>',
 crystal:'<path d="M7 3h10l4.500 6L12 21.500 2.500 9ZM2.500 9h19M8.500 9 12 21l3.500-12L12 3Z"/>',
 wood:'<path d="M7 7h12.500a3 5 0 0 1 0 10H7"/><ellipse cx="6.500" cy="12" rx="3.500" ry="5"/><path d="M6.500 11v2"/>',
 full:'<path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6"/>',
 fold:'<path d="M14.500 5 7.500 12l7 7"/>',
 health:'<path fill="currentColor" d="M12 21Q2 14 2.5 8.5 3 4 7.5 4 10.5 4 12 7q1.5-3 4.5-3 4.5 0 5 4.500Q22 14 12 21Z"/>',
 energy:'<path fill="currentColor" d="M13.5 2 5 13.500h5.500L9.5 22 19 9.800h-6Z"/>',
 gold:'<image width="24" height="24" href="'+new URL("./assets/ui/coin.webp",import.meta.url).href+'"/>'
};
export const ICONS=Object.freeze(Object.keys(icons));
function svg(doc,markup){return doc.importNode(new doc.defaultView.DOMParser().parseFromString(markup,"image/svg+xml").documentElement,true);}
const head='<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" ';
export function iconNode(doc,id){
 if(!Object.hasOwn(icons,id))throw Error("unknown_icon");
 return svg(doc,head+'class="game-icon icon-'+id+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">'+icons[id]+'</svg>');
}
