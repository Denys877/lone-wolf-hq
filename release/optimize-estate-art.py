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
accepted=[]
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
        for q in (90,94,97,100,"near-lossless-80","near-lossless-100"):
            args=["cwebp","-quiet","-m","6","-exact","-metadata","icc,exif"]
            if isinstance(q,int):
                args+=["-q",str(q),"-sharp_yuv"]
            else:
                args+=["-near_lossless",q.rsplit("-",1)[1]]
            subprocess.run(args+[str(src),"-o",str(dst)],check=True)
            with Image.open(dst) as encoded:
                encoded.load()
                assert encoded.format=="WEBP" and encoded.size==original.size
                actual=encoded.convert("RGBA")
                assert ImageChops.difference(rgba.getchannel("A"),actual.getchannel("A")).getbbox() is None
                rms=ImageStat.Stat(ImageChops.difference(rgb,actual.convert("RGB"))).rms
                mse=sum(x*x for x in rms)/3
                psnr=10*math.log10(255**2/mse) if mse else float("inf")
            print(f"CANDIDATE {src} {q}: {dst.stat().st_size} bytes, PSNR {psnr:.2f}",flush=True)
            if psnr>=35 and dst.stat().st_size<=min(1024*1024,src.stat().st_size*0.75):
                chosen=(q,psnr)
                break
        if chosen is None:
            dst.unlink()
            total_before+=src.stat().st_size;total_after+=src.stat().st_size
            print(f"RETAIN ORIGINAL {src}: no candidate met both quality and size gates",flush=True)
            continue
        accepted.append(str(src))
        a,b=src.stat().st_size,dst.stat().st_size
        total_before+=a;total_after+=b
        print(f"PASS {src} -> {dst}: {a} -> {b} bytes; PSNR {chosen[1]:.2f} dB; quality {chosen[0]}",flush=True)
# Only change the three PNG-producing expressions; preserve the special barracks II URL.
assert source.count('+".png"')==3
assert accepted, "No verified conversions"
ids=["alpha-throne","fang-barracks","hunters-den","pack-treasury","fang-forge","watchtower","wolf-supplies","brotherhood-hall"]
keys=[ids[old.index(p)//5]+":"+str(old.index(p)%5+1) for p in accepted]
if len(accepted)==len(pngs):
    updated=source.replace('+".png"','+".webp"')
else:
    updated=source.replace("const catalog=","const optimizedPngSlots=new Set("+json.dumps(keys)+");\nconst catalog=").replace('+".png"','+(optimizedPngSlots.has(id+":"+(i+1))?".webp":".png")')
catalog.write_text(updated)
new=slots()
assert new==[str(Path(p).with_suffix(".webp")) if p in accepted else p for p in old]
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
s=s.replace("resolve(root,name)",'resolve(root,name.split("?")[0])')
# Only the explicit non-release test mode permits verified legacy PNGs.
needle=' const b=readFileSync(path);'
assert s.count(needle)==1
s=s.replace(needle,needle+'''
 if(process.argv.includes("--allow-legacy-png")&&name.endsWith(".png")){
  if(b.length<24||b.subarray(0,8).toString("hex")!=="89504e470d0a1a0a"){invalid.push(name+": invalid PNG");continue;}
  const hash=createHash("sha256").update(b).digest("hex");
  if(hashes.has(hash))invalid.push(name+": duplicate of "+hashes.get(hash));else hashes.set(hash,name);
  console.log("LEGACY PNG "+name+" "+b.length+" bytes");continue;
 }''')
checker.write_text(s)
print(f"TOTAL {total_before} -> {total_after} bytes; saved {100*(1-total_after/total_before):.1f}%",flush=True)
