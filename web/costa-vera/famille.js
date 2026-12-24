"use strict";

const pets=[
  {id:"chat",name:"Moka",price:30,color:"#d37e3c"},
  {id:"chien",name:"Paco",price:45,color:"#97542e"}
];

function petModel(parent,species){
  const g=group(parent),cat=species.id==="chat",fur=species.color,cream="#fff0cf";
  oval(g,fur,0,.39,0,.225,.245,.44);
  oval(g,cream,0,.39,-.29,.21,.23,.2);
  const head=group(g,0,.65,-.35);
  oval(head,fur,0,0,0,.264,.245,.248);
  for(const s of [-1,1]){
    for(const z of [-.25,.25]){
      oval(g,fur,s*.135,.22,z,.083,.21,.085);
      oval(g,cream,s*.135,.069,z-.032,.09,.067,.117);
    }
    if(cat){
      part(head,new T.ConeGeometry(.117,.243,4),fur,s*.153,.222,0).rotation.z=-s*.18;
      part(head,new T.ConeGeometry(.063,.155,4),"#f9b9a2",s*.155,.225,-.065);
      for(const y of [-.115,-.068]) box(head,cream,s*.18,y,-.248,.27,.008,.009).rotation.z=s*.16;
    } else oval(head,"#5a3329",s*.245,-.012,.03,.105,.24,.135).rotation.z=s*.27;
    oval(head,"#1b2430",s*.102,.036,-.223,.036,.048,.029);
    oval(head,cream,s*.103,.056,-.246,.011,.014,.009);
    oval(head,cream,s*.058,-.084,-.217,.097,.083,cat?.058:.14);
  }
  oval(head,cat?"#e49991":"#271e22",0,-.045,cat?-.276:-.352,.044,.032,.031);
  const tail=group(g,0,.43,.33);
  oval(tail,fur,0,.23,.14,.054,.336,.067).rotation.x=.52;
  oval(tail,cream,0,.5,.3,.059,.084,.066);
  g.userData.tail=tail;
  if(!cat) g.scale.setScalar(1.23);
  contactShadow(g,.39,.61);
  return g;
}

function petDisplay(interior,walls){
  pets.forEach((s,i)=>{
    const x=i?3.5:-3.5;
    cushion(interior,"#205963",x,.24,0,3.8,.47,3.1);
    cushion(interior,"#f1bd76",x,.54,0,3.45,.18,2.77);
    const pet=petModel(interior,s);
    pet.position.set(x,.64,0);pet.rotation.y=i?2.45:-2.45;
    pet.scale.multiplyScalar(1.35);
    box(interior,enamel(s.name+" · "+s.price+" €","#1b5966"),x,.39,1.58,2.33,.49,.08);
    planter(interior,x*1.5,0,-2.5);
    pendant(interior,x,3.84,0);
    walls.push({x,z:0,w:3.8,d:3.1});
  });
}
const petSupplies=[
  {id:"ball",name:"Balle de jeu",price:4,note:"Les animaux s’ennuient moins vite"},
  {id:"bowl",name:"Distributeur de croquettes",price:12,note:"La satiété dure deux fois plus longtemps"},
  {id:"tree",name:"Arbre à chat",price:18,note:"Moka joue et grimpe à la maison"},
  {id:"bed",name:"Coussin pour chien",price:10,note:"Un coin pour Paco dans le salon"},
  {id:"tray",name:"Litière automatique",price:20,note:"La litière reste propre"}
];
function petShopMenu(receipt=""){
  if(typeof receipt!=="string") receipt="";
  const {supplies}=game.family;
  menu(petShop.name,"<p>"+(receipt || "Livraison chez toi après paiement")+" · Solde "+game.cash+" €</p>");
  function offer(item,stock,label,note){
    action(label+" · "+item.price+" €",()=>{
      if(game.cash<item.price || stock[item.id]) return;
      game.cash-=item.price;
      stock[item.id]=stock===supplies?true:{food:100,fun:100,clean:100,accidents:0,waiting:0};
      if(item.id==="tray"){
        residents.delete("litière");
        if(game.family.pets.chat) game.family.pets.chat.clean=100;
      }
      showFamily();save();petShopMenu(item.name+" · Livré");
    },stock[item.id]?"Déjà chez toi":game.cash<item.price?"Solde insuffisant":note)
      .disabled=!!stock[item.id] || game.cash<item.price;
  }
  for(const s of pets) offer(s,game.family.pets,s.name+" · "+s.id,"Acheter");
  content.insertAdjacentHTML("beforeend","<b>Accessoires</b>");
  for(const item of petSupplies) offer(item,supplies,item.name,item.note);
  if(room?.door.type!=="Animalerie") action("Trouver le magasin",()=>{
    route=petShop;dismiss();if(room) exitRoom();
  },"Afficher sur le GPS").disabled=!!game.inside?.cart?.length;
  action("Retour",dismiss);
}
const cleaningPrice=15;
function dirtCount(){
  return Object.values(game.family.pets).reduce((total,p)=>total+p.accidents,0);
}
function nearDirt(){
  return atHome() && household.children.some(m=>m.userData.dirt && distance(m.position,game.inside)<1.65);
}
function cleaningAction(){
  const n=dirtCount();
  if(n || game.family.cleaning) action("Ménage",cleaningMenu,game.family.cleaning?"Intervention en cours":n+(n===1?" trace":" traces")+" · Gratuit ou à domicile");
}
function cleaningMenu(){
  const job=game.family.cleaning,n=dirtCount();
  const status=job?(job.time<0?"En route":"Ménage en cours")+" · Déjà payé":n+(n===1?" trace":" traces")+" au sol · Solde "+game.cash+" €";
  menu("Ménage","<p>"+status+"</p>");
  if(!job && n){
    action("Nettoyer moi-même",()=>{
      if(!atHome() || game.family.cleaning || !dirtCount()) return;
      advanceTime(5);
      for(const p of Object.values(game.family.pets)) p.accidents=p.pile=p.waiting=0;
      showFamily();dismiss();save();notify("Le sol est propre");
    },atHome()?"Tout le sol · Gratuit · 5 min de jeu":"Rejoins le rez-de-chaussée de ta maison").disabled=!atHome();
    action("Appeler la femme de ménage · "+cleaningPrice+" €",()=>{
      if(game.family.cleaning || !dirtCount() || game.cash<cleaningPrice) return;
      game.cash-=cleaningPrice;
      game.family.cleaning={time:-3,x:0,z:6};
      dismiss();save();notify("Femme de ménage en route · −"+cleaningPrice+" €");
    },game.cash<cleaningPrice?"Solde insuffisant":"Tout le sol · Arrivée dans 3 min de jeu").disabled=game.cash<cleaningPrice;
  }
  action("Retour",dismiss);
}

