"use strict";

const runwayX=340;
const planeImpactLimit=5;
const bridgeStart=edge-8;
const airport=(x,z,r=0)=>Math.abs(x)<364-r && z>-264+r && z<-24-r;
function onLand(x,z,r=0){
  return Math.max(Math.abs(x),Math.abs(z))<edge-r || airport(x,z,r) ||
    Math.abs(x-32)<9-r || Math.abs(z-32)<9-r ||
    islands.some(p=>Math.hypot(x-p.x,z-p.z)<p.radius-r);
}
function roadHeight(x,z){
  if(Math.abs(x-32)>9 && Math.abs(z-32)>9) return 0;
  const outside=Math.max(Math.abs(x),Math.abs(z))-bridgeStart;
  return clamp(outside/90,0,1)*7;
}

function transportLinks(root,facades,shops){
  for(const p of ports) marina(root,p);
  for(const s of [-1,1]){
    const x=s*runwayX;
    box(root,"#a4a295",330*s,-.62,-144,68,1.26,240);
    box(root,"#434752",x,.025,-144,24,.04,228);
    for(let i=0;i<22;i++){
      const z=-250+i*10;
      box(root,"#f9f8ee",x,.06,z,.38,.02,5);
      for(const side of [-1,1]) box(root,lights,x+side*11,.09,z,.27,.12,.27);
    }
    for(let i=-4;i<=4;i++) box(root,"#f5f2e7",x+i*2,.06,-46,1,.02,8);
    building(root,312*s,-144,places.find(p=>p.x===312*s),facades,shops);
    box(root,"#c9cbc7",313*s,9,-174,6,18,6);
    box(root,"#244455",313*s,18,-174,10,4,10);
    box(root,"#eee3de",313*s,20,-174,11,.5,11);
    solid(313*s,-174,10,10,20);
    for(const cross of [false,true]){
      const bridge=group(root,cross?32:0,0,cross?0:32);
      if(cross) bridge.rotation.y=-pi/2;
      for(let start=bridgeStart;start<worldSize/2+40;){
        const length=start<800?10:100;
        const y0=roadHeight(start,32),y1=roadHeight(start+length,32);
        const deck=group(bridge,s*(start+length/2),(y0+y1)/2,0);
        deck.rotation.z=s*Math.atan2(y1-y0,length);
        box(deck,"#444852",0,-.27,0,length+.06,.54,18);
        box(deck,"#f4c450",0,.016,0,length-4,.02,.15);
        start+=length;
        for(const side of [-1,1]){
          box(deck,"#c0c6c7",0,.41,side*8.9,length+.1,.82,.22);
          box(deck,lights,0,.92,side*8.9,.27,.15,.22);
        }
      }
    }
  }
}

