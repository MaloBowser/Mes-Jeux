"use strict";

const stylesMaison=[
  {name:"Lagon",wall:"#246c70",trim:"#efe8d5"},
  {name:"Terracotta",wall:"#ad5939",trim:"#ffe7ba"},
  {name:"Nuit",wall:"#344765",trim:"#ccdfed"}
];
function residence(){
  return islands.find(p=>p.name===game.homeIsland && !p.door.vacant)?.door || places[game.home];
}
function chooseResidence(){
  menu("Mes maisons","<p>Domicile · "+residence().name+"<br>Le retour à la maison te ramène à cette adresse.</p>");
  for(const d of garages.filter(d=>!d.vacant)){
    const active=residence().name===d.name;
    const cost=ownsHome(d)?0:300;
    action(d.name,()=>{
      if(game.cash<cost) return;
      if(room) exitRoom();
      game.cash-=cost;
      game.homeIsland=d.island?.name;
      if(!d.island) game.home=d.index;
      dismiss();save();notify("Domicile · "+d.name);
    },active?"Domicile actuel":cost?"Emménager · 300 €":"Choisir comme domicile").disabled=active || game.cash<cost || !!travelStop();
  }
  action("Retour",dismiss);
}
function housePlan(d){return game.plans[d.name] || {}}
function updateFacade(d){
  const plan=housePlan(d);
  if(!plan.style && !plan.upper && !plan.wide && !d.additions) return;
  const {wall,trim}=stylesMaison[plan.style || 0];
  const g=d.additions ??= group(scene,d.x,0,d.wall.z);
  g.clear();
  const lift=plan.upper?4.2:0;
  d.wall.height=d.height+lift;
  for(const piece of d.parts) if(piece.instances.geometry===d.roof){
    const m=piece.matrix.clone();
    m.elements[13]+=lift;
    piece.instances.setMatrixAt(piece.i,m);
    piece.instances.instanceMatrix.needsUpdate=true;
    piece.instances.boundingSphere=null;
  }
  box(g,wall,0,4.24,7.23,15.35,.24,.49);
  if(plan.upper){
    box(g,trim,0,d.height+2,0,15,4.1,14);
    box(g,wall,0,d.height+4.08,0,15.6,.24,14.55);
    for(const s of [-1,1]) for(const x of [-5,0,5]){
      box(g,wall,x,d.height+2.1,s*7.04,3.8,2.52,.13);
      box(g,windows,x,d.height+2.1,s*7.13,3.52,2.27,.09);
      box(g,trim,x,d.height+2.1,s*7.2,.09,2.26,.08);
      box(g,trim,x,d.height+.81,s*7.34,4,.17,.84);
    }
  }
  if(plan.wide && d.island){
    box(g,trim,10,2,0,5,4,14);
    box(g,wall,10,4.1,0,5.55,.25,14.55);
    box(g,windows,10,1.9,7.05,4,3.15,.1);
    for(const x of [9.25,10.75]) box(g,trim,x,1.9,7.14,.11,3.2,.08);
    if(!d.wing){
      solid(d.x+10,d.wall.z,5,14,4.2);
      d.wing=obstacles.at(-1);
      d.wing.door=d;
    }
  }
}
const stairItem={id:"stairs",name:"Escalier",x:-2.1,z:3.53,w:1.6,d:3.86};
function buildStairs(interior,walls){
  const pivot=group(interior),wall={};
  walls.push(wall);
  for(let i=0;i<16;i++){
    const h=(i+1)*.27;
    box(pivot,"#895437",0,h/2,-1.79+i*.24,1.53,h,.25);
    box(pivot,"#eab77e",0,h,-1.8+i*.24,1.6,.06,.29);
    if(i%3===0) box(pivot,"#25394a",.74,h+.45,-1.79+i*.24,.06,.9,.06);
  }
  box(pivot,"#354858",.74,3.2,.01,.1,.1,5.58).rotation.x=-.844;
  return {item:stairItem,pivot,wall};
}
function stairFoot(plan){
  const {x,z,turn,d}=placement(stairItem,plan.ground);
  const angle=turn*pi/2;
  return {x:x-(d/2+1)*Math.sin(angle),z:z-(d/2+1)*Math.cos(angle),angle};
}
function nearStairs(){
  const p=game.inside;
  return room.upper?p.z>4.5 && Math.abs(p.x)<2.4:room.stairs && distance(p,stairFoot(housePlan(room.door)))<1.38;
}
function changeFloor(){
  const p=game.inside;
  const foot=stairFoot(housePlan(room.door));
  if(room.upper && (Math.abs(foot.z)>6.36 || foot.x< -6.36 || foot.x>(housePlan(room.door).wide?11.36:6.36))){
    Object.assign(foot,{x:0,z:3.5});
  }
  Object.assign(p,room.upper?{upper:false,...foot}:{upper:true,x:0,z:3.5,angle:0});
  held.clear();releaseTouches();
  enterRoom(p.id,true);
}
function nearBed(){
  const bed=room.decor.find(m=>m.item.id==="bed").wall;
  return insidePart(bed,game.inside.x,game.inside.z,1.55);
}
function standardInterior(type,door){
  if(!interiors.has(type)) interiors.set(type,makeRoom(type));
  return {...interiors.get(type),door};
}
function homeInterior(door,up,plan=ownsHome(door)?housePlan(door):{}){
  const upper=!!(plan.upper && up),wide=!!(plan.wide && !upper),stairs=!!plan.upper && !upper;
  const key="Maison-"+[wide,upper,stairs].join("-");
  if(!interiors.has(key)) interiors.set(key,makeRoom("Résidence",wide,upper,stairs));
  return {...interiors.get(key),door};
}
function footprint(item){
  return Math.abs(Math.sin(item.angle || 0))>.7?{w:item.d,d:item.w}:{w:item.w,d:item.d};
}
function placement(item,layout){
  const {x,z,turn=0,height=100,color}=layout?.[item.id] || item;
  const base=footprint(item);
  return {x,z,turn,w:layout?.[item.id]?.w ?? base.w,d:layout?.[item.id]?.d ?? base.d,height,color};
}
function insidePart(b,x,z,margin=0){
  const a=(b.turn || 0)*pi/2,dx=x-b.x,dz=z-b.z;
  return Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<b.w/2+margin &&
         Math.abs(dx*Math.sin(a)+dz*Math.cos(a))<b.d/2+margin;
}
function pickPart(home,eye,x,y){
  const parts=home.stairs?[...home.decor,home.staircase]:home.decor;
  const ray=new T.Raycaster();
  ray.setFromCamera({x,y},eye);
  const hits=ray.intersectObjects(parts.map(m=>m.pivot),true);
  for(const hit of hits){
    let m=hit.object;
    while(m && m.visible){
      const part=parts.find(p=>p.pivot===m);
      if(part) return part.item.id;
      m=m.parent;
    }
  }
}
function applyPlan(home,plan){
  home.paintWall.color.set(stylesMaison[plan.style || 0].wall);
  const layout=plan[home.upper?"floor":"ground"];
  const parts=home.stairs?[...home.decor,home.staircase]:home.decor;
  for(const {item,pivot,wall} of parts){
    Object.assign(wall,placement(item,layout));
    const base=footprint(item);
    pivot.scale.set(wall.w/base.w,wall.height/100,wall.d/base.d);
    pivot.position.set(wall.x,0,wall.z);
    pivot.rotation.y=wall.turn*pi/2;
  }
}

