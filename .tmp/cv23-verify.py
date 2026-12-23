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
page.tap('#fleetKey')
shot('verified')
page.locator('.rideRow').filter(has_text='Camion plateau').get_by_text('Rejoindre').tap()
print(ev("""()=>{
 if(!game.driving || currentVehicle().name!=='Camion plateau') throw Error('unlocked');
 const results=[];
 for(let id=1;id<=8;id++){
   if(!game.driving)Object.assign(game,{x:10,z:10});
   reachVehicle(id);
   if(game.driving || blocked(game.x,game.z,.35) || compounds.some(c=>insideSite(c,game.x,game.z)) || hasKeys(id))throw Error('arrival '+id+' '+game.x+' '+game.z);
   results.push([id,game.x,game.z,Math.round(distance(game,rides[id].pos))]);
 }
 reachVehicle(0);if(!game.driving || game.ride!==0)throw Error('car');
 storeRide(0);reachVehicle(0);if(!game.driving || transport().stored)throw Error('stored');
 speed=22;reachVehicle(10);if(game.ride!==0)throw Error('moving');speed=0;
 alarm("test");reachVehicle(10);if(game.ride!==0)throw Error('heat');endChase(false);
 game.driving=false;
 const shop=doors.find(d=>d.index===4);enterRoom(doors.indexOf(shop));
 game.inside.cart.push(0);reachVehicle(10);if(!room || !game.inside.cart.length)throw Error('cart');
 game.inside.cart=[];reachVehicle(10);if(room||!game.driving||game.ride!==10)throw Error('room');
 return results;
}"""),flush=True)
print(ev("""()=>{
 game.driving=false;Object.assign(game,{x:32,z:140,angle:0,energy:80,food:90,stamina:100,awake:0,digest:0});held.add('shift');
 for(let i=0;i<870;i++)walk(1/60,1,0);
 held.clear();if(!game.windDown || game.stamina>=5)throw Error('sprint '+game.stamina);
 for(let i=0;i<400;i++)walk(1/60,0,0);
 if(game.windDown || game.stamina<60)throw Error('breathe');
 game.energy=80;advanceTime(60);const normal=game.energy;
 Object.assign(game,{energy:80,food:0,awake:1200});advanceTime(60);
 if(game.energy>=normal)throw Error('hunger');
 const before=game.energy;eat(100,16);if(game.energy!==before)throw Error('instant');advanceTime(60);if(game.energy<=before)throw Error('digest');
 enterRoom(doors.findIndex(d=>d.index===game.home));
 Object.assign(game.inside,{x:-1.6,z:-1});
 for(const hours of [1,4,8]){
    const t=clockMinutes();game.energy=20;game.digest=0;interact();content.querySelectorAll('.option')[[1,4,8].indexOf(hours)].click();
    if(clockMinutes()-t!==hours*60 || game.energy!==(hours===8?100:20+hours*13))throw Error('sleep '+hours);
 }
 game.energy=0;for(let i=0;i<125;i++)step(1/60,0);
 if(room.door.type!=='Hôpital' || game.energy<99 || game.windDown)throw Error('hospital');
 return 'sprint, recovery, food, long day, naps, hospital OK';
}"""),flush=True)
ev('()=>{exitRoom();game.stamina=18;game.windDown=true;game.minutes=12*60;reachVehicle(0)}')
shot('mobile')
page.set_viewport_size({'width':390,'height':844})
shot('vertical')
page.tap('#fleetKey')
shot('choices')
print(ev("""()=>{
 dismiss();game.energy=30;game.digest=9;rest(1);
 if(game.energy!==52)throw Error('meal+nap');
 game.driving=false;
 game.x=32;game.z=140;vertical=0;game.stamina=100;jump();if(game.stamina!==91) throw Error('jump');
 return 'meal+nap and jump ok';
}"""))
assert not errors,errors
b.close()
p.stop()