function axle(g,x,y,z,r){
  part(g,tire,"#151923",x,y,z,r,.32,r).rotation.z=pi/2;
  part(g,tire,metal,x+Math.sign(x)*.17,y,z,r*.55,.04,r*.55).rotation.z=pi/2;
}
function truck(){
  const g=group(scene);
  box(g,"#2b3340",0,.68,0,2.4,.43,7.2);
  box(g,"#25829b",0,1.62,-2.36,2.44,2.21,2.3);
  box(g,windows,0,2.05,-2.54,2.46,.92,2.03);
  box(g,"#e86932",0,2.07,1.24,2.54,2.65,4.78);
  box(g,"#e3dfd8",0,2.05,3.65,2.46,2.48,.08);
  box(g,"#212937",0,1.08,-3.54,1.45,.63,.1);
  for(let i=0;i<4;i++) box(g,metal,0,.87+i*.14,-3.61,1.38,.038,.06);
  box(g,plate,0,.64,3.69,.55,.18,.04);
  box(g,"#313d48",0,2.1,3.71,.035,2.42,.06);
  for(const s of [-1,1]){
    box(g,metal,s*1.35,2.04,-3.3,.39,.07,.07);
    box(g,"#212937",s*1.5,2.13,-3.3,.2,.48,.16);
    box(g,windows,s*1.5,2.13,-3.2,.17,.42,.04);
    box(g,metal,s*1.19,.55,-1.62,.45,.12,1);
    for(const z of [-2.5,1.74,2.95]) axle(g,1.16*s,.54,z,.54);
    box(g,metal,s*.69,2.06,3.72,.05,2.33,.06);
    box(g,redLamp,s*.89,.64,3.64,.52,.18,.1);
    box(g,whiteLamp,s*.93,.91,-3.56,.39,.19,.09);
    for(let j=0;j<13;j++) box(g,"#ed8248",s*1.28,2.07,-.92+j*.36,.05,2.48,.1);
  }
  contactShadow(g,2.2,5);
  return g;
}
function tank(){
  const g=group(scene);
  const green="#58684e";
  box(g,green,0,1,0,3.18,.97,5.55);
  box(g,green,0,1.06,-2.52,3.12,.64,.97).rotation.x=-.48;
  part(g,tire,"#414e39",0,1.8,0,1.32,.81,1.5);
  part(g,tire,green,.48,2.28,.25,.5,.18,.5);
  part(g,tire,green,0,1.92,-2.42,.155,3.9,.155).rotation.x=pi/2;
  for(const s of [-1,1]){
    box(g,"#20231e",1.35*s,.56,0,.77,1.08,5.66);
    box(g,green,1.42*s,1.2,0,.89,.16,5.93);
    box(g,redLamp,1.4*s,1.21,2.99,.32,.12,.08);
    for(let i=0;i<5;i++) box(g,"#394836",.61*s,1.5,1.65+i*.19,.98,.08,.105);
    box(g,"#384534",s*1.26,1.69,.36,.41,.38,1.12);
    for(let j=-2;j<=2;j++) axle(g,1.62*s,.55,j*1.09,.49);
    for(let j=-10;j<=10;j++) box(g,"#373933",1.37*s,.08,j*.274,.88,.15,.14);
    box(g,whiteLamp,s*1.42,1.26,-2.98,.3,.16,.07);
  }
  contactShadow(g,2.8,4);
  return g;
}
function plane(){
  const g=group(scene);
  const white="#f6f5eb", blue="#176489";
  oval(g,white,0,1.49,0,1.04,1.11,6.1);
  oval(g,windows,0,1.83,-3.74,.94,.71,1.72);
  oval(g,blue,0,1.22,0,1.05,.48,5.85);
  box(g,blue,0,2.85,4.8,.18,2.98,1.65).rotation.x=.47;
  for(const s of [-1,1]){
    const wing=group(g,s*3.93,1.19,.47);
    wing.rotation.y=-s*.32;
    box(wing,white,0,0,0,6.85,.21,1.99);
    box(wing,s===1?redLamp:lights,3.37*s,.22,0,.17,.62,1.64);
    box(g,blue,1.41*s,2.34,4.93,3.16,.13,1.24).rotation.y=-s*.36;
    oval(g,blue,1.89*s,1.36,2.19,.58,.61,1.78);
    part(g,tire,metal,1.89*s,1.36,3.66,.47,.21,.47).rotation.x=pi/2;
    box(wing,blue,s*2.7,.115,0,.46,.025,1.98);
    box(wing,metal,0,0,-.988,6.8,.12,.06);
    box(g,whiteLamp,s*1.63,1.23,-1.29,.34,.15,.13);
    part(g,tire,"#242b32",1.89*s,1.36,3.79,.4,.31,.4).rotation.x=pi/2;
    for(let j=-2;j<=2;j++) oval(g,windows,.984*s,1.77,j*.68,.071,.18,.21);
    axle(g,1.22*s,.32,.7,.32);
    box(g,metal,s*1.22,.75,.7,.1,.79,.12);
  }
  axle(g,0,.32,-3.65,.32);
  return g;
}
const ports=[
  {name:"Marina Sol",x:302.5,z:240,yacht:"Yacht Solstice",color:"#16365a"},
  {name:"Port des Docks",x:-302.5,z:140,yacht:"Catamaran Mistral",color:"#18898f",twin:true}
];
function marina(root,p){
  const g=group(root,p.x,0,p.z),s=Math.sign(p.x);
  box(g,"#a47c57",-s*1,-.11,0,5,.3,25);
  for(let i=-23;i<=23;i++) box(g,"#614833",-s*1,.05,i*.52,5,.019,.019);
  for(const z of [-11,-7,7,11]){
    box(g,"#364354",s,-.5,z,.38,2.4,.38);
    box(g,lights,s,.8,z,.41,.19,.41);
  }
  for(const z of [-4,4]) box(g,metal,-s*3,2,z,.2,4,.2);
  const gate=group(g,-s*3,0,0);
  gate.rotation.y=-s*pi/2;
  for(const angle of [0,pi]){
    const face=group(gate);
    face.rotation.y=angle;
    sign(face,{name:p.name,color:p.color});
    const board=face.children.at(-1);
    board.position.set(0,4,.11);
    board.scale.set(8.5,1.3,.19);
  }
}
function yacht(p){
  const g=group(scene),white="#f5f2e7",teak="#b48254";
  const hull=shell([[-9,0,.4,1.8],[-7,.63,-.42,1.89],[-4,.94,-.66,1.56],
    [2,1,-.63,1.56],[7,.96,-.41,1.44],[8,.78,.1,1.22],[8.02,0,.7,.71]],false,.48);
  for(const side of p.twin?[-1,1]:[0]){
    const width=p.twin?.85:2.86;
    part(g,hull,p.color,side*2,0,0,width,1,1);
    part(g,hull,white,side*2,.52,0,width*1.015,.82,.99);
  }
  box(g,teak,0,1.79,.45,5.42,.22,13.3);
  box(g,white,0,1.43,7.56,4.7,.27,1.5);
  for(const s of [-1,1]){
    for(let i=-5;i<=6;i++) box(g,metal,s*2.65,2.28,i,.05,.79,.05);
    box(g,metal,s*2.65,2.68,.5,.065,.065,11.1);
    box(g,white,s*1.91,2.17,5.05,.86,.54,3.2);
    box(g,p.color,s*1.92,2.46,5.05,.65,.16,2.95);
    box(g,white,s*1.03,2,-4.55,1.76,.27,2.7);
    box(g,lights,s*2.54,1.95,.36,.07,.07,12.3);
  }
  for(let i=0;i<(p.twin?1:2);i++){
    const deck=group(g,0,1.95+i*1.8,.46+i*.84);
    deck.scale.set(1-i*.22,1,1-i*.35);
    box(deck,white,0,.26,0,4.56,.63,6.6);
    box(deck,windows,0,1.06,0,4.45,1.14,6.45);
    for(const s of [-1,1]) for(const z of [-3,-1,1,3]) box(deck,white,s*2.24,1.07,z,.1,1.14,.11);
    box(deck,white,0,1.71,.16,4.94,.21,7.79);
    box(deck,lights,0,1.63,4.03,4,.054,.07);
  }
  if(p.twin){
    box(g,metal,0,7,0,.14,10.6,.14);
    const sail=new T.Shape();
    sail.moveTo(0,0);sail.lineTo(0,8.2);sail.lineTo(5.5,0);
    const canvas=new T.MeshStandardMaterial({color:white,side:T.DoubleSide});
    part(g,new T.ShapeGeometry(sail),canvas,0,3.94,0).rotation.y=-1.05;
  } else {
    box(g,metal,0,6.23,1,.14,1.7,.14);
    oval(g,white,0,7,1,.69,.22,.69);
    for(const s of [-1,1]) oval(g,white,s*1.12,5.81,.9,.42,.49,.42);
  }
  return g;
}

