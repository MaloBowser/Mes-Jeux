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
  if(!game || trial) return;
  try{
    game.ruins=ruins.map(({door,until})=>({id:doors.indexOf(door),height:door.wall.height,since:until-rebuildMinutes}));
    game.litter=litter.map(m=>({x:m.position.x,z:m.position.z,item:m.userData.item}));
    game.fires=fires.filter(f=>f.remaining>0).map(({id,remaining})=>({id,remaining}));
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
    ["Avancer et tourner","Joystick gauche"],["Courir","Pousser à fond"],
    ["Tourner la caméra","Glisser sur le décor"],["Braquer","Joystick gauche"],
    ["Conduire","Maintenir une pédale"],["Téléportation","Véhicules puis Rejoindre"],["Carte et GPS","Toucher le radar"],
    ["Vue et tir","Boutons Vue et Tir"],["Missions","Toucher l’objectif"]
  ] : [
    ["Avancer et tourner","ZQSD / WASD / flèches"],["Actions","B"],["Rejoindre un véhicule","G"],
    ["Tourner la caméra","Glisser la souris"],
    ["Tourner la vue à pied","C / V"],
    ["Courir","Maj"],["Sauter, escalader ou freiner","Espace"],["Changer de vue en véhicule","V"],["Tirer","T"],["Monter ou descendre","F"],
    ["Frapper à pied","R"],["Interagir à proximité","E"],["Carte et GPS","M"],["Missions","J"],["Pause","Échap"]
  ];
  menu("Commandes",rows.map(([label,key])=>`<div class="row">${label}<kbd>${key}</kbd></div>`).join("")+
    "<p>La caméra suit tes virages. Avance contre une porte ou utilise Entrer. En magasin, ajoute des articles près des rayons. Rejoins la file au centre pour payer. Tu peux pousser un client ou sortir sans payer, ce qui alerte la police. Les ponts rejoignent le côté opposé de la carte. Ouvre Véhicules pour te téléporter ou choisir une destination GPS.</p>"+
    "<p>IKU · Choisis tes meubles en magasin. Chez toi, ouvre Actions pour les installer ou les ranger. Roc BTP vend les kits à utiliser sur les terrains des îles. La carte indique les huit îles. À l’arrêt dans un camion, ouvre Actions puis Chargement pour ramasser les objets à proximité ou les déposer.</p>"+
    "<p>Courir, nager et sauter coûtent du souffle. Marche ou arrête-toi pour le récupérer. Les repas rendent de l’énergie progressivement. La faim et plus de 16 h d’éveil accélèrent la fatigue. Au lit, choisis la durée de ton sommeil.</p>"+
    "<p>À 0 % d’énergie, tu es transporté à l’hôpital. Tu peux aussi aller voir le Dr Morel pour te reposer. Seules les patrouilles avec un agent à bord peuvent être volées.</p>"+
    "<p>Tunnel · Près du pont Est, utilise Tunnel des îles ou suis les flèches turquoise jusqu’au portique. Choisis ton île. Le trajet dure deux secondes, à pied ou en véhicule terrestre. Sur l’île, suis la route du garage vers la plage pour revenir en ville.</p>"+
    "<p>Maison · Dans Actions, ouvre Mes maisons pour choisir ton domicile. Chez toi, Plan de la maison permet de déplacer les meubles, d’agrandir et de construire un étage avec les kits de Roc BTP.</p>"+
    "<p>Ports · Marina Sol accueille le yacht Solstice et le Port des Docks le catamaran Mistral. Les deux quais sont surveillés. Pour ranger un bateau ou un avion, ouvre Actions à l’arrêt.</p>"+
    "<p>Blindé · Le canon et les chenilles peuvent briser les clôtures, les poubelles et les véhicules. Les personnages touchés sont temporairement étourdis.</p>"+
    "<p>Avion · Accélère pour monter. Relâche pour garder ton altitude. Maintiens le frein pour te poser sur terre ou sur l’eau. Choisis une île avec une piste ou un aéroport sur la carte, puis utilise Piste auto. Une seconde pression te rend les commandes. Seuls les avions peuvent endommager les immeubles. Les étages sous le choc restent debout. Chaque nouvel immeuble touché fait tomber ton avion et lui retire 20 % de vie. Au cinquième, il est hors service.</p>"+
    "<p>Approche une voiture à l’arrêt pour voir son aperçu. Les véhicules sont gratuits. Frappe le conducteur à l’arrêt puis monte à bord. Les policiers de piste et les gardes protègent les autres véhicules. Le garage vend un brise-clôture. Saute en avançant pour escalader une clôture. Les vols et les agressions alertent la police. Reste hors de vue ou à plus de 55 m pendant 6 secondes pour la semer.</p>");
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
  if(collapseTime) return;
  if(trial) endTrial();
  save();
  menu("Pause",`<p>${profiles[game.person].name} · Jour ${game.day} · ${residence().name}</p>`);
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
    if(game.heat || game.driving && transport().wreck) return;
    if(game.inside?.cart?.length) return notify("Passe à la caisse ou sors par la porte");
    if(room) exitRoom();
    if(game.driving && currentVehicle().model===plane){
      const planeInfo=currentVehicle();
      Object.assign(transport(),{x:planeInfo.x,z:planeInfo.z,angle:0,y:0});
      delete transport().landing;
      delete transport().fallSpeed;
    }
    game.ride=0;
    const p=residence();
    Object.assign(game,{x:p.x,z:p.z+2,driving:false});
    if(!game.car.stored) Object.assign(game.car,{x:p.x-2,z:p.z+5,angle:pi/2});
    speed=0; yaw=1.88; vertical=0; player.position.y=.1;
    advanceTime(30); save(); dismiss();
  },game.inside?.cart?.length?"Vide le panier ou passe à la caisse":game.heat?"Indisponible pendant une poursuite":"Avec la voiture · 30 min").disabled=!!game.inside?.cart?.length || !!game.heat || !!(game.driving && transport().wreck);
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
    initVehicles();
    initLife();
    if(game.driving && transport().landing?.name){
      route=[...places,...islands].find(p=>p.name===transport().landing.name) || null;
    }
    parcels.forEach((p,i)=>p.visible=!game.looted[i]);
    game.bag ??=0;
    for(const p of game.litter || []) dropTrash(p);
    if(!game.siteSupplies){
      for(const r of fleet.filter(r=>r.capacity || r.tool)){
        dropTrash({x:r.x+3.4,z:r.z,item:"barrel"});
        dropTrash({x:r.x+3.4,z:r.z+1.6,item:"crate"});
      }
      game.siteSupplies=true;
    }
    if(!game.cityRestored){
      game.ruins=[];
      game.cityRestored=true;
    }
    for(const {id,since,until,height} of game.ruins || []){
      // Older saves recorded the end of a one-hour repair.
      const deadline=(since ?? (until-60))+rebuildMinutes;
      if(doors[id] && deadline>clockMinutes()) collapseBuilding(doors[id],height,deadline);
    }
    for(const fire of game.fires || []) if(doors[fire.id]) startFire(fire.id,fire.remaining);
    if(game.inside && doors[game.inside.id]) enterRoom(game.inside.id,true);
    if(game.driving && transport().y>0 && !transport().wreck && !transport().fallSpeed) speed=38;
    if(!game.driving && !room) player.position.y=footHeight(game);
    animateCity(0,pos());
    yaw=room?game.inside.angle:pos().angle;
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

