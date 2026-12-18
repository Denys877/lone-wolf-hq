// Estate catalog: stable identifiers, translations and artwork slots.
// No economy rules or balance mutations are defined here.
(()=>{"use strict";
const rows=[["alpha-throne","Трон Альфы","Трон Альфи","Alpha Throne"],["fang-barracks","Казармы клыков","Казарми іклів","Fang Barracks"],["hunters-den","Логово охотников","Лігво мисливців","Hunters' Den"],["pack-treasury","Сокровищница стаи","Скарбниця зграї","Pack Treasury"],["fang-forge","Кузница клыков","Кузня іклів","Fang Forge"],["watchtower","Башня дозорных","Вежа вартових","Watchtower"],["wolf-supplies","Волчьи запасы","Вовчі запаси","Wolf Supplies"],["brotherhood-hall","Зал братства","Зала братства","Brotherhood Hall"]];
const catalog=rows.map(([id,ru,uk,en])=>Object.freeze({id,names:Object.freeze({ru,uk,en}),levels:Object.freeze(Array.from({length:5},(_,i)=>Object.freeze({level:i+1,artwork:"assets/estates/"+id+"-"+(i+1)+".webp"})))}));
window.LWEstateCatalog=Object.freeze(catalog);
})();