function boat(){
  const g=group(scene);
  oval(g,"#e8e4da",0,.25,0,1.59,1.02,4.03);
  oval(g,"#126485",0,.18,0,1.64,.6,4.05);
  box(g,"#c69669",0,1.12,.41,2.35,.2,4.38);
  box(g,windows,0,1.62,-.54,2,.81,1.98);
  box(g,"#f8f2e2",0,2.1,-.38,2.33,.14,2.58);
  for(const s of [-1,1]){
    for(const z of [-1.25,0,1.25]) box(g,metal,s*1.24,1.37,z,.046,.64,.046);
    box(g,metal,s*1.24,1.69,0,.07,.07,2.57);
    box(g,"#e8e4da",s*.94,1.6,-.62,.1,.91,.1);
    box(g,"#fff9e6",s*.99,1.43,1.88,.36,.48,1.33);
    box(g,"#262f39",s*.45,.67,3.54,.59,1.23,.84);
  }
  return g;
}

const rides=[
  {name:"Voiture",letter:"V",view:8,height:1.17,radius:1.9},
  {name:"Camion",letter:"C",model:truck,capacity:8,x:-82,z:156,angle:pi/2,view:12,height:2.5,radius:2.3,max:39},
  {name:"Char",letter:"T",model:tank,x:48,z:-112,angle:pi,view:11,height:1.9,radius:2.4,max:24},
  {name:"Avion Est",letter:"A",model:plane,x:340,z:-55,angle:0,view:21,height:2.1,radius:3,max:160},
  {name:"Avion Ouest",letter:"A",model:plane,x:-340,z:-55,angle:0,view:21,height:2.1,radius:3,max:160},
  {name:"Bateau Est",letter:"B",model:boat,x:309,z:216,angle:-pi/2,view:13,height:1.8,radius:2,max:43},
  {name:"Bateau Ouest",letter:"B",model:boat,x:-309,z:100,angle:pi/2,view:13,height:1.8,radius:2,max:43},
  {name:"Poids lourd",letter:"C",model:truck,capacity:12,x:202,z:-156,angle:pi/2,view:12,height:2.5,radius:2.3,max:39},
  {name:"Blindé",letter:"T",model:tank,x:-144,z:-16,angle:pi,view:11,height:1.9,radius:2.4,max:24}
];
const currentVehicle=()=>rides[game.ride];
const transport=()=>currentVehicle().pos;
function initVehicles(){
  game.ride ??=0;
  const previousFleet=game.fleetSize ?? (game.worksites?12:9);
  const fleetSize=rides.length+fleet.length+ports.length;
  if(previousFleet!==fleetSize){
    // Cars taken from traffic follow the fixed vehicles in the save.
    const newIndex=id=>id<previousFleet?id:id+fleetSize-previousFleet;
    game.ride=newIndex(game.ride);
    game.access=(game.access || []).map(newIndex);
  }
  game.fleetSize=fleetSize;
  rides.push(...fleet);
  for(const port of ports) rides.push({
    name:port.yacht,port,model:boat,letter:"Y",x:Math.sign(port.x)*310,z:port.z,
    angle:pi,view:port.twin?28:23,height:port.twin?5:3.3,radius:3.4,max:port.twin?37:52
  });
  game.parking ??={};
  rides[0].mesh=vehicle;
  rides[0].pos=game.car;
  rides.slice(1).forEach((r,i)=>{
    r.mesh=r.port?yacht(r.port):r.model();
    if(r.model===tank && !game.depots && !(game.driving && game.ride===i+1) && !game.access?.includes(i+1)){
      delete game.parking[i+1];
    }
    game.parking[i+1] ??={x:r.x,z:r.z,angle:r.angle,y:0};
    r.pos=game.parking[i+1];
    if(r.capacity){
      r.pos.cargo ??=[];
      refreshCargo(r);
    }
    if(r.model===plane && !game.planeDamageVersion){
      if(r.pos.wreck || r.pos.destroyed) r.pos.y=0;
      delete r.pos.wreck;
      delete r.pos.destroyed;
      r.pos.buildingsDestroyed=0;
    }
    if(r.model===plane) r.pos.buildingsDestroyed ??=0;
  });
  game.planeDamageVersion=1;
  game.depots=true;
}
function nearestRide(){
  if(room) return -1;
  let closest=-1,range=Infinity;
  rides.forEach((r,i)=>{
    if(r.pos.stored || r.pos.destroyed || r.crushed || r.police && !hasKeys(i) || fenceCrossing(game,r.pos.x,r.pos.z)) return;
    const d=distance(game,r.pos);
    if(d<range && d<(r.model===boat?12:r.model===plane?8:r.radius+3)){
      closest=i;
      range=d;
    }
  });
  return closest;
}
function renderVehicles(t){
  for(const r of rides){
    const p=r.pos;
    if(p.stored){r.mesh.visible=false;continue}
    const afloat=r.model===boat || r.model===plane && !p.y && !onLand(p.x,p.z);
    const y=afloat?-1.13+.095*Math.sin(t*2):p.y || roadHeight(p.x,p.z)+.06;
    r.mesh.position.set(p.x,y,p.z);
    r.mesh.rotation.y=p.angle;
    if(r.mesh.userData.tool){
      const tool=r.mesh.userData.tool;
      tool.rotation.x+=((p.raised ? .63 : 0)-tool.rotation.x)*.14;
    }
    if(r.police) r.mesh.userData.flash.forEach((lamp,i)=>lamp.color.set(Math.floor(t*6)%2===i?0xffffff:i?0x006aff:0xff0022));
    if(r.model===plane && !r.crushed){
      const damaged=p.wreck || p.destroyed;
      if(damaged){
        r.mesh.scale.set(.76,.44,.61);
        r.mesh.rotation.set(-.1,p.angle,.25);
      } else r.mesh.scale.set(1,1,1);
      if(!damaged && !p.y) r.mesh.rotation.set(0,p.angle,0);
    }
    if(afloat && !p.destroyed && !p.wreck) r.mesh.rotation.z=Math.sin(t*1.7)*.037;
    r.mesh.visible=distance(p,pos())<190;
  }
  vehicle.userData.headlights.intensity=game.driving && !game.ride?115*(1-sky.uniforms.day.value):0;
}
function switchVehicle(id=nearestRide()){
  if(room) return;
  if(!game.driving){
    if(rides[id]?.police && !hasKeys(id)) return notify("Voiture vide · Verrouillée");
    if(id>=0 && rides[id].pos.destroyed) return notify("Épave · Réparation depuis le garage de la maison");
    if(id<0 || rides[id].pos.stored) return notify("Approche-toi d’un véhicule indiqué sur la carte");
    viewMode=0;
    game.ride=id;
    game.driving=true;
    caught=strikeTime=vertical=speed=lookDelay=0;
    yaw=transport().angle;
    pitch=.32;
    if(route===transport()) route=null;
    if(currentVehicle().model===plane) notify("Accélère pour monter · Maintiens le frein pour te poser");
    else if(id) notify(currentVehicle().name+" pris");
  } else {
    const v=transport(), r=currentVehicle();
    if(v.wreck) return;
    if(Math.abs(speed)>2 || v.y>0 || v.landing) return notify("Arrête-toi avant de descendre");
    const spot=parkingSpot();
    if(spot>=0 && !reserved(spot)) return parkingMenu();
    for(let i=0;i<16;i++){
      const angle=v.angle+i*pi/8, gap=r.port?8:r.model===boat?6.6:r.radius+1;
      const x=wrap(v.x+Math.cos(angle)*gap),z=wrap(v.z-Math.sin(angle)*gap);
      if(blocked(x,z,.38) || fenceCrossing(v,x,z)) continue;
      Object.assign(game,{x,z,angle:v.angle,driving:false});
      player.position.set(x,roadHeight(x,z)+.1,z);
      speed=caught=0;
      break;
    }
    if(game.driving) return notify(r.model===boat?"Rapproche-toi du quai":"Gare-toi dans un endroit dégagé");
  }
  releaseTouches();
  updateHud();
  save();
}

