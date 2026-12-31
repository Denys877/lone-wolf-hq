"""Run with Python Playwright and local Chromium. No live server or credentials."""
from os import environ
from pathlib import Path
from shutil import which
from urllib.parse import urlsplit
from uuid import uuid4

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2] / "release/clan-empire-preview"
ORIGIN = "https://recovery.invalid"
KEY = "clan-empire:v04:pending:player"


def local_only(route):
    url = route.request.url
    if url == ORIGIN + "/":
        route.fulfill(content_type="text/html", body='<meta name="viewport" content="width=device-width">')
    elif url.startswith(ORIGIN + "/") and url.endswith((".mjs", ".css", ".webp", "/alpha.html", "/index.html", "/closed-alpha.html")):
        path = (ROOT / urlsplit(url).path.lstrip("/")).resolve()
        if path.is_relative_to(ROOT) and path.is_file():
            mime = {".mjs": "text/javascript", ".html": "text/html", ".css": "text/css", ".webp": "image/webp"}
            route.fulfill(content_type=mime[path.suffix], path=path)
        else:
            route.abort()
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
    if locks:
        # Hold the journal edit, then contend while the first tab owns the
        # separate non-queued mutation lock, before any network dispatch.
        first.evaluate("""key=>{void navigator.locks.request(key,()=>new Promise(resolve=>{
          window.releaseBarrier=resolve;
        }))}""", KEY)
        first.wait_for_function("typeof releaseBarrier==='function'", timeout=5000)
    first.evaluate("void session.execute('purchase','weapon_common')")
    if locks:
        queued = "async n=>(await navigator.locks.query()).pending.length===n"
        first.wait_for_function(queued, arg=1, timeout=5000)
        second.evaluate("""void session.execute('purchase','weapon_common')
          .catch(e=>window.blocked=e.message)""")
        try:
            # Background pages can suspend rAF. Use timer polling; preserve
            # the strict lock/journal result and capture diagnostics on failure.
            second.wait_for_function("window.blocked==='action_pending'", polling=50, timeout=10000)
        except Exception:
            print("journal race diagnostic:", width, second.evaluate("({blocked:window.blocked??null,state:session.getState(),journal:localStorage.length})"), "requests:", len(requests))
            raise
        assert second.evaluate("session.getState().refreshRequired")
        assert len(requests) == 0
        first.evaluate("releaseBarrier()")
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


def check_preview(browser):
    context = browser.new_context(service_workers="block")
    context.route("**/*", local_only)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto(ORIGIN + "/index.html")
    page.wait_for_selector("#game-nav button", timeout=5000)
    for width in [320, 375, 390, 430, 768, 1280]:
        page.set_viewport_size({"width": width, "height": 844})
        for language in ["ru", "uk", "en"]:
            page.select_option("#lang", language)
            problems = page.evaluate("""async () => {
              const failures=[];
              const nav=()=>Array.from(document.querySelectorAll('#game-nav button'));
              const select=(id,value)=>{
                const el=document.getElementById(id);
                el.value=value;
                el.dispatchEvent(new Event('change'));
              };
              function layout(label){
                if(document.documentElement.scrollWidth>innerWidth)failures.push(label+' overflow');
                for(const button of document.querySelectorAll('button')){
                  if(button.offsetWidth && button.scrollWidth>button.clientWidth+1)
                    failures.push(label+' clipped '+button.textContent);
                }
              }
              if(nav().map(b=>Number(b.disabled)).join('')!=='00011')failures.push('navigation');
              for(const i of [1,2,0]){
                nav()[i].click();
                if(!nav()[i].matches('[aria-current=page]'))failures.push('inactive '+i);
                layout(nav()[i].textContent);
              }
              for(const form of ['black','silver']){
                select('demo-form',form);
                for(const level of [1,11,21,31,41,51,61,71,81,91,100]){
                  select('demo-stage',level);
                  const img=document.querySelector('#appearance img');
                  const label=form+' '+level, filename='wolf_level_'+String(level).padStart(2,'0');
                  if(!img||!img.src.endsWith('/'+filename+'_512.webp')){
                    failures.push('art path '+label); continue;
                  }
                  try{
                    await img.decode();
                    await new Promise(resolve=>requestAnimationFrame(resolve));
                    if(!img.complete||img.naturalWidth===0||img.hidden||!img.currentSrc.includes(filename))
                      failures.push('art load '+label);
                  }catch{failures.push('art decode '+label);}
                  layout(label);
                }
              }
              select('demo-stage',1);
              return failures;
            }""")
            if problems:
                errors.append((width, language, problems[:4]))
    context.close()
    assert not errors, errors
    print("PASS preview navigation and loaded artwork at six widths, three languages, both forms × eleven stages")


