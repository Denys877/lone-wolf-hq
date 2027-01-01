import {wolfName} from "./map-world.mjs";
import {confirmPay,serviceWords} from "./services.mjs";
import {foldCard} from "./fold.mjs";
import {CLAN,CLAN_LEVELS,GIVE,clanPerks,clanSize,chatPath,cleanClanName,isClanName,mayManage} from "./clan-world.mjs";
import {DUST} from "./dust-world.mjs";
import {FORT} from "./fort-world.mjs";
import {renderTeam,teamNews,teamText} from "./clan-team.mjs";
// The clan window behind the red banner of the camp. The list and every right
// come from the server; the buttons only send commands through the session.
const RELOAD=20000,IDLE=60000;
const shield="M12 1.5 21 4.5V12Q21 19 12 22.5 3 19 3 12V4.5Z";
const toe="a1.3 1.8 0 1 0 .01 0Z";
// [colour of the shield, sign on it] in a 24 x 24 box; also drawn on the map.
const crests=[
 ["#8f2f28","M6 5.5 9.3 8.5Q12 7.2 14.7 8.5L18 5.5 17.5 11.5Q16.2 14.4 14 15.6L12 18 10 15.6Q7.8 14.4 6.5 11.5Z"],
 ["#2f5a8c","M12 11.5Q16 13 15.5 16 14.5 18 12 17 9.5 18 8.5 16 8 13 12 11.5ZM7.500 8.8"+toe+"M10.300 5.8"+toe+"M13.7 5.8"+toe+"M16.5 8.8"+toe],
 ["#5b3f86","M14.5 6A6 6 0 1 0 17.500 14.500 5 5 0 0 1 14.500 6Z"],
 ["#3d6b35","M7 7H17L15.3 17 13 10.5H11L8.700 17Z"],
 ["#b05a1e","M12.5 5Q17 9.5 16.2 13.5 15.5 17.5 12 17.5 8.5 17.5 7.800 13.500 7.800 11 9.800 9.500 10 11.200 11 11.500 10.800 7.800 12.500 5Z"],
 ["#22676a","M5.5 16.5 10.5 7.500 13 11.800 14.5 9.800 18.5 16.5Z"],
 ["#8a6a1f","M6.5 16.5 6 8.5 9.5 11.5 12 6.5 14.5 11.5 18 8.5 17.5 16.5Z"],
 ["#4a5563","M12 5 13.6 10.4 19 12 13.6 13.6 12 19 10.4 13.6 5 12 10.400 10.400Z"]
];
const SVG="http://www.w3.org/2000/svg";
export function crestNode(doc,crest){
 const [color,sign]=crests[crest-1]??crests[0],svg=doc.createElementNS(SVG,"svg");
 for(const [k,v] of [["viewBox","0 0 24 24"],["class","clan-crest"],["aria-hidden","true"],["focusable","false"]])svg.setAttribute(k,v);
 for(const [d,fill,stroke] of [[shield,color,"#e5c582"],[sign,"#ffe9bd",null]]){
  const p=doc.createElementNS(SVG,"path");p.setAttribute("d",d);p.setAttribute("fill",fill);if(stroke){p.setAttribute("stroke",stroke);p.setAttribute("stroke-width","1.4");}svg.append(p);
 }
 return svg;
}
export const crestColor=crest=>(crests[crest-1]??crests[0])[0];
// The same picture on the canvas of the world map: centre x, top y, size.
export function paintCrest(c,crest,x,y,size){
 const [color,sign]=crests[crest-1]??crests[0],Path=globalThis.Path2D;
 if(!Path)return;
 c.save();c.translate(x-size/2,y);c.scale(size/24,size/24);
 const s=new Path(shield);c.fillStyle=color;c.fill(s);c.strokeStyle="#e5c582";c.lineWidth=1.4;c.stroke(s);c.fillStyle="#ffe9bd";c.fill(new Path(sign));c.restore();
}
const words={
 ru:{load:"Загружаем кланы…",offline:"Не удалось загрузить кланы. Повторяю…",hut:"Сначала построй логово: без него в клан не вступить.",about:"До 30 волков под одним гербом. Соклановцы не грабят друг друга и вместе копят казну.",
  invites:"Тебя зовут",join:"Вступить",decline:"Отклонить",list:"Кланы",none:"Кланов пока нет. Создай первый!",ask:"Подать заявку",asked:"Заявка отправлена",unask:"Отозвать",full:"мест нет",
  create:"Создать клан",name:"Название клана",crest:"Герб",found:"Создать",need:"Нужно логово ур.",have:"у тебя",badName:"Название: от 3 до 24 букв и цифр, первой идёт буква.",gold:"Не хватает золота",
  size:"Волков",role:{leader:"Лидер",officer:"Офицер",member:"Участник"},move:"Перенос логова",moveWhy:"Бесплатный подарок клана взамен потраченного. Даётся один раз.",moved:"Бесплатный перенос получен. Он ждёт тебя в «Услугах» и на карте мира.",get:"Забрать",thanks:"Внеси за день {n} золота и дерева суммарно. Награда один раз в сутки · 🌙 ×{q} + 📯 + 🪶 · {m} {unit}",thanked:"Награда за взнос сегодня получена, завтра можно снова.",now:"Сейчас клан даёт",perk:{size:"места:",build:"стройка быстрее на",wood:"лесопилка даёт больше на"},treasury:"Казна клана",use:"За казну растёт уровень клана. Дворец в центре карты тоже пополняет её. Забрать взнос обратно нельзя.",forts:"Дворец клана",hour:"в час",give:"Внести",giveGold:"Золото",giveWood:"Дерево",mine:"есть",
  asks:"Заявки",take:"Принять",refuse:"Отклонить",invited:"Приглашены",cancel:"Отменить",how:"Чтобы пригласить волка, открой карту мира (верх доски в лагере) и нажми на его логово.",wolves:"Состав",you:"ты",paid:"вклад",level:"ур.",
  raise:"Сделать офицером",lower:"Снять офицера",lead:"Передать лидерство",kick:"Исключить",sure:"Точно? Нажми ещё раз",leave:"Выйти из клана",close:"Распустить клан",stay:"Лидер может выйти, только если передаст клан другому.",calls:"Приглашает",hand:"Передать клан",heir:"Кому передать",handAsk:n=>"Лидером станет "+n+". Ты останешься в клане офицером.",handBack:"Вернуть лидерство сможет только новый лидер.",
  chat:"Чат клана в Telegram",link:"Ссылка на чат",save:"Сохранить",drop:"Убрать ссылку",badLink:"Нужна ссылка вида t.me/название или t.me/+приглашение.",
  rank:"Уровень клана",next:"Следующий уровень",seats:"мест для волков",grow:"Поднять уровень клана",most:"Это высший уровень.",chief:"Уровень поднимает лидер.",growAsk:"Золото и дерево уйдут из казны клана. Вернуть их нельзя.",
  errors:{clan_treasury_low:"В казне клана не хватает золота или дерева.",clan_name_taken:"Такое или очень похожее название уже занято.",clan_name_rude:"Это название не подходит. Выбери другое.",clan_full:"В клане уже нет мест.",insufficient_gold:"Не хватает золота.",insufficient_materials:"Не хватает дерева.",lair_unavailable:"Уже недоступно: что-то изменилось. Обнови игру."}},
 uk:{load:"Завантажуємо клани…",offline:"Не вдалося завантажити клани. Повторюю…",hut:"Спершу збудуй лігво: без нього до клану не вступити.",about:"До 30 вовків під одним гербом. Соклановці не грабують одне одного й разом збирають скарбницю.",
  invites:"Тебе кличуть",join:"Вступити",decline:"Відхилити",list:"Клани",none:"Кланів поки немає. Створи перший!",ask:"Подати заявку",asked:"Заявку надіслано",unask:"Відкликати",full:"місць немає",
  create:"Створити клан",name:"Назва клану",crest:"Герб",found:"Створити",need:"Потрібне лігво рів.",have:"у тебе",badName:"Назва: від 3 до 24 літер і цифр, першою йде літера.",gold:"Бракує золота",
  size:"Вовків",role:{leader:"Лідер",officer:"Офіцер",member:"Учасник"},move:"Перенесення лігва",moveWhy:"Безкоштовний подарунок клану замість витраченого. Дається один раз.",moved:"Безкоштовне перенесення отримано. Воно чекає в «Послугах» і на мапі світу.",get:"Забрати",thanks:"Внеси за добу загалом {n} золота й деревини. Нагорода раз на добу · 🌙 ×{q} + 📯 + 🪶 · {m} {unit}",thanked:"Нагороду за внесок сьогодні отримано, завтра можна знову.",now:"Зараз клан дає",perk:{size:"місця:",build:"будівництво швидше на",wood:"лісопилка дає більше на"},treasury:"Скарбниця клану",use:"За скарбницю росте рівень клану. Палац у центрі мапи теж поповнює її. Забрати внесок назад не можна.",forts:"Палац клану",hour:"на годину",give:"Внести",giveGold:"Золото",giveWood:"Деревина",mine:"є",
  asks:"Заявки",take:"Прийняти",refuse:"Відхилити",invited:"Запрошені",cancel:"Скасувати",how:"Щоб запросити вовка, відкрий мапу світу (верх дошки в таборі) й натисни на його лігво.",wolves:"Склад",you:"ти",paid:"внесок",level:"рів.",
  raise:"Зробити офіцером",lower:"Зняти офіцера",lead:"Передати лідерство",kick:"Виключити",sure:"Точно? Натисни ще раз",leave:"Вийти з клану",close:"Розпустити клан",stay:"Лідер може вийти, лише якщо передасть клан іншому.",calls:"Запрошує",hand:"Передати клан",heir:"Кому передати",handAsk:n=>"Лідером стане "+n+". Ти залишишся в клані офіцером.",handBack:"Повернути лідерство зможе лише новий лідер.",
  chat:"Чат клану в Telegram",link:"Посилання на чат",save:"Зберегти",drop:"Прибрати посилання",badLink:"Потрібне посилання виду t.me/назва або t.me/+запрошення.",
  rank:"Рівень клану",next:"Наступний рівень",seats:"місць для вовків",grow:"Підняти рівень клану",most:"Це найвищий рівень.",chief:"Рівень піднімає лідер.",growAsk:"Золото й деревина підуть зі скарбниці клану. Повернути їх не можна.",
  errors:{clan_treasury_low:"У скарбниці клану бракує золота чи деревини.",clan_name_taken:"Така або дуже схожа назва вже зайнята.",clan_name_rude:"Ця назва не підходить. Обери іншу.",clan_full:"У клані вже немає місць.",insufficient_gold:"Бракує золота.",insufficient_materials:"Бракує деревини.",lair_unavailable:"Уже недоступно: щось змінилося. Онови гру."}},
 en:{load:"Loading clans…",offline:"Clans did not load. Trying again…",hut:"Build a lair first: you cannot join a clan without one.",about:"Up to 30 wolves under one crest. Clanmates never raid each other and fill a shared treasury.",
  invites:"You are invited",join:"Join",decline:"Decline",list:"Clans",none:"No clans yet. Found the first one!",ask:"Ask to join",asked:"Request sent",unask:"Withdraw",full:"no room",
  create:"Found a clan",name:"Clan name",crest:"Crest",found:"Found",need:"Needs a lair of lv.",have:"yours is",badName:"Name: 3 to 24 letters and digits, starting with a letter.",gold:"Not enough gold",
  size:"Wolves",role:{leader:"Leader",officer:"Officer",member:"Member"},move:"Move of the lair",moveWhy:"A free gift of the clan for the one you have spent. Given once.",moved:"The free move is yours. Find it in Services and on the world map.",get:"Take",thanks:"Give a total of {n} gold and wood. Once a day · 🌙 ×{q} + 📯 + 🪶 · {m} {unit}",thanked:"The reward for giving is taken today; come back tomorrow.",now:"The clan gives now",perk:{size:"places:",build:"construction is faster by",wood:"the sawmill gives more by"},treasury:"Clan treasury",use:"The treasury pays for the level of the clan. The palace in the middle of the map fills it too. Gifts cannot be taken back.",forts:"The palace of the clan",hour:"an hour",give:"Give",giveGold:"Gold",giveWood:"Wood",mine:"have",
  asks:"Requests",take:"Accept",refuse:"Decline",invited:"Invited",cancel:"Cancel",how:"To invite a wolf, open the world map (the top of the camp board) and tap its lair.",wolves:"Wolves",you:"you",paid:"gave",level:"lv.",
  raise:"Make officer",lower:"Remove officer",lead:"Hand over leadership",kick:"Remove from clan",sure:"Sure? Tap again",leave:"Leave the clan",close:"Disband the clan",stay:"A leader can leave only after handing the clan over.",calls:"Invited by",hand:"Hand the clan over",heir:"New leader",handAsk:n=>n+" will become the leader. You stay in the clan as an officer.",handBack:"Only the new leader can return the leadership.",
  chat:"Clan chat in Telegram",link:"Link to the chat",save:"Save",drop:"Remove the link",badLink:"Use a link like t.me/name or t.me/+invite.",
  rank:"Clan level",next:"Next level",seats:"places for wolves",grow:"Raise the clan level",most:"This is the highest level.",chief:"The leader raises the level.",growAsk:"The gold and wood leave the clan treasury and cannot be returned.",
  errors:{clan_treasury_low:"The clan treasury lacks gold or wood.",clan_name_taken:"This name or a very similar one is taken.",clan_name_rude:"This name does not fit. Choose another.",clan_full:"The clan has no room left.",insufficient_gold:"Not enough gold.",insufficient_materials:"Not enough wood.",lair_unavailable:"No longer possible: something has changed. Refresh the game."}},
 ar:{load:"جارٍ تحميل العشائر...",offline:"لم تُحمّل العشيرة. أحاول مجددًا...",hut:"ابنِ عرينًا أولًا: لا عشيرة بلا عرين.",about:"حتى 30 ذئبًا تحت شعار واحد. أبناء العشيرة لا يغيرون بعضهم على بعض، ويملؤون خزينة مشتركة.",
  invites:"دعوة لك من عشيرة",join:"انضمام",decline:"رفض",list:"العشائر",none:"لا توجد عشائر بعد. أسس الأولى!",ask:"طلب انضمام",asked:"أُرسل الطلب",unask:"سحب",full:"ممتلئة",
  create:"تأسيس عشيرة",name:"اسم العشيرة",crest:"الشعار",found:"تأسيس",need:"مستوى العرين المطلوب",have:"مستواك",badName:"الاسم: من 3 إلى 24 حرفًا ورقمًا، ويبدأ بحرف.",gold:"الذهب لا يكفي",
  size:"الذئاب",role:{leader:"القائد",officer:"ضابط",member:"عضو"},move:"نقل العرين",moveWhy:"تهديك العشيرة نقلًا مجانيًا بدلًا من الذي استعملته. هدية لمرة واحدة.",moved:"النقل المجاني لك. يعمل من «الخدمات» ومن خريطة العالم.",get:"أخذ",thanks:"تبرع بمجموع {n} من الذهب والخشب. مرة يوميًا · 🌙 ×{q} + 📯 + 🪶 · {m} {unit}",thanked:"أخذت هدية تبرع اليوم. الهدية التالية غدًا.",now:"ما تقدمه العشيرة الآن",perk:{size:"الأماكن:",build:"البناء أسرع بنسبة",wood:"خشب أكثر من المنشرة"},treasury:"خزينة العشيرة",use:"ترفع الخزينة مستوى العشيرة، ويدر القصر في وسط الخريطة دخلًا لها. لا يمكن استعادة التبرعات.",forts:"قصر العشيرة",hour:"في الساعة",give:"تبرع",giveGold:"ذهب",giveWood:"خشب",mine:"لديك",
  asks:"الطلبات",take:"قبول",refuse:"رفض",invited:"المدعوون",cancel:"إلغاء",how:"لدعوة ذئب، افتح خريطة العالم (في الأعلى على لوحة المخيم) والمس عرينه.",wolves:"الذئاب",you:"أنت",paid:"تبرع",level:"المستوى",
  raise:"ترقية إلى ضابط",lower:"إعفاء من رتبة ضابط",lead:"تسليم القيادة",kick:"إخراج من العشيرة",sure:"متأكد؟ المس مرة أخرى",leave:"مغادرة العشيرة",close:"حل العشيرة",stay:"على القائد تسليم العشيرة أولًا، ثم المغادرة.",calls:"الدعوة من",hand:"تسليم العشيرة",heir:"القائد الجديد",handAsk:n=>n+"يصبح القائد. وتبقى أنت في العشيرة برتبة ضابط.",handBack:"القائد الجديد وحده يستطيع إعادة القيادة إليك.",
  chat:"محادثة العشيرة على Telegram",link:"رابط المحادثة",save:"حفظ",drop:"إزالة الرابط",badLink:"يلزم رابط مثل t.me/name أو t.me/+invite.",
  rank:"مستوى العشيرة",next:"المستوى التالي",seats:"أماكن الذئاب",grow:"رفع مستوى العشيرة",most:"هذا أعلى مستوى.",chief:"القائد يرفع المستوى.",growAsk:"يؤخذ الذهب والخشب من خزينة العشيرة ولا يعودان.",
  errors:{clan_treasury_low:"لا يكفي الذهب أو الخشب في خزينة العشيرة.",clan_name_taken:"هذا الاسم أو اسم قريب جدًا منه مستعمل.",clan_name_rude:"هذا الاسم غير مناسب. جرّب غيره.",clan_full:"لم تبق أماكن في العشيرة.",insufficient_gold:"الذهب لا يكفي.",insufficient_materials:"الخشب لا يكفي.",lair_unavailable:"لم يعد هذا ممكنًا: تغير شيء ما. حدّث اللعبة."}},
 zh:{load:"正在加载氏族……",offline:"氏族加载失败，正在重试……",hut:"先建造巢穴：没有巢穴不能加入氏族。",about:"一面族徽下最多30只狼。同族从不互相突袭，还一起充实宝库。",
  invites:"有氏族邀请你",join:"加入",decline:"拒绝",list:"氏族列表",none:"还没有氏族。来创建第一个吧！",ask:"申请加入",asked:"申请已发送",unask:"撤回",full:"已满员",
  create:"创建氏族",name:"氏族名称",crest:"族徽",found:"创建",need:"需要巢穴等级",have:"你的等级",badName:"名称：3到24个字母和数字，以字母开头。",gold:"金币不足",
  size:"狼",role:{leader:"族长",officer:"军官",member:"成员"},move:"巢穴搬迁",moveWhy:"氏族送你一次免费搬迁，补上你用掉的那次。只送一次。",moved:"免费搬迁归你了。可在“服务”和世界地图上使用。",get:"领取",thanks:"每天捐献合计{n}金币和木材，可领取一次 · 🌙 ×{q} + 📯 + 🪶 · {m} {unit}",thanked:"今天的捐献奖励已领取，明天再来。",now:"氏族现在提供",perk:{size:"名额：",build:"建造加快",wood:"锯木厂多产"},treasury:"氏族宝库",use:"宝库用来提升氏族等级，地图中央的宫殿也会为它带来收入。捐献不能取回。",forts:"氏族的宫殿",hour:"每小时",give:"捐献",giveGold:"金币",giveWood:"木材",mine:"现有",
  asks:"申请",take:"接受",refuse:"拒绝",invited:"已邀请",cancel:"取消",how:"想邀请一只狼，请打开世界地图（营地木牌的上方），点它的巢穴。",wolves:"狼",you:"你",paid:"已捐",level:"等级",
  raise:"任命为军官",lower:"撤销军官",lead:"移交族长",kick:"移出氏族",sure:"确定吗？再点一次",leave:"离开氏族",close:"解散氏族",stay:"族长要先移交氏族才能离开。",calls:"邀请人",hand:"移交氏族",heir:"新族长",handAsk:n=>n+"将成为族长。你会以军官身份留在氏族。",handBack:"只有新族长才能把族长之位还给你。",
  chat:"Telegram氏族聊天",link:"聊天链接",save:"保存",drop:"删除链接",badLink:"请使用t.me/name或t.me/+invite这样的链接。",
  rank:"氏族等级",next:"下一级",seats:"狼的名额",grow:"提升氏族等级",most:"已经是最高等级。",chief:"由族长提升等级。",growAsk:"金币和木材会从氏族宝库扣除，不能退回。",
  errors:{clan_treasury_low:"氏族宝库的金币或木材不足。",clan_name_taken:"这个名称或非常相似的名称已被使用。",clan_name_rude:"这个名称不合适，请换一个。",clan_full:"氏族没有空位了。",insufficient_gold:"金币不足。",insufficient_materials:"木材不足。",lair_unavailable:"现在不行了：情况有变化。请刷新游戏。"}},
 fr:{load:"Chargement des clans…",offline:"Les clans ne se chargent pas. Nouvel essai…",hut:"Bâtis d’abord un repaire : il en faut un pour rejoindre un clan.",about:"Jusqu’à 30 loups sous un même blason. Les membres d’un clan ne se pillent jamais et remplissent un trésor commun.",
  invites:"On t’invite",join:"Rejoindre",decline:"Refuser",list:"Clans",none:"Aucun clan pour l’instant. Fonde le premier !",ask:"Demander à entrer",asked:"Demande envoyée",unask:"Retirer",full:"complet",
  create:"Fonder un clan",name:"Nom du clan",crest:"Blason",found:"Fonder",need:"Il faut un repaire de niv.",have:"le tien est de",badName:"Nom : 3 à 24 lettres et chiffres, en commençant par une lettre.",gold:"Pas assez d’or",
  size:"Loups",role:{leader:"Chef",officer:"Officier",member:"Membre"},move:"Déplacement du repaire",moveWhy:"Un cadeau du clan pour remplacer celui que tu as utilisé. Donné une seule fois.",moved:"Le déplacement gratuit est à toi. Tu le trouveras dans Services et sur la carte du monde.",get:"Prendre",thanks:"Donne un total de {n} en or et en bois. Une fois par jour · 🌙 ×{q} + 📯 + 🪶 · {m} {unit}",thanked:"Le cadeau pour les dons est déjà pris aujourd’hui. Reviens demain.",now:"Le clan apporte maintenant",perk:{size:"places :",build:"constructions plus rapides de",wood:"la scierie donne en plus"},treasury:"Trésor du clan",use:"Le trésor paie le niveau du clan. Le palais au milieu de la carte le remplit aussi. Les dons ne se reprennent pas.",forts:"Le palais du clan",hour:"par heure",give:"Donner",giveGold:"Or",giveWood:"Bois",mine:"tu as",
  asks:"Demandes",take:"Accepter",refuse:"Refuser",invited:"Invités",cancel:"Annuler",how:"Pour inviter un loup, ouvre la carte du monde (en haut du panneau du camp) et touche son repaire.",wolves:"Loups",you:"toi",paid:"dons",level:"niv.",
  raise:"Nommer officier",lower:"Retirer le rang d’officier",lead:"Transmettre le clan",kick:"Exclure du clan",sure:"C’est sûr ? Touche encore",leave:"Quitter le clan",close:"Dissoudre le clan",stay:"Le chef ne peut partir qu’après avoir transmis le clan.",calls:"Invitation de",hand:"Transmettre le clan",heir:"Nouveau chef",handAsk:n=>n+" devient chef du clan. Tu restes dans le clan comme officier.",handBack:"Seul le nouveau chef peut te rendre la direction.",
  chat:"Discussion du clan sur Telegram",link:"Lien de la discussion",save:"Enregistrer",drop:"Supprimer le lien",badLink:"Il faut un lien comme t.me/name ou t.me/+invite.",
  rank:"Niveau du clan",next:"Niveau suivant",seats:"places pour les loups",grow:"Améliorer le clan",most:"C’est le niveau le plus haut.",chief:"C’est le chef qui améliore le clan.",growAsk:"L’or et le bois quittent le trésor du clan et ne reviennent pas.",
  errors:{clan_treasury_low:"Il manque de l’or ou du bois dans le trésor du clan.",clan_name_taken:"Ce nom, ou un nom très proche, est déjà pris.",clan_name_rude:"Ce nom ne convient pas. Choisis-en un autre.",clan_full:"Il n’y a plus de place dans le clan.",insufficient_gold:"Pas assez d’or.",insufficient_materials:"Pas assez de bois.",lair_unavailable:"Ce n’est plus possible : quelque chose a changé. Actualise le jeu."}}
};
export const clanError=(error,language)=>(words[language]??words.ru).errors[error]??"";
export function mountClan({doc,read,act,openLink,onError=()=>{},onNews=()=>{}}){
 const root=doc.getElementById("clan-panel");
 if(!root||typeof read!=="function")return null;
 let snapshot=null,state={},language="ru",t=words.ru,page=null,failed=false,loading=false,again=false,asked=0,closed=false,drawn="",answered=null,sure="",picked="",timer=0,why="",said="";
 const form={name:"",crest:1,gold:"",wood:"",link:null,heir:""};
 const on=()=>!closed&&!!snapshot?.lair?.clans,shown=()=>on()&&doc.body?.dataset?.view==="clan";
 const blocked=()=>!!(state.busy||state.pending||state.refreshRequired);
 async function load(){
  if(!on()||doc.hidden)return;
  if(loading){again=true;return;}
  loading=true;asked=Date.now();
  try{const next=await read();if(closed)return;page=next;failed=false;onNews(!!(page.invites.length||snapshot.lair?.perks?.move||page.mine?.asks.length||teamNews(page.mine)));}
  catch(e){if(closed)return;if(e?.message==="authentication_required")onError(e);else failed=true;}
  finally{loading=false;if(!closed){draw();if(again){again=false;void load();}}}
 }
 const run=async command=>{sure=why=said="";try{why=await act(command)??"";}catch(e){onError(e);}if(why){void load();draw(true);root.querySelector(".clan-note")?.scrollIntoView?.({block:"center"});}};
 function draw(force){
  if(!shown())return;
  const wood=snapshot.lair.wood??0,gold=snapshot.wallet.gold,crystals=snapshot.wallet.crystals,level=snapshot.lair.buildings?.find(b=>b.id==="den")?.level??0,off=blocked();
  const key=JSON.stringify([page,failed,language,off,why,said,wood,gold,crystals,level,sure,picked,snapshot.lair.perks]);
  if(!force&&key===drawn)return;
  // Typing is never interrupted by a list that has just been refreshed.
  if(!force&&root.contains(doc.activeElement)&&["INPUT","SELECT"].includes(doc.activeElement.tagName)&&!state.busy)return;
  drawn=key;root.replaceChildren();
  const add=(tag,text,cls,to=root)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;to.append(n);return n;};
  const button=(text,go,to,{disabled=off,cls=""}={})=>{const b=add("button",text,cls,to);b.type="button";b.disabled=disabled;b.onclick=()=>{if(!b.disabled){b.disabled=true;go();}};return b;};
  // Steps that cannot be undone ask twice.
  const twice=(id,text,go,to)=>{const b=add("button",sure===id?t.sure:text,"clan-danger",to);b.type="button";b.disabled=off;b.onclick=()=>{if(sure===id){b.disabled=true;go();}else{sure=id;draw(true);}};return b;};
  const card=(title,cls="",key="")=>{const n=add("section",undefined,"clan-card "+cls);if(title)foldCard(n,add("h3",title,"",n),"clan-"+key,true);return n;};
  const sign=(to,c,more)=>{const row=add("div",undefined,"clan-sign",to);row.append(crestNode(doc,c.crest));const text=add("p",undefined,"",row);add("b",c.name,"",text);add("span",more,"",text);if(c.leader)add("span","👑 "+t.role.leader+": "+wolfName(c.leader),"",text);if(c.by)add("span","✉️ "+t.calls+": "+wolfName(c.by.name)+" · "+t.role[c.by.role],"",text);return row;};
  const field=(label,to,props)=>{const box=add("label",label,"clan-field",to),input=add("input",undefined,"",box);Object.assign(input,props);return input;};
  const trouble=clanError(why,language),told=trouble?"":said?.command==="clan-move"?"🎁 "+t.moved:teamText(said,language);
  if(told){const p=add("p",told,"clan-note");p.setAttribute("role","status");}
  if(trouble||failed){const p=add("p",trouble||t.offline,"clan-note");p.setAttribute("role","status");}
  if(!snapshot.lair.founded){add("p",t.hut);return;}
  if(!page){if(!failed)add("p",t.load);return;}
  if(page.mine)inside({add,button,twice,card,field,off,wood,gold});
  else outside({add,button,card,sign,field,off,gold,crystals,level});
 }
 function outside({add,button,card,sign,field,off,gold,crystals,level}){
  add("p",t.about);
  if(page.invites.length){
   const box=card(t.invites+": "+page.invites.length,"clan-hot","invites");
   for(const c of page.invites){
    sign(box,c,t.level+" "+c.level+" · "+t.size+": "+c.size+" / "+clanSize(c.level));const row=add("div",undefined,"clan-row",box);
    button(t.join,()=>void run("clan-join:"+c.id),row,{cls:"clan-main"});button(t.decline,()=>void run("clan-decline:"+c.id),row);
   }
  }
  const list=card(t.list,"","list");
  if(!page.clans.length)add("p",t.none,"",list);
  for(const c of page.clans){
   if(page.invites.some(i=>i.id===c.id))continue;
   const row=sign(list,c,(page.asked===c.id?t.asked+" · ":"")+t.level+" "+c.level+" · "+c.size+" / "+clanSize(c.level));
   if(page.asked===c.id)button(t.unask,()=>void run("clan-unask"),row);
   else if(c.size>=clanSize(c.level))add("span",t.full,"",row);
   else button(t.ask,()=>void run("clan-ask:"+c.id),row);
  }
  const make=card(t.create,"","create");
  if(level<CLAN.den){add("p",t.need+" "+CLAN.den+" ("+t.have+" "+level+")","",make);return;}
  const input=field(t.name,make,{type:"text",maxLength:CLAN.max+8,value:form.name,autocomplete:"off"});
  add("p",t.crest,"clan-label",make);
  const row=add("div",undefined,"clan-crests",make);
  for(let i=1;i<=CLAN.crests;i++){const b=add("button",undefined,"",row);b.type="button";b.append(crestNode(doc,i));b.setAttribute("aria-label",t.crest+" "+i);b.setAttribute("aria-pressed",String(form.crest===i));b.onclick=()=>{form.crest=i;for(const [k,n] of [...row.children].entries())n.setAttribute("aria-pressed",String(k+1===i));};}
  const hint=add("p",t.badName,"clan-label",make),poor=gold<CLAN.gold,price=snapshot.lair.prices?.clan??0,few=crystals<price,s=serviceWords(language);
  add("p",s.cost+": 💰 "+CLAN.gold+" + 💎 "+price+" · "+s.have+": 💰 "+gold+", 💎 "+crystals,"clan-label",make);
  const send=button(poor?t.gold+": 💰 "+CLAN.gold:few?s.lack+": 💎 "+price:t.found+" · 💰 "+CLAN.gold+" + 💎 "+price,()=>{
   const name=cleanClanName(form.name),crest=form.crest;send.disabled=false;
   confirmPay(doc,{title:t.create,lines:["«"+name+"»"],extra:CLAN.gold+" 💰 + ",price,crystals,language,run:()=>{if(!blocked())void run("clan-found:"+crest+":"+price+":"+name);}});
  },make,{cls:"clan-main"});
  const check=()=>{form.name=input.value;const good=isClanName(cleanClanName(form.name));hint.hidden=good;send.disabled=off||poor||few||!good;};
  input.oninput=check;check();
 }
 function inside({add,button,twice,card,field,off,wood,gold}){
  const m=page.mine,boss=mayManage(m.role,"take"),top=card("","clan-top");
  top.append(crestNode(doc,m.crest));const title=add("div",undefined,"",top);
  add("h3",m.name,"",title);add("p",t.level+" "+m.level+" · "+t.size+": "+m.members.length+" / "+clanSize(m.level)+" · ","",title).append(add("span",t.role[m.role],"title-face",title));
  const chief=m.members.find(w=>w.role==="leader");if(chief&&!chief.me)add("p","👑 "+t.role.leader+": "+wolfName(chief.name),"clan-label",title);
  const hand=w=>confirmPay(doc,{title:t.hand,lines:[t.handAsk(wolfName(w.name)),t.handBack],price:0,crystals:0,language,freeAction:t.hand,run:()=>{if(!blocked())void run("clan-lead:"+w.key);}});
  if(snapshot.lair.perks?.move){const box=card("🎁 "+t.move,"clan-hot","move");add("p",t.moveWhy,"clan-label",box);button(t.get,()=>void run("clan-move"),box,{cls:"clan-main"});}
  if(m.link)button(t.chat,()=>{draw(true);openLink("https://t.me/"+m.link);},root,{disabled:false});
  if(m.asks.length){
   const box=card(t.asks+": "+m.asks.length,"clan-hot","asks");
   for(const w of m.asks){add("p",wolfName(w.name)+" · "+t.level+" "+w.level,"",box);const row=add("div",undefined,"clan-row",box);button(t.take,()=>void run("clan-take:"+w.key),row,{cls:"clan-main"});button(t.refuse,()=>void run("clan-refuse:"+w.key),row);}
  }
  renderTeam({m,card,add,button,language,run:command=>void run(command)});
  const safe=card(t.treasury,"","treasury");
  add("p","💰 "+m.gold+" · 🪵 "+m.wood,"clan-sum",safe);
  if(m.forts?.length)add("p","🏰 "+t.forts+" · +"+FORT.gold+" 💰 +"+FORT.wood+" 🪵 "+t.hour,"clan-label",safe);
  const two=add("div",undefined,"clan-row",safe),sums=[["gold",t.giveGold,gold],["wood",t.giveWood,wood]].map(([k,label,max])=>[k,Math.min(max,CLAN.gift),field(label+" · "+t.mine+" "+max,two,{type:"number",inputMode:"numeric",min:0,max,placeholder:"0",value:form[k]})]);
  const send=button(t.give,()=>{const [g,w]=sums.map(([k])=>Number(form[k]||0));form.gold=form.wood="";doc.activeElement?.blur?.();void run("clan-give:"+g+"."+w);},safe,{cls:"clan-main"});
  const check=()=>{let good=true,sum=0;for(const [k,max,input] of sums){form[k]=input.value;const n=Number(input.value||0);if(!Number.isInteger(n)||n<0||n>max)good=false;sum+=n;}send.disabled=off||!good||!sum;};
  for(const [,,input] of sums)input.oninput=check;check();
  const perks=snapshot.lair.perks,gain=(size,{build,wood})=>[t.perk.size+" "+size,build&&t.perk.build+" "+build+"%",wood&&t.perk.wood+" "+wood+"%"].filter(Boolean).join(" · ");
  if(perks)add("p","🎁 "+(perks.given>=GIVE.sum?t.thanked:t.thanks.replace("{n}",GIVE.sum).replace("{q}",GIVE.dust.q).replace("{m}",DUST.q/60000).replace("{unit}",({ru:"мин",uk:"хв",en:"min",ar:"د",zh:"分钟",fr:"min"})[language]??"мин")+": "+perks.given+" / "+GIVE.sum),"",safe);
  add("p",t.use,"clan-label",safe);
  const next=CLAN_LEVELS[m.level],rank=card(t.rank+": "+m.level+" / "+CLAN_LEVELS.length,"","rank");
  if(perks)add("p",t.now+": "+gain(clanSize(m.level),clanPerks(m.level)),"",rank);
  if(!next)add("p",t.most,"clan-label",rank);
  else{
   add("p",t.next+": "+(perks?gain(next.size,clanPerks(m.level+1)):clanSize(m.level)+" → "+next.size+" "+t.seats),"clan-label",rank);
   for(const [mark,have,need] of [["💰",m.gold,next.gold],["🪵",m.wood,next.wood]]){const line=add("p",mark+" "+Math.min(have,need)+" / "+need,"clan-label",rank),bar=add("progress",undefined,"",line);bar.max=need;bar.value=Math.min(have,need);}
   if(mayManage(m.role,"grow")){
    const poor=m.gold<next.gold||m.wood<next.wood,go=button(poor?t.errors.clan_treasury_low:t.grow,()=>{go.disabled=false;confirmPay(doc,{title:t.grow,lines:[t.level+" "+m.level+" → "+(m.level+1)+" · 💰 "+next.gold+" · 🪵 "+next.wood,t.growAsk],price:0,crystals:0,language,freeAction:t.grow,run:()=>{if(!blocked())void run("clan-grow:"+(m.level+1));}});},rank,{cls:"clan-main",disabled:off||poor});
   }
   else add("p",t.chief,"clan-label",rank);
  }
  const pack=card(t.wolves,"","wolves");
  for(const w of m.members){
   const acts=w.me?[]:["raise","lower","lead","kick"].filter(a=>mayManage(m.role,a,w.role)),text=(w.role==="leader"?"👑 ":w.role==="officer"?"⭐ ":"")+wolfName(w.name)+(w.me?" ("+t.you+")":"")+" · "+t.level+" "+w.level,sum=t.role[w.role]+" · "+t.paid+": 💰 "+w.gold+" 🪵 "+w.wood;
   const line=add(acts.length?"button":"div",undefined,"clan-wolf",pack);add("b",text,"",line);add("span",sum,"",line);
   if(!acts.length)continue;
   line.type="button";line.setAttribute("aria-expanded",String(picked===w.key));line.onclick=()=>{picked=picked===w.key?"":w.key;sure="";draw(true);};
   if(picked!==w.key)continue;
   const row=add("div",undefined,"clan-acts",pack);
   for(const a of acts)if(a==="lead"){const b=button(t.lead,()=>{b.disabled=false;hand(w);},row);}else a==="kick"?twice(a+w.key,t[a],()=>void run("clan-"+a+":"+w.key),row):button(t[a],()=>void run("clan-"+a+":"+w.key),row);
  }
  if(boss){
   if(m.invited.length)add("p",t.invited,"clan-label",pack);
   for(const w of m.invited){const row=add("div",undefined,"clan-sign",pack);add("p",wolfName(w.name)+" · "+t.level+" "+w.level,"",row);button(t.cancel,()=>void run("clan-refuse:"+w.key),row);}
   add("p",t.how,"clan-label",pack);
  }
  if(m.role==="leader"){
   const box=card(t.chat,"","chat"),input=field(t.link,box,{type:"text",maxLength:96,placeholder:"t.me/…",autocomplete:"off",value:form.link??(m.link?"t.me/"+m.link:"")}),hint=add("p",t.badLink,"clan-label",box),row=add("div",undefined,"clan-row",box);
   const save=button(t.save,()=>{const path=chatPath(input.value);form.link=null;doc.activeElement?.blur?.();void run("clan-link:"+path);},row);
   if(m.link)button(t.drop,()=>{form.link=null;void run("clan-link:-");},row);
   const test=()=>{const path=chatPath(input.value);hint.hidden=!input.value||!!path;save.disabled=off||!path||path===m.link;};
   input.oninput=()=>{form.link=input.value;test();};test();
  }
  if(m.role==="leader"&&m.members.length>1){
   const box=card(t.hand,"","hand"),list=add("select",undefined,"",add("label",t.heir,"clan-field",box)),rest=m.members.filter(w=>!w.me);
   for(const w of rest){const o=add("option",wolfName(w.name)+" · "+t.role[w.role]+" · "+t.level+" "+w.level,"",list);o.value=w.key;}
   if(rest.some(w=>w.key===form.heir))list.value=form.heir;
   list.disabled=off;list.onchange=()=>{form.heir=list.value;};
   const go=button(t.hand,()=>{go.disabled=false;const w=rest.find(w=>w.key===list.value);if(w)hand(w);},box);
   add("p",t.stay,"clan-label",box);
  }
  else twice("leave",m.role==="leader"?t.close:t.leave,()=>void run("clan-leave"),root);
 }
 function enter(){
  if(!on())return;
  if(!shown())sure=picked=why=said="";
  if(Date.now()-asked>=(shown()?2000:IDLE))void load();
  draw(true);
 }
 const onView=()=>enter();
 doc.addEventListener("clan-view",onView);
 return Object.freeze({
  render(next){
   ({snapshot,state,language}=next);t=words[language]??words.ru;
   root.hidden=!on();
   if(!on()){page=null;onNews(false);return;}
   if(!timer)timer=setInterval(()=>{if(Date.now()-asked>=(shown()?RELOAD:IDLE))void load();},1000);
   // The first list lights the banner; every clan command brings a fresh one.
   const r=state.result;
   if(r?.command?.startsWith("clan-")&&answered!==r){answered=r;said=r;if(r.command.startsWith("clan-found"))form.name="";void load();}
   else if(!asked)void load();
   draw();
  },
  close(){closed=true;clearInterval(timer);doc.removeEventListener("clan-view",onView);root.hidden=true;root.replaceChildren();}
 });
}
