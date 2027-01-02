import {renderCharacter,renderMend} from "./character.mjs";
const unavailable={ru:"Волк не загрузился. Обнови игру",uk:"Вовк не завантажився. Онови гру",en:"Character data unavailable",ar:"الشخصية غير متاحة",zh:"角色信息不可用",fr:"Personnage indisponible"};
export function renderServerCharacter(doc,snapshot,language="ru",waiting=false,now){
 const panel=doc.getElementById("character-panel");
 if(!snapshot?.character||!snapshot?.wallet||!snapshot?.inventory){
  panel.hidden=true;
  doc.getElementById("notice").textContent=waiting?"":unavailable[language]??unavailable.ru;
  for(const id of ["name","level","bars","stats","gameid","appearance"])doc.getElementById(id).replaceChildren();
  return false;
 }
 const {character,wallet,inventory}=snapshot;
 renderCharacter(doc,{...character,wallet},language,{demo:false,inventory,mend:snapshot.wilds?.mend!==undefined});
 renderMend(doc,snapshot,language,now);
 panel.hidden=false;
 return true;
}
