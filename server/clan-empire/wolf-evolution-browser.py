"""Offline responsive portrait and server-ID presentation check (Chromium)."""
from pathlib import Path
from os import environ
from urllib.parse import urlsplit
from shutil import which
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2] / "release/clan-empire-preview"
ORIGIN = "https://wolf-evolution.invalid"
LEVELS = [1,11,21,31,41,51,61,71,81,91,100]

def run(browser, profile):
    context = browser.new_context(**{k:v for k,v in profile.items() if k != "default_browser_type"}, service_workers="block")
    requested = []
    def route(handler):
        url = urlsplit(handler.request.url)
        path = (ROOT / url.path.lstrip("/")).resolve()
        if url.netloc != "wolf-evolution.invalid" or not path.is_relative_to(ROOT) or not path.is_file():
            return handler.abort()
        if path.suffix == ".webp":
            requested.append((path.parent.name,path.name))
        mime = {".mjs":"text/javascript",".css":"text/css",".html":"text/html",".webp":"image/webp"}
        return handler.fulfill(path=path,content_type=mime.get(path.suffix,"application/octet-stream"))
    context.route("**/*",route)
    page=context.new_page()
    page.goto(ORIGIN+"/index.html")
    for form in ["black","silver"]:
        page.locator("#demo-form").select_option(form)
        for level in LEVELS:
            page.locator("#demo-stage").select_option(str(level))
            expected=f"/v2/{form}/wolf_level_{level:02d}"
            page.wait_for_function("""expected=>{const img=document.querySelector('#appearance img');return img && img.complete && !img.hidden && img.naturalWidth>0 && img.currentSrc.includes(expected)}""",arg=expected)
            assert page.locator("#appearance img").count()==1
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            assert page.evaluate("""()=>{const img=document.querySelector('#appearance img');return Math.abs(img.naturalHeight*2-img.naturalWidth*3)<=3}""")
    expected={(form,f"{n:02d}") for form in ["black","silver"] for n in LEVELS}
    assert {(form,name.split(".")[0].split("_")[2]) for form,name in requested if form in ["black","silver"]}==expected, requested
    # Exercise trusted projection and animation in actual DOM, no local mutation of saved progress.
    page.evaluate("""async()=>{const {renderAppearance}=await import('./appearance.mjs');window.testRender=renderAppearance;const root=document.createElement('div');root.id='wolf-test';document.body.append(root);renderAppearance(document,root,'black',10,'en',{server:true,appearanceStage:1,gameId:'fixture'});}""")
    page.wait_for_function("document.querySelector('#wolf-test img').complete && !document.querySelector('#wolf-test img').hidden")
    page.evaluate("testRender(document,document.getElementById('wolf-test'),'black',11,'en',{server:true,appearanceStage:2,gameId:'fixture'})")
    page.wait_for_selector("#wolf-test .appearance-evolution")
    assert "New appearance unlocked: Hunter" in page.locator("#wolf-test p").inner_text()
    page.wait_for_function("!document.querySelector('#wolf-test .appearance-evolution')",timeout=6000)
    assert page.locator("#wolf-test img").count()==1
    page.evaluate("testRender(document,document.getElementById('wolf-test'),'black',11,'en',{server:true,appearanceStage:11,gameId:'fixture'})")
    assert page.locator("#wolf-test img").count()==0
    page.evaluate("testRender(document,document.getElementById('wolf-test'),'silver',100,'en',{server:true,appearanceStage:11,gameId:'fixture'})")
    page.wait_for_function("document.querySelector('#wolf-test img').complete && !document.querySelector('#wolf-test img').hidden && document.querySelector('#wolf-test img').currentSrc.includes('/silver/wolf_level_100')")
    assert "Eternal Alpha" in page.locator("#wolf-test p").inner_text()
    context.close()

if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=environ.get("CLAN_EMPIRE_BROWSER") or which("google-chrome") or which("chromium"),args=["--no-sandbox"])
        for name in ["iPhone 13","Pixel 7"]:
            run(browser,pw.devices[name])
            print(f"{name} viewport: 22 portraits, responsive image, no overflow, animation and server ID passed")
        browser.close()
