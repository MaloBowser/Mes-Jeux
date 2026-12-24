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
    box(g,"#375767",.58*s,1.54,7.18,1.07,2.67,.04).userData.leaf=s;
    box(g,"#fbd08d",.17*s,1.36,7.23,.035,.61,.09).userData.leaf=s;
    box(g,metal,.58*s,.38,7.21,1.06,.16,.03).userData.leaf=s;
    box(g,"#dfd2b8",s*1.35,1.6,7.05,.17,3.2,.35);
  }
  box(g,trim,0,3.07,7.67,3.4,.18,1.55);
  box(g,lights,0,2.954,7.74,2.6,.044,.14);
  if(place?.type==="Résidence"){
    const shutter=group(g,4.3,0,7.15);
    box(shutter,"#1b303a",0,1.51,0,4.92,3.02,.16);
    const inside=texture(256,c=>{
      c.fillStyle="#14232d";c.fillRect(0,0,256,256);
      c.fillStyle="#344550";c.fillRect(52,42,152,146);
      c.fillStyle="#657078";c.beginPath();c.moveTo(52,188);c.lineTo(204,188);c.lineTo(256,256);c.lineTo(0,256);c.fill();
      c.fillStyle="#f1b553";for(const x of [58,187]) c.fillRect(x,64,10,124);
      c.fillStyle="#fff6cd";c.fillRect(62,23,132,7);c.fillRect(82,49,92,4);
    });
    box(shutter,new T.MeshBasicMaterial({map:inside}),0,1.51,.086,4.48,2.88,.01);
    for(let i=0;i<10;i++) box(shutter,"#415865",0,.23+.267*i,.11,4.48,.239,.09);
    for(const dx of [-1.52,-.51,.51,1.52]) box(shutter,lights,dx,2.35,.17,.84,.21,.03);
    box(shutter,"#6ee4c1",0,.17,.18,4.48,.07,.03);
    const label=texture(256,c=>{
      c.fillStyle="#193442";c.fillRect(0,0,256,256);
      c.fillStyle="#baffea";c.textAlign="center";c.font="bold 44px Arial";
      c.scale(1,4);c.fillText("GARAGE",128,48);
    });
    box(shutter,new T.MeshBasicMaterial({map:label}),0,1.56,.19,2,.48,.04);
    for(const panel of shutter.children.slice(2)) panel.userData.slat=true;
    garages.push(doors.at(-1));
  }
  if(!place && kind<3){
    box(g,trim,0,3.7,7.06,15,.9,.13);
    for(const s of [-1,1]) box(g,trim,s*5.1,3.1,7.5,5,.25,1.5).rotation.x=.12;
  }
  return kind>=0 && kind<3?kind:3;
}
const garages=[];
function animateGarages(dt){
  for(const d of garages){
    const p=pos();
    const open=ownsHome(d) && !d.vacant && !game.heat && !room && !(p.y>0) &&
      Math.abs(p.x-d.x-4.3)<(game.driving?5:2.4) && p.z>d.z && p.z-d.z<(game.driving?10:3);
    if(open && game.driving) deliverCargo(d);
    const lift=clamp((d.lift || 0)+(open?1:-1)*dt*3.4,0,2.9);
    if(lift===(d.lift || 0)) continue;
    d.lift=lift;
    if(d.ruin) continue;
    for(const {instances,i,matrix,slat} of d.parts){
      if(!slat) continue;
      const moved=matrix.clone();
      moved.elements[13]+=lift;
      if(moved.elements[13]>2.95) moved.makeScale(0,0,0);
      instances.setMatrixAt(i,moved);
      instances.instanceMatrix.needsUpdate=true;
    }
  }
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
  return doors.find(d=>!d.vacant && Math.abs(game.x-d.x)<2.45 && (game.z-d.z)*d.side>-.1 &&
    (game.z-d.z)*d.side<3.6 && !fenceCrossing(game,d.x,d.z));
}

let openDoor=null;
function slideDoor(){
  const door=nearDoor();
  const next=door && !door.ruin && !game.heat && Math.abs(door.x-game.x)<1.3 &&
    Math.abs(door.z-game.z)<1.55 && !fires.some(f=>doors[f.id]===door) ? door : null;
  if(!openDoor && !next) return;
  const active=openDoor || next;
  const amount=active===next?clamp((1.55-Math.abs(active.z-game.z))/.85,0,1):0;
  if(!active.ruin) for(const {instances,i,matrix,leaf} of active.parts){
    if(!leaf) continue;
    const slide=matrix.clone();
    slide.elements[12]+=active.side*leaf*amount;
    instances.setMatrixAt(i,slide);
    instances.instanceMatrix.needsUpdate=true;
  }
  openDoor=next;
}

