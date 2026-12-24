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
  for(const s of pets)game.family.pets[s.id]={food:100,fun:0,clean:0,accidents:2,waiting:119};
  enterRoom(doors.findIndex(d=>d.index===game.home));
  game.cash=100;save()
}""")
print(ev("""()=>{
 cityActions();const accessible=content.innerText.includes('Ménage');dismiss();
 familyMenu();
 const buttons=[...content.querySelectorAll('button')].filter(b=>b.textContent.includes('Nettoyer le sol'));
 buttons[0].click();
 return [accessible,buttons.length,game.family.pets.chat.accidents,game.family.pets.chien.accidents,game.family.pets.chat.waiting];
}"""))
assert not errors,errors
b.close()
p.stop()
