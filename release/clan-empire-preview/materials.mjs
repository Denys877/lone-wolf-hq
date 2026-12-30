export const MATERIALS=Object.freeze(["hide","bone","fang","ore","essence"]);
const drops=[{hide:1,bone:1},{hide:2,fang:1},{bone:2,ore:1},{fang:2,ore:2},{ore:3,essence:1}];
export function materialDrop(index,victory,boss=false){if(!Number.isInteger(index)||index<0||index>=drops.length)throw Error("invalid_enemy");return victory?boss?{essence:index+1,fang:index+1}:{...drops[index]}:{};}
export function addMaterials(stock={},reward={}){const next={...stock};for(const [id,n] of Object.entries(reward)){if(!MATERIALS.includes(id)||!Number.isSafeInteger(n)||n<0||!Number.isSafeInteger((next[id]??0)+n))throw Error("invalid_material");next[id]=(next[id]??0)+n;}return next;}
const labels={ru:["Материалы","Шкура","Кость","Клык зверя","Железная руда","Древняя эссенция","Мясо","Коготь","Редкий трофей"],uk:["Матеріали","Шкура","Кістка","Ікло звіра","Залізна руда","Давня есенція","М’ясо","Кіготь","Рідкісний трофей"],en:["Materials","Hide","Bone","Beast fang","Iron ore","Ancient essence","Meat","Claw","Rare trophy"],zh:["材料","兽皮","骨头","兽牙","铁矿石","远古精华","肉","爪子","稀有战利奖品"],fr:["Matériaux","Peau","Os","Croc de bête","Minerai de fer","Essence ancienne","Viande","Griffe","Trophée rare"]};
// The local demo stocks only MATERIALS; the server also awards wild game.
const all=[...MATERIALS,"meat","claw","trophy"];
export function renderMaterials(root,stock,lang){const d=root.ownerDocument,t=labels[lang]??labels.ru,s=d.createElement("section"),h=d.createElement("h2"),dl=d.createElement("dl");s.className="home-summary";h.textContent=t[0];MATERIALS.forEach((id,i)=>{const dt=d.createElement("dt"),dd=d.createElement("dd");dt.textContent=t[i+1];dd.textContent=String(stock?.[id]??0);dl.append(dt,dd);});s.append(h,dl);root.append(s);}
export function materialDescription(reward,lang){const t=labels[lang]??labels.ru;return all.filter(id=>reward?.[id]>0).map(id=>t[all.indexOf(id)+1]+" +"+reward[id]).join(" · ");}
export const materialName=(id,lang)=>(labels[lang]??labels.ru)[all.indexOf(id)+1];
