"use strict";

const cushionShape=new T.BoxGeometry(1,1,1,6,6,6);
{
  const {position,normal}=cushionShape.attributes;
  const point=new T.Vector3(),core=new T.Vector3();
  for(let i=0;i<position.count;i++){
    point.fromBufferAttribute(position,i);
    core.copy(point).clampScalar(-.37,.37);
    point.sub(core).normalize();
    normal.setXYZ(i,point.x,point.y,point.z);
    point.multiplyScalar(.13).add(core);
    position.setXYZ(i,point.x,point.y,point.z);
  }
}
function cushion(g,c,x,y,z,w,h,d){
  return part(g,cushionShape,c,x,y,z,w,h,d);
}
function planter(g,x,y,z){
  part(g,tire,"#c7794e",x,y+.24,z,.3,.49,.3);
  part(g,tire,"#532f24",x,y+.49,z,.27,.03,.27);
  for(let i=0;i<9;i++){
    const a=2.4*i;
    const leaf=oval(g,["#3f7041","#68883a","#215940"][i%3],x+.22*Math.sin(a),y+.79+i*.033,z+.22*Math.cos(a),.105,.48,.12);
    leaf.rotation.order="YXZ";leaf.rotation.y=a;leaf.rotation.x=.52+i%3*.24;
  }
}
function pendant(g,x,y,z){
  part(g,tire,"#493c32",x,y/2+2.25,z,.023,4.5-y,.023);
  part(g,new T.CylinderGeometry(.16,.56,.47,24), "#c78243",x,y,z);
  part(g,tire,lights,x,y-.24,z,.51,.025,.51);
  const lamp=new T.PointLight(0xffcb81,5,4);
  lamp.position.set(x,y-.33,z);g.add(lamp);
}
function decorateHome(interior,originals,extra,upper){
  const g=new T.Group();
  const cream="#efe1ca";
  for(const s of [-1,1]){
    const shift=s>0?extra:0;
    box(g,cream,6.81*s+shift,.11,0,.1,.22,13.8);
    box(g,cream,extra/2,.11,6.81*s,13.8+extra,.22,.1);
    part(g,tire,"#916e45",s*6.57+shift,3.98,0,.036,12.5,.036).rotation.x=pi/2;
    for(const z of [-5.3,-1.7,2.1,5.7]) for(let i=0;i<5;i++){
      box(g,i%2?"#ddc9ae":"#fbefd8",s*(6.55+i%2*.08)+shift,2.1,z+i*.122-.23,.11,3.72,.13);
    }
  }
  for(const x of [-4.94,-3.11]){
    const print=texture(256,c=>{
      c.fillStyle="#f1d5a5";c.fillRect(0,0,256,256);
      c.fillStyle=x<-4?"#ce562b":"#dd913a";c.beginPath();c.arc(x<-4?95:154,101,64,0,pi*2);c.fill();
      for(const [j,color] of ["#678179","#285756","#123f45"].entries()){
        c.fillStyle=color;c.beginPath();c.moveTo(0,256);
        c.quadraticCurveTo(64,34+j*68,256,154+j*29);c.lineTo(256,256);c.fill();
      }
    });
    box(g,"#a87142",x,2.9,-6.76,1.56,1.67,.09);
    box(g,new T.MeshBasicMaterial({map:print}),x,2.9,-6.69,1.41,1.52,.07);
  }
  for(const [parent,x,z,w,d] of [[originals.bed,-4,-3.85,3,3.6],[originals.sofa,4,2,2,3.7],[originals.table,1.35,.8,1.2,1.8],[interior,4,-5.7,4.1,1.6]]){
    const base=group(parent,x,.01,z);contactShadow(base,w,d);
  }
  for(const z of [.72,2,3.28]){
    cushion(originals.sofa,"#347d79",3.9,.63,z,1.57,.28,1.24);
    cushion(originals.sofa,"#35736f",4.56,1.09,z,.35,.92,1.24).rotation.z=-.12;
  }
  for(const x of [-4.86,-3.16]) cushion(originals.bed,"#e8a051",x,1.26,-4.88,1.28,.6,.35).rotation.x=-.26;
  for(let j=0;j<2;j++){
    box(g,"#84512f",-1.52,.25+.38*j,-5.1,.93,.34,.06);
    oval(g,metal,-1.52,.26+.38*j,-5.05,.06,.044,.04);
  }
  box(g,"#ae7343",0,2.67,-6.63,.055,1.95,.055);
  const rug=texture(512,(c,n)=>{
    c.fillStyle="#e1c298";c.fillRect(0,0,n,n);
    for(let i=0;i<4;i++){
      c.lineWidth=i===1?10:3;c.strokeStyle=["#9b4e35","#994931","#ffdfad","#285557"][i];
      c.strokeRect(9+i*9,9+i*9,n-18-i*18,n-18-i*18);
    }
    for(let i=0;i<5;i++)for(let j=0;j<5;j++){
      c.save();c.translate(82+i*87,82+j*87);c.rotate(pi/4);
      c.strokeStyle=(i+j)%2?"#af694a":"#437374";c.lineWidth=7;
      c.strokeRect(-24,-24,48,48);c.fillStyle="#f8e6bf";c.fillRect(-10,-10,20,20);c.restore();
    }
    c.fillStyle="#56332121";for(let i=0;i<n;i+=3)c.fillRect(0,i,n,1);
  });
  box(g,new T.MeshStandardMaterial({map:rug}),.9,.022,1,3.9,.025,4.3);
  if(!upper){
    box(g,"#333c42",4,.58,-5.11,1.1,.92,.09);
    box(g,"#161d25",4,.52,-5.05,.88,.55,.06);
    box(g,metal,4,.83,-4.99,.92,.061,.05);
    for(const x of [3.7,4,4.3]) part(g,tire,metal,x,.97,-5.04,.05,.08,.05).rotation.x=pi/2;
    for(const x of [2.4,5.6]) box(g,lights,x,2.07,-6.28,1.5,.04,.32);
    box(g,metal,5.43,1.25,-5.86,.94,.045,.71);
    box(g,"#434e4f",5.43,1.28,-5.86,.78,.024,.57);
    box(g,metal,5.43,1.54,-6.23,.06,.53,.06);
    box(g,metal,5.43,1.82,-6.12,.06,.06,.29);
  }
  planter(g,-6.08,0,-.55);planter(g,6,0,-4.1);
  batch(g,interior);
  pendant(interior,1.5,3.68,1.05);
  pendant(interior,3.67,3.78,-4);
}