function garageHome(){
  const island=islands.find(p=>!p.door.vacant && distance(pos(),p.door)<30);
  return island?.door || garages.find(d=>d.index===game.home);
}
function garagePoint(){
  const home=garageHome();
  return {x:home.x+4.3,z:home.z+1.5,name:"Garage de la maison"};
}
function atGarage(){
  if(room) return ownsHome(room.door);
  const g=garagePoint(),p=pos();
  return game.driving ? p.z>=g.z-1 && distance(p,g)<14 : Math.abs(p.x-g.x)<2.35 && Math.abs(p.z-g.z)<2.8;
}
function enterGarage(){
  if(game.driving) return homeGarage();
  const id=doors.indexOf(garageHome());
  if(doors[id].ruin) return notify("Reconstruction dans "+repairTime(doors[id].ruin));
  enterRoom(id,false,true);
}
function showStoredVehicle(){
  hideStoredVehicle();
  const ride=rides.find(r=>r.pos.stored);
  if(!ride) return;
  const mesh=ride.mesh;
  room.display={mesh,scale:mesh.scale.clone()};
  room.interior.add(mesh);
  mesh.visible=true;
  mesh.rotation.set(0,0,0);
  mesh.scale.multiplyScalar(ride.model===plane ? .24 : ride.model ? .6 : 1);
  mesh.position.set(0,.2,0);
}
function hideStoredVehicle(){
  if(!room.display) return;
  const {mesh,scale}=room.display;
  scene.add(mesh);
  mesh.scale.copy(scale);
  mesh.visible=false;
  delete room.display;
}
function storeRide(id){
  const r=rides[id],v=r.pos;
  if(game.heat || r.crushed || v.y>0 || v.landing || v.wreck || !hasKeys(id)) return;
  if(game.driving){
    if(id!==game.ride || Math.abs(speed)>2) return;
    const g=garagePoint();
    Object.assign(game,{x:g.x,z:g.z,angle:pi,driving:false});
    player.position.set(g.x,.1,g.z);
    player.rotation.y=yaw=pi;
    viewMode=vertical=speed=0;
    releaseTouches();
  }
  if(v.destroyed) v.buildingsDestroyed=0;
  delete v.destroyed;
  v.stored=true;
  r.mesh.visible=false;
  if(room?.garage) showStoredVehicle();
  if(route===v) route=null;
  dismiss();save();updateHud();
  notify(r.name+" · Au garage");
}
function garageExit(r,home=garageHome()){
  for(const shift of [0,-1,1,-2,2]){
    const p=r.model===boat || r.model===plane
      ? {x:r.x,z:r.z+shift*16,angle:r.angle}
      : {x:home.x+4.3+shift*9,z:home.z+5.5,angle:home.island?pi:pi/2};
    if(r.model!==boat && blocked(p.x,p.z,r.radius)) continue;
    if(rides.some(other=>!other.pos.stored && distance(other.pos,p)<r.radius+other.radius+2)) continue;
    if(traffic.some(a=>!a.taken && distance(a.mesh.position,p)<r.radius+3)) continue;
    return p;
  }
}
function retrieveRide(id){
  const r=rides[id],p=garageExit(r);
  if(!p){
    dismiss();
    return notify("Sortie encombrée · Libère une place");
  }
  if(room) exitRoom();
  Object.assign(r.pos,p,{stored:false,y:0});
  dismiss();
  switchVehicle(id);
}
function homeGarage(){
  const home=garageHome();
  const count=rides.filter(r=>r.pos.stored).length;
  menu("Garage de la maison",`<p>${home.name} · ${count} véhicule(s) rangé(s)</p>
    <p>Rapatrie gratuitement tes véhicules. Les bateaux repartent du quai et les avions de leur piste.</p>`);
  if(!game.driving && !room) action("Entrer dans le garage",()=>{dismiss();enterGarage()}).disabled=!!game.heat;
  if(!game.driving || ![boat,plane].includes(currentVehicle().model)){
    const exits=home.island?[garages.find(d=>d.index===game.home)]:garages.filter(d=>d.island && !d.vacant);
    for(const d of exits) action("Tunnel secret · "+(d.island?d.name:"Ville"),()=>crossTunnel(d),
      "Route sous-marine · 2 s").disabled=!!travelStop();
  }
  if(game.driving){
    action("Ranger · "+currentVehicle().name,()=>storeRide(game.ride),"À l’arrêt uniquement",true)
      .disabled=!!game.heat || Math.abs(speed)>2 || airControl() || !!transport().wreck;
  } else {
    rides.forEach((r,id)=>{
      if(!hasKeys(id)) return;
      const v=r.pos;
      const location=r.model===boat?"Quai":r.model===plane?"Aéroport":"Devant la maison";
      const label=v.destroyed?"Réparer et ranger":v.stored?"Sortir":distance(v,garagePoint())<15?"Ranger":"Rapatrier";
      const note=r.crushed?"Réparation en cours":(v.stored?location:Math.round(distance(v,garagePoint()))+" m")+" · Carburant "+Math.ceil(v.fuel)+" %";
      action(label+" · "+r.name,()=>v.stored?retrieveRide(id):storeRide(id),note).disabled=!!game.heat || !!r.crushed;
    });
  }
  action("Retour",dismiss);
}

