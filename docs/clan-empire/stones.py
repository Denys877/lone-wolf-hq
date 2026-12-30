# The stones, the lake and the fallen tree of the map lose their blue night light and get the light of
# the new woods: stones.py SOURCE_DIR OUT_DIR
import sys
import numpy as np
from PIL import Image
src,out=sys.argv[1:]
for n in ("rock","stones","mount","lake","log"):
    m=Image.open(f"{src}/{n}.webp").convert("RGBA");a=np.asarray(m).astype(float);c,al=a[...,:3],a[...,3:]
    g=(c@[.3,.59,.11])[...,None];blue=np.clip((c[...,2:]-c[...,:1])/60,0,1)*(.25 if n=="lake" else .85)
    # Blue shade turns into the olive grey of old stone; the needles and the grass keep their green.
    c=c*(1-blue)+blue*(g*np.array([1.0,1.0,.9]));g=(c@[.3,.59,.11])[...,None]
    c=(g+(c-g)*.9)*np.array([.94,.95,.86])*.92
    Image.fromarray(np.dstack([np.clip(c,0,255),al]).astype("uint8")).save(f"{out}/{n}.webp",quality=82,alpha_quality=80,method=6)
