// The districts of the world. Each is a whole map of its own with its lairs,
// places, strongholds, boss and ratings; only the first one is open for now.
const name=(ru,uk,en,fr,zh,ar)=>Object.freeze({ru,uk,en,fr,zh,ar});
export const FIRST=1;
export const DISTRICTS=Object.freeze([
 {id:1,mark:"🐺",name:name("Земли Первой Стаи","Землі Першої Зграї","Lands of the First Pack","Terres de la première meute","初始狼群之地","أراضي القطيع الأول"),open:true},
 {id:2,mark:"🌑",name:name("Долина Чёрной Луны","Долина Чорного Місяця","Valley of the Black Moon","Vallée de la lune noire","黑月山谷","وادي القمر الأسود"),open:false},
 {id:3,mark:"❄️",name:name("Край Ледяного Клыка","Край Крижаного Ікла","Land of the Ice Fang","Pays du croc de glace","冰牙之地","بلاد ناب الجليد"),open:false},
 {id:4,mark:"🔥",name:name("Земли Огненной Пасти","Землі Вогняної Пащі","Lands of the Fiery Maw","Terres de la gueule de feu","火口之地","أراضي فم النار"),open:false},
 {id:5,mark:"🌲",name:name("Лес Древних Волков","Ліс Давніх Вовків","Forest of the Ancient Wolves","Forêt des loups anciens","古狼森林","غابة الذئاب القديمة"),open:false},
 {id:6,mark:"🌕",name:name("Владения Кровавой Луны","Володіння Кривавого Місяця","Realm of the Blood Moon","Domaine de la lune de sang","血月领地","مملكة قمر الدم"),open:false}
].map(Object.freeze));
export const districtName=(id,language)=>{const d=DISTRICTS.find(x=>x.id===id)??DISTRICTS[0];return d.name[language]??d.name.ru;};
