// What the services cost, in crystals. The page shows these numbers and sends
// the one it showed, so nobody ever pays a price they have not seen.
export const PRICES=Object.freeze({name:2,form:2,clan:3,move:5});
// After a paid move of the lair new raids on neighbours wait this long.
export const MOVE_CALM=8*3600000;
// One crystal is worth about a hundred gold; everything below is counted from that.
// Full health and full energy cost what two potions of each cost in gold.
export const RESTORE=Object.freeze({health:2,energy:4});
// What one pack holds and what it costs. Essence is dear on purpose: things forged
// from bought materials must never sell for more gold than the crystals would buy.
export const GOODS=Object.freeze({gold:[500,5],wood:[100,1],hide:[10,5],bone:[10,5],fang:[10,10],ore:[10,10],essence:[1,15],meat:[10,2],claw:[5,10],trophy:[1,10]});
export const MAX_PACKS=20;
// "buy:energy.1:4", "buy:gold.5:25": what, how many packs, the price the page showed.
export function parseBuy(command){
 const m=/^buy:([a-z]+)\.([1-9]\d?):([1-9]\d{0,3})$/.exec(command);if(!m)return null;
 const [,id,packs,price]=m,n=Number(packs);
 if(Object.hasOwn(RESTORE,id))return n===1?{id,n,price:Number(price),cost:RESTORE[id],restore:true}:null;
 return Object.hasOwn(GOODS,id)&&n<=MAX_PACKS?{id,n,price:Number(price),amount:n*GOODS[id][0],cost:n*GOODS[id][1]}:null;
}
