import sys
from pathlib import Path
sys.path.insert(0,'.tmp/malo-visual-tools')
from playwright.sync_api import sync_playwright
p=sync_playwright().start()
b=p.chromium.launch(channel='msedge',headless=True)
page=b.new_page(viewport={'width':1120,'height':680})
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
page.keyboard.press('g')
assert page.is_visible('.rideRow')
page.locator('.rideRow').first.get_by_text("Rejoindre").click()
assert ev("game.driving && game.ride===0")
ev("()=>{game.minutes=12*60;Object.assign(game.car,{x:96,z:70,angle:.1});yaw=game.car.angle;pitch=.23;speed=0;}")
shot('midday')
ev('()=>{game.minutes=16*60+50}')
shot('sunset')
ev('()=>{game.minutes=22*60}')
shot('lights')
ev("()=>{game.stamina=16;game.awake=1040;game.digest=14;game.windDown=true;save()}")
page.reload()
page.click('#start')
page.wait_for_function('!!game && !panel.open')
print(ev("""()=>{
 if(!game.driving || game.awake<1040 || game.digest<10 || game.stamina<16 || game.stamina>80) throw Error('resume '+JSON.stringify([game.awake,game.stamina,game.digest]));
 let data=readSave();for(let key of ['awake','digest','windDown','stamina']) delete data[key];localStorage.setItem(saveKey,JSON.stringify(data));return 'resume OK';
}"""))
ev("()=>{delete game.awake;delete game.stamina;delete game.digest;delete game.windDown;}")
page.reload()
page.click('#start')
page.wait_for_function('!!game && !panel.open')
print(ev("()=>[game.awake,game.stamina,game.digest,game.energy]"))
assert ev("game.stamina===100 && game.digest===0 && Number.isFinite(game.awake) && Number.isFinite(game.energy)")

assert not errors,errors
b.close()
p.stop()
