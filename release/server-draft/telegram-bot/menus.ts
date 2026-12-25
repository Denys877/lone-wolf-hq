const NAV=[["🏅 Зал славы","🏅 Зала слави","/awards"],["🏠 Штаб","🏠 Штаб","/start"],["👥 Личный состав","👥 Особовий склад","/members"],["🏆 Рейтинг","🏆 Рейтинг","/top"],["👤 Мой профиль","👤 Мій профіль","/profile"],["🛡 Командование","🛡 Командування","/admin"],["📊 Статистика","📊 Статистика","/stats"],["🎖 Иерархия","🎖 Ієрархія","/ranks"],["🌐 Мова / Язык","🌐 Мова / Язык","/language"]];
function permanentNav(_rank:string|null,_lang:string){return {remove_keyboard:true};}
const FOOTER = "LOYALTY • DISCIPLINE • VICTORY";
const VERSION = "5.4.1";

const ALPHA_COMMANDS = ["/award","/revokeaward",
  "/addmember",
  "/removemember",
  "/restore",
  "/bind",
  "/unbind",
  "/promote",
  "/demote",
  "/archive"
];

const ADMIN_COMMANDS = [
  "/admin",
  "/addpoints",
  "/removepoints",
  "/history",
  ...ALPHA_COMMANDS
];

const CALLBACK_COMMANDS = ["/notifications",...["voice","games","mlbb","news","all"].flatMap(k=>["on","off"].map(v=>"/notice_"+k+"_"+v)),"/stats_week","/stats_month","/stats_all","/awards","/award","/revokeaward",
  '/language','/lang_uk','/lang_ru',
  "/start",
  "/help",
  "/members",
  "/top",
  "/profile",
  "/ranks",
  "/stats",
  "/myid",
  ...ADMIN_COMMANDS
];

type Button = {
  text: string;
  callback_data: string;
};

type Keyboard = Button[][];

function rankTitle(rank:string){return rank==="ALPHA"?"НАЧАЛЬНИК":rank;}
function btn(
  text: string,
  command: string
): Button {
  return {
    text,
    callback_data: command
  };
}

function mainMenu(
  rank: string | null,
  isPrivate: boolean, lang = 'ru'
): Keyboard {

  const keyboard: Keyboard = [
    [
      btn((lang==="uk"?"👥 Особовий склад":"👥 Личный состав"), "/members"),
      btn("🏆 Рейтинг", "/top")
    ],
    [
      btn((lang==="uk"?"🎖 Ієрархія":"🎖 Иерархия"), "/ranks"),
      btn("📊 Статистика", "/stats")
    ]
  ];

  if (isPrivate) {
    keyboard.push([
      btn((lang==="uk"?"👤 Мій профіль":"👤 Мой профиль"), "/profile"),
      btn((lang==="uk"?"🆔 Мій Telegram ID":"🆔 Мой Telegram ID"), "/myid")
    ]);

    if (
      rank === "ALPHA" ||
      rank === "OFFICER"
    ) {
      keyboard.push([
        btn((lang==="uk"?"🛡 Командування":"🛡 Командование"), "/admin")
      ]);
    }
  }

  keyboard.push([
    btn((lang==="uk"?"📋 Допомога":"📋 Помощь"), "/help")
  ]);

  if(isPrivate&&rank) keyboard.push([btn(lang==="uk"?"🔔 Сповіщення":"🔔 Уведомления","/notifications")]);
  if(isPrivate) keyboard.push([btn("🌐 Мова / Язык","/language")]);
  return keyboard;
}

function backMenu(
  admin = false, lang = 'ru'
): Keyboard {

  const keyboard: Keyboard = [];

  if (admin) {
    keyboard.push([
      btn((lang==="uk"?"🛡 Командування":"🛡 Командование"), "/admin")
    ]);
  }

  keyboard.push([
    btn((lang==="uk"?"⬅️ Головне меню":"⬅️ Главное меню"), "/start")
  ]);

  return keyboard;
}

function adminMenu(rank:string,lang='ru'):Keyboard{const t=(ru:string,uk:string)=>lang==="uk"?uk:ru;const k:Keyboard=[[btn(t("👥 Управление составом","👥 Керування складом"),"a:list:active:0")],[btn(t("🏆 Управление очками","🏆 Керування балами"),"a:points")],[btn(t("📜 История игроков","📜 Історія гравців"),"a:list:history:0")]];if(rank==="ALPHA")k.push([btn(t("🏅 Выдать награду","🏅 Видати нагороду"),"/award"),btn(t("Отозвать награду","Відкликати нагороду"),"/revokeaward")]);if(rank==="ALPHA")k.push([btn(t("📦 Архив","📦 Архів"),"a:list:archive:0")]);k.push([btn("🌐 Мова / Язык","/language")],[btn(t("⬅️ Главное меню","⬅️ Головне меню"),"/start")]);return k;}

export { NAV, permanentNav, FOOTER, VERSION, ALPHA_COMMANDS, ADMIN_COMMANDS, CALLBACK_COMMANDS, rankTitle, btn, mainMenu, backMenu, adminMenu };
export type { Button, Keyboard };