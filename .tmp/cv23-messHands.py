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

print(ev("""()=>{
 game.cash=14;
 game.inside.x=-1.22;game.inside.z=3;
 const h=roomHint();roomUse();return [h,content.innerText]
}"""),flush=True)
assert btn("Appeler la femme").is_disabled()
btn("Nettoyer moi-même").click()
assert ev("!nearDirt() && !dirtCount() && game.cash===14")
assert ev("""()=>{
 for(const p of Object.values(game.family.pets))p.clean=p.fun=0;
 advanceTime(240);
 return dirtCount()===4 && game.family.pets.chat.pile===2 && game.family.pets.chien.pile===2
}""")
shot("messPiles")
ev('familyMenu()')
btn("Ménage").click()
btn("Nettoyer moi-même").click()
assert ev("game.cash===14 && !dirtCount() && !household.children.some(m=>m.userData.dirt) && game.family.pets.chat.waiting<10")
resume()
assert ev('game.cash===14 && !dirtCount()')
print('manual, no money, piles and saved OK',flush=True)
ev("""()=>{
 if(room)exitRoom();game.cash=15;advanceTime(130);cityActions();
}""")
btn('Ménage').click()
assert btn('Nettoyer moi-même').is_disabled()
btn('Appeler la femme').click()
assert ev('!!game.family.cleaning && game.cash===0 && dirtCount()===2')
assert ev('()=>{rest(8,true);return !dirtCount() && game.cash===0 && !game.family.cleaning}')
print('away and rest OK',flush=True)
assert not errors,errors
b.close()
p.stop()
