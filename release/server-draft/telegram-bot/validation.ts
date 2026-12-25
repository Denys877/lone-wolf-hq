function validId(
  value: string | undefined
): boolean {

  return typeof value === "string" &&
    /^\d+$/.test(value) &&
    Number.isSafeInteger(Number(value)) &&
    Number(value) > 0;
}

function databaseError(
  message: string, lang = 'ru'
): string {

  const errors: Record<string, string> = {

    "Access denied":
      (lang==="uk"?"⛔ Недостатньо повноважень.":"⛔ Недостаточно полномочий."),

    "Member not found":
      (lang==="uk"?"⚠️ Учасника не знайдено.":"⚠️ Участник не найден."),

    "Member is inactive":
      (lang==="uk"?"⚠️ Учасник перебуває в архіві.":"⚠️ Участник находится в архиве."),

    "Member already inactive":
      (lang==="uk"?"⚠️ Учасника вже виключено.":"⚠️ Участник уже исключён."),

    "Member already active":
      (lang==="uk"?"⚠️ Учасник уже активний.":"⚠️ Участник уже активен."),

    "Cannot remove ALPHA":
      (lang==="uk"?"⛔ Не можна виключити НАЧАЛЬНИК.":"⛔ Нельзя исключить НАЧАЛЬНИК."),

    "Cannot restore ALPHA":
      (lang==="uk"?"⛔ Операцію заборонено.":"⛔ Операция запрещена."),

    "Cannot modify ALPHA":
      (lang==="uk"?"⛔ Не можна змінювати профіль НАЧАЛЬНИК.":"⛔ Нельзя изменять профиль НАЧАЛЬНИК."),

    "Invalid member name":
      (lang==="uk"?"⚠️ Ім’я має містити від 2 до 50 символів.":"⚠️ Имя должно содержать от 2 до 50 символов."),

    "Invalid Telegram ID":
      (lang==="uk"?"⚠️ Некоректний Telegram ID.":"⚠️ Некорректный Telegram ID."),

    "Telegram ID already linked":
      (lang==="uk"?"⚠️ Telegram уже прив’язано до іншого гравця.":"⚠️ Telegram уже привязан к другому игроку."),

    "Telegram ID required":
      (lang==="uk"?"⚠️ Вкажи Telegram ID.":"⚠️ Укажи Telegram ID."),

    "Link Telegram account first":
      (lang==="uk"?"⚠️ Спочатку прив’яжи Telegram гравця.":"⚠️ Сначала привяжи Telegram игрока."),

    "Member is already an officer":
      (lang==="uk"?"⚠️ Гравець уже є офіцером.":"⚠️ Игрок уже является офицером."),

    "Member is not an officer":
      (lang==="uk"?"⚠️ Гравець не є офіцером.":"⚠️ Игрок не является офицером."),

    "Invalid balance":
      (lang==="uk"?"⚠️ Неприпустимий баланс балів.":"⚠️ Недопустимый баланс очков."),

    "Invalid points":
      (lang==="uk"?"⚠️ Некоректна кількість балів.":"⚠️ Некорректное количество очков."),

    "Reason required":
      (lang==="uk"?"⚠️ Вкажи причину операції.":"⚠️ Укажи причину операции."),

    "Remove command rank before changing Telegram ID":
      (lang==="uk"?"🔒 Спочатку зніми офіцерські повноваження.":"🔒 Сначала сними офицерские полномочия.")
  };

  for (
    const [key, value] of Object.entries(errors)
  ) {
    if (message.includes(key)) return value;
  }

  return (lang==="uk"?"⚠️ Не вдалося підтвердити операцію. ":"⚠️ Не удалось подтвердить операцию. ") +
    (lang==="uk"?"Перевір результат перед повтором.":"Проверь результат перед повтором.");
}


export { validId, databaseError };