def check_view(browser):
    context = browser.new_context(viewport={"width": 320, "height": 720}, is_mobile=True, has_touch=True, service_workers="block")
    context.route("**/*", local_only)
    peer, page = context.new_page(), context.new_page()
    peer.goto(ORIGIN)
    page.goto(ORIGIN + "/alpha.html")
    page.set_default_timeout(5000)
    page.evaluate("""async () => {
      const {mountServerGame}=await import('/server-game-view.mjs');
      const character={gameId:'player',form:'silver',nickname:'Wolf',appearanceStage:1,level:1,energy:100,maxEnergy:100,
       health:100,maxHealth:100,xpIntoLevel:0,xpToNext:100,strength:10,defense:5,endurance:10};
      window.gold=500;window.calls=0;window.reads=0;window.active=true;
      const previous=Object.getOwnPropertyDescriptor(window,'localStorage');
      Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new DOMException('Denied','SecurityError')}});
      window.allowStorage=()=>Object.defineProperty(window,'localStorage',previous);
      const entry={getState:()=>({phase:'ready',character}),hasSession:()=>window.active,
       readCharacter:async()=>{reads++;return character;},
       wallet:{read:async()=>({gold,crystals:0})},
       inventory:{list:async()=>({items:[],bonuses:{strength:0,defense:0,endurance:0}})},
       training:{train:async()=>{calls++;throw Error('offline');}},v04:{}};
      window.view=mountServerGame({doc:document,entry,
       inventoryRoot:document.querySelector('#inventory-panel'),actionRoot:document.querySelector('#action-panel')});
      await view.refresh();
    }""")
    page.get_by_text("Телефон не даёт игре", exact=False).wait_for()
    assert page.get_by_text("Тренировка · 5 энергии", exact=True).is_disabled()
    assert page.locator(".wallet-gold dd").inner_text() == "500"
    page.evaluate("void allowStorage()")
    page.get_by_text("Обновить игру", exact=True).click()
    page.wait_for_function("!document.querySelector('#action-panel button').disabled")
    for language in ["ru", "uk", "en"]:
        page.evaluate("language=>view.setLanguage(language)", language)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), language
        assert page.evaluate("Array.from(document.querySelectorAll('#action-panel button')).every(b=>b.offsetHeight>=44 && b.scrollWidth<=b.clientWidth)")
    assert page.get_by_role("button", name="Wild wolf · Lv. 5", exact=True).is_disabled()
    assert page.get_by_role("button", name="Forest beast · 10 energy", exact=True).is_enabled()
    page.evaluate("window.gold=450")
    page.get_by_text("Refresh the game", exact=True).click()
    page.wait_for_function("document.querySelector('.wallet-gold dd')?.textContent==='450'")
    before = page.evaluate("window.gold=425;reads")
    peer.evaluate("""key=>{
      const pending=JSON.stringify({kind:'training',args:[],requestId:crypto.randomUUID()});
      localStorage.setItem(key,pending);
      localStorage.removeItem(key);
    }""", KEY)
    page.wait_for_function("document.querySelector('.wallet-gold dd')?.textContent==='425'")
    # Wait beyond the pending-only timer to detect a delayed duplicate read.
    page.wait_for_timeout(350)
    assert page.evaluate("reads") == before + 1
    assert page.evaluate("calls") == 0
    page.evaluate("window.gold=400")
    peer.evaluate("""key=>localStorage.setItem(key,JSON.stringify({
       kind:'training',args:[],requestId:crypto.randomUUID()}))""", KEY)
    page.get_by_text("Try again", exact=True).wait_for()
    assert page.locator(".wallet-gold dd").inner_text() == "400"
    assert page.get_by_text("Training · 5 energy", exact=True).is_disabled()
    peer.evaluate("key=>localStorage.removeItem(key)", KEY)
    page.get_by_text("Try again", exact=True).wait_for(state="detached")
    page.evaluate("window.gold=350;dispatchEvent(new Event('online'))")
    page.wait_for_function("document.querySelector('.wallet-gold dd')?.textContent==='350'")
    page.evaluate("window.active=false")
    page.get_by_text("Training · 5 energy", exact=True).click()
    page.get_by_text("Reopen the game in Telegram", exact=False).wait_for()
    assert page.locator("#character-panel").is_hidden()
    assert page.evaluate("calls") == 0
    assert page.evaluate("() => {view.close();const n=reads;dispatchEvent(new Event('online'));return Promise.resolve().then(()=>reads===n)}")
    context.close()
    print("PASS private view, shared journal notifications, online refresh and teardown")


