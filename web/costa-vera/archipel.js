"use strict";

const islands=[
  {name:"Île Corail",x:546,z:454,radius:66,color:"#c36b4c"},
  {name:"Île Brume",x:-593,z:366,radius:78,color:"#548f8c"},
  {name:"Île des Pins",x:322,z:-623,radius:71,color:"#547490"},
  {name:"Atoll Azur",x:275,z:-4200,radius:330,color:"#268ba5",runway:true},
  {name:"Île des Brises",x:-5140,z:5600,radius:390,color:"#408269",runway:true},
  {name:"Cap Solaire",x:10100,z:-6500,radius:420,color:"#bc6941",runway:true},
  {name:"Lagune Australe",x:11960,z:9480,radius:355,color:"#c76362",runway:true},
  {name:"Archipel Boréal",x:-14700,z:-13200,radius:450,color:"#456c8a",runway:true}
];
function airstrip(g){
  box(g,"#454951",65,.07,-44,27,.04,362);
  for(let i=-11;i<7;i++){
    box(g,"#f2eddd",65,.102,i*20, .41,.02,8);
    for(const s of [-1,1]) box(g,lights,65+12*s,.18,i*20,.44,.2,.44);
  }
  for(const z of [-201,119]) for(let i=-4;i<=4;i++) box(g,"#fff9ec",65+i*2.35,.11,z,1.3,.02,8);
  box(g,"#616065",32,.067,84,47,.03,9);
  box(g,"#d1ac7d",10,.067,47,3,.03,83);
  box(g,"#dad8cd",36,5,104,6,10,6);
  box(g,"#29465a",36,11,104,9,3,9);
  box(g,"#efdfba",36,12.7,104,10,.46,10);
  box(g,redLamp,36,13.21,104,.58,.7,.58);
  solid(g.position.x+36,g.position.z+104,8,8,13);
}
function gardenShed(root,island){
  const x=island.x-11,z=island.z-10;
  island.shed={x,z:z+3.1};
  const g=group(root,x,0,z);
  g.userData.door=island.door;
  box(g,"#79513c",0,1.44,0,4.7,2.8,3.8);
  for(let i=-5;i<=5;i++) box(g,i%2?"#b47a4e":"#c88a5b",i*.41,1.41,1.93,.389,2.72,.11);
  for(const s of [-1,1]){
    box(g,"#193f45",s*1.22,3.04,0,2.85,.22,4.45).rotation.z=-s*.29;
    box(g,"#285450",s*.55,1.17,2.03,1.07,2.2,.12);
    box(g,metal,s*.14,1.17,2.13,.05,.33,.06);
    box(g,"#f2d794",s*1.68,1.68,2,.75,.74,.1);
    box(g,"#503f39",s*1.68,1.68,2.06,.06,.74,.04);
    box(g,"#576e32",s*2.35,.49,0,.54,.93,4.7);
    for(let i=0;i<5;i++) oval(g,"#387453",s*2.48,.9,i-2,.66,.68,.79);
  }
  reliefBoard(g,"Cabanon","#164d43",0,2.55,2.09,2.45,.46,.12);
  box(g,lights,0,2.84,2.12,2.52,.045,.14);
  box(g,"#c28e63",0,.074,3.62,1.75,.035,3.38);
  solid(x,z,4.9,4.15,3.4);
  island.shed.wall=obstacles.at(-1);
}
function buildIslands(root,facades,shops){
  const disc=new T.CylinderGeometry(1,1,1,56);
  buildGate(root,cityGate);
  for(const island of islands){
    const {x,z,radius,name,color}=island;
    const g=group(root,x,0,z);
    island.gate={x,z:z+42,name};
    buildGate(root,island.gate,true);
    part(g,disc,"#48c1b6",0,-1.23,0,radius+6,.16,radius+6);
    part(g,disc,"#efcc8d",0,-.7,0,radius,1.4,radius);
    part(g,disc,"#799855",0,0,0,radius-12,.11,radius-12);
    if(island.runway) airstrip(g);
    for(let i=0;i<(island.runway?60:26);i++){
      const a=i*2.4,r=island.runway?27+i*47%(radius-50):radius-13-i%7*4;
      const dx=Math.cos(a)*r,dz=Math.sin(a)*r;
      if(Math.abs(dx)<12 || island.runway && dx>0 && dx<94 && dz>-250 && dz<155) continue;
      palm(root,x+dx,z+dz,5+i%6,leafGeometry);
      oval(g,i%2?"#83964b":"#738763",dx+2,.45,dz,2.4,1.56,2.5);
    }
    box(g,"#666965",0,.067,23,11,.03,26);
    box(g,"#d4b481",0,.067,(radius+49)/2,4,.03,radius-49);
    box(g,"#616669",4.3,.069,14,5.1,.035,14);
    for(const s of [-1,1]) for(const u of [-1,1]){
      box(g,"#aa773b",s*9,.74,u*9, .18,1.48,.18);
      box(g,lights,s*9,1.47,u*9,.25,.18,.25);
    }
    island.post=group(scene,x,0,z+10);
    box(island.post,"#704938",0,1,0,.2,2,.2);
    sign(island.post,{name:"Terrain • BTP",color:"#b9571d"});
    island.post.children.at(-1).position.set(0,1.9,0);
    island.post.children.at(-1).scale.set(4.5,.9,.13);
    building(root,x,z,{name,type:"Résidence",color,island:true},facades,shops);
    island.door=doors.at(-1);
    island.door.island=island;
    gardenShed(root,island);
  }
}
function setHouse(island,built){
  const d=island.door;
  d.vacant=island.post.visible=!built;
  d.wall.height=built?d.height:0;
  island.shed.wall.height=built?3.4:0;
  const hidden=new T.Matrix4().makeScale(0,0,0);
  for(const {instances,i,matrix} of d.parts){
    instances.setMatrixAt(i,built?matrix:hidden);
    instances.instanceMatrix.needsUpdate=true;
    if(built) instances.boundingSphere=null;
  }
}
let tunnelScene,tunnelTrip;
function buildTunnel(){
  const sea=new T.Scene(),road=new T.Group();
  sea.background=new T.Color("#097e98");
  sea.fog=new T.FogExp2(0x087893,.034);
  sea.add(new T.HemisphereLight(0xb8ffff,0x236088,2.1));
  const rib=new T.TorusGeometry(6,.22,6,36);
  const strip=new T.MeshBasicMaterial({color:0x78ffff});
  const amber=new T.MeshBasicMaterial({color:0xffae4e});
  box(road,"#324057",0,-.18,-85,11,.36,200);
  for(const s of [-1,1]){
    box(road,"#34485d",s*5,.38,-85,.38,.76,200);
    box(road,strip,s*5,.77,-85,.3,.04,200);
    box(road,strip,s*2.7,6.35,-85,.17,.13,200);
  }
  for(let i=0;i<32;i++){
    const z=8-i*6;
    part(road,rib,"#276682",0,1,z);
    box(road,"#ffedcd",0,.015,z,.14,.02,3);
    for(const s of [-1,1]){
      box(road,amber,s*4.8,.56,z,.12,.19,.64);
      oval(road,"#154e5c",s*(10+i%6),-5,z,4,4+i%5,5);
      for(let j=0;j<4;j++){
        const x=s*(9+j*1.1),y=2+Math.sin(i*3+j)*2;
        oval(road,j%2?"#efb755":"#63d5ce",x,y,z+j*.52,.24,.24,.7);
        oval(road,"#98e6dc",x,y,z+j*.52+.67,.08,.28,.18);
      }
    }
  }
  batch(road,sea);
  return sea;
}
const cityGate={x:300,z:52,name:"Tunnel des îles"};
function tunnelJunction(root){
  const blue="#10526a",aqua=new T.MeshBasicMaterial({color:0x6cf8dc});
  box(root,"#3d4b58",294,.013,51,19.8,.034,24);
  for(const z of [40,64]){
    box(root,metal,295,2.1,z,.17,4.2,.17);
    box(root,enamel("Îles  →",blue),295,4.15,z,5.7,1.26,.19).rotation.y=-pi/2;
  }
  // Follow the turn from the eastbound lane.
  for(let i=0;i<10;i++){
    const a=pi*i/18;
    const x=278+11*Math.sin(a),z=45-11*Math.cos(a);
    box(root,aqua,x,.059,z,1.3,.018,.23).rotation.y=-a;
  }
  for(const z of [44,60]) box(root,aqua,294,.062,z,6,.02,.22);
  for(const x of [284,288,292]){
    for(const s of [-1,1]) box(root,aqua,x,.067,52+s*.84,2.42,.02,.42).rotation.y=s*.8;
  }
}
function buildGate(parent,gate,island){
  const g=group(parent,gate.x,0,gate.z);
  g.rotation.y=island?pi: -pi/2;
  const teal="#12626c",stone="#ded8bd";
  const side=island?5.45:9.45;
  if(island) box(g,"#414b53",0,.055,2,12,.08,18);
  else tunnelJunction(parent);
  for(const s of [-1,1]){
    box(g,stone,s*side,3,0,.92,6,9);
    box(g,teal,s*side,3,4.52,.68,5.98,.12);
    box(g,lights,s*(side-.47),2.1,0,.065,.14,9);
    if(island) box(g,"#ffbf57",s*4.68,.105,2,.14,.02,18);
    for(let i=0;i<4;i++) box(g,lights,s*3,5.19,3-i*2,.24,.1,1.52);
    if(island) for(let i=0;i<3;i++) box(g,"#fbf2cc",s*.43,.105,5.6+i*2.15,.22,.02,1.4).rotation.y=s*.75;
    solid(gate.x+(island?s*side:0),gate.z+(island?0:s*side),island?.92:9,island?9:.92,6);
  }
  box(g,stone,0,5.84,0,side*2+1,1.2,9.3);
  box(g,enamel(island?"Tunnel · Ville":"Tunnel des îles",teal),0,5.97,4.69,island?9.52:14,1.43,.2);
  for(let i=0;i<4;i++) box(g,lights,0,5.22,3-i*2,side*2-1,.07,.17);
}
function nearbyGate(){
  if(room || game.driving && [boat,plane].includes(currentVehicle().model)) return;
  const p=pos();
  if(p.x>=265 && p.x<=304 && (Math.abs(p.z-32)<7 || p.x>=282 && p.z>24 && p.z<69)) return cityGate;
  return islands.find(i=>Math.abs(p.x-i.gate.x)<4.9 && Math.abs(p.z-i.gate.z)<8)?.gate;
}
function gateMenu(gate){
  if(game.heat) return notify("Termine la poursuite avant de prendre le tunnel");
  speed=0;
  if(gate!==cityGate) return crossTunnel(cityGate);
  menu("Tunnel des îles","<p>Choisis ta destination · Traversée gratuite en 2 s</p>");
  for(const p of [...islands].sort((a,b)=>a.door.vacant-b.door.vacant)){
    action(p.name,()=>crossTunnel(p.gate),p.door.vacant?"Terrain libre":"Ma maison");
  }
  action("Retour",dismiss);
}
function crossTunnel(dest){
  if(travelStop()) return;
  const radius=game.driving?currentVehicle().radius:.42;
  let exit;
  for(const gap of [13,17,21,25]){
    const p=dest===cityGate?{x:297-gap,z:29,angle:pi/2}:{x:dest.x+4.3,z:dest.z-gap,angle:0};
    if(blocked(p.x,p.z,radius) || rides.some(r=>!r.pos.stored && distance(r.pos,p)<radius+r.radius+1) ||
       traffic.some(a=>!a.taken && distance(a.mesh.position,p)<radius+3)) continue;
    exit=p;break;
  }
  if(!exit) return notify("Sortie encombrée · Réessaie dans un instant");
  tunnelScene ??=buildTunnel();
  if(room) exitRoom();
  dismiss();
  held.clear();releaseTouches();
  speed=vertical=viewMode=lookDelay=0;
  route=null;
  $("hud").hidden=$("cab").hidden=$("toast").hidden=true;
  tunnelTrip={start:performance.now(),exit,dest};
}
function renderTunnel(now){
  const {start,exit,dest}=tunnelTrip;
  previous=now;
  const t=(now-start)/2000;
  if(t<1){
    camera.position.set(1.9,1.65,-105*t);
    camera.lookAt(1.9,1.65,-105*t-15);
    drawWorld(tunnelScene);
    return true;
  }
  Object.assign(pos(),exit);
  yaw=exit.angle;pitch=.28;
  if(!game.driving){
    player.position.set(exit.x,footHeight(exit),exit.z);
    player.rotation.y=yaw;
  }
  $("hud").hidden=false;
  tunnelTrip=null;
  notify("Sortie du tunnel · "+dest.name);
  save();updateHud();
  return false;
}

