"""Run with Python Playwright and local Chromium. No live server or credentials."""
from pathlib import Path
from shutil import which
from uuid import uuid4

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2] / "release/clan-empire-preview"
ORIGIN = "https://recovery.invalid"
KEY = "clan-empire:v04:pending:player"


def local_only(route):
    url = route.request.url
    if url == ORIGIN + "/":
        route.fulfill(content_type="text/html", body='<meta name="viewport" content="width=device-width">')
    elif url.startswith(ORIGIN + "/") and url.endswith(".mjs"):
        route.fulfill(content_type="text/javascript", path=ROOT / url.split("/")[-1])
    else:
        route.abort()


BOOT = """async hold => {
 const {createV04Session}=await import('/v04-session.mjs');
 const {createShopClient}=await import('/shop-client.mjs');
 const shop=createShopClient({apiOrigin:location.origin,
  getCredentials:()=>({provider:"telegram_session",proof:"synthetic"}),
  fetchImpl:async(url,options)=>{
   const receipt=await window.buy(JSON.parse(options.body));
   if(hold){window.committed=true;await new Promise(()=>{});}
   return Response.json({purchase:receipt});
  }});
 const character={gameId:"player"};
 const entry={shop,v04:{},getState:()=>({phase:"ready",character}),hasSession:()=>true,
  readCharacter:async()=>character,wallet:{read:async()=>({gold:(await ledger()).gold})},
  inventory:{list:async()=>({items:(await ledger()).items})}};
 window.session=createV04Session({entry,storage:localStorage,onSnapshot:s=>window.snapshot=s,onState(){}});
 await session.refresh();
}"""


def exercise(browser, width, locks):
    context = browser.new_context(viewport={"width": width, "height": 844},
                                  is_mobile=True, has_touch=True, service_workers="block")
    context.route("**/*", local_only)
    if not locks:
        context.add_init_script('Object.defineProperty(navigator,"locks",{value:undefined})')
    receipts, requests = {}, []

    def buy(body):
        request = body["requestId"]
        requests.append(request)
        if request not in receipts:
            receipts[request] = dict(itemId=str(uuid4()), goldPaid=100, goldAfter=400-100*len(receipts))
        return receipts[request]

    context.expose_function("buy", buy)
    context.expose_function("ledger", lambda: dict(gold=500-100*len(receipts), items=list(receipts.values())))
    first, second = context.new_page(), context.new_page()
    for page in [first, second]:
        page.goto(ORIGIN)
        assert page.evaluate("!!navigator.locks") == locks
        page.evaluate(BOOT, page == first)
    first.evaluate("void session.execute('purchase','weapon_common')")
    first.wait_for_function("window.committed === true", timeout=5000)
    first.close()
    saved = second.evaluate("key=>localStorage.getItem(key)", KEY)
    second.evaluate("key=>localStorage.setItem(key,'{')", KEY)
    second.reload()
    second.evaluate(BOOT, False)
    assert second.evaluate("session.getState().error") == "invalid_pending_operation"
    assert second.evaluate("snapshot.wallet.gold") == 400
    second.evaluate("session.execute('purchase','weapon_common')")
    assert len(requests) == 1
    assert second.evaluate("key=>localStorage.getItem(key)", KEY) == "{"
    second.evaluate("([key,value])=>localStorage.setItem(key,value)", [KEY, saved])
    second.reload()
    second.evaluate(BOOT, False)
    pending = second.evaluate("session.getState().pending")
    assert pending["requestId"] == requests[0]
    assert "synthetic" not in second.evaluate("JSON.stringify(localStorage)")
    second.evaluate("Promise.all([session.retry(),session.retry()])")
    assert requests == [pending["requestId"]] * 2 and len(receipts) == 1
    assert second.evaluate("snapshot.wallet.gold") == 400
    assert second.evaluate("snapshot.inventory.items") == list(receipts.values())
    assert second.evaluate("session.getState().result") == receipts[requests[0]]
    assert second.evaluate("key=>localStorage.getItem(key)", KEY) is None
    context.close()
    print(f"PASS tab closure, shared storage, single purchase, width={width}, Web Locks={locks}")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which("chromium") or which("google-chrome"))
        try:
            for width in [320, 390, 430]:
                for locks in [True, False]:
                    exercise(browser, width, locks)
        finally:
            browser.close()
