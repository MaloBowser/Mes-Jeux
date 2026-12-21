"use strict";

const $ = id=>document.getElementById(id);
const icons = {
  pause:"M8 5v14H6V5zm8 0v14h2V5z",
  jump:"M12 18V3M5 10l7-7 7 7M4 21h16",
  fist:"M6 21v-3l-3-5V9a2 2 0 0 1 4 0v2H6m1-2V5a2 2 0 0 1 4 0v4m0-4V4a2 2 0 0 1 4 0v5m0-3a2 2 0 0 1 4 0v3a2 2 0 0 1 3 2v3l-4 4v3H6M7 11h6v2l-4 2",
  reverse:"M5 10l7 7 7-7M5 4l7 7 7-7",
  gas:"M5 20l7-7 7 7M5 13l7-7 7 7",
  brake:"M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0M3 6q-4 6 0 12m18-12q4 6 0 12M12 9v3m0 3h.1",
  left:"M20 12H4m7-7-7 7 7 7",
  right:"m9 5 7 7-7 7",
  close:"m6 6 12 12M6 18 18 6",
  plus:"M12 4v16M4 12h16",
  play:"M5 3 21 12 5 21Z",
  keys:"M2 5h20v14H2zM5 9h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M5 12h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M8 15h8",
  sound:"M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14",
  mute:"M3 9h4l5-4v14l-5-4H3zM16 9l6 6m-6 0 6-6",
  full:"M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  gear:"M10 2h4l.7 2.7 2 .9 2.5-1.3 2.1 3.5-2 2 .3 2.1 2.3 1.8-1.3 3.8-2.9-.1-1.6 1.5-.3 2.7-4 .5-1.2-2.6-2-.7-2.4 1.4-2.7-3 1.5-2.4-.5-2.1-2.6-1.4 1-4 2.7-.2L7 5.6 7.3 3z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0"
};
function icon(key){
  return `<svg viewBox="0 0 24 24" fill="${key==="play"?"currentColor":"none"}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[key]}"/></svg>`;
}
document.querySelectorAll("i").forEach(i=>i.innerHTML=icon(i.dataset.icon));
const panel=$("panel"), content=$("content");
let saveKey="costa-vera-v1";
const held=new Set();
let touchMode=matchMedia("(pointer: coarse)").matches;
document.body.classList.toggle("mobile",touchMode);
window.addEventListener("pointerdown",e=>{
  if(!touchMode && e.pointerType==="touch"){
    touchMode=true;
    document.body.classList.add("mobile");
  }
});
const stick={id:null,x:0,y:0};
const pedals=new Map();
let cameraDrag=null;
let game,player,vehicle,choice=0,home=0,route=null;
let yaw=0,pitch=.29,speed=0,phase=0,vertical=0,collisionDelay=0,lookDelay=0;
let strikeTime=0;
let pursuit=[],caught=0,previous=0,saveElapsed=0,hudElapsed=0;
let volume=.4,sensitivity=.007,context,motor,siren,master;
let notification,storageOk=true;
try{
  const profile=localStorage.getItem("malo.activeProfile");
  if(profile) saveKey="malo.profileData."+profile+"."+saveKey;
}catch{storageOk=false}
const jobs=[
  {name:"Le dernier colis",pay:220,steps:[[7,"Récupère le colis"],[4,"Dépose le colis"],[2,"Livre le courrier"]]},
  {name:"Un taxi pour la plage",pay:310,steps:[[8,"Prends la cliente en voiture"],[3,"Dépose-la au café"]],drive:true},
  {name:"Tournée des quartiers",pay:450,steps:[[6,"Pars du garage"],[5,"Passe au studio"],[9,"Passe au parc"],[8,"Rejoins l’hôtel"]],drive:true},
  {name:"Les bonnes adresses",pay:180,steps:[[3,"Commande un repas"],[5,"Choisis une tenue"],[9,"Retrouve tes amis"]]},
  {name:"Sur les ondes",pay:380,steps:[[12,"Récupère le micro"],[11,"Enregistre la fête"],[12,"Rapporte le reportage"]]},
  {name:"La navette du port",pay:490,drive:true,steps:[[13,"Prends les voyageurs"],[10,"Rejoins les voiliers"],[8,"Dépose les bagages"]]},
  {name:"Le grand vernissage",pay:420,steps:[[5,"Récupère les costumes"],[12,"Invite l’équipe radio"],[13,"Installe l’exposition"]]},
  {name:"Pique-nique à Luna",pay:260,steps:[[4,"Récupère le panier"],[3,"Prends les boissons"],[11,"Retrouve le groupe sous la roue"]]}
];

