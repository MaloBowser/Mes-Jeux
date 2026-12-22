"use strict";

const stations=[],lots=[],compounds=[],guards=[];
const arsenal=[
  {name:"Lanceur Ion",price:1450,delay:.72,color:"#65ffff"},
  {name:"Nova Pulse",price:2800,delay:.35,color:"#ff8bea"}
];
const isShop=d=>shopKinds.includes(d.type) || d.type==="Garage" || d.type==="Armurerie";
const clockMinutes=()=>game.day*1440+game.minutes;

function streetServices(root){
  for(const x of [-192,0,192]){
    for(const z of [-192,64,192]){
      const site=group(root,x,0,z);
      if(z===64 || x===0){
        stations.push({name:"Station-service",x,z});
        for(const s of [-1,1]){
          box(site,"#be3628",s*4,1,0,1.15,2,.97);
          box(site,"#f4f3e8",s*4,1.65,0,1.18,1,1);
          box(site,"#203139",s*4,1.7,.51,.89,.45,.04);
          box(site,"#8a949a",s*4,3.54,0,.32,3.5,.32);
          solid(x+s*4,z,1.15,1,4.7);
        }
        box(site,"#ca4428",0,5.32,0,12.6,.6,6);
        box(site,lights,0,4.99,0,11,.05,5);
        sign(site,{name:"Costa Fuel",color:"#c53b23"});
        site.children.at(-1).position.set(0,5.4,3.12);
      } else {
        for(const s of [-1,1]){
          const spot={x:x+s*2.35,z,name:"Parking "+(lots.length+1)};
          spot.sign=box(site,"#237ab7",s*2.35,1.65,-4,1.1,1.1,.16);
          box(site,metal,s*2.35,.76,-4,.09,1.5,.09);
          box(site,"#e9edf0",s*2.35,.114,-3.45,4.5,.025,.11);
          lots.push(spot);
        }
        for(const dx of [-4.7,0,4.7]) box(site,"#fff9e6",dx,.114,0,.11,.025,7);
      }
    }
  }
  for(const s of [-1,1]) perimeter(s*333,-144,29,120);
  for(const temple of places.filter(p=>p.type==="Temple")){
    perimeter(temple.x,temple.z-7,11,11);
    const g=group(root,temple.x,0,temple.z-7);
    g.userData.door=doors.find(d=>places[d.index]===temple);
    for(const dx of [-6,-4,4,6]){
      part(g,tire,"#f2dfc4",dx,2,7.86,.34,4,.34);
    }
    const crown=part(g,new T.ConeGeometry(1,1,4),"#a34e32",0,6,0,12.8,3.4,12.8);
    crown.rotation.y=pi/4;
    box(g,"#f0b858",0,4.4,0,17,.32,17);
  }
  for(const r of rides) if(r.model===tank) perimeter(r.x,r.z,8,8);
  buildFences();
}
const panels=[];
let fenceMesh;
function perimeter(x,z,w,d){
  const site={x,z,w,d,sections:[]};
  compounds.push(site);
  for(const alongX of [true,false]){
    const length=alongX?w:d;
    const count=Math.max(3,Math.round(length/3.5));
    const width=length*2/count;
    for(const sign of [-1,1]){
      for(let j=0;j<count;j++){
        const offset=(j+.5)*width-length;
        const section={x:x+(alongX?offset:sign*w),z:z+(alongX?sign*d:offset),alongX,width,id:panels.length};
        panels.push(section);
        site.sections.push(section);
      }
    }
  }
}
function buildFences(){
  const wire=texture(256,(c,n)=>{
    c.strokeStyle="#697781";c.lineWidth=2;
    for(let i=-n;i<=n*2;i+=20){
      c.beginPath();c.moveTo(i,0);c.lineTo(i+120,n);c.stroke();
      c.beginPath();c.moveTo(i,0);c.lineTo(i-120,n);c.stroke();
    }
    c.fillStyle="#283842";
    for(const x of [0,84,168,252]) c.fillRect(x,0,4,n);
    for(const y of [0,244]) c.fillRect(0,y,n,12);
    c.fillStyle="#ffb745";c.fillRect(109,86,38,53);
    c.fillStyle="#2e3942";c.fillRect(124,94,8,24);c.fillRect(124,123,8,8);
  });
  const mat=new T.MeshStandardMaterial({map:wire,alphaTest:.3,side:T.DoubleSide});
  fenceMesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,panels.length);
  const piece=new T.Object3D();
  for(const p of panels){
    piece.position.set(p.x,1.3,p.z);
    piece.rotation.y=p.alongX?0:pi/2;
    piece.scale.set(p.width,2.6,1);
    piece.updateMatrix();
    fenceMesh.setMatrixAt(p.id,piece.matrix);
  }
  scene.add(fenceMesh);
}
function removePanel(id){
  panels[id].open=true;
  fenceMesh.setMatrixAt(id,new T.Matrix4().makeScale(0,0,0));
  fenceMesh.instanceMatrix.needsUpdate=true;
}
function closestPanel(sections,p){
  return sections.reduce((a,b)=>distance(a,p)<distance(b,p)?a:b);
}
function breakFence(section){
  if(section.open) return;
  game.breaches.push(section.id);
  removePanel(section.id);
  impact({x:section.x,y:.6,z:section.z},"#ffc647");
}