function cleanerModel(){
  const g=person(1,"#198477");
  box(g,"#f1e7d2",0,1.04,-.15,.32,.5,.04);
  box(g,"#164f59",0,.97,-.18,.21,.1,.02);
  const mop=group(g,.245,0,-.52);
  const shaft=part(mop,tire,metal,0,.76,.19,.021,1.47,.021);
  shaft.rotation.x=.25;
  box(mop,"#14a596",0,.062,0,.5,.069,.17);
  box(mop,"#eee9df",0,.018,0,.54,.04,.2);
  g.userData.mop=mop;
  return g;
}
function cleaningTarget(){
  return household.children.findLast(m=>m.userData.dirt);
}
function advanceCleaning(minutes){
  const job=game.family.cleaning;
  if(!job) return;
  if(job.time<0 && job.time+minutes>=0 && atHome()) notify("La femme de ménage est arrivée");
  job.time+=minutes;
  while(job.time>=5 && dirtCount()){
    const mark=atHome() && cleaningTarget();
    if(mark){job.x=mark.position.x-.24;job.z=mark.position.z+.56}
    const species=pets.findLast(s=>game.family.pets[s.id]?.accidents);
    const p=game.family.pets[species.id];
    p.accidents--;
    if(p.pile>p.accidents) p.pile=0;
    p.waiting=0;
    job.time-=5;
    if(atHome()) showFamily();
  }
  if(!dirtCount() && job.time>=3){
    delete game.family.cleaning;
    cleaner?.removeFromParent();
    notify("Ménage terminé · Le sol est propre");
  }
}
let cleaner;
function animateCleaner(t){
  const job=game.family.cleaning;
  if(!job || job.time<0 || !atHome()) return;
  const target=cleaningTarget();
  cleaner ??=cleanerModel();
  if(cleaner.parent!==household) household.add(cleaner);
  const dx=(target?target.position.x-.24:0)-job.x,dz=(target?target.position.z+.56:6)-job.z;
  const a=Math.min(1,job.time/3);
  cleaner.position.set(job.x+a*dx,.04,job.z+a*dz);
  cleaner.rotation.y=a<1?Math.atan2(-dx,-dz):0;
  stride(cleaner,t*8,a<1?.75:0);
  const sweep=a===1?Math.sin(t*7):0;
  cleaner.userData.mop.position.x=.245+sweep*.19;
  cleaner.userData.limbs[1].arm.rotation.x=.29;
  cleaner.userData.limbs[1].arm.rotation.z=.07+sweep*.18;
}