function notify(text){
  $("toast").textContent=text;
  $("toast").hidden=false;
  clearTimeout(notification);
  notification=setTimeout(()=>$("toast").hidden=true,3600);
}
function readSave(){
  try{
    const data=JSON.parse(localStorage.getItem(saveKey));
    if(data && profiles[data.person] && [0,1,2].includes(data.home) &&
       [data.x,data.z,data.car?.x,data.car?.z,data.cash,data.minutes].every(Number.isFinite)){
      if(data.mission) delete data.mission.remaining;
      if(!data.patrolVersion) data.heat=data.escape=0;
      return data;
    }
  }catch{storageOk=false}
  return null;
}
function save(){
  if(!game) return;
  try{
    localStorage.setItem(saveKey,JSON.stringify(game));
  }catch{
    notify("Sauvegarde indisponible dans ce navigateur");
    storageOk=false;
  }
}
function fresh(){
  const p=places[home];
  return {person:choice,home,x:p.x,z:p.z+2,angle:1.88,car:{x:p.x-2,z:p.z+5,angle:pi/2},
    driving:false,paint:"#d73619",shirt:profiles[choice].shirt,boost:false,
    cash:650,food:90,energy:95,minutes:16*60+45,day:1,heat:0,escape:0,
    mission:null,done:[],patrolVersion:2};
}
function menu(title,html,wide=false){
  held.clear();
  releaseTouches();
  silence();
  $("heading").textContent=title;
  content.innerHTML=html;
  panel.classList.toggle("wide",wide);
  if(!panel.open) panel.showModal();
  panel.scrollTop=0;
}
function action(name,fn,note="",primary=false){
  const button=document.createElement("button");
  button.className=primary?"primary":"option";
  button.innerHTML=`<span>${name}${note?`<small>${note}</small>`:""}</span>${icon("right")}`;
  button.onclick=fn;
  content.append(button);
  return button;
}
function dismiss(){panel.close()}
$("close").onclick=dismiss;
panel.onclose=()=>{previous=performance.now()};
function selectCard(house=false){
  const list=house?places.slice(0,3):profiles;
  const details=house?["Front de mer","Centre-ville","Quartier nord"]:["Chemise tropicale","Veste écarlate","Sweat safran"];
  menu(house?"Choisis ton logement":"Choisis ton personnage",
    '<div class="choices">'+list.map((p,i)=>`<button class="card" aria-pressed="${(house?home:choice)===i}">
      <div style="--pos:${i*50}% ${house?100:0}%"></div><b>${p.name}<small>${details[i]}</small></b></button>`).join("")+'</div>',true);
  const cards=[...content.querySelectorAll(".card")];
  cards.forEach((card,i)=>card.onclick=()=>{
    if(house) home=i; else choice=i;
    cards.forEach(c=>c.setAttribute("aria-pressed",c===card));
  });
  if(house && readSave()) content.insertAdjacentHTML("beforeend","<p>Commencer remplacera ta partie précédente.</p>");
  action(house?"Commencer":"Continuer",()=>house?launch(fresh()):selectCard(true),"",true);
  if(house) action("Retour aux personnages",()=>selectCard());
}
function controls(){
  const rows=touchMode ? [
    ["Marcher","Joystick gauche"],["Courir","Pousser à fond"],
    ["Tourner la caméra","Glisser sur le décor"],["Braquer","Joystick gauche"],
    ["Conduire","Maintenir une pédale"],["Carte et GPS","Toucher le radar"],
    ["Missions","Toucher l’objectif"]
  ] : [
    ["Se déplacer ou conduire","ZQSD / WASD / flèches"],
    ["Tourner la caméra","Glisser la souris"],
    ["Tourner la vue à pied","C / V"],
    ["Courir","Maj"],["Sauter ou freiner","Espace"],["Monter ou descendre","F"],
    ["Frapper à pied","R"],["Interagir à proximité","E"],["Carte et GPS","M"],["Missions","J"],["Pause","Échap"]
  ];
  menu("Commandes",rows.map(([label,key])=>`<div class="row">${label}<kbd>${key}</kbd></div>`).join("")+
    "<p>La police intervient si tu frappes ou renverses un piéton. Reste hors de vue ou à plus de 55 m pendant 6 secondes pour la semer.</p>");
  action(game?"Retour en jeu":"Retour",dismiss);
}
function settings(){
  menu("Paramètres",`<label>Volume<input id="volume" type="range" min="0" max="100" value="${volume*100}"></label>
    <label>Sensibilité de la caméra<input id="sens" type="range" min="2" max="15" value="${sensitivity*1000}"></label>
    <label>Ombres dynamiques<input type="checkbox" id="shadows" ${shadows?"checked":""}></label>`);
  $("volume").oninput=e=>setVolume(e.target.value/100);
  $("sens").oninput=e=>sensitivity=e.target.value/1000;
  $("shadows").onchange=e=>{
    shadows=e.target.checked;
    if(renderer) renderer.shadowMap.enabled=shadows;
  };
  action("Terminé",dismiss,"",true);
}
let shadows=!touchMode;
function pause(){
  save();
  menu("Pause",`<p>${profiles[game.person].name} · Jour ${game.day} · ${places[game.home].name}</p>`);
  action("Reprendre",dismiss,"",true);
  action("Carte",showMap);
  action("Missions",missions);
  action("Commandes",controls);
  action("Paramètres",settings);
  if(touchMode && document.fullscreenEnabled){
    action(document.fullscreenElement?"Quitter le plein écran":"Plein écran",()=>{
      $("full").click();
      dismiss();
    });
  }
  action("Retour à la maison",()=>{
    if(game.heat) return;
    const p=places[game.home];
    Object.assign(game,{x:p.x,z:p.z+2,driving:false});
    Object.assign(game.car,{x:p.x-2,z:p.z+5,angle:pi/2});
    speed=0; yaw=1.88; vertical=0; player.position.y=.1;
    advanceTime(30); save(); dismiss();
  },game.heat?"Indisponible pendant une poursuite":"Avec la voiture · 30 min").disabled=!!game.heat;
  action("Menu principal",()=>{save();location.reload()},storageOk?"Partie sauvegardée":"Sauvegarde indisponible");
}