function addGuard(x,z,ride=-1){
  const mesh=person(2,ride<0?"#647052":"#41536c",true);
  if(ride<0) oval(mesh,"#586048",0,1.81,0,.17,.12,.19);
  mesh.position.set(x,.1,z);
  mesh.rotation.y=pi;
  guards.push({x,z,mesh,ride,down:0});
}
function initLife(){
  game.baskets ??=0;
  game.drinks ??=0;
  game.meals ??=0;
  game.pantry ??=0;
  game.wrappers ??=0;
  game.looted ??={};
  game.access ??=[];
  game.brokenBins ??=[];
  for(const id of game.brokenBins) if(bins[id]) flattenBin(bins[id]);
  game.breaches ??=[];
  for(const id of game.breaches) if(panels[id]) removePanel(id);
  game.raids ??={};
  game.parcels ??={};
  for(const r of rides) r.pos.fuel ??=100;
  if(game.driving && game.ride && game.ride<rides.length && !game.access.includes(game.ride)) game.access.push(game.ride);
  for(const c of compounds) addGuard(c.x-3,c.z+c.d-2);
  rides.forEach((r,i)=>{
    if(!i) return;
    if(r.model===boat) addGuard(Math.sign(r.x)*302.5,r.z,i);
    else addGuard(r.x+3.45,r.z,i);
  });
  game.cars ??=game.seized?[game.seized]:[];
  delete game.seized;
  for(const v of game.cars) assignCar(v);
}
function insideSite(c,x,z){
  return Math.abs(x-c.x)<c.w && Math.abs(z-c.z)<c.d;
}
function fenceCrossing(p,x,z){
  return compounds.some(c=>{
    if(insideSite(c,p.x,p.z)===insideSite(c,x,z)) return false;
    return !closestPanel(c.sections,{x:(p.x+x)/2,z:(p.z+z)/2}).open;
  });
}
function passFence(from,x,z){
  if(!fenceCrossing(from,x,z)) return true;
  if(player.position.y<1.6) return false;
  vertical=0;
  player.position.y=roadHeight(x,z)+.1;
  const site=compounds.findIndex(c=>insideSite(c,x,z));
  if(site>=0 && !guards[site].down && game.pass!==game.day) alarm("Intrusion en zone surveillée");
  return true;
}
function nearFence(){
  return compounds.some(c=>Math.abs(Math.max(Math.abs(game.x-c.x)-c.w,Math.abs(game.z-c.z)-c.d))<1.6);
}
function alarm(text){
  game.heat=1;game.escape=0;
  dispatch();
  notify(text+" · Police en route");
}
let driverOnFoot,driverTime=0,driverDown=0;
function updateGuards(dt){
  if(driverTime>0){
    driverTime-=dt;
    const p=driverOnFoot.position;
    const x=p.x-Math.sin(driverOnFoot.rotation.y)*dt*3.5;
    const z=p.z-Math.cos(driverOnFoot.rotation.y)*dt*3.5;
    driverDown=Math.max(0,driverDown-dt);
    driverOnFoot.rotation.x=-1.42*Math.min(1,driverDown*3);
    const moving=!driverDown && !blocked(x,z,.35);
    if(moving){p.x=x;p.z=z}
    stride(driverOnFoot,driverTime*10,moving ? .85:0);
    driverOnFoot.visible=driverTime>0;
  }
  for(const g of guards){
    const active=g.ride<0 || !game.access.includes(g.ride);
    g.mesh.visible=active && distance(g,pos())<65 && !room;
    if(!active) continue;
    g.down=Math.max(0,g.down-dt);
    g.mesh.rotation.x=-Math.min(1,g.down*3)*1.48;
    g.mesh.position.y=g.down ? .23 : .1;
    if(g.mesh.visible && !g.down){
      const angle=Math.atan2(g.x-pos().x,g.z-pos().z);
      g.mesh.rotation.y=distance(g,pos())<12?angle:pi;
    }
  }
}
function guardHit(g){
  g.down=12;
  alarm(rides[g.ride]?.model===plane?"Policier de piste étourdi":"Garde temporairement étourdi");
}
function queueStart(){
  if(!isShop(room.door)) return;
  const cache=interiors.get(room.door.type);
  room.line=cache.line ??=[];
  game.inside.wait ??=5;
  for(let i=room.line.length;i<2;i++){
    const shopper=person(i,["#4682ae","#bf6844"][i]);
    room.interior.add(shopper);
    room.line.push(shopper);
  }
  queueStep(0);
}
function queueStep(dt){
  if(!room.line) return;
  const p=game.inside;
  p.wait=Math.max(0,p.wait-dt);
  room.line.forEach((npc,i)=>{
    const progress=(5-p.wait)/2.5;
    const leave=clamp(progress-i,0,1);
    npc.position.set(-4.2*leave,.02,-2.36+1.43*Math.max(0,i-progress));
    npc.rotation.y=leave>0?pi/2:0;
    npc.visible=leave<1;
    stride(npc,progress*12,leave>0 ? .52 : 0);
  });
}
function theftOption(d){
  const empty=game.raids[game.inside.id]===game.day;
  action("Voler un article",()=>shopMenu(d,true),empty?"Déjà volé aujourd’hui":"Choisir un objet · Alerte la police").disabled=empty;
}
function raid(label,take){
  if(!room || game.raids[game.inside.id]===game.day) return;
  const shop=isShop(room.door);
  game.raids[game.inside.id]=game.day;
  if(take) take();
  else {
    const amount=shop?320:160;
    game.cash+=amount;
    if(shop) game.baskets++;
    label="+"+amount+" €"+(shop?" et un panier":"");
  }
  dismiss();
  exitRoom();
  alarm("Vol · "+label);
  save();
}