const pos=()=>game.driving?transport():game;
function advanceTime(minutes,sleeping=false){
  familyTime(minutes);
  game.minutes+=minutes;
  game.day+=Math.floor(game.minutes/1440);
  game.minutes%=1440;
  game.food=Math.max(0,game.food-minutes*(sleeping ? .045 : .105));
  const recovered=Math.min(game.digest,minutes*.24);
  game.digest-=recovered;
  if(sleeping){
    game.energy=Math.min(100,game.energy+recovered);
    return;
  }
  game.awake+=minutes;
  const hunger=clamp(1-game.food/25,0,1);
  const overtime=clamp((game.awake-960)/300,0,1);
  const fatigue=minutes*(.052+.05*hunger+.06*overtime);
  game.energy=clamp(game.energy-fatigue+recovered,0,100);
}
function eat(food,energy){
  game.food=Math.min(100,game.food+food);
  game.digest=Math.min(20,game.digest+energy);
}
function rest(hours,medical=false){
  advanceTime(hours*60,true);
  game.stamina=100;game.windDown=false;
  game.awake=medical || hours===8?0:Math.max(0,game.awake-hours*120);
  game.energy=medical || hours===8?100:Math.min(100,game.energy+hours*13);
}
function sleepMenu(){
  menu("Sommeil","<p>Énergie "+Math.ceil(game.energy)+" % · Fatigue accumulée sur "+Math.floor(game.awake/60)+" h</p>");
  for(const hours of [1,4,8]){
    action(hours===1?"Sieste · 1 h":"Dormir "+hours+" h",()=>{
      rest(hours);dismiss();save();notify("Réveil · Énergie "+Math.ceil(game.energy)+" %");
    },hours===8?"Récupération complète":"Énergie après repos · "+Math.min(100,Math.ceil(game.energy+hours*13+Math.min(game.digest,hours*60*.24)))+" %");
  }
  action("Retour",dismiss);
}
function effort(amount){
  game.stamina=clamp(game.stamina-amount,0,100);
  if(amount>0){
    game.energy=Math.max(0,game.energy-amount*.024);
    game.food=Math.max(0,game.food-amount*.015);
  }
  if(game.stamina<=0) game.windDown=true;
  if(game.stamina>=35) game.windDown=false;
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
function flightDestination(){
  return game.driving && currentVehicle().model===plane && transport().fuel>0 &&
    (route?.runway || route?.type==="Aéroport");
}
function airControl(){
  return game.driving && currentVehicle().model===plane && !transport().wreck &&
    (transport().y>0 || transport().landing || !onLand(transport().x,transport().z));
}
function interact(){
  if(room) return roomUse();
  if(game.driving && (transport().wreck || transport().fallSpeed)) return;
  const gate=nearbyGate();
  if(gate) return gateMenu(gate);
  if(airControl() || flightDestination()){
    return landPlane();
  }
  const i=nearby();
  const door=nearDoor();
  if(!game.driving && !door && nearParcel()>=0) return cityActions();
  if(game.heat) return notify("Attends la fin de la poursuite");
  const plot=nearPlot();
  if(plot) return buildMenu(plot);
  if(door?.ruin) return notify("Reconstruction dans "+repairTime(door.ruin)+" en jeu");
  if(door && fires.some(f=>doors[f.id]===door)) return notify("Incendie · Ouvre Actions pour l’éteindre");
  const m=game.mission;
  if(i>=0 && i===target() && !(m.id===3 && i!==9)){
    if(jobs[m.id].drive && !game.driving) return notify("Reviens au volant");
    if(Math.abs(speed)>2) return notify("Arrête le véhicule");
    progress();
    return;
  }
  if(atGarage()) return enterGarage();
  const shed=nearShed();
  if(shed) return shedMenu(shed);
  if(game.driving && nearPump() && Math.abs(speed)<2) return serviceMenu();
  if(game.driving && currentVehicle().tool && Math.abs(speed)<2){
    transport().raised=!transport().raised;
    save();return;
  }
  if(game.driving && currentVehicle().capacity) return cargoMenu();
  if(game.driving) return notify("Descends du véhicule pour entrer");
  if(door) return enterRoom(doors.indexOf(door));
  if(i===9 || i===11) return shopMenu({...places[i],index:i});
  if(i>=0) notify("Approche-toi de la porte vitrée");
}
function shopMenu(p,stealing=false){
  const i=p.index;
  const shopping=!stealing && i===target() && game.mission.id===3 && i!==9;
  menu(stealing?"Voler un article":p.name,stealing
    ? `<p>${p.name} · Choisis un article. Tu sortiras aussitôt et la police te poursuivra.</p>`
    : `<p>${p.type} · ${game.cash} € disponibles</p>`);
  function buy(label,cost,apply){
    if(stealing){
      action("Voler · "+label,()=>raid(label,apply));
      return;
    }
    action(label,()=>{
      game.cash-=cost;
      apply();
      dismiss();
      if(shopping) progress(); else notify(label+(cost?" · −"+cost+" €":""));
      save();
    },cost?cost+" €":"Gratuit").disabled=game.cash<cost;
  }
  if(i>=0 && i<3){
    if(game.home!==i){
      buy("Emménager ici",300,()=>{
        game.home=i;delete game.homeIsland;
        if(room?.decor) enterRoom(game.inside.id,true);
      });
    }
  } else if(p.type==="Restauration" || p.type==="Épicerie"){
    if(stealing){
      if(p.type==="Restauration") buy("Plat du jour",18,()=>game.meals++);
      else buy("Panier de courses",12,()=>game.baskets++);
      buy("Pack de jus",5,()=>game.drinks++);
    } else {
      if(p.type==="Restauration") buy("Plat du jour",18,()=>{eat(100,16);game.wrappers++});
      else buy("Panier de courses à emporter",12,()=>game.baskets++);
      buy(p.type==="Restauration"?"Jus de mangue":"Fruits frais",5,()=>{
        game.wrappers++;
        eat(24,8);
      });
    }
  } else if(p.type==="Vêtements" || p.type==="Garage"){
    const outfit=p.type==="Vêtements";
    const goods=shopGoods(p.type);
    goods.forEach(({name,price},id)=>buy(name,price,()=>collectGoods(goods,id,p.type)));
    if(!outfit && !game.breaker) buy("Brise-clôture à impulsion",65,()=>game.breaker=true);
    if(!stealing && !outfit && !game.boost) buy("Améliorer le moteur",530,()=>game.boost=true);
  } else if(p.type==="Armurerie"){
    arsenal.forEach((gun,id)=>{
      if(id===game.weapon) action(gun.name+" · Équipé",dismiss);
      else buy(gun.name,gun.price,()=>game.weapon=id);
    });
  } else if(p.type==="Temple"){
    buy("Méditer 1 heure",0,()=>{rest(1)});
  } else if(p.type==="Aéroport" || i===10){
    action("Voir les véhicules",vehicleMap);
  } else if(i===9 || i===11) {
    buy("Se reposer 1 heure",0,()=>{rest(1)});
  } else {
    action("Voir les missions",missions);
  }
  if(shopping && game.cash<(i===3?5:45)){
    buy(i===3?"Retirer le repas prépayé":"Retirer la tenue prépayée",0,()=>{
      if(i===3) eat(100,16);
      else {
        game.shirt="#197a9f";
        player.userData.clothes.color.set(game.shirt);
      }
    });
  }
  if(!stealing && room && isShop(p)) theftOption(p);
  action(stealing?"Annuler":"Repartir",dismiss);
}

function destination(){
  if(trial) return null;
  if(route!==null) return route;
  const id=target();
  return id===null?null:places[id];
}
function drawMap(canvas,full,span=mapWidth){
  const c=canvas.getContext("2d"),n=canvas.width,scale=n/(full?span:164);
  const center=full?{x:0,z:0}:pos();
  const X=x=>n/2+(full?x:wrap(x-center.x))*scale;
  const Y=z=>n/2+(full?z:wrap(z-center.z))*scale;
  const sea=c.createLinearGradient(0,0,n*.45,n);
  sea.addColorStop(0,"#114668");sea.addColorStop(1,"#087d84");
  c.fillStyle=sea;c.fillRect(0,0,n,n);
  if(full && span===mapWidth){
    const base=places.find(p=>p.type==="Aéroport");
    c.textAlign="center";
    for(let d=4000;d<16000;d+=4000){
      c.strokeStyle="#bafcff38";c.beginPath();c.arc(n/2,n/2,d*scale,0,2*pi);c.stroke();
      c.fillStyle="#bafcffaa";c.font="16px Segoe UI";c.fillText(d/1000+" km",n/2,n/2-d*scale-6);
    }
    const target=destination();
    if(target){
      c.strokeStyle="#ffbe64";c.lineWidth=3;c.setLineDash([9,7]);
      c.beginPath();c.moveTo(X(pos().x),Y(pos().z));c.lineTo(X(target.x),Y(target.z));c.stroke();c.setLineDash([]);
    }
    for(const p of [base,...islands.filter(p=>p.runway)]){
      const x=X(p.x),y=Y(p.z);
      c.fillStyle=p===target?"#ffc25a":"#f5e1b4";
      c.beginPath();c.arc(x,y,15,0,2*pi);c.fill();
      c.fillStyle="#143f51";c.fillRect(x-3,y-10,6,20);
      c.fillStyle="#ffffff";c.font="bold 21px Segoe UI";
      c.fillText(p===base?"Costa Vera":p.name,clamp(x,108,n-108),y+39);
    }
    c.fillStyle="#ff6033";c.strokeStyle="white";c.lineWidth=2;
    c.beginPath();c.arc(X(pos().x),Y(pos().z),7,0,2*pi);c.fill();c.stroke();
    return;
  }

  if(full){
    c.strokeStyle="#c7fdff1e";c.lineWidth=1;
    for(let i=0;i<n;i+=n/12){
      c.beginPath();c.moveTo(i,0);c.lineTo(i,n);c.moveTo(0,i);c.lineTo(n,i);c.stroke();
    }
    for(let i=0;i<4;i++){
      const radius=(edge+11+i*12)*scale;
      c.beginPath();c.roundRect(n/2-radius,n/2-radius,2*radius,2*radius,14+i*10);c.stroke();
    }
    c.font="600 15px Segoe UI";c.textAlign="center";c.fillStyle="#a5efef";
    c.fillText("B A I E   D E S   P A L M E S",n*.72,(n/2-edge*scale)/2+5);
  }
  function rect(x,z,w,d,color){
    c.fillStyle=color;
    c.fillRect(X(x-w/2),Y(z-d/2),w*scale,d*scale);
  }
  rect(0,0,edge*2+10,edge*2+10,"#6dc8bd");
  rect(0,0,edge*2+4,edge*2+4,"#e2cb94");
  rect(0,0,edge*2,edge*2,"#667e88");
  rect(full?0:center.x,32,worldSize,18,"#202d3b");
  rect(32,full?0:center.z,18,worldSize,"#202d3b");
  for(const s of [-1,1]){
    rect(s*330,-144,68,240,"#79989e");
    rect(s*runwayX,-144,23,227,"#202d3b");
  }
  for(const r of roads){
    rect(r,0,13,edge*2-12,"#202d3b");
    rect(0,r,edge*2-12,13,"#202d3b");
  }
  for(const x of roads) for(const z of roads){
    if(!full && distance(center,{x,z})>165) continue;
    rect(x,z,1.5,50,"#94afae66");rect(x,z,50,1.5,"#94afae66");
  }
  for(const b of obstacles){
    if(!b.height || b.halfX<=1 || !full && distance(center,b)>140) continue;
    rect(b.x+1,b.z+2,b.halfX*2,b.halfZ*2,"#354c60");
    rect(b.x,b.z,b.halfX*2,b.halfZ*2,b.height>18?"#a5bac4":"#879da7");
  }
  for(const island of islands){
    if(!full && distance(center,island)>island.radius+130) continue;
    for(const [delta,color] of [[5,"#66c5b9"],[0,"#ecc992"],[-12,"#6daf81"]]){
      c.fillStyle=color;c.beginPath();c.arc(X(island.x),Y(island.z),(island.radius+delta)*scale,0,2*pi);c.fill();
    }
    if(island.runway){
      const {x,z}=island;
      rect(x+65,z-44,27,362,"#344452");
      for(let j=-11;j<=6;j++) rect(x+65,z+20*j,.87,8,"#fff4d8");
      rect(x+32,z+84,47,9,"#616065");
      rect(x+10,z+47,3,83,"#d4b481");
      rect(x+36,z+104,9,9,"#f1ede0");
    }
  }
  for(const p of parks) rect(p.x,p.z,17,17,"#54b389");
  for(const site of compounds){
    c.strokeStyle="#ffba59";c.lineWidth=2;c.setLineDash([5,3]);
    c.strokeRect(X(site.x-site.w),Y(site.z-site.d),site.w*2*scale,site.d*2*scale);
    c.setLineDash([]);
  }
  if(!full){
    for(const p of parcels) if(p.visible && distance(center,p.position)<120) marker(p.position,"#ffcf70",7);
    for(const p of bins) if(!p.broken && distance(center,p)<120) rect(p.x,p.z,2.4,2.4,"#88ffb2");
    for(const p of panels) if(p.open) marker(p,"#99ffd5",6);
  }
  function marker(p,color,r,label=""){
    if(full) r*=span===800?1.38:1.16;
    c.beginPath();c.arc(X(p.x),Y(p.z),r,0,2*pi);
    c.fillStyle=color;c.fill();c.strokeStyle="#0d1b26";c.lineWidth=2;c.stroke();
    if(label){
      c.textAlign="center";c.fillStyle="#081729";c.font="bold "+(r+4)+"px Arial";
      c.fillText(label,X(p.x),Y(p.z)+r*.45);
    }
  }
  const dest=destination();
  if(dest){
    c.beginPath();c.moveTo(X(pos().x),Y(pos().z));c.lineTo(X(dest.x),Y(dest.z));
    c.strokeStyle="#ffbf50";c.lineWidth=4;c.setLineDash([6,6]);c.stroke();c.setLineDash([]);
    marker(dest,"#ffbc4c",full?21:15);
  }
  places.forEach((p,i)=>marker(p,mapColor(p,i),full?11:9,p===hospital?"+":full?String(i+1):i===game.home?"H":""));
  rides.forEach((r,i)=>{
    if(!r.pos.stored && (!r.police || hasKeys(i)) && (!game.driving || i!==game.ride)) marker(r.pos,r.model===tank?"#ffbb57":"#6bd4ff",full?12:10,r.letter);
  });
  for(const p of stations) marker(p,"#ffca59",10,"E");
  lots.forEach((p,i)=>{
    if(i%2 || !full && distance(center,p)>130) return;
    const active=reserved(i)||reserved(i+1);
    if(active || !full || span===800 || i<8) marker(p,active?"#6aef96":"#65c3ff",active?10:7,"P");
  });
  for(const p of islands) marker(p,p.door.vacant?"#ffc072":"#7efac9",13,p.door.vacant?"+":"H");
  marker(cityGate,"#65f2ec",11,"T");
  if(!full) for(const p of islands) marker(p.gate,"#65f2ec",11,"T");
  for(const r of ruins) marker(r.door,"#ff9b55",10,"×");
  for(const f of fires) marker(doors[f.id],"#ff7146",10,"!");
  for(const cop of pursuit) marker(cop.officer.visible?cop.officer.position:cop,"#ff4054",9);
  c.save();
  c.translate(X(pos().x),Y(pos().z));c.rotate(-yaw);
  c.beginPath();c.moveTo(0,-16);c.lineTo(12,13);c.lineTo(0,8);c.lineTo(-12,13);c.closePath();
  c.fillStyle="#ff6743";c.fill();c.strokeStyle="white";c.lineWidth=3;c.stroke();c.restore();
  if(full){
    c.beginPath();c.arc(39,40,25,0,2*pi);c.fillStyle="#0d2438cc";c.fill();
    c.fillStyle="#ff9059";c.beginPath();c.moveTo(33,34);c.lineTo(39,20);c.lineTo(45,34);c.fill();
    c.fillStyle="#f1ffff";c.font="bold 15px Arial";c.textAlign="center";
    c.fillText("N",39,53);
    c.fillRect(22,n-24,100*scale,3);c.fillText("100 m",22+50*scale,n-32);
  } else {
    c.font="bold 22px Arial";c.fillStyle="white";c.textAlign="center";c.fillText("N",n/2,27);
  }
}
function travelStop(){
  if(game.heat) return "Termine la poursuite pour te téléporter.";
  if(game.inside?.cart?.length) return "Paie ou vide ton panier avant de partir.";
  if(game.driving && (Math.abs(speed)>=2 || transport().y || transport().landing || transport().wreck)) return "Arrête ton véhicule pour te téléporter.";
  return "";
}
function guardedRide(id){
  const v=rides[id].pos;
  return !hasKeys(id) && (watchingGuard(id) || compounds.some(c=>insideSite(c,v.x,v.z)));
}
function arrivalPoint(r){
  const v=r.pos;
  const site=compounds.find(c=>insideSite(c,v.x,v.z));
  const candidates=[];
  for(let i=0;i<24;i++){
    const a=pi*i/12;
    const d=site?1.15+Math.min(site.w/Math.abs(Math.sin(a)),site.d/Math.abs(Math.cos(a))):r.port?10:r.model===boat?7:r.radius+1.4;
    const x=wrap((site || v).x+d*Math.sin(a)),z=wrap((site || v).z+d*Math.cos(a));
    if(blocked(x,z,.42) || compounds.some(c=>insideSite(c,x,z)) ||
      guards.some(g=>!g.down && distance({x,z},g)<1.3) ||
      rides.some(other=>!other.pos.stored && distance({x,z},other.pos)<other.radius+.55) ||
      traffic.some(car=>!car.taken && distance({x,z},car.mesh.position)<2.6)) continue;
    candidates.push({x,z,angle:Math.atan2(x-v.x,z-v.z)});
  }
  return candidates.sort((a,b)=>distance(a,v)-distance(b,v))[0];
}
function reachVehicle(id){
  const r=rides[id],v=r.pos;
  if(travelStop() || r.crushed || v.destroyed || v.wreck || game.driving && game.ride===id || r.police && !hasKeys(id)) return;
  if(v.stored && !garageExit(r)) return notify("Sortie encombrée · Libère une place");
  const protectedSite=guardedRide(id);
  const spot=protectedSite && arrivalPoint(r);
  if(protectedSite && !spot) return notify("Accès encombré · Essaie le GPS");
  if(room) exitRoom();
  if(game.driving) Object.assign(game,crashExit(transport()),{driving:false});
  speed=vertical=viewMode=lookDelay=strikeTime=0;
  route=null;
  held.clear();releaseTouches();
  if(v.stored) return retrieveRide(id);
  dismiss();
  if(!spot) return boardRide(id);
  Object.assign(game,spot);
  yaw=player.rotation.y=spot.angle;
  pitch=.26;
  player.position.set(spot.x,footHeight(spot),spot.z);
  notify(r.name+" · Accès surveillé");
  save();updateHud();
}
function vehicleMap(){
  const stop=travelStop();
  menu("Véhicules","<p>"+(stop || "Rejoins un véhicule ou indique sa position sur le GPS. En zone surveillée, tu arrives à l’entrée.")+"</p>");
  for(const [id,r] of rides.entries()){
    if(r.police && !hasKeys(id)) continue;
    const v=r.pos,dest=v.stored?garagePoint():v;
    const current=game.driving && game.ride===id;
    const unavailable=v.destroyed || r.crushed || v.wreck;
    const status=current?"Au volant":unavailable?"En réparation ou à réparer":v.stored?"Au garage":
      guardedRide(id)?(r.port?r.port.name+" · Surveillé":"Surveillé"):hasKeys(id)?"À toi":"Disponible";
    const row=document.createElement("div");
    row.className="rideRow";
    row.innerHTML='<span>'+r.name+'<small>'+status+' · '+formatDistance(dest)+'</small></span>';
    const gps=document.createElement("button");
    gps.textContent="GPS";
    gps.onclick=()=>{route=dest;dismiss()};
    const reach=document.createElement("button");
    reach.textContent="Rejoindre";
    reach.disabled=!!(stop || current || unavailable);
    reach.onclick=()=>reachVehicle(id);
    row.append(gps,reach);content.append(row);
  }
}
function mapColor(p,i){
  if(i===game.home) return "#65efb9";
  if(p===hospital) return "#7ff0ee";
  if(p===iku) return "#ffe37d";
  if(isShop(p) || p.type==="BTP") return "#ffd089";
  if(p.type==="École") return "#c3b4ff";
  return "#f5fbff";
}
function formatDistance(p){
  const meters=distance(pos(),p);
  return meters>=1000?(meters/1000).toFixed(1).replace(".",",")+" km":Math.round(meters)+" m";
}
function showMap(){
  menu("Costa Vera",`<div id="atlasBar"><button id="scope"></button><span>GPS · T blindés · P parking · E essence</span></div>
    <div id="plan"><canvas id="cityMap" width="900" height="900"></canvas><div id="places"></div></div>`,true);
  const map=$("cityMap");
  const range=Math.max(Math.abs(pos().x),Math.abs(pos().z));
  let span=range>800 || game.driving && currentVehicle().model===plane?mapWidth:range>375?1700:800;
  const redraw=()=>{
    $("scope").textContent=span===800?"Îles proches":span===1700?"Monde":"Zoom ville";
    drawMap(map,true,span);
  };
  $("scope").onclick=()=>{span=span===800?1700:span===1700?mapWidth:800;redraw()};
  redraw();
  const pins=[];
  function pin(p,label,name,color,note){
    const b=document.createElement("button");
    b.innerHTML=`<b style="background:${color}">${label}</b><span>${name}<small>${note}</small></span><em>${formatDistance(p)}</em>`;
    b.onclick=()=>{route=p;dismiss()};
    pins.push(p);
    $("places").append(b);
  }
  pin(cityGate,"T",cityGate.name,"#65f2ec","À côté du pont Est · Choix de l’île sur place");
  pin(petShop,"A",petShop.name,"#ffcf70","Chat et chien · Achat sur place");
  for(const p of islands.filter(p=>p.runway)) pin(p,"✈",p.name,"#ffe18b",p.door.vacant?"Piste · Terrain libre":"Piste · Maison");
  for(const p of places.filter(p=>p.type==="Aéroport")) pin(p,"✈",p.name,p.color,"Piste · Costa Vera");
  for(const p of ports) pin(p,"⚓",p.name,"#62cbe8","Quai surveillé · "+p.yacht);
  for(const p of [hospital,...places.filter(p=>p===iku || p.type==="BTP")]) pin(p,places.indexOf(p)+1,p.name,mapColor(p),p.type);
  for(const p of islands) if(!p.runway) pin(p,p.door.vacant?"+":"H",p.name,"#83efcd",p.door.vacant?"Terrain constructible":"Ma maison");
  for(const r of rides) if(!r.pos.stored && r.model===tank) pin(r.pos,"T",r.name,"#ffbb57","Blindé");
  places.forEach((p,i)=>{if(!pins.includes(p)) pin(p,i+1,p.name,mapColor(p,i),i===game.home?"Chez toi":p.type)});
  for(const [id,r] of rides.entries()) if(!r.pos.stored && r.model!==tank && (!r.police || hasKeys(id))) pin(r.pos,r.letter,r.name,"#6bd4ff",r.pos.destroyed?"Épave":"Véhicule");
  pins.push(...stations,...lots);
  map.onclick=e=>{
    const point=v=>clamp((v/map.clientWidth-.5)*span,-worldSize/2,worldSize/2);
    const spot={name:"Repère",x:point(e.offsetX),z:point(e.offsetY)};
    const candidates=span===mapWidth?pins.filter(p=>p.runway || p.type==="Aéroport"):pins;
    const nearest=candidates.reduce((a,b)=>distance(a,spot)<distance(b,spot)?a:b);
    route=distance(spot,nearest)<span*.024?nearest:spot;
    dismiss();
  };
  action("Chercher un véhicule",vehicleMap);
  if(route) action("Retirer le repère",()=>{route=null;dismiss()});
}
$("radar").onclick=$("mapKey").onclick=showMap;
$("task").onclick=$("jobsKey").onclick=missions;
$("pauseKey").onclick=pause;
$("cart").onclick=cartMenu;
$("more").onclick=cityActions;
$("fleetKey").onclick=vehicleMap;

$("viewKey").onclick=changeView;
$("fireKey").onclick=shoot;
function enterCar(){
  if(trial) return endTrial();
  if(!game.driving && !room){
    if(nearPatrol()) return takePatrol();
    const id=nearestRide(),other=nearDriver(id);
    if(other) return previewRide(-1,other);
    if(id>=0) return boardRide(id);
  }
  switchVehicle();
}

const down=(...keys)=>keys.some(k=>held.has(k));
window.addEventListener("keydown",e=>{
  if(!game || tunnelTrip || collapseTime || panel.open || e.ctrlKey || e.metaKey || e.altKey) return;
  const code=e.key.toLowerCase();
  if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(code)) e.preventDefault();
  held.add(code);
  if(e.repeat) return;
  if(code==="escape"){
    e.preventDefault();
    pause();
  }
  if(trial && !["f","t","v"].includes(code)) return;
  if(code==="b") cityActions();
  if(code==="m") showMap();
  if(code==="g") vehicleMap();
  if(code==="j") missions();
  if(code==="f") enterCar();
  if(code==="e") interact();
  if(code==="r") hit();
  if(code==="v") changeView();
  if(code==="t") shoot();
  if(code===" ") jump();
});
window.addEventListener("keyup",e=>held.delete(e.key.toLowerCase()));
window.addEventListener("blur",()=>{if(game && !tunnelTrip && !panel.open) pause()});
window.addEventListener("pagehide",save);
document.addEventListener("visibilitychange",()=>{
  if(document.hidden && game && !panel.open) pause();
});