function editHome(initial){
  const door=room.door,id=game.inside.id,original=housePlan(door);
  const draft=structuredClone(original);
  let upper=room.upper,selected=typeof initial==="string"?initial:"sofa",spin=0;
  menu("Plan de la maison",`
    <div id="planner">
      <div class="planTop"><strong>${door.name}</strong><span id="budget"></span></div>
      <div class="planViews">
        <canvas id="blueprint" width="640" height="480" aria-label="Plan modifiable"></canvas>
        <canvas id="model" width="640" height="480" aria-label="Vue 3D"></canvas>
      </div>
      <div class="planTools">
        <button id="level"></button><button id="extend"></button><button id="raise"></button>
        <button id="scheme"></button><button id="orbit">Pivoter la vue</button>
      </div>
      <div class="dimensions">
        <label>Largeur (m)<input id="planW" type="number" step="any" inputmode="decimal"></label>
        <label>Profondeur (m)<input id="planD" type="number" step="any" inputmode="decimal"></label>
        <label>Hauteur (%)<input id="planH" type="number" step="any" inputmode="decimal"></label>
        <label>Angle (°)<input id="planA" type="number" step="any"></label>
      </div>
      <div id="palette"><label>Couleur <input type="color" id="planColor"></label>
        ${["#1b756e","#eb9964","#eacc78","#cb5260","#8f81d0","#254167","#f7eee2","#462e27"].map(color=>
          `<button data-tone="${color}" aria-label="Teinte ${color}" style="background:${color}"></button>`).join("")}
        <button id="natural">Origine</button>
      </div>
      <div id="planNote"></div>
      <div class="planTools">
        <select id="piece" aria-label="Élément du plan"></select><button id="rotate">Tourner de 90°</button>
        <button id="undoPlan">Réinitialiser</button><button id="acceptPlan" class="primary">Appliquer</button>
      </div>
    </div>`,true);
  const canvas=$("blueprint"),c=canvas.getContext("2d");
  const furniture=room.decor.filter(m=>m.original || game.decor[m.item.id]).map(m=>m.item);
  const parts=()=>draft.upper && !upper?[stairItem,...furniture]:furniture;
  const price=()=>["wide","upper"].filter(k=>draft[k] && !original[k]).length;
  const key=()=>upper?"floor":"ground";
  const objects=()=>parts().map(item=>({...placement(item,draft[key()]),id:item.id,name:item.name.split(" ")[0]}));
  const extra=()=>draft.wide && !upper?5:0;
  const X=x=>320+(x-extra()/2)*30,Z=z=>240+z*30;
  function draw(note="Touche ou fais glisser un élément pour le déplacer."){
    $("budget").textContent=game.kits+" kit(s) disponibles · "+price()+" à utiliser";
    $("level").textContent=upper?"Voir le rez-de-chaussée":"Voir l’étage";
    $("level").disabled=!draft.upper;
    $("extend").disabled=!!original.wide || upper || !draft.wide && game.kits<=price();
    $("extend").textContent=draft.wide?"Extension +70 m² ✓":"Agrandir · 1 kit";
    $("raise").disabled=!!original.upper || !draft.upper && game.kits<=price();
    $("raise").textContent=draft.upper?"Étage +196 m² ✓":"Étage · 1 kit";
    $("scheme").textContent="Style · "+stylesMaison[draft.style || 0].name;
    if(!parts().some(item=>item.id===selected)) selected="sofa";
    $("piece").replaceChildren(...parts().map(item=>new Option(item.name,item.id)));
    $("piece").value=selected;
    const current=objects().find(a=>a.id===selected);
    $("planW").value=current.w;
    $("planD").value=current.d;
    $("planH").value=current.height;
    $("planA").value=Number((current.turn*90).toFixed(4));
    $("palette").hidden=selected==="stairs";
    const m=room.decor.find(p=>p.item.id===selected);
    const base=game.decor[selected] || (m?.finishes[0]?"#"+m.finishes[0].base.getHexString():"#875434");
    $("planColor").value=current.color || base;
    $("planNote").textContent=note;
    const w=14+extra();
    c.fillStyle="#132f40";c.fillRect(0,0,640,480);
    c.fillStyle="#f1ebe0";c.fillRect(X(-7),30,w*30,420);
    c.strokeStyle="#c7c5bb";c.lineWidth=1;
    for(let i=0;i<w;i++) for(let j=0;j<14;j++) c.strokeRect(X(i-7),30+j*30,30,30);
    c.textAlign="center";c.textBaseline="middle";
    function block(x,z,width,depth,name,color){
      c.fillStyle=color;c.fillRect(X(x-width/2),Z(z-depth/2),width*30,depth*30);
      c.fillStyle="#fff";c.font="bold 19px Segoe UI";c.fillText(name,X(x),Z(z),width*30-3);
    }
    block(0,6.45,3.8,1,upper?"Descendre":"Entrée","#455365");
    block(4,-5.9,5,1.4,upper?"Écran":"Cuisine","#455365");
    block(-1.52,-5.62,1,1,"","#455365");
    for(const a of objects()){
      c.save();
      c.translate(X(a.x),Z(a.z));
      c.rotate(-a.turn*pi/2);
      const w=a.w*30,d=a.d*30;
      c.fillStyle=a.color || game.decor[a.id] || (a.id==="stairs"?"#455365":"#176c6b");
      c.fillRect(-w/2,-d/2,w,d);
      if(a.id===selected){
        c.lineWidth=6;c.strokeStyle="#ff723e";c.strokeRect(-w/2,-d/2,w,d);
      }
      if(a.id==="stairs"){
        c.fillStyle="#ffffff66";
        for(let j=1;j<12;j++) c.fillRect(-w/2,-d/2+j*d/12,w,2);
        c.fillStyle="#fff";c.font="bold 38px Segoe UI";c.fillText("↓",0,0,w);
        c.fillStyle="#ffc76d";c.fillRect(-15,-d/2-39,30,18);
      } else {
        if(w<d) c.rotate(-pi/2);
        c.font="bold 21px Segoe UI";
        c.lineWidth=4;c.strokeStyle="#11202d";c.fillStyle="#fff";
        c.strokeText(a.name,0,0,Math.max(w,d));
        c.fillText(a.name,0,0,Math.max(w,d));
      }
      c.restore();
    }
    c.fillStyle="#9de9df";c.fillText((upper?"Étage":"RDC")+"  ·  "+w*14+" m²",320,15);
    const preview=homeInterior(door,upper,draft);
    applyDecor(preview,draft);
    const source=renderer.domElement,aspect=source.width/source.height;
    const size=Math.max(14,18/aspect);
    const eye=new T.OrthographicCamera(-aspect*size,aspect*size,size,-size,.1,120);
    const a=spin*pi/2+.48;
    eye.position.set(extra()/2+22*Math.sin(a),32,22*Math.cos(a));
    eye.lookAt(extra()/2,0,0);
    const clip=renderer.clippingPlanes,visible=player.visible;
    player.visible=false;
    renderer.clippingPlanes=[new T.Plane(new T.Vector3(0,-1,0),1.75)];
    renderer.render(preview.interior,eye);
    const pixels=source.height/(size*2);
    $("model").getContext("2d").drawImage(source,source.width/2-16*pixels,source.height/2-12*pixels,32*pixels,24*pixels,0,0,640,480);
    renderer.clippingPlanes=clip;player.visible=visible;
    applyDecor();
    $("model").onclick=e=>{
      const b=e.currentTarget.getBoundingClientRect();
      applyDecor(preview,draft);
      preview.interior.updateMatrixWorld(true);
      const id=pickPart(preview,eye,((e.clientX-b.left)/b.width-.5)*32/(aspect*size),
        (.5-(e.clientY-b.top)/b.height)*24/size);
      if(id) selected=id;
      draw();
    };
  }
  function move(change){
    const layout=draft[key()] ??= {};
    const item=parts().find(item=>item.id===selected);
    layout[selected]={...placement(item,layout),...change};
    draw(selected==="stairs"?"Le repère jaune indique le pied de l’escalier.":undefined);
  }
  for(const [id,field] of [["planW","w"],["planD","d"],["planH","height"],["planA","turn"]]){
    $(id).onchange=e=>{
      const n=e.target.valueAsNumber;
      if(!Number.isFinite(n) || field!=="turn" && n<=0) return draw("Indique une dimension positive.");
      move({[field]:field==="turn"?n/90:n});
    };
  }
  $("planColor").oninput=e=>move({color:e.target.value});
  $("natural").onclick=()=>move({color:undefined});
  for(const swatch of document.querySelectorAll("[data-tone]")) swatch.onclick=()=>move({color:swatch.dataset.tone});
  function point(e){
    const b=canvas.getBoundingClientRect();
    return {x:((e.clientX-b.left)*640/b.width-320)/30+extra()/2,z:((e.clientY-b.top)*480/b.height-240)/30};
  }
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    const p=point(e),hit=objects().reverse().find(a=>insidePart(a,p.x,p.z));
    if(hit) selected=hit.id;
    canvas.onpointerup=ev=>{
      const end=point(ev);
      if(hit && Math.hypot(p.x-end.x,p.z-end.z)<.35) return draw();
      move({x:end.x+(hit?hit.x-p.x:0),z:end.z+(hit?hit.z-p.z:0)});
    };
  };
  $("piece").onchange=e=>{selected=e.target.value;draw()};
  $("rotate").onclick=()=>move({turn:(objects().find(a=>a.id===selected).turn+1)%4});
  $("level").onclick=()=>{upper=!upper;draw()};
  $("orbit").onclick=()=>{spin++;draw()};
  $("scheme").onclick=()=>{draft.style=((draft.style || 0)+1)%stylesMaison.length;draw()};
  $("undoPlan").onclick=()=>{delete draft[key()];draw()};
  for(const [button,field] of [["extend","wide"],["raise","upper"]]) $(button).onclick=()=>{
    upper=false;draft[field]=!draft[field];
    if(!draft.upper) delete draft.floor;
    if(field==="upper" && draft.upper) selected="stairs";
    draw();
  };
  $("acceptPlan").onclick=()=>{
    if(game.kits<price()) return draw("Il manque un kit de construction.");
    game.kits-=price();
    game.plans[door.name]=draft;
    updateFacade(door);
    dismiss();enterRoom(id,true);notify("Plan enregistré · "+game.kits+" kit(s) restants");
  };
  draw("Touche un meuble pour le colorer. Fais-le glisser pour le déplacer.");
}
