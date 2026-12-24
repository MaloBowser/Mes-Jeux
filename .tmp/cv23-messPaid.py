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
ev("""()=>{
  for(const s of pets)game.family.pets[s.id]={food:100,fun:100,clean:100,accidents:2,waiting:0};
  enterRoom(doors.findIndex(d=>d.index===game.home));
  game.cash=100;save()
}""")
def resume():
    page.reload()
    page.click('#start')
    page.wait_for_function('!!game && !panel.open')
def btn(text):
    return page.locator('#content button').filter(has_text=text).first

resume()
print(ev('[!!atHome(),dirtCount(),game.cash,game.inside]'),flush=True)
assert ev('dirtCount()===4 && game.cash===100')
ev('cityActions()')
btn("Ménage").tap()
shot("messMenu")
btn("Appeler la femme").tap()
print(ev('[game.family.cleaning,game.cash,dirtCount()]'),flush=True)
assert ev('game.cash===85 && dirtCount()===4')
resume()
print(ev('[game.family.cleaning,game.cash,dirtCount(),!!atHome()]'),flush=True)
assert ev('game.cash===85 && !!game.family.cleaning')
print(ev("""()=>{
 if(!atHome())enterRoom(doors.findIndex(d=>d.index===game.home));
 cleaningMenu();const status=content.innerText; dismiss();
 advanceTime(3.3-game.family.cleaning.time);animateFamily(0);
 return [status, cleaner.parent===household,cleaner.position,dirtCount(),game.cash];
}"""),flush=True)
shot("messVisit")
assert ev("""()=>{
 advanceTime(5.1-game.family.cleaning.time);animateFamily(1);
 return game.cash===85 && dirtCount()===3 && household.children.filter(m=>m.userData.dirt).length===3
}""")
assert ev("""()=>{
 advanceTime(30);animateFamily(2);save();
 return !dirtCount() && !game.family.cleaning && !cleaner.parent && game.cash===85 && !nearDirt();
}""")
resume()
assert ev('game.cash===85 && !game.family.cleaning && !dirtCount()')
print('paid and saved OK',flush=True)
assert not errors,errors
b.close()
p.stop()