let room=null;
const interiors=new Map();
function stockShelves(interior,goods,furniture,type){
  const stock=new T.Group(),shelves=[];
  for(const [id,product] of goods.entries()){
    const s=id%2?1:-1,x=s*3.25,z=id<2?2.12:-.61;
    shelves.push({x,z,id});
    furniture("#20374a",x,z,1.08,.22,2.65);
    box(stock,"#193b46",x,1.08,z,.08,1.95,2.61);
    const label=texture(512,c=>{
      c.fillStyle=s>0?"#ad3828":"#126356";c.fillRect(0,0,512,512);
      c.fillStyle="#fff6da";c.textAlign="center";c.font="bold 44px Arial";c.scale(1,5);
      c.fillText(product.name+"   "+product.price+" €",256,68,470);
    });
    const sign=new T.MeshBasicMaterial({map:label});
    box(stock,sign,x,2.16,z,.99,.47,2.6);
    const packaging=new T.MeshStandardMaterial({map:texture(128,c=>{
      c.fillStyle=["#16776b","#cf581e","#a63526","#52733c"][id];c.fillRect(0,0,128,128);
      c.fillStyle="#f8d387";c.fillRect(0,7,128,6);c.fillRect(0,115,128,6);
      c.beginPath();c.arc(64,78,25,0,2*pi);c.fill();
      c.fillStyle="#fffcda";c.textAlign="center";c.font="900 22px Arial";
      c.fillText(["PALMA","JUGO","SOL","FRESCO"][id],64,41);
      c.fillStyle="#a74625";c.beginPath();c.arc(64,80,15,0,2*pi);c.fill();
      c.fillStyle="#516c26";c.fillRect(63,57,15,7);
    })});
    for(let j=0;j<3;j++){
      const y=.28+j*.55;
      box(stock,"#f1dfbf",x,y,z,1.14,.08,2.64);
      for(const side of [-1,1]) for(let k=-2;k<=2;k++){
        const px=x+side*.31,pz=z+k*.49;
        if(type==="Vêtements"){
          for(let n=0;n<3;n++) cushion(stock,product.color,px,y+.11+n*.134,pz,.432,.122,.443);
          box(stock,"#f7f1e0",px+side*.224,y+.38,pz,.025,.08,.134);
        } else if(type==="Garage"){
          part(stock,tire,product.color,px,y+.25,pz,.19,.4,.19);
          for(const dy of [.09,.45]) part(stock,tire,metal,px,y+dy,pz,.198,.04,.198);
        } else if(product.item==="fruit"){
          oval(stock,["#dd4731","#eb9e28","#88a841"][j],px,y+.22,pz,.19,.19,.19);
          box(stock,"#4f7934",px,y+.43,pz,.1,.09,.04);
        } else if(product.item==="drinks"){
          part(stock,tire,["#f39127","#e7573d","#65af97"][j],px,y+.24,pz,.15,.39,.15);
          part(stock,tire,packaging,px,y+.26,pz,.155,.21,.155);
          part(stock,tire,"#164054",px,y+.48,pz,.087,.09,.087);
        } else if(product.item){
          box(stock,packaging,px,y+.258,pz,.36,.434,.394);
        } else {
          const color=product.color || ["#d45931","#ffc44f","#3c9b9b"][j];
          box(stock,color,px,y+.26,pz,.39,.41,.38);
          box(stock,"#fff4d3",px,y+.31,pz,.405,.11,.4);
        }
      }
    }
  }
  batch(stock,interior);
  return shelves;
}
function makeRoom(type,wide=false,upper=false,stairs=false){
  if(type==="Mobilier") return makeShowroom();
  const interior=new T.Scene();
  const home=type==="Résidence",school=type==="École",shop=isShop({type});
  const garage=type==="Garage privé",clinic=type===hospital.type;
  const goods=shop?shopGoods(type):null;
  let shelves,decor,staircase;
  const walls=[], wood="#b1794d",ivory="#fff1d5",ink="#20374a";
  const accent=clinic?hospital.color:home?"#246c70":school?"#28564a":shop?"#b94232":"#34558b";
  const view=texture(512,(c,n)=>{
    const img=environment.image;
    c.drawImage(img,img.width*.1,img.height*.28,img.height*.38,img.height*.38,0,0,n,n);
  });
  const windowMat=new T.MeshBasicMaterial({map:view});
  const light=new T.PointLight(0xffe6c6,28,16);
  light.position.set(1,3.8,1);
  interior.add(light,new T.HemisphereLight(0xffefdf,0xe0c2ae,1.62));
  let owner=interior;
  function furniture(color,x,z,w,h,d){
    if(owner===interior) walls.push({x,z,w,d});
    box(owner,color,x,h/2,z,w,h,d);
  }
  const floor=texture(256,c=>{
    if(shop || garage || clinic){
      c.fillStyle=garage?"#66727a":"#dcd7ca";c.fillRect(0,0,256,256);
      c.fillStyle=garage?"#505b60":"#afa995";
      for(let i=0;i<4;i++){c.fillRect(64*i,0,2,256);c.fillRect(0,64*i,256,2)}
      return;
    }
    for(let i=0;i<8;i++){
      c.fillStyle=["#b88057","#c69269","#cf9d73","#ca9569"][i%4];
      c.fillRect(0,32*i,256,32);
      c.fillStyle="#67453275";
      c.fillRect(0,i*32,256,1);
      c.fillRect(i*67%256,i*32,1,32);
      for(let j=0;j<20;j++){
        c.fillStyle=j%3?"#512d1812":"#fff2dc21";
        c.fillRect((j*173+i*65)%256,i*32+j*1.6,18+j*6,.84);
      }
    }
  },5);
  const extra=wide?5:0;
  box(interior,new T.MeshStandardMaterial({map:floor}),extra/2,-.08,0,14+extra,.16,14);
  box(interior,ivory,extra/2,4.6,0,14+extra,.2,14);
  const paintWall=home?new T.MeshStandardMaterial({color:accent}):accent;
  for(const s of [-1,1]){
    const shift=s>0?extra:0;
    box(interior,ivory,s*7+shift,2.25,0,.2,4.5,14);
    box(interior,s>0?ivory:paintWall,extra/2,2.25,s*7,14+extra,4.5,.2);
    for(const z of [-3.6,.2,4]){
      box(interior,ink,s*6.86+shift,2.34,z,.15,2.86,2.99);
      box(interior,windowMat,s*6.77+shift,2.34,z,.05,2.64,2.75);
      box(interior,ivory,s*6.71+shift,2.34,z,.09,2.64,.08);
    }
    if(!home) box(interior,lights,s*3,4.43,0,1.6,.08,4.5);
    part(interior,tire,wood,s*5.95+shift,.42,5.83,.41,.81,.41);
    for(let i=0;i<6;i++) oval(interior,"#398250",s*5.95+shift,1.22,5.83,.17,.81,.21).rotation.z=i*.55;
  }
  box(interior,ink,0,1.55,6.85,2.6,3.1,.12);
  box(interior,wood,0,1.49,6.75,2.3,2.98,.11);
  oval(interior,metal,.8,1.4,6.63,.085,.085,.085);
  box(interior,accent,0,.02,5.8,3,.03,1.48);
  const label=texture(512,c=>{
    c.fillStyle=school?"#173e36":ink;c.fillRect(0,0,512,512);
    c.fillStyle="white";c.textAlign="center";c.font="bold 60px Arial";
    c.scale(1,3);
    c.fillText(clinic?"DR MOREL":school?"COSTA • 3 × 9 = ?":shop?"CAISSE   •   01":type.toUpperCase(),256,106,450);
  });
  box(interior,wood,0,2.67,-6.83,home?3.5:5.68,2.14,.12);
  box(interior,home?windowMat:new T.MeshBasicMaterial({map:label}),0,2.67,-6.74,home?3.29:5.4,1.9,.12);
  const basket=home && !upper?groceries(interior,2.1,1.25,-5.7):null;
  if(home){
    const originals={bed:group(interior),sofa:group(interior),table:group(interior)};
    owner=originals.bed;
    furniture(wood,-4,-3.85,3.4,.52,4.6);
    box(owner,ivory,-4,.71,-3.85,3.35,.4,4.53);
    box(owner,"#53a7a5",-4,.9,-3.12,3.42,.19,3.26);
    box(owner,wood,-4,.79,-6.21,3.5,1.58,.22);
    for(let i=0;i<5;i++) box(owner,"#d1e8e2",-4,1,-1.7-i*.092,3.43,.013,.047);
    owner=interior;
    furniture(wood,-1.52,-5.62,1,.82,1);
    part(interior,tire,metal,-1.52,1.12,-5.62,.06,.65,.06);
    part(interior,tire,lights,-1.52,1.49,-5.62,.34,.43,.34);
    for(const x of [-4.84,-3.17]) oval(originals.bed,"#fffaf7",x,1,-5.43,.74,.195,.42);
    if(upper){
      furniture(wood,4,-5.9,4.8,1.08,1.45);
      box(interior,ink,4,1.89,-5.9,3.8,1.98,.12);
      box(interior,windowMat,4,1.89,-5.82,3.64,1.82,.05);
    } else {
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
    }
    if(wide){
      pendant(interior,9.3,3.78,0);
      box(interior,paintWall,9.45,.02,0,3.6,.03,6);
      planter(interior,10.8,0,-5.86);
    }
    if(stairs) staircase=buildStairs(interior,walls);
    owner=originals.sofa;
    furniture(accent,4,2,2,.61,4.3);
    box(owner,accent,4.84,.94,2,.4,.82,4.3);
    for(const z of [.21,3.79]){
      box(owner,accent,4,.79,z,2,.45,.38);
      oval(owner,"#f0a755",4.35,.96,z<1 ? .75 : 3.25,.25,.41,.42).rotation.z=.34;
    }
    decorateHome(interior,originals,extra,upper);
    owner=originals.table;
    furniture(wood,1.35,.8,1.15,.56,2);
    box(owner,ink,1.3,.61,.45,.72,.08,.51);
    part(owner,tire,ivory,1.51,.7,1.36,.129,.28,.129);
    decor=installDecor(interior,walls,originals);
  } else if(garage){
    for(const s of [-1,1]){
      furniture("#dd9936",s*2.15,0,.42,3.8,.53);
      box(interior,ink,s*1.14,.1,0,.62,.2,5.2);
      box(interior,"#ffbe4f",s*1.83,.012,0,.09,.02,6.1);
    }
    walls.push({x:0,z:0,w:3.35,d:5.2});
    furniture("#af3734",4.9,-4.8,2.6,1.4,1.15);
    for(let i=0;i<5;i++) box(interior,metal,4.9,.26+i*.24,-4.21,2.25,.04,.06);
  } else {
    furniture(wood,0,-3.69,5.8,1.06,1.03);
    box(interior,ivory,0,1.12,-3.69,6,.12,1.22);
    const npc=person(school || clinic?1:2,clinic?"#faffff":school?"#55619d":accent);
    interior.add(npc);
    npc.position.set(0,0,-4.88);
    npc.rotation.y=pi;
    if(clinic){
      npc.position.set(1.74,0,-2.16);
      npc.rotation.y=pi-.28;
      walls.push({x:1.74,z:-2.16,w:.39,d:.34});
      box(npc,accent,-.105,1.33,-.151,.1,.132,.02);
      box(npc,ivory,-.105,1.36,-.164,.077,.034,.01);
      for(const s of [-1,1]){
        box(npc,ink,s*.083,1.393,-.135,.018,.27,.023).rotation.z=-s*.32;
        furniture(metal,4.52*s,.31,2,.56,4.1);
        cushion(interior,"#f9ffff",4.52*s,.73,.31,2.02,.37,4.15);
        cushion(interior,"#92cdce",4.52*s,.92,.82,2.08,.23,3.16);
        cushion(interior,ivory,4.52*s,1.04,-1.23,1.63,.32,.74);
        box(interior,metal,3.15*s,1.25,-1.56,.078,2.5,.078);
        box(interior,ink,3.15*s,2.1,-1.56,1.14,.77,.13);
        for(let i=0;i<16;i++) box(interior,"#83efba",3.15*s-.45+i*.06,2.1+.14*Math.sin(i*1.7),-1.48,.06,.085,.02);
      }
      box(interior,accent,0,.53,-3.15,5.78,1.01,.08);
      box(interior,ivory,0,.53,-3.09,.77,.22,.04);
      box(interior,ivory,0,.53,-3.09,.22,.77,.04);
    } else if(school){
      for(const x of [-3,3]) for(const z of [-.5,2.2]){
        furniture(wood,x,z,2.5,.8,.86);
        furniture(ink,x,z+.87,1,.53,.6);
        box(interior,ink,x,.74,z+1.12,1,.63,.1);
      }
    } else if(type==="Animalerie"){
      petDisplay(interior,walls);
    } else if(type==="BTP"){
      yardStock(interior,-6,-.6);
      yardStock(interior,2,-.6);
      for(const x of [-4,4]) walls.push({x,z:0,w:4.7,d:1.9});
      box(interior,"#e99e38",0,.64,-3.15,5.75,.69,.09);
    } else if(shop){
      shelves=stockShelves(interior,goods,furniture,type);
      for(const s of [-1,1]){
        const base=group(interior,3.25*s,0,.68);
        contactShadow(base,1.39,4.85);
        box(interior,accent,s*2,.52,-3.15,1.75,1,.08);
        for(let i=0;i<6;i++) box(interior,"#b67643",s*(1.22+i*.3),.55,-3.082,.055,.88,.064);
        pendant(interior,1.88*s,3.71,-3.51);
        planter(interior,4.68*s,0,-4.47);
      }
      box(interior,"#1c3032",-.73,1.21,-3.6,2.4,.061,.9);
      for(const dx of [-1.84,.39]) box(interior,metal,dx,1.26,-3.6,.05,.11,.93);
      box(interior,ink,1.92,1.32,-3.39,.4,.24,.49).rotation.x=.26;
      box(interior,"#b0d1cb",1.92,1.46,-3.39,.29,.036,.34).rotation.x=.26;
      if(type==="Épicerie" || type==="Restauration") groceries(interior,-1.52,1.24,-3.67);
      box(interior,ink,.96,1.45,-3.55,.14,.58,.15);
      box(interior,ink,.96,1.74,-3.55,.97,.56,.14);
      box(interior,"#7adfba",.96,1.74,-3.47,.85,.42,.02);
      for(const s of [-1,1]) box(interior,"#e6a739",s*.86,.015,-.47,.06,.02,4.6);
      for(let j=0;j<3;j++) box(interior,"#e6a739",0,.015,.52-1.27*j,1.68,.02,.08);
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
  return {interior,walls,windowMat,basket,goods,shelves,garage,decor,half:7,extra,upper,stairs,staircase,paintWall};
}

function enterRoom(id,resume=false,garage=false){
  const door=doors[id];
  const type=(resume?game.inside.garage:garage)?"Garage privé":door.type;
  room=type==="Résidence"?homeInterior(door,resume && game.inside.upper):standardInterior(type,door);
  if(!resume) game.inside={id,x:0,z:room.half-3.5,angle:0,garage};
  if(room.decor) applyDecor();
  if(room.garage) showStoredVehicle();
  if(roomBlocked(game.inside.x,game.inside.z)) Object.assign(game.inside,{x:0,z:3.5});
  if(room.basket){
    const mine=ownsHome(door);
    if(mine){
      room.kitchen=kitchenFor(door);
      room.kitchen.pantry+=game.baskets;
      game.baskets=0;
    }
    room.basket.visible=mine && room.kitchen.pantry>0;
  }
  queueStart();
  showFamily();
  room.interior.add(player);
  yaw=game.inside.angle;
  pitch=room.goods || room.garage || room.showroom ? .34 : .23;
  vertical=lookDelay=strikeTime=0;
  player.position.set(game.inside.x,.03,game.inside.z);
  notify(room.garage?"Garage de la maison":room.goods?"Rayons sur les côtés · Caisse au fond":door.name+(room.upper?" · Étage":""));
  save();
}
function exitRoom(){
  const unpaid=game.inside.cart?.length;
  if(unpaid){
    for(const id of game.inside.cart) collectGoods(room.goods,id,room.door.type);
    game.raids[game.inside.id]=game.day;
  }
  if(room.garage) hideStoredVehicle();
  household.removeFromParent();
  game.angle=room.door.side>0?1.88:-1.26;
  yaw=game.angle;
  pitch=.29;
  room=null;
  delete game.inside;
  scene.add(player);
  vertical=0;
  player.position.set(game.x,.1,game.z);
  if(unpaid) alarm("Sortie sans payer");
  save();
}
function ownsHome(d){return d.index===game.home || !!d.island}
function protectedHome(d){return !!d.island || d.index>=0 && d.index<3}
function roomHint(){
  const p=game.inside;
  if(nearStairs()) return room.upper?"Redescendre":"Monter à l’étage";
  if(p.z>room.half-2.45 && Math.abs(p.x)<2.4) return p.cart?.length?"Sortir sans payer · Police":"Sortir";
  if(nearDirt()) return "Ménage";
  if(room.showroom) return nearbyDisplay()?.name || "Catalogue IKU";
  if(room.door.type===hospital.type) return "Parler au Dr Morel";
  if(room.door.type==="BTP") return "Kits de construction";
  if(room.door.type==="Animalerie") return "Acheter un animal";
  if(nearGabriel()) return "Parler à Gabriel";
  if(room.garage) return "Gérer mes véhicules";
  const shelf=nearShelf();
  if(shelf){
    const product=room.goods[shelf.id];
    return "+ "+product.name+" · "+product.price+" €";
  }
  if(room.goods){
    if(inLine()) return "File · "+Math.ceil(p.wait)+" s · "+(touchMode?"Pousser":"R pour pousser");
    if(Math.abs(p.x)<1.6 && p.z<-.86) return p.cart.length?"Payer "+cartTotal()+" €":"Utiliser le comptoir";
    return p.cart.length?"Panier · "+cartTotal()+" €":"Approche d’un rayon";
  }
  if(room.door.type==="Résidence"){
    if(!ownsHome(room.door)) return room.door.index>=0?"Emménager":"Cambrioler";
    if(nearBed()) return "Dormir";
    if(room.kitchen && p.x>1 && p.x<7 && p.z<-2.9) return room.kitchen.pantry?"Cuisiner · "+room.kitchen.pantry+" panier(s)":"Cuisine";
    return "Aménager ma maison";
  }
  const close=game.inside.z<=-.86 && Math.abs(game.inside.x)<=4;
  if(room.door.type==="École") return close?"Suivre le cours":"Rejoindre la professeure";
  return close?"Utiliser le comptoir":"Aller au comptoir";
}
function roomUse(){
  const p=game.inside,d=room.door;
  if(nearStairs()) return changeFloor();
  if(p.z>room.half-2.45 && Math.abs(p.x)<2.4) return exitRoom();
  if(nearDirt()) return cleaningMenu();
  if(room.showroom) return nearbyDisplay()?furnishingMenu(nearbyDisplay()):decorMenu();
  if(d.type===hospital.type){
    menu("Dr Morel","<p>Énergie · "+Math.ceil(game.energy)+" %</p><p>Tu peux te reposer ici avant de repartir.</p>");
    action("Se reposer 4 h",()=>{
      rest(4,true);
      dismiss();save();notify("Énergie restaurée");
    },"Gratuit · Énergie à 100 %",true);
    return action("Retour",dismiss);
  }
  if(d.type==="BTP") return supplyMenu();
  if(d.type==="Animalerie") return petShopMenu();
  if(nearGabriel()) return familyMenu();
  if(room.garage) return homeGarage();
  const shelf=nearShelf();
  if(shelf) return addToCart(shelf.id);
  if(room.goods){
    if(inLine()) return pushShopper();
    if(p.cart.length) return cartMenu();
    if(Math.abs(p.x)>=1.6 || p.z>=-.86) return notify("Rayons sur les côtés · Caisse au fond");
  }
  if(d.type==="Résidence"){
    if(!ownsHome(d) && d.index<0){
      menu(d.name,"<p>Le cambriolage déclenche une poursuite.</p>");
      const empty=game.raids[p.id]===game.day;
      action("Cambrioler",()=>raid(),empty?"Déjà vidé aujourd’hui":"160 €").disabled=empty;
      return action("Retour",dismiss);
    }
    if(!ownsHome(d)) return shopMenu(d);
    if(nearBed()){
      return sleepMenu();
    } else if(room.kitchen && p.x>1 && p.x<7 && p.z<-2.9){
      if(!room.kitchen.pantry) return fridgeMenu();
      room.kitchen.pantry--;game.wrappers++;
      room.basket.visible=room.kitchen.pantry>0;
      advanceTime(35);eat(100,16);save();notify("Repas préparé · Récupération progressive");
    } else return decorMenu();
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
  shopMenu(d);
}

function roomBlocked(x,z,moving=false){
  return Math.max(-x,x-(room.extra || 0),Math.abs(z))>room.half-.64 ||
    room.line?.some(n=>n.visible && Math.hypot(n.position.x-x,n.position.z-z)<.64) ||
    room.walls.some(b=>b.display?.visible!==false && insidePart(b,x,z,.33) &&
      !(moving && room.decor && insidePart(b,game.inside.x,game.inside.z,.33)));
}

const ruins=[];
const rebuildMinutes=21*24*60;
function repairTime(ruin){
  const remaining=Math.ceil(ruin.until-clockMinutes());
  const days=Math.floor(remaining/1440);
  const hours=Math.floor(remaining%1440/60);
  return [days && days+" j",hours && hours+" h",remaining%60 && remaining%60+" min"].filter(Boolean).join(" ");
}
function cutBuilding(door,height){
  const cut=new T.Plane(new T.Vector3(0,-1,0),height);
  const hidden=new T.Matrix4().makeScale(0,0,0);
  const slices=[];
  renderer.localClippingEnabled=true;
  for(const {instances,i,matrix} of door.parts){
    const shape=instances.geometry;
    if(!shape.boundingBox) shape.computeBoundingBox();
    const bounds=shape.boundingBox.clone().applyMatrix4(matrix);
    if(bounds.max.y<=height) continue;
    instances.setMatrixAt(i,hidden);
    instances.instanceMatrix.needsUpdate=true;
    if(bounds.min.y>=height) continue;
    const mat=instances.material.clone();
    mat.clippingPlanes=[cut];
    mat.clipShadows=true;
    const slice=part(scene,shape,mat,0,0,0);
    slice.applyMatrix4(matrix);
    slices.push(slice);
  }
  return slices;
}
function collapseBuilding(door,height=1.5,until){
  if(protectedHome(door)) return;
  const wall=door.wall;
  wall.height=clamp(height,.3,door.height);
  const slices=cutBuilding(door,wall.height);
  const debris=group(scene,wall.x,wall.height,wall.z);
  box(debris,"#74675b",0,-.08,0,15,.16,14);
  for(let i=0;i<42;i++){
    const block=box(debris,["#988f85","#d4bd9f","#725b4f","#67676b"][i%4],
      (i%7-3)*2.05,.06+Math.random()*.13,(Math.floor(i/7)-2.5)*2.16,
      1.5+Math.random(),.16+Math.random()*.35,1+Math.random()*.9);
    block.rotation.set(Math.random()-.5,i*1.72,Math.random()-.5);
  }
  for(const s of [-1,1]){
    box(debris,"#473f3d",4*s,.4,2*s,.13,1.6,.13).rotation.z=s*.91;
  }
  const ruin={door,debris,slices,age:until?1:0,until:until ?? clockMinutes()+rebuildMinutes};
  door.ruin=ruin;
  ruins.push(ruin);
  if(!until){
    const fire=fires.find(f=>doors[f.id]===door);
    if(fire) fire.remaining=0;
    notify(door.name+" · Reconstruction dans 21 jours en jeu");
  }
}
function updateRuins(dt){
  for(let i=ruins.length-1;i>=0;i--){
    const r=ruins[i];
    if(clockMinutes()>=r.until){
      for(const {instances,i,matrix} of r.door.parts){
        instances.setMatrixAt(i,matrix);
        instances.instanceMatrix.needsUpdate=true;
        instances.boundingSphere=null;
      }
      for(const slice of r.slices){
        scene.remove(slice);
        slice.material.dispose();
      }
      r.door.wall.height=r.door.height;
      delete r.door.ruin;
      scene.remove(r.debris);
      ruins.splice(i,1);
    } else if(r.age<1){
      r.age=Math.min(1,r.age+dt*1.35);
      r.debris.position.y=r.door.wall.height+Math.min(7,r.door.height-r.door.wall.height)*(1-r.age*r.age);
    }
  }
}

const litter=[],fires=[];
function dropTrash(p){
  const mesh=cargoModel(scene,p.item);
  mesh.position.set(p.x,roadHeight(p.x,p.z)+.1,p.z);
  mesh.userData.item=p.item;
  mesh.rotation.y=p.x;
  litter.push(mesh);
}
function startFire(id,remaining=42){
  const d=doors[id];
  if(protectedHome(d)) return;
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
function fridgeMenu(){
  const {pantry,fridge}=room.kitchen;
  menu("Cuisine","<p>"+pantry+" panier(s) à cuisiner. Les courses livrées en camion sont rangées ici.</p>");
  for(const item of Object.keys(fridge)) if(fridge[item]){
    action("Prendre · "+cargoNames[item],()=>{
      fridge[item]--;game[item]++;save();fridgeMenu();
    },"Au frais · "+fridge[item]);
  }
  action("Retour",dismiss);
}
function throwItem(label,p){
  const outside=room || game.driving;
  const add=(name,key)=>{
    const stock=key==="pantry"?room.kitchen:game;
    action(name,()=>{
      stock[key]--;
      if(room?.basket) room.basket.visible=room.kitchen.pantry>0;
      dropTrash({...p,item:key});
      dismiss();save();notify("Objet jeté");
    }).disabled=!stock[key] || litter.length>=40;
  };
  add("Jeter un emballage "+label,"wrappers");
  if(outside && game.drinks) add("Jeter un pack de jus "+label,"drinks");
  if(outside && (room?room.kitchen?.pantry:game.baskets)) add("Jeter un panier "+label,room?"pantry":"baskets");
}
function cityActions(){
  const door=nearDoor();
  const bin=bins.some(b=>!b.broken && distance(b,game)<3);
  const nearbyTrash=litter.findIndex(m=>!["barrel","crate"].includes(m.userData.item) && distance(m.position,game)<3);
  const pantry=(room?.kitchen || kitchenFor(garageHome())).pantry;
  menu("Actions",`<p>Énergie ${Math.ceil(game.energy)} % · Souffle ${Math.ceil(game.stamina)} % · Satiété ${Math.ceil(game.food)} %<br>Éveil ${Math.floor(game.awake/60)} h ${Math.floor(game.awake%60)} min${game.digest>0?" · Digestion en cours":""}</p><p>Paniers · ${game.baskets} sur toi, ${pantry} en cuisine<br>Emballages · ${game.wrappers} à jeter, ${game.bag} ramassés</p>`);
  cleaningAction();
  action("Animalerie",petShopMenu,"Animaux et accessoires · Achat direct",true);
  if(room?.kitchen) action("Cuisine · Ouvrir le réfrigérateur",fridgeMenu);
  action("Famille et animaux",familyMenu,game.family.stage<3?"Retrouver Gabriel au Sol Café":"Vie de famille et soins");
  if(room?.decor && ownsHome(room.door)) action("Plan de la maison",editHome,"Agrandir et placer les meubles");
  if(room?.stairs || room?.upper) action(room.upper?"Redescendre":"Monter à l’étage",()=>{dismiss();changeFloor()});
  action("Mes maisons",chooseResidence,"Choisir mon domicile");
  if(game.driving && currentVehicle().capacity) action("Chargement · "+transport().cargo.length+"/"+currentVehicle().capacity,cargoMenu,"À l’arrêt · Objets à moins de 7 m").disabled=Math.abs(speed)>=2;
  if(room?.showroom || room?.decor && ownsHome(room.door)) action(room.showroom?"Catalogue IKU":"Aménager ma maison",decorMenu);
  else action("IKU · Mobilier",()=>{route=iku;dismiss()},"Afficher sur le GPS");
  const home=atGarage() || !room && !game.driving && distance(game,garageHome())<12;
  const remote=game.driving && (currentVehicle().model===boat || currentVehicle().model===plane);
  if(remote){
    action("Ranger et rentrer à la maison",()=>storeRide(game.ride),"À l’arrêt · Hors poursuite")
      .disabled=!!game.heat || Math.abs(speed)>2 || transport().y>0 || !!transport().landing || !!transport().wreck;
  }
  if(home) action("Garage de la maison",homeGarage,game.heat?"Indisponible pendant une poursuite":"Ranger ou sortir un véhicule").disabled=!!game.heat;
  else if(!remote) action("Garage de la maison",()=>{route=garagePoint();dismiss()},"Afficher sur le GPS");
  if(game.inside?.cart?.length) action("Voir mon panier · "+cartTotal()+" €",cartMenu);
  if(game.fruit) action("Manger des fruits · "+game.fruit,()=>{
    game.fruit--;game.wrappers++;
    eat(24,8);
    dismiss();save();notify("Fruits mangés");
  });
  if(game.meals) action("Manger un plat · "+game.meals,()=>{
    game.meals--;game.wrappers++;eat(100,16);
    dismiss();save();notify("Repas terminé · Un emballage à jeter");
  });
  if(game.drinks) action("Boire du jus · "+game.drinks+" pack(s)",()=>{
    game.drinks--;game.wrappers++;
    eat(8,5);
    dismiss();save();notify("Jus bu · Récupération progressive");
  });
  if(room){
    action(game.inside.cart?.length?"Sortir sans payer · Police":"Sortir du bâtiment",()=>{exitRoom();dismiss()});
    const d=room.door;
    if(ownsHome(d) && !room.garage){
      throwItem("par la fenêtre",{x:d.x+2,z:d.z+d.side*1.6});
    }
    if(isShop(d) && !game.inside.cart.length) theftOption(d);
    if(isShop(d) && !game.inside.cart.length || d.type==="Résidence" && !ownsHome(d)){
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
      else if(door.type!=="École" && !protectedHome(door)) action("Déclencher un incendie",()=>{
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

