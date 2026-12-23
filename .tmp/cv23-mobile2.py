import sys
from pathlib import Path
sys.path.insert(0,'.tmp/malo-visual-tools')
from playwright.sync_api import sync_playwright
p=sync_playwright().start()
b=p.chromium.launch(channel='msedge',headless=True)
page=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
page.set_default_timeout(50000)
errors=[]
page.on('pageerror',lambda e: (errors.append(str(e)),print(e.stack,flush=True)))
page.on('console',lambda msg: print(msg.type,msg.text[:420],flush=True) if msg.type in ['error','warning'] else None)
page.goto((Path.cwd()/'web/costa-vera/index.html').as_uri())
ev=page.evaluate
def shot(name):
    page.wait_for_timeout(500)
    page.screenshot(path='.tmp/cv23-'+name+'.jpg',quality=84,timeout=50000)
def start():
    assert not errors,errors
    page.click('#start')
    page.click('#content .primary')
    page.click('#content .primary')
    page.wait_for_timeout(700)
    assert ev('!!game && !panel.open'),errors
start()
ev('()=>{game.stamina=18;game.windDown=true;game.minutes=12*60;reachVehicle(0)}')
shot('tactile')
page.set_viewport_size({'width':390,'height':844})
shot('vertical2')
page.tap('#fleetKey')
shot('choices2')
page.locator('.rideRow').filter(has_text='Camion plateau').get_by_text('Rejoindre').tap()
assert ev("game.driving && currentVehicle().name==='Camion plateau'")
ev("()=>{game.stamina=11;game.digest=12;game.awake=1030;save()}")
page.reload()
print(ev("Array.from(document.querySelectorAll('button'),x=>x.id).slice(0,14)"))
assert not errors,errors
b.close()
p.stop()