function hit(){
  if(inLine()) return pushShopper();
  if(!game.driving && strikeTime<=0) strikeTime=.46;
}
function jump(){
  if(game.driving || vertical!==0 || !room && !onLand(game.x,game.z,.35)) return;
  const climb=!room && nearFence(),cost=climb?18:9;
  if(game.stamina<cost) return notify("Reprends ton souffle");
  effort(cost);
  vertical=climb?8.6:5;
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
  cameraDrag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};
};
$("world").onpointerup=e=>{
  if(!room?.decor || !ownsHome(room.door) || panel.open || cameraDrag?.id!==e.pointerId) return;
  if(Math.hypot(e.clientX-cameraDrag.startX,e.clientY-cameraDrag.startY)>6) return;
  const id=pickPart(room,camera,2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight);
  if(id) editHome(id);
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
  patrolCar ??= patrolModel();
  patrolOfficer ??= person(0,"#294364",true);
  patrolCar.scale.y=1;
  patrolOfficer.rotation.x=0;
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
      const aircraft=currentVehicle().model===plane;
      if(Math.abs(lateral)>(aircraft?2:1.11) || Math.abs(forward)>(aircraft?4:2.38)) continue;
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
    if(!game.driving) return;
  }
  if(game.driving) return;
  function inReach(p,reach){
    const dx=p.x-origin.x,dz=p.z-origin.z;
    return -dx*sin-dz*cos>0 && Math.hypot(dx,dz)<reach;
  }
  const guard=guards.find(g=>g.mesh.visible && !g.down && inReach(g,1.9));
  if(guard) return guardHit(guard);
  const patrol=pursuit[0];
  if(patrol?.officer.visible && inReach(patrol.officer.position,1.65)){
    patrol.stumble=3;
    game.escape=0;
    notify("Policier étourdi");
    caught=0;
    return;
  }
  const passing=traffic.find(a=>!a.damage && !a.taken && inReach(a.mesh.position,3.8));
  if(passing){
    if(passing.stopped){
      passing.forced=passing.stop=8;
      alarm("Conducteur étourdi · "+(touchMode?"Voir la voiture":"F pour monter"));
    } else {
      passing.stop=5;
      notify("Le conducteur freine");
    }
  } else if(rides.some(r=>!r.pos.stored && inReach(r.pos,r.radius+1))){
    notify("Choc sur la carrosserie");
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
  const seen=d<55 && !(pos().y>5) && clearSight(agent,pos());
  if(seen){
    cop.lastSeen.x=pos().x;
    cop.lastSeen.z=pos().z;
  }
  game.escape=seen?0:game.escape+dt;
  if(cop.stumble>0){
    cop.stumble=Math.max(0,cop.stumble-dt);
    cop.officer.rotation.x=-Math.min(1,cop.stumble*3)*1.44;
    if(game.escape>=6) endChase(false);
    return;
  }
  if(!cop.wrecked) cop.mesh.userData.flash.forEach((m,i)=>m.color.set(Math.floor(t*8)%2===i?0xffffff:i?0x006aff:0xff0022));
  if(!game.driving && !foot && seen && d<5.3){
    cop.exitTime+=dt;
    if(cop.exitTime>=2.4) leavePatrol(cop);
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

function centerCamera(angle,dt){
  yaw+=Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw))*(1-Math.exp(-dt*7));
}
function footHeight(p){
  return onLand(p.x,p.z,.35)?roadHeight(p.x,p.z)+.1:-2.42;
}
function walk(dt,forward,turn){
  const actor=room?game.inside:game;
  const steer=turn+down("v")-down("c");
  actor.angle-=steer*dt*2.35;
  if(!cameraDrag && (steer || forward || lookDelay<=0)) centerCamera(actor.angle,dt);
  const swimming=!room && !onLand(actor.x,actor.z,.35);
  const running=forward && !room && !swimming && !game.windDown && (down("shift") || Math.hypot(stick.x,stick.y)>.82) && game.energy>2 && game.food>2;
  const pace=running?7.5:room?2.9:swimming?(game.windDown?1.4:2.6):game.energy<10?2.9:3.6;
  const recovery=(game.food<20 || game.energy<20?5:10)*(forward ? .55 : 1);
  effort(dt*(running?7:forward && swimming?4:vertical>0?0:-recovery));
  if(forward){
    const x=wrap(actor.x-Math.sin(actor.angle)*pace*dt*forward);
    const z=wrap(actor.z-Math.cos(actor.angle)*pace*dt*forward);
    const free=(x,z)=>room?!roomBlocked(x,z,true):!blocked(x,z,.35,swimming ? .01:0) &&
      !rides.some(r=>!r.pos.stored && distance({x,z},r.pos)<r.radius-.25) && passFence(actor,x,z);
    if(free(x,actor.z)) actor.x=x;
    if(free(actor.x,z)) actor.z=z;
    if(forward>0 && !room && !game.heat){
      const door=nearDoor();
      const push=door && !door.ruin && Math.abs(actor.x-door.x)<1.17 &&
        (actor.z-door.z)*door.side<.68 && Math.cos(actor.angle)*door.side>.48;
      const garage=atGarage() && actor.z<garagePoint().z-1.1 && Math.cos(actor.angle)>.48;
      if(garage || push && !fires.some(f=>doors[f.id]===door)){
        held.clear();
        releaseTouches();
        return interact();
      }
    }
    if(room && actor.z>room.half-.92 && Math.abs(actor.x)<1.12 && !actor.cart?.length){
      held.clear();
      releaseTouches();
      return room.upper?changeFloor():exitRoom();
    }
    phase+=dt*(running?12:8);
    game.energy=Math.max(0,game.energy-dt*(swimming ? .09 : .018));
  }
  const before=strikeTime;
  strikeTime=Math.max(0,strikeTime-dt);
  if(before>.26 && strikeTime<=.26 && !room) checkPedestrians(game);
  stride(player,phase,forward?(running?1:.64):0,Math.sin(pi*strikeTime/.46));
  const floor=room ? .03 : footHeight(actor);
  vertical-=dt*12;
  player.position.y=Math.max(floor,player.position.y+vertical*dt);
  if(player.position.y===floor) vertical=0;
  player.position.x=actor.x;
  player.position.z=actor.z;
  player.rotation.y=actor.angle;
}
let collapseTime=0;
function exhaustion(dt){
  if(!collapseTime){
    held.clear();releaseTouches();
    speed=vertical=viewMode=0;
    $("hud").inert=true;
    notify("Épuisement · Transfert à l’hôpital");
    if(game.driving){
      const v=transport();
      if(v.y>0 || v.landing){
        Object.assign(v,{x:currentVehicle().x,z:currentVehicle().z,y:0,angle:0});
        delete v.landing;delete v.fallSpeed;
      }
      Object.assign(game,crashExit(v),{driving:false});
      player.position.set(game.x,footHeight(game),game.z);
    }
  }
  collapseTime+=dt;
  const fall=Math.min(1,collapseTime/.84);
  player.rotation.z=1.48*fall*fall;
  player.position.y=(room ? .03 : footHeight(game))+.17*fall;
  $("world").style.opacity=clamp((1.85-collapseTime)*2,0,1);
  if(collapseTime<1.85) return;
  collapseTime=0;
  $("hud").inert=false;
  $("world").style.opacity="";
  player.rotation.z=0;
  if(room){
    delete game.inside.cart;
    exitRoom();
  }
  if(game.heat) endChase(false);
  rest(4,true);
  Object.assign(game,{x:hospital.x,z:hospital.z+2});
  enterRoom(doors.findIndex(d=>d.type===hospital.type));
  notify("Dr Morel · Après 4 h de repos, ton énergie est à 100 %");
}
function step(dt,t){
  if(trial) return aimTrial(dt);
  collisionDelay-=dt; lookDelay-=dt;
  advanceTime(dt*1.45);
  if(collapseTime || game.energy<=0 && !(game.driving && transport().wreck)) return exhaustion(dt);
  if(room) queueStep(dt);
  else {
    animateCity(dt,pos());
    projectiles(dt);
  }
  updateGuards(dt);
  updateFires(dt,t);
  updateRuins(dt);
  const forward=(down("z","w","arrowup")-down("s","arrowdown")) ||
    (game.driving ? pressing("gas")-pressing("reverse") : -stick.y);
  const turn=(down("d","arrowright")-down("q","a","arrowleft")) || stick.x;
  const gate=nearbyGate();
  const before=gate && (gate===cityGate?pos().x-296:pos().z-gate.z);
  if(game.driving){
    effort(-dt*12);
    drive(dt,forward,turn);
  } else walk(dt,forward,turn);
  if(gate && before<0 && !game.heat && (gate===cityGate?
    pos().x>=296 && Math.abs(pos().z-gate.z)<8.9:pos().z>=gate.z)) return gateMenu(gate);
  police(dt,t);
  if(route && distance(pos(),route)<(game.driving?8:4)) route=null;
}
function updateHud(){
  const minutes=Math.floor(game.minutes);
  $("time").textContent="J"+game.day+" · "+String(Math.floor(minutes/60)).padStart(2,"0")+":"+String(minutes%60).padStart(2,"0");
  $("money").textContent=game.cash+" €";
  $("food").value=game.food;
  $("energy").value=game.energy;
  $("stamina").value=game.stamina;
  const condition=game.windDown?"Essoufflé":game.energy<15?"Sommeil urgent":game.food<20?"Faim":game.awake>960?"Fatigue":game.digest>0?"Digestion":"";
  $("condition").textContent=condition;
  $("breath").hidden=!condition && game.stamina>=99.9;
  $("wanted").textContent=game.heat?"Police "+"★".repeat(game.heat)+(caught?" · Arrestation "+Math.ceil(3-caught)+" s":game.escape?" · Hors de vue "+Math.ceil(6-game.escape)+" s":" · Sème la patrouille"):"";
  const cart=game.inside?.cart;
  $("cart").hidden=!cart?.length;
  if(cart?.length) $("cart").textContent="Panier · "+cart.length+" · "+cartTotal()+" €";
  $("viewKey").hidden=!game.driving;
  $("fireKey").hidden=!isTank() && (room!==null || game.driving || game.weapon==null);
  const impacts=game.driving && currentVehicle().model===plane
    ? "<br>Vie "+planeHealth(transport())+" % · "+transport().buildingsDestroyed+"/"+planeImpactLimit : "";
  $("speed").innerHTML=game.driving?Math.round(Math.abs(speed)*3.6)+" km/h"+(transport().y>0?" · "+Math.round(transport().y)+" m":"")+"<small>Carburant "+Math.ceil(transport().fuel)+" %"+impacts+"</small>":"";
  const dest=destination(),m=game.mission;
  let task=touchMode?"Missions":"J · Choisir une mission";
  if(dest){
    task=(dest.name || rides.find(r=>r.pos===dest)?.name || "Repère")+" · "+formatDistance(dest);
    if(!route && m) task=jobs[m.id].steps[m.step][1]+"<small>"+task+"</small>";
  }
  if(trial) task="Stand de tir · "+targets.filter(t=>!t.visible).length+" / 3";
  if($("task").innerHTML!==task) $("task").innerHTML=task;
  const i=nearby(),door=nearDoor(),ride=nearestRide();
  const flying=airControl();
  let use="";
  if(room) use=roomHint();
  else if(nearbyGate()) use=nearbyGate()===cityGate?"Tunnel des îles":"Tunnel vers la ville";
  else if(flying || flightDestination()) use=transport().landing?"Pilotage manuel":"Piste auto";
  else if(i>=0 && i===target() && (!game.driving || Math.abs(speed)<2)) use=places[i].name;
  else if(atGarage() && (!game.driving || Math.abs(speed)<2)) use=game.driving?"Garage de la maison":"Entrer au garage";
  else if(nearShed()) use="Ouvrir le cabanon";
  else if(game.driving && nearPump() && Math.abs(speed)<2) use="Carburant";
  else if(game.driving && currentVehicle().tool && Math.abs(speed)<2) use=(transport().raised?"Baisser ":"Lever ")+currentVehicle().tool;
  else if(game.driving && currentVehicle().capacity && Math.abs(speed)<2) use="Chargement";
  else if(nearPlot()) use="Construire une maison";
  else if(door) use=door.ruin?"En reconstruction":"Entrer · "+door.name;
  else if(!game.driving && nearParcel()>=0) use="Objet dans la rue";
  else if(!game.driving && (i===9 || i===11)) use=places[i].name;
  const other=!game.driving && !room && nearDriver(ride);
  if(trial || game.driving && transport().fallSpeed) use="";
  const board=game.driving && transport().wreck?"":trial?"Fin de l’essai":game.driving?(Math.abs(speed)<2 && !flying?"Descendre":""):
    nearPatrol()?"Voler la voiture de police":other?(other.forced>0?"Expulser et monter":"Voir la voiture"):ride<0?"":ride===0?"Conduire":(watchingGuard(ride)?"Voir · ":"Monter · ")+rides[ride].name;
  drawMap($("mini"),false);
  const climb=!game.driving && !room && nearFence();
  if(touchMode){
    $("hit").lastChild.textContent=inLine()?"Pousser":"Frapper";
    $("jump").lastChild.textContent=climb?"Grimper":"Sauter";
    $("foot").hidden=game.driving;
    $("pedals").hidden=!game.driving;
    $("brake").lastChild.textContent=flying?"Descendre":"Freiner";
    $("ride").hidden=!board;
    $("ride").textContent=board;
    $("use").hidden=!use;
    $("use").textContent=use;
    return;
  }
  const hints=[];
  if(climb) hints.push("<kbd>Espace</kbd> Escalader");
  if(use) hints.push("<kbd>E</kbd> "+use);
  if(board) hints.push("<kbd>F</kbd> "+board);
  $("prompt").innerHTML=hints.join("　");
}
function frame(now){
  requestAnimationFrame(frame);
  if(panel.open) return;
  if(tunnelTrip && renderTunnel(now)) return;
  const elapsed=clamp((now-previous)/1000,0,.15);
  previous=now;
  for(let dt=elapsed;dt>0 && !panel.open && !tunnelTrip;dt-=1/60) step(Math.min(dt,1/60),now/1000);
  player.visible=!game.driving;
  slideDoor();
  animateGarages(elapsed);
  animateFamily(now*.001);
  if(!room) renderVehicles(now*.001);
  const dest=destination();
  beacon.visible=!!dest;
  if(dest) beacon.position.set(dest.x,2.4+.22*Math.sin(now*.004),dest.z);
  cameraView();
  daylight(game.minutes,pos());
  if(room?.windowMat) room.windowMat.color.setScalar(.08+.92*sky.uniforms.day.value);
  soundFrame();
  hudElapsed+=elapsed;saveElapsed+=elapsed;
  if(hudElapsed>.08 || !elapsed){updateHud();hudElapsed=0}
  if(saveElapsed>4){save();saveElapsed=0}
  drawWorld(room?room.interior:scene);
}
