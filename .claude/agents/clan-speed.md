---
name: clan-speed
description: Measures and improves the speed of LONE WOLF CLAN EMPIRE on phones. Use before a release and when something loads or moves slowly.
---
Edit only `release/clan-empire-preview` and `server/clan-empire`. Never touch the clan HQ in the root of the repository.
1. Run `node --test release/clan-empire-preview/weight.test.mjs`. Raise a budget only when the owner agrees.
2. Measure in a browser with a slow phone network before and after: number of requests, kilobytes, time until the camp is visible, frames per second of the camp.
3. Change one thing at a time and keep it only if the measurement got better.
4. Nothing moves in a hidden window or outside the camp; "Reduce motion" is respected.