function tone(type){
  const node=context.createOscillator(),gain=context.createGain();
  node.type=type;
  gain.gain.value=0;
  node.connect(gain).connect(master);
  node.start();
  return {node,gain:gain.gain};
}
function audioStart(){
  if(!window.AudioContext) return;
  if(!context){
    context=new AudioContext();
    master=context.createGain();
    master.connect(context.destination);
    master.gain.value=volume;
    motor=tone("triangle");
    siren=tone("sine");
  }
  context.resume();
}
function silence(){
  if(!context) return;
  motor.gain.value=siren.gain.value=0;
}
function setVolume(value){
  volume=value;
  $("sound").innerHTML=icon(value?"sound":"mute");
  if(master) master.gain.value=value;
}
function soundFrame(){
  if(!context) return;
  motor.node.frequency.value=44+Math.abs(speed)*3.1;
  motor.gain.value=game.driving ? .18 : 0;
  siren.node.frequency.value=690+210*Math.sin(context.currentTime*6);
  siren.gain.value=game.heat ? .042*clamp(1-distance(patrolCar.position,pos())/65,0,1) : 0;
}
$("sound").onclick=()=>{audioStart();setVolume(volume?0:.4)};
$("full").hidden=!document.fullscreenEnabled;
$("full").onclick=async()=>{
  try{
    if(document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{notify("Plein écran indisponible")}
};
document.querySelector(".controls").onclick=controls;
document.querySelector(".settings").onclick=settings;
$("restart").onclick=()=>selectCard();
if(readSave()){
  $("start").querySelector("span").textContent="Reprendre";
  $("restart").hidden=false;
}
$("start").onclick=()=>{
  const data=readSave();
  if(data) launch(data); else selectCard();
};

async function launch(data){
  audioStart();
  menu("Costa Vera","<p>Chargement de la ville…</p>");
  try{
    await buildWorld();
    if(!data.patrolVersion){
      // The former shoreline now crosses the new city blocks.
      for(const p of [data,data.car]){
        if(!blocked(p.x,p.z,p===data ? .35 : 1.9)) continue;
        if(Math.abs(p.x)>Math.abs(p.z)) p.x=Math.sign(p.x)*160;
        else p.z=Math.sign(p.z)*160;
      }
      if(distance(data,data.car)<1.7) data.driving=true;
      data.patrolVersion=2;
    }
    renderer.shadowMap.enabled=shadows;
    player=person(data.person,data.shirt);
    player.position.set(data.x,.1,data.z);
    player.rotation.y=data.angle;
    vehicle=car(data.paint);
    const headlights=new T.SpotLight(0xffefd8,0,42,.49,.5,1.35);
    headlights.position.set(0,.71,-2.36);
    headlights.target.position.set(0,0,-12);
    vehicle.add(headlights,headlights.target);
    vehicle.userData.headlights=headlights;
    game=data;
    animateCity(0,pos());
    yaw=game.driving?game.car.angle:game.angle;
    if(game.heat) dispatch();
    $("title").hidden=true;
    $("world").hidden=$("hud").hidden=false;
    $("name").textContent=profiles[game.person].name;
    dismiss();
    previous=performance.now();
    save();
    frame(previous);
  }catch(error){
    console.error(error);
    menu("Chargement impossible","<p>La 3D nécessite WebGL. Ouvre le jeu dans Edge ou Chrome avec l’accélération graphique activée.</p>");
  }
}

const pos=()=>game.driving?game.car:game;
function advanceTime(minutes){
  game.minutes+=minutes;
  game.day+=Math.floor(game.minutes/1440);
  game.minutes%=1440;
  game.food=Math.max(0,game.food-minutes*.075);
  game.energy=Math.max(0,game.energy-minutes*.057);
}
function target(){
  const m=game.mission;
  return m?jobs[m.id].steps[m.step][0]:null;
}
function missions(){
  menu("Missions",`<p>${game.done.length} / ${jobs.length} terminées · Solde ${game.cash} €</p>`);
  if(game.mission){
    const m=game.mission;
    action(jobs[m.id].name,dismiss,jobs[m.id].steps[m.step][1]+" · "+places[target()].name);
    action("Abandonner la mission",()=>{game.mission=null;save();missions()});
    return;
  }
  jobs.forEach((job,id)=>{
    action(job.name+(game.done.includes(id)?" ✓":""),()=>{
      game.mission={id,step:0};
      route=null; save(); dismiss();
    },job.steps.map(([i])=>places[i].name).join(" → ")+
      (job.drive?" · En voiture":"")+" · "+job.pay+" €");
  });
}
function progress(){
  const m=game.mission;
  const job=jobs[m.id];
  m.step++;
  if(m.step===job.steps.length){
    game.cash+=job.pay;
    if(!game.done.includes(m.id)) game.done.push(m.id);
    game.mission=null;
    notify(job.name+" · Mission terminée ! +"+job.pay+" €");
  } else notify(job.steps[m.step][1]+" · "+places[target()].name);
  save();
}
function nearby(){
  const location=pos();
  return places.findIndex(p=>distance(location,p)<(game.driving?8:4.5));
}
function interact(){
  const i=nearby();
  if(i<0) return;
  if(game.heat) return notify("Attends la fin de la poursuite");
  const m=game.mission;
  const objective=i===target();
  const shopping=objective && m.id===3 && i!==9;
  if(objective && !shopping){
    if(jobs[m.id].drive && !game.driving) return notify("Reviens au volant de ta voiture");
    if(Math.abs(speed)>2) return notify("Arrête la voiture");
    progress();
    return;
  }
  if(game.driving) return notify(touchMode?"Descends de voiture pour entrer":"Descends de voiture avec F");
  const p=places[i];
  menu(p.name,`<p>${p.type} · ${game.cash} € disponibles</p>`);
  function buy(label,cost,apply){
    action(label,()=>{
      game.cash-=cost;
      apply();
      dismiss();
      if(shopping) progress(); else notify(label+(cost?" · −"+cost+" €":""));
      save();
    },cost?cost+" €":"Gratuit").disabled=game.cash<cost;
  }
  if(i<3){
    if(game.home!==i){
      buy("Emménager ici",300,()=>game.home=i);
    } else {
      buy("Dormir 8 heures",0,()=>{advanceTime(480);game.energy=100});
      buy("Préparer un repas",0,()=>{advanceTime(35);game.food=100});
    }
  } else if(i===3 || i===4){
    buy(i===3?"Plat du jour":"Panier de courses",i===3?18:12,()=>game.food=100);
    buy(i===3?"Jus de mangue":"Fruits frais",5,()=>{
      game.food=Math.min(100,game.food+24);
      game.energy=Math.min(100,game.energy+18);
    });
  } else if(i===5 || i===6){
    const outfit=i===5;
    for(const [name,color] of [["Bleu lagon","#197a9f"],["Rouge corail","#df3925"],["Sable","#f2debc"],["Noir carbone","#232632"]]){
      buy((outfit?"Tenue · ":"Peinture · ")+name,outfit?45:95,()=>{
        if(outfit){game.shirt=color;player.userData.clothes.color.set(color)}
        else {game.paint=color;vehicle.userData.body.color.set(color)}
      });
    }
    if(!outfit && !game.boost) buy("Améliorer le moteur",530,()=>game.boost=true);
  } else if(i===9 || i===11) {
    buy("Se reposer 1 heure",0,()=>{advanceTime(60);game.energy=Math.min(100,game.energy+38)});
  } else {
    action("Voir les missions",missions);
  }
  if(shopping && game.cash<(i===3?5:45)){
    buy(i===3?"Retirer le repas prépayé":"Retirer la tenue prépayée",0,()=>{
      if(i===3) game.food=100;
      else {
        game.shirt="#197a9f";
        player.userData.clothes.color.set(game.shirt);
      }
    });
  }
  action("Repartir",dismiss);
}

function destination(){
  if(route!==null) return route;
  const id=target();
  return id===null?null:places[id];
}
function drawMap(canvas,full){
  const c=canvas.getContext("2d"),n=canvas.width,scale=n/(full?mapWidth:164);
  const center=full?{x:0,z:0}:pos();
  const X=x=>n/2+(x-center.x)*scale, Y=z=>n/2+(z-center.z)*scale;
  c.fillStyle="#206077";c.fillRect(0,0,n,n);
  function rect(x,z,w,d,color){
    c.fillStyle=color;
    c.fillRect(X(x-w/2),Y(z-d/2),w*scale,d*scale);
  }
  rect(0,0,edge*2,edge*2,"#58686d");
  for(const r of roads){
    rect(r,0,13,edge*2-12,"#202d3b");
    rect(0,r,edge*2-12,13,"#202d3b");
  }
  for(const b of obstacles) if(b.halfX>1) rect(b.x,b.z,b.halfX*2,b.halfZ*2,"#43525d");
  function marker(p,color,r,label=""){
    c.beginPath();c.arc(X(p.x),Y(p.z),r,0,2*pi);
    c.fillStyle=color;c.fill();c.strokeStyle="#0d1b26";c.lineWidth=2;c.stroke();
    if(label){
      c.textAlign="center";c.fillStyle="#081729";c.font="bold "+(r+3)+"px Arial";
      c.fillText(label,X(p.x),Y(p.z)+r*.45);
    }
  }
  const dest=destination();
  if(dest){
    c.beginPath();c.moveTo(X(pos().x),Y(pos().z));c.lineTo(X(dest.x),Y(dest.z));
    c.strokeStyle="#ffbf50";c.lineWidth=4;c.setLineDash([6,6]);c.stroke();c.setLineDash([]);
    marker(dest,"#ffbc4c",full?21:15);
  }
  places.forEach((p,i)=>marker(p,i===game.home?"#65efb9":"#fff",full?15:10,full?String(i+1):i===game.home?"H":""));
  if(!game.driving) marker(game.car,"#6bd4ff",full?12:9,"V");
  for(const cop of pursuit) marker(cop.officer.visible?cop.officer.position:cop,"#ff4054",9);
  c.save();
  c.translate(X(pos().x),Y(pos().z));c.rotate(-yaw);
  c.beginPath();c.moveTo(0,-16);c.lineTo(12,13);c.lineTo(0,8);c.lineTo(-12,13);c.closePath();
  c.fillStyle="#ff6743";c.fill();c.strokeStyle="white";c.lineWidth=3;c.stroke();c.restore();
  c.font="bold 22px Arial";c.fillStyle="white";c.fillText("N",n/2,27);
}
function showMap(){
  menu("Carte de Costa Vera",`<div id="plan"><canvas id="cityMap" width="760" height="760"></canvas><div id="places"></div></div>
    <small>Choisis un lieu ou clique sur la carte pour placer le GPS. V · Voiture</small>`,true);
  drawMap($("cityMap"),true);
  places.forEach((p,i)=>{
    const b=document.createElement("button");
    b.textContent=(i+1)+" · "+p.name+(i===game.home?" · Chez toi":"");
    b.onclick=()=>{route=p;dismiss()};
    $("places").append(b);
  });
  $("cityMap").onclick=e=>{
    const point=v=>clamp((v/e.target.clientWidth-.5)*mapWidth,3-edge,edge-3);
    route={name:"Repère",x:point(e.offsetX),z:point(e.offsetY)};
    dismiss();
  };
  if(!game.driving) action("Retrouver ma voiture",()=>{route=game.car;dismiss()});
  if(route) action("Retirer le repère",()=>{route=null;dismiss()});
}
$("radar").onclick=$("mapKey").onclick=showMap;
$("task").onclick=$("jobsKey").onclick=missions;
$("pauseKey").onclick=pause;

function enterCar(){
  const car=game.car;
  if(!game.driving){
    if(distance(game,car)>4.4) return notify("Approche-toi de ta voiture, indiquée par V");
    caught=strikeTime=0;
    game.driving=true; yaw=car.angle; pitch=.32; vertical=0;
    if(route===car) route=null;
  } else {
    if(Math.abs(speed)>2) return notify("Freine avant de descendre");
    for(const side of [0,pi,pi/2,-pi/2]){
      const x=car.x+Math.cos(car.angle+side)*2.65,z=car.z-Math.sin(car.angle+side)*2.65;
      if(blocked(x,z,.38)) continue;
      Object.assign(game,{x,z,angle:car.angle,driving:false});
      player.position.y=.1; speed=caught=0;
      break;
    }
    if(game.driving) notify("Gare-toi dans un endroit plus dégagé");
  }
  releaseTouches();
  updateHud();
  save();
}

const down=(...keys)=>keys.some(k=>held.has(k));
window.addEventListener("keydown",e=>{
  if(!game || panel.open || e.ctrlKey || e.metaKey || e.altKey) return;
  const code=e.key.toLowerCase();
  if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(code)) e.preventDefault();
  held.add(code);
  if(e.repeat) return;
  if(code==="escape"){
    e.preventDefault();
    pause();
  }
  if(code==="m") showMap();
  if(code==="j") missions();
  if(code==="f") enterCar();
  if(code==="e") interact();
  if(code==="r") hit();
  if(code===" ") jump();
});
window.addEventListener("keyup",e=>held.delete(e.key.toLowerCase()));
window.addEventListener("blur",()=>{if(game && !panel.open) pause()});
window.addEventListener("pagehide",save);
document.addEventListener("visibilitychange",()=>{
  if(document.hidden && game && !panel.open) pause();
});

function hit(){
  if(!game.driving && strikeTime<=0) strikeTime=.46;
}
function jump(){
  if(!game.driving && player.position.y<=.11) vertical=5;
}
function moveStick(x,y){
  const length=Math.hypot(x,y);
  const scale=length<.16 ? 0 : 1/Math.max(1,length);
  stick.x=x*scale;
  stick.y=y*scale;
  $("stick").firstElementChild.style.transform=`translate(${stick.x*74}%,${stick.y*74}%)`;
}
function releaseTouches(){
  cameraDrag=null;
  stick.id=null;
  moveStick(0,0);
  for(const button of pedals.values()) button.classList.remove("pressed");
  pedals.clear();
}
window.addEventListener("resize",releaseTouches);
$("stick").onpointerdown=e=>{
  if(stick.id!==null) return;
  stick.id=e.pointerId;
  e.currentTarget.setPointerCapture(e.pointerId);
  trackStick(e);
};
function trackStick(e){
  if(e.pointerId!==stick.id) return;
  const rect=e.currentTarget.getBoundingClientRect();
  moveStick((e.clientX-rect.left)*2/rect.width-1,(e.clientY-rect.top)*2/rect.height-1);
}
$("stick").onpointermove=trackStick;
$("pedals").onpointerdown=e=>{
  const button=e.target.closest("button");
  if(!button) return;
  button.setPointerCapture(e.pointerId);
  pedals.set(e.pointerId,button);
  button.classList.add("pressed");
};
function pressing(id){
  for(const button of pedals.values()) if(button.id===id) return true;
  return false;
}
function releasePointer(e){
  const id=e.pointerId;
  if(id===stick.id){
    stick.id=null;
    moveStick(0,0);
  }
  if(id===cameraDrag?.id) cameraDrag=null;
  const button=pedals.get(id);
  if(button){
    pedals.delete(id);
    if(!pressing(button.id)) button.classList.remove("pressed");
  }
}
for(const name of ["pointerup","pointercancel","lostpointercapture"]){
  window.addEventListener(name,releasePointer);
}
$("hit").onpointerdown=hit;
$("jump").onpointerdown=jump;
$("ride").onclick=enterCar;
$("use").onclick=interact;
$("world").onpointerdown=e=>{
  if(cameraDrag) return;
  $("world").setPointerCapture(e.pointerId);
  cameraDrag={id:e.pointerId,x:e.clientX,y:e.clientY};
};
$("world").onpointermove=e=>{
  if(cameraDrag?.id!==e.pointerId || panel.open) return;
  yaw-=(e.clientX-cameraDrag.x)*sensitivity;
  pitch=clamp(pitch+(e.clientY-cameraDrag.y)*sensitivity*.7,.04,.95);
  cameraDrag.x=e.clientX;
  cameraDrag.y=e.clientY;
  lookDelay=1.5;
};

// Shortest paths on a four-metre grid keep patrol cars out of buildings.
const gridRadius=edge/4-1, gridSize=gridRadius*2+1, gridCells=gridSize*gridSize;
const openCell=new Uint8Array(gridCells),nextCell=new Int32Array(gridCells);
const cellX=i=>(i%gridSize-gridRadius)*4, cellZ=i=>(Math.floor(i/gridSize)-gridRadius)*4;
const cell=p=>clamp(Math.round(p.x/4)+gridRadius,0,gridSize-1)+gridSize*clamp(Math.round(p.z/4)+gridRadius,0,gridSize-1);
let lastCell=-1;
function patrolPaths(target){
  const start=cell(target);
  if(start===lastCell) return;
  if(lastCell<0){
    for(let i=0;i<gridCells;i++) openCell[i]=!blocked(cellX(i),cellZ(i),1.3);
  }
  lastCell=start;
  nextCell.fill(-1);
  nextCell[start]=start;
  const queue=[start];
  for(let head=0;head<queue.length;head++){
    const i=queue[head];
    for(const n of [i-1,i+1,i-gridSize,i+gridSize]){
      if(!openCell[n] || nextCell[n]!==-1 || Math.abs(cellX(i)-cellX(n))>4) continue;
      nextCell[n]=i;
      queue.push(n);
    }
  }
}
let patrolCar, patrolOfficer;
function dispatch(){
  if(pursuit.length) return;
  let p=null;
  for(const x of roads) for(const z of roads){
    const d=distance(pos(),{x,z});
    if(d>32 && (!p || d<p.d)) p={x,z,d};
  }
  patrolCar ??= car("#edf1fa",true);
  patrolOfficer ??= person(0,"#294364",true);
  patrolCar.visible=true;
  patrolOfficer.visible=false;
  patrolCar.position.set(p.x,.06,p.z);
  pursuit.push({x:p.x,z:p.z,mesh:patrolCar,officer:patrolOfficer,goal:-1,
    lastSeen:{x:pos().x,z:pos().z},exitTime:0});
}

function checkPedestrians(origin){
  const sin=Math.sin(origin.angle),cos=Math.cos(origin.angle);
  for(const a of walkers){
    if(a.down || !a.mesh.visible) continue;
    const dx=a.mesh.position.x-origin.x, dz=a.mesh.position.z-origin.z;
    const forward=-dx*sin-dz*cos, lateral=dx*cos-dz*sin;
    if(game.driving){
      if(Math.abs(lateral)>1.11 || Math.abs(forward)>2.38) continue;
      speed*=.89;
    } else {
      if(forward<0 || Math.abs(lateral)>.78 || Math.hypot(dx,dz)>1.65) continue;
    }
    a.down=3;
    game.escape=0;
    if(collisionDelay<=0 || !game.heat){
      collisionDelay=5;
      game.heat=1;
      dispatch();
      notify("Piéton touché · Patrouille en route");
    }
    if(!game.driving) break;
  }
}

function endChase(busted){
  if(busted){
    const fine=Math.min(game.cash,90);
    game.cash-=fine;
    speed=0;
    advanceTime(90);
    notify("Amende de "+fine+" €"+(game.mission?" · Mission conservée":""));
  } else notify("Tu as semé la police");
  patrolCar.visible=patrolOfficer.visible=false;
  pursuit=[];
  game.heat=game.escape=caught=0;
  save();
}

function clearSight(a,b){
  const dx=b.x-a.x,dz=b.z-a.z;
  for(const wall of obstacles){
    if(wall.height<2 || wall.halfX<1) continue;
    const left=(wall.x-wall.halfX-a.x)/(dx||1e-8);
    const right=(wall.x+wall.halfX-a.x)/(dx||1e-8);
    const front=(wall.z-wall.halfZ-a.z)/(dz||1e-8);
    const back=(wall.z+wall.halfZ-a.z)/(dz||1e-8);
    const start=Math.max(0,Math.min(left,right),Math.min(front,back));
    const end=Math.min(1,Math.max(left,right),Math.max(front,back));
    if(start<end) return false;
  }
  return true;
}

function leavePatrol(cop){
  const angle=cop.mesh.rotation.y;
  for(const side of [-1,1]){
    const x=cop.x+Math.cos(angle)*1.5*side,z=cop.z-Math.sin(angle)*1.5*side;
    if(blocked(x,z,.35)) continue;
    cop.officer.position.set(x,.1,z);
    cop.officer.visible=true;
    cop.goal=-1;
    return;
  }
}

function police(dt,t){
  if(!game.heat) return;
  const cop=pursuit[0], foot=cop.officer.visible;
  const agent=foot?cop.officer.position:cop;
  const d=distance(agent,pos());
  const seen=d<55 && clearSight(agent,pos());
  if(seen){
    cop.lastSeen.x=pos().x;
    cop.lastSeen.z=pos().z;
  }
  game.escape=seen?0:game.escape+dt;
  cop.mesh.userData.flash.forEach((m,i)=>m.color.set(Math.floor(t*8)%2===i?0xffffff:i?0x006aff:0xff0022));
  if(!game.driving && !foot && seen && d<11){
    cop.exitTime+=dt;
    if(cop.exitTime>=.85) leavePatrol(cop);
  } else {
    cop.exitTime=0;
    const goal=cop.lastSeen;
    patrolPaths(goal);
    if(cop.goal<0 || Math.hypot(cellX(cop.goal)-agent.x,cellZ(cop.goal)-agent.z)<.25){
      cop.goal=nextCell[cell(agent)];
    }
    const direct=distance(agent,goal)<6 || cop.goal<0 || cop.goal===lastCell;
    const dx=(direct?goal.x:cellX(cop.goal))-agent.x;
    const dz=(direct?goal.z:cellZ(cop.goal))-agent.z;
    const angle=Math.atan2(-dx,-dz);
    const step=Math.min(Math.hypot(dx,dz),dt*(foot?4.4:12));
    const x=agent.x-step*Math.sin(angle),z=agent.z-step*Math.cos(angle);
    const moving=distance(agent,goal)>(foot ? .86 : 3.3) && !blocked(x,z,foot ? .34 : 1);
    if(moving){
      agent.x=x;agent.z=z;
      if(foot) cop.officer.rotation.y=angle;
      else {
        cop.mesh.position.set(x,.06,z);
        cop.mesh.rotation.y=angle;
        roll(cop.mesh,step);
      }
    } else cop.goal=-1;
    if(foot) stride(cop.officer,t*9,moving ? .78 : 0);
  }
  const inReach=game.driving ? d<4.2 && Math.abs(speed)<2 : foot && d<1.6;
  caught=seen && inReach?caught+dt:0;
  if(caught>=3 || game.escape>=6) endChase(caught>=3);
}

function drive(dt,forward,turn){
  const v=game.car;
  const acceleration=game.boost?12:9;
  const braking=down(" ") || pressing("brake");
  if(forward && !braking) speed+=forward*dt*(speed*forward<0?19:acceleration);
  else speed=Math.sign(speed)*Math.max(0,Math.abs(speed)-dt*(braking?26:3.6));
  speed=clamp(speed,-9,game.boost?39:31);
  v.angle-=turn*dt*1.85*clamp(speed/4,-1,1)/(1+Math.abs(speed)*.025);
  const x=v.x-Math.sin(v.angle)*speed*dt,z=v.z-Math.cos(v.angle)*speed*dt;
  const crash=traffic.some(a=>{
    const gap=distance(a.mesh.position,{x,z});
    return gap<3.25 && gap<distance(a.mesh.position,v);
  });
  if(blocked(x,z,1.9) || crash){
    speed*=-.22;
  } else {
    v.x=x;v.z=z;
    roll(vehicle,speed*dt);
    if(Math.abs(speed)>2) checkPedestrians(v);
  }
  if(lookDelay<=0) yaw+=Math.atan2(Math.sin(v.angle-yaw),Math.cos(v.angle-yaw))*(1-Math.exp(-dt*5.7));
}
function walk(dt,forward,turn){
  yaw+=dt*2.35*(down("c")-down("v"));
  const running=(down("shift") || Math.hypot(stick.x,stick.y)>.82) && game.energy>2 && game.food>2;
  const pace=running?7.5:3.6;
  const amount=Math.hypot(turn,forward);
  if(amount){
    const angle=yaw+Math.atan2(-turn,forward);
    const x=game.x-Math.sin(angle)*pace*dt,z=game.z-Math.cos(angle)*pace*dt;
    if(!blocked(x,game.z,.35) && distance({x,z:game.z},game.car)>1.65) game.x=x;
    if(!blocked(game.x,z,.35) &&
       distance({x:game.x,z},game.car)>1.65) game.z=z;
    game.angle=angle;
    phase+=dt*(running?12:8);
    if(running) game.energy=Math.max(0,game.energy-dt*.64);
  }
  const before=strikeTime;
  strikeTime=Math.max(0,strikeTime-dt);
  if(before>.26 && strikeTime<=.26) checkPedestrians(game);
  stride(player,phase,amount?(running?1:.64):0,Math.sin(pi*strikeTime/.46));
  vertical-=dt*12;
  player.position.y=Math.max(.1,player.position.y+vertical*dt);
  if(player.position.y===.1) vertical=0;
  player.position.x=game.x;
  player.position.z=game.z;
  player.rotation.y=game.angle;
}
function step(dt,t){
  collisionDelay-=dt; lookDelay-=dt;
  advanceTime(dt*1.45);
  animateCity(dt,pos());
  const forward=(down("z","w","arrowup")-down("s","arrowdown")) ||
    (game.driving ? pressing("gas")-pressing("reverse") : -stick.y);
  const turn=(down("d","arrowright")-down("q","a","arrowleft")) || stick.x;
  if(game.driving) drive(dt,forward,turn); else walk(dt,forward,turn);
  police(dt,t);
  if(route && distance(pos(),route)<(game.driving?8:4)) route=null;
}
function updateHud(){
  const minutes=Math.floor(game.minutes);
  $("time").textContent="J"+game.day+" · "+String(Math.floor(minutes/60)).padStart(2,"0")+":"+String(minutes%60).padStart(2,"0");
  $("money").textContent=game.cash+" €";
  $("food").value=game.food;
  $("energy").value=game.energy;
  $("wanted").textContent=game.heat?"Police "+"★".repeat(game.heat)+(caught?" · Arrestation "+Math.ceil(3-caught)+" s":game.escape?" · Hors de vue "+Math.ceil(6-game.escape)+" s":" · Sème la patrouille"):"";
  $("speed").textContent=game.driving?Math.round(Math.abs(speed)*3.6)+" km/h":"";
  const dest=destination(),m=game.mission;
  let task=touchMode?"Missions":"J · Choisir une mission";
  if(dest){
    task=dest.name+" · "+Math.round(distance(pos(),dest))+" m";
    if(!route && m) task=jobs[m.id].steps[m.step][1]+"<small>"+task+"</small>";
  }
  if($("task").innerHTML!==task) $("task").innerHTML=task;
  const i=nearby();
  drawMap($("mini"),false);
  if(touchMode){
    $("foot").hidden=game.driving;
    $("pedals").hidden=!game.driving;
    $("ride").hidden=game.driving ? Math.abs(speed)>=2 : distance(game,game.car)>=4.4;
    $("ride").textContent=game.driving?"Descendre":"Conduire";
    $("use").hidden=i<0 || (game.driving && (i!==target() || Math.abs(speed)>=2));
    if(i>=0) $("use").textContent=places[i].name;
    return;
  }
  const hints=[];
  if(!game.driving && walkers.some(a=>!a.down && distance(a.mesh.position,game)<1.65)) hints.push("<kbd>R</kbd> Frapper");
  if(i>=0) hints.push("<kbd>E</kbd> "+places[i].name);
  if(!game.driving && distance(game,game.car)<4.4) hints.push("<kbd>F</kbd> Conduire");
  if(game.driving && Math.abs(speed)<2) hints.push("<kbd>F</kbd> Descendre");
  $("prompt").innerHTML=hints.join("　");
}
function frame(now){
  requestAnimationFrame(frame);
  if(panel.open) return;
  const elapsed=clamp((now-previous)/1000,0,.15);
  previous=now;
  for(let dt=elapsed;dt>0;dt-=1/60) step(Math.min(dt,1/60),now/1000);
  player.visible=!game.driving;
  vehicle.position.set(game.car.x,.06,game.car.z);
  vehicle.rotation.y=game.car.angle;
  const dest=destination();
  beacon.visible=!!dest;
  if(dest) beacon.position.set(dest.x,2.4+.22*Math.sin(now*.004),dest.z);
  follow(game.driving?game.car:player.position,yaw,pitch,game.driving);
  daylight(game.minutes,pos());
  vehicle.userData.headlights.intensity=game.driving ? 115*(1-sky.uniforms.day.value) : 0;
  soundFrame();
  hudElapsed+=elapsed;saveElapsed+=elapsed;
  if(hudElapsed>.08 || !elapsed){updateHud();hudElapsed=0}
  if(saveElapsed>4){save();saveElapsed=0}
  renderer.render(scene,camera);
}
