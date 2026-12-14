// Render server-provided aggregate; no client-side authority over points.
export function renderMLBBStats(root,stats,language="ru"){
 const uk=language==="uk";
 const labels=uk?["Бойова статистика","Матчі","Перемоги","Поразки","Відсоток перемог","KDA","MVP","Вбивства","Смерті","Допомога"]:["Боевая статистика","Матчи","Победы","Поражения","Процент побед","KDA","MVP","Убийства","Смерти","Помощь"];
 const keys=["games","wins","losses","win_rate","kda","mvp","kills","deaths","assists"];
 const doc=root.ownerDocument,section=doc.createElement("section");section.className="mlbb-statistics";
 const heading=doc.createElement("h3");heading.textContent=labels[0];section.append(heading);
 const grid=doc.createElement("div");grid.className="mlbb-stat-grid";
 keys.forEach((key,i)=>{const item=doc.createElement("div"),label=doc.createElement("span"),value=doc.createElement("strong");label.textContent=labels[i+1];const n=stats?.[key];value.textContent=typeof n==="number"&&Number.isFinite(n)&&n>=0?(key==="win_rate"?n.toFixed(1)+"%":key==="kda"?n.toFixed(2):String(n)):"—";item.append(label,value);grid.append(item)});
 section.append(grid);root.replaceChildren(section);
}