function familyTime(minutes){
  const {supplies,cleaning}=game.family;
  if(cleaning) advanceCleaning(minutes);
  for(const s of pets){
    const p=game.family.pets[s.id];
    if(!p) continue;
    const play=7.5+(supplies.ball?4:0)+(s.id==="chat" && supplies.tree?6:0);
    const auto=s.id==="chat" && supplies.tray;
    const delay=Math.max(0,Math.min((p.fun-20)*play,auto?Infinity:(p.clean-20)*10));
    p.food=Math.max(0,p.food-minutes/(supplies.bowl?22:11));
    p.fun=Math.max(0,p.fun-minutes/play);
    p.clean=auto?100:Math.max(0,p.clean-minutes/10);
    if(cleaning || p.clean>20 && p.fun>20) continue;
    p.waiting+=Math.max(0,minutes-delay);
    if(p.waiting>=120){
      const count=Math.floor(p.waiting/120);
      p.waiting%=120;
      if(p.accidents>=3) continue;
      if(p.accidents<2 && p.accidents+count>=2) p.pile=2;
      p.accidents=Math.min(3,p.accidents+count);
      notify(s.name+" a sali le sol · Actions → Ménage");
      if(atHome()) showFamily();
    }
  }
}
function atHome(){
  return room?.decor && ownsHome(room.door) && !room.upper;
}
function nearGabriel(){
  return room.door.index===3 && game.family.stage<3 && !inLine() && !nearShelf() &&
    distance(game.inside,residents.get("Gabriel").position)<2;
}
function familyMenu(){
  const family=game.family,home=atHome(),cafe=room?.door.index===3;
  const stages=["Faire connaissance","Amis","En rendez-vous","En couple"];
  menu("Famille",`<p>Gabriel · ${stages[family.stage]}<br>Enfants · ${family.children.join(" et ") || "Aucun"}</p>`);
  cleaningAction();
  function activity(name,note,minutes,apply){
    action(name,()=>{
      advanceTime(minutes);apply();showFamily();save();familyMenu();
    },note);
  }
  function guide(place){
    action(place.name,()=>{
      route=place;dismiss();if(room) exitRoom();
    },"Activer le GPS").disabled=!!game.inside?.cart?.length;
  }
  if(family.stage<3){
    if(cafe){
      const step=family.stage;
      activity(["Discuter avec Gabriel","Proposer un rendez-vous","Se mettre en couple"][step],
        ["Gabriel, 27 ans, aime la voile et les animaux.","Une promenade ensemble au bord de l’eau","Gabriel souhaite partager ta vie et habiter avec toi."][step],
        [15,45,20][step],()=>family.stage++);
    } else guide(places[3]);
  } else if(home){
    activity("Passer du temps avec Gabriel","30 min ensemble",30,()=>family.moments++);
    if(family.children.length<2){
      const name=family.children.length?"Noé":"Lou";
      activity("Adopter "+name,"Accueillir un enfant dans la famille · 2 h",120,()=>family.children.push(name));
    }
    for(const child of family.children) activity("Jouer avec "+child,"20 min",20,()=>family.moments++);
    content.insertAdjacentHTML("beforeend","<small>Moments en famille · "+family.moments+"</small>");
  } else guide(residence());
  if(home){
    for(const s of pets){
      const p=family.pets[s.id];
      if(!p) continue;
      const clean=s.id==="chat"?"Litière":"Sortie";
      content.insertAdjacentHTML("beforeend",`<p>${s.name} · ${p.fun<=20?"S’ennuie":p.food<=20?"A faim":"À la maison"}<br>Satiété ${Math.round(p.food)} % · Jeu ${Math.round(p.fun)} % · ${clean} ${Math.round(p.clean)} %</p>`);
      activity("Jouer avec "+s.name,"15 min",15,()=>{p.fun=100;p.waiting=0});
      activity("Nourrir "+s.name,"Remplir la gamelle",5,()=>p.food=100);
      activity(s.id==="chat"?"Changer la litière":"Promener "+s.name,s.id==="chat"?"5 min":"20 min",s.id==="chat"?5:20,()=>{p.clean=100;p.waiting=0});
    }
  } else if(Object.keys(family.pets).length){
    content.insertAdjacentHTML("beforeend","<p>Retrouve tes animaux au rez-de-chaussée de ta maison.</p>");
  }
  action("Animalerie",petShopMenu,"Acheter des animaux et des accessoires");
  action("Retour",dismiss);
}