function nearPlot(){
  return !room && !game.driving && islands.find(p=>p.door.vacant && distance(game,p.post.position)<5);
}
function supplyMenu(){
  menu("Roc BTP","<p>Utilise un kit pour construire une maison, une extension ou un étage.</p><p>"+game.kits+" kit(s) · "+game.cash+" €</p>");
  action("Acheter un kit · 240 €",()=>{
    if(game.cash<240) return;
    game.cash-=240;game.kits++;save();supplyMenu();
  },"Un kit par construction",true).disabled=game.cash<240;
  for(const p of islands) action(p.name,()=>{route=p;dismiss();exitRoom()},p.door.vacant?"Terrain libre · GPS":"Maison · GPS");
  action("Retour",dismiss);
}
function buildMenu(p){
  menu(p.name,"<p>Construis une résidence avec garage et cabanon. Tu pourras ensuite modifier son plan et ajouter un étage.</p>");
  action("Construire la maison",()=>{
    if(!game.kits || !p.door.vacant) return;
    game.kits--;game.houses[p.name]=true;
    setHouse(p,true);
    updateFacade(p.door);
    game.x=p.x;game.z=p.z+9;game.angle=yaw=0;
    dismiss();save();notify("Maison construite · Bienvenue chez toi");
  },game.kits?"Utiliser un kit":"Kit disponible chez Roc BTP",true).disabled=!game.kits;
  for(const shop of places.filter(d=>d.type==="BTP")) action(shop.name,()=>{route=shop;dismiss()},"Afficher sur le GPS");
  action("Retour",dismiss);
}
function yardStock(g,x,z){
  for(let i=0;i<4;i++){
    const dx=x+(i%2)*.94,dz=z+Math.floor(i/2)*.94;
    part(g,tire,i%2?"#d55e24":"#316477",dx,.62,dz,.42,1.21,.42);
    for(const y of [.08,.44,.88,1.19]) part(g,tire,metal,dx,y,dz,.435,.048,.435);
  }
  for(let i=0;i<6;i++) box(g,i%2?"#bd8958":"#dfaf79",x+3,.11+i*.21,z+.4,2.5,.19,1.43);
  for(const dx of [2.28,3.72]) box(g,"#374644",x+dx,.65,z+.4,.09,1.3,1.46);
}
function militaryCamp(root,r){
  const g=group(root,r.x,0,r.z);
  box(g,"#424a35",-5.4,1.31,-5,4.4,2.6,4.6);
  box(g,"#17242b",-5.4,1.78,-2.62,3.92,.86,.12);
  box(g,"#26352e",-5.4,2.68,-5,4.7,.26,4.97);
  solid(r.x-5.4,r.z-5,4.4,4.6,2.8);
  box(g,metal,5.9,3,-6,.12,6,.12);
  box(g,"#556349",4.56,5.29,-6,2.66,1.28,.07);
  box(g,"#dfbc6a",4.56,5.29,-5.95,.27,1.19,.06);
  sign(g,{name:"ZONE MILITAIRE",color:"#504f35"});
  g.children.at(-1).position.set(0,3.24,8);
  for(const s of [-1,1]){
    box(g,"#354132",s*4,1.94,8,.18,3.88,.18);
    box(g,redLamp,s*4,3.97,8,.19,.19,.19);
  }
}
function patrolModel(){
  const g=car("#edf1fa",true);
  const badge=new T.MeshBasicMaterial({map:texture(256,c=>{
    c.fillStyle="#162641";c.fillRect(0,0,256,256);
    c.fillStyle="white";c.font="900 51px Arial";c.scale(1,4.2);c.fillText("POLICE",27,49,202);
  })});
  for(const s of [-1,1]) box(g,badge,s*.994,.61,0,.03,.35,1.71);
  box(g,badge,0,.887,2.1,1.04,.23,.09);
  return g;
}
function nearPatrol(){
  const cop=pursuit[0];
  return !room && !game.driving && cop && !cop.officer.visible && !cop.wrecked &&
    distance(game,cop)<4.4 && !fenceCrossing(game,cop.x,cop.z);
}
function takePatrol(){
  if(!nearPatrol()) return;
  const cop=pursuit[0];
  const v={source:"police",x:cop.x,z:cop.z,angle:cop.mesh.rotation.y,fuel:85,y:0};
  game.cars.push(v);
  assignCar(v);
  pursuit=[];
  switchVehicle(rides.length-1);
  alarm("Voiture de police volée");
  save();
}
function constructionVehicle(excavator){
  const g=group(scene),yellow="#e69920",dark="#252f35";
  contactShadow(g,2.4,4.4);
  box(g,dark,0,.86,0,2.48,.65,6);
  const tool=group(g,0,1.13,excavator?-.6:2.9);
  g.userData.tool=tool;
  if(excavator){
    for(const s of [-1,1]){
      box(g,dark,s*1.04,.57,0,.86,1.04,5.3);
      for(let j=-2;j<=2;j++) axle(g,s*1.35,.53,j*1.03,.49);
    }
    part(g,tire,yellow,0,1.45,.32,1.62,.75,1.97);
    box(g,dark,-.72,2.59,.48,1.47,2,2.16);
    box(g,windows,-.72,2.77,.48,1.5,1.49,2.2);
    box(g,yellow,-.72,3.64,.48,1.6,.18,2.32);
    box(tool,yellow,.66,1.74,-1.27,.53,.55,4.1).rotation.x=.85;
    box(tool,metal,.66,1.49,-1.69,.2,.29,3.74).rotation.x=.78;
    box(tool,yellow,.66,1.72,-2.98,.49,.5,3.33).rotation.x=-1.24;
    box(tool,dark,.66,-.13,-3.56,1.72,1.12,1.21).rotation.x=-.36;
    for(let i=-2;i<=2;i++) box(tool,metal,.66+i*.34,-.53,-3.02,.16,.18,.61);
  } else {
    box(g,yellow,0,1.94,-2.34,2.45,2.44,2.37);
    box(g,windows,0,2.37,-2.43,2.49,1.02,2.27);
    box(g,dark,0,1.22,-3.55,1.64,.62,.08);
    g.userData.load=group(tool,0,.255,-3.46);
    box(tool,yellow,0,.12,-2.03,2.64,.24,4.12);
    for(const z of [-4.02,0]) box(tool,yellow,0,.82,z,2.61,1.59,.14);
    for(const s of [-1,1]){
      for(const z of [-2.4,1.1,2.31]) axle(g,1.16*s,.57,z,.57);
      box(tool,yellow,1.26*s,.82,-2,.14,1.56,4.13);
      for(let i=0;i<6;i++) box(tool,"#b06a17",s*1.35,.82,-.26-i*.7,.09,1.49,.12);
    }
  }
  for(const s of [-1,1]){
    box(g,whiteLamp,s*.94,1,-3.54,.43,.21,.1);
    box(g,redLamp,s*.94,.92,3.04,.45,.2,.1);
  }
  return g;
}
const cargoNames={barrel:"Tonneau",crate:"Caisse de chantier",baskets:"Panier",pantry:"Panier",drinks:"Pack de jus",meals:"Plat du jour",fruit:"Fruits frais",wrappers:"Emballage"};
const foodItems=["baskets","drinks","meals","fruit"];
function kitchenFor(door){
  if(!door.island) return game;
  return game.islandStores[door.name] ??= {pantry:0,fridge:{},shed:{}};
}
function deliverCargo(door){
  const r=currentVehicle();
  if(!game.driving || !r.capacity || !r.pos.cargo.length || game.heat || door.vacant || !ownsHome(door)) return;
  if(!door.island && !r.pos.cargo.some(item=>item==="pantry" || foodItems.includes(item))) return;
  const stock=kitchenFor(door);
  let food=0,materials=0;
  r.pos.cargo=r.pos.cargo.filter(item=>{
    if(item==="baskets" || item==="pantry") stock.pantry++;
    else if(foodItems.includes(item)) stock.fridge[item]=(stock.fridge[item] || 0)+1;
    else {
      if(!door.island) return true;
      stock.shed[item]=(stock.shed[item] || 0)+1;
      materials++;
      return false;
    }
    food++;
    return false;
  });
  if(!food && !materials) return;
  refreshCargo(r);
  save();
  notify([food && "Cuisine +"+food,materials && "Cabanon +"+materials,
    r.pos.cargo.length && "Matériel laissé dans le camion"].filter(Boolean).join(" · "));
}
function nearShed(){
  if(room || game.driving && (!currentVehicle().capacity || Math.abs(speed)>=2)) return;
  return islands.find(p=>!p.door.vacant && distance(pos(),p.shed)<(game.driving?7:3.5));
}
function shedMenu(island){
  const stock=kitchenFor(island.door).shed;
  const items=Object.keys(stock).filter(item=>stock[item]);
  menu("Cabanon · "+island.name,"<p>"+(items.length?"Approche un camion pour recharger le matériel.":"Le cabanon est vide. Livre du matériel au garage de cette île.")+"</p>");
  for(const item of items){
    const truck=game.driving?currentVehicle():null;
    action(cargoNames[item]+" × "+stock[item],()=>{
      if(truck){
        truck.pos.cargo.push(item);
        refreshCargo(truck);
      } else dropTrash({...island.shed,item});
      stock[item]--;save();shedMenu(island);
    },truck?"Recharger le camion":"Sortir dans le jardin").disabled=truck?truck.pos.cargo.length>=truck.capacity:
      litter.length>=40 || litter.some(m=>distance(m.position,island.shed)<1);
  }
  action("Retour",dismiss);
}
function cargoModel(parent,item){
  if(item==="drinks") return juicePack(parent,0,0,0);
  if(foodItems.includes(item) || item==="pantry") return groceries(parent,0,0,0);
  const g=group(parent);
  if(item==="barrel"){
    part(g,tire,"#dc5824",0,.49,0,.4,.96,.4);
    for(const y of [.04,.32,.71,.96]) part(g,tire,metal,0,y,0,.412,.052,.412);
  } else if(item==="crate"){
    box(g,"#ad7039",0,.44,0,.89,.88,.86);
    for(const s of [-1,1]){
      box(g,"#e0ad6c",0,.44,s*.44,1.08,.085,.05).rotation.z=.73;
      box(g,"#654e31",s*.35,.44,0,.07,.91,.94);
    }
  } else box(g,"#e1bb62",0,.14,0,.47,.27,.25);
  return g;
}
function refreshCargo(r){
  const mount=r.mesh.userData.load;
  if(!mount) return;
  for(const mesh of mount.children) mesh.dispose?.();
  mount.clear();
  const load=new T.Group();
  if(r.pos.cargo.length>15) box(load,"#80613e",0,.665,1.44,2.19,.06,3.54);
  r.pos.cargo.forEach((item,i)=>{
    const mesh=cargoModel(load,item);
    mesh.scale.setScalar(.62);
    mesh.position.set((i%3-1)*.73,i<15?0:.7,Math.floor(i%15/3)*.72);
  });
  batch(load,mount);
}
function unloadPoint(v){
  for(const a of [0,.28,-.28,.58,-.58,1.2,-1.2]){
    const x=wrap(v.x+Math.sin(v.angle+a)*5.1),z=wrap(v.z+Math.cos(v.angle+a)*5.1);
    if(blocked(x,z,.55) || fenceCrossing(v,x,z) || litter.some(m=>distance(m.position,{x,z})<1) ||
       rides.some(r=>!r.pos.stored && r.pos!==v && distance(r.pos,{x,z})<r.radius+1)) continue;
    return {x,z};
  }
}
function cargoMenu(){
  const r=currentVehicle(),v=r.pos;
  if(!game.driving || !r.capacity || Math.abs(speed)>=2) return notify("Arrête le camion");
  const items=v.cargo;
  menu("Chargement · "+items.length+"/"+r.capacity,"<p>"+(items.length?items.map(i=>cargoNames[i]).join(" · "):"Approche le camion à moins de 7 m d’un objet.")+"</p>");
  function finish(){
    refreshCargo(r);
    save();cargoMenu();
  }
  for(const item of foodItems) if(game[item]){
    action("Charger · "+cargoNames[item],()=>{
      game[item]--;items.push(item);finish();
    },"Sur toi · "+game[item]).disabled=items.length>=r.capacity;
  }
  for(const mesh of litter){
    if(distance(mesh.position,v)>7 || fenceCrossing(v,mesh.position.x,mesh.position.z)) continue;
    action("Charger · "+cargoNames[mesh.userData.item],()=>{
      items.push(mesh.userData.item);
      scene.remove(mesh);
      litter.splice(litter.indexOf(mesh),1);
      finish();
    },Math.round(distance(mesh.position,v))+" m").disabled=items.length>=r.capacity;
  }
  parcels.forEach((mesh,id)=>{
    if(!mesh.visible || distance(mesh.position,v)>7 || fenceCrossing(v,mesh.position.x,mesh.position.z)) return;
    const item=id%2?"drinks":"baskets";
    action("Charger · "+cargoNames[item],()=>{
      mesh.visible=false;game.looted[id]=true;
      items.push(item);refreshCargo(r);dismiss();alarm("Colis volé");save();
    },"Colis privé · Alerte la police").disabled=items.length>=r.capacity;
  });
  const point=unloadPoint(v);
  for(const item of new Set(items)){
    action("Décharger · "+cargoNames[item],()=>{
      items.splice(items.indexOf(item),1);
      dropTrash({...point,item});
      finish();
    },point?"Déposer derrière le camion":"Manque de place").disabled=!point;
  }
  action("Retour",dismiss);
}