function serviceMenu(){
  const v=transport();
  menu("Carburant","<p>"+currentVehicle().name+" · Réservoir à "+Math.ceil(v.fuel)+" % · "+game.cash+" €</p>");
  const refill=(units,delivery)=>{
    const cost=Math.ceil(units*.95)+(delivery?35:0);
    action((delivery?"Dépannage":"Plein")+" · "+cost+" €",()=>{
      game.cash-=cost;
      v.fuel=Math.min(100,v.fuel+units);
      dismiss();save();notify("Réservoir à "+Math.ceil(v.fuel)+" %");
    }).disabled=game.cash<cost || !units;
  };
  if(Math.abs(speed)>2 || v.y>0) content.insertAdjacentHTML("beforeend","<p>Arrête-toi pour faire le plein.</p>");
  else if(nearPump()) refill(100-v.fuel,false);
  else refill(Math.min(25,100-v.fuel),true);
  if(v.fuel<=0 && game.cash<60) action("Réserve de secours · 5 %",()=>{
    advanceTime(90);v.fuel=5;dismiss();save();
  },"Attente de 90 minutes en jeu");
  for(const station of [...stations].sort((a,b)=>distance(pos(),a)-distance(pos(),b))){
    action("Pompe · "+Math.round(distance(pos(),station))+" m",()=>{route=station;dismiss()});
  }
}
function nearPump(){
  return stations.some(p=>distance(transport(),p)<6) || (currentVehicle().model===plane && !transport().y && Math.abs(transport().x)>304 && airport(transport().x,transport().z)) ||
    (currentVehicle().model===boat && Math.abs(transport().x)<314 && Math.abs(transport().z)<290);
}
function reserved(i){
  return game.parcels[i]>clockMinutes();
}
function parkingMenu(){
  menu("Places de parking","<p>Réserve une place pour quatre heures en jeu. Solde de "+game.cash+" €.</p>");
  const here=game.driving?parkingSpot():-1;
  const ordered=lots.map((spot,i)=>({spot,i})).sort((a,b)=>Number(b.i===here)-Number(a.i===here));
  ordered.forEach(({spot,i})=>{
    const free=!reserved(i);
    action((i===here?"Ici · ":"")+spot.name+" · "+Math.round(distance(pos(),spot))+" m",()=>{
      if(free){
        game.cash-=12;
        game.parcels[i]=clockMinutes()+240;
        save();
      }
      route=spot;dismiss();notify("Place réservée · GPS activé");
    },free?"Réserver · 12 €":"GPS · Encore "+Math.ceil(game.parcels[i]-clockMinutes())+" min").disabled=free && game.cash<12;
  });
}
function parkingSpot(){
  return lots.findIndex(p=>distance(p,transport())<2.25);
}
function nearDriver(id){
  let nearest=null,range=4.5;
  const preferred=id>=0 && !watchingGuard(id);
  for(const a of traffic){
    if(a.damage || a.taken || (preferred && !(a.forced>0))) continue;
    const d=distance(game,a.mesh.position);
    if(d<range){nearest=a;range=d}
  }
  return nearest;
}
function assignCar(v){
  const a=traffic[v.source];
  a.taken=true;
  rides.push({name:"Voiture n° "+(v.source+1),letter:"V",mesh:a.mesh,pos:v,view:8,height:1.17,radius:1.9});
}
function hasKeys(id){
  return id===0 || rides[id].pos.source!=null || game.access.includes(id);
}
function watchingGuard(id){
  if(hasKeys(id)) return null;
  const r=rides[id],range=r.model===boat?8:5;
  return guards.find(g=>g.ride===id && !g.down && distance(g,r.pos)<range);
}
function boardRide(id){
  const guard=watchingGuard(id);
  if(guard) return previewRide(id);
  const r=rides[id];
  const first=!hasKeys(id);
  if(first) game.access.push(id);
  switchVehicle(id);
  if(!first) return;
  if(r.model===tank){
    const depot=compounds.find(c=>insideSite(c,r.pos.x,r.pos.z));
    if(depot) breakFence(closestPanel(depot.sections,{x:r.pos.x+1,z:r.pos.z+depot.d}));
  }
  if(guards.some(g=>g.ride===id && g.down)) alarm("Véhicule volé");
  save();
}
function previewRide(id,driver=null){
  const r=driver?{name:"Voiture occupée",view:8,height:1.17,mesh:driver.mesh}:rides[id];
  const v=driver?{fuel:65}:r.pos;
  menu(r.name,'<canvas id="preview"></canvas><p>Réservoir '+Math.ceil(v.fuel)+' % · '+game.cash+' €</p>');
  const canvas=$("preview");
  canvas.width=640;canvas.height=270;
  const previewScene=new T.Scene();
  previewScene.background=new T.Color("#223649");
  const eye=new T.PerspectiveCamera(36,640/270,.1,80);
  eye.position.set(-.56*r.view,.32*r.view,-.56*r.view);
  eye.lookAt(0,r.height*.65,0);
  const lamp=new T.DirectionalLight(0xffdfbd,2.5);
  lamp.position.copy(eye.position);
  previewScene.add(lamp,new T.HemisphereLight(0xc9f0ff,0xd7d1ca,1.8));
  const mesh=r.mesh;
  const old=mesh.position.clone(),rotation=mesh.rotation.clone();
  previewScene.add(mesh);
  mesh.position.set(0,0,0);mesh.rotation.set(0,0,0);mesh.visible=true;
  const source=renderer.domElement;
  const w=Math.min(source.width,source.height*640/270),h=w*270/640;
  eye.aspect=source.width/source.height;
  eye.fov=2*Math.atan(Math.tan(pi/10)*source.height/h)*180/pi;
  eye.updateProjectionMatrix();
  renderer.render(previewScene,eye);
  canvas.getContext("2d").drawImage(source,(source.width-w)/2,(source.height-h)/2,w,h,0,0,640,270);
  scene.add(mesh);mesh.position.copy(old);mesh.rotation.copy(rotation);
  if(driver){
    action("Expulser le conducteur et monter",()=>{
      const p=mesh.position;
      driverOnFoot ??=person(1,"#eeb571");
      driverTime=6;
      driverDown=0;
      driverOnFoot.rotation.x=0;
      driverOnFoot.visible=true;
      driverOnFoot.rotation.y=mesh.rotation.y+pi/2;
      driverOnFoot.position.set(p.x-1.6*Math.cos(mesh.rotation.y),.1,p.z+1.6*Math.sin(mesh.rotation.y));
      const car={x:p.x,z:p.z,angle:mesh.rotation.y,fuel:v.fuel,source:traffic.indexOf(driver)};
      game.cars.push(car);
      assignCar(car);
      dismiss();
      switchVehicle(rides.length-1);
      alarm("Le conducteur signale le vol");
      save();
    },driver.forced>0?"Le conducteur appellera la police":"Utilise "+(touchMode?"Frapper":"R")+" devant la voiture à l’arrêt").disabled=!(driver.forced>0);
    return;
  }
  const owner=r.model===plane?"Policier de piste":"Garde";
  action("Retour",dismiss,owner+" en surveillance · Accès bloqué");

}

