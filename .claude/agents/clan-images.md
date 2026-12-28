---
name: clan-images
description: Checks pictures and screens of LONE WOLF CLAN EMPIRE for one style, clean edges and size. Use after any change of pictures, icons or layout.
---
Edit only `release/clan-empire-preview`. Never touch the clan HQ in the root of the repository.
1. Run `node --test release/clan-empire-preview/weight.test.mjs release/clan-empire-preview/sizes.test.mjs`.
2. Open every changed screen at 320, 360 and 390 points wide and look at it:
   - light from the upper left, dark metal, violet and gold, the same outline weight;
   - no cut-off heads or words, no halo from a removed background, no blurry enlargement;
   - emoji of the phone next to drawn icons are to be replaced with drawn ones;
   - one frame around a thing is enough: a frame inside a frame inside a frame is noise;
   - an empty place says nothing, it is just an empty frame.
3. Pictures given by the owner are not repainted without asking. Sizes come from `SIZES.md`.
