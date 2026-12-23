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
 const shop=doors.find(d=>d.index===4);collapseBuilding(shop);
 if(!shop.ruin) throw Error('shop');
 Object.assign(game,{stamina:77,awake:970,digest:11});
 save();
}""")
page.reload()
page.click('#start')
page.wait_for_function('!!game && !panel.open')
print(ev("""()=>{
 if(ruins.length!==1||game.awake<970||game.digest<8||game.stamina<77)throw Error('resume');
 return 'new damage + fatigue persist';
}"""),flush=True)
page.add_init_script("""(()=>{
const key=Object.keys(localStorage).find(k=>k.endsWith('costa-vera-v1'));
const data=JSON.parse(localStorage.getItem(key));
for(const f of ['cityRestored','awake','stamina','windDown','digest'])delete data[f];
data.fleetSize-=2;
data.ruins.push({id:0,height:1,since:20});
localStorage.setItem(key,JSON.stringify(data));
})()""")
page.reload()
page.click('#start')
page.wait_for_function('!!game && !panel.open')
print(ev("""()=>{
 if(ruins.length || game.ruins.length || !game.cityRestored || game.stamina!==100 || !Number.isFinite(game.awake) || !(game.energy>0))throw Error('migration');
 const shop=doors.find(d=>d.index===4);
 collapseBuilding(shop,1.5);
 advanceTime(21*1440-1);updateRuins(.1);
 if(!shop.ruin)throw Error('too early');
 advanceTime(2);updateRuins(.1);
 if(shop.ruin)throw Error('too late');
 return 'legacy game, city reset, timed repair OK';
}"""))
assert not errors,errors
b.close()
p.stop()