def check_alpha(browser, atomic=False):
    context = browser.new_context(viewport={"width": 375, "height": 812}, is_mobile=True, has_touch=True)
    context.route("**/*", local_only)
    page = context.new_page()
    page.set_default_timeout(5000)
    page.goto(ORIGIN + "/alpha.html")
    page.evaluate("""async atomic => {
      const {startAlpha}=await import('/alpha-entry.mjs');
      const {ITEM_CATALOG}=await import('/demo-rules/item-catalog.mjs');
      const character={gameId:crypto.randomUUID(),form:'silver',nickname:'Wolf',appearanceStage:1,level:5,
       energy:100,maxEnergy:100,health:100,maxHealth:140,totalXp:1000,xpIntoLevel:0,xpToNext:500,
       strength:10,defense:5,endurance:10,serverTime:Date.now(),nextEnergyInMs:null};
      const wallet={gold:0,crystals:0};
      let dailyClaim=null;
      function extendedSnapshot(){
       const now=character.serverTime,dayMs=86400000,today=Math.floor(now/dayMs),week=today-((today+3)%7);
       const quests=[['daily_hunts',3,15,0,30],['daily_wins',2,20,0,40],['weekly_hunts',20,100,1,150],['weekly_wins',15,150,2,200]].map(([id,target,gold,crystals,xp])=>{
        const isDaily=id.startsWith('daily'),startMs=(isDaily?today:week)*dayMs;
        return {id,startMs,endMs:startMs+(isDaily?1:7)*dayMs,progress:0,target,complete:false,reward:{gold,crystals,xp},eventKey:'quest:'+id+':'+startMs,claimed:false};
       });
       return {version:2,character,wallet,inventory:{items:[],bonuses:{strength:0,defense:0,endurance:0},stats:{health:character.maxHealth,strength:character.strength,defense:character.defense,endurance:character.endurance,mitigationPercent:0}},
        materials:{hide:0,bone:4,fang:0,ore:0,essence:0},potions:{health:2,energy:0},daily:{utcDay:new Date(now).toISOString().slice(0,10),lastClaim:dailyClaim},
        quests,achievements:[]};
      }
      window.ids=[];window.paths=[];window.limitNext=null;
      const fetchImpl=async(url,options)=>{
       const body=JSON.parse(options.body),path=url.split('/v1/').at(-1);
       paths.push(path);
       if(body.requestId)ids.push(body.requestId);
       if(path===limitNext){
        limitNext=null;
        return Response.json({error:'rate_limited'},{status:429,headers:{'Retry-After':'1'}});
       }
       switch(path){
        case 'session/login':return Response.json({session:{token:'X'.repeat(43),expiresAt:new Date(Date.now()+60000).toISOString()}});
        case 'session/logout':return Response.json({ok:true});
        case 'character/read':return Response.json({character});
        case 'snapshot/read':return Response.json({snapshot:{version:1,character,wallet,
          inventory:{items:[],bonuses:{strength:0,defense:0,endurance:0},stats:{health:character.maxHealth,strength:character.strength,defense:character.defense,endurance:character.endurance,mitigationPercent:0}}}});
        case 'snapshot/read-v2':return Response.json({snapshot:extendedSnapshot()});
        case 'wallet/read':return Response.json({wallet});
        case 'inventory/list':return Response.json({inventory:{items:[],bonuses:{strength:0,defense:0,endurance:0}}});
        case 'shop/catalog':return Response.json({catalog:ITEM_CATALOG.map(t=>({templateId:t.id,minLevel:t.minLevel,gold:100}))});
        case 'daily/claim':
         wallet.gold+=10;
         dailyClaim={day:new Date(character.serverTime).toISOString().slice(0,10),step:1,gold:10};
         return Response.json({daily:{day:atomic===2?dailyClaim.day:'2026-01-02',gold:10,step:1,alreadyClaimed:false}});
        case 'training/resolve':
         character.energy-=5;character.nextEnergyInMs=300000;
         character.totalXp+=5;character.xpIntoLevel+=5;character.xpToNext-=5;
         return Response.json({training:{xp:5,level:5,energy:character.energy}});
        case 'boss/resolve':
         wallet.gold+=45;character.energy-=20;
         return Response.json({boss:{bossId:body.bossId,victory:true,level:5,xp:90,gold:45,
          reward:{gold:45,crystals:0},rounds:[{turn:1,dealt:100,received:0,health:100,enemyHealth:0}]}});
        default:throw Error('unexpected_route');
       }
      };
      window.alpha=await startAlpha({doc:document,enabled:true,storage:localStorage,fetchImpl,
       apiOrigin:'https://muuljcthjwwcmahyryry.supabase.co/functions/v1/clan-empire-alpha',
       getTelegramProof:()=> 'hash='+'a'.repeat(64),enableTraining:true,enableDaily:true,enableBosses:true,enableAtomicSnapshot:atomic===true,enableAtomicSnapshotV2:atomic===2});
    }""", atomic)
    page.get_by_text("Ежедневная награда", exact=True).click()
    if atomic == 2:
        # The daily calendar replaced this message in v2: the credited gold proves the claim.
        page.wait_for_function("document.querySelector('.wallet-gold dd')?.textContent==='10'")
    else:
        page.get_by_text("Награда получена", exact=False).wait_for()
    page.select_option("#lang", "uk")
    page.get_by_text("Тренування · 5 енергії", exact=True).click()
    page.get_by_text("Тренування завершено", exact=False).wait_for()
    page.select_option("#lang", "en")
    page.get_by_role("button", name="Forest Guardian · 20 ⚡", exact=True).click()
    page.get_by_text("Battle log", exact=True).click()
    page.get_by_text("Round 1", exact=False).wait_for()
    assert page.locator(".wallet-gold dd").inner_text() == "55"
    assert page.locator("#meter-energy").evaluate("bar=>bar.value") == 75
    assert page.evaluate("ids.length===3 && new Set(ids).size===3 && Object.keys(localStorage).filter(k=>!k.startsWith('clan-empire:seen:')).length===0")
    # First a successful training whose follow-up wallet read is throttled.
    page.evaluate("route=>window.limitNext=route", 'snapshot/read-v2' if atomic == 2 else ('snapshot/read' if atomic else 'wallet/read'))
    page.get_by_text("Training · 5 energy", exact=True).click()
    page.get_by_text("Done. Refresh the game.", exact=False).wait_for()
    refresh = page.get_by_text("Refresh the game", exact=True)
    assert refresh.is_disabled()
    assert page.evaluate("Object.keys(localStorage).filter(k=>!k.startsWith('clan-empire:seen:')).length===0 && ids.length===4")
    before = page.evaluate("paths.length")
    page.evaluate("dispatchEvent(new Event('online'))")
    page.wait_for_function("!document.querySelector('#action-panel button').disabled")
    assert page.evaluate("paths.length") == before
    refresh.click()
    page.wait_for_function("document.querySelector('#meter-energy')?.value===70")
    assert page.evaluate("ids.length") == 4
    # A rejected mutation retains its original UUID and needs a manual retry.
    page.evaluate("window.limitNext='training/resolve'")
    page.get_by_text("Training · 5 energy", exact=True).click()
    page.get_by_text("Too fast. Wait", exact=False).wait_for()
    assert page.evaluate("Object.keys(localStorage).filter(k=>!k.startsWith('clan-empire:seen:')).length===1 && ids.length===5")
    refresh.click()
    page.get_by_text("Try again", exact=True).click()
    page.wait_for_function("document.querySelector('#meter-energy')?.value===65")
    # Snapshot rendering precedes asynchronous journal clearing (Web Locks).
    # Wait for the settled receipt, then check the exact retry count and UUID.
    page.get_by_text("Training complete ·", exact=False).wait_for()
    page.wait_for_function("Object.keys(localStorage).filter(k=>!k.startsWith('clan-empire:seen:')).length===0")
    assert page.evaluate("({count:ids.length,same:ids[4]===ids[5],journal:Object.keys(localStorage).filter(k=>!k.startsWith('clan-empire:seen:')).length})") == {"count": 6, "same": True, "journal": 0}
    if atomic:
        expected = 'snapshot/read-v2' if atomic == 2 else 'snapshot/read'
        assert page.evaluate("route=>paths.includes(route) && !paths.includes('wallet/read') && !paths.includes('inventory/list') && !paths.includes(route==='snapshot/read-v2'?'snapshot/read':'snapshot/read-v2')", expected)
    print(f"PASS 429 before mutation and after commit, single manual replay and no background requests (atomic={atomic})")
    await_close = "async()=>{await alpha.close();return document.querySelector('#character-panel').hidden}"
    assert page.evaluate(await_close)
    context.close()
    print("PASS opt-in alpha with intercepted auth, daily reward, training, boss and logout")