const collectionIKU=[
  {id:"sofa",name:"Canapé Sol",price:180,x:4,z:2,w:4.3,d:2,angle:-pi/2},
  {id:"chair",name:"Fauteuil Lune",price:85,x:-3.9,z:2.6,w:1.75,d:1.65,angle:2.1},
  {id:"bed",name:"Lit Dune",price:210,x:-4,z:-3.85,w:3.4,d:4.6},
  {id:"table",name:"Table basse Rio",price:65,x:1.35,z:.8,w:2,d:1.15,angle:pi/2},
  {id:"books",name:"Bibliothèque Alba",price:120,x:-3.95,z:6.25,w:3,d:.74,angle:pi},
  {id:"lamp",name:"Lampadaire Halo",price:45,x:-5.85,z:1.7,w:.8,d:.8}
];
const finishes=[["Argile","#c46747"],["Lagon","#267775"],["Miel","#dbaa56"],["Crème","#f1dfbf"]];
function ikuSign(){
  return new T.MeshBasicMaterial({map:texture(512,c=>{
    c.fillStyle="#113b37";c.fillRect(0,0,512,512);
    c.textAlign="center";c.scale(1,3.4);
    c.fillStyle="#ffd187";c.font="900 110px Arial";c.fillText("I K U",256,97);
    c.font="bold 20px Arial";c.fillStyle="#fff6de";c.fillText("M O B I L I E R    •    M A I S O N",256,132);
  })});
}
function furnitureModel(parent,item,x,z){
  const g=group(parent,x,0,z),wood="#794c32",cream="#f9edda";
  const tint=new T.MeshStandardMaterial({color:finishes[collectionIKU.indexOf(item)%4][1]});
  const {w,d,id}=item;
  contactShadow(g,w*.82,d*.85);
  if(id==="lamp"){
    part(g,tire,wood,0,.09,0,.42,.18,.42);
    part(g,tire,metal,0,1.3,0,.044,2.4,.044);
    part(g,new T.CylinderGeometry(.33,.56,.67,24),tint,0,2.49,0);
    part(g,tire,lights,0,2.14,0,.52,.025,.52);
  } else if(id==="books"){
    for(const s of [-1,1]) box(g,wood,s*1.45,1.32,0,.1,2.64,.72);
    for(let i=0;i<5;i++){
      box(g,tint,0,.13+i*.61,0,w,.09,d);
      if(i<4) for(let j=0;j<10;j++){
        const h=.29+(i*3+j)%5*.05;
        box(g,[cream,"#345561","#b75c39","#d2ae66"][(i+j)%4],-1.23+j*.245,.18+h/2,.08,.19,h,.43);
      }
    }
  } else {
    for(const s of [-1,1]) for(const u of [-1,1]) box(g,wood,s*(w/2-.2),.23,u*(d/2-.21),.11,.46,.11);
    if(id==="table"){
      box(g,tint,0,.46,0,w,.14,d);
      box(g,wood,0,.23,0,1.7,.06,.91);
      box(g,"#2b4240",-.38,.58,.06,.6,.09,.43).rotation.y=.22;
      part(g,tire,cream,.46,.66,0,.14,.27,.14);
    } else if(id==="bed"){
      box(g,wood,0,.4,0,w,.38,d);
      for(let j=-2;j<=2;j++) cushion(g,tint,j*.68,1,-2.16,.65,1.9,.26);
      box(g,cream,0,.75,0,w,.38,d-.19);
      cushion(g,tint,0,.99,.65,w+.04,.29,3.34);
      for(const s of [-1,1]) oval(g,cream,s*.79,1.11,-1.47,.74,.24,.53);
      for(let j=0;j<6;j++) box(g,cream,0,1.14,1.28+j*.1,w+.05,.027,.04);
    } else {
      box(g,tint,0,.44,0,w,.43,d);
      const n=id==="chair"?1:3;
      for(let j=0;j<n;j++){
        const span=(w-.48)/n,dx=(j-(n-1)/2)*span;
        cushion(g,tint,dx,.73,.11,span-.035,.27,d-.24);
        cushion(g,tint,dx,1.06,-d*.37,span-.025,1.04,.39).rotation.x=-.13;
      }
      for(const s of [-1,1]){
        cushion(g,tint,s*(w/2-.13),.79,0,.27,.72,d);
        oval(g,cream,s*(w/2-.51),1.1,-.16,.27,.43,.38).rotation.z=s*.36;
      }
    }
  }
  return {g,tint};
}
function installDecor(interior,walls,originals){
  return collectionIKU.map(item=>{
    const model=furnitureModel(interior,item,item.x,item.z);
    const pivot=group(interior,item.x,0,item.z);
    pivot.add(model.g);
    model.g.position.set(0,0,0);
    model.g.rotation.y=item.angle || 0;
    const original=originals[item.id];
    const finishes=[];
    if(original){
      pivot.add(original);
      original.position.set(-item.x,0,-item.z);
      const shades={bed:["53a7a5"],sofa:["246c70","347d79","35736f"],table:["b1794d"]};
      original.traverse(m=>{
        if(!m.isMesh || !shades[item.id].includes(m.material.color.getHexString())) return;
        m.material=m.material.clone();
        finishes.push({material:m.material,base:m.material.color.clone()});
      });
    }
    const wall={display:original?pivot:model.g};
    walls.push(wall);
    return {...model,item,original,pivot,wall,finishes};
  });
}
function applyDecor(home=room,plan=ownsHome(home.door)?housePlan(home.door):{}){
  applyPlan(home,plan);
  for(const {item,g,original,tint,finishes} of home.decor){
    const color=ownsHome(home.door) && game.decor[item.id];
    const custom=plan[home.upper?"floor":"ground"]?.[item.id]?.color;
    g.visible=!!color;
    if(original) original.visible=!color;
    if(color) tint.color.set(custom || color);
    for(const {material,base} of finishes) material.color.set(custom || base);
  }
  if(home===room && roomBlocked(game.inside.x,game.inside.z)) Object.assign(game.inside,{x:0,z:3.5});
}
function furnishingMenu(item){
  const owned=item.id in game.decor;
  menu("IKU · "+item.name,"<p>"+(owned?"Déjà acheté · Choisis une finition gratuite":"Livraison et installation incluses · "+item.price+" €")+"<br>Solde "+game.cash+" €</p>");
  for(const [name,color] of finishes){
    const active=game.decor[item.id]===color;
    action('<i style="display:inline-block;width:16px;height:16px;border-radius:50%;background:'+color+'"></i> '+name,()=>{
      if(!owned){
        if(!room.showroom || game.cash<item.price || item.id in game.decor) return;
        game.cash-=item.price;
      }
      game.decor[item.id]=color;
      if(room.decor) applyDecor();
      dismiss();save();notify(item.name+" · "+name+" installé chez toi");
    },active?"Installé":owned?"Installer":"Acheter · "+item.price+" €").disabled=active || !owned && game.cash<item.price;
  }
  if(game.decor[item.id]) action("Ranger ce meuble",()=>{
    game.decor[item.id]=null;
    if(room.decor) applyDecor();
    dismiss();save();
  });
  action("Retour",()=>decorMenu());
}
function decorMenu(){
  const shop=room.showroom;
  menu(shop?"IKU · Collection":"Aménager ma maison","<p>"+(shop?"Paiement sur place · Livraison immédiate":"Change la couleur de tes meubles ou range-les gratuitement.")+"<br>Solde "+game.cash+" €</p>");
  if(!shop){
    action("Plan de la maison",editHome,"Déplacer, pivoter et construire",true);
    action("Aller chez IKU",()=>{route=iku;dismiss();exitRoom()},"Sortir et activer le GPS");
  }
  for(const item of collectionIKU){
    const owned=item.id in game.decor;
    if(shop || owned) action(item.name,()=>furnishingMenu(item),owned?game.decor[item.id]?"Installé":"Rangé":item.price+" €");
  }
  action("Retour",dismiss);
}
function makeShowroom(){
  const interior=new T.Scene(),walls=[],stands=[];
  const shell=new T.Group();
  const pine="#c99b66",dark="#133f3d";
  interior.add(new T.HemisphereLight(0xfff3e0,0xcca78a,1.9));
  const sun=new T.DirectionalLight(0xffe6be,1.15);
  sun.position.set(6,10,5);interior.add(sun);
  box(shell,"#e6d9c6",0,-.08,0,24,.16,24);
  box(shell,"#374a4a",0,6.1,0,24,.2,24);
  for(const s of [-1,1]){
    box(shell,dark,0,3,s*12,24,6,.2);
    box(shell,"#f6ead9",s*12,3,0,.2,6,24);
    for(const z of [-8.8,-3.95,2.38,8.48]) planter(shell,s*6.37,0,z);
    box(shell,pine,s*2,.015,0,.07,.02,23.9);
    for(let i=-5;i<=5;i++){
      box(shell,metal,0,5.86,i*2,24,.24,.14);
      box(shell,lights,s*4,5.69,i*2,5,.05,.12);
    }
    for(let j=0;j<20;j++) box(shell,pine,s*(4.25+.39*j),3,-11.78,.14,6,.16);
  }
  box(shell,ikuSign(),0,3.8,-11.7,8,2.4,.15);
  box(shell,dark,0,.6,-9.6,6,1.2,1.13);
  box(shell,pine,0,1.25,-9.6,6.12,.12,1.24);
  walls.push({x:0,z:-9.6,w:6,d:1.13});
  const clerk=person(1,"#e89135");
  interior.add(clerk);clerk.position.set(0,0,-10.65);clerk.rotation.y=pi;
  box(shell,pine,0,1.85,11.8,3.3,3.7,.18);
  box(shell,ikuSign(),0,4.52,11.6,4.3,1.26,.14);
  for(const [i,item] of collectionIKU.entries()){
    const s=i%2?1:-1,z=5.3-Math.floor(i/2)*6.35,x=5*s;
    const bay=group(shell,x,0,z);
    for(let j=0;j<7;j++) box(bay,"#bb905d",s*2.7,1.65,-2.36+j*.13,.09,3.3,.063);
    box(bay,lights,s*2.73,3.22,0,.09,.062,5.25);
    box(bay,pine,0,.09,0,5.5,.18,5.25);
    box(bay,i%3===0?"#95aea4":"#faf0d9",0,.19,0,5.23,.04,5.01);
    box(bay,i%3===1?"#c0714d":"#205351",s*2.83,1.64,0,.15,3.28,5.25);
    const {g}=furnitureModel(bay,item,0,0);
    g.position.y=.23;g.rotation.y=-s*1.14;
    g.scale.setScalar(.91);
    const tag=texture(512,c=>{
      c.fillStyle="#113b37";c.fillRect(0,0,512,512);c.scale(1,3.2);
      c.fillStyle="#fff6e3";c.font="bold 44px Arial";c.fillText(item.name,28,66,451);
      c.fillStyle="#ffd187";c.font="bold 57px Arial";c.fillText(item.price+" €",28,134);
    });
    box(bay,new T.MeshBasicMaterial({map:tag}),-s*1.35,.61,2.5,2.54,.8,.09).rotation.y=-s*.32;
    walls.push({x,z,w:5.7,d:5.3});
    stands.push({x,z,item});
  }
  batch(shell,interior);
  return {interior,walls,stands,showroom:true,half:12};
}
function nearbyDisplay(){
  return room.stands.find(s=>Math.abs(game.inside.x-s.x)<4.4 && Math.abs(game.inside.z-s.z)<3.15)?.item;
}
