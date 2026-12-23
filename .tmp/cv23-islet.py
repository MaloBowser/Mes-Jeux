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
print(ev("""()=>{
 const p=islands[0];game.houses[p.name]=true;setHouse(p,true);
 const doorsToTest=garages.filter(d=>!d.vacant);
 if(doorsToTest.length!==4)throw Error('garages '+doorsToTest.length);
 for(const d of doorsToTest){
   collapseBuilding(d);startFire(doors.indexOf(d));
   if(d.ruin||fires.length||d.wall.height!==d.height) throw Error('protected '+d.name);
   Object.assign(game,{driving:true,ride:3});
   const v=transport();Object.assign(v,{x:d.x,z:d.wall.z+13,y:2,angle:0,buildingsDestroyed:1,fallSpeed:0});
   speed=18;drive(.016,0,0);
   if(d.ruin || v.buildingsDestroyed!==1 || speed!==0) throw Error('impact '+d.name+' '+speed);
 }
 Object.assign(game,{x:p.x+4.3,z:p.z+9,driving:false});
 if(!atGarage()) throw Error('access');
 enterGarage();if(!room.garage || room.door!==p.door)throw Error('garage');
 homeGarage();
 return content.innerText;
}"""),flush=True)
page.get_by_text('Tunnel secret',exact=False).first.click()
shot('tunnel')
page.wait_for_function('!tunnelTrip')
print(ev("""()=>{
 if(room||distance(game,places[game.home])>20) throw Error('city');
 Object.assign(game.car,{x:garagePoint().x,z:garagePoint().z+2,angle:0});
 reachVehicle(0);if(!atGarage())throw Error('car garage');
 homeGarage();
 return content.innerText;
}"""),flush=True)
page.get_by_text('Tunnel secret',exact=False).first.click()
page.wait_for_function('!tunnelTrip')
shot('corail')
print(ev("""()=>{
 const p=islands[0];
 if(distance(pos(),p)>20 || !game.driving || game.ride!==0) throw Error('car');
 storeRide(0);reachVehicle(0);
 if(!game.driving || distance(pos(),p)>20 || transport().stored)throw Error('retrieve');
 for(const port of ports){
  const id=rides.findIndex(r=>r.port===port);reachVehicle(id);
  if(game.driving || hasKeys(id) || !watchingGuard(id) || nearestRide()!==id)throw Error('port '+port.name+' '+game.x+' '+game.z);
  guardHit(watchingGuard(id));boardRide(id);
  if(!game.driving||currentVehicle().port!==port||!game.heat)throw Error('board');
  endChase(false);drive(.1,1,0);if(speed<=0)throw Error('stuck');
  speed=0;
 }
 return 'garage, tunnel, protected houses, yachts OK';
}"""),flush=True)
shot('yacht')
ev('()=>{reachVehicle(rides.findIndex(r=>r.port===ports[0]))}')
shot('solstice')
assert not errors,errors
b.close()
p.stop()
