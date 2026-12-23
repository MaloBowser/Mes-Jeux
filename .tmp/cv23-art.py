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
shot('newspawn')
print(ev("""()=>{
 Object.assign(game,{x:34,z:63,angle:-.05});yaw=game.angle;pitch=.21;
 return [renderer.info.render,renderer.shadowMap.enabled,game.energy]
}"""),flush=True)
shot('newcity')
ev("""()=>{
 switchVehicle(0);
 Object.assign(game.car,{x:96,z:70,angle:.1});yaw=game.car.angle;pitch=.23;speed=0;
}""")
shot('newcar')
ev('()=>{game.minutes=22*60;}')
shot('newnight')
ev('()=>{game.minutes=910;game.driving=false;enterRoom(doors.findIndex(d=>d.index===0));}')
shot('newinside')
assert not errors,errors
b.close()
p.stop()