const household=new T.Group();
const residents=new Map();
function showFamily(){
  household.removeFromParent();
  if(!room) return;
  const home=atHome(),family=game.family;
  if(!home && room.door.index!==3) return;
  household.clear();
  room.interior.add(household);
  function place(id,create,x,z){
    if(!residents.has(id)) residents.set(id,create());
    const mesh=residents.get(id);
    household.add(mesh);
    for(let i=0;i<60;i++){
      const a=i*2.4,r=.51*Math.sqrt(i);
      const px=x+r*Math.sin(a),pz=z+r*Math.cos(a);
      if(roomBlocked(px,pz) || household.children.some(m=>m!==mesh && Math.hypot(m.position.x-px,m.position.z-pz)<.85)) continue;
      mesh.position.set(px,.04,pz);
      break;
    }
    mesh.rotation.y=pi;
    return mesh;
  }
  if(home?family.stage===3:family.stage<3){
    place("Gabriel",()=>person(2,"#227b89"),home?-3.2:-1.3,home?-.55:1.55);
  }
  if(!home) return;
  family.children.forEach((name,i)=>{
    const child=place(name,()=>person(i?2:1,i?"#f19d38":"#9671c1"),i?1.9:-1.32,-1.69);
    child.scale.set(.68,.62,.68);
  });
  const {supplies}=family;
  if(supplies.ball) place("ball",()=>oval(household,"#ed5838",0,0,0,.18,.18,.18),-.58,2.1).position.y=.19;
  if(supplies.bowl) place("bowl",()=>{
    const g=group(household);
    part(g,tire,"#298787",0,.15,0,.4,.3,.4);
    part(g,tire,"#97512b",0,.31,0,.34,.05,.34);
    part(g,tire,"#fff2cd",0,.51,-.22,.25,.64,.25);
    return g;
  },2.3,-4.25);
  if(supplies.bed) place("dogBed",()=>cushion(household,"#c15839",0,0,0,1.56,.24,1.17),4.6,5.25).position.y=.14;
  if(supplies.tree) place("tree",()=>{
    const g=group(household);
    for(let i=0;i<3;i++){
      part(g,tire,"#d4ad74",0,.4+i*.7,0,.13,.8,.13);
      cushion(g,"#267c6d",i%2?.22:-.22,.74+i*.7,0,1.1,.15,.93);
    }
    return g;
  },-5.7,2.25);
  for(const [i,s] of pets.entries()){
    const p=family.pets[s.id];
    if(!p) continue;
    const x=i?2.16:-1.22;
    const pet=place(s.id,()=>petModel(household,s),x,1.52);
    pet.userData.rest=i?supplies.bed: supplies.tree;
    for(let n=0;n<p.accidents;n++){
      const solid=p.pile===n+1;
      place(s.id+(solid?"pile":"")+n,()=>{
        if(!solid) return oval(household,"#cfad52",0,0,0,.39,.017,.26);
        const pile=group(household);
        oval(pile,"#77482c",-.08,.058,0,.14,.092,.11);
        oval(pile,"#865334",.11,.062,.025,.11,.088,.12);
        oval(pile,"#99603a",.02,.15,0,.105,.08,.097);
        return pile;
      },x+n*.76,3+n*.63).userData.dirt=true;
    }
    if(!i) place("litière",()=>{
      const tray=group(household);
      box(tray,"#346766",0,.1,0,1.18,.19,.85);
      box(tray,"#e8c991",0,.21,0,1.02,.08,.72);
      if(supplies.tray) box(tray,"#85d5ce",0,.39,-.44,1.16,.65,.14);
      return tray;
    },-5.8,4.4);
  }
}
function animateFamily(t){
  if(!room || !household.parent) return;
  animateCleaner(t);
  for(const m of household.children){
    if(m===cleaner) continue;
    if(!m.userData.limbs && !m.userData.tail) continue;
    const p=game.inside;
    m.rotation.y=Math.atan2(m.position.x-p.x,m.position.z-p.z);
    if(m.userData.tail){
      const cat=m===residents.get("chat");
      const base=residents.get(cat?"tree":"dogBed");
      if(m.userData.rest && base){
        const climb=cat?clamp(Math.sin(t*.43)*2,0,1):1;
        m.position.x=base.position.x+(cat?-.21:0);
        m.position.z=base.position.z+(cat?1.1*(1-climb):0);
        m.position.y=cat?.06+2.21*climb:.27;
      } else m.position.y=.045+.014*Math.sin(t*3);
      m.userData.tail.rotation.z=Math.sin(t*3)*.65;
    } else stride(m,t*2,.035);
  }
}
