"use strict";

const shopKinds=["Restauration","Épicerie","Vêtements"];
const shopNames=[
  ["Café Palma","La Cantine","Pasta Rosa","La Terrasse"],
  ["Marché Soleil","Panier frais","Chez Leo","Le Verger"],
  ["Mode Azur","Pacific Club","Studio Denim","Rue des Styles"]
];
function addDoor(g,x,z,place,random,color){
  const side=Math.cos(g.rotation.y);
  const number=Math.abs(Math.floor(random*127));
  const kind=place?shopKinds.indexOf(place.type):number%5;
  const type=place?.type || shopKinds[kind] || "Résidence";
  const name=place?.name || shopNames[kind]?.[number%4] || "Résidence "+(doors.length+1);
  doors.push({x,z:z+side*7.5,side,type,name,index:places.indexOf(place)});
  const trim=place?color:["#ad553a","#17877b","#5b638f","#9a7852","#365564"][kind];
  box(g,"#102633",0,1.52,7.08,2.52,3,.18);
  for(const s of [-1,1]){
    box(g,"#375767",.58*s,1.54,7.18,1.07,2.67,.04);
    box(g,"#fbd08d",.17*s,1.36,7.23,.035,.61,.09);
    box(g,"#dfd2b8",s*1.35,1.6,7.05,.17,3.2,.35);
  }
  box(g,trim,0,3.07,7.67,3.4,.18,1.55);
  box(g,lights,0,2.954,7.74,2.6,.044,.14);
  if(place?.type==="Résidence"){
    const shutter=group(g,4.3,0,7.15);
    box(shutter,"#1b303a",0,1.51,0,4.92,3.02,.16);
    for(let i=0;i<10;i++) box(shutter,"#415865",0,.23+.267*i,.11,4.48,.239,.09);
    for(const dx of [-1.52,-.51,.51,1.52]) box(shutter,lights,dx,2.35,.17,.84,.21,.03);
    box(shutter,"#6ee4c1",0,.17,.18,4.48,.07,.03);
    const label=texture(256,c=>{
      c.fillStyle="#193442";c.fillRect(0,0,256,256);
      c.fillStyle="#baffea";c.textAlign="center";c.font="bold 44px Arial";
      c.scale(1,4);c.fillText("GARAGE",128,48);
    });
    box(shutter,new T.MeshBasicMaterial({map:label}),0,1.56,.19,2,.48,.04);
  }
  if(!place && kind<3){
    box(g,trim,0,3.7,7.06,15,.9,.13);
    for(const s of [-1,1]) box(g,trim,s*5.1,3.1,7.5,5,.25,1.5).rotation.x=.12;
  }
  return kind>=0 && kind<3?kind:3;
}
const parcels=[];
function groceries(parent,x,y,z){
  const bag=group(parent,x,y,z);
  box(bag,"#ce8733",0,.32,0,.8,.64,.54);
  box(bag,"#efcc86",0,.6,0,.84,.09,.58);
  for(const s of [-1,1]){
    oval(bag,s>0?"#97c553":"#d94433",s*.17,.7,0,.17,.17,.17);
    box(bag,"#82522f",s*.32,.8,0,.045,.36,.055);
  }
  box(bag,"#82522f",0,.98,0,.67,.06,.055);
  return bag;
}
function juicePack(parent,x,y,z){
  const pack=group(parent,x,y,z);
  box(pack,"#13878d",0,.25,0,.8,.5,.5);
  box(pack,"#ffca65",0,.28,0,.82,.16,.52);
  for(const dx of [-.24,0,.24]) part(pack,tire,"#ff7b32",dx,.6,0,.105,.23,.105);
  return pack;
}
function nearParcel(){
  return parcels.findIndex(p=>p.visible && distance(game,p.position)<2.6);
}
function streetBin(x,z){
  const mesh=group(scene,x,0,z);
  bins.push({x,z,mesh,id:bins.length});
  if(bins.length%3===0){
    const model=parcels.length%2?juicePack:groceries;
    parcels.push(model(scene,x+2,.1,z));
  }
  box(mesh,"#305554",0,.56,0,.69,1,.67);
  box(mesh,"#172e32",0,1.09,0,.77,.13,.74);
  box(mesh,"#66c4a0",0,.84,0,.72,.12,.69);
}
function flattenBin(bin){
  bin.broken=true;
  bin.mesh.scale.set(1.35,.2,1.4);
  bin.mesh.children[1].position.x=.34;
  bin.mesh.children[1].rotation.y=.52;
}
function nearDoor(){
  if(game.driving || room) return null;
  return doors.find(d=>Math.abs(game.x-d.x)<2.45 && (game.z-d.z)*d.side>-.1 &&
    (game.z-d.z)*d.side<3.6 && !fenceCrossing(game,d.x,d.z));
}