def check_closed_alpha_layout(browser):
    """Render the actual hosted entry and shop/inventory renderers, no auth or live requests."""
    for width in [320, 375, 390, 430, 560]:
        context = browser.new_context(viewport={"width": width, "height": 844},
                                      is_mobile=True, has_touch=True, service_workers="block")
        context.route("**/*", local_only)
        # Leave the actual HTML/CSS intact but do not boot or authenticate the app.
        context.route(ORIGIN + "/closed-alpha-bootstrap.mjs",
                      lambda route: route.fulfill(content_type="text/javascript", body=""))
        page = context.new_page()
        page.goto(ORIGIN + "/closed-alpha.html")
        # The loading screen lies above everything until the game is ready.
        assert page.locator("#splash header #lang").count() == 1
        page.evaluate("async()=>{const {splash}=await import('/splash.mjs');await splash.leave();}")
        assert page.locator("#splash").count() == 0 and page.locator("main>header #lang").count() == 1
        for lang in ["ru", "uk", "en"]:
            page.evaluate("""async lang=>{
                const {renderShop}=await import('/shop-view.mjs');
                const {renderInventory}=await import('/inventory-view.mjs');
                const {ITEM_CATALOG}=await import('/demo-rules/item-catalog.mjs');
                window.drawSectionFixture=lang=>{
                const catalog=ITEM_CATALOG.map(t=>({...t,templateId:t.id,gold:100}));
                const items=catalog.slice(0,5).map((t,i)=>({...t,id:'fixture-'+i,equipped:false}));
                const shop=document.querySelector('#shop-panel'), inv=document.querySelector('#inventory-panel');
                shop.hidden=false;inv.hidden=false;
                window.purchases=[];window.equips=[];
                renderShop(shop,{catalog,level:1,gold:100,bagCount:items.length,language:lang,
                    onPurchase:id=>purchases.push(id)});
                renderInventory(inv,{inventory:{items,bonuses:{strength:0,defense:0,endurance:0}},
                    language:lang,onChange:(...args)=>equips.push(args)});
                };
                drawSectionFixture(lang);
            }""", lang)
            # Native details start closed; each header toggles only its own section.
            states = "()=>[...document.querySelectorAll('.section-disclosure')].map(e=>[e.dataset.section,e.open])"
            assert page.evaluate(states)==[["inventory",False],["backpack",False],["shop",False]]
            assert page.evaluate("()=>[...document.querySelectorAll('.section-disclosure-heading')].every(e=>e.getBoundingClientRect().height>=44)")
            gear=page.locator('[data-section="inventory"] > summary')
            bag_header=page.locator('[data-section="backpack"] > summary')
            shop_header=page.locator('[data-section="shop"] > summary')
            gear.click()
            assert page.evaluate(states)==[["inventory",True],["backpack",False],["shop",False]]
            gear.click()
            bag_header.click()
            shop_header.click()
            assert page.evaluate(states)==[["inventory",False],["backpack",True],["shop",True]]
            # Server snapshots, filtering and language refresh replace the DOM.
            # The last open state must survive the redraw without expanding other sections.
            page.evaluate("lang=>drawSectionFixture(lang)",lang)
            assert page.evaluate(states)==[["inventory",False],["backpack",True],["shop",True]]
            result=page.evaluate("""()=>{
                const shop=document.querySelector('.shop-grid'),bag=document.querySelector('.inventory-bag');
                const cards=[...shop.children], first=cards[0], frames=cards.map(c=>c.querySelector('.item-artwork'));
                const count=row=>getComputedStyle(row).gridTemplateColumns.split(' ').length;
                return {shop:count(shop),bag:count(bag),cards:cards.length,cells:bag.children.length,
                    sameRow:Math.abs(cards[0].getBoundingClientRect().top-cards[1].getBoundingClientRect().top)<1,
                    wraps:cards[2].getBoundingClientRect().top>cards[0].getBoundingClientRect().top,
                    square:frames.every(f=>{let b=f.getBoundingClientRect();return b.width>0&&Math.abs(b.width-b.height)<1}),
                    frameFits:frames.every(f=>f.getBoundingClientRect().width<=Math.min(148,shop.clientWidth/2)),
                    buttons:[...bag.querySelectorAll("button")].every(b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44})&&cards.every(c=>c.querySelector('button').getBoundingClientRect().height>=44),
                    fits:document.documentElement.scrollWidth<=innerWidth+1&&
                         [...cards,...bag.children].every(c=>c.scrollWidth<=c.clientWidth+1),
                    rarity:getComputedStyle(frames[1]).borderTopColor,
                    firstEnabled:!first.querySelector('button').disabled,
                    secondDisabled:cards[1].querySelector('button').disabled};
            }""")
            assert result == {"shop":2,"bag":4,"cards":45,"cells":20,"sameRow":True,
                              "wraps":True,"square":True,"frameFits":True,"buttons":True,"fits":True,
                              "rarity":"rgb(50, 150, 93)","firstEnabled":True,"secondDisabled":True}, (width,lang,result)
            page.locator(".shop-buy").first.click()
            assert page.evaluate("purchases") == ["helmet_common"]
            page.locator(".inventory-bag .bag-tile").first.click()
            page.locator(".item-card [data-act=wear]").click()
            # The card leaves the page with its own "close" event, a moment after the tap.
            page.locator(".item-card").wait_for(state="detached",timeout=2000)
            assert page.evaluate("equips") == [["fixture-4", "equip"]]
            shop_header.click()
            bag_header.click()
            assert page.evaluate(states)==[["inventory",False],["backpack",False],["shop",False]]
        context.close()
    print("PASS closed-alpha independent disclosures, snapshot redraw, shop 2-column, backpack 4-column: 5 widths × 3 languages, square frames, no overflow, action callbacks")


if __name__ == "__main__":
    with sync_playwright() as pw:
        executable = environ.get("CLAN_EMPIRE_BROWSER") or which("google-chrome") or which("chromium")
        if not executable:
            raise RuntimeError("No installed Chromium/Chrome executable")
        browser = pw.chromium.launch(executable_path=executable)
        try:
            check_closed_alpha_layout(browser)
            check_preview(browser)
            check_view(browser)
            check_alpha(browser)
            check_alpha(browser, atomic=True)
            check_alpha(browser, atomic=2)
            for width in [320, 390, 430]:
                for locks in [True, False]:
                    exercise(browser, width, locks)
        finally:
            browser.close()