function landPlane(){
  const v=transport();
  if(v.landing){
    delete v.landing;
    notify("Pilotage manuel");
    return;
  }
  const island=route?.runway && v.fuel>0 ? route : null;
  const east=route?.type==="Aéroport"?route.x>0:v.x>0;
  v.landing=island?{x:island.x+65,z:island.z-255,end:island.z+84,name:island.name}:
    {x:east?runwayX:-runwayX,z:-420,end:-80,name:east?"Aéroport Est":"Aéroport Ouest"};
  notify("Vol automatique · "+v.landing.name);
}
function approach(v,dt){
  const goal=v.landing;
  const dx=wrap(goal.x-v.x), dz=wrap(goal.z-v.z);
  const gap=Math.hypot(dx,dz);
  if(gap<1){
    if(!goal.final){
      goal.z=goal.end ?? -80;
      goal.final=true;
    } else {
      delete v.landing;
      v.y=speed=0;
      if(route?.name===goal.name) route=null;
      notify("Atterrissage terminé");
    }
    return;
  }
  speed=goal.final?clamp(gap*.5,7,60):clamp(gap*.4,87,160);
  const angle=Math.atan2(-dx,-dz);
  v.angle+=Math.atan2(Math.sin(angle-v.angle),Math.cos(angle-v.angle))*Math.min(1,dt*4);
  const fraction=Math.min(1,speed*dt/gap);
  v.fuel=Math.max(0,v.fuel-gap*fraction*.0015);
  v.x=wrap(v.x+dx*fraction);
  v.z=wrap(v.z+dz*fraction);
  v.y=goal.final?clamp((gap-64)*.3,0,82):Math.min(82,v.y+dt*35);
  centerCamera(v.angle,dt);
}