let room=null;
const interiors=new Map();
function makeRoom(type){
  const interior=new T.Scene();
  const home=type==="Résidence",school=type==="École",shop=isShop({type});
  const walls=[], wood="#b1794d",ivory="#fff1d5",ink="#20374a";
  const accent=home?"#246c70":school?"#28564a":shop?"#b94232":"#34558b";
  const view=texture(512,(c,n)=>{
    const img=environment.image;
    c.drawImage(img,img.width*.1,img.height*.28,img.height*.38,img.height*.38,0,0,n,n);
  });
  const windowMat=new T.MeshBasicMaterial({map:view});
  const light=new T.PointLight(0xffe6c6,28,16);
  light.position.set(1,3.8,1);
  interior.add(light,new T.HemisphereLight(0xffefdf,0xe0c2ae,1.62));
  function furniture(color,x,z,w,h,d){
    walls.push({x,z,w,d});
    box(interior,color,x,h/2,z,w,h,d);
  }
  const floor=texture(256,c=>{
    for(let i=0;i<8;i++){
      c.fillStyle=["#b88057","#c69269","#cf9d73","#ca9569"][i%4];
      c.fillRect(0,32*i,256,32);
      c.fillStyle="#67453275";
      c.fillRect(0,i*32,256,1);
      c.fillRect(i*67%256,i*32,1,32);
    }
  },5);
  box(interior,new T.MeshStandardMaterial({map:floor}),0,-.08,0,14,.16,14);
  box(interior,ivory,0,4.6,0,14,.2,14);
  for(const s of [-1,1]){
    box(interior,ivory,s*7,2.25,0,.2,4.5,14);
    box(interior,s>0?ivory:accent,0,2.25,s*7,14,4.5,.2);
    for(const z of [-3.6,.2,4]){
      box(interior,ink,s*6.86,2.34,z,.15,2.86,2.99);
      box(interior,windowMat,s*6.77,2.34,z,.05,2.64,2.75);
      box(interior,ivory,s*6.71,2.34,z,.09,2.64,.08);
    }
    box(interior,lights,s*3,4.43,0,1.6,.08,4.5);
    part(interior,tire,wood,s*5.95,.42,5.83,.41,.81,.41);
    for(let i=0;i<6;i++) oval(interior,"#398250",s*5.95,1.22,5.83,.17,.81,.21).rotation.z=i*.55;
  }
  box(interior,ink,0,1.55,6.85,2.6,3.1,.12);
  box(interior,wood,0,1.49,6.75,2.3,2.98,.11);
  oval(interior,metal,.8,1.4,6.63,.085,.085,.085);
  box(interior,accent,0,.02,5.8,3,.03,1.48);
  const label=texture(512,c=>{
    c.fillStyle=school?"#173e36":ink;c.fillRect(0,0,512,512);
    c.fillStyle="white";c.textAlign="center";c.font="bold 60px Arial";
    c.scale(1,3);
    c.fillText(school?"COSTA • 3 × 9 = ?":home?"COSTA VERA":type.toUpperCase(),256,106,450);
  });
  box(interior,wood,0,2.67,-6.83,5.68,2.14,.12);
  box(interior,home?windowMat:new T.MeshBasicMaterial({map:label}),0,2.67,-6.74,5.4,1.9,.12);
  const basket=home?groceries(interior,2.1,1.25,-5.7):null;
  if(home){
    furniture(wood,-4,-3.85,3.4,.52,4.6);
    box(interior,ivory,-4,.71,-3.85,3.35,.4,4.53);
    box(interior,"#53a7a5",-4,.9,-3.12,3.42,.19,3.26);
    box(interior,wood,-4,.79,-6.21,3.5,1.58,.22);
    for(let i=0;i<5;i++) box(interior,"#d1e8e2",-4,1,-1.7-i*.092,3.43,.013,.047);
    furniture(wood,-1.52,-5.62,1,.82,1);
    part(interior,tire,metal,-1.52,1.12,-5.62,.06,.65,.06);
    part(interior,tire,lights,-1.52,1.49,-5.62,.34,.43,.34);
    for(const x of [-4.84,-3.17]) oval(interior,"#fffaf7",x,1,-5.43,.74,.195,.42);
    furniture("#dec4a3",4,-5.9,5,1.1,1.4);
    box(interior,ivory,4,1.17,-5.9,5.1,.15,1.47);
    box(interior,ink,4,1.26,-5.9,1.6,.06,.99);
    for(const x of [2.2,3.4,4.6,5.8]){
      box(interior,wood,x,.56,-5.18,1.14,1.03,.07);
      box(interior,metal,x,.93,-5.12,.39,.04,.05);
      box(interior,ivory,x,2.73,-6.36,1.16,1.26,.78);
      box(interior,metal,x,2.29,-5.93,.31,.05,.07);
    }
    for(const x of [3.65,4.35]) part(interior,tire,metal,x,1.31,-5.9,.27,.03,.27);
    furniture(accent,4,2,2,.61,4.3);
    box(interior,accent,4.84,.94,2,.4,.82,4.3);
    for(const z of [.21,3.79]){
      box(interior,accent,4,.79,z,2,.45,.38);
      oval(interior,"#f0a755",4.35,.96,z<1 ? .75 : 3.25,.25,.41,.42).rotation.z=.34;
    }
    box(interior,"#d1af82",.9,.018,1,3.9,.025,4.3);
    furniture(wood,1.35,.8,1.15,.56,2);
    box(interior,ink,1.3,.61,.45,.72,.08,.51);
    part(interior,tire,ivory,1.51,.7,1.36,.129,.28,.129);
  } else {
    furniture(wood,0,-3.69,5.8,1.06,1.03);
    box(interior,ivory,0,1.12,-3.69,6,.12,1.22);
    const npc=person(school?1:2,school?"#55619d":accent);
    interior.add(npc);
    npc.position.set(0,0,-4.88);
    npc.rotation.y=pi;
    if(school){
      for(const x of [-3,3]) for(const z of [-.5,2.2]){
        furniture(wood,x,z,2.5,.8,.86);
        furniture(ink,x,z+.87,1,.53,.6);
        box(interior,ink,x,.74,z+1.12,1,.63,.1);
      }
    } else {
      for(const s of [-1,1]){
        furniture(wood,5.69*s,0,1,.32,7.5);
        for(let i=0;i<3;i++){
          box(interior,wood,5.69*s,.66+i*.73,0,1,.1,7.5);
          for(let j=0;j<9;j++){
            const item=["#da6135","#f3bd41","#387590","#7e9f46"][(i+j)%4];
            box(interior,item,s*5.69,.99+i*.73,j*.79-3.15,.64,.54,.64);
          }
        }
      }
    }
  }
  return {interior,walls,windowMat,basket};
}

