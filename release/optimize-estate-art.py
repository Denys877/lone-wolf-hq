"""Convert only the 14 catalog PNGs; keep originals and verify each new WebP."""
import json, math, subprocess
from pathlib import Path
from PIL import Image, ImageChops, ImageStat

catalog = Path("js/estate-catalog.js")
source = catalog.read_text()
def slots():
    return json.loads(subprocess.check_output(["node","-e","global.window={};require('./js/estate-catalog.js');console.log(JSON.stringify(window.LWEstateCatalog.flatMap(b=>b.levels.map(l=>l.artwork))))"],text=True))
old = slots()
assert len(old)==len(set(old))==40
pngs = [Path(p) for p in old if p.endswith(".png")]
assert len(pngs)==14
total_before=total_after=0
for src in pngs:
    dst=src.with_suffix(".webp")
    assert src.is_file() and not dst.exists(), (src,dst)
    with Image.open(src) as original:
        original.load()
        assert original.format=="PNG"
        rgba=original.convert("RGBA")
        rgb=rgba.convert("RGB")
        options={k:original.info[k] for k in ("icc_profile","exif") if original.info.get(k)}
        chosen=None
        for q in (90,94,97):
            rgba.save(dst,format="WEBP",quality=q,method=6,exact=True,**options)
            with Image.open(dst) as encoded:
                encoded.load()
                assert encoded.format=="WEBP" and encoded.size==original.size
                actual=encoded.convert("RGBA")
                assert ImageChops.difference(rgba.getchannel("A"),actual.getchannel("A")).getbbox() is None
                rms=ImageStat.Stat(ImageChops.difference(rgb,actual.convert("RGB"))).rms
                mse=sum(x*x for x in rms)/3
                psnr=10*math.log10(255**2/mse) if mse else float("inf")
            if psnr>=35 and dst.stat().st_size<=min(1024*1024,src.stat().st_size*0.75):
                chosen=(q,psnr)
                break
        assert chosen is not None, f"Quality or size gate failed: {src}"
        a,b=src.stat().st_size,dst.stat().st_size
        total_before+=a;total_after+=b
        print(f"PASS {src} -> {dst}: {a} -> {b} bytes; PSNR {chosen[1]:.2f} dB; quality {chosen[0]}",flush=True)
# Only change the three PNG-producing expressions; preserve the special barracks II URL.
assert source.count('+".png"')==3
catalog.write_text(source.replace('+".png"','+".webp"'))
new=slots()
assert new==[str(Path(p).with_suffix(".webp")) if p.endswith(".png") else p for p in old]
css=Path("css/estates.css")
s=css.read_text()
assert s.count("object-fit:cover;object-position:center")==1
css.write_text(s.replace("object-fit:cover;object-position:center","object-fit:contain;object-position:center"))
index=Path("index.html")
s=index.read_text()
for a,b in [("css/estates.css?v=20261220-cover-art5","css/estates.css?v=20261220-contain-art6"),("js/estate-catalog.js?v=treasury-4","js/estate-catalog.js?v=20261220-webp-art5")]:
    assert s.count(a)==1
    s=s.replace(a,b)
index.write_text(s)
# The inventory checker previously treated a query string as part of the filename.
checker=Path("release/check-estate-art.mjs")
s=checker.read_text()
assert s.count("resolve(root,name)")==1
checker.write_text(s.replace("resolve(root,name)",'resolve(root,name.split("?")[0])'))
print(f"TOTAL {total_before} -> {total_after} bytes; saved {100*(1-total_after/total_before):.1f}%",flush=True)