function siteMachine(kind){
  const g=group(scene),gold="#e4a126",black="#242e34",flat=kind==="flat";
  contactShadow(g,2.38,4.4);
  box(g,black,0,.83,0,2.45,.56,flat?7:4.7);
  const cab=group(g,0,0,flat?-2.29:.64);
  box(cab,gold,0,1.54,0,2.44,1.21,2.2);
  box(cab,windows,0,2.53,0,2.31,1.07,2.16);
  box(cab,gold,0,3.14,0,2.55,.18,2.35);
  part(cab,tire,"#ff6c17",0,3.34,0,.15,.23,.15);
  for(const s of [-1,1]){
    for(const z of [-1,1]) box(cab,gold,s*1.14,2.53,z,.12,1.22,.13);
    box(cab,whiteLamp,s*.92,1.66,-1.12,.41,.19,.09);
    axle(g,s*1.18,.66,flat?2.54:1.55,.66);
    if(kind!=="roller") axle(g,s*1.18,.66,flat?-2.22:-1.55,.66);
    if(flat) axle(g,s*1.18,.66,1.16,.66);
    box(g,redLamp,s*.88,.89,flat?3.54:2.39,.42,.18,.12);
  }
  if(flat){
    box(g,"#bb8243",0,1.24,1.2,2.72,.24,4.7);
    for(const s of [-1,1]) box(g,metal,s*1.33,1.37,1.2,.09,.26,4.7);
    g.userData.load=group(g,0,1.38,-.33);
  } else if(kind==="roller"){
    part(g,tire,metal,0,.93,-1.81,.94,2.8,.94).rotation.z=pi/2;
    for(const s of [-1,1]) box(g,gold,s*1.46,1.06,-1.16,.18,.39,2.09);
  } else {
    const fork=group(g,0,1.86,-.42);
    g.userData.tool=fork;
    for(const s of [-1,1]) box(fork,gold,s*1.12,-.38,-1.65,.21,.33,3.6).rotation.x=-.25;
    box(fork,black,0,-1.12,-3.3,2.93,1.23,.19);
    box(fork,gold,0,-1.65,-3.93,2.93,.19,1.33);
    for(const s of [-1,1]) box(fork,gold,s*1.41,-1.2,-3.9,.13,1.03,1.28);
  }
  return g;
}

const patrolRide={name:"Voiture de police",letter:"P",model:patrolModel,police:true,view:8,height:1.17,radius:1.9};
const fleet=[
  {...patrolRide,x:133,z:66,angle:0},
  {name:"Camion-benne",capacity:25,letter:"B",model:()=>constructionVehicle(false),tool:"la benne",x:160,z:-144,angle:pi,view:12,height:2.6,radius:2.4,max:36},
  {name:"Pelleteuse",letter:"P",model:()=>constructionVehicle(true),tool:"le godet",x:-192,z:112,angle:pi,view:13,height:2.7,radius:2.5,max:18},
  {name:"Camion plateau",letter:"C",capacity:30,model:()=>siteMachine("flat"),x:160,z:-154,angle:0,view:12,height:2.6,radius:2.4,max:41},
  {name:"Chargeuse",letter:"L",tool:"le godet",model:()=>siteMachine("loader"),x:-192,z:102,angle:0,view:12,height:2.6,radius:2.4,max:24},
  {name:"Rouleau compresseur",letter:"R",model:()=>siteMachine("roller"),x:128,z:-144,angle:pi,view:11,height:2.6,radius:2.4,max:19}
];
