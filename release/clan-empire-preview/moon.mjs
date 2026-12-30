// The moon of the day, shared by the server and the page. One moon for everybody
// from 00:00 to 24:00 UTC, taken from the date alone, so nothing is stored.
// A moon only adds: a day without its gift costs nothing, and no moon gives gold.
export const DAY=86400000,MOONS=Object.freeze(["blood","silver","fog","dark"]);
// Percent, except from = the level at which the blood moon makes beasts stronger.
export const MOON=Object.freeze({xp:15,fury:10,from:8,extra:25,road:15,essence:10,boss:50});
// Twelve days: every moon three times and never the same one two days running.
export const ORDER=Object.freeze([1,0,2,3,1,2,0,3,2,1,3,0]);
export const moonOf=now=>MOONS[ORDER[Math.floor(now/DAY)%ORDER.length]];
export const moonUntil=now=>(Math.floor(now/DAY)+1)*DAY;
// Squads on the map walk faster under the misty moon. Raids on neighbours do not.
export const moonRoad=(ms,now)=>moonOf(now)==="fog"?Math.ceil(ms*(100-MOON.road)/100000)*1000:ms;
export const moonFury=(moon,level)=>moon==="blood"&&level>=MOON.from?MOON.fury/100:0;
// What the moon adds to a victory: {xp, materials, moon}. moon tells the player about it.
export function moonGift(moon,{xp,materials},random,boss=false){
 const plus=id=>({xp,materials:{...materials,[id]:(materials[id]??0)+1},moon:{id:moon,material:id}});
 if(moon==="silver"&&!boss){const more=Math.round(xp*MOON.xp/100);if(more)return {xp:xp+more,materials,moon:{id:moon,xp:more}};}
 if(moon==="blood"&&!boss){const main=Object.keys(materials).filter(id=>id!=="trophy"&&materials[id]).at(-1);if(main&&random()<MOON.extra/100)return plus(main);}
 if(moon==="dark"&&random()<(boss?MOON.boss:MOON.essence)/100)return plus("essence");
 return {xp,materials};
}
export const isMoonGift=m=>m!==null&&typeof m==="object"&&MOONS.includes(m.id)&&(Number.isSafeInteger(m.xp)&&m.xp>0||typeof m.material==="string"&&/^[a-z]{1,16}$/.test(m.material));
const words={
 ru:{blood:["Кровавая луна","🔴",`За победу в Дикой охоте шанс ${MOON.extra}% получить ещё одну добычу. С ${MOON.from} уровня звери бьют на ${MOON.fury}% сильнее.`],
  silver:["Серебряная луна","🌕",`За победу в Дикой охоте на ${MOON.xp}% больше опыта.`],
  fog:["Туманная луна","🌫️",`Отряды ходят по карте мира на ${MOON.road}% быстрее. На набеги это не действует.`],
  dark:["Тёмная луна","🌑",`За победу в Дикой охоте шанс ${MOON.essence}% найти эссенцию, за победу над боссом охоты ${MOON.boss}%.`],
  today:"Луна сегодня",next:"Следующая",left:"через",close:"Закрыть",h:"ч",m:"мин",xp:"опыт",gift:"принесла",road:"дорога короче"},
 uk:{blood:["Кривавий місяць","🔴",`За перемогу в Дикому полюванні шанс ${MOON.extra}% отримати ще одну здобич. З ${MOON.from} рівня звірі б’ють на ${MOON.fury}% сильніше.`],
  silver:["Срібний місяць","🌕",`За перемогу в Дикому полюванні на ${MOON.xp}% більше досвіду.`],
  fog:["Туманний місяць","🌫️",`Загони ходять мапою світу на ${MOON.road}% швидше. На набіги це не діє.`],
  dark:["Темний місяць","🌑",`За перемогу в Дикому полюванні шанс ${MOON.essence}% знайти есенцію, за перемогу над босом полювання ${MOON.boss}%.`],
  today:"Місяць сьогодні",next:"Наступний",left:"через",close:"Закрити",h:"год",m:"хв",xp:"досвід",gift:"приніс",road:"дорога коротша"},
 en:{blood:["Blood moon","🔴",`A Wild hunt victory has a ${MOON.extra}% chance of one more piece of loot. From level ${MOON.from} beasts hit ${MOON.fury}% harder.`],
  silver:["Silver moon","🌕",`A Wild hunt victory gives ${MOON.xp}% more experience.`],
  fog:["Misty moon","🌫️",`Squads walk ${MOON.road}% faster on the world map. Raids are not affected.`],
  dark:["Dark moon","🌑",`A Wild hunt victory has a ${MOON.essence}% chance of essence, a victory over a hunt boss ${MOON.boss}%.`],
  today:"The moon today",next:"Next",left:"in",close:"Close",h:"h",m:"min",xp:"experience",gift:"brought",road:"shorter road"},
 ar:{blood:["قمر الدم","🔴",`للنصر في الصيد البري فرصة ${MOON.extra}% لغنيمة إضافية. ابتداءً من المستوى ${MOON.from} تضرب الوحوش أقوى بنسبة ${MOON.fury}%.`],
  silver:["القمر الفضي","🌕",`النصر في الصيد البري يعطي خبرة أكثر بنسبة ${MOON.xp}%.`],
  fog:["قمر الضباب","🌫️",`تسير الفرق على خريطة العالم أسرع بنسبة ${MOON.road}%. الغارات لا تتأثر.`],
  dark:["القمر المظلم","🌑",`للنصر في الصيد البري فرصة ${MOON.essence}% لنيل الجوهر، وللنصر على زعيم الصيد ${MOON.boss}%.`],
  today:"قمر اليوم",next:"التالي",left:"بعد",close:"إغلاق",h:"س",m:"د",xp:"خبرة",gift:"تجلب",road:"الطريق أقصر بنسبة"},
 zh:{blood:["血月","🔴",`荒野狩猎获胜时，有${MOON.extra}%机会多得一份战利品。从${MOON.from}级起，野兽的攻击强${MOON.fury}%。`],
  silver:["银月","🌕",`荒野狩猎获胜时，经验多${MOON.xp}%。`],
  fog:["雾月","🌫️",`小队在世界地图上走得快${MOON.road}%。突袭不受影响。`],
  dark:["暗月","🌑",`荒野狩猎获胜有${MOON.essence}%机会得到精华，战胜狩猎首领有${MOON.boss}%。`],
  today:"今天的月亮",next:"下一次",left:"还有",close:"关闭",h:"小时",m:"分钟",xp:"经验",gift:"带来",road:"路程缩短"},
 fr:{blood:["Lune de sang","🔴",`Une victoire en Chasse sauvage a ${MOON.extra}% de chance de donner un butin de plus. À partir du niveau ${MOON.from}, les bêtes frappent ${MOON.fury}% plus fort.`],
  silver:["Lune d’argent","🌕",`Une victoire en Chasse sauvage donne ${MOON.xp}% d’expérience en plus.`],
  fog:["Lune de brume","🌫️",`Les troupes marchent ${MOON.road}% plus vite sur la carte du monde. Les raids ne changent pas.`],
  dark:["Lune noire","🌑",`Une victoire en Chasse sauvage a ${MOON.essence}% de chance de donner de l’essence, une victoire sur un boss de chasse ${MOON.boss}%.`],
  today:"La lune aujourd’hui",next:"Suivante",left:"dans",close:"Fermer",h:"h",m:"min",xp:"expérience",gift:"a donné",road:"route plus courte"}
};
export const moonWords=language=>words[language]??words.ru;
export function moonLine(now,language){const [name,sign,about]=moonWords(language)[moonOf(now)];return sign+" "+name+". "+about;}
export function moonGiftLine(gift,language,material){
 const t=moonWords(language),[name,sign]=t[gift.id];
 return sign+" "+name+" "+t.gift+": "+(gift.xp?t.xp+" +"+gift.xp:material({[gift.material]:1},language));
}