function planeHealth(v){
  return (planeImpactLimit-v.buildingsDestroyed)*100/planeImpactLimit;
}
function stopPlane(v){
  speed=0;
  held.clear();
  releaseTouches();
  impact({x:v.x,y:v.y+1,z:v.z},"#ffbc4c");
  if(v.buildingsDestroyed>=planeImpactLimit){
    v.wreck=2.2;
    viewMode=lookDelay=0;
    yaw=v.angle+.7;
    pitch=.29;
    notify("Avion détruit");
  } else {
    if(v.y>0) v.fallSpeed=6;
    notify("Choc · Avion à "+planeHealth(v)+" %");
  }
  save();
}
function dropPlane(r,dt){
  const v=r.pos;
  v.fallSpeed+=32*dt;
  v.y-=v.fallSpeed*dt;
  r.mesh.rotation.x=-Math.min(.48,v.fallSpeed*.026,v.y*.12);
  r.mesh.rotation.z=Math.sin(v.fallSpeed*.28)*.24;
  if(v.y>roadHeight(v.x,v.z)) return;
  v.y=0;
  delete v.fallSpeed;
  impact(v,"#d1b594");
  notify("Au sol · Recule ou tourne avant de repartir");
  save();
}
function crashExit(v){
  let fallback;
  for(let gap=5;gap<=20;gap+=1.5){
    for(let i=0;i<16;i++){
      const angle=v.angle+i*pi/8;
      const x=wrap(v.x+Math.sin(angle)*gap),z=wrap(v.z+Math.cos(angle)*gap);
      if(obstacleAt(x,z,.45) || rides.some(r=>!r.pos.stored && distance({x,z},r.pos)<r.radius+.6)) continue;
      const point={x,z,angle};
      if(onLand(x,z,.4) && !fenceCrossing(v,x,z)) return point;
      fallback ??=point;
    }
    if(fallback && gap>=8) return fallback;
  }
  return fallback || {x:v.x,z:v.z,angle:v.angle};
}
function finishCrash(v,dt){
  v.wreck-=dt;
  v.y=Math.max(0,v.y-30*dt);
  if(v.wreck>0){
    if(Math.floor(v.wreck*8)!==Math.floor((v.wreck+dt)*8)){
      impact({x:v.x+Math.sin(17*v.wreck)*2,y:v.y+3-v.wreck,z:v.z+Math.cos(14*v.wreck)*2},"#ff6824");
    }
    return;
  }
  delete v.wreck;
  v.destroyed=true;
  v.y=0;
  Object.assign(game,crashExit(v),{driving:false});
  player.position.set(game.x,footHeight(game),game.z);
  player.rotation.y=yaw=game.angle;
  vertical=speed=caught=viewMode=lookDelay=0;
  pitch=.27;
  held.clear();
  releaseTouches();save();
  notify("Épave sur place · Réparation possible au garage");
}
function flightHeight(r,dt,forward,turn,braking){
  const v=r.pos;
  const floor=roadHeight(v.x,v.z);
  const descending=braking || forward<0;
  if(v.y>0) speed=Math.max(speed,18);
  if(v.y>0 && descending){
    v.y-=dt*24;
    if(v.y<=floor){
      v.y=0;
      notify(onLand(v.x,v.z)?"Atterrissage":"Amerrissage · Tu peux redécoller");
    }
  } else if(speed>=24 && forward>0 && !braking){
    v.y=Math.min(82,Math.max(floor,v.y)+dt*22);
  }
  r.mesh.rotation.z=turn*clamp(v.y/60,0,.45);
  r.mesh.rotation.x=!v.y?0:descending?-.15:forward>0 && v.y<82 ? .14:0;
}
function aircraftCollision(v,x,z){
  const h=(v.y||roadHeight(x,z))+.3;
  const sin=Math.sin(v.angle),cos=Math.cos(v.angle);
  const nose=speed<0?-4.8:4.8;
  const body=obstacleAt(x,z,1.3,h) || obstacleAt(x-nose*sin,z-nose*cos,1,h);
  if(body) return body;
  for(const offset of [-6,-3,3,6]){
    const wing=obstacleAt(x+offset*cos,z-offset*sin,1.25,h+1);
    if(wing) return wing;
  }
  return false;
}

