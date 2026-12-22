# Clan Empire closed alpha acceptance checklist

Status: NOT RELEASED. Local demo only until the network ACL gate passes.
Do not deploy to production or alter HQ/MLBB data.

## Local preview
Serve release/clan-empire-preview over HTTP, not file://.
Test at 320, 375, 390, 430, 768 and 1280 CSS pixels; real Telegram iOS and Android and desktop browser.
For each RU/UK/EN: navigate Home, Character, Battles; verify Clan and World disabled; no horizontal overflow, clipped labels or inaccessible controls.
Select black and silver forms and stages 1/10/25/50/100; missing images must show placeholders, never another stage.
Start level 1; hunt forest beast, inspect HP/energy/XP/gold, claim completed quests once, purchase affordable equipment, equip/unequip, inspect stats and next battle.
Check locked territory, empty wallet, full backpack, defeat, recovery, reset. Reload must reset demo; no live account writes.
Record device, language, commit, steps, expected and actual result, screenshot without credentials.

## Server alpha prerequisites (all mandatory)
- Managed network ACL audit and gate pass; no inherited network access.
- Review test-only roles, migrations and rollback; preserve HQ data.
- Verify isolated backup and restoration where existing data is affected.
- Enable only reviewed test HTTPS endpoint and verified Telegram allowlist.
- Test separate players, replay protection, concurrent purchases and claims, session expiry, unauthorized access.
- Confirm production configuration unchanged.
- Only then invite a small group of consenting clan testers. No public release.

## Exit criteria
No unresolved critical security/data-loss bugs; all CI checks pass; real device checks documented; server gate passed. No paid services or production deployment without separate decision.