function enterRoom(id,resume=false){
  const door=doors[id];
  if(!interiors.has(door.type)) interiors.set(door.type,makeRoom(door.type));
  room={...interiors.get(door.type),door};
  if(!resume) game.inside={id,x:0,z:3.5,angle:0};
  if(room.basket){
    const mine=door.index===game.home;
    if(mine){game.pantry+=game.baskets;game.baskets=0}
    room.basket.visible=mine && game.pantry>0;
  }
  queueStart();
  room.interior.add(player);
  yaw=game.inside.angle;
  pitch=.19;
  vertical=lookDelay=strikeTime=0;
  player.position.set(game.inside.x,.03,game.inside.z);
  notify(door.name);
  save();
}
function exitRoom(){
  game.angle=room.door.side>0?1.88:-1.26;
  yaw=game.angle;
  pitch=.29;
  room=null;
  delete game.inside;
  scene.add(player);
  vertical=0;
  player.position.set(game.x,.1,game.z);
  save();
}
function roomHint(){
  if(game.inside.z>4.55 && Math.abs(game.inside.x)<2.4) return "Sortir";
  if(room.door.type==="Résidence"){
    if(room.door.index!==game.home) return room.door.index>=0?"Emménager":"Visiter le logement";
    if(game.inside.x<-1.12 && game.inside.z<.3) return "Dormir 8 h";
    if(game.inside.x>1 && game.inside.z<-2.9) return game.pantry?"Cuisiner · "+game.pantry+" panier(s)":"Acheter un panier à l’épicerie";
    return "Lit à gauche · Cuisine à droite";
  }
  const close=game.inside.z<=-.86 && Math.abs(game.inside.x)<=4;
  if(room.door.type==="École") return close?"Suivre le cours":"Rejoindre la professeure";
  if(game.inside.wait>0) return "File d’attente · "+Math.ceil(game.inside.wait)+" s";
  return close?"Utiliser le comptoir":"Aller au comptoir";
}
function roomUse(){
  const p=game.inside,d=room.door;
  if(p.z>4.55 && Math.abs(p.x)<2.4) return exitRoom();
  if(d.type==="Résidence"){
    if(d.index<0) return notify("Logement privé · La sortie est sur le tapis vert");
    if(d.index!==game.home) return shopMenu(d);
    if(p.x<-1.12 && p.z<.3){
      advanceTime(480); game.energy=100;
      notify("Après 8 h de sommeil, ton énergie est à 100 %");
    } else if(p.x>1 && p.z<-2.9){
      if(!game.pantry) return notify("Rapporte un panier de l’épicerie");
      game.pantry--;game.wrappers++;
      room.basket.visible=game.pantry>0;
      advanceTime(35);game.food=100;save();notify("Repas préparé · Un emballage à jeter");
    } else return notify("Approche du lit à gauche ou de la cuisine au fond à droite");
    save();
    return;
  }
  if(p.z>-.86 || Math.abs(p.x)>4) return notify(roomHint()+" · Retourne à la porte pour sortir");
  if(d.type==="École"){
    menu(d.name,"<p>La professeure propose un calcul mental. Combien font 3 × 9 ?</p>");
    for(const answer of [24,27,36]) action(String(answer),()=>{
      dismiss();
      notify(answer===27?"Bravo, 3 × 9 = 27 !":"Essaie encore, additionne trois fois 9.");
    });
    return;
  }
  if(p.wait>0) return notify(roomHint());
  shopMenu(d);
}

