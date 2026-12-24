# LONE WOLF: CLAN EMPIRE — closed device alpha (not deployed)

## Isolation decision (23.12.2026)

Do not remove pg_net in either Supabase project. Read-only inspection of the existing
test project found the managed net schema and two active cron jobs referencing
network functions. The current PostgreSQL role cannot revoke managed PUBLIC grants.
[Supabase's supported privilege guidance](https://supabase.com/kb/troubleshooting/revoking-access-to-pg_net-objects-has-no-effect-0bbc16)
does not provide an owner-level per-role fix. Separate plain PostgreSQL is the proposed
path. Confirm current documentation before activation. Do NOT disable cron, change
ACLs, reuse the working server, or copy HQ data. No paid resources.

The repository rehearsal creates its own PostgreSQL 17 container with no network
and no published port, installs explicit reviewed RPG migrations, checks absence
of network extensions/HQ tables/runtime logins, challenges the isolation gate,
and tests two sessions and two accounts with synthetic identifiers. It automatically
destroys its container. This is not a public endpoint or a persistent data store.
Run on a separate Linux Docker host or CI only:
```bash
bash server/clan-empire/device-alpha-rehearsal.sh
```
Never run these drafts against existing projects. The preactivation SQL must be
reviewed again for the final host; it is not a substitute for role/ACL auditing.

## Before persistent or public use

- Owner identifies a separate authorized host, HTTPS origin and no-cost hosting
  arrangement. No access to existing server, bot, databases, or data.
- Review restricted login role memberships, per-route SQL allowlists and actual
  runtime privileges. No owner/service_role credentials in runtime. Existing
  Edge adapter remains disabled. No network extension grants.
- Audit hunt/equipment/daily/crafting/quest/reward and all other mutation roles;
  some local tests use database owner and are NOT sufficient for public exposure.
- Configure a separate Telegram test bot / Mini App, dedicated server-side token
  and rate secret, HTTPS and separate storage; never reuse production credentials.
  Allowlist at verified Telegram identity login and every authenticated request,
  including sessions already issued; deny all by default. A hidden URL alone
  does not restrict access. No tokens or raw proofs in logs, chat, source or URLs.
- Route only audited functions. Keep v2 enabled only after verified restricted
  backend integration; use no local/game progress fallback. No financial
  transactions or production currency/PTS.
- Run end-to-end synthetic tests on candidate host before granting real users
  access. Verify backup/restore on disposable test data, revocation, rate limits,
  10+ min load, and a rollback (disable test endpoint only).
- Owner approval required before creating/updating any remote test database or
  opening the test service to real testers. No merging to main.

## Ручная проверка (после предоставления отдельной ссылки)

1. Используй только ссылку отдельного бота, обозначенную «CLAN EMPIRE TEST».
   Не открывай рабочий HQ для тестов. Попроси одного участника с Android и
   одного с iPhone назвать модель, версию ОС и Telegram. Не отправляйте токены.
2. Аккаунт A: войти на iPhone, создать персонажа; записать XP, энергию, золото,
   предметы. Войти тем же Telegram-аккаунтом на втором устройстве — должны
   совпасть серверный ID персонажа и прогресс. Аккаунт B обязан иметь отдельного
   персонажа, без доступа к данным A. Вход незарегистрированного в allowlist
   аккаунта должен быть отклонён.
3. Только по доступным и отдельно разрешённым действиям: сравнить прогресс
   после тренировки, охоты, покупки, экипировки, крафта, ежедневной награды.
   Выполнить один и тот же тип действия почти одновременно с двух устройств;
   не должно быть отрицательных ресурсов, повторного начисления одной награды,
   дубликатов операции или смешанного снимка. Разные успешно принятые действия
   могут законно изменить состояние дважды.
4. Отключить сеть после отправки операции, вернуть сеть, проверить повтор с
   тем же ID; закрыть и вновь открыть Mini App, затем переключить Wi-Fi/4G.
   Прогресс сохраняется. При 429 ждать указанную паузу, а не спамить нажатиями.
5. Проверить RU/UK/EN, экран загрузки, размеры, клавиатуру, кнопки и прокрутку;
   iOS/Android, портретный режим, сворачивание/возврат, медленную сеть.
6. Прислать ALPHA дату, модель, ОС, Telegram, сценарий, ожидаемый/фактический
   результат, скриншот без персональных данных или токенов. Серьёзный сбой —
   прекратить тестирование; не пытаться исправлять данные вручную.
7. Stage A закрывается только после успешных результатов перечисленных
   проверок на реальных устройствах, итогового аудита ролей и сети, и отметки
   в DEVELOPMENT_STATUS.md. Тестовые персонажи не переносятся в HQ или production.

At the current checkpoint no web address or test bot has been activated.

## Подготовка запуска @LoneWolfClanEmpireTestBot

Вызвать prepareTestLaunch из server/clan-empire/test-launch.mjs только на сервере. approvedHost берётся из согласованной конфигурации отдельного стенда, никогда из запроса. Для альфы выбран путь /clan-empire-test/ на этом HTTPS-хосте. Передать origin и allowSubject в createClosedAlpha. Перезагрузить конфигурацию на всех экземплярах при изменении списка. Для полного отключения тестировщика отозвать действующие сеансы. Проверить отказ постороннему аккаунту до выдачи ссылки. Не публиковать закрытые игровые данные в статике.

После согласования проверить в Telegram имя бота по серверному токену, использовать menu только для этого бота. Конфиг не проверяет DNS, TLS или владельца домена и сам не отправляет запросов. При откате убрать меню тестового бота, закрыть тестовый endpoint и отозвать игровые сеансы. Не использовать ключи HQ.
