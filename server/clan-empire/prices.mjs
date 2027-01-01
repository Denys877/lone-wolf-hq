// What the services cost, in crystals. The page shows these numbers and sends
// the one it showed, so nobody ever pays a price they have not seen.
export const PRICES=Object.freeze({name:2,form:2,clan:3,move:5});
// After a paid move of the lair new raids on neighbours wait this long.
export const MOVE_CALM=8*3600000;
// One crystal is worth about a hundred gold; everything below is counted from that.
// Full health and the first full energy of a day cost what two potions of each cost in gold.
// Every next energy of the same day (UTC) is dearer; after the last step the price stays.
export const HEALTH_PRICE=2,ENERGY_PRICES=Object.freeze([4,8,15,25]);
const today=now=>Math.floor(now/86400000);
export const energyBought=(vigor,now)=>vigor?.d===today(now)?vigor.n:0;
const energyPrice=n=>ENERGY_PRICES[Math.min(n,ENERGY_PRICES.length-1)];
export const nextVigor=(vigor,now)=>({d:today(now),n:energyBought(vigor,now)+1});
export function restorePrices(vigor,now){const n=energyBought(vigor,now);return {health:HEALTH_PRICE,energy:energyPrice(n),next:energyPrice(n+1)};}
// What one pack holds and what it costs. Essence is dear on purpose: things forged
// from bought materials must never sell for more gold than the crystals would buy.
export const GOODS=Object.freeze({gold:[500,5],wood:[100,1],hide:[10,5],bone:[10,5],fang:[10,10],ore:[10,10],essence:[1,15],meat:[10,2],claw:[5,10],trophy:[1,10]});
// Each speed-up is sold individually. Old two-dose orders use a retired ID.
export const SPEED=Object.freeze({dustquarter:[1,1],dustm:[1,1],dusth:[1,2],hornq:[1,1],hornm:[1,2],horn:[1,3],featherq:[1,1],featherm:[1,2],feather:[1,3],rain:[1,2]});
const shelf=Object.freeze({...GOODS,...SPEED});
export const MAX_PACKS=20;
// "buy:energy.1:4", "buy:gold.5:25": what, how many packs, the price the page showed.
export function parseBuy(command){
 const m=/^buy:([a-z]+)\.([1-9]\d?):([1-9]\d{0,3})$/.exec(command);if(!m)return null;
 const [,id,packs,price]=m,n=Number(packs);
 if(id==="health"||id==="energy")return n===1?{id,n,price:Number(price),restore:true}:null;
 return Object.hasOwn(shelf,id)&&n<=MAX_PACKS?{id,n,price:Number(price),amount:n*shelf[id][0],cost:n*shelf[id][1]}:null;
}