function roomBlocked(x,z){
  return Math.max(Math.abs(x),Math.abs(z))>6.36 ||
    room.walls.some(b=>Math.abs(x-b.x)<b.w/2+.33 && Math.abs(z-b.z)<b.d/2+.33);
}

const ruins=[];
const rebuildMinutes=21*24*60;
function repairTime(ruin){
  const remaining=Math.ceil(ruin.until-clockMinutes());
  const days=Math.floor(remaining/1440);
  const hours=Math.floor(remaining%1440/60);
  return [days && days+" j",hours && hours+" h",remaining%60 && remaining%60+" min"].filter(Boolean).join(" ");
}
function setBuildingHeight(door,fraction){
  const scale=new T.Matrix4().makeScale(1,fraction,1);
  const transform=new T.Matrix4();
  for(const {instances,i,matrix} of door.parts){
    instances.setMatrixAt(i,transform.multiplyMatrices(scale,matrix));
    instances.instanceMatrix.needsUpdate=true;
    if(fraction===1) instances.boundingSphere=null;
  }
}
function collapseBuilding(door,until){
  const wall=door.wall;
  const debris=group(scene,wall.x,.1,wall.z);
  box(debris,"#74675b",0,.14,0,15,.28,14);
  for(let i=0;i<42;i++){
    const block=box(debris,["#988f85","#d4bd9f","#725b4f","#67676b"][i%4],
      (i%7-3)*2.05,.42+Math.random()*.61,(Math.floor(i/7)-2.5)*2.16,
      1.5+Math.random()*1.8,.4+Math.random()*.8,1+Math.random()*1.6);
    block.rotation.set(Math.random()-.5,i*1.72,Math.random()-.5);
  }
  for(const s of [-1,1]){
    box(debris,"#473f3d",4*s,1.35,2*s,.24,5.6,.24).rotation.z=s*.91;
    box(debris,"#ac9882",-4*s,1.2,4.7*s,4.2,2,.4).rotation.z=-s*.48;
  }
  wall.height=1.5;
  const ruin={door,debris,age:until?1:0,until:until ?? clockMinutes()+rebuildMinutes};
  door.ruin=ruin;
  ruins.push(ruin);
  if(until) setBuildingHeight(door,0);
  else {
    const fire=fires.find(f=>doors[f.id]===door);
    if(fire) fire.remaining=0;
    notify(door.name+" · Reconstruction dans 21 jours en jeu");
  }
}
function updateRuins(dt){
  for(let i=ruins.length-1;i>=0;i--){
    const r=ruins[i];
    if(clockMinutes()>=r.until){
      setBuildingHeight(r.door,1);
      r.door.wall.height=r.door.height;
      delete r.door.ruin;
      scene.remove(r.debris);
      ruins.splice(i,1);
    } else if(r.age<1){
      r.age=Math.min(1,r.age+dt*1.35);
      setBuildingHeight(r.door,1-r.age*r.age);
    }
  }
}

