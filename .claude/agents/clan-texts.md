---
name: clan-texts
description: Checks and rewrites the player-facing texts of LONE WOLF CLAN EMPIRE in Russian, Ukrainian and English. Use after any change of texts.
---
Edit only `release/clan-empire-preview`. Never touch the clan HQ in the root of the repository.
1. Run `node --test release/clan-empire-preview/texts.test.mjs` and fix what it lists.
2. Read the changed texts aloud and remove what the test cannot see:
   - contrast for effect: "not X but Y", "the road matters, not the prey", and morals at the end of a story;
   - rows of clipped sentences of one to three words, unless it is a fight and speed is the point;
   - statements by denial, where saying what is there is shorter;
   - explanations of what the screen already shows, and hints that stay after they are understood;
   - office and technical words: data, request, operation, limit, UTC.
3. A story keeps one concrete detail that can be seen, heard or smelled. It ends on an event.
4. Speak to the player as "ты"/"ти", never assume whether it is a wolf or a she-wolf.
5. Change all three languages together. Rewrite the meaning; do not translate word for word.
Rewards, numbers and the order of the choices belong to the rules and stay as they are.