function drive(dt,forward,turn){
  const r=currentVehicle(),v=r.pos;
  const flying=r.model===plane, sailing=r.model===boat;
  if(v.wreck) return finishCrash(v,dt);
  if(v.fallSpeed) return dropPlane(r,dt);
  if(v.landing) return approach(v,dt);
  if(v.fuel<=0){
    if(flying && v.y>0) return landPlane();
    forward=0;
  }
  const max=r.max || (!game.ride && game.boost?80:60);
  const acceleration=flying?19:game.boost && !game.ride?20:13;
  const braking=v.fuel<=0 || down(" ") || pressing("brake");
  if(forward && !braking) speed+=forward*dt*(speed*forward<0?25:acceleration);
  else speed=Math.sign(speed)*Math.max(0,Math.abs(speed)-dt*(braking?35:flying?0:3.6));
  speed=clamp(speed,-10,max);
  if(flying) flightHeight(r,dt,forward,turn,braking);
  const steering=flying && v.y>0?1.1:2.05/(1+Math.abs(speed)*.033);
  const pivot=(flying && !v.y || isTank()) && speed===0;
  v.angle-=turn*dt*steering*(pivot ? .65 : clamp(speed/2.5,-1,1));
  const x=wrap(v.x-Math.sin(v.angle)*speed*dt), z=wrap(v.z-Math.cos(v.angle)*speed*dt);
  const air=flying && v.y>0;
  const obstacle=flying?aircraftCollision(v,x,z):obstacleAt(x,z,r.radius);
  if(flying && obstacle?.door && !obstacle.door.ruin && Math.abs(speed)>=12){
    if(protectedHome(obstacle.door)){
      stopPlane(v);
      return notify("Maison protégée · Aucun dégât");
    }
    collapseBuilding(obstacle.door,v.y);
    v.buildingsDestroyed++;
    return stopPlane(v);
  }
  let crash=!!obstacle || (!flying && !onLand(x,z,r.radius));
  if(sailing) crash=Math.max(Math.abs(x),Math.abs(z))<edge+3 || airport(x,z,-3) ||
    (onLand(x,z) && roadHeight(x,z)<4);
  if(!air && !sailing){
    crash ||= trafficHit(v,x,z);
  }
  if(!crash && isTank() && speed){
    const nose=1.35*Math.sign(speed);
    tankImpact({x:x-nose*Math.sin(v.angle),z:z-nose*Math.cos(v.angle)},1.8);
  }
  if((v.y||0)<2.5 && fenceCrossing(v,x,z)) crash=true;
  if(air && crash) return stopPlane(v);
  if(crash) speed=Math.abs(speed)<3?0:-speed*.12;
  else {
    v.x=x;v.z=z;
    if(!r.model || r.police) roll(r.mesh,speed*dt);
    if(v.fuel>0){
      v.fuel=Math.max(0,v.fuel-Math.abs(speed)*dt*(flying ? .0015 : .009));
      if(!v.fuel) notify("Panne sèche · Actions → Carburant");
    }
    if(!air && !sailing && !isTank() && Math.abs(speed)>2) checkPedestrians(v);
  }
  if(lookDelay<=0) centerCamera(v.angle,dt);
}