const litter=[],fires=[];
function dropTrash(p){
  const model=p.item==="drinks"?juicePack:p.item==="baskets" || p.item==="pantry"?groceries:null;
  const y=roadHeight(p.x,p.z);
  const mesh=model?model(scene,p.x,y+.1,p.z):box(scene,"#e1bb62",p.x,y+.24,p.z,.47,.27,.25);
  mesh.userData.item=p.item;
  mesh.rotation.y=p.x;
  litter.push(mesh);
}
function startFire(id,remaining=42){
  const d=doors[id];
  const flames=group(scene,d.x,0,d.z);
  const glow=new T.PointLight(0xff6028,12,8);
  glow.position.y=2;
  flames.add(glow);
  for(let i=0;i<12;i++){
    const color=i%2?"#ffbb34":"#f24e21";
    oval(flames,color,Math.sin(i*7)*2,1.3,Math.cos(i)*.45,.49,1.4,.48);
  }
  for(let i=0;i<6;i++) oval(flames,"#525258",0,3,0,1.26,1,1.12);
  fires.push({id,remaining,flames});
}
function updateFires(dt,t){
  for(const fire of [...fires]){
    fire.remaining-=dt;
    if(fire.remaining<=0){
      scene.remove(fire.flames);
      fires.splice(fires.indexOf(fire),1);
      continue;
    }
    fire.flames.children.forEach((obj,i)=>{
      if(!i) obj.intensity=15+5*Math.sin(13*t);
      else if(i<=12) obj.scale.y=1.27+.63*Math.sin(t*7+i);
      else {
        const rise=(t*2+i*1.52)%9;
        obj.position.set(rise*.22+Math.sin(i),rise+2.6,.6);
      }
    });
  }
}
function throwItem(label,p){
  const outside=room || game.driving;
  const add=(name,key)=>{
    action(name,()=>{
      game[key]--;
      if(room) room.basket.visible=game.pantry>0;
      dropTrash({...p,item:key});
      dismiss();save();notify("Objet jeté");
    }).disabled=!game[key] || litter.length>=40;
  };
  add("Jeter un emballage "+label,"wrappers");
  if(outside && game.drinks) add("Jeter un pack de jus "+label,"drinks");
  if(outside && (room?game.pantry:game.baskets)) add("Jeter un panier "+label,room?"pantry":"baskets");
}
function cityActions(){
  const door=nearDoor();
  const bin=bins.some(b=>!b.broken && distance(b,game)<3);
  const nearbyTrash=litter.findIndex(m=>distance(m.position,game)<3);
  menu("Actions",`<p>Paniers · ${game.baskets} sur toi, ${game.pantry} chez toi<br>Emballages · ${game.wrappers} à jeter, ${game.bag} ramassés</p>`);
  const home=atGarage() || !room && !game.driving && distance(game,places[game.home])<12;
  const remote=game.driving && (currentVehicle().model===boat || currentVehicle().model===plane);
  if(remote){
    action("Ranger et rentrer à la maison",()=>storeRide(game.ride),"À l’arrêt · Hors poursuite")
      .disabled=!!game.heat || Math.abs(speed)>2 || transport().y>0 || !!transport().landing || !!transport().wreck;
  }
  if(home) action("Garage de la maison",homeGarage,game.heat?"Indisponible pendant une poursuite":"Ranger ou sortir un véhicule").disabled=!!game.heat;
  else if(!remote) action("Garage de la maison",()=>{route=garagePoint();dismiss()},"Afficher sur le GPS");
  if(game.meals) action("Manger un plat · "+game.meals,()=>{
    game.meals--;game.wrappers++;game.food=100;
    dismiss();save();notify("Repas terminé · Un emballage à jeter");
  });
  if(game.drinks) action("Boire du jus · "+game.drinks+" pack(s)",()=>{
    game.drinks--;game.wrappers++;
    game.energy=Math.min(100,game.energy+15);
    dismiss();save();notify("Énergie +15 · Un emballage à jeter");
  });
  if(room){
    action("Sortir du bâtiment",()=>{exitRoom();dismiss()});
    const d=room.door;
    if(d.index===game.home){
      throwItem("par la fenêtre",{x:d.x+2,z:d.z+d.side*1.6});
    }
    if(isShop(d)) theftOption(d);
    if(isShop(d) || d.type==="Résidence" && d.index!==game.home){
      const empty=game.raids[game.inside.id]===game.day;
      action(isShop(d)?"Voler la caisse et un panier":"Cambrioler",()=>raid(),empty?"Déjà vidé aujourd’hui":"Déclenche une poursuite").disabled=empty;
    }
  }
  else if(!game.driving){
    const parcel=nearParcel(),juice=parcel%2===1;
    if(parcel>=0) action(juice?"Voler le pack de jus":"Voler le panier",()=>{
      game.looted[parcel]=true;
      parcels[parcel].visible=false;
      if(juice) game.drinks++; else game.baskets++;
      dismiss();alarm(juice?"Jus volé":"Panier volé");save();
    });
    if(nearFence()){
      const section=closestPanel(panels,game);
      if(!section.open) action("Casser la clôture",()=>{
        breakFence(section);dismiss();alarm("Clôture brisée");save();
      },game.breaker?"Utiliser le brise-clôture":"Brise-clôture vendu au garage").disabled=!game.breaker;
    }
    if(nearFence() && game.pass!==game.day){
      action("Pass visiteur · 45 €",()=>{
        game.pass=game.day;game.cash-=45;dismiss();save();
        notify("Accès autorisé pour la journée · Avance en sautant");
      },"Temples et aéroports · Jusqu’à minuit").disabled=game.cash<45 || !!game.heat;
    }
    if(door && !door.ruin){
      const id=doors.indexOf(door);
      const active=fires.find(f=>f.id===id);
      if(active) action("Éteindre le feu",()=>{active.remaining=0;dismiss()});
      else if(door.type!=="École") action("Déclencher un incendie",()=>{
        startFire(id);
        dismiss();
      },door.name).disabled=fires.length>=3;
    }
    if(nearbyTrash>=0) action("Ramasser le déchet",()=>{
      scene.remove(litter.splice(nearbyTrash,1)[0]);
      game.bag++;dismiss();save();
    });
    if(bin && (game.bag || game.wrappers)) action("Vider le sac dans la poubelle",()=>{
      game.bag=game.wrappers=0;dismiss();save();notify("Déchets triés");
    });
    throwItem("au sol",{x:game.x-Math.sin(game.angle),z:game.z-Math.cos(game.angle)});
    action("Essayer le char",startTrial,"Stand de tir gratuit · Retour sur place").disabled=!!game.heat || shots.length>0;
  }
  if(game.driving && !currentVehicle().model){
    const v=transport();
    throwItem("par la fenêtre",{x:wrap(v.x-1.6*Math.cos(v.angle)),z:wrap(v.z+1.6*Math.sin(v.angle))});
  }
  if(game.driving) action("Carburant · "+Math.ceil(transport().fuel)+" %",serviceMenu);
  action("Réserver une place",parkingMenu);
  action("Chercher un véhicule",vehicleMap);
  action("Retour",dismiss);
}

